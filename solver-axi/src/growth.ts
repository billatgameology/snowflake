// Event stepping of a growing crystal (WP4 V1-V3 protocol, item 3, "Growth"; WP4 design note,
// "Stepping"). After each converged field solve, a boundary cell's fill f rises at
// U_P / (C_ICE V_P), U_P its uptake c_sat G_c sigma_P (half plane, molecules/s) and V_P its ring
// volume. A step ends exactly at the earliest completion; every cell with f >= 1 - 1e-12 then
// completes, booking its unsupplied (1 - f) V as a rounding credit; faces, area factors and the
// operator are rebuilt, and the field is re-solved warm from the previous one. No fill passes one
// and holes are not filled.
//
// Readings of this module (each a choice where the protocol is silent; none changes a tolerance):
//  - The first solve starts from u = 0; every later one from the previous field, with the cells
//    that completed set to zero (their rows become decoupled identities).
//  - Stepping advances only after a converged solve: a solve that ends in the named failure ends
//    the growth there, recorded as not converged, with the state it reached.
//  - The step length is the earliest completion time; if rounding would carry any fill above one,
//    the step is shortened by an ulp or two until none does, so no fill ever passes one and every
//    credit is non-negative.
//  - Growth ends when the mass-equivalent radius (completed volume plus sum(f V), both halves)
//    reaches `endRadiusFactor` times the start volume-equivalent radius R0. The time is
//    interpolated inside the step, where every rate is constant. The final state is the one at the
//    start of that step: its crystal, fills, field and operator.
//
// The uniform-facet arm (WP4 V1b protocol, registered 2026-12-01, item 3, "Growth"): the same event
// stepping, with each event's field from the Newton solver of newton.ts. The crystal's geometry is
// rebuilt at every event; the first event's solve starts from u = 0 and every later one warm from
// the previous event's field (completed cells set to zero), as registered under "Starts". A cell's
// uptake is Q_P = G_P (u_P + sigma_inf) with G_P from the closure at the converged field, so the
// event's operator is A_G there. A Newton failure (any of its three names) ends the growth as a
// failed PCG solve does. Every other arm runs the code below exactly as before.
//
// Pure module: no Node APIs.

import {
  axiPhysics,
  facetLaw,
  validateArm,
  type AxiArm,
  type AxiConditions,
  type AxiPhysics,
  type AxiUniformFacetArm,
} from "./kinetics.ts";
import type { AxiGrid } from "./grid.ts";
import { solveNewton, type AxiNewtonFailure, type NewtonResult } from "./newton.ts";
import { assembleCrystalGeometry, assembleOperator, type AxiOperator, type AxiOuter } from "./operator.ts";
import { AXI_PCG_ITERATION_LIMIT_FAILURE, solvePcg, type PcgResult } from "./pcg.ts";

/** A cell completes when its fill reaches 1 - 1e-12 (protocol item 3). */
export const AXI_COMPLETION_FILL = 1 - 1e-12;

/** Shortenings of a step allowed to keep every fill at or below one (rounding only; never reached). */
const MAX_STEP_SHORTENINGS = 64;

export interface GrowthProblem {
  readonly grid: AxiGrid;
  /** The start crystal. Not modified. */
  readonly filled: Uint8Array;
  readonly arm: AxiArm;
  readonly conditions: AxiConditions;
  readonly outer: AxiOuter;
  /** Grow until the mass-equivalent radius is this multiple of the start volume-equivalent radius. */
  readonly endRadiusFactor: number;
}

export interface GrowthSolveRecord {
  readonly converged: boolean;
  readonly failure: string | null;
  readonly iterations: number;
  readonly restarts: number;
  /** Item 3's convergence measure, ||D^-1 (b - A u)||_2 / ||D^-1 b||_2. */
  readonly relativeScaledResidual: number;
  /** ||b - A u||_2 / ||b||_2, reported only. */
  readonly relativeResidual: number;
  /** ||b - A u||_1 over the uptake, matrix units: a bound on the uptake's relative error. */
  readonly uptakeErrorBound: number;
  readonly balance: number;
  /** Half-plane uptake and inflow, molecules per second. */
  readonly uptakeHalf: number;
  readonly inflowHalf: number;
  /**
   * Uniform-facet events only (absent for every other arm): the Newton solve's steps, each step's
   * inner iterations and restarts, the outer measure at the start and after each accepted step,
   * and the enclosed vapor cells counted before the solve. `iterations` and `restarts` above are
   * the sums over the steps; `relativeScaledResidual` is the final outer measure.
   */
  readonly newton?: GrowthNewtonRecord;
}

export interface GrowthNewtonRecord {
  readonly steps: number;
  readonly innerIterations: readonly number[];
  readonly innerRestarts: readonly number[];
  readonly outerMeasures: readonly number[];
  readonly enclosedVaporCells: number;
}

/** The failures that can end a growth: solvePcg's for the V1-V3 arms, Newton's three for uniform-facet. */
export type GrowthFailure = typeof AXI_PCG_ITERATION_LIMIT_FAILURE | AxiNewtonFailure;

export interface GrowthEvent {
  readonly index: number;
  /** Time at the start of the step, s. */
  readonly timeS: number;
  /**
   * Step length, s: to the earliest completion; on the final event of a grown row, to the time the
   * target is reached; zero on an event whose solve did not converge.
   */
  readonly stepS: number;
  readonly solve: GrowthSolveRecord;
  /** Boundary cells (empty cells with a crystal face) during the step. */
  readonly boundaryCells: number;
  /** Half plane, m^3, at the start of the step. */
  readonly completedVolumeHalfM3: number;
  readonly partialVolumeHalfM3: number;
  /** Cells completed at the end of the step, (i, j, f reached); empty on a final event. */
  readonly completed: ReadonlyArray<readonly [number, number, number]>;
  /** Sum of (1 - f) V over this event's completions, half plane, m^3. */
  readonly creditHalfM3: number;
  readonly reachesTarget: boolean;
}

export type GrowthStatus = "reached" | "not-converged";

export interface GrowthLedger {
  /** Half plane, m^3, at the final state. */
  readonly startVolumeHalfM3: number;
  readonly completedVolumeHalfM3: number;
  readonly partialVolumeHalfM3: number;
  readonly creditsHalfM3: number;
  /** sum(U dt) / C_ICE over the completed steps, half plane, m^3. */
  readonly suppliedHalfM3: number;
  /** (completed + partial - credits) - (start + supplied), over the start volume. */
  readonly imbalanceOverStart: number;
}

export interface GrowthResult {
  readonly status: GrowthStatus;
  readonly failure: GrowthFailure | null;
  readonly arm: AxiArm;
  readonly conditions: AxiConditions;
  readonly outer: AxiOuter;
  readonly physics: AxiPhysics;
  readonly endRadiusFactor: number;
  /** Start volume-equivalent radius R0 and the target, m (both halves). */
  readonly startRadiusM: number;
  readonly targetRadiusM: number;
  readonly targetVolumeHalfM3: number;
  readonly events: readonly GrowthEvent[];
  /** Time at which the mass-equivalent radius reaches the target, s; null if not reached. */
  readonly timeToTargetS: number | null;
  /** The state at the start of the last event: crystal, fills, field and the operator solved. */
  readonly final: {
    readonly filled: Uint8Array;
    readonly fill: Float64Array;
    readonly u: Float64Array;
    readonly operator: AxiOperator;
  };
  readonly ledger: GrowthLedger;
}

function solveRecord(result: PcgResult): GrowthSolveRecord {
  return {
    converged: result.converged,
    failure: result.failure,
    iterations: result.iterations,
    restarts: result.restarts,
    relativeScaledResidual: result.relativeScaledResidual,
    relativeResidual: result.relativeResidual,
    uptakeErrorBound: result.uptakeErrorBound,
    balance: result.balance,
    uptakeHalf: result.uptake,
    inflowHalf: result.inflow,
  };
}

function newtonSolveRecord(result: NewtonResult): GrowthSolveRecord {
  return {
    converged: result.converged,
    failure: result.failure,
    iterations: result.iterations,
    restarts: result.restarts,
    relativeScaledResidual: result.relativeScaledResidual,
    relativeResidual: result.relativeResidual,
    uptakeErrorBound: result.uptakeErrorBound,
    balance: result.balance,
    uptakeHalf: result.uptake,
    inflowHalf: result.inflow,
    newton: {
      steps: result.newtonSteps,
      innerIterations: result.steps.map((step) => step.innerIterations),
      innerRestarts: result.steps.map((step) => step.innerRestarts),
      outerMeasures: result.outerMeasures,
      enclosedVaporCells: result.enclosedVaporCells,
    },
  };
}

/** Sum of f V over the empty cells, half plane, m^3. */
function partialVolume(operator: AxiOperator, fill: Float64Array): number {
  let sum = 0;
  for (let p = 0; p < operator.n; p++) {
    const f = fill[p] as number;
    if (f !== 0) sum += f * (operator.volume[p] as number);
  }
  return sum;
}

/** Grow the crystal by event stepping until its mass-equivalent radius reaches the target. */
export function growCrystal(problem: GrowthProblem): GrowthResult {
  validateArm(problem.arm);
  const { grid, arm, conditions, outer } = problem;
  if (!Number.isFinite(problem.endRadiusFactor) || problem.endRadiusFactor <= 1) {
    throw new Error("solver-axi growth: the end radius factor must be finite and above one");
  }
  const n = grid.nr * grid.nz;
  if (problem.filled.length !== n) throw new Error("solver-axi growth: occupancy does not match the grid");
  const physics = axiPhysics(conditions);
  const sigmaInfinity = conditions.sigmaInfinity;
  const cSat = physics.cSatPerM3;
  const cIce = physics.cIcePerM3;

  const filled = Uint8Array.from(problem.filled);
  const fill = new Float64Array(n);
  let field: Float64Array = new Float64Array(n);

  // The uniform-facet arm's geometry (its operator depends on the field); null for every other arm,
  // whose operator is assembled here exactly as before.
  const uniform: AxiUniformFacetArm | null = arm.kind === "uniform-facet" ? arm : null;
  const law = uniform === null ? null : facetLaw(uniform, conditions.tempC);
  let geometry = uniform === null ? null : assembleCrystalGeometry(grid, filled, physics, outer, sigmaInfinity);
  let operator = geometry === null ? assembleOperator(grid, filled, physics, arm, outer, sigmaInfinity) : geometry.base;
  let startVolumeHalf = 0;
  for (let p = 0; p < n; p++) if (filled[p] === 1) startVolumeHalf += operator.volume[p] as number;
  if (!(startVolumeHalf > 0)) throw new Error("solver-axi growth: the start crystal is empty");
  const startRadiusM = Math.cbrt((3 * 2 * startVolumeHalf) / (4 * Math.PI));
  const targetRadiusM = problem.endRadiusFactor * startRadiusM;
  const targetVolumeHalf = ((4 / 3) * Math.PI * targetRadiusM ** 3) / 2;

  let completedVolumeHalf = startVolumeHalf;
  let creditsHalf = 0;
  let suppliedHalf = 0;
  let time = 0;
  const events: GrowthEvent[] = [];
  const rate = new Float64Array(n);
  const reached = new Float64Array(n);
  let status: GrowthStatus | null = null;
  let failure: GrowthResult["failure"] = null;
  let timeToTargetS: number | null = null;

  for (let index = 0; status === null; index++) {
    let converged: boolean;
    let solveFailure: GrowthFailure | null;
    let solve: GrowthSolveRecord;
    if (geometry === null || uniform === null || law === null) {
      if (index > 0) operator = assembleOperator(grid, filled, physics, arm, outer, sigmaInfinity);
      // Warm start: the previous field, zero on filled cells (the first solve starts from zero).
      for (let p = 0; p < n; p++) if (filled[p] === 1) field[p] = 0;
      const result = solvePcg(operator, field);
      field = result.u;
      solve = solveRecord(result);
      converged = result.converged;
      solveFailure = AXI_PCG_ITERATION_LIMIT_FAILURE;
    } else {
      if (index > 0) geometry = assembleCrystalGeometry(grid, filled, physics, outer, sigmaInfinity);
      // The same warm start; Newton refuses enclosed vapor before it starts.
      for (let p = 0; p < n; p++) if (filled[p] === 1) field[p] = 0;
      const result = solveNewton({ geometry, physics, arm: uniform, law }, field);
      operator = result.operator;
      field = result.u;
      solve = newtonSolveRecord(result);
      converged = result.converged;
      solveFailure = result.failure;
    }
    const completedHalf = completedVolumeHalf;
    const partialHalf = partialVolume(operator, fill);
    let boundaryCells = 0;
    for (let p = 0; p < n; p++) if (operator.active[p] === 1 && (operator.crystalG[p] as number) > 0) boundaryCells++;
    if (!converged) {
      status = "not-converged";
      failure = solveFailure;
      events.push({
        index,
        timeS: time,
        stepS: 0,
        solve,
        boundaryCells,
        completedVolumeHalfM3: completedVolumeHalf,
        partialVolumeHalfM3: partialHalf,
        completed: [],
        creditHalfM3: 0,
        reachesTarget: false,
      });
      break;
    }

    // Uptake of each boundary cell and the earliest completion.
    let totalRate = 0;
    let earliest = Infinity;
    for (let p = 0; p < n; p++) {
      rate[p] = 0;
      if (operator.active[p] !== 1) continue;
      const conductance = operator.crystalG[p] as number;
      if (!(conductance > 0)) continue;
      const uptake = cSat * conductance * ((field[p] as number) + sigmaInfinity);
      if (!(uptake > 0)) throw new Error(`solver-axi growth: non-positive uptake ${String(uptake)} at cell ${p}`);
      rate[p] = uptake;
      totalRate += uptake;
      const toComplete = ((1 - (fill[p] as number)) * cIce * (operator.volume[p] as number)) / uptake;
      if (toComplete < earliest) earliest = toComplete;
    }
    if (!(earliest > 0) || !Number.isFinite(earliest)) {
      throw new Error(`solver-axi growth: no positive completion time at event ${index}`);
    }
    const massRateHalf = totalRate / cIce;
    const massNow = completedVolumeHalf + partialHalf;

    // The target is reached inside this step: interpolate, and end with this state.
    if (massNow + massRateHalf * earliest >= targetVolumeHalf) {
      const step = (targetVolumeHalf - massNow) / massRateHalf;
      timeToTargetS = time + step;
      status = "reached";
      events.push({
        index,
        timeS: time,
        stepS: step,
        solve,
        boundaryCells,
        completedVolumeHalfM3: completedVolumeHalf,
        partialVolumeHalfM3: partialHalf,
        completed: [],
        creditHalfM3: 0,
        reachesTarget: true,
      });
      break;
    }

    // Advance exactly to the earliest completion, shortened by rounding only if a fill would pass one.
    let step = earliest;
    let shortenings = 0;
    for (;;) {
      let over = false;
      for (let p = 0; p < n; p++) {
        const uptake = rate[p] as number;
        if (uptake === 0) continue;
        const f = (fill[p] as number) + (uptake * step) / (cIce * (operator.volume[p] as number));
        reached[p] = f;
        if (f > 1) over = true;
      }
      if (!over) break;
      if (++shortenings > MAX_STEP_SHORTENINGS) {
        throw new Error(`solver-axi growth: a fill stays above one at event ${index}`);
      }
      step -= step * 2 ** -52;
    }
    const completed: Array<[number, number, number]> = [];
    let creditHalf = 0;
    for (let p = 0; p < n; p++) {
      if ((rate[p] as number) === 0) continue;
      const f = reached[p] as number;
      if (f >= AXI_COMPLETION_FILL) {
        const volume = operator.volume[p] as number;
        filled[p] = 1;
        fill[p] = 0;
        field[p] = 0;
        completedVolumeHalf += volume;
        creditHalf += (1 - f) * volume;
        completed.push([p % grid.nr, Math.floor(p / grid.nr), f]);
      } else {
        fill[p] = f;
      }
    }
    if (completed.length === 0) throw new Error(`solver-axi growth: no cell completed at event ${index}`);
    creditsHalf += creditHalf;
    suppliedHalf += massRateHalf * step;
    events.push({
      index,
      timeS: time,
      stepS: step,
      solve,
      boundaryCells,
      completedVolumeHalfM3: completedHalf,
      partialVolumeHalfM3: partialHalf,
      completed,
      creditHalfM3: creditHalf,
      reachesTarget: false,
    });
    time += step;
  }

  const finalPartial = partialVolume(operator, fill);
  const imbalance = completedVolumeHalf + finalPartial - creditsHalf - (startVolumeHalf + suppliedHalf);
  return {
    status: status as GrowthStatus,
    failure,
    arm,
    conditions,
    outer,
    physics,
    endRadiusFactor: problem.endRadiusFactor,
    startRadiusM,
    targetRadiusM,
    targetVolumeHalfM3: targetVolumeHalf,
    events,
    timeToTargetS,
    final: { filled, fill, u: field, operator },
    ledger: {
      startVolumeHalfM3: startVolumeHalf,
      completedVolumeHalfM3: completedVolumeHalf,
      partialVolumeHalfM3: finalPartial,
      creditsHalfM3: creditsHalf,
      suppliedHalfM3: suppliedHalf,
      imbalanceOverStart: imbalance / startVolumeHalf,
    },
  };
}

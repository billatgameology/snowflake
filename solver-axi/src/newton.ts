// Newton's method for the uniform-facet arm (WP4 V1b protocol, registered 2026-12-01, item 3).
//
// The unknown is u = sigma - sigma_inf, with the face closure of V1b item 2 eliminated: each
// boundary cell P has the surface value s_P of its cell value sigma_P = u_P + sigma_inf, the
// crystal conductance G_P = sum_f D A_f / (h/2 + F X0 / alphaHK(facet, T, s_P)) and the uptake
// Q_P(u) = (u_P + sigma_inf) G_P. Its Jacobian coefficient is
// J_P = sum_f D A_f / (h/2 + F X0 / phi'(s_P)), phi'(s) = alphaHK(s) (1 + sigma0 / s), zero wherever
// alphaHK(s_P) is zero (kinetics.ts).
//
//  - Outer test. At the current field the operator A_G, b_G = -G sigma_inf is rebuilt from the
//    closure (operator.ts). Converged when ||D_G^-1 (b_G - A_G u)||_2 <= 1e-11 ||D_G^-1 b_G||_2,
//    D_G the diagonal of A_G, and |inflow - uptake| <= 1e-9 uptake. That residual is the nonlinear
//    residual itself.
//  - Newton step. Solve (T + diag J) u_new = J u - Q(u) on boundary cells (the rest of the right side
//    as in b_G), T the transport and outer part of A_G, by IC(0) conjugate gradients from u, stopping
//    when ||D_G^-1 (b_J - A_J x)||_2 <= max(1e-12, 1e-3 m) ||D_G^-1 b_G||_2 and
//    |sum(b_J - A_J x)| <= max(1e-9, 1e-3 bal) U, m and bal the current outer measure and balance and
//    U the uptake at u in the matrix's units, both recomputed from the matrix (pcg.ts,
//    solvePcgToTargets). At x = u the two quantities are the outer residual's own, so the inner solve
//    returns at once only where the outer test already holds.
//  - Full steps, no damping.
//  - Failures: an inner solve at 20,000 iterations ends in pcg-iteration-limit; 50 Newton steps
//    without the outer test, in newton-step-limit; a vapor cell or pocket with no path to an outer
//    face is refused as enclosed-vapor before the solve starts. Tolerances never change.
//  - Reported: Newton steps, inner iterations and restarts per step, the final outer measure and
//    balance, uptake, and ||b_G - A_G u||_1 over the uptake (the bound on the uptake's relative
//    error from the exact discrete solution, up to the rounding of its float64 evaluation).
//
// Readings of this module (each a choice where the protocol is open; none changes a tolerance):
//  - The outer test is written as the protocol writes it, ||D_G^-1 r||_2 <= 1e-11 ||D_G^-1 b_G||_2,
//    the product form solvePcg uses, and the balance as solvePcg tests it, |inflow - uptake| / uptake.
//  - Step limit: the outer test is evaluated at the start and after each step; after 50 steps
//    without it the solve ends in newton-step-limit.
//  - When an inner solve ends in its named failure, the solve ends there with the last accepted
//    iterate, whose reported measures are its own; the failed step is recorded with its counts.
//  - An iterate at which every crystal coefficient is zero (no uptake) has no relative measure: it is
//    refused with an error, not a named failure. The registered starts never reach it.
//
// The top-terrace arm (WP4 V4 protocol, registered 2026-12-01, items 2 and 3) has a sibling entry
// at the end of this module, solveTopTerrace, built from the pieces above (matrixUptake,
// innerTargets, outerTestHolds, operatorFromCrystal, residualMeasures, solvePcgToTargets,
// enclosedVaporCells) with V1b item 3's tests and limits unchanged; solveNewton is not changed.
//
// January's arms, all-top and slope (WP4 January protocol, registered 2026-12-01, items 1 to 4), have
// a second sibling entry after it, solveStepped: solveTopTerrace's loop over each cell's own law,
// with steppedProblem building each event's problem from stepped.ts's exports. solveNewton and
// solveTopTerrace are not changed.
//
// The follow-up's corner-basal arm (WP4 follow-up protocol on corner cells, registered 2026-12-05,
// items 1 to 4) takes all-top's path: steppedProblem gains one branch, all-top's with stepped.ts's
// cornerBasalClassification in place of allTopClassification, terraceAreaFactors unchanged (so kink
// and concave cells keep the window F), and solveStepped solves it unchanged.
//
// Pure module: no Node APIs.

import {
  cellClosure,
  compositeCellClosure,
  facetCoefficient,
  facetLaw,
  isSteppedArm,
  jacobianCoefficient,
  steppedLaws,
  surfaceValue,
  topTerraceLaws,
  validateArm,
  type AxiFacetLaw,
  type AxiPhysics,
  type AxiSteppedArm,
  type AxiTopTerraceArm,
  type AxiTopTerraceLaws,
  type AxiUniformFacetArm,
} from "./kinetics.ts";
import type { AxiGrid } from "./grid.ts";
import {
  assembleCrystalGeometry,
  crystalConductances,
  enclosedVaporCells,
  operatorFromCrystal,
  type AxiCrystalGeometry,
  type AxiOperator,
  type AxiOuter,
} from "./operator.ts";
import {
  TERRACE_LAW_BASAL,
  TERRACE_LAW_ONE,
  TERRACE_LAW_PRISM,
  TERRACE_NONE,
  classifyTerraces,
  terraceAreaFactors,
  terraceCellClasses,
  type TerraceClassification,
} from "./terrace.ts";
import {
  allTopClassification,
  cornerBasalClassification,
  slopeG,
  slopeLaws,
  slopeStepHeightM,
  slopeTilt,
  slopeWindow,
  slopeWindowCells,
} from "./stepped.ts";
import {
  AXI_BALANCE_LIMIT,
  AXI_PCG_ITERATION_LIMIT_FAILURE,
  AXI_PCG_MAX_ITERATIONS,
  residualMeasures,
  solvePcgToTargets,
  type PcgTargets,
  type ResidualMeasures,
} from "./pcg.ts";

/** The outer test's limit on the scaled nonlinear residual (V1b item 3). */
export const AXI_NEWTON_OUTER_LIMIT = 1e-11;
/** Newton steps allowed without the outer test (V1b item 3, "Failures"). */
export const AXI_NEWTON_MAX_STEPS = 50;
/** The inner targets: max(1e-12, 1e-3 m) of ||D_G^-1 b_G|| and max(1e-9, 1e-3 bal) of U. */
export const AXI_INNER_SCALED_FLOOR = 1e-12;
export const AXI_INNER_BALANCE_FLOOR = 1e-9;
export const AXI_INNER_FORCING = 1e-3;
/** Names of the failures (V1b item 3). */
export const AXI_NEWTON_STEP_LIMIT_FAILURE = "newton-step-limit" as const;
export const AXI_ENCLOSED_VAPOR_FAILURE = "enclosed-vapor" as const;
export type AxiNewtonFailure =
  | typeof AXI_PCG_ITERATION_LIMIT_FAILURE
  | typeof AXI_NEWTON_STEP_LIMIT_FAILURE
  | typeof AXI_ENCLOSED_VAPOR_FAILURE;

/** One uniform-facet problem: the crystal's geometry, the constants, the arm and its prepared law. */
export interface NewtonProblem {
  readonly geometry: AxiCrystalGeometry;
  readonly physics: AxiPhysics;
  readonly arm: AxiUniformFacetArm;
  readonly law: AxiFacetLaw;
}

export function newtonProblem(
  geometry: AxiCrystalGeometry,
  physics: AxiPhysics,
  arm: AxiUniformFacetArm,
  tempC: number,
): NewtonProblem {
  return { geometry, physics, arm, law: facetLaw(arm, tempC) };
}

/** The closure at a field: per cell, zero off the boundary cells. */
export interface FacetClosure {
  /** s_P, the surface value of V1b item 2. */
  readonly surface: Float64Array;
  /** alphaHK(facet, T, s_P). */
  readonly coefficient: Float64Array;
  /** phi'(s_P) = alphaHK(s_P) (1 + sigma0 / s_P), zero where alphaHK(s_P) is zero. */
  readonly derivative: Float64Array;
  /** G_P, the crystal conductance summed over the cell's crystal faces, m^3/s. */
  readonly conductance: Float64Array;
  /** J_P, the Jacobian coefficient summed over the cell's crystal faces, m^3/s. */
  readonly jacobian: Float64Array;
}

function requireUniformFacet(problem: NewtonProblem): void {
  validateArm(problem.arm);
  if (problem.arm.kind !== "uniform-facet") throw new Error("solver-axi Newton: only the uniform-facet arm is solved by Newton");
  if (problem.law.facet !== problem.arm.facet || problem.law.set !== problem.arm.set) {
    throw new Error("solver-axi Newton: the prepared law does not match the arm");
  }
}

/** The closure of V1b item 2 at field `u`, cell by cell over the boundary cells in index order. */
export function facetClosure(problem: NewtonProblem, u: Float64Array): FacetClosure {
  const { geometry, physics, law } = problem;
  const { base, halfWidthM } = geometry;
  if (u.length !== base.n) throw new Error("solver-axi Newton: field does not match the operator");
  const surface = new Float64Array(base.n);
  const coefficient = new Float64Array(base.n);
  const derivative = new Float64Array(base.n);
  for (const p of geometry.boundaryCells) {
    const sigmaP = (u[p] as number) + base.sigmaInfinity;
    const s = surfaceValue(law, sigmaP, base.areaFactor[p] as number, halfWidthM, physics.kineticLengthM);
    surface[p] = s;
    coefficient[p] = facetCoefficient(law, s);
    derivative[p] = jacobianCoefficient(law, s);
  }
  return {
    surface,
    coefficient,
    derivative,
    conductance: crystalConductances(geometry, physics, coefficient),
    jacobian: crystalConductances(geometry, physics, derivative),
  };
}

/** A_G, b_G = -G sigma_inf: the operator of the outer test at the closure's field. */
export function picardOperator(problem: NewtonProblem, closure: FacetClosure): AxiOperator {
  return operatorFromCrystal(problem.geometry, problem.arm, closure.conductance, null);
}

/**
 * The Newton system at field `u`: T + diag J with right side J_P u_P - Q_P(u),
 * Q_P(u) = G_P (u_P + sigma_inf), on boundary cells and b_G's elsewhere.
 */
export function newtonSystem(problem: NewtonProblem, closure: FacetClosure, u: Float64Array): AxiOperator {
  const { geometry } = problem;
  const sigmaInfinity = geometry.base.sigmaInfinity;
  const rhs = new Float64Array(geometry.base.n);
  for (const p of geometry.boundaryCells) {
    const value = u[p] as number;
    rhs[p] = (closure.jacobian[p] as number) * value - (closure.conductance[p] as number) * (value + sigmaInfinity);
  }
  return operatorFromCrystal(geometry, problem.arm, closure.jacobian, rhs);
}

/** U, the uptake at `u` in the matrix's units: sum over empty cells of G_P (u_P + sigma_inf). */
export function matrixUptake(op: AxiOperator, u: Float64Array): number {
  let uptake = 0;
  for (let p = 0; p < op.n; p++) {
    if (op.active[p] !== 1) continue;
    uptake += (op.crystalG[p] as number) * ((u[p] as number) + op.sigmaInfinity);
  }
  return uptake;
}

/** The inner targets of V1b item 3 at a field with outer measures `measures` and matrix uptake U. */
export function innerTargets(picard: AxiOperator, measures: ResidualMeasures, matrixUptakeAtU: number): PcgTargets {
  return {
    weight: picard.diag,
    scaledTarget:
      Math.max(AXI_INNER_SCALED_FLOOR, AXI_INNER_FORCING * measures.relativeScaledResidual) * measures.scaledRhsNorm,
    sumTarget: Math.max(AXI_INNER_BALANCE_FLOOR, AXI_INNER_FORCING * measures.balance) * matrixUptakeAtU,
  };
}

/** The outer test of V1b item 3 on the measures of A_G at the current field. */
export function outerTestHolds(measures: ResidualMeasures): boolean {
  return (
    measures.scaledResidualNorm <= AXI_NEWTON_OUTER_LIMIT * measures.scaledRhsNorm &&
    measures.balance <= AXI_BALANCE_LIMIT
  );
}

/** One Newton step as reported: the outer state it started from and its inner solve. */
export interface NewtonStepRecord {
  /** Outer measure m, balance and half-plane uptake (molecules/s) at the iterate the step starts from. */
  readonly outerMeasure: number;
  readonly balance: number;
  readonly uptakeHalf: number;
  /** The inner targets, absolute: D_G-scaled residual norm and residual sum (matrix units). */
  readonly scaledTarget: number;
  readonly sumTarget: number;
  readonly innerConverged: boolean;
  readonly innerIterations: number;
  readonly innerRestarts: number;
  /** ||D_G^-1 (b_J - A_J x)||_2 and sum(b_J - A_J x) at the inner exit, recomputed from the matrix. */
  readonly innerScaledResidualNorm: number;
  readonly innerResidualSum: number;
}

export interface NewtonResult extends ResidualMeasures {
  readonly method: "newton";
  readonly arm: AxiUniformFacetArm;
  /** The final field (the converged one, or the last accepted iterate on a failure). */
  readonly u: Float64Array;
  readonly converged: boolean;
  readonly failure: AxiNewtonFailure | null;
  /** Newton steps taken (linear solves started), and each step's record. */
  readonly newtonSteps: number;
  readonly steps: readonly NewtonStepRecord[];
  /** Inner conjugate-gradient iterations and restarts, summed over the steps. */
  readonly iterations: number;
  readonly restarts: number;
  /** The outer measure m at the start and after each accepted step (the last is the final one). */
  readonly outerMeasures: readonly number[];
  /** A_G, b_G at the final field: the operator whose measures are reported. */
  readonly operator: AxiOperator;
  /** s_P and alphaHK(s_P) at the final field, zero off the boundary cells. */
  readonly surface: Float64Array;
  readonly coefficient: Float64Array;
  /** Empty cells with no path to an outer face (V1b item 3); a positive count refuses the solve. */
  readonly enclosedVaporCells: number;
}

export interface NewtonOptions {
  /** The registered 50 for every solve of the solver; a unit test may pass less to reach the failure. */
  readonly maxSteps?: number;
  /** The registered 20,000 for every inner solve; a unit test may pass less to reach the failure. */
  readonly maxInnerIterations?: number;
}

/** Solve the uniform-facet steady field from `start` by Newton (V1b item 3). Filled cells must start at zero. */
export function solveNewton(problem: NewtonProblem, start: Float64Array, options: NewtonOptions = {}): NewtonResult {
  requireUniformFacet(problem);
  const maxSteps = options.maxSteps ?? AXI_NEWTON_MAX_STEPS;
  const maxInnerIterations = options.maxInnerIterations ?? AXI_PCG_MAX_ITERATIONS;
  const base = problem.geometry.base;
  const n = base.n;
  if (start.length !== n) throw new Error("solver-axi Newton: start field does not match the operator");
  let u: Float64Array = Float64Array.from(start);
  for (let p = 0; p < n; p++) {
    if (!Number.isFinite(u[p] as number)) throw new Error("solver-axi Newton: start field is not finite");
    if (base.active[p] !== 1 && u[p] !== 0) throw new Error("solver-axi Newton: a filled cell must start at zero");
  }
  const enclosed = enclosedVaporCells(base);
  let closure = facetClosure(problem, u);
  let picard = picardOperator(problem, closure);
  let measures = residualMeasures(picard, u);
  const steps: NewtonStepRecord[] = [];
  const outerMeasures: number[] = [measures.relativeScaledResidual];
  let iterations = 0;
  let restarts = 0;
  const finish = (converged: boolean, failure: AxiNewtonFailure | null): NewtonResult => ({
    ...measures,
    method: "newton",
    arm: problem.arm,
    u,
    converged,
    failure,
    newtonSteps: steps.length,
    steps,
    iterations,
    restarts,
    outerMeasures,
    operator: picard,
    surface: closure.surface,
    coefficient: closure.coefficient,
    enclosedVaporCells: enclosed,
  });

  // Refused before it starts: there J and G vanish as the vapor depletes and the matrix turns singular.
  if (enclosed > 0) return finish(false, AXI_ENCLOSED_VAPOR_FAILURE);
  for (;;) {
    const uptake = matrixUptake(picard, u);
    if (!(measures.scaledRhsNorm > 0) || !(uptake > 0)) {
      throw new Error("solver-axi Newton: no crystal face takes up vapor at this iterate (every coefficient is zero)");
    }
    if (outerTestHolds(measures)) return finish(true, null);
    if (steps.length >= maxSteps) return finish(false, AXI_NEWTON_STEP_LIMIT_FAILURE);
    const system = newtonSystem(problem, closure, u);
    const targets = innerTargets(picard, measures, uptake);
    const inner = solvePcgToTargets(system, u, targets, maxInnerIterations);
    iterations += inner.iterations;
    restarts += inner.restarts;
    steps.push({
      outerMeasure: measures.relativeScaledResidual,
      balance: measures.balance,
      uptakeHalf: measures.uptake,
      scaledTarget: targets.scaledTarget,
      sumTarget: targets.sumTarget,
      innerConverged: inner.converged,
      innerIterations: inner.iterations,
      innerRestarts: inner.restarts,
      innerScaledResidualNorm: inner.scaledResidualNorm,
      innerResidualSum: inner.residualSum,
    });
    if (!inner.converged) return finish(false, AXI_PCG_ITERATION_LIMIT_FAILURE);
    u = inner.x;
    closure = facetClosure(problem, u);
    picard = picardOperator(problem, closure);
    measures = residualMeasures(picard, u);
    outerMeasures.push(measures.relativeScaledResidual);
  }
}

// ---------------------------------------------------------------------------------------------
// The top-terrace arm's sibling entry (WP4 V4 protocol, registered 2026-12-01, items 2 and 3).
//
// Each boundary cell has the law of terrace.ts's classification: a top-terrace cell V1b item 2's
// closure with its facet's M1 law and F = 1, every other boundary cell coefficient one with the
// window F (kinetics.ts, cellClosure). A coefficient-one cell's Jacobian coefficient is its own
// conductance (V4 item 3, "Convexity"). V1b item 3 applies with its tests and limits unchanged:
// the outer test 1e-11 with the flux-form balance 1e-9 (outerTestHolds), the inner targets
// max(1e-12, 1e-3 m) and max(1e-9, 1e-3 bal) U (innerTargets), full steps, 50 Newton steps, 20,000
// inner iterations, the named failures and the enclosed-vapor refusal.
//
// The inner sum target's floor is this entry's one parameter (V4 item 3, "Contingency, registered
// now"): V1b's 1e-9 by default, or the registered remedy 0.5e-9, max(0.5e-9, 1e-3 bal) U, which a
// dated plan entry applies only after a top-terrace failure with the registered signature. No other
// value is accepted, and the outer test and every limit stay as they are.

/** The registered remedy's inner sum floor (V4 item 3, "Contingency, registered now"). */
export const AXI_TOP_TERRACE_REMEDY_BALANCE_FLOOR = 0.5e-9;

/** A top-terrace problem: the crystal's geometry under the rule, its classification and the two laws. */
export interface TopTerraceProblem {
  /** The crystal's geometry with base.areaFactor the rule's F: one on top terraces, the window F elsewhere. */
  readonly geometry: AxiCrystalGeometry;
  /** The window F of every cell before the top-terrace reset (assembleCrystalGeometry's own). */
  readonly windowAreaFactor: Float64Array;
  readonly physics: AxiPhysics;
  readonly arm: AxiTopTerraceArm;
  readonly laws: AxiTopTerraceLaws;
  /** terrace.ts's classification of the occupancy; its law per cell is the closure's. */
  readonly classification: TerraceClassification;
}

/**
 * Build the top-terrace problem of an occupancy: the crystal's geometry (faces, areas, the window
 * F), terrace.ts's classification, F = 1 on its top terraces, and the M1 laws at T. Called before
 * every solve, so the classes, faces and area factors follow every completion (V4 item 2).
 */
export function topTerraceProblem(
  grid: AxiGrid,
  filled: Uint8Array,
  physics: AxiPhysics,
  outer: AxiOuter,
  sigmaInfinity: number,
  arm: AxiTopTerraceArm,
  tempC: number,
): TopTerraceProblem {
  validateArm(arm);
  if (arm.kind !== "top-terrace") throw new Error("solver-axi Newton: a top-terrace problem needs the top-terrace arm");
  const geometry = assembleCrystalGeometry(grid, filled, physics, outer, sigmaInfinity);
  const classification = classifyTerraces(grid, filled);
  const areaFactor = terraceAreaFactors(classification, geometry.base.areaFactor);
  return {
    geometry: { ...geometry, base: { ...geometry.base, areaFactor } },
    windowAreaFactor: geometry.base.areaFactor,
    physics,
    arm,
    laws: topTerraceLaws(arm, tempC),
    classification,
  };
}

function requireTopTerrace(problem: TopTerraceProblem): void {
  validateArm(problem.arm);
  if (problem.arm.kind !== "top-terrace") throw new Error("solver-axi Newton: the sibling entry solves only the top-terrace arm");
  const { geometry, classification } = problem;
  if (classification.law.length !== geometry.base.n || problem.windowAreaFactor.length !== geometry.base.n) {
    throw new Error("solver-axi Newton: the classification does not match the operator");
  }
  if (problem.laws.basal.facet !== "basal" || problem.laws.prism.facet !== "prism") {
    throw new Error("solver-axi Newton: the top-terrace laws are not the basal and prism laws");
  }
  if (problem.laws.basal.set !== problem.arm.set || problem.laws.prism.set !== problem.arm.set) {
    throw new Error("solver-axi Newton: the prepared laws do not match the arm's set");
  }
}

/** The top-terrace closure at field `u`, cell by cell over the boundary cells in index order. */
export function topTerraceClosure(problem: TopTerraceProblem, u: Float64Array): FacetClosure {
  const { geometry, physics, laws, classification } = problem;
  const { base, halfWidthM } = geometry;
  if (u.length !== base.n) throw new Error("solver-axi Newton: field does not match the operator");
  const surface = new Float64Array(base.n);
  const coefficient = new Float64Array(base.n);
  const derivative = new Float64Array(base.n);
  for (const p of geometry.boundaryCells) {
    const code = classification.law[p] as number;
    let law: AxiFacetLaw | null;
    if (code === TERRACE_LAW_ONE) law = null;
    else if (code === TERRACE_LAW_BASAL) law = laws.basal;
    else if (code === TERRACE_LAW_PRISM) law = laws.prism;
    else throw new Error(`solver-axi Newton: unknown law ${String(code)} at cell ${p}`);
    const sigmaP = (u[p] as number) + base.sigmaInfinity;
    const cell = cellClosure(law, sigmaP, base.areaFactor[p] as number, halfWidthM, physics.kineticLengthM);
    surface[p] = cell.surface;
    coefficient[p] = cell.coefficient;
    derivative[p] = cell.derivative;
  }
  return {
    surface,
    coefficient,
    derivative,
    conductance: crystalConductances(geometry, physics, coefficient),
    jacobian: crystalConductances(geometry, physics, derivative),
  };
}

/** A_G, b_G = -G sigma_inf at the top-terrace closure's field. */
export function topTerracePicardOperator(problem: TopTerraceProblem, closure: FacetClosure): AxiOperator {
  return operatorFromCrystal(problem.geometry, problem.arm, closure.conductance, null);
}

/** The Newton system T + diag J, right side J_P u_P - Q_P(u) on boundary cells (as newtonSystem). */
export function topTerraceNewtonSystem(problem: TopTerraceProblem, closure: FacetClosure, u: Float64Array): AxiOperator {
  const { geometry } = problem;
  const sigmaInfinity = geometry.base.sigmaInfinity;
  const rhs = new Float64Array(geometry.base.n);
  for (const p of geometry.boundaryCells) {
    const value = u[p] as number;
    rhs[p] = (closure.jacobian[p] as number) * value - (closure.conductance[p] as number) * (value + sigmaInfinity);
  }
  return operatorFromCrystal(geometry, problem.arm, closure.jacobian, rhs);
}

/** V1b's floor or the registered remedy; anything else is refused. */
export function topTerraceBalanceFloor(floor: number | undefined): number {
  if (floor === undefined || floor === AXI_INNER_BALANCE_FLOOR) return AXI_INNER_BALANCE_FLOOR;
  if (floor === AXI_TOP_TERRACE_REMEDY_BALANCE_FLOOR) return AXI_TOP_TERRACE_REMEDY_BALANCE_FLOOR;
  throw new Error(
    `solver-axi Newton: the inner sum floor is V1b's ${String(AXI_INNER_BALANCE_FLOOR)} or the registered remedy ` +
      `${String(AXI_TOP_TERRACE_REMEDY_BALANCE_FLOOR)}, not ${String(floor)}`,
  );
}

/** The inner targets: innerTargets itself at V1b's floor; at the remedy only the sum target's floor differs. */
export function topTerraceInnerTargets(
  picard: AxiOperator,
  measures: ResidualMeasures,
  matrixUptakeAtU: number,
  balanceFloor: number,
): PcgTargets {
  const targets = innerTargets(picard, measures, matrixUptakeAtU);
  if (topTerraceBalanceFloor(balanceFloor) === AXI_INNER_BALANCE_FLOOR) return targets;
  return { ...targets, sumTarget: Math.max(balanceFloor, AXI_INNER_FORCING * measures.balance) * matrixUptakeAtU };
}

export interface TopTerraceNewtonOptions extends NewtonOptions {
  /** V1b's 1e-9 (the default) or the registered remedy 0.5e-9 (V4 item 3); never a command-line flag. */
  readonly innerBalanceFloor?: number;
}

export interface TopTerraceNewtonResult extends ResidualMeasures {
  readonly method: "newton";
  readonly arm: AxiTopTerraceArm;
  /** The final field (the converged one, or the last accepted iterate on a failure). */
  readonly u: Float64Array;
  readonly converged: boolean;
  readonly failure: AxiNewtonFailure | null;
  readonly newtonSteps: number;
  readonly steps: readonly NewtonStepRecord[];
  readonly iterations: number;
  readonly restarts: number;
  readonly outerMeasures: readonly number[];
  /** A_G, b_G at the final field; its areaFactor is the rule's F. */
  readonly operator: AxiOperator;
  /** s_P, the coefficient and phi' (one on coefficient-one cells) at the final field; zero off the boundary cells. */
  readonly surface: Float64Array;
  readonly coefficient: Float64Array;
  readonly enclosedVaporCells: number;
  /** The classification the solve used, and the inner sum floor it ran with. */
  readonly classification: TerraceClassification;
  readonly innerBalanceFloor: number;
}

/** Solve the top-terrace steady field from `start` by Newton (V4 item 3). Filled cells must start at zero. */
export function solveTopTerrace(
  problem: TopTerraceProblem,
  start: Float64Array,
  options: TopTerraceNewtonOptions = {},
): TopTerraceNewtonResult {
  requireTopTerrace(problem);
  const maxSteps = options.maxSteps ?? AXI_NEWTON_MAX_STEPS;
  const maxInnerIterations = options.maxInnerIterations ?? AXI_PCG_MAX_ITERATIONS;
  const balanceFloor = topTerraceBalanceFloor(options.innerBalanceFloor);
  const base = problem.geometry.base;
  const n = base.n;
  if (start.length !== n) throw new Error("solver-axi Newton: start field does not match the operator");
  let u: Float64Array = Float64Array.from(start);
  for (let p = 0; p < n; p++) {
    if (!Number.isFinite(u[p] as number)) throw new Error("solver-axi Newton: start field is not finite");
    if (base.active[p] !== 1 && u[p] !== 0) throw new Error("solver-axi Newton: a filled cell must start at zero");
  }
  const enclosed = enclosedVaporCells(base);
  let closure = topTerraceClosure(problem, u);
  let picard = topTerracePicardOperator(problem, closure);
  let measures = residualMeasures(picard, u);
  const steps: NewtonStepRecord[] = [];
  const outerMeasures: number[] = [measures.relativeScaledResidual];
  let iterations = 0;
  let restarts = 0;
  const finish = (converged: boolean, failure: AxiNewtonFailure | null): TopTerraceNewtonResult => ({
    ...measures,
    method: "newton",
    arm: problem.arm,
    u,
    converged,
    failure,
    newtonSteps: steps.length,
    steps,
    iterations,
    restarts,
    outerMeasures,
    operator: picard,
    surface: closure.surface,
    coefficient: closure.coefficient,
    enclosedVaporCells: enclosed,
    classification: problem.classification,
    innerBalanceFloor: balanceFloor,
  });

  // Refused before it starts: there J and G vanish as the vapor depletes and the matrix turns singular.
  if (enclosed > 0) return finish(false, AXI_ENCLOSED_VAPOR_FAILURE);
  for (;;) {
    const uptake = matrixUptake(picard, u);
    if (!(measures.scaledRhsNorm > 0) || !(uptake > 0)) {
      throw new Error("solver-axi Newton: no crystal face takes up vapor at this iterate (every coefficient is zero)");
    }
    if (outerTestHolds(measures)) return finish(true, null);
    if (steps.length >= maxSteps) return finish(false, AXI_NEWTON_STEP_LIMIT_FAILURE);
    const system = topTerraceNewtonSystem(problem, closure, u);
    const targets = topTerraceInnerTargets(picard, measures, uptake, balanceFloor);
    const inner = solvePcgToTargets(system, u, targets, maxInnerIterations);
    iterations += inner.iterations;
    restarts += inner.restarts;
    steps.push({
      outerMeasure: measures.relativeScaledResidual,
      balance: measures.balance,
      uptakeHalf: measures.uptake,
      scaledTarget: targets.scaledTarget,
      sumTarget: targets.sumTarget,
      innerConverged: inner.converged,
      innerIterations: inner.iterations,
      innerRestarts: inner.restarts,
      innerScaledResidualNorm: inner.scaledResidualNorm,
      innerResidualSum: inner.residualSum,
    });
    if (!inner.converged) return finish(false, AXI_PCG_ITERATION_LIMIT_FAILURE);
    u = inner.x;
    closure = topTerraceClosure(problem, u);
    picard = topTerracePicardOperator(problem, closure);
    measures = residualMeasures(picard, u);
    outerMeasures.push(measures.relativeScaledResidual);
  }
}

// ---------------------------------------------------------------------------------------------
// January's sibling entry (WP4 January protocol, registered 2026-12-01, items 1 to 4).
//
// Each boundary cell has its arm's own law: under all-top, stepped.ts's all-top classification (every
// run a top terrace) gives every basal- or prism-facing cell V1b item 2's closure with its facing's M1
// law and F = 1 (cellClosure, as a top-terrace cell), and every kink and concave cell coefficient one
// with the window F; under slope, every facing cell takes the composite closure with its g held fixed
// (kinetics.ts, compositeCellClosure) and the window F, and every kink and concave cell coefficient
// one with the window F. V4 item 3 applies unchanged to both arms: the outer test 1e-11 with the
// flux-form balance 1e-9, V1b's inner targets and limits, full steps, 50 Newton steps, 20,000 inner
// iterations, the named failures and the enclosed-vapor refusal. V4 item 3's balance-gap remedy
// extends to this entry (January item 4): the inner sum floor is V1b's 1e-9 by default, or the
// registered remedy 0.5e-9 after a dated plan entry; no other value is accepted.

/** slope's per-cell tilt and g at one event (January item 3): zero off the facing cells. */
export interface SteppedSlopeCells {
  /** K, the window's reach in cells each way, floor(R_w / h + 1e-9). */
  readonly windowCells: number;
  /** t of every facing cell, m per m. */
  readonly tilt: Float64Array;
  /** g(t) of every facing cell, held through the event's solve, step and readouts. */
  readonly g: Float64Array;
  /** The number of points in every facing cell's window (its own point included). */
  readonly windowPoints: Uint16Array;
}

/** One event's problem under all-top or slope: the geometry under the arm's F, the classes and laws. */
export interface SteppedProblem {
  /** The crystal's geometry with base.areaFactor the arm's F: all-top one on facing cells; slope the window F. */
  readonly geometry: AxiCrystalGeometry;
  /** The window F of every cell (assembleCrystalGeometry's own). */
  readonly windowAreaFactor: Float64Array;
  readonly physics: AxiPhysics;
  readonly arm: AxiSteppedArm;
  readonly laws: AxiTopTerraceLaws;
  /** terrace.ts's class of every cell (V4 item 2, clauses 1 and 2). */
  readonly cellClass: Uint8Array;
  /** The arm's law of every boundary cell (TERRACE_LAW_*); TERRACE_LAW_ONE elsewhere, where it is never used. */
  readonly law: Uint8Array;
  /** all-top and corner-basal: its classification (every run a top terrace), whose law is `law`; null under slope. */
  readonly classification: TerraceClassification | null;
  /** slope: each facing cell's t and g from this occupancy and these fills; null under all-top and corner-basal. */
  readonly slope: SteppedSlopeCells | null;
}

/**
 * Build one event's problem under all-top or slope (January items 2 and 3), from the occupancy and,
 * under slope, the fills at that event's solve: the crystal's geometry (faces, areas, the window F),
 * the classes, the arm's law and F per cell, and under slope every facing cell's window, t and g,
 * each through stepped.ts's exports. Called before every solve, so the classes, faces, area factors
 * and g follow every completion and the fills at each solve; it never reads the field. corner-basal
 * (follow-up item 1) is all-top's branch with stepped.ts's cornerBasalClassification in its place.
 */
export function steppedProblem(
  grid: AxiGrid,
  filled: Uint8Array,
  fill: Float64Array,
  physics: AxiPhysics,
  outer: AxiOuter,
  sigmaInfinity: number,
  arm: AxiSteppedArm,
  tempC: number,
): SteppedProblem {
  validateArm(arm);
  if (!isSteppedArm(arm)) throw new Error("solver-axi Newton: a stepped problem needs the all-top or slope arm");
  const n = grid.nr * grid.nz;
  if (filled.length !== n || fill.length !== n) throw new Error("solver-axi Newton: occupancy or fills do not match the grid");
  const geometry = assembleCrystalGeometry(grid, filled, physics, outer, sigmaInfinity);
  const laws = steppedLaws(arm, tempC);
  if (arm.kind === "all-top") {
    const classification = allTopClassification(grid, filled);
    const areaFactor = terraceAreaFactors(classification, geometry.base.areaFactor);
    return {
      geometry: { ...geometry, base: { ...geometry.base, areaFactor } },
      windowAreaFactor: geometry.base.areaFactor,
      physics,
      arm,
      laws,
      cellClass: classification.cellClass,
      law: classification.law,
      classification,
      slope: null,
    };
  }
  if (arm.kind === "corner-basal") {
    // The follow-up's branch: all-top's, with the corner-basal classification (the basal law on kink and
    // concave cells, all-top's runs, top flags and classes); terraceAreaFactors keeps their window F.
    const classification = cornerBasalClassification(grid, filled);
    const areaFactor = terraceAreaFactors(classification, geometry.base.areaFactor);
    return {
      geometry: { ...geometry, base: { ...geometry.base, areaFactor } },
      windowAreaFactor: geometry.base.areaFactor,
      physics,
      arm,
      laws,
      cellClass: classification.cellClass,
      law: classification.law,
      classification,
      slope: null,
    };
  }
  const cellClass = terraceCellClasses(grid, filled);
  const law = slopeLaws(cellClass);
  const windowCells = slopeWindowCells(grid.cellSizeM, arm.tiltWindowM);
  const tilt = new Float64Array(n);
  const g = new Float64Array(n);
  const windowPoints = new Uint16Array(n);
  for (const p of geometry.boundaryCells) {
    const kind = cellClass[p] as number;
    if (kind === TERRACE_NONE) throw new Error(`solver-axi Newton: boundary cell ${p} has no class`);
    if (law[p] === TERRACE_LAW_ONE) continue;
    const window = slopeWindow(grid, filled, fill, p, kind, windowCells);
    const t = slopeTilt(window);
    tilt[p] = t;
    g[p] = slopeG(t, slopeStepHeightM(kind));
    windowPoints[p] = window.x.length;
  }
  return {
    geometry,
    windowAreaFactor: geometry.base.areaFactor,
    physics,
    arm,
    laws,
    cellClass,
    law,
    classification: null,
    slope: { windowCells, tilt, g, windowPoints },
  };
}

function requireStepped(problem: SteppedProblem): void {
  validateArm(problem.arm);
  if (!isSteppedArm(problem.arm)) throw new Error("solver-axi Newton: the stepped entry solves only the all-top and slope arms");
  const { geometry } = problem;
  const n = geometry.base.n;
  if (problem.law.length !== n || problem.cellClass.length !== n || problem.windowAreaFactor.length !== n) {
    throw new Error("solver-axi Newton: the laws do not match the operator");
  }
  if (problem.laws.basal.facet !== "basal" || problem.laws.prism.facet !== "prism") {
    throw new Error("solver-axi Newton: the stepped laws are not the basal and prism laws");
  }
  if (problem.laws.basal.set !== problem.arm.set || problem.laws.prism.set !== problem.arm.set) {
    throw new Error("solver-axi Newton: the prepared laws do not match the arm's set");
  }
  if (problem.arm.kind === "slope") {
    const slope = problem.slope;
    if (slope === null || slope.g.length !== n || slope.tilt.length !== n) throw new Error("solver-axi Newton: a slope problem needs each cell's g");
  } else if (problem.slope !== null || problem.classification === null) {
    throw new Error("solver-axi Newton: an all-top problem carries its classification and no g");
  }
}

/** The stepped closure at field `u`, cell by cell over the boundary cells in index order. */
export function steppedClosure(problem: SteppedProblem, u: Float64Array): FacetClosure {
  const { geometry, physics, laws, slope } = problem;
  const { base, halfWidthM } = geometry;
  if (u.length !== base.n) throw new Error("solver-axi Newton: field does not match the operator");
  const surface = new Float64Array(base.n);
  const coefficient = new Float64Array(base.n);
  const derivative = new Float64Array(base.n);
  for (const p of geometry.boundaryCells) {
    const code = problem.law[p] as number;
    let law: AxiFacetLaw | null;
    if (code === TERRACE_LAW_ONE) law = null;
    else if (code === TERRACE_LAW_BASAL) law = laws.basal;
    else if (code === TERRACE_LAW_PRISM) law = laws.prism;
    else throw new Error(`solver-axi Newton: unknown law ${String(code)} at cell ${p}`);
    const sigmaP = (u[p] as number) + base.sigmaInfinity;
    const factor = base.areaFactor[p] as number;
    const cell =
      law === null || slope === null
        ? cellClosure(law, sigmaP, factor, halfWidthM, physics.kineticLengthM)
        : compositeCellClosure(law, slope.g[p] as number, sigmaP, factor, halfWidthM, physics.kineticLengthM);
    surface[p] = cell.surface;
    coefficient[p] = cell.coefficient;
    derivative[p] = cell.derivative;
  }
  return {
    surface,
    coefficient,
    derivative,
    conductance: crystalConductances(geometry, physics, coefficient),
    jacobian: crystalConductances(geometry, physics, derivative),
  };
}

/** A_G, b_G = -G sigma_inf at the stepped closure's field. */
export function steppedPicardOperator(problem: SteppedProblem, closure: FacetClosure): AxiOperator {
  return operatorFromCrystal(problem.geometry, problem.arm, closure.conductance, null);
}

/** The Newton system T + diag J, right side J_P u_P - Q_P(u) on boundary cells (as newtonSystem). */
export function steppedNewtonSystem(problem: SteppedProblem, closure: FacetClosure, u: Float64Array): AxiOperator {
  const { geometry } = problem;
  const sigmaInfinity = geometry.base.sigmaInfinity;
  const rhs = new Float64Array(geometry.base.n);
  for (const p of geometry.boundaryCells) {
    const value = u[p] as number;
    rhs[p] = (closure.jacobian[p] as number) * value - (closure.conductance[p] as number) * (value + sigmaInfinity);
  }
  return operatorFromCrystal(geometry, problem.arm, closure.jacobian, rhs);
}

/** The stepped entry's options: solveTopTerrace's, the inner sum floor included (V1b's or the remedy). */
export type SteppedNewtonOptions = TopTerraceNewtonOptions;

export interface SteppedNewtonResult extends ResidualMeasures {
  readonly method: "newton";
  readonly arm: AxiSteppedArm;
  /** The final field (the converged one, or the last accepted iterate on a failure). */
  readonly u: Float64Array;
  readonly converged: boolean;
  readonly failure: AxiNewtonFailure | null;
  readonly newtonSteps: number;
  readonly steps: readonly NewtonStepRecord[];
  readonly iterations: number;
  readonly restarts: number;
  readonly outerMeasures: readonly number[];
  /** A_G, b_G at the final field; its areaFactor is the arm's F. */
  readonly operator: AxiOperator;
  /** s_P, the coefficient and phi' (one on coefficient-one cells) at the final field; zero off the boundary cells. */
  readonly surface: Float64Array;
  readonly coefficient: Float64Array;
  readonly enclosedVaporCells: number;
  /** The classes, laws, all-top classification and slope g the solve used (the problem's own arrays). */
  readonly cellClass: Uint8Array;
  readonly law: Uint8Array;
  readonly classification: TerraceClassification | null;
  readonly slope: SteppedSlopeCells | null;
  readonly innerBalanceFloor: number;
}

/** Solve an all-top or slope steady field from `start` by Newton (January item 4). Filled cells must start at zero. */
export function solveStepped(problem: SteppedProblem, start: Float64Array, options: SteppedNewtonOptions = {}): SteppedNewtonResult {
  requireStepped(problem);
  const maxSteps = options.maxSteps ?? AXI_NEWTON_MAX_STEPS;
  const maxInnerIterations = options.maxInnerIterations ?? AXI_PCG_MAX_ITERATIONS;
  const balanceFloor = topTerraceBalanceFloor(options.innerBalanceFloor);
  const base = problem.geometry.base;
  const n = base.n;
  if (start.length !== n) throw new Error("solver-axi Newton: start field does not match the operator");
  let u: Float64Array = Float64Array.from(start);
  for (let p = 0; p < n; p++) {
    if (!Number.isFinite(u[p] as number)) throw new Error("solver-axi Newton: start field is not finite");
    if (base.active[p] !== 1 && u[p] !== 0) throw new Error("solver-axi Newton: a filled cell must start at zero");
  }
  const enclosed = enclosedVaporCells(base);
  let closure = steppedClosure(problem, u);
  let picard = steppedPicardOperator(problem, closure);
  let measures = residualMeasures(picard, u);
  const steps: NewtonStepRecord[] = [];
  const outerMeasures: number[] = [measures.relativeScaledResidual];
  let iterations = 0;
  let restarts = 0;
  const finish = (converged: boolean, failure: AxiNewtonFailure | null): SteppedNewtonResult => ({
    ...measures,
    method: "newton",
    arm: problem.arm,
    u,
    converged,
    failure,
    newtonSteps: steps.length,
    steps,
    iterations,
    restarts,
    outerMeasures,
    operator: picard,
    surface: closure.surface,
    coefficient: closure.coefficient,
    enclosedVaporCells: enclosed,
    cellClass: problem.cellClass,
    law: problem.law,
    classification: problem.classification,
    slope: problem.slope,
    innerBalanceFloor: balanceFloor,
  });

  // Refused before it starts: there J and G vanish as the vapor depletes and the matrix turns singular.
  if (enclosed > 0) return finish(false, AXI_ENCLOSED_VAPOR_FAILURE);
  for (;;) {
    const uptake = matrixUptake(picard, u);
    if (!(measures.scaledRhsNorm > 0) || !(uptake > 0)) {
      throw new Error("solver-axi Newton: no crystal face takes up vapor at this iterate (every coefficient is zero)");
    }
    if (outerTestHolds(measures)) return finish(true, null);
    if (steps.length >= maxSteps) return finish(false, AXI_NEWTON_STEP_LIMIT_FAILURE);
    const system = steppedNewtonSystem(problem, closure, u);
    const targets = topTerraceInnerTargets(picard, measures, uptake, balanceFloor);
    const inner = solvePcgToTargets(system, u, targets, maxInnerIterations);
    iterations += inner.iterations;
    restarts += inner.restarts;
    steps.push({
      outerMeasure: measures.relativeScaledResidual,
      balance: measures.balance,
      uptakeHalf: measures.uptake,
      scaledTarget: targets.scaledTarget,
      sumTarget: targets.sumTarget,
      innerConverged: inner.converged,
      innerIterations: inner.iterations,
      innerRestarts: inner.restarts,
      innerScaledResidualNorm: inner.scaledResidualNorm,
      innerResidualSum: inner.residualSum,
    });
    if (!inner.converged) return finish(false, AXI_PCG_ITERATION_LIMIT_FAILURE);
    u = inner.x;
    closure = steppedClosure(problem, u);
    picard = steppedPicardOperator(problem, closure);
    measures = residualMeasures(picard, u);
    outerMeasures.push(measures.relativeScaledResidual);
  }
}

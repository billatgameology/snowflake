// SCRATCH design probe for WP4 V4 (faceted column at -5 C, M1). Not evidence, not registered.
// Builds the WP4 design note's top-terrace rule on top of solver-axi (imported read-only from the
// worktree), with the V1b closure and Newton iteration copied in structure from newton.ts, and
// event stepping to a fixed time. No repository file is edited.
//
// Rule as implemented here (readings marked R#):
//  R1 Boundary cell: empty cell with a filled face neighbour (solver-axi's crystalFaceMask; the axis
//     and the mirror plane are not faces).
//  R2 Facing: exactly one filled face neighbour, in z -> basal-facing (up if it is below, down if
//     above); exactly one, in r -> prism-facing (out if the ice is at smaller r, in if larger);
//     filled neighbours in both r and z -> kink; two in the same direction only (S and N, or W and
//     E) -> concave ("deeper concave", design note). Kink and concave cells are never terrace cells.
//  R3 Run: a maximal set of adjacent cells of the same facing and the same sense along the terrace
//     direction (r for basal, z for prism), in one row (basal) or one column (prism).
//  R4 End of a run: at the axis (basal run reaching i = 0) or the mirror plane (prism run reaching
//     j = 0); otherwise the end is an "outside edge" when the supporting layer (the filled cells the
//     run sits on) does not continue beyond the end, i.e. the cell diagonally beyond the end cell in
//     the supporting row/column is empty. When the support continues, the neighbour beyond the end
//     is necessarily a kink or concave cell: a step rises from the terrace.
//  R5 Top terrace: both ends are axis, mirror plane or outside edge.
//  R6 Kinetics: top-terrace basal-facing cells take core's alphaHK("basal", T, s, M1), prism-facing
//     ones alphaHK("prism", T, s, M1), at the cell's own surface value s from the V1b closure
//     (bisection, solver-axi's surfaceValue) with F = 1. Every other boundary cell takes coefficient
//     one with the solver's window area factor F: conductance D A / (h/2 + F X0) per crystal face,
//     the constant arm's conductance at alphaHK 1, linear in the field. (Coefficient one is used for
//     any sign of the cell value; the probe counts cells with sigma_P <= 0, expected never.)
//  R7 One coefficient per cell, shared by all its crystal faces (as V1b).
//  R8 Stepping: exact event stepping as solver-axi's growCrystal (advance to the earliest completion,
//     complete every f >= 1 - 1e-12 with a rounding credit, reclassify, re-solve warm), but ending at
//     a fixed time: the last step is cut at t_end and fills advance partially. Optional K > 1:
//     several completions per solve (each cell completes at its own time inside the step at frozen
//     rates; new boundary cells start only at the next solve; no fill passes one, no excess moves).
// Newton: undamped, outer test ||D_G^-1 (b_G - A_G u)|| <= 1e-11 ||D_G^-1 b_G|| and balance 1e-9,
// inner targets of V1b item 3, all through solver-axi's own exported functions.
//
// EXTENSION (2026-12-01; scratch, not evidence). Copied from ../v4lib.mts, which is unchanged, and
// extended for the V4 brief's two control arms on the same case:
//  - arm "uniform-facet" (V1b's arm, facet basal, set M1): core's M1 basal law on every crystal face
//    at the cell's own surface value from the V1b closure, with the solver's window area factor F on
//    every boundary cell (no reset to 1). The field solve is the probe's Newton port solveMixed with
//    every boundary cell on the basal law and solver-axi's assembleCrystalGeometry unchanged, which
//    is solveNewton's arithmetic (selftest-ext.mts proves it bit for bit on the start cylinder;
//    crosscheck.mts compares whole trajectories with solver-axi's growCrystal).
//  - arm "constant" (V1's arm, alphaHK 0.1): G = D A / (h/2 + F X0 / 0.1) per crystal face, linear,
//    with the window F; the operator from solver-axi's assembleOperator and the solve from its
//    solvePcg (item 3's 1e-12 test), exactly as growCrystal does for that arm.
//  - a readout at tReadS that does not change the trajectory: at the event whose step would reach or
//    pass tReadS (the end rule's test, earliest >= tReadS - t), fills advance to tReadS on a copy
//    (min(f, 1), no completion) and the field is the last solve's.
//  - per-solve samples of the shape and of the end-face surface values; the core margin (brief
//    check 13's quantity); per-event records for the growCrystal cross-check.
// The top-terrace arm (the default) runs the probe's code unchanged.

const WT ="file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
export const axi: any = await import(`${WT}/solver-axi/src/index.ts`);
export const core: any = await import(`${WT}/core/src/libbrecht.ts`);

export const NONE = 0;
export const BASAL_UP = 1;
export const BASAL_DOWN = 2;
export const PRISM_OUT = 3;
export const PRISM_IN = 4;
export const KINK = 5;
export const CONCAVE = 6;
export const LAW_ONE = 0;
export const LAW_BASAL = 1;
export const LAW_PRISM = 2;
export const LAW_CONST = 3; // extension: the constant arm (statistics only; its solve is solvePcg's)

export type ArmName = "top-terrace" | "uniform-facet" | "constant";
export const ARM_NAMES: readonly ArmName[] = ["top-terrace", "uniform-facet", "constant"];

export interface Run {
  kind: number;
  line: number; // row j for basal runs, column i for prism runs
  a: number;
  b: number;
  endA: string; // "axis" | "mirror" | "edge" | "step"
  endB: string;
  top: boolean;
}

export interface Classification {
  cls: Uint8Array;
  terrace: Uint8Array;
  law: Uint8Array;
  runs: Run[];
}

export function classify(nr: number, nz: number, filled: Uint8Array): Classification {
  const n = nr * nz;
  const cls = new Uint8Array(n);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      if (filled[p] === 1) continue;
      const W = i > 0 && filled[p - 1] === 1;
      const E = i + 1 < nr && filled[p + 1] === 1;
      const S = j > 0 && filled[p - nr] === 1;
      const N = j + 1 < nz && filled[p + nr] === 1;
      const r = W || E;
      const z = S || N;
      if (!r && !z) continue;
      if (r && z) cls[p] = KINK;
      else if (z) cls[p] = S && N ? CONCAVE : S ? BASAL_UP : BASAL_DOWN;
      else cls[p] = W && E ? CONCAVE : W ? PRISM_OUT : PRISM_IN;
    }
  }
  const terrace = new Uint8Array(n);
  const law = new Uint8Array(n);
  const runs: Run[] = [];
  // Basal runs along r, row by row.
  for (let j = 0; j < nz; j++) {
    let i = 0;
    while (i < nr) {
      const c = cls[i + nr * j] as number;
      if (c !== BASAL_UP && c !== BASAL_DOWN) {
        i++;
        continue;
      }
      let b = i;
      while (b + 1 < nr && cls[b + 1 + nr * j] === c) b++;
      const js = c === BASAL_UP ? j - 1 : j + 1;
      const endA = i === 0 ? "axis" : filled[i - 1 + nr * js] === 1 ? "step" : "edge";
      const endB = b === nr - 1 ? "edge" : filled[b + 1 + nr * js] === 1 ? "step" : "edge";
      const top = endA !== "step" && endB !== "step";
      runs.push({ kind: c, line: j, a: i, b, endA, endB, top });
      if (top) {
        for (let k = i; k <= b; k++) {
          terrace[k + nr * j] = 1;
          law[k + nr * j] = LAW_BASAL;
        }
      }
      i = b + 1;
    }
  }
  // Prism runs along z, column by column.
  for (let i = 0; i < nr; i++) {
    let j = 0;
    while (j < nz) {
      const c = cls[i + nr * j] as number;
      if (c !== PRISM_OUT && c !== PRISM_IN) {
        j++;
        continue;
      }
      let b = j;
      while (b + 1 < nz && cls[i + nr * (b + 1)] === c) b++;
      const is = c === PRISM_OUT ? i - 1 : i + 1;
      const endA = j === 0 ? "mirror" : filled[is + nr * (j - 1)] === 1 ? "step" : "edge";
      const endB = b === nz - 1 ? "edge" : filled[is + nr * (b + 1)] === 1 ? "step" : "edge";
      const top = endA !== "step" && endB !== "step";
      runs.push({ kind: c, line: i, a: j, b, endA, endB, top });
      if (top) {
        for (let k = j; k <= b; k++) {
          terrace[i + nr * k] = 1;
          law[i + nr * k] = LAW_PRISM;
        }
      }
      j = b + 1;
    }
  }
  return { cls, terrace, law, runs };
}

const LABEL = { kind: "v4-top-terrace-probe" };

export interface Closure {
  surface: Float64Array;
  coefficient: Float64Array;
  derivative: Float64Array;
  conductance: Float64Array;
  jacobian: Float64Array;
  nonPositive: number;
}

export interface MixedProblem {
  geom: any; // AxiCrystalGeometry with base.areaFactor replaced by the probe's F
  physics: any;
  law: Uint8Array;
  laws: { basal: any; prism: any };
  sigmaInf: number;
}

export function mixedClosure(prob: MixedProblem, u: Float64Array): Closure {
  const { geom, physics, law, laws, sigmaInf } = prob;
  const base = geom.base;
  const n = base.n;
  const surface = new Float64Array(n);
  const coefficient = new Float64Array(n);
  const derivative = new Float64Array(n);
  let nonPositive = 0;
  const halfWidth = geom.halfWidthM;
  const X0 = physics.kineticLengthM;
  for (const p of geom.boundaryCells as Int32Array) {
    const sigmaP = (u[p] as number) + sigmaInf;
    const kind = law[p] as number;
    const F = base.areaFactor[p] as number;
    if (kind === LAW_ONE) {
      if (!(sigmaP > 0)) nonPositive++;
      coefficient[p] = 1;
      derivative[p] = 1;
      // Surface value of the linear closure, for reporting only: (sigma - s)/(h/2) = s/(F X0).
      surface[p] = (sigmaP * (F * X0)) / (F * X0 + halfWidth);
    } else {
      const lw = kind === LAW_BASAL ? laws.basal : laws.prism;
      const s = axi.surfaceValue(lw, sigmaP, F, halfWidth, X0);
      surface[p] = s;
      coefficient[p] = axi.facetCoefficient(lw, s);
      derivative[p] = axi.jacobianCoefficient(lw, s);
      if (!(sigmaP > 0)) nonPositive++;
    }
  }
  return {
    surface,
    coefficient,
    derivative,
    conductance: axi.crystalConductances(geom, physics, coefficient),
    jacobian: axi.crystalConductances(geom, physics, derivative),
    nonPositive,
  };
}

export interface MixedResult {
  converged: boolean;
  failure: string | null;
  u: Float64Array;
  closure: Closure;
  picard: any;
  measures: any;
  newtonSteps: number;
  iterations: number;
  restarts: number;
  outer: number[];
  enclosed: number;
}

export function solveMixed(prob: MixedProblem, start: Float64Array): MixedResult {
  const base = prob.geom.base;
  const n = base.n;
  let u = Float64Array.from(start);
  const enclosed = axi.enclosedVaporCells(base) as number;
  let cl = mixedClosure(prob, u);
  let picard = axi.operatorFromCrystal(prob.geom, LABEL, cl.conductance, null);
  let measures = axi.residualMeasures(picard, u);
  const outer: number[] = [measures.relativeScaledResidual];
  let steps = 0;
  let iterations = 0;
  let restarts = 0;
  const finish = (converged: boolean, failure: string | null): MixedResult => ({
    converged,
    failure,
    u,
    closure: cl,
    picard,
    measures,
    newtonSteps: steps,
    iterations,
    restarts,
    outer,
    enclosed,
  });
  if (enclosed > 0) return finish(false, "enclosed-vapor");
  for (;;) {
    const uptake = axi.matrixUptake(picard, u) as number;
    if (!(measures.scaledRhsNorm > 0) || !(uptake > 0)) throw new Error("probe Newton: no uptake at this iterate");
    if (axi.outerTestHolds(measures)) return finish(true, null);
    if (steps >= axi.AXI_NEWTON_MAX_STEPS) return finish(false, "newton-step-limit");
    const rhs = new Float64Array(n);
    for (const p of prob.geom.boundaryCells as Int32Array) {
      const value = u[p] as number;
      rhs[p] = (cl.jacobian[p] as number) * value - (cl.conductance[p] as number) * (value + prob.sigmaInf);
    }
    const system = axi.operatorFromCrystal(prob.geom, LABEL, cl.jacobian, rhs);
    const targets = axi.innerTargets(picard, measures, uptake);
    const inner = axi.solvePcgToTargets(system, u, targets);
    steps++;
    iterations += inner.iterations as number;
    restarts += inner.restarts as number;
    if (!inner.converged) return finish(false, "pcg-iteration-limit");
    // CHALLENGE: the inner solve's exit against the outer test's two measures.
    if (newtonDiag.enabled) {
      const scaledFloor = targets.scaledTarget === axi.AXI_INNER_SCALED_FLOOR * measures.scaledRhsNorm;
      const sumFloor = targets.sumTarget === axi.AXI_INNER_BALANCE_FLOOR * uptake;
      const exitSum = Math.abs(inner.residualSum as number) / uptake;
      newtonDiag.inner++;
      if (inner.iterations === 0) newtonDiag.zeroIteration++;
      if (scaledFloor && sumFloor && exitSum > 0.5e-9) newtonDiag.sumBindsAtFloors++;
      if (exitSum > newtonDiag.maxExitSumAtScaledFloor && scaledFloor) newtonDiag.maxExitSumAtScaledFloor = exitSum;
    }
    u = inner.x;
    cl = mixedClosure(prob, u);
    picard = axi.operatorFromCrystal(prob.geom, LABEL, cl.conductance, null);
    measures = axi.residualMeasures(picard, u);
    outer.push(measures.relativeScaledResidual);
    if (newtonDiag.enabled) {
      // Balance as the inner solve measures it (sum of the Picard residual over U) beside the outer test's.
      const r = new Float64Array(n);
      axi.residual(picard, u, r);
      let s = 0;
      for (let p = 0; p < n; p++) s += r[p] as number;
      const U2 = axi.matrixUptake(picard, u) as number;
      const gap = measures.balance - Math.abs(s) / U2;
      newtonDiag.maxAbsGap = Math.max(newtonDiag.maxAbsGap, Math.abs(gap));
      if (measures.relativeScaledResidual <= 1e-12 && Math.abs(s) / U2 <= 1e-9 && measures.balance > 1e-9) newtonDiag.stallStates++;
      if (measures.balance > 0.9e-9 && measures.balance <= 1e-9) newtonDiag.nearLimitBalances++;
    }
  }
}

// CHALLENGE: counters for the balance-measure stall (see balance-gap.mts).
export const newtonDiag = {
  enabled: false,
  inner: 0,
  zeroIteration: 0,
  sumBindsAtFloors: 0,
  maxExitSumAtScaledFloor: 0,
  maxAbsGap: 0,
  stallStates: 0,
  nearLimitBalances: 0,
};

// ---------------------------------------------------------------------------------------------
// Measurements of a crystal state (filled cells plus partial fills), half plane.

export interface Shape {
  halfLengthM: number; // max over ice columns of H_i
  axisHeightM: number; // H_0
  hollowDepthM: number; // halfLength - H_0
  rimColumn: number; // argmax column of H_i
  equatorRadiusM: number; // R_0 (row j = 0)
  maxRadiusM: number; // max over ice rows of R_j
  volumeM3: number; // both halves: 2 (completed + sum f V)
  H: number[]; // H_i per column with ice (core columns)
  R: number[]; // R_j per row with ice
  oneCellRimCells: number; // filled cells whose two radial neighbours are empty (axis mirrored)
  oneCellPlateCells: number; // filled cells whose two axial neighbours are empty (mirror plane mirrored)
  tops: number[]; // extension: the highest filled row of each ice column (the rows behind H)
  completedHollowCells: number; // extension: max(tops) - tops[0], completed cells only (no fills)
}

// H_i: top edge of the highest filled cell of column i plus h times the fill of the cell above it.
// R_j: outer edge of the outermost filled cell of row j plus h times the fill of the cell beyond it.
export function measureShape(grid: any, filled: Uint8Array, fill: Float64Array): Shape {
  const { nr, nz, re, ze } = grid;
  const h = grid.cellSizeM;
  const H: number[] = [];
  const R: number[] = [];
  const tops: number[] = [];
  let halfLength = -Infinity;
  let rimColumn = -1;
  for (let i = 0; i < grid.coreCellsR; i++) {
    let top = -1;
    for (let j = grid.coreCellsZ - 1; j >= 0; j--) {
      if (filled[i + nr * j] === 1) {
        top = j;
        break;
      }
    }
    if (top < 0) break;
    tops.push(top);
    const above = top + 1 < nz ? (fill[i + nr * (top + 1)] as number) : 0;
    const Hi = (ze[top + 1] as number) + above * h;
    H.push(Hi);
    if (Hi > halfLength) {
      halfLength = Hi;
      rimColumn = i;
    }
  }
  for (let j = 0; j < grid.coreCellsZ; j++) {
    let out = -1;
    for (let i = grid.coreCellsR - 1; i >= 0; i--) {
      if (filled[i + nr * j] === 1) {
        out = i;
        break;
      }
    }
    if (out < 0) break;
    const beyond = out + 1 < nr ? (fill[out + 1 + nr * j] as number) : 0;
    R.push((re[out + 1] as number) + beyond * h);
  }
  let volume = 0;
  let rims = 0;
  let plates = 0;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      const v = axi.ringVolume(re[i], re[i + 1], (ze[j + 1] as number) - (ze[j] as number)) as number;
      if (filled[p] === 1) {
        volume += v;
        const westEmpty = i > 0 ? filled[p - 1] !== 1 : false; // axis mirrors the cell onto itself
        const eastEmpty = i + 1 < nr ? filled[p + 1] !== 1 : true;
        if (westEmpty && eastEmpty) rims++;
        const southEmpty = j > 0 ? filled[p - nr] !== 1 : false; // mirror plane mirrors the cell onto itself
        const northEmpty = j + 1 < nz ? filled[p + nr] !== 1 : true;
        if (southEmpty && northEmpty) plates++;
      } else if ((fill[p] as number) !== 0) {
        volume += (fill[p] as number) * v;
      }
    }
  }
  return {
    halfLengthM: halfLength,
    axisHeightM: H[0] ?? 0,
    hollowDepthM: halfLength - (H[0] ?? 0),
    rimColumn,
    equatorRadiusM: R[0] ?? 0,
    maxRadiusM: R.length > 0 ? Math.max(...R) : 0,
    volumeM3: 2 * volume,
    H,
    R,
    oneCellRimCells: rims,
    oneCellPlateCells: plates,
    tops,
    completedHollowCells: tops.length > 0 ? Math.max(...tops) - (tops[0] as number) : 0,
  };
}

// ---------------------------------------------------------------------------------------------
// Extension helpers.

/** Sum of f V over the cells with a fill, half plane (the probe's final partial-volume loop). */
export function partialVolumeOf(grid: any, fillArr: Float64Array): number {
  let partialHalf = 0;
  for (let p = 0; p < grid.nr * grid.nz; p++) {
    if ((fillArr[p] as number) !== 0) {
      const i = p % grid.nr;
      const j = (p - i) / grid.nr;
      partialHalf += (fillArr[p] as number) * (axi.ringVolume(grid.re[i], grid.re[i + 1], grid.ze[j + 1] - grid.ze[j]) as number);
    }
  }
  return partialHalf;
}

/**
 * End-face cells (completed cells only): the centre is the cell above the highest filled cell of the
 * axis column, (0, tops[0] + 1); the corner is the cell above the highest filled row of the end face
 * at its largest radius, (i*, jmax + 1) with jmax = max over ice columns of tops[i] and i* the
 * largest i with tops[i] = jmax (on a hollow, the rim top's outer cell). Both are boundary cells.
 */
export function endFaceValues(grid: any, filled: Uint8Array, surface: Float64Array | null, field: Float64Array, sigmaInf: number, areaFactor: Float64Array | null) {
  const { nr } = grid;
  const tops: number[] = [];
  for (let i = 0; i < grid.coreCellsR; i++) {
    let top = -1;
    for (let j = grid.coreCellsZ - 1; j >= 0; j--) {
      if (filled[i + nr * j] === 1) {
        top = j;
        break;
      }
    }
    if (top < 0) break;
    tops.push(top);
  }
  const jmax = Math.max(...tops);
  let iStar = 0;
  for (let i = 0; i < tops.length; i++) if (tops[i] === jmax) iStar = i;
  const cell = (i: number, j: number) => {
    const p = i + nr * j;
    return {
      i,
      j,
      s: surface === null ? null : (surface[p] as number),
      sigmaP: (field[p] as number) + sigmaInf,
      F: areaFactor === null ? null : (areaFactor[p] as number),
    };
  };
  return { centre: cell(0, (tops[0] as number) + 1), corner: cell(iStar, jmax + 1), completedHollowCells: jmax - (tops[0] as number) };
}

/** Brief check 13's quantity: the outer edges of every filled or partly filled cell against the core. */
export function coreMargin(grid: any, filled: Uint8Array, fillArr: Float64Array) {
  let maxR = 0;
  let maxZ = 0;
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      const p = i + grid.nr * j;
      if (filled[p] === 1 || (fillArr[p] as number) !== 0) {
        maxR = Math.max(maxR, grid.re[i + 1] as number);
        maxZ = Math.max(maxZ, grid.ze[j + 1] as number);
      }
    }
  }
  const coreR = grid.re[grid.coreCellsR] as number;
  const coreZ = grid.ze[grid.coreCellsZ] as number;
  return { outerEdgeRM: maxR, outerEdgeZM: maxZ, marginRM: coreR - maxR, marginZM: coreZ - maxZ };
}

/**
 * The constant arm's field solve, exactly growCrystal's: solvePcg on the operator assembleOperator
 * built for { kind: "constant", alphaHK }, from `start`. Returned in solveMixed's shape. The surface
 * values of the linear closure, s = sigma_P F X0 / (F X0 + alphaHK h/2), are for reporting only.
 */
export function solveConstant(operator: any, start: Float64Array, alphaHKValue: number, halfWidth: number, X0: number, sigmaInf: number) {
  const r = axi.solvePcg(operator, start);
  const surface = new Float64Array(operator.n);
  let nonPositive = 0;
  for (let p = 0; p < operator.n; p++) {
    if (operator.active[p] !== 1 || !((operator.crystalG[p] as number) > 0)) continue;
    const sigmaP = (r.u[p] as number) + sigmaInf;
    if (!(sigmaP > 0)) nonPositive++;
    const F = operator.areaFactor[p] as number;
    surface[p] = (sigmaP * (F * X0)) / (F * X0 + alphaHKValue * halfWidth);
  }
  return {
    converged: r.converged as boolean,
    failure: r.failure as string | null,
    u: r.u as Float64Array,
    closure: { surface, nonPositive },
    picard: operator,
    measures: { relativeScaledResidual: r.relativeScaledResidual as number, balance: r.balance as number, uptake: r.uptake as number },
    newtonSteps: 0,
    iterations: r.iterations as number,
    restarts: r.restarts as number,
    outer: [r.relativeScaledResidual as number],
    enclosed: 0,
    pcg: r,
  };
}

// ---------------------------------------------------------------------------------------------
// ASCII map of the core region: rows from the top down. '#' ice; boundary cells by class and law:
// B basal top terrace, P prism top terrace, k kink, c concave, b basal-facing not top, p prism-facing
// not top; digits 1-9 an empty non-boundary cell holding fill (never expected); '.' vapor.
export function asciiMap(grid: any, filled: Uint8Array, cls: Uint8Array, terrace: Uint8Array, maxI: number, maxJ: number): string {
  const { nr } = grid;
  const lines: string[] = [];
  for (let j = maxJ; j >= 0; j--) {
    let line = `${String(j).padStart(4)} `;
    for (let i = 0; i <= maxI; i++) {
      const p = i + nr * j;
      if (filled[p] === 1) line += "#";
      else {
        const c = cls[p] as number;
        if (c === NONE) line += ".";
        else if (c === KINK) line += "k";
        else if (c === CONCAVE) line += "c";
        else if (c === BASAL_UP || c === BASAL_DOWN) line += terrace[p] === 1 ? "B" : "b";
        else line += terrace[p] === 1 ? "P" : "p";
      }
    }
    lines.push(line);
  }
  lines.push(`     ${"0".padEnd(maxI + 1, " ")}  (i rightward from the axis, j upward from the mirror plane)`);
  return lines.join("\n");
}

export function fillMap(grid: any, filled: Uint8Array, fill: Float64Array, maxI: number, maxJ: number): string {
  const { nr } = grid;
  const lines: string[] = [];
  for (let j = maxJ; j >= 0; j--) {
    let line = `${String(j).padStart(4)} `;
    for (let i = 0; i <= maxI; i++) {
      const p = i + nr * j;
      if (filled[p] === 1) line += "#";
      else {
        const f = fill[p] as number;
        line += f === 0 ? "." : String(Math.min(9, Math.floor(10 * f)));
      }
    }
    lines.push(line);
  }
  return lines.join("\n");
}

// ---------------------------------------------------------------------------------------------
// Growth to a fixed time.

export interface V4Options {
  cellSizeM: number;
  sigmaInf: number;
  tempC: number;
  pressurePa: number;
  tEndS: number;
  radiusM: number; // start cylinder radius
  halfLengthM: number; // start cylinder half-length
  coreRM: number; // physical extent of the uniform core in r
  coreZM: number; // physical extent of the uniform core in z
  extentM: number; // outer extent in r and z (monopole there)
  completionsPerSolve: number; // 1 = exact event stepping
  batchMode?: string; // for K > 1: "frozen-all" (default) or "frozen-field"
  sampleEvery?: number; // record a shape sample every this many events
  maxWallS?: number; // stop (recorded as cut) beyond this wall time
  log?: (s: string) => void;
  // Extension.
  arm?: ArmName; // default "top-terrace", the probe's rule
  constantAlphaHK?: number; // the constant arm's coefficient, default 0.1
  tReadS?: number; // a readout time inside (0, tEndS), taken without changing the trajectory
  recordEvents?: boolean; // keep each completion event's time, step and cells (growCrystal cross-check)
  // CHALLENGE (numerics, 2026-12-01; scratch). Multiply each boundary cell's uptake, after every solve,
  // by (1 + rateJitter * w) with w in [-1, 1] from a deterministic integer hash of (cell, solve, seed).
  // Models the field's solve-tolerance uncertainty (outer test 1e-11) in completion times; 0 = off.
  rateJitter?: number;
  jitterSeed?: number;
  // CHALLENGE: per-solve rim-top record (top-terrace arm): the basal-up top-terrace run in the highest
  // row (ties to the larger r), its width and its outer cell's surface value from the converged closure.
  rimTrack?: boolean;
}

// CHALLENGE: deterministic integer hash to [-1, 1]; no random number generator is used.
export function jitterUnit(p: number, solve: number, seed: number): number {
  let x = (Math.imul(p ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(solve + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(seed + 0x27d4eb2f, 0x165667b1)) >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b) >>> 0;
  x ^= x >>> 16;
  return (x >>> 0) / 4294967295 * 2 - 1;
}

export function makeCase(o: V4Options) {
  const h = o.cellSizeM;
  const coreCellsR = Math.round(o.coreRM / h);
  const coreCellsZ = Math.round(o.coreZM / h);
  if (Math.abs(coreCellsR * h - o.coreRM) > 1e-9 * o.coreRM || Math.abs(coreCellsZ * h - o.coreZM) > 1e-9 * o.coreZM) {
    throw new Error("core extents must be whole cells");
  }
  const grid = axi.makeAxiGrid({ cellSizeM: h, coreCellsR, coreCellsZ, extentRM: o.extentM, extentZM: o.extentM });
  const rCells = o.radiusM / h;
  const zCells = o.halfLengthM / h;
  const filled = axi.fillByCentre(grid, (rc: number, zc: number) => rc < rCells && zc < zCells) as Uint8Array;
  return { grid, filled };
}

function bump(counts: number[], k: number): void {
  counts[k] = (counts[k] ?? 0) + 1;
}

export function growV4(o: V4Options) {
  const log = o.log ?? (() => {});
  const t0 = performance.now();
  const armName: ArmName = o.arm ?? "top-terrace";
  if (!ARM_NAMES.includes(armName)) throw new Error(`unknown arm ${String(armName)}`);
  const constantArm = { kind: "constant", alphaHK: o.constantAlphaHK ?? 0.1 };
  const { grid, filled: startFilled } = makeCase(o);
  const n = grid.nr * grid.nz;
  const conditions = { tempC: o.tempC, pressurePa: o.pressurePa, sigmaInfinity: o.sigmaInf };
  const physics = axi.axiPhysics(conditions);
  const laws = {
    basal: axi.facetLaw({ kind: "uniform-facet", facet: "basal", set: "M1" }, o.tempC),
    prism: axi.facetLaw({ kind: "uniform-facet", facet: "prism", set: "M1" }, o.tempC),
  };
  const outer = { side: "monopole", top: "monopole" };
  const cIce = physics.cIcePerM3 as number;
  const cSat = physics.cSatPerM3 as number;
  const X0 = physics.kineticLengthM as number;
  const halfWidth = 0.5 * (grid.cellSizeM as number);
  const filled = Uint8Array.from(startFilled);
  const fill = new Float64Array(n);
  let field: Float64Array = new Float64Array(n);
  const K = o.completionsPerSolve;
  const mode = o.batchMode ?? "frozen-all";
  if (mode !== "frozen-all" && mode !== "frozen-field") throw new Error(`unknown batch mode ${mode}`);
  if (armName !== "top-terrace" && K !== 1) throw new Error("the uniform-facet and constant arms run exact event stepping only (K = 1)");
  const tRead = o.tReadS;
  if (tRead !== undefined && (K !== 1 || !(tRead > 0) || !(tRead < o.tEndS))) {
    throw new Error("a readout needs exact stepping (K = 1) and 0 < tReadS < tEndS");
  }
  // Extension state.
  let minSigmaP = Infinity; // smallest boundary-cell value sigma_P over every converged solve
  let readout: any = null;
  const eventRecords: Array<{ t: number; step: number; completed: number[]; f: number[] }> = [];
  let lastAreaFactor: Float64Array | null = null;
  let lastBoundary: Int32Array = new Int32Array(0);
  // CHALLENGE state.
  const jitter = o.rateJitter ?? 0;
  const jitterSeed = o.jitterSeed ?? 0;
  const rimHistory: Array<{ t: number; row: number; a: number; b: number; sOuter: number; sigmaOuter: number }> = [];

  let startVolumeHalf = 0;
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      if (filled[i + grid.nr * j] === 1) {
        startVolumeHalf += axi.ringVolume(grid.re[i], grid.re[i + 1], grid.ze[j + 1] - grid.ze[j]);
      }
    }
  }
  let completedHalf = startVolumeHalf;
  let creditsHalf = 0;
  let suppliedHalf = 0;
  let time = 0;
  let events = 0;
  let solves = 0;
  let newtonSteps = 0;
  let iterations = 0;
  let restarts = 0;
  let maxNewton = 0;
  let maxOuterFinal = 0;
  let maxBalance = 0;
  let nonPositive = 0;
  let status = "running";
  let failure: string | null = null;
  const rate = new Float64Array(n);
  const samples: any[] = [];
  const terraceHistory: any[] = [];
  let prevLaw: Uint8Array | null = null;
  let prevBoundary: Uint8Array | null = null;
  let lawSwitches = 0; // cells that were boundary cells at both consecutive solves and changed law
  let facetToOne = 0;
  let oneToFacet = 0;
  let flipEvents = 0; // solves at which at least one cell switched from a facet law to coefficient one
  let maxFlip = 0; // the most cells switched at one solve
  const flipSizes: number[] = [];
  let maxBoundary = 0;
  let lastCls: Uint8Array = new Uint8Array(n);
  let lastTerrace: Uint8Array = new Uint8Array(n);
  let completedByLaw = [0, 0, 0];
  let completedByClass = [0, 0, 0, 0, 0, 0, 0];
  const fStats = { kinkMin: Infinity, kinkMax: -Infinity, otherMin: Infinity, otherMax: -Infinity, sumKink: 0, nKink: 0 };
  let lastSurface: Float64Array | null = null;
  let lastLaw: Uint8Array = new Uint8Array(n);
  const stepTimes: number[] = [];

  // Classify the current crystal and build its geometry with the probe's F (1 on top terraces);
  // records the law-switch statistics against the previous classification.
  const build = () => {
    const geometry = axi.assembleCrystalGeometry(grid, filled, physics, outer, o.sigmaInf);
    const cl = classify(grid.nr, grid.nz, filled);
    const F = Float64Array.from(geometry.base.areaFactor as Float64Array);
    for (const p of geometry.boundaryCells as Int32Array) {
      if (cl.terrace[p] === 1) F[p] = 1;
      else {
        const f = F[p] as number;
        if (cl.cls[p] === KINK) {
          fStats.kinkMin = Math.min(fStats.kinkMin, f);
          fStats.kinkMax = Math.max(fStats.kinkMax, f);
          fStats.sumKink += f;
          fStats.nKink++;
        } else {
          fStats.otherMin = Math.min(fStats.otherMin, f);
          fStats.otherMax = Math.max(fStats.otherMax, f);
        }
      }
    }
    const geom = { ...geometry, base: { ...geometry.base, areaFactor: F } };
    const boundaryMask = new Uint8Array(n);
    for (const p of geometry.boundaryCells as Int32Array) boundaryMask[p] = 1;
    maxBoundary = Math.max(maxBoundary, (geometry.boundaryCells as Int32Array).length);
    if (prevLaw !== null && prevBoundary !== null) {
      let flippedNow = 0;
      for (const p of geometry.boundaryCells as Int32Array) {
        if (prevBoundary[p] !== 1) continue;
        const a = prevLaw[p] as number;
        const b = cl.law[p] as number;
        if (a !== b) {
          lawSwitches++;
          if (a !== LAW_ONE && b === LAW_ONE) {
            facetToOne++;
            flippedNow++;
          } else if (a === LAW_ONE && b !== LAW_ONE) oneToFacet++;
        }
      }
      if (flippedNow > 0) flipEvents++;
      maxFlip = Math.max(maxFlip, flippedNow);
      flipSizes.push(flippedNow);
    }
    prevLaw = cl.law;
    prevBoundary = boundaryMask;
    lastCls = cl.cls;
    lastTerrace = cl.terrace;
    lastLaw = cl.law;
    terraceHistory.push({
      t: time,
      top: cl.runs.filter((r) => r.top).map((r) => [r.kind, r.line, r.a, r.b]),
    });
    return { geometry, geom, cl, operator: null as any };
  };

  // Extension arms. No top-terrace test: classes are computed for statistics and maps only.
  //  uniform-facet: solver-axi's geometry with its window F unchanged, the basal law on every boundary cell.
  //  constant: the operator assembleOperator builds for { kind: "constant", alphaHK }, as growCrystal does.
  const buildArm = () => {
    const cls = classify(grid.nr, grid.nz, filled).cls;
    const terrace = new Uint8Array(n);
    const law = new Uint8Array(n);
    if (armName === "uniform-facet") {
      const geometry = axi.assembleCrystalGeometry(grid, filled, physics, outer, o.sigmaInf);
      for (const p of geometry.boundaryCells as Int32Array) law[p] = LAW_BASAL;
      maxBoundary = Math.max(maxBoundary, (geometry.boundaryCells as Int32Array).length);
      lastCls = cls;
      lastTerrace = terrace;
      lastLaw = law;
      return { geometry, geom: geometry, cl: { cls, terrace, law, runs: [] as Run[] }, operator: null as any };
    }
    const operator = axi.assembleOperator(grid, filled, physics, constantArm, outer, o.sigmaInf);
    // The cells growCrystal steps: active with a positive crystal conductance, in index order.
    const list: number[] = [];
    for (let p = 0; p < n; p++) if (operator.active[p] === 1 && (operator.crystalG[p] as number) > 0) list.push(p);
    const boundaryCells = Int32Array.from(list);
    for (const p of boundaryCells) law[p] = LAW_CONST;
    maxBoundary = Math.max(maxBoundary, boundaryCells.length);
    lastCls = cls;
    lastTerrace = terrace;
    lastLaw = law;
    return { geometry: { base: operator, boundaryCells }, geom: null as any, cl: { cls, terrace, law, runs: [] as Run[] }, operator };
  };

  let localUpdates = 0;
  outerLoop: for (;;) {
    let state = armName === "top-terrace" ? build() : buildArm();
    for (let p = 0; p < n; p++) if (filled[p] === 1) field[p] = 0;
    const ts = performance.now();
    const res: any =
      armName === "constant"
        ? solveConstant(state.operator, field, constantArm.alphaHK, halfWidth, X0, o.sigmaInf)
        : solveMixed({ geom: state.geom, physics, law: state.cl.law, laws, sigmaInf: o.sigmaInf }, field);
    stepTimes.push(performance.now() - ts);
    solves++;
    newtonSteps += res.newtonSteps;
    iterations += res.iterations;
    restarts += res.restarts;
    maxNewton = Math.max(maxNewton, res.newtonSteps);
    nonPositive += res.closure.nonPositive;
    if (!res.converged) {
      status = "not-converged";
      failure = res.failure;
      log(`solve ${solves} failed: ${String(res.failure)} (enclosed ${res.enclosed})`);
      break outerLoop;
    }
    maxOuterFinal = Math.max(maxOuterFinal, res.measures.relativeScaledResidual);
    maxBalance = Math.max(maxBalance, res.measures.balance);
    if (solves % 250 === 0) {
      log(`progress: solve ${solves}, t ${time.toFixed(4)} s of ${o.tEndS}, wall ${((performance.now() - t0) / 1000).toFixed(1)} s, boundary ${(state.geometry.boundaryCells as Int32Array).length}`);
    }
    field = res.u;
    lastSurface = res.closure.surface;
    lastAreaFactor = armName === "constant" ? (state.operator.areaFactor as Float64Array) : (state.geom.base.areaFactor as Float64Array);
    lastBoundary = state.geometry.boundaryCells as Int32Array;
    for (const p of lastBoundary) minSigmaP = Math.min(minSigmaP, (field[p] as number) + o.sigmaInf);
    if (o.rimTrack && armName === "top-terrace") {
      let best: Run | null = null;
      for (const run of state.cl.runs as Run[]) {
        if (!run.top || run.kind !== BASAL_UP) continue;
        if (run.line >= grid.coreCellsZ || run.b >= grid.coreCellsR) continue;
        if (best === null || run.line > best.line || (run.line === best.line && run.b > best.b)) best = run;
      }
      if (best !== null) {
        const p = best.b + grid.nr * best.line;
        rimHistory.push({ t: time, row: best.line, a: best.a, b: best.b, sOuter: lastSurface === null ? NaN : (lastSurface[p] as number), sigmaOuter: (field[p] as number) + o.sigmaInf });
      } else rimHistory.push({ t: time, row: -1, a: -1, b: -1, sOuter: NaN, sigmaOuter: NaN });
    }
    // Crystal conductance per boundary cell: the converged closure's, or after a frozen-field local update
    // the closure re-evaluated at the frozen cell values. Ring volumes do not depend on the crystal.
    let G: Float64Array = res.picard.crystalG;
    const volume: Float64Array = res.picard.volume;
    let sinceSolve = 0;
    let firstAfterSolve = true;
    for (;;) {
      const boundary = state.geometry.boundaryCells as Int32Array;
      const cl = state.cl;
      // Rates and completion times.
      const order: Array<[number, number]> = [];
      let totalRate = 0;
      for (const p of boundary) {
        const g = G[p] as number;
        let uptake = cSat * g * ((field[p] as number) + o.sigmaInf);
        if (jitter > 0) uptake = uptake * (1 + jitter * jitterUnit(p, solves, jitterSeed));
        if (!(uptake > 0)) throw new Error(`non-positive uptake at cell ${p}`);
        rate[p] = uptake;
        totalRate += uptake;
        order.push([((1 - (fill[p] as number)) * cIce * (volume[p] as number)) / uptake, p]);
      }
      order.sort((x, y) => x[0] - y[0]);
      const earliest = (order[0] as [number, number])[0];
      const remaining = o.tEndS - time;
      if (firstAfterSolve && o.sampleEvery !== undefined && (solves - 1) % o.sampleEvery === 0) {
        const sh = measureShape(grid, filled, fill);
        const ef = endFaceValues(grid, filled, lastSurface, field, o.sigmaInf, lastAreaFactor);
        samples.push({
          t: time,
          L: sh.halfLengthM,
          R: sh.equatorRadiusM,
          D: sh.hollowDepthM,
          V: sh.volumeM3,
          boundary: boundary.length,
          H0: sh.axisHeightM,
          Rmax: sh.maxRadiusM,
          dCells: sh.completedHollowCells,
          sCentre: ef.centre.s,
          sCorner: ef.corner.s,
          cornerI: ef.corner.i,
          cornerJ: ef.corner.j,
        });
      }
      firstAfterSolve = false;
      if (o.maxWallS !== undefined && (performance.now() - t0) / 1000 > o.maxWallS) {
        status = "cut-wall";
        break outerLoop;
      }
      // Extension: the readout at tRead, on a copy, with the end rule's test and arithmetic.
      if (tRead !== undefined && readout === null && earliest >= tRead - time) {
        const rem = tRead - time;
        const fillCopy = Float64Array.from(fill);
        for (const p of boundary) {
          const f = (fill[p] as number) + ((rate[p] as number) * rem) / (cIce * (volume[p] as number));
          fillCopy[p] = Math.min(f, 1);
        }
        const suppliedR = suppliedHalf + (totalRate * rem) / cIce;
        const partialR = partialVolumeOf(grid, fillCopy);
        readout = {
          t: tRead,
          eventTimeS: time,
          wallS: (performance.now() - t0) / 1000,
          solves,
          events,
          newtonSteps,
          maxNewton,
          iterations,
          restarts,
          maxOuterFinal,
          maxBalance,
          nonPositive,
          minSigmaP,
          meanSolveMs: stepTimes.reduce((a, b) => a + b, 0) / Math.max(1, stepTimes.length),
          boundary: boundary.length,
          ledger: {
            startVolumeHalf,
            completedHalf,
            partialHalf: partialR,
            creditsHalf,
            suppliedHalf: suppliedR,
            imbalanceOverStart: (completedHalf + partialR - creditsHalf - (startVolumeHalf + suppliedR)) / startVolumeHalf,
          },
          shape: measureShape(grid, filled, fillCopy),
          endFace: endFaceValues(grid, filled, lastSurface, field, o.sigmaInf, lastAreaFactor),
          margin: coreMargin(grid, filled, fillCopy),
          final: { filled: Uint8Array.from(filled), fill: fillCopy, cls: lastCls, terrace: lastTerrace, law: lastLaw, surface: lastSurface, grid },
        };
      }
      if (earliest >= remaining) {
        // Final partial step to t_end: no completion (a completion exactly at t_end is left at f < 1 or = 1 - eps).
        for (const p of boundary) {
          const f = (fill[p] as number) + ((rate[p] as number) * remaining) / (cIce * (volume[p] as number));
          fill[p] = Math.min(f, 1);
        }
        suppliedHalf += (totalRate * remaining) / cIce;
        time = o.tEndS;
        status = "reached";
        break outerLoop;
      }
      if (K <= 1 || mode === "frozen-field") {
        // Exact event stepping, as growCrystal: to the earliest completion at the current rates.
        let step = earliest;
        const reached = new Float64Array(n);
        for (let shorten = 0; ; shorten++) {
          let over = false;
          for (const p of boundary) {
            const f = (fill[p] as number) + ((rate[p] as number) * step) / (cIce * (volume[p] as number));
            reached[p] = f;
            if (f > 1) over = true;
          }
          if (!over) break;
          if (shorten > 64) throw new Error("fill stays above one");
          step -= step * 2 ** -52;
        }
        let done = 0;
        const compList: number[] = [];
        const compF: number[] = [];
        for (const p of boundary) {
          const f = reached[p] as number;
          if (f >= axi.AXI_COMPLETION_FILL) {
            filled[p] = 1;
            fill[p] = 0;
            field[p] = 0;
            completedHalf += volume[p] as number;
            creditsHalf += (1 - f) * (volume[p] as number);
            bump(completedByLaw, cl.law[p] as number);
            bump(completedByClass, cl.cls[p] as number);
            if (o.recordEvents) {
              compList.push(p);
              compF.push(f);
            }
            done++;
          } else fill[p] = f;
        }
        if (done === 0) throw new Error("no completion");
        if (o.recordEvents) eventRecords.push({ t: time, step, completed: compList, f: compF });
        suppliedHalf += (totalRate * step) / cIce;
        time += step;
        events += done;
        sinceSolve += done;
        if (K <= 1 || sinceSolve >= K) continue outerLoop;
        // Frozen-field local update: reclassify, rebuild faces and area factors, and re-evaluate every
        // boundary cell's closure (law, F, faces) at its cell value from the last solve; no field solve.
        state = build();
        const local = mixedClosure({ geom: state.geom, physics, law: state.cl.law, laws, sigmaInf: o.sigmaInf }, field);
        nonPositive += local.nonPositive;
        G = local.conductance;
        localUpdates++;
        continue;
      }
      // Frozen-all batching: the K-th earliest completion time (capped at t_end), each cell completing at
      // its own time inside the step at frozen rates and frozen classes; no fill passes one.
      const step = Math.min((order[Math.min(K, order.length) - 1] as [number, number])[0], remaining);
      let done = 0;
      for (const [tau, p] of order) {
        if (tau <= step) {
          // completes inside the step: supplied (1 - f) V exactly
          suppliedHalf += (1 - (fill[p] as number)) * (volume[p] as number);
          filled[p] = 1;
          fill[p] = 0;
          field[p] = 0;
          completedHalf += volume[p] as number;
          bump(completedByLaw, cl.law[p] as number);
          bump(completedByClass, cl.cls[p] as number);
          done++;
        } else {
          const add = ((rate[p] as number) * step) / (cIce * (volume[p] as number));
          fill[p] = (fill[p] as number) + add;
          suppliedHalf += add * (volume[p] as number);
        }
      }
      time += step;
      events += done;
      if (time >= o.tEndS) {
        status = "reached";
        break outerLoop;
      }
      continue outerLoop;
    }
  }
  const wallS = (performance.now() - t0) / 1000;
  let partialHalf = 0;
  for (let p = 0; p < n; p++) {
    if ((fill[p] as number) !== 0) {
      const i = p % grid.nr;
      const j = (p - i) / grid.nr;
      partialHalf += (fill[p] as number) * (axi.ringVolume(grid.re[i], grid.re[i + 1], grid.ze[j + 1] - grid.ze[j]) as number);
    }
  }
  const imbalance = (completedHalf + partialHalf - creditsHalf - (startVolumeHalf + suppliedHalf)) / startVolumeHalf;
  const shape = measureShape(grid, filled, fill);
  return {
    arm: armName,
    constantAlphaHK: armName === "constant" ? constantArm.alphaHK : null,
    rateJitter: jitter,
    jitterSeed,
    rimHistory,
    readout,
    minSigmaP,
    endFace: endFaceValues(grid, filled, lastSurface, field, o.sigmaInf, lastAreaFactor),
    margin: coreMargin(grid, filled, fill),
    eventRecords,
    options: { ...o, log: undefined },
    grid: { nr: grid.nr, nz: grid.nz, coreCellsR: grid.coreCellsR, coreCellsZ: grid.coreCellsZ, n, h: grid.cellSizeM },
    status,
    failure,
    time,
    events,
    solves,
    localUpdates,
    batchMode: K <= 1 ? "exact" : mode,
    newtonSteps,
    iterations,
    restarts,
    maxNewton,
    maxOuterFinal,
    maxBalance,
    nonPositive,
    wallS,
    meanSolveMs: stepTimes.reduce((a, b) => a + b, 0) / Math.max(1, stepTimes.length),
    maxBoundary,
    lawSwitches,
    facetToOne,
    oneToFacet,
    flipEvents,
    maxFlip,
    flipSizes,
    completedByLaw,
    completedByClass,
    fStats,
    ledger: { startVolumeHalf, completedHalf, partialHalf, creditsHalf, suppliedHalf, imbalanceOverStart: imbalance },
    shape,
    samples,
    terraceHistory,
    final: { filled, fill, cls: lastCls, terrace: lastTerrace, law: lastLaw, surface: lastSurface, grid, field },
  };
}

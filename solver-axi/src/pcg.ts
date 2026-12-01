// The linear solve (WP4 V1-V3 protocol, item 3 as amended 2026-12-01): conjugate gradients
// preconditioned with the incomplete Cholesky factor IC(0) of the five-point matrix in natural
// order (index i + nr j ascending). Converged when ||D^-1 (b - A u)||_2 <= 1e-12 ||D^-1 b||_2, D the
// diagonal of A, with the residual recomputed from the matrix and not taken from the recurrence,
// and |inflow - uptake| <= 1e-9 uptake. Each result also reports ||b - A u||_1 over the uptake (both
// in the matrix's units), which bounds the uptake's relative error from the exact discrete
// solution: A is a nonsingular M-matrix and b = -sigma_inf g (g the crystal conductances), so the
// exact solution lies in [-sigma_inf, 0] and the uptake's error is (u_exact / sigma_inf)^T (b - A u).
// At 20,000 iterations the solve ends in a named failure; the tolerances never change. The test
// as first registered, ||b - A u||_2 <= 1e-12 ||b||_2, is below what float64 reaches on 11 of the
// 46 registered rows (plan, Tried and rejected); its plain residual is still reported.
//
// A second entry, solvePcgToTargets, is the inner solve of the V1b Newton iteration (WP4 V1b
// protocol, item 3, "Newton step"): the same IC(0) conjugate gradients, recurrences and restart
// rule, stopping only on two given targets, a weighted residual ||W^-1 (b - A x)||_2 (W the
// diagonal D_G of the Picard operator) and the residual's sum |sum(b - A x)| (the linearized
// balance), both recomputed from the matrix. solvePcg is unchanged: its tests scale by the solved
// matrix's own diagonal and right side and its balance reads that matrix's crystal conductances (J
// in a Newton system), so it cannot stop on V1b item 3's targets. Pure module.

import { applyOperator, fluxTotals, residual, type AxiOperator } from "./operator.ts";

export const AXI_SCALED_RESIDUAL_LIMIT = 1e-12;
export const AXI_BALANCE_LIMIT = 1e-9;
export const AXI_PCG_MAX_ITERATIONS = 20_000;
/** Name of the failure recorded when the iteration limit is reached. */
export const AXI_PCG_ITERATION_LIMIT_FAILURE = "pcg-iteration-limit" as const;

export interface PcgResult {
  readonly u: Float64Array;
  readonly converged: boolean;
  readonly failure: typeof AXI_PCG_ITERATION_LIMIT_FAILURE | null;
  /** Conjugate-gradient steps taken. */
  readonly iterations: number;
  /** Restarts from the recomputed residual when the recurrence met the bound and a test did not. */
  readonly restarts: number;
  /** ||D^-1 (b - A u)||_2 recomputed from the matrix at exit, D the diagonal of A. */
  readonly scaledResidualNorm: number;
  /** ||D^-1 b||_2. */
  readonly scaledRhsNorm: number;
  /** scaledResidualNorm / scaledRhsNorm: the convergence test's measure, limit 1e-12. */
  readonly relativeScaledResidual: number;
  /** ||b - A u||_2 recomputed at exit, and ||b||_2: reported only. */
  readonly residualNorm: number;
  readonly rhsNorm: number;
  readonly relativeResidual: number;
  /** ||b - A u||_1 at exit, in the matrix's units. */
  readonly residualOneNorm: number;
  /** residualOneNorm over the uptake in the matrix's units: a bound on the uptake's relative error. */
  readonly uptakeErrorBound: number;
  /** Half-plane uptake and inflow at exit, molecules per second. */
  readonly uptake: number;
  readonly inflow: number;
  /** |inflow - uptake| / uptake at exit. */
  readonly balance: number;
}

/**
 * IC(0) of the five-point matrix in natural order: M = (D + L) D^-1 (D + L^T), L the strictly
 * lower part (offW, offS), with d_p = a_pp - a_pW^2 / d_W - a_pS^2 / d_S. No fill is kept.
 */
export function incompleteCholesky(op: AxiOperator): Float64Array {
  const { nr, nz, diag, offW, offS } = op;
  const d = new Float64Array(op.n);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      let value = diag[p] as number;
      if (i > 0) {
        const w = offW[p] as number;
        if (w !== 0) value -= (w * w) / (d[p - 1] as number);
      }
      if (j > 0) {
        const s = offS[p] as number;
        if (s !== 0) value -= (s * s) / (d[p - nr] as number);
      }
      if (!(value > 0) || !Number.isFinite(value)) {
        throw new Error(`solver-axi IC(0): non-positive pivot ${String(value)} at cell ${p}`);
      }
      d[p] = value;
    }
  }
  return d;
}

/** z = M^-1 r for M = (D + L) D^-1 (D + L^T). `work` holds the forward solution. */
export function applyPreconditioner(
  op: AxiOperator,
  pivots: Float64Array,
  r: Float64Array,
  z: Float64Array,
  work: Float64Array,
): void {
  const { nr, nz, offW, offS } = op;
  // Forward: (D + L) y = r.
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      let value = r[p] as number;
      if (i > 0) value -= (offW[p] as number) * (work[p - 1] as number);
      if (j > 0) value -= (offS[p] as number) * (work[p - nr] as number);
      work[p] = value / (pivots[p] as number);
    }
  }
  // Backward: (D + L^T) z = D y, with L^T read from the lower entries of the rows below.
  for (let j = nz - 1; j >= 0; j--) {
    for (let i = nr - 1; i >= 0; i--) {
      const p = i + nr * j;
      let value = (pivots[p] as number) * (work[p] as number);
      if (i + 1 < nr) value -= (offW[p + 1] as number) * (z[p + 1] as number);
      if (j + 1 < nz) value -= (offS[p + nr] as number) * (z[p + nr] as number);
      z[p] = value / (pivots[p] as number);
    }
  }
}

function dot(left: Float64Array, right: Float64Array): number {
  let sum = 0;
  for (let p = 0; p < left.length; p++) sum += (left[p] as number) * (right[p] as number);
  return sum;
}

/** ||D^-1 v||_2, D the diagonal of the operator (a filled cell's identity row has diagonal one). */
function scaledNorm(op: AxiOperator, v: Float64Array): number {
  let sum = 0;
  for (let p = 0; p < v.length; p++) {
    const scaled = (v[p] as number) / (op.diag[p] as number);
    sum += scaled * scaled;
  }
  return Math.sqrt(sum);
}

function oneNorm(v: Float64Array): number {
  let sum = 0;
  for (let p = 0; p < v.length; p++) sum += Math.abs(v[p] as number);
  return sum;
}

/** The exit record for a field whose true residual is `trueResidual`. */
function exitRecord(
  op: AxiOperator,
  u: Float64Array,
  trueResidual: Float64Array,
  scaledRhsNorm: number,
  rhsNorm: number,
  converged: boolean,
  iterations: number,
  restarts: number,
): PcgResult {
  const scaledResidualNorm = scaledNorm(op, trueResidual);
  const residualNorm = Math.sqrt(dot(trueResidual, trueResidual));
  const residualOneNorm = oneNorm(trueResidual);
  const totals = fluxTotals(op, u);
  return {
    u,
    converged,
    failure: converged ? null : AXI_PCG_ITERATION_LIMIT_FAILURE,
    iterations,
    restarts,
    scaledResidualNorm,
    scaledRhsNorm,
    relativeScaledResidual: scaledResidualNorm / scaledRhsNorm,
    residualNorm,
    rhsNorm,
    relativeResidual: residualNorm / rhsNorm,
    residualOneNorm,
    uptakeErrorBound: (residualOneNorm * op.cSatPerM3) / totals.uptake,
    uptake: totals.uptake,
    inflow: totals.inflow,
    balance: Math.abs(totals.inflow - totals.uptake) / totals.uptake,
  };
}

/**
 * Solve A u = b from `start`. Filled cells must start at zero; they stay there because their rows
 * are decoupled identities with a zero right side. `maxIterations` is the registered 20,000 for
 * every solve of the solver; a unit test may pass a smaller value to exercise the failure path.
 */
export function solvePcg(
  op: AxiOperator,
  start: Float64Array,
  maxIterations: number = AXI_PCG_MAX_ITERATIONS,
): PcgResult {
  const n = op.n;
  if (start.length !== n) throw new Error("solver-axi PCG: start field does not match the operator");
  const u = Float64Array.from(start);
  for (let p = 0; p < n; p++) {
    if (op.active[p] !== 1 && u[p] !== 0) throw new Error("solver-axi PCG: a filled cell must start at zero");
    if (!Number.isFinite(u[p] as number)) throw new Error("solver-axi PCG: start field is not finite");
  }
  const rhsNorm = Math.sqrt(dot(op.rhs, op.rhs));
  if (!(rhsNorm > 0)) throw new Error("solver-axi PCG: no crystal face, so no right side");
  const scaledRhsNorm = scaledNorm(op, op.rhs);
  const bound = AXI_SCALED_RESIDUAL_LIMIT * scaledRhsNorm;
  const pivots = incompleteCholesky(op);
  const r = new Float64Array(n);
  const z = new Float64Array(n);
  const direction = new Float64Array(n);
  const product = new Float64Array(n);
  const work = new Float64Array(n);
  const trueResidual = new Float64Array(n);

  residual(op, u, r);
  applyPreconditioner(op, pivots, r, z, work);
  direction.set(z);
  let rz = dot(r, z);
  let iterations = 0;
  let restarts = 0;
  let stepsSinceTest = 1;
  for (;;) {
    const recurrenceNorm = scaledNorm(op, r);
    if (recurrenceNorm <= bound && stepsSinceTest > 0) {
      residual(op, u, trueResidual);
      const scaledResidualNorm = scaledNorm(op, trueResidual);
      const totals = fluxTotals(op, u);
      const balance = Math.abs(totals.inflow - totals.uptake) / totals.uptake;
      if (scaledResidualNorm <= bound && balance <= AXI_BALANCE_LIMIT) {
        return exitRecord(op, u, trueResidual, scaledRhsNorm, rhsNorm, true, iterations, restarts);
      }
      // The recurrence met the bound and a recomputed test did not: restart from the true residual.
      r.set(trueResidual);
      applyPreconditioner(op, pivots, r, z, work);
      direction.set(z);
      rz = dot(r, z);
      restarts++;
      stepsSinceTest = 0;
    }
    if (iterations >= maxIterations) {
      residual(op, u, trueResidual);
      return exitRecord(op, u, trueResidual, scaledRhsNorm, rhsNorm, false, iterations, restarts);
    }
    applyOperator(op, direction, product);
    const curvature = dot(direction, product);
    if (!(curvature > 0)) throw new Error(`solver-axi PCG: non-positive curvature ${String(curvature)}`);
    const stepLength = rz / curvature;
    for (let p = 0; p < n; p++) {
      u[p] = (u[p] as number) + stepLength * (direction[p] as number);
      r[p] = (r[p] as number) - stepLength * (product[p] as number);
    }
    applyPreconditioner(op, pivots, r, z, work);
    const rzNext = dot(r, z);
    const directionWeight = rzNext / rz;
    rz = rzNext;
    for (let p = 0; p < n; p++) direction[p] = (z[p] as number) + directionWeight * (direction[p] as number);
    iterations++;
    stepsSinceTest++;
  }
}

// ---------------------------------------------------------------------------------------------
// Measures of a field, and the second conjugate-gradient entry (WP4 V1b protocol, item 3).

/** What solvePcg's exit record reports about a field on an operator, computed the same way. */
export interface ResidualMeasures {
  /** ||D^-1 (b - A u)||_2 and ||D^-1 b||_2, D the operator's diagonal, and their ratio. */
  readonly scaledResidualNorm: number;
  readonly scaledRhsNorm: number;
  readonly relativeScaledResidual: number;
  /** ||b - A u||_2, ||b||_2 and their ratio: reported only. */
  readonly residualNorm: number;
  readonly rhsNorm: number;
  readonly relativeResidual: number;
  /** ||b - A u||_1, matrix units. */
  readonly residualOneNorm: number;
  /** residualOneNorm over the uptake in the matrix's units. */
  readonly uptakeErrorBound: number;
  /** Half-plane uptake and inflow, molecules per second, and |inflow - uptake| / uptake. */
  readonly uptake: number;
  readonly inflow: number;
  readonly balance: number;
}

/** The measures of `u` on `op`, with b - A u recomputed from the matrix. */
export function residualMeasures(op: AxiOperator, u: Float64Array): ResidualMeasures {
  if (u.length !== op.n) throw new Error("solver-axi measures: field does not match the operator");
  const trueResidual = new Float64Array(op.n);
  residual(op, u, trueResidual);
  const scaledResidualNorm = scaledNorm(op, trueResidual);
  const scaledRhsNorm = scaledNorm(op, op.rhs);
  const residualNorm = Math.sqrt(dot(trueResidual, trueResidual));
  const rhsNorm = Math.sqrt(dot(op.rhs, op.rhs));
  const residualOneNorm = oneNorm(trueResidual);
  const totals = fluxTotals(op, u);
  return {
    scaledResidualNorm,
    scaledRhsNorm,
    relativeScaledResidual: scaledResidualNorm / scaledRhsNorm,
    residualNorm,
    rhsNorm,
    relativeResidual: residualNorm / rhsNorm,
    residualOneNorm,
    uptakeErrorBound: (residualOneNorm * op.cSatPerM3) / totals.uptake,
    uptake: totals.uptake,
    inflow: totals.inflow,
    balance: Math.abs(totals.inflow - totals.uptake) / totals.uptake,
  };
}

/** The two stopping targets of the inner solve. */
export interface PcgTargets {
  /** W, a positive diagonal, one entry per cell: the residual is weighted as ||W^-1 (b - A x)||_2. */
  readonly weight: Float64Array;
  /** Stop when ||W^-1 (b - A x)||_2 <= scaledTarget ... */
  readonly scaledTarget: number;
  /** ... and |sum(b - A x)| <= sumTarget, both recomputed from the matrix. */
  readonly sumTarget: number;
}

export interface TargetPcgResult {
  readonly x: Float64Array;
  readonly converged: boolean;
  readonly failure: typeof AXI_PCG_ITERATION_LIMIT_FAILURE | null;
  /** Conjugate-gradient steps taken. */
  readonly iterations: number;
  /** Restarts from the recomputed residual when the recurrence met both targets and a recomputed one did not. */
  readonly restarts: number;
  /** ||W^-1 (b - A x)||_2 and sum(b - A x), recomputed from the matrix at exit. */
  readonly scaledResidualNorm: number;
  readonly residualSum: number;
}

function weightedNorm(weight: Float64Array, v: Float64Array): number {
  let sum = 0;
  for (let p = 0; p < v.length; p++) {
    const scaled = (v[p] as number) / (weight[p] as number);
    sum += scaled * scaled;
  }
  return Math.sqrt(sum);
}

function plainSum(v: Float64Array): number {
  let sum = 0;
  for (let p = 0; p < v.length; p++) sum += v[p] as number;
  return sum;
}

/**
 * Solve A x = b from `start` with solvePcg's IC(0) conjugate gradients, stopping only when
 * ||W^-1 (b - A x)||_2 <= scaledTarget and |sum(b - A x)| <= sumTarget, both recomputed from the
 * matrix. When the recurrence's residual meets both targets the true residual is recomputed; if a
 * recomputed target is not met, the solve restarts from the recomputed residual, as solvePcg does.
 * Filled cells must start at zero. `maxIterations` is the registered 20,000 for every solve of the
 * solver; a unit test may pass a smaller value to exercise the failure path.
 */
export function solvePcgToTargets(
  op: AxiOperator,
  start: Float64Array,
  targets: PcgTargets,
  maxIterations: number = AXI_PCG_MAX_ITERATIONS,
): TargetPcgResult {
  const n = op.n;
  if (start.length !== n || targets.weight.length !== n) {
    throw new Error("solver-axi PCG: start field or weight does not match the operator");
  }
  const u = Float64Array.from(start);
  for (let p = 0; p < n; p++) {
    if (op.active[p] !== 1 && u[p] !== 0) throw new Error("solver-axi PCG: a filled cell must start at zero");
    if (!Number.isFinite(u[p] as number)) throw new Error("solver-axi PCG: start field is not finite");
    const w = targets.weight[p] as number;
    if (!(w > 0) || !Number.isFinite(w)) throw new Error(`solver-axi PCG: weight ${String(w)} at cell ${p} is not positive`);
  }
  const { scaledTarget, sumTarget } = targets;
  if (!(scaledTarget >= 0) || !(sumTarget >= 0)) {
    throw new Error(`solver-axi PCG: targets ${String(scaledTarget)} and ${String(sumTarget)} must be non-negative numbers`);
  }
  const pivots = incompleteCholesky(op);
  const r = new Float64Array(n);
  const z = new Float64Array(n);
  const direction = new Float64Array(n);
  const product = new Float64Array(n);
  const work = new Float64Array(n);
  const trueResidual = new Float64Array(n);
  const exit = (converged: boolean, iterations: number, restarts: number, scaledResidualNorm: number, residualSum: number): TargetPcgResult => ({
    x: u,
    converged,
    failure: converged ? null : AXI_PCG_ITERATION_LIMIT_FAILURE,
    iterations,
    restarts,
    scaledResidualNorm,
    residualSum,
  });

  residual(op, u, r);
  applyPreconditioner(op, pivots, r, z, work);
  direction.set(z);
  let rz = dot(r, z);
  let iterations = 0;
  let restarts = 0;
  let stepsSinceTest = 1;
  for (;;) {
    if (stepsSinceTest > 0 && weightedNorm(targets.weight, r) <= scaledTarget && Math.abs(plainSum(r)) <= sumTarget) {
      residual(op, u, trueResidual);
      const scaledResidualNorm = weightedNorm(targets.weight, trueResidual);
      const residualSum = plainSum(trueResidual);
      if (scaledResidualNorm <= scaledTarget && Math.abs(residualSum) <= sumTarget) {
        return exit(true, iterations, restarts, scaledResidualNorm, residualSum);
      }
      // The recurrence met both targets and a recomputed one did not: restart from the true residual.
      r.set(trueResidual);
      applyPreconditioner(op, pivots, r, z, work);
      direction.set(z);
      rz = dot(r, z);
      restarts++;
      stepsSinceTest = 0;
    }
    if (iterations >= maxIterations) {
      residual(op, u, trueResidual);
      return exit(false, iterations, restarts, weightedNorm(targets.weight, trueResidual), plainSum(trueResidual));
    }
    applyOperator(op, direction, product);
    const curvature = dot(direction, product);
    if (!(curvature > 0)) throw new Error(`solver-axi PCG: non-positive curvature ${String(curvature)}`);
    const stepLength = rz / curvature;
    for (let p = 0; p < n; p++) {
      u[p] = (u[p] as number) + stepLength * (direction[p] as number);
      r[p] = (r[p] as number) - stepLength * (product[p] as number);
    }
    applyPreconditioner(op, pivots, r, z, work);
    const rzNext = dot(r, z);
    const directionWeight = rzNext / rz;
    rz = rzNext;
    for (let p = 0; p < n; p++) direction[p] = (z[p] as number) + directionWeight * (direction[p] as number);
    iterations++;
    stepsSinceTest++;
  }
}

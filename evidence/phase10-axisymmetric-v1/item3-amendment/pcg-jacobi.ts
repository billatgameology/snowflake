// The linear solve (WP4 V1-V3 protocol, item 3): conjugate gradients preconditioned with the
// incomplete Cholesky factor IC(0) of the five-point matrix in natural order (index i + nr j
// ascending). Converged when ||b - A u||_2 <= 1e-12 ||b||_2, with the residual recomputed from
// the matrix and not taken from the recurrence, and |inflow - uptake| <= 1e-9 uptake. At 20,000
// iterations the solve ends in a named failure; the tolerances never change. Pure module.

import { applyOperator, fluxTotals, residual, type AxiOperator } from "./operator.ts";

export const AXI_RELATIVE_RESIDUAL_LIMIT = 1e-12;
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
  /** ||b - A u||_2 recomputed from the matrix at exit. */
  readonly residualNorm: number;
  readonly rhsNorm: number;
  readonly relativeResidual: number;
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

// PROBE (scratch): ||D^-1 v||_2 with D = diag(A).
function scaledNorm(op: AxiOperator, v: Float64Array): number {
  let sum = 0;
  for (let p = 0; p < v.length; p++) {
    const s = (v[p] as number) / (op.diag[p] as number);
    sum += s * s;
  }
  return Math.sqrt(sum);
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
  const bound = AXI_RELATIVE_RESIDUAL_LIMIT * scaledNorm(op, op.rhs);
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
      const residualNorm = Math.sqrt(dot(trueResidual, trueResidual));
      const scaledResidual = scaledNorm(op, trueResidual);
      const totals = fluxTotals(op, u);
      const balance = Math.abs(totals.inflow - totals.uptake) / totals.uptake;
      if (scaledResidual <= bound && balance <= AXI_BALANCE_LIMIT) {
        return {
          u,
          converged: true,
          failure: null,
          iterations,
          restarts,
          residualNorm,
          rhsNorm,
          relativeResidual: residualNorm / rhsNorm,
          uptake: totals.uptake,
          inflow: totals.inflow,
          balance,
        };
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
      const residualNorm = Math.sqrt(dot(trueResidual, trueResidual));
      const totals = fluxTotals(op, u);
      return {
        u,
        converged: false,
        failure: AXI_PCG_ITERATION_LIMIT_FAILURE,
        iterations,
        restarts,
        residualNorm,
        rhsNorm,
        relativeResidual: residualNorm / rhsNorm,
        uptake: totals.uptake,
        inflow: totals.inflow,
        balance: Math.abs(totals.inflow - totals.uptake) / totals.uptake,
      };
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

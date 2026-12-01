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
// Pure module: no Node APIs.

import {
  facetCoefficient,
  facetLaw,
  jacobianCoefficient,
  surfaceValue,
  validateArm,
  type AxiFacetLaw,
  type AxiPhysics,
  type AxiUniformFacetArm,
} from "./kinetics.ts";
import {
  crystalConductances,
  enclosedVaporCells,
  operatorFromCrystal,
  type AxiCrystalGeometry,
  type AxiOperator,
} from "./operator.ts";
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

// Steady field on a fixed crystal (WP4 V1-V3 protocol, items 2 and 3): build the operator for a
// grid, an occupancy, an arm and outer conditions, and solve it from u = 0, or from another
// registered start (check 5 of item 8 solves again from u = -sigma_inf). Every result records the
// arm it was solved with.
//
// The uniform-facet arm (WP4 V1b protocol, registered 2026-12-01, items 1 to 3) goes to the Newton
// path of newton.ts; every other arm goes down the path above, unchanged. Its registered starts
// (V1b item 3, "Starts") are u = 0 and, for check 5, the converged field of the constant arm at
// alphaHK(facet, T, sigma_inf) on the same body, solved here by the constant arm's own path. From
// u = -sigma_inf every coefficient is zero, so that start is refused for this arm. Reading: the
// result's operator is A_G at the final field of the first requested start; each Newton result
// carries its own. Pure module: no Node APIs.

import type { AxiGrid } from "./grid.ts";
import {
  axiPhysics,
  facetCoefficient,
  facetLaw,
  validateArm,
  type AxiArm,
  type AxiConditions,
  type AxiPhysics,
  type AxiUniformFacetArm,
} from "./kinetics.ts";
import { solveNewton, newtonProblem, type NewtonResult } from "./newton.ts";
import { assembleCrystalGeometry, assembleOperator, type AxiOperator, type AxiOuter } from "./operator.ts";
import { solvePcg, type PcgResult } from "./pcg.ts";

export interface SteadyProblem {
  readonly grid: AxiGrid;
  readonly filled: Uint8Array;
  readonly arm: AxiArm;
  readonly conditions: AxiConditions;
  readonly outer: AxiOuter;
}

/** Registered starting fields of a static solve: V1-V3 item 8 check 5, and V1b item 3. */
export type SteadyStart = "zero" | "minus-sigma-infinity" | "constant-arm";
/** The V1-V3 arms' starts. */
export const STEADY_STARTS: readonly SteadyStart[] = ["zero", "minus-sigma-infinity"];
/** The uniform-facet arm's starts (V1b item 3). */
export const UNIFORM_FACET_STEADY_STARTS: readonly SteadyStart[] = ["zero", "constant-arm"];

export interface SteadySolve {
  readonly start: SteadyStart;
  /** solvePcg's record for the V1-V3 arms, the Newton record (method "newton") for uniform-facet. */
  readonly result: PcgResult | NewtonResult;
}

/** The constant-arm solve that gives the uniform-facet arm its second start (V1b item 3). */
export interface ConstantArmStart {
  readonly arm: { readonly kind: "constant"; readonly alphaHK: number };
  readonly result: PcgResult;
}

export interface SteadyResult {
  readonly arm: AxiArm;
  readonly conditions: AxiConditions;
  readonly outer: AxiOuter;
  readonly physics: AxiPhysics;
  readonly operator: AxiOperator;
  readonly solves: readonly SteadySolve[];
  /** Present only on a uniform-facet result with a constant-arm start. */
  readonly constantArmStart?: ConstantArmStart;
}

export function buildSteadyOperator(problem: SteadyProblem): { readonly operator: AxiOperator; readonly physics: AxiPhysics } {
  validateArm(problem.arm);
  const physics = axiPhysics(problem.conditions);
  const operator = assembleOperator(
    problem.grid,
    problem.filled,
    physics,
    problem.arm,
    problem.outer,
    problem.conditions.sigmaInfinity,
  );
  return { operator, physics };
}

/** u = 0 everywhere, or u = -sigma_inf (sigma = 0) on every empty cell and 0 on filled cells. */
export function startingField(operator: AxiOperator, start: SteadyStart): Float64Array {
  const field = new Float64Array(operator.n);
  if (start === "minus-sigma-infinity") {
    for (let p = 0; p < operator.n; p++) if (operator.active[p] === 1) field[p] = -operator.sigmaInfinity;
  } else if (start !== "zero") {
    throw new Error(`solver-axi steady: unknown start ${String(start)}`);
  }
  return field;
}

/** The constant arm of V1b item 3's second start: alphaHK(facet, T, sigma_inf) under the arm's set. */
export function constantArmForStart(arm: AxiUniformFacetArm, conditions: AxiConditions): { readonly kind: "constant"; readonly alphaHK: number } {
  const law = facetLaw(arm, conditions.tempC);
  return { kind: "constant", alphaHK: facetCoefficient(law, conditions.sigmaInfinity) };
}

function solveSteadyUniformFacet(
  problem: SteadyProblem,
  arm: AxiUniformFacetArm,
  starts: readonly SteadyStart[],
): SteadyResult {
  for (const start of starts) {
    if (!UNIFORM_FACET_STEADY_STARTS.includes(start)) {
      throw new Error(
        `solver-axi steady: the uniform-facet arm starts from zero or the constant arm's field (V1b item 3), not ${String(start)}`,
      );
    }
  }
  const physics = axiPhysics(problem.conditions);
  const geometry = assembleCrystalGeometry(
    problem.grid,
    problem.filled,
    physics,
    problem.outer,
    problem.conditions.sigmaInfinity,
  );
  const newton = newtonProblem(geometry, physics, arm, problem.conditions.tempC);
  let constantArmStart: ConstantArmStart | undefined;
  const solves = starts.map((start): SteadySolve => {
    if (start === "zero") return { start, result: solveNewton(newton, new Float64Array(geometry.base.n)) };
    const constantArm = constantArmForStart(arm, problem.conditions);
    const linear = solveSteady({ ...problem, arm: constantArm }, ["zero"]).solves[0]?.result as PcgResult;
    if (!linear.converged) {
      throw new Error(
        `solver-axi steady: the constant arm at alphaHK ${String(constantArm.alphaHK)} ended in ${String(linear.failure)}, ` +
          "so the registered second start does not exist",
      );
    }
    constantArmStart = { arm: constantArm, result: linear };
    return { start, result: solveNewton(newton, linear.u) };
  });
  const first = solves[0]?.result as NewtonResult;
  return {
    arm,
    conditions: problem.conditions,
    outer: problem.outer,
    physics,
    operator: first.operator,
    solves,
    ...(constantArmStart === undefined ? {} : { constantArmStart }),
  };
}

/** Solve the steady field once per requested start, in order, on one operator. */
export function solveSteady(problem: SteadyProblem, starts: readonly SteadyStart[] = ["zero"]): SteadyResult {
  if (starts.length === 0) throw new Error("solver-axi steady: at least one start is needed");
  if (problem.arm.kind === "uniform-facet") {
    validateArm(problem.arm);
    return solveSteadyUniformFacet(problem, problem.arm, starts);
  }
  const { operator, physics } = buildSteadyOperator(problem);
  const solves = starts.map((start) => ({ start, result: solvePcg(operator, startingField(operator, start)) }));
  return {
    arm: problem.arm,
    conditions: problem.conditions,
    outer: problem.outer,
    physics,
    operator,
    solves,
  };
}

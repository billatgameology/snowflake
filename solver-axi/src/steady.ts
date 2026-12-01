// Steady field on a fixed crystal (WP4 V1-V3 protocol, items 2 and 3): build the operator for a
// grid, an occupancy, an arm and outer conditions, and solve it from u = 0, or from another
// registered start (check 5 of item 8 solves again from u = -sigma_inf). Every result records the
// arm it was solved with. Pure module: no Node APIs.

import type { AxiGrid } from "./grid.ts";
import { axiPhysics, validateArm, type AxiArm, type AxiConditions, type AxiPhysics } from "./kinetics.ts";
import { assembleOperator, type AxiOperator, type AxiOuter } from "./operator.ts";
import { solvePcg, type PcgResult } from "./pcg.ts";

export interface SteadyProblem {
  readonly grid: AxiGrid;
  readonly filled: Uint8Array;
  readonly arm: AxiArm;
  readonly conditions: AxiConditions;
  readonly outer: AxiOuter;
}

/** Registered starting fields of a static solve. */
export type SteadyStart = "zero" | "minus-sigma-infinity";
export const STEADY_STARTS: readonly SteadyStart[] = ["zero", "minus-sigma-infinity"];

export interface SteadySolve {
  readonly start: SteadyStart;
  readonly result: PcgResult;
}

export interface SteadyResult {
  readonly arm: AxiArm;
  readonly conditions: AxiConditions;
  readonly outer: AxiOuter;
  readonly physics: AxiPhysics;
  readonly operator: AxiOperator;
  readonly solves: readonly SteadySolve[];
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

/** Solve the steady field once per requested start, in order, on one operator. */
export function solveSteady(problem: SteadyProblem, starts: readonly SteadyStart[] = ["zero"]): SteadyResult {
  if (starts.length === 0) throw new Error("solver-axi steady: at least one start is needed");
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

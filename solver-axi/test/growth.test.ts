// WP4 V1-V3 protocol item 3, "Growth": after each converged solve a boundary cell's fill rises at
// U_P / (C_ICE V_P); a step ends exactly at the earliest completion; cells with f >= 1 - 1e-12
// complete together, booking (1 - f) V as a rounding credit; faces, factors and operator are
// rebuilt and the field re-solved warm. No fill passes one; holes are not filled. The first step
// is recomputed here from an independent steady solve of the start crystal, the ledger and the
// cell bookkeeping from the events, and the 8-cell row is held to the probe's value (item 7).

import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { C_ICE, cSat } from "@vcc/core";
import {
  AXI_COMPLETION_FILL,
  AXI_PCG_ITERATION_LIMIT_FAILURE,
  AXI_PCG_MAX_ITERATIONS,
  classifyTerraces,
  fillByCentre,
  growCrystal,
  growToTime,
  makeAxiGrid,
  solveSteady,
  type AxiArm,
  type AxiGrid,
  type AxiOperator,
  type GrowthEvent,
  type GrowthProblem,
  type GrowthSolveRecord,
  type TimedGrowthEvent,
  type TimedGrowthProblem,
  type TimedGrowthResult,
  type TimedGrowthState,
} from "../src/index.ts";
import { axiCase } from "../../verification/axisymmetric/cases.ts";
import { growthTimeToRadius } from "../../verification/axisymmetric/references.ts";
import { scoreGrowthRow, solveGrowthCase, assembleGrowthRow, growthFieldArrays } from "../../verification/axisymmetric/table.ts";

const SIGMA = 0.01;
const CONDITIONS = { tempC: -15, pressurePa: 101325, sigmaInfinity: SIGMA };
const RADIUS = 5.6e-6;

/** A sphere of `cells` cells per radius on item 2's grid for its 1.5-times end radius. */
function growthProblem(cells: number, arm: AxiArm): GrowthProblem {
  const h = RADIUS / cells;
  const end = 1.5 * cells;
  const core = Math.ceil(end) + Math.max(4, Math.ceil(end / 2));
  const grid = makeAxiGrid({ cellSizeM: h, coreCellsR: core, coreCellsZ: core, extentRM: 200 * 1.5 * RADIUS, extentZM: 200 * 1.5 * RADIUS });
  const filled = fillByCentre(grid, (r, z) => r * r + z * z <= cells * cells);
  return { grid, filled, arm, conditions: CONDITIONS, outer: { side: "monopole", top: "monopole" }, endRadiusFactor: 1.5 };
}

describe("solver-axi growth by event stepping (protocol item 3)", () => {
  const problem = growthProblem(4, { kind: "constant", alphaHK: 0.1 });
  const result = growCrystal(problem);
  const { grid } = problem;
  const n = grid.nr * grid.nz;

  it("steps the first event to the earliest completion of the start crystal's own field", () => {
    // The same start, solved here as a steady field from u = 0.
    const steady = solveSteady({ grid, filled: problem.filled, arm: problem.arm, conditions: CONDITIONS, outer: problem.outer });
    const solve = steady.solves[0]!.result;
    const op = steady.operator;
    expect(solve.converged).toBe(true);
    let earliest = Infinity;
    let uptake = 0;
    const toComplete = new Float64Array(n);
    for (let p = 0; p < n; p++) {
      if (op.active[p] !== 1 || !(op.crystalG[p]! > 0)) continue;
      const cellUptake = cSat(-15) * op.crystalG[p]! * (solve.u[p]! + SIGMA);
      uptake += cellUptake;
      toComplete[p] = (C_ICE * op.volume[p]!) / cellUptake;
      earliest = Math.min(earliest, toComplete[p]!);
    }
    const first = result.events[0]!;
    expect(first.timeS).toBe(0);
    expect(Math.abs(first.solve.uptakeHalf / uptake - 1)).toBeLessThan(1e-12);
    expect(Math.abs(first.stepS / earliest - 1)).toBeLessThan(1e-12);
    // Exactly the cells whose completion time is the earliest complete together.
    const expected: Array<[number, number]> = [];
    for (let p = 0; p < n; p++) {
      if (toComplete[p]! > 0 && earliest / toComplete[p]! >= AXI_COMPLETION_FILL) expected.push([p % grid.nr, Math.floor(p / grid.nr)]);
    }
    expect(first.completed.map(([i, j]) => [i, j])).toEqual(expected);
    expect(first.completed.length).toBeGreaterThan(0);
  });

  it("keeps every fill at or below one, fills only boundary cells and completes no hole by rule", () => {
    expect(result.status).toBe("reached");
    expect(result.failure).toBeNull();
    const occupancy = Uint8Array.from(problem.filled);
    const faceNeighbourFilled = (p: number): boolean => {
      const i = p % grid.nr;
      const j = Math.floor(p / grid.nr);
      return (
        (i > 0 && occupancy[p - 1] === 1) ||
        (i + 1 < grid.nr && occupancy[p + 1] === 1) ||
        (j > 0 && occupancy[p - grid.nr] === 1) ||
        (j + 1 < grid.nz && occupancy[p + grid.nr] === 1)
      );
    };
    let previousEnd = 0;
    result.events.forEach((event, index) => {
      expect(event.index).toBe(index);
      expect(event.timeS).toBe(previousEnd);
      expect(event.solve.converged).toBe(true);
      const last = index === result.events.length - 1;
      expect(event.reachesTarget).toBe(last);
      expect(event.stepS).toBeGreaterThan(0);
      if (last) {
        expect(event.completed).toHaveLength(0);
        return;
      }
      expect(event.completed.length).toBeGreaterThan(0);
      for (const [i, j, f] of event.completed) {
        const p = i + grid.nr * j;
        // Completed by its own uptake: a boundary cell at that event, its fill reaching one.
        expect(occupancy[p]).toBe(0);
        expect(faceNeighbourFilled(p)).toBe(true);
        expect(f).toBeGreaterThanOrEqual(AXI_COMPLETION_FILL);
        expect(f).toBeLessThanOrEqual(1);
      }
      for (const [i, j] of event.completed) occupancy[i + grid.nr * j] = 1;
      previousEnd = event.timeS + event.stepS;
    });
    // The final crystal is the start plus the completions; its partial fills sit on boundary cells.
    expect(Array.from(result.final.filled)).toEqual(Array.from(occupancy));
    const op = result.final.operator;
    for (let p = 0; p < n; p++) {
      const f = result.final.fill[p]!;
      expect(f >= 0 && f < AXI_COMPLETION_FILL).toBe(true);
      if (f > 0) expect(op.active[p] === 1 && op.crystalG[p]! > 0).toBe(true);
    }
    expect(result.timeToTargetS).toBeGreaterThan(result.events.at(-1)!.timeS);
    expect(result.timeToTargetS).toBeLessThanOrEqual(result.events.at(-1)!.timeS + result.events.at(-1)!.stepS);
  });

  it("balances the ice ledger to 1e-12 of the start volume, recomputed from the events", () => {
    const op = result.final.operator;
    let start = 0;
    let completed = 0;
    let partial = 0;
    for (let p = 0; p < n; p++) {
      if (problem.filled[p] === 1) start += op.volume[p]!;
      if (result.final.filled[p] === 1) completed += op.volume[p]!;
      partial += result.final.fill[p]! * op.volume[p]!;
    }
    let credits = 0;
    let supplied = 0;
    for (const event of result.events) {
      for (const [i, j, f] of event.completed) credits += (1 - f) * op.volume[i + grid.nr * j]!;
      if (!event.reachesTarget) supplied += (event.solve.uptakeHalf * event.stepS) / C_ICE;
    }
    expect(credits).toBeGreaterThanOrEqual(0);
    expect(Math.abs((completed + partial - credits - (start + supplied)) / start)).toBeLessThan(1e-12);
    expect(Math.abs(result.ledger.imbalanceOverStart)).toBeLessThan(1e-12);
    // Grown: the mass-equivalent radius reaches 1.5 R0 inside the last step.
    const last = result.events.at(-1)!;
    const massAtTarget = completed + partial + (last.solve.uptakeHalf / C_ICE) * ((result.timeToTargetS as number) - last.timeS);
    const radius = Math.cbrt((3 * 2 * massAtTarget) / (4 * Math.PI));
    expect(Math.abs(radius / result.targetRadiusM - 1)).toBeLessThan(1e-12);
    expect(Math.abs(result.targetRadiusM / (1.5 * result.startRadiusM) - 1)).toBeLessThan(1e-15);
  });

  it("grows the 8-cell sphere at alphaHK 0.1 to the probe's time to size within 0.1 points (item 7)", () => {
    const registered = axiCase("v1g-8-a0p1");
    const solved = solveGrowthCase(registered);
    expect(solved.result.status).toBe("reached");
    const reference = growthTimeToRadius(solved.result.targetRadiusM, solved.result.startRadiusM, 0.1, CONDITIONS);
    const error = (solved.result.timeToTargetS as number) / reference - 1;
    // growing-sphere.mjs printed +5.05% for this row (probe-output.txt line 109).
    expect(Math.abs(100 * error - 5.05)).toBeLessThan(0.1);
    // The lag is first order: about 0.40 / cells per radius at alphaHK 0.1 (Tried and rejected).
    expect(error * 8).toBeGreaterThan(0.3);
    expect(error * 8).toBeLessThan(0.5);
  });

  it("ends the growth at a solve that reaches the iteration limit, without stepping on it", async () => {
    // Under item 3 as amended every registered growing row converges (plan, Plan changes), so the
    // failure path is reached by module replacement: from the third solve on, the solver's limit
    // is 5 iterations instead of the registered 20,000. Growth must keep the two converged steps,
    // record the failed solve with a zero step, stop there, and the table must read the row as not
    // converged.
    expect(AXI_PCG_MAX_ITERATIONS).toBe(20_000);
    let calls = 0;
    vi.resetModules();
    vi.doMock("../src/pcg.ts", async (importOriginal) => {
      const original = await importOriginal<typeof import("../src/pcg.ts")>();
      return {
        ...original,
        solvePcg: (op: Parameters<typeof original.solvePcg>[0], start: Float64Array) => {
          calls += 1;
          return original.solvePcg(op, start, calls >= 3 ? 5 : original.AXI_PCG_MAX_ITERATIONS);
        },
      };
    });
    try {
      const table = await import("../../verification/axisymmetric/table.ts");
      const registered = axiCase("v1g-16-a0p1");
      const solved = table.solveGrowthCase(registered);
      const growth = solved.result;
      expect(calls).toBe(3);
      expect(growth.status).toBe("not-converged");
      expect(growth.failure).toBe(AXI_PCG_ITERATION_LIMIT_FAILURE);
      expect(growth.events).toHaveLength(3);
      for (const event of growth.events.slice(0, 2)) {
        expect(event.solve.converged).toBe(true);
        expect(event.stepS).toBeGreaterThan(0);
        expect(event.completed.length).toBeGreaterThan(0);
      }
      const failed = growth.events[2]!;
      expect(failed.solve.converged).toBe(false);
      expect(failed.solve.iterations).toBe(5);
      expect(failed.stepS).toBe(0);
      expect(failed.completed).toHaveLength(0);
      expect(growth.timeToTargetS).toBeNull();
      // The crystal holds the start cells and the two steps' completions, nothing more.
      const completions = growth.events[0]!.completed.length + growth.events[1]!.completed.length;
      const count = (cells: Uint8Array) => cells.reduce((sum, value) => sum + value, 0);
      expect(count(growth.final.filled)).toBe(count(solved.startFilled) + completions);
      // The table reads it as not converged: no time to size, the mark unmet, check 3 failed.
      const arrays = table.growthFieldArrays(solved);
      const row = table.assembleGrowthRow(
        solved,
        { file: "v1g-16-a0p1.field.f64", bytes: 0, sha256: "test", layout: arrays.map((array) => ({ name: array.name, length: array.data.length })) },
        { command: "growth.test.ts", node: process.version, host: { platform: process.platform, arch: process.arch, cpuModel: "test" }, startedAt: "", finishedAt: "", wallSeconds: 0 },
      );
      const scored = table.scoreGrowthRow(registered, {
        row: JSON.parse(JSON.stringify(row)),
        field: { sha256: "test", bytes: 0, arrays: new Map(arrays.map((array) => [array.name, array.data])) },
      });
      expect(scored.status).toBe("not-converged");
      expect(scored.error).toBeNull();
      expect(scored.mark).toEqual({ bound: 0.02, met: false });
      expect(scored.growth?.failedAtEvent).toBe(2);
      expect(scored.checks.find((check) => check.check === 3)?.passed).toBe(false);
    } finally {
      vi.doUnmock("../src/pcg.ts");
      vi.resetModules();
    }
  });

  it("refuses a growth that cannot grow", () => {
    expect(() => growCrystal({ ...problem, endRadiusFactor: 1 })).toThrow(/end radius factor/);
    expect(() => growCrystal({ ...problem, filled: new Uint8Array(n) })).toThrow(/start crystal is empty/);
    expect(() => growCrystal({ ...problem, filled: new Uint8Array(3) })).toThrow(/occupancy/);
  });
});

// ---------------------------------------------------------------------------------------------
// WP4 V4 protocol (registered 2026-12-01), item 3, "Growth": the end time and the readout, and
// item 1's growth tests. An end-time run's events before the cut equal a radius-rule run's bit for
// bit on a shared arm; the 4 s readout equals a run ended at 4 s bit for bit; the ledger closes with
// the cut. The top-terrace rows run only at the probe-known 0.4 um (probe/runs/h0.4-s1-t<4|8>-K1.json).

/** Every number of a solve record, compared with Object.is. */
function sameSolve(left: GrowthSolveRecord, right: GrowthSolveRecord): boolean {
  return JSON.stringify(left, (_key, value: unknown) => (typeof value === "number" && Object.is(value, -0) ? "-0" : value)) ===
    JSON.stringify(right, (_key, value: unknown) => (typeof value === "number" && Object.is(value, -0) ? "-0" : value));
}

/** The fields an end-time event shares with a radius-rule event, bit for bit. */
function sameEvent(timed: TimedGrowthEvent, radius: GrowthEvent): boolean {
  return (
    timed.index === radius.index &&
    Object.is(timed.timeS, radius.timeS) &&
    Object.is(timed.stepS, radius.stepS) &&
    sameSolve(timed.solve, radius.solve) &&
    timed.boundaryCells === radius.boundaryCells &&
    Object.is(timed.completedVolumeHalfM3, radius.completedVolumeHalfM3) &&
    Object.is(timed.partialVolumeHalfM3, radius.partialVolumeHalfM3) &&
    Object.is(timed.creditHalfM3, radius.creditHalfM3) &&
    timed.completed.length === radius.completed.length &&
    timed.completed.every(([i, j, f], k) => {
      const [ri, rj, rf] = radius.completed[k] as readonly [number, number, number];
      return i === ri && j === rj && Object.is(f, rf);
    })
  );
}

const OPERATOR_KEYS = ["diag", "offW", "offE", "offS", "offN", "crystalG", "outerG", "rhs", "areaFactor", "volume", "areaR", "areaZ"] as const;

function sameArray(left: ArrayLike<number>, right: ArrayLike<number>): boolean {
  if (left.length !== right.length) return false;
  for (let p = 0; p < left.length; p++) if (!Object.is(left[p], right[p])) return false;
  return true;
}

function sameState(left: TimedGrowthState, right: TimedGrowthState): void {
  expect(left.timeS).toBe(right.timeS);
  expect(left.eventIndex).toBe(right.eventIndex);
  expect(sameArray(left.filled, right.filled)).toBe(true);
  expect(sameArray(left.fill, right.fill)).toBe(true);
  expect(sameArray(left.u, right.u)).toBe(true);
  for (const key of OPERATOR_KEYS) expect(sameArray(left.operator[key], right.operator[key]), key).toBe(true);
  expect(sameArray(left.classification.cellClass, right.classification.cellClass)).toBe(true);
  expect(sameArray(left.classification.law, right.classification.law)).toBe(true);
  expect(sameArray(left.surface, right.surface)).toBe(true);
  expect(left.heldAtOne).toBe(right.heldAtOne);
  expect(left.ledger).toEqual(right.ledger);
}

/** The V4 grid at h um (item 2: core 6.4 x 10.4 um, monopole at 1,200 um) and its start cylinder. */
function v4Start(hUm: number): { grid: AxiGrid; filled: Uint8Array } {
  const um = 1e-6;
  const h = hUm * um;
  const grid = makeAxiGrid({
    cellSizeM: h,
    coreCellsR: Math.round((6.4 * um) / h),
    coreCellsZ: Math.round((10.4 * um) / h),
    extentRM: 1200 * um,
    extentZM: 1200 * um,
  });
  const filled = fillByCentre(grid, (rCells, zCells) => rCells < (2 * um) / h && zCells < (4 * um) / h);
  return { grid, filled };
}

const V4_CONDITIONS = { tempC: -5, pressurePa: 101325, sigmaInfinity: 0.01 };
const V4_OUTER = { side: "monopole", top: "monopole" } as const;
const V4_TOP_TERRACE: AxiArm = { kind: "top-terrace", set: "M1" };

/**
 * Item 5's measures, written here from its text: H_i is the top edge of the highest filled cell in
 * column i plus h times the fill of the cell above it; L = max H_i; D = L - H_0; R0 is the outer edge
 * of row 0 plus h times the fill of the cell beyond it; V the volume of both halves, completed plus
 * partial (summed row by row from the mirror plane, each row from the axis, as the probe sums it).
 * Columns outward and rows upward inside the core, each up to the first without ice.
 */
function measures(grid: AxiGrid, filled: Uint8Array, fill: Float64Array): { L: number; R0: number; D: number; V: number } {
  const { nr, nz, re, ze } = grid;
  const h = grid.cellSizeM;
  const H: number[] = [];
  for (let i = 0; i < grid.coreCellsR; i++) {
    let top = -1;
    for (let j = grid.coreCellsZ - 1; j >= 0; j--) {
      if (filled[i + nr * j] === 1) {
        top = j;
        break;
      }
    }
    if (top < 0) break;
    H.push(ze[top + 1]! + (top + 1 < nz ? fill[i + nr * (top + 1)]! : 0) * h);
  }
  let L = -Infinity;
  for (const value of H) if (value > L) L = value;
  let out = -1;
  for (let i = grid.coreCellsR - 1; i >= 0; i--) {
    if (filled[i] === 1) {
      out = i;
      break;
    }
  }
  const R0 = re[out + 1]! + (out + 1 < nr ? fill[out + 1]! : 0) * h;
  let volume = 0;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      const v = Math.PI * (re[i + 1]! * re[i + 1]! - re[i]! * re[i]!) * (ze[j + 1]! - ze[j]!);
      if (filled[p] === 1) volume += v;
      else if (fill[p] !== 0) volume += fill[p]! * v;
    }
  }
  return { L, R0, D: L - H[0]!, V: 2 * volume };
}

interface ProbeRun {
  readonly shape: { readonly halfLengthM: number; readonly equatorRadiusM: number; readonly hollowDepthM: number; readonly volumeM3: number };
  readonly solves: number;
  readonly events: number;
  readonly newtonSteps: number;
  readonly iterations: number;
  readonly terraceHistory: ReadonlyArray<{ readonly t: number; readonly top: ReadonlyArray<readonly number[]> }>;
}

function probeRun(name: string): ProbeRun {
  return JSON.parse(readFileSync(new URL(`../../evidence/phase10-axisymmetric-v4/probe/runs/${name}.json`, import.meta.url), "utf8")) as ProbeRun;
}

describe("solver-axi growth to an end time with readouts (V4 item 3)", () => {
  /** A shared arm: the radius-rule run, and an end-time run cut inside it at `fraction` of its events. */
  function cutInside(problem: GrowthProblem, fraction: number): { radius: ReturnType<typeof growCrystal>; timed: TimedGrowthResult; cutAt: number } {
    const radius = growCrystal(problem);
    expect(radius.status).toBe("reached");
    const cutAt = Math.floor(fraction * radius.events.length);
    const event = radius.events[cutAt]!;
    // An end time strictly inside event cutAt's step.
    const endTimeS = event.timeS + 0.5 * event.stepS;
    const timed = growToTime({ grid: problem.grid, filled: problem.filled, arm: problem.arm, conditions: problem.conditions, outer: problem.outer, endTimeS, readoutTimesS: [] });
    return { radius, timed, cutAt };
  }

  it("equals a radius-rule run event for event before the cut, bit for bit, on the constant and uniform-facet arms", () => {
    const shared: GrowthProblem[] = [
      growthProblem(4, { kind: "constant", alphaHK: 0.1 }),
      growthProblem(8, { kind: "uniform-facet", facet: "basal", set: "M1" }),
    ];
    for (const problem of shared) {
      const { radius, timed, cutAt } = cutInside(problem, 0.5);
      expect(cutAt).toBeGreaterThan(3);
      expect(timed.status).toBe("reached");
      expect(timed.events).toHaveLength(cutAt + 1);
      for (let k = 0; k < cutAt; k++) {
        expect(timed.events[k]!.end).toBe("completion");
        expect(sameEvent(timed.events[k]!, radius.events[k]!), `${problem.arm.kind} event ${k}`).toBe(true);
      }
      // The cut event: the same solve and state as the radius run's event there, cut at t_end.
      const cut = timed.events[cutAt]!;
      const there = radius.events[cutAt]!;
      expect(cut.end).toBe("cut");
      expect(cut.completed).toHaveLength(0);
      expect(cut.creditHalfM3).toBe(0);
      expect(sameSolve(cut.solve, there.solve)).toBe(true);
      expect(cut.timeS).toBe(there.timeS);
      expect(cut.stepS).toBe(timed.endTimeS - there.timeS);
      expect(cut.stepS).toBeLessThan(there.stepS);
      expect(timed.final.timeS).toBe(timed.endTimeS);
      expect(timed.final.eventIndex).toBe(cutAt);
      expect(timed.startCheck).toBeNull();
      expect(timed.innerBalanceFloor).toBeNull();
    }
  });

  it("closes the ledger with the cut's supply, recomputed from the events", () => {
    const problem = growthProblem(4, { kind: "constant", alphaHK: 0.1 });
    const { timed } = cutInside(problem, 0.6);
    const op: AxiOperator = timed.final.operator;
    const { grid } = problem;
    let start = 0;
    let completed = 0;
    let partial = 0;
    for (let p = 0; p < grid.nr * grid.nz; p++) {
      if (problem.filled[p] === 1) start += op.volume[p]!;
      if (timed.final.filled[p] === 1) completed += op.volume[p]!;
      partial += timed.final.fill[p]! * op.volume[p]!;
    }
    let credits = 0;
    let supplied = 0;
    for (const event of timed.events) {
      for (const [i, j, f] of event.completed) credits += (1 - f) * op.volume[i + grid.nr * j]!;
      supplied += (event.solve.uptakeHalf * event.stepS) / C_ICE;
    }
    const cut = timed.events.at(-1)!;
    const cutSupply = (cut.solve.uptakeHalf * cut.stepS) / C_ICE;
    expect(Math.abs((completed + partial - credits - (start + supplied)) / start)).toBeLessThan(1e-12);
    expect(Math.abs(timed.ledger.imbalanceOverStart)).toBeLessThan(1e-12);
    // Non-vacuous: without the cut's supply the ledger is far from closed.
    expect(Math.abs((completed + partial - credits - (start + supplied - cutSupply)) / start)).toBeGreaterThan(1e-6);
    // No fill passes one, none was held, and the cut completed nothing.
    for (const f of timed.final.fill) expect(f >= 0 && f <= 1).toBe(true);
    expect(cut.heldAtOne).toBe(0);
    expect(timed.final.heldAtOne).toBe(0);
  });

  it("stops a top-terrace growth on a boundary cell with zero uptake, with the solver's non-positive uptake error", async () => {
    // V4 item 2: "A non-positive uptake stops the growth with the solver's existing error." No
    // registered row meets one, so it is reached by module replacement: every prism-law cell's
    // coefficient is set to zero, so the start cylinder's side takes up nothing.
    vi.resetModules();
    vi.doMock("../src/kinetics.ts", async (importOriginal) => {
      const original = await importOriginal<typeof import("../src/kinetics.ts")>();
      return {
        ...original,
        cellClosure: (...args: Parameters<typeof original.cellClosure>) =>
          args[0] !== null && args[0].facet === "prism" ? { surface: 0, coefficient: 0, derivative: 0 } : original.cellClosure(...args),
      };
    });
    try {
      const solver = await import("../src/index.ts");
      const { grid, filled } = v4Start(0.4);
      expect(() =>
        solver.growToTime({ grid, filled, arm: V4_TOP_TERRACE, conditions: V4_CONDITIONS, outer: V4_OUTER, endTimeS: 1, readoutTimesS: [] }),
      ).toThrow(/non-positive uptake 0 at cell/);
      // The uniform-facet path keeps its own behaviour: it does not read cellClosure.
      const uniform = solver.growToTime({ grid, filled, arm: { kind: "uniform-facet", facet: "basal", set: "M1" }, conditions: V4_CONDITIONS, outer: V4_OUTER, endTimeS: 0.5, readoutTimesS: [] });
      expect(uniform.status).toBe("reached");
    } finally {
      vi.doUnmock("../src/kinetics.ts");
      vi.resetModules();
    }
  });

  it("refuses an end time or readout times outside the registered shape", () => {
    const problem = growthProblem(4, { kind: "constant", alphaHK: 0.1 });
    const base: TimedGrowthProblem = { grid: problem.grid, filled: problem.filled, arm: problem.arm, conditions: problem.conditions, outer: problem.outer, endTimeS: 1, readoutTimesS: [] };
    expect(() => growToTime({ ...base, endTimeS: 0 })).toThrow(/end time/);
    expect(() => growToTime({ ...base, endTimeS: Infinity })).toThrow(/end time/);
    expect(() => growToTime({ ...base, readoutTimesS: [1] })).toThrow(/readout times/);
    expect(() => growToTime({ ...base, readoutTimesS: [0.5, 0.5] })).toThrow(/readout times/);
    expect(() => growToTime({ ...base, readoutTimesS: [0] })).toThrow(/readout times/);
    expect(() => growToTime({ ...base, filled: new Uint8Array(3) })).toThrow(/occupancy/);
  });

  describe("v4t at 0.4 um: the top-terrace arm to 8 s with the 4 s readout (probe-known)", () => {
    const { grid, filled } = v4Start(0.4);
    const run = (endTimeS: number, readoutTimesS: readonly number[]): TimedGrowthResult =>
      growToTime({ grid, filled, arm: V4_TOP_TERRACE, conditions: V4_CONDITIONS, outer: V4_OUTER, endTimeS, readoutTimesS });
    const withReadout = run(8, [4]);
    const endedAt4 = run(4, []);
    const plain = run(8, []);

    it("takes the 4 s readout on a copy: it equals a run ended at 4 s bit for bit, and the 8 s run is unchanged", () => {
      expect(withReadout.status).toBe("reached");
      expect(withReadout.readouts).toHaveLength(1);
      const readout = withReadout.readouts[0]!;
      expect(readout.timeS).toBe(4);
      sameState(readout, endedAt4.final);
      // The 4 s run's events before its cut are the 8 s run's, bit for bit.
      const k = endedAt4.events.length - 1;
      expect(readout.eventIndex).toBe(k);
      for (let q = 0; q < k; q++) expect(sameEvent(endedAt4.events[q]!, { ...withReadout.events[q]!, reachesTarget: false })).toBe(true);
      expect(endedAt4.events[k]!.end).toBe("cut");
      expect(withReadout.events[k]!.end).toBe("completion");
      // The readout does not change the trajectory: the 8 s run with and without it agree bit for bit.
      expect(plain.events).toHaveLength(withReadout.events.length);
      plain.events.forEach((event, q) => expect(sameEvent(event, { ...withReadout.events[q]!, reachesTarget: false })).toBe(true));
      sameState(plain.final, withReadout.final);
      // The ledger closes at both states.
      expect(Math.abs(readout.ledger.imbalanceOverStart)).toBeLessThan(1e-12);
      expect(Math.abs(withReadout.ledger.imbalanceOverStart)).toBeLessThan(1e-12);
    });

    it("equals the probe's v4t at 0.4 um: L, R0, D and V at 4 s and 8 s, and every solve's time and top-terrace runs", () => {
      const probe4 = probeRun("h0.4-s1-t4-K1");
      const probe8 = probeRun("h0.4-s1-t8-K1");
      for (const [state, probe] of [
        [withReadout.readouts[0]!, probe4],
        [withReadout.final, probe8],
      ] as const) {
        const m = measures(grid, state.filled, state.fill);
        expect(m.L).toBe(probe.shape.halfLengthM);
        expect(m.R0).toBe(probe.shape.equatorRadiusM);
        expect(m.D).toBe(probe.shape.hollowDepthM);
        expect(m.V).toBe(probe.shape.volumeM3);
      }
      // Solve for solve: the probe's terrace history holds one entry per solve.
      expect(withReadout.events).toHaveLength(probe8.solves);
      expect(withReadout.events.reduce((sum, event) => sum + event.completed.length, 0)).toBe(probe8.events);
      expect(withReadout.events.reduce((sum, event) => sum + (event.solve.newton?.steps ?? 0), 0)).toBe(probe8.newtonSteps);
      expect(withReadout.events.reduce((sum, event) => sum + event.solve.iterations, 0)).toBe(probe8.iterations);
      withReadout.events.forEach((event, q) => {
        const recorded = probe8.terraceHistory[q]!;
        expect(event.timeS).toBe(recorded.t);
        expect(event.topRuns.map((r) => [r.kind, r.line, r.first, r.last])).toEqual(recorded.top);
      });
      // The hollow is open at 8 s: the crystal is stepped (V4 item 8, controls on this row).
      expect(probe8.shape.hollowDepthM).toBeGreaterThan(1e-6);
    });

    it("reclassifies after every completion: each solve's records follow the occupancy rebuilt from the completions", () => {
      const occupancy = Uint8Array.from(filled);
      const n = grid.nr * grid.nz;
      let switchedToOne = 0;
      let previousLaw: Uint8Array | null = null;
      for (const event of withReadout.events) {
        const classification = classifyTerraces(grid, occupancy);
        expect(event.topRuns.map((run) => ({ ...run }))).toEqual(classification.runs.filter((run) => run.top).map((run) => ({ ...run })));
        // The rim top: the basal-up top run in the highest row, ties to the larger r.
        const basalUp = event.topRuns.filter((run) => run.kind === 1);
        if (basalUp.length === 0) expect(event.rimTop).toBeNull();
        else {
          const line = Math.max(...basalUp.map((run) => run.line));
          const rim = basalUp.filter((run) => run.line === line).sort((a, b) => b.last - a.last)[0]!;
          expect(event.rimTop?.outerCell).toEqual([rim.last, rim.line]);
          expect(event.rimTop?.surface).toBeGreaterThan(0);
          expect(event.rimTop?.surface).toBeLessThan(0.01);
        }
        // The fills at the solve are the measures' inputs: their partial volume is the event's.
        let partial = 0;
        event.fills.cells.forEach((p, q) => {
          const f = event.fills.values[q]!;
          expect(f > 0 && f < AXI_COMPLETION_FILL).toBe(true);
          expect(occupancy[p]).toBe(0);
          partial += f * withReadout.final.operator.volume[p]!;
        });
        expect(Math.abs(partial - event.partialVolumeHalfM3)).toBeLessThanOrEqual(1e-15 * event.partialVolumeHalfM3 + 1e-40);
        // Every completion reached the completion fill. Facet-to-one law switches are counted (the
        // probe saw 34 at 0.4 um, summary.txt section 5); the absence of the reverse is an
        // observation, not a rule, and is not asserted.
        for (const [, , f] of event.completed) expect(f).toBeGreaterThanOrEqual(AXI_COMPLETION_FILL);
        if (previousLaw !== null) {
          for (let p = 0; p < n; p++) {
            if (previousLaw[p] !== 0 && classification.law[p] === 0 && classification.cellClass[p] !== 0) switchedToOne++;
          }
        }
        previousLaw = classification.law;
        for (const [i, j] of event.completed) occupancy[i + grid.nr * j] = 1;
      }
      expect(Array.from(occupancy)).toEqual(Array.from(withReadout.final.filled));
      expect(switchedToOne).toBeGreaterThan(0);
      // The final state's classification is the last solve's, and it is that occupancy's.
      expect(withReadout.final.classification.runs).toEqual(classifyTerraces(grid, withReadout.final.filled).runs);
    });

    it("solves the start body from u = 0 and from the constant arm at coefficient one (check 5)", () => {
      const check = withReadout.startCheck;
      expect(check).not.toBeNull();
      expect(withReadout.innerBalanceFloor).toBe(1e-9);
      expect(check?.constantArm.arm).toEqual({ kind: "constant", alphaHK: 1 });
      expect(check?.fromZero.converged).toBe(true);
      expect(check?.fromConstantArm?.converged).toBe(true);
      // The first event's solve is the solve from u = 0, its field kept as solved.
      expect(check?.fromZero.uptake).toBe(withReadout.events[0]!.solve.uptakeHalf);
      for (let p = 0; p < filled.length; p++) if (filled[p] === 1) expect(check?.fromZero.u[p]).toBe(0);
      const zeroed = check?.fromZero.u.filter((value, p) => filled[p] !== 1 && value === 0).length;
      expect(zeroed).toBe(0);
      // start-check5.log, 0.4 um: the two starts agree in uptake to 5.0e-12 or better.
      const difference = Math.abs((check?.fromConstantArm?.uptake as number) / (check?.fromZero.uptake as number) - 1);
      expect(difference).toBeLessThan(1e-9);
    });
  });
});

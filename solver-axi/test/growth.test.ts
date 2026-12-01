// WP4 V1-V3 protocol item 3, "Growth": after each converged solve a boundary cell's fill rises at
// U_P / (C_ICE V_P); a step ends exactly at the earliest completion; cells with f >= 1 - 1e-12
// complete together, booking (1 - f) V as a rounding credit; faces, factors and operator are
// rebuilt and the field re-solved warm. No fill passes one; holes are not filled. The first step
// is recomputed here from an independent steady solve of the start crystal, the ledger and the
// cell bookkeeping from the events, and the 8-cell row is held to the probe's value (item 7).

import { describe, expect, it, vi } from "vitest";
import { C_ICE, cSat } from "@vcc/core";
import {
  AXI_COMPLETION_FILL,
  AXI_PCG_ITERATION_LIMIT_FAILURE,
  AXI_PCG_MAX_ITERATIONS,
  fillByCentre,
  growCrystal,
  makeAxiGrid,
  solveSteady,
  type AxiArm,
  type GrowthProblem,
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

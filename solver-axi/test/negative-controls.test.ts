// WP4 V1-V3 protocol item 8, negative controls, executed (lesson B1) by module replacement as in
// WP1b: each replaces one solver function inside the running solver, and each must make its check
// fail, showing the check can (AGENTS.md Rules 6 and 9). The harness's checks keep their own copy
// of item 2 and import only types from solver-axi, so the replacements reach the solver and not
// the checks. Registered controls:
//   - planar areas (no 2 pi r): the 16-cell V1 absorber beyond 2%;
//   - F fixed at one: V1 at alphaHK 0.01, 16 cells, beyond 2% (probe +18.5%);
//   - h/2 dropped from the closure: plates at g 16, alphaHK 1, beyond 1% (0.5/15.92 = +3.14%);
//   - the Dirichlet box at 20 R_c: beyond 2% against free space, and refused for a mark;
//   - an operator omitting one crystal face of each kink cell fails check 3.
// WP4 V1b protocol (registered 2026-12-01) item 8 adds two, executed the same way:
//   - the area factor fixed at one under uniform-facet basal at 32 cells: beyond 2% against the V1b
//     static reference (probe +5.602%);
//   - a closure that reads alphaHK at the cell value sigma_P in place of s_P (kinetics.ts's
//     surfaceValue replaced), at 32 cells and both facets: inside the mark (challenger +0.719% and
//     +0.671%) but failing check 3, whose recomputed outer measure is far above 1e-11 (challenger
//     1.88e-2 and 1.55e-2).
// Both run the registered rows v1bs-32-<facet> through the harness's V1b producer and score them with
// the V1b table's row function: its V1b reference (references.ts) and its check 3, whose closure copy
// (checks.ts: core's alphaHK, its own bisection) imports only types from solver-axi, so the
// replacement reaches the solver and not the copy.

import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

const mutation = vi.hoisted(() => ({
  planarAreas: false,
  unitAreaFactor: false,
  dropHalfWidth: false,
  dropKinkFace: false,
  cellValueClosure: false,
}));

vi.mock("../src/rings.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/rings.ts")>();
  return {
    ...original,
    ringVolume: (rInner: number, rOuter: number, height: number): number =>
      mutation.planarAreas ? (rOuter - rInner) * height : original.ringVolume(rInner, rOuter, height),
    radialFaceArea: (radius: number, height: number): number =>
      mutation.planarAreas ? height : original.radialFaceArea(radius, height),
    axialFaceArea: (rInner: number, rOuter: number): number =>
      mutation.planarAreas ? rOuter - rInner : original.axialFaceArea(rInner, rOuter),
  };
});

vi.mock("../src/body.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/body.ts")>();
  return {
    ...original,
    areaFactors: (...args: Parameters<typeof original.areaFactors>): Float64Array => {
      const factors = original.areaFactors(...args);
      return mutation.unitAreaFactor ? factors.fill(1) : factors;
    },
    crystalFaceMask: (...args: Parameters<typeof original.crystalFaceMask>): number => {
      const mask = original.crystalFaceMask(...args);
      if (!mutation.dropKinkFace || !original.isKinkMask(mask)) return mask;
      // Drop the kink cell's lowest axial crystal face.
      const axial = mask & original.AXIAL_FACES;
      return mask & ~(axial & -axial);
    },
  };
});

vi.mock("../src/kinetics.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/kinetics.ts")>();
  return {
    ...original,
    crystalFaceConductance: (...args: Parameters<typeof original.crystalFaceConductance>): number => {
      const [physics, arm, area, halfWidth, factor] = args;
      return original.crystalFaceConductance(physics, arm, area, mutation.dropHalfWidth ? 0 : halfWidth, factor);
    },
    // V1b: the closure reads the coefficient at the cell value (s_P = sigma_P) instead of solving item 2.
    surfaceValue: (...args: Parameters<typeof original.surfaceValue>): number => {
      if (!mutation.cellValueClosure) return original.surfaceValue(...args);
      const sigmaP = args[1];
      return sigmaP > 0 ? sigmaP : 0;
    },
  };
});

import { kineticLength } from "@vcc/core";
import {
  harnessGrid,
  harnessOccupancy,
  harnessOperator,
  harnessPhysics,
  harnessResidual,
} from "../../verification/axisymmetric/checks.ts";
import { AXI_LABEL, AXI_ROSTER, axiCase, v1bCase } from "../../verification/axisymmetric/cases.ts";
import {
  assembleSteadyRow,
  assembleV1bSteadyRow,
  fieldArrays,
  registeredWalkSettings,
  scoreSteadyRow,
  scoreV1bSteadyRow,
  solveSteadyCase,
  solveV1bSteadyCase,
  v1bFieldArrays,
  type AxiTableRow,
  type AxiWalkRecord,
  type V1bSteadyRow,
  type V1bTableRow,
} from "../../verification/axisymmetric/table.ts";

/** Placeholder walk records: the controls read errors and checks, not the walk. */
const NO_ESTIMATE = { value: Number.NaN, standardError: Number.NaN, walkers: 0 };
const WALKS = new Map<string, AxiWalkRecord>(
  AXI_ROSTER.walks.map((walk) => [
    walk.id,
    {
      schema: "phase10-axisymmetric-walk-v1",
      label: AXI_LABEL,
      id: walk.id,
      body: walk.body,
      settings: registeredWalkSettings(),
      capacitanceCells: NO_ESTIMATE,
      staircase: { filledCellCount: 0, cylinders: [], circumscribedRadiusCells: 0, enclosureRadiusCells: 0, launchRadiiCells: [0, 0] },
      inEnclosureCells: NO_ESTIMATE,
      hitProbabilities: { inner: NO_ESTIMATE, outer: NO_ESTIMATE },
      run: { command: "placeholder", node: process.version, host: { platform: process.platform, arch: process.arch, cpuModel: "test" }, startedAt: "", finishedAt: "", wallSeconds: 0 },
    },
  ]),
);

/** Run a registered row through the producer and score it with the table's row function. */
function scoreRow(id: string): AxiTableRow {
  const registered = axiCase(id);
  const solved = solveSteadyCase(registered);
  const arrays = fieldArrays(solved);
  const count = arrays.reduce((sum, array) => sum + array.data.length, 0);
  const bytes = Buffer.alloc(8 * count);
  let offset = 0;
  for (const { data } of arrays) {
    for (const value of data) {
      bytes.writeDoubleLE(value, offset);
      offset += 8;
    }
  }
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const row = assembleSteadyRow(
    solved,
    { file: `${id}.field.f64`, bytes: bytes.length, sha256, layout: arrays.map((array) => ({ name: array.name, length: array.data.length })) },
    { command: "negative-controls.test.ts", node: process.version, host: { platform: process.platform, arch: process.arch, cpuModel: "test" }, startedAt: "", finishedAt: "", wallSeconds: 0 },
  );
  return scoreSteadyRow(
    registered,
    { row, field: { sha256, bytes: bytes.length, arrays: new Map(arrays.map((array) => [array.name, array.data])) } },
    WALKS,
    AXI_ROSTER.walks,
  );
}

function check(row: AxiTableRow, number: number): boolean {
  const found = row.checks.find((entry) => entry.check === number);
  if (found === undefined) throw new Error(`${row.id} has no check ${number}`);
  return found.passed;
}

describe("solver-axi negative controls (protocol item 8)", () => {
  it("the registered solver passes on every row the controls use", () => {
    for (const id of ["v1s-16-pa", "v1s-16-a1", "v3p-16-a1"]) {
      const row = scoreRow(id);
      expect(row.status, id).toBe("scored");
      expect(row.checksPassed, id).toBe(true);
    }
    expect(Math.abs(scoreRow("v3p-16-a1").error as number)).toBeLessThan(1e-9);
  });

  it("FAILS with planar areas: the 16-cell absorber reads beyond 2% and checks 1 to 3 fail", () => {
    mutation.planarAreas = true;
    try {
      const row = scoreRow("v1s-16-pa");
      expect(Math.abs(row.error as number)).toBeGreaterThan(0.02);
      expect(check(row, 1)).toBe(false);
      expect(check(row, 2)).toBe(false);
      expect(check(row, 3)).toBe(false);
    } finally {
      mutation.planarAreas = false;
    }
  });

  it("FAILS with F fixed at one: alphaHK 0.01 at 16 cells reads beyond 2% (probe +18.5%) and check 7 fails", () => {
    mutation.unitAreaFactor = true;
    try {
      const row = scoreRow("v1s-16-a0p01");
      expect(row.error as number).toBeGreaterThan(0.02);
      // static-sphere.mjs printed +18.506% for this row without the factor (probe-output.txt line 49).
      expect(Math.abs(100 * (row.error as number) - 18.506)).toBeLessThan(0.1);
      expect(check(row, 7)).toBe(false);
    } finally {
      mutation.unitAreaFactor = false;
    }
  });

  it("FAILS with h/2 dropped from the closure: plates at g 16, alphaHK 1 read beyond 1%; valid there only", () => {
    mutation.dropHalfWidth = true;
    try {
      const row = scoreRow("v3p-16-a1");
      expect(row.error as number).toBeGreaterThan(0.01);
      expect(row.mark?.met).toBe(false);
      // Exactly (g + X0/h) / (g - 1/2 + X0/h) - 1 in cells: +3.14% (skeptic-core.mts printed 3.1416%).
      const kineticCells = kineticLength(-15, 101325) / 0.35e-6;
      expect(Math.abs((row.error as number) - ((16 + kineticCells) / (15.5 + kineticCells) - 1))).toBeLessThan(1e-9);
      expect(Math.abs(100 * (row.error as number) - 3.1416)).toBeLessThan(1e-4);
      // The same mutation stays inside 1% at g 16 with alphaHK 0.01 and at g 160 with alphaHK 1.
      expect(Math.abs(scoreRow("v3p-16-a0p01").error as number)).toBeLessThan(0.01);
      expect(Math.abs(scoreRow("v3p-160-a1").error as number)).toBeLessThan(0.01);
    } finally {
      mutation.dropHalfWidth = false;
    }
  });

  it("FAILS check 3 when the operator omits one crystal face of each kink cell", () => {
    // The registered operator sees kink cells on this staircase and passes check 3.
    const registered = scoreRow("v1s-16-a1");
    expect(registered.kinkCells).toBeGreaterThan(0);
    expect(check(registered, 3)).toBe(true);
    mutation.dropKinkFace = true;
    try {
      const row = scoreRow("v1s-16-a1");
      // The mutated operator's own masks no longer show a kink: one face of each is gone.
      expect(row.kinkCells).toBe(0);
      expect(row.boundaryCells).toBe(registered.boundaryCells);
      expect(check(row, 3)).toBe(false);
    } finally {
      mutation.dropKinkFace = false;
    }
  });

  it("reads the Dirichlet box at 20 R_c beyond 2% against free space and refuses it a mark", () => {
    const row = scoreRow("v1c-box20");
    expect(row.pairingAdmitted).toBe(false);
    expect(row.mark).toBeNull();
    expect(row.error as number).toBeGreaterThan(0.02);
    expect(row.control?.failsAsRequired).toBe(true);
    // The same body with the registered monopole at 200 R_c is admitted and inside 2%.
    const free = scoreRow("v1s-16-pa");
    expect(free.pairingAdmitted).toBe(true);
    expect(Math.abs(free.error as number)).toBeLessThan(0.02);
  });

  it("restores the registered solver for anything that runs after the mutations", () => {
    const row = scoreRow("v1s-16-a1");
    expect(row.checksPassed).toBe(true);
    expect(Math.abs(row.error as number)).toBeLessThan(0.02);
  });
});

// ---------------------------------------------------------------------------------------------
// V1b controls (WP4 V1b protocol, registered 2026-12-01, item 8), through the harness's V1b producer,
// reference and check 3. Only probe-known rows run here; a held-out row is refused.

interface ScoredV1b {
  readonly row: V1bSteadyRow;
  readonly scored: V1bTableRow;
  /** The published field of the solve from u = 0. */
  readonly fromZero: Float64Array;
}

/** Run a registered V1b static row through the V1b producer and score it with the V1b table's row function. */
function scoreV1bRow(id: string): ScoredV1b {
  const registered = v1bCase(id);
  if (registered.heldOut) throw new Error(`${id} is held out: it does not run before the evidence run`);
  const solved = solveV1bSteadyCase(registered);
  const arrays = v1bFieldArrays(solved);
  const count = arrays.reduce((sum, array) => sum + array.data.length, 0);
  const bytes = Buffer.alloc(8 * count);
  let offset = 0;
  for (const { data } of arrays) {
    for (const value of data) {
      bytes.writeDoubleLE(value, offset);
      offset += 8;
    }
  }
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const row = assembleV1bSteadyRow(
    solved,
    { file: `${id}.field.f64`, bytes: bytes.length, sha256, layout: arrays.map((array) => ({ name: array.name, length: array.data.length })) },
    { command: "negative-controls.test.ts", node: process.version, host: { platform: process.platform, arch: process.arch, cpuModel: "test" }, startedAt: "", finishedAt: "", wallSeconds: 0 },
  );
  const scored = scoreV1bSteadyRow(registered, { row, field: { sha256, bytes: bytes.length, arrays: new Map(arrays.map((array) => [array.name, array.data])) } });
  const fromZero = arrays.find((array) => array.name === "uFromZero")?.data;
  if (fromZero === undefined) throw new Error(`${id} has no field from u = 0`);
  return { row, scored, fromZero };
}

function v1bCheck(row: V1bTableRow, number: number): { readonly passed: boolean; readonly value: number | null } {
  const found = row.checks.find((entry) => entry.check === number);
  if (found === undefined) throw new Error(`${row.id} has no check ${number}`);
  return found;
}

/** Check 3's recomputed outer measure at the field from u = 0, read with the harness's closure copy. */
function copyOuterMeasure(result: ScoredV1b): number {
  const registered = v1bCase(result.row.id);
  const grid = harnessGrid({ cellSizeM: registered.cellSizeM, ...registered.grid });
  const occupancy = harnessOccupancy(grid, result.row.filledCells);
  const copy = harnessOperator(grid, occupancy, harnessPhysics(-15, 101325), registered.arm, registered.outer, 0.01, { tempC: -15, u: result.fromZero });
  const residual = harnessResidual(copy, result.fromZero);
  return residual.scaledResidualNorm / residual.scaledRhsNorm;
}

describe("solver-axi V1b negative controls (WP4 V1b protocol item 8)", () => {
  it("the registered solver reads inside the mark at 32 cells and passes every check, check 3 recomputed by the harness", () => {
    // Probe summary.txt, static, 32 cells: -0.0423% (basal), -0.0519% (prism).
    const probe = { basal: -0.0423, prism: -0.0519 } as const;
    for (const facet of ["basal", "prism"] as const) {
      const { scored } = scoreV1bRow(`v1bs-32-${facet}`);
      expect(scored.status, facet).toBe("scored");
      expect(scored.checksPassed, `${facet}: ${JSON.stringify(scored.checks)}`).toBe(true);
      expect(scored.mark, facet).toEqual({ bound: 0.02, met: true });
      expect(Math.abs(100 * (scored.error as number) - probe[facet]), facet).toBeLessThan(0.1);
      expect(v1bCheck(scored, 3).value as number, facet).toBeLessThanOrEqual(1e-11);
    }
  });

  it("FAILS with the area factor fixed at one under uniform-facet basal at 32 cells: beyond 2% (probe +5.602%)", () => {
    mutation.unitAreaFactor = true;
    try {
      const { row, scored } = scoreV1bRow("v1bs-32-basal");
      expect(row.solves.every((solve) => solve.converged)).toBe(true);
      expect(scored.error as number).toBeGreaterThan(0.02);
      expect(Math.abs(100 * (scored.error as number) - 5.602)).toBeLessThan(0.1);
      expect(scored.mark?.met).toBe(false);
      // The copy's window rule no longer reproduces the solver's F.
      expect(v1bCheck(scored, 7).passed).toBe(false);
    } finally {
      mutation.unitAreaFactor = false;
    }
  });

  it("FAILS check 3 with a closure that reads alphaHK at the cell value, though its error is inside the mark", () => {
    // Challenger (challenge/registered-static.log): +0.719% and +0.671%; recomputed m 1.88e-2 and 1.55e-2.
    const challenger = { basal: { percent: 0.719, measure: 1.88e-2 }, prism: { percent: 0.671, measure: 1.55e-2 } } as const;
    mutation.cellValueClosure = true;
    try {
      for (const facet of ["basal", "prism"] as const) {
        const result = scoreV1bRow(`v1bs-32-${facet}`);
        const { row, scored } = result;
        // The mutated solver meets its own outer test from u = 0, and its error is inside the 2% mark...
        const zero = row.solves[0]!;
        expect(zero.converged, facet).toBe(true);
        expect(zero.relativeScaledResidual, facet).toBeLessThanOrEqual(1e-11);
        expect(Math.abs(scored.error as number), facet).toBeLessThanOrEqual(0.02);
        expect(Math.abs(100 * (scored.error as number) - challenger[facet].percent), facet).toBeLessThan(0.1);
        // ...but the harness's check 3, recomputed with its own closure, fails far above 1e-11.
        expect(v1bCheck(scored, 3).passed, facet).toBe(false);
        expect(v1bCheck(scored, 3).value as number, facet).toBeGreaterThan(1e-11);
        const measure = copyOuterMeasure(result);
        expect(measure, facet).toBeGreaterThan(1e-11);
        expect(Math.abs(measure / challenger[facet].measure - 1), facet).toBeLessThan(0.05);
        expect(scored.checksPassed, facet).toBe(false);
      }
    } finally {
      mutation.cellValueClosure = false;
    }
  });

  it("restores the registered V1b solver after the mutations", () => {
    const result = scoreV1bRow("v1bs-8-basal");
    expect(result.scored.status).toBe("scored");
    expect(result.scored.checksPassed).toBe(true);
    // Probe summary.txt, static, 8 cells basal: -0.1960%.
    expect(Math.abs(100 * (result.scored.error as number) - -0.196)).toBeLessThan(0.1);
    expect(copyOuterMeasure(result)).toBeLessThanOrEqual(1e-11);
  });
});

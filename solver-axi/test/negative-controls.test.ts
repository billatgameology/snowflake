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

import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

const mutation = vi.hoisted(() => ({
  planarAreas: false,
  unitAreaFactor: false,
  dropHalfWidth: false,
  dropKinkFace: false,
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
  };
});

import { kineticLength } from "@vcc/core";
import { AXI_LABEL, AXI_ROSTER, axiCase } from "../../verification/axisymmetric/cases.ts";
import {
  assembleSteadyRow,
  fieldArrays,
  registeredWalkSettings,
  scoreSteadyRow,
  solveSteadyCase,
  type AxiTableRow,
  type AxiWalkRecord,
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

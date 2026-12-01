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
// WP4 V4 protocol (registered 2026-12-01) item 8 adds three, by module replacement of terrace.ts on
// v4t-0p4 grown to 8 s (its crystal is stepped; on the start cylinder every run is a top terrace, so
// a control there would show nothing). newton.ts builds every top-terrace problem with terrace.ts's
// classifyTerraces and terraceAreaFactors, so the replacements reach the solver; the harness's
// classifier and closure copy (checks.ts) import nothing from solver-axi at run time:
//   - every terrace a top terrace: must fail checks 3 and 12; check 2 sees it too;
//   - a down-step read as a step (an end whose supporting layer stops, read as a step when ice lies
//     one cell lower beyond it): must fail checks 3 and 12 and terrace.test.ts's down-step shape;
//   - an area factor not reset to one on top terraces: must fail checks 3 and 7; check 2 sees it too.
// Each first runs unmutated on the same row and passes every check it is then shown to fail, and each
// reports how many boundary cells its mutation changed at the checked states (void at zero).
// WP4 V5 protocol (registered 2026-12-01) item 7 adds control (c): a module replacement of the
// harness's oracle-mass.ts (the oracle driver's geometric-mass reader, alone in its module for this)
// that leaves out the partial fill must fail O1 on the N16 driver test, which passes O1 unmutated; one
// test. O1 compares the driver's published mass with the solver's own ledgers (19 + fillLedger +
// holeFillDeficit), never with a mass recomputed by the replaced function.

import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

const mutation = vi.hoisted(() => ({
  planarAreas: false,
  unitAreaFactor: false,
  dropHalfWidth: false,
  dropKinkFace: false,
  cellValueClosure: false,
  everyTerraceTop: false,
  downStepAsStep: false,
  areaFactorNotReset: false,
  massWithoutPartialFill: false,
}));

vi.mock("../../verification/axisymmetric/oracle-mass.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../verification/axisymmetric/oracle-mass.ts")>();
  return {
    ...original,
    readGeometricMass: (...args: Parameters<typeof original.readGeometricMass>): ReturnType<typeof original.readGeometricMass> => {
      const reading = original.readGeometricMass(...args);
      // Control (c): the attached count alone, the partial fill left out.
      return mutation.massWithoutPartialFill ? { attachedCount: reading.attachedCount, partialFill: 0, geometricMass: reading.attachedCount } : reading;
    },
  };
});

vi.mock("../src/terrace.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/terrace.ts")>();
  return {
    ...original,
    classifyTerraces: (...args: Parameters<typeof original.classifyTerraces>): ReturnType<typeof original.classifyTerraces> => {
      const result = original.classifyTerraces(...args);
      const [grid, filled] = args;
      if (mutation.everyTerraceTop) {
        // Every run a top terrace, whatever its ends.
        const runs = result.runs.map((run) => ({ ...run, top: true }));
        return { ...result, runs, ...original.terraceLaws(grid, result.cellClass, runs) };
      }
      if (mutation.downStepAsStep) {
        // An outside edge read as a step when ice lies one cell lower beyond it: one cell further from
        // the run than its supporting layer (row j - 2 for basal-up, j + 2 for basal-down, column i - 2
        // for prism-out, i + 2 for prism-in).
        const { nr, nz } = grid;
        const ice = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < nr && j < nz && filled[i + nr * j] === 1;
        const lower = (run: (typeof result.runs)[number], k: number): boolean => {
          switch (run.kind) {
            case original.TERRACE_BASAL_UP:
              return ice(k, run.line - 2);
            case original.TERRACE_BASAL_DOWN:
              return ice(k, run.line + 2);
            case original.TERRACE_PRISM_OUT:
              return ice(run.line - 2, k);
            default:
              return ice(run.line + 2, k);
          }
        };
        const runs = result.runs.map((run) => {
          const firstEnd = run.firstEnd === original.TERRACE_END_EDGE && lower(run, run.first - 1) ? original.TERRACE_END_STEP : run.firstEnd;
          const lastEnd = run.lastEnd === original.TERRACE_END_EDGE && lower(run, run.last + 1) ? original.TERRACE_END_STEP : run.lastEnd;
          return { ...run, firstEnd, lastEnd, top: firstEnd !== original.TERRACE_END_STEP && lastEnd !== original.TERRACE_END_STEP };
        });
        return { ...result, runs, ...original.terraceLaws(grid, result.cellClass, runs) };
      }
      return result;
    },
    // The window F kept on top terraces.
    terraceAreaFactors: (...args: Parameters<typeof original.terraceAreaFactors>): Float64Array =>
      mutation.areaFactorNotReset ? Float64Array.from(args[1]) : original.terraceAreaFactors(...args),
  };
});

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
  checkV5O1,
  harnessGrid,
  harnessOccupancy,
  harnessOperator,
  harnessPhysics,
  harnessResidual,
  type HarnessV5Record,
} from "../../verification/axisymmetric/checks.ts";
import { AXI_LABEL, AXI_ROSTER, axiCase, v1bCase, v4Case, v5Case, type V5OracleCase } from "../../verification/axisymmetric/cases.ts";
import { runV5Oracle } from "../../verification/axisymmetric/oracle.ts";
import {
  assembleSteadyRow,
  assembleV1bSteadyRow,
  assembleV4Row,
  fieldArrays,
  registeredWalkSettings,
  scoreSteadyRow,
  scoreV1bSteadyRow,
  scoreV4Row,
  solveSteadyCase,
  solveV1bSteadyCase,
  solveV4Case,
  v1bFieldArrays,
  v4EventsFile,
  v4FieldArrays,
  type AxiTableRow,
  type AxiWalkRecord,
  type V1bSteadyRow,
  type V1bTableRow,
  type V4EventsFile,
  type V4RowRecord,
  type V4TableRow,
} from "../../verification/axisymmetric/table.ts";
import { TERRACE_BASAL_UP, TERRACE_END_STEP, TERRACE_NONE, areaFactors, classifyTerraces, type makeAxiGrid } from "../src/index.ts";
import { SHAPES, occupancyOf, runOf } from "./terrace-shapes.ts";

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

// ---------------------------------------------------------------------------------------------
// V4 controls (WP4 V4 protocol, registered 2026-12-01, item 8), on v4t-0p4 grown to 8 s through the
// harness's V4 producer and scored with the V4 table's row function (checks 2, 3, 7 and 12 with the
// harness's own classifier and closure copy). v4t-0p4 is probe-known; no held-out row runs here.

interface ScoredV4 {
  readonly row: V4RowRecord;
  readonly scored: V4TableRow;
  readonly arrays: ReadonlyMap<string, Float64Array>;
  readonly grid: ReturnType<typeof makeAxiGrid>;
}

/** v4t-0p4 through the V4 producer (solveV4Case, the field and events files, the row record) and the table's scoreV4Row. */
function scoreV4tRow(): ScoredV4 {
  const registered = v4Case("v4t-0p4");
  if (registered.heldOut) throw new Error("v4t-0p4 is held out");
  const solved = solveV4Case(registered);
  const arrays = v4FieldArrays(solved);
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
  const eventsFile = v4EventsFile(solved);
  const eventsBytes = Buffer.from(JSON.stringify(eventsFile), "utf8");
  const eventsSha256 = createHash("sha256").update(eventsBytes).digest("hex");
  const commit = "0".repeat(40);
  const row = assembleV4Row(
    solved,
    eventsFile,
    { file: "v4t-0p4.field.f64", bytes: bytes.length, sha256, layout: arrays.map((array) => ({ name: array.name, length: array.data.length })) },
    { file: "v4t-0p4.events.json", bytes: eventsBytes.length, sha256: eventsSha256 },
    {
      command: "negative-controls.test.ts",
      node: process.version,
      host: { platform: process.platform, arch: process.arch, cpuModel: "test" },
      startedAt: "",
      finishedAt: "",
      wallSeconds: solved.growthSeconds,
      peakResidentKiB: 0,
      commit,
      clean: true,
      treeAtStart: { commit, clean: true },
      treeAtEnd: { commit, clean: true },
      growthSeconds: solved.growthSeconds,
      fixedShapeSeconds: solved.fixedShapeSeconds,
    },
  );
  const recordRow = JSON.parse(JSON.stringify(row)) as V4RowRecord;
  const fieldMap = new Map(arrays.map((array) => [array.name, array.data]));
  const scored = scoreV4Row(
    registered,
    {
      source: "negative-controls.test.ts",
      rowSha256: "",
      row: recordRow,
      field: { sha256, bytes: bytes.length, arrays: fieldMap },
      events: { sha256: eventsSha256, bytes: eventsBytes.length, record: JSON.parse(eventsBytes.toString("utf8")) as V4EventsFile },
    },
    new Map(),
  );
  return { row: recordRow, scored, arrays: fieldMap, grid: solved.grid };
}

function v4Check(row: V4TableRow, number: number): { readonly passed: boolean; readonly value: number | null; readonly detail: string } {
  const found = row.checks.find((entry) => entry.check === number);
  if (found === undefined) throw new Error(`${row.id} has no check ${number}`);
  return found;
}

/** The published states' occupancies: the checked states of item 8. */
function checkedStates(result: ScoredV4): Array<{ readonly name: string; readonly filled: Uint8Array }> {
  return result.row.states.map((state) => ({ name: state.name, filled: Uint8Array.from(result.arrays.get(`${state.name}.filled`) as Float64Array) }));
}

/** Boundary cells whose class or law the active classifier mutation changes, at each checked state. */
function cellsChangedByClassifier(result: ScoredV4, flag: "everyTerraceTop" | "downStepAsStep"): number[] {
  return checkedStates(result).map(({ filled }) => {
    mutation[flag] = false;
    const registered = classifyTerraces(result.grid, filled);
    mutation[flag] = true;
    const mutated = classifyTerraces(result.grid, filled);
    let changed = 0;
    for (let p = 0; p < filled.length; p++) {
      if (registered.cellClass[p] === TERRACE_NONE) continue;
      if (registered.law[p] !== mutated.law[p] || registered.topTerrace[p] !== mutated.topTerrace[p]) changed++;
    }
    return changed;
  });
}

/** Top-terrace cells whose window F is not one, at each checked state: the cells the area-factor mutation changes. */
function cellsChangedByAreaFactor(result: ScoredV4): Array<{ readonly topTerraceCells: number; readonly windowNotOne: number; readonly largest: number }> {
  return checkedStates(result).map(({ filled }) => {
    const classification = classifyTerraces(result.grid, filled);
    const window = areaFactors(result.grid, filled, { side: false, top: false });
    let topTerraceCells = 0;
    let windowNotOne = 0;
    let largest = 1;
    for (let p = 0; p < filled.length; p++) {
      if (classification.topTerrace[p] !== 1) continue;
      topTerraceCells++;
      if ((window[p] as number) !== 1) {
        windowNotOne++;
        largest = Math.max(largest, window[p] as number);
      }
    }
    return { topTerraceCells, windowNotOne, largest };
  });
}

describe("solver-axi V4 negative controls (WP4 V4 protocol item 8)", () => {
  it("the registered solver passes every check on v4t-0p4 at 8 s, equal to the probe, its final state stepped", () => {
    const result = scoreV4tRow();
    expect(result.scored.status).toBe("scored");
    expect(result.scored.checksPassed, JSON.stringify(result.scored.checks.filter((check) => !check.passed))).toBe(true);
    for (const number of [2, 3, 7, 12]) expect(v4Check(result.scored, number).passed, `check ${number}`).toBe(true);
    // The probe's v4t at 0.4 um at 8 s (probe/runs/h0.4-s1-t8-K1.json): L, R0, D and V bit for bit.
    const final = result.scored.states.find((state) => state.name === "final")!;
    expect([final.shape.halfLengthM, final.shape.equatorRadiusM, final.shape.hollowDepthM, final.shape.volumeM3]).toEqual([
      5.9435950757330225e-6, 2.951378230607899e-6, 1.02355641290628e-6, 3.209200275806453e-16,
    ]);
    // drafter/revise-checks/top-terrace-window-f.log: on the probe's 8 s state 6 of the 18 top-terrace
    // cells have a window F other than one (largest 1.3416), and a basal-up run's end is a down-step.
    const finalCells = cellsChangedByAreaFactor(result)[1]!;
    expect([finalCells.topTerraceCells, finalCells.windowNotOne]).toEqual([18, 6]);
    expect(finalCells.largest).toBeCloseTo(1.3416, 4);
    expect(cellsChangedByClassifier(result, "downStepAsStep")[1]).toBeGreaterThan(0);
    mutation.downStepAsStep = false;
  });

  it("FAILS checks 3 and 12, and check 2 sees it, with a classifier that makes every terrace a top terrace", () => {
    mutation.everyTerraceTop = true;
    try {
      const result = scoreV4tRow();
      const changed = cellsChangedByClassifier(result, "everyTerraceTop");
      // The mutation acts at the checked states (void at zero).
      console.log(`V4 control, every terrace a top terrace: boundary cells changed at the readout and final states ${JSON.stringify(changed)}`);
      expect(changed.reduce((sum, count) => sum + count, 0), `cells changed at the readout and final states: ${changed.join(", ")}`).toBeGreaterThan(0);
      // Counted when this control was written: 2 boundary cells at 4 s, none at 8 s. The mutated run grows
      // its own crystal, not the probe's stepped one, and every run of its 8 s crystal is a top terrace
      // under the registered rule too. The control is not void (2 in all); the results page quotes 2 at
      // 4 s and 0 at 8 s.
      expect(changed).toEqual([2, 0]);
      expect(result.scored.status).toBe("scored");
      console.log(`  checks: ${result.scored.checks.map((check) => `${check.check} ${check.passed ? "passes" : "FAILS"} (${String(check.value)})`).join("; ")}`);
      expect(v4Check(result.scored, 3).passed).toBe(false);
      expect(v4Check(result.scored, 12).passed).toBe(false);
      expect(v4Check(result.scored, 2).passed).toBe(false);
      expect(result.scored.checksPassed).toBe(false);
    } finally {
      mutation.everyTerraceTop = false;
    }
  });

  it("FAILS checks 3 and 12, and the down-step shape, with a classifier that reads a down-step as a step", () => {
    // terrace.test.ts's down-step shape: the upper terrace's last end is an outside edge with ice one cell lower.
    const shape = SHAPES.find((entry) => entry.name === "down-step")!;
    const { nr, nz, filled } = occupancyOf(shape);
    expect(classifyTerraces({ nr, nz }, filled).runs.map((run) => ({ ...run }))).toEqual(shape.runs.map(runOf));
    mutation.downStepAsStep = true;
    try {
      const mutatedShape = classifyTerraces({ nr, nz }, filled);
      expect(mutatedShape.runs.map((run) => ({ ...run }))).not.toEqual(shape.runs.map(runOf));
      expect(mutatedShape.runs.find((run) => run.line === 4 && run.kind === TERRACE_BASAL_UP)).toMatchObject({ lastEnd: TERRACE_END_STEP, top: false });
      const result = scoreV4tRow();
      const changed = cellsChangedByClassifier(result, "downStepAsStep");
      console.log(`V4 control, a down-step read as a step: boundary cells changed at the readout and final states ${JSON.stringify(changed)}`);
      expect(changed.reduce((sum, count) => sum + count, 0), `cells changed at the readout and final states: ${changed.join(", ")}`).toBeGreaterThan(0);
      // Counted when this control was written: 13 boundary cells at 4 s and 5 at 8 s.
      expect(changed).toEqual([13, 5]);
      expect(result.scored.status).toBe("scored");
      console.log(`  checks: ${result.scored.checks.map((check) => `${check.check} ${check.passed ? "passes" : "FAILS"} (${String(check.value)})`).join("; ")}`);
      expect(v4Check(result.scored, 3).passed).toBe(false);
      expect(v4Check(result.scored, 12).passed).toBe(false);
      expect(result.scored.checksPassed).toBe(false);
    } finally {
      mutation.downStepAsStep = false;
    }
  });

  it("FAILS checks 3 and 7, and check 2 sees it, with an area factor not reset to one on top terraces", () => {
    mutation.areaFactorNotReset = true;
    try {
      const result = scoreV4tRow();
      const changed = cellsChangedByAreaFactor(result);
      console.log(`V4 control, F not reset on top terraces: top-terrace cells with a window F other than one at the readout and final states ${JSON.stringify(changed)}`);
      expect(changed.reduce((sum, count) => sum + count.windowNotOne, 0), `top-terrace cells with a window F other than one: ${JSON.stringify(changed)}`).toBeGreaterThan(0);
      // Counted when this control was written: 5 of 15 top-terrace cells at 4 s and 6 of 18 at 8 s (the drafter counted 5 and 6 on the probe's states).
      expect(changed.map((count) => [count.windowNotOne, count.topTerraceCells])).toEqual([[5, 15], [6, 18]]);
      expect(result.scored.status).toBe("scored");
      console.log(`  checks: ${result.scored.checks.map((check) => `${check.check} ${check.passed ? "passes" : "FAILS"} (${String(check.value)})`).join("; ")}`);
      expect(v4Check(result.scored, 3).passed).toBe(false);
      expect(v4Check(result.scored, 7).passed).toBe(false);
      expect(v4Check(result.scored, 2).passed).toBe(false);
      // The classification is the registered one: check 12 holds.
      expect(v4Check(result.scored, 12).passed).toBe(true);
      expect(result.scored.checksPassed).toBe(false);
    } finally {
      mutation.areaFactorNotReset = false;
    }
  });

  it("restores the registered V4 solver after the mutations", () => {
    const result = scoreV4tRow();
    expect(result.scored.checksPassed).toBe(true);
    // The probe's L, R0, D and V at 4 s and 8 s, bit for bit (the roster's constants).
    expect(result.scored.probe!.values.map((value) => value.equal)).toEqual(Array.from({ length: 8 }, () => true));
  });
});

describe("V5 control (c) (WP4 V5 protocol item 7)", () => {
  it("FAILS O1 on the N16 driver test with a geometric-mass reader that leaves out the partial fill, which passes O1 unmutated", () => {
    // v5o-c7's options at N16, stopping after a few production updates; the same case both times.
    const row: V5OracleCase = { ...(v5Case("v5o-c7") as V5OracleCase), id: "n16-control-c", dims: 16, thresholdsSites: [22, 30], stop: { kind: "mass", thresholdSites: 30 }, probe: null };
    const unmutated = runV5Oracle(row);
    const passing = checkV5O1(unmutated.updates as unknown as HarnessV5Record[]);
    expect(passing.passed, passing.detail).toBe(true);
    expect(unmutated.updates.slice(1).every((update) => update.partialFill > 0)).toBe(true);
    mutation.massWithoutPartialFill = true;
    try {
      const mutated = runV5Oracle(row);
      // Non-vacuous: the mutation reached the driver (the published mass is the attached count alone at every record).
      expect(mutated.updates.every((update) => update.geometricMass === update.attachedCount)).toBe(true);
      expect(mutated.updates.length).toBeGreaterThan(1);
      const failing = checkV5O1(mutated.updates as unknown as HarnessV5Record[]);
      console.log(`V5 control (c): unmutated O1 ${String(passing.value)}; mutated O1 ${String(failing.value)} (${failing.detail})`);
      expect(failing.passed).toBe(false);
      expect(failing.value!).toBeGreaterThan(1e-3);
    } finally {
      mutation.massWithoutPartialFill = false;
    }
    // Restored: the same run again passes O1 and reads the unmutated masses bit for bit.
    const restored = runV5Oracle(row);
    expect(checkV5O1(restored.updates as unknown as HarnessV5Record[]).passed).toBe(true);
    expect(restored.updates.map((update) => update.geometricMass)).toEqual(unmutated.updates.map((update) => update.geometricMass));
  });
});

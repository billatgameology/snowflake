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
// WP4 January protocol (registered 2026-12-01) item 8 adds four, by module replacement of stepped.ts.
// newton.ts's steppedProblem builds every all-top and slope problem through stepped.ts's exports, so
// the replacements reach the solver; the harness's copies of items 2 and 3 (checks.ts) import nothing
// from solver-axi at run time. Each row runs through the January producer and is scored with the
// January table's row function (scoreJanRow):
//   - all-top with the top-terrace test restored (allTopClassification replaced by terrace.ts's
//     classifyTerraces), on jat-0p2 grown to 8 s: must fail checks 3 and 12;
//   - slope with the surface points read without fills (slopeWindow handed zero fills), on jsl-0p4
//     grown to 8 s: must fail checks 3 and 12;
//   - slope with the no-barrier g, both steps capturing, (2 x_s t/a) tanh(a/(2 x_s t)) (slopeG
//     replaced), on jsl-0p4 grown to 8 s: must fail checks 3 and 12;
//   - slope with a walk that does not stop at convex edges (slopeWindow without its convex-edge stop),
//     on jsl-0p4 grown to 8 s: must fail checks 3 and 12.
// Each first runs unmutated on its row, equals the probe's committed record bit for bit and passes
// every check, checks 3 and 12 among them, and each reports the boundary cells whose law, F or g its
// mutation changed at the 4 s and 8 s states (void at zero). As for V4, the table lists them as run by
// the suite (JAN_SUITE_CONTROLS), and the exact suite run is their receipt. Numerics and development
// evidence only: no physical or validation claim.
// The WP4 follow-up protocol on corner cells (registered 2026-12-05) item 8 adds two, by the same module
// replacement of stepped.ts: newton.ts's steppedProblem builds every corner-basal problem through
// stepped.ts's cornerBasalClassification, so the replacements reach the solver, and the harness's copy of
// corner-basal (checks.ts) imports nothing from solver-axi at run time. Each row runs through the
// follow-up's producer and is scored with its table's row function (scoreCornerRow):
//   - corner-basal with kink and concave cells restored to coefficient one (cornerBasalClassification
//     returning its result with TERRACE_LAW_ONE on those cells, which is all-top's), on fcb-0p2 grown to
//     8 s: must fail checks 3 and 12; the mutated run is all-top and grows jat-0p2's crystal;
//   - corner-basal with F = 1 on kink and concave cells (their top flags set, so terraceAreaFactors gives
//     them F = 1; laws unchanged), on fcb-0p2 grown to 8 s: must fail checks 7 and 3.
// Each first runs unmutated on fcb-0p2, equals the probe's committed record bit for bit and passes every
// check, and each reports the boundary cells whose law or F its mutation changed at the 4 s and 8 s states
// (void at zero). The table lists them as run by the suite (CORNER_SUITE_CONTROLS).

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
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
  // January item 8, in stepped.ts.
  allTopTopTerraceTest: false,
  slopeWithoutFills: false,
  slopeNoBarrier: false,
  slopeWalkPastConvexEdges: false,
  // The follow-up's item 8, in stepped.ts.
  cornerAtOne: false,
  cornerUnitF: false,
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

vi.mock("../src/stepped.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../src/stepped.ts")>();
  const terrace = await import("../src/terrace.ts");
  const kinetics = await import("../src/kinetics.ts");
  // January control 4: stepped.ts's window walk with its convex-edge stop removed and nothing else
  // changed. Where the supporting layer's cell is empty, the walk goes on as where it is filled: the
  // next point is the first empty cell reached by climbing from the current point's level.
  const walkPastConvexEdges = (...args: Parameters<typeof original.slopeWindow>): ReturnType<typeof original.slopeWindow> => {
    // The registered walk's refusals of its arguments (a cell that is not an empty facing cell, and the like).
    original.slopeWindow(...args);
    const [grid, filled, fill, p, cellClass, windowCells] = args;
    const { nr, nz, re, ze } = grid;
    const h = grid.cellSizeM;
    const i0 = p % nr;
    const j0 = (p - i0) / nr;
    const ice = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < nr && j < nz && filled[i + nr * j] === 1;
    const f = (i: number, j: number): number => fill[i + nr * j] as number;
    const x: number[] = [];
    const y: number[] = [];
    if (cellClass === terrace.TERRACE_BASAL_UP || cellClass === terrace.TERRACE_BASAL_DOWN) {
      const up = cellClass === terrace.TERRACE_BASAL_UP;
      const along = (i: number): number => 0.5 * ((re[i] as number) + (re[i + 1] as number));
      const height = (i: number, j: number): number => (up ? (ze[j] as number) + h * f(i, j) : (ze[j + 1] as number) - h * f(i, j));
      x.push(along(i0));
      y.push(height(i0, j0));
      for (const d of [-1, 1]) {
        let ic = i0;
        let jc = j0;
        for (let k = 1; k <= windowCells; k++) {
          const next = ic + d;
          if (next < 0 || next >= nr) break;
          // Mutated: the supporting layer's cell (row jc - 1 or jc + 1 of the next column) is not read.
          let level = jc;
          if (up) {
            while (level < nz && ice(next, level)) level++;
            if (level >= nz) break;
          } else {
            while (level >= 0 && ice(next, level)) level--;
            if (level < 0) break;
          }
          x.push(along(next));
          y.push(height(next, level));
          ic = next;
          jc = level;
        }
      }
    } else {
      const out = cellClass === terrace.TERRACE_PRISM_OUT;
      const along = (j: number): number => 0.5 * ((ze[j] as number) + (ze[j + 1] as number));
      const radius = (i: number, j: number): number => (out ? (re[i] as number) + h * f(i, j) : (re[i + 1] as number) - h * f(i, j));
      x.push(along(j0));
      y.push(radius(i0, j0));
      for (const d of [-1, 1]) {
        let ic = i0;
        let jc = j0;
        for (let k = 1; k <= windowCells; k++) {
          const next = jc + d;
          if (next < 0 || next >= nz) break;
          // Mutated: the supporting layer's cell (column ic - 1 or ic + 1 of the next row) is not read.
          let level = ic;
          if (out) {
            while (level < nr && ice(level, next)) level++;
            if (level >= nr) break;
          } else {
            while (level >= 0 && ice(level, next)) level--;
            if (level < 0) break;
          }
          x.push(along(next));
          y.push(radius(level, next));
          ic = level;
          jc = next;
        }
      }
    }
    return { x, y };
  };
  return {
    ...original,
    // January control 1: all-top with the top-terrace test restored, V4's classification itself.
    allTopClassification: (...args: Parameters<typeof original.allTopClassification>): ReturnType<typeof original.allTopClassification> =>
      mutation.allTopTopTerraceTest ? terrace.classifyTerraces(...args) : original.allTopClassification(...args),
    slopeWindow: (...args: Parameters<typeof original.slopeWindow>): ReturnType<typeof original.slopeWindow> => {
      const [grid, filled, fill, p, cellClass, windowCells] = args;
      // January control 2: every surface point read without its fill.
      if (mutation.slopeWithoutFills) return original.slopeWindow(grid, filled, new Float64Array(fill.length), p, cellClass, windowCells);
      // January control 4: a walk that does not stop at convex edges.
      if (mutation.slopeWalkPastConvexEdges) return walkPastConvexEdges(...args);
      return original.slopeWindow(...args);
    },
    cornerBasalClassification: (...args: Parameters<typeof original.cornerBasalClassification>): ReturnType<typeof original.cornerBasalClassification> => {
      const registered = original.cornerBasalClassification(...args);
      const corner = (p: number): boolean => registered.cellClass[p] === terrace.TERRACE_KINK || registered.cellClass[p] === terrace.TERRACE_CONCAVE;
      if (mutation.cornerAtOne) {
        // The follow-up's control 1: kink and concave cells restored to coefficient one; runs, top flags and classes kept.
        const law = Uint8Array.from(registered.law);
        for (let p = 0; p < law.length; p++) if (corner(p)) law[p] = terrace.TERRACE_LAW_ONE;
        return { ...registered, law };
      }
      if (mutation.cornerUnitF) {
        // The follow-up's control 2: F = 1 on kink and concave cells, their top flags set so that terraceAreaFactors
        // resets their F to one; laws, runs and classes kept.
        const topTerrace = Uint8Array.from(registered.topTerrace);
        for (let p = 0; p < topTerrace.length; p++) if (corner(p)) topTerrace[p] = 1;
        return { ...registered, topTerrace };
      }
      return registered;
    },
    slopeG: (...args: Parameters<typeof original.slopeG>): number => {
      // The registered g, with its refusal of a non-finite tilt.
      const registered = original.slopeG(...args);
      if (!mutation.slopeNoBarrier) return registered;
      // January control 3: the no-barrier g, both steps capturing, (2 x_s t/a) tanh(a/(2 x_s t)); zero at t = 0.
      const [t, stepHeightM] = args;
      if (!(t > 0)) return registered;
      const u = (2 * kinetics.AXI_SLOPE_SURFACE_DIFFUSION_LENGTH_M * t) / stepHeightM;
      return u * Math.tanh(1 / u);
    },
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
// WP4 January (registered 2026-12-01): its producer and row scorer, and the harness's copies for the per-solve report.
import { harnessClassifyTerraces, harnessSlopeCells, harnessSlopeWindowCells } from "../../verification/axisymmetric/checks.ts";
import { janCase, type JanCase } from "../../verification/axisymmetric/cases.ts";
import {
  assembleJanRow,
  janEventsFile,
  janFieldArrays,
  janGridSpec,
  janTrajectory,
  scoreJanRow,
  solveJanCase,
  type JanEventsFile,
  type JanRowInput,
  type JanRowRecord,
  type JanTableRow,
  type SolvedJanCase,
} from "../../verification/axisymmetric/table.ts";
import { isSteppedArm, steppedProblem } from "../src/index.ts";
// The WP4 follow-up protocol on corner cells (registered 2026-12-05): its producer and row scorer.
import { cornerCase, type CornerCase } from "../../verification/axisymmetric/cases.ts";
import {
  assembleCornerRow,
  cornerEventsFile,
  cornerFieldArrays,
  scoreCornerRow,
  solveCornerCase,
  type CornerEventsFile,
  type CornerRowInput,
  type CornerRowRecord,
  type CornerTableRow,
  type SolvedCornerCase,
} from "../../verification/axisymmetric/table.ts";
import { TERRACE_CONCAVE, TERRACE_KINK, TERRACE_LAW_BASAL } from "../src/index.ts";

/** Counted when the follow-up's second control was written: the corner cells whose F its mutation changes at 4 s and 8 s. */
const CORNER_CONTROL_2_CELLS: readonly number[] = [5, 7];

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

// ---------------------------------------------------------------------------------------------
// January controls (WP4 January protocol, registered 2026-12-01, item 8). Each row runs through the
// January producer (solveJanCase, the field and events files and the row record, as `main.ts rows
// --set jan` writes them, through JSON and bytes) and is scored with the January table's scoreJanRow,
// whose checks 3 and 12 use the harness's copies of items 2 and 3. jat-0p2 and jsl-0p4 are
// probe-known; no held-out row runs here.

const REPO_ROOT = fileURLToPath(new URL("../..", import.meta.url));

/** The probe's top-terrace run on jat-0p2's grid; item 8: "The mutated run grows v4t's crystal" (tt-0p2). */
const JAN_PROBE_TOP_TERRACE_0P2 = "evidence/phase10-axisymmetric-jan/probe/runs/tt-0p2.json";

interface ScoredJan {
  readonly registered: JanCase;
  readonly solved: SolvedJanCase;
  readonly input: JanRowInput;
  readonly scored: JanTableRow;
}

/**
 * A January row through the producer path of `main.ts rows --set jan` and the table's scoreJanRow,
 * read against its committed probe record, or against `probeFile` read in that record's place.
 */
function scoreJanControlRow(id: string, probeFile?: string): ScoredJan {
  const registered = janCase(id);
  const probeRecord = registered.probe;
  if (registered.heldOut || probeRecord === null) throw new Error(`${id} is held out or has no probe record: it does not run here`);
  const solved = solveJanCase(registered);
  const arrays = janFieldArrays(solved);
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
  const eventsFile = janEventsFile(solved);
  const eventsBytes = Buffer.from(JSON.stringify(eventsFile), "utf8");
  const eventsSha256 = createHash("sha256").update(eventsBytes).digest("hex");
  const commit = "0".repeat(40);
  const row = assembleJanRow(
    solved,
    eventsFile,
    { file: `${id}.field.f64`, bytes: bytes.length, sha256, layout: arrays.map((array) => ({ name: array.name, length: array.data.length })) },
    { file: `${id}.events.json`, bytes: eventsBytes.length, sha256: eventsSha256 },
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
    },
  );
  const rowBytes = JSON.stringify(row);
  const input: JanRowInput = {
    source: "negative-controls.test.ts",
    rowSha256: createHash("sha256").update(rowBytes).digest("hex"),
    row: JSON.parse(rowBytes) as JanRowRecord,
    field: { sha256, bytes: bytes.length, arrays: new Map(arrays.map((array) => [array.name, array.data])) },
    events: { sha256: eventsSha256, bytes: eventsBytes.length, record: JSON.parse(eventsBytes.toString("utf8")) as JanEventsFile },
  };
  const probe = JSON.parse(readFileSync(`${REPO_ROOT}${probeFile ?? probeRecord.file}`, "utf8")) as unknown;
  return { registered, solved, input, scored: scoreJanRow(registered, input, new Map([[probeRecord.file, probe]])) };
}

function janCheck(row: JanTableRow, number: number): { readonly passed: boolean; readonly value: number | null; readonly detail: string } {
  const found = row.checks.find((entry) => entry.check === number);
  if (found === undefined) throw new Error(`${row.id} has no check ${number}`);
  return found;
}

function janCheckLine(row: JanTableRow): string {
  return row.checks.map((check) => `${check.check} ${check.passed ? "passes" : "FAILS"} (${String(check.value)})`).join("; ");
}

type SteppedFlag = "allTopTopTerraceTest" | "slopeWithoutFills" | "slopeNoBarrier" | "slopeWalkPastConvexEdges";

/** One published state's count for a stepped.ts mutation. */
interface SteppedChange {
  readonly timeS: number;
  /** Boundary cells whose law, F or g the mutation changes: the control's count (void at zero). */
  readonly cells: number;
  /** slope: facing cells whose window the mutation gives another number of points (its membership); zero under all-top. */
  readonly windows: number;
}

/**
 * What the stepped.ts mutation `flag` changes at each published state of a January row (4 s, then 8 s):
 * the solver's own problem (newton.ts's steppedProblem) at the state's occupancy and the fills recorded
 * at the state's solve, built with the mutation off and on. The one built with it on must be the one
 * the mutated solver published at that state (its laws, F and, under slope, g, bit for bit), so the
 * count is the run's own.
 */
function cellsChangedBySteppedMutation(result: ScoredJan, flag: SteppedFlag): SteppedChange[] {
  const grown = result.solved.result;
  if (grown === null) throw new Error(`${result.registered.id}: the growth threw (${String(result.solved.error)})`);
  const arm = grown.arm;
  if (!isSteppedArm(arm)) throw new Error(`${result.registered.id}: the ${arm.kind} arm is not a January arm`);
  const was = mutation[flag];
  try {
    return [...grown.readouts, grown.final].map((state) => {
      const event = grown.events[state.eventIndex];
      const published = state.stepped;
      if (event === undefined || published === undefined) throw new Error(`${result.registered.id}: the state at ${String(state.timeS)} s has no solve record or no laws`);
      const fill = new Float64Array(state.fill.length);
      event.fills.cells.forEach((p, k) => {
        fill[p] = event.fills.values[k] as number;
      });
      const build = (on: boolean): ReturnType<typeof steppedProblem> => {
        mutation[flag] = on;
        return steppedProblem(result.solved.grid, state.filled, fill, grown.physics, grown.outer, grown.conditions.sigmaInfinity, arm, grown.conditions.tempC);
      };
      const registered = build(false);
      const mutated = build(true);
      const at = `${flag} at ${String(state.timeS)} s`;
      expect(Array.from(mutated.law), `${at}: the published laws`).toEqual(Array.from(published.law));
      expect(Array.from(mutated.geometry.base.areaFactor), `${at}: the published F`).toEqual(Array.from(state.operator.areaFactor));
      expect(mutated.slope === null ? null : Array.from(mutated.slope.g), `${at}: the published g`).toEqual(published.g === null ? null : Array.from(published.g));
      const gOf = (problem: ReturnType<typeof steppedProblem>, p: number): number => (problem.slope === null ? 0 : (problem.slope.g[p] as number));
      const pointsOf = (problem: ReturnType<typeof steppedProblem>, p: number): number => (problem.slope === null ? 0 : (problem.slope.windowPoints[p] as number));
      let cells = 0;
      let windows = 0;
      for (const p of registered.geometry.boundaryCells) {
        const lawChanged = registered.law[p] !== mutated.law[p];
        const factorChanged = !Object.is(registered.geometry.base.areaFactor[p], mutated.geometry.base.areaFactor[p]);
        if (lawChanged || factorChanged || !Object.is(gOf(registered, p), gOf(mutated, p))) cells++;
        if (pointsOf(registered, p) !== pointsOf(mutated, p)) windows++;
      }
      return { timeS: state.timeS, cells, windows };
    });
  } finally {
    mutation[flag] = was;
  }
}

/**
 * slope: at each solve, the facing cells whose recorded fill, t or g differs from the harness's copy
 * (checks.ts) at the occupancy rebuilt from the recorded completions and the recorded fills; check 12's
 * slope comparison, counted solve by solve for the report.
 */
function slopeDisagreementsBySolve(result: ScoredJan): number[] {
  const { registered, input } = result;
  const arm = registered.arm;
  if (arm.kind !== "slope") throw new Error(`${registered.id} is not a slope row`);
  const grid = harnessGrid(janGridSpec(registered));
  const windowCells = harnessSlopeWindowCells(grid.cellSizeM, arm.tiltWindowM);
  const occupancy = harnessOccupancy(grid, input.row.startFilledCells);
  const fill = new Float64Array(grid.nr * grid.nz);
  return (input.events?.record.events ?? []).map((event) => {
    event.fills.cells.forEach((p, k) => {
      fill[p] = event.fills.values[k] as number;
    });
    const copy = harnessSlopeCells(grid, occupancy, fill, harnessClassifyTerraces(grid.nr, grid.nz, occupancy), windowCells);
    const recorded = event.slope;
    let differ = 0;
    if (recorded === undefined || recorded.cells.length !== copy.cells.length) {
      differ = Math.max(1, copy.cells.length);
    } else {
      copy.cells.forEach((p, k) => {
        const same = recorded.cells[k] === p && Object.is(recorded.fills[k], fill[p]) && Object.is(recorded.tilts[k], copy.tilt[k]) && Object.is(recorded.g[k], copy.g[k]);
        if (!same) differ++;
      });
    }
    for (const p of event.fills.cells) fill[p] = 0;
    for (const [i, j] of event.completed) occupancy[i + grid.nr * j] = 1;
    return differ;
  });
}

describe("solver-axi January negative controls (WP4 January protocol item 8)", () => {
  it("the registered solver passes every check, 3 and 12 among them, on jat-0p2 and jsl-0p4 grown to 8 s, equal to the probe bit for bit", () => {
    for (const id of ["jat-0p2", "jsl-0p4"]) {
      const { scored } = scoreJanControlRow(id);
      expect(scored.status, id).toBe("scored");
      expect(scored.checksPassed, `${id}: ${JSON.stringify(scored.checks.filter((check) => !check.passed))}`).toBe(true);
      for (const number of [3, 12]) expect(janCheck(scored, number).passed, `${id} check ${number}`).toBe(true);
      // Item 7: L, R0, D, H0 and V at 4 s and 8 s, the solve count and every event time equal the probe's record bit for bit.
      const probe = scored.probe!;
      expect([probe.allEqual, probe.diagnose, probe.largestRelative, probe.events.timesDiffer], id).toEqual([true, false, 0, 0]);
      console.log(`January controls, ${id} unmutated: ${String(scored.solves?.count)} solves, equal to ${probe.file} bit for bit; checks: ${janCheckLine(scored)}`);
    }
  });

  it("FAILS checks 3 and 12 with all-top's top-terrace test restored, on jat-0p2 grown to 8 s", () => {
    mutation.allTopTopTerraceTest = true;
    try {
      // Read against the probe's top-terrace run on the same grid (tt-0p2), the crystal item 8 says the mutated run grows.
      const result = scoreJanControlRow("jat-0p2", JAN_PROBE_TOP_TERRACE_0P2);
      const changed = cellsChangedBySteppedMutation(result, "allTopTopTerraceTest");
      const cells = changed.map((entry) => entry.cells);
      console.log(`January control 1, all-top with the top-terrace test restored, jat-0p2: boundary cells changed at 4 s and 8 s ${JSON.stringify(cells)}`);
      // The mutation acts at the checked states (void at zero).
      expect(cells.reduce((sum, count) => sum + count, 0), `cells changed at 4 s and 8 s: ${cells.join(", ")}`).toBeGreaterThan(0);
      // Item 8: "The mutated run grows v4t's crystal, with 6 and 15 stepped cells at 4 s and 8 s (tt-0p2, line
      // 459)"; each stepped cell changes law (and F where its window F is not one), and no other cell does.
      expect(cells).toEqual([6, 15]);
      // The mutated run is the probe's tt-0p2: L, R0, D, H0 and V at 4 s and 8 s, the solve count and every event time, bit for bit.
      const probe = result.scored.probe!;
      expect([probe.allEqual, probe.largestRelative, probe.solves.solver, probe.events.timesDiffer]).toEqual([true, 0, 202, 0]);
      expect(result.scored.status).toBe("scored");
      const runs = janTrajectory(harnessGrid(janGridSpec(result.registered)), result.input.row.arm, result.input.row.startFilledCells, result.input.events!.record.events, []).runs;
      console.log(`  check 12's all-top runs (the copy's, every run a top terrace, against the solver's record) disagree at ${runs.disagreeing} of ${runs.compared} solves`);
      console.log(`  checks: ${janCheckLine(result.scored)}`);
      console.log(`  check 3: ${janCheck(result.scored, 3).detail}`);
      console.log(`  check 12: ${janCheck(result.scored, 12).detail}`);
      expect(runs.disagreeing).toBeGreaterThan(0);
      expect(janCheck(result.scored, 3).passed).toBe(false);
      expect(janCheck(result.scored, 12).passed).toBe(false);
      expect(result.scored.checksPassed).toBe(false);
    } finally {
      mutation.allTopTopTerraceTest = false;
    }
  });

  // Counted when these controls were written, cells (law, F or g) and windows of another membership at 4 s
  // and 8 s; the challenge's proxies (evidence/phase10-axisymmetric-jan/challenge/numerics/controls.log)
  // changed 17 and 18, 17 and 15, and 3 and 4 cells. Only the walk changes a window's membership.
  const slopeControls: ReadonlyArray<{
    readonly flag: Exclude<SteppedFlag, "allTopTopTerraceTest">;
    readonly name: string;
    readonly cells: readonly [number, number];
    readonly windows: readonly [number, number];
  }> = [
    { flag: "slopeWithoutFills", name: "control 2, slope with the surface points read without fills", cells: [17, 18], windows: [0, 0] },
    { flag: "slopeNoBarrier", name: "control 3, slope with the no-barrier g", cells: [17, 15], windows: [0, 0] },
    { flag: "slopeWalkPastConvexEdges", name: "control 4, slope with a walk that does not stop at convex edges", cells: [3, 4], windows: [3, 4] },
  ];
  for (const control of slopeControls) {
    it(`FAILS checks 3 and 12 with ${control.name}, on jsl-0p4 grown to 8 s`, () => {
      mutation[control.flag] = true;
      try {
        const result = scoreJanControlRow("jsl-0p4");
        const changed = cellsChangedBySteppedMutation(result, control.flag);
        const cells = changed.map((entry) => entry.cells);
        console.log(
          `January ${control.name}, jsl-0p4: boundary cells changed at 4 s and 8 s ${JSON.stringify(cells)}; ` +
            `windows of another membership ${JSON.stringify(changed.map((entry) => entry.windows))}`,
        );
        // The mutation acts at the checked states (void at zero).
        expect(cells.reduce((sum, count) => sum + count, 0), `cells changed at 4 s and 8 s: ${cells.join(", ")}`).toBeGreaterThan(0);
        expect(cells).toEqual(control.cells);
        expect(changed.map((entry) => entry.windows)).toEqual(control.windows);
        expect(result.scored.status).toBe("scored");
        const bySolve = slopeDisagreementsBySolve(result);
        const check12 = janCheck(result.scored, 12);
        // The per-solve count is check 12's own: every published state's classes and laws agree, so its value is the slope cells'.
        expect(bySolve.reduce((sum, count) => sum + count, 0)).toBe(check12.value);
        console.log(
          `  ${String(result.scored.solves?.count)} solves; check 12 disagrees at ${bySolve.filter((count) => count > 0).length} of ${bySolve.length} solves, ` +
            `${String(check12.value)} cell-solves; 8 s L ${String(result.scored.states[1]?.shape.halfLengthM)} m, D ${String(result.scored.states[1]?.shape.hollowDepthM)} m`,
        );
        console.log(`  checks: ${janCheckLine(result.scored)}`);
        console.log(`  check 3: ${janCheck(result.scored, 3).detail}`);
        console.log(`  check 12: ${check12.detail}`);
        expect(janCheck(result.scored, 3).passed).toBe(false);
        expect(check12.passed).toBe(false);
        expect(result.scored.checksPassed).toBe(false);
      } finally {
        mutation[control.flag] = false;
      }
    });
  }

  it("restores the registered January solver after the mutations", () => {
    for (const id of ["jat-0p4", "jsl-0p4"]) {
      const { scored } = scoreJanControlRow(id);
      expect(scored.checksPassed, id).toBe(true);
      expect(scored.probe!.allEqual, id).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------------------------
// The follow-up's controls (WP4 follow-up protocol on corner cells, registered 2026-12-05, item 8). Each
// row runs through the follow-up's producer (solveCornerCase, the field and events files and the row
// record, as `main.ts rows --set corner` writes them, through JSON and bytes) and is scored with the
// follow-up table's scoreCornerRow, whose checks use the harness's copy of corner-basal. fcb-0p2 is
// probe-known; no held-out row runs here.

/** The committed January row record of jat-0p2: control 1's mutated run is all-top and grows that crystal (item 8). */
const JAN_COMMITTED_JAT_0P2 = "evidence/phase10-axisymmetric-jan/rows/jat-0p2.row.json";

interface ScoredCorner {
  readonly registered: CornerCase;
  readonly solved: SolvedCornerCase;
  readonly input: CornerRowInput;
  readonly scored: CornerTableRow;
}

/** An fcb row through the producer path of `main.ts rows --set corner` and the table's scoreCornerRow, read against its committed probe record. */
function scoreCornerControlRow(id: string): ScoredCorner {
  const registered = cornerCase(id);
  const probeRecord = registered.probe;
  if (registered.heldOut || probeRecord === null) throw new Error(`${id} is held out or has no probe record: it does not run here`);
  const solved = solveCornerCase(registered);
  const arrays = cornerFieldArrays(solved);
  const bytes = Buffer.alloc(8 * arrays.reduce((sum, array) => sum + array.data.length, 0));
  let offset = 0;
  for (const { data } of arrays) {
    for (const value of data) {
      bytes.writeDoubleLE(value, offset);
      offset += 8;
    }
  }
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const eventsFile = cornerEventsFile(solved);
  const eventsBytes = Buffer.from(JSON.stringify(eventsFile), "utf8");
  const eventsSha256 = createHash("sha256").update(eventsBytes).digest("hex");
  const commit = "0".repeat(40);
  const row = assembleCornerRow(
    solved,
    eventsFile,
    { file: `${id}.field.f64`, bytes: bytes.length, sha256, layout: arrays.map((array) => ({ name: array.name, length: array.data.length })) },
    { file: `${id}.events.json`, bytes: eventsBytes.length, sha256: eventsSha256 },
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
    },
  );
  const rowBytes = JSON.stringify(row);
  const input: CornerRowInput = {
    source: "negative-controls.test.ts",
    rowSha256: createHash("sha256").update(rowBytes).digest("hex"),
    row: JSON.parse(rowBytes) as CornerRowRecord,
    field: { sha256, bytes: bytes.length, arrays: new Map(arrays.map((array) => [array.name, array.data])) },
    events: { sha256: eventsSha256, bytes: eventsBytes.length, record: JSON.parse(eventsBytes.toString("utf8")) as CornerEventsFile },
  };
  const probe = JSON.parse(readFileSync(`${REPO_ROOT}${probeRecord.file}`, "utf8")) as unknown;
  return { registered, solved, input, scored: scoreCornerRow(registered, input, new Map([[probeRecord.file, probe]])) };
}

function cornerCheck(row: CornerTableRow, number: number): { readonly passed: boolean; readonly value: number | null; readonly detail: string } {
  const found = row.checks.find((entry) => entry.check === number);
  if (found === undefined) throw new Error(`${row.id} has no check ${number}`);
  return found;
}

function cornerCheckLine(row: CornerTableRow): string {
  return row.checks.map((check) => `${check.check} ${check.passed ? "passes" : "FAILS"} (${String(check.value)})`).join("; ");
}

type CornerFlag = "cornerAtOne" | "cornerUnitF";

/**
 * What the stepped.ts mutation `flag` changes at each published state of an fcb row (4 s, then 8 s): the
 * solver's own problem (newton.ts's steppedProblem) at the state's occupancy and the fills recorded at
 * the state's solve, built with the mutation off and on. The one built with it on must be the one the
 * mutated solver published at that state (its laws and F, bit for bit), so the count is the run's own:
 * boundary cells whose law or F the mutation changes (void at zero).
 */
function cellsChangedByCornerMutation(result: ScoredCorner, flag: CornerFlag): number[] {
  const grown = result.solved.result;
  if (grown === null) throw new Error(`${result.registered.id}: the growth threw (${String(result.solved.error)})`);
  const arm = grown.arm;
  if (arm.kind !== "corner-basal") throw new Error(`${result.registered.id}: the ${arm.kind} arm is not corner-basal`);
  const was = mutation[flag];
  try {
    return [...grown.readouts, grown.final].map((state) => {
      const event = grown.events[state.eventIndex];
      const published = state.stepped;
      if (event === undefined || published === undefined) throw new Error(`${result.registered.id}: the state at ${String(state.timeS)} s has no solve record or no laws`);
      const fill = new Float64Array(state.fill.length);
      event.fills.cells.forEach((p, k) => {
        fill[p] = event.fills.values[k] as number;
      });
      const build = (on: boolean): ReturnType<typeof steppedProblem> => {
        mutation[flag] = on;
        return steppedProblem(result.solved.grid, state.filled, fill, grown.physics, grown.outer, grown.conditions.sigmaInfinity, arm, grown.conditions.tempC);
      };
      const registered = build(false);
      const mutated = build(true);
      const at = `${flag} at ${String(state.timeS)} s`;
      expect(Array.from(mutated.law), `${at}: the published laws`).toEqual(Array.from(published.law));
      expect(Array.from(mutated.geometry.base.areaFactor), `${at}: the published F`).toEqual(Array.from(state.operator.areaFactor));
      let cells = 0;
      for (const p of registered.geometry.boundaryCells) {
        if (registered.law[p] !== mutated.law[p] || !Object.is(registered.geometry.base.areaFactor[p], mutated.geometry.base.areaFactor[p])) cells++;
      }
      return cells;
    });
  } finally {
    mutation[flag] = was;
  }
}

describe("solver-axi corner-cell negative controls (WP4 follow-up protocol item 8)", () => {
  it("the registered solver passes every check, 3, 7 and 12 among them, on fcb-0p2 grown to 8 s, equal to the probe bit for bit", () => {
    const { scored } = scoreCornerControlRow("fcb-0p2");
    expect(scored.status).toBe("scored");
    expect(scored.checksPassed, JSON.stringify(scored.checks.filter((check) => !check.passed))).toBe(true);
    for (const number of [3, 7, 12]) expect(cornerCheck(scored, number).passed, `check ${number}`).toBe(true);
    // Item 7: L, R0, D, H0 and V at 4 s and 8 s, the counts, the largest outer measure and balance, and the field file equal the probe's record bit for bit.
    const probe = scored.probe!;
    expect([probe.allEqual, probe.diagnose, probe.largestRelative, probe.field.equal, probe.field.solver!.sha256.slice(0, 8), probe.field.solver!.bytes]).toEqual([true, false, 0, true, "a1ded494", 3207920]);
    console.log(`corner-cell controls, fcb-0p2 unmutated: ${String(scored.solves?.count)} solves, equal to ${probe.file} bit for bit; checks: ${cornerCheckLine(scored)}`);
  });

  it("FAILS checks 3 and 12 with corner-basal's kink and concave cells restored to coefficient one, on fcb-0p2 grown to 8 s: the mutated run is all-top", () => {
    mutation.cornerAtOne = true;
    try {
      const result = scoreCornerControlRow("fcb-0p2");
      const cells = cellsChangedByCornerMutation(result, "cornerAtOne");
      console.log(`corner-cell control 1, kink and concave cells restored to coefficient one, fcb-0p2: boundary cells changed at 4 s and 8 s ${JSON.stringify(cells)}`);
      // The mutation acts at the checked states (void at zero).
      expect(cells.reduce((sum, count) => sum + count, 0), `cells changed at 4 s and 8 s: ${cells.join(", ")}`).toBeGreaterThan(0);
      // Item 8: the mutated run grows jat-0p2's crystal, whose 6 and 9 kink cells at 4 s and 8 s each carry a law the copy sets to basal (D:73).
      expect(cells).toEqual([6, 9]);
      // It is all-top bit for bit: the field file is the committed jat-0p2's (both states, their classes and laws, and both start fields).
      const committed = JSON.parse(readFileSync(`${REPO_ROOT}${JAN_COMMITTED_JAT_0P2}`, "utf8")) as { field: { sha256: string; bytes: number } };
      expect([result.input.field!.sha256, result.input.field!.bytes]).toEqual([committed.field.sha256, committed.field.bytes]);
      expect(result.scored.status).toBe("scored");
      console.log(`  checks: ${cornerCheckLine(result.scored)}`);
      console.log(`  check 3: ${cornerCheck(result.scored, 3).detail}`);
      console.log(`  check 12: ${cornerCheck(result.scored, 12).detail}`);
      expect(cornerCheck(result.scored, 3).passed).toBe(false);
      expect(cornerCheck(result.scored, 12).passed).toBe(false);
      // Check 12's law disagreements at the two states are the changed cells.
      expect(cornerCheck(result.scored, 12).detail).toMatch(/readout: \d+ boundary cells, 0 class and 6 law disagreements.*final: \d+ boundary cells, 0 class and 9 law disagreements/);
      expect(result.scored.checksPassed).toBe(false);
    } finally {
      mutation.cornerAtOne = false;
    }
  });

  it("FAILS checks 7 and 3 with F = 1 on corner-basal's kink and concave cells, on fcb-0p2 grown to 8 s", () => {
    mutation.cornerUnitF = true;
    try {
      const result = scoreCornerControlRow("fcb-0p2");
      const cells = cellsChangedByCornerMutation(result, "cornerUnitF");
      console.log(`corner-cell control 2, F = 1 on kink and concave cells, fcb-0p2: boundary cells changed at 4 s and 8 s ${JSON.stringify(cells)}`);
      // The mutation acts at the checked states (void at zero): every corner cell whose window F is not one.
      expect(cells.reduce((sum, count) => sum + count, 0), `cells changed at 4 s and 8 s: ${cells.join(", ")}`).toBeGreaterThan(0);
      expect(cells).toEqual(CORNER_CONTROL_2_CELLS);
      // The laws are untouched: the published laws keep the basal law on every kink and concave cell.
      const grown = result.solved.result!;
      for (const state of [...grown.readouts, grown.final]) {
        const classes = classifyTerraces(result.solved.grid, state.filled).cellClass;
        classes.forEach((kind, p) => {
          if (kind === TERRACE_KINK || kind === TERRACE_CONCAVE) expect(state.stepped!.law[p], `cell ${p}`).toBe(TERRACE_LAW_BASAL);
        });
      }
      expect(result.scored.status).toBe("scored");
      console.log(`  checks: ${cornerCheckLine(result.scored)}`);
      console.log(`  check 7: ${cornerCheck(result.scored, 7).detail}`);
      console.log(`  check 3: ${cornerCheck(result.scored, 3).detail}`);
      expect(cornerCheck(result.scored, 7).passed).toBe(false);
      expect(cornerCheck(result.scored, 7).detail).toMatch(/is not the window F/);
      expect(cornerCheck(result.scored, 3).passed).toBe(false);
      expect(result.scored.checksPassed).toBe(false);
    } finally {
      mutation.cornerUnitF = false;
    }
  });

  it("restores the registered corner-basal solver after the mutations", () => {
    const { scored } = scoreCornerControlRow("fcb-0p4");
    expect(scored.checksPassed).toBe(true);
    expect(scored.probe!.allEqual).toBe(true);
  });
});

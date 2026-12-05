// WP4 V1-V3 protocol items 1 and 4 to 8 and 10, read through the harness verification/axisymmetric/:
// the registered roster and its probe values (checked against the committed probe outputs), the
// references (closed forms, sphericalAnalytic, t(R) against RK4), the walk's union-of-coaxial-
// cylinders body (an exact distance checked by brute force, and the existing bodies' small walks
// pinned bit for bit as recorded before the body was added), and the pipeline end to end: rows
// produced from the solver, a table assembled over a small synthetic roster with every error
// recomputed here, and the table's refusals. The real table must refuse until all 46 rows and 11
// walks exist, so the pipeline is proved on synthetic rows.
//
// The WP4 V1b protocol (registered 2026-12-01) adds its harness tests at the end: the twenty-row
// roster and its probe values re-read from the committed summary.txt, the V1b references (with
// alphaHK held constant they equal the sphericalAnalytic-based capacitance and item 5's closed form
// within 1e-12), the copy's closure against the solver's bit for bit, checks 10 and 11, and the V1b
// pipeline over a small synthetic roster with its refusals. No held-out row is solved here.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { C_ICE, alphaHK, cSat, diffusivity, kineticLength, sigma0BasalFor, sigma0PrismFor, vKin } from "@vcc/core";
import { sphericalAnalytic } from "@vcc/solver-cpu";
import {
  axiPhysics,
  facetLaw,
  surfaceValue,
  type AxiFacet,
  type NewtonResult,
} from "../src/index.ts";
import {
  bodyDistance,
  capacitanceInCavityByWalk,
  cavityDistance,
  cavityRadiusByWalk,
  freeSpaceCapacitanceByWalk,
  hexagonSignedDistance,
  sphereAverageHitProbability,
  type Estimate,
  type WalkBody,
  type WalkCavity,
} from "../../verification/known-answer/walk-on-spheres.ts";
import {
  AXI_CASES,
  AXI_LABEL,
  AXI_ROSTER,
  AXI_WALK_SETTINGS,
  V1B_CASES,
  V1B_LABEL,
  V1B_ROSTER,
  coreMarginCells,
  type AxiCase,
  type AxiRoster,
  type V1bCase,
  type V1bRoster,
} from "../../verification/axisymmetric/cases.ts";
import {
  V1B_OUTER_LIMIT,
  check10References,
  check11Regression,
  harnessFluxTotals,
  harnessGrid,
  harnessOccupancy,
  harnessOperator,
  harnessPhysics,
  harnessResidual,
  harnessSurfaceValue,
  type RegressionInput,
} from "../../verification/axisymmetric/checks.ts";
import {
  cylinderPerLength,
  freeSpaceWalk,
  growthTimeToRadius,
  platesPerArea,
  referencePhysics,
  sphereFreeSpaceCapacitance,
  v1bConstantLaw,
  v1bFacetLaw,
  v1bGrowthReference,
  v1bStaticReference,
  v1bSurfaceResidual,
} from "../../verification/axisymmetric/references.ts";
import {
  bodyBoundingCells,
  compactness,
  cylindersCircumscribedRadius,
  insideCylinders,
  nominalCells,
  staircaseCylinders,
  type CoaxialCylinder,
} from "../../verification/axisymmetric/shapes.ts";
import {
  assembleAxiTable,
  assembleGrowthRow,
  assembleSteadyRow,
  assembleV1bGrowthRow,
  assembleV1bSteadyRow,
  assembleV1bTable,
  assembleWalkRecord,
  fieldArrays,
  growthFieldArrays,
  registeredWalkSettings,
  solveGrowthCase,
  solveSteadyCase,
  solveV1bGrowthCase,
  solveV1bSteadyCase,
  v1bFieldArrays,
  v1bGrowthFieldArrays,
  type AxiGrowthRow,
  type AxiRowInput,
  type AxiSteadyRow,
  type AxiWalkRecord,
  type V1bGrowthRow,
  type V1bRowInput,
  type V1bSteadyRow,
} from "../../verification/axisymmetric/table.ts";
// The WP4 V4 protocol (registered 2026-12-01): its roster, measures, checks and table.
import {
  TERRACE_BASAL_DOWN,
  TERRACE_BASAL_UP,
  TERRACE_CONCAVE,
  TERRACE_END_AXIS,
  TERRACE_END_EDGE,
  TERRACE_END_MIRROR,
  TERRACE_END_STEP,
  TERRACE_KINK,
  TERRACE_LAW_BASAL,
  TERRACE_LAW_ONE,
  TERRACE_LAW_PRISM,
  TERRACE_NONE,
  TERRACE_PRISM_IN,
  TERRACE_PRISM_OUT,
  classifyTerraces,
  fillByCentre,
  fillFromCells,
  makeAxiGrid,
  solveTopTerrace,
  topTerraceProblem,
} from "../src/index.ts";
import {
  V4_CASES,
  V4_LABEL,
  V4_ROSTER,
  v4Selection,
  type V4Case,
  type V4Roster,
} from "../../verification/axisymmetric/cases.ts";
import {
  HARNESS_TERRACE_CODES,
  check13CoreMargin,
  check3FacetConvergence,
  check7TopTerraceAreaFactor,
  harnessClassifyTerraces,
  harnessRimTop,
  harnessTopRunCodes,
  harnessTopTerraceOperator,
  v4MarginCellsRequired,
} from "../../verification/axisymmetric/checks.ts";
import {
  V4LawSwitchCounter,
  v4CoreMargin,
  v4DiffersAtLeast,
  v4DiffersUnder,
  v4ObservedOrder,
  v4Pair,
  v4RimTopWindow,
  v4Shape,
} from "../../verification/axisymmetric/measures.ts";
import {
  assembleV4Row,
  assembleV4Table,
  scoreV4Row,
  solveV4Case,
  v4EventsFile,
  v4FieldArrays,
  v4InputProblems,
  v4MarkF9,
  v4MarkForecast,
  v4PairsAndOrders,
  v4ScratchFiles,
  v4ScratchProblems,
  v4StallSignature,
  v4Verdict,
  type V4EventsFile,
  type V4RowInput,
  type V4RowRecord,
  type V4TableRow,
} from "../../verification/axisymmetric/table.ts";
import { SHAPES, expectedClasses, expectedLaws, occupancyOf, runOf } from "./terrace-shapes.ts";
// The WP4 V5 protocol (registered 2026-12-01): its roster.
import { V5_CASES, V5_INTERVALS, V5_ROSTER, v5Selection, type V5AxiCase, type V5OracleCase } from "../../verification/axisymmetric/cases.ts";
import { v5OracleOptions } from "../../verification/axisymmetric/oracle.ts";
// The WP4 January protocol (registered 2026-12-01): its roster, readings, copies and table.
import {
  AXI_SLOPE_STEP_HEIGHT_BASAL_M,
  AXI_SLOPE_STEP_HEIGHT_PRISM_M,
  AXI_SLOPE_SURFACE_DIFFUSION_LENGTH_M,
  alphaHKComposite,
  allTopClassification,
  compositeSurfaceValue,
  slopeG,
  slopeTilt,
  slopeWindow,
  steppedLaws,
  steppedProblem,
  solveStepped,
  terraceCellClasses,
  type AxiArm,
} from "../src/index.ts";
import {
  JAN_CASES,
  JAN_CORE_MARGIN_M,
  JAN_LABEL,
  JAN_ROSTER,
  janSelection,
  type JanCase,
  type JanRoster,
} from "../../verification/axisymmetric/cases.ts";
import {
  HARNESS_SLOPE_STEP_HEIGHT_BASAL_M,
  HARNESS_SLOPE_STEP_HEIGHT_PRISM_M,
  HARNESS_SLOPE_SURFACE_DIFFUSION_LENGTH_M,
  harnessAllTopClassification,
  harnessCompositeCoefficient,
  harnessCompositeSurfaceValue,
  harnessSlopeCells,
  harnessSlopeG,
  harnessSlopeTilt,
  harnessSlopeWindow,
  harnessSteppedOperator,
} from "../../verification/axisymmetric/checks.ts";
import { JAN_PAIR_MEASURES, janGBin, janMeasureValue, janNearness, janWindowMean } from "../../verification/axisymmetric/measures.ts";
import {
  assembleJanRow,
  assembleJanTable,
  janEventsFile,
  janFieldArrays,
  janFloorTrigger,
  janG5Reading,
  janInputProblems,
  janIsolationReading,
  janMarkForecast,
  janScratchFiles,
  janSecondWindowLabel,
  janSecondWindowTrigger,
  scoreJanRow,
  solveJanCase,
  type JanEventsFile,
  type JanReadable,
  type JanReadings,
  type JanRowInput,
  type JanRowRecord,
} from "../../verification/axisymmetric/table.ts";

// The WP4 follow-up protocol on corner cells (registered 2026-12-05): its roster, copy, readings and table.
import { cornerBasalClassification } from "../src/index.ts";
import { CORNER_CASES, CORNER_LABEL, CORNER_ROSTER, cornerCase, cornerSelection, type CornerCase, type CornerRoster } from "../../verification/axisymmetric/cases.ts";
import { check7CornerBasalAreaFactor, harnessCornerBasalClassification, harnessFacingClass } from "../../verification/axisymmetric/checks.ts";
import {
  assembleCornerRow,
  assembleCornerTable,
  cornerEventsFile,
  cornerFieldArrays,
  cornerG6Reading,
  cornerInputProblems,
  cornerIsolationReading,
  cornerMarkForecast,
  cornerScratchFiles,
  janGridSpec,
  janSolverArm,
  janTrajectory,
  scoreCornerRow,
  solveCornerCase,
  type CornerEventsFile,
  type CornerExercise,
  type CornerG6Reading,
  type CornerIsolationReading,
  type CornerReadings,
  type CornerRowInput,
  type CornerRowRecord,
} from "../../verification/axisymmetric/table.ts";

const REPO_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const T = -15;
const P = 101325;
const SIGMA = 0.01;
const CONDITIONS = { tempC: T, pressurePa: P, sigmaInfinity: SIGMA };

/** The 46 ids of protocol item 4, transcribed here independently of cases.ts. */
const REGISTERED_IDS = [
  ...[8, 16, 32].flatMap((n) => ["pa", "a1", "a0p1", "a0p01"].map((arm) => `v1s-${n}-${arm}`)),
  "v1h-20-a0p01",
  "v1h-40-a0p01",
  "v1g-8-a0p1",
  "v1g-8-a0p01",
  "v1g-16-a0p1",
  "v1g-16-a0p01",
  "v1g-16-a1",
  "v1g-32-a0p1",
  "v1g-32-a0p01",
  "v1r-2",
  "v1r-4",
  "v1c-box20",
  "v2o-8",
  "v2p-8",
  "v2o-16",
  "v2p-16",
  "v2o-32",
  "v2p-32",
  "v2d-0p1-20",
  "v2d-0p1-40",
  "v2d-0p1-80",
  "v2d-0p01-200",
  ...[2, 10].flatMap((ratio) => ["pa", "a1", "a0p01"].map((arm) => `v3c-${ratio}-${arm}`)),
  ...[16, 160].flatMap((gap) => ["pa", "a1", "a0p01"].map((arm) => `v3p-${gap}-${arm}`)),
];

const MARKED = [
  "v1s-16-a1",
  "v1s-16-a0p1",
  "v1s-16-a0p01",
  "v1g-16-a0p1",
  "v1g-16-a0p01",
  "v2o-16",
  "v2p-16",
  "v2d-0p1-20",
  "v2d-0p01-200",
  ...REGISTERED_IDS.filter((id) => id.startsWith("v3")),
];

function fileLines(): (file: string) => readonly string[] {
  const files: Record<string, readonly string[]> = {};
  return (file: string) => {
    files[file] ??= readFileSync(`${REPO_ROOT}${file}`, "utf8").split(/\r?\n/);
    return files[file] as readonly string[];
  };
}

describe("axisymmetric roster (protocol item 4)", () => {
  it("registers exactly the 46 rows, their marks and the eleven walks", () => {
    expect(AXI_CASES.map((row) => row.id).sort()).toEqual([...REGISTERED_IDS].sort());
    expect(new Set(AXI_CASES.map((row) => row.id)).size).toBe(46);
    expect(AXI_CASES.filter((row) => row.mark !== null).map((row) => row.id).sort()).toEqual([...MARKED].sort());
    for (const row of AXI_CASES) {
      if (row.mark === null) continue;
      expect(row.mark.bound, row.id).toBe(row.vcase === "V3" ? 0.01 : 0.02);
    }
    expect(AXI_ROSTER.walks).toHaveLength(11);
    expect(AXI_ROSTER.walks.filter((walk) => walk.body.kind === "disc")).toHaveLength(2);
    // Every absorber row of V1 and V2 but the discs names a staircase walk; the discs name a disc walk.
    for (const row of AXI_CASES.filter((entry) => entry.arm.kind === "perfect-absorber" && entry.vcase !== "V3")) {
      expect(row.walk, row.id).not.toBeNull();
      expect(AXI_ROSTER.walks.some((walk) => walk.id === row.walk), row.id).toBe(true);
    }
    expect(AXI_ROSTER.forecasts.map((forecast) => forecast.id)).toEqual(["F27", "F28", "F29"]);
    // Item 1, restating WP1: 4,000,000 walkers per launch sphere, capture 1e-3 cells, WP1's seed.
    expect(AXI_WALK_SETTINGS).toEqual({ walkers: 4_000_000, seed: 20261130, epsilonCells: 1e-3 });
  });

  it("sizes each grid by item 2: the crystal plus max(4, ceil(R_c/2h)) cells, 200 R_c for V1 and V2", () => {
    const expected: Record<string, readonly [number, number, number]> = {
      // id: [core r, core z, extent / R_c]
      "v1s-8-pa": [12, 12, 200],
      "v1s-16-a1": [24, 24, 200],
      "v1s-32-a0p01": [48, 48, 200],
      "v1h-20-a0p01": [30, 30, 200],
      "v1h-40-a0p01": [60, 60, 200],
      "v1r-2": [48, 48, 200],
      "v1r-4": [96, 96, 200],
      "v1c-box20": [24, 24, 20],
      "v2o-16": [96, 48, 200],
      "v2p-16": [48, 96, 200],
      "v2d-0p1-20": [30, 11, 200],
      "v2d-0p01-200": [300, 101, 200],
      // Growth: the end radius 1.5 x 5.6 um in cells, plus its margin.
      "v1g-8-a0p1": [18, 18, 200],
      "v1g-16-a0p01": [36, 36, 200],
      "v1g-32-a0p1": [72, 72, 200],
    };
    for (const [id, [coreR, coreZ, factor]] of Object.entries(expected)) {
      const row = AXI_CASES.find((entry) => entry.id === id) as AxiCase;
      expect([row.grid.coreCellsR, row.grid.coreCellsZ], id).toEqual([coreR, coreZ]);
      expect(Math.abs(row.grid.extentRM / ((row.rcM as number) * factor) - 1), id).toBeLessThan(1e-15);
    }
    expect(Math.abs((AXI_CASES.find((entry) => entry.id === "v1g-16-a1") as AxiCase).rcM! / (1.5 * 5.6e-6) - 1)).toBeLessThan(1e-15);
    expect(coreMarginCells(8)).toBe(4);
    expect(coreMarginCells(33)).toBe(17);
    // V3 as item 4 states them.
    const cylinder = AXI_CASES.find((entry) => entry.id === "v3c-10-a1") as AxiCase;
    expect(cylinder.grid).toEqual({ coreCellsR: 24, coreCellsZ: 4, extentRM: 160 * 0.35e-6, extentZM: 4 * 0.35e-6 });
    expect(cylinder.outer).toEqual({ side: "dirichlet", top: "noflux" });
    const plates = AXI_CASES.find((entry) => entry.id === "v3p-160-pa") as AxiCase;
    expect(plates.grid).toEqual({ coreCellsR: 4, coreCellsZ: 12, extentRM: 4 * 0.35e-6, extentZM: 164 * 0.35e-6 });
    expect(plates.outer).toEqual({ side: "noflux", top: "dirichlet" });
    // The 16-cell sphere's crystal is the cells with centre inside: a quarter staircase of 207 cells.
    expect(nominalCells({ kind: "sphere", radiusCells: 16 }, 24, 24).length).toBeGreaterThan(190);
  });

  it("transcribes every probe value from the committed probe outputs, on the right line", () => {
    const lines = fileLines();
    const alphaHKText: Record<string, string> = { a1: "1", a0p1: "0.1", a0p01: "0.01" };
    let checked = 0;
    for (const row of AXI_CASES) {
      if (row.probe === null) continue;
      if (row.family === "v3p") {
        expect(row.probe.percent).toBe(0);
        expect(row.probe.toleranceFraction).toBe(1e-6);
        continue;
      }
      expect(row.probe.toleranceFraction, row.id).toBe(0.001);
      const match = /^(evidence\/\S+) line (\d+)/.exec(row.probe.source);
      expect(match, row.id).not.toBeNull();
      const text = lines((match as RegExpExecArray)[1] as string);
      const index = Number((match as RegExpExecArray)[2]) - 1;
      const line = text[index] as string;
      const value = /(?:err(?: vs scaled)?|C\/Req-1|PA:)\s+(-?\d+(?:\.\d+)?)%/.exec(line);
      expect(value, `${row.id}: ${line}`).not.toBeNull();
      expect(Number((value as RegExpExecArray)[1]), row.id).toBe(row.probe.percent);
      // The line is this row's.
      const [, family, first, second] = /^(v\d[a-z])-([^-]+)(?:-(.+))?$/.exec(row.id) as RegExpExecArray;
      switch (family) {
        case "v1s": {
          const arm = second === "pa" ? "a=pa none:" : `a=${alphaHKText[second as string]} centroid:3:`;
          expect(line, row.id).toContain(arm);
          let header = index;
          while (!(text[header] as string).startsWith("N=")) header--;
          expect(text[header], row.id).toMatch(new RegExp(`^N=${first} grid`));
          break;
        }
        case "v1g":
          expect(line, row.id).toContain(`R0=${first} x1.5 face a=${alphaHKText[second as string]} `);
          break;
        case "v1r":
          expect(line, row.id).toContain(`R 16 split ${first}:`);
          break;
        case "v1c":
          expect(line, row.id).toContain("Dirichlet box 20R, PA:");
          break;
        case "v2o":
          expect(line, row.id).toContain(`oblate ${4 * Number(first)}:${first}:`);
          break;
        case "v2p":
          expect(line, row.id).toContain(`prolate ${first}:${4 * Number(first)}:`);
          break;
        case "v2d": {
          const radius = Number(second);
          const half = first === "0p1" ? radius / 20 : 1;
          expect(line, row.id).toContain(`disc a ${radius} t/2 ${half}:`);
          break;
        }
        case "v3c":
          expect(line, row.id).toContain(`cyl b/a ${first} ${second}:`);
          break;
        default:
          throw new Error(`no line rule for ${row.id}`);
      }
      checked++;
    }
    // Every V1 row but the held-out ones, every V2 row and the cylinder rows: 12 + 7 + 3 + 10 + 6.
    expect(checked).toBe(38);
  });

  it("transcribes the walks' check values: the finer boundary-element meshes and Paffuti's C/a", () => {
    const lines = fileLines();
    let checked = 0;
    for (const walk of AXI_ROSTER.walks) {
      if (walk.check === null) continue;
      if (walk.check.kind === "boundary-element") {
        const match = /^(evidence\/\S+) line (\d+)$/.exec(walk.check.source) as RegExpExecArray;
        expect(match, walk.id).not.toBeNull();
        const line = lines(match[1] as string)[Number(match[2]) - 1] as string;
        if (walk.body.kind === "sphere") {
          // bem-sphere-staircase.mjs: the finer mesh is the second line of each radius.
          expect(line, walk.id).toMatch(new RegExp(`^R=${walk.body.radiusCells}: staircase C ${walk.check.valueCells.toFixed(5).replace(".", "\\.")} \\(\\d+ panels\\)`));
          const coarse = lines(match[1] as string)[Number(match[2]) - 2] as string;
          const coarsePanels = Number(/\((\d+) panels\)/.exec(coarse)?.[1]);
          const finePanels = Number(/\((\d+) panels\)/.exec(line)?.[1]);
          expect(finePanels, walk.id).toBeGreaterThan(coarsePanels);
        } else if (walk.body.kind === "spheroid") {
          expect(line, walk.id).toContain(`spheroid eq ${walk.body.equatorialCells} polar ${walk.body.polarCells}:`);
          expect(line, walk.id).toContain(`(finer mesh ${walk.check.valueCells.toFixed(5)},`);
        } else {
          throw new Error(`no boundary-element rule for ${walk.id}`);
        }
      } else {
        // Paffuti, Table 1, p. 14, column C/a, as transcribed in research/1801.08202v1.md.
        expect(walk.body.kind, walk.id).toBe("disc");
        if (walk.body.kind !== "disc") continue;
        const ratio = (2 * walk.body.halfThicknessCells) / walk.body.radiusCells;
        const record = lines("research/1801.08202v1.md");
        const row = record.find((text) => text.startsWith(`| ${String(ratio)} | `)) as string;
        expect(row, walk.id).toBeDefined();
        const tabulated = Number(row.split("|")[2]);
        expect(Math.abs(walk.check.valueCells - tabulated * walk.body.radiusCells), walk.id).toBeLessThan(1e-12);
        // The same C/a is the disc rows' reference.
        for (const disc of AXI_CASES.filter((entry) => entry.walk === walk.id)) {
          expect(disc.reference, disc.id).toMatchObject({ kind: "disc-free-space", capacitanceOverRadius: tabulated });
        }
      }
      checked++;
    }
    expect(checked).toBe(8);
  });
});

describe("axisymmetric references (protocol item 5)", () => {
  it("reads the sphere through sphericalAnalytic as R / (1 + X0/(alphaHK R)), an absorber as R", () => {
    const radius = 5.6e-6;
    expect(sphereFreeSpaceCapacitance(radius, { kind: "perfect-absorber" }, CONDITIONS)).toBe(radius);
    for (const alphaHK of [1, 0.1, 0.01]) {
      const closedForm = radius / (1 + kineticLength(T, P) / (alphaHK * radius));
      const fromAnalytic = sphereFreeSpaceCapacitance(radius, { kind: "constant", alphaHK }, CONDITIONS);
      expect(Math.abs(fromAnalytic / closedForm - 1)).toBeLessThan(1e-13);
    }
  });

  it("gives the V3 per-length and per-area closed forms", () => {
    const h = 0.35e-6;
    const flux = diffusivity(P) * cSat(T) * SIGMA;
    expect(Math.abs(cylinderPerLength(16 * h, 32 * h, { kind: "perfect-absorber" }, CONDITIONS) / ((2 * Math.PI * flux) / Math.log(2)) - 1)).toBeLessThan(1e-15);
    expect(Math.abs(platesPerArea(16 * h, { kind: "constant", alphaHK: 0.01 }, CONDITIONS) / (flux / (16 * h + kineticLength(T, P) / 0.01)) - 1)).toBeLessThan(1e-15);
  });

  it("matches t(R) to sphericalAnalytic's velocity integrated by RK4 within 1e-10", () => {
    const start = 5.6e-6;
    const end = 1.5 * start;
    for (const alphaHK of [1, 0.1, 0.01]) {
      const velocity = (radius: number): number =>
        sphericalAnalytic({ radiusM: radius, farRadiusM: Infinity, sigmaInfinity: SIGMA, tempC: T, pressurePa: P }, alphaHK)
          .growthVelocityMS;
      const duration = growthTimeToRadius(end, start, alphaHK, CONDITIONS);
      const steps = 4000;
      const dt = duration / steps;
      let radius = start;
      for (let step = 0; step < steps; step++) {
        const k1 = velocity(radius);
        const k2 = velocity(radius + 0.5 * dt * k1);
        const k3 = velocity(radius + 0.5 * dt * k2);
        const k4 = velocity(radius + dt * k3);
        radius += (dt * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
      }
      expect(Math.abs(radius / end - 1), String(alphaHK)).toBeLessThan(1e-10);
      // Not degenerate: the growth takes a finite, alphaHK-dependent time.
      expect(duration).toBeGreaterThan(((end * end - start * start) / 2) / (kineticLength(T, P) * vKin(T) * SIGMA));
    }
  });
});

// ------------------------------------------------------------------------------------------------
// The walk (protocol item 1). The pins below were recorded with
// verification/known-answer/walk-on-spheres.ts as committed at 1710b6e (sha256 0153363d...), before
// the coaxial-cylinder member was added: every body and both cavities the free-space and cavity
// functions accept, none excluded. They must stay bit for bit.

const PIN_OPTIONS = { walkers: 1500, seed: 424242, epsilon: 0.001 } as const;
const PIN_POINTS: ReadonlyArray<readonly [number, number, number]> = [[0, 0, 0], [0.5, -0.25, 0.75], [2.5, 0, 0], [0, 3.1, 0], [0, 0, 4.2], [1.7, 1.1, -2.3], [-3.3, 2.2, 1.4], [5, -6, 7]];
const PIN_BODIES: ReadonlyArray<readonly [string, WalkBody, number]> = [
  ["none", { kind: "none" }, 2],
  ["sphere", { kind: "sphere", radius: 2 }, 2],
  ["spheroid-oblate", { kind: "spheroid", equatorial: 3, polar: 1 }, 3],
  ["spheroid-prolate", { kind: "spheroid", equatorial: 1, polar: 3 }, 3],
  ["spheroid-equal", { kind: "spheroid", equatorial: 2, polar: 2 }, 2],
  ["hexPrism", { kind: "hexPrism", circumradius: 2, halfLength: 1.5 }, Math.hypot(2, 1.5)],
  ["box", { kind: "box", halfX: 1, halfY: 1.5, halfZ: 2 }, Math.hypot(1, 1.5, 2)],
];
const PIN_CAVITIES: ReadonlyArray<readonly [string, WalkCavity, number]> = [
  ["sphere", { kind: "sphere", radius: 12 }, 12],
  ["hexPrism", { kind: "hexPrism", circumradius: 14, halfHeight: 12 }, Math.min((Math.sqrt(3) / 2) * 14, 12)],
];
const PIN_DISTANCES: Readonly<Record<string, readonly number[]>> = {
  "body:none": [Infinity, Infinity, Infinity, Infinity, Infinity, Infinity, Infinity, Infinity],
  "body:sphere": [-2, -1.0645856533065148, 0.5, 1.1, 2.2, 1.0643106892089125, 2.2059481689626184, 8.488088481701514],
  "body:spheroid-oblate": [-1, -0.22719845870869138, -0.16666666666666663, 0.03333333333333344, 3.2, 1.396988851779573, 0.9255590818714905, 6.46845216746936],
  "body:spheroid-prolate": [-1, -0.38762756430420553, 1.5, 2.1, 0.3999999999999999, 1.1651276585406638, 2.9934668870265817, 7.151346173758322],
  "body:spheroid-equal": [-2, -1.0645856533065148, 0.5, 1.1, 2.2, 1.064310689208912, 2.2059481689626184, 8.488088481701515],
  "body:hexPrism": [-1.5, -0.75, 0.4999999999999996, 1.367949192431123, 2.7, 0.8510062377862662, 2.22583302491977, 8.029034207747124],
  "body:box": [-1, -0.5, 1.5, 1.6, 2.2, 0.7615773105863908, 2.4041630560342613, 7.826237921249264],
  "cavity:sphere": [12, 11.064585653306516, 9.5, 8.9, 7.8, 8.935689310791087, 7.794051831037382, 1.5119115182984864],
  "cavity:hexPrism": [12, 11.25, 9.959292143521044, 9.024355652982141, 7.8, 9.7, 8.166471820493493, 4.794228634059948],
  hexagon: [-1.3, -0.7419872981077807, 0.9988893001069724, 1.8, -1.3, 0.7222431864335455, 2.657883832488647, 6.336227571186834],
};
/** [value, standardError, walkers] */
const PIN_CAVITY_RADIUS: Readonly<Record<string, readonly [number, number, number]>> = {
  sphere: [12.000000000000263, 7.966905059497155e-8, 1500],
  hexPrism: [13.481406938904707, 0.02726033459602333, 1500],
};
/** capacitance, inner mean, outer mean, each [value, standardError, walkers] */
const PIN_IN_CAVITY: Readonly<Record<string, ReadonlyArray<readonly [number, number, number]>>> = {
  "none@sphere": [[0, 0, 3000], [0, 0, 1500], [0, 0, 1500]],
  "none@hexPrism": [[0, 0, 3000], [0, 0, 1500], [0, 0, 1500]],
  "sphere@sphere": [[2.418785185185185, 0.008941176452356404, 3000], [0.982, 0.0034339279609256843, 1500], [0.002, 0.001153929967363583, 1500]],
  "sphere@hexPrism": [[2.3496770370370372, 0.013784897181238109, 3000], [0.9826666666666667, 0.003370880371987029, 1500], [0.030666666666666665, 0.0044531676309620075, 1500]],
  "spheroid-oblate@sphere": [[2.867817931034482, 0.04944957493528425, 3000], [0.696, 0.011880660758842967, 1500], [0.0026666666666666666, 0.0013319984422928393, 1500]],
  "spheroid-oblate@hexPrism": [[2.7630322758620687, 0.05259773272927836, 3000], [0.7026666666666667, 0.011805806460902039, 1500], [0.034666666666666665, 0.004724913663974606, 1500]],
  "spheroid-prolate@sphere": [[1.8392639999999998, 0.053247359087994835, 3000], [0.446, 0.012838713137876831, 1500], [0.0013333333333333333, 0.0009424945097829577, 1500]],
  "spheroid-prolate@hexPrism": [[1.833748965517241, 0.0553328502398359, 3000], [0.4633333333333333, 0.012879478160060963, 1500], [0.02, 0.0036159899874113827, 1500]],
  "spheroid-equal@sphere": [[2.418785185185185, 0.008941176452356404, 3000], [0.982, 0.0034339279609256843, 1500], [0.002, 0.001153929967363583, 1500]],
  "spheroid-equal@hexPrism": [[2.3496770370370372, 0.013784897181238109, 3000], [0.9826666666666667, 0.003370880371987029, 1500], [0.030666666666666665, 0.0044531676309620075, 1500]],
  "hexPrism@sphere": [[2.4528729641693805, 0.03634766567717317, 3000], [0.7553333333333333, 0.011103398108640672, 1500], [0.002, 0.001153929967363583, 1500]],
  "hexPrism@hexPrism": [[2.3617042345276866, 0.03904825094257444, 3000], [0.7593333333333333, 0.011041380780553472, 1500], [0.034, 0.0046808767417419695, 1500]],
  "box@sphere": [[2.3386826238750684, 0.044199478068390516, 3000], [0.6546666666666666, 0.012280853433516682, 1500], [0.002, 0.001153929967363583, 1500]],
  "box@hexPrism": [[2.259850625317482, 0.046540406771589916, 3000], [0.66, 0.012235186956748054, 1500], [0.029333333333333333, 0.004358278213383059, 1500]],
};
/** free-space capacitance, in-enclosure capacitance, inner mean, outer mean; then the enclosure radius */
const PIN_FREE_SPACE: Readonly<Record<string, readonly [ReadonlyArray<readonly [number, number, number]>, number]>> = {
  none: [[[0, NaN, 3000], [0, 0, 3000], [0, 0, 1500], [0, 0, 1500]], 80],
  sphere: [[[2.005906413776727, 0.0072420796668421755, 3000], [2.0574957118353345, 0.007619383646656569, 3000], [0.9846666666666667, 0.0031736723647851238, 1500], [0.004666666666666667, 0.0017603006461499174, 1500]], 80],
  "spheroid-oblate": [[[2.300173588737694, 0.03424212590683214, 3000], [2.345125214408233, 0.0355935714555824, 3000], [0.7473333333333333, 0.01122355232978465, 1500], [0.0026666666666666666, 0.0013319984422928393, 1500]], 120],
  "spheroid-prolate": [[[1.5848937801602225, 0.03980017284577254, 3000], [1.6061063464837049, 0.04087269104590426, 3000], [0.5126666666666667, 0.012910105250620219, 1500], [0.0026666666666666666, 0.0013319984422928393, 1500]], 120],
  "spheroid-equal": [[[2.005906413776727, 0.0072420796668421755, 3000], [2.0574957118353345, 0.007619383646656569, 3000], [0.9846666666666667, 0.0031736723647851238, 1500], [0.004666666666666667, 0.0017603006461499174, 1500]], 80],
  hexPrism: [[[2.0193756264541634, 0.026851701850360236, 3000], [2.0609948542024012, 0.027969932033992166, 3000], [0.7893333333333333, 0.010532399335953615, 1500], [0.004, 0.0016302674160697068, 1500]], 100],
  box: [[[1.9519557023642302, 0.03230021897314301, 3000], [1.9879848538447475, 0.03350361688920563, 3000], [0.7066666666666667, 0.011759455023408085, 1500], [0.0033333333333333335, 0.0014887217144394418, 1500]], 107.70329614269008],
};
const PIN_HIT_PROBABILITY = [0.26066666666666666, 0.011338668968608712, 1500] as const;

function expectEstimate(actual: Estimate, pinned: readonly [number, number, number], label: string): void {
  expect(actual.value, `${label} value`).toBe(pinned[0]);
  expect(actual.standardError, `${label} standard error`).toBe(pinned[1]);
  expect(actual.walkers, `${label} walkers`).toBe(pinned[2]);
}

/** Brute-force distance: the nearest of samples on every member's side and caps, in 3D. */
function bruteForceDistance(cylinders: readonly CoaxialCylinder[], x: number, y: number, z: number, spacing: number): number {
  const azimuths: number[] = [];
  const turns = 720;
  for (let k = 0; k < turns; k++) azimuths.push((2 * Math.PI * k) / turns);
  azimuths.push(Math.atan2(y, x));
  let nearest = Infinity;
  const consider = (px: number, py: number, pz: number): void => {
    const distance = Math.sqrt((px - x) ** 2 + (py - y) ** 2 + (pz - z) ** 2);
    if (distance < nearest) nearest = distance;
  };
  for (const cylinder of cylinders) {
    const heights = Math.max(1, Math.ceil((cylinder.zMax - cylinder.zMin) / spacing));
    const radii = Math.max(1, Math.ceil(cylinder.radius / spacing));
    for (const azimuth of azimuths) {
      const cosine = Math.cos(azimuth);
      const sine = Math.sin(azimuth);
      for (let k = 0; k <= heights; k++) {
        const height = cylinder.zMin + ((cylinder.zMax - cylinder.zMin) * k) / heights;
        consider(cylinder.radius * cosine, cylinder.radius * sine, height);
      }
      for (let k = 0; k <= radii; k++) {
        const radius = (cylinder.radius * k) / radii;
        consider(radius * cosine, radius * sine, cylinder.zMin);
        consider(radius * cosine, radius * sine, cylinder.zMax);
      }
    }
  }
  return nearest;
}

describe("walk on spheres: the union of coaxial cylinders (protocol item 1)", () => {
  it("keeps every existing body's small walks bit for bit as recorded before the member was added", () => {
    PIN_POINTS.forEach(([x, y, z], index) => {
      for (const [name, body] of PIN_BODIES) expect(bodyDistance(body, x, y, z), `${name} at point ${index}`).toBe(PIN_DISTANCES[`body:${name}`]?.[index]);
      for (const [name, cavity] of PIN_CAVITIES) expect(cavityDistance(cavity, x, y, z), `${name} cavity at point ${index}`).toBe(PIN_DISTANCES[`cavity:${name}`]?.[index]);
      expect(hexagonSignedDistance(x, y, 1.3), `hexagon at point ${index}`).toBe(PIN_DISTANCES.hexagon?.[index]);
    });
    for (const [name, cavity] of PIN_CAVITIES) {
      expectEstimate(cavityRadiusByWalk(cavity, PIN_OPTIONS), PIN_CAVITY_RADIUS[name] as readonly [number, number, number], `${name} cavity radius`);
    }
    let walks = 0;
    for (const [bodyName, body, circumscribed] of PIN_BODIES) {
      for (const [cavityName, cavity, inscribed] of PIN_CAVITIES) {
        const result = capacitanceInCavityByWalk(body, cavity, 1.02 * circumscribed, 0.98 * inscribed, PIN_OPTIONS);
        const pinned = PIN_IN_CAVITY[`${bodyName}@${cavityName}`] as ReadonlyArray<readonly [number, number, number]>;
        expectEstimate(result.capacitance, pinned[0] as readonly [number, number, number], `${bodyName} in ${cavityName}`);
        expectEstimate(result.innerMean, pinned[1] as readonly [number, number, number], `${bodyName} in ${cavityName} inner`);
        expectEstimate(result.outerMean, pinned[2] as readonly [number, number, number], `${bodyName} in ${cavityName} outer`);
        walks++;
      }
      const free = freeSpaceCapacitanceByWalk(body, circumscribed, PIN_OPTIONS);
      const [estimates, enclosure] = PIN_FREE_SPACE[bodyName] as readonly [ReadonlyArray<readonly [number, number, number]>, number];
      expectEstimate(free.capacitance, estimates[0] as readonly [number, number, number], `${bodyName} free space`);
      expectEstimate(free.inEnclosure.capacitance, estimates[1] as readonly [number, number, number], `${bodyName} enclosed`);
      expectEstimate(free.inEnclosure.innerMean, estimates[2] as readonly [number, number, number], `${bodyName} enclosed inner`);
      expectEstimate(free.inEnclosure.outerMean, estimates[3] as readonly [number, number, number], `${bodyName} enclosed outer`);
      expect(free.enclosureRadius, bodyName).toBe(enclosure);
      walks++;
    }
    expectEstimate(
      sphereAverageHitProbability({ kind: "sphere", radius: 2 }, { kind: "sphere", radius: 12 }, 5, PIN_OPTIONS),
      PIN_HIT_PROBABILITY,
      "sphere hit probability",
    );
    // Seven bodies (none, sphere, three spheroids, prism, box) in two cavities and in free space.
    expect(walks).toBe(21);
  });

  it("measures the exact distance to a union of coaxial cylinders, never above a brute-force search", () => {
    const sphere8 = staircaseCylinders(nominalCells({ kind: "sphere", radiusCells: 8 }, 9, 9));
    const bodies: ReadonlyArray<readonly [string, readonly CoaxialCylinder[]]> = [
      ["disc a 20 t/2 1", [{ radius: 20, zMin: -1, zMax: 1 }]],
      ["8-cell staircase", sphere8],
      ["non-nested union", [{ radius: 3, zMin: 0, zMax: 2 }, { radius: 1.5, zMin: 1, zMax: 5 }, { radius: 4, zMin: -3, zMax: -2 }]],
    ];
    const spacing = 0.02;
    let checked = 0;
    for (const [name, cylinders] of bodies) {
      const reach = cylindersCircumscribedRadius(cylinders);
      const points: Array<[number, number, number]> = [
        [0.3, 0.2, reach + 1.7],
        [reach + 0.4, -0.3, 0.1],
        [0.7 * reach, 0.7 * reach, 0.6 * reach],
        [-0.5 * reach, 0.2 * reach, -0.9 * reach],
        [3.1, -2.2, 1.3],
        [0, 0, -(reach + 0.05)],
        [2 * reach, reach, -reach],
      ];
      for (const [x, y, z] of points) {
        const rho = Math.hypot(x, y);
        if (insideCylinders(cylinders, rho, z)) {
          expect(bodyDistance({ kind: "coaxialCylinders", cylinders }, x, y, z), `${name} inside`).toBeLessThanOrEqual(0);
          continue;
        }
        const exact = bodyDistance({ kind: "coaxialCylinders", cylinders }, x, y, z);
        const brute = bruteForceDistance(cylinders, x, y, z, spacing);
        // Never above any surface point (so a walker never jumps into the body), and within the
        // sampling's reach of the nearest one.
        expect(exact, `${name} at (${x}, ${y}, ${z})`).toBeLessThanOrEqual(brute + 1e-12);
        expect(brute - exact, `${name} at (${x}, ${y}, ${z})`).toBeLessThan(spacing);
        expect(exact).toBeGreaterThan(0);
        checked++;
      }
    }
    expect(checked).toBeGreaterThanOrEqual(15);
    // On the surface the distance is zero; inside it is negative; with no member it is infinite.
    expect(bodyDistance({ kind: "coaxialCylinders", cylinders: [{ radius: 20, zMin: -1, zMax: 1 }] }, 20, 0, 0.5)).toBe(0);
    expect(bodyDistance({ kind: "coaxialCylinders", cylinders: [{ radius: 20, zMin: -1, zMax: 1 }] }, 3, 4, 0)).toBe(-1);
    expect(bodyDistance({ kind: "coaxialCylinders", cylinders: [] }, 1, 2, 3)).toBe(Infinity);
  });

  it("walks each registered staircase as exactly its filled cells, the disc as the exact disc", () => {
    for (const walk of AXI_ROSTER.walks) {
      const bounds = bodyBoundingCells(walk.body);
      const cells = nominalCells(walk.body, bounds.r, bounds.z);
      const cylinders = staircaseCylinders(cells);
      const filled = new Set(cells.map(([i, j]) => `${i},${j}`));
      // Every cell centre in and beyond the bounds, on both sides of the mirror plane.
      for (let j = -bounds.z - 2; j < bounds.z + 2; j++) {
        for (let i = 0; i < bounds.r + 2; i++) {
          const inside = insideCylinders(cylinders, i + 0.5, j + 0.5);
          const mirrorRow = j >= 0 ? j : -1 - j;
          expect(inside, `${walk.id} cell (${i}, ${j})`).toBe(filled.has(`${i},${mirrorRow}`));
        }
      }
      if (walk.body.kind === "disc") {
        expect(cylinders).toEqual([{ radius: walk.body.radiusCells, zMin: -walk.body.halfThicknessCells, zMax: walk.body.halfThicknessCells }]);
      }
    }
  });

  it("runs the harness's free-space walk on a staircase through the registered route", () => {
    const walkCase = AXI_ROSTER.walks.find((walk) => walk.id === "walk-v1-staircase-8")!;
    const settings = { walkers: 20_000, seed: 3, epsilonCells: 1e-3 };
    const result = freeSpaceWalk(walkCase, settings);
    // The same estimate as the walk module's own free-space route on the same body and options.
    const direct = freeSpaceCapacitanceByWalk(
      { kind: "coaxialCylinders", cylinders: result.cylinders },
      result.circumscribedRadiusCells,
      { walkers: 20_000, seed: 3, epsilon: 1e-3 },
    );
    expect(result.capacitanceCells.value).toBe(direct.capacitance.value);
    expect(result.enclosureRadiusCells).toBe(40 * result.circumscribedRadiusCells);
    // Against reader 3's boundary-element value for this staircase (probe-output.txt line 123).
    expect(Math.abs(result.capacitanceCells.value - 8.26964)).toBeLessThan(4 * result.capacitanceCells.standardError);
    const record = assembleWalkRecord(walkCase, result, settings, {
      command: "harness.test.ts",
      node: process.version,
      host: { platform: process.platform, arch: process.arch, cpuModel: "test" },
      startedAt: "",
      finishedAt: "",
      wallSeconds: 0,
    });
    expect(record.settings).toEqual({ ...settings, enclosureFactor: 40 });
    // A reduced walk is not the registered walk: the table refuses it.
    expect(registeredWalkSettings()).toEqual({ walkers: 4_000_000, seed: 20261130, epsilonCells: 1e-3, enclosureFactor: 40 });
  });
});

describe("item 6's compactness of a grown sphere", () => {
  it("reads the extents and finds an enclosed vapor cell", () => {
    const nr = 8;
    const nz = 8;
    const edges = Array.from({ length: 9 }, (_, k) => k);
    const occupancy = new Uint8Array(nr * nz);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if ((i + 0.5) ** 2 + (j + 0.5) ** 2 <= 25) occupancy[i + nr * j] = 1;
    const round = compactness(occupancy, nr, nz, edges, edges);
    expect([round.polarM, round.equatorialM, round.enclosedVaporCells, round.compact]).toEqual([5, 5, 0, true]);
    // One more cell on the axis: 6 against 5 is 20% apart.
    occupancy[nr * 5] = 1;
    const tall = compactness(occupancy, nr, nz, edges, edges);
    expect(tall.extentDifference).toBeCloseTo(0.2, 14);
    expect(tall.compact).toBe(false);
    occupancy[nr * 5] = 0;
    // A vapor cell walled in by ice (the mirror plane and the axis are symmetry planes, not openings).
    occupancy[2 + nr * 2] = 0;
    const hollow = compactness(occupancy, nr, nz, edges, edges);
    expect(hollow.enclosedVaporCells).toBe(1);
    expect(hollow.compact).toBe(false);
  });

  it("decides the inclusive 5% exactly in whole cells", () => {
    const size = 24;
    const edges = Array.from({ length: size + 1 }, (_, k) => 0.35e-6 * k);
    const shape = (polar: number, equatorial: number): ReturnType<typeof compactness> => {
      const occupancy = new Uint8Array(size * size);
      for (let j = 0; j < polar; j++) occupancy[size * j] = 1;
      for (let i = 0; i < equatorial; i++) occupancy[i] = 1;
      return compactness(occupancy, size, size, edges, edges);
    };
    // 19 against 20 cells is 5% exactly: inside, although 19 h / 20 h - 1 rounds below -0.05.
    expect(Math.abs(edges[19]! / edges[20]! - 1)).toBeGreaterThan(0.05);
    expect(shape(19, 20).compact).toBe(true);
    expect(shape(21, 20).compact).toBe(true);
    expect(shape(18, 20).compact).toBe(false);
    expect(shape(22, 20).compact).toBe(false);
    expect([shape(19, 20).polarCells, shape(19, 20).equatorialCells]).toEqual([19, 20]);
  });
});

// ------------------------------------------------------------------------------------------------
// The pipeline on a synthetic roster: same producer, same table, rows small enough for a unit test.

const R = 5.6e-6;
const SMALL = 4;
const SMALL_H = R / SMALL;

function syntheticSphere(id: string, arm: AxiCase["arm"], armTag: AxiCase["armTag"], box: boolean): AxiCase {
  const core = SMALL + coreMarginCells(SMALL);
  const extent = (box ? 20 : 200) * R;
  return {
    id,
    vcase: "V1",
    family: box ? "v1c" : "v1s",
    kind: "steady",
    armTag,
    arm,
    cellSizeM: SMALL_H,
    idNumber: SMALL,
    rcM: R,
    body: { kind: "sphere", radiusCells: SMALL },
    grid: { coreCellsR: core, coreCellsZ: core, extentRM: extent, extentZM: extent },
    outer: box ? { side: "dirichlet", top: "dirichlet" } : { side: "monopole", top: "monopole" },
    farField: box ? { kind: "dirichlet-box", extentOverRc: 20 } : { kind: "monopole", extentOverRc: 200 },
    reference: { kind: "sphere-free-space" },
    total: "capacitance",
    mark: box ? null : { bound: 0.02 },
    control: box ? { kind: "dirichlet-box-beyond", beyond: 0.02 } : null,
    walk: arm.kind === "perfect-absorber" ? "syn-walk-sphere-4" : null,
    probe: null,
    checks: box ? [1, 2, 3, 5, 7] : [1, 2, 3, 4, 5, 7],
    description: `synthetic sphere ${id}`,
  };
}

/** A 4-cell sphere grown to 1.5 R0 at alphaHK 0.1, sized by item 2 for the end radius. */
function syntheticGrowth(): AxiCase {
  const end = 1.5 * SMALL;
  const core = Math.ceil(end) + coreMarginCells(end);
  const extent = 200 * 1.5 * R;
  return {
    id: "syn-grow-a0p1",
    vcase: "V1",
    family: "v1g",
    kind: "growth",
    armTag: "a0p1",
    arm: { kind: "constant", alphaHK: 0.1 },
    cellSizeM: SMALL_H,
    idNumber: SMALL,
    rcM: 1.5 * R,
    body: { kind: "sphere", radiusCells: SMALL },
    grid: { coreCellsR: core, coreCellsZ: core, extentRM: extent, extentZM: extent },
    outer: { side: "monopole", top: "monopole" },
    farField: { kind: "monopole", extentOverRc: 200 },
    reference: { kind: "growth-time" },
    total: "time-to-size",
    mark: { bound: 0.2 },
    control: null,
    walk: null,
    probe: { percent: 11.29, toleranceFraction: 0.001, source: "synthetic" },
    checks: [1, 2, 3, 7, 8],
    description: "synthetic growing sphere",
  };
}

const H = 0.35e-6;
const SYNTHETIC: AxiRoster = {
  cases: [
    syntheticSphere("syn-sphere-pa", { kind: "perfect-absorber" }, "pa", false),
    syntheticSphere("syn-sphere-a0p1", { kind: "constant", alphaHK: 0.1 }, "a0p1", false),
    syntheticSphere("syn-box", { kind: "perfect-absorber" }, "pa", true),
    syntheticGrowth(),
    {
      id: "syn-oblate",
      vcase: "V2",
      family: "v2o",
      kind: "steady",
      armTag: "pa",
      arm: { kind: "perfect-absorber" },
      cellSizeM: H,
      idNumber: 2,
      rcM: 8 * H,
      body: { kind: "spheroid", equatorialCells: 8, polarCells: 2 },
      grid: { coreCellsR: 12, coreCellsZ: 6, extentRM: 200 * 8 * H, extentZM: 200 * 8 * H },
      outer: { side: "monopole", top: "monopole" },
      farField: { kind: "monopole", extentOverRc: 200 },
      reference: { kind: "spheroid-free-space", equatorialCells: 8, polarCells: 2 },
      total: "capacitance",
      mark: null,
      control: null,
      walk: "syn-walk-oblate",
      probe: null,
      checks: [1, 2, 3, 4, 5, 7],
      description: "synthetic oblate spheroid",
    },
    {
      id: "syn-disc",
      vcase: "V2",
      family: "v2d",
      kind: "steady",
      armTag: "pa",
      arm: { kind: "perfect-absorber" },
      cellSizeM: H,
      idNumber: 8,
      rcM: 8 * H,
      body: { kind: "disc", radiusCells: 8, halfThicknessCells: 1 },
      grid: { coreCellsR: 12, coreCellsZ: 5, extentRM: 200 * 8 * H, extentZM: 200 * 8 * H },
      outer: { side: "monopole", top: "monopole" },
      farField: { kind: "monopole", extentOverRc: 200 },
      reference: { kind: "disc-free-space", thicknessOverRadius: 0.25, capacitanceOverRadius: 0.7 },
      total: "capacitance",
      mark: { bound: 0.5 },
      control: null,
      walk: "syn-walk-disc",
      probe: null,
      checks: [1, 2, 3, 4, 5, 7],
      description: "synthetic disc",
    },
    {
      id: "syn-cylinder",
      vcase: "V3",
      family: "v3c",
      kind: "steady",
      armTag: "a1",
      arm: { kind: "constant", alphaHK: 1 },
      cellSizeM: H,
      idNumber: 2,
      rcM: null,
      body: { kind: "cylinder", radiusCells: 8 },
      grid: { coreCellsR: 12, coreCellsZ: 2, extentRM: 16 * H, extentZM: 2 * H },
      outer: { side: "dirichlet", top: "noflux" },
      farField: { kind: "dirichlet-shell", shellCells: 16 },
      reference: { kind: "cylinder-shell", radiusCells: 8, shellCells: 16 },
      total: "per-length",
      mark: { bound: 0.01 },
      control: null,
      walk: null,
      probe: null,
      checks: [1, 2, 3, 5, 6, 7],
      description: "synthetic cylinder in a shell",
    },
    {
      id: "syn-plates",
      vcase: "V3",
      family: "v3p",
      kind: "steady",
      armTag: "a1",
      arm: { kind: "constant", alphaHK: 1 },
      cellSizeM: H,
      idNumber: 8,
      rcM: null,
      body: { kind: "plates", iceCells: 4 },
      grid: { coreCellsR: 2, coreCellsZ: 8, extentRM: 2 * H, extentZM: 12 * H },
      outer: { side: "noflux", top: "dirichlet" },
      farField: { kind: "source-plane", gapCells: 8 },
      reference: { kind: "plates-gap", gapCells: 8 },
      total: "per-area",
      mark: { bound: 0.01 },
      control: null,
      walk: null,
      probe: { percent: 0, toleranceFraction: 1e-6, source: "exact by item 2's arithmetic" },
      checks: [1, 2, 3, 5, 6, 7],
      description: "synthetic plates",
    },
  ],
  walks: [
    { id: "syn-walk-sphere-4", body: { kind: "sphere", radiusCells: SMALL }, cellSizeM: SMALL_H, check: { kind: "boundary-element", valueCells: 0, source: "synthetic" } },
    { id: "syn-walk-oblate", body: { kind: "spheroid", equatorialCells: 8, polarCells: 2 }, cellSizeM: H, check: null },
    { id: "syn-walk-disc", body: { kind: "disc", radiusCells: 8, halfThicknessCells: 1 }, cellSizeM: H, check: { kind: "paffuti", valueCells: 0.7 * 8, source: "synthetic" } },
  ],
  forecasts: [
    { id: "S1", statement: "the kinetic sphere is within 2%", rule: { kind: "error-within", rows: ["syn-sphere-a0p1"], bound: 0.02 } },
    { id: "S2", statement: "rows are quick", rule: { kind: "wall-time", totalSeconds: 60, perRowSeconds: 30 } },
    { id: "S3", statement: "growth uptake follows the completed sphere", rule: { kind: "event-averaged-uptake", rows: ["syn-grow-a0p1"], low: 0.9, high: 1.1 } },
  ],
};

function encode(arrays: ReadonlyArray<{ readonly data: Float64Array }>): Buffer {
  const bytes = Buffer.alloc(8 * arrays.reduce((sum, array) => sum + array.data.length, 0));
  let offset = 0;
  for (const { data } of arrays) {
    for (const value of data) {
      bytes.writeDoubleLE(value, offset);
      offset += 8;
    }
  }
  return bytes;
}

const RUN = (wallSeconds: number) => ({
  command: "harness.test.ts",
  node: process.version,
  host: { platform: process.platform, arch: process.arch, cpuModel: "test" },
  startedAt: "",
  finishedAt: "",
  wallSeconds,
});

/** The producer path of `main.ts rows`, without the files: row record plus field, through JSON. */
function produce(row: AxiCase): AxiRowInput {
  const began = performance.now();
  if (row.kind === "growth") {
    const solved = solveGrowthCase(row);
    const arrays = growthFieldArrays(solved);
    const bytes = encode(arrays);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    const record = assembleGrowthRow(
      solved,
      { file: `${row.id}.field.f64`, bytes: bytes.length, sha256, layout: arrays.map((array) => ({ name: array.name, length: array.data.length })) },
      RUN((performance.now() - began) / 1000),
    );
    return {
      row: JSON.parse(JSON.stringify(record)) as AxiGrowthRow,
      field: { sha256, bytes: bytes.length, arrays: new Map(arrays.map((array) => [array.name, array.data])) },
    };
  }
  const solved = solveSteadyCase(row);
  const arrays = fieldArrays(solved);
  const bytes = encode(arrays);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const record = assembleSteadyRow(
    solved,
    { file: `${row.id}.field.f64`, bytes: bytes.length, sha256, layout: arrays.map((array) => ({ name: array.name, length: array.data.length })) },
    RUN((performance.now() - began) / 1000),
  );
  return {
    row: JSON.parse(JSON.stringify(record)) as AxiSteadyRow,
    field: { sha256, bytes: bytes.length, arrays: new Map(arrays.map((array) => [array.name, array.data])) },
  };
}

function steady(input: AxiRowInput): AxiSteadyRow {
  return input.row as AxiSteadyRow;
}

function syntheticWalk(id: string, body: AxiWalkRecord["body"], value: number): AxiWalkRecord {
  const estimate = { value, standardError: 1e-3 * value, walkers: 2 * AXI_WALK_SETTINGS.walkers };
  const bounds = bodyBoundingCells(body);
  const cylinders = staircaseCylinders(nominalCells(body, bounds.r, bounds.z));
  return {
    schema: "phase10-axisymmetric-walk-v1",
    label: AXI_LABEL,
    id,
    body,
    settings: registeredWalkSettings(),
    capacitanceCells: estimate,
    staircase: { filledCellCount: 0, cylinders, circumscribedRadiusCells: 0, enclosureRadiusCells: 0, launchRadiiCells: [0, 0] },
    inEnclosureCells: estimate,
    hitProbabilities: { inner: estimate, outer: estimate },
    run: RUN(0),
  };
}

describe("axisymmetric table over a synthetic roster (protocol items 5 to 8, 10)", () => {
  const rows = new Map(SYNTHETIC.cases.map((row) => [row.id, produce(row)]));
  const physicsFlux = diffusivity(P) * cSat(T) * SIGMA;
  const capacitance = (input: AxiRowInput): number => (2 * (steady(input).solves[0] as { uptakeHalf: number }).uptakeHalf) / (4 * Math.PI * physicsFlux);
  const sphereWalkCells = capacitance(rows.get("syn-sphere-pa") as AxiRowInput) / SMALL_H;
  // Synthetic walks: the sphere walk 0.2% above the solver, its check value two standard errors
  // off; the disc walk on its synthetic table value.
  const walks = new Map<string, AxiWalkRecord>([
    ["syn-walk-sphere-4", syntheticWalk("syn-walk-sphere-4", { kind: "sphere", radiusCells: SMALL }, 1.002 * sphereWalkCells)],
    ["syn-walk-oblate", syntheticWalk("syn-walk-oblate", { kind: "spheroid", equatorialCells: 8, polarCells: 2 }, 5)],
    ["syn-walk-disc", syntheticWalk("syn-walk-disc", { kind: "disc", radiusCells: 8, halfThicknessCells: 1 }, 0.7 * 8)],
  ]);
  const roster: AxiRoster = {
    ...SYNTHETIC,
    walks: SYNTHETIC.walks.map((entry) =>
      entry.id === "syn-walk-sphere-4"
        ? { ...entry, check: { kind: "boundary-element", valueCells: 1.004 * sphereWalkCells, source: "synthetic" } }
        : entry,
    ),
  };

  it("assembles, recomputing every error, check, mark, control and forecast from the rows", () => {
    const table = assembleAxiTable(rows, walks, roster);
    expect(table.rows.map((row) => row.id)).toEqual(SYNTHETIC.cases.map((row) => row.id));
    for (const row of table.rows) {
      expect(row.status, row.id).toBe("scored");
      expect(row.checksPassed, `${row.id}: ${JSON.stringify(row.checks)}`).toBe(true);
    }
    const byId = new Map(table.rows.map((row) => [row.id, row]));
    // Absorber sphere: capacitance over the volume-equivalent radius, recomputed here.
    const absorber = rows.get("syn-sphere-pa") as AxiRowInput;
    let half = 0;
    const re = absorber.row.grid.re;
    const ze = absorber.row.grid.ze;
    for (const [i, j] of absorber.row.filledCells) half += Math.PI * (re[i + 1]! ** 2 - re[i]! ** 2) * (ze[j + 1]! - ze[j]!);
    const radius = Math.cbrt((3 * 2 * half) / (4 * Math.PI));
    expect(Math.abs((byId.get("syn-sphere-pa")!.error as number) - (capacitance(absorber) / radius - 1))).toBeLessThan(1e-14);
    expect(Math.abs(byId.get("syn-sphere-pa")!.walk!.transportError! - (1 / 1.002 - 1))).toBeLessThan(1e-12);
    // Kinetic sphere against the closed form.
    const kinetic = rows.get("syn-sphere-a0p1") as AxiRowInput;
    const closedForm = radius / (1 + kineticLength(T, P) / (0.1 * radius));
    expect(Math.abs((byId.get("syn-sphere-a0p1")!.error as number) - (capacitance(kinetic) / closedForm - 1))).toBeLessThan(1e-12);
    // Plates exact; the probe agreement is read at 1e-6.
    const plates = rows.get("syn-plates") as AxiRowInput;
    const perArea = (steady(plates).solves[0] as { uptakeHalf: number }).uptakeHalf / (Math.PI * (2 * H) ** 2);
    expect(Math.abs(perArea / (physicsFlux / (8 * H + kineticLength(T, P))) - 1)).toBeLessThan(1e-10);
    expect(byId.get("syn-plates")!.probe!.within).toBe(true);
    // The disc is scored against its table value once its walk agrees, shown at its own radius.
    expect(byId.get("syn-disc")!.referenceCheck).toEqual({ walk: "syn-walk-disc", within: true });
    expect(byId.get("syn-disc")!.walk!.capacitanceM).toBeCloseTo(0.7 * 8 * H, 18);
    expect(byId.get("syn-disc")!.walk!.transportError).toBeNull();
    // Marks, the box control and the case verdicts.
    expect(byId.get("syn-sphere-a0p1")!.mark).toEqual({ bound: 0.02, met: true });
    expect(byId.get("syn-box")!.pairingAdmitted).toBe(false);
    expect(byId.get("syn-box")!.control!.failsAsRequired).toBe(true);
    expect(byId.get("syn-box")!.error as number).toBeGreaterThan(0.02);
    expect(table.cases.V1.metOnTable).toBe(true);
    expect(table.cases.V2.referenceChecks?.met).toBe(true);
    expect(table.cases.V2.metOnTable).toBe(true);
    expect(table.cases.V3.metOnTable).toBe(true);
    expect(table.f8.outcome).toBe("hit");
    expect(table.walks.find((entry) => entry.id === "syn-walk-sphere-4")!.check!.within).toBe(true);
    // Item 7: the staircase walk against its boundary-element value, (1.004 - 1.002) / 0.001002 SE.
    expect(table.agreement.walks).toHaveLength(1);
    expect(table.agreement.walks[0]!.id).toBe("syn-walk-sphere-4");
    expect(Math.abs(table.agreement.walks[0]!.standardErrors - 0.002 / 0.001002)).toBeLessThan(1e-9);
    expect(table.agreement.allWithin).toBe(true);
    expect(table.forecasts.map((mark) => [mark.id, mark.outcome])).toEqual([
      ["S1", "hit"],
      ["S2", "hit"],
      ["S3", "hit"],
    ]);
    // The synthetic roster has no 16- and 32-cell growing rows, so item 6's reading does not apply.
    expect(table.growthAt32.applies).toBe(false);
    expect(table.firstOrderCoefficients).toEqual([
      { armTag: "a0p1", rows: [{ id: "syn-grow-a0p1", cells: 4, status: "scored", error: byId.get("syn-grow-a0p1")!.error, coefficient: 4 * byId.get("syn-grow-a0p1")!.error! }] },
    ]);
  });

  it("recomputes a growing row's time to size, ledger, compactness and event uptakes from its state", () => {
    const table = assembleAxiTable(rows, walks, roster);
    const scored = table.rows.find((row) => row.id === "syn-grow-a0p1")!;
    const input = rows.get("syn-grow-a0p1") as AxiRowInput;
    const row = input.row as AxiGrowthRow;
    const growth = scored.growth!;
    const { re, ze, nr } = row.grid;
    const volume = (i: number, j: number): number => Math.PI * (re[i + 1]! ** 2 - re[i]! ** 2) * (ze[j + 1]! - ze[j]!);
    // R0 from the start cells, and t(1.5 R0) written out here from core's constants.
    const startHalf = row.startFilledCells.reduce((sum, [i, j]) => sum + volume(i, j), 0);
    const r0 = Math.cbrt((3 * 2 * startHalf) / (4 * Math.PI));
    expect(Math.abs(growth.startRadiusM / r0 - 1)).toBeLessThan(1e-14);
    const x0 = kineticLength(T, P);
    const target = 1.5 * r0;
    const referenceS = ((target * target - r0 * r0) / 2 + (x0 / 0.1) * (target - r0)) / (x0 * vKin(T) * SIGMA);
    expect(Math.abs(growth.referenceS / referenceS - 1)).toBeLessThan(1e-14);
    // The final state: completed volume, sum(f V), and the last step to the target at the final
    // uptake, recomputed from the published fills and the last solve's reported uptake.
    const fills = input.field!.arrays.get("fill")!;
    const completedHalf = row.filledCells.reduce((sum, [i, j]) => sum + volume(i, j), 0);
    let partialHalf = 0;
    fills.forEach((f, p) => {
      if (f !== 0) partialHalf += f * volume(p % nr, Math.floor(p / nr));
    });
    const last = row.growth.events[row.growth.events.length - 1]!;
    const time = last.timeS + ((4 / 3) * Math.PI * target ** 3 / 2 - (completedHalf + partialHalf)) / (last.solve.uptakeHalf / C_ICE);
    expect(Math.abs((growth.timeToSizeS as number) / time - 1)).toBeLessThan(1e-12);
    expect(Math.abs((scored.error as number) - (time / referenceS - 1))).toBeLessThan(1e-12);
    // The producer's own time agrees with the table's.
    expect(Math.abs((growth.reportedTimeToSizeS as number) / (growth.timeToSizeS as number) - 1)).toBeLessThan(1e-12);
    // Check 8's ledger, written out here: credits from each completion, supply from each step.
    let credits = 0;
    let supplied = 0;
    for (const event of row.growth.events) {
      for (const [i, j, f] of event.completed) credits += (1 - f) * volume(i, j);
      if (!event.reachesTarget) supplied += (event.solve.uptakeHalf * event.stepS) / C_ICE;
    }
    expect(Math.abs((completedHalf + partialHalf - credits - (startHalf + supplied)) / startHalf)).toBeLessThan(1e-12);
    expect(scored.checks.find((check) => check.check === 8)!.passed).toBe(true);
    expect(growth.ledger.creditsHalfM3).toBeGreaterThanOrEqual(0);
    // The probe's "partial-layer": sum(f V) over the 1.5 R0 sphere's area, in cells.
    expect(Math.abs(growth.meanPartialFillCells - (2 * partialHalf) / (4 * Math.PI * target * target) / SMALL_H)).toBeLessThan(1e-12);
    // Event uptake over the completed-volume sphere's, each event's and their average (item 8, F28).
    let completed = startHalf;
    const perEvent: number[] = [];
    for (const event of row.growth.events) {
      const radius = Math.cbrt((3 * 2 * completed) / (4 * Math.PI));
      const sphere = 4 * Math.PI * diffusivity(P) * cSat(T) * SIGMA * (radius / (1 + x0 / (0.1 * radius)));
      perEvent.push((2 * event.solve.uptakeHalf) / sphere);
      for (const [i, j] of event.completed) completed += volume(i, j);
    }
    expect(row.growth.events.length).toBeGreaterThan(1);
    expect(growth.eventUptakeRatio.events).toBe(perEvent.length);
    expect(growth.eventUptakeRatio.values).toHaveLength(perEvent.length);
    growth.eventUptakeRatio.values.forEach((value, index) => expect(Math.abs(value / perEvent[index]! - 1), `event ${index}`).toBeLessThan(1e-12));
    expect(Math.abs((growth.eventUptakeRatio.mean as number) - perEvent.reduce((sum, value) => sum + value, 0) / perEvent.length)).toBeLessThan(1e-12);
    expect(growth.eventUptakeRatio.min).toBe(Math.min(...growth.eventUptakeRatio.values));
    expect(growth.eventUptakeRatio.max).toBe(Math.max(...growth.eventUptakeRatio.values));
    // Check 3 and check 8 on a growth row state what they take from the row's own report.
    expect(scored.checks.find((check) => check.check === 3)!.detail).toMatch(/limit: only the final solve is recomputed/);
    expect(scored.checks.find((check) => check.check === 8)!.detail).toMatch(/limit: sum\(U dt\) uses each completed step's reported uptake/);
    // Compactness and the mark (the synthetic bound is 20%).
    expect(growth.compactness.compact).toBe(true);
    expect(scored.mark).toEqual({ bound: 0.2, met: true });
    expect(scored.errorTimesCellsPerRadius).toBe((scored.error as number) * 4);
  });

  it("refuses a growth row whose events or cells do not add up, and fails check 8 on a forged credit", () => {
    const input = rows.get("syn-grow-a0p1") as AxiRowInput;
    const row = input.row as AxiGrowthRow;
    const refuse = (edited: AxiGrowthRow): string | null => {
      const altered = new Map(rows);
      altered.set("syn-grow-a0p1", { ...input, row: edited });
      const scored = assembleAxiTable(altered, walks, roster).rows.find((entry) => entry.id === "syn-grow-a0p1")!;
      return scored.refusal;
    };
    expect(refuse({ ...row, filledCells: row.filledCells.slice(1) })).toMatch(/final cells are not the start cells plus the completions/);
    expect(refuse({ ...row, startFilledCells: row.startFilledCells.slice(1) })).toMatch(/start cells are not the registered body's/);
    expect(refuse({ ...row, growth: { ...row.growth, endRadiusFactor: 1.4 } })).toMatch(/1\.5 R0/);
    expect(refuse({ ...row, totals: { totalKind: "time-to-size", total: 1 } })).toMatch(/totals/);
    // A forged completion fill passes identity and fails check 8, which recomputes the ledger.
    const events = row.growth.events.map((event, index) =>
      index === 0 ? { ...event, completed: event.completed.map(([i, j]) => [i, j, 0.999] as const) } : event,
    );
    const forged = new Map(rows);
    forged.set("syn-grow-a0p1", { ...input, row: { ...row, growth: { ...row.growth, events } } });
    const table = assembleAxiTable(forged, walks, roster);
    const scored = table.rows.find((entry) => entry.id === "syn-grow-a0p1")!;
    expect(scored.status).toBe("scored");
    expect(scored.checks.find((check) => check.check === 8)!.passed).toBe(false);
    expect(table.cases.V1.metOnTable).toBe(false);
  });

  it("refuses to assemble while a registered row, a walk or a field is missing or unregistered", () => {
    const withoutRow = new Map(rows);
    withoutRow.delete("syn-cylinder");
    expect(() => assembleAxiTable(withoutRow, walks, roster)).toThrow(/refusing to assemble the table: 1 registered row\(s\) missing \(syn-cylinder\)/);
    const withoutWalk = new Map(walks);
    withoutWalk.delete("syn-walk-oblate");
    expect(() => assembleAxiTable(rows, withoutWalk, roster)).toThrow(/walk reference\(s\) missing \(syn-walk-oblate\)/);
    const withoutField = new Map(rows);
    withoutField.set("syn-plates", { ...(rows.get("syn-plates") as AxiRowInput), field: null });
    expect(() => assembleAxiTable(withoutField, walks, roster)).toThrow(/field file is missing/);
    const wrongField = new Map(rows);
    const plates = rows.get("syn-plates") as AxiRowInput;
    wrongField.set("syn-plates", { ...plates, field: { ...(plates.field as NonNullable<AxiRowInput["field"]>), sha256: "0".repeat(64) } });
    expect(() => assembleAxiTable(wrongField, walks, roster)).toThrow(/not the one its row records/);
    const stray = new Map(rows);
    stray.set("v1s-8-pa", rows.get("syn-plates") as AxiRowInput);
    expect(() => assembleAxiTable(stray, walks, roster)).toThrow(/unregistered rows present \(v1s-8-pa\)/);
    // A walk run with other settings is not the registered walk.
    const reduced = new Map(walks);
    reduced.set("syn-walk-oblate", { ...(walks.get("syn-walk-oblate") as AxiWalkRecord), settings: { ...registeredWalkSettings(), walkers: 400_000 } });
    expect(() => assembleAxiTable(rows, reduced, roster)).toThrow(/did not run with the registered settings/);
    // A walk on another staircase than the registered body's is refused too.
    const otherBody = new Map(walks);
    const oblate = walks.get("syn-walk-oblate") as AxiWalkRecord;
    otherBody.set("syn-walk-oblate", { ...oblate, staircase: { ...oblate.staircase, cylinders: oblate.staircase.cylinders.slice(1) } });
    expect(() => assembleAxiTable(rows, otherBody, roster)).toThrow(/did not walk the registered body's staircase/);
    // The registered table refuses with nothing produced, naming all 46 rows and 11 walks.
    expect(() => assembleAxiTable(new Map(), new Map())).toThrow(/46 registered row\(s\) missing.*11 walk reference\(s\) missing/);
  });

  it("leaves V2 unmet and the disc unscored when the disc walk disagrees with its table value", () => {
    const off = new Map(walks);
    off.set("syn-walk-disc", syntheticWalk("syn-walk-disc", { kind: "disc", radiusCells: 8, halfThicknessCells: 1 }, 0.7 * 8 * 1.01));
    const table = assembleAxiTable(rows, off, roster);
    const disc = table.rows.find((row) => row.id === "syn-disc")!;
    expect(disc.referenceCheck).toEqual({ walk: "syn-walk-disc", within: false });
    expect(disc.mark?.met).toBe(false);
    expect(table.cases.V2.referenceChecks?.met).toBe(false);
    expect(table.cases.V2.metOnTable).toBe(false);
    expect(table.f8.outcome).toBe("miss");
  });

  it("refuses a row whose case differs, and fails check 3 on a forged uptake", () => {
    const altered = new Map(rows);
    const kinetic = rows.get("syn-sphere-a0p1") as AxiRowInput;
    const kineticRow = steady(kinetic);
    altered.set("syn-sphere-a0p1", { ...kinetic, row: { ...kineticRow, case: { ...kineticRow.case, description: "edited" } } });
    const refused = assembleAxiTable(altered, walks, roster);
    const row = refused.rows.find((entry) => entry.id === "syn-sphere-a0p1")!;
    expect(row.status).toBe("refused");
    expect(row.refusal).toMatch(/case differs/);
    expect(refused.cases.V1.metOnTable).toBe(false);

    // A forged uptake in the solve record alone no longer matches the row's totals: refused.
    const forgedUptake = 1.01 * kineticRow.totals.uptakeHalf;
    const solves = kineticRow.solves.map((solve, index) => (index === 0 ? { ...solve, uptakeHalf: forgedUptake } : solve));
    const halfForged = new Map(rows);
    halfForged.set("syn-sphere-a0p1", { ...kinetic, row: { ...kineticRow, solves } });
    const halfTable = assembleAxiTable(halfForged, walks, roster);
    expect(halfTable.rows.find((entry) => entry.id === "syn-sphere-a0p1")!.refusal).toMatch(/totals are not/);

    // Forged consistently, it passes the row's own arithmetic and fails check 3, which recomputes
    // the uptake from the field: the table does not take the total on the producer's word.
    const totals = { ...kineticRow.totals, uptakeHalf: forgedUptake, total: 1.01 * kineticRow.totals.total };
    const forged = new Map(rows);
    forged.set("syn-sphere-a0p1", { ...kinetic, row: { ...kineticRow, solves, totals } });
    const table = assembleAxiTable(forged, walks, roster);
    const forgedRow = table.rows.find((entry) => entry.id === "syn-sphere-a0p1")!;
    expect(forgedRow.status).toBe("scored");
    expect(forgedRow.checks.find((check) => check.check === 3)!.passed).toBe(false);
    expect(forgedRow.checksPassed).toBe(false);
    expect(table.cases.V1.metOnTable).toBe(false);
  });

  it("states each forecast's reading, and counts a not-converged row outside an error forecast but reports it", () => {
    const scoredTable = assembleAxiTable(rows, walks, roster);
    for (const mark of scoredTable.forecasts) expect(mark.reading.length, mark.id).toBeGreaterThan(0);
    expect(scoredTable.forecasts.find((mark) => mark.id === "S1")!.detail).toMatch(/1 of 1 inside: .*without the convergence condition .* 1 of 1 inside/);
    // The same row with both solves recorded as ending at the iteration limit: not scored, its
    // error unchanged, outside under the table's reading and inside without the convergence condition.
    const kinetic = rows.get("syn-sphere-a0p1") as AxiRowInput;
    const kineticRow = steady(kinetic);
    const solves = kineticRow.solves.map((solve) => ({ ...solve, converged: false, failure: "pcg-iteration-limit" }));
    const altered = new Map(rows);
    altered.set("syn-sphere-a0p1", { ...kinetic, row: { ...kineticRow, solves } });
    const table = assembleAxiTable(altered, walks, roster);
    const row = table.rows.find((entry) => entry.id === "syn-sphere-a0p1")!;
    expect(row.status).toBe("not-converged");
    expect(row.error).toBe(scoredTable.rows.find((entry) => entry.id === "syn-sphere-a0p1")!.error);
    expect(Math.abs(row.error as number)).toBeLessThanOrEqual(0.02);
    const s1 = table.forecasts.find((mark) => mark.id === "S1")!;
    expect(s1.outcome).toBe("miss");
    expect(s1.detail).toMatch(/^0 of 1 inside: syn-sphere-a0p1 .*\(not-converged\); without the convergence condition \(refused rows still outside\) 1 of 1 inside$/);
    expect(s1.reading).toMatch(/only when it is scored/);
  });
});

// ================================================================================================
// WP4 V1b protocol (registered 2026-12-01): roster, probe values, references, the closure copy,
// checks 10 and 11, and the V1b pipeline over a synthetic roster. No held-out row is solved here.

const FACETS: readonly AxiFacet[] = ["basal", "prism"];

/** The twenty ids of V1b item 4, transcribed here independently of cases.ts. */
const V1B_IDS = [
  ...[8, 16, 32].flatMap((n) => FACETS.map((facet) => `v1bs-${n}-${facet}`)),
  ...[24, 48].flatMap((n) => FACETS.map((facet) => `v1bhs-${n}-${facet}`)),
  ...[8, 16, 32].flatMap((n) => FACETS.map((facet) => `v1bg-${n}-${facet}`)),
  ...FACETS.map((facet) => `v1bhg-24-${facet}`),
  ...FACETS.map((facet) => `v1bc-sinf-32-${facet}`),
];
const V1B_HELD_OUT = V1B_IDS.filter((id) => id.startsWith("v1bh"));
const V1B_MARKED = ["v1bs-32-basal", "v1bs-32-prism", "v1bg-32-basal", "v1bg-32-prism"];
const X0 = kineticLength(T, P);

/** s of s (1 + (R/X0) alphaHK(s)) = sigma_inf by Newton's method, written here (the reference bisects). */
function newtonSurface(radiusM: number, coefficient: (s: number) => number, derivative: (s: number) => number): number {
  let s = SIGMA / (1 + (radiusM / X0) * coefficient(SIGMA));
  for (let iteration = 0; iteration < 100; iteration++) {
    const f = s * (1 + (radiusM / X0) * coefficient(s)) - SIGMA;
    const next = s - f / (1 + (radiusM / X0) * derivative(s));
    if (Math.abs(next - s) <= 1e-17) return next;
    s = next;
  }
  return s;
}

function m1Law(facet: AxiFacet): { readonly coefficient: (s: number) => number; readonly derivative: (s: number) => number } {
  const sigma0 = facet === "basal" ? sigma0BasalFor(T, "M1") : sigma0PrismFor(T, "M1");
  return {
    coefficient: (s) => alphaHK(facet, T, s, "M1"),
    derivative: (s) => (s > 0 ? alphaHK(facet, T, s, "M1") * (1 + sigma0 / s) : 0),
  };
}

/** The volume-equivalent radius of a registered V1b row's start body on the copy's grid, written out here. */
function startRadius(row: V1bCase): number {
  const grid = harnessGrid({ cellSizeM: row.cellSizeM, ...row.grid });
  let half = 0;
  for (const [i, j] of nominalCells(row.body, row.grid.coreCellsR, row.grid.coreCellsZ)) {
    half += Math.PI * (grid.re[i + 1]! ** 2 - grid.re[i]! ** 2) * (grid.ze[j + 1]! - grid.ze[j]!);
  }
  return Math.cbrt((3 * 2 * half) / (4 * Math.PI));
}

describe("V1b roster (V1b protocol item 4, the marks of item 6 and the forecasts of item 7)", () => {
  it("registers exactly the twenty rows, the four marks, the two controls and the six held-out rows", () => {
    expect(V1B_CASES.map((row) => row.id).sort()).toEqual([...V1B_IDS].sort());
    expect(new Set(V1B_CASES.map((row) => row.id)).size).toBe(20);
    expect(V1B_CASES.filter((row) => row.mark !== null).map((row) => row.id).sort()).toEqual([...V1B_MARKED].sort());
    expect(V1B_CASES.filter((row) => row.heldOut).map((row) => row.id).sort()).toEqual([...V1B_HELD_OUT].sort());
    expect(V1B_CASES.filter((row) => row.control !== null).map((row) => row.id).sort()).toEqual(["v1bc-sinf-32-basal", "v1bc-sinf-32-prism"]);
    for (const row of V1B_CASES) {
      const [, family, cellsText, facet] = /^(v1bs|v1bhs|v1bg|v1bhg|v1bc-sinf)-(\d+)-(basal|prism)$/.exec(row.id) as RegExpExecArray;
      const cells = Number(cellsText);
      const growing = family === "v1bg" || family === "v1bhg";
      expect(row.set, row.id).toBe("v1b");
      expect(row.facet, row.id).toBe(facet);
      expect(row.idNumber, row.id).toBe(cells);
      expect(row.cellSizeM, row.id).toBe(5.6e-6 / cells);
      expect(row.body, row.id).toEqual({ kind: "sphere", radiusCells: cells });
      expect(row.outer, row.id).toEqual({ side: "monopole", top: "monopole" });
      expect(row.farField, row.id).toEqual({ kind: "monopole", extentOverRc: 200 });
      expect(row.mark === null ? null : row.mark.bound, row.id).toBe(V1B_MARKED.includes(row.id) ? 0.02 : null);
      // Item 2's grid: the crystal (the end radius in growth) plus max(4, ceil(R_c / 2h)) cells, 200 R_c out.
      const rcCells = growing ? 1.5 * cells : cells;
      const core = Math.ceil(rcCells) + Math.max(4, Math.ceil(rcCells / 2));
      expect([row.grid.coreCellsR, row.grid.coreCellsZ], row.id).toEqual([core, core]);
      expect(Math.abs(row.rcM / ((growing ? 1.5 : 1) * 5.6e-6) - 1), row.id).toBeLessThan(1e-15);
      expect(Math.abs(row.grid.extentRM / (200 * row.rcM) - 1), row.id).toBeLessThan(1e-15);
      expect(row.grid.extentZM, row.id).toBe(row.grid.extentRM);
      if (family === "v1bc-sinf") {
        // The constant arm at alphaHK(facet, T, sigma_inf), core's M1 law, read against the V1b reference.
        expect(row.arm, row.id).toEqual({ kind: "constant", alphaHK: alphaHK(facet as AxiFacet, T, SIGMA, "M1") });
        expect(row.control, row.id).toEqual({ kind: "sigma-inf-coefficient-beyond", beyond: 0.02 });
        expect(row.starts, row.id).toEqual(["zero", "minus-sigma-infinity"]);
      } else {
        expect(row.arm, row.id).toEqual({ kind: "uniform-facet", facet, set: "M1" });
        expect(row.control, row.id).toBeNull();
      }
      if (growing) {
        expect([row.kind, row.starts, row.total, row.reference], row.id).toEqual(["growth", null, "time-to-size", { kind: "v1b-growth-time", facet }]);
        expect(row.checks, row.id).toEqual([1, 2, 3, 7, 8, 10]);
      } else {
        expect([row.kind, row.total, row.reference], row.id).toEqual(["steady", "capacitance", { kind: "v1b-sphere", facet }]);
        expect(row.checks, row.id).toEqual([1, 2, 3, 4, 5, 7, 10]);
        if (family !== "v1bc-sinf") expect(row.starts, row.id).toEqual(["zero", "constant-arm"]);
      }
      // Item 7: a probe value on every row the probe ran, none on a held-out row.
      expect(row.probe === null, row.id).toBe(row.heldOut);
    }
    // F34-F36 name only held-out rows (item 7).
    expect(V1B_ROSTER.forecasts.map((forecast) => forecast.id)).toEqual(["F34", "F35", "F36"]);
    expect(V1B_ROSTER.forecasts.map((forecast) => forecast.rule)).toEqual([
      { kind: "error-within", rows: ["v1bhs-24-basal", "v1bhs-24-prism", "v1bhs-48-basal", "v1bhs-48-prism"], bound: 0.0025 },
      {
        kind: "error-ranges",
        ranges: [
          { row: "v1bhg-24-basal", low: 0.0155, high: 0.0185 },
          { row: "v1bhg-24-prism", low: 0.011, high: 0.014 },
        ],
      },
      { kind: "newton-steps-within", rows: ["v1bhs-24-basal", "v1bhs-24-prism", "v1bhs-48-basal", "v1bhs-48-prism", "v1bhg-24-basal", "v1bhg-24-prism"], steps: 10 },
    ]);
  });

  it("holds the fourteen probe values as the committed summary.txt prints them, on each row's line and column", () => {
    const lines = fileLines();
    let checked = 0;
    for (const row of V1B_CASES) {
      if (row.probe === null) continue;
      expect(row.probe.toleranceFraction, row.id).toBe(0.001);
      const match = /^(evidence\/phase10-axisymmetric-v1b\/probe\/summary\.txt) line (\d+), column "([^"]+)"$/.exec(row.probe.source);
      expect(match, `${row.id}: ${row.probe.source}`).not.toBeNull();
      const [, file, lineNumber, column] = match as RegExpExecArray;
      const text = lines(file as string);
      const index = Number(lineNumber) - 1;
      const line = text[index] as string;
      // The line is this row's: its cells and facet lead it.
      const lead = /^\s*(\d+) (basal|prism) \|/.exec(line);
      expect(lead, `${row.id}: ${line}`).not.toBeNull();
      expect([Number((lead as RegExpExecArray)[1]), (lead as RegExpExecArray)[2]], row.id).toEqual([row.idNumber, row.facet]);
      // Its section: the static table for static rows and controls, the growth table for growing rows.
      let header = index;
      while (!(text[header] as string).startsWith("n  facet")) header--;
      let section = header;
      while (!/^(STATIC|GROWTH)/.test(text[section] as string)) section--;
      expect((text[section] as string).startsWith(row.kind === "growth" ? "GROWTH" : "STATIC"), row.id).toBe(true);
      // The column: the header group holding its name, the label's place inside that group.
      const headerGroups = (text[header] as string).split("|");
      const group = headerGroups.findIndex((entry) => entry.includes(column as string));
      expect(group, `${row.id}: ${column}`).toBeGreaterThan(0);
      const labels = (headerGroups[group] as string).trim().split(/\s{2,}/);
      const place = labels.indexOf(column as string);
      expect(place, `${row.id}: ${column} in ${labels.join(" / ")}`).toBeGreaterThanOrEqual(0);
      const token = (line.split("|")[group] as string).trim().split(/\s+/)[place] as string;
      expect(token, row.id).toMatch(/^[+-]\d+\.\d+%$/);
      expect(Number(token.slice(0, -1)), row.id).toBe(row.probe.percent);
      checked++;
    }
    // Every row but the six held-out ones: 6 static, 6 growing, 2 controls.
    expect(checked).toBe(14);
  });
});

describe("V1b references (V1b protocol item 5 and check 10)", () => {
  it("equals the sphericalAnalytic-based capacitance with alphaHK held constant, within 1e-12", () => {
    for (const radius of [5.6e-6, 1.37 * 5.6e-6, 2e-6]) {
      for (const value of [1, 0.1, 0.01, 0.0161, 0.1957]) {
        const reference = v1bStaticReference(radius, v1bConstantLaw(value), CONDITIONS);
        const analytic = sphereFreeSpaceCapacitance(radius, { kind: "constant", alphaHK: value }, CONDITIONS);
        expect(Math.abs(reference.total / analytic - 1), `${radius} ${value}`).toBeLessThan(1e-12);
        // Not degenerate: the kinetic term moves the total off the absorber's radius.
        expect(reference.total, `${radius} ${value}`).toBeLessThan(radius * (1 - 1e-3));
      }
    }
  });

  it("equals item 5's closed form for the growth time with alphaHK held constant, within 1e-12, by both quadratures", () => {
    for (const start of [5.6e-6, 2e-6]) {
      for (const value of [1, 0.1, 0.01, 0.0161]) {
        const reference = v1bGrowthReference(start, 1.5 * start, v1bConstantLaw(value), CONDITIONS);
        const closedForm = growthTimeToRadius(1.5 * start, start, value, CONDITIONS);
        expect(Math.abs(reference.timeS / closedForm - 1), `${start} ${value}`).toBeLessThan(1e-12);
        expect(Math.abs(reference.substitutionTimeS / closedForm - 1), `${start} ${value}`).toBeLessThan(1e-12);
        expect(reference.nodeRoots).toHaveLength(64);
      }
    }
  });

  it("reads the probe's references at the registered rows' radii, and check 10 holds there", () => {
    const lines = fileLines()("evidence/phase10-axisymmetric-v1b/probe/summary.txt");
    const physics = referencePhysics(CONDITIONS);
    let staticRows = 0;
    let growthRows = 0;
    for (const row of V1B_CASES) {
      if (row.heldOut || row.control !== null) continue;
      const law = v1bFacetLaw(row.facet, CONDITIONS);
      const radius = startRadius(row);
      if (row.kind === "steady") {
        // summary.txt's static line: "n facet | ref s  alphaHK(s)  kin.share | ...", printed to 7 significant digits.
        const line = lines.find((text) => new RegExp(`^\\s*${row.idNumber} ${row.facet} \\| 0\\.`).test(text)) as string;
        const printed = (line.split("|")[1] as string).trim().split(/\s+/).map(Number);
        const reference = v1bStaticReference(radius, law, CONDITIONS);
        expect(Math.abs(reference.surface - (printed[0] as number)), row.id).toBeLessThanOrEqual(5e-10);
        expect(Math.abs(reference.kineticShare - (printed[2] as number)), row.id).toBeLessThanOrEqual(5e-5);
        // Independent: the same root by Newton's method, to an ulp or two.
        const independent = newtonSurface(radius, m1Law(row.facet).coefficient, m1Law(row.facet).derivative);
        expect(Math.abs(reference.surface / independent - 1), row.id).toBeLessThan(1e-14);
        const check = check10References(
          [{ label: "s*", s: reference.surface, residual: (s) => v1bSurfaceResidual(s, radius, law, physics, SIGMA) }],
          null,
        );
        expect(check.passed, check.detail).toBe(true);
        staticRows++;
      } else {
        // summary.txt's growth reference line: "reference t <t> s, s(R0) <s0>, s(1.5 R0) <s1>; ...".
        const index = lines.findIndex((text) => new RegExp(`^\\s*${row.idNumber} ${row.facet} \\|  \\+`).test(text));
        const detail = /reference t ([\d.]+) s, s\(R0\) ([\d.]+), s\(1\.5 R0\) ([\d.]+);/.exec(lines[index + 1] as string) as RegExpExecArray;
        const reference = v1bGrowthReference(radius, 1.5 * radius, law, CONDITIONS);
        expect(Math.abs(reference.timeS / Number(detail[1]) - 1), row.id).toBeLessThan(1e-10);
        expect(Math.abs(reference.startRoot.s - Number(detail[2])), row.id).toBeLessThanOrEqual(5e-10);
        expect(Math.abs(reference.targetRoot.s - Number(detail[3])), row.id).toBeLessThanOrEqual(5e-10);
        const residualAt = (radiusM: number) => (s: number) => v1bSurfaceResidual(s, radiusM, law, physics, SIGMA);
        const check = check10References(
          [reference.startRoot, reference.targetRoot, ...reference.nodeRoots].map((root, k) => ({ label: `root ${k}`, s: root.s, residual: residualAt(root.radiusM) })),
          { timeS: reference.timeS, substitutionTimeS: reference.substitutionTimeS },
        );
        expect(check.passed, check.detail).toBe(true);
        expect(check.value as number).toBeLessThanOrEqual(1e-12);
        growthRows++;
      }
    }
    expect([staticRows, growthRows]).toEqual([6, 6]);
  });

  it("matches the M1 growth reference to the sphere's growth integrated in time by RK4 within 1e-10", () => {
    const row = V1B_CASES.find((entry) => entry.id === "v1bg-8-basal") as V1bCase;
    const start = startRadius(row);
    for (const facet of FACETS) {
      const law = m1Law(facet);
      const velocity = (radius: number): number => {
        const s = newtonSurface(radius, law.coefficient, law.derivative);
        return vKin(T) * law.coefficient(s) * s;
      };
      const duration = v1bGrowthReference(start, 1.5 * start, v1bFacetLaw(facet, CONDITIONS), CONDITIONS).timeS;
      const steps = 2000;
      const dt = duration / steps;
      let radius = start;
      for (let step = 0; step < steps; step++) {
        const k1 = velocity(radius);
        const k2 = velocity(radius + 0.5 * dt * k1);
        const k3 = velocity(radius + 0.5 * dt * k2);
        const k4 = velocity(radius + dt * k3);
        radius += (dt * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
      }
      expect(Math.abs(radius / (1.5 * start) - 1), facet).toBeLessThan(1e-10);
    }
  });

  it("check 10 fails on a root moved off its adjacent doubles and on quadratures that disagree", () => {
    const law = v1bFacetLaw("basal", CONDITIONS);
    const physics = referencePhysics(CONDITIONS);
    const reference = v1bStaticReference(5.6e-6, law, CONDITIONS);
    const residual = (s: number): number => v1bSurfaceResidual(s, 5.6e-6, law, physics, SIGMA);
    expect(check10References([{ label: "s*", s: reference.surface, residual }], null).passed).toBe(true);
    expect(check10References([{ label: "moved", s: reference.surface * (1 + 1e-12), residual }], null).passed).toBe(false);
    expect(check10References([{ label: "moved", s: reference.surface * (1 - 1e-12), residual }], null).passed).toBe(false);
    expect(check10References([{ label: "s*", s: reference.surface, residual }], { timeS: 1, substitutionTimeS: 1 + 2e-12 }).passed).toBe(false);
    expect(check10References([{ label: "s*", s: reference.surface, residual }], { timeS: 1, substitutionTimeS: 1 + 5e-13 }).passed).toBe(true);
    expect(check10References([], null).passed).toBe(false);
  });
});

describe("V1b closure copy (V1b items 2 and 8, check 3)", () => {
  it("solves the surface value to the solver's own double, with core's alphaHK called unprepared", () => {
    const physics = axiPhysics(CONDITIONS);
    let positive = 0;
    for (const facet of FACETS) {
      const arm = { kind: "uniform-facet", facet, set: "M1" } as const;
      const law = facetLaw(arm, T);
      for (const sigmaP of [-0.001, 0, 1e-7, 1e-4, 1e-3, 0.002, 0.005, 0.0099, 0.01, 0.0137]) {
        for (const factor of [1, 1.2, Math.SQRT2]) {
          for (const half of [0.35e-6 / 2, 0.0875e-6]) {
            const copy = harnessSurfaceValue(arm, T, sigmaP, factor, half, physics.kineticLengthM);
            const solver = surfaceValue(law, sigmaP, factor, half, physics.kineticLengthM);
            expect(copy, `${facet} ${sigmaP} ${factor} ${half}`).toBe(solver);
            if (sigmaP > 0) {
              // In (0, sigma_P]; far below sigma0 (sigma_P 1e-7, 1e-4) alphaHK is too small to move s_P off sigma_P.
              expect(copy).toBeGreaterThan(0);
              expect(copy).toBeLessThanOrEqual(sigmaP);
              if (sigmaP >= 1e-3) expect(copy).toBeLessThan(sigmaP);
              positive++;
            } else {
              expect(copy).toBe(0);
            }
          }
        }
      }
    }
    expect(positive).toBe(96);
  });

  it("rebuilds the solver's A_G bit for bit at each converged field of v1bs-8-basal and reads its outer measure", () => {
    const registered = V1B_CASES.find((row) => row.id === "v1bs-8-basal") as V1bCase;
    const solved = solveV1bSteadyCase(registered);
    const grid = harnessGrid({ cellSizeM: registered.cellSizeM, ...registered.grid });
    const cells: Array<[number, number]> = [];
    for (let j = 0; j < solved.grid.nz; j++) for (let i = 0; i < solved.grid.nr; i++) if (solved.filled[i + solved.grid.nr * j] === 1) cells.push([i, j]);
    const occupancy = harnessOccupancy(grid, cells);
    const physics = harnessPhysics(T, P);
    expect(solved.result.solves.map((solve) => solve.start)).toEqual(["zero", "constant-arm"]);
    for (const solve of solved.result.solves) {
      const result = solve.result as NewtonResult;
      expect(result.method).toBe("newton");
      expect(result.converged).toBe(true);
      const copy = harnessOperator(grid, occupancy, physics, registered.arm, registered.outer, SIGMA, { tempC: T, u: result.u });
      for (const name of ["diag", "offW", "offE", "offS", "offN", "crystalG", "outerG", "rhs", "areaFactor"] as const) {
        const mine = copy[name];
        const theirs = result.operator[name];
        let differing = 0;
        for (let p = 0; p < mine.length; p++) if (mine[p] !== theirs[p]) differing++;
        expect(differing, `${solve.start} ${name}`).toBe(0);
      }
      let differingSurface = 0;
      let least = Infinity;
      let most = 0;
      for (let p = 0; p < copy.n; p++) {
        if (copy.surface![p] !== result.surface[p] || copy.coefficient![p] !== result.coefficient[p]) differingSurface++;
        if (copy.crystalFaces[p] !== 0 && copy.active[p] === 1) {
          least = Math.min(least, copy.coefficient![p]!);
          most = Math.max(most, copy.coefficient![p]!);
        }
      }
      expect(differingSurface, solve.start).toBe(0);
      // Not a constant coefficient: the closure moves alphaHK from cell to cell (summary.txt: max/min 1.1525).
      expect(most / least).toBeGreaterThan(1.05);
      const residual = harnessResidual(copy, result.u);
      expect(residual.scaledResidualNorm / residual.scaledRhsNorm).toBe(result.relativeScaledResidual);
      expect(residual.scaledResidualNorm).toBeLessThanOrEqual(V1B_OUTER_LIMIT * residual.scaledRhsNorm);
      expect(harnessFluxTotals(copy, result.u).uptake).toBe(result.uptake);
    }
  });
});

describe("V1b check 11 (the 46 V1-V3 rows reproduce their committed fields)", () => {
  const ids = AXI_CASES.map((row) => row.id);
  const digest = (text: string): { sha256: string; bytes: number } => ({ sha256: createHash("sha256").update(text).digest("hex"), bytes: 8 * text.length });
  const regression = (): { committed: Map<string, { sha256: string; bytes: number }>; rerun: Map<string, { recorded: { sha256: string; bytes: number } | null; file: { sha256: string; bytes: number } | null }> } => ({
    committed: new Map(ids.map((id) => [id, digest(id)])),
    rerun: new Map(ids.map((id) => [id, { recorded: digest(id), file: digest(id) }])),
  });

  it("passes only when all 46 re-run fields equal the committed ones, and names each problem", () => {
    expect(check11Regression(ids, regression())).toMatchObject({ passed: true, equal: 46, registeredRows: 46, problems: [], unregistered: [] });
    const differs = regression();
    differs.rerun.set("v1s-16-a1", { recorded: digest("other"), file: digest("other") });
    expect(check11Regression(ids, differs)).toMatchObject({ passed: false, equal: 45 });
    expect(check11Regression(ids, differs).problems[0]).toMatch(/^v1s-16-a1: re-run field .* differs from the committed/);
    const missing = regression();
    missing.rerun.delete("v3p-160-pa");
    expect(check11Regression(ids, missing).problems).toEqual(["v3p-160-pa: not in the regression directory"]);
    const noFile = regression();
    noFile.rerun.set("v2o-8", { recorded: digest("v2o-8"), file: null });
    expect(check11Regression(ids, noFile).problems).toEqual(["v2o-8: the re-run field file is missing"]);
    const edited = regression();
    edited.rerun.set("v1g-32-a0p1", { recorded: digest("v1g-32-a0p1"), file: digest("edited bytes") });
    expect(check11Regression(ids, edited).problems).toEqual(["v1g-32-a0p1: the re-run field file is not the one its row records"]);
    const uncommitted = regression();
    uncommitted.committed.delete("v1r-4");
    expect(check11Regression(ids, uncommitted).problems).toEqual(["v1r-4: no committed row record"]);
    // A stray row in the regression directory is reported, not failed.
    const stray = regression();
    stray.rerun.set("v1bs-8-basal", { recorded: digest("x"), file: digest("x") });
    expect(check11Regression(ids, stray)).toMatchObject({ passed: true, unregistered: ["v1bs-8-basal"] });
  });

  it("has 46 committed V1-V3 row records to compare with, one per registered row, each with its field digest", () => {
    const directory = `${REPO_ROOT}evidence/phase10-axisymmetric-v1/rows/`;
    const committed = AXI_CASES.map((row) => JSON.parse(readFileSync(`${directory}${row.id}.row.json`, "utf8")) as { id: string; field: { sha256: string; bytes: number } });
    expect(committed.map((record) => record.id)).toEqual(ids);
    for (const record of committed) {
      expect(record.field.sha256, record.id).toMatch(/^[0-9a-f]{64}$/);
      expect(record.field.bytes, record.id).toBeGreaterThan(0);
    }
  });
});

// The V1b pipeline on a synthetic roster: the same producer and table, 4 cells per radius.
const V1B_SMALL = 4;

function syntheticV1b(id: string, family: V1bCase["family"], facet: AxiFacet, overrides: Partial<V1bCase> = {}): V1bCase {
  const growing = family === "v1bg" || family === "v1bhg";
  const rcCells = growing ? 1.5 * V1B_SMALL : V1B_SMALL;
  const core = Math.ceil(rcCells) + coreMarginCells(rcCells);
  const rc = (growing ? 1.5 : 1) * R;
  const control = family === "v1bc";
  return {
    id,
    set: "v1b",
    family,
    kind: growing ? "growth" : "steady",
    facet,
    heldOut: false,
    arm: control ? { kind: "constant", alphaHK: alphaHK(facet, T, SIGMA, "M1") } : { kind: "uniform-facet", facet, set: "M1" },
    starts: growing ? null : control ? ["zero", "minus-sigma-infinity"] : ["zero", "constant-arm"],
    cellSizeM: R / V1B_SMALL,
    idNumber: V1B_SMALL,
    rcM: rc,
    body: { kind: "sphere", radiusCells: V1B_SMALL },
    grid: { coreCellsR: core, coreCellsZ: core, extentRM: 200 * rc, extentZM: 200 * rc },
    outer: { side: "monopole", top: "monopole" },
    farField: { kind: "monopole", extentOverRc: 200 },
    reference: growing ? { kind: "v1b-growth-time", facet } : { kind: "v1b-sphere", facet },
    total: growing ? "time-to-size" : "capacitance",
    mark: null,
    control: control ? { kind: "sigma-inf-coefficient-beyond", beyond: 0.02 } : null,
    probe: null,
    checks: growing ? [1, 2, 3, 7, 8, 10] : [1, 2, 3, 4, 5, 7, 10],
    description: `synthetic ${id}`,
    ...overrides,
  };
}

const SYNTHETIC_V1B: V1bRoster = {
  cases: [
    syntheticV1b("syn-v1bs-basal", "v1bs", "basal", { mark: { bound: 0.05 } }),
    syntheticV1b("syn-v1bc-basal", "v1bc", "basal"),
    syntheticV1b("syn-v1bg-prism", "v1bg", "prism", { mark: { bound: 0.2 } }),
  ],
  forecasts: [
    { id: "S4", statement: "the static row within 5%", rule: { kind: "error-within", rows: ["syn-v1bs-basal"], bound: 0.05 } },
    { id: "S5", statement: "the growing row slow by 0% to 30%", rule: { kind: "error-ranges", ranges: [{ row: "syn-v1bg-prism", low: 0, high: 0.3 }] } },
    { id: "S6", statement: "every Newton solve within 10 steps", rule: { kind: "newton-steps-within", rows: ["syn-v1bs-basal", "syn-v1bg-prism"], steps: 10 } },
  ],
};

/** The producer path of `main.ts rows --set v1b`, without the files: row record plus field, through JSON. */
function produceV1b(row: V1bCase): V1bRowInput {
  const began = performance.now();
  const solved = row.kind === "growth" ? solveV1bGrowthCase(row) : solveV1bSteadyCase(row);
  const arrays = row.kind === "growth" ? v1bGrowthFieldArrays(solved as ReturnType<typeof solveV1bGrowthCase>) : v1bFieldArrays(solved as ReturnType<typeof solveV1bSteadyCase>);
  const bytes = encode(arrays);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const field = { file: `${row.id}.field.f64`, bytes: bytes.length, sha256, layout: arrays.map((array) => ({ name: array.name, length: array.data.length })) };
  const record =
    row.kind === "growth"
      ? assembleV1bGrowthRow(solved as ReturnType<typeof solveV1bGrowthCase>, field, RUN((performance.now() - began) / 1000))
      : assembleV1bSteadyRow(solved as ReturnType<typeof solveV1bSteadyCase>, field, RUN((performance.now() - began) / 1000));
  return {
    row: JSON.parse(JSON.stringify(record)) as V1bSteadyRow | V1bGrowthRow,
    field: { sha256, bytes: bytes.length, arrays: new Map(arrays.map((array) => [array.name, array.data])) },
  };
}

/** Check 11's input with every V1-V3 row equal to its committed digest. */
function equalRegression(): RegressionInput {
  const digest = (id: string): { sha256: string; bytes: number } => ({ sha256: createHash("sha256").update(id).digest("hex"), bytes: 64 });
  return {
    committed: new Map(AXI_CASES.map((row) => [row.id, digest(row.id)])),
    rerun: new Map(AXI_CASES.map((row) => [row.id, { recorded: digest(row.id), file: digest(row.id) }])),
  };
}

describe("V1b table over a synthetic roster (V1b protocol items 5 to 8)", () => {
  const rows = new Map(SYNTHETIC_V1B.cases.map((row) => [row.id, produceV1b(row)]));
  const flux = 4 * Math.PI * diffusivity(P) * cSat(T) * SIGMA;
  const volumeOf = (row: V1bSteadyRow | V1bGrowthRow, cells: ReadonlyArray<readonly [number, number]>): number => {
    const { re, ze } = row.grid;
    let half = 0;
    for (const [i, j] of cells) half += Math.PI * (re[i + 1]! ** 2 - re[i]! ** 2) * (ze[j + 1]! - ze[j]!);
    return half;
  };
  /** Item 5's static total at radius R written out here: R (sigma_inf - s*) / sigma_inf with s* by Newton's method. */
  const staticTotal = (radius: number, facet: AxiFacet): number => {
    const law = m1Law(facet);
    return (radius * (SIGMA - newtonSurface(radius, law.coefficient, law.derivative))) / SIGMA;
  };

  it("assembles, recomputing every error, check, mark, control and forecast from the rows", () => {
    const table = assembleV1bTable(rows, equalRegression(), SYNTHETIC_V1B);
    expect(table.label).toBe(V1B_LABEL);
    expect(table.rows.map((row) => row.id)).toEqual(SYNTHETIC_V1B.cases.map((row) => row.id));
    for (const row of table.rows) {
      expect(row.status, row.id).toBe("scored");
      expect(row.checksPassed, `${row.id}: ${JSON.stringify(row.checks)}`).toBe(true);
    }
    const byId = new Map(table.rows.map((row) => [row.id, row]));
    // The static uniform-facet row: capacitance from the zero start's uptake over item 5's total at R_eq.
    const steadyRow = rows.get("syn-v1bs-basal")!.row as V1bSteadyRow;
    const radius = Math.cbrt((3 * 2 * volumeOf(steadyRow, steadyRow.filledCells)) / (4 * Math.PI));
    const capacitance = (2 * steadyRow.solves[0]!.uptakeHalf) / flux;
    const staticError = capacitance / staticTotal(radius, "basal") - 1;
    expect(Math.abs((byId.get("syn-v1bs-basal")!.error as number) - staticError)).toBeLessThan(1e-12);
    expect(byId.get("syn-v1bs-basal")!.mark).toEqual({ bound: 0.05, met: Math.abs(staticError) <= 0.05 });
    expect(byId.get("syn-v1bs-basal")!.mark!.met).toBe(true);
    expect(byId.get("syn-v1bs-basal")!.solves.map((solve) => [solve.start, solve.method])).toEqual([["zero", "newton"], ["constant-arm", "newton"]]);
    expect(byId.get("syn-v1bs-basal")!.constantArmStart!.alphaHK).toBe(alphaHK("basal", T, SIGMA, "M1"));
    // The control: the constant arm at alphaHK(sigma_inf) against the same reference, beyond 2%.
    const controlRow = rows.get("syn-v1bc-basal")!.row as V1bSteadyRow;
    const controlError = (2 * controlRow.solves[0]!.uptakeHalf) / flux / staticTotal(radius, "basal") - 1;
    expect(Math.abs((byId.get("syn-v1bc-basal")!.error as number) - controlError)).toBeLessThan(1e-12);
    expect(controlError).toBeGreaterThan(0.02);
    expect(byId.get("syn-v1bc-basal")!.control!.failsAsRequired).toBe(true);
    expect(byId.get("syn-v1bc-basal")!.solves.map((solve) => [solve.start, solve.method])).toEqual([["zero", "pcg"], ["minus-sigma-infinity", "pcg"]]);
    // The growing row: time to size from the final state over t(1.5 R0) integrated here by Simpson's rule in R.
    const growthRow = rows.get("syn-v1bg-prism")!.row as V1bGrowthRow;
    const growth = byId.get("syn-v1bg-prism")!.growth!;
    const startHalf = volumeOf(growthRow, growthRow.startFilledCells);
    const r0 = Math.cbrt((3 * 2 * startHalf) / (4 * Math.PI));
    const law = m1Law("prism");
    const inverseVelocity = (radiusM: number): number => {
      const s = newtonSurface(radiusM, law.coefficient, law.derivative);
      return 1 / (vKin(T) * law.coefficient(s) * s);
    };
    const intervals = 2000;
    const width = (0.5 * r0) / intervals;
    let simpson = inverseVelocity(r0) + inverseVelocity(1.5 * r0);
    for (let k = 1; k < intervals; k++) simpson += (k % 2 === 1 ? 4 : 2) * inverseVelocity(r0 + k * width);
    simpson *= width / 3;
    expect(Math.abs(growth.referenceS / simpson - 1)).toBeLessThan(1e-10);
    const fills = rows.get("syn-v1bg-prism")!.field!.arrays.get("fill")!;
    let partialHalf = 0;
    fills.forEach((f, p) => {
      if (f !== 0) partialHalf += f * volumeOf(growthRow, [[p % growthRow.grid.nr, Math.floor(p / growthRow.grid.nr)]]);
    });
    const last = growthRow.growth.events[growthRow.growth.events.length - 1]!;
    const target = 1.5 * r0;
    const time = last.timeS + ((4 / 3) * Math.PI * target ** 3 / 2 - (volumeOf(growthRow, growthRow.filledCells) + partialHalf)) / (last.solve.uptakeHalf / C_ICE);
    expect(Math.abs((growth.timeToSizeS as number) / time - 1)).toBeLessThan(1e-12);
    expect(Math.abs((byId.get("syn-v1bg-prism")!.error as number) - (time / simpson - 1))).toBeLessThan(1e-9);
    expect(growth.compactness.compact).toBe(true);
    expect(byId.get("syn-v1bg-prism")!.mark!.met).toBe(true);
    expect(growth.newtonSteps.total).toBe(growthRow.growth.events.reduce((sum, event) => sum + event.solve.newtonSteps, 0));
    expect(byId.get("syn-v1bg-prism")!.newtonStepsMax).toBe(Math.max(...growthRow.growth.events.map((event) => event.solve.newtonSteps)));
    expect(growthRow.growth.events.length).toBeGreaterThan(1);
    // Check 3 on a growing row states that its earlier solves are read from the record.
    expect(byId.get("syn-v1bg-prism")!.checks.find((check) => check.check === 3)!.detail).toMatch(/limit: only the final solve is recomputed/);
    // Verdict, check 11 and forecasts.
    expect(table.regression).toMatchObject({ passed: true, equal: 46 });
    expect(table.verdict.met).toBe(true);
    expect(table.verdict.controls).toEqual([{ id: "syn-v1bc-basal", error: byId.get("syn-v1bc-basal")!.error, failsAsRequired: true }]);
    expect(table.verdict.controlsExecutedBySuite).toHaveLength(2);
    expect(table.forecasts.map((mark) => [mark.id, mark.outcome])).toEqual([
      ["S4", "hit"],
      ["S5", "hit"],
      ["S6", "hit"],
    ]);
    expect(table.firstOrderCoefficients).toEqual([
      { facet: "prism", rows: [{ id: "syn-v1bg-prism", cells: 4, status: "scored", error: byId.get("syn-v1bg-prism")!.error, coefficient: 4 * byId.get("syn-v1bg-prism")!.error! }] },
    ]);
  });

  it("refuses to assemble while a row, a field or the regression comparison is missing, or while check 11 fails", () => {
    const withoutRow = new Map(rows);
    withoutRow.delete("syn-v1bc-basal");
    expect(() => assembleV1bTable(withoutRow, equalRegression(), SYNTHETIC_V1B)).toThrow(/refusing to assemble the V1b table: 1 registered row\(s\) missing \(syn-v1bc-basal\)/);
    const stray = new Map(rows);
    stray.set("v1bs-8-basal", rows.get("syn-v1bs-basal") as V1bRowInput);
    expect(() => assembleV1bTable(stray, equalRegression(), SYNTHETIC_V1B)).toThrow(/unregistered rows present \(v1bs-8-basal\)/);
    expect(() => assembleV1bTable(rows, null, SYNTHETIC_V1B)).toThrow(/the regression comparison \(check 11\) is missing/);
    const differing = equalRegression();
    (differing.rerun as Map<string, unknown>).set("v1s-8-pa", { recorded: { sha256: "0".repeat(64), bytes: 64 }, file: { sha256: "0".repeat(64), bytes: 64 } });
    expect(() => assembleV1bTable(rows, differing, SYNTHETIC_V1B)).toThrow(/check 11 does not hold \(45 of 46 V1-V3 rows/);
    const withoutField = new Map(rows);
    withoutField.set("syn-v1bs-basal", { ...(rows.get("syn-v1bs-basal") as V1bRowInput), field: null });
    expect(() => assembleV1bTable(withoutField, equalRegression(), SYNTHETIC_V1B)).toThrow(/field file is missing/);
    // The registered table refuses with nothing produced, naming all twenty rows.
    expect(() => assembleV1bTable(new Map(), equalRegression())).toThrow(/20 registered row\(s\) missing/);
  });

  it("refuses a row whose second start is not the registered constant arm, and fails check 3 on a forged uptake", () => {
    const input = rows.get("syn-v1bs-basal") as V1bRowInput;
    const row = input.row as V1bSteadyRow;
    const score = (edited: V1bSteadyRow) => {
      const altered = new Map(rows);
      altered.set("syn-v1bs-basal", { ...input, row: edited });
      return assembleV1bTable(altered, equalRegression(), SYNTHETIC_V1B);
    };
    const second = row.constantArmStart!;
    const wrongArm = score({ ...row, constantArmStart: { ...second, arm: { kind: "constant", alphaHK: 2 * second.arm.alphaHK } } });
    expect(wrongArm.rows[0]!.status).toBe("refused");
    expect(wrongArm.rows[0]!.refusal).toMatch(/second start is not the constant arm/);
    expect(wrongArm.verdict.met).toBe(false);
    const swapped = score({ ...row, solves: [row.solves[1]!, row.solves[0]!] });
    expect(swapped.rows[0]!.refusal).toMatch(/solves are not the registered starts/);
    // Forged consistently, an uptake passes the row's own arithmetic and fails check 3.
    const forgedUptake = 1.01 * row.totals.uptakeHalf;
    const solves = row.solves.map((solve, index) => (index === 0 ? { ...solve, uptakeHalf: forgedUptake } : solve));
    const forged = score({ ...row, solves, totals: { ...row.totals, uptakeHalf: forgedUptake, total: 1.01 * row.totals.total } });
    expect(forged.rows[0]!.status).toBe("scored");
    expect(forged.rows[0]!.checks.find((check) => check.check === 3)!.passed).toBe(false);
    expect(forged.verdict.met).toBe(false);
    // A solve recorded as failing leaves the row not scored and outside every forecast that names it.
    const failed = score({ ...row, solves: row.solves.map((solve) => ({ ...solve, converged: false, failure: "newton-step-limit" })) });
    expect(failed.rows[0]!.status).toBe("not-converged");
    expect(failed.forecasts.find((mark) => mark.id === "S4")!.outcome).toBe("miss");
    expect(failed.forecasts.find((mark) => mark.id === "S6")!.outcome).toBe("miss");
    expect(failed.verdict.rowsNotScored).toEqual(["syn-v1bs-basal"]);
  });

  it("fails check 3 on a growing row when an event's own record breaks the outer test, whatever its converged flag", () => {
    const input = rows.get("syn-v1bg-prism") as V1bRowInput;
    const row = input.row as V1bGrowthRow;
    const events = row.growth.events;
    expect(events.length).toBeGreaterThan(1);
    // The produced record meets item 3's bounds at every event, read here against the registered numbers.
    for (const event of events) {
      expect(event.solve.converged, `event ${event.index}`).toBe(true);
      expect(event.solve.relativeScaledResidual, `event ${event.index}`).toBeLessThanOrEqual(1e-11);
      expect(event.solve.balance, `event ${event.index}`).toBeLessThanOrEqual(1e-9);
      expect(Number.isFinite(event.solve.uptakeErrorBound), `event ${event.index}`).toBe(true);
    }
    const check3Of = (table: ReturnType<typeof assembleV1bTable>) => table.rows.find((entry) => entry.id === "syn-v1bg-prism")!.checks.find((check) => check.check === 3)!;
    const unedited = check3Of(assembleV1bTable(rows, equalRegression(), SYNTHETIC_V1B));
    expect(unedited.passed).toBe(true);
    expect(unedited.detail).toMatch(new RegExp(`every event's record tested \\(${events.length} solve\\(s\\).*\\): all hold`));
    const edit = (index: number, solve: Partial<V1bGrowthRow["growth"]["events"][number]["solve"]>) => {
      const edited = events.map((event, at) => (at === index ? { ...event, solve: { ...event.solve, ...solve } } : event));
      const altered = new Map(rows);
      altered.set("syn-v1bg-prism", { ...input, row: { ...row, growth: { ...row.growth, events: edited } } });
      return assembleV1bTable(altered, equalRegression(), SYNTHETIC_V1B);
    };
    // Each edit keeps every converged flag, so the row is still scored and its final field still
    // passes the recomputation; only the event's recorded numbers break item 3's bounds.
    const cases: Array<[number, Partial<V1bGrowthRow["growth"]["events"][number]["solve"]>]> = [
      [0, { relativeScaledResidual: 2e-11 }],
      [0, { balance: 2e-9 }],
      [0, { uptakeErrorBound: Number.NaN }],
      [events.length - 1, { relativeScaledResidual: 2e-11 }],
    ];
    for (const [index, solve] of cases) {
      const table = edit(index, solve);
      const scored = table.rows.find((entry) => entry.id === "syn-v1bg-prism")!;
      expect(scored.status, JSON.stringify(solve)).toBe("scored");
      const check3 = check3Of(table);
      expect(check3.passed, JSON.stringify(solve)).toBe(false);
      expect(check3.detail).toMatch(new RegExp(`1 FAIL \\(event ${index}: reported converged true`));
      expect(table.verdict.rowsFailingChecks).toEqual(["syn-v1bg-prism"]);
      expect(table.verdict.met).toBe(false);
    }
  });

  it("marks the Newton-step forecast from the largest step count, and the error ranges inclusively", () => {
    const table = assembleV1bTable(rows, equalRegression(), {
      ...SYNTHETIC_V1B,
      forecasts: [
        { id: "S7", statement: "within the largest step count seen", rule: { kind: "newton-steps-within", rows: ["syn-v1bs-basal"], steps: 0 } },
        { id: "S8", statement: "a range ending at the error", rule: { kind: "error-ranges", ranges: [{ row: "syn-v1bg-prism", low: -1, high: 0 }] } },
      ],
    });
    const steps = table.rows.find((row) => row.id === "syn-v1bs-basal")!.newtonStepsMax as number;
    expect(steps).toBeGreaterThan(1);
    expect(table.forecasts.find((mark) => mark.id === "S7")!.outcome).toBe("miss");
    expect(table.forecasts.find((mark) => mark.id === "S7")!.detail).toMatch(new RegExp(`largest ${steps} steps`));
    expect(table.forecasts.find((mark) => mark.id === "S8")!.outcome).toBe("miss");
  });
});

// =============================================================================================
// WP4 V4 protocol (registered 2026-12-01): the roster and its scratch values re-read from the
// committed probe and extension records, item 5's measures (reproducing the probe's own records of
// its crystals), the harness's classifier and closure copies (checks 3, 7 and 12), check 13, the
// verdict, F9 and the forecasts on constructed records, the table's refusals (item 10), and the
// pipeline over a cheap synthetic roster. No held-out row runs here.

/** The thirteen ids of V4 item 4, transcribed here independently of cases.ts. */
const V4_REGISTERED_IDS = [
  ...["0p4", "0p2", "0p1", "0p05"].map((tag) => `v4t-${tag}`),
  ...["0p4", "0p2", "0p1", "0p05"].map((tag) => `v4u-${tag}`),
  ...["0p4", "0p2", "0p1", "0p05"].map((tag) => `v4k-${tag}`),
  "v4d-0p1",
];
const V4_T = -5;
const V4_P = 101325;
const V4_SIGMA = 0.01;

/** The committed scratch records, read once. */
const v4Records = new Map<string, Record<string, unknown>>();
function v4Record(file: string): Record<string, unknown> {
  let record = v4Records.get(file);
  if (record === undefined) {
    record = JSON.parse(readFileSync(`${REPO_ROOT}${file}`, "utf8")) as Record<string, unknown>;
    v4Records.set(file, record);
  }
  return record;
}

function v4ScratchMap(): Map<string, unknown> {
  return new Map(v4ScratchFiles().map((file) => [file, v4Record(file)]));
}

describe("V4 roster (V4 protocol items 2 and 4, item 6's rules, item 7's forecasts)", () => {
  it("registers exactly the thirteen rows with item 2's grids, start cylinder, arms, checks and held-out rows", () => {
    expect(V4_CASES.map((row) => row.id)).toEqual(V4_REGISTERED_IDS);
    const cores: Record<string, readonly [number, number, number, number]> = {
      "0p4": [4e-7, 16, 26, 6375],
      "0p2": [2e-7, 32, 52, 11781],
      "0p1": [1e-7, 64, 104, 24564],
      "0p05": [5e-8, 128, 208, 60401],
    };
    for (const row of V4_CASES) {
      const domain = row.family === "v4d";
      const [h, coreR, coreZ, n] = domain ? [1e-7, 80, 120, 32361] : (cores[row.cellTag] as readonly [number, number, number, number]);
      expect(row.cellSizeM, row.id).toBe(h);
      expect(row.grid, row.id).toEqual({ coreCellsR: coreR, coreCellsZ: coreZ, extentRM: domain ? 2.4e-3 : 1.2e-3, extentZM: domain ? 2.4e-3 : 1.2e-3 });
      // Item 2: n is 6,375, 11,781, 24,564 and 60,401; v4d-0p1 32,361.
      const grid = makeAxiGrid({ cellSizeM: h, ...row.grid });
      expect(grid.nr * grid.nz, row.id).toBe(n);
      // The start cylinder of radius 2 um and half-length 4 um: 5 x 10 cells at 0.4 um, 40 x 80 at 0.05 um.
      expect(row.body, row.id).toEqual({ kind: "disc", radiusCells: Math.round(2e-6 / h), halfThicknessCells: Math.round(4e-6 / h) });
      const start = fillByCentre(grid, (r, z) => r < 2e-6 / h && z < 4e-6 / h);
      expect(start.reduce((sum, value) => sum + value, 0), row.id).toBe(Math.round(2e-6 / h) * Math.round(4e-6 / h));
      expect(nominalCells(row.body, row.grid.coreCellsR, row.grid.coreCellsZ).length, row.id).toBe(Math.round(2e-6 / h) * Math.round(4e-6 / h));
      expect(row.outer, row.id).toEqual({ side: "monopole", top: "monopole" });
      expect(row.endTimeS, row.id).toBe(8);
      expect(row.readoutTimesS, row.id).toEqual([4]);
      const arms = {
        v4t: { kind: "top-terrace", set: "M1" },
        v4d: { kind: "top-terrace", set: "M1" },
        v4u: { kind: "uniform-facet", facet: "basal", set: "M1" },
        v4k: { kind: "constant", alphaHK: 0.1 },
      };
      expect(row.arm, row.id).toEqual(arms[row.family]);
      expect(row.checks, row.id).toEqual(row.family === "v4t" || row.family === "v4d" ? [1, 2, 3, 5, 7, 8, 12, 13] : [1, 2, 3, 7, 8, 13]);
      expect(row.coreMarginM, row.id).toBe(row.family === "v4u" ? 2e-6 : 3e-6);
      expect(row.fixedShapeSplits, row.id).toEqual(row.family === "v4t" ? [2, 4] : []);
      // Held out: v4t-0p05 past 4 s, v4u-0p05, v4k-0p05 and v4d-0p1.
      const heldOut = ["v4t-0p05", "v4u-0p05", "v4k-0p05", "v4d-0p1"].includes(row.id);
      expect(row.heldOut, row.id).toBe(heldOut);
      expect(row.probeKnownTimesS, row.id).toEqual(row.id === "v4t-0p05" ? [4] : heldOut ? [] : [4, 8]);
    }
    expect(V4_ROSTER.verdict).toMatchObject({ fine: "v4t-0p05", coarse: "v4t-0p1", measures: ["L", "R0", "D"], fraction: 0.05, preconditionRows: ["v4t-0p1", "v4t-0p05"] });
    expect(V4_ROSTER.verdict.control).toEqual({ fine: "v4k-0p05", coarse: "v4k-0p1", measures: ["L", "R0", "L-4um", "R0-2um"], fraction: 0.05 });
    expect(V4_ROSTER.verdict.domain).toEqual({ row: "v4d-0p1", against: "v4t-0p1" });
    expect(V4_ROSTER.f9).toMatchObject({ measure: "D", fine: "v4t-0p05", middle: "v4t-0p1", coarse: "v4t-0p2", fraction: 0.05 });
    expect(V4_ROSTER.forecasts.map((forecast) => forecast.id)).toEqual(["F39", "F40", "F41", "F42", "F43", "F44", "F45"]);
  });

  it("selects rows --only by comma-separated prefixes in the list's order, as item 10's four processes name them", () => {
    const ids = (only?: string) => v4Selection(only).map((row) => row.id);
    expect(ids()).toEqual(V4_REGISTERED_IDS);
    expect(ids("v4t-0p05")).toEqual(["v4t-0p05"]);
    expect(ids("v4k-0p05,v4d-0p1")).toEqual(["v4k-0p05", "v4d-0p1"]);
    const nine = "v4t-0p1,v4t-0p4,v4t-0p2,v4u-0p4,v4u-0p2,v4u-0p1,v4k-0p4,v4k-0p2,v4k-0p1";
    expect(ids(nine)).toEqual(nine.split(","));
    // A prefix naming several rows takes them in the roster's order; a row named twice runs once.
    expect(ids("v4u,v4u-0p1")).toEqual(["v4u-0p4", "v4u-0p2", "v4u-0p1", "v4u-0p05"]);
    expect(() => ids("v4x")).toThrow(/no registered V4 row starts with "v4x"/);
    expect(() => ids("v4t-0p1,")).toThrow(/non-empty prefixes/);
  });

  it("holds the probe's and the extension's values exactly as the committed records hold them, with the registered scratch runs", () => {
    let values = 0;
    for (const row of V4_CASES) {
      for (const value of row.probe) {
        const record = v4Record(value.file);
        let shape: unknown = record;
        for (const key of value.path) shape = (shape as Record<string, unknown>)[key];
        const committed = shape as Record<string, number>;
        for (const key of ["halfLengthM", "equatorRadiusM", "hollowDepthM", "volumeM3"] as const) {
          expect(Object.is(committed[key], value[key]), `${row.id} ${value.timeS} s ${key}`).toBe(true);
        }
        // The record ran this row's case: its cell size, core, extent, start and conditions.
        const options = record["options"] as Record<string, number>;
        expect(options["cellSizeM"], row.id).toBe(row.cellSizeM);
        expect(options["coreRM"], row.id).toBe(row.coreRM);
        expect(options["coreZM"], row.id).toBe(row.coreZM);
        expect(options["extentM"], row.id).toBe(row.grid.extentRM);
        expect([options["radiusM"], options["halfLengthM"], options["tempC"], options["pressurePa"], options["sigmaInf"]], row.id).toEqual([2e-6, 4e-6, V4_T, V4_P, V4_SIGMA]);
        values++;
      }
      for (const run of row.scratchRuns) {
        const record = v4Record(run.file);
        expect(record["solves"], run.file).toBe(run.solves);
        expect((record["options"] as Record<string, number>)["sampleEvery"], run.file).toBe(run.sampleEvery);
        expect((record["samples"] as unknown[]).length, run.file).toBe(run.samples);
        expect(Array.isArray(record["terraceHistory"]), run.file).toBe(run.terraceHistory);
      }
    }
    // Item 7: v4t at 0.4, 0.2, 0.1 um at 4 and 8 s and at 0.05 um at 4 s; v4u and v4k at 0.4, 0.2, 0.1 um at 4 and 8 s.
    expect(values).toBe(7 + 12);
    expect(v4ScratchFiles()).toHaveLength(13);
    expect(v4ScratchProblems(v4ScratchMap(), V4_ROSTER)).toEqual([]);
    // A roster constant one ulp off its record is named.
    const shifted: V4Roster = {
      ...V4_ROSTER,
      cases: V4_CASES.map((row) => (row.id === "v4k-0p1" ? { ...row, probe: row.probe.map((value) => ({ ...value, volumeM3: value.volumeM3 * (1 + 2 ** -52) })) } : row)),
    };
    expect(v4ScratchProblems(v4ScratchMap(), shifted)[0]).toMatch(/^v4k-0p1 at 4 s: the roster's volumeM3 .* is not evidence\/phase10-axisymmetric-v4\/probe\/ext\/runs\/v4k-0p1\.json, readout\.shape's/);
  });
});

describe("V4 measures (item 5)", () => {
  it("reproduces the probe's and the extension's own records of their crystals bit for bit", () => {
    let crystals = 0;
    for (const file of v4ScratchFiles()) {
      const record = v4Record(file);
      const options = record["options"] as Record<string, number>;
      const h = options["cellSizeM"] as number;
      const grid = harnessGrid({
        cellSizeM: h,
        coreCellsR: Math.round((options["coreRM"] as number) / h),
        coreCellsZ: Math.round((options["coreZM"] as number) / h),
        extentRM: options["extentM"] as number,
        extentZM: options["extentM"] as number,
      });
      const readout = record["readout"] as Record<string, unknown> | undefined;
      const pairs: Array<readonly [Record<string, unknown>, Record<string, number>]> = [[record["finalCrystal"] as Record<string, unknown>, record["shape"] as Record<string, number>]];
      if (readout !== undefined) pairs.push([readout["crystal"] as Record<string, unknown>, readout["shape"] as Record<string, number>]);
      for (const [crystal, shape] of pairs) {
        const occupancy = new Uint8Array(grid.nr * grid.nz);
        for (const [i, j] of crystal["filledCells"] as Array<[number, number]>) occupancy[i + grid.nr * j] = 1;
        const fill = new Float64Array(grid.nr * grid.nz);
        for (const [i, j, f] of crystal["partial"] as Array<[number, number, number]>) fill[i + grid.nr * j] = f;
        const mine = v4Shape(grid, occupancy, fill);
        for (const key of ["halfLengthM", "axisHeightM", "hollowDepthM", "rimColumn", "equatorRadiusM", "maxRadiusM", "volumeM3", "oneCellRimCells", "oneCellPlateCells"] as const) {
          expect(Object.is(mine[key], shape[key]), `${file} ${key}: ${String(mine[key])} against ${String(shape[key])}`).toBe(true);
        }
        crystals++;
      }
    }
    expect(crystals).toBe(13 + 6);
  });

  it("reads H_i, L, H_0, D, R_j, R0, Rmax, V and the one-cell features of a hand-built state", () => {
    // Uniform cells of 1 um, a 6 x 6 core and no stretched cells. Columns 0..3 filled in rows 0..2,
    // column 3 also in rows 3 and 4 (a one-cell rim), and (4, 0); fill 0.5 above column 0, 0.25 above
    // column 3 and 0.75 beyond row 0's outer cell, (5, 0).
    const grid = harnessGrid({ cellSizeM: 1e-6, coreCellsR: 6, coreCellsZ: 6, extentRM: 6e-6, extentZM: 6e-6 });
    const cells: Array<[number, number]> = [];
    for (let i = 0; i <= 3; i++) for (let j = 0; j <= 2; j++) cells.push([i, j]);
    cells.push([3, 3], [3, 4], [4, 0]);
    const occupancy = harnessOccupancy(grid, cells);
    const fill = new Float64Array(36);
    fill[0 + 6 * 3] = 0.5;
    fill[3 + 6 * 5] = 0.25;
    fill[5 + 6 * 0] = 0.75;
    const shape = v4Shape(grid, occupancy, fill);
    // H_0 = 3 + 0.5, H_1 = H_2 = 3, H_3 = 5 + 0.25, H_4 = 1; column 5 has no ice: the reading stops there.
    expect(shape.columns).toBe(5);
    expect(shape.halfLengthM).toBe(grid.ze[5]! + 0.25 * 1e-6);
    expect(shape.rimColumn).toBe(3);
    expect(shape.axisHeightM).toBe(grid.ze[3]! + 0.5 * 1e-6);
    expect(shape.hollowDepthM).toBe(grid.ze[5]! + 0.25 * 1e-6 - (grid.ze[3]! + 0.5 * 1e-6));
    // R_0 = 5 + 0.75 (the outermost ice of row 0 is (4, 0)), R_1 = R_2 = 4, R_3 = R_4 = 4; row 5 has no ice.
    expect(shape.rows).toBe(5);
    expect(shape.equatorRadiusM).toBe(grid.re[5]! + 0.75 * 1e-6);
    expect(shape.maxRadiusM).toBe(grid.re[5]! + 0.75 * 1e-6);
    // V: both halves of the rings of the filled cells plus the fills' share, written out here.
    const ring = (i: number): number => Math.PI * (((i + 1) * 1e-6) ** 2 - (i * 1e-6) ** 2) * 1e-6;
    const half = cells.reduce((sum, [i]) => sum + ring(i), 0) + 0.5 * ring(0) + 0.25 * ring(3) + 0.75 * ring(5);
    expect(Math.abs(shape.volumeM3 / (2 * half) - 1)).toBeLessThan(1e-14);
    // One-cell rim cells: (3, 3) and (3, 4) have no ice at i = 2 or i = 4; every other filled cell has a radial neighbour.
    expect(shape.oneCellRimCells).toBe(2);
    // One-cell plate cells: (4, 0) sits on the mirror plane, which mirrors it onto itself; none.
    expect(shape.oneCellPlateCells).toBe(0);
    // Check 13's margin: the fill of (5, 0) reaches the core's edge in r.
    expect(v4CoreMargin(grid, occupancy, fill)).toMatchObject({ outerEdgeRM: grid.re[6], outerEdgeZM: grid.ze[6], marginRCells: 0, marginZCells: 0 });
  });

  it("computes pairs relative to the fine value and the observed order, with its undefined cases", () => {
    expect(v4Pair(20, 19)).toBe(0.05);
    expect(v4DiffersUnder(20, 19, 0.05)).toBe(false);
    expect(v4DiffersAtLeast(20, 19, 0.05)).toBe(true);
    expect(v4DiffersUnder(20, 19.0002, 0.05)).toBe(true);
    // A fine value below its coarse one reads by magnitude.
    expect(v4DiffersUnder(20, 21, 0.05)).toBe(false);
    expect(v4DiffersUnder(20, 20.9998, 0.05)).toBe(true);
    expect(v4DiffersUnder(Number.NaN, 1, 0.05)).toBe(false);
    expect(v4DiffersAtLeast(Number.NaN, 1, 0.05)).toBe(false);
    // The order: log2 of (x_middle - x_coarse) / (x_fine - x_middle).
    expect(v4ObservedOrder(1, 1.4, 1.6)).toEqual({ increments: [1.4 - 1, 1.6 - 1.4], order: Math.log2((1.4 - 1) / (1.6 - 1.4)), notComputed: null });
    expect(v4ObservedOrder(1, 1, 1.2)).toEqual({ increments: [0, 1.2 - 1], order: null, notComputed: "an increment is zero" });
    expect(v4ObservedOrder(1, 1.2, 1.2)).toEqual({ increments: [1.2 - 1, 0], order: null, notComputed: "an increment is zero" });
    expect(v4ObservedOrder(1, 1.2, 1.1)).toEqual({ increments: [1.2 - 1, 1.1 - 1.2], order: null, notComputed: "the increments differ in sign" });
    expect(v4ObservedOrder(1, Number.NaN, 1.1).notComputed).toBe("a value is not finite");
    // Negative increments of one sign: a growing increment gives a negative order.
    expect(v4ObservedOrder(3, 2, 0).order).toBe(Math.log2(-1 / -2));
  });

  it("weights the rim top over 4 to 8 s, each solve counting until the next and the last until 8 s, time without one reported", () => {
    const window = v4RimTopWindow(
      [
        { timeS: 0, width: 5, surface: 0.009 },
        { timeS: 3, width: 2, surface: 0.001 },
        { timeS: 5, width: null, surface: null },
        { timeS: 6, width: 4, surface: 0.002 },
        { timeS: 7.5, width: 1, surface: 0.003 },
      ],
      8,
      4,
      8,
    );
    // 4..5 width 2; 5..6 none; 6..7.5 width 4; 7.5..8 width 1.
    expect(window.coveredS).toBe(3);
    expect(window.withoutRimTopS).toBe(1);
    expect(window.widthMean).toBe((2 * 1 + 4 * 1.5 + 1 * 0.5) / 3);
    expect(window.surfaceMean).toBe((0.001 * 1 + 0.002 * 1.5 + 0.003 * 0.5) / 3);
    expect([window.surfaceMin, window.surfaceMax]).toEqual([0.001, 0.003]);
    expect([window.solves, window.solvesWithoutRimTop]).toEqual([4, 1]);
    // No rim top in the window: nothing to weight.
    expect(v4RimTopWindow([{ timeS: 0, width: null, surface: null }], 8, 4, 8)).toMatchObject({ widthMean: null, coveredS: 0, withoutRimTopS: 4 });
  });

  it("counts law switches between consecutive solves on cells that are boundary cells at both", () => {
    const counter = new V4LawSwitchCounter();
    counter.add(Uint8Array.from([1, 1, 2, 0]), Uint8Array.from([1, 1, 1, 1]));
    counter.add(Uint8Array.from([0, 1, 0, 1]), Uint8Array.from([1, 1, 1, 1]));
    counter.add(Uint8Array.from([0, 0, 0, 0]), Uint8Array.from([1, 0, 1, 1]));
    // Pair 1: cells 0 and 2 facet to one, cell 3 one to facet. Pair 2: cell 3 facet to one (cell 1 is no longer a boundary cell).
    expect(counter.result()).toEqual({ pairs: 2, facetToOne: 3, oneToFacet: 1, pairsWithFacetToOne: 2, largestFacetToOne: 2 });
  });
});

describe("V4 classifier and closure copies (checks 3, 7 and 12)", () => {
  it("states the events file's numeric codes as the solver's", () => {
    expect(HARNESS_TERRACE_CODES).toEqual({
      classes: { none: TERRACE_NONE, basalUp: TERRACE_BASAL_UP, basalDown: TERRACE_BASAL_DOWN, prismOut: TERRACE_PRISM_OUT, prismIn: TERRACE_PRISM_IN, kink: TERRACE_KINK, concave: TERRACE_CONCAVE },
      ends: { axis: TERRACE_END_AXIS, mirror: TERRACE_END_MIRROR, edge: TERRACE_END_EDGE, step: TERRACE_END_STEP },
      laws: { one: TERRACE_LAW_ONE, basal: TERRACE_LAW_BASAL, prism: TERRACE_LAW_PRISM },
    });
  });

  it("classifies every hand-built shape as derived by hand from item 2's text", () => {
    for (const shape of SHAPES) {
      const { nr, nz, filled } = occupancyOf(shape);
      const mine = harnessClassifyTerraces(nr, nz, filled);
      expect(Array.from(mine.cellClass), shape.name).toEqual(Array.from(expectedClasses(shape, nr, nz)));
      expect(mine.runs.map((run) => ({ ...run })), shape.name).toEqual(shape.runs.map(runOf));
      const { law, top } = expectedLaws(shape, nr, nz);
      expect(Array.from(mine.law), shape.name).toEqual(Array.from(law));
      expect(Array.from(mine.topTerrace), shape.name).toEqual(Array.from(top));
      const rim = harnessRimTop(mine);
      expect(rim === null ? null : [rim.last, rim.line], shape.name).toEqual(shape.rimTopOuter);
      expect(Array.from(mine.boundary), shape.name).toEqual(Array.from(mine.cellClass).map((value) => (value === 0 ? 0 : 1)));
    }
  });

  it("agrees with the solver's classification on every crystal the probe and the extension published", () => {
    let cells = 0;
    let runs = 0;
    for (const file of v4ScratchFiles()) {
      const record = v4Record(file);
      const options = record["options"] as Record<string, number>;
      const h = options["cellSizeM"] as number;
      const grid = makeAxiGrid({
        cellSizeM: h,
        coreCellsR: Math.round((options["coreRM"] as number) / h),
        coreCellsZ: Math.round((options["coreZM"] as number) / h),
        extentRM: options["extentM"] as number,
        extentZM: options["extentM"] as number,
      });
      const filled = fillFromCells(grid, (record["finalCrystal"] as Record<string, unknown>)["filledCells"] as Array<[number, number]>);
      const theirs = classifyTerraces(grid, filled);
      const mine = harnessClassifyTerraces(grid.nr, grid.nz, filled);
      expect(Array.from(mine.cellClass), file).toEqual(Array.from(theirs.cellClass));
      expect(Array.from(mine.law), file).toEqual(Array.from(theirs.law));
      expect(mine.runs.map((run) => ({ ...run })), file).toEqual(theirs.runs.map((run) => ({ ...run })));
      cells += grid.nr * grid.nz;
      runs += mine.runs.length;
    }
    // Seven probe grids and six extension grids: 2 x (6,375 + 11,781 + 24,564) + 60,401 + 2 x (6,375 + 11,781 + 24,564).
    expect(cells).toBe(231_281);
    expect(runs).toBeGreaterThan(50);
  });

  it("rebuilds the solver's top-terrace operator bit for bit at its converged field on the start body, and checks 3 and 7 hold", () => {
    const spec = { cellSizeM: 4e-7, coreCellsR: 16, coreCellsZ: 26, extentRM: 1.2e-3, extentZM: 1.2e-3 };
    const grid = makeAxiGrid(spec);
    const filled = fillByCentre(grid, (r, z) => r < 5 && z < 10);
    const outer = { side: "monopole", top: "monopole" } as const;
    const problem = topTerraceProblem(grid, filled, axiPhysics({ tempC: V4_T, pressurePa: V4_P, sigmaInfinity: V4_SIGMA }), outer, V4_SIGMA, { kind: "top-terrace", set: "M1" }, V4_T);
    const result = solveTopTerrace(problem, new Float64Array(grid.nr * grid.nz));
    expect(result.converged).toBe(true);
    const copy = harnessTopTerraceOperator(harnessGrid(spec), filled, harnessPhysics(V4_T, V4_P), outer, V4_SIGMA, { tempC: V4_T, u: result.u });
    for (const name of ["diag", "offW", "offE", "offS", "offN", "crystalG", "outerG", "rhs", "areaFactor"] as const) {
      expect(Array.from(copy[name]), name).toEqual(Array.from(result.operator[name]));
    }
    expect(Array.from(copy.surface)).toEqual(Array.from(result.surface));
    // F = 1 on the copy's top terraces: on the start cylinder every run is one, with window F up to sqrt(2).
    let topWindowNotOne = 0;
    for (let p = 0; p < copy.n; p++) if (copy.classification.topTerrace[p] === 1 && (copy.windowAreaFactor[p] as number) !== 1) topWindowNotOne++;
    expect(topWindowNotOne).toBeGreaterThan(0);
    expect(check7TopTerraceAreaFactor(copy, result.operator.areaFactor).passed).toBe(true);
    const check3 = check3FacetConvergence([{ reported: { start: "zero", converged: true, uptakeHalf: result.uptake }, u: result.u, copy }]);
    expect(check3.passed, check3.detail).toBe(true);
    expect(check3.value).toBe(result.relativeScaledResidual);
    // Check 7 fails on the window F left on the top terraces.
    expect(check7TopTerraceAreaFactor(copy, copy.windowAreaFactor).passed).toBe(false);
    // The top-terrace runs as the events file records them: the end face and the side.
    expect(harnessTopRunCodes(copy.classification)).toEqual([
      [TERRACE_BASAL_UP, 10, 0, 4, TERRACE_END_AXIS, TERRACE_END_EDGE],
      [TERRACE_PRISM_OUT, 5, 0, 9, TERRACE_END_MIRROR, TERRACE_END_EDGE],
    ]);
  });
});

describe("item 3's stall signature (V4 item 3, \"Contingency, registered now\")", () => {
  it("reads a newton-step-limit whose last step took zero inner iterations at m <= 1e-12, sum balance <= 1e-9 and flux balance above it", () => {
    // V4_STEP_ORDER: outer measure, balance, uptake, scaled target, sum target, inner converged, inner iterations, inner restarts, inner scaled norm, inner sum.
    // With U = 1e20 and bal 2e-9 the sum target is max(1e-9, 2e-12) U = 1e11; an inner sum of 5e10 is a sum balance of 5e-10.
    const stall = [9e-13, 2e-9, 0, 0, 1e11, 1, 0, 0, 0, 5e10];
    expect(v4StallSignature([[1e-6, 1e-3, 0, 0, 1e17, 1, 300, 0, 0, 1e8], stall], 1e-9).signature).toBe(true);
    expect(v4StallSignature([stall.map((value, k) => (k === 6 ? 3 : value))], 1e-9).signature).toBe(false);
    expect(v4StallSignature([stall.map((value, k) => (k === 0 ? 2e-12 : value))], 1e-9).signature).toBe(false);
    expect(v4StallSignature([stall.map((value, k) => (k === 1 ? 0.9e-9 : value))], 1e-9).signature).toBe(false);
    expect(v4StallSignature([stall.map((value, k) => (k === 9 ? 2e11 : value))], 1e-9).signature).toBe(false);
    // Under the registered remedy the sum target's floor is 0.5e-9: the same record reads U = 2e20, a sum balance of 2.5e-10.
    expect(v4StallSignature([stall], 0.5e-9).detail).toMatch(/sum balance 2.5e-10/);
    expect(v4StallSignature(null, 1e-9).signature).toBe(false);
  });
});

describe("check 13 (V4 item 8)", () => {
  it("passes at a margin of exactly the bound and fails below it, in r or in z, compared in whole cells", () => {
    // The bound in whole cells: 3 um is 7.5 cells of 0.4 um (8 needed), 15 of 0.2 um and 60 of 0.05 um; 2 um is 5 cells of 0.4 um.
    expect([v4MarginCellsRequired(3e-6, 4e-7), v4MarginCellsRequired(3e-6, 2e-7), v4MarginCellsRequired(3e-6, 5e-8)]).toEqual([8, 15, 60]);
    expect([v4MarginCellsRequired(2e-6, 4e-7), v4MarginCellsRequired(2e-6, 1e-7), v4MarginCellsRequired(2e-6, 5e-8)]).toEqual([5, 20, 40]);
    // Margins as v4CoreMargin computes them on a registered grid: the core's edge minus the crystal's outer edge.
    const margin = (h: number, coreR: number, coreZ: number, outerI: number, outerJ: number) => {
      const grid = harnessGrid({ cellSizeM: h, coreCellsR: coreR, coreCellsZ: coreZ, extentRM: 1.2e-3, extentZM: 1.2e-3 });
      const occupancy = new Uint8Array(grid.nr * grid.nz);
      occupancy[outerI - 1 + grid.nr * 0] = 1;
      occupancy[0 + grid.nr * (outerJ - 1)] = 1;
      return v4CoreMargin(grid, occupancy, new Float64Array(grid.nr * grid.nz));
    };
    const at = (h: number, coreR: number, coreZ: number, outerI: number, outerJ: number, required: number) => check13CoreMargin(margin(h, coreR, coreZ, outerI, outerJ), required, h);
    // 0.2 um (core 32 x 52): ice up to 3.4 um in r and 7.4 um in z leaves exactly 3 um in each; the edges'
    // difference in z reads 2.9999999999999992e-6 m, below the bound, which the whole cells meet.
    const exact = margin(2e-7, 32, 52, 17, 37);
    expect([exact.marginRCells, exact.marginZCells]).toEqual([15, 15]);
    expect(exact.marginZM).toBeLessThan(3e-6);
    expect(at(2e-7, 32, 52, 17, 37, 3e-6).passed).toBe(true);
    expect(at(2e-7, 32, 52, 18, 37, 3e-6).passed).toBe(false);
    expect(at(2e-7, 32, 52, 17, 38, 3e-6).passed).toBe(false);
    // 0.4 um (core 16 x 26): 8 cells (3.2 um) pass and 7 (2.8 um) fail at 3 um; 5 cells (2 um, reading 1.9999999999999995e-6 m) pass at 2 um.
    expect(at(4e-7, 16, 26, 8, 18, 3e-6).passed).toBe(true);
    expect(at(4e-7, 16, 26, 9, 18, 3e-6).passed).toBe(false);
    expect(at(4e-7, 16, 26, 11, 21, 2e-6).passed).toBe(true);
    expect(margin(4e-7, 16, 26, 11, 21).marginRM).toBeLessThan(2e-6);
    expect(at(4e-7, 16, 26, 12, 21, 2e-6).passed).toBe(false);
    // A margin that is not a whole number of cells, or not finite in metres, fails.
    expect(check13CoreMargin({ marginRM: 3e-6, marginZM: 3e-6, marginRCells: 14.5, marginZCells: 20 }, 3e-6, 2e-7).passed).toBe(false);
    expect(check13CoreMargin({ marginRM: Number.NaN, marginZM: 3e-6, marginRCells: 20, marginZCells: 20 }, 3e-6, 2e-7).passed).toBe(false);
  });
});

/** A scored table row with its end-time measures as given: only what the verdict, F9 and the forecasts read. */
function v4FakeRow(id: string, end: { L: number; R0: number; D: number; V?: number }, extras: Partial<V4TableRow> = {}): V4TableRow {
  const registered = V4_CASES.find((row) => row.id === id) as V4Case;
  return {
    id,
    family: registered.family,
    role: registered.role,
    cellTag: registered.cellTag,
    cellSizeM: registered.cellSizeM,
    heldOut: registered.heldOut,
    description: "constructed",
    status: "scored",
    refusal: null,
    failure: null,
    source: "constructed",
    rowSha256: "",
    states: [
      {
        name: "final",
        timeS: 8,
        eventIndex: 0,
        shape: {
          halfLengthM: end.L,
          axisHeightM: end.L - end.D,
          hollowDepthM: end.D,
          rimColumn: 0,
          equatorRadiusM: end.R0,
          maxRadiusM: end.R0,
          volumeM3: end.V ?? 1,
          columns: 1,
          rows: 1,
          oneCellRimCells: 0,
          oneCellPlateCells: 0,
          columnHeightsM: [],
          rowRadiiM: [],
        },
        coreMargin: { outerEdgeRM: 0, outerEdgeZM: 0, marginRM: 3e-6, marginZM: 3e-6, marginRCells: 0, marginZCells: 0 },
        heldAtOne: 0,
        partialAtOne: 0,
        topRuns: "",
        rimTop: null,
      },
    ],
    checks: [],
    checksPassed: true,
    solves: null,
    startCheck: null,
    readings: null,
    probe: null,
    stall: null,
    wallSeconds: 60,
    peakResidentKiB: null,
    ...extras,
  };
}

/** Thirteen constructed rows: v4t's L, R0 and D at the two finest grids as given, every other row inside its rules. */
function v4FakeRows(fine: { L: number; R0: number; D: number }, coarse: { L: number; R0: number; D: number }): Map<string, V4TableRow> {
  const rows = new Map<string, V4TableRow>();
  for (const id of V4_REGISTERED_IDS) rows.set(id, v4FakeRow(id, { L: 6.5e-6, R0: 3e-6, D: 1.5e-6, V: 3.4e-16 }));
  rows.set("v4t-0p05", v4FakeRow("v4t-0p05", fine));
  rows.set("v4t-0p1", v4FakeRow("v4t-0p1", coarse));
  rows.set("v4t-0p2", v4FakeRow("v4t-0p2", { L: 6.2e-6, R0: 3e-6, D: 1.2e-6 }));
  return rows;
}

describe("V4 verdict, F9 and forecasts on constructed records (item 6, the plan's marking rules)", () => {
  // In units of 1: 0.05 x 20 is 1 exactly in float64, so a pair of 20 and 19 is exactly 5%.
  const verdictOf = (fineD: number, coarseD: number) => v4Verdict(v4FakeRows({ L: 20, R0: 20, D: fineD }, { L: 20, R0: 20, D: coarseD }), V4_ROSTER);

  it("reads a pair of exactly 5% as not converged, 4.999% as converged, and a fine value below its coarse one by magnitude", () => {
    expect(0.05 * 20).toBe(1);
    const exactly = verdictOf(20, 19);
    expect(exactly.read).toBe(true);
    expect(exactly.clauses.find((clause) => clause.measure === "D")).toMatchObject({ difference: 1, bound: 1, under: false });
    expect(exactly.converged).toBe(false);
    expect(exactly.g4Reading).toBe("not converged");
    const inside = verdictOf(20, 19.0002);
    expect(inside.clauses.find((clause) => clause.measure === "D")!.pair).toBeCloseTo(0.04999, 12);
    expect(inside.converged).toBe(true);
    expect(inside.g4Reading).toBe("converged");
    // The 0.05 um value below the 0.1 um value: |20 - 21| = 1 is not under 0.05 x 20; |20 - 20.9998| is.
    expect(verdictOf(20, 21).converged).toBe(false);
    expect(verdictOf(20, 21).clauses.find((clause) => clause.measure === "D")!.pair).toBe((20 - 21) / 20);
    expect(verdictOf(20, 20.9998).converged).toBe(true);
    // L and R0 decide too.
    expect(v4Verdict(v4FakeRows({ L: 20, R0: 20, D: 20 }, { L: 19, R0: 20, D: 20 }), V4_ROSTER).converged).toBe(false);
    expect(v4Verdict(v4FakeRows({ L: 20, R0: 20, D: 20 }, { L: 20, R0: 21, D: 20 }), V4_ROSTER).converged).toBe(false);
  });

  it("is not read when the precondition fails or any row has a failure, a refusal or a failed check, and holds January then", () => {
    const zeroDepth = verdictOf(0, 0);
    expect(zeroDepth.read).toBe(false);
    expect(zeroDepth.g4Reading).toBe("not read");
    expect(zeroDepth.converged).toBeNull();
    expect(zeroDepth.january).toBe("held for the maker");
    expect(zeroDepth.unreadBecause.join("; ")).toMatch(/precondition fails: D at the end time is not positive on v4t-0p1 and v4t-0p05/);
    const rows = v4FakeRows({ L: 20, R0: 20, D: 20 }, { L: 20, R0: 20, D: 19.5 });
    rows.set("v4u-0p05", { ...(rows.get("v4u-0p05") as V4TableRow), checksPassed: false, checks: [{ check: 13, passed: false, value: 1e-6, limit: 2e-6, detail: "" }] });
    rows.set("v4k-0p4", { ...(rows.get("v4k-0p4") as V4TableRow), status: "not-converged", failure: "newton-step-limit" });
    rows.set("v4d-0p1", { ...(rows.get("v4d-0p1") as V4TableRow), status: "refused", refusal: "events file is not the one its row records" });
    const unread = v4Verdict(rows, V4_ROSTER);
    expect(unread.read).toBe(false);
    expect(unread.unreadBecause).toEqual([
      "v4u-0p05 fails check(s) 13",
      "v4k-0p4 has a named failure (newton-step-limit)",
      "v4d-0p1 is refused (events file is not the one its row records)",
    ]);
    expect([unread.g4Reading, unread.january]).toEqual(["not read", "held for the maker"]);
    const missing = new Map(v4FakeRows({ L: 20, R0: 20, D: 20 }, { L: 20, R0: 20, D: 19.5 }));
    missing.delete("v4t-0p05");
    expect(v4Verdict(missing, V4_ROSTER).unreadBecause[0]).toBe("v4t-0p05 is missing");
  });

  it("reads the control on L, R0, L - 4 um and R0 - 2 um, and G4's reading and January in every branch", () => {
    const notConverged = v4Verdict(v4FakeRows({ L: 20, R0: 20, D: 20 }, { L: 20, R0: 20, D: 19 }), V4_ROSTER);
    expect([notConverged.g4Reading, notConverged.control.passes, notConverged.january]).toEqual(["not converged", true, "narrows as the WP4 list states"]);
    const converged = v4Verdict(v4FakeRows({ L: 20, R0: 20, D: 20 }, { L: 20, R0: 20, D: 19.5 }), V4_ROSTER);
    expect([converged.g4Reading, converged.control.passes, converged.january]).toEqual(["converged", true, "as planned"]);
    // The control's growth: at 5.196 against 5.26 um, L differs by 1.2% but L - 4 um (1.196 against
    // 1.26 um) by 5.35%: the control fails although L alone would pass.
    const rows = v4FakeRows({ L: 20, R0: 20, D: 20 }, { L: 20, R0: 20, D: 19.5 });
    rows.set("v4k-0p05", v4FakeRow("v4k-0p05", { L: 5.196e-6, R0: 2.95e-6, D: 0.2e-6 }));
    rows.set("v4k-0p1", v4FakeRow("v4k-0p1", { L: 5.26e-6, R0: 2.95e-6, D: 0.2e-6 }));
    const failing = v4Verdict(rows, V4_ROSTER);
    expect(failing.control.passes).toBe(false);
    expect(failing.control.clauses.map((clause) => [clause.measure, clause.fractionOrMore])).toEqual([["L", false], ["R0", false], ["L-4um", true], ["R0-2um", false]]);
    expect([failing.g4Reading, failing.january]).toEqual(["converged", "held for the maker"]);
    expect(failing.control.statement).toMatch(/cannot be laid on the facet rule/);
    // A control row not read fails the control.
    rows.set("v4k-0p05", { ...(rows.get("v4k-0p05") as V4TableRow), status: "not-converged" });
    expect(v4Verdict(rows, V4_ROSTER).control.passes).toBe(false);
    // So does a control value that is present but not finite: it cannot be read (v4DiffersAtLeast alone reads it as under 5%).
    const passing = v4FakeRows({ L: 20, R0: 20, D: 20 }, { L: 20, R0: 20, D: 19.5 });
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY]) {
      passing.set("v4k-0p05", v4FakeRow("v4k-0p05", { L: 5.196e-6, R0: value, D: 0.2e-6 }));
      passing.set("v4k-0p1", v4FakeRow("v4k-0p1", { L: 5.196e-6, R0: value, D: 0.2e-6 }));
      expect(v4DiffersAtLeast(value, value, 0.05)).toBe(false);
      const unreadable = v4Verdict(passing, V4_ROSTER);
      expect(unreadable.control.clauses.map((clause) => [clause.measure, clause.readable, clause.fractionOrMore])).toEqual([
        ["L", true, false],
        ["R0", false, true],
        ["L-4um", true, false],
        ["R0-2um", false, true],
      ]);
      expect([unreadable.control.passes, unreadable.g4Reading, unreadable.january]).toEqual([false, "converged", "held for the maker"]);
    }
  });

  it("marks F9 by its words: under 5% between the two finest and 5% or more between the next two", () => {
    const f9 = (d05: number, d1: number, d2: number, status: V4TableRow["status"] = "scored") => {
      const rows = v4FakeRows({ L: 20, R0: 20, D: d05 }, { L: 20, R0: 20, D: d1 });
      rows.set("v4t-0p2", v4FakeRow("v4t-0p2", { L: 20, R0: 20, D: d2 }, { status }));
      return v4MarkF9(rows, V4_ROSTER).outcome;
    };
    expect(f9(20, 19.5, 18)).toBe("hit");
    expect(f9(20, 19.5, 19.5 * 0.96)).toBe("miss");
    expect(f9(20, 19, 17)).toBe("miss");
    // The probe's expectation: 25.00% and 19.53% (D 1.3846, 1.8461, 2.2942 um) -> a miss.
    expect(f9(2.2942, 1.8461, 1.3846)).toBe("miss");
    expect(f9(20, 19.5, 18, "not-converged")).toBe("miss");
  });

  it("marks the observed order over the three finest grids (item 6) beside the coarser triple", () => {
    const rows = v4FakeRows({ L: 20, R0: 20, D: 2.2942 }, { L: 20, R0: 20, D: 1.8461 });
    rows.set("v4t-0p2", v4FakeRow("v4t-0p2", { L: 20, R0: 20, D: 1.3846 }));
    rows.set("v4t-0p4", v4FakeRow("v4t-0p4", { L: 20, R0: 20, D: 1.0236 }));
    const { orders } = v4PairsAndOrders(rows, V4_ROSTER);
    const depth = orders.filter((order) => order.family === "v4t" && order.timeS === 8 && order.measure === "D");
    expect(depth.map((order) => [order.rows, order.threeFinest])).toEqual([
      [["v4t-0p4", "v4t-0p2", "v4t-0p1"], false],
      [["v4t-0p2", "v4t-0p1", "v4t-0p05"], true],
    ]);
    expect(depth[1]!.order).toEqual({ increments: [1.8461 - 1.3846, 2.2942 - 1.8461], order: Math.log2((1.8461 - 1.3846) / (2.2942 - 1.8461)), notComputed: null });
    // One marked triple per arm with four grids, time and measure: three arms, two times, eight measures; v4d has one grid.
    expect(orders).toHaveLength(96);
    const marked = orders.filter((order) => order.threeFinest);
    expect(marked).toHaveLength(48);
    for (const order of marked) expect(order.rows[2], `${order.family} ${order.measure}`).toBe(`${order.family}-0p05`);
  });

  it("marks F39 to F45 by their rules, with the count of clauses inside", () => {
    const rows = v4FakeRows({ L: 6.9e-6, R0: 3.03e-6, D: 2.26e-6 }, { L: 6.588e-6, R0: 3.0166e-6, D: 1.8461e-6 });
    rows.set("v4k-0p05", v4FakeRow("v4k-0p05", { L: 5.21e-6, R0: 2.9493e-6, D: 0.2e-6 }));
    rows.set("v4k-0p1", v4FakeRow("v4k-0p1", { L: 5.196e-6, R0: 2.9486e-6, D: 0.2e-6 }));
    rows.set("v4u-0p05", v4FakeRow("v4u-0p05", { L: 5.7e-6, R0: 2.9995e-6, D: 0.98e-6 }));
    rows.set("v4u-0p1", v4FakeRow("v4u-0p1", { L: 5.6935e-6, R0: 2.9999e-6, D: 0.9441e-6 }));
    rows.set("v4t-0p1", v4FakeRow("v4t-0p1", { L: 6.588e-6, R0: 3.0166e-6, D: 1.8461e-6, V: 3.4e-16 }));
    rows.set("v4d-0p1", v4FakeRow("v4d-0p1", { L: 6.5885e-6, R0: 3.0166e-6, D: 1.8461e-6 * 1.006, V: 3.4e-16 }));
    const rimReadings = (widthMean: number | null): V4TableRow["readings"] => ({
      rimTop: { fromS: 4, toS: 8, coveredS: widthMean === null ? 0 : 4, withoutRimTopS: widthMean === null ? 4 : 0, solves: 1, solvesWithoutRimTop: 0, widthMean, surfaceMean: null, surfaceMin: null, surfaceMax: null },
      lawSwitches: { pairs: 0, facetToOne: 0, oneToFacet: 0, pairsWithFacetToOne: 0, largestFacetToOne: 0 },
      fixedShapes: [],
    });
    rows.set("v4t-0p05", { ...(rows.get("v4t-0p05") as V4TableRow), readings: rimReadings(3) });
    const mark = (id: string) => v4MarkForecast(V4_ROSTER.forecasts.find((forecast) => forecast.id === id)!, rows, V4_ROSTER);
    // F39: (2.26 - 1.8461) / 2.26 is 18.3%, 5% or more.
    expect([mark("F39").outcome, mark("F39").clauses, mark("F39").clausesInside]).toEqual(["hit", 1, 1]);
    expect([mark("F40").outcome, mark("F40").clausesInside]).toEqual(["hit", 3]);
    // F41: L - 4 um 1.21 against 1.196 um is 1.16% (under 5%), R0 - 2 um 0.074% (under 1%), L 0.27%, R0 0.024%.
    expect([mark("F41").outcome, mark("F41").clausesInside]).toEqual(["hit", 4]);
    // F42: D (0.98 - 0.9441) / 0.98 is 3.66%, L 0.11%, R0 0.013%.
    expect([mark("F42").outcome, mark("F42").clausesInside]).toEqual(["hit", 3]);
    // F43: L 0.0076%, R0 0, V 0 inside; D 0.6% outside 0.5%.
    expect([mark("F43").outcome, mark("F43").clauses, mark("F43").clausesInside]).toEqual(["miss", 4, 3]);
    expect([mark("F44").outcome, mark("F44").clausesInside]).toEqual(["hit", 1]);
    // F45: thirteen rows of 60 s, each under an hour, 780 s in all under 2.5 core-hours.
    expect([mark("F45").outcome, mark("F45").clauses, mark("F45").clausesInside]).toEqual(["hit", 14, 14]);
    rows.set("v4u-0p4", { ...(rows.get("v4u-0p4") as V4TableRow), wallSeconds: 3600 });
    expect([mark("F45").outcome, mark("F45").clausesInside]).toEqual(["miss", 13]);
    // F40's ranges are inclusive: L at exactly 7.00 um is inside, one ulp above is not.
    rows.set("v4t-0p05", { ...(rows.get("v4t-0p05") as V4TableRow), states: v4FakeRow("v4t-0p05", { L: 7e-6, R0: 3.06e-6, D: 2.45e-6 }).states });
    expect([mark("F40").outcome, mark("F40").clausesInside]).toEqual(["hit", 3]);
    rows.set("v4t-0p05", { ...(rows.get("v4t-0p05") as V4TableRow), states: v4FakeRow("v4t-0p05", { L: 7e-6 * (1 + 2 ** -52), R0: 3.06e-6, D: 2.45e-6 }).states });
    expect([mark("F40").outcome, mark("F40").clausesInside]).toEqual(["miss", 2]);
    // F44 misses without a rim top in the window, and every forecast naming a row not counted misses.
    rows.set("v4t-0p05", { ...(rows.get("v4t-0p05") as V4TableRow), readings: rimReadings(null) });
    expect(mark("F44").outcome).toBe("miss");
    rows.set("v4u-0p05", { ...(rows.get("v4u-0p05") as V4TableRow), status: "not-converged" });
    expect([mark("F42").outcome, mark("F42").clausesInside]).toEqual(["miss", 0]);
  });
});

/** A constructed table input: only what the table's refusals read (id, run block, source). */
function v4FakeInput(id: string, run: { commit: string; clean: boolean }, source = `rows/x/${id}.row.json`): V4RowInput {
  return { source, rowSha256: "", row: { id, run } as unknown as V4RowRecord, field: null, events: null };
}

describe("V4 table refusals (item 10)", () => {
  const clean = { commit: "a".repeat(40), clean: true };
  const all = (): V4RowInput[] => V4_REGISTERED_IDS.map((id) => v4FakeInput(id, clean));

  it("refuses a duplicate id, an id outside the roster, a missing one, an unclean tree and mixed commits, naming each", () => {
    expect(v4InputProblems(all(), V4_ROSTER)).toEqual([]);
    const duplicate = [...all(), v4FakeInput("v4t-0p1", clean, "rows/y/v4t-0p1.row.json")];
    expect(v4InputProblems(duplicate, V4_ROSTER)).toEqual(["v4t-0p1 appears 2 times (rows/x/v4t-0p1.row.json, rows/y/v4t-0p1.row.json)"]);
    const stranger = [...all(), v4FakeInput("v1bs-8-basal", clean)];
    expect(v4InputProblems(stranger, V4_ROSTER)).toEqual(["v1bs-8-basal is not a registered V4 row (rows/x/v1bs-8-basal.row.json)"]);
    const missing = all().filter((input) => !input.row.id.endsWith("0p05"));
    expect(v4InputProblems(missing, V4_ROSTER)).toEqual(["3 registered row(s) missing (v4t-0p05, v4u-0p05, v4k-0p05)"]);
    const unclean = all().map((input) => (input.row.id === "v4k-0p2" ? v4FakeInput("v4k-0p2", { ...clean, clean: false }) : input));
    expect(v4InputProblems(unclean, V4_ROSTER)).toEqual(["row(s) whose run block names a tree that was not clean (v4k-0p2)"]);
    const mixed = all().map((input) => (input.row.id === "v4d-0p1" ? v4FakeInput("v4d-0p1", { commit: "b".repeat(40), clean: true }) : input));
    expect(v4InputProblems(mixed, V4_ROSTER)).toEqual([
      `rows ran at different commits (${"a".repeat(40)}: ${V4_REGISTERED_IDS.filter((id) => id !== "v4d-0p1").join(", ")}; ${"b".repeat(40)}: v4d-0p1)`,
    ]);
  });

  it("refuses to assemble with every reason at once, without the regression comparison, and while check 11 fails", () => {
    const own = { commit: "a".repeat(40), clean: true };
    const nine = V4_REGISTERED_IDS.filter((id) => !["v4t-0p05", "v4u-0p05", "v4k-0p05", "v4d-0p1"].includes(id)).map((id) => v4FakeInput(id, { ...clean, clean: false }));
    expect(() => assembleV4Table(nine, null, v4ScratchMap(), own)).toThrow(
      /^refusing to assemble the V4 table: 4 registered row\(s\) missing \(v4t-0p05, v4u-0p05, v4k-0p05, v4d-0p1\); row\(s\) whose run block names a tree that was not clean \(v4t-0p4, .*v4k-0p1\); the regression comparison \(check 11\) is missing$/,
    );
    const digest = (id: string) => ({ sha256: createHash("sha256").update(id).digest("hex"), bytes: 64 });
    const equal = (ids: readonly string[]): RegressionInput => ({ committed: new Map(ids.map((id) => [id, digest(id)])), rerun: new Map(ids.map((id) => [id, { recorded: digest(id), file: digest(id) }])) });
    const v1bDiffers = equal(V1B_CASES.map((row) => row.id));
    (v1bDiffers.rerun as Map<string, unknown>).set("v1bhg-24-prism", { recorded: digest("x"), file: digest("x") });
    expect(() => assembleV4Table(all(), { v1v3: equal(AXI_CASES.map((row) => row.id)), v1b: v1bDiffers }, v4ScratchMap(), own)).toThrow(
      /check 11 does not hold \(46 of 46 V1-V3 and 19 of 20 V1b rows reproduce their committed fields\): v1bhg-24-prism: re-run field/,
    );
  });
});

// The V4 pipeline over a cheap synthetic roster: thirteen rows of the registered structure at 0.4 um
// grown to 3 s with a readout at 1.5 s, under ids of their own, through the producer, the files'
// JSON and bytes, and the table.
function syntheticV4Roster(): V4Roster {
  const base = V4_CASES.find((row) => row.id === "v4t-0p4") as V4Case;
  const make = (family: V4Case["family"], k: number): V4Case => {
    const registered = V4_CASES.find((row) => row.family === family) as V4Case;
    const domain = family === "v4d";
    return {
      ...registered,
      id: `syn-${family}-${k}`,
      cellTag: base.cellTag,
      cellSizeM: base.cellSizeM,
      grid: domain ? { coreCellsR: 20, coreCellsZ: 30, extentRM: 2.4e-3, extentZM: 2.4e-3 } : base.grid,
      coreRM: domain ? 8e-6 : base.coreRM,
      coreZM: domain ? 12e-6 : base.coreZM,
      body: base.body,
      endTimeS: 3,
      readoutTimesS: [1.5],
      fixedShapeSplits: family === "v4t" && k === 1 ? [2] : [],
      probeKnownTimesS: [],
      heldOut: false,
      probe: [],
      scratchRuns: [],
      description: `synthetic ${family} ${k}`,
    };
  };
  return {
    cases: [...[1, 2, 3, 4].map((k) => make("v4t", k)), ...[1, 2, 3, 4].map((k) => make("v4u", k)), ...[1, 2, 3, 4].map((k) => make("v4k", k)), make("v4d", 3)],
    verdict: {
      ...V4_ROSTER.verdict,
      fine: "syn-v4t-4",
      coarse: "syn-v4t-3",
      preconditionRows: ["syn-v4t-3", "syn-v4t-4"],
      control: { ...V4_ROSTER.verdict.control, fine: "syn-v4k-4", coarse: "syn-v4k-3" },
      domain: { row: "syn-v4d-3", against: "syn-v4t-3" },
    },
    f9: { ...V4_ROSTER.f9, fine: "syn-v4t-4", middle: "syn-v4t-3", coarse: "syn-v4t-2" },
    forecasts: [
      { id: "S39", statement: "D's pair 5% or more", rule: { kind: "pair-at-least", fine: "syn-v4t-4", coarse: "syn-v4t-3", measure: "D", fraction: 0.05 } },
      { id: "S43", statement: "the domain row within 0.1%", rule: { kind: "relative-within", row: "syn-v4d-3", against: "syn-v4t-3", clauses: [{ measure: "L", fraction: 0.001 }] } },
      { id: "S45", statement: "every row under an hour", rule: { kind: "wall-time", perRowSeconds: 3600, totalSeconds: 9000 } },
    ],
  };
}

/** The producer path of `main.ts rows --set v4`, without the files: row record, field and events, through JSON and bytes. */
function produceV4(row: V4Case): V4RowInput {
  const solved = solveV4Case(row);
  const arrays = v4FieldArrays(solved);
  const bytes = encode(arrays);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const field = { file: `${row.id}.field.f64`, bytes: bytes.length, sha256, layout: arrays.map((array) => ({ name: array.name, length: array.data.length })) };
  const eventsFile = v4EventsFile(solved);
  const eventsBytes = Buffer.from(JSON.stringify(eventsFile), "utf8");
  const events = { file: `${row.id}.events.json`, bytes: eventsBytes.length, sha256: createHash("sha256").update(eventsBytes).digest("hex") };
  const commit = "c".repeat(40);
  const record = assembleV4Row(solved, eventsFile, field, events, {
    ...RUN(solved.growthSeconds),
    peakResidentKiB: 0,
    commit,
    clean: true,
    treeAtStart: { commit, clean: true },
    treeAtEnd: { commit, clean: true },
    growthSeconds: solved.growthSeconds,
    fixedShapeSeconds: solved.fixedShapeSeconds,
  });
  const rowBytes = JSON.stringify(record);
  return {
    source: `synthetic/${row.id}.row.json`,
    rowSha256: createHash("sha256").update(rowBytes).digest("hex"),
    row: JSON.parse(rowBytes) as V4RowRecord,
    field: { sha256, bytes: bytes.length, arrays: new Map(arrays.map((array) => [array.name, array.data])) },
    events: { sha256: events.sha256, bytes: eventsBytes.length, record: JSON.parse(eventsBytes.toString("utf8")) as V4EventsFile },
  };
}

describe("V4 table over a synthetic roster (items 5 to 8 and 10)", () => {
  const roster = syntheticV4Roster();
  const inputs = roster.cases.map((row) => produceV4(row));
  const digest = (id: string) => ({ sha256: createHash("sha256").update(id).digest("hex"), bytes: 64 });
  const equal = (ids: readonly string[]): RegressionInput => ({ committed: new Map(ids.map((id) => [id, digest(id)])), rerun: new Map(ids.map((id) => [id, { recorded: digest(id), file: digest(id) }])) });
  const regression = { v1v3: equal(AXI_CASES.map((row) => row.id)), v1b: equal(V1B_CASES.map((row) => row.id)) };
  const own = { commit: "d".repeat(40), clean: true };

  it("assembles, every row scored with every check passing, recomputing measures, pairs and readings from the files", () => {
    const table = assembleV4Table(inputs, regression, new Map(), own, roster);
    expect(table.label).toBe(V4_LABEL);
    expect(table.commit).toBe(own.commit);
    expect(table.consumed.map((entry) => [entry.id, entry.rowSha256])).toEqual(inputs.map((input) => [input.row.id, input.rowSha256]));
    for (const row of table.rows) {
      expect(row.status, row.id).toBe("scored");
      expect(row.checksPassed, `${row.id}: ${JSON.stringify(row.checks.filter((check) => !check.passed))}`).toBe(true);
      expect(row.checks.map((check) => check.check), row.id).toEqual(roster.cases.find((entry) => entry.id === row.id)!.checks);
      expect(row.states.map((state) => [state.name, state.timeS]), row.id).toEqual([["readout", 1.5], ["final", 3]]);
      expect(row.solves!.completions, row.id).toBeGreaterThan(5);
    }
    // The four rows of an arm are one grid: every pair is zero, every order undefined.
    expect(table.pairs.length).toBeGreaterThan(0);
    for (const pair of table.pairs) expect(pair.pair, `${pair.family} ${pair.measure}`).toBe(0);
    for (const order of table.orders) expect(order.order?.notComputed, `${order.family} ${order.measure}`).toBe("an increment is zero");
    // The end-time volume is recomputed here from the published final state, written out.
    const input = inputs[0] as V4RowInput;
    const filled = input.field!.arrays.get("final.filled")!;
    const fills = input.field!.arrays.get("final.fill")!;
    const grid = harnessGrid({ cellSizeM: 4e-7, ...roster.cases[0]!.grid });
    let half = 0;
    for (let j = 0; j < grid.nz; j++) {
      for (let i = 0; i < grid.nr; i++) {
        const p = i + grid.nr * j;
        const ring = Math.PI * (grid.re[i + 1]! ** 2 - grid.re[i]! ** 2) * (grid.ze[j + 1]! - grid.ze[j]!);
        half += filled[p] === 1 ? ring : fills[p]! * ring;
      }
    }
    const final = table.rows[0]!.states.find((state) => state.name === "final")!;
    expect(Math.abs(final.shape.volumeM3 / (2 * half) - 1)).toBeLessThan(1e-13);
    // D at 3 s is positive (the end face's corner fills first), every pair is zero: read and converged, the
    // control passes, January as planned; F9 misses (no 5% between the next two), and so does S39.
    expect(table.verdict.precondition.holds).toBe(true);
    expect([table.verdict.read, table.verdict.converged, table.verdict.g4Reading, table.verdict.control.passes, table.verdict.january]).toEqual([true, true, "converged", true, "as planned"]);
    expect(table.f9.outcome).toBe("miss");
    const domainL = table.domain.measures.find((entry) => entry.timeS === 3 && entry.measure === "L")!;
    expect(domainL.relative).toBe(Math.abs((domainL.row! - domainL.against!) / domainL.against!));
    expect(table.forecasts.map((mark) => [mark.id, mark.outcome])).toEqual([["S39", "miss"], ["S43", domainL.relative! <= 0.001 ? "hit" : "miss"], ["S45", "hit"]]);
    // The first v4t row's fixed-shape solve and its start check (check 5) are read.
    const first = table.rows[0]!;
    expect(first.readings!.fixedShapes).toHaveLength(1);
    expect(first.readings!.fixedShapes[0]!.converged).toBe(true);
    expect(first.startCheck!.relativeDifference!).toBeLessThan(1e-9);
    expect(first.startCheck!.corner!.surfaceHarness).toBe(first.startCheck!.corner!.surfaceSolver);
    expect(table.readings.fixedShape[0]!.sizes.map((size) => size.cellSizeM)).toEqual([4e-7, 2e-7]);
    expect(table.regression.v1v3.equal + table.regression.v1b.equal).toBe(66);
    expect(table.controlsExecutedBySuite).toHaveLength(3);
  });

  it("refuses a row whose files or records do not follow from each other, and fails check 12 on an edited run or class", () => {
    const input = inputs[0] as V4RowInput;
    const score = (edited: V4RowInput) => scoreV4Row(roster.cases[0]!, edited, new Map());
    expect(score(input).status).toBe("scored");
    // A recorded measure that does not follow from the published state.
    const states = input.row.states.map((state, k) => (k === 1 ? { ...state, shape: { ...state.shape, halfLengthM: state.shape.halfLengthM * (1 + 2 ** -52) } } : state));
    expect(score({ ...input, row: { ...input.row, states } }).refusal).toMatch(/final: the recorded measures do not follow from the published state/);
    // An events file whose digest is not the row's.
    expect(score({ ...input, events: { ...input.events!, sha256: "0".repeat(64) } }).refusal).toBe("its events file is not the one its row records");
    // An event's measures edited: refused. An event's top-terrace runs edited: check 12 fails.
    const events = input.events!.record.events;
    const editMeasures = events.map((event, k) => (k === 3 ? { ...event, measures: event.measures.map((value, q) => (q === 0 ? value * 2 : value)) } : event));
    expect(score({ ...input, events: { ...input.events!, record: { ...input.events!.record, events: editMeasures } } }).refusal).toMatch(/events file's measures do not follow/);
    const editRuns = events.map((event, k) => (k === 1 ? { ...event, topRuns: event.topRuns.map((run) => [run[0]!, run[1]!, run[2]!, run[3]!, run[4]!, TERRACE_END_STEP]) } : event));
    const runsEdited = score({ ...input, events: { ...input.events!, record: { ...input.events!.record, events: editRuns } } });
    expect(runsEdited.status).toBe("scored");
    const check12 = runsEdited.checks.find((check) => check.check === 12)!;
    expect(check12.passed).toBe(false);
    expect(check12.detail).toMatch(/top-terrace runs at \d+ solves .*: 1 disagree \(first solve 1:/);
    // A published class edited at one boundary cell: check 12 fails on that state.
    const finalClass = Float64Array.from(input.field!.arrays.get("final.class")!);
    finalClass[finalClass.findIndex((value) => value === TERRACE_BASAL_UP)] = TERRACE_KINK;
    const arrays = new Map(input.field!.arrays);
    arrays.set("final.class", finalClass);
    const classEdited = score({ ...input, field: { ...input.field!, arrays } });
    expect(classEdited.checks.find((check) => check.check === 12)!.passed).toBe(false);
    expect(classEdited.checks.find((check) => check.check === 12)!.detail).toMatch(/final: \d+ boundary cells, 1 class and 0 law disagreements/);
    // A field file that is not the row's refuses the table.
    expect(() => score({ ...input, field: { ...input.field!, sha256: "0".repeat(64) } })).toThrow(/field file is not the one its row records/);
  });
});

// ---------------------------------------------------------------------------------------------
// WP4 V5 protocol (registered 2026-12-01), item 4's roster, pinned here from the protocol's text, and
// item 6's probe values re-read from the committed probe records.

/** The 42 ids of V5 item 4, transcribed here independently of cases.ts. */
const V5_REGISTERED_IDS = [
  "v5o-c7",
  "v5o-c6",
  "v5o-a7",
  "v5o-a6",
  "v5s-c7",
  ...["0p35", "0p175", "0p0875", "0p04375"].flatMap((grid) => ["c7", "c6", "a7", "a6"].flatMap((interval) => ["basal", "prism"].map((facet) => `v5a-${grid}-${interval}-${facet}`))),
  "v5c-0p35-c7-basal",
  "v5c-0p35-c7-prism",
  "v5c-0p175-c7-basal",
  "v5c-0p175-c7-prism",
  "v5k-0p04375-c7",
];

describe("V5 roster (V5 protocol items 2 to 7)", () => {
  it("registers exactly the forty-two rows with item 2's oracle options and stops, item 3's starts and arms, and the held-out rows", () => {
    expect(V5_CASES.map((row) => row.id)).toEqual(V5_REGISTERED_IDS);
    expect(V5_REGISTERED_IDS).toHaveLength(42);
    const intervals = {
      c7: ["balance-hv-facet-v7", -8, 0.01, [1000, 4000], "e2", 259],
      c6: ["aggregate-hv-g1h1-v6", -8, 0.01, [1000, 4000], "p5", 224],
      a7: ["balance-hv-facet-v7", -6, 0.00906, [500, 2000], "p1", 157],
      a6: ["aggregate-hv-g1h1-v6", -6, 0.00906, [500, 2000], "p2", 141],
    } as const;
    for (const interval of V5_INTERVALS) {
      const [policy, tempC, sigma, thresholds, run, updates] = intervals[interval.tag];
      expect([interval.surfacePolicy, interval.tempC, interval.sigmaInfinity, interval.thresholdsSites, interval.probeRun, interval.probeUpdates], interval.tag).toEqual([policy, tempC, sigma, thresholds, run, updates]);
    }
    const cells = { "0p35": 0.35e-6, "0p175": 0.175e-6, "0p0875": 0.0875e-6, "0p04375": 0.04375e-6 } as const;
    const heldOut = ["v5s-c7", "v5a-0p04375-c6-basal", "v5a-0p04375-c6-prism", "v5a-0p04375-a7-basal", "v5a-0p04375-a7-prism", "v5a-0p04375-a6-basal", "v5a-0p04375-a6-prism", "v5k-0p04375-c7"];
    for (const row of V5_CASES) {
      expect(row.heldOut, row.id).toBe(heldOut.includes(row.id));
      if (row.kind === "oracle") {
        const oracle = row as V5OracleCase;
        const [policy, tempC, sigma, thresholds] = intervals[oracle.interval];
        const stepping = oracle.id === "v5s-c7";
        // Item 2's options, every one explicit; paramSet, farField and divTol differ from the constructor's defaults.
        expect(v5OracleOptions(oracle), oracle.id).toEqual({
          surfacePolicy: policy,
          paramSet: "M1",
          dims: { nx: 48, ny: 48, nz: 48 },
          domain: "hexPrism",
          center: [24, 24, 24],
          farField: "monopole-matched",
          dxUm: 0.35,
          pressurePa: 101325,
          tempC,
          sigmaInfinity: sigma,
          seedRadius: 2,
          seedThickness: 1,
          cflFill: stepping ? 0.05 : 0.1,
          relaxTol: 1e-9,
          divTol: 1e-7,
          relaxMaxSweeps: 200000,
          noiseEpsilon: 0,
          rngSeed: 1,
        });
        expect(oracle.thresholdsSites, oracle.id).toEqual(thresholds);
        expect(oracle.stop, oracle.id).toEqual(stepping ? { kind: "time", atOrAfterS: 14.648307646109096 } : { kind: "mass", thresholdSites: thresholds[1] });
        expect(oracle.checks, oracle.id).toEqual(["O1", "O2", "O3", "O4"]);
        expect(oracle.o3Deciding, oracle.id).toBe(oracle.id === "v5o-c7");
        expect(oracle.role, oracle.id).toBe(stepping ? "stepping" : oracle.id === "v5o-c7" ? "marked" : "reported");
        continue;
      }
      const axi = row as V5AxiCase;
      const [family, gridTag, interval, facet] = axi.id.split("-") as [string, keyof typeof cells, keyof typeof intervals, string | undefined];
      expect(axi.family, axi.id).toBe(family);
      expect(axi.gridTag, axi.id).toBe(gridTag);
      expect(axi.cellSizeM, axi.id).toBe(cells[gridTag]);
      expect(axi.interval, axi.id).toBe(interval);
      expect(axi.oracle, axi.id).toBe(`v5o-${interval}`);
      expect([axi.tempC, axi.pressurePa, axi.sigmaInfinity], axi.id).toEqual([intervals[interval][1], 101325, intervals[interval][2]]);
      expect(axi.outer, axi.id).toEqual({ side: "monopole", top: "monopole" });
      expect(axi.checks, axi.id).toEqual(["S", 1, 2, 3, 7, 8]);
      expect(axi.arm, axi.id).toEqual(family === "v5k" ? { kind: "constant", alphaHK: 1 } : { kind: "uniform-facet", facet, set: "M1" });
      expect(axi.start, axi.id).toBe(family === "v5c" ? "centre" : "top-up");
      const role = family === "v5c" ? "control-a" : family === "v5k" ? "control-b" : interval !== "c7" ? "reported" : gridTag === "0p04375" ? "marked" : gridTag === "0p35" ? "literal" : "reported";
      expect(axi.role, axi.id).toBe(role);
      // Item 6: the probe ran every solver-axi row but the held-out ones; case A v7's 0.04375 um rows carry its centre-start near twins.
      expect(axi.probe === null, axi.id).toBe(heldOut.includes(axi.id));
      expect(axi.nearTwin !== null, axi.id).toBe(axi.id === "v5a-0p04375-a7-basal" || axi.id === "v5a-0p04375-a7-prism");
    }
    expect(V5_ROSTER.verdict.marked).toEqual(["v5a-0p04375-c7-basal", "v5a-0p04375-c7-prism"]);
    expect(V5_ROSTER.verdict.literal).toEqual(["v5a-0p35-c7-basal", "v5a-0p35-c7-prism"]);
    expect(V5_ROSTER.verdict.o3Row).toBe("v5o-c7");
    expect(V5_ROSTER.verdict.v6Rows).toEqual(["v5a-0p04375-c6-basal", "v5a-0p04375-c6-prism"]);
    expect(V5_ROSTER.verdict.controlA.map((entry) => [entry.row, entry.counterpart])).toEqual([
      ["v5c-0p35-c7-basal", "v5a-0p35-c7-basal"],
      ["v5c-0p35-c7-prism", "v5a-0p35-c7-prism"],
      ["v5c-0p175-c7-basal", "v5a-0p175-c7-basal"],
      ["v5c-0p175-c7-prism", "v5a-0p175-c7-prism"],
    ]);
    expect(V5_ROSTER.verdict.controlB).toEqual({ row: "v5k-0p04375-c7", counterparts: ["v5a-0p04375-c7-basal", "v5a-0p04375-c7-prism"] });
    expect(V5_ROSTER.verdict.stepping).toEqual({ row: "v5s-c7", against: "v5o-c7" });
    // F46-F50 with the plan's marking rules: ranges inclusive, "below" strict, values unrounded.
    expect(V5_ROSTER.forecasts.map((forecast) => [forecast.id, forecast.rule])).toEqual([
      ["F46", { kind: "stepping", clauses: [{ reading: "xG", low: 0.01, high: 0.035 }, { reading: "xD", low: -0.005, high: 0.01 }] }],
      ["F47", { kind: "ratios", over: "stepping-equal-start", clauses: [{ row: "v5a-0p35-c7-basal", below: 0.9 }, { row: "v5a-0p35-c7-prism", below: 0.9 }, { row: "v5a-0p04375-c7-basal", low: 0.95, high: 1.02 }, { row: "v5a-0p04375-c7-prism", low: 0.95, high: 1.02 }] }],
      ["F48", { kind: "ratios", over: "G", clauses: [{ row: "v5a-0p04375-c6-basal", low: 1.15, high: 1.2 }, { row: "v5a-0p04375-c6-prism", low: 1.15, high: 1.2 }] }],
      ["F49", { kind: "ratios", over: "G", clauses: [{ row: "v5a-0p04375-a6-basal", low: 1.38, high: 1.44 }, { row: "v5a-0p04375-a6-prism", low: 1.12, high: 1.17 }] }],
      ["F50", { kind: "wall-time", perRowSeconds: 3600, totalSeconds: 14400 }],
    ]);
  });

  it("selects item 9's eight row commands, which together run every row exactly once", () => {
    const ids = (only: string) => v5Selection(only).map((row) => row.id);
    const commands = [
      "v5s-c7",
      "v5o-c7",
      "v5o-c6,v5o-a6",
      "v5o-a7",
      "v5a-0p04375-c7-basal,v5a-0p04375-a7-basal,v5a-0p04375-a6-basal",
      "v5a-0p04375-c7-prism,v5a-0p04375-a7-prism,v5a-0p04375-a6-prism",
      "v5a-0p04375-c6",
      "v5k,v5c,v5a-0p35,v5a-0p175,v5a-0p0875",
    ];
    const all = commands.flatMap(ids);
    expect([...all].sort()).toEqual([...V5_REGISTERED_IDS].sort());
    expect(new Set(all).size).toBe(42);
    expect(ids("v5a-0p04375-c6")).toEqual(["v5a-0p04375-c6-basal", "v5a-0p04375-c6-prism"]);
    expect(() => ids("v5x")).toThrow(/no registered V5 row starts with "v5x"/);
  });

  it("holds item 6's probe values exactly as the committed probe records hold them", () => {
    const record = (file: string): { readonly m1: number; readonly results: ReadonlyArray<Record<string, unknown>> } => JSON.parse(readFileSync(`${REPO_ROOT}${file}`, "utf8"));
    let ratios = 0;
    for (const row of V5_CASES) {
      if (row.kind !== "solver-axi") continue;
      for (const [label, value] of [["probe", row.probe], ["near twin", row.nearTwin]] as const) {
        if (value === null) continue;
        const entry = record(value.file).results[value.index]!;
        expect(Object.is(entry["ratioDm"], value.ratio), `${row.id} ${label}`).toBe(true);
        // The entry ran this row: eqarea, its cell size, its start and its arm.
        expect(entry["rule"], row.id).toBe("eqarea");
        expect(entry["h"], row.id).toBe(row.cellSizeM / 1e-6);
        expect(entry["fill"], row.id).toBe(label === "near twin" || row.start === "centre" ? "centre" : "topup");
        expect(entry["arm"], row.id).toBe(`uniform-${String(row.facet)}`);
        expect(entry["status"], row.id).toBe("reached");
        expect(value.source, row.id).toBe(`${value.file}, results[${value.index}].ratioDm`);
        if (label === "probe") ratios++;
      }
    }
    expect(ratios).toBe(30);
    // Item 6's oracle runs: the extract holds each to t2, record for record.
    const extract = JSON.parse(readFileSync(`${REPO_ROOT}evidence/phase10-axisymmetric-v5/probe/runs-extract.json`, "utf8")) as {
      readonly recordCount: number;
      readonly runs: Readonly<Record<string, { readonly thresholdsSites: readonly number[]; readonly t2: { readonly tick: number }; readonly records: ReadonlyArray<{ readonly tick: number }> }>>;
    };
    let records = 0;
    for (const row of V5_CASES) {
      if (row.kind !== "oracle" || row.probe === null) continue;
      const run = extract.runs[row.probe.run]!;
      expect(run.records, row.id).toHaveLength(row.probe.updates);
      expect(run.t2.tick, row.id).toBe(row.probe.updates);
      expect(run.records.map((entry) => entry.tick), row.id).toEqual(Array.from({ length: row.probe.updates }, (_, k) => k + 1));
      expect(run.thresholdsSites, row.id).toEqual([...row.thresholdsSites]);
      records += run.records.length;
    }
    expect(records).toBe(extract.recordCount);
    expect(records).toBe(781);
  });
});

// ---------------------------------------------------------------------------------------------
// WP4 January protocol (registered 2026-12-01), items 1 and 5 to 10, read through the harness: the
// roster pinned here from the protocol's text; the harness's copies of items 2 and 3 against the
// solver's, bit for bit, on hand-built shapes with fills and on grown states; G5's reading, the
// isolation reading, the triggers and F51-F58 on constructed records (pairs of exactly 5% and 4.999%,
// D <= 0, no facet-law cell, a pass at 8 s only, a mixed isolation reading and a tie); the table's
// refusals; item 7's probe agreement on the registered 0.4 um rows; and the pipeline over a cheap
// synthetic roster. No 0.05 um row runs here. Numerics and development evidence only.

/** January item 5's ids, transcribed here independently of cases.ts. */
const JAN_TAGS = ["0p4", "0p2", "0p1", "0p05"] as const;
const JAN_CANDIDATE_IDS = [...JAN_TAGS.map((tag) => `jat-${tag}`), ...JAN_TAGS.map((tag) => `jsl-${tag}`)];
const JAN_CONTROL_IDS = V4_REGISTERED_IDS.filter((id) => id !== "v4d-0p1");
const JAN_CONDITIONAL_IDS = [...JAN_TAGS.map((tag) => `jaf-${tag}`), ...JAN_TAGS.map((tag) => `jsw-${tag}`)];
const JAN_PROBE_DIR = "evidence/phase10-axisymmetric-jan/probe/runs";

describe("January roster (January protocol items 1, 5 and 7)", () => {
  it("registers the eight candidate rows, the twelve controls and the conditional rows named now, on V4's case", () => {
    expect(JAN_CASES.map((row) => row.id)).toEqual(JAN_CANDIDATE_IDS);
    expect(JAN_ROSTER.controls.map((row) => row.id)).toEqual(JAN_CONTROL_IDS);
    expect(JAN_ROSTER.conditional.map((row) => row.id)).toEqual(JAN_CONDITIONAL_IDS);
    const sizes: Record<string, number> = { "0p4": 4e-7, "0p2": 2e-7, "0p1": 1e-7, "0p05": 5e-8 };
    for (const row of [...JAN_ROSTER.cases, ...JAN_ROSTER.conditional]) {
      const h = sizes[row.cellTag] as number;
      expect(row.cellSizeM, row.id).toBe(h);
      expect(row.grid, row.id).toEqual({ coreCellsR: Math.round(6.4e-6 / h), coreCellsZ: Math.round(10.4e-6 / h), extentRM: 1.2e-3, extentZM: 1.2e-3 });
      expect(row.body, row.id).toEqual({ kind: "disc", radiusCells: Math.round(2e-6 / h), halfThicknessCells: Math.round(4e-6 / h) });
      expect([row.endTimeS, row.readoutTimesS, row.outer], row.id).toEqual([8, [4], { side: "monopole", top: "monopole" }]);
      expect(row.checks, row.id).toEqual([1, 2, 3, 5, 7, 8, 12, 13]);
      expect(row.coreMarginM, row.id).toBe(2e-6);
    }
    expect(JAN_CORE_MARGIN_M).toBe(2e-6);
    const arm = (id: string) => [...JAN_ROSTER.cases, ...JAN_ROSTER.conditional].find((row) => row.id === id)!.arm;
    expect(arm("jat-0p1")).toEqual({ kind: "all-top", set: "M1" });
    expect(arm("jsl-0p1")).toEqual({ kind: "slope", set: "M1", tiltWindowM: 4e-7 });
    expect(arm("jsw-0p1")).toEqual({ kind: "slope", set: "M1", tiltWindowM: 8e-7 });
    expect(arm("jaf-0p1")).toEqual({ kind: "all-top-floor", set: "M1", floorLengthM: 8e-7 });
    // K = floor(R_w / h + 1e-9): 1, 2, 4 and 8 at R_w 0.4 um, 2 to 16 at 0.8 um.
    expect(JAN_CASES.map((row) => row.windowCells)).toEqual([null, null, null, null, 1, 2, 4, 8]);
    expect(JAN_ROSTER.conditional.map((row) => row.windowCells)).toEqual([null, null, null, null, 2, 4, 8, 16]);
    // Item 7: the probe records at 0.4 to 0.1 um, and for the second window at 0.2 and 0.1 um only.
    const probe = Object.fromEntries([...JAN_ROSTER.cases, ...JAN_ROSTER.conditional].map((row) => [row.id, row.probe?.file ?? null]));
    expect(probe).toEqual({
      "jat-0p4": `${JAN_PROBE_DIR}/at-0p4.json`,
      "jat-0p2": `${JAN_PROBE_DIR}/at-0p2.json`,
      "jat-0p1": `${JAN_PROBE_DIR}/at-0p1.json`,
      "jat-0p05": null,
      "jsl-0p4": `${JAN_PROBE_DIR}/sl-0p4.json`,
      "jsl-0p2": `${JAN_PROBE_DIR}/sl-0p2.json`,
      "jsl-0p1": `${JAN_PROBE_DIR}/sl-0p1.json`,
      "jsl-0p05": null,
      "jaf-0p4": null,
      "jaf-0p2": null,
      "jaf-0p1": null,
      "jaf-0p05": null,
      "jsw-0p4": null,
      "jsw-0p2": `${JAN_PROBE_DIR}/sl-rw0p8-0p2.json`,
      "jsw-0p1": `${JAN_PROBE_DIR}/sl-rw0p8-0p1.json`,
      "jsw-0p05": null,
    });
    expect(JAN_CASES.filter((row) => row.heldOut).map((row) => row.id)).toEqual(["jat-0p05", "jsl-0p05"]);
    expect(JAN_ROSTER.conditional.filter((row) => !row.built).map((row) => row.id)).toEqual(JAN_CONDITIONAL_IDS.slice(0, 4));
    expect(JAN_ROSTER.conditional.map((row) => row.trigger)).toEqual([..."ffff"].map(() => "floor").concat([..."ssss"].map(() => "second-window")));
    expect(JAN_CASES.every((row) => row.role === "candidate" && row.trigger === null && row.built)).toBe(true);
    // Item 6's rules and the ladders, coarse to fine.
    expect(JAN_ROSTER.g5).toEqual({
      endTimeS: 8,
      readoutTimeS: 4,
      measures: ["L", "R0", "D"],
      growthMeasures: ["L-4um", "R0-2um", "H0-4um"],
      fraction: 0.05,
      secondWindow: { ladder: "second window", against: "jsl-0p05", measures: ["L", "R0", "D"], fraction: 0.05 },
    });
    expect([...JAN_ROSTER.ladders.candidates, ...JAN_ROSTER.ladders.conditional, ...JAN_ROSTER.ladders.controls].map((ladder) => [ladder.name, ladder.ids.join(",")])).toEqual([
      ["all-top", "jat-0p4,jat-0p2,jat-0p1,jat-0p05"],
      ["slope", "jsl-0p4,jsl-0p2,jsl-0p1,jsl-0p05"],
      ["floor arm", "jaf-0p4,jaf-0p2,jaf-0p1,jaf-0p05"],
      ["second window", "jsw-0p4,jsw-0p2,jsw-0p1,jsw-0p05"],
      ["top-terrace (v4t)", "v4t-0p4,v4t-0p2,v4t-0p1,v4t-0p05"],
      ["uniform-facet (v4u)", "v4u-0p4,v4u-0p2,v4u-0p1,v4u-0p05"],
      ["constant (v4k)", "v4k-0p4,v4k-0p2,v4k-0p1,v4k-0p05"],
    ]);
    expect(JAN_ROSTER.isolation).toEqual({ candidate: "all-top", like: ["top-terrace (v4t)", "uniform-facet (v4u)"], measures: ["D", "L-4um", "H0-4um"] });
    expect(JAN_ROSTER.triggers.floor).toEqual({ ladder: "floor arm", candidates: ["all-top", "slope"], under: ["L-4um"], atLeast: ["D", "H0-4um"], fraction: 0.05 });
    expect(JAN_ROSTER.controlClause).toEqual({ fine: "v4k-0p05", coarse: "v4k-0p1", measures: ["L", "R0", "L-4um", "R0-2um"], fraction: 0.05 });
  });

  it("selects rows --only by prefixes in the list's order; a conditional row only by its own prefix; the floor arm and the controls refused by name", () => {
    expect(janSelection(undefined).map((row) => row.id)).toEqual(JAN_CANDIDATE_IDS);
    expect(janSelection("jat-0p4,jsl-0p4,jat-0p2,jsl-0p2").map((row) => row.id)).toEqual(["jat-0p4", "jsl-0p4", "jat-0p2", "jsl-0p2"]);
    // Item 10's sixth process, then its two 0.05 um processes.
    expect(janSelection("jat-0p1,jsl-0p1,jat-0p4,jat-0p2,jsl-0p4,jsl-0p2").map((row) => row.id)).toEqual(["jat-0p1", "jsl-0p1", "jat-0p4", "jat-0p2", "jsl-0p4", "jsl-0p2"]);
    expect(janSelection("jat-0p05").map((row) => row.id)).toEqual(["jat-0p05"]);
    expect(janSelection("jsl-0p05").map((row) => row.id)).toEqual(["jsl-0p05"]);
    // A short prefix never reaches a conditional row; its own does.
    expect(janSelection("j").map((row) => row.id)).toEqual(JAN_CANDIDATE_IDS);
    expect(janSelection("js").map((row) => row.id)).toEqual(JAN_CANDIDATE_IDS.slice(4));
    expect(janSelection("jsw-0p2,jsw-0p1").map((row) => row.id)).toEqual(["jsw-0p2", "jsw-0p1"]);
    expect(() => janSelection("jaf-0p1")).toThrow(/jaf-0p1: the floor arm \(all-top-floor\) is built only on its trigger/);
    expect(() => janSelection("jaf")).toThrow(/is built only on its trigger/);
    expect(() => janSelection("v4t-0p4")).toThrow(/names a control row, which runs under rows --set v4/);
    expect(() => janSelection("x")).toThrow(/no registered January row starts with "x"/);
    expect(() => janSelection("jat-0p4,")).toThrow(/non-empty prefixes/);
  });

  it("reads item 7's committed probe records: each the probe's rule on its grid, with its states at 4 s and 8 s, its solve count and its events", () => {
    const files = janScratchFiles();
    expect(files).toEqual(
      ["at-0p1", "at-0p2", "at-0p4", "sl-0p1", "sl-0p2", "sl-0p4", "sl-rw0p8-0p1", "sl-rw0p8-0p2"].map((name) => `${JAN_PROBE_DIR}/${name}.json`),
    );
    const expected: Record<string, readonly [string, number, number | null]> = {
      "at-0p1": ["all-top", 0.1, null],
      "at-0p2": ["all-top", 0.2, null],
      "at-0p4": ["all-top", 0.4, null],
      "sl-0p1": ["slope", 0.1, 0.4],
      "sl-0p2": ["slope", 0.2, 0.4],
      "sl-0p4": ["slope", 0.4, 0.4],
      "sl-rw0p8-0p1": ["slope", 0.1, 0.8],
      "sl-rw0p8-0p2": ["slope", 0.2, 0.8],
    };
    for (const file of files) {
      const record = JSON.parse(readFileSync(`${REPO_ROOT}${file}`, "utf8")) as Record<string, unknown> & {
        states: ReadonlyArray<{ name: string; timeS: number; shape: Record<string, number> }>;
        events: readonly unknown[];
      };
      const name = file.slice(JAN_PROBE_DIR.length + 1, -".json".length);
      expect([record["rule"], record["hUm"], record["rwUm"], record["status"], record["time"]], file).toEqual([...(expected[name] as readonly unknown[]), "reached", 8]);
      expect(record.states.map((state) => [state.name, state.timeS]), file).toEqual([["readout", 4], ["final", 8]]);
      for (const state of record.states) for (const key of ["L", "R0", "D", "H0", "V"]) expect(Number.isFinite(state.shape[key]), `${file} ${key}`).toBe(true);
      expect(record.events, file).toHaveLength(record["solves"] as number);
    }
  });

  it("transcribes F51 to F58 from item 7's table", () => {
    const rules = Object.fromEntries(JAN_ROSTER.forecasts.map((forecast) => [forecast.id, forecast.rule]));
    expect(Object.keys(rules)).toEqual(["F51", "F52", "F53", "F54", "F55", "F56", "F57", "F58"]);
    expect(rules["F51"]).toEqual({ kind: "pair-at-least", fine: "jat-0p05", coarse: "jat-0p1", measure: "D", fraction: 0.05 });
    expect(rules["F52"]).toEqual({
      kind: "pair-ranges",
      fine: "jat-0p05",
      coarse: "jat-0p1",
      ranges: [
        { measure: "D", low: 0.12, high: 0.2 },
        { measure: "L-4um", low: 0.1, high: 0.18 },
        { measure: "H0-4um", low: -0.12, high: -0.01 },
      ],
    });
    expect(rules["F53"]).toEqual({ kind: "pair-at-least", fine: "jsl-0p05", coarse: "jsl-0p1", measure: "D", fraction: 0.05 });
    expect(rules["F54"]).toEqual({
      kind: "pair-ranges",
      fine: "jsl-0p05",
      coarse: "jsl-0p1",
      ranges: [
        { measure: "D", low: 0.1, high: 0.45 },
        { measure: "L-4um", low: 0.08, high: 0.35 },
        { measure: "H0-4um", low: -0.12, high: -0.02 },
      ],
    });
    expect(rules["F55"]).toEqual({ kind: "facet-law-share", row: "jsl-0p05", fromS: 4, toS: 8, low: 0.01, high: 0.15 });
    expect(rules["F56"]).toEqual({ kind: "rim-width", fromS: 4, toS: 8, clauses: [{ row: "jat-0p05", low: 1.5e-7, high: 2.5e-7 }, { row: "jsl-0p05", low: 2e-7, high: 6e-7 }] });
    expect(rules["F57"]).toEqual({ kind: "untriggered" });
    expect(rules["F58"]).toEqual({ kind: "wall-time", perRowSeconds: 3600, totalSeconds: 12600 });
  });
});

/** A uniform grid of nr x nz cells of 0.1 um with no stretched cells: the hand-built shapes' grid. */
function janShapeGrid(nr: number, nz: number) {
  return harnessGrid({ cellSizeM: 1e-7, coreCellsR: nr, coreCellsZ: nz, extentRM: nr * 1e-7, extentZM: nz * 1e-7 });
}

/** Deterministic fills on every empty cell, in [0, 0.95): the walk reads only empty cells' fills. */
function janShapeFills(nr: number, nz: number, filled: Uint8Array): Float64Array {
  const fill = new Float64Array(nr * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nr; i++) if (filled[i + nr * j] !== 1) fill[i + nr * j] = (((7 * i + 13 * j + 3) % 19) / 19) * 0.95;
  return fill;
}

describe("January copies of items 2 and 3 (checks 3, 7 and 12)", () => {
  it("restates x_s and a as the solver's constants, and refuses the new arms in the V1-V3 copy by name", () => {
    expect(HARNESS_SLOPE_SURFACE_DIFFUSION_LENGTH_M).toBe(AXI_SLOPE_SURFACE_DIFFUSION_LENGTH_M);
    expect(HARNESS_SLOPE_STEP_HEIGHT_BASAL_M).toBe(AXI_SLOPE_STEP_HEIGHT_BASAL_M);
    expect(HARNESS_SLOPE_STEP_HEIGHT_PRISM_M).toBe(AXI_SLOPE_STEP_HEIGHT_PRISM_M);
    expect([HARNESS_SLOPE_SURFACE_DIFFUSION_LENGTH_M, HARNESS_SLOPE_STEP_HEIGHT_BASAL_M, HARNESS_SLOPE_STEP_HEIGHT_PRISM_M]).toEqual([1e-8, 3.7e-10, 3.9e-10]);
    const grid = janShapeGrid(4, 4);
    const occupancy = harnessOccupancy(grid, [[0, 0]]);
    for (const arm of [{ kind: "all-top", set: "M1" }, { kind: "slope", set: "M1", tiltWindowM: 4e-7 }] as const) {
      expect(() => harnessOperator(grid, occupancy, harnessPhysics(V4_T, V4_P), arm, { side: "monopole", top: "monopole" }, V4_SIGMA)).toThrow(
        new RegExp(`the ${arm.kind} arm's copy is harnessSteppedOperator`),
      );
    }
  });

  it("classifies all-top as the solver does, every run a top terrace with its facing's law, on every hand-built shape", () => {
    for (const shape of SHAPES) {
      const { nr, nz, filled } = occupancyOf(shape);
      const mine = harnessAllTopClassification(nr, nz, filled);
      const theirs = allTopClassification({ nr, nz }, filled);
      expect(Array.from(mine.cellClass), shape.name).toEqual(Array.from(theirs.cellClass));
      expect(Array.from(mine.law), shape.name).toEqual(Array.from(theirs.law));
      expect(Array.from(mine.topTerrace), shape.name).toEqual(Array.from(theirs.topTerrace));
      expect(mine.runs.map((run) => [run.kind, run.line, run.first, run.last, run.firstEnd, run.lastEnd, run.top]), shape.name).toEqual(
        theirs.runs.map((run) => [run.kind, run.line, run.first, run.last, run.firstEnd, run.lastEnd, run.top]),
      );
      expect(mine.runs.every((run) => run.top), shape.name).toBe(true);
      // Every facing cell of either sense takes its facing's law; kink and concave cells one.
      for (let p = 0; p < nr * nz; p++) {
        const kind = mine.cellClass[p] as number;
        const law = kind === TERRACE_BASAL_UP || kind === TERRACE_BASAL_DOWN ? TERRACE_LAW_BASAL : kind === TERRACE_PRISM_OUT || kind === TERRACE_PRISM_IN ? TERRACE_LAW_PRISM : TERRACE_LAW_ONE;
        expect(mine.law[p], `${shape.name} cell ${p}`).toBe(law);
      }
    }
  });

  it("walks, tilts and gives g as the solver does, bit for bit, on every hand-built shape with fills and every reach", () => {
    let compared = 0;
    let senses = new Set<number>();
    let convex = 0;
    for (const shape of SHAPES) {
      const { nr, nz, filled } = occupancyOf(shape);
      const grid = janShapeGrid(nr, nz);
      const classes = terraceCellClasses({ nr, nz }, filled);
      for (const fill of [new Float64Array(nr * nz), janShapeFills(nr, nz, filled)]) {
        for (const reach of [0, 1, 2, 3, 8]) {
          for (let p = 0; p < nr * nz; p++) {
            const kind = classes[p] as number;
            if (kind !== TERRACE_BASAL_UP && kind !== TERRACE_BASAL_DOWN && kind !== TERRACE_PRISM_OUT && kind !== TERRACE_PRISM_IN) continue;
            const mine = harnessSlopeWindow(grid, filled, fill, p, kind, reach);
            const theirs = slopeWindow(grid, filled, fill, p, kind, reach);
            expect(mine.x, `${shape.name} cell ${p} K ${reach}`).toEqual(theirs.x);
            expect(mine.y, `${shape.name} cell ${p} K ${reach}`).toEqual(theirs.y);
            const t = harnessSlopeTilt(mine);
            expect(Object.is(t, slopeTilt(theirs)), `${shape.name} cell ${p} K ${reach}`).toBe(true);
            expect(Object.is(harnessSlopeG(t, kind), slopeG(slopeTilt(theirs), kind === TERRACE_BASAL_UP || kind === TERRACE_BASAL_DOWN ? 3.7e-10 : 3.9e-10)), `${shape.name} cell ${p}`).toBe(true);
            if (mine.stops.includes("convex")) convex++;
            senses.add(kind);
            compared++;
          }
        }
      }
    }
    // Every sense is walked, and convex edges stop some windows.
    expect([...senses].sort()).toEqual([TERRACE_BASAL_UP, TERRACE_BASAL_DOWN, TERRACE_PRISM_OUT, TERRACE_PRISM_IN].sort());
    expect(convex).toBeGreaterThan(0);
    expect(compared).toBeGreaterThan(500);
    senses = new Set();
  });

  it("solves the composite closure to the solver's own double: c(s) = g + (1 - g) alphaHK(facet, T, s, M1), the surface value and the coefficient", () => {
    const laws = steppedLaws({ kind: "slope", set: "M1", tiltWindowM: 4e-7 }, V4_T);
    const X0 = kineticLength(V4_T, V4_P);
    let compared = 0;
    for (const facet of ["basal", "prism"] as const) {
      const law = facet === "basal" ? laws.basal : laws.prism;
      for (const g of [0, 1e-3, 0.05, 0.0999, 0.5, 0.94, 1]) {
        for (const sigmaP of [-1e-3, 0, 2e-4, 1.2e-3, 4.5e-3, 1e-2]) {
          for (const [factor, half] of [[1, 2e-7], [Math.SQRT2, 5e-8], [1.25, 2.5e-8]] as const) {
            const s = harnessCompositeSurfaceValue(facet, V4_T, g, sigmaP, factor, half, X0);
            expect(Object.is(s, compositeSurfaceValue(law, g, sigmaP, factor, half, X0)), `${facet} g ${g} sigma ${sigmaP}`).toBe(true);
            expect(Object.is(harnessCompositeCoefficient(facet, V4_T, g, s), alphaHKComposite(law, g, s)), `${facet} g ${g} sigma ${sigmaP}`).toBe(true);
            compared++;
          }
        }
      }
    }
    expect(compared).toBe(252);
    // At g = 0 the composite is core's alphaHK itself; at g = 1 it is one.
    expect(harnessCompositeCoefficient("basal", V4_T, 0, 1.2e-3)).toBe(alphaHK("basal", V4_T, 1.2e-3, "M1"));
    expect(harnessCompositeCoefficient("prism", V4_T, 1, 1.2e-3)).toBe(1);
  });

  it("gives each start body's facing cells t = 0 and g = 0, and rebuilds the solver's operator there bit for bit under both arms (check 5's second start)", () => {
    const row = JAN_CASES.find((entry) => entry.id === "jsl-0p4") as JanCase;
    const grid = makeAxiGrid({ cellSizeM: row.cellSizeM, ...row.grid });
    const harness = harnessGrid({ cellSizeM: row.cellSizeM, ...row.grid });
    const filled = fillByCentre(grid, (rCells, zCells) => rCells < row.body.radiusCells && zCells < row.body.halfThicknessCells);
    const physics = axiPhysics({ tempC: V4_T, pressurePa: V4_P, sigmaInfinity: V4_SIGMA });
    const zero = new Float64Array(grid.nr * grid.nz);
    for (const arm of [{ kind: "all-top", set: "M1" }, { kind: "slope", set: "M1", tiltWindowM: 4e-7 }] as const) {
      const problem = steppedProblem(grid, filled, zero, physics, row.outer, V4_SIGMA, arm, V4_T);
      const result = solveStepped(problem, new Float64Array(grid.nr * grid.nz));
      expect(result.converged, arm.kind).toBe(true);
      const classification = harnessAllTopClassification(grid.nr, grid.nz, filled);
      const cells = harnessSlopeCells(harness, filled, zero, classification, 1);
      expect(cells.cells.length).toBeGreaterThan(10);
      expect([...cells.tilt].every((t) => t === 0) && [...cells.g].every((g) => g === 0)).toBe(true);
      const copy = harnessSteppedOperator(harness, filled, harnessPhysics(V4_T, V4_P), row.outer, V4_SIGMA, { tempC: V4_T, u: result.u }, arm.kind === "all-top" ? { kind: "all-top" } : { kind: "slope", gByCell: cells.gByCell });
      for (const name of ["diag", "offW", "offE", "offS", "offN", "crystalG", "outerG", "rhs", "areaFactor"] as const) {
        expect(Array.from(copy[name]), `${arm.kind} ${name}`).toEqual(Array.from(result.operator[name]));
      }
      expect(Array.from(copy.surface).filter((_, p) => copy.crystalFaces[p] !== 0), arm.kind).toEqual(Array.from(result.surface).filter((_, p) => copy.crystalFaces[p] !== 0));
      expect(check3FacetConvergence([{ reported: { start: arm.kind, converged: true, uptakeHalf: result.uptake }, u: result.u, copy }]).passed, arm.kind).toBe(true);
    }
  });
});

/** A constructed row as item 6 reads it: its 4 s and 8 s measures, and only what G5, the triggers and the isolation reading read. */
function janFake(id: string, end: { L: number; R0: number; D: number }, extras: Partial<JanReadable> & { readonly early?: { L: number; R0: number; D: number } } = {}): JanReadable {
  const shape = (value: { L: number; R0: number; D: number }) => ({
    halfLengthM: value.L,
    axisHeightM: value.L - value.D,
    hollowDepthM: value.D,
    rimColumn: 0,
    equatorRadiusM: value.R0,
    maxRadiusM: value.R0,
    volumeM3: 1,
    columns: 1,
    rows: 1,
    oneCellRimCells: 0,
    oneCellPlateCells: 0,
  });
  const { early, ...rest } = extras;
  const slope = id.startsWith("jsl") || id.startsWith("jsw");
  return {
    id,
    status: "scored",
    refusal: null,
    failure: null,
    checksPassed: true,
    failing: [],
    states: [
      { timeS: 4, shape: shape(early ?? end) },
      { timeS: 8, shape: shape(end) },
    ],
    exercised: slope ? true : null,
    facetLawSolves: slope ? 5 : null,
    facetLaw: slope ? { share: 0.05, gBins: null } : null,
    ...rest,
  };
}

/** A ladder's four constructed rows: the two finest as given, the two coarser rows inside the rules. */
function janFakeLadder(family: string, fine: { L: number; R0: number; D: number }, coarse: { L: number; R0: number; D: number }, extras: { fine?: Partial<JanReadable> & { early?: { L: number; R0: number; D: number } }; coarse?: Partial<JanReadable> & { early?: { L: number; R0: number; D: number } } } = {}): Array<[string, JanReadable]> {
  return [
    [`${family}-0p4`, janFake(`${family}-0p4`, { L: 6e-6, R0: 3e-6, D: 1e-6 })],
    [`${family}-0p2`, janFake(`${family}-0p2`, { L: 6e-6, R0: 3e-6, D: 1e-6 })],
    [`${family}-0p1`, janFake(`${family}-0p1`, coarse, extras.coarse)],
    [`${family}-0p05`, janFake(`${family}-0p05`, fine, extras.fine)],
  ];
}

const JAN_ALL_TOP = JAN_ROSTER.ladders.candidates[0]!;
const JAN_SLOPE = JAN_ROSTER.ladders.candidates[1]!;

describe("G5's reading on constructed records (January item 6)", () => {
  // In units of 1: 0.05 x 20 is 1 exactly in float64, so D of 20 against 19 is a pair of exactly 5%.
  const read = (fine: { L: number; R0: number; D: number }, coarse: { L: number; R0: number; D: number }, slope = false, extras = {}) =>
    janG5Reading(slope ? JAN_SLOPE : JAN_ALL_TOP, new Map(janFakeLadder(slope ? "jsl" : "jat", fine, coarse, extras)), JAN_ROSTER.g5, slope);

  it("reads a pair of exactly 5% as not converged and one of 4.999% as converged, on L, R0 and D alike", () => {
    expect(0.05 * 20).toBe(1);
    const exactly = read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19 });
    expect(exactly.reading).toBe("not converged");
    expect(exactly.clauses.find((clause) => clause.measure === "D")).toMatchObject({ difference: 1, bound: 1, under: false });
    expect(exactly.labels).toEqual([]);
    const inside = read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.0002 });
    expect(inside.clauses.find((clause) => clause.measure === "D")!.pair).toBeCloseTo(0.04999, 12);
    expect(inside.reading).toBe("converged");
    // H0 - 4 um's pair is -4.999% there: under 5% in magnitude, so no label.
    expect(inside.growthPairs.map((pair) => [pair.measure, pair.fractionOrMore])).toEqual([["L-4um", false], ["R0-2um", false], ["H0-4um", false]]);
    expect(inside.labels).toEqual([]);
    // L and R0 decide too: 38 against 40 is exactly 5%.
    expect(read({ L: 40, R0: 40, D: 20 }, { L: 38, R0: 40, D: 20 }).reading).toBe("not converged");
    expect(read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 38, D: 20 }).reading).toBe("not converged");
    // The fine value below the coarse one, by magnitude: |20 - 21| = 1 is not under 0.05 x 20.
    expect(read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 21 }).reading).toBe("not converged");
    // The grid error: three increments, two orders and the last increment, per measure.
    const error = inside.gridError.find((entry) => entry.measure === "D")!;
    expect(error.values).toEqual([1e-6, 1e-6, 19.0002, 20]);
    expect(error.increments).toEqual([0, 19.0002 - 1e-6, 20 - 19.0002]);
    expect(error.orders.map((order) => order?.notComputed ?? null)).toEqual(["an increment is zero", null]);
    expect(error.lastIncrement).toBe(20 - 19.0002);
    expect(inside.gridError.map((entry) => entry.measure)).toEqual(["L", "R0", "D", "L-4um", "R0-2um", "H0-4um"]);
  });

  it("reads D <= 0 on a finest row, and on slope no facet-law cell from 4 to 8 s, as not read (not exercised)", () => {
    for (const depth of [0, -1e-9]) {
      const flat = read({ L: 40, R0: 40, D: depth }, { L: 40, R0: 40, D: 19.5 });
      expect(flat.reading, String(depth)).toBe("not read");
      expect(flat.precondition!.holds).toBe(false);
      expect(flat.notReadBecause).toEqual(["not exercised: D at 8 s is not positive on jat-0p05"]);
    }
    expect(read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 0 }).notReadBecause).toEqual(["not exercised: D at 8 s is not positive on jat-0p1"]);
    const unexercised = read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.5 }, true, { fine: { exercised: false, facetLawSolves: 0 } });
    expect(unexercised.reading).toBe("not read");
    expect(unexercised.notReadBecause).toEqual(["not exercised: no facing cell of jsl-0p05 has g under 0.1 at a solve from 4 to 8 s"]);
    expect(unexercised.precondition!.rows.map((entry) => [entry.id, entry.positive, entry.exercised])).toEqual([["jsl-0p1", true, true], ["jsl-0p05", true, false]]);
    // The same rows on slope with a facet-law cell read converged, with the facet-law share beside the reading.
    const exercised = read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.5 }, true);
    expect([exercised.reading, exercised.facetLaw]).toEqual(["converged", { row: "jsl-0p05", share: 0.05, gBins: null }]);
    // all-top has no facet-law precondition.
    expect(read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.5 }, false, { fine: { exercised: false } }).reading).toBe("converged");
  });

  it("labels a pass at 8 s only, and a pass whose growth pairs are 5% or more, and reads a failed check, a failure or a refusal as not read", () => {
    // V4's test at 4 s fails (D 10%) and at 8 s holds (D 2.5%): "at 8 s only", as v4u's did.
    const late = read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.5 }, false, { fine: { early: { L: 40, R0: 40, D: 20 } }, coarse: { early: { L: 40, R0: 40, D: 18 } } });
    expect([late.reading, late.labels]).toEqual(["converged", ["at 8 s only"]]);
    expect(late.clausesAtReadout.find((clause) => clause.measure === "D")!.under).toBe(false);
    // L 6.0 against 5.8 um passes (3.3%), L - 4 um 2.0 against 1.8 um does not (10%).
    const growth = read({ L: 6e-6, R0: 3e-6, D: 1e-6 }, { L: 5.8e-6, R0: 3e-6, D: 0.98e-6 });
    expect([growth.reading, growth.labels]).toEqual(["converged", ["passes V4's test, growth not converged"]]);
    expect(growth.growthPairs.find((pair) => pair.measure === "L-4um")).toMatchObject({ fractionOrMore: true });
    // Not read: a failed check, a named failure, a refusal, a missing row.
    const rows = new Map(janFakeLadder("jat", { L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.5 }));
    rows.set("jat-0p2", { ...(rows.get("jat-0p2") as JanReadable), checksPassed: false, failing: [13] });
    rows.set("jat-0p4", { ...(rows.get("jat-0p4") as JanReadable), status: "not-converged", failure: "newton-step-limit" });
    rows.set("jat-0p1", { ...(rows.get("jat-0p1") as JanReadable), status: "refused", refusal: "its events file is not the one its row records" });
    rows.delete("jat-0p05");
    const unread = janG5Reading(JAN_ALL_TOP, rows, JAN_ROSTER.g5, false);
    expect(unread.reading).toBe("not read");
    expect(unread.notReadBecause).toEqual([
      "jat-0p4 has a named failure (newton-step-limit)",
      "jat-0p2 fails check(s) 13",
      "jat-0p1 is refused (its events file is not the one its row records)",
      "jat-0p05 is missing",
      "the precondition is not read on jat-0p1 and jat-0p05",
    ]);
  });

  it("labels slope by its second window: R_w not tested when dropped, owed or not read; depends on R_w when not converged or 5% or more away", () => {
    const window = JAN_ROSTER.ladders.conditional[1]!;
    const rows = new Map([...janFakeLadder("jsl", { L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.5 }), ...janFakeLadder("jsw", { L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.5 })]);
    const converged = janG5Reading(window, rows, JAN_ROSTER.g5, true);
    expect(converged.reading).toBe("converged");
    expect(janSecondWindowLabel(converged, rows, JAN_ROSTER.g5).label).toBeNull();
    for (const reading of ["dropped by name", "owed", "not read"] as const) {
      expect(janSecondWindowLabel({ ...converged, reading }, rows, JAN_ROSTER.g5).label, reading).toBe("R_w not tested");
    }
    expect(janSecondWindowLabel({ ...converged, reading: "not converged" }, rows, JAN_ROSTER.g5).label).toBe("depends on R_w");
    // D of 21 on jsw-0p05 against jsl-0p05's 20 is exactly 5% of slope's value: depends on R_w; 20.9998 is not.
    const away = new Map(rows);
    away.set("jsw-0p05", janFake("jsw-0p05", { L: 40, R0: 40, D: 21 }));
    const label = janSecondWindowLabel(converged, away, JAN_ROSTER.g5);
    expect(label.label).toBe("depends on R_w");
    expect(label.comparisons.map((entry) => [entry.measure, entry.fractionOrMore])).toEqual([["L", false], ["R0", false], ["D", true]]);
    away.set("jsw-0p05", janFake("jsw-0p05", { L: 40, R0: 40, D: 20.9998 }));
    expect(janSecondWindowLabel(converged, away, JAN_ROSTER.g5).label).toBeNull();
  });
});

/** The three ladders of the isolation reading at their two finest grids: all-top, v4t and v4u, each as (fine, coarse). */
function janIsolationRows(
  allTop: readonly [{ L: number; R0: number; D: number }, { L: number; R0: number; D: number }],
  v4t: readonly [{ L: number; R0: number; D: number }, { L: number; R0: number; D: number }],
  v4u: readonly [{ L: number; R0: number; D: number }, { L: number; R0: number; D: number }],
): Map<string, JanReadable> {
  return new Map([...janFakeLadder("jat", ...allTop), ...janFakeLadder("v4t", ...v4t), ...janFakeLadder("v4u", ...v4u)]);
}

describe("the isolation reading, the triggers and F51-F58 on constructed records (January items 5 to 7)", () => {
  // V4's finest pairs, near item 6's: v4t D 18.68%, L - 4 um 11.37%, H0 - 4 um -14.15%; v4u 3.47%, 0.73%, -3.00%.
  const v4t = [{ L: 6.92e-6, R0: 3.03e-6, D: 2.27e-6 }, { L: 6.588e-6, R0: 3.0166e-6, D: 1.846e-6 }] as const;
  const v4u = [{ L: 5.7e-6, R0: 3e-6, D: 0.98e-6 }, { L: 5.6876e-6, R0: 3e-6, D: 0.946e-6 }] as const;

  it("reads all-top like v4t, like v4u, or mixed with each call, by the smaller absolute difference in points; an exact tie is neither", () => {
    // D 16.37% and L - 4 um 13.2% nearer v4t's; H0 - 4 um -8.0% nearer v4u's (5.0 against 6.15 points): mixed, as the probe's 0.2 to 0.1 um pairs would read.
    const mixed = janIsolationReading(janIsolationRows([{ L: 7.1e-6, R0: 3e-6, D: 2.7e-6 }, { L: 6.69e-6, R0: 3e-6, D: 2.258e-6 }], v4t, v4u), JAN_ROSTER);
    expect(mixed.read).toBe(true);
    expect(mixed.calls.map((entry) => [entry.measure, entry.call])).toEqual([["D", "v4t"], ["L-4um", "v4t"], ["H0-4um", "v4u"]]);
    expect(mixed.reading).toBe("mixed");
    expect(mixed.statement).toMatch(/^mixed \(D nearer v4t .*not a mechanism \(Rule 13\)$/);
    const h0 = mixed.calls[2]!.nearness!;
    expect(h0.toFirstPoints).toBeCloseTo(6.154, 2);
    expect(h0.toSecondPoints).toBeCloseTo(5.0, 2);
    expect(h0.midpoint).toBe(0.5 * (h0.first + h0.second));
    // H0 - 4 um at -12.0%: all three nearer v4t's.
    const likeT = janIsolationReading(janIsolationRows([{ L: 7.1e-6, R0: 3e-6, D: 2.7e-6 }, { L: 6.69e-6, R0: 3e-6, D: 2.242e-6 }], v4t, v4u), JAN_ROSTER);
    expect([likeT.reading, likeT.calls.map((entry) => entry.call)]).toEqual(["like v4t", ["v4t", "v4t", "v4t"]]);
    expect(likeT.statement).toMatch(/does not carry the non-convergence/);
    const likeU = janIsolationReading(janIsolationRows([{ L: 5.71e-6, R0: 3e-6, D: 0.99e-6 }, { L: 5.69e-6, R0: 3e-6, D: 0.95e-6 }], v4t, v4u), JAN_ROSTER);
    expect([likeU.reading, likeU.calls.map((entry) => entry.call)]).toEqual(["like v4u", ["v4u", "v4u", "v4u"]]);
    expect(likeU.statement).toMatch(/carries it|carries the non-convergence/);
    // A tie, exact in float64: D pairs 0.1875 against 0.25 and 0.125.
    expect(janNearness(0.1875, 0.25, 0.125)).toMatchObject({ call: "neither", toFirstPoints: 6.25, toSecondPoints: 6.25, midpoint: 0.1875 });
    const tie = janIsolationReading(
      janIsolationRows([{ L: 7.1e-6, R0: 3e-6, D: 1 }, { L: 6.69e-6, R0: 3e-6, D: 0.8125 }], [{ ...v4t[0], D: 1 }, { ...v4t[1], D: 0.75 }], [{ ...v4u[0], D: 1 }, { ...v4u[1], D: 0.875 }]),
      JAN_ROSTER,
    );
    expect(tie.calls[0]).toMatchObject({ measure: "D", candidate: 0.1875, first: 0.25, second: 0.125, call: "neither" });
    expect(tie.reading).toBe("mixed");
    // Not read when a row is not scored.
    const rows = janIsolationRows([{ L: 7.1e-6, R0: 3e-6, D: 2.7e-6 }, { L: 6.69e-6, R0: 3e-6, D: 2.242e-6 }], v4t, v4u);
    rows.set("v4u-0p05", { ...(rows.get("v4u-0p05") as JanReadable), status: "not-converged" });
    expect(janIsolationReading(rows, JAN_ROSTER).reading).toBe("not read");
  });

  it("fires the floor arm on L - 4 um under 5% with D and H0 - 4 um at 5% or more, and the second window on slope's converged reading; a fired trigger's rows are owed", () => {
    const rows = new Map([
      // all-top: L - 4 um 2.0 against 1.96 um (2%), D 1.0 against 0.9 um (10%), H0 - 4 um 1.0 against 1.06 um (-6%): fires.
      ...janFakeLadder("jat", { L: 6e-6, R0: 3e-6, D: 1e-6 }, { L: 5.96e-6, R0: 3e-6, D: 0.9e-6 }),
      ...janFakeLadder("jsl", { L: 6e-6, R0: 3e-6, D: 1e-6 }, { L: 5.5e-6, R0: 3e-6, D: 0.9e-6 }),
    ]);
    const floor = janFloorTrigger(rows, JAN_ROSTER, []);
    expect(floor.fired).toBe(true);
    // slope: L - 4 um 2.0 against 1.5 um (25%) is not under 5%, though D (10%) and H0 - 4 um (40%) are at 5% or more.
    expect(floor.candidates.map((candidate) => [candidate.ladder, candidate.meets, candidate.pairs.map((pair) => pair.holds)])).toEqual([
      ["all-top", true, [true, true, true]],
      ["slope", false, [false, true, true]],
    ]);
    expect(floor.owed).toEqual(["jaf-0p4", "jaf-0p2", "jaf-0p1", "jaf-0p05"]);
    // L - 4 um at 5% or more: not fired.
    rows.set("jat-0p1", janFake("jat-0p1", { L: 5.9e-6, R0: 3e-6, D: 0.9e-6 }));
    expect(janFloorTrigger(rows, JAN_ROSTER, []).fired).toBe(false);
    const slope = janG5Reading(JAN_SLOPE, new Map(janFakeLadder("jsl", { L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.5 })), JAN_ROSTER.g5, true);
    const window = janSecondWindowTrigger(slope, JAN_ROSTER, ["jsw-0p4"]);
    expect([window.fired, window.owed]).toEqual([true, ["jsw-0p2", "jsw-0p1", "jsw-0p05"]]);
    expect(janSecondWindowTrigger({ ...slope, reading: "not converged" }, JAN_ROSTER, []).fired).toBe(false);
  });

  it("marks F51 to F58 by their rules, with the count of clauses inside", () => {
    const readings = (share: number | null, widthM: number | null) => ({ fromS: 4, toS: 8, facetLawShare: share, rimTop: { fromS: 4, toS: 8, widthMeanM: widthM } }) as unknown as JanReadings;
    const rows = new Map([
      // all-top: D 2.70 against 2.258 um (16.4%), L - 4 um 13.2%, H0 - 4 um -8.0%.
      ...janFakeLadder("jat", { L: 7.1e-6, R0: 3e-6, D: 2.7e-6 }, { L: 6.69e-6, R0: 3e-6, D: 2.258e-6 }),
      // slope: D 2.4884 against 1.8837 um (24.3%), L - 4 um 2.9 against 2.32 um (20.0%), H0 - 4 um 0.4116 against 0.4363 um (-6.0%).
      ...janFakeLadder("jsl", { L: 6.9e-6, R0: 3e-6, D: 2.4884e-6 }, { L: 6.32e-6, R0: 3e-6, D: 1.8837e-6 }),
    ]);
    const scored = new Map<string, { status: "scored"; wallSeconds: number; readings: JanReadings | null }>();
    for (const id of [...JAN_CANDIDATE_IDS, ...JAN_CONTROL_IDS]) scored.set(id, { status: "scored", wallSeconds: 60, readings: null });
    scored.set("jat-0p05", { status: "scored", wallSeconds: 60, readings: readings(1, 0.2e-6) });
    scored.set("jsl-0p05", { status: "scored", wallSeconds: 60, readings: readings(0.05, 0.4e-6) });
    const quiet = { fired: false, ladder: "floor arm", detail: "", candidates: [], rowsPresent: [], owed: [] };
    const triggers = { floor: quiet, secondWindow: { ...quiet, ladder: "second window" } };
    const mark = (id: string, rowsNow = rows, scoredNow = scored, triggersNow = triggers) =>
      janMarkForecast(JAN_ROSTER.forecasts.find((forecast) => forecast.id === id)!, rowsNow, scoredNow, triggersNow, JAN_ROSTER);
    const outcome = (id: string, ...rest: Parameters<typeof mark> extends [string, ...infer R] ? R : never) => {
      const result = mark(id, ...rest);
      return [result.outcome, result.clauses, result.clausesInside];
    };
    expect(outcome("F51")).toEqual(["hit", 1, 1]);
    expect(outcome("F52")).toEqual(["hit", 3, 3]);
    expect(outcome("F53")).toEqual(["hit", 1, 1]);
    expect(outcome("F54")).toEqual(["hit", 3, 3]);
    expect(outcome("F55")).toEqual(["hit", 1, 1]);
    expect(outcome("F56")).toEqual(["hit", 2, 2]);
    expect(outcome("F57")).toEqual(["hit", 2, 2]);
    expect(outcome("F58")).toEqual(["hit", 21, 21]);
    // F51 at a D pair of 4.9%: a miss; F52 with H0 - 4 um at -0.5%: 2 of 3.
    const near = new Map(rows);
    near.set("jat-0p1", janFake("jat-0p1", { L: 6.69e-6, R0: 3e-6, D: 2.7e-6 * 0.951 }));
    expect(outcome("F51", near)).toEqual(["miss", 1, 0]);
    // H0 4.402 um at 0.1 um against 4.4 um: H0 - 4 um's pair -0.5%, outside -12% to -1%; D (15.3%) and L - 4 um stay inside.
    near.set("jat-0p1", janFake("jat-0p1", { L: 6.69e-6, R0: 3e-6, D: 2.288e-6 }));
    expect(mark("F52", near).clausesInside).toBe(2);
    expect(mark("F52", near).detail).toMatch(/H0-4um pair -0\.00[0-9]+ in \[-0\.12, -0\.01\]/);
    // F55 and F56 at their inclusive ends hit; just outside misses; no rim top misses.
    const edge = new Map(scored);
    edge.set("jsl-0p05", { status: "scored", wallSeconds: 60, readings: readings(0.15, 0.6e-6) });
    edge.set("jat-0p05", { status: "scored", wallSeconds: 60, readings: readings(1, 0.15e-6) });
    expect([outcome("F55", rows, edge), outcome("F56", rows, edge)]).toEqual([["hit", 1, 1], ["hit", 2, 2]]);
    edge.set("jsl-0p05", { status: "scored", wallSeconds: 60, readings: readings(0.15 * (1 + 2 ** -52), 0.6e-6 * (1 + 2 ** -52)) });
    edge.set("jat-0p05", { status: "scored", wallSeconds: 60, readings: readings(1, null) });
    expect([outcome("F55", rows, edge), outcome("F56", rows, edge)]).toEqual([["miss", 1, 0], ["miss", 2, 0]]);
    // F57 misses a clause per fired trigger; F58 misses a row of an hour, and one not counted.
    expect(outcome("F57", rows, scored, { ...triggers, floor: { ...quiet, fired: true } })).toEqual(["miss", 2, 1]);
    const slow = new Map(scored);
    slow.set("v4u-0p05", { status: "scored", wallSeconds: 3600, readings: null });
    expect(outcome("F58", rows, slow)).toEqual(["miss", 21, 20]);
    slow.set("jsl-0p05", { status: "not-converged" as never, wallSeconds: 60, readings: null });
    expect(outcome("F58", rows, slow)).toEqual(["miss", 21, 18]);
    expect(mark("F58").reading).toMatch(/stopped attempt is in no row record/);
  });
});

/** A constructed January table input: only what the table's refusals read (id, run block, source). */
function janFakeInput(id: string, run: { commit: string; clean: boolean }, source = `rows/x/${id}.row.json`): JanRowInput {
  return { source, rowSha256: "", row: { id, run } as unknown as JanRowRecord, field: null, events: null };
}

describe("January table refusals (item 10)", () => {
  const clean = { commit: "a".repeat(40), clean: true };
  const candidates = (): JanRowInput[] => JAN_CANDIDATE_IDS.map((id) => janFakeInput(id, clean));
  const controls = (): V4RowInput[] => JAN_CONTROL_IDS.map((id) => v4FakeInput(id, clean, `controls/x/${id}.row.json`));

  it("refuses a duplicate, an unregistered or a missing id, an unclean tree and another commit, naming each", () => {
    expect(janInputProblems(candidates(), controls(), JAN_ROSTER)).toEqual([]);
    expect(janInputProblems([...candidates(), janFakeInput("jat-0p1", clean, "rows/y/jat-0p1.row.json")], controls(), JAN_ROSTER)).toEqual([
      "jat-0p1 appears 2 times (rows/x/jat-0p1.row.json, rows/y/jat-0p1.row.json)",
    ]);
    expect(janInputProblems([...candidates(), janFakeInput("v4t-0p4", clean)], controls(), JAN_ROSTER)).toEqual(["v4t-0p4 is not a registered January row (rows/x/v4t-0p4.row.json)"]);
    expect(janInputProblems(candidates(), [...controls(), v4FakeInput("v4d-0p1", clean)], JAN_ROSTER)).toEqual(["v4d-0p1 is not one of the twelve control rows (rows/x/v4d-0p1.row.json)"]);
    expect(janInputProblems(candidates().filter((input) => !input.row.id.endsWith("0p05")), controls().slice(1), JAN_ROSTER)).toEqual([
      "2 registered candidate row(s) missing (jat-0p05, jsl-0p05)",
      "1 control row(s) missing (v4t-0p4)",
    ]);
    const unclean = candidates().map((input) => (input.row.id === "jsl-0p2" ? janFakeInput("jsl-0p2", { ...clean, clean: false }) : input));
    expect(janInputProblems(unclean, controls(), JAN_ROSTER)).toEqual(["row(s) whose run block names a tree that was not clean (jsl-0p2)"]);
    const other = controls().map((input) => (input.row.id === "v4k-0p1" ? v4FakeInput("v4k-0p1", { commit: "b".repeat(40), clean: true }) : input));
    expect(janInputProblems(candidates(), other, JAN_ROSTER)).toEqual([
      `rows ran at different commits (${"a".repeat(40)}: ${[...JAN_CANDIDATE_IDS, ...JAN_CONTROL_IDS.filter((id) => id !== "v4k-0p1")].join(", ")}; ${"b".repeat(40)}: v4k-0p1)`,
    ]);
    // A conditional row read below --in is not unregistered; its trigger decides (the pipeline below).
    expect(janInputProblems([...candidates(), janFakeInput("jsw-0p2", clean)], controls(), JAN_ROSTER)).toEqual([]);
  });

  it("refuses to assemble with every reason at once and without the regression comparison", () => {
    const own = { commit: "a".repeat(40), clean: true };
    expect(() => assembleJanTable(candidates().slice(1), controls(), null, new Map(), new Map(), own)).toThrow(
      /^refusing to assemble the January table: 1 registered candidate row\(s\) missing \(jat-0p4\); the regression comparison \(check 11\) is missing$/,
    );
  });
});

/** The producer path of `main.ts rows --set jan`, without the files: row record, field and events, through JSON and bytes. */
function produceJan(row: JanCase): JanRowInput {
  const solved = solveJanCase(row);
  const arrays = janFieldArrays(solved);
  const bytes = encode(arrays);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const field = { file: `${row.id}.field.f64`, bytes: bytes.length, sha256, layout: arrays.map((array) => ({ name: array.name, length: array.data.length })) };
  const eventsFile = janEventsFile(solved);
  const eventsBytes = Buffer.from(JSON.stringify(eventsFile), "utf8");
  const events = { file: `${row.id}.events.json`, bytes: eventsBytes.length, sha256: createHash("sha256").update(eventsBytes).digest("hex") };
  const commit = "c".repeat(40);
  const record = assembleJanRow(solved, eventsFile, field, events, {
    ...RUN(solved.growthSeconds),
    peakResidentKiB: 0,
    commit,
    clean: true,
    treeAtStart: { commit, clean: true },
    treeAtEnd: { commit, clean: true },
    growthSeconds: solved.growthSeconds,
  });
  const rowBytes = JSON.stringify(record);
  return {
    source: `synthetic/${row.id}.row.json`,
    rowSha256: createHash("sha256").update(rowBytes).digest("hex"),
    row: JSON.parse(rowBytes) as JanRowRecord,
    field: { sha256, bytes: bytes.length, arrays: new Map(arrays.map((array) => [array.name, array.data])) },
    events: { sha256: events.sha256, bytes: eventsBytes.length, record: JSON.parse(eventsBytes.toString("utf8")) as JanEventsFile },
  };
}

describe("item 7's probe agreement on the registered 0.4 um rows, through the producer and the table's scorer", () => {
  const scratch = new Map(janScratchFiles().map((file) => [file, JSON.parse(readFileSync(`${REPO_ROOT}${file}`, "utf8")) as unknown]));
  for (const id of ["jat-0p4", "jsl-0p4"]) {
    it(`${id}: every check passes, and L, R0, D, H0 and V at 4 s and 8 s, the solve count and the event times equal the probe's bit for bit`, () => {
      const registered = JAN_CASES.find((row) => row.id === id) as JanCase;
      const input = produceJan(registered);
      const row = scoreJanRow(registered, input, scratch);
      expect(row.status).toBe("scored");
      expect(row.checksPassed, JSON.stringify(row.checks.filter((check) => !check.passed))).toBe(true);
      expect(row.checks.map((check) => check.check)).toEqual([1, 2, 3, 5, 7, 8, 12, 13]);
      expect(row.probe!.values).toHaveLength(10);
      expect(row.probe!.allEqual).toBe(true);
      expect([row.probe!.diagnose, row.probe!.largestRelative, row.probe!.events.timesDiffer, row.probe!.events.stepsDiffer, row.probe!.events.completionsDiffer]).toEqual([false, 0, 0, 0, 0]);
      // Item 6's readings equal the probe's own (it used V4's weighting and the harness's measures).
      const record = scratch.get(registered.probe!.file) as { rimTop: { window4to8: Record<string, unknown> }; windows: { late: { means: Record<string, number> } }; switches: Record<string, unknown> };
      const readings = row.readings!;
      expect(readings.rimTop.widthMean).toBe(record.rimTop.window4to8["widthMean"]);
      expect(readings.rimTop.surfaceMean).toBe(record.rimTop.window4to8["surfaceMean"]);
      expect(readings.facing.mean.mean).toBe(record.windows.late.means["facing"]);
      expect(readings.facetLaw.mean.mean).toBe(record.windows.late.means["facetLawCells"]);
      expect(readings.steppedCells.mean.mean).toBe(record.windows.late.means["steppedCells"]);
      expect(readings.boundary.mean.mean).toBe(record.windows.late.means["boundary"]);
      expect(readings.lawSwitches.v4).toEqual(record.switches["v4"]);
      expect(readings.lawSwitches.own).toEqual(record.switches["own"]);
      expect(readings.lawSwitches.gCross).toEqual(record.switches["g"]);
      // A probe value moved by 2e-6 relative is diagnosed, with both values reported.
      const moved = JSON.parse(JSON.stringify(scratch.get(registered.probe!.file))) as { states: Array<{ shape: { L: number } }> };
      moved.states[1]!.shape.L *= 1 + 2e-6;
      const diagnosed = scoreJanRow(registered, input, new Map(scratch).set(registered.probe!.file, moved)).probe!;
      expect([diagnosed.allEqual, diagnosed.diagnose]).toEqual([false, true]);
      const value = diagnosed.values.find((entry) => entry.timeS === 8 && entry.measure === "L")!;
      expect([value.equal, value.probe, value.solver]).toEqual([false, moved.states[1]!.shape.L, row.states[1]!.shape.halfLengthM]);
      expect(value.relative).toBeGreaterThan(1e-6);
    });
  }
});

// The January pipeline over a cheap synthetic roster: the candidate ladders, both conditional
// ladders and the twelve controls at 0.4 um grown to 3 s with a readout at 1.5 s, under ids of their
// own, through the producers, the files' JSON and bytes, and the table.
function syntheticJanRoster(): JanRoster {
  const make = (family: JanCase["family"], k: number): JanCase => {
    const registered = [...JAN_ROSTER.cases, ...JAN_ROSTER.conditional].find((row) => row.family === family && row.cellTag === "0p4") as JanCase;
    return { ...registered, id: `syn-${family}-${k}`, endTimeS: 3, readoutTimesS: [1.5], probe: null, heldOut: false, description: `synthetic ${family} ${k}` };
  };
  const control = (family: "v4t" | "v4u" | "v4k", k: number): V4Case => {
    const registered = V4_CASES.find((row) => row.id === `${family}-0p4`) as V4Case;
    return { ...registered, id: `syn-${family}-${k}`, endTimeS: 3, readoutTimesS: [1.5], fixedShapeSplits: [], probeKnownTimesS: [], heldOut: false, probe: [], scratchRuns: [], description: `synthetic ${family} ${k}` };
  };
  const ks = [1, 2, 3, 4];
  const ladder = (name: string, family: string, role: "candidate" | "conditional" | "control") => ({ name, family, role, ids: ks.map((k) => `syn-${family}-${k}`) });
  return {
    cases: [...ks.map((k) => make("jat", k)), ...ks.map((k) => make("jsl", k))],
    conditional: [...ks.map((k) => make("jaf", k)), ...ks.map((k) => make("jsw", k))],
    controls: [...ks.map((k) => control("v4t", k)), ...ks.map((k) => control("v4u", k)), ...ks.map((k) => control("v4k", k))],
    ladders: {
      candidates: [ladder("all-top", "jat", "candidate"), ladder("slope", "jsl", "candidate")],
      conditional: [ladder("floor arm", "jaf", "conditional"), ladder("second window", "jsw", "conditional")],
      controls: [ladder("top-terrace (v4t)", "v4t", "control"), ladder("uniform-facet (v4u)", "v4u", "control"), ladder("constant (v4k)", "v4k", "control")],
    },
    g5: { ...JAN_ROSTER.g5, endTimeS: 3, readoutTimeS: 1.5, secondWindow: { ...JAN_ROSTER.g5.secondWindow, against: "syn-jsl-4" } },
    isolation: JAN_ROSTER.isolation,
    triggers: JAN_ROSTER.triggers,
    controlClause: { ...JAN_ROSTER.controlClause, fine: "syn-v4k-4", coarse: "syn-v4k-3" },
    forecasts: [
      { id: "S51", statement: "all-top's D pair 5% or more", rule: { kind: "pair-at-least", fine: "syn-jat-4", coarse: "syn-jat-3", measure: "D", fraction: 0.05 } },
      { id: "S57", statement: "neither conditional arm triggered", rule: { kind: "untriggered" } },
      { id: "S58", statement: "every row under an hour", rule: { kind: "wall-time", perRowSeconds: 3600, totalSeconds: 12600 } },
    ],
  };
}

describe("January table over a synthetic roster (items 5 to 10)", () => {
  const roster = syntheticJanRoster();
  const candidates = roster.cases.map((row) => produceJan(row));
  const secondWindowRows = roster.conditional.filter((row) => row.family === "jsw").map((row) => produceJan(row));
  const controls = roster.controls.map((row) => produceV4(row));
  const digest = (id: string) => ({ sha256: createHash("sha256").update(id).digest("hex"), bytes: 64 });
  const equal = (ids: readonly string[]): RegressionInput => ({ committed: new Map(ids.map((id) => [id, digest(id)])), rerun: new Map(ids.map((id) => [id, { recorded: digest(id), file: digest(id) }])) });
  const committed = new Map(controls.map((input) => [input.row.id, { field: { sha256: input.field!.sha256, bytes: input.field!.bytes }, events: { sha256: input.events!.sha256, bytes: input.events!.bytes } }]));
  const regression = { v1v3: equal(AXI_CASES.map((row) => row.id)), v1b: equal(V1B_CASES.map((row) => row.id)), v4Committed: committed };
  const own = { commit: "d".repeat(40), clean: true };

  it("assembles with every row scored and every check passing, reads G5, the triggers and the isolation reading, and owes a fired trigger's rows", () => {
    const table = assembleJanTable(candidates, controls, regression, new Map(), new Map(), own, roster);
    expect(table.label).toBe(JAN_LABEL);
    expect(table.registeredRows).toBe(20);
    expect(table.consumed.map((entry) => [entry.id, entry.role, entry.rowSha256])).toEqual([
      ...candidates.map((input) => [input.row.id, "candidate", input.rowSha256]),
      ...controls.map((input) => [input.row.id, "control", input.rowSha256]),
    ]);
    for (const row of [...table.rows, ...table.controls]) {
      expect(row.status, row.id).toBe("scored");
      expect(row.checksPassed, `${row.id}: ${JSON.stringify(row.checks.filter((check) => !check.passed))}`).toBe(true);
      expect(row.states.map((state) => [state.name, state.timeS]), row.id).toEqual([["readout", 1.5], ["final", 3]]);
    }
    expect(table.rows.map((row) => row.checks.map((check) => check.check).join(","))).toEqual(Array(8).fill("1,2,3,5,7,8,12,13"));
    // Each ladder is one grid: every pair zero. D at 3 s is positive and slope has facet-law cells from 1.5 to 3 s: both read converged.
    for (const pair of table.pairs) expect(pair.pair, `${pair.ladder} ${pair.measure}`).toBe(0);
    expect(table.g5.candidates.map((reading) => [reading.ladder, reading.reading])).toEqual([["all-top", "converged"], ["slope", "converged"]]);
    expect(table.g5.controls.map((reading) => reading.reading)).toEqual(["converged", "converged", "converged"]);
    expect(table.g5.controlClause.passes).toBe(true);
    // slope converged: the second window fires and its rows are owed; the floor arm is dropped by name.
    expect([table.triggers.floor.fired, table.triggers.secondWindow.fired]).toEqual([false, true]);
    expect(table.triggers.secondWindow.owed).toEqual(["syn-jsw-1", "syn-jsw-2", "syn-jsw-3", "syn-jsw-4"]);
    expect(table.g5.conditional.map((reading) => [reading.ladder, reading.reading])).toEqual([["floor arm", "dropped by name"], ["second window", "owed"]]);
    expect(table.g5.candidates[1]!.labels).toContain("R_w not tested");
    // Every pair zero on all three ladders: exact ties, called neither, so mixed.
    expect([table.isolation.reading, table.isolation.calls.map((entry) => entry.call)]).toEqual(["mixed", ["neither", "neither", "neither"]]);
    expect(table.forecasts.map((mark) => [mark.id, mark.outcome, mark.clausesInside])).toEqual([["S51", "miss", 0], ["S57", "miss", 1], ["S58", "hit", 21]]);
    expect([table.regression.v1v3.equal, table.regression.v1b.equal, table.regression.v4Fields.equal, table.regression.v4Events.equal]).toEqual([46, 20, 12, 12]);
    // Item 6's readings, recomputed from the files: slope's facet-law share and g bins, and its convex-edge cuts by location.
    const slope = table.rows.find((row) => row.id === "syn-jsl-4")!;
    expect(slope.readings!.facetLawShare).toBeGreaterThan(0);
    expect(slope.readings!.precondition!.solvesWithFacetLawCell).toBeGreaterThan(0);
    expect(slope.readings!.convexCut!.map((entry) => entry.location)).toEqual(["rim top", "axis run", "other basal", "prism-out", "prism-in"]);
    expect(table.g5.candidates[1]!.facetLaw!.share).toBe(slope.readings!.facetLawShare);
    // Check 5's order argument: all-top's largest alphaHK(s*) F under one; slope's c(s*) at most one.
    const allTop = table.rows.find((row) => row.id === "syn-jat-1")!;
    expect(allTop.startCheck!.orderArgument.atMostOne).toBe(true);
    expect(allTop.startCheck!.relativeDifference!).toBeLessThan(1e-9);
    expect(slope.startCheck!.orderArgument.quantity).toBe("c(s*)");
  });

  it("reads a triggered second window's rows and labels slope by them; refuses a conditional row whose trigger did not fire, and the floor arm", () => {
    const table = assembleJanTable([...candidates, ...secondWindowRows], controls, regression, new Map(), new Map(), own, roster);
    expect(table.rows.map((row) => row.id)).toEqual([...roster.cases.map((row) => row.id), "syn-jsw-1", "syn-jsw-2", "syn-jsw-3", "syn-jsw-4"]);
    for (const row of table.rows) expect(row.checksPassed, row.id).toBe(true);
    const window = table.g5.conditional[1]!;
    expect(window.reading).toBe("converged");
    expect(table.triggers.secondWindow.owed).toEqual([]);
    // slope's label follows its second window's finest row against slope's finest at the end time.
    const label = janSecondWindowLabel(window, new Map([...table.rows.map((row) => [row.id, { ...row, failing: [], exercised: null, facetLawSolves: null, facetLaw: null } as JanReadable] as const)]), roster.g5).label;
    expect(table.g5.candidates[1]!.labels.filter((entry) => entry.includes("R_w"))).toEqual(label === null ? [] : [label]);
    // The floor arm is not built, and its trigger did not fire.
    expect(() => assembleJanTable([...candidates, janFakeInput("syn-jaf-1", { commit: "c".repeat(40), clean: true })], controls, regression, new Map(), new Map(), own, roster)).toThrow(
      /syn-jaf-1 ran, but the floor arm's trigger did not fire .*syn-jaf-1: the floor arm is not built/,
    );
    // check 11: a control's events file that is not the committed one refuses the table.
    const moved = new Map(committed);
    moved.set("syn-v4u-2", { ...committed.get("syn-v4u-2")!, events: digest("x") });
    expect(() => assembleJanTable(candidates, controls, { ...regression, v4Committed: moved }, new Map(), new Map(), own, roster)).toThrow(
      /check 11 does not hold \(46 of 46 V1-V3, 20 of 20 V1b, 12 and 11 of 12 V4 control field and events files reproduce their committed digests\): syn-v4u-2: re-run field/,
    );
  });

  it("fails check 12 on an edited t or g, an edited all-top run or a published law, and refuses a row whose files do not follow from each other", () => {
    const slope = candidates.find((input) => input.row.id === "syn-jsl-1")!;
    const allTop = candidates.find((input) => input.row.id === "syn-jat-1")!;
    const score = (input: JanRowInput) => scoreJanRow(roster.cases.find((row) => row.id === input.row.id)!, input, new Map());
    expect(score(slope).checksPassed).toBe(true);
    // One cell's g moved by one ulp at one solve: check 12 fails, the other checks hold.
    const events = slope.events!.record.events;
    const k = events.findIndex((event) => (event.slope?.g.length ?? 0) > 0 && event.index > 0);
    const edited = events.map((event, q) => (q === k ? { ...event, slope: { ...event.slope!, g: event.slope!.g.map((g, c) => (c === 0 ? g * (1 + 2 ** -52) + 2 ** -1074 : g)) } } : event));
    const gEdited = score({ ...slope, events: { ...slope.events!, record: { ...slope.events!.record, events: edited } } });
    const check12 = gEdited.checks.find((check) => check.check === 12)!;
    expect([gEdited.status, check12.passed, check12.value]).toEqual(["scored", false, 1]);
    expect(check12.detail).toMatch(new RegExp(`slope t and g at \\d+ solves .*: 1 disagree \\(first solve ${k}, cell`));
    // An all-top run's end edited at one solve: check 12 fails.
    const runs = allTop.events!.record.events.map((event, q) => (q === 2 ? { ...event, topRuns: event.topRuns.map((run, c) => (c === 0 ? [run[0]!, run[1]!, run[2]!, run[3]!, run[4]!, run[5] === TERRACE_END_STEP ? TERRACE_END_EDGE : TERRACE_END_STEP] : run)) } : event));
    const runsEdited = score({ ...allTop, events: { ...allTop.events!, record: { ...allTop.events!.record, events: runs } } });
    expect(runsEdited.checks.find((check) => check.check === 12)!.detail).toMatch(/all-top runs at \d+ solves .*: 1 disagree \(first solve 2:/);
    // A published law edited at one facing cell: check 12 fails on that state.
    const law = Float64Array.from(slope.field!.arrays.get("final.law")!);
    law[law.findIndex((value) => value === TERRACE_LAW_BASAL)] = TERRACE_LAW_ONE;
    const lawEdited = score({ ...slope, field: { ...slope.field!, arrays: new Map(slope.field!.arrays).set("final.law", law) } });
    expect(lawEdited.checks.find((check) => check.check === 12)!.detail).toMatch(/final: \d+ boundary cells, 0 class and 1 law disagreements/);
    // A recorded measure that does not follow from the published state, and an events file that is not the row's.
    const states = slope.row.states.map((state, q) => (q === 1 ? { ...state, shape: { ...state.shape, axisHeightM: state.shape.axisHeightM * (1 + 2 ** -52) } } : state));
    expect(score({ ...slope, row: { ...slope.row, states } }).refusal).toMatch(/final: the recorded measures do not follow from the published state/);
    expect(score({ ...slope, events: { ...slope.events!, sha256: "0".repeat(64) } }).refusal).toBe("its events file is not the one its row records");
    expect(() => score({ ...slope, field: { ...slope.field!, sha256: "0".repeat(64) } })).toThrow(/field file is not the one its row records/);
  });
});

// ---------------------------------------------------------------------------------------------
// The WP4 follow-up protocol on corner cells (registered 2026-12-05), items 1 and 5 to 10, read through
// the harness: the roster pinned here from the protocol's text; the harness's copy of item 2 against the
// solver's on hand-built shapes, with corner-basal taken explicitly by harnessSteppedOperator, January's
// trajectory and the shared scorer (a test per site, the challenge's should-fix 1); G6's reading and the
// isolation reading on constructed records (pairs of exactly 5% and 4.999%, D <= 0, no corner cell, each
// isolation outcome and an exact tie); the table's refusals; item 7's probe agreement on fcb-0p4 through
// the producer and the scorer; and the pipeline over a cheap synthetic roster. No 0.05 um row runs here.
// Numerics and development evidence only.

/** The follow-up's ids, transcribed here independently of cases.ts. */
const CORNER_IDS = JAN_TAGS.map((tag) => `fcb-${tag}`);
const CORNER_PROBE_DIR = "evidence/phase10-axisymmetric-corner/probe/corner-basal";
const CORNER_ARM = { kind: "corner-basal", set: "M1" } as const;

describe("the follow-up's roster (follow-up items 1, 5 and 7)", () => {
  it("registers the four fcb rows on January's case, January's eight and V4's twelve reruns, item 6's rules and item 7's probe records", () => {
    expect(CORNER_CASES.map((row) => row.id)).toEqual(CORNER_IDS);
    expect(CORNER_ROSTER.reruns.map((row) => row.id)).toEqual(JAN_CANDIDATE_IDS);
    expect(CORNER_ROSTER.controls.map((row) => row.id)).toEqual(JAN_CONTROL_IDS);
    for (const row of CORNER_CASES) {
      // January item 5's case, unchanged: the jat row of the same grid differs only in id, family, arm and description.
      const jan = JAN_CASES.find((entry) => entry.id === `jat-${row.cellTag}`) as JanCase;
      expect([row.cellSizeM, row.grid, row.body, row.outer, row.endTimeS, row.readoutTimesS, row.coreRM, row.coreZM], row.id).toEqual([
        jan.cellSizeM,
        jan.grid,
        jan.body,
        jan.outer,
        jan.endTimeS,
        jan.readoutTimesS,
        jan.coreRM,
        jan.coreZM,
      ]);
      expect([row.set, row.family, row.role, row.arm, row.checks, row.coreMarginM], row.id).toEqual(["corner", "fcb", "candidate", CORNER_ARM, [1, 2, 3, 5, 7, 8, 12, 13], 2e-6]);
    }
    expect(Object.fromEntries(CORNER_CASES.map((row) => [row.id, row.probe?.file ?? null]))).toEqual({
      "fcb-0p4": `${CORNER_PROBE_DIR}/jat-0p4.row.json`,
      "fcb-0p2": `${CORNER_PROBE_DIR}/jat-0p2.row.json`,
      "fcb-0p1": `${CORNER_PROBE_DIR}/jat-0p1.row.json`,
      "fcb-0p05": null,
    });
    expect(CORNER_CASES.filter((row) => row.heldOut).map((row) => row.id)).toEqual(["fcb-0p05"]);
    // Item 6: January item 6's test and labels, unchanged; the ladders coarse to fine; the isolation against jat and v4u.
    expect(CORNER_ROSTER.g6).toEqual(JAN_ROSTER.g5);
    expect([CORNER_ROSTER.ladders.candidate, ...CORNER_ROSTER.ladders.reruns, ...CORNER_ROSTER.ladders.controls].map((ladder) => [ladder.name, ladder.role, ladder.ids.join(",")])).toEqual([
      ["corner-basal", "candidate", CORNER_IDS.join(",")],
      ["all-top", "rerun", "jat-0p4,jat-0p2,jat-0p1,jat-0p05"],
      ["slope", "rerun", "jsl-0p4,jsl-0p2,jsl-0p1,jsl-0p05"],
      ["top-terrace (v4t)", "control", "v4t-0p4,v4t-0p2,v4t-0p1,v4t-0p05"],
      ["uniform-facet (v4u)", "control", "v4u-0p4,v4u-0p2,v4u-0p1,v4u-0p05"],
      ["constant (v4k)", "control", "v4k-0p4,v4k-0p2,v4k-0p1,v4k-0p05"],
    ]);
    expect(CORNER_ROSTER.isolation).toEqual({ candidate: "corner-basal", like: ["all-top", "uniform-facet (v4u)"], names: ["all-top", "uniform-facet"], measures: ["D", "L-4um", "H0-4um"] });
    expect(CORNER_ROSTER.controlClause).toEqual(JAN_ROSTER.controlClause);
  });

  it("selects rows --only by prefixes in the list's order, fcb rows only; January's and V4's ids refused by name", () => {
    expect(cornerSelection(undefined).map((row) => row.id)).toEqual(CORNER_IDS);
    // Item 10's seventh process: fcb-0p1 first.
    expect(cornerSelection("fcb-0p1,fcb-0p4,fcb-0p2").map((row) => row.id)).toEqual(["fcb-0p1", "fcb-0p4", "fcb-0p2"]);
    expect(cornerSelection("fcb-0p05").map((row) => row.id)).toEqual(["fcb-0p05"]);
    expect(cornerSelection("f,fcb-0p4").map((row) => row.id)).toEqual(CORNER_IDS);
    expect(() => cornerSelection("jat-0p4")).toThrow(/"jat-0p4" names January's row\(s\) jat-0p4, which rerun under rows --set jan/);
    expect(() => cornerSelection("fcb-0p4,jsl")).toThrow(/names January's row\(s\) jsl-0p4, jsl-0p2, jsl-0p1, jsl-0p05/);
    expect(() => cornerSelection("v4u-0p05")).toThrow(/names V4's control row\(s\) v4u-0p05, which rerun under rows --set v4/);
    expect(() => cornerSelection("x")).toThrow(/no registered corner-basal row starts with "x"/);
    expect(() => cornerSelection("fcb-0p4,")).toThrow(/non-empty prefixes/);
  });

  it("reads item 7's committed probe records: the probe's corner-basal record of each grid under the jat id and the all-top arm, with the field digests item 7 lists", () => {
    const files = cornerScratchFiles();
    expect(files).toEqual(["jat-0p1", "jat-0p2", "jat-0p4"].map((name) => `${CORNER_PROBE_DIR}/${name}.row.json`));
    const expected: Record<string, readonly [string, number]> = { "jat-0p4": ["8b7216c9", 1736560], "jat-0p2": ["a1ded494", 3207920], "jat-0p1": ["e0b9ba0f", 6686464] };
    for (const file of files) {
      const record = JSON.parse(readFileSync(`${REPO_ROOT}${file}`, "utf8")) as { id: string; arm: unknown; field: { sha256: string; bytes: number }; states: ReadonlyArray<{ timeS: number }> };
      const [prefix, bytes] = expected[record.id] as readonly [string, number];
      expect([record.arm, record.field.sha256.slice(0, 8), record.field.bytes, record.states.map((state) => state.timeS)], file).toEqual([{ kind: "all-top", set: "M1" }, prefix, bytes, [4, 8]]);
    }
  });
});

/** The follow-up's two hand-built shapes on V4's 0.4 um grid: the staircase with two kink cells, and the one-cell slot two cells deep. */
function cornerShapes(): { readonly grid: ReturnType<typeof makeAxiGrid>; readonly harness: ReturnType<typeof harnessGrid>; readonly shapes: ReadonlyArray<{ readonly name: string; readonly occupancy: Uint8Array; readonly corners: readonly number[] }> } {
  const row = cornerCase("fcb-0p4");
  const grid = makeAxiGrid({ cellSizeM: row.cellSizeM, ...row.grid });
  const harness = harnessGrid({ cellSizeM: row.cellSizeM, ...row.grid });
  const filled = fillByCentre(grid, (rCells, zCells) => rCells < row.body.radiusCells && zCells < row.body.halfThicknessCells);
  const at = (i: number, j: number): number => i + grid.nr * j;
  const shape = (cells: ReadonlyArray<readonly [number, number]>): Uint8Array => {
    const occupancy = Uint8Array.from(filled);
    for (const [i, j] of cells) occupancy[at(i, j)] = 1;
    return occupancy;
  };
  return {
    grid,
    harness,
    shapes: [
      { name: "the staircase", occupancy: shape([[0, 10], [1, 10], [2, 10], [0, 11]]), corners: [at(3, 10), at(1, 11)] },
      { name: "the one-cell slot", occupancy: shape([[0, 10], [1, 10], [3, 10], [4, 10], [0, 11], [1, 11], [3, 11], [4, 11]]), corners: [at(2, 10), at(2, 11)] },
    ],
  };
}

describe("the follow-up's copy of item 2 (checks 2, 3, 7 and 12), corner-basal taken explicitly", () => {
  it("classifies corner-basal as the solver does: all-top's classes, runs and top flags, the basal law on kink and concave cells, on every hand-built shape", () => {
    const { grid, shapes } = cornerShapes();
    const all = [...SHAPES.map((shape) => ({ name: shape.name, ...occupancyOf(shape) })), ...shapes.map((shape) => ({ name: shape.name, nr: grid.nr, nz: grid.nz, filled: shape.occupancy }))];
    let corners = 0;
    for (const { name, nr, nz, filled } of all) {
      const mine = harnessCornerBasalClassification(nr, nz, filled);
      const theirs = cornerBasalClassification({ nr, nz }, filled);
      const allTop = harnessAllTopClassification(nr, nz, filled);
      expect(Array.from(mine.cellClass), name).toEqual(Array.from(theirs.cellClass));
      expect(Array.from(mine.law), name).toEqual(Array.from(theirs.law));
      expect(Array.from(mine.topTerrace), name).toEqual(Array.from(theirs.topTerrace));
      expect(mine.runs.map((run) => [run.kind, run.line, run.first, run.last, run.firstEnd, run.lastEnd, run.top]), name).toEqual(
        theirs.runs.map((run) => [run.kind, run.line, run.first, run.last, run.firstEnd, run.lastEnd, run.top]),
      );
      // all-top's copy is untouched: its laws are one on the corner cells, and its classes, runs and top flags are corner-basal's.
      expect(Array.from(allTop.topTerrace), name).toEqual(Array.from(mine.topTerrace));
      for (let p = 0; p < nr * nz; p++) {
        const kind = mine.cellClass[p] as number;
        if (kind !== TERRACE_KINK && kind !== TERRACE_CONCAVE) {
          expect(mine.law[p], `${name} cell ${p}`).toBe(allTop.law[p]);
          continue;
        }
        corners++;
        expect([mine.law[p], allTop.law[p]], `${name} cell ${p}`).toEqual([TERRACE_LAW_BASAL, TERRACE_LAW_ONE]);
      }
    }
    expect(corners).toBeGreaterThan(4);
  });

  it("harnessSteppedOperator: corner-basal's copy rebuilds the solver's operator bit for bit (F from the class, the basal law on corner cells); all-top's copy differs there and fails check 3; another kind is refused by name", () => {
    const { grid, harness, shapes } = cornerShapes();
    const physics = axiPhysics({ tempC: V4_T, pressurePa: V4_P, sigmaInfinity: V4_SIGMA });
    const outer = { side: "monopole", top: "monopole" } as const;
    const zero = new Float64Array(grid.nr * grid.nz);
    for (const { name, occupancy, corners } of shapes) {
      const problem = steppedProblem(grid, occupancy, zero, physics, outer, V4_SIGMA, CORNER_ARM, V4_T);
      const result = solveStepped(problem, new Float64Array(grid.nr * grid.nz));
      expect(result.converged, name).toBe(true);
      const copy = harnessSteppedOperator(harness, occupancy, harnessPhysics(V4_T, V4_P), outer, V4_SIGMA, { tempC: V4_T, u: result.u }, { kind: "corner-basal" });
      for (const array of ["diag", "offW", "offE", "offS", "offN", "crystalG", "outerG", "rhs", "areaFactor"] as const) {
        expect(Array.from(copy[array]), `${name} ${array}`).toEqual(Array.from(result.operator[array]));
      }
      expect(Array.from(copy.surface).filter((_, p) => copy.crystalFaces[p] !== 0), name).toEqual(Array.from(result.surface).filter((_, p) => copy.crystalFaces[p] !== 0));
      expect(check3FacetConvergence([{ reported: { start: name, converged: true, uptakeHalf: result.uptake }, u: result.u, copy }]).passed, name).toBe(true);
      // F from the class: the window F on the corner cells, where all-top's copy has law one and corner-basal's the basal law.
      const allTopCopy = harnessSteppedOperator(harness, occupancy, harnessPhysics(V4_T, V4_P), outer, V4_SIGMA, { tempC: V4_T, u: result.u }, { kind: "all-top" });
      for (const p of corners) {
        expect(copy.areaFactor[p], `${name} cell ${p}`).toBe(copy.windowAreaFactor[p]);
        expect([copy.classification.law[p], allTopCopy.classification.law[p]], `${name} cell ${p}`).toEqual([HARNESS_TERRACE_CODES.laws.basal, HARNESS_TERRACE_CODES.laws.one]);
        expect(copy.coefficient[p]!, `${name} cell ${p}`).toBeLessThan(1);
        expect(allTopCopy.coefficient[p], `${name} cell ${p}`).toBe(1);
      }
      // Scored with all-top's copy, corner-basal's converged field fails the outer test (the probe's score.log saw the same).
      const wrong = check3FacetConvergence([{ reported: { start: name, converged: true, uptakeHalf: result.uptake }, u: result.u, copy: allTopCopy }]);
      expect(wrong.passed, name).toBe(false);
      expect(wrong.value!, name).toBeGreaterThan(1e-6);
      // Check 7 reads F from the class: the solver's F passes; F = 1 on a corner cell whose window F is not one fails, as does F off one on a facing cell.
      expect(check7CornerBasalAreaFactor(copy, result.operator.areaFactor).passed, name).toBe(true);
      const corner = corners.find((p) => (copy.windowAreaFactor[p] as number) !== 1) as number;
      const unit = Float64Array.from(result.operator.areaFactor);
      unit[corner] = 1;
      const unitCheck = check7CornerBasalAreaFactor(copy, unit);
      expect([unitCheck.passed, unitCheck.detail], name).toEqual([false, expect.stringMatching(new RegExp(`F 1 is not the window F .* on the copy's (kink|concave) cell ${corner}`))]);
      const facing = Array.from(copy.crystalFaces).findIndex((faces, p) => faces !== 0 && harnessFacingClass(copy.classification.cellClass[p] as number) && (copy.windowAreaFactor[p] as number) !== 1);
      expect(facing, name).toBeGreaterThanOrEqual(0);
      const off = Float64Array.from(result.operator.areaFactor);
      off[facing] = copy.windowAreaFactor[facing] as number;
      expect(check7CornerBasalAreaFactor(copy, off).detail, name).toMatch(new RegExp(`is not 1 on the copy's facing cell ${facing}`));
    }
    // Another kind never falls through to a copy: it is refused by name, here and in the V1-V3 copy.
    const { occupancy } = shapes[0]!;
    expect(() => harnessSteppedOperator(harness, occupancy, harnessPhysics(V4_T, V4_P), outer, V4_SIGMA, { tempC: V4_T, u: zero }, { kind: "top-terrace" } as never)).toThrow(/there is no copy of the top-terrace arm/);
    expect(() => harnessOperator(harness, occupancy, harnessPhysics(V4_T, V4_P), CORNER_ARM, outer, V4_SIGMA)).toThrow(/the corner-basal arm's copy is harnessSteppedOperator/);
  });
});

/** The producer path of `main.ts rows --set corner`, without the files: row record, field and events, through JSON and bytes. */
function produceCorner(row: CornerCase): CornerRowInput {
  const solved = solveCornerCase(row);
  const arrays = cornerFieldArrays(solved);
  const bytes = encode(arrays);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const field = { file: `${row.id}.field.f64`, bytes: bytes.length, sha256, layout: arrays.map((array) => ({ name: array.name, length: array.data.length })) };
  const eventsFile = cornerEventsFile(solved);
  const eventsBytes = Buffer.from(JSON.stringify(eventsFile), "utf8");
  const events = { file: `${row.id}.events.json`, bytes: eventsBytes.length, sha256: createHash("sha256").update(eventsBytes).digest("hex") };
  const commit = "c".repeat(40);
  const record = assembleCornerRow(solved, eventsFile, field, events, {
    ...RUN(solved.growthSeconds),
    peakResidentKiB: 0,
    commit,
    clean: true,
    treeAtStart: { commit, clean: true },
    treeAtEnd: { commit, clean: true },
    growthSeconds: solved.growthSeconds,
  });
  const rowBytes = JSON.stringify(record);
  return {
    source: `synthetic/${row.id}.row.json`,
    rowSha256: createHash("sha256").update(rowBytes).digest("hex"),
    row: JSON.parse(rowBytes) as CornerRowRecord,
    field: { sha256, bytes: bytes.length, arrays: new Map(arrays.map((array) => [array.name, array.data])) },
    events: { sha256: events.sha256, bytes: eventsBytes.length, record: JSON.parse(eventsBytes.toString("utf8")) as CornerEventsFile },
  };
}

describe("fcb-0p4 through January's trajectory and the shared scorer, corner-basal taken explicitly (follow-up items 1, 6 and 7)", () => {
  const scratch = new Map(cornerScratchFiles().map((file) => [file, JSON.parse(readFileSync(`${REPO_ROOT}${file}`, "utf8")) as unknown]));
  const registered = cornerCase("fcb-0p4");
  const input = produceCorner(registered);
  const events = input.events!.record.events;
  const grid = harnessGrid(janGridSpec(registered));

  it("January's trajectory: corner-basal's runs are all-top's, its own law the basal law on kink cells; another kind is refused by name", () => {
    expect(input.events!.record).toMatchObject({ schema: "phase10-axisymmetric-corner-events-v1", id: "fcb-0p4", arm: CORNER_ARM });
    const corner = janTrajectory(grid, registered.arm, input.row.startFilledCells, events, []);
    expect([corner.problem, corner.runs.compared, corner.runs.disagreeing, corner.measures.disagreeing]).toEqual([null, events.length, 0, 0]);
    // The kink cells per solve (no concave cell on this grid, item 2): at least one at every solve from 4 to 8 s.
    const window = corner.samples.filter((sample) => sample.timeS >= 4 && sample.timeS <= 8);
    expect(window.every((sample) => sample.kink > 0)).toBe(true);
    expect(corner.samples.every((sample) => sample.concave === 0)).toBe(true);
    // The same events read as all-top: the same runs, but its own law is one on the kink cells, so its own-law switches differ.
    const asAllTop = janTrajectory(grid, { kind: "all-top", set: "M1" }, input.row.startFilledCells, events, []);
    expect(asAllTop.runs.disagreeing).toBe(0);
    expect(asAllTop.lawSwitches.v4).toEqual(corner.lawSwitches.v4);
    expect(asAllTop.lawSwitches.own).not.toEqual(corner.lawSwitches.own);
    expect(() => janTrajectory(grid, { kind: "top-terrace", set: "M1" }, input.row.startFilledCells, events, [])).toThrow(
      /the top-terrace arm is neither a January arm nor the follow-up's corner-basal/,
    );
  });

  it("the shared scorer: every check passes with corner-basal's own check 7, 12 and order argument, and item 7's values, counts and field digest equal the probe's bit for bit", () => {
    const row = scoreCornerRow(registered, input, scratch);
    expect([row.status, row.refusal]).toEqual(["scored", null]);
    expect(row.checksPassed, JSON.stringify(row.checks.filter((check) => !check.passed))).toBe(true);
    expect(row.checks.map((check) => check.check)).toEqual([1, 2, 3, 5, 7, 8, 12, 13]);
    // Each switch took corner-basal: check 7 read F from the class, check 12 compared all-top's runs, check 5's order argument is all-top's.
    expect(row.checks.find((check) => check.check === 7)!.detail).toMatch(/facing cells \(F = 1\), \d+ kink and 0 concave cells \(the window F, read from the class; 0 with a window F of one\)/);
    expect(row.checks.find((check) => check.check === 12)!.detail).toMatch(new RegExp(`all-top runs at ${events.length} solves .*: 0 disagree`));
    expect(row.startCheck!.orderArgument.quantity).toBe("alphaHK(s*) F (window F)");
    expect(row.startCheck!.relativeDifference!).toBeLessThan(1e-9);
    // Item 7: L, R0, D, H0 and V at 4 s and 8 s; solves, completions, Newton steps, inner iterations, restarts; the largest outer measure and balance; the field.
    const probe = row.probe!;
    expect([probe.values.length, probe.counts.length, probe.largest.length]).toEqual([10, 6, 2]);
    expect([probe.allEqual, probe.diagnose, probe.largestRelative, probe.field.equal, probe.field.solver!.sha256.slice(0, 8)]).toEqual([true, false, 0, true, "8b7216c9"]);
    expect(probe.counts.map((count) => [count.name, count.solver])).toEqual([
      ["solves", 43],
      ["completions", 42],
      ["Newton steps", 172],
      ["largest Newton steps in a solve", 5],
      ["inner iterations", 9584],
      ["restarts", 0],
    ]);
    // Item 6's readings: kink cells at every solve from 4 to 8 s, none concave; the corner cells' closure at both states below one.
    const readings = row.readings!;
    expect(readings.precondition.solvesWithNone).toBe(0);
    expect(readings.precondition.solvesWithCornerCell).toBe(readings.precondition.solvesInWindow);
    expect(readings.precondition.solvesWithKinkCell).toBe(readings.precondition.solvesInWindow);
    expect([readings.solvesWithConcaveCell, readings.concave.largest]).toEqual([0, 0]);
    expect(readings.kink.mean.mean!).toBeCloseTo(4.364, 3);
    expect(row.cornerClosure.map((state) => [state.state, state.kink, state.concave])).toEqual([["readout", 3, 0], ["final", 4, 0]]);
    for (const state of row.cornerClosure) expect(state.coefficient!.largest).toBeLessThan(1);
    // A probe value moved by 2e-6 relative, and a probe field digest changed, are diagnosed with both values reported.
    const moved = JSON.parse(JSON.stringify(scratch.get(registered.probe!.file))) as { states: Array<{ shape: { halfLengthM: number } }>; field: { sha256: string } };
    moved.states[1]!.shape.halfLengthM *= 1 + 2e-6;
    const diagnosed = scoreCornerRow(registered, input, new Map(scratch).set(registered.probe!.file, moved)).probe!;
    expect([diagnosed.allEqual, diagnosed.diagnose]).toEqual([false, true]);
    const value = diagnosed.values.find((entry) => entry.timeS === 8 && entry.measure === "L")!;
    expect([value.equal, value.probe, value.solver]).toEqual([false, moved.states[1]!.shape.halfLengthM, row.states[1]!.shape.halfLengthM]);
    const digest = JSON.parse(JSON.stringify(scratch.get(registered.probe!.file))) as { field: { sha256: string } };
    digest.field.sha256 = "0".repeat(64);
    const byDigest = scoreCornerRow(registered, input, new Map(scratch).set(registered.probe!.file, digest)).probe!;
    expect([byDigest.allEqual, byDigest.diagnose, byDigest.field.equal, byDigest.largestRelative]).toEqual([false, true, false, 0]);
  });

  it("January's scorer refuses a case naming corner-basal by name, never reading it as all-top", () => {
    const allTop = JAN_CASES.find((row) => row.id === "jat-0p4") as JanCase;
    const jan = { ...allTop, arm: CORNER_ARM };
    // January's producer refuses the arm (janSolverArm, below), so the scorer reads jat-0p4's own record relabelled with the corner-basal arm.
    const produced = produceJan(allTop);
    const relabelled: JanRowInput = { ...produced, row: { ...produced.row, case: jan, arm: CORNER_ARM }, events: { ...produced.events!, record: { ...produced.events!.record, arm: CORNER_ARM } } };
    expect(() => scoreJanRow(jan, relabelled, new Map())).toThrow(/^jat-0p4: a January row grows the all-top or slope arm, not the corner-basal arm/);
  });

  it("janSolverArm refuses a corner-basal arm by name, after the floor arm's refusal, so January's producer never grows it; January's all-top and slope rows keep their arms", () => {
    for (const row of [...JAN_CASES, ...JAN_ROSTER.conditional.filter((entry) => entry.built)]) expect(janSolverArm(row), row.id).toBe(row.arm);
    const jan = { ...(JAN_CASES.find((row) => row.id === "jat-0p4") as JanCase), arm: CORNER_ARM };
    expect(() => janSolverArm(jan)).toThrow(/^jat-0p4: a January row grows the all-top or slope arm, not the corner-basal arm/);
    expect(() => solveJanCase(jan)).toThrow(/^jat-0p4: a January row grows the all-top or slope arm, not the corner-basal arm/);
    // The floor arm's refusal keeps its message and comes first.
    expect(() => janSolverArm({ ...jan, built: false })).toThrow(/^jat-0p4: the floor arm \(all-top-floor\) is built only on its trigger \(January item 5\); it is not built$/);
    expect(() => janSolverArm(JAN_ROSTER.conditional.find((row) => row.id === "jaf-0p1")!)).toThrow(/^jaf-0p1: the floor arm \(all-top-floor\) is built only on its trigger/);
  });
});

describe("G6's reading of corner-basal on constructed records (follow-up item 6)", () => {
  const ladder = CORNER_ROSTER.ladders.candidate;
  const exercised = (overrides: Record<string, { solvesInWindow: number; solvesWithCornerCell: number } | null> = {}): Map<string, CornerExercise | null> =>
    new Map(CORNER_IDS.map((id) => [id, id in overrides ? (overrides[id] ?? null) : { solvesInWindow: 20, solvesWithCornerCell: 20 }]));
  const read = (fine: { L: number; R0: number; D: number }, coarse: { L: number; R0: number; D: number }, extras = {}, exercise = exercised()) =>
    cornerG6Reading(ladder, new Map(janFakeLadder("fcb", fine, coarse, extras)), exercise, CORNER_ROSTER.g6);

  it("reads a pair of exactly 5% as not converged and one of 4.999% as converged, on L, R0 and D alike", () => {
    expect(0.05 * 20).toBe(1);
    const exactly = read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19 });
    expect(exactly.reading).toBe("not converged");
    expect(exactly.clauses.find((clause) => clause.measure === "D")).toMatchObject({ difference: 1, bound: 1, under: false });
    const inside = read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.0002 });
    expect(inside.clauses.find((clause) => clause.measure === "D")!.pair).toBeCloseTo(0.04999, 12);
    expect([inside.reading, inside.labels]).toEqual(["converged", []]);
    expect(read({ L: 40, R0: 40, D: 20 }, { L: 38, R0: 40, D: 20 }).reading).toBe("not converged");
    expect(read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 38, D: 20 }).reading).toBe("not converged");
    expect(read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 21 }).reading).toBe("not converged");
    expect(inside.gridError.map((entry) => entry.measure)).toEqual(["L", "R0", "D", "L-4um", "R0-2um", "H0-4um"]);
    expect(inside.gridError.find((entry) => entry.measure === "D")!.lastIncrement).toBe(20 - 19.0002);
  });

  it("reads D <= 0 on a finest row, and no kink or concave cell at a solve from 4 to 8 s, as not read (not exercised)", () => {
    for (const depth of [0, -1e-9]) {
      const flat = read({ L: 40, R0: 40, D: depth }, { L: 40, R0: 40, D: 19.5 });
      expect([flat.reading, flat.precondition.holds, flat.notReadBecause], String(depth)).toEqual(["not read", false, ["not exercised: D at 8 s is not positive on fcb-0p05"]]);
    }
    const noCorner = read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.5 }, {}, exercised({ "fcb-0p1": { solvesInWindow: 400, solvesWithCornerCell: 0 } }));
    expect([noCorner.reading, noCorner.notReadBecause]).toEqual(["not read", ["not exercised: no kink or concave cell of fcb-0p1 at a solve from 4 to 8 s"]]);
    expect(noCorner.precondition.rows.map((entry) => [entry.id, entry.positive, entry.exercised, entry.solvesWithCornerCell])).toEqual([
      ["fcb-0p1", true, false, 0],
      ["fcb-0p05", true, true, 20],
    ]);
    const both = read({ L: 40, R0: 40, D: 0 }, { L: 40, R0: 40, D: 19.5 }, {}, exercised({ "fcb-0p05": { solvesInWindow: 400, solvesWithCornerCell: 0 } }));
    expect(both.notReadBecause).toEqual(["not exercised: D at 8 s is not positive on fcb-0p05; no kink or concave cell of fcb-0p05 at a solve from 4 to 8 s"]);
    // A finest row not scored leaves the precondition unread.
    const unscored = read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.5 }, {}, exercised({ "fcb-0p05": null }));
    expect(unscored.notReadBecause).toEqual(["the precondition is not read on fcb-0p05"]);
  });

  it("labels a pass at 8 s only and a pass whose growth pairs are 5% or more, and reads a failed check, a failure or a refusal as not read; slope's labels do not apply", () => {
    const late = read({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.5 }, { fine: { early: { L: 40, R0: 40, D: 20 } }, coarse: { early: { L: 40, R0: 40, D: 18 } } });
    expect([late.reading, late.labels]).toEqual(["converged", ["at 8 s only"]]);
    const growth = read({ L: 6e-6, R0: 3e-6, D: 1e-6 }, { L: 5.8e-6, R0: 3e-6, D: 0.98e-6 });
    expect([growth.reading, growth.labels]).toEqual(["converged", ["passes V4's test, growth not converged"]]);
    const rows = new Map(janFakeLadder("fcb", { L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.5 }));
    rows.set("fcb-0p2", { ...(rows.get("fcb-0p2") as JanReadable), checksPassed: false, failing: [7] });
    rows.set("fcb-0p4", { ...(rows.get("fcb-0p4") as JanReadable), status: "not-converged", failure: "newton-step-limit" });
    rows.set("fcb-0p1", { ...(rows.get("fcb-0p1") as JanReadable), status: "refused", refusal: "its events file is not the one its row records" });
    rows.delete("fcb-0p05");
    const unread = cornerG6Reading(ladder, rows, exercised({ "fcb-0p1": null, "fcb-0p05": null }), CORNER_ROSTER.g6);
    expect(unread.reading).toBe("not read");
    expect(unread.notReadBecause).toEqual([
      "fcb-0p4 has a named failure (newton-step-limit)",
      "fcb-0p2 fails check(s) 7",
      "fcb-0p1 is refused (its events file is not the one its row records)",
      "fcb-0p05 is missing",
      "the precondition is not read on fcb-0p1 and fcb-0p05",
    ]);
  });
});

describe("the isolation reading on constructed records (follow-up item 6)", () => {
  // all-top's finest pairs near January's (D 16.37%, L - 4 um 13.23%, H0 - 4 um -8.0%) and uniform-facet's (3.47%, 0.73%, -3.00%).
  type Pair = readonly [{ L: number; R0: number; D: number }, { L: number; R0: number; D: number }];
  const allTop: Pair = [{ L: 7.1e-6, R0: 3e-6, D: 2.7e-6 }, { L: 6.69e-6, R0: 3e-6, D: 2.258e-6 }];
  const v4u: Pair = [{ L: 5.7e-6, R0: 3e-6, D: 0.98e-6 }, { L: 5.6876e-6, R0: 3e-6, D: 0.946e-6 }];
  const rows = (candidate: Pair, first: Pair = allTop, second: Pair = v4u): Map<string, JanReadable> =>
    new Map([...janFakeLadder("fcb", ...candidate), ...janFakeLadder("jat", ...first), ...janFakeLadder("v4u", ...second)]);
  const g6 = (reading: CornerG6Reading["reading"]): CornerG6Reading => ({ ...cornerG6Reading(CORNER_ROSTER.ladders.candidate, new Map(), new Map(), CORNER_ROSTER.g6), reading, notReadBecause: reading === "not read" ? ["fcb-0p05 is missing"] : [] });

  it("reads like all-top, like uniform-facet or mixed with each call, by the smaller absolute difference in points; an exact tie is neither; G6's reading beside it", () => {
    const likeAllTop = cornerIsolationReading(rows(allTop), CORNER_ROSTER, g6("not converged"));
    expect([likeAllTop.reading, likeAllTop.calls.map((entry) => entry.call), likeAllTop.converged]).toEqual(["like all-top", ["all-top", "all-top", "all-top"], "not converged"]);
    expect(likeAllTop.statement).toMatch(/^like all-top \(D nearer all-top .*does not move them, and uniform-facet's other two differences from all-top .* stay untested\. .*corner-basal reads "not converged"/);
    const likeUniform = cornerIsolationReading(rows(v4u), CORNER_ROSTER, g6("not converged"));
    expect([likeUniform.reading, likeUniform.calls.map((entry) => entry.call)]).toEqual(["like uniform-facet", ["uniform-facet", "uniform-facet", "uniform-facet"]]);
    // "like uniform-facet" beside "not converged" says that the pairs moved, not that corner-basal converges.
    expect(likeUniform.statement).toMatch(/moves the three pairs to uniform-facet's side, the effect of one matched code change.*corner-basal reads "not converged", so the pairs moved, not that corner-basal converges/);
    expect(cornerIsolationReading(rows(v4u), CORNER_ROSTER, g6("converged")).statement).not.toMatch(/so the pairs moved/);
    // D near all-top's, L - 4 um and H0 - 4 um near uniform-facet's: mixed, with each call.
    const mixed = cornerIsolationReading(rows([{ L: 5.71e-6, R0: 3e-6, D: 2.7e-6 }, { L: 5.69e-6, R0: 3e-6, D: 2.258e-6 }]), CORNER_ROSTER, g6("not converged"));
    expect([mixed.reading, mixed.calls.map((entry) => entry.call)]).toEqual(["mixed", ["all-top", "uniform-facet", "uniform-facet"]]);
    expect(mixed.statement).toMatch(/^mixed \(D nearer all-top \(/);
    // A tie, exact in float64: D pairs 0.1875 against 0.25 and 0.125, called neither.
    const tie = cornerIsolationReading(
      rows([{ L: 7.1e-6, R0: 3e-6, D: 1 }, { L: 6.69e-6, R0: 3e-6, D: 0.8125 }], [{ ...allTop[0], D: 1 }, { ...allTop[1], D: 0.75 }], [{ ...v4u[0], D: 1 }, { ...v4u[1], D: 0.875 }]),
      CORNER_ROSTER,
      g6("not converged"),
    );
    expect(tie.calls[0]).toMatchObject({ measure: "D", candidate: 0.1875, first: 0.25, second: 0.125, call: "neither" });
    expect(tie.calls[0]!.nearness).toMatchObject({ toFirstPoints: 6.25, toSecondPoints: 6.25, midpoint: 0.1875 });
    expect(tie.reading).toBe("mixed");
  });

  it("is made only when corner-basal is read, and not read when a pair is missing", () => {
    const unread = cornerIsolationReading(rows(allTop), CORNER_ROSTER, g6("not read"));
    expect([unread.read, unread.reading]).toEqual([false, "not read"]);
    expect(unread.notReadBecause[0]).toMatch(/corner-basal is not read \(fcb-0p05 is missing\), and the isolation reading is made only when it is read/);
    const missing = rows(allTop);
    missing.set("v4u-0p05", { ...(missing.get("v4u-0p05") as JanReadable), status: "not-converged" });
    expect(cornerIsolationReading(missing, CORNER_ROSTER, g6("not converged")).reading).toBe("not read");
  });
});

describe("F59 to F63 on constructed records (follow-up item 7)", () => {
  type Status = "scored" | "not-converged" | "failed" | "refused";
  type Scored = { status: Status; wallSeconds: number; readings: CornerReadings | null };
  // corner-basal's finest pairs at 8 s: D 2.5 against 2.0 um (20%), L - 4 um 3.0 against 2.55 um (15%), H0 - 4 um 0.5 against 0.55 um (-10%).
  const rows = (fine = { L: 7e-6, R0: 3e-6, D: 2.5e-6 }, coarse = { L: 6.55e-6, R0: 3e-6, D: 2e-6 }): Map<string, JanReadable> => new Map(janFakeLadder("fcb", fine, coarse));
  // fcb-0p05's corner-cell readings over 4 to 8 s: no concave cell, a kink cell at each of 400 solves, 20 kink cells a solve.
  const readings = (change: { concave?: number; kinkSolves?: number; inWindow?: number; kinkMean?: number | null; fromS?: number } = {}): CornerReadings => {
    const inWindow = change.inWindow ?? 400;
    return {
      fromS: change.fromS ?? 4,
      toS: 8,
      solvesWithConcaveCell: change.concave ?? 0,
      precondition: { solvesInWindow: inWindow, solvesWithCornerCell: inWindow, solvesWithNone: 0, solvesWithKinkCell: change.kinkSolves ?? inWindow },
      kink: { mean: { fromS: 4, toS: 8, coveredS: 4, mean: change.kinkMean === undefined ? 20 : change.kinkMean }, atReadout: 12, atEnd: 28, largest: 40 },
    } as unknown as CornerReadings;
  };
  const ALL_IDS = [...CORNER_IDS, ...JAN_CANDIDATE_IDS, ...JAN_CONTROL_IDS];
  const scoredWith = (changes: Record<string, Partial<Scored>> = {}): Map<string, Scored> => {
    const scored = new Map<string, Scored>(ALL_IDS.map((id) => [id, { status: "scored", wallSeconds: 60, readings: id === "fcb-0p05" ? readings() : null }]));
    for (const [id, change] of Object.entries(changes)) scored.set(id, { ...(scored.get(id) as Scored), ...change });
    return scored;
  };
  type Isolation = Pick<CornerIsolationReading, "read" | "reading" | "notReadBecause">;
  const isolationRead = (reading: "like all-top" | "like uniform-facet" | "mixed"): Isolation => ({ read: true, reading, notReadBecause: [] });
  const mark = (id: string, rowsNow = rows(), scoredNow = scoredWith(), isolation: Isolation = isolationRead("like all-top")) =>
    cornerMarkForecast(CORNER_ROSTER.forecasts.find((forecast) => forecast.id === id)!, rowsNow, scoredNow, isolation, CORNER_ROSTER);
  const outcome = (...args: Parameters<typeof mark>) => {
    const result = mark(...args);
    return [result.outcome, result.clauses, result.clausesInside];
  };

  it("transcribes F59 to F63 from item 7's table", () => {
    const rules = Object.fromEntries(CORNER_ROSTER.forecasts.map((forecast) => [forecast.id, forecast.rule]));
    expect(Object.keys(rules)).toEqual(["F59", "F60", "F61", "F62", "F63"]);
    expect(rules["F59"]).toEqual({ kind: "pair-at-least", fine: "fcb-0p05", coarse: "fcb-0p1", measure: "D", fraction: 0.05 });
    expect(rules["F60"]).toEqual({
      kind: "pair-ranges",
      fine: "fcb-0p05",
      coarse: "fcb-0p1",
      ranges: [
        { measure: "D", low: 0.1, high: 0.3 },
        { measure: "L-4um", low: 0.08, high: 0.24 },
        { measure: "H0-4um", low: -0.12, high: -0.03 },
      ],
    });
    expect(rules["F61"]).toEqual({ kind: "isolation", reading: "like all-top" });
    expect(rules["F62"]).toEqual({ kind: "kink-cells", row: "fcb-0p05", fromS: 4, toS: 8, low: 15, high: 40 });
    expect(rules["F63"]).toEqual({ kind: "wall-time", perRowSeconds: 3600, totalSeconds: 14400 });
  });

  it("marks F59 a hit at a D pair of exactly 5% and a miss at 4.999%, and F60 a hit at a range's edge and a miss just outside it", () => {
    // In units of 1: D 20 against 19 is a pair of exactly 5%, 19.0002 one of 4.999%.
    expect(outcome("F59", rows({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19 }))).toEqual(["hit", 1, 1]);
    expect(mark("F59", rows({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19 })).detail).toBe("1 of 1 clause(s) inside: D pair 0.05");
    expect(outcome("F59", rows({ L: 40, R0: 40, D: 20 }, { L: 40, R0: 40, D: 19.0002 }))).toEqual(["miss", 1, 0]);
    expect(outcome("F60")).toEqual(["hit", 3, 3]);
    // D 20 against 14 is a pair of exactly 30%, the upper edge (inclusive); L - 4 um (10%) and H0 - 4 um (-10%) stay inside.
    expect(v4Pair(20, 14)).toBe(0.3);
    expect(outcome("F60", rows({ L: 40, R0: 40, D: 20 }, { L: 36, R0: 40, D: 14 }))).toEqual(["hit", 3, 3]);
    // The next double below 14 puts D's pair just above 30%: that clause alone misses.
    const outside = mark("F60", rows({ L: 40, R0: 40, D: 20 }, { L: 36, R0: 40, D: 14 - 2 ** -49 }));
    expect([outside.outcome, outside.clauses, outside.clausesInside]).toEqual(["miss", 3, 2]);
    expect(outside.detail).toMatch(/^2 of 3 clause\(s\) inside: D pair 0\.3000000000000001 in \[0\.1, 0\.3\]; L-4um pair 0\.1000000\d+ in \[0\.08, 0\.24\]; H0-4um pair -0\.1000000\d+ in \[-0\.12, -0\.03\]$/);
  });

  it("marks F61 a hit on \"like all-top\", a miss on any other reading, and not scored when the isolation is not read", () => {
    expect(outcome("F61", rows(), scoredWith(), isolationRead("like all-top"))).toEqual(["hit", 1, 1]);
    expect(outcome("F61", rows(), scoredWith(), isolationRead("mixed"))).toEqual(["miss", 1, 0]);
    expect(outcome("F61", rows(), scoredWith(), isolationRead("like uniform-facet"))).toEqual(["miss", 1, 0]);
    const unread = mark("F61", rows(), scoredWith(), { read: false, reading: "not read", notReadBecause: ["corner-basal is not read (fcb-0p05 is missing)"] });
    expect([unread.outcome, unread.clauses, unread.clausesInside]).toEqual(["not-scored", 1, 0]);
    expect(unread.detail).toBe("0 of 1 clause(s) inside: the isolation reading is not read (corner-basal is not read (fcb-0p05 is missing)): not scored");
    expect(unread.reading).toMatch(/F61 closes as not scored when the isolation is not read/);
  });

  it("marks F62 on fcb-0p05 by its three clauses, each failing alone: a concave cell, a solve from 4 to 8 s without a kink cell, the kink mean outside 15 to 40", () => {
    expect(outcome("F62")).toEqual(["hit", 3, 3]);
    expect(mark("F62").detail).toBe(
      "3 of 3 clause(s) inside: fcb-0p05's solves with a concave cell 0 (none at any solve); solves with a kink cell 400 of 400 starting from 4 to 8 s (every one); " +
        "kink cells a solve, time-weighted over 4 to 8 s, 20 in [15, 40]",
    );
    // The band's edges are inclusive.
    for (const kinkMean of [15, 40]) expect(outcome("F62", rows(), scoredWith({ "fcb-0p05": { readings: readings({ kinkMean }) } })), String(kinkMean)).toEqual(["hit", 3, 3]);
    // Each clause failing alone: a concave cell at one solve; one solve from 4 to 8 s without a kink cell; the next doubles outside the band, and no mean.
    const concave = mark("F62", rows(), scoredWith({ "fcb-0p05": { readings: readings({ concave: 1 }) } }));
    expect([concave.outcome, concave.clausesInside, concave.detail]).toEqual(["miss", 2, expect.stringMatching(/: fcb-0p05's solves with a concave cell 1 \(none at any solve\); /)]);
    const gap = mark("F62", rows(), scoredWith({ "fcb-0p05": { readings: readings({ kinkSolves: 399 }) } }));
    expect([gap.outcome, gap.clausesInside, gap.detail]).toEqual(["miss", 2, expect.stringMatching(/; solves with a kink cell 399 of 400 starting from 4 to 8 s \(every one\); /)]);
    for (const kinkMean of [15 - 2 ** -49, 40 + 2 ** -47, null]) {
      expect(outcome("F62", rows(), scoredWith({ "fcb-0p05": { readings: readings({ kinkMean }) } })), String(kinkMean)).toEqual(["miss", 3, 2]);
    }
    // No solve in the window misses the second clause; a window other than the rule's misses both window clauses.
    expect(outcome("F62", rows(), scoredWith({ "fcb-0p05": { readings: readings({ inWindow: 0 }) } }))).toEqual(["miss", 3, 2]);
    expect(outcome("F62", rows(), scoredWith({ "fcb-0p05": { readings: readings({ fromS: 1.5 }) } }))).toEqual(["miss", 3, 1]);
  });

  it("marks F63 over the twenty-four registered rows: each under an hour (strict), the sum under 4 core-hours (strict)", () => {
    expect(outcome("F63")).toEqual(["hit", 25, 25]);
    expect(mark("F63").detail).toMatch(/^25 of 25 clause\(s\) inside: fcb-0p4 60\.0 s; fcb-0p2 60\.0 s; .*; jsl-0p05 60\.0 s; v4t-0p4 60\.0 s; .*; v4k-0p05 60\.0 s; sum 1440\.0 s \(0\.400 core-hours\) under 14400 s: true$/);
    // A row at exactly an hour misses its clause.
    expect(outcome("F63", rows(), scoredWith({ "v4t-0p05": { wallSeconds: 3600 } }))).toEqual(["miss", 25, 24]);
    // Every row at 600 s, each under an hour: the sum is exactly 14,400 s, not under it.
    const sum = mark("F63", rows(), scoredWith(Object.fromEntries(ALL_IDS.map((id) => [id, { wallSeconds: 600 }]))));
    expect([sum.outcome, sum.clauses, sum.clausesInside]).toEqual(["miss", 25, 24]);
    expect(sum.detail).toMatch(/; sum 14400\.0 s \(4\.000 core-hours\) under 14400 s: false$/);
    expect(mark("F63").reading).toMatch(/F63 sums the twenty-four rows' wall times from their run blocks \(a stopped attempt is in no row record; the results page adds any\), and a load-check stop is a miss of its first clause$/);
  });

  it("misses every clause on a row that is not counted (a growth solve not converged, a refusal), and the sum's", () => {
    const uncounted = rows();
    uncounted.set("fcb-0p05", { ...(uncounted.get("fcb-0p05") as JanReadable), status: "not-converged", failure: "newton-step-limit" });
    expect([outcome("F59", uncounted), outcome("F60", uncounted)]).toEqual([["miss", 1, 0], ["miss", 3, 0]]);
    expect(mark("F59", uncounted).detail).toBe("0 of 1 clause(s) inside: D pair not counted");
    expect(mark("F60", uncounted).detail).toBe("0 of 3 clause(s) inside: D pair not counted in [0.1, 0.3]; L-4um pair not counted in [0.08, 0.24]; H0-4um pair not counted in [-0.12, -0.03]");
    for (const status of ["not-converged", "failed", "refused"] as const) {
      expect(outcome("F62", rows(), scoredWith({ "fcb-0p05": { status } })), status).toEqual(["miss", 3, 0]);
      // Its F63 clause and the sum's miss; the other twenty-three hold.
      expect(outcome("F63", rows(), scoredWith({ "fcb-0p05": { status } })), status).toEqual(["miss", 25, 23]);
    }
    expect(mark("F62", rows(), scoredWith({ "fcb-0p05": { status: "refused" } })).detail).toMatch(/: fcb-0p05's solves with a concave cell not counted .*kink cell not counted .*, not counted in \[15, 40\]$/);
  });
});

/** A constructed corner-basal table input: only what the table's refusals read (id, run block, source). */
function cornerFakeInput(id: string, run: { commit: string; clean: boolean }, source = `rows/x/${id}.row.json`): CornerRowInput {
  return { source, rowSha256: "", row: { id, run } as unknown as CornerRowRecord, field: null, events: null };
}

describe("the follow-up's table refusals (follow-up item 10)", () => {
  const clean = { commit: "a".repeat(40), clean: true };
  const candidates = (): CornerRowInput[] => CORNER_IDS.map((id) => cornerFakeInput(id, clean));
  const reruns = (): JanRowInput[] => JAN_CANDIDATE_IDS.map((id) => janFakeInput(id, clean, `jan/x/${id}.row.json`));
  const controls = (): V4RowInput[] => JAN_CONTROL_IDS.map((id) => v4FakeInput(id, clean, `controls/x/${id}.row.json`));

  it("refuses a duplicate, an unregistered or a missing id in each set, an unclean tree and another commit, naming each", () => {
    expect(cornerInputProblems(candidates(), reruns(), controls(), CORNER_ROSTER)).toEqual([]);
    expect(cornerInputProblems([...candidates(), cornerFakeInput("fcb-0p1", clean, "rows/y/fcb-0p1.row.json")], reruns(), controls(), CORNER_ROSTER)).toEqual([
      "fcb-0p1 appears 2 times (rows/x/fcb-0p1.row.json, rows/y/fcb-0p1.row.json)",
    ]);
    // January's and V4's ids read below --in are unregistered there.
    expect(cornerInputProblems([...candidates(), cornerFakeInput("jat-0p4", clean)], reruns(), controls(), CORNER_ROSTER)).toEqual(["jat-0p4 is not a registered corner-basal row (rows/x/jat-0p4.row.json)"]);
    expect(cornerInputProblems(candidates(), [...reruns(), janFakeInput("jaf-0p1", clean)], controls(), CORNER_ROSTER)).toEqual(["jaf-0p1 is not one of January's eight candidate rows (rows/x/jaf-0p1.row.json)"]);
    expect(cornerInputProblems(candidates(), reruns(), [...controls(), v4FakeInput("v4d-0p1", clean)], CORNER_ROSTER)).toEqual(["v4d-0p1 is not one of V4's twelve control rows (rows/x/v4d-0p1.row.json)"]);
    expect(cornerInputProblems(candidates().slice(0, 3), reruns().slice(1), controls().slice(0, 11), CORNER_ROSTER)).toEqual([
      "1 registered candidate row(s) missing (fcb-0p05)",
      "1 registered January rerun row(s) missing (jat-0p4)",
      "1 registered V4 control rerun row(s) missing (v4k-0p05)",
    ]);
    const unclean = reruns().map((input) => (input.row.id === "jsl-0p2" ? janFakeInput("jsl-0p2", { ...clean, clean: false }) : input));
    expect(cornerInputProblems(candidates(), unclean, controls(), CORNER_ROSTER)).toEqual(["row(s) whose run block names a tree that was not clean (jsl-0p2)"]);
    const other = candidates().map((input) => (input.row.id === "fcb-0p05" ? cornerFakeInput("fcb-0p05", { commit: "b".repeat(40), clean: true }) : input));
    expect(cornerInputProblems(other, reruns(), controls(), CORNER_ROSTER)).toEqual([
      `rows ran at different commits (${"a".repeat(40)}: ${[...CORNER_IDS.slice(0, 3), ...JAN_CANDIDATE_IDS, ...JAN_CONTROL_IDS].join(", ")}; ${"b".repeat(40)}: fcb-0p05)`,
    ]);
  });

  it("refuses to assemble with every reason at once and without the regression comparison", () => {
    const own = { commit: "a".repeat(40), clean: true };
    expect(() => assembleCornerTable(candidates().slice(1), reruns(), controls(), null, new Map(), new Map(), new Map(), own)).toThrow(
      /^refusing to assemble the corner-cell table: 1 registered candidate row\(s\) missing \(fcb-0p4\); the regression comparison \(check 11\) is missing$/,
    );
  });
});

// The follow-up's pipeline over a cheap synthetic roster: four corner-basal rows, January's two ladders
// and V4's three at 0.4 um grown to 3 s with a readout at 1.5 s, under ids of their own, through the
// producers, the files' JSON and bytes, and the table.
function syntheticCornerRoster(): CornerRoster {
  const ks = [1, 2, 3, 4];
  const candidate = (k: number): CornerCase => ({ ...cornerCase("fcb-0p4"), id: `syn-fcb-${k}`, endTimeS: 3, readoutTimesS: [1.5], probe: null, heldOut: false, description: `synthetic fcb ${k}` });
  const rerun = (family: "jat" | "jsl", k: number): JanCase => {
    const registered = JAN_CASES.find((row) => row.family === family && row.cellTag === "0p4") as JanCase;
    return { ...registered, id: `syn-${family}-${k}`, endTimeS: 3, readoutTimesS: [1.5], probe: null, heldOut: false, description: `synthetic ${family} ${k}` };
  };
  const control = (family: "v4t" | "v4u" | "v4k", k: number): V4Case => {
    const registered = V4_CASES.find((row) => row.id === `${family}-0p4`) as V4Case;
    return { ...registered, id: `syn-${family}-${k}`, endTimeS: 3, readoutTimesS: [1.5], fixedShapeSplits: [], probeKnownTimesS: [], heldOut: false, probe: [], scratchRuns: [], description: `synthetic ${family} ${k}` };
  };
  const ladder = (name: string, family: string, role: "candidate" | "rerun" | "control") => ({ name, family, role, ids: ks.map((k) => `syn-${family}-${k}`) });
  return {
    cases: ks.map((k) => candidate(k)),
    reruns: [...ks.map((k) => rerun("jat", k)), ...ks.map((k) => rerun("jsl", k))],
    controls: [...ks.map((k) => control("v4t", k)), ...ks.map((k) => control("v4u", k)), ...ks.map((k) => control("v4k", k))],
    ladders: {
      candidate: ladder("corner-basal", "fcb", "candidate"),
      reruns: [ladder("all-top", "jat", "rerun"), ladder("slope", "jsl", "rerun")],
      controls: [ladder("top-terrace (v4t)", "v4t", "control"), ladder("uniform-facet (v4u)", "v4u", "control"), ladder("constant (v4k)", "v4k", "control")],
    },
    g6: { ...JAN_ROSTER.g5, endTimeS: 3, readoutTimeS: 1.5, secondWindow: { ...JAN_ROSTER.g5.secondWindow, against: "syn-jsl-4" } },
    isolation: CORNER_ROSTER.isolation,
    controlClause: { ...JAN_ROSTER.controlClause, fine: "syn-v4k-4", coarse: "syn-v4k-3" },
    // Item 7's forecasts on the synthetic ids: the pairs between the two finest rows, F62 on the finest over its readout to its end time.
    forecasts: CORNER_ROSTER.forecasts.map((forecast) => {
      const rule = forecast.rule;
      if (rule.kind === "pair-at-least" || rule.kind === "pair-ranges") return { ...forecast, rule: { ...rule, fine: "syn-fcb-4", coarse: "syn-fcb-3" } };
      if (rule.kind === "kink-cells") return { ...forecast, rule: { ...rule, row: "syn-fcb-4", fromS: 1.5, toS: 3 } };
      return forecast;
    }),
  };
}

describe("the follow-up's table over a synthetic roster (follow-up items 5 to 10)", () => {
  const roster = syntheticCornerRoster();
  const candidates = roster.cases.map((row) => produceCorner(row));
  const reruns = roster.reruns.map((row) => produceJan(row));
  const controls = roster.controls.map((row) => produceV4(row));
  const digest = (id: string) => ({ sha256: createHash("sha256").update(id).digest("hex"), bytes: 64 });
  const equal = (ids: readonly string[]): RegressionInput => ({ committed: new Map(ids.map((id) => [id, digest(id)])), rerun: new Map(ids.map((id) => [id, { recorded: digest(id), file: digest(id) }])) });
  const committedOf = (inputs: ReadonlyArray<{ readonly row: { readonly id: string }; readonly field: { readonly sha256: string; readonly bytes: number } | null; readonly events: { readonly sha256: string; readonly bytes: number } | null }>) =>
    inputs.map((input) => [input.row.id, { field: { sha256: input.field!.sha256, bytes: input.field!.bytes }, events: { sha256: input.events!.sha256, bytes: input.events!.bytes } }] as const);
  const committed = new Map([...committedOf(reruns), ...committedOf(controls)]);
  const regression = { v1v3: equal(AXI_CASES.map((row) => row.id)), v1b: equal(V1B_CASES.map((row) => row.id)), committed };
  const own = { commit: "d".repeat(40), clean: true };

  it("assembles with every row scored and every check passing; reads G6, the reruns by January's rules and the isolation reading; check 11 over the twenty reruns", () => {
    const table = assembleCornerTable(candidates, reruns, controls, regression, new Map(), new Map(), new Map(), own, roster);
    expect([table.schema, table.label, table.registeredRows]).toEqual(["phase10-axisymmetric-corner-table-v1", CORNER_LABEL, 24]);
    expect(table.consumed.map((entry) => [entry.id, entry.role, entry.rowSha256])).toEqual([
      ...candidates.map((input) => [input.row.id, "candidate", input.rowSha256]),
      ...reruns.map((input) => [input.row.id, "rerun", input.rowSha256]),
      ...controls.map((input) => [input.row.id, "control", input.rowSha256]),
    ]);
    for (const row of [...table.rows, ...table.reruns, ...table.controls]) {
      expect(row.status, row.id).toBe("scored");
      expect(row.checksPassed, `${row.id}: ${JSON.stringify(row.checks.filter((check) => !check.passed))}`).toBe(true);
      expect(row.states.map((state) => [state.name, state.timeS]), row.id).toEqual([["readout", 1.5], ["final", 3]]);
    }
    expect(table.rows.map((row) => row.checks.map((check) => check.check).join(","))).toEqual(Array(4).fill("1,2,3,5,7,8,12,13"));
    // Each ladder is one grid: every pair zero. D at 3 s is positive and kink cells are present from 1.5 to 3 s: corner-basal reads converged.
    for (const pair of table.pairs) expect(pair.pair, `${pair.ladder} ${pair.measure}`).toBe(0);
    expect(table.g6.candidate.precondition.rows.map((entry) => [entry.id, entry.positive, entry.exercised])).toEqual([["syn-fcb-3", true, true], ["syn-fcb-4", true, true]]);
    expect([table.g6.candidate.reading, table.g6.candidate.labels]).toEqual(["converged", []]);
    expect(table.g6.reruns.map((reading) => [reading.ladder, reading.role, reading.reading])).toEqual([["all-top", "rerun", "converged"], ["slope", "rerun", "converged"]]);
    expect(table.g6.controls.map((reading) => reading.reading)).toEqual(["converged", "converged", "converged"]);
    expect(table.g6.controlClause.passes).toBe(true);
    // Every pair zero on all three ladders: exact ties, called neither, so mixed, with G6's reading beside it.
    expect([table.isolation.reading, table.isolation.calls.map((entry) => entry.call), table.isolation.converged]).toEqual(["mixed", ["neither", "neither", "neither"], "converged"]);
    expect([table.regression.v1v3.equal, table.regression.v1b.equal, table.regression.janFields.equal, table.regression.janEvents.equal, table.regression.v4Fields.equal, table.regression.v4Events.equal]).toEqual([46, 20, 8, 8, 12, 12]);
    // No concave cell on the two finest rows: every reading concerns kink cells only (item 6, Scope).
    expect([table.readings.kinkOnly, table.readings.kinkOnlyStatement]).toEqual([true, "no concave cell formed at any solve of syn-fcb-3 or syn-fcb-4: every reading concerns kink cells only"]);
    const fcb = table.readings.rows.find((row) => row.id === "syn-fcb-4")!;
    expect(fcb.kinkMean!).toBeGreaterThan(0);
    expect(fcb.cornerClosure.map((state) => state.state)).toEqual(["readout", "final"]);
    // No concave cell, so every solve in the window with a corner cell has a kink cell.
    expect(fcb.solvesWithKinkCell).toBe(fcb.solvesInWindow! - fcb.solvesWithNone!);
    expect(table.agreement).toEqual({ rows: [], allEqual: true, diagnose: [] });
    // Item 7's five forecasts, marked after the isolation reading: every pair zero misses F59 and F60, the reading "mixed" misses F61,
    // F62's three clauses follow syn-fcb-4's own readings, and twenty-four short rows hit F63.
    expect(table.forecasts.map((mark) => mark.id)).toEqual(["F59", "F60", "F61", "F62", "F63"]);
    const [f59, f60, f61, f62, f63] = table.forecasts;
    expect([f59!.outcome, f59!.detail]).toEqual(["miss", "0 of 1 clause(s) inside: D pair 0"]);
    expect([f60!.outcome, f60!.detail]).toEqual(["miss", "0 of 3 clause(s) inside: D pair 0 in [0.1, 0.3]; L-4um pair 0 in [0.08, 0.24]; H0-4um pair 0 in [-0.12, -0.03]"]);
    expect([f61!.outcome, f61!.detail]).toEqual(["miss", "0 of 1 clause(s) inside: the isolation reading is \"mixed\", against \"like all-top\""]);
    const kinkInside = [
      fcb.solvesWithConcaveCell === 0,
      fcb.solvesInWindow! > 0 && fcb.solvesWithKinkCell === fcb.solvesInWindow,
      fcb.kinkMean !== null && fcb.kinkMean >= 15 && fcb.kinkMean <= 40,
    ].filter(Boolean).length;
    expect([f62!.outcome, f62!.clauses, f62!.clausesInside]).toEqual([kinkInside === 3 ? "hit" : "miss", 3, kinkInside]);
    expect(f62!.detail).toContain(`solves with a kink cell ${String(fcb.solvesWithKinkCell)} of ${String(fcb.solvesInWindow)} starting from 1.5 to 3 s (every one); kink cells a solve, time-weighted over 1.5 to 3 s, ${String(fcb.kinkMean)} in [15, 40]`);
    const wall = [...table.rows, ...table.reruns, ...table.controls].reduce((sum, row) => sum + row.wallSeconds, 0);
    expect([f63!.outcome, f63!.clauses, f63!.clausesInside]).toEqual(["hit", 25, 25]);
    expect(f63!.detail.endsWith(`; sum ${wall.toFixed(1)} s (${(wall / 3600).toFixed(3)} core-hours) under 14400 s: true`)).toBe(true);
  });

  it("refuses a rerun whose events file is not the committed one (check 11), and a probe record that is not the probe's (item 7)", () => {
    const moved = new Map(committed);
    moved.set("syn-jat-2", { ...committed.get("syn-jat-2")!, events: digest("x") });
    expect(() => assembleCornerTable(candidates, reruns, controls, { ...regression, committed: moved }, new Map(), new Map(), new Map(), own, roster)).toThrow(
      /check 11 does not hold \(46 of 46 V1-V3, 20 of 20 V1b, 8 and 7 of 8 January field and events files, 12 and 12 of 12 V4 control field and events files reproduce their committed digests\): syn-jat-2: re-run field/,
    );
    const probed: CornerRoster = { ...roster, cases: roster.cases.map((row, k) => (k === 0 ? { ...row, probe: { file: `${CORNER_PROBE_DIR}/jat-0p2.row.json` } } : row)) };
    const record = JSON.parse(readFileSync(`${REPO_ROOT}${CORNER_PROBE_DIR}/jat-0p2.row.json`, "utf8")) as unknown;
    expect(() => assembleCornerTable(candidates, reruns, controls, regression, new Map([[`${CORNER_PROBE_DIR}/jat-0p2.row.json`, record]]), new Map(), new Map(), own, probed)).toThrow(
      /syn-fcb-1: evidence\/phase10-axisymmetric-corner\/probe\/corner-basal\/jat-0p2\.row\.json is not the probe's record of the jat-0p4 grid under the all-top arm/,
    );
  });

  it("fails check 12 on an edited law at a kink cell, and refuses a row whose files do not follow from each other", () => {
    const input = candidates.find((entry) => entry.row.id === "syn-fcb-4")!;
    const registered = roster.cases.find((row) => row.id === "syn-fcb-4")!;
    expect(scoreCornerRow(registered, input, new Map()).checksPassed).toBe(true);
    const classes = input.field!.arrays.get("final.class")!;
    const law = Float64Array.from(input.field!.arrays.get("final.law")!);
    const kink = classes.findIndex((value) => value === TERRACE_KINK);
    expect(law[kink]).toBe(TERRACE_LAW_BASAL);
    law[kink] = TERRACE_LAW_ONE;
    const edited = scoreCornerRow(registered, { ...input, field: { ...input.field!, arrays: new Map(input.field!.arrays).set("final.law", law) } }, new Map());
    const check12 = edited.checks.find((check) => check.check === 12)!;
    expect([check12.passed, check12.value]).toEqual([false, 1]);
    expect(check12.detail).toMatch(/final: \d+ boundary cells, 0 class and 1 law disagreements/);
    expect(scoreCornerRow(registered, { ...input, events: { ...input.events!, sha256: "0".repeat(64) } }, new Map()).refusal).toBe("its events file is not the one its row records");
    expect(scoreCornerRow(registered, { ...input, row: { ...input.row, schema: "phase10-axisymmetric-jan-row-v1" as never } }, new Map()).refusal).toBe("schema is missing or unknown");
    expect(() => scoreCornerRow(registered, { ...input, field: { ...input.field!, sha256: "0".repeat(64) } }, new Map())).toThrow(/field file is not the one its row records/);
  });
});

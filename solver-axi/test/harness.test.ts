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

// Numerics verification only (decision 0063 item 3): the registered roster of the axisymmetric
// solver's V1-V3 rows, exactly as the WP4 V1-V3 protocol of
// docs/plans/phase10-two-month-program-nov30.md lists it (item 4, committed in 1710b6e before any
// solver code), with the marks of item 6, the probe values of item 7 and the forecasts F27-F29.
// The WP4 V1b roster (V1b protocol, registered 2026-12-01 before any V1b code: items 4, 6 and 7)
// follows in its own section at the end. Pure module: no Node APIs.

import { alphaHK } from "@vcc/core";
import type { AxiArm, AxiFacet, AxiOuter, SteadyStart } from "@vcc/solver-axi";

export const AXI_LABEL = "numerics verification: WP4 axisymmetric reference solver, V1-V3" as const;
export const AXI_CLAIM_BOUNDARY =
  "Numerics verification and development evidence of the axisymmetric reference solver (decision 0063 " +
  "item 3; WP4 V1-V3 protocol). No validation claim and no test hook. Each error is against a " +
  "reference under the same far-field condition; prototype values are probe values, not solver results.";

/** Item 4: -15 C, 101325 Pa, sigma_inf 0.01. */
export const AXI_TEMP_C = -15;
export const AXI_PRESSURE_PA = 101325;
export const AXI_SIGMA_INFINITY = 0.01;
/** V1's sphere: 5.6 um, at h = 5.6 um / n. */
export const V1_RADIUS_M = 5.6e-6;
/** V2 and V3 cells: 0.35 um. */
export const V2_V3_CELL_M = 0.35e-6;
/** V1 and V2 extend to 200 R_c, with a monopole condition there. */
export const MONOPOLE_EXTENT_FACTOR = 200;
/** The Dirichlet box control sits at 20 R_c. */
export const BOX_EXTENT_FACTOR = 20;
/** V1 growing: grown to 1.5 times the start radius. */
export const GROWTH_END_FACTOR = 1.5;
/**
 * Walk settings (protocol item 1): "Walks run in cells: capture 1e-3 cells, 4,000,000 walkers per
 * launch sphere, as in WP1". WP1's settings sit in verification/known-answer/reference.ts, which
 * imports LKSolver, so they are restated here, seed included, instead of imported.
 */
export const AXI_WALK_SETTINGS = { walkers: 4_000_000, seed: 20261130, epsilonCells: 1e-3 } as const;
/**
 * WP1's free-space route, restated: the body centred in a sphere of 40 circumscribed radii (the
 * default of freeSpaceCapacitanceByWalk), passed explicitly so a walk record states what ran.
 */
export const AXI_WALK_ENCLOSURE_FACTOR = 40;

export type AxiArmTag = "pa" | "a1" | "a0p1" | "a0p01";
export type AxiVCase = "V1" | "V2" | "V3";
export type AxiFamily = "v1s" | "v1h" | "v1g" | "v1r" | "v1c" | "v2o" | "v2p" | "v2d" | "v3c" | "v3p";

/** Nominal bodies, in core cells; the crystal is the core cells whose centre lies inside. */
export type AxiNominalBody =
  | { readonly kind: "sphere"; readonly radiusCells: number }
  /** The base-cell staircase of a sphere, each base cell split `split` x `split`. */
  | { readonly kind: "split-sphere"; readonly baseRadiusCells: number; readonly split: number }
  | { readonly kind: "spheroid"; readonly equatorialCells: number; readonly polarCells: number }
  /** Finite solid cylinder of radius a and full thickness t (half-thickness above the mirror plane). */
  | { readonly kind: "disc"; readonly radiusCells: number; readonly halfThicknessCells: number }
  /** Infinite cylinder along z. */
  | { readonly kind: "cylinder"; readonly radiusCells: number }
  /** Ice below z = iceCells at every radius. */
  | { readonly kind: "plates"; readonly iceCells: number };

export type AxiFarField =
  | { readonly kind: "monopole"; readonly extentOverRc: number }
  | { readonly kind: "dirichlet-box"; readonly extentOverRc: number }
  | { readonly kind: "dirichlet-shell"; readonly shellCells: number }
  | { readonly kind: "source-plane"; readonly gapCells: number };

/** The reference a row is compared with (item 5). */
export type AxiReference =
  /** The sphere of the filled volume in free space via sphericalAnalytic; an absorber's capacitance is its radius. */
  | { readonly kind: "sphere-free-space" }
  /** The nominal spheroid scaled to the filled volume, in free space. */
  | { readonly kind: "spheroid-free-space"; readonly equatorialCells: number; readonly polarCells: number }
  /** Exact finite cylinder: C/a from Paffuti, arXiv 1801.08202v1, Table 1, p. 14. */
  | { readonly kind: "disc-free-space"; readonly thicknessOverRadius: number; readonly capacitanceOverRadius: number }
  /** Per length 2 pi D c_sat sigma_inf / (ln(b/a) + X0/(alphaHK a)). */
  | { readonly kind: "cylinder-shell"; readonly radiusCells: number; readonly shellCells: number }
  /** Per area D c_sat sigma_inf / (g + X0/alphaHK). */
  | { readonly kind: "plates-gap"; readonly gapCells: number }
  /** Time to 1.5 R0 from t(R) (item 5, "Growing"). */
  | { readonly kind: "growth-time" };

/** How a row's solver total is formed from its half-plane uptake (item 5, "Totals"). */
export type AxiTotalKind = "capacitance" | "per-length" | "per-area" | "time-to-size";

export interface AxiProbeValue {
  /** The scratch value, percent, as printed. */
  readonly percent: number;
  /** Agreement bound: 0.1 percentage points (item 7); plates are exact and use 1e-6 as a fraction. */
  readonly toleranceFraction: number;
  readonly source: string;
}

export interface AxiCase {
  readonly id: string;
  readonly vcase: AxiVCase;
  readonly family: AxiFamily;
  readonly kind: "steady" | "growth";
  readonly armTag: AxiArmTag;
  readonly arm: AxiArm;
  /** Uniform core cell size h, metres. */
  readonly cellSizeM: number;
  /** n of the id: cells on the (short) radius, or a for discs, b/a or g for V3. */
  readonly idNumber: number;
  /** R_c, the largest semi-axis (the end radius in growth), metres; null for V3. */
  readonly rcM: number | null;
  readonly body: AxiNominalBody;
  /** Item 2's grid for this row. */
  readonly grid: {
    readonly coreCellsR: number;
    readonly coreCellsZ: number;
    readonly extentRM: number;
    readonly extentZM: number;
  };
  readonly outer: AxiOuter;
  readonly farField: AxiFarField;
  readonly reference: AxiReference;
  readonly total: AxiTotalKind;
  /** Item 6: |error| <= bound, inclusive; null when the row is reported only. */
  readonly mark: null | { readonly bound: number };
  /** The Dirichlet box: must read beyond 2% against free space and is refused for a mark. */
  readonly control: null | { readonly kind: "dirichlet-box-beyond"; readonly beyond: number };
  /** Walk reference this row reports beside its error (item 5); null when none. */
  readonly walk: string | null;
  readonly probe: AxiProbeValue | null;
  /** Item 8 checks that apply to this row (check 9 is a test of the package, not of a row). */
  readonly checks: readonly number[];
  readonly description: string;
}

/** Walks of item 5: nine absorber staircases and two discs, in cells (capture 1e-3 cells, 4e6 walkers). */
export interface AxiWalkCase {
  readonly id: string;
  readonly body: AxiNominalBody;
  /** Metres per walk cell, to turn a walk capacitance in cells into metres. */
  readonly cellSizeM: number;
  /** Free-space value of the disc from the table, or the boundary-element value of the staircase, in cells. */
  readonly check: null | { readonly kind: "paffuti" | "boundary-element"; readonly valueCells: number; readonly source: string };
}

export interface AxiForecast {
  readonly id: string;
  readonly statement: string;
  readonly rule:
    | { readonly kind: "error-within"; readonly rows: readonly string[]; readonly bound: number }
    | { readonly kind: "wall-time"; readonly totalSeconds: number; readonly perRowSeconds: number }
    | { readonly kind: "event-averaged-uptake"; readonly rows: readonly string[]; readonly low: number; readonly high: number };
}

export interface AxiRoster {
  readonly cases: readonly AxiCase[];
  readonly walks: readonly AxiWalkCase[];
  readonly forecasts: readonly AxiForecast[];
}

const ARMS: Readonly<Record<AxiArmTag, AxiArm>> = {
  pa: { kind: "perfect-absorber" },
  a1: { kind: "constant", alphaHK: 1 },
  a0p1: { kind: "constant", alphaHK: 0.1 },
  a0p01: { kind: "constant", alphaHK: 0.01 },
};

const MONOPOLE: AxiOuter = { side: "monopole", top: "monopole" };
const POINTS = 0.001;

/** Item 2: uniform cells cover the crystal plus max(4, ceil(R_c / 2h)) cells each way. */
export function coreMarginCells(rcCells: number): number {
  return Math.max(4, Math.ceil(rcCells / 2));
}

const PROBE_FILE = "evidence/phase10-axisymmetric-v1/probe/probe-output.txt";
const RERUN_FILE = "evidence/phase10-axisymmetric-v1/probe/review-reruns-output.txt";

/** V1 static probe values: static-sphere.mjs, absorber "none", kinetic arms "centroid:3". */
const V1_STATIC_PROBE: Readonly<Record<string, readonly [number, number]>> = {
  "v1s-8-pa": [0.105, 4],
  "v1s-8-a1": [-0.021, 8],
  "v1s-8-a0p1": [-0.228, 13],
  "v1s-8-a0p01": [0.021, 18],
  "v1s-16-pa": [0.125, 38],
  "v1s-16-a1": [-0.011, 42],
  "v1s-16-a0p1": [-0.156, 47],
  "v1s-16-a0p01": [0.005, 52],
  "v1s-32-pa": [0.089, 72],
  "v1s-32-a1": [-0.031, 76],
  "v1s-32-a0p1": [-0.06, 81],
  "v1s-32-a0p01": [0.171, 86],
};

/** V1 growing probe values, growing-sphere.mjs "face" closure. */
const V1_GROWTH_PROBE: Readonly<Record<string, readonly [number, number]>> = {
  "v1g-8-a0p1": [5.05, 109],
  "v1g-8-a0p01": [6.68, 110],
  "v1g-16-a0p1": [2.49, 112],
  "v1g-16-a0p01": [3.27, 113],
  "v1g-16-a1": [1.14, 114],
  "v1g-32-a0p01": [1.58, 119],
  "v1g-32-a0p1": [1.22, 120],
};

/** Review reruns: skeptic-v2.mjs (V2, "err vs scaled" for spheroids), skeptic-split.mjs, skeptic-cylinder.mjs. */
const RERUN_PROBE: Readonly<Record<string, readonly [number, number]>> = {
  "v3c-2-pa": [-0.0421, 14],
  "v3c-2-a1": [-0.0406, 15],
  "v3c-2-a0p01": [-0.0089, 16],
  "v3c-10-pa": [-0.0766, 17],
  "v3c-10-a1": [-0.0758, 18],
  "v3c-10-a0p01": [-0.036, 19],
  "v2d-0p1-20": [-0.916, 21],
  "v2d-0p1-40": [-0.395, 22],
  "v2d-0p1-80": [-0.194, 23],
  "v2d-0p01-200": [-0.148, 24],
  "v2o-8": [-0.057, 25],
  "v2p-8": [-0.204, 26],
  "v2o-16": [0.075, 27],
  "v2p-16": [-0.017, 28],
  "v2o-32": [0.005, 29],
  "v2p-32": [-0.011, 30],
  "v1r-2": [0.5138, 34],
  "v1r-4": [0.6842, 35],
};

function probeFor(id: string): AxiProbeValue | null {
  const fromProbe = V1_STATIC_PROBE[id] ?? V1_GROWTH_PROBE[id];
  if (fromProbe !== undefined) {
    return { percent: fromProbe[0], toleranceFraction: POINTS, source: `${PROBE_FILE} line ${fromProbe[1]}` };
  }
  if (id === "v1c-box20") {
    return { percent: 4.97, toleranceFraction: POINTS, source: `${PROBE_FILE} line 103 (probe-controls.mjs)` };
  }
  const rerun = RERUN_PROBE[id];
  if (rerun !== undefined) return { percent: rerun[0], toleranceFraction: POINTS, source: `${RERUN_FILE} line ${rerun[1]}` };
  if (id.startsWith("v3p-")) {
    return { percent: 0, toleranceFraction: 1e-6, source: "exact by item 2's arithmetic (protocol item 7)" };
  }
  return null;
}

function armText(armTag: AxiArmTag): string {
  const arm = ARMS[armTag];
  return arm.kind === "constant" ? `alphaHK ${String(arm.alphaHK)}` : "perfect absorber";
}

const STEADY_SPHERE_CHECKS: readonly number[] = [1, 2, 3, 4, 5, 7];
const BOX_CHECKS: readonly number[] = [1, 2, 3, 5, 7];
const V3_CHECKS: readonly number[] = [1, 2, 3, 5, 6, 7];
const GROWTH_CHECKS: readonly number[] = [1, 2, 3, 7, 8];

function sphereCase(
  id: string,
  family: "v1s" | "v1h",
  cells: number,
  armTag: AxiArmTag,
  mark: AxiCase["mark"],
): AxiCase {
  const cellSizeM = V1_RADIUS_M / cells;
  const core = cells + coreMarginCells(cells);
  const extent = MONOPOLE_EXTENT_FACTOR * V1_RADIUS_M;
  return {
    id,
    vcase: "V1",
    family,
    kind: "steady",
    armTag,
    arm: ARMS[armTag],
    cellSizeM,
    idNumber: cells,
    rcM: V1_RADIUS_M,
    body: { kind: "sphere", radiusCells: cells },
    grid: { coreCellsR: core, coreCellsZ: core, extentRM: extent, extentZM: extent },
    outer: MONOPOLE,
    farField: { kind: "monopole", extentOverRc: MONOPOLE_EXTENT_FACTOR },
    reference: { kind: "sphere-free-space" },
    total: "capacitance",
    mark,
    control: null,
    walk: armTag === "pa" ? `walk-v1-staircase-${cells}` : null,
    probe: probeFor(id),
    checks: STEADY_SPHERE_CHECKS,
    description: `5.6 um sphere at ${cells} cells per radius, ${armText(armTag)}, monopole at 200 R_c`,
  };
}

function build(): AxiRoster {
  const cases: AxiCase[] = [];

  // V1 static: 8, 16, 32 cells; absorber and alphaHK 1, 0.1, 0.01. Marks: the three alphaHK rows at 16.
  for (const cells of [8, 16, 32]) {
    for (const armTag of ["pa", "a1", "a0p1", "a0p01"] as const) {
      const marked = cells === 16 && armTag !== "pa";
      cases.push(sphereCase(`v1s-${cells}-${armTag}`, "v1s", cells, armTag, marked ? { bound: 0.02 } : null));
    }
  }
  // V1 held out: 20 and 40 cells at alphaHK 0.01 (F27).
  for (const cells of [20, 40]) cases.push(sphereCase(`v1h-${cells}-a0p01`, "v1h", cells, "a0p01", null));

  // V1 growing: 8, 16, 32 cells grown to 1.5 times the start radius, grid sized for the end; 0.1 and
  // 0.01, and 1 at 16 cells as a diagnostic. Marks: 0.1 and 0.01 at 16 cells (time to size, compact).
  const growthRows: Array<readonly [number, AxiArmTag]> = [
    [8, "a0p1"],
    [8, "a0p01"],
    [16, "a0p1"],
    [16, "a0p01"],
    [16, "a1"],
    [32, "a0p1"],
    [32, "a0p01"],
  ];
  for (const [cells, armTag] of growthRows) {
    const id = `v1g-${cells}-${armTag}`;
    const cellSizeM = V1_RADIUS_M / cells;
    const endCells = GROWTH_END_FACTOR * cells;
    const core = Math.ceil(endCells) + coreMarginCells(endCells);
    const endRadiusM = GROWTH_END_FACTOR * V1_RADIUS_M;
    const extent = MONOPOLE_EXTENT_FACTOR * endRadiusM;
    cases.push({
      id,
      vcase: "V1",
      family: "v1g",
      kind: "growth",
      armTag,
      arm: ARMS[armTag],
      cellSizeM,
      idNumber: cells,
      rcM: endRadiusM,
      body: { kind: "sphere", radiusCells: cells },
      grid: { coreCellsR: core, coreCellsZ: core, extentRM: extent, extentZM: extent },
      outer: MONOPOLE,
      farField: { kind: "monopole", extentOverRc: MONOPOLE_EXTENT_FACTOR },
      reference: { kind: "growth-time" },
      total: "time-to-size",
      mark: cells === 16 && armTag !== "a1" ? { bound: 0.02 } : null,
      control: null,
      walk: null,
      probe: probeFor(id),
      checks: GROWTH_CHECKS,
      description: `5.6 um sphere at ${cells} cells grown to 1.5 times its start radius, ${armText(armTag)}${armTag === "a1" ? " (diagnostic)" : ""}`,
    });
  }

  // V1 checks: the 16-cell absorber split 2x2 and 4x4; a Dirichlet box at 20 R_c.
  for (const split of [2, 4]) {
    const fine = 16 * split;
    const core = fine + coreMarginCells(fine);
    const extent = MONOPOLE_EXTENT_FACTOR * V1_RADIUS_M;
    const id = `v1r-${split}`;
    cases.push({
      id,
      vcase: "V1",
      family: "v1r",
      kind: "steady",
      armTag: "pa",
      arm: ARMS.pa,
      cellSizeM: V1_RADIUS_M / fine,
      idNumber: split,
      rcM: V1_RADIUS_M,
      body: { kind: "split-sphere", baseRadiusCells: 16, split },
      grid: { coreCellsR: core, coreCellsZ: core, extentRM: extent, extentZM: extent },
      outer: MONOPOLE,
      farField: { kind: "monopole", extentOverRc: MONOPOLE_EXTENT_FACTOR },
      reference: { kind: "sphere-free-space" },
      total: "capacitance",
      mark: null,
      control: null,
      walk: "walk-v1-staircase-16",
      probe: probeFor(id),
      checks: STEADY_SPHERE_CHECKS,
      description: `the 16-cell staircase absorber with each cell split ${split}x${split}, monopole at 200 R_c`,
    });
  }
  {
    const core = 16 + coreMarginCells(16);
    const extent = BOX_EXTENT_FACTOR * V1_RADIUS_M;
    cases.push({
      id: "v1c-box20",
      vcase: "V1",
      family: "v1c",
      kind: "steady",
      armTag: "pa",
      arm: ARMS.pa,
      cellSizeM: V1_RADIUS_M / 16,
      idNumber: 20,
      rcM: V1_RADIUS_M,
      body: { kind: "sphere", radiusCells: 16 },
      grid: { coreCellsR: core, coreCellsZ: core, extentRM: extent, extentZM: extent },
      outer: { side: "dirichlet", top: "dirichlet" },
      farField: { kind: "dirichlet-box", extentOverRc: BOX_EXTENT_FACTOR },
      reference: { kind: "sphere-free-space" },
      total: "capacitance",
      mark: null,
      control: { kind: "dirichlet-box-beyond", beyond: 0.02 },
      walk: "walk-v1-staircase-16",
      probe: probeFor("v1c-box20"),
      checks: BOX_CHECKS,
      description: "the 16-cell absorber in a Dirichlet box at 20 R_c, against free space (negative control)",
    });
  }

  // V2: absorbers, monopole at 200 long semi-axes: 4:1 oblate and prolate spheroids with short
  // semi-axis 8, 16, 32; discs at t/a 0.1 with a 20, 40, 80 and at t/a 0.01 with a 200.
  for (const shortCells of [8, 16, 32]) {
    for (const shape of ["oblate", "prolate"] as const) {
      const equatorial = shape === "oblate" ? 4 * shortCells : shortCells;
      const polar = shape === "oblate" ? shortCells : 4 * shortCells;
      const longCells = 4 * shortCells;
      const margin = coreMarginCells(longCells);
      const extent = MONOPOLE_EXTENT_FACTOR * longCells * V2_V3_CELL_M;
      const id = `${shape === "oblate" ? "v2o" : "v2p"}-${shortCells}`;
      cases.push({
        id,
        vcase: "V2",
        family: shape === "oblate" ? "v2o" : "v2p",
        kind: "steady",
        armTag: "pa",
        arm: ARMS.pa,
        cellSizeM: V2_V3_CELL_M,
        idNumber: shortCells,
        rcM: longCells * V2_V3_CELL_M,
        body: { kind: "spheroid", equatorialCells: equatorial, polarCells: polar },
        grid: {
          coreCellsR: equatorial + margin,
          coreCellsZ: polar + margin,
          extentRM: extent,
          extentZM: extent,
        },
        outer: MONOPOLE,
        farField: { kind: "monopole", extentOverRc: MONOPOLE_EXTENT_FACTOR },
        reference: { kind: "spheroid-free-space", equatorialCells: equatorial, polarCells: polar },
        total: "capacitance",
        mark: shortCells === 16 ? { bound: 0.02 } : null,
        control: null,
        walk: `walk-${id}-staircase`,
        probe: probeFor(id),
        checks: STEADY_SPHERE_CHECKS,
        description: `4:1 ${shape} spheroid absorber, short semi-axis ${shortCells} cells, monopole at 200 long semi-axes`,
      });
    }
  }
  const discs: ReadonlyArray<readonly [number, number, number, string, number]> = [
    // [t/a, a cells, t/2 cells, id tag, C/a]
    [0.1, 20, 1, "0p1", 0.689476],
    [0.1, 40, 2, "0p1", 0.689476],
    [0.1, 80, 4, "0p1", 0.689476],
    [0.01, 200, 1, "0p01", 0.6441727],
  ];
  for (const [thicknessOverRadius, radiusCells, halfThicknessCells, ratioTag, capacitanceOverRadius] of discs) {
    const id = `v2d-${ratioTag}-${radiusCells}`;
    const margin = coreMarginCells(radiusCells);
    const extent = MONOPOLE_EXTENT_FACTOR * radiusCells * V2_V3_CELL_M;
    cases.push({
      id,
      vcase: "V2",
      family: "v2d",
      kind: "steady",
      armTag: "pa",
      arm: ARMS.pa,
      cellSizeM: V2_V3_CELL_M,
      idNumber: radiusCells,
      rcM: radiusCells * V2_V3_CELL_M,
      body: { kind: "disc", radiusCells, halfThicknessCells },
      grid: {
        coreCellsR: radiusCells + margin,
        coreCellsZ: halfThicknessCells + margin,
        extentRM: extent,
        extentZM: extent,
      },
      outer: MONOPOLE,
      farField: { kind: "monopole", extentOverRc: MONOPOLE_EXTENT_FACTOR },
      reference: { kind: "disc-free-space", thicknessOverRadius, capacitanceOverRadius },
      total: "capacitance",
      mark: id === "v2d-0p1-20" || id === "v2d-0p01-200" ? { bound: 0.02 } : null,
      control: null,
      walk: `walk-disc-${ratioTag}`,
      probe: probeFor(id),
      checks: STEADY_SPHERE_CHECKS,
      description: `solid cylinder absorber t/a ${thicknessOverRadius}, a ${radiusCells} cells, t/2 ${halfThicknessCells}, monopole at 200 a`,
    });
  }

  // V3 cylinder: a 16, b/a 2 and 10; absorber and alphaHK 1, 0.01. r: core 24, stretched to b,
  // Dirichlet there; z: 4 cells, top no-flux. Every V3 row is marked at 1%.
  for (const shellRatio of [2, 10]) {
    for (const armTag of ["pa", "a1", "a0p01"] as const) {
      const id = `v3c-${shellRatio}-${armTag}`;
      const shellCells = 16 * shellRatio;
      cases.push({
        id,
        vcase: "V3",
        family: "v3c",
        kind: "steady",
        armTag,
        arm: ARMS[armTag],
        cellSizeM: V2_V3_CELL_M,
        idNumber: shellRatio,
        rcM: null,
        body: { kind: "cylinder", radiusCells: 16 },
        grid: {
          coreCellsR: 24,
          coreCellsZ: 4,
          extentRM: shellCells * V2_V3_CELL_M,
          extentZM: 4 * V2_V3_CELL_M,
        },
        outer: { side: "dirichlet", top: "noflux" },
        farField: { kind: "dirichlet-shell", shellCells },
        reference: { kind: "cylinder-shell", radiusCells: 16, shellCells },
        total: "per-length",
        mark: { bound: 0.01 },
        control: null,
        walk: null,
        probe: probeFor(id),
        checks: V3_CHECKS,
        description: `infinite cylinder a 16 cells in a Dirichlet shell at b/a ${shellRatio}, ${armText(armTag)}`,
      });
    }
  }
  // V3 plates: ice below z 4, gap g 16 and 160. z: core 12, stretched to 4 + g, source plane
  // there; r: 4 cells, side no-flux.
  for (const gapCells of [16, 160]) {
    for (const armTag of ["pa", "a1", "a0p01"] as const) {
      const id = `v3p-${gapCells}-${armTag}`;
      cases.push({
        id,
        vcase: "V3",
        family: "v3p",
        kind: "steady",
        armTag,
        arm: ARMS[armTag],
        cellSizeM: V2_V3_CELL_M,
        idNumber: gapCells,
        rcM: null,
        body: { kind: "plates", iceCells: 4 },
        grid: {
          coreCellsR: 4,
          coreCellsZ: 12,
          extentRM: 4 * V2_V3_CELL_M,
          extentZM: (4 + gapCells) * V2_V3_CELL_M,
        },
        outer: { side: "noflux", top: "dirichlet" },
        farField: { kind: "source-plane", gapCells },
        reference: { kind: "plates-gap", gapCells },
        total: "per-area",
        mark: { bound: 0.01 },
        control: null,
        walk: null,
        probe: probeFor(id),
        checks: V3_CHECKS,
        description: `parallel plates, ice below 4 cells, source plane at gap ${gapCells} cells, ${armText(armTag)}`,
      });
    }
  }

  // Staircase walks are in the row's own cells; the boundary-element values are the finer-mesh
  // ones of probe-output.txt. Disc walks are checked against Paffuti's C/a times a.
  const paffuti = "Paffuti, arXiv 1801.08202v1, Table 1, p. 14 (research/1801.08202v1.md)";
  const v1Cell = (cells: number): number => V1_RADIUS_M / cells;
  const walks: AxiWalkCase[] = [
    { id: "walk-v1-staircase-8", body: { kind: "sphere", radiusCells: 8 }, cellSizeM: v1Cell(8), check: { kind: "boundary-element", valueCells: 8.26964, source: `${PROBE_FILE} line 123` } },
    { id: "walk-v1-staircase-16", body: { kind: "sphere", radiusCells: 16 }, cellSizeM: v1Cell(16), check: { kind: "boundary-element", valueCells: 16.21865, source: `${PROBE_FILE} line 125` } },
    { id: "walk-v1-staircase-32", body: { kind: "sphere", radiusCells: 32 }, cellSizeM: v1Cell(32), check: null },
    { id: "walk-v2o-8-staircase", body: { kind: "spheroid", equatorialCells: 32, polarCells: 8 }, cellSizeM: V2_V3_CELL_M, check: { kind: "boundary-element", valueCells: 23.56954, source: `${PROBE_FILE} line 127` } },
    { id: "walk-v2p-8-staircase", body: { kind: "spheroid", equatorialCells: 8, polarCells: 32 }, cellSizeM: V2_V3_CELL_M, check: { kind: "boundary-element", valueCells: 15.13358, source: `${PROBE_FILE} line 128` } },
    { id: "walk-v2o-16-staircase", body: { kind: "spheroid", equatorialCells: 64, polarCells: 16 }, cellSizeM: V2_V3_CELL_M, check: { kind: "boundary-element", valueCells: 47.10671, source: `${PROBE_FILE} line 129` } },
    { id: "walk-v2p-16-staircase", body: { kind: "spheroid", equatorialCells: 16, polarCells: 64 }, cellSizeM: V2_V3_CELL_M, check: { kind: "boundary-element", valueCells: 30.13568, source: `${PROBE_FILE} line 130` } },
    { id: "walk-v2o-32-staircase", body: { kind: "spheroid", equatorialCells: 128, polarCells: 32 }, cellSizeM: V2_V3_CELL_M, check: null },
    { id: "walk-v2p-32-staircase", body: { kind: "spheroid", equatorialCells: 32, polarCells: 128 }, cellSizeM: V2_V3_CELL_M, check: null },
    { id: "walk-disc-0p1", body: { kind: "disc", radiusCells: 20, halfThicknessCells: 1 }, cellSizeM: V2_V3_CELL_M, check: { kind: "paffuti", valueCells: 0.689476 * 20, source: paffuti } },
    { id: "walk-disc-0p01", body: { kind: "disc", radiusCells: 200, halfThicknessCells: 1 }, cellSizeM: V2_V3_CELL_M, check: { kind: "paffuti", valueCells: 0.6441727 * 200, source: paffuti } },
  ];

  const forecasts: AxiForecast[] = [
    {
      id: "F27",
      statement: "v1h-20-a0p01 and v1h-40-a0p01 are each within 0.5% of their reference",
      rule: { kind: "error-within", rows: ["v1h-20-a0p01", "v1h-40-a0p01"], bound: 0.005 },
    },
    {
      id: "F28",
      statement: "In v1g-16-a0p1 and v1g-16-a0p01 the event-averaged uptake over the completed-volume sphere's is 0.99 to 1.01",
      rule: { kind: "event-averaged-uptake", rows: ["v1g-16-a0p1", "v1g-16-a0p01"], low: 0.99, high: 1.01 },
    },
    {
      id: "F29",
      statement: "The 46 rows take under one core-hour together, none over ten minutes",
      rule: { kind: "wall-time", totalSeconds: 3600, perRowSeconds: 600 },
    },
  ];
  return { cases, walks, forecasts };
}

/** The registered roster: 46 rows, 11 walks, F27-F29. */
export const AXI_ROSTER: AxiRoster = build();
export const AXI_CASES: readonly AxiCase[] = AXI_ROSTER.cases;

export function axiCase(id: string, roster: AxiRoster = AXI_ROSTER): AxiCase {
  const found = roster.cases.find((row) => row.id === id);
  if (found === undefined) throw new Error(`no registered axisymmetric row ${id}`);
  return found;
}

// ---------------------------------------------------------------------------------------------
// The WP4 V1b roster (V1b protocol, registered 2026-12-01 before any V1b code; items 4, 6 and 7).
// The same 5.6 um sphere as V1 at -15 C, 101325 Pa and sigma_inf 0.01, M1, the monopole at 200 R_c
// on item 2's grid (sized for the end radius in growth), with one core facet law on every crystal
// face (arm `uniform-facet`, basal or prism). Twenty rows: static at 8, 16 and 32 cells per radius;
// held out, static at 24 and 48; growing at 8, 16 and 32 to 1.5 times the start radius; held out,
// growing at 24; and the two controls, the 32-cell static sphere with the constant arm at
// alphaHK(facet, T, sigma_inf), read against the V1b reference.

export const V1B_LABEL = "numerics verification: WP4 axisymmetric reference solver, V1b" as const;
export const V1B_CLAIM_BOUNDARY =
  "Numerics verification and development evidence of the axisymmetric reference solver's uniform-facet arm " +
  "(decision 0063 item 3; WP4 V1b protocol, registered 2026-12-01). The solver and the reference share the surface " +
  "balance and core's identity D c_sat = C_ICE vKin X0, so agreement tests the solver's discretization of that balance, " +
  "not the balance, the identity, the M1 law, ice growth or any measurement. No validation claim and no test hook; " +
  "prototype values are probe values, not solver results.";

/** V1b item 1: the uniform-facet arm takes core's frozen M1 set. */
export const V1B_PARAMETER_SET = "M1" as const;
export const V1B_FACETS: readonly AxiFacet[] = ["basal", "prism"];
/** V1b item 6: |error| <= 0.02 on the four marked rows; item 8: the controls fail beyond 2%. */
export const V1B_MARK_BOUND = 0.02;
export const V1B_CONTROL_BEYOND = 0.02;
/** V1b item 3, "Starts": the uniform-facet arm's static starts; the controls take the V1-V3 starts. */
export const V1B_UNIFORM_FACET_STARTS: readonly SteadyStart[] = ["zero", "constant-arm"];
export const V1B_CONSTANT_ARM_STARTS: readonly SteadyStart[] = ["zero", "minus-sigma-infinity"];

export type V1bFamily = "v1bs" | "v1bhs" | "v1bg" | "v1bhg" | "v1bc";

/** The reference a V1b row is compared with (V1b item 5). */
export type V1bReference =
  /** The sphere of the filled volume: s* by bisection of s (1 + (R_eq/X0) alphaHK(facet, T, s)) = sigma_inf. */
  | { readonly kind: "v1b-sphere"; readonly facet: AxiFacet }
  /** t(1.5 R0) = integral dR / (vKin alphaHK(s(R)) s(R)), 64-point Gauss-Legendre in R. */
  | { readonly kind: "v1b-growth-time"; readonly facet: AxiFacet };

export interface V1bCase {
  readonly id: string;
  readonly set: "v1b";
  readonly family: V1bFamily;
  readonly kind: "steady" | "growth";
  readonly facet: AxiFacet;
  /** Item 7: forecasts cover only the six held-out rows; no scratch run has seen them. */
  readonly heldOut: boolean;
  /** uniform-facet (facet, M1); a control's constant arm at alphaHK(facet, T, sigma_inf). */
  readonly arm: AxiArm;
  /** The registered starts of a static row, in order; null for a growing row. */
  readonly starts: readonly SteadyStart[] | null;
  /** Uniform core cell size h, metres: 5.6 um / n. */
  readonly cellSizeM: number;
  /** n of the id: cells on the start sphere's radius. */
  readonly idNumber: number;
  /** R_c, the sphere's radius (the end radius in growth), metres. */
  readonly rcM: number;
  readonly body: AxiNominalBody;
  readonly grid: {
    readonly coreCellsR: number;
    readonly coreCellsZ: number;
    readonly extentRM: number;
    readonly extentZM: number;
  };
  readonly outer: AxiOuter;
  readonly farField: { readonly kind: "monopole"; readonly extentOverRc: number };
  readonly reference: V1bReference;
  readonly total: "capacitance" | "time-to-size";
  /** Item 6: |error| <= bound, inclusive (and compact when growing); null when reported only. */
  readonly mark: null | { readonly bound: number };
  /** Item 8: a control row must read beyond its bound against the V1b reference. */
  readonly control: null | { readonly kind: "sigma-inf-coefficient-beyond"; readonly beyond: number };
  /** Item 7: the probe's value (0.1 points); null on a held-out row. */
  readonly probe: AxiProbeValue | null;
  /** Item 8's checks for this row (9 and 11 are checks of the package and of the table, not of a row). */
  readonly checks: readonly number[];
  readonly description: string;
}

export interface V1bForecast {
  readonly id: string;
  readonly statement: string;
  readonly rule:
    | { readonly kind: "error-within"; readonly rows: readonly string[]; readonly bound: number }
    | { readonly kind: "error-ranges"; readonly ranges: ReadonlyArray<{ readonly row: string; readonly low: number; readonly high: number }> }
    | { readonly kind: "newton-steps-within"; readonly rows: readonly string[]; readonly steps: number };
}

export interface V1bRoster {
  readonly cases: readonly V1bCase[];
  readonly forecasts: readonly V1bForecast[];
}

/** The constant arm of a control row and of the second start: core's alphaHK(facet, T, sigma_inf, M1). */
export function v1bConstantArm(facet: AxiFacet): { readonly kind: "constant"; readonly alphaHK: number } {
  return { kind: "constant", alphaHK: alphaHK(facet, AXI_TEMP_C, AXI_SIGMA_INFINITY, V1B_PARAMETER_SET) };
}

export const V1B_PROBE_FILE = "evidence/phase10-axisymmetric-v1b/probe/summary.txt";
/**
 * Item 7's probe values, percent as summary.txt prints them, with their line in that committed file:
 * static and growing rows read the NONLINEAR err column, the controls the "ctl sigma_inf" column of
 * the 32-cell static lines. The 32-cell growing lines are the probe's design D; the registered
 * design's runs (growth-32-<facet>-nonlinear-loose.json) differ from them by 7.9e-14 and 1.8e-12 in
 * time (summary.txt lines 40 and 41).
 */
const V1B_PROBE: Readonly<Record<string, readonly [number, number, string]>> = {
  "v1bs-8-basal": [-0.196, 3, "NONLINEAR err"],
  "v1bs-8-prism": [-0.0632, 4, "NONLINEAR err"],
  "v1bs-16-basal": [-0.1381, 5, "NONLINEAR err"],
  "v1bs-16-prism": [-0.0496, 6, "NONLINEAR err"],
  "v1bs-32-basal": [-0.0423, 9, "NONLINEAR err"],
  "v1bs-32-prism": [-0.0519, 10, "NONLINEAR err"],
  "v1bg-8-basal": [5.1968, 28, "NONLINEAR err"],
  "v1bg-8-prism": [4.0102, 30, "NONLINEAR err"],
  "v1bg-16-basal": [2.5615, 32, "NONLINEAR err"],
  "v1bg-16-prism": [1.94, 34, "NONLINEAR err"],
  "v1bg-32-basal": [1.2549, 36, "NONLINEAR err"],
  "v1bg-32-prism": [0.9273, 38, "NONLINEAR err"],
  "v1bc-sinf-32-basal": [95.856, 9, "ctl sigma_inf"],
  "v1bc-sinf-32-prism": [9.769, 10, "ctl sigma_inf"],
};

function v1bProbe(id: string): AxiProbeValue | null {
  const value = V1B_PROBE[id];
  if (value === undefined) return null;
  return { percent: value[0], toleranceFraction: POINTS, source: `${V1B_PROBE_FILE} line ${value[1]}, column "${value[2]}"` };
}

const V1B_STEADY_CHECKS: readonly number[] = [1, 2, 3, 4, 5, 7, 10];
const V1B_GROWTH_CHECKS: readonly number[] = [1, 2, 3, 7, 8, 10];

function v1bStaticCase(family: "v1bs" | "v1bhs" | "v1bc", cells: number, facet: AxiFacet): V1bCase {
  const id = family === "v1bc" ? `v1bc-sinf-${cells}-${facet}` : `${family}-${cells}-${facet}`;
  const core = cells + coreMarginCells(cells);
  const extent = MONOPOLE_EXTENT_FACTOR * V1_RADIUS_M;
  const control = family === "v1bc";
  const arm: AxiArm = control ? v1bConstantArm(facet) : { kind: "uniform-facet", facet, set: V1B_PARAMETER_SET };
  return {
    id,
    set: "v1b",
    family,
    kind: "steady",
    facet,
    heldOut: family === "v1bhs",
    arm,
    starts: control ? V1B_CONSTANT_ARM_STARTS : V1B_UNIFORM_FACET_STARTS,
    cellSizeM: V1_RADIUS_M / cells,
    idNumber: cells,
    rcM: V1_RADIUS_M,
    body: { kind: "sphere", radiusCells: cells },
    grid: { coreCellsR: core, coreCellsZ: core, extentRM: extent, extentZM: extent },
    outer: MONOPOLE,
    farField: { kind: "monopole", extentOverRc: MONOPOLE_EXTENT_FACTOR },
    reference: { kind: "v1b-sphere", facet },
    total: "capacitance",
    mark: family === "v1bs" && cells === 32 ? { bound: V1B_MARK_BOUND } : null,
    control: control ? { kind: "sigma-inf-coefficient-beyond", beyond: V1B_CONTROL_BEYOND } : null,
    probe: v1bProbe(id),
    checks: V1B_STEADY_CHECKS,
    description: control
      ? `control: 5.6 um sphere at ${cells} cells per radius with the constant arm at alphaHK(${facet}, T, sigma_inf) = ${String(arm.kind === "constant" ? arm.alphaHK : NaN)}, read against the V1b ${facet} reference, monopole at 200 R_c`
      : `5.6 um sphere at ${cells} cells per radius, M1 ${facet} law on every crystal face${family === "v1bhs" ? " (held out)" : ""}, monopole at 200 R_c`,
  };
}

function v1bGrowthCase(family: "v1bg" | "v1bhg", cells: number, facet: AxiFacet): V1bCase {
  const id = `${family}-${cells}-${facet}`;
  const endCells = GROWTH_END_FACTOR * cells;
  const core = Math.ceil(endCells) + coreMarginCells(endCells);
  const endRadiusM = GROWTH_END_FACTOR * V1_RADIUS_M;
  const extent = MONOPOLE_EXTENT_FACTOR * endRadiusM;
  return {
    id,
    set: "v1b",
    family,
    kind: "growth",
    facet,
    heldOut: family === "v1bhg",
    arm: { kind: "uniform-facet", facet, set: V1B_PARAMETER_SET },
    starts: null,
    cellSizeM: V1_RADIUS_M / cells,
    idNumber: cells,
    rcM: endRadiusM,
    body: { kind: "sphere", radiusCells: cells },
    grid: { coreCellsR: core, coreCellsZ: core, extentRM: extent, extentZM: extent },
    outer: MONOPOLE,
    farField: { kind: "monopole", extentOverRc: MONOPOLE_EXTENT_FACTOR },
    reference: { kind: "v1b-growth-time", facet },
    total: "time-to-size",
    mark: family === "v1bg" && cells === 32 ? { bound: V1B_MARK_BOUND } : null,
    control: null,
    probe: v1bProbe(id),
    checks: V1B_GROWTH_CHECKS,
    description: `5.6 um sphere at ${cells} cells grown to 1.5 times its start radius, M1 ${facet} law on every crystal face${family === "v1bhg" ? " (held out)" : ""}, monopole at 200 end radii`,
  };
}

function buildV1b(): V1bRoster {
  const cases: V1bCase[] = [];
  for (const cells of [8, 16, 32]) for (const facet of V1B_FACETS) cases.push(v1bStaticCase("v1bs", cells, facet));
  for (const cells of [24, 48]) for (const facet of V1B_FACETS) cases.push(v1bStaticCase("v1bhs", cells, facet));
  for (const cells of [8, 16, 32]) for (const facet of V1B_FACETS) cases.push(v1bGrowthCase("v1bg", cells, facet));
  for (const facet of V1B_FACETS) cases.push(v1bGrowthCase("v1bhg", 24, facet));
  for (const facet of V1B_FACETS) cases.push(v1bStaticCase("v1bc", 32, facet));
  const forecasts: V1bForecast[] = [
    {
      id: "F34",
      statement: "v1bhs-24 and v1bhs-48, both facets, each within 0.25%",
      rule: { kind: "error-within", rows: ["v1bhs-24-basal", "v1bhs-24-prism", "v1bhs-48-basal", "v1bhs-48-prism"], bound: 0.0025 },
    },
    {
      id: "F35",
      statement: "v1bhg-24-basal +1.55% to +1.85% and v1bhg-24-prism +1.10% to +1.40%",
      rule: {
        kind: "error-ranges",
        ranges: [
          { row: "v1bhg-24-basal", low: 0.0155, high: 0.0185 },
          { row: "v1bhg-24-prism", low: 0.011, high: 0.014 },
        ],
      },
    },
    {
      id: "F36",
      statement:
        "Every Newton solve of the six held-out rows (both starts of v1bhs-24 and v1bhs-48, every event of v1bhg-24; both facets) meets the outer test within 10 Newton steps",
      rule: {
        kind: "newton-steps-within",
        rows: ["v1bhs-24-basal", "v1bhs-24-prism", "v1bhs-48-basal", "v1bhs-48-prism", "v1bhg-24-basal", "v1bhg-24-prism"],
        steps: 10,
      },
    },
  ];
  return { cases, forecasts };
}

/** The registered V1b roster: 20 rows and F34-F36. */
export const V1B_ROSTER: V1bRoster = buildV1b();
export const V1B_CASES: readonly V1bCase[] = V1B_ROSTER.cases;

export function v1bCase(id: string, roster: V1bRoster = V1B_ROSTER): V1bCase {
  const found = roster.cases.find((row) => row.id === id);
  if (found === undefined) throw new Error(`no registered V1b row ${id}`);
  return found;
}

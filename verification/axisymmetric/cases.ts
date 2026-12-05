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

// ---------------------------------------------------------------------------------------------
// The WP4 V4 roster (V4 protocol, registered 2026-12-01 before any V4 code; items 2, 4, 6 and 7,
// with the plan's "Marking rules for F9 and F39-F45"). A faceted column at -5 C, 101325 Pa and
// sigma_inf 0.01: the start cylinder of radius 2 um and half-length 4 um by cell-centre fill, on
// item 2's grid (a uniform core of 6.4 x 10.4 um, stretched at ratio 1.1 lowered to land, to
// 1,200 um in r and z, the monopole on both outer faces), grown to 8 s with a readout at 4 s, at
// cells of 0.4, 0.2, 0.1 and 0.05 um. Thirteen rows: the verdict arm `top-terrace` (v4t-<h>), the
// diagnostic `uniform-facet` basal (v4u-<h>), the control `constant` at alphaHK 0.1 (v4k-<h>), and
// the domain row v4d-0p1 (top-terrace at 0.1 um, a core of 8.0 x 12.0 um, extent 2,400 um).

export const V4_LABEL = "numerics verification: WP4 axisymmetric reference solver, V4" as const;
export const V4_CLAIM_BOUNDARY =
  "Numerics and development evidence about one lattice rule for stepped surfaces on one case (decision 0063 item 3; " +
  "WP4 V4 protocol, registered 2026-12-01): grid agreement of this solver's rule at one temperature and one far field, " +
  "not an error against a reference. No physical claim, no validation claim, no test hook; probe and extension values " +
  "are scratch values, not solver results.";

/** Item 4: -5 C, 101325 Pa, sigma_inf 0.01; M1 from core. */
export const V4_TEMP_C = -5;
export const V4_PRESSURE_PA = 101325;
export const V4_SIGMA_INFINITY = 0.01;
/** Item 4: every row grows to 8 s, with a readout at 4 s. */
export const V4_END_TIME_S = 8;
export const V4_READOUT_TIMES_S: readonly number[] = [4];
/** Item 2, "Start": a cylinder of radius 2 um and half-length 4 um, by cell-centre fill (strict <). */
export const V4_START_RADIUS_M = 2e-6;
export const V4_START_HALF_LENGTH_M = 4e-6;
/** Item 2, "Grid": the uniform core and the outer extent in r and z; v4d-0p1's larger ones. */
export const V4_CORE_R_M = 6.4e-6;
export const V4_CORE_Z_M = 10.4e-6;
export const V4_EXTENT_M = 1.2e-3;
export const V4_DOMAIN_CORE_R_M = 8e-6;
export const V4_DOMAIN_CORE_Z_M = 12e-6;
export const V4_DOMAIN_EXTENT_M = 2.4e-3;
/** Item 6: "under 5% of its 0.05 um value", strict. */
export const V4_CONVERGENCE_FRACTION = 0.05;
/** Check 13: at 8 s every filled or partly filled cell lies 3 um inside the uniform core (2 um on uniform-facet rows). */
export const V4_CORE_MARGIN_M = 3e-6;
export const V4_UNIFORM_FACET_CORE_MARGIN_M = 2e-6;
/** Item 5, "Fixed shape": each v4t row's 4 s crystal with its cells split 2 x 2 and 4 x 4. */
export const V4_FIXED_SHAPE_SPLITS: readonly number[] = [2, 4];
/** Item 7: a difference above 1e-6 relative is diagnosed before the table is read. */
export const V4_PROBE_DIAGNOSE_RELATIVE = 1e-6;

export type V4Family = "v4t" | "v4u" | "v4k" | "v4d";
export type V4CellTag = "0p4" | "0p2" | "0p1" | "0p05";

/** The four registered cell sizes, coarse to fine (item 4); the literals equal the probe's doubles. */
export const V4_CELL_SIZES: ReadonlyArray<{ readonly tag: V4CellTag; readonly cellSizeM: number }> = [
  { tag: "0p4", cellSizeM: 4e-7 },
  { tag: "0p2", cellSizeM: 2e-7 },
  { tag: "0p1", cellSizeM: 1e-7 },
  { tag: "0p05", cellSizeM: 5e-8 },
];

/** A scratch value of item 7 at one (grid, time): the probe's or the extension's L, R0, D and V. */
export interface V4ProbeValue {
  readonly timeS: number;
  /** Repository-relative path of the committed scratch record. */
  readonly file: string;
  /** The JSON path of the shape object inside it. */
  readonly path: readonly string[];
  readonly halfLengthM: number;
  readonly equatorRadiusM: number;
  readonly hollowDepthM: number;
  readonly volumeM3: number;
  /** File and path as one locator, for the table and the results page. */
  readonly source: string;
}

/**
 * A committed scratch run the table compares with solve for solve (item 7, "whether each row equals
 * its scratch run solve for solve, in times and measures"): its per-solve samples (every
 * `sampleEvery` solves, from the first) and, for the probe's top-terrace runs, one terrace-history
 * entry per solve (the solve's time and its top-terrace runs).
 */
export interface V4ScratchRun {
  readonly file: string;
  readonly kind: "probe" | "extension";
  readonly endTimeS: number;
  readonly solves: number;
  readonly sampleEvery: number;
  readonly samples: number;
  readonly terraceHistory: boolean;
}

export interface V4Case {
  readonly id: string;
  readonly set: "v4";
  readonly family: V4Family;
  /** Item 4: the verdict arm, the diagnostic, the control, the domain row. */
  readonly role: "verdict" | "diagnostic" | "control" | "domain";
  readonly cellTag: V4CellTag;
  /** Uniform core cell size h, metres. */
  readonly cellSizeM: number;
  readonly arm: AxiArm;
  /** Item 2's grid: the core in cells (the core in metres over h) and the outer extent. */
  readonly grid: {
    readonly coreCellsR: number;
    readonly coreCellsZ: number;
    readonly extentRM: number;
    readonly extentZM: number;
  };
  readonly coreRM: number;
  readonly coreZM: number;
  /** Item 2, "Start": the cylinder, in core cells (the harness's disc body, strict <). */
  readonly body: Extract<AxiNominalBody, { readonly kind: "disc" }>;
  readonly outer: AxiOuter;
  readonly endTimeS: number;
  readonly readoutTimesS: readonly number[];
  /** Item 5: the fixed-shape splits of the 4 s crystal (v4t rows), empty elsewhere. */
  readonly fixedShapeSplits: readonly number[];
  /** Check 13's margin, metres. */
  readonly coreMarginM: number;
  /** Item 8's checks for this row (9 and 11 are checks of the package and of the table). */
  readonly checks: readonly number[];
  /** Times at which a scratch run already read this row (item 7); the rest is held out. */
  readonly probeKnownTimesS: readonly number[];
  readonly heldOut: boolean;
  readonly probe: readonly V4ProbeValue[];
  readonly scratchRuns: readonly V4ScratchRun[];
  readonly description: string;
}

export type V4Measure = "L" | "R0" | "D" | "V" | "Rmax" | "H0" | "L-4um" | "R0-2um";

export type V4ForecastRule =
  /** F39: the measure's pair between two rows differs by the fraction or more (inclusive). */
  | { readonly kind: "pair-at-least"; readonly fine: string; readonly coarse: string; readonly measure: V4Measure; readonly fraction: number }
  /** F40: each measure of one row in an inclusive range, metres. */
  | { readonly kind: "ranges"; readonly row: string; readonly ranges: ReadonlyArray<{ readonly measure: V4Measure; readonly low: number; readonly high: number }> }
  /** F41, F42: each measure's pair between two rows under its fraction (strict). */
  | { readonly kind: "pairs-under"; readonly fine: string; readonly coarse: string; readonly clauses: ReadonlyArray<{ readonly measure: V4Measure; readonly fraction: number }> }
  /** F43: |(row - against) / against| within each fraction (inclusive), measure by measure. */
  | { readonly kind: "relative-within"; readonly row: string; readonly against: string; readonly clauses: ReadonlyArray<{ readonly measure: V4Measure; readonly fraction: number }> }
  /** F44: the rim top's width, time-weighted over the window, in an inclusive range of cells. */
  | { readonly kind: "rim-width"; readonly row: string; readonly fromS: number; readonly toS: number; readonly low: number; readonly high: number }
  /** F45: every row under the per-row wall time (strict) and the rows' sum under the total (strict). */
  | { readonly kind: "wall-time"; readonly perRowSeconds: number; readonly totalSeconds: number };

export interface V4Forecast {
  readonly id: string;
  readonly statement: string;
  readonly rule: V4ForecastRule;
}

/** Item 6, "F9": a hit when D's pair is under 5% between the two finest and 5% or more between the next two. */
export interface V4F9Rule {
  readonly statement: string;
  readonly measure: "D";
  readonly fine: string;
  readonly middle: string;
  readonly coarse: string;
  readonly fraction: number;
}

/** Item 6: the verdict's rows (top-terrace at the two finest grids), its control rows, and F9. */
export interface V4VerdictRule {
  readonly fine: string;
  readonly coarse: string;
  readonly measures: readonly V4Measure[];
  readonly fraction: number;
  /** "D at 8 s is positive on v4t-0p1 and v4t-0p05". */
  readonly preconditionRows: readonly string[];
  readonly control: { readonly fine: string; readonly coarse: string; readonly measures: readonly V4Measure[]; readonly fraction: number };
  /** The domain row and the row it is read against (item 6, "Scope"; F43). */
  readonly domain: { readonly row: string; readonly against: string };
}

export interface V4Roster {
  readonly cases: readonly V4Case[];
  readonly verdict: V4VerdictRule;
  readonly f9: V4F9Rule;
  readonly forecasts: readonly V4Forecast[];
}

const V4_PROBE_RUNS = "evidence/phase10-axisymmetric-v4/probe/runs";
const V4_EXT_RUNS = "evidence/phase10-axisymmetric-v4/probe/ext/runs";

/**
 * Item 7's scratch values, as the committed records hold them (doubles written out in full): the
 * probe's v4t shapes at 4 s and 8 s (`shape` of h<h>-s1-t<4|8>-K1.json; 0.05 um at 4 s only) and the
 * extension's v4u and v4k shapes (`readout.shape` at 4 s, `shape` at 8 s of <arm>-<tag>.json).
 * [halfLengthM, equatorRadiusM, hollowDepthM, volumeM3]; a test re-reads every file.
 */
const V4_PROBE_VALUES: Readonly<Record<string, ReadonlyArray<readonly [number, string, readonly string[], readonly [number, number, number, number]]>>> = {
  "v4t-0p4": [
    [4, `${V4_PROBE_RUNS}/h0.4-s1-t4-K1.json`, ["shape"], [5.1316083933343235e-6, 2.5099830335485617e-6, 5.164606996481673e-7, 1.99061539773824e-16]],
    [8, `${V4_PROBE_RUNS}/h0.4-s1-t8-K1.json`, ["shape"], [5.9435950757330225e-6, 2.951378230607899e-6, 1.02355641290628e-6, 3.209200275806453e-16]],
  ],
  "v4t-0p2": [
    [4, `${V4_PROBE_RUNS}/h0.2-s1-t4-K1.json`, ["shape"], [5.2185124900392366e-6, 2.523290633767478e-6, 6.375578891025745e-7, 2.0329567694182267e-16]],
    [8, `${V4_PROBE_RUNS}/h0.2-s1-t8-K1.json`, ["shape"], [6.223604948438646e-6, 2.993022855315694e-6, 1.384573588558933e-6, 3.3361762796188153e-16]],
  ],
  "v4t-0p1": [
    [4, `${V4_PROBE_RUNS}/h0.1-s1-t4-K1.json`, ["shape"], [5.388692811102602e-6, 2.5440262015994806e-6, 8.447305492475813e-7, 2.0698106877550448e-16]],
    [8, `${V4_PROBE_RUNS}/h0.1-s1-t8-K1.json`, ["shape"], [6.587991875518454e-6, 3.016596225299059e-6, 1.8461360481147013e-6, 3.4331854261992943e-16]],
  ],
  "v4t-0p05": [
    [4, `${V4_PROBE_RUNS}/h0.05-s1-t4-K1.json`, ["shape"], [5.549351086897242e-6, 2.5599116666875007e-6, 1.036200330291871e-6, 2.097934440326908e-16]],
  ],
  "v4u-0p4": [
    [4, `${V4_EXT_RUNS}/v4u-0p4.json`, ["readout", "shape"], [4.929860859234652e-6, 2.557561038041025e-6, 3.8439334607323053e-7, 2.069994271405991e-16]],
    [8, `${V4_EXT_RUNS}/v4u-0p4.json`, ["shape"], [5.664959356678797e-6, 3.0079714272856873e-6, 8.359105290204214e-7, 3.387651235211867e-16]],
  ],
  "v4u-0p2": [
    [4, `${V4_EXT_RUNS}/v4u-0p2.json`, ["readout", "shape"], [4.961953211058135e-6, 2.561601059509726e-6, 4.6061326960903706e-7, 2.1169034654226422e-16]],
    [8, `${V4_EXT_RUNS}/v4u-0p2.json`, ["shape"], [5.680551410186528e-6, 3.0038822450096765e-6, 9.006030830753933e-7, 3.503702686566773e-16]],
  ],
  "v4u-0p1": [
    [4, `${V4_EXT_RUNS}/v4u-0p1.json`, ["readout", "shape"], [4.976652014168846e-6, 2.561294508164692e-6, 4.95814849040968e-7, 2.1446150216667786e-16]],
    [8, `${V4_EXT_RUNS}/v4u-0p1.json`, ["shape"], [5.69354456370605e-6, 2.9999276093859704e-6, 9.440567452830573e-7, 3.572365295825743e-16]],
  ],
  "v4k-0p4": [
    [4, `${V4_EXT_RUNS}/v4k-0p4.json`, ["readout", "shape"], [4.626466516834886e-6, 2.495007116294258e-6, 2.976325519545489e-8, 1.7866233783345942e-16]],
    [8, `${V4_EXT_RUNS}/v4k-0p4.json`, ["shape"], [5.172983503191559e-6, 2.9363026388870627e-6, 4.718268756412112e-8, 2.7460410989572764e-16]],
  ],
  "v4k-0p2": [
    [4, `${V4_EXT_RUNS}/v4k-0p2.json`, ["readout", "shape"], [4.634646594962942e-6, 2.503757152233521e-6, 8.215246247223565e-8, 1.8295153033488377e-16]],
    [8, `${V4_EXT_RUNS}/v4k-0p2.json`, ["shape"], [5.179777969772389e-6, 2.9460979047769677e-6, 1.6265131373229645e-7, 2.847649515191629e-16]],
  ],
  "v4k-0p1": [
    [4, `${V4_EXT_RUNS}/v4k-0p1.json`, ["readout", "shape"], [4.644708894905746e-6, 2.506198922118173e-6, 1.082998169703555e-7, 1.854183788496263e-16]],
    [8, `${V4_EXT_RUNS}/v4k-0p1.json`, ["shape"], [5.195974420796009e-6, 2.9485959674828913e-6, 2.0849612943338317e-7, 2.9030042728376783e-16]],
  ],
};

/** The committed scratch runs of each probe-known row: [file, kind, end time, solves, sample every, samples, terrace history]. */
const V4_SCRATCH_RUNS: Readonly<Record<string, ReadonlyArray<readonly [string, "probe" | "extension", number, number, number, number, boolean]>>> = {
  "v4t-0p4": [
    [`${V4_PROBE_RUNS}/h0.4-s1-t4-K1.json`, "probe", 4, 20, 1, 20, true],
    [`${V4_PROBE_RUNS}/h0.4-s1-t8-K1.json`, "probe", 8, 44, 1, 44, true],
  ],
  "v4t-0p2": [
    [`${V4_PROBE_RUNS}/h0.2-s1-t4-K1.json`, "probe", 4, 84, 4, 21, true],
    [`${V4_PROBE_RUNS}/h0.2-s1-t8-K1.json`, "probe", 8, 202, 4, 51, true],
  ],
  "v4t-0p1": [
    [`${V4_PROBE_RUNS}/h0.1-s1-t4-K1.json`, "probe", 4, 396, 8, 50, true],
    [`${V4_PROBE_RUNS}/h0.1-s1-t8-K1.json`, "probe", 8, 837, 8, 105, true],
  ],
  "v4t-0p05": [[`${V4_PROBE_RUNS}/h0.05-s1-t4-K1.json`, "probe", 4, 1716, 16, 108, true]],
  "v4u-0p4": [[`${V4_EXT_RUNS}/v4u-0p4.json`, "extension", 8, 46, 1, 46, false]],
  "v4u-0p2": [[`${V4_EXT_RUNS}/v4u-0p2.json`, "extension", 8, 202, 1, 202, false]],
  "v4u-0p1": [[`${V4_EXT_RUNS}/v4u-0p1.json`, "extension", 8, 847, 1, 847, false]],
  "v4k-0p4": [[`${V4_EXT_RUNS}/v4k-0p4.json`, "extension", 8, 34, 1, 34, false]],
  "v4k-0p2": [[`${V4_EXT_RUNS}/v4k-0p2.json`, "extension", 8, 159, 1, 159, false]],
  "v4k-0p1": [[`${V4_EXT_RUNS}/v4k-0p1.json`, "extension", 8, 687, 1, 687, false]],
};

function v4ProbeValues(id: string): V4ProbeValue[] {
  return (V4_PROBE_VALUES[id] ?? []).map(([timeS, file, path, [halfLengthM, equatorRadiusM, hollowDepthM, volumeM3]]) => ({
    timeS,
    file,
    path,
    halfLengthM,
    equatorRadiusM,
    hollowDepthM,
    volumeM3,
    source: `${file}, ${path.join(".")}`,
  }));
}

function v4ScratchRuns(id: string): V4ScratchRun[] {
  return (V4_SCRATCH_RUNS[id] ?? []).map(([file, kind, endTimeS, solves, sampleEvery, samples, terraceHistory]) => ({
    file,
    kind,
    endTimeS,
    solves,
    sampleEvery,
    samples,
    terraceHistory,
  }));
}

/** Whole cells of a length in cells of h; refused when the length is not a whole number of cells (item 2: exact on every grid). */
export function v4WholeCells(lengthM: number, cellSizeM: number): number {
  const cells = Math.round(lengthM / cellSizeM);
  if (!(cells > 0) || Math.abs(cells * cellSizeM - lengthM) > 1e-9 * lengthM) {
    throw new Error(`V4 roster: ${String(lengthM)} m is not a whole number of cells of ${String(cellSizeM)} m`);
  }
  return cells;
}

export const V4_TOP_TERRACE_ARM: AxiArm = { kind: "top-terrace", set: "M1" };
export const V4_UNIFORM_FACET_ARM: AxiArm = { kind: "uniform-facet", facet: "basal", set: "M1" };
export const V4_CONSTANT_ARM: AxiArm = { kind: "constant", alphaHK: 0.1 };

const V4_FAMILY: Readonly<Record<V4Family, { readonly role: V4Case["role"]; readonly arm: AxiArm; readonly checks: readonly number[]; readonly margin: number }>> = {
  v4t: { role: "verdict", arm: V4_TOP_TERRACE_ARM, checks: [1, 2, 3, 5, 7, 8, 12, 13], margin: V4_CORE_MARGIN_M },
  v4u: { role: "diagnostic", arm: V4_UNIFORM_FACET_ARM, checks: [1, 2, 3, 7, 8, 13], margin: V4_UNIFORM_FACET_CORE_MARGIN_M },
  v4k: { role: "control", arm: V4_CONSTANT_ARM, checks: [1, 2, 3, 7, 8, 13], margin: V4_CORE_MARGIN_M },
  v4d: { role: "domain", arm: V4_TOP_TERRACE_ARM, checks: [1, 2, 3, 5, 7, 8, 12, 13], margin: V4_CORE_MARGIN_M },
};

const V4_DESCRIPTION: Readonly<Record<V4Family, string>> = {
  v4t: "top-terrace (the verdict arm): M1 on top terraces with F = 1, coefficient one elsewhere",
  v4u: "uniform-facet basal (diagnostic): V1b's arm, one M1 basal law on every crystal face with the window F",
  v4k: "constant alphaHK 0.1 (control): V1's arm",
  v4d: "top-terrace with a core of 8.0 x 12.0 um and an extent of 2,400 um (domain row, read against v4t-0p1)",
};

function buildV4Case(family: V4Family, cell: { readonly tag: V4CellTag; readonly cellSizeM: number }): V4Case {
  const id = `${family}-${cell.tag}`;
  const domain = family === "v4d";
  const coreRM = domain ? V4_DOMAIN_CORE_R_M : V4_CORE_R_M;
  const coreZM = domain ? V4_DOMAIN_CORE_Z_M : V4_CORE_Z_M;
  const extent = domain ? V4_DOMAIN_EXTENT_M : V4_EXTENT_M;
  const h = cell.cellSizeM;
  const spec = V4_FAMILY[family];
  const probe = v4ProbeValues(id);
  const probeKnownTimesS = probe.map((value) => value.timeS);
  const registeredTimes = [...V4_READOUT_TIMES_S, V4_END_TIME_S];
  return {
    id,
    set: "v4",
    family,
    role: spec.role,
    cellTag: cell.tag,
    cellSizeM: h,
    arm: spec.arm,
    grid: { coreCellsR: v4WholeCells(coreRM, h), coreCellsZ: v4WholeCells(coreZM, h), extentRM: extent, extentZM: extent },
    coreRM,
    coreZM,
    body: { kind: "disc", radiusCells: v4WholeCells(V4_START_RADIUS_M, h), halfThicknessCells: v4WholeCells(V4_START_HALF_LENGTH_M, h) },
    outer: MONOPOLE,
    endTimeS: V4_END_TIME_S,
    readoutTimesS: V4_READOUT_TIMES_S,
    fixedShapeSplits: family === "v4t" ? V4_FIXED_SHAPE_SPLITS : [],
    coreMarginM: spec.margin,
    checks: spec.checks,
    probeKnownTimesS,
    heldOut: registeredTimes.some((t) => !probeKnownTimesS.includes(t)),
    probe,
    scratchRuns: v4ScratchRuns(id),
    description: `${V4_DESCRIPTION[family]}; h ${cell.tag.replace("p", ".")} um; start cylinder r 2 um, half-length 4 um; to 8 s with a 4 s readout`,
  };
}

function buildV4(): V4Roster {
  const cases: V4Case[] = [];
  for (const family of ["v4t", "v4u", "v4k"] as const) for (const cell of V4_CELL_SIZES) cases.push(buildV4Case(family, cell));
  cases.push(buildV4Case("v4d", { tag: "0p1", cellSizeM: 1e-7 }));
  const forecasts: V4Forecast[] = [
    {
      id: "F39",
      statement: "v4t's D differs between 0.1 and 0.05 um by 5% or more, so V4 reads not converged",
      rule: { kind: "pair-at-least", fine: "v4t-0p05", coarse: "v4t-0p1", measure: "D", fraction: 0.05 },
    },
    {
      id: "F40",
      statement: "v4t-0p05: L 6.80 to 7.00 um, D 2.10 to 2.45 um, R0 3.00 to 3.06 um",
      rule: {
        kind: "ranges",
        row: "v4t-0p05",
        ranges: [
          { measure: "L", low: 6.8e-6, high: 7e-6 },
          { measure: "D", low: 2.1e-6, high: 2.45e-6 },
          { measure: "R0", low: 3e-6, high: 3.06e-6 },
        ],
      },
    },
    {
      id: "F41",
      statement: "v4k: L - 4 um differs between 0.1 and 0.05 um by under 5% and R0 - 2 um by under 1%; L by under 1.5% and R0 by under 0.5%",
      rule: {
        kind: "pairs-under",
        fine: "v4k-0p05",
        coarse: "v4k-0p1",
        clauses: [
          { measure: "L-4um", fraction: 0.05 },
          { measure: "R0-2um", fraction: 0.01 },
          { measure: "L", fraction: 0.015 },
          { measure: "R0", fraction: 0.005 },
        ],
      },
    },
    {
      id: "F42",
      statement: "v4u converges by item 6's rule: L, R0 and D each differ by under 5% between 0.1 and 0.05 um",
      rule: {
        kind: "pairs-under",
        fine: "v4u-0p05",
        coarse: "v4u-0p1",
        clauses: [
          { measure: "L", fraction: 0.05 },
          { measure: "R0", fraction: 0.05 },
          { measure: "D", fraction: 0.05 },
        ],
      },
    },
    {
      id: "F43",
      statement: "v4d-0p1 reads within 0.1% of v4t-0p1 in L, R0 and V, and within 0.5% in D, each as |(v4d - v4t)/v4t|",
      rule: {
        kind: "relative-within",
        row: "v4d-0p1",
        against: "v4t-0p1",
        clauses: [
          { measure: "L", fraction: 0.001 },
          { measure: "R0", fraction: 0.001 },
          { measure: "V", fraction: 0.001 },
          { measure: "D", fraction: 0.005 },
        ],
      },
    },
    {
      id: "F44",
      statement: "The rim top's width at 0.05 um, time-weighted over 4 to 8 s, lies in 3.0 to 5.0 cells",
      rule: { kind: "rim-width", row: "v4t-0p05", fromS: 4, toS: 8, low: 3, high: 5 },
    },
    {
      id: "F45",
      statement: "Every row takes under one hour of wall time, and the thirteen take under 2.5 core-hours",
      rule: { kind: "wall-time", perRowSeconds: 3600, totalSeconds: 2.5 * 3600 },
    },
  ];
  return {
    cases,
    verdict: {
      fine: "v4t-0p05",
      coarse: "v4t-0p1",
      measures: ["L", "R0", "D"],
      fraction: V4_CONVERGENCE_FRACTION,
      preconditionRows: ["v4t-0p1", "v4t-0p05"],
      control: { fine: "v4k-0p05", coarse: "v4k-0p1", measures: ["L", "R0", "L-4um", "R0-2um"], fraction: V4_CONVERGENCE_FRACTION },
      domain: { row: "v4d-0p1", against: "v4t-0p1" },
    },
    f9: {
      statement: "Hollow depth converges only at cells of 0.1 um or smaller",
      measure: "D",
      fine: "v4t-0p05",
      middle: "v4t-0p1",
      coarse: "v4t-0p2",
      fraction: V4_CONVERGENCE_FRACTION,
    },
    forecasts,
  };
}

/** The registered V4 roster: thirteen rows, the verdict's rule, F9 and F39-F45. */
export const V4_ROSTER: V4Roster = buildV4();
export const V4_CASES: readonly V4Case[] = V4_ROSTER.cases;

export function v4Case(id: string, roster: V4Roster = V4_ROSTER): V4Case {
  const found = roster.cases.find((row) => row.id === id);
  if (found === undefined) throw new Error(`no registered V4 row ${id}`);
  return found;
}

/**
 * V4's `rows --only` (item 1): a comma-separated list of prefixes, run in the list's order (item 9 runs
 * v4t-0p1 first); each prefix must name at least one registered row, and a row named twice runs once.
 * Without --only, the roster's order.
 */
export function v4Selection(only: string | undefined, cases: readonly V4Case[] = V4_CASES): V4Case[] {
  if (only === undefined) return [...cases];
  const selected: V4Case[] = [];
  for (const prefix of only.split(",")) {
    if (prefix === "") throw new Error("--only takes a comma-separated list of non-empty prefixes");
    const matched = cases.filter((row) => row.id.startsWith(prefix));
    if (matched.length === 0) throw new Error(`no registered V4 row starts with "${prefix}"`);
    for (const row of matched) if (!selected.includes(row)) selected.push(row);
  }
  return selected;
}

// ---------------------------------------------------------------------------------------------
// The WP4 V5 roster (V5 protocol, registered 2026-12-01 before any V5 code; items 2 to 7, with the
// plan's "Marking rules for F46-F50"). The 3D oracle (a production LKSolver, item 2) against
// solver-axi's uniform-facet arm on a case both can run. Four intervals: c7 and c6 (case C: -8 C,
// sigma_inf 0.01, oracle mass 1000 to 4000 sites, under balance-hv-facet-v7 and its matched
// aggregate-hv-g1h1-v6 control) and a7 and a6 (case A: -6 C, sigma_inf 0.00906, 500 to 2000 sites;
// reported only). Forty-two rows (item 4): the oracle rows v5o-<interval> at cflFill 0.1 and the
// stepping row v5s-c7 at 0.05; the solver-axi rows v5a-<grid>-<interval>-<facet> at 0.35, 0.175,
// 0.0875 and 0.04375 um with the top-up start; control (a) v5c-<grid>-c7-<facet>, the centre start
// at 0.35 and 0.175 um; control (b) v5k-0p04375-c7, V1's constant arm at alphaHK 1. Its own types:
// AXI_CASES, V1B_CASES and V4's roster are unchanged.

export const V5_LABEL = "numerics verification: WP4 axisymmetric reference solver, V5" as const;
export const V5_CLAIM_BOUNDARY =
  "Numerics verification and development evidence (decision 0063 item 3; WP4 V5 protocol, registered 2026-12-01): " +
  "agreement in mass growth between two kinetic rules and two discretizations on one case (one seed, domain and " +
  "condition, N48 at 0.35 um, default stepping at cflFill 0.1, solver-axi's uniform-facet arm against the oracle's v7 " +
  "classification). No physical claim, no validation claim, no test hook; probe values are scratch values, not solver results.";

/** Item 2: the oracle's pressure, grid, cell size, seed, stepping and tolerances (all passed explicitly). */
export const V5_PRESSURE_PA = 101325;
export const V5_ORACLE_N = 48;
export const V5_ORACLE_DX_UM = 0.35;
export const V5_SEED_RADIUS = 2;
export const V5_SEED_THICKNESS = 1;
/** The canonical radius-2, thickness-1 seed: 19 sites (O4). */
export const V5_SEED_SITES = 19;
export const V5_CFL_FILL = 0.1;
export const V5_STEPPING_CFL_FILL = 0.05;
export const V5_RELAX_TOL = 1e-9;
export const V5_DIV_TOL = 1e-7;
export const V5_RELAX_MAX_SWEEPS = 200_000;
export const V5_NOISE_EPSILON = 0;
export const V5_RNG_SEED = 1;
/** Item 2: a record with 17 layers or more ends the row as invalid. */
export const V5_LAYER_LIMIT = 17;
/** Item 2: v5s-c7 stops after recording the first update that starts at or after this time (the probe's case C v7 t2 plus 0.5 s). */
export const V5_STEPPING_STOP_S = 14.648307646109096;
/** Item 2, "Compact": 0.5 <= c/a_c <= 2 at every record from t1 to t2. */
export const V5_COMPACT_LOW = 0.5;
export const V5_COMPACT_HIGH = 2;
/** Item 5: the mark, |ratio - 1| <= 0.10 evaluated as 0.9 <= ratio <= 1.1 in float64, unrounded. */
export const V5_MARK_LOW = 0.9;
export const V5_MARK_HIGH = 1.1;
/** Item 3: an f0 outside [0, 1 - 1e-12) refuses the row (AXI_COMPLETION_FILL). */
export const V5_TOP_UP_LIMIT = 1 - 1e-12;
/** Item 3, "Start" and "Grid": the floor's slack, the end estimate's margin, the core's least margin and the outer extent factor. */
export const V5_FLOOR_SLACK = 1e-9;
export const V5_END_FACTOR = 1.3;
export const V5_MIN_MARGIN_CELLS = 4;
export const V5_EXTENT_FACTOR = 200;
/** Check S: f0, the start volume against m1 and the first event's partial volume within 1e-12 relative. */
export const V5_START_TOLERANCE = 1e-12;
/** O1: the published geometric mass against 19 + fillLedger + holeFillDeficit, 1e-12 relative. */
export const V5_O1_LIMIT = 1e-12;
/** O2: residual under 1e-9 and divergence under 1e-7 (strict, as the solver's own test). */
export const V5_O2_RESIDUAL_LIMIT = 1e-9;
export const V5_O2_DIVERGENCE_LIMIT = 1e-7;
/** Item 6: a solver-axi row matches the probe's ratio within 1e-6 relative. */
export const V5_PROBE_RATIO_RELATIVE = 1e-6;
/** The probe's per-update classes, in the order the records keep them (facetClassOf). */
export const V5_CLASS_ORDER = ["basal", "prism", "inhibited", "rough"] as const;

export type V5IntervalTag = "c7" | "c6" | "a7" | "a6";
export type V5GridTag = "0p35" | "0p175" | "0p0875" | "0p04375";
export type V5Facet = "basal" | "prism";
export type V5SurfacePolicy = "balance-hv-facet-v7" | "aggregate-hv-g1h1-v6";
/** The checks of item 7: S on solver-axi rows, O1 to O4 on oracle rows, V1b item 8's 1, 2, 3, 7 and 8 on solver-axi rows. */
export type V5CheckId = "S" | "O1" | "O2" | "O3" | "O4" | 1 | 2 | 3 | 7 | 8;

export interface V5Interval {
  readonly tag: V5IntervalTag;
  /** Item 2: case C (marked) or case A (reported only). */
  readonly condition: "C" | "A";
  readonly surfacePolicy: V5SurfacePolicy;
  readonly tempC: number;
  readonly sigmaInfinity: number;
  /** Item 3: t1 and t2 are the starts of the first records whose geometric mass reaches these, in sites. */
  readonly thresholdsSites: readonly [number, number];
  /** Item 6: the probe run this interval's oracle row reproduces (runs-extract.json's key), its directory and its updates to t2. */
  readonly probeRun: "e2" | "p5" | "p1" | "p2";
  readonly probeDirectory: string;
  readonly probeUpdates: number;
  /** The probe's comparison stem, probe/cmp/<stem>-<C|E|A|...>.json. */
  readonly probeStem: string;
}

export const V5_INTERVALS: readonly V5Interval[] = [
  { tag: "c7", condition: "C", surfacePolicy: "balance-hv-facet-v7", tempC: -8, sigmaInfinity: 0.01, thresholdsSites: [1000, 4000], probeRun: "e2", probeDirectory: "e2-v7-m8-s10-n48", probeUpdates: 259, probeStem: "e2-1000-4000" },
  { tag: "c6", condition: "C", surfacePolicy: "aggregate-hv-g1h1-v6", tempC: -8, sigmaInfinity: 0.01, thresholdsSites: [1000, 4000], probeRun: "p5", probeDirectory: "p5-v6-m8-s10-n48", probeUpdates: 224, probeStem: "p5-1000-4000" },
  { tag: "a7", condition: "A", surfacePolicy: "balance-hv-facet-v7", tempC: -6, sigmaInfinity: 0.00906, thresholdsSites: [500, 2000], probeRun: "p1", probeDirectory: "p1-v7-m6-s906-n48", probeUpdates: 157, probeStem: "p1-500-2000" },
  { tag: "a6", condition: "A", surfacePolicy: "aggregate-hv-g1h1-v6", tempC: -6, sigmaInfinity: 0.00906, thresholdsSites: [500, 2000], probeRun: "p2", probeDirectory: "p2-v6-m6-s906-n48", probeUpdates: 141, probeStem: "p2-500-2000" },
];

/** The four registered cell sizes, coarse to fine (item 4); the literals equal the probe's doubles (h um x 1e-6). */
export const V5_GRIDS: ReadonlyArray<{ readonly tag: V5GridTag; readonly cellSizeM: number }> = [
  { tag: "0p35", cellSizeM: 3.5e-7 },
  { tag: "0p175", cellSizeM: 1.75e-7 },
  { tag: "0p0875", cellSizeM: 8.75e-8 },
  { tag: "0p04375", cellSizeM: 4.375e-8 },
];

export function v5Interval(tag: V5IntervalTag): V5Interval {
  const found = V5_INTERVALS.find((interval) => interval.tag === tag);
  if (found === undefined) throw new Error(`no registered V5 interval ${String(tag)}`);
  return found;
}

/** Item 6's oracle locator: the committed extract of the probe run this row reproduces to t2. */
export interface V5OracleProbe {
  readonly file: string;
  readonly run: "e2" | "p5" | "p1" | "p2";
  readonly updates: number;
  readonly source: string;
}

export interface V5OracleCase {
  readonly id: string;
  readonly set: "v5";
  readonly kind: "oracle";
  readonly family: "v5o" | "v5s";
  /** Item 4: v5o-c7 is the marked case's oracle row, the others are reported, v5s-c7 is the stepping row. */
  readonly role: "marked" | "reported" | "stepping";
  readonly interval: V5IntervalTag;
  readonly surfacePolicy: V5SurfacePolicy;
  readonly tempC: number;
  readonly sigmaInfinity: number;
  readonly dims: number;
  readonly dxUm: number;
  readonly cflFill: number;
  readonly thresholdsSites: readonly [number, number];
  /** Item 2's stop: after recording the first update whose geometric mass reaches the upper threshold, or (v5s-c7) that starts at or after a time. */
  readonly stop: { readonly kind: "mass"; readonly thresholdSites: number } | { readonly kind: "time"; readonly atOrAfterS: number };
  readonly checks: readonly V5CheckId[];
  /** O3 decides on v5o-c7 and is reported on the other oracle rows. */
  readonly o3Deciding: boolean;
  readonly heldOut: boolean;
  readonly probe: V5OracleProbe | null;
  readonly description: string;
}

/** Item 6's solver-axi locator: a ratio as the committed probe comparison holds it. */
export interface V5ProbeRatio {
  /** Repository-relative path of the committed comparison record. */
  readonly file: string;
  /** Its `results` entry. */
  readonly index: number;
  /** ratioDm, the doubles written out in full. */
  readonly ratio: number;
  readonly source: string;
}

export interface V5AxiCase {
  readonly id: string;
  readonly set: "v5";
  readonly kind: "solver-axi";
  readonly family: "v5a" | "v5c" | "v5k";
  /** Item 5: the marked rows, the literal reading's rows, reported rows, control (a) and control (b). */
  readonly role: "marked" | "literal" | "reported" | "control-a" | "control-b";
  readonly interval: V5IntervalTag;
  readonly gridTag: V5GridTag;
  readonly cellSizeM: number;
  readonly arm: AxiArm;
  /** The uniform-facet arm's facet; null on control (b). */
  readonly facet: V5Facet | null;
  /** Item 3: the top-up start, or control (a)'s centre start. */
  readonly start: "top-up" | "centre";
  /** The oracle row whose record this row reads. */
  readonly oracle: string;
  readonly outer: AxiOuter;
  readonly tempC: number;
  readonly pressurePa: number;
  readonly sigmaInfinity: number;
  readonly checks: readonly V5CheckId[];
  readonly heldOut: boolean;
  readonly probe: V5ProbeRatio | null;
  /** Item 6: case A v7's 0.04375 um rows are reported beside the probe's centre-start values there (no forecast). */
  readonly nearTwin: V5ProbeRatio | null;
  readonly description: string;
}

export type V5Case = V5OracleCase | V5AxiCase;

export type V5ForecastRule =
  /** F46: x_G and x_D (the equal-start reading) each in an inclusive range. */
  | { readonly kind: "stepping"; readonly clauses: ReadonlyArray<{ readonly reading: "xG" | "xD"; readonly low: number; readonly high: number }> }
  /**
   * F47 to F49: rows' ratios, over the oracle's geometric growth G or over v5s-c7's equal-start growth;
   * each clause below a bound (strict) or in an inclusive range.
   */
  | {
      readonly kind: "ratios";
      readonly over: "G" | "stepping-equal-start";
      readonly clauses: ReadonlyArray<{ readonly row: string; readonly below?: number; readonly low?: number; readonly high?: number }>;
    }
  /** F50: every row under the per-row wall time (strict) and the rows' sum under the total (strict). */
  | { readonly kind: "wall-time"; readonly perRowSeconds: number; readonly totalSeconds: number };

export interface V5Forecast {
  readonly id: string;
  readonly statement: string;
  readonly rule: V5ForecastRule;
}

/** Item 5 and item 7's controls, by row id. */
export interface V5VerdictRule {
  /** The mark: these rows each 0.9 <= ratio <= 1.1; O3 decides on `o3Row`. */
  readonly marked: readonly string[];
  readonly o3Row: string;
  /** The literal reading, beside the mark: the same clauses on these rows. */
  readonly literal: readonly string[];
  /** Item 5's reading of the step: if either of these reads inside the mark, the v6 reason failed (the verdict does not change). */
  readonly v6Rows: readonly string[];
  /** Control (a): these rows must fail check S; their counterparts pass it. */
  readonly controlA: ReadonlyArray<{ readonly row: string; readonly counterpart: string }>;
  /** Control (b): this row must read outside the mark; its counterparts are the marked rows. */
  readonly controlB: { readonly row: string; readonly counterparts: readonly string[] };
  /** The stepping row and the oracle row it is read against. */
  readonly stepping: { readonly row: string; readonly against: string };
  /** The oracle against the uniform-facet model, G / dm_axi - 1, on these rows (solver-axi the reference). */
  readonly estimateRows: readonly string[];
}

export interface V5Roster {
  readonly cases: readonly V5Case[];
  readonly verdict: V5VerdictRule;
  readonly forecasts: readonly V5Forecast[];
}

const V5_PROBE_DIR = "evidence/phase10-axisymmetric-v5/probe";
export const V5_RUNS_EXTRACT_FILE = `${V5_PROBE_DIR}/runs-extract.json`;

/**
 * Item 6's solver-axi values, as the committed comparison records hold them (ratioDm, doubles written
 * out in full): [file under probe/cmp/, results index, ratio]. The 26 roster rows the probe ran with
 * the top-up start (`<stem>-C.json` at 0.35 and 0.175 um, `<stem>-E.json` at 0.0875 um,
 * `e2-1000-4000-F-uniform-<facet>.json` at 0.04375 um) and control (a)'s four centre-start rows
 * (`e2-1000-4000-A.json`); a test re-reads every file.
 */
const V5_PROBE_RATIOS: Readonly<Record<string, readonly [string, number, number]>> = {
  "v5a-0p35-c7-basal": ["e2-1000-4000-C.json", 0, 0.91205281377894],
  "v5a-0p35-c7-prism": ["e2-1000-4000-C.json", 1, 0.9042061151032739],
  "v5a-0p175-c7-basal": ["e2-1000-4000-C.json", 3, 0.9691664399198273],
  "v5a-0p175-c7-prism": ["e2-1000-4000-C.json", 4, 0.9608939240308023],
  "v5a-0p0875-c7-basal": ["e2-1000-4000-E.json", 0, 1.003783526087699],
  "v5a-0p0875-c7-prism": ["e2-1000-4000-E.json", 1, 0.9952176829178885],
  "v5a-0p04375-c7-basal": ["e2-1000-4000-F-uniform-basal.json", 0, 1.0241889795860486],
  "v5a-0p04375-c7-prism": ["e2-1000-4000-F-uniform-prism.json", 0, 1.0154291294952873],
  "v5a-0p35-c6-basal": ["p5-1000-4000-C.json", 0, 1.0358783993585348],
  "v5a-0p35-c6-prism": ["p5-1000-4000-C.json", 1, 1.0266331449972608],
  "v5a-0p175-c6-basal": ["p5-1000-4000-C.json", 3, 1.1086714471651953],
  "v5a-0p175-c6-prism": ["p5-1000-4000-C.json", 4, 1.0990460853581998],
  "v5a-0p0875-c6-basal": ["p5-1000-4000-E.json", 0, 1.1498993649523237],
  "v5a-0p0875-c6-prism": ["p5-1000-4000-E.json", 1, 1.1399685539417044],
  "v5a-0p35-a7-basal": ["p1-500-2000-C.json", 0, 0.9900119925607738],
  "v5a-0p35-a7-prism": ["p1-500-2000-C.json", 1, 0.8059920857257087],
  "v5a-0p175-a7-basal": ["p1-500-2000-C.json", 3, 1.060374278095109],
  "v5a-0p175-a7-prism": ["p1-500-2000-C.json", 4, 0.8666477022678001],
  "v5a-0p0875-a7-basal": ["p1-500-2000-E.json", 0, 1.1079208453847567],
  "v5a-0p0875-a7-prism": ["p1-500-2000-E.json", 1, 0.9058732640341242],
  "v5a-0p35-a6-basal": ["p2-500-2000-C.json", 0, 1.2105982949238303],
  "v5a-0p35-a6-prism": ["p2-500-2000-C.json", 1, 0.9798828429777594],
  "v5a-0p175-a6-basal": ["p2-500-2000-C.json", 3, 1.3149699378947621],
  "v5a-0p175-a6-prism": ["p2-500-2000-C.json", 4, 1.0695805085784522],
  "v5a-0p0875-a6-basal": ["p2-500-2000-E.json", 0, 1.371049805388547],
  "v5a-0p0875-a6-prism": ["p2-500-2000-E.json", 1, 1.1169805742425611],
  "v5c-0p35-c7-basal": ["e2-1000-4000-A.json", 0, 0.9238212495519164],
  "v5c-0p35-c7-prism": ["e2-1000-4000-A.json", 1, 0.9156912727188607],
  "v5c-0p175-c7-basal": ["e2-1000-4000-A.json", 6, 0.9516535501944128],
  "v5c-0p175-c7-prism": ["e2-1000-4000-A.json", 7, 0.9434854337994374],
};

/** Item 6: case A v7's 0.04375 um rows beside the probe's centre-start values there (probe/cmp/p1-500-2000-D.json; start 0.0163% heavy). */
const V5_NEAR_TWINS: Readonly<Record<string, readonly [string, number, number]>> = {
  "v5a-0p04375-a7-basal": ["p1-500-2000-D.json", 0, 1.1395883114093266],
  "v5a-0p04375-a7-prism": ["p1-500-2000-D.json", 1, 0.930628845652779],
};

function v5ProbeRatio(entry: readonly [string, number, number] | undefined): V5ProbeRatio | null {
  if (entry === undefined) return null;
  const [name, index, ratio] = entry;
  const file = `${V5_PROBE_DIR}/cmp/${name}`;
  return { file, index, ratio, source: `${file}, results[${index}].ratioDm` };
}

/** Item 2's oracle row of an interval at a fill-CFL. */
function buildV5OracleCase(family: "v5o" | "v5s", interval: V5Interval): V5OracleCase {
  const stepping = family === "v5s";
  const id = `${family}-${interval.tag}`;
  const probe: V5OracleProbe | null = stepping
    ? null
    : { file: V5_RUNS_EXTRACT_FILE, run: interval.probeRun, updates: interval.probeUpdates, source: `${V5_RUNS_EXTRACT_FILE}, runs.${interval.probeRun}.records` };
  const policy = interval.surfacePolicy === "balance-hv-facet-v7" ? "v7" : "v6";
  return {
    id,
    set: "v5",
    kind: "oracle",
    family,
    role: stepping ? "stepping" : interval.tag === "c7" ? "marked" : "reported",
    interval: interval.tag,
    surfacePolicy: interval.surfacePolicy,
    tempC: interval.tempC,
    sigmaInfinity: interval.sigmaInfinity,
    dims: V5_ORACLE_N,
    dxUm: V5_ORACLE_DX_UM,
    cflFill: stepping ? V5_STEPPING_CFL_FILL : V5_CFL_FILL,
    thresholdsSites: interval.thresholdsSites,
    stop: stepping ? { kind: "time", atOrAfterS: V5_STEPPING_STOP_S } : { kind: "mass", thresholdSites: interval.thresholdsSites[1] },
    checks: ["O1", "O2", "O3", "O4"],
    o3Deciding: !stepping && interval.tag === "c7",
    heldOut: stepping,
    probe,
    description:
      `oracle, case ${interval.condition} under ${policy} (${interval.tempC} C, sigma_inf ${interval.sigmaInfinity}), N48 at 0.35 um, cflFill ` +
      `${stepping ? "0.05, to the first update starting at or after 14.648307646109096 s" : `0.1, to the first update reaching ${interval.thresholdsSites[1]} sites`}`,
  };
}

/** A solver-axi row (item 4): an interval, a grid, an arm and a start, reading its oracle row's record. */
function buildV5AxiCase(
  family: "v5a" | "v5c" | "v5k",
  interval: V5Interval,
  grid: { readonly tag: V5GridTag; readonly cellSizeM: number },
  facet: V5Facet | null,
): V5AxiCase {
  const id = facet === null ? `${family}-${grid.tag}-${interval.tag}` : `${family}-${grid.tag}-${interval.tag}-${facet}`;
  const arm: AxiArm = facet === null ? { kind: "constant", alphaHK: 1 } : { kind: "uniform-facet", facet, set: "M1" };
  const probe = v5ProbeRatio(V5_PROBE_RATIOS[id]);
  const role: V5AxiCase["role"] =
    family === "v5c" ? "control-a" : family === "v5k" ? "control-b" : interval.tag !== "c7" ? "reported" : grid.tag === "0p04375" ? "marked" : grid.tag === "0p35" ? "literal" : "reported";
  const h = grid.tag.replace("p", ".");
  const description =
    family === "v5k"
      ? `control (b): V1's constant arm at alphaHK 1, case C v7's interval, h ${h} um, top-up start`
      : family === "v5c"
        ? `control (a): uniform-facet ${String(facet)}, case C v7's interval, h ${h} um, the centre start (no fill)`
        : `uniform-facet ${String(facet)} (M1), case ${interval.condition} ${interval.surfacePolicy === "balance-hv-facet-v7" ? "v7" : "v6"}'s interval, h ${h} um, top-up start`;
  return {
    id,
    set: "v5",
    kind: "solver-axi",
    family,
    role,
    interval: interval.tag,
    gridTag: grid.tag,
    cellSizeM: grid.cellSizeM,
    arm,
    facet,
    start: family === "v5c" ? "centre" : "top-up",
    oracle: `v5o-${interval.tag}`,
    outer: MONOPOLE,
    tempC: interval.tempC,
    pressurePa: V5_PRESSURE_PA,
    sigmaInfinity: interval.sigmaInfinity,
    checks: ["S", 1, 2, 3, 7, 8],
    heldOut: probe === null,
    probe,
    nearTwin: v5ProbeRatio(V5_NEAR_TWINS[id]),
    description,
  };
}

function buildV5(): V5Roster {
  const cases: V5Case[] = [];
  for (const interval of V5_INTERVALS) cases.push(buildV5OracleCase("v5o", interval));
  cases.push(buildV5OracleCase("v5s", v5Interval("c7")));
  for (const grid of V5_GRIDS) {
    for (const interval of V5_INTERVALS) for (const facet of ["basal", "prism"] as const) cases.push(buildV5AxiCase("v5a", interval, grid, facet));
  }
  for (const grid of V5_GRIDS.slice(0, 2)) for (const facet of ["basal", "prism"] as const) cases.push(buildV5AxiCase("v5c", v5Interval("c7"), grid, facet));
  cases.push(buildV5AxiCase("v5k", v5Interval("c7"), V5_GRIDS[3] as (typeof V5_GRIDS)[number], null));
  const forecasts: V5Forecast[] = [
    {
      id: "F46",
      statement: "x_G lies in 1.0% to 3.5% and x_D in -0.5% to 1.0%",
      rule: {
        kind: "stepping",
        clauses: [
          { reading: "xG", low: 0.01, high: 0.035 },
          { reading: "xD", low: -0.005, high: 0.01 },
        ],
      },
    },
    {
      id: "F47",
      statement: "Over v5s-c7's equal-start growth, v5a-0p35-c7-basal and -prism read below 0.90, and v5a-0p04375-c7-basal and -prism 0.95 to 1.02",
      rule: {
        kind: "ratios",
        over: "stepping-equal-start",
        clauses: [
          { row: "v5a-0p35-c7-basal", below: 0.9 },
          { row: "v5a-0p35-c7-prism", below: 0.9 },
          { row: "v5a-0p04375-c7-basal", low: 0.95, high: 1.02 },
          { row: "v5a-0p04375-c7-prism", low: 0.95, high: 1.02 },
        ],
      },
    },
    {
      id: "F48",
      statement: "v5a-0p04375-c6-basal and -prism each read 1.15 to 1.20",
      rule: {
        kind: "ratios",
        over: "G",
        clauses: [
          { row: "v5a-0p04375-c6-basal", low: 1.15, high: 1.2 },
          { row: "v5a-0p04375-c6-prism", low: 1.15, high: 1.2 },
        ],
      },
    },
    {
      id: "F49",
      statement: "v5a-0p04375-a6-basal reads 1.38 to 1.44 and -prism 1.12 to 1.17",
      rule: {
        kind: "ratios",
        over: "G",
        clauses: [
          { row: "v5a-0p04375-a6-basal", low: 1.38, high: 1.44 },
          { row: "v5a-0p04375-a6-prism", low: 1.12, high: 1.17 },
        ],
      },
    },
    {
      id: "F50",
      statement: "Every V5 row takes under one hour of wall time, and the 42 under 4 core-hours, summed over the rows",
      rule: { kind: "wall-time", perRowSeconds: 3600, totalSeconds: 4 * 3600 },
    },
  ];
  return {
    cases,
    verdict: {
      marked: ["v5a-0p04375-c7-basal", "v5a-0p04375-c7-prism"],
      o3Row: "v5o-c7",
      literal: ["v5a-0p35-c7-basal", "v5a-0p35-c7-prism"],
      v6Rows: ["v5a-0p04375-c6-basal", "v5a-0p04375-c6-prism"],
      controlA: [
        { row: "v5c-0p35-c7-basal", counterpart: "v5a-0p35-c7-basal" },
        { row: "v5c-0p35-c7-prism", counterpart: "v5a-0p35-c7-prism" },
        { row: "v5c-0p175-c7-basal", counterpart: "v5a-0p175-c7-basal" },
        { row: "v5c-0p175-c7-prism", counterpart: "v5a-0p175-c7-prism" },
      ],
      controlB: { row: "v5k-0p04375-c7", counterparts: ["v5a-0p04375-c7-basal", "v5a-0p04375-c7-prism"] },
      stepping: { row: "v5s-c7", against: "v5o-c7" },
      estimateRows: ["v5a-0p04375-c7-basal", "v5a-0p04375-c7-prism"],
    },
    forecasts,
  };
}

/** The registered V5 roster: forty-two rows, item 5's rule, item 7's controls and F46-F50. */
export const V5_ROSTER: V5Roster = buildV5();
export const V5_CASES: readonly V5Case[] = V5_ROSTER.cases;

export function v5Case(id: string, roster: V5Roster = V5_ROSTER): V5Case {
  const found = roster.cases.find((row) => row.id === id);
  if (found === undefined) throw new Error(`no registered V5 row ${id}`);
  return found;
}

/**
 * V5's `rows --only` (item 9): a comma-separated list of prefixes, run in the list's order; each prefix
 * must name at least one registered row, and a row named twice runs once. Without --only, the roster's order.
 */
export function v5Selection(only: string | undefined, cases: readonly V5Case[] = V5_CASES): V5Case[] {
  if (only === undefined) return [...cases];
  const selected: V5Case[] = [];
  for (const prefix of only.split(",")) {
    if (prefix === "") throw new Error("--only takes a comma-separated list of non-empty prefixes");
    const matched = cases.filter((row) => row.id.startsWith(prefix));
    if (matched.length === 0) throw new Error(`no registered V5 row starts with "${prefix}"`);
    for (const row of matched) if (!selected.includes(row)) selected.push(row);
  }
  return selected;
}

// ---------------------------------------------------------------------------------------------
// The WP4 January roster (January protocol, registered 2026-12-01 before any January code; items 1
// and 5 to 7, with item 7's forecasts F51-F58). V4 item 4's case, unchanged: -5 C, 101325 Pa,
// sigma_inf 0.01, M1, the cylinder of radius 2 um and half-length 4 um, V4 item 2's grids (core
// 6.4 x 10.4 um, monopole at 1,200 um) at 0.4, 0.2, 0.1 and 0.05 um, every row grown to 8 s with a
// 4 s readout. The candidates are jat-<h> (`all-top`) and jsl-<h> (`slope`, R_w 0.4 um), eight
// rows; the controls are V4's twelve rows v4t-, v4u- and v4k-<h>, rerun at January's commit by
// `rows --set v4` (V4's roster and producer, unchanged). Named now and run only on their trigger:
// the floor arm jaf-<h> (not built) and the second window jsw-<h> (slope at R_w 0.8 um). Its own
// types: the earlier rosters are unchanged. Numerics and development evidence only: no physical or
// validation claim.

export const JAN_LABEL = "numerics verification: WP4 axisymmetric reference solver, January" as const;
export const JAN_CLAIM_BOUNDARY =
  "Numerics and development evidence about two lattice rules for stepped surfaces on one case (decision 0063 item 3; " +
  "WP4 January protocol, registered 2026-12-01): grid agreement of each rule at one temperature and one far field, " +
  "not an error against a reference and not a mechanism. No physical claim, no validation claim, no test hook; " +
  "probe values are scratch values, not solver results. A rule that converges is a numerical finding for G6.";

/** Check 13: at 8 s every filled or partly filled cell lies 2 um inside the uniform core, on every candidate and conditional row. */
export const JAN_CORE_MARGIN_M = 2e-6;
/** Item 6: the converged test's fraction, "under 5% of its 0.05 um value" (strict), and the labels' "5% or more" (inclusive). */
export const JAN_CONVERGENCE_FRACTION = 0.05;
/** Item 6: a slope facing cell is a facet-law cell when its g is under 0.1. */
export const JAN_FACET_LAW_G = 0.1;
/** Item 6: g by facing in bins from 0, 0.01, 0.1, 0.5, 0.9 and 0.99 (lower edges; the last bin is [0.99, 1]). */
export const JAN_G_BIN_EDGES: readonly number[] = [0, 0.01, 0.1, 0.5, 0.9, 0.99];
/** Item 6: the readings' window and the precondition's, 4 to 8 s. */
export const JAN_WINDOW_FROM_S = 4;
export const JAN_WINDOW_TO_S = 8;
/** Item 7: a difference above 1e-6 relative from the probe is diagnosed before the table is read. */
export const JAN_PROBE_DIAGNOSE_RELATIVE = 1e-6;

/** Item 1's arms: all-top, slope at R_w 0.4 um, and the second window's slope at 0.8 um. */
export const JAN_ALL_TOP_ARM: AxiArm = { kind: "all-top", set: "M1" };
export const JAN_SLOPE_ARM: AxiArm = { kind: "slope", set: "M1", tiltWindowM: 4e-7 };
export const JAN_SECOND_WINDOW_ARM: AxiArm = { kind: "slope", set: "M1", tiltWindowM: 8e-7 };
/** Item 5's floor arm, named and built only on its trigger (it is not built): all-top with a floor over 0.8 um near step ends. */
export interface JanFloorArm {
  readonly kind: "all-top-floor";
  readonly set: "M1";
  readonly floorLengthM: number;
}
export const JAN_FLOOR_ARM: JanFloorArm = { kind: "all-top-floor", set: "M1", floorLengthM: 8e-7 };

export type JanFamily = "jat" | "jsl" | "jaf" | "jsw";
/** Item 6's measures: V4 item 5's, with H0 - 4 um beside L - 4 um and R0 - 2 um. */
export type JanMeasure = V4Measure | "H0-4um";

export interface JanCase {
  readonly id: string;
  readonly set: "jan";
  readonly family: JanFamily;
  /** Item 5: the eight candidate rows, and the conditional rows named now. */
  readonly role: "candidate" | "conditional";
  readonly cellTag: V4CellTag;
  /** Uniform core cell size h, metres. */
  readonly cellSizeM: number;
  /** The solver's arm; the floor arm's is named but not built. */
  readonly arm: AxiArm | JanFloorArm;
  /** False for the floor arm, whose arm is built only on its trigger. */
  readonly built: boolean;
  /** V4 item 2's grid: the core in cells and the outer extent. */
  readonly grid: {
    readonly coreCellsR: number;
    readonly coreCellsZ: number;
    readonly extentRM: number;
    readonly extentZM: number;
  };
  readonly coreRM: number;
  readonly coreZM: number;
  /** V4 item 2, "Start": the cylinder, in core cells (the harness's disc body, strict <). */
  readonly body: Extract<AxiNominalBody, { readonly kind: "disc" }>;
  readonly outer: AxiOuter;
  readonly endTimeS: number;
  readonly readoutTimesS: readonly number[];
  /** Slope arms: K = floor(R_w / h + 1e-9), the window's reach in cells; null otherwise. */
  readonly windowCells: number | null;
  /** Check 13's margin, metres. */
  readonly coreMarginM: number;
  /** Item 8's checks for this row (9 and 11 are checks of the package and of the table). */
  readonly checks: readonly number[];
  /** Item 7: the committed probe record this row is compared with bit for bit; null for a row with no scratch counterpart. */
  readonly probe: null | { readonly file: string };
  /** True for a row no scratch run has seen (the two 0.05 um candidates, and conditional rows without a probe record). */
  readonly heldOut: boolean;
  /** A conditional row's trigger (item 5); null on a candidate row. */
  readonly trigger: null | "floor" | "second-window";
  readonly description: string;
}

/** A ladder: one rule's rows from the coarsest grid to the finest (item 6 reads its two finest). */
export interface JanLadder {
  readonly name: string;
  readonly family: string;
  /** "rerun": a January candidate ladder rerun at the corner-cell follow-up's commit (its item 5). */
  readonly role: "candidate" | "conditional" | "control" | "rerun";
  readonly ids: readonly string[];
}

export type JanForecastRule =
  /** F51, F53: the measure's pair between two rows differs by the fraction or more (inclusive). */
  | { readonly kind: "pair-at-least"; readonly fine: string; readonly coarse: string; readonly measure: JanMeasure; readonly fraction: number }
  /** F52, F54: each measure's pair (fine - coarse) / fine at the end time in an inclusive range. */
  | { readonly kind: "pair-ranges"; readonly fine: string; readonly coarse: string; readonly ranges: ReadonlyArray<{ readonly measure: JanMeasure; readonly low: number; readonly high: number }> }
  /** F55: facet-law cells over facing cells, as the ratio of their time-weighted means over the window, in an inclusive range. */
  | { readonly kind: "facet-law-share"; readonly row: string; readonly fromS: number; readonly toS: number; readonly low: number; readonly high: number }
  /** F56: each row's rim-top width in metres, time-weighted over the window, in an inclusive range. */
  | { readonly kind: "rim-width"; readonly fromS: number; readonly toS: number; readonly clauses: ReadonlyArray<{ readonly row: string; readonly low: number; readonly high: number }> }
  /** F57: neither conditional arm's trigger fires. */
  | { readonly kind: "untriggered" }
  /** F58: every registered row under the per-row wall time (strict), and the rows' sum under the total (strict). */
  | { readonly kind: "wall-time"; readonly perRowSeconds: number; readonly totalSeconds: number };

export interface JanForecast {
  readonly id: string;
  readonly statement: string;
  readonly rule: JanForecastRule;
}

export interface JanRoster {
  /** The eight candidate rows (item 5). */
  readonly cases: readonly JanCase[];
  /** The conditional rows named now (item 5): the floor arm and the second window. */
  readonly conditional: readonly JanCase[];
  /** The twelve control rows, V4's own cases, rerun by `rows --set v4` (item 5). */
  readonly controls: readonly V4Case[];
  /** Coarse to fine: the candidates (all-top, slope), the conditional arms (floor, second window) and the controls (v4t, v4u, v4k). */
  readonly ladders: { readonly candidates: readonly JanLadder[]; readonly conditional: readonly JanLadder[]; readonly controls: readonly JanLadder[] };
  /** Item 6: the converged test, its labels and the precondition. */
  readonly g5: {
    readonly endTimeS: number;
    readonly readoutTimeS: number;
    readonly measures: readonly JanMeasure[];
    readonly growthMeasures: readonly JanMeasure[];
    readonly fraction: number;
    /** The slope ladder and its second window: "depends on R_w" when the second window's finest row differs from the slope's at the end time by 5% or more. */
    readonly secondWindow: { readonly ladder: string; readonly against: string; readonly measures: readonly JanMeasure[]; readonly fraction: number };
  };
  /** Item 6, "Isolation reading": the all-top ladder against the v4t and v4u ladders, on three measures' finest pairs at the end time. */
  readonly isolation: { readonly candidate: string; readonly like: readonly [string, string]; readonly measures: readonly JanMeasure[] };
  /** Item 5's triggers. */
  readonly triggers: {
    /** The floor arm: a candidate whose finest pairs at the end time have L - 4 um under 5%, D and H0 - 4 um at 5% or more in magnitude. */
    readonly floor: {
      readonly ladder: string;
      readonly candidates: readonly string[];
      readonly under: readonly JanMeasure[];
      readonly atLeast: readonly JanMeasure[];
      readonly fraction: number;
    };
    /** The second window: slope reads "converged". */
    readonly secondWindow: { readonly ladder: string; readonly candidate: string };
  };
  /** V4 item 6's control clause on v4k, reported through check 11: L, R0, L - 4 um and R0 - 2 um under 5% between the two finest. */
  readonly controlClause: { readonly fine: string; readonly coarse: string; readonly measures: readonly JanMeasure[]; readonly fraction: number };
  readonly forecasts: readonly JanForecast[];
}

/** The committed probe records of item 7: probe/runs/at-<h>.json and sl-<h>.json at 0.4 to 0.1 um, sl-rw0p8-<h>.json for jsw at 0.2 and 0.1 um. */
const JAN_PROBE_RUNS = "evidence/phase10-axisymmetric-jan/probe/runs";
const JAN_PROBE_FILES: Readonly<Record<string, string>> = {
  "jat-0p4": `${JAN_PROBE_RUNS}/at-0p4.json`,
  "jat-0p2": `${JAN_PROBE_RUNS}/at-0p2.json`,
  "jat-0p1": `${JAN_PROBE_RUNS}/at-0p1.json`,
  "jsl-0p4": `${JAN_PROBE_RUNS}/sl-0p4.json`,
  "jsl-0p2": `${JAN_PROBE_RUNS}/sl-0p2.json`,
  "jsl-0p1": `${JAN_PROBE_RUNS}/sl-0p1.json`,
  "jsw-0p2": `${JAN_PROBE_RUNS}/sl-rw0p8-0p2.json`,
  "jsw-0p1": `${JAN_PROBE_RUNS}/sl-rw0p8-0p1.json`,
};

const JAN_FAMILY: Readonly<Record<JanFamily, { readonly role: JanCase["role"]; readonly arm: AxiArm | JanFloorArm; readonly trigger: JanCase["trigger"]; readonly description: string }>> = {
  jat: {
    role: "candidate",
    arm: JAN_ALL_TOP_ARM,
    trigger: null,
    description: "all-top (candidate 1): every run a top terrace; facing cells their facing's M1 law with F = 1, kink and concave cells one with the window F",
  },
  jsl: {
    role: "candidate",
    arm: JAN_SLOPE_ARM,
    trigger: null,
    description: "slope (candidate 2), R_w 0.4 um: facing cells g + (1 - g) alphaHK_facet(s) with the window F, g from the tilt; kink and concave cells one",
  },
  jaf: {
    role: "conditional",
    arm: JAN_FLOOR_ARM,
    trigger: "floor",
    description: "the floor arm (conditional, not built): all-top with b = b1 + b2 - b1 b2 near step ends, b_end = exp(-d / 0.8 um)",
  },
  jsw: {
    role: "conditional",
    arm: JAN_SECOND_WINDOW_ARM,
    trigger: "second-window",
    description: "the second window (conditional): slope at R_w 0.8 um",
  },
};

function buildJanCase(family: JanFamily, cell: { readonly tag: V4CellTag; readonly cellSizeM: number }): JanCase {
  const id = `${family}-${cell.tag}`;
  const h = cell.cellSizeM;
  const spec = JAN_FAMILY[family];
  const arm = spec.arm;
  const probeFile = JAN_PROBE_FILES[id];
  return {
    id,
    set: "jan",
    family,
    role: spec.role,
    cellTag: cell.tag,
    cellSizeM: h,
    arm,
    built: arm.kind !== "all-top-floor",
    grid: { coreCellsR: v4WholeCells(V4_CORE_R_M, h), coreCellsZ: v4WholeCells(V4_CORE_Z_M, h), extentRM: V4_EXTENT_M, extentZM: V4_EXTENT_M },
    coreRM: V4_CORE_R_M,
    coreZM: V4_CORE_Z_M,
    body: { kind: "disc", radiusCells: v4WholeCells(V4_START_RADIUS_M, h), halfThicknessCells: v4WholeCells(V4_START_HALF_LENGTH_M, h) },
    outer: MONOPOLE,
    endTimeS: V4_END_TIME_S,
    readoutTimesS: V4_READOUT_TIMES_S,
    windowCells: arm.kind === "slope" ? Math.floor(arm.tiltWindowM / h + 1e-9) : null,
    coreMarginM: JAN_CORE_MARGIN_M,
    checks: [1, 2, 3, 5, 7, 8, 12, 13],
    probe: probeFile === undefined ? null : { file: probeFile },
    heldOut: probeFile === undefined,
    trigger: spec.trigger,
    description: `${spec.description}; h ${cell.tag.replace("p", ".")} um; start cylinder r 2 um, half-length 4 um; to 8 s with a 4 s readout`,
  };
}

function janLadder(name: string, family: string, role: JanLadder["role"]): JanLadder {
  return { name, family, role, ids: V4_CELL_SIZES.map((cell) => `${family}-${cell.tag}`) };
}

function buildJan(): JanRoster {
  const cases = (["jat", "jsl"] as const).flatMap((family) => V4_CELL_SIZES.map((cell) => buildJanCase(family, cell)));
  const conditional = (["jaf", "jsw"] as const).flatMap((family) => V4_CELL_SIZES.map((cell) => buildJanCase(family, cell)));
  const controls = (["v4t", "v4u", "v4k"] as const).flatMap((family) => V4_CELL_SIZES.map((cell) => v4Case(`${family}-${cell.tag}`)));
  const forecasts: JanForecast[] = [
    {
      id: "F51",
      statement: "all-top reads \"not converged\": its D pair between 0.1 and 0.05 um at 8 s is 5% or more",
      rule: { kind: "pair-at-least", fine: "jat-0p05", coarse: "jat-0p1", measure: "D", fraction: 0.05 },
    },
    {
      id: "F52",
      statement: "jat-0p05: D pair 12% to 20%, L - 4 um pair 10% to 18%, H0 - 4 um pair -12% to -1%",
      rule: {
        kind: "pair-ranges",
        fine: "jat-0p05",
        coarse: "jat-0p1",
        ranges: [
          { measure: "D", low: 0.12, high: 0.2 },
          { measure: "L-4um", low: 0.1, high: 0.18 },
          { measure: "H0-4um", low: -0.12, high: -0.01 },
        ],
      },
    },
    {
      id: "F53",
      statement: "slope reads \"not converged\": its D pair is 5% or more",
      rule: { kind: "pair-at-least", fine: "jsl-0p05", coarse: "jsl-0p1", measure: "D", fraction: 0.05 },
    },
    {
      id: "F54",
      statement: "jsl-0p05: D pair 10% to 45%, L - 4 um pair 8% to 35%, H0 - 4 um pair -12% to -2%",
      rule: {
        kind: "pair-ranges",
        fine: "jsl-0p05",
        coarse: "jsl-0p1",
        ranges: [
          { measure: "D", low: 0.1, high: 0.45 },
          { measure: "L-4um", low: 0.08, high: 0.35 },
          { measure: "H0-4um", low: -0.12, high: -0.02 },
        ],
      },
    },
    {
      id: "F55",
      statement: "jsl-0p05's facet-law cells, time-weighted over 4 to 8 s, are 1% to 15% of its facing cells, as the ratio of the two time-weighted means",
      rule: { kind: "facet-law-share", row: "jsl-0p05", fromS: JAN_WINDOW_FROM_S, toS: JAN_WINDOW_TO_S, low: 0.01, high: 0.15 },
    },
    {
      id: "F56",
      statement: "The rim top's width at 0.05 um, time-weighted over 4 to 8 s: jat 0.15 to 0.25 um, jsl 0.20 to 0.60 um",
      rule: {
        kind: "rim-width",
        fromS: JAN_WINDOW_FROM_S,
        toS: JAN_WINDOW_TO_S,
        clauses: [
          { row: "jat-0p05", low: 0.15e-6, high: 0.25e-6 },
          { row: "jsl-0p05", low: 0.2e-6, high: 0.6e-6 },
        ],
      },
    },
    { id: "F57", statement: "Neither conditional arm is triggered", rule: { kind: "untriggered" } },
    {
      id: "F58",
      statement: "Every registered row takes under one hour, and the twenty under 3.5 core-hours",
      rule: { kind: "wall-time", perRowSeconds: 3600, totalSeconds: 3.5 * 3600 },
    },
  ];
  return {
    cases,
    conditional,
    controls,
    ladders: {
      candidates: [janLadder("all-top", "jat", "candidate"), janLadder("slope", "jsl", "candidate")],
      conditional: [janLadder("floor arm", "jaf", "conditional"), janLadder("second window", "jsw", "conditional")],
      controls: [janLadder("top-terrace (v4t)", "v4t", "control"), janLadder("uniform-facet (v4u)", "v4u", "control"), janLadder("constant (v4k)", "v4k", "control")],
    },
    g5: {
      endTimeS: V4_END_TIME_S,
      readoutTimeS: V4_READOUT_TIMES_S[0] as number,
      measures: ["L", "R0", "D"],
      growthMeasures: ["L-4um", "R0-2um", "H0-4um"],
      fraction: JAN_CONVERGENCE_FRACTION,
      secondWindow: { ladder: "second window", against: "jsl-0p05", measures: ["L", "R0", "D"], fraction: JAN_CONVERGENCE_FRACTION },
    },
    isolation: { candidate: "all-top", like: ["top-terrace (v4t)", "uniform-facet (v4u)"], measures: ["D", "L-4um", "H0-4um"] },
    triggers: {
      floor: { ladder: "floor arm", candidates: ["all-top", "slope"], under: ["L-4um"], atLeast: ["D", "H0-4um"], fraction: JAN_CONVERGENCE_FRACTION },
      secondWindow: { ladder: "second window", candidate: "slope" },
    },
    controlClause: { fine: "v4k-0p05", coarse: "v4k-0p1", measures: ["L", "R0", "L-4um", "R0-2um"], fraction: JAN_CONVERGENCE_FRACTION },
    forecasts,
  };
}

/** The registered January roster: eight candidate rows, the conditional rows named now, the twelve controls, item 6's rules and F51-F58. */
export const JAN_ROSTER: JanRoster = buildJan();
export const JAN_CASES: readonly JanCase[] = JAN_ROSTER.cases;

export function janCase(id: string, roster: JanRoster = JAN_ROSTER): JanCase {
  const found = [...roster.cases, ...roster.conditional].find((row) => row.id === id);
  if (found === undefined) throw new Error(`no registered or conditional January row ${id}`);
  return found;
}

/**
 * January's `rows --only` (item 10): a comma-separated list of prefixes, run in the list's order. A
 * prefix names candidate rows (jat, jsl); a conditional row runs only when its prefix starts with its
 * own family (jsw-..., after its trigger and a dated plan entry, item 5), never under a shorter prefix;
 * the floor arm (jaf) is refused by name, since its arm is built only on its trigger; the controls run
 * under `rows --set v4`. Each prefix must name at least one row, and a row named twice runs once.
 * Without --only, the eight candidate rows in the roster's order.
 */
export function janSelection(only: string | undefined, roster: JanRoster = JAN_ROSTER): JanCase[] {
  if (only === undefined) return [...roster.cases];
  const selected: JanCase[] = [];
  for (const prefix of only.split(",")) {
    if (prefix === "") throw new Error("--only takes a comma-separated list of non-empty prefixes");
    const conditional = roster.conditional.filter((row) => prefix.startsWith(row.family) && row.id.startsWith(prefix));
    const unbuilt = conditional.filter((row) => !row.built);
    if (unbuilt.length > 0) {
      throw new Error(`${unbuilt.map((row) => row.id).join(", ")}: the floor arm (${JAN_FLOOR_ARM.kind}) is built only on its trigger (January item 5); it is not built`);
    }
    const matched = [...roster.cases.filter((row) => row.id.startsWith(prefix)), ...conditional];
    if (matched.length === 0) {
      const control = roster.controls.some((row) => row.id.startsWith(prefix));
      throw new Error(control ? `"${prefix}" names a control row, which runs under rows --set v4 (January item 5)` : `no registered January row starts with "${prefix}"`);
    }
    for (const row of matched) if (!selected.includes(row)) selected.push(row);
  }
  return selected;
}

// ---------------------------------------------------------------------------------------------
// The WP4 follow-up protocol on corner cells (registered 2026-12-05, before any follow-up code; items
// 1 and 5 to 10). January item 5's case, unchanged: -5 C, 101325 Pa, sigma_inf 0.01, M1, the cylinder
// of radius 2 um and half-length 4 um, V4 item 2's grids at 0.4, 0.2, 0.1 and 0.05 um, every row grown
// to 8 s with a 4 s readout. The candidate is fcb-<h> (corner-basal: all-top with core's M1 basal law
// on kink and concave cells, their window F kept), four rows, fcb-0p05 held out until the registration
// was committed. The reruns at the follow-up's commit are January's eight candidate rows (jat-<h>,
// jsl-<h>; rows --set jan) and V4's twelve control rows (v4t-, v4u-, v4k-<h>; rows --set v4), each
// read through check 11 against the committed digests. No conditional arm (item 5). Its own types: the
// earlier rosters are unchanged. Numerics and development evidence only: no physical or validation
// claim.

export const CORNER_LABEL = "numerics verification: WP4 axisymmetric reference solver, corner-cell follow-up" as const;
export const CORNER_CLAIM_BOUNDARY =
  "Numerics and development evidence about one lattice rule for stepped surfaces on one case (decision 0063 item 3; " +
  "WP4 follow-up protocol on corner cells, registered 2026-12-05): grid agreement of corner-basal at one temperature and one far field, " +
  "not an error against a reference and not a mechanism. Core's M1 basal law on kink and concave cells is the plan's isolation device, " +
  "not a sourced law for kink or concave sites, and the isolation reading is the effect of one matched code change in this implementation. " +
  "No physical claim, no validation claim, no test hook; probe values are scratch values, not solver results. A rule that converges is a numerical finding for G6.";

/** Item 1's arm: corner-basal, set M1 and nothing else. */
export const CORNER_BASAL_ARM: AxiArm = { kind: "corner-basal", set: "M1" };
/** Check 13 (item 8): January's 2 um in r and z on fcb rows. */
export const CORNER_CORE_MARGIN_M = 2e-6;
/** Item 7: a difference above 1e-6 relative from the probe, or any digest difference, is diagnosed before the table is read. */
export const CORNER_PROBE_DIAGNOSE_RELATIVE = 1e-6;

export interface CornerCase {
  readonly id: string;
  readonly set: "corner";
  readonly family: "fcb";
  /** Item 5: the four candidate rows. */
  readonly role: "candidate";
  readonly cellTag: V4CellTag;
  /** Uniform core cell size h, metres. */
  readonly cellSizeM: number;
  readonly arm: AxiArm;
  /** V4 item 2's grid: the core in cells and the outer extent. */
  readonly grid: {
    readonly coreCellsR: number;
    readonly coreCellsZ: number;
    readonly extentRM: number;
    readonly extentZM: number;
  };
  readonly coreRM: number;
  readonly coreZM: number;
  /** V4 item 2, "Start": the cylinder, in core cells (the harness's disc body, strict <). */
  readonly body: Extract<AxiNominalBody, { readonly kind: "disc" }>;
  readonly outer: AxiOuter;
  readonly endTimeS: number;
  readonly readoutTimesS: readonly number[];
  /** Check 13's margin, metres. */
  readonly coreMarginM: number;
  /** Item 8's checks for this row (January item 8's, corner-basal in place of all-top; 9 and 11 are checks of the package and of the table). */
  readonly checks: readonly number[];
  /** Item 7: the committed probe record this row is compared with bit for bit (it carries a jat id and the all-top arm); null at 0.05 um. */
  readonly probe: null | { readonly file: string };
  /** True for fcb-0p05, which no scratch run has seen. */
  readonly heldOut: boolean;
  readonly description: string;
}

/** Item 6, "Isolation reading": the candidate ladder, its two comparators (all-top, then uniform-facet) and the three measures, with the names the reading calls. */
export interface CornerIsolationRule {
  readonly candidate: string;
  readonly like: readonly [string, string];
  readonly names: readonly [string, string];
  readonly measures: readonly JanMeasure[];
}

/** Item 7's forecasts F59-F63, marked by January item 7's rule: a row counts only when every growth solve it reports converged. */
export type CornerForecastRule =
  /** F59, as January's F51: the measure's pair between two rows differs by the fraction or more (inclusive). */
  | Extract<JanForecastRule, { readonly kind: "pair-at-least" }>
  /** F60, as January's F52: each measure's pair (fine - coarse) / fine at the end time in an inclusive range. */
  | Extract<JanForecastRule, { readonly kind: "pair-ranges" }>
  /** F61: the isolation reading (item 6) is the one named; not scored when the isolation is not read. */
  | { readonly kind: "isolation"; readonly reading: "like all-top" | "like uniform-facet" | "mixed" }
  /**
   * F62, on one row: no concave cell at any solve; a kink cell at every solve starting in the window
   * (the precondition's count); the kink cells' time-weighted mean over the window in an inclusive range.
   */
  | { readonly kind: "kink-cells"; readonly row: string; readonly fromS: number; readonly toS: number; readonly low: number; readonly high: number }
  /** F63, as January's F58: every registered row under the per-row wall time (strict), and the rows' sum under the total (strict). */
  | Extract<JanForecastRule, { readonly kind: "wall-time" }>;

export interface CornerForecast {
  readonly id: string;
  readonly statement: string;
  readonly rule: CornerForecastRule;
}

export interface CornerRoster {
  /** The four candidate rows (item 5). */
  readonly cases: readonly CornerCase[];
  /** January's eight candidate rows, January's own cases, rerun by `rows --set jan` (item 5). */
  readonly reruns: readonly JanCase[];
  /** V4's twelve control rows, V4's own cases, rerun by `rows --set v4` (item 5). */
  readonly controls: readonly V4Case[];
  /** Coarse to fine: the candidate (corner-basal), the January reruns (all-top, slope) and the controls (v4t, v4u, v4k). */
  readonly ladders: { readonly candidate: JanLadder; readonly reruns: readonly JanLadder[]; readonly controls: readonly JanLadder[] };
  /** Item 6: January item 6's converged test and labels, unchanged (slope's second window is January's and is not read here). */
  readonly g6: JanRoster["g5"];
  readonly isolation: CornerIsolationRule;
  /** V4 item 6's control clause on v4k, reported through check 11. */
  readonly controlClause: JanRoster["controlClause"];
  /** Item 7's forecasts, F59-F63. */
  readonly forecasts: readonly CornerForecast[];
}

/** Item 7's committed probe records: probe/corner-basal/jat-<h>.row.json at 0.4 to 0.1 um, records of the probe's corner-basal under the jat ids. */
const CORNER_PROBE_DIR = "evidence/phase10-axisymmetric-corner/probe/corner-basal";
const CORNER_PROBE_FILES: Readonly<Record<string, string>> = {
  "fcb-0p4": `${CORNER_PROBE_DIR}/jat-0p4.row.json`,
  "fcb-0p2": `${CORNER_PROBE_DIR}/jat-0p2.row.json`,
  "fcb-0p1": `${CORNER_PROBE_DIR}/jat-0p1.row.json`,
};

function buildCornerCase(cell: { readonly tag: V4CellTag; readonly cellSizeM: number }): CornerCase {
  const id = `fcb-${cell.tag}`;
  const h = cell.cellSizeM;
  const probeFile = CORNER_PROBE_FILES[id];
  return {
    id,
    set: "corner",
    family: "fcb",
    role: "candidate",
    cellTag: cell.tag,
    cellSizeM: h,
    arm: CORNER_BASAL_ARM,
    grid: { coreCellsR: v4WholeCells(V4_CORE_R_M, h), coreCellsZ: v4WholeCells(V4_CORE_Z_M, h), extentRM: V4_EXTENT_M, extentZM: V4_EXTENT_M },
    coreRM: V4_CORE_R_M,
    coreZM: V4_CORE_Z_M,
    body: { kind: "disc", radiusCells: v4WholeCells(V4_START_RADIUS_M, h), halfThicknessCells: v4WholeCells(V4_START_HALF_LENGTH_M, h) },
    outer: MONOPOLE,
    endTimeS: V4_END_TIME_S,
    readoutTimesS: V4_READOUT_TIMES_S,
    coreMarginM: CORNER_CORE_MARGIN_M,
    checks: [1, 2, 3, 5, 7, 8, 12, 13],
    probe: probeFile === undefined ? null : { file: probeFile },
    heldOut: probeFile === undefined,
    description:
      "corner-basal (the candidate): all-top, except that kink and concave cells take core's M1 basal law at their own surface value with the window F; " +
      `facing cells their facing's M1 law with F = 1; h ${cell.tag.replace("p", ".")} um; start cylinder r 2 um, half-length 4 um; to 8 s with a 4 s readout`,
  };
}

function buildCorner(): CornerRoster {
  const cases = V4_CELL_SIZES.map((cell) => buildCornerCase(cell));
  const reruns = JAN_ROSTER.cases;
  const controls = JAN_ROSTER.controls;
  const forecasts: CornerForecast[] = [
    {
      id: "F59",
      statement: "corner-basal reads \"not converged\": its D pair between 0.1 and 0.05 um at 8 s is 5% or more",
      rule: { kind: "pair-at-least", fine: "fcb-0p05", coarse: "fcb-0p1", measure: "D", fraction: 0.05 },
    },
    {
      id: "F60",
      statement: "fcb-0p05's pairs at 8 s: D 10% to 30%, L - 4 um 8% to 24%, H0 - 4 um -12% to -3%",
      rule: {
        kind: "pair-ranges",
        fine: "fcb-0p05",
        coarse: "fcb-0p1",
        ranges: [
          { measure: "D", low: 0.1, high: 0.3 },
          { measure: "L-4um", low: 0.08, high: 0.24 },
          { measure: "H0-4um", low: -0.12, high: -0.03 },
        ],
      },
    },
    { id: "F61", statement: "The isolation reading is \"like all-top\"", rule: { kind: "isolation", reading: "like all-top" } },
    {
      id: "F62",
      statement: "fcb-0p05: no concave cell at any solve, a kink cell at every solve between 4 and 8 s, and 15 to 40 kink cells a solve, time-weighted over 4 to 8 s",
      rule: { kind: "kink-cells", row: "fcb-0p05", fromS: JAN_WINDOW_FROM_S, toS: JAN_WINDOW_TO_S, low: 15, high: 40 },
    },
    {
      id: "F63",
      statement: "Every registered follow-up row takes under one hour, and the twenty-four under 4 core-hours",
      rule: { kind: "wall-time", perRowSeconds: 3600, totalSeconds: 4 * 3600 },
    },
  ];
  return {
    cases,
    reruns,
    controls,
    ladders: {
      candidate: janLadder("corner-basal", "fcb", "candidate"),
      reruns: [janLadder("all-top", "jat", "rerun"), janLadder("slope", "jsl", "rerun")],
      controls: [janLadder("top-terrace (v4t)", "v4t", "control"), janLadder("uniform-facet (v4u)", "v4u", "control"), janLadder("constant (v4k)", "v4k", "control")],
    },
    g6: JAN_ROSTER.g5,
    isolation: { candidate: "corner-basal", like: ["all-top", "uniform-facet (v4u)"], names: ["all-top", "uniform-facet"], measures: ["D", "L-4um", "H0-4um"] },
    controlClause: JAN_ROSTER.controlClause,
    forecasts,
  };
}

/** The registered follow-up roster: four candidate rows, January's eight and V4's twelve reruns, item 6's rules and F59-F63. */
export const CORNER_ROSTER: CornerRoster = buildCorner();
export const CORNER_CASES: readonly CornerCase[] = CORNER_ROSTER.cases;

export function cornerCase(id: string, roster: CornerRoster = CORNER_ROSTER): CornerCase {
  const found = roster.cases.find((row) => row.id === id);
  if (found === undefined) throw new Error(`no registered corner-basal row ${id}`);
  return found;
}

/**
 * The follow-up's `rows --only` (item 10): a comma-separated list of prefixes, run in the list's order.
 * A prefix names fcb rows only; one naming a January row (rerun by rows --set jan) or a V4 control
 * (rerun by rows --set v4) is refused by name, as is any other. Each prefix must name at least one
 * row, and a row named twice runs once. Without --only, the four fcb rows in the roster's order.
 */
export function cornerSelection(only: string | undefined, roster: CornerRoster = CORNER_ROSTER): CornerCase[] {
  if (only === undefined) return [...roster.cases];
  const selected: CornerCase[] = [];
  for (const prefix of only.split(",")) {
    if (prefix === "") throw new Error("--only takes a comma-separated list of non-empty prefixes");
    const matched = roster.cases.filter((row) => row.id.startsWith(prefix));
    if (matched.length === 0) {
      const january = roster.reruns.filter((row) => row.id.startsWith(prefix)).map((row) => row.id);
      const control = roster.controls.filter((row) => row.id.startsWith(prefix)).map((row) => row.id);
      if (january.length > 0) throw new Error(`"${prefix}" names January's row(s) ${january.join(", ")}, which rerun under rows --set jan (follow-up item 5); rows --set corner runs fcb rows only`);
      if (control.length > 0) throw new Error(`"${prefix}" names V4's control row(s) ${control.join(", ")}, which rerun under rows --set v4 (follow-up item 5); rows --set corner runs fcb rows only`);
      throw new Error(`no registered corner-basal row starts with "${prefix}"`);
    }
    for (const row of matched) if (!selected.includes(row)) selected.push(row);
  }
  return selected;
}

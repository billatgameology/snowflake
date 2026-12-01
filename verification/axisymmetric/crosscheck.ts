// Numerics verification only (decision 0063 item 3): item 3 of the WP4 V5 protocol (registered
// 2026-12-01, before any V5 code) for the producers: the interval, the start rule with the top-up
// fill and its refusal, the grid sizing, the growth through solver-axi's end-time entry with the start
// fill, the ratio and the readings over G, D and P, and v5s-c7's equal-start and fixed-time readings
// (probe/compare.mts lines 47-122 and 173-182; probe/v5lib.mts lines 449-504; probe/oraclecmp.mts
// lines 9-35).
//
// The table does not import this module: checks.ts holds the table's own copy of item 3, which reads
// records and events only (Rule 9). The two copies are written from the protocol's text separately;
// the tests read both on constructed records.
//
//  - Interval: t1 and t2 are the start times of the first records whose geometric mass reaches the
//    two thresholds, m1 and m2 the masses there at (sqrt(3)/2) dx^3 per site; G = m2 - m1; D the
//    change in 19 + fillLedger + saturationClippedFill and P the change in fillLedger between the two
//    starts, times the site volume; m^3 for the whole crystal.
//  - Start: from t1's record, c = zLayers dx/2, R_eq = sqrt(nCentral (sqrt(3)/2) dx^2 / pi), k = c/R_eq,
//    R = cbrt(m1/(2 pi k)), c_cyl = k R. At cell size h the top-up start is the floor(R/h + 1e-9) by
//    floor(c_cyl/h + 1e-9) whole cells of the harness disc body, plus f0 = (m1/2 - V_floor)/V_boundary
//    on each of its boundary cells (empty, with a filled face neighbour; the axis and the mirror plane
//    are not faces). An f0 outside [0, 1 - 1e-12) refuses the row. Control (a)'s centre start is the
//    cells whose centres lie inside R and c_cyl, with no fill.
//  - Grid: g = cbrt(m2/m1), endR = 1.3 g R, endC = 1.3 g c_cyl, n = max(4, ceil(max(endR, endC)/(2h))),
//    a uniform core of ceil(endR/h) + n by ceil(endC/h) + n cells, then V1-V3 item 2's stretch to
//    R_out = Z_out = 200 g max(R, c_cyl), the monopole on both outer faces.
//  - Growth: growToTime to t_end = t2 - t1 from the start fill, with V1b's uniform-facet arm (or, on
//    control (b), V1's constant arm at alphaHK 1), V1b item 3's solver and limits unchanged.
//  - Ratio: solver-axi's volume at t_end (both halves, completed plus partial) less the row's own start
//    volume, over G, unrounded; beside it the ratios over D and over P.
//  - Readings of v5s-c7: each recorded start gives a point (t, geometric mass, 19 + fillLedger +
//    saturationClippedFill); at time t the first consecutive pair with t_(k-1) <= t <= t_k is
//    interpolated linearly, weight 0 when the two times are equal; after the last recorded start there
//    is no reading. The equal start t1' is where the geometric reading equals v5o-c7's m1 by the same
//    rule on mass; x_G and x_D are v5s-c7's growth over [t1', t1' + (t2 - t1)] over v5o-c7's over
//    [t1, t2], minus one; the fixed-time reading uses v5o-c7's own t1 and t2.
//
// Readings of the text (choices where it is silent; none changes a tolerance): arithmetic follows the
// text's written order, left to right (1.3 g R is (1.3 g) R; 200 g max(R, c_cyl) is (200 g) max(...);
// 19 + fillLedger + saturationClippedFill is (19 + fillLedger) + saturationClippedFill), with dx^2 as
// dx dx; the readings of v5s-c7 are taken in sites and the growths converted with the site volume.
// The probe evaluated the same quantities in another order (R g 1.3, and 200 max(endR/1.3, endC/1.3),
// compare.mts lines 117-122): on a7 that R_out is one ulp from this one, so the a7 rows are not
// bit-identical with the probe's ratios; item 6 asks 1e-6 relative.
// The volumes are the solver's ring volumes summed in index order (rows from the mirror plane, each
// from the axis out), as the probe and the solver's ledger sum them.

import {
  crystalFaceMask,
  fillByCentre,
  growToTime,
  makeAxiGrid,
  ringVolume,
  type AxiArm,
  type AxiGrid,
  type TimedGrowthResult,
} from "@vcc/solver-axi";
import {
  V5_END_FACTOR,
  V5_EXTENT_FACTOR,
  V5_FLOOR_SLACK,
  V5_MIN_MARGIN_CELLS,
  V5_ORACLE_DX_UM,
  V5_SEED_SITES,
  V5_TOP_UP_LIMIT,
  type V5AxiCase,
} from "./cases.ts";
import { insideNominalBody } from "./shapes.ts";

/** The oracle's cell, m, and one site's volume, (sqrt(3)/2) dx^3, m^3. */
export const V5_DX_M = V5_ORACLE_DX_UM * 1e-6;
export const V5_SITE_VOLUME_M3 = (Math.sqrt(3) / 2) * V5_DX_M * V5_DX_M * V5_DX_M;

/** What item 3 reads of an oracle record (the published per-update record of oracle.ts). */
export interface V5IntervalPoint {
  readonly simTimeSeconds: number;
  readonly geometricMass: number;
  readonly attachedCount: number;
  readonly fillLedger: number;
  readonly saturationClippedFill: number;
  readonly shape: { readonly zLayers: number; readonly r: number; readonly nCentral: number };
}

export interface V5IntervalReading {
  /** The records at t1 and t2, by index. */
  readonly t1Index: number;
  readonly t2Index: number;
  readonly t1: number;
  readonly t2: number;
  /** t_end = t2 - t1. */
  readonly endTimeS: number;
  readonly m1Sites: number;
  readonly m2Sites: number;
  readonly m1M3: number;
  readonly m2M3: number;
  /** G = m2 - m1, D and P: m^3, whole crystal. */
  readonly geometricGrowthM3: number;
  readonly demandM3: number;
  readonly placedM3: number;
  /** The same in sites: m2 - m1, and the changes in the demand integral and in fillLedger. */
  readonly geometricGrowthSites: number;
  readonly demandSites: number;
  readonly placedSites: number;
  readonly t1Shape: { readonly zLayers: number; readonly r: number; readonly nCentral: number };
}

/** 19 + fillLedger + saturationClippedFill at a record, sites (the kinetic-demand integral). */
export function v5DemandSites(point: Pick<V5IntervalPoint, "fillLedger" | "saturationClippedFill">): number {
  return V5_SEED_SITES + point.fillLedger + point.saturationClippedFill;
}

/** Item 3's interval: null when a threshold is never reached. */
export function v5IntervalOf(points: readonly V5IntervalPoint[], thresholdsSites: readonly [number, number]): V5IntervalReading | null {
  const t1Index = points.findIndex((point) => point.geometricMass >= thresholdsSites[0]);
  const t2Index = points.findIndex((point) => point.geometricMass >= thresholdsSites[1]);
  if (t1Index < 0 || t2Index < 0) return null;
  const first = points[t1Index] as V5IntervalPoint;
  const second = points[t2Index] as V5IntervalPoint;
  const m1M3 = first.geometricMass * V5_SITE_VOLUME_M3;
  const m2M3 = second.geometricMass * V5_SITE_VOLUME_M3;
  const demandSites = v5DemandSites(second) - v5DemandSites(first);
  const placedSites = second.fillLedger - first.fillLedger;
  return {
    t1Index,
    t2Index,
    t1: first.simTimeSeconds,
    t2: second.simTimeSeconds,
    endTimeS: second.simTimeSeconds - first.simTimeSeconds,
    m1Sites: first.geometricMass,
    m2Sites: second.geometricMass,
    m1M3,
    m2M3,
    geometricGrowthM3: m2M3 - m1M3,
    demandM3: demandSites * V5_SITE_VOLUME_M3,
    placedM3: placedSites * V5_SITE_VOLUME_M3,
    geometricGrowthSites: second.geometricMass - first.geometricMass,
    demandSites,
    placedSites,
    t1Shape: { zLayers: first.shape.zLayers, r: first.shape.r, nCentral: first.shape.nCentral },
  };
}

/** Item 3's start cylinder: the eqarea aspect of t1's shape at the volume m1. */
export interface V5Cylinder {
  readonly c: number;
  readonly rEq: number;
  readonly k: number;
  readonly radiusM: number;
  readonly halfLengthM: number;
}

export function v5StartCylinder(t1Shape: { readonly zLayers: number; readonly nCentral: number }, m1M3: number): V5Cylinder {
  const c = (t1Shape.zLayers * V5_DX_M) / 2;
  const rEq = Math.sqrt((t1Shape.nCentral * (Math.sqrt(3) / 2) * V5_DX_M * V5_DX_M) / Math.PI);
  const k = c / rEq;
  const radiusM = Math.cbrt(m1M3 / (2 * Math.PI * k));
  return { c, rEq, k, radiusM, halfLengthM: k * radiusM };
}

/** Item 3's grid at cell size h: the core and the outer extent. */
export interface V5GridSpec {
  readonly cellSizeM: number;
  readonly coreCellsR: number;
  readonly coreCellsZ: number;
  readonly extentRM: number;
  readonly extentZM: number;
  readonly growthFactor: number;
  readonly endRM: number;
  readonly endCM: number;
  readonly marginCells: number;
}

export function v5GridSpec(cylinder: V5Cylinder, m1M3: number, m2M3: number, cellSizeM: number): V5GridSpec {
  const g = Math.cbrt(m2M3 / m1M3);
  const endR = V5_END_FACTOR * g * cylinder.radiusM;
  const endC = V5_END_FACTOR * g * cylinder.halfLengthM;
  const margin = Math.max(V5_MIN_MARGIN_CELLS, Math.ceil(Math.max(endR, endC) / (2 * cellSizeM)));
  const extent = V5_EXTENT_FACTOR * g * Math.max(cylinder.radiusM, cylinder.halfLengthM);
  return {
    cellSizeM,
    coreCellsR: Math.ceil(endR / cellSizeM) + margin,
    coreCellsZ: Math.ceil(endC / cellSizeM) + margin,
    extentRM: extent,
    extentZM: extent,
    growthFactor: g,
    endRM: endR,
    endCM: endC,
    marginCells: margin,
  };
}

/** Item 3's start on a grid: the top-up start (floor cylinder plus f0) or control (a)'s centre start. */
export interface V5Start {
  readonly rule: "top-up" | "centre";
  readonly filled: Uint8Array;
  /** The disc body's cells: floor(R/h + 1e-9) by floor(c_cyl/h + 1e-9), or R/h by c_cyl/h for the centre start. */
  readonly bodyCells: readonly [number, number];
  /** Top-up only: the boundary cells in index order, the start fill and f0; null on the centre start. */
  readonly boundary: readonly number[] | null;
  readonly initialFill: Float64Array | null;
  readonly f0: number | null;
  /** The floor's and the boundary set's half volumes (top-up), m^3; the floor's alone on the centre start. */
  readonly floorHalfM3: number;
  readonly boundaryHalfM3: number | null;
  /** An f0 outside [0, 1 - 1e-12): the row is refused before any solve. */
  readonly refusal: string | null;
}

function cellVolume(grid: AxiGrid, p: number): number {
  const i = p % grid.nr;
  const j = (p - i) / grid.nr;
  return ringVolume(grid.re[i] as number, grid.re[i + 1] as number, (grid.ze[j + 1] as number) - (grid.ze[j] as number));
}

/** The top-up start (item 3), refused when f0 lies outside [0, 1 - 1e-12). */
export function v5TopUpStart(grid: AxiGrid, cylinder: V5Cylinder, m1M3: number, rowId: string): V5Start {
  const h = grid.cellSizeM;
  const radiusCells = Math.floor(cylinder.radiusM / h + V5_FLOOR_SLACK);
  const halfThicknessCells = Math.floor(cylinder.halfLengthM / h + V5_FLOOR_SLACK);
  const body = { kind: "disc", radiusCells, halfThicknessCells } as const;
  const filled = fillByCentre(grid, (rCells, zCells) => insideNominalBody(body, rCells, zCells));
  const n = grid.nr * grid.nz;
  let floorHalf = 0;
  for (let p = 0; p < n; p++) if (filled[p] === 1) floorHalf += cellVolume(grid, p);
  const boundary: number[] = [];
  let boundaryHalf = 0;
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      if (crystalFaceMask(grid, filled, i, j) === 0) continue;
      const p = i + grid.nr * j;
      boundary.push(p);
      boundaryHalf += cellVolume(grid, p);
    }
  }
  const f0 = (m1M3 / 2 - floorHalf) / boundaryHalf;
  const refused = !(f0 >= 0 && f0 < V5_TOP_UP_LIMIT);
  const initialFill = new Float64Array(n);
  if (!refused) for (const p of boundary) initialFill[p] = f0;
  return {
    rule: "top-up",
    filled,
    bodyCells: [radiusCells, halfThicknessCells],
    boundary,
    initialFill: refused ? null : initialFill,
    f0,
    floorHalfM3: floorHalf,
    boundaryHalfM3: boundaryHalf,
    refusal: refused ? `${rowId}: the top-up fraction f0 = ${String(f0)} lies outside [0, 1 - 1e-12), so the row is refused (V5 item 3)` : null,
  };
}

/** Control (a)'s centre start: the cells whose centres lie inside R and c_cyl, with no fill. */
export function v5CentreStart(grid: AxiGrid, cylinder: V5Cylinder): V5Start {
  const h = grid.cellSizeM;
  const body = { kind: "disc", radiusCells: cylinder.radiusM / h, halfThicknessCells: cylinder.halfLengthM / h } as const;
  const filled = fillByCentre(grid, (rCells, zCells) => insideNominalBody(body, rCells, zCells));
  let floorHalf = 0;
  for (let p = 0; p < filled.length; p++) if (filled[p] === 1) floorHalf += cellVolume(grid, p);
  return {
    rule: "centre",
    filled,
    bodyCells: [body.radiusCells, body.halfThicknessCells],
    boundary: null,
    initialFill: null,
    f0: null,
    floorHalfM3: floorHalf,
    boundaryHalfM3: null,
    refusal: null,
  };
}

/** A solver-axi row's grid and start from its oracle interval (item 3). */
export interface V5AxiSetup {
  readonly interval: V5IntervalReading;
  readonly cylinder: V5Cylinder;
  readonly gridSpec: V5GridSpec;
  readonly grid: AxiGrid;
  readonly start: V5Start;
}

export function v5AxiSetup(row: Pick<V5AxiCase, "id" | "cellSizeM" | "start">, interval: V5IntervalReading): V5AxiSetup {
  const cylinder = v5StartCylinder(interval.t1Shape, interval.m1M3);
  const gridSpec = v5GridSpec(cylinder, interval.m1M3, interval.m2M3, row.cellSizeM);
  const grid = makeAxiGrid({
    cellSizeM: gridSpec.cellSizeM,
    coreCellsR: gridSpec.coreCellsR,
    coreCellsZ: gridSpec.coreCellsZ,
    extentRM: gridSpec.extentRM,
    extentZM: gridSpec.extentZM,
  });
  const start = row.start === "top-up" ? v5TopUpStart(grid, cylinder, interval.m1M3, row.id) : v5CentreStart(grid, cylinder);
  return { interval, cylinder, gridSpec, grid, start };
}

/** Grow a solver-axi row to t_end = t2 - t1 from its start (item 3, "Growth"); a refused start is never grown. */
export function v5GrowSolverAxi(row: Pick<V5AxiCase, "id" | "arm" | "outer" | "tempC" | "pressurePa" | "sigmaInfinity">, setup: V5AxiSetup): TimedGrowthResult {
  if (setup.start.refusal !== null) throw new Error(setup.start.refusal);
  const arm: AxiArm = row.arm;
  return growToTime({
    grid: setup.grid,
    filled: setup.start.filled,
    arm,
    conditions: { tempC: row.tempC, pressurePa: row.pressurePa, sigmaInfinity: row.sigmaInfinity },
    outer: row.outer,
    endTimeS: setup.interval.endTimeS,
    readoutTimesS: [],
    ...(setup.start.initialFill === null ? {} : { initialFill: setup.start.initialFill }),
  });
}

/** The volume of a state, both halves, completed plus partial: one sum in index order, then doubled. */
export function v5StateVolumeM3(grid: AxiGrid, filled: ArrayLike<number>, fill: ArrayLike<number>): number {
  let half = 0;
  for (let p = 0; p < grid.nr * grid.nz; p++) {
    if (filled[p] === 1) half += cellVolume(grid, p);
    else if ((fill[p] as number) !== 0) half += (fill[p] as number) * cellVolume(grid, p);
  }
  return 2 * half;
}

/** Item 3's ratio and the reported ratios over D and P. */
export interface V5Ratio {
  readonly startVolumeM3: number;
  readonly endVolumeM3: number;
  readonly growthM3: number;
  readonly ratio: number;
  readonly ratioOverDemand: number;
  readonly ratioOverPlaced: number;
}

/**
 * The ratio from a grown row: the row's own start volume is its ledger's, 2 (start crystal + start
 * fill); the end volume is the state at t_end, both halves, completed plus partial.
 */
export function v5RatioOf(grid: AxiGrid, result: TimedGrowthResult, interval: V5IntervalReading): V5Ratio {
  const ledger = result.ledger;
  const startVolumeM3 = 2 * (ledger.startVolumeHalfM3 + (ledger.initialFillVolumeHalfM3 ?? 0));
  const endVolumeM3 = v5StateVolumeM3(grid, result.final.filled, result.final.fill);
  const growthM3 = endVolumeM3 - startVolumeM3;
  return {
    startVolumeM3,
    endVolumeM3,
    growthM3,
    ratio: growthM3 / interval.geometricGrowthM3,
    ratioOverDemand: growthM3 / interval.demandM3,
    ratioOverPlaced: growthM3 / interval.placedM3,
  };
}

// ---------------------------------------------------------------------------------------------
// An oracle row's own readings (item 5, "Reported"): its interval, compactness, box fill at t1 and
// kinetic demand by class over its interval.

/** What the class readings need of a record beyond item 3's point. */
export interface V5ClassPoint extends V5IntervalPoint {
  readonly boundaryPixels: readonly number[];
  readonly demandRateSitesPerS: readonly number[];
  readonly demandRateTotalSitesPerS: number;
  readonly surface: { readonly deltaTimeSeconds: number | null } | null;
}

export interface V5OracleReadings {
  readonly interval: V5IntervalReading | null;
  /** c/a_c = (zLayers/2) / sqrt(r^2 + r + 1/3) over the records from t1 to t2: least, largest, and whether every one lies in [0.5, 2]. */
  readonly compactness: null | { readonly least: number; readonly largest: number; readonly records: number; readonly compact: boolean };
  /** Attached sites at t1 over zLayers (3 r^2 + 3 r + 1). */
  readonly boxFillAtT1: number | null;
  /**
   * Over [t1, t2): each class's share of the kinetic demand (sum of rate dt over the class, over the
   * total's) and its time-mean boundary pixels (sum of pixels dt over sum dt), dt each update's step.
   */
  readonly classes: null | { readonly demandShare: readonly number[]; readonly meanPixels: readonly number[]; readonly pixelShare: readonly number[] };
}

/** c/a_c of a record's shape (item 2, "Compact"). */
export function v5CompactnessOf(shape: { readonly zLayers: number; readonly r: number }): number {
  return shape.zLayers / 2 / Math.sqrt(shape.r * shape.r + shape.r + 1 / 3);
}

export function v5OracleReadings(points: readonly V5ClassPoint[], thresholdsSites: readonly [number, number], low: number, high: number): V5OracleReadings {
  const interval = v5IntervalOf(points, thresholdsSites);
  if (interval === null) return { interval, compactness: null, boxFillAtT1: null, classes: null };
  let least = Infinity;
  let largest = -Infinity;
  let compact = true;
  for (let k = interval.t1Index; k <= interval.t2Index; k++) {
    const value = v5CompactnessOf((points[k] as V5ClassPoint).shape);
    least = Math.min(least, value);
    largest = Math.max(largest, value);
    if (!(value >= low && value <= high)) compact = false;
  }
  const first = points[interval.t1Index] as V5ClassPoint;
  const r = first.shape.r;
  const boxFillAtT1 = first.attachedCount / (first.shape.zLayers * (3 * r * r + 3 * r + 1));
  const byClass = [0, 0, 0, 0];
  const pixels = [0, 0, 0, 0];
  let total = 0;
  let duration = 0;
  for (let k = interval.t1Index; k < interval.t2Index; k++) {
    const point = points[k] as V5ClassPoint;
    const dt = point.surface?.deltaTimeSeconds ?? Number.NaN;
    total += point.demandRateTotalSitesPerS * dt;
    for (let c = 0; c < 4; c++) {
      byClass[c] = (byClass[c] as number) + (point.demandRateSitesPerS[c] as number) * dt;
      pixels[c] = (pixels[c] as number) + (point.boundaryPixels[c] as number) * dt;
    }
    duration += dt;
  }
  const meanPixels = pixels.map((value) => value / duration);
  const allPixels = meanPixels.reduce((sum, value) => sum + value, 0);
  return {
    interval,
    compactness: { least, largest, records: interval.t2Index - interval.t1Index + 1, compact },
    boxFillAtT1,
    classes: { demandShare: byClass.map((value) => value / total), meanPixels, pixelShare: meanPixels.map((value) => value / allPixels) },
  };
}

// ---------------------------------------------------------------------------------------------
// The readings of v5s-c7 (item 3, probe/oraclecmp.mts lines 9-35).

/** A recorded start: (t, geometric mass, 19 + fillLedger + saturationClippedFill), sites. */
export type V5SteppingPoint = readonly [number, number, number];

export function v5SteppingPoints(points: readonly V5IntervalPoint[]): V5SteppingPoint[] {
  return points.map((point) => [point.simTimeSeconds, point.geometricMass, v5DemandSites(point)] as const);
}

/** The reading at time t: the first consecutive pair with t_(k-1) <= t <= t_k, weight 0 on equal times; null after the last start. */
export function v5ReadingAt(points: readonly V5SteppingPoint[], t: number): readonly [number, number] | null {
  for (let k = 1; k < points.length; k++) {
    const [ta, ga, da] = points[k - 1] as V5SteppingPoint;
    const [tb, gb, db] = points[k] as V5SteppingPoint;
    if (ta <= t && t <= tb) {
      const w = tb === ta ? 0 : (t - ta) / (tb - ta);
      return [ga + w * (gb - ga), da + w * (db - da)];
    }
  }
  return null;
}

/** The time at which the geometric reading equals `massSites`, by the same rule on mass; null when no pair brackets it. */
export function v5TimeAtMass(points: readonly V5SteppingPoint[], massSites: number): number | null {
  for (let k = 1; k < points.length; k++) {
    const [ta, ga] = points[k - 1] as V5SteppingPoint;
    const [tb, gb] = points[k] as V5SteppingPoint;
    if (ga <= massSites && massSites <= gb) {
      const w = gb === ga ? 0 : (massSites - ga) / (gb - ga);
      return ta + w * (tb - ta);
    }
  }
  return null;
}

export interface V5SteppingWindow {
  readonly from: number;
  readonly to: number;
  /** v5s-c7's growth in G and D over the window, sites; null when a reading is missing. */
  readonly growthSites: number | null;
  readonly demandSites: number | null;
  /** x_G and x_D: that growth over v5o-c7's over [t1, t2], minus one. */
  readonly xG: number | null;
  readonly xD: number | null;
}

export interface V5SteppingReadings {
  /** The equal start t1'; null when v5s-c7's geometric reading never equals v5o-c7's m1. */
  readonly equalStartS: number | null;
  readonly equalStart: V5SteppingWindow | null;
  readonly fixedTime: V5SteppingWindow;
}

function steppingWindow(points: readonly V5SteppingPoint[], from: number, to: number, against: V5IntervalReading): V5SteppingWindow {
  const start = v5ReadingAt(points, from);
  const end = v5ReadingAt(points, to);
  const growthSites = start === null || end === null ? null : end[0] - start[0];
  const demandSites = start === null || end === null ? null : end[1] - start[1];
  return {
    from,
    to,
    growthSites,
    demandSites,
    xG: growthSites === null ? null : growthSites / against.geometricGrowthSites - 1,
    xD: demandSites === null ? null : demandSites / against.demandSites - 1,
  };
}

/** v5s-c7's equal-start and fixed-time readings against v5o-c7's interval (item 3). */
export function v5SteppingReadings(stepping: readonly V5IntervalPoint[], against: V5IntervalReading): V5SteppingReadings {
  const points = v5SteppingPoints(stepping);
  const equalStartS = v5TimeAtMass(points, against.m1Sites);
  return {
    equalStartS,
    equalStart: equalStartS === null ? null : steppingWindow(points, equalStartS, equalStartS + against.endTimeS, against),
    fixedTime: steppingWindow(points, against.t1, against.t2, against),
  };
}

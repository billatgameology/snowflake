// Numerics verification only (decision 0063 item 3): the measures and readings of the WP4 V4
// protocol (registered 2026-12-01), item 5, computed by the harness from a state's filled cells and
// fills. The measures are the probe's (probe/summary.txt, section 1, verbatim in the protocol):
//  - "H_i is the top edge of the highest filled cell in column i, plus h times the fill of the cell
//    above it."
//  - "Half-length L = max over i of H_i (the rim, once a hollow exists)."
//  - "Hollow depth D = L - H_0, where H_0 is the axis column."
//  - "R0 is the outer edge of row 0 (the mirror plane) plus h times the fill of the cell beyond
//    it." Rmax is the largest such radius over the rows (probe/v4lib.mts, measureShape).
//  - "V is the volume of both halves, completed plus partial."
// Columns are read outward from the axis and rows upward from the mirror plane, inside the core,
// each up to the first without ice. Written in the probe's order of arithmetic (measureShape), so
// that the solver's states can be compared with the probe's records bit for bit (item 7): V is one
// sum over the cells row by row from the mirror plane, each row from the axis out, a filled cell
// adding its ring volume pi (r1^2 - r0^2) dz and a partly filled one f times it, then doubled.
//
// Also here: pairs (x_fine - x_coarse)/x_fine, increments x_fine - x_coarse, the observed order over
// three grids (log2 of the ratio of successive increments; not computed when an increment is zero or
// the two differ in sign), the growth-relative measures L - 4 um and R0 - 2 um, the rim top's
// time weighting over 4 to 8 s, law switches between consecutive solves, the one-cell rim and plate
// cells as the probe counts them, and check 13's core margin. All unrounded.
//
// Pure module: no Node APIs; nothing from solver-axi at run time.

import { JAN_G_BIN_EDGES, V4_START_HALF_LENGTH_M, V4_START_RADIUS_M, type JanMeasure, type V4Measure } from "./cases.ts";

/** What the measures read of a grid: its dimensions, core and edges (the harness's own grid). */
export interface MeasureGrid {
  readonly nr: number;
  readonly nz: number;
  readonly coreCellsR: number;
  readonly coreCellsZ: number;
  readonly cellSizeM: number;
  readonly re: ArrayLike<number>;
  readonly ze: ArrayLike<number>;
}

/** Item 5's measures of one state (half plane geometry, V of both halves). */
export interface V4Shape {
  /** L = max_i H_i, m. */
  readonly halfLengthM: number;
  /** H_0, m. */
  readonly axisHeightM: number;
  /** D = L - H_0, m. */
  readonly hollowDepthM: number;
  /** The first column with the largest H_i. */
  readonly rimColumn: number;
  /** R0 = R_j at j = 0, m. */
  readonly equatorRadiusM: number;
  /** Rmax = max_j R_j, m. */
  readonly maxRadiusM: number;
  /** V, both halves, completed plus partial, m^3. */
  readonly volumeM3: number;
  /** The columns and rows read (each up to the first without ice). */
  readonly columns: number;
  readonly rows: number;
  /** Filled cells whose two radial neighbours are empty (the axis mirrors a cell onto itself). */
  readonly oneCellRimCells: number;
  /** Filled cells whose two axial neighbours are empty (the mirror plane mirrors a cell onto itself). */
  readonly oneCellPlateCells: number;
}

export interface V4ShapeProfile extends V4Shape {
  /** H_i of each column read, and R_j of each row read, m. */
  readonly columnHeightsM: readonly number[];
  readonly rowRadiiM: readonly number[];
}

/** Item 5's measures of a state, with its H_i and R_j profiles. */
export function v4ShapeProfile(grid: MeasureGrid, occupancy: ArrayLike<number>, fill: ArrayLike<number>): V4ShapeProfile {
  const { nr, nz, re, ze } = grid;
  const h = grid.cellSizeM;
  if (occupancy.length !== nr * nz || fill.length !== nr * nz) throw new Error("V4 measures: the state does not match the grid");
  const heights: number[] = [];
  const radii: number[] = [];
  let halfLength = -Infinity;
  let rimColumn = -1;
  for (let i = 0; i < grid.coreCellsR; i++) {
    let top = -1;
    for (let j = grid.coreCellsZ - 1; j >= 0; j--) {
      if (occupancy[i + nr * j] === 1) {
        top = j;
        break;
      }
    }
    if (top < 0) break;
    const above = top + 1 < nz ? (fill[i + nr * (top + 1)] as number) : 0;
    const height = (ze[top + 1] as number) + above * h;
    heights.push(height);
    if (height > halfLength) {
      halfLength = height;
      rimColumn = i;
    }
  }
  for (let j = 0; j < grid.coreCellsZ; j++) {
    let out = -1;
    for (let i = grid.coreCellsR - 1; i >= 0; i--) {
      if (occupancy[i + nr * j] === 1) {
        out = i;
        break;
      }
    }
    if (out < 0) break;
    const beyond = out + 1 < nr ? (fill[out + 1 + nr * j] as number) : 0;
    radii.push((re[out + 1] as number) + beyond * h);
  }
  let volume = 0;
  let rims = 0;
  let plates = 0;
  for (let j = 0; j < nz; j++) {
    const height = (ze[j + 1] as number) - (ze[j] as number);
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      const r0 = re[i] as number;
      const r1 = re[i + 1] as number;
      const ring = Math.PI * (r1 * r1 - r0 * r0) * height;
      if (occupancy[p] === 1) {
        volume += ring;
        const westEmpty = i > 0 ? occupancy[p - 1] !== 1 : false;
        const eastEmpty = i + 1 < nr ? occupancy[p + 1] !== 1 : true;
        if (westEmpty && eastEmpty) rims++;
        const southEmpty = j > 0 ? occupancy[p - nr] !== 1 : false;
        const northEmpty = j + 1 < nz ? occupancy[p + nr] !== 1 : true;
        if (southEmpty && northEmpty) plates++;
      } else if ((fill[p] as number) !== 0) {
        volume += (fill[p] as number) * ring;
      }
    }
  }
  const axisHeight = heights[0] ?? 0;
  let maxRadius = 0;
  for (const radius of radii) if (radius > maxRadius) maxRadius = radius;
  return {
    halfLengthM: halfLength,
    axisHeightM: axisHeight,
    hollowDepthM: halfLength - axisHeight,
    rimColumn,
    equatorRadiusM: radii[0] ?? 0,
    maxRadiusM: radii.length > 0 ? maxRadius : 0,
    volumeM3: 2 * volume,
    columns: heights.length,
    rows: radii.length,
    oneCellRimCells: rims,
    oneCellPlateCells: plates,
    columnHeightsM: heights,
    rowRadiiM: radii,
  };
}

/** Item 5's measures of a state, without the profiles. */
export function v4Shape(grid: MeasureGrid, occupancy: ArrayLike<number>, fill: ArrayLike<number>): V4Shape {
  const { columnHeightsM: _heights, rowRadiiM: _radii, ...shape } = v4ShapeProfile(grid, occupancy, fill);
  return shape;
}

/** One measure of a shape: the probe's L, R0, D, V, Rmax, H0, and the growth-relative L - 4 um and R0 - 2 um. */
export function v4MeasureValue(shape: V4Shape, measure: V4Measure): number {
  switch (measure) {
    case "L":
      return shape.halfLengthM;
    case "R0":
      return shape.equatorRadiusM;
    case "D":
      return shape.hollowDepthM;
    case "V":
      return shape.volumeM3;
    case "Rmax":
      return shape.maxRadiusM;
    case "H0":
      return shape.axisHeightM;
    case "L-4um":
      return shape.halfLengthM - V4_START_HALF_LENGTH_M;
    case "R0-2um":
      return shape.equatorRadiusM - V4_START_RADIUS_M;
  }
}

/** The measures every pair is read on (item 5 and item 6, "Reported, not deciding"). */
export const V4_PAIR_MEASURES: readonly V4Measure[] = ["L", "R0", "D", "V", "Rmax", "H0", "L-4um", "R0-2um"];

/** A pair: (x_fine - x_coarse) / x_fine (item 5). */
export function v4Pair(fine: number, coarse: number): number {
  return (fine - coarse) / fine;
}

/** An increment: x_fine - x_coarse (item 5). */
export function v4Increment(fine: number, coarse: number): number {
  return fine - coarse;
}

/**
 * Item 6's "differs by under" a fraction of the fine value, strict: |x_fine - x_coarse| < f |x_fine|
 * (the protocol writes |x(0.05) - x(0.1)| < 0.05 x(0.05) for positive x). False for a value that is
 * not finite.
 */
export function v4DiffersUnder(fine: number, coarse: number, fraction: number): boolean {
  if (!Number.isFinite(fine) || !Number.isFinite(coarse)) return false;
  return Math.abs(fine - coarse) < fraction * Math.abs(fine);
}

/** "Differs by the fraction or more" (inclusive): the complement of v4DiffersUnder on finite values. */
export function v4DiffersAtLeast(fine: number, coarse: number, fraction: number): boolean {
  if (!Number.isFinite(fine) || !Number.isFinite(coarse)) return false;
  return !(Math.abs(fine - coarse) < fraction * Math.abs(fine));
}

export interface V4ObservedOrder {
  /** x_middle - x_coarse and x_fine - x_middle. */
  readonly increments: readonly [number, number];
  /** log2 of the ratio of the increments; null when it is not computed. */
  readonly order: number | null;
  /** Why it is not computed: an increment is zero, the two differ in sign, or a value is not finite. */
  readonly notComputed: null | "an increment is zero" | "the increments differ in sign" | "a value is not finite";
}

/**
 * The observed order over three grids, coarse to fine (item 5): log2 of the ratio of successive
 * increments, (x_middle - x_coarse) / (x_fine - x_middle). When an increment is zero or the two
 * differ in sign it is not computed, and the increments are reported instead.
 */
export function v4ObservedOrder(coarse: number, middle: number, fine: number): V4ObservedOrder {
  const first = v4Increment(middle, coarse);
  const second = v4Increment(fine, middle);
  if (!Number.isFinite(first) || !Number.isFinite(second)) return { increments: [first, second], order: null, notComputed: "a value is not finite" };
  if (first === 0 || second === 0) return { increments: [first, second], order: null, notComputed: "an increment is zero" };
  if (first > 0 !== second > 0) return { increments: [first, second], order: null, notComputed: "the increments differ in sign" };
  return { increments: [first, second], order: Math.log2(first / second), notComputed: null };
}

/** One solve's rim top, as the readings use it: its start time, width in cells and outer cell's surface value. */
export interface V4RimTopSample {
  readonly timeS: number;
  /** Width in cells; null when the solve's classification has no rim top. */
  readonly width: number | null;
  /** The outer cell's surface value from the solver's closure; null without a rim top. */
  readonly surface: number | null;
}

export interface V4RimTopWindow {
  readonly fromS: number;
  readonly toS: number;
  /** Time with a rim top inside the window, and time without one (reported, not counted), s. */
  readonly coveredS: number;
  readonly withoutRimTopS: number;
  /** Solves whose classification counts for a positive time inside the window, with and without a rim top. */
  readonly solves: number;
  readonly solvesWithoutRimTop: number;
  /** Width in cells and the outer cell's surface value, time-weighted over the covered time; null when none. */
  readonly widthMean: number | null;
  readonly surfaceMean: number | null;
  readonly surfaceMin: number | null;
  readonly surfaceMax: number | null;
}

/**
 * Item 5's rim-top readings over a window: each solve's classification counts from its time until
 * the next solve, the last until the end time; time without a rim top is reported, not counted
 * (challenge/numerics/rim-analysis.mts's weighting).
 */
export function v4RimTopWindow(samples: readonly V4RimTopSample[], endTimeS: number, fromS: number, toS: number): V4RimTopWindow {
  let covered = 0;
  let without = 0;
  let widthSum = 0;
  let surfaceSum = 0;
  let surfaceTime = 0;
  let surfaceMin = Infinity;
  let surfaceMax = -Infinity;
  let solves = 0;
  let solvesWithout = 0;
  for (let k = 0; k < samples.length; k++) {
    const sample = samples[k] as V4RimTopSample;
    const next = k + 1 < samples.length ? (samples[k + 1] as V4RimTopSample).timeS : endTimeS;
    const low = Math.max(sample.timeS, fromS);
    const high = Math.min(next, toS);
    if (!(high > low)) continue;
    const dt = high - low;
    solves++;
    if (sample.width === null) {
      without += dt;
      solvesWithout++;
      continue;
    }
    covered += dt;
    widthSum += sample.width * dt;
    if (sample.surface !== null) {
      surfaceSum += sample.surface * dt;
      surfaceTime += dt;
      surfaceMin = Math.min(surfaceMin, sample.surface);
      surfaceMax = Math.max(surfaceMax, sample.surface);
    }
  }
  return {
    fromS,
    toS,
    coveredS: covered,
    withoutRimTopS: without,
    solves,
    solvesWithoutRimTop: solvesWithout,
    widthMean: covered > 0 ? widthSum / covered : null,
    surfaceMean: surfaceTime > 0 ? surfaceSum / surfaceTime : null,
    surfaceMin: surfaceTime > 0 ? surfaceMin : null,
    surfaceMax: surfaceTime > 0 ? surfaceMax : null,
  };
}

export interface V4LawSwitches {
  /** Consecutive solve pairs compared. */
  readonly pairs: number;
  /** Cells that were boundary cells at both solves of a pair and changed law: facet law to one, and back. */
  readonly facetToOne: number;
  readonly oneToFacet: number;
  /** Pairs at which at least one cell switched from a facet law to one, and the most cells at one pair. */
  readonly pairsWithFacetToOne: number;
  readonly largestFacetToOne: number;
}

/**
 * Law switches between consecutive solves (item 5, "Runs"): over the cells that are boundary cells
 * at both solves, facet law to coefficient one and back. `laws` are the per-cell law codes of each
 * solve (0 coefficient one), `boundary` its per-cell boundary flags.
 */
export class V4LawSwitchCounter {
  private previousLaw: Uint8Array | null = null;
  private previousBoundary: Uint8Array | null = null;
  private pairs = 0;
  private facetToOne = 0;
  private oneToFacet = 0;
  private pairsWithFacetToOne = 0;
  private largestFacetToOne = 0;

  add(law: Uint8Array, boundary: Uint8Array): void {
    const lastLaw = this.previousLaw;
    const lastBoundary = this.previousBoundary;
    if (lastLaw !== null && lastBoundary !== null) {
      let now = 0;
      for (let p = 0; p < law.length; p++) {
        if (boundary[p] !== 1 || lastBoundary[p] !== 1) continue;
        const before = lastLaw[p] as number;
        const after = law[p] as number;
        if (before === after) continue;
        if (before !== 0 && after === 0) {
          this.facetToOne++;
          now++;
        } else if (before === 0 && after !== 0) {
          this.oneToFacet++;
        }
      }
      this.pairs++;
      if (now > 0) this.pairsWithFacetToOne++;
      this.largestFacetToOne = Math.max(this.largestFacetToOne, now);
    }
    this.previousLaw = law;
    this.previousBoundary = boundary;
  }

  result(): V4LawSwitches {
    return {
      pairs: this.pairs,
      facetToOne: this.facetToOne,
      oneToFacet: this.oneToFacet,
      pairsWithFacetToOne: this.pairsWithFacetToOne,
      largestFacetToOne: this.largestFacetToOne,
    };
  }
}

export interface V4CoreMargin {
  /** The largest outer edge of a filled or partly filled cell, in r and in z, m. */
  readonly outerEdgeRM: number;
  readonly outerEdgeZM: number;
  /** The core's edge minus it, m, and in cells. */
  readonly marginRM: number;
  readonly marginZM: number;
  readonly marginRCells: number;
  readonly marginZCells: number;
}

/**
 * Check 13's quantity: how far inside the uniform core the outer edges of every filled or partly
 * filled cell lie, in r and in z (probe/ext/v4lib.mts, coreMargin).
 */
export function v4CoreMargin(grid: MeasureGrid, occupancy: ArrayLike<number>, fill: ArrayLike<number>): V4CoreMargin {
  let outerI = 0;
  let outerJ = 0;
  let maxR = 0;
  let maxZ = 0;
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      const p = i + grid.nr * j;
      if (occupancy[p] === 1 || (fill[p] as number) !== 0) {
        if ((grid.re[i + 1] as number) > maxR) {
          maxR = grid.re[i + 1] as number;
          outerI = i + 1;
        }
        if ((grid.ze[j + 1] as number) > maxZ) {
          maxZ = grid.ze[j + 1] as number;
          outerJ = j + 1;
        }
      }
    }
  }
  return {
    outerEdgeRM: maxR,
    outerEdgeZM: maxZ,
    marginRM: (grid.re[grid.coreCellsR] as number) - maxR,
    marginZM: (grid.ze[grid.coreCellsZ] as number) - maxZ,
    marginRCells: grid.coreCellsR - outerI,
    marginZCells: grid.coreCellsZ - outerJ,
  };
}

// ---------------------------------------------------------------------------------------------
// January (WP4 January protocol, registered 2026-12-01, item 6): V4 item 5's measures with
// H0 - 4 um beside L - 4 um and R0 - 2 um, the readings' time weighting over 4 to 8 s, the g bins,
// and the isolation reading's nearness rule. The V4 functions above are unchanged. Numerics and
// development evidence only: no physical or validation claim.

/** Item 6's pair measures: V4 item 5's, then H0 - 4 um. */
export const JAN_PAIR_MEASURES: readonly JanMeasure[] = [...V4_PAIR_MEASURES, "H0-4um"];

/** One measure of a shape: V4 item 5's, and H0 - 4 um, the axis column's growth. */
export function janMeasureValue(shape: V4Shape, measure: JanMeasure): number {
  if (measure === "H0-4um") return shape.axisHeightM - V4_START_HALF_LENGTH_M;
  return v4MeasureValue(shape, measure);
}

/** The bin of a g (item 6): the largest lower edge of 0, 0.01, 0.1, 0.5, 0.9 and 0.99 at or below it (the probe's gBin). */
export function janGBin(g: number): number {
  let bin = 0;
  for (let k = 0; k < JAN_G_BIN_EDGES.length; k++) if (g >= (JAN_G_BIN_EDGES[k] as number)) bin = k;
  return bin;
}

/** A time-weighted mean over a window; null when no solve counts inside it. */
export interface JanWindowMean {
  readonly fromS: number;
  readonly toS: number;
  /** Time inside the window covered by the solves, s. */
  readonly coveredS: number;
  readonly mean: number | null;
}

/**
 * The time-weighted mean over [fromS, toS] of one value per solve: each solve counts from its time
 * until the next solve, the last until the end time (V4 item 5's weighting; the probe's windowMeans,
 * in its order of arithmetic). A solve whose value is null (a rim top's g where there is no rim top)
 * is not counted, and its time is not covered.
 */
export function janWindowMean(timesS: readonly number[], values: ReadonlyArray<number | null>, endTimeS: number, fromS: number, toS: number): JanWindowMean {
  if (timesS.length !== values.length) throw new Error("January readings: one value per solve");
  let covered = 0;
  let sum = 0;
  for (let k = 0; k < timesS.length; k++) {
    const value = values[k];
    if (value === null || value === undefined) continue;
    const next = k + 1 < timesS.length ? (timesS[k + 1] as number) : endTimeS;
    const low = Math.max(timesS[k] as number, fromS);
    const high = Math.min(next, toS);
    if (!(high > low)) continue;
    const dt = high - low;
    covered += dt;
    sum += value * dt;
  }
  return { fromS, toS, coveredS: covered, mean: covered > 0 ? sum / covered : null };
}

/** Item 6, "Isolation reading": which control's pair a candidate's pair is nearer, by the absolute difference between unrounded pairs. */
export interface JanNearness {
  readonly pair: number;
  readonly first: number;
  readonly second: number;
  /** |pair - first| and |pair - second|, in percentage points (100 times the fractions' difference). */
  readonly toFirstPoints: number;
  readonly toSecondPoints: number;
  /** The midpoint of the two controls' pairs, as a fraction. */
  readonly midpoint: number;
  /** "first" or "second" by the smaller absolute difference; an exact tie is called "neither". */
  readonly call: "first" | "second" | "neither";
}

/**
 * The nearness call of item 6's isolation reading: the candidate's pair is nearer the control whose
 * pair it differs from by the smaller absolute difference, compared between the unrounded fractions;
 * an exact tie is called neither. The differences are reported in percentage points.
 */
export function janNearness(pair: number, first: number, second: number): JanNearness {
  const toFirst = Math.abs(pair - first);
  const toSecond = Math.abs(pair - second);
  const call = toFirst < toSecond ? "first" : toSecond < toFirst ? "second" : "neither";
  return { pair, first, second, toFirstPoints: 100 * toFirst, toSecondPoints: 100 * toSecond, midpoint: 0.5 * (first + second), call };
}

// The top-terrace arm's classification (WP4 V4 protocol, registered 2026-12-01, item 2,
// "Classification" and "Closure"; WP4 design note, "Rule for stepped surfaces"), written from the
// protocol's text:
//  1. A boundary cell is an empty cell with a filled face neighbour. The axis and the mirror plane
//     are not faces.
//  2. A cell with exactly one filled face neighbour, in z, is basal-facing: up if the ice is below,
//     down if above. One with exactly one, in r, is prism-facing: out if the ice is at smaller r,
//     in if larger. Filled neighbours in both r and z make a kink cell. Two along one direction
//     only (below and above, or both sides in r) make a concave cell. Kink and concave cells are
//     never terrace cells.
//  3. A run is a maximal set of adjacent cells of the same facing and sense: along r in one row
//     (basal), or along z in one column (prism).
//  4. A basal run that reaches i = 0 ends at the axis, and a prism run that reaches j = 0 ends at
//     the mirror plane. Any other end depends on the cell diagonally beyond it in the supporting
//     row or column, the filled layer the run sits on. If that cell is empty, the end is an
//     outside edge. If it is filled, the end is a step. A down-step is therefore an outside edge.
//  5. A top terrace is a run whose two ends are each the axis, the mirror plane or an outside edge.
// The law per cell: a top-terrace cell takes its facet's M1 law, the basal law on basal-facing runs
// and the prism law on prism-facing runs, with F = 1 (the design note's facet clause); every other
// boundary cell takes coefficient one with the window F. The classification depends on the
// occupancy only, so a solve does not change it; growth reclassifies after every completion event
// and before the next solve (item 2, "Reclassification").
//
// Readings of this module (each a choice where the text is open; none changes the rule):
//  - The supporting row of a basal-up run in row j is row j - 1 (the ice below), of a basal-down run
//    row j + 1; the supporting column of a prism-out run in column i is column i - 1, of a prism-in
//    run column i + 1. The cell diagonally beyond an end is the supporting layer's cell one step
//    past the end along the run.
//  - A run end at the grid's last column (basal) or last row (prism) has no cell beyond it: read as
//    empty, an outside edge. Boundary cells lie in the uniform core (operator.ts refuses a crystal
//    face outside it), so the growth never meets this end; hand-built test grids can.
//  - Every run is listed, basal runs row by row from the mirror plane up, each row from the axis
//    out, then prism runs column by column from the axis out, each column from the mirror plane up.
//
// Codes are numbers, as the V4 events file records them. The functions are separate exports so
// that a module replacement of one of them (V4 item 8's controls) reaches every caller in
// newton.ts and growth.ts. Pure module: no Node APIs.

import type { AxiGrid } from "./grid.ts";

/** Class of a cell: not a boundary cell, the four facings with their senses, kink, concave. */
export const TERRACE_NONE = 0;
export const TERRACE_BASAL_UP = 1;
export const TERRACE_BASAL_DOWN = 2;
export const TERRACE_PRISM_OUT = 3;
export const TERRACE_PRISM_IN = 4;
export const TERRACE_KINK = 5;
export const TERRACE_CONCAVE = 6;

/** Kind of a run end. */
export const TERRACE_END_AXIS = 0;
export const TERRACE_END_MIRROR = 1;
export const TERRACE_END_EDGE = 2;
export const TERRACE_END_STEP = 3;

/** Law of a boundary cell: coefficient one, or the M1 basal or prism law. */
export const TERRACE_LAW_ONE = 0;
export const TERRACE_LAW_BASAL = 1;
export const TERRACE_LAW_PRISM = 2;

/** One run of same-facing, same-sense boundary cells (item 2, clause 3). */
export interface TerraceRun {
  /** The run's class: TERRACE_BASAL_UP, TERRACE_BASAL_DOWN, TERRACE_PRISM_OUT or TERRACE_PRISM_IN. */
  readonly kind: number;
  /** Row j of a basal run, column i of a prism run. */
  readonly line: number;
  /** First and last cell along the run: i of a basal run, j of a prism run; first <= last. */
  readonly first: number;
  readonly last: number;
  /** Kind of the end at the first cell and at the last cell (TERRACE_END_*). */
  readonly firstEnd: number;
  readonly lastEnd: number;
  /** Both ends are the axis, the mirror plane or an outside edge (item 2, clause 5). */
  readonly top: boolean;
}

export interface TerraceClassification {
  readonly nr: number;
  readonly nz: number;
  /** Class of every cell (TERRACE_NONE off the boundary cells). */
  readonly cellClass: Uint8Array;
  /** Every run, in the order of this module's header. */
  readonly runs: readonly TerraceRun[];
  /** 1 on the cells of top-terrace runs. */
  readonly topTerrace: Uint8Array;
  /** Law of every boundary cell (TERRACE_LAW_*); TERRACE_LAW_ONE elsewhere, where it is never used. */
  readonly law: Uint8Array;
}

type GridShape = Pick<AxiGrid, "nr" | "nz">;

function requireOccupancy(grid: GridShape, filled: Uint8Array): void {
  if (!Number.isSafeInteger(grid.nr) || !Number.isSafeInteger(grid.nz) || grid.nr <= 0 || grid.nz <= 0) {
    throw new Error("solver-axi terrace: the grid needs positive integer dimensions");
  }
  if (filled.length !== grid.nr * grid.nz) throw new Error("solver-axi terrace: occupancy does not match the grid");
}

export function isBasalClass(cellClass: number): boolean {
  return cellClass === TERRACE_BASAL_UP || cellClass === TERRACE_BASAL_DOWN;
}

export function isPrismClass(cellClass: number): boolean {
  return cellClass === TERRACE_PRISM_OUT || cellClass === TERRACE_PRISM_IN;
}

/** Clauses 1 and 2: the class of every cell from its filled face neighbours. */
export function terraceCellClasses(grid: GridShape, filled: Uint8Array): Uint8Array {
  requireOccupancy(grid, filled);
  const { nr, nz } = grid;
  const cellClass = new Uint8Array(nr * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      if (filled[p] === 1) continue;
      // The axis (i = 0) and the mirror plane (j = 0) are not faces.
      const west = i > 0 && filled[p - 1] === 1;
      const east = i + 1 < nr && filled[p + 1] === 1;
      const south = j > 0 && filled[p - nr] === 1;
      const north = j + 1 < nz && filled[p + nr] === 1;
      const radial = west || east;
      const axial = south || north;
      if (!radial && !axial) continue;
      if (radial && axial) cellClass[p] = TERRACE_KINK;
      else if (axial) cellClass[p] = south && north ? TERRACE_CONCAVE : south ? TERRACE_BASAL_UP : TERRACE_BASAL_DOWN;
      else cellClass[p] = west && east ? TERRACE_CONCAVE : west ? TERRACE_PRISM_OUT : TERRACE_PRISM_IN;
    }
  }
  return cellClass;
}

/**
 * Clause 4 at one end of a run whose supporting layer holds the cell `beyond` diagonally past the
 * end (null when the grid has no such cell): filled is a step, empty an outside edge.
 */
function endBySupport(filled: Uint8Array, beyond: number | null): number {
  if (beyond === null) return TERRACE_END_EDGE;
  return filled[beyond] === 1 ? TERRACE_END_STEP : TERRACE_END_EDGE;
}

function isTopEnd(end: number): boolean {
  return end === TERRACE_END_AXIS || end === TERRACE_END_MIRROR || end === TERRACE_END_EDGE;
}

/** Clauses 3 to 5: every run, its two end kinds and its top flag. */
export function terraceRuns(grid: GridShape, filled: Uint8Array, cellClass: Uint8Array): TerraceRun[] {
  requireOccupancy(grid, filled);
  const { nr, nz } = grid;
  if (cellClass.length !== nr * nz) throw new Error("solver-axi terrace: classes do not match the grid");
  const runs: TerraceRun[] = [];
  // Basal runs: along r, in one row.
  for (let j = 0; j < nz; j++) {
    let i = 0;
    while (i < nr) {
      const kind = cellClass[i + nr * j] as number;
      if (!isBasalClass(kind)) {
        i++;
        continue;
      }
      let last = i;
      while (last + 1 < nr && cellClass[last + 1 + nr * j] === kind) last++;
      // The supporting row: the ice below a basal-up run, above a basal-down one.
      const support = kind === TERRACE_BASAL_UP ? j - 1 : j + 1;
      const firstEnd = i === 0 ? TERRACE_END_AXIS : endBySupport(filled, i - 1 + nr * support);
      const lastEnd = endBySupport(filled, last + 1 < nr ? last + 1 + nr * support : null);
      runs.push({ kind, line: j, first: i, last, firstEnd, lastEnd, top: isTopEnd(firstEnd) && isTopEnd(lastEnd) });
      i = last + 1;
    }
  }
  // Prism runs: along z, in one column.
  for (let i = 0; i < nr; i++) {
    let j = 0;
    while (j < nz) {
      const kind = cellClass[i + nr * j] as number;
      if (!isPrismClass(kind)) {
        j++;
        continue;
      }
      let last = j;
      while (last + 1 < nz && cellClass[i + nr * (last + 1)] === kind) last++;
      // The supporting column: the ice at smaller r for a prism-out run, at larger r for prism-in.
      const support = kind === TERRACE_PRISM_OUT ? i - 1 : i + 1;
      const firstEnd = j === 0 ? TERRACE_END_MIRROR : endBySupport(filled, support + nr * (j - 1));
      const lastEnd = endBySupport(filled, last + 1 < nz ? support + nr * (last + 1) : null);
      runs.push({ kind, line: i, first: j, last, firstEnd, lastEnd, top: isTopEnd(firstEnd) && isTopEnd(lastEnd) });
      j = last + 1;
    }
  }
  return runs;
}

/** The cells of a run, as cell indices. */
export function runCells(grid: GridShape, run: TerraceRun): number[] {
  const cells: number[] = [];
  for (let k = run.first; k <= run.last; k++) {
    cells.push(isBasalClass(run.kind) ? k + grid.nr * run.line : run.line + grid.nr * k);
  }
  return cells;
}

/**
 * The top flags and the law per cell from the runs: a top-terrace run's cells take its facet's
 * law (basal on basal-facing runs, prism on prism-facing runs); every other cell coefficient one.
 */
export function terraceLaws(
  grid: GridShape,
  cellClass: Uint8Array,
  runs: readonly TerraceRun[],
): { readonly topTerrace: Uint8Array; readonly law: Uint8Array } {
  const n = grid.nr * grid.nz;
  if (cellClass.length !== n) throw new Error("solver-axi terrace: classes do not match the grid");
  const topTerrace = new Uint8Array(n);
  const law = new Uint8Array(n);
  for (const run of runs) {
    if (!run.top) continue;
    const facetLaw = isBasalClass(run.kind) ? TERRACE_LAW_BASAL : isPrismClass(run.kind) ? TERRACE_LAW_PRISM : null;
    if (facetLaw === null) throw new Error(`solver-axi terrace: a run of class ${String(run.kind)} is not a terrace`);
    for (const p of runCells(grid, run)) {
      if (cellClass[p] !== run.kind) throw new Error(`solver-axi terrace: cell ${p} is not of its run's class`);
      topTerrace[p] = 1;
      law[p] = facetLaw;
    }
  }
  return { topTerrace, law };
}

/** Item 2's classification of an occupancy: classes, runs, top flags and the law per cell. */
export function classifyTerraces(grid: GridShape, filled: Uint8Array): TerraceClassification {
  const cellClass = terraceCellClasses(grid, filled);
  const runs = terraceRuns(grid, filled, cellClass);
  const { topTerrace, law } = terraceLaws(grid, cellClass, runs);
  return { nr: grid.nr, nz: grid.nz, cellClass, runs, topTerrace, law };
}

/**
 * The area factors under the rule: F = 1 on top-terrace cells (the design note's facet clause,
 * which V1-V3 item 2 deferred to V4), the window F of `windowFactors` everywhere else. A copy.
 */
export function terraceAreaFactors(classification: TerraceClassification, windowFactors: Float64Array): Float64Array {
  if (windowFactors.length !== classification.topTerrace.length) {
    throw new Error("solver-axi terrace: area factors do not match the classification");
  }
  const factors = Float64Array.from(windowFactors);
  for (let p = 0; p < factors.length; p++) if (classification.topTerrace[p] === 1) factors[p] = 1;
  return factors;
}

/** The top-terrace runs, in the classification's order. */
export function topTerraceRuns(classification: TerraceClassification): TerraceRun[] {
  return classification.runs.filter((run) => run.top);
}

/**
 * The rim top (V4 item 5, "Rim top"): the basal-up top-terrace run in the highest row, ties to the
 * larger r; null when there is none. Its outer cell is its last cell (largest r).
 */
export function rimTopRun(runs: readonly TerraceRun[]): TerraceRun | null {
  let best: TerraceRun | null = null;
  for (const run of runs) {
    if (!run.top || run.kind !== TERRACE_BASAL_UP) continue;
    if (best === null || run.line > best.line || (run.line === best.line && run.last > best.last)) best = run;
  }
  return best;
}

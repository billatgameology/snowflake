// The crystal on the grid (WP4 V1-V3 protocol, item 2, "Crystal" and "Area factor"; WP4 design
// note, "Surface classes"). A cell is filled or empty. The crystal is the set of core cells whose
// centre lies in the nominal body. An empty cell with a filled face neighbour is a boundary cell;
// a boundary cell with filled neighbours in both r and z is a kink cell.
//
// The area factor of a boundary cell P is F = |n_r| + |n_z|, n the unit vector to P from the
// centroid of the filled cells among the 29 cells (di, dj) with di^2 + dj^2 <= 9 around P, with
// occupancy mirrored at the axis, the mirror plane and the no-flux outer faces; F = 1 when the
// centroid is P. Offsets count cells, which are uniform in the core where every boundary cell
// lies. Pure module: no Node APIs.

import type { AxiGrid } from "./grid.ts";

/** Crystal-face bits of an empty cell: which of its four faces touch a filled cell. */
export const FACE_WEST = 1;
export const FACE_EAST = 2;
export const FACE_SOUTH = 4;
export const FACE_NORTH = 8;
export const RADIAL_FACES = FACE_WEST | FACE_EAST;
export const AXIAL_FACES = FACE_SOUTH | FACE_NORTH;

/** Squared radius of the area-factor window, in cells: 29 offsets. */
export const AREA_FACTOR_WINDOW_RADIUS_SQUARED = 9;
const WINDOW_REACH = 3;

/**
 * Occupancy of the core cells whose centre lies in a body. `inside` receives the centre in core
 * cells, (i + 1/2, j + 1/2), so the test is exact arithmetic on halves.
 */
export function fillByCentre(
  grid: Pick<AxiGrid, "nr" | "nz" | "coreCellsR" | "coreCellsZ">,
  inside: (rCells: number, zCells: number) => boolean,
): Uint8Array {
  const filled = new Uint8Array(grid.nr * grid.nz);
  for (let j = 0; j < grid.coreCellsZ; j++) {
    for (let i = 0; i < grid.coreCellsR; i++) {
      if (inside(i + 0.5, j + 0.5)) filled[i + grid.nr * j] = 1;
    }
  }
  return filled;
}

/** Occupancy from a list of filled cells; every cell must be a core cell. */
export function fillFromCells(
  grid: Pick<AxiGrid, "nr" | "nz" | "coreCellsR" | "coreCellsZ">,
  cells: ReadonlyArray<readonly [number, number]>,
): Uint8Array {
  const filled = new Uint8Array(grid.nr * grid.nz);
  for (const [i, j] of cells) {
    if (!Number.isSafeInteger(i) || !Number.isSafeInteger(j) || i < 0 || j < 0 || i >= grid.coreCellsR || j >= grid.coreCellsZ) {
      throw new Error(`solver-axi body: filled cell (${String(i)}, ${String(j)}) is not a core cell`);
    }
    filled[i + grid.nr * j] = 1;
  }
  return filled;
}

/** The filled cells as (i, j) pairs in index order. */
export function filledCellList(grid: Pick<AxiGrid, "nr" | "nz">, filled: Uint8Array): Array<[number, number]> {
  const cells: Array<[number, number]> = [];
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      if (filled[i + grid.nr * j] === 1) cells.push([i, j]);
    }
  }
  return cells;
}

/**
 * Crystal-face bits of cell (i, j): for an empty cell, the faces it shares with a filled cell;
 * zero for a filled cell. The axis and the mirror plane are not faces to a cell.
 */
export function crystalFaceMask(
  grid: Pick<AxiGrid, "nr" | "nz">,
  filled: Uint8Array,
  i: number,
  j: number,
): number {
  const p = i + grid.nr * j;
  if (filled[p] === 1) return 0;
  let mask = 0;
  if (i > 0 && filled[p - 1] === 1) mask |= FACE_WEST;
  if (i + 1 < grid.nr && filled[p + 1] === 1) mask |= FACE_EAST;
  if (j > 0 && filled[p - grid.nr] === 1) mask |= FACE_SOUTH;
  if (j + 1 < grid.nz && filled[p + grid.nr] === 1) mask |= FACE_NORTH;
  return mask;
}

/** A kink cell has crystal faces in both directions. */
export function isKinkMask(mask: number): boolean {
  return (mask & RADIAL_FACES) !== 0 && (mask & AXIAL_FACES) !== 0;
}

/** Which outer faces are no-flux, so that the area-factor window mirrors occupancy there. */
export interface WindowMirrors {
  readonly side: boolean;
  readonly top: boolean;
}

/**
 * Occupancy at (i, j) seen through the mirrors: reflected at the axis (i -> -1 - i) and the
 * mirror plane (j -> -1 - j) always, and at a no-flux outer face; empty beyond any other face.
 */
function mirroredOccupancy(
  grid: Pick<AxiGrid, "nr" | "nz">,
  filled: Uint8Array,
  mirrors: WindowMirrors,
  i: number,
  j: number,
): number {
  let ii = i;
  let jj = j;
  for (let guard = 0; guard < 8 && (ii < 0 || ii >= grid.nr); guard++) {
    if (ii < 0) ii = -1 - ii;
    else if (mirrors.side) ii = 2 * grid.nr - 1 - ii;
    else return 0;
  }
  for (let guard = 0; guard < 8 && (jj < 0 || jj >= grid.nz); guard++) {
    if (jj < 0) jj = -1 - jj;
    else if (mirrors.top) jj = 2 * grid.nz - 1 - jj;
    else return 0;
  }
  if (ii < 0 || ii >= grid.nr || jj < 0 || jj >= grid.nz) {
    throw new Error("solver-axi body: the area-factor window is wider than the mirrored domain");
  }
  return filled[ii + grid.nr * jj] as number;
}

/** F of one empty cell from the 29-cell centroid window (1 when the centroid is the cell itself). */
export function areaFactorAt(
  grid: Pick<AxiGrid, "nr" | "nz">,
  filled: Uint8Array,
  mirrors: WindowMirrors,
  i: number,
  j: number,
): number {
  let sumR = 0;
  let sumZ = 0;
  let count = 0;
  for (let dj = -WINDOW_REACH; dj <= WINDOW_REACH; dj++) {
    for (let di = -WINDOW_REACH; di <= WINDOW_REACH; di++) {
      if (di * di + dj * dj > AREA_FACTOR_WINDOW_RADIUS_SQUARED) continue;
      if (mirroredOccupancy(grid, filled, mirrors, i + di, j + dj) === 1) {
        sumR += di;
        sumZ += dj;
        count++;
      }
    }
  }
  if (count === 0) return 1;
  const normalR = -sumR / count;
  const normalZ = -sumZ / count;
  const length = Math.hypot(normalR, normalZ);
  if (length === 0) return 1;
  return Math.abs(normalR / length) + Math.abs(normalZ / length);
}

/** F for every cell: the window value on boundary cells, 1 elsewhere (where it is never used). */
export function areaFactors(
  grid: Pick<AxiGrid, "nr" | "nz">,
  filled: Uint8Array,
  mirrors: WindowMirrors,
): Float64Array {
  const factors = new Float64Array(grid.nr * grid.nz).fill(1);
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      const p = i + grid.nr * j;
      if (filled[p] === 1) continue;
      if (crystalFaceMask(grid, filled, i, j) === 0) continue;
      factors[p] = areaFactorAt(grid, filled, mirrors, i, j);
    }
  }
  return factors;
}

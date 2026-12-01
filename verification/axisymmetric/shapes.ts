// Numerics verification only (decision 0063 item 3): the nominal bodies of the axisymmetric rows
// (WP4 V1-V3 protocol, item 4) and what the harness computes from a filled-cell list on its own.
// The crystal of a row is the core cells whose centre lies in the nominal body (item 2), so every
// test here takes a centre in core cells, (i + 1/2, j + 1/2), and is exact arithmetic on halves.
// Pure module: no Node APIs.

import type { AxiNominalBody } from "./cases.ts";

/** Whether the point (rCells, zCells), in core cells, lies in the nominal body. */
export function insideNominalBody(body: AxiNominalBody, rCells: number, zCells: number): boolean {
  switch (body.kind) {
    case "sphere":
      return rCells * rCells + zCells * zCells <= body.radiusCells * body.radiusCells;
    case "split-sphere": {
      // A fine cell is filled when the base cell holding it has its centre in the base sphere.
      const baseR = Math.floor(rCells / body.split) + 0.5;
      const baseZ = Math.floor(zCells / body.split) + 0.5;
      return baseR * baseR + baseZ * baseZ <= body.baseRadiusCells * body.baseRadiusCells;
    }
    case "spheroid": {
      // (r/a)^2 + (z/c)^2 <= 1 multiplied out, so the comparison is exact.
      const a2 = body.equatorialCells * body.equatorialCells;
      const c2 = body.polarCells * body.polarCells;
      return rCells * rCells * c2 + zCells * zCells * a2 <= a2 * c2;
    }
    case "disc":
      return rCells < body.radiusCells && zCells < body.halfThicknessCells;
    case "cylinder":
      return rCells < body.radiusCells;
    case "plates":
      return zCells < body.iceCells;
  }
}

/** The core cells of a body, in index order (j outer, i inner), enumerated by the harness. */
export function nominalCells(
  body: AxiNominalBody,
  coreCellsR: number,
  coreCellsZ: number,
): Array<[number, number]> {
  const cells: Array<[number, number]> = [];
  for (let j = 0; j < coreCellsZ; j++) {
    for (let i = 0; i < coreCellsR; i++) {
      if (insideNominalBody(body, i + 0.5, j + 0.5)) cells.push([i, j]);
    }
  }
  return cells;
}

/** Volume of a set of ring cells on the given edges, both halves of the mirror plane, m^3. */
export function filledVolume(
  cells: ReadonlyArray<readonly [number, number]>,
  re: ArrayLike<number>,
  ze: ArrayLike<number>,
): number {
  let half = 0;
  for (const [i, j] of cells) {
    const r0 = re[i] as number;
    const r1 = re[i + 1] as number;
    half += Math.PI * (r1 * r1 - r0 * r0) * ((ze[j + 1] as number) - (ze[j] as number));
  }
  return 2 * half;
}

/** Radius of the sphere of volume `volumeM3`. */
export function volumeEquivalentRadius(volumeM3: number): number {
  return Math.cbrt((3 * volumeM3) / (4 * Math.PI));
}

/** A solid cylinder coaxial with the z axis, in cells. */
export interface CoaxialCylinder {
  readonly radius: number;
  readonly zMin: number;
  readonly zMax: number;
}

/**
 * The staircase of filled cells (half plane, uniform cells, both halves of the mirror plane) as a
 * union of coaxial cylinders, in cells: the walk body of item 5 (a disc is one cylinder; a
 * staircase, its filled layers). Every row's filled cells must be a run from the axis. When the
 * row radii never grow upward (the convex bodies of V1 and V2), each run of rows with one radius
 * is one cylinder spanning |z| up to its top row, nested inside the ones below it; otherwise each
 * run of rows is two cylinders, its upper layer and its mirror image.
 */
export function staircaseCylinders(cells: ReadonlyArray<readonly [number, number]>): CoaxialCylinder[] {
  const rowRadius = new Map<number, number>();
  const rowCells = new Map<number, number[]>();
  for (const [i, j] of cells) {
    if (!Number.isSafeInteger(i) || !Number.isSafeInteger(j) || i < 0 || j < 0) {
      throw new Error(`staircase cell (${String(i)}, ${String(j)}) is not a cell index`);
    }
    const list = rowCells.get(j) ?? [];
    list.push(i);
    rowCells.set(j, list);
  }
  for (const [j, list] of rowCells) {
    const sorted = [...list].sort((left, right) => left - right);
    sorted.forEach((i, index) => {
      if (i !== index) throw new Error(`staircase row ${j} is not a run of cells from the axis`);
    });
    rowRadius.set(j, sorted.length);
  }
  const rows = [...rowRadius.keys()].sort((left, right) => left - right);
  if (rows.length === 0) throw new Error("staircase has no filled cell");
  // Runs of consecutive rows with one radius.
  const runs: Array<{ first: number; last: number; radius: number }> = [];
  for (const j of rows) {
    const radius = rowRadius.get(j) as number;
    const run = runs[runs.length - 1];
    if (run !== undefined && run.last + 1 === j && run.radius === radius) run.last = j;
    else runs.push({ first: j, last: j, radius });
  }
  const contiguousFromPlane = rows[0] === 0 && rows.every((j, index) => j === index);
  const nonIncreasing = runs.every((run, index) => index === 0 || run.radius < (runs[index - 1] as { radius: number }).radius);
  if (contiguousFromPlane && nonIncreasing) {
    return runs.map((run) => ({ radius: run.radius, zMin: -(run.last + 1), zMax: run.last + 1 }));
  }
  return runs.flatMap((run) => [
    { radius: run.radius, zMin: run.first, zMax: run.last + 1 },
    { radius: run.radius, zMin: -(run.last + 1), zMax: -run.first },
  ]);
}

/** Whether (rCells, zCells) lies in the union of coaxial cylinders (closed). */
export function insideCylinders(cylinders: readonly CoaxialCylinder[], rCells: number, zCells: number): boolean {
  return cylinders.some((cylinder) => rCells <= cylinder.radius && zCells >= cylinder.zMin && zCells <= cylinder.zMax);
}

/** Radius of the smallest origin-centred sphere holding every cylinder, in cells. */
export function cylindersCircumscribedRadius(cylinders: readonly CoaxialCylinder[]): number {
  let largest = 0;
  for (const cylinder of cylinders) {
    largest = Math.max(largest, Math.hypot(cylinder.radius, Math.max(Math.abs(cylinder.zMin), Math.abs(cylinder.zMax))));
  }
  return largest;
}

/** Core cells enough to hold a closed nominal body, in each direction. */
export function bodyBoundingCells(body: AxiNominalBody): { readonly r: number; readonly z: number } {
  switch (body.kind) {
    case "sphere":
      return { r: body.radiusCells + 1, z: body.radiusCells + 1 };
    case "spheroid":
      return { r: body.equatorialCells + 1, z: body.polarCells + 1 };
    case "disc":
      return { r: body.radiusCells + 1, z: body.halfThicknessCells + 1 };
    case "split-sphere":
      return { r: (body.baseRadiusCells + 1) * body.split, z: (body.baseRadiusCells + 1) * body.split };
    case "cylinder":
    case "plates":
      throw new Error(`a ${body.kind} is not a closed body`);
  }
}

/** Item 6: a grown sphere is compact when its polar and equatorial extents are within 5% (1/20). */
export const COMPACT_EXTENT_PARTS = 20;

export interface Compactness {
  /** Top edge of the highest filled cell on the axis column: in cells, and in metres. */
  readonly polarCells: number;
  readonly polarM: number;
  /** Outer edge of the outermost filled cell in the mirror-plane row: in cells, and in metres. */
  readonly equatorialCells: number;
  readonly equatorialM: number;
  /** polar / equatorial - 1 (reported; the decision is made in whole cells). */
  readonly extentDifference: number;
  /** Empty cells not connected through empty cells to the outer side or top. */
  readonly enclosedVaporCells: number;
  readonly compact: boolean;
}

/**
 * Item 6's compactness of a grown sphere from its filled cells: polar and equatorial extents
 * within 5% and no enclosed vapor cell. The extents are cell edges of the uniform core, so the
 * inclusive bound |polar / equatorial - 1| <= 1/20 is decided exactly in whole cells,
 * 20 |polar - equatorial| <= equatorial. Enclosed cells are found by flooding the empty cells from
 * the outer side and top faces; the axis and the mirror plane are symmetry planes, not openings.
 */
export function compactness(
  occupancy: Uint8Array,
  nr: number,
  nz: number,
  re: ArrayLike<number>,
  ze: ArrayLike<number>,
): Compactness {
  let polarCells = 0;
  for (let j = 0; j < nz; j++) if (occupancy[nr * j] === 1) polarCells = j + 1;
  let equatorialCells = 0;
  for (let i = 0; i < nr; i++) if (occupancy[i] === 1) equatorialCells = i + 1;
  const polarM = ze[polarCells] as number;
  const equatorialM = re[equatorialCells] as number;
  const reached = new Uint8Array(nr * nz);
  const stack: number[] = [];
  const seed = (p: number): void => {
    if (occupancy[p] !== 1 && reached[p] !== 1) {
      reached[p] = 1;
      stack.push(p);
    }
  };
  for (let i = 0; i < nr; i++) seed(i + nr * (nz - 1));
  for (let j = 0; j < nz; j++) seed(nr - 1 + nr * j);
  while (stack.length > 0) {
    const p = stack.pop() as number;
    const i = p % nr;
    const j = (p - i) / nr;
    if (i > 0) seed(p - 1);
    if (i + 1 < nr) seed(p + 1);
    if (j > 0) seed(p - nr);
    if (j + 1 < nz) seed(p + nr);
  }
  let enclosedVaporCells = 0;
  for (let p = 0; p < nr * nz; p++) if (occupancy[p] !== 1 && reached[p] !== 1) enclosedVaporCells++;
  const extentDifference = equatorialCells > 0 ? polarCells / equatorialCells - 1 : Number.NaN;
  return {
    polarCells,
    polarM,
    equatorialCells,
    equatorialM,
    extentDifference,
    enclosedVaporCells,
    compact:
      equatorialCells > 0 &&
      COMPACT_EXTENT_PARTS * Math.abs(polarCells - equatorialCells) <= equatorialCells &&
      enclosedVaporCells === 0,
  };
}

/** Nominal volume of a closed body in cells^3, both halves; null for the infinite V3 bodies. */
export function nominalVolumeCells(body: AxiNominalBody): number | null {
  switch (body.kind) {
    case "sphere":
      return (4 / 3) * Math.PI * body.radiusCells ** 3;
    case "split-sphere":
      return null;
    case "spheroid":
      return (4 / 3) * Math.PI * body.equatorialCells * body.equatorialCells * body.polarCells;
    case "disc":
      return Math.PI * body.radiusCells * body.radiusCells * 2 * body.halfThicknessCells;
    case "cylinder":
    case "plates":
      return null;
  }
}

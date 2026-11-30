// Numerics verification only (decision 0063 item 4): exact lattice shapes for the known-answer
// cases K1 to K4 of docs/plans/phase10-two-month-program-nov30.md, and the continuum body each
// one stands for. Pure module: no Node APIs.
//
// Every set is built from the exact integer invariants of the registered embedding
// (x = i + j/2, y = j*sqrt(3)/2, z = k): the squared in-plane distance di^2 + di*dj + dj^2 and
// the hex distance. No rounded Cartesian distance decides membership, so each set is exactly
// D6h-symmetric about its centre site.

import { hexDistance, idx, type Dims } from "@vcc/core";

/** Volume of one lattice site in cells^3: a hexagonal prism with across-flats 1 and height 1. */
export const SITE_VOLUME_CELLS = Math.sqrt(3) / 2;

export type LatticeShape =
  | { readonly kind: "ball"; readonly radiusCells: number }
  /** Spheroid of revolution about lattice z: equatorial and polar semi-axes in cells. */
  | { readonly kind: "spheroid"; readonly equatorialCells: number; readonly polarCells: number }
  /** Hexagonal prism: hex distance <= hexRadiusCells, an odd number of layers centred on k. */
  | { readonly kind: "hexPrism"; readonly hexRadiusCells: number; readonly layers: number };

/** The continuum body a reference solves for. Lengths are in cells. */
export type ContinuumBody =
  | { readonly kind: "sphere"; readonly radius: number }
  | { readonly kind: "spheroid"; readonly equatorial: number; readonly polar: number }
  /** Regular hexagonal prism, corners on the lattice rows (the x axis), axis along z. */
  | { readonly kind: "hexPrism"; readonly circumradius: number; readonly halfLength: number };

export type Offset = readonly [number, number, number];

function requirePositiveInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer, got ${String(value)}`);
  }
}

/** Exact squared in-plane distance of an axial offset, in cells^2. */
export function inPlaneSquared(di: number, dj: number): number {
  return di * di + di * dj + dj * dj;
}

function contains(shape: LatticeShape, di: number, dj: number, dk: number): boolean {
  switch (shape.kind) {
    case "ball":
      return inPlaneSquared(di, dj) + dk * dk <= shape.radiusCells * shape.radiusCells;
    case "spheroid": {
      const a = shape.equatorialCells;
      const c = shape.polarCells;
      // q/a^2 + dk^2/c^2 <= 1, cleared of denominators so that every operand is an integer.
      return c * c * inPlaneSquared(di, dj) + a * a * dk * dk <= a * a * c * c;
    }
    case "hexPrism":
      return hexDistance(di, dj) <= shape.hexRadiusCells && Math.abs(dk) <= (shape.layers - 1) / 2;
  }
}

function validate(shape: LatticeShape): void {
  switch (shape.kind) {
    case "ball":
      requirePositiveInteger(shape.radiusCells, "ball radius");
      return;
    case "spheroid":
      requirePositiveInteger(shape.equatorialCells, "spheroid equatorial semi-axis");
      requirePositiveInteger(shape.polarCells, "spheroid polar semi-axis");
      return;
    case "hexPrism":
      requirePositiveInteger(shape.hexRadiusCells, "prism hex radius");
      requirePositiveInteger(shape.layers, "prism layer count");
      if (shape.layers % 2 !== 1) throw new Error("prism layer count must be odd");
      return;
  }
}

/** Largest |di|, |dj| and |dk| any member can have. Axial indices reach 2R/sqrt(3), not R. */
export function shapeReach(shape: LatticeShape): { readonly inPlane: number; readonly axial: number } {
  validate(shape);
  switch (shape.kind) {
    case "ball":
      return { inPlane: Math.ceil((2 * shape.radiusCells) / Math.sqrt(3)) + 1, axial: shape.radiusCells };
    case "spheroid":
      return {
        inPlane: Math.ceil((2 * shape.equatorialCells) / Math.sqrt(3)) + 1,
        axial: shape.polarCells,
      };
    case "hexPrism":
      return { inPlane: shape.hexRadiusCells, axial: (shape.layers - 1) / 2 };
  }
}

/** Member offsets from the centre site, in ascending (dk, dj, di) order. */
export function shapeOffsets(shape: LatticeShape): Offset[] {
  const reach = shapeReach(shape);
  const offsets: Offset[] = [];
  for (let dk = -reach.axial; dk <= reach.axial; dk++) {
    for (let dj = -reach.inPlane; dj <= reach.inPlane; dj++) {
      for (let di = -reach.inPlane; di <= reach.inPlane; di++) {
        if (contains(shape, di, dj, dk)) offsets.push([di, dj, dk]);
      }
    }
  }
  // A member on the edge of the enumeration box would mean the box truncated the set.
  for (const [di, dj] of offsets) {
    if (shape.kind !== "hexPrism" && (Math.abs(di) === reach.inPlane || Math.abs(dj) === reach.inPlane)) {
      throw new Error("shape enumeration box is too small");
    }
  }
  return offsets;
}

/** Flat cell indices of the shape centred on `center`. Throws if any member leaves the array. */
export function shapeSites(
  dims: Dims,
  center: readonly [number, number, number],
  shape: LatticeShape,
): number[] {
  const sites: number[] = [];
  for (const [di, dj, dk] of shapeOffsets(shape)) {
    const i = center[0] + di;
    const j = center[1] + dj;
    const k = center[2] + dk;
    if (i < 0 || i >= dims.nx || j < 0 || j >= dims.ny || k < 0 || k >= dims.nz) {
      throw new Error("shape does not fit the lattice array");
    }
    sites.push(idx(dims, i, j, k));
  }
  return sites;
}

/**
 * The continuum body with the volume of the attached sites (plan, WP1 protocol item 2).
 * A ball becomes the sphere of that volume; a spheroid keeps its axis ratio and is scaled to
 * that volume; a prism of hex radius r and t layers is the union of its sites' own cells, a
 * hexagon of area (sqrt(3)/2)(3r^2 + 3r + 1), i.e. circumradius sqrt(r^2 + r + 1/3), by t cells.
 */
export function continuumBody(shape: LatticeShape, siteCount: number): ContinuumBody {
  validate(shape);
  requirePositiveInteger(siteCount, "site count");
  const volume = siteCount * SITE_VOLUME_CELLS;
  switch (shape.kind) {
    case "ball":
      return { kind: "sphere", radius: Math.cbrt((3 * volume) / (4 * Math.PI)) };
    case "spheroid": {
      const a = shape.equatorialCells;
      const c = shape.polarCells;
      const scale = Math.cbrt(volume / ((4 / 3) * Math.PI * a * a * c));
      return { kind: "spheroid", equatorial: a * scale, polar: c * scale };
    }
    case "hexPrism": {
      const r = shape.hexRadiusCells;
      if (siteCount !== (3 * r * r + 3 * r + 1) * shape.layers) {
        throw new Error("prism site count does not match its hex radius and layer count");
      }
      return { kind: "hexPrism", circumradius: Math.sqrt(r * r + r + 1 / 3), halfLength: shape.layers / 2 };
    }
  }
}

/** Radius of the smallest origin-centred sphere that contains the continuum body, in cells. */
export function circumscribedRadius(body: ContinuumBody): number {
  switch (body.kind) {
    case "sphere":
      return body.radius;
    case "spheroid":
      return Math.max(body.equatorial, body.polar);
    case "hexPrism":
      return Math.hypot(body.circumradius, body.halfLength);
  }
}

/** Volume of the continuum body in cells^3. */
export function continuumVolume(body: ContinuumBody): number {
  switch (body.kind) {
    case "sphere":
      return (4 / 3) * Math.PI * body.radius ** 3;
    case "spheroid":
      return (4 / 3) * Math.PI * body.equatorial * body.equatorial * body.polar;
    case "hexPrism":
      return ((3 * Math.sqrt(3)) / 2) * body.circumradius * body.circumradius * 2 * body.halfLength;
  }
}

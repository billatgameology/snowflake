// Numerics verification only (decision 0063 item 4): an independent continuum reference for the
// known-answer cases. It shares nothing with the oracle: no lattice, no stencil, no relaxation.
//
// Method: walk on spheres. A Brownian walker inside a region leaves the largest sphere centred on
// it at a uniformly distributed point, so it can jump there in one step. The probability u(x)
// that a walker from x reaches the body before the cavity wall is the harmonic function with
// u = 1 on the body and u = 0 on the wall.
//
// Two quantities are estimated.
//  1. Cavity radius. For the EMPTY cavity, 1/R_eff = E[1/rho_exit] for walkers from the centre:
//     the regular part of the cavity's Green's function at its centre. A sphere gives its radius.
//  2. Capacitance in the cavity. In the gap between body and wall the average of u over an
//     origin-centred sphere of radius s is A + C/s (every higher multipole averages to zero), so
//     two radii give C = (mean1 - mean2) / (1/s1 - 1/s2). C is the capacitance of the body inside
//     the cavity in the convention C(sphere) = radius. Both spheres must lie wholly in the gap.
//
// Randomness is the project's counter-based hash: a pure function of (seed, walker, tick), so a
// result does not depend on evaluation order. Pure module: no Node APIs.

import { hashCounter } from "@vcc/core";

/** Stream id of this harness's walks; distinct from the solver's noise streams (1 and 2). */
export const STREAM_KNOWN_ANSWER_WALK = 0x4b41;

export type WalkBody =
  | { readonly kind: "none" }
  | { readonly kind: "sphere"; readonly radius: number }
  | { readonly kind: "spheroid"; readonly equatorial: number; readonly polar: number }
  /** Regular hexagonal prism, corners on the x axis, axis along z. */
  | { readonly kind: "hexPrism"; readonly circumradius: number; readonly halfLength: number }
  | { readonly kind: "box"; readonly halfX: number; readonly halfY: number; readonly halfZ: number }
  /**
   * Union of solid cylinders coaxial with the z axis, each of `radius` over zMin <= z <= zMax: a
   * disc is one; a staircase of ring cells is its filled layers (WP4 V1-V3 protocol, item 1).
   */
  | {
      readonly kind: "coaxialCylinders";
      readonly cylinders: ReadonlyArray<{ readonly radius: number; readonly zMin: number; readonly zMax: number }>;
    };

export type WalkCavity =
  | { readonly kind: "sphere"; readonly radius: number }
  /** Regular hexagonal prism, corners on the x axis, axis along z. */
  | { readonly kind: "hexPrism"; readonly circumradius: number; readonly halfHeight: number };

export interface WalkOptions {
  readonly walkers: number;
  readonly seed: number;
  /** Capture thickness: a walker within this distance of a surface has arrived. Same unit as the geometry. */
  readonly epsilon: number;
}

export interface Estimate {
  readonly value: number;
  readonly standardError: number;
  readonly walkers: number;
}

const HALF_SQRT3 = Math.sqrt(3) / 2;
const INV_SQRT3 = 1 / Math.sqrt(3);
const MAX_STEPS = 20_000;

/** Signed distance to a regular hexagon of the given apothem with corners on the x axis (negative inside). */
export function hexagonSignedDistance(x: number, y: number, apothem: number): number {
  let px = Math.abs(x);
  let py = Math.abs(y);
  // Reflect into the sextant whose edge is the horizontal one at y = apothem.
  const projection = Math.min(-HALF_SQRT3 * px + 0.5 * py, 0);
  px -= 2 * projection * -HALF_SQRT3;
  py -= 2 * projection * 0.5;
  const halfEdge = INV_SQRT3 * apothem;
  px -= Math.min(Math.max(px, -halfEdge), halfEdge);
  py -= apothem;
  const length = Math.hypot(px, py);
  return py >= 0 ? length : -length;
}

/** Distance from an interior point to the cavity wall (negative outside). */
export function cavityDistance(cavity: WalkCavity, x: number, y: number, z: number): number {
  if (cavity.kind === "sphere") return cavity.radius - Math.hypot(x, y, z);
  const side = -hexagonSignedDistance(x, y, HALF_SQRT3 * cavity.circumradius);
  const cap = cavity.halfHeight - Math.abs(z);
  return Math.min(side, cap);
}

/**
 * A lower bound on the distance from an exterior point to the body (non-positive inside).
 * Exact for the sphere, the prism, the box and the union of coaxial cylinders (the distance to a
 * union is the least distance to its members). For the spheroid it is (t - 1) * min(semi-axes),
 * where the point lies on the spheroid scaled by t: a convex body and its dilate are at least
 * that far apart. A lower bound keeps the walk exact; it only shortens some steps.
 */
export function bodyDistance(body: WalkBody, x: number, y: number, z: number): number {
  switch (body.kind) {
    case "none":
      return Infinity;
    case "sphere":
      return Math.hypot(x, y, z) - body.radius;
    case "spheroid": {
      const a = body.equatorial;
      const c = body.polar;
      const scale = Math.sqrt((x * x + y * y) / (a * a) + (z * z) / (c * c));
      return (scale - 1) * Math.min(a, c);
    }
    case "hexPrism": {
      const planar = hexagonSignedDistance(x, y, HALF_SQRT3 * body.circumradius);
      const axial = Math.abs(z) - body.halfLength;
      const outside = Math.hypot(Math.max(planar, 0), Math.max(axial, 0));
      return outside + Math.min(Math.max(planar, axial), 0);
    }
    case "box": {
      const qx = Math.abs(x) - body.halfX;
      const qy = Math.abs(y) - body.halfY;
      const qz = Math.abs(z) - body.halfZ;
      const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0));
      return outside + Math.min(Math.max(qx, qy, qz), 0);
    }
    case "coaxialCylinders": {
      // Each member's signed distance in the meridian plane: radial excess dr = rho - radius and
      // axial excess dz; outside it is hypot(max(dr, 0), max(dz, 0)), inside max(dr, dz) < 0.
      // Every branch is at least max(dr, dz), so a member with max(dr, dz) >= the best so far
      // cannot lower the minimum and is skipped without changing the result.
      const rho = Math.hypot(x, y);
      let nearest = Infinity;
      for (const cylinder of body.cylinders) {
        const dr = rho - cylinder.radius;
        const dz = Math.max(cylinder.zMin - z, z - cylinder.zMax);
        if (Math.max(dr, dz) >= nearest) continue;
        let distance: number;
        if (dr > 0) distance = dz > 0 ? Math.sqrt(dr * dr + dz * dz) : dr;
        else distance = dz > 0 ? dz : Math.max(dr, dz);
        if (distance < nearest) nearest = distance;
      }
      return nearest;
    }
  }
}

function validateOptions(options: WalkOptions): void {
  if (!Number.isSafeInteger(options.walkers) || options.walkers <= 1) {
    throw new Error("walk needs an integer number of walkers above one");
  }
  if (!Number.isSafeInteger(options.seed) || options.seed < 0 || options.seed > 0xffffffff) {
    throw new Error("walk seed must be a uint32");
  }
  if (!Number.isFinite(options.epsilon) || options.epsilon <= 0) {
    throw new Error("walk capture thickness must be finite and positive");
  }
}

function uniform(seed: number, walker: number, tick: number): number {
  return hashCounter(seed, walker, tick, STREAM_KNOWN_ANSWER_WALK) / 4294967296;
}

interface WalkEnd {
  hitBody: boolean;
  exitRadius: number;
}

/** One walker from a point on the sphere of radius `launchRadius` (or from the centre when it is 0). */
function walkOne(
  body: WalkBody,
  cavity: WalkCavity,
  launchRadius: number,
  options: WalkOptions,
  walker: number,
  end: WalkEnd,
): void {
  const { seed, epsilon } = options;
  let x = 0;
  let y = 0;
  let z = 0;
  if (launchRadius > 0) {
    const cosine = 1 - 2 * uniform(seed, walker, 0);
    const sine = Math.sqrt(Math.max(0, 1 - cosine * cosine));
    const azimuth = 2 * Math.PI * uniform(seed, walker, 1);
    x = launchRadius * sine * Math.cos(azimuth);
    y = launchRadius * sine * Math.sin(azimuth);
    z = launchRadius * cosine;
  }
  for (let step = 0; step < MAX_STEPS; step++) {
    const toBody = bodyDistance(body, x, y, z);
    if (toBody <= epsilon) {
      end.hitBody = true;
      end.exitRadius = Math.hypot(x, y, z);
      return;
    }
    const toWall = cavityDistance(cavity, x, y, z);
    if (toWall <= epsilon) {
      end.hitBody = false;
      end.exitRadius = Math.hypot(x, y, z);
      return;
    }
    const jump = Math.min(toBody, toWall);
    const cosine = 1 - 2 * uniform(seed, walker, 2 + 2 * step);
    const sine = Math.sqrt(Math.max(0, 1 - cosine * cosine));
    const azimuth = 2 * Math.PI * uniform(seed, walker, 3 + 2 * step);
    x += jump * sine * Math.cos(azimuth);
    y += jump * sine * Math.sin(azimuth);
    z += jump * cosine;
  }
  throw new Error("a walker did not arrive within the step limit");
}

/** R_eff of the empty cavity seen from its centre: 1 / E[1/rho_exit]. */
export function cavityRadiusByWalk(cavity: WalkCavity, options: WalkOptions): Estimate {
  validateOptions(options);
  const end: WalkEnd = { hitBody: false, exitRadius: 0 };
  const empty: WalkBody = { kind: "none" };
  let sum = 0;
  let sumOfSquares = 0;
  for (let walker = 0; walker < options.walkers; walker++) {
    walkOne(empty, cavity, 0, options, walker, end);
    const inverse = 1 / end.exitRadius;
    sum += inverse;
    sumOfSquares += inverse * inverse;
  }
  const n = options.walkers;
  const mean = sum / n;
  const variance = Math.max(0, sumOfSquares / n - mean * mean);
  const meanError = Math.sqrt(variance / (n - 1));
  // R = 1/mean, so its standard error is meanError / mean^2 to first order.
  return { value: 1 / mean, standardError: meanError / (mean * mean), walkers: n };
}

/** Probability of reaching the body before the wall, averaged over the sphere of radius `launchRadius`. */
export function sphereAverageHitProbability(
  body: WalkBody,
  cavity: WalkCavity,
  launchRadius: number,
  options: WalkOptions,
): Estimate {
  validateOptions(options);
  if (!Number.isFinite(launchRadius) || launchRadius <= 0) {
    throw new Error("launch radius must be finite and positive");
  }
  const end: WalkEnd = { hitBody: false, exitRadius: 0 };
  let hits = 0;
  for (let walker = 0; walker < options.walkers; walker++) {
    walkOne(body, cavity, launchRadius, options, walker, end);
    if (end.hitBody) hits++;
  }
  const n = options.walkers;
  const probability = hits / n;
  return {
    value: probability,
    standardError: Math.sqrt((probability * (1 - probability)) / (n - 1)),
    walkers: n,
  };
}

export interface WalkCapacitance {
  readonly capacitance: Estimate;
  readonly innerRadius: number;
  readonly outerRadius: number;
  readonly innerMean: Estimate;
  readonly outerMean: Estimate;
}

/**
 * Capacitance of the body inside the cavity from two sphere averages. The caller chooses the two
 * radii and is responsible for both spheres lying in the gap; this function checks only order.
 * The two averages use different seeds so that their errors are independent.
 */
export function capacitanceInCavityByWalk(
  body: WalkBody,
  cavity: WalkCavity,
  innerRadius: number,
  outerRadius: number,
  options: WalkOptions,
): WalkCapacitance {
  if (!(outerRadius > innerRadius)) throw new Error("outer launch radius must exceed the inner one");
  const innerMean = sphereAverageHitProbability(body, cavity, innerRadius, options);
  const outerMean = sphereAverageHitProbability(body, cavity, outerRadius, {
    ...options,
    seed: (options.seed ^ 0x9e3779b9) >>> 0,
  });
  const lever = 1 / innerRadius - 1 / outerRadius;
  return {
    capacitance: {
      value: (innerMean.value - outerMean.value) / lever,
      standardError: Math.hypot(innerMean.standardError, outerMean.standardError) / lever,
      walkers: innerMean.walkers + outerMean.walkers,
    },
    innerRadius,
    outerRadius,
    innerMean,
    outerMean,
  };
}

export interface FreeSpaceCapacitance {
  readonly capacitance: Estimate;
  readonly enclosureRadius: number;
  readonly inEnclosure: WalkCapacitance;
}

/**
 * Free-space capacitance: the body is placed at the centre of a large spherical enclosure and the
 * enclosure's effect is removed with 1/C_free = 1/C_enclosed + 1/R. For a centred body in a
 * concentric sphere that relation is exact up to (size/R)^3, which the enclosure factor makes
 * negligible beside the statistical error.
 */
export function freeSpaceCapacitanceByWalk(
  body: WalkBody,
  bodyCircumscribedRadius: number,
  options: WalkOptions,
  enclosureFactor = 40,
): FreeSpaceCapacitance {
  if (!(enclosureFactor >= 10)) throw new Error("enclosure factor must be at least 10");
  const enclosureRadius = enclosureFactor * bodyCircumscribedRadius;
  const inEnclosure = capacitanceInCavityByWalk(
    body,
    { kind: "sphere", radius: enclosureRadius },
    1.02 * bodyCircumscribedRadius,
    0.9 * enclosureRadius,
    options,
  );
  const enclosed = inEnclosure.capacitance.value;
  const free = 1 / (1 / enclosed + 1 / enclosureRadius);
  // dC_free/dC_enclosed = (C_free / C_enclosed)^2.
  const scale = (free / enclosed) ** 2;
  return {
    capacitance: {
      value: free,
      standardError: inEnclosure.capacitance.standardError * scale,
      walkers: inEnclosure.capacitance.walkers,
    },
    enclosureRadius,
    inEnclosure,
  };
}

// Numerics verification only (decision 0063 item 4): closed-form and published capacitances for
// the known-answer cases, transcribed in research/westbrook-2008.md with locators. Pure module.
//
// Convention (Westbrook et al., Eq. 2): a steady diffusion-limited body takes up
// 4*pi*D*C*(rho_inf - rho_s), so the capacitance C is a length and a sphere has C = radius.
// Every length here is in one consistent unit; the callers use cells.

import type { ContinuumBody } from "./shapes.ts";

function requirePositive(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be finite and positive, got ${String(value)}`);
  }
}

/** Oblate spheroid, equatorial semi-axis a > polar semi-axis c (Table 1 of the record). */
export function oblateCapacitance(equatorial: number, polar: number): number {
  requirePositive(equatorial, "equatorial semi-axis");
  requirePositive(polar, "polar semi-axis");
  if (!(equatorial > polar)) throw new Error("oblate form needs equatorial > polar");
  const eccentricity = Math.sqrt(1 - (polar * polar) / (equatorial * equatorial));
  return (equatorial * eccentricity) / Math.asin(eccentricity);
}

/** Prolate spheroid, polar (major) semi-axis c > equatorial (minor) semi-axis b (Table 1). */
export function prolateCapacitance(equatorial: number, polar: number): number {
  requirePositive(equatorial, "equatorial semi-axis");
  requirePositive(polar, "polar semi-axis");
  if (!(polar > equatorial)) throw new Error("prolate form needs polar > equatorial");
  const focal = Math.sqrt(polar * polar - equatorial * equatorial);
  return focal / Math.log((polar + focal) / equatorial);
}

/** Spheroid of revolution about its polar axis; reduces to the sphere when the axes are equal. */
export function spheroidCapacitance(equatorial: number, polar: number): number {
  if (equatorial === polar) {
    requirePositive(equatorial, "radius");
    return equatorial;
  }
  return equatorial > polar
    ? oblateCapacitance(equatorial, polar)
    : prolateCapacitance(equatorial, polar);
}

/** Fitted range of the published prism formula, as aspect ratio L/(2a). */
export const WESTBROOK_PRISM_ASPECT_RANGE = { min: 0.01, max: 50 } as const;

/**
 * Hexagonal prism, Westbrook, Hogan and Illingworth (arXiv physics/0610038v3, Eq. 3):
 * C = 0.58 * (1 + 0.95 * A^0.75) * a, with a the half corner-to-corner width (circumradius)
 * and A = L/(2a). An EMPIRICAL FIT to Monte Carlo values, stated good to about 1 percent,
 * not a closed form.
 */
export function westbrookPrismCapacitance(circumradius: number, length: number): number {
  requirePositive(circumradius, "prism circumradius");
  requirePositive(length, "prism length");
  const aspect = length / (2 * circumradius);
  if (aspect < WESTBROOK_PRISM_ASPECT_RANGE.min || aspect > WESTBROOK_PRISM_ASPECT_RANGE.max) {
    throw new Error(`aspect ratio ${String(aspect)} is outside the published fit range`);
  }
  return 0.58 * (1 + 0.95 * aspect ** 0.75) * circumradius;
}

/** Aspect ratio L/(2a) of a continuum prism in the published convention. */
export function prismAspect(circumradius: number, halfLength: number): number {
  return halfLength / circumradius;
}

/** Published or exact free-space capacitance of a continuum body, with its provenance. */
export function publishedFreeSpaceCapacitance(body: ContinuumBody): {
  readonly capacitance: number;
  readonly kind: "exact" | "empirical-fit";
  readonly source: string;
} {
  switch (body.kind) {
    case "sphere":
      return { capacitance: body.radius, kind: "exact", source: "sphere, C = r" };
    case "spheroid":
      return {
        capacitance: spheroidCapacitance(body.equatorial, body.polar),
        kind: "exact",
        source: "spheroid closed form (McDonald 1963, quoted in research/westbrook-2008.md Table 1)",
      };
    case "hexPrism":
      return {
        capacitance: westbrookPrismCapacitance(body.circumradius, 2 * body.halfLength),
        kind: "empirical-fit",
        source: "Westbrook, Hogan and Illingworth, arXiv physics/0610038v3 Eq. 3",
      };
  }
}

/**
 * Sphere with a constant attachment coefficient in free space: the diffusive resistance 1/R and
 * the kinetic resistance x0/(alphaHK * R^2) add. Equals R*B/(1 + B) with B = alphaHK*R/x0.
 */
export function kineticSphereCapacitance(radius: number, x0: number, alphaHKConstant: number): number {
  requirePositive(radius, "radius");
  requirePositive(x0, "kinetic length");
  requirePositive(alphaHKConstant, "constant alphaHK");
  return 1 / (1 / radius + x0 / (alphaHKConstant * radius * radius));
}

/**
 * Leading-order capacitance of a small centred body inside a cavity held at the far-field value:
 * 1/C_cavity = 1/C_free - 1/R_eff, with R_eff the cavity's radius seen from its centre
 * (1/R_eff is the regular part of the cavity Green's function at the centre). Exact for a
 * concentric spherical cavity.
 */
export function capacitanceInCavity(freeSpace: number, cavityRadius: number): number {
  requirePositive(freeSpace, "free-space capacitance");
  requirePositive(cavityRadius, "cavity radius");
  if (!(cavityRadius > freeSpace)) throw new Error("cavity radius must exceed the capacitance");
  return 1 / (1 / freeSpace - 1 / cavityRadius);
}

/** Inverse of `capacitanceInCavity`. */
export function freeSpaceFromCavity(inCavity: number, cavityRadius: number): number {
  requirePositive(inCavity, "cavity capacitance");
  requirePositive(cavityRadius, "cavity radius");
  return 1 / (1 / inCavity + 1 / cavityRadius);
}

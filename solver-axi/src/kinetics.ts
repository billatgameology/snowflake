// Transport constants from core and the crystal-face closure (WP4 V1-V3 protocol, item 2:
// "SI units; D = diffusivity(P), c_sat = cSat(T), X0 = kineticLength(T, P), vKin and C_ICE from
// core", and "Crystal"). Kinetics are imported unchanged from core/src/libbrecht.ts. The V1-V3
// arms are a perfect absorber and a constant attachment coefficient; each is a named option and
// is recorded with every result.
//
// The WP4 V1b protocol (registered 2026-12-01) adds a third named arm, `uniform-facet` (facet
// basal or prism, set M1): every crystal face takes core's alphaHK(facet, T, s, M1) at its own
// surface value s. This module holds that arm's closure (V1b item 2) and its Jacobian coefficient
// (V1b item 3): the surface value s_P of a boundary cell solves
//   (sigma_P - s) / (h/2) = alphaHK(facet, T, s) s / (F X0)
// on [0, sigma_P] by bisection to adjacent doubles, keeping the end with the smaller residual;
// each crystal face of the cell then has G = D A / (h/2 + F X0 / alphaHK(facet, T, s_P)), and the
// Jacobian coefficient is phi'(s) = alphaHK(s) (1 + sigma0 / s), the derivative of s alphaHK(s),
// set to zero wherever alphaHK(s) is zero. The law is core's alphaHK in its prepared form,
// alphaHKFromPrepared, which core keeps bit-identical to alphaHK. Pure module: no Node APIs.
//
// The WP4 V4 protocol (registered 2026-12-01) adds a fourth named arm, `top-terrace` (set M1):
// terrace.ts classifies every boundary cell, and a top-terrace cell takes core's
// alphaHK(facet, T, s, M1) of its run's facet (basal on basal-facing runs, prism on prism-facing
// runs) with F = 1, every other boundary cell coefficient one with the window F (V4 item 2,
// "Closure"). `cellClosure` below is that per-cell closure: V1b item 2's closure with the cell's
// own law and F, or the linear coefficient-one closure G = D A / (h/2 + F X0), which holds for
// either sign of the cell value; one coefficient per cell, shared by its crystal faces.

import {
  C_ICE,
  alphaHKFromPrepared,
  cSat,
  diffusivity,
  kineticLength,
  prepareAlphaHK,
  vKin,
  type PreparedAlphaHK,
} from "@vcc/core";

/** The two facets a uniform-facet arm can take (V1b item 1). */
export type AxiFacet = "basal" | "prism";
export const AXI_FACETS: readonly AxiFacet[] = ["basal", "prism"];
/** The kinetic parameter set of the uniform-facet arm: core's frozen M1 (V1b item 1). */
export const AXI_UNIFORM_FACET_SET = "M1" as const;

/** The kinetic parameter set of the top-terrace arm: core's frozen M1 (V4 item 1). */
export const AXI_TOP_TERRACE_SET = "M1" as const;

export type AxiArm =
  | { readonly kind: "perfect-absorber" }
  | { readonly kind: "constant"; readonly alphaHK: number }
  | { readonly kind: "uniform-facet"; readonly facet: AxiFacet; readonly set: typeof AXI_UNIFORM_FACET_SET }
  | { readonly kind: "top-terrace"; readonly set: typeof AXI_TOP_TERRACE_SET };

/** The V1-V3 arms, whose crystal conductance does not depend on the field. */
export type AxiLinearArm = Exclude<AxiArm, { readonly kind: "uniform-facet" } | { readonly kind: "top-terrace" }>;
/** The V1b arm: one core facet law on every crystal face, at each face's own surface value. */
export type AxiUniformFacetArm = Extract<AxiArm, { readonly kind: "uniform-facet" }>;
/** The V4 arm: the design note's rule for stepped surfaces, by terrace.ts's classification. */
export type AxiTopTerraceArm = Extract<AxiArm, { readonly kind: "top-terrace" }>;

export const AXI_ARM_KINDS = ["perfect-absorber", "constant", "uniform-facet", "top-terrace"] as const;

export interface AxiConditions {
  readonly tempC: number;
  readonly pressurePa: number;
  /** Far-field supersaturation, a fraction. */
  readonly sigmaInfinity: number;
}

/** The constants the discretization uses, all from core, SI units. */
export interface AxiPhysics {
  /** D, m^2/s. */
  readonly diffusivityM2S: number;
  /** c_sat, molecules per m^3. */
  readonly cSatPerM3: number;
  /** X0, m. */
  readonly kineticLengthM: number;
  /** vKin, m/s. */
  readonly vKinMS: number;
  /** C_ICE, molecules per m^3. */
  readonly cIcePerM3: number;
}

export function validateConditions(conditions: AxiConditions): void {
  if (!Number.isFinite(conditions.tempC)) throw new Error("solver-axi: temperature must be finite");
  if (!Number.isFinite(conditions.pressurePa) || conditions.pressurePa <= 0) {
    throw new Error("solver-axi: pressure must be finite and positive");
  }
  if (!Number.isFinite(conditions.sigmaInfinity) || conditions.sigmaInfinity <= 0) {
    throw new Error("solver-axi: far-field supersaturation must be finite and positive");
  }
}

export function validateArm(arm: AxiArm): void {
  if (arm.kind === "perfect-absorber") return;
  if (arm.kind === "constant") {
    if (!Number.isFinite(arm.alphaHK) || arm.alphaHK <= 0 || arm.alphaHK > 1) {
      throw new Error(`solver-axi: a constant alphaHK must lie in (0, 1], got ${String(arm.alphaHK)}`);
    }
    return;
  }
  if (arm.kind === "uniform-facet") {
    const facet = (arm as { facet?: unknown }).facet;
    const set = (arm as { set?: unknown }).set;
    if (!AXI_FACETS.includes(facet as AxiFacet) || set !== AXI_UNIFORM_FACET_SET) {
      throw new Error(
        `solver-axi: unknown arm uniform-facet with facet ${String(facet)} and set ${String(set)}; ` +
          "the registered arm takes facet basal or prism and set M1",
      );
    }
    return;
  }
  if (arm.kind === "top-terrace") {
    const set = (arm as { set?: unknown }).set;
    if (set !== AXI_TOP_TERRACE_SET) {
      throw new Error(`solver-axi: unknown arm top-terrace with set ${String(set)}; the registered arm takes set M1`);
    }
    return;
  }
  throw new Error(`solver-axi: unknown arm ${String((arm as { kind?: unknown }).kind)}`);
}

export function axiPhysics(conditions: AxiConditions): AxiPhysics {
  validateConditions(conditions);
  return {
    diffusivityM2S: diffusivity(conditions.pressurePa),
    cSatPerM3: cSat(conditions.tempC),
    kineticLengthM: kineticLength(conditions.tempC, conditions.pressurePa),
    vKinMS: vKin(conditions.tempC),
    cIcePerM3: C_ICE,
  };
}

/**
 * Conductance (m^3/s) of one crystal face of an empty cell: D A / (h/2 + F X0 / alphaHK), or
 * D A / (h/2) for the perfect absorber. `halfWidthM` is h/2, the distance from the cell's centre
 * to the face; the uptake through the face is c_sat G sigma_P. The uniform-facet arm's conductance
 * depends on the field; operator.ts builds it face by face with `crystalFaceConductanceAt`.
 */
export function crystalFaceConductance(
  physics: AxiPhysics,
  arm: AxiLinearArm,
  areaM2: number,
  halfWidthM: number,
  areaFactor: number,
): number {
  if (arm.kind === "perfect-absorber") return (physics.diffusivityM2S * areaM2) / halfWidthM;
  return (physics.diffusivityM2S * areaM2) / (halfWidthM + (areaFactor * physics.kineticLengthM) / arm.alphaHK);
}

/**
 * Conductance (m^3/s) of one crystal face for a given attachment coefficient (V1b item 2):
 * D A / (h/2 + F X0 / coefficient), written in the order of `crystalFaceConductance`, so that a
 * constant coefficient gives the constant arm's conductance bit for bit. A zero coefficient gives
 * zero (F X0 / 0 is infinite), never NaN.
 */
export function crystalFaceConductanceAt(
  physics: AxiPhysics,
  areaM2: number,
  halfWidthM: number,
  areaFactor: number,
  coefficient: number,
): number {
  return (physics.diffusivityM2S * areaM2) / (halfWidthM + (areaFactor * physics.kineticLengthM) / coefficient);
}

/** The facet law of a uniform-facet arm at temperature T, prepared once (V1b items 2 and 3). */
export interface AxiFacetLaw {
  readonly facet: AxiFacet;
  readonly set: typeof AXI_UNIFORM_FACET_SET;
  readonly tempC: number;
  /**
   * sigma0 of the facet under M1 at T, a fraction: the law is A exp(-sigma0 / s) with A and sigma0
   * constant at T (both prefactors are 1 under M1 at -15 C), so d(s alphaHK(s))/ds is
   * alphaHK(s) (1 + sigma0 / s) for any A.
   */
  readonly sigma0: number;
  readonly prepared: PreparedAlphaHK;
}

export function facetLaw(arm: AxiUniformFacetArm, tempC: number): AxiFacetLaw {
  validateArm(arm);
  if (!Number.isFinite(tempC)) throw new Error("solver-axi: temperature must be finite");
  const prepared = prepareAlphaHK(tempC, arm.set);
  return {
    facet: arm.facet,
    set: arm.set,
    tempC,
    sigma0: arm.facet === "basal" ? prepared.basalSigma0 : prepared.prismSigma0,
    prepared,
  };
}

/** core's alphaHK(facet, T, s, M1) through its prepared form (bit-identical); zero at s <= 0. */
export function facetCoefficient(law: AxiFacetLaw, s: number): number {
  return alphaHKFromPrepared(law.facet, s, law.prepared);
}

/** Bisection steps allowed to reach adjacent doubles on [0, sigma_P] (about 60 are used; a guard). */
const SURFACE_BISECTION_GUARD = 4096;

/**
 * The surface value s_P of a boundary cell with cell value `sigmaP` (V1b item 2): the root of
 *   g(s) = (sigma_P - s) / (h/2) - alphaHK(facet, T, s) s / (F X0)
 * on [0, sigma_P], by bisection to adjacent doubles, keeping the end with the smaller |g| (the
 * lower end on a tie). g falls and its kinetic term rises in s, g(0) > 0 and g(sigma_P) <= 0, so
 * the root is unique. With sigma_P <= 0 the face carries nothing and s_P = 0. The Newton solver
 * imports this function (it is not called through another function of this module), so a module
 * replacement of it reaches the solver (V1b item 8, the cell-value closure control).
 */
export function surfaceValue(
  law: AxiFacetLaw,
  sigmaP: number,
  areaFactor: number,
  halfWidthM: number,
  kineticLengthM: number,
): number {
  if (!Number.isFinite(sigmaP)) throw new Error(`solver-axi closure: cell value ${String(sigmaP)} is not finite`);
  if (!(sigmaP > 0)) return 0;
  const kinetic = areaFactor * kineticLengthM;
  const residual = (s: number): number => (sigmaP - s) / halfWidthM - (facetCoefficient(law, s) * s) / kinetic;
  let low = 0;
  let high = sigmaP;
  for (let step = 0; ; step++) {
    if (step > SURFACE_BISECTION_GUARD) throw new Error("solver-axi closure: bisection did not reach adjacent doubles");
    const middle = 0.5 * (low + high);
    if (middle === low || middle === high) break;
    if (residual(middle) > 0) low = middle;
    else high = middle;
  }
  return Math.abs(residual(low)) <= Math.abs(residual(high)) ? low : high;
}

/**
 * phi'(s) = alphaHK(s) (1 + sigma0 / s), the derivative of s alphaHK(s) for M1's A exp(-sigma0/s)
 * (V1b item 3). Zero wherever alphaHK(s) is zero, which covers s <= 0 and the positive s at which
 * the exponential underflows; there sigma0 / s may be infinite and the product would be NaN.
 */
export function jacobianCoefficient(law: AxiFacetLaw, s: number): number {
  const coefficient = facetCoefficient(law, s);
  if (coefficient === 0) return 0;
  return coefficient * (1 + law.sigma0 / s);
}

// ---------------------------------------------------------------------------------------------
// The top-terrace arm's per-cell closure (WP4 V4 protocol, registered 2026-12-01, item 2).

/** The two M1 laws a top-terrace cell can take: its run's facet, prepared once at T (V4 item 2). */
export interface AxiTopTerraceLaws {
  readonly basal: AxiFacetLaw;
  readonly prism: AxiFacetLaw;
}

export function topTerraceLaws(arm: AxiTopTerraceArm, tempC: number): AxiTopTerraceLaws {
  validateArm(arm);
  if (arm.kind !== "top-terrace") throw new Error("solver-axi: top-terrace laws need the top-terrace arm");
  return {
    basal: facetLaw({ kind: "uniform-facet", facet: "basal", set: arm.set }, tempC),
    prism: facetLaw({ kind: "uniform-facet", facet: "prism", set: arm.set }, tempC),
  };
}

/**
 * The surface value of a linear closure with a constant coefficient (reported only; it plays no
 * part in a solve): (sigma_P - s) / (h/2) = coefficient s / (F X0), so
 * s = sigma_P F X0 / (F X0 + coefficient h/2), for either sign of sigma_P.
 */
export function linearSurfaceValue(
  coefficient: number,
  sigmaP: number,
  areaFactor: number,
  halfWidthM: number,
  kineticLengthM: number,
): number {
  if (!Number.isFinite(sigmaP)) throw new Error(`solver-axi closure: cell value ${String(sigmaP)} is not finite`);
  return (sigmaP * (areaFactor * kineticLengthM)) / (areaFactor * kineticLengthM + coefficient * halfWidthM);
}

/** One boundary cell's closure at its cell value: s_P, the coefficient and the Jacobian coefficient. */
export interface AxiCellClosure {
  readonly surface: number;
  readonly coefficient: number;
  readonly derivative: number;
}

/**
 * The closure of one boundary cell under its own law (V4 item 2, "Closure"). With a facet law (a
 * top-terrace cell, called with F = 1): V1b item 2's closure, s_P from `surfaceValue`, the
 * coefficient alphaHK(facet, T, s_P) and the Jacobian coefficient phi'(s_P) (V1b item 3). With
 * `law` null (coefficient one, called with the window F): coefficient one, so each crystal face has
 * G = D A / (h/2 + F X0), linear in the field for either sign of the cell value, and its Jacobian
 * coefficient is one, so J = G (V4 item 3, "Convexity"); s_P is the linear closure's, reported only.
 * The coefficient is the cell's one coefficient, shared by its crystal faces.
 */
export function cellClosure(
  law: AxiFacetLaw | null,
  sigmaP: number,
  areaFactor: number,
  halfWidthM: number,
  kineticLengthM: number,
): AxiCellClosure {
  if (law === null) {
    return { surface: linearSurfaceValue(1, sigmaP, areaFactor, halfWidthM, kineticLengthM), coefficient: 1, derivative: 1 };
  }
  const s = surfaceValue(law, sigmaP, areaFactor, halfWidthM, kineticLengthM);
  return { surface: s, coefficient: facetCoefficient(law, s), derivative: jacobianCoefficient(law, s) };
}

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
//
// The WP4 January protocol (registered 2026-12-01, items 1 to 3) adds two named arms for stepped
// surfaces, both set M1: `all-top`, every run a top terrace (its classification is stepped.ts's),
// and `slope`, whose basal- and prism-facing cells take the composite coefficient
// c(s) = g + (1 - g) alphaHK(facet, T, s, M1), with g from the tilt of the fill-corrected surface over
// a window of `tiltWindowM` (4e-7 m, or 8e-7 m for the second window; nothing else), and whose kink
// and concave cells take coefficient one. Its three constants are this plan's numerical choices
// (January item 2, "design"): the surface diffusion length x_s, 10 nm on both facets, and the step
// heights a, 0.37 nm basal-facing and 0.39 nm prism-facing. This module holds the composite closure
// (January item 3, "Closure"): V1b item 2's bisection with c(s) in place of alphaHK(facet, T, s), and
// the Jacobian coefficient c(s) + ((1 - g) alphaHK(facet, T, s)) (sigma0 / s) in that grouping, or
// c(s) where alphaHK(facet, T, s) is zero. For fixed g, s c(s) is convex and nondecreasing. The
// conditional floor arm (`all-top-floor`, January item 5) is built only if its trigger fires; it is
// not built here. Numerics and development evidence only: no physical or validation claim.
//
// The WP4 follow-up protocol on corner cells (registered 2026-12-05, items 1 and 2) adds one named
// arm, `corner-basal` (set M1): all-top, except that kink and concave cells take core's M1 basal law
// at their own surface value, by V1b item 2's closure (cellClosure below, with the basal law), with
// the window F they have under all-top. Its classification is stepped.ts's; it takes all-top's
// stepped path (isSteppedArm, steppedLaws, newton.ts's stepped entry, check 5's second start) and
// adds no constant and no parameter. The basal law on those cells is the plan's isolation device, not
// a sourced law for kink or concave sites.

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

/** The kinetic parameter sets of January's two arms: core's frozen M1 (January item 1). */
export const AXI_ALL_TOP_SET = "M1" as const;
export const AXI_SLOPE_SET = "M1" as const;
/** The slope arm's tilt windows R_w, m: 0.4 um, and 0.8 um for the second window (January items 1 and 5). */
export const AXI_SLOPE_TILT_WINDOWS_M: readonly number[] = [4e-7, 8e-7];
/** x_s, the surface diffusion length of the slope arm's g, m, on both facets (January item 2, design). */
export const AXI_SLOPE_SURFACE_DIFFUSION_LENGTH_M = 1e-8;
/** a, the step height of the slope arm's g on basal-facing cells, m (January item 2, design). */
export const AXI_SLOPE_STEP_HEIGHT_BASAL_M = 3.7e-10;
/** a, the step height of the slope arm's g on prism-facing cells, m (January item 2, design). */
export const AXI_SLOPE_STEP_HEIGHT_PRISM_M = 3.9e-10;

/** The kinetic parameter set of the corner-basal arm: core's frozen M1 (follow-up protocol item 1). */
export const AXI_CORNER_BASAL_SET = "M1" as const;

export type AxiArm =
  | { readonly kind: "perfect-absorber" }
  | { readonly kind: "constant"; readonly alphaHK: number }
  | { readonly kind: "uniform-facet"; readonly facet: AxiFacet; readonly set: typeof AXI_UNIFORM_FACET_SET }
  | { readonly kind: "top-terrace"; readonly set: typeof AXI_TOP_TERRACE_SET }
  | { readonly kind: "all-top"; readonly set: typeof AXI_ALL_TOP_SET }
  | { readonly kind: "slope"; readonly set: typeof AXI_SLOPE_SET; readonly tiltWindowM: number }
  | { readonly kind: "corner-basal"; readonly set: typeof AXI_CORNER_BASAL_SET };

/** The V1-V3 arms, whose crystal conductance does not depend on the field. */
export type AxiLinearArm = Exclude<
  AxiArm,
  | { readonly kind: "uniform-facet" }
  | { readonly kind: "top-terrace" }
  | { readonly kind: "all-top" }
  | { readonly kind: "slope" }
  | { readonly kind: "corner-basal" }
>;
/** The V1b arm: one core facet law on every crystal face, at each face's own surface value. */
export type AxiUniformFacetArm = Extract<AxiArm, { readonly kind: "uniform-facet" }>;
/** The V4 arm: the design note's rule for stepped surfaces, by terrace.ts's classification. */
export type AxiTopTerraceArm = Extract<AxiArm, { readonly kind: "top-terrace" }>;
/** January's first arm: every run a top terrace (stepped.ts's all-top classification). */
export type AxiAllTopArm = Extract<AxiArm, { readonly kind: "all-top" }>;
/** January's second arm: the composite coefficient with g from the tilt over the window (stepped.ts). */
export type AxiSlopeArm = Extract<AxiArm, { readonly kind: "slope" }>;
/** The follow-up's arm: all-top with core's M1 basal law on kink and concave cells (stepped.ts's corner-basal classification). */
export type AxiCornerBasalArm = Extract<AxiArm, { readonly kind: "corner-basal" }>;
/** January's two arms and the follow-up's corner-basal, solved by newton.ts's stepped entry. */
export type AxiSteppedArm = AxiAllTopArm | AxiSlopeArm | AxiCornerBasalArm;

export const AXI_ARM_KINDS = ["perfect-absorber", "constant", "uniform-facet", "top-terrace", "all-top", "slope", "corner-basal"] as const;

/** True for January's two arms, all-top and slope, and for the follow-up's corner-basal, which takes all-top's stepped path. */
export function isSteppedArm(arm: AxiArm): arm is AxiSteppedArm {
  return arm.kind === "all-top" || arm.kind === "slope" || arm.kind === "corner-basal";
}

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
  if (arm.kind === "all-top") {
    const set = (arm as { set?: unknown }).set;
    if (set !== AXI_ALL_TOP_SET) {
      throw new Error(`solver-axi: unknown arm all-top with set ${String(set)}; the registered arm takes set M1`);
    }
    return;
  }
  if (arm.kind === "slope") {
    const set = (arm as { set?: unknown }).set;
    const window = (arm as { tiltWindowM?: unknown }).tiltWindowM;
    if (set !== AXI_SLOPE_SET || typeof window !== "number" || !AXI_SLOPE_TILT_WINDOWS_M.includes(window)) {
      throw new Error(
        `solver-axi: unknown arm slope with set ${String(set)} and tiltWindowM ${String(window)}; ` +
          "the registered arm takes set M1 and tiltWindowM 4e-7 or 8e-7",
      );
    }
    return;
  }
  if (arm.kind === "corner-basal") {
    const set = (arm as { set?: unknown }).set;
    if (set !== AXI_CORNER_BASAL_SET) {
      throw new Error(`solver-axi: unknown arm corner-basal with set ${String(set)}; the registered arm takes set M1`);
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

// ---------------------------------------------------------------------------------------------
// January's arms (WP4 January protocol, registered 2026-12-01, items 1 to 3).

/**
 * The two M1 laws a facing cell of January's arms takes, by its facing, prepared once at T: the same
 * prepared laws as topTerraceLaws (both build them with facetLaw on set M1). Under corner-basal the
 * kink and concave cells take the basal one too (follow-up protocol item 2).
 */
export function steppedLaws(arm: AxiSteppedArm, tempC: number): AxiTopTerraceLaws {
  validateArm(arm);
  if (!isSteppedArm(arm)) throw new Error("solver-axi: the stepped laws need the all-top, slope or corner-basal arm");
  return {
    basal: facetLaw({ kind: "uniform-facet", facet: "basal", set: arm.set }, tempC),
    prism: facetLaw({ kind: "uniform-facet", facet: "prism", set: arm.set }, tempC),
  };
}

/**
 * The composite attachment coefficient of a slope facing cell (January items 2 and 3):
 * c(s) = g + (1 - g) alphaHK(facet, T, s, M1), the design note's 1 - (1 - alphaHK)(1 - g) evaluated
 * without cancellation; exactly alphaHK(facet, T, s) at g = 0 and exactly one at g = 1. The note's
 * literal order would round an alphaHK under 1.1e-16 to a zero coefficient at g = 0.
 */
export function alphaHKComposite(law: AxiFacetLaw, g: number, s: number): number {
  return g + (1 - g) * facetCoefficient(law, s);
}

/**
 * The surface value s_P of a slope facing cell (January item 3, "Closure"): V1b item 2's bisection
 * (surfaceValue's algorithm, line for line) on
 *   (sigma_P - s) / (h/2) = c(s) s / (F X0),  c(s) = alphaHKComposite(law, g, s),
 * over [0, sigma_P] to adjacent doubles, keeping the end with the smaller residual (the lower end on a
 * tie); s_P = 0 when sigma_P <= 0. At g = 0 it is surfaceValue's, bit for bit.
 */
export function compositeSurfaceValue(
  law: AxiFacetLaw,
  g: number,
  sigmaP: number,
  areaFactor: number,
  halfWidthM: number,
  kineticLengthM: number,
): number {
  if (!Number.isFinite(sigmaP)) throw new Error(`solver-axi closure: cell value ${String(sigmaP)} is not finite`);
  if (!(sigmaP > 0)) return 0;
  const kinetic = areaFactor * kineticLengthM;
  const residual = (s: number): number => (sigmaP - s) / halfWidthM - (alphaHKComposite(law, g, s) * s) / kinetic;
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
 * The Jacobian coefficient of a slope facing cell (January item 3): the derivative of s c(s) under
 * M1's A exp(-sigma0 / s), c(s) + ((1 - g) alphaHK(facet, T, s)) (sigma0 / s), in that grouping; c(s)
 * where alphaHK(facet, T, s) is zero (s <= 0, or an exponential that underflows), where sigma0 / s may
 * be infinite. At g = 0 this grouping differs from jacobianCoefficient's by a few ulps.
 */
export function compositeJacobianCoefficient(law: AxiFacetLaw, g: number, s: number): number {
  const alphaHKFacet = facetCoefficient(law, s);
  const alphaHKCell = g + (1 - g) * alphaHKFacet;
  if (alphaHKFacet === 0) return alphaHKCell;
  return alphaHKCell + ((1 - g) * alphaHKFacet) * (law.sigma0 / s);
}

/**
 * The closure of one slope facing cell at its cell value, with its g held fixed (January item 3):
 * s_P from compositeSurfaceValue, the coefficient c(s_P) and the Jacobian coefficient; one coefficient
 * per cell, shared by its crystal faces. g must lie in [0, 1].
 */
export function compositeCellClosure(
  law: AxiFacetLaw,
  g: number,
  sigmaP: number,
  areaFactor: number,
  halfWidthM: number,
  kineticLengthM: number,
): AxiCellClosure {
  if (!(g >= 0 && g <= 1)) throw new Error(`solver-axi closure: g ${String(g)} lies outside [0, 1]`);
  const s = compositeSurfaceValue(law, g, sigmaP, areaFactor, halfWidthM, kineticLengthM);
  return { surface: s, coefficient: alphaHKComposite(law, g, s), derivative: compositeJacobianCoefficient(law, g, s) };
}

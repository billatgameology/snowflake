// Phase 10 WP2 (decision 0063, item 6): exact kinetic-sphere comparator for the levitation mass
// histories.
//
// A sphere grows through three resistances in series: vapor diffusion and heat conduction in the
// air, and attachment at the surface. The first two are the Phase 9 D-BT continuum transfer, taken
// unchanged from ./phase9-dbt-model.ts. The third is the project's attachment kinetics, taken
// unchanged from core/src/libbrecht.ts. This module has no file I/O. It does not edit, replace or
// re-register any Phase 9 file, protocol or evidence; it is a new development comparison.
//
// Derivation (quasi-steady field around a sphere of radius r; ambient excess ice supersaturation
// sigma; s is the supersaturation at the surface relative to ice at the surface temperature):
//
//   air side:      dm/dt = 4 pi r (sigma - s) K
//   surface side:  dm/dt = 4 pi r^2 J0 alphaHK(s) s
//
// The air side is the classical Mason linearization, with K = 1 / (Rv + Rh) the Phase 9 transfer
// coefficient, written for a surface held at s instead of at zero. The surface side is the
// Hertz-Knudsen flux: normal growth velocity alphaHK * vKin * s times ice density, so
// J0 = rhoIce * vKin. core's vKin already contains the vapor-to-ice density ratio, hence
// J0 = rhoSat * sqrt(kB T / (2 pi m)); it is multiplied by the ice density that vKin itself
// divides by, never by a vapor density and never by a different ice density.
//
// Equating the two: s * (1 + B * alphaHK(s)) = sigma, with the kinetic number B = J0 * r / K.
// Every parameter set in core has alphaHK(s) = A * exp(-sigma0 / s) with A > 0 and sigma0 > 0 at
// fixed temperature, so the left side is strictly increasing in s and the root on (0, sigma] is
// unique. For a constant coefficient the root is s = sigma / (1 + B * alphaHK), which gives
// dm/dt = 4 pi r sigma / (1 / K + 1 / (J0 r alphaHK)): resistances in series.
//
// Stated approximations. Each is about 1% of the growth rate or less for particles of 6 to 25
// micrometres near -33 C and 97 kPa; these sizes are order-of-magnitude estimates made in the G1
// review, not measurements. The kinetic parameters and J0 are evaluated at the ambient
// temperature: the surface is 0.01 to 0.1 K warmer, which moves J0 by 0.1% to 1%. The Mason form
// drops a factor (1 + s) on the heat term, 0.2% to 0.8% of the rate. There is no Fuchs transition
// or thermal-accommodation correction (Knudsen number 0.004 to 0.009), no curvature term, no
// ventilation and no radiation. The particle is a sphere of Phase 9's ice density.
//
// Numerical limit: the rate is formed as (sigma - s). If B * alphaHK fell below about 1e-16 the
// difference would round to zero although alphaHK is positive. Every scored and searched case
// has B * alphaHK above 1e-4.

import {
  alphaHK,
  C_ICE,
  CELSIUS_ZERO_K,
  M_MOL,
  vKin,
  type NucleationParamSet,
} from "../../core/src/libbrecht.ts";
import {
  PHASE9_DBT_CONSTANTS,
  PHASE9_DBT_RESCALE_SEARCH,
  phase9DbtContinuumTransferKgM1S1,
  phase9DbtEqualHistoryMse,
  phase9DbtEquivalentSphereRadiusUm,
  phase9DbtSaturationVaporPressureIcePa,
  phase9DbtSphereMassKg,
  phase9DbtSummarizeResiduals,
  phase9DbtThermalConductivityAirWMK,
  phase9DbtVaporDiffusivityM2S,
  type Phase9DbtCondition,
  type Phase9DbtHistory,
  type Phase9DbtResidualSummary,
} from "./phase9-dbt-model.ts";

export const PHASE10_KINETIC_SPHERE_CLAIM_BOUNDARY = Object.freeze({
  developmentEvidenceOnly: true,
  grantsValidationClaim: false,
  predictsFacetOrHabit: false,
  identifiesPhysicalMechanism: false,
  amendsPhase9ProtocolOrEvidence: false,
});

/**
 * The temperature interval on which the Phase 9 D-BT module accepts a condition. It is not
 * exported there; `runner/test/phase10-kinetic-sphere.test.ts` pins this mirror against the
 * module's actual refusal just outside both ends.
 */
export const PHASE9_DBT_REGISTERED_TEMPERATURE_DOMAIN_K = Object.freeze({ min: 205, max: 240 });

/**
 * Surface treatments. `none` is the zero-kinetic-resistance continuum limit.
 * `continuum-rescale` is not a surface model: it is Phase 9's plain multiplier on the continuum
 * rate, kept here as the descriptive baseline a kinetic model has to beat.
 * `fitted-barrier` is a descriptive one-parameter law, alphaHK(s) = exp(-sigma0 / s): the
 * published functional form with prefactor one and the barrier left free. It is not a published
 * parameter set; it asks whether any single barrier could describe a set of histories.
 */
export type Phase10SurfaceKinetics =
  | { readonly kind: "none" }
  | { readonly kind: "continuum-rescale"; readonly multiplier: number }
  | { readonly kind: "constant"; readonly alphaHK: number }
  | { readonly kind: "fitted-barrier"; readonly sigma0: number }
  | {
      readonly kind: "libbrecht";
      readonly set: NucleationParamSet;
      readonly facet: "basal" | "prism";
    };

/**
 * Which thermodynamics supplies the Hertz-Knudsen flux scale J0 = rhoSat * sqrt(kB T / (2 pi m)).
 *
 *   "core"                  — C_ICE * M_MOL * vKin(tempC): core's own Arrhenius saturation
 *                             pressure and molecular mass. This is the stated convention; it
 *                             pairs vKin with the ice density vKin itself divides by.
 *   "phase9-thermodynamics" — the Phase 9 saturation-pressure fit, gas constant and molar mass.
 *   "phase9-ice-density"    — Phase 9's 910 kg/m^3 times core's vKin. A mixed product reported
 *                             only to show how far a density mismatch would move the scores.
 */
export type Phase10KineticFluxConvention =
  | "core"
  | "phase9-thermodynamics"
  | "phase9-ice-density";

export const PHASE10_KINETIC_FLUX_CONVENTIONS = [
  "core",
  "phase9-thermodynamics",
  "phase9-ice-density",
] as const;

export interface Phase10SurfaceState {
  /** B = J0 * r / K, dimensionless. Large B means diffusion limits growth. */
  readonly kineticNumber: number;
  /** s, the solved surface supersaturation as a fraction. Zero where no surface model applies. */
  readonly surfaceSupersaturationFraction: number;
  /** alphaHK evaluated at s. One where no surface resistance is modeled. */
  readonly alphaHKAtSurface: number;
  /** Growth rate as a fraction of the continuum rate: (sigma - s) / sigma for a surface model. */
  readonly fractionOfContinuumRate: number;
}

export interface Phase10ConstantAlphaHKFit {
  readonly alphaHK: number;
  readonly equalHistoryMse: number;
  readonly boundary: "minimum" | "interior" | "maximum";
  readonly trainingHistoryIds: readonly string[];
}

export interface Phase10ConstantAlphaHKFold extends Phase10ConstantAlphaHKFit {
  readonly heldOutHistoryId: string;
  readonly heldOut: Phase9DbtResidualSummary;
}

export interface Phase10ContinuumRescaleFit {
  readonly multiplier: number;
  readonly equalHistoryMse: number;
  readonly boundary: "minimum" | "interior" | "maximum";
  readonly trainingHistoryIds: readonly string[];
}

export interface Phase10ContinuumRescaleFold extends Phase10ContinuumRescaleFit {
  readonly heldOutHistoryId: string;
  readonly heldOut: Phase9DbtResidualSummary;
}

export interface Phase10FittedBarrierFit {
  readonly sigma0: number;
  readonly equalHistoryMse: number;
  readonly boundary: "minimum" | "interior" | "maximum";
  readonly trainingHistoryIds: readonly string[];
}

export interface Phase10FittedBarrierFold extends Phase10FittedBarrierFit {
  readonly heldOutHistoryId: string;
  readonly heldOut: Phase9DbtResidualSummary;
}

/** Deterministic one-dimensional search for the constant coefficient, on a base-10 log scale. */
export const PHASE10_CONSTANT_ALPHA_HK_SEARCH = Object.freeze({
  minimumLog10: -5,
  maximumLog10: 0,
  coarseIntervals: 500,
  goldenIterations: 80,
});

/** The same search for the free barrier sigma0 (a fraction), from 0.001 to 10. */
export const PHASE10_FITTED_BARRIER_SEARCH = Object.freeze({
  minimumLog10: -3,
  maximumLog10: 1,
  coarseIntervals: 200,
  goldenIterations: 60,
});

const BISECTION_MAX_ITERATIONS = 200;

function finite(value: number, label: string): number {
  if (!Number.isFinite(value) || Object.is(value, -0)) {
    throw new Error(`${label} must be finite and must not be negative zero`);
  }
  return value;
}

function positive(value: number, label: string): number {
  finite(value, label);
  if (!(value > 0)) throw new Error(`${label} must be positive`);
  return value;
}

function nonnegative(value: number, label: string): number {
  finite(value, label);
  if (value < 0) throw new Error(`${label} must be nonnegative`);
  return value;
}

function validateCondition(condition: Phase9DbtCondition): void {
  positive(condition.tempK, "temperature");
  positive(condition.pressurePa, "pressure");
  nonnegative(condition.excessIceSupersaturationFraction, "excess ice supersaturation");
  positive(condition.initialRadiusUm, "initial radius");
}

function validateKinetics(kinetics: Phase10SurfaceKinetics): void {
  if (kinetics.kind === "none") return;
  if (kinetics.kind === "continuum-rescale") {
    nonnegative(kinetics.multiplier, "continuum rescale multiplier");
    if (kinetics.multiplier > PHASE9_DBT_RESCALE_SEARCH.maximum) {
      throw new Error("continuum rescale multiplier must be within [0, 2]");
    }
    return;
  }
  if (kinetics.kind === "constant") {
    positive(kinetics.alphaHK, "constant alphaHK");
    if (kinetics.alphaHK > 1) throw new Error("constant alphaHK must be within (0, 1]");
    return;
  }
  if (kinetics.kind === "fitted-barrier") {
    positive(kinetics.sigma0, "fitted barrier sigma0");
    return;
  }
  if (kinetics.kind === "libbrecht") {
    if (kinetics.facet !== "basal" && kinetics.facet !== "prism") {
      throw new Error("kinetic-sphere facet must be basal or prism");
    }
    return;
  }
  throw new Error("kinetic-sphere surface kinetics kind is not recognized");
}

function validateConvention(convention: Phase10KineticFluxConvention): void {
  if (!(PHASE10_KINETIC_FLUX_CONVENTIONS as readonly string[]).includes(convention)) {
    throw new Error("kinetic flux convention is not recognized");
  }
}

function insidePhase9Domain(tempK: number): boolean {
  return (
    tempK >= PHASE9_DBT_REGISTERED_TEMPERATURE_DOMAIN_K.min &&
    tempK <= PHASE9_DBT_REGISTERED_TEMPERATURE_DOMAIN_K.max
  );
}

/**
 * The Phase 9 continuum transfer rebuilt from that module's exported primitives, in the same
 * operation order as its private `transferFromResistances`. Inside 205–240 K it is asserted
 * bitwise equal to `phase9DbtContinuumTransferKgM1S1` by the test suite; it exists because that
 * function refuses the ten histories measured between 240.15 and 242.25 K.
 */
export function phase10KineticSphereReplicatedContinuumTransferKgM1S1(
  condition: Phase9DbtCondition,
): number {
  validateCondition(condition);
  const tempK = condition.tempK;
  const vaporDiffusivityM2S = phase9DbtVaporDiffusivityM2S(tempK, condition.pressurePa);
  const thermalConductivityWMK = phase9DbtThermalConductivityAirWMK(tempK);
  const vaporResistance =
    (PHASE9_DBT_CONSTANTS.gasConstantJMolK * tempK) /
    (phase9DbtSaturationVaporPressureIcePa(tempK) *
      vaporDiffusivityM2S *
      PHASE9_DBT_CONSTANTS.waterMolarMassKgMol);
  const heatResistance =
    (PHASE9_DBT_CONSTANTS.latentHeatSublimationJKg /
      (thermalConductivityWMK * tempK)) *
    ((PHASE9_DBT_CONSTANTS.latentHeatSublimationJKg *
      PHASE9_DBT_CONSTANTS.waterMolarMassKgMol) /
      (PHASE9_DBT_CONSTANTS.gasConstantJMolK * tempK) -
      1);
  return positive(1 / (vaporResistance + heatResistance), "bulk transfer coefficient");
}

/**
 * K, kg/(m s). Inside the Phase 9 registered domain this is the Phase 9 function itself; outside
 * it is the same expression from the same primitives.
 */
export function phase10KineticSphereContinuumTransferKgM1S1(
  condition: Phase9DbtCondition,
): number {
  validateCondition(condition);
  if (insidePhase9Domain(condition.tempK)) return phase9DbtContinuumTransferKgM1S1(condition);
  return phase10KineticSphereReplicatedContinuumTransferKgM1S1(condition);
}

/** J0 = rhoIce * vKin = rhoSat * sqrt(kB T / (2 pi m)), kg/(m^2 s), under the named convention. */
export function phase10KineticFluxScaleKgM2S(
  tempK: number,
  convention: Phase10KineticFluxConvention = "core",
): number {
  positive(tempK, "temperature");
  validateConvention(convention);
  const tempC = tempK - CELSIUS_ZERO_K;
  if (convention === "core") return positive(C_ICE * M_MOL * vKin(tempC), "kinetic flux scale");
  if (convention === "phase9-ice-density") {
    return positive(PHASE9_DBT_CONSTANTS.rhoIceKgM3 * vKin(tempC), "kinetic flux scale");
  }
  const gasConstant = PHASE9_DBT_CONSTANTS.gasConstantJMolK;
  const molarMass = PHASE9_DBT_CONSTANTS.waterMolarMassKgMol;
  const saturationDensity =
    (phase9DbtSaturationVaporPressureIcePa(tempK) * molarMass) / (gasConstant * tempK);
  const molecularSpeed = Math.sqrt((gasConstant * tempK) / (2 * Math.PI * molarMass));
  return positive(saturationDensity * molecularSpeed, "kinetic flux scale");
}

type LibbrechtKinetics = Extract<
  Phase10SurfaceKinetics,
  { kind: "libbrecht" } | { kind: "fitted-barrier" }
>;

function coefficientAt(
  kinetics: LibbrechtKinetics,
  tempC: number,
  surfaceSupersaturation: number,
): number {
  if (kinetics.kind === "fitted-barrier") {
    // core's form with prefactor one, including its no-growth branch at or below saturation.
    if (surfaceSupersaturation <= 0) return 0;
    return Math.exp(-kinetics.sigma0 / surfaceSupersaturation);
  }
  return alphaHK(kinetics.facet, tempC, surfaceSupersaturation, kinetics.set);
}

/**
 * Root of s * (1 + B * alphaHK(s)) = sigma on (0, sigma] by bisection. The residual is negative
 * as s -> 0 and nonnegative at s = sigma; it is strictly increasing, so the bracket holds the
 * only root. The loop stops when the bracket has collapsed to adjacent binary64 values.
 */
function solveSurfaceSupersaturation(
  kinetics: LibbrechtKinetics,
  tempC: number,
  sigma: number,
  kineticNumber: number,
): number {
  const residual = (s: number): number =>
    s * (1 + kineticNumber * coefficientAt(kinetics, tempC, s)) - sigma;
  let low = 0;
  let high = sigma;
  for (let iteration = 0; iteration < BISECTION_MAX_ITERATIONS; iteration++) {
    const middle = low + (high - low) / 2;
    if (middle === low || middle === high) break;
    if (residual(middle) < 0) low = middle;
    else high = middle;
  }
  return high;
}

interface PreparedSphere {
  readonly sigma: number;
  readonly transfer: number;
  readonly fluxScale: number;
  readonly tempC: number;
}

/** Everything that depends on the condition but not on the mass, evaluated once. */
function prepareSphere(
  condition: Phase9DbtCondition,
  kinetics: Phase10SurfaceKinetics,
  convention: Phase10KineticFluxConvention,
): PreparedSphere {
  validateCondition(condition);
  validateKinetics(kinetics);
  validateConvention(convention);
  return {
    sigma: condition.excessIceSupersaturationFraction,
    transfer: phase10KineticSphereContinuumTransferKgM1S1(condition),
    fluxScale: phase10KineticFluxScaleKgM2S(condition.tempK, convention),
    tempC: condition.tempK - CELSIUS_ZERO_K,
  };
}

function surfaceStateFromPrepared(
  massKg: number,
  kinetics: Phase10SurfaceKinetics,
  prepared: PreparedSphere,
): Phase10SurfaceState {
  positive(massKg, "crystal mass");
  const { sigma, transfer, fluxScale, tempC } = prepared;
  const radiusM = phase9DbtEquivalentSphereRadiusUm(massKg) * 1e-6;
  const kineticNumber = (fluxScale * radiusM) / transfer;
  if (kinetics.kind === "none" || kinetics.kind === "continuum-rescale") {
    return {
      kineticNumber,
      surfaceSupersaturationFraction: 0,
      alphaHKAtSurface: 1,
      fractionOfContinuumRate: kinetics.kind === "none" ? 1 : kinetics.multiplier,
    };
  }
  if (sigma === 0) {
    return {
      kineticNumber,
      surfaceSupersaturationFraction: 0,
      alphaHKAtSurface: kinetics.kind === "constant" ? kinetics.alphaHK : 0,
      fractionOfContinuumRate: 0,
    };
  }
  if (kinetics.kind === "constant") {
    const surface = sigma / (1 + kineticNumber * kinetics.alphaHK);
    return {
      kineticNumber,
      surfaceSupersaturationFraction: surface,
      alphaHKAtSurface: kinetics.alphaHK,
      fractionOfContinuumRate: (sigma - surface) / sigma,
    };
  }
  const surface = solveSurfaceSupersaturation(kinetics, tempC, sigma, kineticNumber);
  return {
    kineticNumber,
    surfaceSupersaturationFraction: surface,
    alphaHKAtSurface: coefficientAt(kinetics, tempC, surface),
    fractionOfContinuumRate: (sigma - surface) / sigma,
  };
}

function massDerivativeFromPrepared(
  massKg: number,
  kinetics: Phase10SurfaceKinetics,
  prepared: PreparedSphere,
): number {
  positive(massKg, "crystal mass");
  const { sigma, transfer } = prepared;
  if (sigma === 0) return 0;
  const radiusM = phase9DbtEquivalentSphereRadiusUm(massKg) * 1e-6;
  // Same expressions and operation order as phase9DbtMassDerivativeKgS for these two kinds.
  if (kinetics.kind === "none") return 4 * Math.PI * radiusM * sigma * transfer;
  if (kinetics.kind === "continuum-rescale") {
    return 4 * Math.PI * radiusM * sigma * (kinetics.multiplier * transfer);
  }
  const surface = surfaceStateFromPrepared(massKg, kinetics, prepared)
    .surfaceSupersaturationFraction;
  return 4 * Math.PI * radiusM * (sigma - surface) * transfer;
}

export function phase10KineticSphereSurfaceState(
  massKg: number,
  condition: Phase9DbtCondition,
  kinetics: Phase10SurfaceKinetics,
  convention: Phase10KineticFluxConvention = "core",
): Phase10SurfaceState {
  return surfaceStateFromPrepared(massKg, kinetics, prepareSphere(condition, kinetics, convention));
}

/**
 * dm/dt, kg/s. For `none` and `continuum-rescale` the expression and its operation order are
 * those of `phase9DbtMassDerivativeKgS`, so those arms are bit-identical to Phase 9 wherever
 * Phase 9 accepts the condition.
 */
export function phase10KineticSphereMassDerivativeKgS(
  massKg: number,
  condition: Phase9DbtCondition,
  kinetics: Phase10SurfaceKinetics,
  convention: Phase10KineticFluxConvention = "core",
): number {
  return massDerivativeFromPrepared(massKg, kinetics, prepareSphere(condition, kinetics, convention));
}

function validateIntegerSecondGrid(timesS: readonly number[]): void {
  if (timesS.length === 0 || timesS[0] !== 0) {
    throw new Error("kinetic-sphere integer-second grid must begin at zero");
  }
  for (let index = 0; index < timesS.length; index++) {
    const time = finite(timesS[index], `grid time ${index}`);
    if (!Number.isSafeInteger(time) || time !== index || time > 499) {
      throw new Error("kinetic-sphere integer-second grid must be consecutive 0..499 at most");
    }
  }
}

/** Mass ratio m / m0 on the integer-second grid: the Phase 9 one-second RK4 scheme on mass. */
export function phase10KineticSphereIntegrateMassRatios(
  condition: Phase9DbtCondition,
  kinetics: Phase10SurfaceKinetics,
  timesS: readonly number[],
  convention: Phase10KineticFluxConvention = "core",
): readonly number[] {
  const prepared = prepareSphere(condition, kinetics, convention);
  validateIntegerSecondGrid(timesS);
  const derivative = (massKg: number): number =>
    massDerivativeFromPrepared(massKg, kinetics, prepared);
  const initialMassKg = phase9DbtSphereMassKg(condition.initialRadiusUm);
  const ratios = [1];
  let massKg = initialMassKg;
  for (let index = 1; index < timesS.length; index++) {
    const k1 = derivative(massKg);
    const k2 = derivative(massKg + k1 / 2);
    const k3 = derivative(massKg + k2 / 2);
    const k4 = derivative(massKg + k3);
    massKg = positive(massKg + (k1 + 2 * k2 + 2 * k3 + k4) / 6, "integrated crystal mass");
    ratios.push(massKg / initialMassKg);
  }
  return ratios;
}

/** Phase 9's residual summary, unchanged, applied to one history under one surface treatment. */
export function phase10KineticSphereScoreHistory(
  history: Phase9DbtHistory,
  kinetics: Phase10SurfaceKinetics,
  convention: Phase10KineticFluxConvention = "core",
): Phase9DbtResidualSummary {
  return phase9DbtSummarizeResiduals(
    history.observedMassRatios,
    phase10KineticSphereIntegrateMassRatios(history.condition, kinetics, history.timesS, convention),
  );
}

function validateHistories(histories: readonly Phase9DbtHistory[]): void {
  if (histories.length === 0) throw new Error("kinetic-sphere fit requires histories");
  const ids = new Set<string>();
  for (const history of histories) {
    if (history.id.length === 0 || ids.has(history.id)) {
      throw new Error("kinetic-sphere history IDs must be nonempty and unique");
    }
    ids.add(history.id);
    validateCondition(history.condition);
    validateIntegerSecondGrid(history.timesS);
    if (history.timesS.length !== history.observedMassRatios.length) {
      throw new Error(`kinetic-sphere history ${history.id} grid and observation lengths differ`);
    }
  }
}

interface SearchPoint {
  readonly x: number;
  readonly objective: number;
}

function chooseBetter(left: SearchPoint, right: SearchPoint): SearchPoint {
  if (right.objective < left.objective) return right;
  if (right.objective === left.objective && right.x < left.x) return right;
  return left;
}

/**
 * The Phase 9 rescale search (`phase9DbtFitContinuumRescale`), step for step, over an arbitrary
 * scalar: a coarse scan, a golden-section refinement around the best coarse point, a final
 * comparison of the five bracket points, and the same tie rule (lower loss, then lower x).
 */
function searchScalar(
  objective: (x: number) => number,
  minimum: number,
  maximum: number,
  coarseIntervals: number,
  goldenIterations: number,
): SearchPoint {
  const step = (maximum - minimum) / coarseIntervals;
  let best: SearchPoint = { x: minimum, objective: objective(minimum) };
  let bestIndex = 0;
  for (let index = 1; index <= coarseIntervals; index++) {
    const candidate = { x: minimum + index * step, objective: objective(minimum + index * step) };
    const chosen = chooseBetter(best, candidate);
    if (chosen === candidate) bestIndex = index;
    best = chosen;
  }

  let left = minimum + Math.max(0, bestIndex - 1) * step;
  let right = minimum + Math.min(coarseIntervals, bestIndex + 1) * step;
  const inverseGolden = (Math.sqrt(5) - 1) / 2;
  let innerLeft = right - inverseGolden * (right - left);
  let innerRight = left + inverseGolden * (right - left);
  let leftValue = objective(innerLeft);
  let rightValue = objective(innerRight);
  for (let iteration = 0; iteration < goldenIterations; iteration++) {
    if (leftValue <= rightValue) {
      right = innerRight;
      innerRight = innerLeft;
      rightValue = leftValue;
      innerLeft = right - inverseGolden * (right - left);
      leftValue = objective(innerLeft);
    } else {
      left = innerLeft;
      innerLeft = innerRight;
      leftValue = rightValue;
      innerRight = left + inverseGolden * (right - left);
      rightValue = objective(innerRight);
    }
  }
  for (const x of [left, innerLeft, innerRight, right, (left + right) / 2]) {
    best = chooseBetter(best, { x, objective: objective(x) });
  }
  return best;
}

function boundaryOf(x: number, minimum: number, maximum: number): "minimum" | "interior" | "maximum" {
  return x === minimum ? "minimum" : x === maximum ? "maximum" : "interior";
}

/**
 * One constant alphaHK minimizing the equal-history MSE, searched on log10(alphaHK). This is a
 * descriptive baseline: it is fitted to the histories it is scored on unless the caller holds one
 * out, and it identifies no physical mechanism.
 */
export function phase10KineticSphereFitConstantAlphaHK(
  histories: readonly Phase9DbtHistory[],
  convention: Phase10KineticFluxConvention = "core",
): Phase10ConstantAlphaHKFit {
  validateHistories(histories);
  validateConvention(convention);
  const { minimumLog10, maximumLog10, coarseIntervals, goldenIterations } =
    PHASE10_CONSTANT_ALPHA_HK_SEARCH;
  const best = searchScalar(
    (log10AlphaHK) => phase9DbtEqualHistoryMse(histories.map((history) =>
      phase10KineticSphereScoreHistory(
        history,
        { kind: "constant", alphaHK: Math.min(1, 10 ** log10AlphaHK) },
        convention,
      ))),
    minimumLog10,
    maximumLog10,
    coarseIntervals,
    goldenIterations,
  );
  return {
    alphaHK: Math.min(1, 10 ** best.x),
    equalHistoryMse: best.objective,
    boundary: boundaryOf(best.x, minimumLog10, maximumLog10),
    trainingHistoryIds: histories.map((history) => history.id),
  };
}

/** Leave-one-history-out: fit the constant on all other histories, score the held-out one. */
export function phase10KineticSphereLeaveOneHistoryOutConstantAlphaHK(
  histories: readonly Phase9DbtHistory[],
  convention: Phase10KineticFluxConvention = "core",
): readonly Phase10ConstantAlphaHKFold[] {
  if (histories.length < 2) {
    throw new Error("leave-one-history-out needs at least two histories");
  }
  validateHistories(histories);
  return histories.map((heldOut) => {
    const fit = phase10KineticSphereFitConstantAlphaHK(
      histories.filter((history) => history.id !== heldOut.id),
      convention,
    );
    return {
      heldOutHistoryId: heldOut.id,
      ...fit,
      heldOut: phase10KineticSphereScoreHistory(
        heldOut,
        { kind: "constant", alphaHK: fit.alphaHK },
        convention,
      ),
    };
  });
}

/**
 * Phase 9's continuum-rescale fit without its 205–240 K refusal: the same bounds, grid,
 * refinement and tie rule. On histories Phase 9 accepts it returns that function's multiplier and
 * loss, which the test suite asserts. A plain multiplier is the baseline a surface model has to
 * beat; it is not a model of the surface.
 */
export function phase10KineticSphereFitContinuumRescale(
  histories: readonly Phase9DbtHistory[],
): Phase10ContinuumRescaleFit {
  validateHistories(histories);
  const { minimum, maximum, coarseIntervals, goldenIterations } = PHASE9_DBT_RESCALE_SEARCH;
  const best = searchScalar(
    (multiplier) => phase9DbtEqualHistoryMse(histories.map((history) =>
      phase10KineticSphereScoreHistory(history, { kind: "continuum-rescale", multiplier }))),
    minimum,
    maximum,
    coarseIntervals,
    goldenIterations,
  );
  return {
    multiplier: best.x,
    equalHistoryMse: best.objective,
    boundary: boundaryOf(best.x, minimum, maximum),
    trainingHistoryIds: histories.map((history) => history.id),
  };
}

/** Leave-one-history-out continuum rescale on any roster of at least two histories. */
export function phase10KineticSphereLeaveOneHistoryOutContinuumRescale(
  histories: readonly Phase9DbtHistory[],
): readonly Phase10ContinuumRescaleFold[] {
  if (histories.length < 2) {
    throw new Error("leave-one-history-out needs at least two histories");
  }
  validateHistories(histories);
  return histories.map((heldOut) => {
    const fit = phase10KineticSphereFitContinuumRescale(
      histories.filter((history) => history.id !== heldOut.id),
    );
    return {
      heldOutHistoryId: heldOut.id,
      ...fit,
      heldOut: phase10KineticSphereScoreHistory(heldOut, {
        kind: "continuum-rescale",
        multiplier: fit.multiplier,
      }),
    };
  });
}

/**
 * One free barrier with prefactor one, alphaHK(s) = exp(-sigma0 / s), minimizing the equal-history
 * MSE on log10(sigma0). A descriptive diagnostic of the functional form: every published set in
 * core has prefactor one on both facets at the temperatures of the levitation histories, so this
 * asks whether any barrier value could describe them. It identifies no physical barrier.
 */
export function phase10KineticSphereFitBarrier(
  histories: readonly Phase9DbtHistory[],
  convention: Phase10KineticFluxConvention = "core",
): Phase10FittedBarrierFit {
  validateHistories(histories);
  validateConvention(convention);
  const { minimumLog10, maximumLog10, coarseIntervals, goldenIterations } =
    PHASE10_FITTED_BARRIER_SEARCH;
  const best = searchScalar(
    (log10Sigma0) => phase9DbtEqualHistoryMse(histories.map((history) =>
      phase10KineticSphereScoreHistory(
        history,
        { kind: "fitted-barrier", sigma0: 10 ** log10Sigma0 },
        convention,
      ))),
    minimumLog10,
    maximumLog10,
    coarseIntervals,
    goldenIterations,
  );
  return {
    sigma0: 10 ** best.x,
    equalHistoryMse: best.objective,
    boundary: boundaryOf(best.x, minimumLog10, maximumLog10),
    trainingHistoryIds: histories.map((history) => history.id),
  };
}

/** Leave-one-history-out for the free barrier. */
export function phase10KineticSphereLeaveOneHistoryOutBarrier(
  histories: readonly Phase9DbtHistory[],
  convention: Phase10KineticFluxConvention = "core",
): readonly Phase10FittedBarrierFold[] {
  if (histories.length < 2) {
    throw new Error("leave-one-history-out needs at least two histories");
  }
  validateHistories(histories);
  return histories.map((heldOut) => {
    const fit = phase10KineticSphereFitBarrier(
      histories.filter((history) => history.id !== heldOut.id),
      convention,
    );
    return {
      heldOutHistoryId: heldOut.id,
      ...fit,
      heldOut: phase10KineticSphereScoreHistory(
        heldOut,
        { kind: "fitted-barrier", sigma0: fit.sigma0 },
        convention,
      ),
    };
  });
}

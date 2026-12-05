// Numerics verification only (decision 0063 item 3): the references of the axisymmetric rows (WP4
// V1-V3 protocol, item 5). Each is computed here from the case and the filled volume the table
// recomputes from a row's filled-cell list, so no reference reads the solver's report. The
// constants come from core; the sphere goes through sphericalAnalytic, the project's exact
// one-dimensional sphere solution, with its shell at infinity. The V1b references (V1b protocol,
// registered 2026-12-01, item 5) follow in their own section at the end. Pure module: no Node APIs.

import { C_ICE, alphaHK, cSat, diffusivity, kineticLength, sigma0BasalFor, sigma0PrismFor, vKin } from "@vcc/core";
import type { AxiArm, AxiFacet } from "@vcc/solver-axi";
import { sphericalAnalytic } from "@vcc/solver-cpu";
import { spheroidCapacitance } from "../known-answer/references.ts";
import { freeSpaceCapacitanceByWalk, type Estimate } from "../known-answer/walk-on-spheres.ts";
import { AXI_WALK_ENCLOSURE_FACTOR, AXI_WALK_SETTINGS, type AxiWalkCase } from "./cases.ts";
import {
  bodyBoundingCells,
  cylindersCircumscribedRadius,
  nominalCells,
  staircaseCylinders,
  type CoaxialCylinder,
} from "./shapes.ts";

export interface ReferenceConditions {
  readonly tempC: number;
  readonly pressurePa: number;
  readonly sigmaInfinity: number;
}

/** The constants the references use, called from core here and not read from a row. */
export interface ReferencePhysics {
  readonly diffusivityM2S: number;
  readonly cSatPerM3: number;
  readonly kineticLengthM: number;
  readonly vKinMS: number;
  readonly cIcePerM3: number;
}

export function referencePhysics(conditions: ReferenceConditions): ReferencePhysics {
  return {
    diffusivityM2S: diffusivity(conditions.pressurePa),
    cSatPerM3: cSat(conditions.tempC),
    kineticLengthM: kineticLength(conditions.tempC, conditions.pressurePa),
    vKinMS: vKin(conditions.tempC),
    cIcePerM3: C_ICE,
  };
}

function requirePositive(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be finite and positive, got ${String(value)}`);
}

/** X0 / alphaHK, the kinetic resistance length; zero for the perfect absorber. */
export function kineticResistanceLength(arm: AxiArm, physics: ReferencePhysics): number {
  if (arm.kind === "perfect-absorber") return 0;
  if (arm.kind === "uniform-facet") throw new Error("the uniform-facet arm has no constant kinetic resistance (V1b references)");
  if (arm.kind === "top-terrace") throw new Error("the top-terrace arm has no constant kinetic resistance (V4 has no reference)");
  if (arm.kind === "all-top" || arm.kind === "slope") {
    throw new Error(`the ${arm.kind} arm has no constant kinetic resistance (January has no reference)`);
  }
  if (arm.kind === "corner-basal") throw new Error("the corner-basal arm has no constant kinetic resistance (the corner-cell follow-up has no reference)");
  requirePositive(arm.alphaHK, "alphaHK");
  return physics.kineticLengthM / arm.alphaHK;
}

/**
 * Free-space capacitance (m) of a sphere of radius `radiusM` (item 5, "Sphere"): the radius for
 * an absorber; otherwise the uptake of sphericalAnalytic's growth velocity with the shell at
 * infinity, C_ICE 4 pi R^2 v, over 4 pi D c_sat sigma_inf.
 */
export function sphereFreeSpaceCapacitance(radiusM: number, arm: AxiArm, conditions: ReferenceConditions): number {
  requirePositive(radiusM, "sphere radius");
  if (arm.kind === "perfect-absorber") return radiusM;
  if (arm.kind === "uniform-facet") throw new Error("the uniform-facet arm's sphere reference is V1b item 5's, not sphericalAnalytic's");
  if (arm.kind === "top-terrace") throw new Error("the top-terrace arm has no sphere reference (V4 compares grids, not a reference)");
  if (arm.kind === "all-top" || arm.kind === "slope") {
    throw new Error(`the ${arm.kind} arm has no sphere reference (January compares grids, not a reference)`);
  }
  if (arm.kind === "corner-basal") throw new Error("the corner-basal arm has no sphere reference (the corner-cell follow-up compares grids, not a reference)");
  const physics = referencePhysics(conditions);
  const analytic = sphericalAnalytic(
    {
      radiusM,
      farRadiusM: Infinity,
      sigmaInfinity: conditions.sigmaInfinity,
      tempC: conditions.tempC,
      pressurePa: conditions.pressurePa,
    },
    arm.alphaHK,
  );
  const total = physics.cIcePerM3 * 4 * Math.PI * radiusM * radiusM * analytic.growthVelocityMS;
  return total / (4 * Math.PI * physics.diffusivityM2S * physics.cSatPerM3 * conditions.sigmaInfinity);
}

/** Free-space capacitance (m) of the nominal spheroid scaled to the filled volume (item 5, "Spheroids"). */
export function scaledSpheroidCapacitance(
  equatorialM: number,
  polarM: number,
  filledVolumeM3: number,
): number {
  requirePositive(filledVolumeM3, "filled volume");
  const nominalVolume = (4 / 3) * Math.PI * equatorialM * equatorialM * polarM;
  const scale = Math.cbrt(filledVolumeM3 / nominalVolume);
  return scale * spheroidCapacitance(equatorialM, polarM);
}

/** Free-space capacitance (m) of an exact finite cylinder of radius a from its tabulated C/a. */
export function discCapacitance(radiusM: number, capacitanceOverRadius: number): number {
  requirePositive(radiusM, "disc radius");
  requirePositive(capacitanceOverRadius, "C/a");
  return capacitanceOverRadius * radiusM;
}

/** V3 cylinder, per length (molecules / s / m): 2 pi D c_sat sigma_inf / (ln(b/a) + X0/(alphaHK a)). */
export function cylinderPerLength(radiusM: number, shellM: number, arm: AxiArm, conditions: ReferenceConditions): number {
  requirePositive(radiusM, "cylinder radius");
  if (!(shellM > radiusM)) throw new Error("the shell must lie outside the cylinder");
  const physics = referencePhysics(conditions);
  const kinetic = kineticResistanceLength(arm, physics);
  return (
    (2 * Math.PI * physics.diffusivityM2S * physics.cSatPerM3 * conditions.sigmaInfinity) /
    (Math.log(shellM / radiusM) + kinetic / radiusM)
  );
}

/** V3 plates, per area (molecules / s / m^2): D c_sat sigma_inf / (g + X0/alphaHK). */
export function platesPerArea(gapM: number, arm: AxiArm, conditions: ReferenceConditions): number {
  requirePositive(gapM, "gap");
  const physics = referencePhysics(conditions);
  return (physics.diffusivityM2S * physics.cSatPerM3 * conditions.sigmaInfinity) / (gapM + kineticResistanceLength(arm, physics));
}

/** Exact supersaturation at radius r around the V3 cylinder (check 6). */
export function cylinderProfileSigma(
  rM: number,
  radiusM: number,
  shellM: number,
  arm: AxiArm,
  conditions: ReferenceConditions,
): number {
  const physics = referencePhysics(conditions);
  const kineticOverRadius = kineticResistanceLength(arm, physics) / radiusM;
  const logRatio = Math.log(shellM / radiusM);
  const surface = (conditions.sigmaInfinity * kineticOverRadius) / (logRatio + kineticOverRadius);
  return surface + ((conditions.sigmaInfinity - surface) * Math.log(rM / radiusM)) / logRatio;
}

/** Exact supersaturation at height z between the ice top and the source plane (check 6). */
export function platesProfileSigma(
  zM: number,
  iceTopM: number,
  gapM: number,
  arm: AxiArm,
  conditions: ReferenceConditions,
): number {
  const physics = referencePhysics(conditions);
  const kinetic = kineticResistanceLength(arm, physics);
  const surface = (conditions.sigmaInfinity * kinetic) / (gapM + kinetic);
  return surface + ((conditions.sigmaInfinity - surface) * (zM - iceTopM)) / gapM;
}

/** Settings of a free-space walk (item 1: capture 1e-3 cells, 4,000,000 walkers per launch sphere). */
export interface AxiWalkSettings {
  readonly walkers: number;
  readonly seed: number;
  readonly epsilonCells: number;
}

export interface AxiWalkResult {
  /** The body walked: the staircase of the nominal body's cells as coaxial cylinders, in cells. */
  readonly cylinders: readonly CoaxialCylinder[];
  readonly filledCellCount: number;
  readonly circumscribedRadiusCells: number;
  readonly enclosureRadiusCells: number;
  readonly launchRadiiCells: readonly [number, number];
  /** Free-space capacitance in cells, with its standard error, over both launch spheres. */
  readonly capacitanceCells: Estimate;
  readonly inEnclosureCells: Estimate;
  readonly innerHitProbability: Estimate;
  readonly outerHitProbability: Estimate;
}

/**
 * Item 5: the free-space walk on the staircase of a walk case's nominal body, in cells. The body
 * is the core cells whose centre lies in the nominal body (item 2), as a union of coaxial
 * cylinders; a disc's staircase is the exact disc. WP1's free-space route: the body centred in a
 * sphere of 40 circumscribed radii, launch spheres at 1.02 and 36 circumscribed radii, the
 * enclosure removed by 1/C_free = 1/C_enclosed + 1/R.
 */
export function freeSpaceWalk(walkCase: AxiWalkCase, settings: AxiWalkSettings = AXI_WALK_SETTINGS): AxiWalkResult {
  const bounds = bodyBoundingCells(walkCase.body);
  const cells = nominalCells(walkCase.body, bounds.r, bounds.z);
  const cylinders = staircaseCylinders(cells);
  const circumscribed = cylindersCircumscribedRadius(cylinders);
  const walk = freeSpaceCapacitanceByWalk(
    { kind: "coaxialCylinders", cylinders },
    circumscribed,
    { walkers: settings.walkers, seed: settings.seed, epsilon: settings.epsilonCells },
    AXI_WALK_ENCLOSURE_FACTOR,
  );
  return {
    cylinders,
    filledCellCount: cells.length,
    circumscribedRadiusCells: circumscribed,
    enclosureRadiusCells: walk.enclosureRadius,
    launchRadiiCells: [walk.inEnclosure.innerRadius, walk.inEnclosure.outerRadius],
    capacitanceCells: walk.capacitance,
    inEnclosureCells: walk.inEnclosure.capacitance,
    innerHitProbability: walk.inEnclosure.innerMean,
    outerHitProbability: walk.inEnclosure.outerMean,
  };
}

/**
 * Item 5, "Growing": the free-space time for a sphere with constant alphaHK to grow from R0 to R,
 * t(R) = [(R^2 - R0^2)/2 + (X0/alphaHK)(R - R0)] / (X0 vKin sigma_inf).
 */
export function growthTimeToRadius(
  radiusM: number,
  startRadiusM: number,
  alphaHK: number,
  conditions: ReferenceConditions,
): number {
  requirePositive(startRadiusM, "start radius");
  requirePositive(alphaHK, "alphaHK");
  const physics = referencePhysics(conditions);
  const kinetic = physics.kineticLengthM / alphaHK;
  return (
    ((radiusM * radiusM - startRadiusM * startRadiusM) / 2 + kinetic * (radiusM - startRadiusM)) /
    (physics.kineticLengthM * physics.vKinMS * conditions.sigmaInfinity)
  );
}

// ---------------------------------------------------------------------------------------------
// V1b references (WP4 V1b protocol, registered 2026-12-01, item 5): the heat-free kinetic sphere
// with core's transport. A sphere of radius R takes up 4 pi D c_sat R (sigma_inf - s), and its
// surface takes C_ICE vKin alphaHK(s) s per area; with D c_sat = C_ICE vKin X0 the surface value s
// solves s (1 + (R/X0) alphaHK(facet, T, s)) = sigma_inf. The static total, in item 5's
// capacitance unit, is R (sigma_inf - s) / sigma_inf; a growing sphere moves at
// v(R) = vKin alphaHK(s(R)) s(R). Each function takes the coefficient as a law, so the harness tests
// can hold it constant and compare with sphericalAnalytic's capacitance and item 5's closed form.

/** A coefficient law of the V1b references: alphaHK(s) and phi'(s), the derivative of s alphaHK(s). */
export interface V1bLaw {
  readonly description: string;
  readonly alphaHK: (s: number) => number;
  readonly phiPrime: (s: number) => number;
}

/**
 * Core's alphaHK(facet, T, s, M1), called unprepared, with phi'(s) = alphaHK(s) (1 + sigma0 / s) for
 * M1's A exp(-sigma0 / s) (sigma0 core's M1 value at T; any constant prefactor A drops out), zero
 * wherever alphaHK(s) is zero.
 */
export function v1bFacetLaw(facet: AxiFacet, conditions: ReferenceConditions): V1bLaw {
  const sigma0 = facet === "basal" ? sigma0BasalFor(conditions.tempC, "M1") : sigma0PrismFor(conditions.tempC, "M1");
  const law = (s: number): number => alphaHK(facet, conditions.tempC, s, "M1");
  return {
    description: `core's alphaHK(${facet}, ${String(conditions.tempC)} C, s, M1)`,
    alphaHK: law,
    phiPrime: (s: number): number => {
      const coefficient = law(s);
      return coefficient === 0 ? 0 : coefficient * (1 + sigma0 / s);
    },
  };
}

/** A constant coefficient, for the harness tests' reduction to the V1-V3 references. */
export function v1bConstantLaw(value: number): V1bLaw {
  requirePositive(value, "alphaHK");
  return { description: `constant alphaHK ${String(value)}`, alphaHK: () => value, phiPrime: () => value };
}

/** f(s) = s (1 + (R/X0) alphaHK(s)) - sigma_inf, written in the protocol's order. */
export function v1bSurfaceResidual(s: number, radiusM: number, law: V1bLaw, physics: ReferencePhysics, sigmaInfinity: number): number {
  return s * (1 + (radiusM / physics.kineticLengthM) * law.alphaHK(s)) - sigmaInfinity;
}

/** A root of item 5's equation: the kept end and the last bracket of the bisection. */
export interface V1bRoot {
  readonly radiusM: number;
  /** s, the end with the smaller |f| (the lower on a tie). */
  readonly s: number;
  readonly residual: number;
  /** The last bracket: f(lower) < 0 <= f(upper), adjacent doubles. */
  readonly lower: number;
  readonly upper: number;
}

/** s(R) by bisection on [0, sigma_inf] to adjacent doubles, keeping the end with the smaller residual. */
export function v1bSurfaceRoot(radiusM: number, law: V1bLaw, conditions: ReferenceConditions): V1bRoot {
  requirePositive(radiusM, "sphere radius");
  const physics = referencePhysics(conditions);
  const sigmaInfinity = conditions.sigmaInfinity;
  const f = (s: number): number => v1bSurfaceResidual(s, radiusM, law, physics, sigmaInfinity);
  let low = 0;
  let high = sigmaInfinity;
  for (let step = 0; ; step++) {
    if (step > 4096) throw new Error("V1b reference: bisection did not reach adjacent doubles");
    const middle = 0.5 * (low + high);
    if (middle === low || middle === high) break;
    if (f(middle) < 0) low = middle;
    else high = middle;
  }
  const lowResidual = f(low);
  const highResidual = f(high);
  const keepLow = Math.abs(lowResidual) <= Math.abs(highResidual);
  return { radiusM, s: keepLow ? low : high, residual: keepLow ? lowResidual : highResidual, lower: low, upper: high };
}

export interface V1bStaticReference {
  readonly radiusM: number;
  readonly law: string;
  /** s*, alphaHK(s*), B = alphaHK(s*) R / X0 and the kinetic share of the resistance 1 / (1 + B). */
  readonly surface: number;
  readonly alphaHK: number;
  readonly b: number;
  readonly kineticShare: number;
  /** R (sigma_inf - s*) / sigma_inf, metres (item 5's capacitance unit). */
  readonly total: number;
  readonly root: V1bRoot;
}

/** Item 5, "Static": the sphere of radius `radiusM` (the filled volume's R_eq in a row). */
export function v1bStaticReference(radiusM: number, law: V1bLaw, conditions: ReferenceConditions): V1bStaticReference {
  const physics = referencePhysics(conditions);
  const root = v1bSurfaceRoot(radiusM, law, conditions);
  const coefficient = law.alphaHK(root.s);
  const b = (coefficient * radiusM) / physics.kineticLengthM;
  return {
    radiusM,
    law: law.description,
    surface: root.s,
    alphaHK: coefficient,
    b,
    kineticShare: 1 / (1 + b),
    total: (radiusM * (conditions.sigmaInfinity - root.s)) / conditions.sigmaInfinity,
    root,
  };
}

/** Points of the registered Gauss-Legendre rule (item 5, "Growing"). */
export const V1B_QUADRATURE_NODES = 64;

/**
 * Gauss-Legendre nodes and weights on [-1, 1]: each node by Newton's method on P_n from the
 * Chebyshev-like guess cos(pi (i + 3/4) / (n + 1/2)), P_n by its three-term recurrence.
 */
export function gaussLegendre(count: number): { readonly nodes: Float64Array; readonly weights: Float64Array } {
  if (!Number.isSafeInteger(count) || count < 2) throw new Error("Gauss-Legendre: at least two nodes");
  const nodes = new Float64Array(count);
  const weights = new Float64Array(count);
  const half = Math.floor((count + 1) / 2);
  for (let i = 0; i < half; i++) {
    let z = Math.cos((Math.PI * (i + 0.75)) / (count + 0.5));
    let derivative = 0;
    for (let iteration = 0; iteration < 200; iteration++) {
      let p1 = 1;
      let p2 = 0;
      for (let k = 1; k <= count; k++) {
        const p3 = p2;
        p2 = p1;
        p1 = ((2 * k - 1) * z * p2 - (k - 1) * p3) / k;
      }
      derivative = (count * (z * p1 - p2)) / (z * z - 1);
      const previous = z;
      z = previous - p1 / derivative;
      if (Math.abs(z - previous) <= 1e-16) break;
    }
    nodes[i] = -z;
    nodes[count - 1 - i] = z;
    weights[i] = 2 / ((1 - z * z) * derivative * derivative);
    weights[count - 1 - i] = weights[i] as number;
  }
  return { nodes, weights };
}

function gaussLegendreIntegral(f: (x: number) => number, from: number, to: number, count: number): number {
  const { nodes, weights } = gaussLegendre(count);
  const halfWidth = 0.5 * (to - from);
  const middle = 0.5 * (from + to);
  let sum = 0;
  for (let k = 0; k < count; k++) sum += (weights[k] as number) * f(middle + halfWidth * (nodes[k] as number));
  return sum * halfWidth;
}

export interface V1bGrowthReference {
  readonly startRadiusM: number;
  readonly targetRadiusM: number;
  readonly law: string;
  readonly nodes: number;
  /** t(R1) - t(R0) = integral dR / (vKin alphaHK(s(R)) s(R)), Gauss-Legendre in R: the reference. */
  readonly timeS: number;
  /**
   * The second quadrature, in s (check 10): R(s) = X0 (sigma_inf - s) / phi(s), phi(s) = s alphaHK(s),
   * so t = integral from s(R1) to s(R0) of X0 [phi + (sigma_inf - s) phi'] / (vKin phi^3) ds.
   */
  readonly substitutionTimeS: number;
  /** substitutionTimeS / timeS - 1. */
  readonly relativeDifference: number;
  /** s(R0) and s(R1), the substitution's limits, and s(R) at each node of the quadrature in R. */
  readonly startRoot: V1bRoot;
  readonly targetRoot: V1bRoot;
  readonly nodeRoots: readonly V1bRoot[];
}

/** Item 5, "Growing": t(R1) from R0 by 64-point Gauss-Legendre in R, and by substitution in s. */
export function v1bGrowthReference(
  startRadiusM: number,
  targetRadiusM: number,
  law: V1bLaw,
  conditions: ReferenceConditions,
  nodes: number = V1B_QUADRATURE_NODES,
): V1bGrowthReference {
  requirePositive(startRadiusM, "start radius");
  if (!(targetRadiusM > startRadiusM)) throw new Error("V1b growth reference: the target must lie above the start");
  const physics = referencePhysics(conditions);
  const sigmaInfinity = conditions.sigmaInfinity;
  const nodeRoots: V1bRoot[] = [];
  const timeS = gaussLegendreIntegral(
    (radius) => {
      const root = v1bSurfaceRoot(radius, law, conditions);
      nodeRoots.push(root);
      return 1 / (physics.vKinMS * law.alphaHK(root.s) * root.s);
    },
    startRadiusM,
    targetRadiusM,
    nodes,
  );
  const startRoot = v1bSurfaceRoot(startRadiusM, law, conditions);
  const targetRoot = v1bSurfaceRoot(targetRadiusM, law, conditions);
  const substitutionTimeS = gaussLegendreIntegral(
    (s) => {
      const phi = s * law.alphaHK(s);
      return (physics.kineticLengthM * (phi + (sigmaInfinity - s) * law.phiPrime(s))) / (physics.vKinMS * phi * phi * phi);
    },
    targetRoot.s,
    startRoot.s,
    nodes,
  );
  return {
    startRadiusM,
    targetRadiusM,
    law: law.description,
    nodes,
    timeS,
    substitutionTimeS,
    relativeDifference: substitutionTimeS / timeS - 1,
    startRoot,
    targetRoot,
    nodeRoots,
  };
}

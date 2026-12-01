// Numerics verification only (decision 0063 item 3): the references of the axisymmetric rows (WP4
// V1-V3 protocol, item 5). Each is computed here from the case and the filled volume the table
// recomputes from a row's filled-cell list, so no reference reads the solver's report. The
// constants come from core; the sphere goes through sphericalAnalytic, the project's exact
// one-dimensional sphere solution, with its shell at infinity. Pure module: no Node APIs.

import { C_ICE, cSat, diffusivity, kineticLength, vKin } from "@vcc/core";
import type { AxiArm } from "@vcc/solver-axi";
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

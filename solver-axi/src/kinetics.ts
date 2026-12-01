// Transport constants from core and the crystal-face closure (WP4 V1-V3 protocol, item 2:
// "SI units; D = diffusivity(P), c_sat = cSat(T), X0 = kineticLength(T, P), vKin and C_ICE from
// core", and "Crystal"). Kinetics are imported unchanged from core/src/libbrecht.ts. The V1-V3
// arms are a perfect absorber and a constant attachment coefficient; each is a named option and
// is recorded with every result. Pure module: no Node APIs.

import { C_ICE, cSat, diffusivity, kineticLength, vKin } from "@vcc/core";

export type AxiArm =
  | { readonly kind: "perfect-absorber" }
  | { readonly kind: "constant"; readonly alphaHK: number };

export const AXI_ARM_KINDS = ["perfect-absorber", "constant"] as const;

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
 * to the face; the uptake through the face is c_sat G sigma_P.
 */
export function crystalFaceConductance(
  physics: AxiPhysics,
  arm: AxiArm,
  areaM2: number,
  halfWidthM: number,
  areaFactor: number,
): number {
  if (arm.kind === "perfect-absorber") return (physics.diffusivityM2S * areaM2) / halfWidthM;
  return (physics.diffusivityM2S * areaM2) / (halfWidthM + (areaFactor * physics.kineticLengthM) / arm.alphaHK);
}

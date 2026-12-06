// Numerics verification only (decision 0063 item 4): the reference of K5, the growing ball (K5
// protocol of docs/plans/phase10-two-month-program-nov30.md, item 5). A sphere with constant
// alphaHK in a Dirichlet cavity of radius R_eff grows at v(R), the growthVelocityMS of the
// project's exact sphere solution `sphericalAnalytic` with its shell at R_eff; the time from R_0 to
// R is the integral of dR / v(R), by 64-point Gauss-Legendre quadrature in R (V1b's rule, reused
// from the axisymmetric references). Nothing here reads a run. Pure module: no Node APIs.

import { sphericalAnalytic } from "@vcc/solver-cpu";
import { gaussLegendre, V1B_QUADRATURE_NODES } from "../axisymmetric/references.ts";

/** The conditions the reference reads; lengths in cells convert through dxUm. */
export interface GrowthReferenceConditions {
  readonly tempC: number;
  readonly pressurePa: number;
  readonly sigmaInfinity: number;
  readonly dxUm: number;
}

/** The registered rule: V1b's 64 points. */
export const GROWTH_REFERENCE_NODES = V1B_QUADRATURE_NODES;

function requirePositive(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be finite and positive, got ${String(value)}`);
}

/** The sphere's growth velocity at radius `radiusCells`, in m/s, with the shell at `cavityRadiusCells` (Infinity: free space). */
export function sphereGrowthVelocity(
  radiusCells: number,
  cavityRadiusCells: number,
  alphaHKConstant: number,
  conditions: GrowthReferenceConditions,
): number {
  const dxM = conditions.dxUm * 1e-6;
  return sphericalAnalytic(
    {
      radiusM: radiusCells * dxM,
      farRadiusM: Number.isFinite(cavityRadiusCells) ? cavityRadiusCells * dxM : Infinity,
      sigmaInfinity: conditions.sigmaInfinity,
      tempC: conditions.tempC,
      pressurePa: conditions.pressurePa,
    },
    alphaHKConstant,
  ).growthVelocityMS;
}

/**
 * Seconds for the sphere to grow from `startRadiusCells` to `targetRadiusCells`: the integral of
 * dx / v(R) over R in cells, by Gauss-Legendre quadrature with `nodes` points (64 registered).
 */
export function growthReferenceTime(
  startRadiusCells: number,
  targetRadiusCells: number,
  cavityRadiusCells: number,
  alphaHKConstant: number,
  conditions: GrowthReferenceConditions,
  nodes: number = GROWTH_REFERENCE_NODES,
): number {
  requirePositive(startRadiusCells, "start radius");
  requirePositive(alphaHKConstant, "alphaHK");
  requirePositive(conditions.dxUm, "cell size");
  if (!(targetRadiusCells > startRadiusCells)) throw new Error("K5 reference: the target radius must lie above the start");
  if (!(cavityRadiusCells > targetRadiusCells)) throw new Error("K5 reference: the cavity must enclose the target radius");
  const dxM = conditions.dxUm * 1e-6;
  const { nodes: points, weights } = gaussLegendre(nodes);
  const halfWidth = 0.5 * (targetRadiusCells - startRadiusCells);
  const middle = 0.5 * (startRadiusCells + targetRadiusCells);
  let sum = 0;
  for (let k = 0; k < nodes; k++) {
    const radius = middle + halfWidth * (points[k] as number);
    sum += (weights[k] as number) * (dxM / sphereGrowthVelocity(radius, cavityRadiusCells, alphaHKConstant, conditions));
  }
  return sum * halfWidth;
}

// The registry of coupled LK surface policies: the four executed ones and the fifth of ADR 0064.
//
// A surface policy is one checkpointed value because classification, the boundary-value rule and
// the fill geometry must never be mixed across versions (ADR 0009). The four executed policies,
// their guard, their two predicates and their classifier live in ./libbrecht.ts. The live bytes
// of that file are an entry artifact of the frozen Phase 9 M-F/M-K2 protocol
// (research/phase9-mf-mk2-protocol-v1.json), and an existing test rehashes them, so ADR 0064's
// policy is registered HERE and ./libbrecht.ts is left byte-identical. The package index exports
// the names below in place of the narrower ones; for an executed policy every function in this
// file returns exactly what ./libbrecht.ts returns.
//
// `balance-hv-facet-v7` (ADR 0064) keeps aggregate-hv-g1h1-v6's classification table, kinetics,
// noise coupling, fill field, clipping record, hole-fill rule, dual convergence with the v5/v6
// identity and drift bound, far-field conditions and sweep order. It replaces two things:
//
//   boundary value   sigma_b = sigma_cand / (1 + (3/14) * A_b * alphaHK(class, sigma_b) * dx/X_0)
//                    from the pixel's OWN post-smoother candidate, no opposing-pixel mean;
//   fill             rate = A_b * alphaHK * v_kin * sigma_b / dx, so H_b = 1/A_b.
//
// A_b is the facet area the pixel stands for, in units of the basal face: 1 on [01], 2/sqrt(3) on
// [20], and 1 on every other configuration (a labelled P4 choice). Environment-neutral.

import {
  classifyFacet as classifyExecutedFacet,
  isLKSurfacePolicy as isExecutedLKSurfacePolicy,
  metersSmootherDrift as executedPolicyMetersSmootherDrift,
  usesCanonicalOpposingOrder as executedPolicyUsesCanonicalOpposingOrder,
  type FacetClass,
  type LKSurfacePolicy as ExecutedLKSurfacePolicy,
} from "./libbrecht.ts";

/** ADR 0064's boundary-pixel balance policy. */
export const BALANCE_SURFACE_POLICY = "balance-hv-facet-v7";
export type BalanceSurfacePolicy = typeof BALANCE_SURFACE_POLICY;

/** The executed policy whose classification table the balance policy keeps (ADR 0064 item 1). */
export const BALANCE_CLASSIFICATION_POLICY = "aggregate-hv-g1h1-v6";

/** Every recognised coupled LK surface policy. */
export type LKSurfacePolicy = ExecutedLKSurfacePolicy | BalanceSurfacePolicy;

/** True for the one policy that solves each boundary pixel from its own candidate (ADR 0064). */
export function usesBoundaryPixelBalance(policy: LKSurfacePolicy): policy is BalanceSurfacePolicy {
  return policy === BALANCE_SURFACE_POLICY;
}

/** Runtime guard for parsed CLI/checkpoint values, where TypeScript's union is not binding. */
export function isLKSurfacePolicy(value: unknown): value is LKSurfacePolicy {
  return isExecutedLKSurfacePolicy(value) || value === BALANCE_SURFACE_POLICY;
}

/**
 * Whether the divergence identity carries ADR 0013's float64 smoother-drift term. The balance
 * policy keeps the v5/v6 identity and bound. Named once so a later policy cannot be added at one
 * branch site and missed at another.
 */
export function metersSmootherDrift(policy: LKSurfacePolicy): boolean {
  return usesBoundaryPixelBalance(policy) || executedPolicyMetersSmootherDrift(policy);
}

/**
 * Whether the Eq. 5.35 opposing-vapor operands are summed in ascending value order (ADR 0023).
 * False for the balance policy: its boundary update reads one cell and has no such reduction.
 */
export function usesCanonicalOpposingOrder(policy: LKSurfacePolicy): boolean {
  return !usesBoundaryPixelBalance(policy) && executedPolicyUsesCanonicalOpposingOrder(policy);
}

/**
 * Classify one raw [HV] boundary configuration under an explicit coupled surface policy. The
 * balance policy uses aggregate-hv-g1h1-v6's table by delegation, so the two cannot drift apart.
 * An unrecognised policy is rejected by the executed classifier with its own message.
 */
export function classifyFacet(rawNT: number, rawNZ: number, policy: LKSurfacePolicy): FacetClass {
  return classifyExecutedFacet(
    rawNT,
    rawNZ,
    usesBoundaryPixelBalance(policy) ? BALANCE_CLASSIFICATION_POLICY : policy,
  );
}

/**
 * A_b on a flat prism facet. Prism rows of this lattice are (sqrt(3)/2)*dx apart, so a [20] pixel
 * stands for dx of row length times dx of height, which is 2/sqrt(3) basal faces of area
 * (sqrt(3)/2)*dx^2. Written as this one expression everywhere: 2/Math.sqrt(3) and
 * Math.sqrt(4/3) differ in the last place.
 */
export const BALANCE_PRISM_FACET_AREA = 2 / Math.sqrt(3);

/**
 * Facet area A_b of a boundary pixel under the balance policy, in units of the basal face
 * (sqrt(3)/2)*dx^2. Read from the raw counts and not from the kinetic class: [02] is basal
 * kinetics with unit area. A [20] pixel whose two attached neighbours are not adjacent cannot be
 * told from a facet by its counts and takes the prism value; that is part of the P4 choice.
 */
export function balanceFacetArea(rawNT: number, rawNZ: number): number {
  if (!Number.isInteger(rawNT) || rawNT < 0 || rawNT > 6) {
    throw new Error(`raw nT must be an integer in [0, 6], got ${String(rawNT)}`);
  }
  if (!Number.isInteger(rawNZ) || rawNZ < 0 || rawNZ > 2) {
    throw new Error(`raw nZ must be an integer in [0, 2], got ${String(rawNZ)}`);
  }
  if (rawNT === 0 && rawNZ === 0) {
    throw new Error("[00] is not a boundary configuration");
  }
  return rawNT === 2 && rawNZ === 0 ? BALANCE_PRISM_FACET_AREA : 1;
}

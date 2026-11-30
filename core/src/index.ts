export * from "./lattice.ts";
export * from "./params.ts";
export * from "./state.ts";
export * from "./metrics.ts";
export * from "./timeline.ts";
export * from "./checkpoint.ts";
export * from "./lk-resume-checkpoint.ts";
export * from "./discovery-resume-checkpoint.ts";
export * from "./prng.ts";
export * from "./libbrecht.ts";
// ADR 0064: the surface-policy names come from the registry, which wraps the executed ones in
// ./libbrecht.ts and adds balance-hv-facet-v7. A named re-export takes precedence over the star
// export above, so ./libbrecht.ts itself stays byte-identical (its live bytes are pinned).
export {
  BALANCE_CLASSIFICATION_POLICY,
  BALANCE_PRISM_FACET_AREA,
  BALANCE_SURFACE_POLICY,
  balanceFacetArea,
  classifyFacet,
  isLKSurfacePolicy,
  metersSmootherDrift,
  usesBoundaryPixelBalance,
  usesCanonicalOpposingOrder,
  type BalanceSurfacePolicy,
  type LKSurfacePolicy,
} from "./surface-policy.ts";
export * from "./target-observables.ts";

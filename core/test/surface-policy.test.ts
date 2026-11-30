// ADR 0064 — the policy registry that carries the fifth coupled LK surface policy,
// balance-hv-facet-v7. The four executed policies and their classifier stay in
// core/src/libbrecht.ts, whose live bytes are pinned by the frozen Phase 9 M-F/M-K2 protocol;
// the registry wraps them. These tests hold the wrapper to two things: for an executed policy it
// returns exactly what the executed function returns, and the new policy gets the behaviour ADR
// 0064 registers.

import { describe, expect, it } from "vitest";
import {
  BALANCE_PRISM_FACET_AREA,
  BALANCE_SURFACE_POLICY,
  balanceFacetArea,
  classifyFacet,
  decodeLKCheckpoint,
  domainCenter,
  encodeLKCheckpoint,
  isLKSurfacePolicy,
  metersSmootherDrift,
  usesBoundaryPixelBalance,
  usesCanonicalOpposingOrder,
  type FacetClass,
  type LKRunState,
  type LKSurfacePolicy,
} from "@vcc/core";
import {
  classifyFacet as classifyExecutedFacet,
  isLKSurfacePolicy as isExecutedLKSurfacePolicy,
  metersSmootherDrift as executedPolicyMetersSmootherDrift,
  usesCanonicalOpposingOrder as executedPolicyUsesCanonicalOpposingOrder,
  type LKSurfacePolicy as ExecutedLKSurfacePolicy,
} from "../src/libbrecht.ts";

const EXECUTED: readonly ExecutedLKSurfacePolicy[] = [
  "legacy-v3",
  "aggregate-hv-g1h1-v4",
  "aggregate-hv-g1h1-v5",
  "aggregate-hv-g1h1-v6",
];

/** Every valid boundary configuration: n_T in [0, 6], n_Z in [0, 2], not [00]. */
const CONFIGURATIONS: ReadonlyArray<readonly [number, number]> = (() => {
  const out: Array<readonly [number, number]> = [];
  for (let nT = 0; nT <= 6; nT++) {
    for (let nZ = 0; nZ <= 2; nZ++) {
      if (nT !== 0 || nZ !== 0) out.push([nT, nZ]);
    }
  }
  return out;
})();

describe("surface-policy registry (ADR 0064)", () => {
  it("names the fifth policy and keeps the executed guard's verdict on everything else", () => {
    expect(BALANCE_SURFACE_POLICY).toBe("balance-hv-facet-v7");
    expect(isLKSurfacePolicy(BALANCE_SURFACE_POLICY)).toBe(true);
    // The executed guard is untouched and still does not know the new name.
    expect(isExecutedLKSurfacePolicy(BALANCE_SURFACE_POLICY)).toBe(false);
    for (const policy of EXECUTED) expect(isLKSurfacePolicy(policy), policy).toBe(true);
    for (const value of [
      undefined,
      null,
      "",
      "v7",
      "balance",
      "balance-hv-facet-v6",
      "balance-hv-facet-v8",
      "aggregate-hv-g1h1-v7",
      " balance-hv-facet-v7",
      7,
      {},
    ]) {
      expect(isLKSurfacePolicy(value), String(value)).toBe(false);
      expect(isExecutedLKSurfacePolicy(value), String(value)).toBe(false);
    }
  });

  it("returns for each executed policy exactly what the executed predicates return", () => {
    for (const policy of EXECUTED) {
      expect(metersSmootherDrift(policy), policy).toBe(executedPolicyMetersSmootherDrift(policy));
      expect(usesCanonicalOpposingOrder(policy), policy).toBe(
        executedPolicyUsesCanonicalOpposingOrder(policy),
      );
      expect(usesBoundaryPixelBalance(policy), policy).toBe(false);
      for (const [nT, nZ] of CONFIGURATIONS) {
        expect(classifyFacet(nT, nZ, policy), `${policy} [${nT}${nZ}]`).toBe(
          classifyExecutedFacet(nT, nZ, policy),
        );
      }
    }
  });

  it("gives the new policy the v5/v6 drift identity, no opposing-pixel order, and its own law", () => {
    expect(usesBoundaryPixelBalance(BALANCE_SURFACE_POLICY)).toBe(true);
    // It keeps the three-term identity and drift bound of aggregate v5/v6 (ADR 0064 item 1).
    expect(metersSmootherDrift(BALANCE_SURFACE_POLICY)).toBe(true);
    // Its boundary update reads one cell: there is no opposing-pixel reduction to order.
    expect(usesCanonicalOpposingOrder(BALANCE_SURFACE_POLICY)).toBe(false);
  });

  it("classifies under the new policy exactly as aggregate-hv-g1h1-v6 does", () => {
    const expected = new Map<string, FacetClass>([
      ["01", "basal"],
      ["02", "basal"],
      ["10", "inhibited"],
      ["20", "prism"],
    ]);
    for (const [nT, nZ] of CONFIGURATIONS) {
      const viaRegistry = classifyFacet(nT, nZ, BALANCE_SURFACE_POLICY);
      expect(viaRegistry, `[${nT}${nZ}]`).toBe(classifyExecutedFacet(nT, nZ, "aggregate-hv-g1h1-v6"));
      expect(viaRegistry, `[${nT}${nZ}]`).toBe(expected.get(`${nT}${nZ}`) ?? "rough");
    }
  });

  it("rejects an unknown policy and invalid counts with the executed classifier's messages", () => {
    expect(() => classifyFacet(0, 1, "bogus" as unknown as LKSurfacePolicy)).toThrow(
      /unknown LK surface policy: bogus/,
    );
    expect(() =>
      classifyFacet(0, 1, "aggregate-hv-g1h1-v7" as unknown as LKSurfacePolicy),
    ).toThrow(/unknown LK surface policy/);
    expect(() => classifyFacet(0, 0, BALANCE_SURFACE_POLICY)).toThrow(/\[00\] is not a boundary/);
    expect(() => classifyFacet(7, 0, BALANCE_SURFACE_POLICY)).toThrow(/raw nT/);
    expect(() => classifyFacet(0, 3, BALANCE_SURFACE_POLICY)).toThrow(/raw nZ/);
    expect(() => classifyFacet(1.5, 0, BALANCE_SURFACE_POLICY)).toThrow(/raw nT/);
  });

  it("reads the facet area from the raw counts: 2/sqrt(3) on [20] and 1 on everything else", () => {
    // The prism value, derived here and not copied: a flat prism facet's rows are (sqrt(3)/2)*dx
    // apart, so one pixel stands for dx of row length times dx of height, dx^2, in units of the
    // basal face (sqrt(3)/2)*dx^2.
    const basalFace = Math.sqrt(3) / 2;
    expect(BALANCE_PRISM_FACET_AREA).toBeCloseTo(1 / basalFace, 15);
    expect(BALANCE_PRISM_FACET_AREA).toBe(2 / Math.sqrt(3));
    // Neither the per-contact 4/3 that decision 0009 rejected nor the unit value.
    expect(Math.abs(BALANCE_PRISM_FACET_AREA - 4 / 3)).toBeGreaterThan(0.17);
    expect(Math.abs(BALANCE_PRISM_FACET_AREA - 1)).toBeGreaterThan(0.15);
    for (const [nT, nZ] of CONFIGURATIONS) {
      const expected = nT === 2 && nZ === 0 ? 2 / Math.sqrt(3) : 1;
      expect(balanceFacetArea(nT, nZ), `[${nT}${nZ}]`).toBe(expected);
    }
    // [02] is basal kinetics with unit area: the area follows the counts, not the class.
    expect(classifyFacet(0, 2, BALANCE_SURFACE_POLICY)).toBe("basal");
    expect(balanceFacetArea(0, 2)).toBe(1);
    // [21] and [22] are rough and keep the unit value although n_T = 2.
    expect(balanceFacetArea(2, 1)).toBe(1);
    expect(balanceFacetArea(2, 2)).toBe(1);
    expect(() => balanceFacetArea(0, 0)).toThrow(/\[00\] is not a boundary/);
    expect(() => balanceFacetArea(-1, 0)).toThrow(/raw nT/);
    expect(() => balanceFacetArea(0, 3)).toThrow(/raw nZ/);
    expect(() => balanceFacetArea(Number.NaN, 0)).toThrow(/raw nT/);
  });
});

describe("version-2 final snapshot under the new policy (ADR 0064 item 5)", () => {
  function syntheticState(surfacePolicy: LKSurfacePolicy): LKRunState {
    // A box domain has no wall cells, so every cell may carry a value.
    const dims = { nx: 5, ny: 5, nz: 3 };
    const n = dims.nx * dims.ny * dims.nz;
    const a = new Uint8Array(n);
    const f = new Float64Array(n);
    const sigma = new Float64Array(n);
    const [ic, jc, kc] = domainCenter(dims);
    const seed = kc * dims.nx * dims.ny + jc * dims.nx + ic;
    for (let index = 0; index < n; index++) {
      sigma[index] = 0.002 * (1 - 1 / (2 + (index % 11)));
      f[index] = (index % 5) / 8;
    }
    a[seed] = 1;
    f[seed] = 1;
    sigma[seed] = 0;
    return {
      dims,
      tick: 3,
      simTimeSeconds: 0.5,
      rngSeed: 9,
      noiseEpsilon: 0,
      domain: "box",
      center: [ic, jc, kc],
      tempC: -15,
      sigmaInfinity: 0.002,
      dxUm: 0.35,
      pressurePa: 101325,
      paramSet: "CAK_A1",
      cflFill: 0.1,
      relaxTol: 1e-9,
      divTol: 1e-7,
      relaxMaxSweeps: 200_000,
      surfacePolicy,
      farField: "dirichlet",
      a,
      f,
      sigma,
    };
  }

  it("round-trips the policy name and the three fields bit for bit", () => {
    const state = syntheticState(BALANCE_SURFACE_POLICY);
    const decoded = decodeLKCheckpoint(encodeLKCheckpoint(state));
    expect(decoded.header.version).toBe(2);
    expect(decoded.header.surfacePolicy).toBe("balance-hv-facet-v7");
    expect(decoded.state.surfacePolicy).toBe("balance-hv-facet-v7");
    expect(Array.from(decoded.state.a)).toEqual(Array.from(state.a));
    expect(Array.from(decoded.state.f)).toEqual(Array.from(state.f));
    expect(Array.from(decoded.state.sigma)).toEqual(Array.from(state.sigma));
  });

  it("writes bytes that differ from an aggregate-v6 snapshot only through the policy name", () => {
    const balance = encodeLKCheckpoint(syntheticState(BALANCE_SURFACE_POLICY));
    const aggregate = encodeLKCheckpoint(syntheticState("aggregate-hv-g1h1-v6"));
    expect(decodeLKCheckpoint(aggregate).state.surfacePolicy).toBe("aggregate-hv-g1h1-v6");
    // Same fields, another name: a reader can never take one policy's snapshot for the other's.
    expect(Array.from(balance)).not.toEqual(Array.from(aggregate));
    const back = decodeLKCheckpoint(balance);
    expect(Array.from(back.state.sigma)).toEqual(Array.from(decodeLKCheckpoint(aggregate).state.sigma));
  });

  it("still refuses a name that is not a policy", () => {
    const state = syntheticState("aggregate-hv-g1h1-v6");
    expect(() =>
      encodeLKCheckpoint({ ...state, surfacePolicy: "balance-hv-facet-v8" } as unknown as LKRunState),
    ).toThrow(/surfacePolicy/);
    expect(() =>
      encodeLKCheckpoint({ ...state, surfacePolicy: "aggregate-hv-g1h1-v7" } as unknown as LKRunState),
    ).toThrow(/surfacePolicy/);
  });
});

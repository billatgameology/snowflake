// ADR 0064 item 5 — the GPU path stays aggregate-hv-g1h1-v5 only. A version 2 final snapshot may
// name balance-hv-facet-v7 (the CPU oracle writes one), so the conversion in both directions has
// to refuse it rather than carry the name into a solver that has no such law.
//
// The existing cases in lk-conversion.test.ts relabel a decoded v5 checkpoint. These start from a
// real v2 snapshot whose own bytes name the new policy, and each has the v5 control beside it.

import {
  BALANCE_SURFACE_POLICY,
  decodeLKCheckpoint,
  encodeLKCheckpoint,
  type LKRunState,
  type LKSurfacePolicy,
} from "@vcc/core";
import { describe, expect, it } from "vitest";
import {
  gpuLkSnapshotFromDecodedCheckpoint,
  gpuLkSnapshotToCpuRunState,
} from "../src/lk-conversion.ts";

function state(surfacePolicy: LKSurfacePolicy): LKRunState {
  return {
    dims: { nx: 3, ny: 3, nz: 3 },
    tick: 7,
    simTimeSeconds: 1.25,
    rngSeed: 42,
    noiseEpsilon: 0.01,
    domain: "box",
    center: [1, 1, 1],
    tempC: -15,
    sigmaInfinity: 0.002,
    dxUm: 0.35,
    pressurePa: 101_325,
    paramSet: "CAK_A1",
    cflFill: 0.1,
    relaxTol: 1e-9,
    divTol: 1e-7,
    relaxMaxSweeps: 1000,
    surfacePolicy,
    farField: "dirichlet",
    a: new Uint8Array(27),
    f: new Float64Array(27),
    sigma: new Float64Array(27).fill(0.002),
  };
}

describe("GPU LK conversion and balance-hv-facet-v7 (ADR 0064)", () => {
  it("refuses a version 2 snapshot whose bytes name the policy; its v5 twin converts", () => {
    const decoded = decodeLKCheckpoint(encodeLKCheckpoint(state(BALANCE_SURFACE_POLICY)));
    expect(decoded.header.version).toBe(2);
    expect(decoded.header.surfacePolicy).toBe("balance-hv-facet-v7");
    expect(decoded.state.surfacePolicy).toBe("balance-hv-facet-v7");
    expect(() => gpuLkSnapshotFromDecodedCheckpoint(decoded)).toThrow(
      /GPU LK conversion supports only aggregate-hv-g1h1-v5/,
    );

    const control = gpuLkSnapshotFromDecodedCheckpoint(
      decodeLKCheckpoint(encodeLKCheckpoint(state("aggregate-hv-g1h1-v5"))),
    );
    expect(control.metadata.surfacePolicy).toBe("aggregate-hv-g1h1-v5");
  });

  it("refuses, in the other direction, a GPU snapshot relabelled with the policy", () => {
    const snapshot = gpuLkSnapshotFromDecodedCheckpoint(
      decodeLKCheckpoint(encodeLKCheckpoint(state("aggregate-hv-g1h1-v5"))),
    );
    expect(gpuLkSnapshotToCpuRunState(snapshot).surfacePolicy).toBe("aggregate-hv-g1h1-v5");
    const relabelled = {
      ...snapshot,
      metadata: { ...snapshot.metadata, surfacePolicy: BALANCE_SURFACE_POLICY as never },
    };
    expect(() => gpuLkSnapshotToCpuRunState(relabelled)).toThrow(
      /GPU LK conversion supports only aggregate-hv-g1h1-v5/,
    );
  });
});

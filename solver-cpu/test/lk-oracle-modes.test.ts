// Decision 0065 items 1, 4 and 8 as the WP3 protocol registers them (docs/plans/
// phase10-two-month-program-nov30.md, "WP3 protocol", items 1 and 5): the three options, every
// refusal by name with its admitted control, the read-only mode record, the restore argument, the
// export refusals, the timeline refusal of the event mode, and the check that relaxation does not
// read the fill array. Numerics verification only: no validation, habit or gate claim.
//
// Case 5 of the protocol's list for this file, and the accelerated halves of cases 3 and 4, need the
// accelerated relaxation, which a later WP3 step builds; each is marked TODO below where it belongs.
// A case may be split, never dropped.

import { describe, expect, it } from "vitest";
import {
  decodeDiscoveryResumeCheckpoint,
  domainCenter,
  encodeDiscoveryResumeCheckpoint,
  type LKSurfacePolicy,
} from "@vcc/core";
import {
  LKSolver,
  type LKDiscoveryRestoreModes,
  type LKModeRecord,
  type LKSolverOptions,
} from "@vcc/solver-cpu";

const V6 = "aggregate-hv-g1h1-v6";
const BALANCE = "balance-hv-facet-v7";
const dims = { nx: 16, ny: 16, nz: 16 } as const;

// No cflFill here: the event mode refuses an explicit one, so every default-stepping solver below
// takes the default 0.1 unless a case sets it.
const production = {
  surfacePolicy: V6,
  dims,
  center: domainCenter(dims),
  tempC: -15,
  sigmaInfinity: 0.01,
  dxUm: 0.35,
  pressurePa: 101325,
  paramSet: "M1",
  relaxTol: 1e-8,
  divTol: 1e-6,
  relaxMaxSweeps: 200000,
  rngSeed: 1,
  noiseEpsilon: 0,
  domain: "hexPrism",
  farField: "monopole-matched",
  seedRadius: 2,
  seedThickness: 1,
} as const;

/** Decisions 0058 and 0059 together, admitted with either mode and the completion under v6. */
const width = {
  experimentalBasalWidthCells: 3,
  experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds: 4.375 },
} as const;

const RECORD_KEYS = [
  "boundaryZeroCrossing",
  "cflFill",
  "farFieldUpdates",
  "lastRelaxationExtrapolationMilliseconds",
  "lastRelaxationExtrapolations",
  "lastRelaxationRestarts",
  "lastRelaxationZeroCrossingCompletionsAllSweeps",
  "lastRelaxationZeroCrossingCompletionsFinalSweep",
  "lastUpdateFillStepSeconds",
  "lastUpdateKind",
  "lastUpdateShellTargetDifference",
  "relaxationMode",
  "steppingMode",
  "zeroCrossingCompletions",
  "zeroTimeTopologyUpdates",
];

function bytes(field: Uint8Array | Float64Array): Uint8Array {
  return new Uint8Array(field.buffer, field.byteOffset, field.byteLength);
}

/** Index of the first differing byte, or -1: a cheap exact comparison of whole fields. */
function firstDifference(left: Uint8Array | Float64Array, right: Uint8Array | Float64Array): number {
  const a = bytes(left);
  const b = bytes(right);
  if (a.length !== b.length) return Math.min(a.length, b.length);
  for (let index = 0; index < a.length; index++) if (a[index] !== b[index]) return index;
  return -1;
}

/** The record a solver must show before any update or relaxation. */
function freshRecord(
  steppingMode: LKModeRecord["steppingMode"],
  relaxationMode: LKModeRecord["relaxationMode"],
  boundaryZeroCrossing: LKModeRecord["boundaryZeroCrossing"],
  cflFill: number,
): LKModeRecord {
  return {
    steppingMode,
    relaxationMode,
    boundaryZeroCrossing,
    cflFill: steppingMode === "event" ? "not-applicable" : cflFill,
    zeroTimeTopologyUpdates: 0,
    farFieldUpdates: 0,
    zeroCrossingCompletions: 0,
    lastUpdateKind: null,
    lastUpdateFillStepSeconds: null,
    lastUpdateShellTargetDifference: null,
    lastRelaxationExtrapolations: 0,
    lastRelaxationRestarts: 0,
    lastRelaxationExtrapolationMilliseconds: 0,
    lastRelaxationZeroCrossingCompletionsFinalSweep: 0,
    lastRelaxationZeroCrossingCompletionsAllSweeps: 0,
  };
}

describe("decision 0065 options — case 1: admitted constructions show their values", () => {
  const admitted: ReadonlyArray<readonly [string, Partial<LKSolverOptions>]> = [
    ["the defaults under v6", {}],
    ["the defaults under v7", { surfacePolicy: BALANCE }],
    ["event under v6", { steppingMode: "event" }],
    ["accelerated under v6", { relaxationMode: "accelerated" }],
    ["the completion under v6", { boundaryZeroCrossing: "complete" }],
    ["event under v7", { surfacePolicy: BALANCE, steppingMode: "event" }],
    ["accelerated under v7", { surfacePolicy: BALANCE, relaxationMode: "accelerated" }],
    ["event under v6 with the width options", { ...width, steppingMode: "event" }],
    ["accelerated under v6 with the width options", { ...width, relaxationMode: "accelerated" }],
    ["the completion under v6 with the width options", { ...width, boundaryZeroCrossing: "complete" }],
    [
      "all three under v6 with the width options",
      { ...width, steppingMode: "event", relaxationMode: "accelerated", boundaryZeroCrossing: "complete" },
    ],
    // "Any far field" (decision 0065 item 1): fixed-sigma and the diagnostic reflecting lane too.
    ["event under v6, fixed-sigma Dirichlet", { farField: "dirichlet", steppingMode: "event" }],
    ["accelerated under v7, reflecting", { surfacePolicy: BALANCE, farField: "reflecting", relaxationMode: "accelerated" }],
    ["the completion under v6, fixed-sigma Dirichlet", { farField: "dirichlet", boundaryZeroCrossing: "complete" }],
  ];

  for (const [label, selection] of admitted) {
    it(label, () => {
      const solver = new LKSolver({ ...production, ...selection });
      const steppingMode = selection.steppingMode ?? "fill-cfl";
      const relaxationMode = selection.relaxationMode ?? "plain";
      const boundaryZeroCrossing = selection.boundaryZeroCrossing ?? "throw";
      expect(solver.steppingMode).toBe(steppingMode);
      expect(solver.relaxationMode).toBe(relaxationMode);
      expect(solver.boundaryZeroCrossing).toBe(boundaryZeroCrossing);
      // The fill-CFL field keeps its default in the event mode, where it is never read.
      expect(solver.cflFill).toBe(0.1);
      const record = solver.modeRecord();
      expect(Object.keys(record).sort()).toEqual(RECORD_KEYS);
      expect(record).toEqual(freshRecord(steppingMode, relaxationMode, boundaryZeroCrossing, 0.1));
      expect(Object.isFrozen(record)).toBe(true);
      // Read-only: a second read is equal and the solver's state is untouched by it.
      expect(solver.modeRecord()).toEqual(record);
      expect(solver.cyclePhase()).toBe("boundary");
    });
  }

  it("records an explicit fill-CFL under the default stepping", () => {
    const solver = new LKSolver({ ...production, cflFill: 0.05, boundaryZeroCrossing: "complete" });
    expect(solver.modeRecord()).toEqual(freshRecord("fill-cfl", "plain", "complete", 0.05));
  });
});

describe("decision 0065 options — case 2: every refusal by name, with its admitted control", () => {
  const selections = [
    ["steppingMode event", { steppingMode: "event" }],
    ["relaxationMode accelerated", { relaxationMode: "accelerated" }],
    ["boundaryZeroCrossing complete", { boundaryZeroCrossing: "complete" }],
  ] as const;

  it("refuses either mode and the completion under legacy-v3, v4 and v5, and the completion under v7", () => {
    for (const [name, selection] of selections) {
      const refused: LKSurfacePolicy[] = ["legacy-v3", "aggregate-hv-g1h1-v4", "aggregate-hv-g1h1-v5"];
      if (name === "boundaryZeroCrossing complete") refused.push(BALANCE);
      const admittedPolicies: LKSurfacePolicy[] =
        name === "boundaryZeroCrossing complete" ? [V6] : [V6, BALANCE];
      for (const surfacePolicy of refused) {
        const message = `${name} requires ${admittedPolicies.join(" or ")}, got ${surfacePolicy} (decision 0065)`;
        expect(() => new LKSolver({ ...production, ...selection, surfacePolicy }), `${name} ${surfacePolicy}`)
          .toThrow(message);
        // The policy itself constructs without the option, so the option is what is refused.
        expect(() => new LKSolver({ ...production, surfacePolicy }), surfacePolicy).not.toThrow();
      }
      for (const surfacePolicy of admittedPolicies) {
        expect(new LKSolver({ ...production, ...selection, surfacePolicy }).surfacePolicy).toBe(surfacePolicy);
      }
    }
  });

  it("refuses either mode and the completion with facet dips or either hole-filling value", () => {
    const experiments = [
      ["experimentalFacetDips", { experimentalFacetDips: "prism-only" }, "experimentalFacetDips"],
      ["experimentalHoleFilling enabled", { experimentalHoleFilling: "enabled" }, "experimentalHoleFilling enabled"],
      ["experimentalHoleFilling disabled", { experimentalHoleFilling: "disabled" }, "experimentalHoleFilling disabled"],
    ] as const;
    for (const [name, selection] of selections) {
      for (const [label, experiment, named] of experiments) {
        expect(() => new LKSolver({ ...production, ...selection, ...experiment }), `${name} ${label}`)
          .toThrow(`${name} cannot combine with ${named} (decision 0065 item 1)`);
        // Controls: the experiment alone and the selection alone both construct under v6 and M1.
        expect(() => new LKSolver({ ...production, ...experiment }), label).not.toThrow();
        expect(() => new LKSolver({ ...production, ...selection }), name).not.toThrow();
      }
    }
  });

  it("refuses noise in the event mode only", () => {
    expect(() => new LKSolver({ ...production, steppingMode: "event", noiseEpsilon: 1e-5 })).toThrow(
      /^steppingMode event refuses noiseEpsilon above 0: the noise is keyed to the update counter/,
    );
    expect(new LKSolver({ ...production, steppingMode: "event", noiseEpsilon: 0 }).steppingMode).toBe("event");
    expect(new LKSolver({ ...production, noiseEpsilon: 1e-5 }).noiseEpsilon).toBe(1e-5);
    expect(new LKSolver({ ...production, relaxationMode: "accelerated", noiseEpsilon: 1e-5 }).noiseEpsilon).toBe(1e-5);
    expect(new LKSolver({ ...production, boundaryZeroCrossing: "complete", noiseEpsilon: 1e-5 }).noiseEpsilon)
      .toBe(1e-5);
  });

  it("refuses an explicit fill-CFL in the event mode, the default value included", () => {
    for (const cflFill of [0.1, 0.05]) {
      expect(() => new LKSolver({ ...production, steppingMode: "event", cflFill }), String(cflFill)).toThrow(
        /^steppingMode event refuses an explicit cflFill: the fill-CFL is not applicable in the event mode/,
      );
      // Controls: the default stepping takes it, and the event mode without it constructs.
      expect(new LKSolver({ ...production, cflFill }).cflFill).toBe(cflFill);
      expect(new LKSolver({ ...production, relaxationMode: "accelerated", cflFill }).cflFill).toBe(cflFill);
    }
    expect(new LKSolver({ ...production, steppingMode: "event" }).modeRecord().cflFill).toBe("not-applicable");
    // A null fill-CFL reads as absent, as the constructor reads it everywhere, and is admitted.
    const nullCfl = new LKSolver({ ...production, steppingMode: "event", cflFill: null as unknown as number });
    expect(nullCfl.cflFill).toBe(0.1);
    expect(nullCfl.modeRecord().cflFill).toBe("not-applicable");
  });

  it("refuses an unknown value of each option by name", () => {
    const unknown = [
      [{ steppingMode: "events" }, "steppingMode must be fill-cfl or event, got events"],
      [{ steppingMode: 0 }, "steppingMode must be fill-cfl or event, got 0"],
      [{ relaxationMode: "anderson" }, "relaxationMode must be plain or accelerated, got anderson"],
      [{ relaxationMode: 1 }, "relaxationMode must be plain or accelerated, got 1"],
      [{ boundaryZeroCrossing: "clamp" }, "boundaryZeroCrossing must be throw or complete, got clamp"],
      [{ boundaryZeroCrossing: true }, "boundaryZeroCrossing must be throw or complete, got true"],
    ] as const;
    for (const [selection, message] of unknown) {
      expect(() => new LKSolver({ ...production, ...(selection as unknown as Partial<LKSolverOptions>) }))
        .toThrow(message);
    }
    // Controls: every registered value constructs, and an absent field reads as its default.
    for (const steppingMode of ["fill-cfl", "event"] as const) {
      expect(new LKSolver({ ...production, steppingMode }).steppingMode).toBe(steppingMode);
    }
    for (const relaxationMode of ["plain", "accelerated"] as const) {
      expect(new LKSolver({ ...production, relaxationMode }).relaxationMode).toBe(relaxationMode);
    }
    for (const boundaryZeroCrossing of ["throw", "complete"] as const) {
      expect(new LKSolver({ ...production, boundaryZeroCrossing }).boundaryZeroCrossing).toBe(boundaryZeroCrossing);
    }
    // As for every other option of the constructor, null reads as absent, so as the default.
    const absent = new LKSolver({
      ...production,
      ...({ steppingMode: null, relaxationMode: null, boundaryZeroCrossing: null } as unknown as Partial<LKSolverOptions>),
    });
    expect(absent.modeRecord()).toEqual(freshRecord("fill-cfl", "plain", "throw", 0.1));
  });

  it("keeps the R26 hook guard the first validation", () => {
    // Every hooked construction below also selects something refused; the hook guard must win.
    const hooked = [
      { steppingMode: "events" },
      { surfacePolicy: "aggregate-hv-g1h1-v4", relaxationMode: "accelerated" },
      { surfacePolicy: BALANCE, boundaryZeroCrossing: "complete" },
      { steppingMode: "event", noiseEpsilon: 1e-5, cflFill: 0.1 },
    ] as const;
    for (const selection of hooked) {
      const options = { ...production, ...(selection as unknown as Partial<LKSolverOptions>) };
      expect(() => new LKSolver({ ...options, testAlphaOverride: () => 1 })).toThrow(/TEST-ONLY hook/);
      expect(() => new LKSolver({ ...options, testExtraSeedSites: [0] })).toThrow(/TEST-ONLY hook/);
      // With the explicit opt-in the hook guard passes and the mode refusal names itself instead.
      expect(() => new LKSolver({ ...options, testMode: true, testAlphaOverride: () => 1 }))
        .toThrow(/^(steppingMode|relaxationMode|boundaryZeroCrossing) /);
    }
  });
});

describe("decision 0065 item 4 — case 3: the reports gain no key in any mode", () => {
  // The discovery runner writes both reports whole into its event lines, so a key added in any mode
  // would move default output bytes (WP3 protocol item 1, Records).
  const RELAXATION_KEYS = [
    "converged",
    "divergenceResidual",
    "minLocalSurfaceExchangeDiagnostic",
    "residual",
    "shellClampDiagnostic",
    "smootherDriftDiagnostic",
    "surfaceExchangeDiagnostic",
    "sweeps",
  ];
  const SURFACE_KEYS = [
    "attachedNow",
    "deltaTimeSeconds",
    "holeFillCount",
    "maxKineticFillIncrement",
    "skippedUnconverged",
    "stalled",
  ];

  /** One relaxation and one update; both reports' keys, and the kind the update recorded. */
  function cycle(solver: LKSolver, label: string): LKModeRecord["lastUpdateKind"] {
    const relaxation = solver.relaxField();
    expect(relaxation.converged, label).toBe(true);
    expect(Object.keys(relaxation).sort(), label).toEqual(RELAXATION_KEYS);
    const surface = solver.advanceSurface();
    expect(Object.keys(surface).sort(), label).toEqual(SURFACE_KEYS);
    expect(Object.keys(solver.lastRelaxation as object).sort(), label).toEqual(RELAXATION_KEYS);
    return solver.modeRecord().lastUpdateKind;
  }

  it("the default stepping, the control", () => {
    expect(cycle(new LKSolver(production), "fill-cfl")).toBe("fill-cfl");
    expect(cycle(new LKSolver({ ...production, surfacePolicy: BALANCE }), "fill-cfl v7")).toBe("fill-cfl");
  });

  it("the event mode, after an update of each kind", () => {
    const kinds = new Set<string>();
    for (const surfacePolicy of [V6, BALANCE] as const) {
      // From the seed on the monopole shell: far-field updates, then a step.
      const solver = new LKSolver({ ...production, surfacePolicy, steppingMode: "event" });
      let kind = cycle(solver, `${surfacePolicy} first`);
      kinds.add(kind as string);
      for (let update = 2; update <= 8 && kind !== "step"; update++) {
        kind = cycle(solver, `${surfacePolicy} ${update}`);
        kinds.add(kind as string);
      }
      expect(kind).toBe("step");
      expect(solver.modeRecord().farFieldUpdates).toBeGreaterThan(0);
      // A boundary cell set to f = 1 makes the next update a zero-time topology update.
      solver.f[solver.boundaryCells()[0] as number] = 1;
      kinds.add(cycle(solver, `${surfacePolicy} topology`) as string);
    }
    // A zeroed field after one loose sweep has no positive rate and no cutoff: a stall.
    const stalling = new LKSolver({
      ...production,
      steppingMode: "event",
      relaxTol: 1e9,
      divTol: 1e308,
      relaxMaxSweeps: 1,
    });
    stalling.sigma.fill(0);
    kinds.add(cycle(stalling, "stall") as string);
    expect([...kinds].sort()).toEqual(["far-field", "stalled", "step", "topology"]);
  }, 900_000);

  // TODO (WP3 protocol item 5, case 3's accelerated half, built with the accelerated relaxation):
  // the same key sets after a relaxation and an update under relaxationMode "accelerated".
});

describe("decision 0065 — case 4: relaxation does not read the fill array", () => {
  // If this case fails, WP3 stops and the plan records it (decision 0065 item 9; protocol step 2).
  // TODO (WP3 protocol item 5, case 4's accelerated half, built with the accelerated relaxation):
  // repeat each policy below with relaxationMode "accelerated".
  for (const surfacePolicy of [V6, BALANCE] as const) {
    it(`${surfacePolicy}, plain relaxation: fill values change no field, report or cached pair`, () => {
      const options = { ...production, surfacePolicy };
      const reference = new LKSolver(options);
      const perturbed = new LKSolver(options);
      // Identical histories first, so the field, the shell's lagged rate and the fills are not trivial.
      for (let cycle = 0; cycle < 4; cycle++) {
        const expected = reference.step();
        expect(expected.relaxation.converged).toBe(true);
        expect(perturbed.step()).toEqual(expected);
      }
      for (const field of ["a", "f", "sigma"] as const) {
        expect(firstDifference(perturbed[field], reference[field]), field).toBe(-1);
      }
      expect(reference.fillLedger).toBeGreaterThan(0);

      // The two solvers now differ only in f on unattached boundary cells, every value in [0, 1).
      const pattern = [0, 0.25, 0.5, 0.75, 0.9, 1 - 2 ** -53];
      const boundary = perturbed.boundaryCells();
      expect(boundary.length).toBeGreaterThan(0);
      let changed = 0;
      boundary.forEach((cell, position) => {
        expect(perturbed.a[cell]).toBe(0);
        const value = pattern[position % pattern.length] as number;
        if (!Object.is(perturbed.f[cell], value)) changed++;
        perturbed.f[cell] = value;
      });
      expect(changed).toBeGreaterThan(boundary.length / 2);
      expect(boundary.every((cell) => perturbed.f[cell] >= 0 && perturbed.f[cell] < 1)).toBe(true);
      expect(firstDifference(perturbed.f, reference.f)).not.toBe(-1);
      for (const field of ["a", "sigma"] as const) {
        expect(firstDifference(perturbed[field], reference[field]), field).toBe(-1);
      }
      const referenceFill = reference.f.slice();
      const perturbedFill = perturbed.f.slice();

      const expectedReport = reference.relaxField();
      expect(expectedReport.converged).toBe(true);
      expect(expectedReport.sweeps).toBeGreaterThan(1);
      expect(perturbed.relaxField()).toEqual(expectedReport);
      expect(firstDifference(perturbed.sigma, reference.sigma)).toBe(-1);
      for (const cell of reference.boundaryCells()) {
        if (surfacePolicy === BALANCE) {
          expect(perturbed.balanceBoundaryState(cell)).toEqual(reference.balanceBoundaryState(cell));
        } else {
          expect(perturbed.boundaryState(cell)).toEqual(reference.boundaryState(cell));
        }
      }
      // Relaxation wrote no fill either.
      expect(firstDifference(reference.f, referenceFill)).toBe(-1);
      expect(firstDifference(perturbed.f, perturbedFill)).toBe(-1);
    }, 900_000);
  }
});

// TODO (WP3 protocol item 5, lk-oracle-modes case 5, built with the accelerated relaxation):
// Dirichlet and monopole shells under v6 and v7, both criteria met, installed field equal to the
// cached sigma_b and shell targets, first-sweep-passes equals plain, history restarts, the
// sweepAggregate drift stub, and relaxMaxSweeps 5 leaving the state incomplete.

describe("decision 0065 item 4 — case 6: the discovery restore argument and the export refusals", () => {
  // The discovery-resume.test.ts pattern: loose one-sweep controls isolate the codec and restore.
  const discovery = {
    surfacePolicy: V6,
    dims: { nx: 12, ny: 12, nz: 9 },
    tempC: -5,
    sigmaInfinity: 0.01,
    dxUm: 0.35,
    pressurePa: 101_325,
    paramSet: "M1",
    relaxTol: 1e9,
    divTol: 1e9,
    relaxMaxSweeps: 1,
    rngSeed: 1,
    noiseEpsilon: 0,
    domain: "hexPrism",
    farField: "monopole-matched",
    seedRadius: 2,
    seedThickness: 1,
    experimentalBasalWidthCells: 3,
    experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds: 20 },
  } as const;

  function widthRun(): LKSolver {
    const solver = new LKSolver({ ...discovery, cflFill: 0.2 });
    for (let cycle = 0; cycle < 4; cycle++) solver.step();
    expect(solver.fillLedger).toBeGreaterThan(0);
    return solver;
  }

  function encoded(solver: LKSolver): Uint8Array {
    return encodeDiscoveryResumeCheckpoint(solver.exportDiscoveryResumeState());
  }

  function expectSameState(actual: LKSolver, expected: LKSolver): void {
    for (const field of ["a", "f", "sigma"] as const) {
      expect(firstDifference(actual[field], expected[field]), field).toBe(-1);
    }
    expect(actual.tick).toBe(expected.tick);
    expect(actual.simTimeSeconds).toBe(expected.simTimeSeconds);
    expect(actual.ledger()).toEqual(expected.ledger());
    expect(actual.boundaryCells()).toEqual(expected.boundaryCells());
    expect(actual.lastRelaxation).toEqual(expected.lastRelaxation);
    expect(actual.experimentalBasalWidthHistory).toEqual(expected.experimentalBasalWidthHistory);
  }

  it("restores with { relaxationMode: \"accelerated\" } and both exports then refuse it by name", () => {
    const direct = widthRun();
    const restored = LKSolver.restoreDiscovery(decodeDiscoveryResumeCheckpoint(encoded(direct)), {
      relaxationMode: "accelerated",
    });
    expect(restored.steppingMode).toBe("fill-cfl");
    expect(restored.relaxationMode).toBe("accelerated");
    expect(restored.boundaryZeroCrossing).toBe("throw");
    expect(restored.modeRecord()).toEqual(freshRecord("fill-cfl", "accelerated", "throw", 0.2));
    expectSameState(restored, direct);
    expect(() => restored.exportDiscoveryResumeState()).toThrow(
      "discovery resume export refuses relaxationMode accelerated: no checkpoint format records a mode (decision 0065 item 4)",
    );
    expect(() => restored.resumeStateV3()).toThrow(
      "LK resume export refuses relaxationMode accelerated: no checkpoint format records a mode (decision 0065 item 4)",
    );
    // The control: the default restore of the same bytes exports again, byte for byte.
    const ordinary = LKSolver.restoreDiscovery(decodeDiscoveryResumeCheckpoint(encoded(direct)));
    expect(ordinary.modeRecord()).toEqual(freshRecord("fill-cfl", "plain", "throw", 0.2));
    expect(encoded(ordinary)).toEqual(encoded(direct));
  });

  it("restores with { boundaryZeroCrossing: \"complete\" }, which continues as the direct run where the solve succeeds", () => {
    const direct = widthRun();
    const restored = LKSolver.restoreDiscovery(decodeDiscoveryResumeCheckpoint(encoded(direct)), {
      boundaryZeroCrossing: "complete",
    });
    expect(restored.steppingMode).toBe("fill-cfl");
    expect(restored.relaxationMode).toBe("plain");
    expect(restored.boundaryZeroCrossing).toBe("complete");
    expect(restored.modeRecord()).toEqual(freshRecord("fill-cfl", "plain", "complete", 0.2));
    expectSameState(restored, direct);
    for (let cycle = 0; cycle < 3; cycle++) {
      expect(restored.step()).toEqual(direct.step());
      expectSameState(restored, direct);
    }
    expect(restored.modeRecord().zeroCrossingCompletions).toBe(0);
    expect(() => restored.exportDiscoveryResumeState()).toThrow(
      "discovery resume export refuses boundaryZeroCrossing complete: no checkpoint format records a mode (decision 0065 item 4)",
    );
    expect(() => restored.resumeStateV3()).toThrow(
      "LK resume export refuses boundaryZeroCrossing complete: no checkpoint format records a mode (decision 0065 item 4)",
    );
  });

  it("refuses event stepping, any other key and any other value by name, consuming nothing", () => {
    const bytesOfRun = encoded(widthRun());
    const decoded = decodeDiscoveryResumeCheckpoint(bytesOfRun);
    const admits = 'it admits exactly { relaxationMode: "accelerated" } or { boundaryZeroCrossing: "complete" } (decision 0065 item 4)';
    const refused: ReadonlyArray<readonly [unknown, string]> = [
      [{ steppingMode: "event" }, `LK restoreDiscovery modes refuses steppingMode event; ${admits}`],
      [{ steppingMode: "fill-cfl" }, `LK restoreDiscovery modes refuses steppingMode fill-cfl; ${admits}`],
      [{ relaxationMode: "plain" }, `LK restoreDiscovery modes refuses relaxationMode plain; ${admits}`],
      [{ relaxationMode: "anderson" }, `LK restoreDiscovery modes refuses relaxationMode anderson; ${admits}`],
      [{ boundaryZeroCrossing: "throw" }, `LK restoreDiscovery modes refuses boundaryZeroCrossing throw; ${admits}`],
      [{ boundaryZeroCrossing: "clamp" }, `LK restoreDiscovery modes refuses boundaryZeroCrossing clamp; ${admits}`],
      [{ cflFill: 0.1 }, `LK restoreDiscovery modes refuses cflFill 0.1; ${admits}`],
      [{}, `LK restoreDiscovery modes must hold one key, got []; ${admits}`],
      [
        { relaxationMode: "accelerated", boundaryZeroCrossing: "complete" },
        `LK restoreDiscovery modes must hold one key, got [relaxationMode, boundaryZeroCrossing]; ${admits}`,
      ],
      [null, "LK restoreDiscovery modes must be an object holding exactly"],
      ["accelerated", "LK restoreDiscovery modes must be an object holding exactly"],
      [["relaxationMode"], "LK restoreDiscovery modes must be an object holding exactly"],
    ];
    for (const [modes, message] of refused) {
      expect(() => LKSolver.restoreDiscovery(decoded, modes as LKDiscoveryRestoreModes), JSON.stringify(modes))
        .toThrow(message);
    }
    // Every refusal above left the decoded state unconsumed: the admitted argument still restores it.
    const restored = LKSolver.restoreDiscovery(decoded, { relaxationMode: "accelerated" });
    expect(restored.relaxationMode).toBe("accelerated");
    expect(() => LKSolver.restoreDiscovery(decoded, { relaxationMode: "accelerated" })).toThrow(/already consumed/);
  });

  it("applies the option refusals to the restored state", () => {
    const facetRun = new LKSolver({
      ...discovery,
      experimentalBasalWidthCells: undefined,
      experimentalBasalWidthHistory: undefined,
      experimentalFacetDips: "prism-only",
      cflFill: 0.2,
    });
    facetRun.step();
    const facetBytes = encoded(facetRun);
    expect(() =>
      LKSolver.restoreDiscovery(decodeDiscoveryResumeCheckpoint(facetBytes), { relaxationMode: "accelerated" }),
    ).toThrow("relaxationMode accelerated cannot combine with experimentalFacetDips (decision 0065 item 1)");
    expect(() =>
      LKSolver.restoreDiscovery(decodeDiscoveryResumeCheckpoint(facetBytes), { boundaryZeroCrossing: "complete" }),
    ).toThrow("boundaryZeroCrossing complete cannot combine with experimentalFacetDips (decision 0065 item 1)");
    // The control: the ordinary restore of the same facet-dip state is admitted.
    const ordinary = LKSolver.restoreDiscovery(decodeDiscoveryResumeCheckpoint(facetBytes));
    expect(ordinary.experimentalFacetDips).toBe("prism-only");
    expect(encoded(ordinary)).toEqual(facetBytes);
  });

  it("both exports refuse each non-default value by name, before their other checks", () => {
    const { experimentalBasalWidthCells: _cells, experimentalBasalWidthHistory: _history, ...plain } = discovery;
    const cases = [
      ["steppingMode event", { steppingMode: "event" }],
      ["relaxationMode accelerated", { relaxationMode: "accelerated", cflFill: 0.2 }],
      ["boundaryZeroCrossing complete", { boundaryZeroCrossing: "complete", cflFill: 0.2 }],
    ] as const;
    for (const [name, selection] of cases) {
      const tail = `refuses ${name}: no checkpoint format records a mode (decision 0065 item 4)`;
      // An otherwise exportable solver: v6, monopole-matched, hexPrism, M1, no experiment.
      const solver = new LKSolver({ ...plain, ...selection });
      expect(() => solver.exportDiscoveryResumeState(), name).toThrow(`discovery resume export ${tail}`);
      expect(() => solver.resumeStateV3(), name).toThrow(`LK resume export ${tail}`);
      // Before the other checks: the width options alone make resumeStateV3 refuse as experimental.
      const widthSolver = new LKSolver({ ...discovery, ...selection });
      expect(() => widthSolver.resumeStateV3(), name).toThrow(`LK resume export ${tail}`);
      // The control: the same solvers in the default modes export.
      const ordinary = new LKSolver({ ...plain, cflFill: 0.2 });
      expect(ordinary.exportDiscoveryResumeState().surfacePolicy).toBe(V6);
      expect(ordinary.resumeStateV3().surfacePolicy).toBe(V6);
      expect(() => new LKSolver({ ...discovery, cflFill: 0.2 }).resumeStateV3()).toThrow(
        "experimental LK modes are not represented by ordinary LK checkpoints",
      );
    }
    // Mid-cycle, the mode refusal still comes first, ahead of the cycle-boundary check.
    const midCycle = new LKSolver({ ...plain, boundaryZeroCrossing: "complete", cflFill: 0.2 });
    midCycle.relaxField();
    expect(midCycle.cyclePhase()).toBe("ready");
    expect(() => midCycle.exportDiscoveryResumeState()).toThrow(
      "discovery resume export refuses boundaryZeroCrossing complete",
    );
  });
});

describe("decision 0065 item 1 — case 7: the event mode refuses a timeline event before any mutation", () => {
  interface Internals {
    readonly mutationEpoch: number;
    readonly acceptedEnvironmentEventCount: number;
  }

  it("throws by name and leaves the epoch, the cycle phase and the fields unchanged", () => {
    const solver = new LKSolver({ ...production, steppingMode: "event" });
    const internals = solver as unknown as Internals;
    for (const stage of [
      "at the cycle boundary",
      "after an accepted relaxation",
      "after an event update",
    ] as const) {
      if (stage === "after an accepted relaxation") expect(solver.relaxField().converged).toBe(true);
      if (stage === "after an event update") expect(solver.advanceSurface().skippedUnconverged).toBe(false);
      const epoch = internals.mutationEpoch;
      const phase = solver.cyclePhase();
      const field = solver.sigma.slice();
      const fill = solver.f.slice();
      const attached = solver.a.slice();
      for (const environment of [
        { tempC: -10, sigmaInfinity: 0.02 },
        solver.timelineEnvironment(), // even an event that changes nothing
      ]) {
        expect(() => solver.applyTimelineEnvironment(environment), stage).toThrow(
          "steppingMode event supports constant environment only: timeline events are refused under it (decision 0065 item 1)",
        );
      }
      expect(internals.mutationEpoch, stage).toBe(epoch);
      expect(internals.acceptedEnvironmentEventCount, stage).toBe(0);
      expect(solver.cyclePhase(), stage).toBe(phase);
      expect(solver.tempC).toBe(-15);
      expect(solver.sigmaInfinity).toBe(0.01);
      expect(firstDifference(solver.sigma, field), stage).toBe(-1);
      expect(firstDifference(solver.f, fill), stage).toBe(-1);
      expect(firstDifference(solver.a, attached), stage).toBe(-1);
    }
    expect(solver.cyclePhase()).toBe("boundary");
    expect(solver.tick).toBe(1);
    // The run goes on as if nothing had been asked (the lk-balance-policy.test.ts pattern).
    expect(solver.step().relaxation.converged).toBe(true);
    expect(solver.tick).toBe(2);

    // Timeline events under v7 stay refused exactly as decision 0064 left them, event mode or not.
    const balance = new LKSolver({ ...production, surfacePolicy: BALANCE, steppingMode: "event" });
    expect(() => balance.applyTimelineEnvironment({ tempC: -10, sigmaInfinity: 0.02 })).toThrow(
      /balance-hv-facet-v7 supports constant environment only: timeline events under it need their own decision \(ADR 0064\)/,
    );

    // The control: the same event is accepted under the default stepping, with either other option.
    for (const selection of [{}, { boundaryZeroCrossing: "complete" }] as const) {
      const ordinary = new LKSolver({ ...production, ...selection });
      expect(ordinary.step().relaxation.converged).toBe(true);
      expect(ordinary.applyTimelineEnvironment({ tempC: -10, sigmaInfinity: 0.02 }).operator).toBe("LibbrechtKinetics");
    }
  }, 900_000);
});

// Decision 0065 items 1, 2, 4 and 8 as the WP3 protocol registers them (docs/plans/
// phase10-two-month-program-nov30.md, "WP3 protocol", items 1, 2 and 5): the three options, every
// refusal by name with its admitted control, the read-only mode record, the restore argument, the
// export refusals, the timeline refusal of the event mode, the check that relaxation does not read
// the fill array, and the accelerated relaxation (case 5). Numerics verification only: no
// validation, habit or gate claim. A case may be split, never dropped.

import { describe, expect, it } from "vitest";
import {
  coordsOf,
  decodeDiscoveryResumeCheckpoint,
  domainCenter,
  encodeDiscoveryResumeCheckpoint,
  randomUnit,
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

  it("accelerated relaxation, under either stepping", () => {
    for (const surfacePolicy of [V6, BALANCE] as const) {
      for (const steppingMode of ["fill-cfl", "event"] as const) {
        const label = `${surfacePolicy} accelerated ${steppingMode}`;
        const solver = new LKSolver({ ...production, surfacePolicy, steppingMode, relaxationMode: "accelerated" });
        const kind = cycle(solver, label);
        // From the seed on the monopole shell the event mode's first update is a far-field one.
        expect(kind, label).toBe(steppingMode === "event" ? "far-field" : "fill-cfl");
        // Non-vacuous: the relaxation behind these reports did extrapolate.
        expect(solver.modeRecord().lastRelaxationExtrapolations, label).toBeGreaterThan(0);
      }
    }
  });
});

describe("decision 0065 — case 4: relaxation does not read the fill array", () => {
  // If this case fails, WP3 stops and the plan records it (decision 0065 item 9; protocol step 2).
  for (const [relaxationMode, surfacePolicy] of [
    ["plain", V6],
    ["plain", BALANCE],
    ["accelerated", V6],
    ["accelerated", BALANCE],
  ] as const) {
    it(`${surfacePolicy}, ${relaxationMode} relaxation: fill values change no field, report or cached pair`, () => {
      const options = { ...production, surfacePolicy, relaxationMode };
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
      // The accelerated relaxation extrapolated, the same number of times in both, and restarted alike.
      const extrapolations = reference.modeRecord().lastRelaxationExtrapolations;
      if (relaxationMode === "accelerated") expect(extrapolations).toBeGreaterThan(0);
      else expect(extrapolations).toBe(0);
      expect(perturbed.modeRecord().lastRelaxationExtrapolations).toBe(extrapolations);
      expect(perturbed.modeRecord().lastRelaxationRestarts).toBe(reference.modeRecord().lastRelaxationRestarts);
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

type SweepTuple = [number, number, number, number, number | null, number | null];

interface SweepInternals {
  sweepAggregate(source: Float64Array, destination: Float64Array): SweepTuple;
}

/** The accelerator's base at the free cells, reached through a cast as existing tests reach private state. */
interface AccelerationInternals {
  readonly acceleration: { readonly previousOutput: Float64Array; readonly freeCount: number } | null;
}

/**
 * Replace the instance's sweep with one that records each call's input and output and changes
 * nothing, as lk-solver.test.ts:677-692 reaches it; `adjust` may rewrite the returned tuple.
 */
function recordSweeps(
  solver: LKSolver,
  adjust: (call: number, result: SweepTuple) => SweepTuple = (_call, result) => result,
): { readonly inputs: Float64Array[]; readonly outputs: Float64Array[] } {
  const internals = solver as unknown as SweepInternals;
  const original = internals.sweepAggregate.bind(solver);
  const inputs: Float64Array[] = [];
  const outputs: Float64Array[] = [];
  internals.sweepAggregate = (source, destination) => {
    inputs.push(source.slice());
    const result = original(source, destination);
    outputs.push(destination.slice());
    return adjust(outputs.length, result);
  };
  return { inputs, outputs };
}

/** Item 2's free cells, found here: unattached, not wall, and off the clamped shell. */
function independentFreeCells(solver: LKSolver): number[] {
  const shell = new Set(solver.farField === "reflecting" ? [] : Array.from(solver.dirichletCells));
  const free: number[] = [];
  for (let cell = 0; cell < solver.a.length; cell++) {
    if (solver.a[cell] === 0 && solver.wall[cell] === 0 && !shell.has(cell)) free.push(cell);
  }
  return free;
}

/** The volume rate the monopole shell of the last relaxation used, read as existing tests read it. */
function shellRate(solver: LKSolver): number {
  return (solver as unknown as { readonly volumeRateM3PerS: number }).volumeRateM3PerS;
}

/** The shell clamp's target, by the clamp's own expression with the integer-form distance. */
function shellTarget(solver: LKSolver, cell: number, rate: number): number {
  if (solver.farField !== "monopole-matched") return solver.sigmaInfinity;
  const [i, j, k] = coordsOf(solver.dims, cell);
  const di = i - solver.center[0];
  const dj = j - solver.center[1];
  const dk = k - solver.center[2];
  const radius = Math.sqrt(di * di + di * dj + dj * dj + dk * dk) * solver.dxM;
  const scale = rate / (4 * Math.PI * solver.x0M * solver.vKinMS);
  return solver.sigmaInfinity - scale / radius;
}

/**
 * Item 2's next input after sweep k + 1 (k counted from 0), recomputed outside the solver: the
 * output g_k less the combination of the last min(depth, k) output differences whose coefficients
 * minimize the 2-norm of the residual r_k less the same combination of residual differences. Solved
 * here by modified Gram-Schmidt QR, not by the solver's normal equations and Cholesky.
 */
function andersonNextInput(
  outputs: readonly Float64Array[],
  residuals: readonly Float64Array[],
  k: number,
  depth: number,
): Float64Array {
  const count = Math.min(depth, k);
  const length = residuals[k].length;
  const basis: Float64Array[] = [];
  const outputDifferences: Float64Array[] = [];
  for (let j = k - count; j < k; j++) {
    basis.push(residuals[j + 1].map((value, q) => value - residuals[j][q]));
    outputDifferences.push(outputs[j + 1].map((value, q) => value - outputs[j][q]));
  }
  const upper = Array.from({ length: count }, () => new Float64Array(count));
  for (let column = 0; column < count; column++) {
    const vector = basis[column];
    for (let previous = 0; previous < column; previous++) {
      const direction = basis[previous];
      let dot = 0;
      for (let q = 0; q < length; q++) dot += direction[q] * vector[q];
      upper[previous][column] = dot;
      for (let q = 0; q < length; q++) vector[q] -= dot * direction[q];
    }
    let norm = 0;
    for (let q = 0; q < length; q++) norm += vector[q] * vector[q];
    norm = Math.sqrt(norm);
    upper[column][column] = norm;
    for (let q = 0; q < length; q++) vector[q] /= norm;
  }
  const coefficients = new Float64Array(count);
  for (let row = count - 1; row >= 0; row--) {
    let sum = 0;
    for (let q = 0; q < length; q++) sum += basis[row][q] * residuals[k][q];
    for (let later = row + 1; later < count; later++) sum -= upper[row][later] * coefficients[later];
    coefficients[row] = sum / upper[row][row];
  }
  const next = outputs[k].slice();
  for (let column = 0; column < count; column++) {
    const differences = outputDifferences[column];
    for (let q = 0; q < length; q++) next[q] -= coefficients[column] * differences[q];
  }
  return next;
}

function largestDeviation(left: Float64Array, right: Float64Array): number {
  let largest = 0;
  for (let q = 0; q < left.length; q++) largest = Math.max(largest, Math.abs(left[q] - right[q]));
  return largest;
}

interface AndersonReplay {
  /** Per step after sweeps 1 to S - 1: the next input at the free cells, or null where it is the output. */
  readonly nextInputs: (Float64Array | null)[];
  readonly extrapolations: number;
  readonly restarts: number;
  /** Differences the pivot rule dropped, over the whole relaxation. */
  readonly pivotDrops: number;
}

/**
 * Item 2's rule replayed from the recorded sweeps of one relaxation, written from the protocol's
 * text: up to ten differences, oldest first; the normal equations' entries are each a sum over the
 * free cells in index order (recomputed here every step, which gives the bits the incremental form
 * keeps); Cholesky, dropping the oldest difference while a pivot is not above 1e-8 of its diagonal
 * entry; mixing weight one; and both restarts. The residual of each sweep is recomputed from its
 * recorded input and output as the solver's `maxAbs / sigmaInfinity`.
 */
function replayAnderson(
  solver: LKSolver,
  free: readonly number[],
  recorded: { readonly inputs: readonly Float64Array[]; readonly outputs: readonly Float64Array[] },
): AndersonReplay {
  const gather = (field: Float64Array): Float64Array => Float64Array.from(free, (cell) => field[cell] as number);
  const dot = (left: Float64Array, right: Float64Array): number => {
    let sum = 0;
    for (let q = 0; q < left.length; q++) sum += left[q] * right[q];
    return sum;
  };
  const residualDifferences: Float64Array[] = [];
  const outputDifferences: Float64Array[] = [];
  const nextInputs: (Float64Array | null)[] = [];
  let previousResidual: Float64Array | null = null;
  let previousOutput: Float64Array | null = null;
  let smallest = Infinity;
  let extrapolations = 0;
  let restarts = 0;
  let pivotDrops = 0;
  for (let k = 0; k + 1 < recorded.outputs.length; k++) {
    const inputField = recorded.inputs[k] as Float64Array;
    const outputField = recorded.outputs[k] as Float64Array;
    let largestChange = 0;
    for (let cell = 0; cell < outputField.length; cell++) {
      if (solver.a[cell] === 0 && solver.wall[cell] === 0) {
        largestChange = Math.max(largestChange, Math.abs(outputField[cell] - inputField[cell]));
      }
    }
    const residual = largestChange / solver.sigmaInfinity;
    const output = gather(outputField);
    const input = gather(inputField);
    const current = output.map((value, q) => value - input[q]);
    const restart = residual > 100 * smallest;
    smallest = Math.min(smallest, residual);
    if (previousResidual === null || previousOutput === null || restart) {
      residualDifferences.length = 0;
      outputDifferences.length = 0;
      previousResidual = current;
      previousOutput = output;
      if (restart) restarts++;
      nextInputs.push(null);
      continue;
    }
    if (residualDifferences.length === 10) {
      residualDifferences.shift();
      outputDifferences.shift();
    }
    const lastResidual = previousResidual;
    const lastOutput = previousOutput;
    residualDifferences.push(current.map((value, q) => value - lastResidual[q]));
    outputDifferences.push(output.map((value, q) => value - lastOutput[q]));
    previousResidual = current;
    previousOutput = output;
    let factor: number[][] = [];
    while (residualDifferences.length > 0) {
      const size = residualDifferences.length;
      factor = Array.from({ length: size }, () => new Array<number>(size).fill(0));
      let passed = true;
      for (let row = 0; row < size && passed; row++) {
        for (let column = 0; column <= row; column++) {
          const entry = dot(residualDifferences[row] as Float64Array, residualDifferences[column] as Float64Array);
          let sum = entry;
          for (let j = 0; j < column; j++) sum -= (factor[row] as number[])[j] * (factor[column] as number[])[j];
          if (row === column) {
            if (!(sum > 1e-8 * entry)) {
              passed = false;
              break;
            }
            (factor[row] as number[])[row] = Math.sqrt(sum);
          } else {
            (factor[row] as number[])[column] = sum / (factor[column] as number[])[column];
          }
        }
      }
      if (passed) break;
      residualDifferences.shift();
      outputDifferences.shift();
      pivotDrops++;
    }
    const size = residualDifferences.length;
    if (size === 0) {
      nextInputs.push(null);
      continue;
    }
    const forward: number[] = [];
    for (let row = 0; row < size; row++) {
      let sum = dot(residualDifferences[row] as Float64Array, current);
      for (let j = 0; j < row; j++) sum -= (factor[row] as number[])[j] * (forward[j] as number);
      forward[row] = sum / (factor[row] as number[])[row];
    }
    const coefficients: number[] = new Array<number>(size).fill(0);
    for (let row = size - 1; row >= 0; row--) {
      let sum = forward[row] as number;
      for (let j = row + 1; j < size; j++) sum -= (factor[j] as number[])[row] * (coefficients[j] as number);
      coefficients[row] = sum / (factor[row] as number[])[row];
    }
    const next = output.slice();
    for (let position = 0; position < size; position++) {
      const differences = outputDifferences[position] as Float64Array;
      for (let q = 0; q < next.length; q++) next[q] -= (coefficients[position] as number) * differences[q];
    }
    if (next.every((value) => Number.isFinite(value))) {
      extrapolations++;
      nextInputs.push(next);
    } else {
      residualDifferences.length = 0;
      outputDifferences.length = 0;
      restarts++;
      nextInputs.push(null);
    }
  }
  return { nextInputs, extrapolations, restarts, pivotDrops };
}

describe("decision 0065 item 2 — case 5: accelerated relaxation", () => {
  // The production fixture on both maintained shells. Expected values come from public state, the
  // recorded sweeps, the clamp's own expression or a least-squares solve written here.
  for (const surfacePolicy of [V6, BALANCE] as const) {
    for (const farField of ["dirichlet", "monopole-matched"] as const) {
      it(`${surfacePolicy}, ${farField}: both criteria, and the installed field is the final sweep's output`, () => {
        const solver = new LKSolver({ ...production, surfacePolicy, farField, relaxationMode: "accelerated" });
        // On the monopole shell, one cycle first, so that the shell holds the targets of a nonzero
        // rate. On the fixed-sigma shell the next relaxation would pass on its first sweep, so the
        // first relaxation is the one checked.
        if (farField === "monopole-matched") expect(solver.step().relaxation.converged).toBe(true);
        const recorded = recordSweeps(solver);
        const report = solver.relaxField();
        expect(report.converged).toBe(true);
        expect(report.residual).toBeLessThan(solver.relaxTol);
        expect(report.divergenceResidual as number).toBeLessThan(solver.divTol);
        expect(report.sweeps).toBe(recorded.outputs.length);
        expect(solver.modeRecord().lastRelaxationExtrapolations).toBeGreaterThan(0);
        // Nothing follows the passing sweep: the field is its output, bit for bit, whose input was
        // an extrapolated one.
        const last = recorded.outputs.length - 1;
        expect(firstDifference(solver.sigma, recorded.outputs[last] as Float64Array)).toBe(-1);
        expect(
          firstDifference(recorded.inputs[last] as Float64Array, recorded.outputs[last - 1] as Float64Array),
        ).not.toBe(-1);
        // The field at every boundary pixel is the cached sigma_b, the pair the update reads.
        for (const cell of solver.boundaryCells()) {
          const cached =
            surfacePolicy === BALANCE
              ? solver.balanceBoundaryState(cell).sigmaBoundary
              : solver.boundaryState(cell).sigmaBoundary;
          expect(solver.sigma[cell], `boundary cell ${cell}`).toBe(cached);
        }
        // At every unattached shell cell, the target from the rate this relaxation used.
        const rate = shellRate(solver);
        if (farField === "monopole-matched") expect(rate).toBeGreaterThan(0);
        let shellCells = 0;
        for (const cell of solver.dirichletCells) {
          if (solver.a[cell] === 1) continue;
          shellCells++;
          expect(solver.sigma[cell], `shell cell ${cell}`).toBe(shellTarget(solver, cell, rate));
        }
        expect(shellCells).toBeGreaterThan(0);
        // Zero at attached and wall cells.
        let held = 0;
        for (let cell = 0; cell < solver.sigma.length; cell++) {
          if (solver.a[cell] === 0 && solver.wall[cell] === 0) continue;
          held++;
          expect(solver.sigma[cell], `cell ${cell}`).toBe(0);
        }
        expect(held).toBeGreaterThan(solver.attachedCount);
      });
    }
  }

  for (const [surfacePolicy, farField] of [
    [V6, "monopole-matched"],
    [BALANCE, "dirichlet"],
  ] as const) {
    it(`${surfacePolicy}, ${farField}: each step is depth-10 Anderson extrapolation on the free cells`, () => {
      // Each solver's first relaxation, where the least-squares problems are well conditioned and the
      // two solves agree to rounding; the replay below covers a moved shell target and the pivot rule.
      const solver = new LKSolver({ ...production, surfacePolicy, farField, relaxationMode: "accelerated" });
      const recorded = recordSweeps(solver);
      const report = solver.relaxField();
      expect(report.converged).toBe(true);
      const sweeps = recorded.outputs.length;
      expect(sweeps).toBe(report.sweeps);
      expect(sweeps).toBeGreaterThan(12); // the history fills and then drops its oldest
      // On this fixture every step after the second sweep extrapolated: none follows the first
      // sweep, which has no difference to form, or the last, which passed.
      expect(solver.modeRecord().lastRelaxationExtrapolations).toBe(sweeps - 2);
      expect(solver.modeRecord().lastRelaxationRestarts).toBe(0);
      // Every cell but the free ones enters each sweep as the sweep before wrote it.
      const free = independentFreeCells(solver);
      const freeSet = new Set(free);
      let moved = 0;
      for (let k = 0; k + 1 < sweeps; k++) {
        const next = recorded.inputs[k + 1] as Float64Array;
        const output = recorded.outputs[k] as Float64Array;
        for (let cell = 0; cell < next.length; cell++) {
          if (!freeSet.has(cell) && !Object.is(next[cell], output[cell])) moved++;
        }
      }
      expect(moved).toBe(0);
      // The first step is plain: no difference exists after one sweep.
      expect(firstDifference(recorded.inputs[1] as Float64Array, recorded.outputs[0] as Float64Array)).toBe(-1);
      // From the second, the free cells hold the extrapolation, recomputed here at depth 10; the
      // same recomputation at depths 9 and 11 is far off, so the check can see the depth.
      const gather = (field: Float64Array): Float64Array => Float64Array.from(free, (cell) => field[cell] as number);
      const outputs = recorded.outputs.map(gather);
      const inputs = recorded.inputs.map(gather);
      const residuals = outputs.map((output, k) => output.map((value, q) => value - (inputs[k] as Float64Array)[q]));
      const deviations = new Map<number, number>([[9, 0], [10, 0], [11, 0]]);
      for (let k = 1; k + 1 < sweeps; k++) {
        for (const depth of deviations.keys()) {
          const deviation = largestDeviation(andersonNextInput(outputs, residuals, k, depth), inputs[k + 1] as Float64Array);
          deviations.set(depth, Math.max(deviations.get(depth) as number, deviation));
        }
      }
      expect(deviations.get(10) as number).toBeLessThanOrEqual(1e-12 * solver.sigmaInfinity);
      expect(deviations.get(9) as number).toBeGreaterThan(1e-9 * solver.sigmaInfinity);
      expect(deviations.get(11) as number).toBeGreaterThan(1e-9 * solver.sigmaInfinity);
    });
  }

  // After one cycle on the monopole shell the target moved between relaxations, so the shell cells'
  // first residual is not zero and only the free cells may enter the sums. With lk-solver.test.ts:
  // 633-675's fixed-point controls the last differences become dependent and the pivot rule acts.
  const fixedPoint = (surfacePolicy: typeof V6 | typeof BALANCE): LKSolverOptions => ({
    surfacePolicy,
    dims: { nx: 16, ny: 16, nz: 12 },
    tempC: -15,
    sigmaInfinity: 0.002,
    dxUm: 0.35,
    rngSeed: 1,
    relaxTol: 1e-15,
    divTol: 1e-12,
    relaxMaxSweeps: 2_000,
  });
  for (const [label, options, cycles, dropsExpected] of [
    ["v6 on the monopole shell after one cycle", { ...production, surfacePolicy: V6 }, 1, false],
    ["v6 relaxed to its float64 fixed point", fixedPoint(V6), 0, true],
    ["v7 relaxed to its float64 fixed point", fixedPoint(BALANCE), 0, true],
  ] as const) {
    it(`${label}: the rule replayed outside the solver gives every next input bit for bit`, () => {
      const solver = new LKSolver({ ...options, relaxationMode: "accelerated" });
      for (let cycle = 0; cycle < cycles; cycle++) expect(solver.step().relaxation.converged).toBe(true);
      const recorded = recordSweeps(solver);
      const report = solver.relaxField();
      expect(report.converged).toBe(true);
      const free = independentFreeCells(solver);
      const replay = replayAnderson(solver, free, recorded);
      expect(replay.nextInputs).toHaveLength(report.sweeps - 1);
      let mismatched = 0;
      replay.nextInputs.forEach((expected, k) => {
        const actual = Float64Array.from(free, (cell) => (recorded.inputs[k + 1] as Float64Array)[cell] as number);
        const reference =
          expected ?? Float64Array.from(free, (cell) => (recorded.outputs[k] as Float64Array)[cell] as number);
        if (firstDifference(actual, reference) !== -1) mismatched++;
      });
      expect(mismatched).toBe(0);
      expect(solver.modeRecord().lastRelaxationExtrapolations).toBe(replay.extrapolations);
      expect(solver.modeRecord().lastRelaxationRestarts).toBe(replay.restarts);
      expect(replay.extrapolations).toBeGreaterThan(0);
      // Non-vacuous where it is meant to be: near the fixed point the pivot rule dropped differences.
      if (dropsExpected) expect(replay.pivotDrops).toBeGreaterThan(0);
    });
  }

  for (const surfacePolicy of [V6, BALANCE] as const) {
    it(`${surfacePolicy}: a relaxation whose first sweep passes equals plain relaxation bit for bit`, () => {
      // The fixed-sigma shell: between attachments nothing the relaxation reads has changed.
      const accelerated = new LKSolver({
        ...production,
        surfacePolicy,
        farField: "dirichlet",
        relaxationMode: "accelerated",
      });
      expect(accelerated.relaxField().converged).toBe(true);
      expect(accelerated.modeRecord().lastRelaxationExtrapolations).toBeGreaterThan(0);
      expect(accelerated.advanceSurface().attachedNow).toBe(0);
      // A plain solver handed the same field and fills.
      const plain = new LKSolver({ ...production, surfacePolicy, farField: "dirichlet" });
      plain.sigma.set(accelerated.sigma);
      plain.f.set(accelerated.f);
      const report = accelerated.relaxField();
      expect(report.converged).toBe(true);
      expect(report.sweeps).toBe(1);
      expect(accelerated.modeRecord().lastRelaxationExtrapolations).toBe(0);
      expect(accelerated.modeRecord().lastRelaxationRestarts).toBe(0);
      expect(plain.relaxField()).toEqual(report);
      expect(firstDifference(accelerated.sigma, plain.sigma)).toBe(-1);
      for (const cell of accelerated.boundaryCells()) {
        if (surfacePolicy === BALANCE) {
          expect(accelerated.balanceBoundaryState(cell)).toEqual(plain.balanceBoundaryState(cell));
        } else {
          expect(accelerated.boundaryState(cell)).toEqual(plain.boundaryState(cell));
        }
      }
      // And so is the update that reads the cached pairs.
      expect(accelerated.advanceSurface()).toEqual(plain.advanceSurface());
      expect(firstDifference(accelerated.f, plain.f)).toBe(-1);
    });
  }

  for (const surfacePolicy of [V6, BALANCE] as const) {
    it(`${surfacePolicy}: one state relaxed fresh and after an unrelated relaxation gives the same field (the history restarts)`, () => {
      const options = { ...production, surfacePolicy, farField: "dirichlet", relaxationMode: "accelerated" } as const;
      const fresh = new LKSolver(options);
      const start = fresh.sigma.slice();
      // An unrelated relaxation first, from a field this run never holds, which fills the history.
      const earlier = new LKSolver(options);
      for (let cell = 0; cell < earlier.sigma.length; cell++) {
        if (earlier.a[cell] === 1 || earlier.wall[cell] === 1) continue;
        earlier.sigma[cell] = earlier.sigmaInfinity * (0.2 + 1.6 * randomUnit(20261201, cell, 0, 65));
      }
      expect(earlier.relaxField().converged).toBe(true);
      expect(earlier.modeRecord().lastRelaxationExtrapolations).toBeGreaterThan(10);
      // Its update attaches nothing, so the topology is the fresh solver's; relaxation reads no fill.
      expect(earlier.advanceSurface().attachedNow).toBe(0);
      earlier.sigma.set(start);
      const report = fresh.relaxField();
      expect(report.converged).toBe(true);
      expect(earlier.relaxField()).toEqual(report);
      expect(firstDifference(earlier.sigma, fresh.sigma)).toBe(-1);
      for (const cell of fresh.boundaryCells()) {
        if (surfacePolicy === BALANCE) {
          expect(earlier.balanceBoundaryState(cell)).toEqual(fresh.balanceBoundaryState(cell));
        } else {
          expect(earlier.boundaryState(cell)).toEqual(fresh.boundaryState(cell));
        }
      }
      expect(earlier.modeRecord().lastRelaxationExtrapolations).toBe(fresh.modeRecord().lastRelaxationExtrapolations);
      expect(earlier.modeRecord().lastRelaxationRestarts).toBe(fresh.modeRecord().lastRelaxationRestarts);
    });
  }

  for (const surfacePolicy of [V6, BALANCE] as const) {
    it(`${surfacePolicy}: a sweep stub breaking the drift bound on its third call throws the existing drift message`, () => {
      const solver = new LKSolver({ ...production, surfacePolicy, relaxationMode: "accelerated" });
      let message = "";
      const recorded = recordSweeps(solver, (call, result) => {
        if (call < 3) return result;
        const limit = result[5] as number;
        message = `${surfacePolicy} smoother drift ${String(2 * limit)} exceeds float64 roundoff bound ${String(limit)}`;
        return [result[0], result[1], result[2], result[3], 2 * limit, limit];
      });
      let thrown: unknown = null;
      try {
        solver.relaxField();
      } catch (error) {
        thrown = error;
      }
      expect(recorded.outputs).toHaveLength(3);
      expect(message).not.toBe("");
      expect(thrown).toBeInstanceOf(Error);
      expect((thrown as Error).message).toBe(message);
      // The third sweep's input was extrapolated, and the sweep was checked all the same.
      expect(solver.modeRecord().lastRelaxationExtrapolations).toBe(1);
      expect(
        firstDifference(recorded.inputs[2] as Float64Array, recorded.outputs[1] as Float64Array),
      ).not.toBe(-1);
      expect(solver.cyclePhase()).toBe("incomplete");
      expect(solver.lastRelaxation).toBeNull();
      expect(() => solver.advanceSurface()).toThrow(/converged relaxField/);
    });
  }

  for (const surfacePolicy of [V6, BALANCE] as const) {
    it(`${surfacePolicy}: with relaxMaxSweeps 5 the state is incomplete after five sweeps and advanceSurface throws`, () => {
      const solver = new LKSolver({ ...production, surfacePolicy, relaxationMode: "accelerated", relaxMaxSweeps: 5 });
      const recorded = recordSweeps(solver);
      const report = solver.relaxField();
      expect(report.converged).toBe(false);
      expect(report.sweeps).toBe(5);
      expect(recorded.outputs).toHaveLength(5);
      expect(solver.cyclePhase()).toBe("incomplete");
      expect(solver.lastRelaxation).toEqual(report);
      // Three extrapolated inputs, after the second, third and fourth sweeps, and nothing after the
      // fifth, whose output is the installed field.
      expect(solver.modeRecord().lastRelaxationExtrapolations).toBe(3);
      expect(firstDifference(recorded.inputs[4] as Float64Array, recorded.outputs[3] as Float64Array)).not.toBe(-1);
      expect(firstDifference(solver.sigma, recorded.outputs[4] as Float64Array)).toBe(-1);
      expect(() => solver.advanceSurface()).toThrow(/unconverged field/);
    });
  }

  it("a residual above 100 times the relaxation's smallest restarts the history; the next input is that sweep's output", () => {
    for (const surfacePolicy of [V6, BALANCE] as const) {
      const solver = new LKSolver({ ...production, surfacePolicy, relaxationMode: "accelerated" });
      // The sixth sweep reports a million times its residual; its field and every other value stand.
      const recorded = recordSweeps(solver, (call, result) =>
        call === 6 ? [result[0] * 1e6, result[1], result[2], result[3], result[4], result[5]] : result,
      );
      const report = solver.relaxField();
      expect(report.converged, surfacePolicy).toBe(true);
      const record = solver.modeRecord();
      expect(record.lastRelaxationRestarts, surfacePolicy).toBe(1);
      expect(record.lastRelaxationExtrapolations + record.lastRelaxationRestarts, surfacePolicy).toBe(report.sweeps - 2);
      const input = (sweep: number): Float64Array => recorded.inputs[sweep - 1] as Float64Array;
      const output = (sweep: number): Float64Array => recorded.outputs[sweep - 1] as Float64Array;
      // The sixth sweep's input was extrapolated; the seventh's is the sixth's output at every cell;
      // the eighth's is extrapolated again, from the one difference against that base.
      expect(firstDifference(input(6), output(5)), surfacePolicy).not.toBe(-1);
      expect(firstDifference(input(7), output(6)), surfacePolicy).toBe(-1);
      expect(firstDifference(input(8), output(7)), surfacePolicy).not.toBe(-1);
      // The control: the same relaxation, reported as computed, never restarts.
      const control = new LKSolver({ ...production, surfacePolicy, relaxationMode: "accelerated" });
      expect(control.relaxField().converged).toBe(true);
      expect(control.modeRecord().lastRelaxationRestarts, surfacePolicy).toBe(0);
    }
  });

  it("a non-finite extrapolated input restarts the history; the next input is that sweep's output", () => {
    // During the sixth sweep the accelerator's base output at one free cell is made non-finite
    // through a cast. The sixth step's newest output difference, and so its extrapolated input at
    // that cell, is then non-finite, as an overflow would leave it, while the field, the residual
    // and the least-squares problem stay the control's. NaN goes at the first free cell and an
    // infinite value at the last, so a check for NaN alone, or one that stops short of either end
    // of the free list, fails this case.
    for (const surfacePolicy of [V6, BALANCE] as const) {
      const control = new LKSolver({ ...production, surfacePolicy, relaxationMode: "accelerated" });
      const expected = recordSweeps(control);
      expect(control.relaxField().converged, surfacePolicy).toBe(true);
      expect(control.modeRecord().lastRelaxationRestarts, surfacePolicy).toBe(0);
      // In the control the step after the sixth sweep writes an extrapolated input.
      expect(
        firstDifference(expected.inputs[6] as Float64Array, expected.outputs[5] as Float64Array),
        surfacePolicy,
      ).not.toBe(-1);
      for (const [poison, position] of [
        [Number.NaN, "first"],
        [Number.POSITIVE_INFINITY, "last"],
      ] as const) {
        const label = `${surfacePolicy}, ${String(poison)} at the ${position} free cell`;
        const solver = new LKSolver({ ...production, surfacePolicy, relaxationMode: "accelerated" });
        let poisoned = false;
        const recorded = recordSweeps(solver, (call, result) => {
          const acceleration = (solver as unknown as AccelerationInternals).acceleration;
          if (call === 6 && acceleration !== null) {
            acceleration.previousOutput[position === "first" ? 0 : acceleration.freeCount - 1] = poison;
            poisoned = true;
          }
          return result;
        });
        const report = solver.relaxField();
        expect(poisoned, label).toBe(true);
        expect(report.converged, label).toBe(true);
        expect(report.residual, label).toBeLessThan(solver.relaxTol);
        expect(report.divergenceResidual as number, label).toBeLessThan(solver.divTol);
        const input = (sweep: number): Float64Array => recorded.inputs[sweep - 1] as Float64Array;
        const output = (sweep: number): Float64Array => recorded.outputs[sweep - 1] as Float64Array;
        // Through the sixth sweep the run is the control's: the cast changed nothing else.
        for (let sweep = 1; sweep <= 6; sweep++) {
          const at = `${label}, sweep ${sweep}`;
          expect(firstDifference(input(sweep), expected.inputs[sweep - 1] as Float64Array), at).toBe(-1);
          expect(firstDifference(output(sweep), expected.outputs[sweep - 1] as Float64Array), at).toBe(-1);
        }
        // Nothing reached the field: the seventh sweep's input is the sixth's output at every cell.
        expect(firstDifference(input(7), output(6)), label).toBe(-1);
        const record = solver.modeRecord();
        expect(record.lastRelaxationRestarts, label).toBe(1);
        expect(record.lastRelaxationExtrapolations + record.lastRelaxationRestarts, label).toBe(report.sweeps - 2);
        // The history was cleared and the sixth sweep is the base: the eighth sweep's input is the
        // extrapolation from the one difference between the sixth and seventh sweeps, recomputed here.
        const free = independentFreeCells(solver);
        const gather = (field: Float64Array): Float64Array => Float64Array.from(free, (cell) => field[cell] as number);
        const outputs = [gather(output(6)), gather(output(7))];
        const inputs = [gather(input(6)), gather(input(7))];
        const residuals = outputs.map((values, k) => values.map((value, q) => value - (inputs[k] as Float64Array)[q]));
        expect(firstDifference(input(8), output(7)), label).not.toBe(-1);
        expect(
          largestDeviation(andersonNextInput(outputs, residuals, 1, 10), gather(input(8))),
          label,
        ).toBeLessThanOrEqual(1e-12 * solver.sigmaInfinity);
      }
    }
  });
});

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

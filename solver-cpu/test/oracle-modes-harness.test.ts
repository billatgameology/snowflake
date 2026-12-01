// WP3 protocol item 5 (docs/plans/phase10-two-month-program-nov30.md), file
// oracle-modes-harness.test.ts: the harness verification/oracle-modes/ on constructed records, one
// passing and one failing record for each rule compare.ts computes; the refusals of a record
// missing a mode field, of a table mixing modes outside the named comparisons and of a mutation
// run inside a criterion; each mutation's acting check refusing a run that shows no effect;
// mutations.ts applying the registered replacements to a copy and refusing a search text found
// zero or two times; and one short real trajectory per mode at 16 cubed through trajectory.ts.
// The last section assembles the whole table from a constructed bundle of every registered run and
// pins the fixes of the item 10 step 2 author check (D1 to D4, N2 to N7) on constructed records.
// Rule 14A, as the protocol records it: compare.ts alone computes every verdict and mark from
// records, so an error there would flip a claim-bearing verdict silently; constructed records cost
// seconds. No case reads out/, and main.ts, the harness's only file with I/O, is not imported.
// Numerics verification and development evidence, no physical claim.

import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { domainCenter, idx, isD6hInvariantSet, type Dims } from "@vcc/core";
import { LKSolver, type LKUpdateKind, type RelaxationReport, type SurfaceReport } from "@vcc/solver-cpu";
import {
  ACCELERATED_MODES,
  binary64Hex,
  commandLine,
  COMPLETION_MODES,
  controlProblems,
  DEFAULT_MODES,
  EVENT_MODES,
  ex18ExpectedControls,
  ex18ExpectedThrow,
  ex18Row,
  EX18_ROWS,
  EX18_SIGMA_INFINITY_DECIMAL_PLACES,
  expectedModes,
  FW26_CUTOFF_HEX,
  FW26_ROWS,
  FW26_SIGMA_INFINITY_HEX,
  FW26_COMMON,
  fw26ExpectedControls,
  fw26Row,
  fw26RosterRow,
  fw26SolverOptions,
  POLICY_NAMES,
  REGISTERED_RUNS,
  rosterSet,
  runSpec,
  TEST_I_CASES,
  TEST_I_DEFAULT_ARMS,
  testIIRunId,
  testIOptions,
  testIRunId,
  type Ex18Row,
  type Ex18RowTag,
  type ExpectedControls,
  type Fw26Row,
  type Fw26RowTag,
  type ModeTuple,
  type PolicyTag,
  type PublicControls,
  type TestICaseTag,
  type TestIDefaultArm,
} from "../../verification/oracle-modes/cases.ts";
import {
  actingCheck,
  assembleOracleModesTable,
  assertConstructionPassed,
  compareKnownAnswerRerun,
  constructionCheck,
  convergenceProblems,
  defaultStopSeconds,
  evaluateTestICase,
  evaluateTestIIIRow,
  evaluateTestIIRow,
  evaluateTestIVRow,
  eventGroupTime,
  executionFailure,
  fieldAgreement,
  g3Ratios,
  g3Reading,
  groupsOf,
  markF31,
  markF33,
  markF37,
  markF38,
  markF7,
  monopoleClause,
  orderAgreement,
  orderRule,
  relaxationTotals,
  reproduction,
  validateRecord,
  type FieldLoader,
  type ForecastMark,
  type OracleModesTable,
  type TableBundle,
  type TestIIRowResult,
} from "../../verification/oracle-modes/compare.ts";
import {
  c00625BatchCheck,
  firstBatchesAfter,
  holeFillMapping,
  switchAndBatches,
  type ArchivedCycle,
  type F31Mapping,
  type InputsReceipt,
} from "../../verification/oracle-modes/inputs.ts";
import { applyMutation, MUTATIONS, MUTATION_NAMES, occurrences, staleMutantProblems } from "../../verification/oracle-modes/mutations.ts";
import { parseRosterArguments, rosterPlan } from "../../verification/oracle-modes/run-roster.ts";
import {
  GroupTracker,
  runTrajectory,
  solverConditions,
  stopRuleMet,
  TRAJECTORY_SCHEMA,
  type FieldReference,
  type SolverConditions,
  type StopRule,
  type TrajectoryRecord,
  type UpdateRecord,
} from "../../verification/oracle-modes/trajectory.ts";

// ---------------------------------------------------------------------------------------------
// Constructed records.

const CONDITIONS: SolverConditions = {
  surfacePolicy: "aggregate-hv-g1h1-v6",
  farField: "dirichlet",
  domain: "hexPrism",
  dims: { nx: 64, ny: 64, nz: 64 },
  center: [32, 32, 32],
  tempC: -5,
  sigmaInfinity: 0.002,
  dxM: 0.35e-6,
  pressurePa: 101325,
  paramSet: "CAK_A1",
  cflFillField: 0.1,
  relaxTol: 1e-9,
  divTol: 1e-7,
  relaxMaxSweeps: 200000,
  rngSeed: 1,
  noiseEpsilon: 0,
  experimentalBasalWidthCells: null,
  experimentalBasalWidthHistory: null,
  activeCellCount: 1,
  shellCellCount: 1,
};

function report(change: Partial<RelaxationReport> = {}): RelaxationReport {
  return {
    sweeps: 10,
    residual: 5e-10,
    converged: true,
    divergenceResidual: 5e-8,
    shellClampDiagnostic: 1,
    surfaceExchangeDiagnostic: 1,
    smootherDriftDiagnostic: 0,
    minLocalSurfaceExchangeDiagnostic: 0,
    ...change,
  };
}

function surface(attachedNow: number, step: number, change: Partial<SurfaceReport> = {}): SurfaceReport {
  return {
    attachedNow,
    maxKineticFillIncrement: 0.1,
    holeFillCount: 0,
    deltaTimeSeconds: step,
    stalled: false,
    skippedUnconverged: false,
    ...change,
  };
}

function update(
  tick: number,
  time: number,
  attached: readonly number[] = [],
  change: Partial<UpdateRecord> & { readonly step?: number } = {},
): UpdateRecord {
  const { step, ...rest } = change;
  return {
    tick,
    simTimeSecondsBefore: time,
    relaxation: report(),
    relaxationWallMilliseconds: 1,
    lastRelaxation: {
      extrapolations: 0,
      restarts: 0,
      extrapolationMilliseconds: 0,
      zeroCrossingCompletionsFinalSweep: 0,
      zeroCrossingCompletionsAllSweeps: 0,
    },
    surface: surface(attached.length, step ?? 0.05),
    updateKind: "fill-cfl",
    fillStepSeconds: step ?? 0.05,
    simTimeAdvanceSeconds: 0,
    shellTargetDifference: null,
    attached,
    attachedCount: 0,
    extent: 0,
    simTimeSeconds: time,
    ledgers: {
      fillLedger: 0,
      fillIncrement: 0,
      saturationClippedFill: 0,
      saturationClippedIncrement: 0,
      holeFillDeficit: 0,
      holeFillDeficitIncrement: 0,
      holeFillCountTotal: 0,
    },
    stagedVolumeRateM3PerS: null,
    maxCompletionClipping: null,
    field: null,
    checks: null,
    ...rest,
  };
}

function record(
  id: string,
  modes: ModeTuple,
  updates: readonly UpdateRecord[],
  change: Partial<TrajectoryRecord> = {},
): TrajectoryRecord {
  return {
    schema: TRAJECTORY_SCHEMA,
    label: "numerics verification and development evidence",
    claimBoundary: "test",
    id,
    test: "unit",
    mutation: null,
    ...modes,
    cflFill: modes.steppingMode === "event" ? "not-applicable" : 0.1,
    zeroTimeTopologyUpdates: 0,
    farFieldUpdates: 0,
    zeroCrossingCompletions: 0,
    conditions: CONDITIONS,
    stopRule: { kind: "groups", groups: 3 },
    fields: "none",
    start: { tick: 0, simTimeSeconds: 0, attachedCount: 2, attached: [1, 2] },
    updates,
    stop: { reason: "stop-rule", detail: "test", error: null },
    run: null,
    ...change,
  };
}

const MUTATION_STAMP = (name: (typeof MUTATION_NAMES)[number]) => ({ name, files: [] });

/** An in-memory field store and loader keyed by the reference's file name. */
function fieldStore(): { readonly loader: FieldLoader; readonly put: (file: string, field: Float64Array) => FieldReference } {
  const fields = new Map<string, Float64Array>();
  return {
    loader: (_runId, reference) => {
      const field = fields.get(reference.file);
      if (field === undefined) throw new Error(`no field ${reference.file}`);
      return field;
    },
    put: (file, field) => {
      fields.set(file, field);
      return { file, sha256: "test" };
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Test (i): an event run with groups at 1, 2 and 3 s (N = 3) and four default runs.

const EVENT_UPDATES = [
  update(1, 1, [101, 102], { updateKind: "step" }),
  update(2, 1, [103], { updateKind: "topology", step: 0 }),
  update(3, 1, [], { updateKind: "far-field", step: 0 }),
  update(4, 2, [201], { updateKind: "step" }),
  update(5, 3, [301], { updateKind: "step" }),
  update(6, 4, [401], { updateKind: "step" }),
];
const DEFAULT_OFFSETS: Readonly<Record<TestIDefaultArm, number>> = { c0p1: 0.08, c0p05: 0.04, c0p025: 0.02, c0p0125: 0.01 };

function eventRun(change: Partial<TrajectoryRecord> = {}): TrajectoryRecord {
  return record("i-v6-d5-event", EVENT_MODES, EVENT_UPDATES, change);
}

function defaultRun(arm: TestIDefaultArm, offset = DEFAULT_OFFSETS[arm], change: Partial<TrajectoryRecord> = {}, drop: number | null = null): TrajectoryRecord {
  const keep = (cells: number[]): number[] => cells.filter((cell) => cell !== drop);
  return record(
    `i-v6-d5-${arm}`,
    DEFAULT_MODES,
    [
      update(1, 1 + offset, keep([101, 102, 103])),
      update(2, 2 + offset, keep([201])),
      update(3, 3 + offset, keep([301])),
      update(4, 4.6, []),
    ],
    { stopRule: { kind: "default-time", untilSeconds: 4.5 }, ...change },
  );
}

function defaults(change: Partial<Record<TestIDefaultArm, TrajectoryRecord>> = {}): Record<TestIDefaultArm, TrajectoryRecord> {
  return {
    c0p1: change.c0p1 ?? defaultRun("c0p1"),
    c0p05: change.c0p05 ?? defaultRun("c0p05"),
    c0p025: change.c0p025 ?? defaultRun("c0p025"),
    c0p0125: change.c0p0125 ?? defaultRun("c0p0125"),
  };
}

const noFields: FieldLoader = () => {
  throw new Error("no field expected");
};

function caseInput(change: { event?: TrajectoryRecord; defaults?: Record<TestIDefaultArm, TrajectoryRecord> } = {}) {
  return {
    policy: "v6" as const,
    caseTag: "d5" as const,
    event: change.event ?? eventRun(),
    defaults: change.defaults ?? defaults(),
    defaultStopSeconds: 4.5,
    fieldLoader: noFields,
  };
}

describe("compare.ts, test (i): groups, the fourfold rule, order and unattached cells", () => {
  it("forms groups by simTimeSeconds, zero-time updates included (R-i1)", () => {
    const groups = groupsOf(eventRun());
    expect(groups.map((group) => group.time)).toEqual([1, 2, 3, 4]);
    expect(groups[0].cells).toEqual([101, 102, 103]);
  });

  it("passes a case whose largest difference falls at least fourfold, and reports each halving", () => {
    const result = evaluateTestICase(caseInput());
    expect(result.problems).toEqual([]);
    expect(result.passed).toBe(true);
    expect(result.n).toBe(3);
    expect(result.groupTimes).toEqual([1, 2, 3]);
    expect(result.cells).toBe(5);
    expect(result.differences.c0p1).toBeCloseTo(0.08, 12);
    expect(result.differences.c0p0125).toBeCloseTo(0.01, 12);
    expect(result.fourfoldRatio).toBeCloseTo(8, 9);
    expect(result.halvingRatios.map((ratio) => Number((ratio as number).toFixed(6)))).toEqual([2, 2, 2]);
  });

  it("fails a case whose largest difference falls less than fourfold", () => {
    const result = evaluateTestICase(caseInput({ defaults: defaults({ c0p0125: defaultRun("c0p0125", 0.03) }) }));
    expect(result.passed).toBe(false);
    expect(result.fourfoldRatio as number).toBeLessThan(4);
    expect(result.problems.join(" ")).toMatch(/D\(0\.1\)\/D\(0\.0125\) is .*not at least 4/);
  });

  it("fails a case when a default run leaves a cell of the groups unattached", () => {
    const result = evaluateTestICase(caseInput({ defaults: defaults({ c0p05: defaultRun("c0p05", 0.04, {}, 301) }) }));
    expect(result.passed).toBe(false);
    expect(result.unattached.c0p05).toEqual([301]);
    expect(result.differences.c0p05).toBe(null);
    expect(result.problems.join(" ")).toMatch(/leaves 1 cells of the event groups unattached/);
  });

  it("fails a case whose default run stopped by name or with another stop", () => {
    const stalled = defaultRun("c0p025", 0.02, { stop: { reason: "stalled", detail: "test", error: null } });
    expect(evaluateTestICase(caseInput({ defaults: defaults({ c0p025: stalled }) })).passed).toBe(false);
    const otherStop = defaultRun("c0p025", 0.02, { stopRule: { kind: "default-time", untilSeconds: 4.4 } });
    expect(evaluateTestICase(caseInput({ defaults: defaults({ c0p025: otherStop }) })).problems.join(" ")).toMatch(
      /was not stopped at 1\.5 T_N/,
    );
  });

  it("counts an order violation and excuses it within one default step, bounds inclusive (R-i3)", () => {
    const violation = [
      { cell: 1, groupTime: 1, ordinal: 5, step: 0.5 },
      { cell: 2, groupTime: 2, ordinal: 3, step: 0.5 },
      { cell: 3, groupTime: 2, ordinal: 1, step: 0.5 },
    ];
    const strict = orderRule(violation);
    expect(strict.violations).toBe(2);
    expect(strict.unexcused).toBe(2);
    expect(strict.examples[0]).toEqual({ earlier: 1, later: 2, groupTimeDifference: 1, defaultStep: 0.5 });
    const excused = orderRule(violation.map((item) => ({ ...item, step: 1 })));
    expect(excused.violations).toBe(2);
    expect(excused.excused).toBe(2);
    expect(excused.unexcused).toBe(0);
    // In order, nothing is a violation; cells of one group are never ordered.
    expect(orderRule([{ cell: 1, groupTime: 1, ordinal: 1, step: 0 }, { cell: 2, groupTime: 2, ordinal: 2, step: 0 }]).violations).toBe(0);
  });

  it("fails a case whose default at 0.0125 attaches a later group strictly earlier beyond one step", () => {
    const swapped = record(
      "i-v6-d5-c0p0125",
      DEFAULT_MODES,
      [update(1, 1.01, [201], { step: 0.005 }), update(2, 2.01, [101, 102, 103], { step: 0.005 }), update(3, 3.01, [301]), update(4, 4.6, [])],
      { stopRule: { kind: "default-time", untilSeconds: 4.5 } },
    );
    const result = evaluateTestICase(caseInput({ defaults: defaults({ c0p0125: swapped }) }));
    expect(result.order?.unexcused).toBe(3);
    expect(result.passed).toBe(false);
  });
});

describe("compare.ts, test (i): the monopole clause (R-i4)", () => {
  const sigmaInfinity = 0.002;
  const monopole = { ...CONDITIONS, farField: "monopole-matched", tempC: -15 };
  const size = 4;
  const base = new Float64Array(size).fill(0.0019);

  function clauseRuns(heldUpdates: Readonly<Record<"A" | "B" | "C" | "D", number>>, difference: number) {
    const store = fieldStore();
    const eventField = store.put("event-B", base);
    const shifted = Float64Array.from(base, (value, at) => (at === 2 ? value + difference : value));
    const event = record(
      "i-v6-m15-event",
      EVENT_MODES,
      [
        update(1, 1, [10], { updateKind: "step", field: store.put("event-A", base) }),
        update(2, 1, [], { updateKind: "far-field", step: 0 }),
        update(3, 2, [20], { updateKind: "step", field: eventField, shellTargetDifference: 1e-10 }),
        update(4, 3, [30], { updateKind: "step", field: store.put("event-C", base) }),
        update(5, 4, [40], { updateKind: "step", field: store.put("event-D", base) }),
      ],
      { conditions: monopole, start: { tick: 0, simTimeSeconds: 0, attachedCount: 1, attached: [1] } },
    );
    const updates: UpdateRecord[] = [];
    let tick = 0;
    const hold = (count: number, attach: number[], file: string, field: Float64Array) => {
      for (let at = 1; at <= count; at++) {
        tick++;
        const last = at === count;
        updates.push(update(tick, tick * 0.01, last ? attach : [], last ? { field: store.put(`${file}-${tick}`, field) } : {}));
      }
    };
    hold(heldUpdates.A, [10], "default-A", base);
    hold(heldUpdates.B, [20], "default-B", shifted);
    hold(heldUpdates.C, [30], "default-C", base);
    hold(heldUpdates.D, [], "default-D", base);
    const fine = record("i-v6-m15-c0p0125", DEFAULT_MODES, updates, {
      conditions: monopole,
      start: { tick: 0, simTimeSeconds: 0, attachedCount: 1, attached: [1] },
    });
    return { event, fine, loader: store.loader };
  }

  it("compares the fields at the last topology the default keeps ten updates, within 1e-6 of sigmaInfinity", () => {
    const { event, fine, loader } = clauseRuns({ A: 3, B: 10, C: 5, D: 2 }, 1e-9);
    const result = monopoleClause(event, 3, fine, loader);
    expect(result.passed).toBe(true);
    expect(result.topologyPosition).toBe(2);
    expect(result.topologySize).toBe(2);
    expect(result.defaultUpdatesThere).toBe(10);
    expect(Math.abs((result.maxFieldDifference as number) - 1e-9)).toBeLessThan(1e-15);
    expect(result.tolerance).toBe(1e-6 * sigmaInfinity);
    expect(result.lastShellTargetDifference).toBe(1e-10);
  });

  it("fails when the fields differ beyond the tolerance", () => {
    const { event, fine, loader } = clauseRuns({ A: 3, B: 10, C: 5, D: 2 }, 3e-9);
    const result = monopoleClause(event, 3, fine, loader);
    expect(result.passed).toBe(false);
    expect(result.reason).toMatch(/differ beyond/);
  });

  it("takes the last candidate in the event run's order, and fails with none held ten updates", () => {
    const later = clauseRuns({ A: 3, B: 10, C: 12, D: 2 }, 3e-9);
    const result = monopoleClause(later.event, 3, later.fine, later.loader);
    expect(result.topologySize).toBe(3);
    expect(result.passed).toBe(true);
    const none = clauseRuns({ A: 3, B: 9, C: 9, D: 9 }, 0);
    const failed = monopoleClause(none.event, 3, none.fine, none.loader);
    expect(failed.passed).toBe(false);
    expect(failed.reason).toMatch(/no topology of the event run at or before T_N is held 10 updates/);
  });

  it("reports B from the event run's first secant pair", () => {
    const event = record(
      "i-v6-m15-event",
      EVENT_MODES,
      [
        update(1, 1, [10], { updateKind: "step", stagedVolumeRateM3PerS: 1 }),
        update(2, 1, [], { updateKind: "far-field", step: 0, stagedVolumeRateM3PerS: 1.1 }),
        update(3, 1, [], { updateKind: "far-field", step: 0, stagedVolumeRateM3PerS: 1.15 }),
        update(4, 2, [20], { updateKind: "step", stagedVolumeRateM3PerS: 1.16 }),
      ],
      { conditions: monopole, start: { tick: 0, simTimeSeconds: 0, attachedCount: 1, attached: [1] } },
    );
    const result = monopoleClause(event, 2, record("i-v6-m15-c0p0125", DEFAULT_MODES, []), noFields);
    // u1 = 1, u2 = 1.1, d1 = 0.1, d2 = 0.05: B = -(d2 - d1)/(u2 - u1) - 1 = -0.5.
    expect(result.secantB).toBeCloseTo(-0.5, 9);
  });
});

// ---------------------------------------------------------------------------------------------
// Test (ii).

const ROW = fw26Row("c025");
const U2 = 220;

function archiveLine(entry: UpdateRecord): ArchivedCycle {
  return {
    cycle: entry.tick,
    attached: entry.attached,
    attachedCount: entry.attachedCount,
    extent: entry.extent,
    simTimeSeconds: entry.simTimeSeconds,
    relaxation: { ...entry.relaxation },
    surface: { ...(entry.surface as SurfaceReport) },
    ledgers: { ...entry.ledgers },
  };
}

function archiveOf(updates: readonly UpdateRecord[]): ArchivedCycle[] {
  const lines: ArchivedCycle[] = [];
  for (let cycle = 1; cycle <= U2 + 1; cycle++) {
    const found = updates.find((entry) => entry.tick === cycle);
    lines.push(
      found === undefined
        ? { cycle, attached: [], attachedCount: 0, extent: 0, simTimeSeconds: 0, relaxation: null, surface: {}, ledgers: null }
        : archiveLine(found),
    );
  }
  return lines;
}

const IIC = { ...CONDITIONS, sigmaInfinity: 0.003375, farField: "monopole-matched" };
const II_START = { tick: 218, simTimeSeconds: 8, attachedCount: 3, attached: [1, 2, 3] };

function armUpdates(store: ReturnType<typeof fieldStore>, prefix: string, ticks: Readonly<Record<number, number[]>>, offset: number): UpdateRecord[] {
  return [219, 220, 221].map((tick) => {
    const field = new Float64Array(4).fill(0.003);
    field[1] += offset;
    return update(tick, 8 + (tick - 218) * 0.01, ticks[tick] ?? [], { field: store.put(`${prefix}-${tick}`, field), attachedCount: 3 });
  });
}

function arms(change: { offset?: number; plainTicks?: Record<number, number[]>; acceleratedTicks?: Record<number, number[]> } = {}) {
  const store = fieldStore();
  const plainTicks = change.plainTicks ?? { 220: [501], 221: [502] };
  const plain = record("ii-c025-plain", DEFAULT_MODES, armUpdates(store, "plain", plainTicks, 0), {
    conditions: IIC,
    start: II_START,
    stopRule: { kind: "through-tick", tick: U2 + 1 },
  });
  const accelerated = record(
    "ii-c025-accelerated",
    ACCELERATED_MODES,
    armUpdates(store, "accelerated", change.acceleratedTicks ?? plainTicks, change.offset ?? 3e-9),
    { conditions: IIC, start: II_START, stopRule: { kind: "through-tick", tick: U2 + 1 } },
  );
  return { plain, accelerated, loader: store.loader };
}

describe("compare.ts, test (ii): reproduction, fields, order, convergence and G3", () => {
  it("reproduces an archive bit for bit, and names each field that differs (R-ii1)", () => {
    const { plain } = arms();
    const archive = archiveOf(plain.updates);
    expect(reproduction(plain, archive).passed).toBe(true);
    const shifted = archive.map((line) =>
      line.cycle === 220 ? { ...line, simTimeSeconds: line.simTimeSeconds * (1 + Number.EPSILON) } : line,
    );
    const failed = reproduction(plain, shifted);
    expect(failed.passed).toBe(false);
    expect(failed.examples).toEqual([{ tick: 220, fields: ["simTimeSeconds"] }]);
    const otherSweeps = archive.map((line) =>
      line.cycle === 219 ? { ...line, relaxation: { ...line.relaxation, sweeps: 11 }, ledgers: { ...line.ledgers, holeFillCountTotal: 1 } } : line,
    );
    expect(reproduction(plain, otherSweeps).examples[0].fields).toEqual(["relaxation.sweeps", "ledgers.holeFillCountTotal"]);
    const otherOrder = archive.map((line) => (line.cycle === 221 ? { ...line, attached: [502, 1] } : line));
    expect(reproduction(plain, otherOrder).examples[0].fields).toEqual(["attached"]);
  });

  it("agrees fields within 3.375e-9 where the attached sets agree, and fails beyond (R-ii2)", () => {
    const within = arms({ offset: 3e-9 });
    const result = fieldAgreement(within.plain, within.accelerated, within.loader);
    expect(result.passed).toBe(true);
    expect(result.comparedUpdates).toBe(3);
    expect(Math.abs(result.maxDifference - 3e-9)).toBeLessThan(1e-15);
    const beyond = arms({ offset: 4e-9 });
    const failed = fieldAgreement(beyond.plain, beyond.accelerated, beyond.loader);
    expect(failed.passed).toBe(false);
    expect(failed.failingTicks).toEqual([219, 220, 221]);
    // Where the start-of-step sets differ, the fields are not compared.
    const apart = arms({ offset: 4e-9, acceleratedTicks: { 219: [501], 221: [502] } });
    const skipped = fieldAgreement(apart.plain, apart.accelerated, apart.loader);
    expect(skipped.skippedUpdates).toBe(1);
    expect(skipped.failingTicks).toEqual([219, 221]);
  });

  it("excuses opposite orders within one plain update and fails a missing cell (R-ii3)", () => {
    const tie = arms({ plainTicks: { 220: [501], 221: [502] }, acceleratedTicks: { 219: [502], 221: [501] } });
    const excused = orderAgreement(tie.plain, tie.accelerated, U2);
    expect(excused.oppositePairs).toBe(1);
    expect(excused.excusedPairs).toBe(1);
    expect(excused.passed).toBe(true);
    const apart = arms({ plainTicks: { 219: [501], 221: [502] }, acceleratedTicks: { 219: [502], 221: [501] } });
    const unexcused = orderAgreement(apart.plain, apart.accelerated, U2);
    expect(unexcused.unexcusedPairs).toBe(1);
    expect(unexcused.passed).toBe(false);
    const missing = arms({ plainTicks: { 219: [501, 503] }, acceleratedTicks: { 219: [501] } });
    const lost = orderAgreement(missing.plain, missing.accelerated, U2);
    expect(lost.missing).toEqual(["ii-c025-plain attaches 503 at 219; the other arm not by 221"]);
    expect(lost.passed).toBe(false);
  });

  it("recomputes each relaxation's dual criterion from its report (R-ii5)", () => {
    const { plain } = arms();
    expect(convergenceProblems(plain)).toEqual([]);
    const loose = { ...plain, updates: plain.updates.map((entry, at) => (at === 1 ? { ...entry, relaxation: report({ divergenceResidual: 2e-7 }) } : entry)) };
    expect(convergenceProblems(loose)).toEqual(["ii-c025-plain tick 220: relaxation fails the dual criterion"]);
    const unconverged = { ...plain, updates: [{ ...plain.updates[0], relaxation: report({ converged: false }) }] };
    expect(convergenceProblems(unconverged)).toHaveLength(1);
    const residual = { ...plain, updates: [{ ...plain.updates[0], relaxation: report({ residual: 1e-9 }) }] };
    expect(convergenceProblems(residual)).toHaveLength(1);
  });

  it("passes a row whose four rules hold, and fails it when the plain arm does not reproduce", () => {
    const { plain, accelerated, loader } = arms();
    const archive = archiveOf(plain.updates);
    const passed = evaluateTestIIRow({ row: ROW, u2: U2, plain, accelerated, archive, fieldLoader: loader });
    expect(passed.problems).toEqual([]);
    expect(passed.window).toEqual({ from: 219, through: 221 });
    const failed = evaluateTestIIRow({
      row: ROW,
      u2: U2,
      plain,
      accelerated,
      archive: archive.map((line) => (line.cycle === 221 ? { ...line, extent: 7 } : line)),
      fieldLoader: loader,
    });
    expect(failed.passed).toBe(false);
    expect(failed.problems[0]).toMatch(/does not reproduce the archive bit for bit \(R-ii1\)/);
    const shortWindow = evaluateTestIIRow({ row: ROW, u2: U2 + 1, plain, accelerated, archive, fieldLoader: loader });
    expect(shortWindow.problems.join(" ")).toMatch(/does not cover cycles 219 to 222/);
  });

  it("totals G3's wall ratio, F7's sweep ratio and the load check, and reads G3 by its bands", () => {
    const totals = (wall: number, sweeps: number, extrapolations: number, extrapolationMilliseconds: number) => ({
      relaxations: 1,
      wallMilliseconds: wall,
      sweeps,
      extrapolations,
      extrapolationMilliseconds,
    });
    const rows = [
      { plain: totals(600, 600, 0, 0), accelerated: totals(120, 60, 30, 36) },
      { plain: totals(400, 400, 0, 0), accelerated: totals(80, 40, 20, 24) },
    ] as unknown as TestIIRowResult[];
    const g3 = g3Ratios(rows);
    expect(g3.wallRatio).toBe(5);
    expect(g3.sweepRatio).toBe(10);
    // Plain mean 1 ms per sweep, accelerated mean 1.2 ms per extrapolation: 1000 / (100 + 60).
    expect(g3.loadCheckRatio).toBeCloseTo(6.25, 12);
    expect(g3.reading).toMatch(/^from 3 to under 10/);
    expect(g3Reading(2.999)).toMatch(/^under 3: stop optimizing/);
    expect(g3Reading(3)).toMatch(/^from 3 to under 10/);
    expect(g3Reading(10)).toMatch(/^10 or more: nothing opens/);
    const { plain } = arms();
    expect(relaxationTotals(plain)).toEqual({ relaxations: 3, wallMilliseconds: 3, sweeps: 30, extrapolations: 0, extrapolationMilliseconds: 0 });
  });

  it("marks F7 on 10 to 30 sweeps and F37 on 3 to 10 wall, bounds inclusive", () => {
    expect([9.999, 10, 30, 30.001].map((ratio) => markF7(ratio).outcome)).toEqual(["miss", "hit", "hit", "miss"]);
    expect([2.999, 3, 10, 10.001].map((ratio) => markF37(ratio).outcome)).toEqual(["miss", "hit", "hit", "miss"]);
  });
});

// ---------------------------------------------------------------------------------------------
// Test (iii), F31's mapping and reading, F38.

const SMALL: Dims = { nx: 12, ny: 12, nz: 5 };
const at = (i: number, j: number, k: number): number => idx(SMALL, i, j, k);
const HOLE = at(5, 5, 2);
const FOURTH = at(5, 4, 2);
const THIRD = at(5, 6, 2);
const FAR = (j: number): number => at(0, j, 4);
const SEED = [at(5, 5, 1), at(6, 5, 2), at(4, 5, 2)];
const CUTOFF = 1;

/** Cycles 1 to 15 at 0.25 s each: a pre-switch batch, the switch at cycle 4, ten post-switch batches. */
function mappingArchive(change: { holeFirst?: boolean; fourthAt?: number } = {}): ArchivedCycle[] {
  const fourthAt = change.fourthAt ?? 8;
  const attachedBy = new Map<number, number[]>([
    [2, [at(10, 10, 0)]],
    [4, [at(10, 9, 0)]],
    [5, [FAR(0)]],
    [6, [THIRD]],
    [7, [FAR(2)]],
    [8, [FAR(3)]],
    [9, change.holeFirst === true ? [HOLE, FAR(4)] : [FAR(4), HOLE]],
    [10, [FAR(5)]],
    [11, [FAR(6)]],
    [12, [FAR(7)]],
    [13, [FAR(8)]],
    [14, [FAR(9)]],
  ]);
  attachedBy.set(fourthAt, [...(attachedBy.get(fourthAt) ?? []), FOURTH]);
  let count = SEED.length;
  return Array.from({ length: 15 }, (_, position) => {
    const cycle = position + 1;
    const attached = attachedBy.get(cycle) ?? [];
    count += attached.length;
    return {
      cycle,
      attached,
      attachedCount: count,
      extent: 0,
      simTimeSeconds: 0.25 * cycle,
      relaxation: {},
      surface: { deltaTimeSeconds: 0.25, holeFillCount: cycle === 9 ? 1 : 0 },
      ledgers: {},
    };
  });
}

describe("inputs.ts and compare.ts, test (iii): batches, the hole-fill mapping, F31 and F38", () => {
  it("finds the grader's switch and post-switch batches, U1 and U2, and the c00625 batch check", () => {
    const archive = mappingArchive();
    const batches = switchAndBatches(archive, CUTOFF);
    expect(batches.switchCycle).toBe(4);
    expect(batches.preSwitch.map((batch) => batch.cycle)).toEqual([2, 4]);
    expect(batches.postSwitch.map((batch) => batch.cycle)).toEqual([5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
    expect(firstBatchesAfter(archive, 6)).toEqual({ u1: 7, u2: 8 });
    const nine = batches.postSwitch.slice(0, 9).map((batch) => [...batch.cells].reverse());
    expect(c00625BatchCheck(batches.postSwitch, nine, [FAR(9)]).passed).toBe(true);
    const wrong = c00625BatchCheck(batches.postSwitch, nine, [FAR(8)]);
    expect(wrong.firstNineMatch).toBe(true);
    expect(wrong.tenthMatchesLateral24).toBe(false);
    expect(wrong.passed).toBe(false);
  });

  it("moves a hole-filled cell to the batch after which the predicate holds, and refuses a mislisted one", () => {
    const mapping = holeFillMapping(mappingArchive(), SEED, SMALL, CUTOFF);
    expect(mapping.moves).toEqual([{ cell: HOLE, fromCycle: 9, toCycle: 8 }]);
    expect(mapping.tenthCycle).toBe(14);
    expect(mapping.batches.find((batch) => batch.cycle === 8)?.cells).toEqual([FAR(3), FOURTH, HOLE]);
    expect(mapping.batches.find((batch) => batch.cycle === 9)?.cells).toEqual([FAR(4)]);
    expect(mapping.union).toContain(HOLE);
    expect(mapping.union).toHaveLength(12);
    // Made eligible before the switch, the cell moves to a pre-switch batch and leaves the union.
    const early = holeFillMapping(mappingArchive({ fourthAt: 2 }), SEED, SMALL, CUTOFF);
    expect(early.moves).toEqual([{ cell: HOLE, fromCycle: 9, toCycle: 6 }]);
    const preSwitchFourth = mappingArchive({ fourthAt: 2 }).map((line) =>
      line.cycle === 6 ? { ...line, attached: [FAR(1)] } : line.cycle === 4 ? { ...line, attached: [at(10, 9, 0), THIRD] } : line,
    );
    const pre = holeFillMapping(preSwitchFourth, SEED, SMALL, CUTOFF);
    expect(pre.moves).toEqual([{ cell: HOLE, fromCycle: 9, toCycle: 4 }]);
    expect(pre.union).not.toContain(HOLE);
    expect(() => holeFillMapping(mappingArchive({ holeFirst: true }), SEED, SMALL, CUTOFF)).toThrow(
      /is listed as hole-filled but fails the predicate/,
    );
  });

  const cutoffConditions = { ...IIC, experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds: CUTOFF } };

  function fourRun(groupsAfter: readonly (readonly number[])[], times?: readonly number[]): TrajectoryRecord {
    const updates: UpdateRecord[] = [
      update(1, 0.5, [at(10, 10, 0)], { updateKind: "step" }),
      update(2, CUTOFF, [at(10, 9, 0)], { updateKind: "step" }),
    ];
    groupsAfter.forEach((cells, position) => {
      updates.push(update(3 + position, times?.[position] ?? 1.25 + 0.25 * position, cells, { updateKind: "step" }));
    });
    updates.push(update(99, 99, [], { updateKind: "step" }));
    return record("iii-4p375", EVENT_MODES, updates, {
      conditions: cutoffConditions,
      start: { tick: 0, simTimeSeconds: 0, attachedCount: SEED.length, attached: [...SEED].sort((left, right) => left - right) },
      stopRule: { kind: "post-switch-groups", cutoffSeconds: CUTOFF, groups: 10, union: null, maximumExtraGroups: 10 },
    });
  }

  const MAPPED_GROUPS = [[FAR(0)], [THIRD], [FAR(2)], [FAR(3), FOURTH, HOLE], [FAR(4)], [FAR(5)], [FAR(6)], [FAR(7)], [FAR(8)], [FAR(9)]];

  it("marks F31 a hit when the post-switch groups attach exactly the mapped union in order", () => {
    const mapping = holeFillMapping(mappingArchive(), SEED, SMALL, CUTOFF);
    const check = { ninePostSwitchBatchSizes: [], firstNineMatch: true, tenthMatchesLateral24: true, passed: true };
    const result = markF31(fourRun(MAPPED_GROUPS), mapping, check);
    expect(result.mark.outcome).toBe("hit");
    expect(result.completingGroup).toBe(10);
    expect(result.exactUnion).toBe(true);
    // The literal reading, reported beside it, sees the hole fill in another group.
    expect(result.literal.firstNineEqualTheNineBatches).toBe(false);
    expect(result.literal.groups).toHaveLength(10);
  });

  it("misses F31 on an order violation beyond one archived step, a cell outside the union, or no completion", () => {
    const mapping = holeFillMapping(mappingArchive(), SEED, SMALL, CUTOFF);
    const check = { ninePostSwitchBatchSizes: [], firstNineMatch: true, tenthMatchesLateral24: true, passed: true };
    const late = [[FAR(0)], [THIRD], [FAR(2)], [FAR(3), FOURTH], [FAR(4)], [HOLE], [FAR(5)], [FAR(6)], [FAR(7)], [FAR(8)], [FAR(9)]];
    const lateTimes = [1.25, 1.5, 1.75, 2, 2.25, 2.75, 3, 3.25, 3.5, 3.75, 4];
    const violated = markF31(fourRun(late, lateTimes), mapping, check);
    expect(violated.completingGroup).toBe(11);
    expect(violated.exactUnion).toBe(true);
    expect(violated.order?.unexcused).toBe(1);
    expect(violated.mark.outcome).toBe("miss");
    // The same split within one archived step (0.25 s) is a tie, as in (i).
    const tied = markF31(fourRun(late, [1.25, 1.5, 1.75, 2, 2.25, 2.5, 3, 3.25, 3.5, 3.75, 4]), mapping, check);
    expect(tied.order?.excused).toBe(1);
    expect(tied.mark.outcome).toBe("hit");
    const outside = markF31(fourRun([...MAPPED_GROUPS.slice(0, 9), [FAR(9), at(11, 11, 4)]]), mapping, check);
    expect(outside.exactUnion).toBe(false);
    expect(outside.mark.outcome).toBe("miss");
    const short = markF31(fourRun(MAPPED_GROUPS.slice(0, 9)), mapping, check);
    expect(short.completingGroup).toBe(null);
    expect(short.mark.outcome).toBe("miss");
    const unread = markF31(fourRun(MAPPED_GROUPS), mapping, { ...check, passed: false });
    expect(unread.mark.outcome).toBe("not-marked");
  });

  it("compares a run's groups with an archived row per cell and by order, and fails a missing cell (R-iii2)", () => {
    const archive = mappingArchive();
    const run = record("iii-c025", EVENT_MODES, fourRun(MAPPED_GROUPS).updates, {
      conditions: cutoffConditions,
      start: fourRun(MAPPED_GROUPS).start,
    });
    const passed = evaluateTestIIIRow({ run, row: ROW, archive, tenthCycle: 14 });
    expect(passed.problems).toEqual([]);
    expect(passed.postSwitchGroups).toBe(10);
    // HOLE: archived at cycle 9 (2.25 s), grouped at 2.0 s.
    expect(passed.largestTimeDifference).toBe(0.25);
    expect(passed.largestTimeDifferenceCell).toBe(HOLE);
    expect(markF38(passed).outcome).toBe("hit");
    const missing = evaluateTestIIIRow({ run, row: ROW, archive: archive.map((line) => (line.cycle === 14 ? { ...line, attached: [] } : line)), tenthCycle: 13 });
    expect(missing.missing).toEqual([FAR(9)]);
    expect(missing.passed).toBe(false);
    expect(markF38(missing).outcome).toBe("miss");
    const swapped = [[FAR(0)], [THIRD], [FAR(2)], [FAR(3), FOURTH, HOLE], [FAR(5)], [FAR(4)], [FAR(6)], [FAR(7)], [FAR(8)], [FAR(9)]];
    const disordered = evaluateTestIIIRow({
      run: record("iii-c025", EVENT_MODES, fourRun(swapped, [1.25, 1.5, 1.75, 2, 2.25, 2.75, 3, 3.25, 3.5, 3.75]).updates, {
        conditions: cutoffConditions,
        start: fourRun(MAPPED_GROUPS).start,
      }),
      row: ROW,
      archive,
      tenthCycle: 14,
    });
    expect(disordered.order.unexcused).toBe(1);
    expect(disordered.passed).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------
// Test (iv).

const EX18 = ex18Row("s16");

function ivRuns(change: { message?: string; symmetry?: number; demand?: number } = {}) {
  const checks = {
    fieldOrbitBreaks: 0,
    symmetryError: change.symmetry ?? 0,
    attachedBatchD6h: true,
    demandRecomputed: change.demand ?? 0.25,
    failingCellPair: { alphaHKBoundary: 1, sigmaBoundary: 0, sigmaOpp: 1e-323 },
  };
  const ledgers = { ...update(1, 1).ledgers, fillIncrement: 0.2, saturationClippedIncrement: 0.05 };
  const off = record("iv-s16-off", DEFAULT_MODES, [], {
    start: { tick: EX18.tick, simTimeSeconds: 31.6, attachedCount: 9, attached: [] },
    stop: { reason: "error", detail: "test", error: change.message ?? ex18ExpectedThrow(EX18) },
  });
  const on = record(
    "iv-s16-on",
    COMPLETION_MODES,
    [update(EX18.tick + 1, 31.7, [], { checks, ledgers }), update(EX18.tick + 2, 31.8, [], { checks, ledgers })],
    { start: { tick: EX18.tick, simTimeSeconds: 31.6, attachedCount: 9, attached: [] }, stopRule: { kind: "cycles", count: 2 } },
  );
  return { off, on };
}

describe("compare.ts, test (iv): the replays and the 34-row rerun", () => {
  it("passes a row whose off replay throws today's message and whose on replay completes two checked cycles", () => {
    expect(ex18ExpectedThrow(EX18)).toBe("aggregate boundary solve did not converge (cell 141280: sigma_b 1e-323 vs iterate 0)");
    const { off, on } = ivRuns();
    const result = evaluateTestIVRow(EX18, off, on);
    expect(result.problems).toEqual([]);
    expect(result.offThrows).toBe(true);
    expect(result.onCompleted).toBe(true);
    expect(result.failingCellPair).toEqual({ alphaHKBoundary: 1, sigmaBoundary: 0, sigmaOpp: 1e-323 });
    expect(markF33([result, result, result]).outcome).toBe("hit");
  });

  it("fails a row on another message, a broken symmetry or a ledger beyond 1e-8", () => {
    const message = evaluateTestIVRow(EX18, ivRuns({ message: "aggregate boundary solve did not converge (cell 141280: sigma_b 1e-323 vs iterate 5e-324)" }).off, ivRuns().on);
    expect(message.offThrows).toBe(false);
    expect(message.passed).toBe(false);
    const symmetry = evaluateTestIVRow(EX18, ivRuns().off, ivRuns({ symmetry: 0.01 }).on);
    expect(symmetry.onCompleted).toBe(false);
    expect(markF33([symmetry, symmetry, symmetry]).outcome).toBe("miss");
    const ledger = evaluateTestIVRow(EX18, ivRuns().off, ivRuns({ demand: 0.25 * (1 + 1e-7) }).on);
    expect(ledger.problems.join(" ")).toMatch(/differs from the rebuilt demand/);
    const withinLedger = evaluateTestIVRow(EX18, ivRuns().off, ivRuns({ demand: 0.25 * (1 + 1e-9) }).on);
    expect(withinLedger.passed).toBe(true);
  });

  it("compares the rerun rows outside their run blocks and the rerun table but for wallSeconds (R-iv5)", () => {
    const committed = new Map([
      ["k1", { schema: "s", id: "k1", totals: { a: 1 }, relaxation: { calls: 4, totalSweeps: 9 }, run: { wallSeconds: 2, resumedAtSweeps: [] } }],
    ]);
    const rerunRow = { schema: "s", id: "k1", totals: { a: 1 }, relaxation: { calls: 4, totalSweeps: 9 }, run: { wallSeconds: 3, resumedAtSweeps: [], boundaryZeroCrossing: "complete", zeroCrossingCompletions: 0 } };
    const committedTable = { schema: "t", rows: [{ id: "k1", wallSeconds: 2, error: 0.01 }], gateG2: { verdict: "pass" } };
    const rerunTable = { schema: "t", rows: [{ id: "k1", wallSeconds: 3, error: 0.01 }], gateG2: { verdict: "pass" } };
    const passed = compareKnownAnswerRerun({ rerunRows: new Map([["k1", rerunRow]]), committedRows: committed, rerunTable, committedTable });
    expect(passed.passed).toBe(true);
    expect(passed.listedTableWallSeconds).toEqual([{ id: "k1", rerun: 3, committed: 2 }]);
    expect(passed.completions).toEqual([{ id: "k1", boundaryZeroCrossing: "complete", zeroCrossingCompletions: 0 }]);
    const changed = compareKnownAnswerRerun({
      rerunRows: new Map([["k1", { ...rerunRow, totals: { a: 1 + Number.EPSILON } }]]),
      committedRows: committed,
      rerunTable: { ...rerunTable, gateG2: { verdict: "recorded" } },
      committedTable,
    });
    expect(changed.differingRows).toEqual([{ id: "k1", fields: ["totals"] }]);
    expect(changed.tableDifferences).toEqual(["gateG2"]);
    expect(changed.passed).toBe(false);
    const resumed = compareKnownAnswerRerun({
      rerunRows: new Map([["k1", { ...rerunRow, relaxation: { calls: 7, totalSweeps: 9 }, run: { ...rerunRow.run, resumedAtSweeps: [2000] } }]]),
      committedRows: committed,
      rerunTable,
      committedTable,
    });
    expect(resumed.listedCalls).toEqual(["k1"]);
    expect(resumed.passed).toBe(true);
    const noFlag = compareKnownAnswerRerun({
      rerunRows: new Map([["k1", { ...rerunRow, run: { wallSeconds: 3, resumedAtSweeps: [] } }]]),
      committedRows: committed,
      rerunTable,
      committedTable,
    });
    expect(noFlag.differingRows).toEqual([{ id: "k1", fields: ["run.boundaryZeroCrossing", "run.zeroCrossingCompletions"] }]);
  });
});

// ---------------------------------------------------------------------------------------------
// Refusals, acting checks and the mutations.

describe("compare.ts: refusals by name", () => {
  it("refuses a record missing each mode field, cflFill or a count, and reads a whole one", () => {
    const whole = JSON.parse(JSON.stringify(eventRun())) as Record<string, unknown>;
    expect(validateRecord(whole, "record").id).toBe("i-v6-d5-event");
    for (const name of ["steppingMode", "relaxationMode", "boundaryZeroCrossing"]) {
      const { [name]: _removed, ...rest } = whole;
      expect(() => validateRecord(rest, "record x")).toThrow(new RegExp(`record x is refused: it lacks the mode field ${name}`));
    }
    for (const name of ["zeroTimeTopologyUpdates", "farFieldUpdates", "zeroCrossingCompletions"]) {
      const { [name]: _removed, ...rest } = whole;
      expect(() => validateRecord(rest, "record x")).toThrow(new RegExp(`it lacks the count ${name}`));
    }
    const { cflFill: _cfl, ...noCfl } = whole;
    expect(() => validateRecord(noCfl, "record x")).toThrow(/lacks cflFill/);
    expect(() => validateRecord({ ...whole, cflFill: 0.1 }, "record x")).toThrow(/does not fit steppingMode event/);
    expect(() => validateRecord({ ...whole, relaxationMode: "fast" }, "record x")).toThrow(/mode field relaxationMode holds fast/);
  });

  it("refuses a table mixing modes outside the named comparisons", () => {
    const accelerated = defaultRun("c0p05", 0.04, { ...ACCELERATED_MODES });
    expect(() => evaluateTestICase(caseInput({ defaults: defaults({ c0p05: accelerated }) }))).toThrow(
      /refusing a table that mixes modes outside the named comparisons: \(i\) v6 d5 takes default c0p05 i-v6-d5-c0p05 as fill-cfl\/plain\/throw/,
    );
    const { plain, accelerated: arm, loader } = arms();
    expect(() =>
      evaluateTestIIRow({ row: ROW, u2: U2, plain: { ...plain, ...EVENT_MODES }, accelerated: arm, archive: [], fieldLoader: loader }),
    ).toThrow(/mixes modes outside the named comparisons: \(ii\) c025 takes plain arm/);
    expect(() => evaluateTestIVRow(EX18, ivRuns().off, { ...ivRuns().on, ...DEFAULT_MODES })).toThrow(/takes option on iv-s16-on as/);
  });

  it("refuses a mutation run inside a criterion, and admits it only in its substitution", () => {
    const stamped = defaultRun("c0p1", 0.08, { mutation: MUTATION_STAMP("step-x1p1") });
    expect(() => evaluateTestICase(caseInput({ defaults: defaults({ c0p1: stamped }) }))).toThrow(
      /refuses i-v6-d5-c0p1: it is a run of mutation step-x1p1/,
    );
    const mutatedEvent = eventRun({ mutation: MUTATION_STAMP("step-x1p1") });
    expect(() => evaluateTestICase(caseInput({ event: mutatedEvent }))).toThrow(/it is a run of mutation step-x1p1/);
    expect(evaluateTestICase({ ...caseInput({ event: mutatedEvent }), substitute: "step-x1p1" }).eventRun).toBe("i-v6-d5-event (step-x1p1)");
    expect(() => evaluateTestICase({ ...caseInput({ event: mutatedEvent }), substitute: "far-field-off" })).toThrow(
      /the far-field-off substitution refuses i-v6-d5-event/,
    );
    const { plain, accelerated, loader } = arms();
    const stop = { ...accelerated, mutation: MUTATION_STAMP("stop-1e-6") };
    const archive = archiveOf(plain.updates);
    expect(() => evaluateTestIIRow({ row: ROW, u2: U2, plain, accelerated: stop, archive, fieldLoader: loader })).toThrow(
      /refuses ii-c025-accelerated: it is a run of mutation stop-1e-6/,
    );
    const substituted = evaluateTestIIRow({ row: ROW, u2: U2, plain, accelerated: stop, archive, fieldLoader: loader, substitute: "stop-1e-6" });
    expect(substituted.reproduction).toBe(null);
  });

  it("refuses to assemble the table while a registered run or input is missing", () => {
    expect(() =>
      assembleOracleModesTable({ records: new Map(), inputs: null, archives: {}, construction: null, knownAnswer: null, fieldLoader: noFields }),
    ).toThrow(/refusing to assemble the table: missing run i-v6-d5-event, .*the inputs receipt.*the \(iii\) construction check/);
  });
});

describe("compare.ts: each mutation's acting check", () => {
  it("step-x1p1 acts only when a completion clips more than 8 EPSILON", () => {
    const acting = eventRun({ mutation: MUTATION_STAMP("step-x1p1"), updates: [update(1, 1, [1], { maxCompletionClipping: 1e-3 })] });
    expect(actingCheck("step-x1p1", acting).acting).toBe(true);
    expect(executionFailure("step-x1p1", acting)).toBe(null);
    const idle = eventRun({ mutation: MUTATION_STAMP("step-x1p1"), updates: [update(1, 1, [1], { maxCompletionClipping: 8 * Number.EPSILON })] });
    expect(actingCheck("step-x1p1", idle).acting).toBe(false);
    expect(executionFailure("step-x1p1", idle)).toMatch(/^no acting: largest completion clipping/);
  });

  it("far-field-off acts only with no far-field update and a shell difference above 1e-6 of sigmaInfinity", () => {
    const stamp = MUTATION_STAMP("far-field-off");
    const acting = eventRun({ mutation: stamp, updates: [update(1, 1, [1], { shellTargetDifference: 3e-9 })] });
    expect(actingCheck("far-field-off", acting).acting).toBe(true);
    const below = eventRun({ mutation: stamp, updates: [update(1, 1, [1], { shellTargetDifference: 2e-9 })] });
    expect(actingCheck("far-field-off", below).acting).toBe(false);
    const fired = eventRun({ mutation: stamp, farFieldUpdates: 1, updates: [update(1, 1, [1], { shellTargetDifference: 3e-9 })] });
    expect(actingCheck("far-field-off", fired).acting).toBe(false);
  });

  it("stop-1e-6 acts only when an accepted relaxation fails the unmutated dual criterion", () => {
    const stamp = MUTATION_STAMP("stop-1e-6");
    const acting = record("ii-c025-stop-1e-6", ACCELERATED_MODES, [update(219, 8, [], { relaxation: report({ divergenceResidual: 1e-3 }) })], { mutation: stamp });
    expect(actingCheck("stop-1e-6", acting).acting).toBe(true);
    const idle = record("ii-c025-stop-1e-6", ACCELERATED_MODES, [update(219, 8, [])], { mutation: stamp });
    expect(actingCheck("stop-1e-6", idle).acting).toBe(false);
    const thrown = { ...acting, stop: { reason: "error" as const, detail: "test", error: "boom" } };
    expect(executionFailure("stop-1e-6", thrown)).toMatch(/stopped by error: boom/);
  });

  it("reads an acting check only on a run of its mutation", () => {
    expect(() => actingCheck("step-x1p1", eventRun())).toThrow(/is not a run of that mutation/);
  });
});

describe("mutations.ts: registered replacements on a copy of the sources", () => {
  it("applies each mutation to a copy of the live solver source, each search text found exactly once", async () => {
    const specifier = "../src/lk-solver.ts?raw";
    const live = ((await import(specifier)) as { default: string }).default;
    const sources = new Map([["lk-solver.ts", live], ["operator.ts", "export {};\n"]]);
    for (const name of MUTATION_NAMES) {
      for (const replacement of MUTATIONS[name].replacements) expect(occurrences(live, replacement.search)).toBe(1);
      const mutated = applyMutation(name, sources);
      expect(sources.get("lk-solver.ts")).toBe(live);
      expect(mutated.get("operator.ts")).toBe("export {};\n");
      const text = mutated.get("lk-solver.ts")!;
      expect(text).not.toBe(live);
      for (const replacement of MUTATIONS[name].replacements) expect(occurrences(text, replacement.replace)).toBe(1);
      expect(text.length - live.length).toBe(
        MUTATIONS[name].replacements.reduce((sum, replacement) => sum + replacement.replace.length - replacement.search.length, 0),
      );
    }
    expect(applyMutation("step-x1p1", sources).get("lk-solver.ts")).toContain(
      "const step = 1.1 * (1 + 4 * Number.EPSILON) * smallestQuotient;",
    );
  });

  it("refuses a search text found zero or two times, and a missing file", () => {
    const search = MUTATIONS["far-field-off"].replacements[0].search;
    expect(() => applyMutation("far-field-off", new Map([["lk-solver.ts", "no target here"]]))).toThrow(/occurs 0 times in lk-solver\.ts/);
    expect(() => applyMutation("far-field-off", new Map([["lk-solver.ts", `${search}\n${search}`]]))).toThrow(/occurs 2 times/);
    expect(() => applyMutation("far-field-off", new Map([["operator.ts", search]]))).toThrow(/file lk-solver\.ts is not among the copied sources/);
    expect(applyMutation("far-field-off", new Map([["lk-solver.ts", `a ${search} b`]])).get("lk-solver.ts")).toBe("a const farFieldFires = false; b");
  });
});

// ---------------------------------------------------------------------------------------------
// The registered rosters and options (cases.ts, run-roster.ts).

describe("cases.ts and run-roster.ts: the registered runs, sets and flags", () => {
  it("registers 38 (i), 9 (ii), 4 (iii) and 6 (iv) runs under their registered ids and modes", () => {
    const count = (test: string) => REGISTERED_RUNS.filter((run) => run.test === test).length;
    expect([count("i"), count("ii"), count("iii"), count("iv")]).toEqual([38, 9, 4, 6]);
    expect(rosterSet("i").map((run) => run.id).slice(0, 5)).toEqual([
      "i-v6-d5-event",
      "i-v6-d5-c0p1",
      "i-v6-d5-c0p05",
      "i-v6-d5-c0p025",
      "i-v6-d5-c0p0125",
    ]);
    expect(rosterSet("i")).toHaveLength(30);
    expect(rosterSet("ii").map((run) => run.id)).toEqual([
      "ii-c025-plain",
      "ii-c025-accelerated",
      "ii-c0125-plain",
      "ii-c0125-accelerated",
      "ii-c00625-plain",
      "ii-c00625-accelerated",
    ]);
    expect(rosterSet("mutations").map((run) => run.id)).toEqual([
      "i-v6-d5-step1p1",
      "i-v6-d15-step1p1",
      "i-v6-m15-step1p1",
      "i-v6-m15-farfield-off",
      "i-v7-d5-step1p1",
      "i-v7-d15-step1p1",
      "i-v7-m15-step1p1",
      "i-v7-m15-farfield-off",
      "ii-c025-stop-1e-6",
      "ii-c0125-stop-1e-6",
      "ii-c00625-stop-1e-6",
    ]);
    expect(expectedModes(runSpec("i-v7-m15-event"))).toEqual(EVENT_MODES);
    expect(expectedModes(runSpec("ii-c0125-stop-1e-6"))).toEqual(ACCELERATED_MODES);
    expect(expectedModes(runSpec("iv-s6-on"))).toEqual(COMPLETION_MODES);
    expect(runSpec("i-v6-m15-c0p0125").fields).toBe("topology");
    expect(runSpec("i-v6-m15-c0p1").fields).toBe("none");
    expect(runSpec("ii-c025-plain").fields).toBe("all");
  });

  it("holds the registered binary64 values and builds options without an explicit fill-CFL in the event mode", () => {
    expect(binary64Hex(FW26_COMMON.sigmaInfinity)).toBe(FW26_SIGMA_INFINITY_HEX);
    expect(binary64Hex(4.375)).toBe(FW26_CUTOFF_HEX);
    for (const row of FW26_ROWS) expect(binary64Hex(row.switchSeconds)).toBe(row.switchSecondsHex);
    const event = testIOptions(runSpec("i-v6-m15-event") as never);
    expect("cflFill" in event).toBe(false);
    expect(event.steppingMode).toBe("event");
    expect(testIOptions(runSpec("i-v7-d5-c0p05") as never).cflFill).toBe(0.05);
    expect("cflFill" in fw26SolverOptions("c00625", { cutoffSeconds: 4.375, event: true })).toBe(false);
    expect(fw26SolverOptions("c00625").cflFill).toBe(0.00625);
  });

  it("checks every restored control against the roster's, by name", () => {
    const expected: ExpectedControls = {
      surfacePolicy: "aggregate-hv-g1h1-v6",
      farField: "monopole-matched",
      domain: "hexPrism",
      dimsN: 64,
      tempC: -4.5,
      sigmaInfinity: 0.003375,
      sigmaInfinityDecimalPlaces: null,
      dxUm: 0.35,
      pressurePa: 101325,
      paramSet: "M1",
      cflFill: 0.025,
      relaxTol: 1e-9,
      divTol: 1e-7,
      relaxMaxSweeps: 200000,
      rngSeed: 1,
      noiseEpsilon: 0,
      experimentalBasalWidthCells: 3,
      historyMode: "early-only",
      cutoffSeconds: 4.375,
    };
    const solver: PublicControls = {
      surfacePolicy: "aggregate-hv-g1h1-v6",
      farField: "monopole-matched",
      domain: "hexPrism",
      dims: { nx: 64, ny: 64, nz: 64 },
      center: [32, 32, 32],
      tempC: -4.5,
      sigmaInfinity: 0.003375,
      dxM: 0.35 * 1e-6,
      pressurePa: 101325,
      paramSet: "M1",
      cflFill: 0.025,
      relaxTol: 1e-9,
      divTol: 1e-7,
      relaxMaxSweeps: 200000,
      rngSeed: 1,
      noiseEpsilon: 0,
      experimentalFacetDips: undefined,
      experimentalHoleFilling: undefined,
      experimentalBasalWidthCells: 3,
      experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds: 4.375 },
    };
    expect(controlProblems(solver, expected)).toEqual([]);
    expect(controlProblems({ ...solver, cflFill: 0.0125, center: [32, 32, 31] }, expected)).toEqual([
      "center[2] 31 differs from the roster's 32",
      "cflFill 0.0125 differs from the roster's 0.025",
    ]);
  });

  it("plans each set with its flags, event runs before their defaults, and refuses a flag a set does not take", () => {
    const i = rosterPlan(parseRosterArguments(["--set", "i", "--n", "10", "--out", "runs", "--concurrency", "12"]), () => false);
    expect(i.tasks).toHaveLength(30);
    expect(i.tasks[0].args).toEqual(["verification/oracle-modes/main.ts", "run", "i-v6-d5-event", "--out", "runs", "--n", "10"]);
    expect(i.tasks[1]).toEqual({
      id: "i-v6-d5-c0p1",
      args: ["verification/oracle-modes/main.ts", "run", "i-v6-d5-c0p1", "--out", "runs"],
      dependsOn: ["i-v6-d5-event"],
    });
    const mutations = rosterPlan(parseRosterArguments(["--set", "mutations", "--inputs", "in", "--out", "runs", "--concurrency", "8"]), () => false);
    expect(mutations.tasks.find((task) => task.id === "i-v7-m15-farfield-off")?.args).toEqual([
      "verification/oracle-modes/main.ts",
      "run",
      "i-v7-m15-farfield-off",
      "--out",
      "runs",
      "--mutation",
      "far-field-off",
    ]);
    expect(mutations.tasks.find((task) => task.id === "ii-c025-stop-1e-6")?.args).toContain("--inputs");
    const iii = rosterPlan(parseRosterArguments(["--set", "iii", "--inputs", "in", "--out", "runs", "--wall-cap-hours", "12"]), (id) => id === "iii-c025");
    expect(iii.tasks.map((task) => task.id)).toEqual(["iii-4p375", "iii-c0125", "iii-c00625"]);
    expect(iii.tasks[0].args.slice(-2)).toEqual(["--wall-cap-hours", "12"]);
    expect(() => parseRosterArguments(["--set", "ii", "--out", "runs"])).toThrow(/needs --inputs/);
    expect(() => parseRosterArguments(["--set", "ii", "--inputs", "in", "--out", "runs", "--n", "8"])).toThrow(/--n belongs to --set i/);
    expect(() => parseRosterArguments(["--set", "iii", "--inputs", "in", "--out", "runs"])).toThrow(/needs --wall-cap-hours/);
    expect(() => parseRosterArguments(["--set", "i", "--out", "runs", "--concurrency", "13"])).toThrow(/at most 12/);
    expect(() => parseRosterArguments(["--set", "v", "--out", "runs"])).toThrow(/--set must be one of/);
    expect(() => parseRosterArguments(["--set", "i", "--out", "runs", "--fast"])).toThrow(/unknown flag --fast/);
  });
});

// ---------------------------------------------------------------------------------------------
// Test (iv)'s restored controls: sigmaInfinity at the ex18 roster's own 14 decimal places. These
// cases read the committed ex18 roster (evidence/, never out/), whose sigmaInfinityMethod is the
// rule's source; the restored controls are written out here, not built from the roster.

interface Ex18Roster {
  readonly rows: readonly Record<string, unknown>[];
  readonly sigmaInfinityMethod: string;
}

function readEx18Roster(): Ex18Roster {
  const path = new URL("../../evidence/hil-exploration-2026-11-18/registered-roster.json", import.meta.url);
  return JSON.parse(readFileSync(path, "utf8")) as Ex18Roster;
}

function ex18RosterRow(roster: Ex18Roster, tag: Ex18RowTag): Record<string, unknown> {
  const id = ex18Row(tag).rowId;
  const row = roster.rows.find((candidate) => candidate.id === id);
  if (row === undefined) throw new Error(`the ex18 roster lacks ${id}`);
  return row;
}

/** A restored ex18 solver's controls: v6, monopole-matched, 202650 Pa, N64, M1, width 3 early-only, cflFill 0.0125. */
function ex18Restored(tempC: number, sigmaInfinity: number, cutoffSeconds: number): PublicControls {
  return {
    surfacePolicy: "aggregate-hv-g1h1-v6",
    farField: "monopole-matched",
    domain: "hexPrism",
    dims: { nx: 64, ny: 64, nz: 64 },
    center: [32, 32, 32],
    tempC,
    sigmaInfinity,
    dxM: 0.35 * 1e-6,
    pressurePa: 202650,
    paramSet: "M1",
    cflFill: 0.0125,
    relaxTol: 1e-9,
    divTol: 1e-7,
    relaxMaxSweeps: 200000,
    rngSeed: 1,
    noiseEpsilon: 0,
    experimentalFacetDips: undefined,
    experimentalHoleFilling: undefined,
    experimentalBasalWidthCells: 3,
    experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds },
  };
}

/** A restored fw26 c025 solver's controls: the same but -4.5 C, 101325 Pa, cflFill 0.025, cutoff 4.375 s. */
function fw26Restored(sigmaInfinity: number): PublicControls {
  return { ...ex18Restored(-4.5, sigmaInfinity, 4.375), pressurePa: 101325, cflFill: 0.025 };
}

describe("cases.ts, test (iv): a restored sigmaInfinity at the ex18 roster's 14 decimal places", () => {
  it("takes the decimal count from the committed roster's own sigmaInfinityMethod, and gives fw26 none", () => {
    const roster = readEx18Roster();
    expect(roster.sigmaInfinityMethod).toContain("compare at14decimal places");
    expect(EX18_SIGMA_INFINITY_DECIMAL_PLACES).toBe(14);
    for (const row of EX18_ROWS) {
      expect(ex18ExpectedControls(ex18RosterRow(roster, row.tag)).sigmaInfinityDecimalPlaces).toBe(EX18_SIGMA_INFINITY_DECIMAL_PLACES);
    }
    for (const row of FW26_ROWS) expect(fw26ExpectedControls(fw26RosterRow(row.tag)).sigmaInfinityDecimalPlaces).toBe(null);
  });

  it("(a) accepts the discovery runner's binary64 products that the s12 and s6 checkpoints carry", () => {
    // phase6SigmaWaterFromTable(-5) is 0.05; times 0.05 and 0.1 it lands one ulp above the roster's decimals.
    expect([0.05 * 0.05, 0.05 * 0.1]).toEqual([0.0025000000000000005, 0.005000000000000001]);
    expect(0.0025000000000000005).not.toBe(0.0025);
    expect(0.005000000000000001).not.toBe(0.005);
    const roster = readEx18Roster();
    const s12 = ex18ExpectedControls(ex18RosterRow(roster, "s12"));
    const s6 = ex18ExpectedControls(ex18RosterRow(roster, "s6"));
    expect([s12.sigmaInfinity, s6.sigmaInfinity]).toEqual([0.0025, 0.005]);
    expect(controlProblems(ex18Restored(-5, 0.0025000000000000005, 12), s12)).toEqual([]);
    expect(controlProblems(ex18Restored(-5, 0.005000000000000001, 6), s6)).toEqual([]);
    // s16's product, 0.045 * 0.05, equals its roster value bit for bit.
    const s16 = ex18ExpectedControls(ex18RosterRow(roster, "s16"));
    expect(controlProblems(ex18Restored(-4.5, 0.045 * 0.05, 16), s16)).toEqual([]);
  });

  it("(b) refuses an ex18 value that differs at the 13th or 14th decimal place, by name", () => {
    const s12 = ex18ExpectedControls(ex18RosterRow(readEx18Roster(), "s12"));
    for (const restored of [0.00250000000001, 0.0025000000001]) {
      const problems = controlProblems(ex18Restored(-5, restored, 12), s12);
      expect(problems).toHaveLength(1);
      expect(problems[0]).toMatch(/^sigmaInfinity /);
    }
  });

  it("(c) still compares every fw26 control and every other ex18 control bit for bit", () => {
    const fw26 = fw26ExpectedControls(fw26RosterRow("c025"));
    expect(controlProblems(fw26Restored(0.003375), fw26)).toEqual([]);
    // One ulp above 0.003375 agrees with it at 14 decimal places, and is still refused.
    expect((0.0033750000000000004).toFixed(14)).toBe((0.003375).toFixed(14));
    expect(controlProblems(fw26Restored(0.0033750000000000004), fw26)).toEqual([
      "sigmaInfinity 0.0033750000000000004 differs from the roster's 0.003375",
    ]);
    const s12 = ex18ExpectedControls(ex18RosterRow(readEx18Roster(), "s12"));
    expect(controlProblems(ex18Restored(-5.000000000000001, 0.0025000000000000005, 12.000000000000002), s12)).toEqual([
      "tempC -5.000000000000001 differs from the roster's -5",
      "experimentalBasalWidthHistory.cutoffSeconds 12.000000000000002 differs from the roster's 12",
    ]);
  });

  it("(d) names sigmaInfinity and both values in the problem", () => {
    const s12 = ex18ExpectedControls(ex18RosterRow(readEx18Roster(), "s12"));
    expect(controlProblems(ex18Restored(-5, 0.00250000000001, 12), s12)).toEqual([
      "sigmaInfinity 0.00250000000001 differs from the roster's 0.0025 at 14 decimal places",
    ]);
    expect(controlProblems(ex18Restored(-5, 0.0025000000001, 12), s12)).toEqual([
      "sigmaInfinity 0.0025000000001 differs from the roster's 0.0025 at 14 decimal places",
    ]);
  });
});

// ---------------------------------------------------------------------------------------------
// The stop rules, and one short real trajectory per mode at 16 cubed.

describe("trajectory.ts: stop rules", () => {
  const step = (tracker: GroupTracker, rule: StopRule, time: number, attached: number[], cycles = 1, tick = 1): boolean => {
    tracker.add(time, attached);
    return stopRuleMet(rule, tracker, { simTimeSeconds: time, tick }, cycles);
  };

  it("stops an event run at the first update past T_N, zero-time updates joining their group", () => {
    const tracker = new GroupTracker();
    const rule: StopRule = { kind: "groups", groups: 2 };
    expect(step(tracker, rule, 1, [1])).toBe(false);
    expect(step(tracker, rule, 1, [2])).toBe(false);
    expect(step(tracker, rule, 2, [3])).toBe(false);
    expect(step(tracker, rule, 2, [])).toBe(false);
    expect(step(tracker, rule, 3, [])).toBe(true);
    expect(tracker.groups.map((group) => group.cells)).toEqual([[1, 2], [3]]);
  });

  it("stops at the post-switch groups, a landing kept pre-switch, and with a union on its completion or an outside cell", () => {
    const rule: StopRule = { kind: "post-switch-groups", cutoffSeconds: 1, groups: 2, union: null, maximumExtraGroups: 2 };
    const plain = new GroupTracker();
    expect(step(plain, rule, 1, [1])).toBe(false);
    expect(step(plain, rule, 1.5, [2])).toBe(false);
    expect(step(plain, rule, 2, [3])).toBe(false);
    expect(step(plain, rule, 2.5, [])).toBe(true);
    const withUnion = { ...rule, union: [2, 3, 4] };
    const union = new GroupTracker();
    for (const [time, cells] of [[1, [1]], [1.5, [2]], [2, [3]], [2.5, [4]]] as const) expect(step(union, withUnion, time, [...cells])).toBe(false);
    expect(step(union, withUnion, 3, [])).toBe(true);
    const outside = new GroupTracker();
    for (const [time, cells] of [[1.5, [2]], [2, [9]]] as const) expect(step(outside, withUnion, time, [...cells])).toBe(false);
    expect(step(outside, withUnion, 2.5, [])).toBe(true);
    const capped = new GroupTracker();
    for (const [time, cells] of [[1.5, [2]], [2, [3]], [2.5, []], [3, []]] as const) step(capped, withUnion, time, [...cells]);
    expect(step(capped, { ...withUnion, maximumExtraGroups: 0 }, 3.5, [])).toBe(true);
  });

  it("stops a default run at 1.5 T_N, a window at its tick and a replay after its cycles", () => {
    const tracker = new GroupTracker();
    expect(stopRuleMet({ kind: "default-time", untilSeconds: 4.5 }, tracker, { simTimeSeconds: 4.49, tick: 1 }, 1)).toBe(false);
    expect(stopRuleMet({ kind: "default-time", untilSeconds: 4.5 }, tracker, { simTimeSeconds: 4.5, tick: 1 }, 1)).toBe(true);
    expect(stopRuleMet({ kind: "through-tick", tick: 221 }, tracker, { simTimeSeconds: 0, tick: 220 }, 1)).toBe(false);
    expect(stopRuleMet({ kind: "through-tick", tick: 221 }, tracker, { simTimeSeconds: 0, tick: 221 }, 1)).toBe(true);
    expect(stopRuleMet({ kind: "cycles", count: 2 }, tracker, { simTimeSeconds: 0, tick: 0 }, 1)).toBe(false);
    expect(stopRuleMet({ kind: "cycles", count: 2 }, tracker, { simTimeSeconds: 0, tick: 0 }, 2)).toBe(true);
  });
});

const n16 = { nx: 16, ny: 16, nz: 16 } as const;
const c16 = domainCenter(n16);
const seed16 = {
  surfacePolicy: "aggregate-hv-g1h1-v6",
  dims: n16,
  center: c16,
  tempC: -5,
  sigmaInfinity: 0.025,
  dxUm: 0.35,
  pressurePa: 101325,
  paramSet: "CAK_A1",
  relaxTol: 1e-8,
  divTol: 1e-6,
  relaxMaxSweeps: 200000,
  rngSeed: 1,
  noiseEpsilon: 0,
  domain: "hexPrism",
  farField: "dirichlet",
  seedRadius: 2,
  seedThickness: 1,
} as const;

function memoryFields(): { readonly stored: Map<string, Float64Array>; readonly store: (tick: number, field: Float64Array) => FieldReference } {
  const stored = new Map<string, Float64Array>();
  return {
    stored,
    store: (tick, field) => {
      const file = `field-${tick}`;
      stored.set(file, field);
      return { file, sha256: "memory" };
    },
  };
}

function consistent(result: TrajectoryRecord): void {
  expect(validateRecord(JSON.parse(JSON.stringify(result)), result.id)).toEqual(result);
  let fill = 0;
  let previousTick = result.start.tick;
  for (const entry of result.updates) {
    expect(entry.tick).toBe(previousTick + 1);
    previousTick = entry.tick;
    expect(entry.fillStepSeconds).toBe(entry.surface?.deltaTimeSeconds);
    expect(entry.ledgers.fillIncrement).toBe(entry.ledgers.fillLedger - fill);
    fill = entry.ledgers.fillLedger;
    expect(entry.relaxation.converged).toBe(true);
  }
}

describe("trajectory.ts: one short real trajectory per mode at 16 cubed", () => {
  it("records the default stepping, its fields at each attachment and the final update", () => {
    const fields = memoryFields();
    const solver = new LKSolver({ ...seed16, cflFill: 0.1 });
    let clock = 0;
    const result = runTrajectory(solver, {
      id: "unit-default",
      test: "unit",
      mutation: null,
      stopRule: { kind: "groups", groups: 2 },
      fields: "topology",
      storeField: fields.store,
      clock: () => (clock += 5),
    });
    consistent(result);
    expect({ steppingMode: result.steppingMode, relaxationMode: result.relaxationMode, boundaryZeroCrossing: result.boundaryZeroCrossing }).toEqual(DEFAULT_MODES);
    expect(result.cflFill).toBe(0.1);
    expect([result.zeroTimeTopologyUpdates, result.farFieldUpdates, result.zeroCrossingCompletions]).toEqual([0, 0, 0]);
    expect(result.stop.reason).toBe("stop-rule");
    expect(result.start.attached).toHaveLength(19);
    expect(result.updates.every((entry) => entry.updateKind === "fill-cfl" && entry.relaxationWallMilliseconds === 5)).toBe(true);
    const groups = groupsOf(result);
    expect(groups.length).toBeGreaterThanOrEqual(2);
    expect(result.updates.at(-1)!.simTimeSeconds).toBeGreaterThan(groups[1].time);
    const keptAt = result.updates.filter((entry) => entry.field !== null).map((entry) => entry.tick);
    const attachedAt = result.updates.filter((entry) => entry.attached.length > 0).map((entry) => entry.tick);
    expect(keptAt).toEqual([...new Set([...attachedAt, result.updates.at(-1)!.tick])].sort((left, right) => left - right));
    expect(fields.stored.get(`field-${keptAt[0]}`)?.length).toBe(16 ** 3);
    expect(isD6hInvariantSet(groups[0].cells, n16, c16)).toBe(true);
  });

  it("records the event mode on a monopole shell: kinds, counts, staged rates and completion clipping", () => {
    const solver = new LKSolver({ ...seed16, tempC: -15, sigmaInfinity: 0.01, farField: "monopole-matched", steppingMode: "event" });
    const result = runTrajectory(solver, { id: "unit-event", test: "unit", mutation: null, stopRule: { kind: "groups", groups: 2 }, fields: "none" });
    consistent(result);
    expect(result.steppingMode).toBe("event");
    expect(result.cflFill).toBe("not-applicable");
    const kinds = result.updates.map((entry) => entry.updateKind) as LKUpdateKind[];
    expect(kinds.every((kind) => kind === "topology" || kind === "far-field" || kind === "step")).toBe(true);
    expect(result.farFieldUpdates).toBe(kinds.filter((kind) => kind === "far-field").length);
    expect(result.zeroTimeTopologyUpdates).toBe(kinds.filter((kind) => kind === "topology").length);
    expect(result.farFieldUpdates).toBeGreaterThan(0);
    expect(result.updates.every((entry) => entry.stagedVolumeRateM3PerS !== null && entry.shellTargetDifference !== null || entry.updateKind === "topology")).toBe(true);
    for (const entry of result.updates) {
      if (entry.updateKind === "step") {
        expect(entry.maxCompletionClipping as number).toBeLessThanOrEqual(8 * Number.EPSILON);
        expect(entry.simTimeAdvanceSeconds).toBeGreaterThan(0);
      } else {
        expect(entry.maxCompletionClipping).toBe(null);
        expect(entry.fillStepSeconds).toBe(0);
      }
    }
    expect(isD6hInvariantSet(groupsOf(result)[0].cells, n16, c16)).toBe(true);
    expect(result.stop.reason).toBe("stop-rule");
  });

  it("records accelerated relaxation: its extrapolations, restarts and the dual criterion", () => {
    const solver = new LKSolver({ ...seed16, cflFill: 0.1, relaxationMode: "accelerated" });
    const result = runTrajectory(solver, { id: "unit-accelerated", test: "unit", mutation: null, stopRule: { kind: "cycles", count: 2 }, fields: "none" });
    consistent(result);
    expect({ steppingMode: result.steppingMode, relaxationMode: result.relaxationMode, boundaryZeroCrossing: result.boundaryZeroCrossing }).toEqual(ACCELERATED_MODES);
    expect(result.updates).toHaveLength(2);
    expect(result.updates[0].lastRelaxation.extrapolations).toBeGreaterThan(0);
    expect(convergenceProblems({ ...result, conditions: { ...result.conditions, relaxTol: 1e-8, divTol: 1e-6 } })).toEqual([]);
  });

  it("rebuilds R-iv1's checks outside the solver: symmetry, field orbits and the ledger identity", () => {
    const solver = new LKSolver({ ...seed16, cflFill: 0.1, boundaryZeroCrossing: "complete" });
    // A basal [01] pixel above the seed's centre, whose coefficient is positive.
    const cell = idx(n16, c16[0], c16[1], c16[2] + 1);
    const result = runTrajectory(solver, {
      id: "unit-checks",
      test: "unit",
      mutation: null,
      stopRule: { kind: "cycles", count: 2 },
      fields: "none",
      ivChecks: { cell, demandParamSet: "CAK_A1" },
    });
    consistent(result);
    expect(result.boundaryZeroCrossing).toBe("complete");
    for (const entry of result.updates) {
      const checks = entry.checks!;
      expect(checks.symmetryError).toBe(0);
      expect(checks.attachedBatchD6h).toBe(true);
      expect(checks.fieldOrbitBreaks).toBe(0);
      const placed = entry.ledgers.fillIncrement + entry.ledgers.saturationClippedIncrement;
      expect(checks.demandRecomputed).toBeGreaterThan(0);
      expect(Math.abs(placed - checks.demandRecomputed) / checks.demandRecomputed).toBeLessThanOrEqual(1e-8);
    }
    expect(result.updates[0].checks!.failingCellPair?.alphaHKBoundary).toBeGreaterThan(0);
    // A coefficient for another parameter set misses the identity, so the check can fail.
    const other = runTrajectory(new LKSolver({ ...seed16, cflFill: 0.1 }), {
      id: "unit-checks-other",
      test: "unit",
      mutation: null,
      stopRule: { kind: "cycles", count: 1 },
      fields: "none",
      ivChecks: { cell, demandParamSet: "M1" },
    });
    const entry = other.updates[0];
    const placed = entry.ledgers.fillIncrement + entry.ledgers.saturationClippedIncrement;
    expect(Math.abs(placed - entry.checks!.demandRecomputed) / placed).toBeGreaterThan(1e-8);
  });

  it("writes an event record's fill-CFL field as not applicable, and a default record's as its number (N2)", () => {
    // The event mode never reads the field; its unread constructor default (0.1) must not be recorded.
    expect(solverConditions(new LKSolver({ ...seed16, steppingMode: "event" })).cflFillField).toBe("not-applicable");
    expect(solverConditions(new LKSolver({ ...seed16, cflFill: 0.05 })).cflFillField).toBe(0.05);
  });
});

// ---------------------------------------------------------------------------------------------
// The table assembled from a constructed bundle of every registered run, the inputs receipt, the
// three archives, the construction check and the 34-row rerun (author check D4), and the author
// check's fixes on constructed records: (ii)'s readings on complete windows only (D1), the (iii)
// construction gate and its coverage (D2, D3), stale mutants (N3), one N across (i) (N4), an event
// run ended by a named stop (N5) and quoted commands (N7).

/** Cells 1001 to 1010 attach one per cycle at cycles 1 to 10 of every constructed fw26 history. */
const EARLY_CELLS = 10;
const CLAUSE_FIELD = new Float64Array(4).fill(0.0019);

function caseConditions(policy: PolicyTag, tag: TestICaseTag): SolverConditions {
  const testCase = TEST_I_CASES.find((candidate) => candidate.tag === tag)!;
  return { ...CONDITIONS, surfacePolicy: POLICY_NAMES[policy], farField: testCase.farField, tempC: testCase.tempC };
}

/** EVENT_UPDATES with a field on the first update, where the monopole clause reads the event run. */
function caseEventUpdates(field: FieldReference, change: Partial<UpdateRecord> = {}): UpdateRecord[] {
  return EVENT_UPDATES.map((entry, position) => (position === 0 ? { ...entry, field, ...change } : entry));
}

/** One case's default run: defaultRun's, but m15 at 0.0125 holds the start set ten updates (R-i4). */
function caseDefault(policy: PolicyTag, tag: TestICaseTag, arm: TestIDefaultArm, store: ReturnType<typeof fieldStore>): TrajectoryRecord {
  const id = testIRunId(policy, tag, arm);
  const conditions = caseConditions(policy, tag);
  if (tag !== "m15" || arm !== "c0p0125") return { ...defaultRun(arm), id, conditions };
  const updates: UpdateRecord[] = [];
  for (let tick = 1; tick <= 9; tick++) updates.push(update(tick, 0.1 * tick, []));
  updates.push(update(10, 1.01, [101, 102, 103], { field: store.put(`${id}-10`, CLAUSE_FIELD) }));
  updates.push(update(11, 2.01, [201]), update(12, 3.01, [301]), update(13, 4.6, []));
  return record(id, DEFAULT_MODES, updates, { conditions, stopRule: { kind: "default-time", untilSeconds: 4.5 } });
}

/** The 38 (i) records: each case's event run, its four defaults and its mutated event runs. */
function testIRecords(store: ReturnType<typeof fieldStore>): Map<string, TrajectoryRecord> {
  const records = new Map<string, TrajectoryRecord>();
  const add = (entry: TrajectoryRecord): void => {
    records.set(entry.id, entry);
  };
  for (const policy of ["v6", "v7"] as const) {
    for (const { tag } of TEST_I_CASES) {
      const conditions = caseConditions(policy, tag);
      const field = store.put(`${policy}-${tag}-event-1`, CLAUSE_FIELD);
      add(record(testIRunId(policy, tag, "event"), EVENT_MODES, caseEventUpdates(field), { conditions }));
      for (const { arm } of TEST_I_DEFAULT_ARMS) add(caseDefault(policy, tag, arm, store));
      add(
        record(testIRunId(policy, tag, "step1p1"), EVENT_MODES, caseEventUpdates(field, { maxCompletionClipping: 1e-3 }), {
          conditions,
          mutation: MUTATION_STAMP("step-x1p1"),
        }),
      );
      if (tag === "m15") {
        add(
          record(testIRunId(policy, tag, "farfield-off"), EVENT_MODES, caseEventUpdates(field, { shellTargetDifference: 3e-9 }), {
            conditions,
            mutation: MUTATION_STAMP("far-field-off"),
          }),
        );
      }
    }
  }
  return records;
}

const historyCache = new Map<Fw26RowTag, UpdateRecord[]>();

/** A constructed fw26 history through U2 + 1 = S + 3: cells 1001 to 1010 first, 501 at S + 2, 502 at S + 3. */
function rowHistory(row: Fw26Row): UpdateRecord[] {
  const cached = historyCache.get(row.tag);
  if (cached !== undefined) return cached;
  const updates: UpdateRecord[] = [];
  for (let tick = 1; tick <= row.pauseTick + 3; tick++) {
    const attached = tick <= EARLY_CELLS ? [1000 + tick] : tick === row.pauseTick + 2 ? [501] : tick === row.pauseTick + 3 ? [502] : [];
    updates.push(update(tick, 0.5 * tick, attached, { step: 0.5, relaxation: report({ sweeps: 20 }) }));
  }
  historyCache.set(row.tag, updates);
  return updates;
}

/**
 * One (ii) arm over the window S + 1 to S + 3: the plain arm is the history (20 sweeps, 1 ms per
 * relaxation); the accelerated arms take 1 sweep and 0.2 ms with one extrapolation, and their fields
 * differ from plain by `offset`; the stop-1e-6 arm's first report fails the unmutated criterion.
 */
function iiArm(row: Fw26Row, arm: "plain" | "accelerated" | "stop-1e-6", store: ReturnType<typeof fieldStore>, offset = 3e-9): TrajectoryRecord {
  const id = testIIRunId(row.tag, arm);
  const updates = rowHistory(row)
    .filter((entry) => entry.tick > row.pauseTick)
    .map((entry, position): UpdateRecord => {
      const field = new Float64Array(4).fill(0.003);
      if (arm !== "plain") field[1] += offset;
      const kept = { ...entry, field: store.put(`${id}-${entry.tick}`, field) };
      if (arm === "plain") return kept;
      return {
        ...kept,
        relaxation: report({ sweeps: 1, ...(arm === "stop-1e-6" && position === 0 ? { divergenceResidual: 1e-3 } : {}) }),
        relaxationWallMilliseconds: 0.2,
        lastRelaxation: { ...entry.lastRelaxation, extrapolations: 1, extrapolationMilliseconds: 0.1 },
      };
    });
  return record(id, arm === "plain" ? DEFAULT_MODES : ACCELERATED_MODES, updates, {
    conditions: IIC,
    start: { tick: row.pauseTick, simTimeSeconds: 0.5 * row.pauseTick, attachedCount: 2, attached: [1, 2] },
    stopRule: { kind: "through-tick", tick: row.pauseTick + 3 },
    mutation: arm === "stop-1e-6" ? MUTATION_STAMP("stop-1e-6") : null,
  });
}

/** A (iii) run: ten post-switch groups, cells 1001 to 1010 at 1 to 10 s, then the update past them. */
function iiiRun(id: string): TrajectoryRecord {
  const updates = Array.from({ length: EARLY_CELLS }, (_, position) =>
    update(position + 1, position + 1, [1001 + position], { updateKind: "step" }),
  );
  updates.push(update(EARLY_CELLS + 1, EARLY_CELLS + 1, [], { updateKind: "step" }));
  return record(id, EVENT_MODES, updates, {
    conditions: { ...IIC, experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds: 0.25 } },
    start: { tick: 0, simTimeSeconds: 0, attachedCount: 2, attached: [1, 2] },
    stopRule: { kind: "post-switch-groups", cutoffSeconds: 0.25, groups: 10, union: null, maximumExtraGroups: 10 },
  });
}

/** F31's mapping of the constructed c00625 history: its ten batches stand. */
function earlyMapping(): F31Mapping {
  const batches = Array.from({ length: EARLY_CELLS }, (_, position) => ({
    cycle: position + 1,
    simTimeSeconds: 0.5 * (position + 1),
    deltaTimeSeconds: 0.5,
    postSwitchIndex: position + 1,
    originalCells: [1001 + position],
    cells: [1001 + position],
  }));
  return { switchCycle: 0, tenthCycle: EARLY_CELLS, moves: [], batches, union: batches.map((batch) => batch.cells[0]) };
}

/** One (iv) row's two replays, as ivRuns builds s16's. */
function ivPair(row: Ex18Row): TrajectoryRecord[] {
  const checks = {
    fieldOrbitBreaks: 0,
    symmetryError: 0,
    attachedBatchD6h: true,
    demandRecomputed: 0.25,
    failingCellPair: { alphaHKBoundary: 1, sigmaBoundary: 0, sigmaOpp: 1e-323 },
  };
  const ledgers = { ...update(1, 1).ledgers, fillIncrement: 0.2, saturationClippedIncrement: 0.05 };
  const start = { tick: row.tick, simTimeSeconds: 31.6, attachedCount: 9, attached: [] };
  return [
    record(`iv-${row.tag}-off`, DEFAULT_MODES, [], { start, stop: { reason: "error", detail: "test", error: ex18ExpectedThrow(row) } }),
    record(
      `iv-${row.tag}-on`,
      COMPLETION_MODES,
      [update(row.tick + 1, 31.7, [], { checks, ledgers }), update(row.tick + 2, 31.8, [], { checks, ledgers })],
      { start, stopRule: { kind: "cycles", count: 2 } },
    ),
  ];
}

/** The construction check's record: the c00625 history's first two cycles, through its second nonempty update. */
function constructionRecord(change: Partial<TrajectoryRecord> = {}): TrajectoryRecord {
  return record("construction-c00625", DEFAULT_MODES, rowHistory(fw26Row("c00625")).slice(0, 2), {
    start: { tick: 0, simTimeSeconds: 0, attachedCount: 2, attached: [1, 2] },
    stopRule: { kind: "through-tick", tick: 2 },
    ...change,
  });
}

const KNOWN_ANSWER_COMMITTED = { schema: "s", id: "k1", totals: { a: 1 }, relaxation: { calls: 4, totalSweeps: 9 }, run: { wallSeconds: 2, resumedAtSweeps: [] } };
const KNOWN_ANSWER_RERUN = {
  ...KNOWN_ANSWER_COMMITTED,
  run: { wallSeconds: 3, resumedAtSweeps: [], boundaryZeroCrossing: "complete", zeroCrossingCompletions: 0 },
};

interface ConstructedBundle extends TableBundle {
  readonly records: Map<string, TrajectoryRecord>;
  readonly store: ReturnType<typeof fieldStore>;
}

/** Every registered run passing its test, with the inputs, archives, construction check and rerun. */
function tableBundle(): ConstructedBundle {
  const store = fieldStore();
  const records = testIRecords(store);
  for (const row of FW26_ROWS) {
    for (const arm of ["plain", "accelerated", "stop-1e-6"] as const) records.set(testIIRunId(row.tag, arm), iiArm(row, arm, store));
  }
  for (const id of ["iii-4p375", ...FW26_ROWS.map((row) => `iii-${row.tag}`)]) records.set(id, iiiRun(id));
  for (const row of EX18_ROWS) for (const entry of ivPair(row)) records.set(entry.id, entry);
  const inputs = {
    fw26: {
      rows: FW26_ROWS.map((row) => ({ tag: row.tag, id: row.id, pauseTick: row.pauseTick, u2: row.pauseTick + 2, tenthPostSwitchCycle: EARLY_CELLS })),
      c00625BatchCheck: { ninePostSwitchBatchSizes: [1, 1, 1, 1, 1, 1, 1, 1, 1], firstNineMatch: true, tenthMatchesLateral24: true, passed: true },
      f31Mapping: earlyMapping(),
    },
    passed: true,
    problems: [],
  } as unknown as InputsReceipt;
  return {
    records,
    store,
    inputs,
    archives: { c025: rowHistory(fw26Row("c025")).map(archiveLine), c0125: rowHistory(fw26Row("c0125")).map(archiveLine), c00625: rowHistory(fw26Row("c00625")).map(archiveLine) },
    construction: constructionRecord(),
    knownAnswer: {
      rerunRows: new Map([["k1", KNOWN_ANSWER_RERUN]]),
      committedRows: new Map([["k1", KNOWN_ANSWER_COMMITTED]]),
      rerunTable: { schema: "t", rows: [{ id: "k1", wallSeconds: 3, error: 0.01 }], gateG2: { verdict: "pass" } },
      committedTable: { schema: "t", rows: [{ id: "k1", wallSeconds: 2, error: 0.01 }], gateG2: { verdict: "pass" } },
    },
    fieldLoader: store.loader,
  };
}

/** The table of the constructed bundle after `change` edits its records, with any other part replaced. */
function assembleWith(
  change: (records: Map<string, TrajectoryRecord>, bundle: ConstructedBundle) => void = () => undefined,
  replace: Partial<TableBundle> = {},
): OracleModesTable {
  const bundle = tableBundle();
  change(bundle.records, bundle);
  return assembleOracleModesTable({ ...bundle, ...replace });
}

function markOf(table: OracleModesTable, id: string): ForecastMark {
  const found = table.forecasts.find((entry) => entry.id === id);
  if (found === undefined) throw new Error(`the table has no mark ${id}`);
  return found;
}

describe("compare.ts: the table assembled from a constructed bundle (author check D4)", () => {
  it("assembles every registered run into a table whose tests pass and whose marks all hit", () => {
    const bundle = tableBundle();
    expect(REGISTERED_RUNS.every((run) => bundle.records.has(run.id))).toBe(true);
    expect(bundle.records.size).toBe(REGISTERED_RUNS.length);
    const table = assembleOracleModesTable(bundle);
    expect(table.testI.cases.map((entry) => entry.problems)).toEqual([[], [], [], [], [], []]);
    expect(table.testII.rows.map((row) => row.problems)).toEqual([[], [], []]);
    expect(table.testII.g3).toMatchObject({ sweepRatio: 20, reading: expect.stringMatching(/^from 3 to under 10/) });
    expect(table.testIII.rows.map((row) => row.problems)).toEqual([[], [], []]);
    expect(table.testIII.c00625Passed).toBe(true);
    expect([table.testI.passed, table.testII.passed, table.testIV.passed, table.construction.passed]).toEqual([true, true, true, true]);
    expect(table.forecasts.map((entry) => `${entry.id} ${entry.outcome}`)).toEqual([
      "F7 hit",
      "F30 hit",
      "F31 hit",
      "F32 hit",
      "F33 hit",
      "F37 hit",
      "F38 hit",
    ]);
    expect(table.records).toHaveLength(REGISTERED_RUNS.length);
  });

  it("labels each mutation insensitive where its cases still pass, and detected where one fails", () => {
    const all = assembleWith();
    expect(all.mutations.map((outcome) => outcome.perCase.length)).toEqual([6, 2, 3]);
    for (const outcome of all.mutations) {
      expect(outcome.perCase.every((entry) => entry.label === "insensitive")).toBe(true);
      expect([outcome.testFailsAsWhole, outcome.meetsRecord]).toEqual([false, false]);
    }
    const detected = assembleWith((records, bundle) => {
      const run = records.get("i-v6-d5-step1p1")!;
      // Group times 10% late: D(0.1)/D(0.0125) falls below 4 in this case only.
      records.set(run.id, { ...run, updates: run.updates.map((entry) => ({ ...entry, simTimeSeconds: entry.simTimeSeconds * 1.1 })) });
      records.set("ii-c025-stop-1e-6", iiArm(fw26Row("c025"), "stop-1e-6", bundle.store, 4e-9));
    });
    const step = detected.mutations.find((outcome) => outcome.name === "step-x1p1")!;
    expect(step.perCase.map((entry) => entry.label)).toEqual(["detected", "insensitive", "insensitive", "insensitive", "insensitive", "insensitive"]);
    expect(step.perCase[0].detail).toMatch(/D\(0\.1\)\/D\(0\.0125\) is .* not at least 4/);
    expect([step.testFailsAsWhole, step.meetsRecord]).toEqual([true, true]);
    const stop = detected.mutations.find((outcome) => outcome.name === "stop-1e-6")!;
    expect(stop.perCase.map((entry) => entry.label)).toEqual(["detected", "insensitive", "insensitive"]);
    expect(stop.perCase[0].detail).toBe("R-ii2 false, R-ii3 true");
    expect([stop.testFailsAsWhole, stop.meetsRecord]).toEqual([true, true]);
    // The unmutated tests still pass: each detection is its mutation's.
    expect([detected.testI.passed, detected.testII.passed]).toEqual([true, true]);
  });

  it("leaves meetsRecord null after a failed execution: a throw, or a mutation that shows no acting", () => {
    const table = assembleWith((records) => {
      const thrown = records.get("i-v7-d15-step1p1")!;
      records.set(thrown.id, { ...thrown, stop: { reason: "error", detail: "test", error: "boom" } });
      const idle = records.get("ii-c0125-stop-1e-6")!;
      records.set(idle.id, { ...idle, updates: idle.updates.map((entry) => ({ ...entry, relaxation: report({ sweeps: 1 }) })) });
    });
    const step = table.mutations.find((outcome) => outcome.name === "step-x1p1")!;
    expect(step.perCase.find((entry) => entry.where === "v7 d15")).toMatchObject({
      label: "failed-execution",
      detail: "i-v7-d15-step1p1 stopped by error: boom",
    });
    expect([step.testFailsAsWhole, step.meetsRecord]).toEqual([null, null]);
    const stop = table.mutations.find((outcome) => outcome.name === "stop-1e-6")!;
    expect(stop.perCase.map((entry) => entry.label)).toEqual(["insensitive", "failed-execution", "insensitive"]);
    expect(stop.perCase[1].detail).toBe("no acting: 0 accepted relaxations fail the unmutated dual criterion");
    expect([stop.testFailsAsWhole, stop.meetsRecord]).toEqual([null, null]);
    expect(table.mutations.find((outcome) => outcome.name === "far-field-off")!.meetsRecord).toBe(false);
  });

  it("marks F30 and F32 hit on passing records, and miss on one failing case or one row's fields", () => {
    const whole = assembleWith();
    expect(markOf(whole, "F30")).toMatchObject({ outcome: "hit", detail: "6 of 6 cases pass" });
    expect(markOf(whole, "F32").outcome).toBe("hit");
    const caseFails = assembleWith((records) => {
      const fine = records.get("i-v7-d5-c0p0125")!;
      records.set(fine.id, { ...defaultRun("c0p0125", 0.03), id: fine.id, conditions: fine.conditions });
    });
    expect(markOf(caseFails, "F30")).toMatchObject({ outcome: "miss", detail: "5 of 6 cases pass" });
    expect(markOf(caseFails, "F32").outcome).toBe("hit");
    const fieldsDiffer = assembleWith((records, bundle) => {
      records.set("ii-c00625-accelerated", iiArm(fw26Row("c00625"), "accelerated", bundle.store, 4e-9));
    });
    expect(fieldsDiffer.testII.rows[2].fields.failingTicks).toEqual([869, 870, 871]);
    expect(markOf(fieldsDiffer, "F32").outcome).toBe("miss");
    // The windows are complete, so G3 is computed and F7 and F37 still read it.
    expect([markOf(fieldsDiffer, "F7").outcome, markOf(fieldsDiffer, "F37").outcome, markOf(fieldsDiffer, "F30").outcome]).toEqual([
      "hit",
      "hit",
      "hit",
    ]);
  });

  it("takes T_N from an event record that reached its N groups by its stop rule, and refuses any other", () => {
    expect(eventGroupTime(eventRun())).toBe(3);
    expect(defaultStopSeconds(eventRun())).toBe(4.5);
    expect(() => eventGroupTime(eventRun({ stopRule: { kind: "groups", groups: 5 } }))).toThrow(
      /^i-v6-d5-event did not reach its 5th group \(i-v6-d5-event stopped by stop-rule\)/,
    );
    expect(() => defaultStopSeconds(eventRun({ stop: { reason: "domain-contact", detail: "test", error: null } }))).toThrow(
      /^i-v6-d5-event did not reach its 3th group \(i-v6-d5-event stopped by domain-contact\)/,
    );
    expect(() => eventGroupTime(defaultRun("c0p1"))).toThrow(/^i-v6-d5-c0p1 has no group stop rule/);
  });
});

describe("compare.ts: the author check's fixes D1 to D3, N3, N4, N5 and N7 on constructed records", () => {
  it("D1: reads G3, F7, F37 and F32 only on complete windows: an accelerated relaxation that threw", () => {
    const table = assembleWith((records) => {
      const accelerated = records.get("ii-c025-accelerated")!;
      records.set(accelerated.id, {
        ...accelerated,
        updates: accelerated.updates.slice(0, 1),
        stop: { reason: "error", detail: "relaxation at tick 219 threw", error: "drift bound exceeded" },
      });
    });
    // Over the partial windows the totals would read 180/7 sweeps and 9/1.4 ms, inside F7's and
    // F37's bands, and the one compared update agrees: none of that may mark.
    expect([markOf(table, "F7").outcome, markOf(table, "F37").outcome, markOf(table, "F32").outcome]).toEqual(["miss", "miss", "miss"]);
    expect(table.testII.g3.computed).toBe(false);
    expect(table.testII.g3).toEqual({
      computed: false,
      reason:
        "not computed: a (ii) window is incomplete (ii-c025-accelerated stopped by error: drift bound exceeded; " +
        "ii-c025-accelerated does not cover cycles 219 to 221)",
    });
    expect(markOf(table, "F7").detail).toMatch(/^not computed: a \(ii\) window is incomplete .*: a miss by F7's rule$/);
    expect(table.testII.rows[0].fields.shortfalls).toEqual(["ii-c025-accelerated has no update at tick 220", "ii-c025-accelerated has no update at tick 221"]);
    expect(table.testII.passed).toBe(false);
  });

  it("D1: aligns R-ii2 by tick and reads a final record without an update as a shortfall, not an error", () => {
    const { plain, accelerated, loader } = arms();
    const noUpdate = (entry: UpdateRecord): UpdateRecord => ({
      ...entry,
      relaxation: report({ converged: false, residual: 2e-9 }),
      surface: null,
      updateKind: null,
      fillStepSeconds: null,
      attached: [],
      field: null,
    });
    const unconverged: TrajectoryRecord = {
      ...accelerated,
      updates: [accelerated.updates[0], noUpdate(accelerated.updates[0])],
      stop: { reason: "unconverged", detail: "relaxation at tick 219 did not converge", error: null },
    };
    const fields = fieldAgreement(plain, unconverged, loader);
    expect(fields.comparedUpdates).toBe(1);
    expect(fields.passed).toBe(false);
    expect(fields.shortfalls).toEqual([
      "ii-c025-accelerated: the relaxation after tick 219 has no update (ii-c025-accelerated stopped by unconverged)",
      "ii-c025-accelerated has no update at tick 220",
      "ii-c025-accelerated has no update at tick 221",
    ]);
    const row = evaluateTestIIRow({ row: ROW, u2: U2, plain, accelerated: unconverged, archive: archiveOf(plain.updates), fieldLoader: loader });
    expect(row.passed).toBe(false);
    expect(row.windowProblems).toEqual([
      "ii-c025-accelerated stopped by unconverged",
      "ii-c025-accelerated does not cover cycles 219 to 221",
    ]);
    // An update that threw leaves the same unadvanced record; the table assembles, G3 not computed.
    const table = assembleWith((records) => {
      const arm = records.get("ii-c0125-accelerated")!;
      records.set(arm.id, {
        ...arm,
        updates: [arm.updates[0], { ...noUpdate(arm.updates[0]), relaxation: arm.updates[0].relaxation }],
        stop: { reason: "error", detail: "update after the relaxation of tick 435 threw", error: "boom" },
      });
    });
    expect(table.testII.g3.computed).toBe(false);
    expect(table.testII.rows[1].fields.shortfalls[0]).toBe(
      "ii-c0125-accelerated: the relaxation after tick 435 has no update (ii-c0125-accelerated stopped by error: boom)",
    );
    expect(markOf(table, "F32").outcome).toBe("miss");
  });

  it("D2: reports (iii), c00625Passed, F31 and F38 as not evaluated when the construction check fails", () => {
    const history = rowHistory(fw26Row("c00625"));
    const differing = constructionRecord({
      updates: [history[0], { ...history[1], simTimeSeconds: history[1].simTimeSeconds * (1 + Number.EPSILON) }],
    });
    const table = assembleWith(() => undefined, { construction: differing });
    expect(table.testIII.c00625Passed).toBe("not-evaluated");
    expect([markOf(table, "F31").outcome, markOf(table, "F38").outcome]).toEqual(["not-evaluated", "not-evaluated"]);
    expect(table.testIII).toMatchObject({ evaluated: false, rows: [], reported: [], f31: null });
    expect(table.testIII.reason).toBe(
      "the construction check did not reproduce the c00625 archive, so (iii) did not start " +
        "(construction-c00625 differs from the archive at 1 of 2 cycles)",
    );
    expect(table.construction).toMatchObject({ passed: false, through: 2, differingCycles: 1 });
    // Everything else is read as before.
    expect([table.testI.passed, table.testII.passed, table.testIV.passed]).toEqual([true, true, true]);
  });

  it("D2: (iii) does not start without a construction check that passed, recomputed from its record", () => {
    const archive = rowHistory(fw26Row("c00625")).map(archiveLine);
    const where = "out/phase10-oracle-modes/check/construction.json";
    expect(() => assertConstructionPassed(null, archive, where)).toThrow(
      "(iii) does not start: there is no construction check at out/phase10-oracle-modes/check/construction.json (run check-construction first)",
    );
    const history = rowHistory(fw26Row("c00625"));
    const differing = constructionRecord({ updates: [history[0], { ...history[1], attached: [] }] });
    expect(() => assertConstructionPassed(JSON.parse(JSON.stringify(differing)), archive, where)).toThrow(
      /^\(iii\) does not start: the construction check at .* did not pass \(construction-c00625 differs from the archive at 1 of 2 cycles\)$/,
    );
    const stopped = constructionRecord({ updates: history.slice(0, 1), stop: { reason: "error", detail: "test", error: "drift" } });
    expect(() => assertConstructionPassed(JSON.parse(JSON.stringify(stopped)), archive, where)).toThrow(/did not pass \(construction-c00625 stopped by error: drift; /);
    expect(() => assertConstructionPassed({ ...constructionRecord(), relaxationMode: "accelerated" }, archive, where)).toThrow(
      /mixes modes outside the named comparisons: the \(iii\) construction check takes default build/,
    );
    const passed = assertConstructionPassed(JSON.parse(JSON.stringify(constructionRecord())), archive, where);
    expect(passed).toMatchObject({ run: "construction-c00625", through: 2, cycles: 2, differingCycles: 0, problems: [], passed: true });
  });

  it("D3: a construction record that matches the archive on a prefix and then stopped does not pass", () => {
    const history = rowHistory(fw26Row("c00625"));
    const archive = history.map(archiveLine);
    const truncated = constructionRecord({ updates: history.slice(0, 1), stop: { reason: "error", detail: "test", error: "drift" } });
    const table = assembleWith(() => undefined, { construction: truncated });
    expect(table.construction.passed).toBe(false);
    expect(table.testIII.c00625Passed).toBe("not-evaluated");
    // Its one cycle equals the archive bit for bit, which alone passed before.
    expect(reproduction(truncated, archive).passed).toBe(true);
    expect(constructionCheck(truncated, archive).problems).toEqual([
      "construction-c00625 stopped by error: drift",
      "construction-c00625 does not cover cycles 1 to 2 (it records 1 updates)",
    ]);
    // Stopped by its stop rule at the wrong tick: the coverage alone fails it.
    const short = constructionRecord({ updates: history.slice(0, 1), stopRule: { kind: "through-tick", tick: 1 } });
    expect(constructionCheck(short, archive)).toMatchObject({
      passed: false,
      problems: ["construction-c00625 does not cover cycles 1 to 2 (it records 1 updates)"],
    });
    expect(constructionCheck(constructionRecord(), archive).passed).toBe(true);
  });

  it("N3: refuses a mutant whose copied sources were not the tracked ones when it was made", () => {
    const tracked = new Map([
      ["lk-solver.ts", "a1"],
      ["operator.ts", "b2"],
    ]);
    const stamp = [
      { path: "solver-cpu/src/lk-solver.ts", sha256Before: "a1", sha256After: "c3" },
      { path: "solver-cpu/src/operator.ts", sha256Before: "b2", sha256After: "b2" },
    ];
    expect(staleMutantProblems(stamp, tracked)).toEqual([]);
    expect(staleMutantProblems([{ ...stamp[0], sha256Before: "a0" }, stamp[1]], tracked)).toEqual([
      "solver-cpu/src/lk-solver.ts has changed since the mutant was made (SHA-256 now a1, then a0)",
    ]);
    expect(staleMutantProblems(stamp, new Map([["lk-solver.ts", "a1"]]))).toEqual(["solver-cpu/src/operator.ts is no longer a tracked solver source"]);
    expect(staleMutantProblems([stamp[1]], tracked)).toEqual(["it has no copy of solver-cpu/src/lk-solver.ts"]);
  });

  it("N4: refuses a table whose (i) event runs ran different N, and reports the one N", () => {
    expect(() =>
      assembleWith((records) => {
        const event = records.get("i-v7-d15-event")!;
        records.set(event.id, { ...event, stopRule: { kind: "groups", groups: 2 } });
      }),
    ).toThrow(/^refusing to assemble the table: the \(i\) event runs do not share one N \(.*i-v7-d15-event N 2, /);
    expect(() =>
      assembleWith((records) => {
        const run = records.get("i-v6-m15-farfield-off")!;
        records.set(run.id, { ...run, stopRule: { kind: "groups", groups: 4 } });
      }),
    ).toThrow(/do not share one N \(.*i-v6-m15-farfield-off N 4/);
    expect(assembleWith().testI.n).toBe(3);
  });

  it("N5: admits the absent defaults of a case whose event run ended by a named stop, and no other absence", () => {
    const stopped = (records: Map<string, TrajectoryRecord>): void => {
      const event = records.get("i-v6-d15-event")!;
      records.set(event.id, { ...event, updates: event.updates.slice(0, 4), stop: { reason: "domain-contact", detail: "test", error: null } });
      for (const { arm } of TEST_I_DEFAULT_ARMS) records.delete(testIRunId("v6", "d15", arm));
    };
    const table = assembleWith(stopped);
    const result = table.testI.cases.find((entry) => entry.policy === "v6" && entry.caseTag === "d15")!;
    expect(result).toMatchObject({ passed: false, absentDefaults: ["c0p1", "c0p05", "c0p025", "c0p0125"], groupTimes: [1, 2], n: 3 });
    expect(result.problems[0]).toBe("not met (event run stopped: domain-contact)");
    expect(table.testI.cases.filter((entry) => entry.passed)).toHaveLength(5);
    expect(markOf(table, "F30")).toMatchObject({ outcome: "miss", detail: "5 of 6 cases pass" });
    const step = table.mutations.find((outcome) => outcome.name === "step-x1p1")!;
    expect(step.perCase.find((entry) => entry.where === "v6 d15")?.label).toBe("not-evaluated");
    expect(step.testFailsAsWhole).toBe(true);
    // Every other absence still refuses: a default whose event run stopped by its rule, a mutated
    // run of the stopped case, a (ii) arm.
    expect(() => assembleWith((records) => void records.delete("i-v6-d5-c0p05"))).toThrow(/: missing run i-v6-d5-c0p05$/);
    expect(() =>
      assembleWith((records) => {
        stopped(records);
        records.delete("i-v6-d15-step1p1");
      }),
    ).toThrow(/: missing run i-v6-d15-step1p1$/);
    expect(() =>
      assembleWith((records) => {
        stopped(records);
        records.delete("ii-c025-plain");
      }),
    ).toThrow(/: missing run ii-c025-plain$/);
  });

  it("N7: records a command with its spaced arguments quoted, as item 10 writes the inputs command", () => {
    const args = [
      "inputs",
      "--fw26",
      "out/restores/hil-front-forecast-2026-11-26",
      "--ex18",
      "out/restores/hil-exploration-2026-11-18",
      "--tar",
      "C:/Program Files/Git/usr/bin/tar.exe",
      "--out",
      "out/phase10-oracle-modes/inputs",
    ];
    expect(commandLine("verification/oracle-modes/main.ts", args)).toBe(
      "node verification/oracle-modes/main.ts inputs --fw26 out/restores/hil-front-forecast-2026-11-26 " +
        '--ex18 out/restores/hil-exploration-2026-11-18 --tar "C:/Program Files/Git/usr/bin/tar.exe" --out out/phase10-oracle-modes/inputs',
    );
    expect(commandLine("x.ts", ["", 'a"b', "plain"])).toBe('node x.ts "" "a\\"b" plain');
  });
});

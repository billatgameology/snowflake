// Numerics verification and development evidence (WP3 protocol of docs/plans/
// phase10-two-month-program-nov30.md, items 5 and 6, registered 2026-12-01 before any WP3 code).
// The rosters of tests (i) to (iv), their registered constants, the option builders, and the
// restatement of the discovery runner's fixed controls and the fw26 rows' options, which the
// construction check of item 6 (iii) holds against the archive. Production kinetics only: no test
// hook and never `testMode` (decision 0063 item 4 is not engaged). Pure module: no Node APIs.

import { domainCenter } from "@vcc/core";
import type {
  LKBoundaryZeroCrossing,
  LKDiscoveryRestoreModes,
  LKRelaxationMode,
  LKSolverOptions,
  LKSteppingMode,
} from "@vcc/solver-cpu";
import { isMutationName, type MutationName } from "./mutations.ts";

export const ORACLE_MODES_LABEL = "numerics verification and development evidence" as const;
export const ORACLE_MODES_CLAIM_BOUNDARY =
  "Numerics verification and development evidence for decision 0065's opt-in modes under the WP3 " +
  "protocol. No validation, habit or gate claim and no default change (decision 0065 item 6); G2 has " +
  "not passed, so G3's ratio opens nothing.";

export type PolicyTag = "v6" | "v7";
export type SurfacePolicyName = "aggregate-hv-g1h1-v6" | "balance-hv-facet-v7";
export const POLICY_NAMES: Readonly<Record<PolicyTag, SurfacePolicyName>> = Object.freeze({
  v6: "aggregate-hv-g1h1-v6",
  v7: "balance-hv-facet-v7",
});
const POLICY_TAGS: readonly PolicyTag[] = ["v6", "v7"];

/** The three selections of decision 0065 a record carries, as one tuple. */
export interface ModeTuple {
  readonly steppingMode: LKSteppingMode;
  readonly relaxationMode: LKRelaxationMode;
  readonly boundaryZeroCrossing: LKBoundaryZeroCrossing;
}
export const DEFAULT_MODES: ModeTuple = Object.freeze({
  steppingMode: "fill-cfl",
  relaxationMode: "plain",
  boundaryZeroCrossing: "throw",
});
export const EVENT_MODES: ModeTuple = Object.freeze({ ...DEFAULT_MODES, steppingMode: "event" });
export const ACCELERATED_MODES: ModeTuple = Object.freeze({ ...DEFAULT_MODES, relaxationMode: "accelerated" });
export const COMPLETION_MODES: ModeTuple = Object.freeze({ ...DEFAULT_MODES, boundaryZeroCrossing: "complete" });

/** Which accepted fields a run writes beside its record (item 7 reads them; protocol choice). */
export type FieldPolicy = "none" | "topology" | "all";

// ---------------------------------------------------------------------------------------------
// Test (i): item 6's six cases, {v6, v7} x {d5, d15, m15}, on Phase 2b's frozen controls.

/**
 * Phase 2b's frozen controls (docs/plans/phase-2b-v4-convergence-failure-and-v5.md, lines
 * 209-233) except domain, policy and length: 64 cubed hexPrism with the centre at [32,32,32].
 */
export const TEST_I_CONTROLS = Object.freeze({
  dimsN: 64,
  domain: "hexPrism",
  sigmaInfinity: 0.002,
  pressurePa: 101325,
  dxUm: 0.35,
  paramSet: "CAK_A1",
  seedRadius: 2,
  seedThickness: 1,
  rngSeed: 1,
  noiseEpsilon: 0,
  relaxTol: 1e-9,
  divTol: 1e-7,
  relaxMaxSweeps: 200000,
} as const);
export const TEST_I_CENTER: readonly [number, number, number] = Object.freeze([32, 32, 32] as const);

export type TestICaseTag = "d5" | "d15" | "m15";
export interface TestICase {
  readonly tag: TestICaseTag;
  readonly farField: "dirichlet" | "monopole-matched";
  readonly tempC: number;
}
export const TEST_I_CASES: readonly TestICase[] = Object.freeze([
  { tag: "d5", farField: "dirichlet", tempC: -5 },
  { tag: "d15", farField: "dirichlet", tempC: -15 },
  { tag: "m15", farField: "monopole-matched", tempC: -15 },
]);

export type TestIDefaultArm = "c0p1" | "c0p05" | "c0p025" | "c0p0125";
export const TEST_I_DEFAULT_ARMS: readonly { readonly arm: TestIDefaultArm; readonly cflFill: number }[] =
  Object.freeze([
    { arm: "c0p1", cflFill: 0.1 },
    { arm: "c0p05", cflFill: 0.05 },
    { arm: "c0p025", cflFill: 0.025 },
    { arm: "c0p0125", cflFill: 0.0125 },
  ]);
export type TestIArm = "event" | TestIDefaultArm | "step1p1" | "farfield-off";

/** N, fixed by item 6; only a dated plan entry may lower it, to 8 and then 6 (item 9). */
export const TEST_I_REGISTERED_N = 10;
/** A default run stops at its first update with simTimeSeconds >= 1.5 T_N (item 6). */
export const TEST_I_DEFAULT_STOP_FACTOR = 1.5;
/** R-i2: D(0.1)/D(0.0125) of at least 4. */
export const TEST_I_FOURFOLD = 4;
/** R-i4: the monopole clause's field tolerance, in units of sigmaInfinity. */
export const FIELD_TOLERANCE_OVER_SIGMA_INFINITY = 1e-6;
/** R-i4: the default must keep a candidate topology as its start-of-step set this many updates. */
export const MONOPOLE_CLAUSE_MINIMUM_UPDATES = 10;

export interface TestIRunSpec {
  readonly id: string;
  readonly test: "i";
  readonly policy: PolicyTag;
  readonly caseTag: TestICaseTag;
  readonly arm: TestIArm;
  readonly mutation: MutationName | null;
  /** The fill-CFL of a default run; null in the event mode, which refuses an explicit one. */
  readonly cflFill: number | null;
  readonly fields: FieldPolicy;
  /** The unmutated event run of the same case and policy: its N and T_N set this run's stop. */
  readonly eventRunId: string;
}

export function testIRunId(policy: PolicyTag, caseTag: TestICaseTag, arm: TestIArm): string {
  return `i-${policy}-${caseTag}-${arm}`;
}

// ---------------------------------------------------------------------------------------------
// The fw26 rows of tests (ii) and (iii): the tracked roster's conditions, restated.

/**
 * The discovery runner's fixed controls (`FIXED`, runner/src/post-phase10-discovery.ts lines
 * 261-270), restated outside runner/ and held against each archived spec.json and restored solver.
 */
export const DISCOVERY_FIXED = Object.freeze({
  surfacePolicy: "aggregate-hv-g1h1-v6",
  farField: "monopole-matched",
  pressurePa: 101_325,
  rngSeed: 1,
  noiseEpsilon: 0,
  relaxTol: 1e-9,
  divTol: 1e-7,
  relaxMaxSweeps: 200_000,
} as const);

/** Conditions common to the three fw26 rows (evidence/hil-front-forecast-2026-11-26/registered-roster.json). */
export const FW26_COMMON = Object.freeze({
  lane: "cavity-mechanism",
  conditional: false,
  tempC: -4.5,
  fraction: 0.075,
  sigmaInfinity: 0.003375,
  pressurePa: 101325,
  paramSet: "M1",
  dimsN: 64,
  dxUm: 0.35,
  seedRadius: 2,
  seedThickness: 1,
  experimentalBasalWidthCells: 3,
  experimentalBasalWidthHistory: Object.freeze({ mode: "early-only", cutoffSeconds: 4.375 }),
  targetExtent: 29,
  maxSteps: 100000,
  spatialSampleExtents: Object.freeze([5, 9, 13, 17, 21, 25]),
} as const);
/** Binary64 of sigmaInfinity 0.003375 and of the cutoff 4.375, as the roster and item 6 record them. */
export const FW26_SIGMA_INFINITY_HEX = "3f6ba5e353f7ced9";
export const FW26_CUTOFF_HEX = "4011800000000000";

export type Fw26RowTag = "c025" | "c0125" | "c00625";
export interface Fw26Row {
  readonly tag: Fw26RowTag;
  readonly id: string;
  readonly cflFill: number;
  /** Pause S: the tick of the row's captured start state (captures/generations/tick-S). */
  readonly pauseTick: number;
  readonly switchCycle: number;
  readonly switchSeconds: number;
  readonly switchSecondsHex: string;
  /** results.json `additionalUpdates`: U1 = S + this, the row's tenth post-switch batch. */
  readonly additionalUpdates: number;
  readonly tenthGroup: "axial12" | "lateral24";
}
export const FW26_ROWS: readonly Fw26Row[] = Object.freeze([
  {
    tag: "c025",
    id: "fw26-hil-a-s4p375-c025",
    cflFill: 0.025,
    pauseTick: 218,
    switchCycle: 113,
    switchSeconds: 4.405660600214821,
    switchSecondsHex: "40119f657e0ccb26",
    additionalUpdates: 16,
    tenthGroup: "axial12",
  },
  {
    tag: "c0125",
    id: "fw26-hil-a-s4p375-c0125",
    cflFill: 0.0125,
    pauseTick: 434,
    switchCycle: 224,
    switchSeconds: 4.380642722495915,
    switchSecondsHex: "401185c734b25249",
    additionalUpdates: 44,
    tenthGroup: "lateral24",
  },
  {
    tag: "c00625",
    id: "fw26-hil-a-s4p375-c00625",
    cflFill: 0.00625,
    pauseTick: 868,
    switchCycle: 448,
    switchSeconds: 4.382359983941278,
    switchSecondsHex: "4011878960294eb8",
    additionalUpdates: 83,
    tenthGroup: "lateral24",
  },
]);

export function fw26Row(tag: Fw26RowTag): Fw26Row {
  const row = FW26_ROWS.find((candidate) => candidate.tag === tag);
  if (row === undefined) throw new Error(`unknown fw26 row tag ${String(tag)}`);
  return row;
}

/** The roster row object as the registered roster and each spec.json hold it, restated. */
export function fw26RosterRow(tag: Fw26RowTag): Record<string, unknown> {
  const row = fw26Row(tag);
  const common = FW26_COMMON;
  return {
    id: row.id,
    lane: common.lane,
    conditional: common.conditional,
    tempC: common.tempC,
    fraction: common.fraction,
    sigmaInfinity: common.sigmaInfinity,
    pressurePa: common.pressurePa,
    paramSet: common.paramSet,
    dimsN: common.dimsN,
    dxUm: common.dxUm,
    seedRadius: common.seedRadius,
    seedThickness: common.seedThickness,
    experimentalBasalWidthCells: common.experimentalBasalWidthCells,
    experimentalBasalWidthHistory: {
      mode: common.experimentalBasalWidthHistory.mode,
      cutoffSeconds: common.experimentalBasalWidthHistory.cutoffSeconds,
    },
    cflFill: row.cflFill,
    targetExtent: common.targetExtent,
    maxSteps: common.maxSteps,
    spatialSampleExtents: [...common.spatialSampleExtents],
  };
}

const FW26_DIMS = Object.freeze({ nx: FW26_COMMON.dimsN, ny: FW26_COMMON.dimsN, nz: FW26_COMMON.dimsN });

/**
 * The discovery runner's construction of an fw26 row (runner/src/post-phase10-discovery.ts lines
 * 774-805), restated: the same values under the same names. `cutoffSeconds` and the event mode are
 * the only departures, for (iii); the construction check runs it with neither.
 */
export function fw26SolverOptions(
  tag: Fw26RowTag,
  change: { readonly cutoffSeconds?: number; readonly event?: boolean } = {},
): LKSolverOptions {
  const row = fw26Row(tag);
  const common = FW26_COMMON;
  const event = change.event === true;
  return {
    surfacePolicy: DISCOVERY_FIXED.surfacePolicy,
    dims: FW26_DIMS,
    tempC: common.tempC,
    sigmaInfinity: common.sigmaInfinity,
    dxUm: common.dxUm,
    pressurePa: common.pressurePa,
    paramSet: common.paramSet,
    experimentalBasalWidthCells: common.experimentalBasalWidthCells,
    experimentalBasalWidthHistory: {
      mode: common.experimentalBasalWidthHistory.mode,
      cutoffSeconds: change.cutoffSeconds ?? common.experimentalBasalWidthHistory.cutoffSeconds,
    },
    // The event mode refuses an explicit fill-CFL (item 1), so (iii) passes none.
    ...(event ? { steppingMode: "event" as const } : { cflFill: row.cflFill }),
    relaxTol: DISCOVERY_FIXED.relaxTol,
    divTol: DISCOVERY_FIXED.divTol,
    relaxMaxSweeps: DISCOVERY_FIXED.relaxMaxSweeps,
    rngSeed: DISCOVERY_FIXED.rngSeed,
    noiseEpsilon: DISCOVERY_FIXED.noiseEpsilon,
    domain: "hexPrism",
    farField: DISCOVERY_FIXED.farField,
    seedRadius: common.seedRadius,
    seedThickness: common.seedThickness,
    center: domainCenter(FW26_DIMS),
  };
}

// ---------------------------------------------------------------------------------------------
// Test (ii): three rows, plain and accelerated from each pause state, plus the stop-1e-6 mutation.

export type TestIIArm = "plain" | "accelerated" | "stop-1e-6";
export interface TestIIRunSpec {
  readonly id: string;
  readonly test: "ii";
  readonly row: Fw26RowTag;
  readonly arm: TestIIArm;
  readonly mutation: MutationName | null;
  /** The construction-time argument of restoreDiscovery; null is the ordinary restore. */
  readonly restoreModes: LKDiscoveryRestoreModes | null;
  readonly fields: FieldPolicy;
}

export function testIIRunId(row: Fw26RowTag, arm: TestIIArm): string {
  return `ii-${row}-${arm}`;
}

/** R-ii2's tolerance, 1e-6 of sigmaInfinity: 3.375e-9 here. */
export function fieldToleranceFor(sigmaInfinity: number): number {
  return FIELD_TOLERANCE_OVER_SIGMA_INFINITY * sigmaInfinity;
}

// ---------------------------------------------------------------------------------------------
// Test (iii): four event-mode runs from the seed on (ii)'s conditions, no cflFill.

export interface TestIIIRunSpec {
  readonly id: string;
  readonly test: "iii";
  readonly cutoffSeconds: number;
  readonly cutoffHex: string;
  /** The archived row this run is matched with, or null for the exact-4.375 s run. */
  readonly matchedRow: Fw26RowTag | null;
  readonly mutation: null;
  readonly fields: FieldPolicy;
}
export const TEST_III_POST_SWITCH_GROUPS = 10;
/** iii-4p375 runs on past its tenth post-switch group for F31, at most this many groups more. */
export const F31_MAXIMUM_EXTRA_GROUPS = 10;

const TEST_III_RUNS: readonly TestIIIRunSpec[] = Object.freeze([
  { id: "iii-4p375", test: "iii", cutoffSeconds: 4.375, cutoffHex: FW26_CUTOFF_HEX, matchedRow: null, mutation: null, fields: "none" },
  ...FW26_ROWS.map((row): TestIIIRunSpec => ({
    id: `iii-${row.tag}`,
    test: "iii",
    cutoffSeconds: row.switchSeconds,
    cutoffHex: row.switchSecondsHex,
    matchedRow: row.tag,
    mutation: null,
    fields: "none",
  })),
]);

// ---------------------------------------------------------------------------------------------
// Test (iv): the three retained failure checkpoints of hil-exploration@2026-11-18.

export type Ex18RowTag = "s16" | "s12" | "s6";
export interface Ex18Row {
  readonly tag: Ex18RowTag;
  readonly rowId: string;
  /** The failing checkpoint's tick and the cell its relaxation throws at (diagnosis rows). */
  readonly tick: number;
  readonly cell: number;
}
export const EX18_ROWS: readonly Ex18Row[] = Object.freeze([
  { tag: "s16", rowId: "ex18-hil-a-t4p5-f0p05-pdouble-r2-h1-w3-s16", tick: 621, cell: 141280 },
  { tag: "s12", rowId: "ex18-hil-a-t5-f0p05-pdouble-r2-h1-w3-s12", tick: 652, cell: 137184 },
  { tag: "s6", rowId: "ex18-hil-a-t5-f0p1-pdouble-r2-h1-w3-s6", tick: 1275, cell: 137184 },
]);
/**
 * The ex18 roster carries no surfacePolicy or farField, so the harness requires the discovery
 * runner's fixed values as its own constants and checks them against each restored solver (item 6).
 */
export const EX18_HARNESS_CONSTANTS = Object.freeze({
  surfacePolicy: DISCOVERY_FIXED.surfacePolicy,
  farField: DISCOVERY_FIXED.farField,
});
/**
 * The decimal places at which a restored ex18 solver's sigmaInfinity is compared with the roster's,
 * as the roster itself registers it: its `sigmaInfinityMethod`
 * (evidence/hil-exploration-2026-11-18/registered-roster.json) computes each value "using integer
 * decimal arithmetic", says the "Values do not call production helper", and ends "compare
 * at14decimal places". The discovery runner stored the binary64 product
 * `phase6SigmaWaterFromTable(tempC) * fraction` (runner/src/hil-exploration-nov18-roster.ts), which
 * the checkpoints carry: 0.0025000000000000005 and 0.005000000000000001 where the roster records
 * 0.0025 and 0.005. Every other ex18 control, and every fw26 control, is compared bit for bit.
 */
export const EX18_SIGMA_INFINITY_DECIMAL_PLACES = 14;

export function ex18Row(tag: Ex18RowTag): Ex18Row {
  const row = EX18_ROWS.find((candidate) => candidate.tag === tag);
  if (row === undefined) throw new Error(`unknown ex18 row tag ${String(tag)}`);
  return row;
}

/** The existing throw, byte for byte, that each option-off replay must reproduce (item 6 (iv)). */
export function ex18ExpectedThrow(row: Ex18Row): string {
  return `aggregate boundary solve did not converge (cell ${row.cell}: sigma_b 1e-323 vs iterate 0)`;
}

export interface TestIVRunSpec {
  readonly id: string;
  readonly test: "iv";
  readonly row: Ex18RowTag;
  readonly option: "off" | "on";
  readonly mutation: null;
  readonly restoreModes: LKDiscoveryRestoreModes | null;
  readonly fields: FieldPolicy;
}
/** R-iv1: the failing relaxation and its update, then one more relaxation and update. */
export const TEST_IV_ON_CYCLES = 2;

// ---------------------------------------------------------------------------------------------
// The registered runs and the roster sets.

export type RunSpec = TestIRunSpec | TestIIRunSpec | TestIIIRunSpec | TestIVRunSpec;

function buildRuns(): RunSpec[] {
  const runs: RunSpec[] = [];
  for (const policy of POLICY_TAGS) {
    for (const testCase of TEST_I_CASES) {
      const eventRunId = testIRunId(policy, testCase.tag, "event");
      const monopole = testCase.farField === "monopole-matched";
      const fieldsOf = (arm: TestIArm): FieldPolicy =>
        monopole && arm !== "c0p1" && arm !== "c0p05" && arm !== "c0p025" ? "topology" : "none";
      const common = { test: "i" as const, policy, caseTag: testCase.tag, eventRunId };
      runs.push({ ...common, id: eventRunId, arm: "event", mutation: null, cflFill: null, fields: fieldsOf("event") });
      for (const { arm, cflFill } of TEST_I_DEFAULT_ARMS) {
        runs.push({ ...common, id: testIRunId(policy, testCase.tag, arm), arm, mutation: null, cflFill, fields: fieldsOf(arm) });
      }
      runs.push({
        ...common,
        id: testIRunId(policy, testCase.tag, "step1p1"),
        arm: "step1p1",
        mutation: "step-x1p1",
        cflFill: null,
        fields: fieldsOf("step1p1"),
      });
      if (monopole) {
        runs.push({
          ...common,
          id: testIRunId(policy, testCase.tag, "farfield-off"),
          arm: "farfield-off",
          mutation: "far-field-off",
          cflFill: null,
          fields: fieldsOf("farfield-off"),
        });
      }
    }
  }
  for (const row of FW26_ROWS) {
    runs.push({ id: testIIRunId(row.tag, "plain"), test: "ii", row: row.tag, arm: "plain", mutation: null, restoreModes: null, fields: "all" });
    runs.push({
      id: testIIRunId(row.tag, "accelerated"),
      test: "ii",
      row: row.tag,
      arm: "accelerated",
      mutation: null,
      restoreModes: { relaxationMode: "accelerated" },
      fields: "all",
    });
    runs.push({
      id: testIIRunId(row.tag, "stop-1e-6"),
      test: "ii",
      row: row.tag,
      arm: "stop-1e-6",
      mutation: "stop-1e-6",
      restoreModes: { relaxationMode: "accelerated" },
      fields: "all",
    });
  }
  runs.push(...TEST_III_RUNS);
  for (const row of EX18_ROWS) {
    runs.push({ id: `iv-${row.tag}-off`, test: "iv", row: row.tag, option: "off", mutation: null, restoreModes: null, fields: "none" });
    runs.push({
      id: `iv-${row.tag}-on`,
      test: "iv",
      row: row.tag,
      option: "on",
      mutation: null,
      restoreModes: { boundaryZeroCrossing: "complete" },
      fields: "none",
    });
  }
  return runs;
}

export const REGISTERED_RUNS: readonly RunSpec[] = Object.freeze(buildRuns());

export function runSpec(id: string): RunSpec {
  const found = REGISTERED_RUNS.find((run) => run.id === id);
  if (found === undefined) throw new Error(`unknown oracle-modes run: ${id}`);
  return found;
}

export const ROSTER_SETS = ["i", "ii", "iii", "iv", "mutations"] as const;
export type RosterSet = (typeof ROSTER_SETS)[number];

export function isRosterSet(value: unknown): value is RosterSet {
  return typeof value === "string" && (ROSTER_SETS as readonly string[]).includes(value);
}

/**
 * The runs of one roster set (item 10): `i` the thirty unmutated (i) runs, each case's event run
 * first; `ii` the six timing runs, a row's two arms side by side; `iii` the four (iii) runs; `iv`
 * the six (iv) replays; `mutations` the eleven mutation runs.
 */
export function rosterSet(set: RosterSet): RunSpec[] {
  switch (set) {
    case "i":
      return REGISTERED_RUNS.filter((run) => run.test === "i" && run.mutation === null);
    case "ii":
      return REGISTERED_RUNS.filter((run) => run.test === "ii" && run.mutation === null);
    case "iii":
      return REGISTERED_RUNS.filter((run) => run.test === "iii");
    case "iv":
      return REGISTERED_RUNS.filter((run) => run.test === "iv");
    case "mutations":
      return REGISTERED_RUNS.filter((run) => run.mutation !== null);
    default:
      throw new Error(`unknown roster set ${String(set)}`);
  }
}

/** The registered mode tuple a run's record must carry. */
export function expectedModes(run: RunSpec): ModeTuple {
  switch (run.test) {
    case "i":
      return run.cflFill === null ? EVENT_MODES : DEFAULT_MODES;
    case "ii":
      return run.restoreModes === null ? DEFAULT_MODES : ACCELERATED_MODES;
    case "iii":
      return EVENT_MODES;
    case "iv":
      return run.restoreModes === null ? DEFAULT_MODES : COMPLETION_MODES;
  }
}

export function sameModes(left: ModeTuple, right: ModeTuple): boolean {
  return (
    left.steppingMode === right.steppingMode &&
    left.relaxationMode === right.relaxationMode &&
    left.boundaryZeroCrossing === right.boundaryZeroCrossing
  );
}

/** Solver options of a constructed (i) run: production CAK_A1, no hook, plain relaxation. */
export function testIOptions(run: TestIRunSpec): LKSolverOptions {
  const testCase = TEST_I_CASES.find((candidate) => candidate.tag === run.caseTag);
  if (testCase === undefined) throw new Error(`unknown (i) case ${run.caseTag}`);
  const controls = TEST_I_CONTROLS;
  const dims = { nx: controls.dimsN, ny: controls.dimsN, nz: controls.dimsN };
  return {
    surfacePolicy: POLICY_NAMES[run.policy],
    dims,
    center: TEST_I_CENTER,
    domain: controls.domain,
    farField: testCase.farField,
    tempC: testCase.tempC,
    sigmaInfinity: controls.sigmaInfinity,
    pressurePa: controls.pressurePa,
    dxUm: controls.dxUm,
    paramSet: controls.paramSet,
    seedRadius: controls.seedRadius,
    seedThickness: controls.seedThickness,
    rngSeed: controls.rngSeed,
    noiseEpsilon: controls.noiseEpsilon,
    relaxTol: controls.relaxTol,
    divTol: controls.divTol,
    relaxMaxSweeps: controls.relaxMaxSweeps,
    ...(run.cflFill === null ? { steppingMode: "event" as const } : { cflFill: run.cflFill }),
  };
}

/** Solver options of a (iii) run: (ii)'s conditions from the seed, the event mode, its cutoff. */
export function testIIIOptions(run: TestIIIRunSpec): LKSolverOptions {
  return fw26SolverOptions("c00625", { cutoffSeconds: run.cutoffSeconds, event: true });
}

/**
 * A command as records carry it (item 9, "the exact commands"): `node <script>` and its arguments,
 * an argument that holds whitespace or a double quote, or is empty, written in double quotes with
 * its quotes escaped, so that a path such as "C:/Program Files/Git/usr/bin/tar.exe" reads as one
 * argument, as item 10 writes it (D8).
 */
export function commandLine(script: string, args: readonly string[]): string {
  const quoted = (argument: string): string =>
    argument === "" || /[\s"]/.test(argument) ? `"${argument.replace(/"/g, '\\"')}"` : argument;
  return ["node", script, ...args].map(quoted).join(" ");
}

/** Big-endian hex of a binary64, as the rosters record registered values. */
export function binary64Hex(value: number): string {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, value);
  let text = "";
  for (let byte = 0; byte < 8; byte++) text += view.getUint8(byte).toString(16).padStart(2, "0");
  return text;
}

// ---------------------------------------------------------------------------------------------
// Restored controls (items 6 (ii) and (iv)): every control of a restored solver against the roster.

/** The public controls of a solver that the restore checks read. */
export interface PublicControls {
  readonly surfacePolicy: string;
  readonly farField: string;
  readonly domain: string;
  readonly dims: { readonly nx: number; readonly ny: number; readonly nz: number };
  readonly center: readonly number[];
  readonly tempC: number;
  readonly sigmaInfinity: number;
  readonly dxM: number;
  readonly pressurePa: number;
  readonly paramSet: string;
  readonly cflFill: number;
  readonly relaxTol: number;
  readonly divTol: number;
  readonly relaxMaxSweeps: number;
  readonly rngSeed: number;
  readonly noiseEpsilon: number;
  readonly experimentalFacetDips: unknown;
  readonly experimentalHoleFilling: unknown;
  readonly experimentalBasalWidthCells: number | undefined;
  readonly experimentalBasalWidthHistory: { readonly mode: string; readonly cutoffSeconds: number } | undefined;
}

export interface ExpectedControls {
  readonly surfacePolicy: string;
  readonly farField: string;
  readonly domain: string;
  readonly dimsN: number;
  readonly tempC: number;
  readonly sigmaInfinity: number;
  /**
   * How the roster registers the sigmaInfinity comparison: null, bit for bit (the fw26 roster
   * records the binary64); a count, the two values' toFixed strings at that many decimal places
   * must be equal (the ex18 roster, EX18_SIGMA_INFINITY_DECIMAL_PLACES).
   */
  readonly sigmaInfinityDecimalPlaces: number | null;
  readonly dxUm: number;
  readonly pressurePa: number;
  readonly paramSet: string;
  readonly cflFill: number;
  readonly relaxTol: number;
  readonly divTol: number;
  readonly relaxMaxSweeps: number;
  readonly rngSeed: number;
  readonly noiseEpsilon: number;
  readonly experimentalBasalWidthCells: number;
  readonly historyMode: string;
  readonly cutoffSeconds: number;
}

function field(row: Record<string, unknown>, key: string, kind: "number" | "string"): unknown {
  const value = row[key];
  if (typeof value !== kind) throw new Error(`roster row ${String(row.id)} lacks ${kind} ${key}`);
  return value;
}

/** Expected controls of an fw26 roster row (registered-roster.json `rows[].row`) with FIXED. */
export function fw26ExpectedControls(rosterRow: Record<string, unknown>): ExpectedControls {
  const history = rosterRow.experimentalBasalWidthHistory as Record<string, unknown> | undefined;
  if (history === undefined || history === null || typeof history !== "object") {
    throw new Error(`roster row ${String(rosterRow.id)} lacks experimentalBasalWidthHistory`);
  }
  return {
    surfacePolicy: DISCOVERY_FIXED.surfacePolicy,
    farField: DISCOVERY_FIXED.farField,
    domain: "hexPrism",
    dimsN: field(rosterRow, "dimsN", "number") as number,
    tempC: field(rosterRow, "tempC", "number") as number,
    sigmaInfinity: field(rosterRow, "sigmaInfinity", "number") as number,
    // Bit for bit: the roster and item 6 register the binary64 (FW26_SIGMA_INFINITY_HEX).
    sigmaInfinityDecimalPlaces: null,
    dxUm: field(rosterRow, "dxUm", "number") as number,
    pressurePa: (rosterRow.pressurePa as number | undefined) ?? DISCOVERY_FIXED.pressurePa,
    paramSet: field(rosterRow, "paramSet", "string") as string,
    cflFill: field(rosterRow, "cflFill", "number") as number,
    relaxTol: DISCOVERY_FIXED.relaxTol,
    divTol: DISCOVERY_FIXED.divTol,
    relaxMaxSweeps: DISCOVERY_FIXED.relaxMaxSweeps,
    rngSeed: DISCOVERY_FIXED.rngSeed,
    noiseEpsilon: DISCOVERY_FIXED.noiseEpsilon,
    experimentalBasalWidthCells: field(rosterRow, "experimentalBasalWidthCells", "number") as number,
    historyMode: field(history, "mode", "string") as string,
    cutoffSeconds: field(history, "cutoffSeconds", "number") as number,
  };
}

/** Expected controls of an ex18 roster row (its own keys) with the harness's two constants. */
export function ex18ExpectedControls(rosterRow: Record<string, unknown>): ExpectedControls {
  return {
    surfacePolicy: EX18_HARNESS_CONSTANTS.surfacePolicy,
    farField: EX18_HARNESS_CONSTANTS.farField,
    domain: "hexPrism",
    dimsN: field(rosterRow, "dimsN", "number") as number,
    tempC: field(rosterRow, "tempC", "number") as number,
    sigmaInfinity: field(rosterRow, "sigmaInfinity", "number") as number,
    sigmaInfinityDecimalPlaces: EX18_SIGMA_INFINITY_DECIMAL_PLACES,
    dxUm: field(rosterRow, "dxUm", "number") as number,
    pressurePa: field(rosterRow, "pressurePa", "number") as number,
    paramSet: field(rosterRow, "paramSet", "string") as string,
    cflFill: field(rosterRow, "cflFill", "number") as number,
    relaxTol: DISCOVERY_FIXED.relaxTol,
    divTol: DISCOVERY_FIXED.divTol,
    relaxMaxSweeps: DISCOVERY_FIXED.relaxMaxSweeps,
    rngSeed: DISCOVERY_FIXED.rngSeed,
    noiseEpsilon: DISCOVERY_FIXED.noiseEpsilon,
    experimentalBasalWidthCells: field(rosterRow, "experimentalBasalWidthCells", "number") as number,
    historyMode: field(rosterRow, "historyMode", "string") as string,
    cutoffSeconds: field(rosterRow, "cutoffSeconds", "number") as number,
  };
}

/**
 * Every control of a restored solver that differs from the roster's, by name (empty when all agree).
 * The centre is the domain centre, as the discovery runner builds it; dxM is compared with the
 * expression the solver derives it by. Each control is compared bit for bit, except sigmaInfinity
 * where the roster registers a decimal comparison (`sigmaInfinityDecimalPlaces`, the ex18 roster).
 */
export function controlProblems(solver: PublicControls, expected: ExpectedControls): string[] {
  const problems: string[] = [];
  const check = (name: string, actual: unknown, wanted: unknown): void => {
    if (!Object.is(actual, wanted)) problems.push(`${name} ${String(actual)} differs from the roster's ${String(wanted)}`);
  };
  const dims = { nx: expected.dimsN, ny: expected.dimsN, nz: expected.dimsN };
  check("surfacePolicy", solver.surfacePolicy, expected.surfacePolicy);
  check("farField", solver.farField, expected.farField);
  check("domain", solver.domain, expected.domain);
  check("dims.nx", solver.dims.nx, dims.nx);
  check("dims.ny", solver.dims.ny, dims.ny);
  check("dims.nz", solver.dims.nz, dims.nz);
  const center = domainCenter(dims);
  for (let axis = 0; axis < 3; axis++) check(`center[${axis}]`, solver.center[axis], center[axis]);
  check("tempC", solver.tempC, expected.tempC);
  const places = expected.sigmaInfinityDecimalPlaces;
  if (places === null) check("sigmaInfinity", solver.sigmaInfinity, expected.sigmaInfinity);
  else if (solver.sigmaInfinity.toFixed(places) !== expected.sigmaInfinity.toFixed(places)) {
    problems.push(
      `sigmaInfinity ${String(solver.sigmaInfinity)} differs from the roster's ${String(expected.sigmaInfinity)} at ${places} decimal places`,
    );
  }
  check("dxM", solver.dxM, expected.dxUm * 1e-6);
  check("pressurePa", solver.pressurePa, expected.pressurePa);
  check("paramSet", solver.paramSet, expected.paramSet);
  check("cflFill", solver.cflFill, expected.cflFill);
  check("relaxTol", solver.relaxTol, expected.relaxTol);
  check("divTol", solver.divTol, expected.divTol);
  check("relaxMaxSweeps", solver.relaxMaxSweeps, expected.relaxMaxSweeps);
  check("rngSeed", solver.rngSeed, expected.rngSeed);
  check("noiseEpsilon", solver.noiseEpsilon, expected.noiseEpsilon);
  check("experimentalFacetDips", solver.experimentalFacetDips, undefined);
  check("experimentalHoleFilling", solver.experimentalHoleFilling, undefined);
  check("experimentalBasalWidthCells", solver.experimentalBasalWidthCells, expected.experimentalBasalWidthCells);
  check("experimentalBasalWidthHistory.mode", solver.experimentalBasalWidthHistory?.mode, expected.historyMode);
  check(
    "experimentalBasalWidthHistory.cutoffSeconds",
    solver.experimentalBasalWidthHistory?.cutoffSeconds,
    expected.cutoffSeconds,
  );
  return problems;
}

/** A run id's registered mutation, checked against a --mutation flag (R-M). */
export function checkMutationFlag(run: RunSpec, flag: string | undefined): MutationName | null {
  if (flag !== undefined && !isMutationName(flag)) throw new Error(`--mutation ${flag} is not a registered mutation`);
  if (run.mutation === null) {
    if (flag !== undefined) throw new Error(`run ${run.id} is unmutated; --mutation ${flag} is refused`);
    return null;
  }
  if (flag !== run.mutation) {
    throw new Error(`run ${run.id} is registered with mutation ${run.mutation}; pass --mutation ${run.mutation}`);
  }
  return run.mutation;
}

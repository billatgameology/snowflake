// Numerics verification and development evidence (WP3 protocol of docs/plans/
// phase10-two-month-program-nov30.md, items 1, 5, 7 and 8). Every criterion, mark, ratio, acting
// check and refusal of tests (i) to (iv) and their mutations, computed from records alone (Rule 9):
// trajectory records, the archived event lines `inputs` checked, and the accepted fields a run
// stored, which the caller loads. Nothing here runs a solver. Bounds are inclusive, values
// unrounded, and "within" a tolerance means at most it (item 7). Pure module: no Node APIs.

import {
  ACCELERATED_MODES,
  COMPLETION_MODES,
  DEFAULT_MODES,
  EVENT_MODES,
  ex18ExpectedThrow,
  expectedModes,
  fieldToleranceFor,
  FW26_ROWS,
  EX18_ROWS,
  MONOPOLE_CLAUSE_MINIMUM_UPDATES,
  ORACLE_MODES_CLAIM_BOUNDARY,
  ORACLE_MODES_LABEL,
  POLICY_NAMES,
  REGISTERED_RUNS,
  sameModes,
  TEST_I_CASES,
  TEST_I_DEFAULT_ARMS,
  TEST_I_DEFAULT_STOP_FACTOR,
  TEST_I_FOURFOLD,
  TEST_III_POST_SWITCH_GROUPS,
  testIIRunId,
  testIRunId,
  type Ex18Row,
  type Fw26Row,
  type Fw26RowTag,
  type ModeTuple,
  type PolicyTag,
  type TestICaseTag,
  type TestIDefaultArm,
} from "./cases.ts";
import type { ArchivedCycle, BatchCheck, F31Mapping, InputsReceipt } from "./inputs.ts";
import { MUTATIONS, type MutationName } from "./mutations.ts";
import { TRAJECTORY_SCHEMA, type FieldReference, type TrajectoryRecord, type UpdateRecord } from "./trajectory.ts";

export const TABLE_SCHEMA = "phase10-oracle-modes-table-v1" as const;
/** Clipping per completion allowed by the record's checks; step-x1p1 acts when one exceeds it. */
export const COMPLETION_CLIPPING_BOUND = 8 * Number.EPSILON;
/**
 * R-iv1's ledger identity, placed fill plus clipping against the demand rebuilt outside the solver,
 * relative (the protocol gives no number; the tolerance of the existing ledger cases, item 5).
 */
export const LEDGER_RELATIVE_TOLERANCE = 1e-8;

/** Loads a stored accepted field; the command line checks its SHA-256 against the reference. */
export type FieldLoader = (runId: string, reference: FieldReference) => Float64Array;

export type ForecastOutcome = "hit" | "miss" | "not-marked";
export interface ForecastMark {
  readonly id: string;
  readonly statement: string;
  readonly outcome: ForecastOutcome;
  readonly detail: string;
}

// ---------------------------------------------------------------------------------------------
// Records and refusals (item 1; item 5's refusal cases).

const MODE_VALUES = {
  steppingMode: ["fill-cfl", "event"],
  relaxationMode: ["plain", "accelerated"],
  boundaryZeroCrossing: ["throw", "complete"],
} as const;
const COUNT_FIELDS = ["zeroTimeTopologyUpdates", "farFieldUpdates", "zeroCrossingCompletions"] as const;

/** Read a record, refusing by name one that lacks a mode field, cflFill or a count (item 1). */
export function validateRecord(value: unknown, where: string): TrajectoryRecord {
  if (value === null || typeof value !== "object" || Array.isArray(value)) throw new Error(`${where} is not a record`);
  const record = value as Record<string, unknown>;
  if (record.schema !== TRAJECTORY_SCHEMA) throw new Error(`${where} has schema ${String(record.schema)}, not ${TRAJECTORY_SCHEMA}`);
  for (const [name, admitted] of Object.entries(MODE_VALUES)) {
    if (!(name in record)) throw new Error(`${where} is refused: it lacks the mode field ${name}`);
    if (!(admitted as readonly unknown[]).includes(record[name])) {
      throw new Error(`${where} is refused: mode field ${name} holds ${String(record[name])}`);
    }
  }
  if (!("cflFill" in record)) throw new Error(`${where} is refused: it lacks cflFill`);
  const cflFill = record.cflFill;
  const event = record.steppingMode === "event";
  if (event ? cflFill !== "not-applicable" : typeof cflFill !== "number") {
    throw new Error(`${where} is refused: cflFill ${String(cflFill)} does not fit steppingMode ${String(record.steppingMode)}`);
  }
  for (const name of COUNT_FIELDS) {
    if (!(name in record)) throw new Error(`${where} is refused: it lacks the count ${name}`);
    const count = record[name];
    if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 0) {
      throw new Error(`${where} is refused: count ${name} holds ${String(count)}`);
    }
  }
  if (typeof record.id !== "string" || !Array.isArray(record.updates) || record.stop === null || typeof record.stop !== "object") {
    throw new Error(`${where} is refused: it lacks its id, updates or stop`);
  }
  if (record.mutation !== null && (typeof record.mutation !== "object" || typeof (record.mutation as { name?: unknown }).name !== "string")) {
    throw new Error(`${where} is refused: its mutation stamp is malformed`);
  }
  return value as TrajectoryRecord;
}

function modesOf(record: TrajectoryRecord): ModeTuple {
  return {
    steppingMode: record.steppingMode,
    relaxationMode: record.relaxationMode,
    boundaryZeroCrossing: record.boundaryZeroCrossing,
  };
}

function modeText(modes: ModeTuple): string {
  return `${modes.steppingMode}/${modes.relaxationMode}/${modes.boundaryZeroCrossing}`;
}

/**
 * A table admits mixed modes only in the comparisons item 7 names: (i) one event run against
 * defaults of its case and policy, (ii) plain against accelerated on one row, (iii) one event run
 * against one archived default row, (iv) option on against option off. Each role's record must
 * carry exactly the modes its role names, or the table is refused.
 */
export function refuseUnnamedMix(
  comparison: string,
  roles: readonly { readonly role: string; readonly record: TrajectoryRecord; readonly modes: ModeTuple }[],
): void {
  for (const { role, record, modes } of roles) {
    if (!sameModes(modesOf(record), modes)) {
      throw new Error(
        `refusing a table that mixes modes outside the named comparisons: ${comparison} takes ${role} ` +
          `${record.id} as ${modeText(modes)}, but it ran ${modeText(modesOf(record))}`,
      );
    }
  }
}

/** A mutated run is read only where its mutation is substituted, never inside a criterion (R-M). */
export function assertUnmutated(record: TrajectoryRecord, criterion: string): void {
  if (record.mutation !== null) {
    throw new Error(
      `${criterion} refuses ${record.id}: it is a run of mutation ${record.mutation.name}, read only in that ` +
        "mutation's substitution",
    );
  }
}

function assertMutation(record: TrajectoryRecord, name: MutationName): void {
  if (record.mutation === null || record.mutation.name !== name) {
    throw new Error(`the ${name} substitution refuses ${record.id}: it is not a run of that mutation`);
  }
}

// ---------------------------------------------------------------------------------------------
// Groups, times and order (R-i1 to R-i3, shared by (iii)).

export interface Group {
  readonly time: number;
  readonly cells: readonly number[];
}

/** R-i1: the cells attached by updates at one value of simTimeSeconds, zero-time updates included. */
export function groupsOf(record: TrajectoryRecord): Group[] {
  const groups: { time: number; cells: number[] }[] = [];
  for (const update of record.updates) {
    if (update.surface === null || update.attached.length === 0) continue;
    const last = groups.at(-1);
    if (last !== undefined && last.time === update.simTimeSeconds) last.cells.push(...update.attached);
    else groups.push({ time: update.simTimeSeconds, cells: [...update.attached] });
  }
  return groups;
}

export interface Attachment {
  /** Position of the attaching update in the record (or archive): the default's update order. */
  readonly ordinal: number;
  readonly time: number;
  /** That update's deltaTimeSeconds, one default step (item 7). */
  readonly step: number;
}

/** When and in which update each cell attached in a run. */
export function attachmentsOf(record: TrajectoryRecord): Map<number, Attachment> {
  const attached = new Map<number, Attachment>();
  record.updates.forEach((update, ordinal) => {
    if (update.surface === null) return;
    for (const cell of update.attached) {
      attached.set(cell, { ordinal, time: update.simTimeSeconds, step: update.surface.deltaTimeSeconds ?? 0 });
    }
  });
  return attached;
}

/** The same from archived lines through `lastCycle`, the ordinal being the cycle. */
export function archivedAttachments(cycles: readonly ArchivedCycle[], lastCycle: number): Map<number, Attachment> {
  const attached = new Map<number, Attachment>();
  for (const cycle of cycles) {
    if (cycle.cycle > lastCycle) break;
    if (cycle.surface === null) continue;
    for (const cell of cycle.attached) {
      attached.set(cell, {
        ordinal: cycle.cycle,
        time: cycle.simTimeSeconds,
        step: cycle.surface.deltaTimeSeconds as number,
      });
    }
  }
  return attached;
}

export interface OrderItem {
  readonly cell: number;
  /** The mode's group time. */
  readonly groupTime: number;
  /** Where the reference stepping attached it, and that update's default step. */
  readonly ordinal: number;
  readonly step: number;
}

export interface OrderViolation {
  readonly earlier: number;
  readonly later: number;
  readonly groupTimeDifference: number;
  readonly defaultStep: number;
}

export interface OrderResult {
  readonly pairs: number;
  readonly violations: number;
  readonly excused: number;
  readonly unexcused: number;
  /** Up to ten unexcused pairs, for the record. */
  readonly examples: readonly OrderViolation[];
}

/**
 * R-i3: for cells p and q with T_g < T_h, a violation is the reference attaching q at a strictly
 * earlier update than p; it is excused when T_h - T_g is at most the larger default step of the two
 * updates that attached them.
 */
export function orderRule(items: readonly OrderItem[]): OrderResult {
  const sorted = [...items].sort((left, right) => left.groupTime - right.groupTime);
  let pairs = 0;
  let violations = 0;
  let excused = 0;
  const examples: OrderViolation[] = [];
  for (let first = 0; first < sorted.length; first++) {
    const p = sorted[first];
    for (let second = first + 1; second < sorted.length; second++) {
      const q = sorted[second];
      if (!(p.groupTime < q.groupTime)) continue;
      pairs++;
      if (!(q.ordinal < p.ordinal)) continue;
      violations++;
      const difference = q.groupTime - p.groupTime;
      const step = Math.max(p.step, q.step);
      if (difference <= step) excused++;
      else if (examples.length < 10) examples.push({ earlier: p.cell, later: q.cell, groupTimeDifference: difference, defaultStep: step });
    }
  }
  return { pairs, violations, excused, unexcused: violations - excused, examples };
}

function maxAbsoluteDifference(left: Float64Array, right: Float64Array): number {
  if (left.length !== right.length) throw new Error("fields of different lengths cannot be compared");
  let largest = 0;
  for (let x = 0; x < left.length; x++) {
    const difference = Math.abs(left[x] - right[x]);
    if (!(difference <= largest)) largest = difference;
  }
  return largest;
}

function stopText(record: TrajectoryRecord): string {
  return `${record.id} stopped by ${record.stop.reason}${record.stop.error === null ? "" : `: ${record.stop.error}`}`;
}

// ---------------------------------------------------------------------------------------------
// Test (i): R-i1 to R-i4 for one case and policy.

export interface MonopoleClauseResult {
  readonly passed: boolean;
  readonly reason: string;
  /** Position of the clause's topology among the event run's topologies at or before T_N. */
  readonly topologyPosition: number | null;
  readonly topologySize: number | null;
  readonly defaultUpdatesThere: number | null;
  readonly maxFieldDifference: number | null;
  readonly tolerance: number;
  /** The (b) test's shell-target difference at the event run's last update there. */
  readonly lastShellTargetDifference: number | null;
  /** -(d2 - d1)/(u2 - u1) - 1 from the event run's last secant pair at or before T_N; null with none. */
  readonly secantB: number | null;
}

export interface TestICaseResult {
  readonly policy: PolicyTag;
  readonly caseTag: TestICaseTag;
  readonly eventRun: string;
  readonly n: number;
  readonly groupTimes: readonly number[];
  readonly cells: number;
  /** R-i2: D(c) per default arm; null where a cell was unattached or the run stopped by name. */
  readonly differences: Readonly<Record<TestIDefaultArm, number | null>>;
  readonly unattached: Readonly<Record<TestIDefaultArm, readonly number[]>>;
  /** D(0.1)/D(0.0125) and the three halvings. */
  readonly fourfoldRatio: number | null;
  readonly halvingRatios: readonly (number | null)[];
  readonly order: OrderResult | null;
  readonly monopole: MonopoleClauseResult | null;
  readonly problems: readonly string[];
  readonly passed: boolean;
}

export interface TestICaseInput {
  readonly policy: PolicyTag;
  readonly caseTag: TestICaseTag;
  /** The event run: the unmutated one, or a mutated one in its mutation's substitution. */
  readonly event: TrajectoryRecord;
  readonly defaults: Readonly<Record<TestIDefaultArm, TrajectoryRecord>>;
  /** 1.5 T_N of the unmutated event run, the stop every default run was given (item 6). */
  readonly defaultStopSeconds: number;
  readonly fieldLoader: FieldLoader;
  /** Set only in a mutation's substitution: the event run is then a run of that mutation (R-M). */
  readonly substitute?: MutationName;
}

function topologyKey(cells: Iterable<number>): string {
  return [...cells].sort((left, right) => left - right).join(",");
}

/** R-i4, the monopole clause: the last topology both runs reach that the default keeps ten updates. */
export function monopoleClause(
  event: TrajectoryRecord,
  n: number,
  defaultRun: TrajectoryRecord,
  fieldLoader: FieldLoader,
): MonopoleClauseResult {
  const tolerance = fieldToleranceFor(event.conditions.sigmaInfinity);
  const groups = groupsOf(event);
  const timeN = groups.length >= n ? groups[n - 1].time : -Infinity;
  // The event run's topologies at or before T_N, each with its last update (the start-of-step set).
  const eventTopologies: { key: string; size: number; lastUpdate: number }[] = [];
  const current = new Set(event.start.attached);
  let currentKey = topologyKey(current);
  let reachedAt = event.start.simTimeSeconds;
  event.updates.forEach((update, position) => {
    if (update.surface === null) return;
    if (reachedAt <= timeN) {
      const last = eventTopologies.at(-1);
      if (last !== undefined && last.key === currentKey) last.lastUpdate = position;
      else eventTopologies.push({ key: currentKey, size: current.size, lastUpdate: position });
    }
    if (update.attached.length > 0) {
      for (const cell of update.attached) current.add(cell);
      currentKey = topologyKey(current);
      reachedAt = update.simTimeSeconds;
    }
  });
  // The default run's start-of-step sets: how many updates each held, and the last of them.
  const defaultHeld = new Map<string, { updates: number; lastUpdate: number }>();
  const defaultSet = new Set(defaultRun.start.attached);
  let defaultKey = topologyKey(defaultSet);
  defaultRun.updates.forEach((update, position) => {
    if (update.surface === null) return;
    const held = defaultHeld.get(defaultKey) ?? { updates: 0, lastUpdate: -1 };
    defaultHeld.set(defaultKey, { updates: held.updates + 1, lastUpdate: position });
    if (update.attached.length > 0) {
      for (const cell of update.attached) defaultSet.add(cell);
      defaultKey = topologyKey(defaultSet);
    }
  });
  let secantB: number | null = null;
  const updates = event.updates;
  for (let at = 0; at < updates.length; at++) {
    if (updates[at].simTimeSeconds > timeN) break;
    if (updates[at].updateKind !== "far-field") continue;
    if (at > 0 && updates[at - 1].updateKind === "far-field") continue;
    const second = updates[at + 1];
    if (second === undefined || second.updateKind !== "far-field") continue;
    const u1 = at === 0 ? 0 : updates[at - 1].stagedVolumeRateM3PerS;
    const u2 = updates[at].stagedVolumeRateM3PerS;
    const staged2 = second.stagedVolumeRateM3PerS;
    if (u1 === null || u2 === null || staged2 === null || u2 === u1) continue;
    const d1 = u2 - u1;
    const d2 = staged2 - u2;
    secantB = -(d2 - d1) / (u2 - u1) - 1;
  }
  const base = { tolerance, secantB };
  let candidate: (typeof eventTopologies)[number] | undefined;
  let position = -1;
  eventTopologies.forEach((topology, at) => {
    if ((defaultHeld.get(topology.key)?.updates ?? 0) >= MONOPOLE_CLAUSE_MINIMUM_UPDATES) {
      candidate = topology;
      position = at;
    }
  });
  if (candidate === undefined) {
    return {
      ...base,
      passed: false,
      reason: `no topology of the event run at or before T_N is held ${MONOPOLE_CLAUSE_MINIMUM_UPDATES} updates by the default at 0.0125`,
      topologyPosition: null,
      topologySize: null,
      defaultUpdatesThere: null,
      maxFieldDifference: null,
      lastShellTargetDifference: null,
    };
  }
  const held = defaultHeld.get(candidate.key)!;
  const eventUpdate = event.updates[candidate.lastUpdate];
  const defaultUpdate = defaultRun.updates[held.lastUpdate];
  const common = {
    ...base,
    topologyPosition: position + 1,
    topologySize: candidate.size,
    defaultUpdatesThere: held.updates,
    lastShellTargetDifference: eventUpdate.shellTargetDifference,
  };
  if (eventUpdate.field === null || defaultUpdate.field === null) {
    return { ...common, passed: false, reason: "a field the clause compares was not recorded", maxFieldDifference: null };
  }
  const difference = maxAbsoluteDifference(
    fieldLoader(event.id, eventUpdate.field),
    fieldLoader(defaultRun.id, defaultUpdate.field),
  );
  return {
    ...common,
    passed: difference <= tolerance,
    reason: difference <= tolerance ? "fields agree within 1e-6 of sigmaInfinity" : "fields differ beyond 1e-6 of sigmaInfinity",
    maxFieldDifference: difference,
  };
}

/** Test (i) for one case and policy, by R-i1 to R-i4. */
export function evaluateTestICase(input: TestICaseInput): TestICaseResult {
  const { event, defaults } = input;
  const comparison = `(i) ${input.policy} ${input.caseTag}`;
  refuseUnnamedMix(comparison, [
    { role: "event run", record: event, modes: EVENT_MODES },
    ...TEST_I_DEFAULT_ARMS.map(({ arm }) => ({ role: `default ${arm}`, record: defaults[arm], modes: DEFAULT_MODES })),
  ]);
  for (const { arm } of TEST_I_DEFAULT_ARMS) assertUnmutated(defaults[arm], comparison);
  if (input.substitute === undefined) assertUnmutated(event, comparison);
  else assertMutation(event, input.substitute);
  const problems: string[] = [];
  const policyName = POLICY_NAMES[input.policy];
  const testCase = TEST_I_CASES.find((candidate) => candidate.tag === input.caseTag)!;
  for (const record of [event, ...TEST_I_DEFAULT_ARMS.map(({ arm }) => defaults[arm])]) {
    const conditions = record.conditions;
    if (conditions.surfacePolicy !== policyName || conditions.farField !== testCase.farField || conditions.tempC !== testCase.tempC) {
      throw new Error(`${comparison} refuses ${record.id}: it ran another case or policy`);
    }
  }
  const stopRule = event.stopRule;
  const n = stopRule.kind === "groups" ? stopRule.groups : 0;
  if (n < 1) problems.push(`${event.id} has no group stop rule`);
  if (event.stop.reason !== "stop-rule") problems.push(stopText(event));
  const groups = groupsOf(event);
  if (groups.length < n) problems.push(`${event.id} reached ${groups.length} groups, not ${n}`);
  const caseGroups = groups.slice(0, n);
  const eventTime = new Map<number, number>();
  for (const group of caseGroups) for (const cell of group.cells) eventTime.set(cell, group.time);
  const differences = {} as Record<TestIDefaultArm, number | null>;
  const unattached = {} as Record<TestIDefaultArm, number[]>;
  const attachmentsByArm = {} as Record<TestIDefaultArm, Map<number, Attachment>>;
  for (const { arm } of TEST_I_DEFAULT_ARMS) {
    const record = defaults[arm];
    const rule = record.stopRule;
    if (rule.kind !== "default-time" || !Object.is(rule.untilSeconds, input.defaultStopSeconds)) {
      problems.push(`${record.id} was not stopped at 1.5 T_N of its unmutated event run (${input.defaultStopSeconds} s)`);
    }
    if (record.stop.reason !== "stop-rule") problems.push(stopText(record));
    const attachments = attachmentsOf(record);
    attachmentsByArm[arm] = attachments;
    const missing: number[] = [];
    let largest = 0;
    for (const [cell, time] of eventTime) {
      const attachment = attachments.get(cell);
      if (attachment === undefined) {
        missing.push(cell);
        continue;
      }
      const difference = Math.abs(attachment.time - time);
      if (difference > largest) largest = difference;
    }
    unattached[arm] = missing.sort((left, right) => left - right);
    if (missing.length > 0) problems.push(`${record.id} leaves ${missing.length} cells of the event groups unattached`);
    differences[arm] = missing.length > 0 || record.stop.reason !== "stop-rule" ? null : largest;
  }
  const ratio = (numerator: number | null, denominator: number | null): number | null =>
    numerator === null || denominator === null ? null : numerator / denominator;
  const fourfoldRatio = ratio(differences.c0p1, differences.c0p0125);
  const halvingRatios = [
    ratio(differences.c0p1, differences.c0p05),
    ratio(differences.c0p05, differences.c0p025),
    ratio(differences.c0p025, differences.c0p0125),
  ];
  if (!(fourfoldRatio !== null && fourfoldRatio >= TEST_I_FOURFOLD)) {
    problems.push(`D(0.1)/D(0.0125) is ${String(fourfoldRatio)}, not at least ${TEST_I_FOURFOLD}`);
  }
  let order: OrderResult | null = null;
  const fine = attachmentsByArm.c0p0125;
  const items: OrderItem[] = [];
  for (const [cell, time] of eventTime) {
    const attachment = fine.get(cell);
    if (attachment !== undefined) items.push({ cell, groupTime: time, ordinal: attachment.ordinal, step: attachment.step });
  }
  order = orderRule(items);
  if (order.unexcused > 0) problems.push(`the default at 0.0125 has ${order.unexcused} unexcused order violations`);
  let monopole: MonopoleClauseResult | null = null;
  if (testCase.farField === "monopole-matched") {
    monopole = monopoleClause(event, n, defaults.c0p0125, input.fieldLoader);
    if (!monopole.passed) problems.push(`monopole clause: ${monopole.reason}`);
  }
  return {
    policy: input.policy,
    caseTag: input.caseTag,
    eventRun: input.substitute === undefined ? event.id : `${event.id} (${input.substitute})`,
    n,
    groupTimes: caseGroups.map((group) => group.time),
    cells: eventTime.size,
    differences,
    unattached,
    fourfoldRatio,
    halvingRatios,
    order,
    monopole,
    problems,
    passed: problems.length === 0,
  };
}

/** T_N of an event run, from its record: the time of its Nth group. */
export function eventGroupTime(event: TrajectoryRecord): number {
  const rule = event.stopRule;
  if (rule.kind !== "groups") throw new Error(`${event.id} has no group stop rule`);
  const groups = groupsOf(event);
  if (event.stop.reason !== "stop-rule" || groups.length < rule.groups) {
    throw new Error(`${event.id} did not reach its ${rule.groups}th group (${stopText(event)})`);
  }
  return groups[rule.groups - 1].time;
}

/** The stop every default run of a case takes from its unmutated event run (item 6). */
export function defaultStopSeconds(event: TrajectoryRecord): number {
  return TEST_I_DEFAULT_STOP_FACTOR * eventGroupTime(event);
}

// ---------------------------------------------------------------------------------------------
// Test (ii): R-ii1 to R-ii5.

const RELAXATION_KEYS = [
  "sweeps",
  "residual",
  "converged",
  "divergenceResidual",
  "shellClampDiagnostic",
  "surfaceExchangeDiagnostic",
  "smootherDriftDiagnostic",
  "minLocalSurfaceExchangeDiagnostic",
] as const;
const SURFACE_KEYS = ["attachedNow", "maxKineticFillIncrement", "holeFillCount", "deltaTimeSeconds", "stalled", "skippedUnconverged"] as const;
const LEDGER_KEYS = [
  "fillLedger",
  "fillIncrement",
  "saturationClippedFill",
  "saturationClippedIncrement",
  "holeFillDeficit",
  "holeFillDeficitIncrement",
  "holeFillCountTotal",
] as const;

/**
 * Every field R-ii1 names in which one update differs from its archived line (empty: bit for bit).
 * Values compare with ===: the archive is JSON, which writes a negative zero as 0, so that is the
 * finest identity its bytes carry; every other binary64 round-trips exactly.
 */
export function archivedLineDifferences(update: UpdateRecord, line: ArchivedCycle | undefined): string[] {
  if (line === undefined) return ["no archived line"];
  const differences: string[] = [];
  if (update.surface === null || line.surface === null) return ["no update on one side"];
  const attached = update.attached;
  if (attached.length !== line.attached.length || attached.some((cell, at) => cell !== line.attached[at])) {
    differences.push("attached");
  }
  if (update.attachedCount !== line.attachedCount) differences.push("attachedCount");
  if (update.extent !== line.extent) differences.push("extent");
  if (update.simTimeSeconds !== line.simTimeSeconds) differences.push("simTimeSeconds");
  const relaxation = update.relaxation as unknown as Record<string, unknown>;
  for (const key of RELAXATION_KEYS) if (relaxation[key] !== line.relaxation?.[key]) differences.push(`relaxation.${key}`);
  const surface = update.surface as unknown as Record<string, unknown>;
  for (const key of SURFACE_KEYS) if (surface[key] !== line.surface[key]) differences.push(`surface.${key}`);
  const ledgers = update.ledgers as unknown as Record<string, unknown>;
  for (const key of LEDGER_KEYS) if (ledgers[key] !== line.ledgers?.[key]) differences.push(`ledgers.${key}`);
  return differences;
}

export interface ReproductionResult {
  readonly cycles: number;
  readonly differingCycles: number;
  readonly examples: readonly { readonly tick: number; readonly fields: readonly string[] }[];
  readonly passed: boolean;
}

/** R-ii1 (and the (iii) construction check): every recorded cycle equals its archived line bit for bit. */
export function reproduction(record: TrajectoryRecord, archive: readonly ArchivedCycle[]): ReproductionResult {
  let differing = 0;
  const examples: { tick: number; fields: string[] }[] = [];
  for (const update of record.updates) {
    const fields = archivedLineDifferences(update, archive[update.tick - 1]);
    if (fields.length === 0) continue;
    differing++;
    if (examples.length < 10) examples.push({ tick: update.tick, fields });
  }
  return {
    cycles: record.updates.length,
    differingCycles: differing,
    examples,
    passed: differing === 0 && record.updates.length > 0,
  };
}

/** R-ii5: the dual criterion recomputed from each relaxation's report; `converged` required too. */
export function convergenceProblems(record: TrajectoryRecord): string[] {
  const { relaxTol, divTol } = record.conditions;
  const problems: string[] = [];
  for (const update of record.updates) {
    const report = update.relaxation;
    const met =
      report.converged === true &&
      report.residual !== null &&
      report.residual < relaxTol &&
      report.divergenceResidual !== null &&
      report.divergenceResidual < divTol;
    if (!met) problems.push(`${record.id} tick ${update.tick}: relaxation fails the dual criterion`);
  }
  return problems;
}

export interface FieldAgreementResult {
  readonly comparedUpdates: number;
  readonly skippedUpdates: number;
  readonly maxDifference: number;
  readonly failingTicks: readonly number[];
  readonly passed: boolean;
}

/** R-ii2: at every update whose start-of-step attached sets agree, fields within 1e-6 of sigmaInfinity. */
export function fieldAgreement(
  plain: TrajectoryRecord,
  accelerated: TrajectoryRecord,
  fieldLoader: FieldLoader,
): FieldAgreementResult {
  const tolerance = fieldToleranceFor(plain.conditions.sigmaInfinity);
  const plainSet = new Set(plain.start.attached);
  const acceleratedSet = new Set(accelerated.start.attached);
  let compared = 0;
  let skipped = 0;
  let largest = 0;
  const failing: number[] = [];
  const count = Math.min(plain.updates.length, accelerated.updates.length);
  for (let at = 0; at < count; at++) {
    const left = plain.updates[at];
    const right = accelerated.updates[at];
    const same = plainSet.size === acceleratedSet.size && [...plainSet].every((cell) => acceleratedSet.has(cell));
    if (left.tick !== right.tick) throw new Error(`R-ii2 cannot align ${plain.id} and ${accelerated.id} at update ${at}`);
    if (same) {
      if (left.field === null || right.field === null) {
        failing.push(left.tick);
      } else {
        const difference = maxAbsoluteDifference(fieldLoader(plain.id, left.field), fieldLoader(accelerated.id, right.field));
        if (!(difference <= largest)) largest = difference;
        if (!(difference <= tolerance)) failing.push(left.tick);
      }
      compared++;
    } else {
      skipped++;
    }
    for (const cell of left.attached) plainSet.add(cell);
    for (const cell of right.attached) acceleratedSet.add(cell);
  }
  return { comparedUpdates: compared, skippedUpdates: skipped, maxDifference: largest, failingTicks: failing, passed: failing.length === 0 && compared > 0 };
}

export interface OrderAgreementResult {
  readonly missing: readonly string[];
  readonly oppositePairs: number;
  readonly excusedPairs: number;
  readonly unexcusedPairs: number;
  readonly passed: boolean;
}

/**
 * R-ii3: every cell either arm attaches by U2 is attached by the other by U2 + 1; a pair attached in
 * opposite orders is excused when the plain arm attaches them within one update of each other.
 */
export function orderAgreement(plain: TrajectoryRecord, accelerated: TrajectoryRecord, u2: number): OrderAgreementResult {
  const ticks = (record: TrajectoryRecord): Map<number, number> => {
    const attached = new Map<number, number>();
    for (const update of record.updates) for (const cell of update.attached) attached.set(cell, update.tick);
    return attached;
  };
  const plainTicks = ticks(plain);
  const acceleratedTicks = ticks(accelerated);
  const missing: string[] = [];
  const check = (from: Map<number, number>, to: Map<number, number>, label: string): void => {
    for (const [cell, tick] of from) {
      if (tick > u2) continue;
      const other = to.get(cell);
      if (other === undefined || other > u2 + 1) missing.push(`${label} attaches ${cell} at ${tick}; the other arm not by ${u2 + 1}`);
    }
  };
  check(plainTicks, acceleratedTicks, plain.id);
  check(acceleratedTicks, plainTicks, accelerated.id);
  const both = [...plainTicks.keys()].filter((cell) => acceleratedTicks.has(cell));
  let opposite = 0;
  let excused = 0;
  for (let first = 0; first < both.length; first++) {
    for (let second = first + 1; second < both.length; second++) {
      const p = both[first];
      const q = both[second];
      const plainOrder = Math.sign(plainTicks.get(p)! - plainTicks.get(q)!);
      const acceleratedOrder = Math.sign(acceleratedTicks.get(p)! - acceleratedTicks.get(q)!);
      if (plainOrder === 0 || acceleratedOrder === 0 || plainOrder === acceleratedOrder) continue;
      opposite++;
      if (Math.abs(plainTicks.get(p)! - plainTicks.get(q)!) <= 1) excused++;
    }
  }
  return {
    missing,
    oppositePairs: opposite,
    excusedPairs: excused,
    unexcusedPairs: opposite - excused,
    passed: missing.length === 0 && opposite === excused,
  };
}

export interface RelaxationTotals {
  readonly relaxations: number;
  readonly wallMilliseconds: number;
  readonly sweeps: number;
  readonly extrapolations: number;
  readonly extrapolationMilliseconds: number;
}

export function relaxationTotals(record: TrajectoryRecord): RelaxationTotals {
  let wall = 0;
  let sweeps = 0;
  let extrapolations = 0;
  let extrapolationMilliseconds = 0;
  for (const update of record.updates) {
    wall += update.relaxationWallMilliseconds;
    sweeps += update.relaxation.sweeps;
    extrapolations += update.lastRelaxation.extrapolations;
    extrapolationMilliseconds += update.lastRelaxation.extrapolationMilliseconds;
  }
  return { relaxations: record.updates.length, wallMilliseconds: wall, sweeps, extrapolations, extrapolationMilliseconds };
}

export interface TestIIRowResult {
  readonly row: Fw26RowTag;
  readonly plainRun: string;
  readonly acceleratedRun: string;
  readonly window: { readonly from: number; readonly through: number };
  readonly reproduction: ReproductionResult | null;
  readonly fields: FieldAgreementResult;
  readonly order: OrderAgreementResult;
  readonly convergence: readonly string[];
  readonly plain: RelaxationTotals;
  readonly accelerated: RelaxationTotals;
  readonly problems: readonly string[];
  readonly passed: boolean;
}

function windowProblems(record: TrajectoryRecord, row: Fw26Row, u2: number): string[] {
  const problems: string[] = [];
  if (record.start.tick !== row.pauseTick) problems.push(`${record.id} starts at tick ${record.start.tick}, not ${row.pauseTick}`);
  if (record.stop.reason !== "stop-rule") problems.push(stopText(record));
  const ticks = record.updates.map((update) => update.tick);
  const expected = Array.from({ length: u2 + 1 - row.pauseTick }, (_, at) => row.pauseTick + 1 + at);
  if (ticks.length !== expected.length || ticks.some((tick, at) => tick !== expected[at])) {
    problems.push(`${record.id} does not cover cycles ${row.pauseTick + 1} to ${u2 + 1}`);
  }
  return problems;
}

/**
 * Test (ii) on one row. With `substitute`, the accelerated arm is a stop-1e-6 run and only R-ii2 and
 * R-ii3 decide (R-M); its reports failing the dual criterion are the mutation's acting, not a
 * detection, and the reproduction is the unmutated plain arm's.
 */
export function evaluateTestIIRow(input: {
  readonly row: Fw26Row;
  readonly u2: number;
  readonly plain: TrajectoryRecord;
  readonly accelerated: TrajectoryRecord;
  readonly archive: readonly ArchivedCycle[];
  readonly fieldLoader: FieldLoader;
  readonly substitute?: MutationName;
}): TestIIRowResult {
  const { row, u2, plain, accelerated } = input;
  const comparison = `(ii) ${row.tag}`;
  refuseUnnamedMix(comparison, [
    { role: "plain arm", record: plain, modes: DEFAULT_MODES },
    { role: "accelerated arm", record: accelerated, modes: ACCELERATED_MODES },
  ]);
  assertUnmutated(plain, comparison);
  if (input.substitute === undefined) assertUnmutated(accelerated, comparison);
  else assertMutation(accelerated, input.substitute);
  const problems = [...windowProblems(plain, row, u2), ...windowProblems(accelerated, row, u2)];
  const reproduced = input.substitute === undefined ? reproduction(plain, input.archive) : null;
  if (reproduced !== null && !reproduced.passed) {
    problems.push(`${plain.id} does not reproduce the archive bit for bit (R-ii1): WP3 stops for the maker`);
  }
  const fields = fieldAgreement(plain, accelerated, input.fieldLoader);
  if (!fields.passed) problems.push(`fields differ beyond 1e-6 of sigmaInfinity at ${fields.failingTicks.length} ticks`);
  const order = orderAgreement(plain, accelerated, u2);
  if (!order.passed) problems.push(`order: ${order.missing.length} missing, ${order.unexcusedPairs} unexcused opposite pairs`);
  const convergence =
    input.substitute === undefined
      ? [...convergenceProblems(plain), ...convergenceProblems(accelerated)]
      : convergenceProblems(plain);
  problems.push(...convergence);
  return {
    row: row.tag,
    plainRun: plain.id,
    acceleratedRun: accelerated.id,
    window: { from: row.pauseTick + 1, through: u2 + 1 },
    reproduction: reproduced,
    fields,
    order,
    convergence,
    plain: relaxationTotals(plain),
    accelerated: relaxationTotals(accelerated),
    problems,
    passed: problems.length === 0,
  };
}

export interface G3Result {
  readonly plain: RelaxationTotals;
  readonly accelerated: RelaxationTotals;
  /** G3's ratio: total plain over total accelerated relaxation wall time. */
  readonly wallRatio: number;
  /** F7's ratio in sweeps, the accelerated runs' final plain sweeps counted. */
  readonly sweepRatio: number;
  /** R-ii4's load check: sweeps at the plain mean, extrapolations at the accelerated mean. */
  readonly loadCheckRatio: number;
  readonly reading: string;
}

/** G3's reading of its ratio (plan G3 row; R-ii4). */
export function g3Reading(wallRatio: number): string {
  if (!(wallRatio >= 3)) return "under 3: stop optimizing; plain relaxation stays the only relaxation K5 and later 3D work use";
  if (wallRatio < 10) return "from 3 to under 10: WP8 stays closed unless the maker opens it";
  return "10 or more: nothing opens, because G2 has not passed";
}

function sumTotals(totals: readonly RelaxationTotals[]): RelaxationTotals {
  return totals.reduce(
    (sum, item) => ({
      relaxations: sum.relaxations + item.relaxations,
      wallMilliseconds: sum.wallMilliseconds + item.wallMilliseconds,
      sweeps: sum.sweeps + item.sweeps,
      extrapolations: sum.extrapolations + item.extrapolations,
      extrapolationMilliseconds: sum.extrapolationMilliseconds + item.extrapolationMilliseconds,
    }),
    { relaxations: 0, wallMilliseconds: 0, sweeps: 0, extrapolations: 0, extrapolationMilliseconds: 0 },
  );
}

/** R-ii4: totals over every relaxation of the three windows, plain over accelerated. */
export function g3Ratios(rows: readonly TestIIRowResult[]): G3Result {
  const plain = sumTotals(rows.map((row) => row.plain));
  const accelerated = sumTotals(rows.map((row) => row.accelerated));
  const wallRatio = plain.wallMilliseconds / accelerated.wallMilliseconds;
  const sweepRatio = plain.sweeps / accelerated.sweeps;
  const perSweep = plain.wallMilliseconds / plain.sweeps;
  const perExtrapolation = accelerated.extrapolations > 0 ? accelerated.extrapolationMilliseconds / accelerated.extrapolations : 0;
  const loadCheckRatio =
    (plain.sweeps * perSweep) / (accelerated.sweeps * perSweep + accelerated.extrapolations * perExtrapolation);
  return { plain, accelerated, wallRatio, sweepRatio, loadCheckRatio, reading: g3Reading(wallRatio) };
}

/** F7, marked on G3's ratio in sweeps (plan marking rules): 10 to 30, bounds inclusive. */
export function markF7(sweepRatio: number): ForecastMark {
  return {
    id: "F7",
    statement: "Accelerated relaxation needs 10 to 30 times fewer sweeps at N64",
    outcome: sweepRatio >= 10 && sweepRatio <= 30 ? "hit" : "miss",
    detail: `plain over accelerated sweeps ${sweepRatio}`,
  };
}

/** F37, marked on R-ii4's G3 ratio: 3 to 10, bounds inclusive. */
export function markF37(wallRatio: number): ForecastMark {
  return {
    id: "F37",
    statement: "G3's wall ratio, total plain over total accelerated relaxation wall time on (ii)'s three rows, lies in 3 to 10",
    outcome: wallRatio >= 3 && wallRatio <= 10 ? "hit" : "miss",
    detail: `plain over accelerated relaxation wall time ${wallRatio}`,
  };
}

// ---------------------------------------------------------------------------------------------
// Test (iii): R-iii1, R-iii2, F31 and F38.

/** R-iii1: a run's groups, split at the cutoff; post-switch groups have time strictly after it. */
export function splitAtCutoff(record: TrajectoryRecord, cutoffSeconds: number): { readonly pre: Group[]; readonly post: Group[] } {
  const groups = groupsOf(record);
  return { pre: groups.filter((group) => !(group.time > cutoffSeconds)), post: groups.filter((group) => group.time > cutoffSeconds) };
}

export interface TestIIIRowResult {
  readonly run: string;
  readonly row: Fw26RowTag;
  readonly postSwitchGroups: number;
  readonly cells: number;
  /** Archived update time minus group time at the cell where its magnitude is largest. */
  readonly largestTimeDifference: number | null;
  readonly largestTimeDifferenceCell: number | null;
  readonly missing: readonly number[];
  readonly order: OrderResult;
  readonly problems: readonly string[];
  readonly passed: boolean;
}

/** R-iii2 for one event run and one archived row, through the run's tenth post-switch group. */
export function evaluateTestIIIRow(input: {
  readonly run: TrajectoryRecord;
  readonly row: Fw26Row;
  readonly archive: readonly ArchivedCycle[];
  /** The archived row's tenth post-switch batch (U1): the archive is read through the update after it. */
  readonly tenthCycle: number;
}): TestIIIRowResult {
  const { run, row } = input;
  refuseUnnamedMix(`(iii) ${run.id} against ${row.id}`, [{ role: "event run", record: run, modes: EVENT_MODES }]);
  assertUnmutated(run, `(iii) ${run.id}`);
  const history = run.conditions.experimentalBasalWidthHistory;
  if (history === null) throw new Error(`(iii) refuses ${run.id}: it ran without a width history`);
  const problems: string[] = [];
  if (run.stop.reason !== "stop-rule") problems.push(stopText(run));
  const { pre, post } = splitAtCutoff(run, history.cutoffSeconds);
  if (post.length < TEST_III_POST_SWITCH_GROUPS) problems.push(`${run.id} has ${post.length} post-switch groups, not ${TEST_III_POST_SWITCH_GROUPS}`);
  const compared = [...pre, ...post.slice(0, TEST_III_POST_SWITCH_GROUPS)];
  const archived = archivedAttachments(input.archive, input.tenthCycle + 1);
  const missing: number[] = [];
  const items: OrderItem[] = [];
  let largest: number | null = null;
  let largestCell: number | null = null;
  for (const group of compared) {
    for (const cell of group.cells) {
      const attachment = archived.get(cell);
      if (attachment === undefined) {
        missing.push(cell);
        continue;
      }
      const difference = attachment.time - group.time;
      if (largest === null || Math.abs(difference) > Math.abs(largest)) {
        largest = difference;
        largestCell = cell;
      }
      items.push({ cell, groupTime: group.time, ordinal: attachment.ordinal, step: attachment.step });
    }
  }
  const order = orderRule(items);
  if (missing.length > 0) problems.push(`${missing.length} cells of the run's groups are not attached by the archive through cycle ${input.tenthCycle + 1}`);
  if (order.unexcused > 0) problems.push(`${order.unexcused} unexcused order violations`);
  return {
    run: run.id,
    row: row.tag,
    postSwitchGroups: post.length,
    cells: compared.reduce((sum, group) => sum + group.cells.length, 0),
    largestTimeDifference: largest,
    largestTimeDifferenceCell: largestCell,
    missing: missing.sort((left, right) => left - right),
    order,
    problems,
    passed: problems.length === 0,
  };
}

/** F38, marked on R-iii2's c00625 pass rule. */
export function markF38(c00625: TestIIIRowResult): ForecastMark {
  return {
    id: "F38",
    statement: "In (iii) the c00625 row matches its matched run's order, apart from ties",
    outcome: c00625.passed ? "hit" : "miss",
    detail: c00625.passed ? "no missing cell and no unexcused order violation" : c00625.problems.join("; "),
  };
}

export interface F31Result {
  readonly mark: ForecastMark;
  /** The run's post-switch group that completes the union, 1-based, or null when none does. */
  readonly completingGroup: number | null;
  readonly exactUnion: boolean;
  readonly order: OrderResult | null;
  /** The literal reading, reported beside the mark with every group's size and time. */
  readonly literal: {
    readonly firstNineEqualTheNineBatches: boolean;
    readonly tenthEqualsLateral24: boolean;
    readonly groups: readonly { readonly size: number; readonly time: number }[];
  };
}

function setsEqual(left: readonly number[], right: readonly number[]): boolean {
  if (left.length !== right.length) return false;
  const set = new Set(left);
  return set.size === left.length && right.every((cell) => set.has(cell));
}

/**
 * F31 on iii-4p375 by item 8: hole-filled cells moved by the mapping, then (iii)'s order rule with
 * each archived batch's deltaTimeSeconds as its default step. It hits when the run's post-switch
 * groups, up to the first that completes the union of the ten mapped batches, attach exactly that
 * union with no unexcused violation. Not marked while the c00625 batch check fails.
 */
export function markF31(run: TrajectoryRecord, mapping: F31Mapping, check: BatchCheck): F31Result {
  if (run.id !== "iii-4p375") throw new Error(`F31 is marked on iii-4p375, not ${run.id}`);
  refuseUnnamedMix("(iii) F31", [{ role: "event run", record: run, modes: EVENT_MODES }]);
  assertUnmutated(run, "F31");
  const history = run.conditions.experimentalBasalWidthHistory;
  if (history === null) throw new Error("F31 refuses a run without a width history");
  const { post } = splitAtCutoff(run, history.cutoffSeconds);
  const mappedPost = mapping.batches.filter((batch) => batch.postSwitchIndex !== null);
  const literal = {
    firstNineEqualTheNineBatches:
      post.length >= 9 && mappedPost.length >= 9 && mappedPost.slice(0, 9).every((batch, at) => setsEqual(post[at].cells, batch.originalCells)),
    tenthEqualsLateral24: post.length >= 10 && mappedPost.length >= 10 && setsEqual(post[9].cells, mappedPost[9].originalCells),
    groups: post.map((group) => ({ size: group.cells.length, time: group.time })),
  };
  if (!check.passed) {
    return {
      mark: { id: "F31", statement: "", outcome: "not-marked", detail: "the c00625 batch check failed; the maker reads it first" },
      completingGroup: null,
      exactUnion: false,
      order: null,
      literal,
    };
  }
  const union = new Set(mapping.union);
  const attached = new Set<number>();
  let completing: number | null = null;
  let outside = false;
  for (let at = 0; at < post.length && completing === null; at++) {
    for (const cell of post[at].cells) {
      attached.add(cell);
      if (!union.has(cell)) outside = true;
    }
    if ([...union].every((cell) => attached.has(cell))) completing = at + 1;
  }
  const exactUnion = completing !== null && !outside && attached.size === union.size;
  const batchOf = new Map<number, { ordinal: number; step: number }>();
  mapping.batches.forEach((batch, ordinal) => {
    for (const cell of batch.cells) batchOf.set(cell, { ordinal, step: batch.deltaTimeSeconds });
  });
  let order: OrderResult | null = null;
  if (completing !== null) {
    const items: OrderItem[] = [];
    for (const group of post.slice(0, completing)) {
      for (const cell of group.cells) {
        const batch = batchOf.get(cell);
        if (batch !== undefined && union.has(cell)) items.push({ cell, groupTime: group.time, ordinal: batch.ordinal, step: batch.step });
      }
    }
    order = orderRule(items);
  }
  const hit = exactUnion && order !== null && order.unexcused === 0;
  return {
    mark: {
      id: "F31",
      statement:
        "In (iii) the exact-4.375 s event-stepping run repeats the nine shared post-switch groups and attaches the 24-site lateral group tenth",
      outcome: hit ? "hit" : "miss",
      detail:
        completing === null
          ? "the run's post-switch groups never complete the union of the ten mapped batches"
          : `union completed by post-switch group ${completing}; exactly the union: ${String(exactUnion)}; ` +
            `unexcused order violations: ${order?.unexcused ?? "n/a"}`,
    },
    completingGroup: completing,
    exactUnion,
    order,
    literal,
  };
}

// ---------------------------------------------------------------------------------------------
// Test (iv): R-iv1 to R-iv5.

export interface TestIVRowResult {
  readonly row: string;
  readonly offThrows: boolean;
  readonly offError: string | null;
  readonly onCompleted: boolean;
  readonly cycleChecks: readonly {
    readonly tick: number;
    readonly criteriaMet: boolean;
    readonly symmetryError: number | null;
    readonly attachedBatchD6h: boolean | null;
    readonly fieldOrbitBreaks: number | null;
    readonly ledgerRelativeDifference: number | null;
    readonly completionsFinalSweep: number;
    readonly completionsAllSweeps: number;
  }[];
  readonly failingCellPair: unknown;
  readonly problems: readonly string[];
  readonly passed: boolean;
}

function relativeDifference(left: number, right: number): number {
  const scale = Math.max(Math.abs(left), Math.abs(right));
  return scale === 0 ? 0 : Math.abs(left - right) / scale;
}

/** R-iv1 on one retained checkpoint: option off throws today's message; option on completes two cycles. */
export function evaluateTestIVRow(row: Ex18Row, off: TrajectoryRecord, on: TrajectoryRecord): TestIVRowResult {
  refuseUnnamedMix(`(iv) ${row.tag}`, [
    { role: "option off", record: off, modes: DEFAULT_MODES },
    { role: "option on", record: on, modes: COMPLETION_MODES },
  ]);
  assertUnmutated(off, "(iv)");
  assertUnmutated(on, "(iv)");
  const problems: string[] = [];
  const expected = ex18ExpectedThrow(row);
  const offThrows = off.stop.reason === "error" && off.stop.error === expected && off.updates.length === 0 && off.start.tick === row.tick;
  if (!offThrows) problems.push(`option off does not throw the existing message at tick ${row.tick}: ${stopText(off)}`);
  const onProblems: string[] = [];
  if (on.start.tick !== row.tick) onProblems.push(`option on starts at tick ${on.start.tick}, not ${row.tick}`);
  if (on.stop.reason !== "stop-rule" || on.updates.length !== 2) onProblems.push(`option on did not complete two cycles: ${stopText(on)}`);
  const cycleChecks = on.updates.map((update) => {
    const report = update.relaxation;
    const criteriaMet =
      report.converged === true &&
      report.residual !== null &&
      report.residual < on.conditions.relaxTol &&
      report.divergenceResidual !== null &&
      report.divergenceResidual < on.conditions.divTol;
    const checks = update.checks;
    const placed = update.ledgers.fillIncrement + update.ledgers.saturationClippedIncrement;
    const ledgerRelativeDifference = checks === null ? null : relativeDifference(placed, checks.demandRecomputed);
    if (!criteriaMet) onProblems.push(`tick ${update.tick}: relaxation fails the dual criterion`);
    if (update.surface === null) onProblems.push(`tick ${update.tick}: no update`);
    if (checks === null) {
      onProblems.push(`tick ${update.tick}: no R-iv1 checks recorded`);
    } else {
      if (checks.symmetryError !== 0) onProblems.push(`tick ${update.tick}: symmetryError ${checks.symmetryError}`);
      if (!checks.attachedBatchD6h) onProblems.push(`tick ${update.tick}: attached batch not D6h-invariant`);
      if (checks.fieldOrbitBreaks !== 0) onProblems.push(`tick ${update.tick}: ${checks.fieldOrbitBreaks} broken orbits of the field`);
      if (!(ledgerRelativeDifference !== null && ledgerRelativeDifference <= LEDGER_RELATIVE_TOLERANCE)) {
        onProblems.push(`tick ${update.tick}: placed fill plus clipping differs from the rebuilt demand by ${String(ledgerRelativeDifference)}`);
      }
    }
    return {
      tick: update.tick,
      criteriaMet,
      symmetryError: checks?.symmetryError ?? null,
      attachedBatchD6h: checks?.attachedBatchD6h ?? null,
      fieldOrbitBreaks: checks?.fieldOrbitBreaks ?? null,
      ledgerRelativeDifference,
      completionsFinalSweep: update.lastRelaxation.zeroCrossingCompletionsFinalSweep,
      completionsAllSweeps: update.lastRelaxation.zeroCrossingCompletionsAllSweeps,
    };
  });
  const onCompleted = onProblems.length === 0;
  problems.push(...onProblems);
  return {
    row: row.rowId,
    offThrows,
    offError: off.stop.error,
    onCompleted,
    cycleChecks,
    failingCellPair: on.updates[0]?.checks?.failingCellPair ?? null,
    problems,
    passed: problems.length === 0,
  };
}

/** F33: with the option on, all three checkpoints complete the failing relaxation and the next cycle. */
export function markF33(rows: readonly TestIVRowResult[]): ForecastMark {
  const completed = rows.filter((row) => row.onCompleted).length;
  return {
    id: "F33",
    statement:
      "With the zero-crossing completion on, all three retained failure checkpoints complete the failing relaxation and the next cycle, every check passing",
    outcome: rows.length === 3 && completed === 3 ? "hit" : "miss",
    detail: `${completed} of ${rows.length} complete both relaxations and updates with every check passing`,
  };
}

export interface KnownAnswerRerunResult {
  readonly rows: number;
  readonly missing: readonly string[];
  readonly differingRows: readonly { readonly id: string; readonly fields: readonly string[] }[];
  /** Listed, not compared (R-iv5). */
  readonly listedRunBlocks: readonly { readonly id: string; readonly run: unknown }[];
  readonly listedCalls: readonly string[];
  readonly completions: readonly { readonly id: string; readonly boundaryZeroCrossing: unknown; readonly zeroCrossingCompletions: unknown }[];
  readonly tableDifferences: readonly string[];
  readonly listedTableWallSeconds: readonly { readonly id: string; readonly rerun: unknown; readonly committed: unknown }[];
  readonly passed: boolean;
}

/**
 * R-iv5: each rerun row equals its committed row in every field outside its `run` block, which is
 * listed with the new flag and count; `relaxation.calls` is listed instead of compared for a rerun
 * row that resumed. The table from the rerun rows equals the committed one but for the copied
 * wallSeconds, which are listed.
 */
export function compareKnownAnswerRerun(input: {
  readonly rerunRows: ReadonlyMap<string, Record<string, unknown>>;
  readonly committedRows: ReadonlyMap<string, Record<string, unknown>>;
  readonly rerunTable: Record<string, unknown>;
  readonly committedTable: Record<string, unknown>;
}): KnownAnswerRerunResult {
  const missing: string[] = [];
  const differing: { id: string; fields: string[] }[] = [];
  const listedRunBlocks: { id: string; run: unknown }[] = [];
  const listedCalls: string[] = [];
  const completions: { id: string; boundaryZeroCrossing: unknown; zeroCrossingCompletions: unknown }[] = [];
  for (const [id, committed] of input.committedRows) {
    const rerun = input.rerunRows.get(id);
    if (rerun === undefined) {
      missing.push(id);
      continue;
    }
    const run = (rerun.run ?? {}) as Record<string, unknown>;
    listedRunBlocks.push({ id, run });
    completions.push({ id, boundaryZeroCrossing: run.boundaryZeroCrossing, zeroCrossingCompletions: run.zeroCrossingCompletions });
    const resumed = Array.isArray(run.resumedAtSweeps) && run.resumedAtSweeps.length > 0;
    const fields: string[] = [];
    if (run.boundaryZeroCrossing !== "complete") fields.push("run.boundaryZeroCrossing");
    if (run.zeroCrossingCompletions !== 0) fields.push("run.zeroCrossingCompletions");
    const keys = new Set([...Object.keys(committed), ...Object.keys(rerun)]);
    for (const key of keys) {
      if (key === "run") continue;
      let left = committed[key];
      let right = rerun[key];
      if (key === "relaxation" && resumed) {
        listedCalls.push(id);
        left = { ...(left as Record<string, unknown>), calls: undefined };
        right = { ...(right as Record<string, unknown>), calls: undefined };
      }
      if (JSON.stringify(left) !== JSON.stringify(right)) fields.push(key);
    }
    if (fields.length > 0) differing.push({ id, fields });
  }
  for (const id of input.rerunRows.keys()) if (!input.committedRows.has(id)) differing.push({ id, fields: ["not a committed row"] });
  const tableDifferences: string[] = [];
  const listedTableWallSeconds: { id: string; rerun: unknown; committed: unknown }[] = [];
  const stripWall = (table: Record<string, unknown>): Record<string, unknown> => ({
    ...table,
    rows: ((table.rows ?? []) as Record<string, unknown>[]).map((row) => ({ ...row, wallSeconds: undefined })),
  });
  const committedRows = (input.committedTable.rows ?? []) as Record<string, unknown>[];
  const rerunTableRows = (input.rerunTable.rows ?? []) as Record<string, unknown>[];
  for (const row of committedRows) {
    const other = rerunTableRows.find((candidate) => candidate.id === row.id);
    listedTableWallSeconds.push({ id: String(row.id), rerun: other?.wallSeconds, committed: row.wallSeconds });
  }
  const left = stripWall(input.committedTable);
  const right = stripWall(input.rerunTable);
  for (const key of new Set([...Object.keys(left), ...Object.keys(right)])) {
    if (JSON.stringify(left[key]) !== JSON.stringify(right[key])) tableDifferences.push(key);
  }
  return {
    rows: input.committedRows.size,
    missing,
    differingRows: differing,
    listedRunBlocks,
    listedCalls,
    completions,
    tableDifferences,
    listedTableWallSeconds,
    passed: missing.length === 0 && differing.length === 0 && tableDifferences.length === 0 && input.committedRows.size > 0,
  };
}

// ---------------------------------------------------------------------------------------------
// Mutations (R-M): acting checks, substitution and outcomes.

export interface ActingResult {
  readonly acting: boolean;
  readonly detail: string;
}

/** Each mutation's acting check, read from fields its runs already record (R-M). */
export function actingCheck(name: MutationName, record: TrajectoryRecord): ActingResult {
  assertMutation(record, name);
  switch (name) {
    case "step-x1p1": {
      let largest = 0;
      for (const update of record.updates) {
        const clip = update.maxCompletionClipping;
        if (clip !== null && clip > largest) largest = clip;
      }
      return { acting: largest > COMPLETION_CLIPPING_BOUND, detail: `largest completion clipping ${largest}` };
    }
    case "far-field-off": {
      const bound = fieldToleranceFor(record.conditions.sigmaInfinity);
      const exceeding = record.updates.filter((update) => update.shellTargetDifference !== null && update.shellTargetDifference > bound).length;
      return {
        acting: record.farFieldUpdates === 0 && exceeding > 0,
        detail: `${record.farFieldUpdates} far-field updates; ${exceeding} updates with a shell-target difference above 1e-6 of sigmaInfinity`,
      };
    }
    case "stop-1e-6": {
      const { relaxTol, divTol } = record.conditions;
      const failing = record.updates.filter((update) => {
        const report = update.relaxation;
        const unmutated =
          report.residual !== null && report.residual < relaxTol && report.divergenceResidual !== null && report.divergenceResidual < divTol;
        return update.surface !== null && !unmutated;
      }).length;
      return { acting: failing > 0, detail: `${failing} accepted relaxations fail the unmutated dual criterion` };
    }
  }
}

/** A mutated run that throws, leaves a relaxation unconverged, stops early or shows no acting (R-M). */
export function executionFailure(name: MutationName, record: TrajectoryRecord): string | null {
  if (record.stop.reason !== "stop-rule") return stopText(record);
  const acting = actingCheck(name, record);
  return acting.acting ? null : `no acting: ${acting.detail}`;
}

export type SubstitutionLabel = "detected" | "insensitive" | "failed-execution";

export interface MutationOutcome {
  readonly name: MutationName;
  readonly substitutedIn: string;
  readonly perCase: readonly {
    readonly where: string;
    readonly run: string;
    readonly label: SubstitutionLabel;
    readonly detail: string;
  }[];
  /** True when the test with the mutated runs in place fails as a whole; null after a failed execution. */
  readonly testFailsAsWhole: boolean | null;
  readonly meetsRecord: boolean | null;
}

// ---------------------------------------------------------------------------------------------
// The table: every registered run read, every criterion and mark recomputed.

export interface ConstructionReceipt {
  readonly record: TrajectoryRecord;
}

export interface TableBundle {
  readonly records: ReadonlyMap<string, TrajectoryRecord>;
  readonly inputs: InputsReceipt | null;
  readonly archives: Readonly<Partial<Record<Fw26RowTag, readonly ArchivedCycle[]>>>;
  readonly construction: TrajectoryRecord | null;
  readonly knownAnswer: {
    readonly rerunRows: ReadonlyMap<string, Record<string, unknown>>;
    readonly committedRows: ReadonlyMap<string, Record<string, unknown>>;
    readonly rerunTable: Record<string, unknown> | null;
    readonly committedTable: Record<string, unknown>;
  } | null;
  readonly fieldLoader: FieldLoader;
}

/** Everything the table needs that is not yet there; the table refuses to assemble while any is (B1, B2). */
export function missingForTable(bundle: TableBundle): string[] {
  const missing: string[] = [];
  for (const run of REGISTERED_RUNS) if (!bundle.records.has(run.id)) missing.push(`run ${run.id}`);
  if (bundle.inputs === null) missing.push("the inputs receipt");
  for (const row of FW26_ROWS) if (bundle.archives[row.tag] === undefined) missing.push(`the ${row.tag} archived events`);
  if (bundle.construction === null) missing.push("the (iii) construction check");
  if (bundle.knownAnswer === null || bundle.knownAnswer.rerunTable === null) missing.push("the 34-row rerun and its table");
  return missing;
}

export interface OracleModesTable {
  readonly schema: typeof TABLE_SCHEMA;
  readonly label: typeof ORACLE_MODES_LABEL;
  readonly claimBoundary: string;
  readonly inputs: { readonly passed: boolean; readonly problems: readonly string[] };
  readonly construction: ReproductionResult & { readonly run: string };
  readonly testI: { readonly cases: readonly TestICaseResult[]; readonly passed: boolean };
  readonly testII: { readonly rows: readonly TestIIRowResult[]; readonly passed: boolean; readonly g3: G3Result };
  readonly testIII: {
    readonly rows: readonly TestIIIRowResult[];
    readonly reported: readonly TestIIIRowResult[];
    readonly c00625Passed: boolean;
    readonly f31: F31Result;
  };
  readonly testIV: {
    readonly rows: readonly TestIVRowResult[];
    readonly knownAnswer: KnownAnswerRerunResult;
    readonly passed: boolean;
  };
  readonly mutations: readonly MutationOutcome[];
  readonly forecasts: readonly ForecastMark[];
  /** Every record read: the three mode values, the fill-CFL and the three counts (item 1). */
  readonly records: readonly {
    readonly id: string;
    readonly steppingMode: string;
    readonly relaxationMode: string;
    readonly boundaryZeroCrossing: string;
    readonly cflFill: number | "not-applicable";
    readonly zeroTimeTopologyUpdates: number;
    readonly farFieldUpdates: number;
    readonly zeroCrossingCompletions: number;
    readonly mutation: string | null;
    readonly stop: string;
  }[];
}

function requireRecord(records: ReadonlyMap<string, TrajectoryRecord>, id: string): TrajectoryRecord {
  const record = records.get(id);
  if (record === undefined) throw new Error(`the table lacks run ${id}`);
  return record;
}

/**
 * Assemble the table from records only. Refused while anything registered is missing, when a record
 * lacks a mode field or a count, when a run's modes or mutation are not its registered ones, and when
 * a comparison mixes modes outside the named ones.
 */
export function assembleOracleModesTable(bundle: TableBundle): OracleModesTable {
  const missing = missingForTable(bundle);
  if (missing.length > 0) throw new Error(`refusing to assemble the table: missing ${missing.join(", ")}`);
  const records = new Map<string, TrajectoryRecord>();
  for (const run of REGISTERED_RUNS) {
    const record = validateRecord(bundle.records.get(run.id), `record ${run.id}`);
    if (record.id !== run.id) throw new Error(`record ${run.id} holds run ${record.id}`);
    if (!sameModes(modesOf(record), expectedModes(run))) {
      throw new Error(`record ${run.id} ran ${modeText(modesOf(record))}, not its registered ${modeText(expectedModes(run))}`);
    }
    if ((record.mutation?.name ?? null) !== run.mutation) {
      throw new Error(`record ${run.id} carries mutation ${record.mutation?.name ?? "none"}, not ${run.mutation ?? "none"}`);
    }
    records.set(run.id, record);
  }
  const inputs = bundle.inputs as InputsReceipt;
  const archives = bundle.archives as Record<Fw26RowTag, readonly ArchivedCycle[]>;
  const loader = bundle.fieldLoader;

  // The (iii) construction check: the harness's default build reproduces the archived c00625 prefix.
  const construction = validateRecord(bundle.construction, "the construction check");
  refuseUnnamedMix("the (iii) construction check", [{ role: "default build", record: construction, modes: DEFAULT_MODES }]);
  const constructionResult = { run: construction.id, ...reproduction(construction, archives.c00625) };

  // Test (i).
  const testICases: TestICaseResult[] = [];
  const stopSeconds = new Map<string, number>();
  for (const policy of ["v6", "v7"] as const) {
    for (const testCase of TEST_I_CASES) {
      const event = requireRecord(records, testIRunId(policy, testCase.tag, "event"));
      let seconds = Number.NaN;
      try {
        seconds = defaultStopSeconds(event);
      } catch {
        seconds = Number.NaN;
      }
      stopSeconds.set(`${policy}-${testCase.tag}`, seconds);
      const defaults = Object.fromEntries(
        TEST_I_DEFAULT_ARMS.map(({ arm }) => [arm, requireRecord(records, testIRunId(policy, testCase.tag, arm))]),
      ) as Record<TestIDefaultArm, TrajectoryRecord>;
      testICases.push(
        evaluateTestICase({ policy, caseTag: testCase.tag, event, defaults, defaultStopSeconds: seconds, fieldLoader: loader }),
      );
    }
  }

  // Test (ii).
  const rowInputs = new Map(inputs.fw26.rows.map((row) => [row.tag, row]));
  const testIIRows = FW26_ROWS.map((row) => {
    const derived = rowInputs.get(row.tag);
    if (derived === undefined) throw new Error(`the inputs receipt lacks row ${row.tag}`);
    return evaluateTestIIRow({
      row,
      u2: derived.u2,
      plain: requireRecord(records, testIIRunId(row.tag, "plain")),
      accelerated: requireRecord(records, testIIRunId(row.tag, "accelerated")),
      archive: archives[row.tag],
      fieldLoader: loader,
    });
  });
  const g3 = g3Ratios(testIIRows);

  // Test (iii).
  const tenth = (tag: Fw26RowTag): number => {
    const derived = rowInputs.get(tag);
    if (derived === undefined) throw new Error(`the inputs receipt lacks row ${tag}`);
    return derived.tenthPostSwitchCycle;
  };
  const testIIIRows = FW26_ROWS.map((row) =>
    evaluateTestIIIRow({ run: requireRecord(records, `iii-${row.tag}`), row, archive: archives[row.tag], tenthCycle: tenth(row.tag) }),
  );
  const reported = FW26_ROWS.map((row) =>
    evaluateTestIIIRow({ run: requireRecord(records, "iii-4p375"), row, archive: archives[row.tag], tenthCycle: tenth(row.tag) }),
  );
  const c00625 = testIIIRows.find((result) => result.row === "c00625")!;
  const f31 = markF31(requireRecord(records, "iii-4p375"), inputs.fw26.f31Mapping, inputs.fw26.c00625BatchCheck);

  // Test (iv).
  const testIVRows = EX18_ROWS.map((row) =>
    evaluateTestIVRow(row, requireRecord(records, `iv-${row.tag}-off`), requireRecord(records, `iv-${row.tag}-on`)),
  );
  const knownAnswerInput = bundle.knownAnswer!;
  const knownAnswer = compareKnownAnswerRerun({
    rerunRows: knownAnswerInput.rerunRows,
    committedRows: knownAnswerInput.committedRows,
    rerunTable: knownAnswerInput.rerunTable as Record<string, unknown>,
    committedTable: knownAnswerInput.committedTable,
  });

  // Mutations, substituted in their tests and evaluated by those tests' own criteria (R-M).
  const caseResultWith = (
    policy: PolicyTag,
    caseTag: TestICaseTag,
    event: TrajectoryRecord,
    substitute: MutationName,
  ): TestICaseResult => {
    const defaults = Object.fromEntries(
      TEST_I_DEFAULT_ARMS.map(({ arm }) => [arm, requireRecord(records, testIRunId(policy, caseTag, arm))]),
    ) as Record<TestIDefaultArm, TrajectoryRecord>;
    const seconds = stopSeconds.get(`${policy}-${caseTag}`)!;
    return evaluateTestICase({ policy, caseTag, event, defaults, defaultStopSeconds: seconds, fieldLoader: loader, substitute });
  };
  const testIMutation = (name: "step-x1p1" | "far-field-off", arm: "step1p1" | "farfield-off"): MutationOutcome => {
    const perCase: MutationOutcome["perCase"][number][] = [];
    const wholeTest: boolean[] = [];
    let failedExecution = false;
    for (const policy of ["v6", "v7"] as const) {
      for (const testCase of TEST_I_CASES) {
        const substituted = arm === "step1p1" || testCase.tag === "m15";
        if (!substituted) {
          wholeTest.push(testICases.find((result) => result.policy === policy && result.caseTag === testCase.tag)!.passed);
          continue;
        }
        const run = requireRecord(records, testIRunId(policy, testCase.tag, arm));
        const failure = executionFailure(name, run);
        if (failure !== null) {
          failedExecution = true;
          perCase.push({ where: `${policy} ${testCase.tag}`, run: run.id, label: "failed-execution", detail: failure });
          continue;
        }
        const result = caseResultWith(policy, testCase.tag, run, name);
        wholeTest.push(result.passed);
        perCase.push({
          where: `${policy} ${testCase.tag}`,
          run: run.id,
          label: result.passed ? "insensitive" : "detected",
          detail: result.passed ? "the case still passes" : result.problems.join("; "),
        });
      }
    }
    const fails = failedExecution ? null : wholeTest.some((passed) => !passed);
    return { name, substitutedIn: MUTATIONS[name].substitutedIn, perCase, testFailsAsWhole: fails, meetsRecord: fails };
  };
  const stopMutation = ((): MutationOutcome => {
    const perCase: MutationOutcome["perCase"][number][] = [];
    const wholeTest: boolean[] = [];
    let failedExecution = false;
    for (const row of FW26_ROWS) {
      const run = requireRecord(records, testIIRunId(row.tag, "stop-1e-6"));
      const failure = executionFailure("stop-1e-6", run);
      if (failure !== null) {
        failedExecution = true;
        perCase.push({ where: row.tag, run: run.id, label: "failed-execution", detail: failure });
        continue;
      }
      const result = evaluateTestIIRow({
        row,
        u2: rowInputs.get(row.tag)!.u2,
        plain: requireRecord(records, testIIRunId(row.tag, "plain")),
        accelerated: run,
        archive: archives[row.tag],
        fieldLoader: loader,
        substitute: "stop-1e-6",
      });
      const passes = result.fields.passed && result.order.passed;
      wholeTest.push(passes);
      perCase.push({
        where: row.tag,
        run: run.id,
        label: passes ? "insensitive" : "detected",
        detail: passes ? "R-ii2 and R-ii3 still pass" : `R-ii2 ${String(result.fields.passed)}, R-ii3 ${String(result.order.passed)}`,
      });
    }
    const fails = failedExecution ? null : wholeTest.some((passes) => !passes);
    return { name: "stop-1e-6", substitutedIn: MUTATIONS["stop-1e-6"].substitutedIn, perCase, testFailsAsWhole: fails, meetsRecord: fails };
  })();
  const mutations = [testIMutation("step-x1p1", "step1p1"), testIMutation("far-field-off", "farfield-off"), stopMutation];

  const testIPassed = testICases.every((result) => result.passed);
  const testIIPassed = testIIRows.every((row) => row.passed);
  const testIVPassed = testIVRows.every((row) => row.passed) && knownAnswer.passed;
  const forecasts: ForecastMark[] = [
    markF7(g3.sweepRatio),
    {
      id: "F30",
      statement: "Test (i) passes for both policies in all three cases",
      outcome: testIPassed ? "hit" : "miss",
      detail: `${testICases.filter((result) => result.passed).length} of ${testICases.length} cases pass`,
    },
    f31.mark,
    {
      id: "F32",
      statement: "In G3 accelerated and plain fields agree within 1e-6 of sigmaInfinity at every matched tick",
      outcome: testIIRows.every((row) => row.fields.passed) ? "hit" : "miss",
      detail: `largest field difference ${Math.max(...testIIRows.map((row) => row.fields.maxDifference))}`,
    },
    markF33(testIVRows),
    markF37(g3.wallRatio),
    markF38(c00625),
  ];
  return {
    schema: TABLE_SCHEMA,
    label: ORACLE_MODES_LABEL,
    claimBoundary: ORACLE_MODES_CLAIM_BOUNDARY,
    inputs: { passed: inputs.passed, problems: inputs.problems },
    construction: constructionResult,
    testI: { cases: testICases, passed: testIPassed },
    testII: { rows: testIIRows, passed: testIIPassed, g3 },
    testIII: { rows: testIIIRows, reported, c00625Passed: c00625.passed, f31 },
    testIV: { rows: testIVRows, knownAnswer, passed: testIVPassed },
    mutations,
    forecasts,
    records: [...records.values()].map((record) => ({
      id: record.id,
      steppingMode: record.steppingMode,
      relaxationMode: record.relaxationMode,
      boundaryZeroCrossing: record.boundaryZeroCrossing,
      cflFill: record.cflFill,
      zeroTimeTopologyUpdates: record.zeroTimeTopologyUpdates,
      farFieldUpdates: record.farFieldUpdates,
      zeroCrossingCompletions: record.zeroCrossingCompletions,
      mutation: record.mutation?.name ?? null,
      stop: record.stop.reason,
    })),
  };
}

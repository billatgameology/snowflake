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
  type RunSpec,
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

/**
 * "not-marked": the maker reads it first (F31 while the c00625 batch check fails). "not-evaluated":
 * its test did not start, so it is neither hit nor miss (F31 and F38 when the (iii) construction
 * check did not pass).
 */
export type ForecastOutcome = "hit" | "miss" | "not-marked" | "not-evaluated";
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
  /**
   * Default arms with no record, admitted only when the case's unmutated event run ended by a named
   * stop, so that they could not start (no T_N); the case is then not met (N5). Empty otherwise.
   */
  readonly absentDefaults: readonly TestIDefaultArm[];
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
    absentDefaults: [],
    problems,
    passed: problems.length === 0,
  };
}

function perArm<T>(value: () => T): Record<TestIDefaultArm, T> {
  return Object.fromEntries(TEST_I_DEFAULT_ARMS.map(({ arm }) => [arm, value()])) as unknown as Record<TestIDefaultArm, T>;
}

/**
 * The stop by which an unmutated (i) event run ended when it was not its stop rule (contact, a
 * stall, an unconverged relaxation, a throw), or null. Such a run has no T_N, so its case's four
 * default runs cannot start (item 6) and the table admits their absence (N5).
 */
export function namedEventStop(event: unknown): string | null {
  const stop = (event as { stop?: { reason?: unknown } } | null | undefined)?.stop?.reason;
  return typeof stop === "string" && stop !== "stop-rule" ? stop : null;
}

/**
 * Test (i) for a case whose unmutated event run ended by a named stop and whose default runs are
 * therefore absent (N5): not met, with nothing compared. In a mutation's substitution the event run
 * is the mutated one, and the defaults are still those the unmutated run could not start.
 */
export function stoppedEventCase(input: {
  readonly policy: PolicyTag;
  readonly caseTag: TestICaseTag;
  /** The unmutated event run, whose named stop left the defaults unstarted. */
  readonly unmutatedEvent: TrajectoryRecord;
  readonly absentDefaults: readonly TestIDefaultArm[];
  /** In a substitution: the mutated event run and its mutation (R-M). */
  readonly substituted?: { readonly event: TrajectoryRecord; readonly name: MutationName };
}): TestICaseResult {
  const { unmutatedEvent } = input;
  const comparison = `(i) ${input.policy} ${input.caseTag}`;
  const stop = namedEventStop(unmutatedEvent);
  if (stop === null) throw new Error(`${comparison}: ${unmutatedEvent.id} did not end by a named stop`);
  if (input.absentDefaults.length === 0) throw new Error(`${comparison}: no default run is absent`);
  assertUnmutated(unmutatedEvent, comparison);
  const event = input.substituted?.event ?? unmutatedEvent;
  if (input.substituted !== undefined) assertMutation(event, input.substituted.name);
  refuseUnnamedMix(comparison, [
    { role: "event run", record: unmutatedEvent, modes: EVENT_MODES },
    { role: "substituted event run", record: event, modes: EVENT_MODES },
  ]);
  const testCase = TEST_I_CASES.find((candidate) => candidate.tag === input.caseTag)!;
  for (const record of [unmutatedEvent, event]) {
    const conditions = record.conditions;
    if (conditions.surfacePolicy !== POLICY_NAMES[input.policy] || conditions.farField !== testCase.farField || conditions.tempC !== testCase.tempC) {
      throw new Error(`${comparison} refuses ${record.id}: it ran another case or policy`);
    }
  }
  const n = event.stopRule.kind === "groups" ? event.stopRule.groups : 0;
  const groups = groupsOf(event).slice(0, n);
  return {
    policy: input.policy,
    caseTag: input.caseTag,
    eventRun: input.substituted === undefined ? event.id : `${event.id} (${input.substituted.name})`,
    n,
    groupTimes: groups.map((group) => group.time),
    cells: groups.reduce((sum, group) => sum + group.cells.length, 0),
    differences: perArm<number | null>(() => null),
    unattached: perArm<number[]>(() => []),
    fourfoldRatio: null,
    halvingRatios: [null, null, null],
    order: null,
    monopole: null,
    absentDefaults: [...input.absentDefaults],
    problems: [
      `not met (event run stopped: ${stop})`,
      `${stopText(unmutatedEvent)}; its default runs ${input.absentDefaults.join(", ")} could not start (no T_N)`,
    ],
    passed: false,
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
  /**
   * Window shortfalls (D1): a tick one arm updated and the other did not, and a final record with
   * no update (an unconverged relaxation, or an update that threw), which did not advance its tick.
   * Nothing is compared there, so the rule is not shown at that update and the result fails.
   */
  readonly shortfalls: readonly string[];
  readonly passed: boolean;
}

/**
 * R-ii2: at every update whose start-of-step attached sets agree, fields within 1e-6 of sigmaInfinity.
 * The arms are aligned by tick, each update's start-of-step set being its arm's start set and every
 * cell its earlier updates attached; a tick only one arm reached is a shortfall, never an error.
 */
export function fieldAgreement(
  plain: TrajectoryRecord,
  accelerated: TrajectoryRecord,
  fieldLoader: FieldLoader,
): FieldAgreementResult {
  const tolerance = fieldToleranceFor(plain.conditions.sigmaInfinity);
  const shortfalls: string[] = [];
  const byTick = (record: TrajectoryRecord): Map<number, UpdateRecord> => {
    const updates = new Map<number, UpdateRecord>();
    for (const update of record.updates) {
      if (update.surface === null) {
        shortfalls.push(`${record.id}: the relaxation after tick ${update.tick} has no update (${stopText(record)})`);
      } else if (updates.has(update.tick)) {
        shortfalls.push(`${record.id}: tick ${update.tick} is recorded twice`);
      } else {
        updates.set(update.tick, update);
      }
    }
    return updates;
  };
  const plainUpdates = byTick(plain);
  const acceleratedUpdates = byTick(accelerated);
  const ticks = [...new Set([...plainUpdates.keys(), ...acceleratedUpdates.keys()])].sort((left, right) => left - right);
  const plainSet = new Set(plain.start.attached);
  const acceleratedSet = new Set(accelerated.start.attached);
  let compared = 0;
  let skipped = 0;
  let largest = 0;
  const failing: number[] = [];
  for (const tick of ticks) {
    const left = plainUpdates.get(tick);
    const right = acceleratedUpdates.get(tick);
    if (left === undefined || right === undefined) {
      shortfalls.push(`${(left === undefined ? plain : accelerated).id} has no update at tick ${tick}`);
    } else if (plainSet.size === acceleratedSet.size && [...plainSet].every((cell) => acceleratedSet.has(cell))) {
      if (left.field === null || right.field === null) {
        failing.push(tick);
      } else {
        const difference = maxAbsoluteDifference(fieldLoader(plain.id, left.field), fieldLoader(accelerated.id, right.field));
        if (!(difference <= largest)) largest = difference;
        if (!(difference <= tolerance)) failing.push(tick);
      }
      compared++;
    } else {
      skipped++;
    }
    for (const cell of left?.attached ?? []) plainSet.add(cell);
    for (const cell of right?.attached ?? []) acceleratedSet.add(cell);
  }
  return {
    comparedUpdates: compared,
    skippedUpdates: skipped,
    maxDifference: largest,
    failingTicks: failing,
    shortfalls,
    passed: failing.length === 0 && shortfalls.length === 0 && compared > 0,
  };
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
  /**
   * Both arms' shortfalls against that window (start tick, stop rule, every cycle once): empty when
   * each arm covered it. G3's ratios, F7, F32 and F37 read only complete windows (D1).
   */
  readonly windowProblems: readonly string[];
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
  const shortfalls = [...windowProblems(plain, row, u2), ...windowProblems(accelerated, row, u2)];
  const problems = [...shortfalls];
  const reproduced = input.substitute === undefined ? reproduction(plain, input.archive) : null;
  if (reproduced !== null && !reproduced.passed) {
    problems.push(`${plain.id} does not reproduce the archive bit for bit (R-ii1): WP3 stops for the maker`);
  }
  const fields = fieldAgreement(plain, accelerated, input.fieldLoader);
  if (fields.failingTicks.length > 0) problems.push(`fields differ beyond 1e-6 of sigmaInfinity at ${fields.failingTicks.length} ticks`);
  if (fields.shortfalls.length > 0) problems.push(`R-ii2 is not shown at ${fields.shortfalls.length} updates the arms do not share`);
  if (fields.comparedUpdates === 0) problems.push("R-ii2 compared no update");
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
    windowProblems: shortfalls,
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
  readonly computed: true;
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

/** G3 when a (ii) window is incomplete: R-ii4's totals are over every relaxation of the three windows (D1). */
export interface G3NotComputed {
  readonly computed: false;
  readonly reason: string;
}

export type G3Outcome = G3Result | G3NotComputed;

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
  return { computed: true, plain, accelerated, wallRatio, sweepRatio, loadCheckRatio, reading: g3Reading(wallRatio) };
}

/**
 * F7, marked on G3's ratio in sweeps (plan marking rules): 10 to 30, bounds inclusive; anything
 * else, a ratio not computed included, is a miss. `notComputed` says why there is none.
 */
export function markF7(sweepRatio: number | null, notComputed = "G3's sweep ratio was not computed"): ForecastMark {
  return {
    id: "F7",
    statement: "Accelerated relaxation needs 10 to 30 times fewer sweeps at N64",
    outcome: sweepRatio !== null && sweepRatio >= 10 && sweepRatio <= 30 ? "hit" : "miss",
    detail: sweepRatio === null ? `${notComputed}: a miss by F7's rule` : `plain over accelerated sweeps ${sweepRatio}`,
  };
}

/** F37, marked on R-ii4's G3 ratio: 3 to 10, bounds inclusive; anything else, no ratio included, is a miss. */
export function markF37(wallRatio: number | null, notComputed = "G3's wall ratio was not computed"): ForecastMark {
  return {
    id: "F37",
    statement: "G3's wall ratio, total plain over total accelerated relaxation wall time on (ii)'s three rows, lies in 3 to 10",
    outcome: wallRatio !== null && wallRatio >= 3 && wallRatio <= 10 ? "hit" : "miss",
    detail: wallRatio === null ? `${notComputed}: a miss by F37's rule` : `plain over accelerated relaxation wall time ${wallRatio}`,
  };
}

/**
 * F32 on (ii)'s field rule, R-ii2: fields agree at every update of every row's window. A window an
 * arm did not complete leaves updates where the rule is not shown, so it is a miss (D1).
 */
export function markF32(rows: readonly TestIIRowResult[]): ForecastMark {
  const incomplete = rows.filter((row) => row.windowProblems.length > 0).map((row) => row.row);
  const hit = rows.length > 0 && incomplete.length === 0 && rows.every((row) => row.fields.passed);
  const largest = rows.length === 0 ? null : Math.max(...rows.map((row) => row.fields.maxDifference));
  return {
    id: "F32",
    statement: "In G3 accelerated and plain fields agree within 1e-6 of sigmaInfinity at every matched tick",
    outcome: hit ? "hit" : "miss",
    detail:
      incomplete.length > 0
        ? `the windows of ${incomplete.join(", ")} are incomplete, so R-ii2 is not shown at every update; largest difference compared ${String(largest)}`
        : `largest field difference ${String(largest)}`,
  };
}

export interface TestIIReadings {
  readonly g3: G3Outcome;
  readonly f7: ForecastMark;
  readonly f32: ForecastMark;
  readonly f37: ForecastMark;
}

/**
 * G3's ratios and reading, F7, F32 and F37 from (ii)'s three rows (D1): computed only when both
 * arms of every row covered their window; otherwise G3 is not computed, F7 and F37 miss by their
 * rules and F32 misses by R-ii2, which is not shown at the updates an arm did not reach.
 */
export function testIIReadings(rows: readonly TestIIRowResult[]): TestIIReadings {
  const registered = FW26_ROWS.map((row) => row.tag);
  const tags = rows.map((row) => row.row);
  if (tags.length !== registered.length || registered.some((tag) => !tags.includes(tag))) {
    throw new Error(`G3 reads (ii)'s three rows ${registered.join(", ")}, not ${tags.join(", ")}`);
  }
  const shortfalls = rows.flatMap((row) => row.windowProblems);
  if (shortfalls.length > 0) {
    const reason = `not computed: a (ii) window is incomplete (${shortfalls.join("; ")})`;
    return { g3: { computed: false, reason }, f7: markF7(null, reason), f32: markF32(rows), f37: markF37(null, reason) };
  }
  const g3 = g3Ratios(rows);
  return { g3, f7: markF7(g3.sweepRatio), f32: markF32(rows), f37: markF37(g3.wallRatio) };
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

const F31_STATEMENT =
  "In (iii) the exact-4.375 s event-stepping run repeats the nine shared post-switch groups and attaches the 24-site lateral group tenth";
const F38_STATEMENT = "In (iii) the c00625 row matches its matched run's order, apart from ties";

/** F31 and F38 when (iii) did not start: its construction check did not pass (D2). Neither hit nor miss. */
export function notEvaluatedIIIMarks(reason: string): { readonly f31: ForecastMark; readonly f38: ForecastMark } {
  const detail = `not evaluated: ${reason}`;
  return {
    f31: { id: "F31", statement: F31_STATEMENT, outcome: "not-evaluated", detail },
    f38: { id: "F38", statement: F38_STATEMENT, outcome: "not-evaluated", detail },
  };
}

/** F38, marked on R-iii2's c00625 pass rule. */
export function markF38(c00625: TestIIIRowResult): ForecastMark {
  return {
    id: "F38",
    statement: F38_STATEMENT,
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
      statement: F31_STATEMENT,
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

/**
 * "not-evaluated": the case's default runs could not start, its unmutated event run having ended by
 * a named stop (N5), so the substitution has no "same other runs" to be read against; the case is
 * not met with or without the mutation.
 */
export type SubstitutionLabel = "detected" | "insensitive" | "failed-execution" | "not-evaluated";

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
// The (iii) construction check (item 6 (iii)): before any (iii) run, the harness's default build of
// the c00625 row reproduces its archive bit for bit through the second nonempty update.

export interface ConstructionReceipt {
  readonly record: TrajectoryRecord;
}

export interface ConstructionResult extends ReproductionResult {
  readonly run: string;
  /** The archived row's second nonempty update, which the check runs through. */
  readonly through: number;
  readonly problems: readonly string[];
}

/** The cycle the construction check runs through: the archive's second nonempty update. */
export function constructionThrough(archive: readonly ArchivedCycle[]): number {
  const nonempty = archive.filter((cycle) => cycle.attached.length > 0);
  if (nonempty.length < 2) throw new Error("the archive has fewer than two nonempty updates");
  return nonempty[1].cycle;
}

/**
 * The construction check recomputed from its record and the archive (Rule 9). It passes only when
 * the record starts at tick 0, stopped by its stop rule, covers cycles 1 to `through` each exactly
 * once, and every one of them equals its archived line bit for bit: a matching prefix of a run
 * that stopped early is not a pass (D3).
 */
export function constructionCheck(record: TrajectoryRecord, archive: readonly ArchivedCycle[]): ConstructionResult {
  refuseUnnamedMix("the (iii) construction check", [{ role: "default build", record, modes: DEFAULT_MODES }]);
  assertUnmutated(record, "the (iii) construction check");
  const through = constructionThrough(archive);
  const problems: string[] = [];
  if (record.start.tick !== 0) problems.push(`${record.id} starts at tick ${record.start.tick}, not 0`);
  if (record.stop.reason !== "stop-rule") problems.push(stopText(record));
  const ticks = record.updates.map((update) => update.tick);
  if (ticks.length !== through || ticks.some((tick, at) => tick !== at + 1)) {
    problems.push(`${record.id} does not cover cycles 1 to ${through} (it records ${ticks.length} updates)`);
  }
  const reproduced = reproduction(record, archive);
  if (!reproduced.passed) problems.push(`${record.id} differs from the archive at ${reproduced.differingCycles} of ${reproduced.cycles} cycles`);
  return { run: record.id, through, ...reproduced, problems, passed: problems.length === 0 };
}

/**
 * "(iii) does not start" unless the construction check reproduces the archive bit for bit (item 6
 * (iii); D2): main.ts refuses every (iii) run and cost, and so the iii roster, unless the check's
 * receipt holds a record that passes `constructionCheck`, recomputed here, never read from the
 * receipt's own verdict. `receiptRecord` is the receipt's record, or null when there is no receipt.
 */
export function assertConstructionPassed(receiptRecord: unknown, archive: readonly ArchivedCycle[], where: string): ConstructionResult {
  if (receiptRecord === null || receiptRecord === undefined) {
    throw new Error(`(iii) does not start: there is no construction check at ${where} (run check-construction first)`);
  }
  const result = constructionCheck(validateRecord(receiptRecord, `the construction check at ${where}`), archive);
  if (!result.passed) {
    throw new Error(`(iii) does not start: the construction check at ${where} did not pass (${result.problems.join("; ")})`);
  }
  return result;
}

// ---------------------------------------------------------------------------------------------
// The table: every registered run read, every criterion and mark recomputed.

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

/**
 * Whether a registered run's absence is admitted (N5): only an unmutated (i) default run whose
 * case's event run is present and ended by a named stop, which leaves it no T_N to start from.
 */
function absenceAdmitted(run: RunSpec, records: ReadonlyMap<string, unknown>): boolean {
  if (run.test !== "i" || run.mutation !== null || run.cflFill === null) return false;
  return records.has(run.eventRunId) && namedEventStop(records.get(run.eventRunId)) !== null;
}

/**
 * Everything the table needs that is not yet there; the table refuses to assemble while any is (B1,
 * B2). The one admitted absence is N5's: the four default runs of a case whose event run ended by a
 * named stop, which could not start; every other missing run is missing.
 */
export function missingForTable(bundle: TableBundle): string[] {
  const missing: string[] = [];
  for (const run of REGISTERED_RUNS) {
    if (!bundle.records.has(run.id) && !absenceAdmitted(run, bundle.records)) missing.push(`run ${run.id}`);
  }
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
  readonly construction: ConstructionResult;
  /** `n`: the one N every (i) event run, and every mutated run that takes it, ran to (N4). */
  readonly testI: { readonly n: number; readonly cases: readonly TestICaseResult[]; readonly passed: boolean };
  readonly testII: { readonly rows: readonly TestIIRowResult[]; readonly passed: boolean; readonly g3: G3Outcome };
  readonly testIII: {
    /**
     * False when the construction check did not pass: (iii) did not start, so no (iii) row, F31 or
     * F38 is read from its runs and c00625Passed reads "not-evaluated" (D2).
     */
    readonly evaluated: boolean;
    readonly reason: string | null;
    readonly rows: readonly TestIIIRowResult[];
    readonly reported: readonly TestIIIRowResult[];
    readonly c00625Passed: boolean | "not-evaluated";
    readonly f31: F31Result | null;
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

/** F30, marked by (i)'s pass rule: test (i) passes for both policies in all three cases. */
export function markF30(cases: readonly TestICaseResult[]): ForecastMark {
  const passed = cases.filter((result) => result.passed).length;
  return {
    id: "F30",
    statement: "Test (i) passes for both policies in all three cases",
    outcome: cases.length === 2 * TEST_I_CASES.length && passed === cases.length ? "hit" : "miss",
    detail: `${passed} of ${cases.length} cases pass`,
  };
}

/**
 * Assemble the table from records only. Refused while anything registered is missing (N5's absent
 * defaults apart), when a record lacks a mode field or a count, when a run's modes or mutation are
 * not its registered ones, when the (i) event runs do not share one N, and when a comparison mixes
 * modes outside the named ones.
 */
export function assembleOracleModesTable(bundle: TableBundle): OracleModesTable {
  const missing = missingForTable(bundle);
  if (missing.length > 0) throw new Error(`refusing to assemble the table: missing ${missing.join(", ")}`);
  const records = new Map<string, TrajectoryRecord>();
  for (const run of REGISTERED_RUNS) {
    if (!bundle.records.has(run.id) && absenceAdmitted(run, bundle.records)) continue;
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

  // N4 (D16): one N across the six (i) event runs and the mutated runs that take it from them.
  const testINs = REGISTERED_RUNS.filter((run) => run.test === "i" && run.cflFill === null).map((run) => {
    const rule = requireRecord(records, run.id).stopRule;
    return { id: run.id, n: rule.kind === "groups" ? rule.groups : null };
  });
  const testIN = testINs[0].n;
  if (testIN === null || testINs.some((entry) => entry.n !== testIN)) {
    throw new Error(
      "refusing to assemble the table: the (i) event runs do not share one N " +
        `(${testINs.map((entry) => `${entry.id} ${entry.n === null ? "no group stop rule" : `N ${entry.n}`}`).join(", ")})`,
    );
  }

  // The (iii) construction check, recomputed (D3): the default build reproduces the c00625 archive.
  const construction = validateRecord(bundle.construction, "the construction check");
  const constructionResult = constructionCheck(construction, archives.c00625);

  /** Default arms of a case with no record: admitted only after a named stop of its event run (N5). */
  const absentDefaults = (policy: PolicyTag, caseTag: TestICaseTag): TestIDefaultArm[] =>
    TEST_I_DEFAULT_ARMS.map(({ arm }) => arm).filter((arm) => !records.has(testIRunId(policy, caseTag, arm)));

  // Test (i).
  const testICases: TestICaseResult[] = [];
  const stopSeconds = new Map<string, number>();
  for (const policy of ["v6", "v7"] as const) {
    for (const testCase of TEST_I_CASES) {
      const event = requireRecord(records, testIRunId(policy, testCase.tag, "event"));
      const absent = absentDefaults(policy, testCase.tag);
      if (absent.length > 0) {
        testICases.push(stoppedEventCase({ policy, caseTag: testCase.tag, unmutatedEvent: event, absentDefaults: absent }));
        continue;
      }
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
  // G3, F7, F32 and F37 read complete windows only (D1).
  const readings = testIIReadings(testIIRows);

  // Test (iii), read only when the construction check passed: otherwise (iii) did not start (D2).
  let testIII: OracleModesTable["testIII"];
  let f31Mark: ForecastMark;
  let f38Mark: ForecastMark;
  if (constructionResult.passed) {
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
    testIII = { evaluated: true, reason: null, rows: testIIIRows, reported, c00625Passed: c00625.passed, f31 };
    f31Mark = f31.mark;
    f38Mark = markF38(c00625);
  } else {
    const reason =
      "the construction check did not reproduce the c00625 archive, so (iii) did not start " +
      `(${constructionResult.problems.join("; ")})`;
    const marks = notEvaluatedIIIMarks(reason);
    testIII = { evaluated: false, reason, rows: [], reported: [], c00625Passed: "not-evaluated", f31: null };
    f31Mark = marks.f31;
    f38Mark = marks.f38;
  }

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
    const absent = absentDefaults(policy, caseTag);
    if (absent.length > 0) {
      const unmutatedEvent = requireRecord(records, testIRunId(policy, caseTag, "event"));
      return stoppedEventCase({ policy, caseTag, unmutatedEvent, absentDefaults: absent, substituted: { event, name: substitute } });
    }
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
          label: result.absentDefaults.length > 0 ? "not-evaluated" : result.passed ? "insensitive" : "detected",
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
    readings.f7,
    markF30(testICases),
    f31Mark,
    readings.f32,
    markF33(testIVRows),
    readings.f37,
    f38Mark,
  ];
  return {
    schema: TABLE_SCHEMA,
    label: ORACLE_MODES_LABEL,
    claimBoundary: ORACLE_MODES_CLAIM_BOUNDARY,
    inputs: { passed: inputs.passed, problems: inputs.problems },
    construction: constructionResult,
    testI: { n: testIN, cases: testICases, passed: testIPassed },
    testII: { rows: testIIRows, passed: testIIPassed, g3: readings.g3 },
    testIII,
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

// Numerics verification and development evidence (WP3 protocol of docs/plans/
// phase10-two-month-program-nov30.md, items 5, 6, 8 and 10 step 1). Reads the archived inputs of
// tests (ii) to (iv) from bytes and digests it is handed: the member indexes of the two restored
// collections, the extracted event lines, spec.json rows and checkpoints, and the November 22
// diagnosis. It derives the member paths from the committed recipes, writes U1 and U2 for each (ii)
// row, the c00625 batch check and F31's hole-fill mapping (item 8). Pure module: no Node APIs; the
// command line reads files, runs GNU tar and computes every SHA-256.

import {
  decodeDiscoveryResumeCheckpoint,
  domainCenter,
  hexSeedSites,
  type DecodedDiscoveryResumeCheckpoint,
  type Dims,
} from "@vcc/core";
import {
  EX18_ROWS,
  FW26_COMMON,
  ORACLE_MODES_LABEL,
  type Ex18Row,
  type Ex18RowTag,
  type Fw26Row,
  type Fw26RowTag,
} from "./cases.ts";
import { attachedNeighbourCounts } from "./trajectory.ts";

export const INPUTS_SCHEMA = "phase10-oracle-modes-inputs-v1" as const;
export const FW26_ARCHIVE_LABEL = "fw26-campaign";
export const EX18_ARCHIVE_LABEL = "ex18-campaign";
export const REQUIRED_TAR_VERSION = "tar (GNU tar) 1.35";

// ---------------------------------------------------------------------------------------------
// Member paths, derived from committed recipes and never read from an index first (item 10).

export interface Fw26Members {
  readonly events: string;
  readonly spec: string;
  readonly manifest: string;
  readonly solver: string;
}

export function fw26Members(row: Fw26Row): Fw26Members {
  const base = `hil-front-forecast-nov26/rows/${row.id}`;
  const capture = `${base}/captures/generations/tick-${row.pauseTick}`;
  return {
    events: `${base}/events.jsonl`,
    spec: `${base}/spec.json`,
    manifest: `${capture}/manifest.json`,
    solver: `${capture}/solver.bin`,
  };
}

export function ex18Members(row: Ex18Row, uuid: string): { readonly manifest: string; readonly solver: string } {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(uuid)) {
    throw new Error(`ex18 checkpoint uuid ${uuid} is not a lower-case UUID`);
  }
  const base = `hil-exploration-nov18/rows/${row.rowId}/resume/generation-${row.tick}-${uuid}`;
  return { manifest: `${base}/manifest.json`, solver: `${base}/solver.bin` };
}

// ---------------------------------------------------------------------------------------------
// Member indexes (the packers' `<label>-archive.json`).

export interface MemberEntry {
  readonly path: string;
  readonly kind: "file" | "directory";
  readonly bytes?: number;
  readonly sha256?: string;
}

export interface MemberIndex {
  readonly label: string;
  readonly archive: string;
  readonly archiveBytes: number;
  readonly archiveSha256: string;
  readonly entries: ReadonlyMap<string, MemberEntry>;
}

export function parseMemberIndex(text: string, label: string): MemberIndex {
  const record = JSON.parse(text) as Record<string, unknown>;
  if (record.label !== label) throw new Error(`member index is labelled ${String(record.label)}, not ${label}`);
  if (record.archive !== `${label}-output.tar.gz`) throw new Error(`member index of ${label} names archive ${String(record.archive)}`);
  const inventory = record.inventory as { entries?: unknown } | undefined;
  if (inventory === undefined || !Array.isArray(inventory.entries)) throw new Error(`member index of ${label} has no entries`);
  const entries = new Map<string, MemberEntry>();
  for (const value of inventory.entries as Record<string, unknown>[]) {
    const path = value.path;
    if (typeof path !== "string" || (value.kind !== "file" && value.kind !== "directory")) {
      throw new Error(`member index of ${label} has a malformed entry`);
    }
    if (entries.has(path)) throw new Error(`member index of ${label} lists ${path} twice`);
    entries.set(path, value as unknown as MemberEntry);
  }
  return {
    label,
    archive: record.archive as string,
    archiveBytes: record.archiveBytes as number,
    archiveSha256: record.archiveSha256 as string,
    entries,
  };
}

/** The index entry of a required file member; any absence refuses by name (item 10). */
export function requireMember(index: MemberIndex, path: string): MemberEntry & { bytes: number; sha256: string } {
  const entry = index.entries.get(path);
  if (entry === undefined) throw new Error(`${index.label} member index has no ${path}`);
  if (entry.kind !== "file" || typeof entry.bytes !== "number" || typeof entry.sha256 !== "string") {
    throw new Error(`${index.label} member ${path} is not a file with bytes and SHA-256`);
  }
  return entry as MemberEntry & { bytes: number; sha256: string };
}

/** Problems of one extracted file against its index entry (empty when it matches). */
export function extractedProblems(
  entry: { readonly path: string; readonly bytes: number; readonly sha256: string },
  observed: { readonly bytes: number; readonly sha256: string },
): string[] {
  const problems: string[] = [];
  if (observed.bytes !== entry.bytes) problems.push(`${entry.path}: ${observed.bytes} bytes, index ${entry.bytes}`);
  if (observed.sha256 !== entry.sha256) problems.push(`${entry.path}: SHA-256 ${observed.sha256}, index ${entry.sha256}`);
  return problems;
}

// ---------------------------------------------------------------------------------------------
// The November 22 diagnosis: the three witnesses futureCheck 3 replays.

export interface DiagnosisCheckpoint {
  readonly tag: Ex18RowTag;
  readonly rowId: string;
  readonly tick: number;
  readonly cell: number;
  readonly uuid: string;
  readonly bytes: number;
  readonly sha256: string;
  readonly manifestSha256: string;
}

/** The diagnosis's rows, each checked against the protocol's (row, tick, cell) and parsed for its UUID. */
export function parseDiagnosis(text: string): DiagnosisCheckpoint[] {
  const record = JSON.parse(text) as { rows?: Record<string, unknown>[] };
  if (!Array.isArray(record.rows)) throw new Error("the diagnosis has no rows");
  return EX18_ROWS.map((row) => {
    const found = record.rows!.find((candidate) => candidate.rowId === row.rowId);
    if (found === undefined) throw new Error(`the diagnosis has no row ${row.rowId}`);
    if (found.tick !== row.tick || found.cell !== row.cell) {
      throw new Error(`the diagnosis gives ${row.rowId} tick ${String(found.tick)} cell ${String(found.cell)}`);
    }
    const checkpoint = found.checkpoint as Record<string, unknown>;
    const path = String(checkpoint.path);
    const match = new RegExp(`generation-${row.tick}-([0-9a-f-]{36})[\\\\/]solver\\.bin$`).exec(path);
    if (match === null) throw new Error(`the diagnosis path of ${row.rowId} names no generation-${row.tick}-<uuid>`);
    return {
      tag: row.tag,
      rowId: row.rowId,
      tick: row.tick,
      cell: row.cell,
      uuid: match[1],
      bytes: checkpoint.bytes as number,
      sha256: checkpoint.sha256 as string,
      manifestSha256: checkpoint.manifestSha256 as string,
    };
  });
}

/** Problems of an extracted failure checkpoint against the diagnosis (item 10). */
export function checkpointProblems(
  expected: DiagnosisCheckpoint,
  solver: { readonly bytes: number; readonly sha256: string },
  manifestSha256: string,
): string[] {
  const problems: string[] = [];
  if (solver.bytes !== expected.bytes) problems.push(`${expected.rowId}: solver.bin ${solver.bytes} bytes, diagnosis ${expected.bytes}`);
  if (solver.sha256 !== expected.sha256) problems.push(`${expected.rowId}: solver.bin SHA-256 differs from the diagnosis`);
  if (manifestSha256 !== expected.manifestSha256) problems.push(`${expected.rowId}: manifest SHA-256 differs from the diagnosis`);
  return problems;
}

/** Decode a discovery-format checkpoint and check its tick; the caller restores it. */
export function decodeArchivedCheckpoint(bytes: Uint8Array, expectedTick: number): DecodedDiscoveryResumeCheckpoint {
  const decoded = decodeDiscoveryResumeCheckpoint(bytes);
  if (decoded.tick !== expectedTick) throw new Error(`checkpoint holds tick ${decoded.tick}, expected ${expectedTick}`);
  return decoded;
}

// ---------------------------------------------------------------------------------------------
// Archived event lines (post-phase10-discovery-cycle-v1).

export interface ArchivedCycle {
  readonly cycle: number;
  /** Attached cell indices in the solver's order. */
  readonly attached: readonly number[];
  readonly attachedCount: number;
  readonly extent: number;
  readonly simTimeSeconds: number;
  readonly relaxation: Readonly<Record<string, unknown>> | null;
  readonly surface: Readonly<Record<string, unknown>> | null;
  readonly ledgers: Readonly<Record<string, unknown>> | null;
}

/** Every line of an events.jsonl, checked to be the row's, consecutive from cycle 1 and counted. */
export function parseEventLines(text: string, rowId: string, seedSites: number): ArchivedCycle[] {
  const cycles: ArchivedCycle[] = [];
  let attachedCount = seedSites;
  for (const line of text.split("\n")) {
    if (line.trim() === "") continue;
    const value = JSON.parse(line) as Record<string, unknown>;
    if (value.schema !== "post-phase10-discovery-cycle-v1") throw new Error(`${rowId}: an event line has schema ${String(value.schema)}`);
    if (value.rowId !== rowId) throw new Error(`${rowId}: an event line belongs to ${String(value.rowId)}`);
    const cycle = value.cycle as number;
    if (cycle !== cycles.length + 1) throw new Error(`${rowId}: event cycle ${cycle} follows ${cycles.length}`);
    if (value.surface === null) {
      // The discovery runner writes an unconverged relaxation's line without a surface.
      cycles.push({
        cycle,
        attached: [],
        attachedCount,
        extent: Number.NaN,
        simTimeSeconds: Number.NaN,
        relaxation: value.relaxation as Record<string, unknown>,
        surface: null,
        ledgers: null,
      });
      continue;
    }
    const attached = (value.attached as { index: number }[]).map((entry) => entry.index);
    attachedCount += attached.length;
    if (value.attachedCount !== attachedCount) throw new Error(`${rowId}: cycle ${cycle} attachedCount does not follow`);
    cycles.push({
      cycle,
      attached,
      attachedCount,
      extent: value.extent as number,
      simTimeSeconds: value.simTimeSeconds as number,
      relaxation: value.relaxation as Record<string, unknown>,
      surface: value.surface as Record<string, unknown>,
      ledgers: value.ledgers as Record<string, unknown>,
    });
  }
  return cycles;
}

export function fw26Dims(): Dims {
  return { nx: FW26_COMMON.dimsN, ny: FW26_COMMON.dimsN, nz: FW26_COMMON.dimsN };
}

/** The canonical seed of the fw26 rows: radius 2, thickness 1, 19 sites at the domain centre. */
export function fw26Seed(): number[] {
  const dims = fw26Dims();
  return hexSeedSites(dims, FW26_COMMON.seedRadius, FW26_COMMON.seedThickness, domainCenter(dims));
}

/** U1 and U2 of a (ii) row: the ticks of the first and second nonempty updates after the pause. */
export function firstBatchesAfter(cycles: readonly ArchivedCycle[], pauseTick: number): { readonly u1: number; readonly u2: number } {
  const nonempty = cycles.filter((cycle) => cycle.cycle > pauseTick && cycle.attached.length > 0);
  if (nonempty.length < 2) throw new Error(`fewer than two nonempty updates after tick ${pauseTick}`);
  return { u1: nonempty[0].cycle, u2: nonempty[1].cycle };
}

export interface ArchivedBatch {
  readonly cycle: number;
  readonly simTimeSeconds: number;
  /** The archived update's default step, the tie scale of R-iii2 and item 8. */
  readonly deltaTimeSeconds: number;
  readonly cells: readonly number[];
  readonly holeFillCount: number;
}

function batchOf(cycle: ArchivedCycle): ArchivedBatch {
  const surface = cycle.surface ?? {};
  return {
    cycle: cycle.cycle,
    simTimeSeconds: cycle.simTimeSeconds,
    deltaTimeSeconds: surface.deltaTimeSeconds as number,
    cells: cycle.attached,
    holeFillCount: surface.holeFillCount as number,
  };
}

/**
 * The grader's switch and post-switch batches (grade.mjs lines 111-118): the switch is the first
 * update with simTimeSeconds >= the cutoff; its cells are pre-switch; every later nonempty update
 * is a post-switch batch.
 */
export function switchAndBatches(
  cycles: readonly ArchivedCycle[],
  cutoffSeconds: number,
): { readonly switchCycle: number; readonly switchSeconds: number; readonly preSwitch: ArchivedBatch[]; readonly postSwitch: ArchivedBatch[] } {
  const switchIndex = cycles.findIndex((cycle) => cycle.surface !== null && cycle.simTimeSeconds >= cutoffSeconds);
  if (switchIndex === -1) throw new Error(`no archived update reaches the cutoff ${cutoffSeconds}`);
  const preSwitch = cycles.slice(0, switchIndex + 1).filter((cycle) => cycle.attached.length > 0).map(batchOf);
  const postSwitch = cycles.slice(switchIndex + 1).filter((cycle) => cycle.attached.length > 0).map(batchOf);
  return {
    switchCycle: cycles[switchIndex].cycle,
    switchSeconds: cycles[switchIndex].simTimeSeconds,
    preSwitch,
    postSwitch,
  };
}

function sameSet(left: readonly number[], right: readonly number[]): boolean {
  if (left.length !== right.length) return false;
  const set = new Set(left);
  return set.size === left.length && right.every((value) => set.has(value));
}

export interface BatchCheck {
  readonly ninePostSwitchBatchSizes: readonly number[];
  readonly firstNineMatch: boolean;
  readonly tenthMatchesLateral24: boolean;
  readonly passed: boolean;
}

/** Item 8: the c00625 archive's first nine post-switch batches are the tracked nine; its tenth is lateral24. */
export function c00625BatchCheck(
  postSwitch: readonly ArchivedBatch[],
  trackedNine: readonly (readonly number[])[],
  lateral24: readonly number[],
): BatchCheck {
  const firstNineMatch =
    postSwitch.length >= 9 && trackedNine.length === 9 && trackedNine.every((batch, at) => sameSet(postSwitch[at].cells, batch));
  const tenthMatchesLateral24 = postSwitch.length >= 10 && sameSet(postSwitch[9].cells, lateral24);
  return {
    ninePostSwitchBatchSizes: postSwitch.slice(0, 9).map((batch) => batch.cells.length),
    firstNineMatch,
    tenthMatchesLateral24,
    passed: firstNineMatch && tenthMatchesLateral24,
  };
}

// ---------------------------------------------------------------------------------------------
// F31's hole-fill mapping (item 8, step 1).

export interface MappedBatch {
  readonly cycle: number;
  readonly simTimeSeconds: number;
  readonly deltaTimeSeconds: number;
  /** Post-switch position 1 to 10, or null for a pre-switch batch. */
  readonly postSwitchIndex: number | null;
  readonly originalCells: readonly number[];
  readonly cells: readonly number[];
}

export interface HoleFillMove {
  readonly cell: number;
  readonly fromCycle: number;
  readonly toCycle: number;
}

export interface F31Mapping {
  readonly switchCycle: number;
  /** The tenth post-switch batch's cycle; moves come from post-switch batches through the next update. */
  readonly tenthCycle: number;
  readonly moves: readonly HoleFillMove[];
  /** Every archived batch through the tenth post-switch one, cells after the moves. */
  readonly batches: readonly MappedBatch[];
  /** The union of the ten mapped post-switch batches, in increasing index order. */
  readonly union: readonly number[];
}

/**
 * Item 8 step 1. The default fills a hole at the update after the attachment that made it
 * eligible; the event mode fills it at that attachment's time. Each cell the archive hole-fills
 * from its first post-switch batch through the update after its tenth is moved to the earliest
 * archived batch, pre-switch ones included, after which the unchanged predicate (in-plane attached
 * neighbours at least 4 and vertical at least 1) holds for it given every earlier batch and the
 * cells already moved. The hole-filled cells of an update are its last `holeFillCount` attached
 * cells (the default lists kinetic completions first) and each must meet the predicate on the
 * archive's preceding attached set, or the mapping is refused by name.
 */
export function holeFillMapping(
  cycles: readonly ArchivedCycle[],
  seed: readonly number[],
  dims: Dims,
  cutoffSeconds: number,
): F31Mapping {
  const { switchCycle, postSwitch } = switchAndBatches(cycles, cutoffSeconds);
  if (postSwitch.length < 10) throw new Error("the archive has fewer than ten post-switch batches");
  const tenthCycle = postSwitch[9].cycle;
  const lastCycle = tenthCycle + 1;
  const holeFilled: { cell: number; cycle: number }[] = [];
  const original = new Uint8Array(dims.nx * dims.ny * dims.nz);
  for (const cell of seed) original[cell] = 1;
  const firstPostSwitchCycle = postSwitch[0].cycle;
  for (const cycle of cycles) {
    if (cycle.cycle > lastCycle) break;
    const surface = cycle.surface;
    const count = surface === null ? 0 : (surface.holeFillCount as number);
    if (cycle.cycle >= firstPostSwitchCycle && count > 0) {
      if (count > cycle.attached.length) throw new Error(`cycle ${cycle.cycle} hole-fills more cells than it attaches`);
      for (const cell of cycle.attached.slice(cycle.attached.length - count)) {
        const [inPlane, vertical] = attachedNeighbourCounts(original, dims, cell);
        if (!(inPlane >= 4 && vertical >= 1)) {
          throw new Error(`cycle ${cycle.cycle} cell ${cell} is listed as hole-filled but fails the predicate`);
        }
        holeFilled.push({ cell, cycle: cycle.cycle });
      }
    }
    for (const cell of cycle.attached) original[cell] = 1;
  }

  // The archived batches through the update after the tenth, as mutable cell lists.
  const slots = cycles
    .filter((cycle) => cycle.cycle <= lastCycle && cycle.attached.length > 0)
    .map((cycle) => ({ ...batchOf(cycle), mapped: [...cycle.attached] }));
  const moves: HoleFillMove[] = [];
  for (const { cell, cycle: fromCycle } of holeFilled) {
    const occupancy = new Uint8Array(original.length);
    for (const site of seed) occupancy[site] = 1;
    let target: (typeof slots)[number] | undefined;
    for (const slot of slots) {
      if (slot.cycle >= fromCycle) break;
      for (const site of slot.mapped) if (site !== cell) occupancy[site] = 1;
      const [inPlane, vertical] = attachedNeighbourCounts(occupancy, dims, cell);
      if (inPlane >= 4 && vertical >= 1) {
        target = slot;
        break;
      }
    }
    if (target === undefined) throw new Error(`hole-filled cell ${cell} of cycle ${fromCycle} finds no earlier batch`);
    const source = slots.find((slot) => slot.cycle === fromCycle);
    if (source === undefined) throw new Error(`cycle ${fromCycle} is not a batch`);
    source.mapped.splice(source.mapped.indexOf(cell), 1);
    target.mapped.push(cell);
    moves.push({ cell, fromCycle, toCycle: target.cycle });
  }

  const postSwitchCycles = postSwitch.slice(0, 10).map((batch) => batch.cycle);
  const batches: MappedBatch[] = slots
    .filter((slot) => slot.cycle <= tenthCycle)
    .map((slot) => {
      const position = postSwitchCycles.indexOf(slot.cycle);
      const originalCells = cycles[slot.cycle - 1].attached;
      return {
        cycle: slot.cycle,
        simTimeSeconds: slot.simTimeSeconds,
        deltaTimeSeconds: slot.deltaTimeSeconds,
        postSwitchIndex: position === -1 ? null : position + 1,
        originalCells,
        cells: slot.mapped,
      };
    });
  const union = batches
    .filter((batch) => batch.postSwitchIndex !== null)
    .flatMap((batch) => batch.cells)
    .sort((left, right) => left - right);
  return { switchCycle, tenthCycle, moves, batches, union };
}

// ---------------------------------------------------------------------------------------------
// The receipt `inputs` writes (item 10 step 1).

export interface Fw26RowInputs {
  readonly tag: Fw26RowTag;
  readonly id: string;
  readonly pauseTick: number;
  readonly switchCycle: number;
  readonly switchSeconds: number;
  readonly switchMatchesRegistered: boolean;
  readonly u1: number;
  readonly u1Expected: number;
  readonly u1Matches: boolean;
  readonly u2: number;
  readonly tenthPostSwitchCycle: number;
  /** The archived cycles any comparison reads end here: the tenth post-switch batch plus one and U2 plus one. */
  readonly lastCycleRead: number;
  readonly specRowMatches: boolean;
  readonly specFixedMatches: boolean;
}

export interface InputsReceipt {
  readonly schema: typeof INPUTS_SCHEMA;
  readonly label: typeof ORACLE_MODES_LABEL;
  readonly tar: { readonly path: string; readonly version: string };
  readonly fw26: {
    readonly memberIndexSha256: string;
    readonly members: readonly { readonly path: string; readonly bytes: number; readonly sha256: string; readonly file: string }[];
    readonly rows: readonly Fw26RowInputs[];
    readonly c00625BatchCheck: BatchCheck;
    readonly f31Mapping: F31Mapping;
  };
  readonly ex18: {
    readonly memberIndexSha256: string;
    readonly members: readonly { readonly path: string; readonly bytes: number; readonly sha256: string; readonly file: string }[];
    readonly checkpoints: readonly (DiagnosisCheckpoint & { readonly matchesDiagnosis: boolean })[];
  };
  readonly problems: readonly string[];
  readonly passed: boolean;
  readonly command: string;
}

/** Canonical JSON with sorted keys, for comparing restated objects with archived ones. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return `{${Object.keys(record)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

/** One fw26 row's derived inputs from its parsed events and spec.json. */
export function fw26RowInputs(
  row: Fw26Row,
  cycles: readonly ArchivedCycle[],
  spec: Record<string, unknown>,
  restatedRow: Record<string, unknown>,
  restatedFixed: Record<string, unknown>,
): Fw26RowInputs {
  const { u1, u2 } = firstBatchesAfter(cycles, row.pauseTick);
  const { switchCycle, switchSeconds, postSwitch } = switchAndBatches(
    cycles,
    FW26_COMMON.experimentalBasalWidthHistory.cutoffSeconds,
  );
  if (postSwitch.length < 10) throw new Error(`${row.id}: fewer than ten post-switch batches`);
  const tenth = postSwitch[9].cycle;
  return {
    tag: row.tag,
    id: row.id,
    pauseTick: row.pauseTick,
    switchCycle,
    switchSeconds,
    switchMatchesRegistered: switchCycle === row.switchCycle && Object.is(switchSeconds, row.switchSeconds),
    u1,
    u1Expected: row.pauseTick + row.additionalUpdates,
    u1Matches: u1 === row.pauseTick + row.additionalUpdates && u1 === tenth,
    u2,
    tenthPostSwitchCycle: tenth,
    lastCycleRead: Math.max(tenth + 1, u2 + 1),
    specRowMatches: canonicalJson(spec.row) === canonicalJson(restatedRow),
    specFixedMatches: canonicalJson(spec.fixed) === canonicalJson(restatedFixed),
  };
}

/** Problems a finished receipt carries, by name; `inputs` exits non-zero when any is present. */
export function receiptProblems(rows: readonly Fw26RowInputs[], check: BatchCheck): string[] {
  const problems: string[] = [];
  for (const row of rows) {
    if (!row.switchMatchesRegistered) problems.push(`${row.id}: the archive's switch is not the registered one`);
    if (!row.u1Matches) problems.push(`${row.id}: U1 ${row.u1} is not S + additionalUpdates ${row.u1Expected} and the tenth post-switch batch`);
    if (!row.specRowMatches) problems.push(`${row.id}: spec.json row differs from the restated roster row`);
    if (!row.specFixedMatches) problems.push(`${row.id}: spec.json fixed controls differ from the restated ones`);
  }
  if (!check.passed) problems.push("c00625 batch check failed: F31 is not marked until the maker reads it");
  return problems;
}

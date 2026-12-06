// Development evidence about one implementation (WP7 lead 2 protocol of docs/plans/
// phase10-two-month-program-nov30.md, items 1 and 6, check 1): the twelve registered rows, their
// 192 archive members and check 1's pure parts. Member paths come from the committed recipes and
// rosters, never from a listing. Pure module: no Node APIs; main.ts reads files, runs GNU tar and
// computes every SHA-256, and hands the bytes and digests here.

import { domainCenter } from "@vcc/core";
import {
  canonicalJson,
  extractedProblems,
  parseMemberIndex,
  REQUIRED_TAR_VERSION,
  requireMember,
  type MemberEntry,
  type MemberIndex,
} from "../oracle-modes/inputs.ts";

export { canonicalJson, extractedProblems, parseMemberIndex, REQUIRED_TAR_VERSION, requireMember };
export type { MemberEntry, MemberIndex };

export const RECEIPT_SCHEMA = "phase10-lead2-saved-field-inputs-v1" as const;
export const LEAD2_LABEL = "development evidence about one implementation, not a validation claim" as const;
export const SURFACE_POLICY = "aggregate-hv-g1h1-v6" as const;
export const SNAPSHOT_SCHEMA = "post-phase10-spatial-boundary-v1" as const;
export const SNAPSHOT_TIMING = "after-converged-relaxation-before-surface-advance" as const;
export const PRODUCER_NODE = "v24.13.1";

/** C1's shared row fields (readout.mjs line 25). */
export const C1_FIXED = Object.freeze({ tempC: -14.4, fraction: 0.1, cflFill: 0.025, pressurePa: 101325, paramSet: "M1" });

export const ARMS = ["neither", "basal-only", "prism-only", "both"] as const;
export type Arm = (typeof ARMS)[number];
export type Representation = "coarse" | "fine-thin" | "fine-thick";
export type CollectionKey = "coarse" | "fine";

export interface CollectionSource {
  readonly key: CollectionKey;
  readonly collection: string;
  /** The member index label; the index is `<label>-archive.json` and names `<label>-output.tar.gz`. */
  readonly label: string;
  /** Root-relative directory of the rows under the group's recorded root and `include`. */
  readonly memberRoot: string;
  /** Owner-manifest digests (docs/nas-assets/manifests/...). */
  readonly archiveSha256: string;
  readonly memberIndexSha256: string;
}

export const COLLECTIONS: Readonly<Record<CollectionKey, CollectionSource>> = Object.freeze({
  coarse: Object.freeze({
    key: "coarse",
    collection: "hil-exploration-results@2026-10-21",
    label: "hil-large-batch-oct11",
    memberRoot: "hil-large-batch-oct11",
    archiveSha256: "8264fa65d556181793a12443b208ed7de87a4d1faccd648fb18fb1202f38aa60",
    memberIndexSha256: "b1306bb0960d4d0de0fc3ccd9cc01b193cea391d5209a2c3da239ea13d5715fd",
  }),
  fine: Object.freeze({
    key: "fine",
    collection: "hil-growth-dynamics@2026-10-21-v1",
    label: "hil-gd21-campaign",
    memberRoot: "hil-growth-dynamics-oct21",
    archiveSha256: "7b62ee779bc0e91ad30fefa40d79808f68e49619274d2948e1b379875347fb16",
    memberIndexSha256: "fd76641bb67ed102c1d3d8d9fdf911128736e0335a5b72848afd6808ef3740d9",
  }),
});

export interface RegisteredRow {
  readonly id: string;
  readonly representation: Representation;
  readonly arm: Arm;
  readonly collection: CollectionKey;
  readonly producer: string;
  readonly dimsN: number;
  readonly dxUm: number;
  readonly seedRadius: number;
  readonly seedThickness: number;
  readonly targetExtent: number;
  readonly maxSteps: number;
  /** Roster snapshot trigger extents (hil-large-batch-oct11-roster.ts line 8, hil-growth-dynamics-oct21-roster.ts line 12). */
  readonly snapshotExtents: readonly number[];
  /** Stage tips in cells: 8 and 9 coarse, twice those fine (item 2). */
  readonly stageTips: readonly number[];
}

const COARSE_EXTENTS = Object.freeze([5, 7, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27]);
const FINE_EXTENTS = Object.freeze([9, 13, 17, 21, 25, 29, 33, 37, 41, 45, 49, 53]);

/** readout.mjs lines 15-18, in C1's row order. */
export const ROWS: readonly RegisteredRow[] = Object.freeze([
  ...ARMS.map((arm): RegisteredRow => Object.freeze({
    id: `oct11-hil-cold-step-t14p4-f0p1-cfl0p025-${arm}`, representation: "coarse", arm, collection: "coarse",
    producer: "5a00e901874ae5fdf2ae24a2d889b692734e75da", dimsN: 64, dxUm: 0.35, seedRadius: 2, seedThickness: 1,
    targetExtent: 29, maxSteps: 20000, snapshotExtents: COARSE_EXTENTS, stageTips: Object.freeze([8, 9]),
  })),
  ...[1, 3].flatMap((thickness) => ARMS.map((arm): RegisteredRow => Object.freeze({
    id: `gd21-hil-c1-h${thickness}-${arm}`, representation: thickness === 1 ? "fine-thin" : "fine-thick", arm,
    collection: "fine", producer: "2f2d605f0ed8fdb8d78cdea02a58102a7001cb53", dimsN: 126, dxUm: 0.175, seedRadius: 4,
    seedThickness: thickness, targetExtent: 57, maxSteps: 100000, snapshotExtents: FINE_EXTENTS,
    stageTips: Object.freeze([16, 18]),
  }))),
]);

export function registeredRow(id: string): RegisteredRow {
  const row = ROWS.find((entry) => entry.id === id);
  if (row === undefined) throw new Error(`${id} is not a registered row`);
  return row;
}

/** The four row files C1 read; the twelve snapshots follow them. */
export const ROW_FILES = ["spec.json", "result.json", "exit.json", "events.jsonl"] as const;

export function snapshotFile(extent: number): string {
  return `boundary-e${extent}.json`;
}

export function rowMemberFiles(row: RegisteredRow): string[] {
  return [...ROW_FILES, ...row.snapshotExtents.map(snapshotFile)];
}

export function memberPath(row: RegisteredRow, file: string): string {
  return `${COLLECTIONS[row.collection].memberRoot}/rows/${row.id}/${file}`;
}

export function collectionMemberPaths(key: CollectionKey): string[] {
  return ROWS.filter((row) => row.collection === key).flatMap((row) => rowMemberFiles(row).map((file) => memberPath(row, file)));
}

// ---------------------------------------------------------------------------------------------
// Check 1, inputs side.

export interface DigestedFile {
  readonly path: string;
  readonly bytes: number;
  readonly sha256: string;
}

/** The archive's and member index's SHA-256 against the owner manifest. */
export function ownerDigestProblems(
  source: CollectionSource,
  observed: { readonly archiveSha256: string; readonly memberIndexSha256: string },
  index: MemberIndex,
): string[] {
  const problems: string[] = [];
  if (observed.archiveSha256 !== source.archiveSha256) {
    problems.push(`${source.label} archive SHA-256 ${observed.archiveSha256}, owner manifest ${source.archiveSha256}`);
  }
  if (observed.memberIndexSha256 !== source.memberIndexSha256) {
    problems.push(`${source.label} member index SHA-256 ${observed.memberIndexSha256}, owner manifest ${source.memberIndexSha256}`);
  }
  if (index.archiveSha256 !== source.archiveSha256) {
    problems.push(`${source.label} member index names archive SHA-256 ${index.archiveSha256}, owner manifest ${source.archiveSha256}`);
  }
  return problems;
}

/** `<row id>/<file>`: the last two segments of a path in either spelling. */
export function rowFileKey(path: string): string {
  return path.split(/[\\/]/).slice(-2).join("/");
}

/** The 48 files C1 read (its inputs.json) against the extracted members, by row id and file name. */
export function c1InputProblems(c1Inputs: readonly DigestedFile[], members: readonly DigestedFile[]): string[] {
  const problems: string[] = [];
  const expected = ROWS.flatMap((row) => ROW_FILES.map((file) => `${row.id}/${file}`));
  if (c1Inputs.length !== expected.length) problems.push(`C1 inputs.json lists ${c1Inputs.length} files, not ${expected.length}`);
  const c1 = new Map<string, DigestedFile>();
  for (const entry of c1Inputs) {
    const key = rowFileKey(entry.path);
    if (c1.has(key)) problems.push(`C1 inputs.json lists ${key} twice`);
    if (!expected.includes(key)) problems.push(`C1 inputs.json lists ${key}, not a registered row file`);
    c1.set(key, entry);
  }
  const extracted = new Map(members.map((entry) => [rowFileKey(entry.path), entry]));
  for (const key of expected) {
    const read = c1.get(key);
    const member = extracted.get(key);
    if (read === undefined) problems.push(`C1 inputs.json has no ${key}`);
    if (member === undefined) problems.push(`no extracted member ${key}`);
    if (read === undefined || member === undefined) continue;
    if (member.bytes !== read.bytes) problems.push(`${key}: ${member.bytes} bytes, C1 read ${read.bytes}`);
    if (member.sha256 !== read.sha256) problems.push(`${key}: SHA-256 ${member.sha256}, C1 read ${read.sha256}`);
  }
  return problems;
}

export interface ReceiptMember extends DigestedFile {
  /** Path of the extracted copy relative to the inputs directory. */
  readonly file: string;
}

export interface ReceiptCollection {
  readonly key: CollectionKey;
  readonly collection: string;
  readonly label: string;
  readonly archive: string;
  readonly archiveBytes: number;
  readonly archiveSha256: string;
  readonly memberIndexSha256: string;
  readonly members: readonly ReceiptMember[];
}

export interface InputsReceipt {
  readonly schema: typeof RECEIPT_SCHEMA;
  readonly label: typeof LEAD2_LABEL;
  readonly tar: { readonly path: string; readonly version: string };
  readonly collections: readonly ReceiptCollection[];
  readonly c1Inputs: { readonly compared: number; readonly problems: readonly string[] };
  readonly problems: readonly string[];
  readonly passed: boolean;
  readonly command: string;
}

/** The receipt `inputs` writes. Every member must be present exactly once; a missing one is a problem. */
export function inputsReceipt(input: {
  readonly tar: { readonly path: string; readonly version: string };
  readonly collections: readonly ReceiptCollection[];
  readonly c1Problems: readonly string[];
  readonly problems: readonly string[];
  readonly command: string;
}): InputsReceipt {
  const problems = [...input.problems, ...memberCoverageProblems(input.collections)];
  return {
    schema: RECEIPT_SCHEMA,
    label: LEAD2_LABEL,
    tar: input.tar,
    collections: input.collections,
    c1Inputs: { compared: ROWS.length * ROW_FILES.length, problems: input.c1Problems },
    problems,
    passed: problems.length === 0,
    command: input.command,
  };
}

function memberCoverageProblems(collections: readonly ReceiptCollection[]): string[] {
  const problems: string[] = [];
  for (const key of ["coarse", "fine"] as const) {
    const collection = collections.find((entry) => entry.key === key);
    if (collection === undefined) {
      problems.push(`no ${key} collection`);
      continue;
    }
    const listed = collection.members.map((member) => member.path);
    const expected = collectionMemberPaths(key);
    if (new Set(listed).size !== listed.length) problems.push(`${key}: a member is listed twice`);
    for (const path of expected) if (!listed.includes(path)) problems.push(`${key}: member ${path} missing`);
    for (const path of listed) if (!expected.includes(path)) problems.push(`${key}: unregistered member ${path}`);
  }
  return problems;
}

/** The read's gate: a receipt that did not pass check 1 stops the read. */
export function requirePassedReceipt(value: unknown): InputsReceipt {
  const receipt = value as InputsReceipt;
  if (receipt === null || typeof receipt !== "object" || receipt.schema !== RECEIPT_SCHEMA) {
    throw new Error("the inputs directory holds no lead 2 receipt");
  }
  const problems = [...(receipt.problems ?? []), ...memberCoverageProblems(receipt.collections ?? [])];
  if (receipt.passed !== true || problems.length > 0) {
    throw new Error(`check 1 failed; the read stops: ${problems.join("; ") || "receipt not passed"}`);
  }
  return receipt;
}

// ---------------------------------------------------------------------------------------------
// Check 1, read side (readout.mjs lines 24-26, the roster snapshots and the snapshot identity).

export interface SnapshotListEntry {
  readonly path: string;
  readonly triggerExtent: number;
  readonly actualExtent: number;
  readonly completedCycles: number;
  readonly simTimeSeconds: number;
}

function objectOf(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

/** The fields C1 asserts of spec.row, the v6 surface policy, and no hole-filling option. */
export function specProblems(row: RegisteredRow, spec: unknown): string[] {
  const record = objectOf(spec);
  const fields = objectOf(record?.row);
  if (record === null || fields === null) return [`${row.id} spec.json has no row`];
  const problems: string[] = [];
  const expected: Record<string, unknown> = {
    id: row.id,
    ...C1_FIXED,
    experimentalFacetDips: row.arm,
    dimsN: row.dimsN,
    dxUm: row.dxUm,
    seedRadius: row.seedRadius,
    seedThickness: row.seedThickness,
    targetExtent: row.targetExtent,
    maxSteps: row.maxSteps,
  };
  for (const [key, value] of Object.entries(expected)) {
    if (fields[key] !== value) problems.push(`${row.id} spec row ${key} is ${JSON.stringify(fields[key])}, not ${JSON.stringify(value)}`);
  }
  if (fields.timelineEvent !== undefined) problems.push(`${row.id} spec row has a timelineEvent`);
  if (fields.experimentalHoleFilling !== undefined || record.experimentalHoleFilling !== undefined) {
    problems.push(`${row.id} spec sets experimentalHoleFilling`);
  }
  if (objectOf(record.fixed)?.surfacePolicy !== SURFACE_POLICY) problems.push(`${row.id} spec surfacePolicy is not ${SURFACE_POLICY}`);
  return problems;
}

/** readout.mjs line 26: every spec.fixed equals the first row's. */
export function fixedProblems(specs: readonly { readonly id: string; readonly spec: unknown }[]): string[] {
  if (specs.length === 0) return ["no specs"];
  const first = canonicalJson(objectOf(specs[0].spec)?.fixed);
  return specs.filter((entry) => canonicalJson(objectOf(entry.spec)?.fixed) !== first).map((entry) => `${entry.id} spec.fixed differs from ${specs[0].id}'s`);
}

/** The producer, Node version and exactly the twelve roster snapshots. */
export function resultProblems(row: RegisteredRow, result: unknown): string[] {
  const record = objectOf(result);
  if (record === null) return [`${row.id} result.json is not an object`];
  const problems: string[] = [];
  if (record.gitHead !== row.producer) problems.push(`${row.id} result gitHead ${String(record.gitHead)}, not ${row.producer}`);
  if (record.node !== PRODUCER_NODE) problems.push(`${row.id} result node ${String(record.node)}, not ${PRODUCER_NODE}`);
  const listed = Array.isArray(record.spatialSnapshots) ? (record.spatialSnapshots as SnapshotListEntry[]) : null;
  if (listed === null) return [...problems, `${row.id} result lists no spatialSnapshots`];
  const paths = listed.map((entry) => entry.path);
  const roster = row.snapshotExtents.map(snapshotFile);
  if (paths.length !== roster.length || new Set(paths).size !== paths.length || roster.some((path) => !paths.includes(path))) {
    problems.push(`${row.id} result lists snapshots [${paths.join(", ")}], not the twelve roster snapshots`);
  }
  for (const entry of listed) {
    if (entry.path !== snapshotFile(entry.triggerExtent)) problems.push(`${row.id} snapshot ${entry.path} has trigger ${entry.triggerExtent}`);
  }
  return problems;
}

/** Schema, timing, row id, arm and listed record; the geometry and environment the read uses. */
export function snapshotIdentityProblems(
  row: RegisteredRow,
  spec: unknown,
  listed: SnapshotListEntry | undefined,
  snapshot: unknown,
): string[] {
  const record = objectOf(snapshot);
  const label = `${row.id} ${listed?.path ?? "unlisted snapshot"}`;
  if (record === null || listed === undefined) return [`${label}: no snapshot or no listed record`];
  const problems: string[] = [];
  const dims = { nx: row.dimsN, ny: row.dimsN, nz: row.dimsN };
  const specRow = objectOf(objectOf(spec)?.row) ?? {};
  const expected: Record<string, unknown> = {
    schema: SNAPSHOT_SCHEMA,
    timing: SNAPSHOT_TIMING,
    rowId: row.id,
    experimentalFacetDips: row.arm,
    record: listed,
    dims,
    center: domainCenter(dims),
    dxUm: row.dxUm,
    tempC: specRow.tempC,
    sigmaInfinity: specRow.sigmaInfinity,
    seedRadius: row.seedRadius,
    seedThickness: row.seedThickness,
  };
  for (const [key, value] of Object.entries(expected)) {
    if (canonicalJson(record[key]) !== canonicalJson(value)) problems.push(`${label}: ${key} is ${canonicalJson(record[key])}, not ${canonicalJson(value)}`);
  }
  return problems;
}

export function requireNoProblems(problems: readonly string[], what: string): void {
  if (problems.length > 0) throw new Error(`${what} failed; the read stops: ${problems.join("; ")}`);
}

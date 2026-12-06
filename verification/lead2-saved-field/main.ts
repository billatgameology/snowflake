// Development evidence about one implementation (WP7 lead 2 protocol of docs/plans/
// phase10-two-month-program-nov30.md, item 7): the command line of the saved-field read. The only
// file of the harness with file I/O. It refuses an existing output before reading anything,
// extracts only the registered members as verification/oracle-modes/main.ts does (GNU tar 1.35,
// --force-local), and prints host, Node version, wall time and peak memory at the end.
//
//   node verification/lead2-saved-field/main.ts inputs --coarse <restoredDir> --fine <restoredDir> --tar <path> --out <dir>
//   node verification/lead2-saved-field/main.ts read --in <dir> --out <table.json>

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, renameSync, statSync, writeFileSync } from "node:fs";
import { hostname } from "node:os";
import { join, resolve } from "node:path";
import { isCliEntry } from "../../scripts/cli-entry.ts";
import { commandLine } from "../oracle-modes/cases.ts";
import {
  c1InputProblems,
  COLLECTIONS,
  collectionMemberPaths,
  extractedProblems,
  fixedProblems,
  inputsReceipt,
  memberPath,
  ownerDigestProblems,
  parseMemberIndex,
  REQUIRED_TAR_VERSION,
  requireMember,
  requireNoProblems,
  requirePassedReceipt,
  resultProblems,
  ROWS,
  snapshotFile,
  snapshotIdentityProblems,
  specProblems,
  type DigestedFile,
  type InputsReceipt,
  type ReceiptCollection,
  type SnapshotListEntry,
} from "./inputs.ts";
import {
  analyseRow,
  assembleTable,
  parseEventLines,
  readSavedField,
  registeredSubject,
  type C1Summary,
  type Oct18Profile,
  type RowAnalysis,
  type RowResult,
  type Snapshot,
} from "./read.ts";

const REPOSITORY = resolve(import.meta.dirname, "../..");
const C1_INPUTS = join(REPOSITORY, "evidence/hil-results-review-2026-11-11/cold/inputs.json");
const C1_SUMMARY = join(REPOSITORY, "evidence/hil-results-review-2026-11-11/cold/summary.json");
const OCT18_SUMMARY = join(REPOSITORY, "evidence/hil-results-review-2026-10-18/cold/cold-summary.json");
const SCRIPT = "verification/lead2-saved-field/main.ts";
const USAGE =
  `usage: node ${SCRIPT} inputs --coarse <restoredDir> --fine <restoredDir> --tar <path> --out <dir>\n` +
  `       node ${SCRIPT} read --in <dir> --out <table.json>`;

function option(args: readonly string[], name: string): string {
  const position = args.indexOf(name);
  const value = position === -1 ? undefined : args[position + 1];
  if (value === undefined || value.startsWith("--")) throw new Error(`${name} needs a value\n${USAGE}`);
  return value;
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

/** An archive's SHA-256 in 8 MiB reads, so a quarter-gigabyte archive is never held whole. */
function sha256File(path: string): string {
  const hash = createHash("sha256");
  const buffer = Buffer.alloc(8 * 1024 * 1024);
  const descriptor = openSync(path, "r");
  try {
    for (let read = readSync(descriptor, buffer); read > 0; read = readSync(descriptor, buffer)) hash.update(buffer.subarray(0, read));
  } finally {
    closeSync(descriptor);
  }
  return hash.digest("hex");
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8").replace(/^﻿/, ""));
}

/** Write a finished file once, complete under a temporary name first. */
function writeNew(path: string, text: string): void {
  if (existsSync(path)) throw new Error(`refusing to overwrite ${path}`);
  const temporary = `${path}.tmp-${process.pid}`;
  writeFileSync(temporary, text, { flag: "wx" });
  renameSync(temporary, path);
}

function extractMembers(tar: string, archive: string, destination: string, members: readonly string[]): void {
  mkdirSync(destination, { recursive: true });
  // --force-local: a path with a drive letter names a local archive, never a remote host.
  execFileSync(tar, ["--force-local", "-x", "-z", "-f", archive.replace(/\\/g, "/"), "--", ...members], {
    cwd: destination,
    stdio: "inherit",
  });
}

function runInputs(args: readonly string[]): void {
  const out = resolve(option(args, "--out"));
  if (existsSync(out)) throw new Error(`refusing to overwrite ${out}: --out must be absent`);
  const directories = { coarse: resolve(option(args, "--coarse")), fine: resolve(option(args, "--fine")) };
  const tar = option(args, "--tar");
  const version = execFileSync(tar, ["--version"], { encoding: "utf8" }).split(/\r?\n/)[0].trim();
  if (version !== REQUIRED_TAR_VERSION) throw new Error(`--tar is ${version}, not ${REQUIRED_TAR_VERSION}`);
  mkdirSync(out, { recursive: true });
  const problems: string[] = [];
  const collections = (["coarse", "fine"] as const).map((key): ReceiptCollection => {
    const source = COLLECTIONS[key];
    const indexBytes = readFileSync(join(directories[key], `${source.label}-archive.json`));
    const index = parseMemberIndex(indexBytes.toString("utf8"), source.label);
    const archive = join(directories[key], index.archive);
    const archiveSha256 = sha256File(archive);
    const memberIndexSha256 = sha256(indexBytes);
    problems.push(...ownerDigestProblems(source, { archiveSha256, memberIndexSha256 }, index));
    const paths = collectionMemberPaths(key);
    const entries = paths.map((path) => requireMember(index, path));
    extractMembers(tar, archive, join(out, key), paths);
    const members = entries.map((entry) => {
      const file = `${key}/${entry.path}`;
      const bytes = readFileSync(join(out, file));
      const observed = { bytes: bytes.length, sha256: sha256(bytes) };
      problems.push(...extractedProblems(entry, observed));
      return { path: entry.path, ...observed, file };
    });
    return {
      key, collection: source.collection, label: source.label, archive: index.archive,
      archiveBytes: statSync(archive).size, archiveSha256, memberIndexSha256, members,
    };
  });
  const c1 = (readJson(C1_INPUTS) as { inputs: DigestedFile[] }).inputs;
  const c1Problems = c1InputProblems(c1, collections.flatMap((collection) => collection.members));
  const receipt = inputsReceipt({
    tar: { path: tar, version },
    collections,
    c1Problems,
    problems: [...problems, ...c1Problems],
    command: commandLine(SCRIPT, ["inputs", ...args]),
  });
  writeNew(join(out, "receipt.json"), `${JSON.stringify(receipt, null, 1)}\n`);
  for (const collection of collections) {
    process.stdout.write(`${collection.collection} (${collection.label}): ${collection.members.length} members extracted\n`);
  }
  process.stdout.write(`C1's 48 row files: ${c1Problems.length === 0 ? "equal" : `${c1Problems.length} problems`}\n`);
  process.stdout.write(`check 1 (inputs): ${receipt.passed ? "passed" : `FAILED, ${receipt.problems.length} problems: ${receipt.problems.join("; ")}`}\n`);
  if (!receipt.passed) process.exitCode = 1;
}

/** An extracted member's bytes, checked against the digest the receipt recorded for it. */
function inputMember(directory: string, receipt: InputsReceipt, path: string): Buffer {
  const member = receipt.collections.flatMap((collection) => collection.members).find((entry) => entry.path === path);
  if (member === undefined) throw new Error(`the inputs receipt has no member ${path}`);
  const bytes = readFileSync(join(directory, member.file));
  if (bytes.length !== member.bytes || sha256(bytes) !== member.sha256) throw new Error(`${member.file} no longer matches its receipt`);
  return bytes;
}

function runRead(args: readonly string[]): void {
  const out = resolve(option(args, "--out"));
  if (existsSync(out)) throw new Error(`refusing to overwrite ${out}`);
  const directory = resolve(option(args, "--in"));
  const receiptBytes = readFileSync(join(directory, "receipt.json"));
  const receipt = requirePassedReceipt(JSON.parse(receiptBytes.toString("utf8")));
  const specs: { id: string; spec: unknown }[] = [];
  const analyses: RowAnalysis[] = [];
  for (const row of ROWS) {
    const member = (file: string): Buffer => inputMember(directory, receipt, memberPath(row, file));
    const spec = JSON.parse(member("spec.json").toString("utf8")) as unknown;
    const result = JSON.parse(member("result.json").toString("utf8")) as RowResult & { spatialSnapshots?: SnapshotListEntry[] };
    member("exit.json");
    const problems = [...specProblems(row, spec), ...resultProblems(row, result)];
    const snapshots = row.snapshotExtents.map((extent) => {
      const snapshot = JSON.parse(member(snapshotFile(extent)).toString("utf8")) as Snapshot;
      const listed = result.spatialSnapshots?.find((entry) => entry.path === snapshotFile(extent));
      problems.push(...snapshotIdentityProblems(row, spec, listed, snapshot));
      return snapshot;
    });
    requireNoProblems(problems, `check 1 (${row.id})`);
    specs.push({ id: row.id, spec });
    const events = parseEventLines(member("events.jsonl").toString("utf8"));
    analyses.push(analyseRow({ subject: registeredSubject(row), result, events, snapshots }));
    process.stdout.write(`read ${row.id}: ${events.length} events, ${snapshots.length} snapshots\n`);
  }
  requireNoProblems(fixedProblems(specs), "check 1 (spec.fixed)");
  const parts = readSavedField(analyses, readJson(C1_SUMMARY) as C1Summary, (readJson(OCT18_SUMMARY) as { spatial: Oct18Profile[] }).spatial);
  const table = assembleTable(parts, sha256(receiptBytes));
  writeNew(out, `${JSON.stringify(table, null, 1)}\n`);
  for (const stage of parts.stages) {
    process.stdout.write(`${stage.rowId} tip ${stage.stageTip}: ${stage.reading.label}` +
      (stage.snapshot === null ? "" : ` (${stage.snapshot}, ${stage.elapsedSeconds} s after entry)`) + "\n");
  }
  process.stdout.write(`G6's reading: ${parts.g6.label} (${parts.g6.callsOutOfEleven} calls)\n`);
  for (const mark of parts.forecasts) process.stdout.write(`${mark.id}: ${mark.status} (${mark.note})\n`);
}

function hostReport(started: number): string {
  const wallSeconds = (performance.now() - started) / 1000;
  const peakMiB = process.resourceUsage().maxRSS / 1024;
  return `host ${hostname()}, Node ${process.version}, wall ${wallSeconds.toFixed(1)} s, peak memory ${peakMiB.toFixed(1)} MiB\n`;
}

export function lead2Cli(argv: readonly string[]): void {
  const [command, ...rest] = argv;
  if (command !== "inputs" && command !== "read") throw new Error(USAGE);
  const started = performance.now();
  try {
    if (command === "inputs") runInputs(rest);
    else runRead(rest);
  } finally {
    process.stdout.write(hostReport(started));
  }
}

if (isCliEntry(import.meta.url)) {
  try {
    lead2Cli(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}

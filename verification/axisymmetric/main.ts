// Numerics verification only (decision 0063 item 3): command line of the axisymmetric harness
// (WP4 V1-V3 protocol, item 10; WP4 V1b protocol, registered 2026-12-01, items 1 and 10). The only
// file of the harness with file I/O; no test imports it.
//
//   node verification/axisymmetric/main.ts list [--set v1b]
//   node verification/axisymmetric/main.ts rows --out <dir> [--only <prefix>]
//   node verification/axisymmetric/main.ts walks --out <dir> [--only <prefix>]
//   node verification/axisymmetric/main.ts table --in <rows dir> --references <walks dir> --out <file>
//   node verification/axisymmetric/main.ts rows --set v1b --out <dir> [--only <prefix>]
//   node verification/axisymmetric/main.ts table --set v1b --in <rows dir> --regression <dir> --out <file>
//   node verification/axisymmetric/main.ts list --set v4
//   node verification/axisymmetric/main.ts rows --set v4 --out <dir> [--only <prefix>,<prefix>,...]
//   node verification/axisymmetric/main.ts table --set v4 --in <dir> --regression <dir> --regression-v1b <dir> --out <file>
//   node verification/axisymmetric/main.ts list --set jan
//   node verification/axisymmetric/main.ts rows --set jan --out <dir> [--only <prefix>,<prefix>,...]
//   node verification/axisymmetric/main.ts table --set jan --in <dir> --regression <dir> --regression-v1b <dir> --regression-v4 <dir> --out <file>
//   node verification/axisymmetric/main.ts list --set corner
//   node verification/axisymmetric/main.ts rows --set corner --out <dir> [--only <prefix>,<prefix>,...]
//   node verification/axisymmetric/main.ts table --set corner --in <dir> --regression <dir> --regression-v1b <dir> --regression-v4 <dir> --regression-jan <dir> --out <file>
//
// Under --set corner (WP4 follow-up protocol on corner cells, registered 2026-12-05, items 1 and 10),
// `rows` runs the fcb rows only (corner-basal) and refuses January's and V4's ids by name, which rerun
// under `rows --set jan` and `rows --set v4`; each row writes January's three files. `table --set
// corner` reads the four fcb rows below --in, January's eight reruns below --regression-jan and V4's
// twelve below --regression-v4, checks 11 against --regression, --regression-v1b and the twenty records
// January's table consumed, and reads the committed corner-basal probe records (item 7).
//
// Under --set jan (WP4 January protocol, registered 2026-12-01, items 1 and 10), `rows` runs the
// candidate rows jat-<h> and jsl-<h> (a triggered conditional row only by its own prefix, jsw-...; the
// floor arm and the twelve controls, which run under `rows --set v4`, are refused by name) and writes
// V4's three files per row. `table --set jan` reads the candidate rows below --in and V4's twelve control
// rows below --regression-v4, checks 11 against --regression, --regression-v1b and the committed V4 row
// records, and reads the committed probe records (item 7).
//
// Without --set the commands are the V1-V3 ones, unchanged. Under --set v1b, `rows` writes the V1b
// roster, and `table` reads the V1b rows and, for check 11, the --regression directory where `rows`
// without --set wrote the 46 V1-V3 rows after the V1b code, with the committed V1-V3 row records of
// evidence/phase10-axisymmetric-v1/rows/; V1b has no walks, so it takes no --references.
//
// Under --set v4 (WP4 V4 protocol, registered 2026-12-01, items 1 and 10), `rows --only` takes a
// comma-separated list of prefixes and runs the rows in the list's order; each row writes its field
// file <id>.field.f64, its events file <id>.events.json and, last, its row record <id>.row.json, whose
// run block names the command, Node version, host, start and end times, peak resident memory, the
// commit and whether the tree was clean. `table --set v4` reads every row record in the directory
// tree below --in, refuses a duplicate id, an id outside the roster, a missing one, a row run on a
// tree that was not clean and rows run at different commits, reads check 11 from --regression (the 46
// V1-V3 rows) and --regression-v1b (the 20 V1b rows), reads the committed probe and extension records,
// records each consumed record's sha256 and its own commit, and writes the table.
//
// `rows` and `walks` never overwrite a finished file: a row whose <id>.row.json (a walk whose
// <id>.walk.json) exists is skipped, so the same command re-runs only what a killed process left
// unfinished. Each row writes its field file <id>.field.f64 first and its row file last. Rows and
// walks run one after another in this process, with the registered settings only. Rows,
// references and table are separate steps, so none supplies both sides of its comparison (Rule 9).

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isCliEntry } from "../../scripts/cli-entry.ts";
import { AXI_CASES, AXI_ROSTER, AXI_WALK_SETTINGS, V1B_CASES, V1B_ROSTER, V4_CASES, V4_ROSTER, V5_CASES, v4Selection, v5Selection, type V5AxiCase } from "./cases.ts";
import type { RegressionDigest, RegressionInput, RegressionRerun } from "./checks.ts";
import { freeSpaceWalk } from "./references.ts";
import {
  assembleAxiTable,
  assembleGrowthRow,
  assembleSteadyRow,
  assembleV1bGrowthRow,
  assembleV1bSteadyRow,
  assembleV1bTable,
  assembleV4Row,
  assembleV4Table,
  assembleWalkRecord,
  fieldArrays,
  growthFieldArrays,
  solveGrowthCase,
  solveSteadyCase,
  solveV1bGrowthCase,
  solveV1bSteadyCase,
  solveV4Case,
  v1bFieldArrays,
  v1bGrowthFieldArrays,
  v4EventsFile,
  v4FieldArrays,
  v4ScratchFiles,
  type AxiFieldRecord,
  type AxiRowInput,
  type AxiRowRecord,
  type AxiRunRecord,
  type AxiWalkRecord,
  type V1bRowInput,
  type V1bRowRecord,
  type V4EventsFile,
  type V4RowInput,
  type V4RowRecord,
  type V4RunRecord,
} from "./table.ts";
import {
  assembleV5AxiRow,
  assembleV5OracleRow,
  assembleV5Table,
  solveV5AxiCase,
  solveV5OracleCase,
  v5AxiEventsFile,
  v5AxiFieldArrays,
  v5OracleEventsFile,
  v5ScratchFiles,
  type V5AxiEventsFile,
  type V5AxiRowRecord,
  type V5OracleInput,
  type V5OracleRowRecord,
  type V5OracleEventsFile,
  type V5RowInput,
  type V5RunRecord,
} from "./table.ts";
// WP4 January (registered 2026-12-01): its roster, producer and table.
import { JAN_ROSTER, janSelection } from "./cases.ts";
import {
  assembleJanRow,
  assembleJanTable,
  janEventsFile,
  janFieldArrays,
  janScratchFiles,
  solveJanCase,
  type JanEventsFile,
  type JanRowInput,
  type JanRowRecord,
  type JanRunRecord,
} from "./table.ts";

// The WP4 follow-up protocol on corner cells (registered 2026-12-05): its roster, producer and table.
import { CORNER_ROSTER, cornerSelection } from "./cases.ts";
import {
  assembleCornerRow,
  assembleCornerTable,
  cornerEventsFile,
  cornerFieldArrays,
  cornerScratchFiles,
  solveCornerCase,
  type CornerEventsFile,
  type CornerRowInput,
  type CornerRowRecord,
} from "./table.ts";

/** The committed V4 row records V5's check 11 compares with (V5 item 7, check 11). */
const COMMITTED_V4_ROWS = fileURLToPath(new URL("../../evidence/phase10-axisymmetric-v4/rows/", import.meta.url));
/** V5's check 11 reruns V4's nine rows at 0.4, 0.2 and 0.1 um (V5 item 7, check 11; item 9's command). */
const V5_V4_REGRESSION_IDS = ["v4t-0p4", "v4t-0p2", "v4t-0p1", "v4u-0p4", "v4u-0p2", "v4u-0p1", "v4k-0p4", "v4k-0p2", "v4k-0p1"] as const;

/** The committed V1-V3 row records check 11 compares with (V1b item 8, check 11). */
const COMMITTED_V1V3_ROWS = fileURLToPath(new URL("../../evidence/phase10-axisymmetric-v1/rows/", import.meta.url));
/** The committed V1b row records V4's check 11 compares with (V4 item 8, check 11). */
const COMMITTED_V1B_ROWS = fileURLToPath(new URL("../../evidence/phase10-axisymmetric-v1b/rows/", import.meta.url));
/** January's committed table and row records, whose consumed digests the follow-up's check 11 compares with (follow-up item 8). */
const COMMITTED_JAN_TABLE = fileURLToPath(new URL("../../evidence/phase10-axisymmetric-jan/table.json", import.meta.url));
const COMMITTED_JAN_ROWS = fileURLToPath(new URL("../../evidence/phase10-axisymmetric-jan/rows/", import.meta.url));
/** The repository root, where the committed probe and extension records are read (V4 item 7). */
const REPOSITORY_ROOT = fileURLToPath(new URL("../../", import.meta.url));

function option(args: readonly string[], name: string): string | undefined {
  const position = args.indexOf(name);
  if (position === -1) return undefined;
  const value = args[position + 1];
  if (value === undefined || value.startsWith("--")) throw new Error(`${name} needs a value`);
  return value;
}

function requiredOption(args: readonly string[], name: string): string {
  const value = option(args, name);
  if (value === undefined) throw new Error(`${name} is required`);
  return value;
}

function flatNumbers(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every((entry) => typeof entry === "number" || (Array.isArray(entry) && entry.every((part) => typeof part === "number")))
  );
}

function scalar(value: unknown): boolean {
  return value === null || ["number", "string", "boolean"].includes(typeof value);
}

/** An object of scalars, flat number arrays and objects of scalars (a growth event, an arm). */
function shallowObject(value: unknown): boolean {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.values(value as Record<string, unknown>).every(
    (entry) =>
      entry === undefined ||
      scalar(entry) ||
      flatNumbers(entry) ||
      (entry !== null && typeof entry === "object" && !Array.isArray(entry) && Object.values(entry as Record<string, unknown>).every(scalar)),
  );
}

/**
 * Compact JSON: objects one key per line, except shallow objects (a growth event, a solve record)
 * on one line; arrays of numbers (or of number pairs) on one line.
 */
export function formatJson(value: unknown, indent = ""): string {
  const inner = `${indent} `;
  if (Array.isArray(value)) {
    if (flatNumbers(value)) return JSON.stringify(value);
    if (value.length === 0) return "[]";
    return `[\n${value.map((entry) => `${inner}${formatJson(entry, inner)}`).join(",\n")}\n${indent}]`;
  }
  if (shallowObject(value)) return JSON.stringify(value);
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).filter(([, entry]) => entry !== undefined);
    if (entries.length === 0) return "{}";
    return `{\n${entries.map(([key, entry]) => `${inner}${JSON.stringify(key)}: ${formatJson(entry, inner)}`).join(",\n")}\n${indent}}`;
  }
  return JSON.stringify(value);
}

/** Write a finished file once: complete under a temporary name first, so a kill never leaves half of it. */
function writeNew(path: string, text: string | Buffer): void {
  if (existsSync(path)) throw new Error(`refusing to overwrite ${path}`);
  const temporary = `${path}.tmp-${process.pid}`;
  writeFileSync(temporary, text, { flag: "wx" });
  renameSync(temporary, path);
}

/** One process per output directory; a lock left by a killed process is cleared. */
function acquireLock(path: string): () => void {
  if (existsSync(path)) {
    const holder = Number(readFileSync(path, "utf8").trim());
    let alive = false;
    if (Number.isSafeInteger(holder) && holder > 0) {
      try {
        process.kill(holder, 0);
        alive = true;
      } catch {
        alive = false;
      }
    }
    if (alive) throw new Error(`another harness process ${holder} holds ${path}`);
    rmSync(path, { force: true });
  }
  writeFileSync(path, `${process.pid}\n`, { flag: "wx" });
  return () => rmSync(path, { force: true });
}

function encodeField(arrays: ReadonlyArray<{ readonly data: Float64Array }>): Buffer {
  const count = arrays.reduce((sum, array) => sum + array.data.length, 0);
  const buffer = Buffer.alloc(count * 8);
  let offset = 0;
  for (const { data } of arrays) {
    for (let index = 0; index < data.length; index++) {
      buffer.writeDoubleLE(data[index] as number, offset);
      offset += 8;
    }
  }
  return buffer;
}

function runRecord(command: string, startedAt: string, wallSeconds: number): AxiRunRecord {
  return {
    command,
    node: process.version,
    host: { platform: process.platform, arch: process.arch, cpuModel: cpus()[0]?.model ?? "unknown" },
    startedAt,
    finishedAt: new Date().toISOString(),
    wallSeconds,
  };
}

/** Write a row's field file (replacing a killed run's leftover) and return its record. */
function writeField(
  directory: string,
  id: string,
  arrays: ReadonlyArray<{ readonly name: string; readonly data: Float64Array }>,
): AxiFieldRecord {
  const buffer = encodeField(arrays);
  const fieldName = `${id}.field.f64`;
  const fieldPath = join(directory, fieldName);
  // A field without its row file is not finished: a killed run's leftover is replaced.
  rmSync(fieldPath, { force: true });
  writeNew(fieldPath, buffer);
  return {
    file: fieldName,
    bytes: buffer.length,
    sha256: createHash("sha256").update(buffer).digest("hex"),
    layout: arrays.map((array) => ({ name: array.name, length: array.data.length })),
  };
}

function runRows(args: readonly string[]): void {
  const directory = resolve(requiredOption(args, "--out"));
  const prefix = option(args, "--only") ?? "";
  mkdirSync(directory, { recursive: true });
  const release = acquireLock(join(directory, "rows.lock"));
  const command = `node verification/axisymmetric/main.ts rows ${args.join(" ")}`;
  try {
    const selected = AXI_CASES.filter((row) => row.id.startsWith(prefix));
    if (selected.length === 0) throw new Error(`no registered row starts with "${prefix}"`);
    for (const registered of selected) {
      const rowPath = join(directory, `${registered.id}.row.json`);
      if (existsSync(rowPath)) {
        process.stdout.write(`${registered.id}: finished, not overwritten\n`);
        continue;
      }
      const startedAt = new Date().toISOString();
      const began = performance.now();
      if (registered.kind === "growth") {
        const solved = solveGrowthCase(registered);
        const arrays = growthFieldArrays(solved);
        const wallSeconds = (performance.now() - began) / 1000;
        const field = writeField(directory, registered.id, arrays);
        const row = assembleGrowthRow(solved, field, runRecord(command, startedAt, wallSeconds));
        writeNew(rowPath, `${formatJson(row)}\n`);
        const growth = row.growth;
        const iterations = growth.events.reduce((sum, event) => sum + event.solve.iterations, 0);
        const restarts = growth.events.reduce((sum, event) => sum + event.solve.restarts, 0);
        const last = growth.events[growth.events.length - 1];
        const largestBound = growth.events.reduce((largest, event) => Math.max(largest, event.solve.uptakeErrorBound), 0);
        process.stdout.write(
          `${registered.id}: ${growth.status === "reached" ? `reached 1.5 R0 at ${String(growth.timeToTargetS)} s` : `NOT CONVERGED (${String(growth.failure)}) at event ${String(last?.index)}, scaled residual ${last?.solve.relativeScaledResidual.toExponential(2) ?? "?"}`}; ` +
            `${growth.events.length} events, ${iterations} iterations, ${restarts} restarts; largest uptake error bound ${largestBound.toExponential(2)}; ` +
            `ledger ${growth.ledger.imbalanceOverStart.toExponential(2)}; ${wallSeconds.toFixed(2)} s\n`,
        );
        continue;
      }
      const solved = solveSteadyCase(registered);
      const arrays = fieldArrays(solved);
      const wallSeconds = (performance.now() - began) / 1000;
      const field = writeField(directory, registered.id, arrays);
      const row = assembleSteadyRow(solved, field, runRecord(command, startedAt, wallSeconds));
      writeNew(rowPath, `${formatJson(row)}\n`);
      const solves = row.solves
        .map(
          (solve) =>
            `${solve.start} ${solve.converged ? "converged" : `NOT CONVERGED (${String(solve.failure)})`} in ${solve.iterations} iterations, ` +
            `scaled residual ${solve.relativeScaledResidual.toExponential(2)}, balance ${solve.balance.toExponential(2)}, uptake error bound ${solve.uptakeErrorBound.toExponential(2)}`,
        )
        .join("; ");
      process.stdout.write(`${registered.id}: ${solves}; ${wallSeconds.toFixed(2)} s\n`);
    }
  } finally {
    release();
  }
}

/**
 * The eleven free-space walks of item 5 with the registered settings (item 1, restated from WP1:
 * 4,000,000 walkers per launch sphere, seed 20261130, capture 1e-3 cells). No option changes them.
 */
function runWalks(args: readonly string[]): void {
  const directory = resolve(requiredOption(args, "--out"));
  const prefix = option(args, "--only") ?? "";
  mkdirSync(directory, { recursive: true });
  const release = acquireLock(join(directory, "walks.lock"));
  const command = `node verification/axisymmetric/main.ts walks ${args.join(" ")}`;
  try {
    const selected = AXI_ROSTER.walks.filter((walk) => walk.id.startsWith(prefix));
    if (selected.length === 0) throw new Error(`no registered walk starts with "${prefix}"`);
    for (const walkCase of selected) {
      const path = join(directory, `${walkCase.id}.walk.json`);
      if (existsSync(path)) {
        process.stdout.write(`${walkCase.id}: finished, not overwritten\n`);
        continue;
      }
      const startedAt = new Date().toISOString();
      const began = performance.now();
      const walk = freeSpaceWalk(walkCase, AXI_WALK_SETTINGS);
      const wallSeconds = (performance.now() - began) / 1000;
      const record = assembleWalkRecord(walkCase, walk, AXI_WALK_SETTINGS, runRecord(command, startedAt, wallSeconds));
      writeNew(path, `${formatJson(record)}\n`);
      const estimate = record.capacitanceCells;
      process.stdout.write(
        `${walkCase.id}: C ${String(estimate.value)} +- ${String(estimate.standardError)} cells over ${estimate.walkers} walkers; ${wallSeconds.toFixed(1)} s\n`,
      );
    }
  } finally {
    release();
  }
}

/** `--set`: absent for the V1-V3 roster; `v1b`, `v4`, `v5`, `jan` or `corner` for those rosters. */
function rosterSet(args: readonly string[]): "v1v3" | "v1b" | "v4" | "v5" | "jan" | "corner" {
  const value = option(args, "--set");
  if (value === undefined) return "v1v3";
  if (value === "v1b") return "v1b";
  if (value === "v4") return "v4";
  if (value === "v5") return "v5";
  if (value === "jan") return "jan";
  if (value === "corner") return "corner";
  throw new Error(`--set takes v1b, v4, v5, jan or corner (without --set the V1-V3 roster runs), got ${value}`);
}

/** A file of one JSON object whose `key` array holds one item per line. */
function linesJson(file: Record<string, unknown>, key: string): string {
  const { [key]: items, ...head } = file;
  const fields = Object.entries(head).map(([name, value]) => `${JSON.stringify(name)}:${JSON.stringify(value)}`);
  const list = items as readonly unknown[];
  return `{${fields.join(",")},${JSON.stringify(key)}:[\n${list.map((item) => JSON.stringify(item)).join(",\n")}\n]}\n`;
}

/** Write an events file (replacing a killed run's leftover) and return its digest record. */
function writeEvents(directory: string, id: string, text: string): { readonly file: string; readonly bytes: number; readonly sha256: string } {
  const name = `${id}.events.json`;
  const path = join(directory, name);
  const bytes = Buffer.from(text, "utf8");
  rmSync(path, { force: true });
  writeNew(path, bytes);
  return { file: name, bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
}

/**
 * An oracle row's record below `directory` (V5 item 1: "A solver-axi row reads its oracle row's record
 * below --oracle <dir> and records that record's sha256"), with its events file as read. Refused when
 * the id is not found exactly once.
 */
export function readV5OracleInput(directory: string, id: string): V5OracleInput {
  if (!existsSync(directory)) throw new Error(`the oracle directory ${directory} does not exist`);
  const found: string[] = [];
  for (const folder of directoriesBelow(directory)) if (existsSync(join(folder, `${id}.row.json`))) found.push(folder);
  if (found.length !== 1) throw new Error(`${id}.row.json is found ${found.length} times below ${directory} (${found.join(", ") || "none"}); exactly one is required`);
  const folder = found[0] as string;
  const bytes = readFileSync(join(folder, `${id}.row.json`));
  const row = JSON.parse(bytes.toString("utf8")) as V5OracleRowRecord;
  let events: V5OracleInput["events"] = null;
  const eventsPath = join(folder, `${id}.events.json`);
  if (row.events?.file === `${id}.events.json` && existsSync(eventsPath)) {
    const eventsBytes = readFileSync(eventsPath);
    events = {
      sha256: createHash("sha256").update(eventsBytes).digest("hex"),
      bytes: eventsBytes.length,
      record: JSON.parse(eventsBytes.toString("utf8")) as V5OracleEventsFile,
    };
  }
  return { source: relative(REPOSITORY_ROOT, join(folder, `${id}.row.json`)).split("\\").join("/"), rowSha256: createHash("sha256").update(bytes).digest("hex"), row, events };
}

/**
 * The V5 rows (V5 item 4) with the registered settings only, in the order --only names them. An oracle
 * row writes its events file and its row record; a solver-axi row reads its oracle row's record below
 * --oracle, and writes its field file, its events file and its row record. Each row's run block names
 * the command, Node version, host, start and end times, peak resident memory, the commit and whether
 * the tree was clean (V4 item 1).
 */
function runV5Rows(args: readonly string[]): void {
  const directory = resolve(requiredOption(args, "--out"));
  const oracleOption = option(args, "--oracle");
  const selected = v5Selection(option(args, "--only"));
  const needsOracle = selected.filter((row): row is V5AxiCase => row.kind === "solver-axi");
  if (needsOracle.length > 0 && oracleOption === undefined) {
    throw new Error(`rows --set v5: ${needsOracle.map((row) => row.id).join(", ")} read their oracle rows' records below --oracle <dir>, which is required`);
  }
  mkdirSync(directory, { recursive: true });
  const release = acquireLock(join(directory, "rows.lock"));
  const command = `node verification/axisymmetric/main.ts rows ${args.join(" ")}`;
  try {
    for (const registered of selected) {
      const rowPath = join(directory, `${registered.id}.row.json`);
      if (existsSync(rowPath)) {
        process.stdout.write(`${registered.id}: finished, not overwritten\n`);
        continue;
      }
      const startedAt = new Date().toISOString();
      const treeAtStart = treeState();
      const began = performance.now();
      const runBlock = (solveSeconds: number): V5RunRecord => {
        const treeAtEnd = treeState();
        return {
          ...runRecord(command, startedAt, (performance.now() - began) / 1000),
          peakResidentKiB: process.resourceUsage().maxRSS,
          commit: treeAtStart.commit,
          clean: treeAtStart.clean && treeAtEnd.clean && treeAtStart.commit === treeAtEnd.commit,
          treeAtStart,
          treeAtEnd,
          solveSeconds,
        };
      };
      if (registered.kind === "oracle") {
        const solved = solveV5OracleCase(registered, (update) => {
          if (update.index % 25 === 0 || update.surface === null) {
            process.stdout.write(
              `  ${registered.id} record ${update.index}: t ${update.simTimeSeconds} s, mass ${update.geometricMass} sites, ${update.shape.zLayers} layers, r ${update.shape.r}, ` +
                `${update.relaxation.sweeps} sweeps; ${((performance.now() - began) / 1000).toFixed(1)} s\n`,
            );
          }
        });
        const eventsFile = v5OracleEventsFile(solved);
        const events = writeEvents(directory, registered.id, linesJson(eventsFile as unknown as Record<string, unknown>, "updates"));
        const run = runBlock(solved.solveSeconds);
        const row = assembleV5OracleRow(solved, eventsFile, events, run);
        writeNew(rowPath, `${formatJson(row)}\n`);
        const interval = row.readings.interval;
        process.stdout.write(
          `${registered.id}: ${row.end.kind === "registered" ? "stopped as registered" : "INVALID"} (${row.end.reason}${row.end.error === null ? "" : `: ${row.end.error}`}); ${row.records} records; ` +
            `${interval === null ? "no interval" : `t1 ${interval.t1} s, t2 ${interval.t2} s, m1 ${interval.m1Sites}, m2 ${interval.m2Sites} sites, G ${interval.geometricGrowthM3} m^3`}; ` +
            `${run.wallSeconds.toFixed(1)} s, peak ${(run.peakResidentKiB / 1024).toFixed(0)} MiB; tree ${run.clean ? "clean" : "NOT CLEAN"} at ${run.commit.slice(0, 12)}\n`,
        );
        continue;
      }
      const oracle = readV5OracleInput(resolve(oracleOption as string), registered.oracle);
      const solved = solveV5AxiCase(registered, oracle);
      const arrays = v5AxiFieldArrays(solved);
      const field = writeField(directory, registered.id, arrays);
      const eventsFile = v5AxiEventsFile(solved);
      const events = writeEvents(directory, registered.id, linesJson(eventsFile as unknown as Record<string, unknown>, "events"));
      const run = runBlock(solved.solveSeconds);
      const row = assembleV5AxiRow(solved, eventsFile, field, events, run);
      writeNew(rowPath, `${formatJson(row)}\n`);
      const growth = row.growth;
      process.stdout.write(
        `${registered.id}: ${growth.status}${growth.failure === null ? "" : ` (${growth.failure})`}; start ${row.start.rule}${row.start.f0 === null ? "" : ` f0 ${row.start.f0}`}; ` +
          `${growth.events} solves, ${growth.completions} completions; ratio ${row.readings === null ? "none" : String(row.readings.ratio)}; ` +
          `ledger ${growth.ledger === null ? "none" : growth.ledger.imbalanceOverStart.toExponential(2)}; ${run.wallSeconds.toFixed(2)} s (growth ${solved.solveSeconds.toFixed(2)} s), ` +
          `peak ${(run.peakResidentKiB / 1024).toFixed(0)} MiB; tree ${run.clean ? "clean" : "NOT CLEAN"} at ${run.commit.slice(0, 12)}\n`,
      );
    }
  } finally {
    release();
  }
}

/** `git rev-parse HEAD` and whether `git status --porcelain` is empty, in the repository root. */
function treeState(): { readonly commit: string; readonly clean: boolean } {
  const git = (args: readonly string[]): string => execFileSync("git", [...args], { cwd: REPOSITORY_ROOT, encoding: "utf8" });
  return { commit: git(["rev-parse", "HEAD"]).trim(), clean: git(["status", "--porcelain"]).trim() === "" };
}

/** An events file as one JSON object with one event per line. */
function eventsJson(file: V4EventsFile): string {
  const { events, ...head } = file;
  const fields = Object.entries(head).map(([key, value]) => `${JSON.stringify(key)}:${JSON.stringify(value)}`);
  return `{${fields.join(",")},"events":[\n${events.map((event) => JSON.stringify(event)).join(",\n")}\n]}\n`;
}

/** The V4 rows (V4 item 4) with the registered settings only, in the order --only names them. */
function runV4Rows(args: readonly string[]): void {
  const directory = resolve(requiredOption(args, "--out"));
  const selected = v4Selection(option(args, "--only"));
  mkdirSync(directory, { recursive: true });
  const release = acquireLock(join(directory, "rows.lock"));
  const command = `node verification/axisymmetric/main.ts rows ${args.join(" ")}`;
  try {
    for (const registered of selected) {
      const rowPath = join(directory, `${registered.id}.row.json`);
      if (existsSync(rowPath)) {
        process.stdout.write(`${registered.id}: finished, not overwritten\n`);
        continue;
      }
      const startedAt = new Date().toISOString();
      const treeAtStart = treeState();
      const began = performance.now();
      const solved = solveV4Case(registered);
      const arrays = v4FieldArrays(solved);
      const field = writeField(directory, registered.id, arrays);
      const eventsFile = v4EventsFile(solved);
      const eventsName = `${registered.id}.events.json`;
      const eventsPath = join(directory, eventsName);
      const eventsBytes = Buffer.from(eventsJson(eventsFile), "utf8");
      rmSync(eventsPath, { force: true });
      writeNew(eventsPath, eventsBytes);
      const events = { file: eventsName, bytes: eventsBytes.length, sha256: createHash("sha256").update(eventsBytes).digest("hex") };
      const treeAtEnd = treeState();
      const wallSeconds = (performance.now() - began) / 1000;
      const run: V4RunRecord = {
        ...runRecord(command, startedAt, wallSeconds),
        peakResidentKiB: process.resourceUsage().maxRSS,
        commit: treeAtStart.commit,
        clean: treeAtStart.clean && treeAtEnd.clean && treeAtStart.commit === treeAtEnd.commit,
        treeAtStart,
        treeAtEnd,
        growthSeconds: solved.growthSeconds,
        fixedShapeSeconds: solved.fixedShapeSeconds,
      };
      const row = assembleV4Row(solved, eventsFile, field, events, run);
      writeNew(rowPath, `${formatJson(row)}\n`);
      const growth = row.growth;
      const at = (name: string): string => {
        const state = row.states.find((entry) => entry.name === name);
        return state === undefined
          ? `${name} none`
          : `${name} ${String(state.timeS)} s: L ${(1e6 * state.shape.halfLengthM).toFixed(4)} R0 ${(1e6 * state.shape.equatorRadiusM).toFixed(4)} ` +
              `D ${(1e6 * state.shape.hollowDepthM).toFixed(4)} um, V ${(1e18 * state.shape.volumeM3).toFixed(2)} um3`;
      };
      process.stdout.write(
        `${registered.id}: ${growth.status}${growth.failure === null ? "" : ` (${growth.failure})`}; ${growth.events} solves, ${growth.completions} completions, ` +
          `${growth.newtonSteps === null ? "PCG" : `${growth.newtonSteps.total} Newton steps (largest ${growth.newtonSteps.largestPerSolve})`}, ${growth.innerIterations} inner iterations, ` +
          `${growth.restarts} restarts; largest measure ${growth.largest.outerMeasure.toExponential(3)}, balance ${growth.largest.balance.toExponential(3)}; ` +
          `${at("readout")}; ${at("final")}; fixed shapes ${row.fixedShapes.map((shape) => `${shape.split}: ${shape.solve?.converged === true ? "converged" : `NOT CONVERGED (${String(shape.solve?.failure ?? shape.error)})`}`).join(", ") || "none"}; ` +
          `${wallSeconds.toFixed(2)} s (growth ${solved.growthSeconds.toFixed(2)} s), peak ${(run.peakResidentKiB / 1024).toFixed(0)} MiB; tree ${run.clean ? "clean" : "NOT CLEAN"} at ${run.commit.slice(0, 12)}\n`,
      );
    }
  } finally {
    release();
  }
}

/** Every directory at or below `directory`, the directory itself first, children in name order. */
function directoriesBelow(directory: string): string[] {
  const found = [directory];
  for (const name of readdirSync(directory).sort()) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) found.push(...directoriesBelow(path));
  }
  return found;
}

/** Every V4 row record in the tree below `directory`, with its field and events files as read. */
export function readV4RowInputs(directory: string): V4RowInput[] {
  if (!existsSync(directory)) throw new Error(`refusing to assemble: the row directory ${directory} does not exist`);
  const inputs: V4RowInput[] = [];
  for (const folder of directoriesBelow(directory)) {
    for (const name of readdirSync(folder).sort()) {
      if (!name.endsWith(".row.json")) continue;
      const bytes = readFileSync(join(folder, name));
      const row = JSON.parse(bytes.toString("utf8")) as V4RowRecord;
      if (`${String(row.id)}.row.json` !== name) throw new Error(`${join(folder, name)} holds another row's id`);
      let field: AxiRowInput["field"] = null;
      const fieldPath = join(folder, `${row.id}.field.f64`);
      if (row.field?.file === `${row.id}.field.f64` && existsSync(fieldPath)) {
        const fieldBytes = readFileSync(fieldPath);
        field = { sha256: createHash("sha256").update(fieldBytes).digest("hex"), bytes: fieldBytes.length, arrays: decodeLayout(fieldBytes, row.field) };
      }
      let events: V4RowInput["events"] = null;
      const eventsPath = join(folder, `${row.id}.events.json`);
      if (row.events?.file === `${row.id}.events.json` && existsSync(eventsPath)) {
        const eventsBytes = readFileSync(eventsPath);
        events = {
          sha256: createHash("sha256").update(eventsBytes).digest("hex"),
          bytes: eventsBytes.length,
          record: JSON.parse(eventsBytes.toString("utf8")) as V4EventsFile,
        };
      }
      inputs.push({
        source: relative(REPOSITORY_ROOT, join(folder, name)).split("\\").join("/"),
        rowSha256: createHash("sha256").update(bytes).digest("hex"),
        row,
        field,
        events,
      });
    }
  }
  return inputs;
}

/** Every V5 row record in the trees below the directories, with its field and events files as read. */
export function readV5RowInputs(directories: readonly string[]): V5RowInput[] {
  const inputs: V5RowInput[] = [];
  for (const directory of directories) {
    if (!existsSync(directory)) throw new Error(`refusing to assemble: the row directory ${directory} does not exist`);
    for (const folder of directoriesBelow(directory)) {
      for (const name of readdirSync(folder).sort()) {
        if (!name.endsWith(".row.json")) continue;
        const bytes = readFileSync(join(folder, name));
        const row = JSON.parse(bytes.toString("utf8")) as V5OracleRowRecord | V5AxiRowRecord;
        if (`${String(row.id)}.row.json` !== name) throw new Error(`${join(folder, name)} holds another row's id`);
        let field: V5RowInput["field"] = null;
        const fieldPath = join(folder, `${row.id}.field.f64`);
        if (row.kind === "solver-axi" && row.field?.file === `${row.id}.field.f64` && existsSync(fieldPath)) {
          const fieldBytes = readFileSync(fieldPath);
          field = { sha256: createHash("sha256").update(fieldBytes).digest("hex"), bytes: fieldBytes.length, arrays: decodeLayout(fieldBytes, row.field) };
        }
        let events: V5RowInput["events"] = null;
        const eventsPath = join(folder, `${row.id}.events.json`);
        if (row.events?.file === `${row.id}.events.json` && existsSync(eventsPath)) {
          const eventsBytes = readFileSync(eventsPath);
          events = {
            sha256: createHash("sha256").update(eventsBytes).digest("hex"),
            bytes: eventsBytes.length,
            record: JSON.parse(eventsBytes.toString("utf8")) as V5OracleEventsFile | V5AxiEventsFile,
          };
        }
        inputs.push({ source: relative(REPOSITORY_ROOT, join(folder, name)).split("\\").join("/"), rowSha256: createHash("sha256").update(bytes).digest("hex"), row, field, events });
      }
    }
  }
  return inputs;
}

/**
 * V5's check 11 over V4's nine rows (item 7): the committed field and events digests of
 * evidence/phase10-axisymmetric-v4/rows/ and the regression directory's rows with both files hashed as read.
 */
export function readV4FileRegressionInputs(regressionDirectory: string): { readonly fields: RegressionInput; readonly events: RegressionInput } {
  if (!existsSync(regressionDirectory)) throw new Error(`refusing to assemble: the regression directory ${regressionDirectory} does not exist (check 11)`);
  const digestOf = (value: unknown): RegressionDigest | null => {
    const entry = value as { sha256?: unknown; bytes?: unknown } | null | undefined;
    return typeof entry?.sha256 === "string" && typeof entry.bytes === "number" ? { sha256: entry.sha256, bytes: entry.bytes } : null;
  };
  const committedFields = new Map<string, RegressionDigest>();
  const committedEvents = new Map<string, RegressionDigest>();
  for (const id of V5_V4_REGRESSION_IDS) {
    const path = join(COMMITTED_V4_ROWS, `${id}.row.json`);
    if (!existsSync(path)) continue;
    const record = JSON.parse(readFileSync(path, "utf8")) as { id?: unknown; field?: unknown; events?: unknown };
    const field = digestOf(record.field);
    const events = digestOf(record.events);
    if (record.id !== id || field === null || events === null) throw new Error(`committed V4 row record ${id} has no id, field or events digest`);
    committedFields.set(id, field);
    committedEvents.set(id, events);
  }
  const fields = new Map<string, RegressionRerun>();
  const events = new Map<string, RegressionRerun>();
  for (const name of readdirSync(regressionDirectory).sort()) {
    if (!name.endsWith(".row.json")) continue;
    const id = name.slice(0, -".row.json".length);
    const record = JSON.parse(readFileSync(join(regressionDirectory, name), "utf8")) as { id?: unknown; field?: { file?: unknown }; events?: { file?: unknown } };
    if (record.id !== id) throw new Error(`${name} in the regression directory holds another row's id`);
    const hashed = (file: unknown, expected: string): RegressionDigest | null => {
      const path = join(regressionDirectory, expected);
      if (file !== expected || !existsSync(path)) return null;
      const bytes = readFileSync(path);
      return { sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length };
    };
    fields.set(id, { recorded: digestOf(record.field), file: hashed(record.field?.file, `${id}.field.f64`) });
    events.set(id, { recorded: digestOf(record.events), file: hashed(record.events?.file, `${id}.events.json`) });
  }
  return { fields: { committed: committedFields, rerun: fields }, events: { committed: committedEvents, rerun: events } };
}

function runV5Table(args: readonly string[]): void {
  if (option(args, "--references") !== undefined) throw new Error("table --set v5 takes no --references: V5 has no walks");
  const oracleDirectory = resolve(requiredOption(args, "--oracle"));
  const rowsDirectory = resolve(requiredOption(args, "--in"));
  const regressionDirectory = resolve(requiredOption(args, "--regression"));
  const regressionV1bDirectory = resolve(requiredOption(args, "--regression-v1b"));
  const regressionV4Directory = resolve(requiredOption(args, "--regression-v4"));
  const outputPath = resolve(requiredOption(args, "--out"));
  if (existsSync(outputPath)) throw new Error(`refusing to overwrite ${outputPath}`);
  const regressionNodes: string[] = [];
  for (const directory of [regressionDirectory, regressionV1bDirectory, regressionV4Directory]) {
    if (!existsSync(directory)) continue;
    for (const name of readdirSync(directory)) {
      if (!name.endsWith(".row.json")) continue;
      regressionNodes.push(String((JSON.parse(readFileSync(join(directory, name), "utf8")) as { run?: { node?: unknown } }).run?.node));
    }
  }
  const v4 = readV4FileRegressionInputs(regressionV4Directory);
  const nvmrc = join(REPOSITORY_ROOT, ".nvmrc");
  const scratch = new Map<string, unknown>();
  for (const file of v5ScratchFiles()) scratch.set(file, JSON.parse(readFileSync(join(REPOSITORY_ROOT, file), "utf8")));
  const table = assembleV5Table(
    readV5RowInputs([oracleDirectory, rowsDirectory]),
    {
      v1v3: readRegressionInput(regressionDirectory),
      v1b: readRegressionInput(regressionV1bDirectory, COMMITTED_V1B_ROWS),
      v4Fields: v4.fields,
      v4Events: v4.events,
      v4Ids: V5_V4_REGRESSION_IDS,
    },
    scratch,
    { ...treeState(), node: process.version, pinnedNode: existsSync(nvmrc) ? readFileSync(nvmrc, "utf8") : undefined, regressionNodes },
  );
  writeNew(outputPath, `${formatJson(table)}\n`);
  const verdict = table.verdict;
  process.stdout.write(
    `V5 table: ${table.oracleRows.length + table.axiRows.length} rows; V5 ${verdict.met ? "met" : "unmet"} (${verdict.detail}); ` +
      `probe agreement ${table.agreement.allWithin ? "all within 1e-6" : `NOT all within (diagnose: ${table.agreement.diagnose.join(", ")})`}; ` +
      `check 11 ${table.regression.v1v3.equal} + ${table.regression.v1b.equal} + ${table.regression.v4Fields.equal}/${table.regression.v4Events.equal} equal\n` +
      table.forecasts.map((mark) => `  ${mark.id}: ${mark.outcome} (${mark.detail})\n`).join(""),
  );
}

function runV4Table(args: readonly string[]): void {
  if (option(args, "--references") !== undefined) throw new Error("table --set v4 takes no --references: V4 has no walks");
  const rowsDirectory = resolve(requiredOption(args, "--in"));
  const regressionDirectory = resolve(requiredOption(args, "--regression"));
  const regressionV1bDirectory = resolve(requiredOption(args, "--regression-v1b"));
  const outputPath = resolve(requiredOption(args, "--out"));
  if (existsSync(outputPath)) throw new Error(`refusing to overwrite ${outputPath}`);
  const scratch = new Map<string, unknown>();
  for (const file of v4ScratchFiles()) scratch.set(file, JSON.parse(readFileSync(join(REPOSITORY_ROOT, file), "utf8")));
  // Check 11 runs on the pinned Node (.nvmrc): the regression reruns' Node versions, for the table to report.
  const regressionNodes: string[] = [];
  for (const directory of [regressionDirectory, regressionV1bDirectory]) {
    if (!existsSync(directory)) continue;
    for (const name of readdirSync(directory)) {
      if (!name.endsWith(".row.json")) continue;
      const node = (JSON.parse(readFileSync(join(directory, name), "utf8")) as { run?: { node?: unknown } }).run?.node;
      regressionNodes.push(String(node));
    }
  }
  const nvmrc = join(REPOSITORY_ROOT, ".nvmrc");
  const table = assembleV4Table(
    readV4RowInputs(rowsDirectory),
    { v1v3: readRegressionInput(regressionDirectory), v1b: readRegressionInput(regressionV1bDirectory, COMMITTED_V1B_ROWS) },
    scratch,
    { ...treeState(), node: process.version, pinnedNode: existsSync(nvmrc) ? readFileSync(nvmrc, "utf8") : undefined, regressionNodes },
    V4_ROSTER,
  );
  writeNew(outputPath, `${formatJson(table)}\n`);
  const verdict = table.verdict;
  process.stdout.write(
    `V4 table: ${table.rows.length} rows; G4's V4 reading "${verdict.g4Reading}" (${verdict.detail}); control ${verdict.control.passes ? "passes" : "FAILS"}; ` +
      `probe agreement ${table.agreement.allEqual ? "all equal" : `NOT all equal (diagnose: ${table.agreement.diagnose.join(", ") || "none above 1e-6"})`}; ` +
      `check 11 ${table.regression.v1v3.equal} of ${table.regression.v1v3.registeredRows} V1-V3 and ${table.regression.v1b.equal} of ${table.regression.v1b.registeredRows} V1b equal\n` +
      `  F9: ${table.f9.outcome} (${table.f9.detail})\n` +
      table.forecasts.map((mark) => `  ${mark.id}: ${mark.outcome} (${mark.detail})\n`).join(""),
  );
}

/**
 * January's rows (January item 5) with the registered settings only, in the order --only names them
 * (janSelection: the candidates, a triggered conditional row by its own prefix; the floor arm and the
 * controls refused by name). Each row writes V4's field file, its events file (with slope's facing
 * cells) and, last, its row record with V4's run block (January item 1).
 */
function runJanRows(args: readonly string[]): void {
  const directory = resolve(requiredOption(args, "--out"));
  const selected = janSelection(option(args, "--only"));
  mkdirSync(directory, { recursive: true });
  const release = acquireLock(join(directory, "rows.lock"));
  const command = `node verification/axisymmetric/main.ts rows ${args.join(" ")}`;
  try {
    for (const registered of selected) {
      const rowPath = join(directory, `${registered.id}.row.json`);
      if (existsSync(rowPath)) {
        process.stdout.write(`${registered.id}: finished, not overwritten\n`);
        continue;
      }
      const startedAt = new Date().toISOString();
      const treeAtStart = treeState();
      const began = performance.now();
      const solved = solveJanCase(registered);
      const arrays = janFieldArrays(solved);
      const field = writeField(directory, registered.id, arrays);
      const eventsFile = janEventsFile(solved);
      const events = writeEvents(directory, registered.id, linesJson(eventsFile as unknown as Record<string, unknown>, "events"));
      const treeAtEnd = treeState();
      const wallSeconds = (performance.now() - began) / 1000;
      const run: JanRunRecord = {
        ...runRecord(command, startedAt, wallSeconds),
        peakResidentKiB: process.resourceUsage().maxRSS,
        commit: treeAtStart.commit,
        clean: treeAtStart.clean && treeAtEnd.clean && treeAtStart.commit === treeAtEnd.commit,
        treeAtStart,
        treeAtEnd,
        growthSeconds: solved.growthSeconds,
      };
      const row = assembleJanRow(solved, eventsFile, field, events, run);
      writeNew(rowPath, `${formatJson(row)}\n`);
      const growth = row.growth;
      const at = (name: string): string => {
        const state = row.states.find((entry) => entry.name === name);
        return state === undefined
          ? `${name} none`
          : `${name} ${String(state.timeS)} s: L ${(1e6 * state.shape.halfLengthM).toFixed(5)} R0 ${(1e6 * state.shape.equatorRadiusM).toFixed(5)} ` +
              `D ${(1e6 * state.shape.hollowDepthM).toFixed(5)} H0 ${(1e6 * state.shape.axisHeightM).toFixed(5)} um, V ${(1e18 * state.shape.volumeM3).toFixed(4)} um3`;
      };
      const readings = row.readings;
      process.stdout.write(
        `${registered.id}: ${growth.status}${growth.failure === null ? "" : ` (${growth.failure})`}; ${growth.events} solves, ${growth.completions} completions, ` +
          `${growth.newtonSteps === null ? "no Newton" : `${growth.newtonSteps.total} Newton steps (largest ${growth.newtonSteps.largestPerSolve})`}, ${growth.innerIterations} inner iterations, ` +
          `${growth.restarts} restarts; largest measure ${growth.largest.outerMeasure.toExponential(3)}, balance ${growth.largest.balance.toExponential(3)}; ` +
          `${at("readout")}; ${at("final")}; ` +
          `${readings === null ? "no readings" : `rim top 4-8 s ${String(readings.rimTop.widthMean)} cells, facet-law share ${String(readings.facetLawShare)}`}; ` +
          `${wallSeconds.toFixed(2)} s (growth ${solved.growthSeconds.toFixed(2)} s), peak ${(run.peakResidentKiB / 1024).toFixed(0)} MiB; tree ${run.clean ? "clean" : "NOT CLEAN"} at ${run.commit.slice(0, 12)}\n`,
      );
    }
  } finally {
    release();
  }
}

/** Every January row record in the tree below `directory`, with its field and events files as read. */
export function readJanRowInputs(directory: string): JanRowInput[] {
  if (!existsSync(directory)) throw new Error(`refusing to assemble: the row directory ${directory} does not exist`);
  const inputs: JanRowInput[] = [];
  for (const folder of directoriesBelow(directory)) {
    for (const name of readdirSync(folder).sort()) {
      if (!name.endsWith(".row.json")) continue;
      const bytes = readFileSync(join(folder, name));
      const row = JSON.parse(bytes.toString("utf8")) as JanRowRecord;
      if (`${String(row.id)}.row.json` !== name) throw new Error(`${join(folder, name)} holds another row's id`);
      let field: JanRowInput["field"] = null;
      const fieldPath = join(folder, `${row.id}.field.f64`);
      if (row.field?.file === `${row.id}.field.f64` && existsSync(fieldPath)) {
        const fieldBytes = readFileSync(fieldPath);
        field = { sha256: createHash("sha256").update(fieldBytes).digest("hex"), bytes: fieldBytes.length, arrays: decodeLayout(fieldBytes, row.field) };
      }
      let events: JanRowInput["events"] = null;
      const eventsPath = join(folder, `${row.id}.events.json`);
      if (row.events?.file === `${row.id}.events.json` && existsSync(eventsPath)) {
        const eventsBytes = readFileSync(eventsPath);
        events = { sha256: createHash("sha256").update(eventsBytes).digest("hex"), bytes: eventsBytes.length, record: JSON.parse(eventsBytes.toString("utf8")) as JanEventsFile };
      }
      inputs.push({ source: relative(REPOSITORY_ROOT, join(folder, name)).split("\\").join("/"), rowSha256: createHash("sha256").update(bytes).digest("hex"), row, field, events });
    }
  }
  return inputs;
}

/** The committed field and events digests of V4's twelve control rows (January check 11), from evidence/phase10-axisymmetric-v4/rows/. */
function committedV4ControlDigests(ids: readonly string[]): Map<string, { readonly field: RegressionDigest; readonly events: RegressionDigest }> {
  const digestOf = (value: unknown): RegressionDigest | null => {
    const entry = value as { sha256?: unknown; bytes?: unknown } | null | undefined;
    return typeof entry?.sha256 === "string" && typeof entry.bytes === "number" ? { sha256: entry.sha256, bytes: entry.bytes } : null;
  };
  const committed = new Map<string, { readonly field: RegressionDigest; readonly events: RegressionDigest }>();
  for (const id of ids) {
    const path = join(COMMITTED_V4_ROWS, `${id}.row.json`);
    if (!existsSync(path)) continue;
    const record = JSON.parse(readFileSync(path, "utf8")) as { id?: unknown; field?: unknown; events?: unknown };
    const field = digestOf(record.field);
    const events = digestOf(record.events);
    if (record.id !== id || field === null || events === null) throw new Error(`committed V4 row record ${id} has no id, field or events digest`);
    committed.set(id, { field, events });
  }
  return committed;
}

function runJanTable(args: readonly string[]): void {
  if (option(args, "--references") !== undefined) throw new Error("table --set jan takes no --references: January has no walks");
  const rowsDirectory = resolve(requiredOption(args, "--in"));
  const regressionDirectory = resolve(requiredOption(args, "--regression"));
  const regressionV1bDirectory = resolve(requiredOption(args, "--regression-v1b"));
  const regressionV4Directory = resolve(requiredOption(args, "--regression-v4"));
  const outputPath = resolve(requiredOption(args, "--out"));
  if (existsSync(outputPath)) throw new Error(`refusing to overwrite ${outputPath}`);
  const controls = readV4RowInputs(regressionV4Directory);
  // Check 11 runs on the pinned Node (.nvmrc): the reruns' Node versions, for the table to report.
  const regressionNodes: string[] = controls.map((input) => String(input.row.run?.node));
  for (const directory of [regressionDirectory, regressionV1bDirectory]) {
    if (!existsSync(directory)) continue;
    for (const name of readdirSync(directory)) {
      if (!name.endsWith(".row.json")) continue;
      regressionNodes.push(String((JSON.parse(readFileSync(join(directory, name), "utf8")) as { run?: { node?: unknown } }).run?.node));
    }
  }
  const scratch = new Map<string, unknown>();
  for (const file of janScratchFiles()) scratch.set(file, JSON.parse(readFileSync(join(REPOSITORY_ROOT, file), "utf8")));
  const v4Scratch = new Map<string, unknown>();
  for (const file of v4ScratchFiles()) v4Scratch.set(file, JSON.parse(readFileSync(join(REPOSITORY_ROOT, file), "utf8")));
  const nvmrc = join(REPOSITORY_ROOT, ".nvmrc");
  const table = assembleJanTable(
    readJanRowInputs(rowsDirectory),
    controls,
    {
      v1v3: readRegressionInput(regressionDirectory),
      v1b: readRegressionInput(regressionV1bDirectory, COMMITTED_V1B_ROWS),
      v4Committed: committedV4ControlDigests(JAN_ROSTER.controls.map((row) => row.id)),
    },
    scratch,
    v4Scratch,
    { ...treeState(), node: process.version, pinnedNode: existsSync(nvmrc) ? readFileSync(nvmrc, "utf8") : undefined, regressionNodes },
    JAN_ROSTER,
  );
  writeNew(outputPath, `${formatJson(table)}\n`);
  const show = (reading: (typeof table.g5.candidates)[number]): string =>
    `  ${reading.ladder}: ${reading.reading}${reading.labels.length === 0 ? "" : ` (${reading.labels.join("; ")})`}${reading.reading === "not read" || reading.reading === "dropped by name" || reading.reading === "owed" ? ` [${reading.notReadBecause.join("; ")}]` : ""}\n`;
  process.stdout.write(
    `January table: ${table.rows.length} candidate and conditional rows, ${table.controls.length} controls; isolation reading ${table.isolation.reading}; ` +
      `probe agreement ${table.agreement.allEqual ? "all equal" : `NOT all equal (diagnose: ${table.agreement.diagnose.join(", ") || "none above 1e-6"})`}; ` +
      `check 11 ${table.regression.v1v3.equal} + ${table.regression.v1b.equal} + ${table.regression.v4Fields.equal}/${table.regression.v4Events.equal} equal; ` +
      `triggers: floor ${table.triggers.floor.fired ? "FIRED" : "not fired"}, second window ${table.triggers.secondWindow.fired ? "FIRED" : "not fired"}\n` +
      [...table.g5.candidates, ...table.g5.conditional, ...table.g5.controls].map(show).join("") +
      table.forecasts.map((mark) => `  ${mark.id}: ${mark.outcome} (${mark.detail})\n`).join(""),
  );
}

/**
 * The follow-up's rows (its item 5) with the registered settings only, in the order --only names them
 * (cornerSelection: fcb rows only; January's and V4's ids are refused by name, since they rerun under
 * rows --set jan and rows --set v4). Each row writes January's field file, its events file and, last,
 * its row record with V4's run block (follow-up item 1).
 */
function runCornerRows(args: readonly string[]): void {
  const directory = resolve(requiredOption(args, "--out"));
  const selected = cornerSelection(option(args, "--only"));
  mkdirSync(directory, { recursive: true });
  const release = acquireLock(join(directory, "rows.lock"));
  const command = `node verification/axisymmetric/main.ts rows ${args.join(" ")}`;
  try {
    for (const registered of selected) {
      const rowPath = join(directory, `${registered.id}.row.json`);
      if (existsSync(rowPath)) {
        process.stdout.write(`${registered.id}: finished, not overwritten\n`);
        continue;
      }
      const startedAt = new Date().toISOString();
      const treeAtStart = treeState();
      const began = performance.now();
      const solved = solveCornerCase(registered);
      const arrays = cornerFieldArrays(solved);
      const field = writeField(directory, registered.id, arrays);
      const eventsFile = cornerEventsFile(solved);
      const events = writeEvents(directory, registered.id, linesJson(eventsFile as unknown as Record<string, unknown>, "events"));
      const treeAtEnd = treeState();
      const wallSeconds = (performance.now() - began) / 1000;
      const run: JanRunRecord = {
        ...runRecord(command, startedAt, wallSeconds),
        peakResidentKiB: process.resourceUsage().maxRSS,
        commit: treeAtStart.commit,
        clean: treeAtStart.clean && treeAtEnd.clean && treeAtStart.commit === treeAtEnd.commit,
        treeAtStart,
        treeAtEnd,
        growthSeconds: solved.growthSeconds,
      };
      const row = assembleCornerRow(solved, eventsFile, field, events, run);
      writeNew(rowPath, `${formatJson(row)}\n`);
      const growth = row.growth;
      const at = (name: string): string => {
        const state = row.states.find((entry) => entry.name === name);
        return state === undefined
          ? `${name} none`
          : `${name} ${String(state.timeS)} s: L ${(1e6 * state.shape.halfLengthM).toFixed(5)} R0 ${(1e6 * state.shape.equatorRadiusM).toFixed(5)} ` +
              `D ${(1e6 * state.shape.hollowDepthM).toFixed(5)} H0 ${(1e6 * state.shape.axisHeightM).toFixed(5)} um, V ${(1e18 * state.shape.volumeM3).toFixed(4)} um3`;
      };
      const readings = row.readings;
      process.stdout.write(
        `${registered.id}: ${growth.status}${growth.failure === null ? "" : ` (${growth.failure})`}; ${growth.events} solves, ${growth.completions} completions, ` +
          `${growth.newtonSteps === null ? "no Newton" : `${growth.newtonSteps.total} Newton steps (largest ${growth.newtonSteps.largestPerSolve})`}, ${growth.innerIterations} inner iterations, ` +
          `${growth.restarts} restarts; largest measure ${growth.largest.outerMeasure.toExponential(3)}, balance ${growth.largest.balance.toExponential(3)}; ` +
          `${at("readout")}; ${at("final")}; ` +
          `${
            readings === null
              ? "no readings"
              : `corner cells 4-8 s ${String(readings.corner.mean.mean)} (kink ${String(readings.kink.mean.mean)}, concave ${String(readings.concave.mean.mean)}), ` +
                `solves 4-8 s with one ${readings.precondition.solvesWithCornerCell} of ${readings.precondition.solvesInWindow}, solves with a concave cell ${readings.solvesWithConcaveCell}; ` +
                `rim top 4-8 s ${String(readings.rimTop.widthMean)} cells`
          }; ` +
          `field ${field.sha256.slice(0, 8)} (${field.bytes} bytes); ` +
          `${wallSeconds.toFixed(2)} s (growth ${solved.growthSeconds.toFixed(2)} s), peak ${(run.peakResidentKiB / 1024).toFixed(0)} MiB; tree ${run.clean ? "clean" : "NOT CLEAN"} at ${run.commit.slice(0, 12)}\n`,
      );
    }
  } finally {
    release();
  }
}

/** Every corner-basal row record in the tree below `directory`, with its field and events files as read. */
export function readCornerRowInputs(directory: string): CornerRowInput[] {
  if (!existsSync(directory)) throw new Error(`refusing to assemble: the row directory ${directory} does not exist`);
  const inputs: CornerRowInput[] = [];
  for (const folder of directoriesBelow(directory)) {
    for (const name of readdirSync(folder).sort()) {
      if (!name.endsWith(".row.json")) continue;
      const bytes = readFileSync(join(folder, name));
      const row = JSON.parse(bytes.toString("utf8")) as CornerRowRecord;
      if (`${String(row.id)}.row.json` !== name) throw new Error(`${join(folder, name)} holds another row's id`);
      let field: CornerRowInput["field"] = null;
      const fieldPath = join(folder, `${row.id}.field.f64`);
      if (row.field?.file === `${row.id}.field.f64` && existsSync(fieldPath)) {
        const fieldBytes = readFileSync(fieldPath);
        field = { sha256: createHash("sha256").update(fieldBytes).digest("hex"), bytes: fieldBytes.length, arrays: decodeLayout(fieldBytes, row.field) };
      }
      let events: CornerRowInput["events"] = null;
      const eventsPath = join(folder, `${row.id}.events.json`);
      if (row.events?.file === `${row.id}.events.json` && existsSync(eventsPath)) {
        const eventsBytes = readFileSync(eventsPath);
        events = { sha256: createHash("sha256").update(eventsBytes).digest("hex"), bytes: eventsBytes.length, record: JSON.parse(eventsBytes.toString("utf8")) as CornerEventsFile };
      }
      inputs.push({ source: relative(REPOSITORY_ROOT, join(folder, name)).split("\\").join("/"), rowSha256: createHash("sha256").update(bytes).digest("hex"), row, field, events });
    }
  }
  return inputs;
}

/**
 * The committed field and events digests of the twenty records January's table consumed (follow-up
 * check 11): January's eight candidate rows and V4's twelve control rows, from
 * evidence/phase10-axisymmetric-jan/table.json's `consumed` (sha256), each checked against its
 * committed row record in evidence/phase10-axisymmetric-jan/rows/ (sha256 and bytes).
 */
function committedJanTableDigests(ids: readonly string[]): Map<string, { readonly field: RegressionDigest; readonly events: RegressionDigest }> {
  const table = JSON.parse(readFileSync(COMMITTED_JAN_TABLE, "utf8")) as { consumed?: ReadonlyArray<{ id?: unknown; rowSha256?: unknown; fieldSha256?: unknown; eventsSha256?: unknown }> };
  if (!Array.isArray(table.consumed)) throw new Error(`${COMMITTED_JAN_TABLE} records no consumed list`);
  const committed = new Map<string, { readonly field: RegressionDigest; readonly events: RegressionDigest }>();
  for (const id of ids) {
    const entries = table.consumed.filter((entry) => entry.id === id);
    if (entries.length !== 1) continue;
    const entry = entries[0] as { rowSha256?: unknown; fieldSha256?: unknown; eventsSha256?: unknown };
    const path = join(COMMITTED_JAN_ROWS, `${id}.row.json`);
    if (!existsSync(path)) throw new Error(`January's table consumed ${id}, but its committed row record ${path} is missing`);
    const bytes = readFileSync(path);
    const record = JSON.parse(bytes.toString("utf8")) as { id?: unknown; field?: { sha256?: unknown; bytes?: unknown }; events?: { sha256?: unknown; bytes?: unknown } };
    const rowSha256 = createHash("sha256").update(bytes).digest("hex");
    if (
      record.id !== id ||
      rowSha256 !== entry.rowSha256 ||
      typeof entry.fieldSha256 !== "string" ||
      typeof entry.eventsSha256 !== "string" ||
      record.field?.sha256 !== entry.fieldSha256 ||
      record.events?.sha256 !== entry.eventsSha256 ||
      typeof record.field?.bytes !== "number" ||
      typeof record.events?.bytes !== "number"
    ) {
      throw new Error(`committed January record ${id} does not match the digests January's table consumed`);
    }
    committed.set(id, { field: { sha256: entry.fieldSha256, bytes: record.field.bytes }, events: { sha256: entry.eventsSha256, bytes: record.events.bytes } });
  }
  return committed;
}

function runCornerTable(args: readonly string[]): void {
  if (option(args, "--references") !== undefined) throw new Error("table --set corner takes no --references: the follow-up has no walks");
  const rowsDirectory = resolve(requiredOption(args, "--in"));
  const regressionDirectory = resolve(requiredOption(args, "--regression"));
  const regressionV1bDirectory = resolve(requiredOption(args, "--regression-v1b"));
  const regressionV4Directory = resolve(requiredOption(args, "--regression-v4"));
  const regressionJanDirectory = resolve(requiredOption(args, "--regression-jan"));
  const outputPath = resolve(requiredOption(args, "--out"));
  if (existsSync(outputPath)) throw new Error(`refusing to overwrite ${outputPath}`);
  const reruns = readJanRowInputs(regressionJanDirectory);
  const controls = readV4RowInputs(regressionV4Directory);
  // Check 11 runs on the pinned Node (.nvmrc): the reruns' Node versions, for the table to report.
  const regressionNodes: string[] = [...reruns, ...controls].map((input) => String(input.row.run?.node));
  for (const directory of [regressionDirectory, regressionV1bDirectory]) {
    if (!existsSync(directory)) continue;
    for (const name of readdirSync(directory)) {
      if (!name.endsWith(".row.json")) continue;
      regressionNodes.push(String((JSON.parse(readFileSync(join(directory, name), "utf8")) as { run?: { node?: unknown } }).run?.node));
    }
  }
  const scratch = new Map<string, unknown>();
  for (const file of cornerScratchFiles()) scratch.set(file, JSON.parse(readFileSync(join(REPOSITORY_ROOT, file), "utf8")));
  const janScratch = new Map<string, unknown>();
  for (const file of janScratchFiles()) janScratch.set(file, JSON.parse(readFileSync(join(REPOSITORY_ROOT, file), "utf8")));
  const v4Scratch = new Map<string, unknown>();
  for (const file of v4ScratchFiles()) v4Scratch.set(file, JSON.parse(readFileSync(join(REPOSITORY_ROOT, file), "utf8")));
  const nvmrc = join(REPOSITORY_ROOT, ".nvmrc");
  const table = assembleCornerTable(
    readCornerRowInputs(rowsDirectory),
    reruns,
    controls,
    {
      v1v3: readRegressionInput(regressionDirectory),
      v1b: readRegressionInput(regressionV1bDirectory, COMMITTED_V1B_ROWS),
      committed: committedJanTableDigests([...CORNER_ROSTER.reruns, ...CORNER_ROSTER.controls].map((row) => row.id)),
    },
    scratch,
    janScratch,
    v4Scratch,
    { ...treeState(), node: process.version, pinnedNode: existsSync(nvmrc) ? readFileSync(nvmrc, "utf8") : undefined, regressionNodes },
    CORNER_ROSTER,
  );
  writeNew(outputPath, `${formatJson(table)}\n`);
  const show = (reading: { readonly ladder: string; readonly reading: string; readonly labels: readonly string[]; readonly notReadBecause: readonly string[] }): string =>
    `  ${reading.ladder}: ${reading.reading}${reading.labels.length === 0 ? "" : ` (${reading.labels.join("; ")})`}${reading.reading === "not read" ? ` [${reading.notReadBecause.join("; ")}]` : ""}\n`;
  process.stdout.write(
    `Corner-cell table: ${table.rows.length} candidate rows, ${table.reruns.length} January reruns, ${table.controls.length} V4 reruns; ` +
      `probe agreement ${table.agreement.allEqual ? "all equal" : `NOT all equal (diagnose: ${table.agreement.diagnose.join(", ") || "none above 1e-6"})`}; ` +
      `check 11 ${table.regression.v1v3.equal} + ${table.regression.v1b.equal} + ${table.regression.janFields.equal}/${table.regression.janEvents.equal} + ` +
      `${table.regression.v4Fields.equal}/${table.regression.v4Events.equal} equal\n` +
      show(table.g6.candidate) +
      `  isolation: ${table.isolation.statement}\n` +
      `  kink and concave cells: ${table.readings.kinkOnlyStatement}\n` +
      [...table.g6.reruns, ...table.g6.controls].map(show).join("") +
      table.forecasts.map((mark) => `  ${mark.id}: ${mark.outcome} (${mark.detail})\n`).join(""),
  );
}

/** The V1b rows (V1b item 4) with the registered settings only, as runRows writes the V1-V3 rows. */
function runV1bRows(args: readonly string[]): void {
  const directory = resolve(requiredOption(args, "--out"));
  const prefix = option(args, "--only") ?? "";
  mkdirSync(directory, { recursive: true });
  const release = acquireLock(join(directory, "rows.lock"));
  const command = `node verification/axisymmetric/main.ts rows ${args.join(" ")}`;
  try {
    const selected = V1B_CASES.filter((row) => row.id.startsWith(prefix));
    if (selected.length === 0) throw new Error(`no registered V1b row starts with "${prefix}"`);
    for (const registered of selected) {
      const rowPath = join(directory, `${registered.id}.row.json`);
      if (existsSync(rowPath)) {
        process.stdout.write(`${registered.id}: finished, not overwritten\n`);
        continue;
      }
      const startedAt = new Date().toISOString();
      const began = performance.now();
      if (registered.kind === "growth") {
        const solved = solveV1bGrowthCase(registered);
        const arrays = v1bGrowthFieldArrays(solved);
        const wallSeconds = (performance.now() - began) / 1000;
        const field = writeField(directory, registered.id, arrays);
        const row = assembleV1bGrowthRow(solved, field, runRecord(command, startedAt, wallSeconds));
        writeNew(rowPath, `${formatJson(row)}\n`);
        const events = row.growth.events;
        const sum = (pick: (event: (typeof events)[number]) => number): number => events.reduce((total, event) => total + pick(event), 0);
        const most = (pick: (event: (typeof events)[number]) => number): number => events.reduce((largest, event) => Math.max(largest, pick(event)), 0);
        const last = events[events.length - 1];
        process.stdout.write(
          `${registered.id}: ${row.growth.status === "reached" ? `reached 1.5 R0 at ${String(row.growth.timeToTargetS)} s` : `NOT CONVERGED (${String(row.growth.failure)}) at event ${String(last?.index)}`}; ` +
            `${events.length} events, ${sum((event) => event.solve.newtonSteps)} Newton steps (largest per event ${most((event) => event.solve.newtonSteps)}), ` +
            `${sum((event) => event.solve.iterations)} inner iterations, ${sum((event) => event.solve.restarts)} restarts; ` +
            `largest outer measure ${most((event) => (event.solve.converged ? event.solve.relativeScaledResidual : 0)).toExponential(2)}, ` +
            `balance ${most((event) => (event.solve.converged ? event.solve.balance : 0)).toExponential(2)}, uptake error bound ${most((event) => (event.solve.converged ? event.solve.uptakeErrorBound : 0)).toExponential(2)}; ` +
            `ledger ${row.growth.ledger.imbalanceOverStart.toExponential(2)}; ${wallSeconds.toFixed(2)} s\n`,
        );
        continue;
      }
      const solved = solveV1bSteadyCase(registered);
      const arrays = v1bFieldArrays(solved);
      const wallSeconds = (performance.now() - began) / 1000;
      const field = writeField(directory, registered.id, arrays);
      const row = assembleV1bSteadyRow(solved, field, runRecord(command, startedAt, wallSeconds));
      writeNew(rowPath, `${formatJson(row)}\n`);
      const solves = row.solves
        .map(
          (solve) =>
            `${solve.start} ${solve.converged ? "converged" : `NOT CONVERGED (${String(solve.failure)})`}` +
            `${solve.newtonSteps === null ? "" : ` in ${solve.newtonSteps} Newton steps,`} ${solve.iterations} iterations, ` +
            `measure ${solve.relativeScaledResidual.toExponential(2)}, balance ${solve.balance.toExponential(2)}, uptake error bound ${solve.uptakeErrorBound.toExponential(2)}`,
        )
        .join("; ");
      const second = row.constantArmStart === null ? "" : ` (second start: constant arm alphaHK ${String(row.constantArmStart.arm.alphaHK)}, ${row.constantArmStart.solve.iterations} iterations)`;
      process.stdout.write(`${registered.id}: ${solves}${second}; ${wallSeconds.toFixed(2)} s\n`);
    }
  } finally {
    release();
  }
}

/** A row directory's <id>.row.json files with their field files (digest and decoded arrays), by id. */
function readRowInputs<Row extends { readonly id: string; readonly field: AxiFieldRecord }>(directory: string): Map<string, { readonly row: Row; readonly field: AxiRowInput["field"] }> {
  const rows = new Map<string, { readonly row: Row; readonly field: AxiRowInput["field"] }>();
  for (const name of readdirSync(directory).sort()) {
    if (!name.endsWith(".row.json")) continue;
    const row = JSON.parse(readFileSync(join(directory, name), "utf8")) as Row;
    if (`${row.id}.row.json` !== name) throw new Error(`${name} holds another row's id`);
    const fieldPath = join(directory, `${row.id}.field.f64`);
    let field: AxiRowInput["field"] = null;
    if (row.field?.file === `${row.id}.field.f64` && existsSync(fieldPath)) {
      const bytes = readFileSync(fieldPath);
      field = {
        sha256: createHash("sha256").update(bytes).digest("hex"),
        bytes: bytes.length,
        arrays: decodeLayout(bytes, row.field),
      };
    }
    rows.set(row.id, { row, field });
  }
  return rows;
}

/** The V1b rows of a directory, as the V1b table reads them. */
export function readV1bRowInputs(directory: string): Map<string, V1bRowInput> {
  return readRowInputs<V1bRowRecord>(directory);
}

/**
 * Check 11's input: every committed V1-V3 row record's field digest, and every row of the
 * regression directory with its field file hashed as read. Absent files are recorded as absent; the
 * table refuses to assemble unless all 46 agree.
 */
export function readRegressionInput(regressionDirectory: string, committedDirectory: string = COMMITTED_V1V3_ROWS): RegressionInput {
  if (!existsSync(regressionDirectory)) throw new Error(`refusing to assemble: the regression directory ${regressionDirectory} does not exist (check 11)`);
  const digestOf = (record: unknown): RegressionDigest | null => {
    const field = (record as { field?: { sha256?: unknown; bytes?: unknown } } | null)?.field;
    return typeof field?.sha256 === "string" && typeof field.bytes === "number" ? { sha256: field.sha256, bytes: field.bytes } : null;
  };
  const committed = new Map<string, RegressionDigest>();
  for (const name of readdirSync(committedDirectory).sort()) {
    if (!name.endsWith(".row.json")) continue;
    const record = JSON.parse(readFileSync(join(committedDirectory, name), "utf8")) as { id?: unknown };
    const digest = digestOf(record);
    if (record.id !== name.slice(0, -".row.json".length) || digest === null) throw new Error(`committed row record ${name} has no id or field digest`);
    committed.set(record.id as string, digest);
  }
  const rerun = new Map<string, RegressionRerun>();
  for (const name of readdirSync(regressionDirectory).sort()) {
    if (!name.endsWith(".row.json")) continue;
    const record = JSON.parse(readFileSync(join(regressionDirectory, name), "utf8")) as { id?: unknown; field?: { file?: unknown } };
    const id = name.slice(0, -".row.json".length);
    if (record.id !== id) throw new Error(`${name} in the regression directory holds another row's id`);
    const fieldPath = join(regressionDirectory, `${id}.field.f64`);
    let file: RegressionDigest | null = null;
    if (record.field?.file === `${id}.field.f64` && existsSync(fieldPath)) {
      const bytes = readFileSync(fieldPath);
      file = { sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length };
    }
    rerun.set(id, { recorded: digestOf(record), file });
  }
  return { committed, rerun };
}

function runV1bTable(args: readonly string[]): void {
  if (option(args, "--references") !== undefined) throw new Error("table --set v1b takes no --references: V1b has no walks (V1b item 1)");
  const rowsDirectory = resolve(requiredOption(args, "--in"));
  const regressionDirectory = resolve(requiredOption(args, "--regression"));
  const outputPath = resolve(requiredOption(args, "--out"));
  if (existsSync(outputPath)) throw new Error(`refusing to overwrite ${outputPath}`);
  const table = assembleV1bTable(readV1bRowInputs(rowsDirectory), readRegressionInput(regressionDirectory), V1B_ROSTER);
  writeNew(outputPath, `${formatJson(table)}\n`);
  process.stdout.write(
    `V1b table: ${table.rows.length} rows; V1b ${table.verdict.met ? "met" : "unmet"} (${table.verdict.detail}); ` +
      `probe agreement ${table.agreement.allWithin ? "all within" : "NOT all within"}; check 11 ${table.regression.equal} of ${table.regression.registeredRows} equal\n` +
      table.verdict.markedRows.map((row) => `  ${row.id}: ${row.met ? "met" : "NOT met"} (${row.error === null ? "no error" : `${(100 * row.error).toFixed(4)}%`})\n`).join("") +
      table.forecasts.map((mark) => `  ${mark.id}: ${mark.outcome} (${mark.detail})\n`).join(""),
  );
}

function decodeLayout(bytes: Buffer, field: AxiFieldRecord): Map<string, Float64Array> {
  const arrays = new Map<string, Float64Array>();
  const expected = field.layout.reduce((sum, entry) => sum + entry.length, 0) * 8;
  if (expected !== bytes.length) return arrays;
  let offset = 0;
  for (const entry of field.layout) {
    const data = new Float64Array(entry.length);
    for (let index = 0; index < entry.length; index++) {
      data[index] = bytes.readDoubleLE(offset);
      offset += 8;
    }
    arrays.set(entry.name, data);
  }
  return arrays;
}

function decodeField(bytes: Buffer, row: AxiRowRecord): Map<string, Float64Array> {
  const arrays = new Map<string, Float64Array>();
  const expected = row.field.layout.reduce((sum, entry) => sum + entry.length, 0) * 8;
  if (expected !== bytes.length) return arrays;
  let offset = 0;
  for (const entry of row.field.layout) {
    const data = new Float64Array(entry.length);
    for (let index = 0; index < entry.length; index++) {
      data[index] = bytes.readDoubleLE(offset);
      offset += 8;
    }
    arrays.set(entry.name, data);
  }
  return arrays;
}

function runTable(args: readonly string[]): void {
  const rowsDirectory = resolve(requiredOption(args, "--in"));
  const walksDirectory = resolve(requiredOption(args, "--references"));
  const outputPath = resolve(requiredOption(args, "--out"));
  if (existsSync(outputPath)) throw new Error(`refusing to overwrite ${outputPath}`);
  const rows = new Map<string, AxiRowInput>();
  for (const name of readdirSync(rowsDirectory).sort()) {
    if (!name.endsWith(".row.json")) continue;
    const row = JSON.parse(readFileSync(join(rowsDirectory, name), "utf8")) as AxiRowRecord;
    if (`${row.id}.row.json` !== name) throw new Error(`${name} holds another row's id`);
    const fieldPath = join(rowsDirectory, `${row.id}.field.f64`);
    let field: AxiRowInput["field"] = null;
    if (row.field?.file === `${row.id}.field.f64` && existsSync(fieldPath)) {
      const bytes = readFileSync(fieldPath);
      field = {
        sha256: createHash("sha256").update(bytes).digest("hex"),
        bytes: bytes.length,
        arrays: decodeField(bytes, row),
      };
    }
    rows.set(row.id, { row, field });
  }
  const walks = new Map<string, AxiWalkRecord>();
  if (existsSync(walksDirectory)) {
    for (const name of readdirSync(walksDirectory).sort()) {
      if (!name.endsWith(".walk.json")) continue;
      const walk = JSON.parse(readFileSync(join(walksDirectory, name), "utf8")) as AxiWalkRecord;
      if (`${walk.id}.walk.json` !== name) throw new Error(`${name} holds another walk's id`);
      walks.set(walk.id, walk);
    }
  }
  const table = assembleAxiTable(rows, walks, AXI_ROSTER);
  writeNew(outputPath, `${formatJson(table)}\n`);
  process.stdout.write(
    `table: ${table.rows.length} rows; V1 ${table.cases.V1.metOnTable ? "met" : "unmet"}, V2 ${table.cases.V2.metOnTable ? "met" : "unmet"}, ` +
      `V3 ${table.cases.V3.metOnTable ? "met" : "unmet"}; probe agreement ${table.agreement.allWithin ? "all within" : "NOT all within"}; F8 ${table.f8.outcome}\n` +
      `  growth at 32 cells (item 6): ${table.growthAt32.detail}\n` +
      table.forecasts.map((mark) => `  ${mark.id}: ${mark.outcome} (${mark.detail})\n`).join(""),
  );
}

export function axisymmetricCli(argv: readonly string[]): void {
  const [command, ...rest] = argv;
  const set = rosterSet(rest);
  switch (command) {
    case "list":
      if (set === "corner") {
        for (const row of CORNER_ROSTER.cases) {
          process.stdout.write(`${row.id}\tcorner\t${row.role}\t${row.heldOut ? "held out" : "probe-known"}\t${row.description}\n`);
        }
        for (const row of CORNER_ROSTER.reruns) process.stdout.write(`${row.id}\tcorner\trerun (rows --set jan)\t\t${row.description}\n`);
        for (const row of CORNER_ROSTER.controls) process.stdout.write(`${row.id}\tcorner\trerun (rows --set v4)\t\t${row.description}\n`);
        return;
      }
      if (set === "jan") {
        for (const row of [...JAN_ROSTER.cases, ...JAN_ROSTER.conditional]) {
          process.stdout.write(
            `${row.id}\tJanuary\t${row.role}${row.trigger === null ? "" : ` (trigger: ${row.trigger})`}\t${!row.built ? "not built" : row.heldOut ? "held out" : "probe-known"}\t${row.description}\n`,
          );
        }
        for (const row of JAN_ROSTER.controls) process.stdout.write(`${row.id}\tJanuary\tcontrol (rows --set v4)\t\t${row.description}\n`);
        return;
      }
      if (set === "v5") {
        for (const row of V5_CASES) {
          process.stdout.write(`${row.id}\tV5\t${row.kind}\t${row.role}\t${row.heldOut ? "held out" : "probe-known"}\t${row.description}\n`);
        }
        return;
      }
      if (set === "v4") {
        for (const row of V4_CASES) {
          process.stdout.write(
            `${row.id}\tV4\t${row.role}\t${!row.heldOut ? "scratch-known" : row.probeKnownTimesS.length === 0 ? "held out" : `held out past ${row.probeKnownTimesS.join(", ")} s`}\t${row.description}\n`,
          );
        }
        return;
      }
      if (set === "v1b") {
        for (const row of V1B_CASES) {
          process.stdout.write(
            `${row.id}\tV1b\t${row.kind}\t${row.heldOut ? "held out" : ""}\t${row.mark === null ? "" : `mark ${row.mark.bound}`}\t${row.description}\n`,
          );
        }
        return;
      }
      for (const row of AXI_CASES) {
        process.stdout.write(`${row.id}\t${row.vcase}\t${row.kind}\t${row.mark === null ? "" : `mark ${row.mark.bound}`}\t${row.description}\n`);
      }
      return;
    case "rows":
      if (set === "corner") runCornerRows(rest);
      else if (set === "jan") runJanRows(rest);
      else if (set === "v5") runV5Rows(rest);
      else if (set === "v4") runV4Rows(rest);
      else if (set === "v1b") runV1bRows(rest);
      else runRows(rest);
      return;
    case "walks":
      if (set === "v1b") throw new Error("V1b has no walks (V1b item 1)");
      if (set === "v4") throw new Error("V4 has no walks (V4 item 1)");
      if (set === "v5") throw new Error("V5 has no walks (V5 item 1)");
      if (set === "jan") throw new Error("January has no walks (January item 1)");
      if (set === "corner") throw new Error("the corner-cell follow-up has no walks (its item 1)");
      runWalks(rest);
      return;
    case "table":
      if (set === "corner") runCornerTable(rest);
      else if (set === "jan") runJanTable(rest);
      else if (set === "v5") runV5Table(rest);
      else if (set === "v4") runV4Table(rest);
      else if (set === "v1b") runV1bTable(rest);
      else runTable(rest);
      return;
    default:
      throw new Error(
        "usage: main.ts list [--set v1b|v4] | rows [--set v1b] --out <dir> [--only <prefix>] | rows --set v4 --out <dir> [--only <prefix>,...] | " +
          "walks --out <dir> [--only <prefix>] | table --in <dir> --references <dir> --out <file> | " +
          "table --set v1b --in <dir> --regression <dir> --out <file> | table --set v4 --in <dir> --regression <dir> --regression-v1b <dir> --out <file>",
      );
  }
}

if (isCliEntry(import.meta.url)) {
  try {
    axisymmetricCli(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}

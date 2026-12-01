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
//
// Without --set the commands are the V1-V3 ones, unchanged. Under --set v1b, `rows` writes the V1b
// roster, and `table` reads the V1b rows and, for check 11, the --regression directory where `rows`
// without --set wrote the 46 V1-V3 rows after the V1b code, with the committed V1-V3 row records of
// evidence/phase10-axisymmetric-v1/rows/; V1b has no walks, so it takes no --references.
//
// `rows` and `walks` never overwrite a finished file: a row whose <id>.row.json (a walk whose
// <id>.walk.json) exists is skipped, so the same command re-runs only what a killed process left
// unfinished. Each row writes its field file <id>.field.f64 first and its row file last. Rows and
// walks run one after another in this process, with the registered settings only. Rows,
// references and table are separate steps, so none supplies both sides of its comparison (Rule 9).

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isCliEntry } from "../../scripts/cli-entry.ts";
import { AXI_CASES, AXI_ROSTER, AXI_WALK_SETTINGS, V1B_CASES, V1B_ROSTER } from "./cases.ts";
import type { RegressionDigest, RegressionInput, RegressionRerun } from "./checks.ts";
import { freeSpaceWalk } from "./references.ts";
import {
  assembleAxiTable,
  assembleGrowthRow,
  assembleSteadyRow,
  assembleV1bGrowthRow,
  assembleV1bSteadyRow,
  assembleV1bTable,
  assembleWalkRecord,
  fieldArrays,
  growthFieldArrays,
  solveGrowthCase,
  solveSteadyCase,
  solveV1bGrowthCase,
  solveV1bSteadyCase,
  v1bFieldArrays,
  v1bGrowthFieldArrays,
  type AxiFieldRecord,
  type AxiRowInput,
  type AxiRowRecord,
  type AxiRunRecord,
  type AxiWalkRecord,
  type V1bRowInput,
  type V1bRowRecord,
} from "./table.ts";

/** The committed V1-V3 row records check 11 compares with (V1b item 8, check 11). */
const COMMITTED_V1V3_ROWS = fileURLToPath(new URL("../../evidence/phase10-axisymmetric-v1/rows/", import.meta.url));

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

/** `--set`: absent for the V1-V3 roster; `v1b` for the V1b roster. */
function rosterSet(args: readonly string[]): "v1v3" | "v1b" {
  const value = option(args, "--set");
  if (value === undefined) return "v1v3";
  if (value === "v1b") return "v1b";
  throw new Error(`--set takes v1b (without --set the V1-V3 roster runs), got ${value}`);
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
      if (set === "v1b") runV1bRows(rest);
      else runRows(rest);
      return;
    case "walks":
      if (set === "v1b") throw new Error("V1b has no walks (V1b item 1)");
      runWalks(rest);
      return;
    case "table":
      if (set === "v1b") runV1bTable(rest);
      else runTable(rest);
      return;
    default:
      throw new Error(
        "usage: main.ts list [--set v1b] | rows [--set v1b] --out <dir> [--only <prefix>] | walks --out <dir> [--only <prefix>] | " +
          "table --in <dir> --references <dir> --out <file> | table --set v1b --in <dir> --regression <dir> --out <file>",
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

// Numerics verification only (decision 0063 item 4): command line of the known-answer harness.
// The only file of the harness with file I/O; no test imports it, so the oracle package keeps no
// Node import in its source or tests.
//
//   node verification/known-answer/main.ts list
//   node verification/known-answer/main.ts lattice <row> --out <dir> [--chunk <sweeps>] [--stage-seconds <s>]
//   node verification/known-answer/main.ts reference <row> --out <dir> [--walkers <n>]
//   node verification/known-answer/main.ts table --in <dir> --out <file>
//
// A lattice row restarted with the same command resumes from its last saved field: the field is
// the whole state of the relaxation, and a hooked solver refuses every resume export, so this
// harness-owned staging is the only restart path. Finished files are never overwritten.

import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { isCliEntry } from "../../scripts/cli-entry.ts";
import { KNOWN_ANSWER_CASES, knownAnswerCase } from "./cases.ts";
import { computeReference, DEFAULT_REFERENCE_OPTIONS, type ReferenceRow } from "./reference.ts";
import {
  buildCase,
  fieldSnapshot,
  readStaticTotals,
  relaxInChunks,
  restoreField,
} from "./static-solve.ts";
import { assembleLatticeRow, assembleTable, type LatticeRow } from "./table.ts";

interface Stage {
  readonly id: string;
  /** Name of the saved field this record describes. Written first, so the pair is never torn. */
  readonly fieldFile: string;
  readonly sweeps: number;
  readonly wallSecondsBefore: number;
  readonly startedAt: string;
  readonly resumedAtSweeps: readonly number[];
}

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

function positiveInteger(text: string, name: string): number {
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`${name} must be a positive integer`);
  return value;
}

/** Write a finished file once: complete under a temporary name first, so a kill never leaves half a result. */
function writeNew(path: string, text: string): void {
  if (existsSync(path)) throw new Error(`refusing to overwrite ${path}`);
  const temporary = `${path}.tmp-${process.pid}`;
  writeFileSync(temporary, text, { flag: "wx" });
  renameSync(temporary, path);
}

/**
 * One process per row. The lock holds the owner's process id; a lock whose process is gone (a
 * killed run) is cleared, so the same command restarts the row. If an unrelated process has
 * taken that id, delete the named lock file by hand.
 */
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
    if (alive) throw new Error(`this row is already running in process ${holder} (lock ${path})`);
    rmSync(path, { force: true });
  }
  writeFileSync(path, `${process.pid}\n`, { flag: "wx" });
  return () => rmSync(path, { force: true });
}

function writeJsonAtomic(path: string, value: unknown): void {
  const temporary = `${path}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(value, null, 1)}\n`);
  renameSync(temporary, path);
}

function runLattice(args: readonly string[]): void {
  const directoryForLock = resolve(requiredOption(args, "--out"));
  mkdirSync(directoryForLock, { recursive: true });
  const release = acquireLock(join(directoryForLock, `${String(args[0])}.lattice.lock`));
  try {
    runLatticeLocked(args);
  } finally {
    release();
  }
}

function runLatticeLocked(args: readonly string[]): void {
  const id = args[0];
  if (id === undefined) throw new Error("lattice needs a row id");
  const row = knownAnswerCase(id);
  const outputDirectory = requiredOption(args, "--out");
  const directory = resolve(outputDirectory);
  const chunkSweeps = positiveInteger(option(args, "--chunk") ?? "2000", "--chunk");
  const stageSeconds = positiveInteger(option(args, "--stage-seconds") ?? "300", "--stage-seconds");
  const maxSweeps = positiveInteger(option(args, "--max-sweeps") ?? "2000000", "--max-sweeps");
  mkdirSync(directory, { recursive: true });
  const finalPath = join(directory, `${id}.lattice.json`);
  const stagePath = join(directory, `${id}.stage.json`);
  const fieldPrefix = `${id}.stage-`;
  if (existsSync(finalPath)) throw new Error(`refusing to overwrite ${finalPath}`);

  const built = buildCase(row, chunkSweeps);
  let sweepsDone = 0;
  let wallSecondsBefore = 0;
  let startedAt = new Date().toISOString();
  let resumedAtSweeps: number[] = [];
  let currentFieldFile: string | null = null;
  if (existsSync(stagePath)) {
    const stage = JSON.parse(readFileSync(stagePath, "utf8")) as Stage;
    if (stage.id !== id) throw new Error("stage file belongs to another row");
    const bytes = readFileSync(join(directory, stage.fieldFile));
    const field = new Float64Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    restoreField(built.solver, field);
    sweepsDone = stage.sweeps;
    wallSecondsBefore = stage.wallSecondsBefore;
    startedAt = stage.startedAt;
    resumedAtSweeps = [...stage.resumedAtSweeps, stage.sweeps];
    currentFieldFile = stage.fieldFile;
    process.stdout.write(`${id}: resumed from a saved field at ${stage.sweeps} sweeps\n`);
  }

  const began = Date.now();
  let lastStage = began;
  const elapsed = (): number => wallSecondsBefore + (Date.now() - began) / 1000;
  const outcome = relaxInChunks(built, maxSweeps, sweepsDone, (totalSweeps, report) => {
    process.stdout.write(
      `${id}: sweeps ${totalSweeps} residual ${String(report.residual)} divergence ` +
        `${String(report.divergenceResidual)} elapsed ${elapsed().toFixed(1)} s\n`,
    );
    if (!report.converged && Date.now() - lastStage >= stageSeconds * 1000) {
      // Field first under a new name, then the record that names it, then the old field goes:
      // a process killed at any point leaves a record that points at a complete field.
      const field = fieldSnapshot(built.solver);
      const fieldFile = `${fieldPrefix}${totalSweeps}.f64`;
      const temporary = join(directory, `${fieldFile}.tmp`);
      writeFileSync(temporary, Buffer.from(field.buffer, field.byteOffset, field.byteLength));
      renameSync(temporary, join(directory, fieldFile));
      const stage: Stage = {
        id,
        fieldFile,
        sweeps: totalSweeps,
        wallSecondsBefore: elapsed(),
        startedAt,
        resumedAtSweeps,
      };
      writeJsonAtomic(stagePath, stage);
      if (currentFieldFile !== null && currentFieldFile !== fieldFile) {
        rmSync(join(directory, currentFieldFile), { force: true });
      }
      currentFieldFile = fieldFile;
      lastStage = Date.now();
    }
    return true;
  });

  const totals = outcome.converged ? readStaticTotals(built, row.alphaHKConstant, outcome.lastReport) : null;
  const latticeRow = assembleLatticeRow(row, built, outcome, totals, {
    // The arguments exactly as given; defaults in force: --chunk 2000, --stage-seconds 300.
    command: `node verification/known-answer/main.ts lattice ${args.join(" ")}`,
    node: process.version,
    startedAt,
    finishedAt: new Date().toISOString(),
    wallSeconds: elapsed(),
    resumedAtSweeps,
  });
  writeNew(finalPath, `${JSON.stringify(latticeRow, null, 1)}\n`);
  rmSync(stagePath, { force: true });
  for (const name of readdirSync(directory)) {
    if (name.startsWith(fieldPrefix)) rmSync(join(directory, name), { force: true });
  }
  process.stdout.write(
    totals === null
      ? `${id}: NOT CONVERGED after ${outcome.totalSweeps} sweeps\n`
      : `${id}: converged in ${outcome.totalSweeps} sweeps; transport ${totals.transportCapacitanceCells} cells, ` +
          `growth ${totals.growthCapacitanceCells} cells\n`,
  );
  if (totals === null) process.exitCode = 2;
}

function runReference(args: readonly string[]): void {
  const directoryForLock = resolve(requiredOption(args, "--out"));
  mkdirSync(directoryForLock, { recursive: true });
  const release = acquireLock(join(directoryForLock, `${String(args[0])}.reference.lock`));
  try {
    runReferenceLocked(args);
  } finally {
    release();
  }
}

function runReferenceLocked(args: readonly string[]): void {
  const id = args[0];
  if (id === undefined) throw new Error("reference needs a row id");
  const row = knownAnswerCase(id);
  const directory = resolve(requiredOption(args, "--out"));
  const walkersText = option(args, "--walkers");
  const options =
    walkersText === undefined
      ? DEFAULT_REFERENCE_OPTIONS
      : { ...DEFAULT_REFERENCE_OPTIONS, walkers: positiveInteger(walkersText, "--walkers") };
  mkdirSync(directory, { recursive: true });
  const finalPath = join(directory, `${id}.reference.json`);
  if (existsSync(finalPath)) throw new Error(`refusing to overwrite ${finalPath}`);
  const began = Date.now();
  const reference = computeReference(row, options);
  writeNew(finalPath, `${JSON.stringify(reference, null, 1)}\n`);
  process.stdout.write(
    `${id}: reference ${reference.reference.capacitanceCells} cells (${reference.reference.kind}), ` +
      `cavity radius ${reference.cavityRadius.value} cells, ${((Date.now() - began) / 1000).toFixed(1)} s\n`,
  );
}

function runTable(args: readonly string[]): void {
  const directory = resolve(requiredOption(args, "--in"));
  const outputPath = resolve(requiredOption(args, "--out"));
  if (existsSync(outputPath)) throw new Error(`refusing to overwrite ${outputPath}`);
  const latticeRows = new Map<string, LatticeRow>();
  const referenceRows = new Map<string, ReferenceRow>();
  for (const name of readdirSync(directory).sort()) {
    if (name.endsWith(".lattice.json")) {
      const row = JSON.parse(readFileSync(join(directory, name), "utf8")) as LatticeRow;
      if (`${row.id}.lattice.json` !== name) throw new Error(`${name} holds another row's id`);
      latticeRows.set(row.id, row);
    } else if (name.endsWith(".reference.json")) {
      const row = JSON.parse(readFileSync(join(directory, name), "utf8")) as ReferenceRow;
      if (`${row.id}.reference.json` !== name) throw new Error(`${name} holds another row's id`);
      referenceRows.set(row.id, row);
    }
  }
  const table = assembleTable(latticeRows, referenceRows);
  writeNew(outputPath, `${JSON.stringify(table, null, 1)}\n`);
  process.stdout.write(
    `table: ${table.rows.length} of ${table.registeredRows} rows scored, ${table.problems.length} refused, ` +
      `${table.missing.length} missing; G2 complete ${String(table.gateG2.complete)}\n`,
  );
}

export function knownAnswerCli(argv: readonly string[]): void {
  const [command, ...rest] = argv;
  switch (command) {
    case "list":
      for (const row of KNOWN_ANSWER_CASES) {
        process.stdout.write(
          `${row.id}\t${row.family}\textent ${row.domainHalfExtent}\t${row.marked ? "marked" : ""}\t${row.description}\n`,
        );
      }
      return;
    case "lattice":
      runLattice(rest);
      return;
    case "reference":
      runReference(rest);
      return;
    case "table":
      runTable(rest);
      return;
    default:
      throw new Error("usage: main.ts list | lattice <row> --out <dir> | reference <row> --out <dir> | table --in <dir> --out <file>");
  }
}

if (isCliEntry(import.meta.url)) {
  try {
    knownAnswerCli(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}

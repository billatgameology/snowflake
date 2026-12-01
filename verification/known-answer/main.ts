// Numerics verification only (decision 0063 item 4): command line of the known-answer harness.
// The only file of the harness with file I/O; no test imports it, so the oracle package keeps no
// Node import in its source or tests.
//
//   node verification/known-answer/main.ts list
//   node verification/known-answer/main.ts lattice <row> --out <dir> [--policy <name>] [--chunk <sweeps>] [--stage-seconds <s>] [--zero-crossing complete]
//   node verification/known-answer/main.ts reference <row> --out <dir> [--walkers <n>]
//   node verification/known-answer/main.ts table --in <dir> --out <file> [--policy <name>] [--references <dir>]
//   node verification/known-answer/main.ts acceptance --table <file> --control <file> --out <file> [--probe <file>]
//
// A lattice row restarted with the same command resumes from its last saved field: the field is
// the whole state of the relaxation, and a hooked solver refuses every resume export, so this
// harness-owned staging is the only restart path. Finished files are never overwritten.
//
// --policy is one of the two surface policies the harness admits (WP1b protocol, item 4). Without
// it every command means the registered aggregate-hv-g1h1-v6, so the commands recorded for WP1
// mean what they meant. Rows of the two policies go to different directories: a row will not
// resume from a stage of another policy, and a table refuses a directory that holds a lattice
// row of any policy but its own.
//
// --zero-crossing complete (WP3 protocol item 5, decision 0065's test (iv)) builds the solver with
// the opt-in zero-crossing completion, under aggregate-hv-g1h1-v6 only, and records the setting and
// the row's count of completions in its `run` section. Absent means "throw", so every command
// recorded for WP1 and WP1b means what it meant. As with policies, rows of the two settings go to
// different directories, a row does not resume from a stage of the other setting, and a table
// refuses a directory that mixes them and copies the setting nowhere.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { isCliEntry } from "../../scripts/cli-entry.ts";
import { assessAcceptance, CONTROL_TABLE_SHA256, probeSingleTotalsFromSummary } from "./acceptance.ts";
import { KNOWN_ANSWER_CASES, knownAnswerCase } from "./cases.ts";
import { computeReference, DEFAULT_REFERENCE_OPTIONS, type ReferenceRow } from "./reference.ts";
import {
  assertZeroCrossingAdmitted,
  buildCase,
  fieldSnapshot,
  isKnownAnswerPolicy,
  readStaticTotals,
  relaxInChunks,
  restoreField,
  zeroCrossingRunFields,
  KNOWN_ANSWER_DEFAULT_POLICY,
  KNOWN_ANSWER_DEFAULT_ZERO_CROSSING,
  KNOWN_ANSWER_POLICIES,
  type KnownAnswerPolicy,
  type KnownAnswerZeroCrossing,
} from "./static-solve.ts";
import {
  assembleLatticeRow,
  assembleTable,
  assertSinglePolicy,
  assertSingleZeroCrossing,
  rowZeroCrossing,
  type KnownAnswerTable,
  type LatticeRow,
} from "./table.ts";

interface Stage {
  readonly id: string;
  /** Name of the saved field this record describes. Written first, so the pair is never torn. */
  readonly fieldFile: string;
  readonly sweeps: number;
  readonly wallSecondsBefore: number;
  readonly startedAt: string;
  readonly resumedAtSweeps: readonly number[];
  /**
   * The surface policy the saved field was relaxed under. Absent on a stage written before the
   * harness took a policy, which can only be the registered v6.
   */
  readonly surfacePolicy?: string;
  /** "complete" when the field was relaxed with --zero-crossing complete; absent means "throw". */
  readonly boundaryZeroCrossing?: "complete";
}

/** The --zero-crossing option: only "complete" is a value; absent means the solver's "throw". */
function zeroCrossingOption(args: readonly string[]): KnownAnswerZeroCrossing {
  const text = option(args, "--zero-crossing");
  if (text === undefined) return KNOWN_ANSWER_DEFAULT_ZERO_CROSSING;
  if (text !== "complete") throw new Error(`--zero-crossing must be complete; got ${text}`);
  return text;
}

/** The --policy option, checked against the harness's two admitted policies; v6 when absent. */
function policyOption(args: readonly string[]): KnownAnswerPolicy {
  const text = option(args, "--policy");
  if (text === undefined) return KNOWN_ANSWER_DEFAULT_POLICY;
  if (!isKnownAnswerPolicy(text)) {
    throw new Error(`--policy must be one of ${KNOWN_ANSWER_POLICIES.join(", ")}; got ${text}`);
  }
  return text;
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
  const policy = policyOption(args);
  const zeroCrossing = zeroCrossingOption(args);
  assertZeroCrossingAdmitted(policy, zeroCrossing);
  mkdirSync(directory, { recursive: true });
  const finalPath = join(directory, `${id}.lattice.json`);
  const stagePath = join(directory, `${id}.stage.json`);
  const fieldPrefix = `${id}.stage-`;
  if (existsSync(finalPath)) throw new Error(`refusing to overwrite ${finalPath}`);
  // One directory, one policy: a finished row of another policy here means the wrong --out.
  for (const name of readdirSync(directory).sort()) {
    if (!name.endsWith(".lattice.json")) continue;
    const other = JSON.parse(readFileSync(join(directory, name), "utf8")) as LatticeRow;
    const otherPolicy: unknown = other.conditions?.surfacePolicy;
    if (otherPolicy !== policy) {
      throw new Error(
        `${directory} holds ${name} of surface policy ${String(otherPolicy)}; rows of ${policy} go to their own directory`,
      );
    }
    // And one zero-crossing setting (WP3 protocol item 5).
    if (rowZeroCrossing(other) !== zeroCrossing) {
      throw new Error(
        `${directory} holds ${name} of zero-crossing setting ${rowZeroCrossing(other)}; rows of ${zeroCrossing} go to their own directory`,
      );
    }
  }

  const built = buildCase(row, chunkSweeps, policy, zeroCrossing);
  let sweepsDone = 0;
  let wallSecondsBefore = 0;
  let startedAt = new Date().toISOString();
  let resumedAtSweeps: number[] = [];
  let currentFieldFile: string | null = null;
  if (existsSync(stagePath)) {
    const stage = JSON.parse(readFileSync(stagePath, "utf8")) as Stage;
    if (stage.id !== id) throw new Error("stage file belongs to another row");
    const stagePolicy = stage.surfacePolicy ?? KNOWN_ANSWER_DEFAULT_POLICY;
    if (stagePolicy !== policy) {
      throw new Error(
        `stage file ${stagePath} was saved under surface policy ${stagePolicy}; this run is ${policy}. ` +
          "A row does not resume from a field of another policy.",
      );
    }
    const stageZeroCrossing = stage.boundaryZeroCrossing ?? KNOWN_ANSWER_DEFAULT_ZERO_CROSSING;
    if (stageZeroCrossing !== zeroCrossing) {
      throw new Error(
        `stage file ${stagePath} was saved with zero-crossing setting ${stageZeroCrossing}; this run is ${zeroCrossing}. ` +
          "A row does not resume from a field of the other setting.",
      );
    }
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
        surfacePolicy: policy,
        ...(zeroCrossing === "complete" ? { boundaryZeroCrossing: "complete" as const } : {}),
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
    ...zeroCrossingRunFields(built),
  });
  writeNew(finalPath, `${JSON.stringify(latticeRow, null, 1)}\n`);
  rmSync(stagePath, { force: true });
  for (const name of readdirSync(directory)) {
    if (name.startsWith(fieldPrefix)) rmSync(join(directory, name), { force: true });
  }
  process.stdout.write(
    totals === null
      ? `${id}: NOT CONVERGED after ${outcome.totalSweeps} sweeps (${policy})\n`
      : `${id}: converged in ${outcome.totalSweeps} sweeps; transport ${totals.transportCapacitanceCells} cells, ` +
          `growth ${totals.growthCapacitanceCells} cells (${policy})\n`,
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
  const policy = policyOption(args);
  // References do not depend on the surface policy, so a table of another policy may take the
  // committed ones from where they are instead of a copy (WP1b protocol, item 3).
  const referencesText = option(args, "--references");
  const referenceDirectory = referencesText === undefined ? directory : resolve(referencesText);
  if (existsSync(outputPath)) throw new Error(`refusing to overwrite ${outputPath}`);
  const latticeRows = new Map<string, LatticeRow>();
  const referenceRows = new Map<string, ReferenceRow>();
  for (const name of readdirSync(directory).sort()) {
    if (name.endsWith(".lattice.json")) {
      const row = JSON.parse(readFileSync(join(directory, name), "utf8")) as LatticeRow;
      if (`${row.id}.lattice.json` !== name) throw new Error(`${name} holds another row's id`);
      latticeRows.set(row.id, row);
    }
  }
  for (const name of readdirSync(referenceDirectory).sort()) {
    if (name.endsWith(".reference.json")) {
      const row = JSON.parse(readFileSync(join(referenceDirectory, name), "utf8")) as ReferenceRow;
      if (`${row.id}.reference.json` !== name) throw new Error(`${name} holds another row's id`);
      referenceRows.set(row.id, row);
    }
  }
  // A directory that holds a lattice row of any other policy gets no table at all, and neither
  // does one whose rows mix the two zero-crossing settings (WP3 protocol item 5).
  assertSinglePolicy(latticeRows, policy);
  assertSingleZeroCrossing(latticeRows);
  const table = assembleTable(latticeRows, referenceRows, policy);
  writeNew(outputPath, `${JSON.stringify(table, null, 1)}\n`);
  process.stdout.write(
    `table (${policy}): ${table.rows.length} of ${table.registeredRows} rows scored, ${table.problems.length} refused, ` +
      `${table.missing.length} missing; G2 complete ${String(table.gateG2.complete)}\n`,
  );
  // A table of the new policy exists to be read by the acceptance step, which needs every row.
  if (policy !== KNOWN_ANSWER_DEFAULT_POLICY && (table.problems.length > 0 || table.missing.length > 0)) {
    process.exitCode = 3;
  }
}

/**
 * The acceptance reading (decision 0064 item 7; WP1b protocol items 6 to 8): two finished tables
 * in, one report out. The control must be the committed v6 table, identified by its digest.
 */
function runAcceptance(args: readonly string[]): void {
  const tablePath = resolve(requiredOption(args, "--table"));
  const controlPath = resolve(requiredOption(args, "--control"));
  const outputPath = resolve(requiredOption(args, "--out"));
  const probeText = option(args, "--probe");
  if (existsSync(outputPath)) throw new Error(`refusing to overwrite ${outputPath}`);
  const digest = (path: string): { bytes: number; sha256: string } => {
    const bytes = readFileSync(path);
    return { bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
  };
  const controlIdentity = digest(controlPath);
  if (controlIdentity.sha256 !== CONTROL_TABLE_SHA256) {
    throw new Error(
      `--control is not the committed v6 table: sha256 ${controlIdentity.sha256}, expected ${CONTROL_TABLE_SHA256}`,
    );
  }
  const table = JSON.parse(readFileSync(tablePath, "utf8")) as KnownAnswerTable;
  const control = JSON.parse(readFileSync(controlPath, "utf8")) as KnownAnswerTable;
  const probe =
    probeText === undefined
      ? null
      : probeSingleTotalsFromSummary(JSON.parse(readFileSync(resolve(probeText), "utf8")));
  const report = assessAcceptance(table, control, probe);
  const output = {
    ...report,
    inputs: {
      table: { path: requiredOption(args, "--table"), ...digest(tablePath) },
      control: { path: requiredOption(args, "--control"), ...controlIdentity },
      probe: probeText === undefined ? null : { path: probeText, ...digest(resolve(probeText)) },
    },
    command: `node verification/known-answer/main.ts acceptance ${args.join(" ")}`,
  };
  writeNew(outputPath, `${JSON.stringify(output, null, 1)}\n`);
  const verdict = (name: string, result: { passed: boolean; detail: string }): string =>
    `  ${name}: ${result.passed ? "met" : "NOT MET"} (${result.detail})\n`;
  process.stdout.write(
    `acceptance (${report.surfacePolicy} against ${report.controlPolicy}): preconditions ` +
      `${report.preconditions.met ? "met" : `NOT MET: ${report.preconditions.problems.join("; ")}`}\n` +
      verdict("code is the rule, growth equals transport", report.codeIsTheRule.growthEqualsTransport) +
      verdict("code is the rule, references reused", report.codeIsTheRule.referencesReused) +
      verdict("(a) no regression of the field", report.criteria.a) +
      verdict("(b) absolute bound", report.criteria.b) +
      verdict("(c) registered trend", report.criteria.c) +
      `  G2 (reported, not a criterion): worst band ${String(report.gateG2.worstBand)}, verdict ${String(report.gateG2.verdict)}\n` +
      report.forecasts.map((mark) => `  ${mark.id}: ${mark.outcome} (${mark.detail})\n`).join(""),
  );
  if (!report.criteria.allPassed) process.exitCode = 4;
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
    case "acceptance":
      runAcceptance(rest);
      return;
    default:
      throw new Error(
        "usage: main.ts list | lattice <row> --out <dir> [--policy <name>] [--zero-crossing complete] | " +
          "reference <row> --out <dir> | " +
          "table --in <dir> --out <file> [--policy <name>] [--references <dir>] | " +
          "acceptance --table <file> --control <file> --out <file> [--probe <file>]",
      );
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

// Numerics verification and development evidence (WP3 protocol of docs/plans/
// phase10-two-month-program-nov30.md, items 5, 9 and 10): the command line of the oracle-modes
// harness. The only file of the harness with file I/O; no test imports it. It uses production
// kinetics and never testMode, imports nothing from runner/, and is the only caller outside
// solver-cpu/test of restoreDiscovery's construction-time argument.
//
//   node verification/oracle-modes/main.ts inputs --fw26 <dir> --ex18 <dir> --tar <path> --out <dir>
//   node verification/oracle-modes/main.ts mutant <name> --out <dir>
//   node verification/oracle-modes/main.ts cost <run> --groups <k> --out <dir> [--inputs <dir>] [--check <dir>]
//   node verification/oracle-modes/main.ts check-construction --inputs <dir> --out <dir>
//   node verification/oracle-modes/main.ts run <run> --out <runs> [--inputs <dir>] [--n <N>]
//       [--mutation <name> [--mutants <dir>]] [--wall-cap-hours <h>] [--check <dir>]
//   node verification/oracle-modes/main.ts table --runs <dir> --inputs <dir> --k-table <dir> --out <file> [--check <dir>]
//
// Finished files are never overwritten. An interrupted run restarts from its start: its partial
// field directory is cleared by the next `run` of the same id. Mutant copies default to
// out/phase10-oracle-modes/mutants and the construction receipt to the `check` directory beside
// --runs (beside --out for cost), the layout item 10's commands use; cost's inputs default to the
// `inputs` directory there. A (iii) run or cost refuses to start unless that receipt's record,
// recomputed against the c00625 archive, passes the construction check (item 6 (iii)). A mutant
// whose solver sources have changed since it was made is refused. run-roster.ts schedules `run`;
// its process spawning, logs and roster summary live here too.

import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { LKSolver } from "@vcc/solver-cpu";
import { isCliEntry } from "../../scripts/cli-entry.ts";
import {
  checkMutationFlag,
  commandLine,
  controlProblems,
  DISCOVERY_FIXED,
  ex18ExpectedControls,
  ex18Row,
  F31_MAXIMUM_EXTRA_GROUPS,
  fw26ExpectedControls,
  fw26RosterRow,
  fw26Row,
  fw26SolverOptions,
  ORACLE_MODES_LABEL,
  runSpec,
  TEST_I_REGISTERED_N,
  TEST_III_POST_SWITCH_GROUPS,
  TEST_IV_ON_CYCLES,
  testIIIOptions,
  testIOptions,
  FW26_ROWS,
  type RunSpec,
} from "./cases.ts";
import {
  assembleOracleModesTable,
  assertConstructionPassed,
  constructionCheck,
  constructionThrough,
  defaultStopSeconds,
  validateRecord,
  type FieldLoader,
} from "./compare.ts";
import {
  c00625BatchCheck,
  canonicalJson,
  checkpointProblems,
  decodeArchivedCheckpoint,
  ex18Members,
  EX18_ARCHIVE_LABEL,
  extractedProblems,
  fw26Dims,
  fw26Members,
  FW26_ARCHIVE_LABEL,
  fw26RowInputs,
  fw26Seed,
  holeFillMapping,
  INPUTS_SCHEMA,
  parseDiagnosis,
  parseEventLines,
  parseMemberIndex,
  receiptProblems,
  requireMember,
  REQUIRED_TAR_VERSION,
  switchAndBatches,
  type ArchivedCycle,
  type InputsReceipt,
} from "./inputs.ts";
import { applyMutation, isMutationName, MUTATIONS, staleMutantProblems, type MutationName } from "./mutations.ts";
import type { RosterPlan } from "./run-roster.ts";
import {
  runTrajectory,
  type FieldReference,
  type MutationStamp,
  type StopRule,
  type TrajectoryRecord,
} from "./trajectory.ts";

const REPOSITORY = resolve(import.meta.dirname, "../..");
const FW26_ROSTER = join(REPOSITORY, "evidence/hil-front-forecast-2026-11-26/registered-roster.json");
const FW26_COMPARISONS = join(REPOSITORY, "evidence/hil-front-forecast-2026-11-26/registered-comparisons.json");
const EX18_ROSTER = join(REPOSITORY, "evidence/hil-exploration-2026-11-18/registered-roster.json");
const EX18_DIAGNOSIS = join(REPOSITORY, "evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json");
const KNOWN_ANSWER_ROWS = join(REPOSITORY, "evidence/phase10-known-answer-v1/rows");
const KNOWN_ANSWER_TABLE = join(REPOSITORY, "evidence/phase10-known-answer-v1/table.json");
const SOLVER_SOURCES = join(REPOSITORY, "solver-cpu/src");
const DEFAULT_MUTANTS = "out/phase10-oracle-modes/mutants";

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

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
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

/** One process per lock; a lock whose process is gone is cleared (the known-answer harness's rule). */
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
    if (alive) throw new Error(`already running in process ${holder} (lock ${path})`);
    rmSync(path, { force: true });
  }
  writeFileSync(path, `${process.pid}\n`, { flag: "wx" });
  return () => rmSync(path, { force: true });
}

/** The host's node processes, other sessions' included (item 9); null when the listing fails. */
function nodeProcessCount(): number | null {
  try {
    if (process.platform === "win32") {
      const text = execFileSync("tasklist", ["/FI", "IMAGENAME eq node.exe", "/FO", "CSV", "/NH"], { encoding: "utf8" });
      return text.split(/\r?\n/).filter((line) => line.startsWith('"node.exe"')).length;
    }
    const text = execFileSync("ps", ["-A", "-o", "comm="], { encoding: "utf8" });
    return text.split("\n").filter((line) => line.trim() === "node").length;
  } catch {
    return null;
  }
}

function fieldBytes(field: Float64Array): Uint8Array {
  return new Uint8Array(field.buffer, field.byteOffset, field.byteLength);
}

function readField(path: string, expectedSha256: string): Float64Array {
  const bytes = readFileSync(path);
  if (sha256(bytes) !== expectedSha256) throw new Error(`field ${path} does not match its recorded SHA-256`);
  return new Float64Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
}

// ---------------------------------------------------------------------------------------------
// inputs (item 10 step 1)

function extractMembers(tar: string, archive: string, destination: string, members: readonly string[]): void {
  mkdirSync(destination, { recursive: true });
  // --force-local: a path with a drive letter names a local archive, never a remote host.
  execFileSync(tar, ["--force-local", "-x", "-z", "-f", archive.replace(/\\/g, "/"), "--", ...members], {
    cwd: destination,
    stdio: "inherit",
  });
}

function runInputs(args: readonly string[]): void {
  const fw26Directory = resolve(requiredOption(args, "--fw26"));
  const ex18Directory = resolve(requiredOption(args, "--ex18"));
  const tar = requiredOption(args, "--tar");
  const out = resolve(requiredOption(args, "--out"));
  if (existsSync(out) && readdirSync(out).length > 0) throw new Error(`--out ${out} must be absent or empty`);
  mkdirSync(out, { recursive: true });
  const version = execFileSync(tar, ["--version"], { encoding: "utf8" }).split(/\r?\n/)[0].trim();
  if (version !== REQUIRED_TAR_VERSION) throw new Error(`--tar is ${version}, not ${REQUIRED_TAR_VERSION} (item 10)`);
  const problems: string[] = [];

  // fw26: each (ii) and (iii) row's events, spec.json and pause state.
  const fw26IndexBytes = readFileSync(join(fw26Directory, `${FW26_ARCHIVE_LABEL}-archive.json`));
  const fw26Index = parseMemberIndex(fw26IndexBytes.toString("utf8"), FW26_ARCHIVE_LABEL);
  const fw26Paths = FW26_ROWS.flatMap((row) => Object.values(fw26Members(row)));
  const fw26Entries = fw26Paths.map((path) => requireMember(fw26Index, path));
  extractMembers(tar, join(fw26Directory, fw26Index.archive), join(out, "fw26"), fw26Paths);
  const fw26Extracted = fw26Entries.map((entry) => {
    const file = `fw26/${entry.path}`;
    const bytes = readFileSync(join(out, file));
    const observed = { bytes: bytes.length, sha256: sha256(bytes) };
    problems.push(...extractedProblems(entry, observed));
    return { path: entry.path, ...observed, file };
  });
  const rows = FW26_ROWS.map((row) => {
    const members = fw26Members(row);
    const cycles = parseEventLines(readFileSync(join(out, "fw26", members.events), "utf8"), row.id, fw26Seed().length);
    const spec = readJson(join(out, "fw26", members.spec)) as Record<string, unknown>;
    return { row, cycles, derived: fw26RowInputs(row, cycles, spec, fw26RosterRow(row.tag), { ...DISCOVERY_FIXED }) };
  });
  const c00625 = rows.find((entry) => entry.row.tag === "c00625")!;
  const reference = (readJson(FW26_COMPARISONS) as {
    historicalReference: { orderedNineNonemptyPostSwitchBatches: number[][]; candidateSiteGroups: { lateral24: number[] } };
  }).historicalReference;
  const cutoff = 4.375;
  const batchCheck = c00625BatchCheck(
    switchAndBatches(c00625.cycles, cutoff).postSwitch,
    reference.orderedNineNonemptyPostSwitchBatches,
    reference.candidateSiteGroups.lateral24,
  );
  const mapping = holeFillMapping(c00625.cycles, fw26Seed(), fw26Dims(), cutoff);
  problems.push(...receiptProblems(rows.map((entry) => entry.derived), batchCheck));

  // ex18: the three failure checkpoints the diagnosis names.
  const diagnosis = parseDiagnosis(readFileSync(EX18_DIAGNOSIS, "utf8"));
  const ex18IndexBytes = readFileSync(join(ex18Directory, `${EX18_ARCHIVE_LABEL}-archive.json`));
  const ex18Index = parseMemberIndex(ex18IndexBytes.toString("utf8"), EX18_ARCHIVE_LABEL);
  const ex18Paths = diagnosis.flatMap((entry) => {
    const members = ex18Members(ex18Row(entry.tag), entry.uuid);
    return [members.manifest, members.solver];
  });
  const ex18Entries = ex18Paths.map((path) => requireMember(ex18Index, path));
  extractMembers(tar, join(ex18Directory, ex18Index.archive), join(out, "ex18"), ex18Paths);
  const ex18Extracted = ex18Entries.map((entry) => {
    const file = `ex18/${entry.path}`;
    const bytes = readFileSync(join(out, file));
    const observed = { bytes: bytes.length, sha256: sha256(bytes) };
    problems.push(...extractedProblems(entry, observed));
    return { path: entry.path, ...observed, file };
  });
  const checkpoints = diagnosis.map((entry) => {
    const members = ex18Members(ex18Row(entry.tag), entry.uuid);
    const solver = ex18Extracted.find((member) => member.path === members.solver)!;
    const manifest = ex18Extracted.find((member) => member.path === members.manifest)!;
    const found = checkpointProblems(entry, solver, manifest.sha256);
    problems.push(...found);
    return { ...entry, matchesDiagnosis: found.length === 0 };
  });

  const receipt: InputsReceipt = {
    schema: INPUTS_SCHEMA,
    label: ORACLE_MODES_LABEL,
    tar: { path: tar, version },
    fw26: {
      memberIndexSha256: sha256(fw26IndexBytes),
      members: fw26Extracted,
      rows: rows.map((entry) => entry.derived),
      c00625BatchCheck: batchCheck,
      f31Mapping: mapping,
    },
    ex18: { memberIndexSha256: sha256(ex18IndexBytes), members: ex18Extracted, checkpoints },
    problems,
    passed: problems.length === 0,
    command: commandLine("verification/oracle-modes/main.ts", ["inputs", ...args]),
  };
  writeNew(join(out, "inputs.json"), `${JSON.stringify(receipt, null, 1)}\n`);
  for (const entry of rows) {
    const derived = entry.derived;
    process.stdout.write(
      `${derived.id}: S ${derived.pauseTick}, U1 ${derived.u1} (expected ${derived.u1Expected}), U2 ${derived.u2}, ` +
        `switch cycle ${derived.switchCycle} at ${derived.switchSeconds} s\n`,
    );
  }
  process.stdout.write(
    `c00625 batch check: ${batchCheck.passed ? "passed" : "FAILED"} (sizes ${batchCheck.ninePostSwitchBatchSizes.join(", ")})\n` +
      `F31 hole-fill mapping: ${mapping.moves.length} cells moved` +
      (mapping.moves.length === 0 ? "; the batches stand\n" : `: ${mapping.moves.map((move) => `${move.cell} ${move.fromCycle}->${move.toCycle}`).join(", ")}\n`) +
      `inputs: ${problems.length === 0 ? "passed" : `${problems.length} problems: ${problems.join("; ")}`}\n`,
  );
  if (problems.length > 0) process.exitCode = 1;
}

function readInputs(directory: string): InputsReceipt {
  const receipt = readJson(join(directory, "inputs.json")) as InputsReceipt;
  if (receipt.schema !== INPUTS_SCHEMA) throw new Error(`${directory} holds no inputs receipt`);
  return receipt;
}

/** An extracted member's bytes, checked against the digest the receipt recorded for it. */
function inputMember(directory: string, receipt: InputsReceipt, collection: "fw26" | "ex18", path: string): Buffer {
  const member = receipt[collection].members.find((entry) => entry.path === path);
  if (member === undefined) throw new Error(`the inputs receipt has no ${collection} member ${path}`);
  const bytes = readFileSync(join(directory, member.file));
  if (sha256(bytes) !== member.sha256) throw new Error(`${member.file} no longer matches its receipt`);
  return bytes;
}

function archivedCycles(directory: string, receipt: InputsReceipt, tag: (typeof FW26_ROWS)[number]["tag"]): ArchivedCycle[] {
  const row = fw26Row(tag);
  const text = inputMember(directory, receipt, "fw26", fw26Members(row).events).toString("utf8");
  return parseEventLines(text, row.id, fw26Seed().length);
}

// ---------------------------------------------------------------------------------------------
// mutant (R-M)

function runMutant(args: readonly string[]): void {
  const name = args[0];
  if (!isMutationName(name)) throw new Error(`mutant needs one of ${Object.keys(MUTATIONS).join(", ")}`);
  const out = resolve(requiredOption(args, "--out"));
  const target = join(out, name, "solver-cpu", "src");
  if (existsSync(join(out, name))) throw new Error(`refusing to overwrite ${join(out, name)}`);
  const sources = new Map<string, string>();
  for (const file of readdirSync(SOLVER_SOURCES).sort()) {
    if (file.endsWith(".ts")) sources.set(file, readFileSync(join(SOLVER_SOURCES, file), "utf8"));
  }
  const mutated = applyMutation(name, sources);
  mkdirSync(target, { recursive: true });
  const files = [...sources.keys()].map((file) => {
    const before = Buffer.from(sources.get(file)!, "utf8");
    const after = Buffer.from(mutated.get(file)!, "utf8");
    writeFileSync(join(target, file), after, { flag: "wx" });
    return { path: `solver-cpu/src/${file}`, sha256Before: sha256(before), sha256After: sha256(after) };
  });
  const stamp: MutationStamp = { name, files };
  writeNew(
    join(out, name, "mutation.json"),
    `${JSON.stringify({ schema: "phase10-oracle-modes-mutant-v1", label: ORACLE_MODES_LABEL, definition: MUTATIONS[name], ...stamp }, null, 1)}\n`,
  );
  const changed = files.filter((file) => file.sha256Before !== file.sha256After).map((file) => file.path);
  process.stdout.write(`mutant ${name}: ${files.length} files copied, changed ${changed.join(", ")}\n`);
}

type SolverClass = typeof LKSolver;

/** Each tracked solver-cpu/src .ts file's current SHA-256, by file name. */
function trackedSolverDigests(): Map<string, string> {
  const digests = new Map<string, string>();
  for (const file of readdirSync(SOLVER_SOURCES).sort()) {
    if (file.endsWith(".ts")) digests.set(file, sha256(readFileSync(join(SOLVER_SOURCES, file))));
  }
  return digests;
}

/**
 * The solver class a run uses: the tracked one, or a mutant copy whose bytes match its stamp and
 * whose sources before mutation are the tracked ones now (D9); a stale mutant is refused by name.
 */
async function solverClassFor(mutation: MutationName | null, mutantsDirectory: string): Promise<{ solverClass: SolverClass; stamp: MutationStamp | null }> {
  if (mutation === null) return { solverClass: LKSolver, stamp: null };
  const directory = resolve(mutantsDirectory, mutation);
  const recorded = readJson(join(directory, "mutation.json")) as MutationStamp & { schema: string };
  if (recorded.name !== mutation) throw new Error(`${directory} holds mutant ${recorded.name}`);
  const stale = staleMutantProblems(recorded.files, trackedSolverDigests());
  if (stale.length > 0) {
    throw new Error(
      `mutant ${mutation} in ${directory} is stale: ${stale.join("; ")}. Remove it and make it again with ` +
        `main.ts mutant ${mutation} (R-M)`,
    );
  }
  for (const file of recorded.files) {
    const path = join(directory, "solver-cpu", "src", file.path.replace(/^solver-cpu\/src\//, ""));
    if (sha256(readFileSync(path)) !== file.sha256After) throw new Error(`mutant file ${path} changed since it was written`);
  }
  const module = (await import(pathToFileURL(join(directory, "solver-cpu", "src", "lk-solver.ts")).href)) as { LKSolver: SolverClass };
  return { solverClass: module.LKSolver, stamp: { name: recorded.name, files: recorded.files } };
}

// ---------------------------------------------------------------------------------------------
// run, cost and check-construction

interface BuiltRun {
  readonly solver: LKSolver;
  readonly stopRule: StopRule;
  readonly ivCell: number | null;
}

function rosterRow(path: string, id: string, nested: boolean): Record<string, unknown> {
  const roster = readJson(path) as { rows: Record<string, unknown>[] };
  const found = roster.rows.map((row) => (nested ? (row.row as Record<string, unknown>) : row)).find((row) => row.id === id);
  if (found === undefined) throw new Error(`${path} has no row ${id}`);
  return found;
}

function finishedRecord(runs: string, id: string): TrajectoryRecord {
  const path = join(runs, `${id}.json`);
  if (!existsSync(path)) throw new Error(`run ${id} must finish first (${path})`);
  return validateRecord(readJson(path), `record ${id}`);
}

/**
 * "(iii) does not start" unless the construction check reproduced the archive bit for bit (item 6
 * (iii); D2): `<check>/construction.json` must exist and hold a record that, recomputed against the
 * c00625 archive the inputs receipt pins, passes the check, stop rule and coverage included (D3).
 * Throws by name otherwise. Every (iii) run and cost calls it, and the iii roster before it launches.
 */
export function requireConstruction(checkDirectory: string, inputsDirectory: string): void {
  const inputsPath = join(resolve(inputsDirectory), "inputs.json");
  if (!existsSync(inputsPath)) throw new Error(`(iii) does not start: there is no inputs receipt at ${inputsPath}`);
  const receipt = readInputs(resolve(inputsDirectory));
  const path = join(resolve(checkDirectory), "construction.json");
  const value = existsSync(path) ? (readJson(path) as { record?: unknown }) : null;
  assertConstructionPassed(value === null ? null : (value.record ?? null), archivedCycles(resolve(inputsDirectory), receipt, "c00625"), path);
}

/** requireConstruction with the receipt in the `check` directory beside a runs directory (the iii roster). */
export function requireConstructionBeside(runs: string, inputsDirectory: string): void {
  requireConstruction(join(dirname(resolve(runs)), "check"), inputsDirectory);
}

function buildRun(
  spec: RunSpec,
  solverClass: SolverClass,
  runs: string,
  args: readonly string[],
): BuiltRun {
  switch (spec.test) {
    case "i": {
      const solver = new solverClass(testIOptions(spec));
      if (spec.cflFill !== null) {
        const event = finishedRecord(runs, spec.eventRunId);
        return { solver, stopRule: { kind: "default-time", untilSeconds: defaultStopSeconds(event) }, ivCell: null };
      }
      if (spec.mutation !== null) {
        const event = finishedRecord(runs, spec.eventRunId);
        if (event.stopRule.kind !== "groups") throw new Error(`${event.id} has no group stop rule`);
        if (option(args, "--n") !== undefined) throw new Error("a mutation run takes N from its unmutated event run");
        return { solver, stopRule: { kind: "groups", groups: event.stopRule.groups }, ivCell: null };
      }
      const nText = option(args, "--n");
      const n = nText === undefined ? TEST_I_REGISTERED_N : positiveInteger(nText, "--n");
      return { solver, stopRule: { kind: "groups", groups: n }, ivCell: null };
    }
    case "ii": {
      const inputsDirectory = resolve(requiredOption(args, "--inputs"));
      const receipt = readInputs(inputsDirectory);
      const row = fw26Row(spec.row);
      const derived = receipt.fw26.rows.find((entry) => entry.tag === spec.row);
      if (derived === undefined) throw new Error(`the inputs receipt lacks row ${spec.row}`);
      const bytes = inputMember(inputsDirectory, receipt, "fw26", fw26Members(row).solver);
      const decoded = decodeArchivedCheckpoint(new Uint8Array(bytes), row.pauseTick);
      const solver = spec.restoreModes === null ? solverClass.restoreDiscovery(decoded) : solverClass.restoreDiscovery(decoded, spec.restoreModes);
      const problems = controlProblems(solver, fw26ExpectedControls(rosterRow(FW26_ROSTER, row.id, true)));
      if (problems.length > 0) throw new Error(`restored ${row.id} disagrees with the roster: ${problems.join("; ")}`);
      return { solver, stopRule: { kind: "through-tick", tick: derived.u2 + 1 }, ivCell: null };
    }
    case "iii": {
      const solver = new solverClass(testIIIOptions(spec));
      let union: readonly number[] | null = null;
      if (spec.matchedRow === null) union = readInputs(resolve(requiredOption(args, "--inputs"))).fw26.f31Mapping.union;
      return {
        solver,
        stopRule: {
          kind: "post-switch-groups",
          cutoffSeconds: spec.cutoffSeconds,
          groups: TEST_III_POST_SWITCH_GROUPS,
          union,
          maximumExtraGroups: F31_MAXIMUM_EXTRA_GROUPS,
        },
        ivCell: null,
      };
    }
    case "iv": {
      const inputsDirectory = resolve(requiredOption(args, "--inputs"));
      const receipt = readInputs(inputsDirectory);
      const row = ex18Row(spec.row);
      const checkpoint = receipt.ex18.checkpoints.find((entry) => entry.tag === spec.row);
      if (checkpoint === undefined || !checkpoint.matchesDiagnosis) throw new Error(`the inputs receipt has no verified checkpoint for ${row.rowId}`);
      const bytes = inputMember(inputsDirectory, receipt, "ex18", ex18Members(row, checkpoint.uuid).solver);
      const decoded = decodeArchivedCheckpoint(new Uint8Array(bytes), row.tick);
      const solver = spec.restoreModes === null ? solverClass.restoreDiscovery(decoded) : solverClass.restoreDiscovery(decoded, spec.restoreModes);
      const problems = controlProblems(solver, ex18ExpectedControls(rosterRow(EX18_ROSTER, row.rowId, false)));
      if (problems.length > 0) throw new Error(`restored ${row.rowId} disagrees with the roster: ${problems.join("; ")}`);
      return { solver, stopRule: { kind: "cycles", count: spec.option === "on" ? TEST_IV_ON_CYCLES : 1 }, ivCell: row.cell };
    }
  }
}

async function runRun(args: readonly string[]): Promise<void> {
  const id = args[0];
  if (id === undefined) throw new Error("run needs a run id");
  const spec = runSpec(id);
  const mutation = checkMutationFlag(spec, option(args, "--mutation"));
  const runs = resolve(requiredOption(args, "--out"));
  if (spec.test === "iii") requireConstruction(option(args, "--check") ?? join(dirname(runs), "check"), requiredOption(args, "--inputs"));
  mkdirSync(runs, { recursive: true });
  const recordPath = join(runs, `${id}.json`);
  if (existsSync(recordPath)) throw new Error(`refusing to overwrite ${recordPath}`);
  const release = acquireLock(join(runs, `${id}.lock`));
  try {
    const partial = join(runs, `${id}.partial`);
    const final = join(runs, id);
    // A run interrupted before its record restarts from its start (item 10).
    for (const stale of [partial, final]) if (existsSync(stale)) rmSync(stale, { recursive: true, force: true });
    const { solverClass, stamp } = await solverClassFor(mutation, option(args, "--mutants") ?? DEFAULT_MUTANTS);
    const built = buildRun(spec, solverClass, runs, args);
    const wallCapText = option(args, "--wall-cap-hours");
    const wallCapHours = wallCapText === undefined ? undefined : Number(wallCapText);
    if (wallCapHours !== undefined && !(wallCapHours > 0 && wallCapHours <= 24)) throw new Error("--wall-cap-hours must lie in (0, 24]");
    if (spec.test === "iii" && wallCapHours === undefined) throw new Error("(iii) runs need --wall-cap-hours (item 9)");
    const startedAt = new Date().toISOString();
    const nodeProcessesAtStart = nodeProcessCount();
    const began = Date.now();
    if (spec.fields !== "none") mkdirSync(partial, { recursive: true });
    const record = runTrajectory(built.solver, {
      id,
      test: spec.test,
      mutation: stamp,
      stopRule: built.stopRule,
      fields: spec.fields,
      storeField: (tick: number, field: Float64Array): FieldReference => {
        const bytes = fieldBytes(field);
        const name = `field-tick-${tick}.f64`;
        writeFileSync(join(partial, name), bytes, { flag: "wx" });
        return { file: `${id}/${name}`, sha256: sha256(bytes) };
      },
      ...(wallCapHours === undefined ? {} : { wallCapMilliseconds: wallCapHours * 3_600_000 }),
      ...(built.ivCell === null ? {} : { ivChecks: { cell: built.ivCell, demandParamSet: "M1_NO_DIP_ABLATION" as const } }),
      onUpdate: (update) => {
        if (update.attached.length > 0 || update.tick % 100 === 0) {
          process.stdout.write(
            `${id}: tick ${update.tick} t ${update.simTimeSeconds} sweeps ${update.relaxation.sweeps} ` +
              `attached ${update.attached.length} (${update.updateKind ?? "none"})\n`,
          );
        }
      },
    });
    const finished: TrajectoryRecord = {
      ...record,
      run: {
        command: commandLine("verification/oracle-modes/main.ts", ["run", ...args]),
        node: process.version,
        v8: process.versions.v8,
        startedAt,
        finishedAt: new Date().toISOString(),
        wallSeconds: (Date.now() - began) / 1000,
        nodeProcessesAtStart,
        nodeProcessesAtEnd: nodeProcessCount(),
      },
    };
    if (spec.fields !== "none") renameSync(partial, final);
    writeNew(recordPath, `${JSON.stringify(finished)}\n`);
    process.stdout.write(`${id}: ${finished.updates.length} updates, stopped by ${finished.stop.reason}${finished.stop.error === null ? "" : ` (${finished.stop.error})`}\n`);
  } finally {
    release();
  }
}

async function runCost(args: readonly string[]): Promise<void> {
  const id = args[0];
  if (id === undefined) throw new Error("cost needs a run id");
  const spec = runSpec(id);
  if (spec.mutation !== null || (spec.test !== "i" && spec.test !== "iii")) throw new Error("cost takes an unmutated (i) or (iii) run");
  const groups = positiveInteger(requiredOption(args, "--groups"), "--groups");
  const out = resolve(requiredOption(args, "--out"));
  if (spec.test === "iii") {
    requireConstruction(option(args, "--check") ?? join(dirname(out), "check"), option(args, "--inputs") ?? join(dirname(out), "inputs"));
  }
  mkdirSync(out, { recursive: true });
  const path = join(out, `${id}.cost.json`);
  if (existsSync(path)) throw new Error(`refusing to overwrite ${path}`);
  const solver = new LKSolver(spec.test === "i" ? testIOptions(spec) : testIIIOptions(spec));
  const began = Date.now();
  const record = runTrajectory(solver, { id, test: "cost", mutation: null, stopRule: { kind: "groups", groups }, fields: "none" });
  const wallSeconds = (Date.now() - began) / 1000;
  const n = TEST_I_REGISTERED_N;
  const isDefault = spec.test === "i" && spec.cflFill !== null;
  // Wall time only, never a criterion (item 9): linear in groups to N, a default also to 1.5 T_N.
  const projection = {
    groups,
    wallSeconds,
    perGroupWallSeconds: wallSeconds / groups,
    projectedWallSecondsToNGroups: (wallSeconds * n) / groups,
    ...(isDefault ? { projectedWallSecondsTo1p5TN: (wallSeconds * 1.5 * n) / groups } : {}),
    n,
  };
  writeNew(
    path,
    `${JSON.stringify({ projection, record: { ...record, run: { command: commandLine("verification/oracle-modes/main.ts", ["cost", ...args]), node: process.version } } })}\n`,
  );
  process.stdout.write(`${id}: ${groups} groups in ${wallSeconds.toFixed(1)} s; projection ${JSON.stringify(projection)}\n`);
}

function runCheckConstruction(args: readonly string[]): void {
  const inputsDirectory = resolve(requiredOption(args, "--inputs"));
  const out = resolve(requiredOption(args, "--out"));
  mkdirSync(out, { recursive: true });
  const path = join(out, "construction.json");
  if (existsSync(path)) throw new Error(`refusing to overwrite ${path}`);
  const receipt = readInputs(inputsDirectory);
  const row = fw26Row("c00625");
  const spec = readJson(join(inputsDirectory, "fw26", fw26Members(row).spec)) as Record<string, unknown>;
  if (canonicalJson(spec.row) !== canonicalJson(fw26RosterRow("c00625")) || canonicalJson(spec.fixed) !== canonicalJson({ ...DISCOVERY_FIXED })) {
    throw new Error("the archived spec.json differs from the harness's restated options: (iii) does not start");
  }
  const cycles = archivedCycles(inputsDirectory, receipt, "c00625");
  const through = constructionThrough(cycles);
  const solver = new LKSolver(fw26SolverOptions("c00625"));
  const began = Date.now();
  const record = runTrajectory(solver, {
    id: "construction-c00625",
    test: "construction",
    mutation: null,
    stopRule: { kind: "through-tick", tick: through },
    fields: "none",
  });
  // Recomputed by the same rule the (iii) runs and the table apply: stop rule, cycles 1 to
  // `through` each once, every cycle bit for bit (D3). A matching prefix is not a pass.
  const result = constructionCheck(record, cycles);
  const finished = {
    ...record,
    run: {
      command: commandLine("verification/oracle-modes/main.ts", ["check-construction", ...args]),
      node: process.version,
      wallSeconds: (Date.now() - began) / 1000,
    },
  };
  writeNew(path, `${JSON.stringify({ record: finished, result })}\n`);
  process.stdout.write(
    `construction check through cycle ${through}: ` +
      `${result.passed ? "reproduces the archive bit for bit" : `FAILED: ${result.problems.join("; ")}; (iii) does not start`}\n`,
  );
  if (!result.passed) process.exitCode = 1;
}

// ---------------------------------------------------------------------------------------------
// table

function runTable(args: readonly string[]): void {
  const runs = resolve(requiredOption(args, "--runs"));
  const inputsDirectory = resolve(requiredOption(args, "--inputs"));
  const kTable = resolve(requiredOption(args, "--k-table"));
  const out = resolve(requiredOption(args, "--out"));
  const check = resolve(option(args, "--check") ?? join(dirname(runs), "check"));
  if (existsSync(out)) throw new Error(`refusing to overwrite ${out}`);
  const records = new Map<string, TrajectoryRecord>();
  for (const name of readdirSync(runs)) {
    if (!name.endsWith(".json")) continue;
    const value = readJson(join(runs, name)) as TrajectoryRecord;
    records.set(name.slice(0, -".json".length), value);
  }
  const inputs = existsSync(join(inputsDirectory, "inputs.json")) ? readInputs(inputsDirectory) : null;
  const archives: Partial<Record<(typeof FW26_ROWS)[number]["tag"], ArchivedCycle[]>> = {};
  if (inputs !== null) for (const row of FW26_ROWS) archives[row.tag] = archivedCycles(inputsDirectory, inputs, row.tag);
  const constructionPath = join(check, "construction.json");
  const construction = existsSync(constructionPath) ? (readJson(constructionPath) as { record: TrajectoryRecord }).record : null;
  const readRows = (directory: string): Map<string, Record<string, unknown>> => {
    const rows = new Map<string, Record<string, unknown>>();
    for (const name of readdirSync(directory).sort()) {
      if (name.endsWith(".lattice.json")) rows.set(name.slice(0, -".lattice.json".length), readJson(join(directory, name)) as Record<string, unknown>);
    }
    return rows;
  };
  const rerunTablePath = join(kTable, "table.json");
  const knownAnswer = existsSync(kTable)
    ? {
        rerunRows: readRows(kTable),
        committedRows: readRows(KNOWN_ANSWER_ROWS),
        rerunTable: existsSync(rerunTablePath) ? (readJson(rerunTablePath) as Record<string, unknown>) : null,
        committedTable: readJson(KNOWN_ANSWER_TABLE) as Record<string, unknown>,
      }
    : null;
  const fieldLoader: FieldLoader = (_runId, reference) => readField(join(runs, reference.file), reference.sha256);
  const table = assembleOracleModesTable({ records, inputs, archives, construction, knownAnswer, fieldLoader });
  writeNew(out, `${JSON.stringify(table, null, 1)}\n`);
  const g3 = table.testII.g3;
  const c00625 = table.testIII.c00625Passed;
  process.stdout.write(
    `table: (i) at N ${table.testI.n} ${table.testI.passed ? "passed" : "not met"}; (ii) ${table.testII.passed ? "passed" : "not met"}, ` +
      `G3 ${g3.computed ? `${g3.wallRatio} (${g3.reading})` : g3.reason}; ` +
      `(iii) c00625 ${c00625 === "not-evaluated" ? `not evaluated (${table.testIII.reason})` : c00625 ? "matched" : "not matched"}; ` +
      `(iv) ${table.testIV.passed ? "passed" : "not met"}\n` +
      table.forecasts.map((mark) => `  ${mark.id}: ${mark.outcome} (${mark.detail})\n`).join(""),
  );
}

// ---------------------------------------------------------------------------------------------
// The roster's processes (run-roster.ts plans them; their I/O is here).

/** Whether run `id` has its finished record in the runs directory `out`. */
export function recordExists(out: string, id: string): boolean {
  return existsSync(join(resolve(out), `${id}.json`));
}

/** One process a roster started, as its summary records it. */
interface RosterRunEntry {
  readonly id: string;
  readonly startedAt: string;
  /** Roster processes running once this one had started, itself included. */
  readonly runningAtStart: number;
  finishedAt: string | null;
  exit: number | null;
  signal: string | null;
}

/**
 * Launch a roster plan: at most `concurrency` single-threaded `run` processes, a task starting
 * once every run it depends on has its record. Each task's output, errors and exit code go to
 * their own files under <out>/logs. Finished runs are not in the plan. When the roster ends, a
 * summary beside those logs, <out>/logs/roster-<set>-<start time>.json, records its command, the
 * ids it started with their start and end times, exits and processes running at each start, and its
 * peak concurrency, so the results page can cite actual concurrency (item 9; D11). `rosterArgs` are
 * the roster command's arguments.
 */
export function launchRoster(plan: RosterPlan, rosterArgs: readonly string[]): void {
  const logs = join(resolve(plan.out), "logs");
  mkdirSync(logs, { recursive: true });
  const finished = (id: string): boolean => recordExists(plan.out, id);
  const pending = [...plan.tasks];
  const failures: string[] = [];
  const skipped: string[] = [];
  let running = 0;
  let peak = 0;
  const began = new Date();
  const summaryPath = join(logs, `roster-${plan.set}-${began.toISOString().replace(/[:.]/g, "-")}.json`);
  const started: RosterRunEntry[] = [];
  const finish = (): void => {
    const ended = new Date();
    const wallSeconds = (ended.getTime() - began.getTime()) / 1000;
    writeNew(
      summaryPath,
      `${JSON.stringify(
        {
          schema: "phase10-oracle-modes-roster-v1",
          label: ORACLE_MODES_LABEL,
          set: plan.set,
          command: commandLine("verification/oracle-modes/run-roster.ts", rosterArgs),
          node: process.version,
          concurrencyLimit: plan.concurrency,
          peakConcurrency: peak,
          startedAt: began.toISOString(),
          finishedAt: ended.toISOString(),
          wallSeconds,
          runs: started,
          failed: failures,
          skipped,
        },
        null,
        1,
      )}\n`,
    );
    process.stdout.write(
      `roster (${plan.set}): ${plan.tasks.length} tasks, peak concurrency ${peak}, ${failures.length} failed, ` +
        `${skipped.length} skipped, ${wallSeconds.toFixed(0)} s wall; summary ${summaryPath}\n`,
    );
    if (failures.length > 0) process.stdout.write(`failed: ${failures.join(", ")}\n`);
    if (skipped.length > 0) process.stdout.write(`skipped (a run they depend on has no record): ${skipped.join(", ")}\n`);
    if (failures.length > 0 || skipped.length > 0) process.exitCode = 1;
  };
  const launch = (): void => {
    for (let at = 0; at < pending.length && running < plan.concurrency; ) {
      const task = pending[at];
      if (!task.dependsOn.every(finished)) {
        at++;
        continue;
      }
      pending.splice(at, 1);
      const out = openSync(join(logs, `${task.id}.log`), "a");
      const err = openSync(join(logs, `${task.id}.err`), "a");
      const startedAt = new Date();
      const child = spawn(process.execPath, task.args, { stdio: ["ignore", out, err] });
      running++;
      if (running > peak) peak = running;
      const entry: RosterRunEntry = { id: task.id, startedAt: startedAt.toISOString(), runningAtStart: running, finishedAt: null, exit: null, signal: null };
      started.push(entry);
      child.on("exit", (code, signal) => {
        closeSync(out);
        closeSync(err);
        writeFileSync(join(logs, `${task.id}.exit`), `${String(code)}\n`);
        if (code !== 0) failures.push(task.id);
        running--;
        entry.finishedAt = new Date().toISOString();
        entry.exit = code;
        entry.signal = signal;
        process.stdout.write(`${task.id}: exit ${String(code)} after ${((Date.now() - startedAt.getTime()) / 1000).toFixed(0)} s (${running} running)\n`);
        launch();
      });
    }
    if (running === 0) {
      // Whatever is still pending waits on a run that did not produce a record.
      skipped.push(...pending.splice(0).map((task) => task.id));
      finish();
    }
  };
  launch();
}

export async function oracleModesCli(argv: readonly string[]): Promise<void> {
  const [command, ...rest] = argv;
  switch (command) {
    case "inputs":
      runInputs(rest);
      return;
    case "mutant":
      runMutant(rest);
      return;
    case "cost":
      await runCost(rest);
      return;
    case "check-construction":
      runCheckConstruction(rest);
      return;
    case "run":
      await runRun(rest);
      return;
    case "table":
      runTable(rest);
      return;
    default:
      throw new Error(
        "usage: main.ts inputs --fw26 <dir> --ex18 <dir> --tar <path> --out <dir> | mutant <name> --out <dir> | " +
          "cost <run> --groups <k> --out <dir> [--inputs <dir>] [--check <dir>] | check-construction --inputs <dir> --out <dir> | " +
          "run <run> --out <runs> [--inputs <dir>] [--n <N>] [--mutation <name>] [--wall-cap-hours <h>] [--check <dir>] | " +
          "table --runs <dir> --inputs <dir> --k-table <dir> --out <file> [--check <dir>]",
      );
  }
}

if (isCliEntry(import.meta.url)) {
  try {
    await oracleModesCli(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}

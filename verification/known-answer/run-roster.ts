// Numerics verification only (decision 0063 item 4): launch the registered rows as separate
// single-threaded processes, largest first, a fixed number at a time. Each row's output and exit
// code go to their own files; finished rows are skipped, and an interrupted lattice row resumes
// from its saved field because the row command itself resumes.
//
//   node verification/known-answer/run-roster.ts --out <dir> [--concurrency <n>] [--policy <name>] [--zero-crossing complete]
//
// The exact per-row commands are the ones main.ts documents; this file only schedules them.
// Without --policy it schedules the registered aggregate-hv-g1h1-v6 rows and their references, as
// it always did. With another admitted policy it schedules lattice rows only: references do not
// depend on the surface policy and the table step reads the committed ones (WP1b protocol). With
// --zero-crossing complete (WP3 protocol item 5) it likewise schedules lattice rows only, each with
// the flag, since no reference depends on the option.
//
// The plan is computed by the pure functions below, which a test can import; the processes are
// started, with their Node modules loaded, only when this file runs as a command.

import { KNOWN_ANSWER_CASES } from "./cases.ts";
import {
  assertZeroCrossingAdmitted,
  isKnownAnswerPolicy,
  KNOWN_ANSWER_DEFAULT_POLICY,
  KNOWN_ANSWER_DEFAULT_ZERO_CROSSING,
  KNOWN_ANSWER_POLICIES,
  type KnownAnswerPolicy,
  type KnownAnswerZeroCrossing,
} from "./static-solve.ts";

export interface Task {
  readonly kind: "lattice" | "reference";
  readonly id: string;
  readonly weight: number;
}

export interface RosterOptions {
  readonly outputDirectory: string;
  readonly concurrency: number;
  readonly policy: KnownAnswerPolicy;
  readonly zeroCrossing: KnownAnswerZeroCrossing;
}

function option(argv: readonly string[], name: string): string | undefined {
  const position = argv.indexOf(name);
  return position === -1 ? undefined : argv[position + 1];
}

/** The roster's options from its arguments (everything after the script path). */
export function rosterOptions(argv: readonly string[]): RosterOptions {
  const outputDirectory = option(argv, "--out");
  if (outputDirectory === undefined) throw new Error("--out is required");
  const concurrency = Number(option(argv, "--concurrency") ?? "8");
  if (!Number.isSafeInteger(concurrency) || concurrency <= 0) throw new Error("--concurrency must be a positive integer");
  const policy = option(argv, "--policy") ?? KNOWN_ANSWER_DEFAULT_POLICY;
  if (!isKnownAnswerPolicy(policy)) {
    throw new Error(`--policy must be one of ${KNOWN_ANSWER_POLICIES.join(", ")}; got ${policy}`);
  }
  const zeroCrossingText = option(argv, "--zero-crossing");
  if (zeroCrossingText !== undefined && zeroCrossingText !== "complete") {
    throw new Error(`--zero-crossing must be complete; got ${zeroCrossingText}`);
  }
  const zeroCrossing = zeroCrossingText ?? KNOWN_ANSWER_DEFAULT_ZERO_CROSSING;
  assertZeroCrossingAdmitted(policy, zeroCrossing);
  return { outputDirectory, concurrency, policy, zeroCrossing };
}

/** References are scheduled only for the registered v6 rows run without the flag. */
export function withReferences(options: RosterOptions): boolean {
  return options.policy === KNOWN_ANSWER_DEFAULT_POLICY && options.zeroCrossing === KNOWN_ANSWER_DEFAULT_ZERO_CROSSING;
}

/** The arguments a lattice command takes beyond its row and output directory. */
export function latticeArguments(options: RosterOptions): string[] {
  return [
    ...(options.policy === KNOWN_ANSWER_DEFAULT_POLICY ? [] : ["--policy", options.policy]),
    ...(options.zeroCrossing === KNOWN_ANSWER_DEFAULT_ZERO_CROSSING ? [] : ["--zero-crossing", options.zeroCrossing]),
  ];
}

/** The tasks left to run, largest first; `finished` names the files already written. */
export function rosterTasks(options: RosterOptions, finished: (file: string) => boolean): Task[] {
  const references = withReferences(options);
  const tasks: Task[] = [];
  for (const row of KNOWN_ANSWER_CASES) {
    const extent = row.domainHalfExtent;
    // Cost of a relaxation grows as cells times sweeps, about extent^5; a reference is cheap.
    if (!finished(`${row.id}.lattice.json`)) {
      tasks.push({ kind: "lattice", id: row.id, weight: extent ** 5 });
    }
    if (references && !finished(`${row.id}.reference.json`)) {
      tasks.push({ kind: "reference", id: row.id, weight: 1 });
    }
  }
  tasks.sort((left, right) => right.weight - left.weight);
  return tasks;
}

/** One task's command after the Node executable. */
export function taskArguments(task: Task, options: RosterOptions): string[] {
  return [
    "verification/known-answer/main.ts",
    task.kind,
    task.id,
    "--out",
    options.outputDirectory,
    ...(task.kind === "lattice" ? latticeArguments(options) : []),
  ];
}

if (import.meta.main) {
  const { spawn } = await import("node:child_process");
  const { closeSync, existsSync, mkdirSync, openSync, writeFileSync } = await import("node:fs");
  const { join, resolve } = await import("node:path");

  const options = rosterOptions(process.argv.slice(2));
  const { concurrency, policy } = options;
  const directory = resolve(options.outputDirectory);
  const logs = join(directory, "logs");
  mkdirSync(logs, { recursive: true });
  const tasks = rosterTasks(options, (file) => existsSync(join(directory, file)));

  const began = Date.now();
  const failures: string[] = [];
  let next = 0;
  let running = 0;
  let peak = 0;

  const finish = (): void => {
    process.stdout.write(
      `roster (${policy}${options.zeroCrossing === "complete" ? ", zero-crossing complete" : ""}): ${tasks.length} tasks, ` +
        `peak concurrency ${peak}, ${failures.length} failed, ${((Date.now() - began) / 1000).toFixed(0)} s wall\n`,
    );
    if (failures.length > 0) {
      process.stdout.write(`failed: ${failures.join(", ")}\n`);
      process.exitCode = 1;
    }
  };

  const launch = (): void => {
    while (running < concurrency && next < tasks.length) {
      const task = tasks[next++];
      const name = `${task.id}.${task.kind}`;
      const out = openSync(join(logs, `${name}.log`), "a");
      const err = openSync(join(logs, `${name}.err`), "a");
      const started = Date.now();
      const child = spawn(process.execPath, taskArguments(task, options), { stdio: ["ignore", out, err] });
      running++;
      if (running > peak) peak = running;
      child.on("exit", (code) => {
        closeSync(out);
        closeSync(err);
        writeFileSync(join(logs, `${name}.exit`), `${String(code)}\n`);
        if (code !== 0) failures.push(name);
        running--;
        process.stdout.write(
          `${name}: exit ${String(code)} after ${((Date.now() - started) / 1000).toFixed(0)} s ` +
            `(${next - running} of ${tasks.length} done, ${running} running)\n`,
        );
        if (next < tasks.length) launch();
        else if (running === 0) finish();
      });
    }
  };

  if (tasks.length === 0) finish();
  else launch();
}

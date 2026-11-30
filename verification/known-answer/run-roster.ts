// Numerics verification only (decision 0063 item 4): launch the registered rows as separate
// single-threaded processes, largest first, a fixed number at a time. Each row's output and exit
// code go to their own files; finished rows are skipped, and an interrupted lattice row resumes
// from its saved field because the row command itself resumes.
//
//   node verification/known-answer/run-roster.ts --out <dir> [--concurrency <n>]
//
// The exact per-row commands are the ones main.ts documents; this file only schedules them.

import { spawn } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { KNOWN_ANSWER_CASES } from "./cases.ts";

interface Task {
  readonly kind: "lattice" | "reference";
  readonly id: string;
  readonly weight: number;
}

function option(name: string): string | undefined {
  const position = process.argv.indexOf(name);
  return position === -1 ? undefined : process.argv[position + 1];
}

const outputDirectory = option("--out");
if (outputDirectory === undefined) throw new Error("--out is required");
const concurrency = Number(option("--concurrency") ?? "8");
if (!Number.isSafeInteger(concurrency) || concurrency <= 0) throw new Error("--concurrency must be a positive integer");
const directory = resolve(outputDirectory);
const logs = join(directory, "logs");
mkdirSync(logs, { recursive: true });

const tasks: Task[] = [];
for (const row of KNOWN_ANSWER_CASES) {
  const extent = row.domainHalfExtent;
  // Cost of a relaxation grows as cells times sweeps, about extent^5; a reference is cheap.
  if (!existsSync(join(directory, `${row.id}.lattice.json`))) {
    tasks.push({ kind: "lattice", id: row.id, weight: extent ** 5 });
  }
  if (!existsSync(join(directory, `${row.id}.reference.json`))) {
    tasks.push({ kind: "reference", id: row.id, weight: 1 });
  }
}
tasks.sort((left, right) => right.weight - left.weight);

const began = Date.now();
const failures: string[] = [];
let next = 0;
let running = 0;
let peak = 0;

function launch(): void {
  while (running < concurrency && next < tasks.length) {
    const task = tasks[next++];
    const name = `${task.id}.${task.kind}`;
    const out = openSync(join(logs, `${name}.log`), "a");
    const err = openSync(join(logs, `${name}.err`), "a");
    const started = Date.now();
    const child = spawn(
      process.execPath,
      ["verification/known-answer/main.ts", task.kind, task.id, "--out", outputDirectory as string],
      { stdio: ["ignore", out, err] },
    );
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
}

function finish(): void {
  process.stdout.write(
    `roster: ${tasks.length} tasks, peak concurrency ${peak}, ${failures.length} failed, ` +
      `${((Date.now() - began) / 1000).toFixed(0)} s wall\n`,
  );
  if (failures.length > 0) {
    process.stdout.write(`failed: ${failures.join(", ")}\n`);
    process.exitCode = 1;
  }
}

if (tasks.length === 0) finish();
else launch();

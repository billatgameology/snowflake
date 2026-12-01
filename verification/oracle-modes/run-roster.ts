// Numerics verification and development evidence (WP3 protocol of docs/plans/
// phase10-two-month-program-nov30.md, items 6, 9 and 10): plan one roster set as separate
// single-threaded `main.ts run` processes, a fixed number at a time.
//
//   node verification/oracle-modes/run-roster.ts --set <i|ii|iii|iv|mutations> --out <runs>
//       [--inputs <dir>] [--concurrency <n>] [--n <N>] [--wall-cap-hours <h>]
//
// A case's event run goes before its defaults, which need its T_N, and a mutated (i) run waits for
// its unmutated event run, whose N it takes. Finished records are never overwritten: a run with a
// record is left out of the plan, and an interrupted one restarts from its start. The iii set does
// not start unless the construction check in the `check` directory beside --out passed (item 6
// (iii)): every `main.ts run` of it refuses otherwise, and the roster refuses before launching any.
// This module only plans; the processes, their logs, exit files and the roster summary are written
// by main.ts, the harness's one file with I/O, which it loads only when run as a command.

import { isRosterSet, rosterSet, type RosterSet, type RunSpec } from "./cases.ts";

export interface RosterArguments {
  readonly set: RosterSet;
  readonly out: string;
  readonly inputs: string | null;
  readonly concurrency: number;
  readonly n: number | null;
  readonly wallCapHours: number | null;
}

export interface RosterTask {
  readonly id: string;
  /** Arguments after the Node executable. */
  readonly args: readonly string[];
  /** Runs whose records must exist before this one starts. */
  readonly dependsOn: readonly string[];
}

export interface RosterPlan {
  readonly set: RosterSet;
  readonly out: string;
  readonly concurrency: number;
  readonly tasks: readonly RosterTask[];
}

function value(argv: readonly string[], name: string): string | null {
  const position = argv.indexOf(name);
  if (position === -1) return null;
  const text = argv[position + 1];
  if (text === undefined || text.startsWith("--")) throw new Error(`${name} needs a value`);
  return text;
}

/** The roster's flags, each checked by name; a flag the set does not take is refused. */
export function parseRosterArguments(argv: readonly string[]): RosterArguments {
  const known = new Set(["--set", "--out", "--inputs", "--concurrency", "--n", "--wall-cap-hours"]);
  for (const argument of argv) {
    if (argument.startsWith("--") && !known.has(argument)) throw new Error(`unknown flag ${argument}`);
  }
  const set = value(argv, "--set");
  if (!isRosterSet(set)) throw new Error("--set must be one of i, ii, iii, iv, mutations");
  const out = value(argv, "--out");
  if (out === null) throw new Error("--out is required");
  const inputs = value(argv, "--inputs");
  if (inputs === null && set !== "i") throw new Error(`--set ${set} needs --inputs`);
  const concurrency = Number(value(argv, "--concurrency") ?? "1");
  if (!Number.isSafeInteger(concurrency) || concurrency <= 0) throw new Error("--concurrency must be a positive integer");
  if (concurrency > 12) throw new Error("--concurrency is at most 12 WP3 processes (item 9)");
  const nText = value(argv, "--n");
  if (nText !== null && set !== "i") throw new Error("--n belongs to --set i; mutation runs take N from their event runs");
  const n = nText === null ? null : Number(nText);
  if (n !== null && (!Number.isSafeInteger(n) || n <= 0)) throw new Error("--n must be a positive integer");
  const capText = value(argv, "--wall-cap-hours");
  if (capText !== null && set !== "iii") throw new Error("--wall-cap-hours belongs to --set iii");
  if (capText === null && set === "iii") throw new Error("--set iii needs --wall-cap-hours (item 9)");
  const wallCapHours = capText === null ? null : Number(capText);
  if (wallCapHours !== null && !(wallCapHours > 0 && wallCapHours <= 24)) throw new Error("--wall-cap-hours must lie in (0, 24]");
  return { set, out, inputs, concurrency, n, wallCapHours };
}

function dependencies(run: RunSpec): string[] {
  if (run.test !== "i") return [];
  return run.id === run.eventRunId ? [] : [run.eventRunId];
}

/** The plan: the set's runs that have no record yet, each with its exact `main.ts run` arguments. */
export function rosterPlan(args: RosterArguments, finished: (id: string) => boolean): RosterPlan {
  const tasks: RosterTask[] = [];
  for (const run of rosterSet(args.set)) {
    if (finished(run.id)) continue;
    const command = ["verification/oracle-modes/main.ts", "run", run.id, "--out", args.out];
    if (args.inputs !== null && run.test !== "i") command.push("--inputs", args.inputs);
    if (args.n !== null && run.test === "i" && run.mutation === null && run.cflFill === null) command.push("--n", String(args.n));
    if (run.mutation !== null) command.push("--mutation", run.mutation);
    if (args.wallCapHours !== null) command.push("--wall-cap-hours", String(args.wallCapHours));
    tasks.push({ id: run.id, args: command, dependsOn: dependencies(run) });
  }
  return { set: args.set, out: args.out, concurrency: args.concurrency, tasks };
}

if (import.meta.main) {
  const { launchRoster, recordExists, requireConstructionBeside } = await import("./main.ts");
  try {
    const argv = process.argv.slice(2);
    const args = parseRosterArguments(argv);
    if (args.set === "iii") requireConstructionBeside(args.out, args.inputs as string);
    const plan = rosterPlan(args, (id) => recordExists(args.out, id));
    process.stdout.write(`roster (${plan.set}): ${plan.tasks.length} runs to start, concurrency ${plan.concurrency}\n`);
    launchRoster(plan, argv);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}

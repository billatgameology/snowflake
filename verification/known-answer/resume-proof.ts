// Numerics verification only (decision 0063 item 4): one real kill and restart of a lattice row.
// The project requires a representative pause and resume before a campaign relies on it. A hooked
// solver refuses every resume export, so the harness saves the vapor field itself; this script
// starts a row, kills the process after its first saved field, starts the same command again and
// compares the finished row with an uninterrupted run of the same row.
//
//   node verification/known-answer/resume-proof.ts <row> --out <proof dir> --compare <dir with the uninterrupted row> [--policy <name>]
//
// --policy is passed through to both runs of the row command; without it the row is the
// registered aggregate-hv-g1h1-v6 row, as before. The proof records the policy both rows name.

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { isKnownAnswerPolicy, KNOWN_ANSWER_DEFAULT_POLICY, KNOWN_ANSWER_POLICIES } from "./static-solve.ts";

const id = process.argv[2];
function option(name: string): string {
  const position = process.argv.indexOf(name);
  const value = position === -1 ? undefined : process.argv[position + 1];
  if (value === undefined) throw new Error(`${name} is required`);
  return value;
}
if (id === undefined) throw new Error("a row id is required");
const outputDirectory = option("--out");
const compareDirectory = resolve(option("--compare"));
const directory = resolve(outputDirectory);
mkdirSync(directory, { recursive: true });
const finalPath = join(directory, `${id}.lattice.json`);
const stagePath = join(directory, `${id}.stage.json`);
const proofPath = join(directory, `${id}.resume-proof.json`);
if (existsSync(finalPath) || existsSync(proofPath)) throw new Error("proof directory already holds this row");
const policyPosition = process.argv.indexOf("--policy");
const policy = policyPosition === -1 ? KNOWN_ANSWER_DEFAULT_POLICY : process.argv[policyPosition + 1];
if (!isKnownAnswerPolicy(policy)) {
  throw new Error(`--policy must be one of ${KNOWN_ANSWER_POLICIES.join(", ")}; got ${String(policy)}`);
}

const args = [
  "verification/known-answer/main.ts", "lattice", id, "--out", outputDirectory, "--chunk", "250", "--stage-seconds", "2",
  ...(policy === KNOWN_ANSWER_DEFAULT_POLICY ? [] : ["--policy", policy]),
];
const command = `node ${args.join(" ")}`;

const first = spawn(process.execPath, args, { stdio: "ignore" });
const watch = setInterval(() => {
  if (!existsSync(stagePath)) return;
  clearInterval(watch);
  first.kill();
}, 100);

first.on("exit", (code, signal) => {
  clearInterval(watch);
  if (existsSync(finalPath)) throw new Error("the row finished before it could be killed; use a larger row");
  if (!existsSync(stagePath)) throw new Error("the first process ended without a saved field");
  const stage = JSON.parse(readFileSync(stagePath, "utf8")) as { sweeps: number };
  const second = spawnSync(process.execPath, args, { stdio: "ignore" });
  if (second.status !== 0) throw new Error(`the restarted process exited ${String(second.status)}`);
  const resumed = JSON.parse(readFileSync(finalPath, "utf8"));
  const whole = JSON.parse(readFileSync(join(compareDirectory, `${id}.lattice.json`), "utf8"));
  const pick = (row: {
    relaxation: { totalSweeps: number };
    totals: { transportPerSweep: number; alphaHKSigmaSum: number; balance?: { areaWeightedAlphaHKSigmaSum: number } };
  }) => ({
    totalSweeps: row.relaxation.totalSweeps,
    transportPerSweep: row.totals.transportPerSweep,
    alphaHKSigmaSum: row.totals.alphaHKSigmaSum,
    // balance-hv-facet-v7 rows only: the growth total's raw sum under that policy.
    ...(row.totals.balance === undefined
      ? {}
      : { areaWeightedAlphaHKSigmaSum: row.totals.balance.areaWeightedAlphaHKSigmaSum }),
  });
  const a = pick(resumed);
  const b = pick(whole);
  // Both rows must name the requested policy, in both places a row names it.
  const policyOf = (row: { conditions?: { surfacePolicy?: unknown }; solver?: { surfacePolicy?: unknown } }): unknown =>
    row.conditions?.surfacePolicy === row.solver?.surfacePolicy ? row.conditions?.surfacePolicy : null;
  const samePolicy = policyOf(resumed) === policy && policyOf(whole) === policy;
  const identical =
    samePolicy &&
    a.totalSweeps === b.totalSweeps &&
    a.transportPerSweep === b.transportPerSweep &&
    a.alphaHKSigmaSum === b.alphaHKSigmaSum &&
    a.areaWeightedAlphaHKSigmaSum === b.areaWeightedAlphaHKSigmaSum &&
    (policy === KNOWN_ANSWER_DEFAULT_POLICY) === (a.areaWeightedAlphaHKSigmaSum === undefined);
  // A restart that ignored the saved field and recomputed from the start would also be
  // bit-identical. The proof therefore also requires that the finished row records exactly one
  // resume, at the sweep count of the field that was on disk when the first process was killed.
  const resumedAt = resumed.run.resumedAtSweeps as number[];
  const resumedFromSavedField =
    Array.isArray(resumedAt) &&
    resumedAt.length === 1 &&
    resumedAt[0] === stage.sweeps &&
    stage.sweeps > 0 &&
    stage.sweeps < a.totalSweeps;
  const passed = identical && resumedFromSavedField;
  const proof = {
    schema: "phase10-known-answer-resume-proof-v1",
    label: "numerics verification",
    claimBoundary: resumed.claimBoundary,
    testMode: resumed.testMode,
    hooks: resumed.hooks,
    id,
    // Recorded for rows of a named policy; the registered v6 proof keeps its committed keys.
    ...(policy === KNOWN_ANSWER_DEFAULT_POLICY ? {} : { surfacePolicy: policy }),
    command,
    firstProcess: { exitCode: code, signal, killedAfterSavedFieldAtSweeps: stage.sweeps },
    restartedWithSameCommand: true,
    resumedAtSweeps: resumedAt,
    resumedFromSavedField,
    resumed: a,
    uninterrupted: { ...b, chunkSweeps: whole.relaxation.chunkSweeps },
    bitIdentical: identical,
    passed,
  };
  writeFileSync(proofPath, `${JSON.stringify(proof, null, 1)}\n`, { flag: "wx" });
  process.stdout.write(`${JSON.stringify(proof)}\n`);
  if (!passed) process.exitCode = 1;
});

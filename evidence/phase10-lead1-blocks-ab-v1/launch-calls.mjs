// Launch the 18 analyzer calls of the WP7 lead 1 protocol (item 1), each through WP0's
// run-with-receipt.mjs, all in parallel, from the repository root given as argv[2].
//   node launch-calls.mjs <repoRoot>
import { spawn } from "node:child_process";
import { mkdirSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2];
if (!root) throw new Error("usage: node launch-calls.mjs <repoRoot>");
process.chdir(root);
const rowsDir = "out/restores/hil-central-filling-2026-11-11/hil-central-filling-nov11/rows";
const outDir = "out/phase10-lead1-blocks-ab/analysis";
const logDir = "out/phase10-lead1-blocks-ab/logs";
mkdirSync(outDir, { recursive: true });
mkdirSync(logDir, { recursive: true });
const temps = ["4p5", "5"];
const widths = ["3", "4"];
const aCutoffs = ["2", "2p25", "2p5", "2p75", "3", "4"];
const bCutoffs = ["2p25", "2p5", "2p75"];
const row = (block, t, w, s) => join(rowsDir, `cf11-hil-${block}-t${t}-w${w}-s${s}`);
const calls = [];
for (const t of temps) {
  calls.push({ name: `a-t${t}`, rows: widths.flatMap((w) => aCutoffs.map((s) => row("a", t, w, s))) });
}
for (const t of temps) for (const s of aCutoffs) {
  calls.push({ name: `a-pair-t${t}-s${s}`, rows: widths.map((w) => row("a", t, w, s)) });
}
for (const t of temps) for (const w of widths) {
  calls.push({ name: `b-t${t}-w${w}`, rows: [...bCutoffs.map((s) => row("a", t, w, s)), ...bCutoffs.map((s) => row("b", t, w, s))] });
}
if (calls.length !== 18) throw new Error(`expected 18 calls, built ${calls.length}`);
for (const call of calls) {
  for (const dir of call.rows) if (!existsSync(join(dir, "spec.json"))) throw new Error(`missing row ${dir}`);
  if (existsSync(join(outDir, `${call.name}.json`))) throw new Error(`${call.name}.json exists`);
}
writeFileSync(join(logDir, "calls.json"), JSON.stringify(calls, null, 2) + "\n", { flag: "wx" });
const runner = "evidence/phase10-wp0-fine-endpoints-v1/run-with-receipt.mjs";
const results = await Promise.all(calls.map((call) => new Promise((resolveCall) => {
  const args = [runner, logDir, call.name, "--", "node",
    "runner/src/post-phase10-cavity-analysis.ts", "rows", join(outDir, `${call.name}.json`), ...call.rows];
  const child = spawn(process.execPath, args, { stdio: "inherit" });
  child.on("close", (code) => resolveCall({ name: call.name, code }));
})));
for (const result of results) console.log(`${result.name}: exit ${result.code}`);
const failed = results.filter((result) => result.code !== 0);
console.log(`${results.length - failed.length} of ${results.length} calls exited 0`);
process.exit(failed.length === 0 ? 0 : 1);

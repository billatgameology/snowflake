// SCRATCH: cost table of every oracle run in runs/ (not evidence).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve("runs");
const rows: string[] = [];
for (const label of readdirSync(root).sort()) {
  const dir = resolve(root, label);
  if (!existsSync(resolve(dir, "spec.json"))) continue;
  const spec = JSON.parse(readFileSync(resolve(dir, "spec.json"), "utf8"));
  const cmd = readFileSync(resolve(dir, "cmd.txt"), "utf8");
  const start = /start (\S+)/.exec(cmd)?.[1] ?? "?";
  const end = /end (\S+) exit (\d+)/.exec(cmd);
  const stopped = /stopped by the probe at (\S+)/.exec(cmd)?.[1];
  const ev = readFileSync(resolve(dir, "events.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((e: any) => e.shapeBefore !== undefined);
  const res = existsSync(resolve(dir, "result.json")) ? JSON.parse(readFileSync(resolve(dir, "result.json"), "utf8")) : null;
  let sweeps = 0;
  let relax = 0;
  let attachSteps = 0;
  for (const e of ev) {
    sweeps += e.sweeps;
    relax += e.relaxMs;
    if (e.attachedNow > 0) attachSteps++;
  }
  const last = ev[ev.length - 1];
  const o = spec.options;
  rows.push(
    `${label.padEnd(24)} ${o.surfacePolicy === "balance-hv-facet-v7" ? "v7" : "v6"} T ${o.tempC} sigma ${o.sigmaInfinity} N ${o.dims.nx} cfl ${o.cflFill} | ` +
      `stop ${res?.stop ?? `killed (${stopped ?? "?"})`} | wall ${(res?.wallS ?? last.wallS).toFixed(0)} s | updates ${ev.length}, with attachment ${attachSteps}, sweeps ${sweeps}, ${(relax / sweeps).toFixed(2)} ms/sweep | ` +
      `t ${(res?.simTimeSeconds ?? last.tBefore).toFixed(3)} s, mass ${(res?.massSites ?? last.massBeforeSites).toFixed(0)} sites, layers ${res?.finalShape.zLayers ?? last.shapeBefore.zLayers}, r ${res?.finalShape.rCentral ?? last.shapeBefore.rCentral} | ` +
      `clip ${(res?.clipped ?? last.clipped).toFixed(1)}, hole deficit ${(res?.holeDeficit ?? last.holeDeficit).toFixed(2)} | started ${start}${end ? `, ended ${end[1]} exit ${end[2]}` : ""}`,
  );
}
for (const r of rows) console.log(r);
console.log(`node ${process.version}`);

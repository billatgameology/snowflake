// Challenge (numerics), scratch: compare this challenger's reruns of the probe's rows (run.mts, the
// probe's own code, outputs written here) with the probe's committed-to-scratch outputs, bit for bit.
// Usage: node compare-reruns.mjs <probeRunsDir> <myRunsDir> id [id ...]
import { readFileSync } from "node:fs";

const [probeDir, mineDir, ...ids] = process.argv.slice(2);
const keys = ["L", "R0", "D", "H0", "V", "Rmax"];
let allSame = true;
for (const id of ids) {
  const a = JSON.parse(readFileSync(`${probeDir}/${id}.json`, "utf8"));
  const b = JSON.parse(readFileSync(`${mineDir}/${id}.json`, "utf8"));
  const diffs = [];
  if (a.solves !== b.solves) diffs.push(`solves ${a.solves} vs ${b.solves}`);
  if (a.completions !== b.completions) diffs.push(`completions ${a.completions} vs ${b.completions}`);
  if (a.status !== b.status) diffs.push(`status ${a.status} vs ${b.status}`);
  let values = 0;
  for (let s = 0; s < a.states.length; s++) {
    const sa = a.states[s];
    const sb = b.states[s];
    if (sa.timeS !== sb.timeS) diffs.push(`state ${s} time ${sa.timeS} vs ${sb.timeS}`);
    for (const k of keys) {
      values++;
      if (sa.shape[k] !== sb.shape[k]) diffs.push(`state ${sa.timeS} s ${k}: ${sa.shape[k]} vs ${sb.shape[k]}`);
    }
    if (sa.filledSha256 !== sb.filledSha256) diffs.push(`state ${sa.timeS} s occupancy digest differs`);
    if (sa.fillSha256 !== sb.fillSha256) diffs.push(`state ${sa.timeS} s fill digest differs`);
  }
  // Events: [timeS, stepS, completed count] in both (run.mts without --keep-events).
  if (a.events.length !== b.events.length) diffs.push(`events ${a.events.length} vs ${b.events.length}`);
  let eventDiff = 0;
  for (let k = 0; k < Math.min(a.events.length, b.events.length); k++) {
    const ea = a.events[k];
    const eb = b.events[k];
    if (JSON.stringify(ea) !== JSON.stringify(eb)) eventDiff++;
  }
  if (eventDiff) diffs.push(`${eventDiff} events differ in time, step or completions`);
  // Per-solve records, all columns but the wall time per solve (last column).
  let solveDiff = 0;
  for (let k = 0; k < Math.min(a.perSolve.length, b.perSolve.length); k++) {
    const ra = a.perSolve[k].slice(0, -1);
    const rb = b.perSolve[k].slice(0, -1);
    if (JSON.stringify(ra) !== JSON.stringify(rb)) solveDiff++;
  }
  if (solveDiff) diffs.push(`${solveDiff} per-solve records differ (outside wall time)`);
  for (const k of ["maxNewton", "newtonTotal", "innerTotal", "restartsTotal", "maxOuter", "maxBalance"]) {
    if (a.solver[k] !== b.solver[k]) diffs.push(`solver ${k} ${a.solver[k]} vs ${b.solver[k]}`);
  }
  if (diffs.length) allSame = false;
  const t4 = b.states.find((s) => s.timeS === 4);
  const t8 = b.states.find((s) => s.timeS === 8);
  const um = (x) => (x * 1e6).toFixed(5);
  console.log(
    `${id}: ${diffs.length === 0 ? "IDENTICAL" : "DIFFERS"} (${values} measure values, ${a.events.length} events, ${a.perSolve.length} per-solve records, occupancy and fill digests at ${a.states.length} states); ` +
      `solves ${b.solves}; 8 s L ${um(t8.shape.L)} R0 ${um(t8.shape.R0)} D ${um(t8.shape.D)} H0 ${um(t8.shape.H0)} um; 4 s D ${um(t4.shape.D)} um; wall here ${b.wallS.toFixed(2)} s vs probe ${a.wallS.toFixed(2)} s`,
  );
  for (const d of diffs.slice(0, 10)) console.log(`   ${d}`);
}
console.log(allSame ? "ALL IDENTICAL" : "SOME DIFFER");

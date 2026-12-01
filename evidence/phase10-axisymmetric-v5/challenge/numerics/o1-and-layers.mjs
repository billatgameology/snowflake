// Challenge (numerics), scratch: (1) O1's identity, geometric mass at an update's start against
// 19 + fillLedger + holeDeficit after the previous update, over every probe run (read only);
// (2) the times at which zLayers first reaches 9, 11, 13, 15, 17 in each run, for the stepping
// row's 17-layer invalidity clause; (3) per-update mass increments around t1 and t2.
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const P = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe/runs";
const labels = ["e2-v7-m8-s10-n48", "p5-v6-m8-s10-n48", "p1-v7-m6-s906-n48", "p2-v6-m6-s906-n48", "p3-v7-m6-s906-n48-c05", "p6-v7-m6-s906-n64", "e1-v7-m8-s20-n48", "p4-v7-m8-s20-n48", "t0-v7-m6-s906-n48", "e3-v7-m10-s15-n48", "e4-v6-m6-s906-n48"];
for (const label of labels) {
  const f = resolve(P, label, "events.jsonl");
  if (!existsSync(f)) { console.log(`${label}: no events`); continue; }
  const spec = JSON.parse(readFileSync(resolve(P, label, "spec.json"), "utf8"));
  const ev = readFileSync(f, "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((e) => e.shapeBefore !== undefined);
  const seed = spec.derived.seedSites;
  let worst = 0, worstTick = -1;
  for (let k = 1; k < ev.length; k++) {
    const ledger = seed + ev[k - 1].fillLedger + ev[k - 1].holeDeficit;
    const rel = Math.abs(ev[k].massBeforeSites - ledger) / ev[k].massBeforeSites;
    if (rel > worst) { worst = rel; worstTick = ev[k].tick; }
  }
  const firstAt = {};
  for (const e of ev) {
    const z = e.shapeBefore.zLayers;
    if (firstAt[z] === undefined) firstAt[z] = [e.tick, e.tBefore, e.massBeforeSites];
  }
  const zs = Object.keys(firstAt).map(Number).sort((a, b) => a - b).filter((z) => z >= 7);
  console.log(`${label} (cfl ${spec.options.cflFill}, ${ev.length} records, last start ${ev[ev.length - 1].tBefore.toFixed(4)} s): O1 worst ${worst.toExponential(2)} at tick ${worstTick}; first zLayers: ${zs.map((z) => `${z} @ t ${firstAt[z][1].toFixed(3)} s (mass ${firstAt[z][2].toFixed(1)})`).join(", ")}`);
}
console.log(`node ${process.version}`);

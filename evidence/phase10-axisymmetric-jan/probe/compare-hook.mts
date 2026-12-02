// SCRATCH (not evidence): the probe engine's all-top against growToTime under control 1's classifier
// (hook-alltop.mts), every event's time, step and completions and the 4 s and 8 s fills, bit for bit.
// Usage: node compare-hook.mts 0.4 [0.2 ...]
import { readFileSync } from "node:fs";
import { growRule, UM } from "./janlib.mts";

let failures = 0;
for (const hArg of process.argv.slice(2)) {
  const ref = JSON.parse(readFileSync(new URL(`./runs/hook-alltop-${hArg.replace(".", "p")}.json`, import.meta.url), "utf8"));
  const mine: any = growRule({ rule: "all-top", cellSizeM: Number(hArg) * UM, keepEvents: true });
  let differ = 0;
  if (mine.events.length !== ref.events.length) differ = -1;
  else
    for (let k = 0; k < ref.events.length; k++) {
      const [t, s, c] = ref.events[k];
      const e = mine.events[k];
      if (!Object.is(e.timeS, t) || !Object.is(e.stepS, s) || JSON.stringify(e.completed) !== JSON.stringify(c)) differ++;
    }
  const same = (a: ArrayLike<number>, b: number[]) => a.length === b.length && Array.from(a).every((x, k) => Object.is(x, b[k]));
  const fills = same(mine.readouts[0].fill, ref.readout.fill) && same(mine.readouts[0].filled, ref.readout.filled) && same(mine.final.fill, ref.final.fill) && same(mine.final.filled, ref.final.filled);
  const pass = differ === 0 && fills;
  if (!pass) failures++;
  console.log(`${pass ? "PASS" : "FAIL"} all-top ${hArg} um: probe engine vs growToTime under control 1's classifier: ${mine.events.length} vs ${ref.events.length} events, ${differ} differing; 4 s and 8 s fills and occupancy ${fills ? "identical" : "DIFFER"}`);
}
process.exitCode = failures === 0 ? 0 : 1;

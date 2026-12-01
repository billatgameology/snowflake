// SCRATCH probe audit (not evidence): an independent re-implementation of oraclecmp.mts's
// time-reading rule, unrounded, for p1 (cfl 0.1) against p3 (cfl 0.05) over case A's interval and
// over case C's time window, with the bracketing records and interpolation weights shown.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const PROBE = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe";
function load(label: string) {
  const dir = resolve(PROBE, "runs", label);
  const spec = JSON.parse(readFileSync(resolve(dir, "spec.json"), "utf8"));
  const ev = readFileSync(resolve(dir, "events.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((e: any) => e.shapeBefore !== undefined);
  const seed = spec.derived.seedSites as number;
  // Step boundary k: the start of update k: (tBefore, geometric mass before, seed + fillLedger + clipped after update k-1).
  const t: number[] = [], g: number[] = [], d: number[] = [], tick: number[] = [];
  for (let k = 0; k < ev.length; k++) {
    t.push(ev[k].tBefore);
    g.push(ev[k].massBeforeSites);
    d.push(k === 0 ? seed : seed + ev[k - 1].fillLedger + ev[k - 1].clipped);
    tick.push(ev[k].tick);
  }
  return { label, spec, t, g, d, tick, lastT: t[t.length - 1] as number, lastEnd: (ev[ev.length - 1].tBefore + ev[ev.length - 1].dt) as number };
}
// oraclecmp's rule: the first consecutive pair of recorded update starts with t_a <= t <= t_b; linear in t.
function at(run: any, x: number) {
  for (let i = 1; i < run.t.length; i++) {
    if (run.t[i - 1] <= x && x <= run.t[i]) {
      const w = run.t[i] === run.t[i - 1] ? 0 : (x - run.t[i - 1]) / (run.t[i] - run.t[i - 1]);
      return { g: run.g[i - 1] + w * (run.g[i] - run.g[i - 1]), d: run.d[i - 1] + w * (run.d[i] - run.d[i - 1]), w, tickA: run.tick[i - 1], tickB: run.tick[i], exactG: w === 1 ? run.g[i] : w === 0 ? run.g[i - 1] : null };
    }
  }
  return null;
}
const A = load("p1-v7-m6-s906-n48");
const B = load("p3-v7-m6-s906-n48-c05");
console.log(`A ${A.label} cfl ${A.spec.options.cflFill}: ${A.t.length} recorded update starts, last start ${A.lastT}, last end ${A.lastEnd}`);
console.log(`B ${B.label} cfl ${B.spec.options.cflFill}: ${B.t.length} recorded update starts, last start ${B.lastT}, last end ${B.lastEnd}`);
const windows: Array<[string, number, number]> = [
  ["case A interval (p1 t1, t2)", 2.986444077552193, 7.586916194700555],
  ["case C window (e2 t1, t2)", 5.714469007113987, 14.148307646109096],
];
for (const [name, t1, t2] of windows) {
  const a1 = at(A, t1)!, a2 = at(A, t2)!, b1 = at(B, t1)!, b2 = at(B, t2)!;
  const ga = a2.g - a1.g, gb = b2.g - b1.g, da = a2.d - a1.d, db = b2.d - b1.d;
  console.log(`\n${name}: t1 ${t1}, t2 ${t2}`);
  console.log(`  A at t1: ticks ${a1.tickA}->${a1.tickB} w ${a1.w} geometric ${a1.g} (record value ${a1.exactG}) demand ${a1.d}`);
  console.log(`  A at t2: ticks ${a2.tickA}->${a2.tickB} w ${a2.w} geometric ${a2.g} (record value ${a2.exactG}) demand ${a2.d}`);
  console.log(`  B at t1: ticks ${b1.tickA}->${b1.tickB} w ${b1.w} geometric ${b1.g} demand ${b1.d}`);
  console.log(`  B at t2: ticks ${b2.tickA}->${b2.tickB} w ${b2.w} geometric ${b2.g} demand ${b2.d}`);
  console.log(`  growth A geometric ${ga} demand ${da}; B geometric ${gb} demand ${db}`);
  console.log(`  B/A - 1: geometric ${((gb / ga - 1) * 100).toFixed(6)}%, demand ${((db / da - 1) * 100).toFixed(6)}%; A geometric/demand ${ga / da}, B geometric/demand ${gb / db}`);
}
console.log(`node ${process.version}`);

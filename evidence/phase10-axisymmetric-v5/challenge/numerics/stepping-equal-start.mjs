// Challenge (numerics), scratch: the cfl 0.05 oracle row read at the cfl 0.1 row's times (the
// draft's rule, oraclecmp.mts) against the same row read from an equal start mass (the start
// solver-axi actually gets). Probe runs at -6 C only (p1 cfl 0.1, p3 cfl 0.05), read only.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const P = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe/runs";
function load(label) {
  const spec = JSON.parse(readFileSync(resolve(P, label, "spec.json"), "utf8"));
  const ev = readFileSync(resolve(P, label, "events.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((e) => e.shapeBefore !== undefined);
  const seed = spec.derived.seedSites;
  const t = [], g = [], d = [];
  for (let k = 0; k < ev.length; k++) {
    t.push(ev[k].tBefore);
    g.push(ev[k].massBeforeSites);
    d.push(k === 0 ? seed : seed + ev[k - 1].fillLedger + ev[k - 1].clipped);
  }
  return { label, t, g, d };
}
// The draft's reading at a time (oraclecmp.mts lines 24-35).
function atTime(r, x) {
  for (let i = 1; i < r.t.length; i++) {
    if (r.t[i - 1] <= x && x <= r.t[i]) {
      const w = r.t[i] === r.t[i - 1] ? 0 : (x - r.t[i - 1]) / (r.t[i] - r.t[i - 1]);
      return { g: r.g[i - 1] + w * (r.g[i] - r.g[i - 1]), d: r.d[i - 1] + w * (r.d[i] - r.d[i - 1]) };
    }
  }
  return null;
}
// The time at which the geometric mass reaches m, by the same linear interpolation.
function timeAtMass(r, m) {
  for (let i = 1; i < r.t.length; i++) {
    if (r.g[i - 1] <= m && m <= r.g[i]) {
      const w = r.g[i] === r.g[i - 1] ? 0 : (m - r.g[i - 1]) / (r.g[i] - r.g[i - 1]);
      return r.t[i - 1] + w * (r.t[i] - r.t[i - 1]);
    }
  }
  return null;
}
const A = load("p1-v7-m6-s906-n48");
const B = load("p3-v7-m6-s906-n48-c05");
const windows = [
  ["case A interval (p1's own t1, t2)", 2.986444077552193, 7.586916194700555],
  ["case C's times (both runs at -6 C)", 5.714469007113987, 14.148307646109096],
];
for (const [name, t1, t2] of windows) {
  const a1 = atTime(A, t1), a2 = atTime(A, t2), b1 = atTime(B, t1), b2 = atTime(B, t2);
  const gA = a2.g - a1.g;
  const fixedTime = (b2.g - b1.g) / gA - 1;
  // Equal start mass: B from the moment its mass equals A's mass at t1, for the same duration.
  const t1b = timeAtMass(B, a1.g);
  const b1e = atTime(B, t1b), b2e = atTime(B, t1b + (t2 - t1));
  const equalStart = (b2e.g - b1e.g) / gA - 1;
  const equalStartD = (b2e.d - b1e.d) / (a2.d - a1.d) - 1;
  // Equal mass interval: the duration B needs to grow from A's m1 to A's m2.
  const t2b = timeAtMass(B, a2.g);
  const durationRatio = (t2b - t1b) / (t2 - t1);
  console.log(`${name}: t1 ${t1} t2 ${t2}`);
  console.log(`  A (cfl 0.1) mass at t1 ${a1.g.toFixed(4)}, at t2 ${a2.g.toFixed(4)}, growth ${gA.toFixed(4)} sites`);
  console.log(`  B (cfl 0.05) mass at t1 ${b1.g.toFixed(4)} (${((b1.g / a1.g - 1) * 100).toFixed(3)}% heavier), at t2 ${b2.g.toFixed(4)}`);
  console.log(`  B over A - 1, geometric: draft's fixed-time reading ${(fixedTime * 100).toFixed(4)}%; equal start mass (B from t ${t1b.toFixed(6)}, same duration) ${(equalStart * 100).toFixed(4)}%; demand at equal start ${(equalStartD * 100).toFixed(4)}%`);
  console.log(`  B needs ${(t2b - t1b).toFixed(6)} s to grow A's m1 -> m2 against A's ${(t2 - t1).toFixed(6)} s (ratio ${durationRatio.toFixed(5)})`);
}
console.log(`node ${process.version}`);

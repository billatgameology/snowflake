// Reviser's arithmetic for the V5 protocol revision (scratch, not evidence). Reads the probe's
// run records and comparison files read-only and recomputes every number the revision adds or
// changes. Its own implementation; it imports no probe or challenge script and no solver code.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad";
const RUNS = `${ROOT}/v5-probe/runs`;
const CMP = `${ROOT}/v5-probe/cmp`;
const say = (s) => console.log(s);
const pct = (x, d = 4) => `${(x * 100).toFixed(d)}%`;

function load(label) {
  const spec = JSON.parse(readFileSync(resolve(RUNS, label, "spec.json"), "utf8"));
  const lines = readFileSync(resolve(RUNS, label, "events.jsonl"), "utf8").trim().split("\n");
  const ev = lines.map((l) => JSON.parse(l)).filter((e) => e.shapeBefore !== undefined);
  return { label, spec, ev, seed: spec.derived.seedSites };
}
// Points (t, G, D) at each recorded update start; D from the previous record's ledgers.
function points(run) {
  return run.ev.map((e, k) => ({
    t: e.tBefore,
    g: e.massBeforeSites,
    d: k === 0 ? run.seed : run.seed + run.ev[k - 1].fillLedger + run.ev[k - 1].clipped,
  }));
}
function readAt(p, x) {
  for (let i = 1; i < p.length; i++) {
    if (p[i - 1].t <= x && x <= p[i].t) {
      const w = p[i].t === p[i - 1].t ? 0 : (x - p[i - 1].t) / (p[i].t - p[i - 1].t);
      return { g: p[i - 1].g + w * (p[i].g - p[i - 1].g), d: p[i - 1].d + w * (p[i].d - p[i - 1].d) };
    }
  }
  return null;
}
function timeAtMass(p, m) {
  for (let i = 1; i < p.length; i++) {
    if (p[i - 1].g <= m && m <= p[i].g) {
      const w = p[i].g === p[i - 1].g ? 0 : (m - p[i - 1].g) / (p[i].g - p[i - 1].g);
      return p[i - 1].t + w * (p[i].t - p[i - 1].t);
    }
  }
  return null;
}
const firstAt = (run, m) => run.ev.findIndex((e) => e.massBeforeSites >= m);

// 1. Stepping, -6 C only: fixed-time and equal-start readings of p3 (cfl 0.05) against p1.
const p1 = load("p1-v7-m6-s906-n48");
const p3 = load("p3-v7-m6-s906-n48-c05");
const A = points(p1);
const B = points(p3);
const windows = [
  ["case A interval", 2.986444077552193, 7.586916194700555],
  ["case C's times", 5.714469007113987, 14.148307646109096],
];
const xs = {};
for (const [name, t1, t2] of windows) {
  const a1 = readAt(A, t1), a2 = readAt(A, t2);
  const gA = a2.g - a1.g, dA = a2.d - a1.d;
  const b1 = readAt(B, t1), b2 = readAt(B, t2);
  const fixG = (b2.g - b1.g) / gA - 1, fixD = (b2.d - b1.d) / dA - 1;
  const t1s = timeAtMass(B, a1.g);
  const e1 = readAt(B, t1s), e2 = readAt(B, t1s + (t2 - t1));
  const eqG = (e2.g - e1.g) / gA - 1, eqD = (e2.d - e1.d) / dA - 1;
  xs[name] = eqG;
  say(`stepping ${name}: cfl 0.05 heavier at t1 by ${pct(b1.g / a1.g - 1, 3)}; fixed-time x_G ${pct(fixG)} x_D ${pct(fixD)}; equal start (t1' ${t1s.toFixed(6)} s, t1 - t1' ${(t1 - t1s).toFixed(6)} s) x_G ${pct(eqG)} x_D ${pct(eqD)}`);
}

// 2. Literal-reading forecast arithmetic against an equal-start x_G (Table B1 ratios).
const c7b = [0.912053, 0.969166, 1.003784, 1.024189];
const c7p = [0.904206, 0.960894, 0.995218, 1.015429];
say(`F47 window: basal below 0.90 at 0.35 needs x_G > ${pct(c7b[0] / 0.9 - 1)}; prism ${pct(c7p[0] / 0.9 - 1)}; at 0.04375 basal <= 1.02 needs x_G >= ${pct(c7b[3] / 1.02 - 1)}; prism >= 0.95 needs x_G <= ${pct(c7p[3] / 0.95 - 1)}`);
for (const [name, x] of Object.entries(xs)) {
  say(`  at equal-start x_G ${pct(x)} (${name}): 0.35 ${(c7b[0] / (1 + x)).toFixed(4)} / ${(c7p[0] / (1 + x)).toFixed(4)}; 0.04375 ${(c7b[3] / (1 + x)).toFixed(4)} / ${(c7p[3] / (1 + x)).toFixed(4)}`);
}

// 3. Grid error: increments, ratio and the geometric tail if the last ratio persisted.
for (const [name, v] of [["basal", c7b], ["prism", c7p]]) {
  const i2 = v[2] - v[1], i3 = v[3] - v[2];
  const q = i3 / i2;
  const tail = (i3 * q) / (1 - q);
  say(`case C v7 ${name}: last increment ${(i3 * 100).toFixed(4)} points; last ratio ${q.toFixed(4)} (order ${Math.log2(1 / q).toFixed(3)}); geometric tail ${(tail * 100).toFixed(4)} points = ${(tail / i3).toFixed(3)} x last increment`);
}

// 4. The mark's reach in kinetic resistance, sphere split: growth scales as 1/(1 + s e).
for (const [name, r] of [["basal", c7b[3]], ["prism", c7p[3]]]) {
  for (const s of [0.30, 0.34]) {
    say(`mark reach ${name} ${r}, kinetic share ${s}: e at 1.1 ${pct((r / 1.1 - 1) / s, 1)}, at 0.9 ${pct((r / 0.9 - 1) / s, 1)}`);
  }
}

// 5. Oracle demand by class over each interval, from the probe's per-update rate readings.
const intervals = [
  ["case C v7", "e2-v7-m8-s10-n48", 1000, 4000],
  ["case C v6", "p5-v6-m8-s10-n48", 1000, 4000],
  ["case A v7", "p1-v7-m6-s906-n48", 500, 2000],
  ["case A v6", "p2-v6-m6-s906-n48", 500, 2000],
];
const runs = {};
for (const [name, label, m1, m2] of intervals) {
  const run = runs[label] ?? (runs[label] = load(label));
  const i1 = firstAt(run, m1), i2 = firstAt(run, m2);
  const dem = [0, 0, 0, 0], cnt = [0, 0, 0, 0];
  let tot = 0, tw = 0;
  for (let k = i1; k < i2; k++) {
    const e = run.ev[k];
    tot += e.demandRateSitesPerS * e.dt;
    tw += e.dt;
    for (let c = 0; c < 4; c++) {
      dem[c] += e.rateByClass[c] * e.dt;
      cnt[c] += e.boundaryByClass[c] * e.dt;
    }
  }
  const n = cnt.map((x) => x / tw);
  const nAll = n.reduce((a, b) => a + b, 0);
  say(`${name} [tick ${run.ev[i1].tick}, ${run.ev[i2].tick}): demand share basal ${pct(dem[0] / tot, 2)} prism ${pct(dem[1] / tot, 2)} [10] ${pct(dem[2] / tot, 2)} rough ${pct(dem[3] / tot, 2)}; ` +
    `time-mean pixels ${n.map((x) => x.toFixed(1)).join(" / ")} of ${nAll.toFixed(1)}; rough ${pct(n[3] / nAll, 1)} and [10] ${pct(n[2] / nAll, 1)} of pixels; rough per pixel ${((dem[3] / n[3]) / (dem[0] / n[0])).toFixed(2)} x basal`);
  // Box fill and outer-layer age at t1.
  const e1 = run.ev[i1];
  const z = e1.shapeBefore.zLayers, r = e1.shapeBefore.rCentral;
  const box = e1.attachedBefore / (z * (3 * r * r + 3 * r + 1));
  const since = run.ev.find((e) => e.shapeBefore.zLayers === z).tBefore;
  say(`  t1 box fill ${box.toFixed(4)} (recorded ${e1.shapeBefore.boxFill.toFixed(4)}); ${z} layers since ${since.toFixed(3)} s, age ${(e1.tBefore - since).toFixed(3)} s`);
  // O1 at every record to t2: mass against 19 + fillLedger + holeDeficit of the previous record.
  let worst = 0;
  for (let k = 1; k <= i2; k++) {
    const led = run.seed + run.ev[k - 1].fillLedger + run.ev[k - 1].holeDeficit;
    worst = Math.max(worst, Math.abs(run.ev[k].massBeforeSites - led) / run.ev[k].massBeforeSites);
  }
  say(`  O1 worst to t2 ${worst.toExponential(2)}; records to t2 ${i2 + 1}`);
}

// 6. v5s-c7 stop and cost: e2 near t2, and p3 against p1 in updates per simulated second.
const e2 = runs["e2-v7-m8-s10-n48"];
const t2 = 14.148307646109096;
const tStop = t2 + 0.5;
say(`v5s-c7 stop: t2 + 0.5 = ${tStop}`);
const last = e2.ev[e2.ev.length - 1];
const back = e2.ev.filter((e) => e.tBefore >= t2 - 0.5);
const wallBack = last.wallS - back[0].wallS;
const simBack = last.tBefore - back[0].tBefore;
say(`e2 last 0.5 s: ${back.length} records, ${(simBack / (back.length - 1)).toFixed(4)} s per update, ${(wallBack / simBack).toFixed(1)} wall s per simulated s; wall at t2 ${last.wallS.toFixed(1)} s`);
const per = (run, a, b) => run.ev.filter((e) => e.tBefore >= a && e.tBefore < b).length / (b - a);
const upd1 = per(p1, 10, 15), upd3 = per(p3, 10, 15);
say(`updates per simulated s over 10-15 s at -6 C: cfl 0.1 ${upd1.toFixed(2)}, cfl 0.05 ${upd3.toFixed(2)} (ratio ${(upd3 / upd1).toFixed(2)})`);
const extraUpdates = (0.5 / (simBack / (back.length - 1))) * (upd3 / upd1);
say(`v5s-c7 extra updates past t2: about ${extraUpdates.toFixed(0)}`);
const wallAt = (run, t) => run.ev.find((e) => e.tBefore >= t).wallS;
const rat = [2.986444077552193, 7.586916194700555, 14.148307646109096].map((t) => wallAt(p3, t) / wallAt(p1, t));
say(`p3/p1 wall at equal time 2.986, 7.587, 14.148 s: ${rat.map((x) => x.toFixed(3)).join(", ")}`);
const extraWall01 = 0.5 * (wallBack / simBack);
const lo = (last.wallS + extraWall01) * Math.min(...rat), hi = (last.wallS + extraWall01) * Math.max(...rat);
say(`v5s-c7 to t2 + 0.5 s: (${last.wallS.toFixed(1)} + ${extraWall01.toFixed(1)}) x ${Math.min(...rat).toFixed(3)} to ${Math.max(...rat).toFixed(3)} = ${lo.toFixed(0)} to ${hi.toFixed(0)} s; to t2 alone ${(last.wallS * Math.min(...rat)).toFixed(0)} to ${(last.wallS * Math.max(...rat)).toFixed(0)} s`);
const lay = {};
for (const e of e2.ev) if (lay[e.shapeBefore.zLayers] === undefined) lay[e.shapeBefore.zLayers] = e.tBefore;
// Roster total before control (b): the draft's sums (drafter/derived.log: measured top-up rows
// 2110.0 s, control (a) 12.8 s, oracle rows 2284.0 s; unrun pairs from map-probe section (c)) with
// this v5s-c7 estimate in place of the draft's.
const fixedPart = [2110.0 + 12.8 + 1780 + 740 + 740 + 2284.0, 2110.0 + 12.8 + 1890 + 790 + 790 + 2284.0];
const totLo = fixedPart[0] + lo, totHi = fixedPart[1] + hi;
say(`roster before control (b): ${totLo.toFixed(0)} to ${totHi.toFixed(0)} s = ${(totLo / 3600).toFixed(2)} to ${(totHi / 3600).toFixed(2)} core-hours; v5s-c7 ${(lo / 60).toFixed(1)} to ${(hi / 60).toFixed(1)} min`);
say(`e2 first 9, 11, 13, 15 layers at ${[9, 11, 13, 15].map((z) => lay[z].toFixed(3)).join(", ")} s; gaps ${[11, 13, 15].map((z) => (lay[z] - lay[z - 2]).toFixed(3)).join(", ")} s`);

// 7. Item 6's committed extract: (tick, tBefore, massBeforeSites, zLayers, rCentral) to each t2.
let bytes = 0, recs = 0;
for (const [, label, , m2] of intervals) {
  const run = runs[label];
  const i2 = firstAt(run, m2);
  for (let k = 0; k <= i2; k++) {
    const e = run.ev[k];
    bytes += JSON.stringify({ tick: e.tick, tBefore: e.tBefore, massBeforeSites: e.massBeforeSites, zLayers: e.shapeBefore.zLayers, rCentral: e.shapeBefore.rCentral }).length + 1;
    recs++;
  }
}
say(`extract: ${recs} records, ${bytes} bytes as JSON lines`);

// 8. c/a_c quantization and the compactness of the -8 C runs over two mass intervals.
const ca = (z, r) => z / 2 / Math.sqrt(r * r + r + 1 / 3);
say(`c/a_c: 7 layers r 6 ${ca(7, 6).toFixed(6)}; r 7 ${ca(7, 7).toFixed(6)}; 9 layers r 8 ${ca(9, 8).toFixed(6)}; 15 layers r 9 ${ca(15, 9).toFixed(6)}`);
const p4 = load("p4-v7-m8-s20-n48");
for (const [run, m1, m2] of [[p4, 1000, 4000], [p4, 500, 2000], [e2, 1000, 4000], [e2, 500, 2000]]) {
  const i1 = firstAt(run, m1);
  let i2 = firstAt(run, m2);
  const reached = i2 >= 0;
  if (!reached) i2 = run.ev.length - 1;
  const v = run.ev.slice(i1, i2 + 1).map((e) => e.shapeBefore.cOverCirc);
  say(`${run.label} [${m1}, ${m2}]: c/a_c ${Math.min(...v).toFixed(6)} to ${Math.max(...v).toFixed(6)}, mass ${run.ev[i1].massBeforeSites.toFixed(1)} to ${run.ev[i2].massBeforeSites.toFixed(1)}, reached ${reached}`);
}

// 9. Ratios from the probe's comparison files: top-terrace against the uniform arms, 0.04375 um.
const f = (name) => JSON.parse(readFileSync(resolve(CMP, name), "utf8"));
const rB = f("e2-1000-4000-F-uniform-basal.json").results[0].ratioDm;
const rP = f("e2-1000-4000-F-uniform-prism.json").results[0].ratioDm;
const rT = f("e2-1000-4000-F-top-terrace.json").results[0].ratioDm;
say(`case C v7 at 0.04375: basal ${rB.toFixed(6)}, prism ${rP.toFixed(6)}, top-terrace ${rT.toFixed(6)}; top-terrace minus basal ${((rT - rB) * 100).toFixed(2)} points`);
say(`case C v7 literal gap: 0.35 below 0.04375 by ${pct((c7b[3] - c7b[0]) / c7b[3], 2)} (basal), ${pct((c7p[3] - c7p[0]) / c7p[3], 2)} (prism)`);
say(`node ${process.version}`);

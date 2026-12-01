// SCRATCH (drafter): read-only facts from the V4 probe's run records, for setting forecasts.
// Reads ../../v4-probe/runs/*.json and ../../v4-probe/ext/runs/*.json; writes nothing.
// 1. Shape metrics of every run (exact and batched), and batching errors against exact stepping.
// 2. The rim-top width on the brief's definition (item 7): the highest basal-up top-terrace run,
//    ties to the larger r, width in cells, time-weighted over 4 to 8 s (each classification in
//    force from its time to the next one's, the last to the run's end time).
//    Also the probe's own definition (second half of the solves by index, ties to the smaller r)
//    to check that this script reproduces terraces-t8.log.
import { readFileSync, readdirSync } from "node:fs";

const PROBE = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v4-probe";
const um = 1e-6;
const load = (p: string) => JSON.parse(readFileSync(p, "utf8"));

function shapeLine(name: string, r: any): string {
  const s = r.shape;
  return `${name.padEnd(26)} h ${String(r.grid.h / um).padEnd(5)} t ${Number(r.time).toFixed(3)} mode ${String(r.batchMode).padEnd(12)} solves ${String(r.solves).padStart(5)} events ${String(r.events).padStart(5)} ` +
    `L ${(s.halfLengthM / um).toFixed(4)} H0 ${(s.axisHeightM / um).toFixed(4)} D ${(s.hollowDepthM / um).toFixed(4)} R0 ${(s.equatorRadiusM / um).toFixed(4)} Rmax ${(s.maxRadiusM / um).toFixed(4)} V ${(s.volumeM3 / um ** 3).toFixed(2)} ` +
    `wall ${Number(r.wallS).toFixed(1)} s maxOuter ${Number(r.maxOuterFinal).toExponential(3)} maxBal ${Number(r.maxBalance).toExponential(3)} maxNewton ${r.maxNewton} restarts ${r.restarts} status ${r.status}`;
}

const runsDir = `${PROBE}/runs`;
const files = readdirSync(runsDir).filter((f) => f.endsWith(".json")).sort();
const runs: Record<string, any> = {};
console.log("=== 1. every probe run record (runs/*.json)");
for (const f of files) {
  const r = load(`${runsDir}/${f}`);
  runs[f.replace(/\.json$/, "")] = r;
  console.log(shapeLine(f, r));
}

console.log("\n=== batching error against exact stepping at 8 s, (batched - exact)/exact");
for (const h of ["0.4", "0.2", "0.1"]) {
  const ex = runs[`h${h}-s1-t8-K1`];
  if (!ex) continue;
  for (const k of ["K2", "K4", "K8", "K16", "K2-ff", "K4-ff", "K8-ff", "K16-ff"]) {
    const b = runs[`h${h}-s1-t8-${k}`];
    if (!b) continue;
    const rel = (key: string) => (100 * (b.shape[key] - ex.shape[key])) / ex.shape[key];
    console.log(
      `  h ${h} ${k.padEnd(7)} L ${rel("halfLengthM").toFixed(3)}%  D ${rel("hollowDepthM").toFixed(3)}%  R0 ${rel("equatorRadiusM").toFixed(3)}%  Rmax ${rel("maxRadiusM").toFixed(3)}%  V ${rel("volumeM3").toFixed(3)}%  H0 ${rel("axisHeightM").toFixed(3)}%  ` +
        `solves ${b.solves} vs ${ex.solves} (${((100 * b.solves) / ex.solves).toFixed(0)}%), wall ${b.wallS.toFixed(1)} vs ${ex.wallS.toFixed(1)} s`,
    );
  }
}

// ---------------------------------------------------------------------------------------------
// Rim-top width.
type Top = [number, number, number, number]; // kind, line, a, b
function rimTop(top: Top[], tieLarger: boolean): Top | null {
  let best: Top | null = null;
  for (const run of top) {
    if (run[0] !== 1) continue; // BASAL_UP
    if (best === null || run[1] > best[1]) best = run;
    else if (run[1] === best[1] && tieLarger && run[2] > best[2]) best = run;
  }
  return best;
}

function briefWidth(r: any, t0: number, t1: number) {
  const hist = r.terraceHistory as Array<{ t: number; top: Top[] }>;
  const tEnd = r.time as number;
  let sw = 0;
  let st = 0;
  let mn = Infinity;
  let mx = -Infinity;
  let missing = 0;
  const counts: Record<string, number> = {};
  for (let k = 0; k < hist.length; k++) {
    const a = hist[k]!.t;
    const b = k + 1 < hist.length ? hist[k + 1]!.t : tEnd;
    const lo = Math.max(a, t0);
    const hi = Math.min(b, t1);
    if (!(hi > lo)) continue;
    const run = rimTop(hist[k]!.top, true);
    if (run === null) {
      missing += hi - lo;
      continue;
    }
    const w = run[3] - run[2] + 1;
    sw += w * (hi - lo);
    st += hi - lo;
    mn = Math.min(mn, w);
    mx = Math.max(mx, w);
    counts[String(w)] = (counts[String(w)] ?? 0) + (hi - lo);
  }
  return { mean: sw / st, min: mn, max: mx, covered: st, missing, counts };
}

function probeWidth(r: any) {
  // terraces.mts: per solve dt to the next entry, second half of the entries by index, ties to the first found.
  const hist = r.terraceHistory as Array<{ t: number; top: Top[] }>;
  const tEnd = r.time as number;
  const w: Array<[number, number]> = [];
  for (let k = 0; k < hist.length; k++) {
    const dt = (k + 1 < hist.length ? hist[k + 1]!.t : tEnd) - hist[k]!.t;
    const run = rimTop(hist[k]!.top, false);
    if (run !== null) w.push([run[3] - run[2] + 1, dt]);
  }
  const start = Math.floor(w.length * 0.5);
  let sw = 0;
  let st = 0;
  for (let k = start; k < w.length; k++) {
    sw += w[k]![0] * w[k]![1];
    st += w[k]![1];
  }
  return sw / st;
}

console.log("\n=== 2. rim-top width (cells): brief's definition (4 to 8 s by time, ties to larger r) and the probe's (terraces-t8.log)");
for (const name of ["h0.4-s1-t8-K1", "h0.2-s1-t8-K1", "h0.1-s1-t8-K1", "h0.1-s1-t8-K2-ff", "h0.1-s1-t8-K4-ff", "h0.1-s1-t8-K8-ff", "h0.2-s1-t8-K4-ff", "h0.4-s1-t8-K4-ff", "h0.05-s1-t8-K4-ff"]) {
  const r = runs[name];
  if (!r) continue;
  const b = briefWidth(r, 4, 8);
  const fmt = Object.entries(b.counts)
    .sort((x, y) => Number(x[0]) - Number(y[0]))
    .map(([k, v]) => `${k}:${v.toFixed(2)}s`)
    .join(" ");
  console.log(
    `  ${name.padEnd(20)} brief ${b.mean.toFixed(2)} cells (min ${b.min}, max ${b.max}; covered ${b.covered.toFixed(3)} s, no rim top ${b.missing.toFixed(3)} s; ${fmt})   probe-definition ${probeWidth(r).toFixed(2)} cells`,
  );
}
console.log("  (2 to 4 s on the 4 s runs, for reference)");
for (const name of ["h0.4-s1-t4-K1", "h0.2-s1-t4-K1", "h0.1-s1-t4-K1", "h0.05-s1-t4-K1", "h0.1-s1-t8-K1", "h0.05-s1-t8-K4-ff"]) {
  const r = runs[name];
  if (!r) continue;
  const b = briefWidth(r, 2, 4);
  console.log(`  ${name.padEnd(20)} 2-4 s: ${b.mean.toFixed(2)} cells (min ${b.min}, max ${b.max}; no rim top ${b.missing.toFixed(3)} s)`);
}

// Extension rows.
console.log("\n=== 3. probe extension row records (ext/runs/*.json): top-level keys of one record");
const extDir = `${PROBE}/ext/runs`;
const extFiles = readdirSync(extDir).filter((f) => f.endsWith(".json")).sort();
const first = load(`${extDir}/${extFiles[0]}`);
console.log(`  ${extFiles[0]}: ${Object.keys(first).join(", ")}`);
for (const f of extFiles) {
  const r = load(`${extDir}/${f}`);
  const keys = Object.keys(r);
  const ro = r.readout ?? r.readouts ?? r.at4 ?? null;
  console.log(`  ${f}: wallS ${r.wallS !== undefined ? Number(r.wallS).toFixed(1) : "?"} solves ${r.solves ?? "?"}; readout keys ${ro ? Object.keys(ro).slice(0, 12).join(",") : "none"}; has ${keys.length} keys`);
}

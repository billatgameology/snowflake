// Reviser's arithmetic for the January protocol (scratch; not evidence). Recomputes every number the
// revision adds or changes, from the probe's compare.json and V4's committed table.json, read-only.
// Usage: node revise.mjs <probeDir> <v4 table.json>
import { readFileSync } from "node:fs";

const probeDir = process.argv[2];
const v4Path = process.argv[3];
const c = JSON.parse(readFileSync(`${probeDir}/compare.json`, "utf8"));
const t4 = JSON.parse(readFileSync(v4Path, "utf8"));

const UM = 1e6;
const pct = (x) => (x * 100).toFixed(4) + "%";
const pair = (coarse, fine) => (fine - coarse) / fine;
const f = (x, d = 6) => Number(x).toFixed(d);

// ---- V4 committed rows at 8 s (final state)
const v4 = {};
for (const r of t4.rows) {
  const s = r.states.find((st) => st.timeS === 8);
  v4[r.id] = { L: s.shape.halfLengthM * UM, H0: s.shape.axisHeightM * UM, D: s.shape.hollowDepthM * UM, R0: s.shape.equatorRadiusM * UM, marginZ: s.coreMargin.marginZM * UM, marginR: s.coreMargin.marginRM * UM };
}
const grids = ["0p4", "0p2", "0p1", "0p05"];
console.log("== V4 at 8 s, 0.1 -> 0.05 um pairs (unrounded), increments over four grids and their ratios");
const fin = {};
for (const fam of ["v4t", "v4u"]) {
  fin[fam] = {};
  for (const [name, get] of [["D", (r) => r.D], ["L-4", (r) => r.L - 4], ["H0-4", (r) => r.H0 - 4]]) {
    const xs = grids.map((g) => get(v4[`${fam}-${g}`]));
    const incs = xs.slice(1).map((x, k) => x - xs[k]);
    const ratios = incs.slice(1).map((x, k) => x / incs[k]);
    const p = pair(xs[2], xs[3]);
    fin[fam][name] = p;
    console.log(`${fam} ${name.padEnd(5)} values ${xs.map((x) => f(x)).join(", ")} | incs ${incs.map((x) => f(x)).join(", ")} | inc ratios ${ratios.map((x) => f(x, 4)).join(", ")} | finest pair ${pct(p)}`);
  }
}
console.log("midpoints of v4t's and v4u's finest pairs:");
for (const name of ["D", "L-4", "H0-4"]) console.log(`  ${name}: v4t ${pct(fin.v4t[name])}, v4u ${pct(fin.v4u[name])}, midpoint ${pct((fin.v4t[name] + fin.v4u[name]) / 2)}`);

// ---- The isolation reading's rule applied to the probe's 0.2 -> 0.1 um pairs at 8 s (all-top against v4t and v4u)
{
  const pr = (key, meas) => {
    const v = c.arms[key].measures[meas].map((x) => x * UM);
    return pair(v[1], v[2]);
  };
  console.log("\n== Isolation rule on the probe's 0.2 -> 0.1 um pairs at 8 s (absolute difference in percentage points)");
  for (const [name, meas] of [["D", "8:D"], ["L-4", "8:Lm4"], ["H0-4", "8:H0m4"]]) {
    const a = pr("all-top", meas) * 100;
    const tt = pr("v4t (0.4, 0.2, 0.1 um)", meas) * 100;
    const uu = pr("v4u (0.4, 0.2, 0.1 um)", meas) * 100;
    const dt = Math.abs(a - tt);
    const du = Math.abs(a - uu);
    console.log(`  ${name}: all-top ${f(a, 4)}%, v4t ${f(tt, 4)}% (distance ${f(dt, 4)}), v4u ${f(uu, 4)}% (distance ${f(du, 4)}) -> nearer ${dt < du ? "v4t" : du < dt ? "v4u" : "neither"}`);
  }
}

// ---- Probe candidates at 8 s
const arm = (key) => {
  const m = c.arms[key].measures;
  return { L: m["8:L"].map((x) => x * UM), D: m["8:D"].map((x) => x * UM), H0: m["8:H0"].map((x) => x * UM) };
};
const at = arm("all-top");
const sl = arm("slope R_w 0.4");

console.log("\n== F52 with H0 - 4 um at -12% to -1% (all-top)");
{
  const x01 = at.H0[2] - 4;
  const last = at.H0[2] - at.H0[1];
  const incFor = (p) => (p * x01) / (1 - p);
  const a = incFor(-0.12);
  const b = incFor(-0.01);
  console.log(`x(0.1) ${f(x01)}, last inc ${f(last)}; -12% admits inc ${f(a)} (${f(a / last, 4)} x last), -1% admits inc ${f(b)} (${f(b / last, 4)} x last)`);
}

console.log("\n== Trend scenario (next increment = last x last ratio) and repeat, at 8 s");
function scen(label, xs) {
  const i1 = xs[1] - xs[0];
  const i2 = xs[2] - xs[1];
  const trend = i2 * (i2 / i1);
  const rep = i2;
  console.log(`${label}: incs ${f(i1)}, ${f(i2)} (ratio ${f(i2 / i1, 4)}); repeat -> ${f(xs[2] + rep)} pair ${pct(rep / (xs[2] + rep))}; trend inc ${f(trend)} (${f(trend / i2, 4)} x last) -> ${f(xs[2] + trend)} pair ${pct(trend / (xs[2] + trend))}`);
  return { trend, rep };
}
scen("all-top D", at.D);
scen("all-top L-4", at.L.map((x) => x - 4));
scen("all-top H0-4", at.H0.map((x) => x - 4));
const slD = scen("slope D", sl.D);
const slL4 = scen("slope L-4", sl.L.map((x) => x - 4));
const slH4 = scen("slope H0-4", sl.H0.map((x) => x - 4));
console.log(`slope trend L at 0.05 um: ${f(sl.L[2] + slL4.trend)} um (uniform core 10.4 um in z)`);
// L implied by D's and H0's trends together (L = H0 + D)
{
  const Lfrom = sl.H0[2] + slH4.trend + sl.D[2] + slD.trend;
  console.log(`slope: L from D's trend plus H0's trend ${f(Lfrom)} um, L - 4 um pair ${pct((Lfrom - sl.L[2]) / (Lfrom - 4))}`);
}
// F54's admitted multiples, for reference
{
  const x01 = sl.D[2];
  const last = sl.D[2] - sl.D[1];
  const inc45 = (0.45 * x01) / 0.55;
  console.log(`slope D: 45% admits inc ${f(inc45)} = ${f(inc45 / last, 4)} x last`);
}

console.log("\n== Check 13 in z at 0.05 um (core 10.4 um = 208 cells; margin = (208 - (j+1)) h, j the highest filled or partly filled row)");
const h = 0.05;
const coreZ = 10.4;
function marginAt(L) {
  // highest partly filled cell: the row containing L (L strictly inside it); top edge = ceil(L/h) h
  const top = Math.ceil(L / h - 1e-9) * h;
  return coreZ - top;
}
for (const [name, a] of [["all-top", at], ["slope", sl]]) {
  const L1 = a.L[2];
  const lastL = a.L[2] - a.L[1];
  for (const m of [3, 2]) {
    const Lmax = coreZ - m;
    const inc = Lmax - L1;
    console.log(`${name}: a ${m} um margin fails when L passes ${f(Lmax, 2)} um: increment over L(0.1) = ${f(L1)} of ${f(inc)} um = ${f(inc / lastL, 4)} x the last (${f(lastL)}), an L - 4 um pair of ${pct(inc / (Lmax - 4))}`);
  }
  const rep = L1 + lastL;
  const L2 = a.L.map((x) => x - 4);
  const tr = L1 + (L2[2] - L2[1]) * ((L2[2] - L2[1]) / (L2[1] - L2[0]));
  console.log(`${name}: repeat L ${f(rep, 4)} um, margin ${f(marginAt(rep), 2)} um; trend L ${f(tr, 4)} um, margin ${f(marginAt(tr), 2)} um`);
}

console.log("\n== Load check");
{
  const at01 = c.costs.find((r) => r.id === "at-0p1");
  console.log(`at-0p1 wall ${at01.wallS} s over ${at01.solves} solves = ${f((at01.wallS / at01.solves) * 1000, 2)} ms per solve (wall)`);
  for (const a of c.projection.arms) {
    const proj = [a.lastRatioProj, a.growProj, a.v4tProj, a.routeProj].filter((x) => x !== null);
    console.log(`${a.arm}: 0.05 um projections ${proj.map((x) => f(x / 60, 2)).join(", ")} min; largest ${f(Math.max(...proj) / 60, 2)} min`);
  }
  console.log(`V4 v4t-0p05 measured 1879.9156710000002 s = ${f(1879.9156710000002 / 60, 2)} min (V4 results, F45)`);
  console.log(`34 min base: stop when the ratio exceeds ${f(60 / 34, 4)}`);
}

// V4's events files in the NAS owner manifest (optional fourth argument: the manifest's path).
if (process.argv[4]) {
  const man = JSON.parse(readFileSync(process.argv[4], "utf8"));
  let bytes = 0;
  let count = 0;
  let v4u05 = 0;
  for (const file of man.files) {
    if (/payload\/v4\/rows\/.*\.events\.json$/.test(file.path)) {
      bytes += file.bytes;
      count += 1;
      if (file.path.endsWith("/v4u-0p05.events.json")) v4u05 = file.bytes;
    }
  }
  console.log(`\n== V4 events files in the owner manifest: ${count} files, ${bytes} bytes (${f(bytes / 1e6, 1)} MB); v4u-0p05 ${v4u05} bytes (${f(v4u05 / 1e6, 1)} MB)`);
}

console.log("\n== WP4 registered rows' wall time so far (results pages)");
{
  // V1-V3: evidence/phase10-axisymmetric-v1/README.md line 145 (F29, 148.3 s); V1b: evidence/phase10-axisymmetric-v1b/README.md
  // line 107 (295.8 s); V4: evidence/phase10-axisymmetric-v4/README.md line 198 (F45, 5118.1 s); V5:
  // evidence/phase10-axisymmetric-v5/README.md line 302 (F50, 9237.1 s).
  const parts = { "V1-V3": 148.3, V1b: 295.8, V4: 5118.1, V5: 9237.1 };
  const sum = Object.values(parts).reduce((x, y) => x + y, 0);
  console.log(`${JSON.stringify(parts)} sum ${f(sum, 1)} s = ${f(sum / 3600, 3)} core-hours; with January's about 3 (under 5): ${f(sum / 3600 + 3, 2)} to ${f(sum / 3600 + 5, 2)}`);
}

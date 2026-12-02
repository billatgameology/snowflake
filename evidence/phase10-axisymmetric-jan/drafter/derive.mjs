// Drafter's arithmetic for the January protocol draft (scratch; not evidence).
// Reads the probe's compare.json and V4's committed table.json read-only, prints derived values.
import { readFileSync } from "node:fs";

const probeDir = process.argv[2];
const v4Table = process.argv[3];
const c = JSON.parse(readFileSync(`${probeDir}/compare.json`, "utf8"));
const t4 = JSON.parse(readFileSync(v4Table, "utf8"));

const um = (x) => x * 1e6;
const pair = (coarse, fine) => (fine - coarse) / fine;
const fmt = (x, d = 6) => Number(x).toFixed(d);

console.log("arms in compare.json:", Object.keys(c.arms));
for (const [arm, rec] of Object.entries(c.arms)) {
  console.log(`\n== ${arm} rows ${rec.rows.join(", ")}`);
  for (const key of Object.keys(rec.measures)) {
    const v = rec.measures[key];
    if (!key.startsWith("8:") && !key.startsWith("4:")) continue;
    const scale = key.endsWith(":V") ? 1e18 : 1e6;
    const vals = v.map((x) => x * scale);
    const incs = vals.slice(1).map((x, k) => x - vals[k]);
    const prs = vals.slice(1).map((x, k) => pair(vals[k], x) * 100);
    console.log(`${key.padEnd(8)} ${vals.map((x) => fmt(x, 6)).join("  ")} | inc ${incs.map((x) => fmt(x, 6)).join(", ")} | pairs% ${prs.map((x) => fmt(x, 3)).join(", ")}`);
  }
}

// Admitted next increment for a pair range p in [lo, hi] given the 0.1 um value x01 (fine value at 0.05 is x01 + inc):
// p = inc / (x01 + inc)  =>  inc = p x01 / (1 - p)
const incFor = (p, x01) => (p * x01) / (1 - p);
function admit(label, x01, lastInc, lo, hi) {
  const a = incFor(lo, x01);
  const b = incFor(hi, x01);
  console.log(`${label}: x(0.1) ${fmt(x01, 6)}, last inc ${fmt(lastInc, 6)}; pair ${lo * 100}%..${hi * 100}% admits inc ${fmt(a, 4)}..${fmt(b, 4)} = ${fmt(a / lastInc, 2)}..${fmt(b / lastInc, 2)} x last; x(0.05) ${fmt(x01 + a, 4)}..${fmt(x01 + b, 4)}`);
}
function scen(label, vals) {
  const [x4, x2, x1] = vals;
  const i1 = x2 - x4;
  const i2 = x1 - x2;
  const out = [];
  for (const [name, inc] of [["repeat", i2], ["ratio as last", i2 * (i2 / i1)], ["x0.919 (v4t D last)", i2 * 0.919], ["half", i2 / 2]]) {
    out.push(`${name}: inc ${fmt(inc, 4)} -> x ${fmt(x1 + inc, 4)} pair ${fmt((inc / (x1 + inc)) * 100, 2)}%`);
  }
  console.log(`${label}: ${out.join("; ")}`);
}

const at = c.arms["all-top"].measures;
const sl = c.arms["slope R_w 0.4"]?.measures ?? c.arms["slope"]?.measures;
const m = (rec, key) => rec[key].map((x) => x * 1e6);
console.log("\n== scenarios for the 0.05 um row (8 s)");
for (const [name, rec] of [["all-top", at], ["slope", sl]]) {
  if (!rec) continue;
  const D = m(rec, "8:D");
  const L = m(rec, "8:L");
  const H0 = m(rec, "8:H0");
  const R0 = m(rec, "8:R0");
  scen(`${name} D`, D);
  scen(`${name} L-4`, L.map((x) => x - 4));
  scen(`${name} H0-4`, H0.map((x) => x - 4));
  scen(`${name} L`, L);
  scen(`${name} R0`, R0);
  console.log(`${name} D pass bound at 0.05: D(0.05) < D(0.1)/0.95 = ${fmt(D[2] / 0.95, 4)}, i.e. inc < ${fmt(D[2] / 0.95 - D[2], 4)}`);
  console.log(`${name} L pass bound at 0.05: inc < ${fmt(L[2] / 0.95 - L[2], 4)}`);
}

console.log("\n== admitted ranges for draft forecasts");
{
  const D = m(at, "8:D");
  admit("all-top D", D[2], D[2] - D[1], 0.12, 0.2);
  const L4 = m(at, "8:L").map((x) => x - 4);
  admit("all-top L-4", L4[2], L4[2] - L4[1], 0.1, 0.18);
  const H4 = m(at, "8:H0").map((x) => x - 4);
  admit("all-top H0-4", H4[2], H4[2] - H4[1], -0.12, -0.02);
}
if (sl) {
  const D = m(sl, "8:D");
  admit("slope D", D[2], D[2] - D[1], 0.1, 0.45);
  const L4 = m(sl, "8:L").map((x) => x - 4);
  admit("slope L-4", L4[2], L4[2] - L4[1], 0.08, 0.35);
  const H4 = m(sl, "8:H0").map((x) => x - 4);
  admit("slope H0-4", H4[2], H4[2] - H4[1], -0.12, -0.02);
}

console.log("\n== costs");
let sum = 0;
for (const row of c.costs) {
  console.log(`${row.id} wall ${fmt(row.wallS, 2)} s, solves ${row.solves}, ms/solve ${fmt(row.msPerSolve, 1)}, rss ${row.rss}`);
}
console.log("projection keys", Object.keys(c.projection));
for (const [k, v] of Object.entries(c.projection)) console.log(k, JSON.stringify(v));

// V4 committed control wall times (table.json rows' run blocks are in the row records; table may carry them).
console.log("\n== V4 table.json top-level keys", Object.keys(t4));

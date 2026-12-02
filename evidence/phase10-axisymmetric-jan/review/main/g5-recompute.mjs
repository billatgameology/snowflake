// Independent recomputation of G5's reading from the twenty row records. No harness imports.
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";

const W = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const EV = W + "/evidence/phase10-axisymmetric-jan";
const table = JSON.parse(readFileSync(EV + "/table.json", "utf8"));
const out = [];
const log = (...a) => { const s = a.join(" "); out.push(s); console.log(s); };

const fams = { jat: "all-top", jsl: "slope", v4t: "top-terrace", v4u: "uniform-facet", v4k: "constant" };
const tags = ["0p4", "0p2", "0p1", "0p05"];
const rows = {};
let shaDiff = 0;
for (const c of table.consumed) {
  const f = EV + "/rows/" + c.id + ".row.json";
  const buf = readFileSync(f);
  const sha = createHash("sha256").update(buf).digest("hex");
  const outPath = W + "/" + c.source;
  let outSha = "n/a";
  if (existsSync(outPath)) outSha = createHash("sha256").update(readFileSync(outPath)).digest("hex");
  if (sha !== c.rowSha256 || (outSha !== "n/a" && outSha !== sha)) { shaDiff++; log("SHA DIFF", c.id, sha, c.rowSha256, outSha); }
  rows[c.id] = JSON.parse(buf);
  const r = rows[c.id];
  if (r.field.sha256 !== c.fieldSha256 || r.events.sha256 !== c.eventsSha256) { shaDiff++; log("FIELD/EVENTS SHA DIFF in table.consumed vs row", c.id); }
  if (r.run.commit !== "4096f4aad874151266999c3506ae467420756ea1" || r.run.clean !== true) log("COMMIT/CLEAN DIFF", c.id);
}
log("row sha256 checks: 20 rows, differences =", shaDiff);

const M = (id, st) => {
  const r = rows[id];
  const s = r.states.find((x) => x.name === st);
  const sh = s.shape;
  return { L: sh.halfLengthM, R0: sh.equatorRadiusM, D: sh.hollowDepthM, H0: sh.axisHeightM };
};
const pair = (fine, coarse) => (fine - coarse) / fine;

const res = {};
for (const fam of Object.keys(fams)) {
  const r = {};
  for (const [st, key] of [["final", "8"], ["readout", "4"]]) {
    const a = M(fam + "-0p1", st), b = M(fam + "-0p05", st);
    r[key] = {
      L: pair(b.L, a.L), R0: pair(b.R0, a.R0), D: pair(b.D, a.D),
      Lg: pair(b.L - 4e-6, a.L - 4e-6), R0g: pair(b.R0 - 2e-6, a.R0 - 2e-6), H0g: pair(b.H0 - 4e-6, a.H0 - 4e-6),
      vals01: a, vals005: b,
    };
  }
  res[fam] = r;
  const r8 = r["8"], r4 = r["4"];
  const conv8 = ["L", "R0", "D"].every((k) => Math.abs(r8[k]) < 0.05);
  const conv4 = ["L", "R0", "D"].every((k) => Math.abs(r4[k]) < 0.05);
  const growthBig = ["Lg", "R0g", "H0g"].some((k) => Math.abs(r8[k]) >= 0.05);
  const labels = [];
  if (conv8 && growthBig) labels.push("passes V4's test, growth not converged");
  if (conv8 && !conv4) labels.push("at 8 s only");
  log(`\n${fams[fam]} (${fam}) 8 s pairs: L ${(r8.L * 100).toFixed(4)} R0 ${(r8.R0 * 100).toFixed(4)} D ${(r8.D * 100).toFixed(4)} | L-4 ${(r8.Lg * 100).toFixed(4)} R0-2 ${(r8.R0g * 100).toFixed(4)} H0-4 ${(r8.H0g * 100).toFixed(4)}`);
  log(`   4 s pairs: L ${(r4.L * 100).toFixed(4)} R0 ${(r4.R0 * 100).toFixed(4)} D ${(r4.D * 100).toFixed(4)} | L-4 ${(r4.Lg * 100).toFixed(4)} R0-2 ${(r4.R0g * 100).toFixed(4)} H0-4 ${(r4.H0g * 100).toFixed(4)}`);
  log(`   converged@8=${conv8} converged@4=${conv4} labels=${JSON.stringify(labels)}`);
  log(`   8 s values 0.1/0.05 um: L ${a8(r8, "L")} R0 ${a8(r8, "R0")} D ${a8(r8, "D")}`);
}
function a8(r, k) { return `${r.vals01[k]} / ${r.vals005[k]}`; }

// Compare with table.g5
const cmp = (name, mine, theirs) => { const d = Math.abs(mine - theirs); if (d > 1e-12) log("DIFF", name, mine, theirs); return d; };
let maxd = 0;
for (const cand of table.g5.candidates.concat(table.g5.controls)) {
  const fam = cand.family;
  const r8 = res[fam]["8"], r4 = res[fam]["4"];
  for (const cl of cand.clauses) maxd = Math.max(maxd, cmp(fam + " " + cl.measure + " 8s", r8[cl.measure], cl.pair));
  for (const cl of cand.clausesAtReadout) maxd = Math.max(maxd, cmp(fam + " " + cl.measure + " 4s", r4[cl.measure], cl.pair));
  const map = { "L-4um": "Lg", "R0-2um": "R0g", "H0-4um": "H0g" };
  for (const gp of cand.growthPairs) maxd = Math.max(maxd, cmp(fam + " " + gp.measure, r8[map[gp.measure]], gp.pair));
  log(`table reading ${fam}: ${cand.reading} labels=${JSON.stringify(cand.labels)} notRead=${JSON.stringify(cand.notReadBecause)}`);
}
log("max |mine - table| over clause/growth pairs:", maxd);

// Precondition
for (const id of ["jat-0p1", "jat-0p05", "jsl-0p1", "jsl-0p05"]) log("D>0", id, rows[id].states.find((s) => s.name === "final").shape.hollowDepthM > 0);

// facet-law solves and share from events (out/)
function slopeEvents(id, dir) {
  const p = W + "/out/phase10-axisymmetric-jan/" + dir + "/" + id + ".events.json";
  const sha = createHash("sha256").update(readFileSync(p)).digest("hex");
  const e = JSON.parse(readFileSync(p, "utf8"));
  return { sha, events: e.events };
}
for (const [id, dir] of [["jsl-0p1", "rows/f"], ["jsl-0p05", "rows/b"]]) {
  const { sha, events } = slopeEvents(id, dir);
  log(id, "events sha matches row record:", sha === rows[id].events.sha256);
  const keys = Object.keys(events[10].slope);
  if (id === "jsl-0p1") log("slope keys:", keys.join(","));
  let n48 = 0, n48x = 0, n48gmin = 0;
  const times = events.map((e) => e.timeS);
  let numTW = 0, denTW = 0, wsum = 0;
  for (let k = 0; k < events.length; k++) {
    const ev = events[k];
    const g = ev.slope.gs ?? ev.slope.g;
    if (!g) { log("no g array"); break; }
    const inc = ev.timeS >= 4 && ev.timeS <= 8;
    const incStrict = ev.timeS > 4 && ev.timeS <= 8;
    const low = g.some((x) => x < 0.1);
    if (inc && low) n48++;
    if (incStrict && low) n48x++;
    // time weight: state held from this solve's time until next event time, clipped to [4,8]
    const t0 = ev.timeS, t1 = k + 1 < events.length ? events[k + 1].timeS : 8;
    const lo = Math.max(t0, 4), hi = Math.min(t1, 8);
    const w = Math.max(0, hi - lo);
    if (w > 0) { numTW += w * g.filter((x) => x < 0.1).length; denTW += w * g.length; wsum += w; }
  }
  log(id, "solves with some g<0.1 at time in [4,8]:", n48, " in (4,8]:", n48x, " table:", id === "jsl-0p1" ? 419 : 1789);
  log(id, "forward-held time-weighted facet-law share:", numTW / denTW, "table 0.1129 (jsl-0p05), 0.0544 (jsl-0p1)");
}

// Isolation reading
const ct = res["v4t"]["8"], cu = res["v4u"]["8"], cat = res["jat"]["8"];
const iso = [];
for (const k of ["D", "Lg", "H0g"]) {
  const dt = Math.abs(cat[k] - ct[k]) * 100, du = Math.abs(cat[k] - cu[k]) * 100;
  iso.push([k, dt.toFixed(4), du.toFixed(4), dt < du ? "v4t" : dt > du ? "v4u" : "tie"]);
}
log("isolation (pp to v4t, pp to v4u, call):", JSON.stringify(iso));

// triggers
for (const fam of ["jat", "jsl"]) {
  const r = res[fam]["8"];
  const fire = Math.abs(r.Lg) < 0.05 && Math.abs(r.D) >= 0.05 && Math.abs(r.H0g) >= 0.05;
  log(`floor-arm trigger for ${fam}:`, fire);
}

// Forecast marks
const allConv = (id) => rows[id].growth.status === "reached" && rows[id].growth.failure === null && rows[id].states.length === 2;
const j = res["jat"]["8"], s = res["jsl"]["8"];
const inR = (x, lo, hi) => x >= lo && x <= hi;
log("F51", Math.abs(j.D) >= 0.05);
log("F52", inR(j.D, 0.12, 0.20), inR(j.Lg, 0.10, 0.18), inR(j.H0g, -0.12, -0.01));
log("F53", Math.abs(s.D) >= 0.05);
log("F54", inR(s.D, 0.10, 0.45), inR(s.Lg, 0.08, 0.35), inR(s.H0g, -0.12, -0.02), "H0g=", s.H0g);
let wall = 0, maxw = 0, maxId = "";
for (const id of Object.keys(rows)) { const w = rows[id].run.wallSeconds; wall += w; if (w > maxw) { maxw = w; maxId = id; } }
log("F58 sum wall", wall, "s =", wall / 3600, "core-h; longest", maxId, maxw, "all <3600:", maxw < 3600, " <12600:", wall < 12600);
for (const id of Object.keys(rows)) if (!allConv(id)) log("growth not reached/converged flag?", id, rows[id].growth.status);
// every growth solve converged: largest measures in row growth
for (const id of Object.keys(rows)) { const lg = rows[id].growth.largest; if (!(lg.outerMeasure <= 1e-11 && lg.balance <= 1e-9)) log("LARGEST OVER LIMIT", id, JSON.stringify(lg)); }
// F55/F56 rows' readings from record
log("F55 jsl-0p05 facetLawShare (row record):", rows["jsl-0p05"].readings.facetLawShare);
log("rimTop time-weighted widths from row records (um):");
for (const id of ["jat-0p05", "jsl-0p05"]) log(id, JSON.stringify(Object.keys(rows[id].readings)));

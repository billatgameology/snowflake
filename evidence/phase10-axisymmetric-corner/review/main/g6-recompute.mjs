// Recompute G6's reading, the isolation and F59-F63 from the 24 row records alone (no harness imports).
import fs from "fs";
import crypto from "crypto";
const ROOT = new URL("../../", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const L = [];
const say = (s) => { L.push(s); console.log(s); };
const rowsDir = ROOT + "rows/";
const table = JSON.parse(fs.readFileSync(ROOT + "table.json", "utf8"));
const rec = {};
for (const f of fs.readdirSync(rowsDir)) rec[f.replace(".row.json", "")] = JSON.parse(fs.readFileSync(rowsDir + f, "utf8"));
const H = ["0p4", "0p2", "0p1", "0p05"];
const m8 = (id) => { const s = rec[id].states.find((x) => x.timeS === 8); return { L: s.shape.halfLengthM, R0: s.shape.equatorRadiusM, D: s.shape.hollowDepthM, H0: s.shape.axisHeightM }; };
const m4 = (id) => { const s = rec[id].states.find((x) => x.timeS === 4); return { L: s.shape.halfLengthM, R0: s.shape.equatorRadiusM, D: s.shape.hollowDepthM, H0: s.shape.axisHeightM }; };
const pair = (fine, coarse) => (fine - coarse) / fine;
const um = 1e-6;
const growthPair = (f, h, t, key, off) => { const a = t(`${f}-${h[0]}`)[key] - off, b = t(`${f}-${h[1]}`)[key] - off; return pair(a, b); };
// 1. The 24 ids, each once; names
say(`row records read: ${Object.keys(rec).length}`);
// 2. Converged test at 8 s and 4 s on fcb 0.1 vs 0.05
function converged(t) {
  const out = {};
  for (const k of ["L", "R0", "D"]) {
    const fine = t("fcb-0p05")[k], coarse = t("fcb-0p1")[k];
    out[k] = { fine, coarse, pair: (fine - coarse) / fine, under: Math.abs(fine - coarse) < 0.05 * fine };
  }
  return out;
}
const c8 = converged(m8), c4 = converged(m4);
say("fcb converged test at 8 s: " + JSON.stringify(c8));
say("fcb converged test at 4 s: " + JSON.stringify(c4));
const pass8 = Object.values(c8).every((x) => x.under), pass4 = Object.values(c4).every((x) => x.under);
const gp = (key, off) => { const a = m8("fcb-0p05")[key] - off, b = m8("fcb-0p1")[key] - off; return { pair: (a - b) / a, big: Math.abs((a - b) / a) >= 0.05 }; };
const growth = { "L-4um": gp("L", 4 * um), "R0-2um": gp("R0", 2 * um), "H0-4um": gp("H0", 4 * um) };
say("fcb growth pairs at 8 s: " + JSON.stringify(growth));
// precondition
const pre = ["fcb-0p1", "fcb-0p05"].map((id) => { const r = rec[id].readings.precondition; return { id, D: m8(id).D, Dpos: m8(id).D > 0, solvesInWindow: r.solvesInWindow, solvesWithCornerCell: r.solvesWithCornerCell, solvesWithKinkCell: r.solvesWithKinkCell, solvesWithConcaveCell: rec[id].readings.solvesWithConcaveCell }; });
say("precondition: " + JSON.stringify(pre));
const precondition = pre.every((p) => p.Dpos && p.solvesWithCornerCell > 0);
// named failure / refusal
const failures = Object.entries(rec).filter(([id, r]) => r.growth.status !== "reached" || r.growth.failure !== null).map(([id]) => id);
say("rows with non-reached status or a failure: " + JSON.stringify(failures));
let reading, labels = [];
if (!precondition || failures.some((i) => i.startsWith("fcb"))) reading = "not read";
else if (!pass8) reading = "not converged";
else { reading = "converged"; if (Object.values(growth).some((g) => g.big)) labels.push("passes V4's test, growth not converged"); if (!pass4) labels.push("at 8 s only"); }
say(`G6 reading recomputed: ${reading} labels ${JSON.stringify(labels)}; table: ${table.g6.candidate.reading} ${JSON.stringify(table.g6.candidate.labels)}`);
// compare numbers with table clauses
for (const c of table.g6.candidate.clauses) say(`  table clause ${c.measure}: pair ${c.pair} vs mine ${c8[c.measure].pair} diff ${Math.abs(c.pair - c8[c.measure].pair)}; fine/coarse equal: ${c.fine === c8[c.measure].fine && c.coarse === c8[c.measure].coarse}`);
for (const c of table.g6.candidate.clausesAtReadout) say(`  table 4 s clause ${c.measure}: pair ${c.pair} vs mine ${c4[c.measure].pair} diff ${Math.abs(c.pair - c4[c.measure].pair)}`);
for (const g of table.g6.candidate.growthPairs) say(`  table growth ${g.measure}: pair ${g.pair} vs mine ${growth[g.measure].pair}  diff ${Math.abs(g.pair - growth[g.measure].pair)}`);
// 3. Isolation
say("\nIsolation (0.1 -> 0.05 um pairs at 8 s)");
const iso = [];
const meas = [["D", "D", 0], ["L-4um", "L", 4 * um], ["H0-4um", "H0", 4 * um]];
for (const [name, key, off] of meas) {
  const p = (f) => { const a = m8(`${f}-0p05`)[key] - off, b = m8(`${f}-0p1`)[key] - off; return (a - b) / a; };
  const c = p("fcb"), a = p("jat"), u = p("v4u");
  const da = Math.abs(c - a) * 100, du = Math.abs(c - u) * 100;
  const call = da < du ? "all-top" : du < da ? "uniform-facet" : "neither";
  iso.push(call);
  const tc = table.isolation.calls.find((x) => x.measure === name);
  say(`${name}: fcb ${c} jat ${a} v4u ${u}; pts from all-top ${da}, from uniform ${du}: ${call}; table ${tc.call} (${tc.nearness.toFirstPoints}, ${tc.nearness.toSecondPoints}); pair diffs ${Math.abs(tc.candidate - c)}, ${Math.abs(tc.first - a)}, ${Math.abs(tc.second - u)}`);
}
const isoReading = iso.every((x) => x === "all-top") ? "like all-top" : iso.every((x) => x === "uniform-facet") ? "like uniform-facet" : "mixed";
say(`isolation recomputed: ${isoReading}; table ${table.isolation.reading}`);
// 4. Forecasts
say("\nForecasts");
const pD = c8.D.pair, pL = growth["L-4um"].pair, pH = growth["H0-4um"].pair;
const solvesConverged = (id) => rec[id].growth.status === "reached" && rec[id].growth.failure === null && rec[id].growth.largest.outerMeasure <= 1e-11 && rec[id].growth.largest.balance <= 1e-9;
say(`fcb-0p05 converged-solves condition: ${solvesConverged("fcb-0p05")} (outer ${rec["fcb-0p05"].growth.largest.outerMeasure}, balance ${rec["fcb-0p05"].growth.largest.balance})`);
say(`F59: D pair ${pD} >= 0.05 -> ${pD >= 0.05 && solvesConverged("fcb-0p05") && solvesConverged("fcb-0p1")}`);
say(`F60: D ${pD} in [0.10,0.30] ${pD >= 0.1 && pD <= 0.3}; L-4 ${pL} in [0.08,0.24] ${pL >= 0.08 && pL <= 0.24}; H0-4 ${pH} in [-0.12,-0.03] ${pH >= -0.12 && pH <= -0.03}`);
say(`F61: ${isoReading === "like all-top"}`);
const r05 = rec["fcb-0p05"].readings;
say(`F62: concave solves ${r05.solvesWithConcaveCell}; kink solves ${r05.precondition.solvesWithKinkCell}/${r05.precondition.solvesInWindow}; kink mean ${r05.kink.mean.mean} in [15,40] ${r05.kink.mean.mean >= 15 && r05.kink.mean.mean <= 40}`);
const reg = ["fcb", "jat", "jsl", "v4t", "v4u", "v4k"].flatMap((f) => H.map((h) => `${f}-${h}`));
let sum = 0, allUnder = true;
for (const id of reg) { const w = rec[id].run.wallSeconds; sum += w; if (!(w < 3600)) allUnder = false; }
say(`F63: ids ${reg.length} present ${reg.every((i) => rec[i])}; every row < 3600 s ${allUnder}; sum ${sum} s = ${sum / 3600} core-h < 4: ${sum < 14400}; longest ${reg.map((i) => [i, rec[i].run.wallSeconds]).sort((a, b) => b[1] - a[1])[0]}`);
// all rows converged? 
say("all 24 rows: every solve converged " + reg.every(solvesConverged));
// forecast outcomes in table
for (const f of table.forecasts) say(`table ${f.id}: ${f.outcome} (${f.clausesInside}/${f.clauses})`);
fs.writeFileSync(new URL("./g6-recompute.log", import.meta.url), L.join("\n") + "\n");

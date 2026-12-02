// Challenge (numerics), scratch: check 13's margins at 8 s on the reruns, and the all-top L at
// 0.05 um at which a 3 um margin (60 whole cells of the 208-cell core in z) fails.
import { readFileSync } from "node:fs";
const dir = process.argv[2];
for (const id of ["at-0p4", "at-0p2", "at-0p1", "sl-0p4", "sl-0p2", "sl-0p1"]) {
  const r = JSON.parse(readFileSync(`${dir}/${id}.json`, "utf8"));
  const s = r.states.find((x) => x.timeS === 8);
  console.log(`${id}: 8 s L ${(s.shape.L * 1e6).toFixed(5)} um; margin r ${(s.margin.marginRM * 1e6).toFixed(2)} um (${s.margin.marginRCells} cells), z ${(s.margin.marginZM * 1e6).toFixed(2)} um (${s.margin.marginZCells} cells)`);
}
// At 0.05 um the core is 208 cells in z; 3 um is 60 whole cells, so the highest filled or partly
// filled cell must have j <= 147 (top edge <= 7.40 um). At 8 s every boundary cell has a non-zero
// fill (the cut advances them), so L >= 7.40 um puts a partly filled cell at j >= 148.
const L01 = JSON.parse(readFileSync(`${dir}/at-0p1.json`, "utf8")).states.find((x) => x.timeS === 8).shape.L * 1e6;
const L02 = JSON.parse(readFileSync(`${dir}/at-0p2.json`, "utf8")).states.find((x) => x.timeS === 8).shape.L * 1e6;
const last = L01 - L02;
const limit = 148 * 0.05;
console.log(`all-top: L(0.1) ${L01.toFixed(5)} um, last increment ${last.toFixed(5)} um; a 3 um margin fails at 0.05 um when L >= ${limit.toFixed(2)} um, an increment >= ${(limit - L01).toFixed(5)} um = ${((limit - L01) / last).toFixed(3)} x the last, an L - 4 um pair >= ${(100 * (limit - L01) / (limit - 4)).toFixed(2)}%`);
for (const [name, inc] of [["repeat", last], ["ratio as last", last * last / (L02 - JSON.parse(readFileSync(`${dir}/at-0p4.json`, "utf8")).states.find((x) => x.timeS === 8).shape.L * 1e6)]]) {
  const L = L01 + inc;
  const j = Math.floor(L / 0.05 + 1e-12);
  console.log(`   ${name}: L(0.05) ${L.toFixed(4)} um, highest partly filled cell j ${j}, margin ${208 - (j + 1)} cells = ${((208 - (j + 1)) * 0.05).toFixed(2)} um`);
}

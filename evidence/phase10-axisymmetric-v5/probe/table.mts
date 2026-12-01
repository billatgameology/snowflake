// SCRATCH: one table from every comparison file cmp/<case>-{A,B,C,D,E}.json (not evidence).
// Ratio = solver-axi mass growth over the oracle's geometric mass growth between t1 and t2;
// "dem" = over the oracle's kinetic-demand integral; "start" = solver-axi start mass error.
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const dir = resolve("cmp");
const files = readdirSync(dir).filter((f) => /^(p1|p2|e2|p5)-\d+-\d+-[A-F](-[a-z-]+)?\.json$/.test(f)).sort();
type Row = { case: string; policy: string; T: number; h: number; rule: string; fill: string; arm: string; ratio: number; dem: number; start: number; solves: number; wall: number };
const rows: Row[] = [];
const cases = new Map<string, any>();
for (const f of files) {
  const j = JSON.parse(readFileSync(resolve(dir, f), "utf8"));
  const key = f.replace(/-[A-F](-[a-z-]+)?\.json$/, "");
  cases.set(key, j);
  for (const r of j.results) {
    if (r.status !== "reached") continue;
    rows.push({ case: key, policy: j.spec.surfacePolicy === "balance-hv-facet-v7" ? "v7" : "v6", T: j.spec.tempC, h: r.h, rule: r.rule, fill: r.fill ?? "centre", arm: r.arm, ratio: r.ratioDm, dem: r.ratioDmDemand, start: r.vStartM3 / j.m1 - 1, solves: r.solves, wall: r.wallS });
  }
}
for (const [key, j] of cases) {
  console.log(`${key}: ${j.spec.surfacePolicy} T ${j.spec.tempC} sigma ${j.spec.sigmaInfinity}; t1 ${j.t1.toFixed(4)} s (mass ${(j.m1 / ((Math.sqrt(3) / 2) * (0.35e-6) ** 3)).toFixed(1)} sites, layers ${j.shape1.zLayers}, r ${j.shape1.r1}, c/R_eq ${(j.shape1.cOr / j.shape1.rEq).toFixed(3)}), ` +
    `t2 ${j.t2.toFixed(4)} s (layers ${j.shape2.zLayers}, r ${j.shape2.rCentral}, c/a_c ${j.shape2.cOverCirc.toFixed(3)}); dm ${(j.dmOracle * 1e18).toFixed(3)} um3, demand ${(j.dmDemand * 1e18).toFixed(3)} um3`);
}
console.log("");
console.log("case            pol  T   h(um)   rule    fill      arm            ratio   vs-demand  start   solves wall(s)");
const seen = new Set<string>();
for (const r of rows.sort((a, b) => a.case.localeCompare(b.case) || b.h - a.h || a.rule.localeCompare(b.rule) || a.fill.localeCompare(b.fill) || a.arm.localeCompare(b.arm))) {
  const k = `${r.case}|${r.h}|${r.rule}|${r.fill}|${r.arm}`;
  if (seen.has(k)) continue; // B and A repeat the eqarea/apothem centre rows at 0.175 when the fills coincide
  seen.add(k);
  console.log(`${r.case.padEnd(15)} ${r.policy}  ${String(r.T).padEnd(3)} ${String(r.h).padEnd(7)} ${r.rule.padEnd(7)} ${r.fill.padEnd(9)} ${r.arm.padEnd(14)} ${r.ratio.toFixed(4)}  ${r.dem.toFixed(4)}     ${(100 * r.start).toFixed(2).padStart(6)}%  ${String(r.solves).padStart(5)} ${r.wall.toFixed(1).padStart(6)}`);
}

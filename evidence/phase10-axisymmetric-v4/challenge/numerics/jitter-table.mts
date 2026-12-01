// SCRATCH (numerics challenge): the jitter runs against their unperturbed baselines. For each run:
// solves, events, the relative change of L, D, R0, V at 8 s and of D at 4 s, whether the top-terrace
// runs equal the baseline's at every solve (first differing solve), and the floor-plateau time.
// Baselines: runs/tt-<h>-j0.json for top-terrace; for uniform-facet and constant, the extension's
// unperturbed row records (../../v4-probe/ext/runs/v4u-<h>.json, v4k-<h>.json, full precision).
// Usage: node jitter-table.mts
import { readFileSync, readdirSync } from "node:fs";

const um = 1e-6;
const dir = "runs/";
const ext = "../../v4-probe/ext/runs/";
const idOf = (h: number) => (h === 0.4 ? "0p4" : h === 0.2 ? "0p2" : h === 0.1 ? "0p1" : "0p05");
const extShape = (sh: any) => ({ L: sh.halfLengthM / um, D: sh.hollowDepthM / um, R0: sh.equatorRadiusM / um, V: sh.volumeM3 / um ** 3 });
const plateau = (r: any) => {
  const hist = r.terraceHistory as Array<{ t: number; top: number[][] }>;
  let tPl = 0;
  for (let k = 0; k < hist.length; k++) {
    const e = hist[k]!;
    const dt = (k + 1 < hist.length ? hist[k + 1]!.t : r.time) - e.t;
    const basal = e.top.filter((x) => x[0] === 1);
    if (!basal.length) continue;
    const hi = Math.max(...basal.map((x) => x[1] as number));
    if (basal.find((x) => x[2] === 0 && (x[1] as number) < hi)) tPl += dt;
  }
  return tPl;
};
const files = readdirSync(dir).filter((f) => f.endsWith(".json") && !f.includes("-j0.")).sort();
const pct = (a: number, b: number) => `${((100 * (a - b)) / b).toFixed(4)}%`;
let maxRel: Record<string, number> = {};
for (const f of files) {
  const r = JSON.parse(readFileSync(dir + f, "utf8"));
  let base8: any;
  let base4: any = null;
  let baseRuns: any = null;
  let baseSolves: number;
  if (r.arm === "top-terrace") {
    const b = JSON.parse(readFileSync(`${dir}tt-${idOf(r.h)}-j0.json`, "utf8"));
    base8 = b.t8;
    base4 = b.t4;
    baseRuns = b;
    baseSolves = b.solves;
  } else {
    const b = JSON.parse(readFileSync(`${ext}${r.arm === "uniform-facet" ? "v4u" : "v4k"}-${idOf(r.h)}.json`, "utf8"));
    base8 = extShape(b.shape);
    base4 = b.readout === null ? null : extShape(b.readout.shape);
    baseSolves = b.solves;
  }
  let same = "n/a";
  if (baseRuns !== null) {
    const a = r.terraceHistory;
    const c = baseRuns.terraceHistory;
    let first = -1;
    for (let k = 0; k < Math.min(a.length, c.length); k++) if (JSON.stringify(a[k].top) !== JSON.stringify(c[k].top)) { first = k; break; }
    same = first < 0 && a.length === c.length ? "identical at every solve" : `first differing solve ${first}`;
  }
  const key = `${r.arm} ${r.h} ${r.jitter}`;
  for (const m of ["L", "D", "R0", "V"]) {
    const rel = Math.abs((r.t8[m] - base8[m]) / base8[m]);
    maxRel[`${key} ${m}`] = Math.max(maxRel[`${key} ${m}`] ?? 0, rel);
  }
  console.log(
    `${f.padEnd(24)} solves ${r.solves} (baseline ${baseSolves}) | 8 s: L ${pct(r.t8.L, base8.L)} D ${pct(r.t8.D, base8.D)} R0 ${pct(r.t8.R0, base8.R0)} V ${pct(r.t8.V, base8.V)}` +
      (base4 ? ` | 4 s D ${pct(r.t4.D, base4.D)}` : "") +
      (r.arm === "top-terrace" ? ` | top-terrace runs ${same}; plateau ${plateau(r).toFixed(3)} s (baseline ${plateau(baseRuns).toFixed(3)} s)` : ""),
  );
}
console.log("--- largest |relative change| at 8 s per arm, grid and jitter");
for (const [k, v] of Object.entries(maxRel)) console.log(`  ${k}: ${(100 * v).toExponential(2)}%`);

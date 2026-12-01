// SCRATCH: the probe's per-grid tables at t = 4 s and t = 8 s, differences between grids and the
// observed order p = log2(|f(4h) - f(2h)| / |f(2h) - f(h)|) (sign kept: negative means the
// differences grow). Not evidence. Usage: node table.mts <runs dir>
import { readFileSync, existsSync } from "node:fs";

const um = 1e-6;
const dir = process.argv[2] as string;
const load = (name: string) => {
  const path = `${dir}/${name}.json`;
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null;
};
const fmt = (x: number, d = 4) => x.toFixed(d);
for (const [t, names] of [
  ["4", ["h0.4-s1-t4-K1", "h0.2-s1-t4-K1", "h0.1-s1-t4-K1", "h0.05-s1-t4-K1"]],
  ["8", ["h0.4-s1-t8-K1", "h0.2-s1-t8-K1", "h0.1-s1-t8-K1", "h0.05-s1-t8-K4-ff"]],
] as Array<[string, string[]]>) {
  console.log(`\n=== fixed time t = ${t} s (sigma_inf 1%, -5 C, 101325 Pa, M1, start r 2 um / half-length 4 um)`);
  console.log("h(um) stepping        cells(n)  core     solves completed Newton(max) PCG-it    wall(s) ms/solve  L(um)   R0(um)  Rmax(um) D(um)   V(um3)   D/h(cells) status");
  const rows = names.map(load).filter((r) => r !== null);
  for (const r of rows) {
    const s = r.shape;
    const mode = r.options.completionsPerSolve > 1 ? `${r.batchMode} K${r.options.completionsPerSolve}` : "exact";
    console.log(
      `${fmt(r.grid.h / um, 2).padStart(5)} ${mode.padEnd(16)} ${String(r.grid.n).padStart(6)}  ${`${r.grid.coreCellsR}x${r.grid.coreCellsZ}`.padEnd(7)} ${String(r.solves).padStart(6)} ${String(r.events).padStart(6)} ${`${r.newtonSteps}(${r.maxNewton})`.padStart(10)} ${String(r.iterations).padStart(8)} ${fmt(r.wallS, 1).padStart(8)} ${fmt(r.meanSolveMs, 1).padStart(7)}  ` +
        `${fmt(s.halfLengthM / um)}  ${fmt(s.equatorRadiusM / um)}  ${fmt(s.maxRadiusM / um)}  ${fmt(s.hollowDepthM / um)}  ${fmt(s.volumeM3 / um ** 3, 2).padStart(7)}  ${fmt(s.hollowDepthM / r.grid.h, 1).padStart(6)}  ${r.status}`,
    );
  }
  const keys: Array<[string, (s: any) => number]> = [
    ["L", (s) => s.halfLengthM],
    ["R0", (s) => s.equatorRadiusM],
    ["Rmax", (s) => s.maxRadiusM],
    ["D", (s) => s.hollowDepthM],
    ["V", (s) => s.volumeM3],
    ["H0 (axis height)", (s) => s.axisHeightM],
  ];
  for (let k = 1; k < rows.length; k++) {
    const a = rows[k - 1].shape;
    const b = rows[k].shape;
    const parts = keys.map(([name, f]) => `${name} ${(((f(b) - f(a)) / f(b)) * 100).toFixed(2)}%`);
    console.log(`  ${rows[k - 1].grid.h / um} -> ${rows[k].grid.h / um} um, (fine - coarse)/fine: ${parts.join(", ")}`);
  }
  for (let k = 2; k < rows.length; k++) {
    const a = rows[k - 2].shape;
    const b = rows[k - 1].shape;
    const c = rows[k].shape;
    const parts = keys.map(([name, f]) => {
      const d1 = f(b) - f(a);
      const d2 = f(c) - f(b);
      const ratio = d1 / d2;
      return `${name} ${ratio > 0 ? Math.log2(ratio).toFixed(2) : "sign change"}`;
    });
    console.log(`  observed order over ${rows[k - 2].grid.h / um}, ${rows[k - 1].grid.h / um}, ${rows[k].grid.h / um} um: ${parts.join(", ")}`);
  }
}

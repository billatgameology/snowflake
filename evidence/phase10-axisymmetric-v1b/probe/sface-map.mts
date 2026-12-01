// V1b DESIGN PROBE, SCRATCH ONLY. Where s_f varies on the static staircase spheres: pole half (j > i)
// against equator half (i > j), area-weighted over true-surface area (face area / F), and the cells on
// the axis column and the mirror-plane row; with the constant-alphaHK (reference) field for comparison.
// Usage: node sface-map.mts <n...>
import * as L from "./lib.mts";

const lines: string[] = [];
const log = (s: string): void => {
  lines.push(s);
  console.log(s);
};
for (const n of process.argv.slice(2).map(Number)) {
  const { grid, filled } = L.staticSphere(n);
  const ctx = L.makeCtx(grid, filled);
  const rEq = L.volumeRadius(grid, filled);
  for (const facet of ["basal", "prism"]) {
    const ref = L.sphereTotal(facet, rEq);
    const sol = L.newton(ctx, facet, "face", new Float64Array(ctx.base.n), { tolOuter: 1e-12, inner: "gscaled", innerFactor: 0.5, innerEta: 1e-3, maxOuter: 60 });
    const s = sol.final.closure.sFace;
    let wp = 0;
    let sp = 0;
    let we = 0;
    let se = 0;
    let wd = 0;
    let sd = 0;
    let axis = NaN;
    let plane = NaN;
    const kinkS: number[] = [];
    const flatS: number[] = [];
    for (let k = 0; k < ctx.cells.length; k++) {
      const c = ctx.cells[k];
      const w = c.areas.reduce((x, y) => x + y, 0) / c.F;
      if (c.j > c.i) {
        wp += w;
        sp += w * s[k];
      } else if (c.i > c.j) {
        we += w;
        se += w * s[k];
      } else {
        wd += w;
        sd += w * s[k];
      }
      if (c.i === 0) axis = s[k];
      if (c.j === 0) plane = s[k];
      if (c.areas.length > 1) kinkS.push(s[k]);
      else flatS.push(s[k]);
    }
    const mean = (v: number[]): number => v.reduce((x, y) => x + y, 0) / v.length;
    log(
      `n ${n} ${facet}: ref s ${ref.s.toPrecision(6)} | pole half (j>i) ${L.pct(sp / wp / ref.s - 1, 2)}, equator half (i>j) ${L.pct(se / we / ref.s - 1, 2)}, diagonal ${wd > 0 ? L.pct(sd / wd / ref.s - 1, 2) : "-"} | axis cell ${L.pct(axis / ref.s - 1, 2)}, mirror-plane cell ${L.pct(plane / ref.s - 1, 2)} | kink cells mean ${L.pct(mean(kinkS) / ref.s - 1, 2)} (${kinkS.length}), single-face cells mean ${L.pct(mean(flatS) / ref.s - 1, 2)} (${flatS.length})`,
    );
  }
}
const fs = await import("node:fs");
fs.writeFileSync(new URL("./sface-map.log", import.meta.url), lines.join("\n") + "\n");

// Skeptic scratch (reviewer): F29, the 16-cell staircase absorber with each cell split k x k, on the
// author's prototype (axiproto.mjs, unchanged). Also the same at 8 cells for comparison.
import { makeGrid, assemble, solvePCG, totals, fillByCentre, filledVolume } from "./axiproto.mjs";

for (const R of [16]) {
  const coreBase = R + Math.max(4, Math.ceil(R / 2));
  const base = makeGrid({ coreR: coreBase, coreZ: coreBase, extent: 200 * R, ratio: 1.1 });
  const baseFilled = fillByCentre(base, (r, z) => r * r + z * z <= R * R);
  const isFilled = (r, z) => {
    const i = Math.floor(r), j = Math.floor(z);
    if (i >= coreBase || j >= coreBase) return false;
    return baseFilled[i + base.nr * j] === 1;
  };
  const Req = Math.cbrt((3 * filledVolume(base, baseFilled)) / (4 * Math.PI));
  const values = [];
  for (const k of [1, 2, 4]) {
    const grid = makeGrid({ coreR: coreBase * k, coreZ: coreBase * k, extent: 200 * R * k, ratio: 1.1 });
    const filled = fillByCentre(grid, (r, z) => isFilled(r / k, z / k));
    const mat = assemble(grid, filled, { kinetic: 0, areaFactor: null, outer: { side: "monopole", top: "monopole" } });
    const sol = solvePCG(mat, null, { relTol: 1e-12, maxIter: 20000 });
    const { uptake } = totals(mat, sol.x);
    const C = uptake / (2 * Math.PI) / k;
    values.push(C);
    console.log(`R ${R} split ${k}: C/Req-1 ${((C / Req - 1) * 100).toFixed(4)}%  cells ${grid.nr * grid.nz} its ${sol.iterations}`);
  }
  const s1 = values[1] / values[0] - 1, s2 = values[2] / values[1] - 1;
  console.log(`steps ${(s1 * 100).toFixed(4)}% then ${(s2 * 100).toFixed(4)}%, ratio ${(s1 / s2).toFixed(3)}`);
}

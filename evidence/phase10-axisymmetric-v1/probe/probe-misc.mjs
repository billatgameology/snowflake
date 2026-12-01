// Scratch: (1) residual/balance floor, (2) fixed-body refinement of the 8-cell staircase sphere,
// (3) a cell-thick disc at t/a = 1/8 (not the registered size), perfect absorbers. Not project code.
import { makeGrid, assemble, solvePCG, totals, fillByCentre, filledVolume } from "./axiproto.mjs";

function capacitanceOf(grid, filled, relTol = 1e-12) {
  const mat = assemble(grid, filled, { kinetic: 0, areaFactor: null, outer: { side: "monopole", top: "monopole" } });
  const sol = solvePCG(mat, null, { relTol });
  const { uptake, inflow } = totals(mat, sol.x);
  return { C: uptake / (2 * Math.PI), its: sol.iterations, bal: (inflow - uptake) / uptake, n: grid.nr * grid.nz };
}

// (1) floor of the balance with tighter residuals, 16-cell sphere
{
  const R = 16;
  const grid = makeGrid({ coreR: 24, coreZ: 24, extent: 200 * R, ratio: 1.1 });
  const filled = fillByCentre(grid, (r, z) => r * r + z * z <= R * R);
  for (const tol of [1e-10, 1e-12, 1e-13, 1e-14]) {
    const c = capacitanceOf(grid, filled, tol);
    console.log(`(1) relTol ${tol}: its ${c.its} balance ${c.bal.toExponential(2)} C ${c.C.toFixed(9)}`);
  }
}

// (2) the same 8-cell staircase body on grids refined k times (each body cell -> k x k cells)
{
  const R = 8;
  const base = makeGrid({ coreR: 12, coreZ: 12, extent: 200 * R, ratio: 1.1 });
  const baseFilled = fillByCentre(base, (r, z) => r * r + z * z <= R * R);
  const isFilled = (r, z) => {
    const i = Math.floor(r);
    const j = Math.floor(z);
    if (i >= 12 || j >= 12) return false;
    return baseFilled[i + base.nr * j] === 1;
  };
  const vol = filledVolume(base, baseFilled);
  const Req = Math.cbrt((3 * vol) / (4 * Math.PI));
  let prev = null;
  for (const k of [1, 2, 4, 8]) {
    const grid = makeGrid({ coreR: 12 * k, coreZ: 12 * k, extent: 200 * R * k, ratio: 1.1 });
    const filled = fillByCentre(grid, (r, z) => isFilled(r / k, z / k));
    const c = capacitanceOf(grid, filled);
    const Cbody = c.C / k; // in base cells
    console.log(`(2) refine ${k}: C ${Cbody.toFixed(6)} (vs volume-equivalent sphere ${((Cbody / Req - 1) * 100).toFixed(3)}%)  change ${prev === null ? "-" : ((Cbody / prev - 1) * 100).toFixed(4) + "%"}  its ${c.its} cells ${c.n}`);
    prev = Cbody;
  }
}

// (3) cell-thick disc, full thickness t = 2 cells (mirror plane), radius a = 16 (t/a = 1/8, BEM 0.700047 a)
//     and the same t/a at a = 32, 64 (half-thickness 2, 4)
for (const [a, half] of [[16, 1], [32, 2], [64, 4], [128, 8]]) {
  const grid = makeGrid({ coreR: a + Math.max(4, a / 2), coreZ: half + Math.max(4, a / 2), extent: 200 * a, ratio: 1.1 });
  const filled = fillByCentre(grid, (r, z) => r < a && z < half);
  const c = capacitanceOf(grid, filled);
  const ref = 0.700047 * a;
  console.log(`(3) disc a=${a} half-thickness ${half}: C/a ${(c.C / a).toFixed(6)} err vs t/a=1/8 reference ${((c.C / ref - 1) * 100).toFixed(3)}%  its ${c.its} cells ${c.n}`);
}

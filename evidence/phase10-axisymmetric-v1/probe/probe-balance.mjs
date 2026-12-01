// Scratch: balance |inflow - uptake| / uptake against the residual tolerance, on the largest grids. Not project code.
import { makeGrid, assemble, solvePCG, totals, fillByCentre, areaFactors } from "./axiproto.mjs";

function report(label, grid, filled, kin) {
  const factor = kin > 0 ? areaFactors(grid, filled, "centroid", 3).f : null;
  const mat = assemble(grid, filled, { kinetic: kin, areaFactor: factor, outer: { side: "monopole", top: "monopole" } });
  const parts = [];
  for (const tol of [1e-12, 1e-13, 1e-14]) {
    const sol = solvePCG(mat, null, { relTol: tol, maxIter: 20000 });
    // true residual
    const { uptake, inflow } = totals(mat, sol.x);
    parts.push(`tol ${tol}: its ${sol.iterations} bal ${((inflow - uptake) / uptake).toExponential(1)}`);
  }
  console.log(`${label} (${grid.nr}x${grid.nz}): ${parts.join(" | ")}`);
}
for (const [R, extent] of [[32, 200], [32, 400]]) {
  const grid = makeGrid({ coreR: R + R / 2, coreZ: R + R / 2, extent: extent * R, ratio: 1.1 });
  const filled = fillByCentre(grid, (r, z) => r * r + z * z <= R * R);
  report(`sphere ${R} extent ${extent} kinetic 0.01`, grid, filled, 0.14545 / 0.01 / (5.6 / R));
}
{
  const a = 200;
  const grid = makeGrid({ coreR: a + 100, coreZ: 1 + 100, extent: 200 * a, ratio: 1.1 });
  const filled = fillByCentre(grid, (r, z) => r < a && z < 1);
  report(`disc a=200 t/2=1 absorber`, grid, filled, 0);
}

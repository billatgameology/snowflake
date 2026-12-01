// Scratch: the same balance with the unknown u = sigma - sigma_inf (sources at the crystal faces). Not project code.
import { makeGrid, assemble, solvePCG, fillByCentre, areaFactors } from "./axiproto.mjs";

function report(label, grid, filled, kin) {
  const factor = kin > 0 ? areaFactors(grid, filled, "centroid", 3).f : null;
  const mat = assemble(grid, filled, { kinetic: kin, areaFactor: factor, outer: { side: "monopole", top: "monopole" } });
  // u-form: right side -G_c * 1 at crystal cells, zero at outer cells
  const rhsU = new Float64Array(mat.n);
  for (let p = 0; p < mat.n; p++) if (!mat.filled[p]) rhsU[p] = -mat.crystal[p];
  const matU = { ...mat, rhs: rhsU };
  const parts = [];
  for (const tol of [1e-12, 1e-14]) {
    const sol = solvePCG(matU, null, { relTol: tol, maxIter: 20000 });
    let uptake = 0, inflow = 0;
    for (let p = 0; p < mat.n; p++) {
      if (mat.filled[p]) continue;
      uptake += mat.crystal[p] * (1 + sol.x[p]);
      inflow += mat.outerG[p] * -sol.x[p];
    }
    parts.push(`tol ${tol}: its ${sol.iterations} bal ${((inflow - uptake) / uptake).toExponential(1)} C ${(uptake / (2 * Math.PI)).toFixed(9)}`);
  }
  console.log(`${label} u-form (${grid.nr}x${grid.nz}): ${parts.join(" | ")}`);
}
for (const [R, extent] of [[16, 200], [32, 200], [32, 400]]) {
  const grid = makeGrid({ coreR: R + R / 2, coreZ: R + R / 2, extent: extent * R, ratio: 1.1 });
  const filled = fillByCentre(grid, (r, z) => r * r + z * z <= R * R);
  report(`sphere ${R} extent ${extent} kinetic 0.01`, grid, filled, 0.14545 / 0.01 / (5.6 / R));
  report(`sphere ${R} extent ${extent} absorber`, grid, filled, 0);
}
{
  const a = 200;
  const grid = makeGrid({ coreR: a + 100, coreZ: 1 + 100, extent: 200 * a, ratio: 1.1 });
  const filled = fillByCentre(grid, (r, z) => r < a && z < 1);
  report(`disc a=200 t/2=1 absorber`, grid, filled, 0);
}

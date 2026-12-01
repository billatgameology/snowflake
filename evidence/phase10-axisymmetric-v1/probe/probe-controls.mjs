// Scratch: negative-control magnitudes on the 16-cell sphere, perfect absorber unless stated. Not project code.
import { makeGrid, assemble, solvePCG, totals, fillByCentre, filledVolume, areaFactors } from "./axiproto.mjs";

const R = 16;
const Req = (grid, filled) => Math.cbrt((3 * filledVolume(grid, filled)) / (4 * Math.PI));
function run(extent, outer, kin, dFace, factorMethod) {
  const grid = makeGrid({ coreR: 24, coreZ: 24, extent, ratio: 1.1 });
  const filled = fillByCentre(grid, (r, z) => r * r + z * z <= R * R);
  const factor = factorMethod ? areaFactors(grid, filled, "centroid", 3).f : null;
  const mat = assemble(grid, filled, { kinetic: kin, areaFactor: factor, outer, dFace });
  const sol = solvePCG(mat, null, { relTol: 1e-12 });
  const { uptake } = totals(mat, sol.x);
  const req = Req(grid, filled);
  const ref = kin === 0 ? req : 1 / (1 / req + kin / (req * req));
  return uptake / (2 * Math.PI) / ref - 1;
}
const pct = (x) => `${(x * 100).toFixed(2)}%`;
console.log(`monopole 200R, PA: ${pct(run(200 * R, { side: "monopole", top: "monopole" }, 0))}`);
console.log(`Dirichlet box 20R, PA: ${pct(run(20 * R, { side: "dirichlet", top: "dirichlet" }, 0))}`);
console.log(`Dirichlet box 200R, PA: ${pct(run(200 * R, { side: "dirichlet", top: "dirichlet" }, 0))}`);
console.log(`monopole 20R, PA: ${pct(run(20 * R, { side: "monopole", top: "monopole" }, 0))}`);
const kin1 = 0.14545 / 1 / 0.35;
console.log(`closure at the cell centre (d = 0), alphaHK 1: ${pct(run(200 * R, { side: "monopole", top: "monopole" }, kin1, () => 0, true))}`);
console.log(`face closure, alphaHK 1: ${pct(run(200 * R, { side: "monopole", top: "monopole" }, kin1, () => 0.5, true))}`);

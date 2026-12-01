// Scratch: static sphere on the prototype discretization. Not project code.
import { makeGrid, assemble, solvePCG, totals, fillByCentre, filledVolume, areaFactors } from "./axiproto.mjs";

const X0_UM = 0.14545; // core kineticLength at -15 C, 1 atm (reader 1)
const R_UM = 5.6;
const args = process.argv.slice(2);
const ratio = Number(args[0] ?? 1.1);
const extentFactor = Number(args[1] ?? 200);
const marginFactor = Number(args[2] ?? 0.5);
const methods = (args[3] ?? "none,youngs:1,centroid:2,centroid:3,centroid:4").split(",");
const coefficients = (args[4] ?? "pa,1,0.1,0.01").split(",");

for (const cellsPerRadius of [8, 12, 16, 24, 32]) {
  const h = R_UM / cellsPerRadius;
  const R = cellsPerRadius; // in cells
  const margin = Math.max(4, Math.ceil(marginFactor * R));
  const core = R + margin;
  const grid = makeGrid({ coreR: core, coreZ: core, extent: extentFactor * R, ratio });
  const filled = fillByCentre(grid, (r, z) => r * r + z * z <= R * R);
  const vol = filledVolume(grid, filled);
  const Req = Math.cbrt((3 * vol) / (4 * Math.PI));
  const line = [`N=${cellsPerRadius} grid ${grid.nr}x${grid.nz} Req/R=${(Req / R).toFixed(5)}`];
  for (const coef of coefficients) {
    const kin = coef === "pa" ? 0 : X0_UM / Number(coef) / h; // X0/alphaHK in cells
    const ref = coef === "pa" ? Req : 1 / (1 / Req + kin / (Req * Req));
    for (const m of methods) {
      if (coef === "pa" && m !== "none") continue;
      let factor = null;
      if (m !== "none") {
        const [name, w] = m.split(":");
        factor = areaFactors(grid, filled, name, Number(w ?? 1)).f;
      }
      const t0 = Date.now();
      const mat = assemble(grid, filled, { kinetic: kin, areaFactor: factor, outer: { side: "monopole", top: "monopole" } });
      const sol = solvePCG(mat, null, { relTol: 1e-12 });
      const { uptake, inflow } = totals(mat, sol.x);
      const C = uptake / (2 * Math.PI); // half domain: Q_half = 2 pi C
      const err = C / ref - 1;
      line.push(`  a=${coef} ${m}: err ${(err * 100).toFixed(3)}% it=${sol.iterations} bal=${((inflow - uptake) / uptake).toExponential(1)} ${Date.now() - t0}ms`);
    }
  }
  console.log(line.join("\n"));
}

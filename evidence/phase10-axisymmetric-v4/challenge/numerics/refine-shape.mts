// SCRATCH (numerics challenge): one crystal shape, finer cells. A probe crystal grown on grid h (its
// completed cells, from the probe's run record) is represented exactly on grids h/2, h/4, ... by
// splitting each cell, then classified by the rule and solved once with the top-terrace closure.
// The rim top (basal-up top-terrace run in the highest row, ties to the larger r) and its outer
// cell's surface value s are reported per grid. If s rises as the cells shrink on the same shape,
// that rise is sampling at the rim's outer corner, not a sharper rim.
// Usage: node refine-shape.mts <probe run .json> <h um of that run> <levels>
import { readFileSync } from "node:fs";
import { axi, classify, solveMixed, makeCase, BASAL_UP } from "./v4lib.mts";

const um = 1e-6;
const [path, hArg, levelsArg] = process.argv.slice(2);
const h0 = Number(hArg);
const levels = Number(levelsArg ?? "2");
const rec = JSON.parse(readFileSync(path as string, "utf8"));
const cells = rec.finalCrystal.filledCells as Array<[number, number]>;
for (let lv = 0; lv <= levels; lv++) {
  const k = 2 ** lv;
  const hUm = h0 / k;
  const o: any = {
    cellSizeM: hUm * um, sigmaInf: 0.01, tempC: -5, pressurePa: 101325, tEndS: 8, radiusM: 2 * um, halfLengthM: 4 * um,
    coreRM: 6.4 * um, coreZM: 10.4 * um, extentM: 1200 * um, completionsPerSolve: 1,
  };
  const { grid } = makeCase(o);
  const n = grid.nr * grid.nz;
  const filled = new Uint8Array(n);
  for (const [i, j] of cells) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) filled[k * i + a + grid.nr * (k * j + b)] = 1;
  const physics = axi.axiPhysics({ tempC: -5, pressurePa: 101325, sigmaInfinity: 0.01 });
  const laws = {
    basal: axi.facetLaw({ kind: "uniform-facet", facet: "basal", set: "M1" }, -5),
    prism: axi.facetLaw({ kind: "uniform-facet", facet: "prism", set: "M1" }, -5),
  };
  const geometry = axi.assembleCrystalGeometry(grid, filled, physics, { side: "monopole", top: "monopole" }, 0.01);
  const cl = classify(grid.nr, grid.nz, filled);
  const F = Float64Array.from(geometry.base.areaFactor as Float64Array);
  for (const p of geometry.boundaryCells as Int32Array) if (cl.terrace[p] === 1) F[p] = 1;
  const geom = { ...geometry, base: { ...geometry.base, areaFactor: F } };
  const r = solveMixed({ geom, physics, law: cl.law, laws, sigmaInf: 0.01 }, new Float64Array(n));
  if (!r.converged) throw new Error(`not converged: ${r.failure}`);
  let best: any = null;
  for (const run of cl.runs) {
    if (!run.top || run.kind !== BASAL_UP) continue;
    if (best === null || run.line > best.line || (run.line === best.line && run.b > best.b)) best = run;
  }
  const p = best.b + grid.nr * best.line;
  const pIn = best.a + grid.nr * best.line;
  const uptake = axi.matrixUptake(r.picard, r.u) as number;
  console.log(
    `shape from h ${h0} um, cells ${hUm} um (h/X0 ${((hUm * um) / physics.kineticLengthM).toFixed(3)}): rim top row ${best.line} i ${best.a}..${best.b} (${best.b - best.a + 1} cells, ${((best.b - best.a + 1) * hUm).toFixed(3)} um); ` +
      `outer cell s ${(100 * (r.closure.surface[p] as number)).toFixed(4)}% (sigmaP ${(100 * ((r.u[p] as number) + 0.01)).toFixed(4)}%), inner cell s ${(100 * (r.closure.surface[pIn] as number)).toFixed(4)}%; ` +
      `half-plane uptake ${uptake.toExponential(6)} (matrix units); Newton ${r.newtonSteps}`,
  );
}

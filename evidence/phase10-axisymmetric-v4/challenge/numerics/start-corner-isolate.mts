// SCRATCH (numerics challenge): which part of the rule makes the start cylinder's end-face corner
// sample converge slowly? On the start body every run is a top terrace, so the top-terrace test does
// nothing there; the variants differ only in the area factor at top-terrace cells and in the law on
// prism faces. Corner = the basal-up cell above the top outer filled cell.
//   TT     top-terrace laws (basal on basal faces, prism on prism faces), F = 1 (the rule)
//   TT-wF  top-terrace laws, window F kept (no F = 1 reset)
//   UF     M1 basal law on every face, window F (the v4u arm)
//   UF-F1  M1 basal law on every face, F = 1 everywhere
// Usage: node start-corner-isolate.mts 0.4 0.2 0.1 0.05 [0.025 0.0125]
import { axi, classify, solveMixed, makeCase, LAW_BASAL } from "./v4lib.mts";

const um = 1e-6;
const grids = process.argv.slice(2).map(Number);
for (const hUm of grids) {
  const o: any = {
    cellSizeM: hUm * um, sigmaInf: 0.01, tempC: -5, pressurePa: 101325, tEndS: 8, radiusM: 2 * um, halfLengthM: 4 * um,
    coreRM: 6.4 * um, coreZM: 10.4 * um, extentM: 1200 * um, completionsPerSolve: 1,
  };
  const { grid, filled } = makeCase(o);
  const n = grid.nr * grid.nz;
  const physics = axi.axiPhysics({ tempC: -5, pressurePa: 101325, sigmaInfinity: 0.01 });
  const laws = {
    basal: axi.facetLaw({ kind: "uniform-facet", facet: "basal", set: "M1" }, -5),
    prism: axi.facetLaw({ kind: "uniform-facet", facet: "prism", set: "M1" }, -5),
  };
  const outer = { side: "monopole", top: "monopole" };
  const geometry = axi.assembleCrystalGeometry(grid, filled, physics, outer, 0.01);
  const cl = classify(grid.nr, grid.nz, filled);
  const Fone = Float64Array.from(geometry.base.areaFactor as Float64Array);
  for (const p of geometry.boundaryCells as Int32Array) Fone[p] = 1;
  const geomF1 = { ...geometry, base: { ...geometry.base, areaFactor: Fone } };
  const allBasal = new Uint8Array(n);
  for (const p of geometry.boundaryCells as Int32Array) allBasal[p] = LAW_BASAL;
  const variants: Array<[string, any, Uint8Array]> = [
    ["TT", geomF1, cl.law],
    ["TT-wF", geometry, cl.law],
    ["UF", geometry, allBasal],
    ["UF-F1", geomF1, allBasal],
  ];
  const iC = Math.round(2 / hUm) - 1;
  const jTop = Math.round(4 / hUm);
  const corner = iC + grid.nr * jTop;
  const parts: string[] = [];
  for (const [name, geom, law] of variants) {
    const r = solveMixed({ geom, physics, law, laws, sigmaInf: 0.01 }, new Float64Array(n));
    if (!r.converged) throw new Error(`${name} at ${hUm}: ${r.failure}`);
    parts.push(`${name} s ${(100 * (r.closure.surface[corner] as number)).toFixed(4)}% (sigmaP ${(100 * ((r.u[corner] as number) + 0.01)).toFixed(4)}%)`);
  }
  console.log(`h ${hUm} um, h/X0 ${((hUm * um) / physics.kineticLengthM).toFixed(3)}, corner (${iC},${jTop}), window F ${(geometry.base.areaFactor[corner] as number).toFixed(4)}: ${parts.join(" | ")}`);
}

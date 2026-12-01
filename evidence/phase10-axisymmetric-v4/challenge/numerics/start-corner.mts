// SCRATCH (numerics challenge): the start cylinder's end-face corner cell (the basal-up cell above the
// top outer filled cell) and centre cell (above the axis column), per grid, for three closures on the
// same body: top-terrace (facet law, F = 1), uniform-facet basal (facet law, window F), and the
// coefficient-one closure (window F). Shows whether the corner sample drifts with h before any growth.
import { axi, classify, solveMixed, makeCase, LAW_BASAL } from "./v4lib.mts";

const um = 1e-6;
for (const hUm of [0.4, 0.2, 0.1, 0.05]) {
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
  const F = Float64Array.from(geometry.base.areaFactor as Float64Array);
  for (const p of geometry.boundaryCells as Int32Array) if (cl.terrace[p] === 1) F[p] = 1;
  const geomTT = { ...geometry, base: { ...geometry.base, areaFactor: F } };
  const allBasal = new Uint8Array(n);
  for (const p of geometry.boundaryCells as Int32Array) allBasal[p] = LAW_BASAL;
  const rTT = solveMixed({ geom: geomTT, physics, law: cl.law, laws, sigmaInf: 0.01 }, new Float64Array(n));
  const rUF = solveMixed({ geom: geometry, physics, law: allBasal, laws, sigmaInf: 0.01 }, new Float64Array(n));
  const rOne = solveMixed({ geom: geometry, physics, law: new Uint8Array(n), laws, sigmaInf: 0.01 }, new Float64Array(n));
  const iC = Math.round(2 / hUm) - 1;
  const jTop = Math.round(4 / hUm);
  const corner = iC + grid.nr * jTop;
  const centre = 0 + grid.nr * jTop;
  const f = (r: any, p: number) => `s ${(100 * (r.closure.surface[p] as number)).toFixed(4)}% sigmaP ${(100 * ((r.u[p] as number) + 0.01)).toFixed(4)}%`;
  console.log(
    `h ${hUm} um (h/X0 ${(hUm * um / physics.kineticLengthM).toFixed(3)}): corner (${iC},${jTop}) window F ${(geometry.base.areaFactor[corner] as number).toFixed(4)} | ` +
      `top-terrace ${f(rTT, corner)} | uniform-facet ${f(rUF, corner)} | coefficient-one ${f(rOne, corner)} || centre: top-terrace ${f(rTT, centre)}, uniform-facet ${f(rUF, centre)}`,
  );
}

// SCRATCH (numerics challenge): on the V4 start cylinder, the top-terrace arm's converged solve and,
// per top-terrace cell, alphaHK(s*) times the window area factor F_w (before the F = 1 reset). The
// draft's item 3 says the constant arm at coefficient one (window F everywhere) lies below the
// top-terrace solution when alphaHK(s*) <= 1/F_w on every top-terrace cell. Also solves check 5's
// second start and compares uptakes. Usage: node start-check5.mts
import { axi, classify, solveMixed, makeCase, LAW_BASAL, LAW_PRISM, LAW_ONE } from "./v4lib.mts";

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
  const Fw = geometry.base.areaFactor as Float64Array;
  const F = Float64Array.from(Fw);
  let topCells = 0;
  for (const p of geometry.boundaryCells as Int32Array) if (cl.terrace[p] === 1) { F[p] = 1; topCells++; }
  const geom = { ...geometry, base: { ...geometry.base, areaFactor: F } };
  const prob = { geom, physics, law: cl.law, laws, sigmaInf: 0.01 };
  const r0 = solveMixed(prob, new Float64Array(n));
  // Second start: the constant arm at coefficient one with the window F everywhere (all cells LAW_ONE).
  const lawOne = new Uint8Array(n);
  const probOne = { geom: geometry, physics, law: lawOne, laws, sigmaInf: 0.01 };
  const rOne = solveMixed(probOne, new Float64Array(n));
  const r1 = solveMixed(prob, rOne.u);
  let worst = 0;
  let worstAt = "";
  let maxBasalS = 0;
  let below = true;
  for (const p of geometry.boundaryCells as Int32Array) {
    if (rOne.u[p] > r0.u[p]) below = false;
    const law = cl.law[p] as number;
    if (law === LAW_ONE) continue;
    const s = r0.closure.surface[p] as number;
    const coeff = r0.closure.coefficient[p] as number;
    const prod = coeff * (Fw[p] as number);
    if (law === LAW_BASAL) maxBasalS = Math.max(maxBasalS, s);
    if (prod > worst) {
      worst = prod;
      const i = p % grid.nr;
      worstAt = `(${i},${(p - i) / grid.nr}) ${law === LAW_BASAL ? "basal" : "prism"} s ${(100 * s).toFixed(4)}% alphaHK ${coeff.toFixed(4)} F_w ${(Fw[p] as number).toFixed(4)}`;
    }
  }
  // Field-wide: is the coefficient-one field below the top-terrace solution everywhere?
  let belowAll = true;
  let maxAbove = 0;
  for (let p = 0; p < n; p++) {
    if (filled[p] === 1) continue;
    const d = (rOne.u[p] as number) - (r0.u[p] as number);
    if (d > 0) { belowAll = false; maxAbove = Math.max(maxAbove, d); }
  }
  const up0 = axi.matrixUptake(r0.picard, r0.u) as number;
  const up1 = axi.matrixUptake(r1.picard, r1.u) as number;
  console.log(
    `h ${hUm} um: boundary ${(geometry.boundaryCells as Int32Array).length}, top-terrace cells ${topCells}; max basal s ${(100 * maxBasalS).toFixed(4)}%; ` +
      `max alphaHK(s*) F_w ${worst.toFixed(4)} at ${worstAt}; coefficient-one field below the solution on every vapor cell: ${belowAll}` +
      (belowAll ? "" : ` (largest excess ${maxAbove.toExponential(3)})`) +
      `; Newton steps from u=0 ${r0.newtonSteps}, from the coefficient-one field ${r1.newtonSteps}; uptake rel diff ${(Math.abs(up1 - up0) / up0).toExponential(3)}`,
  );
}

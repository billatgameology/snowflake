// SCRATCH (numerics challenge): the Newton loop's two balance measures disagree in float64.
// Outer test (residualMeasures): bal_out = |inflow - uptake| / uptake from fluxTotals.
// Inner sum target (solvePcgToTargets): |plainSum(b_J - A_J x)| <= max(1e-9, 1e-3 bal_out) U.
// If at an iterate m <= 1e-12 and |plainSum| / U <= 1e-9 < bal_out, the inner solve returns at once
// and the outer test never passes: newton-step-limit. This script runs the Newton loop (the probe's
// solveMixed, step by step) on a start body and prints both measures at every iterate.
// Usage: node balance-gap.mts <TT|TT-wF|UF|UF-F1> <h um> [crystal.json from a probe run]
import { readFileSync } from "node:fs";
import { axi, classify, makeCase, mixedClosure, LAW_BASAL } from "./v4lib.mts";

const um = 1e-6;
const [name, hArg, crystalPath] = process.argv.slice(2);
const hUm = Number(hArg);
const o: any = {
  cellSizeM: hUm * um, sigmaInf: 0.01, tempC: -5, pressurePa: 101325, tEndS: 8, radiusM: 2 * um, halfLengthM: 4 * um,
  coreRM: 6.4 * um, coreZM: 10.4 * um, extentM: 1200 * um, completionsPerSolve: 1,
};
const made = makeCase(o);
const grid = made.grid;
let filled = made.filled as Uint8Array;
if (crystalPath !== undefined) {
  const rec = JSON.parse(readFileSync(crystalPath, "utf8"));
  filled = new Uint8Array(grid.nr * grid.nz);
  for (const [i, j] of rec.finalCrystal.filledCells as Array<[number, number]>) filled[i + grid.nr * j] = 1;
}
const n = grid.nr * grid.nz;
const physics = axi.axiPhysics({ tempC: -5, pressurePa: 101325, sigmaInfinity: 0.01 });
const laws = {
  basal: axi.facetLaw({ kind: "uniform-facet", facet: "basal", set: "M1" }, -5),
  prism: axi.facetLaw({ kind: "uniform-facet", facet: "prism", set: "M1" }, -5),
};
const outer = { side: "monopole", top: "monopole" };
const geometry = axi.assembleCrystalGeometry(grid, filled, physics, outer, 0.01);
const cl = classify(grid.nr, grid.nz, filled);
const Ftt = Float64Array.from(geometry.base.areaFactor as Float64Array);
for (const p of geometry.boundaryCells as Int32Array) if (cl.terrace[p] === 1) Ftt[p] = 1;
const geomTT = { ...geometry, base: { ...geometry.base, areaFactor: Ftt } };
const Fone = Float64Array.from(geometry.base.areaFactor as Float64Array);
for (const p of geometry.boundaryCells as Int32Array) Fone[p] = 1;
const geomF1 = { ...geometry, base: { ...geometry.base, areaFactor: Fone } };
const allBasal = new Uint8Array(n);
for (const p of geometry.boundaryCells as Int32Array) allBasal[p] = LAW_BASAL;
const variant: Record<string, [any, Uint8Array]> = { TT: [geomTT, cl.law], "TT-wF": [geometry, cl.law], UF: [geometry, allBasal], "UF-F1": [geomF1, allBasal] };
const [geom, law] = variant[name as string]!;
const prob = { geom, physics, law, laws, sigmaInf: 0.01 };
const LABEL = { kind: "balance-gap" };
const plainSum = (v: Float64Array) => {
  let s = 0;
  for (let p = 0; p < v.length; p++) s += v[p] as number;
  return s;
};
let u = new Float64Array(n);
let clo = mixedClosure(prob, u);
let picard = axi.operatorFromCrystal(geom, LABEL, clo.conductance, null);
let m = axi.residualMeasures(picard, u);
console.log(`${name} h ${hUm} um${crystalPath ? " (grown crystal)" : " (start body)"}: n ${n}, boundary ${(geom.boundaryCells as Int32Array).length}`);
for (let step = 0; step <= 12; step++) {
  const U = axi.matrixUptake(picard, u) as number;
  const rG = new Float64Array(n);
  axi.residual(picard, u, rG);
  const balPlainG = Math.abs(plainSum(rG)) / U;
  // The Newton system at u and its residual at x = u, as the inner solve sees it.
  const rhs = new Float64Array(n);
  for (const p of geom.boundaryCells as Int32Array) {
    const value = u[p] as number;
    rhs[p] = (clo.jacobian[p] as number) * value - (clo.conductance[p] as number) * (value + 0.01);
  }
  const system = axi.operatorFromCrystal(geom, LABEL, clo.jacobian, rhs);
  const rJ = new Float64Array(n);
  axi.residual(system, u, rJ);
  const balPlainJ = Math.abs(plainSum(rJ)) / U;
  const holds = axi.outerTestHolds(m);
  console.log(
    `  iterate ${step}: m ${m.relativeScaledResidual.toExponential(3)} bal_out ${m.balance.toExponential(4)} | plainSum/U: Picard ${balPlainG.toExponential(4)}, Newton system ${balPlainJ.toExponential(4)} | gap bal_out - Newton ${(m.balance - balPlainJ).toExponential(3)} | outer test ${holds}`,
  );
  if (holds) break;
  const targets = axi.innerTargets(picard, m, U);
  const inner = axi.solvePcgToTargets(system, u, targets);
  console.log(`     inner: iterations ${inner.iterations}, restarts ${inner.restarts}, exit plainSum/U ${(Math.abs(inner.residualSum) / U).toExponential(4)}`);
  if (inner.iterations === 0) {
    console.log("     STALL: the inner solve returned at once and the outer test fails; Newton would repeat this until newton-step-limit");
    break;
  }
  u = inner.x;
  clo = mixedClosure(prob, u);
  picard = axi.operatorFromCrystal(geom, LABEL, clo.conductance, null);
  m = axi.residualMeasures(picard, u);
}

// SCRATCH (numerics challenge): trace one start-body Newton solve (outer measure and balance per step)
// for a variant and grid. Usage: node newton-trace.mts <TT|TT-wF|UF|UF-F1> <h um>
import { axi, classify, makeCase, mixedClosure, LAW_BASAL } from "./v4lib.mts";

const um = 1e-6;
const [name, hArg] = process.argv.slice(2);
const hUm = Number(hArg);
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
const variant: Record<string, [any, Uint8Array]> = { TT: [geomF1, cl.law], "TT-wF": [geometry, cl.law], UF: [geometry, allBasal], "UF-F1": [geomF1, allBasal] };
const [geom, law] = variant[name as string]!;
const prob = { geom, physics, law, laws, sigmaInf: 0.01 };
const LABEL = { kind: "trace" };
let u = new Float64Array(n);
let cl2 = mixedClosure(prob, u);
let picard = axi.operatorFromCrystal(geom, LABEL, cl2.conductance, null);
let m = axi.residualMeasures(picard, u);
console.log(`${name} h ${hUm} um: n ${n}, boundary ${(geometry.boundaryCells as Int32Array).length}`);
for (let step = 0; step <= 50; step++) {
  const uptake = axi.matrixUptake(picard, u) as number;
  console.log(`  step ${step}: outer ${m.relativeScaledResidual.toExponential(3)} balance ${m.balance.toExponential(3)} uptake ${uptake.toExponential(6)} holds ${axi.outerTestHolds(m)}`);
  if (axi.outerTestHolds(m)) break;
  const rhs = new Float64Array(n);
  for (const p of geom.boundaryCells as Int32Array) {
    const value = u[p] as number;
    rhs[p] = (cl2.jacobian[p] as number) * value - (cl2.conductance[p] as number) * (value + 0.01);
  }
  const system = axi.operatorFromCrystal(geom, LABEL, cl2.jacobian, rhs);
  const targets = axi.innerTargets(picard, m, uptake);
  const inner = axi.solvePcgToTargets(system, u, targets);
  console.log(`     inner: converged ${inner.converged} iterations ${inner.iterations} restarts ${inner.restarts} scaledTarget ${targets.scaledTarget.toExponential(3)} sumTarget ${targets.sumTarget.toExponential(3)}`);
  if (!inner.converged) break;
  u = inner.x;
  cl2 = mixedClosure(prob, u);
  picard = axi.operatorFromCrystal(geom, LABEL, cl2.conductance, null);
  m = axi.residualMeasures(picard, u);
}

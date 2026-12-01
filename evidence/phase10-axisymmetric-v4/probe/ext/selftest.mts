// SCRATCH self-test of the V4 probe library (not evidence).
// 1. Classification and top-terrace test on hand-built crystals, printed as maps.
// 2. Implementation check of the probe's Newton port: with every boundary cell forced to the basal
//    law at the window F it must reproduce solver-axi's own uniform-facet Newton (solveSteady) bit for
//    bit; forced to coefficient one, solver-axi's constant arm at alphaHK 1 to the solve tolerance.
import { axi, classify, asciiMap, solveMixed, LAW_BASAL, LAW_ONE, makeCase } from "./v4lib.mts";

function show(title: string, nr: number, nz: number, cells: Array<[number, number]>, maxI: number, maxJ: number): void {
  const grid = { nr, nz };
  const filled = new Uint8Array(nr * nz);
  for (const [i, j] of cells) filled[i + nr * j] = 1;
  const c = classify(nr, nz, filled);
  console.log(`--- ${title}`);
  console.log(asciiMap(grid, filled, c.cls, c.terrace, maxI, maxJ));
  for (const r of c.runs) {
    const kind = ["", "basal-up", "basal-down", "prism-out", "prism-in"][r.kind];
    console.log(`  run ${kind} line ${r.line} [${r.a}..${r.b}] ends ${r.endA}/${r.endB} ${r.top ? "TOP" : "not top"}`);
  }
}

const nr = 14;
const nz = 14;
const cyl: Array<[number, number]> = [];
for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) cyl.push([i, j]);
show("cylinder 5 x 8 cells", nr, nz, cyl, 8, 10);
show("cylinder plus one rim cell at (4, 8)", nr, nz, [...cyl, [4, 8]], 8, 10);
show("cylinder plus prism-top cell at (5, 7)", nr, nz, [...cyl, [5, 7]], 8, 10);
const hollow: Array<[number, number]> = [...cyl];
for (let j = 8; j < 11; j++) for (let i = 3; i < 5; i++) hollow.push([i, j]);
show("hollow: rim 2 wide, 3 deep", nr, nz, hollow, 8, 12);
show("bump at the axis (0, 8)", nr, nz, [...cyl, [0, 8]], 8, 10);
const overhang: Array<[number, number]> = [...hollow, [2, 10]];
show("hollow with a lip cell at (2, 10)", nr, nz, overhang, 8, 12);

// 2. Newton port against solver-axi on a cylinder at 0.4 um, -5 C, 1%.
const o = {
  cellSizeM: 0.4e-6,
  sigmaInf: 0.01,
  tempC: -5,
  pressurePa: 101325,
  tEndS: 1,
  radiusM: 2e-6,
  halfLengthM: 4e-6,
  coreRM: 6.4e-6,
  coreZM: 10.4e-6,
  extentM: 1200e-6,
  completionsPerSolve: 1,
};
const { grid, filled } = makeCase(o);
const conditions = { tempC: -5, pressurePa: 101325, sigmaInfinity: 0.01 };
const physics = axi.axiPhysics(conditions);
const outer = { side: "monopole", top: "monopole" };
const geometry = axi.assembleCrystalGeometry(grid, filled, physics, outer, 0.01);
const laws = {
  basal: axi.facetLaw({ kind: "uniform-facet", facet: "basal", set: "M1" }, -5),
  prism: axi.facetLaw({ kind: "uniform-facet", facet: "prism", set: "M1" }, -5),
};
const n = grid.nr * grid.nz;
const allBasal = new Uint8Array(n);
for (const p of geometry.boundaryCells) allBasal[p] = LAW_BASAL;
const mine = solveMixed({ geom: geometry, physics, law: allBasal, laws, sigmaInf: 0.01 }, new Float64Array(n));
const ref = axi.solveSteady({ grid, filled, arm: { kind: "uniform-facet", facet: "basal", set: "M1" }, conditions, outer }, ["zero"]);
const refU = ref.solves[0].result.u as Float64Array;
let diff = 0;
for (let p = 0; p < n; p++) if (mine.u[p] !== refU[p]) diff++;
console.log(`--- Newton port vs solver-axi uniform-facet basal: ${diff} differing field entries of ${n}; steps ${mine.newtonSteps} vs ${ref.solves[0].result.newtonSteps}; uptake ${mine.measures.uptake} vs ${ref.solves[0].result.uptake}`);
const allOne = new Uint8Array(n);
const mineOne = solveMixed({ geom: geometry, physics, law: allOne, laws, sigmaInf: 0.01 }, new Float64Array(n));
const refOne = axi.solveSteady({ grid, filled, arm: { kind: "constant", alphaHK: 1 }, conditions, outer }, ["zero"]);
console.log(`--- coefficient-one closure vs constant arm alphaHK 1: uptake ${mineOne.measures.uptake} vs ${refOne.solves[0].result.uptake}, rel diff ${(mineOne.measures.uptake / refOne.solves[0].result.uptake - 1).toExponential(3)}; Newton steps ${mineOne.newtonSteps}; LAW_ONE ${LAW_ONE}`);
console.log(`grid nr ${grid.nr} nz ${grid.nz} n ${n}, boundary cells ${geometry.boundaryCells.length}`);

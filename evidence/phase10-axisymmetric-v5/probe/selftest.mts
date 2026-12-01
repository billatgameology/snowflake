// SCRATCH self-test of the V5 probe's solver-axi driver (not evidence).
// 1. The uniform-basal and uniform-prism arms of v5lib's fixed-time loop against solver-axi's own
//    growCrystal (uniform-facet arm) on the same start: grow with growCrystal to a radius factor,
//    then run v5lib to growCrystal's timeToTargetS and compare the masses; the field solves are the
//    same Newton arithmetic, so the trajectories should agree to rounding.
// 2. The top-terrace arm runs (V4 rule) on the same start, as a smoke test.
import { axi, growV4 } from "./v5lib.mts";

const um = 1e-6;
const T = -6;
const sigma = 0.00906;
const h = 0.35 * um;
const R = 1.4 * um;
const c = 1.4 * um;
const coreR = 4.2 * um;
const coreZ = 4.2 * um;
const extent = 200 * 2.0 * um;
const grid = axi.makeAxiGrid({ cellSizeM: h, coreCellsR: Math.round(coreR / h), coreCellsZ: Math.round(coreZ / h), extentRM: extent, extentZM: extent });
const filled = axi.fillByCentre(grid, (rc: number, zc: number) => rc < R / h && zc < c / h);
const conditions = { tempC: T, pressurePa: 101325, sigmaInfinity: sigma };
const outer = { side: "monopole", top: "monopole" };
for (const facet of ["basal", "prism"] as const) {
  const ref = axi.growCrystal({ grid, filled, arm: { kind: "uniform-facet", facet, set: "M1" }, conditions, outer, endRadiusFactor: 1.3 });
  const tEnd = ref.timeToTargetS as number;
  const mine: any = growV4({
    cellSizeM: h,
    sigmaInf: sigma,
    tempC: T,
    pressurePa: 101325,
    tEndS: tEnd,
    radiusM: R,
    halfLengthM: c,
    coreRM: coreR,
    coreZM: coreZ,
    extentM: extent,
    completionsPerSolve: 1,
    arm: facet === "basal" ? "uniform-basal" : "uniform-prism",
    readTimes: [tEnd * 0.5, tEnd],
  });
  const refMass = 2 * (ref.targetVolumeHalfM3 as number);
  const myMass = mine.shape.volumeM3 as number;
  const ro = mine.readouts[mine.readouts.length - 1];
  console.log(
    `${facet}: growCrystal events ${ref.events.length}, t ${tEnd.toExponential(10)} s, target mass ${refMass.toExponential(12)} m3; ` +
      `v5lib solves ${mine.solves}, status ${mine.status}, mass ${myMass.toExponential(12)} (rel ${(myMass / refMass - 1).toExponential(3)}), ` +
      `readout at t_end ${ro.massM3.toExponential(12)} (rel ${(ro.massM3 / refMass - 1).toExponential(3)}), ledger imbalance ${mine.ledger.imbalanceOverStart.toExponential(2)}`,
  );
  // Event-by-event: growCrystal's completion times vs v5lib's solve count.
  console.log(`  growCrystal completions ${ref.events.filter((e: any) => e.completed.length > 0).length}, v5lib events ${mine.events}`);
}
const tt: any = growV4({
  cellSizeM: h, sigmaInf: sigma, tempC: T, pressurePa: 101325, tEndS: 2, radiusM: R, halfLengthM: c,
  coreRM: coreR, coreZM: coreZ, extentM: extent, completionsPerSolve: 1, arm: "top-terrace", readTimes: [1, 2],
});
console.log(`top-terrace smoke: status ${tt.status}, solves ${tt.solves}, mass ${tt.shape.volumeM3.toExponential(6)}, readouts ${tt.readouts.map((r: any) => r.massM3.toExponential(6)).join(", ")}, imbalance ${tt.ledger.imbalanceOverStart.toExponential(2)}, nonPositive ${tt.nonPositive}`);
console.log(`node ${process.version}`);

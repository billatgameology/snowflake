// SCRATCH runner for the V4 numerics challenge (not evidence). Same case as the probe and extension
// (-5 C, 101325 Pa, sigma_inf 0.01, start cylinder r 2 um / half-length 4 um, core 6.4 x 10.4 um,
// monopole at 1200 um, exact event stepping to 8 s, readout at 4 s) with two challenge options:
//   --jitter <d> --seed <k>  multiply every boundary cell's uptake after each solve by (1 + d w),
//                            w in [-1, 1] from a deterministic hash (models solve-tolerance noise)
//   --rim                    record the rim top (basal-up top-terrace run in the highest row, ties
//                            to the larger r) and its outer cell's surface value at every solve
// Usage: node run-ch.mts --arm top-terrace|uniform-facet|constant --h 0.1 [--jitter 1e-10 --seed 1] [--rim] --out <prefix>
import { writeFileSync } from "node:fs";
import { growV4 } from "./v4lib.mts";

const args = process.argv.slice(2);
function arg(name: string, fallback?: string): string {
  const k = args.indexOf(`--${name}`);
  if (k < 0) {
    if (fallback === undefined) throw new Error(`missing --${name}`);
    return fallback;
  }
  return args[k + 1] as string;
}
const um = 1e-6;
const h = Number(arg("h")) * um;
const out = arg("out");
const arm = arg("arm") as any;
const opts = {
  cellSizeM: h,
  sigmaInf: 0.01,
  tempC: -5,
  pressurePa: 101325,
  tEndS: Number(arg("tend", "8")),
  tReadS: Number(arg("tread", "4")),
  radiusM: 2 * um,
  halfLengthM: 4 * um,
  coreRM: Number(arg("coreR", "6.4")) * um,
  coreZM: Number(arg("coreZ", "10.4")) * um,
  extentM: 1200 * um,
  completionsPerSolve: 1,
  sampleEvery: 1,
  maxWallS: 900,
  arm,
  constantAlphaHK: 0.1,
  rateJitter: Number(arg("jitter", "0")),
  jitterSeed: Number(arg("seed", "0")),
  rimTrack: args.includes("--rim"),
  log: (s: string) => console.log(s),
};
const r: any = growV4(opts);
const shapeOf = (sh: any) => ({
  L: sh.halfLengthM / um,
  H0: sh.axisHeightM / um,
  D: sh.hollowDepthM / um,
  R0: sh.equatorRadiusM / um,
  Rmax: sh.maxRadiusM / um,
  V: sh.volumeM3 / um ** 3,
  rimCells: sh.oneCellRimCells,
  plateCells: sh.oneCellPlateCells,
});
const summary = {
  arm,
  h: h / um,
  jitter: opts.rateJitter,
  seed: opts.jitterSeed,
  status: r.status,
  failure: r.failure,
  time: r.time,
  solves: r.solves,
  events: r.events,
  wallS: r.wallS,
  maxNewton: r.maxNewton,
  maxOuter: r.maxOuterFinal,
  maxBalance: r.maxBalance,
  restarts: r.restarts,
  ledger: r.ledger.imbalanceOverStart,
  t4: r.readout === null ? null : shapeOf(r.readout.shape),
  t8: shapeOf(r.shape),
  samples: (r.samples as any[]).map((s) => [s.t, s.L / um, s.H0 / um, s.D / um, s.R / um]),
  rimHistory: r.rimHistory,
  terraceHistory: r.terraceHistory,
};
writeFileSync(`${out}.json`, JSON.stringify(summary));
console.log(
  `${arm} h ${h / um} jitter ${opts.rateJitter} seed ${opts.jitterSeed}: status ${r.status}${r.failure ? " " + r.failure : ""}, solves ${r.solves}, events ${r.events}, wall ${r.wallS.toFixed(1)} s, ` +
    `maxOuter ${r.maxOuterFinal.toExponential(3)}, maxBal ${r.maxBalance.toExponential(3)}, ledger ${r.ledger.imbalanceOverStart.toExponential(2)}`,
);
for (const [k, v] of [["4 s", summary.t4], ["8 s", summary.t8]] as const) {
  if (v === null) continue;
  console.log(`  ${k}: L ${v.L.toFixed(6)} H0 ${v.H0.toFixed(6)} D ${v.D.toFixed(6)} R0 ${v.R0.toFixed(6)} Rmax ${v.Rmax.toFixed(6)} V ${v.V.toFixed(4)} rim1 ${v.rimCells} plate1 ${v.plateCells}`);
}

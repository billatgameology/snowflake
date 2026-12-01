// SCRATCH runner for the V4 probe extension (not evidence). Copied from ../run-v4.mts and extended.
// Usage:
//   node run-ext.mts --arm uniform-facet|constant|top-terrace --h 0.4 [--tend 8] [--tread 4]
//        [--alphaHK 0.1] [--sigma 0.01] [--maxwall 3400] --out <path prefix>
// Same case as the probe: -5 C, 101325 Pa, start cylinder r 2 um / half-length 4 um, core 6.4 x 10.4 um,
// monopole at 1200 um, exact event stepping. Writes <prefix>.json (summary, readout, samples, final
// crystal) and <prefix>.map.txt (maps at the readout and at t_end).
import { writeFileSync } from "node:fs";
import { growV4, asciiMap, fillMap } from "./v4lib.mts";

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
  sigmaInf: Number(arg("sigma", "0.01")),
  tempC: Number(arg("temp", "-5")),
  pressurePa: 101325,
  tEndS: Number(arg("tend", "8")),
  tReadS: Number(arg("tread", "4")),
  radiusM: Number(arg("rad", "2")) * um,
  halfLengthM: Number(arg("half", "4")) * um,
  coreRM: Number(arg("coreR", "6.4")) * um,
  coreZM: Number(arg("coreZ", "10.4")) * um,
  extentM: Number(arg("extent", "1200")) * um,
  completionsPerSolve: 1,
  sampleEvery: 1,
  maxWallS: Number(arg("maxwall", "3400")),
  arm,
  constantAlphaHK: Number(arg("alphaHK", "0.1")),
  log: (s: string) => console.log(s),
};
console.log(
  `V4 probe extension run: arm ${arm}${arm === "constant" ? ` (alphaHK ${opts.constantAlphaHK})` : ""}, h ${arg("h")} um, sigma_inf ${opts.sigmaInf}, ` +
    `t_end ${opts.tEndS} s, readout ${opts.tReadS} s, start r ${opts.radiusM / um} um, half-length ${opts.halfLengthM / um} um, node ${process.version}`,
);
const r: any = growV4(opts);

const fmtShape = (sh: any) =>
  `L ${(sh.halfLengthM / um).toFixed(4)} um (rim column ${sh.rimColumn}), H0 ${(sh.axisHeightM / um).toFixed(4)} um, D ${(sh.hollowDepthM / um).toFixed(4)} um ` +
  `(completed-cell hollow ${sh.completedHollowCells} cells), R0 ${(sh.equatorRadiusM / um).toFixed(4)} um, Rmax ${(sh.maxRadiusM / um).toFixed(4)} um, V ${(sh.volumeM3 / um ** 3).toFixed(4)} um3`;
const fmtFace = (ef: any) =>
  `end-face centre (${ef.centre.i},${ef.centre.j}) s ${ef.centre.s === null ? "-" : (100 * ef.centre.s).toFixed(4) + "%"} sigma_P ${(100 * ef.centre.sigmaP).toFixed(4)}% F ${ef.centre.F?.toFixed(3)}; ` +
  `corner (${ef.corner.i},${ef.corner.j}) s ${ef.corner.s === null ? "-" : (100 * ef.corner.s).toFixed(4) + "%"} sigma_P ${(100 * ef.corner.sigmaP).toFixed(4)}% F ${ef.corner.F?.toFixed(3)}`;
const fmtMargin = (m: any) =>
  `outer edges r ${(m.outerEdgeRM / um).toFixed(3)} um, z ${(m.outerEdgeZM / um).toFixed(3)} um; core margin r ${(m.marginRM / um).toFixed(3)} um, z ${(m.marginZM / um).toFixed(3)} um`;

if (r.readout !== null) {
  const q = r.readout;
  console.log(`--- readout at ${q.t} s (event at ${q.eventTimeS.toFixed(6)} s): solves ${q.solves}, completed ${q.events}, Newton ${q.newtonSteps} (max ${q.maxNewton}), PCG ${q.iterations}, restarts ${q.restarts}, wall ${q.wallS.toFixed(1)} s`);
  console.log(`    ${fmtShape(q.shape)}`);
  console.log(`    max outer ${q.maxOuterFinal.toExponential(3)}, max balance ${q.maxBalance.toExponential(3)}, ledger imbalance ${q.ledger.imbalanceOverStart.toExponential(3)}, nonPositive ${q.nonPositive}, min sigma_P ${(100 * q.minSigmaP).toFixed(4)}%`);
  console.log(`    ${fmtFace(q.endFace)}`);
  console.log(`    ${fmtMargin(q.margin)}`);
}
console.log(
  `--- end: status ${r.status}${r.failure ? " " + r.failure : ""}; t ${r.time} s; grid ${r.grid.nr} x ${r.grid.nz} = ${r.grid.n} cells (core ${r.grid.coreCellsR} x ${r.grid.coreCellsZ}); ` +
    `solves ${r.solves}, completed ${r.events}, Newton ${r.newtonSteps} (max ${r.maxNewton}), PCG ${r.iterations}, restarts ${r.restarts}; wall ${r.wallS.toFixed(1)} s (mean solve ${r.meanSolveMs.toFixed(1)} ms)`,
);
console.log(`    ${fmtShape(r.shape)}`);
console.log(
  `    max outer ${r.maxOuterFinal.toExponential(3)}, max balance ${r.maxBalance.toExponential(3)}, ledger imbalance ${r.ledger.imbalanceOverStart.toExponential(3)}, ` +
    `credits ${(r.ledger.creditsHalf / r.ledger.startVolumeHalf).toExponential(3)} of start, nonPositive ${r.nonPositive}, min sigma_P ${(100 * r.minSigmaP).toFixed(4)}%`,
);
console.log(`    ${fmtFace(r.endFace)}`);
console.log(`    ${fmtMargin(r.margin)}`);
console.log(`    completed by class [-, bUp, bDown, pOut, pIn, kink, concave] ${JSON.stringify(r.completedByClass)}; one-cell rim cells ${r.shape.oneCellRimCells}, one-cell plate cells ${r.shape.oneCellPlateCells}; max boundary ${r.maxBoundary}`);
console.log(`    H profile (um): ${r.shape.H.map((x: number) => (x / um).toFixed(3)).join(" ")}`);
console.log(`    R profile (um): ${r.shape.R.map((x: number) => (x / um).toFixed(3)).join(" ")}`);

// Hollow timing from the per-solve samples (state at the start of each step, after its solve).
const samples = r.samples as any[];
const firstWhere = (pred: (s: any) => boolean) => {
  const s = samples.find(pred);
  return s === undefined ? null : s.t;
};
let lastNonPositiveD: number | null = null;
const tFirstD = firstWhere((s) => s.D > 0);
if (tFirstD !== null) for (const s of samples) if (s.t > tFirstD && !(s.D > 0)) lastNonPositiveD = s.t;
const hollow = {
  firstDPositiveS: tFirstD,
  firstDOneCellS: firstWhere((s) => s.D >= h),
  firstCompletedHollowS: firstWhere((s) => s.dCells >= 1),
  lastDNonPositiveAfterFirstS: lastNonPositiveD,
  samplesDPositive: samples.filter((s) => s.D > 0).length,
  samples: samples.length,
};
console.log(`    hollow: ${JSON.stringify(hollow)}`);

// Maps.
const grid = r.final.grid;
const mapOf = (filled: Uint8Array, fill: Float64Array, cls: Uint8Array, terrace: Uint8Array) => {
  let maxI = 0;
  let maxJ = 0;
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      if (filled[i + grid.nr * j] === 1) {
        maxI = Math.max(maxI, i);
        maxJ = Math.max(maxJ, j);
      }
    }
  }
  const mapI = Math.min(grid.nr - 1, maxI + 3);
  const mapJ = Math.min(grid.nz - 1, maxJ + 3);
  return (
    `classes at the last solve (b/p basal- or prism-facing, k kink, c concave; this arm's law ignores them${arm === "top-terrace" ? "; B/P top terrace" : ""})\n` +
    asciiMap(grid, filled, cls, terrace, mapI, mapJ) +
    `\n\nfills (# ice, digit = floor(10 f), . empty)\n` +
    fillMap(grid, filled, fill, mapI, mapJ)
  );
};
let maps = "";
if (r.readout !== null) {
  const q = r.readout.final;
  maps += `=== readout at ${r.readout.t} s\n${mapOf(q.filled, q.fill, q.cls, q.terrace)}\n\n`;
}
maps += `=== t_end ${r.time} s\n${mapOf(r.final.filled, r.final.fill, r.final.cls, r.final.terrace)}\n`;
writeFileSync(`${out}.map.txt`, maps);

const finalCrystal = (filled: Uint8Array, fill: Float64Array) => {
  const filledCells: Array<[number, number]> = [];
  const partial: Array<[number, number, number]> = [];
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      const p = i + grid.nr * j;
      if (filled[p] === 1) filledCells.push([i, j]);
      else if ((fill[p] as number) !== 0) partial.push([i, j, fill[p] as number]);
    }
  }
  return { filledCells, partial };
};
const { final, options, flipSizes, terraceHistory, eventRecords, readout, ...summary } = r;
const readoutOut = readout === null ? null : (() => {
  const { final: rf, ...rest } = readout;
  return { ...rest, crystal: finalCrystal(rf.filled, rf.fill) };
})();
writeFileSync(
  `${out}.json`,
  JSON.stringify({ options: { ...options, log: undefined }, ...summary, readout: readoutOut, hollow, finalCrystal: finalCrystal(final.filled, final.fill) }, null, 1),
);
if (grid.nr * grid.nz < 20000) console.log(maps);

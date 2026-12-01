// SCRATCH runner for the V4 design probe (not evidence). Usage:
//   node run-v4.mts --h 0.4 --sigma 0.01 --tend 8 [--K 1] [--rad 2] [--half 4] [--coreR 6.4] [--coreZ 10.4]
//        [--extent 1200] [--sample 1] [--maxwall 1700] --out <path prefix>
// Writes <prefix>.json (summary, samples, terrace history) and <prefix>.map.txt (final maps).
import { writeFileSync } from "node:fs";
import { growV4, asciiMap, fillMap, LAW_BASAL, LAW_PRISM } from "./v4lib.mts";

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
const opts = {
  cellSizeM: h,
  sigmaInf: Number(arg("sigma")),
  tempC: Number(arg("temp", "-5")),
  pressurePa: 101325,
  tEndS: Number(arg("tend")),
  radiusM: Number(arg("rad", "2")) * um,
  halfLengthM: Number(arg("half", "4")) * um,
  coreRM: Number(arg("coreR", "6.4")) * um,
  coreZM: Number(arg("coreZ", "10.4")) * um,
  extentM: Number(arg("extent", "1200")) * um,
  completionsPerSolve: Number(arg("K", "1")),
  batchMode: arg("mode", "frozen-all"),
  sampleEvery: Number(arg("sample", "1")),
  maxWallS: Number(arg("maxwall", "1700")),
  log: (s: string) => console.log(s),
};
console.log(`V4 probe run: h ${arg("h")} um, sigma_inf ${opts.sigmaInf}, t_end ${opts.tEndS} s, K ${opts.completionsPerSolve}, start r ${opts.radiusM / um} um, half-length ${opts.halfLengthM / um} um`);
const r = growV4(opts);
const sh = r.shape;
const f = r.final;
console.log(
  `status ${r.status}${r.failure ? " " + r.failure : ""}; t ${r.time} s; grid ${r.grid.nr} x ${r.grid.nz} = ${r.grid.n} cells (core ${r.grid.coreCellsR} x ${r.grid.coreCellsZ}); ` +
    `mode ${r.batchMode}, solves ${r.solves}, local updates ${r.localUpdates}, completed cells ${r.events}, Newton steps ${r.newtonSteps} (max ${r.maxNewton}), PCG iterations ${r.iterations}, restarts ${r.restarts}; wall ${r.wallS.toFixed(1)} s (mean solve ${r.meanSolveMs.toFixed(1)} ms)`,
);
console.log(
  `half-length ${(sh.halfLengthM / um).toFixed(4)} um (rim column ${sh.rimColumn}), axis height ${(sh.axisHeightM / um).toFixed(4)} um, hollow depth ${(sh.hollowDepthM / um).toFixed(4)} um, ` +
    `equator radius ${(sh.equatorRadiusM / um).toFixed(4)} um, max radius ${(sh.maxRadiusM / um).toFixed(4)} um, volume ${(sh.volumeM3 / um ** 3).toFixed(4)} um3`,
);
console.log(
  `ledger imbalance ${r.ledger.imbalanceOverStart.toExponential(3)}, credits ${(r.ledger.creditsHalf / r.ledger.startVolumeHalf).toExponential(3)} of start; max outer measure ${r.maxOuterFinal.toExponential(3)}, max balance ${r.maxBalance.toExponential(3)}; nonPositive ${r.nonPositive}`,
);
console.log(
  `law switches ${r.lawSwitches} (facet->one ${r.facetToOne}, one->facet ${r.oneToFacet}); completed by law [one, basal, prism] ${JSON.stringify(r.completedByLaw)}, by class [-, bUp, bDown, pOut, pIn, kink, concave] ${JSON.stringify(r.completedByClass)}; ` +
    `one-cell rim cells ${sh.oneCellRimCells}, one-cell plate cells ${sh.oneCellPlateCells}; F kink [${r.fStats.kinkMin.toFixed(3)}, ${r.fStats.kinkMax.toFixed(3)}] other [${r.fStats.otherMin.toFixed(3)}, ${r.fStats.otherMax.toFixed(3)}]`,
);
console.log(`H profile (um): ${sh.H.map((x: number) => (x / um).toFixed(3)).join(" ")}`);
console.log(`R profile (um): ${sh.R.map((x: number) => (x / um).toFixed(3)).join(" ")}`);

// Surface values on top-terrace cells at the last solve.
const grid = f.grid;
const terraceS: string[] = [];
if (f.surface !== null) {
  for (let p = 0; p < grid.nr * grid.nz; p++) {
    if (f.law[p] === LAW_BASAL || f.law[p] === LAW_PRISM) {
      const i = p % grid.nr;
      const j = (p - i) / grid.nr;
      terraceS.push(`${f.law[p] === LAW_BASAL ? "B" : "P"}(${i},${j}) ${(100 * (f.surface[p] as number)).toFixed(4)}%`);
    }
  }
}
let maxI = 0;
let maxJ = 0;
for (let j = 0; j < grid.nz; j++) {
  for (let i = 0; i < grid.nr; i++) {
    if (f.filled[i + grid.nr * j] === 1) {
      maxI = Math.max(maxI, i);
      maxJ = Math.max(maxJ, j);
    }
  }
}
const mapI = Math.min(grid.nr - 1, maxI + 3);
const mapJ = Math.min(grid.nz - 1, maxJ + 3);
const maps =
  `classes at the last solve (B/P top terrace with facet law; b/p/k/c coefficient one)\n` +
  asciiMap(grid, f.filled, f.cls, f.terrace, mapI, mapJ) +
  `\n\nfills at t_end (# ice, digit = floor(10 f), . empty)\n` +
  fillMap(grid, f.filled, f.fill, mapI, mapJ) +
  `\n\nterrace surface values at the last solve: ${terraceS.join(", ")}\n`;
writeFileSync(`${out}.map.txt`, maps);
const { final, options, flipSizes, ...summary } = r;
const flipHist: Record<string, number> = {};
for (const s of flipSizes as number[]) if (s > 0) flipHist[String(s)] = (flipHist[String(s)] ?? 0) + 1;
console.log(`flip events ${r.flipEvents}, largest flip ${r.maxFlip} cells; histogram {cells: solves} ${JSON.stringify(flipHist)}`);
const filledCells: Array<[number, number]> = [];
const partial: Array<[number, number, number]> = [];
for (let j = 0; j < grid.nz; j++) {
  for (let i = 0; i < grid.nr; i++) {
    const p = i + grid.nr * j;
    if (f.filled[p] === 1) filledCells.push([i, j]);
    else if ((f.fill[p] as number) !== 0) partial.push([i, j, f.fill[p] as number]);
  }
}
writeFileSync(
  `${out}.json`,
  JSON.stringify(
    { options: { ...options, log: undefined }, ...summary, flipHist, crystalBox: { maxI, maxJ }, finalCrystal: { filledCells, partial } },
    null,
    1,
  ),
);
if (grid.nr * grid.nz < 20000 || mapI < 60) console.log(maps);

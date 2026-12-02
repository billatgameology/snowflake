// SCRATCH runner for the January design probe (not evidence). Usage:
//   node run.mts --rule all-top|slope|top-terrace --h 0.4 [--rw 0.4] --out <path prefix>
// Writes <prefix>.json (summary, readings, per-solve light records) and <prefix>.map.txt (maps at
// 4 s and 8 s). Lengths in um on the command line.
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { growRule, meas, asciiMap, crystalBox, UM, G_BINS, G_FACET, type RuleName } from "./janlib.mts";

const args = process.argv.slice(2);
function arg(name: string, fallback?: string): string {
  const k = args.indexOf(`--${name}`);
  if (k < 0) {
    if (fallback === undefined) throw new Error(`missing --${name}`);
    return fallback;
  }
  return args[k + 1] as string;
}
const rule = arg("rule") as RuleName;
const hUm = Number(arg("h"));
const rwUm = Number(arg("rw", "0.4"));
const out = arg("out");
const keepEvents = args.includes("--keep-events");
const startedIso = new Date().toISOString();
console.log(`January probe run: rule ${rule}, h ${hUm} um${rule === "slope" ? `, R_w ${rwUm} um` : ""}; node ${process.version}; started ${startedIso}`);

const r: any = growRule({
  rule,
  cellSizeM: hUm * UM,
  rwM: rwUm * UM,
  keepEvents,
  progressEvery: hUm <= 0.1 ? 200 : 0,
  log: (s) => console.log(s),
});
const grid = r.grid;
const h = grid.cellSizeM as number;

function hashOf(a: ArrayBufferView): string {
  return createHash("sha256").update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)).digest("hex");
}

function stateReading(name: string, s: any) {
  const shape = meas.v4ShapeProfile(grid, s.filled, s.fill);
  const margin = meas.v4CoreMargin(grid, s.filled, s.fill);
  const rec = s.view?.rec ?? null;
  return {
    name,
    timeS: s.timeS,
    shape: {
      L: shape.halfLengthM,
      R0: shape.equatorRadiusM,
      D: shape.hollowDepthM,
      H0: shape.axisHeightM,
      V: shape.volumeM3,
      Rmax: shape.maxRadiusM,
      Lm4: shape.halfLengthM - 4e-6,
      R0m2: shape.equatorRadiusM - 2e-6,
      H0m4: shape.axisHeightM - 4e-6,
      rimColumn: shape.rimColumn,
      columns: shape.columns,
      rows: shape.rows,
      oneCellRimCells: shape.oneCellRimCells,
      oneCellPlateCells: shape.oneCellPlateCells,
      columnHeightsM: shape.columnHeightsM,
      rowRadiiM: shape.rowRadiiM,
    },
    margin,
    heldAtOne: s.heldAtOne,
    imbalanceOverStart: s.imbalanceOverStart,
    solveRecord: rec,
    filledSha256: hashOf(s.filled),
    fillSha256: hashOf(s.fill),
  };
}

// Time-weighted means over [from, to] of per-solve counts (each solve counts until the next).
function windowMeans(perSolve: any[], endTimeS: number, from: number, to: number) {
  const keys = ["boundary", "facing", "facetLawCells", "kinkConcave", "steppedCells", "steppedRuns"];
  const sums: Record<string, number> = {};
  for (const k of keys) sums[k] = 0;
  const hist = { basal: [0, 0, 0, 0, 0, 0], prism: [0, 0, 0, 0, 0, 0] };
  let covered = 0;
  let maxStepped = 0;
  let minFacet = Infinity;
  let maxFacet = -Infinity;
  for (let k = 0; k < perSolve.length; k++) {
    const s = perSolve[k];
    const next = k + 1 < perSolve.length ? perSolve[k + 1].t : endTimeS;
    const lo = Math.max(s.t, from);
    const hi = Math.min(next, to);
    if (!(hi > lo)) continue;
    const dt = hi - lo;
    covered += dt;
    for (const key of keys) sums[key] += s[key] * dt;
    for (let b = 0; b < 6; b++) {
      hist.basal[b] += s.gHist.basal[b] * dt;
      hist.prism[b] += s.gHist.prism[b] * dt;
    }
    maxStepped = Math.max(maxStepped, s.steppedCells);
    minFacet = Math.min(minFacet, s.facetLawCells);
    maxFacet = Math.max(maxFacet, s.facetLawCells);
  }
  const means: Record<string, number> = {};
  for (const key of keys) means[key] = sums[key] / covered;
  return {
    from,
    to,
    covered,
    means,
    gHistMean: { basal: hist.basal.map((x) => x / covered), prism: hist.prism.map((x) => x / covered) },
    maxSteppedCells: maxStepped,
    facetLawCellsMin: minFacet,
    facetLawCellsMax: maxFacet,
  };
}

const states = [...r.readouts.map((s: any) => stateReading("readout", s)), stateReading("final", r.final)];
const rimWindow = meas.v4RimTopWindow(r.rimSamples, 8, 4, 8);
const rimWindowEarly = meas.v4RimTopWindow(r.rimSamples, 8, 0, 4);
const winLate = windowMeans(r.perSolve, 8, 4, 8);
const winAll = windowMeans(r.perSolve, 8, 0, 8);
let maxStepAll = 0;
for (const s of r.perSolve) maxStepAll = Math.max(maxStepAll, s.steppedCells);
const usage = process.resourceUsage();
const summary = {
  rule,
  hUm,
  rwUm: rule === "slope" ? rwUm : null,
  windowCells: r.windowCells,
  grid: { nr: grid.nr, nz: grid.nz, n: grid.nr * grid.nz, coreCellsR: grid.coreCellsR, coreCellsZ: grid.coreCellsZ },
  status: r.status,
  failure: r.failure,
  time: r.time,
  solves: r.solves,
  completions: r.completions,
  solver: r.solver,
  ledger: r.ledger,
  switches: r.switches,
  states,
  rimTop: { window4to8: rimWindow, window0to4: rimWindowEarly, widthMeanUm4to8: rimWindow.widthMean === null ? null : rimWindow.widthMean * h * 1e6 },
  windows: { late: winLate, all: winAll },
  maxSteppedCellsAllSolves: maxStepAll,
  gBins: G_BINS,
  gFacet: G_FACET,
  wallS: r.wallS,
  solveMsTotal: r.solveMsTotal,
  meanSolveMs: r.meanSolveMs,
  peakResidentKiB: usage.maxRSS,
  node: process.version,
  command: `node run.mts ${args.join(" ")}`,
  started: startedIso,
  ended: new Date().toISOString(),
  events: keepEvents ? r.events : r.events.map((e: any) => [e.timeS, e.stepS, e.completed]),
  perSolve: r.perSolve.map((s: any) => [s.t, s.boundary, s.facing, s.facetLawCells, s.kinkConcave, s.steppedCells, s.rimWidth, s.rimSurface, s.rimG, s.newton, s.outer, s.balance, Math.round(s.ms * 10) / 10]),
  perSolveColumns: ["t", "boundary", "facing", "facetLawCells", "kinkConcave", "steppedCells", "rimWidth", "rimSurface", "rimG", "newton", "outer", "balance", "ms"],
};
writeFileSync(`${out}.json`, JSON.stringify(summary, null, 1));

// Maps.
let mapText = "";
for (const [label, s] of [["4 s readout", r.readouts[0]], ["8 s final", r.final]] as Array<[string, any]>) {
  const box = crystalBox(grid, s.filled);
  const maxI = Math.min(grid.nr - 1, box.maxI + 2);
  const maxJ = Math.min(grid.nz - 1, box.maxJ + 2);
  const minJ = Math.max(0, box.maxJ - Math.round(3.2e-6 / h));
  mapText += `${label} (classes at the solve that state belongs to; rows ${minJ}..${maxJ})\n`;
  mapText += rule === "slope" ? "digits: floor(10 g) on facing cells (0: g < 0.1, the facet-law cells); k kink, c concave (one)\n" : "B/P facet law (F = 1); b/p coefficient one; k kink, c concave (one)\n";
  mapText += asciiMap(grid, s.filled, s.view, rule, maxI, maxJ, minJ) + "\n\n";
}
writeFileSync(`${out}.map.txt`, mapText);

const um = (x: number) => (x / UM).toFixed(5);
for (const st of states) {
  const sh = st.shape;
  console.log(
    `${st.name} t ${st.timeS} s: L ${um(sh.L)} R0 ${um(sh.R0)} D ${um(sh.D)} H0 ${um(sh.H0)} um, V ${(sh.V / UM ** 3).toFixed(4)} um3; ` +
      `L-4 ${um(sh.Lm4)} R0-2 ${um(sh.R0m2)} H0-4 ${um(sh.H0m4)}; one-cell rims ${sh.oneCellRimCells} plates ${sh.oneCellPlateCells}; ` +
      `margin r ${um(st.margin.marginRM)} z ${um(st.margin.marginZM)}; stepped ${st.solveRecord?.steppedCells} facet-law ${st.solveRecord?.facetLawCells}/${st.solveRecord?.facing}`,
  );
}
console.log(
  `status ${r.status}${r.failure ? " " + r.failure : ""}; solves ${r.solves}, completions ${r.completions}; Newton max ${r.solver.maxNewton}, total ${r.solver.newtonTotal}; inner ${r.solver.innerTotal}, restarts ${r.solver.restartsTotal}; ` +
    `max outer ${r.solver.maxOuter.toExponential(3)}, max balance ${r.solver.maxBalance.toExponential(3)}; ledger ${r.ledger.imbalanceOverStart.toExponential(3)}`,
);
console.log(`rim top 4-8 s: width ${rimWindow.widthMean?.toFixed(4)} cells (${summary.rimTop.widthMeanUm4to8?.toFixed(4)} um), surface mean ${rimWindow.surfaceMean}, without ${rimWindow.withoutRimTopS} s`);
console.log(`switches: v4 ${JSON.stringify(r.switches.v4)}; own ${JSON.stringify(r.switches.own)}; g ${JSON.stringify(r.switches.g)}`);
console.log(`4-8 s means: ${JSON.stringify(winLate.means)}; g hist basal ${winLate.gHistMean.basal.map((x: number) => x.toFixed(2)).join(" ")}, prism ${winLate.gHistMean.prism.map((x: number) => x.toFixed(2)).join(" ")}`);
console.log(`wall ${r.wallS.toFixed(2)} s, mean solve ${r.meanSolveMs.toFixed(1)} ms, peak RSS ${usage.maxRSS} KiB`);

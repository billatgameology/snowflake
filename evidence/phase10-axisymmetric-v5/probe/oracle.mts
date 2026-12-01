// SCRATCH design probe for WP4 V5 (compact prism, 3D oracle against solver-axi). Not evidence.
// Drives a production LKSolver (no test hook) from the committed snapshot of 1fa4b6b in
// ./src-1fa4b6b (git archive), with M1, the canonical 19-site seed (radius 2, thickness 1),
// hexPrism, monopole-matched far field, noise 0, rngSeed 1, relaxTol 1e-9, divTol 1e-7, the
// default cflFill 0.1 and the default stepping. Records per interface update: time, mass
// (attached + partial fill, and the ledger identity), the kinetic-demand volume rate read from
// the boundary state after the converged relaxation, sweeps, shape and the contact guard.
//
// Usage: node oracle.mts --policy v7|v6 --T -6 --sigma 0.00906 --N 48 --out runs/<label>
//        [--dx 0.35] [--pressure 101325] [--maxWall 3000] [--maxAttached 0] [--maxLayers 0]
//        [--snapEvery 0]   (save the attached set every this many attachment events; 0 = at
//        shape milestones only)

import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { performance } from "node:perf_hooks";

const SNAP = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe/src-1fa4b6b";
const cpu: any = await import(pathToFileURL(`${SNAP}/solver-cpu/src/index.ts`).href);
const core: any = await import(pathToFileURL(`${SNAP}/core/src/index.ts`).href);

function arg(name: string, fallback?: string): string {
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0) {
    if (fallback === undefined) throw new Error(`missing --${name}`);
    return fallback;
  }
  return process.argv[i + 1] as string;
}

const policyArg = arg("policy");
const surfacePolicy = policyArg === "v7" ? "balance-hv-facet-v7" : policyArg === "v6" ? "aggregate-hv-g1h1-v6" : "";
if (surfacePolicy === "") throw new Error("policy must be v7 or v6");
const tempC = Number(arg("T"));
const sigmaInfinity = Number(arg("sigma"));
const N = Number(arg("N"));
const dxUm = Number(arg("dx", "0.35"));
const pressurePa = Number(arg("pressure", "101325"));
const maxWallS = Number(arg("maxWall", "3000"));
const maxAttached = Number(arg("maxAttached", "0"));
const maxLayers = Number(arg("maxLayers", "0"));
const snapEvery = Number(arg("snapEvery", "0"));
const cflFill = Number(arg("cfl", "0.1")); // default stepping's fill-CFL; 0.1 is the solver default
const out = resolve(arg("out"));
mkdirSync(out, { recursive: true });

const dims = { nx: N, ny: N, nz: N };
const center = core.domainCenter(dims) as [number, number, number];
const options = {
  surfacePolicy,
  dims,
  tempC,
  sigmaInfinity,
  dxUm,
  pressurePa,
  paramSet: "M1",
  cflFill,
  relaxTol: 1e-9,
  divTol: 1e-7,
  relaxMaxSweeps: 200_000,
  rngSeed: 1,
  noiseEpsilon: 0,
  domain: "hexPrism",
  farField: "monopole-matched",
  seedRadius: 2,
  seedThickness: 1,
  center,
};
const t0 = performance.now();
const solver = new cpu.LKSolver(options);
const dxM = dxUm * 1e-6;
const siteVolumeM3 = (Math.sqrt(3) / 2) * dxM * dxM * dxM;
const vKinMS = solver.vKinMS as number;
const seedSites = solver.attachedCount as number;

writeFileSync(
  resolve(out, "spec.json"),
  JSON.stringify(
    {
      kind: "v5-probe-oracle-run (scratch, not evidence)",
      snapshot: "git archive 1fa4b6b core solver-cpu solver-axi",
      node: process.version,
      argv: process.argv.slice(2),
      options,
      derived: { vKinMS, x0M: solver.x0M, mIceLedger: solver.mIceLedger, siteVolumeM3, hexRadius: solver.hexRadius, zHalfExtent: solver.zHalfExtent, activeCells: solver.activeCellCount, seedSites },
      startedAt: new Date().toISOString(),
    },
    null,
    2,
  ),
);

// Attached-cell list maintained incrementally.
const attached: number[] = [];
for (let x = 0; x < solver.a.length; x++) if (solver.a[x] === 1) attached.push(x);

function shape() {
  const [ic, jc, kc] = center;
  let kMin = Infinity;
  let kMax = -Infinity;
  const layerCount = new Map<number, number>();
  const layerR = new Map<number, number>();
  let rMax = 0;
  let u0Min = Infinity, u0Max = -Infinity, u1Min = Infinity, u1Max = -Infinity, u2Min = Infinity, u2Max = -Infinity;
  for (const x of attached) {
    const [i, j, k] = core.coordsOf(dims, x) as [number, number, number];
    if (k < kMin) kMin = k;
    if (k > kMax) kMax = k;
    const r = core.hexDistance(i - ic, j - jc) as number;
    if (r > rMax) rMax = r;
    layerCount.set(k, (layerCount.get(k) ?? 0) + 1);
    if (r > (layerR.get(k) ?? -1)) layerR.set(k, r);
    const u0 = 2 * i + j, u1 = i + 2 * j, u2 = i - j;
    if (u0 < u0Min) u0Min = u0; if (u0 > u0Max) u0Max = u0;
    if (u1 < u1Min) u1Min = u1; if (u1 > u1Max) u1Max = u1;
    if (u2 < u2Min) u2Min = u2; if (u2 > u2Max) u2Max = u2;
  }
  const zLayers = kMax - kMin + 1;
  const rCentral = layerR.get(kc) ?? -1;
  const nCentral = layerCount.get(kc) ?? 0;
  const fullHex = 3 * rCentral * rCentral + 3 * rCentral + 1;
  // WP1 convention: hexagon of hex radius r -> equal-area circumradius sqrt(r^2 + r + 1/3) cells.
  const circ = Math.sqrt(rCentral * rCentral + rCentral + 1 / 3);
  const apothem = (circ * Math.sqrt(3)) / 2;
  const rEqCircle = Math.sqrt((nCentral * (Math.sqrt(3) / 2)) / Math.PI);
  const halfLength = zLayers / 2;
  const basalCaliper2 = Math.max(u0Max - u0Min + 2, u1Max - u1Min + 2, u2Max - u2Min + 2);
  const layers: number[][] = [];
  for (let k = kMin; k <= kMax; k++) layers.push([k - kc, layerCount.get(k) ?? 0, layerR.get(k) ?? -1]);
  return {
    zLayers,
    kMinRel: kMin - kc,
    kMaxRel: kMax - kc,
    rCentral,
    rMax,
    nCentral,
    centralFillFraction: nCentral / fullHex,
    boxFillFraction: attached.length / (zLayers * fullHex),
    halfLengthCells: halfLength,
    circumradiusCells: circ,
    apothemCells: apothem,
    rEqCircleCells: rEqCircle,
    cOverCirc: halfLength / circ,
    cOverApothem: halfLength / apothem,
    cOverEqCircle: halfLength / rEqCircle,
    basalCaliper2,
    layers,
  };
}

const eventsPath = resolve(out, "events.jsonl");
const snapsPath = resolve(out, "snapshots.jsonl");
const logPath = resolve(out, "progress.log");
const log = (s: string) => appendFileSync(logPath, `${new Date().toISOString()} ${s}\n`);
log(`start policy=${surfacePolicy} T=${tempC} sigma=${sigmaInfinity} N=${N} dx=${dxUm} hexRadius=${solver.hexRadius} zHalf=${solver.zHalfExtent}`);

let stop = "running";
let totalSweeps = 0;
let attachEvents = 0;
let lastMilestone = -1;
let lastLog = performance.now();
let maxDivergence = 0;
const classNames = ["basal", "prism", "inhibited", "rough"];
try {
  for (;;) {
    const tr = performance.now();
    const relax = solver.relaxField();
    const relaxMs = performance.now() - tr;
    totalSweeps += relax.sweeps;
    if (!relax.converged) {
      stop = "unconverged";
      appendFileSync(eventsPath, `${JSON.stringify({ tick: solver.tick, relax, stop })}\n`);
      break;
    }
    if ((relax.divergenceResidual ?? 0) > maxDivergence) maxDivergence = relax.divergenceResidual ?? 0;
    // Kinetic-demand volume rate from the accepted boundary state (the rate the update will use).
    let demandRate = 0; // fill fraction per second, summed
    let partial = 0;
    const byClass = [0, 0, 0, 0];
    const rateByClass = [0, 0, 0, 0];
    let maxSigmaB = 0;
    let minSigmaB = Infinity;
    for (const x of solver.boundaryCells() as number[]) {
      partial += solver.f[x] as number;
      const cls = solver.facetClassOf(x) as string;
      const ci = classNames.indexOf(cls);
      byClass[ci] = (byClass[ci] as number) + 1;
      let rate: number;
      let sb: number;
      if (surfacePolicy === "balance-hv-facet-v7") {
        const st = solver.balanceBoundaryState(x);
        rate = (st.facetArea * st.alphaHKBoundary * vKinMS * st.sigmaBoundary) / dxM;
        sb = st.sigmaBoundary;
      } else {
        const st = solver.boundaryState(x);
        rate = (st.alphaHKBoundary * vKinMS * st.sigmaBoundary) / dxM;
        sb = st.sigmaBoundary;
      }
      if (sb > maxSigmaB) maxSigmaB = sb;
      if (sb < minSigmaB) minSigmaB = sb;
      demandRate += rate;
      rateByClass[ci] = (rateByClass[ci] as number) + rate;
    }
    const timeBefore = solver.simTimeSeconds as number;
    const attachedBefore = solver.attachedCount as number;
    const massBefore = attachedBefore + partial; // sites
    const sh = shape();
    const surface = solver.advanceSurface();
    for (const x of solver.lastAttached as number[]) attached.push(x);
    if (surface.attachedNow > 0) attachEvents++;
    const rec = {
      tick: solver.tick,
      tBefore: timeBefore,
      dt: surface.deltaTimeSeconds,
      sweeps: relax.sweeps,
      relaxMs: Math.round(relaxMs * 10) / 10,
      residual: relax.residual,
      divergence: relax.divergenceResidual,
      attachedBefore,
      partialBefore: partial,
      massBeforeSites: massBefore,
      ledgerMassBefore: null as number | null,
      demandRateSitesPerS: demandRate,
      demandRateM3PerS: demandRate * siteVolumeM3,
      boundaryByClass: byClass,
      rateByClass,
      sigmaBRange: [minSigmaB, maxSigmaB],
      attachedNow: surface.attachedNow,
      holeFillCount: surface.holeFillCount,
      fillLedger: solver.fillLedger,
      clipped: solver.saturationClippedFill,
      holeDeficit: solver.holeFillDeficit,
      shapeBefore: { zLayers: sh.zLayers, rCentral: sh.rCentral, rMax: sh.rMax, centralFill: sh.centralFillFraction, boxFill: sh.boxFillFraction, cOverCirc: sh.cOverCirc, cOverApothem: sh.cOverApothem, cOverEqCircle: sh.cOverEqCircle },
      contact: solver.domainContact(),
      wallS: (performance.now() - t0) / 1000,
    };
    appendFileSync(eventsPath, `${JSON.stringify(rec)}\n`);
    // Save full state (attached set, partial fills) at shape milestones and optionally every K events.
    const milestone = sh.zLayers * 100 + sh.rCentral;
    if ((surface.attachedNow > 0 && snapEvery > 0 && attachEvents % snapEvery === 0) || milestone !== lastMilestone) {
      lastMilestone = milestone;
      const partials: Array<[number, number]> = [];
      for (const x of solver.boundaryCells() as number[]) if ((solver.f[x] as number) > 0) partials.push([x, solver.f[x] as number]);
      appendFileSync(
        snapsPath,
        `${JSON.stringify({ tick: solver.tick, tAfter: solver.simTimeSeconds, attachedCount: solver.attachedCount, shapeBefore: sh, attachedAfter: [...attached], partialsAfter: partials })}\n`,
      );
    }
    const now = performance.now();
    if (now - lastLog > 30_000) {
      lastLog = now;
      log(`tick=${solver.tick} t=${solver.simTimeSeconds.toExponential(4)} attached=${solver.attachedCount} layers=${sh.zLayers} r=${sh.rCentral} c/a_circ=${sh.cOverCirc.toFixed(3)} sweeps=${relax.sweeps} wall=${((now - t0) / 1000).toFixed(0)}s`);
    }
    if (surface.stalled) { stop = "stalled"; break; }
    if (solver.domainContact()) { stop = "domain-contact"; break; }
    if (maxAttached > 0 && solver.attachedCount >= maxAttached) { stop = "max-attached"; break; }
    if (maxLayers > 0 && sh.zLayers >= maxLayers) { stop = "max-layers"; break; }
    if ((now - t0) / 1000 > maxWallS) { stop = "wall-budget"; break; }
  }
} catch (error) {
  stop = "solver-error";
  log(`error: ${error instanceof Error ? error.stack ?? error.message : String(error)}`);
}
const finalShape = shape();
let partialEnd = 0;
for (const x of solver.boundaryCells() as number[]) partialEnd += solver.f[x] as number;
const result = {
  stop,
  tick: solver.tick,
  simTimeSeconds: solver.simTimeSeconds,
  attachedCount: solver.attachedCount,
  partialFill: partialEnd,
  massSites: solver.attachedCount + partialEnd,
  ledgerMassSites: seedSites + solver.fillLedger + solver.holeFillDeficit,
  fillLedger: solver.fillLedger,
  clipped: solver.saturationClippedFill,
  holeDeficit: solver.holeFillDeficit,
  holeFillCountTotal: solver.holeFillCountTotal,
  totalSweeps,
  maxDivergence,
  wallS: (performance.now() - t0) / 1000,
  finalShape,
  finishedAt: new Date().toISOString(),
};
writeFileSync(resolve(out, "result.json"), JSON.stringify(result, null, 2));
log(`end stop=${stop} tick=${solver.tick} t=${solver.simTimeSeconds} attached=${solver.attachedCount} wall=${result.wallS.toFixed(1)}s`);

// SCRATCH probe audit for the V5 protocol (not evidence). Recomputes every oracle-side number of
// the four registered intervals from the probe's raw runs/<label>/events.jsonl and spec.json, by
// this script's own reading of the brief's rule, and compares with the probe's cmp/*.json.
// Usage: node audit-oracle.mts   (reads only; writes oracle-audit.json beside this script)
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROBE = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe";

const CASES = [
  { name: "case C v7", label: "e2-v7-m8-s10-n48", thr1: 1000, thr2: 4000, cmp: "e2-1000-4000" },
  { name: "case C v6", label: "p5-v6-m8-s10-n48", thr1: 1000, thr2: 4000, cmp: "p5-1000-4000" },
  { name: "case A v7", label: "p1-v7-m6-s906-n48", thr1: 500, thr2: 2000, cmp: "p1-500-2000" },
  { name: "case A v6", label: "p2-v6-m6-s906-n48", thr1: 500, thr2: 2000, cmp: "p2-500-2000" },
];

function load(label: string) {
  const dir = resolve(PROBE, "runs", label);
  const spec = JSON.parse(readFileSync(resolve(dir, "spec.json"), "utf8"));
  const lines = readFileSync(resolve(dir, "events.jsonl"), "utf8").trim().split("\n");
  const all = lines.map((l) => JSON.parse(l));
  const ev = all.filter((e: any) => e.shapeBefore !== undefined);
  const result = existsSync(resolve(dir, "result.json")) ? JSON.parse(readFileSync(resolve(dir, "result.json"), "utf8")) : null;
  return { dir, spec, all, ev, result };
}

const out: any = {};
const say = (s: string) => console.log(s);

for (const c of CASES) {
  const { spec, all, ev, result } = load(c.label);
  const seed = spec.derived.seedSites as number;
  const o = spec.options;
  say(`\n=== ${c.name}: runs/${c.label} (${o.surfacePolicy}, T ${o.tempC}, sigma ${o.sigmaInfinity}, N ${o.dims.nx}, cfl ${o.cflFill}); records ${all.length}, with shape ${ev.length}`);
  // Structural checks over the whole record.
  let tickOk = true;
  let timeExact = true;
  let maxTimeGap = 0;
  let maxLedgerRel = 0;
  let maxDemandRel = 0;
  let maxDiv = 0;
  let maxRes = 0;
  let massMonotone = true;
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i];
    if (e.tick !== i + 1) tickOk = false;
    if (i > 0) {
      const p = ev[i - 1];
      const tPred = p.tBefore + p.dt;
      if (tPred !== e.tBefore) {
        timeExact = false;
        maxTimeGap = Math.max(maxTimeGap, Math.abs(tPred - e.tBefore));
      }
      if (e.massBeforeSites < p.massBeforeSites) massMonotone = false;
    }
    const prevLedger = i === 0 ? 0 : ev[i - 1].fillLedger;
    const prevHole = i === 0 ? 0 : ev[i - 1].holeDeficit;
    const prevClip = i === 0 ? 0 : ev[i - 1].clipped;
    // O1: attached + partial = seed + placed fill + hole-fill deficit, at the start of every update.
    const lhs = e.attachedBefore + e.partialBefore;
    const rhs = seed + prevLedger + prevHole;
    maxLedgerRel = Math.max(maxLedgerRel, Math.abs(lhs - rhs) / rhs);
    // Demand identity per update: placed + clipped increment = recorded demand rate x dt.
    const inc = e.fillLedger + e.clipped - (prevLedger + prevClip);
    const dem = e.demandRateSitesPerS * e.dt;
    maxDemandRel = Math.max(maxDemandRel, Math.abs(inc - dem) / dem);
    if ((e.divergence ?? 0) > maxDiv) maxDiv = e.divergence;
    if ((e.residual ?? 0) > maxRes) maxRes = e.residual;
  }
  say(`  ticks consecutive from 1: ${tickOk}; tBefore(k+1) == tBefore(k) + dt(k) exactly: ${timeExact} (max gap ${maxTimeGap}); mass non-decreasing: ${massMonotone}`);
  say(`  over all ${ev.length} records: max |attached+partial - (seed+fillLedger+holeDeficit)| / rhs = ${maxLedgerRel.toExponential(3)}; max |d(fillLedger+clipped) - demandRate*dt| / (demandRate*dt) = ${maxDemandRel.toExponential(3)}; max residual ${maxRes.toExponential(3)}, max divergence ${maxDiv.toExponential(3)}`);

  const i1 = ev.findIndex((e: any) => e.massBeforeSites >= c.thr1);
  const i2 = ev.findIndex((e: any) => e.massBeforeSites >= c.thr2);
  const e1 = ev[i1];
  const e2 = ev[i2];
  const before1 = ev[i1 - 1];
  const before2 = ev[i2 - 1];
  const dxM = o.dxUm * 1e-6;
  const siteV_cmp = (Math.sqrt(3) / 2) * dxM ** 3; // compare.mts's arithmetic
  const siteV_drv = spec.derived.siteVolumeM3 as number; // oracle.mts's (dx*dx*dx)
  const t1 = e1.tBefore;
  const t2 = e2.tBefore;
  const m1s = e1.massBeforeSites;
  const m2s = e2.massBeforeSites;
  const dms = m2s - m1s;
  const m1 = m1s * siteV_cmp;
  const m2 = m2s * siteV_cmp;
  const dm = m2 - m1; // compare.mts: (m2s*siteV) - (m1s*siteV)
  // Demand integral, two ways.
  const D = (i: number) => (i === 0 ? seed : seed + ev[i - 1].fillLedger + ev[i - 1].clipped);
  const demandSitesLedger = D(i2) - D(i1);
  let demandSitesRate = 0;
  let holeCount = 0;
  let attachSteps = 0;
  let sweeps = 0;
  let relaxMs = 0;
  for (let k = i1; k < i2; k++) {
    demandSitesRate += ev[k].demandRateSitesPerS * ev[k].dt;
    holeCount += ev[k].holeFillCount;
    if (ev[k].attachedNow > 0) attachSteps++;
    sweeps += ev[k].sweeps;
    relaxMs += ev[k].relaxMs;
  }
  const placed = before2.fillLedger - before1.fillLedger;
  const clip = before2.clipped - before1.clipped;
  const hole = before2.holeDeficit - before1.holeDeficit;
  const geomFromLedger = placed + hole; // geometric growth by the mass identity
  // Shape at t1 and t2 and c/a_c over the interval.
  const shp = (e: any) => {
    const s = e.shapeBefore;
    const r = s.rCentral;
    const full = 3 * r * r + 3 * r + 1;
    const nC = s.centralFill * full;
    const caRecomputed = (s.zLayers / 2) / Math.sqrt(r * r + r + 1 / 3);
    return { tick: e.tick, zLayers: s.zLayers, rCentral: r, rMax: s.rMax, nCentral: Math.round(nC), nCentralRaw: nC, fullHex: full, boxFill: s.boxFill, cOverCirc: s.cOverCirc, cOverCircRecomputed: caRecomputed, cOverApothem: s.cOverApothem, attachedBefore: e.attachedBefore, partialBefore: e.partialBefore };
  };
  const s1 = shp(e1);
  const s2 = shp(e2);
  let caMin = Infinity, caMax = -Infinity, caMinTick = -1, caMaxTick = -1, apMin = Infinity, apMax = -Infinity;
  let caMinOpen = Infinity, caMaxOpen = -Infinity;
  let maxCaDiff = 0;
  for (let k = i1; k <= i2; k++) {
    const s = ev[k].shapeBefore;
    const r = s.rCentral;
    const ca = (s.zLayers / 2) / Math.sqrt(r * r + r + 1 / 3);
    maxCaDiff = Math.max(maxCaDiff, Math.abs(ca - s.cOverCirc));
    if (s.cOverCirc < caMin) { caMin = s.cOverCirc; caMinTick = ev[k].tick; }
    if (s.cOverCirc > caMax) { caMax = s.cOverCirc; caMaxTick = ev[k].tick; }
    if (k < i2) { caMinOpen = Math.min(caMinOpen, s.cOverCirc); caMaxOpen = Math.max(caMaxOpen, s.cOverCirc); }
    apMin = Math.min(apMin, s.cOverApothem);
    apMax = Math.max(apMax, s.cOverApothem);
  }
  // compare.mts's other "c/a_c" at t1 (area of the actual central count, equal-area hexagon).
  const area1 = s1.nCentral * (Math.sqrt(3) / 2) * dxM * dxM;
  const aP1 = Math.sqrt(area1 / (2 * Math.sqrt(3)));
  const aC1 = (2 * aP1) / Math.sqrt(3);
  const cOr1 = (s1.zLayers * dxM) / 2;
  const rEq1 = Math.sqrt(area1 / Math.PI);
  // Contact, layer cap and stop.
  let contactBefore = false;
  let maxLayersTo2 = 0;
  for (let k = 0; k <= i2; k++) {
    if (ev[k].contact) contactBefore = true;
    maxLayersTo2 = Math.max(maxLayersTo2, ev[k].shapeBefore.zLayers);
  }
  let maxDivTo2 = 0, maxResTo2 = 0, maxSweepsTo2 = 0;
  for (let k = 0; k <= i2; k++) {
    maxDivTo2 = Math.max(maxDivTo2, ev[k].divergence);
    maxResTo2 = Math.max(maxResTo2, ev[k].residual);
    maxSweepsTo2 = Math.max(maxSweepsTo2, ev[k].sweeps);
  }
  // Wall times.
  const wallEndPrev = before2.wallS; // end of the update before t2: the state at t2 exists
  const wallRec2 = e2.wallS; // end of the update starting at t2 (relaxation + advance)
  const wallRelax2 = before2.wallS + e2.relaxMs / 1000; // t2's relaxation done (relax-then-record)
  let sweepsTo2 = 0;
  for (let k = 0; k <= i2; k++) sweepsTo2 += ev[k].sweeps;
  const rec = {
    run: `runs/${c.label}`,
    tick1: e1.tick, tick2: e2.tick, index1: i1, index2: i2,
    massBeforePrev1: before1.massBeforeSites, massBeforePrev2: before2.massBeforeSites,
    t1, t2, dt: t2 - t1,
    m1Sites: m1s, m2Sites: m2s, dmSites: dms,
    m1Um3: m1 * 1e18, m2Um3: m2 * 1e18, dmUm3: dm * 1e18,
    siteVolume_compare: siteV_cmp, siteVolume_driver: siteV_drv,
    demandSitesLedger, demandSitesRate, demandUm3: demandSitesLedger * siteV_cmp * 1e18,
    demandRelDiffTwoWays: (demandSitesRate - demandSitesLedger) / demandSitesLedger,
    placedSites: placed, placedUm3: placed * siteV_cmp * 1e18,
    clippedSites: clip, holeDeficitSites: hole, holeFillCount: holeCount,
    geomMinusPlacedPlusHole: dms - geomFromLedger,
    geomOverDemand: dms / demandSitesLedger,
    geomOverPlaced: dms / placed,
    updates: i2 - i1, updatesWithAttachment: attachSteps, sweepsInInterval: sweeps, relaxSecondsInInterval: relaxMs / 1000,
    shape1: s1, shape2: s2,
    cOverCirc: { min: caMin, minTick: caMinTick, max: caMax, maxTick: caMaxTick, minExcludingT2: caMinOpen, maxExcludingT2: caMaxOpen, maxRecomputeDiff: maxCaDiff },
    cOverApothem: { min: apMin, max: apMax },
    compareT1Line: { cOverRe: cOr1 / rEq1, cOverAp: cOr1 / aP1, cOverAcFromCount: cOr1 / aC1, cUm: cOr1 * 1e6, rEqUm: rEq1 * 1e6 },
    contactAtOrBeforeT2: contactBefore, maxLayersToT2: maxLayersTo2, maxDivergenceToT2: maxDivTo2, maxResidualToT2: maxResTo2, maxSweepsToT2: maxSweepsTo2,
    wall: { endOfUpdateBeforeT2: wallEndPrev, recordT2: wallRec2, t2RelaxationDone: wallRelax2, updatesToT2Inclusive: i2 + 1, sweepsToT2Inclusive: sweepsTo2 },
    runStop: result?.stop ?? "no result.json", runWall: result?.wallS ?? ev[ev.length - 1].wallS, lastRecordTick: ev[ev.length - 1].tick,
  };
  out[c.name] = rec;
  say(`  t1: tick ${rec.tick1} (index ${i1}), tBefore ${t1} s, mass ${m1s} sites (previous record's mass ${before1.massBeforeSites}); t2: tick ${rec.tick2}, tBefore ${t2} s, mass ${m2s} sites (previous ${before2.massBeforeSites})`);
  say(`  dt ${t2 - t1} s; geometric growth ${dms} sites = ${dm * 1e18} um3 (m1 ${m1 * 1e18} um3, m2 ${m2 * 1e18} um3; site volume ${siteV_cmp} m3 [compare.mts], ${siteV_drv} [driver])`);
  say(`  demand integral ${demandSitesLedger} sites (ledger) vs ${demandSitesRate} (sum rate*dt), rel diff ${rec.demandRelDiffTwoWays.toExponential(3)}; = ${rec.demandUm3} um3`);
  say(`  placed fill ${placed} sites = ${rec.placedUm3} um3; clipped ${clip} sites; hole-fill deficit ${hole} sites over ${holeCount} hole fills; geometric - (placed + hole) = ${rec.geomMinusPlacedPlusHole.toExponential(3)} sites`);
  say(`  geometric/demand ${rec.geomOverDemand}; geometric/placed ${rec.geomOverPlaced}; updates ${i2 - i1} (${attachSteps} with attachment), sweeps ${sweeps}, relaxation ${(relaxMs / 1000).toFixed(1)} s`);
  say(`  shape t1: layers ${s1.zLayers}, r ${s1.rCentral} (rMax ${s1.rMax}), central cells ${s1.nCentralRaw} of ${s1.fullHex}, box fill ${s1.boxFill}, c/a_c ${s1.cOverCirc} (recomputed ${s1.cOverCircRecomputed}), attached ${s1.attachedBefore}, partial ${s1.partialBefore}`);
  say(`  shape t2: layers ${s2.zLayers}, r ${s2.rCentral} (rMax ${s2.rMax}), central cells ${s2.nCentralRaw} of ${s2.fullHex}, box fill ${s2.boxFill}, c/a_c ${s2.cOverCirc} (recomputed ${s2.cOverCircRecomputed}), attached ${s2.attachedBefore}, partial ${s2.partialBefore}`);
  say(`  c/a_c over ticks ${rec.tick1}..${rec.tick2} inclusive: min ${caMin} (tick ${caMinTick}), max ${caMax} (tick ${caMaxTick}); excluding t2: ${caMinOpen} to ${caMaxOpen}; recompute max diff ${maxCaDiff}; c/a_p ${apMin} to ${apMax}`);
  say(`  compare.mts t1 line: c ${rec.compareT1Line.cUm} um, R_eq ${rec.compareT1Line.rEqUm} um, c/R_eq ${rec.compareT1Line.cOverRe}, c/a_p ${rec.compareT1Line.cOverAp}, "c/a_c" from the central count ${rec.compareT1Line.cOverAcFromCount}`);
  say(`  to t2: contact ${contactBefore}, max layers ${maxLayersTo2}, max divergence ${maxDivTo2.toExponential(4)}, max residual ${maxResTo2.toExponential(4)}, max sweeps ${maxSweepsTo2}`);
  say(`  wall: end of update before t2 ${wallEndPrev.toFixed(1)} s; t2's relaxation done ${wallRelax2.toFixed(1)} s; record t2 written ${wallRec2.toFixed(1)} s; updates to t2 inclusive ${i2 + 1}, sweeps ${sweepsTo2}; run stop ${rec.runStop} at wall ${Number(rec.runWall).toFixed(1)} s, last tick ${rec.lastRecordTick}`);

  // Cross-check against the probe's cmp/<case>-*.json oracle fields.
  const cmpDir = resolve(PROBE, "cmp");
  for (const suffix of ["A", "B", "C", "D", "E", "F-uniform-basal", "F-uniform-prism", "F-top-terrace"]) {
    const f = resolve(cmpDir, `${c.cmp}-${suffix}.json`);
    if (!existsSync(f)) continue;
    const j = JSON.parse(readFileSync(f, "utf8"));
    const eq = (a: number, b: number) => (a === b ? "equal" : `DIFF ${(a - b).toExponential(3)}`);
    say(`  cmp/${c.cmp}-${suffix}.json: tick1 ${j.tick1} (${j.tick1 === rec.tick1 ? "same" : "DIFF"}), tick2 ${j.tick2} (${j.tick2 === rec.tick2 ? "same" : "DIFF"}), t1 ${eq(j.t1, t1)}, t2 ${eq(j.t2, t2)}, m1 ${eq(j.m1, m1)}, m2 ${eq(j.m2, m2)}, dmOracle ${eq(j.dmOracle, dm)}, dmDemand ${eq(j.dmDemand, (D(i2) - D(i1)) * siteV_cmp)} (mine ledger ${(demandSitesLedger * siteV_cmp * 1e18).toFixed(9)} vs ${(j.dmDemand * 1e18).toFixed(9)} um3), clip12 ${eq(j.clip12, clip)}, hole12 ${eq(j.hole12, hole)}`);
  }
}
writeFileSync(resolve(HERE, "oracle-audit.json"), JSON.stringify(out, null, 2));
console.log(`\nnode ${process.version}`);

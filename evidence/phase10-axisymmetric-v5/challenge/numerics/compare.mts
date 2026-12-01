// SCRATCH V5 comparison (not evidence): oracle mass growth between t1 and t2 against solver-axi
// grown from a matched cylinder over the same interval.
//
// Usage: node compare.mts --run runs/<oracle label> --tick1 <k> --tick2 <k>
//        [--hs 0.35,0.175] [--rules eqarea,apothem] [--arms uniform-basal,uniform-prism,top-terrace]
//        [--extentFactor 200] [--maxWall 1500] --out <file prefix>
//
// Oracle side (read from its events.jsonl): t1 and t2 are the tBefore of the named interface updates,
// where the mass (attached + partial fill, in sites) is exact; mass in m^3 = sites * (sqrt(3)/2) dx^3.
// Shape at t1: zLayers (half-length c = zLayers dx / 2) and the central layer's attached cell count n
// (area n (sqrt(3)/2) dx^2): equal-area circle R_eq = sqrt(area / pi); hexagon of that area has
// apothem a_p = sqrt(area / (2 sqrt(3))) and circumradius a_c = 2 a_p / sqrt(3).
// Start-matching rules (equal volume V1 and equal aspect):
//   eqarea:  c_cyl / R_cyl = c / R_eq   (then R_cyl = R_eq and c_cyl = c when the oracle is a full prism)
//   apothem: c_cyl / R_cyl = c / a_p
// with pi R_cyl^2 (2 c_cyl) = V1. The cylinder is cell-centre filled at each h (rc < R/h, zc < c/h).
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { axi, growV4 } from "./v5lib.mts";

const args = process.argv.slice(2);
function arg(name: string, fallback?: string): string {
  const k = args.indexOf(`--${name}`);
  if (k < 0) {
    if (fallback === undefined) throw new Error(`missing --${name}`);
    return fallback;
  }
  return args[k + 1] as string;
}
const runDir = resolve(arg("run"));
let tick1 = Number(arg("tick1", "0"));
let tick2 = Number(arg("tick2", "0"));
const mass1 = Number(arg("mass1", "0")); // alternatively: the first update whose geometric mass (sites) reaches these
const mass2 = Number(arg("mass2", "0"));
const hs = arg("hs", "0.35,0.175").split(",").map(Number);
const rules = arg("rules", "eqarea,apothem").split(",");
const arms = arg("arms", "uniform-basal,uniform-prism,top-terrace").split(",") as any[];
const fills = arg("fills", "centre,topup,attached").split(",");
const extentFactor = Number(arg("extentFactor", "200"));
const maxWallS = Number(arg("maxWall", "1500"));
const out = arg("out");

const spec = JSON.parse(readFileSync(resolve(runDir, "spec.json"), "utf8"));
const events = readFileSync(resolve(runDir, "events.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
const byTick = new Map<number, any>();
for (const e of events) byTick.set(e.tick, e); // e.tick is the tick AFTER the update; tBefore is its start
if (mass1 > 0) tick1 = (events.find((e: any) => e.massBeforeSites >= mass1) ?? { tick: 0 }).tick;
if (mass2 > 0) tick2 = (events.find((e: any) => e.massBeforeSites >= mass2) ?? { tick: 0 }).tick;
const e1 = byTick.get(tick1);
const e2 = byTick.get(tick2);
if (e1 === undefined || e2 === undefined) throw new Error("tick not found");
const dxM = spec.options.dxUm * 1e-6;
const siteV = (Math.sqrt(3) / 2) * dxM ** 3;
const T = spec.options.tempC;
const sigma = spec.options.sigmaInfinity;
const pressurePa = spec.options.pressurePa;
const t1 = e1.tBefore as number;
const t2 = e2.tBefore as number;
const m1 = (e1.massBeforeSites as number) * siteV;
const m2 = (e2.massBeforeSites as number) * siteV;
const dmOracle = m2 - m1;
const rate1 = e1.demandRateM3PerS as number;
// Kinetic-demand integral at a step boundary: seed + placed fill + clipping after the previous update.
const seedSites = spec.derived.seedSites as number;
const prev1 = byTick.get(tick1 - 1);
const prev2 = byTick.get(tick2 - 1);
const demand1 = seedSites + (prev1 === undefined ? 0 : prev1.fillLedger + prev1.clipped);
const demand2 = seedSites + (prev2 === undefined ? 0 : prev2.fillLedger + prev2.clipped);
const dmDemand = (demand2 - demand1) * siteV;
// Hole-fill and clipping inside the interval, in sites.
const clip12 = (prev2?.clipped ?? 0) - (prev1?.clipped ?? 0);
const hole12 = (prev2?.holeDeficit ?? 0) - (prev1?.holeDeficit ?? 0);

// Central-layer cell count at t1 from the snapshots (the last snapshot taken before t1's update).
const snaps = readFileSync(resolve(runDir, "snapshots.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
let snap1: any = null;
for (const s of snaps) if (s.tick <= tick1 - 1 + 1e-9 && (snap1 === null || s.tick > snap1.tick)) snap1 = s;
const sh1 = e1.shapeBefore;
// The shape record in events carries zLayers, rCentral, centralFill; recover n from centralFill and r.
const r1 = sh1.rCentral as number;
const nCentral = Math.round((sh1.centralFill as number) * (3 * r1 * r1 + 3 * r1 + 1));
const zLayers = sh1.zLayers as number;
const cOr = (zLayers * dxM) / 2;
const areaCentral = nCentral * (Math.sqrt(3) / 2) * dxM * dxM;
const rEq = Math.sqrt(areaCentral / Math.PI);
const aP = Math.sqrt(areaCentral / (2 * Math.sqrt(3)));
const aC = (2 * aP) / Math.sqrt(3);
const sh2 = e2.shapeBefore;

const lines: string[] = [];
const say = (s: string) => {
  lines.push(s);
  console.log(s);
};
say(`V5 probe comparison (scratch). Oracle run ${runDir}`);
say(`  oracle: policy ${spec.options.surfacePolicy}, T ${T} C, sigma_inf ${sigma}, N ${spec.options.dims.nx}, dx ${spec.options.dxUm} um`);
say(`  t1 = ${t1.toFixed(6)} s (tick ${tick1}), mass ${e1.massBeforeSites.toFixed(4)} sites = ${(m1 * 1e18).toFixed(5)} um3 (attached ${e1.attachedBefore}, partial ${e1.partialBefore.toFixed(3)}); ` +
  `layers ${zLayers}, r ${r1}, central cells ${nCentral} (full hexagon ${3 * r1 * r1 + 3 * r1 + 1}), box fill ${sh1.boxFill.toFixed(3)}`);
say(`  t1 shape: c ${(cOr * 1e6).toFixed(4)} um, R_eq ${(rEq * 1e6).toFixed(4)} um, apothem ${(aP * 1e6).toFixed(4)} um, circumradius ${(aC * 1e6).toFixed(4)} um; ` +
  `c/R_eq ${(cOr / rEq).toFixed(4)}, c/a_p ${(cOr / aP).toFixed(4)}, c/a_c ${(cOr / aC).toFixed(4)}`);
say(`  t2 = ${t2.toFixed(6)} s (tick ${tick2}), mass ${e2.massBeforeSites.toFixed(4)} sites = ${(m2 * 1e18).toFixed(5)} um3; layers ${sh2.zLayers}, r ${sh2.rCentral}, box fill ${sh2.boxFill.toFixed(3)}, c/a_c ${sh2.cOverCirc.toFixed(4)}`);
say(`  oracle mass growth dm = ${(dmOracle * 1e18).toFixed(5)} um3 over dt = ${(t2 - t1).toFixed(6)} s (m2/m1 ${(m2 / m1).toFixed(4)}); demand rate at t1 ${(rate1 * 1e18).toFixed(5)} um3/s`);
say(`  oracle kinetic-demand integral over the same interval ${(dmDemand * 1e18).toFixed(5)} um3 (geometric/demand ${(dmOracle / dmDemand).toFixed(4)}; clipping ${clip12.toFixed(3)} sites, hole-fill deficit ${hole12.toFixed(3)} sites)`);

// End size estimate for the core: scale the start by (m2/m1)^(1/3), then 30% margin.
const growth = Math.cbrt(m2 / m1);
const results: any[] = [];
const t0 = performance.now();
for (const rule of rules) {
  const k = rule === "eqarea" ? cOr / rEq : cOr / aP;
  const R = Math.cbrt(m1 / (2 * Math.PI * k));
  const c = k * R;
  for (const hUm of hs) {
    const h = hUm * 1e-6;
    const rCells = R / h;
    const zCells = c / h;
    const endR = R * growth * 1.3;
    const endC = c * growth * 1.3;
    const margin = Math.max(4, Math.ceil(Math.max(endR, endC) / (2 * h)));
    const coreCellsR = Math.ceil(endR / h) + margin;
    const coreCellsZ = Math.ceil(endC / h) + margin;
    const extentM = extentFactor * Math.max(endR / 1.3, endC / 1.3);
    // Start volume of the cell-centre fill (both halves) and its dimensions.
    const grid = axi.makeAxiGrid({ cellSizeM: h, coreCellsR, coreCellsZ, extentRM: extentM, extentZM: extentM });
    const filled = axi.fillByCentre(grid, (rc: number, zc: number) => rc < rCells && zc < zCells);
    let vHalf = 0;
    let nr = 0;
    let nz = 0;
    for (let j = 0; j < grid.nz; j++) for (let i = 0; i < grid.nr; i++) {
      if (filled[i + grid.nr * j] === 1) {
        vHalf += axi.ringVolume(grid.re[i], grid.re[i + 1], grid.ze[j + 1] - grid.ze[j]);
        nr = Math.max(nr, i + 1);
        nz = Math.max(nz, j + 1);
      }
    }
    const vCentre = 2 * vHalf;
    say(`  rule ${rule}, h ${hUm} um: target R ${(R * 1e6).toFixed(4)} um (${rCells.toFixed(3)} cells), c ${(c * 1e6).toFixed(4)} um (${zCells.toFixed(3)} cells); ` +
      `centre fill ${nr} x ${nz} cells, R_f ${(nr * hUm).toFixed(3)} um, c_f ${(nz * hUm).toFixed(3)} um, c_f/R_f ${(nz / nr).toFixed(4)} (target ${k.toFixed(4)}), ` +
      `start volume ${(vCentre * 1e18).toFixed(5)} um3 (${((vCentre / m1 - 1) * 100).toFixed(2)}% vs oracle m1); top-up start: floor ${Math.floor(rCells + 1e-9)} x ${Math.floor(zCells + 1e-9)} cells plus a uniform boundary fill to m1; ` +
      `grid ${grid.nr} x ${grid.nz}, core ${coreCellsR} x ${coreCellsZ}, extent ${(extentM * 1e6).toFixed(1)} um`);
    for (const fillMode of fills) for (const arm of arms) {
      const ta = performance.now();
      // "attached": the cylinder of the oracle's attached volume (what its field sees), cell-centre
      // filled, then a uniform boundary fill up to m1 (the oracle's partial fill), if room.
      const a1 = (e1.attachedBefore as number) * siteV;
      const RA = Math.cbrt(a1 / (2 * Math.PI * k));
      let res: any;
      try {
        res = growV4({
        ...(fillMode === "topup" ? { topUpVolumeM3: m1 } : {}),
        ...(fillMode === "attached" ? { topUpVolumeM3: m1, topUpCore: "centre" } : {}),
        cellSizeM: h,
        sigmaInf: sigma,
        tempC: T,
        pressurePa,
        tEndS: t2 - t1,
        radiusM: fillMode === "attached" ? RA : R,
        halfLengthM: fillMode === "attached" ? k * RA : c,
        coreRM: coreCellsR * h,
        coreZM: coreCellsZ * h,
        extentM,
        completionsPerSolve: 1,
        arm,
        readTimes: [0, 0.25 * (t2 - t1), 0.5 * (t2 - t1), 0.75 * (t2 - t1), t2 - t1],
        maxWallS,
      });
      } catch (error) {
        say(`    ${fillMode.padEnd(6)} ${arm.padEnd(13)} not run: ${error instanceof Error ? error.message : String(error)}`);
        results.push({ rule, h: hUm, fill: fillMode, arm, status: "not-run", reason: error instanceof Error ? error.message : String(error) });
        continue;
      }
      const wall = (performance.now() - ta) / 1000;
      const vStart = res.ledger.startTotalM3 as number;
      if (fillMode === "centre" && Math.abs(vStart / vCentre - 1) > 1e-12) throw new Error("centre start volume mismatch");
      const dmAxi = res.shape.volumeM3 - vStart;
      const ro0 = res.readouts[0];
      const coreHit = res.shape.H.length >= coreCellsR - 1 || res.shape.R.length >= coreCellsZ - 1;
      const rec = {
        rule, h: hUm, fill: fillMode, topUpFraction: res.ledger.topUpFraction, arm, status: res.status, failure: res.failure, wallS: wall, solves: res.solves, events: res.events,
        maxNewton: res.maxNewton, nonPositive: res.nonPositive, maxOuter: res.maxOuterFinal, maxBalance: res.maxBalance,
        imbalance: res.ledger.imbalanceOverStart, vStartM3: vStart, vEndM3: res.shape.volumeM3, dmAxiM3: dmAxi,
        ratioDm: dmAxi / dmOracle, ratioDmDemand: dmAxi / dmDemand, ratioRelative: (dmAxi / vStart) / (dmOracle / m1), rate0M3PerS: ro0?.rateM3PerS ?? null,
        ratioRate0: ro0 === undefined ? null : ro0.rateM3PerS / rate1,
        rate0PerVolume: ro0 === undefined ? null : (ro0.rateM3PerS / vStart) / (rate1 / m1),
        readouts: res.readouts, endShape: { L: res.shape.halfLengthM, R0: res.shape.equatorRadiusM, D: res.shape.hollowDepthM, Rmax: res.shape.maxRadiusM },
        coreHit,
      };
      results.push(rec);
      say(`    ${fillMode.padEnd(6)} ${arm.padEnd(13)} ${res.status} start ${((vStart / m1 - 1) * 100).toFixed(2)}%${fillMode !== "centre" ? ` (f0 ${res.ledger.topUpFraction.toFixed(3)})` : ""} solves ${res.solves} wall ${wall.toFixed(1)} s; dm ${(dmAxi * 1e18).toFixed(5)} um3, ratio dm ${rec.ratioDm.toFixed(4)} (vs demand ${rec.ratioDmDemand.toFixed(4)}), ` +
        `ratio dm/V ${rec.ratioRelative.toFixed(4)}; start rate ratio ${rec.ratioRate0?.toFixed(4)} (per volume ${rec.rate0PerVolume?.toFixed(4)}); ` +
        `end L ${(res.shape.halfLengthM * 1e6).toFixed(3)} R0 ${(res.shape.equatorRadiusM * 1e6).toFixed(3)} hollow ${(res.shape.hollowDepthM * 1e6).toFixed(3)} um; ` +
        `maxNewton ${res.maxNewton}, nonPositive ${res.nonPositive}, imbalance ${res.ledger.imbalanceOverStart.toExponential(1)}${coreHit ? " CORE-HIT" : ""}`);
    }
  }
}
say(`  total wall ${((performance.now() - t0) / 1000).toFixed(1)} s, node ${process.version}`);
writeFileSync(`${out}.json`, JSON.stringify({ runDir, spec: spec.options, tick1, tick2, t1, t2, m1, m2, dmOracle, dmDemand, clip12, hole12, rate1, shape1: { zLayers, r1, nCentral, cOr, rEq, aP, aC }, shape2: sh2, results }, null, 2));
writeFileSync(`${out}.txt`, `${lines.join("\n")}\n`);
appendFileSync(`${out}.cmd.txt`, `node compare.mts ${args.join(" ")}\n`);

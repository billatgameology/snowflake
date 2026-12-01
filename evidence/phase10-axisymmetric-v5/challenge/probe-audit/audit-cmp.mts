// SCRATCH probe audit for the V5 protocol (not evidence). For the four registered intervals:
// (b) every eqarea solver-axi row the probe ran, by grid, arm and fill, with the ratio recomputed
// from the row's own dmAxiM3 over this audit's oracle numbers (oracle-audit.json), the start-mass
// error, and the missing (held-out) combinations; (c) solver-axi wall per row; (e) the start rule
// and grid sizing recomputed by this script's own closed forms and checked against the probe's
// .json and .txt outputs. Imports only the snapshot's pure grid module.
// Usage: node audit-cmp.mts   (after audit-oracle.mts)
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROBE = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe";
const grid: any = await import(pathToFileURL(`${PROBE}/src-1fa4b6b/solver-axi/src/grid.ts`).href);
const oracle = JSON.parse(readFileSync(resolve(HERE, "oracle-audit.json"), "utf8"));

const CASES = [
  { name: "case C v7", cmp: "e2-1000-4000" },
  { name: "case C v6", cmp: "p5-1000-4000" },
  { name: "case A v7", cmp: "p1-500-2000" },
  { name: "case A v6", cmp: "p2-500-2000" },
];
const HS = [0.35, 0.175, 0.0875, 0.04375];
const ARMS = ["uniform-basal", "uniform-prism"];
const FILLS = ["topup", "centre"];
const dxM = 0.35e-6;
const siteV = (Math.sqrt(3) / 2) * dxM ** 3;

const out: any = { matrix: [], missing: [], starts: [], other: [] };
const say = (s: string) => console.log(s);

for (const c of CASES) {
  const o = oracle[c.name];
  const dmM3 = o.dmUm3 * 1e-18;
  const demandM3 = (o.demandSitesLedger * siteV);
  const placedM3 = o.placedSites * siteV;
  const m1 = o.m1Sites * siteV;
  const m2 = o.m2Sites * siteV;
  const files = readdirSync(resolve(PROBE, "cmp")).filter((f) => f.startsWith(`${c.cmp}-`) && f.endsWith(".json")).sort();
  const rows: any[] = [];
  const txt: Record<string, string> = {};
  for (const f of files) {
    const j = JSON.parse(readFileSync(resolve(PROBE, "cmp", f), "utf8"));
    for (const r of j.results) rows.push({ ...r, file: `cmp/${f}`, jdmOracle: j.dmOracle, jdmDemand: j.dmDemand, jm1: j.m1 });
    txt[f] = readFileSync(resolve(PROBE, "cmp", f.replace(/\.json$/, ".txt")), "utf8");
  }
  say(`\n=== ${c.name} (${c.cmp}): files ${files.join(", ")}`);
  say(`  oracle dm ${o.dmUm3} um3, demand ${demandM3 * 1e18} um3, placed ${placedM3 * 1e18} um3, m1 ${m1 * 1e18} um3`);
  // (b) matrix.
  for (const h of HS) {
    for (const fill of FILLS) {
      for (const arm of ARMS) {
        const hits = rows.filter((r) => r.rule === "eqarea" && r.h === h && (r.fill ?? "centre") === fill && r.arm === arm);
        if (hits.length === 0) {
          out.missing.push({ case: c.name, h, fill, arm });
          say(`  h ${String(h).padEnd(7)} ${fill.padEnd(6)} ${arm.padEnd(13)} NOT RUN by the probe`);
          continue;
        }
        const r = hits[0];
        const agree = hits.every((x) => x.dmAxiM3 === r.dmAxiM3 && x.vStartM3 === r.vStartM3);
        const ratio = r.dmAxiM3 / dmM3;
        const ratioDem = r.dmAxiM3 / demandM3;
        const ratioPlaced = r.dmAxiM3 / placedM3;
        const start = r.vStartM3 / m1 - 1;
        const rec = {
          case: c.name, h, fill, arm, files: hits.map((x) => x.file), duplicatesAgree: agree,
          status: r.status, ratioJson: r.ratioDm, ratio, ratioDiff: ratio - r.ratioDm,
          ratioDemandJson: r.ratioDmDemand, ratioDemand: ratioDem, ratioPlaced,
          startError: start, topUpFraction: r.topUpFraction ?? null, dmAxiUm3: r.dmAxiM3 * 1e18, vStartUm3: r.vStartM3 * 1e18,
          solves: r.solves, events: r.events, wallS: r.wallS, maxNewton: r.maxNewton, nonPositive: r.nonPositive,
          maxOuter: r.maxOuter, maxBalance: r.maxBalance, imbalance: r.imbalance, coreHit: r.coreHit,
        };
        out.matrix.push(rec);
        say(`  h ${String(h).padEnd(7)} ${fill.padEnd(6)} ${arm.padEnd(13)} ${r.status} ratio ${ratio.toFixed(6)} (json ${r.ratioDm.toFixed(6)}, diff ${(ratio - r.ratioDm).toExponential(1)}) | over demand ${ratioDem.toFixed(6)} (json ${r.ratioDmDemand.toFixed(6)}) | over placed ${ratioPlaced.toFixed(6)} | start ${(100 * start).toFixed(4)}%${r.topUpFraction !== undefined ? ` f0 ${r.topUpFraction.toFixed(6)}` : ""} | solves ${r.solves}, wall ${r.wallS.toFixed(1)} s, maxNewton ${r.maxNewton}, nonPos ${r.nonPositive}, maxOuter ${r.maxOuter.toExponential(2)}, maxBal ${r.maxBalance.toExponential(2)}, imbalance ${r.imbalance.toExponential(1)}, coreHit ${r.coreHit} | ${hits.map((x) => x.file).join(" + ")}${agree ? "" : " DUPLICATES DISAGREE"}`);
      }
    }
  }
  // Other rows of these intervals (not in the V5 matrix), counted only.
  const otherRows = rows.filter((r) => !(r.rule === "eqarea" && HS.includes(r.h) && ARMS.includes(r.arm) && FILLS.includes(r.fill ?? "centre")));
  out.other.push({ case: c.name, count: otherRows.length, kinds: [...new Set(otherRows.map((r) => `${r.rule}/${r.fill}/${r.arm}`))] });

  // (e) start rule and grid sizing, recomputed.
  const s1 = o.shape1;
  const cOr = (s1.zLayers * dxM) / 2;
  const area = s1.nCentral * (Math.sqrt(3) / 2) * dxM * dxM;
  const rEq = Math.sqrt(area / Math.PI);
  const k = cOr / rEq;
  const R = Math.cbrt(m1 / (2 * Math.PI * k));
  const cc = k * R;
  const growth = Math.cbrt(m2 / m1);
  say(`  start: layers ${s1.zLayers}, central cells ${s1.nCentral}; c ${(cOr * 1e6).toFixed(6)} um, R_eq ${(rEq * 1e6).toFixed(6)} um, aspect k = c/R_eq ${k.toFixed(6)}; cylinder of volume m1: R ${(R * 1e6).toFixed(6)} um, half-length ${(cc * 1e6).toFixed(6)} um; (m2/m1)^(1/3) ${growth.toFixed(6)}`);
  for (const hUm of HS) {
    const h = hUm * 1e-6;
    const rCells = R / h;
    const zCells = cc / h;
    const nR = Math.floor(rCells + 1e-9);
    const nZ = Math.floor(zCells + 1e-9);
    const h3 = h * h * h;
    const coreHalf = Math.PI * h3 * nR * nR * nZ;
    const bndHalf = Math.PI * h3 * (nR * nR + (2 * nR + 1) * nZ);
    const f0 = (m1 / 2 - coreHalf) / bndHalf;
    // Centre fill: cells whose centre (i + 0.5, j + 0.5) lies inside (R/h, c/h).
    let nRc = 0;
    while (nRc + 0.5 < rCells) nRc++;
    let nZc = 0;
    while (nZc + 0.5 < zCells) nZc++;
    const vCentre = 2 * Math.PI * h3 * nRc * nRc * nZc;
    const endR = R * growth * 1.3;
    const endC = cc * growth * 1.3;
    const margin = Math.max(4, Math.ceil(Math.max(endR, endC) / (2 * h)));
    const coreR = Math.ceil(endR / h) + margin;
    const coreZ = Math.ceil(endC / h) + margin;
    const extent = 200 * Math.max(endR / 1.3, endC / 1.3);
    const g = grid.makeAxiGrid({ cellSizeM: h, coreCellsR: coreR, coreCellsZ: coreZ, extentRM: extent, extentZM: extent });
    // The probe's printed line for this h (if any file printed one).
    let printed = "";
    for (const [f, t] of Object.entries(txt)) {
      const m = new RegExp(`rule eqarea, h ${hUm} um: .*?top-up start: floor (\\d+) x (\\d+) cells.*?grid (\\d+) x (\\d+), core (\\d+) x (\\d+), extent ([\\d.]+) um`).exec(t);
      const mc = new RegExp(`rule eqarea, h ${hUm} um: .*?centre fill (\\d+) x (\\d+) cells.*?start volume ([\\d.]+) um3 \\(([-\\d.]+)% vs oracle m1\\)`).exec(t);
      if (m && mc) {
        const same = Number(m[1]) === nR && Number(m[2]) === nZ && Number(m[3]) === g.nr && Number(m[4]) === g.nz && Number(m[5]) === coreR && Number(m[6]) === coreZ && Math.abs(Number(m[7]) - extent * 1e6) < 0.06 && Number(mc[1]) === nRc && Number(mc[2]) === nZc;
        printed = `probe printed (${f.replace(/\.json$/, ".txt")}): floor ${m[1]} x ${m[2]}, centre ${mc[1]} x ${mc[2]} (${mc[4]}%), grid ${m[3]} x ${m[4]}, core ${m[5]} x ${m[6]}, extent ${m[7]} um -> ${same ? "SAME" : "DIFFERENT"}`;
        break;
      }
    }
    // Probe's topUpFraction for this h (any topup row).
    const tr = rows.find((r) => r.rule === "eqarea" && r.h === hUm && r.fill === "topup");
    const cr = rows.find((r) => r.rule === "eqarea" && r.h === hUm && (r.fill ?? "centre") === "centre");
    const rec = {
      case: c.name, h: hUm, rCells, zCells, floorR: nR, floorZ: nZ, f0, f0Probe: tr?.topUpFraction ?? null, f0Diff: tr ? f0 - tr.topUpFraction : null,
      topupStartRel: (2 * (coreHalf + f0 * bndHalf)) / m1 - 1,
      centreR: nRc, centreZ: nZc, centreStartError: vCentre / m1 - 1, centreStartProbe: cr ? cr.vStartM3 / m1 - 1 : null,
      endR, endC, margin, coreCellsR: coreR, coreCellsZ: coreZ, extentUm: extent * 1e6, nr: g.nr, nz: g.nz, unknowns: g.nr * g.nz,
      ratioR: g.ratioR, ratioZ: g.ratioZ, stretchedR: g.stretchedCellsR, stretchedZ: g.stretchedCellsZ, printed,
    };
    out.starts.push(rec);
    say(`  h ${String(hUm).padEnd(7)} R/h ${rCells.toFixed(4)}, c/h ${zCells.toFixed(4)}; topup floor ${nR} x ${nZ}, f0 ${f0.toFixed(9)}${tr ? ` (probe ${tr.topUpFraction.toFixed(9)}, diff ${(f0 - tr.topUpFraction).toExponential(2)})` : " (no probe topup row)"}, start rel ${rec.topupStartRel.toExponential(2)}; centre ${nRc} x ${nZc} start ${(100 * rec.centreStartError).toFixed(4)}%${cr ? ` (probe ${(100 * (cr.vStartM3 / m1 - 1)).toFixed(4)}%)` : ""}; core ${coreR} x ${coreZ} (margin ${margin}), extent ${(extent * 1e6).toFixed(3)} um, grid ${g.nr} x ${g.nz} = ${g.nr * g.nz} cells, ratio r ${g.ratioR?.toFixed(6)} z ${g.ratioZ?.toFixed(6)}; ${printed || "no probe line"}`);
  }
}
say(`\nMissing (never run by the probe) among eqarea x {0.35,0.175,0.0875,0.04375} x {uniform-basal,uniform-prism} x {topup,centre}: ${out.missing.length}`);
for (const m of out.missing) say(`  ${m.case} h ${m.h} ${m.fill} ${m.arm}`);
for (const x of out.other) say(`  other rows of ${x.case}: ${x.count} (${x.kinds.join(", ")})`);
writeFileSync(resolve(HERE, "cmp-audit.json"), JSON.stringify(out, null, 2));
console.log(`node ${process.version}`);

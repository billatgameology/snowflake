// SCRATCH: markdown tables for map-probe.md from oracle-audit.json and cmp-audit.json (not evidence).
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const o = JSON.parse(readFileSync(resolve(HERE, "oracle-audit.json"), "utf8"));
const c = JSON.parse(readFileSync(resolve(HERE, "cmp-audit.json"), "utf8"));
const L: string[] = [];
const runs: Record<string, string> = { "case C v7": "e2-1000-4000", "case C v6": "p5-1000-4000", "case A v7": "p1-500-2000", "case A v6": "p2-500-2000" };

L.push("TABLE A1");
L.push("| Row | Run | tick1 / tick2 | t1 (s) | t2 (s) | t2 - t1 (s) | mass at t1 (sites) | mass at t2 (sites) | geometric growth (sites) | geometric growth (um3) |");
L.push("|---|---|---|---|---|---|---|---|---|---|");
for (const [k, r] of Object.entries<any>(o)) {
  L.push(`| ${k} | \`${r.run}/events.jsonl\` | ${r.tick1} / ${r.tick2} | ${r.t1} | ${r.t2} | ${r.dt} | ${r.m1Sites} | ${r.m2Sites} | ${r.dmSites} | ${r.dmUm3} |`);
}
L.push("");
L.push("TABLE A2");
L.push("| Row | demand integral (sites) | demand (um3) | placed fill (sites) | placed (um3) | clipped excess (sites) | hole-fill deficit (sites) / hole fills | geometric / demand | geometric / placed | updates (with attachment) | sweeps; relaxation s |");
L.push("|---|---|---|---|---|---|---|---|---|---|---|");
for (const [k, r] of Object.entries<any>(o)) {
  L.push(`| ${k} | ${r.demandSitesLedger} | ${r.demandUm3} | ${r.placedSites} | ${r.placedUm3} | ${r.clippedSites} | ${r.holeDeficitSites} / ${r.holeFillCount} | ${r.geomOverDemand.toFixed(6)} | ${r.geomOverPlaced.toFixed(6)} | ${r.updates} (${r.updatesWithAttachment}) | ${r.sweepsInInterval}; ${r.relaxSecondsInInterval.toFixed(1)} |`);
}
L.push("");
L.push("TABLE A3");
L.push("| Row | t1: layers, r, central cells, attached + partial | t2: layers, r, central cells, attached + partial | c/a_c at t1; at t2 | c/a_c min (tick); max (tick), ticks t1..t2 | c/a_p min; max |");
L.push("|---|---|---|---|---|---|");
for (const [k, r] of Object.entries<any>(o)) {
  const s1 = r.shape1, s2 = r.shape2;
  L.push(`| ${k} | ${s1.zLayers}, ${s1.rCentral}, ${s1.nCentral} of ${s1.fullHex}, ${s1.attachedBefore} + ${s1.partialBefore.toFixed(4)} | ${s2.zLayers}, ${s2.rCentral}, ${s2.nCentral} of ${s2.fullHex}, ${s2.attachedBefore} + ${s2.partialBefore.toFixed(4)} | ${s1.cOverCirc.toFixed(6)}; ${s2.cOverCirc.toFixed(6)} | ${r.cOverCirc.min.toFixed(6)} (${r.cOverCirc.minTick}); ${r.cOverCirc.max.toFixed(6)} (${r.cOverCirc.maxTick}) | ${r.cOverApothem.min.toFixed(4)}; ${r.cOverApothem.max.toFixed(4)} |`);
}
L.push("");
for (const name of Object.keys(runs)) {
  L.push(`TABLE B ${name}`);
  L.push("| h (um) | fill | start error | basal / prism over geometric | basal / prism over demand | basal / prism over placed | probe file |");
  L.push("|---|---|---|---|---|---|---|");
  for (const h of [0.35, 0.175, 0.0875, 0.04375]) {
    for (const fill of ["topup", "centre"]) {
      const b = c.matrix.find((x: any) => x.case === name && x.h === h && x.fill === fill && x.arm === "uniform-basal");
      const p = c.matrix.find((x: any) => x.case === name && x.h === h && x.fill === fill && x.arm === "uniform-prism");
      if (!b && !p) {
        L.push(`| ${h} | ${fill} | not run | not run | not run | not run | none (held out) |`);
        continue;
      }
      const start = b.startError === 0 ? "0 (exact)" : `${(100 * b.startError).toFixed(4)}%`;
      L.push(`| ${h} | ${fill} | ${start} | ${b.ratio.toFixed(6)} / ${p.ratio.toFixed(6)} | ${b.ratioDemand.toFixed(6)} / ${p.ratioDemand.toFixed(6)} | ${b.ratioPlaced.toFixed(6)} / ${p.ratioPlaced.toFixed(6)} | \`${[...new Set([...b.files, ...p.files])].join("`, `")}\` |`);
    }
  }
  L.push("");
}
L.push("TABLE C2 (solver-axi wall per row, s: basal / prism; uniform arms)");
L.push("| Row | 0.35 topup | 0.35 centre | 0.175 topup | 0.175 centre | 0.0875 topup | 0.0875 centre | 0.04375 topup | 0.04375 centre |");
L.push("|---|---|---|---|---|---|---|---|---|");
for (const name of Object.keys(runs)) {
  const cells: string[] = [];
  for (const h of [0.35, 0.175, 0.0875, 0.04375]) for (const fill of ["topup", "centre"]) {
    const b = c.matrix.find((x: any) => x.case === name && x.h === h && x.fill === fill && x.arm === "uniform-basal");
    const p = c.matrix.find((x: any) => x.case === name && x.h === h && x.fill === fill && x.arm === "uniform-prism");
    cells.push(b ? `${b.wallS.toFixed(1)} / ${p.wallS.toFixed(1)}` : "not run");
  }
  L.push(`| ${name} | ${cells.join(" | ")} |`);
}
L.push("");
L.push("TABLE E (start and grid by h)");
L.push("| Row | h (um) | R/h; c/h | topup floor cylinder | f0 (closed form) | f0 (probe) | centre cells; start error | core (margin) | grid nr x nz | lowered ratio r; z | R_out = Z_out (um) |");
L.push("|---|---|---|---|---|---|---|---|---|---|---|");
for (const s of c.starts) {
  L.push(`| ${s.case} | ${s.h} | ${s.rCells.toFixed(4)}; ${s.zCells.toFixed(4)} | ${s.floorR} x ${s.floorZ} | ${s.f0.toFixed(9)} | ${s.f0Probe === null ? "not run" : s.f0Probe.toFixed(9)} | ${s.centreR} x ${s.centreZ}; ${(100 * s.centreStartError).toFixed(4)}% | ${s.coreCellsR} x ${s.coreCellsZ} (${s.margin}) | ${s.nr} x ${s.nz} | ${s.ratioR.toFixed(6)}; ${s.ratioZ.toFixed(6)} | ${s.extentUm.toFixed(3)} |`);
}
writeFileSync(resolve(HERE, "tables.md"), `${L.join("\n")}\n`);
console.log(L.join("\n"));

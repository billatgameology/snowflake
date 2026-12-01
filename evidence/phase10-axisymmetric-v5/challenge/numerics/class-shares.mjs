// Challenge (numerics), scratch: share of the oracle's kinetic demand by v7 class over each V5
// interval, from the probe's per-update records (read only). Classes as the probe records them:
// [basal, prism, inhibited, rough]; rough cells take alphaHK 1 and inhibited cells 0 under the
// v6/v7 classification (core/src/libbrecht.ts classifyFacet / alphaHKFromPrepared at HEAD).
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const P = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe/runs";
const rows = [
  ["case C v7", "e2-v7-m8-s10-n48", 1000, 4000],
  ["case C v6", "p5-v6-m8-s10-n48", 1000, 4000],
  ["case A v7", "p1-v7-m6-s906-n48", 500, 2000],
  ["case A v6", "p2-v6-m6-s906-n48", 500, 2000],
  ["case C v7 [500,2000]", "e2-v7-m8-s10-n48", 500, 2000],
];
for (const [name, dir, m1, m2] of rows) {
  const ev = readFileSync(resolve(P, dir, "events.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((e) => e.shapeBefore !== undefined);
  const i1 = ev.findIndex((e) => e.massBeforeSites >= m1);
  const i2 = ev.findIndex((e) => e.massBeforeSites >= m2);
  let total = 0;
  const byClass = [0, 0, 0, 0];
  const cnt = [0, 0, 0, 0];
  let tw = 0;
  let maxRoughShare = 0;
  let minRoughShare = Infinity;
  for (let k = i1; k < i2; k++) {
    const e = ev[k];
    const dt = e.dt;
    total += e.demandRateSitesPerS * dt;
    for (let c = 0; c < 4; c++) {
      byClass[c] += e.rateByClass[c] * dt;
      cnt[c] += e.boundaryByClass[c] * dt;
    }
    tw += dt;
    const rs = e.rateByClass[3] / e.demandRateSitesPerS;
    if (rs > maxRoughShare) maxRoughShare = rs;
    if (rs < minRoughShare) minRoughShare = rs;
  }
  const share = byClass.map((x) => x / total);
  const meanCount = cnt.map((x) => x / tw);
  console.log(`${name} (${dir}, ticks ${ev[i1].tick}..${ev[i2].tick}): demand by class basal ${(share[0] * 100).toFixed(2)}%, prism ${(share[1] * 100).toFixed(2)}%, inhibited ${(share[2] * 100).toFixed(2)}%, rough ${(share[3] * 100).toFixed(2)}%; ` +
    `time-mean boundary cells basal ${meanCount[0].toFixed(1)}, prism ${meanCount[1].toFixed(1)}, inhibited ${meanCount[2].toFixed(1)}, rough ${meanCount[3].toFixed(1)}; per-update rough share ${(minRoughShare * 100).toFixed(2)}% to ${(maxRoughShare * 100).toFixed(2)}%`);
}
console.log(`node ${process.version}`);

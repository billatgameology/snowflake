// SCRATCH (numerics challenge): from challenge runs with --rim, the rim top (basal-up top-terrace run
// in the highest row, ties to the larger r) per solve: its width in cells and its outer cell's surface
// value s, time-weighted over 4 to 8 s (each solve counts until the next, the last until 8 s), with
// the min and max over that window and the snapshots in force at 4 s and 8 s.
// Usage: node rim-analysis.mts runs/tt-0p4-j0.json ...
import { readFileSync } from "node:fs";

for (const path of process.argv.slice(2)) {
  const r = JSON.parse(readFileSync(path, "utf8"));
  const hist = r.rimHistory as Array<{ t: number; row: number; a: number; b: number; sOuter: number }>;
  const tEnd = r.time as number;
  let wW = 0;
  let wS = 0;
  let tot = 0;
  let sMin = Infinity;
  let sMax = -Infinity;
  let at4: any = null;
  let at8: any = null;
  for (let k = 0; k < hist.length; k++) {
    const e = hist[k]!;
    const t1 = k + 1 < hist.length ? hist[k + 1]!.t : tEnd;
    if (e.t <= 4 && t1 > 4) at4 = e;
    if (k === hist.length - 1) at8 = e;
    const lo = Math.max(e.t, 4);
    const hi = Math.min(t1, 8);
    if (hi <= lo || e.row < 0) continue;
    const dt = hi - lo;
    const width = e.b - e.a + 1;
    wW += width * dt;
    wS += e.sOuter * dt;
    tot += dt;
    sMin = Math.min(sMin, e.sOuter);
    sMax = Math.max(sMax, e.sOuter);
  }
  const pct = (x: number) => (100 * x).toFixed(4) + "%";
  console.log(
    `${path.split(/[\\/]/).pop()}: h ${r.h} um; 4-8 s covered ${tot.toFixed(3)} s; rim-top width time-weighted ${(wW / tot).toFixed(2)} cells; ` +
      `outer-cell s time-weighted ${pct(wS / tot)}, min ${pct(sMin)}, max ${pct(sMax)}; ` +
      `in force at 4 s: width ${at4.b - at4.a + 1}, s ${pct(at4.sOuter)}; at 8 s: width ${at8.b - at8.a + 1}, s ${pct(at8.sOuter)}`,
  );
}

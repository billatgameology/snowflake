// SCRATCH: rim-top terrace width and shape history of V4 probe runs (not evidence).
// Usage: node terraces.mts <run.json> ...
// For each solve, the highest basal-up top terrace (the rim top, or the whole end face before any
// layer nucleates) and the outer prism top terrace; widths are time-weighted over the run.
import { readFileSync } from "node:fs";

const um = 1e-6;
for (const path of process.argv.slice(2)) {
  const r = JSON.parse(readFileSync(path, "utf8"));
  const h = r.grid.h;
  const hist = r.terraceHistory as Array<{ t: number; top: Array<[number, number, number, number]> }>;
  const tEnd = r.time;
  const widthsB: Array<[number, number]> = []; // [width um, dt]
  const widthsP: Array<[number, number]> = [];
  let topBasalCount = 0;
  for (let k = 0; k < hist.length; k++) {
    const e = hist[k]!;
    const dt = (k + 1 < hist.length ? hist[k + 1]!.t : tEnd) - e.t;
    let best: [number, number, number, number] | null = null;
    let prismTall: [number, number, number, number] | null = null;
    let nb = 0;
    for (const run of e.top) {
      if (run[0] === 1) {
        nb++;
        if (best === null || run[1] > best[1]) best = run;
      }
      if (run[0] === 3) {
        if (prismTall === null || run[3] - run[2] > prismTall[3] - prismTall[2]) prismTall = run;
      }
    }
    topBasalCount = Math.max(topBasalCount, nb);
    if (best !== null) widthsB.push([(best[3] - best[2] + 1) * h, dt]);
    if (prismTall !== null) widthsP.push([(prismTall[3] - prismTall[2] + 1) * h, dt]);
  }
  const stats = (w: Array<[number, number]>, t0: number) => {
    // time-weighted mean and min/max over solves after time fraction t0 of the run (by index)
    const start = Math.floor(w.length * t0);
    let sw = 0;
    let st = 0;
    let mn = Infinity;
    let mx = -Infinity;
    const counts: Record<string, number> = {};
    for (let k = start; k < w.length; k++) {
      const [x, dt] = w[k]!;
      sw += x * dt;
      st += dt;
      mn = Math.min(mn, x);
      mx = Math.max(mx, x);
      const key = String(Math.round(x / h));
      counts[key] = (counts[key] ?? 0) + dt;
    }
    return { mean: sw / st, min: mn, max: mx, counts };
  };
  const b = stats(widthsB, 0.5);
  const fmtCounts = (c: Record<string, number>) =>
    Object.entries(c)
      .sort((x, y) => Number(x[0]) - Number(y[0]))
      .map(([k, v]) => `${k}:${v.toFixed(2)}s`)
      .join(" ");
  console.log(`${path}`);
  console.log(
    `  h ${h / um} um; rim-top basal terrace over the second half of the solves: time-weighted width ${(b.mean / um).toFixed(3)} um (${(b.mean / h).toFixed(2)} cells), min ${(b.min / um).toFixed(2)}, max ${(b.max / um).toFixed(2)} um; ` +
      `seconds at each width in cells: ${fmtCounts(b.counts)}; most basal top terraces at once ${topBasalCount}`,
  );
  // L(t) and D(t) samples at a few times, linearly interpolated between samples.
  const samples = r.samples as Array<{ t: number; L: number; R: number; D: number; V: number }>;
  const at = (t: number, key: "L" | "R" | "D" | "V") => {
    let k = 0;
    while (k + 1 < samples.length && samples[k + 1]!.t <= t) k++;
    return samples[k]![key];
  };
  const line: string[] = [];
  for (const t of [1, 2, 3, 4, 5, 6, 7, 7.9]) {
    line.push(`t${t}: L ${(at(t, "L") / um).toFixed(3)} D ${(at(t, "D") / um).toFixed(3)} R ${(at(t, "R") / um).toFixed(3)}`);
  }
  console.log(`  samples (last sample at or before t): ${line.join("; ")}`);
}

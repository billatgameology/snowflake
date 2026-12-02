// Challenge (numerics), scratch. From the probe's per-solve records (runs/<id>.json, columns
// t, boundary, facing, facetLawCells, ...): how often the draft's `slope` precondition clause ("some
// facing cell has g < 0.1 at some solve from 4 to 8 s") is met, and F55's share computed two ways.
// Also all-top's stepped cells per solve (the cells where all-top differs from top-terrace).
// Usage: node precondition.mjs <probeRunsDir>
import { readFileSync } from "node:fs";

const dir = process.argv[2];
function windowed(rec, from, to, fn) {
  // Each solve's record counts from its time until the next solve (the last until 8 s).
  const cols = rec.perSolveColumns;
  const T = cols.indexOf("t");
  let covered = 0;
  let acc = 0;
  for (let k = 0; k < rec.perSolve.length; k++) {
    const row = rec.perSolve[k];
    const next = k + 1 < rec.perSolve.length ? rec.perSolve[k + 1][T] : 8;
    const lo = Math.max(row[T], from);
    const hi = Math.min(next, to);
    if (!(hi > lo)) continue;
    covered += hi - lo;
    acc += fn(row, cols) * (hi - lo);
  }
  return acc / covered;
}
for (const id of ["sl-0p4", "sl-0p2", "sl-0p1", "sl-rw0p2-0p1", "sl-rw0p8-0p1"]) {
  const rec = JSON.parse(readFileSync(`${dir}/${id}.json`, "utf8"));
  const cols = rec.perSolveColumns;
  const T = cols.indexOf("t");
  const FL = cols.indexOf("facetLawCells");
  const FA = cols.indexOf("facing");
  let solves = 0;
  let withFacet = 0;
  let maxFacet = 0;
  for (const row of rec.perSolve) {
    if (row[T] < 4 || row[T] >= 8) continue;
    solves++;
    if (row[FL] > 0) withFacet++;
    maxFacet = Math.max(maxFacet, row[FL]);
  }
  const meanFacet = windowed(rec, 4, 8, (r) => r[FL]);
  const meanFacing = windowed(rec, 4, 8, (r) => r[FA]);
  const meanRatio = windowed(rec, 4, 8, (r) => r[FL] / r[FA]);
  const timeWithNone = windowed(rec, 4, 8, (r) => (r[FL] === 0 ? 1 : 0));
  console.log(
    `${id}: solves starting in [4, 8) s ${solves}, with at least one facet-law cell ${withFacet} (max ${maxFacet}); time with none ${(100 * timeWithNone).toFixed(1)}%; ` +
      `F55 share as ratio of time-weighted means ${(100 * meanFacet / meanFacing).toFixed(2)}% (${meanFacet.toFixed(3)} / ${meanFacing.toFixed(2)}), as time-weighted mean of per-solve ratios ${(100 * meanRatio).toFixed(2)}%`,
  );
}
for (const id of ["at-0p4", "at-0p2", "at-0p1", "tt-0p4", "tt-0p2", "tt-0p1"]) {
  const rec = JSON.parse(readFileSync(`${dir}/${id}.json`, "utf8"));
  const cols = rec.perSolveColumns;
  const T = cols.indexOf("t");
  const ST = cols.indexOf("steppedCells");
  let solves = 0;
  let zero = 0;
  for (const row of rec.perSolve) {
    if (row[T] < 4 || row[T] >= 8) continue;
    solves++;
    if (row[ST] === 0) zero++;
  }
  const mean = windowed(rec, 4, 8, (r) => r[ST]);
  const none = windowed(rec, 4, 8, (r) => (r[ST] === 0 ? 1 : 0));
  console.log(`${id}: stepped cells (V4's registered classifier) time-weighted 4-8 s ${mean.toFixed(2)}; solves in [4, 8) with none ${zero} of ${solves}; time with none ${(100 * none).toFixed(1)}%`);
}

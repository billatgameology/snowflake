// SCRATCH comparison of V4 probe runs (not evidence). Usage: node compare.mts <run.json> <run.json> ...
// Prints one row per run and the relative differences between consecutive runs in the given order.
import { readFileSync } from "node:fs";

const um = 1e-6;
const rows = process.argv.slice(2).map((path) => {
  const r = JSON.parse(readFileSync(path, "utf8"));
  return { path, r };
});
console.log(
  "h(um)  K  status   solves cells  Newton  PCG-it   wall(s)  mean-solve(ms)  n       L(um)    R0(um)   Rmax(um) D(um)    V(um3)    rimCol 1cellRim plate flips maxFlip",
);
for (const { r } of rows) {
  const s = r.shape;
  console.log(
    `${(r.grid.h / um).toFixed(3).padStart(5)} ${String(r.options.completionsPerSolve).padStart(2)}  ${r.status.padEnd(8)} ${String(r.solves).padStart(5)} ${String(r.events).padStart(5)} ${String(r.newtonSteps).padStart(6)} ${String(r.iterations).padStart(8)} ${r.wallS.toFixed(1).padStart(8)} ${r.meanSolveMs.toFixed(1).padStart(10)} ${String(r.grid.n).padStart(8)}  ` +
      `${(s.halfLengthM / um).toFixed(4)}  ${(s.equatorRadiusM / um).toFixed(4)}  ${(s.maxRadiusM / um).toFixed(4)}  ${(s.hollowDepthM / um).toFixed(4)}  ${(s.volumeM3 / um ** 3).toFixed(3).padStart(8)}  ${String(s.rimColumn).padStart(4)}  ${String(s.oneCellRimCells).padStart(5)} ${String(s.oneCellPlateCells).padStart(5)} ${String(r.flipEvents).padStart(5)} ${String(r.maxFlip).padStart(5)}`,
  );
}
console.log("relative differences, each run against the previous one: (this - previous) / this");
for (let k = 1; k < rows.length; k++) {
  const a = (rows[k - 1] as { r: any }).r.shape;
  const b = (rows[k] as { r: any }).r.shape;
  const d = (x: number, y: number) => `${(((y - x) / y) * 100).toFixed(2)}%`;
  console.log(
    `  ${(rows[k - 1] as { r: any }).r.grid.h / um} -> ${(rows[k] as { r: any }).r.grid.h / um} um (K ${(rows[k - 1] as { r: any }).r.options.completionsPerSolve} -> ${(rows[k] as { r: any }).r.options.completionsPerSolve}): ` +
      `L ${d(a.halfLengthM, b.halfLengthM)}, R0 ${d(a.equatorRadiusM, b.equatorRadiusM)}, Rmax ${d(a.maxRadiusM, b.maxRadiusM)}, D ${d(a.hollowDepthM, b.hollowDepthM)}, V ${d(a.volumeM3, b.volumeM3)}`,
  );
}

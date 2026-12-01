// Rebuild each rule row's occupancy at every solve (start body plus the completions recorded before
// it) and count basal-down cells (an empty cell whose only filled face neighbour is the cell above;
// the axis and the mirror plane are not faces). Read-only on the detached worktree's out/.
//   node basal-down-trajectory.mjs <evidence rows dir> <out rows dir>
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const [rowsDir, outRows] = process.argv.slice(2);
let grand = 0;
for (const f of readdirSync(rowsDir).filter((n) => /^(v4t|v4d)-.*\.row\.json$/.test(n)).sort()) {
  const row = JSON.parse(readFileSync(join(rowsDir, f), "utf8"));
  const id = f.replace(".row.json", "");
  const { nr, nz } = row.grid;
  const body = row.case.body;
  const sub = readdirSync(outRows).find((d) => { try { return readdirSync(join(outRows, d)).includes(`${id}.events.json`); } catch { return false; } });
  const ev = JSON.parse(readFileSync(join(outRows, sub, `${id}.events.json`), "utf8")).events;
  const occ = new Uint8Array(nr * nz);
  for (let j = 0; j < body.halfThicknessCells; j++) for (let i = 0; i < body.radiusCells; i++) occ[i + nr * j] = 1;
  const filled = (i, j) => i >= 0 && j >= 0 && i < nr && j < nz && occ[i + nr * j] === 1;
  let solvesWith = 0, maxCells = 0, total = 0;
  for (const e of ev) {
    let count = 0;
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nr; i++) {
      if (occ[i + nr * j] === 1 || !filled(i, j + 1)) continue;
      const left = i > 0 && filled(i - 1, j), right = filled(i + 1, j), below = j > 0 && filled(i, j - 1);
      if (!left && !right && !below) count++;
    }
    if (count > 0) solvesWith++;
    maxCells = Math.max(maxCells, count);
    total += count;
    for (const c of e.completed ?? []) {
      const [i, j] = c;
      if (occ[i + nr * j] === 1) throw new Error(`${id}: completion (${i}, ${j}) already filled at event ${e.index}`);
      occ[i + nr * j] = 1;
    }
  }
  grand += total;
  console.log(`${id}: ${ev.length} solves; solves with a basal-down cell ${solvesWith}; most in one solve ${maxCells}`);
}
console.log(`basal-down cells summed over every solve of the rule rows: ${grand}`);

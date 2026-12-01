// SCRATCH: the brief's check-13 quantity on the probe's own top-terrace rows (not evidence): core edge
// minus the outer edge of the farthest filled or partly filled cell, from each run's final crystal.
// Usage: node margins-tt.mts
import { readFileSync } from "node:fs";
import { makeCase, coreMargin } from "./v4lib.mts";

const um = 1e-6;
const runs = "C:\\Users\\biao3\\AppData\\Local\\Temp\\claude\\b9bb4fea776bc6e1\\ec92fa2b-049f-4a62-925c-c3d0369768ff\\scratchpad\\v4-probe\\runs";
for (const name of ["h0.4-s1-t8-K1", "h0.2-s1-t8-K1", "h0.1-s1-t8-K1", "h0.05-s1-t8-K4-ff", "h0.4-s1-t4-K1", "h0.2-s1-t4-K1", "h0.1-s1-t4-K1", "h0.05-s1-t4-K1"]) {
  const r = JSON.parse(readFileSync(`${runs}\\${name}.json`, "utf8"));
  const { grid } = makeCase(r.options);
  const n = grid.nr * grid.nz;
  const filled = new Uint8Array(n);
  const fill = new Float64Array(n);
  for (const [i, j] of r.finalCrystal.filledCells as Array<[number, number]>) filled[i + grid.nr * j] = 1;
  for (const [i, j, f] of r.finalCrystal.partial as Array<[number, number, number]>) fill[i + grid.nr * j] = f;
  const m = coreMargin(grid, filled, fill);
  console.log(
    `${name}: outer edges r ${(m.outerEdgeRM / um).toFixed(3)} um, z ${(m.outerEdgeZM / um).toFixed(3)} um; core margin r ${(m.marginRM / um).toFixed(3)} um, z ${(m.marginZM / um).toFixed(3)} um` +
      `${m.marginRM < 3 * um - 1e-12 || m.marginZM < 3 * um - 1e-12 ? " (UNDER 3 um)" : ""}`,
  );
}

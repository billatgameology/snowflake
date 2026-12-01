// Revision check for finding R6 (read-only for the repository): on the probe's published v4t
// states, count the top-terrace cells whose window area factor differs from one, so that the
// area-factor control (F not reset to one on top terraces) is known to act on the state it uses.
// Also counts down-step run ends on those states (finding R5: the down-step control must act).
import { readFileSync } from "node:fs";

const PROBE = "file:///C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v4-probe/";
const lib: any = await import(`${PROBE}v4lib.mts`);
const axi = lib.axi;
const runsDir = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v4-probe/runs/";

for (const name of ["h0.4-s1-t4-K1.json", "h0.4-s1-t8-K1.json", "h0.2-s1-t8-K1.json"]) {
  const rec = JSON.parse(readFileSync(runsDir + name, "utf8"));
  const o = rec.options;
  const { grid } = lib.makeCase(o);
  const n = grid.nr * grid.nz;
  const filled = new Uint8Array(n);
  for (const [i, j] of rec.finalCrystal.filledCells as [number, number][]) filled[i + grid.nr * j] = 1;
  const physics = axi.axiPhysics({ tempC: o.tempC, pressurePa: o.pressurePa, sigmaInfinity: o.sigmaInf });
  const geometry = axi.assembleCrystalGeometry(grid, filled, physics, { side: "monopole", top: "monopole" }, o.sigmaInf);
  const cl = lib.classify(grid.nr, grid.nz, filled);
  let top = 0;
  let topNotOne = 0;
  let topNotOneBasal = 0;
  let topNotOnePrism = 0;
  let maxF = 1;
  for (const p of geometry.boundaryCells as Int32Array) {
    if (cl.terrace[p] !== 1) continue;
    top++;
    const f = geometry.base.areaFactor[p] as number;
    if (f !== 1) {
      topNotOne++;
      if (cl.law[p] === lib.LAW_BASAL) topNotOneBasal++;
      else topNotOnePrism++;
      maxF = Math.max(maxF, f);
    }
  }
  // Down-step ends: a basal-up run end classed "edge" (not axis) where ice sits one cell lower,
  // i.e. the cell diagonally beyond the end, one further row down, is filled.
  let downSteps = 0;
  const examples: string[] = [];
  for (const r of cl.runs as any[]) {
    if (r.kind !== lib.BASAL_UP) continue;
    const j = r.line;
    for (const [end, i, di] of [["A", r.a, -1], ["B", r.b, 1]] as [string, number, number][]) {
      const kind = end === "A" ? r.endA : r.endB;
      if (kind !== "edge") continue;
      const ii = i + di;
      if (ii < 0 || ii >= grid.nr || j - 2 < 0) continue;
      if (filled[ii + grid.nr * (j - 2)] === 1) {
        downSteps++;
        if (examples.length < 4) examples.push(`row ${j} cells ${r.a}..${r.b} end ${end} (top ${String(r.top)})`);
      }
    }
  }
  console.log(
    `${name}: boundary ${(geometry.boundaryCells as Int32Array).length}, top-terrace cells ${top}, with window F != 1: ${topNotOne} ` +
      `(basal ${topNotOneBasal}, prism ${topNotOnePrism}; largest F ${maxF.toFixed(4)}); basal-up down-step ends ${downSteps}: ${examples.join("; ")}`,
  );
}

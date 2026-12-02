import { readFileSync } from "node:fs";
import { slopeWindow, slopeTilt, slopeG, slopeStepHeightM } from "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/solver-axi/src/stepped.ts";
import { classifyTerraces, TERRACE_BASAL_UP } from "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/solver-axi/src/terrace.ts";

const shapes = JSON.parse(readFileSync("C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/jan-review/blind/shapes.json", "utf8"));
for (const s of shapes) {
  const { nr, nz } = s;
  const h = 1;
  const re = Array.from({ length: nr + 1 }, (_, i) => i * h);
  const ze = Array.from({ length: nz + 1 }, (_, j) => j * h);
  const grid = { nr, nz, re, ze, cellSizeM: h };
  const filled = new Uint8Array(nr * nz);
  for (const [i, j] of s.filled) filled[i + nr * j] = 1;
  const fill = new Float64Array(nr * nz);
  for (const [k, v] of Object.entries(s.fills)) {
    const [i, j] = (k as string).split(",").map(Number);
    fill[(i as number) + nr * (j as number)] = v as number;
  }
  const [ti, tj] = s.test;
  const p = ti + nr * tj;
  let cls = "n/a";
  try {
    const c = classifyTerraces({ nr, nz }, filled);
    cls = String((c as any).cellClass[p]) + (c.cellClass[p] === TERRACE_BASAL_UP ? " (basal-up)" : " (NOT basal-up)");
  } catch (e) { cls = "classify error " + (e as Error).message; }
  const w = slopeWindow(grid as any, filled, fill, p, TERRACE_BASAL_UP, s.K);
  const t = slopeTilt(w);
  const g = slopeG(t, 3.7e-10 / 3.7e-10 * 3.7e-10 /* a */) ; // placeholder replaced below
  const u = (1e-8 * t) / 3.7e-10;
  const gg = t > 0 ? u * Math.tanh(1 / u) : 0;
  const pts = w.x.map((x, k) => [x, w.y[k]]);
  const exp = s.window_surface_points_h;
  const same = pts.length === exp.length && pts.every((q, k) => q[0] === exp[k][0] && q[1] === exp[k][1]);
  console.log(JSON.stringify({ name: s.name, class: cls, pts, blindPts: exp, ptsEqual: same, t, blindT: s.expected_t, dT: t - s.expected_t, g: gg, blindG: s.expected_g, dG: gg - s.expected_g, gViaExport: slopeG(t, 3.7e-10) }));
}

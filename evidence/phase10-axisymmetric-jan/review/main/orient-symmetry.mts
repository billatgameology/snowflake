// Extra (beyond the blind step): the blind shapes are basal-up only. Map each shape by index reflection and
// transposition to basal-down, prism-out and prism-in, and require the same window points and t.
import { readFileSync } from "node:fs";
import { slopeWindow, slopeTilt } from "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/solver-axi/src/stepped.ts";
import { TERRACE_BASAL_UP, TERRACE_BASAL_DOWN, TERRACE_PRISM_OUT, TERRACE_PRISM_IN } from "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/solver-axi/src/terrace.ts";

const shapes = JSON.parse(readFileSync("C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/jan-review/blind/shapes.json", "utf8"));
// orientation: map (i,j) in basal-up frame to (I,J) in the target frame; fill value is kept (distance from the face).
const maps: Record<string, { cls: number; f: (i: number, j: number, nr: number, nz: number) => [number, number]; nrF: (nr: number, nz: number) => [number, number] }> = {
  "basal-up": { cls: TERRACE_BASAL_UP, f: (i, j) => [i, j], nrF: (a, b) => [a, b] },
  "basal-down": { cls: TERRACE_BASAL_DOWN, f: (i, j, nr, nz) => [i, nz - 1 - j], nrF: (a, b) => [a, b] },
  "prism-out": { cls: TERRACE_PRISM_OUT, f: (i, j) => [j, i], nrF: (a, b) => [b, a] },
  "prism-in": { cls: TERRACE_PRISM_IN, f: (i, j, nr, nz) => [nz - 1 - j, i], nrF: (a, b) => [b, a] },
};
let bad = 0;
for (const s of shapes) {
  const ref = (() => {
    const { nr, nz } = s; const h = 1;
    const re = Array.from({ length: nr + 1 }, (_, i) => i), ze = Array.from({ length: nz + 1 }, (_, j) => j);
    const filled = new Uint8Array(nr * nz); for (const [i, j] of s.filled) filled[i + nr * j] = 1;
    const fill = new Float64Array(nr * nz); for (const [k, v] of Object.entries(s.fills)) { const [i, j] = (k as string).split(",").map(Number); fill[(i as number) + nr * (j as number)] = v as number; }
    const w = slopeWindow({ nr, nz, re, ze, cellSizeM: h } as any, filled, fill, s.test[0] + nr * s.test[1], TERRACE_BASAL_UP, s.K);
    return { t: slopeTilt(w), n: w.x.length };
  })();
  for (const [name, m] of Object.entries(maps)) {
    const [NR, NZ] = m.nrF(s.nr, s.nz);
    const re = Array.from({ length: NR + 1 }, (_, i) => i), ze = Array.from({ length: NZ + 1 }, (_, j) => j);
    const filled = new Uint8Array(NR * NZ);
    for (const [i, j] of s.filled) { const [I, J] = m.f(i, j, s.nr, s.nz); filled[I + NR * J] = 1; }
    const fill = new Float64Array(NR * NZ);
    for (const [k, v] of Object.entries(s.fills)) { const [i, j] = (k as string).split(",").map(Number); const [I, J] = m.f(i as number, j as number, s.nr, s.nz); fill[I + NR * J] = v as number; }
    const [I0, J0] = m.f(s.test[0], s.test[1], s.nr, s.nz);
    const w = slopeWindow({ nr: NR, nz: NZ, re, ze, cellSizeM: 1 } as any, filled, fill, I0 + NR * J0, m.cls, s.K);
    const t = slopeTilt(w);
    const ok = Math.abs(t - ref.t) < 1e-14 && w.x.length === ref.n;
    if (!ok) bad++;
    console.log(s.name.padEnd(12), name.padEnd(11), "n", w.x.length, "t", t, ok ? "same as basal-up" : "DIFFERS from " + ref.t);
  }
}
console.log("orientation disagreements:", bad);

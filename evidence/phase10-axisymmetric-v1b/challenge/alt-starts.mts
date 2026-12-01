// CHALLENGE SCRATCH (numerics role). Candidate second starts for check 5 under the registered design:
// how far each start's Newton path stays from the u = 0 path (max over cells and steps of the distance
// between iterate k of the candidate and iterate k of the zero start, and between iterate k and iterate
// k-1 of the zero start, in units of sigma_inf), steps, and the uptake agreement. Non-held-out rows only.
import * as L from "file:///C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v1b-probe/lib.mts";

const REG: L.NewtonOptions = { tolOuter: 1e-11, inner: "gscaled", innerFactor: 0.1, innerEta: 1e-3, maxOuter: 50, lineSearch: false };
const out: string[] = [];
const log = (s: string): void => {
  out.push(s);
  console.log(s);
};
function iterates(ctx: L.Ctx, facet: string, start: Float64Array): Float64Array[] {
  const list: Float64Array[] = [];
  for (let k = 0; k <= 8; k++) list.push(L.newton(ctx, facet, "face", start, { ...REG, maxOuter: k }).u);
  return list;
}
function dist(ctx: L.Ctx, a: Float64Array, b: Float64Array): number {
  let m = 0;
  for (let p = 0; p < a.length; p++) if (ctx.base.active[p] === 1) m = Math.max(m, Math.abs(a[p] - b[p]) / L.SIGMA_INF);
  return m;
}
for (const n of [8, 32]) {
  const { grid, filled } = L.staticSphere(n);
  const ctx = L.makeCtx(grid, filled);
  const pa = L.axi.solveSteady({ grid, filled, arm: { kind: "perfect-absorber" }, conditions: L.CONDITIONS, outer: L.MONOPOLE }, ["zero"]).solves[0].result;
  for (const facet of ["basal", "prism"]) {
    const zero = new Float64Array(ctx.base.n);
    const zIt = iterates(ctx, facet, zero);
    const full0 = L.newton(ctx, facet, "face", zero, REG);
    const ctl = L.axi.solveSteady({ grid, filled, arm: { kind: "constant", alphaHK: L.law(facet, L.SIGMA_INF) }, conditions: L.CONDITIONS, outer: L.MONOPOLE }, ["zero"]).solves[0].result;
    const plus = new Float64Array(ctx.base.n);
    for (let p = 0; p < plus.length; p++) if (ctx.base.active[p] === 1) plus[p] = L.SIGMA_INF;
    const half = new Float64Array(ctx.base.n);
    for (let p = 0; p < half.length; p++) if (ctx.base.active[p] === 1) half[p] = -0.5 * L.SIGMA_INF;
    const cands: Array<[string, Float64Array]> = [
      ["perfect-absorber field (draft)", pa.u],
      ["constant arm at alphaHK(sigma_inf)", ctl.u],
      ["u = -sigma_inf/2", half],
      ["u = +sigma_inf", plus],
    ];
    for (const [name, start] of cands) {
      const it = iterates(ctx, facet, start);
      // Smallest distance of candidate iterate k (k >= 1) to ANY zero-start iterate: if tiny, the path merged.
      let merged = Infinity;
      let mergedAt = "";
      for (let k = 1; k < it.length; k++) {
        for (let j = 0; j < zIt.length; j++) {
          const d = dist(ctx, it[k], zIt[j]);
          if (d < merged && k <= 2) {
            merged = d;
            mergedAt = `cand ${k} ~ zero ${j}`;
          }
        }
      }
      const full = L.newton(ctx, facet, "face", start, REG);
      log(
        `${n} ${facet} | ${name}: closest of its iterates 1-2 to any zero-start iterate ${merged.toExponential(2)} sigma_inf (${mergedAt}); ` +
          `${full.converged ? `converged in ${full.outerIterations} steps` : "NOT converged"}; agreement with u = 0 ${Math.abs(full.final.m.uptakeHalf / full0.final.m.uptakeHalf - 1).toExponential(2)}`,
      );
    }
  }
}
const fs = await import("node:fs");
fs.writeFileSync(new URL("./alt-starts.log", import.meta.url), out.join("\n") + "\n");

// CHALLENGE SCRATCH (numerics role). How different is the draft's second start (the perfect-absorber
// field) from the u = 0 start under the registered Newton design, per facet? Compares the iterates after
// step 1, and tries an alternative second start below the solution with non-negligible coefficients:
// the converged field of the constant arm at alphaHK(facet, T, sigma_inf) (the control row's field).
// Non-held-out rows only (8, 16, 32 cells).
import * as L from "file:///C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v1b-probe/lib.mts";

const REG: L.NewtonOptions = { tolOuter: 1e-11, inner: "gscaled", innerFactor: 0.1, innerEta: 1e-3, maxOuter: 50, lineSearch: false };
const out: string[] = [];
const log = (s: string): void => {
  out.push(s);
  console.log(s);
};
function maxRelDiff(ctx: L.Ctx, a: Float64Array, b: Float64Array): number {
  let m = 0;
  for (let p = 0; p < a.length; p++) if (ctx.base.active[p] === 1) m = Math.max(m, Math.abs(a[p] - b[p]) / L.SIGMA_INF);
  return m;
}
for (const n of [8, 16, 32]) {
  const { grid, filled } = L.staticSphere(n);
  const ctx = L.makeCtx(grid, filled);
  const pa = L.axi.solveSteady({ grid, filled, arm: { kind: "perfect-absorber" }, conditions: L.CONDITIONS, outer: L.MONOPOLE }, ["zero"]).solves[0].result;
  for (const facet of ["basal", "prism"]) {
    const zero = new Float64Array(ctx.base.n);
    const a1 = L.newton(ctx, facet, "face", zero, { ...REG, maxOuter: 1 });
    const b1 = L.newton(ctx, facet, "face", pa.u, { ...REG, maxOuter: 1 });
    // After one step from the absorber field, how far is the iterate from u = 0 (the zero start)?
    const dist0 = maxRelDiff(ctx, b1.u, zero);
    const distA1 = maxRelDiff(ctx, b1.u, a1.u);
    const full = L.newton(ctx, facet, "face", zero, REG);
    const fromPa = L.newton(ctx, facet, "face", pa.u, REG);
    const aInf = L.law(facet, L.SIGMA_INF);
    const ctl = L.axi.solveSteady({ grid, filled, arm: { kind: "constant", alphaHK: aInf }, conditions: L.CONDITIONS, outer: L.MONOPOLE }, ["zero"]).solves[0].result;
    const c1 = L.newton(ctx, facet, "face", ctl.u, { ...REG, maxOuter: 1 });
    const fromCtl = L.newton(ctx, facet, "face", ctl.u, REG);
    const clC = L.closure(ctx, facet, "face", ctl.u);
    let minA = Infinity;
    let maxA = 0;
    for (let k = 0; k < ctx.cells.length; k++) {
      minA = Math.min(minA, clC.coef[k]);
      maxA = Math.max(maxA, clC.coef[k]);
    }
    const clP = L.closure(ctx, facet, "face", pa.u);
    let minP = Infinity;
    let maxP = 0;
    for (let k = 0; k < ctx.cells.length; k++) {
      minP = Math.min(minP, clP.coef[k]);
      maxP = Math.max(maxP, clP.coef[k]);
    }
    log(
      `${n} ${facet}: absorber start alphaHK ${minP.toExponential(2)}..${maxP.toExponential(2)}; after step 1 its iterate is ${dist0.toExponential(2)} sigma_inf from u = 0 ` +
        `and ${distA1.toExponential(2)} sigma_inf from the zero start's step-1 iterate; steps ${fromPa.outerIterations} vs ${full.outerIterations}; agreement ${Math.abs(fromPa.final.m.uptakeHalf / full.final.m.uptakeHalf - 1).toExponential(2)}`,
    );
    log(
      `    alternative start (constant arm at alphaHK(sigma_inf) = ${aInf.toPrecision(4)}): alphaHK there ${minA.toExponential(2)}..${maxA.toExponential(2)}; step-1 iterate ${maxRelDiff(ctx, c1.u, zero).toExponential(2)} sigma_inf from u = 0; ` +
        `converged ${fromCtl.converged} in ${fromCtl.outerIterations} steps, m ${fromCtl.final.m.scaled.toExponential(2)}, balance ${fromCtl.final.m.balance.toExponential(2)}; agreement with the zero start ${Math.abs(fromCtl.final.m.uptakeHalf / full.final.m.uptakeHalf - 1).toExponential(2)}; trajectory m ${fromCtl.history.map((h) => h.scaled.toExponential(1)).join(" ")}`,
    );
    // Size of the non-monotone uptake steps from u = 0 (inexact inner solves).
    let worst = 0;
    for (let i = 1; i < full.history.length; i++) worst = Math.max(worst, full.history[i].uptakeHalf / full.history[i - 1].uptakeHalf - 1);
    log(`    from u = 0: largest relative uptake increase between iterates ${worst.toExponential(2)} (exact Newton on a convex M-function decreases monotonically)`);
  }
}
const fs = await import("node:fs");
fs.writeFileSync(new URL("./second-start.log", import.meta.url), out.join("\n") + "\n");

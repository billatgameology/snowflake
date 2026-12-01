// V1b DESIGN PROBE, SCRATCH ONLY. Static spheres with one core facet law (M1) on every crystal face:
// nonlinear face closure by Newton (design D), against the heat-free kinetic sphere of the filled
// volume; the same rows with constant alphaHK at the reference's alphaHK(s); candidate controls.
// Usage: node static.mts [n...]   (default 8 16 32 20 40)
import * as L from "./lib.mts";

const args = process.argv.slice(2).map(Number);
const rows = args.length > 0 ? args : [8, 16, 32, 20, 40];
const lines: string[] = [];
const log = (s: string): void => {
  lines.push(s);
  console.log(s);
};
const results: any[] = [];

const TAU = 1e-12; // outer: item 3's measure on the operator rebuilt from the field
const THETA = 0.5; // inner: theta * TAU * ||D_G^-1 b_G||, measured with D_G
const ETA = 1e-3; // inner relative forcing far from the solution
const designD: L.NewtonOptions = { tolOuter: TAU, inner: "gscaled", innerFactor: THETA, innerEta: ETA, maxOuter: 60, lineSearch: false };
const designLoose: L.NewtonOptions = { tolOuter: 1e-11, inner: "gscaled", innerFactor: 0.1, innerEta: ETA, maxOuter: 60, lineSearch: false };
const designExact: L.NewtonOptions = { tolOuter: TAU, inner: "gscaled", innerFactor: THETA, innerEta: 0, maxOuter: 60, lineSearch: false };

function constantSolve(grid: any, filled: Uint8Array, a: number): { total: number; iterations: number; scaled: number } {
  const res = L.axi.solveSteady({ grid, filled, arm: { kind: "constant", alphaHK: a }, conditions: L.CONDITIONS, outer: L.MONOPOLE }, ["zero"]);
  const r = res.solves[0].result;
  if (!r.converged) throw new Error("constant solve failed");
  return { total: L.solverTotal(r.uptake), iterations: r.iterations, scaled: r.relativeScaledResidual };
}

for (const n of rows) {
  const { grid, filled } = L.staticSphere(n);
  const ctx = L.makeCtx(grid, filled);
  const rEq = L.volumeRadius(grid, filled);
  const kinks = ctx.cells.filter((c) => c.areas.length > 1).length;
  const fMin = Math.min(...ctx.cells.map((c) => c.F));
  const fMax = Math.max(...ctx.cells.map((c) => c.F));
  log(`\n=== ${n} cells per radius: grid ${grid.nr} x ${grid.nz}, h ${(grid.cellSizeM * 1e6).toFixed(5)} um, filled ${L.filledCells(grid, filled).length} cells, R_eq ${(rEq * 1e6).toFixed(6)} um (${(rEq / L.R_NOM - 1) * 100 >= 0 ? "+" : ""}${((rEq / L.R_NOM - 1) * 100).toFixed(4)}% of nominal), boundary cells ${ctx.cells.length} (kink ${kinks}), F ${fMin.toFixed(4)}..${fMax.toFixed(4)}`);
  // Perfect-absorber field: the second start (subsolution) and an "absorber" control.
  const pa = L.axi.solveSteady({ grid, filled, arm: { kind: "perfect-absorber" }, conditions: L.CONDITIONS, outer: L.MONOPOLE }, ["zero"]).solves[0].result;
  for (const facet of ["basal", "prism"]) {
    const ref = L.sphereTotal(facet, rEq);
    const refCheck = (rEq * ref.B) / (1 + ref.B);
    const t0 = performance.now();
    const nl = L.newton(ctx, facet, "face", new Float64Array(ctx.base.n), designD);
    const wall = (performance.now() - t0) / 1000;
    if (!nl.converged) throw new Error(`${n} ${facet}: Newton did not converge`);
    const total = L.solverTotal(nl.final.m.uptakeHalf);
    const err = total / ref.total - 1;
    // Spread of s_f and alphaHK over the boundary cells; area-weighted mean s_f.
    const cl = nl.final.closure;
    let sMin = Infinity;
    let sMax = -Infinity;
    let aMin = Infinity;
    let aMax = -Infinity;
    let sumA = 0;
    let sumSA = 0;
    let kMin = -1;
    let kMax = -1;
    for (let k = 0; k < ctx.cells.length; k++) {
      const s = cl.sFace[k];
      if (s < sMin) {
        sMin = s;
        kMin = k;
      }
      if (s > sMax) {
        sMax = s;
        kMax = k;
      }
      aMin = Math.min(aMin, cl.coef[k]);
      aMax = Math.max(aMax, cl.coef[k]);
      const area = ctx.cells[k].areas.reduce((x, y) => x + y, 0) / ctx.cells[k].F; // true-surface area represented
      sumA += area;
      sumSA += area * s;
    }
    const sMeanArea = sumSA / sumA;
    // Second start: the perfect absorber's field (sigma lowest).
    const t1 = performance.now();
    const nl2 = L.newton(ctx, facet, "face", pa.u, designD);
    const wall2 = (performance.now() - t1) / 1000;
    const startAgreement = Math.abs(nl2.final.m.uptakeHalf / nl.final.m.uptakeHalf - 1);
    // Looser alternative design for cost comparison.
    const t2 = performance.now();
    const nlLoose = L.newton(ctx, facet, "face", new Float64Array(ctx.base.n), designLoose);
    const wallLoose = (performance.now() - t2) / 1000;
    const looseAgreement = Math.abs(nlLoose.final.m.uptakeHalf / nl.final.m.uptakeHalf - 1);
    // Exact-inner variant (no relative forcing): cost comparison.
    const t4 = performance.now();
    const nlExact = L.newton(ctx, facet, "face", new Float64Array(ctx.base.n), designExact);
    const wallExact = (performance.now() - t4) / 1000;
    // Constant alphaHK at the reference's alphaHK(s): registered constant arm.
    const t3 = performance.now();
    const cst = constantSolve(grid, filled, ref.alphaHK);
    const wallC = (performance.now() - t3) / 1000;
    const errC = cst.total / ref.total - 1;
    // Controls.
    const ctlCell = L.newton(ctx, facet, "cell", new Float64Array(ctx.base.n), designD);
    const ctlNoF = L.newton(ctx, facet, "faceNoF", new Float64Array(ctx.base.n), designD);
    const aInf = L.law(facet, L.SIGMA_INF);
    const ctlInf = constantSolve(grid, filled, aInf);
    const errCell = L.solverTotal(ctlCell.final.m.uptakeHalf) / ref.total - 1;
    const errNoF = L.solverTotal(ctlNoF.final.m.uptakeHalf) / ref.total - 1;
    const errInf = ctlInf.total / ref.total - 1;
    const errPa = L.solverTotal(pa.uptake) / ref.total - 1;
    const row = {
      n,
      facet,
      rEqM: rEq,
      reference: { s: ref.s, alphaHK: ref.alphaHK, B: ref.B, kineticShare: 1 / (1 + ref.B), total: ref.total, totalCheckRelDiff: refCheck / ref.total - 1 },
      nonlinear: {
        total,
        error: err,
        errorTimesN: err * n,
        solves: nl.outerIterations,
        innerIterations: nl.innerIterations,
        restarts: nl.history.reduce((x, h) => x + h.innerRestarts, 0),
        scaled: nl.final.m.scaled,
        oneNormBound: nl.final.m.oneNormBound,
        balance: nl.final.m.balance,
        wallS: wall,
        history: nl.history.map((h) => ({ k: h.k, scaled: h.scaled, bound: h.oneNormBound, dA: h.dAlphaMax, dS: h.dSMax, dU: h.dUptake, inner: h.innerIterations })),
        sFace: { min: sMin, max: sMax, meanAreaWeighted: sMeanArea, spreadOverRef: (sMax - sMin) / ref.s, minCell: [ctx.cells[kMin].i, ctx.cells[kMin].j], maxCell: [ctx.cells[kMax].i, ctx.cells[kMax].j] },
        alphaHK: { min: aMin, max: aMax, ratio: aMax / aMin },
        secondStart: { solves: nl2.outerIterations, inner: nl2.innerIterations, wallS: wall2, uptakeAgreement: startAgreement },
        loose: { solves: nlLoose.outerIterations, inner: nlLoose.innerIterations, wallS: wallLoose, scaled: nlLoose.final.m.scaled, bound: nlLoose.final.m.oneNormBound, uptakeAgreement: looseAgreement },
        exactInner: { solves: nlExact.outerIterations, inner: nlExact.innerIterations, wallS: wallExact, scaled: nlExact.final.m.scaled, uptakeAgreement: Math.abs(nlExact.final.m.uptakeHalf / nl.final.m.uptakeHalf - 1) },
      },
      constantAtReference: { alphaHK: ref.alphaHK, total: cst.total, error: errC, iterations: cst.iterations, wallS: wallC },
      controls: { alphaAtCell: errCell, noAreaFactor: errNoF, alphaAtSigmaInf: { alphaHK: aInf, error: errInf }, perfectAbsorber: errPa },
    };
    results.push(row);
    log(`  ${facet}: reference s ${ref.s.toPrecision(10)}, alphaHK(s) ${ref.alphaHK.toPrecision(8)}, B ${ref.B.toFixed(5)} (kinetic share ${(1 / (1 + ref.B)).toFixed(4)}), total ${(ref.total * 1e6).toFixed(7)} um [R B/(1+B) check ${L.fmtE(row.reference.totalCheckRelDiff, 1)}]`);
    log(`    NONLINEAR  error ${L.pct(err)}  (x n = ${(err * n).toFixed(4)})  Newton solves ${nl.outerIterations}, PCG its ${nl.innerIterations} (restarts ${row.nonlinear.restarts}), final scaled ${L.fmtE(nl.final.m.scaled, 2)}, 1-norm bound ${L.fmtE(nl.final.m.oneNormBound, 2)}, balance ${L.fmtE(nl.final.m.balance, 2)}, ${wall.toFixed(2)} s`);
    log(`               s_f over faces ${sMin.toPrecision(7)}..${sMax.toPrecision(7)} (spread ${L.pct((sMax - sMin) / ref.s, 3)} of ref s; min at cell (${ctx.cells[kMin].i},${ctx.cells[kMin].j}), max at (${ctx.cells[kMax].i},${ctx.cells[kMax].j})); area-weighted mean ${sMeanArea.toPrecision(7)} (${L.pct(sMeanArea / ref.s - 1, 3)} vs ref); alphaHK ${aMin.toPrecision(6)}..${aMax.toPrecision(6)} (max/min ${(aMax / aMin).toFixed(4)})`);
    log(`               2nd start (absorber field): ${nl2.outerIterations} solves, ${nl2.innerIterations} its, uptake agreement ${L.fmtE(startAgreement, 2)}; loose design (1e-11, theta 0.1): ${nlLoose.outerIterations} solves, ${nlLoose.innerIterations} its, ${wallLoose.toFixed(2)} s, agreement ${L.fmtE(looseAgreement, 2)}; exact inner (no eta): ${nlExact.outerIterations} solves, ${nlExact.innerIterations} its, final scaled ${L.fmtE(nlExact.final.m.scaled, 2)}`);
    log(`               trajectory (scaled | dAlphaMax | dU | inner its): ${nl.history.map((h) => `${L.fmtE(h.scaled, 1)}|${L.fmtE(h.dAlphaMax, 1)}|${L.fmtE(h.dUptake, 1)}|${h.innerIterations}`).join("  ")}`);
    log(`    CONSTANT at alphaHK(s_ref) ${ref.alphaHK.toPrecision(6)}: error ${L.pct(errC)}  (nonlinear minus constant ${L.pct(err - errC)}), PCG its ${cst.iterations}, ${wallC.toFixed(2)} s`);
    log(`    CONTROLS   alphaHK at sigma_P ${L.pct(errCell, 3)};  no area factor (F = 1) ${L.pct(errNoF, 3)};  alphaHK at sigma_inf (${aInf.toPrecision(5)}) ${L.pct(errInf, 3)};  perfect absorber ${L.pct(errPa, 3)}`);
  }
}

const fs = await import("node:fs");
fs.writeFileSync(new URL(`./static-${rows.join("-")}.log`, import.meta.url), lines.join("\n") + "\n");
fs.writeFileSync(new URL(`./static-${rows.join("-")}.json`, import.meta.url), JSON.stringify(results, null, 1) + "\n");

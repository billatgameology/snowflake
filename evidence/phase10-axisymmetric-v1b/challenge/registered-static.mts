// CHALLENGE SCRATCH (numerics role). Static V1b rows that are NOT held out (8, 16, 32 cells) under the
// draft's REGISTERED Newton design (outer 1e-11; inner max(1e-12, 1e-3 m) in D_G; full steps), from
// u = 0 and from the perfect-absorber field: Newton steps, final measure, balance, 1-norm bound, check 5.
// Also: the outer measure that check 3 would recompute (true closure) at fields from two wrong closures
// (alphaHK at the cell value; F fixed at one), and a direct numerical test of the 1-norm bound identity.
// Imports the design probe's lib (which imports the worktree read-only). Never runs a held-out row.
import * as L from "file:///C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v1b-probe/lib.mts";

const REG: L.NewtonOptions = { tolOuter: 1e-11, inner: "gscaled", innerFactor: 0.1, innerEta: 1e-3, maxOuter: 50, lineSearch: false };
const out: string[] = [];
const log = (s: string): void => {
  out.push(s);
  console.log(s);
};

function uptakeOf(cl: L.Closure, ctx: L.Ctx, u: Float64Array): number {
  let s = 0;
  for (let k = 0; k < ctx.cells.length; k++) s += cl.G[k] * (u[ctx.cells[k].p] + L.SIGMA_INF);
  return s; // matrix units (uptake / c_sat), half plane
}

for (const n of [8, 16, 32]) {
  const { grid, filled } = L.staticSphere(n);
  const ctx = L.makeCtx(grid, filled);
  const rEq = L.volumeRadius(grid, filled);
  const pa = L.axi.solveSteady({ grid, filled, arm: { kind: "perfect-absorber" }, conditions: L.CONDITIONS, outer: L.MONOPOLE }, ["zero"]).solves[0].result;
  for (const facet of ["basal", "prism"]) {
    const ref = L.sphereTotal(facet, rEq);
    const a = L.newton(ctx, facet, "face", new Float64Array(ctx.base.n), REG);
    const b = L.newton(ctx, facet, "face", pa.u, REG);
    if (!a.converged || !b.converged) throw new Error(`${n} ${facet} not converged`);
    const errA = L.solverTotal(a.final.m.uptakeHalf) / ref.total - 1;
    const agree = Math.abs(b.final.m.uptakeHalf / a.final.m.uptakeHalf - 1);
    // Monotone decrease of the uptake from u = 0 (supersolution) and from step 1 of the absorber start.
    const monoA = a.history.every((h, i) => i === 0 || h.uptakeHalf <= a.history[i - 1].uptakeHalf * (1 + 1e-13));
    const monoB = b.history.every((h, i) => i <= 1 || h.uptakeHalf <= b.history[i - 1].uptakeHalf * (1 + 1e-13));
    // Absorber start: scale of the right side and the inner target at k = 0.
    const cl0 = L.closure(ctx, facet, "face", pa.u);
    let minA = Infinity;
    for (let k = 0; k < ctx.cells.length; k++) minA = Math.min(minA, cl0.coef[k]);
    const op0 = L.opFromCrystal(ctx, cl0.G);
    let sb = 0;
    for (let p = 0; p < op0.n; p++) sb += (op0.rhs[p] / op0.diag[p]) ** 2;
    sb = Math.sqrt(sb);
    log(
      `${n} ${facet}: err ${(errA * 100).toFixed(4)}% | from 0: ${a.outerIterations} steps, ${a.innerIterations} its, m ${a.final.m.scaled.toExponential(2)}, balance ${a.final.m.balance.toExponential(2)}, bound ${a.final.m.oneNormBound.toExponential(2)}, uptake monotone ${monoA}` +
        ` | from absorber: ${b.outerIterations} steps, ${b.innerIterations} its, m ${b.final.m.scaled.toExponential(2)}, balance ${b.final.m.balance.toExponential(2)}, bound ${b.final.m.oneNormBound.toExponential(2)}, monotone after step 1 ${monoB}` +
        ` | check 5 agreement ${agree.toExponential(2)} (sum of bounds ${(a.final.m.oneNormBound + b.final.m.oneNormBound).toExponential(2)})` +
        ` | absorber start: min alphaHK ${minA.toExponential(2)}, ||D_G^-1 b_G|| ${sb.toExponential(2)}, m0 ${b.history[0].scaled.toExponential(2)}`,
    );
    log(`    from-0 trajectory m: ${a.history.map((h) => h.scaled.toExponential(1)).join(" ")}; absorber trajectory m: ${b.history.map((h) => h.scaled.toExponential(1)).join(" ")}`);

    // Wrong closures: field from the wrong closure, then check 3's recomputation with the true closure.
    for (const mode of ["cell", "faceNoF"] as const) {
      const w = L.newton(ctx, facet, mode, new Float64Array(ctx.base.n), REG);
      const own = w.final.m.scaled;
      const clT = L.closure(ctx, facet, "face", w.u);
      const mT = L.measures(L.opFromCrystal(ctx, clT.G), w.u);
      const errW = L.solverTotal(w.final.m.uptakeHalf) / ref.total - 1;
      log(`    control ${mode}: converged ${w.converged} in ${w.outerIterations} steps, error ${(errW * 100).toFixed(3)}%; own measure ${own.toExponential(2)}; check-3 recomputation with the true closure: m ${mT.scaled.toExponential(2)}, balance ${mT.balance.toExponential(2)}, uptake agreement ${Math.abs(mT.uptakeHalf / w.final.m.uptakeHalf - 1).toExponential(2)}`);
    }

    // 1-norm bound identity at an early Newton iterate u (k = 2 of the from-zero run, re-run to capture it).
    const early = L.newton(ctx, facet, "face", new Float64Array(ctx.base.n), { ...REG, maxOuter: 2 });
    const u = early.u;
    const uStar = a.u;
    const clU = L.closure(ctx, facet, "face", u);
    const clS = L.closure(ctx, facet, "face", uStar);
    const opU = L.opFromCrystal(ctx, clU.G);
    const r = new Float64Array(opU.n);
    L.axi.residual(opU, u, r);
    let r1 = 0;
    for (let p = 0; p < r.length; p++) r1 += Math.abs(r[p]);
    const UU = uptakeOf(clU, ctx, u);
    const US = uptakeOf(clS, ctx, uStar);
    const slopes = new Float64Array(ctx.cells.length);
    for (let k = 0; k < ctx.cells.length; k++) {
      const p = ctx.cells[k].p;
      const qu = clU.G[k] * (u[p] + L.SIGMA_INF);
      const qs = clS.G[k] * (uStar[p] + L.SIGMA_INF);
      const du = u[p] - uStar[p];
      slopes[k] = du !== 0 ? (qu - qs) / du : clS.J[k];
    }
    const M = L.opFromCrystal(ctx, slopes, slopes); // M = T + diag(slopes), right side = slopes at boundary cells
    let sc = 0;
    for (let p = 0; p < M.n; p++) sc += (M.rhs[p] / M.diag[p]) ** 2;
    const wsol = L.pcgTo(M, new Float64Array(M.n), 1e-14 * Math.sqrt(sc), 20000);
    let wMin = Infinity;
    let wMax = -Infinity;
    let wr = 0;
    for (let p = 0; p < M.n; p++) {
      if (ctx.base.active[p] !== 1) continue;
      wMin = Math.min(wMin, wsol.u[p]);
      wMax = Math.max(wMax, wsol.u[p]);
      wr += wsol.u[p] * r[p];
    }
    log(
      `    bound identity at Newton iterate 2 (m ${early.final.m.scaled.toExponential(2)}): |U - U*|/U ${(Math.abs(UU - US) / UU).toExponential(3)} <= ||r||_1/U ${(r1 / UU).toExponential(3)}: ${Math.abs(UU - US) <= r1}; ` +
        `w in [${wMin.toExponential(3)}, ${wMax.toFixed(6)}]; U - U* = ${(UU - US).toExponential(6)} vs -w.r = ${(-wr).toExponential(6)} (rel diff ${Math.abs((UU - US) / -wr - 1).toExponential(2)})`,
    );
  }
}
const fs = await import("node:fs");
fs.writeFileSync(new URL("./registered-static.log", import.meta.url), out.join("\n") + "\n");

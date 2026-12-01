// V1b DESIGN PROBE, SCRATCH ONLY. Outer-iteration behaviour of the nonlinear face closure on the
// static spheres: plain Picard, under-relaxed Picard, Newton (two inner tests), and the float64
// floor of the proposed outer measure (nearest doubles of the nonlinear solution by double-double
// Newton refinement). Usage: node outer.mts <n...>   (default 16 32)
import * as L from "./lib.mts";

const ns = process.argv.slice(2).map(Number);
const rows = ns.length > 0 ? ns : [16, 32];
const lines: string[] = [];
const log = (s: string): void => {
  lines.push(s);
  console.log(s);
};

function traj(name: string, res: L.OuterResult): void {
  log(`  ${name}: converged ${res.converged}, linear solves ${res.outerIterations}, inner PCG iterations ${res.innerIterations}`);
  for (const h of res.history) {
    log(
      `    k ${String(h.k).padStart(2)}  scaled ${L.fmtE(h.scaled, 2)}  1-norm bound ${L.fmtE(h.oneNormBound, 2)}  balance ${L.fmtE(h.balance, 2)}  U_half ${h.uptakeHalf.toPrecision(15)}  dAlpha ${L.fmtE(h.dAlphaMax, 2)}  dS ${L.fmtE(h.dSMax, 2)}  dU ${L.fmtE(h.dUptake, 2)}  inner ${h.innerIterations}${h.innerRestarts ? ` (${h.innerRestarts} restarts)` : ""}${h.damping !== 1 && name.startsWith("Newton") ? ` damping ${h.damping}` : ""}`,
    );
  }
}

// ---- double-double helpers (scratch copy of the error-free transformations)
function twoSum(a: number, b: number): [number, number] {
  const s = a + b;
  const bb = s - a;
  return [s, a - (s - bb) + (b - bb)];
}
const SPLIT = 134217729;
function split(a: number): [number, number] {
  const t = SPLIT * a;
  const hi = t - (t - a);
  return [hi, a - hi];
}
function twoProd(a: number, b: number): [number, number] {
  const p = a * b;
  const [ah, al] = split(a);
  const [bh, bl] = split(b);
  return [p, ah * bh - p + ah * bl + al * bh + al * bl];
}
function ddAdd(x: [number, number], y: [number, number]): [number, number] {
  const [s, e] = twoSum(x[0], y[0]);
  return twoSum(s, e + x[1] + y[1]);
}

/** Nonlinear residual -F(u) with the linear part and the products in double-double; G from the float64 closure at hi. */
function ddNonlinearResidual(ctx: L.Ctx, facet: string, hi: Float64Array, lo: Float64Array): Float64Array {
  const { base, couplings } = ctx;
  const { nr, nz } = base;
  const cl = L.closure(ctx, facet, "face", hi);
  const crystal = new Float64Array(base.n);
  for (let k = 0; k < ctx.cells.length; k++) crystal[ctx.cells[k].p] = cl.G[k];
  const out = new Float64Array(base.n);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      if (base.active[p] !== 1) continue;
      let acc: [number, number] = [0, 0];
      const addProd = (a: number, q: number): void => {
        if (a === 0) return;
        acc = ddAdd(acc, twoProd(a, hi[q]));
        if (lo[q] !== 0) acc = ddAdd(acc, twoProd(a, lo[q]));
      };
      addProd(couplings[p], p);
      addProd(base.outerG[p], p);
      addProd(crystal[p], p);
      if (crystal[p] !== 0) acc = ddAdd(acc, twoProd(crystal[p], L.SIGMA_INF));
      if (i > 0) addProd(base.offW[p], p - 1);
      if (i + 1 < nr) addProd(base.offE[p], p + 1);
      if (j > 0) addProd(base.offS[p], p - nr);
      if (j + 1 < nz) addProd(base.offN[p], p + nr);
      out[p] = -(acc[0] + acc[1]);
    }
  }
  return out;
}

function nearestDoubles(ctx: L.Ctx, facet: string, start: Float64Array): { u: Float64Array; steps: string[] } {
  const hi = Float64Array.from(start);
  const lo = new Float64Array(hi.length);
  const steps: string[] = [];
  for (let step = 0; step < 5; step++) {
    const r = ddNonlinearResidual(ctx, facet, hi, lo);
    let rn = 0;
    for (let p = 0; p < r.length; p++) rn += r[p] * r[p];
    steps.push(Math.sqrt(rn).toExponential(2));
    // Newton correction J delta = r, J at the current field.
    const cl = L.closure(ctx, facet, "face", hi);
    const rhs = new Float64Array(ctx.cells.length);
    const opJ = L.opFromCrystal(ctx, cl.J, rhs);
    const rhsFull = Float64Array.from(r);
    const opC = { ...opJ, rhs: rhsFull };
    let sc = 0;
    for (let p = 0; p < r.length; p++) sc += (r[p] / opC.diag[p]) ** 2;
    const sol = L.pcgTo(opC, new Float64Array(r.length), 1e-10 * Math.sqrt(sc));
    for (let p = 0; p < hi.length; p++) {
      if (ctx.base.active[p] !== 1) continue;
      const [s, e] = twoSum(hi[p], sol.u[p]);
      const [s2, e2] = twoSum(s, e + lo[p]);
      hi[p] = s2;
      lo[p] = e2;
    }
  }
  const u = new Float64Array(hi.length);
  for (let p = 0; p < u.length; p++) u[p] = hi[p] + lo[p];
  return { u, steps };
}

for (const n of rows) {
  const { grid, filled } = L.staticSphere(n);
  const ctx = L.makeCtx(grid, filled);
  for (const facet of ["basal", "prism"]) {
    log(`\n=== ${n} cells per radius, uniform-facet ${facet} (grid ${grid.nr} x ${grid.nz}, ${ctx.cells.length} boundary cells)`);
    const zero = new Float64Array(ctx.base.n);
    let t0 = performance.now();
    const plain = L.picard(ctx, facet, "face", zero, 1, 1e-11, 12);
    log(`  plain Picard (w = 1), ${((performance.now() - t0) / 1000).toFixed(2)} s:`);
    traj("Picard w 1", plain);
    for (const w of [0.3, 0.4, 0.5]) {
      t0 = performance.now();
      const res = L.picard(ctx, facet, "face", zero, w, 1e-11, 300);
      log(`  under-relaxed Picard w ${w}: converged ${res.converged} after ${res.outerIterations} solves, ${res.innerIterations} PCG iterations, ${((performance.now() - t0) / 1000).toFixed(2)} s; final scaled ${L.fmtE(res.final.m.scaled, 2)}`);
      const show = res.history.filter((h, i) => i < 6 || i % 10 === 0 || i === res.history.length - 1);
      for (const h of show) log(`    k ${String(h.k).padStart(3)}  scaled ${L.fmtE(h.scaled, 2)}  dAlpha ${L.fmtE(h.dAlphaMax, 2)}  dU ${L.fmtE(h.dUptake, 2)}  inner ${h.innerIterations}`);
    }
    t0 = performance.now();
    const newtonOwn = L.newton(ctx, facet, "face", zero, { tolOuter: 1e-12, inner: "own", maxOuter: 20, extra: 6, lineSearch: false });
    log(`  Newton, inner item 3 (1e-12 of its own scaled right side), outer test 1e-12 then 6 more steps, ${((performance.now() - t0) / 1000).toFixed(2)} s:`);
    traj("Newton own", newtonOwn);
    t0 = performance.now();
    const newtonOuter = L.newton(ctx, facet, "face", zero, { tolOuter: 1e-12, inner: "outer-scale", innerFactor: 0.1, maxOuter: 20, extra: 6, lineSearch: false });
    log(`  Newton, inner target 0.1 x 1e-12 x ||D_G^-1 b_G|| (outer scale), ${((performance.now() - t0) / 1000).toFixed(2)} s:`);
    traj("Newton outer-scale", newtonOuter);
    // Floor: nearest doubles of the nonlinear solution.
    t0 = performance.now();
    const nd = nearestDoubles(ctx, facet, newtonOwn.u);
    const clN = L.closure(ctx, facet, "face", nd.u);
    const mN = L.measures(L.opFromCrystal(ctx, clN.G), nd.u);
    let maxDiff = 0;
    for (let p = 0; p < nd.u.length; p++) if (ctx.base.active[p] === 1) maxDiff = Math.max(maxDiff, Math.abs(nd.u[p] - newtonOwn.u[p]) / L.SIGMA_INF);
    log(`  FLOOR (nearest doubles, dd-Newton residual 2-norms ${nd.steps.join(" -> ")}, ${((performance.now() - t0) / 1000).toFixed(2)} s): scaled ${L.fmtE(mN.scaled, 2)}, plain ${L.fmtE(mN.plain, 2)}, 1-norm bound ${L.fmtE(mN.oneNormBound, 2)}, balance ${L.fmtE(mN.balance, 2)}; max |u_nd - u_newton|/sigma_inf ${L.fmtE(maxDiff, 2)}; uptake rel diff ${L.fmtE(Math.abs(mN.uptakeHalf / newtonOwn.final.m.uptakeHalf - 1), 2)}`);
  }
}

const fs = await import("node:fs");
fs.writeFileSync(new URL(`./outer-${rows.join("-")}.log`, import.meta.url), lines.join("\n") + "\n");

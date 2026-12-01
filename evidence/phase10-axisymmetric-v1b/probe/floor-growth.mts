// V1b DESIGN PROBE, SCRATCH ONLY. Float64 floor of the outer measure on the growth grids: the end-size
// sphere (1.5 n cells) on the n-cell growth grid, nearest doubles of its nonlinear solution by
// double-double Newton refinement (as outer.mts), then item 3's scaled measure on the rebuilt operator.
// Also the level the inner PCG reaches on the Jacobian system when asked for an unattainable target.
// Usage: node floor-growth.mts <n...>
import * as L from "./lib.mts";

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
function ddResidual(ctx: L.Ctx, facet: string, hi: Float64Array, lo: Float64Array): Float64Array {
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

const lines: string[] = [];
const log = (s: string): void => {
  lines.push(s);
  console.log(s);
};
for (const n of process.argv.slice(2).map(Number)) {
  const { grid } = L.growthSphere(n);
  const end = 1.5 * n;
  const filled = L.axi.fillByCentre(grid, (r: number, z: number) => r * r + z * z <= end * end);
  const ctx = L.makeCtx(grid, filled);
  for (const facet of ["basal", "prism"]) {
    const sol = L.newton(ctx, facet, "face", new Float64Array(ctx.base.n), { tolOuter: 1e-12, inner: "gscaled", innerFactor: 0.5, innerEta: 1e-3, maxOuter: 60 });
    const hi = Float64Array.from(sol.u);
    const lo = new Float64Array(hi.length);
    for (let step = 0; step < 5; step++) {
      const r = ddResidual(ctx, facet, hi, lo);
      const cl = L.closure(ctx, facet, "face", hi);
      const opJ = L.opFromCrystal(ctx, cl.J, new Float64Array(ctx.cells.length));
      const opC = { ...opJ, rhs: r };
      let sc = 0;
      for (let p = 0; p < r.length; p++) sc += (r[p] / opC.diag[p]) ** 2;
      const corr = L.pcgTo(opC, new Float64Array(r.length), 1e-10 * Math.sqrt(sc));
      for (let p = 0; p < hi.length; p++) {
        if (ctx.base.active[p] !== 1) continue;
        const [s, e] = twoSum(hi[p], corr.u[p]);
        const [s2, e2] = twoSum(s, e + lo[p]);
        hi[p] = s2;
        lo[p] = e2;
      }
    }
    const nd = new Float64Array(hi.length);
    for (let p = 0; p < nd.length; p++) nd[p] = hi[p] + lo[p];
    const clN = L.closure(ctx, facet, "face", nd);
    const opG = L.opFromCrystal(ctx, clN.G);
    const m = L.measures(opG, nd);
    // Inner PCG on the Jacobian at the solution with an unattainable target: the lowest true D_G-scaled level it reaches.
    const rhs = new Float64Array(ctx.cells.length);
    for (let c = 0; c < ctx.cells.length; c++) {
      const p = ctx.cells[c].p;
      rhs[c] = clN.J[c] * nd[p] - clN.G[c] * (nd[p] + L.SIGMA_INF);
    }
    const opJ = L.opFromCrystal(ctx, clN.J, rhs);
    let scaleG = 0;
    for (let p = 0; p < opG.n; p++) scaleG += (opG.rhs[p] / opG.diag[p]) ** 2;
    scaleG = Math.sqrt(scaleG);
    const probe = L.pcgTo(opJ, new Float64Array(ctx.base.n), 1e-18 * scaleG, 3000, opG.diag);
    log(`growth grid n ${n} (${grid.nr} x ${grid.nz}), end sphere ${end} cells, ${facet}: nearest-doubles outer measure ${m.scaled.toExponential(2)}, 1-norm bound ${m.oneNormBound.toExponential(2)}, balance ${m.balance.toExponential(2)}; inner PCG from zero, 3000 its at an unattainable target: true D_G-scaled residual at exit ${(probe.achieved / scaleG).toExponential(2)} (restarts ${probe.restarts})`);
  }
}
const fs = await import("node:fs");
fs.writeFileSync(new URL("./floor-growth.log", import.meta.url), lines.join("\n") + "\n");

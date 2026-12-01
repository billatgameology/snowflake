// Scratch (not evidence, not registered): is item 3's 1e-12 recomputed-residual bound reachable by
// ANY accurate float64 field? For each row: build the registered operator (start crystal for a
// growth row), compute the exact solution of the stored float64 system to far below rounding by
// iterative refinement with double-double residuals and a double-double field, round it to the
// nearest doubles, and measure that field's residual exactly (double-double) and as float64
// evaluates it. Also the componentwise (Oettli-Prager) backward error and where the residual sits.
import { pathToFileURL } from "node:url";

const root = process.argv[2];
const ids = process.argv.slice(3);
if (root === undefined || ids.length === 0) throw new Error("usage: floor-refine.mts <worktree> <ids...>");
const imp = (rel: string) => import(pathToFileURL(root + "/" + rel).href);
const axi = await imp("solver-axi/src/index.ts");
const cases = await imp("verification/axisymmetric/cases.ts");
const shapes = await imp("verification/axisymmetric/shapes.ts");
const table = await imp("verification/axisymmetric/table.ts");

// Error-free transformations.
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

type Op = any;
/** r = b - A (hi + lo), each row accumulated in double-double; returns the row values rounded to double. */
function ddResidual(op: Op, hi: Float64Array, lo: Float64Array | null, out: Float64Array): void {
  const { nr, nz, diag, offW, offE, offS, offN, rhs } = op;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      let acc: [number, number] = [rhs[p], 0];
      const add = (a: number, q: number) => {
        let pr = twoProd(a, hi[q]);
        acc = ddAdd(acc, [-pr[0], -pr[1]]);
        if (lo !== null && lo[q] !== 0) {
          pr = twoProd(a, lo[q]);
          acc = ddAdd(acc, [-pr[0], -pr[1]]);
        }
      };
      add(diag[p], p);
      if (i > 0) add(offW[p], p - 1);
      if (i + 1 < nr) add(offE[p], p + 1);
      if (j > 0) add(offS[p], p - nr);
      if (j + 1 < nz) add(offN[p], p + nr);
      out[p] = acc[0] + acc[1];
    }
}
const norm = (x: Float64Array) => {
  let s = 0;
  for (let p = 0; p < x.length; p++) s += x[p] * x[p];
  return Math.sqrt(s);
};

/** Plain IC(0)-PCG on A c = rhs from zero for a fixed iteration budget or relative residual. */
function pcg(op: Op, rhs: Float64Array, maxIt: number, rel: number): Float64Array {
  const n = op.n;
  const piv = axi.incompleteCholesky(op);
  const c = new Float64Array(n);
  const r = Float64Array.from(rhs);
  const z = new Float64Array(n);
  const d = new Float64Array(n);
  const q = new Float64Array(n);
  const w = new Float64Array(n);
  axi.applyPreconditioner(op, piv, r, z, w);
  d.set(z);
  let rz = 0;
  for (let p = 0; p < n; p++) rz += r[p] * z[p];
  const target = rel * norm(rhs);
  for (let it = 0; it < maxIt && norm(r) > target; it++) {
    axi.applyOperator(op, d, q);
    let dq = 0;
    for (let p = 0; p < n; p++) dq += d[p] * q[p];
    const step = rz / dq;
    for (let p = 0; p < n; p++) {
      c[p] += step * d[p];
      r[p] -= step * q[p];
    }
    axi.applyPreconditioner(op, piv, r, z, w);
    let rzn = 0;
    for (let p = 0; p < n; p++) rzn += r[p] * z[p];
    const beta = rzn / rz;
    rz = rzn;
    for (let p = 0; p < n; p++) d[p] = z[p] + beta * d[p];
  }
  return c;
}

for (const id of ids) {
  const row = cases.axiCase(id);
  const grid = axi.makeAxiGrid({
    cellSizeM: row.cellSizeM,
    coreCellsR: row.grid.coreCellsR,
    coreCellsZ: row.grid.coreCellsZ,
    extentRM: row.grid.extentRM,
    extentZM: row.grid.extentZM,
  });
  const filled = axi.fillByCentre(grid, (r: number, z: number) => shapes.insideNominalBody(row.body, r, z));
  const physics = axi.axiPhysics(table.registeredConditions());
  const op = axi.assembleOperator(grid, filled, physics, row.arm, row.outer, cases.AXI_SIGMA_INFINITY);
  const n = op.n;
  const bNorm = norm(op.rhs);
  const t0 = performance.now();
  // Double-double field hi + lo by refinement.
  const hi = pcg(op, op.rhs, 3000, 1e-11);
  const lo = new Float64Array(n);
  const r = new Float64Array(n);
  const history: string[] = [];
  for (let step = 0; step < 6; step++) {
    ddResidual(op, hi, lo, r);
    history.push((norm(r) / bNorm).toExponential(2));
    const c = pcg(op, r, 3000, 1e-9);
    for (let p = 0; p < n; p++) {
      // (hi, lo) += c in double-double.
      const [s, e] = twoSum(hi[p], c[p]);
      const [s2, e2] = twoSum(s, e + lo[p]);
      hi[p] = s2;
      lo[p] = e2;
    }
  }
  ddResidual(op, hi, lo, r);
  const exactOfDd = norm(r) / bNorm;
  // Nearest doubles of the double-double solution.
  const rounded = new Float64Array(n);
  for (let p = 0; p < n; p++) rounded[p] = hi[p] + lo[p];
  ddResidual(op, rounded, null, r);
  const exactOfRounded = norm(r) / bNorm;
  // Where the residual of the rounded field sits.
  const regions: Record<string, number> = { core: 0, stretchedR: 0, stretchedZ: 0, both: 0 };
  let worst = 0;
  let worstAt = "";
  let backward = 0;
  for (let j = 0; j < grid.nz; j++)
    for (let i = 0; i < grid.nr; i++) {
      const p = i + grid.nr * j;
      const key = i < grid.coreCellsR ? (j < grid.coreCellsZ ? "core" : "stretchedZ") : j < grid.coreCellsZ ? "stretchedR" : "both";
      regions[key] += r[p] * r[p];
      if (Math.abs(r[p]) > worst) {
        worst = Math.abs(r[p]);
        worstAt = `(${i}, ${j})`;
      }
      // Componentwise backward error |r_p| / (|b_p| + sum_q |A_pq| |u_q|).
      let scale = Math.abs(op.rhs[p]) + Math.abs(op.diag[p] * rounded[p]);
      if (i > 0) scale += Math.abs(op.offW[p] * rounded[p - 1]);
      if (i + 1 < grid.nr) scale += Math.abs(op.offE[p] * rounded[p + 1]);
      if (j > 0) scale += Math.abs(op.offS[p] * rounded[p - grid.nr]);
      if (j + 1 < grid.nz) scale += Math.abs(op.offN[p] * rounded[p + grid.nr]);
      if (scale > 0) backward = Math.max(backward, Math.abs(r[p]) / scale);
    }
  const total = Object.values(regions).reduce((s, v) => s + v, 0);
  const share = Object.fromEntries(Object.entries(regions).map(([k, v]) => [k, (v / total).toFixed(3)]));
  // As float64 evaluates it (the solver's and the harness's arithmetic).
  const plain = new Float64Array(n);
  axi.residual(op, rounded, plain);
  const evaluated = norm(plain) / bNorm;
  // ||A||_2 on the empty cells (the unknowns; filled cells are decoupled identity rows) by power
  // iteration (A symmetric positive definite), for a normwise backward error.
  let v = new Float64Array(n);
  for (let p = 0; p < n; p++) v[p] = op.active[p] === 1 ? 1 : 0;
  const av = new Float64Array(n);
  let lambda = 0;
  for (let it = 0; it < 200; it++) {
    axi.applyOperator(op, v, av);
    const nv = norm(av);
    lambda = nv / norm(v);
    for (let p = 0; p < n; p++) v[p] = av[p] / nv;
  }
  const uNorm = norm(rounded);
  const normwiseAdmits = 1e-12 * (1 + (lambda * uNorm) / bNorm);
  // Largest axial and radial couplings, and where.
  let gz = 0;
  let gzAt = "";
  for (let j = 0; j < grid.nz; j++)
    for (let i = 0; i < grid.nr; i++) {
      const g = -op.offN[i + grid.nr * j];
      if (g > gz) {
        gz = g;
        gzAt = `(${i}, ${j})`;
      }
    }
  console.log(
    `${id} n=${n} (${grid.nr}x${grid.nz}, core ${grid.coreCellsR}x${grid.coreCellsZ}) refinement ${history.join(" -> ")} -> dd field ${exactOfDd.toExponential(2)}; ` +
      `NEAREST-DOUBLE field: exact ${exactOfRounded.toExponential(3)}, float64-evaluated ${evaluated.toExponential(3)}; ` +
      `componentwise backward error ${backward.toExponential(2)}; residual share ${JSON.stringify(share)}; worst row ${worstAt}; ` +
      `||A||_2 ${lambda.toExponential(2)}, ||u|| ${uNorm.toExponential(2)}, ||b|| ${bNorm.toExponential(2)}: ` +
      `"1e-12 (||b|| + ||A|| ||u||)" admits relative residual ${normwiseAdmits.toExponential(2)}; ` +
      `largest axial coupling ${gz.toExponential(2)} at ${gzAt}, largest crystal G ${Math.max(...op.crystalG).toExponential(2)}; ` +
      `${((performance.now() - t0) / 1000).toFixed(1)} s`,
  );
}

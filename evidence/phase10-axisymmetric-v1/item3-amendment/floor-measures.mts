// Scratch (not evidence, not registered): convergence measures an amendment of item 3 could use,
// read on (a) the solver's own published dev field (out/phase10-axisymmetric-dev/rows), (b) the
// nearest doubles of the exact solution of the same stored system (double-double refinement), and
// (c) a deliberately under-converged field (IC(0)-PCG stopped at 1e-9 relative residual), so a
// measure that admits (a) and (b) must still reject (c). Measures: the registered normwise
// relative residual in float64 (as the harness evaluates it), the componentwise (Oettli-Prager)
// backward error max |r_p| / (|b_p| + sum_q |A_pq| |u_q|), and the Jacobi-scaled relative residual
// ||D^-1 r|| / ||D^-1 b||, D = diag(A).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.argv[2];
const dir = process.argv[3];
const ids = process.argv.slice(4);
if (root === undefined || dir === undefined || ids.length === 0) throw new Error("usage: floor-measures.mts <worktree> <dev rows dir> <ids...>");
const axi = await import(pathToFileURL(root + "/solver-axi/src/index.ts").href);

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

function measures(op: Op, u: Float64Array): string {
  const n = op.n;
  const plain = new Float64Array(n);
  axi.residual(op, u, plain);
  const relative = norm(plain) / norm(op.rhs);
  let backward = 0;
  let scaledR = 0;
  let scaledB = 0;
  for (let j = 0; j < op.nz; j++)
    for (let i = 0; i < op.nr; i++) {
      const p = i + op.nr * j;
      if (op.active[p] !== 1) continue;
      let scale = Math.abs(op.rhs[p]) + Math.abs(op.diag[p] * u[p]);
      if (i > 0) scale += Math.abs(op.offW[p] * u[p - 1]);
      if (i + 1 < op.nr) scale += Math.abs(op.offE[p] * u[p + 1]);
      if (j > 0) scale += Math.abs(op.offS[p] * u[p - op.nr]);
      if (j + 1 < op.nz) scale += Math.abs(op.offN[p] * u[p + op.nr]);
      if (scale > 0) backward = Math.max(backward, Math.abs(plain[p]) / scale);
      scaledR += (plain[p] / op.diag[p]) ** 2;
      scaledB += (op.rhs[p] / op.diag[p]) ** 2;
    }
  return `relres ${relative.toExponential(2)}, componentwise ${backward.toExponential(2)}, Jacobi-scaled ${Math.sqrt(scaledR / scaledB).toExponential(2)}`;
}

for (const id of ids) {
  const row = JSON.parse(readFileSync(join(dir, `${id}.row.json`), "utf8"));
  const bytes = readFileSync(join(dir, `${id}.field.f64`));
  const arrays = new Map<string, Float64Array>();
  let offset = 0;
  for (const entry of row.field.layout) {
    const data = new Float64Array(entry.length);
    for (let k = 0; k < entry.length; k++) {
      data[k] = bytes.readDoubleLE(offset);
      offset += 8;
    }
    arrays.set(entry.name, data);
  }
  const nr = row.grid.nr;
  const nz = row.grid.nz;
  const diag = arrays.get("diag")!;
  const active = new Uint8Array(nr * nz);
  // Filled cells are the identity rows with a zero right side and no coupling.
  const filled = new Set<number>((row.filledCells as Array<[number, number]>).map(([i, j]) => i + nr * j));
  for (let p = 0; p < nr * nz; p++) active[p] = filled.has(p) ? 0 : 1;
  const op = {
    nr,
    nz,
    n: nr * nz,
    active,
    diag,
    offW: arrays.get("offW")!,
    offE: arrays.get("offE")!,
    offS: arrays.get("offS")!,
    offN: arrays.get("offN")!,
    rhs: arrays.get("rhs")!,
  };
  const solverField = arrays.get(row.kind === "growth" ? "u" : "uFromZero")!;
  const hi = pcg(op, op.rhs, 3000, 1e-11);
  const lo = new Float64Array(op.n);
  const r = new Float64Array(op.n);
  for (let step = 0; step < 4; step++) {
    ddResidual(op, hi, lo, r);
    const c = pcg(op, r, 3000, 1e-9);
    for (let p = 0; p < op.n; p++) {
      const [s, e] = twoSum(hi[p], c[p]);
      const [s2, e2] = twoSum(s, e + lo[p]);
      hi[p] = s2;
      lo[p] = e2;
    }
  }
  const nearest = new Float64Array(op.n);
  for (let p = 0; p < op.n; p++) nearest[p] = hi[p] + lo[p];
  const loose = pcg(op, op.rhs, 3000, 1e-9);
  console.log(`${id}: SOLVER FIELD ${measures(op, solverField)} | NEAREST DOUBLES ${measures(op, nearest)} | PCG AT 1e-9 ${measures(op, loose)}`);
}

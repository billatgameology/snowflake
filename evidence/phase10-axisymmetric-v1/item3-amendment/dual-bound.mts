// Scratch (not evidence, not registered): measures for a goal-oriented replacement of item 3's
// residual test. For A u = b with A a nonsingular M-matrix, b = -sigma_inf g (g the crystal
// conductances), the exact uptake error of a field uh is
//   U(uh) - U(u*) = (u* / sigma_inf)^T r,   r = b - A uh,
// and -sigma_inf <= u* <= 0, so |U(uh) - U(u*)| <= ||r||_1 (operator units, c_sat dropped).
// This script reads every dev row and, for the solver's field, the nearest doubles of the exact
// solution (double-double refinement) and PCG fields stopped at 1e-9, 1e-6 and 1e-3, prints:
//   l1     = ||r||_1 / U(uh), r evaluated in float64 as the solver does
//   l1x    = the same with r evaluated in double-double
//   ev     = gamma_6 * sum_p (|b_p| + sum_q |A_pq| |uh_q|) / U(uh), a bound on l1's evaluation error
//   est    = (uh / sigma_inf)^T r / U(uh), the first-order estimate of the uptake error
//   err    = (U(uh) - U(u*)) / U(u*), U(u*) from the double-double solution
//   bal    = (inflow - uptake) / uptake from the field, and its identity with sum(r)
// and checks err <= l1x (the derivation) on every field.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.argv[2];
const dir = process.argv[3];
const only = process.argv.slice(4);
if (root === undefined || dir === undefined) throw new Error("usage: dual-bound.mts <worktree> <rows dir> [ids...]");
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
function ddResidual(op: Op, hi: Float64Array, lo: Float64Array | null, out: Float64Array, outLo?: Float64Array): void {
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
      if (outLo !== undefined) outLo[p] = acc[1] - (out[p] - acc[0]);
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
// Compensated sum.
function ksum(values: Iterable<number>): number {
  let s = 0;
  let c = 0;
  for (const v of values) {
    const [t, e] = twoSum(s, v);
    s = t;
    c += e;
  }
  return s + c;
}
const GAMMA6 = (6 * 2 ** -53) / (1 - 6 * 2 ** -53);

let derivationFailures = 0;
let rhsMismatch = 0;
const files = readdirSync(dir).filter((f) => f.endsWith(".row.json")).sort();
for (const file of files) {
  const id = file.slice(0, -".row.json".length);
  if (only.length > 0 && !only.some((prefix) => id.startsWith(prefix))) continue;
  const row = JSON.parse(readFileSync(join(dir, file), "utf8"));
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
  const n = nr * nz;
  const sigma = row.conditions.sigmaInfinity as number;
  const active = new Uint8Array(n);
  const filled = new Set<number>((row.filledCells as Array<[number, number]>).map(([i, j]) => i + nr * j));
  for (let p = 0; p < n; p++) active[p] = filled.has(p) ? 0 : 1;
  const op = {
    nr,
    nz,
    n,
    active,
    diag: arrays.get("diag")!,
    offW: arrays.get("offW")!,
    offE: arrays.get("offE")!,
    offS: arrays.get("offS")!,
    offN: arrays.get("offN")!,
    rhs: arrays.get("rhs")!,
  };
  const crystalG = arrays.get("crystalG")!;
  const outerG = arrays.get("outerG")!;
  // b = -sigma_inf g on every row (identity rows: both zero), and the M-matrix sign pattern.
  let worstRhs = 0;
  let positiveOff = 0;
  let negativeRowSum = 0;
  for (let p = 0; p < n; p++) {
    const expected = -crystalG[p] * sigma;
    const scale = Math.max(Math.abs(expected), Math.abs(op.rhs[p]));
    if (scale > 0) worstRhs = Math.max(worstRhs, Math.abs(op.rhs[p] - expected) / scale);
    for (const a of [op.offW[p], op.offE[p], op.offS[p], op.offN[p]]) if (a > 0) positiveOff++;
    if (active[p] === 1) {
      const rowSum = op.diag[p] + op.offW[p] + op.offE[p] + op.offS[p] + op.offN[p];
      const expectedSum = crystalG[p] + outerG[p];
      if (Math.abs(rowSum - expectedSum) > 1e-12 * op.diag[p]) negativeRowSum++;
    }
  }
  if (worstRhs > 4e-16 || positiveOff > 0 || negativeRowSum > 0) rhsMismatch++;
  const kind = row.kind as string;
  const solverField = arrays.get(kind === "growth" ? "u" : "uFromZero")!;
  // Exact solution in double-double.
  const hi = pcg(op, op.rhs, 3000, 1e-11);
  const lo = new Float64Array(n);
  const rr = new Float64Array(n);
  for (let step = 0; step < 4; step++) {
    ddResidual(op, hi, lo, rr);
    const c = pcg(op, rr, 3000, 1e-9);
    for (let p = 0; p < n; p++) {
      const [s, e] = twoSum(hi[p], c[p]);
      const [s2, e2] = twoSum(s, e + lo[p]);
      hi[p] = s2;
      lo[p] = e2;
    }
  }
  const uptakeOf = (u: Float64Array, uLo: Float64Array | null) => {
    const terms: number[] = [];
    for (let p = 0; p < n; p++) {
      if (active[p] !== 1 || crystalG[p] === 0) continue;
      const pr1 = twoProd(crystalG[p], u[p]);
      terms.push(pr1[0], pr1[1]);
      if (uLo !== null) terms.push(crystalG[p] * uLo[p]);
      const pr2 = twoProd(crystalG[p], sigma);
      terms.push(pr2[0], pr2[1]);
    }
    return ksum(terms);
  };
  const exactUptake = uptakeOf(hi, lo);
  const nearest = new Float64Array(n);
  for (let p = 0; p < n; p++) nearest[p] = hi[p] + lo[p];
  const fields: Array<[string, Float64Array]> = [
    ["solver", solverField],
    ["nearest", nearest],
    ["pcg1e-9", pcg(op, op.rhs, 3000, 1e-9)],
    ["pcg1e-6", pcg(op, op.rhs, 3000, 1e-6)],
    ["pcg1e-3", pcg(op, op.rhs, 3000, 1e-3)],
  ];
  const parts: string[] = [];
  for (const [name, u] of fields) {
    const rf = new Float64Array(n);
    axi.residual(op, u, rf);
    const rx = new Float64Array(n);
    const rxLo = new Float64Array(n);
    ddResidual(op, u, null, rx, rxLo);
    const U = uptakeOf(u, null);
    let l1 = 0;
    let l1x = 0;
    let evalScale = 0;
    const estTerms: number[] = [];
    const sumR: number[] = [];
    for (let p = 0; p < n; p++) {
      l1 += Math.abs(rf[p]);
      l1x += Math.abs(rx[p]);
      let s = Math.abs(op.rhs[p]) + Math.abs(op.diag[p] * u[p]);
      if (p % nr > 0) s += Math.abs(op.offW[p] * u[p - 1]);
      if (p % nr + 1 < nr) s += Math.abs(op.offE[p] * u[p + 1]);
      if (p >= nr) s += Math.abs(op.offS[p] * u[p - nr]);
      if (p + nr < n) s += Math.abs(op.offN[p] * u[p + nr]);
      evalScale += s;
      estTerms.push((u[p] / sigma) * rx[p]);
      sumR.push(rx[p], rxLo[p]);
    }
    const inflow = ksum(Array.from(u, (v, p) => (active[p] === 1 ? -outerG[p] * v : 0)));
    const balance = (inflow - U) / U;
    const identity = (ksum(sumR) - (inflow - U)) / U;
    const err = (U - exactUptake) / exactUptake;
    const est = ksum(estTerms) / U;
    if (Math.abs(err) > (l1x / U) * (1 + 1e-6) + 1e-15) derivationFailures++;
    parts.push(
      `${name}: l1 ${(l1 / U).toExponential(2)} l1x ${(l1x / U).toExponential(2)} ev ${((GAMMA6 * evalScale) / U).toExponential(2)} est ${est.toExponential(2)} err ${err.toExponential(2)} bal ${balance.toExponential(2)} id ${identity.toExponential(1)}`,
    );
  }
  console.log(`${id} [rhs ${worstRhs.toExponential(1)}, posOff ${positiveOff}, rowSum ${negativeRowSum}] ${parts.join(" | ")}`);
}
console.log(`derivation failures (|err| > l1x): ${derivationFailures}; operators off the assumed structure: ${rhsMismatch}`);

// SCRATCH (numerics challenge): the layer-cycle component of L, D and R0 near the 8 s readout. Per run,
// a least-squares quadratic in t is fitted to the per-solve samples in [6, 8] s; the residuals (RMS and
// largest) measure how far a fixed-time readout can sit from the smooth trend because of where the
// readout falls in a layer's cycle. Usage: node phase-noise.mts runs/<id>.json ...
import { readFileSync } from "node:fs";

function quadFit(t: number[], y: number[]) {
  // Normal equations for y = a + b t + c t^2 (t centred).
  const n = t.length;
  const tm = t.reduce((s, x) => s + x, 0) / n;
  let S0 = 0, S1 = 0, S2 = 0, S3 = 0, S4 = 0, Y0 = 0, Y1 = 0, Y2 = 0;
  for (let k = 0; k < n; k++) {
    const x = (t[k] as number) - tm;
    const v = y[k] as number;
    S0 += 1; S1 += x; S2 += x * x; S3 += x * x * x; S4 += x * x * x * x;
    Y0 += v; Y1 += v * x; Y2 += v * x * x;
  }
  const det = (a: number[][]) => a[0]![0]! * (a[1]![1]! * a[2]![2]! - a[1]![2]! * a[2]![1]!) - a[0]![1]! * (a[1]![0]! * a[2]![2]! - a[1]![2]! * a[2]![0]!) + a[0]![2]! * (a[1]![0]! * a[2]![1]! - a[1]![1]! * a[2]![0]!);
  const M = [[S0, S1, S2], [S1, S2, S3], [S2, S3, S4]];
  const D = det(M);
  const col = (k: number, v: number[]) => M.map((row, i) => row.map((x, j) => (j === k ? v[i]! : x)));
  const rhs = [Y0, Y1, Y2];
  const a = det(col(0, rhs)) / D, b = det(col(1, rhs)) / D, c = det(col(2, rhs)) / D;
  return (x: number) => a + b * (x - tm) + c * (x - tm) * (x - tm);
}

for (const path of process.argv.slice(2)) {
  const r = JSON.parse(readFileSync(path, "utf8"));
  const s = (r.samples as number[][]).filter((x) => (x[0] as number) >= 6 && (x[0] as number) <= 8);
  const t = s.map((x) => x[0] as number);
  const parts: string[] = [];
  for (const [name, k] of [["L", 1], ["D", 3], ["R0", 4]] as const) {
    const y = s.map((x) => x[k] as number);
    const f = quadFit(t, y);
    let ss = 0;
    let mx = 0;
    for (let i = 0; i < t.length; i++) {
      const e = (y[i] as number) - f(t[i] as number);
      ss += e * e;
      mx = Math.max(mx, Math.abs(e));
    }
    const final = name === "L" ? r.t8.L : name === "D" ? r.t8.D : r.t8.R0;
    const e8 = final - f(8);
    parts.push(`${name}: rms ${Math.sqrt(ss / t.length).toFixed(4)} um, max ${mx.toFixed(4)} um, 8 s readout off the trend by ${e8.toFixed(4)} um (${((100 * e8) / final).toFixed(2)}%)`);
  }
  console.log(`${path.split(/[\\/]/).pop()} (h ${r.h} um, ${s.length} samples in 6-8 s): ${parts.join("; ")}`);
}

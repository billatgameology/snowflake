// Skeptic scratch (reviewer): V3 cylinder in a Dirichlet shell, the registered discretization reduced
// to 1D (no z variation). Cells of size 1 (h), crystal radius a = 16, core 24 uniform cells, then the
// fewest cells at ratio 1.1 to reach b, ratio lowered so the last edge lands on b. Per unit length,
// D * c_sat * sigma_inf = 1, flux reference 2 pi / (ln(b/a) + kin/a).

function stretched(core, extent, ratio) {
  const span = extent - core;
  let n = 0, sum = 0, s = 1;
  while (sum < span) { n++; s *= ratio; sum += s; }
  // solve sum_{k=1..n} q^k = span for q by bisection
  let lo = 0.5, hi = ratio;
  for (let it = 0; it < 200; it++) {
    const q = (lo + hi) / 2;
    let t = 0, p = 1;
    for (let k = 1; k <= n; k++) { p *= q; t += p; }
    if (t < span) lo = q; else hi = q;
  }
  const q = (lo + hi) / 2;
  const edges = [];
  for (let i = 0; i <= core; i++) edges.push(i);
  let p = 1;
  for (let k = 1; k <= n; k++) { p *= q; edges.push(edges[edges.length - 1] + p); }
  edges[edges.length - 1] = extent;
  return { edges, q, n };
}

function solveCylinder(a, b, kin) {
  const { edges, q, n } = stretched(24, b, 1.1);
  // vapor cells from index a .. end
  const first = a;
  const m = edges.length - 1 - first;
  const rc = [];
  for (let i = first; i < edges.length - 1; i++) rc.push(0.5 * (edges[i] + edges[i + 1]));
  // tridiagonal system in u = sigma - 1
  const lower = new Float64Array(m), diag = new Float64Array(m), upper = new Float64Array(m), rhs = new Float64Array(m);
  // crystal face at r = a
  const Gc = (2 * Math.PI * a) / (0.5 + kin);
  diag[0] += Gc; rhs[0] += -Gc;
  for (let k = 0; k + 1 < m; k++) {
    const rf = edges[first + k + 1];
    const G = (2 * Math.PI * rf) / (rc[k + 1] - rc[k]);
    diag[k] += G; diag[k + 1] += G; upper[k] = -G; lower[k + 1] = -G;
  }
  const last = m - 1;
  const Gout = (2 * Math.PI * b) / (b - rc[last]);
  diag[last] += Gout;
  // Thomas
  const cp = new Float64Array(m), dp = new Float64Array(m);
  cp[0] = upper[0] / diag[0]; dp[0] = rhs[0] / diag[0];
  for (let i = 1; i < m; i++) {
    const den = diag[i] - lower[i] * cp[i - 1];
    cp[i] = upper[i] / den; dp[i] = (rhs[i] - lower[i] * dp[i - 1]) / den;
  }
  const u = new Float64Array(m);
  u[m - 1] = dp[m - 1];
  for (let i = m - 2; i >= 0; i--) u[i] = dp[i] - cp[i] * u[i + 1];
  const uptake = Gc * (u[0] + 1);
  const inflow = Gout * (0 - u[last]);
  const ref = (2 * Math.PI) / (Math.log(b / a) + kin / a);
  // exact profile sigma(r) = s + (1 - s) ln(r/a)/ln(b/a), s = surface value
  const s = (kin / a) / (Math.log(b / a) + kin / a);
  let worstRelLocal = 0, worstAbs = 0, whereRel = 0;
  for (let k = 0; k < m; k++) {
    const exact = s + (1 - s) * Math.log(rc[k] / a) / Math.log(b / a);
    const num = 1 + u[k];
    const rel = Math.abs(num / exact - 1);
    const abs = Math.abs(num - exact);
    if (rel > worstRelLocal) { worstRelLocal = rel; whereRel = rc[k]; }
    worstAbs = Math.max(worstAbs, abs);
  }
  return { err: uptake / ref - 1, bal: (inflow - uptake) / uptake, q, n, worstRelLocal, whereRel, worstAbs, cells: m };
}

const X0_CELLS_A1 = 0.14544635808573214 / 0.35;
for (const bOverA of [2, 10]) {
  for (const [label, kin] of [["pa", 0], ["a1", X0_CELLS_A1], ["a0p01", X0_CELLS_A1 / 0.01]]) {
    const r = solveCylinder(16, 16 * bOverA, kin);
    console.log(`cyl b/a ${bOverA} ${label}: err ${(r.err * 100).toFixed(4)}%  stretch q ${r.q.toFixed(4)} n ${r.n}  profile worst |rel to local sigma| ${(r.worstRelLocal * 100).toFixed(3)}% at r=${r.whereRel.toFixed(2)}  worst |abs|/sigma_inf ${r.worstAbs.toExponential(2)}`);
  }
}

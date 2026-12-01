// Skeptic scratch (reviewer): V2 discs and spheroids, and check 4 (far 1/rho fit), on the author's
// prototype discretization (axiproto.mjs, unchanged). Perfect absorbers, monopole at 200 R_c.
import { makeGrid, assemble, solvePCG, totals, fillByCentre, filledVolume } from "./axiproto.mjs";

function oblateC(eq, pol) { const e = Math.sqrt(1 - (pol * pol) / (eq * eq)); return (eq * e) / Math.asin(e); }
function prolateC(eq, pol) { const f = Math.sqrt(pol * pol - eq * eq); return f / Math.log((pol + f) / eq); }

function solveBody(coreR, coreZ, extent, inside, Rc) {
  const grid = makeGrid({ coreR, coreZ, extent, ratio: 1.1 });
  const filled = fillByCentre(grid, inside);
  const mat = assemble(grid, filled, { kinetic: 0, areaFactor: null, outer: { side: "monopole", top: "monopole" } });
  const sol = solvePCG(mat, null, { relTol: 1e-12, maxIter: 20000 });
  const { uptake, inflow } = totals(mat, sol.x);
  const C = uptake / (2 * Math.PI);
  // check 4: least-squares q in -u = q/rho over cell centres with 20 Rc <= rho <= 100 Rc
  let num = 0, den = 0, count = 0, worstPoint = 0;
  for (let j = 0; j < mat.nz; j++) {
    for (let i = 0; i < mat.nr; i++) {
      const p = i + mat.nr * j;
      if (filled[p]) continue;
      const rho = Math.hypot(mat.rc[i], mat.zc[j]);
      if (rho < 20 * Rc || rho > 100 * Rc) continue;
      const mu = 1 - sol.x[p]; // -u with sigma_inf = 1
      num += mu / rho; den += 1 / (rho * rho); count++;
      worstPoint = Math.max(worstPoint, Math.abs((mu * rho) / C - 1));
    }
  }
  const q = num / den;
  return { C, vol: filledVolume(grid, filled), cells: grid.nr * grid.nz, its: sol.iterations, bal: (inflow - uptake) / uptake, qOverC: q / C, count, worstPoint };
}

const pct = (x) => `${(x * 100).toFixed(3)}%`;
// discs, t/a = 0.1 (half-thickness 1, 2, 4 at a = 20, 40, 80), and t/a = 0.01 at a = 200
const discs = [[20, 1, 0.689476], [40, 2, 0.689476], [80, 4, 0.689476], [200, 1, 0.6441727]];
let prev = null;
for (const [a, half, ref] of discs) {
  const margin = Math.max(4, Math.ceil(a / 2));
  const r = solveBody(a + margin, half + margin, 200 * a, (rr, zz) => rr < a && zz < half, a);
  const err = r.C / (ref * a) - 1;
  console.log(`disc a ${a} t/2 ${half}: C/a ${(r.C / a).toFixed(6)} err ${pct(err)} ${prev !== null && ref === 0.689476 ? "ratio to previous " + (prev / err).toFixed(2) : ""}  check4 q/C-1 ${pct(r.qOverC - 1)} (n ${r.count}, worst point ${pct(r.worstPoint)})  cells ${r.cells} its ${r.its}`);
  prev = err;
}
// spheroids, short semi-axis s, 4:1, reference scaled to the filled volume
for (const s of [8, 16, 32]) {
  for (const kind of ["oblate", "prolate"]) {
    const eq = kind === "oblate" ? 4 * s : s;
    const pol = kind === "oblate" ? s : 4 * s;
    const Rc = 4 * s;
    const margin = Math.max(4, Math.ceil(Rc / 2));
    const r = solveBody(eq + margin, pol + margin, 200 * Rc, (rr, zz) => (rr / eq) ** 2 + (zz / pol) ** 2 <= 1, Rc);
    const nominalVol = (4 / 3) * Math.PI * eq * eq * pol;
    const k = Math.cbrt(r.vol / nominalVol);
    const nominalC = kind === "oblate" ? oblateC(eq, pol) : prolateC(eq, pol);
    const ref = nominalC * k;
    console.log(`${kind} ${eq}:${pol}: err vs scaled ${pct(r.C / ref - 1)}  vs nominal ${pct(r.C / nominalC - 1)}  volume ratio ${(r.vol / nominalVol).toFixed(4)}  check4 q/C-1 ${pct(r.qOverC - 1)} (worst point ${pct(r.worstPoint)})  cells ${r.cells} its ${r.its} bal ${r.bal.toExponential(1)}`);
  }
}
// sphere 16 absorber, check 4
{
  const R = 16;
  const r = solveBody(R + 8, R + 8, 200 * R, (rr, zz) => rr * rr + zz * zz <= R * R, R);
  const Req = Math.cbrt((3 * r.vol) / (4 * Math.PI));
  console.log(`sphere 16 PA: err vs Req ${pct(r.C / Req - 1)}  check4 q/C-1 ${pct(r.qOverC - 1)} (worst point ${pct(r.worstPoint)})`);
}

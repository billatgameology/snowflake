// Scratch: growing sphere with exact event stepping on the prototype discretization. Not project code.
// Time unit: h^2 * C_ICE / (D * c_sat * sigma_inf). Free-space reference t' = (R^2 - R0^2)/2 + kin (R - R0).
import { makeGrid, assemble, solvePCG, fillByCentre, filledVolume, areaFactors } from "./axiproto.mjs";

const X0_UM = 0.14545;
const [cellsArg, growArg, closureArg, coefArg, ratioArg, hArg] = process.argv.slice(2);
const R0 = Number(cellsArg ?? 16);
const growFactor = Number(growArg ?? 1.5);
const closure = closureArg ?? "face"; // face | fill | centre
const coefs = (coefArg ?? "1,0.1,0.01").split(",");
const ratio = Number(ratioArg ?? 1.1);
const H_UM = Number(hArg ?? 5.6 / 16); // cell size in um

for (const coef of coefs) {
  const alphaHKValue = Number(coef);
  const kin = X0_UM / alphaHKValue / H_UM;
  const Rmax = Math.ceil(R0 * growFactor) + 3;
  const core = Rmax + Math.max(4, Math.ceil(0.5 * Rmax));
  const grid = makeGrid({ coreR: core, coreZ: core, extent: 200 * Rmax, ratio });
  const { nr, nz, re, ze } = grid;
  const filled = fillByCentre(grid, (r, z) => r * r + z * z <= R0 * R0);
  const vol = new Float64Array(nr * nz);
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nr; i++) vol[i + nr * j] = 2 * Math.PI * (re[i + 1] ** 2 - re[i] ** 2) * (ze[j + 1] - ze[j]);
  const fill = new Float64Array(nr * nz);
  let filledVol = filledVolume(grid, filled);
  const Rstart = Math.cbrt((3 * filledVol) / (4 * Math.PI));
  const Rtarget = Rstart * growFactor;
  let t = 0;
  let x = null;
  let events = 0;
  let iterations = 0;
  let maxSolveIts = 0;
  const t0 = Date.now();
  let result = null;
  let partialAtEnd = 0;
  while (!result) {
    const factor = areaFactors(grid, filled, "centroid", 3).f;
    const dFace = closure === "face" ? () => 0.5 : closure === "centre" ? () => 0 : (p) => Math.max(0, 0.5 - fill[p]);
    const mat = assemble(grid, filled, { kinetic: kin, areaFactor: factor, outer: { side: "monopole", top: "monopole" }, dFace });
    const sol = solvePCG(mat, x, { relTol: 1e-11, maxIter: 5000 });
    if (!(sol.relResidual <= 1e-11)) throw new Error(`no convergence at event ${events}`);
    x = sol.x;
    iterations += sol.iterations;
    maxSolveIts = Math.max(maxSolveIts, sol.iterations);
    let total = 0;
    let dtMin = Infinity;
    const rate = new Float64Array(mat.n);
    for (let p = 0; p < mat.n; p++) {
      if (filled[p] || mat.crystal[p] === 0) continue;
      const u = 2 * mat.crystal[p] * Math.max(0, x[p]);
      rate[p] = u;
      total += u;
      if (u <= 0) continue;
      const dt = ((1 - fill[p]) * vol[p]) / u;
      if (dt < dtMin) dtMin = dt;
    }
    let partial = 0;
    for (let p = 0; p < mat.n; p++) partial += fill[p] * vol[p];
    const massNow = filledVol + partial;
    const massTarget = (4 / 3) * Math.PI * Rtarget ** 3;
    if (massNow + total * dtMin >= massTarget) {
      const tHit = t + (massTarget - massNow) / total;
      const ref = (Rtarget ** 2 - Rstart ** 2) / 2 + kin * (Rtarget - Rstart);
      result = { tHit, ref, err: tHit / ref - 1 };
      partialAtEnd = partial;
      break;
    }
    t += dtMin;
    for (let p = 0; p < mat.n; p++) {
      if (rate[p] <= 0) continue;
      fill[p] += (rate[p] * dtMin) / vol[p];
      if (fill[p] >= 1 - 1e-12) {
        filled[p] = 1;
        filledVol += vol[p];
        fill[p] = 0;
        x[p] = 0;
      }
    }
    events++;
  }
  // shape diagnostics: polar and equatorial extents of the filled body, enclosed empty cells
  let polar = 0, equatorial = 0;
  for (let j = 0; j < nz; j++) if (filled[0 + nr * j]) polar = ze[j + 1];
  for (let i = 0; i < nr; i++) if (filled[i]) equatorial = re[i + 1];
  // flood fill from the outer boundary through empty cells
  const reach = new Uint8Array(nr * nz);
  const stack = [];
  for (let i = 0; i < nr; i++) { const p = i + nr * (nz - 1); if (!filled[p]) { reach[p] = 1; stack.push(p); } }
  while (stack.length) {
    const p = stack.pop();
    const i = p % nr, j = (p - i) / nr;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= nr || b >= nz) continue;
      const q = a + nr * b;
      if (!filled[q] && !reach[q]) { reach[q] = 1; stack.push(q); }
    }
  }
  let enclosed = 0;
  for (let p = 0; p < nr * nz; p++) if (!filled[p] && !reach[p]) enclosed++;
  const deltaPartial = partialAtEnd / (4 * Math.PI * Rtarget ** 2);
  console.log(
    `R0=${R0} x${growFactor} ${closure} a=${coef} kin=${kin.toFixed(2)}: err ${(result.err * 100).toFixed(2)}%  polar/equatorial ${(polar / equatorial).toFixed(3)} enclosed ${enclosed}  partial-layer ${deltaPartial.toFixed(3)} cells  events ${events} its/event ${(iterations / Math.max(1, events)).toFixed(0)} max ${maxSolveIts}  ${((Date.now() - t0) / 1000).toFixed(1)} s`,
  );
}

// Scratch prototype of the registered axisymmetric finite-volume discretization, for cost and
// error estimates only. Not project code. Units: lengths in core cells (h = 1), D * c_sat = 1,
// far-field supersaturation 1. Mirror plane at z = 0, axis at r = 0.

export function stretchedEdges(core, extent, ratio) {
  const edges = [];
  for (let i = 0; i <= core; i++) edges.push(i);
  let size = 1;
  while (edges[edges.length - 1] < extent) {
    size *= ratio;
    edges.push(edges[edges.length - 1] + size);
  }
  return Float64Array.from(edges);
}

// grid: { re, ze, nr, nz, coreR, coreZ }
export function makeGrid({ coreR, coreZ, extent, ratio }) {
  const re = stretchedEdges(coreR, extent, ratio);
  const ze = stretchedEdges(coreZ, extent, ratio);
  return { re, ze, nr: re.length - 1, nz: ze.length - 1, coreR, coreZ };
}

// filled: Uint8Array over nr*nz (index i + nr*j), only core cells may be filled.
// options: { kinetic: X0/alphaHK in cells (0 = perfect absorber), areaFactor: Float64Array per cell or null,
//            outer: { side: 'monopole'|'dirichlet'|'noflux', top: ... }, dFace: function(cellIndex) -> distance }
export function assemble(grid, filled, options) {
  const { re, ze, nr, nz } = grid;
  const n = nr * nz;
  const diag = new Float64Array(n);
  const west = new Float64Array(n); // coupling to i-1 (positive conductance)
  const south = new Float64Array(n); // coupling to j-1
  const rhs = new Float64Array(n);
  const crystal = new Float64Array(n); // crystal conductance per cell
  const outerG = new Float64Array(n);
  const rc = new Float64Array(nr);
  const zc = new Float64Array(nz);
  for (let i = 0; i < nr; i++) rc[i] = 0.5 * (re[i] + re[i + 1]);
  for (let j = 0; j < nz; j++) zc[j] = 0.5 * (ze[j] + ze[j + 1]);
  const kin = options.kinetic ?? 0;
  const dFace = options.dFace ?? (() => 0.5);
  const factor = options.areaFactor;
  const crystalFace = (p, area) => {
    const f = factor ? factor[p] : 1;
    return area / (dFace(p) + f * kin);
  };
  for (let j = 0; j < nz; j++) {
    const dz = ze[j + 1] - ze[j];
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      if (filled[p]) {
        diag[p] = 1;
        continue;
      }
      const areaZ = Math.PI * (re[i + 1] * re[i + 1] - re[i] * re[i]);
      // west face at re[i]
      if (i > 0) {
        const area = 2 * Math.PI * re[i] * dz;
        const q = p - 1;
        if (filled[q]) {
          const g = crystalFace(p, area);
          crystal[p] += g;
          diag[p] += g;
        } else {
          const g = area / (rc[i] - rc[i - 1]);
          west[p] = g;
          diag[p] += g;
          diag[q] += g;
        }
      }
      // south face at ze[j]
      if (j > 0) {
        const q = p - nr;
        if (filled[q]) {
          const g = crystalFace(p, areaZ);
          crystal[p] += g;
          diag[p] += g;
        } else {
          const g = areaZ / (zc[j] - zc[j - 1]);
          south[p] = g;
          diag[p] += g;
          diag[q] += g;
        }
      }
      // east neighbour filled (crystal face on the east side of p)
      if (i + 1 < nr && filled[p + 1]) {
        const area = 2 * Math.PI * re[i + 1] * dz;
        const g = crystalFace(p, area);
        crystal[p] += g;
        diag[p] += g;
      }
      if (j + 1 < nz && filled[p + nr]) {
        const g = crystalFace(p, areaZ);
        crystal[p] += g;
        diag[p] += g;
      }
      // outer faces
      if (i === nr - 1) {
        const R = re[nr];
        const area = 2 * Math.PI * R * dz;
        const halfCell = R - rc[i];
        const kind = options.outer.side;
        let g = 0;
        if (kind === "monopole") {
          const rho2 = R * R + zc[j] * zc[j];
          g = area / (halfCell + rho2 / R);
        } else if (kind === "dirichlet") g = area / halfCell;
        outerG[p] += g;
        diag[p] += g;
        rhs[p] += g;
      }
      if (j === nz - 1) {
        const Z = ze[nz];
        const halfCell = Z - zc[j];
        const kind = options.outer.top;
        let g = 0;
        if (kind === "monopole") {
          const rho2 = rc[i] * rc[i] + Z * Z;
          g = areaZ / (halfCell + rho2 / Z);
        } else if (kind === "dirichlet") g = areaZ / halfCell;
        outerG[p] += g;
        diag[p] += g;
        rhs[p] += g;
      }
    }
  }
  return { n, nr, nz, diag, west, south, rhs, crystal, outerG, filled, rc, zc };
}

function applyA(m, x, y) {
  const { n, nr, diag, west, south } = m;
  for (let p = 0; p < n; p++) y[p] = diag[p] * x[p];
  for (let p = 0; p < n; p++) {
    const w = west[p];
    if (w !== 0) {
      y[p] -= w * x[p - 1];
      y[p - 1] -= w * x[p];
    }
    const s = south[p];
    if (s !== 0) {
      y[p] -= s * x[p - nr];
      y[p - nr] -= s * x[p];
    }
  }
}

// IC(0) / D-ILU for the five-point matrix: M = (D + L) D^-1 (D + L^T)
function factor(m) {
  const { n, nr, diag, west, south } = m;
  const d = new Float64Array(n);
  for (let p = 0; p < n; p++) {
    let v = diag[p];
    if (west[p] !== 0) v -= (west[p] * west[p]) / d[p - 1];
    if (south[p] !== 0) v -= (south[p] * south[p]) / d[p - nr];
    d[p] = v;
  }
  return d;
}

function precondition(m, d, r, z) {
  const { n, nr, west, south } = m;
  // forward: (D + L) y = r, L has -west, -south
  for (let p = 0; p < n; p++) {
    let v = r[p];
    if (west[p] !== 0) v += west[p] * z[p - 1];
    if (south[p] !== 0) v += south[p] * z[p - nr];
    z[p] = v / d[p];
  }
  // scale by D: z := D z ; backward: (D + L^T) x = D y
  for (let p = 0; p < n; p++) z[p] *= d[p];
  for (let p = n - 1; p >= 0; p--) {
    let v = z[p];
    if (p + 1 < n && west[p + 1] !== 0) v += west[p + 1] * z[p + 1];
    if (p + nr < n && south[p + nr] !== 0) v += south[p + nr] * z[p + nr];
    z[p] = v / d[p];
  }
}

export function solvePCG(m, x0, { relTol = 1e-12, maxIter = 100000 } = {}) {
  const { n, rhs, filled } = m;
  const d = factor(m);
  const x = x0 ? Float64Array.from(x0) : new Float64Array(n);
  for (let p = 0; p < n; p++) if (filled[p]) x[p] = 0;
  const r = new Float64Array(n);
  const z = new Float64Array(n);
  const pdir = new Float64Array(n);
  const q = new Float64Array(n);
  applyA(m, x, q);
  for (let p = 0; p < n; p++) r[p] = filled[p] ? 0 : rhs[p] - q[p];
  let bnorm = 0;
  for (let p = 0; p < n; p++) bnorm += rhs[p] * rhs[p];
  bnorm = Math.sqrt(bnorm);
  precondition(m, d, r, z);
  pdir.set(z);
  let rz = 0;
  for (let p = 0; p < n; p++) rz += r[p] * z[p];
  let iter = 0;
  let rnorm = 0;
  for (; iter < maxIter; iter++) {
    rnorm = 0;
    for (let p = 0; p < n; p++) rnorm += r[p] * r[p];
    rnorm = Math.sqrt(rnorm);
    if (rnorm <= relTol * bnorm) break;
    applyA(m, pdir, q);
    let pq = 0;
    for (let p = 0; p < n; p++) pq += pdir[p] * q[p];
    const stepLength = rz / pq;
    for (let p = 0; p < n; p++) {
      x[p] += stepLength * pdir[p];
      r[p] -= stepLength * q[p];
    }
    precondition(m, d, r, z);
    let rzNew = 0;
    for (let p = 0; p < n; p++) rzNew += r[p] * z[p];
    const directionWeight = rzNew / rz;
    rz = rzNew;
    for (let p = 0; p < n; p++) pdir[p] = z[p] + directionWeight * pdir[p];
  }
  return { x, iterations: iter, relResidual: rnorm / bnorm };
}

export function totals(m, x) {
  let uptake = 0;
  let inflow = 0;
  for (let p = 0; p < m.n; p++) {
    if (m.filled[p]) continue;
    uptake += m.crystal[p] * x[p];
    inflow += m.outerG[p] * (1 - x[p]);
  }
  return { uptake, inflow };
}

// ---------- shapes ----------
export function fillByCentre(grid, inside) {
  const { nr, nz, re, ze } = grid;
  const filled = new Uint8Array(nr * nz);
  for (let j = 0; j < grid.coreZ; j++) {
    for (let i = 0; i < grid.coreR; i++) {
      const r = 0.5 * (re[i] + re[i + 1]);
      const z = 0.5 * (ze[j] + ze[j + 1]);
      if (inside(r, z)) filled[i + nr * j] = 1;
    }
  }
  return filled;
}

export function filledVolume(grid, filled) {
  const { nr, nz, re, ze } = grid;
  let v = 0;
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nr; i++)
      if (filled[i + nr * j]) v += Math.PI * (re[i + 1] ** 2 - re[i] ** 2) * (ze[j + 1] - ze[j]);
  return 2 * v; // both halves
}

// ---------- normals for the area factor ----------
// occupancy with reflection at the axis (i -> -1-i) and the mirror plane (j -> -1-j)
function occ(grid, filled, i, j) {
  if (i < 0) i = -1 - i;
  if (j < 0) j = -1 - j;
  if (i >= grid.nr || j >= grid.nz) return 0;
  return filled[i + grid.nr * j];
}

// method: 'centroid' (vector from the centroid of filled cells in a disc window of radius w to the cell),
//         'gradient' (central difference of the box-filtered occupancy)
export function areaFactors(grid, filled, method, w) {
  const { nr, nz } = grid;
  const f = new Float64Array(nr * nz).fill(1);
  const normals = new Float64Array(2 * nr * nz);
  for (let j = 0; j < grid.coreZ + 1 && j < nz; j++) {
    for (let i = 0; i < grid.coreR + 1 && i < nr; i++) {
      const p = i + nr * j;
      if (filled[p]) continue;
      const faceNbr = occ(grid, filled, i - 1, j) || occ(grid, filled, i + 1, j) || occ(grid, filled, i, j - 1) || occ(grid, filled, i, j + 1);
      if (!faceNbr) continue;
      let nrv = 0;
      let nzv = 0;
      if (method === "centroid") {
        let sr = 0, sz = 0, cnt = 0;
        for (let dj = -w; dj <= w; dj++)
          for (let di = -w; di <= w; di++) {
            if (di * di + dj * dj > w * w + 1e-9) continue;
            if (occ(grid, filled, i + di, j + dj)) {
              sr += di;
              sz += dj;
              cnt++;
            }
          }
        nrv = -sr / cnt;
        nzv = -sz / cnt;
      } else if (method === "square") {
        // first moment of occupancy over a square (2w+1)^2 window
        let sr = 0, sz = 0;
        for (let dj = -w; dj <= w; dj++)
          for (let di = -w; di <= w; di++) {
            const o = occ(grid, filled, i + di, j + dj);
            sr += o * di;
            sz += o * dj;
          }
        nrv = -sr;
        nzv = -sz;
      } else {
        // Youngs 3x3 weights
        const c = [1, 2, 1];
        let gr = 0, gz = 0;
        for (let k = -1; k <= 1; k++) {
          gr += c[k + 1] * (occ(grid, filled, i + 1, j + k) - occ(grid, filled, i - 1, j + k));
          gz += c[k + 1] * (occ(grid, filled, i + k, j + 1) - occ(grid, filled, i + k, j - 1));
        }
        nrv = -gr;
        nzv = -gz;
      }
      const len = Math.hypot(nrv, nzv);
      if (len === 0) continue;
      nrv /= len;
      nzv /= len;
      normals[2 * p] = nrv;
      normals[2 * p + 1] = nzv;
      f[p] = Math.abs(nrv) + Math.abs(nzv);
    }
  }
  return { f, normals };
}

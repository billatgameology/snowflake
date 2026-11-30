// DESIGN PROBE, NOT THE ORACLE AND NOT EVIDENCE ABOUT IT (proposed decision 0064). A flat facet
// that MOVES through many fill cycles, in a standalone copy of the oracle's two-pass smoother.
// It separates one question from everything else: where should the kinetic condition sit, at
// the centre of the first vapor row or on the face of the last ice row?
//
// Lattice side. A periodic patch whose field depends only on the distance from the facet, with
// the far value held on a plane that stays put. For each row in turn the field is relaxed with
// the facet where it is, the row's fill time is read from the converged boundary value, and the
// facet moves out one row. The field never sees the fill fraction, as in the oracle.
//
// Reference side. A sharp planar surface in the same quasi-static problem:
//   v(z) = alphaHK * vKin * sigmaInfinity / (1 + alphaHK * (L - z) / X_0),
// with z the true surface position. A boundary row that is a fraction f full has its surface a
// fraction f of a row beyond the attached face, so the surface starts each row ON the attached
// face. The time to cross each row is integrated numerically (no closed form is used).
//
// Reported: lattice time over reference time to advance the same rows, per row and in total.
// Non-transferable: this copy, these settings.
//
// Usage: node probe-moving-facet.ts <repoRoot> <outJson>
import { writeFileSync } from "node:fs";

const [root, outJson] = process.argv.slice(2);
const core = await import(`file:///${root}/core/src/index.ts`);

const SIGMA_INF = 0.01;
const DX_M = 0.35e-6;
const SQRT3 = Math.sqrt(3);
const BOND_Z = 3 / 14;
const FAR_ROW = 25; // the far plane is the row of cells this many rows above the first ice row
const ROWS_GROWN = 12;
const WIDTH = 4;
const x0M = core.kineticLength(-15, 101325);
const ratio = DX_M / x0M; // cell spacing over kinetic length

type Facet = "basal" | "prism";
interface Closure {
  name: string;
  kind: "aggregate" | "balance";
  /** Facet area per boundary cell in basal-face units; also the fill credit. */
  area: (facet: Facet) => number;
  /** True when the kinetic condition sits on the cell face: half a row of diffusion in series. */
  onFace: boolean;
}
const facetArea = (facet: Facet): number => (facet === "prism" ? 2 / SQRT3 : 1);
const CLOSURES: Closure[] = [
  { name: "aggregate-v6", kind: "aggregate", area: () => 1, onFace: false },
  { name: "balance-unit", kind: "balance", area: () => 1, onFace: false },
  { name: "balance-facet", kind: "balance", area: facetArea, onFace: false },
  { name: "balance-facet-face", kind: "balance", area: facetArea, onFace: true },
];

/** Converged boundary value with the ice filling rows 0..iceRows-1 and the far plane at FAR_ROW. */
function boundaryValue(facet: Facet, closure: Closure, alphaHKConstant: number, iceRows: number): number {
  const ni = WIDTH;
  const nj = facet === "prism" ? FAR_ROW + 1 : WIDTH;
  const nk = facet === "basal" ? FAR_ROW + 1 : 3;
  const index = (i: number, j: number, k: number): number => (k * nj + j) * ni + i;
  const depth = (j: number, k: number): number => (facet === "prism" ? j : k);
  const total = ni * nj * nk;
  const blocked = new Uint8Array(total);
  let src = new Float64Array(total).fill(SIGMA_INF);
  let dst = new Float64Array(total);
  const out1 = new Float64Array(total);
  for (let k = 0; k < nk; k++) {
    for (let j = 0; j < nj; j++) {
      for (let i = 0; i < ni; i++) {
        if (depth(j, k) < iceRows) {
          blocked[index(i, j, k)] = 1;
          src[index(i, j, k)] = 0;
        }
      }
    }
  }
  const wrap = (value: number, size: number): number => ((value % size) + size) % size;
  const at = (field: Float64Array, own: number, i: number, j: number, k: number): number => {
    if (facet === "prism") {
      if (j < 0 || j >= nj) return own;
      k = wrap(k, nk);
    } else {
      if (k < 0 || k >= nk) return own;
      j = wrap(j, nj);
    }
    const x = index(wrap(i, ni), j, k);
    return blocked[x] === 1 ? own : field[x];
  };
  const area = closure.area(facet);
  const half = facet === "prism" ? SQRT3 / 4 : 0.5;
  const coefficient = closure.onFace ? alphaHKConstant / (1 + half * alphaHKConstant * ratio) : alphaHKConstant;
  let value = 0;
  for (let sweep = 0; sweep < 400_000; sweep++) {
    for (let k = 0; k < nk; k++) {
      for (let j = 0; j < nj; j++) {
        for (let i = 0; i < ni; i++) {
          const x = index(i, j, k);
          if (blocked[x] === 1) {
            out1[x] = 0;
            continue;
          }
          const own = src[x];
          out1[x] =
            (own +
              at(src, own, i + 1, j, k) +
              at(src, own, i - 1, j, k) +
              at(src, own, i, j + 1, k) +
              at(src, own, i, j - 1, k) +
              at(src, own, i + 1, j - 1, k) +
              at(src, own, i - 1, j + 1, k)) /
            7;
        }
      }
    }
    for (let k = 0; k < nk; k++) {
      for (let j = 0; j < nj; j++) {
        for (let i = 0; i < ni; i++) {
          const x = index(i, j, k);
          if (blocked[x] === 1) {
            dst[x] = 0;
            continue;
          }
          const own = out1[x];
          dst[x] = (4 / 7) * own + BOND_Z * (at(out1, own, i, j, k + 1) + at(out1, own, i, j, k - 1));
        }
      }
    }
    const update: Array<[number, number]> = [];
    for (let k = 0; k < nk; k++) {
      for (let j = 0; j < nj; j++) {
        for (let i = 0; i < ni; i++) {
          if (depth(j, k) !== iceRows) continue;
          const x = index(i, j, k);
          if (closure.kind === "aggregate") {
            const opposing =
              facet === "prism"
                ? (dst[index(i, j + 1, k)] + dst[index(wrap(i - 1, ni), j + 1, k)]) / 2
                : dst[index(i, j, k + 1)];
            update.push([x, opposing / (1 + alphaHKConstant * ratio)]);
          } else {
            update.push([x, dst[x] / (1 + BOND_Z * area * coefficient * ratio)]);
          }
        }
      }
    }
    for (const [x, next] of update) dst[x] = next;
    value = update[0][1];
    let maxChange = 0;
    for (let k = 0; k < nk; k++) {
      for (let j = 0; j < nj; j++) {
        for (let i = 0; i < ni; i++) {
          const x = index(i, j, k);
          if (blocked[x] === 1) continue;
          if (depth(j, k) === FAR_ROW) dst[x] = SIGMA_INF;
          const change = Math.abs(dst[x] - src[x]);
          if (change > maxChange) maxChange = change;
        }
      }
    }
    const tmp = src;
    src = dst;
    dst = tmp;
    if (maxChange / SIGMA_INF < 1e-15) break;
  }
  return value;
}

const rows: unknown[] = [];
for (const facet of ["basal", "prism"] as Facet[]) {
  const rowSpacing = facet === "prism" ? SQRT3 / 2 : 1; // in cells
  for (const alphaHKConstant of [1, 0.1, 0.01]) {
    // Reference: time for a sharp surface to cross each row, by midpoint quadrature of dz / v(z).
    // Lengths in cells, speeds in units of vKin * sigmaInfinity. The surface starts on the face
    // of ice row 0, half a row above that row's centres; the far plane is at the centres of FAR_ROW.
    const farHeight = FAR_ROW * rowSpacing;
    const speed = (z: number): number => alphaHKConstant / (1 + alphaHKConstant * ratio * (farHeight - z));
    const referenceTimes: number[] = [];
    for (let n = 0; n < ROWS_GROWN; n++) {
      const from = (n + 0.5) * rowSpacing;
      const pieces = 20000;
      let time = 0;
      for (let s = 0; s < pieces; s++) time += rowSpacing / pieces / speed(from + ((s + 0.5) / pieces) * rowSpacing);
      referenceTimes.push(time);
    }
    for (const closure of CLOSURES) {
      const area = closure.area(facet);
      const half = facet === "prism" ? SQRT3 / 4 : 0.5;
      const coefficient = closure.onFace ? alphaHKConstant / (1 + half * alphaHKConstant * ratio) : alphaHKConstant;
      const perRow: number[] = [];
      let latticeTotal = 0;
      let referenceTotal = 0;
      for (let n = 0; n < ROWS_GROWN; n++) {
        const sigmaBoundary = boundaryValue(facet, closure, alphaHKConstant, n + 1);
        // Fill rate of the row in cells of fill per unit time: area * coefficient * sigma_b
        // (the aggregate rule credits area 1); in the same units as the reference speed.
        const fillTime = 1 / (area * coefficient * (sigmaBoundary / SIGMA_INF));
        perRow.push(fillTime / referenceTimes[n]);
        latticeTotal += fillTime;
        referenceTotal += referenceTimes[n];
      }
      const row = {
        facet,
        closure: closure.name,
        alphaHKConstant,
        rowsGrown: ROWS_GROWN,
        farRow: FAR_ROW,
        latticeTimeOverReference: latticeTotal / referenceTotal,
        firstRowRatio: perRow[0],
        lastRowRatio: perRow[perRow.length - 1],
        perRowRatios: perRow,
      };
      rows.push(row);
      console.log(
        `${facet.padEnd(6)} alphaHK ${String(alphaHKConstant).padEnd(5)} ${closure.name.padEnd(19)} time over reference ${row.latticeTimeOverReference.toFixed(6)}  (first row ${row.firstRowRatio.toFixed(6)}, last row ${row.lastRowRatio.toFixed(6)})`,
      );
    }
  }
}
writeFileSync(
  outJson,
  `${JSON.stringify({ label: "design probe, not the oracle", cellOverKineticLength: ratio, rowsGrown: ROWS_GROWN, farRow: FAR_ROW, rows }, null, 1)}\n`,
);

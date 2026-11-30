// DESIGN PROBE, NOT THE ORACLE AND NOT EVIDENCE ABOUT IT (proposed decision 0064). Infinite flat
// facets in a standalone copy of the oracle's two-pass smoother: a periodic patch whose field
// depends only on the distance from the facet, with the far value held on one plane. It answers
// one question exactly: on a flat basal facet and a flat prism facet, what boundary value, vapor
// exchange and facet speed does each candidate closure give, against the continuum solution of
// the same problem?
//
//   continuum   X_0 * dsigma/dn = alphaHK * sigma_s at the surface, sigma = sigmaInfinity at
//               distance L, so sigma_s = sigmaInfinity / (1 + alphaHK * L / X_0) and the facet
//               advances at alphaHK * vKin * sigma_s.
//
// The surface is placed at the centre of the first vapor row, where every closure here puts its
// kinetic condition. Non-transferable: this copy, these settings.
//
// Usage: node probe-planar.ts <repoRoot> <outJson>
import { writeFileSync } from "node:fs";

const [root, outJson] = process.argv.slice(2);
const core = await import(`file:///${root}/core/src/index.ts`);

const SIGMA_INF = 0.01;
const DX_M = 0.35e-6;
const SQRT3 = Math.sqrt(3);
const BOND_Z = 3 / 14;
const ROWS = 21; // the far plane is 20 row spacings from the first vapor row
const WIDTH = 4;
const x0M = core.kineticLength(-15, 101325);
const ratio = DX_M / x0M;

type Facet = "basal" | "prism";
interface Closure {
  name: string;
  /** aggregate: imposed from the opposing row. balance: the cell's own smoothed value less a sink. */
  kind: "aggregate" | "balance";
  /** Area the kinetic sink and the fill credit use, in basal-face units. */
  area: (facet: Facet) => number;
  /** G_b of the opposing-row boundary value (aggregate only). */
  robinGeometry: (facet: Facet) => number;
}
const facetArea = (facet: Facet): number => (facet === "prism" ? 2 / SQRT3 : 1);
const CLOSURES: Closure[] = [
  { name: "aggregate-v6 (G_b = H_b = 1)", kind: "aggregate", area: () => 1, robinGeometry: () => 1 },
  {
    name: "aggregate, prism G_b = H_b = sqrt(3)/2",
    kind: "aggregate",
    area: facetArea,
    robinGeometry: (facet) => (facet === "prism" ? SQRT3 / 2 : 1),
  },
  { name: "balance, area 1 everywhere", kind: "balance", area: () => 1, robinGeometry: () => 1 },
  { name: "balance, prism area 2/sqrt(3)", kind: "balance", area: facetArea, robinGeometry: () => 1 },
  {
    name: "balance, prism area 4/3",
    kind: "balance",
    area: (facet) => (facet === "prism" ? 4 / 3 : 1),
    robinGeometry: () => 1,
  },
];

function run(facet: Facet, closure: Closure, alphaHKConstant: number) {
  // Axis 0 and axis 1 are in-plane (i, j); axis 2 is the layer k. The field depends on j for a
  // prism facet (rows of constant j are sqrt(3)/2 cells apart) and on k for a basal facet.
  const ni = WIDTH;
  const nj = facet === "prism" ? ROWS + 1 : WIDTH;
  const nk = facet === "basal" ? ROWS + 1 : 3;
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
        if (depth(j, k) === 0) {
          blocked[index(i, j, k)] = 1;
          src[index(i, j, k)] = 0;
        }
      }
    }
  }
  // Periodic along the facet; across it there is ice at depth 0 and the far plane at depth ROWS.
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
  const rowSpacing = facet === "prism" ? SQRT3 / 2 : 1;
  let sweeps = 0;
  let exchange = 0;
  let boundaryValue = 0;
  for (; sweeps < 400_000; sweeps++) {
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
    // Surface closure on the first vapor row, from the smoothed candidate; then the far plane.
    exchange = 0;
    const update: Array<[number, number]> = [];
    for (let k = 0; k < nk; k++) {
      for (let j = 0; j < nj; j++) {
        for (let i = 0; i < ni; i++) {
          if (depth(j, k) !== 1) continue;
          const x = index(i, j, k);
          let value: number;
          if (closure.kind === "aggregate") {
            const opposing =
              facet === "prism"
                ? (dst[index(i, j + 1, k)] + dst[index(wrap(i - 1, ni), j + 1, k)]) / 2
                : dst[index(i, j, k + 1)];
            value = opposing / (1 + alphaHKConstant * closure.robinGeometry(facet) * ratio);
          } else {
            value = dst[x] / (1 + BOND_Z * area * alphaHKConstant * ratio);
          }
          exchange += dst[x] - value;
          update.push([x, value]);
        }
      }
    }
    for (const [x, value] of update) dst[x] = value;
    boundaryValue = update[0][1];
    let maxChange = 0;
    for (let k = 0; k < nk; k++) {
      for (let j = 0; j < nj; j++) {
        for (let i = 0; i < ni; i++) {
          const x = index(i, j, k);
          if (blocked[x] === 1) continue;
          if (depth(j, k) === ROWS) dst[x] = SIGMA_INF;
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
  const cellsOnFacet = facet === "prism" ? ni * nk : ni * nj;
  const second = facet === "prism" ? src[index(0, 2, 0)] : src[index(0, 0, 2)];
  // Per boundary cell, in sweep units: what the field gives up and what the fill rule credits.
  const transportPerCell = exchange / cellsOnFacet;
  const creditPerCell = BOND_Z * area * alphaHKConstant * ratio * boundaryValue;
  // Facet speed in units of vKin: the facet advances by rowSpacing each time a cell fills.
  const speed = rowSpacing * area * alphaHKConstant * boundaryValue;
  const lengthCells = (ROWS - 1) * rowSpacing;
  const continuumSurface = SIGMA_INF / (1 + alphaHKConstant * ratio * lengthCells);
  const continuumSpeed = alphaHKConstant * continuumSurface;
  // The same continuum problem with its surface on the attached face, half a row closer to the
  // ice: where the surface is when the first vapor row holds no fill.
  const continuumSpeedAtAttachedFace =
    (alphaHKConstant * SIGMA_INF) / (1 + alphaHKConstant * ratio * (lengthCells + rowSpacing / 2));
  return {
    facet,
    closure: closure.name,
    alphaHKConstant,
    sweeps,
    boundaryOverNextRow: boundaryValue / second,
    // The G_b for which sigma_b = sigma_next / (1 + alphaHK * G_b * dx / X_0) holds.
    impliedRobinGeometry: (second / boundaryValue - 1) / (alphaHKConstant * ratio),
    creditOverTransport: creditPerCell / transportPerCell,
    speedOverHertzKnudsenAtBoundaryValue: speed / (alphaHKConstant * boundaryValue),
    boundaryValueOverContinuum: boundaryValue / continuumSurface,
    speedOverContinuum: speed / continuumSpeed,
    speedOverContinuumAtAttachedFace: speed / continuumSpeedAtAttachedFace,
  };
}

const rows: unknown[] = [];
for (const facet of ["basal", "prism"] as Facet[]) {
  for (const alphaHKConstant of [1, 0.1, 0.01]) {
    for (const closure of CLOSURES) {
      if (facet === "basal" && closure.name.includes("4/3")) continue;
      const row = run(facet, closure, alphaHKConstant);
      rows.push(row);
      console.log(
        `${facet.padEnd(6)} alphaHK ${String(alphaHKConstant).padEnd(5)} ${closure.name.padEnd(38)} G ${row.impliedRobinGeometry.toFixed(6)} ` +
          `credit/transport ${row.creditOverTransport.toFixed(6)} speed/HK ${row.speedOverHertzKnudsenAtBoundaryValue.toFixed(6)} ` +
          `sigma_b/continuum ${row.boundaryValueOverContinuum.toFixed(6)} speed/continuum ${row.speedOverContinuum.toFixed(6)} (${row.sweeps} sweeps)`,
      );
    }
  }
}
writeFileSync(
  outJson,
  `${JSON.stringify({ label: "design probe, not the oracle", cellOverKineticLength: ratio, rowsToFarPlane: ROWS - 1, rows }, null, 1)}\n`,
);

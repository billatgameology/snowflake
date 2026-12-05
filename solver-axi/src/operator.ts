// The finite-volume operator (WP4 V1-V3 protocol, item 2: "Transport", "Crystal", "Outer faces",
// "Matrix"). The unknown is u = sigma - sigma_inf on the empty cells. Each face between two empty
// cells has conductance G = D A / delta, delta the distance between their centres, and enters
// both rows with opposite signs; a crystal face of empty cell P has G_c from the closure in
// kinetics.ts, with uptake c_sat G_c sigma_P; an outer face has the monopole, Dirichlet or no-flux
// conductance. The axis and the mirror plane carry no flux. The right side is -G_c sigma_inf at
// crystal faces, so the matrix is a symmetric, irreducibly diagonally dominant M-matrix.
//
// Storage is per row, as assembled from each cell's own faces: diag, and the off-diagonal entries
// offW, offE, offS, offN (each -G, zero where no coupling). The matrix-vector product uses exactly
// these entries, so the symmetry check of item 8 (check 2) reads what the solve applied. A filled
// cell is not an unknown: its row is the identity with a zero right side and no coupling.
//
// The V1b arm, uniform-facet, has a crystal conductance that depends on the field (V1b items 2 and
// 3). Its operators reuse this assembly: `assembleCrystalGeometry` runs assembleOperator with every
// crystal face a perfect absorber, which gives the crystal's transport and outer conductances,
// faces, areas and area factors, and `operatorFromCrystal` replaces each boundary cell's crystal
// conductance and right side, with the diagonal formed in assembleOperator's order. That builds
// the Picard form A_G, b_G = -G sigma_inf, and the Jacobian form T + diag J with a given right
// side; with one constant coefficient on every cell it reproduces the constant arm bit for bit.
// The V4 arm, top-terrace, is refused by assembleOperator for the same reason: its operators are
// built the same way, from a geometry whose area factor is the rule's (newton.ts, topTerraceProblem).
// January's arms, all-top and slope, are refused likewise (newton.ts, steppedProblem), and so is the
// follow-up's corner-basal arm (WP4 follow-up protocol on corner cells, registered 2026-12-05).
// Pure module: no Node APIs.

import { areaFactors, crystalFaceMask, FACE_EAST, FACE_NORTH, FACE_SOUTH, FACE_WEST } from "./body.ts";
import type { AxiGrid } from "./grid.ts";
import {
  crystalFaceConductance,
  crystalFaceConductanceAt,
  validateArm,
  type AxiArm,
  type AxiPhysics,
} from "./kinetics.ts";
import { axialFaceArea, radialFaceArea, ringVolume } from "./rings.ts";

export type OuterFaceKind = "monopole" | "dirichlet" | "noflux";
export const OUTER_FACE_KINDS: readonly OuterFaceKind[] = ["monopole", "dirichlet", "noflux"];

/** Outer face conditions: the side face at r = R_out and the top face at z = Z_out. */
export interface AxiOuter {
  readonly side: OuterFaceKind;
  readonly top: OuterFaceKind;
}

export interface AxiOperator {
  readonly nr: number;
  readonly nz: number;
  readonly n: number;
  readonly sigmaInfinity: number;
  readonly cSatPerM3: number;
  readonly arm: AxiArm;
  readonly outer: AxiOuter;
  /** 1 on empty cells (the unknowns), 0 on filled cells. */
  readonly active: Uint8Array;
  /** Crystal-face bits of each empty cell, as used by this operator. */
  readonly crystalFaces: Uint8Array;
  readonly diag: Float64Array;
  readonly offW: Float64Array;
  readonly offE: Float64Array;
  readonly offS: Float64Array;
  readonly offN: Float64Array;
  /** Sum of the crystal-face conductances of each empty cell, m^3/s. */
  readonly crystalG: Float64Array;
  /** Sum of the outer-face conductances of each empty cell, m^3/s. */
  readonly outerG: Float64Array;
  readonly rhs: Float64Array;
  /** Area factor F of each cell (1 where the cell has no crystal face). */
  readonly areaFactor: Float64Array;
  /** Ring volume of each cell, m^3. */
  readonly volume: Float64Array;
  /** Radial face areas: the face at re[i] of row j at index i + (nr + 1) j, i = 0..nr. */
  readonly areaR: Float64Array;
  /** Axial face area of column i (the same at every height). */
  readonly areaZ: Float64Array;
}

function validateOuter(outer: AxiOuter): void {
  if (!OUTER_FACE_KINDS.includes(outer.side) || !OUTER_FACE_KINDS.includes(outer.top)) {
    throw new Error(`solver-axi operator: unknown outer face kind ${String(outer.side)}/${String(outer.top)}`);
  }
}

/**
 * Conductance of an outer face of area `area`. `halfCell` is delta_b, the distance from the last
 * centre to the face; `rhoSquared` the squared distance from the body centre (the origin) to the
 * face midpoint; `extent` is R_out on the side and Z_out on the top. Monopole:
 * du/dn = -(u/rho)(rho_hat . n) discretized as G = D A / (delta_b + rho_f^2 / extent).
 */
function outerConductance(
  kind: OuterFaceKind,
  diffusivity: number,
  area: number,
  halfCell: number,
  rhoSquared: number,
  extent: number,
): number {
  if (kind === "noflux") return 0;
  if (kind === "dirichlet") return (diffusivity * area) / halfCell;
  return (diffusivity * area) / (halfCell + rhoSquared / extent);
}

export function assembleOperator(
  grid: AxiGrid,
  filled: Uint8Array,
  physics: AxiPhysics,
  arm: AxiArm,
  outer: AxiOuter,
  sigmaInfinity: number,
): AxiOperator {
  validateArm(arm);
  if (arm.kind === "uniform-facet") {
    throw new Error("solver-axi operator: a uniform-facet operator depends on the field; build it with operatorFromCrystal");
  }
  if (arm.kind === "top-terrace") {
    throw new Error(
      "solver-axi operator: a top-terrace operator depends on the field and on terrace.ts's classification; " +
        "build it with topTerraceProblem and operatorFromCrystal",
    );
  }
  if (arm.kind === "all-top" || arm.kind === "slope" || arm.kind === "corner-basal") {
    throw new Error(
      `solver-axi operator: the ${arm.kind} arm's operator depends on the field and on stepped.ts's laws; ` +
        "build it with steppedProblem and operatorFromCrystal",
    );
  }
  validateOuter(outer);
  const { nr, nz, re, ze, rc, zc } = grid;
  const n = nr * nz;
  if (filled.length !== n) throw new Error("solver-axi operator: occupancy does not match the grid");
  if (!Number.isFinite(sigmaInfinity) || sigmaInfinity <= 0) {
    throw new Error("solver-axi operator: far-field supersaturation must be finite and positive");
  }
  const diffusivity = physics.diffusivityM2S;
  const halfWidth = 0.5 * grid.cellSizeM;

  const volume = new Float64Array(n);
  const areaR = new Float64Array((nr + 1) * nz);
  const areaZ = new Float64Array(nr);
  for (let i = 0; i < nr; i++) areaZ[i] = axialFaceArea(re[i] as number, re[i + 1] as number);
  for (let j = 0; j < nz; j++) {
    const height = (ze[j + 1] as number) - (ze[j] as number);
    for (let i = 0; i <= nr; i++) areaR[i + (nr + 1) * j] = radialFaceArea(re[i] as number, height);
    for (let i = 0; i < nr; i++) volume[i + nr * j] = ringVolume(re[i] as number, re[i + 1] as number, height);
  }
  const areaFactor = areaFactors(grid, filled, { side: outer.side === "noflux", top: outer.top === "noflux" });

  // Conductance of the radial face at re[i] (between cells i - 1 and i of row j), and of the axial
  // face at ze[j] (between rows j - 1 and j of column i). Each is computed by one expression, so
  // the two rows sharing a face receive the same number.
  const radialCoupling = (i: number, j: number): number =>
    (diffusivity * (areaR[i + (nr + 1) * j] as number)) / ((rc[i] as number) - (rc[i - 1] as number));
  const axialCoupling = (i: number, j: number): number =>
    (diffusivity * (areaZ[i] as number)) / ((zc[j] as number) - (zc[j - 1] as number));

  const active = new Uint8Array(n);
  const crystalFaces = new Uint8Array(n);
  const diag = new Float64Array(n);
  const offW = new Float64Array(n);
  const offE = new Float64Array(n);
  const offS = new Float64Array(n);
  const offN = new Float64Array(n);
  const crystalG = new Float64Array(n);
  const outerG = new Float64Array(n);
  const rhs = new Float64Array(n);
  const rOut = re[nr] as number;
  const zOut = ze[nz] as number;

  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      if (filled[p] === 1) {
        diag[p] = 1;
        continue;
      }
      active[p] = 1;
      const mask = crystalFaceMask(grid, filled, i, j);
      crystalFaces[p] = mask;
      if (mask !== 0 && (i >= grid.coreCellsR || j >= grid.coreCellsZ)) {
        throw new Error(`solver-axi operator: crystal face at (${i}, ${j}) outside the uniform core`);
      }
      const factor = areaFactor[p] as number;
      let couplings = 0;
      let crystal = 0;
      let outerSum = 0;
      // West face at re[i]; at i = 0 it is the axis, which carries no flux.
      if (i > 0) {
        if (filled[p - 1] === 1) {
          if ((mask & FACE_WEST) !== 0) {
            crystal += crystalFaceConductance(physics, arm, areaR[i + (nr + 1) * j] as number, halfWidth, factor);
          }
        } else {
          const g = radialCoupling(i, j);
          offW[p] = -g;
          couplings += g;
        }
      }
      // East face at re[i + 1]; for the last column it is the outer side face.
      if (i + 1 < nr) {
        if (filled[p + 1] === 1) {
          if ((mask & FACE_EAST) !== 0) {
            crystal += crystalFaceConductance(physics, arm, areaR[i + 1 + (nr + 1) * j] as number, halfWidth, factor);
          }
        } else {
          const g = radialCoupling(i + 1, j);
          offE[p] = -g;
          couplings += g;
        }
      } else {
        const z = zc[j] as number;
        outerSum += outerConductance(
          outer.side,
          diffusivity,
          areaR[nr + (nr + 1) * j] as number,
          rOut - (rc[i] as number),
          rOut * rOut + z * z,
          rOut,
        );
      }
      // South face at ze[j]; at j = 0 it is the mirror plane, which carries no flux.
      if (j > 0) {
        if (filled[p - nr] === 1) {
          if ((mask & FACE_SOUTH) !== 0) {
            crystal += crystalFaceConductance(physics, arm, areaZ[i] as number, halfWidth, factor);
          }
        } else {
          const g = axialCoupling(i, j);
          offS[p] = -g;
          couplings += g;
        }
      }
      // North face at ze[j + 1]; for the last row it is the outer top face.
      if (j + 1 < nz) {
        if (filled[p + nr] === 1) {
          if ((mask & FACE_NORTH) !== 0) {
            crystal += crystalFaceConductance(physics, arm, areaZ[i] as number, halfWidth, factor);
          }
        } else {
          const g = axialCoupling(i, j + 1);
          offN[p] = -g;
          couplings += g;
        }
      } else {
        const r = rc[i] as number;
        outerSum += outerConductance(
          outer.top,
          diffusivity,
          areaZ[i] as number,
          zOut - (zc[j] as number),
          r * r + zOut * zOut,
          zOut,
        );
      }
      crystalG[p] = crystal;
      outerG[p] = outerSum;
      diag[p] = couplings + crystal + outerSum;
      rhs[p] = -crystal * sigmaInfinity;
    }
  }
  return {
    nr,
    nz,
    n,
    sigmaInfinity,
    cSatPerM3: physics.cSatPerM3,
    arm,
    outer,
    active,
    crystalFaces,
    diag,
    offW,
    offE,
    offS,
    offN,
    crystalG,
    outerG,
    rhs,
    areaFactor,
    volume,
    areaR,
    areaZ,
  };
}

/** y = A x with the stored row entries. */
export function applyOperator(op: AxiOperator, x: Float64Array, y: Float64Array): void {
  const { nr, nz, diag, offW, offE, offS, offN } = op;
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      let value = (diag[p] as number) * (x[p] as number);
      if (i > 0) value += (offW[p] as number) * (x[p - 1] as number);
      if (i + 1 < nr) value += (offE[p] as number) * (x[p + 1] as number);
      if (j > 0) value += (offS[p] as number) * (x[p - nr] as number);
      if (j + 1 < nz) value += (offN[p] as number) * (x[p + nr] as number);
      y[p] = value;
    }
  }
}

/** r = b - A u. */
export function residual(op: AxiOperator, u: Float64Array, out: Float64Array): void {
  applyOperator(op, u, out);
  for (let p = 0; p < op.n; p++) out[p] = (op.rhs[p] as number) - (out[p] as number);
}

export interface AxiFluxTotals {
  /** Vapor taken up by the crystal in the half plane, molecules per second. */
  readonly uptake: number;
  /** Vapor entering through the outer faces of the half plane, molecules per second. */
  readonly inflow: number;
}

/** uptake = c_sat sum G_c (u + sigma_inf); inflow = c_sat sum G_out (sigma_inf - sigma) = -c_sat sum G_out u. */
export function fluxTotals(op: AxiOperator, u: Float64Array): AxiFluxTotals {
  let uptake = 0;
  let inflow = 0;
  for (let p = 0; p < op.n; p++) {
    if (op.active[p] !== 1) continue;
    const value = u[p] as number;
    uptake += (op.crystalG[p] as number) * (value + op.sigmaInfinity);
    inflow -= (op.outerG[p] as number) * value;
  }
  return { uptake: op.cSatPerM3 * uptake, inflow: op.cSatPerM3 * inflow };
}

// ---------------------------------------------------------------------------------------------
// Operators with a per-cell crystal conductance (WP4 V1b protocol, items 2 and 3).

/**
 * The part of a crystal's operator that does not depend on its crystal conductances: the operator
 * assembleOperator builds with every crystal face a perfect absorber (its transport and outer
 * conductances, crystal-face masks, areas, volumes and area factors are the crystal's), each empty
 * cell's sum of transport couplings in assembleOperator's order, and the boundary cells.
 */
export interface AxiCrystalGeometry {
  readonly base: AxiOperator;
  /** h/2, the distance from a cell's centre to its crystal face, m. */
  readonly halfWidthM: number;
  /** Sum of the transport couplings of each empty cell (west, east, south, north), m^3/s. */
  readonly couplings: Float64Array;
  /** The boundary cells (empty cells with a crystal face), in index order. */
  readonly boundaryCells: Int32Array;
}

export function assembleCrystalGeometry(
  grid: AxiGrid,
  filled: Uint8Array,
  physics: AxiPhysics,
  outer: AxiOuter,
  sigmaInfinity: number,
): AxiCrystalGeometry {
  const base = assembleOperator(grid, filled, physics, { kind: "perfect-absorber" }, outer, sigmaInfinity);
  const couplings = new Float64Array(base.n);
  const boundary: number[] = [];
  for (let p = 0; p < base.n; p++) {
    if (base.active[p] !== 1) continue;
    // assembleOperator adds each coupling g to its sum as it stores -g, west, east, south, north;
    // -(-g) is g exactly, so this sum is assembleOperator's, bit for bit.
    let sum = 0;
    if ((base.offW[p] as number) !== 0) sum += -(base.offW[p] as number);
    if ((base.offE[p] as number) !== 0) sum += -(base.offE[p] as number);
    if ((base.offS[p] as number) !== 0) sum += -(base.offS[p] as number);
    if ((base.offN[p] as number) !== 0) sum += -(base.offN[p] as number);
    couplings[p] = sum;
    if ((base.crystalFaces[p] as number) !== 0) boundary.push(p);
  }
  return { base, halfWidthM: 0.5 * grid.cellSizeM, couplings, boundaryCells: Int32Array.from(boundary) };
}

/**
 * Each boundary cell's crystal conductance from one attachment coefficient per cell,
 * sum_f D A_f / (h/2 + F X0 / c_P) over its crystal faces in assembleOperator's order (west, east,
 * south, north); zero on every other cell. `coefficient` is indexed by cell.
 */
export function crystalConductances(
  geometry: AxiCrystalGeometry,
  physics: AxiPhysics,
  coefficient: Float64Array,
): Float64Array {
  const { base, halfWidthM } = geometry;
  const { nr, areaR, areaZ } = base;
  if (coefficient.length !== base.n) throw new Error("solver-axi operator: one coefficient per cell is needed");
  const conductance = new Float64Array(base.n);
  for (const p of geometry.boundaryCells) {
    const i = p % nr;
    const j = (p - i) / nr;
    const mask = base.crystalFaces[p] as number;
    const factor = base.areaFactor[p] as number;
    const value = coefficient[p] as number;
    let crystal = 0;
    if (i > 0 && base.active[p - 1] !== 1 && (mask & FACE_WEST) !== 0) {
      crystal += crystalFaceConductanceAt(physics, areaR[i + (nr + 1) * j] as number, halfWidthM, factor, value);
    }
    if (i + 1 < nr && base.active[p + 1] !== 1 && (mask & FACE_EAST) !== 0) {
      crystal += crystalFaceConductanceAt(physics, areaR[i + 1 + (nr + 1) * j] as number, halfWidthM, factor, value);
    }
    if (j > 0 && base.active[p - nr] !== 1 && (mask & FACE_SOUTH) !== 0) {
      crystal += crystalFaceConductanceAt(physics, areaZ[i] as number, halfWidthM, factor, value);
    }
    if (j + 1 < base.nz && base.active[p + nr] !== 1 && (mask & FACE_NORTH) !== 0) {
      crystal += crystalFaceConductanceAt(physics, areaZ[i] as number, halfWidthM, factor, value);
    }
    conductance[p] = crystal;
  }
  return conductance;
}

/**
 * The crystal's operator with crystal conductance `crystalG[p]` on each boundary cell: the
 * geometry's transport and outer conductances, diag = couplings + crystal + outer in
 * assembleOperator's order, and on boundary cells the right side `rhs[p]`, or the Picard form
 * -G sigma_inf when `rhs` is null. Elsewhere the right side is the geometry's (zero), so a Jacobian
 * form T + diag J built here has "the rest of the right side as in b_G". The off-diagonal, volume,
 * area and factor arrays are shared with the geometry's operator, which nothing writes.
 */
export function operatorFromCrystal(
  geometry: AxiCrystalGeometry,
  arm: AxiArm,
  crystalG: Float64Array,
  rhs: Float64Array | null,
): AxiOperator {
  const { base, couplings } = geometry;
  if (crystalG.length !== base.n || (rhs !== null && rhs.length !== base.n)) {
    throw new Error("solver-axi operator: crystal conductances and right side need one entry per cell");
  }
  const diag = Float64Array.from(base.diag);
  const right = Float64Array.from(base.rhs);
  const crystal = new Float64Array(base.n);
  for (const p of geometry.boundaryCells) {
    const g = crystalG[p] as number;
    if (!(g >= 0) || !Number.isFinite(g)) throw new Error(`solver-axi operator: crystal conductance ${String(g)} at cell ${p}`);
    crystal[p] = g;
    diag[p] = (couplings[p] as number) + g + (base.outerG[p] as number);
    right[p] = rhs === null ? -g * base.sigmaInfinity : (rhs[p] as number);
  }
  return { ...base, arm, diag, rhs: right, crystalG: crystal };
}

/**
 * The number of empty cells with no path through transport couplings to a cell with a positive
 * outer conductance (V1b item 3, "Failures"): vapor cells or pockets bounded only by crystal and
 * no-flux faces. Under a facet law their conductances vanish as their vapor depletes.
 */
export function enclosedVaporCells(op: AxiOperator): number {
  const { nr, n } = op;
  const reached = new Uint8Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;
  for (let p = 0; p < n; p++) {
    if (op.active[p] === 1 && (op.outerG[p] as number) > 0) {
      reached[p] = 1;
      queue[tail++] = p;
    }
  }
  const visit = (q: number): void => {
    if (reached[q] === 1) return;
    reached[q] = 1;
    queue[tail++] = q;
  };
  while (head < tail) {
    const p = queue[head++] as number;
    const i = p % nr;
    if (i > 0 && (op.offW[p] as number) !== 0) visit(p - 1);
    if (i + 1 < nr && (op.offE[p] as number) !== 0) visit(p + 1);
    if (p >= nr && (op.offS[p] as number) !== 0) visit(p - nr);
    if (p + nr < n && (op.offN[p] as number) !== 0) visit(p + nr);
  }
  let enclosed = 0;
  for (let p = 0; p < n; p++) if (op.active[p] === 1 && reached[p] !== 1) enclosed++;
  return enclosed;
}

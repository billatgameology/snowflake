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
// Pure module: no Node APIs.

import { areaFactors, crystalFaceMask, FACE_EAST, FACE_NORTH, FACE_SOUTH, FACE_WEST } from "./body.ts";
import type { AxiGrid } from "./grid.ts";
import { crystalFaceConductance, validateArm, type AxiArm, type AxiPhysics } from "./kinetics.ts";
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

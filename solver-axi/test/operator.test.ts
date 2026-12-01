// WP4 V1-V3 protocol item 2, "Transport", "Crystal", "Area factor", "Outer faces" and "Matrix".
// Conductances are recomputed by hand on cells next to a one-cell crystal; the matrix's structure
// (exact symmetry, signs, row sums, nothing across the axis or the mirror plane) is read off a
// sphere; conservation is checked on a hash-random field, and transport on the plates' exact linear
// profile, which is not a uniform field.

import { describe, expect, it } from "vitest";
import { hashCounter } from "@vcc/core";
import {
  AREA_FACTOR_WINDOW_RADIUS_SQUARED,
  FACE_NORTH,
  FACE_SOUTH,
  FACE_WEST,
  areaFactorAt,
  areaFactors,
  assembleOperator,
  axiPhysics,
  crystalFaceMask,
  fillByCentre,
  fillFromCells,
  fluxTotals,
  isKinkMask,
  makeAxiGrid,
  residual,
  type AxiArm,
  type AxiOuter,
} from "../src/index.ts";

const H = 0.35e-6;
const SIGMA = 0.01;
const CONDITIONS = { tempC: -15, pressurePa: 101325, sigmaInfinity: SIGMA };
const PHYSICS = axiPhysics(CONDITIONS);
const D = PHYSICS.diffusivityM2S;
const MONOPOLE: AxiOuter = { side: "monopole", top: "monopole" };
const ABSORBER: AxiArm = { kind: "perfect-absorber" };

function close(actual: number, expected: number, relative = 1e-14): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(relative * Math.abs(expected));
}

describe("solver-axi operator (protocol item 2)", () => {
  it("gives a one-cell crystal's neighbours the hand-computed conductances", () => {
    const grid = makeAxiGrid({ cellSizeM: H, coreCellsR: 8, coreCellsZ: 8, extentRM: 200 * H, extentZM: 200 * H });
    const filled = fillFromCells(grid, [[0, 0]]);
    const op = assembleOperator(grid, filled, PHYSICS, ABSORBER, MONOPOLE, SIGMA);
    const nr = grid.nr;
    // Cell (1, 0): crystal face at r = h, area 2 pi h h, closure distance h/2.
    const east = 1;
    close(op.crystalG[east]!, (D * 2 * Math.PI * H * H) / (H / 2));
    close(op.offE[east]!, -(D * 2 * Math.PI * 2 * H * H) / H);
    close(op.offN[east]!, -(D * Math.PI * (4 * H * H - H * H)) / H);
    expect(op.offW[east]).toBe(0);
    expect(op.offS[east]).toBe(0);
    close(op.diag[east]!, D * Math.PI * H * (4 + 4 + 3));
    close(op.rhs[east]!, -op.crystalG[east]! * SIGMA, 0);
    // Cell (0, 1): crystal face below it at z = h, area pi h^2; nothing across the axis.
    const above = nr;
    close(op.crystalG[above]!, (D * Math.PI * H * H) / (H / 2));
    close(op.offE[above]!, -(D * 2 * Math.PI * H * H) / H);
    close(op.offN[above]!, -(D * Math.PI * H * H) / H);
    expect(op.offW[above]).toBe(0);
    expect(op.offS[above]).toBe(0);
    // The filled cell is a decoupled identity row.
    expect([op.diag[0], op.offE[0], op.offN[0], op.rhs[0], op.active[0]]).toEqual([1, 0, 0, 0, 0]);
    // Its masks: (1, 0) touches it on the west, (0, 1) on the south.
    expect(op.crystalFaces[east]).toBe(FACE_WEST);
    expect(op.crystalFaces[above]).toBe(FACE_SOUTH);
  });

  it("uses the monopole conductance D A / (delta_b + rho^2 / R_out) on the side and top", () => {
    const grid = makeAxiGrid({ cellSizeM: H, coreCellsR: 8, coreCellsZ: 8, extentRM: 200 * H, extentZM: 200 * H });
    const filled = fillFromCells(grid, [[0, 0]]);
    const op = assembleOperator(grid, filled, PHYSICS, ABSORBER, MONOPOLE, SIGMA);
    const { nr, nz, re, ze, rc, zc } = grid;
    const rOut = re[nr]!;
    const zOut = ze[nz]!;
    const j = 5;
    const side = nr - 1 + nr * j;
    const sideArea = 2 * Math.PI * rOut * (ze[j + 1]! - ze[j]!);
    close(op.outerG[side]!, (D * sideArea) / (rOut - rc[nr - 1]! + (rOut * rOut + zc[j]! ** 2) / rOut));
    const i = 7;
    const top = i + nr * (nz - 1);
    const topArea = Math.PI * (re[i + 1]! ** 2 - re[i]! ** 2);
    close(op.outerG[top]!, (D * topArea) / (zOut - zc[nz - 1]! + (rc[i]! ** 2 + zOut * zOut) / zOut));
    // The corner cell has both.
    const corner = nr - 1 + nr * (nz - 1);
    const cornerSide = (D * 2 * Math.PI * rOut * (zOut - ze[nz - 1]!)) / (rOut - rc[nr - 1]! + (rOut * rOut + zc[nz - 1]! ** 2) / rOut);
    const cornerTop = (D * Math.PI * (rOut * rOut - re[nr - 1]! ** 2)) / (zOut - zc[nz - 1]! + (rc[nr - 1]! ** 2 + zOut * zOut) / zOut);
    close(op.outerG[corner]!, cornerSide + cornerTop, 1e-13);
    // Dirichlet and no-flux faces.
    const box = assembleOperator(grid, filled, PHYSICS, ABSORBER, { side: "dirichlet", top: "noflux" }, SIGMA);
    close(box.outerG[side]!, (D * sideArea) / (rOut - rc[nr - 1]!));
    expect(box.outerG[top]).toBe(0);
  });

  it("is exactly symmetric with -G off the diagonal and row sums equal to the crystal and outer conductance", () => {
    const n = 8;
    const grid = makeAxiGrid({ cellSizeM: H, coreCellsR: 12, coreCellsZ: 12, extentRM: 200 * n * H, extentZM: 200 * n * H });
    const filled = fillByCentre(grid, (r, z) => r * r + z * z <= n * n);
    const op = assembleOperator(grid, filled, PHYSICS, { kind: "constant", alphaHK: 0.1 }, MONOPOLE, SIGMA);
    const { nr, nz } = grid;
    let couplings = 0;
    let crystalCells = 0;
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nr; i++) {
        const p = i + nr * j;
        if (filled[p] === 1) {
          expect([op.diag[p], op.offW[p], op.offE[p], op.offS[p], op.offN[p], op.rhs[p]]).toEqual([1, 0, 0, 0, 0, 0]);
          continue;
        }
        for (const value of [op.offW[p]!, op.offE[p]!, op.offS[p]!, op.offN[p]!]) expect(value).toBeLessThanOrEqual(0);
        if (i === 0) expect(op.offW[p]).toBe(0);
        if (j === 0) expect(op.offS[p]).toBe(0);
        if (i + 1 < nr) {
          expect(op.offE[p]).toBe(op.offW[p + 1]);
          if (filled[p + 1] === 1) expect(op.offE[p]).toBe(0);
          if (op.offE[p] !== 0) couplings++;
        }
        if (j + 1 < nz) {
          expect(op.offN[p]).toBe(op.offS[p + nr]);
          if (filled[p + nr] === 1) expect(op.offN[p]).toBe(0);
        }
        if (i + 1 < nr && j + 1 < nz) expect(op.outerG[p]).toBe(0);
        if (op.crystalG[p]! > 0) crystalCells++;
        const rowSum = op.diag[p]! + op.offW[p]! + op.offE[p]! + op.offS[p]! + op.offN[p]!;
        expect(Math.abs(rowSum - op.crystalG[p]! - op.outerG[p]!)).toBeLessThanOrEqual(1e-14 * op.diag[p]!);
      }
    }
    expect(couplings).toBeGreaterThan(1000);
    expect(crystalCells).toBeGreaterThan(5);
  });

  it("conserves vapor: the residual sums to (inflow - uptake) / c_sat on a hash-random field", () => {
    const n = 8;
    const grid = makeAxiGrid({ cellSizeM: H, coreCellsR: 12, coreCellsZ: 12, extentRM: 40 * n * H, extentZM: 40 * n * H });
    const filled = fillByCentre(grid, (r, z) => r * r + z * z <= n * n);
    const op = assembleOperator(grid, filled, PHYSICS, { kind: "constant", alphaHK: 1 }, MONOPOLE, SIGMA);
    const u = new Float64Array(op.n);
    for (let p = 0; p < op.n; p++) if (op.active[p] === 1) u[p] = -SIGMA * (hashCounter(11, p, 0, 0x6178) / 4294967296);
    const r = new Float64Array(op.n);
    residual(op, u, r);
    let sum = 0;
    let scale = 0;
    for (let p = 0; p < op.n; p++) {
      sum += r[p]!;
      scale += Math.abs(op.diag[p]! * u[p]!);
    }
    const totals = fluxTotals(op, u);
    const expected = (totals.inflow - totals.uptake) / PHYSICS.cSatPerM3;
    expect(Math.abs(sum - expected)).toBeLessThan(1e-12 * scale);
    // Not a vacuous identity: the imbalance of the random field is a million times the tolerance.
    expect(Math.abs(expected)).toBeGreaterThan(1e-6 * scale);
  });

  it("holds the plates' exact linear profile as its discrete solution", () => {
    const gap = 16;
    const grid = makeAxiGrid({ cellSizeM: H, coreCellsR: 4, coreCellsZ: 12, extentRM: 4 * H, extentZM: (4 + gap) * H });
    const filled = fillByCentre(grid, (_r, z) => z < 4);
    const arm: AxiArm = { kind: "constant", alphaHK: 1 };
    const op = assembleOperator(grid, filled, PHYSICS, arm, { side: "noflux", top: "dirichlet" }, SIGMA);
    const kinetic = PHYSICS.kineticLengthM / 1;
    const surface = (SIGMA * kinetic) / (gap * H + kinetic);
    const u = new Float64Array(op.n);
    for (let j = 0; j < grid.nz; j++) {
      for (let i = 0; i < grid.nr; i++) {
        const p = i + grid.nr * j;
        if (op.active[p] !== 1) continue;
        u[p] = surface + ((SIGMA - surface) * (grid.zc[j]! - 4 * H)) / (gap * H) - SIGMA;
      }
    }
    const r = new Float64Array(op.n);
    residual(op, u, r);
    let residualSquares = 0;
    let rhsSquares = 0;
    for (let p = 0; p < op.n; p++) {
      residualSquares += r[p]! ** 2;
      rhsSquares += op.rhs[p]! ** 2;
    }
    expect(Math.sqrt(residualSquares / rhsSquares)).toBeLessThan(1e-12);
    // The profile is not uniform: sigma rises by more than half of sigma_inf across the gap.
    expect(SIGMA - surface).toBeGreaterThan(0.5 * SIGMA);
  });
});

describe("solver-axi area factor (protocol item 2, design note)", () => {
  it("uses the 29 cells with di^2 + dj^2 <= 9", () => {
    let count = 0;
    for (let dj = -5; dj <= 5; dj++) for (let di = -5; di <= 5; di++) if (di * di + dj * dj <= AREA_FACTOR_WINDOW_RADIUS_SQUARED) count++;
    expect(count).toBe(29);
  });

  it("is 1 on a facet and sqrt(2) on a 45-degree staircase", () => {
    const grid = makeAxiGrid({ cellSizeM: H, coreCellsR: 20, coreCellsZ: 20, extentRM: 400 * H, extentZM: 400 * H });
    const mirrors = { side: false, top: false };
    // A block 10 cells tall: its top is a basal facet away from the corner.
    const block = fillByCentre(grid, (r, z) => r < 12 && z < 10);
    expect(areaFactorAt(grid, block, mirrors, 3, 10)).toBe(1);
    // A triangle of cells with i + j <= 8: the boundary cell (5, 4) sees a window symmetric about
    // the diagonal, so its normal is at 45 degrees.
    const triangle = fillByCentre(grid, (r, z) => r + z < 10);
    expect(crystalFaceMask(grid, triangle, 5, 4)).not.toBe(0);
    expect(Math.abs(areaFactorAt(grid, triangle, mirrors, 5, 4) - Math.SQRT2)).toBeLessThan(1e-15);
    // Every boundary cell of a sphere lies in [1, sqrt(2)].
    const sphere = fillByCentre(grid, (r, z) => r * r + z * z <= 144);
    const factors = areaFactors(grid, sphere, mirrors);
    let boundary = 0;
    for (let j = 0; j < grid.nz; j++) {
      for (let i = 0; i < grid.nr; i++) {
        const p = i + grid.nr * j;
        if (sphere[p] === 1 || crystalFaceMask(grid, sphere, i, j) === 0) {
          expect(factors[p]).toBe(1);
          continue;
        }
        boundary++;
        expect(factors[p]!).toBeGreaterThanOrEqual(1);
        expect(factors[p]!).toBeLessThanOrEqual(Math.SQRT2 + 1e-15);
      }
    }
    expect(boundary).toBeGreaterThan(15);
  });

  it("mirrors occupancy at a no-flux top, so an infinite cylinder's wall reads F = 1 to the top", () => {
    const grid = makeAxiGrid({ cellSizeM: H, coreCellsR: 24, coreCellsZ: 4, extentRM: 32 * H, extentZM: 4 * H });
    const cylinder = fillByCentre(grid, (r) => r < 16);
    for (let j = 0; j < 4; j++) {
      expect(areaFactorAt(grid, cylinder, { side: false, top: true }, 16, j)).toBe(1);
    }
    // Without the mirror the top wall cell sees no crystal above it and tilts.
    expect(areaFactorAt(grid, cylinder, { side: false, top: false }, 16, 3)).toBeGreaterThan(1.01);
  });

  it("calls a cell with crystal faces in r and z a kink cell", () => {
    const grid = makeAxiGrid({ cellSizeM: H, coreCellsR: 8, coreCellsZ: 8, extentRM: 100 * H, extentZM: 100 * H });
    const filled = fillFromCells(grid, [
      [0, 0],
      [1, 0],
      [0, 1],
    ]);
    const corner = crystalFaceMask(grid, filled, 1, 1);
    expect(corner).toBe(FACE_WEST | FACE_SOUTH);
    expect(isKinkMask(corner)).toBe(true);
    expect(isKinkMask(crystalFaceMask(grid, filled, 2, 0))).toBe(false);
    expect(crystalFaceMask(grid, filled, 0, 2)).toBe(FACE_SOUTH);
    expect(crystalFaceMask(grid, filled, 0, 0)).toBe(0);
    expect(FACE_NORTH).toBe(8);
  });
});

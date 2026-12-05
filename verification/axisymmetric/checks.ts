// Numerics verification only (decision 0063 item 3): the checks of WP4 V1-V3 protocol item 8,
// computed from a row's published state.
//
// The harness keeps its own cell-loop copy of item 2 (grid rule, ring geometry, conductances,
// area-factor window, residual and flux totals). It imports nothing from solver-axi but types, so
// a module replacement of a solver file reaches the solver and not this copy. The copy keeps the
// solver's order of arithmetic on purpose, so that a recomputed residual near the bound reads what
// the solver read: it catches coding errors but shares item 2's reading, so the checks that use it
// back no transport claim (Rule 9). Checks 4 and 6 are independent: they use only the field, the
// cell centres and closed forms.
//
// The WP4 V1b protocol (registered 2026-12-01, items 1 and 8) adds the harness's own copy of the
// uniform-facet closure: core's alphaHK, called unprepared, and the copy's own bisection of V1b
// item 2, in the solver's order of arithmetic, so that a recomputed outer measure near 1e-11 reads
// what the solver read. harnessOperator builds a uniform-facet operator at a given field with it.
// The V1b checks 3, 5, 10 and 11 follow in their own section. Pure module: no Node APIs.

import { C_ICE, alphaHK, cSat, diffusivity, domainCenter, kineticLength, vKin } from "@vcc/core";
import type { AxiArm, AxiOuter } from "@vcc/solver-axi";
import {
  V5_COMPACT_HIGH,
  V5_COMPACT_LOW,
  V5_DIV_TOL,
  V5_END_FACTOR,
  V5_EXTENT_FACTOR,
  V5_FLOOR_SLACK,
  V5_LAYER_LIMIT,
  V5_MIN_MARGIN_CELLS,
  V5_NOISE_EPSILON,
  V5_O1_LIMIT,
  V5_O2_DIVERGENCE_LIMIT,
  V5_O2_RESIDUAL_LIMIT,
  V5_ORACLE_DX_UM,
  V5_PRESSURE_PA,
  V5_RELAX_MAX_SWEEPS,
  V5_RELAX_TOL,
  V5_RNG_SEED,
  V5_SEED_RADIUS,
  V5_SEED_SITES,
  V5_SEED_THICKNESS,
  V5_START_TOLERANCE,
  V5_TOP_UP_LIMIT,
  type V5CheckId,
  type V5OracleCase,
} from "./cases.ts";

export const HARNESS_STRETCH_RATIO = 1.1;
/**
 * Item 3 as amended 2026-12-01: ||D^-1 (b - A u)||_2 <= 1e-12 ||D^-1 b||_2, D the diagonal of A,
 * and the balance. (As first registered the residual test was ||b - A u||_2 <= 1e-12 ||b||_2.)
 */
export const SCALED_RESIDUAL_LIMIT = 1e-12;
export const BALANCE_LIMIT = 1e-9;
/** Check 1: volumes and face areas. */
export const GEOMETRY_LIMIT = 1e-12;
/** Check 2: entries against the copy and row sums. */
export const MATRIX_LIMIT = 1e-12;
/** Check 3: reported against recomputed uptake. */
export const UPTAKE_AGREEMENT_LIMIT = 1e-10;
/** Check 4: far-field fit. */
export const FAR_FIELD_LIMIT = 0.01;
export const FAR_FIELD_WINDOW = { inner: 20, outer: 100 } as const;
/** Check 5: two starts. */
export const START_AGREEMENT_LIMIT = 1e-9;
/** Check 6: profile, absolute, as fractions of sigma_inf. */
export const PLATES_PROFILE_LIMIT = 1e-6;
export const CYLINDER_PROFILE_LIMIT = 0.005;
/** Check 7: 1 <= F <= sqrt(2), F = 1 on V3, the copied rule reproduces F. */
export const AREA_FACTOR_LIMIT = 1e-12;
/** Check 8: the ice ledger, as a fraction of the start volume. */
export const LEDGER_LIMIT = 1e-12;
/** Item 3: a cell completes when its fill reaches 1 - 1e-12. */
export const HARNESS_COMPLETION_FILL = 1 - 1e-12;

export interface CheckResult {
  readonly check: number;
  readonly passed: boolean;
  /** The quantity compared with the limit (largest deviation), when there is one. */
  readonly value: number | null;
  readonly limit: number | null;
  readonly detail: string;
}

// ---------------------------------------------------------------------------------------------
// The harness's copy of item 2.

export interface HarnessGridSpec {
  readonly cellSizeM: number;
  readonly coreCellsR: number;
  readonly coreCellsZ: number;
  readonly extentRM: number;
  readonly extentZM: number;
}

export interface HarnessAxis {
  readonly edges: Float64Array;
  readonly stretchedCells: number;
  readonly ratio: number | null;
}

function harnessGeometricSum(ratio: number, count: number): number {
  let power = 1;
  let sum = 0;
  for (let k = 1; k <= count; k++) {
    power *= ratio;
    sum += power;
  }
  return sum;
}

/** Uniform core of h, then the fewest cells at 1.1 that reach the extent, ratio lowered to land on it. */
export function harnessAxis(cellSizeM: number, coreCells: number, extentM: number): HarnessAxis {
  const edges: number[] = [];
  for (let i = 0; i <= coreCells; i++) edges.push(i * cellSizeM);
  const coreEnd = coreCells * cellSizeM;
  if (extentM < coreEnd) throw new Error("harness grid: extent inside the core");
  if (extentM === coreEnd) return { edges: Float64Array.from(edges), stretchedCells: 0, ratio: null };
  const target = (extentM - coreEnd) / cellSizeM;
  let count = 0;
  for (let size = 1, reached = 0; reached < target; count++) {
    size *= HARNESS_STRETCH_RATIO;
    reached += size;
  }
  let low = 0;
  let high = HARNESS_STRETCH_RATIO;
  for (;;) {
    const middle = 0.5 * (low + high);
    if (middle === low || middle === high) break;
    if (harnessGeometricSum(middle, count) < target) low = middle;
    else high = middle;
  }
  let position = coreCells;
  let power = 1;
  for (let k = 1; k < count; k++) {
    power *= high;
    position += power;
    edges.push(position * cellSizeM);
  }
  edges.push(extentM);
  return { edges: Float64Array.from(edges), stretchedCells: count, ratio: high };
}

export interface HarnessGrid {
  readonly cellSizeM: number;
  readonly nr: number;
  readonly nz: number;
  readonly coreCellsR: number;
  readonly coreCellsZ: number;
  readonly re: Float64Array;
  readonly ze: Float64Array;
  readonly rc: Float64Array;
  readonly zc: Float64Array;
  readonly ratioR: number | null;
  readonly ratioZ: number | null;
  readonly stretchedCellsR: number;
  readonly stretchedCellsZ: number;
}

export function harnessGrid(spec: HarnessGridSpec): HarnessGrid {
  const radial = harnessAxis(spec.cellSizeM, spec.coreCellsR, spec.extentRM);
  const axial = harnessAxis(spec.cellSizeM, spec.coreCellsZ, spec.extentZM);
  const nr = radial.edges.length - 1;
  const nz = axial.edges.length - 1;
  const rc = new Float64Array(nr);
  const zc = new Float64Array(nz);
  for (let i = 0; i < nr; i++) rc[i] = 0.5 * ((radial.edges[i] as number) + (radial.edges[i + 1] as number));
  for (let j = 0; j < nz; j++) zc[j] = 0.5 * ((axial.edges[j] as number) + (axial.edges[j + 1] as number));
  return {
    cellSizeM: spec.cellSizeM,
    nr,
    nz,
    coreCellsR: spec.coreCellsR,
    coreCellsZ: spec.coreCellsZ,
    re: radial.edges,
    ze: axial.edges,
    rc,
    zc,
    ratioR: radial.ratio,
    ratioZ: axial.ratio,
    stretchedCellsR: radial.stretchedCells,
    stretchedCellsZ: axial.stretchedCells,
  };
}

export interface HarnessPhysics {
  readonly diffusivityM2S: number;
  readonly cSatPerM3: number;
  readonly kineticLengthM: number;
  readonly vKinMS: number;
  readonly cIcePerM3: number;
}

export function harnessPhysics(tempC: number, pressurePa: number): HarnessPhysics {
  return {
    diffusivityM2S: diffusivity(pressurePa),
    cSatPerM3: cSat(tempC),
    kineticLengthM: kineticLength(tempC, pressurePa),
    vKinMS: vKin(tempC),
    cIcePerM3: C_ICE,
  };
}

/** Occupancy from a filled-cell list; every cell must be a core cell, none twice. */
export function harnessOccupancy(grid: HarnessGrid, cells: ReadonlyArray<readonly [number, number]>): Uint8Array {
  const occupancy = new Uint8Array(grid.nr * grid.nz);
  for (const cell of cells) {
    const [i, j] = cell;
    if (!Number.isSafeInteger(i) || !Number.isSafeInteger(j) || i < 0 || j < 0 || i >= grid.coreCellsR || j >= grid.coreCellsZ) {
      throw new Error(`filled cell (${String(i)}, ${String(j)}) is not a core cell`);
    }
    const p = i + grid.nr * j;
    if (occupancy[p] === 1) throw new Error(`filled cell (${i}, ${j}) is listed twice`);
    occupancy[p] = 1;
  }
  return occupancy;
}

function occupied(grid: HarnessGrid, occupancy: Uint8Array, i: number, j: number): boolean {
  return i >= 0 && j >= 0 && i < grid.nr && j < grid.nz && occupancy[i + grid.nr * j] === 1;
}

/** Faces of empty cell (i, j) shared with a filled cell: west 1, east 2, south 4, north 8. */
export function harnessCrystalFaces(grid: HarnessGrid, occupancy: Uint8Array, i: number, j: number): number {
  if (occupied(grid, occupancy, i, j)) return 0;
  return (
    (i > 0 && occupied(grid, occupancy, i - 1, j) ? 1 : 0) |
    (i + 1 < grid.nr && occupied(grid, occupancy, i + 1, j) ? 2 : 0) |
    (j > 0 && occupied(grid, occupancy, i, j - 1) ? 4 : 0) |
    (j + 1 < grid.nz && occupied(grid, occupancy, i, j + 1) ? 8 : 0)
  );
}

/** The 29 window offsets of di^2 + dj^2 <= 9, rows of dj from -3 upward, di from -3 upward. */
const WINDOW: ReadonlyArray<readonly [number, number]> = (() => {
  const offsets: Array<[number, number]> = [];
  for (let dj = -3; dj <= 3; dj++) {
    for (let di = -3; di <= 3; di++) if (di * di + dj * dj <= 9) offsets.push([di, dj]);
  }
  return offsets;
})();

export const HARNESS_WINDOW_SIZE = WINDOW.length;

/** Occupancy through the mirrors: the axis, the mirror plane, and the no-flux outer faces. */
function mirrored(grid: HarnessGrid, occupancy: Uint8Array, outer: AxiOuter, i: number, j: number): boolean {
  let ii = i;
  let jj = j;
  while (ii < 0 || ii >= grid.nr) {
    if (ii < 0) ii = -1 - ii;
    else if (outer.side === "noflux") ii = 2 * grid.nr - 1 - ii;
    else return false;
  }
  while (jj < 0 || jj >= grid.nz) {
    if (jj < 0) jj = -1 - jj;
    else if (outer.top === "noflux") jj = 2 * grid.nz - 1 - jj;
    else return false;
  }
  return occupancy[ii + grid.nr * jj] === 1;
}

/** F of an empty cell: |n_r| + |n_z|, n the unit vector to it from the window's filled centroid. */
export function harnessAreaFactor(
  grid: HarnessGrid,
  occupancy: Uint8Array,
  outer: AxiOuter,
  i: number,
  j: number,
): number {
  let sumR = 0;
  let sumZ = 0;
  let count = 0;
  for (const [di, dj] of WINDOW) {
    if (!mirrored(grid, occupancy, outer, i + di, j + dj)) continue;
    sumR += di;
    sumZ += dj;
    count++;
  }
  if (count === 0) return 1;
  const towardR = -sumR / count;
  const towardZ = -sumZ / count;
  const length = Math.hypot(towardR, towardZ);
  if (length === 0) return 1;
  return Math.abs(towardR / length) + Math.abs(towardZ / length);
}

export interface HarnessOperator {
  readonly nr: number;
  readonly nz: number;
  readonly n: number;
  readonly sigmaInfinity: number;
  readonly cSatPerM3: number;
  readonly active: Uint8Array;
  readonly crystalFaces: Uint8Array;
  readonly diag: Float64Array;
  readonly offW: Float64Array;
  readonly offE: Float64Array;
  readonly offS: Float64Array;
  readonly offN: Float64Array;
  readonly crystalG: Float64Array;
  readonly outerG: Float64Array;
  readonly rhs: Float64Array;
  readonly areaFactor: Float64Array;
  readonly volume: Float64Array;
  readonly areaR: Float64Array;
  readonly areaZ: Float64Array;
  /** Uniform-facet copies only: s_P and alphaHK(facet, T, s_P) of each boundary cell, zero elsewhere. */
  readonly surface?: Float64Array;
  readonly coefficient?: Float64Array;
}

/** The field a uniform-facet copy's closure is solved at (V1b item 2), and the temperature of its law. */
export interface HarnessClosureField {
  readonly tempC: number;
  readonly u: Float64Array;
}

/**
 * The copy's surface value of V1b item 2: the root of
 *   g(s) = (sigma_P - s) / (h/2) - alphaHK(facet, T, s) s / (F X0)
 * on [0, sigma_P] by the copy's own bisection to adjacent doubles, keeping the end with the smaller
 * |g| (the lower on a tie), with core's alphaHK called unprepared; zero when sigma_P <= 0. Written in
 * the solver's order of arithmetic (kinetics.ts), so that it reads the same double.
 */
export function harnessSurfaceValue(
  arm: Extract<AxiArm, { readonly kind: "uniform-facet" }>,
  tempC: number,
  sigmaP: number,
  areaFactor: number,
  halfWidthM: number,
  kineticLengthM: number,
): number {
  if (!(sigmaP > 0)) return 0;
  const kinetic = areaFactor * kineticLengthM;
  const g = (s: number): number => (sigmaP - s) / halfWidthM - (alphaHK(arm.facet, tempC, s, arm.set) * s) / kinetic;
  let low = 0;
  let high = sigmaP;
  for (let step = 0; ; step++) {
    if (step > 4096) throw new Error("harness closure: bisection did not reach adjacent doubles");
    const middle = 0.5 * (low + high);
    if (middle === low || middle === high) break;
    if (g(middle) > 0) low = middle;
    else high = middle;
  }
  return Math.abs(g(low)) <= Math.abs(g(high)) ? low : high;
}

/**
 * The cell-loop copy of item 2's operator in u = sigma - sigma_inf. A uniform-facet operator (V1b
 * item 2) depends on the field: `closure` gives it, and each boundary cell's crystal faces take
 * D A / (h/2 + F X0 / alphaHK(facet, T, s_P)) at the copy's own s_P (the Picard form A_G, b_G of V1b
 * item 3), with the faces, signs, sums and order of the V1-V3 arms, so that a constant coefficient
 * would give the constant arm's entries bit for bit.
 */
export function harnessOperator(
  grid: HarnessGrid,
  occupancy: Uint8Array,
  physics: HarnessPhysics,
  arm: AxiArm,
  outer: AxiOuter,
  sigmaInfinity: number,
  closure?: HarnessClosureField,
): HarnessOperator {
  // January's arms have their own copy (harnessSteppedOperator); refused here by name (January item 1).
  if (arm.kind === "all-top" || arm.kind === "slope") {
    throw new Error(`harness operator: the ${arm.kind} arm's copy is harnessSteppedOperator (January items 2 and 3)`);
  }
  if (arm.kind === "corner-basal") throw new Error("harness operator: the corner-basal arm's copy is harnessSteppedOperator (follow-up item 2)");
  const { nr, nz, re, ze, rc, zc } = grid;
  const n = nr * nz;
  const D = physics.diffusivityM2S;
  const half = 0.5 * grid.cellSizeM;
  const kineticLength = physics.kineticLengthM;
  const volume = new Float64Array(n);
  const areaR = new Float64Array((nr + 1) * nz);
  const areaZ = new Float64Array(nr);
  for (let i = 0; i < nr; i++) {
    const r0 = re[i] as number;
    const r1 = re[i + 1] as number;
    areaZ[i] = Math.PI * (r1 * r1 - r0 * r0);
  }
  for (let j = 0; j < nz; j++) {
    const dz = (ze[j + 1] as number) - (ze[j] as number);
    for (let i = 0; i <= nr; i++) areaR[i + (nr + 1) * j] = 2 * Math.PI * (re[i] as number) * dz;
    for (let i = 0; i < nr; i++) {
      const r0 = re[i] as number;
      const r1 = re[i + 1] as number;
      volume[i + nr * j] = Math.PI * (r1 * r1 - r0 * r0) * dz;
    }
  }
  // The uniform-facet closure needs the field; the V1-V3 arms take none.
  if (arm.kind === "uniform-facet") {
    if (closure === undefined) throw new Error("harness operator: the uniform-facet arm's closure needs the field");
    if (closure.u.length !== n) throw new Error("harness operator: the closure's field does not match the grid");
  } else if (closure !== undefined) {
    throw new Error(`harness operator: the ${arm.kind} arm takes no field`);
  }
  const surface = arm.kind === "uniform-facet" ? new Float64Array(n) : null;
  const coefficients = arm.kind === "uniform-facet" ? new Float64Array(n) : null;
  // D A / (h/2 + F X0 / coefficient), or D A / (h/2) for the absorber: the coefficient is the constant
  // arm's alphaHK, or a uniform-facet boundary cell's alphaHK(facet, T, s_P).
  const crystalFace = (area: number, factor: number, coefficient: number): number =>
    arm.kind === "perfect-absorber" ? (D * area) / half : (D * area) / (half + (factor * kineticLength) / coefficient);
  const monopole = (area: number, halfCell: number, rhoSquared: number, extent: number): number =>
    (D * area) / (halfCell + rhoSquared / extent);

  const active = new Uint8Array(n);
  const crystalFaces = new Uint8Array(n);
  const areaFactor = new Float64Array(n).fill(1);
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
      if (occupancy[p] === 1) {
        diag[p] = 1;
        continue;
      }
      active[p] = 1;
      const faces = harnessCrystalFaces(grid, occupancy, i, j);
      crystalFaces[p] = faces;
      const factor = faces === 0 ? 1 : harnessAreaFactor(grid, occupancy, outer, i, j);
      areaFactor[p] = factor;
      // The cell's coefficient: the constant arm's, or (V1b item 2) alphaHK at the copy's own s_P,
      // shared by every crystal face of the cell. Unused by the absorber.
      let coefficient = arm.kind === "constant" ? arm.alphaHK : 0;
      if (arm.kind === "uniform-facet" && faces !== 0 && closure !== undefined && surface !== null && coefficients !== null) {
        const s = harnessSurfaceValue(arm, closure.tempC, (closure.u[p] as number) + sigmaInfinity, factor, half, kineticLength);
        coefficient = alphaHK(arm.facet, closure.tempC, s, arm.set);
        surface[p] = s;
        coefficients[p] = coefficient;
      }
      let coupling = 0;
      let crystal = 0;
      let outerSum = 0;
      if (i > 0) {
        const area = areaR[i + (nr + 1) * j] as number;
        if (occupancy[p - 1] === 1) crystal += crystalFace(area, factor, coefficient);
        else {
          const g = (D * area) / ((rc[i] as number) - (rc[i - 1] as number));
          offW[p] = -g;
          coupling += g;
        }
      }
      if (i + 1 < nr) {
        const area = areaR[i + 1 + (nr + 1) * j] as number;
        if (occupancy[p + 1] === 1) crystal += crystalFace(area, factor, coefficient);
        else {
          const g = (D * area) / ((rc[i + 1] as number) - (rc[i] as number));
          offE[p] = -g;
          coupling += g;
        }
      } else if (outer.side !== "noflux") {
        const area = areaR[nr + (nr + 1) * j] as number;
        const halfCell = rOut - (rc[i] as number);
        const z = zc[j] as number;
        outerSum += outer.side === "dirichlet" ? (D * area) / halfCell : monopole(area, halfCell, rOut * rOut + z * z, rOut);
      }
      if (j > 0) {
        const area = areaZ[i] as number;
        if (occupancy[p - nr] === 1) crystal += crystalFace(area, factor, coefficient);
        else {
          const g = (D * area) / ((zc[j] as number) - (zc[j - 1] as number));
          offS[p] = -g;
          coupling += g;
        }
      }
      if (j + 1 < nz) {
        const area = areaZ[i] as number;
        if (occupancy[p + nr] === 1) crystal += crystalFace(area, factor, coefficient);
        else {
          const g = (D * area) / ((zc[j + 1] as number) - (zc[j] as number));
          offN[p] = -g;
          coupling += g;
        }
      } else if (outer.top !== "noflux") {
        const area = areaZ[i] as number;
        const halfCell = zOut - (zc[j] as number);
        const r = rc[i] as number;
        outerSum += outer.top === "dirichlet" ? (D * area) / halfCell : monopole(area, halfCell, r * r + zOut * zOut, zOut);
      }
      crystalG[p] = crystal;
      outerG[p] = outerSum;
      diag[p] = coupling + crystal + outerSum;
      rhs[p] = -crystal * sigmaInfinity;
    }
  }
  return {
    nr,
    nz,
    n,
    sigmaInfinity,
    cSatPerM3: physics.cSatPerM3,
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
    ...(surface === null || coefficients === null ? {} : { surface, coefficient: coefficients }),
  };
}

export interface HarnessResidual {
  /** ||b - A u||_2 and ||b||_2, reported only. */
  readonly residualNorm: number;
  readonly rhsNorm: number;
  /** ||D^-1 (b - A u)||_2 and ||D^-1 b||_2, D the diagonal of the copy's matrix: item 3's test. */
  readonly scaledResidualNorm: number;
  readonly scaledRhsNorm: number;
  /** ||b - A u||_1, matrix units: over the uptake it bounds the uptake's relative error. */
  readonly residualOneNorm: number;
}

/** The residual of item 3 with the copy's matrix, in the solver's order of arithmetic. */
export function harnessResidual(op: HarnessOperator, u: Float64Array): HarnessResidual {
  const { nr, nz, diag, offW, offE, offS, offN, rhs } = op;
  let squares = 0;
  let rhsSquares = 0;
  let scaledSquares = 0;
  let scaledRhsSquares = 0;
  let oneNorm = 0;
  for (let p = 0; p < op.n; p++) {
    rhsSquares += (rhs[p] as number) * (rhs[p] as number);
    const scaled = (rhs[p] as number) / (diag[p] as number);
    scaledRhsSquares += scaled * scaled;
  }
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      let value = (diag[p] as number) * (u[p] as number);
      if (i > 0) value += (offW[p] as number) * (u[p - 1] as number);
      if (i + 1 < nr) value += (offE[p] as number) * (u[p + 1] as number);
      if (j > 0) value += (offS[p] as number) * (u[p - nr] as number);
      if (j + 1 < nz) value += (offN[p] as number) * (u[p + nr] as number);
      const difference = (rhs[p] as number) - value;
      squares += difference * difference;
      const scaled = difference / (diag[p] as number);
      scaledSquares += scaled * scaled;
      oneNorm += Math.abs(difference);
    }
  }
  return {
    residualNorm: Math.sqrt(squares),
    rhsNorm: Math.sqrt(rhsSquares),
    scaledResidualNorm: Math.sqrt(scaledSquares),
    scaledRhsNorm: Math.sqrt(scaledRhsSquares),
    residualOneNorm: oneNorm,
  };
}

/** Half-plane uptake c_sat sum G_c (u + sigma_inf) and inflow -c_sat sum G_out u, molecules/s. */
export function harnessFluxTotals(op: HarnessOperator, u: Float64Array): { readonly uptake: number; readonly inflow: number } {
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
// The checks.

function relativeDeviation(value: number, expected: number): number {
  if (value === expected) return 0;
  const scale = Math.max(Math.abs(expected), Math.abs(value));
  return scale === 0 ? 0 : Math.abs(value - expected) / scale;
}

function result(check: number, value: number, limit: number, detail: string, extraPass = true): CheckResult {
  return { check, passed: extraPass && Number.isFinite(value) && value <= limit, value, limit, detail };
}

/** The solver's published operator arrays a check reads, decoded from a row's field file. */
export interface SolverArrays {
  readonly volume: Float64Array;
  readonly areaR: Float64Array;
  readonly areaZ: Float64Array;
  readonly diag: Float64Array;
  readonly offW: Float64Array;
  readonly offE: Float64Array;
  readonly offS: Float64Array;
  readonly offN: Float64Array;
  readonly crystalG: Float64Array;
  readonly outerG: Float64Array;
  readonly rhs: Float64Array;
  readonly areaFactor: Float64Array;
}

/**
 * Check 1: the row's edges are item 2's (regenerated here), the solver's volumes sum to
 * pi R_out^2 Z_out, and its volumes and face areas match item 2's formulas, to 1e-12 relative.
 */
export function check1Geometry(
  grid: HarnessGrid,
  rowEdges: { readonly re: readonly number[]; readonly ze: readonly number[] },
  solver: SolverArrays,
  copy: HarnessOperator,
): CheckResult {
  if (rowEdges.re.length !== grid.re.length || rowEdges.ze.length !== grid.ze.length) {
    return { check: 1, passed: false, value: null, limit: GEOMETRY_LIMIT, detail: "edge counts differ from item 2's grid" };
  }
  let worst = 0;
  let where = "";
  const note = (deviation: number, label: string): void => {
    if (!(deviation <= worst)) {
      worst = deviation;
      where = label;
    }
  };
  grid.re.forEach((edge, index) => note(relativeDeviation(rowEdges.re[index] as number, edge), `r edge ${index}`));
  grid.ze.forEach((edge, index) => note(relativeDeviation(rowEdges.ze[index] as number, edge), `z edge ${index}`));
  if (solver.volume.length !== copy.volume.length || solver.areaR.length !== copy.areaR.length || solver.areaZ.length !== copy.areaZ.length) {
    return { check: 1, passed: false, value: null, limit: GEOMETRY_LIMIT, detail: "geometry array lengths differ" };
  }
  let total = 0;
  for (let p = 0; p < solver.volume.length; p++) {
    total += solver.volume[p] as number;
    note(relativeDeviation(solver.volume[p] as number, copy.volume[p] as number), `volume ${p}`);
  }
  for (let k = 0; k < solver.areaR.length; k++) note(relativeDeviation(solver.areaR[k] as number, copy.areaR[k] as number), `radial face ${k}`);
  for (let k = 0; k < solver.areaZ.length; k++) note(relativeDeviation(solver.areaZ[k] as number, copy.areaZ[k] as number), `axial face ${k}`);
  const rOut = grid.re[grid.nr] as number;
  const zOut = grid.ze[grid.nz] as number;
  const cylinder = Math.PI * rOut * rOut * zOut;
  const sumDeviation = relativeDeviation(total, cylinder);
  note(sumDeviation, "volume sum");
  return result(
    1,
    worst,
    GEOMETRY_LIMIT,
    `volume sum / (pi R_out^2 Z_out) - 1 = ${String(total / cylinder - 1)}; largest deviation ${String(worst)} (${where || "none"})`,
  );
}

/**
 * Check 2: on every empty cell's row the solver's matrix is exactly symmetric, off-diagonals are
 * -G <= 0, the diagonal is positive, row sums equal the crystal plus outer conductance, nothing
 * couples across the axis, the mirror plane or into a filled cell, and every entry is item 2's
 * (the copy's) to 1e-12. A filled cell's row is a decoupled identity.
 */
export function check2Matrix(grid: HarnessGrid, occupancy: Uint8Array, solver: SolverArrays, copy: HarnessOperator): CheckResult {
  const { nr, nz } = grid;
  const problems: string[] = [];
  let worst = 0;
  const flag = (message: string): void => {
    if (problems.length < 5) problems.push(message);
  };
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      const w = solver.offW[p] as number;
      const e = solver.offE[p] as number;
      const s = solver.offS[p] as number;
      const nn = solver.offN[p] as number;
      const d = solver.diag[p] as number;
      if (occupancy[p] === 1) {
        if (d !== 1 || w !== 0 || e !== 0 || s !== 0 || nn !== 0 || solver.rhs[p] !== 0 || solver.crystalG[p] !== 0 || solver.outerG[p] !== 0) {
          flag(`filled cell ${p} is not a decoupled identity row`);
        }
        continue;
      }
      if (!(w <= 0 && e <= 0 && s <= 0 && nn <= 0)) flag(`positive off-diagonal at ${p}`);
      if (!(d > 0)) flag(`non-positive diagonal at ${p}`);
      if (i === 0 && w !== 0) flag(`coupling across the axis at ${p}`);
      if (j === 0 && s !== 0) flag(`coupling across the mirror plane at ${p}`);
      if (i > 0 && occupancy[p - 1] === 1 && w !== 0) flag(`coupling into a filled cell at ${p}`);
      if (i + 1 < nr && occupancy[p + 1] === 1 && e !== 0) flag(`coupling into a filled cell at ${p}`);
      if (j > 0 && occupancy[p - nr] === 1 && s !== 0) flag(`coupling into a filled cell at ${p}`);
      if (j + 1 < nz && occupancy[p + nr] === 1 && nn !== 0) flag(`coupling into a filled cell at ${p}`);
      if (i + 1 === nr && e !== 0) flag(`coupling past the side at ${p}`);
      if (j + 1 === nz && nn !== 0) flag(`coupling past the top at ${p}`);
      if (i + 1 < nr && e !== (solver.offW[p + 1] as number)) flag(`asymmetric radial pair at ${p}`);
      if (j + 1 < nz && nn !== (solver.offS[p + nr] as number)) flag(`asymmetric axial pair at ${p}`);
      if ((solver.outerG[p] as number) !== 0 && i + 1 !== nr && j + 1 !== nz) flag(`outer conductance on an inner cell ${p}`);
      const rowSum = d + w + e + s + nn;
      const boundary = (solver.crystalG[p] as number) + (solver.outerG[p] as number);
      worst = Math.max(worst, Math.abs(rowSum - boundary) / d);
      const scale = copy.diag[p] as number;
      for (const [mine, theirs] of [
        [d, copy.diag[p]],
        [w, copy.offW[p]],
        [e, copy.offE[p]],
        [s, copy.offS[p]],
        [nn, copy.offN[p]],
        [solver.crystalG[p], copy.crystalG[p]],
        [solver.outerG[p], copy.outerG[p]],
      ] as ReadonlyArray<readonly [number, number]>) {
        worst = Math.max(worst, Math.abs(mine - theirs) / scale);
      }
      worst = Math.max(worst, relativeDeviation(solver.rhs[p] as number, copy.rhs[p] as number));
    }
  }
  return result(
    2,
    worst,
    MATRIX_LIMIT,
    problems.length === 0 ? `largest entry or row-sum deviation ${String(worst)}` : problems.join("; "),
    problems.length === 0,
  );
}

export interface ReportedSolve {
  readonly start: string;
  readonly converged: boolean;
  readonly uptakeHalf: number;
}

/**
 * Check 3: item 3's bounds (as amended 2026-12-01) hold on every solve, recomputed with the copy;
 * its one-norm bound on the uptake's error is recomputed and reported; and reported and recomputed
 * uptake agree to 1e-10 relative. A solve the solver did not report converged fails. The value is
 * the largest scaled relative residual.
 */
export function check3Convergence(
  copy: HarnessOperator,
  solves: ReadonlyArray<{ readonly reported: ReportedSolve; readonly u: Float64Array }>,
): CheckResult {
  const parts: string[] = [];
  let passed = true;
  let worstResidual = 0;
  for (const { reported, u } of solves) {
    const residual = harnessResidual(copy, u);
    const relative = residual.scaledResidualNorm / residual.scaledRhsNorm;
    const totals = harnessFluxTotals(copy, u);
    const balance = Math.abs(totals.inflow - totals.uptake) / totals.uptake;
    const agreement = relativeDeviation(reported.uptakeHalf, totals.uptake);
    // Both in the matrix's units: the uptake over c_sat.
    const uptakeErrorBound = (residual.residualOneNorm * copy.cSatPerM3) / totals.uptake;
    worstResidual = Math.max(worstResidual, relative);
    const ok =
      reported.converged &&
      relative <= SCALED_RESIDUAL_LIMIT &&
      balance <= BALANCE_LIMIT &&
      agreement <= UPTAKE_AGREEMENT_LIMIT;
    if (!ok) passed = false;
    parts.push(
      `${reported.start}: reported converged ${String(reported.converged)}, scaled residual ${relative.toExponential(3)}, ` +
        `balance ${balance.toExponential(3)}, uptake agreement ${agreement.toExponential(3)}, ` +
        `uptake error bound ${uptakeErrorBound.toExponential(3)} (plain residual ${(residual.residualNorm / residual.rhsNorm).toExponential(3)})`,
    );
  }
  return {
    check: 3,
    passed: passed && Number.isFinite(worstResidual),
    value: worstResidual,
    limit: SCALED_RESIDUAL_LIMIT,
    detail: parts.join("; "),
  };
}

/**
 * Check 4 (independent): least-squares q in -u = q/rho over the empty cells whose centres lie 20 to
 * 100 R_c from the body centre; 4 pi D c_sat q within 1% of the total.
 */
export function check4FarField(
  grid: HarnessGrid,
  occupancy: Uint8Array,
  u: Float64Array,
  rcM: number,
  physics: HarnessPhysics,
  totalPerSecond: number,
): CheckResult {
  let numerator = 0;
  let denominator = 0;
  let count = 0;
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      const p = i + grid.nr * j;
      if (occupancy[p] === 1) continue;
      const rho = Math.hypot(grid.rc[i] as number, grid.zc[j] as number);
      if (rho < FAR_FIELD_WINDOW.inner * rcM || rho > FAR_FIELD_WINDOW.outer * rcM) continue;
      numerator += -(u[p] as number) / rho;
      denominator += 1 / (rho * rho);
      count++;
    }
  }
  if (count === 0) return { check: 4, passed: false, value: null, limit: FAR_FIELD_LIMIT, detail: "no centre in the fit window" };
  const q = numerator / denominator;
  const fitted = 4 * Math.PI * physics.diffusivityM2S * physics.cSatPerM3 * q;
  const deviation = Math.abs(fitted / totalPerSecond - 1);
  return result(4, deviation, FAR_FIELD_LIMIT, `${count} centres; 4 pi D c_sat q / total - 1 = ${String(fitted / totalPerSecond - 1)}`);
}

/** Check 5: solves from u = 0 and u = -sigma_inf agree in recomputed uptake to 1e-9 relative. */
export function check5Starts(copy: HarnessOperator, fromZero: Float64Array, fromMinusSigma: Float64Array): CheckResult {
  const zero = harnessFluxTotals(copy, fromZero).uptake;
  const minus = harnessFluxTotals(copy, fromMinusSigma).uptake;
  const deviation = Math.abs(minus / zero - 1);
  return result(5, deviation, START_AGREEMENT_LIMIT, `uptake from -sigma_inf over uptake from 0, minus 1 = ${String(minus / zero - 1)}`);
}

/**
 * Check 6 (independent): every empty centre matches the exact profile within the absolute bound,
 * as a fraction of sigma_inf. `exact` gives sigma at a centre.
 */
export function check6Profile(
  grid: HarnessGrid,
  occupancy: Uint8Array,
  u: Float64Array,
  sigmaInfinity: number,
  exact: (rM: number, zM: number) => number,
  limit: number,
): CheckResult {
  let worst = 0;
  let where = "";
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      const p = i + grid.nr * j;
      if (occupancy[p] === 1) continue;
      const deviation = Math.abs((u[p] as number) + sigmaInfinity - exact(grid.rc[i] as number, grid.zc[j] as number)) / sigmaInfinity;
      if (!(deviation <= worst)) {
        worst = deviation;
        where = `(${i}, ${j})`;
      }
    }
  }
  return result(6, worst, limit, `largest |sigma - exact| / sigma_inf ${String(worst)} at ${where || "none"}`);
}

/** One growth event as the table reads it from a row. */
export interface LedgerEvent {
  readonly timeS: number;
  readonly stepS: number;
  readonly uptakeHalf: number;
  readonly converged: boolean;
  readonly reachesTarget: boolean;
  readonly completed: ReadonlyArray<readonly [number, number, number]>;
}

export interface LedgerReading {
  readonly startVolumeHalfM3: number;
  readonly completedVolumeHalfM3: number;
  readonly partialVolumeHalfM3: number;
  readonly creditsHalfM3: number;
  readonly suppliedHalfM3: number;
  /** (completed + partial - credits - start - supplied) / start. */
  readonly imbalanceOverStart: number;
}

/**
 * The ice ledger of check 8 at a growth row's final state, recomputed with the copy's volumes:
 * start and completed volumes from the cell lists, sum(f V) from the published fills, credits
 * (1 - f) V from each completion, and sum(U dt) / C_ICE from each completed step's reported uptake.
 */
export function harnessLedger(
  copy: HarnessOperator,
  grid: HarnessGrid,
  startCells: ReadonlyArray<readonly [number, number]>,
  finalOccupancy: Uint8Array,
  fills: Float64Array,
  events: readonly LedgerEvent[],
  cIcePerM3: number,
): LedgerReading {
  const volumeOf = (i: number, j: number): number => copy.volume[i + grid.nr * j] as number;
  let start = 0;
  for (const [i, j] of startCells) start += volumeOf(i, j);
  let completed = 0;
  let partial = 0;
  for (let p = 0; p < copy.n; p++) {
    if (finalOccupancy[p] === 1) completed += copy.volume[p] as number;
    const f = fills[p] as number;
    if (f !== 0) partial += f * (copy.volume[p] as number);
  }
  let credits = 0;
  let supplied = 0;
  for (const event of events) {
    for (const [i, j, f] of event.completed) credits += (1 - f) * volumeOf(i, j);
    if (event.converged && !event.reachesTarget) supplied += (event.uptakeHalf * event.stepS) / cIcePerM3;
  }
  return {
    startVolumeHalfM3: start,
    completedVolumeHalfM3: completed,
    partialVolumeHalfM3: partial,
    creditsHalfM3: credits,
    suppliedHalfM3: supplied,
    imbalanceOverStart: (completed + partial - credits - (start + supplied)) / start,
  };
}

/**
 * Check 8: completed volume plus sum(f V) minus credits equals start volume plus sum(U dt)/C_ICE to
 * 1e-12 of the start volume (credits reported); no f exceeds one (published fills in [0, 1),
 * zero on filled cells and on empty cells without a crystal face; completions at or above
 * 1 - 1e-12 and at most one); event times increase (each completed step positive, and the next
 * event starts where it ends).
 */
export function check8Growth(
  copy: HarnessOperator,
  finalOccupancy: Uint8Array,
  fills: Float64Array,
  events: readonly LedgerEvent[],
  ledger: LedgerReading,
): CheckResult {
  const problems: string[] = [];
  const flag = (message: string): void => {
    if (problems.length < 5) problems.push(message);
  };
  for (let p = 0; p < copy.n; p++) {
    const f = fills[p] as number;
    if (!(f >= 0 && f <= 1)) flag(`fill ${String(f)} outside [0, 1] at ${p}`);
    if (f !== 0 && (finalOccupancy[p] === 1 || copy.crystalFaces[p] === 0)) flag(`fill on a cell that is not a boundary cell at ${p}`);
    if (f >= HARNESS_COMPLETION_FILL) flag(`fill ${String(f)} should have completed at ${p}`);
  }
  if (events.length === 0) flag("no growth event");
  if (events.length > 0 && (events[0] as LedgerEvent).timeS !== 0) flag("the first event does not start at t = 0");
  events.forEach((event, index) => {
    for (const [, , f] of event.completed) {
      if (!(f >= HARNESS_COMPLETION_FILL && f <= 1)) flag(`completion fill ${String(f)} at event ${index}`);
    }
    const last = index === events.length - 1;
    if (!last) {
      if (!(event.stepS > 0)) flag(`step ${String(event.stepS)} at event ${index} is not positive`);
      if ((events[index + 1] as LedgerEvent).timeS !== event.timeS + event.stepS) flag(`event ${index + 1} does not start where event ${index} ends`);
      if (event.completed.length === 0) flag(`event ${index} completes no cell`);
    } else if (!(event.stepS >= 0)) {
      flag(`final step ${String(event.stepS)} is negative`);
    }
  });
  const deviation = Math.abs(ledger.imbalanceOverStart);
  return result(
    8,
    deviation,
    LEDGER_LIMIT,
    `|completed + sum(f V) - credits - start - supplied| / start = ${String(deviation)}; credits ${String(ledger.creditsHalfM3)} m^3 ` +
      `(half plane, ${String(ledger.creditsHalfM3 / ledger.startVolumeHalfM3)} of the start volume)` +
      (problems.length === 0 ? "" : `; ${problems.join("; ")}`),
    problems.length === 0,
  );
}

/**
 * Check 7: on every boundary cell 1 <= F <= sqrt(2) and the copied window rule reproduces the
 * solver's F; F = 1 on V3 rows (`unitExpected`); F = 1 on every other empty cell.
 */
export function check7AreaFactor(copy: HarnessOperator, solverFactors: Float64Array, unitExpected: boolean): CheckResult {
  let worst = 0;
  const problems: string[] = [];
  let boundary = 0;
  for (let p = 0; p < copy.n; p++) {
    if (copy.active[p] !== 1) continue;
    const mine = solverFactors[p] as number;
    const theirs = copy.areaFactor[p] as number;
    worst = Math.max(worst, Math.abs(mine - theirs));
    if (copy.crystalFaces[p] === 0) continue;
    boundary++;
    if (!(mine >= 1 - AREA_FACTOR_LIMIT && mine <= Math.SQRT2 + AREA_FACTOR_LIMIT) && problems.length < 5) {
      problems.push(`F ${String(mine)} outside [1, sqrt(2)] at ${p}`);
    }
    if (unitExpected && Math.abs(mine - 1) > AREA_FACTOR_LIMIT && problems.length < 5) problems.push(`F ${String(mine)} is not 1 at ${p}`);
  }
  return result(
    7,
    worst,
    AREA_FACTOR_LIMIT,
    problems.length === 0 ? `${boundary} boundary cells; largest |F - copy| ${String(worst)}` : problems.join("; "),
    problems.length === 0 && boundary > 0,
  );
}

// ---------------------------------------------------------------------------------------------
// The V1b checks (WP4 V1b protocol, registered 2026-12-01, item 8). Checks 1, 2, 4, 7 and 8 are the
// V1-V3 functions above, applied to the uniform-facet operator at the converged field that
// harnessOperator builds with the copy's closure; check 6 does not apply; check 9 is the
// import-boundary test, unchanged.

/** V1b item 3: the outer test, ||D_G^-1 (b_G - A_G u)||_2 <= 1e-11 ||D_G^-1 b_G||_2, and the balance. */
export const V1B_OUTER_LIMIT = 1e-11;
/** V1b check 10: the two growth-time quadratures agree within 1e-12 relative. */
export const QUADRATURE_AGREEMENT_LIMIT = 1e-12;

export interface FacetSolveInput {
  readonly reported: ReportedSolve;
  /** The published field of the solve. */
  readonly u: Float64Array;
  /** The copy's operator A_G, b_G at that field (harnessOperator with the closure at `u`). */
  readonly copy: HarnessOperator;
}

/**
 * V1b check 3: on every solve the outer test holds, recomputed with the copy at the published field
 * in the product form the protocol and the solver use, ||D_G^-1 r||_2 <= 1e-11 ||D_G^-1 b_G||_2,
 * with the balance |inflow - uptake| <= 1e-9 uptake; reported and recomputed uptake agree to 1e-10
 * relative; the one-norm bound ||b_G - A_G u||_1 over the uptake (matrix units) is recomputed and
 * reported. A solve the solver did not report converged fails. The value is the largest recomputed
 * outer measure ||D_G^-1 r||_2 / ||D_G^-1 b_G||_2.
 */
export function check3FacetConvergence(solves: readonly FacetSolveInput[]): CheckResult {
  const parts: string[] = [];
  let passed = solves.length > 0;
  let worst = 0;
  for (const { reported, u, copy } of solves) {
    const residual = harnessResidual(copy, u);
    const holds = residual.scaledResidualNorm <= V1B_OUTER_LIMIT * residual.scaledRhsNorm;
    const measure = residual.scaledResidualNorm / residual.scaledRhsNorm;
    const totals = harnessFluxTotals(copy, u);
    const balance = Math.abs(totals.inflow - totals.uptake) / totals.uptake;
    const agreement = relativeDeviation(reported.uptakeHalf, totals.uptake);
    const uptakeErrorBound = (residual.residualOneNorm * copy.cSatPerM3) / totals.uptake;
    worst = Math.max(worst, measure);
    const ok = reported.converged && holds && balance <= BALANCE_LIMIT && agreement <= UPTAKE_AGREEMENT_LIMIT;
    if (!ok) passed = false;
    parts.push(
      `${reported.start}: reported converged ${String(reported.converged)}, outer measure ${measure.toExponential(3)} ` +
        `(test ${holds ? "holds" : "FAILS"}), balance ${balance.toExponential(3)}, uptake agreement ${agreement.toExponential(3)}, ` +
        `uptake error bound ${uptakeErrorBound.toExponential(3)}`,
    );
  }
  return { check: 3, passed: passed && Number.isFinite(worst), value: worst, limit: V1B_OUTER_LIMIT, detail: parts.join("; ") };
}

/**
 * V1b check 5: the solves from u = 0 and from the constant arm's field agree in uptake to 1e-9
 * relative, each uptake recomputed with the copy's operator at its own published field.
 */
export function check5FacetStarts(
  fromZero: { readonly copy: HarnessOperator; readonly u: Float64Array },
  fromConstantArm: { readonly copy: HarnessOperator; readonly u: Float64Array },
): CheckResult {
  const zero = harnessFluxTotals(fromZero.copy, fromZero.u).uptake;
  const second = harnessFluxTotals(fromConstantArm.copy, fromConstantArm.u).uptake;
  return result(
    5,
    Math.abs(second / zero - 1),
    START_AGREEMENT_LIMIT,
    `uptake from the constant arm's field over uptake from 0, minus 1 = ${String(second / zero - 1)}`,
  );
}

const bitsView = new DataView(new ArrayBuffer(8));

/** The adjacent double above (direction 1) or below (direction -1) a finite x. */
function adjacentDouble(x: number, direction: 1 | -1): number {
  if (!Number.isFinite(x)) throw new Error(`adjacent double of ${String(x)}`);
  if (x === 0) return direction * Number.MIN_VALUE;
  bitsView.setFloat64(0, x);
  const bits = bitsView.getBigUint64(0);
  // Away from zero adds one to the bit pattern; towards zero subtracts one.
  bitsView.setBigUint64(0, (x > 0) === (direction > 0) ? bits + 1n : bits - 1n);
  return bitsView.getFloat64(0);
}

export interface ReferenceRootInput {
  readonly label: string;
  /** The reference's s, and the residual f of its equation, recomputed by the caller's reference code. */
  readonly s: number;
  readonly residual: (s: number) => number;
}

/**
 * V1b check 10: each root the reference bisected changes the sign of its equation's residual across
 * adjacent doubles (f < 0 below, f >= 0 above, the root one of the pair), and on a growing row the
 * two growth-time quadratures agree within 1e-12 relative. Whether the root is the end with the
 * smaller residual is reported, not tested (V1b item 5 says "to adjacent doubles").
 */
export function check10References(
  roots: readonly ReferenceRootInput[],
  quadrature: null | { readonly timeS: number; readonly substitutionTimeS: number },
): CheckResult {
  const problems: string[] = [];
  let smallerKept = 0;
  for (const { label, s, residual } of roots) {
    const own = residual(s);
    const other = own < 0 ? adjacentDouble(s, 1) : adjacentDouble(s, -1);
    const otherResidual = residual(other);
    const changes = own < 0 ? otherResidual >= 0 : otherResidual < 0;
    if (!changes && problems.length < 5) {
      problems.push(`${label}: f(${String(s)}) = ${String(own)} and f(${String(other)}) = ${String(otherResidual)} do not change sign`);
    }
    if (Math.abs(own) <= Math.abs(otherResidual)) smallerKept++;
  }
  const allChange = roots.length > 0 && problems.length === 0;
  const agreement = quadrature === null ? 0 : Math.abs(quadrature.substitutionTimeS / quadrature.timeS - 1);
  return result(
    10,
    agreement,
    QUADRATURE_AGREEMENT_LIMIT,
    `${roots.length} bisected root(s), ${allChange ? "each changes the residual's sign across adjacent doubles" : problems.join("; ")}; ` +
      `the end with the smaller |f| kept at ${smallerKept} of ${roots.length}` +
      (quadrature === null
        ? "; no growth-time quadrature (static reference)"
        : `; substitution in s over Gauss-Legendre in R, minus 1 = ${String(quadrature.substitutionTimeS / quadrature.timeS - 1)}`),
    allChange,
  );
}

/** The committed digest of a V1-V3 row's field, and what a re-run directory holds for it. */
export interface RegressionDigest {
  readonly sha256: string;
  readonly bytes: number;
}

export interface RegressionRerun {
  /** The re-run row record's field digest; null when the row file is absent. */
  readonly recorded: RegressionDigest | null;
  /** The re-run field file hashed as read; null when it is absent. */
  readonly file: RegressionDigest | null;
}

export interface RegressionInput {
  /** field.sha256 and bytes of each committed row record in evidence/phase10-axisymmetric-v1/rows/. */
  readonly committed: ReadonlyMap<string, RegressionDigest>;
  /** Each row of the --regression directory, by id. */
  readonly rerun: ReadonlyMap<string, RegressionRerun>;
}

export interface RegressionReading {
  readonly check: 11;
  readonly registeredRows: number;
  readonly committedRows: number;
  readonly rerunRows: number;
  /** Rows whose re-run record, re-run field file and committed record agree in digest and length. */
  readonly equal: number;
  readonly passed: boolean;
  /** Re-run rows that are not V1-V3 rows (reported; they do not fail the check). */
  readonly unregistered: readonly string[];
  readonly problems: readonly string[];
}

/**
 * V1b check 11: after the V1b code, the 46 V1-V3 rows re-run by `rows` without `--set` reproduce
 * their committed fields. Every registered id must have a committed record and a re-run row and
 * field file, and the re-run record's field.sha256, the re-run field file's own digest and the
 * committed field.sha256 must be one value (lengths likewise).
 */
export function check11Regression(registeredIds: readonly string[], input: RegressionInput): RegressionReading {
  const problems: string[] = [];
  let equal = 0;
  for (const id of registeredIds) {
    const committed = input.committed.get(id);
    const rerun = input.rerun.get(id);
    if (committed === undefined) {
      problems.push(`${id}: no committed row record`);
      continue;
    }
    if (rerun === undefined || rerun.recorded === null) {
      problems.push(`${id}: not in the regression directory`);
      continue;
    }
    if (rerun.file === null) {
      problems.push(`${id}: the re-run field file is missing`);
      continue;
    }
    if (rerun.file.sha256 !== rerun.recorded.sha256 || rerun.file.bytes !== rerun.recorded.bytes) {
      problems.push(`${id}: the re-run field file is not the one its row records`);
      continue;
    }
    if (rerun.recorded.sha256 !== committed.sha256 || rerun.recorded.bytes !== committed.bytes) {
      problems.push(`${id}: re-run field ${rerun.recorded.sha256} (${rerun.recorded.bytes} bytes) differs from the committed ${committed.sha256} (${committed.bytes} bytes)`);
      continue;
    }
    equal++;
  }
  const registered = new Set(registeredIds);
  const unregistered = [...input.rerun.keys()].filter((id) => !registered.has(id)).sort();
  for (const id of input.committed.keys()) if (!registered.has(id)) problems.push(`${id}: a committed row record that is not a registered V1-V3 row`);
  return {
    check: 11,
    registeredRows: registeredIds.length,
    committedRows: input.committed.size,
    rerunRows: input.rerun.size,
    equal,
    passed: registeredIds.length > 0 && equal === registeredIds.length && problems.length === 0,
    unregistered,
    problems,
  };
}

// ---------------------------------------------------------------------------------------------
// The V4 checks (WP4 V4 protocol, registered 2026-12-01, items 2, 3 and 8). Checks 1, 2, 3 and 5
// reuse the functions above with the copy each arm needs: on top-terrace rows the copy below, with
// its own classification (check 12) and its own closure, core's alphaHK, its own bisection, F = 1 on
// its own top terraces and the window F elsewhere, in the solver's order of arithmetic; on v4u and
// v4k rows V1b's and V1-V3's copies unchanged. New here: the harness's own classifier, check 7 on
// top-terrace rows, check 8 with the end-time cut and the readout, check 12 and check 13.

/**
 * The numeric codes of the V4 field and events files (item 1, "coded as numbers"), restated from
 * the solver's record format so that this module imports nothing from solver-axi at run time; a
 * test compares them with the solver's constants.
 */
export const HARNESS_TERRACE_CODES = {
  classes: { none: 0, basalUp: 1, basalDown: 2, prismOut: 3, prismIn: 4, kink: 5, concave: 6 },
  ends: { axis: 0, mirror: 1, edge: 2, step: 3 },
  laws: { one: 0, basal: 1, prism: 2 },
} as const;

/** One run as check 12 compares it: class, line, first and last cell, the two end kinds, top. */
export interface HarnessTerraceRun {
  readonly kind: number;
  readonly line: number;
  readonly first: number;
  readonly last: number;
  readonly firstEnd: number;
  readonly lastEnd: number;
  readonly top: boolean;
}

export interface HarnessTerraceClassification {
  readonly nr: number;
  readonly nz: number;
  /** 1 on boundary cells: empty cells with a filled face neighbour (clause 1). */
  readonly boundary: Uint8Array;
  readonly cellClass: Uint8Array;
  /** Basal runs row by row from the mirror plane up, each from the axis out; then prism runs column by column. */
  readonly runs: readonly HarnessTerraceRun[];
  readonly topTerrace: Uint8Array;
  readonly law: Uint8Array;
}

/**
 * The harness's own classification (check 12), written from item 2's text with no runtime import
 * from solver-axi:
 *  1. A boundary cell is an empty cell with a filled face neighbour. The axis and the mirror plane
 *     are not faces.
 *  2. Exactly one filled face neighbour, in z: basal-facing, up if the ice is below, down if above.
 *     Exactly one, in r: prism-facing, out if the ice is at smaller r, in if larger. Filled
 *     neighbours in both r and z: a kink cell. Two along one direction only: a concave cell.
 *  3. A run is a maximal set of adjacent cells of the same facing and sense: along r in one row
 *     (basal), along z in one column (prism).
 *  4. A basal run that reaches i = 0 ends at the axis, a prism run that reaches j = 0 at the mirror
 *     plane. Any other end depends on the cell diagonally beyond it in the supporting row or column,
 *     the filled layer the run sits on: empty, an outside edge; filled, a step. A cell beyond the
 *     grid holds no ice.
 *  5. A top terrace is a run whose two ends are each the axis, the mirror plane or an outside edge.
 * A top-terrace run's cells take its facet's law (basal on basal-facing runs, prism on prism-facing
 * runs); every other boundary cell coefficient one.
 */
export function harnessClassifyTerraces(nr: number, nz: number, occupancy: ArrayLike<number>): HarnessTerraceClassification {
  if (occupancy.length !== nr * nz) throw new Error("harness classification: occupancy does not match the grid");
  const { classes, ends, laws } = HARNESS_TERRACE_CODES;
  const ice = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < nr && j < nz && occupancy[i + nr * j] === 1;
  const n = nr * nz;
  const boundary = new Uint8Array(n);
  const cellClass = new Uint8Array(n);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      if (ice(i, j)) continue;
      // ice(-1, j) and ice(i, -1) are false: nothing lies beyond the axis or the mirror plane.
      const inR = (ice(i - 1, j) ? 1 : 0) + (ice(i + 1, j) ? 1 : 0);
      const inZ = (ice(i, j - 1) ? 1 : 0) + (ice(i, j + 1) ? 1 : 0);
      if (inR + inZ === 0) continue;
      const p = i + nr * j;
      boundary[p] = 1;
      if (inR > 0 && inZ > 0) cellClass[p] = classes.kink;
      else if (inR === 2 || inZ === 2) cellClass[p] = classes.concave;
      else if (inZ === 1) cellClass[p] = ice(i, j - 1) ? classes.basalUp : classes.basalDown;
      else cellClass[p] = ice(i - 1, j) ? classes.prismOut : classes.prismIn;
    }
  }
  const beyond = (i: number, j: number): number => (ice(i, j) ? ends.step : ends.edge);
  const isTop = (end: number): boolean => end !== ends.step;
  const runs: HarnessTerraceRun[] = [];
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      const kind = cellClass[i + nr * j] as number;
      if (kind !== classes.basalUp && kind !== classes.basalDown) continue;
      if (i > 0 && cellClass[i - 1 + nr * j] === kind) continue;
      let last = i;
      while (last + 1 < nr && cellClass[last + 1 + nr * j] === kind) last++;
      const support = kind === classes.basalUp ? j - 1 : j + 1;
      const firstEnd = i === 0 ? ends.axis : beyond(i - 1, support);
      const lastEnd = beyond(last + 1, support);
      runs.push({ kind, line: j, first: i, last, firstEnd, lastEnd, top: isTop(firstEnd) && isTop(lastEnd) });
    }
  }
  for (let i = 0; i < nr; i++) {
    for (let j = 0; j < nz; j++) {
      const kind = cellClass[i + nr * j] as number;
      if (kind !== classes.prismOut && kind !== classes.prismIn) continue;
      if (j > 0 && cellClass[i + nr * (j - 1)] === kind) continue;
      let last = j;
      while (last + 1 < nz && cellClass[i + nr * (last + 1)] === kind) last++;
      const support = kind === classes.prismOut ? i - 1 : i + 1;
      const firstEnd = j === 0 ? ends.mirror : beyond(support, j - 1);
      const lastEnd = beyond(support, last + 1);
      runs.push({ kind, line: i, first: j, last, firstEnd, lastEnd, top: isTop(firstEnd) && isTop(lastEnd) });
    }
  }
  const topTerrace = new Uint8Array(n);
  const law = new Uint8Array(n);
  for (const run of runs) {
    if (!run.top) continue;
    const basal = run.kind === classes.basalUp || run.kind === classes.basalDown;
    for (let k = run.first; k <= run.last; k++) {
      const p = basal ? k + nr * run.line : run.line + nr * k;
      topTerrace[p] = 1;
      law[p] = basal ? laws.basal : laws.prism;
    }
  }
  return { nr, nz, boundary, cellClass, runs, topTerrace, law };
}

/** The top-terrace runs of a classification as check 12 compares them: [kind, line, first, last, firstEnd, lastEnd]. */
export function harnessTopRunCodes(classification: HarnessTerraceClassification): Array<[number, number, number, number, number, number]> {
  return classification.runs.filter((run) => run.top).map((run) => [run.kind, run.line, run.first, run.last, run.firstEnd, run.lastEnd]);
}

/** The rim top (item 5): the basal-up top-terrace run in the highest row, ties to the larger r; null when none. */
export function harnessRimTop(classification: HarnessTerraceClassification): HarnessTerraceRun | null {
  let best: HarnessTerraceRun | null = null;
  for (const run of classification.runs) {
    if (!run.top || run.kind !== HARNESS_TERRACE_CODES.classes.basalUp) continue;
    if (best === null || run.line > best.line || (run.line === best.line && run.last > best.last)) best = run;
  }
  return best;
}

/** A top-terrace copy: the operator, its own classification, the rule's F and the window F, s_P and the coefficients. */
export interface HarnessTopTerraceOperator extends HarnessOperator {
  readonly classification: HarnessTerraceClassification;
  /** The window F of each boundary cell before the top-terrace reset; areaFactor is the rule's F. */
  readonly windowAreaFactor: Float64Array;
  readonly surface: Float64Array;
  readonly coefficient: Float64Array;
}

/**
 * The copy of V4 item 2's closure at a field, with the harness's own classification: a top-terrace
 * cell takes core's alphaHK of its run's facet at its own surface value (the copy's bisection of V1b
 * item 2) with F = 1; every other boundary cell coefficient one, G = D A / (h/2 + F X0) with the
 * window F, its surface value the linear closure's s = sigma_P F X0 / (F X0 + h/2) (reported only).
 * Faces, signs, sums and order are harnessOperator's, so the entries read what the solver read.
 */
export function harnessTopTerraceOperator(
  grid: HarnessGrid,
  occupancy: Uint8Array,
  physics: HarnessPhysics,
  outer: AxiOuter,
  sigmaInfinity: number,
  closure: HarnessClosureField,
): HarnessTopTerraceOperator {
  const { nr, nz, re, ze, rc, zc } = grid;
  const n = nr * nz;
  if (closure.u.length !== n) throw new Error("harness top-terrace operator: the closure's field does not match the grid");
  const classification = harnessClassifyTerraces(nr, nz, occupancy);
  const { laws } = HARNESS_TERRACE_CODES;
  const D = physics.diffusivityM2S;
  const half = 0.5 * grid.cellSizeM;
  const kineticLength = physics.kineticLengthM;
  const volume = new Float64Array(n);
  const areaR = new Float64Array((nr + 1) * nz);
  const areaZ = new Float64Array(nr);
  for (let i = 0; i < nr; i++) {
    const r0 = re[i] as number;
    const r1 = re[i + 1] as number;
    areaZ[i] = Math.PI * (r1 * r1 - r0 * r0);
  }
  for (let j = 0; j < nz; j++) {
    const dz = (ze[j + 1] as number) - (ze[j] as number);
    for (let i = 0; i <= nr; i++) areaR[i + (nr + 1) * j] = 2 * Math.PI * (re[i] as number) * dz;
    for (let i = 0; i < nr; i++) {
      const r0 = re[i] as number;
      const r1 = re[i + 1] as number;
      volume[i + nr * j] = Math.PI * (r1 * r1 - r0 * r0) * dz;
    }
  }
  const crystalFace = (area: number, factor: number, coefficient: number): number => (D * area) / (half + (factor * kineticLength) / coefficient);
  const monopole = (area: number, halfCell: number, rhoSquared: number, extent: number): number => (D * area) / (halfCell + rhoSquared / extent);
  const basalArm = { kind: "uniform-facet", facet: "basal", set: "M1" } as const;
  const prismArm = { kind: "uniform-facet", facet: "prism", set: "M1" } as const;

  const active = new Uint8Array(n);
  const crystalFaces = new Uint8Array(n);
  const areaFactor = new Float64Array(n).fill(1);
  const windowAreaFactor = new Float64Array(n).fill(1);
  const surface = new Float64Array(n);
  const coefficients = new Float64Array(n);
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
      if (occupancy[p] === 1) {
        diag[p] = 1;
        continue;
      }
      active[p] = 1;
      const faces = harnessCrystalFaces(grid, occupancy, i, j);
      crystalFaces[p] = faces;
      const window = faces === 0 ? 1 : harnessAreaFactor(grid, occupancy, outer, i, j);
      windowAreaFactor[p] = window;
      const law = classification.law[p] as number;
      // F = 1 on the copy's own top terraces (the design note's facet clause); the window F elsewhere.
      const factor = faces !== 0 && law !== laws.one ? 1 : window;
      areaFactor[p] = factor;
      let coefficient = 1;
      if (faces !== 0) {
        const sigmaP = (closure.u[p] as number) + sigmaInfinity;
        if (law === laws.one) {
          surface[p] = (sigmaP * (factor * kineticLength)) / (factor * kineticLength + 1 * half);
        } else {
          const arm = law === laws.basal ? basalArm : prismArm;
          const s = harnessSurfaceValue(arm, closure.tempC, sigmaP, factor, half, kineticLength);
          coefficient = alphaHK(arm.facet, closure.tempC, s, arm.set);
          surface[p] = s;
        }
        coefficients[p] = coefficient;
      }
      let coupling = 0;
      let crystal = 0;
      let outerSum = 0;
      if (i > 0) {
        const area = areaR[i + (nr + 1) * j] as number;
        if (occupancy[p - 1] === 1) crystal += crystalFace(area, factor, coefficient);
        else {
          const g = (D * area) / ((rc[i] as number) - (rc[i - 1] as number));
          offW[p] = -g;
          coupling += g;
        }
      }
      if (i + 1 < nr) {
        const area = areaR[i + 1 + (nr + 1) * j] as number;
        if (occupancy[p + 1] === 1) crystal += crystalFace(area, factor, coefficient);
        else {
          const g = (D * area) / ((rc[i + 1] as number) - (rc[i] as number));
          offE[p] = -g;
          coupling += g;
        }
      } else if (outer.side !== "noflux") {
        const area = areaR[nr + (nr + 1) * j] as number;
        const halfCell = rOut - (rc[i] as number);
        const z = zc[j] as number;
        outerSum += outer.side === "dirichlet" ? (D * area) / halfCell : monopole(area, halfCell, rOut * rOut + z * z, rOut);
      }
      if (j > 0) {
        const area = areaZ[i] as number;
        if (occupancy[p - nr] === 1) crystal += crystalFace(area, factor, coefficient);
        else {
          const g = (D * area) / ((zc[j] as number) - (zc[j - 1] as number));
          offS[p] = -g;
          coupling += g;
        }
      }
      if (j + 1 < nz) {
        const area = areaZ[i] as number;
        if (occupancy[p + nr] === 1) crystal += crystalFace(area, factor, coefficient);
        else {
          const g = (D * area) / ((zc[j + 1] as number) - (zc[j] as number));
          offN[p] = -g;
          coupling += g;
        }
      } else if (outer.top !== "noflux") {
        const area = areaZ[i] as number;
        const halfCell = zOut - (zc[j] as number);
        const r = rc[i] as number;
        outerSum += outer.top === "dirichlet" ? (D * area) / halfCell : monopole(area, halfCell, r * r + zOut * zOut, zOut);
      }
      crystalG[p] = crystal;
      outerG[p] = outerSum;
      diag[p] = coupling + crystal + outerSum;
      rhs[p] = -crystal * sigmaInfinity;
    }
  }
  return {
    nr,
    nz,
    n,
    sigmaInfinity,
    cSatPerM3: physics.cSatPerM3,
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
    classification,
    windowAreaFactor,
    surface,
    coefficient: coefficients,
  };
}

/**
 * V4 check 7 on a top-terrace state: 1 <= F <= sqrt(2) on coefficient-one cells, F = 1 on the copy's
 * top-terrace cells, and the solver's F equals the copy's on every cell (V1-V3 check 7's 1e-12).
 */
export function check7TopTerraceAreaFactor(copy: HarnessTopTerraceOperator, solverFactors: Float64Array): CheckResult {
  let worst = 0;
  const problems: string[] = [];
  let coefficientOne = 0;
  let topTerrace = 0;
  let topWindowNotOne = 0;
  const flag = (message: string): void => {
    if (problems.length < 5) problems.push(message);
  };
  for (let p = 0; p < copy.n; p++) {
    if (copy.active[p] !== 1) continue;
    const mine = solverFactors[p] as number;
    const theirs = copy.areaFactor[p] as number;
    worst = Math.max(worst, Math.abs(mine - theirs));
    if (copy.crystalFaces[p] === 0) continue;
    if (copy.classification.topTerrace[p] === 1) {
      topTerrace++;
      if ((copy.windowAreaFactor[p] as number) !== 1) topWindowNotOne++;
      if (!(Math.abs(mine - 1) <= AREA_FACTOR_LIMIT)) flag(`F ${String(mine)} is not 1 on the copy's top-terrace cell ${p}`);
      continue;
    }
    coefficientOne++;
    if (!(mine >= 1 - AREA_FACTOR_LIMIT && mine <= Math.SQRT2 + AREA_FACTOR_LIMIT)) flag(`F ${String(mine)} outside [1, sqrt(2)] on coefficient-one cell ${p}`);
  }
  return result(
    7,
    worst,
    AREA_FACTOR_LIMIT,
    (problems.length === 0 ? "" : `${problems.join("; ")}; `) +
      `${coefficientOne} coefficient-one cells, ${topTerrace} top-terrace cells (${topWindowNotOne} with a window F other than one); largest |F - copy| ${String(worst)}`,
    problems.length === 0 && coefficientOne + topTerrace > 0,
  );
}

/** One V4 growth event as check 8 reads it from the events file. */
export interface TimedLedgerEvent {
  readonly index: number;
  readonly timeS: number;
  readonly stepS: number;
  readonly uptakeHalf: number;
  readonly converged: boolean;
  readonly end: "completion" | "cut" | "not-converged";
  readonly completed: ReadonlyArray<readonly [number, number, number]>;
  /** The fills at the solve, before the step: cell indices and values. */
  readonly fills: { readonly cells: readonly number[]; readonly values: readonly number[] };
}

/** A published V4 state as check 8 reads it: time, the event whose solve it holds, occupancy and fills. */
export interface TimedLedgerState {
  readonly label: string;
  readonly timeS: number;
  readonly eventIndex: number;
  readonly occupancy: Uint8Array;
  readonly fill: Float64Array;
  /** The copy's crystal faces at this state's occupancy (a fill belongs on a boundary cell). */
  readonly crystalFaces: Uint8Array;
}

/**
 * The ice ledger of V4 check 8 at a published state, recomputed with the copy's volumes: the start
 * and completed volumes from the cells, sum(f V) from the published fills, the credits (1 - f) V of
 * every completion before the state's event, and sum(U dt) / C_ICE from each earlier step's reported
 * uptake plus the state's own event's uptake over (t_state - t_event): the cut's supply at the end
 * time, the readout's partial step at a readout time.
 */
export function harnessTimedLedger(
  volume: Float64Array,
  nr: number,
  startCells: ReadonlyArray<readonly [number, number]>,
  state: TimedLedgerState,
  events: readonly TimedLedgerEvent[],
  cIcePerM3: number,
): LedgerReading {
  let start = 0;
  for (const [i, j] of startCells) start += volume[i + nr * j] as number;
  let completed = 0;
  let partial = 0;
  for (let p = 0; p < volume.length; p++) {
    if (state.occupancy[p] === 1) completed += volume[p] as number;
    const f = state.fill[p] as number;
    if (f !== 0) partial += f * (volume[p] as number);
  }
  let credits = 0;
  let supplied = 0;
  for (const event of events) {
    if (event.index > state.eventIndex) break;
    if (event.index < state.eventIndex) {
      for (const [i, j, f] of event.completed) credits += (1 - f) * (volume[i + nr * j] as number);
      supplied += (event.uptakeHalf * event.stepS) / cIcePerM3;
    } else {
      supplied += (event.uptakeHalf * (state.timeS - event.timeS)) / cIcePerM3;
    }
  }
  return {
    startVolumeHalfM3: start,
    completedVolumeHalfM3: completed,
    partialVolumeHalfM3: partial,
    creditsHalfM3: credits,
    suppliedHalfM3: supplied,
    imbalanceOverStart: (completed + partial - credits - (start + supplied)) / start,
  };
}

/**
 * V4 check 8: the growth ledger at each published state, with the cut's supply (or the readout's
 * partial step) included, to 1e-12 of the start volume; no fill exceeds one and fills lie only on
 * boundary cells; at 4 s and 8 s a fill at or above 1 - 1e-12 stays partial and is reported; at every
 * earlier event the completion rule holds (each completion's f in [1 - 1e-12, 1], every fill recorded
 * at a later solve below 1 - 1e-12, a completion event completes a cell over a positive step), and
 * event times follow one another from t = 0 to the cut at the end time.
 */
export function check8TimedGrowth(
  states: ReadonlyArray<{ readonly state: TimedLedgerState; readonly ledger: LedgerReading }>,
  events: readonly TimedLedgerEvent[],
  endTimeS: number,
): CheckResult {
  const problems: string[] = [];
  const flag = (message: string): void => {
    if (problems.length < 6) problems.push(message);
  };
  const atOne: string[] = [];
  for (const { state } of states) {
    let partialAtOne = 0;
    for (let p = 0; p < state.fill.length; p++) {
      const f = state.fill[p] as number;
      if (!(f >= 0 && f <= 1)) flag(`${state.label}: fill ${String(f)} outside [0, 1] at ${p}`);
      if (f !== 0 && (state.occupancy[p] === 1 || state.crystalFaces[p] === 0)) flag(`${state.label}: a fill on a cell that is not a boundary cell at ${p}`);
      if (f >= HARNESS_COMPLETION_FILL) partialAtOne++;
    }
    atOne.push(`${state.label} ${partialAtOne}`);
    if (!(state.eventIndex >= 0 && state.eventIndex < events.length)) flag(`${state.label}: event ${String(state.eventIndex)} is not an event of the row`);
    else if (!((events[state.eventIndex] as TimedLedgerEvent).timeS <= state.timeS)) flag(`${state.label}: its event starts after the state's time`);
  }
  if (events.length === 0) flag("no growth event");
  else if ((events[0] as TimedLedgerEvent).timeS !== 0) flag("the first event does not start at t = 0");
  events.forEach((event, index) => {
    if (event.index !== index) flag(`event ${index} is out of order`);
    for (const [, , f] of event.completed) if (!(f >= HARNESS_COMPLETION_FILL && f <= 1)) flag(`completion fill ${String(f)} at event ${index}`);
    if (index > 0) {
      for (const f of event.fills.values) if (!(f > 0 && f < HARNESS_COMPLETION_FILL)) flag(`fill ${String(f)} recorded at solve ${index} breaks the completion rule`);
    } else if (event.fills.values.length !== 0) {
      flag("the first solve records a fill");
    }
    const last = index === events.length - 1;
    if (!last) {
      if (event.end !== "completion") flag(`event ${index} ends by ${event.end} before the last event`);
      if (!(event.stepS > 0)) flag(`step ${String(event.stepS)} at event ${index} is not positive`);
      if (event.completed.length === 0) flag(`event ${index} completes no cell`);
      if ((events[index + 1] as TimedLedgerEvent).timeS !== event.timeS + event.stepS) flag(`event ${index + 1} does not start where event ${index} ends`);
    } else if (event.end === "cut") {
      if (event.completed.length !== 0) flag("the cut completes a cell");
      if (!(event.stepS >= 0) || event.stepS !== endTimeS - event.timeS) flag(`the cut's step ${String(event.stepS)} does not reach the end time`);
    } else {
      flag(`the last event ends by ${event.end}, not by the cut at the end time`);
    }
  });
  let worst = 0;
  const ledgers: string[] = [];
  for (const { state, ledger } of states) {
    worst = Math.max(worst, Math.abs(ledger.imbalanceOverStart));
    ledgers.push(
      `${state.label} (t ${String(state.timeS)} s): |completed + sum(f V) - credits - start - supplied| / start ${String(Math.abs(ledger.imbalanceOverStart))}, ` +
        `credits ${String(ledger.creditsHalfM3)} m^3 (half plane)`,
    );
  }
  return result(
    8,
    worst,
    LEDGER_LIMIT,
    `${ledgers.join("; ")}; fills at or above 1 - 1e-12 kept partial: ${atOne.join(", ")}` + (problems.length === 0 ? "" : `; ${problems.join("; ")}`),
    problems.length === 0 && states.length > 0,
  );
}

/**
 * V4 check 12 at a published state or fixed-shape solve: the harness's classification against the
 * solver's class and law, on every cell where either calls it a boundary cell (and every other cell
 * must be class none and law one on both). Returns the cells compared and the disagreements.
 */
export function harnessClassAgreement(
  classification: HarnessTerraceClassification,
  solverClass: Float64Array,
  solverLaw: Float64Array,
): { readonly boundaryCells: number; readonly classDisagreements: number; readonly lawDisagreements: number; readonly first: string | null } {
  let boundaryCells = 0;
  let classDisagreements = 0;
  let lawDisagreements = 0;
  let first: string | null = null;
  for (let p = 0; p < classification.cellClass.length; p++) {
    const mineClass = classification.cellClass[p] as number;
    const mineLaw = classification.law[p] as number;
    const theirClass = solverClass[p] as number;
    const theirLaw = solverLaw[p] as number;
    if (mineClass !== 0 || theirClass !== 0) boundaryCells++;
    if (mineClass !== theirClass) {
      classDisagreements++;
      first ??= `cell ${p}: class ${theirClass} (solver) against ${mineClass} (harness)`;
    }
    if (mineLaw !== theirLaw) {
      lawDisagreements++;
      first ??= `cell ${p}: law ${theirLaw} (solver) against ${mineLaw} (harness)`;
    }
  }
  return { boundaryCells, classDisagreements, lawDisagreements, first };
}

/** V4 check 12's result from its parts: published states and fixed-shape solves, and every solve's runs. */
export function check12Terraces(
  states: ReadonlyArray<{ readonly label: string; readonly agreement: ReturnType<typeof harnessClassAgreement> }>,
  solves: { readonly compared: number; readonly disagreeing: number; readonly first: string | null },
): CheckResult {
  let disagreements = solves.disagreeing;
  const parts: string[] = [];
  for (const { label, agreement } of states) {
    disagreements += agreement.classDisagreements + agreement.lawDisagreements;
    parts.push(
      `${label}: ${agreement.boundaryCells} boundary cells, ${agreement.classDisagreements} class and ${agreement.lawDisagreements} law disagreements` +
        (agreement.first === null ? "" : ` (first ${agreement.first})`),
    );
  }
  parts.push(
    `top-terrace runs at ${solves.compared} solves (occupancy rebuilt from the recorded completions): ${solves.disagreeing} disagree` +
      (solves.first === null ? "" : ` (first ${solves.first})`),
  );
  return result(12, disagreements, 0, parts.join("; "), states.length > 0 && solves.compared > 0);
}

/**
 * Check 13's bound in whole cells of h: the fewest core cells whose width reaches `requiredM`. A bound
 * within 1e-9 of a whole number of cells is that number (cases.ts's v4WholeCells reading of "exact on
 * every grid"); otherwise the next whole number above it (3 um is 7.5 cells of 0.4 um: 8 cells).
 */
export function v4MarginCellsRequired(requiredM: number, cellSizeM: number): number {
  if (!(Number.isFinite(requiredM) && requiredM > 0 && Number.isFinite(cellSizeM) && cellSizeM > 0)) {
    throw new Error(`check 13: bound ${String(requiredM)} m and cell size ${String(cellSizeM)} m must be positive and finite`);
  }
  const ratio = requiredM / cellSizeM;
  const whole = Math.round(ratio);
  return Math.abs(whole * cellSizeM - requiredM) <= 1e-9 * requiredM ? whole : Math.ceil(ratio);
}

/**
 * V4 check 13: at the end time every filled or partly filled cell lies at least `requiredM` inside the
 * uniform core, in r and in z (3 um; 2 um on uniform-facet rows); otherwise the row is invalid. The
 * core's cells are exactly h wide, so the margin is compared in whole cells (v4MarginCellsRequired):
 * the edges' differences round, and re[core] - re[k] reads 1.9999999999999995e-6 m for 5 cells of
 * 0.4 um and 2.9999999999999992e-6 m for 15 cells of 0.2 um, below a bound the margin meets exactly.
 * The margins in metres are reported beside the cells.
 */
export function check13CoreMargin(
  margin: { readonly marginRM: number; readonly marginZM: number; readonly marginRCells: number; readonly marginZCells: number },
  requiredM: number,
  cellSizeM: number,
): CheckResult {
  const least = Math.min(margin.marginRM, margin.marginZM);
  const requiredCells = v4MarginCellsRequired(requiredM, cellSizeM);
  const wholeCells = Number.isInteger(margin.marginRCells) && Number.isInteger(margin.marginZCells);
  return {
    check: 13,
    passed: Number.isFinite(least) && wholeCells && margin.marginRCells >= requiredCells && margin.marginZCells >= requiredCells,
    value: least,
    limit: requiredM,
    detail:
      `margin inside the uniform core at the end time: r ${margin.marginRCells} cells (${String(margin.marginRM)} m), ` +
      `z ${margin.marginZCells} cells (${String(margin.marginZM)} m), against at least ${String(requiredM)} m, ` +
      `${requiredCells} whole cells of ${String(cellSizeM)} m (compared in whole cells)`,
  };
}

// ---------------------------------------------------------------------------------------------
// V5 (WP4 V5 protocol, registered 2026-12-01, items 2, 3 and 7): the table's own copy of item 3 and
// the checks S, O1 to O4 and V5's check 8. The copy reads records and events only and imports nothing
// from crosscheck.ts or oracle.ts (Rule 9): it is written again from the protocol's text, with its own
// ring volumes (harnessGrid's edges), its own face test and its own reading rule. Checks 1, 2, 3 and 7
// on solver-axi rows are V1b's above (V1-V3's on control (b)); check 9 is the import-boundary test.
// Arithmetic follows the text's written order, left to right, as the producers' copy reads it.

/** A V5 check's result: S, O1 to O4, or V1b item 8's numbered checks. */
export interface V5CheckResult {
  readonly check: V5CheckId;
  readonly passed: boolean;
  readonly value: number | null;
  readonly limit: number | null;
  readonly detail: string;
}

/** A numbered check's result under its V5 id. */
export function v5Numbered(check: 1 | 2 | 3 | 7 | 8, checked: CheckResult): V5CheckResult {
  return { check, passed: checked.passed, value: checked.value, limit: checked.limit, detail: checked.detail };
}

/** The oracle's cell and one site's volume, (sqrt(3)/2) dx^3 (the table's copy). */
export const HARNESS_V5_DX_M = V5_ORACLE_DX_UM * 1e-6;
export const HARNESS_V5_SITE_VOLUME_M3 = (Math.sqrt(3) / 2) * HARNESS_V5_DX_M * HARNESS_V5_DX_M * HARNESS_V5_DX_M;

/** What the table reads of an oracle row's per-update record. */
export interface HarnessV5Record {
  readonly index: number;
  readonly tick: number;
  readonly simTimeSeconds: number;
  readonly attachedCount: number;
  readonly geometricMass: number;
  readonly fillLedger: number;
  readonly saturationClippedFill: number;
  readonly holeFillDeficit: number;
  readonly shape: { readonly zLayers: number; readonly r: number; readonly nCentral: number };
  readonly contact: boolean;
  readonly boundaryPixels: readonly number[];
  readonly demandRateSitesPerS: readonly number[];
  readonly demandRateTotalSitesPerS: number;
  readonly relaxation: { readonly converged: boolean; readonly residual: number | null; readonly divergenceResidual: number | null };
  readonly surface: null | { readonly stalled: boolean; readonly deltaTimeSeconds: number | null };
}

export interface HarnessV5Interval {
  readonly t1Index: number;
  readonly t2Index: number;
  readonly t1: number;
  readonly t2: number;
  readonly endTimeS: number;
  readonly m1Sites: number;
  readonly m2Sites: number;
  readonly m1M3: number;
  readonly m2M3: number;
  readonly geometricGrowthM3: number;
  readonly demandM3: number;
  readonly placedM3: number;
  readonly geometricGrowthSites: number;
  readonly demandSites: number;
  readonly placedSites: number;
  readonly t1Shape: { readonly zLayers: number; readonly r: number; readonly nCentral: number };
}

/** 19 + fillLedger + saturationClippedFill at a record (the table's copy). */
function harnessV5Demand(record: Pick<HarnessV5Record, "fillLedger" | "saturationClippedFill">): number {
  return V5_SEED_SITES + record.fillLedger + record.saturationClippedFill;
}

/** Item 3's interval, the table's copy: the first records whose geometric mass reaches each threshold; null when one is never reached. */
export function harnessV5Interval(records: readonly HarnessV5Record[], thresholdsSites: readonly [number, number]): HarnessV5Interval | null {
  let t1Index = -1;
  let t2Index = -1;
  for (let k = 0; k < records.length; k++) {
    const mass = (records[k] as HarnessV5Record).geometricMass;
    if (t1Index < 0 && mass >= thresholdsSites[0]) t1Index = k;
    if (t2Index < 0 && mass >= thresholdsSites[1]) t2Index = k;
  }
  if (t1Index < 0 || t2Index < 0) return null;
  const a = records[t1Index] as HarnessV5Record;
  const b = records[t2Index] as HarnessV5Record;
  const m1M3 = a.geometricMass * HARNESS_V5_SITE_VOLUME_M3;
  const m2M3 = b.geometricMass * HARNESS_V5_SITE_VOLUME_M3;
  const demandSites = harnessV5Demand(b) - harnessV5Demand(a);
  const placedSites = b.fillLedger - a.fillLedger;
  return {
    t1Index,
    t2Index,
    t1: a.simTimeSeconds,
    t2: b.simTimeSeconds,
    endTimeS: b.simTimeSeconds - a.simTimeSeconds,
    m1Sites: a.geometricMass,
    m2Sites: b.geometricMass,
    m1M3,
    m2M3,
    geometricGrowthM3: m2M3 - m1M3,
    demandM3: demandSites * HARNESS_V5_SITE_VOLUME_M3,
    placedM3: placedSites * HARNESS_V5_SITE_VOLUME_M3,
    geometricGrowthSites: b.geometricMass - a.geometricMass,
    demandSites,
    placedSites,
    t1Shape: { zLayers: a.shape.zLayers, r: a.shape.r, nCentral: a.shape.nCentral },
  };
}

export interface HarnessV5Cylinder {
  readonly c: number;
  readonly rEq: number;
  readonly k: number;
  readonly radiusM: number;
  readonly halfLengthM: number;
}

/** Item 3's start cylinder (the table's copy): c = zLayers dx/2, R_eq, k = c/R_eq, R = cbrt(m1/(2 pi k)), c_cyl = k R. */
export function harnessV5Cylinder(t1Shape: { readonly zLayers: number; readonly nCentral: number }, m1M3: number): HarnessV5Cylinder {
  const dx = HARNESS_V5_DX_M;
  const c = (t1Shape.zLayers * dx) / 2;
  const rEq = Math.sqrt((t1Shape.nCentral * (Math.sqrt(3) / 2) * dx * dx) / Math.PI);
  const k = c / rEq;
  const radius = Math.cbrt(m1M3 / (2 * Math.PI * k));
  return { c, rEq, k, radiusM: radius, halfLengthM: k * radius };
}

/** Item 3's grid (the table's copy), as a harnessGrid spec. */
export function harnessV5GridSpec(cylinder: HarnessV5Cylinder, m1M3: number, m2M3: number, cellSizeM: number): HarnessGridSpec & { readonly growthFactor: number } {
  const g = Math.cbrt(m2M3 / m1M3);
  const endR = V5_END_FACTOR * g * cylinder.radiusM;
  const endC = V5_END_FACTOR * g * cylinder.halfLengthM;
  const margin = Math.max(V5_MIN_MARGIN_CELLS, Math.ceil(Math.max(endR, endC) / (2 * cellSizeM)));
  const extent = V5_EXTENT_FACTOR * g * Math.max(cylinder.radiusM, cylinder.halfLengthM);
  return {
    cellSizeM,
    coreCellsR: Math.ceil(endR / cellSizeM) + margin,
    coreCellsZ: Math.ceil(endC / cellSizeM) + margin,
    extentRM: extent,
    extentZM: extent,
    growthFactor: g,
  };
}

/** A cell's ring volume on the copy's grid, half plane. */
function harnessCellVolume(grid: HarnessGrid, p: number): number {
  const i = p % grid.nr;
  const j = (p - i) / grid.nr;
  const r0 = grid.re[i] as number;
  const r1 = grid.re[i + 1] as number;
  return Math.PI * (r1 * r1 - r0 * r0) * ((grid.ze[j + 1] as number) - (grid.ze[j] as number));
}

export interface HarnessV5TopUp {
  readonly occupancy: Uint8Array;
  /** floor(R/h + 1e-9) by floor(c_cyl/h + 1e-9). */
  readonly floorCells: readonly [number, number];
  /** The boundary cells in index order. */
  readonly boundary: readonly number[];
  readonly floorHalfM3: number;
  readonly boundaryHalfM3: number;
  readonly f0: number;
  /** Whether f0 lies in [0, 1 - 1e-12). */
  readonly admissible: boolean;
}

/** Item 3's top-up start (the table's copy, with its own volumes and face test). */
export function harnessV5TopUp(grid: HarnessGrid, cylinder: HarnessV5Cylinder, m1M3: number): HarnessV5TopUp {
  const h = grid.cellSizeM;
  const nR = Math.floor(cylinder.radiusM / h + V5_FLOOR_SLACK);
  const nZ = Math.floor(cylinder.halfLengthM / h + V5_FLOOR_SLACK);
  const occupancy = new Uint8Array(grid.nr * grid.nz);
  let floorHalf = 0;
  for (let j = 0; j < grid.coreCellsZ; j++) {
    for (let i = 0; i < grid.coreCellsR; i++) {
      if (!(i + 0.5 < nR && j + 0.5 < nZ)) continue;
      occupancy[i + grid.nr * j] = 1;
    }
  }
  for (let p = 0; p < occupancy.length; p++) if (occupancy[p] === 1) floorHalf += harnessCellVolume(grid, p);
  const boundary: number[] = [];
  let boundaryHalf = 0;
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      if (harnessCrystalFaces(grid, occupancy, i, j) === 0) continue;
      const p = i + grid.nr * j;
      boundary.push(p);
      boundaryHalf += harnessCellVolume(grid, p);
    }
  }
  const f0 = (m1M3 / 2 - floorHalf) / boundaryHalf;
  return { occupancy, floorCells: [nR, nZ], boundary, floorHalfM3: floorHalf, boundaryHalfM3: boundaryHalf, f0, admissible: f0 >= 0 && f0 < V5_TOP_UP_LIMIT };
}

/** The volume of a published state, both halves, completed plus partial (the copy's volumes, index order). */
export function harnessV5StateVolume(grid: HarnessGrid, occupancy: ArrayLike<number>, fill: ArrayLike<number>): number {
  let half = 0;
  for (let p = 0; p < grid.nr * grid.nz; p++) {
    if (occupancy[p] === 1) half += harnessCellVolume(grid, p);
    else if ((fill[p] as number) !== 0) half += (fill[p] as number) * harnessCellVolume(grid, p);
  }
  return 2 * half;
}

/** sum(f V) over a fill, half plane, index order (the copy's volumes). */
export function harnessV5FillVolumeHalf(grid: HarnessGrid, fill: ArrayLike<number>): number {
  let half = 0;
  for (let p = 0; p < grid.nr * grid.nz; p++) if ((fill[p] as number) !== 0) half += (fill[p] as number) * harnessCellVolume(grid, p);
  return half;
}

/**
 * A row's own start volume (item 3), both halves: the start crystal's volume plus the start fill's, each
 * summed in index order with the copy's volumes, as the start rule builds it (V_floor + f0 V_boundary).
 */
export function harnessV5StartVolume(grid: HarnessGrid, occupancy: ArrayLike<number>, fill: ArrayLike<number>): number {
  let crystal = 0;
  for (let p = 0; p < grid.nr * grid.nz; p++) if (occupancy[p] === 1) crystal += harnessCellVolume(grid, p);
  return 2 * (crystal + harnessV5FillVolumeHalf(grid, fill));
}

/**
 * Check S (item 7): the table rebuilds a solver-axi row's start from its oracle record by item 3 with its
 * own volumes. The floor cylinder's cell counts equal the row's exactly (its published start cells are
 * the floor cylinder's), and f0 (the published fill, one value on exactly the floor cylinder's boundary
 * cells), the start volume against m1 and the first event's partial volume against the start fill's
 * agree within 1e-12 relative.
 */
export function checkV5Start(
  grid: HarnessGrid,
  topUp: HarnessV5TopUp,
  published: { readonly occupancy: Uint8Array; readonly fill: Float64Array },
  firstEventPartialHalfM3: number | null,
  m1M3: number,
): V5CheckResult {
  const problems: string[] = [];
  let worst = 0;
  const relative = (value: number, expected: number): number => (value === expected ? 0 : Math.abs(value - expected) / Math.abs(expected));
  const note = (value: number, label: string): void => {
    if (!(value <= worst)) worst = value;
    if (!(value <= V5_START_TOLERANCE)) problems.push(`${label} differs by ${String(value)} relative`);
  };
  // The floor cylinder's cells: counts in r and z, and the set.
  let rowCells = 0;
  let rowR = 0;
  let rowZ = 0;
  let sameCells = true;
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      const p = i + grid.nr * j;
      if (published.occupancy[p] === 1) {
        rowCells++;
        rowR = Math.max(rowR, i + 1);
        rowZ = Math.max(rowZ, j + 1);
      }
      if (published.occupancy[p] !== topUp.occupancy[p]) sameCells = false;
    }
  }
  const [nR, nZ] = topUp.floorCells;
  if (rowR !== nR || rowZ !== nZ || rowCells !== nR * nZ || !sameCells) {
    problems.push(`the row's start cells (${rowR} x ${rowZ}, ${rowCells} cells) are not the floor cylinder's ${nR} x ${nZ}`);
  }
  if (!topUp.admissible) problems.push(`the rebuilt f0 ${String(topUp.f0)} lies outside [0, 1 - 1e-12)`);
  // f0: one value on exactly the floor cylinder's boundary cells.
  const boundary = new Set(topUp.boundary);
  let filledCells = 0;
  let fillValue: number | null = null;
  let oneValue = true;
  let onBoundary = true;
  for (let p = 0; p < published.fill.length; p++) {
    const f = published.fill[p] as number;
    if (f === 0) continue;
    filledCells++;
    if (!boundary.has(p)) onBoundary = false;
    if (fillValue === null) fillValue = f;
    else if (f !== fillValue) oneValue = false;
  }
  if (fillValue === null) problems.push("the row has no start fill");
  else {
    if (!oneValue) problems.push("the start fill is not one value");
    if (!onBoundary || filledCells !== topUp.boundary.length) problems.push(`the start fill covers ${filledCells} cells, not the ${topUp.boundary.length} boundary cells of the floor cylinder`);
    note(relative(fillValue, topUp.f0), `f0 (${String(fillValue)} against ${String(topUp.f0)})`);
  }
  // The start volume against m1, from the published start with the copy's volumes.
  const startVolume = harnessV5StartVolume(grid, published.occupancy, published.fill);
  note(relative(startVolume, m1M3), `the start volume (${String(startVolume)} m^3 against m1 ${String(m1M3)} m^3)`);
  // The first event's partial volume against the start fill's.
  const fillHalf = harnessV5FillVolumeHalf(grid, published.fill);
  if (firstEventPartialHalfM3 === null) problems.push("the row has no first event");
  else if (fillHalf === 0) problems.push(`the start fill's volume is zero (first event's partial volume ${String(firstEventPartialHalfM3)} m^3)`);
  else note(relative(firstEventPartialHalfM3, fillHalf), `the first event's partial volume (${String(firstEventPartialHalfM3)} against the start fill's ${String(fillHalf)} m^3)`);
  return {
    check: "S",
    passed: problems.length === 0,
    value: worst,
    limit: V5_START_TOLERANCE,
    detail:
      `floor cylinder ${nR} x ${nZ}, f0 ${String(topUp.f0)} (table) against ${String(fillValue)} (row); start volume / m1 - 1 = ${String(startVolume / m1M3 - 1)}` +
      (problems.length === 0 ? "" : `; ${problems.join("; ")}`),
  };
}

/** O1 (item 7): at every record the published geometric mass equals 19 + fillLedger + holeFillDeficit within 1e-12 relative. */
export function checkV5O1(records: readonly HarnessV5Record[]): V5CheckResult {
  let worst = 0;
  let where = -1;
  for (const record of records) {
    const ledger = V5_SEED_SITES + record.fillLedger + record.holeFillDeficit;
    const deviation = record.geometricMass === ledger ? 0 : Math.abs(record.geometricMass - ledger) / Math.abs(ledger);
    if (!(deviation <= worst)) {
      worst = deviation;
      where = record.index;
    }
  }
  return {
    check: "O1",
    passed: records.length > 0 && Number.isFinite(worst) && worst <= V5_O1_LIMIT,
    value: records.length === 0 ? null : worst,
    limit: V5_O1_LIMIT,
    detail: `${records.length} records; largest |mass - (19 + fillLedger + holeFillDeficit)| / (19 + fillLedger + holeFillDeficit) ${String(worst)}${where < 0 ? "" : ` at record ${where}`}`,
  };
}

/** What O2 reads of a row's end (item 2). */
export interface HarnessV5End {
  readonly kind: string;
  readonly reason: string;
  readonly relaxation: unknown;
  readonly error: string | null;
}

/** Whether a record is item 2's stop: the upper threshold in mass, or (v5s-c7) the start time. */
export function harnessV5Stops(stop: V5OracleCase["stop"], record: Pick<HarnessV5Record, "geometricMass" | "simTimeSeconds">): boolean {
  return stop.kind === "mass" ? record.geometricMass >= stop.thresholdSites : record.simTimeSeconds >= stop.atOrAfterS;
}

/**
 * O2 (item 7): every record's relaxation report is converged, with published residual under 1e-9 and
 * divergence under 1e-7; no record before the stop has 17 layers or more or a contact; and the stop is
 * the registered one: the row ended at its stop, the last record is the first that meets the stop rule,
 * every earlier record was advanced without a stall, and the records follow one another (index and
 * update count k at record k). Every record counts as "before the stop", the stop's own record included,
 * since the stop follows its recording (oracle.ts reads item 2 the same way), so the layer and contact
 * tests run on every record.
 */
export function checkV5O2(stop: V5OracleCase["stop"], records: readonly HarnessV5Record[], end: HarnessV5End): V5CheckResult {
  const problems: string[] = [];
  const flag = (text: string): void => {
    if (problems.length < 6) problems.push(text);
  };
  let largestResidual = 0;
  let largestDivergence = 0;
  records.forEach((record, k) => {
    if (record.index !== k || record.tick !== k) flag(`record ${k} carries index ${String(record.index)} and update count ${String(record.tick)}`);
    const relaxation = record.relaxation;
    const residual = relaxation.residual;
    const divergence = relaxation.divergenceResidual;
    if (relaxation.converged !== true) flag(`record ${k}'s relaxation is not converged`);
    if (typeof residual !== "number" || !(residual < V5_O2_RESIDUAL_LIMIT)) flag(`record ${k}'s residual ${String(residual)} is not under 1e-9`);
    else largestResidual = Math.max(largestResidual, residual);
    if (typeof divergence !== "number" || !(divergence < V5_O2_DIVERGENCE_LIMIT)) flag(`record ${k}'s divergence ${String(divergence)} is not under 1e-7`);
    else largestDivergence = Math.max(largestDivergence, divergence);
    if (record.shape.zLayers >= V5_LAYER_LIMIT) flag(`record ${k} has ${record.shape.zLayers} layers`);
    if (record.contact !== false) flag(`record ${k} has a domain contact`);
    const last = k === records.length - 1;
    if (!last) {
      if (harnessV5Stops(stop, record)) flag(`record ${k} meets the stop rule before the last record`);
      if (record.surface === null) flag(`record ${k} before the stop has no surface report`);
      else if (record.surface.stalled !== false) flag(`update ${k} stalled`);
    } else {
      if (!harnessV5Stops(stop, record)) flag(`the last record ${k} does not meet the stop rule`);
      if (record.surface !== null) flag("the stop's record was advanced");
    }
  });
  if (records.length === 0) flag("no record");
  if (end.kind !== "registered") flag(`the row ended invalid: ${end.reason}${end.error === null ? "" : ` (${end.error})`}`);
  return {
    check: "O2",
    passed: problems.length === 0,
    value: largestDivergence,
    limit: V5_O2_DIVERGENCE_LIMIT,
    detail:
      `${records.length} records; largest residual ${String(largestResidual)} (under ${String(V5_O2_RESIDUAL_LIMIT)}), largest divergence ${String(largestDivergence)} (under ${String(V5_O2_DIVERGENCE_LIMIT)}); ` +
      `end: ${end.kind} (${end.reason})` +
      (problems.length === 0 ? "" : `; ${problems.join("; ")}`),
  };
}

/** c/a_c of a record (item 2): (zLayers / 2) / sqrt(r^2 + r + 1/3), the table's copy. */
export function harnessV5Compactness(shape: { readonly zLayers: number; readonly r: number }): number {
  const circumradius = Math.sqrt(shape.r * shape.r + shape.r + 1 / 3);
  return shape.zLayers / 2 / circumradius;
}

/** O3 (item 7): 0.5 <= c/a_c <= 2 at every record from t1 to t2, from the published zLayers and r. */
export function checkV5O3(records: readonly HarnessV5Record[], interval: HarnessV5Interval | null): V5CheckResult & { readonly least: number | null; readonly largest: number | null } {
  if (interval === null) return { check: "O3", passed: false, value: null, limit: null, detail: "no interval: a threshold is never reached", least: null, largest: null };
  let least = Infinity;
  let largest = -Infinity;
  let outside = 0;
  for (let k = interval.t1Index; k <= interval.t2Index; k++) {
    const value = harnessV5Compactness((records[k] as HarnessV5Record).shape);
    least = Math.min(least, value);
    largest = Math.max(largest, value);
    if (!(value >= V5_COMPACT_LOW && value <= V5_COMPACT_HIGH)) outside++;
  }
  return {
    check: "O3",
    passed: outside === 0,
    value: null,
    limit: null,
    detail: `c/a_c from ${String(least)} to ${String(largest)} over records ${interval.t1Index} to ${interval.t2Index}; ${outside} outside [${V5_COMPACT_LOW}, ${V5_COMPACT_HIGH}]`,
    least,
    largest,
  };
}

/** The fifteen keys modeRecord() has at the V5 commit (O4), restated here; a test reads them off a production solver. */
export const HARNESS_V5_MODE_KEYS = [
  "steppingMode",
  "relaxationMode",
  "boundaryZeroCrossing",
  "cflFill",
  "zeroTimeTopologyUpdates",
  "farFieldUpdates",
  "zeroCrossingCompletions",
  "lastUpdateKind",
  "lastUpdateFillStepSeconds",
  "lastUpdateShellTargetDifference",
  "lastRelaxationExtrapolations",
  "lastRelaxationRestarts",
  "lastRelaxationExtrapolationMilliseconds",
  "lastRelaxationZeroCrossingCompletionsFinalSweep",
  "lastRelaxationZeroCrossingCompletionsAllSweeps",
] as const;

/** Item 2's constructor options for an oracle row (the table's copy), every key explicit. */
export function harnessV5OracleOptions(row: Pick<V5OracleCase, "surfacePolicy" | "dims" | "dxUm" | "tempC" | "sigmaInfinity" | "cflFill">): Record<string, unknown> {
  const dims = { nx: row.dims, ny: row.dims, nz: row.dims };
  return {
    surfacePolicy: row.surfacePolicy,
    paramSet: "M1",
    dims,
    domain: "hexPrism",
    center: domainCenter(dims),
    farField: "monopole-matched",
    dxUm: row.dxUm,
    pressurePa: V5_PRESSURE_PA,
    tempC: row.tempC,
    sigmaInfinity: row.sigmaInfinity,
    seedRadius: V5_SEED_RADIUS,
    seedThickness: V5_SEED_THICKNESS,
    cflFill: row.cflFill,
    relaxTol: V5_RELAX_TOL,
    divTol: V5_DIV_TOL,
    relaxMaxSweeps: V5_RELAX_MAX_SWEEPS,
    noiseEpsilon: V5_NOISE_EPSILON,
    rngSeed: V5_RNG_SEED,
  };
}

/**
 * O4 (item 7): the published options equal item 2's list key for key and the seed has 19 sites; both
 * mode records hold exactly the fifteen keys and read fill-cfl, plain and throw as exact strings, the
 * registered cflFill, the three counts zero and, at the stop, lastUpdateKind fill-cfl. The value of
 * lastRelaxationExtrapolationMilliseconds is never read (only that the key is there).
 */
export function checkV5O4(
  row: Pick<V5OracleCase, "surfacePolicy" | "dims" | "dxUm" | "tempC" | "sigmaInfinity" | "cflFill">,
  published: { readonly options: unknown; readonly seedSites: unknown; readonly modes: { readonly atConstruction: unknown; readonly atStop: unknown } | undefined },
): V5CheckResult {
  const problems: string[] = [];
  const expected = harnessV5OracleOptions(row);
  const options = published.options as Record<string, unknown> | null | undefined;
  if (options === null || typeof options !== "object" || Array.isArray(options)) problems.push("no published options");
  else {
    const keys = Object.keys(options).sort();
    const wanted = Object.keys(expected).sort();
    if (JSON.stringify(keys) !== JSON.stringify(wanted)) problems.push(`the options hold keys ${JSON.stringify(keys)}, not item 2's ${JSON.stringify(wanted)}`);
    for (const key of wanted) {
      if (JSON.stringify(options[key]) !== JSON.stringify(expected[key])) problems.push(`option ${key} is ${JSON.stringify(options[key])}, not item 2's ${JSON.stringify(expected[key])}`);
    }
  }
  if (published.seedSites !== V5_SEED_SITES) problems.push(`the seed has ${String(published.seedSites)} sites, not 19`);
  const modeKeys = [...HARNESS_V5_MODE_KEYS].sort();
  const modes = published.modes;
  for (const [label, record] of [
    ["at construction", modes?.atConstruction],
    ["at the stop", modes?.atStop],
  ] as const) {
    if (record === null || typeof record !== "object" || Array.isArray(record)) {
      problems.push(`no mode record ${label}`);
      continue;
    }
    const mode = record as Record<string, unknown>;
    const keys = Object.keys(mode).sort();
    if (JSON.stringify(keys) !== JSON.stringify(modeKeys)) problems.push(`the mode record ${label} holds keys ${JSON.stringify(keys)}, not the fifteen`);
    if (mode["steppingMode"] !== "fill-cfl") problems.push(`steppingMode ${label} is ${JSON.stringify(mode["steppingMode"])}`);
    if (mode["relaxationMode"] !== "plain") problems.push(`relaxationMode ${label} is ${JSON.stringify(mode["relaxationMode"])}`);
    if (mode["boundaryZeroCrossing"] !== "throw") problems.push(`boundaryZeroCrossing ${label} is ${JSON.stringify(mode["boundaryZeroCrossing"])}`);
    if (mode["cflFill"] !== row.cflFill) problems.push(`cflFill ${label} is ${JSON.stringify(mode["cflFill"])}, not ${String(row.cflFill)}`);
    for (const count of ["zeroTimeTopologyUpdates", "farFieldUpdates", "zeroCrossingCompletions"]) {
      if (mode[count] !== 0) problems.push(`${count} ${label} is ${JSON.stringify(mode[count])}, not 0`);
    }
  }
  const atStop = modes?.atStop as Record<string, unknown> | undefined;
  if (atStop !== undefined && atStop !== null && atStop["lastUpdateKind"] !== "fill-cfl") problems.push(`lastUpdateKind at the stop is ${JSON.stringify(atStop["lastUpdateKind"])}, not fill-cfl`);
  return {
    check: "O4",
    passed: problems.length === 0,
    value: null,
    limit: null,
    detail: problems.length === 0 ? "options equal item 2's list key for key; seed 19 sites; both mode records hold the fifteen keys and the default modes, counts zero, the stop's update fill-cfl" : problems.join("; "),
  };
}

/** One solver-axi event as V5's check 8 reads it from the events file. */
export interface HarnessV5LedgerEvent {
  readonly index: number;
  readonly timeS: number;
  readonly stepS: number;
  readonly uptakeHalf: number;
  readonly converged: boolean;
  readonly end: "completion" | "cut" | "not-converged";
  readonly completed: ReadonlyArray<readonly [number, number, number]>;
  readonly fills: { readonly cells: readonly number[]; readonly values: readonly number[] };
  readonly partialVolumeHalfM3: number;
}

/**
 * V5's ledger (check 8, item 7) at the end state, with the copy's volumes: completed volume plus sum(f V)
 * minus the credits, against the start crystal plus the start fill plus sum(U dt) / C_ICE over the steps
 * and the cut's supply, over the start volume m1/2.
 */
export function harnessV5Ledger(
  grid: HarnessGrid,
  start: { readonly occupancy: Uint8Array; readonly fill: Float64Array },
  final: { readonly timeS: number; readonly eventIndex: number; readonly occupancy: Uint8Array; readonly fill: Float64Array },
  events: readonly HarnessV5LedgerEvent[],
  cIcePerM3: number,
  m1M3: number,
): { readonly startHalfM3: number; readonly startFillHalfM3: number; readonly completedHalfM3: number; readonly partialHalfM3: number; readonly creditsHalfM3: number; readonly suppliedHalfM3: number; readonly imbalanceOverM1Half: number } {
  let startHalf = 0;
  let completed = 0;
  for (let p = 0; p < grid.nr * grid.nz; p++) {
    if (start.occupancy[p] === 1) startHalf += harnessCellVolume(grid, p);
    if (final.occupancy[p] === 1) completed += harnessCellVolume(grid, p);
  }
  const startFill = harnessV5FillVolumeHalf(grid, start.fill);
  const partial = harnessV5FillVolumeHalf(grid, final.fill);
  let credits = 0;
  let supplied = 0;
  for (const event of events) {
    if (event.index > final.eventIndex) break;
    if (event.index < final.eventIndex) {
      for (const [i, j, f] of event.completed) credits += (1 - f) * harnessCellVolume(grid, i + grid.nr * j);
      supplied += (event.uptakeHalf * event.stepS) / cIcePerM3;
    } else {
      supplied += (event.uptakeHalf * (final.timeS - event.timeS)) / cIcePerM3;
    }
  }
  return {
    startHalfM3: startHalf,
    startFillHalfM3: startFill,
    completedHalfM3: completed,
    partialHalfM3: partial,
    creditsHalfM3: credits,
    suppliedHalfM3: supplied,
    imbalanceOverM1Half: (completed + partial - credits - (startHalf + startFill + supplied)) / (m1M3 / 2),
  };
}

/**
 * V5's check 8 (item 7): V1b item 8's ledger with the start fill in the start term, over m1/2, the cut's
 * supply counted as V4 check 8 does, to 1e-12; no fill exceeds one and fills lie only on boundary cells;
 * the first solve's fills equal the published start fill (V4's rule, "the first solve records no fill",
 * becomes this), every later solve's fills lie in (0, 1 - 1e-12), each completion's f in [1 - 1e-12, 1];
 * events follow one another from t = 0 to the cut at the end time.
 */
export function checkV5Growth(
  final: { readonly label: string; readonly occupancy: Uint8Array; readonly fill: Float64Array; readonly crystalFaces: Uint8Array },
  startFill: Float64Array,
  events: readonly HarnessV5LedgerEvent[],
  endTimeS: number,
  ledger: ReturnType<typeof harnessV5Ledger>,
): V5CheckResult {
  const problems: string[] = [];
  const flag = (text: string): void => {
    if (problems.length < 6) problems.push(text);
  };
  let partialAtOne = 0;
  for (let p = 0; p < final.fill.length; p++) {
    const f = final.fill[p] as number;
    if (!(f >= 0 && f <= 1)) flag(`${final.label}: fill ${String(f)} outside [0, 1] at ${p}`);
    if (f !== 0 && (final.occupancy[p] === 1 || final.crystalFaces[p] === 0)) flag(`${final.label}: a fill on a cell that is not a boundary cell at ${p}`);
    if (f >= HARNESS_COMPLETION_FILL) partialAtOne++;
  }
  if (events.length === 0) flag("no growth event");
  else if ((events[0] as HarnessV5LedgerEvent).timeS !== 0) flag("the first event does not start at t = 0");
  events.forEach((event, index) => {
    if (event.index !== index) flag(`event ${index} is out of order`);
    for (const [, , f] of event.completed) if (!(f >= HARNESS_COMPLETION_FILL && f <= 1)) flag(`completion fill ${String(f)} at event ${index}`);
    if (index > 0) {
      for (const f of event.fills.values) if (!(f > 0 && f < HARNESS_COMPLETION_FILL)) flag(`fill ${String(f)} recorded at solve ${index} breaks the completion rule`);
    } else {
      // The first solve's fills are the start fill, cell for cell and value for value.
      const cells: number[] = [];
      const values: number[] = [];
      for (let p = 0; p < startFill.length; p++) {
        if ((startFill[p] as number) === 0) continue;
        cells.push(p);
        values.push(startFill[p] as number);
      }
      if (JSON.stringify(cells) !== JSON.stringify(event.fills.cells) || values.some((value, k) => !Object.is(value, event.fills.values[k]))) {
        flag("the first solve's fills are not the published start fill");
      }
    }
    const last = index === events.length - 1;
    if (!last) {
      if (event.end !== "completion") flag(`event ${index} ends by ${event.end} before the last event`);
      if (!(event.stepS > 0)) flag(`step ${String(event.stepS)} at event ${index} is not positive`);
      if (event.completed.length === 0) flag(`event ${index} completes no cell`);
      if ((events[index + 1] as HarnessV5LedgerEvent).timeS !== event.timeS + event.stepS) flag(`event ${index + 1} does not start where event ${index} ends`);
    } else if (event.end === "cut") {
      if (event.completed.length !== 0) flag("the cut completes a cell");
      if (!(event.stepS >= 0) || event.stepS !== endTimeS - event.timeS) flag(`the cut's step ${String(event.stepS)} does not reach the end time`);
    } else {
      flag(`the last event ends by ${event.end}, not by the cut at the end time`);
    }
  });
  const deviation = Math.abs(ledger.imbalanceOverM1Half);
  return {
    check: 8,
    passed: problems.length === 0 && Number.isFinite(deviation) && deviation <= LEDGER_LIMIT,
    value: deviation,
    limit: LEDGER_LIMIT,
    detail:
      `|completed + sum(f V) - credits - (start + start fill + supplied)| / (m1/2) ${String(deviation)}; start fill ${String(ledger.startFillHalfM3)} m^3, ` +
      `credits ${String(ledger.creditsHalfM3)} m^3 (half plane); fills at or above 1 - 1e-12 kept partial at the end: ${partialAtOne}` +
      (problems.length === 0 ? "" : `; ${problems.join("; ")}`),
  };
}

/** The table's copy of the readings of v5s-c7 (item 3): points in sites, the reading rule and the equal start. */
export type HarnessV5Point = readonly [number, number, number];

export function harnessV5Points(records: readonly HarnessV5Record[]): HarnessV5Point[] {
  return records.map((record) => [record.simTimeSeconds, record.geometricMass, harnessV5Demand(record)] as const);
}

/** The reading at t: the first consecutive pair with t_(k-1) <= t <= t_k, weight 0 on equal times; null after the last start. */
export function harnessV5ReadingAt(points: readonly HarnessV5Point[], t: number): readonly [number, number] | null {
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1] as HarnessV5Point;
    const b = points[k] as HarnessV5Point;
    if (!(a[0] <= t && t <= b[0])) continue;
    const w = b[0] === a[0] ? 0 : (t - a[0]) / (b[0] - a[0]);
    return [a[1] + w * (b[1] - a[1]), a[2] + w * (b[2] - a[2])];
  }
  return null;
}

/** The equal start: where the geometric reading equals `massSites`, by the same rule on mass. */
export function harnessV5EqualStart(points: readonly HarnessV5Point[], massSites: number): number | null {
  for (let k = 1; k < points.length; k++) {
    const a = points[k - 1] as HarnessV5Point;
    const b = points[k] as HarnessV5Point;
    if (!(a[1] <= massSites && massSites <= b[1])) continue;
    const w = b[1] === a[1] ? 0 : (massSites - a[1]) / (b[1] - a[1]);
    return a[0] + w * (b[0] - a[0]);
  }
  return null;
}

export interface HarnessV5SteppingWindow {
  readonly from: number;
  readonly to: number;
  readonly growthSites: number | null;
  readonly demandSites: number | null;
  readonly xG: number | null;
  readonly xD: number | null;
}

/** v5s-c7's equal-start and fixed-time readings against v5o-c7's interval (the table's copy). */
export function harnessV5Stepping(
  stepping: readonly HarnessV5Record[],
  against: HarnessV5Interval,
): { readonly equalStartS: number | null; readonly equalStart: HarnessV5SteppingWindow | null; readonly fixedTime: HarnessV5SteppingWindow } {
  const points = harnessV5Points(stepping);
  const window = (from: number, to: number): HarnessV5SteppingWindow => {
    const a = harnessV5ReadingAt(points, from);
    const b = harnessV5ReadingAt(points, to);
    const growthSites = a === null || b === null ? null : b[0] - a[0];
    const demandSites = a === null || b === null ? null : b[1] - a[1];
    return {
      from,
      to,
      growthSites,
      demandSites,
      xG: growthSites === null ? null : growthSites / against.geometricGrowthSites - 1,
      xD: demandSites === null ? null : demandSites / against.demandSites - 1,
    };
  };
  const equalStartS = harnessV5EqualStart(points, against.m1Sites);
  return { equalStartS, equalStart: equalStartS === null ? null : window(equalStartS, equalStartS + against.endTimeS), fixedTime: window(against.t1, against.t2) };
}

/** Item 5's oracle readings (the table's copy): box fill at t1, and the kinetic demand and time-mean pixels by class over [t1, t2). */
export function harnessV5OracleReadings(records: readonly HarnessV5Record[], interval: HarnessV5Interval): {
  readonly boxFillAtT1: number;
  readonly demandShare: readonly number[];
  readonly meanPixels: readonly number[];
  readonly pixelShare: readonly number[];
} {
  const a = records[interval.t1Index] as HarnessV5Record;
  const r = a.shape.r;
  const boxFillAtT1 = a.attachedCount / (a.shape.zLayers * (3 * r * r + 3 * r + 1));
  const demand = [0, 0, 0, 0];
  const pixels = [0, 0, 0, 0];
  let total = 0;
  let duration = 0;
  for (let k = interval.t1Index; k < interval.t2Index; k++) {
    const record = records[k] as HarnessV5Record;
    const dt = record.surface?.deltaTimeSeconds ?? Number.NaN;
    total += record.demandRateTotalSitesPerS * dt;
    for (let c = 0; c < 4; c++) {
      demand[c] = (demand[c] as number) + (record.demandRateSitesPerS[c] as number) * dt;
      pixels[c] = (pixels[c] as number) + (record.boundaryPixels[c] as number) * dt;
    }
    duration += dt;
  }
  const meanPixels = pixels.map((value) => value / duration);
  const all = meanPixels.reduce((sum, value) => sum + value, 0);
  return { boxFillAtT1, demandShare: demand.map((value) => value / total), meanPixels, pixelShare: meanPixels.map((value) => value / all) };
}

// ---------------------------------------------------------------------------------------------
// January (WP4 January protocol, registered 2026-12-01, items 2, 3 and 8): the harness's own copies
// of the all-top classification, the slope window walk, tilt, g, composite closure and F per arm,
// written from items 2 and 3 with no runtime import from solver-axi (types only), in the solver's
// order of arithmetic, so that a recomputed outer measure near 1e-11 reads what the solver read and t
// and g compare bit for bit (check 12). The classes are V4's (harnessClassifyTerraces, item 2 keeps
// V4 item 2's clauses 1 and 2); core's alphaHK is called unprepared, as in the V1b and V4 copies.
// Checks 1, 2, 3 and 5 reuse the functions above with this copy's operator, check 7 is V4's on
// all-top rows and V1-V3's on slope rows, check 12 is check12Stepped below and check 13 is V4's.
// Numerics and development evidence only: no physical or validation claim.

/** Item 2's x_s and a, restated from the protocol (a test compares them with the solver's): numerical choices, non-transferable. */
export const HARNESS_SLOPE_SURFACE_DIFFUSION_LENGTH_M = 1e-8;
export const HARNESS_SLOPE_STEP_HEIGHT_BASAL_M = 3.7e-10;
export const HARNESS_SLOPE_STEP_HEIGHT_PRISM_M = 3.9e-10;

function harnessFacingBasal(cellClass: number): boolean {
  const { classes } = HARNESS_TERRACE_CODES;
  return cellClass === classes.basalUp || cellClass === classes.basalDown;
}

function harnessFacingPrism(cellClass: number): boolean {
  const { classes } = HARNESS_TERRACE_CODES;
  return cellClass === classes.prismOut || cellClass === classes.prismIn;
}

/**
 * all-top's classification (item 2): V4's classification (harnessClassifyTerraces) with every run a
 * top terrace, V4's control 1 classifier. Every basal- or prism-facing cell lies in a run, so every
 * one takes its facing's law (basal on basal-facing cells of either sense, prism on prism-facing
 * cells); kink and concave cells take coefficient one. It reads no run end.
 */
export function harnessAllTopClassification(nr: number, nz: number, occupancy: ArrayLike<number>): HarnessTerraceClassification {
  const registered = harnessClassifyTerraces(nr, nz, occupancy);
  const { laws } = HARNESS_TERRACE_CODES;
  const runs = registered.runs.map((run) => ({ ...run, top: true }));
  const topTerrace = new Uint8Array(nr * nz);
  const law = new Uint8Array(nr * nz);
  for (const run of runs) {
    const basal = harnessFacingBasal(run.kind);
    for (let k = run.first; k <= run.last; k++) {
      const p = basal ? k + nr * run.line : run.line + nr * k;
      topTerrace[p] = 1;
      law[p] = basal ? laws.basal : laws.prism;
    }
  }
  return { ...registered, runs, topTerrace, law };
}

/** slope's law codes by class (item 2): basal-facing cells the basal law, prism-facing cells the prism law, inside the composite; every other cell one. */
export function harnessSlopeLawCodes(cellClass: ArrayLike<number>): Uint8Array {
  const { laws } = HARNESS_TERRACE_CODES;
  const law = new Uint8Array(cellClass.length);
  for (let p = 0; p < cellClass.length; p++) {
    const kind = cellClass[p] as number;
    law[p] = harnessFacingBasal(kind) ? laws.basal : harnessFacingPrism(kind) ? laws.prism : laws.one;
  }
  return law;
}

/** slope's classification: V4's classes and runs (a record) with slope's law codes by class and no top-terrace cell. */
export function harnessSlopeClassification(nr: number, nz: number, occupancy: ArrayLike<number>): HarnessTerraceClassification {
  const registered = harnessClassifyTerraces(nr, nz, occupancy);
  return { ...registered, topTerrace: new Uint8Array(nr * nz), law: harnessSlopeLawCodes(registered.cellClass) };
}

// The WP4 follow-up protocol on corner cells (registered 2026-12-05), items 1, 2 and 8: the harness's
// own copy of corner-basal, written from its item 2 with no runtime import from solver-axi. corner-basal
// is all-top, except that kink and concave cells take core's M1 basal law at their own surface value
// (V1b item 2's closure, the copy's bisection) with the window F they have under all-top. Every other
// cell, law and area factor is all-top's: facing cells of either sense take their facing's M1 law with
// F = 1. F follows the class, never the law. Numerics and development evidence only.

/** True on a facing class: basal-up, basal-down, prism-out or prism-in (V4 item 2, clause 2). */
export function harnessFacingClass(cellClass: number): boolean {
  return harnessFacingBasal(cellClass) || harnessFacingPrism(cellClass);
}

/** True on a corner class: kink or concave (V4 item 2, clause 2). */
export function harnessCornerClass(cellClass: number): boolean {
  const { classes } = HARNESS_TERRACE_CODES;
  return cellClass === classes.kink || cellClass === classes.concave;
}

/**
 * corner-basal's classification (follow-up item 2): January's all-top classification (every run a top
 * terrace) with the basal law on every kink and concave cell, in a new law array; runs, top flags and
 * classes all-top's, which is never written.
 */
export function harnessCornerBasalClassification(nr: number, nz: number, occupancy: ArrayLike<number>): HarnessTerraceClassification {
  const allTop = harnessAllTopClassification(nr, nz, occupancy);
  const { laws } = HARNESS_TERRACE_CODES;
  const law = Uint8Array.from(allTop.law);
  for (let p = 0; p < law.length; p++) if (harnessCornerClass(allTop.cellClass[p] as number)) law[p] = laws.basal;
  return { ...allTop, law };
}

/** K = floor(R_w / h + 1e-9) (item 2). */
export function harnessSlopeWindowCells(cellSizeM: number, tiltWindowM: number): number {
  return Math.floor(tiltWindowM / cellSizeM + 1e-9);
}

/** Why one side of a window stopped: K steps reached, a convex edge, the axis or mirror plane, or the grid's edge. */
export type HarnessWalkStop = "reach" | "convex" | "axis" | "edge";

export interface HarnessSlopeWindow {
  /** Along the face, m, the cell centre: the grid's rc on basal-facing, zc on prism-facing cells. */
  readonly x: readonly number[];
  /** The surface point in the start cell's sense, m. Points in the walk's order: own, toward, away. */
  readonly y: readonly number[];
  /** How the side toward the axis or mirror plane stopped, then the side away. */
  readonly stops: readonly [HarnessWalkStop, HarnessWalkStop];
}

/**
 * The window of facing cell `p` (item 3, "Surface point" and "Window"), written from the text:
 *  - The surface point of facing cell (i, j) with fill f: basal-up ze[j] + h f, basal-down
 *    ze[j+1] - h f, prism-out re[i] + h f, prism-in re[i+1] - h f, at the cell centre along the face
 *    (the grid's rc on basal and zc on prism faces).
 *  - From the cell, walk one column (basal) or row (prism) at a time, at most K steps toward the
 *    axis or mirror plane, then at most K away. At each step read the supporting layer's cell in the
 *    next column or row: below the current point for basal-up, above for basal-down, at smaller r for
 *    prism-out, at larger r for prism-in. Empty: a convex edge, and the walk stops. Filled: the next
 *    point is the first empty cell reached by climbing from the current point's level (up, down,
 *    outward or inward by sense), the level cell itself when that is empty. The walk also stops at
 *    the axis, the mirror plane (no mirrored points) and the grid's edge. Every point reached counts,
 *    whatever its class, with its surface point in the start cell's sense.
 */
export function harnessSlopeWindow(
  grid: Pick<HarnessGrid, "nr" | "nz" | "re" | "ze" | "rc" | "zc" | "cellSizeM">,
  occupancy: ArrayLike<number>,
  fill: ArrayLike<number>,
  p: number,
  cellClass: number,
  windowCells: number,
): HarnessSlopeWindow {
  const { nr, nz, re, ze, rc, zc } = grid;
  const h = grid.cellSizeM;
  const { classes } = HARNESS_TERRACE_CODES;
  const basal = harnessFacingBasal(cellClass);
  if (!basal && !harnessFacingPrism(cellClass)) throw new Error(`harness slope window: class ${String(cellClass)} at cell ${p} is not a facing class`);
  const ice = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < nr && j < nz && occupancy[i + nr * j] === 1;
  // The surface point in the start cell's sense, at (i, j) with that cell's own fill.
  const point = (i: number, j: number): number => {
    const f = fill[i + nr * j] as number;
    if (cellClass === classes.basalUp) return (ze[j] as number) + h * f;
    if (cellClass === classes.basalDown) return (ze[j + 1] as number) - h * f;
    if (cellClass === classes.prismOut) return (re[i] as number) + h * f;
    return (re[i + 1] as number) - h * f;
  };
  const along = (i: number, j: number): number => (basal ? (rc[i] as number) : (zc[j] as number));
  // The supporting layer relative to the next column or row at the current level, and the climbing direction.
  const supportDi = cellClass === classes.prismOut ? -1 : cellClass === classes.prismIn ? 1 : 0;
  const supportDj = cellClass === classes.basalUp ? -1 : cellClass === classes.basalDown ? 1 : 0;
  const climbDi = -supportDi;
  const climbDj = -supportDj;
  const i0 = p % nr;
  const j0 = (p - i0) / nr;
  const x: number[] = [along(i0, j0)];
  const y: number[] = [point(i0, j0)];
  const stops: HarnessWalkStop[] = [];
  for (const direction of [-1, 1]) {
    let ic = i0;
    let jc = j0;
    let stop: HarnessWalkStop = "reach";
    for (let step = 1; step <= windowCells; step++) {
      const ni = basal ? ic + direction : ic;
      const nj = basal ? jc : jc + direction;
      if (ni < 0 || nj < 0) {
        stop = "axis";
        break;
      }
      if (ni >= nr || nj >= nz) {
        stop = "edge";
        break;
      }
      if (!ice(ni + supportDi, nj + supportDj)) {
        stop = "convex";
        break;
      }
      let li = ni;
      let lj = nj;
      while (ice(li, lj)) {
        li += climbDi;
        lj += climbDj;
      }
      if (li < 0 || lj < 0) {
        stop = "axis";
        break;
      }
      if (li >= nr || lj >= nz) {
        stop = "edge";
        break;
      }
      x.push(along(li, lj));
      y.push(point(li, lj));
      ic = li;
      jc = lj;
    }
    stops.push(stop);
  }
  return { x, y, stops: [stops[0] as HarnessWalkStop, stops[1] as HarnessWalkStop] };
}

/**
 * t (item 3, "Tilt"): |sxy / sxx| of the unweighted least-squares line through the window's points,
 * in metres, coordinates relative to the cell's own point (the first), means taken first; zero for one point.
 */
export function harnessSlopeTilt(window: Pick<HarnessSlopeWindow, "x" | "y">): number {
  const { x, y } = window;
  const n = x.length;
  if (n < 2) return 0;
  const x0 = x[0] as number;
  const y0 = y[0] as number;
  let xMean = 0;
  let yMean = 0;
  for (let k = 0; k < n; k++) {
    xMean += (x[k] as number) - x0;
    yMean += (y[k] as number) - y0;
  }
  xMean /= n;
  yMean /= n;
  let sxx = 0;
  let sxy = 0;
  for (let k = 0; k < n; k++) {
    const dx = (x[k] as number) - x0 - xMean;
    sxx += dx * dx;
    sxy += dx * ((y[k] as number) - y0 - yMean);
  }
  return Math.abs(sxy / sxx);
}

/**
 * g (item 2): u = x_s t / a and g = u tanh(1 / u), g(0) = 0, x_s 10 nm, a 0.37 nm on basal-facing and
 * 0.39 nm on prism-facing cells. A non-finite or negative t is refused (item 3 stops the run there).
 */
export function harnessSlopeG(t: number, cellClass: number): number {
  if (!Number.isFinite(t) || !(t >= 0)) throw new Error(`harness slope: the tilt ${String(t)} is not finite and non-negative (item 3 stops the run)`);
  const a = harnessFacingBasal(cellClass) ? HARNESS_SLOPE_STEP_HEIGHT_BASAL_M : harnessFacingPrism(cellClass) ? HARNESS_SLOPE_STEP_HEIGHT_PRISM_M : Number.NaN;
  if (!(a > 0)) throw new Error(`harness slope: class ${String(cellClass)} is not a facing class`);
  if (!(t > 0)) return 0;
  const u = (HARNESS_SLOPE_SURFACE_DIFFUSION_LENGTH_M * t) / a;
  return u * Math.tanh(1 / u);
}

/** Every facing boundary cell of an occupancy under slope, in index order, with its window, t and g (from the given fills). */
export interface HarnessSlopeCells {
  readonly windowCells: number;
  readonly cells: Int32Array;
  readonly classes: Uint8Array;
  /** The window's points (the cell's own included). */
  readonly points: Uint16Array;
  readonly tilt: Float64Array;
  readonly g: Float64Array;
  /** 1 when a convex edge stopped a side of the window before K steps. */
  readonly convex: Uint8Array;
  /** g on every grid cell, zero off the facing cells (the copy's closure reads it). */
  readonly gByCell: Float64Array;
}

/** slope's cells at one solve (items 2 and 3): each facing boundary cell's window, t and g from the occupancy and these fills. */
export function harnessSlopeCells(
  grid: Pick<HarnessGrid, "nr" | "nz" | "re" | "ze" | "rc" | "zc" | "cellSizeM">,
  occupancy: ArrayLike<number>,
  fill: ArrayLike<number>,
  classification: Pick<HarnessTerraceClassification, "boundary" | "cellClass">,
  windowCells: number,
): HarnessSlopeCells {
  const n = grid.nr * grid.nz;
  const cells: number[] = [];
  for (let p = 0; p < n; p++) {
    if (classification.boundary[p] !== 1) continue;
    const kind = classification.cellClass[p] as number;
    if (harnessFacingBasal(kind) || harnessFacingPrism(kind)) cells.push(p);
  }
  const classes = new Uint8Array(cells.length);
  const points = new Uint16Array(cells.length);
  const tilt = new Float64Array(cells.length);
  const g = new Float64Array(cells.length);
  const convex = new Uint8Array(cells.length);
  const gByCell = new Float64Array(n);
  cells.forEach((p, k) => {
    const kind = classification.cellClass[p] as number;
    const window = harnessSlopeWindow(grid, occupancy, fill, p, kind, windowCells);
    const t = harnessSlopeTilt(window);
    classes[k] = kind;
    points[k] = window.x.length;
    tilt[k] = t;
    g[k] = harnessSlopeG(t, kind);
    convex[k] = window.stops[0] === "convex" || window.stops[1] === "convex" ? 1 : 0;
    gByCell[p] = g[k] as number;
  });
  return { windowCells, cells: Int32Array.from(cells), classes, points, tilt, g, convex, gByCell };
}

/** c(s) = g + (1 - g) alphaHK(facet, T, s, M1), slope's composite (item 2), in the solver's order; core's alphaHK called unprepared. */
export function harnessCompositeCoefficient(facet: "basal" | "prism", tempC: number, g: number, s: number): number {
  return g + (1 - g) * alphaHK(facet, tempC, s, "M1");
}

/**
 * The copy's composite surface value (item 3, "Closure"): V1b item 2's bisection on
 * (sigma_P - s) / (h/2) = c(s) s / (F X0) over [0, sigma_P] to adjacent doubles, keeping the end with
 * the smaller residual (the lower on a tie); zero when sigma_P <= 0. The copy's own bisection.
 */
export function harnessCompositeSurfaceValue(
  facet: "basal" | "prism",
  tempC: number,
  g: number,
  sigmaP: number,
  areaFactor: number,
  halfWidthM: number,
  kineticLengthM: number,
): number {
  if (!(sigmaP > 0)) return 0;
  const kinetic = areaFactor * kineticLengthM;
  const residual = (s: number): number => (sigmaP - s) / halfWidthM - (harnessCompositeCoefficient(facet, tempC, g, s) * s) / kinetic;
  let low = 0;
  let high = sigmaP;
  for (let step = 0; ; step++) {
    if (step > 4096) throw new Error("harness composite closure: bisection did not reach adjacent doubles");
    const middle = 0.5 * (low + high);
    if (middle === low || middle === high) break;
    if (residual(middle) > 0) low = middle;
    else high = middle;
  }
  return Math.abs(residual(low)) <= Math.abs(residual(high)) ? low : high;
}

/**
 * The arm a stepped copy closes: all-top (its own classification), the follow-up's corner-basal (its own
 * classification) or slope with g per cell (harnessSlopeCells' gByCell).
 */
export type HarnessSteppedArm = { readonly kind: "all-top" } | { readonly kind: "corner-basal" } | { readonly kind: "slope"; readonly gByCell: ArrayLike<number> };

/**
 * The copy's law-bearing classification of an occupancy under a stepped arm. Every kind is named and
 * anything else is refused by name, so a new kind never falls through to another arm's classification
 * (follow-up item 1; the challenge's should-fix 1).
 */
export function harnessSteppedClassification(nr: number, nz: number, occupancy: ArrayLike<number>, arm: HarnessSteppedArm): HarnessTerraceClassification {
  switch (arm.kind) {
    case "all-top":
      return harnessAllTopClassification(nr, nz, occupancy);
    case "corner-basal":
      return harnessCornerBasalClassification(nr, nz, occupancy);
    case "slope":
      return harnessSlopeClassification(nr, nz, occupancy);
    default:
      throw new Error(`harness stepped operator: there is no copy of the ${String((arm as { kind?: unknown }).kind)} arm`);
  }
}

/**
 * The copy of January's closure at a field (items 2 and 3). all-top: its own classification (every
 * run a top terrace); a facing cell takes core's alphaHK of its facing at its own surface value (the
 * copy's bisection of V1b item 2) with F = 1; kink and concave cells coefficient one with the window
 * F. slope: V4's classes; a facing cell takes c(s) = g + (1 - g) alphaHK(facet, T, s, M1) with its g
 * and the window F (the copy's composite bisection); kink and concave cells coefficient one with the
 * window F. A coefficient-one cell's surface value is the linear closure's (reported only). Faces,
 * signs, sums and order are harnessTopTerraceOperator's, so the entries read what the solver read.
 * corner-basal (follow-up item 2): all-top's classification with the basal law on kink and concave
 * cells, which take core's basal alphaHK at their own surface value with the window F; facing cells as
 * all-top's. F is read from the class, never the law: F = 1 on facing cells, the window F on kink and
 * concave cells. Every arm is named; another kind is refused (harnessSteppedClassification).
 */
export function harnessSteppedOperator(
  grid: HarnessGrid,
  occupancy: Uint8Array,
  physics: HarnessPhysics,
  outer: AxiOuter,
  sigmaInfinity: number,
  closure: HarnessClosureField,
  arm: HarnessSteppedArm,
): HarnessTopTerraceOperator {
  const { nr, nz, re, ze, rc, zc } = grid;
  const n = nr * nz;
  if (closure.u.length !== n) throw new Error("harness stepped operator: the closure's field does not match the grid");
  if (arm.kind === "slope" && arm.gByCell.length !== n) throw new Error("harness stepped operator: g does not match the grid");
  const classification = harnessSteppedClassification(nr, nz, occupancy, arm);
  const { laws } = HARNESS_TERRACE_CODES;
  const D = physics.diffusivityM2S;
  const half = 0.5 * grid.cellSizeM;
  const kineticLength = physics.kineticLengthM;
  const volume = new Float64Array(n);
  const areaR = new Float64Array((nr + 1) * nz);
  const areaZ = new Float64Array(nr);
  for (let i = 0; i < nr; i++) {
    const r0 = re[i] as number;
    const r1 = re[i + 1] as number;
    areaZ[i] = Math.PI * (r1 * r1 - r0 * r0);
  }
  for (let j = 0; j < nz; j++) {
    const dz = (ze[j + 1] as number) - (ze[j] as number);
    for (let i = 0; i <= nr; i++) areaR[i + (nr + 1) * j] = 2 * Math.PI * (re[i] as number) * dz;
    for (let i = 0; i < nr; i++) {
      const r0 = re[i] as number;
      const r1 = re[i + 1] as number;
      volume[i + nr * j] = Math.PI * (r1 * r1 - r0 * r0) * dz;
    }
  }
  const crystalFace = (area: number, factor: number, coefficient: number): number => (D * area) / (half + (factor * kineticLength) / coefficient);
  const monopole = (area: number, halfCell: number, rhoSquared: number, extent: number): number => (D * area) / (halfCell + rhoSquared / extent);
  const basalArm = { kind: "uniform-facet", facet: "basal", set: "M1" } as const;
  const prismArm = { kind: "uniform-facet", facet: "prism", set: "M1" } as const;

  const active = new Uint8Array(n);
  const crystalFaces = new Uint8Array(n);
  const areaFactor = new Float64Array(n).fill(1);
  const windowAreaFactor = new Float64Array(n).fill(1);
  const surface = new Float64Array(n);
  const coefficients = new Float64Array(n);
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
      if (occupancy[p] === 1) {
        diag[p] = 1;
        continue;
      }
      active[p] = 1;
      const faces = harnessCrystalFaces(grid, occupancy, i, j);
      crystalFaces[p] = faces;
      const window = faces === 0 ? 1 : harnessAreaFactor(grid, occupancy, outer, i, j);
      windowAreaFactor[p] = window;
      const law = classification.law[p] as number;
      // all-top: F = 1 on its facing cells (every run a top terrace), the window F elsewhere; corner-basal:
      // F = 1 on facing cells and the window F on kink and concave cells, read from the class, never the law
      // (its kink and concave cells carry the basal law); slope: the window F everywhere.
      const factor =
        arm.kind === "all-top"
          ? faces !== 0 && law !== laws.one
            ? 1
            : window
          : arm.kind === "corner-basal"
            ? faces !== 0 && harnessFacingClass(classification.cellClass[p] as number)
              ? 1
              : window
            : window;
      areaFactor[p] = factor;
      let coefficient = 1;
      if (faces !== 0) {
        const sigmaP = (closure.u[p] as number) + sigmaInfinity;
        if (law === laws.one) {
          surface[p] = (sigmaP * (factor * kineticLength)) / (factor * kineticLength + 1 * half);
        } else if (arm.kind === "all-top" || arm.kind === "corner-basal") {
          // A facet law at the cell's own surface value: all-top's facing cells (F = 1), and corner-basal's
          // facing cells (F = 1) and kink and concave cells (the basal law, the window F).
          const facetArm = law === laws.basal ? basalArm : prismArm;
          const s = harnessSurfaceValue(facetArm, closure.tempC, sigmaP, factor, half, kineticLength);
          coefficient = alphaHK(facetArm.facet, closure.tempC, s, facetArm.set);
          surface[p] = s;
        } else if (arm.kind === "slope") {
          const facet = law === laws.basal ? "basal" : "prism";
          const g = arm.gByCell[p] as number;
          if (!(g >= 0 && g <= 1)) throw new Error(`harness stepped operator: g ${String(g)} at cell ${p} lies outside [0, 1]`);
          const s = harnessCompositeSurfaceValue(facet, closure.tempC, g, sigmaP, factor, half, kineticLength);
          coefficient = harnessCompositeCoefficient(facet, closure.tempC, g, s);
          surface[p] = s;
        } else {
          throw new Error(`harness stepped operator: there is no closure of the ${String((arm as { kind?: unknown }).kind)} arm`);
        }
        coefficients[p] = coefficient;
      }
      let coupling = 0;
      let crystal = 0;
      let outerSum = 0;
      if (i > 0) {
        const area = areaR[i + (nr + 1) * j] as number;
        if (occupancy[p - 1] === 1) crystal += crystalFace(area, factor, coefficient);
        else {
          const g = (D * area) / ((rc[i] as number) - (rc[i - 1] as number));
          offW[p] = -g;
          coupling += g;
        }
      }
      if (i + 1 < nr) {
        const area = areaR[i + 1 + (nr + 1) * j] as number;
        if (occupancy[p + 1] === 1) crystal += crystalFace(area, factor, coefficient);
        else {
          const g = (D * area) / ((rc[i + 1] as number) - (rc[i] as number));
          offE[p] = -g;
          coupling += g;
        }
      } else if (outer.side !== "noflux") {
        const area = areaR[nr + (nr + 1) * j] as number;
        const halfCell = rOut - (rc[i] as number);
        const z = zc[j] as number;
        outerSum += outer.side === "dirichlet" ? (D * area) / halfCell : monopole(area, halfCell, rOut * rOut + z * z, rOut);
      }
      if (j > 0) {
        const area = areaZ[i] as number;
        if (occupancy[p - nr] === 1) crystal += crystalFace(area, factor, coefficient);
        else {
          const g = (D * area) / ((zc[j] as number) - (zc[j - 1] as number));
          offS[p] = -g;
          coupling += g;
        }
      }
      if (j + 1 < nz) {
        const area = areaZ[i] as number;
        if (occupancy[p + nr] === 1) crystal += crystalFace(area, factor, coefficient);
        else {
          const g = (D * area) / ((zc[j + 1] as number) - (zc[j] as number));
          offN[p] = -g;
          coupling += g;
        }
      } else if (outer.top !== "noflux") {
        const area = areaZ[i] as number;
        const halfCell = zOut - (zc[j] as number);
        const r = rc[i] as number;
        outerSum += outer.top === "dirichlet" ? (D * area) / halfCell : monopole(area, halfCell, r * r + zOut * zOut, zOut);
      }
      crystalG[p] = crystal;
      outerG[p] = outerSum;
      diag[p] = coupling + crystal + outerSum;
      rhs[p] = -crystal * sigmaInfinity;
    }
  }
  return {
    nr,
    nz,
    n,
    sigmaInfinity,
    cSatPerM3: physics.cSatPerM3,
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
    classification,
    windowAreaFactor,
    surface,
    coefficient: coefficients,
  };
}

/**
 * Follow-up check 7 on a corner-basal state (follow-up item 8): F read from the copy's class, never the
 * law. F = 1 on every facing cell; the window F, inside [1, sqrt(2)], on every kink and concave cell; and
 * the solver's F equal to the copy's on every empty cell (V1-V3 check 7's 1e-12). The kink and concave
 * cells whose window F is one, which no F = 1 mutation could move, are counted and reported.
 */
export function check7CornerBasalAreaFactor(copy: HarnessTopTerraceOperator, solverFactors: Float64Array): CheckResult {
  const { classes } = HARNESS_TERRACE_CODES;
  let worst = 0;
  const problems: string[] = [];
  let facing = 0;
  let kink = 0;
  let concave = 0;
  let cornerWindowOne = 0;
  const flag = (message: string): void => {
    if (problems.length < 5) problems.push(message);
  };
  for (let p = 0; p < copy.n; p++) {
    if (copy.active[p] !== 1) continue;
    const mine = solverFactors[p] as number;
    const theirs = copy.areaFactor[p] as number;
    worst = Math.max(worst, Math.abs(mine - theirs));
    if (copy.crystalFaces[p] === 0) continue;
    const kind = copy.classification.cellClass[p] as number;
    if (harnessCornerClass(kind)) {
      if (kind === classes.kink) kink++;
      else concave++;
      const window = copy.windowAreaFactor[p] as number;
      if (window === 1) cornerWindowOne++;
      if (!(Math.abs(mine - window) <= AREA_FACTOR_LIMIT)) flag(`F ${String(mine)} is not the window F ${String(window)} on the copy's ${kind === classes.kink ? "kink" : "concave"} cell ${p}`);
      if (!(mine >= 1 - AREA_FACTOR_LIMIT && mine <= Math.SQRT2 + AREA_FACTOR_LIMIT)) flag(`F ${String(mine)} outside [1, sqrt(2)] on corner cell ${p}`);
      continue;
    }
    if (harnessFacingClass(kind)) {
      facing++;
      if (!(Math.abs(mine - 1) <= AREA_FACTOR_LIMIT)) flag(`F ${String(mine)} is not 1 on the copy's facing cell ${p}`);
      continue;
    }
    flag(`boundary cell ${p} has no facing, kink or concave class in the copy`);
  }
  return result(
    7,
    worst,
    AREA_FACTOR_LIMIT,
    (problems.length === 0 ? "" : `${problems.join("; ")}; `) +
      `${facing} facing cells (F = 1), ${kink} kink and ${concave} concave cells (the window F, read from the class; ${cornerWindowOne} with a window F of one); largest |F - copy| ${String(worst)}`,
    problems.length === 0 && facing + kink + concave > 0,
  );
}

/**
 * January check 12 from its parts (item 8): the copy's classes and laws against the solver's at
 * every published state; all-top's runs against the solver's at every solve (occupancy rebuilt from
 * the recorded completions); slope's t and g against the solver's at every solve, bit for bit, from
 * that occupancy and the recorded fills. The value is the count of disagreements.
 */
export function check12Stepped(
  states: ReadonlyArray<{ readonly label: string; readonly agreement: ReturnType<typeof harnessClassAgreement> }>,
  runs: null | { readonly compared: number; readonly disagreeing: number; readonly first: string | null },
  slope: null | { readonly solves: number; readonly cells: number; readonly disagreeing: number; readonly first: string | null },
): CheckResult {
  let disagreements = 0;
  const parts: string[] = [];
  for (const { label, agreement } of states) {
    disagreements += agreement.classDisagreements + agreement.lawDisagreements;
    parts.push(
      `${label}: ${agreement.boundaryCells} boundary cells, ${agreement.classDisagreements} class and ${agreement.lawDisagreements} law disagreements` +
        (agreement.first === null ? "" : ` (first ${agreement.first})`),
    );
  }
  if (runs !== null) {
    disagreements += runs.disagreeing;
    parts.push(`all-top runs at ${runs.compared} solves (occupancy rebuilt from the recorded completions): ${runs.disagreeing} disagree` + (runs.first === null ? "" : ` (first ${runs.first})`));
  }
  if (slope !== null) {
    disagreements += slope.disagreeing;
    parts.push(
      `slope t and g at ${slope.solves} solves (${slope.cells} facing cells, from the rebuilt occupancy and the recorded fills): ${slope.disagreeing} disagree` +
        (slope.first === null ? "" : ` (first ${slope.first})`),
    );
  }
  const compared = (runs?.compared ?? 0) + (slope?.solves ?? 0);
  return result(12, disagreements, 0, parts.join("; "), states.length > 0 && compared > 0 && (runs === null) !== (slope === null));
}

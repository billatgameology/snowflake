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

import { C_ICE, alphaHK, cSat, diffusivity, kineticLength, vKin } from "@vcc/core";
import type { AxiArm, AxiOuter } from "@vcc/solver-axi";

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

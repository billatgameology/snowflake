// January's rules for stepped surfaces (WP4 January protocol, registered 2026-12-01, items 1 to 3),
// written from the protocol's text. Both arms keep V4's classes (terrace.ts, V4 item 2 clauses 1 and 2).
//
// all-top (item 2): every run a top terrace, the classifier of V4's control 1 (everyTerraceTop):
// V4's runs with every top flag set, and terrace.ts's law per cell from those runs. Basal- and
// prism-facing cells of either sense take core's M1 law for their facing with F = 1; kink and concave
// cells take coefficient one with the window F. It reads no run end and has no parameter.
//
// slope (items 2 and 3): basal- and prism-facing cells take c(s) = g + (1 - g) alphaHK(facet, T, s, M1)
// (kinetics.ts), kink and concave cells coefficient one, every boundary cell with the window F. Here:
//  - Surface point of facing cell (i, j) with fill f: basal-up ze[j] + h f, basal-down ze[j+1] - h f,
//    prism-out re[i] + h f, prism-in re[i+1] - h f, at the cell centre along the face,
//    0.5 (re[i] + re[i+1]) on basal and 0.5 (ze[j] + ze[j+1]) on prism faces (the grid's rc and zc).
//  - Window: from the cell, walk one column (basal) or row (prism) at a time, at most K steps toward
//    the axis or mirror plane, then at most K away, K = floor(R_w / h + 1e-9). At each step read the
//    supporting layer's cell in the next column or row: below the current point for basal-up, above
//    for basal-down, at smaller r for prism-out, at larger r for prism-in. Empty: the surface turns
//    down (a convex edge, V4's outside edge) and the walk stops. Filled: the next point is the first
//    empty cell reached by climbing from the current point's level (up, down, outward or inward by
//    sense), the level cell itself when that is empty. The walk also stops at the axis, the mirror
//    plane (no mirrored points) and the grid's edge. Every point reached counts, whatever its class,
//    with its surface point in the start cell's sense.
//  - Tilt: t = |sxy / sxx| of the unweighted least-squares line through the points, in metres, with
//    coordinates relative to the cell's own point, points in the walk's order (own, toward, away) and
//    means taken first; t = 0 for one point.
//  - g: u = x_s t / a and g = u tanh(1 / u), g(0) = 0, x_s 10 nm on both facets, a 0.37 nm on
//    basal-facing and 0.39 nm on prism-facing cells. A non-finite t stops the run by name
//    (AXI_SLOPE_NON_FINITE_TILT).
// g is computed once per event from the occupancy and fills at that event's solve, before the solve,
// and held through the solve, the step and any readout in it; it never reads the field (growth.ts).
//
// Each piece is a separate export, and newton.ts's steppedProblem calls each through this module's
// exports, so that a module replacement of one of them (January item 8's controls) reaches the
// solver. The x_s, a and R_w are this plan's numerical choices, R_w non-transferable (Rule 11).
//
// corner-basal (WP4 follow-up protocol on corner cells, registered 2026-12-05, items 1 to 3): one more
// export, the corner-basal classification: allTopClassification's result with TERRACE_LAW_BASAL on
// every cell whose class is TERRACE_KINK or TERRACE_CONCAVE, in a new law array; runs, top flags and
// classes are all-top's, so terraceAreaFactors keeps the window F on those cells, and all-top's own
// result is never written. It reads the occupancy only (no fill, no field), and it is a separate export
// so that the follow-up's module replacements (its item 8) reach the solver through newton.ts.
// Numerics and development evidence only: no physical or validation claim. Pure module: no Node APIs.

import type { AxiGrid } from "./grid.ts";
import {
  AXI_SLOPE_STEP_HEIGHT_BASAL_M,
  AXI_SLOPE_STEP_HEIGHT_PRISM_M,
  AXI_SLOPE_SURFACE_DIFFUSION_LENGTH_M,
} from "./kinetics.ts";
import {
  TERRACE_BASAL_DOWN,
  TERRACE_BASAL_UP,
  TERRACE_CONCAVE,
  TERRACE_KINK,
  TERRACE_LAW_BASAL,
  TERRACE_LAW_ONE,
  TERRACE_LAW_PRISM,
  TERRACE_PRISM_IN,
  TERRACE_PRISM_OUT,
  classifyTerraces,
  isBasalClass,
  isPrismClass,
  terraceLaws,
  type TerraceClassification,
} from "./terrace.ts";

/** The name a non-finite tilt stops a slope run with (January item 3, "Tilt"). */
export const AXI_SLOPE_NON_FINITE_TILT = "slope-non-finite-tilt" as const;

type GridShape = Pick<AxiGrid, "nr" | "nz">;
type WindowGrid = Pick<AxiGrid, "nr" | "nz" | "re" | "ze" | "cellSizeM">;

// ---------------------------------------------------------------------------------------------
// all-top.

/**
 * The all-top classification of an occupancy (January item 2): V4's classification (terrace.ts) with
 * every run's top flag set, and the law per cell and top flags from those runs (terraceLaws), as V4's
 * control 1 builds it. Every basal- or prism-facing cell lies in a run, so every one is a top-terrace
 * cell with its facing's law; kink and concave cells take coefficient one.
 */
export function allTopClassification(grid: GridShape, filled: Uint8Array): TerraceClassification {
  const registered = classifyTerraces(grid, filled);
  const runs = registered.runs.map((run) => ({ ...run, top: true }));
  return { ...registered, runs, ...terraceLaws(grid, registered.cellClass, runs) };
}

// ---------------------------------------------------------------------------------------------
// corner-basal (WP4 follow-up protocol on corner cells, registered 2026-12-05).

/**
 * The corner-basal classification of an occupancy (follow-up items 1 to 3): allTopClassification's
 * result with TERRACE_LAW_BASAL on every cell whose class is TERRACE_KINK or TERRACE_CONCAVE, in a new
 * law array. Runs, top flags and classes are all-top's, so terraceAreaFactors keeps the window F on
 * those cells; facing cells keep all-top's law with F = 1. all-top's result is never written.
 */
export function cornerBasalClassification(grid: GridShape, filled: Uint8Array): TerraceClassification {
  const allTop = allTopClassification(grid, filled);
  const law = Uint8Array.from(allTop.law);
  for (let p = 0; p < law.length; p++) {
    const kind = allTop.cellClass[p] as number;
    if (kind === TERRACE_KINK || kind === TERRACE_CONCAVE) law[p] = TERRACE_LAW_BASAL;
  }
  return { ...allTop, law };
}

// ---------------------------------------------------------------------------------------------
// slope.

/** K = floor(R_w / h + 1e-9), the window's reach in cells each way along the face (January item 2). */
export function slopeWindowCells(cellSizeM: number, tiltWindowM: number): number {
  if (!Number.isFinite(cellSizeM) || cellSizeM <= 0 || !Number.isFinite(tiltWindowM) || tiltWindowM <= 0) {
    throw new Error("solver-axi stepped: the cell size and the tilt window must be finite and positive");
  }
  return Math.floor(tiltWindowM / cellSizeM + 1e-9);
}

/** a of a facing class: 0.37 nm on basal-facing, 0.39 nm on prism-facing cells (January item 2). */
export function slopeStepHeightM(cellClass: number): number {
  if (isBasalClass(cellClass)) return AXI_SLOPE_STEP_HEIGHT_BASAL_M;
  if (isPrismClass(cellClass)) return AXI_SLOPE_STEP_HEIGHT_PRISM_M;
  throw new Error(`solver-axi stepped: class ${String(cellClass)} is not a facing class`);
}

/**
 * The slope arm's law per cell (January item 2): basal-facing cells (either sense) the M1 basal law,
 * prism-facing cells the M1 prism law, each inside the composite coefficient with the cell's g; kink
 * and concave cells coefficient one; TERRACE_LAW_ONE on every other cell, where it is never used.
 */
export function slopeLaws(cellClass: Uint8Array): Uint8Array {
  const law = new Uint8Array(cellClass.length);
  for (let p = 0; p < cellClass.length; p++) {
    const kind = cellClass[p] as number;
    law[p] = isBasalClass(kind) ? TERRACE_LAW_BASAL : isPrismClass(kind) ? TERRACE_LAW_PRISM : TERRACE_LAW_ONE;
  }
  return law;
}

/** The window's surface points, in the walk's order: the cell's own, then toward, then away. */
export interface SlopeWindow {
  /** Along the face, m: the cell centre's r on basal-facing, z on prism-facing cells. */
  readonly x: readonly number[];
  /** The fill-corrected surface point, m: z on basal-facing, r on prism-facing cells, in the start cell's sense. */
  readonly y: readonly number[];
}

/**
 * The window of facing cell `p` of class `cellClass` (January item 3, "Surface point" and "Window"),
 * over the occupancy `filled` and fills `fill` at the solve, reaching at most `windowCells` (K) steps
 * each way.
 */
export function slopeWindow(
  grid: WindowGrid,
  filled: Uint8Array,
  fill: Float64Array,
  p: number,
  cellClass: number,
  windowCells: number,
): SlopeWindow {
  const { nr, nz, re, ze } = grid;
  const h = grid.cellSizeM;
  const n = nr * nz;
  if (filled.length !== n || fill.length !== n) throw new Error("solver-axi stepped: occupancy or fills do not match the grid");
  if (!Number.isSafeInteger(windowCells) || windowCells < 0) throw new Error(`solver-axi stepped: window reach ${String(windowCells)} is not a whole number of cells`);
  if (!Number.isSafeInteger(p) || p < 0 || p >= n || filled[p] === 1) throw new Error(`solver-axi stepped: cell ${String(p)} is not an empty cell of the grid`);
  const i0 = p % nr;
  const j0 = (p - i0) / nr;
  const ice = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < nr && j < nz && filled[i + nr * j] === 1;
  const f = (i: number, j: number): number => fill[i + nr * j] as number;
  const x: number[] = [];
  const y: number[] = [];
  if (cellClass === TERRACE_BASAL_UP || cellClass === TERRACE_BASAL_DOWN) {
    const up = cellClass === TERRACE_BASAL_UP;
    const along = (i: number): number => 0.5 * ((re[i] as number) + (re[i + 1] as number));
    const height = (i: number, j: number): number => (up ? (ze[j] as number) + h * f(i, j) : (ze[j + 1] as number) - h * f(i, j));
    x.push(along(i0));
    y.push(height(i0, j0));
    // Toward the axis (d = -1), then away (d = +1).
    for (const d of [-1, 1]) {
      let ic = i0;
      let jc = j0;
      for (let k = 1; k <= windowCells; k++) {
        const next = ic + d;
        if (next < 0 || next >= nr) break; // the axis (no mirrored points) or the grid's edge
        const support = up ? jc - 1 : jc + 1;
        if (!ice(next, support)) break; // a convex edge: the supporting layer ends
        let level = jc;
        if (up) {
          while (level < nz && ice(next, level)) level++;
          if (level >= nz) break;
        } else {
          while (level >= 0 && ice(next, level)) level--;
          if (level < 0) break;
        }
        x.push(along(next));
        y.push(height(next, level));
        ic = next;
        jc = level;
      }
    }
  } else if (cellClass === TERRACE_PRISM_OUT || cellClass === TERRACE_PRISM_IN) {
    const out = cellClass === TERRACE_PRISM_OUT;
    const along = (j: number): number => 0.5 * ((ze[j] as number) + (ze[j + 1] as number));
    const radius = (i: number, j: number): number => (out ? (re[i] as number) + h * f(i, j) : (re[i + 1] as number) - h * f(i, j));
    x.push(along(j0));
    y.push(radius(i0, j0));
    // Toward the mirror plane (d = -1), then away (d = +1).
    for (const d of [-1, 1]) {
      let ic = i0;
      let jc = j0;
      for (let k = 1; k <= windowCells; k++) {
        const next = jc + d;
        if (next < 0 || next >= nz) break; // the mirror plane (no mirrored points) or the grid's edge
        const support = out ? ic - 1 : ic + 1;
        if (!ice(support, next)) break; // a convex edge
        let level = ic;
        if (out) {
          while (level < nr && ice(level, next)) level++;
          if (level >= nr) break;
        } else {
          while (level >= 0 && ice(level, next)) level--;
          if (level < 0) break;
        }
        x.push(along(next));
        y.push(radius(level, next));
        ic = level;
        jc = next;
      }
    }
  } else {
    throw new Error(`solver-axi stepped: cell ${p} of class ${String(cellClass)} is not a facing cell`);
  }
  return { x, y };
}

/**
 * t, the tilt of a window (January item 3, "Tilt"): |sxy / sxx| of the unweighted least-squares line
 * through its points, coordinates taken relative to the cell's own point (the first) and the means
 * taken first; zero for one point.
 */
export function slopeTilt(window: SlopeWindow): number {
  const { x, y } = window;
  const n = x.length;
  if (n === 0 || y.length !== n) throw new Error("solver-axi stepped: a window holds its own point and one height per point");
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
 * g(t) = u tanh(1 / u), u = x_s t / a, g(0) = 0 (January item 2): the terrace mean with only the rising
 * step capturing. A non-finite or negative t stops the run, named AXI_SLOPE_NON_FINITE_TILT.
 */
export function slopeG(t: number, stepHeightM: number): number {
  if (!Number.isFinite(t) || !(t >= 0)) {
    throw new Error(`solver-axi stepped: ${AXI_SLOPE_NON_FINITE_TILT}: the tilt ${String(t)} is not finite and non-negative`);
  }
  if (!(stepHeightM > 0) || !Number.isFinite(stepHeightM)) throw new Error(`solver-axi stepped: step height ${String(stepHeightM)} is not positive`);
  if (!(t > 0)) return 0;
  const u = (AXI_SLOPE_SURFACE_DIFFUSION_LENGTH_M * t) / stepHeightM;
  return u * Math.tanh(1 / u);
}

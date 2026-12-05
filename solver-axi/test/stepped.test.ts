// WP4 January protocol (registered 2026-12-01), items 1 to 4: the all-top and slope arms. Item 1's
// tests: the design probe's hand-built shapes and identities (evidence/phase10-axisymmetric-jan/
// probe/selftest.mts), the composite closure against surfaceValue at g = 0 (bit for bit in the surface
// value and coefficient) and against the constant arm at coefficient one at g = 1 (conductances bit
// for bit), and each arm's 0.4 um run against the probe's committed record (probe/runs/at-0p4.json and
// sl-0p4.json, written by the probe's own engine, probe/janlib.mts). Every expected window, point count
// and tilt below was derived by hand from item 3's text and is written out here; none is read from
// stepped.ts. Numerics and development evidence only: no physical or validation claim.

import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  AXI_ARM_KINDS,
  AXI_SLOPE_NON_FINITE_TILT,
  AXI_SLOPE_STEP_HEIGHT_BASAL_M,
  AXI_SLOPE_STEP_HEIGHT_PRISM_M,
  AXI_SLOPE_SURFACE_DIFFUSION_LENGTH_M,
  AXI_SLOPE_TILT_WINDOWS_M,
  AXI_TOP_TERRACE_REMEDY_BALANCE_FLOOR,
  TERRACE_BASAL_DOWN,
  TERRACE_BASAL_UP,
  TERRACE_CONCAVE,
  TERRACE_KINK,
  TERRACE_LAW_BASAL,
  TERRACE_LAW_ONE,
  TERRACE_LAW_PRISM,
  TERRACE_PRISM_IN,
  TERRACE_PRISM_OUT,
  alphaHKComposite,
  allTopClassification,
  assembleOperator,
  axiPhysics,
  cellClosure,
  classifyTerraces,
  compositeCellClosure,
  compositeJacobianCoefficient,
  compositeSurfaceValue,
  facetCoefficient,
  fillByCentre,
  growCrystal,
  growToTime,
  jacobianCoefficient,
  makeAxiGrid,
  matrixUptake,
  slopeG,
  slopeStepHeightM,
  slopeTilt,
  slopeWindow,
  slopeWindowCells,
  solvePcg,
  solveStepped,
  solveSteady,
  steppedLaws,
  steppedProblem,
  surfaceValue,
  terraceCellClasses,
  topTerraceProblem,
  validateArm,
  type AxiArm,
  type AxiGrid,
  type TimedGrowthResult,
} from "../src/index.ts";
import { v4ShapeProfile } from "../../verification/axisymmetric/measures.ts";
// The follow-up on corner cells (registered 2026-12-05): its arm, classification and producer.
import { createHash } from "node:crypto";
import {
  AXI_CORNER_BASAL_SET,
  cornerBasalClassification,
  facetLaw,
  isSteppedArm,
  steppedClosure,
  steppedStartCheck,
} from "../src/index.ts";
import { cornerCase } from "../../verification/axisymmetric/cases.ts";
import { cornerFieldArrays, solveCornerCase } from "../../verification/axisymmetric/table.ts";

const UM = 1e-6;
const CONDITIONS = { tempC: -5, pressurePa: 101325, sigmaInfinity: 0.01 };
const OUTER = { side: "monopole", top: "monopole" } as const;
const ALL_TOP: AxiArm = { kind: "all-top", set: "M1" };
const SLOPE: AxiArm = { kind: "slope", set: "M1", tiltWindowM: 4e-7 };
const PHYSICS = axiPhysics(CONDITIONS);

/** V4's case (January item 5): core 6.4 x 10.4 um, monopole at 1,200 um, the 2 x 4 um start cylinder. */
function v4Case(hUm: number): { grid: AxiGrid; filled: Uint8Array } {
  const h = hUm * UM;
  const grid = makeAxiGrid({ cellSizeM: h, coreCellsR: Math.round(6.4e-6 / h), coreCellsZ: Math.round(10.4e-6 / h), extentRM: 1.2e-3, extentZM: 1.2e-3 });
  const rCells = Math.round(2e-6 / h);
  const zCells = Math.round(4e-6 / h);
  return { grid, filled: fillByCentre(grid, (r, z) => r < rCells && z < zCells) };
}

/** The unweighted least-squares |slope| of a profile, written here independently (no relative origin). */
function lsq(x: readonly number[], y: readonly number[]): number {
  const n = x.length;
  const xm = x.reduce((s, v) => s + v, 0) / n;
  const ym = y.reduce((s, v) => s + v, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (let k = 0; k < n; k++) {
    sxx += (x[k]! - xm) ** 2;
    sxy += (x[k]! - xm) * (y[k]! - ym);
  }
  return Math.abs(sxy / sxx);
}

describe("January's arms and constants (item 1)", () => {
  it("names the arms, the tilt windows and the three constants as registered", () => {
    expect(AXI_ARM_KINDS).toContain("all-top");
    expect(AXI_ARM_KINDS).toContain("slope");
    expect(AXI_ARM_KINDS).not.toContain("all-top-floor");
    expect(AXI_SLOPE_TILT_WINDOWS_M).toEqual([4e-7, 8e-7]);
    expect(AXI_SLOPE_SURFACE_DIFFUSION_LENGTH_M).toBe(1e-8);
    expect(AXI_SLOPE_STEP_HEIGHT_BASAL_M).toBe(3.7e-10);
    expect(AXI_SLOPE_STEP_HEIGHT_PRISM_M).toBe(3.9e-10);
    // The probe's literals are the same doubles.
    expect(10e-9).toBe(AXI_SLOPE_SURFACE_DIFFUSION_LENGTH_M);
    expect(0.37e-9).toBe(AXI_SLOPE_STEP_HEIGHT_BASAL_M);
    expect(0.39e-9).toBe(AXI_SLOPE_STEP_HEIGHT_PRISM_M);
  });

  it("accepts all-top at M1 and slope at M1 with a 4e-7 or 8e-7 m window, and refuses anything else by name", () => {
    expect(() => validateArm(ALL_TOP)).not.toThrow();
    expect(() => validateArm(SLOPE)).not.toThrow();
    expect(() => validateArm({ kind: "slope", set: "M1", tiltWindowM: 8e-7 })).not.toThrow();
    expect(() => validateArm({ kind: "all-top", set: "CAK" } as unknown as AxiArm)).toThrow(/unknown arm all-top/);
    for (const window of [2e-7, 4.0000001e-7, 1.6e-6, 0, Number.NaN]) {
      expect(() => validateArm({ kind: "slope", set: "M1", tiltWindowM: window })).toThrow(/unknown arm slope/);
    }
    expect(() => validateArm({ kind: "slope", set: "M1" } as unknown as AxiArm)).toThrow(/unknown arm slope/);
    expect(() => validateArm({ kind: "slope", set: "M1", tiltWindowM: "4e-7" } as unknown as AxiArm)).toThrow(/unknown arm slope/);
    expect(() => validateArm({ kind: "slope", set: "CAK", tiltWindowM: 4e-7 } as unknown as AxiArm)).toThrow(/unknown arm slope/);
    expect(() => validateArm({ kind: "all-top-floor", set: "M1", floorLengthM: 8e-7 } as unknown as AxiArm)).toThrow(/unknown arm all-top-floor/);
  });

  it("is refused by name where an existing path cannot take it: assembleOperator, solveSteady and growCrystal", () => {
    const { grid, filled } = v4Case(0.4);
    for (const arm of [ALL_TOP, SLOPE]) {
      expect(() => assembleOperator(grid, filled, PHYSICS, arm, OUTER, 0.01)).toThrow(new RegExp(`the ${arm.kind} arm's operator`));
      expect(() => solveSteady({ grid, filled, arm, conditions: CONDITIONS, outer: OUTER })).toThrow(new RegExp(`the ${arm.kind} arm's operator`));
      expect(() => growCrystal({ grid, filled, arm, conditions: CONDITIONS, outer: OUTER, endRadiusFactor: 1.1 })).toThrow(
        new RegExp(`the ${arm.kind} arm grows to an end time`),
      );
      expect(() => topTerraceProblem(grid, filled, PHYSICS, OUTER, 0.01, arm as never, -5)).toThrow(/top-terrace arm/);
    }
  });
});

describe("g(t) (item 2; probe/selftest.mts section 2)", () => {
  it("is zero at zero, about 0.5 at t 0.019 on basal cells, tanh 1 at t = a / x_s, and below one", () => {
    const a = AXI_SLOPE_STEP_HEIGHT_BASAL_M;
    const xs = AXI_SLOPE_SURFACE_DIFFUSION_LENGTH_M;
    expect(slopeG(0, a)).toBe(0);
    expect(Math.abs(slopeG(0.019, a) - 0.493)).toBeLessThan(5e-4);
    expect(Math.abs(slopeG(a / xs, a) - Math.tanh(1))).toBeLessThan(1e-15);
    const u = xs / a;
    expect(Math.abs(slopeG(1, a) - (1 - 1 / (3 * u * u)))).toBeLessThan(1e-6);
    expect(slopeG(1, a)).toBeLessThan(1);
    // The larger prism step height gives a smaller g at one tilt.
    expect(slopeG(0.1, AXI_SLOPE_STEP_HEIGHT_PRISM_M)).toBeLessThan(slopeG(0.1, a));
    // A centred one-cell step at K = 8: t = 36 / 17 / 24 cells per cell, g at least 0.94 (design note).
    expect(slopeG(36 / 17 / 24, a)).toBeGreaterThan(0.94);
    // g rises with t.
    let previous = 0;
    for (const t of [1e-6, 1e-4, 0.01, 0.037, 0.1, 1, 10]) {
      const g = slopeG(t, a);
      expect(g).toBeGreaterThan(previous);
      previous = g;
    }
    expect(slopeStepHeightM(TERRACE_BASAL_UP)).toBe(a);
    expect(slopeStepHeightM(TERRACE_BASAL_DOWN)).toBe(a);
    expect(slopeStepHeightM(TERRACE_PRISM_OUT)).toBe(AXI_SLOPE_STEP_HEIGHT_PRISM_M);
    expect(slopeStepHeightM(TERRACE_PRISM_IN)).toBe(AXI_SLOPE_STEP_HEIGHT_PRISM_M);
    expect(() => slopeStepHeightM(TERRACE_KINK)).toThrow(/not a facing class/);
  });

  it("refuses a non-finite tilt by name (the probe's gOfTilt returned g = 0 there)", () => {
    for (const t of [Number.NaN, Infinity, -Infinity, -1e-3]) {
      expect(() => slopeG(t, AXI_SLOPE_STEP_HEIGHT_BASAL_M)).toThrow(new RegExp(AXI_SLOPE_NON_FINITE_TILT));
    }
  });
});

describe("the window walk and tilt on hand-built shapes (item 3; probe/selftest.mts section 3)", () => {
  // V4's 0.05 um grid, where R_w 0.4 um gives K = 8.
  const h = 0.05 * UM;
  const { grid } = v4Case(0.05);
  const { nr, nz } = grid;
  const K = slopeWindowCells(h, 4e-7);
  const blank = (): Uint8Array => new Uint8Array(nr * nz);
  const noFill = (): Float64Array => new Float64Array(nr * nz);
  const set = (f: Uint8Array, i0: number, i1: number, j0: number, j1: number): Uint8Array => {
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f[i + nr * j] = 1;
    return f;
  };
  const at = (filled: Uint8Array, fill: Float64Array, i: number, j: number, k = K) => {
    const cls = terraceCellClasses(grid, filled);
    const p = i + nr * j;
    const window = slopeWindow(grid, filled, fill, p, cls[p]!, k);
    return { window, t: slopeTilt(window), points: window.x.length, cls: cls[p]! };
  };
  // The cylinder of 40 x 80 cells, the 0.05 um start body.
  const cylinder = (): Uint8Array => set(blank(), 0, 39, 0, 79);

  it("reaches K = floor(R_w / h + 1e-9) cells: 8, 4, 2, 1 from 0.05 to 0.4 um at 0.4 um, 16 to 2 at 0.8 um", () => {
    expect([0.05, 0.1, 0.2, 0.4].map((hUm) => slopeWindowCells(hUm * UM, 4e-7))).toEqual([8, 4, 2, 1]);
    expect([0.05, 0.1, 0.2, 0.4].map((hUm) => slopeWindowCells(hUm * UM, 8e-7))).toEqual([16, 8, 4, 2]);
  });

  it("gives t = 0 on a flat end face, and stops at the convex edge and at the axis", () => {
    for (let i = 0; i < 40; i++) expect(at(cylinder(), noFill(), i, 80).t).toBe(0);
    // The corner (39, 80): eight points toward the axis, none beyond the convex edge.
    const corner = at(cylinder(), noFill(), 39, 80);
    expect(corner.points).toBe(9);
    expect(corner.window.x).toEqual([39, 38, 37, 36, 35, 34, 33, 32, 31].map((i) => grid.rc[i]));
    // The axis cell: no mirrored points, eight away from the axis.
    const axis = at(cylinder(), noFill(), 0, 80);
    expect(axis.points).toBe(9);
    expect(axis.window.x).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => grid.rc[i]));
    // A middle cell: own, eight toward the axis, eight away, in that order.
    const middle = at(cylinder(), noFill(), 20, 80);
    expect(middle.window.x).toEqual([20, 19, 18, 17, 16, 15, 14, 13, 12, 21, 22, 23, 24, 25, 26, 27, 28].map((i) => grid.rc[i]));
  });

  it("reads the fills: f = 0.02 i on the end face gives t = 0.02 (basal-up heights ze[j] + h f)", () => {
    const fill = noFill();
    for (let i = 0; i < 40; i++) fill[i + nr * 80] = 0.02 * i;
    const tilted = at(cylinder(), fill, 20, 80);
    expect(tilted.points).toBe(17);
    expect(Math.abs(tilted.t - 0.02)).toBeLessThan(1e-12);
    expect(tilted.window.y[0]).toBe(grid.ze[80]! + h * fill[20 + nr * 80]!);
  });

  it("crosses a rising step and stops at a down-step: a staircase is seen uphill only", () => {
    // Columns 21..39 one cell higher: the cell (20, 80) at the riser's foot is a kink cell.
    const step = set(cylinder(), 21, 39, 80, 80);
    expect(terraceCellClasses(grid, step)[20 + nr * 80]).toBe(TERRACE_KINK);
    // The lower-terrace cell (19, 80): eight points toward the axis, then (20, 80) and, climbing the
    // riser, (21, 81) to (27, 81): heights 0 for i <= 20 and h for i >= 21.
    const below = at(step, noFill(), 19, 80);
    expect(below.points).toBe(17);
    const x = [...Array(17).keys()].map((k) => k - 8);
    const y = x.map((d) => (19 + d >= 21 ? 1 : 0));
    expect(Math.abs(below.t - lsq(x, y))).toBeLessThan(1e-12);
    expect(below.window.y.slice(9)).toEqual([grid.ze[80], ...[21, 22, 23, 24, 25, 26, 27].map(() => grid.ze[81])]);
    // The upper-terrace cell (21, 81) next to the down-step: its window stops there.
    const upper = at(step, noFill(), 21, 81);
    expect(upper.points).toBe(9);
    expect(upper.window.x).toEqual([21, 22, 23, 24, 25, 26, 27, 28, 29].map((i) => grid.rc[i]));
    expect(upper.t).toBe(0);
  });

  it("sees only itself on a mesa bounded by down-steps (a rim top)", () => {
    const mesa = set(cylinder(), 30, 33, 80, 83);
    const top = at(mesa, noFill(), 31, 84);
    expect(top.points).toBe(4);
    expect(top.window.x).toEqual([31, 30, 32, 33].map((i) => grid.rc[i]));
    expect(top.t).toBe(0);
  });

  it("walks prism-out faces along z with heights re[i] + h f, stopping at the mirror plane and the convex edge", () => {
    const fill = noFill();
    for (let j = 0; j < 80; j++) fill[40 + nr * j] = 0.01 * j;
    const side = at(cylinder(), fill, 40, 40);
    expect(side.cls).toBe(TERRACE_PRISM_OUT);
    expect(side.points).toBe(17);
    expect(Math.abs(side.t - 0.01)).toBeLessThan(1e-12);
    expect(side.window.x[0]).toBe(grid.zc[40]);
    expect(side.window.y[0]).toBe(grid.re[40]! + h * fill[40 + nr * 40]!);
    expect(at(cylinder(), fill, 40, 0).points).toBe(9);
    expect(at(cylinder(), fill, 40, 79).points).toBe(9);
  });

  it("walks the inner senses mirrored: basal-down heights ze[j+1] - h f, prism-in heights re[i+1] - h f", () => {
    // An overhang slab at rows 90..91 over columns 10..30, vapor below it at row 89.
    const overhang = set(cylinder(), 10, 30, 90, 91);
    const under = at(overhang, noFill(), 20, 89);
    expect(under.cls).toBe(TERRACE_BASAL_DOWN);
    expect(under.points).toBe(17);
    expect(under.t).toBe(0);
    expect(at(overhang, noFill(), 10, 89).points).toBe(9);
    const fill = noFill();
    for (let i = 10; i <= 30; i++) fill[i + nr * 89] = 0.03 * i;
    const tilted = at(overhang, fill, 20, 89);
    expect(Math.abs(tilted.t - 0.03)).toBeLessThan(1e-12);
    expect(tilted.window.y[0]).toBe(grid.ze[90]! - h * fill[20 + nr * 89]!);
    // A hollow core: ice in columns 20..39 of rows 0..79, so column 19 is prism-in (ice at larger r).
    const tube = set(blank(), 20, 39, 0, 79);
    const pf = noFill();
    for (let j = 0; j < 80; j++) pf[19 + nr * j] = 0.01 * j;
    const wall = at(tube, pf, 19, 40);
    expect(wall.cls).toBe(TERRACE_PRISM_IN);
    expect(wall.points).toBe(17);
    expect(Math.abs(wall.t - 0.01)).toBeLessThan(1e-12);
    expect(wall.window.y[0]).toBe(grid.re[20]! - h * pf[19 + nr * 40]!);
    // The inner wall one column further in above row 40: column 19 holds ice in rows 41..79.
    const stepIn = set(set(blank(), 20, 39, 0, 79), 19, 19, 41, 79);
    expect(terraceCellClasses(grid, stepIn)[19 + nr * 40]).toBe(TERRACE_KINK);
    // From (18, 45) toward the mirror plane the supporting column 19 ends below row 41, where the wall
    // recedes: a convex edge for a prism-in face. Four points toward (rows 44..41), eight away.
    const above = at(stepIn, noFill(), 18, 45);
    expect(above.cls).toBe(TERRACE_PRISM_IN);
    expect(above.points).toBe(13);
    expect(above.window.x).toEqual([45, 44, 43, 42, 41, 46, 47, 48, 49, 50, 51, 52, 53].map((j) => grid.zc[j]));
    expect(above.t).toBe(0);
    // From (19, 35) away from the mirror plane the wall comes inward at row 41: a rising step, climbed
    // inward to the first empty cell, (18, 41). Rows 27..40 at column 19 (radius re[20]), rows 41..43 at
    // column 18 (radius re[19]); the kink cell (19, 40) counts as a point.
    const below = at(stepIn, noFill(), 19, 35);
    expect(below.cls).toBe(TERRACE_PRISM_IN);
    expect(below.points).toBe(17);
    const rows = [35, 34, 33, 32, 31, 30, 29, 28, 27, 36, 37, 38, 39, 40, 41, 42, 43];
    expect(below.window.x).toEqual(rows.map((j) => grid.zc[j]));
    expect(below.window.y).toEqual(rows.map((j) => (j >= 41 ? grid.re[19] : grid.re[20])));
    expect(Math.abs(below.t - lsq(rows, rows.map((j) => (j >= 41 ? -1 : 0))))).toBeLessThan(1e-12);
    expect(below.t).toBeGreaterThan(0);
  });

  it("refuses a kink, concave or filled start cell", () => {
    const step = set(cylinder(), 21, 39, 80, 80);
    const cls = terraceCellClasses(grid, step);
    expect(() => slopeWindow(grid, step, noFill(), 20 + nr * 80, cls[20 + nr * 80]!, K)).toThrow(/not a facing cell/);
    expect(() => slopeWindow(grid, step, noFill(), 5 + nr * 5, TERRACE_BASAL_UP, K)).toThrow(/not an empty cell/);
    expect(() => slopeWindow(grid, step, noFill(), 20 + nr * 80, TERRACE_CONCAVE, K)).toThrow(/not a facing cell/);
  });
});

describe("the composite closure (item 3; probe/selftest.mts section 4)", () => {
  const laws = steppedLaws({ kind: "slope", set: "M1", tiltWindowM: 4e-7 }, -5);
  const X0 = PHYSICS.kineticLengthM;
  const half = 0.05 * UM;

  it("at g = 0 equals surfaceValue bit for bit in the surface value and coefficient, over 320 inputs", () => {
    let count = 0;
    let literalZero = 0;
    let worstDerivative = 0;
    for (const law of [laws.basal, laws.prism]) {
      for (let a = 1; a <= 40; a++) {
        const sigmaP = 0.0001 * a;
        for (const F of [1, 1.05, 1.2, Math.SQRT2]) {
          const s0 = surfaceValue(law, sigmaP, F, half, X0);
          expect(Object.is(compositeSurfaceValue(law, 0, sigmaP, F, half, X0), s0)).toBe(true);
          const facet = facetCoefficient(law, s0);
          expect(Object.is(alphaHKComposite(law, 0, s0), facet)).toBe(true);
          const cell = compositeCellClosure(law, 0, sigmaP, F, half, X0);
          const reference = cellClosure(law, sigmaP, F, half, X0);
          expect(Object.is(cell.surface, reference.surface) && Object.is(cell.coefficient, reference.coefficient)).toBe(true);
          // The registered grouping differs from jacobianCoefficient's by a few ulps at most.
          const j0 = jacobianCoefficient(law, s0);
          worstDerivative = Math.max(worstDerivative, Math.abs(compositeJacobianCoefficient(law, 0, s0) - j0) / j0);
          // The note's literal order, 1 - (1 - alphaHK)(1 - g), rounds the smallest values to zero.
          if (1 - (1 - facet) * (1 - 0) === 0) literalZero++;
          count++;
        }
      }
    }
    expect(count).toBe(320);
    expect(worstDerivative).toBeLessThan(1e-15);
    // probe/selftest.log: 4 of 320 inputs; the composite order keeps every one of them positive.
    expect(literalZero).toBe(4);
  });

  it("at g = 1 has coefficient and Jacobian coefficient exactly one", () => {
    for (const law of [laws.basal, laws.prism]) {
      for (const s of [0, 1e-6, 0.001, 0.01]) {
        expect(alphaHKComposite(law, 1, s)).toBe(1);
        expect(compositeJacobianCoefficient(law, 1, s)).toBe(1);
      }
    }
    expect(() => compositeCellClosure(laws.basal, 1.5, 0.001, 1, half, X0)).toThrow(/outside \[0, 1\]/);
    expect(() => compositeCellClosure(laws.basal, Number.NaN, 0.001, 1, half, X0)).toThrow(/outside \[0, 1\]/);
  });

  it("has the Jacobian coefficient of the face uptake: a centred difference agrees at g 0.6", () => {
    let worst = 0;
    for (const law of [laws.basal, laws.prism]) {
      for (const sigmaP of [0.0008, 0.0015, 0.003]) {
        const F = 1.1;
        const g = 0.6;
        const q = (sigma: number): number => (sigma - compositeSurfaceValue(law, g, sigma, F, half, X0)) / half;
        const d = 1e-9;
        const difference = (q(sigmaP + d) - q(sigmaP - d)) / (2 * d);
        const s = compositeSurfaceValue(law, g, sigmaP, F, half, X0);
        const analytic = 1 / (half + (F * X0) / compositeJacobianCoefficient(law, g, s));
        worst = Math.max(worst, Math.abs(difference - analytic) / analytic);
      }
    }
    expect(worst).toBeLessThan(1e-5);
  });

  it("at g = 1 on the start body gives the constant arm's conductances at coefficient one, bit for bit", () => {
    const { grid, filled } = v4Case(0.1);
    const problem = steppedProblem(grid, filled, new Float64Array(grid.nr * grid.nz), PHYSICS, OUTER, 0.01, SLOPE as never, -5);
    // The start body: every facing cell flat with zero fills, t = 0 and g = 0.
    let facing = 0;
    for (const p of problem.geometry.boundaryCells) {
      if (problem.law[p] === TERRACE_LAW_ONE) continue;
      facing++;
      expect(problem.slope!.tilt[p]).toBe(0);
      expect(problem.slope!.g[p]).toBe(0);
    }
    expect(facing).toBeGreaterThan(0);
    for (const p of problem.geometry.boundaryCells) if (problem.law[p] !== TERRACE_LAW_ONE) problem.slope!.g[p] = 1;
    const solved = solveStepped(problem, new Float64Array(grid.nr * grid.nz));
    const constant = assembleOperator(grid, filled, PHYSICS, { kind: "constant", alphaHK: 1 }, OUTER, 0.01);
    const linear = solvePcg(constant, new Float64Array(constant.n));
    expect(solved.converged).toBe(true);
    let differing = 0;
    for (let p = 0; p < constant.n; p++) if (!Object.is(constant.crystalG[p], solved.operator.crystalG[p])) differing++;
    expect(differing).toBe(0);
    expect(Math.abs(matrixUptake(solved.operator, solved.u) / matrixUptake(constant, linear.u) - 1)).toBeLessThan(1e-9);
  });
});

describe("the arms' problems (items 2 and 3)", () => {
  const { grid, filled } = v4Case(0.4);
  const zeros = new Float64Array(grid.nr * grid.nz);

  it("all-top is V4's classification with every run a top terrace: facing cells their law with F = 1, kink and concave cells one with the window F", () => {
    // A stepped occupancy: the 0.4 um cylinder with a raised outer ring on its end face.
    const stepped = Uint8Array.from(filled);
    stepped[3 + grid.nr * 10] = 1;
    stepped[4 + grid.nr * 10] = 1;
    const registered = classifyTerraces(grid, stepped);
    expect(registered.runs.some((run) => !run.top)).toBe(true);
    const all = allTopClassification(grid, stepped);
    expect(all.runs.map((run) => ({ ...run, top: false }))).toEqual(registered.runs.map((run) => ({ ...run, top: false })));
    expect(all.runs.every((run) => run.top)).toBe(true);
    const problem = steppedProblem(grid, stepped, zeros, PHYSICS, OUTER, 0.01, ALL_TOP as never, -5);
    let facing = 0;
    for (const p of problem.geometry.boundaryCells) {
      const kind = problem.cellClass[p]!;
      if (kind === TERRACE_KINK || kind === TERRACE_CONCAVE) {
        expect(problem.law[p]).toBe(TERRACE_LAW_ONE);
        expect(problem.geometry.base.areaFactor[p]).toBe(problem.windowAreaFactor[p]);
      } else {
        facing++;
        expect(problem.law[p]).toBe(kind === TERRACE_BASAL_UP || kind === TERRACE_BASAL_DOWN ? TERRACE_LAW_BASAL : TERRACE_LAW_PRISM);
        expect(problem.geometry.base.areaFactor[p]).toBe(1);
      }
    }
    expect(facing).toBeGreaterThan(0);
    // On the start cylinder every run is already a top terrace: all-top is top-terrace there.
    const start = steppedProblem(grid, filled, zeros, PHYSICS, OUTER, 0.01, ALL_TOP as never, -5);
    const terrace = topTerraceProblem(grid, filled, PHYSICS, OUTER, 0.01, { kind: "top-terrace", set: "M1" }, -5);
    expect(Array.from(start.law)).toEqual(Array.from(terrace.classification.law));
    expect(Array.from(start.geometry.base.areaFactor)).toEqual(Array.from(terrace.geometry.base.areaFactor));
  });

  it("slope keeps the window F on every boundary cell and gives kink and concave cells coefficient one", () => {
    const problem = steppedProblem(grid, filled, zeros, PHYSICS, OUTER, 0.01, SLOPE as never, -5);
    expect(problem.slope!.windowCells).toBe(1);
    for (const p of problem.geometry.boundaryCells) {
      expect(problem.geometry.base.areaFactor[p]).toBe(problem.windowAreaFactor[p]);
      const kind = problem.cellClass[p]!;
      if (kind === TERRACE_KINK || kind === TERRACE_CONCAVE) expect(problem.law[p]).toBe(TERRACE_LAW_ONE);
      else expect(problem.law[p]).not.toBe(TERRACE_LAW_ONE);
    }
    expect(() => solveStepped({ ...problem, slope: null }, zeros)).toThrow(/needs each cell's g/);
  });
});

interface ProbeRecord {
  readonly status: string;
  readonly solves: number;
  readonly completions: number;
  readonly events: ReadonlyArray<readonly [number, number, number | readonly unknown[]]>;
  readonly states: ReadonlyArray<{ readonly timeS: number; readonly shape: Record<"L" | "R0" | "D" | "H0" | "V" | "Rmax", number> }>;
  readonly perSolveColumns: readonly string[];
  readonly perSolve: ReadonlyArray<ReadonlyArray<number | null>>;
}

function probeRecord(name: string): ProbeRecord {
  return JSON.parse(readFileSync(new URL(`../../evidence/phase10-axisymmetric-jan/probe/runs/${name}.json`, import.meta.url), "utf8")) as ProbeRecord;
}

describe("each arm at 0.4 um to 8 s with the 4 s readout against the probe's record (items 3, 4 and 7)", () => {
  const { grid, filled } = v4Case(0.4);
  const nr = grid.nr;
  const grow = (arm: AxiArm, innerBalanceFloor?: number): TimedGrowthResult =>
    growToTime({ grid, filled, arm, conditions: CONDITIONS, outer: OUTER, endTimeS: 8, readoutTimesS: [4], ...(innerBalanceFloor === undefined ? {} : { innerBalanceFloor }) });
  const runs = { "all-top": grow(ALL_TOP), slope: grow(SLOPE) } as const;

  for (const [kind, file] of [
    ["all-top", "at-0p4"],
    ["slope", "sl-0p4"],
  ] as const) {
    it(`${kind}: L, R0, D, H0, V and Rmax at 4 s and 8 s, every event's time, step and completions, and every solve's report equal the probe's bit for bit`, () => {
      const run = runs[kind];
      const probe = probeRecord(file);
      expect(run.status).toBe(probe.status);
      expect(run.events).toHaveLength(probe.solves);
      expect(run.events.reduce((sum, event) => sum + event.completed.length, 0)).toBe(probe.completions);
      run.events.forEach((event, k) => {
        const [t, step, completed] = probe.events[k]!;
        expect(Object.is(event.timeS, t) && Object.is(event.stepS, step)).toBe(true);
        expect(event.completed.length).toBe(Array.isArray(completed) ? completed.length : completed);
      });
      [run.readouts[0]!, run.final].forEach((state, k) => {
        const shape = v4ShapeProfile(grid, state.filled, state.fill);
        const recorded = probe.states[k]!;
        expect(state.timeS).toBe(recorded.timeS);
        const mine = { L: shape.halfLengthM, R0: shape.equatorRadiusM, D: shape.hollowDepthM, H0: shape.axisHeightM, V: shape.volumeM3, Rmax: shape.maxRadiusM };
        for (const key of ["L", "R0", "D", "H0", "V", "Rmax"] as const) expect(Object.is(mine[key], recorded.shape[key]), key).toBe(true);
      });
      // Every solve: Newton steps, outer measure, balance, the rim top's outer cell surface value, and
      // under slope the count of facing cells with g < 0.1 and the rim top's mean g.
      const column = (name: string): number => probe.perSolveColumns.indexOf(name);
      const occupancy = Uint8Array.from(filled);
      run.events.forEach((event, k) => {
        const row = probe.perSolve[k]!;
        expect(event.solve.newton?.steps).toBe(row[column("newton")]);
        expect(Object.is(event.solve.relativeScaledResidual, row[column("outer")])).toBe(true);
        expect(Object.is(event.solve.balance, row[column("balance")])).toBe(true);
        expect(event.rimTop === null ? null : event.rimTop.surface).toBe(row[column("rimSurface")]);
        expect(event.rimTop === null ? null : event.rimTop.last - event.rimTop.first + 1).toBe(row[column("rimWidth")]);
        const registered = classifyTerraces(grid, occupancy);
        if (kind === "all-top") {
          // all-top's recorded runs are every run of the occupancy, each a top terrace.
          expect(event.topRuns.map((run) => [run.kind, run.line, run.first, run.last, run.top])).toEqual(
            registered.runs.map((run) => [run.kind, run.line, run.first, run.last, true]),
          );
          expect(event.slope).toBeUndefined();
        } else {
          const record = event.slope!;
          expect(record.cells.length).toBe(row[column("facing")]);
          expect(record.g.filter((g) => g < 0.1).length).toBe(row[column("facetLawCells")]);
          const rim = event.rimTop;
          if (rim !== null) {
            let sum = 0;
            for (let i = rim.first; i <= rim.last; i++) sum += record.g[record.cells.indexOf(i + nr * rim.line)]!;
            expect(Object.is(sum / (rim.last - rim.first + 1), row[column("rimG")])).toBe(true);
          }
        }
        for (const [i, j] of event.completed) occupancy[i + nr * j] = 1;
      });
      expect(Array.from(occupancy)).toEqual(Array.from(run.final.filled));
    });
  }

  it("slope holds each event's g from the occupancy and fills at its solve, and a published state carries its solve's g", () => {
    const run = runs.slope;
    const occupancy = Uint8Array.from(filled);
    const K = slopeWindowCells(grid.cellSizeM, 4e-7);
    let changedByAdvance = 0;
    run.events.forEach((event, k) => {
      const fill = new Float64Array(grid.nr * grid.nz);
      event.fills.cells.forEach((p, q) => {
        fill[p] = event.fills.values[q]!;
      });
      const cls = terraceCellClasses(grid, occupancy);
      const record = event.slope!;
      record.cells.forEach((p, q) => {
        const t = slopeTilt(slopeWindow(grid, occupancy, fill, p, cls[p]!, K));
        expect(Object.is(record.tilts[q], t)).toBe(true);
        expect(Object.is(record.g[q], slopeG(t, slopeStepHeightM(cls[p]!)))).toBe(true);
        expect(Object.is(record.fills[q], fill[p])).toBe(true);
      });
      for (const state of [...run.readouts, run.final]) {
        if (state.eventIndex !== k) continue;
        // The state's g is its solve's, not one recomputed from the state's advanced fills.
        record.cells.forEach((p, q) => {
          expect(Object.is(state.stepped!.g![p], record.g[q])).toBe(true);
          const advanced = slopeG(slopeTilt(slopeWindow(grid, occupancy, state.fill, p, cls[p]!, K)), slopeStepHeightM(cls[p]!));
          if (!Object.is(advanced, record.g[q])) changedByAdvance++;
        });
      }
      for (const [i, j] of event.completed) occupancy[i + grid.nr * j] = 1;
    });
    // Non-vacuous: the advanced fills would move g on most facing cells (challenge S1).
    expect(changedByAdvance).toBeGreaterThan(10);
  });

  it("solves each start body from u = 0 and from the constant arm at coefficient one (check 5), and takes the remedy floor", () => {
    for (const run of [runs["all-top"], runs.slope]) {
      const check = run.steppedStartCheck!;
      expect(run.startCheck).toBeNull();
      expect(run.innerBalanceFloor).toBe(1e-9);
      expect(check.constantArm.arm).toEqual({ kind: "constant", alphaHK: 1 });
      expect(check.fromZero.converged && check.fromConstantArm!.converged).toBe(true);
      expect(check.fromZero.uptake).toBe(run.events[0]!.solve.uptakeHalf);
      expect(Math.abs(check.fromConstantArm!.uptake / check.fromZero.uptake - 1)).toBeLessThan(1e-9);
    }
    // On the start body every slope facing cell has t = 0 and g = 0, and all-top is top-terrace.
    const startSlope = runs.slope.steppedStartCheck!.fromZero.slope!;
    expect(Math.max(...startSlope.g)).toBe(0);
    const terrace = growToTime({ grid, filled, arm: { kind: "top-terrace", set: "M1" }, conditions: CONDITIONS, outer: OUTER, endTimeS: 8, readoutTimesS: [] });
    const first = runs["all-top"].events[0]!;
    expect(first.solve).toEqual(terrace.events[0]!.solve);
    expect(Object.is(first.stepS, terrace.events[0]!.stepS)).toBe(true);
    expect(first.completed).toEqual(terrace.events[0]!.completed);
    expect(first.completed.length).toBeGreaterThan(0);
    // The inner sum floor: V1b's or the registered remedy, nothing else, on both arms.
    const remedy = growToTime({ grid, filled, arm: SLOPE, conditions: CONDITIONS, outer: OUTER, endTimeS: 0.5, readoutTimesS: [], innerBalanceFloor: AXI_TOP_TERRACE_REMEDY_BALANCE_FLOOR });
    expect(remedy.innerBalanceFloor).toBe(AXI_TOP_TERRACE_REMEDY_BALANCE_FLOOR);
    expect(() => growToTime({ grid, filled, arm: ALL_TOP, conditions: CONDITIONS, outer: OUTER, endTimeS: 0.5, readoutTimesS: [], innerBalanceFloor: 2e-9 })).toThrow(/inner sum floor/);
    expect(() => growToTime({ grid, filled, arm: { kind: "constant", alphaHK: 0.1 }, conditions: CONDITIONS, outer: OUTER, endTimeS: 0.5, readoutTimesS: [], innerBalanceFloor: 1e-9 })).toThrow(/inner sum floor/);
  });

  it("stops a slope run by name on a non-finite tilt, reached by a module replacement of stepped.ts", async () => {
    vi.resetModules();
    vi.doMock("../src/stepped.ts", async (importOriginal) => {
      const original = await importOriginal<typeof import("../src/stepped.ts")>();
      return { ...original, slopeTilt: (): number => Number.NaN };
    });
    try {
      const solver = await import("../src/index.ts");
      expect(() => solver.growToTime({ grid, filled, arm: SLOPE, conditions: CONDITIONS, outer: OUTER, endTimeS: 1, readoutTimesS: [] })).toThrow(
        new RegExp(AXI_SLOPE_NON_FINITE_TILT),
      );
    } finally {
      vi.doUnmock("../src/stepped.ts");
      vi.resetModules();
    }
  });
});

// ---------------------------------------------------------------------------------------------
// The WP4 follow-up protocol on corner cells (registered 2026-12-05), items 1 to 4 and 7: the arm
// corner-basal, all-top except that kink and concave cells take core's M1 basal law at their own
// surface value with the window F they have under all-top. Item 1's tests: the hand-built shapes, a
// staircase with kink cells and a one-cell slot two cells deep whose upper cell is concave and lower
// cell a kink, on which kink and concave cells take the basal law with the window F, facing cells
// all-top's law with F = 1, and allTopClassification's result is unchanged bit for bit; the arm's
// validation; and fcb-0p4 against the probe's corner-basal record (probe/corner-basal/jat-0p4.row.json,
// written under the jat id by a module replacement beneath the all-top arm). Every expected class below
// was derived by hand from V4 item 2's clauses and is written out here. Numerics and development
// evidence only: no physical or validation claim.

const CORNER_BASAL: AxiArm = { kind: "corner-basal", set: "M1" };

describe("the follow-up's corner-basal arm (follow-up item 1)", () => {
  it("is named, accepts set M1 and nothing else, and takes all-top's stepped path (isSteppedArm, steppedLaws)", () => {
    expect(AXI_ARM_KINDS).toContain("corner-basal");
    expect(AXI_CORNER_BASAL_SET).toBe("M1");
    expect(() => validateArm(CORNER_BASAL)).not.toThrow();
    for (const set of ["CAK", "m1", "M1 ", undefined, null, 1]) {
      expect(() => validateArm({ kind: "corner-basal", set } as unknown as AxiArm), String(set)).toThrow(/unknown arm corner-basal with set .*; the registered arm takes set M1/);
    }
    expect(isSteppedArm(CORNER_BASAL)).toBe(true);
    const laws = steppedLaws(CORNER_BASAL as never, -5);
    expect([laws.basal.facet, laws.prism.facet, laws.basal.set, laws.prism.set]).toEqual(["basal", "prism", "M1", "M1"]);
    // The same prepared laws as all-top's.
    const allTop = steppedLaws(ALL_TOP as never, -5);
    expect([laws.basal.sigma0, laws.prism.sigma0]).toEqual([allTop.basal.sigma0, allTop.prism.sigma0]);
  });

  it("is refused by name where an existing path cannot take it: assembleOperator, solveSteady, growCrystal and topTerraceProblem", () => {
    const { grid, filled } = v4Case(0.4);
    expect(() => assembleOperator(grid, filled, PHYSICS, CORNER_BASAL, OUTER, 0.01)).toThrow(/the corner-basal arm's operator/);
    expect(() => solveSteady({ grid, filled, arm: CORNER_BASAL, conditions: CONDITIONS, outer: OUTER })).toThrow(/the corner-basal arm's operator/);
    expect(() => growCrystal({ grid, filled, arm: CORNER_BASAL, conditions: CONDITIONS, outer: OUTER, endRadiusFactor: 1.1 })).toThrow(/the corner-basal arm grows to an end time/);
    expect(() => topTerraceProblem(grid, filled, PHYSICS, OUTER, 0.01, CORNER_BASAL as never, -5)).toThrow(/top-terrace arm/);
  });
});

describe("the corner-basal classification on hand-built shapes (follow-up items 1 to 3)", () => {
  // V4's 0.4 um grid with its 5 x 10-cell start cylinder (cells i < 5, j < 10), shapes built inside the uniform core.
  const { grid, filled } = v4Case(0.4);
  const nr = grid.nr;
  const at = (i: number, j: number): number => i + nr * j;
  const zeros = new Float64Array(grid.nr * grid.nz);
  const shape = (cells: ReadonlyArray<readonly [number, number]>): Uint8Array => {
    const occupancy = Uint8Array.from(filled);
    for (const [i, j] of cells) occupancy[at(i, j)] = 1;
    return occupancy;
  };
  // A staircase falling outward from the axis on the end face: row 10 filled at i = 0 to 2, row 11 at i = 0.
  // (3, 10) has ice west (2, 10) and below (3, 9): a kink; (1, 11) has ice west (0, 11) and below (1, 10): a kink.
  const staircase = shape([[0, 10], [1, 10], [2, 10], [0, 11]]);
  // A ring two cells high on the end face (rows 10 and 11) with a one-cell slot at i = 2: the slot's upper cell
  // (2, 11) has ice west and east only, a concave cell; its lower cell (2, 10) has ice west, east and below, a kink.
  const slot = shape([[0, 10], [1, 10], [3, 10], [4, 10], [0, 11], [1, 11], [3, 11], [4, 11]]);
  const shapes = [
    { name: "the staircase", occupancy: staircase, kink: [at(3, 10), at(1, 11)], concave: [] as number[] },
    { name: "the one-cell slot two cells deep", occupancy: slot, kink: [at(2, 10)], concave: [at(2, 11)] },
  ] as const;

  it("builds the shapes as written: the staircase's two kink cells, the slot's concave upper cell and kink lower cell, and no other corner cell", () => {
    for (const { name, occupancy, kink, concave } of shapes) {
      const classes = terraceCellClasses(grid, occupancy);
      const kinks: number[] = [];
      const concaves: number[] = [];
      classes.forEach((kind, p) => {
        if (kind === TERRACE_KINK) kinks.push(p);
        if (kind === TERRACE_CONCAVE) concaves.push(p);
      });
      expect(kinks.sort((x, y) => x - y), name).toEqual([...kink].sort((x, y) => x - y));
      expect(concaves, name).toEqual([...concave]);
    }
    // The start cylinder has no corner cell (item 4): there corner-basal is all-top.
    expect([...terraceCellClasses(grid, filled)].filter((kind) => kind === TERRACE_KINK || kind === TERRACE_CONCAVE)).toEqual([]);
  });

  for (const { name, occupancy, kink, concave } of shapes) {
    it(`${name}: kink and concave cells take the basal law with the window F, facing cells all-top's law with F = 1; all-top's result is unchanged bit for bit`, () => {
      const allTopBefore = allTopClassification(grid, occupancy);
      const snapshot = {
        cellClass: Array.from(allTopBefore.cellClass),
        law: Array.from(allTopBefore.law),
        topTerrace: Array.from(allTopBefore.topTerrace),
        runs: JSON.stringify(allTopBefore.runs),
      };
      const corner = cornerBasalClassification(grid, occupancy);
      // A new law array; classes, runs and top flags all-top's.
      expect(corner.law).not.toBe(allTopBefore.law);
      expect(Array.from(corner.cellClass)).toEqual(snapshot.cellClass);
      expect(Array.from(corner.topTerrace)).toEqual(snapshot.topTerrace);
      expect(JSON.stringify(corner.runs)).toEqual(snapshot.runs);
      // all-top's result is unchanged bit for bit, the one it returned before and a fresh one after.
      const allTopAfter = allTopClassification(grid, occupancy);
      for (const result of [allTopBefore, allTopAfter]) {
        expect(Array.from(result.cellClass)).toEqual(snapshot.cellClass);
        expect(Array.from(result.law)).toEqual(snapshot.law);
        expect(Array.from(result.topTerrace)).toEqual(snapshot.topTerrace);
        expect(JSON.stringify(result.runs)).toEqual(snapshot.runs);
      }
      const cornerProblem = steppedProblem(grid, occupancy, zeros, PHYSICS, OUTER, 0.01, CORNER_BASAL as never, -5);
      const allTopProblem = steppedProblem(grid, occupancy, zeros, PHYSICS, OUTER, 0.01, ALL_TOP as never, -5);
      expect(Array.from(cornerProblem.windowAreaFactor)).toEqual(Array.from(allTopProblem.windowAreaFactor));
      let corners = 0;
      let facing = 0;
      let windowNotOne = 0;
      for (const p of cornerProblem.geometry.boundaryCells) {
        const kind = cornerProblem.cellClass[p]!;
        expect(kind, `cell ${p}`).toBe(allTopProblem.cellClass[p]);
        const window = cornerProblem.windowAreaFactor[p]!;
        if (kind === TERRACE_KINK || kind === TERRACE_CONCAVE) {
          corners++;
          if (window !== 1) windowNotOne++;
          expect(cornerProblem.law[p], `corner cell ${p}`).toBe(TERRACE_LAW_BASAL);
          expect(cornerProblem.geometry.base.areaFactor[p], `corner cell ${p}`).toBe(window);
          // Under all-top the same cell takes coefficient one with the same window F.
          expect(allTopProblem.law[p], `corner cell ${p}`).toBe(TERRACE_LAW_ONE);
          expect(allTopProblem.geometry.base.areaFactor[p], `corner cell ${p}`).toBe(window);
        } else {
          facing++;
          const expected = kind === TERRACE_BASAL_UP || kind === TERRACE_BASAL_DOWN ? TERRACE_LAW_BASAL : kind === TERRACE_PRISM_OUT || kind === TERRACE_PRISM_IN ? TERRACE_LAW_PRISM : -1;
          expect(cornerProblem.law[p], `facing cell ${p}`).toBe(expected);
          expect(allTopProblem.law[p], `facing cell ${p}`).toBe(expected);
          expect(cornerProblem.geometry.base.areaFactor[p], `facing cell ${p}`).toBe(1);
        }
      }
      expect(corners).toBe(kink.length + concave.length);
      expect(facing).toBeGreaterThan(10);
      // Non-vacuous: at least one corner cell's window F is not one, so F read from the law would move it.
      expect(windowNotOne).toBeGreaterThan(0);
      // Only the corner cells' laws differ from all-top's; every F is all-top's.
      expect(Array.from(cornerProblem.geometry.base.areaFactor)).toEqual(Array.from(allTopProblem.geometry.base.areaFactor));
      expect(Array.from(cornerProblem.law).flatMap((law, p) => (law === allTopProblem.law[p] ? [] : [p])).sort((x, y) => x - y)).toEqual([...kink, ...concave].sort((x, y) => x - y));
    });
  }

  it("closes a kink or concave cell with core's M1 basal law at its own surface value and the window F (V1b item 2's closure), where all-top closes it at one", () => {
    const problem = steppedProblem(grid, slot, zeros, PHYSICS, OUTER, 0.01, CORNER_BASAL as never, -5);
    const solved = solveStepped(problem, new Float64Array(grid.nr * grid.nz));
    expect(solved.converged).toBe(true);
    const closure = steppedClosure(problem, solved.u);
    const basal = facetLaw({ kind: "uniform-facet", facet: "basal", set: "M1" }, -5);
    const allTop = steppedClosure(steppedProblem(grid, slot, zeros, PHYSICS, OUTER, 0.01, ALL_TOP as never, -5), solved.u);
    const half = 0.5 * grid.cellSizeM;
    for (const p of [at(2, 10), at(2, 11)]) {
      const window = problem.windowAreaFactor[p]!;
      const s = surfaceValue(basal, solved.u[p]! + 0.01, window, half, PHYSICS.kineticLengthM);
      expect(Object.is(closure.surface[p], s), `cell ${p}`).toBe(true);
      expect(Object.is(closure.coefficient[p], facetCoefficient(basal, s)), `cell ${p}`).toBe(true);
      expect(Object.is(closure.derivative[p], jacobianCoefficient(basal, s)), `cell ${p}`).toBe(true);
      expect(closure.coefficient[p]!).toBeLessThan(1);
      expect([allTop.coefficient[p], allTop.derivative[p]], `cell ${p}`).toEqual([1, 1]);
    }
  });
});

describe("fcb-0p4 to 8 s with the 4 s readout against the probe's corner-basal record (follow-up items 4 and 7)", () => {
  interface CornerProbeRecord {
    readonly id: string;
    readonly arm: unknown;
    readonly growth: {
      readonly status: string;
      readonly events: number;
      readonly completions: number;
      readonly newtonSteps: { readonly total: number; readonly largestPerSolve: number };
      readonly innerIterations: number;
      readonly restarts: number;
      readonly largest: { readonly outerMeasure: number; readonly balance: number };
    };
    readonly states: ReadonlyArray<{ readonly timeS: number; readonly shape: Record<string, number> }>;
    readonly field: { readonly sha256: string; readonly bytes: number };
  }
  const record = JSON.parse(readFileSync(new URL("../../evidence/phase10-axisymmetric-corner/probe/corner-basal/jat-0p4.row.json", import.meta.url), "utf8")) as CornerProbeRecord;

  it("equals the probe bit for bit: L, R0, D, H0 and V at 4 s and 8 s, the solve and completion counts, Newton steps, inner iterations, restarts, the largest outer measure and balance, and the field file", () => {
    // The probe replaced the module beneath an unchanged arm: its record carries the jat id and the all-top arm.
    expect([record.id, record.arm]).toEqual(["jat-0p4", { kind: "all-top", set: "M1" }]);
    const solved = solveCornerCase(cornerCase("fcb-0p4"));
    const run = solved.result!;
    expect([solved.error, run.status, run.arm]).toEqual([null, record.growth.status, CORNER_BASAL]);
    const states = [run.readouts[0]!, run.final];
    expect(states.map((state) => state.timeS)).toEqual(record.states.map((state) => state.timeS));
    states.forEach((state, k) => {
      const shape = v4ShapeProfile(solved.grid, state.filled, state.fill);
      for (const key of ["halfLengthM", "equatorRadiusM", "hollowDepthM", "axisHeightM", "volumeM3"] as const) {
        expect(Object.is(shape[key], record.states[k]!.shape[key]), `${key} at ${String(state.timeS)} s`).toBe(true);
      }
    });
    const events = run.events;
    const newton = events.map((event) => event.solve.newton?.steps ?? 0);
    const converged = events.filter((event) => event.solve.converged);
    expect([
      events.length,
      events.reduce((sum, event) => sum + event.completed.length, 0),
      newton.reduce((sum, steps) => sum + steps, 0),
      Math.max(...newton),
      events.reduce((sum, event) => sum + event.solve.iterations, 0),
      events.reduce((sum, event) => sum + event.solve.restarts, 0),
    ]).toEqual([
      record.growth.events,
      record.growth.completions,
      record.growth.newtonSteps.total,
      record.growth.newtonSteps.largestPerSolve,
      record.growth.innerIterations,
      record.growth.restarts,
    ]);
    expect([43, 42, 172, 5, 9584, 0]).toEqual([record.growth.events, record.growth.completions, record.growth.newtonSteps.total, record.growth.newtonSteps.largestPerSolve, record.growth.innerIterations, record.growth.restarts]);
    expect(Object.is(Math.max(...converged.map((event) => event.solve.relativeScaledResidual)), record.growth.largest.outerMeasure)).toBe(true);
    expect(Object.is(Math.max(...converged.map((event) => event.solve.balance)), record.growth.largest.balance)).toBe(true);
    // The field file in January's layout: both published states and both start fields, bit for bit (item 7: 8b7216c9...).
    const arrays = cornerFieldArrays(solved);
    const bytes = Buffer.alloc(8 * arrays.reduce((sum, array) => sum + array.data.length, 0));
    let offset = 0;
    for (const { data } of arrays) {
      for (const value of data) {
        bytes.writeDoubleLE(value, offset);
        offset += 8;
      }
    }
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    expect([sha256, bytes.length]).toEqual([record.field.sha256, record.field.bytes]);
    expect([sha256.slice(0, 8), bytes.length]).toEqual(["8b7216c9", 1736560]);
    // Its published laws: the basal law on every kink and concave cell, which corner-basal's states carry.
    for (const state of states) {
      const classes = terraceCellClasses(solved.grid, state.filled);
      let corners = 0;
      classes.forEach((kind, p) => {
        if (kind !== TERRACE_KINK && kind !== TERRACE_CONCAVE) return;
        corners++;
        expect(state.stepped!.law[p], `cell ${p} at ${String(state.timeS)} s`).toBe(TERRACE_LAW_BASAL);
      });
      expect(corners, `corner cells at ${String(state.timeS)} s`).toBeGreaterThan(0);
    }
  });

  it("has check 5's two starts of all-top on the start body, which has no corner cell (item 4)", () => {
    const { grid, filled } = v4Case(0.4);
    const zeros = new Float64Array(grid.nr * grid.nz);
    const corner = steppedStartCheck(grid, filled, zeros, CONDITIONS, OUTER, CORNER_BASAL as never);
    const allTop = steppedStartCheck(grid, filled, zeros, CONDITIONS, OUTER, ALL_TOP as never);
    expect(corner.fromConstantArm!.converged).toBe(true);
    expect(Object.is(corner.fromConstantArm!.uptake, allTop.fromConstantArm!.uptake)).toBe(true);
    expect(Array.from(corner.fromConstantArm!.u)).toEqual(Array.from(allTop.fromConstantArm!.u));
    expect(Array.from(corner.fromConstantArm!.law)).toEqual(Array.from(allTop.fromConstantArm!.law));
  });
});

// WP4 V1b protocol (registered 2026-12-01), items 1 to 3: the uniform-facet arm, its closure and
// Jacobian coefficient (item 2 and item 3), the operator built from per-cell crystal conductances,
// the second conjugate-gradient entry and Newton (item 3). Load-bearing quantities are recomputed
// here: the closure's residual with core's alphaHK (the unprepared call) at adjacent doubles, the
// Jacobian by central differences, the constant-arm operator by assembleOperator itself, the V1b
// static and growth references by their own bisection and Gauss-Legendre quadrature, and the
// uptake errors of early-stopped fields against a converged one. Only probe-known rows (8 cells)
// and small synthetic cases run here; no held-out row.

import { describe, expect, it } from "vitest";
import { alphaHK } from "@vcc/core";
import {
  AXI_BALANCE_LIMIT,
  AXI_ENCLOSED_VAPOR_FAILURE,
  AXI_INNER_BALANCE_FLOOR,
  AXI_INNER_FORCING,
  AXI_INNER_SCALED_FLOOR,
  AXI_NEWTON_MAX_STEPS,
  AXI_NEWTON_OUTER_LIMIT,
  AXI_NEWTON_STEP_LIMIT_FAILURE,
  AXI_PCG_ITERATION_LIMIT_FAILURE,
  AXI_PCG_MAX_ITERATIONS,
  assembleCrystalGeometry,
  assembleOperator,
  axiPhysics,
  crystalConductances,
  crystalFaceConductanceAt,
  enclosedVaporCells,
  facetClosure,
  facetCoefficient,
  facetLaw,
  fillByCentre,
  fillFromCells,
  growCrystal,
  innerTargets,
  jacobianCoefficient,
  makeAxiGrid,
  matrixUptake,
  newtonProblem,
  newtonSystem,
  operatorFromCrystal,
  outerTestHolds,
  picardOperator,
  residual,
  residualMeasures,
  solveNewton,
  solvePcg,
  solvePcgToTargets,
  solveSteady,
  surfaceValue,
  validateArm,
  type AxiArm,
  type AxiGrid,
  type AxiOperator,
  type AxiOuter,
  type AxiUniformFacetArm,
  type NewtonProblem,
  type NewtonResult,
  type PcgResult,
} from "../src/index.ts";

const TEMP_C = -15;
const SIGMA = 0.01;
const CONDITIONS = { tempC: TEMP_C, pressurePa: 101325, sigmaInfinity: SIGMA };
const PHYSICS = axiPhysics(CONDITIONS);
const X0 = PHYSICS.kineticLengthM;
const RADIUS = 5.6e-6;
const MONOPOLE: AxiOuter = { side: "monopole", top: "monopole" };
const BASAL: AxiUniformFacetArm = { kind: "uniform-facet", facet: "basal", set: "M1" };
const PRISM: AxiUniformFacetArm = { kind: "uniform-facet", facet: "prism", set: "M1" };

/** The V1 sphere at `cells` per radius on item 2's grid (monopole at 200 R). */
function sphere(cells: number): { grid: AxiGrid; filled: Uint8Array } {
  const core = cells + Math.max(4, Math.ceil(cells / 2));
  const grid = makeAxiGrid({ cellSizeM: RADIUS / cells, coreCellsR: core, coreCellsZ: core, extentRM: 200 * RADIUS, extentZM: 200 * RADIUS });
  return { grid, filled: fillByCentre(grid, (r, z) => r * r + z * z <= cells * cells) };
}

function problemFor(cells: number, arm: AxiUniformFacetArm): NewtonProblem & { grid: AxiGrid; filled: Uint8Array } {
  const { grid, filled } = sphere(cells);
  const geometry = assembleCrystalGeometry(grid, filled, PHYSICS, MONOPOLE, SIGMA);
  return { ...newtonProblem(geometry, PHYSICS, arm, TEMP_C), grid, filled };
}

const bits = new DataView(new ArrayBuffer(8));
/** The next double above a non-negative x, and below a positive x. */
function nextUp(x: number): number {
  bits.setFloat64(0, x);
  bits.setBigUint64(0, bits.getBigUint64(0) + 1n);
  return bits.getFloat64(0);
}
function nextDown(x: number): number {
  bits.setFloat64(0, x);
  bits.setBigUint64(0, bits.getBigUint64(0) - 1n);
  return bits.getFloat64(0);
}

/** item 2's residual written here with core's alphaHK (the unprepared call). */
function closureResidual(facet: "basal" | "prism", sigmaP: number, s: number, factor: number, halfWidth: number): number {
  return (sigmaP - s) / halfWidth - (alphaHK(facet, TEMP_C, s, "M1") * s) / (factor * X0);
}

/** The V1b static reference (item 5): s* by bisection to adjacent doubles, total R (sigma_inf - s*) / sigma_inf. */
function sphereSurface(facet: "basal" | "prism", radiusM: number, kineticCoefficient?: number): number {
  const coefficient = (s: number): number => kineticCoefficient ?? alphaHK(facet, TEMP_C, s, "M1");
  const f = (s: number): number => s * (1 + (radiusM / X0) * coefficient(s)) - SIGMA;
  let low = 0;
  let high = SIGMA;
  for (;;) {
    const middle = 0.5 * (low + high);
    if (middle === low || middle === high) break;
    if (f(middle) < 0) low = middle;
    else high = middle;
  }
  return Math.abs(f(low)) <= Math.abs(f(high)) ? low : high;
}

/** Volume-equivalent radius of the filled cells (both halves), m. */
function filledRadius(grid: AxiGrid, filled: Uint8Array): number {
  let half = 0;
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      if (filled[i + grid.nr * j] !== 1) continue;
      half += Math.PI * (grid.re[i + 1]! ** 2 - grid.re[i]! ** 2) * (grid.ze[j + 1]! - grid.ze[j]!);
    }
  }
  return Math.cbrt((3 * 2 * half) / (4 * Math.PI));
}

/** Capacitance-unit total of a half-plane uptake: 2 U / (4 pi D c_sat sigma_inf). */
function solverTotal(uptakeHalf: number): number {
  return (2 * uptakeHalf) / (4 * Math.PI * PHYSICS.diffusivityM2S * PHYSICS.cSatPerM3 * SIGMA);
}

/** One Newton step with an inner solve far tighter than the registered one (to see the method itself). */
function exactStep(problem: NewtonProblem, u: Float64Array): Float64Array {
  const closure = facetClosure(problem, u);
  const picard = picardOperator(problem, closure);
  const measures = residualMeasures(picard, u);
  const inner = solvePcgToTargets(newtonSystem(problem, closure, u), u, {
    weight: picard.diag,
    scaledTarget: 1e-14 * measures.scaledRhsNorm,
    sumTarget: 1e-13 * matrixUptake(picard, u),
  });
  expect(inner.converged).toBe(true);
  return inner.x;
}

function outerMeasure(problem: NewtonProblem, u: Float64Array): ReturnType<typeof residualMeasures> {
  return residualMeasures(picardOperator(problem, facetClosure(problem, u)), u);
}

describe("solver-axi uniform-facet arm (V1b items 1 and 2)", () => {
  it("validates the arm and records it; other arm shapes are refused", () => {
    expect(() => validateArm(BASAL)).not.toThrow();
    expect(() => validateArm(PRISM)).not.toThrow();
    expect(() => validateArm({ kind: "uniform-facet", facet: "rough", set: "M1" } as unknown as AxiArm)).toThrow(/uniform-facet/);
    expect(() => validateArm({ kind: "uniform-facet", facet: "basal", set: "CAK" } as unknown as AxiArm)).toThrow(/set M1/);
    // The V1-V3 assembly refuses it: its operator depends on the field.
    const { grid, filled } = sphere(4);
    expect(() => assembleOperator(grid, filled, PHYSICS, BASAL, MONOPOLE, SIGMA)).toThrow(/depends on the field/);
    const result = solveSteady({ grid, filled, arm: BASAL, conditions: CONDITIONS, outer: MONOPOLE });
    expect(result.arm).toEqual(BASAL);
    expect((result.solves[0]!.result as NewtonResult).arm).toEqual(BASAL);
    expect(result.operator.arm).toEqual(BASAL);
    // u = -sigma_inf gives every coefficient zero, so it is not a start of this arm.
    expect(() => solveSteady({ grid, filled, arm: BASAL, conditions: CONDITIONS, outer: MONOPOLE }, ["minus-sigma-infinity"])).toThrow(/uniform-facet/);
  });

  it("solves the closure to adjacent doubles, keeps the smaller residual, and rises with the cell value", () => {
    for (const facet of ["basal", "prism"] as const) {
      const law = facetLaw(facet === "basal" ? BASAL : PRISM, TEMP_C);
      // core's prepared form is core's alphaHK bit for bit, here at the values the closure visits.
      for (const s of [1e-6, 1e-4, 1.1e-3, 6.1e-3, 0.01, 0.02]) expect(facetCoefficient(law, s)).toBe(alphaHK(facet, TEMP_C, s, "M1"));
      for (const halfWidth of [RADIUS / 16, RADIUS / 64]) {
        for (const factor of [1, 1.25, Math.SQRT2]) {
          let previous = 0;
          let previousUptake = 0;
          for (const sigmaP of [1e-4, 1e-3, 0.004, 0.0062, 0.01, 0.02]) {
            const s = surfaceValue(law, sigmaP, factor, halfWidth, X0);
            expect(s).toBeGreaterThan(0);
            // At sigma_P = 1e-4 the basal coefficient is exp(-254): the root is sigma_P to the last bit.
            expect(s).toBeLessThanOrEqual(sigmaP);
            const g = closureResidual(facet, sigmaP, s, factor, halfWidth);
            if (g > 0) {
              // s is the lower end: the root lies before the next double, whose residual is no smaller.
              const above = closureResidual(facet, sigmaP, nextUp(s), factor, halfWidth);
              expect(above).toBeLessThanOrEqual(0);
              expect(Math.abs(g)).toBeLessThanOrEqual(Math.abs(above));
            } else {
              const below = closureResidual(facet, sigmaP, nextDown(s), factor, halfWidth);
              expect(below).toBeGreaterThan(0);
              expect(Math.abs(g)).toBeLessThan(Math.abs(below));
            }
            // Non-vacuous: at the values the rows visit the surface value is neither end of [0, sigma_P].
            expect(s / sigmaP).toBeGreaterThan(0.3);
            if (sigmaP >= 0.004) expect(s / sigmaP).toBeLessThan(1 - 1e-6);
            // Monotone: s_P and the face's uptake sigma_P G(s_P) rise with sigma_P.
            const uptake = sigmaP * crystalFaceConductanceAt(PHYSICS, 1e-12, halfWidth, factor, facetCoefficient(law, s));
            expect(s).toBeGreaterThan(previous);
            expect(uptake).toBeGreaterThan(previousUptake);
            previous = s;
            previousUptake = uptake;
          }
        }
      }
      // sigma_P <= 0: s_P = 0 and the face carries nothing; a non-finite value is refused.
      expect(surfaceValue(law, 0, 1, RADIUS / 16, X0)).toBe(0);
      expect(surfaceValue(law, -SIGMA, 1, RADIUS / 16, X0)).toBe(0);
      expect(() => surfaceValue(law, Number.NaN, 1, RADIUS / 16, X0)).toThrow(/not finite/);
      expect(() => surfaceValue(law, Infinity, 1, RADIUS / 16, X0)).toThrow(/not finite/);
    }
  });

  it("matches the Jacobian coefficient to central differences of the face uptake, unlike the Picard coefficient", () => {
    const area = 3e-12;
    let largestPicardGap = 0;
    for (const facet of ["basal", "prism"] as const) {
      const law = facetLaw(facet === "basal" ? BASAL : PRISM, TEMP_C);
      for (const halfWidth of [RADIUS / 16, RADIUS / 64]) {
        for (const factor of [1, Math.SQRT2]) {
          const uptake = (sigmaP: number): number =>
            sigmaP * crystalFaceConductanceAt(PHYSICS, area, halfWidth, factor, facetCoefficient(law, surfaceValue(law, sigmaP, factor, halfWidth, X0)));
          for (const sigmaP of [0.002, 0.0062, 0.01]) {
            const step = 1e-6 * sigmaP;
            const central = (uptake(sigmaP + step) - uptake(sigmaP - step)) / (2 * step);
            const s = surfaceValue(law, sigmaP, factor, halfWidth, X0);
            const jacobian = crystalFaceConductanceAt(PHYSICS, area, halfWidth, factor, jacobianCoefficient(law, s));
            expect(Math.abs(jacobian / central - 1)).toBeLessThan(1e-6);
            // phi'(s) written out here: d(s exp(-sigma0/s))/ds = exp(-sigma0/s) (1 + sigma0/s).
            const sigma0 = law.sigma0;
            expect(Math.abs(jacobianCoefficient(law, s) / (Math.exp(-sigma0 / s) * (1 + sigma0 / s)) - 1)).toBeLessThan(1e-14);
            const picard = crystalFaceConductanceAt(PHYSICS, area, halfWidth, factor, facetCoefficient(law, s));
            largestPicardGap = Math.max(largestPicardGap, Math.abs(picard / central - 1));
          }
        }
      }
    }
    // The secant (Picard) coefficient is far from the derivative: the comparison above can fail.
    expect(largestPicardGap).toBeGreaterThan(0.5);
  });

  it("sets J and G to zero, never NaN, wherever alphaHK is zero (s = 0, negative, subnormal or underflowing)", () => {
    for (const arm of [BASAL, PRISM]) {
      const law = facetLaw(arm, TEMP_C);
      for (const s of [0, -1e-3, 5e-324, 1e-311, 1e-6]) {
        const coefficient = facetCoefficient(law, s);
        if (arm.facet === "prism" && s === 1e-6) continue; // exp(-1911) underflows only for the basal barrier
        expect(coefficient).toBe(0);
        expect(jacobianCoefficient(law, s)).toBe(0);
        expect(crystalFaceConductanceAt(PHYSICS, 1e-12, RADIUS / 16, 1, jacobianCoefficient(law, s))).toBe(0);
        expect(crystalFaceConductanceAt(PHYSICS, 1e-12, RADIUS / 16, 1, coefficient)).toBe(0);
      }
      // Written out without the guard, the formula is NaN at a subnormal s: the guard is needed.
      const raw = facetCoefficient(law, 5e-324) * (1 + law.sigma0 / 5e-324);
      expect(Number.isNaN(raw)).toBe(true);
      // A subnormal cell value: the bisection ends on a double with alphaHK zero.
      const s = surfaceValue(law, 5e-324, 1, RADIUS / 16, X0);
      expect(s >= 0 && s <= 5e-324).toBe(true);
      expect(jacobianCoefficient(law, s)).toBe(0);
    }
    // Inside Newton: boundary cells started at sigma_P = 0 carry zero G and J; the system stays
    // positive definite and the solve reaches the u = 0 start's uptake.
    const problem = problemFor(8, BASAL);
    const start = new Float64Array(problem.geometry.base.n);
    const cells = problem.geometry.boundaryCells;
    for (let k = 0; k < cells.length; k += 2) start[cells[k]!] = -SIGMA;
    const closure = facetClosure(problem, start);
    let zeroCells = 0;
    for (let k = 0; k < cells.length; k++) {
      const p = cells[k]!;
      expect(Number.isFinite(closure.jacobian[p]!) && Number.isFinite(closure.conductance[p]!)).toBe(true);
      if (k % 2 === 0) {
        expect(closure.jacobian[p]).toBe(0);
        expect(closure.conductance[p]).toBe(0);
        zeroCells++;
      }
    }
    expect(zeroCells).toBe(Math.ceil(cells.length / 2));
    expect(zeroCells).toBeGreaterThanOrEqual(5);
    const fromZero = solveNewton(problem, new Float64Array(problem.geometry.base.n));
    const fromHalf = solveNewton(problem, start);
    expect(fromHalf.converged).toBe(true);
    expect(Math.abs(fromHalf.uptake / fromZero.uptake - 1)).toBeLessThan(1e-9);
  });
});

describe("solver-axi operator from per-cell crystal conductances (V1b items 1 and 2)", () => {
  const keys = ["diag", "offW", "offE", "offS", "offN", "crystalG", "outerG", "rhs", "areaFactor", "volume", "areaR", "areaZ"] as const;
  const differing = (left: AxiOperator, right: AxiOperator): number => {
    let count = 0;
    for (const key of keys) {
      const a = left[key];
      const b = right[key];
      expect(a.length).toBe(b.length);
      for (let p = 0; p < a.length; p++) if (!Object.is(a[p], b[p])) count++;
    }
    return count;
  };

  it("reproduces the constant arm's operator bit for bit at 8, 16 and 32 cells", () => {
    for (const cells of [8, 16, 32]) {
      const { grid, filled } = sphere(cells);
      const geometry = assembleCrystalGeometry(grid, filled, PHYSICS, MONOPOLE, SIGMA);
      for (const constant of [0.1, alphaHK("basal", TEMP_C, SIGMA, "M1")]) {
        const arm: AxiArm = { kind: "constant", alphaHK: constant };
        const reference = assembleOperator(grid, filled, PHYSICS, arm, MONOPOLE, SIGMA);
        const coefficient = new Float64Array(geometry.base.n).fill(constant);
        const built = operatorFromCrystal(geometry, arm, crystalConductances(geometry, PHYSICS, coefficient), null);
        expect(differing(built, reference), `${cells} cells, alphaHK ${constant}`).toBe(0);
        expect(Array.from(built.active)).toEqual(Array.from(reference.active));
        expect(Array.from(built.crystalFaces)).toEqual(Array.from(reference.crystalFaces));
        // Non-vacuous: one ulp of the coefficient moves entries the comparison reads.
        const nudged = operatorFromCrystal(geometry, arm, crystalConductances(geometry, PHYSICS, coefficient.map((value) => nextUp(value))), null);
        expect(differing(nudged, reference)).toBeGreaterThan(geometry.boundaryCells.length);
        if (cells === 8) {
          // The same operator, so the same solve, bit for bit.
          const a = solvePcg(built, new Float64Array(built.n));
          const b = solvePcg(reference, new Float64Array(reference.n));
          expect(a.iterations).toBe(b.iterations);
          for (let p = 0; p < a.u.length; p++) expect(Object.is(a.u[p], b.u[p])).toBe(true);
        }
      }
      expect(enclosedVaporCells(geometry.base)).toBe(0);
    }
  });

  it("builds the Picard operator's diagonal, right side and row sums from the closure", () => {
    const problem = problemFor(8, PRISM);
    const u = solveNewton(problem, new Float64Array(problem.geometry.base.n)).u;
    const closure = facetClosure(problem, u);
    const picard = picardOperator(problem, closure);
    const system = newtonSystem(problem, closure, u);
    const base = problem.geometry.base;
    for (let p = 0; p < base.n; p++) {
      if (base.active[p] !== 1) {
        expect(picard.diag[p]).toBe(1);
        expect(picard.rhs[p]).toBe(0);
        continue;
      }
      const g = closure.conductance[p]!;
      // Row sums are the crystal plus outer conductance; the right side is -G sigma_inf.
      const rowSum = picard.diag[p]! + picard.offW[p]! + picard.offE[p]! + picard.offS[p]! + picard.offN[p]!;
      expect(Math.abs(rowSum - (g + picard.outerG[p]!))).toBeLessThanOrEqual(1e-12 * picard.diag[p]!);
      expect(Object.is(picard.rhs[p], -g * SIGMA)).toBe(true);
      // The Newton system: the same transport, J on the diagonal, J u - Q(u) on the right.
      const j = closure.jacobian[p]!;
      expect(Math.abs(system.diag[p]! - picard.diag[p]! - (j - g))).toBeLessThanOrEqual(1e-12 * system.diag[p]!);
      if (g > 0) expect(Object.is(system.rhs[p], j * u[p]! - g * (u[p]! + SIGMA))).toBe(true);
    }
  });
});

describe("solver-axi Newton (V1b item 3)", () => {
  it("converges quadratically on the 8-cell sphere when the inner solve is exact; Picard does not", () => {
    for (const arm of [BASAL, PRISM]) {
      const problem = problemFor(8, arm);
      let u: Float64Array = new Float64Array(problem.geometry.base.n);
      const measures: number[] = [outerMeasure(problem, u).relativeScaledResidual];
      for (let k = 0; k < 7; k++) {
        u = exactStep(problem, u);
        measures.push(outerMeasure(problem, u).relativeScaledResidual);
      }
      // In the quadratic regime (m below 0.1, the next one above the float64 floor) m_k+1 <= 10 m_k^2.
      let quadraticSteps = 0;
      for (let k = 0; k + 1 < measures.length; k++) {
        const m = measures[k]!;
        const next = measures[k + 1]!;
        if (m < 0.1 && next > 1e-12) {
          expect(next, `${arm.facet} step ${k}: ${measures.map((x) => x.toExponential(1)).join(" ")}`).toBeLessThanOrEqual(10 * m * m);
          quadraticSteps++;
        }
      }
      expect(quadraticSteps).toBeGreaterThanOrEqual(2);
      expect(measures[measures.length - 1]!).toBeLessThan(1e-12);
      // Picard (J replaced by G: A_G(u) u_new = b_G(u)) from the same start, the same number of solves.
      let v = new Float64Array(problem.geometry.base.n);
      for (let k = 0; k < 7; k++) {
        const picard = picardOperator(problem, facetClosure(problem, v));
        const solved = solvePcg(picard, v);
        expect(solved.converged).toBe(true);
        v = Float64Array.from(solved.u);
      }
      expect(outerMeasure(problem, v).relativeScaledResidual).toBeGreaterThan(1e-6);
    }
  });

  it("converges the 8-cell spheres from both registered starts as the probe did, reporting what it read", () => {
    // Probe summary.txt, static, 8 cells: -0.1960% (basal) and -0.0632% (prism); item 7: within 0.1 points.
    const probe = { basal: -0.196, prism: -0.0632 } as const;
    for (const arm of [BASAL, PRISM]) {
      const { grid, filled } = sphere(8);
      const result = solveSteady({ grid, filled, arm, conditions: CONDITIONS, outer: MONOPOLE }, ["zero", "constant-arm"]);
      expect(result.constantArmStart?.arm.alphaHK).toBe(alphaHK(arm.facet, TEMP_C, SIGMA, "M1"));
      expect(result.constantArmStart?.result.converged).toBe(true);
      const uptakes: number[] = [];
      for (const { start, result: solve } of result.solves) {
        const newton = solve as NewtonResult;
        expect(newton.method).toBe("newton");
        expect(newton.converged, start).toBe(true);
        expect(newton.failure).toBeNull();
        expect(newton.newtonSteps).toBeGreaterThan(2);
        expect(newton.newtonSteps).toBeLessThanOrEqual(10);
        expect(newton.steps.length).toBe(newton.newtonSteps);
        expect(newton.iterations).toBe(newton.steps.reduce((sum, step) => sum + step.innerIterations, 0));
        expect(newton.restarts).toBe(newton.steps.reduce((sum, step) => sum + step.innerRestarts, 0));
        // The reported final measures are those of A_G rebuilt at the final field, recomputed here.
        const op = newton.operator;
        const r = new Float64Array(op.n);
        residual(op, newton.u, r);
        let scaled = 0;
        let scaledRhs = 0;
        let oneNorm = 0;
        let sum = 0;
        for (let p = 0; p < op.n; p++) {
          scaled += (r[p]! / op.diag[p]!) ** 2;
          scaledRhs += (op.rhs[p]! / op.diag[p]!) ** 2;
          oneNorm += Math.abs(r[p]!);
          sum += r[p]!;
        }
        expect(Math.sqrt(scaled)).toBe(newton.scaledResidualNorm);
        expect(Math.sqrt(scaledRhs)).toBe(newton.scaledRhsNorm);
        expect(Math.sqrt(scaled)).toBeLessThanOrEqual(AXI_NEWTON_OUTER_LIMIT * Math.sqrt(scaledRhs));
        expect(newton.balance).toBeLessThanOrEqual(AXI_BALANCE_LIMIT);
        // The residual's sum is the flux imbalance: inflow - uptake over c_sat.
        expect(Math.abs(sum - (newton.inflow - newton.uptake) / PHYSICS.cSatPerM3)).toBeLessThan(1e-6 * (newton.uptake / PHYSICS.cSatPerM3));
        expect(oneNorm).toBe(newton.residualOneNorm);
        expect(Math.abs(newton.uptakeErrorBound / ((oneNorm * PHYSICS.cSatPerM3) / newton.uptake) - 1)).toBeLessThan(1e-15);
        expect(newton.uptakeErrorBound).toBeLessThan(1e-8);
        // The closure in the operator, recomputed with this file's own bisection and core's alphaHK.
        for (const p of Array.from(newton.surface.keys()).filter((q) => newton.surface[q]! > 0).slice(0, 40)) {
          const sigmaP = newton.u[p]! + SIGMA;
          const s = newton.surface[p]!;
          const g = closureResidual(arm.facet, sigmaP, s, op.areaFactor[p]!, (0.5 * RADIUS) / 8);
          const neighbour = closureResidual(arm.facet, sigmaP, g > 0 ? nextUp(s) : nextDown(s), op.areaFactor[p]!, (0.5 * RADIUS) / 8);
          expect(Math.sign(g) !== Math.sign(neighbour) || g === 0).toBe(true);
          expect(newton.coefficient[p]).toBe(alphaHK(arm.facet, TEMP_C, s, "M1"));
        }
        // The outer measures fall after the first step and end below the outer limit.
        const m = newton.outerMeasures;
        expect(m.length).toBe(newton.newtonSteps + 1);
        for (let k = 2; k < m.length; k++) expect(m[k]!).toBeLessThan(m[k - 1]!);
        expect(m[m.length - 1]).toBe(newton.relativeScaledResidual);
        uptakes.push(newton.uptake);
      }
      // Check 5: the two starts agree in uptake to 1e-9 relative.
      expect(Math.abs(uptakes[1]! / uptakes[0]! - 1)).toBeLessThan(1e-9);
      // Against the V1b static reference, as the probe read it.
      const radius = filledRadius(grid, filled);
      const reference = (radius * (SIGMA - sphereSurface(arm.facet, radius))) / SIGMA;
      const error = solverTotal(uptakes[0]!) / reference - 1;
      expect(Math.abs(100 * error - probe[arm.facet])).toBeLessThan(0.1);
      expect(Math.abs(100 * error - probe[arm.facet])).toBeLessThan(0.001);
    }
  });

  it("bounds the uptake's error by the reported one-norm, on fields stopped early", () => {
    for (const arm of [BASAL, PRISM]) {
      const problem = problemFor(8, arm);
      const zero = new Float64Array(problem.geometry.base.n);
      const reference = solveNewton(problem, zero);
      expect(reference.converged).toBe(true);
      expect(reference.uptakeErrorBound).toBeLessThan(1e-8);
      const constant = solveSteady({ grid: problem.grid, filled: problem.filled, arm: { kind: "constant", alphaHK: alphaHK(arm.facet, TEMP_C, SIGMA, "M1") }, conditions: CONDITIONS, outer: MONOPOLE });
      const below = (constant.solves[0]!.result as PcgResult).u;
      let largestError = 0;
      const stopped: NewtonResult[] = [];
      for (const maxSteps of [0, 1, 2, 3]) stopped.push(solveNewton(problem, zero, { maxSteps }));
      for (const maxSteps of [0, 1, 2]) stopped.push(solveNewton(problem, below, { maxSteps }));
      // An inner solve stopped by its iteration limit ends there, with the last accepted iterate.
      const innerStopped = solveNewton(problem, zero, { maxInnerIterations: 3 });
      expect(innerStopped.failure).toBe(AXI_PCG_ITERATION_LIMIT_FAILURE);
      expect(innerStopped.newtonSteps).toBe(1);
      expect(innerStopped.steps[0]!.innerConverged).toBe(false);
      expect(innerStopped.steps[0]!.innerIterations).toBe(3);
      stopped.push(innerStopped);
      for (const field of stopped) {
        expect(field.converged).toBe(false);
        const error = Math.abs(field.uptake / reference.uptake - 1);
        largestError = Math.max(largestError, error);
        const allowed = field.uptakeErrorBound * (field.uptake / reference.uptake) + reference.uptakeErrorBound;
        expect(error).toBeLessThanOrEqual(allowed);
      }
      for (const field of stopped.slice(0, 7)) expect(field.failure).toBe(AXI_NEWTON_STEP_LIMIT_FAILURE);
      // Non-vacuous: the stopped fields' uptakes are measurably wrong.
      expect(largestError).toBeGreaterThan(1e-2);
    }
  });

  it("refuses a vapor pocket enclosed by crystal before it starts, and names the step limit", () => {
    const h = 0.35e-6;
    const grid = makeAxiGrid({ cellSizeM: h, coreCellsR: 10, coreCellsZ: 10, extentRM: 200 * h, extentZM: 200 * h });
    // Cells (0, 0) and (1, 0) lie between the axis, the mirror plane and three crystal cells: a
    // two-cell pocket with no path to an outer face. Everything else is open.
    const pocket = fillFromCells(grid, [[2, 0], [0, 1], [1, 1]]);
    const geometry = assembleCrystalGeometry(grid, pocket, PHYSICS, MONOPOLE, SIGMA);
    expect(enclosedVaporCells(geometry.base)).toBe(2);
    const problem = newtonProblem(geometry, PHYSICS, BASAL, TEMP_C);
    const refused = solveNewton(problem, new Float64Array(geometry.base.n));
    expect(refused.converged).toBe(false);
    expect(refused.failure).toBe(AXI_ENCLOSED_VAPOR_FAILURE);
    expect(refused.newtonSteps).toBe(0);
    expect(refused.iterations).toBe(0);
    expect(refused.enclosedVaporCells).toBe(2);
    const steady = solveSteady({ grid, filled: pocket, arm: BASAL, conditions: CONDITIONS, outer: MONOPOLE });
    expect(steady.solves[0]!.result.failure).toBe(AXI_ENCLOSED_VAPOR_FAILURE);
    const growth = growCrystal({ grid, filled: pocket, arm: BASAL, conditions: CONDITIONS, outer: MONOPOLE, endRadiusFactor: 1.5 });
    expect(growth.status).toBe("not-converged");
    expect(growth.failure).toBe(AXI_ENCLOSED_VAPOR_FAILURE);
    expect(growth.events.length).toBe(1);
    expect(growth.events[0]!.solve.newton?.enclosedVaporCells).toBe(2);
    // The constant arm keeps a positive crystal conductance there, so its matrix stays nonsingular.
    const constant = solveSteady({ grid, filled: pocket, arm: { kind: "constant", alphaHK: 0.1 }, conditions: CONDITIONS, outer: MONOPOLE });
    expect((constant.solves[0]!.result as PcgResult).converged).toBe(true);
    // Open the pocket (remove crystal cell (1, 1)): nothing is enclosed and Newton converges.
    const open = Uint8Array.from(pocket);
    open[1 + grid.nr * 1] = 0;
    const openProblem = newtonProblem(assembleCrystalGeometry(grid, open, PHYSICS, MONOPOLE, SIGMA), PHYSICS, BASAL, TEMP_C);
    const opened = solveNewton(openProblem, new Float64Array(geometry.base.n));
    expect(opened.enclosedVaporCells).toBe(0);
    expect(opened.converged).toBe(true);
    // The step limit: registered at 50, named when reached.
    expect(AXI_NEWTON_MAX_STEPS).toBe(50);
    expect(AXI_NEWTON_OUTER_LIMIT).toBe(1e-11);
    expect(AXI_PCG_MAX_ITERATIONS).toBe(20_000);
    expect([AXI_INNER_SCALED_FLOOR, AXI_INNER_BALANCE_FLOOR, AXI_INNER_FORCING]).toEqual([1e-12, 1e-9, 1e-3]);
    const limited = solveNewton(openProblem, new Float64Array(geometry.base.n), { maxSteps: 2 });
    expect(limited.failure).toBe(AXI_NEWTON_STEP_LIMIT_FAILURE);
    expect(limited.newtonSteps).toBe(2);
    expect(opened.newtonSteps).toBeGreaterThan(2);
  });

  it("does not repeat an iterate whose scaled residual is small and whose balance is large", () => {
    const problem = problemFor(8, BASAL);
    const base = problem.geometry.base;
    // A field at the float64 floor of the outer measure.
    let star: Float64Array = new Float64Array(base.n);
    for (let k = 0; k < 8; k++) star = exactStep(problem, star);
    const starMeasures = outerMeasure(problem, star);
    expect(starMeasures.relativeScaledResidual).toBeLessThan(1e-13);
    // Perturb it so that its residual is c D_G on every empty cell: tiny once scaled by D_G, but
    // summed over the large outer cells it is a large flux imbalance.
    const closure = facetClosure(problem, star);
    const picard = picardOperator(problem, closure);
    let active = 0;
    for (let p = 0; p < base.n; p++) if (base.active[p] === 1) active++;
    const c = (5e-13 * starMeasures.scaledRhsNorm) / Math.sqrt(active);
    const system = newtonSystem(problem, closure, star);
    const target = new Float64Array(base.n);
    for (let p = 0; p < base.n; p++) if (base.active[p] === 1) target[p] = -c * picard.diag[p]!;
    const shift = solvePcgToTargets({ ...system, rhs: target }, new Float64Array(base.n), {
      weight: picard.diag,
      scaledTarget: 1e-8 * c * Math.sqrt(active),
      sumTarget: Infinity,
    });
    expect(shift.converged).toBe(true);
    const u = new Float64Array(base.n);
    for (let p = 0; p < base.n; p++) if (base.active[p] === 1) u[p] = star[p]! + shift.x[p]!;
    const uClosure = facetClosure(problem, u);
    const uPicard = picardOperator(problem, uClosure);
    const measures = residualMeasures(uPicard, u);
    expect(measures.relativeScaledResidual).toBeLessThanOrEqual(1e-12);
    expect(measures.balance).toBeGreaterThan(1e-9);
    expect(outerTestHolds(measures)).toBe(false);
    const targets = innerTargets(uPicard, measures, matrixUptake(uPicard, u));
    const uSystem = newtonSystem(problem, uClosure, u);
    // Without the balance clause the inner stop holds at x = u: the step would return u itself.
    const without = solvePcgToTargets(uSystem, u, { ...targets, sumTarget: Infinity });
    expect(without.iterations).toBe(0);
    for (let p = 0; p < base.n; p++) expect(Object.is(without.x[p], u[p])).toBe(true);
    // With it, the inner solve iterates, and the next iterate meets the outer test.
    const inner = solvePcgToTargets(uSystem, u, targets);
    expect(inner.converged).toBe(true);
    expect(inner.iterations).toBeGreaterThan(0);
    expect(Math.abs(inner.residualSum)).toBeLessThanOrEqual(targets.sumTarget);
    // Both exit quantities are b_J - A_J x recomputed from the matrix, not the recurrence's.
    const exitResidual = new Float64Array(base.n);
    residual(uSystem, inner.x, exitResidual);
    let weighted = 0;
    let sum = 0;
    for (let p = 0; p < base.n; p++) {
      weighted += (exitResidual[p]! / uPicard.diag[p]!) ** 2;
      sum += exitResidual[p]!;
    }
    expect(Math.sqrt(weighted)).toBe(inner.scaledResidualNorm);
    expect(sum).toBe(inner.residualSum);
    expect(Math.sqrt(weighted)).toBeLessThanOrEqual(targets.scaledTarget);
    expect(outerTestHolds(outerMeasure(problem, inner.x))).toBe(true);
    // And Newton from u ends converged after one step, not at the step limit.
    const fromU = solveNewton(problem, u);
    expect(fromU.converged).toBe(true);
    expect(fromU.newtonSteps).toBe(1);
  });
});

describe("solver-axi growth with the uniform-facet arm (V1b item 3, Growth)", () => {
  /** The V1b growth reference (item 5): t = integral dR / (vKin alphaHK(s(R)) s(R)), 64-point Gauss-Legendre. */
  function growthTime(facet: "basal" | "prism", r0: number, r1: number): number {
    const nodes = 64;
    const x = new Float64Array(nodes);
    const w = new Float64Array(nodes);
    for (let i = 0; i < nodes / 2; i++) {
      let z = Math.cos((Math.PI * (i + 0.75)) / (nodes + 0.5));
      let derivative = 0;
      for (let iteration = 0; iteration < 100; iteration++) {
        let p1 = 1;
        let p2 = 0;
        for (let k = 1; k <= nodes; k++) {
          const p3 = p2;
          p2 = p1;
          p1 = ((2 * k - 1) * z * p2 - (k - 1) * p3) / k;
        }
        derivative = (nodes * (z * p1 - p2)) / (z * z - 1);
        const previous = z;
        z = previous - p1 / derivative;
        if (Math.abs(z - previous) <= 1e-16) break;
      }
      x[i] = -z;
      x[nodes - 1 - i] = z;
      w[i] = 2 / ((1 - z * z) * derivative * derivative);
      w[nodes - 1 - i] = w[i]!;
    }
    const half = 0.5 * (r1 - r0);
    const middle = 0.5 * (r0 + r1);
    let sum = 0;
    for (let k = 0; k < nodes; k++) {
      const radius = middle + half * x[k]!;
      const s = sphereSurface(facet, radius);
      sum += w[k]! / (PHYSICS.vKinMS * alphaHK(facet, TEMP_C, s, "M1") * s);
    }
    return sum * half;
  }

  it("grows the 8-cell basal sphere to the probe's time to size, every event's Newton solve converged", () => {
    const cells = 8;
    const end = 1.5 * cells;
    const core = Math.ceil(end) + Math.max(4, Math.ceil(end / 2));
    const grid = makeAxiGrid({ cellSizeM: RADIUS / cells, coreCellsR: core, coreCellsZ: core, extentRM: 300 * RADIUS, extentZM: 300 * RADIUS });
    const filled = fillByCentre(grid, (r, z) => r * r + z * z <= cells * cells);
    const result = growCrystal({ grid, filled, arm: BASAL, conditions: CONDITIONS, outer: MONOPOLE, endRadiusFactor: 1.5 });
    expect(result.status).toBe("reached");
    expect(result.failure).toBeNull();
    expect(result.arm).toEqual(BASAL);
    expect(result.final.operator.arm).toEqual(BASAL);
    // The first event starts from u = 0 on the start crystal: the same solve as a fresh one.
    const fresh = solveNewton(newtonProblem(assembleCrystalGeometry(grid, filled, PHYSICS, MONOPOLE, SIGMA), PHYSICS, BASAL, TEMP_C), new Float64Array(grid.nr * grid.nz));
    expect(result.events[0]!.solve.uptakeHalf).toBe(fresh.uptake);
    expect(result.events[0]!.solve.newton?.steps).toBe(fresh.newtonSteps);
    let largestSteps = 0;
    for (const event of result.events) {
      expect(event.solve.converged).toBe(true);
      expect(event.solve.relativeScaledResidual).toBeLessThanOrEqual(AXI_NEWTON_OUTER_LIMIT);
      expect(event.solve.balance).toBeLessThanOrEqual(AXI_BALANCE_LIMIT);
      const newton = event.solve.newton!;
      expect(newton.innerIterations.length).toBe(newton.steps);
      expect(newton.innerIterations.reduce((sum, value) => sum + value, 0)).toBe(event.solve.iterations);
      expect(newton.enclosedVaporCells).toBe(0);
      largestSteps = Math.max(largestSteps, newton.steps);
    }
    // Later events start warm: fewer steps than the cold first event, on average.
    const laterMean = result.events.slice(1).reduce((sum, event) => sum + event.solve.newton!.steps, 0) / (result.events.length - 1);
    expect(laterMean).toBeLessThan(result.events[0]!.solve.newton!.steps);
    expect(largestSteps).toBeLessThanOrEqual(10);
    expect(Math.abs(result.ledger.imbalanceOverStart)).toBeLessThanOrEqual(1e-12);
    // Against the V1b growth reference: the probe read +5.1968% with 58 events (summary.txt), item 7.
    const reference = growthTime("basal", result.startRadiusM, result.targetRadiusM);
    // The probe's reference for this row: 165.924697664 s.
    expect(Math.abs(reference / 165.924697664 - 1)).toBeLessThan(1e-9);
    const error = (result.timeToTargetS as number) / reference - 1;
    expect(Math.abs(100 * error - 5.1968)).toBeLessThan(0.1);
    expect(result.events.length).toBe(58);
  });
});

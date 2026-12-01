// WP4 V1-V3 protocol item 3 (amended 2026-12-01): IC(0)-preconditioned conjugate gradients in
// u = sigma - sigma_inf, converged when the recomputed residual of the diagonally scaled system is
// at most 1e-12 of ||D^-1 b|| and the balance at most 1e-9 of the uptake, with a named failure at
// 20,000 iterations; each solve reports ||b - A u||_1 over its uptake as a bound on the uptake's
// error. Totals are checked against closed forms computed here (plates exactly, the cylinder
// against an independent one-dimensional solve of the same discretization, spheres against their
// volume-equivalent closed form), never a uniform field.

import { describe, expect, it } from "vitest";
import {
  AXI_BALANCE_LIMIT,
  AXI_PCG_ITERATION_LIMIT_FAILURE,
  AXI_PCG_MAX_ITERATIONS,
  AXI_SCALED_RESIDUAL_LIMIT,
  axiPhysics,
  buildSteadyOperator,
  fillByCentre,
  makeAxiGrid,
  residual,
  solvePcg,
  solveSteady,
  startingField,
  validateArm,
  type AxiArm,
  type SteadyProblem,
} from "../src/index.ts";

const H = 0.35e-6;
const SIGMA = 0.01;
const CONDITIONS = { tempC: -15, pressurePa: 101325, sigmaInfinity: SIGMA };
const PHYSICS = axiPhysics(CONDITIONS);
const RADIUS = 5.6e-6;

function sphereProblem(cells: number, arm: AxiArm): SteadyProblem {
  const h = RADIUS / cells;
  const core = cells + Math.max(4, Math.ceil(cells / 2));
  const grid = makeAxiGrid({ cellSizeM: h, coreCellsR: core, coreCellsZ: core, extentRM: 200 * RADIUS, extentZM: 200 * RADIUS });
  const filled = fillByCentre(grid, (r, z) => r * r + z * z <= cells * cells);
  return { grid, filled, arm, conditions: CONDITIONS, outer: { side: "monopole", top: "monopole" } };
}

/** Capacitance (m) from a half-plane uptake, and the volume-equivalent radius of the crystal. */
function sphereReading(problem: SteadyProblem, uptakeHalf: number): { capacitance: number; radius: number } {
  let half = 0;
  const { grid, filled } = problem;
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      if (filled[i + grid.nr * j] !== 1) continue;
      half += Math.PI * (grid.re[i + 1]! ** 2 - grid.re[i]! ** 2) * (grid.ze[j + 1]! - grid.ze[j]!);
    }
  }
  return {
    capacitance: (2 * uptakeHalf) / (4 * Math.PI * PHYSICS.diffusivityM2S * PHYSICS.cSatPerM3 * SIGMA),
    radius: Math.cbrt((3 * 2 * half) / (4 * Math.PI)),
  };
}

describe("solver-axi steady solve (protocol item 3)", () => {
  it("solves the plates exactly: per-area uptake and the linear profile", () => {
    for (const arm of [{ kind: "perfect-absorber" }, { kind: "constant", alphaHK: 1 }, { kind: "constant", alphaHK: 0.01 }] as AxiArm[]) {
      const gap = 16;
      const grid = makeAxiGrid({ cellSizeM: H, coreCellsR: 4, coreCellsZ: 12, extentRM: 4 * H, extentZM: (4 + gap) * H });
      const filled = fillByCentre(grid, (_r, z) => z < 4);
      const result = solveSteady({ grid, filled, arm, conditions: CONDITIONS, outer: { side: "noflux", top: "dirichlet" } });
      const solve = result.solves[0]!.result;
      expect(solve.converged).toBe(true);
      const kinetic = arm.kind === "constant" ? PHYSICS.kineticLengthM / arm.alphaHK : 0;
      const exact = (PHYSICS.diffusivityM2S * PHYSICS.cSatPerM3 * SIGMA) / (gap * H + kinetic);
      const perArea = solve.uptake / (Math.PI * (4 * H) ** 2);
      expect(Math.abs(perArea / exact - 1)).toBeLessThan(1e-10);
      const surface = (SIGMA * kinetic) / (gap * H + kinetic);
      for (let j = 4; j < grid.nz; j++) {
        const exactSigma = surface + ((SIGMA - surface) * (grid.zc[j]! - 4 * H)) / (gap * H);
        expect(Math.abs(solve.u[2 + grid.nr * j]! + SIGMA - exactSigma)).toBeLessThan(1e-9 * SIGMA);
      }
    }
  });

  it("matches an independent one-dimensional solve of the same cylinder discretization", () => {
    const a = 16;
    const b = 32;
    const arm: AxiArm = { kind: "constant", alphaHK: 1 };
    const grid = makeAxiGrid({ cellSizeM: H, coreCellsR: 24, coreCellsZ: 4, extentRM: b * H, extentZM: 4 * H });
    const filled = fillByCentre(grid, (r) => r < a);
    const solve = solveSteady({ grid, filled, arm, conditions: CONDITIONS, outer: { side: "dirichlet", top: "noflux" } }).solves[0]!.result;
    expect(solve.converged).toBe(true);
    const perLength = solve.uptake / (4 * H);
    // Thomas algorithm on r alone, per unit length, written from item 2 here.
    const { re, rc, nr } = grid;
    const m = nr - a;
    const lower = new Float64Array(m);
    const diagonal = new Float64Array(m);
    const upper = new Float64Array(m);
    const right = new Float64Array(m);
    const D = PHYSICS.diffusivityM2S;
    const crystal = (D * 2 * Math.PI * re[a]!) / (H / 2 + PHYSICS.kineticLengthM / 1);
    diagonal[0] += crystal;
    right[0] = -crystal * SIGMA;
    for (let k = 0; k + 1 < m; k++) {
      const g = (D * 2 * Math.PI * re[a + k + 1]!) / (rc[a + k + 1]! - rc[a + k]!);
      diagonal[k] += g;
      diagonal[k + 1] += g;
      upper[k] = -g;
      lower[k + 1] = -g;
    }
    diagonal[m - 1] += (D * 2 * Math.PI * re[nr]!) / (re[nr]! - rc[nr - 1]!);
    const c = new Float64Array(m);
    const d = new Float64Array(m);
    c[0] = upper[0]! / diagonal[0]!;
    d[0] = right[0]! / diagonal[0]!;
    for (let k = 1; k < m; k++) {
      const denominator = diagonal[k]! - lower[k]! * c[k - 1]!;
      c[k] = upper[k]! / denominator;
      d[k] = (right[k]! - lower[k]! * d[k - 1]!) / denominator;
    }
    const u = new Float64Array(m);
    u[m - 1] = d[m - 1]!;
    for (let k = m - 2; k >= 0; k--) u[k] = d[k]! - c[k]! * u[k + 1]!;
    const oneDimensional = PHYSICS.cSatPerM3 * crystal * (u[0]! + SIGMA);
    expect(Math.abs(perLength / oneDimensional - 1)).toBeLessThan(1e-10);
    // And against the continuum: the reviewers' 1D rerun printed -0.0406% for this row.
    const continuum =
      (2 * Math.PI * D * PHYSICS.cSatPerM3 * SIGMA) / (Math.log(b / a) + PHYSICS.kineticLengthM / (1 * a * H));
    expect(Math.abs(100 * (perLength / continuum - 1) - -0.0406)).toBeLessThan(0.0005);
  });

  it("converges an 8-cell sphere by the recomputed scaled residual and the balance, from both starts", () => {
    const problem = sphereProblem(8, { kind: "perfect-absorber" });
    const result = solveSteady(problem, ["zero", "minus-sigma-infinity"]);
    expect(result.arm).toEqual({ kind: "perfect-absorber" });
    const op = result.operator;
    let scaledRhsSquares = 0;
    for (let p = 0; p < op.n; p++) scaledRhsSquares += (op.rhs[p]! / op.diag[p]!) ** 2;
    for (const { result: solve } of result.solves) {
      expect(solve.converged).toBe(true);
      expect(solve.failure).toBeNull();
      // The reported residuals are b - A u recomputed from the matrix, not the recurrence.
      const r = new Float64Array(op.n);
      residual(op, solve.u, r);
      const norm = Math.sqrt(r.reduce((sum, value) => sum + value * value, 0));
      expect(norm).toBe(solve.residualNorm);
      let scaledSquares = 0;
      let oneNorm = 0;
      for (let p = 0; p < op.n; p++) {
        scaledSquares += (r[p]! / op.diag[p]!) ** 2;
        oneNorm += Math.abs(r[p]!);
      }
      expect(Math.sqrt(scaledSquares)).toBe(solve.scaledResidualNorm);
      expect(Math.sqrt(scaledRhsSquares)).toBe(solve.scaledRhsNorm);
      expect(solve.scaledResidualNorm).toBeLessThanOrEqual(AXI_SCALED_RESIDUAL_LIMIT * solve.scaledRhsNorm);
      expect(Math.abs(solve.inflow - solve.uptake)).toBeLessThanOrEqual(AXI_BALANCE_LIMIT * solve.uptake);
      // The one-norm bound is reported in the matrix's units: the uptake over c_sat.
      expect(oneNorm).toBe(solve.residualOneNorm);
      expect(Math.abs(solve.uptakeErrorBound / ((oneNorm * op.cSatPerM3) / solve.uptake) - 1)).toBeLessThan(1e-15);
      expect(solve.uptakeErrorBound).toBeLessThan(1e-8);
    }
    const [zero, minus] = result.solves.map((solve) => solve.result.uptake) as [number, number];
    expect(Math.abs(minus / zero - 1)).toBeLessThan(1e-9);
    // Against the volume-equivalent sphere: the probe read +0.105% (protocol item 7, within 0.1 points).
    const reading = sphereReading(problem, zero);
    expect(Math.abs(100 * (reading.capacitance / reading.radius - 1) - 0.105)).toBeLessThan(0.1);
  });

  it("reads an 8-cell kinetic sphere against R / (1 + X0 / (alphaHK R)) as the probe did", () => {
    const problem = sphereProblem(8, { kind: "constant", alphaHK: 0.1 });
    const solve = solveSteady(problem).solves[0]!.result;
    expect(solve.converged).toBe(true);
    const reading = sphereReading(problem, solve.uptake);
    const closedForm = reading.radius / (1 + PHYSICS.kineticLengthM / (0.1 * reading.radius));
    expect(Math.abs(100 * (reading.capacitance / closedForm - 1) - -0.228)).toBeLessThan(0.1);
  });

  it("ends in the named failure at the iteration limit without changing a tolerance", () => {
    expect(AXI_PCG_MAX_ITERATIONS).toBe(20_000);
    expect(AXI_SCALED_RESIDUAL_LIMIT).toBe(1e-12);
    expect(AXI_BALANCE_LIMIT).toBe(1e-9);
    const { operator } = buildSteadyOperator(sphereProblem(8, { kind: "constant", alphaHK: 1 }));
    const stopped = solvePcg(operator, startingField(operator, "zero"), 3);
    expect(stopped.converged).toBe(false);
    expect(stopped.failure).toBe(AXI_PCG_ITERATION_LIMIT_FAILURE);
    expect(stopped.iterations).toBe(3);
    expect(stopped.relativeScaledResidual).toBeGreaterThan(AXI_SCALED_RESIDUAL_LIMIT);
  });

  // Item 3 as first registered, ||b - A u||_2 <= 1e-12 ||b||_2, is below what float64 reaches on the
  // marked row v1s-16-a0p01: rounding of the exact solution alone reads 2.27e-12 there (plan, Tried
  // and rejected). Under the amended test the row converges well inside the limit, and its plain
  // residual stays above the first-registered bound, which is reported, not tested.
  it("converges the 16-cell sphere at alphaHK 0.01, where the test as first registered could not", () => {
    const problem = sphereProblem(16, { kind: "constant", alphaHK: 0.01 });
    const solve = solveSteady(problem).solves[0]!.result;
    expect(solve.converged).toBe(true);
    expect(solve.failure).toBeNull();
    expect(solve.iterations).toBeLessThan(1000);
    expect(solve.relativeScaledResidual).toBeLessThanOrEqual(AXI_SCALED_RESIDUAL_LIMIT);
    expect(solve.relativeResidual).toBeGreaterThan(1e-12);
    expect(Math.abs(solve.inflow - solve.uptake)).toBeLessThanOrEqual(AXI_BALANCE_LIMIT * solve.uptake);
    expect(solve.uptakeErrorBound).toBeLessThan(1e-8);
    // The probe read +0.005% for this row (protocol item 7, within 0.1 points).
    const reading = sphereReading(problem, solve.uptake);
    const closedForm = reading.radius / (1 + PHYSICS.kineticLengthM / (0.01 * reading.radius));
    expect(Math.abs(100 * (reading.capacitance / closedForm - 1) - 0.005)).toBeLessThan(0.1);
  });

  // The reported bound: A is a nonsingular M-matrix and b = -sigma_inf g, so the exact solution lies
  // in [-sigma_inf, 0] and U(u) - U(u_exact) = (u_exact / sigma_inf)^T (b - A u); hence
  // |U(u) - U(u_exact)| <= ||b - A u||_1 in the matrix's units. Fields stopped early by the iteration
  // limit carry a real error, which must sit inside the bound each reports; a bound with the wrong
  // units or a missing term fails here.
  it("bounds the uptake's error by the reported one-norm of the residual, on fields stopped early", () => {
    const { operator } = buildSteadyOperator(sphereProblem(8, { kind: "constant", alphaHK: 0.1 }));
    const reference = solvePcg(operator, startingField(operator, "zero"));
    expect(reference.converged).toBe(true);
    // The converged field's own error is at most its bound, far below the stopped fields' errors.
    expect(reference.uptakeErrorBound).toBeLessThan(1e-8);
    let largestError = 0;
    for (const iterations of [1, 2, 3, 5, 8, 13, 21]) {
      const stopped = solvePcg(operator, startingField(operator, "zero"), iterations);
      expect(stopped.converged).toBe(false);
      const error = Math.abs(stopped.uptake / reference.uptake - 1);
      largestError = Math.max(largestError, error);
      // |U - U*| / U <= bound; the reference's own error adds at most its bound.
      const allowed = stopped.uptakeErrorBound * (stopped.uptake / reference.uptake) + reference.uptakeErrorBound;
      expect(error).toBeLessThanOrEqual(allowed);
      expect(stopped.uptakeErrorBound).toBeGreaterThan(0);
    }
    // Non-vacuous: the stopped fields' uptakes are measurably wrong.
    expect(largestError).toBeGreaterThan(1e-4);
  });

  it("starts from u = -sigma_inf on empty cells only, and refuses arms outside the registered two", () => {
    const { operator } = buildSteadyOperator(sphereProblem(8, { kind: "perfect-absorber" }));
    const start = startingField(operator, "minus-sigma-infinity");
    for (let p = 0; p < operator.n; p++) expect(start[p]).toBe(operator.active[p] === 1 ? -SIGMA : 0);
    expect(() => validateArm({ kind: "constant", alphaHK: 0 })).toThrow(/alphaHK/);
    expect(() => validateArm({ kind: "constant", alphaHK: 1.5 })).toThrow(/alphaHK/);
    expect(() => validateArm({ kind: "uniform-facet" } as unknown as AxiArm)).toThrow(/unknown arm/);
  });
});

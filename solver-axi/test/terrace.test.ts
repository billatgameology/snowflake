// WP4 V4 protocol (registered 2026-12-01), items 1 to 3: the top-terrace arm's classification on
// hand-built shapes (item 1, "Tests": a cylinder, a hollowed column with a rim, a one-cell spike, a
// staircase, kink and concave cells, axis and mirror-plane ends, and a down-step), its law per cell
// and F = 1 on top terraces, the per-cell closure, and the sibling Newton entry with V1b item 3's
// tests and limits. Every expected class, run, end and top flag below was derived by hand from item
// 2's text, clause by clause, and is written out here; none is read from terrace.ts. The laws are
// derived here from the expected runs (a top-terrace run's cells take its facet's law, every other
// boundary cell coefficient one). Only small synthetic shapes and the V4 start body at 0.4 um run.

import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { alphaHK } from "@vcc/core";
import { phase10C0VS6ImportClosure } from "../../runner/src/phase10-c0v-s6-import-audit.ts";
import {
  AXI_BALANCE_LIMIT,
  AXI_ENCLOSED_VAPOR_FAILURE,
  AXI_INNER_BALANCE_FLOOR,
  AXI_NEWTON_OUTER_LIMIT,
  AXI_NEWTON_STEP_LIMIT_FAILURE,
  AXI_TOP_TERRACE_REMEDY_BALANCE_FLOOR,
  TERRACE_BASAL_DOWN,
  TERRACE_BASAL_UP,
  TERRACE_CONCAVE,
  TERRACE_END_AXIS,
  TERRACE_END_EDGE,
  TERRACE_END_MIRROR,
  TERRACE_END_STEP,
  TERRACE_KINK,
  TERRACE_LAW_BASAL,
  TERRACE_LAW_ONE,
  TERRACE_LAW_PRISM,
  TERRACE_NONE,
  TERRACE_PRISM_IN,
  TERRACE_PRISM_OUT,
  areaFactors,
  assembleCrystalGeometry,
  assembleOperator,
  axiPhysics,
  cellClosure,
  classifyTerraces,
  facetCoefficient,
  fillByCentre,
  fillFromCells,
  growCrystal,
  growToTime,
  innerTargets,
  makeAxiGrid,
  matrixUptake,
  newtonProblem,
  residual,
  residualMeasures,
  rimTopRun,
  solveNewton,
  solvePcg,
  solveSteady,
  solveTopTerrace,
  terraceAreaFactors,
  topTerraceClosure,
  topTerraceInnerTargets,
  topTerraceLaws,
  topTerracePicardOperator,
  topTerraceProblem,
  topTerraceRuns,
  topTerraceStartCheck,
  validateArm,
  type AxiArm,
  type AxiOuter,
  type AxiTopTerraceArm,
  type TerraceClassification,
  type TerraceRun,
  type TopTerraceProblem,
} from "../src/index.ts";

// The hand-built shapes and their expected classes, runs, ends, top flags and laws, derived by hand
// from item 2's text, are held in the fixture terrace-shapes.ts so that negative-controls.test.ts can
// reuse the down-step shape (item 8).
import { SHAPES, expectedClasses, expectedLaws, occupancyOf, runOf, type Shape } from "./terrace-shapes.ts";

describe("top-terrace classification on hand-built shapes (V4 item 2, item 1 Tests)", () => {
  for (const shape of SHAPES) {
    it(`classifies the ${shape.name}`, () => {
      const { nr, nz, filled } = occupancyOf(shape);
      const result: TerraceClassification = classifyTerraces({ nr, nz }, filled);
      expect(result.nr).toBe(nr);
      expect(result.nz).toBe(nz);
      // Clauses 1 and 2, cell by cell.
      expect(Array.from(result.cellClass)).toEqual(Array.from(expectedClasses(shape, nr, nz)));
      // Clauses 3 to 5: every run, in order, with its ends and top flag.
      expect(result.runs.map((run) => ({ ...run }))).toEqual(shape.runs.map(runOf));
      // Clause 5's consequence: a run is a top terrace exactly when neither end is a step.
      for (const run of result.runs) expect(run.top).toBe(run.firstEnd !== TERRACE_END_STEP && run.lastEnd !== TERRACE_END_STEP);
      // The law per cell and the top flags follow the expected runs.
      const { law, top } = expectedLaws(shape, nr, nz);
      expect(Array.from(result.law)).toEqual(Array.from(law));
      expect(Array.from(result.topTerrace)).toEqual(Array.from(top));
      // Kink and concave cells are never terrace cells; filled cells and non-boundary cells take no law.
      for (let p = 0; p < nr * nz; p++) {
        const cellClass = result.cellClass[p] as number;
        if (cellClass === TERRACE_KINK || cellClass === TERRACE_CONCAVE || cellClass === TERRACE_NONE) {
          expect(result.topTerrace[p]).toBe(0);
          expect(result.law[p]).toBe(TERRACE_LAW_ONE);
        }
      }
      // The top-terrace runs and the rim top.
      expect(topTerraceRuns(result).map((run) => ({ ...run }))).toEqual(shape.runs.filter((run) => run[6]).map(runOf));
      const rim = rimTopRun(result.runs);
      expect(rim === null ? null : [rim.last, rim.line]).toEqual(shape.rimTopOuter);
      // The occupancy is not modified.
      expect(Array.from(filled)).toEqual(Array.from(occupancyOf(shape).filled));
    });
  }

  it("covers every class, every end kind, both senses of both facings, and top and non-top runs", () => {
    const classes = new Set<number>();
    const ends = new Set<number>();
    let top = 0;
    let notTop = 0;
    for (const shape of SHAPES) {
      const { nr, nz, filled } = occupancyOf(shape);
      const result = classifyTerraces({ nr, nz }, filled);
      for (const value of result.cellClass) classes.add(value);
      for (const run of result.runs) {
        ends.add(run.firstEnd);
        ends.add(run.lastEnd);
        if (run.top) top++;
        else notTop++;
      }
    }
    expect([...classes].sort()).toEqual([TERRACE_NONE, TERRACE_BASAL_UP, TERRACE_BASAL_DOWN, TERRACE_PRISM_OUT, TERRACE_PRISM_IN, TERRACE_KINK, TERRACE_CONCAVE].sort());
    expect([...ends].sort()).toEqual([TERRACE_END_AXIS, TERRACE_END_MIRROR, TERRACE_END_EDGE, TERRACE_END_STEP].sort());
    expect(top).toBeGreaterThan(5);
    expect(notTop).toBeGreaterThan(5);
  });

  it("reads a down-step as an outside edge, decided by the supporting row alone", () => {
    const shape = SHAPES.find((entry) => entry.name === "down-step") as Shape;
    const { nr, nz, filled } = occupancyOf(shape);
    // Beyond the upper terrace's last cell (2, 4): the supporting cell (3, 3) is empty, ice lies at (3, 2).
    expect(filled[3 + nr * 3]).toBe(0);
    expect(filled[3 + nr * 2]).toBe(1);
    const upper = classifyTerraces({ nr, nz }, filled).runs.find((run) => run.line === 4 && run.kind === TERRACE_BASAL_UP) as TerraceRun;
    expect(upper.lastEnd).toBe(TERRACE_END_EDGE);
    expect(upper.top).toBe(true);
    // An up-step at the same place, a riser (3, 3) and (3, 4): (2, 4) now has ice below and at
    // larger r, a kink, and past the run's last cell (1, 4) the supporting cell (2, 3) is filled: a
    // step, so the terrace is no longer a top terrace and its cells take coefficient one.
    const raised = Uint8Array.from(filled);
    raised[3 + nr * 3] = 1;
    raised[3 + nr * 4] = 1;
    const stepped = classifyTerraces({ nr, nz }, raised);
    expect(stepped.cellClass[2 + nr * 4]).toBe(TERRACE_KINK);
    const same = stepped.runs.find((run) => run.line === 4 && run.kind === TERRACE_BASAL_UP) as TerraceRun;
    expect([same.first, same.last, same.firstEnd, same.lastEnd, same.top]).toEqual([0, 1, TERRACE_END_AXIS, TERRACE_END_STEP, false]);
    expect(stepped.law[0 + nr * 4]).toBe(TERRACE_LAW_ONE);
    expect(stepped.law[1 + nr * 4]).toBe(TERRACE_LAW_ONE);
  });

  it("does not let the axis or the mirror plane act as a filled face", () => {
    // One filled cell at (0, 0): the cells it touches are (1, 0) (ice at smaller r) and (0, 1) (ice
    // below); nothing beyond the axis or below the mirror plane is ice.
    const nr = 4;
    const nz = 4;
    const filled = fillFromCells({ nr, nz, coreCellsR: nr, coreCellsZ: nz }, [[0, 0]]);
    const result = classifyTerraces({ nr, nz }, filled);
    expect(result.cellClass[1]).toBe(TERRACE_PRISM_OUT);
    expect(result.cellClass[nr]).toBe(TERRACE_BASAL_UP);
    expect(Array.from(result.cellClass).filter((value) => value !== TERRACE_NONE)).toHaveLength(2);
    expect(result.runs.map((run) => [run.kind, run.firstEnd, run.lastEnd, run.top])).toEqual([
      [TERRACE_BASAL_UP, TERRACE_END_AXIS, TERRACE_END_EDGE, true],
      [TERRACE_PRISM_OUT, TERRACE_END_MIRROR, TERRACE_END_EDGE, true],
    ]);
    expect(() => classifyTerraces({ nr, nz }, new Uint8Array(3))).toThrow(/occupancy/);
  });
});

// ---------------------------------------------------------------------------------------------
// The V4 start body (item 2, "Start"): a cylinder of radius 2 um and half-length 4 um by cell-centre
// fill, on item 2's grid at 0.4 um (core 6.4 x 10.4 um, monopole at 1,200 um), at -5 C, 101325 Pa,
// sigma_inf 0.01 (item 4). Probe-known (probe/runs/h0.4-*).

const UM = 1e-6;
const CONDITIONS = { tempC: -5, pressurePa: 101325, sigmaInfinity: 0.01 };
const PHYSICS = axiPhysics(CONDITIONS);
const MONOPOLE: AxiOuter = { side: "monopole", top: "monopole" };
const TOP_TERRACE: AxiTopTerraceArm = { kind: "top-terrace", set: "M1" };

function startBody(hUm: number): { grid: ReturnType<typeof makeAxiGrid>; filled: Uint8Array } {
  const h = hUm * UM;
  const grid = makeAxiGrid({
    cellSizeM: h,
    coreCellsR: Math.round((6.4 * UM) / h),
    coreCellsZ: Math.round((10.4 * UM) / h),
    extentRM: 1200 * UM,
    extentZM: 1200 * UM,
  });
  const filled = fillByCentre(grid, (rCells, zCells) => rCells < (2 * UM) / h && zCells < (4 * UM) / h);
  return { grid, filled };
}

/** The closure's residual with core's alphaHK (the unprepared call) and this file's arithmetic. */
function closureResidual(facet: "basal" | "prism", sigmaP: number, s: number, factor: number, halfWidth: number): number {
  return (sigmaP - s) / halfWidth - (alphaHK(facet, CONDITIONS.tempC, s, "M1") * s) / (factor * PHYSICS.kineticLengthM);
}

const bits = new DataView(new ArrayBuffer(8));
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

describe("the top-terrace arm, its laws and F = 1 on top terraces (V4 items 1 and 2)", () => {
  it("validates and records the arm; the existing assembly and dispatchers refuse it by name", () => {
    expect(() => validateArm(TOP_TERRACE)).not.toThrow();
    expect(() => validateArm({ kind: "top-terrace", set: "CAK" } as unknown as AxiArm)).toThrow(/top-terrace with set CAK/);
    const { grid, filled } = startBody(0.4);
    expect(() => assembleOperator(grid, filled, PHYSICS, TOP_TERRACE, MONOPOLE, 0.01)).toThrow(/top-terrace operator/);
    expect(() => solveSteady({ grid, filled, arm: TOP_TERRACE, conditions: CONDITIONS, outer: MONOPOLE })).toThrow(/top-terrace operator/);
    expect(() => growCrystal({ grid, filled, arm: TOP_TERRACE, conditions: CONDITIONS, outer: MONOPOLE, endRadiusFactor: 1.5 })).toThrow(/top-terrace arm grows to an end time/);
    const problem = topTerraceProblem(grid, filled, PHYSICS, MONOPOLE, 0.01, TOP_TERRACE, -5);
    const result = solveTopTerrace(problem, new Float64Array(grid.nr * grid.nz));
    expect(result.arm).toEqual(TOP_TERRACE);
    expect(result.operator.arm).toEqual(TOP_TERRACE);
    // The laws are core's M1 basal and prism laws at T, bit for bit at the values the rows visit.
    const laws = topTerraceLaws(TOP_TERRACE, -5);
    expect(laws.basal.facet).toBe("basal");
    expect(laws.prism.facet).toBe("prism");
    for (const s of [5e-4, 1e-3, 1.27e-3, 2e-3, 1e-2]) {
      expect(facetCoefficient(laws.basal, s)).toBe(alphaHK("basal", -5, s, "M1"));
      expect(facetCoefficient(laws.prism, s)).toBe(alphaHK("prism", -5, s, "M1"));
    }
    // sigma0 at -5 C (probe/constants.log): 0.0987% basal, 0.4155% prism.
    expect(Math.abs(laws.basal.sigma0 / 0.0009873145144008908 - 1)).toBeLessThan(1e-15);
    expect(Math.abs(laws.prism.sigma0 / 0.0041547681786866155 - 1)).toBeLessThan(1e-15);
  });

  it("sets F to one on top-terrace cells only, from the window F, without changing the window", () => {
    // The hollowed column's rim top is two cells wide: its window F is not one.
    const shape = SHAPES.find((entry) => entry.name === "hollowed column with a rim") as Shape;
    const { nr, nz, filled } = occupancyOf(shape);
    const window = areaFactors({ nr, nz }, filled, { side: false, top: false });
    const before = Float64Array.from(window);
    const classification = classifyTerraces({ nr, nz }, filled);
    const factors = terraceAreaFactors(classification, window);
    let topNotOne = 0;
    for (let p = 0; p < nr * nz; p++) {
      if (classification.topTerrace[p] === 1) {
        expect(factors[p]).toBe(1);
        if (window[p] !== 1) topNotOne++;
      } else {
        expect(Object.is(factors[p], window[p])).toBe(true);
      }
    }
    expect(topNotOne).toBeGreaterThan(0);
    // The kink (1, 6) keeps its window F, which is not one.
    expect(factors[1 + nr * 6]).toBe(window[1 + nr * 6]);
    expect(window[1 + nr * 6]).toBeGreaterThan(1);
    expect(Array.from(window)).toEqual(Array.from(before));
  });

  it("closes each boundary cell with its own law: the facet law at F = 1 on top terraces, coefficient one elsewhere", () => {
    // The start body (5 x 10 cells at 0.4 um) with a one-layer rim (3..4, 10) on its end face: the
    // floor (0..1, 10) ends at the axis and at (2, 9), filled (a step), (2, 10) is a kink, the rim
    // top (3..4, 11) and the side (5, 0..10) are top terraces.
    const { grid, filled: start } = startBody(0.4);
    const filled = Uint8Array.from(start);
    filled[3 + grid.nr * 10] = 1;
    filled[4 + grid.nr * 10] = 1;
    const problem = topTerraceProblem(grid, filled, PHYSICS, MONOPOLE, 0.01, TOP_TERRACE, -5);
    expect(problem.classification.cellClass[2 + grid.nr * 10]).toBe(TERRACE_KINK);
    expect(problem.classification.law[0 + grid.nr * 10]).toBe(TERRACE_LAW_ONE);
    expect(problem.classification.law[3 + grid.nr * 11]).toBe(TERRACE_LAW_BASAL);
    expect(problem.classification.law[5 + grid.nr * 10]).toBe(TERRACE_LAW_PRISM);
    const geometry = assembleCrystalGeometry(grid, filled, PHYSICS, MONOPOLE, 0.01);
    const n = grid.nr * grid.nz;
    const solved = solveTopTerrace(problem, new Float64Array(n));
    expect(solved.converged).toBe(true);
    const u = solved.u;
    const closure = topTerraceClosure(problem, u);
    const halfWidth = 0.5 * grid.cellSizeM;
    const base = problem.geometry.base;
    let facetCells = 0;
    let oneCells = 0;
    for (const p of problem.geometry.boundaryCells) {
      const i = p % grid.nr;
      const j = (p - i) / grid.nr;
      const sigmaP = u[p]! + 0.01;
      // The faces' areas, summed here from the operator's area arrays and the crystal-face bits.
      const mask = base.crystalFaces[p]!;
      const areas: number[] = [];
      if ((mask & 1) !== 0) areas.push(base.areaR[i + (grid.nr + 1) * j]!);
      if ((mask & 2) !== 0) areas.push(base.areaR[i + 1 + (grid.nr + 1) * j]!);
      if ((mask & 4) !== 0) areas.push(base.areaZ[i]!);
      if ((mask & 8) !== 0) areas.push(base.areaZ[i]!);
      const law = problem.classification.law[p];
      if (law === TERRACE_LAW_ONE) {
        oneCells++;
        // Coefficient one with the window F: G = sum D A / (h/2 + F X0), J = G.
        const factor = geometry.base.areaFactor[p]!;
        expect(base.areaFactor[p]).toBe(factor);
        let expected = 0;
        for (const area of areas) expected += (PHYSICS.diffusivityM2S * area) / (halfWidth + factor * PHYSICS.kineticLengthM);
        expect(closure.conductance[p]).toBe(expected);
        expect(closure.jacobian[p]).toBe(expected);
        expect(closure.coefficient[p]).toBe(1);
        expect(closure.surface[p]).toBe((sigmaP * (factor * PHYSICS.kineticLengthM)) / (factor * PHYSICS.kineticLengthM + halfWidth));
      } else {
        facetCells++;
        const facet = law === TERRACE_LAW_BASAL ? "basal" : "prism";
        expect(law === TERRACE_LAW_BASAL || law === TERRACE_LAW_PRISM).toBe(true);
        // F = 1 here; s_P solves the closure to adjacent doubles with core's alphaHK.
        expect(base.areaFactor[p]).toBe(1);
        const s = closure.surface[p]!;
        const g = closureResidual(facet, sigmaP, s, 1, halfWidth);
        const neighbour = closureResidual(facet, sigmaP, g > 0 ? nextUp(s) : nextDown(s), 1, halfWidth);
        expect(Math.sign(g) !== Math.sign(neighbour) || g === 0).toBe(true);
        const coefficient = alphaHK(facet, -5, s, "M1");
        expect(closure.coefficient[p]).toBe(coefficient);
        let expected = 0;
        for (const area of areas) expected += (PHYSICS.diffusivityM2S * area) / (halfWidth + (1 * PHYSICS.kineticLengthM) / coefficient);
        expect(Math.abs(closure.conductance[p]! / expected - 1)).toBeLessThan(1e-15);
        // The Jacobian coefficient is the derivative of s alphaHK(s), not the secant: J > G.
        expect(closure.jacobian[p]!).toBeGreaterThan(closure.conductance[p]!);
      }
    }
    // Both branches are exercised: the floor's two cells and the kink take coefficient one.
    expect(oneCells).toBe(3);
    expect(facetCells).toBe(2 + 11);
    expect(facetCells + oneCells).toBe(problem.geometry.boundaryCells.length);
  });

  it("closes coefficient-one cells linearly for either sign of the cell value", () => {
    const halfWidth = 0.2e-6;
    for (const sigmaP of [-0.01, -1e-4, 0, 1e-4, 0.01]) {
      for (const factor of [1, 1.25, Math.SQRT2]) {
        const cell = cellClosure(null, sigmaP, factor, halfWidth, PHYSICS.kineticLengthM);
        expect(cell.coefficient).toBe(1);
        expect(cell.derivative).toBe(1);
        // (sigma - s)/(h/2) = s/(F X0), solved here.
        const s = (sigmaP * factor * PHYSICS.kineticLengthM) / (factor * PHYSICS.kineticLengthM + halfWidth);
        expect(Math.abs(cell.surface - s)).toBeLessThanOrEqual(1e-15 * Math.abs(sigmaP) + 0);
        expect(Math.sign(cell.surface)).toBe(Math.sign(sigmaP));
      }
    }
    expect(() => cellClosure(null, Number.NaN, 1, halfWidth, PHYSICS.kineticLengthM)).toThrow(/not finite/);
    const law = topTerraceLaws(TOP_TERRACE, -5).basal;
    const cell = cellClosure(law, 0.002, 1, halfWidth, PHYSICS.kineticLengthM);
    expect(cell.coefficient).toBe(alphaHK("basal", -5, cell.surface, "M1"));
    expect(cell.derivative).toBe(cell.coefficient * (1 + law.sigma0 / cell.surface));
  });
});

describe("the sibling Newton entry (V4 item 3: V1b item 3's tests and limits unchanged)", () => {
  it("converges on the start body, and its reported measures recompute from its own operator", () => {
    const { grid, filled } = startBody(0.4);
    const problem = topTerraceProblem(grid, filled, PHYSICS, MONOPOLE, 0.01, TOP_TERRACE, -5);
    const result = solveTopTerrace(problem, new Float64Array(grid.nr * grid.nz));
    expect(result.converged).toBe(true);
    expect(result.failure).toBeNull();
    expect(result.newtonSteps).toBeGreaterThan(2);
    expect(result.newtonSteps).toBeLessThanOrEqual(10);
    expect(result.innerBalanceFloor).toBe(AXI_INNER_BALANCE_FLOOR);
    const op = result.operator;
    const r = new Float64Array(op.n);
    residual(op, result.u, r);
    let scaled = 0;
    let scaledRhs = 0;
    let uptake = 0;
    let inflow = 0;
    for (let p = 0; p < op.n; p++) {
      scaled += (r[p]! / op.diag[p]!) ** 2;
      scaledRhs += (op.rhs[p]! / op.diag[p]!) ** 2;
      if (op.active[p] !== 1) continue;
      uptake += op.crystalG[p]! * (result.u[p]! + 0.01);
      inflow -= op.outerG[p]! * result.u[p]!;
    }
    // The outer test, recomputed: the scaled residual and the flux-form balance.
    expect(Math.sqrt(scaled)).toBe(result.scaledResidualNorm);
    expect(Math.sqrt(scaled)).toBeLessThanOrEqual(AXI_NEWTON_OUTER_LIMIT * Math.sqrt(scaledRhs));
    expect(Math.abs(inflow - uptake) / uptake).toBeLessThanOrEqual(AXI_BALANCE_LIMIT);
    expect(Math.abs(uptake * PHYSICS.cSatPerM3 / result.uptake - 1)).toBeLessThan(1e-14);
    // The operator is A_G of the closure at the final field.
    const closure = topTerraceClosure(problem, result.u);
    for (const p of problem.geometry.boundaryCells) expect(op.crystalG[p]).toBe(closure.conductance[p]);
    // The classification recorded is the problem's.
    expect(result.classification).toBe(problem.classification);
    expect(topTerraceRuns(result.classification).length).toBe(2);
  });

  it("is V1b's Newton bit for bit when every cell takes the basal law with the window F", () => {
    const { grid, filled } = startBody(0.4);
    const geometry = assembleCrystalGeometry(grid, filled, PHYSICS, MONOPOLE, 0.01);
    const classification = classifyTerraces(grid, filled);
    const law = new Uint8Array(grid.nr * grid.nz);
    for (const p of geometry.boundaryCells) law[p] = TERRACE_LAW_BASAL;
    const forced: TopTerraceProblem = {
      geometry,
      windowAreaFactor: geometry.base.areaFactor,
      physics: PHYSICS,
      arm: TOP_TERRACE,
      laws: topTerraceLaws(TOP_TERRACE, -5),
      classification: { ...classification, law },
    };
    const start = new Float64Array(grid.nr * grid.nz);
    const sibling = solveTopTerrace(forced, start);
    const v1b = solveNewton(newtonProblem(geometry, PHYSICS, { kind: "uniform-facet", facet: "basal", set: "M1" }, -5), start);
    expect(sibling.converged).toBe(true);
    expect(sibling.newtonSteps).toBe(v1b.newtonSteps);
    expect(sibling.iterations).toBe(v1b.iterations);
    let differing = 0;
    for (let p = 0; p < start.length; p++) if (!Object.is(sibling.u[p], v1b.u[p])) differing++;
    expect(differing).toBe(0);
    expect(sibling.outerMeasures).toEqual(v1b.outerMeasures);
  });

  it("is the constant arm at coefficient one when every cell takes coefficient one", () => {
    const { grid, filled } = startBody(0.4);
    const geometry = assembleCrystalGeometry(grid, filled, PHYSICS, MONOPOLE, 0.01);
    const classification = classifyTerraces(grid, filled);
    const forced: TopTerraceProblem = {
      geometry,
      windowAreaFactor: geometry.base.areaFactor,
      physics: PHYSICS,
      arm: TOP_TERRACE,
      laws: topTerraceLaws(TOP_TERRACE, -5),
      classification: { ...classification, law: new Uint8Array(grid.nr * grid.nz) },
    };
    const sibling = solveTopTerrace(forced, new Float64Array(grid.nr * grid.nz));
    const constant = assembleOperator(grid, filled, PHYSICS, { kind: "constant", alphaHK: 1 }, MONOPOLE, 0.01);
    const linear = solvePcg(constant, new Float64Array(grid.nr * grid.nz));
    expect(sibling.converged && linear.converged).toBe(true);
    // A linear closure: every Newton system is the constant arm's matrix (J = G), each inner solve
    // stops at its forcing target, and the operator is the constant arm's, bit for bit.
    expect(sibling.newtonSteps).toBeLessThanOrEqual(10);
    for (const step of sibling.steps) expect(step.innerConverged).toBe(true);
    for (const key of ["diag", "crystalG", "rhs", "offW", "offE", "offS", "offN"] as const) {
      for (let p = 0; p < constant.n; p++) expect(Object.is(sibling.operator[key][p], constant[key][p]), key).toBe(true);
    }
    expect(Math.abs(sibling.uptake / linear.uptake - 1)).toBeLessThan(1e-9);
  });

  it("takes V1b's inner targets at the default floor, the registered remedy's floor only when asked, nothing else", () => {
    const { grid, filled } = startBody(0.4);
    const problem = topTerraceProblem(grid, filled, PHYSICS, MONOPOLE, 0.01, TOP_TERRACE, -5);
    const u = new Float64Array(grid.nr * grid.nz);
    const picard = topTerracePicardOperator(problem, topTerraceClosure(problem, u));
    const measures = residualMeasures(picard, u);
    const uptake = matrixUptake(picard, u);
    const v1b = innerTargets(picard, measures, uptake);
    expect(topTerraceInnerTargets(picard, measures, uptake, AXI_INNER_BALANCE_FLOOR)).toEqual(v1b);
    const remedy = topTerraceInnerTargets(picard, measures, uptake, AXI_TOP_TERRACE_REMEDY_BALANCE_FLOOR);
    expect(remedy.scaledTarget).toBe(v1b.scaledTarget);
    expect(remedy.sumTarget).toBe(Math.max(0.5e-9, 1e-3 * measures.balance) * uptake);
    expect(() => topTerraceInnerTargets(picard, measures, uptake, 1e-10)).toThrow(/inner sum floor/);
    expect(() => solveTopTerrace(problem, u, { innerBalanceFloor: 2e-9 })).toThrow(/inner sum floor/);
    // The remedy changes no limit: the solve still converges under the outer test.
    const remedied = solveTopTerrace(problem, u, { innerBalanceFloor: AXI_TOP_TERRACE_REMEDY_BALANCE_FLOOR });
    expect(remedied.converged).toBe(true);
    expect(remedied.innerBalanceFloor).toBe(0.5e-9);
    expect(remedied.relativeScaledResidual).toBeLessThanOrEqual(AXI_NEWTON_OUTER_LIMIT);
    // The other arms keep their paths: the floor is refused for them.
    expect(() =>
      growToTime({ grid, filled, arm: { kind: "constant", alphaHK: 0.1 }, conditions: CONDITIONS, outer: MONOPOLE, endTimeS: 1, readoutTimesS: [], innerBalanceFloor: 1e-9 }),
    ).toThrow(/top-terrace entry's parameter/);
  });

  it("names its failures: enclosed vapor before it starts, the step limit when reached", () => {
    const h = 0.4e-6;
    const grid = makeAxiGrid({ cellSizeM: h, coreCellsR: 10, coreCellsZ: 10, extentRM: 200 * h, extentZM: 200 * h });
    // (0, 0) and (1, 0) lie between the axis, the mirror plane and three crystal cells.
    const pocket = fillFromCells(grid, [[2, 0], [0, 1], [1, 1]]);
    const refused = solveTopTerrace(topTerraceProblem(grid, pocket, PHYSICS, MONOPOLE, 0.01, TOP_TERRACE, -5), new Float64Array(grid.nr * grid.nz));
    expect(refused.failure).toBe(AXI_ENCLOSED_VAPOR_FAILURE);
    expect(refused.enclosedVaporCells).toBe(2);
    expect(refused.newtonSteps).toBe(0);
    const { grid: g4, filled } = startBody(0.4);
    const limited = solveTopTerrace(topTerraceProblem(g4, filled, PHYSICS, MONOPOLE, 0.01, TOP_TERRACE, -5), new Float64Array(g4.nr * g4.nz), { maxSteps: 2 });
    expect(limited.failure).toBe(AXI_NEWTON_STEP_LIMIT_FAILURE);
    expect(limited.newtonSteps).toBe(2);
    expect(limited.converged).toBe(false);
  });

  it("gives check 5's second start: the coefficient-one field lies below the solution, and both starts agree", () => {
    const { grid, filled } = startBody(0.4);
    const check = topTerraceStartCheck(grid, filled, CONDITIONS, MONOPOLE, TOP_TERRACE);
    expect(check.constantArm.arm).toEqual({ kind: "constant", alphaHK: 1 });
    expect(check.constantArm.result.converged).toBe(true);
    const second = check.fromConstantArm;
    expect(second?.converged).toBe(true);
    const problem = topTerraceProblem(grid, filled, PHYSICS, MONOPOLE, 0.01, TOP_TERRACE, -5);
    const first = solveTopTerrace(problem, new Float64Array(grid.nr * grid.nz));
    // V4 item 3: below the solution on every vapor cell, since alphaHK(s*) F <= 1 on the top terraces.
    let above = 0;
    for (let p = 0; p < first.u.length; p++) if (filled[p] !== 1 && check.constantArm.result.u[p]! > first.u[p]!) above++;
    expect(above).toBe(0);
    // Check 5: the two starts agree in uptake to 1e-9 (start-check5.log: 5.0e-12 or better).
    expect(Math.abs((second?.uptake as number) / first.uptake - 1)).toBeLessThan(1e-9);
    // Non-vacuous: the start differs from the solution.
    expect(Math.abs(check.constantArm.result.uptake / first.uptake - 1)).toBeGreaterThan(1e-3);
  });

  it("is reached from index.ts by the import audit (check 9)", () => {
    const receipt = phase10C0VS6ImportClosure(fileURLToPath(new URL("../..", import.meta.url)), "solver-axi/src/index.ts");
    expect(receipt.closure.map((entry) => entry.path)).toContain("solver-axi/src/terrace.ts");
    expect(receipt.forbiddenIdentifiers).toEqual([]);
    expect(receipt.builtinModules).toEqual([]);
  });
});

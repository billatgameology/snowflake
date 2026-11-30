// Phase 10 WP1 — the known-answer verification harness (decision 0063 item 4).
//
// The harness lives in verification/known-answer/, outside runner/ and solver-cpu/src/. These
// tests are what puts its pure modules into the type check and the suite. They use tiny lattices
// and small walks only; the registered rows run through the harness's own command line.
//
// Each block checks one side against something it did not produce: lattice sets against their
// symmetry group and exact counts, closed forms against the transcribed source values, the walk
// against exact capacitances, and the lattice readout against the solver's own boundary state.

import { describe, expect, it } from "vitest";
import { kineticLength, mirror, rot60, vKin, zmirror } from "@vcc/core";
import { sphericalAnalytic } from "@vcc/solver-cpu";
import {
  KNOWN_ANSWER_CASES,
  knownAnswerCase,
  ONE_ATMOSPHERE_PA,
  PERFECT_ABSORBER_PRESSURE_PA,
} from "../../verification/known-answer/cases.ts";
import { computeReference, type ReferenceRow } from "../../verification/known-answer/reference.ts";
import {
  assembleLatticeRow,
  assembleTable,
  expectedHooks,
  gateBandG2,
  gateVerdictG2,
  joinRow,
  markForecasts,
  worseBand,
  type K4Pair,
  type LatticeRow,
  type TableRow,
} from "../../verification/known-answer/table.ts";
import {
  capacitanceInCavity,
  freeSpaceFromCavity,
  kineticSphereCapacitance,
  oblateCapacitance,
  prolateCapacitance,
  spheroidCapacitance,
  westbrookPrismCapacitance,
} from "../../verification/known-answer/references.ts";
import {
  circumscribedRadius,
  continuumBody,
  continuumVolume,
  shapeOffsets,
  SITE_VOLUME_CELLS,
  type LatticeShape,
} from "../../verification/known-answer/shapes.ts";
import {
  buildCase,
  fieldSnapshot,
  KNOWN_ANSWER_CONDITIONS,
  readStaticTotals,
  relaxInChunks,
  restoreField,
  type StaticCase,
} from "../../verification/known-answer/static-solve.ts";
import {
  bodyDistance,
  capacitanceInCavityByWalk,
  cavityDistance,
  cavityRadiusByWalk,
  freeSpaceCapacitanceByWalk,
  hexagonSignedDistance,
} from "../../verification/known-answer/walk-on-spheres.ts";

const WALK = { walkers: 200_000, seed: 7, epsilon: 1e-4 } as const;

describe("known-answer shapes", () => {
  const shapes: LatticeShape[] = [
    { kind: "ball", radiusCells: 6 },
    { kind: "spheroid", equatorialCells: 8, polarCells: 2 },
    { kind: "spheroid", equatorialCells: 2, polarCells: 8 },
    { kind: "hexPrism", hexRadiusCells: 3, layers: 5 },
  ];

  it("builds sets that are exactly D6h-symmetric about the centre site", () => {
    for (const shape of shapes) {
      const offsets = shapeOffsets(shape);
      const members = new Set(offsets.map(([di, dj, dk]) => `${di},${dj},${dk}`));
      expect(members.size).toBe(offsets.length);
      for (const [di, dj, dk] of offsets) {
        const [ri, rj] = rot60(di, dj, 0, 0);
        const [mi, mj] = mirror(di, dj, 0, 0);
        expect(members.has(`${ri},${rj},${dk}`)).toBe(true);
        expect(members.has(`${mi},${mj},${dk}`)).toBe(true);
        expect(members.has(`${di},${dj},${zmirror(dk, 0)}`)).toBe(true);
      }
    }
  });

  it("counts the balls the oracle map counted independently", () => {
    expect(shapeOffsets({ kind: "ball", radiusCells: 6 }).length).toBe(1027);
    expect(shapeOffsets({ kind: "ball", radiusCells: 12 }).length).toBe(8377);
  });

  it("counts the spheroids the reviewer counted with float Cartesian distances", () => {
    // Symmetry alone cannot tell an oblate set from a prolate one; these counts can.
    const count = (equatorialCells: number, polarCells: number): number =>
      shapeOffsets({ kind: "spheroid", equatorialCells, polarCells }).length;
    expect(count(8, 2)).toBe(581);
    expect(count(2, 8)).toBe(155);
    expect(count(32, 8)).toBe(39413);
    expect(count(8, 32)).toBe(9905);
    expect(count(16, 4)).toBe(4875);
    expect(count(4, 16)).toBe(1245);
    // Independent recount for one of them, with the Cartesian embedding written out here.
    let brute = 0;
    for (let dk = -3; dk <= 3; dk++) {
      for (let dj = -12; dj <= 12; dj++) {
        for (let di = -12; di <= 12; di++) {
          const x = di + dj / 2;
          const y = (dj * Math.sqrt(3)) / 2;
          if ((x * x + y * y) / 64 + (dk * dk) / 4 <= 1 + 1e-12) brute++;
        }
      }
    }
    expect(brute).toBe(581);
  });

  it("gives each continuum body the volume of its sites", () => {
    for (const shape of shapes) {
      const count = shapeOffsets(shape).length;
      const body = continuumBody(shape, count);
      expect(continuumVolume(body)).toBeCloseTo(count * SITE_VOLUME_CELLS, 9);
    }
    const prism = continuumBody({ kind: "hexPrism", hexRadiusCells: 7, layers: 15 }, 169 * 15);
    if (prism.kind !== "hexPrism") throw new Error("expected a prism");
    expect(prism.circumradius ** 2).toBeCloseTo(49 + 7 + 1 / 3, 12);
    expect(prism.halfLength).toBe(7.5);
    expect(() => continuumBody({ kind: "hexPrism", hexRadiusCells: 7, layers: 15 }, 100)).toThrow(
      /site count/,
    );
  });

  it("keeps a radius-12 ball within 0.1% of its nominal radius by volume", () => {
    const body = continuumBody({ kind: "ball", radiusCells: 12 }, 8377);
    if (body.kind !== "sphere") throw new Error("expected a sphere");
    expect(Math.abs(body.radius / 12 - 1)).toBeLessThan(1e-3);
  });

  it("refuses even prism thickness and non-integer sizes", () => {
    expect(() => shapeOffsets({ kind: "hexPrism", hexRadiusCells: 3, layers: 4 })).toThrow(/odd/);
    expect(() => shapeOffsets({ kind: "ball", radiusCells: 2.5 })).toThrow(/positive integer/);
  });
});

describe("known-answer closed forms", () => {
  it("reproduces the transcribed prism values of research/westbrook-2008.md", () => {
    // C/a at aspect ratio 0.25, 1 and 4 with a = 1, so L = 2 * aspect.
    expect(westbrookPrismCapacitance(1, 0.5)).toBeCloseTo(0.7748, 4);
    expect(westbrookPrismCapacitance(1, 2)).toBeCloseTo(1.131, 4);
    expect(westbrookPrismCapacitance(1, 8)).toBeCloseTo(2.1385, 4);
    expect(() => westbrookPrismCapacitance(1, 200)).toThrow(/fit range/);
  });

  it("reproduces the transcribed 4:1 spheroid values and the sphere and disc limits", () => {
    expect(prolateCapacitance(1, 4) / 4).toBeCloseTo(0.469239, 6);
    expect(oblateCapacitance(4, 1) / 4).toBeCloseTo(0.734568, 6);
    expect(spheroidCapacitance(3, 3)).toBe(3);
    expect(oblateCapacitance(1, 1 - 1e-9)).toBeCloseTo(1, 4);
    expect(prolateCapacitance(1 - 1e-9, 1)).toBeCloseTo(1, 4);
    expect(oblateCapacitance(1, 1e-9)).toBeCloseTo(2 / Math.PI, 6);
  });

  it("agrees with the project's sphere reference for a kinetic sphere in a shell", () => {
    const { tempC, sigmaInfinity, dxUm } = KNOWN_ANSWER_CONDITIONS;
    const dxM = dxUm * 1e-6;
    const radiusCells = 12.3;
    const shellCells = 41.7;
    for (const pressurePa of [ONE_ATMOSPHERE_PA, PERFECT_ABSORBER_PRESSURE_PA]) {
      for (const constantAlphaHK of [1, 0.1, 0.01]) {
        const x0M = kineticLength(tempC, pressurePa);
        const analytic = sphericalAnalytic(
          { radiusM: radiusCells * dxM, farRadiusM: shellCells * dxM, sigmaInfinity, tempC, pressurePa },
          constantAlphaHK,
        );
        const volumeRate = 4 * Math.PI * (radiusCells * dxM) ** 2 * analytic.growthVelocityMS;
        const fromReference = volumeRate / (4 * Math.PI * x0M * vKin(tempC) * sigmaInfinity * dxM);
        const fromSeries = capacitanceInCavity(
          kineticSphereCapacitance(radiusCells, x0M / dxM, constantAlphaHK),
          shellCells,
        );
        expect(fromSeries / fromReference).toBeCloseTo(1, 12);
        expect(freeSpaceFromCavity(fromSeries, shellCells)).toBeCloseTo(
          kineticSphereCapacitance(radiusCells, x0M / dxM, constantAlphaHK),
          10,
        );
      }
    }
  });
});

describe("known-answer walk on spheres", () => {
  it("measures distances to a hexagon whose corners lie on the x axis", () => {
    const apothem = Math.sqrt(3) / 2;
    expect(hexagonSignedDistance(0, 0, apothem)).toBeCloseTo(-apothem, 12);
    expect(hexagonSignedDistance(1, 0, apothem)).toBeCloseTo(0, 12); // a corner
    expect(hexagonSignedDistance(0, apothem, apothem)).toBeCloseTo(0, 12); // an edge midpoint
    expect(hexagonSignedDistance(2, 0, apothem)).toBeCloseTo(1, 12); // beyond a corner
    expect(hexagonSignedDistance(0, 2, apothem)).toBeCloseTo(2 - apothem, 12);
    const cavity = { kind: "hexPrism", circumradius: 10, halfHeight: 4 } as const;
    expect(cavityDistance(cavity, 0, 0, 0)).toBeCloseTo(4, 12);
    expect(cavityDistance(cavity, 0, 0, 3.5)).toBeCloseTo(0.5, 12);
    expect(cavityDistance(cavity, 10, 0, 0)).toBeCloseTo(0, 12);
    const prism = { kind: "hexPrism", circumradius: 1, halfLength: 2 } as const;
    expect(bodyDistance(prism, 0, 0, 5)).toBeCloseTo(3, 12);
    expect(bodyDistance(prism, 4, 0, 0)).toBeCloseTo(3, 12);
    expect(bodyDistance(prism, 4, 0, 6)).toBeCloseTo(5, 12);
    expect(bodyDistance(prism, 0, 0, 0)).toBeLessThan(0);
  });

  it("never overestimates the distance to a spheroid", () => {
    // Brute-force nearest surface point on a 4:1 prolate spheroid against the bound in use.
    const body = { kind: "spheroid", equatorial: 1, polar: 4 } as const;
    for (const [x, z] of [
      [1.5, 0],
      [0, 5],
      [1.2, 3.5],
      [3, 3],
      [0.3, 4.2],
    ] as const) {
      let nearest = Infinity;
      for (let step = 0; step <= 20_000; step++) {
        const angle = (Math.PI * step) / 20_000;
        nearest = Math.min(nearest, Math.hypot(x - Math.sin(angle), z - 4 * Math.cos(angle)));
      }
      const bound = bodyDistance(body, x, 0, z);
      expect(bound).toBeGreaterThan(0);
      expect(bound).toBeLessThanOrEqual(nearest + 1e-6);
    }
  });

  it("returns the radius of a spherical cavity and brackets a hexagonal prism", () => {
    const sphere = cavityRadiusByWalk({ kind: "sphere", radius: 5 }, { ...WALK, walkers: 2000 });
    // From the centre the first jump lands on the wall, up to rounding in the last digits.
    expect(Math.abs(sphere.value - 5)).toBeLessThan(2 * WALK.epsilon);
    const prism = cavityRadiusByWalk({ kind: "hexPrism", circumradius: 10, halfHeight: 10 }, WALK);
    // Between the inscribed sphere (the apothem) and the circumscribed one.
    expect(prism.value).toBeGreaterThan((Math.sqrt(3) / 2) * 10);
    expect(prism.value).toBeLessThan(Math.hypot(10, 10));
    expect(prism.standardError / prism.value).toBeLessThan(1e-3);
  });

  it("recovers the exact capacitance of a sphere inside a concentric sphere", () => {
    const exact = 1 / (1 / 2 - 1 / 9);
    const walk = capacitanceInCavityByWalk(
      { kind: "sphere", radius: 2 },
      { kind: "sphere", radius: 9 },
      2.5,
      8,
      WALK,
    );
    expect(walk.capacitance.standardError / exact).toBeLessThan(0.01);
    expect(Math.abs(walk.capacitance.value - exact)).toBeLessThan(4 * walk.capacitance.standardError);
  });

  it("recovers the unit cube's published 0.6607 and a 4:1 prolate spheroid in free space", () => {
    const cube = freeSpaceCapacitanceByWalk(
      { kind: "box", halfX: 0.5, halfY: 0.5, halfZ: 0.5 },
      Math.hypot(0.5, 0.5, 0.5),
      WALK,
    );
    expect(cube.capacitance.standardError).toBeLessThan(0.005);
    expect(Math.abs(cube.capacitance.value - 0.6607)).toBeLessThan(4 * cube.capacitance.standardError);
    const spheroid = freeSpaceCapacitanceByWalk({ kind: "spheroid", equatorial: 1, polar: 4 }, 4, WALK);
    const exact = prolateCapacitance(1, 4);
    expect(spheroid.capacitance.standardError / exact).toBeLessThan(0.01);
    expect(Math.abs(spheroid.capacitance.value - exact)).toBeLessThan(
      4 * spheroid.capacitance.standardError,
    );
  });

  it("gives a sphere in a hexagonal-prism cavity the leading-order value from the cavity radius", () => {
    // Two different estimators of the same number: the two-sphere capacitance, and the
    // concentric-shell formula fed with the walk's cavity radius.
    const cavity = { kind: "hexPrism", circumradius: 10, halfHeight: 10 } as const;
    const radius = cavityRadiusByWalk(cavity, WALK);
    const direct = capacitanceInCavityByWalk({ kind: "sphere", radius: 3 }, cavity, 3.3, 8.4, WALK);
    const viaRadius = capacitanceInCavity(3, radius.value);
    expect(Math.abs(direct.capacitance.value - viaRadius)).toBeLessThan(
      4 * direct.capacitance.standardError + 1e-3,
    );
    expect(direct.capacitance.standardError / viaRadius).toBeLessThan(0.01);
  });

  it("is a pure function of its seed", () => {
    const cavity = { kind: "hexPrism", circumradius: 6, halfHeight: 5 } as const;
    const options = { walkers: 5000, seed: 11, epsilon: 1e-3 };
    expect(cavityRadiusByWalk(cavity, options).value).toBe(cavityRadiusByWalk(cavity, options).value);
    expect(cavityRadiusByWalk(cavity, { ...options, seed: 12 }).value).not.toBe(
      cavityRadiusByWalk(cavity, options).value,
    );
  });
});

describe("known-answer static solve", () => {
  const ball: StaticCase = {
    id: "test-ball3",
    shape: { kind: "ball", radiusCells: 3 },
    alphaHKConstant: 1,
    pressurePa: ONE_ATMOSPHERE_PA,
    domainHalfExtent: 10,
  };

  function solve(staticCase: StaticCase, chunkSweeps: number) {
    const built = buildCase(staticCase, chunkSweeps);
    const outcome = relaxInChunks(built, 400_000);
    expect(outcome.converged).toBe(true);
    return { built, outcome, totals: readStaticTotals(built, staticCase.alphaHKConstant, outcome.lastReport) };
  }

  it("imposes the constant on every boundary cell and reproduces the boundary law", () => {
    const { built, totals } = solve(ball, 100_000);
    expect(built.hooks).toEqual(["testAlphaOverride", "testExtraSeedSites"]);
    expect(totals.overrideBypassedCells).toBe(0);
    expect(totals.attachedSites).toBe(shapeOffsets(ball.shape).length);
    const ratio = built.solver.dxM / built.solver.x0M;
    for (const cell of built.solver.boundaryCells()) {
      const state = built.solver.boundaryState(cell);
      // sigma_b * (1 + alphaHK * dx/x0) = sigma_opp, the aggregate boundary law.
      expect((state.sigmaBoundary * (1 + ball.alphaHKConstant * ratio)) / state.sigmaOpp).toBeCloseTo(1, 9);
    }
  });

  it("rebuilds the solver's exchange from the public field and meets both criteria", () => {
    const { outcome, totals } = solve(ball, 100_000);
    expect(totals.exchangeRelativeDifference).toBeLessThan(1e-6);
    expect(totals.divergenceRecomputed).toBeLessThan(KNOWN_ANSWER_CONDITIONS.divTol);
    expect(outcome.lastReport.residual as number).toBeLessThan(KNOWN_ANSWER_CONDITIONS.relaxTol);
    expect(totals.transportPerSweep).toBeGreaterThan(0);
    expect(totals.growthCapacitanceCells).toBeGreaterThan(0);
    expect(totals.minBoundarySigma).toBeGreaterThan(0);
    expect(totals.maxBoundarySigma).toBeLessThan(KNOWN_ANSWER_CONDITIONS.sigmaInfinity);
  });

  it("lands near the sphere reference even on a three-cell ball (a wrong unit factor would not)", () => {
    const { totals } = solve(ball, 100_000);
    const reference = computeReference(
      { ...ball, family: "K1", marked: false, k4Of: null, perfectAbsorber: false, description: "test" },
      { walkers: 50_000, seed: 3, epsilonCells: 1e-3 },
    );
    expect(reference.reference.kind).toBe("sphere-analytic-with-cavity-radius");
    const transport = totals.transportCapacitanceCells / reference.reference.capacitanceCells;
    const growth = totals.growthCapacitanceCells / reference.reference.capacitanceCells;
    // Coarse on purpose: a missing 4*pi, sqrt(3) or 14/3 moves these far outside.
    expect(transport).toBeGreaterThan(0.8);
    expect(transport).toBeLessThan(1.5);
    expect(growth).toBeGreaterThan(0.5);
    expect(growth).toBeLessThan(1.5);
  });

  it("gives the same solve whether relaxed in one call or in chunks", () => {
    const whole = solve(ball, 100_000);
    const chunked = solve(ball, 64);
    expect(chunked.outcome.calls).toBeGreaterThan(3);
    expect(chunked.outcome.totalSweeps).toBe(whole.outcome.totalSweeps);
    expect(chunked.totals.transportPerSweep).toBe(whole.totals.transportPerSweep);
    expect(chunked.totals.alphaHKSigmaSum).toBe(whole.totals.alphaHKSigmaSum);
  });

  it("continues identically from a saved field in a fresh solver", () => {
    const whole = solve(ball, 100_000);
    const first = buildCase(ball, 64);
    const partial = relaxInChunks(first, 400_000, 0, (total) => total < 192);
    expect(partial.converged).toBe(false);
    const saved = fieldSnapshot(first.solver);
    const second = buildCase(ball, 64);
    restoreField(second.solver, saved);
    const resumed = relaxInChunks(second, 400_000, partial.totalSweeps);
    expect(resumed.converged).toBe(true);
    expect(resumed.totalSweeps).toBe(whole.outcome.totalSweeps);
    const totals = readStaticTotals(second, ball.alphaHKConstant, resumed.lastReport);
    expect(totals.transportPerSweep).toBe(whole.totals.transportPerSweep);
    expect(totals.alphaHKSigmaSum).toBe(whole.totals.alphaHKSigmaSum);
    expect(() => restoreField(second.solver, saved)).toThrow(/before convergence/);
  });

  it("reads as its growth total the fill the solver then places, cell by cell", () => {
    // Executed, not read from the code: one interface update on a throwaway solver. Every
    // boundary cell that the update does not attach must hold alphaHK * vKin * sigma_b * dt / dx.
    const { built } = solve(ball, 100_000);
    const solver = built.solver;
    const before = [...solver.boundaryCells()].map((cell) => ({ cell, state: solver.boundaryState(cell) }));
    const report = solver.advanceSurface();
    const deltaTime = report.deltaTimeSeconds as number;
    expect(deltaTime).toBeGreaterThan(0);
    let checked = 0;
    let placed = 0;
    let demanded = 0;
    for (const { cell, state } of before) {
      if (solver.a[cell] === 1) continue; // attached by the geometric hole-fill rule, not by kinetics
      const expected = (state.alphaHKBoundary * solver.vKinMS * state.sigmaBoundary * deltaTime) / solver.dxM;
      expect(solver.f[cell] / expected).toBeCloseTo(1, 10);
      placed += solver.f[cell];
      demanded += expected;
      checked++;
    }
    expect(checked).toBeGreaterThan(before.length / 2);
    expect(placed / demanded).toBeCloseTo(1, 10);
  });

  it("pins the growth total's conversion to that executed fill, with the constants written out", () => {
    // A slip of sqrt(3)/2, 4/3 or 3/4 in the growth conversion would move the marked ball across
    // a gate band, so the factor is tied here to what the solver deposits: fill placed per second
    // times the site volume (sqrt(3)/2) dx^3, over every boundary cell.
    const { built, totals } = solve(ball, 100_000);
    const solver = built.solver;
    const before = [...solver.boundaryCells()].map((cell) => solver.boundaryState(cell));
    const report = solver.advanceSurface();
    expect(report.deltaTimeSeconds as number).toBeGreaterThan(0);
    const siteVolumeM3 = (Math.sqrt(3) / 2) * solver.dxM * solver.dxM * solver.dxM;
    let fillPerSecond = 0;
    for (const state of before) fillPerSecond += (state.alphaHKBoundary * solver.vKinMS * state.sigmaBoundary) / solver.dxM;
    const volumeRate = fillPerSecond * siteVolumeM3;
    expect(totals.growthVolumeRateM3PerS / volumeRate).toBeCloseTo(1, 12);
    const capacitanceCells =
      volumeRate / (4 * Math.PI * solver.x0M * solver.vKinMS * KNOWN_ANSWER_CONDITIONS.sigmaInfinity * solver.dxM);
    expect(totals.growthCapacitanceCells / capacitanceCells).toBeCloseTo(1, 12);
  });

  it("finds the same transport total in the far field as in the surface exchange", () => {
    // Independent of the per-sweep bookkeeping and of its conversion factor. Between the body and
    // the wall the field is sigma_inf - C*sigma_inf*(1/rho) + (terms that average to zero over
    // directions), so a straight-line fit of sigma against 1/rho over the vapor sites of a
    // spherical annulus measures C directly from the converged field.
    const midBall: StaticCase = {
      id: "test-ball5",
      shape: { kind: "ball", radiusCells: 5 },
      alphaHKConstant: 1,
      pressurePa: PERFECT_ABSORBER_PRESSURE_PA,
      domainHalfExtent: 20,
    };
    const { built, totals } = solve(midBall, 100_000);
    const { nx, ny, nz } = built.dims;
    const [ic, jc, kc] = built.center;
    const sigma = built.solver.sigma;
    const inner = 9;
    const outer = 0.95 * (Math.sqrt(3) / 2) * midBall.domainHalfExtent; // inside the inscribed sphere
    let n = 0;
    let sumX = 0;
    let sumY = 0;
    let sumXX = 0;
    let sumXY = 0;
    for (let k = 0; k < nz; k++) {
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const di = i - ic;
          const dj = j - jc;
          const dk = k - kc;
          const rho = Math.sqrt(di * di + di * dj + dj * dj + dk * dk);
          if (rho < inner || rho > outer) continue;
          const x = 1 / rho;
          const y = sigma[k * nx * ny + j * nx + i];
          n++;
          sumX += x;
          sumY += y;
          sumXX += x * x;
          sumXY += x * y;
        }
      }
    }
    expect(n).toBeGreaterThan(5000);
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const fromFarField = -slope / KNOWN_ANSWER_CONDITIONS.sigmaInfinity;
    // A wrong factor of sqrt(3)/2, 4/3 or 14/3 in the conversion would miss by 15% or more.
    expect(Math.abs(totals.transportCapacitanceCells / fromFarField - 1)).toBeLessThan(0.01);
    // The growth total is NOT that far-field strength: this is the finding, pinned as a fact of
    // the current operator and not as a tolerance to be met.
    expect(totals.growthCapacitanceCells / fromFarField).toBeLessThan(0.9);
  });

  it("refuses to read totals before convergence", () => {
    const built = buildCase(ball, 8);
    const report = built.solver.relaxField();
    expect(report.converged).toBe(false);
    expect(() => readStaticTotals(built, ball.alphaHKConstant, report)).toThrow(/converged/);
  });

  it("builds prisms from the ordinary seed options, with the coefficient hook only", () => {
    const prism: StaticCase = {
      id: "test-prism",
      shape: { kind: "hexPrism", hexRadiusCells: 2, layers: 3 },
      alphaHKConstant: 1,
      pressurePa: PERFECT_ABSORBER_PRESSURE_PA,
      domainHalfExtent: 9,
    };
    const { built, totals } = solve(prism, 100_000);
    expect(built.hooks).toEqual(["testAlphaOverride"]);
    expect(totals.attachedSites).toBe(19 * 3);
    expect(totals.overrideBypassedCells).toBe(0);
    // At 100 atm the cell is about 240 kinetic lengths: the surface value is under 0.5% of its neighbour.
    expect(totals.cellOverKineticLength).toBeGreaterThan(200);
    expect(totals.maxBoundarySigma / KNOWN_ANSWER_CONDITIONS.sigmaInfinity).toBeLessThan(0.005);
    // On this small prism the growth total already differs from the transport total.
    expect(totals.growthOverTransport).toBeGreaterThan(0.5);
    expect(totals.growthOverTransport).toBeLessThan(1.5);
  });
});

describe("known-answer table", () => {
  // One real registered row, the smallest: lattice side and reference side made separately.
  const row = knownAnswerCase("k3-block-3-7");
  const built = buildCase(row, 100_000);
  const outcome = relaxInChunks(built, 400_000);
  const totals = readStaticTotals(built, row.alphaHKConstant, outcome.lastReport);
  const lattice: LatticeRow = assembleLatticeRow(row, built, outcome, totals, {
    command: "test",
    node: "test",
    startedAt: "test",
    finishedAt: "test",
    wallSeconds: 0,
    resumedAtSweeps: [],
  });
  const reference: ReferenceRow = computeReference(row, { walkers: 40_000, seed: 5, epsilonCells: 1e-3 });
  const mutate = <T>(value: T, change: (copy: T) => void): T => {
    const copy = structuredClone(value);
    change(copy);
    return copy;
  };
  type Writable<T> = { -readonly [K in keyof T]: Writable<T[K]> };

  it("joins a real row and recomputes its capacitances and errors from the raw sums", () => {
    expect(outcome.converged).toBe(true);
    const joined = joinRow(lattice, reference);
    if ("problem" in joined) throw new Error(joined.problem);
    expect(joined.hooks).toEqual(["testAlphaOverride"]);
    expect(joined.hooks).toEqual(expectedHooks(row));
    expect(expectedHooks(knownAnswerCase("k1-ball6-a1"))).toEqual(["testAlphaOverride", "testExtraSeedSites"]);
    expect(joined.referenceKind).toBe("walk-in-cavity");
    expect(joined.transportError).toBe(joined.transportCapacitanceCells / joined.referenceCapacitanceCells - 1);
    expect(joined.growthError).toBe(joined.growthCapacitanceCells / joined.referenceCapacitanceCells - 1);
    expect(joined.growthOverTransport).toBeCloseTo((1 + joined.growthError) / (1 + joined.transportError), 12);
    expect(joined.referenceChecks).not.toBeNull();
    // A three-cell-radius prism is coarse; the point is that the join is finite and ordered.
    expect(Math.abs(joined.transportError)).toBeLessThan(0.5);
    expect(joined.growthCapacitanceCells).toBeLessThan(joined.transportCapacitanceCells);
  });

  it("refuses a row whose artifact fails any registered precondition", () => {
    const refusals: ReadonlyArray<readonly [string, LatticeRow, ReferenceRow, RegExp]> = [
      ["unconverged", mutate(lattice, (copy) => { (copy as Writable<LatticeRow>).relaxation.converged = false; }), reference, /did not converge/],
      ["bypassed override", mutate(lattice, (copy) => { (copy as Writable<LatticeRow>).totals!.overrideBypassedCells = 1; }), reference, /bypassed/],
      ["exchange mismatch", mutate(lattice, (copy) => { (copy as Writable<LatticeRow>).totals!.exchangeRelativeDifference = 1e-3; }), reference, /disagrees/],
      ["divergence", mutate(lattice, (copy) => { (copy as Writable<LatticeRow>).totals!.divergenceRecomputed = 1e-3; }), reference, /divergence/],
      ["label", mutate(lattice, (copy) => { (copy as { label: string }).label = "evidence"; }), reference, /label/],
      ["hooks unrecorded", mutate(lattice, (copy) => { (copy as Writable<LatticeRow>).hooks = []; }), reference, /hooks/],
      ["edited case", mutate(lattice, (copy) => { (copy as Writable<LatticeRow>).case.alphaHKConstant = 0.5; }), reference, /roster/],
      ["edited domain", mutate(lattice, (copy) => { (copy as Writable<LatticeRow>).solver.hexRadius = 99; }), reference, /extent/],
      ["edited capacitance", mutate(lattice, (copy) => { (copy as Writable<LatticeRow>).totals!.transportCapacitanceCells *= 1.01; }), reference, /stored sums/],
      ["other reference", lattice, mutate(reference, (copy) => { (copy as Writable<ReferenceRow>).id = "k3-block-7-15"; }), /another id/],
      ["site count", lattice, mutate(reference, (copy) => { (copy as Writable<ReferenceRow>).siteCount += 1; }), /site count/],
      // Loosened tolerances recorded in the row itself must not pass: the registered ones apply.
      ["loosened tolerance", mutate(lattice, (copy) => {
        (copy as Writable<LatticeRow>).conditions.relaxTol = 1e-3 as never;
        (copy as Writable<LatticeRow>).relaxation.lastReport.residual = 1e-4;
      }), reference, /registered/],
      ["other pressure", mutate(lattice, (copy) => { (copy as Writable<LatticeRow>).solver.pressurePa = 101325; }), reference, /registered/],
      ["other policy", mutate(lattice, (copy) => { (copy as Writable<LatticeRow>).solver.surfacePolicy = "aggregate-hv-g1h1-v5"; }), reference, /registered/],
      ["residual above the registered tolerance", mutate(lattice, (copy) => { (copy as Writable<LatticeRow>).relaxation.lastReport.residual = 1e-8; }), reference, /residual/],
      ["extra hook", mutate(lattice, (copy) => { (copy as Writable<LatticeRow>).hooks = ["testAlphaOverride", "testExtraSeedSites"]; }), reference, /hooks/],
      ["schema", mutate(lattice, (copy) => { (copy as { schema: string }).schema = "other"; }), reference, /schema/],
      // The stored difference fields are left small; the table recomputes them from the terms.
      ["exchange term edited", mutate(lattice, (copy) => {
        const totalsCopy = (copy as Writable<LatticeRow>).totals!;
        totalsCopy.reportedExchangePerSweep *= 1.05;
        (copy as Writable<LatticeRow>).relaxation.lastReport.surfaceExchangeDiagnostic = totalsCopy.reportedExchangePerSweep;
      }), reference, /disagrees/],
      ["injection term edited", mutate(lattice, (copy) => {
        const totalsCopy = (copy as Writable<LatticeRow>).totals!;
        totalsCopy.shellInjectionPerSweep *= 0.9;
        (copy as Writable<LatticeRow>).relaxation.lastReport.shellClampDiagnostic = totalsCopy.shellInjectionPerSweep;
      }), reference, /divergence/],
      ["report differs from stored terms", mutate(lattice, (copy) => { (copy as Writable<LatticeRow>).relaxation.lastReport.surfaceExchangeDiagnostic! *= 1.05; }), reference, /relaxation report/],
      ["cavity half height", lattice, mutate(reference, (copy) => { (copy as { cavity: { halfHeight: number } }).cavity.halfHeight += 1; }), /cavity/],
      ["reference route", lattice, mutate(reference, (copy) => { (copy as Writable<ReferenceRow>).reference.kind = "sphere-analytic-with-cavity-radius"; }), /registered route/],
      ["reference value edited", lattice, mutate(reference, (copy) => { (copy as Writable<ReferenceRow>).reference.capacitanceCells *= 1.01; }), /walk estimate/],
    ];
    for (const [name, badLattice, badReference, pattern] of refusals) {
      const joined = joinRow(badLattice, badReference);
      expect("problem" in joined, name).toBe(true);
      if ("problem" in joined) expect(joined.problem, name).toMatch(pattern);
    }
  });

  it("marks the gate by the registered bands and takes the worse of two totals", () => {
    expect(gateBandG2(0.05)).toBe("pass");
    expect(gateBandG2(0.0501)).toBe("recorded");
    expect(gateBandG2(0.1)).toBe("recorded");
    expect(gateBandG2(0.1001)).toBe("stop-for-repair");
    expect(worseBand("pass", "recorded")).toBe("recorded");
    expect(worseBand("stop-for-repair", "pass")).toBe("stop-for-repair");
    expect(() => gateBandG2(Number.NaN)).toThrow();
    // One verdict: null while incomplete; a domain change at or above one point is not a pass.
    expect(gateVerdictG2(false, "pass", true)).toBeNull();
    expect(gateVerdictG2(true, null, true)).toBeNull();
    expect(gateVerdictG2(true, "pass", null)).toBeNull();
    expect(gateVerdictG2(true, "pass", true)).toBe("pass");
    expect(gateVerdictG2(true, "recorded", true)).toBe("recorded");
    expect(gateVerdictG2(true, "pass", false)).toBe("domain-change-above-one-point");
    expect(gateVerdictG2(true, "recorded", false)).toBe("domain-change-above-one-point");
    expect(gateVerdictG2(true, "stop-for-repair", false)).toBe("stop-for-repair");
  });

  it("scores perfect-absorber balls against the walk and kinetic balls against the sphere reference", () => {
    const options = { walkers: 20_000, seed: 5, epsilonCells: 1e-3 };
    const absorberBall = computeReference(knownAnswerCase("k1p-ball6"), options);
    expect(absorberBall.reference.kind).toBe("walk-in-cavity");
    expect(absorberBall.reference.capacitanceCells).toBe(absorberBall.absorber!.inCavityByWalk.value);
    // The sphere formula stays beside it as a cross-check, within the walk's error.
    expect(absorberBall.sphere).not.toBeNull();
    expect(
      Math.abs(absorberBall.sphere!.seriesFormCapacitanceCells - absorberBall.reference.capacitanceCells),
    ).toBeLessThan(5 * absorberBall.reference.standardErrorCells + 0.01);
    const kineticBall = computeReference(knownAnswerCase("k1-ball6-a0p1"), options);
    expect(kineticBall.reference.kind).toBe("sphere-analytic-with-cavity-radius");
    expect(kineticBall.absorber).toBeNull();
  });

  it("reports an incomplete gate and unscored forecasts when rows are missing", () => {
    const table = assembleTable(new Map([[row.id, lattice]]), new Map([[row.id, reference]]));
    expect(table.rows.length).toBe(1);
    expect(table.missing.length).toBe(33);
    expect(table.gateG2.complete).toBe(false);
    expect(table.gateG2.worstBand).toBeNull();
    expect(table.gateG2.k4AllWithinOnePoint).toBeNull();
    expect(table.forecasts.every((mark) => mark.outcome === "not-scored")).toBe(true);
    expect(table.label).toBe("numerics verification");
  });

  it("marks each forecast by its registered range, hit and miss", () => {
    const joined = joinRow(lattice, reference);
    if ("problem" in joined) throw new Error(joined.problem);
    const synthetic = (id: string, transportError: number, growthError: number, published = 1): TableRow => ({
      ...joined,
      id,
      transportError,
      growthError,
      growthOverTransport: (1 + growthError) / (1 + transportError),
      referenceChecks: { ...joined.referenceChecks!, publishedOverWalkFreeSpace: published },
    });
    const marked = ["k1-ball12-a1", "k2-oblate-32-8", "k2-prolate-8-32", "k3-plate-25-13", "k3-block-7-15", "k3-column-7-61"];
    const outcome = (rows: TableRow[], pairs: K4Pair[], id: string) =>
      markForecasts(rows, pairs).find((mark) => mark.id === id)?.outcome;
    const pair = (change: number): K4Pair => ({
      base: "b",
      larger: "l",
      transportErrorChange: change,
      growthErrorChange: 0,
      withinOnePoint: Math.abs(change) < 0.01,
      freeSpaceTransportErrorChange: 0,
    });
    const inside = [...marked.map((id) => synthetic(id, 0.04, -0.2)), synthetic("k1-ball12-a0p01", 0.3, -0.1)];
    const twelve = Array.from({ length: 12 }, () => pair(0.005));
    expect(outcome(inside, twelve, "F5")).toBe("hit");
    expect(outcome(inside, twelve, "F6")).toBe("hit");
    expect(outcome(inside, twelve, "F13")).toBe("hit");
    expect(outcome(inside, twelve, "F14")).toBe("hit"); // 0.8 / 1.04 = 0.769
    expect(outcome(inside, twelve, "F15")).toBe("hit");
    expect(outcome(inside, twelve, "F16")).toBe("hit");
    expect(outcome(inside, twelve, "F17")).toBe("hit");
    // One row outside 1% to 5% misses F5; a transport error under 3% misses F13.
    const low = [synthetic("k1-ball12-a1", 0.02, -0.5), ...inside.slice(1)];
    expect(outcome(low, twelve, "F5")).toBe("hit");
    expect(outcome(low, twelve, "F13")).toBe("miss");
    expect(outcome(low, twelve, "F14")).toBe("miss"); // 0.5 / 1.02 = 0.49
    const high = [synthetic("k1-ball12-a1", 0.07, -0.3), ...inside.slice(1)];
    expect(outcome(high, twelve, "F5")).toBe("miss");
    expect(outcome(high, twelve, "F13")).toBe("hit");
    // F15 needs both parts; F6 reads the transport total alone.
    const halfF15 = [...inside.slice(0, 6), synthetic("k1-ball12-a0p01", 0.3, -0.3)];
    expect(outcome(halfF15, twelve, "F15")).toBe("miss");
    expect(outcome(halfF15, twelve, "F6")).toBe("hit");
    const offF6 = [...inside.slice(0, 6), synthetic("k1-ball12-a0p01", 0.5, -0.1)];
    expect(outcome(offF6, twelve, "F6")).toBe("miss");
    // F5 and F6 read the size of the error in either direction.
    const negative = [...marked.map((id) => synthetic(id, -0.03, -0.2)), synthetic("k1-ball12-a0p01", -0.2, -0.1)];
    expect(outcome(negative, twelve, "F5")).toBe("hit");
    expect(outcome(negative, twelve, "F6")).toBe("hit");
    expect(outcome(negative, twelve, "F13")).toBe("miss"); // F13 is signed: 3% to 8% above
    const tooNegative = [...marked.map((id) => synthetic(id, -0.07, -0.2)), synthetic("k1-ball12-a0p01", -0.45, -0.1)];
    expect(outcome(tooNegative, twelve, "F5")).toBe("miss");
    expect(outcome(tooNegative, twelve, "F6")).toBe("miss");
    // F16 needs all twelve pairs, each under one point; F17 needs every prism within 2%.
    expect(outcome(inside, [...twelve.slice(1), pair(0.012)], "F16")).toBe("miss");
    expect(outcome(inside, twelve.slice(1), "F16")).toBe("not-scored");
    const badPrism = inside.map((entry) => (entry.id === "k3-column-7-61" ? synthetic(entry.id, 0.04, -0.2, 1.03) : entry));
    expect(outcome(badPrism, twelve, "F17")).toBe("miss");
  });
});

describe("known-answer roster", () => {
  it("is the registered roster: 34 rows, six marked, K4 domains 1.5 times larger", () => {
    expect(KNOWN_ANSWER_CASES.length).toBe(34);
    expect(new Set(KNOWN_ANSWER_CASES.map((row) => row.id)).size).toBe(34);
    expect(KNOWN_ANSWER_CASES.filter((row) => row.marked).map((row) => row.id)).toEqual([
      "k1-ball12-a1",
      "k2-oblate-32-8",
      "k2-prolate-8-32",
      "k3-plate-25-13",
      "k3-block-7-15",
      "k3-column-7-61",
    ]);
    const k4 = KNOWN_ANSWER_CASES.filter((row) => row.k4Of !== null);
    expect(k4.length).toBe(12);
    for (const row of k4) {
      const base = knownAnswerCase(row.k4Of as string);
      expect(row.domainHalfExtent).toBe(1.5 * base.domainHalfExtent);
      expect(row.shape).toEqual(base.shape);
      expect(row.alphaHKConstant).toBe(base.alphaHKConstant);
      expect(row.pressurePa).toBe(base.pressurePa);
    }
    expect(() => knownAnswerCase("k9-nothing")).toThrow(/unknown/);
  });

  it("matches the plan's roster table entry by entry", () => {
    // id, family, shape, constant alphaHK, pressure in atmospheres, domain extent, marked, K4 base.
    const ball = (radiusCells: number) => ({ kind: "ball", radiusCells });
    const spheroid = (equatorialCells: number, polarCells: number) => ({ kind: "spheroid", equatorialCells, polarCells });
    const prism = (hexRadiusCells: number, layers: number) => ({ kind: "hexPrism", hexRadiusCells, layers });
    const expected: ReadonlyArray<readonly [string, string, object, number, number, number, boolean, string | null]> = [
      ["k1-ball6-a1", "K1", ball(6), 1, 1, 24, false, null],
      ["k1-ball6-a1-k4", "K1", ball(6), 1, 1, 36, false, "k1-ball6-a1"],
      ["k1-ball6-a0p1", "K1", ball(6), 0.1, 1, 24, false, null],
      ["k1-ball6-a0p1-k4", "K1", ball(6), 0.1, 1, 36, false, "k1-ball6-a0p1"],
      ["k1-ball6-a0p01", "K1", ball(6), 0.01, 1, 24, false, null],
      ["k1-ball6-a0p01-k4", "K1", ball(6), 0.01, 1, 36, false, "k1-ball6-a0p01"],
      ["k1p-ball6", "K1p", ball(6), 1, 100, 24, false, null],
      ["k1-ball12-a1", "K1", ball(12), 1, 1, 40, true, null],
      ["k1-ball12-a1-k4", "K1", ball(12), 1, 1, 60, false, "k1-ball12-a1"],
      ["k1-ball12-a0p1", "K1", ball(12), 0.1, 1, 40, false, null],
      ["k1-ball12-a0p1-k4", "K1", ball(12), 0.1, 1, 60, false, "k1-ball12-a0p1"],
      ["k1-ball12-a0p01", "K1", ball(12), 0.01, 1, 40, false, null],
      ["k1-ball12-a0p01-k4", "K1", ball(12), 0.01, 1, 60, false, "k1-ball12-a0p01"],
      ["k1p-ball12", "K1p", ball(12), 1, 100, 40, false, null],
      ["k1-ball24-a1", "K1", ball(24), 1, 1, 60, false, null],
      ["k1-ball24-a1-k4", "K1", ball(24), 1, 1, 90, false, "k1-ball24-a1"],
      ["k1-ball24-a0p1", "K1", ball(24), 0.1, 1, 60, false, null],
      ["k1-ball24-a0p1-k4", "K1", ball(24), 0.1, 1, 90, false, "k1-ball24-a0p1"],
      ["k1-ball24-a0p01", "K1", ball(24), 0.01, 1, 60, false, null],
      ["k1-ball24-a0p01-k4", "K1", ball(24), 0.01, 1, 90, false, "k1-ball24-a0p01"],
      ["k1p-ball24", "K1p", ball(24), 1, 100, 60, false, null],
      ["k2-oblate-32-8", "K2", spheroid(32, 8), 1, 100, 60, true, null],
      ["k2-prolate-8-32", "K2", spheroid(8, 32), 1, 100, 60, true, null],
      ["k2-oblate-16-4", "K2", spheroid(16, 4), 1, 100, 30, false, null],
      ["k2-prolate-4-16", "K2", spheroid(4, 16), 1, 100, 30, false, null],
      ["k3-plate-25-13", "K3", prism(25, 13), 1, 100, 48, true, null],
      ["k3-plate-25-13-k4", "K3", prism(25, 13), 1, 100, 72, false, "k3-plate-25-13"],
      ["k3-block-7-15", "K3", prism(7, 15), 1, 100, 24, true, null],
      ["k3-block-7-15-k4", "K3", prism(7, 15), 1, 100, 36, false, "k3-block-7-15"],
      ["k3-column-7-61", "K3", prism(7, 61), 1, 100, 58, true, null],
      ["k3-column-7-61-k4", "K3", prism(7, 61), 1, 100, 87, false, "k3-column-7-61"],
      ["k3-plate-13-7", "K3", prism(13, 7), 1, 100, 28, false, null],
      ["k3-block-3-7", "K3", prism(3, 7), 1, 100, 16, false, null],
      ["k3-column-3-29", "K3", prism(3, 29), 1, 100, 28, false, null],
    ];
    expect(
      KNOWN_ANSWER_CASES.map((row) => [
        row.id,
        row.family,
        row.shape,
        row.alphaHKConstant,
        row.pressurePa / ONE_ATMOSPHERE_PA,
        row.domainHalfExtent,
        row.marked,
        row.k4Of,
      ]),
    ).toEqual(expected);
    // A perfect absorber is exactly a row at 100 atm with a coefficient of one.
    for (const row of KNOWN_ANSWER_CASES) {
      expect(row.perfectAbsorber).toBe(row.pressurePa === PERFECT_ABSORBER_PRESSURE_PA);
    }
  });

  it("gives every perfect absorber a cavity whose inscribed sphere is 1.5 circumscribed radii", () => {
    for (const row of KNOWN_ANSWER_CASES.filter((candidate) => candidate.perfectAbsorber)) {
      const body = continuumBody(row.shape, shapeOffsets(row.shape).length);
      const inscribed = (Math.sqrt(3) / 2) * row.domainHalfExtent;
      expect(inscribed / circumscribedRadius(body)).toBeGreaterThanOrEqual(1.5);
    }
  });
});

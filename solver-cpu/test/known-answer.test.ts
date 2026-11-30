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
import { computeReference } from "../../verification/known-answer/reference.ts";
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

  it("gives every perfect absorber a cavity whose inscribed sphere is 1.5 circumscribed radii", () => {
    for (const row of KNOWN_ANSWER_CASES.filter((candidate) => candidate.perfectAbsorber)) {
      const body = continuumBody(row.shape, shapeOffsets(row.shape).length);
      const inscribed = (Math.sqrt(3) / 2) * row.domainHalfExtent;
      expect(inscribed / circumscribedRadius(body)).toBeGreaterThanOrEqual(1.5);
    }
  });
});

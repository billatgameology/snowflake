// ADR 0064 — the boundary-pixel balance surface policy, balance-hv-facet-v7.
//
// Spec §4.4 tests 8 to 10: these check that the code is the rule. They cannot reject the rule;
// only the known-answer rows of test 11 can (program plan, WP1b protocol). Every expected value
// here is rebuilt outside the solver: the smoother candidate with this file's own copy of the
// stencil, the facet area from independently counted neighbours, the kinetics from core.
//
// The rule (ADR 0064 items 2 and 3), for a boundary pixel with post-smoother candidate sigma_cand:
//   sigma_b = sigma_cand / (1 + (3/14) * A_b * alphaHK(class, sigma_b) * dx/X_0)
//   fill rate = A_b * alphaHK * v_kin * sigma_b / dx,   A_b = 2/sqrt(3) on [20], 1 elsewhere
// so that, per pixel and per sweep, sigma_cand - sigma_b = (3/14)*(dx/X_0)*A_b*alphaHK*sigma_b.

import { describe, expect, it } from "vitest";
import {
  alphaHK,
  cellCount,
  classifyFacet,
  coordsOf,
  decodeDiscoveryResumeCheckpoint,
  decodeLKCheckpoint,
  decodeLKResumeCheckpointV3,
  domainCenter,
  encodeDiscoveryResumeCheckpoint,
  encodeLKCheckpoint,
  encodeLKResumeCheckpointV3,
  hexDistance,
  hexSeedSites,
  isD6hInvariantSet,
  mirror,
  randomBit,
  randomUnit,
  rot60,
  symmetryError,
  zmirror,
  BALANCE_SURFACE_POLICY,
  STREAM_NOISE_ALPHA_HK,
  type Dims,
  type FacetClass,
  type LKRunState,
} from "@vcc/core";
import { LKSolver, type LKSolverOptions } from "@vcc/solver-cpu";

const BALANCE = BALANCE_SURFACE_POLICY;
/** Diffusion number of one smoother sweep, D*tau/dx^2: the vertical-bond weight of the stencil. */
const SWEEP_DIFFUSION_NUMBER = 3 / 14;
/** Facet area of a [20] pixel in basal faces, derived: dx*dx over (sqrt(3)/2)*dx^2. */
const PRISM_AREA = 2 / Math.sqrt(3);

const neighborDirections = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [1, -1, 0],
  [-1, 1, 0],
  [0, 0, 1],
  [0, 0, -1],
] as const;

function at(dims: Dims, i: number, j: number, k: number): number {
  return k * dims.nx * dims.ny + j * dims.nx + i;
}

/** Attached in-plane and vertical neighbours, counted from the public attachment field. */
function independentCounts(solver: LKSolver, index: number): [number, number] {
  const [i, j, k] = coordsOf(solver.dims, index);
  let nT = 0;
  let nZ = 0;
  for (const [di, dj, dk] of neighborDirections) {
    const ni = i + di;
    const nj = j + dj;
    const nk = k + dk;
    if (ni < 0 || ni >= solver.dims.nx || nj < 0 || nj >= solver.dims.ny || nk < 0 || nk >= solver.dims.nz) {
      continue;
    }
    if (solver.a[at(solver.dims, ni, nj, nk)] === 1) {
      if (dk === 0) nT++;
      else nZ++;
    }
  }
  return [nT, nZ];
}

/** The registered area rule, written out here and not imported. */
function independentArea(nT: number, nZ: number): number {
  return nT === 2 && nZ === 0 ? PRISM_AREA : 1;
}

/** This file's own copy of the certified reflecting smoother: one sweep's candidate field. */
function independentCandidate(solver: LKSolver, source: Float64Array): Float64Array {
  const { nx, ny, nz } = solver.dims;
  const plane = nx * ny;
  const inPlane = new Float64Array(source.length);
  const candidate = new Float64Array(source.length);
  const blocked = (index: number): boolean => solver.a[index] === 1 || solver.wall[index] === 1;
  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const index = at(solver.dims, i, j, k);
        if (blocked(index)) continue;
        const own = source[index];
        const reflected = (ni: number, nj: number): number => {
          if (ni < 0 || ni >= nx || nj < 0 || nj >= ny) return own;
          const neighbor = at(solver.dims, ni, nj, k);
          return blocked(neighbor) ? own : source[neighbor];
        };
        const pairs = [
          reflected(i + 1, j) + reflected(i - 1, j),
          reflected(i, j + 1) + reflected(i, j - 1),
          reflected(i + 1, j - 1) + reflected(i - 1, j + 1),
        ].sort((left, right) => left - right);
        inPlane[index] = (((own + pairs[0]) + pairs[1]) + pairs[2]) / 7;
      }
    }
  }
  for (let index = 0; index < source.length; index++) {
    if (blocked(index)) continue;
    const k = Math.floor(index / plane);
    const own = inPlane[index];
    const up = k + 1 < nz && !blocked(index + plane) ? inPlane[index + plane] : own;
    const down = k > 0 && !blocked(index - plane) ? inPlane[index - plane] : own;
    candidate[index] = (4 / 7) * own + (3 / 14) * (up + down);
  }
  return candidate;
}

const devOptions = {
  surfacePolicy: BALANCE,
  dims: { nx: 24, ny: 24, nz: 14 },
  tempC: -5,
  sigmaInfinity: 0.01,
  dxUm: 0.35,
  rngSeed: 1,
  relaxTol: 1e-8,
  testMode: true,
} as const;

/** One accepted sweep on whatever field the solver holds: the reflecting diagnostic mode. */
const oneSweep = { farField: "reflecting", relaxTol: 1e9, relaxMaxSweeps: 1 } as const;

// ── Bodies ──────────────────────────────────────────────────────────────────────────────────
// The concave bodies are the ones the design probe used (evidence/phase10-closure-design-probe-v1):
// the marked block, hex radius 7 and 15 layers, with a pit or a groove cut into it.

type Opening = "none" | "pit" | "groove" | "groove2";
const blockDims: Dims = { nx: 27, ny: 27, nz: 27 };

function blockSites(opening: Opening): number[] {
  const center = domainCenter(blockDims);
  return hexSeedSites(blockDims, 7, 15, center).filter((site) => {
    const [i, j, k] = coordsOf(blockDims, site);
    const dist = hexDistance(i - center[0], j - center[1]);
    const dk = k - center[2];
    // pit: a blind hexagonal hole of hex radius 2, five layers deep, in the top basal face.
    if (opening === "pit" && dist <= 2 && dk >= 3) return false;
    // groove: a ring one layer thick and four cells deep around the waist.
    if (opening === "groove" && dist >= 4 && dk === 0) return false;
    // groove2: the same ring two layers thick.
    if (opening === "groove2" && dist >= 4 && (dk === 0 || dk === 1)) return false;
    return true;
  });
}

function blockOptions(opening: Opening): LKSolverOptions {
  return {
    ...devOptions,
    dims: blockDims,
    center: domainCenter(blockDims),
    seedRadius: null,
    testExtraSeedSites: blockSites(opening),
  };
}

type FieldKind = "uniform" | "positive" | "mixed";

/** Overwrite the vapor field: the uniform start, an arbitrary positive field, or one with negatives. */
function imposeField(solver: LKSolver, kind: FieldKind): void {
  if (kind === "uniform") return;
  for (let index = 0; index < solver.sigma.length; index++) {
    if (solver.a[index] === 1 || solver.wall[index] === 1) continue;
    const unit = randomUnit(20261130, index, 0, 64);
    solver.sigma[index] =
      kind === "positive"
        ? solver.sigmaInfinity * (0.2 + 1.6 * unit)
        : solver.sigmaInfinity * (-0.9 + 1.9 * unit);
  }
}

interface IdentityCensus {
  boundary: number;
  positiveCandidates: number;
  nonPositiveCandidates: number;
  zeroCoefficient: number;
  prismPixels: number;
  exchange: number;
  minimum: number;
}

/**
 * Spec §4.4 test 8 at every boundary pixel of one accepted sweep. `expectedCoefficient` returns
 * the coefficient the kinetics give at the stored boundary value, or null to skip that check.
 */
function expectIdentity(
  solver: LKSolver,
  before: Float64Array,
  report: { surfaceExchangeDiagnostic: number | null; minLocalSurfaceExchangeDiagnostic: number | null },
  expectedCoefficient: (cell: number, facet: FacetClass, sigmaBoundary: number) => number,
  coefficientRelativeTolerance: number,
): IdentityCensus {
  const candidate = independentCandidate(solver, before);
  const ratio = solver.dxM / solver.x0M;
  const census: IdentityCensus = {
    boundary: 0,
    positiveCandidates: 0,
    nonPositiveCandidates: 0,
    zeroCoefficient: 0,
    prismPixels: 0,
    exchange: 0,
    minimum: Infinity,
  };
  for (const cell of solver.boundaryCells()) {
    const [nT, nZ] = independentCounts(solver, cell);
    expect(solver.neighborCounts(cell)).toEqual([nT, nZ]);
    const area = independentArea(nT, nZ);
    const state = solver.balanceBoundaryState(cell);
    const label = `cell ${cell} [${nT}${nZ}]`;
    census.boundary++;
    if (nT === 2 && nZ === 0) census.prismPixels++;

    // The solver's candidate is the reflecting smoother's value at this pixel and nothing else.
    expect(state.sigmaCandidate === candidate[cell], label).toBe(true);
    expect(state.facetArea, label).toBe(area);
    // The stored boundary value is what the field holds: one value serves field and fill.
    expect(solver.sigma[cell] === state.sigmaBoundary, label).toBe(true);
    expect(state.alphaHKBoundary, label).toBeGreaterThanOrEqual(0);
    expect(state.alphaHKBoundary, label).toBeLessThanOrEqual(1);

    const local = candidate[cell] - state.sigmaBoundary;
    const demand =
      SWEEP_DIFFUSION_NUMBER * ratio * area * state.alphaHKBoundary * state.sigmaBoundary;
    // The identity, to rounding of the candidate. A relative tolerance on the two sides would be
    // wrong: when the sink is below one unit in the last place of the candidate the exchange is
    // exactly zero while the demand is merely tiny.
    expect(Math.abs(local - demand), label).toBeLessThanOrEqual(
      8 * Number.EPSILON * Math.abs(candidate[cell]),
    );

    if (candidate[cell] > 0) {
      census.positiveCandidates++;
      // No pixel with a positive candidate adds vapor.
      expect(local, label).toBeGreaterThanOrEqual(0);
      expect(state.sigmaBoundary, label).toBeGreaterThan(0);
      expect(state.sigmaBoundary, label).toBeLessThanOrEqual(candidate[cell]);
    } else {
      census.nonPositiveCandidates++;
      // At or below zero: zero coefficient, value kept exactly, never clamped.
      expect(state.alphaHKBoundary, label).toBe(0);
      expect(state.sigmaBoundary === candidate[cell], label).toBe(true);
    }
    if (state.alphaHKBoundary === 0) {
      census.zeroCoefficient++;
      // A pixel with zero coefficient keeps its candidate.
      expect(state.sigmaBoundary === candidate[cell], label).toBe(true);
    }
    // None removes vapor without credit: a positive exchange comes with a positive fill rate.
    // This line only says the rate built from the stored pair is positive. That the solver
    // PLACES that fill, cell by cell on every body, is checked where an interface update is
    // executed: the "noise on" case of each body below.
    if (local > 0) {
      expect(area * state.alphaHKBoundary * solver.vKinMS * state.sigmaBoundary, label).toBeGreaterThan(0);
    }

    if (candidate[cell] > 0) {
      const facet = classifyFacet(nT, nZ, "aggregate-hv-g1h1-v6");
      const expected = expectedCoefficient(cell, facet, state.sigmaBoundary);
      if (expected === 0) expect(state.alphaHKBoundary, label).toBe(0);
      else {
        expect(Math.abs(state.alphaHKBoundary / expected - 1), label).toBeLessThanOrEqual(
          coefficientRelativeTolerance,
        );
      }
    }
    census.exchange += local;
    if (local < census.minimum) census.minimum = local;
  }
  expect(census.boundary).toBeGreaterThan(0);
  // The reported totals are these same per-pixel differences, summed in boundary order.
  expect(report.surfaceExchangeDiagnostic).not.toBeNull();
  expect(report.surfaceExchangeDiagnostic as number).toBe(census.exchange);
  expect(report.minLocalSurfaceExchangeDiagnostic).toBe(census.minimum);
  return census;
}

describe("balance-hv-facet-v7 — the per-pixel balance identity (§4.4 test 8)", () => {
  const constant = 0.37;
  const bodies: ReadonlyArray<readonly [string, () => LKSolverOptions]> = [
    ["canonical 19-site seed", () => ({ ...devOptions })],
    ["block with a pit", () => blockOptions("pit")],
    ["block with a one-layer groove", () => blockOptions("groove")],
    ["block with a two-layer groove", () => blockOptions("groove2")],
  ];
  const fields: readonly FieldKind[] = ["uniform", "positive", "mixed"];

  for (const [bodyName, bodyOptions] of bodies) {
    for (const field of fields) {
      it(`${bodyName}, constant coefficient, ${field} field`, () => {
        const solver = new LKSolver({ ...bodyOptions(), ...oneSweep, testAlphaOverride: () => constant });
        imposeField(solver, field);
        const before = solver.sigma.slice();
        const report = solver.relaxField();
        expect(report.converged).toBe(true);
        const census = expectIdentity(solver, before, report, () => constant, 0);
        if (field === "mixed") {
          expect(census.nonPositiveCandidates).toBeGreaterThan(0);
          expect(census.positiveCandidates).toBeGreaterThan(0);
        } else {
          expect(census.nonPositiveCandidates).toBe(0);
          expect(census.minimum).toBeGreaterThan(0);
        }
        expect(census.prismPixels).toBeGreaterThan(0);
      });

      for (const [paramSet, tempC] of [["CAK_A1", -5], ["M1", -15]] as const) {
        it(`${bodyName}, production ${paramSet} at ${tempC} C, ${field} field`, () => {
          const solver = new LKSolver({ ...bodyOptions(), ...oneSweep, paramSet, tempC });
          imposeField(solver, field);
          const before = solver.sigma.slice();
          const report = solver.relaxField();
          expect(report.converged).toBe(true);
          const census = expectIdentity(
            solver,
            before,
            report,
            (_cell, facet, sigmaBoundary) => alphaHK(facet, tempC, sigmaBoundary, paramSet),
            // The registered tolerance: the solve's own residual tolerance, 1e-9 relative. The
            // stored pair is in fact governed by the 1e-13 iteration tolerance and agrees to a few
            // parts in 1e14 on these cases (measured by the non-author review); a solve loosened
            // to an iteration tolerance of about 1e-8 already fails this check.
            1e-9,
          );
          expect(census.zeroCoefficient).toBeGreaterThan(0); // the six inhibited [10] tips at least
          if (field !== "mixed") expect(census.minimum).toBeGreaterThanOrEqual(0);
        });
      }
    }

    it(`${bodyName}, noise on: one multiplier in the boundary value and in the fill`, () => {
      const noiseEpsilon = 0.4;
      const solver = new LKSolver({
        ...bodyOptions(),
        ...oneSweep,
        noiseEpsilon,
        testAlphaOverride: () => constant,
      });
      imposeField(solver, "positive");
      const before = solver.sigma.slice();
      const boundaryAtStart = [...solver.boundaryCells()];
      const tick = solver.tick;
      const noisy = (cell: number): number =>
        constant * (1 - noiseEpsilon * randomBit(solver.rngSeed, cell, tick, STREAM_NOISE_ALPHA_HK));
      const report = solver.relaxField();
      expect(report.converged).toBe(true);
      expectIdentity(solver, before, report, (cell) => noisy(cell), 4 * Number.EPSILON);
      const slowed = boundaryAtStart.filter(
        (cell) => randomBit(solver.rngSeed, cell, tick, STREAM_NOISE_ALPHA_HK) === 1,
      );
      expect(slowed.length).toBeGreaterThan(0);
      expect(slowed.length).toBeLessThan(boundaryAtStart.length);
      const states = new Map(boundaryAtStart.map((cell) => [cell, solver.balanceBoundaryState(cell)]));
      const fillBefore = solver.f.slice();
      const surface = solver.advanceSurface();
      const deltaTime = surface.deltaTimeSeconds as number;
      expect(deltaTime).toBeGreaterThan(0);
      for (const cell of boundaryAtStart) {
        const state = states.get(cell)!;
        const expectedRate =
          (state.facetArea * noisy(cell) * solver.vKinMS * state.sigmaBoundary) / solver.dxM;
        const placed = solver.f[cell] - fillBefore[cell];
        if (solver.a[cell] === 1) continue; // saturated or hole-filled this step
        expect(placed).toBeCloseTo(expectedRate * deltaTime, 14);
      }
    });
  }

  it("is not aggregate-hv-g1h1-v4 under another name", () => {
    // With only the name added to the guard, every branch would fall through to v4's arithmetic.
    // The field of the existing v4 test that pins a negative local exchange: it rises outward, so
    // a [20] pixel's own candidate is lower than the mean of the cells opposite its neighbours.
    const build = (surfacePolicy: "balance-hv-facet-v7" | "aggregate-hv-g1h1-v4"): LKSolver => {
      const solver = new LKSolver({ ...devOptions, ...oneSweep, surfacePolicy, testAlphaOverride: () => 0.05 });
      const [centerI, centerJ] = solver.center;
      for (let index = 0; index < solver.sigma.length; index++) {
        if (solver.a[index] === 1 || solver.wall[index] === 1) continue;
        const [i, j] = coordsOf(solver.dims, index);
        solver.sigma[index] = 0.001 * (1 + hexDistance(i - centerI, j - centerJ));
      }
      return solver;
    };
    const balance = build(BALANCE);
    const aggregate = build("aggregate-hv-g1h1-v4");
    expect(Array.from(balance.sigma)).toEqual(Array.from(aggregate.sigma));
    const balanceReport = balance.relaxField();
    const aggregateReport = aggregate.relaxField();
    const boundary = [...balance.boundaryCells()];
    const differing = boundary.filter((cell) => balance.sigma[cell] !== aggregate.sigma[cell]);
    expect(differing.length).toBe(boundary.length);
    // Away from the boundary the two share the smoother bit for bit.
    let interiorCompared = 0;
    const boundarySet = new Set(boundary);
    for (let index = 0; index < balance.sigma.length; index++) {
      if (balance.a[index] === 1 || balance.wall[index] === 1 || boundarySet.has(index)) continue;
      expect(balance.sigma[index] === aggregate.sigma[index]).toBe(true);
      interiorCompared++;
    }
    expect(interiorCompared).toBeGreaterThan(1000);
    // The aggregate law redistributes: some local exchange is negative on this field. The balance
    // law never adds vapor at a positive candidate.
    expect(aggregateReport.minLocalSurfaceExchangeDiagnostic as number).toBeLessThan(0);
    expect(balanceReport.minLocalSurfaceExchangeDiagnostic as number).toBeGreaterThan(0);
    // The drift meter is on, as under v5/v6, and off under v4.
    expect(balanceReport.smootherDriftDiagnostic).not.toBeNull();
    expect(aggregateReport.smootherDriftDiagnostic).toBeNull();
  });
});

// ── Planar law (§4.4 test 9) ────────────────────────────────────────────────────────────────
// A facet interior sees a field that depends on one coordinate only, so one sweep there is the
// planar problem exactly. The steady profile is linear outward, with the slope the surface
// condition sets: on a flat [01] facet sigma_next = sigma_b*(1 + alphaHK*dx/X_0), Eq. 5.34 with
// G_b = 1; on a flat [20] facet sigma_next = sigma_b*(1 + alphaHK*(sqrt(3)/2)*dx/X_0), the same
// equation over the row spacing.

describe("balance-hv-facet-v7 — planar law on both flat facets (§4.4 test 9)", () => {
  const coefficient = 0.3;
  const hexRadius = 6;
  const layers = 9;
  const half = (layers - 1) / 2;
  const dims: Dims = { nx: 27, ny: 27, nz: 27 };
  const center = domainCenter(dims);
  const [ic, jc, kc] = center;
  const sigmaSurface = 0.004;

  function plate(): LKSolver {
    return new LKSolver({
      ...devOptions,
      ...oneSweep,
      dims,
      center,
      seedRadius: hexRadius,
      seedThickness: layers,
      testAlphaOverride: () => coefficient,
    });
  }

  /** Slope factor per row outward for a facet whose rows are `spacing` cells apart. */
  function profile(solver: LKSolver, spacing: number, rowsOut: number): number {
    return sigmaSurface * (1 + coefficient * spacing * (solver.dxM / solver.x0M) * rowsOut);
  }

  it("holds the basal profile fixed and moves the facet at alphaHK*v_kin*sigma_b", () => {
    const solver = plate();
    const top = kc + half + 1; // first vapor layer over the top basal face
    for (let index = 0; index < solver.sigma.length; index++) {
      if (solver.a[index] === 1 || solver.wall[index] === 1) continue;
      const [, , k] = coordsOf(dims, index);
      solver.sigma[index] = k >= top ? profile(solver, 1, k - top) : sigmaSurface;
    }
    const before = solver.sigma.slice();
    const interior = [...solver.boundaryCells()].filter((cell) => {
      const [i, j, k] = coordsOf(dims, cell);
      return k === top && hexDistance(i - ic, j - jc) <= hexRadius - 2;
    });
    expect(interior.length).toBeGreaterThan(30);
    for (const cell of interior) expect(independentCounts(solver, cell)).toEqual([0, 1]);

    expect(solver.relaxField().converged).toBe(true);
    const ratio = solver.dxM / solver.x0M;
    const plane = dims.nx * dims.ny;
    for (const cell of interior) {
      const state = solver.balanceBoundaryState(cell);
      expect(state.facetArea).toBe(1);
      // Fixed point: the boundary value and the row above it are both unchanged by the sweep.
      expect(state.sigmaBoundary / sigmaSurface).toBeCloseTo(1, 13);
      expect(solver.sigma[cell + plane] / before[cell + plane]).toBeCloseTo(1, 13);
      // Eq. 5.34 with G_b = 1.
      expect(state.sigmaBoundary * (1 + coefficient * ratio) / before[cell + plane]).toBeCloseTo(1, 13);
    }

    const states = new Map(interior.map((cell) => [cell, solver.balanceBoundaryState(cell)]));
    const surface = solver.advanceSurface();
    const deltaTime = surface.deltaTimeSeconds as number;
    for (const cell of interior) {
      const state = states.get(cell)!;
      // One fill advances a basal facet by one layer, dx.
      const normalSpeed = (solver.f[cell] * solver.dxM) / deltaTime;
      expect(normalSpeed / (coefficient * solver.vKinMS * state.sigmaBoundary)).toBeCloseTo(1, 12);
    }
  });

  it("holds the prism profile fixed and moves the facet at alphaHK*v_kin*sigma_b", () => {
    const solver = plate();
    const rowSpacing = Math.sqrt(3) / 2; // prism rows, in cells
    const firstRow = hexRadius + 1; // axial offset of the first vapor row outside the facet di = R
    for (let index = 0; index < solver.sigma.length; index++) {
      if (solver.a[index] === 1 || solver.wall[index] === 1) continue;
      const [i] = coordsOf(dims, index);
      const di = i - ic;
      solver.sigma[index] = di >= firstRow ? profile(solver, rowSpacing, di - firstRow) : sigmaSurface;
    }
    const before = solver.sigma.slice();
    // The facet di = R holds the cells (R, dj) with -R <= dj <= 0; the pixels (R+1, dj) with
    // -R <= dj <= -1 touch two of them. Keep one layer away from the top and bottom edges.
    const interior = [...solver.boundaryCells()].filter((cell) => {
      const [i, j, k] = coordsOf(dims, cell);
      const dj = j - jc;
      return i - ic === firstRow && dj >= -hexRadius && dj <= -1 && Math.abs(k - kc) <= half - 1;
    });
    expect(interior.length).toBe(hexRadius * (layers - 2));
    for (const cell of interior) expect(independentCounts(solver, cell)).toEqual([2, 0]);

    expect(solver.relaxField().converged).toBe(true);
    const ratio = solver.dxM / solver.x0M;
    for (const cell of interior) {
      const state = solver.balanceBoundaryState(cell);
      expect(state.facetArea).toBe(PRISM_AREA);
      // Fixed point of the sweep, with the gradient taken over the row spacing.
      expect(state.sigmaBoundary / sigmaSurface).toBeCloseTo(1, 13);
      const nextRow = cell + 1; // (R+2, dj): one of the two cells of the next row out
      expect(solver.sigma[nextRow] / before[nextRow]).toBeCloseTo(1, 13);
      expect(
        (state.sigmaBoundary * (1 + coefficient * rowSpacing * ratio)) / before[nextRow],
      ).toBeCloseTo(1, 13);

      // Negative controls: with the per-contact 4/3 that decision 0009 rejected, or with the
      // unit area, this same candidate would give another boundary value, and the profile
      // would not be a fixed point.
      for (const wrongArea of [4 / 3, 1]) {
        const wrong = state.sigmaCandidate / (1 + SWEEP_DIFFUSION_NUMBER * wrongArea * coefficient * ratio);
        expect(Math.abs(wrong / sigmaSurface - 1)).toBeGreaterThan(5e-3);
        expect(Math.abs(state.sigmaBoundary - wrong) / sigmaSurface).toBeGreaterThan(5e-3);
      }
    }

    const states = new Map(interior.map((cell) => [cell, solver.balanceBoundaryState(cell)]));
    const surface = solver.advanceSurface();
    const deltaTime = surface.deltaTimeSeconds as number;
    for (const cell of interior) {
      const state = states.get(cell)!;
      // One fill advances a prism facet by one row, (sqrt(3)/2)*dx.
      const normalSpeed = (solver.f[cell] * rowSpacing * solver.dxM) / deltaTime;
      const surfaceLaw = coefficient * solver.vKinMS * state.sigmaBoundary;
      expect(normalSpeed / surfaceLaw).toBeCloseTo(1, 12);
      // Negative controls on the fill: 4/3 gives 1.155 of the surface law and 1 gives 0.866.
      expect(Math.abs(normalSpeed / surfaceLaw - (4 / 3) * rowSpacing)).toBeGreaterThan(0.15);
      expect(Math.abs(normalSpeed / surfaceLaw - rowSpacing)).toBeGreaterThan(0.13);
    }
  });
});

// ── Converged solves ────────────────────────────────────────────────────────────────────────

describe("balance-hv-facet-v7 — converged maintained-shell solves", () => {
  it("meets both convergence criteria and supplies exactly the summed kinetic demand", () => {
    const solver = new LKSolver({ ...devOptions });
    const report = solver.relaxField();
    expect(report.converged).toBe(true);
    expect(report.residual as number).toBeLessThan(solver.relaxTol);
    expect(report.divergenceResidual as number).toBeLessThan(solver.divTol);
    expect(report.smootherDriftDiagnostic).not.toBeNull();
    expect(report.surfaceExchangeDiagnostic as number).toBeGreaterThan(0);
    expect(report.shellClampDiagnostic as number).toBeGreaterThan(0);
    expect(report.minLocalSurfaceExchangeDiagnostic as number).toBeGreaterThanOrEqual(0);
    // The three-term identity, recomputed from the report's own terms.
    const exchange = report.surfaceExchangeDiagnostic as number;
    const recomputed =
      Math.abs((report.shellClampDiagnostic as number) + (report.smootherDriftDiagnostic as number) - exchange) /
      Math.abs(exchange);
    expect(recomputed).toBeLessThan(solver.divTol);

    // In the units of the pin that carried the gap under v4 (exchange over the sum of
    // alphaHK*(dx/X_0)*sigma_b, 0.3858 there), a balanced boundary reads 3/14 once the area is in.
    let demandInSweepUnits = 0;
    for (const cell of solver.boundaryCells()) {
      const [nT, nZ] = independentCounts(solver, cell);
      const state = solver.balanceBoundaryState(cell);
      demandInSweepUnits +=
        independentArea(nT, nZ) * state.alphaHKBoundary * (solver.dxM / solver.x0M) * state.sigmaBoundary;
    }
    expect(demandInSweepUnits).toBeGreaterThan(0);
    expect(exchange / demandInSweepUnits).toBeCloseTo(3 / 14, 12);
  });

  it("leaves no dead pixel and no negative exchange in a one-layer groove, where v6 has both", () => {
    const converged = (surfacePolicy: "balance-hv-facet-v7" | "aggregate-hv-g1h1-v6"): LKSolver => {
      const solver = new LKSolver({
        ...blockOptions("groove"),
        surfacePolicy,
        relaxTol: 1e-9,
        divTol: 1e-7,
        testAlphaOverride: () => 0.01,
      });
      expect(solver.relaxField().converged).toBe(true);
      return solver;
    };
    // The control: under v6 a [02] pixel of the groove has no usable opposing cell, is set to
    // zero with zero coefficient, and other pixels return vapor.
    const aggregate = converged("aggregate-hv-g1h1-v6");
    const grooveFloor = (solver: LKSolver): number[] =>
      [...solver.boundaryCells()].filter((cell) => independentCounts(solver, cell).join("") === "02");
    expect(grooveFloor(aggregate).length).toBeGreaterThan(0);
    for (const cell of grooveFloor(aggregate)) {
      const state = aggregate.boundaryState(cell);
      expect(state.alphaHKBoundary).toBe(0);
      expect(state.sigmaBoundary).toBe(0);
    }
    expect(aggregate.lastRelaxation!.minLocalSurfaceExchangeDiagnostic as number).toBeLessThan(0);

    const balance = converged(BALANCE);
    expect(grooveFloor(balance).length).toBe(grooveFloor(aggregate).length);
    expect(balance.lastRelaxation!.minLocalSurfaceExchangeDiagnostic as number).toBeGreaterThan(0);
    for (const cell of balance.boundaryCells()) {
      const state = balance.balanceBoundaryState(cell);
      expect(state.alphaHKBoundary).toBe(0.01);
      expect(state.sigmaBoundary).toBeGreaterThan(0);
      expect(state.sigmaCandidate - state.sigmaBoundary).toBeGreaterThan(0);
    }
  });

  it("with a zero coefficient nothing is exchanged and nothing grows", () => {
    const solver = new LKSolver({ ...devOptions, ...oneSweep, testAlphaOverride: () => 0 });
    imposeField(solver, "positive");
    const before = solver.sigma.slice();
    const candidate = independentCandidate(solver, before);
    const report = solver.relaxField();
    expect(report.surfaceExchangeDiagnostic).toBe(0);
    for (const cell of solver.boundaryCells()) expect(solver.sigma[cell] === candidate[cell]).toBe(true);
    const surface = solver.advanceSurface();
    expect(surface.stalled).toBe(true);
    expect(solver.fillLedger).toBe(0);
    expect(solver.attachedCount).toBe(19);
  });

  it("refuses a non-finite candidate by name instead of storing it", () => {
    const solver = new LKSolver({ ...devOptions, ...oneSweep, testAlphaOverride: () => 1 });
    const target = solver.boundaryCells()[0] as number;
    solver.sigma[target] = Number.NaN;
    expect(() => solver.relaxField()).toThrow(/balance boundary solve requires a finite candidate/);
    expect(solver.cyclePhase()).toBe("incomplete");
  });

  it("inherits the aggregate solve's loud failure at the bottom of the subnormal range (a known limit)", () => {
    // ADR 0064 item 2: "solved with the damped fixed point and residual check the aggregate
    // policies use". That solve has one known corner, which ended an archived v6 growth run
    // (evidence/bld-growth-dynamics-2026-10-21/terminal-readout.json, "aggregate boundary solve
    // did not converge ... sigma_b 1e-323 vs iterate 0"): where the coefficient steps from 1 to 0
    // at zero, as the rough class does, and dx/X_0 is large, a candidate a few units above the
    // smallest double has no representable solution and the residual check throws. The new
    // policy inherits exactly that: a named failure, never a stored wrong value. This test
    // records the limit so a later change of it is a decision and not an accident; it matters
    // for long growth runs with vapor pockets, not for the static rows of WP1b.
    const roughLike = (_facet: FacetClass, _tempC: number, sigmaSurf: number): number => (sigmaSurf > 0 ? 1 : 0);
    const sweepOnce = (surfacePolicy: "aggregate-hv-g1h1-v6" | typeof BALANCE, dxUm: number, value: number) => {
      const solver = new LKSolver({ ...devOptions, ...oneSweep, surfacePolicy, dxUm, testAlphaOverride: roughLike });
      for (let index = 0; index < solver.sigma.length; index++) {
        if (solver.a[index] === 1 || solver.wall[index] === 1) continue;
        solver.sigma[index] = value;
      }
      return { ratio: solver.dxM / solver.x0M, relax: () => solver.relaxField() };
    };
    // Coarse grid, dx/X_0 above 14 so that (3/14)*dx/X_0 exceeds 3: both policies throw by name.
    const coarseBalance = sweepOnce(BALANCE, 5, 1e-323);
    expect(coarseBalance.ratio).toBeGreaterThan(14);
    expect(coarseBalance.relax).toThrow(/balance boundary solve did not converge \(cell \d+: sigma_b 1e-323 vs iterate 0\)/);
    expect(sweepOnce("aggregate-hv-g1h1-v6", 5, 1e-323).relax).toThrow(
      /aggregate boundary solve did not converge \(cell \d+: sigma_b 1e-323 vs iterate 0\)/,
    );
    // The same coarse grid one step up the number line, and the fine grid at the same candidate,
    // solve: the corner is the last few subnormal values only.
    expect(sweepOnce(BALANCE, 5, 1e-300).relax().converged).toBe(true);
    const fineBalance = sweepOnce(BALANCE, 0.35, 1e-323);
    expect(fineBalance.ratio).toBeLessThan(14);
    expect(fineBalance.relax().converged).toBe(true);
  });

  it("reports through its own accessor, and only there", () => {
    const balance = new LKSolver({ ...devOptions });
    const cell = balance.boundaryCells()[0] as number;
    expect(() => balance.balanceBoundaryState(cell)).toThrow(/accepted converged relaxation/);
    expect(balance.relaxField().converged).toBe(true);
    expect(() => balance.boundaryState(cell)).toThrow(/balance-hv-facet-v7 reports through balanceBoundaryState/);
    expect(Object.keys(balance.balanceBoundaryState(cell))).toEqual([
      "sigmaCandidate",
      "sigmaBoundary",
      "alphaHKBoundary",
      "facetArea",
    ]);
    const attached = [...balance.a].findIndex((value) => value === 1);
    expect(() => balance.balanceBoundaryState(attached)).toThrow(/not an active boundary pixel/);
    expect(() => balance.balanceBoundaryState(-1)).toThrow(/out of range/);

    const aggregate = new LKSolver({ ...devOptions, surfacePolicy: "aggregate-hv-g1h1-v6" });
    expect(aggregate.relaxField().converged).toBe(true);
    expect(() => aggregate.balanceBoundaryState(cell)).toThrow(/defined only for balance-hv-facet-v7/);
    // The aggregate accessor keeps its five keys and unit geometry.
    expect(Object.keys(aggregate.boundaryState(cell))).toEqual([
      "sigmaOpp",
      "sigmaBoundary",
      "alphaHKBoundary",
      "robinGeometry",
      "fillGeometry",
    ]);
  });

  it("names its geometry in the ledger and leaves the aggregate sentence as it was", () => {
    const balance = new LKSolver({ ...devOptions }).ledger().claim;
    expect(balance).toContain("H_b=1/A_b");
    expect(balance).toContain("equals its kinetic demand by construction");
    expect(balance).not.toContain("G_b=H_b=1");
    const aggregate = new LKSolver({ ...devOptions, surfacePolicy: "aggregate-hv-g1h1-v6" }).ledger().claim;
    expect(aggregate).toBe(
      "the fill ledger plus recorded saturation clipping integrates exactly the geometry-adjusted " +
        "per-boundary-pixel Hertz-Knudsen demand (sigma_b; G_b=H_b=1); " +
        "placed-fill vapor units accumulate each interface step at that step's M_ice; " +
        "clipping is unapplied numerical excess, not deposited ice; maintained-shell solve quality " +
        "is the divergence identity over signed net numerical boundary exchange, required for " +
        "convergence there; local exchange is potential redistribution, not uptake; no " +
        "Sigma(b+d) claim exists under this rule",
    );
  });
});

// ── Symmetry at the largest registered fill step (§4.4 test 10) ─────────────────────────────

describe("balance-hv-facet-v7 — exact D6h symmetry", () => {
  function fieldBreaks(field: Float64Array | Uint8Array, dims: Dims, center: readonly [number, number, number]): number {
    const [ic, jc, kc] = center;
    const inside = (a: number, b: number, c: number): boolean =>
      a >= 0 && a < dims.nx && b >= 0 && b < dims.ny && c >= 0 && c < dims.nz;
    let broken = 0;
    for (let x = 0; x < cellCount(dims); x++) {
      const [i, j, k] = coordsOf(dims, x);
      const [ri, rj] = rot60(i, j, ic, jc);
      const [mi, mj] = mirror(i, j, ic, jc);
      const zk = zmirror(k, kc);
      const images: number[] = [];
      if (inside(ri, rj, k)) images.push(at(dims, ri, rj, k));
      if (inside(mi, mj, k)) images.push(at(dims, mi, mj, k));
      if (inside(i, j, zk)) images.push(at(dims, i, j, zk));
      if (images.some((y) => field[y] !== field[x])) broken++;
    }
    return broken;
  }

  const symmetric = {
    surfacePolicy: BALANCE,
    tempC: -5,
    dxUm: 0.35,
    pressurePa: 101325,
    paramSet: "CAK_A1",
    relaxTol: 1e-8,
    divTol: 1e-6,
    relaxMaxSweeps: 200000,
    rngSeed: 1,
    noiseEpsilon: 0,
    domain: "hexPrism",
    seedRadius: 2,
    seedThickness: 1,
  } as const;

  it("holds field, fills and attached set invariant on the fixed-sigma shell", () => {
    const dims = { nx: 16, ny: 16, nz: 16 } as const;
    const center = domainCenter(dims);
    const solver = new LKSolver({
      ...symmetric,
      dims,
      center,
      sigmaInfinity: 0.025,
      cflFill: 0.1,
      farField: "dirichlet",
    });
    for (let t = 1; t <= 40; t++) {
      const { relaxation } = solver.step();
      expect(relaxation.converged).toBe(true);
      expect(isD6hInvariantSet(solver.lastAttached, dims, center)).toBe(true);
    }
    expect(fieldBreaks(solver.sigma, dims, center)).toBe(0);
    expect(fieldBreaks(solver.f, dims, center)).toBe(0);
    expect(fieldBreaks(solver.a, dims, center)).toBe(0);
    expect(symmetryError(solver.a, dims, center)).toBe(0);
    expect(solver.attachedCount).toBeGreaterThan(19);
  }, 900_000);

  it("holds at the LARGEST registered fill-CFL on the monopole-matched shell", () => {
    // cflFill 0.2 is the setting at which a one-ulp asymmetry splits an orbit (ADR 0024 erratum).
    const dims = { nx: 32, ny: 32, nz: 32 } as const;
    const center = domainCenter(dims);
    const solver = new LKSolver({
      ...symmetric,
      dims,
      center,
      sigmaInfinity: 0.0075,
      cflFill: 0.2,
      farField: "monopole-matched",
    });
    for (let t = 1; t <= 40; t++) {
      const { relaxation } = solver.step();
      expect(relaxation.converged).toBe(true);
      expect(isD6hInvariantSet(solver.lastAttached, dims, center)).toBe(true);
    }
    expect(fieldBreaks(solver.sigma, dims, center)).toBe(0);
    expect(fieldBreaks(solver.f, dims, center)).toBe(0);
    expect(fieldBreaks(solver.a, dims, center)).toBe(0);
    expect(symmetryError(solver.a, dims, center)).toBe(0);
    expect(solver.attachedCount).toBeGreaterThan(19);
  }, 900_000);

  it("is bit-identical between two runs with the same options", () => {
    const run = (): LKSolver => {
      const solver = new LKSolver({ ...devOptions, noiseEpsilon: 1e-5 });
      for (let t = 0; t < 40; t++) solver.step();
      return solver;
    };
    const first = run();
    const second = run();
    expect(Array.from(first.a)).toEqual(Array.from(second.a));
    expect(Array.from(first.f)).toEqual(Array.from(second.f));
    expect(Array.from(first.sigma)).toEqual(Array.from(second.sigma));
  });
});

// ── Ledger (§4.4 test 10) ───────────────────────────────────────────────────────────────────

describe("balance-hv-facet-v7 — ledger identity with the facet area", () => {
  it("NON-TAUTOLOGICAL: placed fill plus clipping equals independently recomputed demand", () => {
    // Demand recomputed from the public converged field, raw counts, core kinetics and the area
    // rule written out in this file. Neither the solver's rate cache nor its accessor enters.
    const solver = new LKSolver({ ...devOptions });
    const dxM = devOptions.dxUm * 1e-6;
    const cellRate = (cell: number): number => {
      const [nT, nZ] = independentCounts(solver, cell);
      const facet = classifyFacet(nT, nZ, "aggregate-hv-g1h1-v6");
      const sigmaBoundary = Math.max(solver.sigma[cell], 0);
      const velocity = alphaHK(facet, devOptions.tempC, sigmaBoundary, "CAK_A1") * solver.vKinMS * sigmaBoundary;
      return (independentArea(nT, nZ) * velocity) / dxM;
    };
    let sawSaturation = false;
    let sawPrismFill = false;
    for (let t = 0; t < 120; t++) {
      const relax = solver.relaxField();
      expect(relax.converged).toBe(true);
      const boundary = [...solver.boundaryCells()];
      const rates = boundary.map(cellRate);
      const maxRate = Math.max(...rates);
      if (maxRate <= 0) break;
      const deltaT = 0.1 / maxRate; // cflFill default 0.1
      const expectedDemand = rates.reduce((sum, rate) => sum + rate * deltaT, 0);
      const ledgerBefore = solver.fillLedger;
      const clippedBefore = solver.saturationClippedFill;
      const surface = solver.advanceSurface();
      // The fill-CFL holds on the area-weighted increment.
      expect(surface.maxKineticFillIncrement as number).toBeLessThanOrEqual(0.1 * (1 + 1e-12));
      expect((surface.deltaTimeSeconds as number) / deltaT).toBeCloseTo(1, 8);
      const accounted = solver.fillLedger - ledgerBefore + (solver.saturationClippedFill - clippedBefore);
      expect(accounted / expectedDemand, `step ${t}`).toBeCloseTo(1, 8);
      // Dropping the area would under-count every step that has a filling [20] pixel.
      const withoutArea = boundary.reduce((sum, cell, position) => {
        const [nT, nZ] = independentCounts(solver, cell);
        return sum + (rates[position] / independentArea(nT, nZ)) * deltaT;
      }, 0);
      if (Math.abs(withoutArea / expectedDemand - 1) > 1e-6) sawPrismFill = true;
      if (solver.saturationClippedFill > clippedBefore) sawSaturation = true;
    }
    expect(sawSaturation).toBe(true);
    expect(sawPrismFill).toBe(true);
    // Every non-seed attached cell reached f = 1 through ledgered fill or the hole-fill deficit.
    let partialFill = 0;
    for (let x = 0; x < cellCount(solver.dims); x++) if (solver.a[x] === 0) partialFill += solver.f[x];
    expect(solver.fillLedger + solver.holeFillDeficit).toBeCloseTo(solver.attachedCount - 19 + partialFill, 6);
  }, 900_000);
});

// ── Checkpoints and refusals (§4.4 test 10; ADR 0064 item 5) ────────────────────────────────

describe("balance-hv-facet-v7 — final snapshots, and every refusal by name", () => {
  const dims = { nx: 20, ny: 20, nz: 20 } as const;
  const production = {
    surfacePolicy: BALANCE,
    dims,
    center: domainCenter(dims),
    tempC: -15,
    sigmaInfinity: 0.01,
    dxUm: 0.35,
    pressurePa: 101325,
    paramSet: "M1",
    cflFill: 0.1,
    relaxTol: 1e-8,
    divTol: 1e-6,
    relaxMaxSweeps: 200000,
    rngSeed: 1,
    noiseEpsilon: 0,
    domain: "hexPrism",
    farField: "monopole-matched",
    seedRadius: 2,
    seedThickness: 1,
  } as const;

  it("round-trips a version-2 final snapshot of a grown state with its policy name", () => {
    const solver = new LKSolver(production);
    for (let t = 0; t < 12; t++) expect(solver.step().relaxation.converged).toBe(true);
    expect(solver.attachedCount).toBeGreaterThan(19);
    const state: LKRunState = {
      dims: solver.dims,
      tick: solver.tick,
      simTimeSeconds: solver.simTimeSeconds,
      rngSeed: solver.rngSeed,
      noiseEpsilon: solver.noiseEpsilon,
      domain: solver.domain,
      center: solver.center,
      tempC: solver.tempC,
      sigmaInfinity: solver.sigmaInfinity,
      dxUm: production.dxUm,
      pressurePa: solver.pressurePa,
      paramSet: solver.paramSet,
      cflFill: solver.cflFill,
      relaxTol: solver.relaxTol,
      divTol: solver.divTol,
      relaxMaxSweeps: solver.relaxMaxSweeps,
      surfacePolicy: solver.surfacePolicy,
      farField: solver.farField,
      a: solver.a,
      f: solver.f,
      sigma: solver.sigma,
    };
    const decoded = decodeLKCheckpoint(encodeLKCheckpoint(state));
    expect(decoded.header.version).toBe(2);
    expect(decoded.header.surfacePolicy).toBe("balance-hv-facet-v7");
    expect(decoded.state.surfacePolicy).toBe("balance-hv-facet-v7");
    expect(decoded.state.tick).toBe(12);
    expect(Array.from(decoded.state.a)).toEqual(Array.from(solver.a));
    expect(Array.from(decoded.state.f)).toEqual(Array.from(solver.f));
    expect(Array.from(decoded.state.sigma)).toEqual(Array.from(solver.sigma));
  }, 900_000);

  it("refuses the v3 resume export and the discovery resume export, which are bound to v6", async () => {
    const balance = new LKSolver(production);
    expect(() => balance.resumeStateV3()).toThrow(
      /LK resume export requires aggregate-hv-g1h1-v6, got balance-hv-facet-v7/,
    );
    expect(() => balance.exportDiscoveryResumeState()).toThrow(/discovery resume requires v6 monopole hexPrism/);
    // The control: the same options under v6 export both, so the policy is what is refused.
    const aggregate = new LKSolver({ ...production, surfacePolicy: "aggregate-hv-g1h1-v6" });
    expect(aggregate.resumeStateV3().surfacePolicy).toBe("aggregate-hv-g1h1-v6");
    expect(aggregate.exportDiscoveryResumeState().surfacePolicy).toBe("aggregate-hv-g1h1-v6");
    // A state can still not be relabelled into the resume codecs.
    await expect(
      encodeLKResumeCheckpointV3(
        { ...aggregate.resumeStateV3(), surfacePolicy: BALANCE as never },
        { write: async () => {} },
      ),
    ).rejects.toThrow(/surfacePolicy/);
    expect(() =>
      encodeDiscoveryResumeCheckpoint({
        ...aggregate.exportDiscoveryResumeState(),
        surfacePolicy: BALANCE as never,
      }),
    ).toThrow(/surfacePolicy/);
  });

  it("refuses, on decode, a resume file of either format whose header names the policy", async () => {
    // Both decoders compare the header's policy with the v6 literal. The control is a real v6
    // file of each format, which decodes; the same bytes with only the policy name replaced in
    // the header (and the header length restated) do not.
    const aggregate = new LKSolver({ ...production, surfacePolicy: "aggregate-hv-g1h1-v6" });
    const v6Field = '"surfacePolicy":"aggregate-hv-g1h1-v6"';
    const relabel = (bytes: Uint8Array): Uint8Array => {
      const headerLength = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(8, true);
      const text = new TextDecoder().decode(bytes.subarray(12, 12 + headerLength));
      // Exactly one place names the policy; otherwise this test would not be changing what it says.
      expect(text.split(v6Field).length).toBe(2);
      const header = new TextEncoder().encode(text.replace(v6Field, `"surfacePolicy":"${BALANCE}"`));
      const result = new Uint8Array(12 + header.length + (bytes.length - 12 - headerLength));
      result.set(bytes.subarray(0, 8), 0);
      new DataView(result.buffer).setUint32(8, header.length, true);
      result.set(header, 12);
      result.set(bytes.subarray(12 + headerLength), 12 + header.length);
      return result;
    };
    const source = (bytes: Uint8Array) => ({
      byteLength: bytes.length,
      readExactly: async (offset: number, target: Uint8Array): Promise<void> => {
        if (offset < 0 || offset + target.length > bytes.length) throw new Error("read crosses the end");
        target.set(bytes.subarray(offset, offset + target.length));
      },
    });

    const chunks: Uint8Array[] = [];
    await encodeLKResumeCheckpointV3(aggregate.resumeStateV3(), {
      write: async (chunk) => {
        chunks.push(chunk.slice());
      },
    });
    const resumeBytes = new Uint8Array(chunks.reduce((total, chunk) => total + chunk.length, 0));
    let offset = 0;
    for (const chunk of chunks) {
      resumeBytes.set(chunk, offset);
      offset += chunk.length;
    }
    expect((await decodeLKResumeCheckpointV3(source(resumeBytes))).version).toBe(3);
    await expect(decodeLKResumeCheckpointV3(source(relabel(resumeBytes)))).rejects.toThrow(
      /surfacePolicy must be aggregate-hv-g1h1-v6/,
    );

    const discoveryBytes = encodeDiscoveryResumeCheckpoint(aggregate.exportDiscoveryResumeState());
    expect(decodeDiscoveryResumeCheckpoint(discoveryBytes).byteLength).toBe(discoveryBytes.length);
    expect(() => decodeDiscoveryResumeCheckpoint(relabel(discoveryBytes))).toThrow(
      /surfacePolicy must be aggregate-hv-g1h1-v6/,
    );
  });

  it("refuses each experimental option of decisions 0055 to 0059", () => {
    const refusals: ReadonlyArray<readonly [string, Partial<LKSolverOptions>, RegExp]> = [
      ["facet dips (0055)", { experimentalFacetDips: "prism-only" }, /experimentalFacetDips requires M1 base metadata and aggregate-hv-g1h1-v6/],
      ["hole filling (0056, 0057)", { experimentalHoleFilling: "disabled" }, /experimentalHoleFilling requires aggregate-v6/],
      ["basal width (0058)", { experimentalBasalWidthCells: 3 }, /experimentalBasalWidthCells requires M1 base metadata and aggregate-hv-g1h1-v6/],
      [
        "basal-width history (0059)",
        { experimentalBasalWidthCells: 3, experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds: 1 } },
        /experimentalBasalWidthCells requires M1 base metadata and aggregate-hv-g1h1-v6/,
      ],
    ];
    for (const [label, option, pattern] of refusals) {
      expect(() => new LKSolver({ ...production, ...option }), label).toThrow(pattern);
      // The control: v6 accepts the same option, so the policy is what is refused.
      expect(
        () => new LKSolver({ ...production, ...option, surfacePolicy: "aggregate-hv-g1h1-v6" }),
        label,
      ).not.toThrow();
    }
  });

  it("refuses a timeline event before any mutation", () => {
    const solver = new LKSolver(production);
    expect(solver.step().relaxation.converged).toBe(true);
    interface Internals {
      readonly mutationEpoch: number;
      readonly acceptedEnvironmentEventCount: number;
    }
    const internals = solver as unknown as Internals;
    const epoch = internals.mutationEpoch;
    const field = solver.sigma.slice();
    const fill = solver.f.slice();
    for (const environment of [
      { tempC: -10, sigmaInfinity: 0.02 },
      solver.timelineEnvironment(), // even an event that changes nothing
    ]) {
      expect(() => solver.applyTimelineEnvironment(environment)).toThrow(
        /balance-hv-facet-v7 supports constant environment only: timeline events under it need their own decision \(ADR 0064\)/,
      );
    }
    expect(internals.mutationEpoch).toBe(epoch);
    expect(internals.acceptedEnvironmentEventCount).toBe(0);
    expect(solver.cyclePhase()).toBe("boundary");
    expect(solver.tempC).toBe(-15);
    expect(solver.sigmaInfinity).toBe(0.01);
    expect(Array.from(solver.sigma)).toEqual(Array.from(field));
    expect(Array.from(solver.f)).toEqual(Array.from(fill));
    // The run goes on as if nothing had been asked.
    expect(solver.step().relaxation.converged).toBe(true);
    // The control: the same event is accepted under v6.
    const aggregate = new LKSolver({ ...production, surfacePolicy: "aggregate-hv-g1h1-v6" });
    expect(aggregate.step().relaxation.converged).toBe(true);
    expect(aggregate.applyTimelineEnvironment({ tempC: -10, sigmaInfinity: 0.02 }).operator).toBe("LibbrechtKinetics");
  }, 900_000);

  it("keeps the test hooks behind the explicit opt-in under the new policy too", () => {
    expect(() => new LKSolver({ ...production, testAlphaOverride: () => 1 })).toThrow(/TEST-ONLY hook/);
    expect(() => new LKSolver({ ...production, testExtraSeedSites: [0] })).toThrow(/TEST-ONLY hook/);
  });
});

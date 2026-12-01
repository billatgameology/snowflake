// Decision 0065's checks in each mode, as the WP3 protocol registers them (docs/plans/
// phase10-two-month-program-nov30.md, "WP3 protocol", item 5, file lk-oracle-modes-suites.test.ts).
// Case 1: exact D6h invariance on the canonical seed with production kinetics under both policies,
// in the event mode and under accelerated relaxation at fill-CFL 0.2 and 0.9. Case 2: the named LK,
// monopole, hole-filling and balance-policy cases re-instantiated as properties in each mode (E the
// event stepping, A the accelerated relaxation), never as copies of default-mode numbers. Each
// existing case is cited by file and line; those files stay unmodified. Expected values are rebuilt
// here from public state, recorded sweeps and core's kinetics. Numerics verification only: no
// validation, habit or gate claim.

import { describe, expect, it } from "vitest";
import {
  alphaHK,
  cellCount,
  classifyFacet,
  coordsOf,
  domainCenter,
  hexDistance,
  hexSeedSites,
  isD6hInvariantSet,
  mirror,
  randomBit,
  randomUnit,
  rot60,
  symmetryError,
  zmirror,
  GG_PRESETS,
  STREAM_NOISE_ALPHA_HK,
  type Dims,
  type FacetClass,
} from "@vcc/core";
import { GGSolver, LKSolver, float64SmootherDriftAbsLimit, type LKSolverOptions } from "@vcc/solver-cpu";

const V6 = "aggregate-hv-g1h1-v6";
const BALANCE = "balance-hv-facet-v7";
const POLICIES = [V6, BALANCE] as const;
type OraclePolicy = (typeof POLICIES)[number];

/** E and A of the protocol's case list: each mode with the other left at its default. */
const MODES = [
  ["E", { steppingMode: "event" }],
  ["A", { relaxationMode: "accelerated" }],
] as const;

/** lk-solver.test.ts's dev fixture (24 x 24 x 14, -5 C, 0.01, fixed-sigma), with its hook opt-in. */
const dev = {
  dims: { nx: 24, ny: 24, nz: 14 },
  tempC: -5,
  sigmaInfinity: 0.01,
  dxUm: 0.35,
  rngSeed: 1,
  relaxTol: 1e-8,
  testMode: true,
} as const;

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

/** Decision 0064's area rule, written out here: 2/sqrt(3) on [20] under the balance policy, else 1. */
function independentArea(surfacePolicy: OraclePolicy, nT: number, nZ: number): number {
  return surfacePolicy === BALANCE && nT === 2 && nZ === 0 ? 2 / Math.sqrt(3) : 1;
}

function bytes(field: Uint8Array | Float64Array): Uint8Array {
  return new Uint8Array(field.buffer, field.byteOffset, field.byteLength);
}

/** Index of the first differing byte, or -1. */
function firstDifference(left: Uint8Array | Float64Array, right: Uint8Array | Float64Array): number {
  const a = bytes(left);
  const b = bytes(right);
  if (a.length !== b.length) return Math.min(a.length, b.length);
  for (let index = 0; index < a.length; index++) if (a[index] !== b[index]) return index;
  return -1;
}

/** Cells whose value differs from one of their generator images (the fieldBreaks pattern). */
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

type SweepTuple = [number, number, number, number, number | null, number | null];

interface SweepInternals {
  sweepAggregate(source: Float64Array, destination: Float64Array): SweepTuple;
}

/** Record each sweep's input, through the instance's sweep as lk-solver.test.ts:677-692 reaches it. */
function recordSweepInputs(solver: LKSolver): Float64Array[] {
  const internals = solver as unknown as SweepInternals;
  const original = internals.sweepAggregate.bind(solver);
  const inputs: Float64Array[] = [];
  internals.sweepAggregate = (source, destination) => {
    inputs.push(source.slice());
    return original(source, destination);
  };
  return inputs;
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
        const own = source[index] as number;
        const reflected = (ni: number, nj: number): number => {
          if (ni < 0 || ni >= nx || nj < 0 || nj >= ny) return own;
          const neighbor = at(solver.dims, ni, nj, k);
          return blocked(neighbor) ? own : (source[neighbor] as number);
        };
        const pairs = [
          reflected(i + 1, j) + reflected(i - 1, j),
          reflected(i, j + 1) + reflected(i, j - 1),
          reflected(i + 1, j - 1) + reflected(i - 1, j + 1),
        ].sort((left, right) => left - right);
        inPlane[index] = (((own + (pairs[0] as number)) + (pairs[1] as number)) + (pairs[2] as number)) / 7;
      }
    }
  }
  for (let index = 0; index < source.length; index++) {
    if (blocked(index)) continue;
    const k = Math.floor(index / plane);
    const own = inPlane[index] as number;
    const up = k + 1 < nz && !blocked(index + plane) ? (inPlane[index + plane] as number) : own;
    const down = k > 0 && !blocked(index - plane) ? (inPlane[index - plane] as number) : own;
    candidate[index] = (4 / 7) * own + (3 / 14) * (up + down);
  }
  return candidate;
}

/**
 * Decisions 0013 and 0014's metered drift, recomputed: candidate less input over the active cells in
 * index order, block-compensated in blocks of 256 (Neumaier within the running sum).
 */
function independentMeteredDrift(solver: LKSolver, candidate: Float64Array, source: Float64Array): number {
  let block = 0;
  let blockCount = 0;
  let sum = 0;
  let correction = 0;
  const flush = (): void => {
    if (blockCount === 0) return;
    const next = sum + block;
    if (Math.abs(sum) >= Math.abs(block)) correction += sum - next + block;
    else correction += block - next + sum;
    sum = next;
    block = 0;
    blockCount = 0;
  };
  for (let index = 0; index < source.length; index++) {
    if (solver.a[index] === 1 || solver.wall[index] === 1) continue;
    block += (candidate[index] as number) - (source[index] as number);
    blockCount++;
    if (blockCount === 256) flush();
  }
  flush();
  return sum + correction;
}

// ── Case 1: exact D6h invariance ────────────────────────────────────────────────────────────

describe("decision 0065 suites — case 1: exact D6h invariance on the canonical seed", () => {
  const n32 = { nx: 32, ny: 32, nz: 32 } as const;
  const c32 = domainCenter(n32);
  // monopole-far-field.test.ts:131-150's configuration. -15 C, with the same sigmaInfinity, is a
  // stated test value. Fill-CFL 0.2 is the largest any existing solver-cpu symmetry test uses and
  // 0.9 lies near the validated bound (0, 1): the protocol reads "largest admissible" as both.
  const symmetric = {
    dims: n32,
    center: c32,
    sigmaInfinity: 0.0075,
    dxUm: 0.35,
    pressurePa: 101325,
    paramSet: "CAK_A1",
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
  const runs = [
    ["the event mode", { steppingMode: "event" }],
    ["accelerated relaxation at fill-CFL 0.2", { relaxationMode: "accelerated", cflFill: 0.2 }],
    ["accelerated relaxation at fill-CFL 0.9", { relaxationMode: "accelerated", cflFill: 0.9 }],
  ] as const;

  for (const tempC of [-5, -15] as const) {
    for (const surfacePolicy of POLICIES) {
      for (const [label, mode] of runs) {
        it(`${surfacePolicy} at ${tempC} C, ${label}: 40 updates, every attachment and the end state invariant`, () => {
          const solver = new LKSolver({ ...symmetric, surfacePolicy, tempC, ...mode });
          let extrapolations = 0;
          for (let update = 1; update <= 40; update++) {
            const { relaxation } = solver.step();
            expect(relaxation.converged, `update ${update}`).toBe(true);
            extrapolations += solver.modeRecord().lastRelaxationExtrapolations;
            expect(isD6hInvariantSet(solver.lastAttached, n32, c32), `update ${update}`).toBe(true);
          }
          expect(symmetryError(solver.a, n32, c32)).toBe(0);
          expect(fieldBreaks(solver.sigma, n32, c32)).toBe(0);
          expect(fieldBreaks(solver.f, n32, c32)).toBe(0);
          expect(solver.attachedCount).toBeGreaterThan(19);
          if ("relaxationMode" in mode) {
            expect(extrapolations).toBeGreaterThan(0);
          } else {
            const record = solver.modeRecord();
            expect(solver.simTimeSeconds).toBeGreaterThan(0);
            expect(record.farFieldUpdates).toBeGreaterThan(0);
            expect(extrapolations).toBe(0);
          }
        }, 900_000);
      }
    }
  }
});

// ── Case 2: the named cases in each mode ────────────────────────────────────────────────────

describe("decision 0065 suites — case 2: LK Robin limits under accelerated relaxation (lk-solver.test.ts:556-630)", () => {
  for (const surfacePolicy of POLICIES) {
    it(`${surfacePolicy}: alphaHK 0 keeps the reflecting pass on a nonuniform field, one sweep as in plain`, () => {
      // Same mask and 19-site seed as G-G's, so the blocked geometry is identical. The loose residual
      // threshold accepts the first sweep, after which nothing is extrapolated.
      const gg = new GGSolver({
        dims: dev.dims,
        params: GG_PRESETS.plate,
        rngSeed: dev.rngSeed,
        domain: "hexPrism",
        farField: "reflecting",
      });
      const options = {
        ...dev,
        surfacePolicy,
        farField: "reflecting",
        relaxTol: 1e9,
        testAlphaOverride: () => 0,
      } as const;
      const solver = new LKSolver({ ...options, relaxationMode: "accelerated" });
      const plain = new LKSolver(options);
      const n = cellCount(solver.dims);
      for (let x = 0; x < n; x++) {
        if (gg.a[x] === 1 || solver.wall[x] === 1) continue;
        const value = 0.05 + 0.05 * randomUnit(7, x, 0, 99);
        gg.d[x] = value;
        solver.sigma[x] = value;
        plain.sigma[x] = value;
      }
      gg.relaxField();
      const report = solver.relaxField();
      expect(report.converged).toBe(true);
      expect(report.sweeps).toBe(1);
      expect(report.divergenceResidual).toBeNull();
      expect(solver.modeRecord().lastRelaxationExtrapolations).toBe(0);
      expect(plain.relaxField()).toEqual(report);
      expect(firstDifference(solver.sigma, plain.sigma)).toBe(-1);
      const boundary = new Set(solver.boundaryCells());
      if (surfacePolicy === BALANCE) {
        // A zero coefficient keeps each pixel's own candidate: the reflecting pass everywhere.
        for (let x = 0; x < n; x++) expect(solver.sigma[x], `cell ${x}`).toBe(gg.d[x]);
        expect(report.surfaceExchangeDiagnostic).toBe(0);
      } else {
        // Under v6 a zero coefficient sets a boundary pixel to its opposing mean instead; every
        // other cell is the reflecting pass.
        for (let x = 0; x < n; x++) if (!boundary.has(x)) expect(solver.sigma[x], `cell ${x}`).toBe(gg.d[x]);
        for (const cell of boundary) {
          const state = solver.boundaryState(cell);
          expect(state.alphaHKBoundary).toBe(0);
          expect(state.sigmaBoundary).toBe(state.sigmaOpp);
        }
      }
      const surface = solver.advanceSurface();
      expect(surface.stalled).toBe(true);
      expect(solver.attachedCount).toBe(19);
      expect(solver.fillLedger).toBe(0);
    });

    it(`${surfacePolicy}: alphaHK 1 with dx much larger than X_0 drives sigma_b far below sigma_infinity`, () => {
      const largestBoundarySigma = (coefficient: number): number => {
        const solver = new LKSolver({
          ...dev,
          surfacePolicy,
          dxUm: 3.5,
          relaxationMode: "accelerated",
          testAlphaOverride: () => coefficient,
        });
        expect(solver.relaxField().converged).toBe(true);
        expect(solver.modeRecord().lastRelaxationExtrapolations).toBeGreaterThan(0);
        let largest = 0;
        for (const x of solver.boundaryCells()) largest = Math.max(largest, solver.sigma[x] as number);
        return largest;
      };
      const strong = largestBoundarySigma(1);
      expect(strong).toBeLessThan(0.6 * dev.sigmaInfinity);
      // A weaker attachment boundary leaves sigma_b higher.
      expect(largestBoundarySigma(0.05)).toBeGreaterThan(strong);
    });
  }
});

describe("decision 0065 suites — case 2: divergence identity and drift controls under accelerated relaxation (lk-solver.test.ts:632-788)", () => {
  for (const surfacePolicy of POLICIES) {
    it(`${surfacePolicy}: closes a real float64 fixed point and meters the drift of its final sweep`, () => {
      const solver = new LKSolver({
        surfacePolicy,
        dims: { nx: 16, ny: 16, nz: 12 },
        tempC: -15,
        sigmaInfinity: 0.002,
        dxUm: 0.35,
        rngSeed: 1,
        relaxTol: 1e-15,
        divTol: 1e-12,
        relaxMaxSweeps: 2_000,
        relaxationMode: "accelerated",
      });
      const inputs = recordSweepInputs(solver);
      const report = solver.relaxField();
      expect(report.converged).toBe(true);
      expect(solver.modeRecord().lastRelaxationExtrapolations).toBeGreaterThan(0);
      // A real fixed point: the final sweep returned its input bit for bit.
      expect(report.residual).toBe(0);
      const finalInput = inputs[inputs.length - 1] as Float64Array;
      expect(firstDifference(finalInput, solver.sigma)).toBe(-1);
      expect(report.smootherDriftDiagnostic).not.toBeNull();
      expect(report.smootherDriftDiagnostic).not.toBe(0);
      expect(report.divergenceResidual).toBe(0);
      // Without the drift term the identity would fail the registered tolerance.
      const withoutDrift =
        Math.abs((report.shellClampDiagnostic as number) - (report.surfaceExchangeDiagnostic as number)) /
        Math.abs(report.surfaceExchangeDiagnostic as number);
      expect(withoutDrift).toBeGreaterThan(solver.divTol);
      // The drift, recomputed from the final sweep's input, is the reported one and within its bound.
      const drift = independentMeteredDrift(solver, independentCandidate(solver, finalInput), finalInput);
      expect(report.smootherDriftDiagnostic).toBe(drift);
      const largestInput = finalInput.reduce((largest, value) => Math.max(largest, Math.abs(value)), 0);
      expect(Math.abs(drift)).toBeLessThanOrEqual(float64SmootherDriftAbsLimit(solver.activeCellCount, largestInput));
      expect(
        Math.abs((report.shellClampDiagnostic as number) + drift - (report.surfaceExchangeDiagnostic as number)),
      ).toBe(0);
    });

    it(`${surfacePolicy}: rejects a coherently identity-canceling drift outside the float64 bound`, () => {
      const solver = new LKSolver({ ...dev, surfacePolicy, relaxMaxSweeps: 1, relaxationMode: "accelerated" });
      (solver as unknown as SweepInternals).sweepAggregate = () => [0, 1, 1e-6, 0, -0.999999, 1e-9];
      expect(() => solver.relaxField()).toThrow(
        `${surfacePolicy} smoother drift -0.999999 exceeds float64 roundoff bound 1e-9`,
      );
      expect(solver.cyclePhase()).toBe("incomplete");
    });

    it(`${surfacePolicy}: keeps the operation-count bound nonzero for an accepted subnormal field`, () => {
      const dims = { nx: 8, ny: 8, nz: 8 } as const;
      const solver = new LKSolver({
        surfacePolicy,
        dims,
        center: [4, 4, 4],
        tempC: -15,
        sigmaInfinity: 1e-320,
        dxUm: 0.35,
        rngSeed: 1,
        relaxTol: 1,
        divTol: 1,
        relaxMaxSweeps: 1,
        seedRadius: null,
        relaxationMode: "accelerated",
        testMode: true,
        testExtraSeedSites: [at(dims, 4, 4, 4), at(dims, 5, 4, 4), at(dims, 4, 5, 4)],
      });
      const bound = float64SmootherDriftAbsLimit(solver.activeCellCount, 1e-320);
      expect(bound).toBeGreaterThan(0);
      const report = solver.relaxField();
      expect(report.smootherDriftDiagnostic).not.toBeNull();
      expect(Math.abs(report.smootherDriftDiagnostic as number)).toBeLessThanOrEqual(bound);
    });

    it(`${surfacePolicy}: leaves the plain one-sweep field arithmetic bit-identical`, () => {
      const controls = {
        surfacePolicy,
        dims: { nx: 16, ny: 16, nz: 12 },
        tempC: -15,
        sigmaInfinity: 0.002,
        dxUm: 0.35,
        rngSeed: 1,
        relaxTol: 1,
        divTol: 1,
        relaxMaxSweeps: 1,
      } as const;
      const plain = new LKSolver(controls);
      const accelerated = new LKSolver({ ...controls, relaxationMode: "accelerated" });
      for (let index = 0; index < plain.sigma.length; index++) {
        if (plain.a[index] === 0 && plain.wall[index] === 0) {
          const value = 0.0002 + ((index * 37) % 101) * 0.000015;
          plain.sigma[index] = value;
          accelerated.sigma[index] = value;
        }
      }
      const plainReport = plain.relaxField();
      expect(accelerated.relaxField()).toEqual(plainReport);
      expect(plainReport.sweeps).toBe(1);
      expect(firstDifference(accelerated.sigma, plain.sigma)).toBe(-1);
      expect(accelerated.modeRecord().lastRelaxationExtrapolations).toBe(0);
    });

    it(`${surfacePolicy}: at convergence, Dirichlet injection equals signed net boundary exchange`, () => {
      const options = { ...dev, surfacePolicy, relaxationMode: "accelerated" } as const;
      const solver = new LKSolver(options);
      const report = solver.relaxField();
      expect(report.converged).toBe(true);
      expect(solver.modeRecord().lastRelaxationExtrapolations).toBeGreaterThan(0);
      expect(report.surfaceExchangeDiagnostic as number).toBeGreaterThan(0);
      expect(report.divergenceResidual as number).toBeLessThan(solver.divTol);
      // The negative control: a loose divergence guard stops earlier, with the residual met and an
      // identity the registered tolerance would refuse.
      const loose = new LKSolver({ ...options, divTol: 1 }).relaxField();
      expect(loose.converged).toBe(true);
      expect(loose.residual).toBeLessThan(dev.relaxTol);
      expect(loose.divergenceResidual as number).toBeGreaterThan(solver.divTol);
      expect(loose.sweeps).toBeLessThan(report.sweeps);
      solver.advanceSurface();
      for (let t = 1; t < 30; t++) expect(solver.step().relaxation.converged).toBe(true);
      const later = solver.relaxField();
      expect(later.converged).toBe(true);
      expect(later.divergenceResidual as number).toBeLessThan(solver.divTol);
      // Tightening the residual tolerance tightens the identity.
      const tight = new LKSolver({ ...options, relaxTol: 1e-10 });
      const tightReport = tight.relaxField();
      expect(tightReport.divergenceResidual as number).toBeLessThan(tight.divTol);
      expect(tightReport.divergenceResidual as number).toBeLessThan(report.divergenceResidual as number);
    });
  }
});

describe("decision 0065 suites — case 2: an unconverged relaxation never advances, one advance per relaxation (lk-solver.test.ts:944-1026)", () => {
  for (const [mode, selection] of MODES) {
    for (const surfacePolicy of POLICIES) {
      it(`${mode}, ${surfacePolicy}: an unconverged relaxation never advances the surface, through either interface`, () => {
        const solver = new LKSolver({ ...dev, ...selection, surfacePolicy, relaxTol: 1e-30, relaxMaxSweeps: 2 });
        const before = solver.attachedCount;
        const tickBefore = solver.tick;
        const { relaxation, surface } = solver.step();
        expect(relaxation.converged).toBe(false);
        expect(relaxation.sweeps).toBe(2);
        expect(surface.skippedUnconverged).toBe(true);
        expect(surface.attachedNow).toBe(0);
        expect(solver.attachedCount).toBe(before);
        expect(solver.tick).toBe(tickBefore);
        expect(solver.fillLedger).toBe(0);
        expect(solver.simTimeSeconds).toBe(0);
        expect(() => solver.advanceSurface()).toThrow(/unconverged field/);
        expect(solver.fillLedger).toBe(0);
        expect(solver.modeRecord().lastUpdateKind).toBeNull();
      });

      it(`${mode}, ${surfacePolicy}: a second advanceSurface without a fresh relaxField throws`, () => {
        const solver = new LKSolver({ ...dev, ...selection, surfacePolicy });
        expect(solver.relaxField().converged).toBe(true);
        solver.advanceSurface();
        expect(() => solver.advanceSurface()).toThrow(/unconverged field|converged relaxField/);
        expect(solver.tick).toBe(1);
      });
    }
  }
});

describe("decision 0065 suites — case 2: two identical runs are bit-identical (lk-solver.test.ts:1074-1092)", () => {
  for (const [mode, selection] of MODES) {
    for (const surfacePolicy of POLICIES) {
      it(`${mode}, ${surfacePolicy}: two runs with the same options agree bit for bit over 60 updates`, () => {
        // The event mode refuses noise; the accelerated runs keep the original's 1e-5.
        const noiseEpsilon = mode === "A" ? 1e-5 : 0;
        const run = (): LKSolver => {
          const solver = new LKSolver({ ...dev, ...selection, surfacePolicy, noiseEpsilon });
          for (let t = 0; t < 60; t++) expect(solver.step().relaxation.converged).toBe(true);
          return solver;
        };
        const first = run();
        const second = run();
        for (const field of ["a", "f", "sigma"] as const) {
          expect(firstDifference(first[field], second[field]), field).toBe(-1);
        }
        expect(second.simTimeSeconds).toBe(first.simTimeSeconds);
        expect(second.tick).toBe(first.tick);
        expect(second.ledger()).toEqual(first.ledger());
        expect(second.lastRelaxation).toEqual(first.lastRelaxation);
        const { lastRelaxationExtrapolationMilliseconds: _first, ...firstRecord } = first.modeRecord();
        const { lastRelaxationExtrapolationMilliseconds: _second, ...secondRecord } = second.modeRecord();
        expect(secondRecord).toEqual(firstRecord);
        expect(first.attachedCount).toBeGreaterThan(19);
      }, 900_000);
    }
  }
});

describe("decision 0065 suites — case 2: the ledger with the default step under accelerated relaxation (lk-solver.test.ts:815-853)", () => {
  for (const surfacePolicy of POLICIES) {
    it(`${surfacePolicy}: the ledger delta equals the demand recomputed from the public field over 60 steps`, () => {
      const solver = new LKSolver({ ...dev, surfacePolicy, relaxationMode: "accelerated" });
      const dxM = dev.dxUm * 1e-6;
      // Demand rate from the public converged field, independently counted neighbours, core's
      // kinetics and, under the balance policy, the area rule written out here.
      const cellRate = (x: number): number => {
        const [nT, nZ] = independentCounts(solver, x);
        const facet = classifyFacet(nT, nZ, surfacePolicy);
        const sigmaBoundary = Math.max(solver.sigma[x] as number, 0);
        const velocity = alphaHK(facet, dev.tempC, sigmaBoundary, "CAK_A1") * solver.vKinMS * sigmaBoundary;
        return (independentArea(surfacePolicy, nT, nZ) * velocity) / dxM;
      };
      let sawSaturation = false;
      let extrapolations = 0;
      for (let t = 0; t < 60; t++) {
        expect(solver.relaxField().converged).toBe(true);
        extrapolations += solver.modeRecord().lastRelaxationExtrapolations;
        const rates = Array.from(solver.boundaryCells()).map(cellRate);
        const maxRate = Math.max(...rates);
        if (maxRate <= 0) break;
        const deltaT = 0.1 / maxRate; // cflFill default 0.1
        const expectedDemand = rates.reduce((sum, rate) => sum + rate * deltaT, 0);
        const ledgerBefore = solver.fillLedger;
        const clippedBefore = solver.saturationClippedFill;
        solver.advanceSurface();
        const accounted = solver.fillLedger - ledgerBefore + (solver.saturationClippedFill - clippedBefore);
        expect(accounted / expectedDemand, `step ${t}`).toBeCloseTo(1, 8);
        if (solver.saturationClippedFill > clippedBefore) sawSaturation = true;
      }
      expect(sawSaturation).toBe(true);
      expect(extrapolations).toBeGreaterThan(0);
      // Every non-seed attached cell reached f = 1 through ledgered fill or the hole-fill deficit.
      let partialFill = 0;
      for (let x = 0; x < solver.a.length; x++) if (solver.a[x] === 0) partialFill += solver.f[x] as number;
      expect(solver.fillLedger + solver.holeFillDeficit).toBeCloseTo(solver.attachedCount - 19 + partialFill, 6);
    }, 900_000);
  }
});

describe("decision 0065 suites — case 2: the monopole shell in each mode (monopole-far-field.test.ts:111-124, 168-177)", () => {
  const base = {
    surfacePolicy: V6,
    tempC: -5,
    sigmaInfinity: 0.0075,
    dxUm: 0.35,
    pressurePa: 101325,
    paramSet: "CAK_A1",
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

  function shellRange(solver: LKSolver): { low: number; high: number } {
    let low = Infinity;
    let high = -Infinity;
    for (const x of solver.dirichletCells) {
      if (solver.a[x] === 1) continue;
      low = Math.min(low, solver.sigma[x] as number);
      high = Math.max(high, solver.sigma[x] as number);
    }
    return { low, high };
  }

  const volumeRate = (solver: LKSolver): number =>
    (solver as unknown as { readonly volumeRateM3PerS: number }).volumeRateM3PerS;

  for (const [mode, selection] of [
    ["E", { steppingMode: "event" }],
    ["A", { relaxationMode: "accelerated", cflFill: 0.1 }],
  ] as const) {
    it(`${mode}: the first relaxation's shell is exactly sigma_infinity; after 60 updates it lies below, deeper at 28 cubed than at 40`, () => {
      const grow = (n: number): LKSolver => {
        const dims = { nx: n, ny: n, nz: n };
        const solver = new LKSolver({ ...base, ...selection, dims, center: domainCenter(dims) });
        expect(solver.relaxField().converged).toBe(true);
        // No growth has been measured yet, so no correction exists.
        const first = shellRange(solver);
        expect(first.low).toBe(base.sigmaInfinity);
        expect(first.high).toBe(base.sigmaInfinity);
        expect(volumeRate(solver)).toBe(0);
        solver.advanceSurface();
        for (let update = 2; update <= 60; update++) {
          expect(solver.step().relaxation.converged, `${n} update ${update}`).toBe(true);
        }
        expect(solver.tick).toBe(60);
        return solver;
      };
      const near = grow(28);
      const far = grow(40);
      const nearRange = shellRange(near);
      const farRange = shellRange(far);
      expect(nearRange.high).toBeLessThan(base.sigmaInfinity);
      expect(farRange.high).toBeLessThan(base.sigmaInfinity);
      expect(nearRange.low).toBeLessThan(farRange.low);
      expect(volumeRate(near)).toBeGreaterThan(0);
      expect(volumeRate(far)).toBeGreaterThan(0);
    }, 900_000);
  }
});

describe("decision 0065 suites — case 2: the [6,1] hole-fill gap in each mode (lk-hole-filling.test.ts:42-95)", () => {
  // experimentalHoleFilling stays unset: the unchanged rule, not decision 0056's option, which the
  // modes refuse.
  const n18 = { nx: 18, ny: 18, nz: 18 } as const;
  const index = (i: number, j: number, k: number): number => at(n18, i, j, k);
  const ring = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]].map(([di, dj]) =>
    index(9 + (di as number), 9 + (dj as number), 10));
  const gap = index(9, 9, 10);
  const fixture = {
    dims: n18,
    surfacePolicy: V6,
    farField: "monopole-matched",
    domain: "hexPrism",
    tempC: -5,
    sigmaInfinity: 0.00375,
    dxUm: 0.35,
    pressurePa: 101325,
    paramSet: "M1",
    rngSeed: 1,
    noiseEpsilon: 0,
    seedRadius: 2,
    seedThickness: 1,
    relaxTol: 1e-9,
    divTol: 1e-7,
    relaxMaxSweeps: 200000,
    testMode: true,
    testExtraSeedSites: ring,
  } as const;

  it("E: the gap fills in its own zero-time update, its deficit and count apart from the fill ledger", () => {
    const solver = new LKSolver({ ...fixture, steppingMode: "event" });
    expect(solver.experimentalHoleFilling).toBeUndefined();
    expect(solver.neighborCounts(gap)).toEqual([6, 1]);
    expect(solver.relaxField().converged).toBe(true);
    expect(solver.boundaryState(gap).alphaHKBoundary).toBe(1); // the rough-site law still acts
    const fillBefore = solver.f[gap] as number;
    expect(solver.advanceSurface()).toEqual({
      attachedNow: 1,
      maxKineticFillIncrement: 0,
      holeFillCount: 1,
      deltaTimeSeconds: 0,
      stalled: false,
      skippedUnconverged: false,
    });
    expect([...solver.lastAttached]).toEqual([gap]);
    expect(solver.a[gap]).toBe(1);
    expect(solver.holeFillDeficit).toBe(1 - fillBefore);
    expect(solver.holeFillCountTotal).toBe(1);
    expect(solver.fillLedger).toBe(0);
    expect(solver.saturationClippedFill).toBe(0);
    expect(solver.simTimeSeconds).toBe(0);
    expect(solver.modeRecord()).toMatchObject({ lastUpdateKind: "topology", zeroTimeTopologyUpdates: 1 });
    // Later updates keep the two apart: a step places kinetic fill and leaves the deficit and count
    // alone; a hole the growth makes is again filled in a zero-time update, which places no fill.
    let steps = 0;
    for (let update = 2; update <= 20 && steps < 2; update++) {
      expect(solver.relaxField().converged).toBe(true);
      const ledgerBefore = solver.fillLedger;
      const deficitBefore = solver.holeFillDeficit;
      const countBefore = solver.holeFillCountTotal;
      const fill = solver.f.slice();
      const report = solver.advanceSurface();
      const kind = solver.modeRecord().lastUpdateKind;
      if (kind === "step") {
        steps++;
        expect(report.holeFillCount, `update ${update}`).toBe(0);
        expect(solver.holeFillDeficit, `update ${update}`).toBe(deficitBefore);
        expect(solver.holeFillCountTotal, `update ${update}`).toBe(countBefore);
        expect(solver.fillLedger, `update ${update}`).toBeGreaterThan(ledgerBefore);
        continue;
      }
      expect(report.deltaTimeSeconds, `update ${update}`).toBe(0);
      expect(solver.fillLedger, `update ${update}`).toBe(ledgerBefore);
      expect(solver.holeFillCountTotal, `update ${update}`).toBe(countBefore + report.holeFillCount);
      // A hole fill's deficit is the filled cells' own 1 - f, in the order the rule fills them.
      let deficit = deficitBefore;
      if (report.holeFillCount > 0) {
        expect(kind, `update ${update}`).toBe("topology");
        for (const cell of solver.lastAttached) if ((fill[cell] as number) < 1) deficit += 1 - (fill[cell] as number);
      }
      expect(solver.holeFillDeficit, `update ${update}`).toBe(deficit);
    }
    expect(steps).toBe(2);
    expect(solver.fillLedger).toBeGreaterThan(0);
  });

  it("A: the gap fills as in the default, after its own kinetic fill, its deficit and count apart", () => {
    const solver = new LKSolver({ ...fixture, cflFill: 0.05, relaxationMode: "accelerated" });
    expect(solver.experimentalHoleFilling).toBeUndefined();
    expect(solver.neighborCounts(gap)).toEqual([6, 1]);
    expect(solver.relaxField().converged).toBe(true);
    expect(solver.modeRecord().lastRelaxationExtrapolations).toBeGreaterThan(0);
    let maxRate = 0;
    let sumRate = 0;
    let gapRate = 0;
    for (const cell of solver.boundaryCells()) {
      const state = solver.boundaryState(cell);
      const rate = state.alphaHKBoundary * solver.vKinMS * state.sigmaBoundary / solver.dxM;
      maxRate = Math.max(maxRate, rate);
      sumRate += rate;
      if (cell === gap) {
        gapRate = rate;
        expect(state.alphaHKBoundary).toBe(1);
      }
    }
    const expectedDt = 0.05 / maxRate;
    const step = solver.advanceSurface();
    expect(step.deltaTimeSeconds).toBe(expectedDt);
    expect(step.holeFillCount).toBe(1);
    expect(solver.fillLedger + solver.saturationClippedFill).toBeCloseTo(sumRate * expectedDt, 12);
    expect(solver.a[gap]).toBe(1);
    // The gap took its kinetic fill first, so its deficit is the rest of the cell.
    const gapFill = gapRate * expectedDt;
    expect(gapFill).toBeGreaterThan(0);
    expect(gapFill).toBeLessThan(1);
    expect(solver.holeFillDeficit).toBe(1 - gapFill);
    expect(solver.holeFillCountTotal).toBe(1);
  });
});

// ── Balance policy under v7 ─────────────────────────────────────────────────────────────────

type Opening = "none" | "pit" | "groove" | "groove2";
const blockDims: Dims = { nx: 27, ny: 27, nz: 27 };

/** lk-balance-policy.test.ts's bodies: the marked block, hex radius 7 and 15 layers, pit or groove. */
function blockSites(opening: Opening): number[] {
  const center = domainCenter(blockDims);
  return hexSeedSites(blockDims, 7, 15, center).filter((site) => {
    const [i, j, k] = coordsOf(blockDims, site);
    const dist = hexDistance(i - center[0], j - center[1]);
    const dk = k - center[2];
    if (opening === "pit" && dist <= 2 && dk >= 3) return false;
    if (opening === "groove" && dist >= 4 && dk === 0) return false;
    if (opening === "groove2" && dist >= 4 && (dk === 0 || dk === 1)) return false;
    return true;
  });
}

const balanceDev = { ...dev, surfacePolicy: BALANCE } as const;

function bodyOptions(opening: Opening): LKSolverOptions {
  if (opening === "none") return { ...balanceDev };
  return {
    ...balanceDev,
    dims: blockDims,
    center: domainCenter(blockDims),
    seedRadius: null,
    testExtraSeedSites: blockSites(opening),
  };
}

interface IdentityCensus {
  boundary: number;
  positiveCandidates: number;
  zeroCoefficient: number;
  prismPixels: number;
}

/**
 * Spec §4.4 test 8 at every boundary pixel of the accepted sweep whose input is `before`: the
 * pixel's candidate is the reflecting smoother of that input, the field holds the stored boundary
 * value, and the exchange equals the kinetic demand over the facet area, to rounding of the candidate.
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
  const census: IdentityCensus = { boundary: 0, positiveCandidates: 0, zeroCoefficient: 0, prismPixels: 0 };
  let exchange = 0;
  let minimum = Infinity;
  for (const cell of solver.boundaryCells()) {
    const [nT, nZ] = independentCounts(solver, cell);
    expect(solver.neighborCounts(cell)).toEqual([nT, nZ]);
    const area = independentArea(BALANCE, nT, nZ);
    const state = solver.balanceBoundaryState(cell);
    const label = `cell ${cell} [${nT}${nZ}]`;
    census.boundary++;
    if (nT === 2 && nZ === 0) census.prismPixels++;
    expect(state.sigmaCandidate === candidate[cell], label).toBe(true);
    expect(state.facetArea, label).toBe(area);
    expect(solver.sigma[cell] === state.sigmaBoundary, label).toBe(true);
    expect(state.alphaHKBoundary, label).toBeGreaterThanOrEqual(0);
    expect(state.alphaHKBoundary, label).toBeLessThanOrEqual(1);
    const local = (candidate[cell] as number) - state.sigmaBoundary;
    const demand = (3 / 14) * ratio * area * state.alphaHKBoundary * state.sigmaBoundary;
    expect(Math.abs(local - demand), label).toBeLessThanOrEqual(8 * Number.EPSILON * Math.abs(candidate[cell] as number));
    if ((candidate[cell] as number) > 0) {
      census.positiveCandidates++;
      expect(local, label).toBeGreaterThanOrEqual(0);
      expect(state.sigmaBoundary, label).toBeGreaterThan(0);
      expect(state.sigmaBoundary, label).toBeLessThanOrEqual(candidate[cell] as number);
      const facet = classifyFacet(nT, nZ, V6);
      const expected = expectedCoefficient(cell, facet, state.sigmaBoundary);
      if (expected === 0) expect(state.alphaHKBoundary, label).toBe(0);
      else {
        expect(Math.abs(state.alphaHKBoundary / expected - 1), label).toBeLessThanOrEqual(coefficientRelativeTolerance);
      }
    } else {
      expect(state.alphaHKBoundary, label).toBe(0);
      expect(state.sigmaBoundary === candidate[cell], label).toBe(true);
    }
    if (state.alphaHKBoundary === 0) {
      census.zeroCoefficient++;
      expect(state.sigmaBoundary === candidate[cell], label).toBe(true);
    }
    exchange += local;
    if (local < minimum) minimum = local;
  }
  expect(census.boundary).toBeGreaterThan(0);
  expect(report.surfaceExchangeDiagnostic as number).toBe(exchange);
  expect(report.minLocalSurfaceExchangeDiagnostic).toBe(minimum);
  return census;
}

describe("decision 0065 suites — case 2: the balance identity on the accepted final sweep under accelerated relaxation (lk-balance-policy.test.ts:294-432)", () => {
  // Each relaxation runs to the registered tolerances on the fixed-sigma shell, so its final sweep
  // follows extrapolated inputs; the identity is checked on that sweep, from its recorded input.
  // The original's mixed field is a start field only: a converged relaxation does not keep it.
  const constant = 0.37;
  for (const opening of ["none", "pit", "groove", "groove2"] as const) {
    const body = opening === "none" ? "canonical 19-site seed" : `block with a ${opening}`;
    const settings = [
      ["constant coefficient", { testAlphaOverride: () => constant }, () => constant, 0],
      [
        "production CAK_A1 at -5 C",
        { paramSet: "CAK_A1", tempC: -5 },
        (_cell: number, facet: FacetClass, sigmaBoundary: number) => alphaHK(facet, -5, sigmaBoundary, "CAK_A1"),
        1e-9,
      ],
      [
        "production M1 at -15 C",
        { paramSet: "M1", tempC: -15 },
        (_cell: number, facet: FacetClass, sigmaBoundary: number) => alphaHK(facet, -15, sigmaBoundary, "M1"),
        1e-9,
      ],
    ] as const;
    for (const [label, extra, coefficient, tolerance] of settings) {
      it(`${body}, ${label}`, () => {
        const solver = new LKSolver({ ...bodyOptions(opening), ...extra, relaxationMode: "accelerated" });
        const inputs = recordSweepInputs(solver);
        const report = solver.relaxField();
        expect(report.converged).toBe(true);
        expect(solver.modeRecord().lastRelaxationExtrapolations).toBeGreaterThan(0);
        const census = expectIdentity(solver, inputs[inputs.length - 1] as Float64Array, report, coefficient, tolerance);
        expect(census.positiveCandidates).toBe(census.boundary);
        expect(census.prismPixels).toBeGreaterThan(0);
        if (label !== "constant coefficient") expect(census.zeroCoefficient).toBeGreaterThan(0);
      }, 900_000);
    }

    it(`${body}, noise on: one multiplier in the boundary value and in the fill`, () => {
      const noiseEpsilon = 0.4;
      const solver = new LKSolver({
        ...bodyOptions(opening),
        noiseEpsilon,
        relaxationMode: "accelerated",
        testAlphaOverride: () => constant,
      });
      const boundaryAtStart = [...solver.boundaryCells()];
      const tick = solver.tick;
      const noisy = (cell: number): number =>
        constant * (1 - noiseEpsilon * randomBit(solver.rngSeed, cell, tick, STREAM_NOISE_ALPHA_HK));
      const inputs = recordSweepInputs(solver);
      const report = solver.relaxField();
      expect(report.converged).toBe(true);
      expect(solver.modeRecord().lastRelaxationExtrapolations).toBeGreaterThan(0);
      expectIdentity(solver, inputs[inputs.length - 1] as Float64Array, report, (cell) => noisy(cell), 4 * Number.EPSILON);
      const slowed = boundaryAtStart.filter((cell) => randomBit(solver.rngSeed, cell, tick, STREAM_NOISE_ALPHA_HK) === 1);
      expect(slowed.length).toBeGreaterThan(0);
      expect(slowed.length).toBeLessThan(boundaryAtStart.length);
      const states = new Map(boundaryAtStart.map((cell) => [cell, solver.balanceBoundaryState(cell)]));
      const fillBefore = solver.f.slice();
      const deltaTime = solver.advanceSurface().deltaTimeSeconds as number;
      expect(deltaTime).toBeGreaterThan(0);
      for (const cell of boundaryAtStart) {
        if (solver.a[cell] === 1) continue; // saturated or hole-filled this step
        const state = states.get(cell)!;
        const expectedRate = (state.facetArea * noisy(cell) * solver.vKinMS * state.sigmaBoundary) / solver.dxM;
        expect((solver.f[cell] as number) - (fillBefore[cell] as number)).toBeCloseTo(expectedRate * deltaTime, 14);
      }
    }, 900_000);
  }
});

describe("decision 0065 suites — case 2: the planar fixed points under accelerated relaxation (lk-balance-policy.test.ts:433-561)", () => {
  // A planar profile is a fixed point of the sweep at a facet interior. The one-sweep controls
  // accept that sweep, after which nothing is extrapolated, so the accelerated relaxation must hold
  // the planar law exactly as the plain one does.
  const coefficient = 0.3;
  const hexRadius = 6;
  const layers = 9;
  const half = (layers - 1) / 2;
  const dims: Dims = { nx: 27, ny: 27, nz: 27 };
  const center = domainCenter(dims);
  const [ic, jc, kc] = center;
  const sigmaSurface = 0.004;

  function plate(relaxationMode: "plain" | "accelerated"): LKSolver {
    return new LKSolver({
      ...balanceDev,
      farField: "reflecting",
      relaxTol: 1e9,
      relaxMaxSweeps: 1,
      dims,
      center,
      seedRadius: hexRadius,
      seedThickness: layers,
      relaxationMode,
      testAlphaOverride: () => coefficient,
    });
  }

  function profile(solver: LKSolver, spacing: number, rowsOut: number): number {
    return sigmaSurface * (1 + coefficient * spacing * (solver.dxM / solver.x0M) * rowsOut);
  }

  /** The same imposed field on an accelerated and a plain plate; the plain one is the comparison. */
  function plates(value: (solver: LKSolver, index: number) => number): [LKSolver, LKSolver] {
    const accelerated = plate("accelerated");
    const plain = plate("plain");
    for (const solver of [accelerated, plain]) {
      for (let index = 0; index < solver.sigma.length; index++) {
        if (solver.a[index] === 1 || solver.wall[index] === 1) continue;
        solver.sigma[index] = value(solver, index);
      }
    }
    return [accelerated, plain];
  }

  it("holds the basal profile fixed and moves the facet at alphaHK*v_kin*sigma_b", () => {
    const top = kc + half + 1;
    const [solver, plain] = plates((s, index) => {
      const [, , k] = coordsOf(dims, index);
      return k >= top ? profile(s, 1, k - top) : sigmaSurface;
    });
    const before = solver.sigma.slice();
    const interior = [...solver.boundaryCells()].filter((cell) => {
      const [i, j, k] = coordsOf(dims, cell);
      return k === top && hexDistance(i - ic, j - jc) <= hexRadius - 2;
    });
    expect(interior.length).toBeGreaterThan(30);
    for (const cell of interior) expect(independentCounts(solver, cell)).toEqual([0, 1]);
    const report = solver.relaxField();
    expect(report.converged).toBe(true);
    expect(solver.modeRecord().lastRelaxationExtrapolations).toBe(0);
    expect(plain.relaxField()).toEqual(report);
    expect(firstDifference(solver.sigma, plain.sigma)).toBe(-1);
    const ratio = solver.dxM / solver.x0M;
    const plane = dims.nx * dims.ny;
    for (const cell of interior) {
      const state = solver.balanceBoundaryState(cell);
      expect(state.facetArea).toBe(1);
      expect(state.sigmaBoundary / sigmaSurface).toBeCloseTo(1, 13);
      expect((solver.sigma[cell + plane] as number) / (before[cell + plane] as number)).toBeCloseTo(1, 13);
      expect(state.sigmaBoundary * (1 + coefficient * ratio) / (before[cell + plane] as number)).toBeCloseTo(1, 13);
    }
    const states = new Map(interior.map((cell) => [cell, solver.balanceBoundaryState(cell)]));
    const deltaTime = solver.advanceSurface().deltaTimeSeconds as number;
    for (const cell of interior) {
      const state = states.get(cell)!;
      const normalSpeed = ((solver.f[cell] as number) * solver.dxM) / deltaTime;
      expect(normalSpeed / (coefficient * solver.vKinMS * state.sigmaBoundary)).toBeCloseTo(1, 12);
    }
  });

  it("holds the prism profile fixed and moves the facet at alphaHK*v_kin*sigma_b", () => {
    const rowSpacing = Math.sqrt(3) / 2;
    const firstRow = hexRadius + 1;
    const [solver, plain] = plates((s, index) => {
      const [i] = coordsOf(dims, index);
      const di = i - ic;
      return di >= firstRow ? profile(s, rowSpacing, di - firstRow) : sigmaSurface;
    });
    const before = solver.sigma.slice();
    const interior = [...solver.boundaryCells()].filter((cell) => {
      const [i, j, k] = coordsOf(dims, cell);
      const dj = j - jc;
      return i - ic === firstRow && dj >= -hexRadius && dj <= -1 && Math.abs(k - kc) <= half - 1;
    });
    expect(interior.length).toBe(hexRadius * (layers - 2));
    for (const cell of interior) expect(independentCounts(solver, cell)).toEqual([2, 0]);
    const report = solver.relaxField();
    expect(report.converged).toBe(true);
    expect(solver.modeRecord().lastRelaxationExtrapolations).toBe(0);
    expect(plain.relaxField()).toEqual(report);
    expect(firstDifference(solver.sigma, plain.sigma)).toBe(-1);
    const ratio = solver.dxM / solver.x0M;
    for (const cell of interior) {
      const state = solver.balanceBoundaryState(cell);
      expect(state.facetArea).toBe(2 / Math.sqrt(3));
      expect(state.sigmaBoundary / sigmaSurface).toBeCloseTo(1, 13);
      const nextRow = cell + 1;
      expect((solver.sigma[nextRow] as number) / (before[nextRow] as number)).toBeCloseTo(1, 13);
      expect((state.sigmaBoundary * (1 + coefficient * rowSpacing * ratio)) / (before[nextRow] as number)).toBeCloseTo(1, 13);
      // Negative controls: the per-contact 4/3 and the unit area give other boundary values.
      for (const wrongArea of [4 / 3, 1]) {
        const wrong = state.sigmaCandidate / (1 + (3 / 14) * wrongArea * coefficient * ratio);
        expect(Math.abs(wrong / sigmaSurface - 1)).toBeGreaterThan(5e-3);
        expect(Math.abs(state.sigmaBoundary - wrong) / sigmaSurface).toBeGreaterThan(5e-3);
      }
    }
    const states = new Map(interior.map((cell) => [cell, solver.balanceBoundaryState(cell)]));
    const deltaTime = solver.advanceSurface().deltaTimeSeconds as number;
    for (const cell of interior) {
      const state = states.get(cell)!;
      const normalSpeed = ((solver.f[cell] as number) * rowSpacing * solver.dxM) / deltaTime;
      const surfaceLaw = coefficient * solver.vKinMS * state.sigmaBoundary;
      expect(normalSpeed / surfaceLaw).toBeCloseTo(1, 12);
      expect(Math.abs(normalSpeed / surfaceLaw - (4 / 3) * rowSpacing)).toBeGreaterThan(0.15);
      expect(Math.abs(normalSpeed / surfaceLaw - rowSpacing)).toBeGreaterThan(0.13);
    }
  });
});

describe("decision 0065 suites — case 2: the ledger with the facet area in the event mode (lk-balance-policy.test.ts:833-880)", () => {
  it("placed fill plus clipping equals the demand recomputed with the area, over every time-advancing update", () => {
    const { testMode: _testMode, ...options } = balanceDev;
    const solver = new LKSolver({ ...options, steppingMode: "event" });
    const dxM = dev.dxUm * 1e-6;
    const cellRate = (cell: number): number => {
      const [nT, nZ] = independentCounts(solver, cell);
      const facet = classifyFacet(nT, nZ, V6);
      const sigmaBoundary = Math.max(solver.sigma[cell] as number, 0);
      const velocity = alphaHK(facet, dev.tempC, sigmaBoundary, "CAK_A1") * solver.vKinMS * sigmaBoundary;
      return (independentArea(BALANCE, nT, nZ) * velocity) / dxM;
    };
    let timeAdvancing = 0;
    let sawPrismFill = false;
    let completions = 0;
    for (let update = 1; update <= 60; update++) {
      expect(solver.relaxField().converged).toBe(true);
      const boundary = [...solver.boundaryCells()];
      const rates = boundary.map(cellRate);
      const ledgerBefore = solver.fillLedger;
      const clippedBefore = solver.saturationClippedFill;
      const report = solver.advanceSurface();
      const fillStep = report.deltaTimeSeconds as number;
      const accounted = solver.fillLedger - ledgerBefore + (solver.saturationClippedFill - clippedBefore);
      if (solver.modeRecord().lastUpdateKind !== "step") {
        expect(fillStep, `update ${update}`).toBe(0);
        expect(accounted, `update ${update}`).toBe(0);
        continue;
      }
      timeAdvancing++;
      completions += report.attachedNow;
      const expectedDemand = rates.reduce((sum, rate) => sum + rate * fillStep, 0);
      expect(Math.abs(accounted / expectedDemand - 1), `update ${update}`).toBeLessThanOrEqual(1e-8);
      // Clipping is rounding only under the event step: at most 8 EPSILON per completion.
      expect(solver.saturationClippedFill - clippedBefore).toBeLessThanOrEqual(8 * Number.EPSILON * report.attachedNow);
      // Dropping the area would under-count every update that has a filling [20] pixel.
      const withoutArea = boundary.reduce((sum, cell, position) => {
        const [nT, nZ] = independentCounts(solver, cell);
        return sum + ((rates[position] as number) / independentArea(BALANCE, nT, nZ)) * fillStep;
      }, 0);
      if (Math.abs(withoutArea / expectedDemand - 1) > 1e-6) sawPrismFill = true;
    }
    expect(timeAdvancing).toBeGreaterThanOrEqual(40);
    expect(completions).toBeGreaterThan(0);
    expect(sawPrismFill).toBe(true);
    let partialFill = 0;
    for (let x = 0; x < solver.a.length; x++) if (solver.a[x] === 0) partialFill += solver.f[x] as number;
    expect(solver.fillLedger + solver.holeFillDeficit).toBeCloseTo(solver.attachedCount - 19 + partialFill, 6);
  }, 900_000);
});

describe("decision 0065 suites — case 2: the balance policy's refusals in each mode (lk-balance-policy.test.ts:884-1079)", () => {
  const n20 = { nx: 20, ny: 20, nz: 20 } as const;
  // lk-balance-policy.test.ts's production fixture, without its cflFill, which the event mode refuses.
  const production = {
    surfacePolicy: BALANCE,
    dims: n20,
    center: domainCenter(n20),
    tempC: -15,
    sigmaInfinity: 0.01,
    dxUm: 0.35,
    pressurePa: 101325,
    paramSet: "M1",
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
  const names = { E: "steppingMode event", A: "relaxationMode accelerated" } as const;

  for (const [mode, selection] of MODES) {
    it(`${mode}: both resume exports refuse by the mode's name, ahead of the policy's own refusal`, () => {
      const solver = new LKSolver({ ...production, ...selection });
      const tail = `refuses ${names[mode]}: no checkpoint format records a mode (decision 0065 item 4)`;
      expect(() => solver.resumeStateV3()).toThrow(`LK resume export ${tail}`);
      expect(() => solver.exportDiscoveryResumeState()).toThrow(`discovery resume export ${tail}`);
      // The control: the policy alone is refused by its own names, and v6 alone exports both.
      const balance = new LKSolver(production);
      expect(() => balance.resumeStateV3()).toThrow(/LK resume export requires aggregate-hv-g1h1-v6, got balance-hv-facet-v7/);
      expect(() => balance.exportDiscoveryResumeState()).toThrow(/discovery resume requires v6 monopole hexPrism/);
      const aggregate = new LKSolver({ ...production, surfacePolicy: V6 });
      expect(aggregate.resumeStateV3().surfacePolicy).toBe(V6);
      expect(aggregate.exportDiscoveryResumeState().surfacePolicy).toBe(V6);
    });

    it(`${mode}: each experimental option of decisions 0055 to 0059 is refused by name`, () => {
      const refusals: ReadonlyArray<readonly [string, Partial<LKSolverOptions>, string]> = [
        ["facet dips (0055)", { experimentalFacetDips: "prism-only" }, `${names[mode]} cannot combine with experimentalFacetDips (decision 0065 item 1)`],
        [
          "hole filling (0056, 0057)",
          { experimentalHoleFilling: "disabled" },
          `${names[mode]} cannot combine with experimentalHoleFilling disabled (decision 0065 item 1)`,
        ],
        ["basal width (0058)", { experimentalBasalWidthCells: 3 }, "experimentalBasalWidthCells requires M1 base metadata and aggregate-hv-g1h1-v6"],
        [
          "basal-width history (0059)",
          { experimentalBasalWidthCells: 3, experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds: 1 } },
          "experimentalBasalWidthCells requires M1 base metadata and aggregate-hv-g1h1-v6",
        ],
      ];
      for (const [label, option, message] of refusals) {
        expect(() => new LKSolver({ ...production, ...selection, ...option }), label).toThrow(message);
        // The control: v6 without a mode accepts the same option.
        expect(() => new LKSolver({ ...production, ...option, surfacePolicy: V6 }), label).not.toThrow();
      }
    });

    it(`${mode}: a timeline event is refused before any mutation, as the policy refuses it`, () => {
      const solver = new LKSolver({ ...production, ...selection });
      expect(solver.step().relaxation.converged).toBe(true);
      interface Internals {
        readonly mutationEpoch: number;
        readonly acceptedEnvironmentEventCount: number;
      }
      const internals = solver as unknown as Internals;
      const epoch = internals.mutationEpoch;
      const field = solver.sigma.slice();
      const fill = solver.f.slice();
      for (const environment of [{ tempC: -10, sigmaInfinity: 0.02 }, solver.timelineEnvironment()]) {
        expect(() => solver.applyTimelineEnvironment(environment)).toThrow(
          /balance-hv-facet-v7 supports constant environment only: timeline events under it need their own decision \(ADR 0064\)/,
        );
      }
      expect(internals.mutationEpoch).toBe(epoch);
      expect(internals.acceptedEnvironmentEventCount).toBe(0);
      expect(solver.cyclePhase()).toBe("boundary");
      expect(solver.tempC).toBe(-15);
      expect(solver.sigmaInfinity).toBe(0.01);
      expect(firstDifference(solver.sigma, field)).toBe(-1);
      expect(firstDifference(solver.f, fill)).toBe(-1);
      // The run goes on as if nothing had been asked.
      expect(solver.step().relaxation.converged).toBe(true);
    }, 900_000);

    it(`${mode}: keeps the test hooks behind the explicit opt-in`, () => {
      expect(() => new LKSolver({ ...production, ...selection, testAlphaOverride: () => 1 })).toThrow(/TEST-ONLY hook/);
      expect(() => new LKSolver({ ...production, ...selection, testExtraSeedSites: [0] })).toThrow(/TEST-ONLY hook/);
    });
  }
});

// Decision 0065 item 3, the opt-in event stepping, as the WP3 protocol registers it (docs/plans/
// phase10-two-month-program-nov30.md, "WP3 protocol", items 3 and 5, file lk-event-stepping.test.ts,
// cases 1 to 11, and three item 3 branches the item 10 step 2 author check found no case reached).
// Each update after an accepted relaxation is exactly one of (a) a zero-time topology update, (b) a
// monopole far-field update, or (c) a step to the next cell completion or an earlier decision 0059
// cutoff with (d) its completions; or a stall. Production CAK_A1 unless a case names a hook; cases
// 8 and 9 and the cutoff-landing branch use M1, which the width options require. Expected values
// are rebuilt outside the solver: the step and completions from the public cached pairs, the demand
// from the public field, raw counts and core's kinetics. Numerics verification only, no physical
// claim.

import { describe, expect, it } from "vitest";
import {
  alphaHK,
  classifyFacet,
  coordsOf,
  domainCenter,
  isD6hInvariantSet,
  symmetryError,
  type Dims,
} from "@vcc/core";
import { LKSolver, type LKUpdateKind, type SurfaceReport } from "@vcc/solver-cpu";

const V6 = "aggregate-hv-g1h1-v6";
const BALANCE = "balance-hv-facet-v7";
const n16 = { nx: 16, ny: 16, nz: 16 } as const;
const c16 = domainCenter(n16);
const n18 = { nx: 18, ny: 18, nz: 18 } as const;
const c18 = domainCenter(n18);

/**
 * The equivariance fixture of lk-solver.test.ts (16 cubed, -5 C, 0.025, CAK_A1) on the fixed-sigma
 * shell, which has no far-field update, in the event mode. No cflFill: the event mode refuses one.
 */
const seedDirichlet = {
  dims: n16,
  center: c16,
  tempC: -5,
  sigmaInfinity: 0.025,
  dxUm: 0.35,
  pressurePa: 101325,
  paramSet: "CAK_A1",
  relaxTol: 1e-8,
  divTol: 1e-6,
  relaxMaxSweeps: 200000,
  rngSeed: 1,
  noiseEpsilon: 0,
  domain: "hexPrism",
  farField: "dirichlet",
  seedRadius: 2,
  seedThickness: 1,
  steppingMode: "event",
} as const;

/** The same seed on a monopole-matched shell at -15 C and 0.01, under CAK_A1. */
const seedMonopole = {
  ...seedDirichlet,
  tempC: -15,
  sigmaInfinity: 0.01,
  farField: "monopole-matched",
} as const;

/** lk-basal-width.test.ts's controls (18 cubed, -5 C, 0.00375, M1) with the width option of 0058. */
const widthDirichlet = {
  ...seedDirichlet,
  surfacePolicy: V6,
  dims: n18,
  center: c18,
  sigmaInfinity: 0.00375,
  paramSet: "M1",
  relaxTol: 1e-9,
  divTol: 1e-7,
  experimentalBasalWidthCells: 3,
} as const;

/** The dev fixture of the default ledger test, lk-solver.test.ts:815-853, without its hook opt-in. */
const devLedger = {
  dims: { nx: 24, ny: 24, nz: 14 },
  tempC: -5,
  sigmaInfinity: 0.01,
  dxUm: 0.35,
  rngSeed: 1,
  relaxTol: 1e-8,
  steppingMode: "event",
} as const;

interface EventInternals {
  readonly volumeRateM3PerS: number;
  readonly boundaryAlphaHK: Float64Array;
  readonly boundarySigma: Float64Array;
  farFieldPreviousUsedRate: number;
  farFieldPreviousRateDifference: number;
}

function internals(solver: LKSolver): EventInternals {
  return solver as unknown as EventInternals;
}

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

/**
 * A boundary cell's fill rate from its public cached pair, formed with the solver's own operations
 * in its own order, so that the value is bitwise the one the update uses.
 */
function cachedRate(solver: LKSolver, cell: number): number {
  if (solver.surfacePolicy === BALANCE) {
    const state = solver.balanceBoundaryState(cell);
    const velocity = state.alphaHKBoundary * solver.vKinMS * state.sigmaBoundary;
    return (state.facetArea * velocity) / solver.dxM;
  }
  const state = solver.boundaryState(cell);
  return (state.alphaHKBoundary * solver.vKinMS * state.sigmaBoundary) / solver.dxM;
}

/** The boundary cells in the solver's order and their cached rates; the solver must be ready. */
function cachedRates(solver: LKSolver): { readonly cells: number[]; readonly rates: number[] } {
  const cells = [...solver.boundaryCells()];
  return { cells, rates: cells.map((cell) => cachedRate(solver, cell)) };
}

/** Item 3 (c)'s completion step, restated: one plus four EPSILON times the smallest quotient. */
function eventStep(cells: readonly number[], rates: readonly number[], fill: Float64Array): number {
  let smallest = Infinity;
  cells.forEach((cell, position) => {
    const rate = rates[position] as number;
    if (rate > 0) smallest = Math.min(smallest, (1 - (fill[cell] as number)) / rate);
  });
  return (1 + 4 * Number.EPSILON) * smallest;
}

interface PredictedFill {
  readonly completions: number[];
  /** One entry per completion: its clipping, 0 for a completion through f + raw rounding to 1. */
  readonly clips: number[];
  readonly fillLedger: number;
  readonly clipped: number;
  readonly fillAfter: Float64Array;
}

/** Item 3 (d), restated: the ledgers and fills a fill step must leave, in the solver's order. */
function predictFill(
  cells: readonly number[],
  rates: readonly number[],
  fill: Float64Array,
  fillLedger: number,
  clipped: number,
  fillStep: number,
): PredictedFill {
  const completions: number[] = [];
  const clips: number[] = [];
  const fillAfter = fill.slice();
  let ledger = fillLedger;
  let clipping = clipped;
  cells.forEach((cell, position) => {
    const before = fill[cell] as number;
    const raw = (rates[position] as number) * fillStep;
    const room = 1 - before;
    if (raw >= room) {
      ledger += room;
      clipping += raw - room;
      completions.push(cell);
      clips.push(raw - room);
      fillAfter[cell] = 1;
    } else if (before + raw === 1) {
      ledger += raw;
      completions.push(cell);
      clips.push(0);
      fillAfter[cell] = 1;
    } else {
      ledger += raw;
      fillAfter[cell] = before + raw;
    }
  });
  return { completions, clips, fillLedger: ledger, clipped: clipping, fillAfter };
}

/** The staged volume rate from cached rates in boundary order, as item 3 (b) and the default stage it. */
function stagedVolumeRate(solver: LKSolver, rates: readonly number[]): number {
  let rateSum = 0;
  for (const rate of rates) rateSum += rate;
  return rateSum * ((Math.sqrt(3) / 2) * solver.dxM * solver.dxM * solver.dxM);
}

/**
 * Item 3 (b)'s tested quantity, recomputed here: the largest difference over unattached shell cells
 * between the targets from the two rates, by the clamp's expression with each shell cell's distance
 * rebuilt from its own integer coordinates.
 */
function shellTargetDifference(solver: LKSolver, usedRate: number, stagedRate: number): number {
  const kinetic = 4 * Math.PI * solver.x0M * solver.vKinMS;
  let largest = 0;
  for (const cell of solver.dirichletCells) {
    if (solver.a[cell] === 1 || solver.wall[cell] === 1) continue;
    const [i, j, k] = coordsOf(solver.dims, cell);
    const di = i - solver.center[0];
    const dj = j - solver.center[1];
    const dk = k - solver.center[2];
    const radius = Math.sqrt(di * di + di * dj + dj * dj + dk * dk) * solver.dxM;
    const used = solver.sigmaInfinity - usedRate / kinetic / radius;
    const staged = solver.sigmaInfinity - stagedRate / kinetic / radius;
    largest = Math.max(largest, Math.abs(staged - used));
  }
  return largest;
}

/**
 * Everything an update may change, for the cases that require it unchanged. The mode record leaves
 * out its extrapolation wall time, which no case compares (item 5), as the suites file does.
 */
function snapshot(solver: LKSolver) {
  const { lastRelaxationExtrapolationMilliseconds: _extrapolationMilliseconds, ...record } = solver.modeRecord();
  return {
    a: solver.a.slice(),
    f: solver.f.slice(),
    sigma: solver.sigma.slice(),
    attachedCount: solver.attachedCount,
    lastAttached: [...solver.lastAttached],
    simTimeSeconds: solver.simTimeSeconds,
    tick: solver.tick,
    fillLedger: solver.fillLedger,
    saturationClippedFill: solver.saturationClippedFill,
    holeFillDeficit: solver.holeFillDeficit,
    holeFillCountTotal: solver.holeFillCountTotal,
    volumeRateM3PerS: internals(solver).volumeRateM3PerS,
    lastMaxFillVelocityMS: solver.lastMaxFillVelocityMS,
    record,
  };
}

function expectUnchanged(solver: LKSolver, before: ReturnType<typeof snapshot>, label: string): void {
  for (const field of ["a", "f", "sigma"] as const) {
    expect(firstDifference(solver[field], before[field]), `${label} ${field}`).toBe(-1);
  }
  const after = snapshot(solver);
  for (const key of [
    "attachedCount",
    "lastAttached",
    "simTimeSeconds",
    "tick",
    "fillLedger",
    "saturationClippedFill",
    "holeFillDeficit",
    "holeFillCountTotal",
    "volumeRateM3PerS",
    "lastMaxFillVelocityMS",
    "record",
  ] as const) {
    expect(after[key], `${label} ${key}`).toEqual(before[key]);
  }
}

const zeroTimeReport = (attachedNow: number, holeFillCount: number): SurfaceReport => ({
  attachedNow,
  maxKineticFillIncrement: 0,
  holeFillCount,
  deltaTimeSeconds: 0,
  stalled: false,
  skippedUnconverged: false,
});

describe("event stepping — case 1: a tied orbit completes together", () => {
  for (const surfacePolicy of [V6, BALANCE] as const) {
    it(`${surfacePolicy}: the first group on the canonical seed is a union of whole D6h orbits`, () => {
      const solver = new LKSolver({ ...seedDirichlet, surfacePolicy });
      expect(solver.attachedCount).toBe(19);
      expect(solver.relaxField().converged).toBe(true);
      const { cells, rates } = cachedRates(solver);
      const fill = solver.f.slice();
      const step = eventStep(cells, rates, fill);
      const predicted = predictFill(cells, rates, fill, solver.fillLedger, solver.saturationClippedFill, step);
      // The computed minimum is tied across more than one cell, and the tie is a union of orbits.
      const quotients = cells.map((cell, position) =>
        (rates[position] as number) > 0 ? (1 - (fill[cell] as number)) / (rates[position] as number) : Infinity);
      const minimum = Math.min(...quotients);
      const minimizers = cells.filter((_cell, position) => quotients[position] === minimum);
      expect(minimizers.length).toBeGreaterThan(1);
      expect(isD6hInvariantSet(minimizers, n16, c16)).toBe(true);

      const report = solver.advanceSurface();
      expect(solver.modeRecord().lastUpdateKind).toBe("step");
      expect(report.deltaTimeSeconds).toBe(step);
      expect(solver.simTimeSeconds).toBe(step);
      expect([...solver.lastAttached]).toEqual(predicted.completions);
      expect(solver.fillLedger).toBe(predicted.fillLedger);
      expect(solver.saturationClippedFill).toBe(predicted.clipped);
      for (const cell of minimizers) expect(solver.lastAttached).toContain(cell);
      // Every completion reached f = 1 and clipped at most 8 EPSILON.
      for (const cell of predicted.completions) {
        expect(solver.a[cell]).toBe(1);
        expect(solver.f[cell]).toBe(1);
      }
      expect(predicted.clips.length).toBe(predicted.completions.length);
      for (const clip of predicted.clips) {
        expect(clip).toBeGreaterThanOrEqual(0);
        expect(clip).toBeLessThanOrEqual(8 * Number.EPSILON);
      }

      // The first group (protocol reading R-i1): the step's cells and any zero-time update's cells
      // at the same time, up to the next update that advances time.
      const groupSeconds = solver.simTimeSeconds;
      const group = [...solver.lastAttached];
      let closed = false;
      for (let update = 0; update < 8 && !closed; update++) {
        expect(solver.relaxField().converged).toBe(true);
        solver.advanceSurface();
        closed = solver.modeRecord().lastUpdateKind === "step";
        if (!closed) {
          expect(solver.simTimeSeconds).toBe(groupSeconds);
          group.push(...solver.lastAttached);
        }
      }
      expect(closed).toBe(true);
      expect(isD6hInvariantSet(group, n16, c16)).toBe(true);
      expect(isD6hInvariantSet(solver.lastAttached, n16, c16)).toBe(true);
      expect(symmetryError(solver.a, n16, c16)).toBe(0);
    });
  }
});

describe("event stepping — case 2: a zero-rate unattached cell at f = 1 (lesson E4)", () => {
  // lk-resume.test.ts:475-503's construction: a zeroed field, one loose sweep, every rate zero.
  const zeroRate = {
    surfacePolicy: V6,
    dims: { nx: 12, ny: 12, nz: 9 },
    tempC: -5,
    sigmaInfinity: 0.01,
    dxUm: 0.35,
    pressurePa: 101_325,
    paramSet: "CAK_A1",
    relaxTol: 1e9,
    divTol: 1e308,
    relaxMaxSweeps: 1,
    rngSeed: 1,
    noiseEpsilon: 0,
    domain: "hexPrism",
    farField: "monopole-matched",
    seedRadius: 2,
    seedThickness: 1,
  } as const;

  function prepared(solver: LKSolver): number {
    const target = solver.boundaryCells().find((index) => solver.facetClassOf(index) === "inhibited");
    expect(target).not.toBeUndefined();
    const index = target as number;
    solver.sigma.fill(0);
    solver.f[index] = 1;
    expect(solver.relaxField().converged).toBe(true);
    for (const cell of solver.boundaryCells()) expect(cachedRate(solver, cell), `cell ${cell}`).toBe(0);
    return index;
  }

  it("attaches in a zero-time topology update with no fill and no deficit", () => {
    const solver = new LKSolver({ ...zeroRate, steppingMode: "event" });
    const index = prepared(solver);
    const report = solver.advanceSurface();
    expect(report).toEqual(zeroTimeReport(1, 0));
    expect([...solver.lastAttached]).toEqual([index]);
    expect(solver.a[index]).toBe(1);
    expect(solver.tick).toBe(1);
    expect(solver.simTimeSeconds).toBe(0);
    expect(solver.fillLedger).toBe(0);
    expect(solver.saturationClippedFill).toBe(0);
    expect(solver.holeFillDeficit).toBe(0);
    expect(solver.holeFillCountTotal).toBe(0);
    expect(solver.modeRecord()).toMatchObject({
      lastUpdateKind: "topology",
      lastUpdateFillStepSeconds: 0,
      lastUpdateShellTargetDifference: null,
      zeroTimeTopologyUpdates: 1,
      farFieldUpdates: 0,
    });
    // With the field zeroed again, every rate is zero and no cutoff lies ahead: the next update
    // stalls as today, and only tick advances.
    solver.sigma.fill(0);
    expect(solver.relaxField().converged).toBe(true);
    for (const cell of solver.boundaryCells()) expect(cachedRate(solver, cell), `cell ${cell}`).toBe(0);
    const before = snapshot(solver);
    expect(solver.advanceSurface()).toEqual({ ...zeroTimeReport(0, 0), stalled: true });
    expect(solver.modeRecord()).toMatchObject({
      lastUpdateKind: "stalled",
      lastUpdateFillStepSeconds: 0,
      lastUpdateShellTargetDifference: 0,
      zeroTimeTopologyUpdates: 1,
      farFieldUpdates: 0,
    });
    expect(solver.tick).toBe(2);
    expect(solver.simTimeSeconds).toBe(0);
    expect(firstDifference(solver.a, before.a)).toBe(-1);
    expect(firstDifference(solver.f, before.f)).toBe(-1);
    expect(solver.fillLedger).toBe(0);
  });

  it("the control: the default stepping stalls and keeps the cell unattached at f = 1", () => {
    const solver = new LKSolver(zeroRate);
    const index = prepared(solver);
    const report = solver.advanceSurface();
    expect(report.stalled).toBe(true);
    expect(solver.a[index]).toBe(0);
    expect(Object.is(solver.f[index], 1)).toBe(true);
    expect(solver.modeRecord().lastUpdateKind).toBe("fill-cfl");
  });
});

describe("event stepping — case 3: E4's rounding witness", () => {
  it("f = 1 - 2^-53 and a computed raw in [2^-54, 2^-53) complete through f + raw === 1, placing raw", () => {
    const solver = new LKSolver({ ...seedDirichlet, surfacePolicy: V6 });
    expect(solver.relaxField().converged).toBe(true);
    const { cells, rates } = cachedRates(solver);
    // The fastest cell sets the step; a slower witness then gains raw = rate * step, short of its
    // room of one ULP of 1 but enough for f + raw to round to 1.
    const fastestRate = Math.max(...rates);
    const fastest = cells[rates.indexOf(fastestRate)] as number;
    const ratios = rates.map((rate) => rate / fastestRate);
    let witnessPosition = -1;
    ratios.forEach((ratio, position) => {
      if (ratio > 0.5 && ratio < 0.95) {
        if (witnessPosition < 0 || Math.abs(ratio - 0.75) < Math.abs((ratios[witnessPosition] as number) - 0.75)) {
          witnessPosition = position;
        }
      }
    });
    expect(witnessPosition).toBeGreaterThanOrEqual(0);
    const witness = cells[witnessPosition] as number;
    const witnessRate = rates[witnessPosition] as number;
    const nearlyFull = 1 - 2 ** -53;
    solver.f[fastest] = nearlyFull;
    solver.f[witness] = nearlyFull;
    const fill = solver.f.slice();
    const step = eventStep(cells, rates, fill);
    const raw = witnessRate * step;
    // The case's preconditions, computed as the solver computes them.
    expect(raw).toBeGreaterThanOrEqual(2 ** -54);
    expect(raw).toBeLessThan(2 ** -53);
    expect(raw < 1 - nearlyFull).toBe(true);
    expect(nearlyFull + raw).toBe(1);
    const predicted = predictFill(cells, rates, fill, 0, 0, step);
    expect(predicted.completions.slice().sort((x, y) => x - y)).toEqual([fastest, witness].sort((x, y) => x - y));
    // Had the witness placed its room instead of raw, the ledger would differ.
    let roomPlacedLedger = 0;
    cells.forEach((cell, position) => {
      const cellRaw = (rates[position] as number) * step;
      const cellRoom = 1 - (fill[cell] as number);
      roomPlacedLedger += cell === witness || cellRaw >= cellRoom ? cellRoom : cellRaw;
    });

    const report = solver.advanceSurface();
    expect(solver.modeRecord().lastUpdateKind).toBe("step");
    expect(report.deltaTimeSeconds).toBe(step);
    expect([...solver.lastAttached]).toEqual(predicted.completions);
    expect(solver.a[witness]).toBe(1);
    expect(solver.f[witness]).toBe(1);
    expect(solver.fillLedger).toBe(predicted.fillLedger);
    expect(solver.fillLedger).not.toBe(roomPlacedLedger);
    // No clipping from the witness: all of it is the fastest cell's.
    const fastestClip = fastestRate * step - (1 - nearlyFull);
    expect(fastestClip).toBeGreaterThan(0);
    expect(solver.saturationClippedFill).toBe(fastestClip);
    expect(predicted.clips[predicted.completions.indexOf(witness)]).toBe(0);
  });
});

describe("event stepping — case 4: a two-level hole fill", () => {
  it("gives two consecutive zero-time updates at one simTimeSeconds, deficits and counts separate", () => {
    const [ic, jc, kc] = c16;
    const site = (di: number, dj: number): number => at(n16, ic + di, jc + dj, kc + 1);
    // Above the seed: five sites around the first gap, which sees four of them, while the second
    // gap, beside the first, sees three and qualifies only once the first attaches.
    const first = site(0, 0);
    const second = site(1, 0);
    const solver = new LKSolver({
      ...seedDirichlet,
      surfacePolicy: V6,
      testMode: true,
      testExtraSeedSites: [site(0, 1), site(1, -1), site(-1, 0), site(0, -1), site(1, 1)],
    });
    expect(independentCounts(solver, first)).toEqual([4, 1]);
    expect(independentCounts(solver, second)).toEqual([3, 1]);
    expect(solver.neighborCounts(first)).toEqual([4, 1]);
    expect(solver.neighborCounts(second)).toEqual([3, 1]);
    const qualifying = solver.boundaryCells().filter((cell) => {
      const [nT, nZ] = independentCounts(solver, cell);
      return nT >= 4 && nZ >= 1;
    });
    expect(qualifying).toEqual([first]);

    expect(solver.relaxField().converged).toBe(true);
    // Fills that today's deficit, 1 - f, makes visible; relaxation does not read them.
    solver.f[first] = 0.25;
    solver.f[second] = 0.5;
    expect(solver.advanceSurface()).toEqual(zeroTimeReport(1, 1));
    expect([...solver.lastAttached]).toEqual([first]);
    expect(solver.holeFillDeficit).toBe(0.75);
    expect(solver.holeFillCountTotal).toBe(1);
    expect(solver.neighborCounts(second)).toEqual([4, 1]);
    expect(solver.a[second]).toBe(0);

    expect(solver.relaxField().converged).toBe(true);
    expect(solver.advanceSurface()).toEqual(zeroTimeReport(1, 1));
    expect([...solver.lastAttached]).toEqual([second]);
    expect(solver.holeFillDeficit).toBe(1.25);
    expect(solver.holeFillCountTotal).toBe(2);
    // Both at one time, with no kinetic fill or clipping.
    expect(solver.simTimeSeconds).toBe(0);
    expect(solver.fillLedger).toBe(0);
    expect(solver.saturationClippedFill).toBe(0);
    expect(solver.tick).toBe(2);
    expect(solver.modeRecord()).toMatchObject({ lastUpdateKind: "topology", zeroTimeTopologyUpdates: 2 });

    // No third level: the next update advances time and fills no hole.
    expect(solver.relaxField().converged).toBe(true);
    const next = solver.advanceSurface();
    expect(solver.modeRecord().lastUpdateKind).toBe("step");
    expect(next.holeFillCount).toBe(0);
    expect(solver.simTimeSeconds).toBeGreaterThan(0);
    expect(solver.holeFillDeficit).toBe(1.25);
    expect(solver.holeFillCountTotal).toBe(2);
  });
});

describe("event stepping — case 5: the far-field rule fires, then settles", () => {
  for (const surfacePolicy of [V6, BALANCE] as const) {
    it(`${surfacePolicy}: far-field updates publish the staged rate, then the secant, until the shell settles`, () => {
      const solver = new LKSolver({ ...seedMonopole, surfacePolicy });
      let farField = 0;
      let sequenceStarts = 0;
      let inSequence = 0;
      // The last far-field update's pair since the run's start or the last time advance.
      let previous: { readonly used: number; readonly difference: number } | null = null;
      let steps = 0;
      for (let update = 1; update <= 16 && steps < 2; update++) {
        expect(solver.relaxField().converged).toBe(true);
        const { rates } = cachedRates(solver);
        const staged = stagedVolumeRate(solver, rates);
        const used = internals(solver).volumeRateM3PerS;
        const difference = shellTargetDifference(solver, used, staged);
        const before = snapshot(solver);
        const report = solver.advanceSurface();
        const record = solver.modeRecord();
        expect(record.lastUpdateShellTargetDifference, `update ${update}`).toBe(difference);
        if (difference > 1e-6 * solver.sigmaInfinity) {
          farField++;
          inSequence++;
          if (previous === null) sequenceStarts++;
          expect(inSequence).toBeLessThanOrEqual(7);
          expect(record.lastUpdateKind, `update ${update}`).toBe("far-field");
          expect(report).toEqual(zeroTimeReport(0, 0));
          for (const field of ["a", "f"] as const) {
            expect(firstDifference(solver[field], before[field]), `update ${update} ${field}`).toBe(-1);
          }
          expect(solver.simTimeSeconds).toBe(before.simTimeSeconds);
          expect(solver.fillLedger).toBe(before.fillLedger);
          expect(solver.saturationClippedFill).toBe(before.saturationClippedFill);
          // The staged rate at the first such update, then the secant step on the last two.
          let expected = staged;
          if (previous !== null) {
            const rateDifference = staged - used;
            const denominator = rateDifference - previous.difference;
            if (denominator !== 0) {
              const secant = used - rateDifference * (used - previous.used) / denominator;
              if (Number.isFinite(secant) && secant >= 0) expected = secant;
            }
          }
          expect(internals(solver).volumeRateM3PerS, `update ${update}`).toBe(expected);
          previous = { used, difference: staged - used };
        } else {
          // Settled: the two targets differ by at most 1e-6 of sigmaInfinity, and a step follows,
          // publishing its staged rate. Its time advance starts a new far-field sequence, whose
          // first update must publish the staged rate again, not a secant on stale pairs.
          expect(record.lastUpdateKind, `update ${update}`).toBe("step");
          expect(inSequence).toBeGreaterThanOrEqual(1);
          expect(report.deltaTimeSeconds as number).toBeGreaterThan(0);
          expect(internals(solver).volumeRateM3PerS).toBe(staged);
          steps++;
          inSequence = 0;
          previous = null;
        }
      }
      // It fired, settled within the seven allowed, and did so again after the first step.
      expect(steps).toBe(2);
      expect(sequenceStarts).toBe(2);
      expect(solver.modeRecord().farFieldUpdates).toBe(farField);
      expect(solver.modeRecord().lastUpdateKind).toBe("step");
      expect(solver.modeRecord().lastUpdateShellTargetDifference as number).toBeLessThanOrEqual(
        1e-6 * solver.sigmaInfinity,
      );
    });
  }

  it("the secant falls back to the staged rate on a zero denominator", () => {
    const control = new LKSolver({ ...seedMonopole, surfacePolicy: V6 });
    const forced = new LKSolver({ ...seedMonopole, surfacePolicy: V6 });
    for (const solver of [control, forced]) {
      expect(solver.relaxField().converged).toBe(true);
      solver.advanceSurface();
      expect(solver.modeRecord().lastUpdateKind).toBe("far-field");
      expect(solver.relaxField().converged).toBe(true);
    }
    // The second far-field update's pair, rebuilt outside the solver. The first used rate was 0, so
    // its pair was (0, its staged rate), and that staged rate is what the second relaxation used.
    const { rates } = cachedRates(forced);
    const staged = stagedVolumeRate(forced, rates);
    const used = internals(forced).volumeRateM3PerS;
    expect(internals(control).volumeRateM3PerS).toBe(used);
    expect(shellTargetDifference(forced, used, staged)).toBeGreaterThan(1e-6 * forced.sigmaInfinity);
    const rateDifference = staged - used;
    const secant = used - rateDifference * (used - 0) / (rateDifference - used);
    expect(Number.isFinite(secant) && secant >= 0).toBe(true);
    expect(secant).not.toBe(staged);
    // Write the stored difference through a cast, as existing tests reach private state, so that the
    // secant's denominator is exactly zero; no public input can set two differences bitwise equal.
    internals(forced).farFieldPreviousRateDifference = rateDifference;
    control.advanceSurface();
    forced.advanceSurface();
    for (const solver of [control, forced]) {
      expect(solver.modeRecord().lastUpdateKind).toBe("far-field");
      expect(solver.modeRecord().farFieldUpdates).toBe(2);
    }
    expect(internals(control).volumeRateM3PerS).toBe(secant);
    expect(internals(forced).volumeRateM3PerS).toBe(staged);
  });
});

describe("event stepping — case 6: the far-field rule fails by name", () => {
  it("a coefficient switched between 1 and 0.5 after every update fails the eighth far-field update", () => {
    let coefficient = 1;
    const solver = new LKSolver({
      ...seedMonopole,
      surfacePolicy: V6,
      testMode: true,
      testAlphaOverride: () => coefficient,
    });
    for (let update = 1; update <= 7; update++) {
      expect(solver.relaxField().converged).toBe(true);
      solver.advanceSurface();
      expect(solver.modeRecord().lastUpdateKind, `update ${update}`).toBe("far-field");
      expect(solver.modeRecord().farFieldUpdates).toBe(update);
      coefficient = coefficient === 1 ? 0.5 : 1;
    }
    expect(solver.relaxField().converged).toBe(true);
    const { rates } = cachedRates(solver);
    const used = internals(solver).volumeRateM3PerS;
    expect(shellTargetDifference(solver, used, stagedVolumeRate(solver, rates))).toBeGreaterThan(
      1e-6 * solver.sigmaInfinity,
    );
    const before = snapshot(solver);
    expect(() => solver.advanceSurface()).toThrow(
      /^event stepping far-field update 8 without an attachment or time advance fails the run: the monopole shell did not settle within 7 /,
    );
    // Nothing published: rate, record, fields, time, ledgers and tick are those of the seventh.
    expectUnchanged(solver, before, "after the eighth");
    expect(solver.tick).toBe(7);
    expect(solver.modeRecord().farFieldUpdates).toBe(7);
    expect(solver.cyclePhase()).toBe("incomplete");
    // The run stays failed: relaxing again does not reopen the sequence.
    expect(solver.relaxField().converged).toBe(true);
    expect(() => solver.advanceSurface()).toThrow(/^event stepping far-field update 8 /);

    // The control: the same run with the coefficient held at 1 settles before its eighth update.
    const held = new LKSolver({ ...seedMonopole, surfacePolicy: V6, testMode: true, testAlphaOverride: () => 1 });
    let kind: LKUpdateKind | null = null;
    for (let update = 1; update <= 8 && kind !== "step"; update++) {
      expect(held.relaxField().converged).toBe(true);
      held.advanceSurface();
      kind = held.modeRecord().lastUpdateKind;
    }
    expect(kind).toBe("step");
    expect(held.modeRecord().farFieldUpdates).toBeGreaterThanOrEqual(1);
    expect(held.modeRecord().farFieldUpdates).toBeLessThanOrEqual(7);
  });
});

describe("event stepping — case 7: a non-finite or too-small step fails by name before any fill", () => {
  const cases = [
    {
      label: "a lone subnormal rate overflows the quotient",
      rate: 1e-310,
      fill: 0,
      message: /^event stepping completion step Infinity s is not finite \(smallest \(1 - f\)\/rate Infinity s\); no fill was placed/,
    },
    {
      label: "a rate near 1e298 with 1 - f = 2^-53 makes the quotient subnormal",
      rate: 1e298,
      fill: 1 - 2 ** -53,
      message: /^event stepping completion step \S+ s is not above 2\^53 times Number\.MIN_VALUE; no fill was placed/,
    },
  ] as const;

  for (const { label, rate, fill, message } of cases) {
    it(label, () => {
      const solver = new LKSolver({ ...seedDirichlet, surfacePolicy: V6 });
      expect(solver.relaxField().converged).toBe(true);
      const cell = solver.boundaryCells()[0] as number;
      solver.f[cell] = fill;
      // The cached pair written through a cast: every coefficient 0 but this cell's, whose value
      // gives it the named rate.
      const cached = internals(solver);
      for (const other of solver.boundaryCells()) cached.boundaryAlphaHK[other] = 0;
      cached.boundaryAlphaHK[cell] = 1;
      cached.boundarySigma[cell] = (rate * solver.dxM) / solver.vKinMS;
      const { rates } = cachedRates(solver);
      expect(rates.filter((value) => value > 0)).toHaveLength(1);
      const written = cachedRate(solver, cell);
      const quotient = (1 - solver.f[cell]) / written;
      if (fill === 0) {
        expect(written).toBeGreaterThan(0);
        expect(written).toBeLessThan(2 ** -1022);
        expect(quotient).toBe(Infinity);
      } else {
        expect(written).toBeGreaterThan(1e297);
        expect(written).toBeLessThan(1e299);
        expect(quotient).toBeGreaterThan(0);
        expect(quotient).toBeLessThan(2 ** -1022);
      }
      const before = snapshot(solver);
      expect(() => solver.advanceSurface()).toThrow(message);
      expectUnchanged(solver, before, label);
      expect(solver.cyclePhase()).toBe("incomplete");

      // The control: a relaxation from the incomplete state rewrites the cached pairs from the
      // field, and the update that follows is an ordinary step.
      expect(solver.relaxField().converged).toBe(true);
      expect(solver.advanceSurface().deltaTimeSeconds as number).toBeGreaterThan(0);
      expect(solver.modeRecord().lastUpdateKind).toBe("step");
    });
  }
});

describe("event stepping — case 8: a cutoff reached by rounding", () => {
  it("one ULP below the cutoff, a step between half that ULP and one ULP lands on it and fills for the step", () => {
    // A probe under the width option alone has the same kinetics before any cutoff. Its fastest
    // cell, at f = 1 - 2^-53, sets a step whose binade fixes the cutoff's ULP.
    const room = 2 ** -53;
    const probe = new LKSolver(widthDirichlet);
    expect(probe.relaxField().converged).toBe(true);
    const probeRates = cachedRates(probe);
    const fastestRate = Math.max(...probeRates.rates);
    const fastestPosition = probeRates.rates.indexOf(fastestRate);
    const step = (1 + 4 * Number.EPSILON) * (room / fastestRate);
    let exponent = Math.floor(Math.log2(step));
    while (2 ** exponent > step) exponent--;
    while (2 ** (exponent + 1) <= step) exponent++;
    const ulp = 2 ** (exponent + 1);
    expect(step).toBeGreaterThan(ulp / 2);
    expect(step).toBeLessThan(ulp);
    // The middle of the binade whose spacing is that ULP, and the value one ULP below it.
    const cutoffSeconds = 1.5 * ulp * 2 ** 52;
    const before = cutoffSeconds - ulp;
    expect(cutoffSeconds - before).toBe(ulp);
    expect(before + step).toBe(cutoffSeconds);

    const solver = new LKSolver({
      ...widthDirichlet,
      experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds },
    });
    expect(solver.relaxField().converged).toBe(true);
    const { cells, rates } = cachedRates(solver);
    expect(cells).toEqual(probeRates.cells);
    expect(rates).toEqual(probeRates.rates);
    expect(cells.some((cell) => solver.boundaryState(cell).basalWidthSelected === true)).toBe(true);
    const fastest = cells[fastestPosition] as number;
    solver.f[fastest] = 1 - room;
    solver.simTimeSeconds = before;
    const fill = solver.f.slice();
    expect(eventStep(cells, rates, fill)).toBe(step);
    const predicted = predictFill(cells, rates, fill, solver.fillLedger, solver.saturationClippedFill, step);

    const report = solver.advanceSurface();
    // Time is the cutoff exactly; the fill used the step, which deltaTimeSeconds reports.
    expect(solver.simTimeSeconds).toBe(cutoffSeconds);
    expect(solver.simTimeSeconds - before).toBe(ulp);
    expect(report.deltaTimeSeconds).toBe(step);
    expect(report.deltaTimeSeconds).not.toBe(ulp);
    expect(solver.modeRecord()).toMatchObject({ lastUpdateKind: "step", lastUpdateFillStepSeconds: step });
    expect([...solver.lastAttached]).toEqual(predicted.completions);
    expect(solver.lastAttached).toContain(fastest);
    expect(solver.fillLedger).toBe(predicted.fillLedger);
    expect(solver.saturationClippedFill).toBe(predicted.clipped);
    expect(firstDifference(solver.f, predicted.fillAfter)).toBe(-1);
    expect(solver.basalWidthHistoryActive()).toBe(false);
  });
});

describe("event stepping — case 9: a width-history run switching exactly at its cutoff", () => {
  it("an early-only run lands on its cutoff, fills that update with the pre-switch pair, then relaxes with the window off", () => {
    const widthMonopole = { ...widthDirichlet, farField: "monopole-matched" } as const;
    // The same run under the width option alone, up to its first completion.
    const alone = new LKSolver(widthMonopole);
    const aloneReports: SurfaceReport[] = [];
    let firstCompletionSeconds = 0;
    for (let update = 1; update <= 10 && firstCompletionSeconds === 0; update++) {
      expect(alone.relaxField().converged).toBe(true);
      const report = alone.advanceSurface();
      aloneReports.push(report);
      if (report.attachedNow > 0) firstCompletionSeconds = alone.simTimeSeconds;
    }
    expect(firstCompletionSeconds).toBeGreaterThan(0);
    const cutoffSeconds = firstCompletionSeconds / 2;
    const solver = new LKSolver({
      ...widthMonopole,
      experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds },
    });
    // Identical kinetics before the cutoff: the zero-time updates repeat the other run's bit for bit.
    for (const expected of aloneReports.slice(0, -1)) {
      expect(solver.relaxField().converged).toBe(true);
      expect(solver.advanceSurface()).toEqual(expected);
      expect(solver.simTimeSeconds).toBe(0);
    }
    expect(solver.basalWidthHistoryActive()).toBe(true);
    expect(solver.relaxField().converged).toBe(true);
    const { cells, rates } = cachedRates(solver);
    const selected = cells.filter((cell) => solver.boundaryState(cell).basalWidthSelected === true);
    expect(selected.length).toBeGreaterThan(0);
    expect(selected.some((cell) => cachedRate(solver, cell) > 0)).toBe(true);
    const fill = solver.f.slice();
    // The step to the first completion would be firstCompletionSeconds; the landing fills for the
    // smaller time to the cutoff, with the pre-switch pairs read above.
    expect(eventStep(cells, rates, fill)).toBe(firstCompletionSeconds);
    const predicted = predictFill(cells, rates, fill, solver.fillLedger, solver.saturationClippedFill, cutoffSeconds);
    expect(predicted.completions).toEqual([]);

    const report = solver.advanceSurface();
    expect(solver.simTimeSeconds).toBe(cutoffSeconds);
    expect(report.deltaTimeSeconds).toBe(cutoffSeconds);
    expect(report.attachedNow).toBe(0);
    expect(solver.modeRecord()).toMatchObject({ lastUpdateKind: "step", lastUpdateFillStepSeconds: cutoffSeconds });
    expect(solver.fillLedger).toBe(predicted.fillLedger);
    expect(firstDifference(solver.f, predicted.fillAfter)).toBe(-1);

    // The next relaxation has the window off: no basal cell is selected, the formerly selected ones
    // included, though their widths still qualify.
    expect(solver.basalWidthHistoryActive()).toBe(false);
    expect(solver.relaxField().converged).toBe(true);
    let basal = 0;
    for (const cell of solver.boundaryCells()) {
      if (solver.facetClassOf(cell) !== "basal") continue;
      basal++;
      expect(solver.boundaryState(cell).basalWidthSelected, `cell ${cell}`).toBe(false);
    }
    expect(basal).toBeGreaterThan(0);
    const after = selected.map((cell) => solver.boundaryState(cell).basalWidthCells as number);
    expect(after.some((widthCells) => widthCells <= 3)).toBe(true);
  });
});

describe("event stepping — case 10: the ledger identity, recomputed outside the solver", () => {
  for (const surfacePolicy of [V6, BALANCE] as const) {
    it(`${surfacePolicy}: placed fill plus clipping equals the summed demand over 60 updates`, () => {
      const solver = new LKSolver({ ...devLedger, surfacePolicy });
      const dxM = devLedger.dxUm * 1e-6;
      /** Demand rate from the public field, independently counted neighbours and core's kinetics. */
      const demandRate = (cell: number): number => {
        const [nT, nZ] = independentCounts(solver, cell);
        const facet = classifyFacet(nT, nZ, surfacePolicy);
        const sigmaBoundary = Math.max(solver.sigma[cell] as number, 0);
        const velocity = alphaHK(facet, devLedger.tempC, sigmaBoundary, "CAK_A1") * solver.vKinMS * sigmaBoundary;
        // Under the balance policy, the facet area written out here: 2/sqrt(3) on [20], else 1.
        const area = surfacePolicy === BALANCE && nT === 2 && nZ === 0 ? 2 / Math.sqrt(3) : 1;
        return (area * velocity) / dxM;
      };
      let timeAdvancing = 0;
      let saturating = 0;
      let holeFills = 0;
      for (let update = 1; update <= 60; update++) {
        expect(solver.relaxField().converged).toBe(true);
        const cells = [...solver.boundaryCells()];
        const demand = cells.map(demandRate);
        const exact = cells.map((cell) => cachedRate(solver, cell));
        const fill = solver.f.slice();
        const ledgerBefore = solver.fillLedger;
        const clippedBefore = solver.saturationClippedFill;
        const deficitBefore = solver.holeFillDeficit;
        const report = solver.advanceSurface();
        const kind = solver.modeRecord().lastUpdateKind;
        const fillStep = report.deltaTimeSeconds as number;
        const accounted = solver.fillLedger - ledgerBefore + (solver.saturationClippedFill - clippedBefore);
        if (kind === "step") {
          timeAdvancing++;
          const expectedDemand = demand.reduce((sum, rate) => sum + rate * fillStep, 0);
          expect(Math.abs(accounted / expectedDemand - 1), `update ${update}`).toBeLessThanOrEqual(1e-8);
          // The same update rebuilt exactly from the cached pairs: completions, ledgers and every
          // completion's clipping, at most 8 EPSILON.
          const predicted = predictFill(cells, exact, fill, ledgerBefore, clippedBefore, fillStep);
          expect([...solver.lastAttached], `update ${update}`).toEqual(predicted.completions);
          expect(solver.fillLedger, `update ${update}`).toBe(predicted.fillLedger);
          expect(solver.saturationClippedFill, `update ${update}`).toBe(predicted.clipped);
          for (const clip of predicted.clips) expect(clip, `update ${update}`).toBeLessThanOrEqual(8 * Number.EPSILON);
          if (solver.saturationClippedFill > clippedBefore) saturating++;
          expect(solver.holeFillDeficit).toBe(deficitBefore);
          expect(report.holeFillCount).toBe(0);
        } else {
          // A zero-time update places no kinetic fill and clips nothing.
          expect(fillStep).toBe(0);
          expect(accounted).toBe(0);
        }
        if (report.holeFillCount > 0) {
          expect(kind).toBe("topology");
          holeFills += report.holeFillCount;
          // The deficit is the hole-filled cells' own 1 - f, kept apart from the fill ledger.
          let deficit = deficitBefore;
          for (const cell of solver.lastAttached) if ((fill[cell] as number) < 1) deficit += 1 - (fill[cell] as number);
          expect(solver.holeFillDeficit).toBe(deficit);
        }
      }
      expect(timeAdvancing).toBeGreaterThanOrEqual(40);
      expect(saturating).toBeGreaterThan(0);
      expect(holeFills).toBeGreaterThan(0);
      // Every non-seed attached cell reached f = 1 through ledgered fill or the hole-fill deficit.
      let partialFill = 0;
      for (let x = 0; x < solver.a.length; x++) if (solver.a[x] === 0) partialFill += solver.f[x] as number;
      expect(solver.fillLedger + solver.holeFillDeficit).toBeCloseTo(solver.attachedCount - 19 + partialFill, 6);
      expect(symmetryError(solver.a, solver.dims, solver.center)).toBe(0);
    });
  }
});

describe("event stepping — case 11: order and counts", () => {
  it("(a) before (b) before (c); tick counts every update; each count equals its kind's updates", () => {
    const solver = new LKSolver({ ...seedMonopole, surfacePolicy: V6 });
    const counts: Record<LKUpdateKind, number> = { "fill-cfl": 0, topology: 0, "far-field": 0, step: 0, stalled: 0 };
    let topologyOverFarField = false;
    let farFieldOverStep = false;
    const updates = 30;
    for (let update = 1; update <= updates; update++) {
      expect(solver.relaxField().converged).toBe(true);
      if (update === 1) {
        // A basal cell set to f = 1 where (b) would also fire and positive rates exist.
        const cell = solver.boundaryCells().find((index) => solver.facetClassOf(index) === "basal");
        expect(cell).not.toBeUndefined();
        solver.f[cell as number] = 1;
      }
      const { cells, rates } = cachedRates(solver);
      const used = internals(solver).volumeRateM3PerS;
      const staged = stagedVolumeRate(solver, rates);
      const farFieldWouldFire = shellTargetDifference(solver, used, staged) > 1e-6 * solver.sigmaInfinity;
      const positiveRate = rates.some((rate) => rate > 0);
      const topologyWouldAct = cells.some((cell) => {
        const [nT, nZ] = independentCounts(solver, cell);
        return solver.f[cell] === 1 || (nT >= 4 && nZ >= 1);
      });
      const before = snapshot(solver);
      const report = solver.advanceSurface();
      const record = solver.modeRecord();
      const kind = record.lastUpdateKind as LKUpdateKind;
      counts[kind]++;
      expect(solver.tick, `update ${update}`).toBe(before.tick + 1);
      // The record's order: (a), then (b), then (c) or a stall.
      if (topologyWouldAct) expect(kind, `update ${update}`).toBe("topology");
      else if (farFieldWouldFire) expect(kind, `update ${update}`).toBe("far-field");
      else expect(kind, `update ${update}`).toBe(positiveRate ? "step" : "stalled");
      if (kind === "topology" && farFieldWouldFire && positiveRate) topologyOverFarField = true;
      if (kind === "far-field" && positiveRate) farFieldOverStep = true;
      // Each kind's report and record.
      if (kind === "step") {
        expect(report.deltaTimeSeconds as number).toBeGreaterThan(0);
        expect(solver.simTimeSeconds).toBeGreaterThan(before.simTimeSeconds);
        expect(record.lastUpdateFillStepSeconds).toBe(report.deltaTimeSeconds);
      } else {
        expect(report.deltaTimeSeconds).toBe(0);
        expect(record.lastUpdateFillStepSeconds).toBe(0);
        expect(solver.simTimeSeconds).toBe(before.simTimeSeconds);
        expect(solver.fillLedger).toBe(before.fillLedger);
        expect(report.attachedNow > 0).toBe(kind === "topology");
      }
      expect(record.lastUpdateShellTargetDifference === null).toBe(kind === "topology");
      expect(report.stalled).toBe(kind === "stalled");
      // Every update publishes its staged volume rate as the default does, except a far-field
      // update, which publishes the rate it selects (case 5); a topology update so leaves the
      // pre-attachment field's rate. The fill-velocity diagnostic is published by every update.
      if (kind !== "far-field") expect(internals(solver).volumeRateM3PerS, `update ${update}`).toBe(staged);
      expect(solver.lastMaxFillVelocityMS, `update ${update}`).toBe(Math.max(0, ...rates) * solver.dxM);
    }
    expect(topologyOverFarField).toBe(true);
    expect(farFieldOverStep).toBe(true);
    expect(counts.step).toBeGreaterThan(0);
    expect(counts["fill-cfl"]).toBe(0);
    expect(solver.tick).toBe(updates);
    expect(counts.topology + counts["far-field"] + counts.step + counts.stalled).toBe(updates);
    expect(solver.modeRecord().zeroTimeTopologyUpdates).toBe(counts.topology);
    expect(solver.modeRecord().farFieldUpdates).toBe(counts["far-field"]);
  });
});

// Three branches of item 3 that the cases above do not reach, added after the item 10 step 2
// author check (its scratch probe, 21 of 21 checks): (c) with no positive rate and a cutoff ahead,
// (b)'s sequence reset at an attachment, and (b)'s staged-rate fallback for a negative or
// non-finite secant. Beyond item 5's list, which a file may extend.

describe("event stepping — (c) with no positive rate lands on a cutoff ahead, then stalls", () => {
  it("fills for the time to the cutoff, lands on it exactly as a step with nothing placed, and the next update stalls", () => {
    const cutoffSeconds = 1e-3;
    // Case 2's construction (a zeroed field, one loose sweep, every rate zero) under the width options.
    const solver = new LKSolver({
      ...widthDirichlet,
      relaxTol: 1e9,
      divTol: 1e308,
      relaxMaxSweeps: 1,
      experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds },
    });
    solver.sigma.fill(0);
    expect(solver.relaxField().converged).toBe(true);
    const { cells, rates } = cachedRates(solver);
    expect(cells.length).toBeGreaterThan(0);
    for (const [position, rate] of rates.entries()) expect(rate, `cell ${cells[position]}`).toBe(0);
    const fill = solver.f.slice();
    const report = solver.advanceSurface();
    expect(report).toEqual({ ...zeroTimeReport(0, 0), deltaTimeSeconds: cutoffSeconds });
    expect(solver.modeRecord()).toMatchObject({ lastUpdateKind: "step", lastUpdateFillStepSeconds: cutoffSeconds });
    expect(solver.simTimeSeconds).toBe(cutoffSeconds);
    expect(firstDifference(solver.f, fill)).toBe(-1);
    expect(solver.fillLedger).toBe(0);
    expect(solver.basalWidthHistoryActive()).toBe(false);
    // No positive rate and no cutoff ahead: a stall, with only tick advancing.
    solver.sigma.fill(0);
    expect(solver.relaxField().converged).toBe(true);
    expect(solver.advanceSurface()).toEqual({ ...zeroTimeReport(0, 0), stalled: true });
    expect(solver.modeRecord().lastUpdateKind).toBe("stalled");
    expect(solver.simTimeSeconds).toBe(cutoffSeconds);
    expect(solver.tick).toBe(2);
  });
});

describe("event stepping — (b)'s sequence and its secant fallbacks", () => {
  it("an attachment resets the sequence: the next far-field update publishes the staged rate, not a stale secant", () => {
    const solver = new LKSolver({ ...seedMonopole, surfacePolicy: V6 });
    expect(solver.relaxField().converged).toBe(true);
    solver.advanceSurface();
    expect(solver.modeRecord().lastUpdateKind).toBe("far-field");
    // That update's pair: the first relaxation used rate 0, and its staged rate is now published.
    const firstPairDifference = internals(solver).volumeRateM3PerS - 0;
    expect(solver.relaxField().converged).toBe(true);
    const cell = solver.boundaryCells().find((index) => solver.facetClassOf(index) === "basal");
    expect(cell).not.toBeUndefined();
    solver.f[cell as number] = 1;
    solver.advanceSurface();
    expect(solver.modeRecord().lastUpdateKind).toBe("topology");
    expect(solver.relaxField().converged).toBe(true);
    const staged = stagedVolumeRate(solver, cachedRates(solver).rates);
    const used = internals(solver).volumeRateM3PerS;
    const rateDifference = staged - used;
    const staleSecant = used - (rateDifference * (used - 0)) / (rateDifference - firstPairDifference);
    expect(Number.isFinite(staleSecant) && staleSecant >= 0 && staleSecant !== staged).toBe(true);
    solver.advanceSurface();
    expect(solver.modeRecord()).toMatchObject({ lastUpdateKind: "far-field", farFieldUpdates: 2, zeroTimeTopologyUpdates: 1 });
    expect(internals(solver).volumeRateM3PerS).toBe(staged);
  });

  it("a negative or a non-finite secant falls back to the staged rate, where the unforced secant is published", () => {
    const second = (force: (solver: LKSolver, rateDifference: number) => void) => {
      const solver = new LKSolver({ ...seedMonopole, surfacePolicy: V6 });
      expect(solver.relaxField().converged).toBe(true);
      solver.advanceSurface();
      expect(solver.modeRecord().lastUpdateKind).toBe("far-field");
      expect(solver.relaxField().converged).toBe(true);
      const staged = stagedVolumeRate(solver, cachedRates(solver).rates);
      const used = internals(solver).volumeRateM3PerS;
      force(solver, staged - used);
      const previousUsed = internals(solver).farFieldPreviousUsedRate;
      const previousDifference = internals(solver).farFieldPreviousRateDifference;
      const secant = used - ((staged - used) * (used - previousUsed)) / (staged - used - previousDifference);
      solver.advanceSurface();
      expect(solver.modeRecord()).toMatchObject({ lastUpdateKind: "far-field", farFieldUpdates: 2 });
      return { secant, staged, published: internals(solver).volumeRateM3PerS };
    };
    // The control: the pair the first update left gives a finite, non-negative secant, published.
    const control = second(() => undefined);
    expect(Number.isFinite(control.secant) && control.secant >= 0).toBe(true);
    expect(control.secant).not.toBe(control.staged);
    expect(control.published).toBe(control.secant);
    // A stored difference just short of this one makes the secant hugely negative.
    const negative = second((solver, rateDifference) => {
      internals(solver).farFieldPreviousRateDifference = rateDifference - Math.abs(rateDifference) * 1e-9 * Math.sign(rateDifference);
    });
    expect(negative.secant).toBeLessThan(0);
    expect(negative.published).toBe(negative.staged);
    // An infinite stored rate makes it non-finite.
    const infinite = second((solver) => {
      internals(solver).farFieldPreviousUsedRate = Infinity;
    });
    expect(Number.isFinite(infinite.secant)).toBe(false);
    expect(infinite.published).toBe(infinite.staged);
  });
});

// WP4 V5 protocol (registered 2026-12-01), item 1, the solver-axi seam: growToTime takes one opt-in
// input, `initialFill`, one partial fill per cell; absent, every byte is today's. It is refused
// unless it holds one finite value per cell with 0 <= f < AXI_COMPLETION_FILL, zero on filled cells
// and on cells without a crystal face. Its volume, exactly +0 when absent, joins the ledger's start
// term, and its ledger key is written only when present. growCrystal refuses it by name, since its
// radius rule's R0 excludes the fill. Item 1's tests, the seam's part: absent and all-zero fills
// give the same bytes; a nonzero fill grows and completes with the ledger closed to 1e-12; each
// refusal by name beside a passing counterpart.
//
// The case is the probe's case C under v7 (item 2: -8 C, sigma_inf 0.01, 1000 to 4000 sites) at
// 0.35 um, a probe-known row. Its oracle interval (t1, t2, m1, m2 and the shape at t1) and the
// probe's top-up rows are read from the committed probe record
// evidence/phase10-axisymmetric-v5/probe/cmp/e2-1000-4000-C.json. The start is built here from item
// 3's text ("Start" and "Grid") with this file's own ring volumes and face test: the floor cylinder
// of whole cells plus one fraction f0 on each of its boundary cells, so that the start volume is m1.
// The start fill's volume, the first step (from the first solve's uptakes) and the ledger (from the
// events) are recomputed here from the published state, never read from the solver's ledger alone.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { C_ICE, cSat } from "@vcc/core";
import {
  AXI_COMPLETION_FILL,
  fillByCentre,
  growCrystal,
  growToTime,
  makeAxiGrid,
  type AxiArm,
  type AxiGrid,
  type GrowthProblem,
  type TimedGrowthEvent,
  type TimedGrowthProblem,
  type TimedGrowthResult,
  type TimedGrowthState,
} from "../src/index.ts";
import {
  AXI_CASES,
  V1B_CASES,
  V5_GRIDS,
  V5_INTERVALS,
  V5_ROSTER,
  v5Case,
  type V5AxiCase,
  type V5OracleCase,
  type V5Roster,
} from "../../verification/axisymmetric/cases.ts";
import {
  HARNESS_V5_MODE_KEYS,
  HARNESS_V5_SITE_VOLUME_M3,
  checkV5O1,
  checkV5O2,
  checkV5O4,
  harnessGrid,
  harnessV5Compactness,
  harnessV5Cylinder,
  harnessV5GridSpec,
  harnessV5Interval,
  harnessV5StartVolume,
  harnessV5StateVolume,
  harnessV5Stepping,
  harnessV5TopUp,
  type HarnessV5Record,
  type RegressionInput,
} from "../../verification/axisymmetric/checks.ts";
import {
  V5_SITE_VOLUME_M3,
  v5AxiSetup,
  v5CentreStart,
  v5CompactnessOf,
  v5IntervalOf,
  v5StateVolumeM3,
  v5SteppingReadings,
  type V5IntervalPoint,
} from "../../verification/axisymmetric/crosscheck.ts";
import { runV5Oracle, v5OracleOptions, type V5OracleRun, type V5OracleUpdate } from "../../verification/axisymmetric/oracle.ts";
import {
  assembleV5AxiRow,
  assembleV5OracleRow,
  assembleV5Table,
  scoreV5OracleRow,
  solveV5AxiCase,
  v5AxiEventsFile,
  v5AxiFieldArrays,
  v5InputProblems,
  v5OracleEventsFile,
  v5ScratchFiles,
  v5ScratchProblems,
  v5Verdict,
  type V5AxiRowRecord,
  type V5AxiTableRow,
  type V5OracleRowRecord,
  type V5OracleTableRow,
  type V5RowInput,
  type V5RunRecord,
} from "../../verification/axisymmetric/table.ts";

const UM = 1e-6;
const CONDITIONS = { tempC: -8, pressurePa: 101325, sigmaInfinity: 0.01 } as const;
const OUTER = { side: "monopole", top: "monopole" } as const;
const BASAL: AxiArm = { kind: "uniform-facet", facet: "basal", set: "M1" };

interface ProbeTopUpRow {
  readonly h: number;
  readonly fill: string;
  readonly arm: string;
  readonly topUpFraction: number;
  readonly vStartM3: number;
  readonly vEndM3: number;
  readonly dmAxiM3: number;
  readonly ratioDm: number;
}

interface ProbeComparison {
  readonly t1: number;
  readonly t2: number;
  readonly m1: number;
  readonly m2: number;
  readonly dmOracle: number;
  readonly shape1: { readonly zLayers: number; readonly nCentral: number };
  readonly results: readonly ProbeTopUpRow[];
}

/** The probe's case C v7 comparison (oracle run e2, ticks 123 and 259), committed with the registration. */
const PROBE = JSON.parse(
  readFileSync(new URL("../../evidence/phase10-axisymmetric-v5/probe/cmp/e2-1000-4000-C.json", import.meta.url), "utf8"),
) as ProbeComparison;
const END_TIME_S = PROBE.t2 - PROBE.t1;

/** pi (r1^2 - r0^2) dz of every cell, half plane, m^3, written here from item 2 of the V1-V3 protocol. */
function ringVolumes(grid: AxiGrid): Float64Array {
  const volume = new Float64Array(grid.nr * grid.nz);
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      const r0 = grid.re[i]!;
      const r1 = grid.re[i + 1]!;
      volume[i + grid.nr * j] = Math.PI * (r1 * r1 - r0 * r0) * (grid.ze[j + 1]! - grid.ze[j]!);
    }
  }
  return volume;
}

/** An empty cell with a filled face neighbour; the axis (i = 0, west) and the mirror plane (j = 0, south) are not faces. */
function hasCrystalFace(grid: AxiGrid, filled: Uint8Array, i: number, j: number): boolean {
  const p = i + grid.nr * j;
  if (filled[p] === 1) return false;
  return (
    (i > 0 && filled[p - 1] === 1) ||
    (i + 1 < grid.nr && filled[p + 1] === 1) ||
    (j > 0 && filled[p - grid.nr] === 1) ||
    (j + 1 < grid.nz && filled[p + grid.nr] === 1)
  );
}

interface TopUpStart {
  readonly grid: AxiGrid;
  readonly n: number;
  readonly filled: Uint8Array;
  readonly floorCells: readonly [number, number];
  /** The floor cylinder's boundary cells, in index order. */
  readonly boundary: readonly number[];
  readonly f0: number;
  readonly initialFill: Float64Array;
  /** This file's ring volumes, and the floor's and the start fill's half volumes from them. */
  readonly volume: Float64Array;
  readonly floorHalf: number;
  readonly fillHalf: number;
}

/**
 * Item 3's top-up start of case C at cell size h: from t1's shape, c = zLayers dx/2, R_eq = sqrt(nCentral
 * (sqrt(3)/2) dx^2 / pi), k = c/R_eq, R = cbrt(m1/(2 pi k)), c_cyl = k R; the floor(R/h + 1e-9) by
 * floor(c_cyl/h + 1e-9) whole cells of the disc body plus f0 = (m1/2 - V_floor)/V_boundary on each boundary
 * cell; item 3's grid: g = cbrt(m2/m1), endR = 1.3 g R, endC = 1.3 g c_cyl, n = max(4, ceil(max(endR, endC)/(2h))),
 * core ceil(endR/h) + n by ceil(endC/h) + n, outer extent 200 g max(R, c_cyl), monopole on both outer faces.
 */
function caseCStart(hUm: number): TopUpStart {
  const h = hUm * UM;
  const dx = 0.35 * UM;
  const c = (PROBE.shape1.zLayers * dx) / 2;
  const rEq = Math.sqrt((PROBE.shape1.nCentral * (Math.sqrt(3) / 2) * dx * dx) / Math.PI);
  const k = c / rEq;
  const radius = Math.cbrt(PROBE.m1 / (2 * Math.PI * k));
  const halfLength = k * radius;
  const g = Math.cbrt(PROBE.m2 / PROBE.m1);
  const endR = 1.3 * g * radius;
  const endC = 1.3 * g * halfLength;
  const margin = Math.max(4, Math.ceil(Math.max(endR, endC) / (2 * h)));
  const extent = 200 * g * Math.max(radius, halfLength);
  const grid = makeAxiGrid({
    cellSizeM: h,
    coreCellsR: Math.ceil(endR / h) + margin,
    coreCellsZ: Math.ceil(endC / h) + margin,
    extentRM: extent,
    extentZM: extent,
  });
  const floorR = Math.floor(radius / h + 1e-9);
  const floorZ = Math.floor(halfLength / h + 1e-9);
  const filled = fillByCentre(grid, (rCells, zCells) => rCells < floorR && zCells < floorZ);
  const n = grid.nr * grid.nz;
  const volume = ringVolumes(grid);
  let floorHalf = 0;
  let boundaryHalf = 0;
  const boundary: number[] = [];
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      const p = i + grid.nr * j;
      if (filled[p] === 1) floorHalf += volume[p]!;
      else if (hasCrystalFace(grid, filled, i, j)) {
        boundaryHalf += volume[p]!;
        boundary.push(p);
      }
    }
  }
  const f0 = (PROBE.m1 / 2 - floorHalf) / boundaryHalf;
  const initialFill = new Float64Array(n);
  let fillHalf = 0;
  for (const p of boundary) {
    initialFill[p] = f0;
    fillHalf += f0 * volume[p]!;
  }
  return { grid, n, filled, floorCells: [floorR, floorZ], boundary, f0, initialFill, volume, floorHalf, fillHalf };
}

function timedProblem(start: TopUpStart, arm: AxiArm, readoutTimesS: readonly number[], endTimeS = END_TIME_S): TimedGrowthProblem {
  return { grid: start.grid, filled: start.filled, arm, conditions: CONDITIONS, outer: OUTER, endTimeS, readoutTimesS };
}

const BITS = new DataView(new ArrayBuffer(8));

/** A number as its 64 bits, so that -0 and +0, and every last bit, differ. */
function bitsOf(value: number): string {
  BITS.setFloat64(0, value);
  return BITS.getBigUint64(0).toString(16);
}

/**
 * Every byte of a result: numbers as their float64 bits, typed arrays as their bytes, objects key by key in
 * order. The start fill's ledger key is set aside into `fillKeys`, so that a run with it reads as one without.
 */
function canonical(value: unknown, fillKeys: unknown[]): string {
  if (typeof value === "number") return `n${bitsOf(value)}`;
  if (value === undefined) return "u";
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (ArrayBuffer.isView(value)) {
    return `${Object.prototype.toString.call(value)}${Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString("hex")}`;
  }
  if (Array.isArray(value)) return `[${value.map((entry) => canonical(entry, fillKeys)).join(",")}]`;
  if (typeof value === "object") {
    const parts: string[] = [];
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (key === "initialFillVolumeHalfM3") {
        fillKeys.push(entry);
        continue;
      }
      parts.push(`${JSON.stringify(key)}:${canonical(entry, fillKeys)}`);
    }
    return `{${parts.join(",")}}`;
  }
  throw new Error(`canonical: unexpected ${typeof value}`);
}

/** The first position where two canonical strings differ, with its context, or null. */
function firstDifference(left: string, right: string): string | null {
  if (left === right) return null;
  let k = 0;
  while (k < left.length && k < right.length && left[k] === right[k]) k++;
  return `at ${k} of ${left.length} / ${right.length}: ...${left.slice(Math.max(0, k - 80), k + 40)} vs ...${right.slice(Math.max(0, k - 80), k + 40)}`;
}

/** The ledger at a published state, recomputed with this file's volumes from the events (V4 check 8 with the start fill). */
function recomputedLedger(
  start: TopUpStart,
  state: TimedGrowthState,
  events: readonly TimedGrowthEvent[],
): { readonly imbalance: number; readonly withoutFillTerm: number } {
  const { volume, grid } = start;
  let completed = 0;
  let partial = 0;
  for (let p = 0; p < start.n; p++) {
    if (state.filled[p] === 1) completed += volume[p]!;
    const f = state.fill[p]!;
    if (f !== 0) partial += f * volume[p]!;
  }
  let credits = 0;
  let supplied = 0;
  for (const event of events) {
    if (event.index > state.eventIndex) break;
    if (event.index < state.eventIndex) {
      for (const [i, j, f] of event.completed) credits += (1 - f) * volume[i + grid.nr * j]!;
      supplied += (event.solve.uptakeHalf * event.stepS) / C_ICE;
    } else {
      supplied += (event.solve.uptakeHalf * (state.timeS - event.timeS)) / C_ICE;
    }
  }
  return {
    imbalance: completed + partial - credits - (start.floorHalf + start.fillHalf + supplied),
    withoutFillTerm: completed + partial - credits - (start.floorHalf + supplied),
  };
}

describe("solver-axi start fill (V5 item 1): the probe's top-up start of case C v7 at 0.35 um", () => {
  const start = caseCStart(0.35);

  it("builds item 3's start: the probe's floor cylinder and fraction, and the start volume m1", () => {
    expect(start.floorCells).toEqual([6, 3]);
    expect([start.grid.coreCellsR, start.grid.coreCellsZ]).toEqual([20, 15]);
    expect(start.boundary).toHaveLength(9);
    const probe = PROBE.results.find((row) => row.h === 0.35 && row.fill === "topup" && row.arm === "uniform-basal");
    expect(probe).toBeDefined();
    expect(Math.abs(start.f0 / probe!.topUpFraction - 1)).toBeLessThanOrEqual(1e-15);
    expect(start.f0 > 0 && start.f0 < AXI_COMPLETION_FILL).toBe(true);
    expect(Math.abs((2 * (start.floorHalf + start.fillHalf)) / PROBE.m1 - 1)).toBeLessThanOrEqual(1e-15);
  });
});

describe("solver-axi start fill (V5 item 1): absent and all-zero fills give the same bytes", () => {
  const start = caseCStart(0.35);
  const arms: ReadonlyArray<readonly [string, AxiArm]> = [
    ["uniform-facet basal (V5's arm)", BASAL],
    ["constant at alphaHK 1 (control (b)'s arm)", { kind: "constant", alphaHK: 1 }],
    ["top-terrace (V4's arm)", { kind: "top-terrace", set: "M1" }],
  ];
  for (const [label, arm] of arms) {
    it(`${label}: every event, readout, state and ledger value equals the run without a start fill`, () => {
      const base = timedProblem(start, arm, [0.5 * END_TIME_S]);
      const absent = growToTime(base);
      const absentKeys: unknown[] = [];
      const reference = canonical(absent, absentKeys);
      // Absent: no ledger carries the key.
      expect(absentKeys).toEqual([]);
      expect("initialFillVolumeHalfM3" in absent.ledger).toBe(false);
      expect("initialFillVolumeHalfM3" in absent.readouts[0]!.ledger).toBe(false);
      // All +0, and all -0 (0 <= -0 holds, so it is not refused; the copy keeps +0).
      for (const zeros of [new Float64Array(start.n), new Float64Array(start.n).fill(-0)]) {
        const run = growToTime({ ...base, initialFill: zeros });
        const keys: unknown[] = [];
        const bytes = canonical(run, keys);
        expect(firstDifference(bytes, reference)).toBeNull();
        // The key is written on the readout's ledger and the final one (read twice: final.ledger is the result's).
        expect(keys).toHaveLength(3);
        for (const key of keys) expect(Object.is(key, 0)).toBe(true);
        expect(run.ledger.initialFillVolumeHalfM3).toBe(0);
        expect(Object.is(run.ledger.initialFillVolumeHalfM3, -0)).toBe(false);
      }
      // Non-vacuous: the run stepped through completions to the cut and took its readout.
      expect(absent.status).toBe("reached");
      expect(absent.readouts).toHaveLength(1);
      expect(absent.events.at(-1)!.end).toBe("cut");
      expect(absent.events.filter((event) => event.end === "completion").length).toBeGreaterThan(5);
    });
  }
});

describe("solver-axi start fill (V5 item 1): a nonzero fill grows and completes with the ledger closed to 1e-12", () => {
  const start = caseCStart(0.35);
  const given = Float64Array.from(start.initialFill);
  const half = 0.5 * END_TIME_S;
  const run = growToTime({ ...timedProblem(start, BASAL, [half]), initialFill: start.initialFill });
  const zero = growToTime(timedProblem(start, BASAL, [half]));
  const { grid, n, volume } = start;

  it("starts from the given fill, leaves the input unchanged and records its volume once, as the first event's partial volume", () => {
    expect(Buffer.from(start.initialFill.buffer).equals(Buffer.from(given.buffer))).toBe(true);
    const first = run.events[0]!;
    expect(Array.from(first.fills.cells)).toEqual(start.boundary);
    for (const value of first.fills.values) expect(value).toBe(start.f0);
    const key = run.ledger.initialFillVolumeHalfM3;
    expect(key).toBeDefined();
    expect(key).toBe(first.partialVolumeHalfM3);
    expect(run.readouts[0]!.ledger.initialFillVolumeHalfM3).toBe(key);
    expect(Math.abs((key as number) / start.fillHalf - 1)).toBeLessThanOrEqual(1e-14);
    // The start crystal's volume is the floor cylinder's alone; the fill does not join it.
    expect(Math.abs(run.ledger.startVolumeHalfM3 / start.floorHalf - 1)).toBeLessThanOrEqual(1e-14);
    expect(zero.events[0]!.partialVolumeHalfM3).toBe(0);
  });

  it("changes no solve: the first solve equals the zero-fill run's bit for bit", () => {
    const keys: unknown[] = [];
    expect(firstDifference(canonical(run.events[0]!.solve, keys), canonical(zero.events[0]!.solve, keys))).toBeNull();
    expect(firstDifference(canonical(run.events[0]!.newtonSteps, keys), canonical(zero.events[0]!.newtonSteps, keys))).toBeNull();
  });

  it("steps the first event to the earliest completion from the start fill, recomputed from the first solve's uptakes", () => {
    // The first solve's field and operator: a run cut inside the first step.
    const cut = growToTime({ ...timedProblem(start, BASAL, [], 0.5 * run.events[0]!.stepS), initialFill: start.initialFill });
    expect(cut.events).toHaveLength(1);
    const op = cut.final.operator;
    const u = cut.final.u;
    const cSatPerM3 = cSat(CONDITIONS.tempC);
    const uptake = new Float64Array(n);
    let total = 0;
    let earliest = Infinity;
    let earliestFromZero = Infinity;
    for (let p = 0; p < n; p++) {
      if (op.active[p] !== 1 || !(op.crystalG[p]! > 0)) continue;
      uptake[p] = cSatPerM3 * op.crystalG[p]! * (u[p]! + CONDITIONS.sigmaInfinity);
      total += uptake[p]!;
      earliest = Math.min(earliest, ((1 - start.initialFill[p]!) * C_ICE * volume[p]!) / uptake[p]!);
      earliestFromZero = Math.min(earliestFromZero, (C_ICE * volume[p]!) / uptake[p]!);
    }
    const first = run.events[0]!;
    expect(Math.abs(first.solve.uptakeHalf / total - 1)).toBeLessThan(1e-12);
    expect(Math.abs(first.stepS / earliest - 1)).toBeLessThan(1e-12);
    expect(Math.abs(zero.events[0]!.stepS / earliestFromZero - 1)).toBeLessThan(1e-12);
    // One fraction on every boundary cell shortens the first step by exactly 1 - f0.
    expect(Math.abs(first.stepS / zero.events[0]!.stepS / (1 - start.f0) - 1)).toBeLessThan(1e-12);
    // Exactly the cells whose fill reaches the completion fill over that step complete, each from the start fill.
    const expected: Array<[number, number]> = [];
    for (let p = 0; p < n; p++) {
      if (uptake[p] === 0) continue;
      const reached = start.initialFill[p]! + (uptake[p]! * first.stepS) / (C_ICE * volume[p]!);
      if (reached >= AXI_COMPLETION_FILL) expected.push([p % grid.nr, Math.floor(p / grid.nr)]);
    }
    expect(expected.length).toBeGreaterThan(0);
    expect(first.completed.map(([i, j]) => [i, j])).toEqual(expected);
    for (const [i, j] of expected) expect(start.initialFill[i + grid.nr * j]).toBe(start.f0);
  });

  it("grows through completions to the cut at the end time", () => {
    expect(run.status).toBe("reached");
    expect(run.failure).toBeNull();
    const last = run.events.at(-1)!;
    expect(last.end).toBe("cut");
    expect(last.completed).toHaveLength(0);
    expect(last.stepS).toBe(END_TIME_S - last.timeS);
    expect(run.final.timeS).toBe(END_TIME_S);
    run.events.slice(0, -1).forEach((event, k) => {
      expect(event.end).toBe("completion");
      expect(event.completed.length).toBeGreaterThan(0);
      expect(run.events[k + 1]!.timeS).toBe(event.timeS + event.stepS);
    });
    const completions = run.events.reduce((sum, event) => sum + event.completed.length, 0);
    const count = (cells: Uint8Array): number => cells.reduce((sum, value) => sum + value, 0);
    expect(count(run.final.filled)).toBe(count(start.filled) + completions);
    expect(completions).toBeGreaterThan(20);
    for (let p = 0; p < n; p++) {
      const f = run.final.fill[p]!;
      expect(f >= 0 && f < AXI_COMPLETION_FILL).toBe(true);
      if (f !== 0) expect(hasCrystalFace(grid, run.final.filled, p % grid.nr, Math.floor(p / grid.nr))).toBe(true);
    }
  });

  it("closes the ledger to 1e-12 with the start fill in the start term, at the readout and at the end time", () => {
    for (const state of [run.readouts[0]!, run.final]) {
      const { imbalance, withoutFillTerm } = recomputedLedger(start, state, run.events);
      expect(Math.abs(imbalance / start.floorHalf)).toBeLessThan(1e-12);
      expect(Math.abs(imbalance / (PROBE.m1 / 2))).toBeLessThan(1e-12);
      expect(Math.abs(state.ledger.imbalanceOverStart)).toBeLessThan(1e-12);
      // Non-vacuous: without the start fill's term the ledger misses by the fill's share of the start crystal.
      expect(Math.abs(withoutFillTerm / start.fillHalf - 1)).toBeLessThan(1e-9);
      expect(start.fillHalf / start.floorHalf).toBeGreaterThan(0.1);
    }
    expect(run.ledger).toBe(run.final.ledger);
  });

  it("reproduces the probe's top-up row: its end volume and ratio (item 6's 1e-6 rule; bit for bit on the pinned Node)", () => {
    const probe = PROBE.results.find((row) => row.h === 0.35 && row.fill === "topup" && row.arm === "uniform-basal")!;
    let endHalf = 0;
    for (let p = 0; p < n; p++) {
      if (run.final.filled[p] === 1) endHalf += volume[p]!;
      else if (run.final.fill[p] !== 0) endHalf += run.final.fill[p]! * volume[p]!;
    }
    const startVolume = 2 * (start.floorHalf + start.fillHalf);
    const ratio = (2 * endHalf - startVolume) / PROBE.dmOracle;
    expect(Math.abs(ratio / probe.ratioDm - 1)).toBeLessThanOrEqual(1e-6);
    expect(2 * endHalf).toBe(probe.vEndM3);
    // Non-vacuous: the run without the start fill reads far from the probe's top-up row.
    let zeroHalf = 0;
    for (let p = 0; p < n; p++) {
      if (zero.final.filled[p] === 1) zeroHalf += volume[p]!;
      else if (zero.final.fill[p] !== 0) zeroHalf += zero.final.fill[p]! * volume[p]!;
    }
    expect(Math.abs(2 * zeroHalf / probe.vEndM3 - 1)).toBeGreaterThan(1e-3);
  });
});

describe("solver-axi start fill (V5 item 1): each refusal by name beside a passing counterpart", () => {
  const start = caseCStart(0.35);
  const { grid, n } = start;
  // A short end time: each passing counterpart takes a solve or a few.
  const base = timedProblem(start, BASAL, [], 0.02);
  const ONE_VALUE = /the start fill \(initialFill\) must hold one value per cell/;
  const NOT_FINITE = /the start fill is not finite at cell/;
  const OUTSIDE = /the start fill .* at cell \d+ lies outside \[0, AXI_COMPLETION_FILL\)/;
  const ON_FILLED = /the start fill is not zero on filled cell/;
  const NO_FACE = /the start fill is not zero on cell \d+, which has no crystal face/;
  const boundaryCell = start.boundary[0]!;
  // (0, 0) is filled; (6, 3) touches the floor cylinder only at a corner; the last cell lies at the outer corner.
  const filledCell = 0;
  const cornerCell = start.floorCells[0] + grid.nr * start.floorCells[1];
  const farCell = n - 1;

  function withValue(cell: number, value: number): Float64Array {
    const fill = Float64Array.from(start.initialFill);
    fill[cell] = value;
    return fill;
  }

  function passes(initialFill: Float64Array): TimedGrowthResult {
    const result = growToTime({ ...base, initialFill });
    expect(result.status).toBe("reached");
    let fillHalf = 0;
    for (let p = 0; p < n; p++) if (initialFill[p] !== 0) fillHalf += initialFill[p]! * start.volume[p]!;
    expect(Math.abs((result.ledger.initialFillVolumeHalfM3 as number) - fillHalf)).toBeLessThanOrEqual(1e-14 * fillHalf);
    expect(Math.abs(result.ledger.imbalanceOverStart)).toBeLessThan(1e-12);
    return result;
  }

  it("the face test and the cells are what the cases need", () => {
    expect(start.filled[filledCell]).toBe(1);
    expect(start.boundary).toContain(boundaryCell);
    expect(start.filled[cornerCell]).toBe(0);
    expect(hasCrystalFace(grid, start.filled, start.floorCells[0], start.floorCells[1])).toBe(false);
    expect(start.filled[farCell]).toBe(0);
    expect(hasCrystalFace(grid, start.filled, grid.nr - 1, grid.nz - 1)).toBe(false);
  });

  it("one value per cell: a Float64Array of the grid's length", () => {
    expect(() => growToTime({ ...base, initialFill: new Float64Array(n - 1) })).toThrow(ONE_VALUE);
    expect(() => growToTime({ ...base, initialFill: new Float64Array(n + 1) })).toThrow(ONE_VALUE);
    const plain = Array.from(start.initialFill) as unknown as Float64Array;
    expect(() => growToTime({ ...base, initialFill: plain })).toThrow(ONE_VALUE);
    passes(start.initialFill);
    expect(growToTime({ ...base, initialFill: new Float64Array(n) }).status).toBe("reached");
  });

  it("finite: NaN and either infinity are refused on a boundary cell, where a finite fill passes", () => {
    for (const value of [Number.NaN, Infinity, -Infinity]) {
      expect(() => growToTime({ ...base, initialFill: withValue(boundaryCell, value) })).toThrow(NOT_FINITE);
    }
    passes(withValue(boundaryCell, 0.25));
  });

  it("0 <= f < AXI_COMPLETION_FILL: below zero and at or above the completion fill are refused; 0, -0 and the double below it pass", () => {
    const below = new DataView(new ArrayBuffer(8));
    below.setFloat64(0, AXI_COMPLETION_FILL);
    below.setBigUint64(0, below.getBigUint64(0) - 1n);
    const justBelow = below.getFloat64(0);
    expect(justBelow).toBeLessThan(AXI_COMPLETION_FILL);
    for (const value of [-Number.MIN_VALUE, -0.1, AXI_COMPLETION_FILL, 1, 1.5]) {
      expect(() => growToTime({ ...base, initialFill: withValue(boundaryCell, value) })).toThrow(OUTSIDE);
    }
    passes(withValue(boundaryCell, 0));
    passes(withValue(boundaryCell, -0));
    // The double just below the completion fill: that cell completes at the first event.
    const nearOne = passes(withValue(boundaryCell, justBelow));
    const i = boundaryCell % grid.nr;
    const j = Math.floor(boundaryCell / grid.nr);
    expect(nearOne.events[0]!.completed.some(([ci, cj]) => ci === i && cj === j)).toBe(true);
  });

  it("zero on filled cells: a fill on a filled cell is refused, zero there passes", () => {
    expect(() => growToTime({ ...base, initialFill: withValue(filledCell, start.f0) })).toThrow(ON_FILLED);
    expect(() => growToTime({ ...base, initialFill: withValue(filledCell, Number.MIN_VALUE) })).toThrow(ON_FILLED);
    passes(withValue(filledCell, 0));
  });

  it("zero on cells without a crystal face: a corner-only cell and a far cell are refused, a boundary cell passes", () => {
    for (const cell of [cornerCell, farCell]) {
      expect(() => growToTime({ ...base, initialFill: withValue(cell, start.f0) })).toThrow(NO_FACE);
      passes(withValue(cell, 0));
    }
    passes(withValue(boundaryCell, start.f0));
  });

  it("growCrystal refuses a start fill by name, even an all-zero one; without one it grows", () => {
    const radius: GrowthProblem = {
      grid: start.grid,
      filled: start.filled,
      arm: { kind: "constant", alphaHK: 1 },
      conditions: CONDITIONS,
      outer: OUTER,
      endRadiusFactor: 1.2,
    };
    const GROW_CRYSTAL = /growCrystal takes no start fill \(initialFill\)/;
    const handed = { ...radius, initialFill: start.initialFill };
    expect(() => growCrystal(handed)).toThrow(GROW_CRYSTAL);
    const handedZeros = { ...radius, initialFill: new Float64Array(n) };
    expect(() => growCrystal(handedZeros)).toThrow(GROW_CRYSTAL);
    const handedUndefined = { ...radius, initialFill: undefined };
    expect(growCrystal(handedUndefined).status).toBe("reached");
    const grown = growCrystal(radius);
    expect(grown.status).toBe("reached");
    expect("initialFillVolumeHalfM3" in grown.ledger).toBe(false);
  });
});

// =============================================================================================
// The V5 harness (V5 item 1's tests, the harness's part): item 3 through both copies (the producers'
// crosscheck.ts and the table's copy in checks.ts) on Table E's sixteen pairs and on constructed
// records; item 5's mark at 0.9 and 1.1 and their neighbouring doubles; the oracle driver for a few
// production updates at N16, passing O1, O2 and O4; each refusal of O2, O4 and R by name beside a
// passing counterpart; and the V5 table over a synthetic roster. The expected values are recomputed
// here or read from the committed probe records; no held-out row is grown or solved (Table E's
// sixteen pairs build starts only).

const UM6 = 1e-6;
const EXTRACT = JSON.parse(readFileSync(new URL("../../evidence/phase10-axisymmetric-v5/probe/runs-extract.json", import.meta.url), "utf8")) as {
  readonly runs: Readonly<Record<string, { readonly t1: { readonly tick: number }; readonly t2: { readonly tick: number }; readonly records: ReadonlyArray<Record<string, number>> }>>;
};

interface ProbeCmp {
  readonly t1: number;
  readonly t2: number;
  readonly m1: number;
  readonly m2: number;
  readonly dmOracle: number;
  readonly shape1: { readonly zLayers: number; readonly nCentral: number };
  readonly results: ReadonlyArray<{ readonly h: number; readonly fill: string; readonly arm: string; readonly topUpFraction?: number; readonly ratioDm?: number }>;
}

function probeCmp(name: string): ProbeCmp {
  return JSON.parse(readFileSync(new URL(`../../evidence/phase10-axisymmetric-v5/probe/cmp/${name}`, import.meta.url), "utf8")) as ProbeCmp;
}

/** An interval's t1 and t2 records from the extract, with t1's central count from the probe's comparison (item 3's inputs). */
function intervalPoints(tag: string): V5IntervalPoint[] {
  const interval = V5_INTERVALS.find((entry) => entry.tag === tag)!;
  const run = EXTRACT.runs[interval.probeRun]!;
  const cmp = probeCmp(`${interval.probeStem}-C.json`);
  const point = (record: Record<string, number>, nCentral: number): V5IntervalPoint => ({
    simTimeSeconds: record["tBefore"]!,
    geometricMass: record["massBeforeSites"]!,
    attachedCount: Math.floor(record["massBeforeSites"]!),
    fillLedger: record["massBeforeSites"]! - 19,
    saturationClippedFill: 0,
    shape: { zLayers: record["zLayers"]!, r: record["rCentral"]!, nCentral },
  });
  return [point(run.records[run.t1.tick - 1]!, cmp.shape1.nCentral), point(run.records[run.t2.tick - 1]!, 0)];
}

/** Table E (challenge/map-probe.md, section (e)): floor cylinder, f0 (closed form, 9 decimals), centre cells and start error, core and margin, grid, R_out. */
const TABLE_E: ReadonlyArray<readonly [string, string, readonly [number, number], number, readonly [number, number], number, readonly [number, number, number], readonly [number, number], number]> = [
  ["c7", "0p35", [6, 3], 0.401003246, [6, 4], 4.291, [20, 15, 7], [75, 70], 678.506],
  ["c7", "0p175", [12, 7], 0.302827422, [12, 7], -8.7454, [39, 29, 13], [101, 91], 678.506],
  ["c7", "0p0875", [24, 14], 0.612373677, [24, 15], -2.2272, [77, 57, 26], [146, 126], 678.506],
  ["c7", "0p04375", [48, 29], 0.757968467, [49, 30], 1.8891, [152, 113, 51], [228, 190], 678.506],
  ["c6", "0p35", [5, 4], 0.549803054, [6, 4], 4.3959, [18, 15, 6], [72, 69], 629.567],
  ["c6", "0p175", [11, 8], 0.444233725, [11, 9], -1.3132, [36, 30, 12], [97, 91], 629.567],
  ["c6", "0p0875", [22, 17], 0.480328494, [23, 17], 1.8699, [71, 60, 24], [139, 128], 629.567],
  ["c6", "0p04375", [45, 34], 0.346443115, [45, 34], -2.5111, [141, 119, 47], [217, 195], 629.567],
  ["a7", "0p35", [3, 4], 0.918610162, [4, 4], -8.5565, [14, 15, 5], [65, 66], 485.514],
  ["a7", "0p175", [7, 8], 0.993542059, [8, 9], 2.8739, [27, 29, 10], [85, 87], 485.514],
  ["a7", "0p0875", [15, 17], 0.870038383, [16, 18], 2.8739, [52, 56, 19], [118, 122], 485.514],
  ["a7", "0p04375", [31, 35], 0.694614944, [32, 35], 0.0163, [103, 110, 37], [176, 183], 485.514],
  ["a6", "0p35", [4, 3], 0.491840175, [5, 3], 8.4612, [15, 12, 5], [67, 64], 509.332],
  ["a6", "0p175", [9, 6], 0.344579591, [9, 7], 2.4959, [29, 24, 10], [88, 83], 509.332],
  ["a6", "0p0875", [18, 13], 0.26527225, [18, 13], -4.8253, [57, 47, 19], [123, 113], 509.332],
  ["a6", "0p04375", [36, 26], 0.534863272, [37, 26], 0.5357, [114, 93, 38], [187, 166], 509.332],
];

/** A cell's ring volume, written here (item 2), half plane. */
function ringVolumeAt(grid: { readonly nr: number; readonly re: ArrayLike<number>; readonly ze: ArrayLike<number> }, p: number): number {
  const i = p % grid.nr;
  const j = (p - i) / grid.nr;
  const r0 = grid.re[i] as number;
  const r1 = grid.re[i + 1] as number;
  return Math.PI * (r1 * r1 - r0 * r0) * ((grid.ze[j + 1] as number) - (grid.ze[j] as number));
}

describe("V5 item 3 through both copies: the start rule's exact volume on Table E's sixteen pairs", () => {
  it("builds Table E's floor cylinder, f0, core, grid and extent through both copies, with the start volume m1 exactly as the solver sums it", () => {
    let probeKnown = 0;
    for (const [tag, gridTag, floor, f0, centre, centreError, core, gridSize, extentUm] of TABLE_E) {
      const label = `${tag} ${gridTag}`;
      const grid = V5_GRIDS.find((entry) => entry.tag === gridTag)!;
      const interval = v5IntervalOf(intervalPoints(tag), V5_INTERVALS.find((entry) => entry.tag === tag)!.thresholdsSites)!;
      const setup = v5AxiSetup({ id: label, cellSizeM: grid.cellSizeM, start: "top-up" }, interval);
      expect(setup.start.refusal, label).toBeNull();
      expect(setup.start.bodyCells, label).toEqual(floor);
      expect(Math.abs(setup.start.f0! - f0), label).toBeLessThan(6e-10);
      expect([setup.grid.coreCellsR, setup.grid.coreCellsZ, setup.gridSpec.marginCells], label).toEqual(core);
      expect([setup.grid.nr, setup.grid.nz], label).toEqual(gridSize);
      expect(Math.abs(setup.gridSpec.extentRM * 1e6 - extentUm), label).toBeLessThan(6e-4);
      // The start volume as the solver's ledger sums it: the start crystal, then sum(f V), in index order, both halves.
      let floorHalf = 0;
      let fillHalf = 0;
      let boundaryCells = 0;
      for (let p = 0; p < setup.grid.nr * setup.grid.nz; p++) {
        if (setup.start.filled[p] === 1) floorHalf += ringVolumeAt(setup.grid, p);
        const f = setup.start.initialFill![p]!;
        if (f !== 0) {
          fillHalf += f * ringVolumeAt(setup.grid, p);
          boundaryCells++;
          expect(f, label).toBe(setup.start.f0);
        }
      }
      expect(2 * (floorHalf + fillHalf), label).toBe(interval.m1M3);
      // The boundary cells: nR above the floor's top and nZ beside its side, not the corner.
      expect(boundaryCells, label).toBe(floor[0] + floor[1]);
      expect(setup.start.f0! >= 0 && setup.start.f0! < 1 - 1e-12, label).toBe(true);
      // The table's copy: the same grid edges, floor cylinder and f0, bit for bit.
      const cylinder = harnessV5Cylinder(interval.t1Shape, interval.m1M3);
      const copyGrid = harnessGrid(harnessV5GridSpec(cylinder, interval.m1M3, interval.m2M3, grid.cellSizeM));
      expect(Array.from(copyGrid.re), label).toEqual(Array.from(setup.grid.re));
      expect(Array.from(copyGrid.ze), label).toEqual(Array.from(setup.grid.ze));
      const copy = harnessV5TopUp(copyGrid, cylinder, interval.m1M3);
      expect(copy.floorCells, label).toEqual(floor);
      expect(copy.f0, label).toBe(setup.start.f0);
      expect(copy.admissible, label).toBe(true);
      expect(Array.from(copy.occupancy), label).toEqual(Array.from(setup.start.filled));
      // The table's start volume (start crystal plus start fill, each in index order) is m1 exactly too; one sum
      // over the cells in index order (the end state's form) differs from it by rounding only.
      expect(harnessV5StartVolume(copyGrid, copy.occupancy, setup.start.initialFill!), label).toBe(interval.m1M3);
      expect(Math.abs(harnessV5StateVolume(copyGrid, copy.occupancy, setup.start.initialFill!) / interval.m1M3 - 1), label).toBeLessThan(1e-15);
      // Control (a)'s centre start: Table E's cells and start error.
      const centreStart = v5CentreStart(setup.grid, setup.cylinder);
      let cR = 0;
      let cZ = 0;
      let centreHalf = 0;
      for (let p = 0; p < centreStart.filled.length; p++) {
        if (centreStart.filled[p] !== 1) continue;
        cR = Math.max(cR, (p % setup.grid.nr) + 1);
        cZ = Math.max(cZ, Math.floor(p / setup.grid.nr) + 1);
        centreHalf += ringVolumeAt(setup.grid, p);
      }
      expect([cR, cZ], label).toEqual(centre);
      expect(Math.abs(100 * ((2 * centreHalf) / interval.m1M3 - 1) - centreError), label).toBeLessThan(6e-5);
      // Where the probe ran the top-up start, its f0 bit for bit.
      const interval5 = V5_INTERVALS.find((entry) => entry.tag === tag)!;
      const h = grid.cellSizeM / UM6;
      const file = gridTag === "0p04375" ? (tag === "c7" ? "e2-1000-4000-F-uniform-basal.json" : null) : `${interval5.probeStem}-${gridTag === "0p0875" ? "E" : "C"}.json`;
      if (file !== null) {
        const ran = probeCmp(file).results.find((row) => row.h === h && row.fill === "topup" && row.arm === "uniform-basal");
        expect(ran?.topUpFraction, label).toBe(setup.start.f0);
        probeKnown++;
      }
    }
    expect(probeKnown).toBe(13);
  });

  it("refuses an f0 outside [0, 1 - 1e-12) by row id, in both copies, beside an admissible counterpart", () => {
    const interval = v5IntervalOf(intervalPoints("c7"), [1000, 4000])!;
    const passing = v5AxiSetup({ id: "v5a-0p35-c7-basal", cellSizeM: 3.5e-7, start: "top-up" }, interval);
    expect(passing.start.refusal).toBeNull();
    // A heavier m1 for the same floor cylinder pushes f0 above one; a lighter one below zero.
    for (const scale of [1.5, 0.5]) {
      const shifted = { ...interval, m1M3: interval.m1M3 * scale };
      const refused = v5AxiSetup({ id: "v5a-0p35-c7-basal", cellSizeM: 3.5e-7, start: "top-up" }, shifted);
      if (refused.start.bodyCells[0] !== passing.start.bodyCells[0] || refused.start.bodyCells[1] !== passing.start.bodyCells[1]) continue;
      expect(refused.start.refusal).toMatch(/^v5a-0p35-c7-basal: the top-up fraction f0 = .* lies outside \[0, 1 - 1e-12\), so the row is refused \(V5 item 3\)$/);
      expect(refused.start.initialFill).toBeNull();
      const cylinder = harnessV5Cylinder(shifted.t1Shape, shifted.m1M3);
      const copy = harnessV5TopUp(harnessGrid(harnessV5GridSpec(cylinder, shifted.m1M3, shifted.m2M3, 3.5e-7)), cylinder, shifted.m1M3);
      expect(copy.admissible).toBe(false);
    }
    // At exactly the floor cylinder's volume f0 = 0 is admissible; it is the lower bound.
    const floorOnly = { ...interval, m1M3: 2 * passing.start.floorHalfM3 };
    const zero = v5AxiSetup({ id: "z", cellSizeM: 3.5e-7, start: "top-up" }, floorOnly);
    if (zero.start.bodyCells[0] === passing.start.bodyCells[0] && zero.start.bodyCells[1] === passing.start.bodyCells[1]) {
      expect(zero.start.f0).toBe(0);
      expect(zero.start.refusal).toBeNull();
    }
  });
});

/** A constructed oracle record (the fields item 3 and the checks read). */
function record(index: number, t: number, mass: number, fillLedger: number, clip: number, shape: { readonly zLayers: number; readonly r: number; readonly nCentral: number }, last = false): V5OracleUpdate {
  return {
    index,
    tick: index,
    simTimeSeconds: t,
    attachedCount: Math.floor(mass),
    partialFill: mass - Math.floor(mass),
    geometricMass: mass,
    fillLedger,
    saturationClippedFill: clip,
    holeFillDeficit: 0,
    holeFillCountTotal: 0,
    shape: { ...shape, cOverCircumradius: shape.zLayers / 2 / Math.sqrt(shape.r * shape.r + shape.r + 1 / 3) },
    contact: false,
    boundaryPixels: [10, 12, 4, 3],
    demandRateSitesPerS: [3, 4, 0, 2],
    demandRateTotalSitesPerS: 9,
    relaxation: { sweeps: 100, converged: true, residual: 5e-10, divergenceResidual: 5e-8, shellClampDiagnostic: 0, surfaceExchangeDiagnostic: 0, smootherDriftDiagnostic: 0, minLocalSurfaceExchangeDiagnostic: 0 },
    surface: last ? null : { attachedNow: 0, maxKineticFillIncrement: 0.1, holeFillCount: 0, deltaTimeSeconds: 0.1, stalled: false, skippedUnconverged: false },
  };
}

describe("V5 item 3 through both copies on constructed records: the interval, the readings of v5s-c7, the ratio and compactness", () => {
  const shape = { zLayers: 7, r: 6, nCentral: 121 };
  // Masses cross 1000 exactly at record 2 (inclusive) and 4000 at record 5.
  const oracle = [
    record(0, 0, 19, 0, 0, shape),
    record(1, 1, 900, 881, 30, shape),
    record(2, 2, 1000, 981, 34, shape),
    record(3, 3, 2500, 2481, 80, shape),
    record(4, 4, 3999.5, 3980.5, 120, shape),
    record(5, 5, 4004, 3985, 125, shape, true),
  ];

  it("reads the interval at the first records reaching each threshold (inclusive), with G, D and P recomputed here; null when one is never reached", () => {
    const mine = v5IntervalOf(oracle, [1000, 4000])!;
    const theirs = harnessV5Interval(oracle as unknown as HarnessV5Record[], [1000, 4000])!;
    expect(JSON.stringify(theirs)).toBe(JSON.stringify(mine));
    expect([mine.t1Index, mine.t2Index, mine.t1, mine.t2, mine.endTimeS]).toEqual([2, 5, 2, 5, 3]);
    const site = (Math.sqrt(3) / 2) * 3.5e-7 * 3.5e-7 * 3.5e-7;
    expect(V5_SITE_VOLUME_M3).toBe(site);
    expect(HARNESS_V5_SITE_VOLUME_M3).toBe(site);
    expect(site).toBe(3.71308391872578e-20);
    expect(mine.geometricGrowthM3).toBe(4004 * site - 1000 * site);
    expect(mine.demandM3).toBe((19 + 3985 + 125 - (19 + 981 + 34)) * site);
    expect(mine.placedM3).toBe((3985 - 981) * site);
    expect(mine.t1Shape).toEqual(shape);
    expect(v5IntervalOf(oracle, [1000, 5000])).toBeNull();
    expect(harnessV5Interval(oracle as unknown as HarnessV5Record[], [1000, 5000])).toBeNull();
  });

  it("reads v5s-c7 by the rule: linear between the first bracketing starts, weight 0 on equal times, none after the last start; the equal start on mass", () => {
    const against = v5IntervalOf(oracle, [1000, 4000])!;
    // The cfl 0.05 row: faster, with a repeated start time (a zero-time update) at t = 2.5.
    const stepping = [
      record(0, 0, 19, 0, 0, shape),
      record(1, 1.5, 950, 931, 20, shape),
      record(2, 2.5, 1300, 1281, 30, shape),
      record(3, 2.5, 1350, 1331, 31, shape),
      record(4, 4.5, 3500, 3481, 70, shape),
      record(5, 6, 4600, 4581, 95, shape, true),
    ];
    const mine = v5SteppingReadings(stepping, against);
    const theirs = harnessV5Stepping(stepping as unknown as HarnessV5Record[], against);
    expect(JSON.stringify(theirs)).toBe(JSON.stringify(mine));
    // The equal start: mass 1000 between records 1 and 2, w = 50/350.
    const w1 = (1000 - 950) / (1300 - 950);
    expect(mine.equalStartS).toBe(1.5 + w1 * (2.5 - 1.5));
    const t1p = mine.equalStartS!;
    // The window's end, t1' + 3, lies between records 4 and 5.
    const readAt = (t: number, k: number): readonly [number, number] => {
      const a = stepping[k - 1]!;
      const b = stepping[k]!;
      const w = (t - a.simTimeSeconds) / (b.simTimeSeconds - a.simTimeSeconds);
      return [a.geometricMass + w * (b.geometricMass - a.geometricMass), 19 + a.fillLedger + a.saturationClippedFill + w * (19 + b.fillLedger + b.saturationClippedFill - (19 + a.fillLedger + a.saturationClippedFill))];
    };
    const start = readAt(t1p, 2);
    const end = readAt(t1p + 3, 5);
    expect(mine.equalStart!.growthSites).toBe(end[0] - start[0]);
    expect(mine.equalStart!.xG).toBe((end[0] - start[0]) / (4004 - 1000) - 1);
    expect(mine.equalStart!.xD).toBe((end[1] - start[1]) / (19 + 3985 + 125 - (19 + 981 + 34)) - 1);
    // Fixed time: t = 2 between records 1 and 2; t = 5 between 4 and 5.
    const fixedStart = readAt(2, 2);
    const fixedEnd = readAt(5, 5);
    expect(mine.fixedTime.growthSites).toBe(fixedEnd[0] - fixedStart[0]);
    // At t = 2.5 the first bracketing pair is (1, 2), so the reading is record 2's; weight 0 on the equal pair (2, 3) is never reached.
    expect(v5SteppingReadings(stepping, { ...against, t1: 2.5, t2: 2.5, endTimeS: 0 }).fixedTime.growthSites).toBe(0);
    // After the last recorded start there is no reading.
    const short = v5SteppingReadings(stepping.slice(0, 5), against);
    expect(short.equalStart!.growthSites).toBeNull();
    expect(short.equalStart!.xG).toBeNull();
    expect(JSON.stringify(harnessV5Stepping(stepping.slice(0, 5) as unknown as HarnessV5Record[], against))).toBe(JSON.stringify(short));
    // A pair of equal times reads with weight 0: a reading at 2.5 from a run whose first bracketing pair has equal times.
    const flat = [record(0, 0, 19, 0, 0, shape), record(1, 2.5, 1000, 981, 34, shape), record(2, 2.5, 1100, 1081, 36, shape), record(3, 9, 5000, 4981, 140, shape, true)];
    const flatReading = v5SteppingReadings(flat, { ...against, t1: 2.5, t2: 2.5, endTimeS: 0 });
    expect(flatReading.fixedTime.growthSites).toBe(0);
    expect(flatReading.equalStartS).toBe(2.5);
  });

  it("computes the ratio over G, D and P from the same states in both copies, and c/a_c identically", () => {
    const interval = v5IntervalOf(intervalPoints("c7"), [1000, 4000])!;
    const setup = v5AxiSetup({ id: "c", cellSizeM: 3.5e-7, start: "top-up" }, interval);
    const grid = setup.grid;
    const copyGrid = harnessGrid(harnessV5GridSpec(harnessV5Cylinder(interval.t1Shape, interval.m1M3), interval.m1M3, interval.m2M3, 3.5e-7));
    // A constructed end state: the floor cylinder grown by its boundary cells, with a partial fill above.
    const end = Uint8Array.from(setup.start.filled);
    const fill = new Float64Array(grid.nr * grid.nz);
    for (const p of setup.start.boundary!) end[p] = 1;
    fill[grid.nr * (setup.start.bodyCells[1] + 1)] = 0.375;
    const endVolume = v5StateVolumeM3(grid, end, fill);
    expect(harnessV5StateVolume(copyGrid, setup.start.filled, setup.start.initialFill!)).toBe(v5StateVolumeM3(grid, setup.start.filled, setup.start.initialFill!));
    expect(harnessV5StateVolume(copyGrid, end, fill)).toBe(endVolume);
    let half = 0;
    for (let p = 0; p < grid.nr * grid.nz; p++) half += end[p] === 1 ? ringVolumeAt(grid, p) : fill[p]! * ringVolumeAt(grid, p);
    expect(endVolume).toBe(2 * half);
    // The row's own start volume: the start crystal's plus the start fill's, m1 exactly (the solver's ledger sums them so).
    let crystalHalf = 0;
    let fillHalf = 0;
    for (let p = 0; p < grid.nr * grid.nz; p++) {
      if (setup.start.filled[p] === 1) crystalHalf += ringVolumeAt(grid, p);
      if (setup.start.initialFill![p] !== 0) fillHalf += setup.start.initialFill![p]! * ringVolumeAt(grid, p);
    }
    const startVolume = harnessV5StartVolume(copyGrid, setup.start.filled, setup.start.initialFill!);
    expect(startVolume).toBe(2 * (crystalHalf + fillHalf));
    expect(startVolume).toBe(interval.m1M3);
    const ratio = (endVolume - startVolume) / interval.geometricGrowthM3;
    expect(ratio).toBeGreaterThan(0);
    // c/a_c: the protocol's formula, both copies, at the bound and its neighbours.
    for (const [zLayers, r] of [[7, 6], [15, 9], [9, 4], [1, 2]] as const) {
      const expected = zLayers / 2 / Math.sqrt(r * r + r + 1 / 3);
      expect(v5CompactnessOf({ zLayers, r })).toBe(expected);
      expect(harnessV5Compactness({ zLayers, r })).toBe(expected);
    }
    expect(harnessV5Compactness({ zLayers: 7, r: 6 })).toBeCloseTo(0.537931, 6);
  });
});

/** The double just above (direction 1) or below (-1) a positive x. */
function neighbour(x: number, direction: 1 | -1): number {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, x);
  view.setBigUint64(0, view.getBigUint64(0) + BigInt(direction));
  return view.getFloat64(0);
}

describe("V5 item 5's mark and verdict at 0.9 and 1.1 and their neighbouring doubles", () => {
  /** A minimal scored table row with a ratio (every check passing). */
  function axiRow(id: string, ratio: number, extra: Partial<V5AxiTableRow> = {}): V5AxiTableRow {
    const registered = v5Case(id) as V5AxiCase;
    return {
      id,
      family: registered.family,
      role: registered.role,
      interval: registered.interval,
      gridTag: registered.gridTag,
      cellSizeM: registered.cellSizeM,
      facet: registered.facet,
      startRule: registered.start,
      heldOut: registered.heldOut,
      description: "",
      status: "scored",
      refusal: null,
      failure: null,
      source: "",
      rowSha256: "",
      fieldSha256: "",
      eventsSha256: "",
      oracleSha256: "",
      checks: [{ check: "S", passed: true, value: 0, limit: 1e-12, detail: "" }],
      checksPassed: true,
      counted: true,
      start: null,
      readings: { startVolumeM3: 1, endVolumeM3: 1 + ratio, growthM3: ratio, ratio, ratioOverDemand: ratio, ratioOverPlaced: ratio },
      insideMark: null,
      producerRatio: ratio,
      probe: null,
      nearTwin: null,
      solves: null,
      wallSeconds: 1,
      peakResidentKiB: 1,
      ...extra,
    };
  }
  function oracleRow(id: string, o3: boolean): V5OracleTableRow {
    const registered = v5Case(id) as V5OracleCase;
    return {
      id,
      family: registered.family,
      role: registered.role,
      interval: registered.interval,
      heldOut: registered.heldOut,
      description: "",
      status: "scored",
      refusal: null,
      source: "",
      rowSha256: "",
      eventsSha256: "",
      records: 1,
      end: { kind: "registered", reason: "" },
      checks: [{ check: "O3", passed: o3, value: null, limit: null, detail: "" }],
      checksPassed: true,
      o3Deciding: registered.o3Deciding,
      counted: true,
      intervalReading: null,
      compactness: null,
      boxFillAtT1: null,
      classes: null,
      probe: null,
      wallSeconds: 1,
      peakResidentKiB: 1,
    };
  }
  /** Every registered row scored; the marked rows at `marked`, control (a) failing S, control (b) outside. */
  function verdictAt(marked: number, overrides: Record<string, Partial<V5AxiTableRow>> = {}, o3 = true) {
    const oracle = new Map<string, V5OracleTableRow>();
    const axi = new Map<string, V5AxiTableRow>();
    for (const row of V5_ROSTER.cases) {
      if (row.kind === "oracle") oracle.set(row.id, oracleRow(row.id, row.id === "v5o-c7" ? o3 : false));
      else {
        const ratio = V5_ROSTER.verdict.marked.includes(row.id) || V5_ROSTER.verdict.literal.includes(row.id) ? marked : row.family === "v5k" ? 1.4 : 1;
        const failS = row.family === "v5c";
        axi.set(row.id, axiRow(row.id, ratio, { checks: [{ check: "S", passed: !failS, value: 0, limit: 1e-12, detail: "" }], ...overrides[row.id] }));
      }
    }
    return v5Verdict(oracle, axi, V5_ROSTER);
  }

  it("is met at 0.9 and 1.1 exactly and unmet at the doubles just outside, as 0.9 <= ratio <= 1.1 in float64", () => {
    expect(Math.abs(1.1 - 1) <= 0.1).toBe(false);
    for (const inside of [0.9, 1.1, neighbour(0.9, 1), neighbour(1.1, -1), 1]) {
      const verdict = verdictAt(inside);
      expect(verdict.met, String(inside)).toBe(true);
      expect(verdict.g4Reading).toBe("met");
      expect(verdict.literal.met).toBe(true);
      expect(verdict.marked.every((row) => row.inside)).toBe(true);
    }
    for (const outside of [neighbour(0.9, -1), neighbour(1.1, 1)]) {
      const verdict = verdictAt(outside);
      expect(verdict.met, String(outside)).toBe(false);
      expect(verdict.unmetBecause[0]).toMatch(/^v5a-0p04375-c7-basal reads .*, not inside \[0\.9, 1\.1\]$/);
      expect(verdict.literal.met).toBe(false);
    }
  });

  it("is unmet when v5o-c7 fails O3, a control does not fail as item 7 requires, or a row is not scored; the v6 rows inside the mark only change the statement", () => {
    expect(verdictAt(1.0, {}, false).unmetBecause).toContain("v5o-c7 fails O3");
    // Control (a) passing S, control (b) inside the mark, its counterpart outside.
    expect(verdictAt(1.0, { "v5c-0p35-c7-basal": { checks: [{ check: "S", passed: true, value: 0, limit: 1e-12, detail: "" }] } }).met).toBe(false);
    expect(verdictAt(1.0, { "v5k-0p04375-c7": { readings: { startVolumeM3: 1, endVolumeM3: 2, growthM3: 1.05, ratio: 1.05, ratioOverDemand: 1, ratioOverPlaced: 1 } } }).controls.b.outsideMark).toBe(false);
    const notScored = verdictAt(1.0, { "v5a-0p175-a6-prism": { status: "not-converged" } });
    expect(notScored.met).toBe(false);
    expect(notScored.rowsNotScored).toEqual(["v5a-0p175-a6-prism is not-converged"]);
    // A failing check on a reported row leaves V5 unmet; S failing on control (a) does not.
    const failing = verdictAt(1.0, { "v5a-0p35-a7-basal": { checks: [{ check: 8, passed: false, value: 1, limit: 1e-12, detail: "" }] } });
    expect(failing.failingChecks).toEqual(["v5a-0p35-a7-basal check 8"]);
    expect(failing.met).toBe(false);
    expect(verdictAt(1.0).failingChecks).toEqual([]);
    // v6 inside the mark: the statement changes, the verdict does not.
    const v6 = verdictAt(1.0, { "v5a-0p04375-c6-basal": { readings: { startVolumeM3: 1, endVolumeM3: 2, growthM3: 1, ratio: 1.05, ratioOverDemand: 1, ratioOverPlaced: 1 } } });
    expect(v6.v6Reason.failed).toBe(true);
    expect(v6.met).toBe(true);
    expect(verdictAt(1.0).v6Reason.failed).toBe(true);
    const separated = verdictAt(1.0, {
      "v5a-0p04375-c6-basal": { readings: { startVolumeM3: 1, endVolumeM3: 2, growthM3: 1.17, ratio: 1.17, ratioOverDemand: 1, ratioOverPlaced: 1 } },
      "v5a-0p04375-c6-prism": { readings: { startVolumeM3: 1, endVolumeM3: 2, growthM3: 1.16, ratio: 1.16, ratioOverDemand: 1, ratioOverPlaced: 1 } },
    });
    expect(separated.v6Reason.failed).toBe(false);
    expect(separated.met).toBe(true);
  });
});

/** An N16 oracle case: v5o-c7's options at N16, stopping at a small mass (a few production updates). */
function n16Case(policy: V5OracleCase["surfacePolicy"]): V5OracleCase {
  return { ...(v5Case("v5o-c7") as V5OracleCase), id: `n16-${policy}`, surfacePolicy: policy, dims: 16, thresholdsSites: [22, 30], stop: { kind: "mass", thresholdSites: 30 }, probe: null };
}

describe("V5 oracle driver at N16 for a few production updates (item 2; O1, O2 and O4)", () => {
  for (const policy of ["balance-hv-facet-v7", "aggregate-hv-g1h1-v6"] as const) {
    it(`${policy}: records every reading before the advance and passes O1, O2 and O4`, () => {
      const row = n16Case(policy);
      const run = runV5Oracle(row);
      const records = run.updates as unknown as HarnessV5Record[];
      expect(run.end.kind).toBe("registered");
      expect(run.updates.length).toBeGreaterThanOrEqual(3);
      expect(run.derived.seedSites).toBe(19);
      // Item 2's options, every one explicit; the mode records hold the fifteen keys a production solver reports.
      expect(run.options).toEqual(v5OracleOptions(row));
      expect(Object.keys(run.options)).toHaveLength(18);
      expect(Object.keys(run.modes.atConstruction).sort()).toEqual([...HARNESS_V5_MODE_KEYS].sort());
      expect(Object.keys(run.modes.atStop).sort()).toEqual([...HARNESS_V5_MODE_KEYS].sort());
      expect(run.modes.atConstruction.lastUpdateKind).toBeNull();
      expect(run.modes.atStop.lastUpdateKind).toBe("fill-cfl");
      // The record's own instant: mass = attached + partial, the partial grows from the start, and the
      // stop's record is not advanced; every earlier record is.
      run.updates.forEach((update, k) => {
        expect(update.index).toBe(k);
        expect(update.tick).toBe(k);
        expect(update.geometricMass).toBe(update.attachedCount + update.partialFill);
        expect(update.surface === null).toBe(k === run.updates.length - 1);
        expect(update.boundaryPixels.reduce((sum, value) => sum + value, 0)).toBeGreaterThan(0);
      });
      expect(run.updates[1]!.partialFill).toBeGreaterThan(0);
      expect(run.updates[1]!.simTimeSeconds).toBe(run.updates[0]!.surface!.deltaTimeSeconds);
      const o1 = checkV5O1(records);
      const o2 = checkV5O2(row.stop, records, run.end);
      const o4 = checkV5O4(row, { options: run.options, seedSites: run.derived.seedSites, modes: run.modes });
      expect(o1.passed, o1.detail).toBe(true);
      expect(o1.value!).toBeLessThan(1e-12);
      expect(o2.passed, o2.detail).toBe(true);
      expect(o4.passed, o4.detail).toBe(true);
    });
  }
});

describe("O2's and O4's refusals by name, each beside a passing counterpart", () => {
  const row = n16Case("balance-hv-facet-v7");
  const run = runV5Oracle(row);
  const records = run.updates as unknown as HarnessV5Record[];
  const published = { options: run.options, seedSites: run.derived.seedSites, modes: run.modes };
  const mutate = (k: number, change: (record: HarnessV5Record) => HarnessV5Record): HarnessV5Record[] => records.map((entry, index) => (index === k ? change(entry) : entry));

  it("O2: the counterpart passes; each clause fails by name", () => {
    expect(checkV5O2(row.stop, records, run.end).passed).toBe(true);
    const cases: ReadonlyArray<readonly [string, HarnessV5Record[], RegExp, typeof run.end?]> = [
      ["not converged", mutate(1, (r) => ({ ...r, relaxation: { ...r.relaxation, converged: false } })), /record 1's relaxation is not converged/],
      ["residual", mutate(1, (r) => ({ ...r, relaxation: { ...r.relaxation, residual: 1e-9 } })), /record 1's residual 1e-9 is not under 1e-9/],
      ["divergence", mutate(1, (r) => ({ ...r, relaxation: { ...r.relaxation, divergenceResidual: 1e-7 } })), /record 1's divergence 1e-7 is not under 1e-7/],
      ["layers", mutate(1, (r) => ({ ...r, shape: { ...r.shape, zLayers: 17 } })), /record 1 has 17 layers/],
      ["contact", mutate(1, (r) => ({ ...r, contact: true })), /record 1 has a domain contact/],
      ["stall", mutate(1, (r) => ({ ...r, surface: { ...r.surface!, stalled: true } })), /update 1 stalled/],
      ["early stop", mutate(1, (r) => ({ ...r, geometricMass: 30 })), /record 1 meets the stop rule before the last record/],
      ["late stop", mutate(records.length - 1, (r) => ({ ...r, geometricMass: 29.5 })), /the last record \d+ does not meet the stop rule/],
      ["advanced stop", mutate(records.length - 1, (r) => ({ ...r, surface: { stalled: false, deltaTimeSeconds: 0.1 } })), /the stop's record was advanced/],
      ["order", mutate(1, (r) => ({ ...r, tick: 2 })), /record 1 carries index 1 and update count 2/],
    ];
    for (const [label, mutated, pattern] of cases) {
      const result = checkV5O2(row.stop, mutated, run.end);
      expect(result.passed, label).toBe(false);
      expect(result.detail, label).toMatch(pattern);
    }
    const invalid = checkV5O2(row.stop, records, { kind: "invalid", reason: "the relaxation of update 4 did not converge", relaxation: {}, error: null });
    expect(invalid.passed).toBe(false);
    expect(invalid.detail).toMatch(/the row ended invalid: the relaxation of update 4 did not converge/);
  });

  it("O4: the counterpart passes; an extra, changed or missing option, a seed other than 19 and each mode clause fail by name", () => {
    expect(checkV5O4(row, published).passed).toBe(true);
    const withOptions = (options: Record<string, unknown>) => ({ ...published, options });
    const withMode = (which: "atConstruction" | "atStop", change: Record<string, unknown>, drop?: string) => {
      const record: Record<string, unknown> = { ...(published.modes[which] as unknown as Record<string, unknown>), ...change };
      if (drop !== undefined) delete record[drop];
      return { ...published, modes: { ...published.modes, [which]: record } };
    };
    const cases: ReadonlyArray<readonly [string, Parameters<typeof checkV5O4>[1], RegExp]> = [
      ["test hook", withOptions({ ...run.options, testMode: true }), /the options hold keys .*testMode.*, not item 2's/],
      ["override", withOptions({ ...run.options, testAlphaOverride: 1 }), /testAlphaOverride/],
      ["mode option", withOptions({ ...run.options, steppingMode: "event" }), /steppingMode/],
      ["divTol", withOptions({ ...run.options, divTol: 1e-6 }), /option divTol is 0\.000001, not item 2's 1e-7/],
      ["missing farField", withOptions(Object.fromEntries(Object.entries(run.options).filter(([key]) => key !== "farField"))), /option farField is undefined/],
      ["seed", { ...published, seedSites: 20 }, /the seed has 20 sites, not 19/],
      ["fourteen keys", withMode("atStop", {}, "lastRelaxationRestarts"), /the mode record at the stop holds keys .*, not the fifteen/],
      ["sixteen keys", withMode("atConstruction", { extra: 0 }), /the mode record at construction holds keys .*, not the fifteen/],
      ["stepping", withMode("atStop", { steppingMode: "event" }), /steppingMode at the stop is "event"/],
      ["relaxation", withMode("atConstruction", { relaxationMode: "accelerated" }), /relaxationMode at construction is "accelerated"/],
      ["zero crossing", withMode("atStop", { boundaryZeroCrossing: "complete" }), /boundaryZeroCrossing at the stop is "complete"/],
      ["cflFill", withMode("atStop", { cflFill: 0.05 }), /cflFill at the stop is 0\.05, not 0\.1/],
      ["count", withMode("atStop", { farFieldUpdates: 1 }), /farFieldUpdates at the stop is 1, not 0/],
      ["update kind", withMode("atStop", { lastUpdateKind: "topology" }), /lastUpdateKind at the stop is "topology", not fill-cfl/],
    ];
    for (const [label, input, pattern] of cases) {
      const result = checkV5O4(row, input);
      expect(result.passed, label).toBe(false);
      expect(result.detail, label).toMatch(pattern);
    }
    // The wall-clock key's value is never read: any number there passes.
    expect(checkV5O4(row, withMode("atStop", { lastRelaxationExtrapolationMilliseconds: 12345.6 })).passed).toBe(true);
  });
});

// The synthetic pipeline: oracle rows built from the probe's case C v7 run (times, masses and shapes as the
// extract holds them, so item 6 reads equal; ledgers that close O1), the stepping row from it at earlier times,
// and four solver-axi rows at 0.35 um grown from v5o-c7's record by the producers. No held-out row is grown.

function sha256(text: string | Buffer): string {
  return createHash("sha256").update(text).digest("hex");
}

function encodeArrays(arrays: ReadonlyArray<{ readonly name: string; readonly data: Float64Array }>): Buffer {
  const buffer = Buffer.alloc(arrays.reduce((sum, array) => sum + array.data.length, 0) * 8);
  let offset = 0;
  for (const { data } of arrays) for (const value of data) offset = buffer.writeDoubleLE(value, offset);
  return buffer;
}

function runBlock(commit = "c0ffee", clean = true): V5RunRecord {
  return {
    command: "synthetic",
    node: process.version,
    host: { platform: "test", arch: "test", cpuModel: "test" },
    startedAt: "",
    finishedAt: "",
    wallSeconds: 1,
    peakResidentKiB: 1,
    commit,
    clean,
    treeAtStart: { commit, clean },
    treeAtEnd: { commit, clean },
    solveSeconds: 1,
  };
}

function syntheticOracle(registered: V5OracleCase, updates: V5OracleUpdate[], modes: V5OracleRun["modes"]): V5RowInput {
  const solved = {
    case: registered,
    run: {
      options: v5OracleOptions(registered),
      derived: { seedSites: 19, vKinMS: 1, x0M: 1, mIceLedger: 1 },
      modes: { atConstruction: { ...modes.atConstruction, cflFill: registered.cflFill }, atStop: { ...modes.atStop, cflFill: registered.cflFill } },
      updates,
      end: { kind: "registered" as const, reason: "synthetic", relaxation: null, error: null },
    },
    solveSeconds: 1,
  };
  const eventsFile = v5OracleEventsFile(solved);
  const eventsText = JSON.stringify(eventsFile);
  const events = { file: `${registered.id}.events.json`, bytes: Buffer.byteLength(eventsText), sha256: sha256(eventsText) };
  const row = assembleV5OracleRow(solved, eventsFile, events, runBlock());
  const rowText = JSON.stringify(row);
  return { source: `synthetic/${registered.id}.row.json`, rowSha256: sha256(rowText), row, field: null, events: { sha256: events.sha256, bytes: events.bytes, record: JSON.parse(eventsText) } };
}

function syntheticAxi(registered: V5AxiCase, oracle: V5RowInput): V5RowInput {
  const solved = solveV5AxiCase(registered, oracle as never);
  const arrays = v5AxiFieldArrays(solved);
  const bytes = encodeArrays(arrays);
  const field = { file: `${registered.id}.field.f64`, bytes: bytes.length, sha256: sha256(bytes), layout: arrays.map((array) => ({ name: array.name, length: array.data.length })) };
  const eventsFile = v5AxiEventsFile(solved);
  const eventsText = JSON.stringify(eventsFile);
  const events = { file: `${registered.id}.events.json`, bytes: Buffer.byteLength(eventsText), sha256: sha256(eventsText) };
  const row = assembleV5AxiRow(solved, eventsFile, field, events, runBlock());
  return {
    source: `synthetic/${registered.id}.row.json`,
    rowSha256: sha256(JSON.stringify(row)),
    row,
    field: { sha256: field.sha256, bytes: field.bytes, arrays: new Map(arrays.map((array) => [array.name, Float64Array.from(array.data)])) },
    events: { sha256: events.sha256, bytes: events.bytes, record: JSON.parse(eventsText) },
  };
}

function fakeRegression(ids: readonly string[]): RegressionInput {
  return {
    committed: new Map(ids.map((id) => [id, { sha256: `d-${id}`, bytes: 8 }])),
    rerun: new Map(ids.map((id) => [id, { recorded: { sha256: `d-${id}`, bytes: 8 }, file: { sha256: `d-${id}`, bytes: 8 } }])),
  };
}

const V4_NINE = ["v4t-0p4", "v4t-0p2", "v4t-0p1", "v4u-0p4", "v4u-0p2", "v4u-0p1", "v4k-0p4", "v4k-0p2", "v4k-0p1"];

describe("V5 table over a synthetic roster (items 5 to 7) and R's refusals by name", () => {
  const modes = runV5Oracle(n16Case("balance-hv-facet-v7")).modes;
  const e2 = EXTRACT.runs["e2"]!;
  const t1Index = e2.t1.tick - 1;
  const build = (scale: number, extendTo: number | null): V5OracleUpdate[] => {
    const raw = e2.records.map((entry) => ({ t: entry["tBefore"]! * scale, mass: entry["massBeforeSites"]!, zLayers: entry["zLayers"]!, r: entry["rCentral"]! }));
    if (extendTo !== null) {
      // Continue the last step until a start lies at or after the stop time.
      while (raw[raw.length - 1]!.t < extendTo) {
        const a = raw[raw.length - 2]!;
        const b = raw[raw.length - 1]!;
        raw.push({ t: b.t + (b.t - a.t), mass: b.mass + (b.mass - a.mass), zLayers: b.zLayers, r: b.r });
      }
    }
    return raw.map((entry, k) =>
      record(k, entry.t, entry.mass, entry.mass - 19, 0.035 * (entry.mass - 19), { zLayers: entry.zLayers, r: entry.r, nCentral: k === t1Index ? 121 : 3 * entry.r * entry.r + 3 * entry.r + 1 }, k === raw.length - 1),
    ).map((entry, k, all) => (k < all.length - 1 ? { ...entry, surface: { ...entry.surface!, deltaTimeSeconds: all[k + 1]!.simTimeSeconds - entry.simTimeSeconds } } : entry));
  };
  const o7 = v5Case("v5o-c7") as V5OracleCase;
  const s7 = v5Case("v5s-c7") as V5OracleCase;
  const oracleInput = syntheticOracle(o7, build(1, null), modes);
  const steppingInput = syntheticOracle(s7, build(0.98, 14.648307646109096), modes);
  const k035: V5AxiCase = { ...(v5Case("v5k-0p04375-c7") as V5AxiCase), id: "v5k-0p35-c7", gridTag: "0p35", cellSizeM: 3.5e-7 };
  const axiCases = [v5Case("v5a-0p35-c7-basal") as V5AxiCase, v5Case("v5a-0p35-c7-prism") as V5AxiCase, v5Case("v5c-0p35-c7-basal") as V5AxiCase, k035];
  const roster: V5Roster = {
    cases: [o7, s7, ...axiCases],
    verdict: {
      ...V5_ROSTER.verdict,
      marked: ["v5a-0p35-c7-basal", "v5a-0p35-c7-prism"],
      literal: ["v5a-0p35-c7-basal", "v5a-0p35-c7-prism"],
      v6Rows: [],
      controlA: [{ row: "v5c-0p35-c7-basal", counterpart: "v5a-0p35-c7-basal" }],
      controlB: { row: "v5k-0p35-c7", counterparts: ["v5a-0p35-c7-basal", "v5a-0p35-c7-prism"] },
      estimateRows: ["v5a-0p35-c7-basal", "v5a-0p35-c7-prism"],
    },
    forecasts: V5_ROSTER.forecasts,
  };
  const axiInputs = axiCases.map((registered) => syntheticAxi(registered, oracleInput));
  const inputs: V5RowInput[] = [oracleInput, steppingInput, ...axiInputs];
  const regression = { v1v3: fakeRegression(AXI_CASES.map((row) => row.id)), v1b: fakeRegression(V1B_CASES.map((row) => row.id)), v4Fields: fakeRegression(V4_NINE), v4Events: fakeRegression(V4_NINE), v4Ids: V4_NINE };
  const own = { commit: "c0ffee", clean: true, node: process.version, pinnedNode: process.version, regressionNodes: [process.version] };
  // The committed probe records the table reads (the extract and the comparison files the roster names).
  const scratch = new Map<string, unknown>(v5ScratchFiles(roster).map((file) => [file, JSON.parse(readFileSync(new URL(`../../${file}`, import.meta.url), "utf8"))]));
  const assemble = (rows: readonly V5RowInput[], check11: typeof regression | null = regression, records: ReadonlyMap<string, unknown> = scratch) => assembleV5Table(rows, check11, records, own, roster);
  const table = assemble(inputs);

  it("assembles: item 6 equal on v5o-c7, the probe's ratios at 0.35 um, every check passing but S on control (a)", () => {
    const oracle = table.oracleRows.find((row) => row.id === "v5o-c7")!;
    expect(oracle.status).toBe("scored");
    expect(oracle.probe?.equal).toBe(true);
    expect(oracle.probe?.recordsCompared).toBe(259);
    expect(oracle.checks.map((check) => [check.check, check.passed])).toEqual([["O1", true], ["O2", true], ["O3", true], ["O4", true]]);
    expect(oracle.intervalReading?.t1).toBe(5.714469007113987);
    expect(oracle.intervalReading?.geometricGrowthM3).toBe(probeCmp("e2-1000-4000-C.json").dmOracle);
    expect(oracle.compactness?.least).toBeCloseTo(0.537931, 6);
    expect(oracle.compactness?.largest).toBeCloseTo(0.789109, 6);
    const basal = table.axiRows.find((row) => row.id === "v5a-0p35-c7-basal")!;
    const prism = table.axiRows.find((row) => row.id === "v5a-0p35-c7-prism")!;
    expect(basal.readings?.ratio).toBe(0.91205281377894);
    expect(prism.readings?.ratio).toBe(0.9042061151032739);
    expect(basal.probe?.within).toBe(true);
    expect(basal.start?.startError).toBe(0);
    expect(basal.checks.map((check) => [check.check, check.passed])).toEqual([["S", true], [1, true], [2, true], [3, true], [7, true], [8, true]]);
    const centre = table.axiRows.find((row) => row.id === "v5c-0p35-c7-basal")!;
    expect(centre.checks.find((check) => check.check === "S")?.passed).toBe(false);
    expect(centre.checks.filter((check) => check.check !== "S").every((check) => check.passed)).toBe(true);
    expect(centre.readings?.ratio).toBe(0.9238212495519164);
    expect(centre.start?.startError).toBeCloseTo(0.04291, 5);
    const constant = table.axiRows.find((row) => row.id === "v5k-0p35-c7")!;
    expect(constant.checks.every((check) => check.passed)).toBe(true);
    expect(constant.insideMark).toBe(false);
    // The literal rows read inside, both controls fail as required, and the verdict is met on the synthetic roster.
    expect(table.verdict.controls.allFailAsRequired).toBe(true);
    expect(table.verdict.met).toBe(true);
    // The stepping row reads faster growth from an equal start (times scaled by 0.98).
    expect(table.stepping.coversT2).toBe(true);
    expect(table.stepping.equalStart?.xG).toBeGreaterThan(0);
    expect(table.stepping.fixedTime?.xG).toBeGreaterThan(0);
    expect(table.stepping.ratios.find((entry) => entry.id === "v5a-0p35-c7-basal")?.overEqualStart).toBeLessThan(0.91205281377894);
    expect(table.estimate.rows[0]?.value).toBe(probeCmp("e2-1000-4000-C.json").dmOracle / basal.readings!.growthM3 - 1);
  });

  it("refuses a duplicate, unregistered or missing id, an unclean tree and mixed commits by name; the counterpart has none", () => {
    expect(v5InputProblems(inputs, roster)).toEqual([]);
    const duplicate = [...inputs, { ...inputs[2]!, source: "elsewhere/v5a-0p35-c7-basal.row.json" }];
    expect(() => assemble(duplicate)).toThrow(/v5a-0p35-c7-basal appears 2 times/);
    const stranger = [...inputs, { ...inputs[2]!, row: { ...(inputs[2]!.row as V5AxiRowRecord), id: "v5a-0p35-c7-other" } }];
    expect(() => assemble(stranger)).toThrow(/v5a-0p35-c7-other is not a registered V5 row/);
    expect(() => assemble(inputs.filter((input) => input.row.id !== "v5c-0p35-c7-basal"))).toThrow(/1 registered row\(s\) missing \(v5c-0p35-c7-basal\)/);
    const unclean = inputs.map((input, k) => (k === 3 ? { ...input, row: { ...(input.row as V5AxiRowRecord), run: runBlock("c0ffee", false) } } : input));
    expect(() => assemble(unclean)).toThrow(/run block names a tree that was not clean \(v5a-0p35-c7-prism\)/);
    const mixed = inputs.map((input, k) => (k === 1 ? { ...input, row: { ...(input.row as V5OracleRowRecord), run: runBlock("beef") } } : input));
    expect(() => assemble(mixed)).toThrow(/rows ran at different commits/);
  });

  it("refuses a solver-axi row whose recorded oracle digest is not its oracle record's, v5s-c7 without a start at or after t2, an item 6 difference and a failed check 11", () => {
    const stale = inputs.map((input) =>
      input.row.id === "v5a-0p35-c7-prism" ? { ...input, row: { ...(input.row as V5AxiRowRecord), oracle: { ...(input.row as V5AxiRowRecord).oracle, rowSha256: "0".repeat(64) } } } : input,
    );
    expect(() => assemble(stale)).toThrow(/v5a-0p35-c7-prism records oracle digest 0{64}, but v5o-c7's record is [0-9a-f]{64}/);
    const shortStepping = syntheticOracle(s7, build(0.98, null).slice(0, 250), modes);
    expect(() => assemble(inputs.map((input) => (input.row.id === "v5s-c7" ? shortStepping : input)))).toThrow(/v5s-c7 has no start at or after v5o-c7's t2/);
    const shifted = build(1, null).map((entry, k) => (k === 200 ? { ...entry, geometricMass: neighbour(entry.geometricMass, 1), fillLedger: neighbour(entry.geometricMass, 1) - 19 } : entry));
    const differing = syntheticOracle(o7, shifted, modes);
    const relinked = [differing, steppingInput, ...axiCases.map((registered) => syntheticAxi(registered, differing))];
    expect(() => assemble(relinked)).toThrow(/item 6 stops it, an oracle row differs from its probe run \(v5o-c7: record 200/);
    const broken = { ...regression, v4Events: { ...regression.v4Events, rerun: new Map([...regression.v4Events.rerun].map(([id, entry]) => [id, id === "v4u-0p2" ? { recorded: { sha256: "x", bytes: 8 }, file: { sha256: "x", bytes: 8 } } : entry])) } };
    expect(() => assemble(inputs, broken)).toThrow(/check 11 does not hold .*v4u-0p2: re-run field x/);
    expect(() => assemble(inputs, null)).toThrow(/the regression comparison \(check 11\) is missing/);
    // A missing check result (lesson B2): an oracle row's events file, a solver-axi row's field or events file.
    expect(() => assemble(inputs.map((input) => (input.row.id === "v5o-c7" ? { ...input, events: null } : input)))).toThrow(/v5o-c7's events file is missing, so its checks cannot be computed/);
    expect(() => assemble(inputs.map((input) => (input.row.id === "v5a-0p35-c7-basal" ? { ...input, field: null } : input)))).toThrow(/v5a-0p35-c7-basal's field file is missing/);
    expect(() => assemble(inputs.map((input) => (input.row.id === "v5a-0p35-c7-basal" ? { ...input, events: null } : input)))).toThrow(/v5a-0p35-c7-basal's events file is missing/);
    // The probe's side is read from the committed records: a roster constant one ulp off its record, or a record not read, is named.
    expect(v5ScratchFiles(roster)).toEqual([
      "evidence/phase10-axisymmetric-v5/probe/cmp/e2-1000-4000-A.json",
      "evidence/phase10-axisymmetric-v5/probe/cmp/e2-1000-4000-C.json",
      "evidence/phase10-axisymmetric-v5/probe/runs-extract.json",
    ]);
    expect(v5ScratchProblems(scratch, roster)).toEqual([]);
    const shiftedRoster: V5Roster = {
      ...roster,
      cases: roster.cases.map((row) => (row.id === "v5a-0p35-c7-prism" && row.kind === "solver-axi" ? { ...row, probe: { ...row.probe!, ratio: neighbour(row.probe!.ratio, 1) } } : row)),
    };
    expect(v5ScratchProblems(scratch, shiftedRoster)[0]).toMatch(/^v5a-0p35-c7-prism: the roster's ratio 0\.904206115103274 is not evidence\/phase10-axisymmetric-v5\/probe\/cmp\/e2-1000-4000-C\.json, results\[1\]\.ratioDm's 0\.9042061151032739$/);
    const missing = new Map(scratch);
    missing.delete("evidence/phase10-axisymmetric-v5/probe/cmp/e2-1000-4000-A.json");
    expect(() => assemble(inputs, regression, missing)).toThrow(/v5c-0p35-c7-basal: the committed record evidence\/phase10-axisymmetric-v5\/probe\/cmp\/e2-1000-4000-A\.json was not read/);
    // The full roster names the extract and twelve comparison files (C, E, A, both F of e2; C, E of p5 and p2; C, E, D of p1).
    expect(v5ScratchFiles()).toHaveLength(13);
    const full = new Map<string, unknown>(v5ScratchFiles().map((file) => [file, JSON.parse(readFileSync(new URL(`../../${file}`, import.meta.url), "utf8"))]));
    expect(v5ScratchProblems(full)).toEqual([]);
  });

  it("refuses an oracle row that fails O4 and a solver-axi row whose recorded ratio does not follow from its states", () => {
    const hooked = { ...oracleInput, row: { ...(oracleInput.row as V5OracleRowRecord), options: { ...(oracleInput.row as V5OracleRowRecord).options, testMode: true } } };
    const scored = scoreV5OracleRow(o7, hooked as V5RowInput, EXTRACT);
    expect(scored.status).toBe("refused");
    expect(scored.refusal).toMatch(/^O4: the options hold keys .*testMode/);
    expect(scoreV5OracleRow(o7, oracleInput, EXTRACT).status).toBe("scored");
    const basal = inputs[2]!;
    const recorded = basal.row as V5AxiRowRecord;
    const misread = { ...basal, row: { ...recorded, readings: { ...recorded.readings!, ratio: neighbour(neighbour(recorded.readings!.ratio, 1), 1) * (1 + 1e-11) } } };
    const relinked = assemble(inputs.map((input) => (input === basal ? misread : input)));
    expect(relinked.axiRows.find((row) => row.id === "v5a-0p35-c7-basal")?.refusal).toMatch(/the recorded ratio .* does not follow from the published states/);
    expect(relinked.verdict.met).toBe(false);
  });
});

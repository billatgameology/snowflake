// K5 protocol item 8 (docs/plans/phase10-two-month-program-nov30.md, registered 2026-12-06): unit
// tests of the growing-ball harness, each against something it did not produce. (a) The reference
// against the closed form and its free-space limit. (b) The builder. (c) The driver on small cases
// under both policies: the ledger and exact D6h after every update, the linear fill inside a step
// (rates rebuilt by the WP3 harness, not by K5's code), and each stop by name. (d) The scoring and
// the table on synthetic records with hand-computed values, an executed mutation that must fail,
// and the table's refusals. Numerics verification only (decision 0063 item 4).

import { describe, expect, it } from "vitest";
import { isD6hInvariantSet, kineticLength, vKin } from "@vcc/core";
import { LKSolver } from "@vcc/solver-cpu";
import { growthTimeToRadius } from "../../verification/axisymmetric/references.ts";
import { growthReferenceTime } from "../../verification/known-answer/growth-reference.ts";
import {
  assembleGrowthTable,
  buildGrowthCase,
  crossingTime,
  geometricMass,
  growthSolverOptions,
  k5Reference,
  k5Spec,
  k5StartRadius,
  markForecasts,
  massOfRadius,
  packRow,
  radiusOfMass,
  runGrowth,
  scoreGrowth,
  K5_ARMS,
  K5_ARM_IDS,
  K5_CLAIM_BOUNDARY,
  K5_FOLLOWING,
  K5_HOOKS,
  K5_ROW_COLUMNS,
  K5_SCHEMA,
  K5_START_SITES,
  K5_STOP_SITES,
  type GrowthCaseSpec,
  type GrowthRecord,
  type GrowthRow,
  type GrowthScore,
  type GrowthStart,
  type K5Arm,
  type K5Policy,
} from "../../verification/known-answer/growth.ts";
import { shapeOffsets } from "../../verification/known-answer/shapes.ts";
import { cachedRates } from "../../verification/oracle-modes/trajectory.ts";

const CONDITIONS = { tempC: -15, pressurePa: 101_325, sigmaInfinity: 0.01, dxUm: 0.35 } as const;
const CAVITY_M40 = 39.93520486544772;
const CAVITY_M36 = 35.941620121574225;
const POLICIES: readonly K5Policy[] = ["balance-hv-facet-v7", "aggregate-hv-g1h1-v6"];
const SITE = Math.sqrt(3) / 2;

/** The protocol's closed form, written here from the sphere law, not taken from the harness. */
function closedForm(r0: number, r1: number, cavity: number, alphaHKValue: number): number {
  const dxM = CONDITIONS.dxUm * 1e-6;
  const x0M = kineticLength(CONDITIONS.tempC, CONDITIONS.pressurePa);
  const x0 = x0M / dxM;
  const cubic = Number.isFinite(cavity) ? (r1 ** 3 - r0 ** 3) / (3 * cavity) : 0;
  return (((r1 * r1 - r0 * r0) / 2 + (x0 / alphaHKValue) * (r1 - r0) - cubic) * dxM * dxM) / (x0M * vKin(CONDITIONS.tempC) * CONDITIONS.sigmaInfinity);
}

function relative(value: number, expected: number): number {
  return Math.abs(value / expected - 1);
}

function attachedCells(solver: LKSolver): number[] {
  const cells: number[] = [];
  for (let cell = 0; cell < solver.a.length; cell++) if (solver.a[cell] === 1) cells.push(cell);
  return cells;
}

/** Mass over every unattached cell, not only the boundary list K5's own observable reads. */
function massOverAllCells(solver: LKSolver): number {
  let fills = 0;
  for (let cell = 0; cell < solver.a.length; cell++) if (solver.a[cell] !== 1) fills += solver.f[cell] as number;
  return solver.attachedCount + fills;
}

function ballSites(radius: number): number {
  return shapeOffsets({ kind: "ball", radiusCells: radius }).length;
}

describe("K5 (a): the reference", () => {
  it("integrates the sphere's growth time to the closed form, in each cavity and in free space", () => {
    const r0 = k5StartRadius();
    expect(r0).toBe(5.965829289575953);
    expect(ballSites(6)).toBe(K5_START_SITES);
    expect(ballSites(18)).toBe(K5_STOP_SITES);
    const r1 = radiusOfMass(K5_STOP_SITES);
    expect(relative(r1, 17.99080484811349)).toBeLessThanOrEqual(1e-15);
    for (const cavity of [CAVITY_M40, CAVITY_M36]) {
      for (const target of [9, 12, 15, r1]) {
        expect(relative(growthReferenceTime(r0, target, cavity, 0.1, CONDITIONS), closedForm(r0, target, cavity, 0.1))).toBeLessThanOrEqual(1e-12);
      }
    }
    const inCavity = growthReferenceTime(r0, r1, CAVITY_M40, 0.1, CONDITIONS);
    expect(relative(inCavity, 59.76098673511509)).toBeLessThanOrEqual(1e-12);
    const free = growthReferenceTime(r0, r1, Infinity, 0.1, CONDITIONS);
    const dxM = CONDITIONS.dxUm * 1e-6;
    const axisymmetric = growthTimeToRadius(r1 * dxM, r0 * dxM, 0.1, {
      tempC: CONDITIONS.tempC,
      pressurePa: CONDITIONS.pressurePa,
      sigmaInfinity: CONDITIONS.sigmaInfinity,
    });
    expect(relative(free, axisymmetric)).toBeLessThanOrEqual(1e-12);
    expect(relative(free, 78.77690519031341)).toBeLessThanOrEqual(1e-12);
    // Not vacuous: the cavity moves the time by about 24%, so the comparison sees the cavity term.
    expect(free / inCavity).toBeGreaterThan(1.3);
    expect(() => growthReferenceTime(r0, 40, CAVITY_M40, 0.1, CONDITIONS)).toThrow(/enclose/);
  });
});

describe("K5 (b): the builder", () => {
  it("builds each registered arm with its policy, the modes, the hooks, the default cap and the 1,027-site D6h start", () => {
    for (const arm of K5_ARM_IDS) {
      const spec = k5Spec(arm);
      expect(spec).toEqual({ surfacePolicy: K5_ARMS[arm], extent: 40, startRadiusCells: 6 });
      const options = growthSolverOptions(spec);
      expect(Object.hasOwn(options, "cflFill")).toBe(false);
      expect(Object.hasOwn(options, "relaxMaxSweeps")).toBe(false);
      expect(options.testMode).toBe(true);
      expect(options.seedRadius).toBeNull();
      expect((options.testAlphaOverride as (...args: unknown[]) => number)("prism", -15, 0.004)).toBe(0.1);
      const solver = new LKSolver(options);
      expect(solver.surfacePolicy).toBe(K5_ARMS[arm]);
      expect(solver.relaxMaxSweeps).toBe(200_000);
      expect(solver.dims).toEqual({ nx: 81, ny: 81, nz: 81 });
      expect(solver.center).toEqual([40, 40, 40]);
      expect(solver.activeCellCount).toBe(398_601);
      expect([solver.domain, solver.farField, solver.pressurePa]).toEqual(["hexPrism", "dirichlet", 101_325]);
      const modes = solver.modeRecord();
      expect([modes.steppingMode, modes.relaxationMode, modes.boundaryZeroCrossing, modes.cflFill]).toEqual([
        "event",
        "accelerated",
        "throw",
        "not-applicable",
      ]);
      const attached = attachedCells(solver);
      expect(attached).toHaveLength(1_027);
      expect(isD6hInvariantSet(attached, solver.dims, solver.center)).toBe(true);
      expect(geometricMass(solver)).toBe(1_027);
    }
    expect(k5Spec("k5-v6", 36).extent).toBe(36);
    expect(() => k5Spec("k5-v7", 30)).toThrow(/40, or 36/);
  });

  it("holds alphaHK at 0.1 on every boundary pixel, with a positive potential, after one relaxation", () => {
    for (const surfacePolicy of POLICIES) {
      const solver = buildGrowthCase({ surfacePolicy, extent: 10, startRadiusCells: 6 });
      expect(solver.relaxField().converged).toBe(true);
      const boundary = [...solver.boundaryCells()];
      expect(boundary.length).toBeGreaterThan(100);
      for (const cell of boundary) {
        const state = surfacePolicy === "balance-hv-facet-v7" ? solver.balanceBoundaryState(cell) : solver.boundaryState(cell);
        expect(state.alphaHKBoundary).toBe(0.1);
        expect(state.sigmaBoundary).toBeGreaterThan(0);
      }
    }
  });
});

describe("K5 (c): the driver", () => {
  const small = (surfacePolicy: K5Policy, extent = 10, startRadiusCells = 3): GrowthCaseSpec => ({ surfacePolicy, extent, startRadiusCells });

  it("keeps the ledger and exact D6h after every update and stops by name at the target, under both policies", () => {
    for (const surfacePolicy of POLICIES) {
      const solver = buildGrowthCase(small(surfacePolicy));
      const startSites = solver.attachedCount;
      expect(startSites).toBe(ballSites(3));
      const stopMass = ballSites(5);
      let checked = 0;
      const run = runGrowth(solver, {
        stopMass,
        readoutRadii: [4],
        wallCapMilliseconds: 600_000,
        onUpdate: (row) => {
          const mass = massOverAllCells(solver);
          expect(Math.abs(row.mass - mass)).toBeLessThanOrEqual(1e-9);
          expect(Math.abs(mass - (startSites + solver.fillLedger + solver.holeFillDeficit))).toBeLessThanOrEqual(1e-9);
          expect(isD6hInvariantSet(attachedCells(solver), solver.dims, solver.center)).toBe(true);
          expect(row.batchD6h).toBe(true);
          checked++;
        },
      });
      expect(run.stop.reason).toBe("target");
      expect(checked).toBe(run.rows.length);
      expect(run.rows.length).toBeGreaterThan(5);
      expect(run.rows.some((row) => row.kind === "step")).toBe(true);
      expect((run.rows.at(-1) as GrowthRow).mass).toBeGreaterThanOrEqual(stopMass);
      expect((run.rows.at(-2) as GrowthRow).mass).toBeLessThan(stopMass);
      expect(run.readouts.map((readout) => readout.at)).toEqual(["start", "R4", "stop"]);
      expect(run.readouts.every((readout) => readout.d6hInvariant)).toBe(true);
      expect(run.contactAtStop).toBe(false);
    }
  });

  it("fills linearly inside every step: no cell saturates before the step's end", () => {
    for (const surfacePolicy of POLICIES) {
      const solver = buildGrowthCase(small(surfacePolicy));
      let steps = 0;
      for (let update = 0; update < 12; update++) {
        expect(solver.relaxField().converged).toBe(true);
        const { cells, rates } = cachedRates(solver);
        const before = cells.map((cell) => solver.f[cell] as number);
        const massBefore = massOverAllCells(solver);
        const ledgerBefore = solver.fillLedger + solver.saturationClippedFill;
        const fillBefore = solver.fillLedger;
        solver.advanceSurface();
        const record = solver.modeRecord();
        if (record.lastUpdateKind !== "step") continue;
        steps++;
        const fillStep = record.lastUpdateFillStepSeconds as number;
        let demand = 0;
        let largestOvershoot = -Infinity;
        for (let b = 0; b < cells.length; b++) {
          const raw = (rates[b] as number) * fillStep;
          demand += raw;
          const room = 1 - (before[b] as number);
          largestOvershoot = Math.max(largestOvershoot, (raw - room) / room);
        }
        // The step ends where the first cells fill (with the (1 + 4 eps) factor), so no cell's fill
        // stops rising inside it, and the mass rises linearly from start to end.
        expect(largestOvershoot).toBeLessThanOrEqual(1e-14);
        expect(largestOvershoot).toBeGreaterThanOrEqual(0);
        // Absolute: the running totals add one cell at a time, so a relative test of their
        // difference would measure summation rounding, not the law.
        expect(Math.abs(solver.fillLedger + solver.saturationClippedFill - ledgerBefore - demand)).toBeLessThanOrEqual(1e-10);
        expect(demand).toBeGreaterThan(0);
        expect(Math.abs(massOverAllCells(solver) - massBefore - (solver.fillLedger - fillBefore))).toBeLessThanOrEqual(1e-9);
      }
      expect(steps).toBeGreaterThan(3);
    }
  });

  it("stops at the contact guard in a small domain, at the wall cap, at the costing's groups, unconverged, and on a throw", () => {
    const contact = runGrowth(buildGrowthCase(small("aggregate-hv-g1h1-v6", 7, 3)), {
      stopMass: 1e9,
      readoutRadii: [],
      wallCapMilliseconds: 600_000,
    });
    expect(contact.stop.reason).toBe("domain-contact");
    expect(contact.contactAtStop).toBe(true);

    let now = 0;
    const capped = runGrowth(buildGrowthCase(small("balance-hv-facet-v7")), {
      stopMass: 1e9,
      readoutRadii: [],
      wallCapMilliseconds: 10_000,
      clock: () => (now += 1_000),
    });
    expect(capped.stop.reason).toBe("wall-cap");
    expect(capped.rows.length).toBeGreaterThan(0);

    const costing = runGrowth(buildGrowthCase(small("balance-hv-facet-v7")), {
      stopMass: 1e9,
      readoutRadii: [],
      wallCapMilliseconds: 600_000,
      groups: 3,
    });
    expect(costing.stop.reason).toBe("groups");
    expect(costing.groupsComplete).toBe(3);
    const times = new Set(costing.rows.filter((row, index) => row.attachedSites > (index === 0 ? costing.start.attachedSites : (costing.rows[index - 1] as GrowthRow).attachedSites)).map((row) => row.simTimeSeconds));
    expect(times.size).toBe(4);

    const unconverged = runGrowth(new LKSolver({ ...growthSolverOptions(small("aggregate-hv-g1h1-v6")), relaxMaxSweeps: 2 }), {
      stopMass: 1e9,
      readoutRadii: [],
      wallCapMilliseconds: 600_000,
    });
    expect(unconverged.stop.reason).toBe("unconverged");
    expect(unconverged.rows).toHaveLength(0);

    const thrown = buildGrowthCase(small("aggregate-hv-g1h1-v6"));
    thrown.relaxField();
    const error = runGrowth(thrown, { stopMass: 1e9, readoutRadii: [], wallCapMilliseconds: 600_000 });
    expect(error.stop.reason).toBe("error");
    expect(error.stop.error).toMatch(/not allowed in state ready/);

    // A throw in the update's own record (here the log line) still ends by name, with the rows kept.
    const failing = runGrowth(buildGrowthCase(small("balance-hv-facet-v7")), {
      stopMass: 1e9,
      readoutRadii: [],
      wallCapMilliseconds: 600_000,
      onUpdate: (_row, index) => {
        if (index === 1) throw new Error("log write failed");
      },
    });
    expect([failing.stop.reason, failing.stop.error]).toEqual(["error", "log write failed"]);
    expect(failing.stop.detail).toMatch(/record of the update/);
    expect(failing.rows).toHaveLength(2);
    expect(failing.readouts.at(-1)?.at).toBe("stop");
  });
});

describe("K5 (d): the scoring and the table", () => {
  const START: GrowthStart = { tick: 0, simTimeSeconds: 0, attachedSites: 1_027, mass: 1_027, boundaryCells: 500 };

  function row(kind: GrowthRow["kind"], time: number, step: number, attached: number, mass: number, boundary: number, deficit: number): GrowthRow {
    return {
      tick: 0,
      kind,
      simTimeSeconds: time,
      fillStepSeconds: step,
      attachedSites: attached,
      mass,
      boundaryCells: boundary,
      sweeps: 10,
      wallMilliseconds: 5,
      fillLedgerIceCells: mass - 1_027 - deficit,
      holeFillDeficit: deficit,
      saturationClippedFill: 0,
      holeFills: kind === "topology" ? 3 : 0,
      batchD6h: true,
    };
  }

  function record(arm: K5Arm, rows: readonly GrowthRow[], change: (copy: Record<string, unknown>) => void = () => {}): GrowthRecord {
    const base = {
      schema: K5_SCHEMA,
      label: "numerics verification",
      following: K5_FOLLOWING,
      claimBoundary: K5_CLAIM_BOUNDARY,
      arm,
      purpose: "run",
      hooks: [...K5_HOOKS],
      conditions: {
        surfacePolicy: K5_ARMS[arm],
        tempC: -15,
        sigmaInfinity: 0.01,
        dxUm: 0.35,
        pressurePa: 101_325,
        relaxTol: 1e-9,
        divTol: 1e-7,
        rngSeed: 1,
        noiseEpsilon: 0,
        alphaHKConstant: 0.1,
        relaxMaxSweeps: 200_000,
      },
      domain: {
        kind: "hexPrism",
        farField: "dirichlet",
        extent: 40,
        cells: 81,
        activeCells: 398_601,
        cavity: { referenceRow: "k1-ball12-a0p1", path: "p", sha256: "s", cavityRadiusCells: CAVITY_M40 },
      },
      startShape: { kind: "ball", radiusCells: 6, sites: 1_027 },
      stopMass: 28_165,
      steppingMode: "event",
      relaxationMode: "accelerated",
      boundaryZeroCrossing: "throw",
      cflFill: "not-applicable",
      zeroTimeTopologyUpdates: rows.filter((entry) => entry.kind === "topology").length,
      farFieldUpdates: 0,
      zeroCrossingCompletions: 0,
      start: START,
      columns: [...K5_ROW_COLUMNS],
      rows: rows.map(packRow),
      readouts: [{ at: "start", d6hInvariant: true }, { at: "stop", d6hInvariant: true }],
      groupsComplete: 2,
      stop: { reason: "target", detail: "synthetic", error: null },
      contactAtStop: false,
      costing: null,
      run: { command: "c", node: "n", v8: "v", commit: "h", cleanTree: true, startedAt: "a", endedAt: "b", wallSeconds: 1, attempt: 1 },
    };
    const copy = structuredClone(base) as Record<string, unknown>;
    change(copy);
    return copy as unknown as GrowthRecord;
  }

  /** The probe's measure, written out here: boundary times a site over the attached sphere's area. */
  function measure(boundary: number, attached: number): number {
    const radius = Math.cbrt((3 * attached * SITE) / (4 * Math.PI));
    return (boundary * SITE) / (4 * Math.PI * radius * radius);
  }

  const ROWS = [row("step", 10, 10, 1_100, 14_000, 1_000, 0), row("topology", 10, 0, 1_200, 14_100, 520, 100), row("step", 30, 20, 30_000, 30_100, 3_000, 100)];
  // Crossing of 28,165 inside the last step: 10 + 20 (28165 - 14100) / (30100 - 14100) = 27.58125 s.
  const CROSSING = 27.58125;
  const r0 = radiusOfMass(1_027);
  const r1 = radiusOfMass(28_165);
  const slope = CROSSING / (1.05 * (r1 - r0));
  const reference = (from: number, to: number): number => slope * (to - from);

  it("reads the crossing, e, the history, the weighted compactness and the ledger by hand", () => {
    const score = scoreGrowth(record("k5-v7", ROWS), reference);
    expect(Math.abs((score.timeToSizeSeconds as number) - CROSSING)).toBeLessThanOrEqual(1e-13);
    expect(Math.abs((score.error as number) - 0.05)).toBeLessThanOrEqual(1e-14);
    expect(score.checkMet).toBe(true);
    // R = 9 (3,526.1 sites) is crossed inside the first step: 10 (m9 - 1027) / (14000 - 1027).
    const m9 = massOfRadius(9);
    expect(Math.abs((score.history[0]?.seconds as number) - (10 * (m9 - 1_027)) / 12_973)).toBeLessThanOrEqual(1e-12);
    // Weights 10 s at the start's measure, then 27.58125 - 10 s at the measure after the hole fill.
    const expected = (10 * measure(500, 1_027) + (CROSSING - 10) * measure(520, 1_200)) / CROSSING;
    expect(relative(score.compactnessMean as number, expected)).toBeLessThanOrEqual(1e-13);
    expect(score.compact).toBe(true);
    expect(score.ledgerLargestResidual).toBe(0);
    expect(score.timeConsistent).toBe(true);
    expect([score.updates, score.steps, score.topologyUpdates, score.holeFills]).toEqual([3, 2, 1, 3]);
  });

  it("fails the check when the same record's times are multiplied by 1.25 (executed mutation)", () => {
    const slow = ROWS.map((entry) => ({ ...entry, simTimeSeconds: entry.simTimeSeconds * 1.25, fillStepSeconds: entry.fillStepSeconds * 1.25 }));
    const score = scoreGrowth(record("k5-v7", slow), reference);
    expect(Math.abs((score.error as number) - 0.3125)).toBeLessThanOrEqual(1e-14);
    expect(score.checkMet).toBe(false);
    // An arm that did not stop at its target never meets the check, whatever its rows say.
    const stopped = scoreGrowth(record("k5-v7", ROWS, (copy) => { (copy.stop as { reason: string }).reason = "wall-cap"; }), reference);
    expect([stopped.checkMet, stopped.error]).toEqual([false, null]);
    // A time that is not its predecessor's plus its fill step is caught.
    const torn = scoreGrowth(record("k5-v7", [ROWS[0] as GrowthRow, { ...(ROWS[1] as GrowthRow), simTimeSeconds: 11 }, ROWS[2] as GrowthRow]), reference);
    expect(torn.timeConsistent).toBe(false);
    // A target stop is read from the rows: refused when they never reach the stop mass, or reach
    // it before their last row.
    expect(() => scoreGrowth(record("k5-v7", ROWS.slice(0, 2)), reference)).toThrow(/disagrees with its rows/);
    expect(() => scoreGrowth(record("k5-v7", [...ROWS, row("step", 31, 1, 30_100, 30_200, 3_000, 100)]), reference)).toThrow(/disagrees with its rows/);
  });

  it("bounds the ledger's rounding from the rows, beside the registered 1e-9 reading", () => {
    const exact = scoreGrowth(record("k5-v7", ROWS), reference);
    expect([exact.ledgerLargestOverRoundingBound, exact.ledgerWithinRoundingBound, exact.ledgerWithinTolerance]).toEqual([0, true, true]);
    // Written out: additions times the mass after them (500 boundary cells before the first step,
    // 3 hole fills in the topology update, 520 cells before the last step), then the last row's
    // 3,000 boundary cells and the identity's three operations, times 2^-53.
    const bound = 2 ** -53 * (500 * 14_000 + 3 * 14_100 + 520 * 30_100 + 3_003 * 30_100);
    const shifted = (residual: number): GrowthScore => {
      const last = ROWS[2] as GrowthRow;
      return scoreGrowth(record("k5-v7", [ROWS[0] as GrowthRow, ROWS[1] as GrowthRow, { ...last, fillLedgerIceCells: last.fillLedgerIceCells + residual }]), reference);
    };
    // Roundoff-sized: outside the registered 1e-9, inside the rounding bound.
    const small = shifted(1e-8);
    expect(relative(small.ledgerLargestOverRoundingBound, 1e-8 / bound)).toBeLessThanOrEqual(1e-3);
    expect([small.ledgerWithinTolerance, small.ledgerWithinRoundingBound]).toEqual([false, true]);
    // Past the bound, and a lost thousandth of a site, read as outside both.
    expect([shifted(2e-8).ledgerWithinTolerance, shifted(2e-8).ledgerWithinRoundingBound]).toEqual([false, false]);
    expect(shifted(1e-3).ledgerLargestOverRoundingBound).toBeGreaterThan(1e4);
  });

  it("reads a crossing in a zero-time update at that update's time, and weighs nothing after it", () => {
    // A hole-fill update at 10 s lifts the mass from 14,000 past 28,165 without time passing.
    const zeroTime = [row("step", 10, 10, 1_100, 14_000, 1_000, 0), row("topology", 10, 0, 28_200, 28_200, 520, 14_200)];
    expect(crossingTime(START, zeroTime, 28_165)).toEqual({ seconds: 10, row: 1 });
    const score = scoreGrowth(record("k5-v7", zeroTime), reference);
    expect(score.timeToSizeSeconds).toBe(10);
    expect(score.reachedTarget).toBe(true);
    expect(relative(score.compactnessMean as number, measure(500, 1_027))).toBeLessThanOrEqual(1e-13);
    expect(score.ledgerLargestResidual).toBe(0);
  });

  const REFERENCE_ROW = { id: "k1-ball12-a0p1", cavity: { kind: "hexPrism", circumradius: 40, halfHeight: 40 }, cavityRadius: { value: CAVITY_M40 } };
  /** One step from the start past the target, sized so that t_K5 / t_ref - 1 = e against the registered reference. */
  function oneStep(e: number): GrowthRow[] {
    const tReference = growthReferenceTime(k5StartRadius(), r1, CAVITY_M40, 0.1, CONDITIONS);
    const step = (tReference * (1 + e) * (30_000 - 1_027)) / (28_165 - 1_027);
    return [row("step", step, step, 29_000, 30_000, 4_000, 0)];
  }

  it("marks the forecasts from the two arms and names its one comparison", () => {
    const table = assembleGrowthTable([record("k5-v7", oneStep(0.03)), record("k5-v6", oneStep(0.35))], REFERENCE_ROW, CONDITIONS);
    expect(Math.abs((table.arms["k5-v7"].error as number) - 0.03)).toBeLessThanOrEqual(1e-12);
    expect(Math.abs((table.arms["k5-v6"].error as number) - 0.35)).toBeLessThanOrEqual(1e-12);
    expect(table.comparison).toMatch(/k5-v7.*k5-v6/);
    expect(table.v6Note).toMatch(/0\.60 to 0\.79/);
    const outcome = Object.fromEntries(table.forecasts.map((mark) => [mark.id, mark.outcome]));
    // Exact synthetic ledgers: within the rounding bound (F76) and within 1e-9, so F77 misses.
    expect(outcome).toEqual({ F26: "hit", F69: "hit", F70: "hit", F71: "hit", F72: "hit", F73: "hit", F74: "hit", F75: "hit", F76: "hit", F77: "miss" });
    const late = assembleGrowthTable([record("k5-v7", oneStep(0.12)), record("k5-v6", oneStep(0.05), (copy) => { (copy.stop as { reason: string }).reason = "error"; })], REFERENCE_ROW, CONDITIONS);
    const lateOutcome = Object.fromEntries(late.forecasts.map((mark) => [mark.id, mark.outcome]));
    expect(lateOutcome).toMatchObject({ F26: "miss", F69: "miss", F70: "miss", F71: "not tested", F72: "not tested", F74: "miss" });
  });

  it("marks every forecast bound inclusively, F73's and F26's untested cases, F74's cap, F75, F76 and F77", () => {
    const base = scoreGrowth(record("k5-v7", oneStep(0.03)), k5Reference(CAVITY_M40, CONDITIONS));
    expect([base.reachedTarget, base.runWallSeconds]).toEqual([true, 1]);
    const v6Base: GrowthScore = { ...base, error: 0.35 };
    const marks = (v7: Partial<GrowthScore>, v6: Partial<GrowthScore> = {}, extent = 40): Record<string, string> =>
      Object.fromEntries(markForecasts({ ...base, ...v7 }, { ...v6Base, ...v6 }, extent).map((mark) => [mark.id, mark.outcome]));
    const above = (value: number): number => value + 1e-12;
    const below = (value: number): number => value - 1e-12;
    // F70: e of k5-v7 from -0.02 to +0.07.
    expect([marks({ error: -0.02 }).F70, marks({ error: 0.07 }).F70]).toEqual(["hit", "hit"]);
    expect([marks({ error: below(-0.02) }).F70, marks({ error: above(0.07) }).F70]).toEqual(["miss", "miss"]);
    // F26: |e| at most 0.10 and the mean at most 1.2 (both inclusive); a larger mean is not tested.
    expect([marks({ error: 0.1 }).F26, marks({ error: -0.1 }).F26, marks({ error: above(0.1) }).F26]).toEqual(["hit", "hit", "miss"]);
    expect([marks({ compactnessMean: 1.2 }).F26, marks({ compactnessMean: above(1.2) }).F26]).toEqual(["hit", "not tested"]);
    expect(marks({ stop: "wall-cap", reachedTarget: false, error: null }).F26).toBe("not tested");
    expect(marks({ stop: "error", reachedTarget: false, error: null }).F26).toBe("miss");
    // F71: e of k5-v6 strictly above 0.10. F72: from 0.25 to 0.45.
    expect([marks({}, { error: 0.1 }).F71, marks({}, { error: above(0.1) }).F71]).toEqual(["miss", "hit"]);
    expect([marks({}, { error: 0.25 }).F72, marks({}, { error: 0.45 }).F72]).toEqual(["hit", "hit"]);
    expect([marks({}, { error: below(0.25) }).F72, marks({}, { error: above(0.45) }).F72]).toEqual(["miss", "miss"]);
    // F70 to F72 are not tested for an arm that did not reach the target; F69 then misses.
    const unreached = marks({ stop: "domain-contact", reachedTarget: false, error: null }, { stop: "stalled", reachedTarget: false, error: null });
    expect(unreached).toMatchObject({ F69: "miss", F70: "not tested", F71: "not tested", F72: "not tested", F74: "miss" });
    // F73: any mean above 1.2 misses, even beside a missing one; a missing one alone is not tested.
    expect(marks({ compactnessMean: null }, { compactnessMean: above(1.2) }).F73).toBe("miss");
    expect(marks({ compactnessMean: null }, { compactnessMean: 1 }).F73).toBe("not tested");
    expect(marks({ compactnessMean: 1.2 }, { compactnessMean: 1.2 }).F73).toBe("hit");
    // F74: half extent 40, both targets, each run within 24 hours of wall time.
    expect([marks({ runWallSeconds: 86_400 }).F74, marks({}, { runWallSeconds: 86_400.001 }).F74, marks({}, {}, 36).F74]).toEqual(["hit", "miss", "miss"]);
    // F75: every readout of both arms exactly D6h-invariant.
    expect([marks({}).F75, marks({}, { readoutsD6h: false }).F75]).toEqual(["hit", "miss"]);
    // F76: both arms within the rounding bound. F77: either arm outside the registered 1e-9.
    expect([marks({}).F76, marks({ ledgerWithinRoundingBound: false }).F76]).toEqual(["hit", "miss"]);
    expect([marks({}).F77, marks({}, { ledgerWithinTolerance: false }).F77]).toEqual(["miss", "hit"]);
  });

  it("refuses a missing arm, a missing mode field, mixed modes, an unnamed policy pair and another cavity", () => {
    const v7 = record("k5-v7", oneStep(0));
    const v6 = record("k5-v6", oneStep(0.3));
    expect(() => assembleGrowthTable([v7], REFERENCE_ROW, CONDITIONS)).toThrow(/missing arm k5-v6/);
    expect(() => assembleGrowthTable([v7, record("k5-v6", oneStep(0.3), (copy) => { delete copy.zeroTimeTopologyUpdates; })], REFERENCE_ROW, CONDITIONS)).toThrow(/missing mode field zeroTimeTopologyUpdates/);
    expect(() => assembleGrowthTable([v7, record("k5-v6", oneStep(0.3), (copy) => { copy.relaxationMode = "plain"; })], REFERENCE_ROW, CONDITIONS)).toThrow(/mixed modes/);
    expect(() => assembleGrowthTable([v7, record("k5-v6", oneStep(0.3), (copy) => { (copy.conditions as { surfacePolicy: string }).surfacePolicy = "balance-hv-facet-v7"; })], REFERENCE_ROW, CONDITIONS)).toThrow(/unnamed policy pair/);
    expect(() => assembleGrowthTable([v7, v6], { ...REFERENCE_ROW, cavity: { kind: "hexPrism", circumradius: 36, halfHeight: 36 } }, CONDITIONS)).toThrow(/cavity/);
    expect(() => assembleGrowthTable([v7, record("k5-v6", oneStep(0.3), (copy) => { copy.purpose = "costing"; })], REFERENCE_ROW, CONDITIONS)).toThrow(/costing/);
    expect(() => assembleGrowthTable([v7, v6], REFERENCE_ROW, CONDITIONS)).not.toThrow();
  });

  it("refuses an unclean tree, two commits, a shifted start, unregistered conditions or hooks, and a missing contact flag", () => {
    const v7 = record("k5-v7", oneStep(0));
    const changed = (change: (copy: Record<string, unknown>) => void): (() => unknown) => () =>
      assembleGrowthTable([v7, record("k5-v6", oneStep(0.3), change)], REFERENCE_ROW, CONDITIONS);
    expect(changed((copy) => { (copy.run as { cleanTree: boolean }).cleanTree = false; })).toThrow(/not clean/);
    expect(changed((copy) => { (copy.run as { commit: string }).commit = "other"; })).toThrow(/different commits/);
    expect(changed((copy) => { (copy.start as { simTimeSeconds: number }).simTimeSeconds = 1; })).toThrow(/fresh 1,027-site ball/);
    expect(changed((copy) => { (copy.start as { mass: number }).mass = 1_028; })).toThrow(/fresh 1,027-site ball/);
    expect(changed((copy) => { (copy.conditions as { relaxTol: number }).relaxTol = 1e-8; })).toThrow(/registered conditions/);
    expect(changed((copy) => { (copy.conditions as { relaxMaxSweeps: number }).relaxMaxSweeps = 50_000; })).toThrow(/registered conditions/);
    expect(changed((copy) => { copy.cflFill = 0.25; })).toThrow(/registered conditions/);
    expect(changed((copy) => { copy.hooks = ["testAlphaOverride", "testExtraSeedSites"]; })).toThrow(/hook list/);
    expect(changed((copy) => { delete copy.contactAtStop; })).toThrow(/missing contactAtStop/);
    expect(changed(() => {})).not.toThrow();
  });
});

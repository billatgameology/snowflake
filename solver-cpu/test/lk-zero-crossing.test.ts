// Decision 0065 item 8: the opt-in zero-crossing completion of the aggregate-hv-g1h1-v6 boundary
// solve, as the WP3 protocol registers it (docs/plans/phase10-two-month-program-nov30.md, "WP3
// protocol", items 4 and 5, file lk-zero-crossing.test.ts, cases 1 to 5). The diagnosis
// (evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json) recorded three double-pressure
// v6 rows that threw at a rough pixel whose opposing mean was exactly 2*Number.MIN_VALUE. Cases 1
// and 2 are its futureChecks 1 and 2 at the solve; case 3 couples the cached pair to the fill;
// case 4 shows the option leaves runs bit-identical where the solve succeeds today (reading R-iv4);
// case 5 holds the option's refusals. Numerics verification only, no physical claim.

import { describe, expect, it } from "vitest";
import { classifyFacet, coordsOf, domainCenter } from "@vcc/core";
import { LKSolver, type LKSolverOptions } from "@vcc/solver-cpu";

const V6 = "aggregate-hv-g1h1-v6";
const dims = { nx: 16, ny: 16, nz: 16 } as const;
const center = domainCenter(dims);
const [ic, jc, kc] = center;

function indexOf(i: number, j: number, k: number, grid: { nx: number; ny: number } = dims): number {
  return k * grid.nx * grid.ny + j * grid.nx + i;
}

/** The one extra seed site, over the seed's centre cell. */
const above = indexOf(ic, jc, kc + 1);
/** Beside it and over the seed: raw [11], which the v6 table calls rough. */
const rough = indexOf(ic + 1, jc, kc + 1);

/**
 * The ex18 rows' production controls (evidence/hil-exploration-2026-11-18/registered-roster.json:
 * M1, 202650 Pa, 0.35 um, width 3 early-only, fill-CFL 0.0125, monopole-matched, v6) at N16, with
 * the one extra seed site that makes `rough` a rough boundary cell. No coefficient override.
 */
function diagnosed(tempC: -4.5 | -5) {
  return {
    surfacePolicy: V6,
    dims,
    center,
    tempC,
    sigmaInfinity: tempC === -4.5 ? 0.00225 : 0.0025,
    dxUm: 0.35,
    pressurePa: 202650,
    paramSet: "M1",
    experimentalBasalWidthCells: 3,
    experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds: tempC === -4.5 ? 16 : 12 },
    cflFill: 0.0125,
    relaxTol: 1e-9,
    divTol: 1e-7,
    relaxMaxSweeps: 200000,
    rngSeed: 1,
    noiseEpsilon: 0,
    domain: "hexPrism",
    farField: "monopole-matched",
    seedRadius: 2,
    seedThickness: 1,
    testMode: true,
    testExtraSeedSites: [above],
  } as const;
}

interface ZeroCrossingInternals {
  solveAggregateBoundary(
    index: number,
    input: Float64Array,
  ): { alphaHKBoundary: number; sigmaBoundary: number; sigmaOpp: number };
  opposingSigma(index: number, input: Float64Array): number;
}

const directions = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [1, -1, 0],
  [-1, 1, 0],
  [0, 0, 1],
  [0, 0, -1],
] as const;

/** Opposing vapor cells of a boundary cell, enumerated here rather than read from the solver. */
function opposingCells(solver: LKSolver, index: number): number[] {
  const { nx, ny, nz } = solver.dims;
  const [i, j, k] = coordsOf(solver.dims, index);
  const inside = (a: number, b: number, c: number): boolean =>
    a >= 0 && a < nx && b >= 0 && b < ny && c >= 0 && c < nz;
  const cells: number[] = [];
  for (const [di, dj, dk] of directions) {
    if (!inside(i + di, j + dj, k + dk) || !inside(i - di, j - dj, k - dk)) continue;
    const attached = indexOf(i + di, j + dj, k + dk, solver.dims);
    const opposite = indexOf(i - di, j - dj, k - dk, solver.dims);
    if (solver.a[attached] === 1 && solver.a[opposite] === 0 && solver.wall[opposite] === 0) {
      cells.push(opposite);
    }
  }
  return cells;
}

/** The boundary solve at `index`, called through a cast on an input whose opposing cells hold `operand`. */
function solveAt(solver: LKSolver, index: number, operand: number) {
  const input = solver.sigma.slice();
  for (const cell of opposingCells(solver, index)) input[cell] = operand;
  return (solver as unknown as ZeroCrossingInternals).solveAggregateBoundary(index, input);
}

function thrownMessage(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error("expected the action to throw");
}

function bytes(field: Uint8Array | Float64Array): Uint8Array {
  return new Uint8Array(field.buffer, field.byteOffset, field.byteLength);
}

function firstDifference(left: Uint8Array | Float64Array, right: Uint8Array | Float64Array): number {
  const a = bytes(left);
  const b = bytes(right);
  if (a.length !== b.length) return Math.min(a.length, b.length);
  for (let index = 0; index < a.length; index++) if (a[index] !== b[index]) return index;
  return -1;
}

const twoUlp = 2 * Number.MIN_VALUE;
const failureMessage = (cell: number, solved: string): string =>
  `aggregate boundary solve did not converge (cell ${cell}: sigma_b ${solved} vs iterate 0)`;

describe("zero-crossing completion — case 1: futureCheck 1, the production rough-site regression", () => {
  const diagnosedRatios = [
    [-4.5, 4.909672761746783],
    [-5, 4.905101796449186],
  ] as const;

  for (const [tempC, ratio] of diagnosedRatios) {
    it(`${tempC} C at 202650 Pa, dx/X_0 ${ratio}: off throws today's message, on returns coefficient 1 and sigma_b 0`, () => {
      const off = new LKSolver(diagnosed(tempC));
      const on = new LKSolver({ ...diagnosed(tempC), boundaryZeroCrossing: "complete" });
      for (const solver of [off, on]) {
        // The diagnosed maps, bit for bit.
        expect(solver.dxM / solver.x0M).toBe(ratio);
        expect(solver.boundaryCells()).toContain(rough);
        expect(solver.neighborCounts(rough)).toEqual([1, 1]);
        expect(classifyFacet(1, 1, V6)).toBe("rough");
        expect(solver.facetClassOf(rough)).toBe("rough");
        // Two opposing operands, so the v6 sorted mean is exercised and is exactly 2 ULP.
        expect(opposingCells(solver, rough).length).toBe(2);
      }
      expect(String(twoUlp)).toBe("1e-323");
      expect(thrownMessage(() => solveAt(off, rough, twoUlp))).toBe(failureMessage(rough, "1e-323"));
      const completed = solveAt(on, rough, twoUlp);
      expect(completed).toEqual({ alphaHKBoundary: 1, sigmaBoundary: 0, sigmaOpp: twoUlp });
      expect(Object.is(completed.sigmaBoundary, 0)).toBe(true);
    });
  }
});

describe("zero-crossing completion — case 2: futureCheck 2's controls", () => {
  it("zero, one ULP and a normal opposing mean give today's results with the option on and off", () => {
    const off = new LKSolver(diagnosed(-4.5));
    const on = new LKSolver({ ...diagnosed(-4.5), boundaryZeroCrossing: "complete" });
    const ratio = off.dxM / off.x0M;
    expect(String(Number.MIN_VALUE)).toBe("5e-324");
    const controls = [
      // Opposing mean 0: coefficient 0, the value kept.
      [0, { alphaHKBoundary: 0, sigmaBoundary: 0, sigmaOpp: 0 }],
      // One ULP: coefficient 0 and sigma_b 5e-324, accepted today.
      [Number.MIN_VALUE, { alphaHKBoundary: 0, sigmaBoundary: Number.MIN_VALUE, sigmaOpp: Number.MIN_VALUE }],
      // A normal value: the rough coefficient 1 and the map.
      [0.002, { alphaHKBoundary: 1, sigmaBoundary: 0.002 / (1 + ratio), sigmaOpp: 0.002 }],
    ] as const;
    for (const [operand, expected] of controls) {
      expect(solveAt(off, rough, operand), String(operand)).toEqual(expected);
      expect(solveAt(on, rough, operand), String(operand)).toEqual(expected);
    }
  });

  it("residual-too-large control at dx/X_0 7.36: option on throws the option-off message byte for byte", () => {
    // 303975 Pa makes dx/X_0 at least 7 at -4.5 C. The ratio is recorded bit for bit here.
    const pressurePa = 303975;
    // 1 at positive values and 0 at zero, and 0 at the first positive call after a call at zero:
    // the candidate call. Each solver gets its own state and its own call record.
    const twisted = (calls: number[]) => {
      let previousAtZero = false;
      return (_facet: unknown, _tempC: number, sigmaSurf: number): number => {
        calls.push(sigmaSurf);
        if (sigmaSurf <= 0) {
          previousAtZero = true;
          return 0;
        }
        if (previousAtZero) {
          previousAtZero = false;
          return 0;
        }
        return 1;
      };
    };
    const offCalls: number[] = [];
    const onCalls: number[] = [];
    const off = new LKSolver({ ...diagnosed(-4.5), pressurePa, testAlphaOverride: twisted(offCalls) });
    const on = new LKSolver({
      ...diagnosed(-4.5),
      pressurePa,
      testAlphaOverride: twisted(onCalls),
      boundaryZeroCrossing: "complete",
    });
    const ratio = off.dxM / off.x0M;
    expect(ratio).toBe(7.364509142620175);
    expect(ratio).toBeGreaterThanOrEqual(7);
    const fourUlp = 4 * Number.MIN_VALUE;
    expect(String(fourUlp)).toBe("2e-323");
    const message = failureMessage(rough, "2e-323");
    const offMessage = thrownMessage(() => solveAt(off, rough, fourUlp));
    const onMessage = thrownMessage(() => solveAt(on, rough, fourUlp));
    expect(offMessage).toBe(message);
    expect(onMessage).toBe(offMessage);
    const m = Number.MIN_VALUE;
    expect(offCalls).toEqual([4 * m, 2 * m, m, 0]);
    // The fifth call is the candidate, answered 0, so its map is 4 ULP: a 3 ULP residual.
    expect(onCalls).toEqual([4 * m, 2 * m, m, 0, m]);

    // The control acts through that candidate call alone: with a coefficient that is 1 at every
    // positive value, the same input completes at this ratio, and the option-off solve still throws.
    const monotone = (_facet: unknown, _tempC: number, sigmaSurf: number): number => (sigmaSurf > 0 ? 1 : 0);
    const onMonotone = new LKSolver({
      ...diagnosed(-4.5),
      pressurePa,
      testAlphaOverride: monotone,
      boundaryZeroCrossing: "complete",
    });
    expect(solveAt(onMonotone, rough, fourUlp)).toEqual({ alphaHKBoundary: 1, sigmaBoundary: 0, sigmaOpp: fourUlp });
    const offMonotone = new LKSolver({ ...diagnosed(-4.5), pressurePa, testAlphaOverride: monotone });
    expect(thrownMessage(() => solveAt(offMonotone, rough, fourUlp))).toBe(message);
  });
});

describe("zero-crossing completion — case 3: the cached pair and the fill", () => {
  /** Replace the instance's opposing mean for the rough cell only, as tests reach private state. */
  function forceTwoUlpAtRough(solver: LKSolver): void {
    const internals = solver as unknown as ZeroCrossingInternals;
    const original = internals.opposingSigma.bind(solver);
    internals.opposingSigma = (index: number, input: Float64Array): number =>
      index === rough ? twoUlp : original(index, input);
  }

  it("option on: the relaxation converges, the pair is coefficient 1 and sigma_b 0, and the fill leaves the cell", () => {
    const on = new LKSolver({ ...diagnosed(-4.5), boundaryZeroCrossing: "complete" });
    forceTwoUlpAtRough(on);
    const relaxation = on.relaxField();
    expect(relaxation.converged).toBe(true);
    expect(relaxation.sweeps).toBeGreaterThan(1);
    expect(on.boundaryState(rough)).toEqual({
      sigmaOpp: twoUlp,
      sigmaBoundary: 0,
      alphaHKBoundary: 1,
      robinGeometry: 1,
      fillGeometry: 1,
    });
    expect(Object.is(on.sigma[rough], 0)).toBe(true);
    const counts = on.modeRecord();
    // One completion in the final sweep, one in every sweep, and the run total is the final one.
    expect(counts.lastRelaxationZeroCrossingCompletionsFinalSweep).toBe(1);
    expect(counts.lastRelaxationZeroCrossingCompletionsAllSweeps).toBe(relaxation.sweeps);
    expect(counts.zeroCrossingCompletions).toBe(1);

    // The update, recomputed outside the solver from the public cached pairs in boundary order.
    const cells = [...on.boundaryCells()];
    const rates = cells.map((cell) => {
      const state = on.boundaryState(cell);
      return (state.alphaHKBoundary * on.vKinMS * state.sigmaBoundary) / on.dxM;
    });
    const roughRate = rates[cells.indexOf(rough)];
    expect(roughRate).toBe(0);
    const maxRate = Math.max(...rates);
    expect(maxRate).toBeGreaterThan(0);
    const deltaTime = on.cflFill / maxRate;
    const fillBefore = on.f.slice();
    let fill = on.fillLedger;
    let clipped = on.saturationClippedFill;
    cells.forEach((cell, position) => {
      const raw = (rates[position] as number) * deltaTime;
      const room = 1 - (fillBefore[cell] as number);
      if (raw >= room) {
        fill += room;
        clipped += raw - room;
      } else {
        fill += raw;
      }
    });
    const update = on.advanceSurface();
    expect(update.deltaTimeSeconds).toBe(deltaTime);
    expect(update.attachedNow).toBe(0);
    expect(Object.is(on.f[rough], fillBefore[rough])).toBe(true);
    expect(on.fillLedger).toBe(fill);
    expect(on.saturationClippedFill).toBe(clipped);
    expect(on.fillLedger).toBeGreaterThan(0);
    expect(on.modeRecord().zeroCrossingCompletions).toBe(1);
  }, 900_000);

  it("option off: the same relaxation throws today's message", () => {
    const off = new LKSolver(diagnosed(-4.5));
    forceTwoUlpAtRough(off);
    expect(thrownMessage(() => off.relaxField())).toBe(failureMessage(rough, "1e-323"));
    expect(off.cyclePhase()).toBe("incomplete");
    expect(off.modeRecord().zeroCrossingCompletions).toBe(0);
  });
});

describe("zero-crossing completion — case 4: option-on identity where the solve succeeds today (R-iv4)", () => {
  type Solvers = { readonly on: LKSolver; readonly off: LKSolver };

  function pair(options: LKSolverOptions): Solvers {
    return { on: new LKSolver({ ...options, boundaryZeroCrossing: "complete" }), off: new LKSolver(options) };
  }

  /** Field, f, a, ledgers, tick, time and the reports, bit for bit after an update. */
  function expectIdentical({ on, off }: Solvers, label: string): void {
    for (const field of ["a", "f", "sigma"] as const) {
      expect(firstDifference(on[field], off[field]), `${label} ${field}`).toBe(-1);
    }
    expect(on.ledger(), label).toEqual(off.ledger());
    expect(on.tick, label).toBe(off.tick);
    expect(on.simTimeSeconds, label).toBe(off.simTimeSeconds);
    expect(on.holeFillCountTotal, label).toBe(off.holeFillCountTotal);
    expect([...on.lastAttached], label).toEqual([...off.lastAttached]);
    expect(on.lastRelaxation, label).toEqual(off.lastRelaxation);
  }

  function expectNoCompletion({ on }: Solvers): void {
    expect(on.boundaryZeroCrossing).toBe("complete");
    expect(on.modeRecord().zeroCrossingCompletions).toBe(0);
  }

  it("the v6 run of lk-solver.test.ts:1220-1231", () => {
    const grid = { nx: 16, ny: 16, nz: 16 } as const;
    const solvers = pair({
      surfacePolicy: V6,
      dims: grid,
      center: domainCenter(grid),
      tempC: -5,
      sigmaInfinity: 0.025,
      dxUm: 0.35,
      pressurePa: 101325,
      paramSet: "CAK_A1",
      cflFill: 0.1,
      relaxTol: 1e-8,
      divTol: 1e-6,
      relaxMaxSweeps: 200000,
      rngSeed: 1,
      noiseEpsilon: 0,
      domain: "hexPrism",
      farField: "dirichlet",
      seedRadius: 2,
      seedThickness: 1,
    });
    for (let t = 1; t <= 40; t++) {
      const expected = solvers.off.step();
      expect(solvers.on.step(), `update ${t}`).toEqual(expected);
      expectIdentical(solvers, `update ${t}`);
    }
    // The same run that file pins.
    expect(solvers.off.attachedCount).toBe(165);
    expectNoCompletion(solvers);
  }, 900_000);

  it("the 28-cube monopole run of monopole-far-field.test.ts:79-90", () => {
    const grid = { nx: 28, ny: 28, nz: 28 } as const;
    const solvers = pair({
      surfacePolicy: V6,
      dims: grid,
      center: domainCenter(grid),
      tempC: -5,
      sigmaInfinity: 0.0075,
      dxUm: 0.35,
      pressurePa: 101325,
      paramSet: "CAK_A1",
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
    });
    for (let t = 1; t <= 60; t++) {
      const expected = solvers.off.step();
      expect(expected.relaxation.converged, `update ${t}`).toBe(true);
      expect(solvers.on.step(), `update ${t}`).toEqual(expected);
      expectIdentical(solvers, `update ${t}`);
    }
    expect(solvers.off.attachedCount).toBeGreaterThan(19);
    expectNoCompletion(solvers);
  }, 900_000);

  for (const mode of ["early-only", "late-only"] as const) {
    it(`the ${mode} width-history cutoff run of lk-basal-width.test.ts:305-361`, () => {
      const grid = { nx: 18, ny: 18, nz: 18 } as const;
      const solvers = pair({
        dims: grid,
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
        cflFill: 0.2,
        relaxTol: 1e-9,
        divTol: 1e-7,
        relaxMaxSweeps: 200000,
        experimentalBasalWidthCells: 3,
        experimentalBasalWidthHistory: { mode, cutoffSeconds: 1e-6 },
      });
      // That file's depleted start, restated.
      for (const solver of [solvers.on, solvers.off]) {
        for (let index = 0; index < solver.sigma.length; index++) {
          if (solver.a[index] || solver.wall[index]) continue;
          const [i, j, k] = coordsOf(solver.dims, index);
          const di = i - solver.center[0];
          const dj = j - solver.center[1];
          const dk = k - solver.center[2];
          solver.sigma[index] =
            solver.sigmaInfinity * (0.2 + 0.5 / (1 + di * di + di * dj + dj * dj + dk * dk));
        }
      }
      const activeBefore = solvers.off.basalWidthHistoryActive();
      for (let cycle = 1; cycle <= 2; cycle++) {
        const relaxation = solvers.off.relaxField();
        expect(relaxation.converged).toBe(true);
        expect(solvers.on.relaxField()).toEqual(relaxation);
        const update = solvers.off.advanceSurface();
        expect(solvers.on.advanceSurface()).toEqual(update);
        if (cycle === 1) expect(update.deltaTimeSeconds).toBeGreaterThan(1e-6);
        expectIdentical(solvers, `${mode} update ${cycle}`);
      }
      // The run crossed its cutoff.
      expect(solvers.off.basalWidthHistoryActive()).toBe(!activeBefore);
      expectNoCompletion(solvers);
    }, 900_000);
  }

  it("the [6,1] hole-fill geometry of lk-hole-filling.test.ts:42-95, with the unchanged rule", () => {
    const grid = { nx: 18, ny: 18, nz: 18 } as const;
    const index = (i: number, j: number, k: number): number => indexOf(i, j, k, grid);
    const ring = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]].map(([di, dj]) =>
      index(9 + (di as number), 9 + (dj as number), 10));
    const solvers = pair({
      dims: grid,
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
      cflFill: 0.05,
      relaxTol: 1e-9,
      divTol: 1e-7,
      relaxMaxSweeps: 200000,
      testMode: true,
      testExtraSeedSites: ring,
    });
    const gap = index(9, 9, 10);
    expect(solvers.off.neighborCounts(gap)).toEqual([6, 1]);
    for (let t = 1; t <= 10; t++) {
      const expected = solvers.off.step();
      expect(expected.relaxation.converged, `update ${t}`).toBe(true);
      expect(solvers.on.step(), `update ${t}`).toEqual(expected);
      expectIdentical(solvers, `update ${t}`);
    }
    // The gap was filled by the unchanged rule, with its deficit and count kept separately.
    expect(solvers.off.a[gap]).toBe(1);
    expect(solvers.off.holeFillCountTotal).toBeGreaterThan(0);
    expect(solvers.off.holeFillDeficit).toBeGreaterThan(0);
    expectNoCompletion(solvers);
  }, 900_000);
});

describe("zero-crossing completion — case 5: the option's refusals of item 1", () => {
  // Production v6 controls without hooks or experimental options.
  const base = {
    surfacePolicy: V6,
    dims,
    center,
    tempC: -4.5,
    sigmaInfinity: 0.00225,
    dxUm: 0.35,
    pressurePa: 202650,
    paramSet: "M1",
    rngSeed: 1,
    domain: "hexPrism",
    farField: "monopole-matched",
  } as const;
  const complete = { boundaryZeroCrossing: "complete" } as const;

  it("refuses the completion under legacy-v3, v4, v5 and v7; v6 admits it", () => {
    for (const surfacePolicy of [
      "legacy-v3",
      "aggregate-hv-g1h1-v4",
      "aggregate-hv-g1h1-v5",
      "balance-hv-facet-v7",
    ] as const) {
      expect(() => new LKSolver({ ...base, ...complete, surfacePolicy }), surfacePolicy).toThrow(
        `boundaryZeroCrossing complete requires aggregate-hv-g1h1-v6, got ${surfacePolicy} (decision 0065)`,
      );
      expect(() => new LKSolver({ ...base, surfacePolicy }), surfacePolicy).not.toThrow();
    }
    expect(new LKSolver({ ...base, ...complete }).boundaryZeroCrossing).toBe("complete");
    // The width options of decisions 0058 and 0059 are admitted with it.
    const widthComplete = new LKSolver({
      ...base,
      ...complete,
      experimentalBasalWidthCells: 3,
      experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds: 16 },
    });
    expect(widthComplete.boundaryZeroCrossing).toBe("complete");
  });

  it("refuses the completion with facet dips or either hole-filling value", () => {
    const experiments = [
      [{ experimentalFacetDips: "both" }, "experimentalFacetDips"],
      [{ experimentalHoleFilling: "enabled" }, "experimentalHoleFilling enabled"],
      [{ experimentalHoleFilling: "disabled" }, "experimentalHoleFilling disabled"],
    ] as const;
    for (const [experiment, named] of experiments) {
      expect(() => new LKSolver({ ...base, ...complete, ...experiment }), named).toThrow(
        `boundaryZeroCrossing complete cannot combine with ${named} (decision 0065 item 1)`,
      );
      // The control: the experiment alone is admitted under v6 and M1.
      expect(() => new LKSolver({ ...base, ...experiment }), named).not.toThrow();
    }
  });

  it("refuses an unknown value by name, after the R26 hook guard", () => {
    expect(
      () => new LKSolver({ ...base, boundaryZeroCrossing: "clamp" as unknown as "complete" }),
    ).toThrow("boundaryZeroCrossing must be throw or complete, got clamp");
    for (const boundaryZeroCrossing of ["throw", "complete"] as const) {
      expect(new LKSolver({ ...base, boundaryZeroCrossing }).boundaryZeroCrossing).toBe(boundaryZeroCrossing);
    }
    expect(
      () =>
        new LKSolver({
          ...base,
          surfacePolicy: "balance-hv-facet-v7",
          ...complete,
          testExtraSeedSites: [above],
        }),
    ).toThrow(/TEST-ONLY hook/);
  });
});

// Phase 10 WP1b — the known-answer harness under balance-hv-facet-v7 (decision 0064 item 7;
// program plan, WP1b protocol items 2, 4, 7 and 8).
//
// Companions of solver-cpu/test/known-answer.test.ts, which stays as it is and keeps pinning the
// registered aggregate-hv-g1h1-v6 path. Tiny lattices only; the 34 registered rows run through the
// harness's own command line. Three things are held here:
//   - the harness reads the new policy's growth total with the facet area A_b, which it writes
//     out for itself, and a reading without it fails;
//   - a row and a table of one policy are never taken for the other's. (The same refusal for a
//     saved field, for an output directory and for a control table that is not the committed one
//     lives in the command line, main.ts, which no test imports; the results folder keeps the log
//     of each of those refusals run by hand.)
//   - the acceptance step computes the three criteria and the forecast marks as registered, and
//     every registered clause has a control that fails it.

import { describe, expect, it } from "vitest";
import {
  ABSOLUTE_BOUND_ROWS,
  assessAcceptance,
  CONTROL_TABLE_SHA256,
  PROBE_KNOWN_ROWS,
  probeSingleTotalsFromSummary,
  TREND_ROWS,
} from "../../verification/known-answer/acceptance.ts";
import {
  KNOWN_ANSWER_CASES,
  knownAnswerCase,
  ONE_ATMOSPHERE_PA,
  PERFECT_ABSORBER_PRESSURE_PA,
} from "../../verification/known-answer/cases.ts";
import { computeReference, type ReferenceRow } from "../../verification/known-answer/reference.ts";
import { shapeOffsets, SITE_VOLUME_CELLS } from "../../verification/known-answer/shapes.ts";
import {
  buildCase,
  fieldSnapshot,
  harnessFacetArea,
  isKnownAnswerPolicy,
  knownAnswerConditions,
  KNOWN_ANSWER_BALANCE_POLICY,
  KNOWN_ANSWER_CONDITIONS,
  KNOWN_ANSWER_DEFAULT_POLICY,
  KNOWN_ANSWER_POLICIES,
  readStaticTotals,
  relaxInChunks,
  restoreField,
  type KnownAnswerPolicy,
  type StaticCase,
} from "../../verification/known-answer/static-solve.ts";
import {
  assembleLatticeRow,
  assembleTable,
  assertSinglePolicy,
  BALANCE_TOTALS_AGREEMENT_LIMIT,
  declaredPolicy,
  gateBandG2,
  gateVerdictG2,
  joinRow,
  LATTICE_SCHEMA_V1,
  LATTICE_SCHEMA_V2,
  TABLE_SCHEMA_V1,
  TABLE_SCHEMA_V2,
  worseBand,
  type K4Pair,
  type KnownAnswerTable,
  type LatticeRow,
  type TableRow,
} from "../../verification/known-answer/table.ts";

const BALANCE = KNOWN_ANSWER_BALANCE_POLICY;
const V6 = KNOWN_ANSWER_DEFAULT_POLICY;
const PRISM_AREA = 2 / Math.sqrt(3);
const RUN = { command: "test", node: "test", startedAt: "test", finishedAt: "test", wallSeconds: 0, resumedAtSweeps: [] };

function solve(staticCase: StaticCase, chunkSweeps: number, policy: KnownAnswerPolicy) {
  const built = buildCase(staticCase, chunkSweeps, policy);
  const outcome = relaxInChunks(built, 400_000);
  expect(outcome.converged).toBe(true);
  return { built, outcome, totals: readStaticTotals(built, staticCase.alphaHKConstant, outcome.lastReport) };
}

describe("known-answer harness — the two admitted surface policies", () => {
  it("admits exactly the registered v6 policy and decision 0064's", () => {
    expect([...KNOWN_ANSWER_POLICIES]).toEqual(["aggregate-hv-g1h1-v6", "balance-hv-facet-v7"]);
    for (const policy of KNOWN_ANSWER_POLICIES) expect(isKnownAnswerPolicy(policy)).toBe(true);
    for (const other of ["aggregate-hv-g1h1-v5", "aggregate-hv-g1h1-v4", "legacy-v3", "balance-hv-facet-v8", "", null, undefined, 7]) {
      expect(isKnownAnswerPolicy(other), String(other)).toBe(false);
    }
  });

  it("derives a policy's registered conditions by replacing the policy and nothing else", () => {
    // v6 gets the registered object itself, so the committed rows compare as they always did.
    expect(knownAnswerConditions(V6)).toBe(KNOWN_ANSWER_CONDITIONS);
    const balance = knownAnswerConditions(BALANCE);
    expect(Object.keys(balance)).toEqual(Object.keys(KNOWN_ANSWER_CONDITIONS));
    expect(balance.surfacePolicy).toBe("balance-hv-facet-v7");
    expect({ ...balance, surfacePolicy: V6 }).toEqual(KNOWN_ANSWER_CONDITIONS);
    expect(() => knownAnswerConditions("aggregate-hv-g1h1-v5" as never)).toThrow(/not admitted/);
  });

  it("writes the facet area out for itself: 2/sqrt(3) where (n_T, n_Z) = (2, 0), 1 elsewhere", () => {
    for (let nT = 0; nT <= 6; nT++) {
      for (let nZ = 0; nZ <= 2; nZ++) {
        if (nT === 0 && nZ === 0) continue;
        expect(harnessFacetArea(nT, nZ), `[${nT}${nZ}]`).toBe(nT === 2 && nZ === 0 ? PRISM_AREA : 1);
      }
    }
  });

  it("builds v6 unless told otherwise and refuses a policy it does not admit", () => {
    const ball: StaticCase = {
      id: "test-ball3",
      shape: { kind: "ball", radiusCells: 3 },
      alphaHKConstant: 1,
      pressurePa: ONE_ATMOSPHERE_PA,
      domainHalfExtent: 10,
    };
    expect(buildCase(ball, 100).solver.surfacePolicy).toBe("aggregate-hv-g1h1-v6");
    expect(buildCase(ball, 100, V6).solver.surfacePolicy).toBe("aggregate-hv-g1h1-v6");
    expect(buildCase(ball, 100, BALANCE).solver.surfacePolicy).toBe("balance-hv-facet-v7");
    expect(() => buildCase(ball, 100, "aggregate-hv-g1h1-v5" as never)).toThrow(/not admitted/);
  });
});

describe("known-answer static solve under balance-hv-facet-v7", () => {
  const ball: StaticCase = {
    id: "test-ball3",
    shape: { kind: "ball", radiusCells: 3 },
    alphaHKConstant: 1,
    pressurePa: ONE_ATMOSPHERE_PA,
    domainHalfExtent: 10,
  };
  const slowBall: StaticCase = { ...ball, id: "test-ball3-slow", alphaHKConstant: 0.1 };

  it("imposes the constant on every boundary cell and reproduces the balance law", () => {
    for (const staticCase of [ball, slowBall]) {
      const { built, totals } = solve(staticCase, 100_000, BALANCE);
      expect(built.hooks).toEqual(["testAlphaOverride", "testExtraSeedSites"]);
      expect(totals.overrideBypassedCells).toBe(0);
      expect(totals.attachedSites).toBe(shapeOffsets(staticCase.shape).length);
      const solver = built.solver;
      const ratio = solver.dxM / solver.x0M;
      let prismCells = 0;
      for (const cell of solver.boundaryCells()) {
        const [nT, nZ] = solver.neighborCounts(cell);
        const area = nT === 2 && nZ === 0 ? PRISM_AREA : 1;
        if (area !== 1) prismCells++;
        const state = solver.balanceBoundaryState(cell);
        expect(state.alphaHKBoundary).toBe(staticCase.alphaHKConstant);
        expect(state.facetArea).toBe(area);
        // sigma_b * (1 + (3/14) * A_b * alphaHK * dx/x0) = sigma_cand, the balance law.
        expect(
          (state.sigmaBoundary * (1 + (3 / 14) * area * staticCase.alphaHKConstant * ratio)) / state.sigmaCandidate,
        ).toBeCloseTo(1, 12);
        expect(state.sigmaCandidate - state.sigmaBoundary).toBeGreaterThan(0);
        // The aggregate accessor has nothing to say under this policy.
        expect(() => solver.boundaryState(cell)).toThrow(/reports through balanceBoundaryState/);
      }
      expect(prismCells).toBeGreaterThan(0);
    }
  });

  it("rebuilds the exchange from the public field, meets both criteria, and balances", () => {
    for (const staticCase of [ball, slowBall]) {
      const { outcome, totals } = solve(staticCase, 100_000, BALANCE);
      expect(totals.exchangeRelativeDifference).toBeLessThan(1e-6);
      expect(totals.divergenceRecomputed).toBeLessThan(KNOWN_ANSWER_CONDITIONS.divTol);
      expect(outcome.lastReport.residual as number).toBeLessThan(KNOWN_ANSWER_CONDITIONS.relaxTol);
      expect(outcome.lastReport.minLocalSurfaceExchangeDiagnostic as number).toBeGreaterThan(0);
      expect(totals.minBoundarySigma).toBeGreaterThan(0);
      expect(totals.maxBoundarySigma).toBeLessThan(KNOWN_ANSWER_CONDITIONS.sigmaInfinity);
      // Growth equals transport: a consequence of the rule, checked here as a check of the code.
      expect(Math.abs(totals.growthOverTransport - 1)).toBeLessThan(BALANCE_TOTALS_AGREEMENT_LIMIT);

      const balance = totals.balance;
      expect(balance).toBeDefined();
      if (balance === undefined) return;
      expect(balance.facetAreaMismatchCells).toBe(0);
      expect(balance.negativeRebuiltExchangeCells).toBe(0);
      expect(balance.minRebuiltLocalExchange).toBeGreaterThan(0);
      // Rebuilt one sweep later, so this carries the last sweep's change and not only rounding.
      expect(balance.maxIdentityResidualOverCandidate).toBeLessThan(1e-6);
      // Per-class sums: sorted keys, the same classes as the census, and both totals follow.
      const keys = Object.keys(balance.alphaHKSigmaSumByClass);
      expect(keys).toEqual([...keys].sort());
      expect(keys).toEqual(Object.keys(totals.boundaryCensus).sort());
      let weighted = 0;
      let unweighted = 0;
      for (const key of keys) {
        const [nT, nZ] = key.split(",").map(Number);
        weighted += (nT === 2 && nZ === 0 ? PRISM_AREA : 1) * balance.alphaHKSigmaSumByClass[key];
        unweighted += balance.alphaHKSigmaSumByClass[key];
      }
      expect(balance.areaWeightedAlphaHKSigmaSum).toBe(weighted);
      expect(unweighted / totals.alphaHKSigmaSum).toBeCloseTo(1, 12);
      expect(weighted).toBeGreaterThan(unweighted);
    }
  });

  it("the registered v6 path keeps its form: no balance readout and growth below transport", () => {
    const { totals } = solve(ball, 100_000, V6);
    expect("balance" in totals).toBe(false);
    expect(totals.growthOverTransport).toBeLessThan(0.9);
  });

  it("gives the same solve whether relaxed in one call or in chunks", () => {
    const whole = solve(ball, 100_000, BALANCE);
    const chunked = solve(ball, 64, BALANCE);
    expect(chunked.outcome.calls).toBeGreaterThan(3);
    expect(chunked.outcome.totalSweeps).toBe(whole.outcome.totalSweeps);
    expect(chunked.totals.transportPerSweep).toBe(whole.totals.transportPerSweep);
    expect(chunked.totals.alphaHKSigmaSum).toBe(whole.totals.alphaHKSigmaSum);
    expect(chunked.totals.balance!.areaWeightedAlphaHKSigmaSum).toBe(whole.totals.balance!.areaWeightedAlphaHKSigmaSum);
    expect(chunked.totals.balance!.alphaHKSigmaSumByClass).toEqual(whole.totals.balance!.alphaHKSigmaSumByClass);
  });

  it("continues identically from a saved field in a fresh solver", () => {
    const whole = solve(ball, 100_000, BALANCE);
    const first = buildCase(ball, 64, BALANCE);
    const partial = relaxInChunks(first, 400_000, 0, (total) => total < 192);
    expect(partial.converged).toBe(false);
    const saved = fieldSnapshot(first.solver);
    const second = buildCase(ball, 64, BALANCE);
    restoreField(second.solver, saved);
    const resumed = relaxInChunks(second, 400_000, partial.totalSweeps);
    expect(resumed.converged).toBe(true);
    expect(resumed.totalSweeps).toBe(whole.outcome.totalSweeps);
    const totals = readStaticTotals(second, ball.alphaHKConstant, resumed.lastReport);
    expect(totals.transportPerSweep).toBe(whole.totals.transportPerSweep);
    expect(totals.alphaHKSigmaSum).toBe(whole.totals.alphaHKSigmaSum);
    expect(totals.balance!.areaWeightedAlphaHKSigmaSum).toBe(whole.totals.balance!.areaWeightedAlphaHKSigmaSum);
    expect(() => restoreField(second.solver, saved)).toThrow(/before convergence/);
  });

  it("reads as its growth total the fill the solver then places, cell by cell, with A_b", () => {
    // Executed: one interface update on a throwaway solver. Growth equal to transport alone would
    // pass a solver that sinks with A_b and fills without it; this would not.
    const { built } = solve(slowBall, 100_000, BALANCE);
    const solver = built.solver;
    const before = [...solver.boundaryCells()].map((cell) => ({
      cell,
      state: solver.balanceBoundaryState(cell),
      counts: solver.neighborCounts(cell),
    }));
    const report = solver.advanceSurface();
    const deltaTime = report.deltaTimeSeconds as number;
    expect(deltaTime).toBeGreaterThan(0);
    let checked = 0;
    let prismChecked = 0;
    let placed = 0;
    let demanded = 0;
    let demandedWithoutArea = 0;
    for (const { cell, state, counts } of before) {
      if (solver.a[cell] === 1) continue; // attached by the geometric hole-fill rule, not by kinetics
      const area = counts[0] === 2 && counts[1] === 0 ? PRISM_AREA : 1;
      const expected = (area * state.alphaHKBoundary * solver.vKinMS * state.sigmaBoundary * deltaTime) / solver.dxM;
      expect(solver.f[cell] / expected).toBeCloseTo(1, 10);
      placed += solver.f[cell];
      demanded += expected;
      demandedWithoutArea += expected / area;
      checked++;
      if (area !== 1) prismChecked++;
    }
    expect(checked).toBeGreaterThan(before.length / 2);
    expect(prismChecked).toBeGreaterThan(0);
    expect(placed / demanded).toBeCloseTo(1, 10);
    // The control: the same sum without the area is not what was placed.
    expect(placed / demandedWithoutArea).toBeGreaterThan(1.001);
  });

  it("pins the growth total's conversion to that executed fill, with the constants written out", () => {
    const { built, totals } = solve(slowBall, 100_000, BALANCE);
    const solver = built.solver;
    const before = [...solver.boundaryCells()].map((cell) => ({
      state: solver.balanceBoundaryState(cell),
      counts: solver.neighborCounts(cell),
    }));
    expect(solver.advanceSurface().deltaTimeSeconds as number).toBeGreaterThan(0);
    const siteVolumeM3 = (Math.sqrt(3) / 2) * solver.dxM * solver.dxM * solver.dxM;
    let fillPerSecond = 0;
    for (const { state, counts } of before) {
      const area = counts[0] === 2 && counts[1] === 0 ? PRISM_AREA : 1;
      fillPerSecond += (area * state.alphaHKBoundary * solver.vKinMS * state.sigmaBoundary) / solver.dxM;
    }
    const volumeRate = fillPerSecond * siteVolumeM3;
    expect(totals.growthVolumeRateM3PerS / volumeRate).toBeCloseTo(1, 12);
    const capacitanceCells =
      volumeRate / (4 * Math.PI * solver.x0M * solver.vKinMS * KNOWN_ANSWER_CONDITIONS.sigmaInfinity * solver.dxM);
    expect(totals.growthCapacitanceCells / capacitanceCells).toBeCloseTo(1, 12);
  });

  it("finds its growth total in the far field too, where v6's is not", () => {
    // The one check of the balance that does not pass through a copy of the stencil: a fit of the
    // converged field against 1/rho over a spherical annulus gives the strength of its 1/rho term.
    const midBall: StaticCase = {
      id: "test-ball5",
      shape: { kind: "ball", radiusCells: 5 },
      alphaHKConstant: 1,
      pressurePa: PERFECT_ABSORBER_PRESSURE_PA,
      domainHalfExtent: 20,
    };
    const farFieldStrength = (policy: KnownAnswerPolicy) => {
      const { built, totals } = solve(midBall, 100_000, policy);
      const { nx, ny, nz } = built.dims;
      const [ic, jc, kc] = built.center;
      const sigma = built.solver.sigma;
      const inner = 9;
      const outer = 0.95 * (Math.sqrt(3) / 2) * midBall.domainHalfExtent;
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
      return { fromFarField: -slope / KNOWN_ANSWER_CONDITIONS.sigmaInfinity, totals };
    };
    const balance = farFieldStrength(BALANCE);
    expect(Math.abs(balance.totals.transportCapacitanceCells / balance.fromFarField - 1)).toBeLessThan(0.01);
    expect(Math.abs(balance.totals.growthCapacitanceCells / balance.fromFarField - 1)).toBeLessThan(0.01);
    // The control: under v6 the growth total is not the far-field strength.
    const aggregate = farFieldStrength(V6);
    expect(aggregate.totals.growthCapacitanceCells / aggregate.fromFarField).toBeLessThan(0.9);
  });

  it("on a prism a growth total that weights [20] by 1 fails the balance", () => {
    const prism: StaticCase = {
      id: "test-prism",
      shape: { kind: "hexPrism", hexRadiusCells: 2, layers: 3 },
      alphaHKConstant: 1,
      pressurePa: PERFECT_ABSORBER_PRESSURE_PA,
      domainHalfExtent: 9,
    };
    const { built, totals } = solve(prism, 100_000, BALANCE);
    expect(built.hooks).toEqual(["testAlphaOverride"]);
    expect(totals.attachedSites).toBe(19 * 3);
    expect(totals.overrideBypassedCells).toBe(0);
    expect(totals.boundaryCensus["2,0"]).toBeGreaterThan(0);
    expect(Math.abs(totals.growthOverTransport - 1)).toBeLessThan(BALANCE_TOTALS_AGREEMENT_LIMIT);
    // The negative control: the v6 reading of growth, the unweighted sum, on the same converged row.
    const ratio = built.solver.dxM / built.solver.x0M;
    const unweightedGrowth =
      (SITE_VOLUME_CELLS * ratio * totals.alphaHKSigmaSum) / (4 * Math.PI * KNOWN_ANSWER_CONDITIONS.sigmaInfinity);
    const unweightedOverTransport = unweightedGrowth / totals.transportCapacitanceCells;
    expect(unweightedOverTransport).toBeGreaterThan(Math.sqrt(3) / 2);
    expect(unweightedOverTransport).toBeLessThan(1 - 1e-3);
    expect(Math.abs(unweightedOverTransport - 1)).toBeGreaterThan(1000 * BALANCE_TOTALS_AGREEMENT_LIMIT);
  });
});

describe("known-answer table under balance-hv-facet-v7", () => {
  // One real registered row, the smallest, under each policy; one reference serves both.
  const row = knownAnswerCase("k3-block-3-7");
  const lattices = new Map<KnownAnswerPolicy, LatticeRow>();
  for (const policy of KNOWN_ANSWER_POLICIES) {
    const built = buildCase(row, 100_000, policy);
    const outcome = relaxInChunks(built, 400_000);
    const totals = readStaticTotals(built, row.alphaHKConstant, outcome.lastReport);
    lattices.set(policy, assembleLatticeRow(row, built, outcome, totals, RUN));
  }
  const balanceRow = lattices.get(BALANCE) as LatticeRow;
  const aggregateRow = lattices.get(V6) as LatticeRow;
  const reference: ReferenceRow = computeReference(row, { walkers: 40_000, seed: 5, epsilonCells: 1e-3 });
  const mutate = <T>(value: T, change: (copy: T) => void): T => {
    const copy = structuredClone(value);
    change(copy);
    return copy;
  };
  type Writable<T> = { -readonly [K in keyof T]: Writable<T[K]> };

  it("gives each policy's row its own schema and names the policy in both places", () => {
    expect(aggregateRow.schema).toBe(LATTICE_SCHEMA_V1);
    expect(aggregateRow.conditions).toEqual(KNOWN_ANSWER_CONDITIONS);
    expect(declaredPolicy(aggregateRow)).toBe("aggregate-hv-g1h1-v6");
    expect(balanceRow.schema).toBe(LATTICE_SCHEMA_V2);
    expect(balanceRow.conditions.surfacePolicy).toBe("balance-hv-facet-v7");
    expect(balanceRow.solver.surfacePolicy).toBe("balance-hv-facet-v7");
    expect(declaredPolicy(balanceRow)).toBe("balance-hv-facet-v7");
    expect(
      declaredPolicy(mutate(balanceRow, (copy) => { (copy as Writable<LatticeRow>).solver.surfacePolicy = V6; })),
    ).toBeNull();
  });

  it("joins a balance row with the same reference and reads one total", () => {
    const joined = joinRow(balanceRow, reference, BALANCE);
    if ("problem" in joined) throw new Error(joined.problem);
    expect(joined.referenceKind).toBe("walk-in-cavity");
    expect(Math.abs(joined.growthOverTransport - 1)).toBeLessThan(BALANCE_TOTALS_AGREEMENT_LIMIT);
    expect(Math.abs(joined.growthError - joined.transportError)).toBeLessThan(2 * BALANCE_TOTALS_AGREEMENT_LIMIT);
    // The same body and the same reference as the v6 join: only the lattice total moved.
    const control = joinRow(aggregateRow, reference);
    if ("problem" in control) throw new Error(control.problem);
    expect(joined.referenceCapacitanceCells).toBe(control.referenceCapacitanceCells);
    expect(joined.attachedSites).toBe(control.attachedSites);
    expect(joined.boundaryCells).toBe(control.boundaryCells);
    expect(control.growthCapacitanceCells).toBeLessThan(control.transportCapacitanceCells);
    // A perfect absorber: the field of the two policies is nearly the same.
    expect(Math.abs(joined.transportError - control.transportError)).toBeLessThan(0.005);
  });

  it("refuses, by name, a row of one policy in a table of the other", () => {
    const balanceInAggregate = joinRow(balanceRow, reference);
    expect("problem" in balanceInAggregate && balanceInAggregate.problem).toMatch(
      /declares surface policy balance-hv-facet-v7; this table is registered for aggregate-hv-g1h1-v6/,
    );
    const aggregateInBalance = joinRow(aggregateRow, reference, BALANCE);
    expect("problem" in aggregateInBalance && aggregateInBalance.problem).toMatch(
      /declares surface policy aggregate-hv-g1h1-v6; this table is registered for balance-hv-facet-v7/,
    );
    const unknownTable = joinRow(balanceRow, reference, "aggregate-hv-g1h1-v5" as never);
    expect("problem" in unknownTable && unknownTable.problem).toMatch(/not admitted/);
  });

  it("refuses a balance row whose artifact fails any registered precondition", () => {
    const scaleSums = (copy: LatticeRow, factor: number): void => {
      const totals = (copy as Writable<LatticeRow>).totals!;
      const balance = totals.balance!;
      for (const key of Object.keys(balance.alphaHKSigmaSumByClass)) balance.alphaHKSigmaSumByClass[key] *= factor;
      balance.areaWeightedAlphaHKSigmaSum *= factor;
      totals.alphaHKSigmaSum *= factor;
      totals.growthCapacitanceCells *= factor;
    };
    const refusals: ReadonlyArray<readonly [string, LatticeRow, RegExp]> = [
      ["policy named differently in the two places", mutate(balanceRow, (copy) => { (copy as Writable<LatticeRow>).solver.surfacePolicy = V6; }), /registered/],
      ["v6 schema on a balance row", mutate(balanceRow, (copy) => { (copy as { schema: string }).schema = LATTICE_SCHEMA_V1; }), /schema/],
      ["no balance readout", mutate(balanceRow, (copy) => { delete (copy as Writable<LatticeRow>).totals!.balance; }), /balance readout/],
      ["facet area differs from the rule", mutate(balanceRow, (copy) => { (copy as Writable<LatticeRow>).totals!.balance!.facetAreaMismatchCells = 1; }), /facet area/],
      ["unsorted class keys", mutate(balanceRow, (copy) => {
        const balance = (copy as Writable<LatticeRow>).totals!.balance!;
        const entries = Object.entries(balance.alphaHKSigmaSumByClass).reverse();
        balance.alphaHKSigmaSumByClass = Object.fromEntries(entries);
      }), /sorted order/],
      ["a class missing from the sums", mutate(balanceRow, (copy) => { delete (copy as Writable<LatticeRow>).totals!.balance!.alphaHKSigmaSumByClass["2,0"]; }), /sorted order/],
      // The v6 reading: the unweighted sum stored as if it were the growth sum.
      ["growth stored without the area", mutate(balanceRow, (copy) => {
        const totals = (copy as Writable<LatticeRow>).totals!;
        totals.growthCapacitanceCells *= totals.alphaHKSigmaSum / totals.balance!.areaWeightedAlphaHKSigmaSum;
        totals.balance!.areaWeightedAlphaHKSigmaSum = totals.alphaHKSigmaSum;
      }), /per-class sums/],
      ["negative local exchange in the last sweep", mutate(balanceRow, (copy) => { (copy as Writable<LatticeRow>).relaxation.lastReport.minLocalSurfaceExchangeDiagnostic = -1e-12; }), /negative exchange/],
      ["no minimum reported", mutate(balanceRow, (copy) => { (copy as Writable<LatticeRow>).relaxation.lastReport.minLocalSurfaceExchangeDiagnostic = null; }), /negative exchange/],
      // Every stored sum scaled together: internally consistent, but not what the field gave up.
      ["sums that are not the reported sink", mutate(balanceRow, (copy) => scaleSums(copy, 1.0001)), /summed kinetic sink/],
      ["unconverged", mutate(balanceRow, (copy) => { (copy as Writable<LatticeRow>).relaxation.converged = false; }), /did not converge/],
      ["bypassed override", mutate(balanceRow, (copy) => { (copy as Writable<LatticeRow>).totals!.overrideBypassedCells = 1; }), /bypassed/],
      ["loosened tolerance", mutate(balanceRow, (copy) => { (copy as Writable<LatticeRow>).conditions.relaxTol = 1e-3 as never; }), /registered/],
    ];
    for (const [name, bad, pattern] of refusals) {
      const joined = joinRow(bad, reference, BALANCE);
      expect("problem" in joined, name).toBe(true);
      if ("problem" in joined) expect(joined.problem, name).toMatch(pattern);
    }
    // And the registered v6 row may not carry the new readout.
    const decorated = joinRow(
      mutate(aggregateRow, (copy) => {
        (copy as Writable<LatticeRow>).totals!.balance = structuredClone(balanceRow.totals!.balance) as never;
      }),
      reference,
    );
    expect("problem" in decorated && decorated.problem).toMatch(/carries a balance readout/);
  });

  it("assembles a table that records its policy and marks none of WP1's forecasts", () => {
    const table = assembleTable(new Map([[row.id, balanceRow]]), new Map([[row.id, reference]]), BALANCE);
    expect(table.schema).toBe(TABLE_SCHEMA_V2);
    expect(table.surfacePolicy).toBe("balance-hv-facet-v7");
    expect(table.rows.length).toBe(1);
    expect(table.problems).toEqual([]);
    expect(table.missing.length).toBe(KNOWN_ANSWER_CASES.length - 1);
    expect(table.gateG2.complete).toBe(false);
    expect(table.gateG2.verdict).toBeNull();
    expect(table.forecasts).toEqual([]);
    // The registered v6 table keeps its schema, its keys and its forecast block.
    const aggregate = assembleTable(new Map([[row.id, aggregateRow]]), new Map([[row.id, reference]]));
    expect(aggregate.schema).toBe(TABLE_SCHEMA_V1);
    expect("surfacePolicy" in aggregate).toBe(false);
    expect(Object.keys(aggregate)).toEqual([
      "schema", "label", "claimBoundary", "registeredRows", "rows", "problems", "missing", "k4", "gateG2", "forecasts",
    ]);
    expect(aggregate.forecasts.map((mark) => mark.id)).toEqual(["F5", "F6", "F13", "F14", "F15", "F16", "F17"]);
    // A row of the other policy handed to either table is a refusal, never a scored row.
    const wrong = assembleTable(new Map([[row.id, aggregateRow]]), new Map([[row.id, reference]]), BALANCE);
    expect(wrong.rows).toEqual([]);
    expect(wrong.problems.length).toBe(1);
    expect(() => assembleTable(new Map(), new Map(), "aggregate-hv-g1h1-v5" as never)).toThrow(/not admitted/);
  });

  it("refuses to assemble over a set of rows that mixes policies", () => {
    const clean = new Map([["k3-block-3-7", balanceRow]]);
    expect(() => assertSinglePolicy(clean, BALANCE)).not.toThrow();
    expect(() => assertSinglePolicy(clean, V6)).toThrow(
      /refusing a table for aggregate-hv-g1h1-v6: 1 lattice row\(s\) are of another surface policy: k3-block-3-7 \(balance-hv-facet-v7\)/,
    );
    const mixed = new Map([
      ["k3-block-3-7", balanceRow],
      ["k3-block-7-15", aggregateRow],
    ]);
    expect(() => assertSinglePolicy(mixed, BALANCE)).toThrow(/k3-block-7-15 \(aggregate-hv-g1h1-v6\)/);
    expect(() => assertSinglePolicy(mixed, V6)).toThrow(/k3-block-3-7 \(balance-hv-facet-v7\)/);
    const torn = new Map([
      ["k3-block-3-7", mutate(balanceRow, (copy) => { (copy as Writable<LatticeRow>).solver.surfacePolicy = V6; })],
    ]);
    expect(() => assertSinglePolicy(torn, BALANCE)).toThrow(/no single policy/);
    expect(() => assertSinglePolicy(new Map(), "aggregate-hv-g1h1-v5" as never)).toThrow(/not admitted/);
  });

  // ── The acceptance step, on synthetic tables built from one real joined row ────────────────

  const template = (() => {
    const joined = joinRow(balanceRow, reference, BALANCE);
    if ("problem" in joined) throw new Error(joined.problem);
    return joined;
  })();

  /** v6 transport errors for the roster, shaped like the committed table's. */
  function controlError(id: string): number {
    const k4 = id.endsWith("-k4");
    const base = id.replace(/-k4$/, "");
    const table: Record<string, number> = {
      "k1-ball6-a1": 0.14, "k1-ball12-a1": 0.07, "k1-ball24-a1": 0.04,
      "k1-ball6-a0p1": 0.18, "k1-ball12-a0p1": 0.14, "k1-ball24-a0p1": 0.08,
      "k1-ball6-a0p01": 0.47, "k1-ball12-a0p01": 0.28, "k1-ball24-a0p01": 0.19,
      "k1p-ball6": 0.12, "k1p-ball12": 0.06, "k1p-ball24": 0.035,
      "k2-oblate-32-8": 0.043, "k2-prolate-8-32": 0.059, "k2-oblate-16-4": 0.08, "k2-prolate-4-16": 0.1,
      "k3-plate-25-13": 0.043, "k3-block-7-15": 0.082, "k3-column-7-61": 0.049,
      "k3-plate-13-7": 0.07, "k3-block-3-7": 0.139, "k3-column-3-29": 0.097,
    };
    const value = table[base];
    if (value === undefined) throw new Error(`no synthetic control for ${id}`);
    return k4 ? value - (base === "k3-block-7-15" ? 0.0133 : 0.008) : value;
  }

  /** Single totals under the new policy that meet every criterion and every forecast. */
  function balanceError(id: string): number {
    const k4 = id.endsWith("-k4");
    const base = id.replace(/-k4$/, "");
    const finite: Record<string, number> = {
      "k1-ball6-a1": 0.0994, "k1-ball12-a1": 0.05, "k1-ball24-a1": 0.03,
      "k1-ball6-a0p1": 0.0657, "k1-ball12-a0p1": 0.03, "k1-ball24-a0p1": 0.01,
      "k1-ball6-a0p01": 0.0372, "k1-ball12-a0p01": -0.0304, "k1-ball24-a0p01": -0.05,
    };
    if (base in finite) return k4 ? finite[base] - 0.005 : finite[base];
    // Perfect absorbers sit just under the v6 transport error.
    return controlError(id) - 0.0005;
  }

  function syntheticTable(policy: KnownAnswerPolicy, errorOf: (id: string) => number): KnownAnswerTable {
    const rows: TableRow[] = KNOWN_ANSWER_CASES.map((registered) => {
      const transportError = errorOf(registered.id);
      const growthOverTransport = policy === BALANCE ? 1 : 0.65;
      return {
        ...template,
        id: registered.id,
        family: registered.family,
        marked: registered.marked,
        k4Of: registered.k4Of,
        description: registered.description,
        alphaHKConstant: registered.alphaHKConstant,
        domainHalfExtentCells: registered.domainHalfExtent,
        transportError,
        // Under the balance policy the two totals are one number, so the two errors are too;
        // (1 + e) * 1 - 1 would differ from e in the last place and move a mark off a band edge.
        growthError: policy === BALANCE ? transportError : (1 + transportError) * growthOverTransport - 1,
        growthOverTransport,
      };
    });
    const byId = new Map(rows.map((entry) => [entry.id, entry]));
    const k4: K4Pair[] = rows.flatMap((entry) => {
      if (entry.k4Of === null) return [];
      const base = byId.get(entry.k4Of) as TableRow;
      const transportErrorChange = entry.transportError - base.transportError;
      const growthErrorChange = entry.growthError - base.growthError;
      return [{
        base: base.id,
        larger: entry.id,
        transportErrorChange,
        growthErrorChange,
        withinOnePoint: Math.abs(transportErrorChange) < 0.01 && Math.abs(growthErrorChange) < 0.01,
        freeSpaceTransportErrorChange: 0,
      }];
    });
    const marks = rows.filter((entry) => entry.marked).map((entry) => {
      const transportBand = gateBandG2(Math.abs(entry.transportError));
      const growthBand = gateBandG2(Math.abs(entry.growthError));
      return {
        id: entry.id,
        transportError: entry.transportError,
        growthError: entry.growthError,
        transportBand,
        growthBand,
        band: worseBand(transportBand, growthBand),
      };
    });
    const worstBand = marks.map((entry) => entry.band).reduce(worseBand);
    const k4AllWithinOnePoint = k4.every((pair) => pair.withinOnePoint);
    const gateG2 = {
      rule: "synthetic",
      marks,
      k4AllWithinOnePoint,
      worstBand,
      verdict: gateVerdictG2(true, worstBand, k4AllWithinOnePoint),
      complete: true,
    };
    const common = {
      label: template === null ? ("numerics verification" as const) : ("numerics verification" as const),
      claimBoundary: "synthetic",
      registeredRows: KNOWN_ANSWER_CASES.length,
      rows,
      problems: [],
      missing: [],
      k4,
      gateG2,
      forecasts: [],
    };
    return policy === BALANCE
      ? { schema: TABLE_SCHEMA_V2, surfacePolicy: BALANCE, ...common }
      : { schema: TABLE_SCHEMA_V1, ...common };
  }

  const control = syntheticTable(V6, controlError);
  const passing = syntheticTable(BALANCE, balanceError);
  const withErrors = (changes: Record<string, number>): KnownAnswerTable =>
    syntheticTable(BALANCE, (id) => (id in changes ? changes[id] : balanceError(id)));
  const outcomeOf = (report: ReturnType<typeof assessAcceptance>, id: string): string =>
    report.forecasts.find((mark) => mark.id === id)?.outcome ?? "absent";

  it("registers the roster split the forecasts rest on", () => {
    expect(PROBE_KNOWN_ROWS.length).toBe(11);
    const ids = new Set(KNOWN_ANSWER_CASES.map((entry) => entry.id));
    for (const id of [...PROBE_KNOWN_ROWS, ...ABSOLUTE_BOUND_ROWS, ...TREND_ROWS.alphaHKOne, ...TREND_ROWS.perfectAbsorber]) {
      expect(ids.has(id), id).toBe(true);
    }
    expect(KNOWN_ANSWER_CASES.length - PROBE_KNOWN_ROWS.length).toBe(23);
    expect(ABSOLUTE_BOUND_ROWS.length).toBe(12);
    expect(new Set(ABSOLUTE_BOUND_ROWS).size).toBe(12);
    for (const id of ABSOLUTE_BOUND_ROWS) {
      const registered = knownAnswerCase(id);
      expect(registered.family).toBe("K1");
      expect(registered.perfectAbsorber).toBe(false);
      expect(/ball(12|24)/.test(id)).toBe(true);
    }
    const unprobedAbsorbers = KNOWN_ANSWER_CASES.filter(
      (entry) => entry.perfectAbsorber && !PROBE_KNOWN_ROWS.includes(entry.id),
    );
    expect(unprobedAbsorbers.length).toBe(10);
    expect(CONTROL_TABLE_SHA256).toMatch(/^[0-9a-f]{64}$/);
  });

  it("reads the three criteria and the forecast marks on a table that meets them all", () => {
    const report = assessAcceptance(passing, control, null);
    expect(report.preconditions).toEqual({ met: true, problems: [] });
    expect(report.rows.length).toBe(34);
    expect(report.codeIsTheRule.growthEqualsTransport.passed).toBe(true);
    expect(report.codeIsTheRule.referencesReused.passed).toBe(true);
    expect(report.criteria.a.passed).toBe(true);
    expect(report.criteria.b.passed).toBe(true);
    expect(report.criteria.c.passed).toBe(true);
    expect(report.criteria.allPassed).toBe(true);
    expect(report.gateG2.worstBand).toBe("recorded");
    expect(report.gateG2.verdict).toBe("domain-change-above-one-point");
    expect(report.forecasts.map((mark) => mark.id)).toEqual(["F18", "F19", "F20", "F21", "F22", "F23", "F24"]);
    for (const mark of report.forecasts) expect(mark.outcome, mark.id).toBe("hit");
    expect(report.probe).toBeNull();
    const row = report.rows.find((entry) => entry.id === "k1-ball12-a1")!;
    expect(row.probeKnown).toBe(true);
    expect(row.allowance).toBeCloseTo(0.075, 12);
    expect(row.controlTransportMinusSingleTotal).toBeCloseTo(0.02, 12);
  });

  it("(a) fails when one row is beyond its v6 transport error plus half a point", () => {
    // k3-plate-13-7: v6 transport +7.0%, allowance 7.5%.
    expect(assessAcceptance(withErrors({ "k3-plate-13-7": 0.0749 }), control, null).criteria.a.passed).toBe(true);
    const report = assessAcceptance(withErrors({ "k3-plate-13-7": 0.0751 }), control, null);
    expect(report.criteria.a.passed).toBe(false);
    expect(report.criteria.a.failingRows).toEqual(["k3-plate-13-7"]);
    expect(report.criteria.allPassed).toBe(false);
    // The magnitude is what is bounded: a row far below its reference fails as well.
    expect(assessAcceptance(withErrors({ "k3-plate-13-7": -0.0751 }), control, null).criteria.a.passed).toBe(false);
  });

  it("(b) fails when one of the twelve ball rows is beyond 10%, though (a) still allows it", () => {
    // k1-ball12-a0p01: v6 transport +28%, so (a) allows 28.5%; (b) does not allow 10.1%.
    expect(assessAcceptance(withErrors({ "k1-ball12-a0p01": -0.1 }), control, null).criteria.b.passed).toBe(true);
    const report = assessAcceptance(withErrors({ "k1-ball12-a0p01": -0.101 }), control, null);
    expect(report.criteria.a.passed).toBe(true);
    expect(report.criteria.b.passed).toBe(false);
    expect(report.criteria.b.failingRows).toEqual(["k1-ball12-a0p01"]);
    // Radius 6 is reported without a bound.
    expect(assessAcceptance(withErrors({ "k1-ball6-a0p1": 0.15 }), control, null).criteria.b.passed).toBe(true);
  });

  it("(c) fails when the error does not fall with radius, in either reading", () => {
    const fast = assessAcceptance(withErrors({ "k1-ball24-a1": 0.051 }), control, null);
    expect(fast.criteria.c.passed).toBe(false);
    expect(fast.criteria.c.failingRows).toEqual([...TREND_ROWS.alphaHKOne]);
    const absorber = assessAcceptance(withErrors({ "k1p-ball12": 0.1196 }), control, null);
    expect(absorber.criteria.c.passed).toBe(false);
    expect(absorber.criteria.c.failingRows).toEqual([...TREND_ROWS.perfectAbsorber]);
    // An equal magnitude is not a fall.
    expect(assessAcceptance(withErrors({ "k1-ball24-a1": 0.05 }), control, null).criteria.c.passed).toBe(false);
    // The trend is read on magnitudes: a larger negative error at the largest radius fails it.
    expect(assessAcceptance(withErrors({ "k1-ball24-a1": -0.06 }), control, null).criteria.c.passed).toBe(false);
  });

  it("treats an unbalanced row and a changed reference as errors of the code, not as results", () => {
    const unbalanced = structuredClone(passing) as { rows: Array<{ id: string; growthOverTransport: number }> } & KnownAnswerTable;
    unbalanced.rows.find((entry) => entry.id === "k2-oblate-32-8")!.growthOverTransport = 1 + 2e-6;
    const first = assessAcceptance(unbalanced, control, null);
    expect(first.codeIsTheRule.growthEqualsTransport.passed).toBe(false);
    expect(first.codeIsTheRule.growthEqualsTransport.failingRows).toEqual(["k2-oblate-32-8"]);
    expect(first.criteria.allPassed).toBe(false);
    expect(outcomeOf(first, "F18")).toBe("miss");

    const moved = structuredClone(passing) as { rows: Array<{ id: string; referenceCapacitanceCells: number }> } & KnownAnswerTable;
    moved.rows.find((entry) => entry.id === "k3-column-7-61")!.referenceCapacitanceCells *= 1 + 1e-15;
    const second = assessAcceptance(moved, control, null);
    expect(second.codeIsTheRule.referencesReused.passed).toBe(false);
    expect(second.codeIsTheRule.referencesReused.failingRows).toEqual(["k3-column-7-61"]);
    expect(second.criteria.allPassed).toBe(false);
  });

  it("does not read the criteria from an incomplete or mislabelled table", () => {
    const cases: ReadonlyArray<readonly [string, (table: KnownAnswerTable) => KnownAnswerTable, KnownAnswerTable, RegExp]> = [
      ["a v6 table offered as the new policy's", () => syntheticTable(V6, balanceError), control, /schema/],
      ["a balance table offered as the control", (table) => table, passing, /control is not the registered v6 table/],
      ["a row short", (table) => ({ ...table, rows: table.rows.slice(1) }), control, /33 of 34 rows/],
      ["a refused row", (table) => ({ ...table, problems: [{ id: "k1p-ball6", problem: "x" }] }), control, /refused rows/],
      ["a missing row", (table) => ({ ...table, missing: ["k1p-ball6"] }), control, /missing rows/],
      ["an incomplete gate", (table) => ({ ...table, gateG2: { ...table.gateG2, complete: false } }), control, /incomplete/],
      ["rows out of roster order", (table) => ({ ...table, rows: [...table.rows].reverse() }), control, /roster in order/],
    ];
    for (const [name, change, against, pattern] of cases) {
      const report = assessAcceptance(change(passing), against, null);
      expect(report.preconditions.met, name).toBe(false);
      expect(report.preconditions.problems.join("; "), name).toMatch(pattern);
      expect(report.criteria.allPassed, name).toBe(false);
      for (const mark of report.forecasts) expect(mark.outcome, `${name} ${mark.id}`).toBe("not-scored");
    }
  });

  it("marks each forecast by its registered range, hit and miss", () => {
    const misses: ReadonlyArray<readonly [string, Record<string, number>]> = [
      ["F19", { "k2-prolate-8-32": 0.05 }], // not above 5%
      ["F19", { "k3-column-7-61": 0.0501 }], // not within 5%
      ["F20", { "k1p-ball24": 0.035 - 0.0016 }], // moved by more than 0.15 points
      ["F20", { "k2-oblate-16-4": 0.0801 }], // moved the wrong way
      ["F21", { "k1-ball24-a1": 0.0249 }],
      ["F21", { "k1-ball24-a1": 0.0341 }],
      ["F22", { "k1-ball12-a0p1": 0.0501 }],
      ["F22", { "k1-ball24-a0p1": -0.0101 }],
      ["F23", { "k1-ball24-a0p01": -0.0199 }],
      ["F23", { "k1-ball24-a0p01": -0.0901 }],
      ["F24", { "k3-block-7-15-k4": 0.0815 - 0.009 }], // the block pair now changes by under a point
    ];
    for (const [id, changes] of misses) {
      const report = assessAcceptance(withErrors(changes), control, null);
      expect(outcomeOf(report, id), `${id} ${JSON.stringify(changes)}`).toBe("miss");
    }
    // Inclusive bounds.
    for (const [id, changes] of [
      ["F21", { "k1-ball24-a1": 0.025 }],
      ["F21", { "k1-ball24-a1": 0.034 }],
      ["F23", { "k1-ball24-a0p01": -0.09 }],
      ["F23", { "k1-ball24-a0p01": -0.02 }],
      ["F20", { "k1p-ball24": 0.035 }],
    ] as const) {
      expect(outcomeOf(assessAcceptance(withErrors(changes), control, null), id), id).toBe("hit");
    }
    // With the block mark inside 5% the prolate mark alone keeps the worst band at recorded.
    const allPass = assessAcceptance(
      withErrors({ "k2-prolate-8-32": 0.0585, "k3-block-7-15": 0.049, "k3-block-7-15-k4": 0.037 }),
      control,
      null,
    );
    expect(allPass.gateG2.worstBand).toBe("recorded");
    expect(outcomeOf(allPass, "F19")).toBe("hit");
    // F24's verdict part: when every pair is under a point the verdict is the worst band.
    const tight = assessAcceptance(withErrors({ "k3-block-7-15-k4": 0.0815 - 0.005 }), control, null);
    expect(tight.gateG2.verdict).toBe("recorded");
    expect(outcomeOf(tight, "F24")).toBe("miss");
  });

  it("gives every registered clause of F19, F22 and F24 a control that fails it alone", () => {
    const outcome = (id: string, changes: Record<string, number>) => {
      const report = assessAcceptance(withErrors(changes), control, null);
      expect(report.preconditions.met, `${id} ${JSON.stringify(changes)}`).toBe(true);
      return { mark: outcomeOf(report, id), report };
    };

    // F19, "oblate 32:8, plate (25, 13) and column (7, 61) within 5%": each of the three alone,
    // on either side of zero, and the bound is inclusive.
    for (const id of ["k2-oblate-32-8", "k3-plate-25-13", "k3-column-7-61"]) {
      expect(outcome("F19", { [id]: 0.0501 }).mark, id).toBe("miss");
      expect(outcome("F19", { [id]: -0.0501 }).mark, id).toBe("miss");
      expect(outcome("F19", { [id]: 0.05 }).mark, id).toBe("hit");
    }
    // F19, "prolate 8:32 between 5% and 10%": above 5% strictly, up to 10% inclusive.
    expect(outcome("F19", { "k2-prolate-8-32": 0.1 }).mark).toBe("hit");
    expect(outcome("F19", { "k2-prolate-8-32": 0.1001 }).mark).toBe("miss");
    expect(outcome("F19", { "k2-prolate-8-32": -0.07 }).mark).toBe("hit"); // a magnitude, like the bands
    // F19, "so the worst band reads recorded": the four unprobed marks in range, a probed mark in
    // the stop band. The block (7, 15) mark at +12% leaves the four clauses above untouched.
    const stopped = outcome("F19", { "k3-block-7-15": 0.12, "k3-block-7-15-k4": 0.1067 });
    expect(stopped.report.gateG2.worstBand).toBe("stop-for-repair");
    expect(stopped.mark).toBe("miss");

    // F22, radius 12 at alphaHK 0.1, "+1% to +5%": both ends inclusive, each end with its miss.
    expect(outcome("F22", { "k1-ball12-a0p1": 0.01 }).mark).toBe("hit");
    expect(outcome("F22", { "k1-ball12-a0p1": 0.0099 }).mark).toBe("miss");
    expect(outcome("F22", { "k1-ball12-a0p1": 0.05 }).mark).toBe("hit");
    expect(outcome("F22", { "k1-ball12-a0p1": 0.0501 }).mark).toBe("miss");
    // F22, radius 24, "-1% to +3.5%".
    expect(outcome("F22", { "k1-ball24-a0p1": -0.01 }).mark).toBe("hit");
    expect(outcome("F22", { "k1-ball24-a0p1": -0.0101 }).mark).toBe("miss");
    expect(outcome("F22", { "k1-ball24-a0p1": 0.035 }).mark).toBe("hit");
    expect(outcome("F22", { "k1-ball24-a0p1": 0.0351 }).mark).toBe("miss");

    // F24, "at least nine of the twelve pairs change by under one point". The synthetic table has
    // eleven such pairs; moving two more out leaves nine (hit), a third leaves eight (miss).
    const twoOut = { "k1-ball6-a1-k4": 0.0994 - 0.012, "k1-ball6-a0p1-k4": 0.0657 - 0.012 };
    const nine = outcome("F24", twoOut);
    expect(nine.report.k4.filter((pair) => Math.abs(pair.transportErrorChange) < 0.01).length).toBe(9);
    expect(nine.mark).toBe("hit");
    const eight = outcome("F24", { ...twoOut, "k1-ball6-a0p01-k4": 0.0372 - 0.012 });
    expect(eight.report.k4.filter((pair) => Math.abs(pair.transportErrorChange) < 0.01).length).toBe(8);
    expect(eight.report.gateG2.verdict).toBe("domain-change-above-one-point");
    expect(eight.mark).toBe("miss");
    // F24, "and the block (7, 15) pair does not": the block pair under a point while another pair
    // is not, so the count and the verdict still read as forecast.
    const blockIn = outcome("F24", { "k3-block-7-15-k4": 0.0815 - 0.005, "k1-ball6-a1-k4": 0.0994 - 0.012 });
    expect(blockIn.report.k4.filter((pair) => Math.abs(pair.transportErrorChange) < 0.01).length).toBe(11);
    expect(blockIn.report.gateG2.verdict).toBe("domain-change-above-one-point");
    expect(blockIn.mark).toBe("miss");
    // F24, "so the verdict reads domain-change-above-one-point": a mark in the stop band makes the
    // verdict a stop while the pair clauses hold.
    const stopVerdict = outcome("F24", { "k1-ball12-a1": 0.105, "k1-ball12-a1-k4": 0.1 });
    expect(stopVerdict.report.k4.filter((pair) => Math.abs(pair.transportErrorChange) < 0.01).length).toBe(11);
    expect(stopVerdict.report.gateG2.verdict).toBe("stop-for-repair");
    expect(stopVerdict.mark).toBe("miss");
  });

  it("leaves the whole report unread when a precondition fails, and names a refused row", () => {
    // A row the table step refused: the criteria are not read, no forecast is scored, and the
    // report carries the table's own reason. F18 in particular reads not-scored here; the
    // protocol then marks it by hand from the refused row's stored totals.
    const refusedRow = { id: "k2-oblate-16-4", problem: "growth and transport differ under the balance policy" };
    const refused: KnownAnswerTable = {
      ...passing,
      rows: passing.rows.filter((entry) => entry.id !== refusedRow.id),
      problems: [refusedRow],
    };
    const report = assessAcceptance(refused, control, null);
    expect(report.preconditions.met).toBe(false);
    expect(report.tableProblems).toEqual({ refused: [refusedRow], missing: [] });
    for (const criterion of [report.criteria.a, report.criteria.b, report.criteria.c]) {
      expect(criterion.passed).toBe(false);
      expect(criterion.detail).toMatch(/^not read, preconditions not met; as computed: /);
    }
    expect(report.codeIsTheRule.growthEqualsTransport.passed).toBe(false);
    expect(report.codeIsTheRule.referencesReused.passed).toBe(false);
    expect(report.criteria.allPassed).toBe(false);
    for (const mark of report.forecasts) expect(mark.outcome, mark.id).toBe("not-scored");
    // The clean table reports nothing refused and reads its criteria without the prefix.
    const clean = assessAcceptance(passing, control, null);
    expect(clean.tableProblems).toEqual({ refused: [], missing: [] });
    expect(clean.criteria.b.detail).not.toMatch(/not read/);

    // A probe file that lacks a probe-known row is read before anything is scored: the same
    // state, not a report whose forecasts are marked while its preconditions are not met.
    const probe = probeSingleTotalsFromSummary({
      registeredRowsLookedAt: PROBE_KNOWN_ROWS.map((id) => ({
        id,
        probe: { "balance-facet": { transportError: balanceError(id) } },
      })),
    });
    probe.delete("k3-block-7-15");
    const gap = assessAcceptance(passing, control, probe);
    expect(gap.preconditions.met).toBe(false);
    expect(gap.criteria.a.passed || gap.criteria.b.passed || gap.criteria.c.passed).toBe(false);
    expect(gap.criteria.allPassed).toBe(false);
    for (const mark of gap.forecasts) expect(mark.outcome, mark.id).toBe("not-scored");
  });

  it("reports the oracle beside the probe for the eleven probe-known rows", () => {
    const summary = {
      registeredRowsLookedAt: PROBE_KNOWN_ROWS.map((id) => ({
        id,
        probe: { "balance-facet": { transportError: balanceError(id) + 1e-9, growthOverTransport: 1 } },
      })),
    };
    const probe = probeSingleTotalsFromSummary(summary);
    expect(probe.size).toBe(11);
    const report = assessAcceptance(passing, control, probe);
    expect(report.preconditions.met).toBe(true);
    expect(report.probe?.map((entry) => entry.id)).toEqual([...PROBE_KNOWN_ROWS]);
    for (const entry of report.probe ?? []) expect(Math.abs(entry.difference)).toBeLessThan(2e-9);
    // A probe file without one of the rows is a failed precondition, not a silent gap.
    const short = new Map(probe);
    short.delete("k3-block-7-15");
    expect(assessAcceptance(passing, control, short).preconditions.problems.join("; ")).toMatch(
      /probe comparison lacks row k3-block-7-15/,
    );
    expect(() => probeSingleTotalsFromSummary({})).toThrow(/registeredRowsLookedAt/);
    expect(() => probeSingleTotalsFromSummary({ registeredRowsLookedAt: [{ id: "x", probe: {} }] })).toThrow(
      /balance-facet/,
    );
  });
});

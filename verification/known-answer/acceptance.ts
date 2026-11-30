// Numerics verification only (decision 0063 item 4): the acceptance reading of the known-answer
// rows under balance-hv-facet-v7 (decision 0064 item 7; program plan, WP1b protocol items 6 to 8).
//
// This step reads two finished tables, the new policy's and the committed aggregate-hv-g1h1-v6
// one, and computes the three criteria that could reject the rule and the marks of forecasts
// F18 to F24. It launches nothing and recomputes nothing the row and table steps own, so no step
// supplies both sides of its own comparison. Growth equal to transport is a property of the rule
// and is read here as a check of the code, never as a result. Pure module: no Node APIs.

import { KNOWN_ANSWER_CASES } from "./cases.ts";
import { KNOWN_ANSWER_BALANCE_POLICY, KNOWN_ANSWER_LABEL } from "./static-solve.ts";
import {
  BALANCE_TOTALS_AGREEMENT_LIMIT,
  TABLE_SCHEMA_V1,
  TABLE_SCHEMA_V2,
  type ForecastOutcome,
  type KnownAnswerTable,
} from "./table.ts";

/** sha256 of the committed v6 table, evidence/phase10-known-answer-v1/table.json (60756 bytes). */
export const CONTROL_TABLE_SHA256 = "6149ed8ace58c1bca55b7776f90bc854a912c2aae628bf365e65bdfd7e0b7e4c";

/** The eleven registered rows the design probe ran before the protocol (WP1b protocol, item 8). */
export const PROBE_KNOWN_ROWS: readonly string[] = [
  "k1-ball6-a1",
  "k1-ball6-a0p1",
  "k1-ball6-a0p01",
  "k1-ball12-a1",
  "k1-ball12-a0p01",
  "k1p-ball6",
  "k1p-ball12",
  "k3-plate-13-7",
  "k3-block-3-7",
  "k3-block-7-15",
  "k3-column-3-29",
];

/** Criterion (a): allowance over the v6 transport error, 0.5 percentage points. */
export const NO_REGRESSION_ALLOWANCE = 0.005;
/** Criterion (b): absolute bound, G2's own stop threshold. */
export const ABSOLUTE_BOUND = 0.1;
/** Criterion (b): the twelve finite-kinetics ball rows of radius 12 and 24, both domains. */
export const ABSOLUTE_BOUND_ROWS: readonly string[] = [
  "k1-ball12-a1",
  "k1-ball12-a1-k4",
  "k1-ball12-a0p1",
  "k1-ball12-a0p1-k4",
  "k1-ball12-a0p01",
  "k1-ball12-a0p01-k4",
  "k1-ball24-a1",
  "k1-ball24-a1-k4",
  "k1-ball24-a0p1",
  "k1-ball24-a0p1-k4",
  "k1-ball24-a0p01",
  "k1-ball24-a0p01-k4",
];
/** Criterion (c): base-domain balls, radius 6 to 12 to 24. */
export const TREND_ROWS = {
  alphaHKOne: ["k1-ball6-a1", "k1-ball12-a1", "k1-ball24-a1"],
  perfectAbsorber: ["k1p-ball6", "k1p-ball12", "k1p-ball24"],
} as const;

export interface AcceptanceRow {
  readonly id: string;
  readonly marked: boolean;
  readonly probeKnown: boolean;
  /** The single total's error under the balance policy: its transport error. */
  readonly singleTotalError: number;
  readonly growthOverTransport: number;
  /** The same row under v6. */
  readonly controlTransportError: number;
  readonly controlGrowthError: number;
  /** v6 transport error minus the new error, the quantity F20 reads. */
  readonly controlTransportMinusSingleTotal: number;
  /** Criterion (a) on this row. */
  readonly allowance: number;
  readonly withinAllowance: boolean;
}

export interface CriterionResult {
  readonly passed: boolean;
  readonly detail: string;
  readonly failingRows: readonly string[];
}

export interface AcceptanceForecast {
  readonly id: string;
  readonly statement: string;
  readonly outcome: ForecastOutcome;
  readonly detail: string;
}

export interface ProbeComparison {
  readonly id: string;
  readonly oracleSingleTotalError: number;
  readonly probeSingleTotalError: number;
  /** Oracle minus probe, as a fraction of the reference. */
  readonly difference: number;
}

export interface AcceptanceReport {
  readonly schema: "phase10-known-answer-acceptance-v1";
  readonly label: typeof KNOWN_ANSWER_LABEL;
  readonly claimBoundary: string;
  readonly surfacePolicy: typeof KNOWN_ANSWER_BALANCE_POLICY;
  readonly controlPolicy: "aggregate-hv-g1h1-v6";
  /**
   * Preconditions of the reading. Any failure makes the three criteria unreadable: each then
   * reads not met, with "not read" in its detail, and no forecast is scored.
   */
  readonly preconditions: { readonly met: boolean; readonly problems: readonly string[] };
  /**
   * The table step's own refusals and gaps, copied here so this file names the row and the reason.
   * A refused row is an implementation error and makes the preconditions fail. It also leaves
   * F18 unscored here although F18 may in fact have missed: the protocol then marks F18 by hand
   * from the refused row's stored totals, and that mark stays even if a fixed re-run reads hit.
   */
  readonly tableProblems: {
    readonly refused: KnownAnswerTable["problems"];
    readonly missing: KnownAnswerTable["missing"];
  };
  readonly rows: readonly AcceptanceRow[];
  /** Checks that the code is the rule. A failure is an implementation error, not a result. */
  readonly codeIsTheRule: {
    readonly growthEqualsTransport: CriterionResult;
    readonly largestGrowthOverTransportDeviation: number;
    readonly referencesReused: CriterionResult;
  };
  /** The three criteria that could reject the rule (decision 0064 item 7). */
  readonly criteria: {
    readonly a: CriterionResult;
    readonly b: CriterionResult;
    readonly c: CriterionResult;
    readonly allPassed: boolean;
  };
  /** Reported beside the criteria, not criteria: G2 and K4 by their registered rules. */
  readonly gateG2: KnownAnswerTable["gateG2"];
  readonly k4: KnownAnswerTable["k4"];
  readonly forecasts: readonly AcceptanceForecast[];
  /** The eleven probe-known rows: a check that the implementation reproduces the probe. */
  readonly probe: readonly ProbeComparison[] | null;
}

const percent = (value: number): string => `${value >= 0 ? "+" : ""}${(100 * value).toFixed(3)}%`;
const between = (value: number, low: number, high: number): boolean => value >= low && value <= high;

/**
 * Read the acceptance criteria. `probeSingleTotals` maps each probe-known row to the single-total
 * error the design probe's balance-facet arm recorded, or is null when the probe is not supplied.
 */
export function assessAcceptance(
  table: KnownAnswerTable,
  control: KnownAnswerTable,
  probeSingleTotals: ReadonlyMap<string, number> | null,
): AcceptanceReport {
  const problems: string[] = [];
  const expectedRows = KNOWN_ANSWER_CASES.length;
  if (table.schema !== TABLE_SCHEMA_V2) problems.push("the table is not of the balance policy's schema");
  if (table.surfacePolicy !== KNOWN_ANSWER_BALANCE_POLICY) {
    problems.push(`the table names surface policy ${String(table.surfacePolicy)}`);
  }
  if (control.schema !== TABLE_SCHEMA_V1 || control.surfacePolicy !== undefined) {
    problems.push("the control is not the registered v6 table");
  }
  for (const [name, subject] of [["table", table], ["control", control]] as const) {
    if (subject.label !== KNOWN_ANSWER_LABEL) problems.push(`the ${name} lacks its label`);
    if (subject.registeredRows !== expectedRows || subject.rows.length !== expectedRows) {
      problems.push(`the ${name} holds ${subject.rows.length} of ${expectedRows} rows`);
    }
    if (subject.problems.length !== 0) problems.push(`the ${name} has ${subject.problems.length} refused rows`);
    if (subject.missing.length !== 0) problems.push(`the ${name} has ${subject.missing.length} missing rows`);
    if (!subject.gateG2.complete) problems.push(`the ${name}'s gate reading is incomplete`);
    const ids = subject.rows.map((row) => row.id);
    if (JSON.stringify(ids) !== JSON.stringify(KNOWN_ANSWER_CASES.map((row) => row.id))) {
      problems.push(`the ${name}'s rows are not the registered roster in order`);
    }
  }

  const controlById = new Map(control.rows.map((row) => [row.id, row]));
  const tableById = new Map(table.rows.map((row) => [row.id, row]));
  const probeKnown = new Set(PROBE_KNOWN_ROWS);

  // The probe-known rows: implementation against probe, not a forecast and not a criterion. Read
  // first, so that a probe file lacking a row leaves the whole report unread and not half of it.
  let probe: ProbeComparison[] | null = null;
  if (probeSingleTotals !== null) {
    probe = [];
    for (const id of PROBE_KNOWN_ROWS) {
      const oracle = tableById.get(id);
      const probed = probeSingleTotals.get(id);
      if (oracle === undefined || probed === undefined) {
        problems.push(`probe comparison lacks row ${id}`);
        continue;
      }
      probe.push({
        id,
        oracleSingleTotalError: oracle.transportError,
        probeSingleTotalError: probed,
        difference: oracle.transportError - probed,
      });
    }
  }
  // Every precondition is known from here on.
  const preconditionsMet = problems.length === 0;
  const read = (result: CriterionResult): CriterionResult =>
    preconditionsMet
      ? result
      : { ...result, passed: false, detail: `not read, preconditions not met; as computed: ${result.detail}` };

  const rows: AcceptanceRow[] = [];
  const referenceProblems: string[] = [];
  for (const row of table.rows) {
    const before = controlById.get(row.id);
    if (before === undefined) {
      referenceProblems.push(row.id);
      continue;
    }
    // References unchanged: the same value, kind, cavity and body, bit for bit.
    if (
      row.referenceCapacitanceCells !== before.referenceCapacitanceCells ||
      row.referenceKind !== before.referenceKind ||
      row.cavityRadiusCells !== before.cavityRadiusCells ||
      row.domainHalfExtentCells !== before.domainHalfExtentCells ||
      row.attachedSites !== before.attachedSites ||
      row.boundaryCells !== before.boundaryCells ||
      row.alphaHKConstant !== before.alphaHKConstant ||
      row.cellOverKineticLength !== before.cellOverKineticLength
    ) {
      referenceProblems.push(row.id);
    }
    const allowance = Math.abs(before.transportError) + NO_REGRESSION_ALLOWANCE;
    rows.push({
      id: row.id,
      marked: row.marked,
      probeKnown: probeKnown.has(row.id),
      singleTotalError: row.transportError,
      growthOverTransport: row.growthOverTransport,
      controlTransportError: before.transportError,
      controlGrowthError: before.growthError,
      controlTransportMinusSingleTotal: before.transportError - row.transportError,
      allowance,
      withinAllowance: Math.abs(row.transportError) <= allowance,
    });
  }
  const byId = new Map(rows.map((row) => [row.id, row]));

  // Checks that the code is the rule.
  const unbalanced = rows.filter(
    (row) => !(Math.abs(row.growthOverTransport - 1) <= BALANCE_TOTALS_AGREEMENT_LIMIT),
  );
  const largestDeviation = rows.reduce((worst, row) => Math.max(worst, Math.abs(row.growthOverTransport - 1)), 0);
  const growthEqualsTransport: CriterionResult = {
    passed: rows.length === expectedRows && unbalanced.length === 0,
    detail: `largest |growth/transport - 1| over ${rows.length} rows: ${largestDeviation.toExponential(3)} (limit ${BALANCE_TOTALS_AGREEMENT_LIMIT})`,
    failingRows: unbalanced.map((row) => row.id),
  };
  const referencesReused: CriterionResult = {
    passed: rows.length === expectedRows && referenceProblems.length === 0,
    detail: `${rows.length - referenceProblems.length} of ${expectedRows} rows carry the committed reference, body and conditions bit for bit`,
    failingRows: referenceProblems,
  };

  // (a) No regression of the field.
  const beyondAllowance = rows.filter((row) => !row.withinAllowance);
  const a: CriterionResult = {
    passed: rows.length === expectedRows && beyondAllowance.length === 0,
    detail:
      `${rows.length - beyondAllowance.length} of ${rows.length} rows within the v6 transport error plus ` +
      `${(100 * NO_REGRESSION_ALLOWANCE).toFixed(1)} points`,
    failingRows: beyondAllowance.map((row) => row.id),
  };

  // (b) An absolute bound where the policy differs from v6.
  const boundRows = ABSOLUTE_BOUND_ROWS.map((id) => byId.get(id));
  const boundMissing = ABSOLUTE_BOUND_ROWS.filter((id) => !byId.has(id));
  const beyondBound = boundRows.filter(
    (row): row is AcceptanceRow => row !== undefined && !(Math.abs(row.singleTotalError) <= ABSOLUTE_BOUND),
  );
  const worstBound = boundRows.reduce(
    (worst, row) => (row === undefined ? worst : Math.max(worst, Math.abs(row.singleTotalError))),
    0,
  );
  const b: CriterionResult = {
    passed: boundMissing.length === 0 && beyondBound.length === 0,
    detail: `largest |error| over the twelve rows: ${(100 * worstBound).toFixed(3)}% (bound ${(100 * ABSOLUTE_BOUND).toFixed(0)}%)`,
    failingRows: [...boundMissing, ...beyondBound.map((row) => row.id)],
  };

  // (c) The registered trend: the magnitude falls from radius 6 to 12 to 24, in both readings.
  const trendFailures: string[] = [];
  const trendDetails: string[] = [];
  for (const [name, ids] of Object.entries(TREND_ROWS)) {
    const errors = ids.map((id) => byId.get(id)?.singleTotalError);
    if (errors.some((value) => value === undefined)) {
      trendFailures.push(...ids.filter((id) => !byId.has(id)));
      continue;
    }
    const magnitudes = (errors as number[]).map(Math.abs);
    const falls = magnitudes[0] > magnitudes[1] && magnitudes[1] > magnitudes[2];
    if (!falls) trendFailures.push(...ids);
    trendDetails.push(`${name}: ${(errors as number[]).map(percent).join(", ")}${falls ? "" : " (does not fall)"}`);
  }
  const c: CriterionResult = {
    passed: trendFailures.length === 0,
    detail: trendDetails.join("; "),
    failingRows: trendFailures,
  };

  // Forecast marks (decision 0064, Marking; WP1b protocol item 8). Bounds inclusive.
  const forecasts: AcceptanceForecast[] = [];
  const unprobed = rows.filter((row) => !row.probeKnown);
  const scored = rows.length === expectedRows && preconditionsMet;
  const mark = (id: string, statement: string, hit: boolean, detail: string): void => {
    forecasts.push({ id, statement, outcome: scored ? (hit ? "hit" : "miss") : "not-scored", detail });
  };
  const errorOf = (id: string): number => byId.get(id)?.singleTotalError ?? Number.NaN;

  const unprobedUnbalanced = unprobed.filter(
    (row) => !(Math.abs(row.growthOverTransport - 1) <= BALANCE_TOTALS_AGREEMENT_LIMIT),
  );
  mark(
    "F18",
    "On the 23 unprobed rows growth over transport is 1 to within 1e-6, as the harness reads them",
    unprobed.length === expectedRows - PROBE_KNOWN_ROWS.length && unprobedUnbalanced.length === 0,
    `${unprobed.length - unprobedUnbalanced.length} of ${unprobed.length} unprobed rows inside; largest deviation ` +
      `${unprobed.reduce((worst, row) => Math.max(worst, Math.abs(row.growthOverTransport - 1)), 0).toExponential(3)}`,
  );

  const withinFive = ["k2-oblate-32-8", "k3-plate-25-13", "k3-column-7-61"];
  const prolate = errorOf("k2-prolate-8-32");
  mark(
    "F19",
    "The four unprobed marks: oblate 32:8, plate (25, 13) and column (7, 61) within 5%, prolate 8:32 between 5% and 10%; worst band recorded",
    withinFive.every((id) => Math.abs(errorOf(id)) <= 0.05) &&
      Math.abs(prolate) > 0.05 &&
      Math.abs(prolate) <= 0.1 &&
      table.gateG2.worstBand === "recorded",
    `${withinFive.map((id) => `${id} ${percent(errorOf(id))}`).join("; ")}; k2-prolate-8-32 ${percent(prolate)}; ` +
      `gateG2.worstBand ${String(table.gateG2.worstBand)}`,
  );

  const absorbers = KNOWN_ANSWER_CASES.filter((row) => row.perfectAbsorber && !probeKnown.has(row.id)).map((row) => row.id);
  const absorberShift = absorbers.map((id) => byId.get(id)?.controlTransportMinusSingleTotal ?? Number.NaN);
  mark(
    "F20",
    "On each of the ten unprobed perfect-absorber rows the single total is the row's v6 transport error less 0.00 to 0.15 points",
    absorbers.length === 10 && absorberShift.every((shift) => between(shift, 0, 0.0015)),
    absorbers.map((id, index) => `${id} ${(100 * absorberShift[index]).toFixed(4)}`).join("; ") + " (points)",
  );

  mark(
    "F21",
    "Ball of radius 24 at alphaHK 1 reads +2.5% to +3.4%",
    between(errorOf("k1-ball24-a1"), 0.025, 0.034),
    `k1-ball24-a1 ${percent(errorOf("k1-ball24-a1"))}`,
  );
  mark(
    "F22",
    "Balls at alphaHK 0.1: radius 12 reads +1% to +5% and radius 24 reads -1% to +3.5%",
    between(errorOf("k1-ball12-a0p1"), 0.01, 0.05) && between(errorOf("k1-ball24-a0p1"), -0.01, 0.035),
    `k1-ball12-a0p1 ${percent(errorOf("k1-ball12-a0p1"))}; k1-ball24-a0p1 ${percent(errorOf("k1-ball24-a0p1"))}`,
  );
  mark(
    "F23",
    "Ball of radius 24 at alphaHK 0.01 reads -9% to -2%",
    between(errorOf("k1-ball24-a0p01"), -0.09, -0.02),
    `k1-ball24-a0p01 ${percent(errorOf("k1-ball24-a0p01"))}`,
  );

  const pairsWithin = table.k4.filter((pair) => Math.abs(pair.transportErrorChange) < 0.01).length;
  const blockPair = table.k4.find((pair) => pair.base === "k3-block-7-15");
  mark(
    "F24",
    "K4: at least nine of the twelve pairs change by under one point, the block (7, 15) pair does not, and the verdict reads domain-change-above-one-point",
    table.k4.length === 12 &&
      pairsWithin >= 9 &&
      blockPair !== undefined &&
      !(Math.abs(blockPair.transportErrorChange) < 0.01) &&
      table.gateG2.verdict === "domain-change-above-one-point",
    `${pairsWithin} of ${table.k4.length} pairs under one point; block pair ` +
      `${blockPair === undefined ? "missing" : `${(100 * blockPair.transportErrorChange).toFixed(3)} points`}; ` +
      `gateG2.verdict ${String(table.gateG2.verdict)}`,
  );

  return {
    schema: "phase10-known-answer-acceptance-v1",
    label: KNOWN_ANSWER_LABEL,
    claimBoundary:
      "Numerics verification of the vapor solve with test hooks under balance-hv-facet-v7, read against the " +
      "committed aggregate-hv-g1h1-v6 table. Not evidence about attachment kinetics, morphology or agreement " +
      "with measurement, and no validation. Growth equal to transport is a property of the rule, not a result.",
    surfacePolicy: KNOWN_ANSWER_BALANCE_POLICY,
    controlPolicy: "aggregate-hv-g1h1-v6",
    preconditions: { met: preconditionsMet, problems },
    tableProblems: { refused: table.problems, missing: table.missing },
    rows,
    codeIsTheRule: {
      growthEqualsTransport: read(growthEqualsTransport),
      largestGrowthOverTransportDeviation: largestDeviation,
      referencesReused: read(referencesReused),
    },
    criteria: {
      a: read(a),
      b: read(b),
      c: read(c),
      allPassed: preconditionsMet && growthEqualsTransport.passed && referencesReused.passed && a.passed && b.passed && c.passed,
    },
    gateG2: table.gateG2,
    k4: table.k4,
    forecasts,
    probe,
  };
}

/** The design probe's balance-facet single totals for the probe-known rows, from its summary.json. */
export function probeSingleTotalsFromSummary(summary: unknown): Map<string, number> {
  const out = new Map<string, number>();
  const rows = (summary as { registeredRowsLookedAt?: unknown }).registeredRowsLookedAt;
  if (!Array.isArray(rows)) throw new Error("the probe summary has no registeredRowsLookedAt list");
  for (const entry of rows as Array<{ id?: unknown; probe?: Record<string, { transportError?: unknown; growthOverTransport?: unknown }> }>) {
    const arm = entry.probe?.["balance-facet"];
    if (typeof entry.id !== "string" || arm === undefined || typeof arm.transportError !== "number") {
      throw new Error("a probe row lacks its balance-facet arm");
    }
    out.set(entry.id, arm.transportError);
  }
  return out;
}

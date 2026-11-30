// Numerics verification only (decision 0063 item 4): the row artifacts and the table that joins
// them. The table step is separate from both producers: it reads a lattice row and a reference
// row, recomputes every capacitance from the raw sums, every error, and every gate and forecast
// mark, by the rules the plan fixed in fd64ff3 before any of this code existed. Pure module.

import type { Dims } from "@vcc/core";
import type { RelaxationReport } from "@vcc/solver-cpu";
import { KNOWN_ANSWER_CASES, type KnownAnswerCase } from "./cases.ts";
import type { ReferenceRow } from "./reference.ts";
import { freeSpaceFromCavity } from "./references.ts";
import { SITE_VOLUME_CELLS } from "./shapes.ts";
import {
  KNOWN_ANSWER_CLAIM_BOUNDARY,
  KNOWN_ANSWER_CONDITIONS,
  KNOWN_ANSWER_LABEL,
  TRANSPORT_FACTOR,
  type BuiltCase,
  type KnownAnswerHook,
  type RelaxationOutcome,
  type StaticReadout,
} from "./static-solve.ts";

export interface LatticeRunRecord {
  readonly command: string;
  readonly node: string;
  readonly startedAt: string;
  readonly finishedAt: string;
  readonly wallSeconds: number;
  /** Sweep counts at which this row was restarted from a saved field; empty when it ran through. */
  readonly resumedAtSweeps: readonly number[];
}

export interface LatticeRow {
  readonly schema: "phase10-known-answer-lattice-v1";
  readonly label: typeof KNOWN_ANSWER_LABEL;
  readonly claimBoundary: string;
  readonly id: string;
  readonly case: KnownAnswerCase;
  readonly testMode: true;
  readonly hooks: readonly KnownAnswerHook[];
  readonly conditions: typeof KNOWN_ANSWER_CONDITIONS;
  readonly solver: {
    readonly surfacePolicy: string;
    readonly domain: string;
    readonly farField: string;
    readonly dims: Dims;
    readonly center: readonly [number, number, number];
    readonly hexRadius: number;
    readonly zHalfExtent: number;
    readonly activeCells: number;
    readonly shellCells: number;
    readonly dxM: number;
    readonly x0M: number;
    readonly vKinMS: number;
    readonly pressurePa: number;
    readonly sigmaInfinity: number;
  };
  readonly relaxation: {
    readonly converged: boolean;
    readonly totalSweeps: number;
    readonly calls: number;
    readonly chunkSweeps: number;
    readonly lastReport: RelaxationReport;
  };
  readonly totals: StaticReadout | null;
  readonly run: LatticeRunRecord;
}

/** Assemble the lattice artifact of one row. `totals` is null when the solve did not converge. */
export function assembleLatticeRow(
  row: KnownAnswerCase,
  built: BuiltCase,
  outcome: RelaxationOutcome,
  totals: StaticReadout | null,
  run: LatticeRunRecord,
): LatticeRow {
  const solver = built.solver;
  return {
    schema: "phase10-known-answer-lattice-v1",
    label: KNOWN_ANSWER_LABEL,
    claimBoundary: KNOWN_ANSWER_CLAIM_BOUNDARY,
    id: row.id,
    case: row,
    testMode: true,
    hooks: built.hooks,
    conditions: KNOWN_ANSWER_CONDITIONS,
    solver: {
      surfacePolicy: solver.surfacePolicy,
      domain: solver.domain,
      farField: solver.farField,
      dims: built.dims,
      center: built.center,
      hexRadius: solver.hexRadius,
      zHalfExtent: solver.zHalfExtent,
      activeCells: solver.activeCellCount,
      shellCells: solver.dirichletCells.length,
      dxM: solver.dxM,
      x0M: solver.x0M,
      vKinMS: solver.vKinMS,
      pressurePa: solver.pressurePa,
      sigmaInfinity: solver.sigmaInfinity,
    },
    relaxation: {
      converged: outcome.converged,
      totalSweeps: outcome.totalSweeps,
      calls: outcome.calls,
      chunkSweeps: built.chunkSweeps,
      lastReport: outcome.lastReport,
    },
    totals,
    run,
  };
}

/** Largest relative difference tolerated between the rebuilt exchange and the solver's diagnostic. */
export const EXCHANGE_AGREEMENT_LIMIT = 1e-6;

export type GateBand = "pass" | "recorded" | "stop-for-repair";

/** G2's rule: pass at 5%, recorded from 5% to 10%, stop for repair above 10%. */
export function gateBandG2(absoluteError: number): GateBand {
  if (!Number.isFinite(absoluteError) || absoluteError < 0) throw new Error("error must be finite and non-negative");
  if (absoluteError <= 0.05) return "pass";
  if (absoluteError <= 0.1) return "recorded";
  return "stop-for-repair";
}

const BAND_ORDER: readonly GateBand[] = ["pass", "recorded", "stop-for-repair"];
export function worseBand(left: GateBand, right: GateBand): GateBand {
  return BAND_ORDER.indexOf(left) >= BAND_ORDER.indexOf(right) ? left : right;
}

export interface TableRow {
  readonly id: string;
  readonly family: string;
  readonly marked: boolean;
  readonly k4Of: string | null;
  readonly description: string;
  readonly hooks: readonly string[];
  readonly farField: string;
  readonly domainHalfExtentCells: number;
  readonly cavityRadiusCells: number;
  readonly cavityRadiusStandardErrorCells: number;
  readonly cellOverKineticLength: number;
  readonly alphaHKConstant: number;
  readonly referenceKind: string;
  readonly referenceCapacitanceCells: number;
  readonly referenceRelativeStandardError: number;
  readonly transportCapacitanceCells: number;
  readonly growthCapacitanceCells: number;
  /** Lattice over reference minus one, same cavity. */
  readonly transportError: number;
  readonly growthError: number;
  readonly growthOverTransport: number;
  /** The same errors after the cavity is removed from both sides with the leading-order form. */
  readonly freeSpaceTransportError: number;
  readonly freeSpaceGrowthError: number;
  readonly attachedSites: number;
  readonly boundaryCells: number;
  readonly boundaryRadiusMeanCells: number;
  readonly referenceBody: ReferenceRow["body"];
  readonly sweeps: number;
  readonly residual: number | null;
  readonly divergence: number;
  readonly wallSeconds: number;
  readonly exchangeRelativeDifference: number;
  /** Perfect absorbers: reference-side cross-checks, none of which involves the lattice. */
  readonly referenceChecks: null | {
    readonly publishedOverWalkFreeSpace: number;
    readonly walkFreeSpaceRelativeStandardError: number;
    readonly leadingOrderOverWalkInCavity: number;
    readonly farFieldCorrection: number;
    readonly publishedKind: string;
    readonly neglectedKineticFraction: number;
  };
}

export interface RowProblem {
  readonly id: string;
  readonly problem: string;
}

function recomputedCapacitances(lattice: LatticeRow): { transport: number; growth: number } {
  const totals = lattice.totals as StaticReadout;
  const sigmaInfinity = lattice.solver.sigmaInfinity;
  const ratio = lattice.solver.dxM / lattice.solver.x0M;
  return {
    transport: totals.transportPerSweep / (TRANSPORT_FACTOR * 4 * Math.PI * sigmaInfinity),
    growth: (SITE_VOLUME_CELLS * ratio * totals.alphaHKSigmaSum) / (4 * Math.PI * sigmaInfinity),
  };
}

function sameWithin(left: number, right: number, relative: number): boolean {
  return Math.abs(left - right) <= relative * Math.max(Math.abs(left), Math.abs(right));
}

/** Join one lattice row with its reference row, or say why the pair cannot be scored. */
export function joinRow(lattice: LatticeRow, reference: ReferenceRow): TableRow | RowProblem {
  const id = lattice.id;
  const fail = (problem: string): RowProblem => ({ id, problem });
  if (reference.id !== id) return fail("reference row belongs to another id");
  const registered = KNOWN_ANSWER_CASES.find((row) => row.id === id);
  if (registered === undefined) return fail("row is not in the registered roster");
  if (JSON.stringify(lattice.case) !== JSON.stringify(registered)) return fail("lattice row's case differs from the roster");
  if (lattice.label !== KNOWN_ANSWER_LABEL || reference.label !== KNOWN_ANSWER_LABEL) return fail("label is missing");
  if (lattice.testMode !== true || lattice.hooks.length === 0) return fail("hooks are not recorded");
  if (!lattice.relaxation.converged || lattice.totals === null) return fail("lattice solve did not converge");
  const totals = lattice.totals;
  if (totals.overrideBypassedCells !== 0) return fail("the constant coefficient was bypassed at a boundary cell");
  if (!(totals.exchangeRelativeDifference < EXCHANGE_AGREEMENT_LIMIT)) {
    return fail("rebuilt exchange disagrees with the solver's diagnostic");
  }
  if (!(totals.divergenceRecomputed < lattice.conditions.divTol)) return fail("divergence identity not met");
  const residual = lattice.relaxation.lastReport.residual;
  if (residual === null || !(residual < lattice.conditions.relaxTol)) return fail("residual criterion not met");
  if (lattice.solver.hexRadius !== registered.domainHalfExtent || lattice.solver.zHalfExtent !== registered.domainHalfExtent) {
    return fail("domain extent differs from the roster");
  }
  if (lattice.solver.farField !== "dirichlet" || lattice.solver.domain !== "hexPrism") return fail("far field or domain differs");
  if (reference.siteCount !== totals.attachedSites) return fail("reference and lattice disagree on the site count");
  if (reference.cavity.kind !== "hexPrism" || reference.cavity.circumradius !== registered.domainHalfExtent) {
    return fail("reference cavity differs from the lattice domain");
  }
  const recomputed = recomputedCapacitances(lattice);
  if (
    !sameWithin(recomputed.transport, totals.transportCapacitanceCells, 1e-12) ||
    !sameWithin(recomputed.growth, totals.growthCapacitanceCells, 1e-12)
  ) {
    return fail("stored capacitances do not follow from the stored sums");
  }
  const referenceCapacitance = reference.reference.capacitanceCells;
  const cavityRadius = reference.cavityRadius.value;
  const freeReference =
    reference.sphere !== null
      ? reference.sphere.freeSpaceCapacitanceCells
      : (reference.absorber as NonNullable<ReferenceRow["absorber"]>).freeSpaceByWalk.value;
  const absorber = reference.absorber;
  // The cavity acts on the vapor field, so it is removed from the transport total. The growth
  // total is not a field quantity; in free space it follows from the measured ratio of the two.
  const freeSpaceTransportRatio = freeSpaceFromCavity(recomputed.transport, cavityRadius) / freeReference;
  return {
    id,
    family: registered.family,
    marked: registered.marked,
    k4Of: registered.k4Of,
    description: registered.description,
    hooks: lattice.hooks,
    farField: "dirichlet: first converged solve, shell held at the far-field value",
    domainHalfExtentCells: registered.domainHalfExtent,
    cavityRadiusCells: cavityRadius,
    cavityRadiusStandardErrorCells: reference.cavityRadius.standardError,
    cellOverKineticLength: lattice.solver.dxM / lattice.solver.x0M,
    alphaHKConstant: registered.alphaHKConstant,
    referenceKind: reference.reference.kind,
    referenceCapacitanceCells: referenceCapacitance,
    referenceRelativeStandardError: reference.reference.standardErrorCells / referenceCapacitance,
    transportCapacitanceCells: recomputed.transport,
    growthCapacitanceCells: recomputed.growth,
    transportError: recomputed.transport / referenceCapacitance - 1,
    growthError: recomputed.growth / referenceCapacitance - 1,
    growthOverTransport: recomputed.growth / recomputed.transport,
    freeSpaceTransportError: freeSpaceTransportRatio - 1,
    freeSpaceGrowthError: freeSpaceTransportRatio * (recomputed.growth / recomputed.transport) - 1,
    attachedSites: totals.attachedSites,
    boundaryCells: totals.boundaryCells,
    boundaryRadiusMeanCells: totals.boundaryRadius.mean,
    referenceBody: reference.body,
    sweeps: lattice.relaxation.totalSweeps,
    residual,
    divergence: totals.divergenceRecomputed,
    wallSeconds: lattice.run.wallSeconds,
    exchangeRelativeDifference: totals.exchangeRelativeDifference,
    referenceChecks:
      absorber === null
        ? null
        : {
            publishedOverWalkFreeSpace: absorber.publishedFreeSpaceCells / absorber.freeSpaceByWalk.value,
            walkFreeSpaceRelativeStandardError:
              absorber.freeSpaceByWalk.standardError / absorber.freeSpaceByWalk.value,
            leadingOrderOverWalkInCavity:
              absorber.publishedInCavityLeadingOrderCells / absorber.inCavityByWalk.value,
            farFieldCorrection: absorber.farFieldCorrection,
            publishedKind: absorber.publishedKind,
            neglectedKineticFraction: absorber.neglectedKineticFraction,
          },
  };
}

export type ForecastOutcome = "hit" | "miss" | "not-scored";

export interface ForecastMark {
  readonly id: string;
  readonly statement: string;
  readonly outcome: ForecastOutcome;
  readonly detail: string;
}

export interface K4Pair {
  readonly base: string;
  readonly larger: string;
  /** Change of the same-condition error from the base to the larger domain, as a fraction. */
  readonly transportErrorChange: number;
  readonly growthErrorChange: number;
  readonly withinOnePoint: boolean;
}

export interface KnownAnswerTable {
  readonly schema: "phase10-known-answer-table-v1";
  readonly label: typeof KNOWN_ANSWER_LABEL;
  readonly claimBoundary: string;
  readonly registeredRows: number;
  readonly rows: readonly TableRow[];
  readonly problems: readonly RowProblem[];
  readonly missing: readonly string[];
  readonly k4: readonly K4Pair[];
  readonly gateG2: {
    readonly rule: string;
    readonly marks: ReadonlyArray<{
      readonly id: string;
      readonly transportError: number;
      readonly growthError: number;
      readonly transportBand: GateBand;
      readonly growthBand: GateBand;
      readonly band: GateBand;
    }>;
    readonly k4AllWithinOnePoint: boolean | null;
    readonly worstBand: GateBand | null;
    readonly complete: boolean;
  };
  readonly forecasts: readonly ForecastMark[];
}

const percent = (value: number): string => `${(100 * value).toFixed(2)}%`;
const between = (value: number, low: number, high: number): boolean => value >= low && value <= high;

export function markForecasts(rows: readonly TableRow[], k4: readonly K4Pair[]): ForecastMark[] {
  const find = (id: string): TableRow | undefined => rows.find((row) => row.id === id);
  const marked = KNOWN_ANSWER_CASES.filter((row) => row.marked).map((row) => find(row.id));
  const marks: ForecastMark[] = [];

  // F5: transport total at the six marked diffusion-limited rows, absolute error 1% to 5%.
  if (marked.every((row): row is TableRow => row !== undefined)) {
    const inside = marked.filter((row) => between(Math.abs(row.transportError), 0.01, 0.05)).length;
    const growthInside = marked.filter((row) => between(Math.abs(row.growthError), 0.01, 0.05)).length;
    marks.push({
      id: "F5",
      statement: "The oracle's flux error is 1 to 5% for diffusion-limited shapes 12 cells in radius",
      outcome: inside === marked.length ? "hit" : "miss",
      detail:
        `transport total: ${inside} of ${marked.length} marked rows inside (` +
        `${marked.map((row) => `${row.id} ${percent(row.transportError)}`).join("; ")}); ` +
        `growth total, recorded beside it: ${growthInside} of ${marked.length} inside`,
    });
  } else {
    marks.push({ id: "F5", statement: "", outcome: "not-scored", detail: "a marked row is missing" });
  }

  const slow = find("k1-ball12-a0p01");
  const fast = find("k1-ball12-a1");

  // F6: radius-12 ball at alphaHK 0.01, transport total 10% to 40% from its reference.
  marks.push(
    slow === undefined
      ? { id: "F6", statement: "", outcome: "not-scored", detail: "row k1-ball12-a0p01 is missing" }
      : {
          id: "F6",
          statement: "A kinetics-limited lattice ball (alphaHK 0.01) shows a flux bias of 10 to 40%",
          outcome: between(Math.abs(slow.transportError), 0.1, 0.4) ? "hit" : "miss",
          detail: `transport total ${percent(slow.transportError)}; growth total, recorded beside it, ${percent(slow.growthError)}`,
        },
  );

  // F13 and F14: radius-12 ball at alphaHK 1 in the base domain.
  marks.push(
    fast === undefined
      ? { id: "F13", statement: "", outcome: "not-scored", detail: "row k1-ball12-a1 is missing" }
      : {
          id: "F13",
          statement: "The transport total of the radius-12 ball at alphaHK 1 is 3% to 8% above its reference",
          outcome: between(fast.transportError, 0.03, 0.08) ? "hit" : "miss",
          detail: `transport total ${percent(fast.transportError)}`,
        },
  );
  marks.push(
    fast === undefined
      ? { id: "F14", statement: "", outcome: "not-scored", detail: "row k1-ball12-a1 is missing" }
      : {
          id: "F14",
          statement: "For that ball the growth total is 0.65 to 0.90 of the transport total",
          outcome: between(fast.growthOverTransport, 0.65, 0.9) ? "hit" : "miss",
          detail: `growth over transport ${fast.growthOverTransport.toFixed(4)}`,
        },
  );

  // F15: both parts must hold.
  marks.push(
    slow === undefined
      ? { id: "F15", statement: "", outcome: "not-scored", detail: "row k1-ball12-a0p01 is missing" }
      : {
          id: "F15",
          statement:
            "At alphaHK 0.01 the radius-12 ball's transport total is 20% to 45% high and its growth total 5% to 20% low",
          outcome:
            between(slow.transportError, 0.2, 0.45) && between(slow.growthError, -0.2, -0.05) ? "hit" : "miss",
          detail: `transport total ${percent(slow.transportError)}; growth total ${percent(slow.growthError)}`,
        },
  );

  // F16: every one of the twelve K4 pairs, transport total, under one percentage point.
  const expectedPairs = KNOWN_ANSWER_CASES.filter((row) => row.k4Of !== null).length;
  if (k4.length === expectedPairs) {
    const inside = k4.filter((pair) => Math.abs(pair.transportErrorChange) < 0.01).length;
    const largest = k4.reduce((worst, pair) => Math.max(worst, Math.abs(pair.transportErrorChange)), 0);
    marks.push({
      id: "F16",
      statement: "In every K4 pair the transport error changes by under 1 percentage point",
      outcome: inside === k4.length ? "hit" : "miss",
      detail: `${inside} of ${k4.length} pairs inside; largest change ${(100 * largest).toFixed(3)} points`,
    });
  } else {
    marks.push({ id: "F16", statement: "", outcome: "not-scored", detail: `${k4.length} of ${expectedPairs} K4 pairs available` });
  }

  // F17: published prism fit against this program's own free-space walk at the three marked prisms.
  const prisms = ["k3-plate-25-13", "k3-block-7-15", "k3-column-7-61"].map(find);
  if (prisms.every((row): row is TableRow => row !== undefined && row.referenceChecks !== null)) {
    const ratios = prisms.map((row) => (row.referenceChecks as NonNullable<TableRow["referenceChecks"]>).publishedOverWalkFreeSpace);
    marks.push({
      id: "F17",
      statement:
        "The published prism fit is within 2% of this program's own Monte Carlo capacitance at the three marked aspect ratios",
      outcome: ratios.every((ratio) => Math.abs(ratio - 1) < 0.02) ? "hit" : "miss",
      detail: prisms.map((row, index) => `${row.id} ${percent(ratios[index] - 1)}`).join("; "),
    });
  } else {
    marks.push({ id: "F17", statement: "", outcome: "not-scored", detail: "a marked prism row is missing" });
  }
  return marks;
}

/** Join every available pair and mark the gate and the forecasts. */
export function assembleTable(
  latticeRows: ReadonlyMap<string, LatticeRow>,
  referenceRows: ReadonlyMap<string, ReferenceRow>,
): KnownAnswerTable {
  const rows: TableRow[] = [];
  const problems: RowProblem[] = [];
  const missing: string[] = [];
  for (const registered of KNOWN_ANSWER_CASES) {
    const lattice = latticeRows.get(registered.id);
    const reference = referenceRows.get(registered.id);
    if (lattice === undefined || reference === undefined) {
      missing.push(registered.id);
      continue;
    }
    const joined = joinRow(lattice, reference);
    if ("problem" in joined) problems.push(joined);
    else rows.push(joined);
  }

  const byId = new Map(rows.map((row) => [row.id, row]));
  const k4: K4Pair[] = [];
  for (const row of rows) {
    if (row.k4Of === null) continue;
    const base = byId.get(row.k4Of);
    if (base === undefined) continue;
    const transportErrorChange = row.transportError - base.transportError;
    const growthErrorChange = row.growthError - base.growthError;
    k4.push({
      base: base.id,
      larger: row.id,
      transportErrorChange,
      growthErrorChange,
      withinOnePoint: Math.abs(transportErrorChange) < 0.01 && Math.abs(growthErrorChange) < 0.01,
    });
  }

  const markedIds = KNOWN_ANSWER_CASES.filter((row) => row.marked).map((row) => row.id);
  const marks = markedIds.flatMap((id) => {
    const row = byId.get(id);
    if (row === undefined) return [];
    const transportBand = gateBandG2(Math.abs(row.transportError));
    const growthBand = gateBandG2(Math.abs(row.growthError));
    return [
      {
        id,
        transportError: row.transportError,
        growthError: row.growthError,
        transportBand,
        growthBand,
        band: worseBand(transportBand, growthBand),
      },
    ];
  });
  const expectedPairs = KNOWN_ANSWER_CASES.filter((row) => row.k4Of !== null).length;
  const complete = marks.length === markedIds.length && k4.length === expectedPairs && problems.length === 0;
  return {
    schema: "phase10-known-answer-table-v1",
    label: KNOWN_ANSWER_LABEL,
    claimBoundary: KNOWN_ANSWER_CLAIM_BOUNDARY,
    registeredRows: KNOWN_ANSWER_CASES.length,
    rows,
    problems,
    missing,
    k4,
    gateG2: {
      rule:
        "Pass at 5% at the marked resolutions and under 1 percentage point of domain change in K4; above 10% at a " +
        "marked resolution, stop 3D science for a repair of at most one week; from 5% to 10% the error is recorded. " +
        "Read on both totals; the verdict at each mark is the worse of the two.",
      marks,
      k4AllWithinOnePoint: k4.length === expectedPairs ? k4.every((pair) => pair.withinOnePoint) : null,
      worstBand: marks.length === 0 ? null : marks.map((mark) => mark.band).reduce(worseBand),
      complete,
    },
    forecasts: markForecasts(rows, k4),
  };
}

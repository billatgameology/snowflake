// Numerics verification and development evidence (WP3 protocol of docs/plans/
// phase10-two-month-program-nov30.md, items 1, 5 and 6). Drives one constructed or restored solver
// to its registered stop rule and records every update: the three mode values and the three counts
// item 1 requires, each relaxation's report, sweeps and harness-timed wall time, the update's kind,
// fill step and change of simTimeSeconds, the attached cells in the solver's order, the archive's
// seven ledger fields and, where item 7 reads them, the accepted fields. Everything a criterion
// needs is recorded here and judged only in compare.ts (Rule 9). Pure module: no Node APIs; the
// caller stores fields through a callback.

import {
  alphaHK,
  classifyFacet,
  coordsOf,
  idx,
  isD6hInvariantSet,
  latticeExtents,
  mirror,
  rot60,
  symmetryError,
  vKin,
  zmirror,
  type Dims,
  type NucleationParamSet,
} from "@vcc/core";
import type {
  LKBoundaryZeroCrossing,
  LKRelaxationMode,
  LKSolver,
  LKSteppingMode,
  LKUpdateKind,
  RelaxationReport,
  SurfaceReport,
} from "@vcc/solver-cpu";
import { ORACLE_MODES_CLAIM_BOUNDARY, ORACLE_MODES_LABEL, type FieldPolicy } from "./cases.ts";
import type { MutationName } from "./mutations.ts";

export const TRAJECTORY_SCHEMA = "phase10-oracle-modes-trajectory-v1" as const;

export type TrajectoryTest = "i" | "ii" | "iii" | "iv" | "construction" | "cost" | "unit";

/**
 * When a run stops (item 6). Groups follow R-i1: the cells attached by updates at one value of
 * simTimeSeconds. A group is complete once an update advances time past it, and that update is
 * recorded and unused.
 */
export type StopRule =
  /** After the first update that advances time past T_N, the time of the Nth group ((i) event runs). */
  | { readonly kind: "groups"; readonly groups: number }
  /** At the first update with simTimeSeconds >= untilSeconds ((i) default runs: 1.5 T_N). */
  | { readonly kind: "default-time"; readonly untilSeconds: number }
  /** After the update that brings the tick to `tick` ((ii): U2 + 1; the construction check). */
  | { readonly kind: "through-tick"; readonly tick: number }
  /**
   * (iii): after the first update that advances time past the `groups`-th group with a time strictly
   * after the cutoff (R-iii1). With a `union`, the run goes on until the post-switch groups attach
   * all of it or a cell outside it, at most `maximumExtraGroups` groups more (F31, item 8).
   */
  | {
      readonly kind: "post-switch-groups";
      readonly cutoffSeconds: number;
      readonly groups: number;
      readonly union: readonly number[] | null;
      readonly maximumExtraGroups: number;
    }
  /** After `count` complete cycles of this run ((iv) option on). */
  | { readonly kind: "cycles"; readonly count: number };

export type StopReason = "stop-rule" | "domain-contact" | "stalled" | "unconverged" | "error" | "wall-cap";

export interface MutationStamp {
  readonly name: MutationName;
  /** Every copied solver-cpu/src file with its SHA-256 before and after (from `main.ts mutant`). */
  readonly files: readonly { readonly path: string; readonly sha256Before: string; readonly sha256After: string }[];
}

export interface SolverConditions {
  readonly surfacePolicy: string;
  readonly farField: string;
  readonly domain: string;
  readonly dims: { readonly nx: number; readonly ny: number; readonly nz: number };
  readonly center: readonly number[];
  readonly tempC: number;
  readonly sigmaInfinity: number;
  readonly dxM: number;
  readonly pressurePa: number;
  readonly paramSet: string;
  /**
   * The solver's cflFill field in the default stepping; "not-applicable" in the event mode, which
   * never reads the field (its unread constructor default is not written as a number; item 1).
   */
  readonly cflFillField: number | "not-applicable";
  readonly relaxTol: number;
  readonly divTol: number;
  readonly relaxMaxSweeps: number;
  readonly rngSeed: number;
  readonly noiseEpsilon: number;
  readonly experimentalBasalWidthCells: number | null;
  readonly experimentalBasalWidthHistory: { readonly mode: string; readonly cutoffSeconds: number } | null;
  readonly activeCellCount: number;
  readonly shellCellCount: number;
}

export interface LedgerFields {
  readonly fillLedger: number;
  readonly fillIncrement: number;
  readonly saturationClippedFill: number;
  readonly saturationClippedIncrement: number;
  readonly holeFillDeficit: number;
  readonly holeFillDeficitIncrement: number;
  readonly holeFillCountTotal: number;
}

export interface FieldReference {
  readonly file: string;
  readonly sha256: string;
}

/** R-iv1's checks after one relaxation and update, computed from public state outside the solver. */
export interface IvChecks {
  /** The accepted field: cells whose value differs from a generator image (decision 0023 pattern). */
  readonly fieldOrbitBreaks: number;
  /** After the update. */
  readonly symmetryError: number;
  readonly attachedBatchD6h: boolean;
  /** Sum over the start-of-step boundary cells of rate times the fill step, core's kinetics. */
  readonly demandRecomputed: number;
  /** The failing cell's cached pair after the relaxation, null when it is not a boundary pixel. */
  readonly failingCellPair: {
    readonly alphaHKBoundary: number;
    readonly sigmaBoundary: number;
    readonly sigmaOpp: number;
  } | null;
}

export interface UpdateRecord {
  /** The solver's tick after this cycle: the cycle number the discovery runner writes. */
  readonly tick: number;
  readonly simTimeSecondsBefore: number;
  readonly relaxation: RelaxationReport;
  /** The relaxField call, timed by the harness (R-ii4). */
  readonly relaxationWallMilliseconds: number;
  readonly lastRelaxation: {
    readonly extrapolations: number;
    readonly restarts: number;
    /** Wall clock; no criterion or bitwise comparison reads it (item 5). */
    readonly extrapolationMilliseconds: number;
    readonly zeroCrossingCompletionsFinalSweep: number;
    readonly zeroCrossingCompletionsAllSweeps: number;
  };
  /** Null when no update followed: an unconverged relaxation, or an update that threw. */
  readonly surface: SurfaceReport | null;
  readonly updateKind: LKUpdateKind | null;
  /** The time the fill used (the report's deltaTimeSeconds): 0 for a zero-time update or a stall. */
  readonly fillStepSeconds: number | null;
  /** simTimeSeconds after less before, which can differ from the fill step by rounding (item 1). */
  readonly simTimeAdvanceSeconds: number;
  readonly shellTargetDifference: number | null;
  readonly attached: readonly number[];
  readonly attachedCount: number;
  readonly extent: number;
  readonly simTimeSeconds: number;
  readonly ledgers: LedgerFields;
  /** Monopole-matched only: the update's staged volume rate rebuilt from the public cached pairs. */
  readonly stagedVolumeRateM3PerS: number | null;
  /** Event mode, a step update: the largest clipping of one completion, rebuilt outside the solver. */
  readonly maxCompletionClipping: number | null;
  /** The accepted field before this update, where the run's field policy keeps it. */
  readonly field: FieldReference | null;
  readonly checks: IvChecks | null;
}

export interface TrajectoryRecord {
  readonly schema: typeof TRAJECTORY_SCHEMA;
  readonly label: typeof ORACLE_MODES_LABEL;
  readonly claimBoundary: string;
  readonly id: string;
  readonly test: TrajectoryTest;
  readonly mutation: MutationStamp | null;
  readonly steppingMode: LKSteppingMode;
  readonly relaxationMode: LKRelaxationMode;
  readonly boundaryZeroCrossing: LKBoundaryZeroCrossing;
  readonly cflFill: number | "not-applicable";
  readonly zeroTimeTopologyUpdates: number;
  readonly farFieldUpdates: number;
  readonly zeroCrossingCompletions: number;
  readonly conditions: SolverConditions;
  readonly stopRule: StopRule;
  readonly fields: FieldPolicy;
  readonly start: {
    readonly tick: number;
    readonly simTimeSeconds: number;
    readonly attachedCount: number;
    /** Every attached cell at the start, in increasing index order. */
    readonly attached: readonly number[];
  };
  readonly updates: readonly UpdateRecord[];
  readonly stop: { readonly reason: StopReason; readonly detail: string; readonly error: string | null };
  /** Filled by the command line: command, runtime, times, host process counts. */
  readonly run: Record<string, unknown> | null;
}

export interface TrajectoryOptions {
  readonly id: string;
  readonly test: TrajectoryTest;
  readonly mutation: MutationStamp | null;
  readonly stopRule: StopRule;
  readonly fields: FieldPolicy;
  /** Receives each accepted field the policy keeps; required unless the policy is "none". */
  readonly storeField?: (tick: number, field: Float64Array) => FieldReference;
  /** Milliseconds; performance.now() unless a test supplies one. */
  readonly clock?: () => number;
  readonly wallCapMilliseconds?: number;
  /** (iv): R-iv1's checks, the failing cell and the kinetics the demand is rebuilt with. */
  readonly ivChecks?: { readonly cell: number; readonly demandParamSet: NucleationParamSet };
  readonly onUpdate?: (update: UpdateRecord) => void;
}

export function solverConditions(solver: LKSolver): SolverConditions {
  const history = solver.experimentalBasalWidthHistory;
  return {
    surfacePolicy: solver.surfacePolicy,
    farField: solver.farField,
    domain: solver.domain,
    dims: { nx: solver.dims.nx, ny: solver.dims.ny, nz: solver.dims.nz },
    center: [...solver.center],
    tempC: solver.tempC,
    sigmaInfinity: solver.sigmaInfinity,
    dxM: solver.dxM,
    pressurePa: solver.pressurePa,
    paramSet: solver.paramSet,
    cflFillField: solver.steppingMode === "event" ? "not-applicable" : solver.cflFill,
    relaxTol: solver.relaxTol,
    divTol: solver.divTol,
    relaxMaxSweeps: solver.relaxMaxSweeps,
    rngSeed: solver.rngSeed,
    noiseEpsilon: solver.noiseEpsilon,
    experimentalBasalWidthCells: solver.experimentalBasalWidthCells ?? null,
    experimentalBasalWidthHistory:
      history === undefined ? null : { mode: history.mode, cutoffSeconds: history.cutoffSeconds },
    activeCellCount: solver.activeCellCount,
    shellCellCount: solver.dirichletCells.length,
  };
}

/** Cells whose value differs from a generator image inside the domain (rotation, mirror, z-mirror). */
export function fieldOrbitBreaks(
  field: ArrayLike<number>,
  dims: Dims,
  center: readonly number[],
): number {
  const [ic, jc, kc] = center;
  const inside = (i: number, j: number, k: number): boolean =>
    i >= 0 && i < dims.nx && j >= 0 && j < dims.ny && k >= 0 && k < dims.nz;
  let broken = 0;
  for (let x = 0; x < field.length; x++) {
    const [i, j, k] = coordsOf(dims, x);
    const [ri, rj] = rot60(i, j, ic, jc);
    const [mi, mj] = mirror(i, j, ic, jc);
    const zk = zmirror(k, kc);
    const value = field[x];
    if (
      (inside(ri, rj, k) && field[idx(dims, ri, rj, k)] !== value) ||
      (inside(mi, mj, k) && field[idx(dims, mi, mj, k)] !== value) ||
      (inside(i, j, zk) && field[idx(dims, i, j, zk)] !== value)
    ) {
      broken++;
    }
  }
  return broken;
}

const IN_PLANE: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, -1],
  [-1, 1],
];

/** Attached in-plane and vertical neighbours of a cell, counted from an occupancy array. */
export function attachedNeighbourCounts(
  occupancy: ArrayLike<number>,
  dims: Dims,
  index: number,
): [number, number] {
  const [i, j, k] = coordsOf(dims, index);
  let inPlane = 0;
  for (const [di, dj] of IN_PLANE) {
    const ni = i + di;
    const nj = j + dj;
    if (ni >= 0 && ni < dims.nx && nj >= 0 && nj < dims.ny && occupancy[idx(dims, ni, nj, k)] === 1) inPlane++;
  }
  let vertical = 0;
  for (const dk of [1, -1]) {
    const nk = k + dk;
    if (nk >= 0 && nk < dims.nz && occupancy[idx(dims, i, j, nk)] === 1) vertical++;
  }
  return [inPlane, vertical];
}

/**
 * Each boundary pixel's fill rate from the public cached pair, by the solver's own expressions
 * (v6: alphaHK vKin sigma_b / dx; v7 with A_b first), in boundary order. Needs state "ready".
 */
export function cachedRates(solver: LKSolver): { readonly cells: readonly number[]; readonly rates: Float64Array } {
  const cells = [...solver.boundaryCells()];
  const rates = new Float64Array(cells.length);
  const balance = solver.surfacePolicy === "balance-hv-facet-v7";
  for (let b = 0; b < cells.length; b++) {
    if (balance) {
      const state = solver.balanceBoundaryState(cells[b]);
      const velocity = state.alphaHKBoundary * solver.vKinMS * state.sigmaBoundary;
      rates[b] = (state.facetArea * velocity) / solver.dxM;
    } else {
      const state = solver.boundaryState(cells[b]);
      const velocity = state.alphaHKBoundary * solver.vKinMS * state.sigmaBoundary;
      rates[b] = velocity / solver.dxM;
    }
  }
  return { cells, rates };
}

/** The staged volume rate, as the monopole update sums it: rates in boundary order times a site. */
export function stagedVolumeRate(solver: LKSolver, rates: Float64Array): number {
  let rateSum = 0;
  for (let b = 0; b < rates.length; b++) rateSum += rates[b];
  const siteVolumeM3 = (Math.sqrt(3) / 2) * solver.dxM * solver.dxM * solver.dxM;
  return rateSum * siteVolumeM3;
}

/**
 * Each start-of-step boundary cell's fill rate rebuilt outside the solver, to be read before the
 * update: the public field at the pixel (which holds its cached sigma_b), neighbour counts from the
 * public attachment field, core's classifier and coefficient for `paramSet`, core's vKin and the
 * spacing. The demand of one update is the sum of these times its fill step.
 */
export function rebuiltRates(solver: LKSolver, cells: readonly number[], paramSet: NucleationParamSet): Float64Array {
  const kineticVelocity = vKin(solver.tempC);
  const rates = new Float64Array(cells.length);
  for (let b = 0; b < cells.length; b++) {
    const sigmaBoundary = solver.sigma[cells[b]];
    const [inPlane, vertical] = attachedNeighbourCounts(solver.a, solver.dims, cells[b]);
    const facet = classifyFacet(inPlane, vertical, solver.surfacePolicy);
    rates[b] = (alphaHK(facet, solver.tempC, sigmaBoundary, paramSet) * kineticVelocity * sigmaBoundary) / solver.dxM;
  }
  return rates;
}

/** Sum over cells of rate times the fill step, each product formed as the update forms raw. */
export function demandOver(rates: Float64Array, fillStepSeconds: number): number {
  let demand = 0;
  for (let b = 0; b < rates.length; b++) demand += rates[b] * fillStepSeconds;
  return demand;
}

function sortedAttached(solver: LKSolver): number[] {
  const attached: number[] = [];
  for (let x = 0; x < solver.a.length; x++) if (solver.a[x] === 1) attached.push(x);
  return attached;
}

function ledgerSnapshot(solver: LKSolver): { fill: number; clipped: number; deficit: number } {
  return { fill: solver.fillLedger, clipped: solver.saturationClippedFill, deficit: solver.holeFillDeficit };
}

/** Groups by R-i1, built as updates arrive; a group is complete once time moves past it. */
export class GroupTracker {
  readonly groups: { time: number; cells: number[] }[] = [];

  /** Add one update's attachments at its simTimeSeconds after the update. */
  add(simTimeSeconds: number, attached: readonly number[]): void {
    const last = this.groups.at(-1);
    if (attached.length === 0) return;
    if (last !== undefined && last.time === simTimeSeconds) last.cells.push(...attached);
    else this.groups.push({ time: simTimeSeconds, cells: [...attached] });
  }

  /** The groups complete at time `now`: those with a time strictly before it. */
  complete(now: number): { time: number; cells: number[] }[] {
    return this.groups.filter((group) => group.time < now);
  }
}

/**
 * Whether the stop rule is met after an update, from the groups so far (the update's own
 * attachments included), its simTimeSeconds and tick, and the number of cycles this run has done.
 */
export function stopRuleMet(
  rule: StopRule,
  groups: GroupTracker,
  update: { readonly simTimeSeconds: number; readonly tick: number },
  cyclesDone: number,
): boolean {
  switch (rule.kind) {
    case "groups":
      return groups.complete(update.simTimeSeconds).length >= rule.groups;
    case "default-time":
      return update.simTimeSeconds >= rule.untilSeconds;
    case "through-tick":
      return update.tick >= rule.tick;
    case "cycles":
      return cyclesDone >= rule.count;
    case "post-switch-groups": {
      const postSwitch = groups.complete(update.simTimeSeconds).filter((group) => group.time > rule.cutoffSeconds);
      if (postSwitch.length < rule.groups) return false;
      if (rule.union === null || postSwitch.length >= rule.groups + rule.maximumExtraGroups) return true;
      const union = new Set(rule.union);
      const attached = new Set(postSwitch.flatMap((group) => group.cells));
      const outside = [...attached].some((cell) => !union.has(cell));
      const all = [...union].every((cell) => attached.has(cell));
      return outside || all;
    }
  }
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Drive `solver` until its stop rule or a named stop: domain contact (the 65% guard), a stall, a
 * relaxation that does not converge, a throw, or the wall cap. Each cycle is one relaxField and, if
 * it converged, one advanceSurface.
 */
export function runTrajectory(solver: LKSolver, options: TrajectoryOptions): TrajectoryRecord {
  if (options.fields !== "none" && options.storeField === undefined) {
    throw new Error(`run ${options.id} keeps fields (${options.fields}) but has no place to store them`);
  }
  const clock = options.clock ?? (() => performance.now());
  const began = clock();
  const conditions = solverConditions(solver);
  const start = {
    tick: solver.tick,
    simTimeSeconds: solver.simTimeSeconds,
    attachedCount: solver.attachedCount,
    attached: sortedAttached(solver),
  };
  const rule = options.stopRule;
  const updates: UpdateRecord[] = [];
  const groups = new GroupTracker();
  const monopole = solver.farField === "monopole-matched";
  const event = solver.steppingMode === "event";
  let stop: TrajectoryRecord["stop"] | null = null;

  while (stop === null) {
    if (rule.kind === "through-tick" && solver.tick >= rule.tick) {
      stop = { reason: "stop-rule", detail: `tick ${solver.tick} reached`, error: null };
      break;
    }
    if (options.wallCapMilliseconds !== undefined && clock() - began >= options.wallCapMilliseconds) {
      stop = { reason: "wall-cap", detail: `wall cap of ${options.wallCapMilliseconds} ms reached`, error: null };
      break;
    }
    const simTimeSecondsBefore = solver.simTimeSeconds;
    const relaxStarted = clock();
    let relaxation: RelaxationReport;
    try {
      relaxation = solver.relaxField();
    } catch (error) {
      stop = { reason: "error", detail: `relaxation at tick ${solver.tick} threw`, error: errorText(error) };
      break;
    }
    const relaxationWallMilliseconds = clock() - relaxStarted;
    const afterRelaxation = solver.modeRecord();
    const lastRelaxation = {
      extrapolations: afterRelaxation.lastRelaxationExtrapolations,
      restarts: afterRelaxation.lastRelaxationRestarts,
      extrapolationMilliseconds: afterRelaxation.lastRelaxationExtrapolationMilliseconds,
      zeroCrossingCompletionsFinalSweep: afterRelaxation.lastRelaxationZeroCrossingCompletionsFinalSweep,
      zeroCrossingCompletionsAllSweeps: afterRelaxation.lastRelaxationZeroCrossingCompletionsAllSweeps,
    };
    const before = ledgerSnapshot(solver);
    const noUpdate = (): UpdateRecord => ({
      tick: solver.tick,
      simTimeSecondsBefore,
      relaxation,
      relaxationWallMilliseconds,
      lastRelaxation,
      surface: null,
      updateKind: null,
      fillStepSeconds: null,
      simTimeAdvanceSeconds: solver.simTimeSeconds - simTimeSecondsBefore,
      shellTargetDifference: null,
      attached: [],
      attachedCount: solver.attachedCount,
      extent: latticeExtents(solver.a, solver.dims)?.largestExtent ?? 0,
      simTimeSeconds: solver.simTimeSeconds,
      ledgers: {
        fillLedger: solver.fillLedger,
        fillIncrement: solver.fillLedger - before.fill,
        saturationClippedFill: solver.saturationClippedFill,
        saturationClippedIncrement: solver.saturationClippedFill - before.clipped,
        holeFillDeficit: solver.holeFillDeficit,
        holeFillDeficitIncrement: solver.holeFillDeficit - before.deficit,
        holeFillCountTotal: solver.holeFillCountTotal,
      },
      stagedVolumeRateM3PerS: null,
      maxCompletionClipping: null,
      field: null,
      checks: null,
    });
    if (!relaxation.converged) {
      const record = noUpdate();
      updates.push(record);
      options.onUpdate?.(record);
      stop = { reason: "unconverged", detail: `relaxation at tick ${solver.tick} did not converge`, error: null };
      break;
    }

    // State "ready": everything below reads the accepted relaxation through public accessors.
    const { cells, rates } = monopole || event ? cachedRates(solver) : { cells: [], rates: new Float64Array(0) };
    const staged = monopole ? stagedVolumeRate(solver, rates) : null;
    const fillBefore = event ? cells.map((cell) => solver.f[cell]) : [];
    const accepted = options.fields === "none" ? null : Float64Array.from(solver.sigma);
    let ivBefore: { breaks: number; rates: Float64Array; pair: IvChecks["failingCellPair"] } | null = null;
    if (options.ivChecks !== undefined) {
      const cell = options.ivChecks.cell;
      const boundary = [...solver.boundaryCells()];
      let pair: IvChecks["failingCellPair"] = null;
      if (boundary.includes(cell)) {
        const state = solver.boundaryState(cell);
        pair = { alphaHKBoundary: state.alphaHKBoundary, sigmaBoundary: state.sigmaBoundary, sigmaOpp: state.sigmaOpp };
      }
      ivBefore = {
        breaks: fieldOrbitBreaks(solver.sigma, solver.dims, solver.center),
        rates: rebuiltRates(solver, boundary, options.ivChecks.demandParamSet),
        pair,
      };
    }

    let surface: SurfaceReport;
    try {
      surface = solver.advanceSurface();
    } catch (error) {
      const record = noUpdate();
      updates.push(record);
      options.onUpdate?.(record);
      stop = { reason: "error", detail: `update after the relaxation of tick ${solver.tick} threw`, error: errorText(error) };
      break;
    }
    const afterUpdate = solver.modeRecord();
    const attached = [...solver.lastAttached];
    let maxCompletionClipping: number | null = null;
    if (event && afterUpdate.lastUpdateKind === "step") {
      const fillStep = afterUpdate.lastUpdateFillStepSeconds ?? 0;
      const position = new Map(cells.map((cell, b) => [cell, b]));
      maxCompletionClipping = 0;
      for (const cell of attached) {
        const b = position.get(cell);
        if (b === undefined) continue;
        const clip = rates[b] * fillStep - (1 - fillBefore[b]);
        if (clip > maxCompletionClipping) maxCompletionClipping = clip;
      }
    }
    let checks: IvChecks | null = null;
    if (ivBefore !== null) {
      checks = {
        fieldOrbitBreaks: ivBefore.breaks,
        symmetryError: symmetryError(solver.a, solver.dims, solver.center),
        attachedBatchD6h: isD6hInvariantSet(attached, solver.dims, solver.center),
        demandRecomputed: demandOver(ivBefore.rates, surface.deltaTimeSeconds ?? 0),
        failingCellPair: ivBefore.pair,
      };
    }
    const record: UpdateRecord = {
      tick: solver.tick,
      simTimeSecondsBefore,
      relaxation,
      relaxationWallMilliseconds,
      lastRelaxation,
      surface,
      updateKind: afterUpdate.lastUpdateKind,
      fillStepSeconds: afterUpdate.lastUpdateFillStepSeconds,
      simTimeAdvanceSeconds: solver.simTimeSeconds - simTimeSecondsBefore,
      shellTargetDifference: afterUpdate.lastUpdateShellTargetDifference,
      attached,
      attachedCount: solver.attachedCount,
      extent: latticeExtents(solver.a, solver.dims)?.largestExtent ?? 0,
      simTimeSeconds: solver.simTimeSeconds,
      ledgers: {
        fillLedger: solver.fillLedger,
        fillIncrement: solver.fillLedger - before.fill,
        saturationClippedFill: solver.saturationClippedFill,
        saturationClippedIncrement: solver.saturationClippedFill - before.clipped,
        holeFillDeficit: solver.holeFillDeficit,
        holeFillDeficitIncrement: solver.holeFillDeficit - before.deficit,
        holeFillCountTotal: solver.holeFillCountTotal,
      },
      stagedVolumeRateM3PerS: staged,
      maxCompletionClipping,
      field: null,
      checks,
    };

    groups.add(record.simTimeSeconds, attached);
    const ruleMet = stopRuleMet(rule, groups, record, updates.length + 1);
    let stored: FieldReference | null = null;
    const finalUpdate = ruleMet || surface.stalled || solver.domainContact();
    if (accepted !== null && (options.fields === "all" || attached.length > 0 || finalUpdate)) {
      stored = (options.storeField as NonNullable<TrajectoryOptions["storeField"]>)(record.tick, accepted);
    }
    const kept: UpdateRecord = stored === null ? record : { ...record, field: stored };
    updates.push(kept);
    options.onUpdate?.(kept);
    if (surface.stalled) {
      stop = { reason: "stalled", detail: `update of tick ${solver.tick} stalled`, error: null };
    } else if (solver.domainContact()) {
      stop = { reason: "domain-contact", detail: `domain contact after tick ${solver.tick}`, error: null };
    } else if (ruleMet) {
      stop = { reason: "stop-rule", detail: `stop rule ${rule.kind} met at tick ${solver.tick}`, error: null };
    }
  }

  const modes = solver.modeRecord();
  return {
    schema: TRAJECTORY_SCHEMA,
    label: ORACLE_MODES_LABEL,
    claimBoundary: ORACLE_MODES_CLAIM_BOUNDARY,
    id: options.id,
    test: options.test,
    mutation: options.mutation,
    steppingMode: modes.steppingMode,
    relaxationMode: modes.relaxationMode,
    boundaryZeroCrossing: modes.boundaryZeroCrossing,
    cflFill: modes.cflFill,
    zeroTimeTopologyUpdates: modes.zeroTimeTopologyUpdates,
    farFieldUpdates: modes.farFieldUpdates,
    zeroCrossingCompletions: modes.zeroCrossingCompletions,
    conditions,
    stopRule: rule,
    fields: options.fields,
    start,
    updates,
    stop: stop as TrajectoryRecord["stop"],
    run: null,
  };
}

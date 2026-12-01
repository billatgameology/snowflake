// LibbrechtKinetics — the surface operator of attachment-kinetics §4.4, implemented.
//
// One growth step (§4.4, decision 0009): the named surfacePolicy selects the immutable
// legacy-v3 per-contact operator or a forward aggregate-hv-g1h1-v4/v5/v6 boundary-pixel operator.
// Aggregate v4/v5/v6 apply the Phase 2a reflecting smoother, replace each boundary pixel by the
// nonlinear Eq. 5.34 value solved from opposing vapor pixels, and clamp the maintained outer
// shell. Both fixed-sigma and monopole-matched physics runs require the iterate residual AND the
// signed global exchange divergence identity. V5/v6 directly meter float64 reflecting-smoother
// drift in that identity (ADR 0013)
// without changing any field value. The cached self-consistent (alphaHK, sigma_b) pair then fills
// once per boundary pixel with H_b=1; the adaptive fill-CFL and explicit saturation-clipping
// ledger are unchanged.
//
// Decision 0064 adds one more named policy, balance-hv-facet-v7. It runs the same smoother, drift
// meter, shell clamp and dual convergence, and differs at two places only. Each boundary pixel is
// solved from its OWN post-smoother candidate over its facet area A_b,
//   sigma_b = sigma_cand / (1 + (3/14) * A_b * alphaHK(class, sigma_b) * dx/X_0),
// and fills at A_b * alphaHK * v_kin * sigma_b / dx (H_b = 1/A_b), with A_b = 2/sqrt(3) on [20] and
// 1 elsewhere. The vapor a pixel gives up in a sweep is then its kinetic demand in the same
// units. That is a property of the field solve, not a vapor-loss = ice-gain claim. No statement
// or operand order of legacy-v3 or aggregate v4/v5/v6 is changed by it.
//
// Decision 0065 adds three construction-time selections, each defaulting to today's behaviour:
// `steppingMode`, `relaxationMode` and, under v6 only, `boundaryZeroCrossing: "complete"`, the
// completion of the boundary solve where it throws today with an accepted iterate of exactly 0.
// The default path runs the same numerical statements in the same order; the new code runs only
// behind a check of a non-default selection, and the default update only also notes its kind and
// fill step for the record. `modeRecord()` reports them; no report, checkpoint or resume export
// carries them, and both exports refuse them. Under `steppingMode: "event"` each interface update
// is one of item 3's (advanceEventUpdate): a zero-time topology update, a monopole far-field
// update, or a step to the next cell completion or an earlier decision 0059 cutoff; the fill-CFL is
// then never read. Under `relaxationMode: "accelerated"` relaxField extrapolates the next sweep's
// input by item 2's Anderson acceleration (AcceleratedRelaxation) after every sweep that fails the
// dual criterion short of the cap; every sweep is still the existing sweep with its drift checks,
// and the installed field is always a sweep's output.
//
// Dispositions (§4.4 component 5): no kappa freezing (the selected boundary condition is the
// only exchange path), no melting, hole-filling kept, noise is a per-cell multiplicative
// alphaHK slowdown applied identically in the boundary condition and growth, drift unsupported.
//
// Conservation claims (§4.4 components 3-4): the field is a quasi-static POTENTIAL, not a
// mass store — the meaningful checks are (a) for either maintained-shell Dirichlet lane, the discrete divergence
// identity REQUIRED for convergence (per-sweep injection equals signed net numerical boundary
// exchange, since the interior smoother conserves), and (b) exact bookkeeping: fillLedger plus
// recorded UNAPPLIED saturation excess equals the selected policy's Hertz-Knudsen demand
// (hole-filled cells' unearned remainder is reported as holeFillDeficit, never hidden).
// Environment-neutral: no Node APIs
// (charter §3.1).

import {
  isNucleationParamSet,
  alphaHKFromPrepared,
  balanceFacetArea,
  cSat,

  cellCount,
  classifyFacet,
  coordsOf,
  domainCenter,
  hexDistance,
  hexSeedSites,
  isLKSurfacePolicy,
  kineticLength,
  mIce,
  metersSmootherDrift,
  prepareAlphaHK,
  randomBit,
  takeDecodedLKResumeCheckpointV3,
  takeDecodedDiscoveryResumeCheckpoint,
  usesBoundaryPixelBalance,
  usesCanonicalOpposingOrder,
  validateTimelineSchedule,
  vKin,
  DOMAIN_CONTACT_FRACTION,
  STREAM_NOISE_ALPHA_HK,
  type Dims,
  type DomainShape,
  type FacetClass,
  type FarFieldCondition,
  type LKSurfacePolicy,
  type LKTimelineEnvironment,
  type DecodedLKResumeCheckpointV3,
  type DecodedDiscoveryResumeCheckpoint,
  type AdoptedDiscoveryResumeState,
  type DiscoveryResumeState,
  type LKResumeAdoptedStateV3,
  type LKResumeRelaxationReportV3,
  type LKResumeStateV3,
  type NucleationParamSet,
  type PreparedAlphaHK,
} from "@vcc/core";
import type { LedgerReport, RelaxationReport, SurfaceOperator, SurfaceReport } from "./operator.ts";
import { prepareFacetDipExperiment, type LKFacetDipArm } from "./lk-facet-dips.ts";

export type LKExperimentalHoleFilling = "enabled" | "disabled";

export interface LKExperimentalBasalWidthHistory {
  readonly mode: "early-only" | "late-only";
  readonly cutoffSeconds: number;
}

/** Decision 0065 item 3: the default fill-CFL stepping, or the opt-in event stepping. */
export type LKSteppingMode = "fill-cfl" | "event";
/** Decision 0065 item 2: the default plain relaxation, or the opt-in accelerated relaxation. */
export type LKRelaxationMode = "plain" | "accelerated";
/** Decision 0065 item 8: the default throwing boundary solve, or the opt-in v6 completion. */
export type LKBoundaryZeroCrossing = "throw" | "complete";
/** Decision 0065 item 4: the kind of one interface update. */
export type LKUpdateKind = "fill-cfl" | "topology" | "far-field" | "step" | "stalled";

/**
 * The construction-time argument of `LKSolver.restoreDiscovery` (decision 0065 item 4; WP3
 * protocol item 1). Exactly one of the two shapes is admitted: test (ii) restores into accelerated
 * relaxation, test (iv) into the zero-crossing completion. No checkpoint format records a mode,
 * so a run restored with either claims no resumed equality and extends no row's evidence.
 */
export type LKDiscoveryRestoreModes =
  | { readonly relaxationMode: "accelerated" }
  | { readonly boundaryZeroCrossing: "complete" };

/**
 * Decision 0065 item 4's record of a solver's modes and counts (WP3 protocol item 1), returned by
 * `LKSolver.modeRecord()`. `RelaxationReport` and `SurfaceReport` gain no key in any mode, so
 * these values live here and nowhere in the default path's output.
 */
export interface LKModeRecord {
  readonly steppingMode: LKSteppingMode;
  readonly relaxationMode: LKRelaxationMode;
  readonly boundaryZeroCrossing: LKBoundaryZeroCrossing;
  /** The fill-CFL, or "not-applicable" in the event mode, where it is never read. */
  readonly cflFill: number | "not-applicable";
  /** Run counts since construction or restore. */
  readonly zeroTimeTopologyUpdates: number;
  readonly farFieldUpdates: number;
  /** Sum over converged relaxations of the completions in their final sweep (protocol item 4). */
  readonly zeroCrossingCompletions: number;
  /**
   * The most recent interface update of this solver, null before its first: "fill-cfl" for every
   * default-stepping update, else the event update's kind. The fill step is the time the fill used,
   * the report's `deltaTimeSeconds`: 0 for a zero-time update or a stall.
   */
  readonly lastUpdateKind: LKUpdateKind | null;
  readonly lastUpdateFillStepSeconds: number | null;
  /**
   * Event mode under monopole-matched only: the largest shell-target difference item 3 (b) tested
   * in the last update; null where it was not tested (a topology update, another far field, or the
   * default stepping).
   */
  readonly lastUpdateShellTargetDifference: number | null;
  /** The most recent relaxation. The extrapolation fields stay 0 under plain relaxation. */
  readonly lastRelaxationExtrapolations: number;
  readonly lastRelaxationRestarts: number;
  /** Wall-clock milliseconds; no result, criterion or bitwise comparison may read it. */
  readonly lastRelaxationExtrapolationMilliseconds: number;
  readonly lastRelaxationZeroCrossingCompletionsFinalSweep: number;
  readonly lastRelaxationZeroCrossingCompletionsAllSweeps: number;
}

export interface LKSolverOptions {
  /** Coupled classifier/Robin/fill policy. Required: evidence must never rely on a default. */
  readonly surfacePolicy: LKSurfacePolicy;
  readonly dims: Dims;
  /** Temperature, °C. Must remain in the selected parameterization's admitted domain (currently |T| = 1…50 °C). */
  readonly tempC: number;
  /** Far-field/asymptotic supersaturation (dimensionless fraction); see `farField` for shell use. */
  readonly sigmaInfinity: number;
  /** Lattice spacing, microns (P4 run input). */
  readonly dxUm: number;
  readonly pressurePa?: number; // default 1 atm
  readonly paramSet?: NucleationParamSet; // default "CAK_A1" (see libbrecht.ts)
  /** ADR 0055 development-only constant preparation. M1 base tag alone is NOT its kinetics identity. */
  readonly experimentalFacetDips?: LKFacetDipArm;
  /** ADR 0056 closure counterfactual; ordinary kinetic filling is always retained. */
  readonly experimentalHoleFilling?: LKExperimentalHoleFilling;
  /** ADR 0058: M1 basal kinetics only on exposed-support chords at or below this cell count. */
  readonly experimentalBasalWidthCells?: number;
  /** ADR 0059: optional early/late window evaluated before each complete coupled update. */
  readonly experimentalBasalWidthHistory?: LKExperimentalBasalWidthHistory;
  /**
   * Decision 0065 item 3, default "fill-cfl". "event" is admitted under aggregate-hv-g1h1-v6 and
   * balance-hv-facet-v7 only, refuses noise, an explicit `cflFill` and timeline events, and is
   * never recorded by a checkpoint.
   */
  readonly steppingMode?: LKSteppingMode;
  /** Decision 0065 item 2, default "plain". "accelerated" is admitted under v6 and v7 only. */
  readonly relaxationMode?: LKRelaxationMode;
  /** Decision 0065 item 8, default "throw". "complete" is admitted under aggregate-hv-g1h1-v6 only. */
  readonly boundaryZeroCrossing?: LKBoundaryZeroCrossing;
  /** Fill-CFL bound on the selected policy's max per-cell kinetic fill increment. */
  readonly cflFill?: number; // default 0.1
  /** Relaxation: per-sweep max |change| / sigmaInfinity below this = converged. */
  readonly relaxTol?: number; // default 1e-9
  /**
   * Divergence-identity tolerance — ALSO required for convergence (round-3 maker review:
   * iterate-change alone reported "converged" fields whose shell-vs-sink imbalance grew with
   * domain size past the gate criterion; the spec says a failed identity means not
   * converged, so the loop now enforces both). Ignored in the reflecting diagnostic mode.
   */
  readonly divTol?: number; // default 1e-6
  readonly relaxMaxSweeps?: number; // default 200_000
  readonly rngSeed: number;
  /** alphaHK slowdown amplitude — applied identically in the relaxation boundary condition and
      the interface update for the same tick (round-3 coupling fix; this doc said "v_n
      slowdown" until round 5); 0 (default) = off. P4 dial (§4.4 component 5). */
  readonly noiseEpsilon?: number;
  readonly domain?: DomainShape; // default "hexPrism" (a maintained shell needs a defined far field)
  /**
   * "dirichlet" (default fixed-sigma shell), "monopole-matched" (the maintained-shell condition
   * registered for Phase 6), or "reflecting", the DIAGNOSTIC-ONLY mode §4.4 component 1 promises
   * for machinery tests: no clamp, no source. A quasi-static reflecting solve has only the
   * depleted steady state, so no physics claim may cite a reflecting LK run.
   */
  readonly farField?: FarFieldCondition;
  readonly seedRadius?: number | null;
  readonly seedThickness?: number;
  readonly center?: readonly [number, number, number];
  /**
   * TEST-ONLY hook replacing alphaHK for boundary-law tests. Never set in runs.
   *
   * "Never set in runs" was, until 2026-07-31, enforced by this sentence alone — evidence pin
   * register R26, rated **high**. The mutation was EXECUTED: adding `testAlphaOverride: () => 1`
   * to the runner replaced the entire facet kinetics, i.e. the exact quantity Phase 6 is measuring
   * (`minShell` moved 6.836e-2 -> 1.547e-1 on the same point and seed), and the run was scored
   * plate / AGREE with `configFailures = []`, every hash unmoved, preflight clean, the full suite
   * passing and `tsc --noEmit` clean. Requiring `testMode` makes the comment load-bearing.
   */
  readonly testAlphaOverride?: (facet: FacetClass, tempC: number, sigmaSurf: number) => number;
  /**
   * TEST-ONLY: extra cell indices attached at init (after the hex seed), for constructing
   * exact boundary geometries (e.g. the hole-fill probe). Never set in runs.
   */
  readonly testExtraSeedSites?: readonly number[];
  /**
   * Explicit opt-in required before EITHER test hook above may be used. There is deliberately no
   * CLI flag that sets it and no default that enables it: a test constructs `LKSolver` directly
   * and can pass it, while every evidence path goes through `runner/src/main.ts`, which does not.
   * So the guard cannot be satisfied by anything an evidence run can reach.
   */
  readonly testMode?: boolean;
}

/** Read-only liveness report. Observability only; it does not participate in convergence. */
export interface RelaxationProgress {
  readonly sweeps: number;
  readonly residual: number;
  readonly divergenceResidual: number | null;
}

export interface LKEnvironmentDerivedScales {
  readonly cSatPerCubicMeter: number;
  readonly vKinMS: number;
  readonly x0M: number;
  readonly mIceLedger: number;
  /** Conservative six-contact velocity scale retained from the runtime representability guard. */
  readonly maximumKineticVelocityScaleMS: number;
  /** Conservative six-contact fill-rate scale in inverse seconds. */
  readonly maximumKineticFillRateScalePerSecond: number;
}

export interface LKEnvironmentTransitionReport {
  readonly operator: "LibbrechtKinetics";
  readonly boundary: {
    readonly phase: "completedCycleBoundary";
    readonly completedCycles: number;
    readonly tick: number;
    readonly simTimeSeconds: number;
  };
  readonly beforeEnvironment: LKTimelineEnvironment;
  readonly afterEnvironment: LKTimelineEnvironment;
  readonly densityTransform: {
    readonly temperatureChanged: boolean;
    readonly cSatRatioOldToNew: number;
    readonly activeUnattachedCellCount: number;
    readonly transformedCellCount: number;
    readonly transformedInteriorCellCount: number;
    readonly transformedDirichletShellCellCount: number;
    readonly absoluteNumberDensitySumBefore: number;
    readonly absoluteNumberDensitySumAfter: number;
    readonly maxCellAbsoluteNumberDensityError: number;
    readonly maxCellRelativeNumberDensityError: number;
  };
  readonly reservoir: {
    readonly farField: FarFieldCondition;
    readonly activeUnattachedShellCellCount: number;
    readonly shellReclampPending: boolean;
    readonly shellClampTargetBefore: number;
    readonly shellClampTargetAfter: number;
  };
  readonly derivedBefore: LKEnvironmentDerivedScales;
  readonly derivedAfter: LKEnvironmentDerivedScales;
}

function requirePositiveFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be finite and > 0`);
  }
}

/** Low-overhead deterministic block-Neumaier accumulator for one full-field sweep diagnostic. */
class BlockCompensatedSum {
  private block = 0;
  private blockCount = 0;
  private sum = 0;
  private correction = 0;

  add(value: number): void {
    this.block += value;
    this.blockCount++;
    if (this.blockCount === 256) this.flush();
  }

  value(): number {
    this.flush();
    return this.sum + this.correction;
  }

  private flush(): void {
    if (this.blockCount === 0) return;
    const value = this.block;
    const next = this.sum + value;
    if (Math.abs(this.sum) >= Math.abs(value)) {
      this.correction += this.sum - next + value;
    } else {
      this.correction += value - next + this.sum;
    }
    this.sum = next;
    this.block = 0;
    this.blockCount = 0;
  }
}

/** Decision 0014: conservative operation-count factor for the split stencil + block meter. */
export const FLOAT64_SMOOTHER_DRIFT_BOUND_FACTOR = 1024;

/** Absolute aggregate-v5/v6 roundoff bound for one reflecting-smoother sweep. */
export function float64SmootherDriftAbsLimit(
  activeCellCount: number,
  maxAbsSweepInput: number,
): number {
  if (!Number.isSafeInteger(activeCellCount) || activeCellCount <= 0) {
    throw new Error(`activeCellCount must be a positive safe integer, got ${activeCellCount}`);
  }
  if (!Number.isFinite(maxAbsSweepInput) || maxAbsSweepInput < 0) {
    throw new Error(`maxAbsSweepInput must be finite and nonnegative, got ${maxAbsSweepInput}`);
  }
  if (maxAbsSweepInput === 0) return 0;
  // `EPSILON * maxAbsSweepInput` underflows for an all-subnormal field even though each
  // rounded stencil operation can still move one minimum subnormal. Decision 0014 therefore
  // keeps the same operation-count factor and floors the per-cell scale at one binary64 ULP.
  const perCellRoundoffScale = Math.max(
    Number.EPSILON * maxAbsSweepInput,
    Number.MIN_VALUE,
  );
  const limit =
    FLOAT64_SMOOTHER_DRIFT_BOUND_FACTOR * activeCellCount * perCellRoundoffScale;
  if (!Number.isFinite(limit)) {
    throw new Error(`float64 smoother drift bound overflowed: ${limit}`);
  }
  return limit;
}

function deriveEnvironmentScales(
  tempC: number,
  sigmaInfinity: number,
  pressurePa: number,
  dxM: number,
): LKEnvironmentDerivedScales {
  const cSatPerCubicMeter = cSat(tempC);
  const vKinMS = vKin(tempC);
  const x0M = kineticLength(tempC, pressurePa);
  const mIceLedger = mIce(tempC);
  const maximumKineticVelocityScaleMS = 6 * vKinMS * sigmaInfinity;
  const maximumKineticFillRateScalePerSecond = maximumKineticVelocityScaleMS / dxM;
  for (const [name, value] of [
    ["derived cSat", cSatPerCubicMeter],
    ["derived vKinMS", vKinMS],
    ["derived X_0", x0M],
    ["derived M_ice", mIceLedger],
    ["derived dxM/X_0", dxM / x0M],
    ["derived maximum kinetic velocity scale", maximumKineticVelocityScaleMS],
    ["derived maximum kinetic fill-rate scale", maximumKineticFillRateScalePerSecond],
  ] as const) {
    requirePositiveFinite(value, name);
  }
  return {
    cSatPerCubicMeter,
    vKinMS,
    x0M,
    mIceLedger,
    maximumKineticVelocityScaleMS,
    maximumKineticFillRateScalePerSecond,
  };
}

function snapshotTimelineEnvironment(value: unknown): LKTimelineEnvironment {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("LK timeline environment must be an object");
  }
  const record = value as Record<string, unknown>;
  const actual = Object.keys(record).sort();
  const expected = ["sigmaInfinity", "tempC"];
  if (
    actual.length !== expected.length ||
    actual.some((key, index) => key !== expected[index])
  ) {
    throw new Error(`LK timeline environment keys must be exactly [${expected.join(", ")}]`);
  }
  // Each caller-controlled accessor is read exactly once. Everything after this point uses
  // only the owned primitive snapshot.
  const tempC = record.tempC;
  const sigmaInfinity = record.sigmaInfinity;
  return { tempC: tempC as number, sigmaInfinity: sigmaInfinity as number };
}

/**
 * The explicit interface-cycle phase. Exported so an evidence probe can pair this operator's
 * own phase against another implementation's, instead of publishing one lane's value twice.
 */
export type LKCycleState =
  | "boundary"
  | "relaxing"
  | "ready"
  | "advancing"
  | "incomplete"
  | "transitioning";

/** What one constructed or restored solver selects, for the refusals of decision 0065 items 1 and 8. */
interface OracleModeSelection {
  readonly steppingMode: unknown;
  readonly relaxationMode: unknown;
  readonly boundaryZeroCrossing: unknown;
  readonly surfacePolicy: LKSurfacePolicy;
  readonly experimentalFacetDips: unknown;
  readonly experimentalHoleFilling: unknown;
  readonly noiseEpsilon: number;
  readonly explicitCflFill: boolean;
}

const ORACLE_MODE_POLICIES: readonly LKSurfacePolicy[] = [
  "aggregate-hv-g1h1-v6",
  "balance-hv-facet-v7",
];
const ZERO_CROSSING_COMPLETION_POLICIES: readonly LKSurfacePolicy[] = ["aggregate-hv-g1h1-v6"];

/**
 * Decision 0065 items 1 and 8 (WP3 protocol item 1): refuse, by name, every selection the record
 * does not admit. Called after the R26 hook guard and the ordinary option checks. The default
 * values pass without further work. Refusing the completion with either hole-filling value is the
 * protocol's reading: item 8 names only the width options as allowed.
 */
function refuseInadmissibleOracleModes(selection: OracleModeSelection): void {
  const { steppingMode, relaxationMode, boundaryZeroCrossing } = selection;
  if (steppingMode !== "fill-cfl" && steppingMode !== "event") {
    throw new Error(`steppingMode must be fill-cfl or event, got ${String(steppingMode)}`);
  }
  if (relaxationMode !== "plain" && relaxationMode !== "accelerated") {
    throw new Error(`relaxationMode must be plain or accelerated, got ${String(relaxationMode)}`);
  }
  if (boundaryZeroCrossing !== "throw" && boundaryZeroCrossing !== "complete") {
    throw new Error(
      `boundaryZeroCrossing must be throw or complete, got ${String(boundaryZeroCrossing)}`,
    );
  }
  const selected: [string, readonly LKSurfacePolicy[]][] = [];
  if (steppingMode === "event") selected.push(["steppingMode event", ORACLE_MODE_POLICIES]);
  if (relaxationMode === "accelerated") {
    selected.push(["relaxationMode accelerated", ORACLE_MODE_POLICIES]);
  }
  if (boundaryZeroCrossing === "complete") {
    selected.push(["boundaryZeroCrossing complete", ZERO_CROSSING_COMPLETION_POLICIES]);
  }
  for (const [name, policies] of selected) {
    if (!policies.includes(selection.surfacePolicy)) {
      throw new Error(
        `${name} requires ${policies.join(" or ")}, got ${selection.surfacePolicy} (decision 0065)`,
      );
    }
    if (selection.experimentalFacetDips !== undefined) {
      throw new Error(`${name} cannot combine with experimentalFacetDips (decision 0065 item 1)`);
    }
    if (selection.experimentalHoleFilling !== undefined) {
      throw new Error(
        `${name} cannot combine with experimentalHoleFilling ` +
          `${String(selection.experimentalHoleFilling)} (decision 0065 item 1)`,
      );
    }
  }
  if (steppingMode === "event") {
    if (selection.noiseEpsilon > 0) {
      throw new Error(
        "steppingMode event refuses noiseEpsilon above 0: the noise is keyed to the update " +
          "counter, which zero-time updates advance (decision 0065 item 1)",
      );
    }
    if (selection.explicitCflFill) {
      throw new Error(
        "steppingMode event refuses an explicit cflFill: the fill-CFL is not applicable in the " +
          "event mode and keeps its default unread (decision 0065 item 4)",
      );
    }
  }
}

/** The pair a discovery restore carries into the constructor (decision 0065 item 4). */
interface AdmittedRestoreModes {
  readonly relaxationMode: LKRelaxationMode;
  readonly boundaryZeroCrossing: LKBoundaryZeroCrossing;
}

const ADMITTED_RESTORE_MODES =
  'exactly { relaxationMode: "accelerated" } or { boundaryZeroCrossing: "complete" }';

/**
 * WP3 protocol item 1: `restoreDiscovery`'s argument admits exactly the two shapes of
 * `LKDiscoveryRestoreModes` and refuses every other key or value by name, event stepping
 * included, since no test restores into it. Each value is read once.
 */
function admitDiscoveryRestoreModes(value: unknown): AdmittedRestoreModes {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(
      `LK restoreDiscovery modes must be an object holding ${ADMITTED_RESTORE_MODES} ` +
        "(decision 0065 item 4)",
    );
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  if (keys.length !== 1) {
    throw new Error(
      `LK restoreDiscovery modes must hold one key, got [${keys.join(", ")}]; it admits ` +
        `${ADMITTED_RESTORE_MODES} (decision 0065 item 4)`,
    );
  }
  const key = keys[0];
  const selected = record[key];
  if (key === "relaxationMode" && selected === "accelerated") {
    return { relaxationMode: "accelerated", boundaryZeroCrossing: "throw" };
  }
  if (key === "boundaryZeroCrossing" && selected === "complete") {
    return { relaxationMode: "plain", boundaryZeroCrossing: "complete" };
  }
  throw new Error(
    `LK restoreDiscovery modes refuses ${key} ${String(selected)}; it admits ` +
      `${ADMITTED_RESTORE_MODES} (decision 0065 item 4)`,
  );
}

/**
 * A discovery adoption restored with an admitted mode. The ordinary adoptions stay the bare decoded
 * states, so `fromResumeStateV3` and a mode-free `restoreDiscovery` hand over exactly what they did.
 */
class LKDiscoveryModeAdoption {
  readonly state: AdoptedDiscoveryResumeState;
  readonly modes: AdmittedRestoreModes;

  constructor(state: AdoptedDiscoveryResumeState, modes: AdmittedRestoreModes) {
    this.state = state;
    this.modes = modes;
  }
}

/**
 * Module-private, one-shot identity capability for decoded-state adoption. A symbol-keyed branch is
 * forgeable by a Proxy whose `has` trap is handed the otherwise-secret symbol. WeakMap lookup uses
 * object identity without invoking Proxy traps, so only the exact fresh token created below can
 * select the internal constructor path. A restore's admitted modes travel only inside this value
 * (decision 0065 item 4), never as a public constructor parameter.
 */
const LK_RESUME_ADOPTIONS = new WeakMap<
  object,
  LKResumeAdoptedStateV3 | AdoptedDiscoveryResumeState | LKDiscoveryModeAdoption
>();

/** Decision 0065 item 2 (WP3 protocol item 2): the most residual and output differences kept. */
const ACCELERATION_DEPTH = 10;
/** A Cholesky pivot must be above this fraction of its diagonal entry, or the oldest is dropped. */
const ACCELERATION_PIVOT_FRACTION = 1e-8;
/** A sweep residual above this multiple of its relaxation's smallest restarts the history. */
const ACCELERATION_RESTART_FACTOR = 100;

/** What one accelerated step did with the sweep it followed. */
type AccelerationStepOutcome = "plain" | "extrapolated" | "restarted";

/**
 * Decision 0065 item 2, as the WP3 protocol's item 2 fixes it: Anderson acceleration of the sweep
 * (Anderson 1965, in the form of Walker and Ni 2011), depth 10, mixing weight one, no damping.
 * One sweep is a fixed-point map G of the field. With x a sweep's input, g = G(x) its output and
 * r = g - x its residual, and the differences between consecutive residuals and between
 * consecutive outputs retained from the last sweeps, up to ten of each, the coefficients minimize
 * the 2-norm of r less their combination of residual differences, and the next input is g less
 * the same combination of output differences.
 *
 * It acts on the free cells only: active vapor cells that are not clamped shell, attached, wall or
 * blocked, listed by increasing index once per relaxation, since topology is fixed inside one.
 * Every other cell keeps what the sweep wrote. Each coefficient is one scalar, applied identically
 * at every free cell in a fixed order (oldest difference first), so from an exactly D6h-invariant
 * state the members of each orbit get bitwise-equal inputs; the restart and pivot decisions are
 * global. The normal equations are kept incrementally: each step computes the inner products of
 * the newest residual difference with itself and with every retained difference, and of every
 * retained difference with the current residual, each summed over the free cells in index order;
 * every other matrix entry is reused while both of its differences remain, and dropped with them.
 * Cholesky solves them; while a pivot is not above 1e-8 of its diagonal entry the oldest
 * difference is dropped and the factorization repeated, and with none left the step is plain.
 *
 * The history is empty at the start of every relaxation. Inside one it is cleared, and the next
 * input is that sweep's output, when a sweep's residual exceeds 100 times the smallest residual of
 * the relaxation so far or when an extrapolated input holds a non-finite value. That sweep's
 * residual and output stay the base from which the next difference is formed. The solver builds
 * this object only under accelerated relaxation, at its first accelerated step.
 */
class AcceleratedRelaxation {
  private readonly shellMask: Uint8Array;
  private readonly freeCells: Int32Array;
  private freeCount = 0;
  private freeCellsListed = false;
  /** The last sweep's residual and output at the free cells, the base of the next difference. */
  private readonly previousResidual: Float64Array;
  private readonly previousOutput: Float64Array;
  private hasPrevious = false;
  /** The ring of retained differences: `retained` slots from `oldestSlot` on, oldest first. */
  private readonly residualDifferences: Float64Array[] = [];
  private readonly outputDifferences: Float64Array[] = [];
  private oldestSlot = 0;
  private retained = 0;
  /** Inner products of retained residual differences, row-major by slot; only retained pairs are read. */
  private readonly normalMatrix = new Float64Array(ACCELERATION_DEPTH * ACCELERATION_DEPTH);
  /** Each retained residual difference's inner product with the current residual, by slot. */
  private readonly rightHandSide = new Float64Array(ACCELERATION_DEPTH);
  /** The Cholesky factor and the two triangular solves, in history order, oldest first. */
  private readonly factor = new Float64Array(ACCELERATION_DEPTH * ACCELERATION_DEPTH);
  private readonly forward = new Float64Array(ACCELERATION_DEPTH);
  private readonly coefficients = new Float64Array(ACCELERATION_DEPTH);
  /** The extrapolated input, assembled here so that a non-finite one never reaches the field. */
  private readonly nextInput: Float64Array;
  private smallestResidual = Infinity;

  constructor(cellTotal: number, capacity: number, clampedShellCells: Int32Array | null) {
    this.shellMask = new Uint8Array(cellTotal);
    if (clampedShellCells !== null) {
      for (let cell = 0; cell < clampedShellCells.length; cell++) {
        this.shellMask[clampedShellCells[cell]] = 1;
      }
    }
    this.freeCells = new Int32Array(capacity);
    this.previousResidual = new Float64Array(capacity);
    this.previousOutput = new Float64Array(capacity);
    this.nextInput = new Float64Array(capacity);
    for (let slot = 0; slot < ACCELERATION_DEPTH; slot++) {
      this.residualDifferences.push(new Float64Array(capacity));
      this.outputDifferences.push(new Float64Array(capacity));
    }
  }

  /** The record's restart at the start of a relaxation: no free list, base or history yet. */
  beginRelaxation(): void {
    this.freeCellsListed = false;
    this.freeCount = 0;
    this.hasPrevious = false;
    this.oldestSlot = 0;
    this.retained = 0;
    this.smallestResidual = Infinity;
  }

  /**
   * One step after a sweep that failed the dual criterion short of the sweep cap. `output` is that
   * sweep's output and receives the next input at the free cells; `input` is the sweep's input.
   */
  step(
    output: Float64Array,
    input: Float64Array,
    residual: number,
    attached: Uint8Array,
    wall: Uint8Array,
    blocked: Uint8Array,
  ): AccelerationStepOutcome {
    if (!this.freeCellsListed) this.listFreeCells(attached, wall, blocked);
    const free = this.freeCells;
    const count = this.freeCount;
    const previousResidual = this.previousResidual;
    const previousOutput = this.previousOutput;
    const restart = residual > ACCELERATION_RESTART_FACTOR * this.smallestResidual;
    if (residual < this.smallestResidual) this.smallestResidual = residual;
    if (!this.hasPrevious || restart) {
      // The first sweep of a relaxation has no difference to form, and a restart clears them all:
      // either way the next input is this sweep's output, and its residual and output become the base.
      for (let q = 0; q < count; q++) {
        const x = free[q];
        const value = output[x];
        previousResidual[q] = value - input[x];
        previousOutput[q] = value;
      }
      this.hasPrevious = true;
      this.retained = 0;
      return restart ? "restarted" : "plain";
    }

    // The newest difference takes the oldest's slot when ten are already retained.
    if (this.retained === ACCELERATION_DEPTH) this.dropOldest();
    const newestSlot = (this.oldestSlot + this.retained) % ACCELERATION_DEPTH;
    const newestResidualDifference = this.residualDifferences[newestSlot];
    const newestOutputDifference = this.outputDifferences[newestSlot];
    let newestSquare = 0;
    let newestRight = 0;
    for (let q = 0; q < count; q++) {
      const x = free[q];
      const value = output[x];
      const residualHere = value - input[x];
      const difference = residualHere - previousResidual[q];
      newestResidualDifference[q] = difference;
      newestOutputDifference[q] = value - previousOutput[q];
      previousResidual[q] = residualHere;
      previousOutput[q] = value;
      newestSquare += difference * difference;
      newestRight += difference * residualHere;
    }
    const matrix = this.normalMatrix;
    matrix[newestSlot * ACCELERATION_DEPTH + newestSlot] = newestSquare;
    this.rightHandSide[newestSlot] = newestRight;
    // One new row of the matrix, and the right-hand side of every older retained difference;
    // previousResidual now holds the current residual.
    for (let position = 0; position < this.retained; position++) {
      const slot = (this.oldestSlot + position) % ACCELERATION_DEPTH;
      const older = this.residualDifferences[slot];
      let cross = 0;
      let right = 0;
      for (let q = 0; q < count; q++) {
        const value = older[q];
        cross += value * newestResidualDifference[q];
        right += value * previousResidual[q];
      }
      matrix[slot * ACCELERATION_DEPTH + newestSlot] = cross;
      matrix[newestSlot * ACCELERATION_DEPTH + slot] = cross;
      this.rightHandSide[slot] = right;
    }
    this.retained++;

    while (this.retained > 0 && !this.factorNormalEquations()) this.dropOldest();
    if (this.retained === 0) return "plain";
    this.solveCoefficients();

    // The next input is g less the combination of output differences, oldest first, at every
    // free cell. It reaches the field only if every value is finite.
    const next = this.nextInput;
    next.set(previousOutput.subarray(0, count));
    for (let position = 0; position < this.retained; position++) {
      const coefficient = this.coefficients[position];
      const differences =
        this.outputDifferences[(this.oldestSlot + position) % ACCELERATION_DEPTH];
      for (let q = 0; q < count; q++) next[q] -= coefficient * differences[q];
    }
    for (let q = 0; q < count; q++) {
      if (!Number.isFinite(next[q])) {
        this.retained = 0;
        return "restarted";
      }
    }
    for (let q = 0; q < count; q++) output[free[q]] = next[q];
    return "extrapolated";
  }

  private listFreeCells(attached: Uint8Array, wall: Uint8Array, blocked: Uint8Array): void {
    let count = 0;
    for (let x = 0; x < blocked.length; x++) {
      if (blocked[x] === 0 && attached[x] === 0 && wall[x] === 0 && this.shellMask[x] === 0) {
        this.freeCells[count++] = x;
      }
    }
    this.freeCount = count;
    this.freeCellsListed = true;
  }

  private dropOldest(): void {
    this.oldestSlot = (this.oldestSlot + 1) % ACCELERATION_DEPTH;
    this.retained--;
  }

  /** Cholesky in history order; false at the first pivot not above 1e-8 of its diagonal entry. */
  private factorNormalEquations(): boolean {
    const size = this.retained;
    const matrix = this.normalMatrix;
    const factor = this.factor;
    for (let row = 0; row < size; row++) {
      const rowSlot = (this.oldestSlot + row) % ACCELERATION_DEPTH;
      for (let column = 0; column <= row; column++) {
        const columnSlot = (this.oldestSlot + column) % ACCELERATION_DEPTH;
        let sum = matrix[rowSlot * ACCELERATION_DEPTH + columnSlot];
        for (let k = 0; k < column; k++) {
          sum -= factor[row * ACCELERATION_DEPTH + k] * factor[column * ACCELERATION_DEPTH + k];
        }
        if (row === column) {
          if (!(sum > ACCELERATION_PIVOT_FRACTION * matrix[rowSlot * ACCELERATION_DEPTH + rowSlot])) {
            return false;
          }
          factor[row * ACCELERATION_DEPTH + row] = Math.sqrt(sum);
        } else {
          factor[row * ACCELERATION_DEPTH + column] = sum / factor[column * ACCELERATION_DEPTH + column];
        }
      }
    }
    return true;
  }

  /** The coefficients from the factor: forward, then back substitution. */
  private solveCoefficients(): void {
    const size = this.retained;
    const factor = this.factor;
    const forward = this.forward;
    const coefficients = this.coefficients;
    for (let row = 0; row < size; row++) {
      let sum = this.rightHandSide[(this.oldestSlot + row) % ACCELERATION_DEPTH];
      for (let k = 0; k < row; k++) sum -= factor[row * ACCELERATION_DEPTH + k] * forward[k];
      forward[row] = sum / factor[row * ACCELERATION_DEPTH + row];
    }
    for (let row = size - 1; row >= 0; row--) {
      let sum = forward[row];
      for (let k = row + 1; k < size; k++) sum -= factor[k * ACCELERATION_DEPTH + row] * coefficients[k];
      coefficients[row] = sum / factor[row * ACCELERATION_DEPTH + row];
    }
  }
}

export class LKSolver implements SurfaceOperator {
  readonly surfacePolicy: LKSurfacePolicy;
  readonly dims: Dims;
  private _tempC: number;
  private _sigmaInfinity: number;
  /** Exact admitted caller input. V3 must not reconstruct this through dxM / 1e-6. */
  private readonly dxUmInput: number;
  readonly dxM: number;
  readonly pressurePa: number;
  readonly paramSet: NucleationParamSet;
  readonly experimentalFacetDips: LKFacetDipArm | undefined = undefined;
  readonly experimentalHoleFilling: LKExperimentalHoleFilling | undefined = undefined;
  readonly experimentalBasalWidthCells: number | undefined = undefined;
  readonly experimentalBasalWidthHistory: LKExperimentalBasalWidthHistory | undefined = undefined;
  /** Decision 0065's selections, fixed at construction or restore. No setter exists. */
  readonly steppingMode: LKSteppingMode;
  readonly relaxationMode: LKRelaxationMode;
  readonly boundaryZeroCrossing: LKBoundaryZeroCrossing;
  readonly cflFill: number;
  readonly relaxTol: number;
  readonly divTol: number;
  readonly relaxMaxSweeps: number;
  readonly rngSeed: number;
  readonly noiseEpsilon: number;
  readonly domain: DomainShape;
  readonly farField: FarFieldCondition;
  readonly center: readonly [number, number, number];

  /** Derived physics for this run (libbrecht-parameters.md forms). */
  private _vKinMS: number;
  private _x0M: number;
  private _mIceLedger: number;
  private _maximumKineticVelocityScaleMS: number;
  private _maximumKineticFillRateScalePerSecond: number;
  /** Facet kinetics constant between accepted temperature events. */
  private preparedAlphaHK: PreparedAlphaHK;
  /** ADR 0058 geometry-only cache; absent on all ordinary and earlier experimental paths. */
  private readonly basalWidthCache: Uint32Array | undefined = undefined;
  private readonly basalWidthDippedPreparation: PreparedAlphaHK | undefined = undefined;
  private basalWidthCacheDirty = false;
  /** Time selection for the current Robin/fill pair, independent of cached geometry. */
  private basalWidthUpdateActive = true;
  /** Geometry-adjusted max fill velocity max(rate)·dx (m/s) of the most recent update. */
  lastMaxFillVelocityMS = 0;
  holeFillCountTotal = 0;

  private _tick = 0; // completed growth steps
  simTimeSeconds = 0;

  readonly a: Uint8Array;
  /** Fill fraction — THE separate field of §4.4 component 4. 1 on attached cells. */
  readonly f: Float64Array;
  /** The supersaturation field sigma (d ≡ sigma under this rule; §4.4 component 1). */
  readonly sigma: Float64Array;
  readonly wall: Uint8Array;
  private readonly blocked: Uint8Array;
  private readonly scratch1: Float64Array;
  private readonly scratch2: Float64Array;
  /** V6 opposing-operand buffer: at most the 6 T-neighbors plus the 2 Z-neighbors. */
  private readonly opposingOperands = new Float64Array(8);
  /**
   * Both Dirichlet lanes clamp and meter an outer shell identically; only the clamped VALUE
   * differs. Reflecting has no shell, so no injection and no divergence identity.
   */
  private readonly hasClampedShell: boolean;
  /**
   * ADR 0024: per-shell-cell `rho_far`, the distance in metres from the domain's physical
   * centre to that shell cell (monograph Eq. 5.30 defines it per boundary pixel, not once for
   * the shell). Indexed like `dirichletCells`. Empty unless the lane is monopole-matched.
   */
  private readonly shellRadiusM: Float64Array;
  /**
   * ADR 0024: dV/dt in m³/s from the most recently completed interface update (Eq. 5.31).
   * Zero before the first update, which makes the first relaxation's shell exactly
   * `sigmaInfinity` — the monopole correction cannot be known before any growth is measured.
   */
  private volumeRateM3PerS = 0;
  /**
   * ADR 0023's operand-order flag, resolved once. `opposingSigma` runs per boundary cell per
   * sweep — millions of calls in a sustained run — so the policy is not re-tested per call.
   */
  private readonly canonicalOpposingOrder: boolean;
  /**
   * Decision 0064's flag, resolved once like the operand-order flag: true only under
   * balance-hv-facet-v7, whose boundary pixels are solved from their own candidate.
   */
  private readonly boundaryPixelBalance: boolean;
  /** Legacy-v3 Robin absorption factor per boundary cell. */
  private readonly sEff: Float64Array;
  /** Aggregate-v4/v5/v6 boundary pair cached from the last accepted relaxation sweep. Under
      balance-hv-facet-v7 the first two hold its solved pair and `boundarySigmaOpp` stays zero. */
  private readonly boundaryAlphaHK: Float64Array;
  private readonly boundarySigma: Float64Array;
  private readonly boundarySigmaOpp: Float64Array;
  /**
   * balance-hv-facet-v7 only: each boundary pixel's post-smoother candidate from the last sweep,
   * the value its boundary solve started from. Zero-length under every other policy.
   */
  private readonly boundarySigmaCandidate: Float64Array;

  private boundaryList: number[] = [];
  private readonly inBoundary: Uint8Array;
  private readonly nTAtt: Uint8Array;
  private readonly nZAtt: Uint8Array;
  readonly dirichletCells: Int32Array;
  readonly activeCellCount: number;
  readonly hexRadius: number;
  readonly zHalfExtent: number;

  private iMin = Infinity;
  private iMax = -Infinity;
  private jMin = Infinity;
  private jMax = -Infinity;
  private kMin = Infinity;
  private kMax = -Infinity;
  attachedCount = 0;
  lastAttached: readonly number[] = [];

  private readonly testAlphaOverride?: (
    facet: FacetClass,
    tempC: number,
    sigmaSurf: number,
  ) => number;

  /** Ledger (§4.4 component 4): total fill accumulated through v_n (ice-cell units). */
  fillLedger = 0;
  /** Fill granted by the hole-filling rule without vapor withdrawal — reported, not hidden. */
  holeFillDeficit = 0;
  /** Computed Hertz-Knudsen demand left UNAPPLIED at saturating cells (f hit 1
      mid-increment) — recorded numerical excess, round-3 review blocker 2. Bounded per
      cell/step by the CFL. */
  saturationClippedFill = 0;
  lastRelaxation: RelaxationReport | null = null;
  /** Explicit non-reentrant two-method cycle state. Only boundary accepts an event. */
  private cycleState: LKCycleState = "boundary";
  /**
   * Live, process-local encode sentinel. It is deliberately not checkpoint state: a resume starts
   * a new ownership epoch at zero. Every accepted entry into a mutating solver operation advances
   * it before the first mutation so an awaited streaming write cannot hide concurrent evolution.
   */
  private mutationEpoch = 0;
  /** Sticky witness: supplying either test hook makes every later resume export ineligible. */
  private testHookEverUsed = false;
  /** Successful timeline events, including same-temperature events, are never resume-eligible. */
  private acceptedEnvironmentEventCount = 0;
  /** Vapor-unit bookkeeping closed at prior temperature changes. */
  private closedPlacedFillVaporUnits = 0;
  /** Ice-cell ledger value at the start of the current constant-temperature segment. */
  private currentTemperatureSegmentStartFill = 0;
  /**
   * Decision 0065 item 8's counts. They move only under boundaryZeroCrossing "complete": the
   * completions of the current (or last) sweep and relaxation, and the run total of final-sweep
   * completions over converged relaxations, the pixels whose cached pair a fill reads.
   */
  private sweepZeroCrossingCompletions = 0;
  private relaxationZeroCrossingCompletions = 0;
  private zeroCrossingCompletionTotal = 0;
  /**
   * Decision 0065 items 2 to 4: the counts are written by the event update and the accelerated
   * relaxation only; the last update's kind and fill step by every update.
   */
  private zeroTimeTopologyUpdateCount = 0;
  private farFieldUpdateCount = 0;
  private lastUpdateKind: LKUpdateKind | null = null;
  private lastUpdateFillStepSeconds: number | null = null;
  private lastUpdateShellTargetDifference: number | null = null;
  /**
   * Decision 0065 item 3 (b), event mode only: the far-field updates since the run's start or the
   * last attachment or time advance, and the last one's pair for the secant step, the rate its
   * relaxation used and its staged rate less that rate. All three reset at an attachment or a time
   * advance.
   */
  private farFieldUpdatesSinceProgress = 0;
  private farFieldPreviousUsedRate = 0;
  private farFieldPreviousRateDifference = 0;
  private lastRelaxationExtrapolations = 0;
  private lastRelaxationRestarts = 0;
  private lastRelaxationExtrapolationMilliseconds = 0;
  /**
   * Decision 0065 item 2's accelerator: null until the first accelerated step of an accelerated
   * solver, and never built under plain relaxation. Its history restarts in every relaxation.
   */
  private acceleration: AcceleratedRelaxation | null = null;

  /**
   * Consume one core-decoder ownership envelope and construct directly around its final arrays.
   * A fresh identity token recorded in the module-private WeakMap is the runtime capability:
   * ordinary JS callers cannot select the adoption branch, and a copied/unbranded/already-consumed
   * envelope fails in core before this class sees any mutable state.
   */
  static fromResumeStateV3(decoded: DecodedLKResumeCheckpointV3): LKSolver {
    const adopted = takeDecodedLKResumeCheckpointV3(decoded);
    if (adopted.paramSet === "M1_NO_DIP_ABLATION") {
      throw new Error(
        "LK resume paramSet M1_NO_DIP_ABLATION is schema-reserved until its kinetics are implemented",
      );
    }
    const constructionToken = Object.create(null) as object;
    LK_RESUME_ADOPTIONS.set(constructionToken, adopted);
    try {
      return Reflect.construct(LKSolver, [constructionToken]) as LKSolver;
    } finally {
      // The constructor takes/deletes before initialization. This cleanup covers an unexpected
      // failure before that take and makes the capability one-shot on every path.
      LK_RESUME_ADOPTIONS.delete(constructionToken);
    }
  }

  /**
   * ADR 0060 development-only continuation; ordinary checkpoint eligibility is unchanged.
   *
   * `modes` is decision 0065 item 4's construction-time argument, passed only by the WP3 harness
   * and tests: exactly `{ relaxationMode: "accelerated" }` or `{ boundaryZeroCrossing: "complete" }`.
   * It is checked before the decoded state is taken, so a refused call consumes nothing, and the
   * restored solver then applies the refusals of items 1 and 8. Such a run claims no resumed
   * equality and extends no row's evidence.
   */
  static restoreDiscovery(
    decoded: DecodedDiscoveryResumeCheckpoint,
    modes?: LKDiscoveryRestoreModes,
  ): LKSolver {
    const admittedModes = modes === undefined ? undefined : admitDiscoveryRestoreModes(modes);
    const adopted = takeDecodedDiscoveryResumeCheckpoint(decoded);
    const constructionToken = Object.create(null) as object;
    LK_RESUME_ADOPTIONS.set(
      constructionToken,
      admittedModes === undefined ? adopted : new LKDiscoveryModeAdoption(adopted, admittedModes),
    );
    try {
      return Reflect.construct(LKSolver, [constructionToken]) as LKSolver;
    } finally {
      LK_RESUME_ADOPTIONS.delete(constructionToken);
    }
  }

  constructor(options: LKSolverOptions);
  constructor(input: LKSolverOptions | object) {
    const adopted =
      typeof input === "object" && input !== null
        ? LK_RESUME_ADOPTIONS.get(input)
        : undefined;
    if (adopted !== undefined) {
      if (!LK_RESUME_ADOPTIONS.delete(input)) {
        throw new Error("LK resume construction capability was already consumed");
      }
      const state = adopted instanceof LKDiscoveryModeAdoption ? adopted.state : adopted;
      const restoreModes = adopted instanceof LKDiscoveryModeAdoption ? adopted.modes : undefined;
      const discovery = "schema" in state ? state : null;
      // The core wire reserves the matched no-dip spelling, but its kinetics do not exist yet.
      // Consuming such an envelope must fail here instead of silently substituting M1 or widening
      // the shared parameter-set enum.
      if (discovery === null && state.paramSet !== "CAK" && state.paramSet !== "M1") {
        throw new Error(
          `LK resume paramSet ${state.paramSet} is schema-reserved but solver-ineligible`,
        );
      }

      this.surfacePolicy = state.surfacePolicy;
      this.canonicalOpposingOrder = usesCanonicalOpposingOrder(state.surfacePolicy);
      // Both resume formats are bound to aggregate-hv-g1h1-v6, so this is false on this path.
      this.boundaryPixelBalance = usesBoundaryPixelBalance(state.surfacePolicy);
      this.dims = Object.freeze(state.dims);
      this._tempC = state.tempC;
      this._sigmaInfinity = state.sigmaInfinity;
      this.dxUmInput = state.dxUm;
      this.dxM = this.dxUmInput * 1e-6;
      this.pressurePa = state.pressurePa;
      this.paramSet = state.paramSet;
      if (discovery !== null) {
        this.experimentalFacetDips = discovery.experimentalFacetDips ?? undefined;
        this.experimentalBasalWidthCells = discovery.experimentalBasalWidthCells ?? undefined;
        if (discovery.experimentalBasalWidthHistory !== null) {
          this.experimentalBasalWidthHistory = Object.freeze({ ...discovery.experimentalBasalWidthHistory });
        }
      }
      this.cflFill = state.cflFill;
      this.relaxTol = state.relaxTol;
      this.divTol = state.divTol;
      this.relaxMaxSweeps = state.relaxMaxSweeps;
      this.rngSeed = state.rngSeed;
      this.noiseEpsilon = state.noiseEpsilon;
      this.domain = state.domain;
      this.farField = state.farField;
      this.center = Object.freeze(state.center);
      this.testAlphaOverride = undefined;
      // Decision 0065 item 4: no resume format records a mode. Only restoreDiscovery's admitted
      // argument selects one, never event stepping, and the restored state meets items 1 and 8.
      this.steppingMode = "fill-cfl";
      this.relaxationMode = restoreModes?.relaxationMode ?? "plain";
      this.boundaryZeroCrossing = restoreModes?.boundaryZeroCrossing ?? "throw";
      refuseInadmissibleOracleModes({
        steppingMode: this.steppingMode,
        relaxationMode: this.relaxationMode,
        boundaryZeroCrossing: this.boundaryZeroCrossing,
        surfacePolicy: this.surfacePolicy,
        experimentalFacetDips: this.experimentalFacetDips,
        experimentalHoleFilling: this.experimentalHoleFilling,
        noiseEpsilon: this.noiseEpsilon,
        explicitCflFill: false,
      });

      requirePositiveFinite(this.dxM, "derived resume dxM");
      const resumedScales = deriveEnvironmentScales(
        this.tempC,
        this.sigmaInfinity,
        this.pressurePa,
        this.dxM,
      );
      this._vKinMS = resumedScales.vKinMS;
      this._x0M = resumedScales.x0M;
      this._mIceLedger = resumedScales.mIceLedger;
      this._maximumKineticVelocityScaleMS = resumedScales.maximumKineticVelocityScaleMS;
      this._maximumKineticFillRateScalePerSecond =
        resumedScales.maximumKineticFillRateScalePerSecond;
      if (this.experimentalBasalWidthCells !== undefined) {
        this.preparedAlphaHK = prepareAlphaHK(this.tempC, "M1_NO_DIP_ABLATION");
        this.basalWidthDippedPreparation = prepareAlphaHK(this.tempC, "M1");
        this.basalWidthCache = new Uint32Array(state.a.length);
        this.basalWidthCacheDirty = true;
      } else {
        this.preparedAlphaHK = this.experimentalFacetDips === undefined
          ? prepareAlphaHK(this.tempC, this.paramSet)
          : prepareFacetDipExperiment(this.tempC, this.experimentalFacetDips);
      }

      // These are the decoder's final owned arrays. Do not call the ordinary constructor, seed
      // initializer, topology scan, or `.set`: restore must never hold a second complete copy.
      this.a = state.a;
      this.f = state.f;
      this.sigma = state.sigma;
      this.wall = state.topology.wall;
      this.blocked = state.topology.blocked;
      this.inBoundary = state.topology.inBoundary;
      this.nTAtt = state.topology.nTAtt;
      this.nZAtt = state.topology.nZAtt;
      this.dirichletCells = state.topology.dirichletCells;
      this.shellRadiusM = state.topology.shellRadiusM;
      this.boundaryList = state.boundaryOrder;
      this.lastAttached = state.lastAttached;
      this.activeCellCount = state.topology.activeCellCount;
      this.hexRadius = state.topology.hexRadius;
      this.zHalfExtent = state.topology.zHalfExtent;
      this.attachedCount = state.topology.attachedCount;
      this.iMin = state.topology.iMin;
      this.iMax = state.topology.iMax;
      this.jMin = state.topology.jMin;
      this.jMax = state.topology.jMax;
      this.kMin = state.topology.kMin;
      this.kMax = state.topology.kMax;

      const n = state.a.length;
      this.scratch1 = new Float64Array(n);
      this.scratch2 = new Float64Array(n);
      this.sEff = new Float64Array(n);
      this.boundaryAlphaHK = new Float64Array(n);
      this.boundarySigma = new Float64Array(n);
      this.boundarySigmaOpp = new Float64Array(n);
      this.boundarySigmaCandidate = new Float64Array(this.boundaryPixelBalance ? n : 0);
      this.hasClampedShell = true;

      this._tick = state.tick;
      this.simTimeSeconds = state.simTimeSeconds;
      this.volumeRateM3PerS = state.volumeRateM3PerS;
      this.lastMaxFillVelocityMS = state.lastMaxFillVelocityMS;
      this.fillLedger = state.fillLedger;
      this.holeFillDeficit = state.holeFillDeficit;
      this.saturationClippedFill = state.saturationClippedFill;
      this.holeFillCountTotal = state.holeFillCountTotal;
      this.lastRelaxation = state.lastRelaxation;
      this.cycleState = "boundary";
      this.mutationEpoch = 0;
      this.acceptedEnvironmentEventCount = state.acceptedEnvironmentEventCount;
      this.closedPlacedFillVaporUnits = state.closedPlacedFillVaporUnits;
      this.currentTemperatureSegmentStartFill = state.currentTemperatureSegmentStartFill;
      this.testHookEverUsed = state.testHookEverUsed;
      return;
    }

    const options = input as LKSolverOptions;
    this.surfacePolicy = options.surfacePolicy;
    this.canonicalOpposingOrder = usesCanonicalOpposingOrder(options.surfacePolicy);
    this.boundaryPixelBalance = usesBoundaryPixelBalance(options.surfacePolicy);
    // Caller-owned objects are not continuation state. Snapshot their primitive values once so a
    // later mutation of the options object cannot shift lattice indexing or checkpoint metadata.
    this.dims = Object.freeze({
      nx: options.dims.nx,
      ny: options.dims.ny,
      nz: options.dims.nz,
    });
    this._tempC = options.tempC;
    this._sigmaInfinity = options.sigmaInfinity;
    this.dxUmInput = options.dxUm;
    this.dxM = this.dxUmInput * 1e-6;
    this.pressurePa = options.pressurePa ?? 101325;
    this.paramSet = options.paramSet ?? "CAK_A1";
    this.experimentalFacetDips = options.experimentalFacetDips;
    this.experimentalHoleFilling = options.experimentalHoleFilling;
    this.experimentalBasalWidthCells = options.experimentalBasalWidthCells;
    if (options.experimentalBasalWidthHistory !== undefined) {
      this.experimentalBasalWidthHistory = Object.freeze({
        mode: options.experimentalBasalWidthHistory.mode,
        cutoffSeconds: options.experimentalBasalWidthHistory.cutoffSeconds,
      });
    }
    this.cflFill = options.cflFill ?? 0.1;
    this.relaxTol = options.relaxTol ?? 1e-9;
    this.relaxMaxSweeps = options.relaxMaxSweeps ?? 200_000;
    this.rngSeed = options.rngSeed;
    this.noiseEpsilon = options.noiseEpsilon ?? 0;
    this.domain = options.domain ?? "hexPrism";
    this.farField = options.farField ?? "dirichlet";
    const admittedCenter = options.center ?? domainCenter(this.dims);
    this.center = Object.freeze([
      admittedCenter[0],
      admittedCenter[1],
      admittedCenter[2],
    ] as const);
    this.testAlphaOverride = options.testAlphaOverride;
    this.divTol = options.divTol ?? 1e-6;
    this.steppingMode = options.steppingMode ?? "fill-cfl";
    this.relaxationMode = options.relaxationMode ?? "plain";
    this.boundaryZeroCrossing = options.boundaryZeroCrossing ?? "throw";
    this.testHookEverUsed =
      options.testAlphaOverride !== undefined || options.testExtraSeedSites !== undefined;

    // Evidence pin register R26. The two TEST-ONLY hooks are now unusable without an explicit
    // opt-in, and this throw comes FIRST — before any other validation and before any work — so
    // the failure is impossible to mistake for a numerical one. `testAlphaOverride` substitutes
    // the facet kinetics wholesale, which is the single quantity Phase 6 exists to measure; a run
    // that sets it is not a worse measurement, it is a measurement of something else entirely.
    if (options.testMode !== true) {
      for (const hook of ["testAlphaOverride", "testExtraSeedSites"] as const) {
        if (options[hook] !== undefined) {
          throw new Error(
            `${hook} is a TEST-ONLY hook and was set without testMode: true. It replaces ` +
              "physics under test, so it must never be reachable from an evidence path. If this " +
              "is a test, pass testMode: true explicitly; if it is a run, this is the bug.",
          );
        }
      }
    }

    // Runtime validation is load-bearing: TypeScript does not bind JS callers or parsed CLI
    // numbers, and an invalid run must fail before doing hours of relaxation or writing a
    // checkpoint that the evidence-strict reader correctly rejects.
    if (!isLKSurfacePolicy(this.surfacePolicy)) {
      throw new Error(`surfacePolicy is invalid: ${String(this.surfacePolicy)}`);
    }
    for (const [name, value] of [
      ["dims.nx", this.dims.nx],
      ["dims.ny", this.dims.ny],
      ["dims.nz", this.dims.nz],
    ] as const) {
      if (!Number.isSafeInteger(value) || value <= 0) {
        throw new Error(`${name} must be a positive safe integer`);
      }
    }
    const n = cellCount(this.dims);
    if (!Number.isSafeInteger(n) || n <= 0) {
      throw new Error("cell count must be a positive safe integer");
    }
    if (!Number.isFinite(this.tempC) || this.tempC < -50 || this.tempC > -1) {
      throw new Error("tempC must stay in the supported temperature domain [-50, -1]");
    }
    requirePositiveFinite(this.sigmaInfinity, "sigmaInfinity");
    requirePositiveFinite(this.dxUmInput, "dxUm");
    requirePositiveFinite(this.pressurePa, "pressurePa");
    if (!isNucleationParamSet(this.paramSet)) {
      throw new Error(`paramSet is invalid: ${String(this.paramSet)}`);
    }
    if (!Number.isFinite(this.cflFill) || !(this.cflFill > 0 && this.cflFill < 1)) {
      throw new Error("cflFill must be finite and in (0, 1)");
    }
    requirePositiveFinite(this.relaxTol, "relaxTol");
    requirePositiveFinite(this.divTol, "divTol");
    if (!Number.isSafeInteger(this.relaxMaxSweeps) || this.relaxMaxSweeps <= 0) {
      throw new Error("relaxMaxSweeps must be a positive safe integer");
    }
    if (!Number.isSafeInteger(this.rngSeed) || this.rngSeed < 0 || this.rngSeed > 0xffff_ffff) {
      throw new Error("rngSeed must be a uint32 integer");
    }
    if (!Number.isFinite(this.noiseEpsilon) || this.noiseEpsilon < 0 || this.noiseEpsilon > 1) {
      throw new Error("noiseEpsilon must be finite and in [0, 1]");
    }
    if (this.domain !== "box" && this.domain !== "hexPrism") {
      throw new Error(`domain is invalid: ${String(this.domain)}`);
    }
    if (
      this.farField !== "dirichlet" &&
      this.farField !== "reflecting" &&
      this.farField !== "monopole-matched"
    ) {
      throw new Error(`farField is invalid: ${String(this.farField)}`);
    }
    if (
      this.center.length !== 3 ||
      this.center.some(
        (coordinate, axis) =>
          !Number.isSafeInteger(coordinate) ||
          coordinate < 0 ||
          coordinate >= (axis === 0 ? this.dims.nx : axis === 1 ? this.dims.ny : this.dims.nz),
      )
    ) {
      throw new Error("center must contain three in-domain integer coordinates");
    }
    // Drift is unsupported STRUCTURALLY and at runtime (round-3 review: TypeScript's type
    // check does not bind JS callers; §4.4 component 5 promises rejection, so reject).
    if ("phi" in options) {
      throw new Error("drift phi is unsupported under LibbrechtKinetics (attachment-kinetics §4.4)");
    }
    // Decision 0065 items 1 and 8, after the R26 hook guard and the ordinary checks above and
    // before any kinetics preparation or allocation: each refusal names its option.
    refuseInadmissibleOracleModes({
      steppingMode: this.steppingMode,
      relaxationMode: this.relaxationMode,
      boundaryZeroCrossing: this.boundaryZeroCrossing,
      surfacePolicy: this.surfacePolicy,
      experimentalFacetDips: this.experimentalFacetDips,
      experimentalHoleFilling: this.experimentalHoleFilling,
      noiseEpsilon: this.noiseEpsilon,
      // As for every option here, null reads as absent (`??` above).
      explicitCflFill: options.cflFill !== undefined && options.cflFill !== null,
    });

    requirePositiveFinite(this.dxM, "derived dxM");
    const initialScales = deriveEnvironmentScales(
      this.tempC,
      this.sigmaInfinity,
      this.pressurePa,
      this.dxM,
    );
    this._vKinMS = initialScales.vKinMS;
    this._x0M = initialScales.x0M;
    this._mIceLedger = initialScales.mIceLedger;
    this._maximumKineticVelocityScaleMS = initialScales.maximumKineticVelocityScaleMS;
    this._maximumKineticFillRateScalePerSecond =
      initialScales.maximumKineticFillRateScalePerSecond;
    if (this.experimentalFacetDips !== undefined &&
      (this.paramSet !== "M1" || this.surfacePolicy !== "aggregate-hv-g1h1-v6")) {
      throw new Error("experimentalFacetDips requires M1 base metadata and aggregate-hv-g1h1-v6");
    }
    if (this.experimentalHoleFilling !== undefined) {
      if (this.experimentalHoleFilling !== "enabled" && this.experimentalHoleFilling !== "disabled") {
        throw new Error("experimentalHoleFilling must be enabled or disabled");
      }
      if (this.surfacePolicy !== "aggregate-hv-g1h1-v6" ||
        (this.paramSet !== "M1" && this.paramSet !== "M1_NO_DIP_ABLATION")) {
        throw new Error("experimentalHoleFilling requires aggregate-v6 and ordinary M1/no-dip kinetics");
      }
      if (this.experimentalFacetDips !== undefined &&
        (this.experimentalFacetDips !== "prism-only" || this.experimentalHoleFilling !== "disabled")) {
        throw new Error("only prism-only with disabled hole filling may be combined");
      }
    }
    if (this.experimentalBasalWidthHistory !== undefined) {
      if (this.experimentalBasalWidthCells === undefined) {
        throw new Error("experimentalBasalWidthHistory requires experimentalBasalWidthCells");
      }
      if (this.experimentalBasalWidthHistory.mode !== "early-only" &&
        this.experimentalBasalWidthHistory.mode !== "late-only") {
        throw new Error("experimentalBasalWidthHistory mode must be early-only or late-only");
      }
      requirePositiveFinite(this.experimentalBasalWidthHistory.cutoffSeconds,
        "experimentalBasalWidthHistory cutoffSeconds");
    }
    if (this.experimentalBasalWidthCells !== undefined) {
      if (!Number.isSafeInteger(this.experimentalBasalWidthCells) || this.experimentalBasalWidthCells <= 0) {
        throw new Error("experimentalBasalWidthCells must be a positive safe integer");
      }
      if (this.paramSet !== "M1" || this.surfacePolicy !== "aggregate-hv-g1h1-v6") {
        throw new Error("experimentalBasalWidthCells requires M1 base metadata and aggregate-hv-g1h1-v6");
      }
      if (this.experimentalFacetDips !== undefined || this.experimentalHoleFilling !== undefined) {
        throw new Error("experimentalBasalWidthCells cannot combine with other experimental LK modes");
      }
      this.preparedAlphaHK = prepareAlphaHK(this.tempC, "M1_NO_DIP_ABLATION");
      this.basalWidthDippedPreparation = prepareAlphaHK(this.tempC, "M1");
      this.basalWidthCache = new Uint32Array(n);
    } else {
      this.preparedAlphaHK = this.experimentalFacetDips === undefined
        ? prepareAlphaHK(this.tempC, this.paramSet)
        : prepareFacetDipExperiment(this.tempC, this.experimentalFacetDips);
    }
    // Positive raw inputs are not enough: IEEE-754 conversion/derived arithmetic can still
    // collapse an accepted run (for example Number.MIN_VALUE µm -> dxM === 0, or an
    // underflow-scale pressure -> X_0 === Infinity). Validate every derived scale the
    // update actually divides or multiplies before allocating fields. The factor 6 is the
    // largest possible hex-prism face sum, (2/3)·nT + nZ with nT <= 6 and nZ <= 2.

    const { nx, ny, nz } = this.dims;
    this.a = new Uint8Array(n);
    this.f = new Float64Array(n);
    this.sigma = new Float64Array(n);
    this.wall = new Uint8Array(n);
    this.blocked = new Uint8Array(n);
    this.scratch1 = new Float64Array(n);
    this.scratch2 = new Float64Array(n);
    this.sEff = new Float64Array(n);
    this.boundaryAlphaHK = new Float64Array(n);
    this.boundarySigma = new Float64Array(n);
    this.boundarySigmaOpp = new Float64Array(n);
    this.boundarySigmaCandidate = new Float64Array(this.boundaryPixelBalance ? n : 0);
    this.inBoundary = new Uint8Array(n);
    this.nTAtt = new Uint8Array(n);
    this.nZAtt = new Uint8Array(n);

    const [ic, jc, kc] = this.center;
    const shell: number[] = [];
    if (this.domain === "hexPrism") {
      const radius = Math.min(ic, nx - 1 - ic, jc, ny - 1 - jc);
      const halfZ = Math.min(kc, nz - 1 - kc);
      this.hexRadius = radius;
      this.zHalfExtent = halfZ;
      let active = 0;
      for (let k = 0; k < nz; k++) {
        for (let j = 0; j < ny; j++) {
          for (let i = 0; i < nx; i++) {
            const x = k * nx * ny + j * nx + i;
            const dist = hexDistance(i - ic, j - jc);
            const inHex = dist <= radius && Math.abs(k - kc) <= halfZ;
            if (inHex) {
              active++;
              this.sigma[x] = this.sigmaInfinity;
              if (dist === radius || Math.abs(k - kc) === halfZ) shell.push(x);
            } else {
              this.wall[x] = 1;
              this.blocked[x] = 1;
            }
          }
        }
      }
      this.activeCellCount = active;
    } else {
      this.hexRadius = -1;
      this.zHalfExtent = -1;
      this.sigma.fill(this.sigmaInfinity);
      this.activeCellCount = n;
      const pushed = new Uint8Array(n);
      const push = (x: number): void => {
        if (pushed[x] === 0) {
          pushed[x] = 1;
          shell.push(x);
        }
      };
      for (let k = 0; k < nz; k++) {
        for (let j = 0; j < ny; j++) {
          push(k * nx * ny + j * nx);
          push(k * nx * ny + j * nx + nx - 1);
        }
        for (let i = 0; i < nx; i++) {
          push(k * nx * ny + i);
          push(k * nx * ny + (ny - 1) * nx + i);
        }
      }
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          push(j * nx + i);
          push((nz - 1) * nx * ny + j * nx + i);
        }
      }
    }
    this.dirichletCells = Int32Array.from(shell);
    this.hasClampedShell =
      this.farField === "dirichlet" || this.farField === "monopole-matched";
    // Eq. 5.30's rho_far is measured from the model's physical centre to each shell pixel.
    //
    // It is computed from the INTEGER quadratic form, not from cartesian floats. Under the
    // registered embedding (x = i + j/2, y = j*sqrt(3)/2, z = k) the squared in-plane distance
    // is exactly (di + dj/2)^2 + 3*dj^2/4 = di^2 + di*dj + dj^2, an integer that rot60
    // (di,dj) -> (-dj, di+dj) and mirror (di,dj) -> (dj,di) preserve EXACTLY. Evaluating the
    // cartesian form in float64 instead gives symmetry-equivalent shell cells radii that differ
    // by up to ~7e-15, which propagates into the clamped shell value and breaks D6h — measured,
    // and the reason this is not written the obvious way (ADR 0024, erratum). Same hazard as
    // ADR 0023: a quantity that is invariant in exact arithmetic is not automatically invariant
    // once evaluated.
    if (this.farField === "monopole-matched") {
      this.shellRadiusM = new Float64Array(this.dirichletCells.length);
      for (let position = 0; position < this.dirichletCells.length; position++) {
        const [i, j, k] = coordsOf(this.dims, this.dirichletCells[position]);
        const di = i - this.center[0];
        const dj = j - this.center[1];
        const dk = k - this.center[2];
        const squared = di * di + di * dj + dj * dj + dk * dk;
        const distance = Math.sqrt(squared) * this.dxM;
        if (!(distance > 0)) {
          throw new Error("monopole-matched far field requires every shell cell off-centre");
        }
        this.shellRadiusM[position] = distance;
      }
    } else {
      this.shellRadiusM = new Float64Array(0);
    }

    const seedRadius = options.seedRadius === undefined ? 2 : options.seedRadius;
    if (seedRadius !== null) {
      const sites = hexSeedSites(this.dims, seedRadius, options.seedThickness ?? 1, this.center);
      for (const site of sites) {
        if (this.wall[site] === 1) throw new Error("seed does not fit the active domain");
        this.attachCell(site);
      }
      this.rebuildBoundaryList();
    }
    if (options.testExtraSeedSites !== undefined) {
      for (const site of options.testExtraSeedSites) {
        if (!Number.isSafeInteger(site) || site < 0 || site >= cellCount(this.dims)) {
          throw new Error(`extra seed site must be an in-domain integer, got ${String(site)}`);
        }
        if (this.wall[site] === 1) throw new Error("extra seed site is a wall cell");
        this.attachCell(site);
      }
      this.rebuildBoundaryList();
    }
  }

  get tempC(): number {
    return this._tempC;
  }

  get tick(): number {
    return this._tick;
  }

  get sigmaInfinity(): number {
    return this._sigmaInfinity;
  }

  get vKinMS(): number {
    return this._vKinMS;
  }

  get x0M(): number {
    return this._x0M;
  }

  get mIceLedger(): number {
    return this._mIceLedger;
  }

  get maximumKineticVelocityScaleMS(): number {
    return this._maximumKineticVelocityScaleMS;
  }

  get maximumKineticFillRateScalePerSecond(): number {
    return this._maximumKineticFillRateScalePerSecond;
  }

  timelineEnvironment(): LKTimelineEnvironment {
    return { tempC: this.tempC, sigmaInfinity: this.sigmaInfinity };
  }

  /**
   * This operator's own interface-cycle phase. Read-only: it reports the guard state that
   * relaxField()/advanceSurface()/applyTimelineEnvironment() already enforce and never sets it.
   */
  cyclePhase(): LKCycleState {
    return this.cycleState;
  }

  /**
   * Decision 0065 item 4's record (WP3 protocol item 1): the three selections, the fill-CFL or
   * "not-applicable" in the event mode, the run counts, and the last update and relaxation.
   * Read-only: it reports state and never sets it.
   */
  modeRecord(): LKModeRecord {
    const record: LKModeRecord = {
      steppingMode: this.steppingMode,
      relaxationMode: this.relaxationMode,
      boundaryZeroCrossing: this.boundaryZeroCrossing,
      cflFill: this.steppingMode === "event" ? "not-applicable" : this.cflFill,
      zeroTimeTopologyUpdates: this.zeroTimeTopologyUpdateCount,
      farFieldUpdates: this.farFieldUpdateCount,
      zeroCrossingCompletions: this.zeroCrossingCompletionTotal,
      lastUpdateKind: this.lastUpdateKind,
      lastUpdateFillStepSeconds: this.lastUpdateFillStepSeconds,
      lastUpdateShellTargetDifference: this.lastUpdateShellTargetDifference,
      lastRelaxationExtrapolations: this.lastRelaxationExtrapolations,
      lastRelaxationRestarts: this.lastRelaxationRestarts,
      lastRelaxationExtrapolationMilliseconds: this.lastRelaxationExtrapolationMilliseconds,
      lastRelaxationZeroCrossingCompletionsFinalSweep: this.sweepZeroCrossingCompletions,
      lastRelaxationZeroCrossingCompletionsAllSweeps: this.relaxationZeroCrossingCompletions,
    };
    return Object.freeze(record);
  }

  /**
   * Decision 0065 item 4: no checkpoint format records a mode, so both resume exports refuse a
   * non-default selection by name, before their other checks.
   */
  private refuseOracleModesInExport(exportName: string): void {
    if (this.steppingMode !== "fill-cfl") {
      throw new Error(
        `${exportName} refuses steppingMode ${this.steppingMode}: no checkpoint format records ` +
          "a mode (decision 0065 item 4)",
      );
    }
    if (this.relaxationMode !== "plain") {
      throw new Error(
        `${exportName} refuses relaxationMode ${this.relaxationMode}: no checkpoint format ` +
          "records a mode (decision 0065 item 4)",
      );
    }
    if (this.boundaryZeroCrossing !== "throw") {
      throw new Error(
        `${exportName} refuses boundaryZeroCrossing ${this.boundaryZeroCrossing}: no checkpoint ` +
          "format records a mode (decision 0065 item 4)",
      );
    }
  }

  /** Complete completed-cycle state for the separately identified discovery runner. */
  exportDiscoveryResumeState(): DiscoveryResumeState {
    this.refuseOracleModesInExport("discovery resume export");
    if (this.cycleState !== "boundary") {
      throw new Error(`discovery resume requires cycle-boundary state (state=${this.cycleState})`);
    }
    if (this.surfacePolicy !== "aggregate-hv-g1h1-v6" || this.farField !== "monopole-matched" ||
      this.domain !== "hexPrism") throw new Error("discovery resume requires v6 monopole hexPrism");
    if (this.paramSet !== "M1" && this.paramSet !== "M1_NO_DIP_ABLATION") {
      throw new Error("discovery resume requires M1 or matched no-dip");
    }
    if (this.experimentalHoleFilling !== undefined) throw new Error("discovery resume excludes hole-filling experiments");
    if (this.testHookEverUsed) throw new Error("discovery resume rejects every solver that has ever used a test hook");
    if (this.acceptedEnvironmentEventCount > 1) throw new Error("discovery resume supports one environment event");
    let lastRelaxation: LKResumeRelaxationReportV3 | null = null;
    if (this.lastRelaxation !== null) {
      const report = this.lastRelaxation;
      if (report.residual === null || report.divergenceResidual === null || report.shellClampDiagnostic === null ||
        report.surfaceExchangeDiagnostic === null || report.smootherDriftDiagnostic === null ||
        report.minLocalSurfaceExchangeDiagnostic === null) throw new Error("discovery resume requires complete v6 diagnostics");
      lastRelaxation = {
        sweeps: report.sweeps, converged: report.converged, residual: report.residual,
        divergenceResidual: report.divergenceResidual, shellClampDiagnostic: report.shellClampDiagnostic,
        surfaceExchangeDiagnostic: report.surfaceExchangeDiagnostic, smootherDriftDiagnostic: report.smootherDriftDiagnostic,
        minLocalSurfaceExchangeDiagnostic: report.minLocalSurfaceExchangeDiagnostic,
      };
    }
    const epoch = this.mutationEpoch;
    return {
      numericEngine: "float64-cpu", resumePhase: "cycle-boundary", cycleState: "boundary",
      dims: this.dims, tick: this.tick, rngSeed: this.rngSeed, noiseEpsilon: this.noiseEpsilon,
      domain: "hexPrism", center: this.center, tempC: this.tempC, sigmaInfinity: this.sigmaInfinity,
      dxUm: this.dxUmInput, pressurePa: this.pressurePa, paramSet: this.paramSet,
      cflFill: this.cflFill, relaxTol: this.relaxTol, divTol: this.divTol,
      relaxMaxSweeps: this.relaxMaxSweeps, surfacePolicy: "aggregate-hv-g1h1-v6", farField: "monopole-matched",
      activeCellCount: this.activeCellCount, shellCellCount: this.dirichletCells.length,
      hexRadius: this.hexRadius, zHalfExtent: this.zHalfExtent, attachedCount: this.attachedCount,
      holeFillCountTotal: this.holeFillCountTotal, a: this.a, f: this.f, sigma: this.sigma,
      boundaryOrder: this.boundaryList, lastAttached: this.lastAttached, simTimeSeconds: this.simTimeSeconds,
      volumeRateM3PerS: this.volumeRateM3PerS, lastMaxFillVelocityMS: this.lastMaxFillVelocityMS,
      fillLedger: this.fillLedger, holeFillDeficit: this.holeFillDeficit,
      saturationClippedFill: this.saturationClippedFill, lastRelaxation,
      acceptedEnvironmentEventCount: this.acceptedEnvironmentEventCount,
      closedPlacedFillVaporUnits: this.closedPlacedFillVaporUnits,
      currentTemperatureSegmentStartFill: this.currentTemperatureSegmentStartFill,
      testHookEverUsed: false, experimentalFacetDips: this.experimentalFacetDips ?? null,
      experimentalBasalWidthCells: this.experimentalBasalWidthCells ?? null,
      experimentalBasalWidthHistory: this.experimentalBasalWidthHistory ?? null,
      mutationEpoch: () => {
        if (this.mutationEpoch !== epoch) throw new Error("discovery resume snapshot is stale");
        return epoch;
      },
    };
  }

  /**
   * Snapshot the protocol-independent v3 cycle-boundary state. The three main fields remain the
   * solver-owned arrays so the streaming encoder does not allocate multi-gigabyte copies. Core
   * clones the small ordered lists/report/scalars synchronously at encode start and checks the live
   * epoch after every awaited sink write.
   */
  resumeStateV3(): LKResumeStateV3 {
    this.refuseOracleModesInExport("LK resume export");
    if (this.experimentalFacetDips !== undefined || this.experimentalHoleFilling !== undefined ||
      this.experimentalBasalWidthCells !== undefined) {
      throw new Error("experimental LK modes are not represented by ordinary LK checkpoints");
    }
    if (this.cycleState !== "boundary") {
      throw new Error(
        `LK resume export requires cycle-boundary state (state=${this.cycleState})`,
      );
    }
    if (this.surfacePolicy !== "aggregate-hv-g1h1-v6") {
      throw new Error(`LK resume export requires aggregate-hv-g1h1-v6, got ${this.surfacePolicy}`);
    }
    if (this.farField !== "monopole-matched") {
      throw new Error(`LK resume export requires monopole-matched far field, got ${this.farField}`);
    }
    if (this.domain !== "hexPrism") {
      throw new Error(`LK resume export requires hexPrism domain, got ${this.domain}`);
    }
    if (this.paramSet !== "CAK" && this.paramSet !== "M1") {
      throw new Error(`LK resume export rejects production-ineligible paramSet ${this.paramSet}`);
    }
    if (this.testHookEverUsed) {
      throw new Error("LK resume export rejects every solver that has ever used a test hook");
    }
    if (this.acceptedEnvironmentEventCount !== 0) {
      throw new Error(
        `LK resume export requires constant environment; accepted events=${this.acceptedEnvironmentEventCount}`,
      );
    }
    if (
      !Object.is(this.closedPlacedFillVaporUnits, 0) ||
      !Object.is(this.currentTemperatureSegmentStartFill, 0)
    ) {
      throw new Error(
        "LK resume export requires canonical zero timeline-ledger origins",
      );
    }
    if ((this.tick === 0) !== (this.lastRelaxation === null)) {
      throw new Error("LK resume export requires an absent report exactly at tick zero");
    }
    const snapshotMutationEpoch = this.mutationEpoch;

    let lastRelaxation: LKResumeRelaxationReportV3 | null = null;
    if (this.lastRelaxation !== null) {
      const report = this.lastRelaxation;
      if (
        report.residual === null ||
        report.divergenceResidual === null ||
        report.shellClampDiagnostic === null ||
        report.surfaceExchangeDiagnostic === null ||
        report.smootherDriftDiagnostic === null ||
        report.minLocalSurfaceExchangeDiagnostic === null
      ) {
        throw new Error("LK resume export requires the complete v6 monopole relaxation report");
      }
      lastRelaxation = {
        sweeps: report.sweeps,
        converged: report.converged,
        residual: report.residual,
        divergenceResidual: report.divergenceResidual,
        shellClampDiagnostic: report.shellClampDiagnostic,
        surfaceExchangeDiagnostic: report.surfaceExchangeDiagnostic,
        smootherDriftDiagnostic: report.smootherDriftDiagnostic,
        minLocalSurfaceExchangeDiagnostic: report.minLocalSurfaceExchangeDiagnostic,
      };
    }

    return {
      numericEngine: "float64-cpu",
      resumePhase: "cycle-boundary",
      cycleState: "boundary",
      timelineMode: "none",
      dims: this.dims,
      tick: this.tick,
      rngSeed: this.rngSeed,
      noiseEpsilon: this.noiseEpsilon,
      domain: "hexPrism",
      center: this.center,
      tempC: this.tempC,
      sigmaInfinity: this.sigmaInfinity,
      dxUm: this.dxUmInput,
      pressurePa: this.pressurePa,
      paramSet: this.paramSet,
      cflFill: this.cflFill,
      relaxTol: this.relaxTol,
      divTol: this.divTol,
      relaxMaxSweeps: this.relaxMaxSweeps,
      surfacePolicy: "aggregate-hv-g1h1-v6",
      farField: "monopole-matched",
      activeCellCount: this.activeCellCount,
      shellCellCount: this.dirichletCells.length,
      hexRadius: this.hexRadius,
      zHalfExtent: this.zHalfExtent,
      attachedCount: this.attachedCount,
      holeFillCountTotal: this.holeFillCountTotal,
      a: this.a,
      f: this.f,
      sigma: this.sigma,
      boundaryOrder: this.boundaryList,
      lastAttached: this.lastAttached,
      simTimeSeconds: this.simTimeSeconds,
      volumeRateM3PerS: this.volumeRateM3PerS,
      lastMaxFillVelocityMS: this.lastMaxFillVelocityMS,
      fillLedger: this.fillLedger,
      holeFillDeficit: this.holeFillDeficit,
      saturationClippedFill: this.saturationClippedFill,
      lastRelaxation,
      acceptedEnvironmentEventCount: this.acceptedEnvironmentEventCount,
      closedPlacedFillVaporUnits: this.closedPlacedFillVaporUnits,
      currentTemperatureSegmentStartFill: this.currentTemperatureSegmentStartFill,
      testHookEverUsed: this.testHookEverUsed,
      mutationEpoch: () => {
        if (this.mutationEpoch !== snapshotMutationEpoch) {
          throw new Error(
            `LK resume snapshot is stale: mutation epoch ${snapshotMutationEpoch} -> ${this.mutationEpoch}`,
          );
        }
        return snapshotMutationEpoch;
      },
    };
  }

  /**
   * Ice-cell fill-ledger value at the start of the current constant-temperature segment. It is
   * the ledger's own segment origin, not a re-derivation from the vapor-unit total.
   */
  currentTemperatureSegmentStartFillIceCells(): number {
    return this.currentTemperatureSegmentStartFill;
  }

  private currentDerivedScales(): LKEnvironmentDerivedScales {
    return {
      cSatPerCubicMeter: cSat(this.tempC),
      vKinMS: this.vKinMS,
      x0M: this.x0M,
      mIceLedger: this.mIceLedger,
      maximumKineticVelocityScaleMS: this.maximumKineticVelocityScaleMS,
      maximumKineticFillRateScalePerSecond: this.maximumKineticFillRateScalePerSecond,
    };
  }

  /** Advance the live streaming-snapshot sentinel before an accepted state mutation begins. */
  private beginMutation(): void {
    if (!Number.isSafeInteger(this.mutationEpoch) || this.mutationEpoch >= Number.MAX_SAFE_INTEGER) {
      throw new Error("LK mutation epoch is exhausted; refuse to mutate an untrackable solver");
    }
    this.mutationEpoch++;
  }

  private placedFillVaporUnits(): number {
    return (
      this.closedPlacedFillVaporUnits +
      (this.fillLedger - this.currentTemperatureSegmentStartFill) * this.mIceLedger
    );
  }

  /**
   * Apply ADR 0011's abrupt LK environment event. All validation, derived arithmetic, and the
   * full O(domain) density transform are staged before any live control, field, cache, or
   * ledger is touched.
   */
  applyTimelineEnvironment(environment: LKTimelineEnvironment): LKEnvironmentTransitionReport {
    if (this.experimentalFacetDips !== undefined || this.experimentalHoleFilling !== undefined ||
      this.experimentalBasalWidthCells !== undefined) {
      throw new Error("experimental LK modes support constant environment only");
    }
    if (this.boundaryPixelBalance) {
      // Decision 0064 item 5: timeline events under this policy are refused until separately
      // decided. Placed before beginMutation, so a refused call changes nothing.
      throw new Error(
        `${this.surfacePolicy} supports constant environment only: timeline events under it ` +
          "need their own decision (ADR 0064)",
      );
    }
    if (this.steppingMode === "event") {
      // Decision 0065 item 1: tick triggers would change meaning when zero-time updates advance
      // the counter, and no roster needs an event. Before beginMutation, like the refusal above.
      throw new Error(
        "steppingMode event supports constant environment only: timeline events are refused " +
          "under it (decision 0065 item 1)",
      );
    }
    if (this.cycleState !== "boundary") {
      throw new Error(
        `LK timeline environment requires a completed interface-cycle boundary (state=${this.cycleState})`,
      );
    }
    this.beginMutation();
    this.cycleState = "transitioning";
    try {
      const target = snapshotTimelineEnvironment(environment);
      const beforeEnvironment = this.timelineEnvironment();
      validateTimelineSchedule({
        version: 1,
        mode: "abrupt",
        operator: "LibbrechtKinetics",
        initialEnvironment: beforeEnvironment,
        events: [
          {
            index: 0,
            operator: "LibbrechtKinetics",
            trigger: { kind: "tick", value: 0 },
            environment: target,
          },
        ],
      });

      const derivedBefore = this.currentDerivedScales();
      const derivedAfter = deriveEnvironmentScales(
        target.tempC,
        target.sigmaInfinity,
        this.pressurePa,
        this.dxM,
      );
      const temperatureChanged = !Object.is(target.tempC, this.tempC);
      const stagedPreparedAlphaHK = temperatureChanged
        ? prepareAlphaHK(target.tempC, this.paramSet)
        : this.preparedAlphaHK;
      const cSatRatioOldToNew =
        derivedBefore.cSatPerCubicMeter / derivedAfter.cSatPerCubicMeter;
      requirePositiveFinite(cSatRatioOldToNew, "temperature density ratio");

      const stagedSigma = this.sigma.slice();
      const shellMask = new Uint8Array(this.sigma.length);
      for (let position = 0; position < this.dirichletCells.length; position++) {
        shellMask[this.dirichletCells[position]] = 1;
      }
      let activeUnattachedCellCount = 0;
      let activeUnattachedShellCellCount = 0;
      let absoluteNumberDensitySumBefore = 0;
      let absoluteNumberDensitySumBeforeCompensation = 0;
      let absoluteNumberDensitySumAfter = 0;
      let absoluteNumberDensitySumAfterCompensation = 0;
      let maxCellAbsoluteNumberDensityError = 0;
      let maxCellRelativeNumberDensityError = 0;
      const addBefore = (value: number): void => {
        const sum = absoluteNumberDensitySumBefore + value;
        absoluteNumberDensitySumBeforeCompensation +=
          Math.abs(absoluteNumberDensitySumBefore) >= Math.abs(value)
            ? absoluteNumberDensitySumBefore - sum + value
            : value - sum + absoluteNumberDensitySumBefore;
        absoluteNumberDensitySumBefore = sum;
      };
      const addAfter = (value: number): void => {
        const sum = absoluteNumberDensitySumAfter + value;
        absoluteNumberDensitySumAfterCompensation +=
          Math.abs(absoluteNumberDensitySumAfter) >= Math.abs(value)
            ? absoluteNumberDensitySumAfter - sum + value
            : value - sum + absoluteNumberDensitySumAfter;
        absoluteNumberDensitySumAfter = sum;
      };

      for (let index = 0; index < this.sigma.length; index++) {
        if (this.a[index] === 1 || this.wall[index] === 1) continue;
        const sigmaOld = this.sigma[index];
        if (!Number.isFinite(sigmaOld) || sigmaOld < -1) {
          throw new Error(
            `active LK sigma[${index}] must be finite and >= -1 before a temperature event`,
          );
        }
        activeUnattachedCellCount++;
        if (shellMask[index] === 1) activeUnattachedShellCellCount++;
        const densityBefore = (1 + sigmaOld) * derivedBefore.cSatPerCubicMeter;
        const sigmaNew = temperatureChanged
          ? (1 + sigmaOld) * derivedBefore.cSatPerCubicMeter /
              derivedAfter.cSatPerCubicMeter -
            1
          : sigmaOld;
        if (!Number.isFinite(sigmaNew) || sigmaNew < -1) {
          throw new Error(`density transform produced a nonphysical sigma at cell ${index}`);
        }
        stagedSigma[index] = sigmaNew;
        const densityAfter = (1 + sigmaNew) * derivedAfter.cSatPerCubicMeter;
        if (!Number.isFinite(densityBefore) || !Number.isFinite(densityAfter)) {
          throw new Error(`density transform overflowed at active cell ${index}`);
        }
        addBefore(densityBefore);
        addAfter(densityAfter);
        const absoluteError = Math.abs(densityAfter - densityBefore);
        const relativeError = absoluteError / Math.max(Math.abs(densityBefore), 1e-300);
        if (absoluteError > maxCellAbsoluteNumberDensityError) {
          maxCellAbsoluteNumberDensityError = absoluteError;
        }
        if (relativeError > maxCellRelativeNumberDensityError) {
          maxCellRelativeNumberDensityError = relativeError;
        }
      }
      absoluteNumberDensitySumBefore += absoluteNumberDensitySumBeforeCompensation;
      absoluteNumberDensitySumAfter += absoluteNumberDensitySumAfterCompensation;
      if (
        !Number.isFinite(absoluteNumberDensitySumBefore) ||
        !Number.isFinite(absoluteNumberDensitySumAfter) ||
        !Number.isFinite(maxCellAbsoluteNumberDensityError) ||
        !Number.isFinite(maxCellRelativeNumberDensityError)
      ) {
        throw new Error("density-transform diagnostics must remain finite");
      }

      const transformedCellCount = temperatureChanged ? activeUnattachedCellCount : 0;
      const transformedDirichletShellCellCount =
        temperatureChanged && this.hasClampedShell
          ? activeUnattachedShellCellCount
          : 0;
      const report: LKEnvironmentTransitionReport = {
        operator: "LibbrechtKinetics",
        boundary: {
          phase: "completedCycleBoundary",
          completedCycles: this.tick,
          tick: this.tick,
          simTimeSeconds: this.simTimeSeconds,
        },
        beforeEnvironment,
        afterEnvironment: {
          tempC: target.tempC,
          sigmaInfinity: target.sigmaInfinity,
        },
        densityTransform: {
          temperatureChanged,
          cSatRatioOldToNew,
          activeUnattachedCellCount,
          transformedCellCount,
          transformedInteriorCellCount:
            transformedCellCount - transformedDirichletShellCellCount,
          transformedDirichletShellCellCount,
          absoluteNumberDensitySumBefore,
          absoluteNumberDensitySumAfter,
          maxCellAbsoluteNumberDensityError,
          maxCellRelativeNumberDensityError,
        },
        reservoir: {
          farField: this.farField,
          activeUnattachedShellCellCount,
          shellReclampPending: this.hasClampedShell,
          shellClampTargetBefore: this.sigmaInfinity,
          shellClampTargetAfter: target.sigmaInfinity,
        },
        derivedBefore,
        derivedAfter,
      };

      const stagedClosedPlacedFillVaporUnits = temperatureChanged
        ? this.placedFillVaporUnits()
        : this.closedPlacedFillVaporUnits;
      const stagedTemperatureSegmentStartFill = temperatureChanged
        ? this.fillLedger
        : this.currentTemperatureSegmentStartFill;

      // Commit block: no operation below can reject. The event itself advances no physical time
      // and changes no topology/fill/ledger state. The ordinary next relaxation reclamps the
      // transformed Dirichlet shell to its newly explicit reservoir target.
      this.sigma.set(stagedSigma);
      this._tempC = target.tempC;
      this._sigmaInfinity = target.sigmaInfinity;
      this._vKinMS = derivedAfter.vKinMS;
      this._x0M = derivedAfter.x0M;
      this._mIceLedger = derivedAfter.mIceLedger;
      this._maximumKineticVelocityScaleMS = derivedAfter.maximumKineticVelocityScaleMS;
      this._maximumKineticFillRateScalePerSecond =
        derivedAfter.maximumKineticFillRateScalePerSecond;
      this.preparedAlphaHK = stagedPreparedAlphaHK;
      this.closedPlacedFillVaporUnits = stagedClosedPlacedFillVaporUnits;
      this.currentTemperatureSegmentStartFill = stagedTemperatureSegmentStartFill;
      this.sEff.fill(0);
      this.boundaryAlphaHK.fill(0);
      this.boundarySigma.fill(0);
      this.boundarySigmaOpp.fill(0);
      this.boundarySigmaCandidate.fill(0);
      this.lastRelaxation = null;
      this.lastMaxFillVelocityMS = 0;
      // ADR 0024's monopole shell is set from the LAST completed interface update's dV/dt. Every
      // other per-step quantity derived from that update is cleared above, and leaving this one
      // behind would carry a growth rate measured under the OLD environment into the first
      // relaxation under the new one — a stale correction at exactly the step where the
      // environment changed. Zeroing it reproduces the run-start behaviour ADR 0024 already
      // registers as correct: the shell sits at exactly `sigma_infinity` until growth has been
      // measured, because the monopole correction cannot be known before any growth exists.
      //
      // No registered run reaches this line: timeline events are Phase 4, which ran reflecting
      // and fixed-σ Dirichlet, and Phase 6 registers monopole-matched with no timeline events.
      // The combination is unexercised rather than impossible, which is why it is fixed here
      // rather than left to be discovered by the first run that combines them.
      this.volumeRateM3PerS = 0;
      this.acceptedEnvironmentEventCount++;
      this.cycleState = "boundary";
      return report;
    } catch (error) {
      this.cycleState = "boundary";
      throw error;
    }
  }

  private forEachNeighbor(
    i: number,
    j: number,
    k: number,
    fn: (index: number, isZ: boolean) => void,
  ): void {
    const { nx, ny, nz } = this.dims;
    const plane = nx * ny;
    const base = k * plane + j * nx + i;
    if (i + 1 < nx) fn(base + 1, false);
    if (i - 1 >= 0) fn(base - 1, false);
    if (j + 1 < ny) fn(base + nx, false);
    if (j - 1 >= 0) fn(base - nx, false);
    if (i + 1 < nx && j - 1 >= 0) fn(base + 1 - nx, false);
    if (i - 1 >= 0 && j + 1 < ny) fn(base - 1 + nx, false);
    if (k + 1 < nz) fn(base + plane, true);
    if (k - 1 >= 0) fn(base - plane, true);
  }

  private attachCell(index: number): void {
    if (this.a[index] === 1) return;
    if (this.basalWidthCache !== undefined) this.basalWidthCacheDirty = true;
    this.a[index] = 1;
    this.blocked[index] = 1;
    this.f[index] = 1;
    this.sigma[index] = 0;
    this.attachedCount++;

    const { nx, ny } = this.dims;
    const plane = nx * ny;
    const i = index % nx;
    const j = ((index % plane) - i) / nx;
    const k = (index - j * nx - i) / plane;
    if (i < this.iMin) this.iMin = i;
    if (i > this.iMax) this.iMax = i;
    if (j < this.jMin) this.jMin = j;
    if (j > this.jMax) this.jMax = j;
    if (k < this.kMin) this.kMin = k;
    if (k > this.kMax) this.kMax = k;

    this.forEachNeighbor(i, j, k, (nIndex, isZ) => {
      if (isZ) this.nZAtt[nIndex]++;
      else this.nTAtt[nIndex]++;
      if (this.blocked[nIndex] === 0 && this.inBoundary[nIndex] === 0) {
        this.inBoundary[nIndex] = 1;
        this.boundaryList.push(nIndex);
      }
    });
  }

  private rebuildBoundaryList(): void {
    this.boundaryList = this.boundaryList.filter((index) => {
      if (this.a[index] === 1) {
        this.inBoundary[index] = 0;
        return false;
      }
      return true;
    });
  }

  facetClassOf(index: number): FacetClass {
    return classifyFacet(this.nTAtt[index], this.nZAtt[index], this.surfacePolicy);
  }

  /** Inclusive same-height exposed-support chords, never sampled from fill or vapor. */
  private exposedBasalSupportWidth(support: number, outwardSign: number): number {
    const { nx, ny, nz } = this.dims;
    const plane = nx * ny;
    const [i, j, k] = coordsOf(this.dims, support);
    const outwardK = k + outwardSign;
    const exposed = (ii: number, jj: number): boolean => {
      if (ii < 0 || ii >= nx || jj < 0 || jj >= ny || outwardK < 0 || outwardK >= nz) return false;
      const site = k * plane + jj * nx + ii;
      const outward = site + outwardSign * plane;
      return this.a[site] === 1 && this.wall[outward] === 0 && this.a[outward] === 0;
    };
    let minimum = Infinity;
    for (const [di, dj] of [[1, 0], [0, 1], [1, -1]]) {
      let chord = 1;
      for (const sign of [-1, 1]) {
        for (let step = 1; exposed(i + sign * step * di, j + sign * step * dj); step++) chord++;
      }
      minimum = Math.min(minimum, chord);
    }
    return minimum;
  }

  /** Run once after geometry changes, outside every nonlinear Robin/smoother iteration. */
  private refreshBasalWidthCache(): void {
    const widths = this.basalWidthCache;
    if (widths === undefined || !this.basalWidthCacheDirty) return;
    const plane = this.dims.nx * this.dims.ny;
    for (const index of this.boundaryList) {
      if (this.nTAtt[index] !== 0 || this.nZAtt[index] === 0) continue;
      let minimum = Infinity;
      for (const sign of [-1, 1]) {
        const support = index - sign * plane;
        if (support >= 0 && support < this.a.length && this.a[support] === 1) {
          minimum = Math.min(minimum, this.exposedBasalSupportWidth(support, sign));
        }
      }
      widths[index] = minimum;
    }
    this.basalWidthCacheDirty = false;
  }

  /**
   * alphaHK of a boundary cell given sigma_surf. Noise is folded in here so the boundary
   * condition and interface update see the same deterministic coefficient for this tick.
   */
  private cellAlphaHK(index: number, sigmaSurf: number): number {
    const facet = this.facetClassOf(index);
    const prepared = facet === "basal" && this.experimentalBasalWidthCells !== undefined &&
      this.basalWidthUpdateActive && this.basalWidthCache![index] <= this.experimentalBasalWidthCells
      ? this.basalWidthDippedPreparation! : this.preparedAlphaHK;
    let a =
      this.testAlphaOverride !== undefined
        ? this.testAlphaOverride(facet, this.tempC, sigmaSurf)
        : alphaHKFromPrepared(facet, sigmaSurf, prepared);
    if (this.noiseEpsilon > 0) {
      a *=
        1 - this.noiseEpsilon * randomBit(this.rngSeed, index, this.tick, STREAM_NOISE_ALPHA_HK);
    }
    if (!Number.isFinite(a) || a < 0 || a > 1) {
      throw new Error(`alphaHK must be finite and in [0, 1] (cell ${index}, got ${String(a)})`);
    }
    return a;
  }

  /**
   * Legacy-v3-only self-consistent surface values at a boundary cell (§4.4's preserved
   * executed-policy block). The legacy discrete Robin substitution implies a surface value
   * sigma_face = sigma_cell/(1+s) one half-step below the cell sample, and BOTH the vapor
   * sink and the Hertz-Knudsen growth must use that same sigma_face — the first
   * implementation grew at the cell value while absorbing at the face value, overdriving
   * growth by O(dx/X_0) (a factor ~1.6-2.4 at the gate's dx/X_0 = 2.45). alphaHK depends on
   * sigma_face, so the pair is solved by damped fixed-point iteration: g(sf) =
   * sigma_cell/(1 + alphaHK(sf)·dx/X_0) is monotone decreasing in sf, and the damped
   * iterate converges; 60 iterations or 1e-13 relative, deterministic, order-free.
   */
  private solveFace(index: number, sigmaCellRaw: number): {
    alphaHKFace: number;
    sEff: number;
    sigmaFace: number;
  } {
    if (!Number.isFinite(sigmaCellRaw)) {
      throw new Error(`solveFace requires finite sigma (cell ${index}, got ${String(sigmaCellRaw)})`);
    }
    const sigmaCell = Math.max(sigmaCellRaw, 0);
    const ratio = this.dxM / this.x0M;
    if (sigmaCell === 0) {
      const a0 = this.cellAlphaHK(index, 0);
      const s0 = a0 * ratio;
      return { alphaHKFace: a0, sEff: s0 / (1 + s0), sigmaFace: 0 };
    }
    let sf = sigmaCell;
    for (let it = 0; it < 60; it++) {
      const a = this.cellAlphaHK(index, sf);
      const next = sigmaCell / (1 + a * ratio);
      if (Math.abs(next - sf) <= 1e-13 * sigmaCell) {
        sf = next;
        break;
      }
      sf = 0.5 * (sf + next);
    }
    const alphaHKFace = this.cellAlphaHK(index, sf);
    const s = alphaHKFace * ratio;
    const sigmaFace = sigmaCell / (1 + s);
    // Verify the nonlinear residual instead of trusting the iteration count (round-3
    // review): a fixed point that did not actually converge is a silent physics error.
    if (Math.abs(sigmaFace - sf) > 1e-9 * sigmaCell) {
      throw new Error(
        `solveFace did not converge (cell ${index}: sigma_face ${sigmaFace} vs iterate ${sf})`,
      );
    }
    return { alphaHKFace, sEff: s / (1 + s), sigmaFace };
  }

  /**
   * Eq. 5.35 opposing-vapor mean for aggregate-hv-g1h1-v4/v5/v6. Each attached direction
   * nominates the cell in the opposite direction; only active unattached vapor cells enter
   * the mask. The primary [01]/[20] facets therefore have exactly H+V samples.
   *
   * The operands are gathered in a fixed lattice-direction order (+i, -i, +j, -j, +i-j,
   * -i+j, +k, -k), and rot60 permutes those positions by the cycle (1 3 6 2 4 5), which is
   * not order-preserving. Float64 addition is not associative, so summing in gather order
   * makes this value differ by ~1 ulp between symmetry-equivalent cells once three or more
   * operands are present — the D6h defect ADR 0023 records. V6 sums in ascending value order
   * instead, which depends only on the operand multiset and is therefore equivariant; v4/v5
   * keep the gather-order sum verbatim so their executed evidence stays reproducible.
   */
  private opposingSigma(index: number, input: Float64Array): number {
    const { nx, ny, nz } = this.dims;
    const plane = nx * ny;
    const i = index % nx;
    const inPlane = index % plane;
    const j = (inPlane - i) / nx;
    const k = (index - inPlane) / plane;
    const operands = this.canonicalOpposingOrder ? this.opposingOperands : null;
    let sum = 0;
    let count = 0;
    // DOCUMENTED BEHAVIOUR, deliberately not changed: a direction contributes only when BOTH
    // the attached neighbour and the cell opposite it are usable — in-domain (the index guards
    // below) and not blocked (outside the hexPrism active domain). An attached direction whose
    // opposite is unusable is therefore DROPPED from the mean rather than substituted, which
    // lowers `count` and reweights the remaining operands.
    //
    // Reaching it requires a boundary cell adjacent to the domain wall or the hexPrism margin,
    // i.e. a crystal that has grown into the boundary — which the 65% domain-contact guard
    // already flags invalid, and charter §3.1 keeps out of validation results. So it is
    // unreachable in any run whose evidence counts, and every registered Phase 6 run measures at
    // extent 21 in a 48³ domain, far inside it.
    //
    // It is documented rather than repaired because any substitution rule (mirror the near
    // value, use `sigma_infinity`, skip the cell entirely) would change the boundary operator
    // and therefore every executed Phase 2b/4/5 checkpoint. That is ADR-level, and it would be
    // spending a re-derivation of accepted evidence on a branch no valid run takes.
    const include = (attached: number, opposite: number): void => {
      if (this.a[attached] === 1 && this.blocked[opposite] === 0) {
        if (operands !== null) operands[count] = input[opposite];
        else sum += input[opposite];
        count++;
      }
    };
    if (i + 1 < nx && i - 1 >= 0) include(index + 1, index - 1);
    if (i - 1 >= 0 && i + 1 < nx) include(index - 1, index + 1);
    if (j + 1 < ny && j - 1 >= 0) include(index + nx, index - nx);
    if (j - 1 >= 0 && j + 1 < ny) include(index - nx, index + nx);
    if (i + 1 < nx && j - 1 >= 0 && i - 1 >= 0 && j + 1 < ny) {
      include(index + 1 - nx, index - 1 + nx);
    }
    if (i - 1 >= 0 && j + 1 < ny && i + 1 < nx && j - 1 >= 0) {
      include(index - 1 + nx, index + 1 - nx);
    }
    if (k + 1 < nz && k - 1 >= 0) include(index + plane, index - plane);
    if (k - 1 >= 0 && k + 1 < nz) include(index - plane, index + plane);
    if (count === 0) return 0;
    if (operands !== null) {
      // Insertion sort over at most 8 operands: the same multiset always sums in the same
      // order, so the result is a function of the multiset alone. Matches the ascending-order
      // rule the in-plane smoother already applies to its three pair sums.
      for (let m = 1; m < count; m++) {
        const value = operands[m];
        let n = m - 1;
        while (n >= 0 && operands[n] > value) {
          operands[n + 1] = operands[n];
          n--;
        }
        operands[n + 1] = value;
      }
      for (let m = 0; m < count; m++) sum += operands[m];
    }
    return sum / count;
  }

  /** Self-consistent monograph Eq. 5.34 boundary value, with aggregate-v4/v5/v6 G_b = 1. */
  private solveAggregateBoundary(index: number, input: Float64Array): {
    alphaHKBoundary: number;
    sigmaBoundary: number;
    sigmaOpp: number;
  } {
    const sigmaOppRaw = this.opposingSigma(index, input);
    if (!Number.isFinite(sigmaOppRaw)) {
      throw new Error(
        `aggregate boundary solve requires finite sigma_opp (cell ${index}, got ${String(sigmaOppRaw)})`,
      );
    }
    const sigmaOpp = sigmaOppRaw;
    if (sigmaOpp <= 0) {
      // ADR 0011: a density-conserving temperature event may truthfully produce
      // subsaturation. Preserve that potential exactly; the no-sublimation production law
      // has zero attachment coefficient and therefore zero kinetic demand here.
      return {
        alphaHKBoundary: 0,
        sigmaBoundary: sigmaOpp,
        sigmaOpp,
      };
    }
    const ratio = this.dxM / this.x0M; // G_b = 1 under aggregate-hv-g1h1-v4/v5/v6
    const iterationTolerance = Math.max(1e-13 * sigmaOpp, Number.MIN_VALUE);
    let sigmaBoundary = sigmaOpp;
    for (let iteration = 0; iteration < 60; iteration++) {
      const coefficient = this.cellAlphaHK(index, sigmaBoundary);
      const next = sigmaOpp / (1 + coefficient * ratio);
      if (Math.abs(next - sigmaBoundary) <= iterationTolerance) {
        sigmaBoundary = next;
        break;
      }
      sigmaBoundary = 0.5 * (sigmaBoundary + next);
    }
    const alphaHKBoundary = this.cellAlphaHK(index, sigmaBoundary);
    const solved = sigmaOpp / (1 + alphaHKBoundary * ratio);
    const residualTolerance = Math.max(1e-9 * sigmaOpp, Number.MIN_VALUE);
    if (Math.abs(solved - sigmaBoundary) > residualTolerance) {
      if (this.boundaryZeroCrossing === "complete" && sigmaBoundary === 0 && sigmaOpp > 0) {
        // Decision 0065 item 8, opt-in and v6 only, reached only where the solve above fails:
        // its accepted iterate is exactly 0 for a positive input. Test the candidate
        // Number.MIN_VALUE with the unchanged residual tolerance; when it passes, return the
        // coefficient there and the map's value, the existing convention, and count it.
        const candidateCoefficient = this.cellAlphaHK(index, Number.MIN_VALUE);
        const candidateMap = sigmaOpp / (1 + candidateCoefficient * ratio);
        if (Math.abs(candidateMap - Number.MIN_VALUE) <= residualTolerance) {
          this.sweepZeroCrossingCompletions++;
          this.relaxationZeroCrossingCompletions++;
          return { alphaHKBoundary: candidateCoefficient, sigmaBoundary: candidateMap, sigmaOpp };
        }
      }
      throw new Error(
        `aggregate boundary solve did not converge (cell ${index}: sigma_b ${solved} vs iterate ${sigmaBoundary})`,
      );
    }
    return { alphaHKBoundary, sigmaBoundary: solved, sigmaOpp };
  }

  /**
   * balance-hv-facet-v7 boundary value (decision 0064 item 2): the pixel's own post-smoother
   * candidate less its kinetic sink over the facet area A_b,
   *
   *   sigma_b = sigma_cand / (1 + (3/14) * A_b * alphaHK(class, sigma_b) * dx/X_0).
   *
   * 3/14 is the diffusion number of one smoother sweep, D*tau/dx^2, the weight of a vertical
   * bond; a pixel that stands for A_b basal faces then loses (3/14)*A_b*alphaHK*(dx/X_0)*sigma_b
   * of its value per sweep to the surface condition X_0*(d sigma/dn) = alphaHK*sigma_surf. The
   * sink is taken at the new value, which is this division. The returned pair therefore satisfies
   * sigma_cand - sigma_b = (3/14)*(dx/X_0)*A_b*alphaHK*sigma_b to rounding of the candidate: the
   * vapor the pixel gives up is its kinetic demand in the same units.
   *
   * It mirrors solveAggregateBoundary on purpose: the same finite check, the same zero coefficient
   * with the value kept (never clamped) at or below zero, the same damped fixed point, tolerances
   * and failure. It reads no other cell, so it has no operand order to keep D6h-equivariant. The
   * ratio is recomputed on every call, as there, and the coefficient stays the bare alphaHK.
   */
  private solveBalanceBoundary(index: number, sigmaCandidate: number): {
    alphaHKBoundary: number;
    sigmaBoundary: number;
  } {
    if (!Number.isFinite(sigmaCandidate)) {
      throw new Error(
        `balance boundary solve requires a finite candidate (cell ${index}, got ${String(sigmaCandidate)})`,
      );
    }
    if (sigmaCandidate <= 0) {
      // As under the aggregate policies: a subsaturated potential is preserved exactly and has
      // zero kinetic demand. The coefficient function is not consulted, so a test override that
      // returns a positive constant at a negative argument cannot add vapor here.
      return { alphaHKBoundary: 0, sigmaBoundary: sigmaCandidate };
    }
    const sinkRatio =
      (3 / 14) * balanceFacetArea(this.nTAtt[index], this.nZAtt[index]) * (this.dxM / this.x0M);
    const iterationTolerance = Math.max(1e-13 * sigmaCandidate, Number.MIN_VALUE);
    let sigmaBoundary = sigmaCandidate;
    for (let iteration = 0; iteration < 60; iteration++) {
      const coefficient = this.cellAlphaHK(index, sigmaBoundary);
      const next = sigmaCandidate / (1 + coefficient * sinkRatio);
      if (Math.abs(next - sigmaBoundary) <= iterationTolerance) {
        sigmaBoundary = next;
        break;
      }
      sigmaBoundary = 0.5 * (sigmaBoundary + next);
    }
    const alphaHKBoundary = this.cellAlphaHK(index, sigmaBoundary);
    const solved = sigmaCandidate / (1 + alphaHKBoundary * sinkRatio);
    const residualTolerance = Math.max(1e-9 * sigmaCandidate, Number.MIN_VALUE);
    if (Math.abs(solved - sigmaBoundary) > residualTolerance) {
      throw new Error(
        `balance boundary solve did not converge (cell ${index}: sigma_b ${solved} vs iterate ${sigmaBoundary})`,
      );
    }
    return { alphaHKBoundary, sigmaBoundary: solved };
  }

  /** Legacy-v3 only: recompute the Robin factor from the current field (Picard). */
  private updateSEff(input: Float64Array): void {
    for (const x of this.boundaryList) {
      this.sEff[x] = this.solveFace(x, input[x]).sEff;
    }
  }

  /**
   * One Jacobi sweep of the §4.4 relaxation: the 2a kernel (canonical pair summation) with
   * the Robin substitution at attached faces (wall faces still reflect), then the Dirichlet
   * clamp. Returns [maxAbsChange, injection, absorption] for convergence and the divergence
   * identity. Reads `src`, writes `dst`.
   */
  private sweepLegacy(
    src: Float64Array,
    dst: Float64Array,
  ): [number, number, number, null] {
    const { nx, ny, nz } = this.dims;
    const plane = nx * ny;
    const blocked = this.blocked;
    const wall = this.wall;
    const a = this.a;
    const out1 = this.scratch1;
    this.updateSEff(src);
    const sEff = this.sEff;
    let absorption = 0;

    // (1a) in-plane, reflecting at walls/faces, Robin at attached faces.
    for (let k = 0; k < nz; k++) {
      const kBase = k * plane;
      for (let j = 0; j < ny; j++) {
        const row = kBase + j * nx;
        for (let i = 0; i < nx; i++) {
          const x = row + i;
          if (blocked[x] === 1) {
            out1[x] = 0;
            continue;
          }
          const own = src[x];
          const robin = own * (1 - sEff[x]);
          const absorbShare = (own - robin) / 7;
          // Inlined per direction (round-3: a closure per cell per sweep dominated the 96^3
          // wall time). Semantics identical: domain face / wall -> reflect (own); free ->
          // neighbor value; attached face -> Robin value, absorption accounted.
          let east: number, west: number, ne: number, sw: number, se: number, nw: number;
          let nIdx: number;
          if (i + 1 >= nx) east = own;
          else if (blocked[(nIdx = x + 1)] === 0) east = src[nIdx];
          else if (wall[nIdx] === 1) east = own;
          else { absorption += absorbShare; east = robin; }
          if (i - 1 < 0) west = own;
          else if (blocked[(nIdx = x - 1)] === 0) west = src[nIdx];
          else if (wall[nIdx] === 1) west = own;
          else { absorption += absorbShare; west = robin; }
          if (j + 1 >= ny) ne = own;
          else if (blocked[(nIdx = x + nx)] === 0) ne = src[nIdx];
          else if (wall[nIdx] === 1) ne = own;
          else { absorption += absorbShare; ne = robin; }
          if (j - 1 < 0) sw = own;
          else if (blocked[(nIdx = x - nx)] === 0) sw = src[nIdx];
          else if (wall[nIdx] === 1) sw = own;
          else { absorption += absorbShare; sw = robin; }
          if (i + 1 >= nx || j - 1 < 0) se = own;
          else if (blocked[(nIdx = x + 1 - nx)] === 0) se = src[nIdx];
          else if (wall[nIdx] === 1) se = own;
          else { absorption += absorbShare; se = robin; }
          if (i - 1 < 0 || j + 1 >= ny) nw = own;
          else if (blocked[(nIdx = x - 1 + nx)] === 0) nw = src[nIdx];
          else if (wall[nIdx] === 1) nw = own;
          else { absorption += absorbShare; nw = robin; }
          const p1 = east + west;
          const p2 = ne + sw;
          const p3 = se + nw;
          let lo: number, mid: number, hi: number;
          if (p1 <= p2) {
            if (p2 <= p3) {
              lo = p1; mid = p2; hi = p3;
            } else if (p1 <= p3) {
              lo = p1; mid = p3; hi = p2;
            } else {
              lo = p3; mid = p1; hi = p2;
            }
          } else if (p1 <= p3) {
            lo = p2; mid = p1; hi = p3;
          } else if (p2 <= p3) {
            lo = p2; mid = p3; hi = p1;
          } else {
            lo = p3; mid = p2; hi = p1;
          }
          out1[x] = (((own + lo) + mid) + hi) / 7;
        }
      }
    }

    // (1b) vertical, same substitution rules. NOTE: the Robin factor here uses the SAME
    // s_eff (from the pre-sweep field), applied to the (1a) output — first-order consistent.
    let maxAbs = 0;
    for (let k = 0; k < nz; k++) {
      const kBase = k * plane;
      const hasUp = k + 1 < nz;
      const hasDown = k - 1 >= 0;
      for (let p = 0; p < plane; p++) {
        const x = kBase + p;
        if (blocked[x] === 1) {
          dst[x] = 0;
          continue;
        }
        const own = out1[x];
        const robin = own * (1 - sEff[x]);
        let up: number;
        if (!hasUp) up = own;
        else if (blocked[x + plane] === 0) up = out1[x + plane];
        else if (wall[x + plane] === 1) up = own;
        else {
          absorption += (3 / 14) * (own - robin);
          up = robin;
        }
        let down: number;
        if (!hasDown) down = own;
        else if (blocked[x - plane] === 0) down = out1[x - plane];
        else if (wall[x - plane] === 1) down = own;
        else {
          absorption += (3 / 14) * (own - robin);
          down = robin;
        }
        dst[x] = (4 / 7) * own + (3 / 14) * (up + down);
      }
    }

    // Dirichlet clamp at the far-field shell (skipped in the reflecting diagnostic mode).
    let injection = 0;
    if (this.hasClampedShell) {
      const target = this.sigmaInfinity;
      for (let c = 0; c < this.dirichletCells.length; c++) {
        const x = this.dirichletCells[c];
        if (blocked[x] === 1) continue;
        injection += target - dst[x];
        dst[x] = target;
      }
    }

    const n = plane * nz;
    for (let x = 0; x < n; x++) {
      if (a[x] === 0 && wall[x] === 0) {
        const change = Math.abs(dst[x] - src[x]);
        if (change > maxAbs) maxAbs = change;
      }
    }
    return [maxAbs, injection, absorption, null];
  }

  /**
   * Aggregate-v4/v5/v6 sweep. The interior pass is the Phase 2a reflecting kernel. Boundary pixels
   * are then replaced by Eq. 5.34, and the signed replacement total is the numerical surface
   * exchange used only by the divergence diagnostic. Local exchange may be negative.
   *
   * balance-hv-facet-v7 (decision 0064) runs this same sweep and differs only in the boundary
   * replacement: each pixel is solved from its own candidate by solveBalanceBoundary. Smoother,
   * drift meter, shell clamp, residual and the returned tuple are shared and unchanged.
   */
  private sweepAggregate(
    src: Float64Array,
    dst: Float64Array,
  ): [number, number, number, number, number | null, number | null] {
    const { nx, ny, nz } = this.dims;
    const plane = nx * ny;
    const blocked = this.blocked;
    const wall = this.wall;
    const attached = this.a;
    const out1 = this.scratch1;
    const smootherDrift =
      metersSmootherDrift(this.surfacePolicy) ? new BlockCompensatedSum() : null;
    let maxAbsSweepInput = 0;

    // In-plane reflecting pass, with the exact canonical pair summation used by the oracle.
    for (let k = 0; k < nz; k++) {
      const kBase = k * plane;
      for (let j = 0; j < ny; j++) {
        const row = kBase + j * nx;
        for (let i = 0; i < nx; i++) {
          const x = row + i;
          if (blocked[x] === 1) {
            out1[x] = 0;
            continue;
          }
          const own = src[x];
          let east: number, west: number, ne: number, sw: number, se: number, nw: number;
          let neighbor: number;
          if (i + 1 >= nx) east = own;
          else if (blocked[(neighbor = x + 1)] === 0) east = src[neighbor];
          else east = own;
          if (i - 1 < 0) west = own;
          else if (blocked[(neighbor = x - 1)] === 0) west = src[neighbor];
          else west = own;
          if (j + 1 >= ny) ne = own;
          else if (blocked[(neighbor = x + nx)] === 0) ne = src[neighbor];
          else ne = own;
          if (j - 1 < 0) sw = own;
          else if (blocked[(neighbor = x - nx)] === 0) sw = src[neighbor];
          else sw = own;
          if (i + 1 >= nx || j - 1 < 0) se = own;
          else if (blocked[(neighbor = x + 1 - nx)] === 0) se = src[neighbor];
          else se = own;
          if (i - 1 < 0 || j + 1 >= ny) nw = own;
          else if (blocked[(neighbor = x - 1 + nx)] === 0) nw = src[neighbor];
          else nw = own;
          const p1 = east + west;
          const p2 = ne + sw;
          const p3 = se + nw;
          let lo: number, mid: number, hi: number;
          if (p1 <= p2) {
            if (p2 <= p3) {
              lo = p1;
              mid = p2;
              hi = p3;
            } else if (p1 <= p3) {
              lo = p1;
              mid = p3;
              hi = p2;
            } else {
              lo = p3;
              mid = p1;
              hi = p2;
            }
          } else if (p1 <= p3) {
            lo = p2;
            mid = p1;
            hi = p3;
          } else if (p2 <= p3) {
            lo = p2;
            mid = p3;
            hi = p1;
          } else {
            lo = p3;
            mid = p2;
            hi = p1;
          }
          out1[x] = (((own + lo) + mid) + hi) / 7;
        }
      }
    }

    // Vertical reflecting pass.
    for (let k = 0; k < nz; k++) {
      const kBase = k * plane;
      const hasUp = k + 1 < nz;
      const hasDown = k - 1 >= 0;
      for (let p = 0; p < plane; p++) {
        const x = kBase + p;
        if (blocked[x] === 1) {
          dst[x] = 0;
          continue;
        }
        if (smootherDrift !== null) {
          const magnitude = Math.abs(src[x]);
          if (magnitude > maxAbsSweepInput) maxAbsSweepInput = magnitude;
        }
        const own = out1[x];
        const up = hasUp && blocked[x + plane] === 0 ? out1[x + plane] : own;
        const down = hasDown && blocked[x - plane] === 0 ? out1[x - plane] : own;
        const candidate = (4 / 7) * own + (3 / 14) * (up + down);
        dst[x] = candidate;
        if (smootherDrift !== null) smootherDrift.add(candidate - src[x]);
      }
    }

    // Aggregate nonlinear boundary solve from ONE immutable post-smoother candidate. Do not
    // read src here: decision 0009's registered order is smoother -> boundary replacement ->
    // clamp. Do not replace dst in this loop either: an opposing pixel may itself be a
    // boundary pixel, so in-place replacement would make the answer boundary-list-order
    // dependent (a hidden Gauss-Seidel/D6h defect).
    let surfaceExchange = 0;
    let minLocalSurfaceExchange = Infinity;
    if (this.boundaryPixelBalance) {
      // Decision 0064. Each pixel is solved from its OWN candidate and reads no other cell, so
      // there is no neighbourhood reduction here and the order of this loop cannot matter to the
      // field. The local exchange is the pixel's kinetic sink for this sweep, metered by the same
      // subtraction the divergence identity uses under the aggregate policies; it is not negative
      // for a positive candidate. dst is still written only in the second loop below.
      for (const x of this.boundaryList) {
        const candidate = dst[x];
        const boundary = this.solveBalanceBoundary(x, candidate);
        const localExchange = candidate - boundary.sigmaBoundary;
        surfaceExchange += localExchange;
        if (localExchange < minLocalSurfaceExchange) minLocalSurfaceExchange = localExchange;
        this.boundaryAlphaHK[x] = boundary.alphaHKBoundary;
        this.boundarySigma[x] = boundary.sigmaBoundary;
        this.boundarySigmaCandidate[x] = candidate;
      }
    } else {
      // Decision 0065 item 8 counts completions per sweep, and only under its opt-in.
      if (this.boundaryZeroCrossing === "complete") this.sweepZeroCrossingCompletions = 0;
      for (const x of this.boundaryList) {
        const boundary = this.solveAggregateBoundary(x, dst);
        const localExchange = dst[x] - boundary.sigmaBoundary;
        surfaceExchange += localExchange;
        if (localExchange < minLocalSurfaceExchange) minLocalSurfaceExchange = localExchange;
        this.boundaryAlphaHK[x] = boundary.alphaHKBoundary;
        this.boundarySigma[x] = boundary.sigmaBoundary;
        this.boundarySigmaOpp[x] = boundary.sigmaOpp;
      }
    }
    for (const x of this.boundaryList) dst[x] = this.boundarySigma[x];
    if (minLocalSurfaceExchange === Infinity) minLocalSurfaceExchange = 0;

    let injection = 0;
    if (this.hasClampedShell) {
      // Monograph Eq. 5.30: sigma_B(rho_far) -> sigma_inf − (dV/dt)/(4*pi*rho_far*X_0*v_kin).
      // The correction uses the LAST completed interface update's dV/dt, because the shell has
      // to be set before the relaxation whose surface solution determines the current one. The
      // lag is one growth step and is registered rather than hidden (ADR 0024).
      const monopole = this.farField === "monopole-matched";
      const scale = monopole
        ? this.volumeRateM3PerS / (4 * Math.PI * this.x0M * this.vKinMS)
        : 0;
      for (let cell = 0; cell < this.dirichletCells.length; cell++) {
        const x = this.dirichletCells[cell];
        if (blocked[x] === 1) continue;
        const target = monopole
          ? this.sigmaInfinity - scale / this.shellRadiusM[cell]
          : this.sigmaInfinity;
        injection += target - dst[x];
        dst[x] = target;
      }
    }

    let maxAbs = 0;
    const n = plane * nz;
    for (let x = 0; x < n; x++) {
      if (attached[x] === 0 && wall[x] === 0) {
        const change = Math.abs(dst[x] - src[x]);
        if (change > maxAbs) maxAbs = change;
      }
    }
    const smootherDriftValue = smootherDrift?.value() ?? null;
    const smootherDriftLimit =
      smootherDrift === null
        ? null
        : float64SmootherDriftAbsLimit(this.activeCellCount, maxAbsSweepInput);
    return [
      maxAbs,
      injection,
      surfaceExchange,
      minLocalSurfaceExchange,
      smootherDriftValue,
      smootherDriftLimit,
    ];
  }

  private sweep(
    src: Float64Array,
    dst: Float64Array,
  ): [number, number, number, number | null, number | null, number | null] {
    if (this.surfacePolicy === "legacy-v3") {
      const [maxAbs, injection, exchange, minimum] = this.sweepLegacy(src, dst);
      return [maxAbs, injection, exchange, minimum, null, null];
    }
    return this.sweepAggregate(src, dst);
  }

  /** ADR 0059 window eligibility at the current pre-update time; no gate means active. */
  basalWidthHistoryActive(): boolean {
    const history = this.experimentalBasalWidthHistory;
    if (history === undefined) return true;
    return history.mode === "early-only"
      ? this.simTimeSeconds < history.cutoffSeconds
      : this.simTimeSeconds >= history.cutoffSeconds;
  }

  /**
   * §4.4 step 1: relax to tolerance; for either maintained shell, require divergence too.
   *
   * Under decision 0065's accelerated relaxation every sweep is still this.sweep(src, dst), with
   * its drift checks and the unchanged dual criterion. After a sweep that fails the criterion and
   * does not reach relaxMaxSweeps, accelerateNextSweepInput writes the next input into the array
   * src holds. Nothing follows the sweep that passes or reaches the cap, so the installed field is
   * always a sweep's output and the cached pairs are that sweep's.
   */
  relaxField(onProgress?: (progress: RelaxationProgress) => void): RelaxationReport {
    if (this.cycleState !== "boundary" && this.cycleState !== "incomplete") {
      throw new Error(`LK relaxation is not allowed in state ${this.cycleState}`);
    }
    this.beginMutation();
    // Clear readiness and every old kinetic cache BEFORE the first sweep or callback. A
    // recursive public call therefore sees "relaxing", never a stale accepted surface.
    this.cycleState = "relaxing";
    this.lastRelaxation = null;
    this.sEff.fill(0);
    this.boundaryAlphaHK.fill(0);
    this.boundarySigma.fill(0);
    this.boundarySigmaOpp.fill(0);
    this.boundarySigmaCandidate.fill(0);
    if (this.boundaryZeroCrossing === "complete") {
      this.sweepZeroCrossingCompletions = 0;
      this.relaxationZeroCrossingCompletions = 0;
    }
    if (this.relaxationMode === "accelerated") this.restartAcceleration();
    try {
      this.basalWidthUpdateActive = this.basalWidthHistoryActive();
      this.refreshBasalWidthCache();
      let src = this.sigma;
      let dst = this.scratch2;
      let sweeps = 0;
      let residual = Infinity;
      let injection = 0;
      let surfaceExchange = 0;
      let minLocalSurfaceExchange: number | null = null;
      let smootherDrift: number | null = null;
      let divergence = Infinity;
      while (sweeps < this.relaxMaxSweeps) {
        const [maxAbs, inj, exchange, minLocal, drift, driftLimit] = this.sweep(src, dst);
        sweeps++;
        residual = maxAbs / this.sigmaInfinity;
        injection = inj;
        surfaceExchange = exchange;
        minLocalSurfaceExchange = minLocal;
        smootherDrift = drift;
        if (
          metersSmootherDrift(this.surfacePolicy) &&
          (drift === null ||
            !Number.isFinite(drift) ||
            driftLimit === null ||
            !Number.isFinite(driftLimit) ||
            driftLimit < 0)
        ) {
          throw new Error(
            `${this.surfacePolicy} smoother drift/bound must be finite: ` +
              `drift=${String(drift)}, bound=${String(driftLimit)}`,
          );
        }
        if (
          metersSmootherDrift(this.surfacePolicy) &&
          Math.abs(drift as number) > (driftLimit as number)
        ) {
          throw new Error(
            `${this.surfacePolicy} smoother drift ${String(drift)} exceeds float64 roundoff bound ` +
              `${String(driftLimit)}`,
          );
        }
        const divergenceDifference =
          metersSmootherDrift(this.surfacePolicy)
            ? inj + (drift as number) - exchange
            : inj - exchange;
        divergence =
          this.hasClampedShell
            ? Math.abs(divergenceDifference) / Math.max(Math.abs(exchange), 1e-300)
            : 0;
        const tmp = src;
        src = dst;
        dst = tmp;
        const divergenceSatisfied = !this.hasClampedShell || divergence < this.divTol;
        if (onProgress !== undefined && (sweeps === 1 || sweeps % 1024 === 0)) {
          onProgress({
            sweeps,
            residual,
            divergenceResidual: this.hasClampedShell ? divergence : null,
          });
        }
        // Both maintained-shell lanes require BOTH criteria. Reflecting is diagnostic-only and
        // has no source against which a divergence identity could be stated.
        if (residual < this.relaxTol && divergenceSatisfied) break;
        // Decision 0065 item 2: never after the sweep that reaches the cap, whose output is
        // what the loop then installs.
        if (this.relaxationMode === "accelerated" && sweeps < this.relaxMaxSweeps) {
          this.accelerateNextSweepInput(src, dst, residual);
        }
      }
      if (src !== this.sigma) this.sigma.set(src);
      const converged =
        residual < this.relaxTol &&
        (!this.hasClampedShell || divergence < this.divTol);
      const report: RelaxationReport = {
        sweeps,
        residual,
        converged,
        // The divergence identity is only defined against a maintained shell source; in the
        // reflecting diagnostic mode there is no source and the identity is not a claim.
        divergenceResidual: this.hasClampedShell ? divergence : null,
        shellClampDiagnostic: this.hasClampedShell ? injection : null,
        surfaceExchangeDiagnostic: surfaceExchange,
        smootherDriftDiagnostic:
          metersSmootherDrift(this.surfacePolicy) ? smootherDrift : null,
        minLocalSurfaceExchangeDiagnostic: minLocalSurfaceExchange,
      };
      if (converged && this.boundaryZeroCrossing === "complete") {
        // Decision 0065 item 8: the final sweep's completions are the cached pairs the fill reads.
        this.zeroCrossingCompletionTotal += this.sweepZeroCrossingCompletions;
      }
      this.lastRelaxation = report;
      this.cycleState = converged ? "ready" : "incomplete";
      return report;
    } catch (error) {
      // The field may contain a completed subset of sweeps, but topology and fill have not
      // advanced. A later relaxField may retry from this explicit incomplete state.
      this.lastRelaxation = null;
      this.cycleState = "incomplete";
      throw error;
    }
  }

  /**
   * Decision 0065 item 2, accelerated relaxation only: the history restarts at the start of every
   * relaxation, and so do the last relaxation's extrapolation, restart and wall-time records.
   */
  private restartAcceleration(): void {
    this.acceleration?.beginRelaxation();
    this.lastRelaxationExtrapolations = 0;
    this.lastRelaxationRestarts = 0;
    this.lastRelaxationExtrapolationMilliseconds = 0;
  }

  /**
   * Decision 0065 item 2, accelerated relaxation only: the step after a sweep that failed the dual
   * criterion short of relaxMaxSweeps. `output` is the array src holds, that sweep's output, and
   * receives the next input at the free cells; `input` is the sweep's input. Neither binding moves,
   * so the next sweep is the existing this.sweep(src, dst). The wall time of the whole step is read
   * from performance.now(), a web-standard clock in Node and in a Web Worker, for the record only:
   * no result, criterion or bitwise comparison reads it.
   */
  private accelerateNextSweepInput(output: Float64Array, input: Float64Array, residual: number): void {
    const started = performance.now();
    if (this.acceleration === null) {
      this.acceleration = new AcceleratedRelaxation(
        this.a.length,
        this.activeCellCount,
        this.hasClampedShell ? this.dirichletCells : null,
      );
    }
    const outcome = this.acceleration.step(output, input, residual, this.a, this.wall, this.blocked);
    if (outcome === "extrapolated") this.lastRelaxationExtrapolations++;
    else if (outcome === "restarted") this.lastRelaxationRestarts++;
    this.lastRelaxationExtrapolationMilliseconds += performance.now() - started;
  }

  /**
   * §4.4 interface update. Aggregate v4/v5 use the cached Eq. 5.34 `(alphaHK,sigma_b)` pair
   * and H_b=1 once per boundary pixel. Legacy v3 retains its named per-contact formula.
   * balance-hv-facet-v7 uses its cached pair once per boundary pixel with H_b=1/A_b.
   * The adaptive fill-CFL bounds the selected policy's per-cell kinetic increment. In the event
   * mode of decision 0065 the update is advanceEventUpdate's instead, from the same cached pairs,
   * and `tick` counts it whatever its kind.
   */
  advanceSurface(): SurfaceReport {
    if (this.cycleState !== "ready") {
      throw new Error(
        "advanceSurface requires exactly one accepted converged relaxField; an unconverged " +
          `field or unmatched call cannot advance (state=${this.cycleState})`,
      );
    }
    this.beginMutation();
    this.cycleState = "advancing";
    try {
      const report =
        this.steppingMode === "event" ? this.advanceEventUpdate() : this.advanceSurfaceUpdate();
      this._tick++;
      this.cycleState = "boundary";
      return report;
    } catch (error) {
      this.cycleState = "incomplete";
      throw error;
    }
  }

  private advanceSurfaceUpdate(): SurfaceReport {
    const boundary = this.boundaryList;
    const nBoundary = boundary.length;
    const rateArr = new Float64Array(nBoundary); // per-cell fill rate, units of v/dx
    let maxRate = 0;
    for (let bi = 0; bi < nBoundary; bi++) {
      const x = boundary[bi];
      let rate: number;
      if (this.surfacePolicy === "legacy-v3") {
        const face = this.solveFace(x, this.sigma[x]);
        const velocity = face.alphaHKFace * this.vKinMS * face.sigmaFace;
        const faceFactor = (2 / 3) * this.nTAtt[x] + this.nZAtt[x];
        rate = (faceFactor * velocity) / this.dxM;
      } else if (this.boundaryPixelBalance) {
        // Decision 0064 item 3: once per boundary pixel over its facet area, H_b = 1/A_b. The
        // cached pair is the one the boundary value was solved with, and the area is read from
        // the same raw counts, which do not change between the relaxation and this update.
        const velocity = this.boundaryAlphaHK[x] * this.vKinMS * this.boundarySigma[x];
        rate = (balanceFacetArea(this.nTAtt[x], this.nZAtt[x]) * velocity) / this.dxM;
      } else {
        const velocity = this.boundaryAlphaHK[x] * this.vKinMS * this.boundarySigma[x];
        rate = velocity / this.dxM; // H_b = 1 under aggregate-hv-g1h1-v4/v5/v6
      }
      rateArr[bi] = rate;
      if (rate > maxRate) maxRate = rate;
    }
    const stagedMaxFillVelocityMS = maxRate * this.dxM;

    // ADR 0024 / monograph Eq. 5.31: dV/dt summed over surface boundary pixels. Each `rate` is
    // already a fill FRACTION per second for one cell, so the sum times the per-site volume is
    // a volume rate directly, with no dependence on the timestep the fill-CFL happens to pick.
    //
    // The per-site volume is derived from this project's own embedding, not transcribed: sites
    // sit on a triangular lattice of unit nearest-neighbour spacing, whose Voronoi cell has
    // area sqrt(3)/2, with unit layer spacing. The monograph's G_1 = 2/sqrt(3) is the same
    // volume under its own convention, where Delta-x is the ROW spacing rather than the
    // nearest-neighbour distance; the two differ by that convention alone.
    // REGISTERED APPROXIMATION: this is the Hertz-Knudsen KINETIC DEMAND summed over boundary
    // pixels, which is not identical to the volume the crystal actually gains this step. Two
    // known differences, both bounded and both in the same direction:
    //
    //   - Fill that would exceed a cell is clipped, and the excess is recorded as unapplied
    //     saturation rather than deposited, so demand >= applied fill wherever clipping bites.
    //   - Hole filling adds volume that no boundary pixel's kinetic rate accounts for, so the
    //     applied volume can exceed demand where holes close.
    //
    // Eq. 5.31 defines dV/dt as the sum over surface boundary pixels of single-pixel volume per
    // attachment time, i.e. the kinetic demand — so using demand is the transcription, not a
    // shortcut. It is recorded here because the monopole shell's correction is proportional to
    // it: a systematic error in dV/dt is a systematic error in the far-field value, and the
    // reader should not have to derive that from the loop. The correction itself is small (the
    // shell sits within ~1% of sigma_infinity at the registered domain), so a few percent on
    // dV/dt is a few percent of that.
    let stagedVolumeRate = 0;
    if (this.farField === "monopole-matched") {
      let rateSum = 0;
      for (let bi = 0; bi < nBoundary; bi++) rateSum += rateArr[bi];
      const siteVolumeM3 = (Math.sqrt(3) / 2) * this.dxM * this.dxM * this.dxM;
      stagedVolumeRate = rateSum * siteVolumeM3;
    }

    const toAttach: number[] = [];
    let maxKineticFillIncrement = 0;
    let deltaTime = 0;
    if (maxRate > 0) {
      deltaTime = this.cflFill / maxRate;
      for (let bi = 0; bi < nBoundary; bi++) {
        const x = boundary[bi];
        const raw = rateArr[bi] * deltaTime;
        const room = 1 - this.f[x];
        if (raw >= room) {
          this.fillLedger += room;
          this.saturationClippedFill += raw - room; // round-3 blocker 2: never silently drop
          this.f[x] = 1;
          toAttach.push(x);
          if (raw > maxKineticFillIncrement) maxKineticFillIncrement = raw;
        } else {
          this.fillLedger += raw;
          this.f[x] += raw;
          if (raw > maxKineticFillIncrement) maxKineticFillIncrement = raw;
        }
      }
      this.simTimeSeconds += deltaTime;
    }

    // Hole-filling (kept, §4.4 component 5): raw counts, decided from start-of-step state.
    // NOT fill-CFL subject (it is a geometric event, not kinetic advance) — counted and
    // deficit-ledgered SEPARATELY so the kinetic CFL claim cannot be censored by it
    // (round-2 maker review, blocker 6).
    let holeFillCount = 0;
    if (this.experimentalHoleFilling !== "disabled") {
      for (let bi = 0; bi < nBoundary; bi++) {
        const x = boundary[bi];
        if (this.f[x] < 1 && this.nTAtt[x] >= 4 && this.nZAtt[x] >= 1) {
          this.holeFillDeficit += 1 - this.f[x];
          this.f[x] = 1;
          toAttach.push(x);
          holeFillCount++;
        }
      }
    }
    this.holeFillCountTotal += holeFillCount;

    for (const x of toAttach) this.attachCell(x);
    if (toAttach.length > 0) this.rebuildBoundaryList();
    this.lastAttached = toAttach;
    // Publish the diagnostic only after the complete interface update succeeds. A failed
    // update must continue to report the most recent completed update, never a staged value.
    this.lastMaxFillVelocityMS = stagedMaxFillVelocityMS;
    this.volumeRateM3PerS = stagedVolumeRate;
    // Decision 0065 item 4's record of the last update, read only by modeRecord().
    this.lastUpdateKind = "fill-cfl";
    this.lastUpdateFillStepSeconds = deltaTime;

    return {
      attachedNow: toAttach.length,
      maxKineticFillIncrement,
      holeFillCount,
      deltaTimeSeconds: deltaTime,
      stalled: maxRate <= 0,
      skippedUnconverged: false,
    };
  }

  /**
   * Decision 0065 item 3, the event update (WP3 protocol item 3). After an accepted relaxation it
   * makes exactly one of these, tested in this order:
   *
   * (a) Topology at zero time. Every unattached boundary cell at f = 1, whatever its rate, and every
   *     cell the unchanged hole-fill rule fills attach together. No time advances and no kinetic
   *     fill is placed; a hole fill keeps today's deficit 1 - f and count, an f = 1 cell adds
   *     neither. Each hole-fill level is thus its own update.
   * (b) Far field, monopole-matched only. When the largest difference over shell cells between the
   *     target from this update's staged volume rate and the target from the rate the relaxation
   *     used, both by the clamp's own expression, exceeds 1e-6 of sigmaInfinity, no time advances,
   *     nothing fills or attaches, and the next relaxation gets the staged rate or, from the second
   *     such update since the run's start or the last attachment or time advance, the secant step on
   *     the last two, unless its denominator is zero or its result is not finite or is negative.
   *     The eighth such update fails the run by name before it publishes anything.
   * (c) Step. One plus four EPSILON, times the smallest (1 - f)/rate over positive rates; a step
   *     that is not finite or not above 2^53 times Number.MIN_VALUE fails by name before any fill.
   *     A step reaching a decision 0059 cutoff ahead in binary64 fills for the smaller of the step
   *     and the time to the cutoff and sets the time to the cutoff exactly. With no positive rate
   *     the fill step is the time to a cutoff ahead; with neither, the update stalls as today.
   * (d) Completion, decided from start-of-step state: a cell whose raw = rate times the fill step
   *     reaches its room 1 - f places the room and records the excess as clipping; one whose f + raw
   *     rounds to 1 places raw; either completes, and completions attach together. No hole fills
   *     here: (a) takes the next level.
   *
   * Rates are the cached pair's, formed exactly as advanceSurfaceUpdate forms them. There is no
   * snap: each quotient comes from the cell's own rate and fill and the minimum is exact, so an
   * orbit with bitwise-equal rates and fills completes together. Decision 0059's window stays the
   * relaxation's, so an update landing on the cutoff fills with the pre-switch pair. Placed fill
   * plus clipping is the sum of rate times fill step over the boundary cells; hole-fill deficit and
   * count stay separate. Every update but (b) publishes its staged volume rate as the default does,
   * so a topology update leaves the pre-attachment field's rate for (b) to iterate.
   */
  private advanceEventUpdate(): SurfaceReport {
    const boundary = this.boundaryList;
    const nBoundary = boundary.length;
    const rateArr = new Float64Array(nBoundary); // per-cell fill rate, units of v/dx
    let maxRate = 0;
    for (let bi = 0; bi < nBoundary; bi++) {
      const x = boundary[bi];
      // The event mode is admitted under aggregate-hv-g1h1-v6 and balance-hv-facet-v7 only.
      const velocity = this.boundaryAlphaHK[x] * this.vKinMS * this.boundarySigma[x];
      const rate = this.boundaryPixelBalance
        ? (balanceFacetArea(this.nTAtt[x], this.nZAtt[x]) * velocity) / this.dxM
        : velocity / this.dxM;
      rateArr[bi] = rate;
      if (rate > maxRate) maxRate = rate;
    }
    const stagedMaxFillVelocityMS = maxRate * this.dxM;
    let stagedVolumeRate = 0;
    if (this.farField === "monopole-matched") {
      let rateSum = 0;
      for (let bi = 0; bi < nBoundary; bi++) rateSum += rateArr[bi];
      const siteVolumeM3 = (Math.sqrt(3) / 2) * this.dxM * this.dxM * this.dxM;
      stagedVolumeRate = rateSum * siteVolumeM3;
    }

    // (a) Topology at zero time. Unattached f = 1 cells first, then the unchanged hole-fill rule
    // in boundary order, as the default orders its completions before its hole fills. The rule's
    // loop changes a cell only where it fills it, so nothing moves unless (a) is the update.
    const toAttach: number[] = [];
    for (let bi = 0; bi < nBoundary; bi++) {
      const x = boundary[bi];
      if (this.f[x] === 1) toAttach.push(x);
    }
    let holeFillCount = 0;
    for (let bi = 0; bi < nBoundary; bi++) {
      const x = boundary[bi];
      if (this.f[x] < 1 && this.nTAtt[x] >= 4 && this.nZAtt[x] >= 1) {
        this.holeFillDeficit += 1 - this.f[x];
        this.f[x] = 1;
        toAttach.push(x);
        holeFillCount++;
      }
    }
    if (toAttach.length > 0) {
      this.holeFillCountTotal += holeFillCount;
      for (const x of toAttach) this.attachCell(x);
      this.rebuildBoundaryList();
      this.lastAttached = toAttach;
      this.lastMaxFillVelocityMS = stagedMaxFillVelocityMS;
      this.volumeRateM3PerS = stagedVolumeRate;
      this.zeroTimeTopologyUpdateCount++;
      this.resetFarFieldSequence();
      this.recordEventUpdate("topology", 0, null);
      return {
        attachedNow: toAttach.length,
        maxKineticFillIncrement: 0,
        holeFillCount,
        deltaTimeSeconds: 0,
        stalled: false,
        skippedUnconverged: false,
      };
    }

    // (b) Far field. The difference is computed and recorded whenever this test is reached.
    let shellTargetDifference: number | null = null;
    if (this.farField === "monopole-matched") {
      shellTargetDifference = this.largestShellTargetDifference(stagedVolumeRate);
      const farFieldFires = shellTargetDifference > 1e-6 * this.sigmaInfinity;
      if (farFieldFires) {
        if (this.farFieldUpdatesSinceProgress >= 7) {
          throw new Error(
            "event stepping far-field update 8 without an attachment or time advance fails the " +
              `run: the monopole shell did not settle within 7 (largest shell-target difference ` +
              `${shellTargetDifference} above 1e-6 of sigmaInfinity ${this.sigmaInfinity}; ` +
              "decision 0065 item 3 (b))",
          );
        }
        const usedRate = this.volumeRateM3PerS;
        const rateDifference = stagedVolumeRate - usedRate;
        let selectedRate = stagedVolumeRate;
        if (this.farFieldUpdatesSinceProgress > 0) {
          // The secant step on the last two far-field updates, u2 - d2 (u2 - u1) / (d2 - d1),
          // with u the rate a relaxation used and d its staged rate less u.
          const denominator = rateDifference - this.farFieldPreviousRateDifference;
          if (denominator !== 0) {
            const secant =
              usedRate - rateDifference * (usedRate - this.farFieldPreviousUsedRate) / denominator;
            if (Number.isFinite(secant) && !(secant < 0)) selectedRate = secant;
          }
        }
        this.farFieldUpdatesSinceProgress++;
        this.farFieldPreviousUsedRate = usedRate;
        this.farFieldPreviousRateDifference = rateDifference;
        this.farFieldUpdateCount++;
        this.lastAttached = [];
        this.lastMaxFillVelocityMS = stagedMaxFillVelocityMS;
        this.volumeRateM3PerS = selectedRate;
        this.recordEventUpdate("far-field", 0, shellTargetDifference);
        return {
          attachedNow: 0,
          maxKineticFillIncrement: 0,
          holeFillCount: 0,
          deltaTimeSeconds: 0,
          stalled: false,
          skippedUnconverged: false,
        };
      }
    }

    // (c) Step, decided before any fill is placed.
    const cutoffSeconds = this.experimentalBasalWidthHistory?.cutoffSeconds;
    let fillStep: number;
    let landingSeconds: number | null = null;
    if (maxRate > 0) {
      let smallestQuotient = Infinity;
      for (let bi = 0; bi < nBoundary; bi++) {
        const rate = rateArr[bi];
        if (rate > 0) {
          const quotient = (1 - this.f[boundary[bi]]) / rate;
          if (quotient < smallestQuotient) smallestQuotient = quotient;
        }
      }
      const step = (1 + 4 * Number.EPSILON) * smallestQuotient;
      if (!Number.isFinite(step)) {
        throw new Error(
          `event stepping completion step ${step} s is not finite (smallest (1 - f)/rate ` +
            `${smallestQuotient} s); no fill was placed (decision 0065 item 3 (c))`,
        );
      }
      if (!(step > 2 ** 53 * Number.MIN_VALUE)) {
        throw new Error(
          `event stepping completion step ${step} s is not above 2^53 times Number.MIN_VALUE; ` +
            "no fill was placed (decision 0065 item 3 (c))",
        );
      }
      if (
        cutoffSeconds !== undefined &&
        cutoffSeconds > this.simTimeSeconds &&
        this.simTimeSeconds + step >= cutoffSeconds
      ) {
        fillStep = Math.min(step, cutoffSeconds - this.simTimeSeconds);
        landingSeconds = cutoffSeconds;
      } else {
        fillStep = step;
      }
    } else if (cutoffSeconds !== undefined && cutoffSeconds > this.simTimeSeconds) {
      fillStep = cutoffSeconds - this.simTimeSeconds;
      landingSeconds = cutoffSeconds;
    } else {
      // No positive rate and no cutoff ahead: the update stalls as today, and only tick advances.
      this.lastAttached = [];
      this.lastMaxFillVelocityMS = stagedMaxFillVelocityMS;
      this.volumeRateM3PerS = stagedVolumeRate;
      this.recordEventUpdate("stalled", 0, shellTargetDifference);
      return {
        attachedNow: 0,
        maxKineticFillIncrement: 0,
        holeFillCount: 0,
        deltaTimeSeconds: 0,
        stalled: true,
        skippedUnconverged: false,
      };
    }

    // (d) Completion from start-of-step state; each cell reads only its own fill.
    let maxKineticFillIncrement = 0;
    for (let bi = 0; bi < nBoundary; bi++) {
      const x = boundary[bi];
      const raw = rateArr[bi] * fillStep;
      const room = 1 - this.f[x];
      if (raw >= room) {
        this.fillLedger += room;
        this.saturationClippedFill += raw - room;
        this.f[x] = 1;
        toAttach.push(x);
      } else if (this.f[x] + raw === 1) {
        // E4's rounding witness: raw is short of the room but f + raw rounds to 1, so the
        // cell completes having placed raw, with no clipping.
        this.fillLedger += raw;
        this.f[x] = 1;
        toAttach.push(x);
      } else {
        this.fillLedger += raw;
        this.f[x] += raw;
      }
      if (raw > maxKineticFillIncrement) maxKineticFillIncrement = raw;
    }
    // A landing sets the time to the cutoff exactly; the fill step is still what the fill used.
    if (landingSeconds !== null) this.simTimeSeconds = landingSeconds;
    else this.simTimeSeconds += fillStep;
    for (const x of toAttach) this.attachCell(x);
    if (toAttach.length > 0) this.rebuildBoundaryList();
    this.lastAttached = toAttach;
    this.lastMaxFillVelocityMS = stagedMaxFillVelocityMS;
    this.volumeRateM3PerS = stagedVolumeRate;
    this.resetFarFieldSequence();
    this.recordEventUpdate("step", fillStep, shellTargetDifference);
    return {
      attachedNow: toAttach.length,
      maxKineticFillIncrement,
      holeFillCount: 0,
      deltaTimeSeconds: fillStep,
      stalled: false,
      skippedUnconverged: false,
    };
  }

  /**
   * Decision 0065 item 3 (b): the largest absolute difference over the clamped shell cells between
   * the target from `stagedVolumeRate` and the target from the rate the relaxation used, each by
   * the shell clamp's own expression, so the second is bitwise the target the clamp installed.
   */
  private largestShellTargetDifference(stagedVolumeRate: number): number {
    const usedScale = this.volumeRateM3PerS / (4 * Math.PI * this.x0M * this.vKinMS);
    const stagedScale = stagedVolumeRate / (4 * Math.PI * this.x0M * this.vKinMS);
    let largest = 0;
    for (let cell = 0; cell < this.dirichletCells.length; cell++) {
      const x = this.dirichletCells[cell];
      if (this.blocked[x] === 1) continue;
      const usedTarget = this.sigmaInfinity - usedScale / this.shellRadiusM[cell];
      const stagedTarget = this.sigmaInfinity - stagedScale / this.shellRadiusM[cell];
      const difference = Math.abs(stagedTarget - usedTarget);
      if (difference > largest) largest = difference;
    }
    return largest;
  }

  /** Decision 0065 item 3 (b): an attachment or a time advance starts a new far-field sequence. */
  private resetFarFieldSequence(): void {
    this.farFieldUpdatesSinceProgress = 0;
    this.farFieldPreviousUsedRate = 0;
    this.farFieldPreviousRateDifference = 0;
  }

  /** Decision 0065 item 4's record of the last event update, read only by modeRecord(). */
  private recordEventUpdate(
    kind: LKUpdateKind,
    fillStepSeconds: number,
    shellTargetDifference: number | null,
  ): void {
    this.lastUpdateKind = kind;
    this.lastUpdateFillStepSeconds = fillStepSeconds;
    this.lastUpdateShellTargetDifference = shellTargetDifference;
  }

  /** The rule's exact bookkeeping claim, measurably (§4.4 component 6; SurfaceOperator). */
  ledger(): LedgerReport {
    const demandDescription =
      this.surfacePolicy === "legacy-v3"
        ? "legacy per-contact Hertz-Knudsen demand (sigma_face; 2/3 lateral / 1 vertical)"
        : this.boundaryPixelBalance
          ? "per-boundary-pixel Hertz-Knudsen demand over the pixel's facet area " +
            "(sigma_b; H_b=1/A_b, A_b=2/sqrt(3) on [20] and 1 elsewhere)"
          : "geometry-adjusted per-boundary-pixel Hertz-Knudsen demand (sigma_b; G_b=H_b=1)";
    // Decision 0064: under the balance policy a local delta is the pixel's kinetic sink for that
    // sweep. It is still a statement about the field solve, never deposited fill.
    const localExchangeDescription = this.boundaryPixelBalance
      ? "each boundary pixel's per-sweep exchange equals its kinetic demand by construction, " +
        "a property of the field solve that is never deposited and is no vapor-loss = ice-gain claim"
      : "local exchange is potential redistribution, not uptake";
    return {
      rule: "LibbrechtKinetics",
      claim:
        `the fill ledger plus recorded saturation clipping integrates exactly the ${demandDescription}; ` +
        "placed-fill vapor units accumulate each interface step at that step's M_ice; " +
        "clipping is unapplied numerical excess, not deposited ice; maintained-shell solve quality " +
        "is the divergence identity over signed net numerical boundary exchange, required for " +
        `convergence there; ${localExchangeDescription}; no ` +
        "Sigma(b+d) claim exists under this rule",
      totalMassBD: null,
      dirichletMeter: null,
      fillLedgerIceCells: this.fillLedger,
      fillLedgerVaporUnits: this.placedFillVaporUnits(),
      holeFillDeficit: this.holeFillDeficit,
      saturationClippedFill: this.saturationClippedFill,
      lastDivergenceResidual: this.lastRelaxation?.divergenceResidual ?? null,
    };
  }

  /**
   * One full growth step. If the relaxation did NOT converge, the surface is NOT advanced
   * (round-2 maker review: growing on an unconverged field is a silent physics error) —
   * the caller sees converged=false and skippedUnconverged=true and must stop or re-relax.
   * Round-3 hardening: the same guard now binds the PUBLIC interface — advanceSurface()
   * itself throws without a converged relaxField for this step.
   */
  step(onProgress?: (progress: RelaxationProgress) => void): {
    relaxation: RelaxationReport;
    surface: SurfaceReport;
  } {
    if (this.cycleState !== "boundary" && this.cycleState !== "incomplete") {
      throw new Error(`LK step cannot start in state ${this.cycleState}`);
    }
    const relaxation = this.relaxField(onProgress);
    if (!relaxation.converged) {
      return {
        relaxation,
        surface: {
          attachedNow: 0,
          maxKineticFillIncrement: 0,
          holeFillCount: 0,
          deltaTimeSeconds: 0,
          stalled: false,
          skippedUnconverged: true,
        },
      };
    }
    const surface = this.advanceSurface();
    return { relaxation, surface };
  }

  /** Charter §3.1 guard: crystal bounding box beyond 65% of any domain extent. */
  domainContact(): boolean {
    if (this.attachedCount === 0) return false;
    return (
      this.iMax - this.iMin + 1 > DOMAIN_CONTACT_FRACTION * this.dims.nx ||
      this.jMax - this.jMin + 1 > DOMAIN_CONTACT_FRACTION * this.dims.ny ||
      this.kMax - this.kMin + 1 > DOMAIN_CONTACT_FRACTION * this.dims.nz
    );
  }

  /** Largest lattice extent of the crystal (cells) — the habit-gate measurement size. */
  largestExtent(): number {
    if (this.attachedCount === 0) return 0;
    return Math.max(this.iMax - this.iMin + 1, this.jMax - this.jMin + 1, this.kMax - this.kMin + 1);
  }

  boundarySize(): number {
    return this.boundaryList.length;
  }

  boundaryCells(): readonly number[] {
    return this.boundaryList;
  }

  neighborCounts(index: number): [number, number] {
    return [this.nTAtt[index], this.nZAtt[index]];
  }

  /** Read-only aggregate boundary state for diagnostics/UI after relaxation. */
  boundaryState(index: number): {
    readonly sigmaOpp: number;
    readonly sigmaBoundary: number;
    readonly alphaHKBoundary: number;
    readonly robinGeometry: number;
    readonly fillGeometry: number;
    readonly basalWidthCells?: number;
    readonly basalWidthSelected?: boolean;
  } {
    if (this.surfacePolicy === "legacy-v3") {
      throw new Error("boundaryState is defined only for aggregate surface policies");
    }
    if (this.boundaryPixelBalance) {
      // An opposing-pixel value and unit geometry factors do not exist under this policy; a
      // candidate reported as `sigmaOpp` would be a misnomer in every record that spreads it.
      throw new Error(
        "boundaryState is defined only for aggregate surface policies; " +
          `${this.surfacePolicy} reports through balanceBoundaryState`,
      );
    }
    if (this.cycleState !== "ready") {
      throw new Error("boundaryState requires a currently accepted converged relaxation");
    }
    if (!Number.isSafeInteger(index) || index < 0 || index >= this.a.length) {
      throw new Error(`boundaryState index is out of range: ${String(index)}`);
    }
    if (this.inBoundary[index] !== 1 || this.a[index] === 1) {
      throw new Error(`cell ${index} is not an active boundary pixel`);
    }
    const state = {
      sigmaOpp: this.boundarySigmaOpp[index],
      sigmaBoundary: this.boundarySigma[index],
      alphaHKBoundary: this.boundaryAlphaHK[index],
      robinGeometry: 1,
      fillGeometry: 1,
    };
    if (this.experimentalBasalWidthCells !== undefined && this.facetClassOf(index) === "basal") {
      const basalWidthCells = this.basalWidthCache![index];
      return { ...state, basalWidthCells,
        basalWidthSelected: this.basalWidthUpdateActive && basalWidthCells <= this.experimentalBasalWidthCells };
    }
    return state;
  }

  /**
   * Read-only balance-hv-facet-v7 boundary state after an accepted relaxation (decision 0064):
   * the post-smoother candidate the pixel was solved from, the solved boundary value now in the
   * field, the bare coefficient (noise included) and the facet area A_b. The pixel's exchange in
   * the last sweep is `sigmaCandidate - sigmaBoundary`, and its fill rate is
   * `facetArea * alphaHKBoundary * v_kin * sigmaBoundary / dx`.
   */
  balanceBoundaryState(index: number): {
    readonly sigmaCandidate: number;
    readonly sigmaBoundary: number;
    readonly alphaHKBoundary: number;
    readonly facetArea: number;
  } {
    if (!this.boundaryPixelBalance) {
      throw new Error("balanceBoundaryState is defined only for balance-hv-facet-v7");
    }
    if (this.cycleState !== "ready") {
      throw new Error("balanceBoundaryState requires a currently accepted converged relaxation");
    }
    if (!Number.isSafeInteger(index) || index < 0 || index >= this.a.length) {
      throw new Error(`balanceBoundaryState index is out of range: ${String(index)}`);
    }
    if (this.inBoundary[index] !== 1 || this.a[index] === 1) {
      throw new Error(`cell ${index} is not an active boundary pixel`);
    }
    const balance = {
      sigmaCandidate: this.boundarySigmaCandidate[index],
      sigmaBoundary: this.boundarySigma[index],
      alphaHKBoundary: this.boundaryAlphaHK[index],
      facetArea: balanceFacetArea(this.nTAtt[index], this.nZAtt[index]),
    };
    return balance;
  }
}

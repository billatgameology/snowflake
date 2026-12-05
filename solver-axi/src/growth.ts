// Event stepping of a growing crystal (WP4 V1-V3 protocol, item 3, "Growth"; WP4 design note,
// "Stepping"). After each converged field solve, a boundary cell's fill f rises at
// U_P / (C_ICE V_P), U_P its uptake c_sat G_c sigma_P (half plane, molecules/s) and V_P its ring
// volume. A step ends exactly at the earliest completion; every cell with f >= 1 - 1e-12 then
// completes, booking its unsupplied (1 - f) V as a rounding credit; faces, area factors and the
// operator are rebuilt, and the field is re-solved warm from the previous one. No fill passes one
// and holes are not filled.
//
// Readings of this module (each a choice where the protocol is silent; none changes a tolerance):
//  - The first solve starts from u = 0; every later one from the previous field, with the cells
//    that completed set to zero (their rows become decoupled identities).
//  - Stepping advances only after a converged solve: a solve that ends in the named failure ends
//    the growth there, recorded as not converged, with the state it reached.
//  - The step length is the earliest completion time; if rounding would carry any fill above one,
//    the step is shortened by an ulp or two until none does, so no fill ever passes one and every
//    credit is non-negative.
//  - Growth ends when the mass-equivalent radius (completed volume plus sum(f V), both halves)
//    reaches `endRadiusFactor` times the start volume-equivalent radius R0. The time is
//    interpolated inside the step, where every rate is constant. The final state is the one at the
//    start of that step: its crystal, fills, field and operator.
//
// The uniform-facet arm (WP4 V1b protocol, registered 2026-12-01, item 3, "Growth"): the same event
// stepping, with each event's field from the Newton solver of newton.ts. The crystal's geometry is
// rebuilt at every event; the first event's solve starts from u = 0 and every later one warm from
// the previous event's field (completed cells set to zero), as registered under "Starts". A cell's
// uptake is Q_P = G_P (u_P + sigma_inf) with G_P from the closure at the converged field, so the
// event's operator is A_G there. A Newton failure (any of its three names) ends the growth as a
// failed PCG solve does. Every other arm runs the code below exactly as before.
//
// The top-terrace arm and the end time (WP4 V4 protocol, registered 2026-12-01, items 2 and 3).
// The stepping above is one engine, `stepGrowth`, shared by two exports: growCrystal, whose
// signature and results are unchanged (its radius rule; it refuses the top-terrace arm by name),
// and growToTime, which grows any arm to an end time with readouts:
//  - Top-terrace: before every solve the occupancy is reclassified (terrace.ts), with the faces and
//    area factors (newton.ts, topTerraceProblem), so the classes follow every completion event; the
//    field comes from the sibling Newton entry, solveTopTerrace. Every other arm takes its existing
//    path unchanged: V1b's Newton for uniform-facet, solvePcg for the V1-V3 arms.
//  - End time: the step whose earliest completion would reach or pass t_end
//    (`earliest >= t_end - time`, the probe's test) is cut at t_end. Every boundary cell's fill
//    advances by its rate over the remaining time in the step's own arithmetic, no cell completes,
//    and the cut's supply enters the ledger; a fill that rounding would take above one is held at
//    one and counted.
//  - Readout: in the step for which the same test would cut at a readout time, the fills are
//    advanced to that time on a copy, with no completion, beside the last solve's field and
//    operator. The trajectory does not change, so the state at t_end equals an uninterrupted run's
//    and a readout equals a run ended at its time.
//  - Records: each event keeps, beside growCrystal's record, the fills at its solve (the measures'
//    inputs, with the occupancy rebuilt from the completions), the top-terrace runs of its
//    occupancy, the rim top with its outer cell's surface value from the solver's closure, and each
//    Newton step. Under the uniform-facet and V1-V3 arms the occupancy is classified by terrace.ts
//    for these records only; their laws do not use it.
//  - Check 5 (V4 item 3, "Starts"): a top-terrace growth also solves its start body from the
//    converged field of the constant arm at coefficient one, beside the first event's solve from
//    u = 0.
//
// The start fill (WP4 V5 protocol, registered 2026-12-01, item 1). growToTime takes one opt-in
// input, `initialFill`: one partial fill per cell at the start. It is refused unless it holds one
// finite value per cell with 0 <= f < AXI_COMPLETION_FILL, zero on filled cells and on cells
// without a crystal face (the axis and the mirror plane are not faces). The stepping starts its
// fills from it (only non-zero values are copied, so every zero fill is +0). Its volume, summed as
// each event's partial volume is, joins the ledger's start term, and its ledger key,
// initialFillVolumeHalfM3, is written only when the input is present. Absent, that volume is
// exactly +0, the start term is the start crystal's volume as before and every byte is today's. The
// imbalance stays over the start crystal's volume, as before. No solve reads the fill, so a start
// fill changes the stepping only. growCrystal refuses a start fill by name, since its radius rule's
// R0 excludes the fill.
//
// January's arms, all-top and slope (WP4 January protocol, registered 2026-12-01, items 3 and 4),
// take branches of their own beside top-terrace's; every other arm's path and V5's start-fill code are
// unchanged:
//  - Before every solve the occupancy is reclassified and the event's problem rebuilt (newton.ts,
//    steppedProblem): faces, classes, the arm's law and F per cell and, under slope, every facing
//    cell's t and g from the occupancy and the fills at that solve. g is computed once per event,
//    before the solve, and held through the solve, the step and any readout in it; it never reads the
//    field, so a published state's g is its last solve's. The field comes from the stepped entry,
//    solveStepped, warm from the previous event's as for top-terrace. A boundary cell with zero
//    conductance stops the run, as under top-terrace; a non-finite t stops it by name (stepped.ts).
//  - Records: each event's top runs are the law-bearing classification's under all-top (every run),
//    and V4's under slope (a record, as for uniform-facet); the rim top is V4 item 5's on V4's
//    classification under both, its outer cell's surface value from the solver's closure. Under slope
//    each event also records every facing cell's fill, t and g at its solve (January check 12), and
//    each published state carries its solve's law per cell and, under slope, its t and g.
//  - Check 5's second start (January item 4): the start body's converged field under the constant arm
//    at coefficient one, then the stepped solve of that body from it, beside the first event's solve
//    from u = 0 (steppedStartCheck); recorded as steppedStartCheck, startCheck staying top-terrace's.
// growCrystal refuses both arms by name: they grow to an end time.
//
// The follow-up's corner-basal arm (WP4 follow-up protocol on corner cells, registered 2026-12-05,
// items 1 and 4) is admitted where all-top is: isSteppedArm takes it down all-top's branch, its
// problem rebuilt before every solve by steppedProblem's corner-basal branch, its records all-top's
// (every run a top terrace, from the law-bearing classification), and check 5's second start. No
// arithmetic of this module changes; growCrystal refuses it by name.
//
// Pure module: no Node APIs.

import {
  axiPhysics,
  facetLaw,
  isSteppedArm,
  linearSurfaceValue,
  validateArm,
  type AxiArm,
  type AxiConditions,
  type AxiPhysics,
  type AxiSteppedArm,
  type AxiTopTerraceArm,
  type AxiUniformFacetArm,
} from "./kinetics.ts";
import type { AxiGrid } from "./grid.ts";
import { crystalFaceMask } from "./body.ts";
import {
  solveNewton,
  solveStepped,
  solveTopTerrace,
  steppedProblem,
  topTerraceBalanceFloor,
  topTerraceProblem,
  type AxiNewtonFailure,
  type NewtonResult,
  type NewtonStepRecord,
  type SteppedNewtonResult,
  type SteppedProblem,
  type TopTerraceNewtonResult,
  type TopTerraceProblem,
} from "./newton.ts";
import { assembleCrystalGeometry, assembleOperator, type AxiOperator, type AxiOuter } from "./operator.ts";
import { AXI_PCG_ITERATION_LIMIT_FAILURE, solvePcg, type PcgResult } from "./pcg.ts";
import {
  TERRACE_LAW_ONE,
  classifyTerraces,
  rimTopRun,
  topTerraceRuns,
  type TerraceClassification,
  type TerraceRun,
} from "./terrace.ts";

/** A cell completes when its fill reaches 1 - 1e-12 (protocol item 3). */
export const AXI_COMPLETION_FILL = 1 - 1e-12;

/** Shortenings of a step allowed to keep every fill at or below one (rounding only; never reached). */
const MAX_STEP_SHORTENINGS = 64;

export interface GrowthProblem {
  readonly grid: AxiGrid;
  /** The start crystal. Not modified. */
  readonly filled: Uint8Array;
  readonly arm: AxiArm;
  readonly conditions: AxiConditions;
  readonly outer: AxiOuter;
  /** Grow until the mass-equivalent radius is this multiple of the start volume-equivalent radius. */
  readonly endRadiusFactor: number;
}

export interface GrowthSolveRecord {
  readonly converged: boolean;
  readonly failure: string | null;
  readonly iterations: number;
  readonly restarts: number;
  /** Item 3's convergence measure, ||D^-1 (b - A u)||_2 / ||D^-1 b||_2. */
  readonly relativeScaledResidual: number;
  /** ||b - A u||_2 / ||b||_2, reported only. */
  readonly relativeResidual: number;
  /** ||b - A u||_1 over the uptake, matrix units: a bound on the uptake's relative error. */
  readonly uptakeErrorBound: number;
  readonly balance: number;
  /** Half-plane uptake and inflow, molecules per second. */
  readonly uptakeHalf: number;
  readonly inflowHalf: number;
  /**
   * Uniform-facet events only (absent for every other arm): the Newton solve's steps, each step's
   * inner iterations and restarts, the outer measure at the start and after each accepted step,
   * and the enclosed vapor cells counted before the solve. `iterations` and `restarts` above are
   * the sums over the steps; `relativeScaledResidual` is the final outer measure.
   */
  readonly newton?: GrowthNewtonRecord;
}

export interface GrowthNewtonRecord {
  readonly steps: number;
  readonly innerIterations: readonly number[];
  readonly innerRestarts: readonly number[];
  readonly outerMeasures: readonly number[];
  readonly enclosedVaporCells: number;
}

/** The failures that can end a growth: solvePcg's for the V1-V3 arms, Newton's three for uniform-facet. */
export type GrowthFailure = typeof AXI_PCG_ITERATION_LIMIT_FAILURE | AxiNewtonFailure;

export interface GrowthEvent {
  readonly index: number;
  /** Time at the start of the step, s. */
  readonly timeS: number;
  /**
   * Step length, s: to the earliest completion; on the final event of a grown row, to the time the
   * target is reached; zero on an event whose solve did not converge.
   */
  readonly stepS: number;
  readonly solve: GrowthSolveRecord;
  /** Boundary cells (empty cells with a crystal face) during the step. */
  readonly boundaryCells: number;
  /** Half plane, m^3, at the start of the step. */
  readonly completedVolumeHalfM3: number;
  readonly partialVolumeHalfM3: number;
  /** Cells completed at the end of the step, (i, j, f reached); empty on a final event. */
  readonly completed: ReadonlyArray<readonly [number, number, number]>;
  /** Sum of (1 - f) V over this event's completions, half plane, m^3. */
  readonly creditHalfM3: number;
  readonly reachesTarget: boolean;
}

export type GrowthStatus = "reached" | "not-converged";

export interface GrowthLedger {
  /** Half plane, m^3, at the final state. */
  readonly startVolumeHalfM3: number;
  /**
   * The start fill's volume, sum(f V) over the start fill, half plane, m^3 (V5 item 1). Written only
   * when growToTime was given a start fill; absent otherwise, so earlier rows' records keep their
   * bytes. It joins the start term of the imbalance.
   */
  readonly initialFillVolumeHalfM3?: number;
  readonly completedVolumeHalfM3: number;
  readonly partialVolumeHalfM3: number;
  readonly creditsHalfM3: number;
  /** sum(U dt) / C_ICE over the completed steps, half plane, m^3. */
  readonly suppliedHalfM3: number;
  /**
   * (completed + partial - credits) - (start + start fill + supplied), over the start volume (the
   * start crystal's, startVolumeHalfM3); the start fill's term is exactly +0 without a start fill.
   */
  readonly imbalanceOverStart: number;
}

export interface GrowthResult {
  readonly status: GrowthStatus;
  readonly failure: GrowthFailure | null;
  readonly arm: AxiArm;
  readonly conditions: AxiConditions;
  readonly outer: AxiOuter;
  readonly physics: AxiPhysics;
  readonly endRadiusFactor: number;
  /** Start volume-equivalent radius R0 and the target, m (both halves). */
  readonly startRadiusM: number;
  readonly targetRadiusM: number;
  readonly targetVolumeHalfM3: number;
  readonly events: readonly GrowthEvent[];
  /** Time at which the mass-equivalent radius reaches the target, s; null if not reached. */
  readonly timeToTargetS: number | null;
  /** The state at the start of the last event: crystal, fills, field and the operator solved. */
  readonly final: {
    readonly filled: Uint8Array;
    readonly fill: Float64Array;
    readonly u: Float64Array;
    readonly operator: AxiOperator;
  };
  readonly ledger: GrowthLedger;
}

function solveRecord(result: PcgResult): GrowthSolveRecord {
  return {
    converged: result.converged,
    failure: result.failure,
    iterations: result.iterations,
    restarts: result.restarts,
    relativeScaledResidual: result.relativeScaledResidual,
    relativeResidual: result.relativeResidual,
    uptakeErrorBound: result.uptakeErrorBound,
    balance: result.balance,
    uptakeHalf: result.uptake,
    inflowHalf: result.inflow,
  };
}

function newtonSolveRecord(result: NewtonResult | TopTerraceNewtonResult | SteppedNewtonResult): GrowthSolveRecord {
  return {
    converged: result.converged,
    failure: result.failure,
    iterations: result.iterations,
    restarts: result.restarts,
    relativeScaledResidual: result.relativeScaledResidual,
    relativeResidual: result.relativeResidual,
    uptakeErrorBound: result.uptakeErrorBound,
    balance: result.balance,
    uptakeHalf: result.uptake,
    inflowHalf: result.inflow,
    newton: {
      steps: result.newtonSteps,
      innerIterations: result.steps.map((step) => step.innerIterations),
      innerRestarts: result.steps.map((step) => step.innerRestarts),
      outerMeasures: result.outerMeasures,
      enclosedVaporCells: result.enclosedVaporCells,
    },
  };
}

/** Sum of f V over the empty cells, half plane, m^3. */
function partialVolume(operator: AxiOperator, fill: Float64Array): number {
  let sum = 0;
  for (let p = 0; p < operator.n; p++) {
    const f = fill[p] as number;
    if (f !== 0) sum += f * (operator.volume[p] as number);
  }
  return sum;
}

// ---------------------------------------------------------------------------------------------
// The end-time records (WP4 V4 protocol, items 1 and 3).

/** The rim top at a solve (V4 item 5): its row and cells, and its outer cell's surface value. */
export interface TimedRimTop {
  /** Row j of the run and its first and last cell i. */
  readonly line: number;
  readonly first: number;
  readonly last: number;
  /** The outer cell (its largest r), (i, j). */
  readonly outerCell: readonly [number, number];
  /** That cell's surface value s_P at the solve, from the solver's closure. */
  readonly surface: number;
}

export interface TimedGrowthEvent {
  readonly index: number;
  /** Time at the start of the step, s. */
  readonly timeS: number;
  /** Step length, s: to the earliest completion, to the end time on the cut, zero on a failed solve. */
  readonly stepS: number;
  readonly solve: GrowthSolveRecord;
  /** Boundary cells (empty cells with a crystal face) during the step. */
  readonly boundaryCells: number;
  /** Half plane, m^3, at the start of the step. */
  readonly completedVolumeHalfM3: number;
  readonly partialVolumeHalfM3: number;
  /** Cells completed at the end of the step, (i, j, f reached); empty on the cut and a failed solve. */
  readonly completed: ReadonlyArray<readonly [number, number, number]>;
  /** Sum of (1 - f) V over this event's completions, half plane, m^3. */
  readonly creditHalfM3: number;
  /** How the step ended: at the earliest completion, cut at the end time, or not taken (failed solve). */
  readonly end: "completion" | "cut" | "not-converged";
  /** Fills that rounding would have taken above one, held at one by the cut; zero on every other event. */
  readonly heldAtOne: number;
  /** The fills at the solve, before the step: every cell with a non-zero fill, in index order. */
  readonly fills: { readonly cells: Int32Array; readonly values: Float64Array };
  /** The top-terrace runs of the occupancy at this solve, in terrace.ts's order. */
  readonly topRuns: readonly TerraceRun[];
  /** The rim top at this solve, or null when there is none. */
  readonly rimTop: TimedRimTop | null;
  /** Each Newton step of the solve (V1b item 3, "Reported"); null for the V1-V3 arms. */
  readonly newtonSteps: readonly NewtonStepRecord[] | null;
  /** slope only (January check 12): every facing cell's fill, t and g at this solve; absent for every other arm. */
  readonly slope?: TimedSlopeRecord;
}

/** Every facing boundary cell of a slope solve, in index order, with its fill, t and g at the solve (January item 1). */
export interface TimedSlopeRecord {
  readonly cells: Int32Array;
  /** The cell's own fill at the solve, before the step. */
  readonly fills: Float64Array;
  /** t, from the occupancy and fills at the solve. */
  readonly tilts: Float64Array;
  /** g(t), held through the solve, the step and any readout in it. */
  readonly g: Float64Array;
}

/** A published state's laws under all-top or slope, from the state's solve (January items 2 and 3). */
export interface TimedSteppedState {
  /** The arm's law of every boundary cell (TERRACE_LAW_*): all-top's classification's, or slope's by class. */
  readonly law: Uint8Array;
  /** slope: t and g of every cell at the state's solve, zero off the facing cells; null under all-top. */
  readonly tilt: Float64Array | null;
  readonly g: Float64Array | null;
}

/** A published state (V4 item 1): at a readout time, or at the end time. */
export interface TimedGrowthState {
  readonly timeS: number;
  /** The event whose solve this state holds: its field and operator are that solve's. */
  readonly eventIndex: number;
  readonly filled: Uint8Array;
  readonly fill: Float64Array;
  readonly u: Float64Array;
  readonly operator: AxiOperator;
  /**
   * terrace.ts's classification of this occupancy: the law-bearing one under top-terrace and all-top
   * (stepped.ts's, every run a top terrace), a record otherwise (slope's laws are in `stepped`).
   */
  readonly classification: TerraceClassification;
  /** Every boundary cell's surface value s_P at the solve, from the solver's closure; zero elsewhere. */
  readonly surface: Float64Array;
  /** Fills held at one when this state's fills were advanced (expected zero). */
  readonly heldAtOne: number;
  readonly ledger: GrowthLedger;
  /** all-top and slope only: the laws (and slope's t and g) of the state's solve; absent for every other arm. */
  readonly stepped?: TimedSteppedState;
}

/** Check 5's two starts of a top-terrace start body (V4 item 3, "Starts"). */
export interface TopTerraceStartCheck {
  /** The constant arm at coefficient one and its own solve from u = 0 (solvePcg on assembleOperator). */
  readonly constantArm: { readonly arm: { readonly kind: "constant"; readonly alphaHK: number }; readonly result: PcgResult };
  /** The start body's top-terrace solve from that field; null when the constant arm's solve did not converge. */
  readonly fromConstantArm: TopTerraceNewtonResult | null;
}

export interface TimedStartCheck extends TopTerraceStartCheck {
  /** The first event's solve, from u = 0, with its converged field as solved (a copy). */
  readonly fromZero: TopTerraceNewtonResult;
}

/** Check 5's two starts of an all-top or slope start body (January item 4). */
export interface SteppedStartCheck {
  /** The constant arm at coefficient one and its own solve from u = 0 (solvePcg on assembleOperator). */
  readonly constantArm: { readonly arm: { readonly kind: "constant"; readonly alphaHK: number }; readonly result: PcgResult };
  /** The start body's stepped solve from that field; null when the constant arm's solve did not converge. */
  readonly fromConstantArm: SteppedNewtonResult | null;
}

export interface TimedSteppedStartCheck extends SteppedStartCheck {
  /** The first event's solve, from u = 0, with its converged field as solved (a copy). */
  readonly fromZero: SteppedNewtonResult;
}

export interface TimedGrowthProblem {
  readonly grid: AxiGrid;
  /** The start crystal. Not modified. */
  readonly filled: Uint8Array;
  readonly arm: AxiArm;
  readonly conditions: AxiConditions;
  readonly outer: AxiOuter;
  /** t_end, s. */
  readonly endTimeS: number;
  /** Readout times inside (0, t_end), strictly increasing; may be empty. */
  readonly readoutTimesS: readonly number[];
  /**
   * Top-terrace, all-top and slope only: the sibling Newton entries' inner sum floor, V1b's 1e-9 or the
   * registered remedy (V4 item 3; January item 4 extends it to the stepped entry).
   */
  readonly innerBalanceFloor?: number;
  /**
   * Opt-in start fill (WP4 V5 protocol, registered 2026-12-01, item 1): one partial fill per cell,
   * each finite with 0 <= f < AXI_COMPLETION_FILL, zero on filled cells and on cells without a
   * crystal face. Absent, every fill starts at zero and every byte is as before.
   */
  readonly initialFill?: Float64Array;
}

export interface TimedGrowthResult {
  /** "reached": the end time was reached; "not-converged": a solve ended in a named failure. */
  readonly status: GrowthStatus;
  readonly failure: GrowthFailure | null;
  readonly arm: AxiArm;
  readonly conditions: AxiConditions;
  readonly outer: AxiOuter;
  readonly physics: AxiPhysics;
  readonly endTimeS: number;
  readonly readoutTimesS: readonly number[];
  /** The inner sum floor the top-terrace, all-top or slope solves ran with; null for every other arm. */
  readonly innerBalanceFloor: number | null;
  /** Start volume-equivalent radius, m (both halves). */
  readonly startRadiusM: number;
  readonly events: readonly TimedGrowthEvent[];
  /** One state per readout time reached, in order. */
  readonly readouts: readonly TimedGrowthState[];
  /** At t_end when reached; at the failed event otherwise. */
  readonly final: TimedGrowthState;
  readonly ledger: GrowthLedger;
  /** Top-terrace only: check 5's starts of the start body; null for every other arm. */
  readonly startCheck: TimedStartCheck | null;
  /** all-top and slope only: check 5's starts of the start body (January item 4); absent for every other arm. */
  readonly steppedStartCheck?: TimedSteppedStartCheck;
}

// ---------------------------------------------------------------------------------------------
// The shared engine.

/** How a growth ends: growCrystal's radius rule, or V4's end time with readouts. */
type GrowthEnd =
  | { readonly kind: "radius"; readonly endRadiusFactor: number }
  | { readonly kind: "time"; readonly endTimeS: number; readonly readoutTimesS: readonly number[] };

interface EngineSetup {
  readonly grid: AxiGrid;
  readonly filled: Uint8Array;
  readonly arm: AxiArm;
  readonly conditions: AxiConditions;
  readonly outer: AxiOuter;
  readonly innerBalanceFloor: number | undefined;
  /** V5 item 1: the start fill, validated by growToTime; undefined for every earlier path. */
  readonly initialFill: Float64Array | undefined;
}

/** What a solve leaves for the end-time records: the occupancy's classification and the closure's s_P. */
interface SolveView {
  readonly classification: TerraceClassification;
  readonly surface: Float64Array;
  readonly newtonSteps: readonly NewtonStepRecord[] | null;
  /** all-top and slope only (January items 1 and 3); absent for every other arm. */
  readonly stepped?: SteppedView;
}

/** The January records of one all-top or slope solve. */
interface SteppedView {
  /** V4's classification of the occupancy (terrace.ts), whose rim top the records report (V4 item 5). */
  readonly registered: TerraceClassification;
  /** The laws (and slope's t and g) a state of this solve publishes. */
  readonly state: TimedSteppedState;
  /** slope: every facing cell's fill, t and g at the solve; null under all-top. */
  readonly slope: TimedSlopeRecord | null;
}

interface EventExtras {
  readonly fills: { readonly cells: Int32Array; readonly values: Float64Array };
  readonly topRuns: readonly TerraceRun[];
  readonly rimTop: TimedRimTop | null;
  readonly newtonSteps: readonly NewtonStepRecord[] | null;
  /** slope only: every facing cell's fill, t and g at the solve. */
  readonly slope?: TimedSlopeRecord;
}

interface EngineOutput {
  readonly status: GrowthStatus;
  readonly failure: GrowthFailure | null;
  readonly physics: AxiPhysics;
  readonly startVolumeHalf: number;
  readonly startRadiusM: number;
  readonly targetRadiusM: number;
  readonly targetVolumeHalf: number;
  readonly events: readonly GrowthEvent[];
  readonly timeToTargetS: number | null;
  readonly filled: Uint8Array;
  readonly fill: Float64Array;
  readonly u: Float64Array;
  readonly operator: AxiOperator;
  readonly ledger: GrowthLedger;
  /** End time only (empty or null under the radius rule). */
  readonly extras: ReadonlyArray<EventExtras & { readonly end: TimedGrowthEvent["end"]; readonly heldAtOne: number }>;
  readonly readouts: readonly TimedGrowthState[];
  readonly time: number;
  readonly lastView: SolveView | null;
  readonly finalHeldAtOne: number;
  readonly firstTopTerrace: TopTerraceNewtonResult | null;
  /** all-top and slope: the first event's solve, its field as solved (a copy); null for every other arm. */
  readonly firstStepped: SteppedNewtonResult | null;
}

/** The surface values of a V1-V3 arm's linear closure at its field, on boundary cells (reported only). */
function linearSurfaces(operator: AxiOperator, field: Float64Array, arm: AxiArm, halfWidthM: number, kineticLengthM: number): Float64Array {
  const surface = new Float64Array(operator.n);
  if (arm.kind !== "constant") return surface;
  for (let p = 0; p < operator.n; p++) {
    if (operator.active[p] !== 1 || (operator.crystalFaces[p] as number) === 0) continue;
    const sigmaP = (field[p] as number) + operator.sigmaInfinity;
    surface[p] = linearSurfaceValue(arm.alphaHK, sigmaP, operator.areaFactor[p] as number, halfWidthM, kineticLengthM);
  }
  return surface;
}

function eventExtras(grid: AxiGrid, fill: Float64Array, view: SolveView): EventExtras {
  const cells: number[] = [];
  const values: number[] = [];
  for (let p = 0; p < fill.length; p++) {
    const f = fill[p] as number;
    if (f === 0) continue;
    cells.push(p);
    values.push(f);
  }
  const topRuns = topTerraceRuns(view.classification);
  const rim = rimTopRun(topRuns);
  return {
    fills: { cells: Int32Array.from(cells), values: Float64Array.from(values) },
    topRuns,
    rimTop:
      rim === null
        ? null
        : {
            line: rim.line,
            first: rim.first,
            last: rim.last,
            outerCell: [rim.last, rim.line],
            surface: view.surface[rim.last + grid.nr * rim.line] as number,
          },
    newtonSteps: view.newtonSteps,
  };
}

/**
 * The records of one all-top or slope solve (January items 1 and 3): its top runs are the
 * law-bearing classification's under all-top and V4's under slope (`classification`), its rim top is
 * V4 item 5's on V4's classification, and under slope every facing cell's fill, t and g at the solve.
 */
function steppedView(grid: AxiGrid, filled: Uint8Array, fill: Float64Array, problem: SteppedProblem, result: SteppedNewtonResult): SolveView {
  const registered = classifyTerraces(grid, filled);
  const slope = problem.slope;
  let record: TimedSlopeRecord | null = null;
  if (slope !== null) {
    const cells: number[] = [];
    for (const p of problem.geometry.boundaryCells) if (problem.law[p] !== TERRACE_LAW_ONE) cells.push(p);
    const facing = Int32Array.from(cells);
    record = {
      cells: facing,
      fills: Float64Array.from(cells, (p) => fill[p] as number),
      tilts: Float64Array.from(cells, (p) => slope.tilt[p] as number),
      g: Float64Array.from(cells, (p) => slope.g[p] as number),
    };
  }
  return {
    classification: problem.classification ?? registered,
    surface: result.surface,
    newtonSteps: result.steps,
    stepped: {
      registered,
      state: { law: problem.law, tilt: slope === null ? null : slope.tilt, g: slope === null ? null : slope.g },
      slope: record,
    },
  };
}

/** eventExtras for an all-top or slope solve: the rim top from V4's classification, and slope's record. */
function steppedEventExtras(grid: AxiGrid, fill: Float64Array, view: SolveView, stepped: SteppedView): EventExtras {
  const extra = eventExtras(grid, fill, view);
  const rim = rimTopRun(topTerraceRuns(stepped.registered));
  return {
    ...extra,
    rimTop:
      rim === null
        ? null
        : {
            line: rim.line,
            first: rim.first,
            last: rim.last,
            outerCell: [rim.last, rim.line],
            surface: view.surface[rim.last + grid.nr * rim.line] as number,
          },
    ...(stepped.slope === null ? {} : { slope: stepped.slope }),
  };
}

function stepGrowth(setup: EngineSetup, end: GrowthEnd): EngineOutput {
  const { grid, arm, conditions, outer } = setup;
  const n = grid.nr * grid.nz;
  const physics = axiPhysics(conditions);
  const sigmaInfinity = conditions.sigmaInfinity;
  const cSat = physics.cSatPerM3;
  const cIce = physics.cIcePerM3;
  const timed = end.kind === "time";
  const halfWidthM = 0.5 * grid.cellSizeM;

  const filled = Uint8Array.from(setup.filled);
  const fill = new Float64Array(n);
  // V5 item 1: the start fill, validated by growToTime. Only non-zero values are copied, so every
  // zero fill is +0; absent, every fill starts at zero as before.
  const initialFill = setup.initialFill;
  if (initialFill !== undefined) {
    for (let p = 0; p < n; p++) {
      const f = initialFill[p] as number;
      if (f !== 0) fill[p] = f;
    }
  }
  let field: Float64Array = new Float64Array(n);

  // The uniform-facet arm's geometry (its operator depends on the field); null for every other arm,
  // whose operator is assembled here exactly as before. The top-terrace arm's problem, rebuilt from
  // the occupancy before every solve.
  const uniform: AxiUniformFacetArm | null = arm.kind === "uniform-facet" ? arm : null;
  const law = uniform === null ? null : facetLaw(uniform, conditions.tempC);
  const terraceArm: AxiTopTerraceArm | null = arm.kind === "top-terrace" ? arm : null;
  let terrace: TopTerraceProblem | null =
    terraceArm === null ? null : topTerraceProblem(grid, filled, physics, outer, sigmaInfinity, terraceArm, conditions.tempC);
  // January's arms: the event's problem from the occupancy and the fills at its solve (here the start
  // fills), rebuilt before every later solve; null for every other arm.
  const steppedArm: AxiSteppedArm | null = isSteppedArm(arm) ? arm : null;
  let stepped: SteppedProblem | null =
    steppedArm === null ? null : steppedProblem(grid, filled, fill, physics, outer, sigmaInfinity, steppedArm, conditions.tempC);
  let geometry = uniform === null ? null : assembleCrystalGeometry(grid, filled, physics, outer, sigmaInfinity);
  let operator =
    stepped !== null
      ? stepped.geometry.base
      : terrace !== null
        ? terrace.geometry.base
        : geometry === null
          ? assembleOperator(grid, filled, physics, arm, outer, sigmaInfinity)
          : geometry.base;
  let startVolumeHalf = 0;
  for (let p = 0; p < n; p++) if (filled[p] === 1) startVolumeHalf += operator.volume[p] as number;
  if (!(startVolumeHalf > 0)) throw new Error("solver-axi growth: the start crystal is empty");
  // V5 item 1: the start fill's volume, summed as each event's partial volume is (so the first
  // event's partial volume equals it); exactly +0 without a start fill. It joins the start term.
  const initialFillHalf = initialFill === undefined ? 0 : partialVolume(operator, fill);
  const startRadiusM = Math.cbrt((3 * 2 * startVolumeHalf) / (4 * Math.PI));
  const targetRadiusM = end.kind === "radius" ? end.endRadiusFactor * startRadiusM : Number.NaN;
  const targetVolumeHalf = end.kind === "radius" ? ((4 / 3) * Math.PI * targetRadiusM ** 3) / 2 : Number.NaN;

  let completedVolumeHalf = startVolumeHalf;
  let creditsHalf = 0;
  let suppliedHalf = 0;
  let time = 0;
  const events: GrowthEvent[] = [];
  const extras: Array<EventExtras & { readonly end: TimedGrowthEvent["end"]; readonly heldAtOne: number }> = [];
  const readouts: TimedGrowthState[] = [];
  let nextReadout = 0;
  let lastView: SolveView | null = null;
  let finalHeldAtOne = 0;
  let firstTopTerrace: TopTerraceNewtonResult | null = null;
  let firstStepped: SteppedNewtonResult | null = null;
  const rate = new Float64Array(n);
  const reached = new Float64Array(n);
  let status: GrowthStatus | null = null;
  let failure: GrowthFailure | null = null;
  let timeToTargetS: number | null = null;

  for (let index = 0; status === null; index++) {
    let converged: boolean;
    let solveFailure: GrowthFailure | null;
    let solve: GrowthSolveRecord;
    let view: SolveView | null = null;
    if (terrace !== null && terraceArm !== null) {
      // Reclassified, with the faces and area factors, after every completion event and before this solve.
      if (index > 0) terrace = topTerraceProblem(grid, filled, physics, outer, sigmaInfinity, terraceArm, conditions.tempC);
      // The same warm start; the sibling Newton entry refuses enclosed vapor before it starts.
      for (let p = 0; p < n; p++) if (filled[p] === 1) field[p] = 0;
      const result = solveTopTerrace(terrace, field, { innerBalanceFloor: setup.innerBalanceFloor });
      // The first event's converged field, as solved (completions later zero cells of the live field).
      if (index === 0) firstTopTerrace = { ...result, u: Float64Array.from(result.u) };
      operator = result.operator;
      field = result.u;
      solve = newtonSolveRecord(result);
      converged = result.converged;
      solveFailure = result.failure;
      if (timed) view = { classification: terrace.classification, surface: result.surface, newtonSteps: result.steps };
    } else if (stepped !== null && steppedArm !== null) {
      // January items 3 and 4: reclassified, with the faces, the arm's laws and F and, under slope, every
      // facing cell's t and g from this occupancy and these fills, after every completion event and before
      // this solve; g is held through the solve, the step and any readout in it.
      if (index > 0) stepped = steppedProblem(grid, filled, fill, physics, outer, sigmaInfinity, steppedArm, conditions.tempC);
      // The same warm start; the stepped entry refuses enclosed vapor before it starts.
      for (let p = 0; p < n; p++) if (filled[p] === 1) field[p] = 0;
      const result = solveStepped(stepped, field, { innerBalanceFloor: setup.innerBalanceFloor });
      // The first event's converged field, as solved (completions later zero cells of the live field).
      if (index === 0) firstStepped = { ...result, u: Float64Array.from(result.u) };
      operator = result.operator;
      field = result.u;
      solve = newtonSolveRecord(result);
      converged = result.converged;
      solveFailure = result.failure;
      if (timed) view = steppedView(grid, filled, fill, stepped, result);
    } else if (geometry === null || uniform === null || law === null) {
      if (index > 0) operator = assembleOperator(grid, filled, physics, arm, outer, sigmaInfinity);
      // Warm start: the previous field, zero on filled cells (the first solve starts from zero).
      for (let p = 0; p < n; p++) if (filled[p] === 1) field[p] = 0;
      const result = solvePcg(operator, field);
      field = result.u;
      solve = solveRecord(result);
      converged = result.converged;
      solveFailure = AXI_PCG_ITERATION_LIMIT_FAILURE;
      if (timed) {
        view = {
          classification: classifyTerraces(grid, filled),
          surface: linearSurfaces(operator, field, arm, halfWidthM, physics.kineticLengthM),
          newtonSteps: null,
        };
      }
    } else {
      if (index > 0) geometry = assembleCrystalGeometry(grid, filled, physics, outer, sigmaInfinity);
      // The same warm start; Newton refuses enclosed vapor before it starts.
      for (let p = 0; p < n; p++) if (filled[p] === 1) field[p] = 0;
      const result = solveNewton({ geometry, physics, arm: uniform, law }, field);
      operator = result.operator;
      field = result.u;
      solve = newtonSolveRecord(result);
      converged = result.converged;
      solveFailure = result.failure;
      if (timed) view = { classification: classifyTerraces(grid, filled), surface: result.surface, newtonSteps: result.steps };
    }
    const completedHalf = completedVolumeHalf;
    const partialHalf = partialVolume(operator, fill);
    let boundaryCells = 0;
    for (let p = 0; p < n; p++) if (operator.active[p] === 1 && (operator.crystalG[p] as number) > 0) boundaryCells++;
    const extra =
      view === null ? null : view.stepped === undefined ? eventExtras(grid, fill, view) : steppedEventExtras(grid, fill, view, view.stepped);
    if (view !== null) lastView = view;
    if (!converged) {
      status = "not-converged";
      failure = solveFailure;
      events.push({
        index,
        timeS: time,
        stepS: 0,
        solve,
        boundaryCells,
        completedVolumeHalfM3: completedVolumeHalf,
        partialVolumeHalfM3: partialHalf,
        completed: [],
        creditHalfM3: 0,
        reachesTarget: false,
      });
      if (extra !== null) extras.push({ ...extra, end: "not-converged", heldAtOne: 0 });
      break;
    }

    // Uptake of each boundary cell and the earliest completion.
    let totalRate = 0;
    let earliest = Infinity;
    for (let p = 0; p < n; p++) {
      rate[p] = 0;
      if (operator.active[p] !== 1) continue;
      const conductance = operator.crystalG[p] as number;
      if (!(conductance > 0)) {
        // V4 item 2: under the top-terrace arm a non-positive uptake stops the growth with this
        // error, a facet-law boundary cell whose coefficient is zero (cell value at or below zero)
        // included; the other arms keep their path, which skips such a cell.
        if (terraceArm !== null && (operator.crystalFaces[p] as number) !== 0) {
          throw new Error(`solver-axi growth: non-positive uptake 0 at cell ${p} (a top-terrace boundary cell with zero conductance)`);
        }
        // January item 3 ("Engine"): the same stop under all-top and slope.
        if (steppedArm !== null && (operator.crystalFaces[p] as number) !== 0) {
          throw new Error(`solver-axi growth: non-positive uptake 0 at cell ${p} (a boundary cell of the ${steppedArm.kind} arm with zero conductance)`);
        }
        continue;
      }
      const uptake = cSat * conductance * ((field[p] as number) + sigmaInfinity);
      if (!(uptake > 0)) throw new Error(`solver-axi growth: non-positive uptake ${String(uptake)} at cell ${p}`);
      rate[p] = uptake;
      totalRate += uptake;
      const toComplete = ((1 - (fill[p] as number)) * cIce * (operator.volume[p] as number)) / uptake;
      if (toComplete < earliest) earliest = toComplete;
    }
    if (!(earliest > 0) || !Number.isFinite(earliest)) {
      throw new Error(`solver-axi growth: no positive completion time at event ${index}`);
    }
    const massRateHalf = totalRate / cIce;
    const massNow = completedVolumeHalf + partialHalf;

    if (end.kind === "radius") {
      // The target is reached inside this step: interpolate, and end with this state.
      if (massNow + massRateHalf * earliest >= targetVolumeHalf) {
        const step = (targetVolumeHalf - massNow) / massRateHalf;
        timeToTargetS = time + step;
        status = "reached";
        events.push({
          index,
          timeS: time,
          stepS: step,
          solve,
          boundaryCells,
          completedVolumeHalfM3: completedVolumeHalf,
          partialVolumeHalfM3: partialHalf,
          completed: [],
          creditHalfM3: 0,
          reachesTarget: true,
        });
        break;
      }
    } else {
      if (view === null || extra === null) throw new Error("solver-axi growth: an end-time event has no record");
      // Readouts inside this step: the fills advanced to the readout time on a copy, no completion.
      while (nextReadout < end.readoutTimesS.length && earliest >= (end.readoutTimesS[nextReadout] as number) - time) {
        const readoutTime = end.readoutTimesS[nextReadout] as number;
        const remaining = readoutTime - time;
        const fillAt = Float64Array.from(fill);
        let held = 0;
        for (let p = 0; p < n; p++) {
          const uptake = rate[p] as number;
          if (uptake === 0) continue;
          let f = (fill[p] as number) + (uptake * remaining) / (cIce * (operator.volume[p] as number));
          if (f > 1) {
            f = 1;
            held++;
          }
          fillAt[p] = f;
        }
        const supplied = suppliedHalf + massRateHalf * remaining;
        const partial = partialVolume(operator, fillAt);
        const imbalance = completedVolumeHalf + partial - creditsHalf - (startVolumeHalf + initialFillHalf + supplied);
        readouts.push({
          timeS: readoutTime,
          eventIndex: index,
          filled: Uint8Array.from(filled),
          fill: fillAt,
          u: Float64Array.from(field),
          operator,
          classification: view.classification,
          surface: view.surface,
          heldAtOne: held,
          ledger: {
            startVolumeHalfM3: startVolumeHalf,
            ...(initialFill === undefined ? {} : { initialFillVolumeHalfM3: initialFillHalf }),
            completedVolumeHalfM3: completedVolumeHalf,
            partialVolumeHalfM3: partial,
            creditsHalfM3: creditsHalf,
            suppliedHalfM3: supplied,
            imbalanceOverStart: imbalance / startVolumeHalf,
          },
          // January: the solve's laws and g, held through this readout (absent for every other arm).
          ...(view.stepped === undefined ? {} : { stepped: view.stepped.state }),
        });
        nextReadout++;
      }
      // The step whose earliest completion would reach or pass t_end is cut at t_end.
      const remaining = end.endTimeS - time;
      if (earliest >= remaining) {
        let held = 0;
        for (let p = 0; p < n; p++) {
          const uptake = rate[p] as number;
          if (uptake === 0) continue;
          let f = (fill[p] as number) + (uptake * remaining) / (cIce * (operator.volume[p] as number));
          if (f > 1) {
            f = 1;
            held++;
          }
          fill[p] = f;
        }
        suppliedHalf += massRateHalf * remaining;
        events.push({
          index,
          timeS: time,
          stepS: remaining,
          solve,
          boundaryCells,
          completedVolumeHalfM3: completedVolumeHalf,
          partialVolumeHalfM3: partialHalf,
          completed: [],
          creditHalfM3: 0,
          reachesTarget: false,
        });
        extras.push({ ...extra, end: "cut", heldAtOne: held });
        finalHeldAtOne = held;
        time = end.endTimeS;
        status = "reached";
        break;
      }
    }

    // Advance exactly to the earliest completion, shortened by rounding only if a fill would pass one.
    let step = earliest;
    let shortenings = 0;
    for (;;) {
      let over = false;
      for (let p = 0; p < n; p++) {
        const uptake = rate[p] as number;
        if (uptake === 0) continue;
        const f = (fill[p] as number) + (uptake * step) / (cIce * (operator.volume[p] as number));
        reached[p] = f;
        if (f > 1) over = true;
      }
      if (!over) break;
      if (++shortenings > MAX_STEP_SHORTENINGS) {
        throw new Error(`solver-axi growth: a fill stays above one at event ${index}`);
      }
      step -= step * 2 ** -52;
    }
    const completed: Array<[number, number, number]> = [];
    let creditHalf = 0;
    for (let p = 0; p < n; p++) {
      if ((rate[p] as number) === 0) continue;
      const f = reached[p] as number;
      if (f >= AXI_COMPLETION_FILL) {
        const volume = operator.volume[p] as number;
        filled[p] = 1;
        fill[p] = 0;
        field[p] = 0;
        completedVolumeHalf += volume;
        creditHalf += (1 - f) * volume;
        completed.push([p % grid.nr, Math.floor(p / grid.nr), f]);
      } else {
        fill[p] = f;
      }
    }
    if (completed.length === 0) throw new Error(`solver-axi growth: no cell completed at event ${index}`);
    creditsHalf += creditHalf;
    suppliedHalf += massRateHalf * step;
    events.push({
      index,
      timeS: time,
      stepS: step,
      solve,
      boundaryCells,
      completedVolumeHalfM3: completedHalf,
      partialVolumeHalfM3: partialHalf,
      completed,
      creditHalfM3: creditHalf,
      reachesTarget: false,
    });
    if (extra !== null) extras.push({ ...extra, end: "completion", heldAtOne: 0 });
    time += step;
  }

  const finalPartial = partialVolume(operator, fill);
  const imbalance = completedVolumeHalf + finalPartial - creditsHalf - (startVolumeHalf + initialFillHalf + suppliedHalf);
  return {
    status: status as GrowthStatus,
    failure,
    physics,
    startVolumeHalf,
    startRadiusM,
    targetRadiusM,
    targetVolumeHalf,
    events,
    timeToTargetS,
    filled,
    fill,
    u: field,
    operator,
    ledger: {
      startVolumeHalfM3: startVolumeHalf,
      ...(initialFill === undefined ? {} : { initialFillVolumeHalfM3: initialFillHalf }),
      completedVolumeHalfM3: completedVolumeHalf,
      partialVolumeHalfM3: finalPartial,
      creditsHalfM3: creditsHalf,
      suppliedHalfM3: suppliedHalf,
      imbalanceOverStart: imbalance / startVolumeHalf,
    },
    extras,
    readouts,
    time,
    lastView,
    finalHeldAtOne,
    firstTopTerrace,
    firstStepped,
  };
}

/** Grow the crystal by event stepping until its mass-equivalent radius reaches the target. */
export function growCrystal(problem: GrowthProblem): GrowthResult {
  validateArm(problem.arm);
  if (problem.arm.kind === "top-terrace") {
    throw new Error("solver-axi growth: the top-terrace arm grows to an end time (growToTime), not by growCrystal's radius rule");
  }
  if (problem.arm.kind === "all-top" || problem.arm.kind === "slope" || problem.arm.kind === "corner-basal") {
    throw new Error(`solver-axi growth: the ${problem.arm.kind} arm grows to an end time (growToTime), not by growCrystal's radius rule`);
  }
  // V5 item 1: a start fill is growToTime's input. GrowthProblem has no such field, but a caller
  // holding a wider object could hand one over; it is refused by name, never ignored, since the
  // radius rule's R0 excludes the fill.
  if ((problem as GrowthProblem & { readonly initialFill?: unknown }).initialFill !== undefined) {
    throw new Error("solver-axi growth: growCrystal takes no start fill (initialFill): its radius rule's R0 excludes the fill; grow to an end time (growToTime)");
  }
  const { grid, arm, conditions, outer } = problem;
  if (!Number.isFinite(problem.endRadiusFactor) || problem.endRadiusFactor <= 1) {
    throw new Error("solver-axi growth: the end radius factor must be finite and above one");
  }
  const n = grid.nr * grid.nz;
  if (problem.filled.length !== n) throw new Error("solver-axi growth: occupancy does not match the grid");
  const grown = stepGrowth(
    { grid, filled: problem.filled, arm, conditions, outer, innerBalanceFloor: undefined, initialFill: undefined },
    { kind: "radius", endRadiusFactor: problem.endRadiusFactor },
  );
  return {
    status: grown.status,
    failure: grown.failure,
    arm,
    conditions,
    outer,
    physics: grown.physics,
    endRadiusFactor: problem.endRadiusFactor,
    startRadiusM: grown.startRadiusM,
    targetRadiusM: grown.targetRadiusM,
    targetVolumeHalfM3: grown.targetVolumeHalf,
    events: grown.events,
    timeToTargetS: grown.timeToTargetS,
    final: { filled: grown.filled, fill: grown.fill, u: grown.u, operator: grown.operator },
    ledger: grown.ledger,
  };
}

// ---------------------------------------------------------------------------------------------
// The end-time export and check 5's second start (WP4 V4 protocol, item 3).

/**
 * Check 5's second start (V4 item 3, "Starts"): the start body's converged field under the
 * constant arm at coefficient one (the window F on every boundary cell, solvePcg from u = 0, as
 * that arm's own path), and the top-terrace solve of the same body from that field.
 */
export function topTerraceStartCheck(
  grid: AxiGrid,
  filled: Uint8Array,
  conditions: AxiConditions,
  outer: AxiOuter,
  arm: AxiTopTerraceArm,
  innerBalanceFloor?: number,
): TopTerraceStartCheck {
  validateArm(arm);
  if (arm.kind !== "top-terrace") throw new Error("solver-axi growth: check 5's second start is the top-terrace arm's");
  const physics = axiPhysics(conditions);
  const constantArm = { kind: "constant", alphaHK: 1 } as const;
  const operator = assembleOperator(grid, filled, physics, constantArm, outer, conditions.sigmaInfinity);
  const linear = solvePcg(operator, new Float64Array(operator.n));
  const problem = topTerraceProblem(grid, filled, physics, outer, conditions.sigmaInfinity, arm, conditions.tempC);
  return {
    constantArm: { arm: constantArm, result: linear },
    fromConstantArm: linear.converged ? solveTopTerrace(problem, linear.u, { innerBalanceFloor }) : null,
  };
}

/**
 * Check 5's second start under all-top or slope (January item 4): the start body's converged field
 * under the constant arm at coefficient one (the window F on every boundary cell, solvePcg from u = 0,
 * as that arm's own path), and the stepped solve of the same body, with the fills `fill` at its first
 * solve (zero on every registered row), from that field. On the start body all-top is top-terrace and
 * every slope facing cell has t = 0 and g = 0.
 */
export function steppedStartCheck(
  grid: AxiGrid,
  filled: Uint8Array,
  fill: Float64Array,
  conditions: AxiConditions,
  outer: AxiOuter,
  arm: AxiSteppedArm,
  innerBalanceFloor?: number,
): SteppedStartCheck {
  validateArm(arm);
  if (!isSteppedArm(arm)) throw new Error("solver-axi growth: this check 5 second start is the all-top and slope arms'");
  const physics = axiPhysics(conditions);
  const constantArm = { kind: "constant", alphaHK: 1 } as const;
  const operator = assembleOperator(grid, filled, physics, constantArm, outer, conditions.sigmaInfinity);
  const linear = solvePcg(operator, new Float64Array(operator.n));
  const problem = steppedProblem(grid, filled, fill, physics, outer, conditions.sigmaInfinity, arm, conditions.tempC);
  return {
    constantArm: { arm: constantArm, result: linear },
    fromConstantArm: linear.converged ? solveStepped(problem, linear.u, { innerBalanceFloor }) : null,
  };
}

function requireTimes(endTimeS: number, readoutTimesS: readonly number[]): void {
  if (!Number.isFinite(endTimeS) || endTimeS <= 0) throw new Error("solver-axi growth: the end time must be finite and positive");
  let previous = 0;
  for (const t of readoutTimesS) {
    if (!Number.isFinite(t) || !(t > previous) || !(t < endTimeS)) {
      throw new Error("solver-axi growth: readout times must be finite, strictly increasing and inside (0, end time)");
    }
    previous = t;
  }
}

/**
 * V5 item 1: the start fill is refused unless it holds one finite value per cell with
 * 0 <= f < AXI_COMPLETION_FILL, zero on filled cells and on cells without a crystal face (the axis
 * and the mirror plane are not faces). Each refusal names its clause and the first cell, in index
 * order, that breaks one.
 */
function requireInitialFill(grid: AxiGrid, filled: Uint8Array, initialFill: Float64Array): Float64Array {
  const n = grid.nr * grid.nz;
  if (!(initialFill instanceof Float64Array) || initialFill.length !== n) {
    throw new Error("solver-axi growth: the start fill (initialFill) must hold one value per cell, a Float64Array of the grid's length");
  }
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      const p = i + grid.nr * j;
      const f = initialFill[p] as number;
      if (!Number.isFinite(f)) throw new Error(`solver-axi growth: the start fill is not finite at cell ${p} (${String(f)})`);
      if (!(f >= 0 && f < AXI_COMPLETION_FILL)) {
        throw new Error(`solver-axi growth: the start fill ${String(f)} at cell ${p} lies outside [0, AXI_COMPLETION_FILL)`);
      }
      if (f === 0) continue;
      if (filled[p] === 1) throw new Error(`solver-axi growth: the start fill is not zero on filled cell ${p}`);
      if (crystalFaceMask(grid, filled, i, j) === 0) {
        throw new Error(`solver-axi growth: the start fill is not zero on cell ${p}, which has no crystal face`);
      }
    }
  }
  return initialFill;
}

/**
 * Grow the crystal by event stepping to `endTimeS`, with a state at each readout time (V4 item 3,
 * "Growth"). Every arm takes its own solve path; the top-terrace arm is reclassified before every
 * solve and solved by the sibling Newton entry, and January's all-top and slope arms likewise by the
 * stepped entry, with slope's g from the fills at each solve. An opt-in start fill (V5 item 1) sets
 * the fills at the start.
 */
export function growToTime(problem: TimedGrowthProblem): TimedGrowthResult {
  validateArm(problem.arm);
  const { grid, arm, conditions, outer } = problem;
  requireTimes(problem.endTimeS, problem.readoutTimesS);
  const n = grid.nr * grid.nz;
  if (problem.filled.length !== n) throw new Error("solver-axi growth: occupancy does not match the grid");
  const steppedArm: AxiSteppedArm | null = isSteppedArm(arm) ? arm : null;
  if (arm.kind !== "top-terrace" && steppedArm === null && problem.innerBalanceFloor !== undefined) {
    throw new Error(
      "solver-axi growth: the inner sum floor is the top-terrace entry's parameter (and the stepped entry's, under all-top and slope); " +
        "the other arms keep their paths",
    );
  }
  const innerBalanceFloor = arm.kind === "top-terrace" || steppedArm !== null ? topTerraceBalanceFloor(problem.innerBalanceFloor) : null;
  // V5 item 1: refused after the earlier refusals and before any solve; absent, the engine starts
  // from zero fills as before.
  const initialFill = problem.initialFill === undefined ? undefined : requireInitialFill(grid, problem.filled, problem.initialFill);
  const readoutTimesS = [...problem.readoutTimesS];
  const starts = arm.kind === "top-terrace" ? topTerraceStartCheck(grid, problem.filled, conditions, outer, arm, innerBalanceFloor ?? undefined) : null;
  // January item 4: check 5's second start, on the start body with the fills of the first solve.
  const steppedStarts =
    steppedArm === null
      ? null
      : steppedStartCheck(grid, problem.filled, initialFill ?? new Float64Array(n), conditions, outer, steppedArm, innerBalanceFloor ?? undefined);
  const grown = stepGrowth(
    { grid, filled: problem.filled, arm, conditions, outer, innerBalanceFloor: innerBalanceFloor ?? undefined, initialFill },
    { kind: "time", endTimeS: problem.endTimeS, readoutTimesS },
  );
  const lastView = grown.lastView;
  if (lastView === null || grown.extras.length !== grown.events.length) {
    throw new Error("solver-axi growth: an end-time growth lost its records");
  }
  const events: TimedGrowthEvent[] = grown.events.map((event, k) => {
    const extra = grown.extras[k] as (typeof grown.extras)[number];
    return {
      index: event.index,
      timeS: event.timeS,
      stepS: event.stepS,
      solve: event.solve,
      boundaryCells: event.boundaryCells,
      completedVolumeHalfM3: event.completedVolumeHalfM3,
      partialVolumeHalfM3: event.partialVolumeHalfM3,
      completed: event.completed,
      creditHalfM3: event.creditHalfM3,
      end: extra.end,
      heldAtOne: extra.heldAtOne,
      fills: extra.fills,
      topRuns: extra.topRuns,
      rimTop: extra.rimTop,
      newtonSteps: extra.newtonSteps,
      // January check 12: slope's facing cells with their fill, t and g (absent for every other arm).
      ...(extra.slope === undefined ? {} : { slope: extra.slope }),
    };
  });
  const lastEvent = events[events.length - 1] as TimedGrowthEvent;
  const first = grown.firstTopTerrace;
  const firstStepped = grown.firstStepped;
  if (steppedStarts !== null && firstStepped === null) throw new Error("solver-axi growth: an all-top or slope growth lost its first solve");
  return {
    status: grown.status,
    failure: grown.failure,
    arm,
    conditions,
    outer,
    physics: grown.physics,
    endTimeS: problem.endTimeS,
    readoutTimesS,
    innerBalanceFloor,
    startRadiusM: grown.startRadiusM,
    events,
    readouts: grown.readouts,
    final: {
      timeS: grown.time,
      eventIndex: lastEvent.index,
      filled: grown.filled,
      fill: grown.fill,
      u: grown.u,
      operator: grown.operator,
      classification: lastView.classification,
      surface: lastView.surface,
      heldAtOne: grown.finalHeldAtOne,
      ledger: grown.ledger,
      ...(lastView.stepped === undefined ? {} : { stepped: lastView.stepped.state }),
    },
    ledger: grown.ledger,
    startCheck: starts === null || first === null ? null : { fromZero: first, ...starts },
    ...(steppedStarts === null || firstStepped === null ? {} : { steppedStartCheck: { fromZero: firstStepped, ...steppedStarts } }),
  };
}

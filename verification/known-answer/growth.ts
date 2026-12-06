// Numerics verification only (decision 0063 item 4): K5, the growing ball (K5 protocol of
// docs/plans/phase10-two-month-program-nov30.md, registered 2026-12-06 before any K5 code). The
// builder, the driver, the observables, the scoring and the table. K5 runs following an unmatched
// (iii): decision 0065's test (iii) did not match on c00625, and the maker answered "Yes, run K5".
// Test hooks impose a constant alphaHK and the start ball, so no record is evidence about
// attachment kinetics, morphology or agreement with measurement. The table recomputes every value
// from the per-update rows and reads no score from a record (Rule 9). Pure module: no Node APIs;
// main.ts does the file I/O.

import { coordsOf, domainCenter, isD6hInvariantSet, type Dims } from "@vcc/core";
import { LKSolver, type LKSolverOptions, type LKUpdateKind } from "@vcc/solver-cpu";
import { growthReferenceTime, type GrowthReferenceConditions } from "./growth-reference.ts";
import { continuumBody, inPlaneSquared, shapeSites, SITE_VOLUME_CELLS } from "./shapes.ts";
import { KNOWN_ANSWER_CONDITIONS, KNOWN_ANSWER_LABEL } from "./static-solve.ts";

export const K5_SCHEMA = "phase10-known-answer-growth-v1" as const;
export const K5_TABLE_SCHEMA = "phase10-known-answer-growth-table-v1" as const;
export const K5_FOLLOWING = "following an unmatched (iii)" as const;
export const K5_CLAIM_BOUNDARY =
  "Numerics verification of growth under event stepping and accelerated relaxation, with test hooks " +
  "(a constant alphaHK and the start ball), following an unmatched (iii): decision 0065's test (iii) " +
  "did not match on c00625. Not evidence about attachment kinetics, morphology or agreement with " +
  "measurement (decision 0063 item 4).";

/** Item 1: two arms, the same in everything but the surface policy. */
export const K5_ARMS = {
  "k5-v7": "balance-hv-facet-v7",
  "k5-v6": "aggregate-hv-g1h1-v6",
} as const;
export type K5Arm = keyof typeof K5_ARMS;
export type K5Policy = (typeof K5_ARMS)[K5Arm];
export const K5_ARM_IDS: readonly K5Arm[] = ["k5-v7", "k5-v6"];
export const K5_MARKED_ARM: K5Arm = "k5-v7";
export const K5_CONTROL_ARM: K5Arm = "k5-v6";

export function isK5Arm(text: string | undefined): text is K5Arm {
  return text === "k5-v7" || text === "k5-v6";
}

/** Item 1: the constant every boundary pixel takes, and the hooks (with the flag that enables them). */
export const K5_ALPHA_HK = 0.1;
export const K5_HOOKS = ["testMode", "testAlphaOverride", "testExtraSeedSites"] as const;
export const K5_PRESSURE_PA = 101_325;
/** Item 3: the solver's default relaxation cap, a convergence cap and not a chunk. */
export const K5_RELAX_MAX_SWEEPS = 200_000;
/** Item 5: the start ball (1,027 sites) and the stop mass, the radius-18 lattice ball's count. */
export const K5_START_RADIUS = 6;
export const K5_START_SITES = 1_027;
export const K5_STOP_RADIUS = 18;
export const K5_STOP_SITES = 28_165;
/** Item 5: the radius-history and shape-drift readouts, in mass-equivalent radius (cells). */
export const K5_HISTORY_RADII: readonly number[] = [9, 12, 15];
export const K5_ERROR_BOUND = 0.1;
export const K5_COMPACT_BOUND = 1.2;
export const K5_LEDGER_TOLERANCE = 1e-9;
/** Item 4's wall cap, decision 0065 item 7's limit. */
export const K5_WALL_CAP_MILLISECONDS = 24 * 3_600_000;
/** Item 2: the registered half extent and the fallback, each with the committed K1 row of its cavity. */
export const K5_REGISTERED_EXTENT = 40;
export const K5_REFERENCE_ROWS: Readonly<Record<number, string>> = { 40: "k1-ball12-a0p1", 36: "k1-ball6-a0p1-k4" };
/** Item 6: groups expected to the stop, the projection's numerator, and the launch limit. */
export const K5_EXPECTED_GROUPS = 1_400;
export const K5_COSTING_LIMIT_HOURS = 15;

// ---------------------------------------------------------------------------------------------
// Builder (items 1 to 3).

/** One growth case: the registered arms use the radius-6 start; the unit tests use smaller cases. */
export interface GrowthCaseSpec {
  readonly surfacePolicy: K5Policy;
  /** Half extent M of the hexPrism domain; the array is (2M+1)^3. */
  readonly extent: number;
  readonly startRadiusCells: number;
}

function requirePositiveInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`${name} must be a positive integer, got ${String(value)}`);
}

export function k5Spec(arm: K5Arm, extent: number = K5_REGISTERED_EXTENT): GrowthCaseSpec {
  if (K5_REFERENCE_ROWS[extent] === undefined) {
    throw new Error(`K5 runs at half extent 40, or 36 by item 2's fallback; got ${String(extent)}`);
  }
  return { surfacePolicy: K5_ARMS[arm], extent, startRadiusCells: K5_START_RADIUS };
}

export function growthDims(extent: number): Dims {
  requirePositiveInteger(extent, "half extent");
  const n = 2 * extent + 1;
  return { nx: n, ny: n, nz: n };
}

/**
 * K1's conditions at 101,325 Pa, the start ball on the centre site with `seedRadius: null`, a
 * constant alphaHK by the test hook, event stepping (no `cflFill` key) and accelerated relaxation,
 * the throwing boundary solve, and the solver's default relaxation cap. K5's own builder: nothing
 * caps a relaxation at a chunk.
 */
export function growthSolverOptions(spec: GrowthCaseSpec): LKSolverOptions {
  requirePositiveInteger(spec.startRadiusCells, "start radius");
  const dims = growthDims(spec.extent);
  const center = domainCenter(dims);
  const conditions = KNOWN_ANSWER_CONDITIONS;
  return {
    surfacePolicy: spec.surfacePolicy,
    dims,
    center,
    domain: conditions.domain,
    farField: conditions.farField,
    tempC: conditions.tempC,
    sigmaInfinity: conditions.sigmaInfinity,
    dxUm: conditions.dxUm,
    pressurePa: K5_PRESSURE_PA,
    relaxTol: conditions.relaxTol,
    divTol: conditions.divTol,
    rngSeed: conditions.rngSeed,
    noiseEpsilon: conditions.noiseEpsilon,
    seedRadius: null,
    testExtraSeedSites: shapeSites(dims, center, { kind: "ball", radiusCells: spec.startRadiusCells }),
    testMode: true,
    testAlphaOverride: () => K5_ALPHA_HK,
    steppingMode: "event",
    relaxationMode: "accelerated",
    boundaryZeroCrossing: "throw",
  };
}

export function buildGrowthCase(spec: GrowthCaseSpec): LKSolver {
  return new LKSolver(growthSolverOptions(spec));
}

// ---------------------------------------------------------------------------------------------
// Observables (item 5).

/** Mass-equivalent radius in cells, with continuumBody's operation order, so R_0 is K1's radius. */
export function radiusOfMass(mass: number): number {
  return Math.cbrt((3 * (mass * SITE_VOLUME_CELLS)) / (4 * Math.PI));
}

/** Sites in the sphere of radius `radiusCells`. */
export function massOfRadius(radiusCells: number): number {
  return (4 * Math.PI * radiusCells * radiusCells * radiusCells) / (3 * SITE_VOLUME_CELLS);
}

/** K1's reference radius of the start ball (protocol item 5: 5.965829289575953 cells). */
export function k5StartRadius(): number {
  const body = continuumBody({ kind: "ball", radiusCells: K5_START_RADIUS }, K5_START_SITES);
  if (body.kind !== "sphere") throw new Error("the start ball's continuum body is not a sphere");
  return body.radius;
}

/** The geometric mass: attached sites plus the fill of every boundary cell, in sites. */
export function geometricMass(solver: LKSolver): number {
  let fills = 0;
  for (const cell of solver.boundaryCells()) fills += solver.f[cell] as number;
  return solver.attachedCount + fills;
}

/** The design probe's measure: boundary cells times a site over the area of the attached sites' sphere. */
export function compactness(boundaryCells: number, attachedSites: number): number {
  const radius = radiusOfMass(attachedSites);
  return (boundaryCells * SITE_VOLUME_CELLS) / (4 * Math.PI * radius * radius);
}

export interface ShapeReadout {
  /** "start", "R9", "R12", "R15" or "stop". */
  readonly at: string;
  /** Index of the update row after which it was read; null at the start. */
  readonly afterRow: number | null;
  readonly attachedSites: number;
  readonly mass: number;
  readonly boundaryCells: number;
  readonly compactness: number;
  /** The largest |dk| over attached sites, and the largest in-plane distance, in cells. */
  readonly largestAxialOffset: number;
  readonly largestInPlaneDistance: number;
  /** Distances of boundary-cell centres from the centre site over the mass-equivalent radius. */
  readonly boundaryDistanceOverRadius: { readonly mean: number; readonly least: number; readonly largest: number };
  /** The whole attached set, exactly (`isD6hInvariantSet`). */
  readonly d6hInvariant: boolean;
}

/** Item 5's shape drift, from exact integer offsets; a numerics readout, never morphology evidence. */
export function shapeReadout(solver: LKSolver, at: string, afterRow: number | null): ShapeReadout {
  const dims = solver.dims;
  const [ic, jc, kc] = solver.center;
  const attached: number[] = [];
  let largestAxial = 0;
  let largestInPlaneSquared = 0;
  for (let cell = 0; cell < solver.a.length; cell++) {
    if (solver.a[cell] !== 1) continue;
    attached.push(cell);
    const [i, j, k] = coordsOf(dims, cell);
    largestAxial = Math.max(largestAxial, Math.abs(k - kc));
    largestInPlaneSquared = Math.max(largestInPlaneSquared, inPlaneSquared(i - ic, j - jc));
  }
  if (attached.length !== solver.attachedCount) throw new Error("attached flags disagree with the attached count");
  const mass = geometricMass(solver);
  const radius = radiusOfMass(mass);
  const boundary = solver.boundaryCells();
  let sum = 0;
  let least = Infinity;
  let largest = 0;
  for (const cell of boundary) {
    const [i, j, k] = coordsOf(dims, cell);
    const distance = Math.sqrt(inPlaneSquared(i - ic, j - jc) + (k - kc) * (k - kc)) / radius;
    sum += distance;
    least = Math.min(least, distance);
    largest = Math.max(largest, distance);
  }
  return {
    at,
    afterRow,
    attachedSites: solver.attachedCount,
    mass,
    boundaryCells: boundary.length,
    compactness: compactness(boundary.length, solver.attachedCount),
    largestAxialOffset: largestAxial,
    largestInPlaneDistance: Math.sqrt(largestInPlaneSquared),
    boundaryDistanceOverRadius: { mean: boundary.length === 0 ? 0 : sum / boundary.length, least, largest },
    d6hInvariant: isD6hInvariantSet(attached, dims, solver.center),
  };
}

// ---------------------------------------------------------------------------------------------
// Driver (item 4).

/** One interface update (item 5's record): what the table recomputes everything from. */
export interface GrowthRow {
  readonly tick: number;
  readonly kind: LKUpdateKind;
  readonly simTimeSeconds: number;
  readonly fillStepSeconds: number;
  readonly attachedSites: number;
  readonly mass: number;
  readonly boundaryCells: number;
  readonly sweeps: number;
  /** The cycle's wall time; no criterion reads it. */
  readonly wallMilliseconds: number;
  readonly fillLedgerIceCells: number;
  readonly holeFillDeficit: number;
  readonly saturationClippedFill: number;
  readonly holeFills: number;
  /** Whether this update's attached cells form a D6h-invariant set (the incremental gate). */
  readonly batchD6h: boolean;
}

export const K5_ROW_COLUMNS = [
  "tick",
  "kind",
  "simTimeSeconds",
  "fillStepSeconds",
  "attachedSites",
  "mass",
  "boundaryCells",
  "sweeps",
  "wallMilliseconds",
  "fillLedgerIceCells",
  "holeFillDeficit",
  "saturationClippedFill",
  "holeFills",
  "batchD6h",
] as const;
type PackedRow = readonly (number | string | boolean)[];

export function packRow(row: GrowthRow): PackedRow {
  return K5_ROW_COLUMNS.map((column) => row[column]);
}

const UPDATE_KINDS: readonly string[] = ["fill-cfl", "topology", "far-field", "step", "stalled"];

/** Unpack and type-check one stored row; a malformed row is refused by name. */
export function unpackRow(packed: unknown, index: number): GrowthRow {
  if (!Array.isArray(packed) || packed.length !== K5_ROW_COLUMNS.length) throw new Error(`row ${index} is not a ${K5_ROW_COLUMNS.length}-column row`);
  const entry: Record<string, unknown> = {};
  K5_ROW_COLUMNS.forEach((column, position) => {
    entry[column] = packed[position];
  });
  for (const column of K5_ROW_COLUMNS) {
    const value = entry[column];
    const ok =
      column === "kind"
        ? typeof value === "string" && UPDATE_KINDS.includes(value)
        : column === "batchD6h"
          ? typeof value === "boolean"
          : typeof value === "number" && Number.isFinite(value);
    if (!ok) throw new Error(`row ${index}: ${column} is missing or malformed`);
  }
  return entry as unknown as GrowthRow;
}

export type GrowthStopReason = "target" | "unconverged" | "error" | "stalled" | "domain-contact" | "wall-cap" | "groups";

export interface GrowthStop {
  readonly reason: GrowthStopReason;
  readonly detail: string;
  readonly error: string | null;
}

export interface GrowthRunOptions {
  /** The registered end: the first update after which the geometric mass reaches this. */
  readonly stopMass: number;
  /** Mass-equivalent radii at which the shape is read, ascending. */
  readonly readoutRadii: readonly number[];
  readonly wallCapMilliseconds: number;
  /** Costing only (item 6): stop once this many groups (R-i1) are complete. */
  readonly groups?: number;
  /** Milliseconds; injected by the tests. */
  readonly clock?: () => number;
  readonly onUpdate?: (row: GrowthRow, index: number) => void;
}

export interface GrowthStart {
  readonly tick: number;
  readonly simTimeSeconds: number;
  readonly attachedSites: number;
  readonly mass: number;
  readonly boundaryCells: number;
}

export interface GrowthRun {
  readonly start: GrowthStart;
  readonly rows: readonly GrowthRow[];
  readonly readouts: readonly ShapeReadout[];
  readonly groupsComplete: number;
  readonly stop: GrowthStop;
  /** The contact guard read at the stop, whatever the stop; null if the stop readout threw. */
  readonly contactAtStop: boolean | null;
  readonly wallMilliseconds: number;
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Item 4: each cycle is one relaxField and, if it converged, one advanceSurface, until the first
 * named stop. A throw anywhere in a cycle or in the stop readout ends the run as `error` with its
 * message, and the record is still written; nothing is retried and no tolerance is relaxed. After
 * an update the stall comes first (a stalled update places no fill, so it never hides a target),
 * then the target (the crossing lies inside the update, before its attachments), then the contact
 * guard, then the costing's groups. The wall cap is read at the start of each cycle; the contact
 * guard is also read at the stop, whatever the stop, and recorded.
 */
export function runGrowth(solver: LKSolver, options: GrowthRunOptions): GrowthRun {
  if (solver.steppingMode !== "event") throw new Error("K5's driver runs event stepping only");
  const clock = options.clock ?? (() => performance.now());
  const began = clock();
  const start: GrowthStart = {
    tick: solver.tick,
    simTimeSeconds: solver.simTimeSeconds,
    attachedSites: solver.attachedCount,
    mass: geometricMass(solver),
    boundaryCells: solver.boundarySize(),
  };
  const rows: GrowthRow[] = [];
  const readouts: ShapeReadout[] = [shapeReadout(solver, "start", null)];
  const pending = [...options.readoutRadii].sort((left, right) => left - right);
  // Groups by R-i1: the cells attached at one simTimeSeconds; complete once time moves past it.
  let groupTimes = 0;
  let lastGroupTime: number | null = null;
  let stop: GrowthStop | null = null;
  while (stop === null) {
    if (clock() - began >= options.wallCapMilliseconds) {
      stop = { reason: "wall-cap", detail: `wall cap of ${options.wallCapMilliseconds} ms reached`, error: null };
      break;
    }
    const cycleStarted = clock();
    let sweeps: number;
    try {
      const relaxation = solver.relaxField();
      sweeps = relaxation.sweeps;
      if (!relaxation.converged) {
        stop = {
          reason: "unconverged",
          detail: `relaxation at tick ${solver.tick} did not converge in ${relaxation.sweeps} sweeps (residual ${String(relaxation.residual)}, divergence ${String(relaxation.divergenceResidual)})`,
          error: null,
        };
        break;
      }
    } catch (error) {
      stop = { reason: "error", detail: `relaxation at tick ${solver.tick} threw`, error: errorText(error) };
      break;
    }
    let surface;
    try {
      surface = solver.advanceSurface();
    } catch (error) {
      stop = { reason: "error", detail: `update after the relaxation of tick ${solver.tick} threw`, error: errorText(error) };
      break;
    }
    try {
      const mode = solver.modeRecord();
      const attachedNow = solver.lastAttached;
      const row: GrowthRow = {
        tick: solver.tick,
        kind: mode.lastUpdateKind as LKUpdateKind,
        simTimeSeconds: solver.simTimeSeconds,
        fillStepSeconds: mode.lastUpdateFillStepSeconds ?? 0,
        attachedSites: solver.attachedCount,
        mass: geometricMass(solver),
        boundaryCells: solver.boundarySize(),
        sweeps,
        wallMilliseconds: clock() - cycleStarted,
        fillLedgerIceCells: solver.fillLedger,
        holeFillDeficit: solver.holeFillDeficit,
        saturationClippedFill: solver.saturationClippedFill,
        holeFills: surface.holeFillCount,
        batchD6h: isD6hInvariantSet(attachedNow, solver.dims, solver.center),
      };
      rows.push(row);
      options.onUpdate?.(row, rows.length - 1);
      while (pending.length > 0 && row.mass >= massOfRadius(pending[0] as number)) {
        readouts.push(shapeReadout(solver, `R${String(pending[0])}`, rows.length - 1));
        pending.shift();
      }
      if (attachedNow.length > 0 && lastGroupTime !== row.simTimeSeconds) {
        groupTimes++;
        lastGroupTime = row.simTimeSeconds;
      }
      const groupsComplete = groupTimes - (lastGroupTime === row.simTimeSeconds ? 1 : 0);
      if (surface.stalled) {
        stop = { reason: "stalled", detail: `update of tick ${solver.tick} stalled`, error: null };
      } else if (row.mass >= options.stopMass) {
        stop = { reason: "target", detail: `mass ${row.mass} reached ${options.stopMass} at tick ${solver.tick}`, error: null };
      } else if (solver.domainContact()) {
        stop = { reason: "domain-contact", detail: `domain contact after tick ${solver.tick}`, error: null };
      } else if (options.groups !== undefined && groupsComplete >= options.groups) {
        stop = { reason: "groups", detail: `${groupsComplete} groups complete at tick ${solver.tick}`, error: null };
      }
    } catch (error) {
      stop = { reason: "error", detail: `the record of the update of tick ${solver.tick} threw`, error: errorText(error) };
    }
  }
  let contactAtStop: boolean | null = null;
  try {
    contactAtStop = solver.domainContact();
    readouts.push(shapeReadout(solver, "stop", rows.length === 0 ? null : rows.length - 1));
  } catch (error) {
    stop = { reason: "error", detail: `the stop readout after the ${stop.reason} stop (${stop.detail}) threw`, error: errorText(error) };
  }
  const finalGroups = groupTimes - (rows.length > 0 && lastGroupTime === (rows.at(-1) as GrowthRow).simTimeSeconds ? 1 : 0);
  return { start, rows, readouts, groupsComplete: finalGroups, stop, contactAtStop, wallMilliseconds: clock() - began };
}

// ---------------------------------------------------------------------------------------------
// Record (item 5).

export interface GrowthRunBlock {
  readonly command: string;
  readonly node: string;
  readonly v8: string;
  readonly commit: string;
  readonly cleanTree: boolean;
  readonly startedAt: string;
  readonly endedAt: string;
  readonly wallSeconds: number;
  readonly attempt: number;
}

export interface GrowthCavity {
  readonly referenceRow: string;
  readonly path: string;
  readonly sha256: string;
  readonly cavityRadiusCells: number;
}

export interface GrowthRecord {
  readonly schema: typeof K5_SCHEMA;
  readonly label: typeof KNOWN_ANSWER_LABEL;
  readonly following: typeof K5_FOLLOWING;
  readonly claimBoundary: string;
  readonly arm: K5Arm;
  readonly purpose: "run" | "costing";
  readonly hooks: readonly string[];
  readonly conditions: {
    readonly surfacePolicy: string;
    readonly tempC: number;
    readonly sigmaInfinity: number;
    readonly dxUm: number;
    readonly pressurePa: number;
    readonly relaxTol: number;
    readonly divTol: number;
    readonly rngSeed: number;
    readonly noiseEpsilon: number;
    readonly alphaHKConstant: number;
    readonly relaxMaxSweeps: number;
  };
  readonly domain: {
    readonly kind: string;
    readonly farField: string;
    readonly extent: number;
    readonly cells: number;
    readonly activeCells: number;
    readonly cavity: GrowthCavity;
  };
  readonly startShape: { readonly kind: "ball"; readonly radiusCells: number; readonly sites: number };
  readonly stopMass: number;
  readonly steppingMode: string;
  readonly relaxationMode: string;
  readonly boundaryZeroCrossing: string;
  readonly cflFill: number | string;
  readonly zeroTimeTopologyUpdates: number;
  readonly farFieldUpdates: number;
  readonly zeroCrossingCompletions: number;
  readonly start: GrowthStart;
  readonly columns: readonly string[];
  readonly rows: readonly PackedRow[];
  readonly readouts: readonly ShapeReadout[];
  readonly groupsComplete: number;
  readonly stop: GrowthStop;
  readonly contactAtStop: boolean | null;
  readonly costing: CostingProjection | null;
  readonly run: GrowthRunBlock;
}

export interface CostingProjection {
  readonly groups: number;
  readonly wallSeconds: number;
  readonly expectedGroups: number;
  readonly projectedWallSeconds: number;
  readonly projectedHours: number;
  readonly limitHours: number;
  readonly withinLimit: boolean;
}

/** Item 6: wall seconds times 1,400 over the groups run; wall time only, never a criterion. */
export function costingProjection(wallSeconds: number, groups: number): CostingProjection {
  const projectedWallSeconds = (wallSeconds * K5_EXPECTED_GROUPS) / groups;
  return {
    groups,
    wallSeconds,
    expectedGroups: K5_EXPECTED_GROUPS,
    projectedWallSeconds,
    projectedHours: projectedWallSeconds / 3600,
    limitHours: K5_COSTING_LIMIT_HOURS,
    withinLimit: projectedWallSeconds / 3600 <= K5_COSTING_LIMIT_HOURS,
  };
}

/** The cavity of a committed K1 reference row, refused unless it is the run's hexPrism domain. */
export function cavityOfReferenceRow(row: unknown, extent: number): { readonly id: string; readonly cavityRadiusCells: number } {
  const value = row as {
    id?: unknown;
    cavity?: { kind?: unknown; circumradius?: unknown; halfHeight?: unknown };
    cavityRadius?: { value?: unknown };
  };
  if (value.id !== K5_REFERENCE_ROWS[extent]) {
    throw new Error(`reference row ${String(value.id)} is not the registered row for half extent ${extent} (${String(K5_REFERENCE_ROWS[extent])})`);
  }
  const cavity = value.cavity;
  if (cavity?.kind !== "hexPrism" || cavity.circumradius !== extent || cavity.halfHeight !== extent) {
    throw new Error(`reference row ${String(value.id)}: its cavity is not the hexPrism of half extent ${extent}`);
  }
  const radius = value.cavityRadius?.value;
  if (typeof radius !== "number" || !Number.isFinite(radius) || radius <= 0) {
    throw new Error(`reference row ${String(value.id)} has no cavity radius`);
  }
  return { id: value.id as string, cavityRadiusCells: radius };
}

export function assembleGrowthRecord(input: {
  readonly arm: K5Arm;
  readonly spec: GrowthCaseSpec;
  readonly solver: LKSolver;
  readonly run: GrowthRun;
  readonly cavity: GrowthCavity;
  readonly costing: CostingProjection | null;
  readonly runBlock: GrowthRunBlock;
}): GrowthRecord {
  const { arm, spec, solver, run } = input;
  if (spec.surfacePolicy !== K5_ARMS[arm] || solver.surfacePolicy !== K5_ARMS[arm]) throw new Error(`arm ${arm} must run ${K5_ARMS[arm]}`);
  const modes = solver.modeRecord();
  const conditions = KNOWN_ANSWER_CONDITIONS;
  return {
    schema: K5_SCHEMA,
    label: KNOWN_ANSWER_LABEL,
    following: K5_FOLLOWING,
    claimBoundary: K5_CLAIM_BOUNDARY,
    arm,
    purpose: input.costing === null ? "run" : "costing",
    hooks: [...K5_HOOKS],
    conditions: {
      surfacePolicy: solver.surfacePolicy,
      tempC: conditions.tempC,
      sigmaInfinity: conditions.sigmaInfinity,
      dxUm: conditions.dxUm,
      pressurePa: solver.pressurePa,
      relaxTol: solver.relaxTol,
      divTol: solver.divTol,
      rngSeed: solver.rngSeed,
      noiseEpsilon: solver.noiseEpsilon,
      alphaHKConstant: K5_ALPHA_HK,
      relaxMaxSweeps: solver.relaxMaxSweeps,
    },
    domain: {
      kind: solver.domain,
      farField: solver.farField,
      extent: spec.extent,
      cells: solver.dims.nx,
      activeCells: solver.activeCellCount,
      cavity: input.cavity,
    },
    startShape: { kind: "ball", radiusCells: spec.startRadiusCells, sites: run.start.attachedSites },
    stopMass: K5_STOP_SITES,
    steppingMode: modes.steppingMode,
    relaxationMode: modes.relaxationMode,
    boundaryZeroCrossing: modes.boundaryZeroCrossing,
    cflFill: modes.cflFill,
    zeroTimeTopologyUpdates: modes.zeroTimeTopologyUpdates,
    farFieldUpdates: modes.farFieldUpdates,
    zeroCrossingCompletions: modes.zeroCrossingCompletions,
    start: run.start,
    columns: [...K5_ROW_COLUMNS],
    rows: run.rows.map(packRow),
    readouts: run.readouts,
    groupsComplete: run.groupsComplete,
    stop: run.stop,
    contactAtStop: run.contactAtStop,
    costing: input.costing,
    run: input.runBlock,
  };
}

// ---------------------------------------------------------------------------------------------
// Scoring (item 5): every value from the rows, none read from a record's own summary.

/**
 * The first time the mass reaches `targetMass`. Inside a step every boundary fill rises at its
 * fixed rate, so the mass rises linearly: t = t_before + fill step (target - m_before)/(m_after -
 * m_before). A zero-time update that reaches it gives its own time. Null if never reached.
 */
export function crossingTime(
  start: GrowthStart,
  rows: readonly GrowthRow[],
  targetMass: number,
): { readonly seconds: number; readonly row: number } | null {
  if (start.mass >= targetMass) return { seconds: start.simTimeSeconds, row: -1 };
  let massBefore = start.mass;
  let timeBefore = start.simTimeSeconds;
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index] as GrowthRow;
    if (row.mass >= targetMass) {
      if (row.fillStepSeconds > 0 && row.mass > massBefore) {
        return { seconds: timeBefore + (row.fillStepSeconds * (targetMass - massBefore)) / (row.mass - massBefore), row: index };
      }
      return { seconds: row.simTimeSeconds, row: index };
    }
    massBefore = row.mass;
    timeBefore = row.simTimeSeconds;
  }
  return null;
}

/**
 * The compactness measure's mean, weighted by each step's simulated time; zero-time updates weigh
 * nothing. The measure after an update holds through the next step. With `end`, the crossing row
 * contributes only its time up to `end.seconds`; without, every row counts (read to the stop).
 */
export function compactnessMean(
  start: GrowthStart,
  rows: readonly GrowthRow[],
  end: { readonly seconds: number; readonly row: number } | null,
): number | null {
  let current = compactness(start.boundaryCells, start.attachedSites);
  let timeBefore = start.simTimeSeconds;
  let weight = 0;
  let sum = 0;
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index] as GrowthRow;
    if (end !== null && index === end.row) {
      const partial = end.seconds - timeBefore;
      if (partial > 0) {
        weight += partial;
        sum += partial * current;
      }
      break;
    }
    if (row.fillStepSeconds > 0) {
      weight += row.fillStepSeconds;
      sum += row.fillStepSeconds * current;
    }
    current = compactness(row.boundaryCells, row.attachedSites);
    timeBefore = row.simTimeSeconds;
  }
  return weight > 0 ? sum / weight : null;
}

export interface HistoryPoint {
  readonly radiusCells: number;
  readonly referenceSeconds: number;
  readonly seconds: number | null;
  readonly error: number | null;
}

export interface GrowthScore {
  readonly arm: K5Arm;
  readonly surfacePolicy: string;
  readonly stop: GrowthStopReason;
  readonly startRadiusCells: number;
  readonly stopRadiusCells: number;
  readonly referenceSeconds: number;
  readonly timeToSizeSeconds: number | null;
  /** The stop is `target` and the rows agree: the last row is the first to reach the stop mass. */
  readonly reachedTarget: boolean;
  /** e = t_K5 / t_ref - 1. */
  readonly error: number | null;
  /** Item 5's check: the stop is `target` and |e| is at most 0.10. */
  readonly checkMet: boolean;
  readonly history: readonly HistoryPoint[];
  /** To t_K5 when the target was reached, else to the stop (F73's reading). */
  readonly compactnessMean: number | null;
  readonly compact: boolean | null;
  /** The largest |m - (1,027 + fill ledger + hole-fill deficit)| over the start and every row. */
  readonly ledgerLargestResidual: number;
  /** Item 5's registered reading: that residual is at most 1e-9 sites. */
  readonly ledgerWithinTolerance: boolean;
  /** The largest residual over its row's first-order rounding bound (`ledgerRoundingBound`). */
  readonly ledgerLargestOverRoundingBound: number;
  readonly ledgerWithinRoundingBound: boolean;
  /** Every step's time is its predecessor's plus its fill step, and zero-time updates keep the time. */
  readonly timeConsistent: boolean;
  readonly largestStepClipping: number;
  readonly batchesD6h: boolean;
  readonly readoutsD6h: boolean;
  readonly updates: number;
  readonly steps: number;
  readonly topologyUpdates: number;
  readonly holeFills: number;
  readonly sweeps: number;
  /** The cycles' wall time, summed from the rows. */
  readonly wallSeconds: number;
  /** The run block's wall seconds from the run's start to its end (F74's cap). */
  readonly runWallSeconds: number;
}

/** Seconds from one mass-equivalent radius to another; the table passes the registered reference. */
export type GrowthReference = (startRadiusCells: number, targetRadiusCells: number) => number;

export function k5Reference(cavityRadiusCells: number, conditions: GrowthReferenceConditions): GrowthReference {
  return (from, to) => growthReferenceTime(from, to, cavityRadiusCells, K5_ALPHA_HK, conditions);
}

/**
 * A first-order bound, from the rows alone, on the rounding the ledger identity can carry after a
 * row: unit roundoff u = 2^-53 times (the sum, over the updates so far, of the running-total
 * additions each made times the mass after it, plus the mass's own sum and the identity's three
 * operations). The solver adds every boundary cell's increment into one float64 total in each
 * update in which time advances (and each hole fill's deficit into another), every running total
 * is at most m, and each stored fill rounds by at most u. Reported beside item 5's registered
 * 1e-9 reading, never in place of it: the plan's K5 entry gives the reason (pre-launch, 2026-12-06).
 */
export function ledgerRoundingBound(roundingSum: number, boundaryCells: number, mass: number): number {
  return 2 ** -53 * (roundingSum + (boundaryCells + 3) * mass);
}

export function recordRows(record: GrowthRecord): GrowthRow[] {
  if (record.columns.length !== K5_ROW_COLUMNS.length || record.columns.some((column, position) => column !== K5_ROW_COLUMNS[position])) {
    throw new Error(`${record.arm}: the record's columns are not K5's`);
  }
  return record.rows.map((packed, index) => unpackRow(packed, index));
}

export function scoreGrowth(record: GrowthRecord, reference: GrowthReference, historyRadii: readonly number[] = K5_HISTORY_RADII): GrowthScore {
  const rows = recordRows(record);
  const start = record.start;
  const startRadius = radiusOfMass(record.startShape.sites);
  const stopRadius = radiusOfMass(record.stopMass);
  const referenceSeconds = reference(startRadius, stopRadius);
  const crossing = crossingTime(start, rows, record.stopMass);
  // Rule 9: a target stop is read from the rows, never taken from the record's word. Any other
  // stop leaves the check unmet, even if its rows reach the mass (a throw after the update).
  if (record.stop.reason === "target" && (crossing === null || crossing.row !== rows.length - 1)) {
    throw new Error(`${record.arm}: the record's target stop disagrees with its rows`);
  }
  const reached = record.stop.reason === "target" && crossing !== null;
  const timeToSize = reached ? crossing.seconds : null;
  const error = timeToSize === null ? null : timeToSize / referenceSeconds - 1;
  const history = historyRadii.map((radius): HistoryPoint => {
    const point = crossingTime(start, rows, massOfRadius(radius));
    const historyReference = reference(startRadius, radius);
    return {
      radiusCells: radius,
      referenceSeconds: historyReference,
      seconds: point === null ? null : point.seconds,
      error: point === null ? null : point.seconds / historyReference - 1,
    };
  });
  const mean = compactnessMean(start, rows, reached ? crossing : null);
  const overBound = (residual: number, bound: number): number => (residual === 0 ? 0 : residual / bound);
  let ledgerLargest = Math.abs(start.mass - record.startShape.sites);
  let ledgerOverBound = overBound(ledgerLargest, ledgerRoundingBound(0, start.boundaryCells, start.mass));
  let roundingSum = 0;
  let boundaryBefore = start.boundaryCells;
  let timeConsistent = true;
  let largestClipping = 0;
  let timeBefore = start.simTimeSeconds;
  let clippedBefore = 0;
  for (const row of rows) {
    const residual = Math.abs(row.mass - (record.startShape.sites + row.fillLedgerIceCells + row.holeFillDeficit));
    ledgerLargest = Math.max(ledgerLargest, residual);
    roundingSum += ((row.fillStepSeconds > 0 ? boundaryBefore : 0) + row.holeFills) * row.mass;
    ledgerOverBound = Math.max(ledgerOverBound, overBound(residual, ledgerRoundingBound(roundingSum, row.boundaryCells, row.mass)));
    boundaryBefore = row.boundaryCells;
    if (row.kind === "step") {
      if (!(row.fillStepSeconds > 0) || row.simTimeSeconds !== timeBefore + row.fillStepSeconds) timeConsistent = false;
      largestClipping = Math.max(largestClipping, row.saturationClippedFill - clippedBefore);
    } else if (row.fillStepSeconds !== 0 || row.simTimeSeconds !== timeBefore) {
      timeConsistent = false;
    }
    timeBefore = row.simTimeSeconds;
    clippedBefore = row.saturationClippedFill;
  }
  return {
    arm: record.arm,
    surfacePolicy: record.conditions.surfacePolicy,
    stop: record.stop.reason,
    startRadiusCells: startRadius,
    stopRadiusCells: stopRadius,
    referenceSeconds,
    timeToSizeSeconds: timeToSize,
    reachedTarget: reached,
    error,
    checkMet: reached && error !== null && Math.abs(error) <= K5_ERROR_BOUND,
    history,
    compactnessMean: mean,
    compact: mean === null ? null : mean <= K5_COMPACT_BOUND,
    ledgerLargestResidual: ledgerLargest,
    ledgerWithinTolerance: ledgerLargest <= K5_LEDGER_TOLERANCE,
    ledgerLargestOverRoundingBound: ledgerOverBound,
    ledgerWithinRoundingBound: ledgerOverBound <= 1,
    timeConsistent,
    largestStepClipping: largestClipping,
    batchesD6h: rows.every((row) => row.batchD6h),
    readoutsD6h: record.readouts.every((readout) => readout.d6hInvariant),
    updates: rows.length,
    steps: rows.filter((row) => row.kind === "step").length,
    topologyUpdates: rows.filter((row) => row.kind === "topology").length,
    holeFills: rows.reduce((total, row) => total + row.holeFills, 0),
    sweeps: rows.reduce((total, row) => total + row.sweeps, 0),
    wallSeconds: rows.reduce((total, row) => total + row.wallMilliseconds, 0) / 1000,
    runWallSeconds: record.run.wallSeconds,
  };
}

// ---------------------------------------------------------------------------------------------
// Table (items 5 and 8): both arms, the one comparison across policies, and the forecasts.

export const K5_COMPARISON =
  "balance-hv-facet-v7 (k5-v7) against its matched aggregate-hv-g1h1-v6 control (k5-v6), the two runs the same in everything but the surface policy" as const;
export const K5_OPERATING_RULE_8 =
  "Operating rule 8: on WP1's 34 static rows v6, whose boundary and fill law v4 and v5 share, credited the crystal " +
  "with 0.60 to 0.79 of the vapor the field removed, and production kinetics and growth were not tested there. " +
  "K5 grows with a constant alphaHK set by a test hook, so it does not test production kinetics either.";

export type ForecastOutcome = "hit" | "miss" | "not tested";

export interface ForecastMark {
  readonly id: string;
  readonly outcome: ForecastOutcome;
  readonly detail: string;
}

export interface GrowthTable {
  readonly schema: typeof K5_TABLE_SCHEMA;
  readonly label: typeof KNOWN_ANSWER_LABEL;
  readonly following: typeof K5_FOLLOWING;
  readonly claimBoundary: string;
  readonly comparison: typeof K5_COMPARISON;
  readonly extent: number;
  readonly cavity: { readonly referenceRow: string; readonly cavityRadiusCells: number };
  readonly modes: { readonly steppingMode: string; readonly relaxationMode: string; readonly boundaryZeroCrossing: string };
  readonly arms: Readonly<
    Record<
      K5Arm,
      GrowthScore & {
        readonly counts: { readonly zeroTimeTopologyUpdates: number; readonly farFieldUpdates: number; readonly zeroCrossingCompletions: number };
        /** Reported, never a criterion: the contact guard read at the stop. */
        readonly contactAtStop: boolean | null;
        readonly cleanTree: boolean;
        readonly commit: string;
        readonly attempt: number;
      }
    >
  >;
  /** e of k5-v7 less e of k5-v6; null unless both reached the target. */
  readonly errorDifferenceV7LessV6: number | null;
  readonly v6Note: typeof K5_OPERATING_RULE_8;
  readonly forecasts: readonly ForecastMark[];
}

const MODE_FIELDS = ["steppingMode", "relaxationMode", "boundaryZeroCrossing"] as const;
const COUNT_FIELDS = ["zeroTimeTopologyUpdates", "farFieldUpdates", "zeroCrossingCompletions"] as const;

/**
 * Refuses a missing arm, a missing mode field, mixed modes, an unnamed policy pair, a costing
 * record, a record not of K5's registered start, stop, conditions or hooks, a run from a tree that
 * was not clean, arms run from different commits, and a reference row whose cavity is not the
 * runs' domain; then scores each arm from its rows and marks F26 and F69 to F77.
 */
export function assembleGrowthTable(
  records: readonly GrowthRecord[],
  referenceRow: unknown,
  conditions: GrowthReferenceConditions,
): GrowthTable {
  const byArm = new Map<K5Arm, GrowthRecord>();
  for (const record of records) {
    if (record.schema !== K5_SCHEMA || record.label !== KNOWN_ANSWER_LABEL || record.following !== K5_FOLLOWING) {
      throw new Error(`a record is not a K5 numerics-verification record following an unmatched (iii)`);
    }
    if (!isK5Arm(record.arm)) throw new Error(`unnamed arm ${String(record.arm)}`);
    if (byArm.has(record.arm)) throw new Error(`arm ${record.arm} appears twice`);
    byArm.set(record.arm, record);
  }
  for (const arm of K5_ARM_IDS) if (!byArm.has(arm)) throw new Error(`missing arm ${arm}`);
  const all = K5_ARM_IDS.map((arm) => byArm.get(arm) as GrowthRecord);
  for (const record of all) {
    for (const field of [...MODE_FIELDS, ...COUNT_FIELDS]) {
      if (!(field in record) || record[field] === undefined || record[field] === null) throw new Error(`${record.arm}: missing mode field ${field}`);
    }
    if (record.conditions.surfacePolicy !== K5_ARMS[record.arm]) {
      throw new Error(`${record.arm} ran ${record.conditions.surfacePolicy}, not its named policy ${K5_ARMS[record.arm]}: unnamed policy pair`);
    }
    if (record.purpose !== "run") throw new Error(`${record.arm}: a ${record.purpose} record is not a K5 run`);
    if (record.startShape.radiusCells !== K5_START_RADIUS || record.startShape.sites !== K5_START_SITES || record.stopMass !== K5_STOP_SITES) {
      throw new Error(`${record.arm}: not K5's registered start and stop`);
    }
    if (record.conditions.alphaHKConstant !== K5_ALPHA_HK) throw new Error(`${record.arm}: alphaHK is not ${K5_ALPHA_HK}`);
    const registered = KNOWN_ANSWER_CONDITIONS;
    if (
      record.conditions.tempC !== registered.tempC ||
      record.conditions.sigmaInfinity !== registered.sigmaInfinity ||
      record.conditions.dxUm !== registered.dxUm ||
      record.conditions.pressurePa !== K5_PRESSURE_PA ||
      record.conditions.relaxTol !== registered.relaxTol ||
      record.conditions.divTol !== registered.divTol ||
      record.conditions.rngSeed !== registered.rngSeed ||
      record.conditions.noiseEpsilon !== registered.noiseEpsilon ||
      record.conditions.relaxMaxSweeps !== K5_RELAX_MAX_SWEEPS ||
      record.cflFill !== "not-applicable" ||
      record.conditions.tempC !== conditions.tempC ||
      record.conditions.sigmaInfinity !== conditions.sigmaInfinity ||
      record.conditions.dxUm !== conditions.dxUm ||
      record.conditions.pressurePa !== conditions.pressurePa
    ) {
      throw new Error(`${record.arm}: not K5's registered conditions, or not the reference's`);
    }
    if (!Array.isArray(record.hooks) || record.hooks.length !== K5_HOOKS.length || record.hooks.some((hook, position) => hook !== K5_HOOKS[position])) {
      throw new Error(`${record.arm}: its hook list is not K5's (${K5_HOOKS.join(", ")})`);
    }
    const start = record.start;
    if (start.tick !== 0 || start.simTimeSeconds !== 0 || start.attachedSites !== K5_START_SITES || start.mass !== K5_START_SITES) {
      throw new Error(`${record.arm}: its start is not the fresh 1,027-site ball at tick 0 and time 0`);
    }
    if (record.run.cleanTree !== true) throw new Error(`${record.arm}: run from a tree that was not clean`);
    if (typeof record.run.wallSeconds !== "number" || !Number.isFinite(record.run.wallSeconds) || record.run.wallSeconds < 0) {
      throw new Error(`${record.arm}: no run wall seconds`);
    }
    if (record.contactAtStop !== true && record.contactAtStop !== false && record.contactAtStop !== null) {
      throw new Error(`${record.arm}: missing contactAtStop`);
    }
  }
  const [v7, v6] = all as [GrowthRecord, GrowthRecord];
  if (v7.run.commit !== v6.run.commit) throw new Error(`the arms ran from different commits (${v7.run.commit} and ${v6.run.commit})`);
  for (const field of MODE_FIELDS) {
    if (v7[field] !== v6[field]) throw new Error(`mixed modes: ${field} is ${v7[field]} in k5-v7 and ${v6[field]} in k5-v6`);
  }
  if (v7.steppingMode !== "event" || v7.relaxationMode !== "accelerated" || v7.boundaryZeroCrossing !== "throw") {
    throw new Error("K5's modes are event stepping, accelerated relaxation and the throwing boundary solve");
  }
  const { surfacePolicy: policy7, ...rest7 } = v7.conditions;
  const { surfacePolicy: policy6, ...rest6 } = v6.conditions;
  if (policy7 === policy6 || JSON.stringify(rest7) !== JSON.stringify(rest6)) {
    throw new Error("the arms differ in something besides the surface policy, or share it");
  }
  if (v7.domain.extent !== v6.domain.extent || JSON.stringify(v7.domain) !== JSON.stringify(v6.domain)) {
    throw new Error("the arms ran in different domains");
  }
  const extent = v7.domain.extent;
  const cavity = cavityOfReferenceRow(referenceRow, extent);
  if (v7.domain.kind !== "hexPrism" || v7.domain.farField !== "dirichlet" || v7.domain.cells !== 2 * extent + 1) {
    throw new Error("the runs' domain is not the reference row's Dirichlet hexPrism");
  }
  if (v7.domain.cavity.cavityRadiusCells !== cavity.cavityRadiusCells || v7.domain.cavity.referenceRow !== cavity.id) {
    throw new Error("the runs recorded another cavity than the reference row's");
  }
  const reference = k5Reference(cavity.cavityRadiusCells, conditions);
  const scoreOf = (record: GrowthRecord) => ({
    ...scoreGrowth(record, reference),
    counts: {
      zeroTimeTopologyUpdates: record.zeroTimeTopologyUpdates,
      farFieldUpdates: record.farFieldUpdates,
      zeroCrossingCompletions: record.zeroCrossingCompletions,
    },
    contactAtStop: record.contactAtStop,
    cleanTree: record.run.cleanTree,
    commit: record.run.commit,
    attempt: record.run.attempt,
  });
  const s7 = scoreOf(v7);
  const s6 = scoreOf(v6);
  return {
    schema: K5_TABLE_SCHEMA,
    label: KNOWN_ANSWER_LABEL,
    following: K5_FOLLOWING,
    claimBoundary: K5_CLAIM_BOUNDARY,
    comparison: K5_COMPARISON,
    extent,
    cavity: { referenceRow: cavity.id, cavityRadiusCells: cavity.cavityRadiusCells },
    modes: { steppingMode: v7.steppingMode, relaxationMode: v7.relaxationMode, boundaryZeroCrossing: v7.boundaryZeroCrossing },
    arms: { "k5-v7": s7, "k5-v6": s6 },
    errorDifferenceV7LessV6: s7.error !== null && s6.error !== null ? s7.error - s6.error : null,
    v6Note: K5_OPERATING_RULE_8,
    forecasts: markForecasts(s7, s6, extent),
  };
}

/**
 * The marking rules fixed with the protocol (plan, "Marking rules for F69-F75, and F26's reading"), and F76
 * and F77 added before launch with the ledger reading.
 * A target is the row-checked `reachedTarget`. F73 misses on any mean above 1.2 and is not tested
 * only when no mean exceeds it and one is missing; F74 also compares each run's wall seconds with
 * item 4's 24 hours, since the driver reads the cap at the start of each cycle.
 */
export function markForecasts(v7: GrowthScore, v6: GrowthScore, extent: number): ForecastMark[] {
  const target7 = v7.reachedTarget;
  const target6 = v6.reachedTarget;
  const capSeconds = K5_WALL_CAP_MILLISECONDS / 1000;
  const within = (value: number | null, low: number, high: number): boolean => value !== null && value >= low && value <= high;
  const marks: ForecastMark[] = [];
  let f26: ForecastOutcome;
  if (v7.stop === "wall-cap" || (v7.compactnessMean !== null && v7.compactnessMean > K5_COMPACT_BOUND)) f26 = "not tested";
  else if (target7 && v7.compactnessMean !== null && v7.error !== null && Math.abs(v7.error) <= K5_ERROR_BOUND) f26 = "hit";
  else f26 = "miss";
  marks.push({ id: "F26", outcome: f26, detail: `k5-v7: stop ${v7.stop}, mean ${String(v7.compactnessMean)}, e ${String(v7.error)}` });
  marks.push({ id: "F69", outcome: target7 && target6 ? "hit" : "miss", detail: `stops ${v7.stop} and ${v6.stop}` });
  marks.push({
    id: "F70",
    outcome: !target7 ? "not tested" : within(v7.error, -0.02, 0.07) ? "hit" : "miss",
    detail: `k5-v7 e ${String(v7.error)}`,
  });
  marks.push({
    id: "F71",
    outcome: !target6 ? "not tested" : v6.error !== null && v6.error > 0.1 ? "hit" : "miss",
    detail: `k5-v6 e ${String(v6.error)}`,
  });
  marks.push({
    id: "F72",
    outcome: !target6 ? "not tested" : within(v6.error, 0.25, 0.45) ? "hit" : "miss",
    detail: `k5-v6 e ${String(v6.error)}`,
  });
  const means = [v7.compactnessMean, v6.compactnessMean];
  marks.push({
    id: "F73",
    outcome: means.some((mean) => mean !== null && mean > K5_COMPACT_BOUND)
      ? "miss"
      : means.some((mean) => mean === null)
        ? "not tested"
        : "hit",
    detail: `means ${String(v7.compactnessMean)} and ${String(v6.compactnessMean)}`,
  });
  marks.push({
    id: "F74",
    outcome:
      extent === K5_REGISTERED_EXTENT && target7 && target6 && v7.runWallSeconds <= capSeconds && v6.runWallSeconds <= capSeconds
        ? "hit"
        : "miss",
    detail: `half extent ${extent}; stops ${v7.stop} and ${v6.stop}; run wall seconds ${v7.runWallSeconds} and ${v6.runWallSeconds} (cap ${capSeconds})`,
  });
  marks.push({
    id: "F75",
    outcome: v7.readoutsD6h && v6.readoutsD6h ? "hit" : "miss",
    detail: `readouts D6h-invariant: k5-v7 ${String(v7.readoutsD6h)}, k5-v6 ${String(v6.readoutsD6h)}`,
  });
  // F76 and F77, added before launch with the ledger reading (plan, K5 entry, 2026-12-06).
  marks.push({
    id: "F76",
    outcome: v7.ledgerWithinRoundingBound && v6.ledgerWithinRoundingBound ? "hit" : "miss",
    detail: `largest residual over its rounding bound: k5-v7 ${v7.ledgerLargestOverRoundingBound}, k5-v6 ${v6.ledgerLargestOverRoundingBound}`,
  });
  marks.push({
    id: "F77",
    outcome: !v7.ledgerWithinTolerance || !v6.ledgerWithinTolerance ? "hit" : "miss",
    detail: `largest residual: k5-v7 ${v7.ledgerLargestResidual}, k5-v6 ${v6.ledgerLargestResidual} (registered 1e-9)`,
  });
  return marks;
}

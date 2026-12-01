// Numerics verification only (decision 0063 item 3): the row artifacts of the axisymmetric
// harness and the table that joins them (WP4 V1-V3 protocol, items 5 to 8 and 10).
//
// The producer half (solveSteadyCase, solveGrowthCase, the field-array and row assemblers, and
// assembleWalkRecord) builds a row or a walk record from the solver or the walk. The table half
// reads published rows, their field files and the walk references, and recomputes every
// reference, error, mark, forecast, check and probe agreement by the rules the plan fixed in
// 1710b6e before any of this code existed. It refuses to assemble while any registered row,
// reference or check result is missing, with no bypass (lesson B2). A row file holds identity,
// grid, filled cells, area factors, convergence data, growth events and timings, never a full
// field; the field (a growth row's final field and fills) and the solver's operator go to a
// separate file the table reads beside it.
//
// The WP4 V1b protocol (registered 2026-12-01, items 1 and 4 to 11) adds a V1b producer and a V1b
// table in their own section at the end, over the V1b roster of cases.ts, with the V1b references
// and the copy's uniform-facet closure; the V1-V3 functions above are unchanged by it. Pure module:
// no Node APIs.

import {
  fillByCentre,
  growCrystal,
  isKinkMask,
  makeAxiGrid,
  solveSteady,
  type AxiArm,
  type AxiFacet,
  type AxiGrid,
  type AxiOperator,
  type AxiOuter,
  type GrowthResult,
  type NewtonResult,
  type PcgResult,
  type SteadyResult,
  type SteadySolve,
  type SteadyStart,
} from "@vcc/solver-axi";
import {
  AXI_CASES,
  AXI_CLAIM_BOUNDARY,
  AXI_LABEL,
  AXI_PRESSURE_PA,
  AXI_ROSTER,
  AXI_SIGMA_INFINITY,
  AXI_TEMP_C,
  AXI_WALK_ENCLOSURE_FACTOR,
  AXI_WALK_SETTINGS,
  GROWTH_END_FACTOR,
  V1B_CLAIM_BOUNDARY,
  V1B_LABEL,
  V1B_ROSTER,
  v1bConstantArm,
  type AxiCase,
  type AxiForecast,
  type AxiNominalBody,
  type AxiRoster,
  type AxiVCase,
  type AxiWalkCase,
  type V1bCase,
  type V1bFamily,
  type V1bForecast,
  type V1bRoster,
} from "./cases.ts";
import {
  BALANCE_LIMIT,
  CYLINDER_PROFILE_LIMIT,
  PLATES_PROFILE_LIMIT,
  V1B_OUTER_LIMIT,
  check10References,
  check11Regression,
  check1Geometry,
  check2Matrix,
  check3Convergence,
  check3FacetConvergence,
  check4FarField,
  check5FacetStarts,
  check5Starts,
  check6Profile,
  check7AreaFactor,
  check8Growth,
  harnessFluxTotals,
  harnessGrid,
  harnessLedger,
  harnessOccupancy,
  harnessOperator,
  harnessPhysics,
  type CheckResult,
  type HarnessGrid,
  type HarnessOperator,
  type LedgerEvent,
  type LedgerReading,
  type ReferenceRootInput,
  type RegressionInput,
  type RegressionReading,
  type SolverArrays,
} from "./checks.ts";
import {
  cylinderPerLength,
  cylinderProfileSigma,
  discCapacitance,
  growthTimeToRadius,
  platesPerArea,
  platesProfileSigma,
  referencePhysics,
  scaledSpheroidCapacitance,
  sphereFreeSpaceCapacitance,
  v1bFacetLaw,
  v1bGrowthReference,
  v1bStaticReference,
  v1bSurfaceResidual,
  type AxiWalkResult,
  type AxiWalkSettings,
  type V1bLaw,
  type V1bRoot,
} from "./references.ts";
import {
  bodyBoundingCells,
  compactness,
  filledVolume,
  insideNominalBody,
  nominalCells,
  staircaseCylinders,
  volumeEquivalentRadius,
  type Compactness,
} from "./shapes.ts";

export const AXI_ROW_SCHEMA = "phase10-axisymmetric-row-v1" as const;
export const AXI_WALK_SCHEMA = "phase10-axisymmetric-walk-v1" as const;
export const AXI_TABLE_SCHEMA = "phase10-axisymmetric-table-v1" as const;

/** The arrays of a steady row's field file, in file order (little-endian float64). */
export const FIELD_ARRAY_NAMES = [
  "uFromZero",
  "uFromMinusSigma",
  "volume",
  "areaR",
  "areaZ",
  "diag",
  "offW",
  "offE",
  "offS",
  "offN",
  "crystalG",
  "outerG",
  "rhs",
  "areaFactor",
] as const;
export type FieldArrayName = (typeof FIELD_ARRAY_NAMES)[number];

/**
 * The arrays of a growth row's field file: the final state's field and fills, then the operator
 * solved at that state, in the steady rows' order.
 */
export const GROWTH_FIELD_ARRAY_NAMES = [
  "u",
  "fill",
  "volume",
  "areaR",
  "areaZ",
  "diag",
  "offW",
  "offE",
  "offS",
  "offN",
  "crystalG",
  "outerG",
  "rhs",
  "areaFactor",
] as const;
export type GrowthFieldArrayName = (typeof GROWTH_FIELD_ARRAY_NAMES)[number];

/** Walks agree with their check value within four standard errors (item 5). */
export const WALK_AGREEMENT_STANDARD_ERRORS = 4;

export interface AxiConditionsRecord {
  readonly tempC: number;
  readonly pressurePa: number;
  readonly sigmaInfinity: number;
}

export interface AxiPhysicsRecord {
  readonly diffusivityM2S: number;
  readonly cSatPerM3: number;
  readonly kineticLengthM: number;
  readonly vKinMS: number;
  readonly cIcePerM3: number;
}

export interface AxiSolveRecord {
  /** V1-V3 rows: "zero" and "minus-sigma-infinity"; the solver's type also names V1b's "constant-arm". */
  readonly start: SteadyStart;
  readonly converged: boolean;
  readonly failure: string | null;
  readonly iterations: number;
  readonly restarts: number;
  /** Item 3's convergence measure, ||D^-1 (b - A u)||_2 / ||D^-1 b||_2, as the solver read it. */
  readonly relativeScaledResidual: number;
  /** ||b - A u||_2 and ||b||_2 and their ratio, reported only. */
  readonly residualNorm: number;
  readonly rhsNorm: number;
  readonly relativeResidual: number;
  /** ||b - A u||_1 over the uptake, matrix units: a bound on the uptake's relative error. */
  readonly uptakeErrorBound: number;
  /** Half-plane uptake and inflow, molecules per second. */
  readonly uptakeHalf: number;
  readonly inflowHalf: number;
  readonly balance: number;
}

export interface AxiFieldRecord {
  readonly file: string;
  readonly bytes: number;
  readonly sha256: string;
  readonly layout: ReadonlyArray<{ readonly name: string; readonly length: number }>;
}

export interface AxiRunRecord {
  readonly command: string;
  readonly node: string;
  /** Platform, architecture and processor model; no host name. */
  readonly host: { readonly platform: string; readonly arch: string; readonly cpuModel: string };
  readonly startedAt: string;
  readonly finishedAt: string;
  /** Wall time of the row's solves and field encoding, seconds. */
  readonly wallSeconds: number;
}

export interface AxiSteadyRow {
  readonly schema: typeof AXI_ROW_SCHEMA;
  readonly label: typeof AXI_LABEL;
  readonly claimBoundary: string;
  readonly id: string;
  readonly case: AxiCase;
  readonly kind: "steady";
  readonly arm: AxiArm;
  readonly conditions: AxiConditionsRecord;
  readonly physics: AxiPhysicsRecord;
  readonly outer: AxiOuter;
  readonly grid: {
    readonly cellSizeM: number;
    readonly nr: number;
    readonly nz: number;
    readonly coreCellsR: number;
    readonly coreCellsZ: number;
    readonly extentRM: number;
    readonly extentZM: number;
    readonly stretchedCellsR: number;
    readonly stretchedCellsZ: number;
    readonly ratioR: number | null;
    readonly ratioZ: number | null;
    readonly re: readonly number[];
    readonly ze: readonly number[];
  };
  readonly filledCells: ReadonlyArray<readonly [number, number]>;
  readonly boundaryCells: number;
  readonly kinkCells: number;
  /** (i, j, F) of every boundary cell. */
  readonly areaFactors: ReadonlyArray<readonly [number, number, number]>;
  readonly solves: readonly AxiSolveRecord[];
  /**
   * The zero-start solve's half-plane uptake and inflow (molecules/s) and the solver total in the
   * case's unit (item 5: capacitance in m, per length, or per area), as the producer read them. The
   * table recomputes the total from the uptake and refuses a row whose record disagrees.
   */
  readonly totals: {
    readonly uptakeHalf: number;
    readonly inflowHalf: number;
    readonly totalKind: AxiCase["total"];
    readonly total: number;
  };
  readonly field: AxiFieldRecord;
  readonly run: AxiRunRecord;
}

export interface AxiGrowthEventRecord {
  readonly index: number;
  readonly timeS: number;
  readonly stepS: number;
  readonly solve: {
    readonly converged: boolean;
    readonly failure: string | null;
    readonly iterations: number;
    readonly restarts: number;
    readonly relativeScaledResidual: number;
    readonly relativeResidual: number;
    readonly uptakeErrorBound: number;
    readonly balance: number;
    readonly uptakeHalf: number;
    readonly inflowHalf: number;
  };
  readonly boundaryCells: number;
  readonly completedVolumeHalfM3: number;
  readonly partialVolumeHalfM3: number;
  /** (i, j, f reached) of each cell completed at the end of the step. */
  readonly completed: ReadonlyArray<readonly [number, number, number]>;
  readonly creditHalfM3: number;
  readonly reachesTarget: boolean;
}

/** A growth row (item 3, "Growth"): events, the final state's cells, never a full field. */
export interface AxiGrowthRow {
  readonly schema: typeof AXI_ROW_SCHEMA;
  readonly label: typeof AXI_LABEL;
  readonly claimBoundary: string;
  readonly id: string;
  readonly case: AxiCase;
  readonly kind: "growth";
  readonly arm: AxiArm;
  readonly conditions: AxiConditionsRecord;
  readonly physics: AxiPhysicsRecord;
  readonly outer: AxiOuter;
  readonly grid: AxiSteadyRow["grid"];
  /** The start crystal: the registered body's cells. */
  readonly startFilledCells: ReadonlyArray<readonly [number, number]>;
  /** The crystal at the final state (the start of the last event). */
  readonly filledCells: ReadonlyArray<readonly [number, number]>;
  readonly boundaryCells: number;
  readonly kinkCells: number;
  readonly areaFactors: ReadonlyArray<readonly [number, number, number]>;
  readonly growth: {
    readonly status: "reached" | "not-converged";
    readonly failure: string | null;
    readonly endRadiusFactor: number;
    readonly startRadiusM: number;
    readonly targetRadiusM: number;
    readonly timeToTargetS: number | null;
    readonly events: readonly AxiGrowthEventRecord[];
    readonly ledger: {
      readonly startVolumeHalfM3: number;
      readonly completedVolumeHalfM3: number;
      readonly partialVolumeHalfM3: number;
      readonly creditsHalfM3: number;
      readonly suppliedHalfM3: number;
      readonly imbalanceOverStart: number;
    };
  };
  /** The solver's time to size (item 5, "Growing"), as the producer read it; null if not reached. */
  readonly totals: { readonly totalKind: "time-to-size"; readonly total: number | null };
  readonly field: AxiFieldRecord;
  readonly run: AxiRunRecord;
}

export type AxiRowRecord = AxiSteadyRow | AxiGrowthRow;

// ---------------------------------------------------------------------------------------------
// Producer.

export function registeredConditions(): AxiConditionsRecord {
  return { tempC: AXI_TEMP_C, pressurePa: AXI_PRESSURE_PA, sigmaInfinity: AXI_SIGMA_INFINITY };
}

export interface SolvedSteadyCase {
  readonly case: AxiCase;
  readonly grid: AxiGrid;
  readonly filled: Uint8Array;
  readonly result: SteadyResult;
}

/** Build the row's grid and crystal by item 2 and solve from u = 0 and from u = -sigma_inf. */
export function solveSteadyCase(row: AxiCase): SolvedSteadyCase {
  if (row.kind !== "steady") throw new Error(`${row.id} is not a steady row`);
  const grid = makeAxiGrid({
    cellSizeM: row.cellSizeM,
    coreCellsR: row.grid.coreCellsR,
    coreCellsZ: row.grid.coreCellsZ,
    extentRM: row.grid.extentRM,
    extentZM: row.grid.extentZM,
  });
  const filled = fillByCentre(grid, (rCells, zCells) => insideNominalBody(row.body, rCells, zCells));
  const result = solveSteady(
    { grid, filled, arm: row.arm, conditions: registeredConditions(), outer: row.outer },
    ["zero", "minus-sigma-infinity"],
  );
  return { case: row, grid, filled, result };
}

/** The field file's arrays, in FIELD_ARRAY_NAMES order. */
export function fieldArrays(solved: SolvedSteadyCase): Array<{ readonly name: FieldArrayName; readonly data: Float64Array }> {
  const op = solved.result.operator;
  const byStart = (start: string): Float64Array => {
    const solve = solved.result.solves.find((entry) => entry.start === start);
    if (solve === undefined) throw new Error(`${solved.case.id} lacks the ${start} solve`);
    return solve.result.u;
  };
  const arrays: Record<FieldArrayName, Float64Array> = {
    uFromZero: byStart("zero"),
    uFromMinusSigma: byStart("minus-sigma-infinity"),
    volume: op.volume,
    areaR: op.areaR,
    areaZ: op.areaZ,
    diag: op.diag,
    offW: op.offW,
    offE: op.offE,
    offS: op.offS,
    offN: op.offN,
    crystalG: op.crystalG,
    outerG: op.outerG,
    rhs: op.rhs,
    areaFactor: op.areaFactor,
  };
  return FIELD_ARRAY_NAMES.map((name) => ({ name, data: arrays[name] }));
}

export function assembleSteadyRow(solved: SolvedSteadyCase, field: AxiFieldRecord, run: AxiRunRecord): AxiSteadyRow {
  const { grid, filled, result } = solved;
  const op = result.operator;
  let boundaryCells = 0;
  let kinkCells = 0;
  const areaFactors: Array<[number, number, number]> = [];
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      const p = i + grid.nr * j;
      const mask = op.crystalFaces[p] as number;
      if (op.active[p] !== 1 || mask === 0) continue;
      boundaryCells++;
      if (isKinkMask(mask)) kinkCells++;
      areaFactors.push([i, j, op.areaFactor[p] as number]);
    }
  }
  const filledCells: Array<[number, number]> = [];
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) if (filled[i + grid.nr * j] === 1) filledCells.push([i, j]);
  }
  const zeroSolve = result.solves.find((solve) => solve.start === "zero");
  if (zeroSolve === undefined) throw new Error(`${solved.case.id} lacks the zero-start solve`);
  const physics = result.physics;
  const uptakeHalf = zeroSolve.result.uptake;
  let total: number;
  switch (solved.case.total) {
    case "capacitance":
      total = (2 * uptakeHalf) / (4 * Math.PI * physics.diffusivityM2S * physics.cSatPerM3 * result.conditions.sigmaInfinity);
      break;
    case "per-length":
      total = uptakeHalf / (grid.ze[grid.nz] as number);
      break;
    case "per-area":
      total = uptakeHalf / (Math.PI * (grid.re[grid.nr] as number) ** 2);
      break;
    case "time-to-size":
      throw new Error(`${solved.case.id} is a growth row`);
  }
  return {
    schema: AXI_ROW_SCHEMA,
    label: AXI_LABEL,
    claimBoundary: AXI_CLAIM_BOUNDARY,
    id: solved.case.id,
    case: solved.case,
    kind: "steady",
    // The solver's own record of what it ran, not a second copy of the case.
    arm: result.arm,
    conditions: result.conditions,
    physics: result.physics,
    outer: result.outer,
    grid: {
      cellSizeM: grid.cellSizeM,
      nr: grid.nr,
      nz: grid.nz,
      coreCellsR: grid.coreCellsR,
      coreCellsZ: grid.coreCellsZ,
      extentRM: grid.re[grid.nr] as number,
      extentZM: grid.ze[grid.nz] as number,
      stretchedCellsR: grid.stretchedCellsR,
      stretchedCellsZ: grid.stretchedCellsZ,
      ratioR: grid.ratioR,
      ratioZ: grid.ratioZ,
      re: Array.from(grid.re),
      ze: Array.from(grid.ze),
    },
    filledCells,
    boundaryCells,
    kinkCells,
    areaFactors,
    solves: result.solves.map((solve) => ({
      start: solve.start,
      converged: solve.result.converged,
      failure: solve.result.failure,
      iterations: solve.result.iterations,
      restarts: solve.result.restarts,
      relativeScaledResidual: solve.result.relativeScaledResidual,
      residualNorm: solve.result.residualNorm,
      rhsNorm: solve.result.rhsNorm,
      relativeResidual: solve.result.relativeResidual,
      uptakeErrorBound: solve.result.uptakeErrorBound,
      uptakeHalf: solve.result.uptake,
      inflowHalf: solve.result.inflow,
      balance: solve.result.balance,
    })),
    totals: { uptakeHalf, inflowHalf: zeroSolve.result.inflow, totalKind: solved.case.total, total },
    field,
    run,
  };
}

function gridRecord(grid: AxiGrid): AxiSteadyRow["grid"] {
  return {
    cellSizeM: grid.cellSizeM,
    nr: grid.nr,
    nz: grid.nz,
    coreCellsR: grid.coreCellsR,
    coreCellsZ: grid.coreCellsZ,
    extentRM: grid.re[grid.nr] as number,
    extentZM: grid.ze[grid.nz] as number,
    stretchedCellsR: grid.stretchedCellsR,
    stretchedCellsZ: grid.stretchedCellsZ,
    ratioR: grid.ratioR,
    ratioZ: grid.ratioZ,
    re: Array.from(grid.re),
    ze: Array.from(grid.ze),
  };
}

function cellList(grid: Pick<AxiGrid, "nr" | "nz">, occupancy: Uint8Array): Array<[number, number]> {
  const cells: Array<[number, number]> = [];
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) if (occupancy[i + grid.nr * j] === 1) cells.push([i, j]);
  }
  return cells;
}

function boundaryRecord(grid: Pick<AxiGrid, "nr" | "nz">, op: AxiOperator): {
  boundaryCells: number;
  kinkCells: number;
  areaFactors: Array<[number, number, number]>;
} {
  let boundaryCells = 0;
  let kinkCells = 0;
  const areaFactors: Array<[number, number, number]> = [];
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      const p = i + grid.nr * j;
      const mask = op.crystalFaces[p] as number;
      if (op.active[p] !== 1 || mask === 0) continue;
      boundaryCells++;
      if (isKinkMask(mask)) kinkCells++;
      areaFactors.push([i, j, op.areaFactor[p] as number]);
    }
  }
  return { boundaryCells, kinkCells, areaFactors };
}

export interface SolvedGrowthCase {
  readonly case: AxiCase;
  readonly grid: AxiGrid;
  readonly startFilled: Uint8Array;
  readonly result: GrowthResult;
}

/** Build a growth row's grid and start crystal by item 2 and grow it by item 3 to 1.5 R0. */
export function solveGrowthCase(row: AxiCase): SolvedGrowthCase {
  if (row.kind !== "growth") throw new Error(`${row.id} is not a growth row`);
  const grid = makeAxiGrid({
    cellSizeM: row.cellSizeM,
    coreCellsR: row.grid.coreCellsR,
    coreCellsZ: row.grid.coreCellsZ,
    extentRM: row.grid.extentRM,
    extentZM: row.grid.extentZM,
  });
  const startFilled = fillByCentre(grid, (rCells, zCells) => insideNominalBody(row.body, rCells, zCells));
  const result = growCrystal({
    grid,
    filled: startFilled,
    arm: row.arm,
    conditions: registeredConditions(),
    outer: row.outer,
    endRadiusFactor: GROWTH_END_FACTOR,
  });
  return { case: row, grid, startFilled, result };
}

/** The growth row's field file arrays, in GROWTH_FIELD_ARRAY_NAMES order. */
export function growthFieldArrays(solved: SolvedGrowthCase): Array<{ readonly name: GrowthFieldArrayName; readonly data: Float64Array }> {
  const { final } = solved.result;
  const op = final.operator;
  const arrays: Record<GrowthFieldArrayName, Float64Array> = {
    u: final.u,
    fill: final.fill,
    volume: op.volume,
    areaR: op.areaR,
    areaZ: op.areaZ,
    diag: op.diag,
    offW: op.offW,
    offE: op.offE,
    offS: op.offS,
    offN: op.offN,
    crystalG: op.crystalG,
    outerG: op.outerG,
    rhs: op.rhs,
    areaFactor: op.areaFactor,
  };
  return GROWTH_FIELD_ARRAY_NAMES.map((name) => ({ name, data: arrays[name] }));
}

export function assembleGrowthRow(solved: SolvedGrowthCase, field: AxiFieldRecord, run: AxiRunRecord): AxiGrowthRow {
  const { grid, result } = solved;
  const boundary = boundaryRecord(grid, result.final.operator);
  return {
    schema: AXI_ROW_SCHEMA,
    label: AXI_LABEL,
    claimBoundary: AXI_CLAIM_BOUNDARY,
    id: solved.case.id,
    case: solved.case,
    kind: "growth",
    arm: result.arm,
    conditions: result.conditions,
    physics: result.physics,
    outer: result.outer,
    grid: gridRecord(grid),
    startFilledCells: cellList(grid, solved.startFilled),
    filledCells: cellList(grid, result.final.filled),
    boundaryCells: boundary.boundaryCells,
    kinkCells: boundary.kinkCells,
    areaFactors: boundary.areaFactors,
    growth: {
      status: result.status,
      failure: result.failure,
      endRadiusFactor: result.endRadiusFactor,
      startRadiusM: result.startRadiusM,
      targetRadiusM: result.targetRadiusM,
      timeToTargetS: result.timeToTargetS,
      events: result.events.map((event) => ({
        index: event.index,
        timeS: event.timeS,
        stepS: event.stepS,
        solve: { ...event.solve },
        boundaryCells: event.boundaryCells,
        completedVolumeHalfM3: event.completedVolumeHalfM3,
        partialVolumeHalfM3: event.partialVolumeHalfM3,
        completed: event.completed.map(([i, j, f]) => [i, j, f] as const),
        creditHalfM3: event.creditHalfM3,
        reachesTarget: event.reachesTarget,
      })),
      ledger: { ...result.ledger },
    },
    totals: { totalKind: "time-to-size", total: result.timeToTargetS },
    field,
    run,
  };
}

// ---------------------------------------------------------------------------------------------
// Walk references (produced by the `walks` command; the record the table reads).

export interface AxiWalkRecord {
  readonly schema: typeof AXI_WALK_SCHEMA;
  readonly label: typeof AXI_LABEL;
  readonly id: string;
  readonly body: AxiNominalBody;
  /** The settings the walk ran with: the registered ones (item 1), restated from WP1. */
  readonly settings: AxiWalkSettings & { readonly enclosureFactor: number };
  /** Free-space capacitance of the body in its own cells, with its standard error. */
  readonly capacitanceCells: { readonly value: number; readonly standardError: number; readonly walkers: number };
  /** The staircase walked, as coaxial cylinders in cells, and the walk's geometry. */
  readonly staircase: {
    readonly filledCellCount: number;
    readonly cylinders: ReadonlyArray<{ readonly radius: number; readonly zMin: number; readonly zMax: number }>;
    readonly circumscribedRadiusCells: number;
    readonly enclosureRadiusCells: number;
    readonly launchRadiiCells: readonly [number, number];
  };
  readonly inEnclosureCells: { readonly value: number; readonly standardError: number; readonly walkers: number };
  readonly hitProbabilities: {
    readonly inner: { readonly value: number; readonly standardError: number; readonly walkers: number };
    readonly outer: { readonly value: number; readonly standardError: number; readonly walkers: number };
  };
  readonly run: AxiRunRecord;
}

export function assembleWalkRecord(walkCase: AxiWalkCase, walk: AxiWalkResult, settings: AxiWalkSettings, run: AxiRunRecord): AxiWalkRecord {
  return {
    schema: AXI_WALK_SCHEMA,
    label: AXI_LABEL,
    id: walkCase.id,
    body: walkCase.body,
    settings: { walkers: settings.walkers, seed: settings.seed, epsilonCells: settings.epsilonCells, enclosureFactor: AXI_WALK_ENCLOSURE_FACTOR },
    capacitanceCells: { ...walk.capacitanceCells },
    staircase: {
      filledCellCount: walk.filledCellCount,
      cylinders: walk.cylinders.map((cylinder) => ({ ...cylinder })),
      circumscribedRadiusCells: walk.circumscribedRadiusCells,
      enclosureRadiusCells: walk.enclosureRadiusCells,
      launchRadiiCells: walk.launchRadiiCells,
    },
    inEnclosureCells: { ...walk.inEnclosureCells },
    hitProbabilities: { inner: { ...walk.innerHitProbability }, outer: { ...walk.outerHitProbability } },
    run,
  };
}

// ---------------------------------------------------------------------------------------------
// Table.

export interface AxiRowInput {
  readonly row: AxiRowRecord;
  /** The row's field file as read from disk: its digest and decoded arrays; null when absent. */
  readonly field: null | {
    readonly sha256: string;
    readonly bytes: number;
    readonly arrays: ReadonlyMap<string, Float64Array>;
  };
}

export type AxiRowStatus = "scored" | "not-converged" | "refused";

export interface AxiTableRow {
  readonly id: string;
  readonly vcase: AxiVCase;
  readonly family: string;
  readonly armTag: string;
  readonly description: string;
  readonly status: AxiRowStatus;
  readonly refusal: string | null;
  readonly farField: string;
  readonly pairingAdmitted: boolean;
  readonly totalKind: string;
  /** The solver total recomputed here from the reported half-plane uptake. */
  readonly solverTotal: number | null;
  readonly referenceKind: string;
  readonly reference: number | null;
  readonly referenceDetail: string;
  /** Solver total over reference minus one, unrounded. */
  readonly error: number | null;
  /** V1 rows: error times cells per radius, the first-order coefficient of item 6; null elsewhere. */
  readonly errorTimesCellsPerRadius: number | null;
  readonly filledCellCount: number;
  readonly filledVolumeM3: number | null;
  readonly volumeEquivalentRadiusM: number | null;
  readonly mark: null | { readonly bound: number; readonly met: boolean };
  readonly control: null | { readonly kind: string; readonly beyond: number; readonly failsAsRequired: boolean };
  readonly walk: null | {
    readonly id: string;
    readonly capacitanceM: number;
    readonly standardErrorM: number;
    /** Solver over the walk on its own staircase, minus one: the row's transport error. */
    readonly transportError: number | null;
  };
  readonly probe: null | {
    readonly probePercent: number;
    readonly solverPercent: number | null;
    readonly difference: number | null;
    readonly toleranceFraction: number;
    readonly within: boolean;
    readonly source: string;
  };
  /** Discs: the free-space walk on the row's t/a agrees with the table value (item 5); null elsewhere. */
  readonly referenceCheck: null | { readonly walk: string; readonly within: boolean };
  readonly checks: readonly CheckResult[];
  readonly checksPassed: boolean;
  readonly solves: ReadonlyArray<
    Pick<
      AxiSolveRecord,
      "start" | "converged" | "failure" | "iterations" | "restarts" | "relativeScaledResidual" | "relativeResidual" | "uptakeErrorBound" | "balance"
    >
  >;
  readonly boundaryCells: number;
  readonly kinkCells: number;
  readonly wallSeconds: number;
  /** Growth rows: the reading of item 5 ("Growing"), item 6's compactness and check 8; null elsewhere. */
  readonly growth: AxiGrowthReading | null;
}

export interface AxiGrowthReading {
  readonly status: "reached" | "not-converged";
  readonly failure: string | null;
  readonly events: number;
  /** Index of the event whose solve ended in the named failure; null if none did. */
  readonly failedAtEvent: number | null;
  /** R0 and 1.5 R0 from the start cells' volume, recomputed here, m. */
  readonly startRadiusM: number;
  readonly targetRadiusM: number;
  /** Time to 1.5 R0 recomputed here from the final state, s; null if the target was not reached. */
  readonly timeToSizeS: number | null;
  readonly reportedTimeToSizeS: number | null;
  /** t(1.5 R0) of item 5, s. */
  readonly referenceS: number;
  /** Item 6 at the final state. */
  readonly compactness: Compactness;
  /** Partial fill at the final state as a layer over the 1.5 R0 sphere, in cells (the probe's "partial-layer"). */
  readonly meanPartialFillCells: number;
  /** The same layer averaged over the events, from the reported per-event partial volumes. */
  readonly eventAveragedPartialFillCells: number | null;
  /**
   * Each converged event's uptake over the completed-volume sphere's (item 8, F28): `values` in
   * event order (every event but a final failed solve converged), with their mean, least and largest.
   */
  readonly eventUptakeRatio: {
    readonly mean: number | null;
    readonly min: number | null;
    readonly max: number | null;
    readonly events: number;
    readonly values: readonly number[];
  };
  readonly ledger: LedgerReading;
  readonly iterations: { readonly total: number; readonly largestPerEvent: number; readonly restarts: number };
}

export interface AxiWalkAgreement {
  readonly id: string;
  readonly capacitanceCells: number;
  readonly standardErrorCells: number;
  readonly check: null | {
    readonly kind: string;
    readonly valueCells: number;
    readonly standardErrors: number;
    readonly within: boolean;
    readonly source: string;
  };
}

export interface AxiCaseVerdict {
  readonly vcase: AxiVCase;
  readonly rows: number;
  readonly markedRows: ReadonlyArray<{ readonly id: string; readonly met: boolean; readonly error: number | null }>;
  readonly rowsFailingChecks: readonly string[];
  readonly rowsNotScored: readonly string[];
  readonly controls: ReadonlyArray<{ readonly id: string; readonly failsAsRequired: boolean }>;
  /** V2: the disc walks agree with the table values; null elsewhere. */
  readonly referenceChecks: null | { readonly met: boolean; readonly detail: string };
  /** Met by what this table can read. */
  readonly metOnTable: boolean;
  /**
   * The module-replacement controls of item 8 run in solver-axi/test/negative-controls.test.ts; the
   * exact suite run is their receipt. This table does not execute them.
   */
  readonly controlsExecutedBySuite: readonly string[];
}

export type ForecastOutcome = "hit" | "miss" | "not-scored";

export interface AxiForecastMark {
  readonly id: string;
  readonly statement: string;
  readonly outcome: ForecastOutcome;
  /**
   * How the table reads the forecast's rows where item 7 is silent, stated with the outcome so the
   * results page carries it (item 7 attaches no convergence clause to forecasts).
   */
  readonly reading: string;
  readonly detail: string;
}

export interface AxiTable {
  readonly schema: typeof AXI_TABLE_SCHEMA;
  readonly label: typeof AXI_LABEL;
  readonly claimBoundary: string;
  readonly registeredRows: number;
  readonly rows: readonly AxiTableRow[];
  readonly walks: readonly AxiWalkAgreement[];
  /**
   * Item 7, implementation checks (not forecasts): each probe-known row against its scratch value
   * within 0.1 points (plates 1e-6), and the staircase walks at 8 and 16 cells against the
   * boundary-element values within four standard errors. A larger difference is diagnosed before
   * the table is read.
   */
  readonly agreement: {
    readonly rows: ReadonlyArray<{ readonly id: string; readonly solverPercent: number | null; readonly probePercent: number; readonly within: boolean }>;
    readonly walks: ReadonlyArray<{ readonly id: string; readonly standardErrors: number; readonly within: boolean }>;
    readonly allWithin: boolean;
  };
  readonly cases: Readonly<Record<AxiVCase, AxiCaseVerdict>>;
  /**
   * Item 5, "Representation and transport": at 16 cells the absorber's transport error against the
   * walk on its own staircase, shown beside the split rows' extrapolation at their observed order and
   * at first order (2 e4 - e2). Item 5 quotes the reviewers' rerun as +0.82% and +0.86%; that rerun's
   * printed errors (review-reruns-output.txt lines 33-35: 0.1248%, 0.5138%, 0.6842%) give +0.817%
   * and +0.8546% by these formulas, so the quoted +0.86% is not reproduced (0.85 at two decimals).
   * Reported, not marked; null when the roster has no such series.
   */
  readonly splitSeries: null | {
    readonly rows: readonly string[];
    /** Errors against the staircase's volume-equivalent sphere at splits 1, 2, 4. */
    readonly errors: readonly number[];
    readonly observedRatio: number;
    readonly observedOrder: number;
    readonly extrapolatedError: number;
    readonly firstOrderExtrapolatedError: number;
    /** The walk on the 16-cell staircase over the volume-equivalent sphere, minus one. */
    readonly walkOverSphere: number | null;
    /** Solver over that walk at 16 cells, minus one. */
    readonly transportErrorAt16: number | null;
  };
  /**
   * Item 6, "A method miss is recorded with its first-order coefficient": for V1 growing at each
   * alphaHK, error times cells per radius at 8, 16 and 32 cells. Non-transferable beyond the
   * measured configuration (Rule 11): constant kinetics on a compact sphere.
   */
  readonly firstOrderCoefficients: ReadonlyArray<{
    readonly armTag: string;
    readonly rows: ReadonlyArray<{ readonly id: string; readonly cells: number; readonly status: AxiRowStatus; readonly error: number | null; readonly coefficient: number | null }>;
  }>;
  /**
   * Item 6, "If V1 growing misses at 16 cells": the 32-cell growing rows read against the same mark
   * and compactness rule. Its own field: it never changes V1's verdict, G4's reading or F8.
   */
  readonly growthAt32: {
    /** V1 growing missed at 16 cells, so the reading applies. */
    readonly applies: boolean;
    readonly rows: ReadonlyArray<{ readonly id: string; readonly status: AxiRowStatus; readonly error: number | null; readonly compact: boolean | null; readonly met: boolean }>;
    readonly bothMet: boolean;
    /** Every other V1-V3 mark, every check and every control this table reads is met. */
    readonly everythingElseMetOnTable: boolean;
    /** V1b may proceed with its marks read at 32 cells per radius; otherwise kinetics waits for the maker. */
    readonly v1bMayProceedAt32: boolean;
    readonly detail: string;
  };
  readonly forecasts: readonly AxiForecastMark[];
  readonly f8: { readonly outcome: "hit" | "miss"; readonly detail: string };
}

/** The 16-cell staircase absorber and its 2x2 and 4x4 splits (item 4, "V1 checks"). */
export const SPLIT_SERIES = ["v1s-16-pa", "v1r-2", "v1r-4"] as const;

export function splitSeries(rows: readonly AxiTableRow[]): AxiTable["splitSeries"] {
  const series = SPLIT_SERIES.map((id) => rows.find((row) => row.id === id));
  if (series.some((row) => row === undefined || row.error === null)) return null;
  const [base, half, quarter] = series as [AxiTableRow, AxiTableRow, AxiTableRow];
  const errors = [base.error, half.error, quarter.error] as [number, number, number];
  const observedRatio = (errors[1] - errors[0]) / (errors[2] - errors[1]);
  const walk = base.walk;
  const radius = base.volumeEquivalentRadiusM;
  return {
    rows: [...SPLIT_SERIES],
    errors,
    observedRatio,
    observedOrder: Math.log2(observedRatio),
    extrapolatedError: errors[2] + (errors[2] - errors[1]) / (observedRatio - 1),
    firstOrderExtrapolatedError: 2 * errors[2] - errors[1],
    walkOverSphere: walk === null || radius === null ? null : walk.capacitanceM / radius - 1,
    transportErrorAt16: walk === null ? null : walk.transportError,
  };
}

const SUITE_CONTROLS: Readonly<Record<AxiVCase, readonly string[]>> = {
  V1: [
    "planar areas (no 2 pi r): the 16-cell V1 absorber beyond 2%",
    "F fixed at one: V1 at alphaHK 0.01, 16 cells, beyond 2%",
    "an operator omitting one crystal face of each kink cell fails check 3",
  ],
  V2: [],
  V3: ["h/2 dropped from the closure: plates at g 16, alphaHK 1, beyond 1%"],
};

function sameJson(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right);
}

function farFieldText(row: AxiCase): string {
  const field = row.farField;
  switch (field.kind) {
    case "monopole":
      return `monopole at ${field.extentOverRc} R_c`;
    case "dirichlet-box":
      return `Dirichlet box at ${field.extentOverRc} R_c`;
    case "dirichlet-shell":
      return `Dirichlet shell at b = ${field.shellCells} cells`;
    case "source-plane":
      return `source plane at g = ${field.gapCells} cells above the ice`;
  }
}

/**
 * Item 4's admitted pairs, read from the regenerated grid and not the case's label: a monopole at
 * 200 R_c or more with a free-space reference; a Dirichlet shell at b with the shell formula at
 * that b; a source plane at g with the plate formula at that g. Anything else is refused for a mark.
 */
function pairingAdmitted(row: AxiCase, grid: HarnessGrid): boolean {
  const rOut = grid.re[grid.nr] as number;
  const zOut = grid.ze[grid.nz] as number;
  const freeSpace =
    row.reference.kind === "sphere-free-space" ||
    row.reference.kind === "spheroid-free-space" ||
    row.reference.kind === "disc-free-space" ||
    row.reference.kind === "growth-time";
  if (row.farField.kind === "monopole" && freeSpace && row.rcM !== null) {
    const reach = 200 * row.rcM * (1 - 1e-12);
    return row.outer.side === "monopole" && row.outer.top === "monopole" && rOut >= reach && zOut >= reach;
  }
  if (row.farField.kind === "dirichlet-shell" && row.reference.kind === "cylinder-shell") {
    const shell = row.reference.shellCells * row.cellSizeM;
    return row.outer.side === "dirichlet" && row.farField.shellCells === row.reference.shellCells &&
      Math.abs(rOut - shell) <= 1e-12 * shell;
  }
  if (row.farField.kind === "source-plane" && row.reference.kind === "plates-gap" && row.body.kind === "plates") {
    const plane = (row.body.iceCells + row.reference.gapCells) * row.cellSizeM;
    return row.outer.top === "dirichlet" && row.farField.gapCells === row.reference.gapCells &&
      Math.abs(zOut - plane) <= 1e-12 * plane;
  }
  return false;
}

/** What arrayOf and checkField read of a row input (V1-V3 or V1b): the row's id and field record, and the field as read. */
interface FieldInput {
  readonly row: { readonly id: string; readonly field: AxiFieldRecord };
  readonly field: AxiRowInput["field"];
}

function arrayOf(input: FieldInput, name: string): Float64Array {
  const array = input.field?.arrays.get(name);
  if (array === undefined) throw new Error(`${input.row.id}: field array ${name} is missing`);
  return array;
}

/** Identity shared by steady and growth rows; a reason when the row must be refused. */
function commonIdentityProblem(registered: AxiCase, row: AxiRowRecord, grid: HarnessGrid): string | null {
  if (row.schema !== AXI_ROW_SCHEMA) return "schema is missing or unknown";
  if (row.label !== AXI_LABEL) return "label is missing";
  if (row.id !== registered.id) return "row belongs to another id";
  if (!sameJson(row.case, registered)) return "row's case differs from the registered roster";
  if (row.kind !== registered.kind) return `row is not a ${registered.kind} row`;
  if (!sameJson(row.arm, registered.arm)) return "the solver's arm differs from the registered one";
  if (!sameJson(row.conditions, registeredConditions())) return "conditions differ from the registered ones";
  if (!sameJson(row.physics, harnessPhysics(AXI_TEMP_C, AXI_PRESSURE_PA))) return "physics differ from core's";
  if (!sameJson(row.outer, registered.outer)) return "outer faces differ from the registered ones";
  if (
    row.grid.nr !== grid.nr ||
    row.grid.nz !== grid.nz ||
    row.grid.coreCellsR !== grid.coreCellsR ||
    row.grid.coreCellsZ !== grid.coreCellsZ ||
    row.grid.cellSizeM !== grid.cellSizeM
  ) {
    return "grid dimensions differ from item 2's grid";
  }
  return null;
}

/** Identity of a row against the registered case and core; a reason when it must be refused. */
function identityProblem(registered: AxiCase, row: AxiSteadyRow, grid: HarnessGrid): string | null {
  if (row.schema !== AXI_ROW_SCHEMA) return "schema is missing or unknown";
  if (row.label !== AXI_LABEL) return "label is missing";
  if (row.id !== registered.id) return "row belongs to another id";
  if (!sameJson(row.case, registered)) return "row's case differs from the registered roster";
  if (row.kind !== "steady") return "row is not a steady row";
  if (!sameJson(row.arm, registered.arm)) return "the solver's arm differs from the registered one";
  if (!sameJson(row.conditions, registeredConditions())) return "conditions differ from the registered ones";
  if (!sameJson(row.physics, harnessPhysics(AXI_TEMP_C, AXI_PRESSURE_PA))) return "physics differ from core's";
  if (!sameJson(row.outer, registered.outer)) return "outer faces differ from the registered ones";
  if (
    row.grid.nr !== grid.nr ||
    row.grid.nz !== grid.nz ||
    row.grid.coreCellsR !== grid.coreCellsR ||
    row.grid.coreCellsZ !== grid.coreCellsZ ||
    row.grid.cellSizeM !== grid.cellSizeM
  ) {
    return "grid dimensions differ from item 2's grid";
  }
  if (registered.kind === "steady") {
    const expected = nominalCells(registered.body, registered.grid.coreCellsR, registered.grid.coreCellsZ);
    if (!sameJson(row.filledCells, expected)) return "filled cells are not the registered body's";
  }
  if (
    row.solves.length !== 2 ||
    row.solves[0]?.start !== "zero" ||
    row.solves[1]?.start !== "minus-sigma-infinity"
  ) {
    return "solves are not the registered two starts";
  }
  const zero = row.solves[0];
  if (
    row.totals === undefined ||
    row.totals.uptakeHalf !== zero.uptakeHalf ||
    row.totals.inflowHalf !== zero.inflowHalf ||
    row.totals.totalKind !== registered.total
  ) {
    return "totals are not the zero-start solve's";
  }
  if (!(Math.abs(row.totals.total / solverTotal(registered, zero.uptakeHalf, grid) - 1) <= 1e-12)) {
    return "recorded total does not follow from the recorded uptake";
  }
  return null;
}

function checkField(input: FieldInput, grid: HarnessGrid, names: readonly string[]): void {
  const { row, field } = input;
  if (field === null) throw new Error(`refusing to assemble: ${row.id}'s field file is missing, so its checks cannot be computed`);
  if (field.sha256 !== row.field.sha256 || field.bytes !== row.field.bytes) {
    throw new Error(`refusing to assemble: ${row.id}'s field file is not the one its row records`);
  }
  const n = grid.nr * grid.nz;
  const expected = (name: string): number => (name === "areaR" ? (grid.nr + 1) * grid.nz : name === "areaZ" ? grid.nr : n);
  const layout = row.field.layout;
  if (layout.length !== names.length || layout.some((entry, index) => entry.name !== names[index] || entry.length !== expected(entry.name))) {
    throw new Error(`refusing to assemble: ${row.id}'s field layout is not the registered one`);
  }
  for (const name of names) {
    const array = field.arrays.get(name);
    if (array === undefined || array.length !== expected(name)) {
      throw new Error(`refusing to assemble: ${row.id}'s field array ${name} is missing or of the wrong length`);
    }
  }
}

/** Solver total from the reported half-plane uptake (item 5, "Totals"), constants written out here. */
function solverTotal(registered: AxiCase, uptakeHalf: number, grid: HarnessGrid): number {
  const physics = harnessPhysics(AXI_TEMP_C, AXI_PRESSURE_PA);
  switch (registered.total) {
    case "capacitance":
      return (2 * uptakeHalf) / (4 * Math.PI * physics.diffusivityM2S * physics.cSatPerM3 * AXI_SIGMA_INFINITY);
    case "per-length":
      return uptakeHalf / (grid.ze[grid.nz] as number);
    case "per-area": {
      const rOut = grid.re[grid.nr] as number;
      return uptakeHalf / (Math.PI * rOut * rOut);
    }
    case "time-to-size":
      throw new Error(`${registered.id}: time to size is read from growth events, not from a steady uptake`);
  }
}

function referenceFor(
  registered: AxiCase,
  volumeM3: number | null,
): { readonly value: number; readonly detail: string } {
  const conditions = registeredConditions();
  const h = registered.cellSizeM;
  const reference = registered.reference;
  switch (reference.kind) {
    case "sphere-free-space": {
      if (volumeM3 === null) throw new Error("sphere reference needs the filled volume");
      const radius = volumeEquivalentRadius(volumeM3);
      return {
        value: sphereFreeSpaceCapacitance(radius, registered.arm, conditions),
        detail: `sphere of the filled volume, R_eq ${String(radius)} m, sphericalAnalytic with farRadiusM infinite`,
      };
    }
    case "spheroid-free-space": {
      if (volumeM3 === null) throw new Error("spheroid reference needs the filled volume");
      return {
        value: scaledSpheroidCapacitance(reference.equatorialCells * h, reference.polarCells * h, volumeM3),
        detail: "nominal spheroid scaled to the filled volume (spheroidCapacitance)",
      };
    }
    case "disc-free-space":
      if (registered.body.kind !== "disc") throw new Error("disc reference on a non-disc body");
      return {
        value: discCapacitance(registered.body.radiusCells * h, reference.capacitanceOverRadius),
        detail: `exact finite cylinder, C/a ${String(reference.capacitanceOverRadius)} at t/a ${String(reference.thicknessOverRadius)} (Paffuti, arXiv 1801.08202v1)`,
      };
    case "cylinder-shell":
      return {
        value: cylinderPerLength(reference.radiusCells * h, reference.shellCells * h, registered.arm, conditions),
        detail: "per length, 2 pi D c_sat sigma_inf / (ln(b/a) + X0/(alphaHK a))",
      };
    case "plates-gap":
      return {
        value: platesPerArea(reference.gapCells * h, registered.arm, conditions),
        detail: "per area, D c_sat sigma_inf / (g + X0/alphaHK)",
      };
    case "growth-time":
      throw new Error(`${registered.id}: a growth reference is read from growth events`);
  }
}

/** Score one steady row: identity, checks, reference, error, mark, control, walk, probe. */
export function scoreSteadyRow(
  registered: AxiCase,
  input: AxiRowInput,
  walks: ReadonlyMap<string, AxiWalkRecord>,
  walkCases: readonly AxiWalkCase[],
): AxiTableRow {
  const row = input.row as AxiSteadyRow;
  const grid = harnessGrid({
    cellSizeM: registered.cellSizeM,
    coreCellsR: registered.grid.coreCellsR,
    coreCellsZ: registered.grid.coreCellsZ,
    extentRM: registered.grid.extentRM,
    extentZM: registered.grid.extentZM,
  });
  const base = {
    id: registered.id,
    vcase: registered.vcase,
    family: registered.family,
    armTag: registered.armTag,
    description: registered.description,
    farField: farFieldText(registered),
    pairingAdmitted: pairingAdmitted(registered, grid),
    totalKind: registered.total,
    referenceKind: registered.reference.kind,
  };
  const problem = identityProblem(registered, row, grid);
  if (problem !== null) {
    return {
      ...base,
      status: "refused",
      refusal: problem,
      solverTotal: null,
      reference: null,
      referenceDetail: "",
      error: null,
      errorTimesCellsPerRadius: null,
      filledCellCount: Array.isArray(row.filledCells) ? row.filledCells.length : 0,
      filledVolumeM3: null,
      volumeEquivalentRadiusM: null,
      mark: registered.mark === null ? null : { bound: registered.mark.bound, met: false },
      control: registered.control === null ? null : { ...registered.control, failsAsRequired: false },
      walk: null,
      probe: null,
      referenceCheck: null,
      checks: [],
      checksPassed: false,
      solves: [],
      boundaryCells: 0,
      kinkCells: 0,
      wallSeconds: Number.isFinite(row.run?.wallSeconds) ? row.run.wallSeconds : NaN,
      growth: null,
    };
  }
  checkField(input, grid, FIELD_ARRAY_NAMES);

  const occupancy = harnessOccupancy(grid, row.filledCells);
  const physics = harnessPhysics(AXI_TEMP_C, AXI_PRESSURE_PA);
  const copy = harnessOperator(grid, occupancy, physics, registered.arm, registered.outer, AXI_SIGMA_INFINITY);
  const solver: SolverArrays = {
    volume: arrayOf(input, "volume"),
    areaR: arrayOf(input, "areaR"),
    areaZ: arrayOf(input, "areaZ"),
    diag: arrayOf(input, "diag"),
    offW: arrayOf(input, "offW"),
    offE: arrayOf(input, "offE"),
    offS: arrayOf(input, "offS"),
    offN: arrayOf(input, "offN"),
    crystalG: arrayOf(input, "crystalG"),
    outerG: arrayOf(input, "outerG"),
    rhs: arrayOf(input, "rhs"),
    areaFactor: arrayOf(input, "areaFactor"),
  };
  const fromZero = arrayOf(input, "uFromZero");
  const fromMinusSigma = arrayOf(input, "uFromMinusSigma");
  const zeroSolve = row.solves[0] as AxiSolveRecord;
  const minusSolve = row.solves[1] as AxiSolveRecord;
  const total = solverTotal(registered, zeroSolve.uptakeHalf, grid);

  const checks: CheckResult[] = [];
  for (const check of registered.checks) {
    switch (check) {
      case 1:
        checks.push(check1Geometry(grid, { re: row.grid.re, ze: row.grid.ze }, solver, copy));
        break;
      case 2:
        checks.push(check2Matrix(grid, occupancy, solver, copy));
        break;
      case 3:
        checks.push(
          check3Convergence(copy, [
            { reported: zeroSolve, u: fromZero },
            { reported: minusSolve, u: fromMinusSigma },
          ]),
        );
        break;
      case 4: {
        if (registered.rcM === null) throw new Error(`${registered.id}: check 4 needs R_c`);
        checks.push(check4FarField(grid, occupancy, fromZero, registered.rcM, physics, 2 * zeroSolve.uptakeHalf));
        break;
      }
      case 5:
        checks.push(check5Starts(copy, fromZero, fromMinusSigma));
        break;
      case 6:
        checks.push(profileCheck(registered, grid, occupancy, fromZero));
        break;
      case 7:
        checks.push(check7AreaFactor(copy, solver.areaFactor, registered.vcase === "V3"));
        break;
      default:
        throw new Error(`refusing to assemble: ${registered.id} names check ${String(check)}, which a steady row cannot compute`);
    }
  }
  for (const check of checks) {
    if (check.value !== null && !Number.isFinite(check.value) && check.passed) {
      throw new Error(`refusing to assemble: ${registered.id} check ${check.check} has no finite result`);
    }
  }
  const checksPassed = checks.length === registered.checks.length && checks.every((check) => check.passed);
  const converged = row.solves.every((solve) => solve.converged);

  const volume =
    registered.body.kind === "cylinder" || registered.body.kind === "plates" ? null : filledVolume(row.filledCells, grid.re, grid.ze);
  const reference = referenceFor(registered, volume);
  const error = total / reference.value - 1;
  const status: AxiRowStatus = converged ? "scored" : "not-converged";
  const admitted = base.pairingAdmitted;

  // Item 5, "Discs": before scoring, the free-space walk on the disc must agree with the table
  // value within four standard errors; unresolved, the disc is unscored (its mark is not met).
  let referenceCheck: AxiTableRow["referenceCheck"] = null;
  if (registered.reference.kind === "disc-free-space") {
    const walkCase = walkCases.find((entry) => entry.id === registered.walk);
    const record = registered.walk === null ? undefined : walks.get(registered.walk);
    if (walkCase === undefined || record === undefined || walkCase.check?.kind !== "paffuti") {
      throw new Error(`refusing to assemble: the disc walk of ${registered.id} is missing`);
    }
    referenceCheck = { walk: walkCase.id, within: walkAgreement(walkCase, record).check?.within === true };
  }
  const mark =
    registered.mark === null
      ? null
      : {
          bound: registered.mark.bound,
          met:
            status === "scored" &&
            admitted &&
            Math.abs(error) <= registered.mark.bound &&
            (referenceCheck === null || referenceCheck.within),
        };
  const control =
    registered.control === null
      ? null
      : {
          ...registered.control,
          // Beyond its bound against free space, and refused for a mark (it carries none, and
          // its pairing is not admitted).
          failsAsRequired: Math.abs(error) > registered.control.beyond && !admitted && registered.mark === null,
        };

  let walk: AxiTableRow["walk"] = null;
  if (registered.walk !== null) {
    const walkCase = walkCases.find((entry) => entry.id === registered.walk);
    const record = walks.get(registered.walk);
    if (walkCase === undefined || record === undefined) {
      throw new Error(`refusing to assemble: walk reference ${registered.walk} of ${registered.id} is missing`);
    }
    const staircase = walkCase.check?.kind !== "paffuti";
    // A disc walk is on one disc of the row's t/a; capacitance scales with size, so it is shown at
    // the row's own radius. It is the reference check, not a transport denominator.
    let scale = walkCase.cellSizeM;
    if (!staircase && registered.body.kind === "disc" && walkCase.body.kind === "disc") {
      scale = (walkCase.cellSizeM * registered.body.radiusCells) / walkCase.body.radiusCells;
    }
    const capacitanceM = record.capacitanceCells.value * scale;
    walk = {
      id: walkCase.id,
      capacitanceM,
      standardErrorM: record.capacitanceCells.standardError * scale,
      // Item 5: a free-space row over the free-space walk on its own staircase. The Dirichlet box
      // (not an admitted pairing) shows the walk beside it but carries no transport error.
      transportError: staircase && admitted && registered.total === "capacitance" ? total / capacitanceM - 1 : null,
    };
  }

  const probe = probeAgreement(registered, error);

  return {
    ...base,
    status,
    refusal: null,
    solverTotal: total,
    reference: reference.value,
    referenceDetail: reference.detail,
    error,
    errorTimesCellsPerRadius:
      registered.family === "v1s" || registered.family === "v1h" || registered.family === "v1g"
        ? error * registered.idNumber
        : null,
    filledCellCount: row.filledCells.length,
    filledVolumeM3: volume,
    volumeEquivalentRadiusM: volume === null ? null : volumeEquivalentRadius(volume),
    mark,
    control,
    walk,
    probe,
    referenceCheck,
    checks,
    checksPassed,
    solves: row.solves.map((solve) => ({
      start: solve.start,
      converged: solve.converged,
      failure: solve.failure,
      iterations: solve.iterations,
      restarts: solve.restarts,
      relativeScaledResidual: solve.relativeScaledResidual,
      relativeResidual: solve.relativeResidual,
      uptakeErrorBound: solve.uptakeErrorBound,
      balance: solve.balance,
    })),
    boundaryCells: row.boundaryCells,
    kinkCells: row.kinkCells,
    wallSeconds: row.run.wallSeconds,
    growth: null,
  };
}

function probeAgreement(registered: AxiCase, error: number | null): AxiTableRow["probe"] {
  if (registered.probe === null) return null;
  const value = registered.probe;
  const difference = error === null ? null : error - value.percent / 100;
  return {
    probePercent: value.percent,
    solverPercent: error === null ? null : 100 * error,
    difference,
    toleranceFraction: value.toleranceFraction,
    within: difference !== null && Math.abs(difference) <= value.toleranceFraction,
    source: value.source,
  };
}

/** Problems with a growth row's own record: start crystal, events and final crystal. */
function growthIdentityProblem(registered: AxiCase, row: AxiGrowthRow, grid: HarnessGrid): string | null {
  const common = commonIdentityProblem(registered, row, grid);
  if (common !== null) return common;
  const expected = nominalCells(registered.body, registered.grid.coreCellsR, registered.grid.coreCellsZ);
  if (!sameJson(row.startFilledCells, expected)) return "start cells are not the registered body's";
  const growth = row.growth;
  if (growth === undefined || growth.endRadiusFactor !== GROWTH_END_FACTOR) return "the end radius is not the registered 1.5 R0";
  const events = growth.events;
  if (!Array.isArray(events) || events.length === 0) return "no growth event";
  for (let index = 0; index < events.length; index++) {
    const event = events[index] as AxiGrowthEventRecord;
    const last = index === events.length - 1;
    if (event.index !== index) return `event ${index} is out of order`;
    if (!last && (!event.solve.converged || event.reachesTarget)) return `event ${index} continues after it should have ended`;
  }
  const final = events[events.length - 1] as AxiGrowthEventRecord;
  if (growth.status === "reached") {
    if (!final.solve.converged || !final.reachesTarget || final.completed.length !== 0) return "a reached row's last event does not reach the target";
    if (growth.timeToTargetS === null || growth.failure !== null) return "a reached row records no time to size";
  } else if (growth.status === "not-converged") {
    if (final.solve.converged || final.reachesTarget || growth.timeToTargetS !== null || growth.failure === null) {
      return "a not-converged row's last event is not its failed solve";
    }
  } else {
    return "growth status is unknown";
  }
  if (row.totals?.totalKind !== "time-to-size" || row.totals.total !== growth.timeToTargetS) return "totals are not the growth's time to size";
  // The final crystal is the start crystal plus every completion, each completed once.
  const occupancy = harnessOccupancy(grid, row.startFilledCells);
  for (const event of events) {
    for (const [i, j] of event.completed) {
      const p = i + grid.nr * j;
      if (!Number.isSafeInteger(i) || !Number.isSafeInteger(j) || i < 0 || j < 0 || i >= grid.nr || j >= grid.nz || occupancy[p] === 1) {
        return `completion (${String(i)}, ${String(j)}) is not an empty cell`;
      }
      occupancy[p] = 1;
    }
  }
  const finalCells: Array<[number, number]> = [];
  for (let j = 0; j < grid.nz; j++) for (let i = 0; i < grid.nr; i++) if (occupancy[i + grid.nr * j] === 1) finalCells.push([i, j]);
  if (!sameJson(row.filledCells, finalCells)) return "the final cells are not the start cells plus the completions";
  return null;
}

/** Score one growth row: identity, checks 1, 2, 3, 7, 8, time to 1.5 R0 against t(R), compactness, F28. */
export function scoreGrowthRow(registered: AxiCase, input: AxiRowInput): AxiTableRow {
  const row = input.row as AxiGrowthRow;
  const grid = harnessGrid({
    cellSizeM: registered.cellSizeM,
    coreCellsR: registered.grid.coreCellsR,
    coreCellsZ: registered.grid.coreCellsZ,
    extentRM: registered.grid.extentRM,
    extentZM: registered.grid.extentZM,
  });
  const admitted = pairingAdmitted(registered, grid);
  const base = {
    id: registered.id,
    vcase: registered.vcase,
    family: registered.family,
    armTag: registered.armTag,
    description: registered.description,
    farField: farFieldText(registered),
    pairingAdmitted: admitted,
    totalKind: registered.total,
    referenceKind: registered.reference.kind,
  };
  const problem = growthIdentityProblem(registered, row, grid);
  if (problem !== null) {
    return {
      ...base,
      status: "refused",
      refusal: problem,
      solverTotal: null,
      reference: null,
      referenceDetail: "",
      error: null,
      errorTimesCellsPerRadius: null,
      filledCellCount: Array.isArray(row.filledCells) ? row.filledCells.length : 0,
      filledVolumeM3: null,
      volumeEquivalentRadiusM: null,
      mark: registered.mark === null ? null : { bound: registered.mark.bound, met: false },
      control: null,
      walk: null,
      probe: null,
      referenceCheck: null,
      checks: [],
      checksPassed: false,
      solves: [],
      boundaryCells: 0,
      kinkCells: 0,
      wallSeconds: Number.isFinite(row.run?.wallSeconds) ? row.run.wallSeconds : NaN,
      growth: null,
    };
  }
  if (registered.arm.kind !== "constant") throw new Error(`refusing to assemble: growth row ${registered.id} has no constant alphaHK`);
  checkField(input, grid, GROWTH_FIELD_ARRAY_NAMES);

  const physics = harnessPhysics(AXI_TEMP_C, AXI_PRESSURE_PA);
  const conditions = registeredConditions();
  const occupancy = harnessOccupancy(grid, row.filledCells);
  const copy = harnessOperator(grid, occupancy, physics, registered.arm, registered.outer, AXI_SIGMA_INFINITY);
  const solver: SolverArrays = {
    volume: arrayOf(input, "volume"),
    areaR: arrayOf(input, "areaR"),
    areaZ: arrayOf(input, "areaZ"),
    diag: arrayOf(input, "diag"),
    offW: arrayOf(input, "offW"),
    offE: arrayOf(input, "offE"),
    offS: arrayOf(input, "offS"),
    offN: arrayOf(input, "offN"),
    crystalG: arrayOf(input, "crystalG"),
    outerG: arrayOf(input, "outerG"),
    rhs: arrayOf(input, "rhs"),
    areaFactor: arrayOf(input, "areaFactor"),
  };
  const u = arrayOf(input, "u");
  const fills = arrayOf(input, "fill");
  const growth = row.growth;
  const events = growth.events;
  const final = events[events.length - 1] as AxiGrowthEventRecord;
  const allConverged = events.every((event) => event.solve.converged);
  const ledgerEvents: LedgerEvent[] = events.map((event) => ({
    timeS: event.timeS,
    stepS: event.stepS,
    uptakeHalf: event.solve.uptakeHalf,
    converged: event.solve.converged,
    reachesTarget: event.reachesTarget,
    completed: event.completed,
  }));
  const ledger = harnessLedger(copy, grid, row.startFilledCells, occupancy, fills, ledgerEvents, physics.cIcePerM3);

  const checks: CheckResult[] = [];
  for (const check of registered.checks) {
    switch (check) {
      case 1:
        checks.push(check1Geometry(grid, { re: row.grid.re, ze: row.grid.ze }, solver, copy));
        break;
      case 2:
        checks.push(check2Matrix(grid, occupancy, solver, copy));
        break;
      case 3: {
        // The final solve is recomputed from the published field; every earlier solve's reported
        // convergence is required too (their fields are not published). The detail states this
        // limit on the check's independence for growth rows.
        const check = check3Convergence(copy, [
          { reported: { start: `final event ${final.index}`, converged: allConverged, uptakeHalf: final.solve.uptakeHalf }, u },
        ]);
        checks.push({
          ...check,
          detail:
            `${check.detail}; limit: only the final solve is recomputed from a published field; the convergence and uptakes ` +
            `of the ${events.length - 1} earlier solve(s) are the row's own report (their fields are not published)`,
        });
        break;
      }
      case 7:
        checks.push(check7AreaFactor(copy, solver.areaFactor, false));
        break;
      case 8: {
        const check = check8Growth(copy, occupancy, fills, ledgerEvents, ledger);
        checks.push({
          ...check,
          detail: `${check.detail}; limit: sum(U dt) uses each completed step's reported uptake (earlier events' fields are not published)`,
        });
        break;
      }
      default:
        throw new Error(`refusing to assemble: ${registered.id} names check ${String(check)}, which a growth row cannot compute`);
    }
  }
  for (const check of checks) {
    if (check.value !== null && !Number.isFinite(check.value) && check.passed) {
      throw new Error(`refusing to assemble: ${registered.id} check ${check.check} has no finite result`);
    }
  }
  const checksPassed = checks.length === registered.checks.length && checks.every((check) => check.passed);

  // Item 5, "Growing": R0 from the start cells, the mass-equivalent radius read at 1.5 R0, the
  // time interpolated inside the last step from the final state recomputed here.
  const startVolume = filledVolume(row.startFilledCells, grid.re, grid.ze);
  const startRadiusM = volumeEquivalentRadius(startVolume);
  const targetRadiusM = GROWTH_END_FACTOR * startRadiusM;
  const targetVolumeHalf = ((4 / 3) * Math.PI * targetRadiusM ** 3) / 2;
  const referenceS = growthTimeToRadius(targetRadiusM, startRadiusM, registered.arm.alphaHK, conditions);
  let timeToSizeS: number | null = null;
  if (growth.status === "reached" && allConverged) {
    const uptakeHalf = harnessFluxTotals(copy, u).uptake;
    const massNow = ledger.completedVolumeHalfM3 + ledger.partialVolumeHalfM3;
    timeToSizeS = final.timeS + (targetVolumeHalf - massNow) / (uptakeHalf / physics.cIcePerM3);
  }
  const status: AxiRowStatus = timeToSizeS !== null ? "scored" : "not-converged";
  const error = timeToSizeS === null ? null : timeToSizeS / referenceS - 1;
  const shape = compactness(occupancy, grid.nr, grid.nz, grid.re, grid.ze);
  const layerArea = 4 * Math.PI * targetRadiusM * targetRadiusM;
  const meanPartialFillCells = (2 * ledger.partialVolumeHalfM3) / layerArea / registered.cellSizeM;
  const converged = events.filter((event) => event.solve.converged);
  const eventAveragedPartialFillCells =
    converged.length === 0
      ? null
      : converged.reduce((sum, event) => sum + (2 * event.partialVolumeHalfM3) / layerArea / registered.cellSizeM, 0) / converged.length;

  // F28: each converged event's uptake over the uptake of the sphere of its completed volume.
  let completedHalf = ledger.startVolumeHalfM3;
  const ratios: number[] = [];
  const freeSpaceFlux = 4 * Math.PI * physics.diffusivityM2S * physics.cSatPerM3 * AXI_SIGMA_INFINITY;
  for (const event of events) {
    if (event.solve.converged) {
      const radius = volumeEquivalentRadius(2 * completedHalf);
      const sphere = freeSpaceFlux * sphereFreeSpaceCapacitance(radius, registered.arm, conditions);
      ratios.push((2 * event.solve.uptakeHalf) / sphere);
    }
    for (const [i, j] of event.completed) completedHalf += copy.volume[i + grid.nr * j] as number;
  }
  const eventUptakeRatio = {
    mean: ratios.length === 0 ? null : ratios.reduce((sum, value) => sum + value, 0) / ratios.length,
    min: ratios.length === 0 ? null : ratios.reduce((least, value) => Math.min(least, value), Infinity),
    max: ratios.length === 0 ? null : ratios.reduce((largest, value) => Math.max(largest, value), -Infinity),
    events: ratios.length,
    values: ratios,
  };

  const mark =
    registered.mark === null
      ? null
      : {
          bound: registered.mark.bound,
          met: status === "scored" && admitted && error !== null && Math.abs(error) <= registered.mark.bound && shape.compact,
        };
  const iterations = events.reduce((sum, event) => sum + event.solve.iterations, 0);
  const failedAt = events.find((event) => !event.solve.converged);
  return {
    ...base,
    status,
    refusal: null,
    solverTotal: timeToSizeS,
    reference: referenceS,
    referenceDetail: `t(1.5 R0) = [(R^2 - R0^2)/2 + (X0/alphaHK)(R - R0)] / (X0 vKin sigma_inf), R0 ${String(startRadiusM)} m from the start cells`,
    error,
    errorTimesCellsPerRadius: error === null ? null : error * registered.idNumber,
    filledCellCount: row.filledCells.length,
    filledVolumeM3: 2 * ledger.completedVolumeHalfM3,
    volumeEquivalentRadiusM: volumeEquivalentRadius(2 * ledger.completedVolumeHalfM3),
    mark,
    control: null,
    walk: null,
    probe: probeAgreement(registered, error),
    referenceCheck: null,
    checks,
    checksPassed,
    solves: [],
    boundaryCells: row.boundaryCells,
    kinkCells: row.kinkCells,
    wallSeconds: row.run.wallSeconds,
    growth: {
      status: growth.status,
      failure: growth.failure,
      events: events.length,
      failedAtEvent: failedAt === undefined ? null : failedAt.index,
      startRadiusM,
      targetRadiusM,
      timeToSizeS,
      reportedTimeToSizeS: growth.timeToTargetS,
      referenceS,
      compactness: shape,
      meanPartialFillCells,
      eventAveragedPartialFillCells,
      eventUptakeRatio,
      ledger,
      iterations: {
        total: iterations,
        largestPerEvent: events.reduce((largest, event) => Math.max(largest, event.solve.iterations), 0),
        restarts: events.reduce((sum, event) => sum + event.solve.restarts, 0),
      },
    },
  };
}

function profileCheck(registered: AxiCase, grid: HarnessGrid, occupancy: Uint8Array, u: Float64Array): CheckResult {
  const conditions = registeredConditions();
  const h = registered.cellSizeM;
  const reference = registered.reference;
  if (reference.kind === "cylinder-shell") {
    const radius = reference.radiusCells * h;
    const shell = reference.shellCells * h;
    return check6Profile(
      grid,
      occupancy,
      u,
      AXI_SIGMA_INFINITY,
      (rM) => cylinderProfileSigma(rM, radius, shell, registered.arm, conditions),
      CYLINDER_PROFILE_LIMIT,
    );
  }
  if (reference.kind === "plates-gap" && registered.body.kind === "plates") {
    const ice = registered.body.iceCells * h;
    const gap = reference.gapCells * h;
    return check6Profile(
      grid,
      occupancy,
      u,
      AXI_SIGMA_INFINITY,
      (_rM, zM) => platesProfileSigma(zM, ice, gap, registered.arm, conditions),
      PLATES_PROFILE_LIMIT,
    );
  }
  throw new Error(`refusing to assemble: ${registered.id} names check 6 without a V3 profile`);
}

/** The registered walk settings (item 1), as a walk record must carry them. */
export function registeredWalkSettings(): AxiWalkRecord["settings"] {
  return {
    walkers: AXI_WALK_SETTINGS.walkers,
    seed: AXI_WALK_SETTINGS.seed,
    epsilonCells: AXI_WALK_SETTINGS.epsilonCells,
    enclosureFactor: AXI_WALK_ENCLOSURE_FACTOR,
  };
}

function walkAgreement(walkCase: AxiWalkCase, record: AxiWalkRecord): AxiWalkAgreement {
  const value = record.capacitanceCells?.value;
  const standardError = record.capacitanceCells?.standardError;
  if (record.schema !== AXI_WALK_SCHEMA || record.id !== walkCase.id || !sameJson(record.body, walkCase.body)) {
    throw new Error(`refusing to assemble: walk ${walkCase.id} is not the registered walk`);
  }
  if (!sameJson(record.settings, registeredWalkSettings()) || record.capacitanceCells.walkers !== 2 * AXI_WALK_SETTINGS.walkers) {
    throw new Error(`refusing to assemble: walk ${walkCase.id} did not run with the registered settings`);
  }
  // The body walked is the staircase of the registered body's cells (item 2's crystal rule).
  const bounds = bodyBoundingCells(walkCase.body);
  if (!sameJson(record.staircase?.cylinders, staircaseCylinders(nominalCells(walkCase.body, bounds.r, bounds.z)))) {
    throw new Error(`refusing to assemble: walk ${walkCase.id} did not walk the registered body's staircase`);
  }
  if (!Number.isFinite(value) || !Number.isFinite(standardError) || !(standardError > 0)) {
    throw new Error(`refusing to assemble: walk ${walkCase.id} has no finite estimate`);
  }
  return {
    id: walkCase.id,
    capacitanceCells: value,
    standardErrorCells: standardError,
    check:
      walkCase.check === null
        ? null
        : {
            kind: walkCase.check.kind,
            valueCells: walkCase.check.valueCells,
            standardErrors: Math.abs(value - walkCase.check.valueCells) / standardError,
            within: Math.abs(value - walkCase.check.valueCells) <= WALK_AGREEMENT_STANDARD_ERRORS * standardError,
            source: walkCase.check.source,
          },
  };
}

function markForecast(forecast: AxiForecast, rows: readonly AxiTableRow[]): AxiForecastMark {
  const find = (id: string): AxiTableRow | undefined => rows.find((row) => row.id === id);
  const rule = forecast.rule;
  switch (rule.kind) {
    case "error-within": {
      const named = rule.rows.map(find);
      const within = (row: AxiTableRow | undefined): boolean => row !== undefined && row.error !== null && Math.abs(row.error) <= rule.bound;
      const inside = named.filter((row) => within(row) && row?.status === "scored").length;
      const insideIgnoringConvergence = named.filter((row) => within(row) && row?.status !== "refused").length;
      return {
        id: forecast.id,
        statement: forecast.statement,
        outcome: inside === rule.rows.length ? "hit" : "miss",
        reading:
          "a row counts inside only when it is scored: every solve converged and the row is not refused (item 3: a solve at " +
          "20,000 iterations ends in a named failure). Item 7 gives forecasts no convergence clause, so this is the table's " +
          "reading; the detail also gives the count without it.",
        detail:
          `${inside} of ${rule.rows.length} inside: ${named
            .map((row, index) => `${rule.rows[index]} ${row === undefined || row.error === null ? "no error" : `${(100 * row.error).toFixed(4)}% (${row.status})`}`)
            .join("; ")}` +
          `; without the convergence condition (refused rows still outside) ${insideIgnoringConvergence} of ${rule.rows.length} inside`,
      };
    }
    case "wall-time": {
      const seconds = rows.map((row) => row.wallSeconds);
      const total = seconds.reduce((sum, value) => sum + value, 0);
      const longest = seconds.reduce((worst, value) => Math.max(worst, value), 0);
      const clauses = [Number.isFinite(total) && total <= rule.totalSeconds, seconds.every((value) => Number.isFinite(value) && value <= rule.perRowSeconds)];
      return {
        id: forecast.id,
        statement: forecast.statement,
        outcome: clauses.every(Boolean) ? "hit" : "miss",
        reading: "every registered row's recorded wall time counts, converged or not; bounds inclusive.",
        detail: `${clauses.filter(Boolean).length} of 2 clauses: total ${total.toFixed(1)} s over ${rows.length} rows, longest ${longest.toFixed(1)} s`,
      };
    }
    case "event-averaged-uptake": {
      const named = rule.rows.map(find);
      const inside = named.filter((row) => {
        const mean = row?.growth?.eventUptakeRatio.mean ?? null;
        return row !== undefined && row.status === "scored" && mean !== null && mean >= rule.low && mean <= rule.high;
      }).length;
      return {
        id: forecast.id,
        statement: forecast.statement,
        outcome: inside === rule.rows.length ? "hit" : "miss",
        reading:
          "a row counts only when it is scored: grown to 1.5 R0 with every solve converged; the average is over the converged " +
          "events of that growth (a row stopped by a named failure has no growth to 1.5 R0 to average).",
        detail: `${inside} of ${rule.rows.length} inside: ${named
          .map((row, index) => {
            const mean = row?.growth?.eventUptakeRatio.mean ?? null;
            return `${rule.rows[index]} ${mean === null ? "no converged event" : mean.toFixed(6)} (${row?.status ?? "absent"})`;
          })
          .join("; ")}`,
      };
    }
  }
}

/** Item 6: error times cells per radius of the V1 growing rows at each alphaHK. */
function firstOrderCoefficients(rows: readonly AxiTableRow[], roster: AxiRoster): AxiTable["firstOrderCoefficients"] {
  const growing = roster.cases.filter((row) => row.family === "v1g");
  const arms = [...new Set(growing.map((row) => row.armTag))];
  return arms.map((armTag) => ({
    armTag,
    rows: growing
      .filter((row) => row.armTag === armTag)
      .sort((left, right) => left.idNumber - right.idNumber)
      .map((registered) => {
        const row = rows.find((entry) => entry.id === registered.id) as AxiTableRow;
        return {
          id: registered.id,
          cells: registered.idNumber,
          status: row.status,
          error: row.error,
          coefficient: row.errorTimesCellsPerRadius,
        };
      }),
  }));
}

/** The marked 16-cell growing rows and the 32-cell rows item 6 reads if they miss. */
export const GROWTH_MARKED_AT_16 = ["v1g-16-a0p1", "v1g-16-a0p01"] as const;
export const GROWTH_READ_AT_32 = ["v1g-32-a0p1", "v1g-32-a0p01"] as const;

/**
 * Item 6, "If V1 growing misses at 16 cells": the 32-cell growing rows against the same mark and
 * compactness rule; with every other V1-V3 mark, check and control met, V1b may proceed at 32 cells
 * per radius. It never changes V1's verdict, G4's reading or F8.
 */
function growthAt32Reading(
  rows: readonly AxiTableRow[],
  walkAgreements: readonly AxiWalkAgreement[],
): AxiTable["growthAt32"] {
  const find = (id: string): AxiTableRow | undefined => rows.find((row) => row.id === id);
  const at16 = GROWTH_MARKED_AT_16.map(find);
  if (at16.some((row) => row === undefined) || GROWTH_READ_AT_32.some((id) => find(id) === undefined)) {
    return { applies: false, rows: [], bothMet: false, everythingElseMetOnTable: false, v1bMayProceedAt32: false, detail: "the roster has no 16- and 32-cell growing rows" };
  }
  const applies = at16.some((row) => row?.mark?.met !== true);
  const bound = (at16[0] as AxiTableRow).mark?.bound ?? 0.02;
  const read = GROWTH_READ_AT_32.map((id) => {
    const row = find(id) as AxiTableRow;
    const compact = row.growth === null ? null : row.growth.compactness.compact;
    const met = row.status === "scored" && row.pairingAdmitted && row.error !== null && Math.abs(row.error) <= bound && compact === true;
    return { id, status: row.status, error: row.error, compact, met };
  });
  const bothMet = read.every((row) => row.met);
  const otherMarks = rows.filter((row) => row.mark !== null && !(GROWTH_MARKED_AT_16 as readonly string[]).includes(row.id));
  const discWalks = walkAgreements.filter((walk) => walk.check?.kind === "paffuti");
  const everythingElseMetOnTable =
    otherMarks.every((row) => row.mark?.met === true) &&
    rows.every((row) => row.checksPassed && row.status !== "refused") &&
    rows.every((row) => row.control === null || row.control.failsAsRequired) &&
    discWalks.length > 0 &&
    discWalks.every((walk) => walk.check?.within === true);
  const v1bMayProceedAt32 = applies && bothMet && everythingElseMetOnTable;
  return {
    applies,
    rows: read,
    bothMet,
    everythingElseMetOnTable,
    v1bMayProceedAt32,
    detail: !applies
      ? "V1 growing met its mark at 16 cells; the 32-cell reading does not apply"
      : v1bMayProceedAt32
        ? "V1 growing missed at 16 cells; both 32-cell rows meet the mark and compactness rule and every other mark, check and control on this table is met, so V1b may proceed with its marks read at 32 cells per radius (the suite's executed controls are read from its receipt). G4's reading and F8 are unchanged."
        : "V1 growing missed at 16 cells and the 32-cell reading is not met on this table, so kinetics in this solver waits for the maker. G4's reading and F8 are unchanged.",
  };
}

/**
 * The table over a roster: the registered one by default. A unit test may pass a synthetic roster
 * to run the pipeline end to end; the command line has no option to change it.
 */
export function assembleAxiTable(
  rows: ReadonlyMap<string, AxiRowInput>,
  walks: ReadonlyMap<string, AxiWalkRecord>,
  roster: AxiRoster = AXI_ROSTER,
): AxiTable {
  const missingRows = roster.cases.filter((row) => !rows.has(row.id)).map((row) => row.id);
  const neededWalks = new Set<string>(roster.walks.map((walk) => walk.id));
  for (const row of roster.cases) if (row.walk !== null) neededWalks.add(row.walk);
  const missingWalks = [...neededWalks].filter((id) => !walks.has(id)).sort();
  const strays = [...rows.keys()].filter((id) => !roster.cases.some((row) => row.id === id));
  if (missingRows.length > 0 || missingWalks.length > 0 || strays.length > 0) {
    throw new Error(
      `refusing to assemble the table: ${missingRows.length} registered row(s) missing` +
        (missingRows.length > 0 ? ` (${missingRows.join(", ")})` : "") +
        `; ${missingWalks.length} walk reference(s) missing` +
        (missingWalks.length > 0 ? ` (${missingWalks.join(", ")})` : "") +
        (strays.length > 0 ? `; unregistered rows present (${strays.join(", ")})` : ""),
    );
  }
  const walkAgreements = roster.walks.map((walkCase) => walkAgreement(walkCase, walks.get(walkCase.id) as AxiWalkRecord));

  const scored: AxiTableRow[] = [];
  for (const registered of roster.cases) {
    const input = rows.get(registered.id) as AxiRowInput;
    scored.push(registered.kind === "growth" ? scoreGrowthRow(registered, input) : scoreSteadyRow(registered, input, walks, roster.walks));
  }

  const agreementRows = scored
    .filter((row) => row.probe !== null)
    .map((row) => {
      const probe = row.probe as NonNullable<AxiTableRow["probe"]>;
      return { id: row.id, solverPercent: probe.solverPercent, probePercent: probe.probePercent, within: probe.within };
    });
  const agreementWalks = walkAgreements
    .filter((walk) => walk.check?.kind === "boundary-element")
    .map((walk) => {
      const check = walk.check as NonNullable<AxiWalkAgreement["check"]>;
      return { id: walk.id, standardErrors: check.standardErrors, within: check.within };
    });

  const verdict = (vcase: AxiVCase): AxiCaseVerdict => {
    const members = scored.filter((row) => row.vcase === vcase);
    const markedRows = members
      .filter((row) => row.mark !== null)
      .map((row) => ({ id: row.id, met: (row.mark as { met: boolean }).met, error: row.error }));
    const rowsFailingChecks = members.filter((row) => !row.checksPassed).map((row) => row.id);
    const rowsNotScored = members.filter((row) => row.status !== "scored").map((row) => row.id);
    const controls = members
      .filter((row) => row.control !== null)
      .map((row) => ({ id: row.id, failsAsRequired: (row.control as { failsAsRequired: boolean }).failsAsRequired }));
    let referenceChecks: AxiCaseVerdict["referenceChecks"] = null;
    if (vcase === "V2") {
      const discWalks = walkAgreements.filter((walk) => walk.check?.kind === "paffuti");
      const met = discWalks.length > 0 && discWalks.every((walk) => walk.check?.within === true);
      referenceChecks = {
        met,
        detail: discWalks.map((walk) => `${walk.id}: ${walk.check?.standardErrors.toFixed(2)} standard errors from the table value`).join("; "),
      };
    }
    const metOnTable =
      members.length > 0 &&
      markedRows.every((row) => row.met) &&
      rowsFailingChecks.length === 0 &&
      rowsNotScored.length === 0 &&
      controls.every((control) => control.failsAsRequired) &&
      (referenceChecks === null || referenceChecks.met);
    return {
      vcase,
      rows: members.length,
      markedRows,
      rowsFailingChecks,
      rowsNotScored,
      controls,
      referenceChecks,
      metOnTable,
      controlsExecutedBySuite: SUITE_CONTROLS[vcase],
    };
  };
  const cases = { V1: verdict("V1"), V2: verdict("V2"), V3: verdict("V3") };
  const allMet = cases.V1.metOnTable && cases.V2.metOnTable && cases.V3.metOnTable;
  return {
    schema: AXI_TABLE_SCHEMA,
    label: AXI_LABEL,
    claimBoundary: AXI_CLAIM_BOUNDARY,
    registeredRows: roster.cases.length,
    rows: scored,
    walks: walkAgreements,
    agreement: {
      rows: agreementRows,
      walks: agreementWalks,
      allWithin: agreementRows.every((row) => row.within) && agreementWalks.every((walk) => walk.within),
    },
    cases,
    splitSeries: splitSeries(scored),
    firstOrderCoefficients: firstOrderCoefficients(scored, roster),
    growthAt32: growthAt32Reading(scored, walkAgreements),
    forecasts: roster.forecasts.map((forecast) => markForecast(forecast, scored)),
    f8: {
      outcome: allMet ? "hit" : "miss",
      detail:
        `V1 ${cases.V1.metOnTable ? "met" : "unmet"}, V2 ${cases.V2.metOnTable ? "met" : "unmet"}, ` +
        `V3 ${cases.V3.metOnTable ? "met" : "unmet"} on this table; the suite's executed controls are read from its receipt`,
    },
  };
}

// =============================================================================================
// V1b (WP4 V1b protocol, registered 2026-12-01 before any V1b code). The producer builds a V1b row
// from the solver; the table reads published rows and their field files and recomputes every
// reference, error, mark, control, check, probe agreement and forecast, and reads check 11 from the
// V1-V3 regression directory. It refuses to assemble while any registered row, field, check result
// or the regression comparison is missing, and unless check 11 holds (V1b item 8), with no bypass.

export const V1B_ROW_SCHEMA = "phase10-axisymmetric-v1b-row-v1" as const;
export const V1B_TABLE_SCHEMA = "phase10-axisymmetric-v1b-table-v1" as const;

/**
 * The arrays of a uniform-facet static row's field file, in file order: the converged fields from
 * u = 0 and from the constant arm's field, then the operator A_G, b_G at the field from u = 0 in the
 * V1-V3 rows' order. A control row (the constant arm) uses FIELD_ARRAY_NAMES; a growing row
 * GROWTH_FIELD_ARRAY_NAMES, its operator A_G at the final field.
 */
export const V1B_FIELD_ARRAY_NAMES = [
  "uFromZero",
  "uFromConstantArm",
  "volume",
  "areaR",
  "areaZ",
  "diag",
  "offW",
  "offE",
  "offS",
  "offN",
  "crystalG",
  "outerG",
  "rhs",
  "areaFactor",
] as const;
export type V1bFieldArrayName = (typeof V1B_FIELD_ARRAY_NAMES)[number];

/** One Newton step as a V1b row records it: the outer state it started from and its inner solve. */
export interface V1bNewtonStep {
  readonly outerMeasure: number;
  readonly balance: number;
  readonly uptakeHalf: number;
  readonly scaledTarget: number;
  readonly sumTarget: number;
  readonly innerConverged: boolean;
  readonly innerIterations: number;
  readonly innerRestarts: number;
  readonly innerScaledResidualNorm: number;
  readonly innerResidualSum: number;
}

/** A V1b static solve: Newton (uniform-facet, V1b item 3) or conjugate gradients (a constant arm, V1-V3 item 3). */
export interface V1bSolveRecord {
  readonly start: SteadyStart;
  readonly method: "newton" | "pcg";
  readonly converged: boolean;
  readonly failure: string | null;
  /** Newton steps taken (linear solves started); null for a conjugate-gradient solve. */
  readonly newtonSteps: number | null;
  /** Conjugate-gradient iterations and restarts, summed over the Newton steps. */
  readonly iterations: number;
  readonly restarts: number;
  /** The measure the solver tested: the outer measure (Newton, limit 1e-11) or item 3's (pcg, 1e-12). */
  readonly relativeScaledResidual: number;
  readonly scaledResidualNorm: number;
  readonly scaledRhsNorm: number;
  readonly residualNorm: number;
  readonly rhsNorm: number;
  readonly relativeResidual: number;
  readonly residualOneNorm: number;
  /** ||b - A u||_1 over the uptake, matrix units: the bound on the uptake's relative error. */
  readonly uptakeErrorBound: number;
  /** Half-plane uptake and inflow, molecules per second, and |inflow - uptake| / uptake. */
  readonly uptakeHalf: number;
  readonly inflowHalf: number;
  readonly balance: number;
  /** Newton only: enclosed vapor cells counted before the solve, the outer measure at the start and after each step, and the steps. */
  readonly enclosedVaporCells: number | null;
  readonly outerMeasures: readonly number[] | null;
  readonly steps: readonly V1bNewtonStep[] | null;
}

export interface V1bSteadyRow {
  readonly schema: typeof V1B_ROW_SCHEMA;
  readonly label: typeof V1B_LABEL;
  readonly claimBoundary: string;
  readonly id: string;
  readonly case: V1bCase;
  readonly kind: "steady";
  /** The solver's own record of the arm it ran. */
  readonly arm: AxiArm;
  readonly conditions: AxiConditionsRecord;
  readonly physics: AxiPhysicsRecord;
  readonly outer: AxiOuter;
  readonly grid: AxiSteadyRow["grid"];
  readonly filledCells: ReadonlyArray<readonly [number, number]>;
  readonly boundaryCells: number;
  readonly kinkCells: number;
  readonly areaFactors: ReadonlyArray<readonly [number, number, number]>;
  /** One per registered start, in order. */
  readonly solves: readonly V1bSolveRecord[];
  /**
   * The uniform-facet arm's second start (V1b item 3): the constant arm at alphaHK(facet, T,
   * sigma_inf) on the same body and its own solve from u = 0; null on a control row.
   */
  readonly constantArmStart: null | { readonly arm: { readonly kind: "constant"; readonly alphaHK: number }; readonly solve: V1bSolveRecord };
  /** The zero-start solve's uptake and inflow and the total in item 5's capacitance unit, m. */
  readonly totals: {
    readonly uptakeHalf: number;
    readonly inflowHalf: number;
    readonly totalKind: "capacitance";
    readonly total: number;
  };
  readonly field: AxiFieldRecord;
  readonly run: AxiRunRecord;
}

/** A uniform-facet growth event's solve: the V1-V3 record plus its Newton record (V1b item 3). */
export interface V1bGrowthSolveRecord {
  readonly converged: boolean;
  readonly failure: string | null;
  readonly iterations: number;
  readonly restarts: number;
  readonly relativeScaledResidual: number;
  readonly relativeResidual: number;
  readonly uptakeErrorBound: number;
  readonly balance: number;
  readonly uptakeHalf: number;
  readonly inflowHalf: number;
  readonly newtonSteps: number;
  readonly innerIterations: readonly number[];
  readonly innerRestarts: readonly number[];
  readonly outerMeasures: readonly number[];
  readonly enclosedVaporCells: number;
}

export interface V1bGrowthEventRecord {
  readonly index: number;
  readonly timeS: number;
  readonly stepS: number;
  readonly solve: V1bGrowthSolveRecord;
  readonly boundaryCells: number;
  readonly completedVolumeHalfM3: number;
  readonly partialVolumeHalfM3: number;
  readonly completed: ReadonlyArray<readonly [number, number, number]>;
  readonly creditHalfM3: number;
  readonly reachesTarget: boolean;
}

export interface V1bGrowthRow {
  readonly schema: typeof V1B_ROW_SCHEMA;
  readonly label: typeof V1B_LABEL;
  readonly claimBoundary: string;
  readonly id: string;
  readonly case: V1bCase;
  readonly kind: "growth";
  readonly arm: AxiArm;
  readonly conditions: AxiConditionsRecord;
  readonly physics: AxiPhysicsRecord;
  readonly outer: AxiOuter;
  readonly grid: AxiSteadyRow["grid"];
  readonly startFilledCells: ReadonlyArray<readonly [number, number]>;
  readonly filledCells: ReadonlyArray<readonly [number, number]>;
  readonly boundaryCells: number;
  readonly kinkCells: number;
  readonly areaFactors: ReadonlyArray<readonly [number, number, number]>;
  readonly growth: {
    readonly status: "reached" | "not-converged";
    readonly failure: string | null;
    readonly endRadiusFactor: number;
    readonly startRadiusM: number;
    readonly targetRadiusM: number;
    readonly timeToTargetS: number | null;
    readonly events: readonly V1bGrowthEventRecord[];
    readonly ledger: AxiGrowthRow["growth"]["ledger"];
  };
  readonly totals: { readonly totalKind: "time-to-size"; readonly total: number | null };
  readonly field: AxiFieldRecord;
  readonly run: AxiRunRecord;
}

export type V1bRowRecord = V1bSteadyRow | V1bGrowthRow;

// ---------------------------------------------------------------------------------------------
// V1b producer.

function isNewtonResult(result: PcgResult | NewtonResult): result is NewtonResult {
  return (result as { readonly method?: unknown }).method === "newton";
}

function v1bSolveRecord(start: SteadyStart, result: PcgResult | NewtonResult): V1bSolveRecord {
  const newton = isNewtonResult(result) ? result : null;
  return {
    start,
    method: newton === null ? "pcg" : "newton",
    converged: result.converged,
    failure: result.failure,
    newtonSteps: newton === null ? null : newton.newtonSteps,
    iterations: result.iterations,
    restarts: result.restarts,
    relativeScaledResidual: result.relativeScaledResidual,
    scaledResidualNorm: result.scaledResidualNorm,
    scaledRhsNorm: result.scaledRhsNorm,
    residualNorm: result.residualNorm,
    rhsNorm: result.rhsNorm,
    relativeResidual: result.relativeResidual,
    residualOneNorm: result.residualOneNorm,
    uptakeErrorBound: result.uptakeErrorBound,
    uptakeHalf: result.uptake,
    inflowHalf: result.inflow,
    balance: result.balance,
    enclosedVaporCells: newton === null ? null : newton.enclosedVaporCells,
    outerMeasures: newton === null ? null : [...newton.outerMeasures],
    steps:
      newton === null
        ? null
        : newton.steps.map((step) => ({
            outerMeasure: step.outerMeasure,
            balance: step.balance,
            uptakeHalf: step.uptakeHalf,
            scaledTarget: step.scaledTarget,
            sumTarget: step.sumTarget,
            innerConverged: step.innerConverged,
            innerIterations: step.innerIterations,
            innerRestarts: step.innerRestarts,
            innerScaledResidualNorm: step.innerScaledResidualNorm,
            innerResidualSum: step.innerResidualSum,
          })),
  };
}

function v1bGrid(row: V1bCase): AxiGrid {
  return makeAxiGrid({
    cellSizeM: row.cellSizeM,
    coreCellsR: row.grid.coreCellsR,
    coreCellsZ: row.grid.coreCellsZ,
    extentRM: row.grid.extentRM,
    extentZM: row.grid.extentZM,
  });
}

export interface SolvedV1bSteadyCase {
  readonly case: V1bCase;
  readonly grid: AxiGrid;
  readonly filled: Uint8Array;
  readonly result: SteadyResult;
}

/** Build a V1b static row's grid and crystal by item 2 and solve it from its registered starts. */
export function solveV1bSteadyCase(row: V1bCase): SolvedV1bSteadyCase {
  if (row.kind !== "steady" || row.starts === null) throw new Error(`${row.id} is not a V1b static row`);
  const grid = v1bGrid(row);
  const filled = fillByCentre(grid, (rCells, zCells) => insideNominalBody(row.body, rCells, zCells));
  const result = solveSteady({ grid, filled, arm: row.arm, conditions: registeredConditions(), outer: row.outer }, row.starts);
  return { case: row, grid, filled, result };
}

/** The static row's field file arrays: V1B_FIELD_ARRAY_NAMES (uniform-facet) or FIELD_ARRAY_NAMES (control). */
export function v1bFieldArrays(solved: SolvedV1bSteadyCase): Array<{ readonly name: string; readonly data: Float64Array }> {
  const op = solved.result.operator;
  const byStart = (start: SteadyStart): Float64Array => {
    const solve = solved.result.solves.find((entry) => entry.start === start);
    if (solve === undefined) throw new Error(`${solved.case.id} lacks the ${start} solve`);
    return solve.result.u;
  };
  const geometry = {
    volume: op.volume,
    areaR: op.areaR,
    areaZ: op.areaZ,
    diag: op.diag,
    offW: op.offW,
    offE: op.offE,
    offS: op.offS,
    offN: op.offN,
    crystalG: op.crystalG,
    outerG: op.outerG,
    rhs: op.rhs,
    areaFactor: op.areaFactor,
  };
  if (solved.case.arm.kind === "uniform-facet") {
    const arrays: Record<V1bFieldArrayName, Float64Array> = { uFromZero: byStart("zero"), uFromConstantArm: byStart("constant-arm"), ...geometry };
    return V1B_FIELD_ARRAY_NAMES.map((name) => ({ name, data: arrays[name] }));
  }
  const arrays: Record<FieldArrayName, Float64Array> = { uFromZero: byStart("zero"), uFromMinusSigma: byStart("minus-sigma-infinity"), ...geometry };
  return FIELD_ARRAY_NAMES.map((name) => ({ name, data: arrays[name] }));
}

export function assembleV1bSteadyRow(solved: SolvedV1bSteadyCase, field: AxiFieldRecord, run: AxiRunRecord): V1bSteadyRow {
  const { grid, filled, result } = solved;
  const boundary = boundaryRecord(grid, result.operator);
  const solves = result.solves.map((solve: SteadySolve) => v1bSolveRecord(solve.start, solve.result));
  const zero = solves.find((solve) => solve.start === "zero");
  if (zero === undefined) throw new Error(`${solved.case.id} lacks the zero-start solve`);
  const physics = result.physics;
  const total = (2 * zero.uptakeHalf) / (4 * Math.PI * physics.diffusivityM2S * physics.cSatPerM3 * result.conditions.sigmaInfinity);
  const second = result.constantArmStart;
  return {
    schema: V1B_ROW_SCHEMA,
    label: V1B_LABEL,
    claimBoundary: V1B_CLAIM_BOUNDARY,
    id: solved.case.id,
    case: solved.case,
    kind: "steady",
    arm: result.arm,
    conditions: result.conditions,
    physics: result.physics,
    outer: result.outer,
    grid: gridRecord(grid),
    filledCells: cellList(grid, filled),
    boundaryCells: boundary.boundaryCells,
    kinkCells: boundary.kinkCells,
    areaFactors: boundary.areaFactors,
    solves,
    constantArmStart:
      second === undefined ? null : { arm: { kind: "constant", alphaHK: second.arm.alphaHK }, solve: v1bSolveRecord("zero", second.result) },
    totals: { uptakeHalf: zero.uptakeHalf, inflowHalf: zero.inflowHalf, totalKind: "capacitance", total },
    field,
    run,
  };
}

export interface SolvedV1bGrowthCase {
  readonly case: V1bCase;
  readonly grid: AxiGrid;
  readonly startFilled: Uint8Array;
  readonly result: GrowthResult;
}

/** Build a V1b growing row's grid and start crystal by item 2 and grow it to 1.5 R0 (V1b item 3, "Growth"). */
export function solveV1bGrowthCase(row: V1bCase): SolvedV1bGrowthCase {
  if (row.kind !== "growth") throw new Error(`${row.id} is not a V1b growing row`);
  const grid = v1bGrid(row);
  const startFilled = fillByCentre(grid, (rCells, zCells) => insideNominalBody(row.body, rCells, zCells));
  const result = growCrystal({
    grid,
    filled: startFilled,
    arm: row.arm,
    conditions: registeredConditions(),
    outer: row.outer,
    endRadiusFactor: GROWTH_END_FACTOR,
  });
  return { case: row, grid, startFilled, result };
}

/** The growing row's field file arrays, in GROWTH_FIELD_ARRAY_NAMES order: the final field and fills, then A_G there. */
export function v1bGrowthFieldArrays(solved: SolvedV1bGrowthCase): Array<{ readonly name: GrowthFieldArrayName; readonly data: Float64Array }> {
  const { final } = solved.result;
  const op = final.operator;
  const arrays: Record<GrowthFieldArrayName, Float64Array> = {
    u: final.u,
    fill: final.fill,
    volume: op.volume,
    areaR: op.areaR,
    areaZ: op.areaZ,
    diag: op.diag,
    offW: op.offW,
    offE: op.offE,
    offS: op.offS,
    offN: op.offN,
    crystalG: op.crystalG,
    outerG: op.outerG,
    rhs: op.rhs,
    areaFactor: op.areaFactor,
  };
  return GROWTH_FIELD_ARRAY_NAMES.map((name) => ({ name, data: arrays[name] }));
}

export function assembleV1bGrowthRow(solved: SolvedV1bGrowthCase, field: AxiFieldRecord, run: AxiRunRecord): V1bGrowthRow {
  const { grid, result } = solved;
  const boundary = boundaryRecord(grid, result.final.operator);
  return {
    schema: V1B_ROW_SCHEMA,
    label: V1B_LABEL,
    claimBoundary: V1B_CLAIM_BOUNDARY,
    id: solved.case.id,
    case: solved.case,
    kind: "growth",
    arm: result.arm,
    conditions: result.conditions,
    physics: result.physics,
    outer: result.outer,
    grid: gridRecord(grid),
    startFilledCells: cellList(grid, solved.startFilled),
    filledCells: cellList(grid, result.final.filled),
    boundaryCells: boundary.boundaryCells,
    kinkCells: boundary.kinkCells,
    areaFactors: boundary.areaFactors,
    growth: {
      status: result.status,
      failure: result.failure,
      endRadiusFactor: result.endRadiusFactor,
      startRadiusM: result.startRadiusM,
      targetRadiusM: result.targetRadiusM,
      timeToTargetS: result.timeToTargetS,
      events: result.events.map((event) => {
        const newton = event.solve.newton;
        if (newton === undefined) throw new Error(`${solved.case.id}: event ${event.index} has no Newton record`);
        return {
          index: event.index,
          timeS: event.timeS,
          stepS: event.stepS,
          solve: {
            converged: event.solve.converged,
            failure: event.solve.failure,
            iterations: event.solve.iterations,
            restarts: event.solve.restarts,
            relativeScaledResidual: event.solve.relativeScaledResidual,
            relativeResidual: event.solve.relativeResidual,
            uptakeErrorBound: event.solve.uptakeErrorBound,
            balance: event.solve.balance,
            uptakeHalf: event.solve.uptakeHalf,
            inflowHalf: event.solve.inflowHalf,
            newtonSteps: newton.steps,
            innerIterations: [...newton.innerIterations],
            innerRestarts: [...newton.innerRestarts],
            outerMeasures: [...newton.outerMeasures],
            enclosedVaporCells: newton.enclosedVaporCells,
          },
          boundaryCells: event.boundaryCells,
          completedVolumeHalfM3: event.completedVolumeHalfM3,
          partialVolumeHalfM3: event.partialVolumeHalfM3,
          completed: event.completed.map(([i, j, f]) => [i, j, f] as const),
          creditHalfM3: event.creditHalfM3,
          reachesTarget: event.reachesTarget,
        };
      }),
      ledger: { ...result.ledger },
    },
    totals: { totalKind: "time-to-size", total: result.timeToTargetS },
    field,
    run,
  };
}

// ---------------------------------------------------------------------------------------------
// V1b table.

export interface V1bRowInput {
  readonly row: V1bRowRecord;
  /** The row's field file as read from disk: its digest and decoded arrays; null when absent. */
  readonly field: AxiRowInput["field"];
}

export interface V1bGrowthReading {
  readonly status: "reached" | "not-converged";
  readonly failure: string | null;
  readonly events: number;
  readonly failedAtEvent: number | null;
  /** R0 and 1.5 R0 from the start cells' volume, recomputed here, m. */
  readonly startRadiusM: number;
  readonly targetRadiusM: number;
  /** Time to 1.5 R0 recomputed here from the final state, s; null if not reached with every solve converged. */
  readonly timeToSizeS: number | null;
  readonly reportedTimeToSizeS: number | null;
  /** t(1.5 R0) by 64-point Gauss-Legendre in R (the reference) and by substitution in s (check 10), s. */
  readonly referenceS: number;
  readonly substitutionReferenceS: number;
  /** s(R0) and s(1.5 R0) of the reference equation. */
  readonly startSurface: number;
  readonly targetSurface: number;
  /** V1-V3 item 6 at the final state. */
  readonly compactness: Compactness;
  readonly meanPartialFillCells: number;
  readonly eventAveragedPartialFillCells: number | null;
  /**
   * Each converged event's uptake over the uptake of the V1b reference sphere of its completed volume
   * (V1-V3 item 8's report, with the V1b static reference): reported only.
   */
  readonly eventUptakeRatio: {
    readonly mean: number | null;
    readonly min: number | null;
    readonly max: number | null;
    readonly events: number;
    readonly values: readonly number[];
  };
  readonly ledger: LedgerReading;
  readonly iterations: { readonly total: number; readonly largestPerEvent: number; readonly restarts: number };
  /** Newton steps over the events: the total, the largest per event and how many events took each count. */
  readonly newtonSteps: { readonly total: number; readonly largestPerEvent: number; readonly histogram: Readonly<Record<string, number>> };
  /** The largest reported outer measure, balance and uptake error bound over the converged events. */
  readonly largestReported: { readonly outerMeasure: number; readonly balance: number; readonly uptakeErrorBound: number };
}

export interface V1bTableRow {
  readonly id: string;
  readonly family: V1bFamily;
  readonly kind: "steady" | "growth";
  readonly facet: AxiFacet;
  readonly heldOut: boolean;
  readonly description: string;
  readonly status: AxiRowStatus;
  readonly refusal: string | null;
  readonly farField: string;
  readonly pairingAdmitted: boolean;
  readonly totalKind: string;
  /** The solver total recomputed here: capacitance (m) from the zero start's uptake, or time to 1.5 R0 (s). */
  readonly solverTotal: number | null;
  readonly reference: number | null;
  readonly referenceDetail: string;
  /** Static: s*, alphaHK(s*), B = alphaHK(s*) R_eq / X0 and the kinetic share 1 / (1 + B), at R_eq. */
  readonly referenceSurface: null | {
    readonly radiusM: number;
    readonly surface: number;
    readonly alphaHK: number;
    readonly b: number;
    readonly kineticShare: number;
  };
  readonly error: number | null;
  /** Error times cells per radius, the first-order coefficient of V1-V3 item 6. */
  readonly errorTimesCellsPerRadius: number | null;
  readonly filledCellCount: number;
  readonly filledVolumeM3: number | null;
  readonly volumeEquivalentRadiusM: number | null;
  readonly mark: null | { readonly bound: number; readonly met: boolean };
  readonly control: null | { readonly kind: string; readonly beyond: number; readonly failsAsRequired: boolean };
  readonly probe: AxiTableRow["probe"];
  readonly checks: readonly CheckResult[];
  readonly checksPassed: boolean;
  readonly solves: ReadonlyArray<
    Pick<
      V1bSolveRecord,
      "start" | "method" | "converged" | "failure" | "newtonSteps" | "iterations" | "restarts" | "relativeScaledResidual" | "balance" | "uptakeErrorBound"
    >
  >;
  /** The uniform-facet second start: the constant arm's coefficient and its own solve, as recorded. */
  readonly constantArmStart: null | {
    readonly alphaHK: number;
    readonly converged: boolean;
    readonly iterations: number;
    readonly relativeScaledResidual: number;
  };
  /** The largest Newton step count over the row's Newton solves (both starts, or every event); null without one. */
  readonly newtonStepsMax: number | null;
  readonly boundaryCells: number;
  readonly kinkCells: number;
  readonly wallSeconds: number;
  readonly growth: V1bGrowthReading | null;
}

export interface V1bVerdict {
  /** V1b item 6: the four marked rows met, every check passing on every row, every control failing as required, every row scored. */
  readonly met: boolean;
  readonly markedRows: ReadonlyArray<{ readonly id: string; readonly met: boolean; readonly error: number | null }>;
  readonly rowsFailingChecks: readonly string[];
  readonly rowsNotScored: readonly string[];
  readonly controls: ReadonlyArray<{ readonly id: string; readonly error: number | null; readonly failsAsRequired: boolean }>;
  /** The module-replacement controls of V1b item 8 run in solver-axi/test/negative-controls.test.ts; the exact suite run is their receipt. */
  readonly controlsExecutedBySuite: readonly string[];
  readonly detail: string;
}

export interface V1bTable {
  readonly schema: typeof V1B_TABLE_SCHEMA;
  readonly label: typeof V1B_LABEL;
  readonly claimBoundary: string;
  readonly registeredRows: number;
  readonly rows: readonly V1bTableRow[];
  /**
   * V1b item 7, an implementation check (not a forecast): each probe-known row against the probe
   * within 0.1 percentage points. A larger difference is diagnosed before the table is read.
   */
  readonly agreement: {
    readonly rows: ReadonlyArray<{ readonly id: string; readonly solverPercent: number | null; readonly probePercent: number; readonly difference: number | null; readonly within: boolean }>;
    readonly allWithin: boolean;
  };
  /** Check 11: the 46 V1-V3 rows re-run after the V1b code reproduce their committed fields. */
  readonly regression: RegressionReading;
  readonly verdict: V1bVerdict;
  /** Growing rows' error times cells per radius at each facet (F35's basis), reported only. */
  readonly firstOrderCoefficients: ReadonlyArray<{
    readonly facet: AxiFacet;
    readonly rows: ReadonlyArray<{ readonly id: string; readonly cells: number; readonly status: AxiRowStatus; readonly error: number | null; readonly coefficient: number | null }>;
  }>;
  readonly forecasts: readonly AxiForecastMark[];
}

export const V1B_SUITE_CONTROLS: readonly string[] = [
  "the area factor fixed at one under uniform-facet basal at 32 cells: beyond 2% against the V1b reference (module replacement of body.ts)",
  "a closure reading alphaHK at the cell value sigma_P in place of s_P, 32 cells, both facets: inside the mark but failing check 3 (module replacement of kinetics.ts)",
];

/** V1-V3 item 4's admitted pairing, read from the regenerated grid: the monopole at 200 R_c or more on both outer faces. */
function v1bPairingAdmitted(row: V1bCase, grid: HarnessGrid): boolean {
  const rOut = grid.re[grid.nr] as number;
  const zOut = grid.ze[grid.nz] as number;
  const reach = 200 * row.rcM * (1 - 1e-12);
  return row.farField.kind === "monopole" && row.outer.side === "monopole" && row.outer.top === "monopole" && rOut >= reach && zOut >= reach;
}

function v1bHarnessGrid(row: V1bCase): HarnessGrid {
  return harnessGrid({
    cellSizeM: row.cellSizeM,
    coreCellsR: row.grid.coreCellsR,
    coreCellsZ: row.grid.coreCellsZ,
    extentRM: row.grid.extentRM,
    extentZM: row.grid.extentZM,
  });
}

/** Identity shared by V1b static and growing rows; a reason when the row must be refused. */
function v1bCommonIdentityProblem(registered: V1bCase, row: V1bRowRecord, grid: HarnessGrid): string | null {
  if (row.schema !== V1B_ROW_SCHEMA) return "schema is missing or unknown";
  if (row.label !== V1B_LABEL) return "label is missing";
  if (row.id !== registered.id) return "row belongs to another id";
  if (!sameJson(row.case, registered)) return "row's case differs from the registered roster";
  if (row.kind !== registered.kind) return `row is not a ${registered.kind} row`;
  if (!sameJson(row.arm, registered.arm)) return "the solver's arm differs from the registered one";
  if (!sameJson(row.conditions, registeredConditions())) return "conditions differ from the registered ones";
  if (!sameJson(row.physics, harnessPhysics(AXI_TEMP_C, AXI_PRESSURE_PA))) return "physics differ from core's";
  if (!sameJson(row.outer, registered.outer)) return "outer faces differ from the registered ones";
  if (
    row.grid === undefined ||
    row.grid.nr !== grid.nr ||
    row.grid.nz !== grid.nz ||
    row.grid.coreCellsR !== grid.coreCellsR ||
    row.grid.coreCellsZ !== grid.coreCellsZ ||
    row.grid.cellSizeM !== grid.cellSizeM
  ) {
    return "grid dimensions differ from item 2's grid";
  }
  return null;
}

function capacitanceTotal(uptakeHalf: number): number {
  const physics = harnessPhysics(AXI_TEMP_C, AXI_PRESSURE_PA);
  return (2 * uptakeHalf) / (4 * Math.PI * physics.diffusivityM2S * physics.cSatPerM3 * AXI_SIGMA_INFINITY);
}

function v1bSteadyIdentityProblem(registered: V1bCase, row: V1bSteadyRow, grid: HarnessGrid): string | null {
  const common = v1bCommonIdentityProblem(registered, row, grid);
  if (common !== null) return common;
  const expected = nominalCells(registered.body, registered.grid.coreCellsR, registered.grid.coreCellsZ);
  if (!sameJson(row.filledCells, expected)) return "filled cells are not the registered body's";
  const starts = registered.starts ?? [];
  const method = registered.arm.kind === "uniform-facet" ? "newton" : "pcg";
  if (!Array.isArray(row.solves) || row.solves.length !== starts.length || row.solves.some((solve, index) => solve.start !== starts[index] || solve.method !== method)) {
    return "solves are not the registered starts";
  }
  if (registered.arm.kind === "uniform-facet") {
    // V1b item 3, "Starts": the second start is the converged field of the constant arm at
    // alphaHK(facet, T, sigma_inf), the coefficient recomputed here with core's alphaHK.
    const second = row.constantArmStart;
    if (second === null || second === undefined || !sameJson(second.arm, v1bConstantArm(registered.facet))) {
      return "the second start is not the constant arm at alphaHK(facet, T, sigma_inf)";
    }
    if (second.solve?.method !== "pcg" || second.solve.start !== "zero" || second.solve.converged !== true) {
      return "the constant arm's own solve, the second start, is not recorded as converged";
    }
  } else if (row.constantArmStart !== null) {
    return "a constant-arm row records a second start of its own";
  }
  const zero = row.solves[0] as V1bSolveRecord;
  if (row.totals === undefined || row.totals.uptakeHalf !== zero.uptakeHalf || row.totals.inflowHalf !== zero.inflowHalf || row.totals.totalKind !== "capacitance") {
    return "totals are not the zero-start solve's";
  }
  if (!(Math.abs(row.totals.total / capacitanceTotal(zero.uptakeHalf) - 1) <= 1e-12)) return "recorded total does not follow from the recorded uptake";
  return null;
}

function v1bRefusedRow(base: ReturnType<typeof v1bBase>, registered: V1bCase, row: V1bRowRecord, refusal: string): V1bTableRow {
  return {
    ...base,
    status: "refused",
    refusal,
    solverTotal: null,
    reference: null,
    referenceDetail: "",
    referenceSurface: null,
    error: null,
    errorTimesCellsPerRadius: null,
    filledCellCount: Array.isArray(row.filledCells) ? row.filledCells.length : 0,
    filledVolumeM3: null,
    volumeEquivalentRadiusM: null,
    mark: registered.mark === null ? null : { bound: registered.mark.bound, met: false },
    control: registered.control === null ? null : { ...registered.control, failsAsRequired: false },
    probe: null,
    checks: [],
    checksPassed: false,
    solves: [],
    constantArmStart: null,
    newtonStepsMax: null,
    boundaryCells: 0,
    kinkCells: 0,
    wallSeconds: Number.isFinite(row.run?.wallSeconds) ? row.run.wallSeconds : Number.NaN,
    growth: null,
  };
}

function v1bBase(
  registered: V1bCase,
  grid: HarnessGrid,
): Pick<V1bTableRow, "id" | "family" | "kind" | "facet" | "heldOut" | "description" | "farField" | "pairingAdmitted" | "totalKind"> {
  return {
    id: registered.id,
    family: registered.family,
    kind: registered.kind,
    facet: registered.facet,
    heldOut: registered.heldOut,
    description: registered.description,
    farField: `monopole at ${registered.farField.extentOverRc} R_c`,
    pairingAdmitted: v1bPairingAdmitted(registered, grid),
    totalKind: registered.total,
  };
}

function solverArraysOf(input: V1bRowInput): SolverArrays {
  return {
    volume: arrayOf(input, "volume"),
    areaR: arrayOf(input, "areaR"),
    areaZ: arrayOf(input, "areaZ"),
    diag: arrayOf(input, "diag"),
    offW: arrayOf(input, "offW"),
    offE: arrayOf(input, "offE"),
    offS: arrayOf(input, "offS"),
    offN: arrayOf(input, "offN"),
    crystalG: arrayOf(input, "crystalG"),
    outerG: arrayOf(input, "outerG"),
    rhs: arrayOf(input, "rhs"),
    areaFactor: arrayOf(input, "areaFactor"),
  };
}

function finiteChecks(id: string, checks: readonly CheckResult[]): void {
  for (const check of checks) {
    if (check.value !== null && !Number.isFinite(check.value) && check.passed) {
      throw new Error(`refusing to assemble: ${id} check ${check.check} has no finite result`);
    }
  }
}

/** The static reference's root as check 10 reads it, with the residual recomputed from the reference's own equation. */
function staticRootInput(label: string, root: V1bRoot, law: V1bLaw): ReferenceRootInput {
  const physics = referencePhysics(registeredConditions());
  return { label, s: root.s, residual: (s: number) => v1bSurfaceResidual(s, root.radiusM, law, physics, AXI_SIGMA_INFINITY) };
}

/** Score one V1b static row (uniform-facet or a control): identity, checks, reference, error, mark, control, probe. */
export function scoreV1bSteadyRow(registered: V1bCase, input: V1bRowInput): V1bTableRow {
  const row = input.row as V1bSteadyRow;
  const grid = v1bHarnessGrid(registered);
  const base = v1bBase(registered, grid);
  const problem = v1bSteadyIdentityProblem(registered, row, grid);
  if (problem !== null) return v1bRefusedRow(base, registered, row, problem);
  const uniform = registered.arm.kind === "uniform-facet";
  checkField(input, grid, uniform ? V1B_FIELD_ARRAY_NAMES : FIELD_ARRAY_NAMES);

  const conditions = registeredConditions();
  const occupancy = harnessOccupancy(grid, row.filledCells);
  const physics = harnessPhysics(AXI_TEMP_C, AXI_PRESSURE_PA);
  const fromZero = arrayOf(input, "uFromZero");
  const fromSecond = arrayOf(input, uniform ? "uFromConstantArm" : "uFromMinusSigma");
  // The copy at each published field: A_G, b_G for the uniform-facet arm (its closure solved at the
  // field), the constant arm's operator for a control.
  const copyAt = (u: Float64Array): HarnessOperator =>
    uniform
      ? harnessOperator(grid, occupancy, physics, registered.arm, registered.outer, AXI_SIGMA_INFINITY, { tempC: AXI_TEMP_C, u })
      : harnessOperator(grid, occupancy, physics, registered.arm, registered.outer, AXI_SIGMA_INFINITY);
  const copyZero = copyAt(fromZero);
  const copySecond = uniform ? copyAt(fromSecond) : copyZero;
  const solver = solverArraysOf(input);
  const zeroSolve = row.solves[0] as V1bSolveRecord;
  const secondSolve = row.solves[1] as V1bSolveRecord;
  const total = capacitanceTotal(zeroSolve.uptakeHalf);

  const volume = filledVolume(row.filledCells, grid.re, grid.ze);
  const radius = volumeEquivalentRadius(volume);
  const law = v1bFacetLaw(registered.facet, conditions);
  const reference = v1bStaticReference(radius, law, conditions);

  const checks: CheckResult[] = [];
  for (const check of registered.checks) {
    switch (check) {
      case 1:
        checks.push(check1Geometry(grid, { re: row.grid.re, ze: row.grid.ze }, solver, copyZero));
        break;
      case 2:
        checks.push(check2Matrix(grid, occupancy, solver, copyZero));
        break;
      case 3:
        checks.push(
          uniform
            ? check3FacetConvergence([
                { reported: zeroSolve, u: fromZero, copy: copyZero },
                { reported: secondSolve, u: fromSecond, copy: copySecond },
              ])
            : check3Convergence(copyZero, [
                { reported: zeroSolve, u: fromZero },
                { reported: secondSolve, u: fromSecond },
              ]),
        );
        break;
      case 4:
        checks.push(check4FarField(grid, occupancy, fromZero, registered.rcM, physics, 2 * zeroSolve.uptakeHalf));
        break;
      case 5:
        checks.push(
          uniform
            ? check5FacetStarts({ copy: copyZero, u: fromZero }, { copy: copySecond, u: fromSecond })
            : check5Starts(copyZero, fromZero, fromSecond),
        );
        break;
      case 7:
        checks.push(check7AreaFactor(copyZero, solver.areaFactor, false));
        break;
      case 10:
        checks.push(check10References([staticRootInput(`s* at R_eq ${String(radius)} m`, reference.root, law)], null));
        break;
      default:
        throw new Error(`refusing to assemble: ${registered.id} names check ${String(check)}, which a V1b static row cannot compute`);
    }
  }
  finiteChecks(registered.id, checks);
  const checksPassed = checks.length === registered.checks.length && checks.every((entry) => entry.passed);
  const converged = row.solves.every((solve) => solve.converged) && (row.constantArmStart === null || row.constantArmStart.solve.converged);
  const status: AxiRowStatus = converged ? "scored" : "not-converged";
  const error = total / reference.total - 1;
  const mark =
    registered.mark === null
      ? null
      : { bound: registered.mark.bound, met: status === "scored" && base.pairingAdmitted && Math.abs(error) <= registered.mark.bound };
  const control =
    registered.control === null
      ? null
      : { ...registered.control, failsAsRequired: Number.isFinite(error) && Math.abs(error) > registered.control.beyond && registered.mark === null };
  const newtonSteps = row.solves.filter((solve) => solve.method === "newton").map((solve) => solve.newtonSteps as number);
  return {
    ...base,
    status,
    refusal: null,
    solverTotal: total,
    reference: reference.total,
    referenceDetail:
      `sphere of the filled volume, R_eq ${String(radius)} m; s* ${String(reference.surface)} by bisection of ` +
      `s (1 + (R_eq/X0) alphaHK(${registered.facet}, T, s)) = sigma_inf; total R_eq (sigma_inf - s*) / sigma_inf (${reference.law})`,
    referenceSurface: { radiusM: radius, surface: reference.surface, alphaHK: reference.alphaHK, b: reference.b, kineticShare: reference.kineticShare },
    error,
    errorTimesCellsPerRadius: error * registered.idNumber,
    filledCellCount: row.filledCells.length,
    filledVolumeM3: volume,
    volumeEquivalentRadiusM: radius,
    mark,
    control,
    probe: v1bProbeAgreement(registered, error),
    checks,
    checksPassed,
    solves: row.solves.map((solve) => ({
      start: solve.start,
      method: solve.method,
      converged: solve.converged,
      failure: solve.failure,
      newtonSteps: solve.newtonSteps,
      iterations: solve.iterations,
      restarts: solve.restarts,
      relativeScaledResidual: solve.relativeScaledResidual,
      balance: solve.balance,
      uptakeErrorBound: solve.uptakeErrorBound,
    })),
    constantArmStart:
      row.constantArmStart === null
        ? null
        : {
            alphaHK: row.constantArmStart.arm.alphaHK,
            converged: row.constantArmStart.solve.converged,
            iterations: row.constantArmStart.solve.iterations,
            relativeScaledResidual: row.constantArmStart.solve.relativeScaledResidual,
          },
    newtonStepsMax: newtonSteps.length === 0 ? null : Math.max(...newtonSteps),
    boundaryCells: row.boundaryCells,
    kinkCells: row.kinkCells,
    wallSeconds: row.run.wallSeconds,
    growth: null,
  };
}

function v1bProbeAgreement(registered: V1bCase, error: number | null): AxiTableRow["probe"] {
  if (registered.probe === null) return null;
  const value = registered.probe;
  const difference = error === null ? null : error - value.percent / 100;
  return {
    probePercent: value.percent,
    solverPercent: error === null ? null : 100 * error,
    difference,
    toleranceFraction: value.toleranceFraction,
    within: difference !== null && Math.abs(difference) <= value.toleranceFraction,
    source: value.source,
  };
}

/** Problems with a V1b growing row's own record: start crystal, events, Newton records and final crystal. */
function v1bGrowthIdentityProblem(registered: V1bCase, row: V1bGrowthRow, grid: HarnessGrid): string | null {
  const common = v1bCommonIdentityProblem(registered, row, grid);
  if (common !== null) return common;
  const expected = nominalCells(registered.body, registered.grid.coreCellsR, registered.grid.coreCellsZ);
  if (!sameJson(row.startFilledCells, expected)) return "start cells are not the registered body's";
  const growth = row.growth;
  if (growth === undefined || growth.endRadiusFactor !== GROWTH_END_FACTOR) return "the end radius is not the registered 1.5 R0";
  const events = growth.events;
  if (!Array.isArray(events) || events.length === 0) return "no growth event";
  for (let index = 0; index < events.length; index++) {
    const event = events[index] as V1bGrowthEventRecord;
    const last = index === events.length - 1;
    if (event.index !== index) return `event ${index} is out of order`;
    if (!last && (!event.solve.converged || event.reachesTarget)) return `event ${index} continues after it should have ended`;
    const solve = event.solve;
    if (
      !Number.isSafeInteger(solve.newtonSteps) ||
      !Array.isArray(solve.innerIterations) ||
      solve.innerIterations.length !== solve.newtonSteps ||
      !Array.isArray(solve.outerMeasures) ||
      !Number.isSafeInteger(solve.enclosedVaporCells)
    ) {
      return `event ${index} has no Newton record`;
    }
  }
  const final = events[events.length - 1] as V1bGrowthEventRecord;
  if (growth.status === "reached") {
    if (!final.solve.converged || !final.reachesTarget || final.completed.length !== 0) return "a reached row's last event does not reach the target";
    if (growth.timeToTargetS === null || growth.failure !== null) return "a reached row records no time to size";
  } else if (growth.status === "not-converged") {
    if (final.solve.converged || final.reachesTarget || growth.timeToTargetS !== null || growth.failure === null) {
      return "a not-converged row's last event is not its failed solve";
    }
  } else {
    return "growth status is unknown";
  }
  if (row.totals?.totalKind !== "time-to-size" || row.totals.total !== growth.timeToTargetS) return "totals are not the growth's time to size";
  const occupancy = harnessOccupancy(grid, row.startFilledCells);
  for (const event of events) {
    for (const [i, j] of event.completed) {
      const p = i + grid.nr * j;
      if (!Number.isSafeInteger(i) || !Number.isSafeInteger(j) || i < 0 || j < 0 || i >= grid.nr || j >= grid.nz || occupancy[p] === 1) {
        return `completion (${String(i)}, ${String(j)}) is not an empty cell`;
      }
      occupancy[p] = 1;
    }
  }
  const finalCells: Array<[number, number]> = [];
  for (let j = 0; j < grid.nz; j++) for (let i = 0; i < grid.nr; i++) if (occupancy[i + grid.nr * j] === 1) finalCells.push([i, j]);
  if (!sameJson(row.filledCells, finalCells)) return "the final cells are not the start cells plus the completions";
  return null;
}

/** Score one V1b growing row: identity, checks 1, 2, 3, 7, 8 and 10, time to 1.5 R0 against the V1b growth reference, compactness. */
export function scoreV1bGrowthRow(registered: V1bCase, input: V1bRowInput): V1bTableRow {
  const row = input.row as V1bGrowthRow;
  const grid = v1bHarnessGrid(registered);
  const base = v1bBase(registered, grid);
  const problem = v1bGrowthIdentityProblem(registered, row, grid);
  if (problem !== null) return v1bRefusedRow(base, registered, row, problem);
  if (registered.arm.kind !== "uniform-facet") throw new Error(`refusing to assemble: growing row ${registered.id} is not a uniform-facet row`);
  checkField(input, grid, GROWTH_FIELD_ARRAY_NAMES);

  const conditions = registeredConditions();
  const physics = harnessPhysics(AXI_TEMP_C, AXI_PRESSURE_PA);
  const occupancy = harnessOccupancy(grid, row.filledCells);
  const u = arrayOf(input, "u");
  const fills = arrayOf(input, "fill");
  const copy = harnessOperator(grid, occupancy, physics, registered.arm, registered.outer, AXI_SIGMA_INFINITY, { tempC: AXI_TEMP_C, u });
  const solver = solverArraysOf(input);
  const growth = row.growth;
  const events = growth.events;
  const final = events[events.length - 1] as V1bGrowthEventRecord;
  const allConverged = events.every((event) => event.solve.converged);
  const ledgerEvents: LedgerEvent[] = events.map((event) => ({
    timeS: event.timeS,
    stepS: event.stepS,
    uptakeHalf: event.solve.uptakeHalf,
    converged: event.solve.converged,
    reachesTarget: event.reachesTarget,
    completed: event.completed,
  }));
  const ledger = harnessLedger(copy, grid, row.startFilledCells, occupancy, fills, ledgerEvents, physics.cIcePerM3);

  // V1b item 5, "Growing": R0 from the start cells, t(1.5 R0) by 64-point Gauss-Legendre in R, and
  // the second quadrature by substitution in s (check 10).
  const law = v1bFacetLaw(registered.facet, conditions);
  const startVolume = filledVolume(row.startFilledCells, grid.re, grid.ze);
  const startRadiusM = volumeEquivalentRadius(startVolume);
  const targetRadiusM = GROWTH_END_FACTOR * startRadiusM;
  const targetVolumeHalf = ((4 / 3) * Math.PI * targetRadiusM ** 3) / 2;
  const reference = v1bGrowthReference(startRadiusM, targetRadiusM, law, conditions);

  const largest = { outerMeasure: 0, balance: 0, uptakeErrorBound: 0 };
  for (const event of events) {
    if (!event.solve.converged) continue;
    largest.outerMeasure = Math.max(largest.outerMeasure, event.solve.relativeScaledResidual);
    largest.balance = Math.max(largest.balance, event.solve.balance);
    largest.uptakeErrorBound = Math.max(largest.uptakeErrorBound, event.solve.uptakeErrorBound);
  }

  const checks: CheckResult[] = [];
  for (const check of registered.checks) {
    switch (check) {
      case 1:
        checks.push(check1Geometry(grid, { re: row.grid.re, ze: row.grid.ze }, solver, copy));
        break;
      case 2:
        checks.push(check2Matrix(grid, occupancy, solver, copy));
        break;
      case 3: {
        // The final solve is recomputed from the published field. Every solve is also read from the
        // row's record (V1b check 3: "A growing row's earlier solves are read from its record"), and
        // its recorded numbers must meet item 3's bounds themselves: reported converged, outer measure
        // <= 1e-11, balance <= 1e-9 and a finite one-norm bound. A converged flag alone never passes
        // a record whose own measures break the outer test (Rule 9). Reading: the record carries the
        // outer measure as a ratio, so it is tested in the ratio form; the solver's product form can
        // differ only within an ulp of the bound, and then this test is the stricter one.
        const recordProblems: string[] = [];
        let recordFailures = 0;
        for (const event of events) {
          const solve = event.solve;
          const holds =
            solve.converged === true &&
            solve.relativeScaledResidual <= V1B_OUTER_LIMIT &&
            solve.balance <= BALANCE_LIMIT &&
            Number.isFinite(solve.uptakeErrorBound) &&
            solve.uptakeErrorBound >= 0;
          if (holds) continue;
          recordFailures++;
          if (recordProblems.length < 5) {
            recordProblems.push(
              `event ${String(event.index)}: reported converged ${String(solve.converged)}, outer measure ${String(solve.relativeScaledResidual)}, ` +
                `balance ${String(solve.balance)}, uptake error bound ${String(solve.uptakeErrorBound)}`,
            );
          }
        }
        const result = check3FacetConvergence([
          { reported: { start: `final event ${final.index}`, converged: allConverged, uptakeHalf: final.solve.uptakeHalf }, u, copy },
        ]);
        checks.push({
          ...result,
          passed: result.passed && recordFailures === 0,
          detail:
            `${result.detail}; every event's record tested (${events.length} solve(s): reported converged, outer measure <= ${String(V1B_OUTER_LIMIT)}, ` +
            `balance <= ${String(BALANCE_LIMIT)}, finite uptake error bound): ` +
            (recordFailures === 0 ? "all hold" : `${recordFailures} FAIL (${recordProblems.join("; ")})`) +
            `; limit: only the final solve is recomputed from a published field; the ${events.length - 1} earlier solve(s) are the row's ` +
            `own report (their fields are not published): largest reported outer measure ${largest.outerMeasure.toExponential(3)}, ` +
            `balance ${largest.balance.toExponential(3)}, uptake error bound ${largest.uptakeErrorBound.toExponential(3)}`,
        });
        break;
      }
      case 7:
        checks.push(check7AreaFactor(copy, solver.areaFactor, false));
        break;
      case 8: {
        const result = check8Growth(copy, occupancy, fills, ledgerEvents, ledger);
        checks.push({
          ...result,
          detail: `${result.detail}; limit: sum(U dt) uses each completed step's reported uptake (earlier events' fields are not published)`,
        });
        break;
      }
      case 10: {
        const physicsReference = referencePhysics(conditions);
        const residualAt = (root: V1bRoot) => (s: number) => v1bSurfaceResidual(s, root.radiusM, law, physicsReference, AXI_SIGMA_INFINITY);
        const roots: ReferenceRootInput[] = [
          { label: "s(R0)", s: reference.startRoot.s, residual: residualAt(reference.startRoot) },
          { label: "s(1.5 R0)", s: reference.targetRoot.s, residual: residualAt(reference.targetRoot) },
          ...reference.nodeRoots.map((root, index) => ({ label: `s(R) at node ${index}`, s: root.s, residual: residualAt(root) })),
        ];
        checks.push(check10References(roots, { timeS: reference.timeS, substitutionTimeS: reference.substitutionTimeS }));
        break;
      }
      default:
        throw new Error(`refusing to assemble: ${registered.id} names check ${String(check)}, which a V1b growing row cannot compute`);
    }
  }
  finiteChecks(registered.id, checks);
  const checksPassed = checks.length === registered.checks.length && checks.every((entry) => entry.passed);

  let timeToSizeS: number | null = null;
  if (growth.status === "reached" && allConverged) {
    const uptakeHalf = harnessFluxTotals(copy, u).uptake;
    const massNow = ledger.completedVolumeHalfM3 + ledger.partialVolumeHalfM3;
    timeToSizeS = final.timeS + (targetVolumeHalf - massNow) / (uptakeHalf / physics.cIcePerM3);
  }
  const status: AxiRowStatus = timeToSizeS !== null ? "scored" : "not-converged";
  const error = timeToSizeS === null ? null : timeToSizeS / reference.timeS - 1;
  const shape = compactness(occupancy, grid.nr, grid.nz, grid.re, grid.ze);
  const layerArea = 4 * Math.PI * targetRadiusM * targetRadiusM;
  const meanPartialFillCells = (2 * ledger.partialVolumeHalfM3) / layerArea / registered.cellSizeM;
  const converged = events.filter((event) => event.solve.converged);
  const eventAveragedPartialFillCells =
    converged.length === 0
      ? null
      : converged.reduce((sum, event) => sum + (2 * event.partialVolumeHalfM3) / layerArea / registered.cellSizeM, 0) / converged.length;

  // Each converged event's uptake over the V1b reference sphere's of its completed volume (reported only).
  let completedHalf = ledger.startVolumeHalfM3;
  const ratios: number[] = [];
  const freeSpaceFlux = 4 * Math.PI * physics.diffusivityM2S * physics.cSatPerM3 * AXI_SIGMA_INFINITY;
  for (const event of events) {
    if (event.solve.converged) {
      const sphereRadius = volumeEquivalentRadius(2 * completedHalf);
      ratios.push((2 * event.solve.uptakeHalf) / (freeSpaceFlux * v1bStaticReference(sphereRadius, law, conditions).total));
    }
    for (const [i, j] of event.completed) completedHalf += copy.volume[i + grid.nr * j] as number;
  }
  const histogram: Record<string, number> = {};
  for (const event of events) histogram[String(event.solve.newtonSteps)] = (histogram[String(event.solve.newtonSteps)] ?? 0) + 1;
  const failedAt = events.find((event) => !event.solve.converged);
  const mark =
    registered.mark === null
      ? null
      : {
          bound: registered.mark.bound,
          met: status === "scored" && base.pairingAdmitted && error !== null && Math.abs(error) <= registered.mark.bound && shape.compact,
        };
  return {
    ...base,
    status,
    refusal: null,
    solverTotal: timeToSizeS,
    reference: reference.timeS,
    referenceDetail:
      `t(1.5 R0) = integral from R0 to 1.5 R0 of dR / (vKin alphaHK(s(R)) s(R)), ${reference.nodes}-point Gauss-Legendre in R, ` +
      `s(R) by bisection of s (1 + (R/X0) alphaHK(${registered.facet}, T, s)) = sigma_inf; R0 ${String(startRadiusM)} m from the start cells (${reference.law})`,
    referenceSurface: null,
    error,
    errorTimesCellsPerRadius: error === null ? null : error * registered.idNumber,
    filledCellCount: row.filledCells.length,
    filledVolumeM3: 2 * ledger.completedVolumeHalfM3,
    volumeEquivalentRadiusM: volumeEquivalentRadius(2 * ledger.completedVolumeHalfM3),
    mark,
    control: null,
    probe: v1bProbeAgreement(registered, error),
    checks,
    checksPassed,
    solves: [],
    constantArmStart: null,
    newtonStepsMax: events.reduce((most, event) => Math.max(most, event.solve.newtonSteps), 0),
    boundaryCells: row.boundaryCells,
    kinkCells: row.kinkCells,
    wallSeconds: row.run.wallSeconds,
    growth: {
      status: growth.status,
      failure: growth.failure,
      events: events.length,
      failedAtEvent: failedAt === undefined ? null : failedAt.index,
      startRadiusM,
      targetRadiusM,
      timeToSizeS,
      reportedTimeToSizeS: growth.timeToTargetS,
      referenceS: reference.timeS,
      substitutionReferenceS: reference.substitutionTimeS,
      startSurface: reference.startRoot.s,
      targetSurface: reference.targetRoot.s,
      compactness: shape,
      meanPartialFillCells,
      eventAveragedPartialFillCells,
      eventUptakeRatio: {
        mean: ratios.length === 0 ? null : ratios.reduce((sum, value) => sum + value, 0) / ratios.length,
        min: ratios.length === 0 ? null : ratios.reduce((least, value) => Math.min(least, value), Infinity),
        max: ratios.length === 0 ? null : ratios.reduce((most, value) => Math.max(most, value), -Infinity),
        events: ratios.length,
        values: ratios,
      },
      ledger,
      iterations: {
        total: events.reduce((sum, event) => sum + event.solve.iterations, 0),
        largestPerEvent: events.reduce((most, event) => Math.max(most, event.solve.iterations), 0),
        restarts: events.reduce((sum, event) => sum + event.solve.restarts, 0),
      },
      newtonSteps: {
        total: events.reduce((sum, event) => sum + event.solve.newtonSteps, 0),
        largestPerEvent: events.reduce((most, event) => Math.max(most, event.solve.newtonSteps), 0),
        histogram,
      },
      largestReported: largest,
    },
  };
}

const V1B_FORECAST_READING =
  "a row counts only when every solve it reports converged (static: both starts and the constant arm's solve; growing: every " +
  "event, grown to 1.5 R0) and the row is not refused (V1b item 7); bounds inclusive";

function markV1bForecast(forecast: V1bForecast, rows: readonly V1bTableRow[]): AxiForecastMark {
  const find = (id: string): V1bTableRow | undefined => rows.find((row) => row.id === id);
  const percent = (row: V1bTableRow | undefined): string =>
    row === undefined ? "absent" : row.error === null ? `no error (${row.status})` : `${(100 * row.error).toFixed(4)}% (${row.status})`;
  const rule = forecast.rule;
  switch (rule.kind) {
    case "error-within": {
      const inside = rule.rows.filter((id) => {
        const row = find(id);
        return row !== undefined && row.status === "scored" && row.error !== null && Math.abs(row.error) <= rule.bound;
      }).length;
      return {
        id: forecast.id,
        statement: forecast.statement,
        outcome: inside === rule.rows.length ? "hit" : "miss",
        reading: V1B_FORECAST_READING,
        detail: `${inside} of ${rule.rows.length} inside: ${rule.rows.map((id) => `${id} ${percent(find(id))}`).join("; ")}`,
      };
    }
    case "error-ranges": {
      const inside = rule.ranges.filter(({ row: id, low, high }) => {
        const row = find(id);
        return row !== undefined && row.status === "scored" && row.error !== null && row.error >= low && row.error <= high;
      }).length;
      return {
        id: forecast.id,
        statement: forecast.statement,
        outcome: inside === rule.ranges.length ? "hit" : "miss",
        reading: V1B_FORECAST_READING,
        detail: `${inside} of ${rule.ranges.length} inside: ${rule.ranges
          .map(({ row: id, low, high }) => `${id} ${percent(find(id))} against ${(100 * low).toFixed(2)}% to ${(100 * high).toFixed(2)}%`)
          .join("; ")}`,
      };
    }
    case "newton-steps-within": {
      const inside = rule.rows.filter((id) => {
        const row = find(id);
        return row !== undefined && row.status === "scored" && row.newtonStepsMax !== null && row.newtonStepsMax <= rule.steps;
      }).length;
      return {
        id: forecast.id,
        statement: forecast.statement,
        outcome: inside === rule.rows.length ? "hit" : "miss",
        reading:
          `${V1B_FORECAST_READING}; a Newton solve meets the outer test within ${rule.steps} steps when it is reported converged ` +
          "after at most that many Newton steps (the row's largest step count over both starts, or over every event)",
        detail: `${inside} of ${rule.rows.length} inside: ${rule.rows
          .map((id) => {
            const row = find(id);
            return `${id} ${row === undefined ? "absent" : `largest ${row.newtonStepsMax === null ? "none" : String(row.newtonStepsMax)} steps (${row.status})`}`;
          })
          .join("; ")}`,
      };
    }
  }
}

/** Error times cells per radius of the growing rows at each facet (held-out row included), reported only. */
function v1bFirstOrderCoefficients(rows: readonly V1bTableRow[], roster: V1bRoster): V1bTable["firstOrderCoefficients"] {
  const growing = roster.cases.filter((row) => row.kind === "growth");
  const facets = [...new Set(growing.map((row) => row.facet))];
  return facets.map((facet) => ({
    facet,
    rows: growing
      .filter((row) => row.facet === facet)
      .sort((left, right) => left.idNumber - right.idNumber)
      .map((registered) => {
        const row = rows.find((entry) => entry.id === registered.id) as V1bTableRow;
        return { id: registered.id, cells: registered.idNumber, status: row.status, error: row.error, coefficient: row.errorTimesCellsPerRadius };
      }),
  }));
}

/**
 * The V1b table over a roster: the registered one by default. A unit test may pass a synthetic
 * roster; the command line has no option to change it. `regression` is check 11's input, read by
 * main.ts from the --regression directory and the committed V1-V3 row records.
 */
export function assembleV1bTable(
  rows: ReadonlyMap<string, V1bRowInput>,
  regression: RegressionInput | null,
  roster: V1bRoster = V1B_ROSTER,
): V1bTable {
  const missingRows = roster.cases.filter((row) => !rows.has(row.id)).map((row) => row.id);
  const strays = [...rows.keys()].filter((id) => !roster.cases.some((row) => row.id === id));
  if (missingRows.length > 0 || strays.length > 0 || regression === null) {
    throw new Error(
      `refusing to assemble the V1b table: ${missingRows.length} registered row(s) missing` +
        (missingRows.length > 0 ? ` (${missingRows.join(", ")})` : "") +
        (strays.length > 0 ? `; unregistered rows present (${strays.join(", ")})` : "") +
        (regression === null ? "; the regression comparison (check 11) is missing" : ""),
    );
  }
  // Check 11: refuse unless all 46 V1-V3 rows are present and reproduce their committed fields.
  const regressionReading = check11Regression(
    AXI_CASES.map((row) => row.id),
    regression,
  );
  if (!regressionReading.passed) {
    throw new Error(
      `refusing to assemble the V1b table: check 11 does not hold (${regressionReading.equal} of ${regressionReading.registeredRows} ` +
        `V1-V3 rows reproduce their committed fields): ${regressionReading.problems.slice(0, 5).join("; ")}`,
    );
  }

  const scored: V1bTableRow[] = roster.cases.map((registered) => {
    const input = rows.get(registered.id) as V1bRowInput;
    return registered.kind === "growth" ? scoreV1bGrowthRow(registered, input) : scoreV1bSteadyRow(registered, input);
  });

  const agreementRows = scored
    .filter((row) => row.probe !== null)
    .map((row) => {
      const probe = row.probe as NonNullable<AxiTableRow["probe"]>;
      return { id: row.id, solverPercent: probe.solverPercent, probePercent: probe.probePercent, difference: probe.difference, within: probe.within };
    });

  const markedRows = scored.filter((row) => row.mark !== null).map((row) => ({ id: row.id, met: (row.mark as { met: boolean }).met, error: row.error }));
  const rowsFailingChecks = scored.filter((row) => !row.checksPassed).map((row) => row.id);
  const rowsNotScored = scored.filter((row) => row.status !== "scored").map((row) => row.id);
  const controls = scored
    .filter((row) => row.control !== null)
    .map((row) => ({ id: row.id, error: row.error, failsAsRequired: (row.control as { failsAsRequired: boolean }).failsAsRequired }));
  const met =
    scored.length > 0 &&
    markedRows.length > 0 &&
    markedRows.every((row) => row.met) &&
    rowsFailingChecks.length === 0 &&
    rowsNotScored.length === 0 &&
    controls.length > 0 &&
    controls.every((control) => control.failsAsRequired);
  return {
    schema: V1B_TABLE_SCHEMA,
    label: V1B_LABEL,
    claimBoundary: V1B_CLAIM_BOUNDARY,
    registeredRows: roster.cases.length,
    rows: scored,
    agreement: { rows: agreementRows, allWithin: agreementRows.every((row) => row.within) },
    regression: regressionReading,
    verdict: {
      met,
      markedRows,
      rowsFailingChecks,
      rowsNotScored,
      controls,
      controlsExecutedBySuite: V1B_SUITE_CONTROLS,
      detail:
        `${markedRows.filter((row) => row.met).length} of ${markedRows.length} marked rows met; ${rowsFailingChecks.length} row(s) failing a check; ` +
        `${rowsNotScored.length} row(s) not scored; ${controls.filter((control) => control.failsAsRequired).length} of ${controls.length} control rows fail as required; ` +
        "the module-replacement controls are executed by the suite and read from its receipt",
    },
    firstOrderCoefficients: v1bFirstOrderCoefficients(scored, roster),
    forecasts: roster.forecasts.map((forecast) => markV1bForecast(forecast, scored)),
  };
}

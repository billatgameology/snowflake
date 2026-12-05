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
  axiPhysics,
  fillByCentre,
  growCrystal,
  growToTime,
  isKinkMask,
  makeAxiGrid,
  solveSteady,
  solveTopTerrace,
  topTerraceProblem,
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
  type TimedGrowthResult,
  type TimedGrowthState,
  type TopTerraceNewtonResult,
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
  V1B_CASES,
  V1B_CLAIM_BOUNDARY,
  V1B_LABEL,
  V1B_ROSTER,
  V4_CLAIM_BOUNDARY,
  V4_LABEL,
  V4_PRESSURE_PA,
  V4_PROBE_DIAGNOSE_RELATIVE,
  V4_ROSTER,
  V4_SIGMA_INFINITY,
  V4_TEMP_C,
  v1bConstantArm,
  v4WholeCells,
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
  type V4Case,
  type V4Forecast,
  type V4Measure,
  type V4Roster,
  type V4ScratchRun,
} from "./cases.ts";
import {
  BALANCE_LIMIT,
  CYLINDER_PROFILE_LIMIT,
  PLATES_PROFILE_LIMIT,
  SCALED_RESIDUAL_LIMIT,
  V1B_OUTER_LIMIT,
  check10References,
  check11Regression,
  check12Terraces,
  check13CoreMargin,
  check1Geometry,
  check2Matrix,
  check3Convergence,
  check3FacetConvergence,
  check4FarField,
  check5FacetStarts,
  check5Starts,
  check6Profile,
  check7AreaFactor,
  check7TopTerraceAreaFactor,
  check8Growth,
  check8TimedGrowth,
  harnessClassAgreement,
  harnessClassifyTerraces,
  harnessFluxTotals,
  harnessGrid,
  harnessLedger,
  harnessOccupancy,
  harnessOperator,
  harnessPhysics,
  harnessRimTop,
  harnessTimedLedger,
  harnessTopRunCodes,
  harnessTopTerraceOperator,
  type CheckResult,
  type HarnessGrid,
  type HarnessOperator,
  type HarnessTerraceClassification,
  type HarnessTopTerraceOperator,
  type LedgerEvent,
  type LedgerReading,
  type ReferenceRootInput,
  type RegressionInput,
  type RegressionReading,
  type SolverArrays,
  type TimedLedgerEvent,
  type TimedLedgerState,
} from "./checks.ts";
import {
  V4LawSwitchCounter,
  V4_PAIR_MEASURES,
  v4CoreMargin,
  v4DiffersAtLeast,
  v4DiffersUnder,
  v4Increment,
  v4MeasureValue,
  v4ObservedOrder,
  v4Pair,
  v4RimTopWindow,
  v4Shape,
  v4ShapeProfile,
  type MeasureGrid,
  type V4CoreMargin,
  type V4LawSwitches,
  type V4ObservedOrder,
  type V4RimTopSample,
  type V4RimTopWindow,
  type V4Shape,
  type V4ShapeProfile,
} from "./measures.ts";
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
// WP4 V5 (registered 2026-12-01): its roster, the oracle driver, the producers' item 3 and the table's checks.
import {
  V5_CASES,
  V5_CLAIM_BOUNDARY,
  V5_CLASS_ORDER,
  V5_COMPACT_HIGH,
  V5_COMPACT_LOW,
  V5_LABEL,
  V5_MARK_HIGH,
  V5_MARK_LOW,
  V5_PROBE_RATIO_RELATIVE,
  V5_ROSTER,
  V5_RUNS_EXTRACT_FILE,
  v5Interval,
  type V5AxiCase,
  type V5Case,
  type V5CheckId,
  type V5Forecast,
  type V5OracleCase,
  type V5Roster,
} from "./cases.ts";
import { runV5Oracle, type V5OracleEnd, type V5OracleOptions, type V5OracleRun, type V5OracleUpdate } from "./oracle.ts";
import {
  HARNESS_V5_SITE_VOLUME_M3,
  checkV5Growth,
  checkV5O1,
  checkV5O2,
  checkV5O3,
  checkV5O4,
  checkV5Start,
  harnessV5Cylinder,
  harnessV5GridSpec,
  harnessV5Interval,
  harnessV5Ledger,
  harnessV5OracleReadings,
  harnessV5StartVolume,
  harnessV5StateVolume,
  harnessV5Stepping,
  harnessV5TopUp,
  v5Numbered,
  type HarnessV5Interval,
  type HarnessV5LedgerEvent,
  type HarnessV5Record,
  type V5CheckResult,
} from "./checks.ts";
import {
  v5AxiSetup,
  v5GrowSolverAxi,
  v5IntervalOf,
  v5OracleReadings,
  v5RatioOf,
  type V5AxiSetup,
  type V5Cylinder,
  type V5GridSpec,
  type V5IntervalReading,
  type V5OracleReadings,
  type V5Ratio,
} from "./crosscheck.ts";
// WP4 January (registered 2026-12-01): its roster, item 6's readings, the copies of items 2 and 3, and checks 12 and 13.
import type { SteppedNewtonResult } from "@vcc/solver-axi";
import {
  JAN_CLAIM_BOUNDARY,
  JAN_FACET_LAW_G,
  JAN_G_BIN_EDGES,
  JAN_LABEL,
  JAN_PROBE_DIAGNOSE_RELATIVE,
  JAN_ROSTER,
  JAN_WINDOW_FROM_S,
  JAN_WINDOW_TO_S,
  type JanCase,
  type JanForecast,
  type JanLadder,
  type JanMeasure,
  type JanRoster,
} from "./cases.ts";
import {
  HARNESS_TERRACE_CODES,
  check12Stepped,
  harnessAllTopClassification,
  harnessSlopeCells,
  harnessSlopeLawCodes,
  harnessSlopeWindowCells,
  harnessSteppedOperator,
  type HarnessSteppedArm,
  type RegressionDigest,
  type RegressionRerun,
} from "./checks.ts";
import { JAN_PAIR_MEASURES, janGBin, janMeasureValue, janNearness, janWindowMean, type JanNearness, type JanWindowMean } from "./measures.ts";
// The WP4 follow-up protocol on corner cells (registered 2026-12-05): its roster, the corner-basal copy and its check 7.
import { CORNER_CLAIM_BOUNDARY, CORNER_LABEL, CORNER_PROBE_DIAGNOSE_RELATIVE, CORNER_ROSTER, type CornerCase, type CornerForecast, type CornerRoster } from "./cases.ts";
import { check7CornerBasalAreaFactor, harnessCornerBasalClassification, harnessCornerClass } from "./checks.ts";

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

// =============================================================================================
// V4 (WP4 V4 protocol, registered 2026-12-01 before any V4 code; items 1 and 4 to 10). The
// producer grows a row by solver-axi's growToTime to the end time with its readout, solves the v4t
// rows' fixed shapes, and writes three files: the field file (the published states, check 5's two
// start fields and the fixed-shape solves), the events file (every solve's record, completions,
// fills, measures, top-terrace runs and rim top, coded as numbers) and the row record (identity,
// counts and solver maxima, the readout measures, item 5's readings, both files' sha256 and bytes,
// and the run block). The table reads the rows below --in and recomputes every measure, pair,
// verdict, forecast, check and agreement from the published bytes; it reads the scratch side from
// the committed probe and extension records. Pure module: no Node APIs.

export const V4_ROW_SCHEMA = "phase10-axisymmetric-v4-row-v1" as const;
export const V4_EVENTS_SCHEMA = "phase10-axisymmetric-v4-events-v1" as const;
export const V4_TABLE_SCHEMA = "phase10-axisymmetric-v4-table-v1" as const;

/** The operator arrays of a published state, in the V1-V3 rows' order. */
export const V4_OPERATOR_ARRAY_NAMES = ["volume", "areaR", "areaZ", "diag", "offW", "offE", "offS", "offN", "crystalG", "outerG", "rhs", "areaFactor"] as const;
/** The order of an event's measures, of a run's codes and of a Newton step's numbers in the events file. */
export const V4_MEASURE_ORDER = ["L", "H0", "D", "R0", "Rmax", "V"] as const;
export const V4_RUN_ORDER = ["kind", "line", "first", "last", "firstEnd", "lastEnd"] as const;
export const V4_STEP_ORDER = [
  "outerMeasure",
  "balance",
  "uptakeHalf",
  "scaledTarget",
  "sumTarget",
  "innerConverged",
  "innerIterations",
  "innerRestarts",
  "innerScaledResidualNorm",
  "innerResidualSum",
] as const;

export interface V4RunRecord extends AxiRunRecord {
  /** Node's resourceUsage().maxRSS at the row's end: the process's peak resident memory so far, KiB. */
  readonly peakResidentKiB: number;
  /** `git rev-parse HEAD` and whether `git status --porcelain` was empty, at the row's start and end. */
  readonly commit: string;
  readonly clean: boolean;
  readonly treeAtStart: { readonly commit: string; readonly clean: boolean };
  readonly treeAtEnd: { readonly commit: string; readonly clean: boolean };
  /** Wall time of the growth and of the fixed-shape solves, s (wallSeconds covers the whole row). */
  readonly growthSeconds: number;
  readonly fixedShapeSeconds: number;
}

export interface V4EventSolve {
  readonly converged: boolean;
  readonly failure: string | null;
  readonly iterations: number;
  readonly restarts: number;
  /** The outer measure (Newton arms) or item 3's measure (the constant arm), as the solver read it. */
  readonly relativeScaledResidual: number;
  readonly relativeResidual: number;
  readonly uptakeErrorBound: number;
  readonly balance: number;
  readonly uptakeHalf: number;
  readonly inflowHalf: number;
  readonly newton: null | {
    readonly steps: number;
    readonly innerIterations: readonly number[];
    readonly innerRestarts: readonly number[];
    readonly outerMeasures: readonly number[];
    readonly enclosedVaporCells: number;
  };
}

/** One solve of a V4 row as the events file records it. */
export interface V4EventRecord {
  readonly index: number;
  readonly timeS: number;
  readonly stepS: number;
  readonly end: "completion" | "cut" | "not-converged";
  readonly heldAtOne: number;
  readonly solve: V4EventSolve;
  readonly boundaryCells: number;
  readonly completedVolumeHalfM3: number;
  readonly partialVolumeHalfM3: number;
  readonly creditHalfM3: number;
  readonly completed: ReadonlyArray<readonly [number, number, number]>;
  /** The fills at the solve, before the step: cell indices (i + nr j) and values. */
  readonly fills: { readonly cells: readonly number[]; readonly values: readonly number[] };
  /** Item 5's measures at the solve, in V4_MEASURE_ORDER, m and m^3. */
  readonly measures: readonly number[];
  /** The solver's top-terrace runs at the solve, each in V4_RUN_ORDER. */
  readonly topRuns: ReadonlyArray<readonly number[]>;
  /** The solver's rim top: its outer cell and that cell's surface value from the solver's closure. */
  readonly rimTop: null | readonly [number, number, number];
  /** Each Newton step, in V4_STEP_ORDER; null for the constant arm. */
  readonly newtonSteps: null | ReadonlyArray<readonly number[]>;
}

export interface V4EventsFile {
  readonly schema: typeof V4_EVENTS_SCHEMA;
  readonly label: typeof V4_LABEL;
  readonly id: string;
  readonly arm: AxiArm;
  readonly measureOrder: readonly string[];
  readonly runOrder: readonly string[];
  readonly stepOrder: readonly string[];
  readonly events: readonly V4EventRecord[];
}

/** A solve's summary in the row record. */
export interface V4SolveSummary {
  readonly converged: boolean;
  readonly failure: string | null;
  readonly newtonSteps: number | null;
  readonly iterations: number;
  readonly restarts: number;
  readonly relativeScaledResidual: number;
  readonly balance: number;
  readonly uptakeHalf: number;
  readonly inflowHalf: number;
  readonly uptakeErrorBound: number;
}

export interface V4RimTopRecord {
  readonly line: number;
  readonly first: number;
  readonly last: number;
  readonly width: number;
  readonly outerCell: readonly [number, number];
  /** The outer cell's surface value from the solver's closure at the solve. */
  readonly surface: number;
}

/** A published state as the row record summarises it. */
export interface V4StateRecord {
  readonly name: string;
  readonly timeS: number;
  readonly eventIndex: number;
  readonly heldAtOne: number;
  readonly filledCells: number;
  readonly partialCells: number;
  /** Fills at or above 1 - 1e-12 kept partial at this state (check 8). */
  readonly partialAtOne: number;
  readonly ledger: GrowthResult["ledger"];
  readonly shape: V4ShapeProfile;
  readonly coreMargin: V4CoreMargin;
  readonly rimTop: V4RimTopRecord | null;
}

export interface V4FixedShapeRecord {
  readonly split: number;
  readonly cellSizeM: number;
  readonly grid: { readonly nr: number; readonly nz: number; readonly coreCellsR: number; readonly coreCellsZ: number };
  readonly filledCells: number;
  readonly solve: V4SolveSummary | null;
  /** A thrown error (a solve that could not run); a named failure is in `solve`. */
  readonly error: string | null;
  readonly rimTop: V4RimTopRecord | null;
  readonly wallSeconds: number;
}

export interface V4StartCheckRecord {
  readonly fromZero: V4SolveSummary;
  readonly constantArm: { readonly arm: { readonly kind: "constant"; readonly alphaHK: number }; readonly solve: V4SolveSummary };
  readonly fromConstantArm: V4SolveSummary | null;
  /** The start body's end-face corner (its rim top's outer cell) and its surface value in the solve from u = 0. */
  readonly corner: null | { readonly cell: readonly [number, number]; readonly surface: number };
}

/** Item 5's readings over a row's solves (the table recomputes them from the events file). */
export interface V4Readings {
  readonly rimTop: V4RimTopWindow;
  readonly lawSwitches: V4LawSwitches;
}

export interface V4RowRecord {
  readonly schema: typeof V4_ROW_SCHEMA;
  readonly label: typeof V4_LABEL;
  readonly claimBoundary: string;
  readonly id: string;
  readonly case: V4Case;
  readonly kind: "timed-growth";
  /** The solver's own record of the arm, conditions, constants and outer faces. */
  readonly arm: AxiArm;
  readonly conditions: AxiConditionsRecord;
  readonly physics: AxiPhysicsRecord;
  readonly outer: AxiOuter;
  readonly grid: AxiSteadyRow["grid"];
  readonly startFilledCells: ReadonlyArray<readonly [number, number]>;
  readonly growth: {
    /** "error": growToTime threw (a non-positive uptake), the row's failure. */
    readonly status: "reached" | "not-converged" | "error";
    readonly failure: string | null;
    readonly endTimeS: number;
    readonly readoutTimesS: readonly number[];
    readonly innerBalanceFloor: number | null;
    readonly startRadiusM: number | null;
    readonly events: number;
    readonly completions: number;
    readonly heldAtOne: number;
    readonly newtonSteps: null | { readonly total: number; readonly largestPerSolve: number };
    readonly innerIterations: number;
    readonly restarts: number;
    /** The largest outer measure, balance and uptake error bound over the converged solves. */
    readonly largest: { readonly outerMeasure: number; readonly balance: number; readonly uptakeErrorBound: number };
    readonly ledger: GrowthResult["ledger"] | null;
  };
  readonly states: readonly V4StateRecord[];
  readonly startCheck: V4StartCheckRecord | null;
  readonly fixedShapes: readonly V4FixedShapeRecord[];
  readonly readings: V4Readings | null;
  readonly field: AxiFieldRecord;
  readonly events: { readonly file: string; readonly bytes: number; readonly sha256: string; readonly count: number };
  readonly run: V4RunRecord;
}

// ---------------------------------------------------------------------------------------------
// V4 producer.

export function v4Conditions(): AxiConditionsRecord {
  return { tempC: V4_TEMP_C, pressurePa: V4_PRESSURE_PA, sigmaInfinity: V4_SIGMA_INFINITY };
}

/** Item 2's grid of a row, or at h/split for its fixed-shape solves (the same core in um, the same extent). */
export function v4GridSpec(row: V4Case, split = 1): { readonly cellSizeM: number; readonly coreCellsR: number; readonly coreCellsZ: number; readonly extentRM: number; readonly extentZM: number } {
  const cellSizeM = row.cellSizeM / split;
  return {
    cellSizeM,
    coreCellsR: v4WholeCells(row.coreRM, cellSizeM),
    coreCellsZ: v4WholeCells(row.coreZM, cellSizeM),
    extentRM: row.grid.extentRM,
    extentZM: row.grid.extentZM,
  };
}

/** Each filled cell of `cells` on the grid of `nr` columns split into split x split cells of the finer grid. */
export function v4SplitOccupancy(occupancy: ArrayLike<number>, nr: number, nz: number, fineNr: number, fineNz: number, split: number): Uint8Array {
  const fine = new Uint8Array(fineNr * fineNz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      if (occupancy[i + nr * j] !== 1) continue;
      for (let b = 0; b < split; b++) for (let a = 0; a < split; a++) fine[split * i + a + fineNr * (split * j + b)] = 1;
    }
  }
  return fine;
}

export interface SolvedV4FixedShape {
  readonly split: number;
  readonly grid: AxiGrid;
  readonly filled: Uint8Array;
  readonly result: TopTerraceNewtonResult | null;
  readonly error: string | null;
  readonly wallSeconds: number;
}

export interface SolvedV4Case {
  readonly case: V4Case;
  readonly grid: AxiGrid;
  readonly startFilled: Uint8Array;
  readonly result: TimedGrowthResult | null;
  /** A thrown error out of growToTime (the solver's non-positive uptake): the row's failure. */
  readonly error: string | null;
  readonly growthSeconds: number;
  readonly fixedShapes: readonly SolvedV4FixedShape[];
  readonly fixedShapeSeconds: number;
}

function message(thrown: unknown): string {
  return thrown instanceof Error ? thrown.message : String(thrown);
}

/**
 * Item 5, "Fixed shape": the row's crystal at its readout (4 s), its cells split `split` x `split` on
 * item 2's grid at h/split, solved once with the rule from u = 0 (the challenger's refine-shape.mts
 * started there).
 */
function solveV4FixedShape(row: V4Case, grid: AxiGrid, crystal: Uint8Array, split: number): SolvedV4FixedShape {
  const arm = row.arm;
  if (arm.kind !== "top-terrace") throw new Error(`${row.id}: a fixed-shape solve is the top-terrace arm's`);
  const began = performance.now();
  const fine = makeAxiGrid(v4GridSpec(row, split));
  const filled = v4SplitOccupancy(crystal, grid.nr, grid.nz, fine.nr, fine.nz, split);
  let result: TopTerraceNewtonResult | null = null;
  let error: string | null = null;
  try {
    const problem = topTerraceProblem(fine, filled, axiPhysics(v4Conditions()), row.outer, V4_SIGMA_INFINITY, arm, V4_TEMP_C);
    result = solveTopTerrace(problem, new Float64Array(fine.nr * fine.nz));
  } catch (thrown) {
    error = message(thrown);
  }
  return { split, grid: fine, filled, result, error, wallSeconds: (performance.now() - began) / 1000 };
}

/** Grow a V4 row to its end time with its readouts (V4 item 3), then solve its fixed shapes (item 5). */
export function solveV4Case(row: V4Case): SolvedV4Case {
  const grid = makeAxiGrid(v4GridSpec(row));
  const startFilled = fillByCentre(grid, (rCells, zCells) => insideNominalBody(row.body, rCells, zCells));
  const began = performance.now();
  let result: TimedGrowthResult | null = null;
  let error: string | null = null;
  try {
    result = growToTime({
      grid,
      filled: startFilled,
      arm: row.arm,
      conditions: v4Conditions(),
      outer: row.outer,
      endTimeS: row.endTimeS,
      readoutTimesS: row.readoutTimesS,
    });
  } catch (thrown) {
    error = message(thrown);
  }
  const growthSeconds = (performance.now() - began) / 1000;
  const fixedShapes: SolvedV4FixedShape[] = [];
  const crystal = result?.readouts[0]?.filled;
  // After the end-time state, and only for a growth that reached it (a failed row stops the reading).
  if (result !== null && result.status === "reached" && crystal !== undefined) {
    for (const split of row.fixedShapeSplits) fixedShapes.push(solveV4FixedShape(row, grid, crystal, split));
  }
  const fixedShapeSeconds = fixedShapes.reduce((sum, shape) => sum + shape.wallSeconds, 0);
  return { case: row, grid, startFilled, result, error, growthSeconds, fixedShapes, fixedShapeSeconds };
}

/** The published states of a growth: each readout ("readout", then "readout2", ...) and the final state. */
function v4States(result: TimedGrowthResult): Array<{ readonly name: string; readonly state: TimedGrowthState }> {
  return [...result.readouts.map((state, k) => ({ name: k === 0 ? "readout" : `readout${k + 1}`, state })), { name: "final", state: result.final }];
}

function fromBytes(values: Uint8Array): Float64Array {
  return Float64Array.from(values);
}

/**
 * The field file's arrays: each published state's filled cells, fills, field and operator (and,
 * under top-terrace, every cell's class and law), check 5's two start fields, and each fixed-shape
 * solve's filled cells, field, classes and laws. A failed row publishes none.
 */
export function v4FieldArrays(solved: SolvedV4Case): Array<{ readonly name: string; readonly data: Float64Array }> {
  const arrays: Array<{ readonly name: string; readonly data: Float64Array }> = [];
  const result = solved.result;
  if (result === null) return arrays;
  const terrace = solved.case.arm.kind === "top-terrace";
  for (const { name, state } of v4States(result)) {
    arrays.push({ name: `${name}.filled`, data: fromBytes(state.filled) });
    arrays.push({ name: `${name}.fill`, data: state.fill });
    arrays.push({ name: `${name}.u`, data: state.u });
    for (const array of V4_OPERATOR_ARRAY_NAMES) arrays.push({ name: `${name}.${array}`, data: state.operator[array] });
    if (terrace) {
      arrays.push({ name: `${name}.class`, data: fromBytes(state.classification.cellClass) });
      arrays.push({ name: `${name}.law`, data: fromBytes(state.classification.law) });
    }
  }
  const start = result.startCheck;
  if (start !== null) {
    arrays.push({ name: "start.uFromZero", data: start.fromZero.u });
    if (start.fromConstantArm !== null) arrays.push({ name: "start.uFromConstantArm", data: start.fromConstantArm.u });
  }
  for (const shape of solved.fixedShapes) {
    arrays.push({ name: `fixed${shape.split}.filled`, data: fromBytes(shape.filled) });
    if (shape.result !== null) {
      arrays.push({ name: `fixed${shape.split}.u`, data: shape.result.u });
      arrays.push({ name: `fixed${shape.split}.class`, data: fromBytes(shape.result.classification.cellClass) });
      arrays.push({ name: `fixed${shape.split}.law`, data: fromBytes(shape.result.classification.law) });
    }
  }
  return arrays;
}

function eventSolveRecord(solve: TimedGrowthResult["events"][number]["solve"]): V4EventSolve {
  const newton = solve.newton;
  return {
    converged: solve.converged,
    failure: solve.failure,
    iterations: solve.iterations,
    restarts: solve.restarts,
    relativeScaledResidual: solve.relativeScaledResidual,
    relativeResidual: solve.relativeResidual,
    uptakeErrorBound: solve.uptakeErrorBound,
    balance: solve.balance,
    uptakeHalf: solve.uptakeHalf,
    inflowHalf: solve.inflowHalf,
    newton:
      newton === undefined
        ? null
        : {
            steps: newton.steps,
            innerIterations: [...newton.innerIterations],
            innerRestarts: [...newton.innerRestarts],
            outerMeasures: [...newton.outerMeasures],
            enclosedVaporCells: newton.enclosedVaporCells,
          },
  };
}

function shapeCodes(shape: V4Shape): number[] {
  return [shape.halfLengthM, shape.axisHeightM, shape.hollowDepthM, shape.equatorRadiusM, shape.maxRadiusM, shape.volumeM3];
}

/** The events file of a grown row: every solve, with the measures at the solve from the rebuilt occupancy and its fills. */
export function v4EventsFile(solved: SolvedV4Case): V4EventsFile {
  const { grid } = solved;
  const result = solved.result;
  const events: V4EventRecord[] = [];
  if (result !== null) {
    const occupancy = Uint8Array.from(solved.startFilled);
    const fill = new Float64Array(grid.nr * grid.nz);
    for (const event of result.events) {
      const cells = Array.from(event.fills.cells);
      const values = Array.from(event.fills.values);
      cells.forEach((p, k) => {
        fill[p] = values[k] as number;
      });
      const measures = shapeCodes(v4Shape(grid, occupancy, fill));
      for (const p of cells) fill[p] = 0;
      events.push({
        index: event.index,
        timeS: event.timeS,
        stepS: event.stepS,
        end: event.end,
        heldAtOne: event.heldAtOne,
        solve: eventSolveRecord(event.solve),
        boundaryCells: event.boundaryCells,
        completedVolumeHalfM3: event.completedVolumeHalfM3,
        partialVolumeHalfM3: event.partialVolumeHalfM3,
        creditHalfM3: event.creditHalfM3,
        completed: event.completed.map(([i, j, f]) => [i, j, f] as const),
        fills: { cells, values },
        measures,
        topRuns: event.topRuns.map((run) => [run.kind, run.line, run.first, run.last, run.firstEnd, run.lastEnd]),
        rimTop: event.rimTop === null ? null : [event.rimTop.outerCell[0], event.rimTop.outerCell[1], event.rimTop.surface],
        newtonSteps:
          event.newtonSteps === null
            ? null
            : event.newtonSteps.map((step) => [
                step.outerMeasure,
                step.balance,
                step.uptakeHalf,
                step.scaledTarget,
                step.sumTarget,
                step.innerConverged ? 1 : 0,
                step.innerIterations,
                step.innerRestarts,
                step.innerScaledResidualNorm,
                step.innerResidualSum,
              ]),
      });
      for (const [i, j] of event.completed) occupancy[i + grid.nr * j] = 1;
    }
  }
  return {
    schema: V4_EVENTS_SCHEMA,
    label: V4_LABEL,
    id: solved.case.id,
    arm: solved.case.arm,
    measureOrder: [...V4_MEASURE_ORDER],
    runOrder: [...V4_RUN_ORDER],
    stepOrder: [...V4_STEP_ORDER],
    events,
  };
}

function solveSummary(result: PcgResult | NewtonResult | TopTerraceNewtonResult | SteppedNewtonResult): V4SolveSummary {
  const newton = (result as { readonly method?: unknown }).method === "newton" ? (result as TopTerraceNewtonResult) : null;
  return {
    converged: result.converged,
    failure: result.failure,
    newtonSteps: newton === null ? null : newton.newtonSteps,
    iterations: result.iterations,
    restarts: result.restarts,
    relativeScaledResidual: result.relativeScaledResidual,
    balance: result.balance,
    uptakeHalf: result.uptake,
    inflowHalf: result.inflow,
    uptakeErrorBound: result.uptakeErrorBound,
  };
}

/** The rim top of a classification with its outer cell's surface value read from `surface`. */
function rimTopRecord(classification: HarnessTerraceClassification, surface: ArrayLike<number> | null): V4RimTopRecord | null {
  const run = harnessRimTop(classification);
  if (run === null) return null;
  return {
    line: run.line,
    first: run.first,
    last: run.last,
    width: run.last - run.first + 1,
    outerCell: [run.last, run.line],
    surface: surface === null ? Number.NaN : (surface[run.last + classification.nr * run.line] as number),
  };
}

/** One solve of a row's trajectory as the readings use it. */
export interface V4SolveReading {
  readonly timeS: number;
  /** Item 5's measures at the solve, recomputed from the rebuilt occupancy and the recorded fills, V4_MEASURE_ORDER. */
  readonly measures: readonly number[];
  /** The harness's top-terrace runs at the solve, [kind, line, first, last] each. */
  readonly topRuns: string;
  /** The harness's rim top: width in cells, outer cell, and its surface value from the solver's record (null when they disagree). */
  readonly rimTop: null | { readonly width: number; readonly outerCell: readonly [number, number]; readonly surface: number | null };
}

export interface V4Trajectory {
  readonly solves: readonly V4SolveReading[];
  /** Check 12 over the solves: the harness's top-terrace runs against the solver's recorded ones. */
  readonly runs: { readonly compared: number; readonly disagreeing: number; readonly first: string | null };
  /** The events file's measures against the recomputed ones. */
  readonly measures: { readonly compared: number; readonly disagreeing: number; readonly first: string | null };
  /** Solves whose recorded rim top is not the harness's (its surface value is then not read). */
  readonly rimTopDisagreements: number;
  readonly lawSwitches: V4LawSwitches;
  /** The occupancy at each solve asked for, and after every completion. */
  readonly occupancyAt: ReadonlyMap<number, Uint8Array>;
  readonly finalOccupancy: Uint8Array;
  /** A completion that is not an empty cell of the grid, which stops the reading. */
  readonly problem: string | null;
}

/**
 * Replays a row's events: the occupancy rebuilt from the start cells and the recorded completions,
 * each solve classified by the harness (its runs, rim top and laws), and item 5's measures recomputed
 * from the occupancy and the recorded fills.
 */
export function v4Trajectory(
  grid: MeasureGrid,
  startCells: ReadonlyArray<readonly [number, number]>,
  events: readonly V4EventRecord[],
  wantOccupancyAt: readonly number[],
): V4Trajectory {
  const { nr, nz } = grid;
  const n = nr * nz;
  const occupancy = new Uint8Array(n);
  for (const [i, j] of startCells) occupancy[i + nr * j] = 1;
  const fill = new Float64Array(n);
  const solves: V4SolveReading[] = [];
  const occupancyAt = new Map<number, Uint8Array>();
  const switches = new V4LawSwitchCounter();
  let runsDisagreeing = 0;
  let firstRun: string | null = null;
  let measuresDisagreeing = 0;
  let firstMeasure: string | null = null;
  let rimTopDisagreements = 0;
  let problem: string | null = null;
  for (const event of events) {
    if (wantOccupancyAt.includes(event.index)) occupancyAt.set(event.index, Uint8Array.from(occupancy));
    const { cells, values } = event.fills;
    cells.forEach((p, k) => {
      fill[p] = values[k] as number;
    });
    const measures = shapeCodes(v4Shape(grid, occupancy, fill));
    for (const p of cells) fill[p] = 0;
    if (measures.some((value, k) => !Object.is(value, event.measures[k]))) {
      measuresDisagreeing++;
      firstMeasure ??= `solve ${event.index}: recorded ${JSON.stringify(event.measures)}, recomputed ${JSON.stringify(measures)}`;
    }
    const classification = harnessClassifyTerraces(nr, nz, occupancy);
    const mine = harnessTopRunCodes(classification);
    const theirs = event.topRuns.map((run) => [...run]);
    if (JSON.stringify(mine) !== JSON.stringify(theirs)) {
      runsDisagreeing++;
      firstRun ??= `solve ${event.index}: recorded ${JSON.stringify(theirs)}, harness ${JSON.stringify(mine)}`;
    }
    const rim = harnessRimTop(classification);
    let rimTop: V4SolveReading["rimTop"] = null;
    if (rim !== null) {
      const recorded = event.rimTop;
      const same = recorded !== null && recorded[0] === rim.last && recorded[1] === rim.line;
      if (!same) rimTopDisagreements++;
      rimTop = { width: rim.last - rim.first + 1, outerCell: [rim.last, rim.line], surface: same ? (recorded as readonly [number, number, number])[2] : null };
    } else if (event.rimTop !== null) {
      rimTopDisagreements++;
    }
    switches.add(classification.law, classification.boundary);
    solves.push({ timeS: event.timeS, measures, topRuns: mine.map((run) => run.slice(0, 4).join(",")).join(";"), rimTop });
    for (const [i, j] of event.completed) {
      const p = i + nr * j;
      if (!Number.isSafeInteger(i) || !Number.isSafeInteger(j) || i < 0 || j < 0 || i >= nr || j >= nz || occupancy[p] === 1) {
        problem ??= `completion (${String(i)}, ${String(j)}) at event ${event.index} is not an empty cell`;
        continue;
      }
      occupancy[p] = 1;
    }
  }
  return {
    solves,
    runs: { compared: events.length, disagreeing: runsDisagreeing, first: firstRun },
    measures: { compared: events.length, disagreeing: measuresDisagreeing, first: firstMeasure },
    rimTopDisagreements,
    lawSwitches: switches.result(),
    occupancyAt,
    finalOccupancy: occupancy,
    problem,
  };
}

/** Item 5's rim-top window of a row: over the readout to the end time (4 to 8 s). */
export function v4RimWindow(row: Pick<V4Case, "readoutTimesS" | "endTimeS">, trajectory: V4Trajectory): V4RimTopWindow {
  const samples: V4RimTopSample[] = trajectory.solves.map((solve) => ({
    timeS: solve.timeS,
    width: solve.rimTop === null ? null : solve.rimTop.width,
    surface: solve.rimTop === null ? null : solve.rimTop.surface,
  }));
  return v4RimTopWindow(samples, row.endTimeS, row.readoutTimesS[0] ?? 0, row.endTimeS);
}

function v4ArmCopy(
  row: V4Case,
  grid: HarnessGrid,
  occupancy: Uint8Array,
  u: Float64Array,
): HarnessOperator | HarnessTopTerraceOperator {
  const physics = harnessPhysics(V4_TEMP_C, V4_PRESSURE_PA);
  if (row.arm.kind === "top-terrace") return harnessTopTerraceOperator(grid, occupancy, physics, row.outer, V4_SIGMA_INFINITY, { tempC: V4_TEMP_C, u });
  if (row.arm.kind === "uniform-facet") return harnessOperator(grid, occupancy, physics, row.arm, row.outer, V4_SIGMA_INFINITY, { tempC: V4_TEMP_C, u });
  return harnessOperator(grid, occupancy, physics, row.arm, row.outer, V4_SIGMA_INFINITY);
}

/** The surface values of a state's boundary cells under the arm's closure, from the harness's copy (the constant arm's linear s). */
function v4CopySurface(row: V4Case, copy: HarnessOperator, u: Float64Array, cellSizeM: number): Float64Array {
  if (copy.surface !== undefined) return copy.surface;
  const surface = new Float64Array(copy.n);
  if (row.arm.kind !== "constant") return surface;
  const X0 = harnessPhysics(V4_TEMP_C, V4_PRESSURE_PA).kineticLengthM;
  const half = 0.5 * cellSizeM;
  for (let p = 0; p < copy.n; p++) {
    if (copy.active[p] !== 1 || copy.crystalFaces[p] === 0) continue;
    const sigmaP = (u[p] as number) + V4_SIGMA_INFINITY;
    const factor = copy.areaFactor[p] as number;
    surface[p] = (sigmaP * (factor * X0)) / (factor * X0 + row.arm.alphaHK * half);
  }
  return surface;
}

/** Assemble a V4 row record from a solved row, its events file and the two files' digests. */
export function assembleV4Row(
  solved: SolvedV4Case,
  eventsFile: V4EventsFile,
  field: AxiFieldRecord,
  events: { readonly file: string; readonly bytes: number; readonly sha256: string },
  run: V4RunRecord,
): V4RowRecord {
  const { grid, result } = solved;
  const row = solved.case;
  const records = eventsFile.events;
  const harness = harnessGrid(v4GridSpec(row));
  const startCells = cellList(grid, solved.startFilled);
  const states: V4StateRecord[] = [];
  let readings: V4Readings | null = null;
  if (result !== null) {
    const trajectory = v4Trajectory(harness, startCells, records, []);
    readings = { rimTop: v4RimWindow(row, trajectory), lawSwitches: trajectory.lawSwitches };
    for (const { name, state } of v4States(result)) {
      let filledCells = 0;
      let partialCells = 0;
      let partialAtOne = 0;
      for (let p = 0; p < state.fill.length; p++) {
        if (state.filled[p] === 1) filledCells++;
        const f = state.fill[p] as number;
        if (f !== 0) partialCells++;
        if (f >= 1 - 1e-12) partialAtOne++;
      }
      states.push({
        name,
        timeS: state.timeS,
        eventIndex: state.eventIndex,
        heldAtOne: state.heldAtOne,
        filledCells,
        partialCells,
        partialAtOne,
        ledger: { ...state.ledger },
        shape: v4ShapeProfile(grid, state.filled, state.fill),
        coreMargin: v4CoreMargin(grid, state.filled, state.fill),
        rimTop: rimTopRecord(harnessClassifyTerraces(grid.nr, grid.nz, state.filled), state.surface),
      });
    }
  }
  const largest = { outerMeasure: 0, balance: 0, uptakeErrorBound: 0 };
  let newtonTotal = 0;
  let newtonLargest = 0;
  let anyNewton = false;
  for (const event of records) {
    if (event.solve.newton !== null) {
      anyNewton = true;
      newtonTotal += event.solve.newton.steps;
      newtonLargest = Math.max(newtonLargest, event.solve.newton.steps);
    }
    if (!event.solve.converged) continue;
    largest.outerMeasure = Math.max(largest.outerMeasure, event.solve.relativeScaledResidual);
    largest.balance = Math.max(largest.balance, event.solve.balance);
    largest.uptakeErrorBound = Math.max(largest.uptakeErrorBound, event.solve.uptakeErrorBound);
  }
  const start = result?.startCheck ?? null;
  let startCheck: V4StartCheckRecord | null = null;
  if (start !== null) {
    const corner = rimTopRecord(harnessClassifyTerraces(grid.nr, grid.nz, solved.startFilled), start.fromZero.surface);
    startCheck = {
      fromZero: solveSummary(start.fromZero),
      constantArm: { arm: { kind: "constant", alphaHK: start.constantArm.arm.alphaHK }, solve: solveSummary(start.constantArm.result) },
      fromConstantArm: start.fromConstantArm === null ? null : solveSummary(start.fromConstantArm),
      corner: corner === null ? null : { cell: corner.outerCell, surface: corner.surface },
    };
  }
  const fixedShapes: V4FixedShapeRecord[] = solved.fixedShapes.map((shape) => ({
    split: shape.split,
    cellSizeM: shape.grid.cellSizeM,
    grid: { nr: shape.grid.nr, nz: shape.grid.nz, coreCellsR: shape.grid.coreCellsR, coreCellsZ: shape.grid.coreCellsZ },
    filledCells: shape.filled.reduce((sum, value) => sum + value, 0),
    solve: shape.result === null ? null : solveSummary(shape.result),
    error: shape.error,
    rimTop: shape.result === null ? null : rimTopRecord(harnessClassifyTerraces(shape.grid.nr, shape.grid.nz, shape.filled), shape.result.surface),
    wallSeconds: shape.wallSeconds,
  }));
  return {
    schema: V4_ROW_SCHEMA,
    label: V4_LABEL,
    claimBoundary: V4_CLAIM_BOUNDARY,
    id: row.id,
    case: row,
    kind: "timed-growth",
    arm: result === null ? row.arm : result.arm,
    conditions: result === null ? v4Conditions() : result.conditions,
    physics: result === null ? axiPhysics(v4Conditions()) : result.physics,
    outer: result === null ? row.outer : result.outer,
    grid: gridRecord(grid),
    startFilledCells: startCells,
    growth: {
      status: result === null ? "error" : result.status,
      failure: result === null ? solved.error : result.failure,
      endTimeS: result === null ? row.endTimeS : result.endTimeS,
      readoutTimesS: result === null ? row.readoutTimesS : result.readoutTimesS,
      innerBalanceFloor: result === null ? null : result.innerBalanceFloor,
      startRadiusM: result === null ? null : result.startRadiusM,
      events: records.length,
      completions: records.reduce((sum, event) => sum + event.completed.length, 0),
      heldAtOne: records.reduce((sum, event) => sum + event.heldAtOne, 0),
      newtonSteps: anyNewton ? { total: newtonTotal, largestPerSolve: newtonLargest } : null,
      innerIterations: records.reduce((sum, event) => sum + event.solve.iterations, 0),
      restarts: records.reduce((sum, event) => sum + event.solve.restarts, 0),
      largest,
      ledger: result === null ? null : { ...result.ledger },
    },
    states,
    startCheck,
    fixedShapes,
    readings,
    field,
    events: { ...events, count: records.length },
    run,
  };
}

// ---------------------------------------------------------------------------------------------
// V4 table.

/** A row record as the table reads it from below --in, with its two files as read. */
export interface V4RowInput {
  /** Where the record was read, for refusals and the consumed list. */
  readonly source: string;
  /** sha256 of the row record's own bytes. */
  readonly rowSha256: string;
  readonly row: V4RowRecord;
  readonly field: AxiRowInput["field"];
  readonly events: null | { readonly sha256: string; readonly bytes: number; readonly record: V4EventsFile };
}

export type V4RowStatus = "scored" | "not-converged" | "failed" | "refused";

export interface V4TableState {
  readonly name: string;
  readonly timeS: number;
  readonly eventIndex: number;
  readonly shape: V4ShapeProfile;
  readonly coreMargin: V4CoreMargin;
  readonly heldAtOne: number;
  readonly partialAtOne: number;
  readonly topRuns: string;
  /** The rim top at the state: the harness's, its outer cell's surface value from the harness's closure and from the solver's record. */
  readonly rimTop: null | {
    readonly width: number;
    readonly outerCell: readonly [number, number];
    readonly surfaceHarness: number;
    readonly surfaceSolver: number | null;
  };
}

export interface V4FixedShapeReading {
  readonly split: number;
  readonly cellSizeM: number;
  readonly converged: boolean;
  readonly failure: string | null;
  readonly newtonSteps: number | null;
  readonly rimTop: null | { readonly width: number; readonly widthM: number; readonly outerCell: readonly [number, number]; readonly surfaceHarness: number; readonly surfaceSolver: number | null };
  readonly uptakeHalf: number | null;
}

export interface V4ProbeAgreementRow {
  readonly id: string;
  readonly values: ReadonlyArray<{
    readonly timeS: number;
    readonly measure: "L" | "R0" | "D" | "V";
    readonly solver: number | null;
    readonly scratch: number;
    readonly relative: number | null;
    readonly equal: boolean;
    readonly source: string;
  }>;
  readonly solveForSolve: ReadonlyArray<{
    readonly file: string;
    readonly solvesExpected: number;
    readonly solvesCompared: number;
    readonly countMatches: boolean;
    readonly timesDiffer: number;
    readonly samplesCompared: number;
    readonly samplesDiffer: number;
    readonly historyCompared: number;
    readonly historyDiffer: number;
    readonly equal: boolean;
  }>;
  readonly allEqual: boolean;
  readonly largestRelative: number | null;
  /** A difference above 1e-6 relative: diagnosed before the table is read, both values reported (item 7). */
  readonly diagnose: boolean;
}

export interface V4TableRow {
  readonly id: string;
  readonly family: V4Case["family"];
  readonly role: V4Case["role"];
  readonly cellTag: string;
  readonly cellSizeM: number;
  readonly heldOut: boolean;
  readonly description: string;
  readonly status: V4RowStatus;
  readonly refusal: string | null;
  readonly failure: string | null;
  readonly source: string;
  readonly rowSha256: string;
  readonly states: readonly V4TableState[];
  readonly checks: readonly CheckResult[];
  readonly checksPassed: boolean;
  readonly solves: null | {
    readonly count: number;
    readonly completions: number;
    readonly newtonStepsTotal: number | null;
    readonly newtonStepsLargest: number | null;
    readonly innerIterations: number;
    readonly restarts: number;
    readonly largestOuterMeasure: number;
    readonly largestBalance: number;
    readonly largestUptakeErrorBound: number;
    readonly innerBalanceFloor: number | null;
    readonly heldAtOne: number;
  };
  readonly startCheck: null | {
    readonly uptakeFromZero: number;
    readonly uptakeFromConstantArm: number | null;
    readonly relativeDifference: number | null;
    readonly corner: null | { readonly cell: readonly [number, number]; readonly surfaceHarness: number; readonly surfaceSolver: number };
  };
  readonly readings: null | {
    readonly rimTop: V4RimTopWindow;
    readonly lawSwitches: V4LawSwitches;
    readonly fixedShapes: readonly V4FixedShapeReading[];
  };
  readonly probe: V4ProbeAgreementRow | null;
  /**
   * Item 3's contingency on a row that ended in newton-step-limit: whether its failed solve shows the
   * registered stall signature (its last step took zero inner iterations at m <= 1e-12, a sum balance
   * at most 1e-9 and a flux balance above it), read from the events file's Newton steps; null otherwise.
   */
  readonly stall: null | { readonly signature: boolean; readonly detail: string };
  readonly wallSeconds: number;
  readonly peakResidentKiB: number | null;
}

/** Item 3's stall signature on a solve's recorded Newton steps (V4_STEP_ORDER), with the row's inner sum floor. */
export function v4StallSignature(steps: ReadonlyArray<readonly number[]> | null, innerBalanceFloor: number | null): { readonly signature: boolean; readonly detail: string } {
  const last = steps === null ? undefined : steps[steps.length - 1];
  if (last === undefined) return { signature: false, detail: "no Newton step recorded" };
  const [outerMeasure, balance, , , sumTarget, , innerIterations, , , innerResidualSum] = last as [number, number, number, number, number, number, number, number, number, number];
  // The sum target is max(floor, 1e-3 bal) U, so U and the sum balance |sum(b_J - A_J x)| / U follow from the record.
  const floor = innerBalanceFloor ?? 1e-9;
  const uptake = sumTarget / Math.max(floor, 1e-3 * balance);
  const sumBalance = Math.abs(innerResidualSum) / uptake;
  const signature = innerIterations === 0 && outerMeasure <= 1e-12 && sumBalance <= 1e-9 && balance > 1e-9;
  return {
    signature,
    detail:
      `last of ${String(steps?.length ?? 0)} steps: inner iterations ${String(innerIterations)}, outer measure ${String(outerMeasure)}, ` +
      `sum balance ${String(sumBalance)}, flux balance ${String(balance)}: ${signature ? "the registered stall signature" : "not the registered stall signature"}`,
  };
}

export interface V4PairRecord {
  readonly family: string;
  readonly timeS: number;
  readonly measure: V4Measure;
  readonly coarse: string;
  readonly fine: string;
  readonly coarseValue: number | null;
  readonly fineValue: number | null;
  /** (fine - coarse) / fine and fine - coarse; null when a row is not scored. */
  readonly pair: number | null;
  readonly increment: number | null;
}

export interface V4OrderRecord {
  readonly family: string;
  readonly timeS: number;
  readonly measure: V4Measure;
  /** Coarse to fine. */
  readonly rows: readonly [string, string, string];
  /**
   * True on the ladder's three finest grids, the triple item 6 reports ("the increments and observed
   * orders over the three finest grids"); a coarser triple is reported beside it.
   */
  readonly threeFinest: boolean;
  readonly order: V4ObservedOrder | null;
}

export interface V4VerdictReading {
  readonly read: boolean;
  /** Why the verdict is not read: rows with a named failure, a refusal or a failed check, and the precondition. */
  readonly unreadBecause: readonly string[];
  readonly precondition: { readonly holds: boolean; readonly rows: ReadonlyArray<{ readonly id: string; readonly hollowDepthM: number | null; readonly positive: boolean }> };
  readonly clauses: ReadonlyArray<{
    readonly measure: V4Measure;
    readonly fine: number | null;
    readonly coarse: number | null;
    readonly difference: number | null;
    readonly bound: number | null;
    readonly pair: number | null;
    readonly under: boolean;
  }>;
  /** True or false when read; null when not read. */
  readonly converged: boolean | null;
  readonly g4Reading: "converged" | "not converged" | "not read";
  readonly control: {
    readonly passes: boolean;
    /** `readable`: both values present and finite; `fractionOrMore`: 5% or more, or not readable (either fails the control). */
    readonly clauses: ReadonlyArray<{
      readonly measure: V4Measure;
      readonly fine: number | null;
      readonly coarse: number | null;
      readonly pair: number | null;
      readonly readable: boolean;
      readonly fractionOrMore: boolean;
    }>;
    readonly statement: string;
  };
  readonly january: "narrows as the WP4 list states" | "as planned" | "held for the maker";
  readonly detail: string;
}

export interface V4ForecastMark extends AxiForecastMark {
  readonly clauses: number;
  readonly clausesInside: number;
}

export interface V4Table {
  readonly schema: typeof V4_TABLE_SCHEMA;
  readonly label: typeof V4_LABEL;
  readonly claimBoundary: string;
  readonly registeredRows: number;
  /** The table's own commit and tree state (main.ts reads them). */
  readonly commit: string;
  readonly clean: boolean;
  /**
   * Node versions (check 11 "runs on the pinned Node", .nvmrc): the pinned one, the table's, and the
   * distinct ones in the consumed rows' and the regression reruns' run blocks; reported, not refused.
   */
  readonly node: {
    readonly pinned: string | null;
    readonly table: string | null;
    readonly rows: readonly string[];
    readonly regression: readonly string[];
    readonly allOnPinned: boolean;
  };
  /** Every consumed record: where it was read, its sha256 and its files' digests. */
  readonly consumed: ReadonlyArray<{ readonly id: string; readonly source: string; readonly rowSha256: string; readonly fieldSha256: string; readonly eventsSha256: string; readonly commit: string }>;
  readonly rows: readonly V4TableRow[];
  readonly pairs: readonly V4PairRecord[];
  readonly orders: readonly V4OrderRecord[];
  readonly verdict: V4VerdictReading;
  readonly f9: { readonly outcome: "hit" | "miss"; readonly statement: string; readonly detail: string };
  readonly forecasts: readonly V4ForecastMark[];
  readonly agreement: { readonly rows: readonly V4ProbeAgreementRow[]; readonly allEqual: boolean; readonly diagnose: readonly string[] };
  readonly domain: { readonly row: string; readonly against: string; readonly measures: ReadonlyArray<{ readonly timeS: number; readonly measure: V4Measure; readonly row: number | null; readonly against: number | null; readonly relative: number | null }> };
  /** Item 5's readings gathered across the rows (each row's own readings are in `rows`); none decides the verdict. */
  readonly readings: V4ReadingsSummary;
  readonly regression: { readonly v1v3: RegressionReading; readonly v1b: RegressionReading };
  /** Check 9 and item 8's controls run in the suite (solver-axi/test); the exact suite run is their receipt. */
  readonly checksBySuite: readonly string[];
  readonly controlsExecutedBySuite: readonly string[];
}

export interface V4ReadingsSummary {
  /**
   * Item 5, "Fixed shape": per v4t row, the rim top's outer cell's surface value at h (the readout's
   * snapshot, recomputed with the harness's closure), h/2 and h/4, beside the start body's end-face
   * corner from check 5's solve from u = 0.
   */
  readonly fixedShape: ReadonlyArray<{
    readonly id: string;
    readonly cellSizeM: number;
    readonly sizes: ReadonlyArray<{ readonly cellSizeM: number; readonly converged: boolean; readonly width: number | null; readonly surface: number | null }>;
    readonly startCorner: null | { readonly cell: readonly [number, number]; readonly surface: number };
  }>;
  /** Item 5, "Rim top" and its outer cell: the window's time-weighted readings and the snapshots, per row. */
  readonly rimTop: ReadonlyArray<{
    readonly id: string;
    readonly window: V4RimTopWindow | null;
    readonly snapshots: ReadonlyArray<{ readonly state: string; readonly timeS: number; readonly width: number | null; readonly surfaceHarness: number | null; readonly surfaceSolver: number | null }>;
  }>;
  /** Item 5, "One-cell features", at each published state. */
  readonly oneCell: ReadonlyArray<{ readonly id: string; readonly states: ReadonlyArray<{ readonly state: string; readonly timeS: number; readonly rims: number; readonly plates: number }> }>;
  /** Item 5, "Runs": law switches between consecutive solves. */
  readonly lawSwitches: ReadonlyArray<{ readonly id: string; readonly switches: V4LawSwitches | null }>;
}

function v4ReadingsSummary(rows: readonly V4TableRow[]): V4ReadingsSummary {
  return {
    fixedShape: rows
      .filter((row) => row.family === "v4t")
      .map((row) => {
        const readout = row.states.find((state) => state.name === "readout");
        const corner = row.startCheck === null ? null : row.startCheck.corner;
        return {
          id: row.id,
          cellSizeM: row.cellSizeM,
          sizes: [
            {
              cellSizeM: row.cellSizeM,
              converged: row.status === "scored",
              width: readout?.rimTop?.width ?? null,
              surface: readout?.rimTop?.surfaceHarness ?? null,
            },
            ...(row.readings?.fixedShapes ?? []).map((shape) => ({
              cellSizeM: shape.cellSizeM,
              converged: shape.converged,
              width: shape.rimTop?.width ?? null,
              surface: shape.rimTop?.surfaceHarness ?? null,
            })),
          ],
          startCorner: corner === null ? null : { cell: corner.cell, surface: corner.surfaceHarness },
        };
      }),
    rimTop: rows.map((row) => ({
      id: row.id,
      window: row.readings?.rimTop ?? null,
      snapshots: row.states.map((state) => ({
        state: state.name,
        timeS: state.timeS,
        width: state.rimTop?.width ?? null,
        surfaceHarness: state.rimTop?.surfaceHarness ?? null,
        surfaceSolver: state.rimTop?.surfaceSolver ?? null,
      })),
    })),
    oneCell: rows.map((row) => ({
      id: row.id,
      states: row.states.map((state) => ({ state: state.name, timeS: state.timeS, rims: state.shape.oneCellRimCells, plates: state.shape.oneCellPlateCells })),
    })),
    lawSwitches: rows.map((row) => ({ id: row.id, switches: row.readings?.lawSwitches ?? null })),
  };
}

export const V4_CHECKS_BY_SUITE: readonly string[] = [
  "check 9: the import-boundary test, unchanged (solver-axi/test/import-boundary.test.ts); terrace.ts is reached from index.ts (solver-axi/test/terrace.test.ts)",
];

export const V4_SUITE_CONTROLS: readonly string[] = [
  "every terrace a top terrace (module replacement of terrace.ts's classifyTerraces) on v4t-0p4 grown to 8 s: fails checks 3 and 12, check 2 sees it",
  "a down-step read as a step (module replacement of classifyTerraces) on v4t-0p4 grown to 8 s: fails checks 3 and 12 and the down-step shape of terrace.test.ts",
  "an area factor not reset to one on top terraces (module replacement of terraceAreaFactors) on v4t-0p4 grown to 8 s: fails checks 3 and 7, check 2 sees it",
];

function v4Base(registered: V4Case): Pick<V4TableRow, "id" | "family" | "role" | "cellTag" | "cellSizeM" | "heldOut" | "description"> {
  return {
    id: registered.id,
    family: registered.family,
    role: registered.role,
    cellTag: registered.cellTag,
    cellSizeM: registered.cellSizeM,
    heldOut: registered.heldOut,
    description: registered.description,
  };
}

function v4Unscored(registered: V4Case, input: V4RowInput, status: V4RowStatus, refusal: string | null, failure: string | null): V4TableRow {
  const run = input.row?.run;
  return {
    ...v4Base(registered),
    status,
    refusal,
    failure,
    source: input.source,
    rowSha256: input.rowSha256,
    states: [],
    checks: [],
    checksPassed: false,
    solves: null,
    startCheck: null,
    readings: null,
    probe: null,
    stall: null,
    wallSeconds: Number.isFinite(run?.wallSeconds) ? run.wallSeconds : Number.NaN,
    peakResidentKiB: Number.isFinite(run?.peakResidentKiB) ? run.peakResidentKiB : null,
  };
}

/** The arrays the row's field file must hold, in order, with their lengths. */
function v4ExpectedLayout(registered: V4Case, row: V4RowRecord, grid: HarnessGrid): Array<{ readonly name: string; readonly length: number }> {
  const n = grid.nr * grid.nz;
  const layout: Array<{ readonly name: string; readonly length: number }> = [];
  const terrace = registered.arm.kind === "top-terrace";
  for (const state of row.states) {
    for (const name of ["filled", "fill", "u"]) layout.push({ name: `${state.name}.${name}`, length: n });
    for (const name of V4_OPERATOR_ARRAY_NAMES) {
      layout.push({ name: `${state.name}.${name}`, length: name === "areaR" ? (grid.nr + 1) * grid.nz : name === "areaZ" ? grid.nr : n });
    }
    if (terrace) {
      layout.push({ name: `${state.name}.class`, length: n });
      layout.push({ name: `${state.name}.law`, length: n });
    }
  }
  if (row.startCheck !== null) {
    layout.push({ name: "start.uFromZero", length: n });
    if (row.startCheck.fromConstantArm !== null) layout.push({ name: "start.uFromConstantArm", length: n });
  }
  for (const shape of row.fixedShapes) {
    const fine = shape.grid.nr * shape.grid.nz;
    layout.push({ name: `fixed${shape.split}.filled`, length: fine });
    if (shape.solve !== null) {
      for (const name of ["u", "class", "law"]) layout.push({ name: `fixed${shape.split}.${name}`, length: fine });
    }
  }
  return layout;
}

function v4CheckField(input: V4RowInput, layout: ReadonlyArray<{ readonly name: string; readonly length: number }>): void {
  const { row, field } = input;
  if (field === null) throw new Error(`refusing to assemble: ${row.id}'s field file is missing, so its checks cannot be computed`);
  if (field.sha256 !== row.field.sha256 || field.bytes !== row.field.bytes) throw new Error(`refusing to assemble: ${row.id}'s field file is not the one its row records`);
  const recorded = row.field.layout;
  if (recorded.length !== layout.length || recorded.some((entry, k) => entry.name !== layout[k]?.name || entry.length !== layout[k]?.length)) {
    throw new Error(`refusing to assemble: ${row.id}'s field layout is not the registered one`);
  }
  for (const entry of layout) {
    const array = field.arrays.get(entry.name);
    if (array === undefined || array.length !== entry.length) throw new Error(`refusing to assemble: ${row.id}'s field array ${entry.name} is missing or of the wrong length`);
  }
}

function v4Array(input: V4RowInput, name: string): Float64Array {
  const array = input.field?.arrays.get(name);
  if (array === undefined) throw new Error(`${input.row.id}: field array ${name} is missing`);
  return array;
}

/** A published 0/1 occupancy array as cells; null when it holds anything else. */
function v4Occupancy(values: Float64Array): Uint8Array | null {
  const occupancy = new Uint8Array(values.length);
  for (let p = 0; p < values.length; p++) {
    const value = values[p] as number;
    if (value === 1) occupancy[p] = 1;
    else if (value !== 0) return null;
  }
  return occupancy;
}

function v4SolverArrays(input: V4RowInput, prefix: string): SolverArrays {
  const of = (name: string): Float64Array => v4Array(input, `${prefix}.${name}`);
  return {
    volume: of("volume"),
    areaR: of("areaR"),
    areaZ: of("areaZ"),
    diag: of("diag"),
    offW: of("offW"),
    offE: of("offE"),
    offS: of("offS"),
    offN: of("offN"),
    crystalG: of("crystalG"),
    outerG: of("outerG"),
    rhs: of("rhs"),
    areaFactor: of("areaFactor"),
  };
}

/** Problems with a V4 row's identity and its own records; a reason refuses the row. */
function v4IdentityProblem(registered: V4Case, input: V4RowInput, grid: HarnessGrid): string | null {
  const row = input.row;
  if (row.schema !== V4_ROW_SCHEMA) return "schema is missing or unknown";
  if (row.label !== V4_LABEL) return "label is missing";
  if (row.id !== registered.id) return "row belongs to another id";
  if (!sameJson(row.case, registered)) return "row's case differs from the registered roster";
  if (row.kind !== "timed-growth") return "row is not a timed-growth row";
  if (!sameJson(row.arm, registered.arm)) return "the solver's arm differs from the registered one";
  if (!sameJson(row.conditions, v4Conditions())) return "conditions differ from the registered ones";
  if (!sameJson(row.physics, harnessPhysics(V4_TEMP_C, V4_PRESSURE_PA))) return "physics differ from core's";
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
  if (!sameJson(row.startFilledCells, nominalCells(registered.body, registered.grid.coreCellsR, registered.grid.coreCellsZ))) return "start cells are not the registered cylinder's";
  const growth = row.growth;
  if (growth === undefined || growth.endTimeS !== registered.endTimeS || !sameJson(growth.readoutTimesS, registered.readoutTimesS)) return "end or readout times are not the registered ones";
  if (registered.arm.kind === "top-terrace") {
    if (growth.status !== "error" && growth.innerBalanceFloor !== 1e-9 && growth.innerBalanceFloor !== 0.5e-9) return "the inner sum floor is neither V1b's 1e-9 nor the registered remedy";
  } else if (growth.innerBalanceFloor !== null) {
    return "an arm other than top-terrace records an inner sum floor";
  }
  if (growth.status === "error") return null;
  if (input.events === null) return "its events file is missing";
  if (input.events.sha256 !== row.events?.sha256 || input.events.bytes !== row.events.bytes) return "its events file is not the one its row records";
  const file = input.events.record;
  if (file.schema !== V4_EVENTS_SCHEMA || file.id !== registered.id || !sameJson(file.arm, registered.arm)) return "its events file belongs to another row";
  if (!Array.isArray(file.events) || file.events.length !== growth.events || file.events.length !== row.events.count) return "its events file does not hold the row's events";
  const readouts = row.states.filter((state) => state.name !== "final");
  const final = row.states[row.states.length - 1];
  if (final === undefined || final.name !== "final") return "the final state is missing";
  if (growth.status === "reached") {
    if (final.timeS !== registered.endTimeS) return "the final state is not at the end time";
    if (readouts.length !== registered.readoutTimesS.length || readouts.some((state, k) => state.timeS !== registered.readoutTimesS[k])) return "the readouts are not at the registered times";
  }
  if (registered.arm.kind === "top-terrace" && row.startCheck === null) return "a top-terrace row records no start check (check 5)";
  if (row.fixedShapes.length !== (growth.status === "reached" ? registered.fixedShapeSplits.length : 0) || row.fixedShapes.some((shape, k) => shape.split !== registered.fixedShapeSplits[k])) {
    return "the fixed-shape solves are not the registered splits";
  }
  return null;
}

function v4CombineChecks(check: number, parts: ReadonlyArray<{ readonly label: string; readonly result: CheckResult }>, limit: number | null): CheckResult {
  let worst = 0;
  let finite = true;
  for (const { result } of parts) {
    if (result.value === null) continue;
    if (!Number.isFinite(result.value)) finite = false;
    worst = Math.max(worst, result.value);
  }
  return {
    check,
    passed: parts.length > 0 && parts.every(({ result }) => result.passed) && finite,
    value: parts.length === 0 ? null : finite ? worst : Number.NaN,
    limit,
    detail: parts.map(({ label, result }) => `${label}: ${result.passed ? "passes" : "FAILS"} (${result.detail})`).join(" | "),
  };
}

function v4FailedCheck(check: number, detail: string): CheckResult {
  return { check, passed: false, value: null, limit: null, detail };
}

/** The value at a JSON path of a parsed record. */
function jsonAt(record: unknown, path: readonly string[]): unknown {
  let value: unknown = record;
  for (const key of path) {
    if (value === null || typeof value !== "object") return undefined;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}

/** Item 7's agreement of one row with its committed scratch records. */
function v4ProbeAgreement(
  registered: V4Case,
  states: readonly V4TableState[],
  trajectory: V4Trajectory,
  scratch: ReadonlyMap<string, unknown>,
): V4ProbeAgreementRow | null {
  if (registered.probe.length === 0 && registered.scratchRuns.length === 0) return null;
  const values: Array<V4ProbeAgreementRow["values"][number]> = [];
  for (const value of registered.probe) {
    const state = states.find((entry) => entry.timeS === value.timeS);
    const pairs: Array<readonly ["L" | "R0" | "D" | "V", number | null, number]> = [
      ["L", state === undefined ? null : state.shape.halfLengthM, value.halfLengthM],
      ["R0", state === undefined ? null : state.shape.equatorRadiusM, value.equatorRadiusM],
      ["D", state === undefined ? null : state.shape.hollowDepthM, value.hollowDepthM],
      ["V", state === undefined ? null : state.shape.volumeM3, value.volumeM3],
    ];
    for (const [measure, solver, theirs] of pairs) {
      values.push({
        timeS: value.timeS,
        measure,
        solver,
        scratch: theirs,
        relative: solver === null ? null : solver === theirs ? 0 : Math.abs(solver - theirs) / Math.abs(theirs),
        equal: solver !== null && solver === theirs,
        source: value.source,
      });
    }
  }
  const readout = states.find((state) => state.name === "readout");
  const solveForSolve = registered.scratchRuns.map((scratchRun: V4ScratchRun) => {
    const record = scratch.get(scratchRun.file) as Record<string, unknown> | undefined;
    const samples = (record?.["samples"] ?? []) as ReadonlyArray<Record<string, number>>;
    const history = (record?.["terraceHistory"] ?? []) as ReadonlyArray<{ readonly t: number; readonly top: ReadonlyArray<readonly number[]> }>;
    // A run to the end time covers every solve; a run to the readout time those up to the readout's solve.
    const solvesExpected = scratchRun.endTimeS === registered.endTimeS ? trajectory.solves.length : readout === undefined ? 0 : readout.eventIndex + 1;
    const countMatches = solvesExpected === scratchRun.solves;
    const compared = Math.min(solvesExpected, scratchRun.solves);
    let timesDiffer = 0;
    let samplesCompared = 0;
    let samplesDiffer = 0;
    for (let q = 0; q < samples.length; q++) {
      const k = q * scratchRun.sampleEvery;
      if (k >= compared) break;
      const sample = samples[q] as Record<string, number>;
      const solve = trajectory.solves[k] as V4SolveReading;
      samplesCompared++;
      if (sample["t"] !== solve.timeS) timesDiffer++;
      const [L, , D, R0, , V] = solve.measures as [number, number, number, number, number, number];
      if (sample["L"] !== L || sample["R"] !== R0 || sample["D"] !== D || sample["V"] !== V) samplesDiffer++;
    }
    let historyCompared = 0;
    let historyDiffer = 0;
    if (scratchRun.terraceHistory) {
      for (let k = 0; k < Math.min(history.length, compared); k++) {
        const entry = history[k] as { readonly t: number; readonly top: ReadonlyArray<readonly number[]> };
        const solve = trajectory.solves[k] as V4SolveReading;
        historyCompared++;
        if (entry.t !== solve.timeS) timesDiffer++;
        if (entry.top.map((run) => run.join(",")).join(";") !== solve.topRuns) historyDiffer++;
      }
    }
    const complete = samplesCompared === Math.min(samples.length, Math.ceil(compared / scratchRun.sampleEvery)) && (!scratchRun.terraceHistory || historyCompared === compared);
    return {
      file: scratchRun.file,
      solvesExpected,
      solvesCompared: compared,
      countMatches,
      timesDiffer,
      samplesCompared,
      samplesDiffer,
      historyCompared,
      historyDiffer,
      equal: countMatches && complete && timesDiffer === 0 && samplesDiffer === 0 && historyDiffer === 0,
    };
  });
  const relatives = values.map((value) => value.relative).filter((value): value is number => value !== null);
  const largestRelative = relatives.length === 0 ? null : relatives.reduce((most, value) => Math.max(most, value), 0);
  return {
    id: registered.id,
    values,
    solveForSolve,
    allEqual: values.every((value) => value.equal) && solveForSolve.every((entry) => entry.equal),
    largestRelative,
    diagnose: values.some((value) => value.relative === null || value.relative > V4_PROBE_DIAGNOSE_RELATIVE),
  };
}

/** Score one V4 row: identity, the published states, checks, item 5's readings and the probe agreement. */
export function scoreV4Row(registered: V4Case, input: V4RowInput, scratch: ReadonlyMap<string, unknown>): V4TableRow {
  const grid = harnessGrid(v4GridSpec(registered));
  const problem = v4IdentityProblem(registered, input, grid);
  if (problem !== null) return v4Unscored(registered, input, "refused", problem, null);
  const row = input.row;
  const growth = row.growth;
  if (growth.status === "error") return v4Unscored(registered, input, "failed", null, growth.failure ?? "the growth threw");
  v4CheckField(input, v4ExpectedLayout(registered, row, grid));
  const events = (input.events as NonNullable<V4RowInput["events"]>).record.events;
  const terrace = registered.arm.kind === "top-terrace";
  const physics = harnessPhysics(V4_TEMP_C, V4_PRESSURE_PA);
  const allConverged = events.every((event) => event.solve.converged);
  const stateIndices = row.states.map((state) => state.eventIndex);
  const trajectory = v4Trajectory(grid, row.startFilledCells, events, stateIndices);
  if (trajectory.problem !== null) return v4Unscored(registered, input, "refused", trajectory.problem, null);
  if (trajectory.measures.disagreeing > 0) {
    return v4Unscored(registered, input, "refused", `the events file's measures do not follow from its fills and completions (${trajectory.measures.first ?? ""})`, null);
  }

  // The published states, read from the field file.
  interface StateInput {
    readonly record: V4StateRecord;
    readonly occupancy: Uint8Array;
    readonly fill: Float64Array;
    readonly u: Float64Array;
    readonly copy: HarnessOperator | HarnessTopTerraceOperator;
    readonly solver: SolverArrays;
    readonly classification: HarnessTerraceClassification;
  }
  const stateInputs: StateInput[] = [];
  for (const record of row.states) {
    const occupancy = v4Occupancy(v4Array(input, `${record.name}.filled`));
    if (occupancy === null) return v4Unscored(registered, input, "refused", `${record.name}: the published filled cells are not 0/1`, null);
    const rebuilt = record.name === "final" && growth.status === "reached" ? trajectory.finalOccupancy : trajectory.occupancyAt.get(record.eventIndex);
    if (rebuilt === undefined || !occupancy.every((value, p) => value === rebuilt[p])) {
      return v4Unscored(registered, input, "refused", `${record.name}: the published crystal is not the start cells plus the recorded completions`, null);
    }
    const u = v4Array(input, `${record.name}.u`);
    stateInputs.push({
      record,
      occupancy,
      fill: v4Array(input, `${record.name}.fill`),
      u,
      copy: v4ArmCopy(registered, grid, occupancy, u),
      solver: v4SolverArrays(input, record.name),
      classification: harnessClassifyTerraces(grid.nr, grid.nz, occupancy),
    });
  }
  const states: V4TableState[] = stateInputs.map(({ record, occupancy, fill, u, copy, classification }) => {
    const shape = v4ShapeProfile(grid, occupancy, fill);
    const rim = harnessRimTop(classification);
    const event = events[record.eventIndex];
    const surface = v4CopySurface(registered, copy, u, registered.cellSizeM);
    let partialAtOne = 0;
    for (const f of fill) if (f >= 1 - 1e-12) partialAtOne++;
    return {
      name: record.name,
      timeS: record.timeS,
      eventIndex: record.eventIndex,
      shape,
      coreMargin: v4CoreMargin(grid, occupancy, fill),
      heldAtOne: record.heldAtOne,
      partialAtOne,
      topRuns: harnessTopRunCodes(classification)
        .map((run) => run.join(","))
        .join(";"),
      rimTop:
        rim === null
          ? null
          : {
              width: rim.last - rim.first + 1,
              outerCell: [rim.last, rim.line],
              surfaceHarness: surface[rim.last + grid.nr * rim.line] as number,
              surfaceSolver: event?.rimTop !== null && event?.rimTop?.[0] === rim.last && event.rimTop[1] === rim.line ? event.rimTop[2] : null,
            },
    };
  });
  // The row record's readout measures follow from the published state (Rule 9).
  for (const [k, state] of states.entries()) {
    if (!sameJson(state.shape, row.states[k]?.shape)) {
      return v4Unscored(registered, input, "refused", `${state.name}: the recorded measures do not follow from the published state`, null);
    }
  }

  const ledgerEvents: TimedLedgerEvent[] = events.map((event) => ({
    index: event.index,
    timeS: event.timeS,
    stepS: event.stepS,
    uptakeHalf: event.solve.uptakeHalf,
    converged: event.solve.converged,
    end: event.end,
    completed: event.completed,
    fills: event.fills,
  }));

  // Start fields (check 5) and fixed-shape solves (item 5) of top-terrace rows.
  const startOccupancy = harnessOccupancy(grid, row.startFilledCells);
  const startCopies: Array<{ readonly label: string; readonly u: Float64Array; readonly copy: HarnessTopTerraceOperator; readonly reported: V4SolveSummary }> = [];
  if (terrace && row.startCheck !== null) {
    const fromZero = v4Array(input, "start.uFromZero");
    startCopies.push({
      label: "start from u = 0",
      u: fromZero,
      copy: harnessTopTerraceOperator(grid, startOccupancy, physics, registered.outer, V4_SIGMA_INFINITY, { tempC: V4_TEMP_C, u: fromZero }),
      reported: row.startCheck.fromZero,
    });
    if (row.startCheck.fromConstantArm !== null) {
      const second = v4Array(input, "start.uFromConstantArm");
      startCopies.push({
        label: "start from the constant arm at coefficient one",
        u: second,
        copy: harnessTopTerraceOperator(grid, startOccupancy, physics, registered.outer, V4_SIGMA_INFINITY, { tempC: V4_TEMP_C, u: second }),
        reported: row.startCheck.fromConstantArm,
      });
    }
  }
  const fixedInputs: Array<{ readonly record: V4FixedShapeRecord; readonly grid: HarnessGrid; readonly occupancy: Uint8Array; readonly u: Float64Array | null; readonly copy: HarnessTopTerraceOperator | null }> = [];
  for (const record of row.fixedShapes) {
    const fineGrid = harnessGrid(v4GridSpec(registered, record.split));
    const occupancy = v4Occupancy(v4Array(input, `fixed${record.split}.filled`));
    const readout = stateInputs.find((state) => state.record.name === "readout");
    const expected = readout === undefined ? null : v4SplitOccupancy(readout.occupancy, grid.nr, grid.nz, fineGrid.nr, fineGrid.nz, record.split);
    if (occupancy === null || expected === null || !occupancy.every((value, p) => value === expected[p])) {
      return v4Unscored(registered, input, "refused", `fixed shape ${record.split}: its cells are not the readout crystal's split ${record.split} x ${record.split}`, null);
    }
    const u = record.solve === null ? null : v4Array(input, `fixed${record.split}.u`);
    fixedInputs.push({
      record,
      grid: fineGrid,
      occupancy,
      u,
      copy: u === null ? null : harnessTopTerraceOperator(fineGrid, occupancy, physics, registered.outer, V4_SIGMA_INFINITY, { tempC: V4_TEMP_C, u }),
    });
  }

  const checks: CheckResult[] = [];
  for (const check of registered.checks) {
    switch (check) {
      case 1:
        checks.push(v4CombineChecks(1, stateInputs.map((state) => ({ label: state.record.name, result: check1Geometry(grid, { re: row.grid.re, ze: row.grid.ze }, state.solver, state.copy) })), stateInputs[0] === undefined ? null : 1e-12));
        break;
      case 2:
        checks.push(v4CombineChecks(2, stateInputs.map((state) => ({ label: state.record.name, result: check2Matrix(grid, state.occupancy, state.solver, state.copy) })), 1e-12));
        break;
      case 3: {
        // Every solve's own record (V1b check 3's reading, item 8: "Every other solve is tested from
        // its record in the events file"): reported converged, its measure within the arm's limit,
        // the balance within 1e-9 and a finite one-norm bound.
        const measureLimit = registered.arm.kind === "constant" ? SCALED_RESIDUAL_LIMIT : V1B_OUTER_LIMIT;
        let recordFailures = 0;
        const recordProblems: string[] = [];
        for (const event of events) {
          const solve = event.solve;
          const holds = solve.converged === true && solve.relativeScaledResidual <= measureLimit && solve.balance <= BALANCE_LIMIT && Number.isFinite(solve.uptakeErrorBound) && solve.uptakeErrorBound >= 0;
          if (holds) continue;
          recordFailures++;
          if (recordProblems.length < 5) {
            recordProblems.push(`solve ${event.index}: reported converged ${String(solve.converged)}, measure ${String(solve.relativeScaledResidual)}, balance ${String(solve.balance)}`);
          }
        }
        const parts: Array<{ readonly label: string; readonly result: CheckResult }> = [];
        for (const state of stateInputs) {
          const event = events[state.record.eventIndex] as V4EventRecord;
          const reported = { start: state.record.name, converged: event.solve.converged, uptakeHalf: event.solve.uptakeHalf };
          parts.push({
            label: state.record.name,
            result:
              registered.arm.kind === "constant"
                ? check3Convergence(state.copy, [{ reported, u: state.u }])
                : check3FacetConvergence([{ reported, u: state.u, copy: state.copy }]),
          });
        }
        for (const start of startCopies) {
          parts.push({ label: start.label, result: check3FacetConvergence([{ reported: { start: start.label, converged: start.reported.converged, uptakeHalf: start.reported.uptakeHalf }, u: start.u, copy: start.copy }]) });
        }
        for (const fixed of fixedInputs) {
          if (fixed.copy === null || fixed.u === null || fixed.record.solve === null || !fixed.record.solve.converged) continue;
          parts.push({
            label: `fixed shape ${fixed.record.split}`,
            result: check3FacetConvergence([{ reported: { start: `fixed shape ${fixed.record.split}`, converged: true, uptakeHalf: fixed.record.solve.uptakeHalf }, u: fixed.u, copy: fixed.copy }]),
          });
        }
        const combined = v4CombineChecks(3, parts, measureLimit);
        checks.push({
          ...combined,
          passed: combined.passed && recordFailures === 0,
          detail:
            `${combined.detail} | every solve's record tested (${events.length} solves: reported converged, measure <= ${String(measureLimit)}, balance <= ${String(BALANCE_LIMIT)}, ` +
            `finite uptake error bound): ${recordFailures === 0 ? "all hold" : `${recordFailures} FAIL (${recordProblems.join("; ")})`}`,
        });
        break;
      }
      case 5: {
        const [zero, second] = startCopies;
        checks.push(
          zero === undefined || second === undefined
            ? v4FailedCheck(5, "the start body's second start (the constant arm at coefficient one) did not converge or is missing")
            : check5FacetStarts({ copy: zero.copy, u: zero.u }, { copy: second.copy, u: second.u }),
        );
        break;
      }
      case 7:
        checks.push(
          v4CombineChecks(
            7,
            stateInputs.map((state) => ({
              label: state.record.name,
              result: terrace ? check7TopTerraceAreaFactor(state.copy as HarnessTopTerraceOperator, state.solver.areaFactor) : check7AreaFactor(state.copy, state.solver.areaFactor, false),
            })),
            1e-12,
          ),
        );
        break;
      case 8: {
        const parts = stateInputs.map((state) => {
          const ledgerState: TimedLedgerState = {
            label: state.record.name,
            timeS: state.record.timeS,
            eventIndex: state.record.eventIndex,
            occupancy: state.occupancy,
            fill: state.fill,
            crystalFaces: state.copy.crystalFaces,
          };
          return { state: ledgerState, ledger: harnessTimedLedger(state.copy.volume, grid.nr, row.startFilledCells, ledgerState, ledgerEvents, physics.cIcePerM3) };
        });
        checks.push(check8TimedGrowth(parts, ledgerEvents, registered.endTimeS));
        break;
      }
      case 12: {
        const agreements = stateInputs.map((state) => ({
          label: state.record.name,
          agreement: harnessClassAgreement(state.classification, v4Array(input, `${state.record.name}.class`), v4Array(input, `${state.record.name}.law`)),
        }));
        for (const fixed of fixedInputs) {
          if (fixed.u === null) continue;
          agreements.push({
            label: `fixed shape ${fixed.record.split}`,
            agreement: harnessClassAgreement(
              harnessClassifyTerraces(fixed.grid.nr, fixed.grid.nz, fixed.occupancy),
              v4Array(input, `fixed${fixed.record.split}.class`),
              v4Array(input, `fixed${fixed.record.split}.law`),
            ),
          });
        }
        checks.push(check12Terraces(agreements, trajectory.runs));
        break;
      }
      case 13: {
        const final = stateInputs.find((state) => state.record.name === "final");
        checks.push(
          final === undefined ? v4FailedCheck(13, "no final state") : check13CoreMargin(v4CoreMargin(grid, final.occupancy, final.fill), registered.coreMarginM, grid.cellSizeM),
        );
        break;
      }
      default:
        throw new Error(`refusing to assemble: ${registered.id} names check ${String(check)}, which a V4 row cannot compute`);
    }
  }
  finiteChecks(registered.id, checks);
  const checksPassed = checks.length === registered.checks.length && checks.every((entry) => entry.passed);
  const status: V4RowStatus = growth.status === "reached" && allConverged ? "scored" : "not-converged";

  let startCheck: V4TableRow["startCheck"] = null;
  if (startCopies.length > 0 && row.startCheck !== null) {
    const zero = startCopies[0] as (typeof startCopies)[number];
    const uptakeFromZero = harnessFluxTotals(zero.copy, zero.u).uptake;
    const second = startCopies[1];
    const uptakeFromConstantArm = second === undefined ? null : harnessFluxTotals(second.copy, second.u).uptake;
    const rim = harnessRimTop(zero.copy.classification);
    startCheck = {
      uptakeFromZero,
      uptakeFromConstantArm,
      relativeDifference: uptakeFromConstantArm === null ? null : Math.abs(uptakeFromConstantArm / uptakeFromZero - 1),
      corner:
        rim === null || row.startCheck.corner === null
          ? null
          : { cell: [rim.last, rim.line], surfaceHarness: zero.copy.surface[rim.last + grid.nr * rim.line] as number, surfaceSolver: row.startCheck.corner.surface },
    };
  }
  const fixedShapes: V4FixedShapeReading[] = fixedInputs.map((fixed) => {
    const rim = fixed.copy === null ? null : harnessRimTop(fixed.copy.classification);
    const solve = fixed.record.solve;
    return {
      split: fixed.record.split,
      cellSizeM: fixed.grid.cellSizeM,
      converged: solve !== null && solve.converged,
      failure: solve === null ? fixed.record.error : solve.failure,
      newtonSteps: solve === null ? null : solve.newtonSteps,
      rimTop:
        rim === null || fixed.copy === null
          ? null
          : {
              width: rim.last - rim.first + 1,
              widthM: (rim.last - rim.first + 1) * fixed.grid.cellSizeM,
              outerCell: [rim.last, rim.line],
              surfaceHarness: fixed.copy.surface[rim.last + fixed.grid.nr * rim.line] as number,
              surfaceSolver:
                fixed.record.rimTop !== null && fixed.record.rimTop.outerCell[0] === rim.last && fixed.record.rimTop.outerCell[1] === rim.line ? fixed.record.rimTop.surface : null,
            },
      uptakeHalf: solve === null ? null : solve.uptakeHalf,
    };
  });
  const newtonEvents = events.filter((event) => event.solve.newton !== null);
  const largest = { outerMeasure: 0, balance: 0, uptakeErrorBound: 0 };
  for (const event of events) {
    if (!event.solve.converged) continue;
    largest.outerMeasure = Math.max(largest.outerMeasure, event.solve.relativeScaledResidual);
    largest.balance = Math.max(largest.balance, event.solve.balance);
    largest.uptakeErrorBound = Math.max(largest.uptakeErrorBound, event.solve.uptakeErrorBound);
  }
  return {
    ...v4Base(registered),
    status,
    refusal: null,
    failure: growth.failure,
    source: input.source,
    rowSha256: input.rowSha256,
    states,
    checks,
    checksPassed,
    solves: {
      count: events.length,
      completions: events.reduce((sum, event) => sum + event.completed.length, 0),
      newtonStepsTotal: newtonEvents.length === 0 ? null : newtonEvents.reduce((sum, event) => sum + (event.solve.newton?.steps ?? 0), 0),
      newtonStepsLargest: newtonEvents.length === 0 ? null : newtonEvents.reduce((most, event) => Math.max(most, event.solve.newton?.steps ?? 0), 0),
      innerIterations: events.reduce((sum, event) => sum + event.solve.iterations, 0),
      restarts: events.reduce((sum, event) => sum + event.solve.restarts, 0),
      largestOuterMeasure: largest.outerMeasure,
      largestBalance: largest.balance,
      largestUptakeErrorBound: largest.uptakeErrorBound,
      innerBalanceFloor: growth.innerBalanceFloor,
      heldAtOne: events.reduce((sum, event) => sum + event.heldAtOne, 0),
    },
    startCheck,
    readings: { rimTop: v4RimWindow(registered, trajectory), lawSwitches: trajectory.lawSwitches, fixedShapes },
    probe: v4ProbeAgreement(registered, states, trajectory, scratch),
    stall: growth.failure === "newton-step-limit" ? v4StallSignature(events[events.length - 1]?.newtonSteps ?? null, growth.innerBalanceFloor) : null,
    wallSeconds: row.run.wallSeconds,
    peakResidentKiB: Number.isFinite(row.run.peakResidentKiB) ? row.run.peakResidentKiB : null,
  };
}

/** A state's measure on a scored row; null when the row is not scored or has no state at that time. */
function v4MeasureAt(rows: ReadonlyMap<string, V4TableRow>, id: string, timeS: number, measure: V4Measure): number | null {
  const row = rows.get(id);
  if (row === undefined || row.status !== "scored") return null;
  const state = row.states.find((entry) => entry.timeS === timeS);
  return state === undefined ? null : v4MeasureValue(state.shape, measure);
}

/** The roster's arms and their rows coarse to fine (families with more than one grid). */
function v4Ladders(roster: V4Roster): Array<{ readonly family: string; readonly ids: readonly string[] }> {
  const families = [...new Set(roster.cases.map((row) => row.family))];
  return families
    .map((family) => ({
      family,
      ids: roster.cases
        .filter((row) => row.family === family)
        .sort((left, right) => right.cellSizeM - left.cellSizeM)
        .map((row) => row.id),
    }))
    .filter((ladder) => ladder.ids.length > 1);
}

/** Item 6, "Reported, not deciding": every pair of consecutive grids per arm, time and measure, and the observed orders. */
export function v4PairsAndOrders(rows: ReadonlyMap<string, V4TableRow>, roster: V4Roster): { readonly pairs: V4PairRecord[]; readonly orders: V4OrderRecord[] } {
  const pairs: V4PairRecord[] = [];
  const orders: V4OrderRecord[] = [];
  const times = [...new Set(roster.cases.flatMap((row) => [...row.readoutTimesS, row.endTimeS]))].sort((left, right) => left - right);
  for (const { family, ids } of v4Ladders(roster)) {
    for (const timeS of times) {
      for (const measure of V4_PAIR_MEASURES) {
        for (let k = 1; k < ids.length; k++) {
          const coarse = ids[k - 1] as string;
          const fine = ids[k] as string;
          const coarseValue = v4MeasureAt(rows, coarse, timeS, measure);
          const fineValue = v4MeasureAt(rows, fine, timeS, measure);
          const both = coarseValue !== null && fineValue !== null;
          pairs.push({
            family,
            timeS,
            measure,
            coarse,
            fine,
            coarseValue,
            fineValue,
            pair: both ? v4Pair(fineValue, coarseValue) : null,
            increment: both ? v4Increment(fineValue, coarseValue) : null,
          });
        }
        for (let k = 2; k < ids.length; k++) {
          const triple = [ids[k - 2], ids[k - 1], ids[k]] as [string, string, string];
          const values = triple.map((id) => v4MeasureAt(rows, id, timeS, measure));
          orders.push({
            family,
            timeS,
            measure,
            rows: triple,
            threeFinest: k === ids.length - 1,
            order: values.every((value) => value !== null) ? v4ObservedOrder(values[0] as number, values[1] as number, values[2] as number) : null,
          });
        }
      }
    }
  }
  return { pairs, orders };
}

/** Item 6: the precondition, the verdict, the control, G4's reading in every branch, and January. */
export function v4Verdict(rows: ReadonlyMap<string, V4TableRow>, roster: V4Roster): V4VerdictReading {
  const rule = roster.verdict;
  const endTime = (id: string): number => roster.cases.find((row) => row.id === id)?.endTimeS ?? Number.NaN;
  const unread: string[] = [];
  for (const registered of roster.cases) {
    const row = rows.get(registered.id);
    if (row === undefined) unread.push(`${registered.id} is missing`);
    else if (row.status === "refused") unread.push(`${registered.id} is refused (${row.refusal ?? ""})`);
    else if (row.status === "failed" || row.status === "not-converged") unread.push(`${registered.id} has a named failure (${row.failure ?? row.status})`);
    else if (!row.checksPassed) unread.push(`${registered.id} fails check(s) ${row.checks.filter((check) => !check.passed).map((check) => check.check).join(", ")}`);
  }
  const preconditionRows = rule.preconditionRows.map((id) => {
    const depth = v4MeasureAt(rows, id, endTime(id), "D");
    return { id, hollowDepthM: depth, positive: depth !== null && depth > 0 };
  });
  const preconditionHolds = preconditionRows.every((entry) => entry.positive);
  if (!preconditionHolds) unread.push(`the precondition fails: D at the end time is not positive on ${preconditionRows.filter((entry) => !entry.positive).map((entry) => entry.id).join(" and ")}`);
  const fineTime = endTime(rule.fine);
  const clauses = rule.measures.map((measure) => {
    const fine = v4MeasureAt(rows, rule.fine, fineTime, measure);
    const coarse = v4MeasureAt(rows, rule.coarse, fineTime, measure);
    const both = fine !== null && coarse !== null;
    return {
      measure,
      fine,
      coarse,
      difference: both ? Math.abs(fine - coarse) : null,
      bound: fine === null ? null : rule.fraction * Math.abs(fine),
      pair: both ? v4Pair(fine, coarse) : null,
      under: both && v4DiffersUnder(fine, coarse, rule.fraction),
    };
  });
  const read = unread.length === 0;
  const converged = read ? clauses.every((clause) => clause.under) : null;
  const controlTime = endTime(rule.control.fine);
  const controlClauses = rule.control.measures.map((measure) => {
    const fine = v4MeasureAt(rows, rule.control.fine, controlTime, measure);
    const coarse = v4MeasureAt(rows, rule.control.coarse, controlTime, measure);
    const both = fine !== null && coarse !== null;
    // A value that is missing or not finite cannot be read, and a control measure that cannot be read fails the control.
    const readable = both && Number.isFinite(fine) && Number.isFinite(coarse);
    return { measure, fine, coarse, pair: both ? v4Pair(fine, coarse) : null, readable, fractionOrMore: !readable || v4DiffersAtLeast(fine, coarse, rule.control.fraction) };
  });
  const controlPasses = controlClauses.every((clause) => !clause.fractionOrMore);
  const g4Reading: V4VerdictReading["g4Reading"] = !read ? "not read" : converged ? "converged" : "not converged";
  const january: V4VerdictReading["january"] =
    !read || !controlPasses ? "held for the maker" : converged ? "as planned" : "narrows as the WP4 list states";
  return {
    read,
    unreadBecause: unread,
    precondition: { holds: preconditionHolds, rows: preconditionRows },
    clauses,
    converged,
    g4Reading,
    control: {
      passes: controlPasses,
      clauses: controlClauses,
      statement: controlPasses
        ? `each of the control's ${rule.control.measures.join(", ")} differs by under ${String(100 * rule.control.fraction)}% between ${rule.control.coarse} and ${rule.control.fine}`
        : "the V4 verdict cannot be laid on the facet rule: a control measure differs by 5% or more between the two finest grids, or cannot be read",
    },
    january,
    detail:
      (read ? `read: ${converged ? "converged" : "not converged"}` : `not read (${unread.join("; ")})`) +
      `; control ${controlPasses ? "passes" : "fails"}; G4's V4 reading "${g4Reading}"; January ${january}`,
  };
}

/** F9 (the plan's marking rule): a hit when D's pair is under 5% between the two finest and 5% or more between the next two. */
export function v4MarkF9(rows: ReadonlyMap<string, V4TableRow>, roster: V4Roster): V4Table["f9"] {
  const rule = roster.f9;
  const timeOf = (id: string): number => roster.cases.find((row) => row.id === id)?.endTimeS ?? Number.NaN;
  const fine = v4MeasureAt(rows, rule.fine, timeOf(rule.fine), rule.measure);
  const middle = v4MeasureAt(rows, rule.middle, timeOf(rule.middle), rule.measure);
  const coarse = v4MeasureAt(rows, rule.coarse, timeOf(rule.coarse), rule.measure);
  const counted = fine !== null && middle !== null && coarse !== null;
  const finestUnder = counted && v4DiffersUnder(fine, middle, rule.fraction);
  const nextAtLeast = counted && v4DiffersAtLeast(middle, coarse, rule.fraction);
  return {
    outcome: finestUnder && nextAtLeast ? "hit" : "miss",
    statement: rule.statement,
    detail: counted
      ? `D pair ${rule.middle} -> ${rule.fine} ${String(v4Pair(fine, middle))} (under ${String(rule.fraction)}: ${String(finestUnder)}); ` +
        `${rule.coarse} -> ${rule.middle} ${String(v4Pair(middle, coarse))} (${String(rule.fraction)} or more: ${String(nextAtLeast)})`
      : "a named row is not scored (a row counts only when every solve it reports converged): miss",
  };
}

const V4_FORECAST_READING =
  "a forecast hits only when every clause holds on every row it names, counting a row only when every solve it reports converged " +
  "(and it is not refused); ranges inclusive, \"under\" strict, \"or more\" inclusive, \"within\" inclusive; values unrounded, read at the end time except F44's";

/** Item 7's forecasts, marked by the plan's rules (F39-F45). */
export function v4MarkForecast(forecast: V4Forecast, rows: ReadonlyMap<string, V4TableRow>, roster: V4Roster): V4ForecastMark {
  const rule = forecast.rule;
  const timeOf = (id: string): number => roster.cases.find((row) => row.id === id)?.endTimeS ?? Number.NaN;
  const at = (id: string, measure: V4Measure): number | null => v4MeasureAt(rows, id, timeOf(id), measure);
  const mark = (clauses: number, inside: number, detail: string): V4ForecastMark => ({
    id: forecast.id,
    statement: forecast.statement,
    outcome: inside === clauses ? "hit" : "miss",
    reading: V4_FORECAST_READING,
    detail: `${inside} of ${clauses} clause(s) inside: ${detail}`,
    clauses,
    clausesInside: inside,
  });
  const show = (value: number | null): string => (value === null ? "not counted" : String(value));
  switch (rule.kind) {
    case "pair-at-least": {
      const fine = at(rule.fine, rule.measure);
      const coarse = at(rule.coarse, rule.measure);
      const inside = fine !== null && coarse !== null && v4DiffersAtLeast(fine, coarse, rule.fraction) ? 1 : 0;
      return mark(1, inside, `${rule.measure} pair ${fine === null || coarse === null ? "not counted" : String(v4Pair(fine, coarse))}`);
    }
    case "ranges": {
      const parts = rule.ranges.map(({ measure, low, high }) => {
        const value = at(rule.row, measure);
        return { inside: value !== null && value >= low && value <= high, text: `${measure} ${show(value)} in [${String(low)}, ${String(high)}]` };
      });
      return mark(parts.length, parts.filter((part) => part.inside).length, parts.map((part) => part.text).join("; "));
    }
    case "pairs-under": {
      const parts = rule.clauses.map(({ measure, fraction }) => {
        const fine = at(rule.fine, measure);
        const coarse = at(rule.coarse, measure);
        const both = fine !== null && coarse !== null;
        return { inside: both && v4DiffersUnder(fine, coarse, fraction), text: `${measure} pair ${both ? String(v4Pair(fine, coarse)) : "not counted"} under ${String(fraction)}` };
      });
      return mark(parts.length, parts.filter((part) => part.inside).length, parts.map((part) => part.text).join("; "));
    }
    case "relative-within": {
      const parts = rule.clauses.map(({ measure, fraction }) => {
        const value = at(rule.row, measure);
        const against = at(rule.against, measure);
        const relative = value === null || against === null ? null : Math.abs((value - against) / against);
        return { inside: relative !== null && relative <= fraction, text: `${measure} |(row - against)/against| ${show(relative)} within ${String(fraction)}` };
      });
      return mark(parts.length, parts.filter((part) => part.inside).length, parts.map((part) => part.text).join("; "));
    }
    case "rim-width": {
      const row = rows.get(rule.row);
      const counted = row !== undefined && row.status === "scored" && row.readings !== null;
      const width = counted ? row.readings.rimTop.widthMean : null;
      const windowMatches = counted && row.readings.rimTop.fromS === rule.fromS && row.readings.rimTop.toS === rule.toS;
      const inside = windowMatches && width !== null && width >= rule.low && width <= rule.high ? 1 : 0;
      return mark(1, inside, `time-weighted width ${show(width)} cells over ${String(rule.fromS)} to ${String(rule.toS)} s (a row with no rim top in that time misses)`);
    }
    case "wall-time": {
      let total = 0;
      const parts = roster.cases.map((registered) => {
        const row = rows.get(registered.id);
        const counted = row !== undefined && row.status === "scored" && Number.isFinite(row.wallSeconds);
        if (counted) total += row.wallSeconds;
        return { inside: counted && row.wallSeconds < rule.perRowSeconds, text: `${registered.id} ${counted ? `${row.wallSeconds.toFixed(1)} s` : "not counted"}` };
      });
      const everyCounted = roster.cases.every((registered) => rows.get(registered.id)?.status === "scored");
      const totalInside = everyCounted && total < rule.totalSeconds;
      return mark(
        parts.length + 1,
        parts.filter((part) => part.inside).length + (totalInside ? 1 : 0),
        `${parts.map((part) => part.text).join("; ")}; sum ${total.toFixed(1)} s (${(total / 3600).toFixed(3)} core-hours) under ${String(rule.totalSeconds)} s: ${String(totalInside)}`,
      );
    }
  }
}

/** The table's refusals of its input (item 10): duplicates, unknown and missing ids, unclean trees, mixed commits. */
export function v4InputProblems(inputs: readonly V4RowInput[], roster: V4Roster): string[] {
  const problems: string[] = [];
  const registered = new Set(roster.cases.map((row) => row.id));
  const byId = new Map<string, V4RowInput[]>();
  for (const input of inputs) {
    const id = String(input.row?.id);
    const list = byId.get(id) ?? [];
    list.push(input);
    byId.set(id, list);
  }
  for (const [id, list] of byId) {
    if (!registered.has(id)) problems.push(`${id} is not a registered V4 row (${list.map((input) => input.source).join(", ")})`);
    else if (list.length > 1) problems.push(`${id} appears ${list.length} times (${list.map((input) => input.source).join(", ")})`);
  }
  const missing = roster.cases.filter((row) => !byId.has(row.id)).map((row) => row.id);
  if (missing.length > 0) problems.push(`${missing.length} registered row(s) missing (${missing.join(", ")})`);
  const unclean = inputs.filter((input) => input.row?.run?.clean !== true).map((input) => String(input.row?.id));
  if (unclean.length > 0) problems.push(`row(s) whose run block names a tree that was not clean (${unclean.join(", ")})`);
  const commits = new Map<string, string[]>();
  for (const input of inputs) {
    const commit = String(input.row?.run?.commit);
    commits.set(commit, [...(commits.get(commit) ?? []), String(input.row?.id)]);
  }
  if (commits.size > 1) {
    problems.push(`rows ran at different commits (${[...commits].map(([commit, ids]) => `${commit}: ${ids.join(", ")}`).join("; ")})`);
  }
  return problems;
}

/** The scratch side's consistency with the roster: every probe constant equals its committed record, and every scratch run is the one registered. */
export function v4ScratchProblems(scratch: ReadonlyMap<string, unknown>, roster: V4Roster): string[] {
  const problems: string[] = [];
  for (const row of roster.cases) {
    for (const value of row.probe) {
      const record = scratch.get(value.file);
      if (record === undefined) {
        problems.push(`${row.id}: the committed record ${value.file} was not read`);
        continue;
      }
      const shape = jsonAt(record, value.path) as Record<string, unknown> | undefined;
      for (const key of ["halfLengthM", "equatorRadiusM", "hollowDepthM", "volumeM3"] as const) {
        if (shape?.[key] !== value[key]) problems.push(`${row.id} at ${String(value.timeS)} s: the roster's ${key} ${String(value[key])} is not ${value.source}'s ${String(shape?.[key])}`);
      }
    }
    for (const run of row.scratchRuns) {
      const record = scratch.get(run.file) as Record<string, unknown> | undefined;
      if (record === undefined) {
        problems.push(`${row.id}: the committed record ${run.file} was not read`);
        continue;
      }
      const samples = record["samples"];
      const history = record["terraceHistory"];
      if (
        record["solves"] !== run.solves ||
        jsonAt(record, ["options", "sampleEvery"]) !== run.sampleEvery ||
        jsonAt(record, ["options", "tEndS"]) !== run.endTimeS ||
        !Array.isArray(samples) ||
        samples.length !== run.samples ||
        Array.isArray(history) !== run.terraceHistory ||
        (run.terraceHistory && (history as unknown[]).length !== run.solves)
      ) {
        problems.push(`${row.id}: ${run.file} is not the registered scratch run (solves, sampling, end time or history)`);
      }
    }
  }
  return problems;
}

/** The files of the committed scratch records the table reads (probe and extension). */
export function v4ScratchFiles(roster: V4Roster = V4_ROSTER): string[] {
  return [...new Set(roster.cases.flatMap((row) => [...row.probe.map((value) => value.file), ...row.scratchRuns.map((run) => run.file)]))].sort();
}

/**
 * The V4 table (item 10). `inputs` are every row record below --in with its two files as read;
 * `regression` check 11's two inputs (V1-V3 and V1b); `scratch` the committed probe and extension
 * records by repository path; `own` the table's own commit and tree state. A unit test may pass a
 * synthetic roster; the command line has no option to change it.
 */
export function assembleV4Table(
  inputs: readonly V4RowInput[],
  regression: null | { readonly v1v3: RegressionInput; readonly v1b: RegressionInput },
  scratch: ReadonlyMap<string, unknown>,
  own: {
    readonly commit: string;
    readonly clean: boolean;
    readonly node?: string;
    /** .nvmrc's version, as written there. */
    readonly pinnedNode?: string;
    /** The distinct Node versions in the regression reruns' run blocks. */
    readonly regressionNodes?: readonly string[];
  },
  roster: V4Roster = V4_ROSTER,
): V4Table {
  const problems = v4InputProblems(inputs, roster);
  if (regression === null) problems.push("the regression comparison (check 11) is missing");
  if (problems.length > 0) throw new Error(`refusing to assemble the V4 table: ${problems.join("; ")}`);
  const v1v3 = check11Regression(
    AXI_CASES.map((row) => row.id),
    (regression as NonNullable<typeof regression>).v1v3,
  );
  const v1b = check11Regression(
    V1B_CASES.map((row) => row.id),
    (regression as NonNullable<typeof regression>).v1b,
  );
  if (!v1v3.passed || !v1b.passed) {
    throw new Error(
      `refusing to assemble the V4 table: check 11 does not hold (${v1v3.equal} of ${v1v3.registeredRows} V1-V3 and ${v1b.equal} of ${v1b.registeredRows} ` +
        `V1b rows reproduce their committed fields): ${[...v1v3.problems, ...v1b.problems].slice(0, 5).join("; ")}`,
    );
  }
  const scratchProblems = v4ScratchProblems(scratch, roster);
  if (scratchProblems.length > 0) throw new Error(`refusing to assemble the V4 table: ${scratchProblems.slice(0, 5).join("; ")}`);

  const scored = roster.cases.map((registered) => scoreV4Row(registered, inputs.find((input) => input.row.id === registered.id) as V4RowInput, scratch));
  const byId = new Map(scored.map((row) => [row.id, row]));
  const { pairs, orders } = v4PairsAndOrders(byId, roster);
  const agreementRows = scored.map((row) => row.probe).filter((row): row is V4ProbeAgreementRow => row !== null);
  const domainRow = roster.cases.find((row) => row.id === roster.verdict.domain.row);
  const domainTimes = domainRow === undefined ? [] : [...domainRow.readoutTimesS, domainRow.endTimeS];
  const domainMeasures = domainTimes.flatMap((timeS) =>
    (["L", "R0", "D", "V", "Rmax", "H0"] as const).map((measure) => {
      const value = v4MeasureAt(byId, roster.verdict.domain.row, timeS, measure);
      const against = v4MeasureAt(byId, roster.verdict.domain.against, timeS, measure);
      return { timeS, measure, row: value, against, relative: value === null || against === null ? null : Math.abs((value - against) / against) };
    }),
  );
  const pinned = own.pinnedNode === undefined ? null : own.pinnedNode.trim().replace(/^v?/, "v");
  const rowNodes = [...new Set(inputs.map((input) => String(input.row.run?.node)))].sort();
  const regressionNodes = [...new Set(own.regressionNodes ?? [])].sort();
  return {
    schema: V4_TABLE_SCHEMA,
    label: V4_LABEL,
    claimBoundary: V4_CLAIM_BOUNDARY,
    registeredRows: roster.cases.length,
    commit: own.commit,
    clean: own.clean,
    node: {
      pinned,
      table: own.node ?? null,
      rows: rowNodes,
      regression: regressionNodes,
      allOnPinned: pinned !== null && own.node === pinned && rowNodes.every((node) => node === pinned) && regressionNodes.length > 0 && regressionNodes.every((node) => node === pinned),
    },
    consumed: roster.cases.map((registered) => {
      const input = inputs.find((entry) => entry.row.id === registered.id) as V4RowInput;
      return {
        id: registered.id,
        source: input.source,
        rowSha256: input.rowSha256,
        fieldSha256: input.field?.sha256 ?? "",
        eventsSha256: input.events?.sha256 ?? "",
        commit: input.row.run.commit,
      };
    }),
    rows: scored,
    pairs,
    orders,
    verdict: v4Verdict(byId, roster),
    f9: v4MarkF9(byId, roster),
    forecasts: roster.forecasts.map((forecast) => v4MarkForecast(forecast, byId, roster)),
    agreement: {
      rows: agreementRows,
      allEqual: agreementRows.every((row) => row.allEqual),
      diagnose: agreementRows.filter((row) => row.diagnose).map((row) => row.id),
    },
    domain: { row: roster.verdict.domain.row, against: roster.verdict.domain.against, measures: domainMeasures },
    readings: v4ReadingsSummary(scored),
    regression: { v1v3, v1b },
    checksBySuite: V4_CHECKS_BY_SUITE,
    controlsExecutedBySuite: V4_SUITE_CONTROLS,
  };
}

// =============================================================================================
// V5 (WP4 V5 protocol, registered 2026-12-01 before any V5 code; items 1 to 9). The producers: an
// oracle row drives the production LKSolver through oracle.ts and writes its per-update records to an
// events file and a row record with its constructor options, both mode records, its end and item 5's
// readings; a solver-axi row reads its oracle row's record (by digest), builds its start and grid by
// crosscheck.ts's item 3, grows through growToTime with the start fill, and writes a field file (its
// start and end states), an events file (per-solve records as V4's) and a row record. Every row record
// carries V4 item 1's run block. The V5 table follows in its own section and recomputes everything with
// checks.ts's copy of item 3 (Rule 9). Pure module: no Node APIs.

export const V5_ORACLE_ROW_SCHEMA = "phase10-axisymmetric-v5-oracle-row-v1" as const;
export const V5_ORACLE_EVENTS_SCHEMA = "phase10-axisymmetric-v5-oracle-events-v1" as const;
export const V5_AXI_ROW_SCHEMA = "phase10-axisymmetric-v5-axi-row-v1" as const;
export const V5_AXI_EVENTS_SCHEMA = "phase10-axisymmetric-v5-axi-events-v1" as const;
export const V5_TABLE_SCHEMA = "phase10-axisymmetric-v5-table-v1" as const;

export interface V5RunRecord extends AxiRunRecord {
  /** Node's resourceUsage().maxRSS at the row's end, KiB. */
  readonly peakResidentKiB: number;
  /** `git rev-parse HEAD` and whether `git status --porcelain` was empty, at the row's start and end. */
  readonly commit: string;
  readonly clean: boolean;
  readonly treeAtStart: { readonly commit: string; readonly clean: boolean };
  readonly treeAtEnd: { readonly commit: string; readonly clean: boolean };
  /** Wall time of the oracle run or of the growth, s (wallSeconds covers the whole row). */
  readonly solveSeconds: number;
}

/** An oracle row's per-update records (item 1, "Records and outputs"). */
export interface V5OracleEventsFile {
  readonly schema: typeof V5_ORACLE_EVENTS_SCHEMA;
  readonly label: typeof V5_LABEL;
  readonly id: string;
  readonly classOrder: readonly string[];
  readonly updates: readonly V5OracleUpdate[];
}

export interface V5OracleRowRecord {
  readonly schema: typeof V5_ORACLE_ROW_SCHEMA;
  readonly label: typeof V5_LABEL;
  readonly claimBoundary: string;
  readonly id: string;
  readonly case: V5OracleCase;
  readonly kind: "oracle";
  /** The constructor's options as passed (O4). */
  readonly options: V5OracleOptions;
  readonly derived: V5OracleRun["derived"];
  /** modeRecord() after construction and at the stop (O4). */
  readonly modes: V5OracleRun["modes"];
  readonly end: V5OracleEnd;
  readonly records: number;
  /** Item 5's readings, the producers' copy (crosscheck.ts); the table recomputes them. */
  readonly readings: V5OracleReadings;
  readonly events: { readonly file: string; readonly bytes: number; readonly sha256: string; readonly count: number };
  readonly run: V5RunRecord;
}

export interface SolvedV5Oracle {
  readonly case: V5OracleCase;
  readonly run: V5OracleRun;
  readonly solveSeconds: number;
}

/** Drive an oracle row (item 2). `onRecord` sees each record as it is taken (progress only). */
export function solveV5OracleCase(row: V5OracleCase, onRecord?: (update: V5OracleUpdate) => void): SolvedV5Oracle {
  const began = performance.now();
  const run = runV5Oracle(row, onRecord);
  return { case: row, run, solveSeconds: (performance.now() - began) / 1000 };
}

export function v5OracleEventsFile(solved: SolvedV5Oracle): V5OracleEventsFile {
  return { schema: V5_ORACLE_EVENTS_SCHEMA, label: V5_LABEL, id: solved.case.id, classOrder: [...V5_CLASS_ORDER], updates: solved.run.updates };
}

export function assembleV5OracleRow(
  solved: SolvedV5Oracle,
  eventsFile: V5OracleEventsFile,
  events: { readonly file: string; readonly bytes: number; readonly sha256: string },
  run: V5RunRecord,
): V5OracleRowRecord {
  const row = solved.case;
  return {
    schema: V5_ORACLE_ROW_SCHEMA,
    label: V5_LABEL,
    claimBoundary: V5_CLAIM_BOUNDARY,
    id: row.id,
    case: row,
    kind: "oracle",
    options: solved.run.options,
    derived: solved.run.derived,
    modes: solved.run.modes,
    end: solved.run.end,
    records: eventsFile.updates.length,
    readings: v5OracleReadings(eventsFile.updates, row.thresholdsSites, V5_COMPACT_LOW, V5_COMPACT_HIGH),
    events: { ...events, count: eventsFile.updates.length },
    run,
  };
}

/** A solver-axi row's per-solve records, V4's per-solve format (item 1). */
export interface V5AxiEventsFile {
  readonly schema: typeof V5_AXI_EVENTS_SCHEMA;
  readonly label: typeof V5_LABEL;
  readonly id: string;
  readonly arm: AxiArm;
  readonly measureOrder: readonly string[];
  readonly runOrder: readonly string[];
  readonly stepOrder: readonly string[];
  readonly events: readonly V4EventRecord[];
}

/** An oracle row's record as a solver-axi row or the table reads it, with its events file as read. */
export interface V5OracleInput {
  readonly source: string;
  readonly rowSha256: string;
  readonly row: V5OracleRowRecord;
  readonly events: null | { readonly sha256: string; readonly bytes: number; readonly record: V5OracleEventsFile };
}

export interface V5AxiRowRecord {
  readonly schema: typeof V5_AXI_ROW_SCHEMA;
  readonly label: typeof V5_LABEL;
  readonly claimBoundary: string;
  readonly id: string;
  readonly case: V5AxiCase;
  readonly kind: "solver-axi";
  /** The oracle row's record this row read: its id, where it was read, its sha256 and its events file's, and how it ended. */
  readonly oracle: { readonly id: string; readonly source: string; readonly rowSha256: string; readonly eventsSha256: string; readonly end: V5OracleEnd["kind"] };
  readonly arm: AxiArm;
  readonly conditions: AxiConditionsRecord;
  readonly physics: AxiPhysicsRecord;
  readonly outer: AxiOuter;
  readonly grid: AxiSteadyRow["grid"];
  /** Item 3's interval as this row read it from its oracle row's records. */
  readonly interval: V5IntervalReading;
  readonly start: {
    readonly rule: "top-up" | "centre";
    readonly cylinder: V5Cylinder;
    readonly gridSpec: V5GridSpec;
    readonly bodyCells: readonly [number, number];
    readonly f0: number | null;
    readonly boundaryCells: number | null;
    readonly floorHalfM3: number;
    readonly boundaryHalfM3: number | null;
    readonly startCells: ReadonlyArray<readonly [number, number]>;
    readonly refusal: string | null;
  };
  readonly growth: {
    /** "refused": item 3's f0 refusal, no solve; "error": growToTime threw. */
    readonly status: "reached" | "not-converged" | "error" | "refused";
    readonly failure: string | null;
    readonly endTimeS: number;
    readonly events: number;
    readonly completions: number;
    readonly heldAtOne: number;
    readonly newtonSteps: null | { readonly total: number; readonly largestPerSolve: number };
    readonly innerIterations: number;
    readonly restarts: number;
    readonly largest: { readonly outerMeasure: number; readonly balance: number; readonly uptakeErrorBound: number };
    readonly ledger: GrowthResult["ledger"] | null;
  };
  readonly final: null | {
    readonly timeS: number;
    readonly eventIndex: number;
    readonly heldAtOne: number;
    readonly filledCells: number;
    readonly partialCells: number;
    readonly partialAtOne: number;
    readonly ledger: GrowthResult["ledger"];
    readonly shape: V4Shape;
  };
  /** Item 3's ratio and the ratios over D and P, the producers' copy; the table recomputes them. */
  readonly readings: V5Ratio | null;
  readonly field: AxiFieldRecord;
  readonly events: { readonly file: string; readonly bytes: number; readonly sha256: string; readonly count: number };
  readonly run: V5RunRecord;
}

export interface SolvedV5AxiCase {
  readonly case: V5AxiCase;
  readonly oracle: V5AxiRowRecord["oracle"];
  readonly setup: V5AxiSetup;
  readonly result: TimedGrowthResult | null;
  readonly ratio: V5Ratio | null;
  /** growToTime threw (a non-positive uptake). */
  readonly error: string | null;
  readonly solveSeconds: number;
}

/** The oracle input's records, refusing an input that is not the row's own oracle record or whose events file is not the recorded one. */
export function v5OracleUpdatesOf(oracleId: string, oracle: V5OracleInput): readonly V5OracleUpdate[] {
  if (oracle.row.schema !== V5_ORACLE_ROW_SCHEMA || oracle.row.id !== oracleId) throw new Error(`${oracle.source} is not ${oracleId}'s oracle row record`);
  if (oracle.events === null) throw new Error(`${oracleId}'s events file is missing beside ${oracle.source}`);
  if (oracle.events.sha256 !== oracle.row.events.sha256 || oracle.events.bytes !== oracle.row.events.bytes) throw new Error(`${oracleId}'s events file is not the one its row records`);
  if (oracle.events.record.id !== oracleId || oracle.events.record.updates.length !== oracle.row.records) throw new Error(`${oracleId}'s events file does not hold its row's records`);
  return oracle.events.record.updates;
}

/** Build a solver-axi row's start and grid from its oracle record (item 3) and grow it to t2 - t1. */
export function solveV5AxiCase(row: V5AxiCase, oracle: V5OracleInput): SolvedV5AxiCase {
  const updates = v5OracleUpdatesOf(row.oracle, oracle);
  const interval = v5IntervalOf(updates, v5Interval(row.interval).thresholdsSites);
  if (interval === null) throw new Error(`${row.id}: its oracle row ${row.oracle} never reaches the interval's thresholds, so item 3 has no interval`);
  const setup = v5AxiSetup(row, interval);
  const began = performance.now();
  let result: TimedGrowthResult | null = null;
  let error: string | null = null;
  if (setup.start.refusal === null) {
    try {
      result = v5GrowSolverAxi(row, setup);
    } catch (thrown) {
      error = message(thrown);
    }
  }
  const solveSeconds = (performance.now() - began) / 1000;
  return {
    case: row,
    oracle: { id: row.oracle, source: oracle.source, rowSha256: oracle.rowSha256, eventsSha256: oracle.events?.sha256 ?? "", end: oracle.row.end.kind },
    setup,
    result,
    ratio: result !== null && result.status === "reached" ? v5RatioOf(setup.grid, result, interval) : null,
    error,
    solveSeconds,
  };
}

/** The field file of a solver-axi row: its start (cells and fill) and its end state (cells, fills, field, operator). */
export function v5AxiFieldArrays(solved: SolvedV5AxiCase): Array<{ readonly name: string; readonly data: Float64Array }> {
  const { grid, start } = solved.setup;
  const arrays: Array<{ readonly name: string; readonly data: Float64Array }> = [
    { name: "start.filled", data: fromBytes(start.filled) },
    { name: "start.fill", data: start.initialFill ?? new Float64Array(grid.nr * grid.nz) },
  ];
  const final = solved.result?.final;
  if (final === undefined) return arrays;
  arrays.push({ name: "final.filled", data: fromBytes(final.filled) });
  arrays.push({ name: "final.fill", data: final.fill });
  arrays.push({ name: "final.u", data: final.u });
  for (const array of V4_OPERATOR_ARRAY_NAMES) arrays.push({ name: `final.${array}`, data: final.operator[array] });
  return arrays;
}

/** The per-solve records of a timed growth, V4's format: the measures at each solve from the rebuilt occupancy and its fills. */
function v5TimedEventRecords(grid: AxiGrid, startFilled: Uint8Array, result: TimedGrowthResult): V4EventRecord[] {
  const events: V4EventRecord[] = [];
  const occupancy = Uint8Array.from(startFilled);
  const fill = new Float64Array(grid.nr * grid.nz);
  for (const event of result.events) {
    const cells = Array.from(event.fills.cells);
    const values = Array.from(event.fills.values);
    cells.forEach((p, k) => {
      fill[p] = values[k] as number;
    });
    const measures = shapeCodes(v4Shape(grid, occupancy, fill));
    for (const p of cells) fill[p] = 0;
    events.push({
      index: event.index,
      timeS: event.timeS,
      stepS: event.stepS,
      end: event.end,
      heldAtOne: event.heldAtOne,
      solve: eventSolveRecord(event.solve),
      boundaryCells: event.boundaryCells,
      completedVolumeHalfM3: event.completedVolumeHalfM3,
      partialVolumeHalfM3: event.partialVolumeHalfM3,
      creditHalfM3: event.creditHalfM3,
      completed: event.completed.map(([i, j, f]) => [i, j, f] as const),
      fills: { cells, values },
      measures,
      topRuns: event.topRuns.map((run) => [run.kind, run.line, run.first, run.last, run.firstEnd, run.lastEnd]),
      rimTop: event.rimTop === null ? null : [event.rimTop.outerCell[0], event.rimTop.outerCell[1], event.rimTop.surface],
      newtonSteps:
        event.newtonSteps === null
          ? null
          : event.newtonSteps.map((step) => [
              step.outerMeasure,
              step.balance,
              step.uptakeHalf,
              step.scaledTarget,
              step.sumTarget,
              step.innerConverged ? 1 : 0,
              step.innerIterations,
              step.innerRestarts,
              step.innerScaledResidualNorm,
              step.innerResidualSum,
            ]),
    });
    for (const [i, j] of event.completed) occupancy[i + grid.nr * j] = 1;
  }
  return events;
}

export function v5AxiEventsFile(solved: SolvedV5AxiCase): V5AxiEventsFile {
  return {
    schema: V5_AXI_EVENTS_SCHEMA,
    label: V5_LABEL,
    id: solved.case.id,
    arm: solved.case.arm,
    measureOrder: [...V4_MEASURE_ORDER],
    runOrder: [...V4_RUN_ORDER],
    stepOrder: [...V4_STEP_ORDER],
    events: solved.result === null ? [] : v5TimedEventRecords(solved.setup.grid, solved.setup.start.filled, solved.result),
  };
}

export function v5Conditions(row: Pick<V5AxiCase, "tempC" | "pressurePa" | "sigmaInfinity">): AxiConditionsRecord {
  return { tempC: row.tempC, pressurePa: row.pressurePa, sigmaInfinity: row.sigmaInfinity };
}

export function assembleV5AxiRow(
  solved: SolvedV5AxiCase,
  eventsFile: V5AxiEventsFile,
  field: AxiFieldRecord,
  events: { readonly file: string; readonly bytes: number; readonly sha256: string },
  run: V5RunRecord,
): V5AxiRowRecord {
  const row = solved.case;
  const { grid, start, interval, cylinder, gridSpec } = solved.setup;
  const result = solved.result;
  const records = eventsFile.events;
  const largest = { outerMeasure: 0, balance: 0, uptakeErrorBound: 0 };
  let newtonTotal = 0;
  let newtonLargest = 0;
  let anyNewton = false;
  for (const event of records) {
    if (event.solve.newton !== null) {
      anyNewton = true;
      newtonTotal += event.solve.newton.steps;
      newtonLargest = Math.max(newtonLargest, event.solve.newton.steps);
    }
    if (!event.solve.converged) continue;
    largest.outerMeasure = Math.max(largest.outerMeasure, event.solve.relativeScaledResidual);
    largest.balance = Math.max(largest.balance, event.solve.balance);
    largest.uptakeErrorBound = Math.max(largest.uptakeErrorBound, event.solve.uptakeErrorBound);
  }
  let final: V5AxiRowRecord["final"] = null;
  if (result !== null) {
    const state = result.final;
    let filledCells = 0;
    let partialCells = 0;
    let partialAtOne = 0;
    for (let p = 0; p < state.fill.length; p++) {
      if (state.filled[p] === 1) filledCells++;
      const f = state.fill[p] as number;
      if (f !== 0) partialCells++;
      if (f >= 1 - 1e-12) partialAtOne++;
    }
    final = {
      timeS: state.timeS,
      eventIndex: state.eventIndex,
      heldAtOne: state.heldAtOne,
      filledCells,
      partialCells,
      partialAtOne,
      ledger: { ...state.ledger },
      shape: v4Shape(grid, state.filled, state.fill),
    };
  }
  const status: V5AxiRowRecord["growth"]["status"] = start.refusal !== null ? "refused" : result === null ? "error" : result.status;
  return {
    schema: V5_AXI_ROW_SCHEMA,
    label: V5_LABEL,
    claimBoundary: V5_CLAIM_BOUNDARY,
    id: row.id,
    case: row,
    kind: "solver-axi",
    oracle: solved.oracle,
    arm: result === null ? row.arm : result.arm,
    conditions: result === null ? v5Conditions(row) : result.conditions,
    physics: result === null ? axiPhysics(v5Conditions(row)) : result.physics,
    outer: result === null ? row.outer : result.outer,
    grid: gridRecord(grid),
    interval,
    start: {
      rule: start.rule,
      cylinder,
      gridSpec,
      bodyCells: start.bodyCells,
      f0: start.f0,
      boundaryCells: start.boundary === null ? null : start.boundary.length,
      floorHalfM3: start.floorHalfM3,
      boundaryHalfM3: start.boundaryHalfM3,
      startCells: cellList(grid, start.filled),
      refusal: start.refusal,
    },
    growth: {
      status,
      failure: start.refusal ?? (result === null ? solved.error : result.failure),
      endTimeS: interval.endTimeS,
      events: records.length,
      completions: records.reduce((sum, event) => sum + event.completed.length, 0),
      heldAtOne: records.reduce((sum, event) => sum + event.heldAtOne, 0),
      newtonSteps: anyNewton ? { total: newtonTotal, largestPerSolve: newtonLargest } : null,
      innerIterations: records.reduce((sum, event) => sum + event.solve.iterations, 0),
      restarts: records.reduce((sum, event) => sum + event.solve.restarts, 0),
      largest,
      ledger: result === null ? null : { ...result.ledger },
    },
    final,
    readings: solved.ratio,
    field,
    events: { ...events, count: records.length },
    run,
  };
}

// ---------------------------------------------------------------------------------------------
// V5 table (items 5 to 9). It reads exactly the 42 registered ids, each once, below --oracle and --in,
// with their field and events files by digest, and recomputes every interval, mass, growth, start,
// ratio (those over v5s-c7's readings included), increment, order, estimate, class share, forecast,
// agreement and the verdict with checks.ts's copy of item 3 (Rule 9). It refuses to assemble while a
// registered row is missing, duplicated or unregistered, when rows ran at different commits or on an
// unclean tree, when a solver-axi row's recorded oracle digest is not its oracle record's, when v5s-c7
// has no start at or after v5o-c7's t2, when check 11 does not hold, and when an oracle row differs
// from its probe run in any compared field (item 6: that stops the table).

/** A row record as the table reads it, with its files as read. */
export interface V5RowInput {
  readonly source: string;
  readonly rowSha256: string;
  readonly row: V5OracleRowRecord | V5AxiRowRecord;
  /** Solver-axi rows only; null when absent. */
  readonly field: AxiRowInput["field"];
  readonly events: null | { readonly sha256: string; readonly bytes: number; readonly record: V5OracleEventsFile | V5AxiEventsFile };
}

export type V5RowStatus = "scored" | "invalid" | "not-converged" | "failed" | "refused";

export interface V5OracleTableRow {
  readonly id: string;
  readonly family: V5OracleCase["family"];
  readonly role: V5OracleCase["role"];
  readonly interval: V5OracleCase["interval"];
  readonly heldOut: boolean;
  readonly description: string;
  readonly status: V5RowStatus;
  readonly refusal: string | null;
  readonly source: string;
  readonly rowSha256: string;
  readonly eventsSha256: string;
  readonly records: number;
  readonly end: { readonly kind: string; readonly reason: string } | null;
  readonly checks: readonly V5CheckResult[];
  /** Every check but O3 where O3 is reported only (item 5). */
  readonly checksPassed: boolean;
  readonly o3Deciding: boolean;
  /** Every relaxation converged and no solve threw (the forecasts' counting rule). */
  readonly counted: boolean;
  readonly intervalReading: HarnessV5Interval | null;
  readonly compactness: null | { readonly least: number | null; readonly largest: number | null; readonly compact: boolean };
  readonly boxFillAtT1: number | null;
  readonly classes: null | { readonly order: readonly string[]; readonly demandShare: readonly number[]; readonly meanPixels: readonly number[]; readonly pixelShare: readonly number[] };
  readonly probe: V5OracleAgreement | null;
  readonly wallSeconds: number;
  readonly peakResidentKiB: number | null;
}

/** Item 6 on an oracle row: its records against the committed extract, bit for bit. */
export interface V5OracleAgreement {
  readonly run: string;
  readonly source: string;
  readonly recordsExpected: number;
  readonly recordsCompared: number;
  readonly differing: number;
  readonly first: string | null;
  readonly equal: boolean;
}

export interface V5AxiTableRow {
  readonly id: string;
  readonly family: V5AxiCase["family"];
  readonly role: V5AxiCase["role"];
  readonly interval: V5AxiCase["interval"];
  readonly gridTag: V5AxiCase["gridTag"];
  readonly cellSizeM: number;
  readonly facet: V5AxiCase["facet"];
  readonly startRule: V5AxiCase["start"];
  readonly heldOut: boolean;
  readonly description: string;
  readonly status: V5RowStatus;
  readonly refusal: string | null;
  readonly failure: string | null;
  readonly source: string;
  readonly rowSha256: string;
  readonly fieldSha256: string;
  readonly eventsSha256: string;
  readonly oracleSha256: string;
  readonly checks: readonly V5CheckResult[];
  /** Every check passes (S included; control (a) is read by its own rule). */
  readonly checksPassed: boolean;
  /** Every solve converged and the growth reached t_end (the forecasts' counting rule). */
  readonly counted: boolean;
  readonly start: null | {
    readonly floorCells: readonly [number, number];
    readonly f0: number;
    readonly startVolumeM3: number;
    /** The row's own start volume over m1, minus one. */
    readonly startError: number;
  };
  readonly readings: null | {
    readonly startVolumeM3: number;
    readonly endVolumeM3: number;
    readonly growthM3: number;
    readonly ratio: number;
    readonly ratioOverDemand: number;
    readonly ratioOverPlaced: number;
  };
  /** 0.9 <= ratio <= 1.1 in float64, unrounded; null when the row has no ratio. */
  readonly insideMark: boolean | null;
  /** The producer's recorded ratio and its relative difference from the table's (1e-12 or the row is refused). */
  readonly producerRatio: number | null;
  readonly probe: null | { readonly ratio: number; readonly relative: number | null; readonly within: boolean; readonly source: string };
  readonly nearTwin: null | { readonly ratio: number; readonly difference: number | null; readonly source: string };
  readonly solves: null | { readonly count: number; readonly completions: number; readonly newtonStepsLargest: number | null; readonly largestOuterMeasure: number; readonly largestBalance: number; readonly largestUptakeErrorBound: number };
  readonly wallSeconds: number;
  readonly peakResidentKiB: number | null;
}

export interface V5SteppingReading {
  readonly row: string;
  readonly against: string;
  /** v5s-c7's last recorded start and whether it lies at or after v5o-c7's t2 (R refuses otherwise). */
  readonly lastStartS: number | null;
  readonly coversT2: boolean;
  readonly equalStartS: number | null;
  readonly equalStart: null | { readonly from: number; readonly to: number; readonly growthSites: number | null; readonly demandSites: number | null; readonly xG: number | null; readonly xD: number | null };
  readonly fixedTime: null | { readonly from: number; readonly to: number; readonly growthSites: number | null; readonly demandSites: number | null; readonly xG: number | null; readonly xD: number | null };
  /** Case C v7's solver-axi rows (v5a, and the controls' v5c and v5k) over v5s-c7's equal-start and fixed-time geometric growth. */
  readonly ratios: ReadonlyArray<{ readonly id: string; readonly overEqualStart: number | null; readonly overFixedTime: number | null }>;
}

export interface V5GridErrorRecord {
  readonly interval: string;
  readonly facet: V5AxiCase["facet"];
  readonly rows: readonly string[];
  readonly ratios: ReadonlyArray<number | null>;
  /** The three increments coarse to fine (null where a row has no ratio) and the two observed orders. */
  readonly increments: ReadonlyArray<number | null>;
  readonly orders: ReadonlyArray<V4ObservedOrder | null>;
  /** The last increment, 0.0875 to 0.04375 um. */
  readonly lastIncrement: number | null;
}

export interface V5Verdict {
  readonly met: boolean;
  readonly g4Reading: "met" | "unmet";
  readonly marked: ReadonlyArray<{ readonly id: string; readonly ratio: number | null; readonly inside: boolean }>;
  readonly o3: { readonly row: string; readonly passed: boolean };
  /** Rows not scored, and checks that fail outside S on control (a) and O3 where it is reported only. */
  readonly failingChecks: readonly string[];
  readonly rowsNotScored: readonly string[];
  readonly controls: {
    readonly a: ReadonlyArray<{ readonly row: string; readonly failsS: boolean; readonly ratio: number | null; readonly startError: number | null; readonly counterpart: string; readonly counterpartPassesS: boolean }>;
    readonly b: { readonly row: string; readonly ratio: number | null; readonly outsideMark: boolean; readonly counterparts: ReadonlyArray<{ readonly id: string; readonly insideMark: boolean }> };
    readonly allFailAsRequired: boolean;
    readonly c: string;
  };
  readonly unmetBecause: readonly string[];
  /** The literal reading (item 5): the same clauses on the 0.35 um rows. */
  readonly literal: { readonly met: boolean; readonly rows: ReadonlyArray<{ readonly id: string; readonly ratio: number | null; readonly inside: boolean }>; readonly unmetBecause: readonly string[] };
  /** Item 5's reading of the step: the v6 rows at 0.04375 um inside the mark mean the v6 reason failed. */
  readonly v6Reason: { readonly rows: ReadonlyArray<{ readonly id: string; readonly ratio: number | null; readonly inside: boolean | null }>; readonly failed: boolean; readonly statement: string };
  readonly detail: string;
}

export interface V5ForecastMark extends AxiForecastMark {
  readonly clauses: number;
  readonly clausesInside: number;
}

export interface V5Table {
  readonly schema: typeof V5_TABLE_SCHEMA;
  readonly label: typeof V5_LABEL;
  readonly claimBoundary: string;
  readonly registeredRows: number;
  readonly commit: string;
  readonly clean: boolean;
  readonly node: { readonly pinned: string | null; readonly table: string | null; readonly rows: readonly string[]; readonly regression: readonly string[]; readonly allOnPinned: boolean };
  readonly consumed: ReadonlyArray<{ readonly id: string; readonly source: string; readonly rowSha256: string; readonly fieldSha256: string; readonly eventsSha256: string; readonly commit: string }>;
  readonly oracleRows: readonly V5OracleTableRow[];
  readonly axiRows: readonly V5AxiTableRow[];
  readonly stepping: V5SteppingReading;
  readonly verdict: V5Verdict;
  readonly gridError: readonly V5GridErrorRecord[];
  /** The oracle against the uniform-facet model, G / dm_axi - 1 at 0.04375 um, solver-axi the reference: an estimate. */
  readonly estimate: { readonly rows: ReadonlyArray<{ readonly id: string; readonly value: number | null }>; readonly knownTerms: string };
  readonly forecasts: readonly V5ForecastMark[];
  readonly agreement: {
    readonly oracle: readonly V5OracleAgreement[];
    readonly axi: ReadonlyArray<{ readonly id: string; readonly ratio: number | null; readonly probe: number; readonly relative: number | null; readonly within: boolean }>;
    readonly allWithin: boolean;
    readonly diagnose: readonly string[];
  };
  readonly regression: { readonly v1v3: RegressionReading; readonly v1b: RegressionReading; readonly v4Fields: RegressionReading; readonly v4Events: RegressionReading };
  readonly scope: string;
  readonly checksBySuite: readonly string[];
  readonly controlsExecutedBySuite: readonly string[];
}

export const V5_CHECKS_BY_SUITE: readonly string[] = ["check 9: the import-boundary test, unchanged (solver-axi/test/import-boundary.test.ts)"];

export const V5_SUITE_CONTROLS: readonly string[] = [
  "control (c): a module replacement of oracle-mass.ts that leaves out the partial fill fails O1 on the N16 driver test, which passes O1 unmutated (solver-axi/test/negative-controls.test.ts)",
];

export const V5_SCOPE =
  "The verdict reads agreement in mass growth between two kinetic rules and two discretizations on one case: one seed, domain and condition, " +
  "N48 at 0.35 um, default stepping at cflFill 0.1, solver-axi's uniform-facet arm against the oracle's v7 classification. On the sphere split, " +
  "with growth scaling as 1/(1 + s e) for a relative error e in the kinetic resistance and a kinetic share s of 0.30 to 0.34, the marked rows " +
  "leave the mark only for e beyond about -20% to -26% or +38% to +46%, so a met does not show that the two kinetics agree within 10%. " +
  "Axisymmetric results reach the oracle only through this cross-check (decision 0063), and only over its case and arm (Rule 11); the agent " +
  "reads a met under this arm as decision 0063's matched cross-check for this case only, with the kinetic-rule difference a stated term; the " +
  "maker may overrule that reading.";

export const V5_ESTIMATE_TERMS =
  "Known terms (item 5): item 2's rule difference (the probe's top-terrace arm read 1.125073 there, 10.09 points above the basal arm; " +
  "probe/cmp/e2-1000-4000-F-top-terrace.json); solver-axi's grid error; x_G; the hexagon-to-cylinder shape factor, geometric only, about +1.5% " +
  "to +2% in the hexagon's favour (probe/summary.txt section 3); and the oracle's domain, unmeasured at -8 C.";

function v5Relative(value: number, expected: number): number {
  return value === expected ? 0 : Math.abs(value - expected) / Math.abs(expected);
}

function v5Inside(ratio: number): boolean {
  return ratio >= V5_MARK_LOW && ratio <= V5_MARK_HIGH;
}

function v5Records(input: V5RowInput): readonly HarnessV5Record[] {
  return ((input.events?.record as V5OracleEventsFile | undefined)?.updates ?? []) as readonly HarnessV5Record[];
}

/** An oracle row: identity, O4 (a failure refuses the row), O1 to O3, its interval and readings, item 6. */
export function scoreV5OracleRow(registered: V5OracleCase, input: V5RowInput, extract: unknown): V5OracleTableRow {
  const row = input.row as V5OracleRowRecord;
  const base = {
    id: registered.id,
    family: registered.family,
    role: registered.role,
    interval: registered.interval,
    heldOut: registered.heldOut,
    description: registered.description,
    source: input.source,
    rowSha256: input.rowSha256,
    eventsSha256: input.events?.sha256 ?? "",
    o3Deciding: registered.o3Deciding,
    wallSeconds: Number.isFinite(row.run?.wallSeconds) ? row.run.wallSeconds : Number.NaN,
    peakResidentKiB: Number.isFinite(row.run?.peakResidentKiB) ? row.run.peakResidentKiB : null,
  };
  const refused = (refusal: string, checks: readonly V5CheckResult[] = []): V5OracleTableRow => ({
    ...base,
    status: "refused",
    refusal,
    records: 0,
    end: null,
    checks,
    checksPassed: false,
    counted: false,
    intervalReading: null,
    compactness: null,
    boxFillAtT1: null,
    classes: null,
    probe: null,
  });
  if (row.schema !== V5_ORACLE_ROW_SCHEMA) return refused("schema is missing or unknown");
  if (row.label !== V5_LABEL) return refused("label is missing");
  if (row.id !== registered.id || row.kind !== "oracle") return refused("row belongs to another id or kind");
  if (!sameJson(row.case, registered)) return refused("row's case differs from the registered roster");
  // Without its records no check can be computed: the table refuses to assemble (item 7, lesson B2).
  if (input.events === null) throw new Error(`refusing to assemble: ${registered.id}'s events file is missing, so its checks cannot be computed`);
  if (input.events.sha256 !== row.events?.sha256 || input.events.bytes !== row.events.bytes) throw new Error(`refusing to assemble: ${registered.id}'s events file is not the one its row records`);
  const file = input.events.record as V5OracleEventsFile;
  if (file.schema !== V5_ORACLE_EVENTS_SCHEMA || file.id !== registered.id || !sameJson(file.classOrder, V5_CLASS_ORDER) || !Array.isArray(file.updates) || file.updates.length !== row.records) {
    return refused("its events file does not hold its row's records");
  }
  const o4 = checkV5O4(registered, { options: row.options, seedSites: row.derived?.seedSites, modes: row.modes });
  if (!o4.passed) return refused(`O4: ${o4.detail}`, [o4]);
  const records = file.updates as readonly HarnessV5Record[];
  const interval = harnessV5Interval(records, registered.thresholdsSites);
  const recorded = row.readings?.interval ?? null;
  if (!sameJson(recorded, interval)) return refused("the recorded interval does not follow from the published records (Rule 9)", [o4]);
  const o3 = checkV5O3(records, interval);
  const checks: V5CheckResult[] = [checkV5O1(records), checkV5O2(registered.stop, records, row.end), { check: o3.check, passed: o3.passed, value: o3.value, limit: o3.limit, detail: o3.detail }, o4];
  const counted = records.every((record) => record.relaxation.converged === true) && row.end.relaxation === null && row.end.error === null;
  const readings = interval === null ? null : harnessV5OracleReadings(records, interval);
  return {
    ...base,
    status: row.end.kind === "registered" ? "scored" : "invalid",
    refusal: null,
    records: records.length,
    end: { kind: row.end.kind, reason: row.end.reason },
    checks,
    checksPassed: checks.every((check) => check.passed || (check.check === "O3" && !registered.o3Deciding)),
    counted,
    intervalReading: interval,
    compactness: o3.least === null ? null : { least: o3.least, largest: o3.largest, compact: o3.passed },
    boxFillAtT1: readings?.boxFillAtT1 ?? null,
    classes: readings === null ? null : { order: [...V5_CLASS_ORDER], demandShare: readings.demandShare, meanPixels: readings.meanPixels, pixelShare: readings.pixelShare },
    probe: registered.probe === null ? null : v5OracleAgreement(registered, records, extract),
  };
}

/** Item 6: the oracle row's records against the probe run's extract, tBefore, massBeforeSites, zLayers and rCentral bit for bit. */
export function v5OracleAgreement(registered: V5OracleCase, records: readonly HarnessV5Record[], extract: unknown): V5OracleAgreement {
  const probe = registered.probe as NonNullable<V5OracleCase["probe"]>;
  const run = jsonAt(extract, ["runs", probe.run]) as { readonly records?: ReadonlyArray<Record<string, number>> } | undefined;
  const expected = run?.records ?? [];
  let differing = 0;
  let first: string | null = null;
  const compared = Math.min(expected.length, records.length);
  for (let k = 0; k < compared; k++) {
    const theirs = expected[k] as Record<string, number>;
    const mine = records[k] as HarnessV5Record;
    const same =
      theirs["tick"] === k + 1 &&
      Object.is(theirs["tBefore"], mine.simTimeSeconds) &&
      Object.is(theirs["massBeforeSites"], mine.geometricMass) &&
      theirs["zLayers"] === mine.shape.zLayers &&
      theirs["rCentral"] === mine.shape.r;
    if (same) continue;
    differing++;
    first ??= `record ${k} (probe tick ${String(theirs["tick"])}): probe ${JSON.stringify(theirs)}, row t ${String(mine.simTimeSeconds)}, mass ${String(mine.geometricMass)}, zLayers ${mine.shape.zLayers}, r ${mine.shape.r}`;
  }
  const countsMatch = expected.length === probe.updates && records.length === probe.updates;
  if (!countsMatch) first ??= `the row has ${records.length} records and the extract ${expected.length}; ${probe.updates} registered`;
  return { run: probe.run, source: probe.source, recordsExpected: probe.updates, recordsCompared: compared, differing, first, equal: countsMatch && differing === 0 };
}

/** The arrays a solver-axi row's field file must hold. */
function v5ExpectedAxiLayout(row: V5AxiRowRecord, grid: HarnessGrid): Array<{ readonly name: string; readonly length: number }> {
  const n = grid.nr * grid.nz;
  const layout: Array<{ readonly name: string; readonly length: number }> = [
    { name: "start.filled", length: n },
    { name: "start.fill", length: n },
  ];
  if (row.final === null) return layout;
  for (const name of ["filled", "fill", "u"]) layout.push({ name: `final.${name}`, length: n });
  for (const name of V4_OPERATOR_ARRAY_NAMES) layout.push({ name: `final.${name}`, length: name === "areaR" ? (grid.nr + 1) * grid.nz : name === "areaZ" ? grid.nr : n });
  return layout;
}

function v5FieldArray(input: V5RowInput, name: string): Float64Array {
  const array = input.field?.arrays.get(name);
  if (array === undefined) throw new Error(`refusing to assemble: ${input.row.id}'s field array ${name} is missing`);
  return array;
}

/** A solver-axi row: identity, its oracle's interval, the start (S), checks 1, 2, 3, 7 and 8, the ratio and item 6. */
export function scoreV5AxiRow(registered: V5AxiCase, input: V5RowInput, oracle: V5RowInput | undefined): V5AxiTableRow {
  const row = input.row as V5AxiRowRecord;
  const base = {
    id: registered.id,
    family: registered.family,
    role: registered.role,
    interval: registered.interval,
    gridTag: registered.gridTag,
    cellSizeM: registered.cellSizeM,
    facet: registered.facet,
    startRule: registered.start,
    heldOut: registered.heldOut,
    description: registered.description,
    source: input.source,
    rowSha256: input.rowSha256,
    fieldSha256: input.field?.sha256 ?? "",
    eventsSha256: input.events?.sha256 ?? "",
    oracleSha256: row.oracle?.rowSha256 ?? "",
    nearTwin: null,
    wallSeconds: Number.isFinite(row.run?.wallSeconds) ? row.run.wallSeconds : Number.NaN,
    peakResidentKiB: Number.isFinite(row.run?.peakResidentKiB) ? row.run.peakResidentKiB : null,
  };
  const unscored = (status: V5RowStatus, refusal: string | null, failure: string | null, checks: readonly V5CheckResult[] = []): V5AxiTableRow => ({
    ...base,
    status,
    refusal,
    failure,
    checks,
    checksPassed: false,
    counted: false,
    start: null,
    readings: null,
    insideMark: null,
    producerRatio: row.readings?.ratio ?? null,
    probe: registered.probe === null ? null : { ratio: registered.probe.ratio, relative: null, within: false, source: registered.probe.source },
    solves: null,
  });
  if (row.schema !== V5_AXI_ROW_SCHEMA) return unscored("refused", "schema is missing or unknown", null);
  if (row.label !== V5_LABEL) return unscored("refused", "label is missing", null);
  if (row.id !== registered.id || row.kind !== "solver-axi") return unscored("refused", "row belongs to another id or kind", null);
  if (!sameJson(row.case, registered)) return unscored("refused", "row's case differs from the registered roster", null);
  if (!sameJson(row.arm, registered.arm)) return unscored("refused", "the solver's arm differs from the registered one", null);
  if (!sameJson(row.conditions, v5Conditions(registered))) return unscored("refused", "conditions differ from the registered ones", null);
  if (!sameJson(row.physics, harnessPhysics(registered.tempC, registered.pressurePa))) return unscored("refused", "physics differ from core's", null);
  if (!sameJson(row.outer, registered.outer)) return unscored("refused", "outer faces differ from the registered ones", null);
  if (oracle === undefined || oracle.row.kind !== "oracle") return unscored("refused", `its oracle row ${registered.oracle} is missing`, null);
  // Item 3 from the oracle record, with the table's copy.
  const oracleRow = oracle.row as V5OracleRowRecord;
  const interval = harnessV5Interval(v5Records(oracle), v5Interval(registered.interval).thresholdsSites);
  if (interval === null) return unscored("refused", `its oracle row ${registered.oracle} never reaches the interval's thresholds`, null);
  const cylinder = harnessV5Cylinder(interval.t1Shape, interval.m1M3);
  const spec = harnessV5GridSpec(cylinder, interval.m1M3, interval.m2M3, registered.cellSizeM);
  const grid = harnessGrid(spec);
  for (const key of Object.keys(interval) as Array<keyof HarnessV5Interval>) {
    if (!sameJson(row.interval?.[key], interval[key])) return unscored("refused", `its recorded interval's ${key} is not the one its oracle row's records give`, null);
  }
  if (row.grid === undefined || row.grid.nr !== grid.nr || row.grid.nz !== grid.nz || row.grid.coreCellsR !== grid.coreCellsR || row.grid.coreCellsZ !== grid.coreCellsZ || row.grid.cellSizeM !== grid.cellSizeM) {
    return unscored("refused", "its grid is not item 3's grid", null);
  }
  const topUp = harnessV5TopUp(grid, cylinder, interval.m1M3);
  if (registered.start === "top-up" && !topUp.admissible) return unscored("refused", `item 3 refuses the row: the table's f0 ${String(topUp.f0)} lies outside [0, 1 - 1e-12)`, null);
  if (row.growth.status === "refused") return unscored("refused", row.growth.failure ?? "the producer refused the row", null);
  if (row.growth.status === "error") return unscored("failed", null, row.growth.failure ?? "the growth threw");
  if (input.events === null) throw new Error(`refusing to assemble: ${registered.id}'s events file is missing`);
  if (input.events.sha256 !== row.events?.sha256 || input.events.bytes !== row.events.bytes) throw new Error(`refusing to assemble: ${registered.id}'s events file is not the one its row records`);
  const eventsFile = input.events.record as V5AxiEventsFile;
  if (eventsFile.schema !== V5_AXI_EVENTS_SCHEMA || eventsFile.id !== registered.id || eventsFile.events.length !== row.growth.events) {
    return unscored("refused", "its events file does not hold its row's events", null);
  }
  const field = input.field;
  if (field === null) throw new Error(`refusing to assemble: ${registered.id}'s field file is missing, so its checks cannot be computed`);
  if (field.sha256 !== row.field.sha256 || field.bytes !== row.field.bytes) throw new Error(`refusing to assemble: ${registered.id}'s field file is not the one its row records`);
  const layout = v5ExpectedAxiLayout(row, grid);
  if (row.field.layout.length !== layout.length || row.field.layout.some((entry, k) => entry.name !== layout[k]?.name || entry.length !== layout[k]?.length)) {
    throw new Error(`refusing to assemble: ${registered.id}'s field layout is not the registered one`);
  }
  const events = eventsFile.events;
  const startOccupancy = v4Occupancy(v5FieldArray(input, "start.filled"));
  const startFill = v5FieldArray(input, "start.fill");
  if (startOccupancy === null || !sameJson(cellList(grid, startOccupancy), row.start.startCells)) return unscored("refused", "the published start cells are not the row's recorded ones", null);
  const final = row.final;
  if (final === null || row.growth.status !== "reached") {
    return unscored("not-converged", null, row.growth.failure ?? row.growth.status);
  }
  const finalOccupancy = v4Occupancy(v5FieldArray(input, "final.filled"));
  const finalFill = v5FieldArray(input, "final.fill");
  const u = v5FieldArray(input, "final.u");
  // The end crystal is the start cells plus the recorded completions.
  const rebuilt = Uint8Array.from(startOccupancy);
  for (const event of events) for (const [i, j] of event.completed) rebuilt[i + grid.nr * j] = 1;
  if (finalOccupancy === null || !finalOccupancy.every((value, p) => value === rebuilt[p])) return unscored("refused", "the published end crystal is not the start cells plus the recorded completions", null);
  const physics = harnessPhysics(registered.tempC, registered.pressurePa);
  const uniform = registered.arm.kind === "uniform-facet";
  const copy = uniform
    ? harnessOperator(grid, finalOccupancy, physics, registered.arm, registered.outer, registered.sigmaInfinity, { tempC: registered.tempC, u })
    : harnessOperator(grid, finalOccupancy, physics, registered.arm, registered.outer, registered.sigmaInfinity);
  const solver: SolverArrays = {
    volume: v5FieldArray(input, "final.volume"),
    areaR: v5FieldArray(input, "final.areaR"),
    areaZ: v5FieldArray(input, "final.areaZ"),
    diag: v5FieldArray(input, "final.diag"),
    offW: v5FieldArray(input, "final.offW"),
    offE: v5FieldArray(input, "final.offE"),
    offS: v5FieldArray(input, "final.offS"),
    offN: v5FieldArray(input, "final.offN"),
    crystalG: v5FieldArray(input, "final.crystalG"),
    outerG: v5FieldArray(input, "final.outerG"),
    rhs: v5FieldArray(input, "final.rhs"),
    areaFactor: v5FieldArray(input, "final.areaFactor"),
  };
  const ledgerEvents: HarnessV5LedgerEvent[] = events.map((event) => ({
    index: event.index,
    timeS: event.timeS,
    stepS: event.stepS,
    uptakeHalf: event.solve.uptakeHalf,
    converged: event.solve.converged,
    end: event.end,
    completed: event.completed,
    fills: event.fills,
    partialVolumeHalfM3: event.partialVolumeHalfM3,
  }));
  const checks: V5CheckResult[] = [];
  for (const check of registered.checks) {
    switch (check) {
      case "S":
        checks.push(checkV5Start(grid, topUp, { occupancy: startOccupancy, fill: startFill }, events[0]?.partialVolumeHalfM3 ?? null, interval.m1M3));
        break;
      case 1:
        checks.push(v5Numbered(1, check1Geometry(grid, { re: row.grid.re, ze: row.grid.ze }, solver, copy)));
        break;
      case 2:
        checks.push(v5Numbered(2, check2Matrix(grid, finalOccupancy, solver, copy)));
        break;
      case 3: {
        const measureLimit = uniform ? V1B_OUTER_LIMIT : SCALED_RESIDUAL_LIMIT;
        let recordFailures = 0;
        const problems: string[] = [];
        for (const event of events) {
          const solve = event.solve;
          if (solve.converged === true && solve.relativeScaledResidual <= measureLimit && solve.balance <= BALANCE_LIMIT && Number.isFinite(solve.uptakeErrorBound) && solve.uptakeErrorBound >= 0) continue;
          recordFailures++;
          if (problems.length < 5) problems.push(`solve ${event.index}: converged ${String(solve.converged)}, measure ${String(solve.relativeScaledResidual)}, balance ${String(solve.balance)}`);
        }
        const lastEvent = events[final.eventIndex] as V4EventRecord;
        const reported = { start: "end state", converged: lastEvent.solve.converged, uptakeHalf: lastEvent.solve.uptakeHalf };
        const state = uniform ? check3FacetConvergence([{ reported, u, copy }]) : check3Convergence(copy, [{ reported, u }]);
        checks.push({
          check: 3,
          passed: state.passed && recordFailures === 0,
          value: state.value,
          limit: measureLimit,
          detail:
            `${state.detail} | every solve's record (${events.length} solves: converged, measure <= ${String(measureLimit)}, balance <= ${String(BALANCE_LIMIT)}, finite bound): ` +
            (recordFailures === 0 ? "all hold" : `${recordFailures} FAIL (${problems.join("; ")})`),
        });
        break;
      }
      case 7:
        checks.push(v5Numbered(7, check7AreaFactor(copy, solver.areaFactor, false)));
        break;
      case 8: {
        const ledger = harnessV5Ledger(grid, { occupancy: startOccupancy, fill: startFill }, { timeS: final.timeS, eventIndex: final.eventIndex, occupancy: finalOccupancy, fill: finalFill }, ledgerEvents, physics.cIcePerM3, interval.m1M3);
        checks.push(checkV5Growth({ label: "end state", occupancy: finalOccupancy, fill: finalFill, crystalFaces: copy.crystalFaces }, startFill, ledgerEvents, interval.endTimeS, ledger));
        break;
      }
      default:
        throw new Error(`refusing to assemble: ${registered.id} names check ${String(check)}, which a V5 solver-axi row cannot compute`);
    }
  }
  for (const check of checks) {
    if (check.value !== null && !Number.isFinite(check.value) && check.passed) throw new Error(`refusing to assemble: ${registered.id} check ${String(check.check)} has no finite result`);
  }
  // The ratio, recomputed from the published start and end states with the copy's volumes: the row's own
  // start volume (start crystal plus start fill) and its volume at t_end (completed plus partial).
  const startVolumeM3 = harnessV5StartVolume(grid, startOccupancy, startFill);
  const endVolumeM3 = harnessV5StateVolume(grid, finalOccupancy, finalFill);
  const growthM3 = endVolumeM3 - startVolumeM3;
  const readings = {
    startVolumeM3,
    endVolumeM3,
    growthM3,
    ratio: growthM3 / interval.geometricGrowthM3,
    ratioOverDemand: growthM3 / interval.demandM3,
    ratioOverPlaced: growthM3 / interval.placedM3,
  };
  const producerRatio = row.readings?.ratio ?? null;
  if (producerRatio === null || !(v5Relative(producerRatio, readings.ratio) <= 1e-12)) {
    return unscored("refused", `the recorded ratio ${String(producerRatio)} does not follow from the published states (table ${String(readings.ratio)}; Rule 9)`, null, checks);
  }
  const counted = events.every((event) => event.solve.converged) && row.growth.status === "reached";
  const largest = { outerMeasure: 0, balance: 0, uptakeErrorBound: 0 };
  let newtonLargest: number | null = null;
  for (const event of events) {
    if (event.solve.newton !== null) newtonLargest = Math.max(newtonLargest ?? 0, event.solve.newton.steps);
    if (!event.solve.converged) continue;
    largest.outerMeasure = Math.max(largest.outerMeasure, event.solve.relativeScaledResidual);
    largest.balance = Math.max(largest.balance, event.solve.balance);
    largest.uptakeErrorBound = Math.max(largest.uptakeErrorBound, event.solve.uptakeErrorBound);
  }
  const probeRelative = registered.probe === null ? null : v5Relative(readings.ratio, registered.probe.ratio);
  return {
    ...base,
    status: counted ? "scored" : "not-converged",
    refusal: null,
    failure: row.growth.failure,
    checks,
    checksPassed: checks.length === registered.checks.length && checks.every((check) => check.passed),
    counted,
    start: { floorCells: topUp.floorCells, f0: topUp.f0, startVolumeM3, startError: startVolumeM3 / interval.m1M3 - 1 },
    readings,
    insideMark: v5Inside(readings.ratio),
    producerRatio,
    probe:
      registered.probe === null
        ? null
        : { ratio: registered.probe.ratio, relative: probeRelative, within: probeRelative !== null && probeRelative <= V5_PROBE_RATIO_RELATIVE, source: registered.probe.source },
    nearTwin: registered.nearTwin === null ? null : { ratio: registered.nearTwin.ratio, difference: readings.ratio - registered.nearTwin.ratio, source: registered.nearTwin.source },
    solves: {
      count: events.length,
      completions: events.reduce((sum, event) => sum + event.completed.length, 0),
      newtonStepsLargest: newtonLargest,
      largestOuterMeasure: largest.outerMeasure,
      largestBalance: largest.balance,
      largestUptakeErrorBound: largest.uptakeErrorBound,
    },
    oracleSha256: oracleRow === undefined ? "" : row.oracle.rowSha256,
  };
}

/** v5s-c7's readings against v5o-c7 (item 3) and case C v7's ratios over them. */
export function v5SteppingReading(oracleRows: ReadonlyMap<string, V5RowInput>, axiRows: readonly V5AxiTableRow[], roster: V5Roster): V5SteppingReading {
  const rule = roster.verdict.stepping;
  const stepping = oracleRows.get(rule.row);
  const against = oracleRows.get(rule.against);
  const againstCase = roster.cases.find((row) => row.id === rule.against) as V5OracleCase | undefined;
  const steppingRecords = stepping === undefined ? [] : v5Records(stepping);
  const interval = against === undefined || againstCase === undefined ? null : harnessV5Interval(v5Records(against), againstCase.thresholdsSites);
  const lastStartS = steppingRecords.length === 0 ? null : (steppingRecords[steppingRecords.length - 1] as HarnessV5Record).simTimeSeconds;
  const coversT2 = interval !== null && lastStartS !== null && lastStartS >= interval.t2;
  const readings = interval === null || steppingRecords.length === 0 ? null : harnessV5Stepping(steppingRecords, interval);
  const growthM3 = (growthSites: number | null | undefined): number | null => (growthSites === null || growthSites === undefined ? null : growthSites * HARNESS_V5_SITE_VOLUME_M3);
  const equalGrowth = growthM3(readings?.equalStart?.growthSites);
  const fixedGrowth = growthM3(readings?.fixedTime.growthSites);
  return {
    row: rule.row,
    against: rule.against,
    lastStartS,
    coversT2,
    equalStartS: readings?.equalStartS ?? null,
    equalStart: readings?.equalStart ?? null,
    fixedTime: readings?.fixedTime ?? null,
    ratios: axiRows
      .filter((row) => row.interval === "c7")
      .map((row) => ({
        id: row.id,
        overEqualStart: row.readings === null || equalGrowth === null ? null : row.readings.growthM3 / equalGrowth,
        overFixedTime: row.readings === null || fixedGrowth === null ? null : row.readings.growthM3 / fixedGrowth,
      })),
  };
}

/** Item 5's grid error: per arm and interval, the three increments, two observed orders and the last increment. */
export function v5GridError(axiRows: ReadonlyMap<string, V5AxiTableRow>, roster: V5Roster): V5GridErrorRecord[] {
  const records: V5GridErrorRecord[] = [];
  const ladders = new Map<string, V5AxiCase[]>();
  for (const row of roster.cases) {
    if (row.kind !== "solver-axi" || row.family !== "v5a") continue;
    const key = `${row.interval} ${String(row.facet)}`;
    ladders.set(key, [...(ladders.get(key) ?? []), row]);
  }
  for (const ladder of ladders.values()) {
    const rows = [...ladder].sort((left, right) => right.cellSizeM - left.cellSizeM);
    const ratios = rows.map((row) => {
      const scored = axiRows.get(row.id);
      return scored === undefined || scored.status !== "scored" || scored.readings === null ? null : scored.readings.ratio;
    });
    const increments = ratios.slice(1).map((fine, k) => (fine === null || ratios[k] === null ? null : v4Increment(fine, ratios[k] as number)));
    const orders = ratios.slice(2).map((fine, k) => (fine === null || ratios[k] === null || ratios[k + 1] === null ? null : v4ObservedOrder(ratios[k] as number, ratios[k + 1] as number, fine)));
    const first = rows[0] as V5AxiCase;
    records.push({ interval: first.interval, facet: first.facet, rows: rows.map((row) => row.id), ratios, increments, orders, lastIncrement: increments[increments.length - 1] ?? null });
  }
  return records;
}

/** Item 5's verdict, the literal reading, the v6 reason and item 7's controls. */
export function v5Verdict(oracleRows: ReadonlyMap<string, V5OracleTableRow>, axiRows: ReadonlyMap<string, V5AxiTableRow>, roster: V5Roster): V5Verdict {
  const rule = roster.verdict;
  const ratioOf = (id: string): number | null => {
    const row = axiRows.get(id);
    return row === undefined || row.status !== "scored" || row.readings === null ? null : row.readings.ratio;
  };
  const controlARows = new Set(rule.controlA.map((entry) => entry.row));
  const rowsNotScored: string[] = [];
  const failingChecks: string[] = [];
  for (const registered of roster.cases) {
    const row = registered.kind === "oracle" ? oracleRows.get(registered.id) : axiRows.get(registered.id);
    if (row === undefined) {
      rowsNotScored.push(`${registered.id} is missing`);
      continue;
    }
    if (row.status !== "scored") rowsNotScored.push(`${registered.id} is ${row.status}${row.refusal === null ? "" : ` (${row.refusal})`}`);
    for (const check of row.checks) {
      if (check.passed) continue;
      if (check.check === "S" && controlARows.has(registered.id)) continue;
      if (check.check === "O3" && registered.kind === "oracle" && !registered.o3Deciding) continue;
      failingChecks.push(`${registered.id} check ${String(check.check)}`);
    }
  }
  const o3Row = oracleRows.get(rule.o3Row);
  const o3 = { row: rule.o3Row, passed: o3Row?.checks.find((check) => check.check === "O3")?.passed === true };
  const controlA = rule.controlA.map(({ row, counterpart }) => {
    const scored = axiRows.get(row);
    const other = axiRows.get(counterpart);
    return {
      row,
      failsS: scored !== undefined && scored.checks.some((check) => check.check === "S" && !check.passed),
      ratio: scored?.readings?.ratio ?? null,
      startError: scored?.start?.startError ?? null,
      counterpart,
      counterpartPassesS: other !== undefined && other.checks.some((check) => check.check === "S" && check.passed),
    };
  });
  const bRatio = ratioOf(rule.controlB.row);
  const controlB = {
    row: rule.controlB.row,
    ratio: bRatio,
    outsideMark: bRatio !== null && !v5Inside(bRatio),
    counterparts: rule.controlB.counterparts.map((id) => ({ id, insideMark: ratioOf(id) !== null && v5Inside(ratioOf(id) as number) })),
  };
  const allFailAsRequired = controlA.every((entry) => entry.failsS && entry.counterpartPassesS) && controlB.outsideMark && controlB.counterparts.every((entry) => entry.insideMark);
  const clausesBeside = (ids: readonly string[]): { readonly rows: Array<{ readonly id: string; readonly ratio: number | null; readonly inside: boolean }>; readonly unmet: string[] } => {
    const rows = ids.map((id) => {
      const ratio = ratioOf(id);
      return { id, ratio, inside: ratio !== null && v5Inside(ratio) };
    });
    const unmet: string[] = [];
    for (const row of rows) if (!row.inside) unmet.push(`${row.id} reads ${row.ratio === null ? "no ratio" : String(row.ratio)}, not inside [0.9, 1.1]`);
    if (!o3.passed) unmet.push(`${rule.o3Row} fails O3`);
    if (failingChecks.length > 0) unmet.push(`failing checks: ${failingChecks.join(", ")}`);
    if (rowsNotScored.length > 0) unmet.push(`rows not scored: ${rowsNotScored.join("; ")}`);
    if (!allFailAsRequired) unmet.push("a control does not fail as item 7 requires (or its counterpart does not pass)");
    return { rows, unmet };
  };
  const mark = clausesBeside(rule.marked);
  const literal = clausesBeside(rule.literal);
  const v6Rows = rule.v6Rows.map((id) => {
    const ratio = ratioOf(id);
    return { id, ratio, inside: ratio === null ? null : v5Inside(ratio) };
  });
  const v6Failed = v6Rows.some((row) => row.inside === true);
  const met = mark.unmet.length === 0;
  return {
    met,
    g4Reading: met ? "met" : "unmet",
    marked: mark.rows,
    o3,
    failingChecks,
    rowsNotScored,
    controls: { a: controlA, b: controlB, allFailAsRequired, c: "control (c) runs in the suite (negative-controls.test.ts); its outcome is read from the exact npm.cmd test receipt" },
    unmetBecause: mark.unmet,
    literal: { met: literal.unmet.length === 0, rows: literal.rows, unmetBecause: literal.unmet },
    v6Reason: {
      rows: v6Rows,
      failed: v6Failed,
      statement: v6Failed
        ? "a case C v6 row at 0.04375 um reads inside the mark: the reason that the 10% mark at 0.35 um does not separate v6 from v7 failed, and V5 does not separate v6 from v7 on this case; the verdict does not change"
        : "neither case C v6 row at 0.04375 um reads inside the mark (or one has no ratio)",
    },
    detail: `V5 ${met ? "met" : "unmet"}${met ? "" : ` (${mark.unmet.join("; ")})`}; literal reading ${literal.unmet.length === 0 ? "met" : "unmet"}`,
  };
}

const V5_FORECAST_READING =
  "a forecast hits only when every clause holds on every row it names, counting a row only when every solve it reports converged and, for an " +
  "oracle row, every relaxation; ranges inclusive, \"below\" and \"under\" strict, values unrounded; F46 and F47 read v5s-c7 from an equal start; " +
  "F50's core-hours are the sum of the rows' wall times";

/** F46-F50 by the plan's marking rules. */
export function v5MarkForecast(
  forecast: V5Forecast,
  oracleRows: ReadonlyMap<string, V5OracleTableRow>,
  axiRows: ReadonlyMap<string, V5AxiTableRow>,
  stepping: V5SteppingReading,
  roster: V5Roster,
): V5ForecastMark {
  const mark = (clauses: number, inside: number, detail: string): V5ForecastMark => ({
    id: forecast.id,
    statement: forecast.statement,
    outcome: inside === clauses ? "hit" : "miss",
    reading: V5_FORECAST_READING,
    detail: `${inside} of ${clauses} clause(s) inside: ${detail}`,
    clauses,
    clausesInside: inside,
  });
  const steppingCounted = oracleRows.get(stepping.row)?.counted === true && oracleRows.get(stepping.against)?.counted === true;
  const rule = forecast.rule;
  switch (rule.kind) {
    case "stepping": {
      const parts = rule.clauses.map(({ reading, low, high }) => {
        const value = steppingCounted ? (reading === "xG" ? stepping.equalStart?.xG : stepping.equalStart?.xD) ?? null : null;
        return { inside: value !== null && value >= low && value <= high, text: `${reading} ${value === null ? "not counted" : String(value)} in [${String(low)}, ${String(high)}]` };
      });
      return mark(parts.length, parts.filter((part) => part.inside).length, parts.map((part) => part.text).join("; "));
    }
    case "ratios": {
      const parts = rule.clauses.map((clause) => {
        const row = axiRows.get(clause.row);
        const counted = row !== undefined && row.counted && row.readings !== null && (rule.over === "G" || steppingCounted);
        const value = !counted ? null : rule.over === "G" ? (row.readings as NonNullable<V5AxiTableRow["readings"]>).ratio : (stepping.ratios.find((entry) => entry.id === clause.row)?.overEqualStart ?? null);
        const inside = value !== null && (clause.below !== undefined ? value < clause.below : value >= (clause.low as number) && value <= (clause.high as number));
        const bound = clause.below !== undefined ? `below ${String(clause.below)}` : `in [${String(clause.low)}, ${String(clause.high)}]`;
        return { inside, text: `${clause.row} ${value === null ? "not counted" : String(value)} ${bound}` };
      });
      return mark(parts.length, parts.filter((part) => part.inside).length, `${rule.over === "G" ? "over G" : "over v5s-c7's equal-start growth"}: ${parts.map((part) => part.text).join("; ")}`);
    }
    case "wall-time": {
      let total = 0;
      const parts = roster.cases.map((registered) => {
        const row = registered.kind === "oracle" ? oracleRows.get(registered.id) : axiRows.get(registered.id);
        const counted = row !== undefined && row.counted && Number.isFinite(row.wallSeconds);
        if (counted) total += row.wallSeconds;
        return { counted, inside: counted && row.wallSeconds < rule.perRowSeconds, text: `${registered.id} ${counted ? `${row.wallSeconds.toFixed(1)} s` : "not counted"}` };
      });
      const totalInside = parts.every((part) => part.counted) && total < rule.totalSeconds;
      return mark(
        parts.length + 1,
        parts.filter((part) => part.inside).length + (totalInside ? 1 : 0),
        `${parts.map((part) => part.text).join("; ")}; sum ${total.toFixed(1)} s (${(total / 3600).toFixed(3)} core-hours) under ${String(rule.totalSeconds)} s: ${String(totalInside)}`,
      );
    }
  }
}

/** The table's refusals of its input (item 7's R; V4 item 10): duplicates, unknown and missing ids, unclean trees, mixed commits. */
export function v5InputProblems(inputs: readonly V5RowInput[], roster: V5Roster): string[] {
  const problems: string[] = [];
  const registered = new Set(roster.cases.map((row) => row.id));
  const byId = new Map<string, V5RowInput[]>();
  for (const input of inputs) {
    const id = String(input.row?.id);
    byId.set(id, [...(byId.get(id) ?? []), input]);
  }
  for (const [id, list] of byId) {
    if (!registered.has(id)) problems.push(`${id} is not a registered V5 row (${list.map((input) => input.source).join(", ")})`);
    else if (list.length > 1) problems.push(`${id} appears ${list.length} times (${list.map((input) => input.source).join(", ")})`);
  }
  const missing = roster.cases.filter((row) => !byId.has(row.id)).map((row) => row.id);
  if (missing.length > 0) problems.push(`${missing.length} registered row(s) missing (${missing.join(", ")})`);
  const unclean = inputs.filter((input) => input.row?.run?.clean !== true).map((input) => String(input.row?.id));
  if (unclean.length > 0) problems.push(`row(s) whose run block names a tree that was not clean (${unclean.join(", ")})`);
  const commits = new Map<string, string[]>();
  for (const input of inputs) {
    const commit = String(input.row?.run?.commit);
    commits.set(commit, [...(commits.get(commit) ?? []), String(input.row?.id)]);
  }
  if (commits.size > 1) problems.push(`rows ran at different commits (${[...commits].map(([commit, ids]) => `${commit}: ${ids.join(", ")}`).join("; ")})`);
  return problems;
}

/** The committed probe records the table reads (item 6): the runs extract and every comparison file the roster names. */
export function v5ScratchFiles(roster: V5Roster = V5_ROSTER): string[] {
  const files = new Set<string>([V5_RUNS_EXTRACT_FILE]);
  for (const row of roster.cases) {
    if (row.kind !== "solver-axi") continue;
    if (row.probe !== null) files.add(row.probe.file);
    if (row.nearTwin !== null) files.add(row.nearTwin.file);
  }
  return [...files].sort();
}

/** The roster's probe constants against the committed records: every ratio equals its file's results[index].ratioDm, and every oracle locator names an extract run. */
export function v5ScratchProblems(scratch: ReadonlyMap<string, unknown>, roster: V5Roster = V5_ROSTER): string[] {
  const problems: string[] = [];
  for (const row of roster.cases) {
    if (row.kind === "oracle") {
      if (row.probe === null) continue;
      const records = jsonAt(scratch.get(row.probe.file), ["runs", row.probe.run, "records"]);
      if (!Array.isArray(records) || records.length !== row.probe.updates) problems.push(`${row.id}: ${row.probe.file} does not hold run ${row.probe.run} to its ${row.probe.updates} updates`);
      continue;
    }
    for (const value of [row.probe, row.nearTwin]) {
      if (value === null) continue;
      const record = scratch.get(value.file);
      if (record === undefined) {
        problems.push(`${row.id}: the committed record ${value.file} was not read`);
        continue;
      }
      const committed = jsonAt(record, ["results", String(value.index), "ratioDm"]);
      if (!Object.is(committed, value.ratio)) problems.push(`${row.id}: the roster's ratio ${String(value.ratio)} is not ${value.source}'s ${String(committed)}`);
    }
  }
  return problems;
}

/**
 * The V5 table (items 5 to 9). `inputs` are every row record below --oracle and --in with its files as
 * read; `regression` check 11's four inputs (the V1-V3 and V1b fields, V4's nine rows' fields and events);
 * `scratch` the committed probe records by repository path (v5ScratchFiles: the runs extract and the
 * comparison files); `own` the table's commit, tree state and Node versions.
 */
export function assembleV5Table(
  inputs: readonly V5RowInput[],
  regression: null | { readonly v1v3: RegressionInput; readonly v1b: RegressionInput; readonly v4Fields: RegressionInput; readonly v4Events: RegressionInput; readonly v4Ids: readonly string[] },
  scratch: ReadonlyMap<string, unknown>,
  own: { readonly commit: string; readonly clean: boolean; readonly node?: string; readonly pinnedNode?: string; readonly regressionNodes?: readonly string[] },
  roster: V5Roster = V5_ROSTER,
): V5Table {
  const problems = v5InputProblems(inputs, roster);
  if (regression === null) problems.push("the regression comparison (check 11) is missing");
  problems.push(...v5ScratchProblems(scratch, roster));
  if (problems.length > 0) throw new Error(`refusing to assemble the V5 table: ${problems.join("; ")}`);
  const extract = scratch.get(V5_RUNS_EXTRACT_FILE);
  const check11 = regression as NonNullable<typeof regression>;
  const v1v3 = check11Regression(AXI_CASES.map((row) => row.id), check11.v1v3);
  const v1b = check11Regression(V1B_CASES.map((row) => row.id), check11.v1b);
  const v4Fields = check11Regression(check11.v4Ids, check11.v4Fields);
  const v4Events = check11Regression(check11.v4Ids, check11.v4Events);
  if (!v1v3.passed || !v1b.passed || !v4Fields.passed || !v4Events.passed) {
    throw new Error(
      `refusing to assemble the V5 table: check 11 does not hold (${v1v3.equal} of ${v1v3.registeredRows} V1-V3, ${v1b.equal} of ${v1b.registeredRows} V1b, ` +
        `${v4Fields.equal} and ${v4Events.equal} of ${v4Fields.registeredRows} V4 field and events files reproduce their committed digests): ` +
        `${[...v1v3.problems, ...v1b.problems, ...v4Fields.problems, ...v4Events.problems].slice(0, 5).join("; ")}`,
    );
  }
  const byId = new Map(inputs.map((input) => [input.row.id, input]));
  // R: a solver-axi row whose recorded oracle digest is not its oracle record's.
  const digestProblems: string[] = [];
  for (const registered of roster.cases) {
    if (registered.kind !== "solver-axi") continue;
    const row = byId.get(registered.id)?.row as V5AxiRowRecord | undefined;
    const oracle = byId.get(registered.oracle);
    if (row?.oracle?.rowSha256 !== oracle?.rowSha256) {
      digestProblems.push(`${registered.id} records oracle digest ${String(row?.oracle?.rowSha256)}, but ${registered.oracle}'s record is ${String(oracle?.rowSha256)}`);
    }
  }
  if (digestProblems.length > 0) throw new Error(`refusing to assemble the V5 table: ${digestProblems.slice(0, 5).join("; ")}`);
  const oracleScored = roster.cases
    .filter((row): row is V5OracleCase => row.kind === "oracle")
    .map((registered) => scoreV5OracleRow(registered, byId.get(registered.id) as V5RowInput, extract));
  // Item 6: an oracle row that differs from its probe run in any compared field stops the table.
  const differing = oracleScored.filter((row) => row.probe !== null && !row.probe.equal);
  if (differing.length > 0) {
    throw new Error(
      `refusing to assemble the V5 table: item 6 stops it, an oracle row differs from its probe run (${differing.map((row) => `${row.id}: ${row.probe?.first ?? ""}`).join("; ")}); ` +
        "diagnose the difference, and read the rows only after a dated plan entry says whether the default path changed",
    );
  }
  const oracleInputs = new Map(roster.cases.filter((row) => row.kind === "oracle").map((row) => [row.id, byId.get(row.id) as V5RowInput]));
  const steppingInput = oracleInputs.get(roster.verdict.stepping.row);
  const againstCase = roster.cases.find((row) => row.id === roster.verdict.stepping.against) as V5OracleCase;
  const againstInterval = harnessV5Interval(v5Records(oracleInputs.get(roster.verdict.stepping.against) as V5RowInput), againstCase.thresholdsSites);
  const steppingRecords = steppingInput === undefined ? [] : v5Records(steppingInput);
  const lastStart = steppingRecords[steppingRecords.length - 1]?.simTimeSeconds;
  if (againstInterval === null || lastStart === undefined || !(lastStart >= againstInterval.t2)) {
    throw new Error(`refusing to assemble the V5 table: ${roster.verdict.stepping.row} has no start at or after ${roster.verdict.stepping.against}'s t2 (${String(againstInterval?.t2)} s; last start ${String(lastStart)} s)`);
  }
  const axiScored = roster.cases
    .filter((row): row is V5AxiCase => row.kind === "solver-axi")
    .map((registered) => scoreV5AxiRow(registered, byId.get(registered.id) as V5RowInput, byId.get(registered.oracle)));
  const oracleById = new Map(oracleScored.map((row) => [row.id, row]));
  const axiById = new Map(axiScored.map((row) => [row.id, row]));
  const stepping = v5SteppingReading(oracleInputs, axiScored, roster);
  const pinned = own.pinnedNode === undefined ? null : own.pinnedNode.trim().replace(/^v?/, "v");
  const rowNodes = [...new Set(inputs.map((input) => String(input.row.run?.node)))].sort();
  const regressionNodes = [...new Set(own.regressionNodes ?? [])].sort();
  const axiAgreement = axiScored
    .filter((row) => row.probe !== null)
    .map((row) => ({ id: row.id, ratio: row.readings?.ratio ?? null, probe: (row.probe as NonNullable<V5AxiTableRow["probe"]>).ratio, relative: row.probe?.relative ?? null, within: row.probe?.within === true }));
  return {
    schema: V5_TABLE_SCHEMA,
    label: V5_LABEL,
    claimBoundary: V5_CLAIM_BOUNDARY,
    registeredRows: roster.cases.length,
    commit: own.commit,
    clean: own.clean,
    node: {
      pinned,
      table: own.node ?? null,
      rows: rowNodes,
      regression: regressionNodes,
      allOnPinned: pinned !== null && own.node === pinned && rowNodes.every((node) => node === pinned) && regressionNodes.length > 0 && regressionNodes.every((node) => node === pinned),
    },
    consumed: roster.cases.map((registered) => {
      const input = byId.get(registered.id) as V5RowInput;
      return { id: registered.id, source: input.source, rowSha256: input.rowSha256, fieldSha256: input.field?.sha256 ?? "", eventsSha256: input.events?.sha256 ?? "", commit: input.row.run.commit };
    }),
    oracleRows: oracleScored,
    axiRows: axiScored,
    stepping,
    verdict: v5Verdict(oracleById, axiById, roster),
    gridError: v5GridError(axiById, roster),
    estimate: {
      rows: roster.verdict.estimateRows.map((id) => {
        const row = axiById.get(id);
        const interval = row === undefined ? null : oracleById.get((roster.cases.find((entry) => entry.id === id) as V5AxiCase).oracle)?.intervalReading ?? null;
        return { id, value: row?.readings === null || row?.readings === undefined || interval === null || row.status !== "scored" ? null : interval.geometricGrowthM3 / row.readings.growthM3 - 1 };
      }),
      knownTerms: V5_ESTIMATE_TERMS,
    },
    forecasts: roster.forecasts.map((forecast) => v5MarkForecast(forecast, oracleById, axiById, stepping, roster)),
    agreement: {
      oracle: oracleScored.map((row) => row.probe).filter((row): row is V5OracleAgreement => row !== null),
      axi: axiAgreement,
      allWithin: axiAgreement.every((row) => row.within),
      diagnose: axiAgreement.filter((row) => !row.within).map((row) => row.id),
    },
    regression: { v1v3, v1b, v4Fields, v4Events },
    scope: V5_SCOPE,
    checksBySuite: V5_CHECKS_BY_SUITE,
    controlsExecutedBySuite: V5_SUITE_CONTROLS,
  };
}

// =============================================================================================
// January (WP4 January protocol, registered 2026-12-01 before any January code; items 1 and 5 to
// 10). The producer grows a candidate (or triggered conditional) row by solver-axi's growToTime to
// 8 s with its 4 s readout and writes V4's three files: the field file (the published states with
// their classes and laws, and check 5's two start fields), the events file (V4's per-solve records
// and, under slope, every facing cell's fill, t and g at every solve) and the row record (V4's
// extract with item 6's readings and V4's run block). The table reads the candidate rows below --in
// and V4's twelve control rows below --regression-v4, and recomputes every number it reports from
// the published bytes with checks.ts's copies (Rule 9), reading the probe's side from the committed
// probe records. Numerics and development evidence only: no physical or validation claim. Pure
// module: no Node APIs.

export const JAN_ROW_SCHEMA = "phase10-axisymmetric-jan-row-v1" as const;
export const JAN_EVENTS_SCHEMA = "phase10-axisymmetric-jan-events-v1" as const;
export const JAN_TABLE_SCHEMA = "phase10-axisymmetric-jan-table-v1" as const;

/** slope's record at one solve (item 1, check 12): every facing cell in index order, with its own fill, t and g at the solve. */
export interface JanSlopeEventRecord {
  readonly cells: readonly number[];
  readonly fills: readonly number[];
  readonly tilts: readonly number[];
  readonly g: readonly number[];
}

/** One solve of a January row in its events file: V4's record, and under slope its facing cells. */
export interface JanEventRecord extends V4EventRecord {
  readonly slope?: JanSlopeEventRecord;
}

export interface JanEventsFile {
  readonly schema: typeof JAN_EVENTS_SCHEMA;
  readonly label: typeof JAN_LABEL;
  readonly id: string;
  readonly arm: AxiArm;
  readonly measureOrder: readonly string[];
  readonly runOrder: readonly string[];
  readonly stepOrder: readonly string[];
  readonly events: readonly JanEventRecord[];
}

/** V4's run block (item 1): command, Node, host, start and end, peak resident memory, the commit and whether the tree was clean. */
export interface JanRunRecord extends AxiRunRecord {
  /** Node's resourceUsage().maxRSS at the row's end: the process's peak resident memory so far, KiB. */
  readonly peakResidentKiB: number;
  readonly commit: string;
  readonly clean: boolean;
  readonly treeAtStart: { readonly commit: string; readonly clean: boolean };
  readonly treeAtEnd: { readonly commit: string; readonly clean: boolean };
  /** Wall time of the growth, s (wallSeconds covers the whole row). */
  readonly growthSeconds: number;
}

/** Check 5's two starts (item 4): the first event's solve from u = 0, and the stepped solve from the constant arm's field at coefficient one. */
export interface JanStartCheckRecord {
  readonly fromZero: V4SolveSummary;
  readonly constantArm: { readonly arm: { readonly kind: "constant"; readonly alphaHK: number }; readonly solve: V4SolveSummary };
  readonly fromConstantArm: V4SolveSummary | null;
}

/** A per-solve count over the window: its time-weighted mean, its value at the 4 s and 8 s states' solves, and its largest value at any solve. */
export interface JanCountReading {
  readonly mean: JanWindowMean;
  readonly atReadout: number | null;
  readonly atEnd: number | null;
  readonly largest: number;
}

/** slope's g bins of one facing (item 6): counts at the 4 s and 8 s states' solves, and time-weighted over the window. */
export interface JanGBins {
  readonly atReadout: readonly number[] | null;
  readonly atEnd: readonly number[] | null;
  readonly mean: ReadonlyArray<number | null>;
}

/** Where a slope window lies (item 6): V4's rim top, the basal-up run at the axis, other basal-facing cells, prism-out, prism-in. */
export type JanLocation = "rim top" | "axis run" | "other basal" | "prism-out" | "prism-in";
export const JAN_LOCATIONS: readonly JanLocation[] = ["rim top", "axis run", "other basal", "prism-out", "prism-in"];

/** Item 6's readings of one row ("Reported, not deciding"), over 4 to 8 s and at the two states' solves. None decides a reading. */
export interface JanReadings {
  readonly fromS: number;
  readonly toS: number;
  readonly solves: number;
  readonly boundary: JanCountReading;
  readonly facing: JanCountReading;
  /** slope: facing cells with g under 0.1; all-top: every facing cell (each takes its facet law). */
  readonly facetLaw: JanCountReading;
  /** F55's quantity: the facet-law cells' time-weighted mean over the facing cells' (null without facing cells). */
  readonly facetLawShare: number | null;
  /** slope: facet-law cells whose window is one point; null under all-top. */
  readonly facetLawOnePoint: JanCountReading | null;
  /** Facing cells in runs V4's classification does not call top terraces. */
  readonly steppedCells: JanCountReading;
  readonly basalDown: JanCountReading;
  readonly prismIn: JanCountReading;
  /** slope: g by facing in bins from 0, 0.01, 0.1, 0.5, 0.9 and 0.99; null under all-top. */
  readonly gBins: null | { readonly edges: readonly number[]; readonly basal: JanGBins; readonly prism: JanGBins };
  /** slope: facing cells with g at least 0.1 at the solve's own fills whose g drops below 0.1 with the fills set to zero; null under all-top. */
  readonly dropWithoutFills: JanCountReading | null;
  /** slope: the share of windows a convex edge cuts before K, by location, time-weighted; null under all-top. */
  readonly convexCut: null | ReadonlyArray<{ readonly location: JanLocation; readonly cells: JanWindowMean; readonly cut: JanWindowMean; readonly share: number | null }>;
  /** V4 item 5's rim top on V4's classification: width in cells and metres, its outer cell's surface value and, on slope, its mean g. */
  readonly rimTop: V4RimTopWindow & { readonly widthMeanM: number | null; readonly meanG: JanWindowMean | null };
  /** Law switches between consecutive solves three ways: V4's classification, the arm's own law, and on slope g crossing 0.1. */
  readonly lawSwitches: { readonly v4: V4LawSwitches; readonly own: V4LawSwitches; readonly gCross: V4LawSwitches | null };
  /** slope's precondition count: solves starting from 4 to 8 s, and those with a facet-law cell; null under all-top. */
  readonly precondition: null | { readonly solvesInWindow: number; readonly solvesWithFacetLawCell: number };
}

export interface JanRowRecord {
  readonly schema: typeof JAN_ROW_SCHEMA;
  readonly label: typeof JAN_LABEL;
  readonly claimBoundary: string;
  readonly id: string;
  readonly case: JanCase;
  readonly kind: "timed-growth";
  /** The solver's own record of the arm, conditions, constants and outer faces. */
  readonly arm: AxiArm;
  readonly conditions: AxiConditionsRecord;
  readonly physics: AxiPhysicsRecord;
  readonly outer: AxiOuter;
  readonly grid: AxiSteadyRow["grid"];
  readonly startFilledCells: ReadonlyArray<readonly [number, number]>;
  readonly growth: V4RowRecord["growth"];
  readonly states: readonly V4StateRecord[];
  readonly startCheck: JanStartCheckRecord | null;
  readonly readings: JanReadings | null;
  readonly field: AxiFieldRecord;
  readonly events: { readonly file: string; readonly bytes: number; readonly sha256: string; readonly count: number };
  readonly run: JanRunRecord;
}

// ---------------------------------------------------------------------------------------------
// January producer.

export interface SolvedJanCase {
  readonly case: JanCase;
  readonly grid: AxiGrid;
  readonly startFilled: Uint8Array;
  readonly result: TimedGrowthResult | null;
  /** A thrown error out of growToTime (a zero conductance, a non-finite tilt): the row's failure. */
  readonly error: string | null;
  readonly growthSeconds: number;
}

/** V4 item 2's grid of a January row (V4's case, item 5). */
export function janGridSpec(row: Pick<JanCase, "cellSizeM" | "grid">): { readonly cellSizeM: number; readonly coreCellsR: number; readonly coreCellsZ: number; readonly extentRM: number; readonly extentZM: number } {
  return { cellSizeM: row.cellSizeM, coreCellsR: row.grid.coreCellsR, coreCellsZ: row.grid.coreCellsZ, extentRM: row.grid.extentRM, extentZM: row.grid.extentZM };
}

/**
 * The solver's arm of a January row; the floor arm is refused by name, since it is built only on its
 * trigger, and so is any arm but all-top and slope, so that a corner-basal arm never falls through
 * January's producer, which reads every arm but slope as all-top (follow-up item 1).
 */
export function janSolverArm(row: Pick<JanCase, "id" | "arm" | "built">): AxiArm {
  const arm = row.arm;
  if (!row.built || arm.kind === "all-top-floor") throw new Error(`${row.id}: the floor arm (all-top-floor) is built only on its trigger (January item 5); it is not built`);
  if (arm.kind !== "all-top" && arm.kind !== "slope") {
    throw new Error(`${row.id}: a January row grows the all-top or slope arm, not the ${arm.kind} arm (January item 1; a corner-basal row is solveCornerCase's, follow-up item 1)`);
  }
  return arm;
}

/** Grow a January row to its end time with its readout (items 3 and 4, V4's engine through growToTime). */
export function solveJanCase(row: JanCase): SolvedJanCase {
  const arm = janSolverArm(row);
  const grid = makeAxiGrid(janGridSpec(row));
  const startFilled = fillByCentre(grid, (rCells, zCells) => insideNominalBody(row.body, rCells, zCells));
  const began = performance.now();
  let result: TimedGrowthResult | null = null;
  let error: string | null = null;
  try {
    result = growToTime({ grid, filled: startFilled, arm, conditions: v4Conditions(), outer: row.outer, endTimeS: row.endTimeS, readoutTimesS: row.readoutTimesS });
  } catch (thrown) {
    error = message(thrown);
  }
  return { case: row, grid, startFilled, result, error, growthSeconds: (performance.now() - began) / 1000 };
}

/**
 * The field file's arrays (item 1): each published state's filled cells, fills, field and operator,
 * every cell's class and the law of the state's solve, then check 5's two start fields. A row whose
 * growth threw publishes none.
 */
export function janFieldArrays(solved: { readonly case: { readonly id: string }; readonly result: TimedGrowthResult | null }): Array<{ readonly name: string; readonly data: Float64Array }> {
  const arrays: Array<{ readonly name: string; readonly data: Float64Array }> = [];
  const result = solved.result;
  if (result === null) return arrays;
  for (const { name, state } of v4States(result)) {
    const stepped = state.stepped;
    if (stepped === undefined) throw new Error(`${solved.case.id}: the state ${name} carries no laws of its solve (a January state does)`);
    arrays.push({ name: `${name}.filled`, data: fromBytes(state.filled) });
    arrays.push({ name: `${name}.fill`, data: state.fill });
    arrays.push({ name: `${name}.u`, data: state.u });
    for (const array of V4_OPERATOR_ARRAY_NAMES) arrays.push({ name: `${name}.${array}`, data: state.operator[array] });
    arrays.push({ name: `${name}.class`, data: fromBytes(state.classification.cellClass) });
    arrays.push({ name: `${name}.law`, data: fromBytes(stepped.law) });
  }
  const start = result.steppedStartCheck;
  if (start !== undefined) {
    arrays.push({ name: "start.uFromZero", data: start.fromZero.u });
    if (start.fromConstantArm !== null) arrays.push({ name: "start.uFromConstantArm", data: start.fromConstantArm.u });
  }
  return arrays;
}

/** The events file of a grown January row: V4's records, with the measures at each solve from the rebuilt occupancy and its fills, and slope's facing cells. */
export function janEventsFile(solved: SolvedJanCase): JanEventsFile {
  const events = steppedEventRecords(solved.grid, solved.startFilled, solved.result);
  return {
    schema: JAN_EVENTS_SCHEMA,
    label: JAN_LABEL,
    id: solved.case.id,
    arm: janSolverArm(solved.case),
    measureOrder: [...V4_MEASURE_ORDER],
    runOrder: [...V4_RUN_ORDER],
    stepOrder: [...V4_STEP_ORDER],
    events,
  };
}

/**
 * A grown stepped row's per-solve records (January's events-file body, shared by the follow-up's
 * corner-basal rows): V4's records, with the measures at each solve from the occupancy rebuilt from the
 * start cells and the recorded completions and its fills, and slope's facing cells.
 */
function steppedEventRecords(grid: AxiGrid, startFilled: Uint8Array, result: TimedGrowthResult | null): JanEventRecord[] {
  const events: JanEventRecord[] = [];
  if (result !== null) {
    const occupancy = Uint8Array.from(startFilled);
    const fill = new Float64Array(grid.nr * grid.nz);
    for (const event of result.events) {
      const cells = Array.from(event.fills.cells);
      const values = Array.from(event.fills.values);
      cells.forEach((p, k) => {
        fill[p] = values[k] as number;
      });
      const measures = shapeCodes(v4Shape(grid, occupancy, fill));
      for (const p of cells) fill[p] = 0;
      const slope = event.slope;
      events.push({
        index: event.index,
        timeS: event.timeS,
        stepS: event.stepS,
        end: event.end,
        heldAtOne: event.heldAtOne,
        solve: eventSolveRecord(event.solve),
        boundaryCells: event.boundaryCells,
        completedVolumeHalfM3: event.completedVolumeHalfM3,
        partialVolumeHalfM3: event.partialVolumeHalfM3,
        creditHalfM3: event.creditHalfM3,
        completed: event.completed.map(([i, j, f]) => [i, j, f] as const),
        fills: { cells, values },
        measures,
        topRuns: event.topRuns.map((run) => [run.kind, run.line, run.first, run.last, run.firstEnd, run.lastEnd]),
        rimTop: event.rimTop === null ? null : [event.rimTop.outerCell[0], event.rimTop.outerCell[1], event.rimTop.surface],
        newtonSteps:
          event.newtonSteps === null
            ? null
            : event.newtonSteps.map((step) => [
                step.outerMeasure,
                step.balance,
                step.uptakeHalf,
                step.scaledTarget,
                step.sumTarget,
                step.innerConverged ? 1 : 0,
                step.innerIterations,
                step.innerRestarts,
                step.innerScaledResidualNorm,
                step.innerResidualSum,
              ]),
        ...(slope === undefined ? {} : { slope: { cells: Array.from(slope.cells), fills: Array.from(slope.fills), tilts: Array.from(slope.tilts), g: Array.from(slope.g) } }),
      });
      for (const [i, j] of event.completed) occupancy[i + grid.nr * j] = 1;
    }
  }
  return events;
}

/** One solve of a January row as item 6's readings use it, from the harness's own classification and copies. */
export interface JanSolveSample {
  readonly timeS: number;
  readonly boundary: number;
  readonly facing: number;
  readonly facetLaw: number;
  readonly facetLawOnePoint: number;
  readonly stepped: number;
  readonly basalDown: number;
  readonly prismIn: number;
  /** Kink and concave cells by V4's classes (the follow-up's item 6 readings; January's readings do not read them). */
  readonly kink: number;
  readonly concave: number;
  /** slope: counts of g by facing in item 6's bins; null under all-top. */
  readonly gBasal: readonly number[] | null;
  readonly gPrism: readonly number[] | null;
  readonly dropWithoutFills: number | null;
  /** slope: per location, the facing cells and those a convex edge cut before K; null under all-top. */
  readonly convex: null | ReadonlyArray<readonly [number, number]>;
  /** V4's rim top: width in cells, outer cell, its surface value from the solver's record (null when the record's outer cell differs) and, on slope, its mean g. */
  readonly rimTop: null | { readonly width: number; readonly outerCell: readonly [number, number]; readonly surface: number | null; readonly meanG: number | null };
}

export interface JanTrajectory {
  readonly samples: readonly JanSolveSample[];
  /** all-top: every run (each a top terrace) against the solver's recorded runs (check 12); slope: V4's top runs against the recorded ones (a record). */
  readonly runs: { readonly compared: number; readonly disagreeing: number; readonly first: string | null };
  readonly measures: { readonly compared: number; readonly disagreeing: number; readonly first: string | null };
  /** slope: the copy's t and g, and the recorded fills, against the solver's at every solve (check 12); null under all-top. */
  readonly slope: null | { readonly solves: number; readonly cells: number; readonly disagreeing: number; readonly first: string | null };
  readonly rimTopDisagreements: number;
  readonly lawSwitches: JanReadings["lawSwitches"];
  /** The occupancy at each solve asked for. */
  readonly occupancyAt: ReadonlyMap<number, Uint8Array>;
  /** slope: the copy's g on every cell at each solve asked for, from that occupancy and the recorded fills. */
  readonly gAt: ReadonlyMap<number, Float64Array>;
  readonly finalOccupancy: Uint8Array;
  /** A completion that is not an empty cell of the grid, or a non-finite tilt, which stops the reading. */
  readonly problem: string | null;
}

/**
 * Replays a January row's events (items 3, 6 and 8): the occupancy rebuilt from the start cells and
 * the recorded completions; each solve classified by the harness (V4's classes and runs, all-top's
 * every run a top terrace, the rim top on V4's classification); under slope every facing cell's
 * window, t and g from that occupancy and the recorded fills (and again with the fills set to zero),
 * compared with the solver's record bit for bit; V4 item 5's measures recomputed; and the per-solve
 * readings of item 6.
 */
export function janTrajectory(
  grid: HarnessGrid,
  arm: AxiArm,
  startCells: ReadonlyArray<readonly [number, number]>,
  events: readonly JanEventRecord[],
  wantAt: readonly number[],
): JanTrajectory {
  // January's two arms and the follow-up's corner-basal, each named; any other kind is refused by name.
  if (arm.kind !== "all-top" && arm.kind !== "slope" && arm.kind !== "corner-basal") {
    throw new Error(`January trajectory: the ${arm.kind} arm is neither a January arm nor the follow-up's corner-basal`);
  }
  const { nr, nz } = grid;
  const n = nr * nz;
  const { classes, laws } = HARNESS_TERRACE_CODES;
  const slope = arm.kind === "slope";
  const windowCells = arm.kind === "slope" ? harnessSlopeWindowCells(grid.cellSizeM, arm.tiltWindowM) : 0;
  const occupancy = new Uint8Array(n);
  for (const [i, j] of startCells) occupancy[i + nr * j] = 1;
  const fill = new Float64Array(n);
  const zero = new Float64Array(n);
  const samples: JanSolveSample[] = [];
  const occupancyAt = new Map<number, Uint8Array>();
  const gAt = new Map<number, Float64Array>();
  const switchesV4 = new V4LawSwitchCounter();
  const switchesOwn = new V4LawSwitchCounter();
  const switchesG = new V4LawSwitchCounter();
  let runsDisagreeing = 0;
  let firstRun: string | null = null;
  let measuresDisagreeing = 0;
  let firstMeasure: string | null = null;
  let slopeCells = 0;
  let slopeDisagreeing = 0;
  let firstSlope: string | null = null;
  let rimTopDisagreements = 0;
  let problem: string | null = null;
  for (const event of events) {
    if (wantAt.includes(event.index)) occupancyAt.set(event.index, Uint8Array.from(occupancy));
    const { cells, values } = event.fills;
    cells.forEach((p, k) => {
      fill[p] = values[k] as number;
    });
    const measures = shapeCodes(v4Shape(grid, occupancy, fill));
    if (measures.some((value, k) => !Object.is(value, event.measures[k]))) {
      measuresDisagreeing++;
      firstMeasure ??= `solve ${event.index}: recorded ${JSON.stringify(event.measures)}, recomputed ${JSON.stringify(measures)}`;
    }
    const registered = harnessClassifyTerraces(nr, nz, occupancy);
    let boundary = 0;
    let facing = 0;
    let basalDown = 0;
    let prismIn = 0;
    let kink = 0;
    let concave = 0;
    for (let p = 0; p < n; p++) {
      if (registered.boundary[p] !== 1) continue;
      boundary++;
      const kind = registered.cellClass[p] as number;
      if (kind === classes.basalUp || kind === classes.basalDown || kind === classes.prismOut || kind === classes.prismIn) facing++;
      if (kind === classes.basalDown) basalDown++;
      if (kind === classes.prismIn) prismIn++;
      if (kind === classes.kink) kink++;
      if (kind === classes.concave) concave++;
    }
    let stepped = 0;
    for (const run of registered.runs) if (!run.top) stepped += run.last - run.first + 1;
    // The law-bearing classification, every arm named: all-top's is every run a top terrace; the
    // follow-up's corner-basal is all-top's with the basal law on kink and concave cells (the same runs);
    // slope's runs are V4's, a record.
    const lawBearing = janLawBearingClassification(arm.kind, nr, nz, occupancy);
    const mine = harnessTopRunCodes(lawBearing ?? registered);
    const theirs = event.topRuns.map((run) => [...run]);
    if (JSON.stringify(mine) !== JSON.stringify(theirs)) {
      runsDisagreeing++;
      firstRun ??= `solve ${event.index}: recorded ${JSON.stringify(theirs)}, harness ${JSON.stringify(mine)}`;
    }
    const rim = harnessRimTop(registered);
    let rimSurface: number | null = null;
    if (rim !== null) {
      const recorded = event.rimTop;
      const same = recorded !== null && recorded[0] === rim.last && recorded[1] === rim.line;
      if (!same) rimTopDisagreements++;
      rimSurface = same ? (recorded as readonly [number, number, number])[2] : null;
    } else if (event.rimTop !== null) {
      rimTopDisagreements++;
    }
    const ownLaw = lawBearing === null ? harnessSlopeLawCodes(registered.cellClass) : lawBearing.law;
    switchesV4.add(registered.law, registered.boundary);
    switchesOwn.add(ownLaw, registered.boundary);
    let facetLaw = facing;
    let facetLawOnePoint = 0;
    let gBasal: number[] | null = null;
    let gPrism: number[] | null = null;
    let dropWithoutFills: number | null = null;
    let convex: Array<[number, number]> | null = null;
    let rimMeanG: number | null = null;
    if (slope) {
      let now: ReturnType<typeof harnessSlopeCells>;
      let bare: ReturnType<typeof harnessSlopeCells>;
      try {
        now = harnessSlopeCells(grid, occupancy, fill, registered, windowCells);
        bare = harnessSlopeCells(grid, occupancy, zero, registered, windowCells);
      } catch (thrown) {
        problem ??= `solve ${event.index}: ${message(thrown)}`;
        break;
      }
      if (wantAt.includes(event.index)) gAt.set(event.index, now.gByCell);
      // Check 12: the solver's record of every facing cell's fill, t and g at this solve, bit for bit.
      const recorded = event.slope;
      const listed = now.cells.length;
      slopeCells += listed;
      if (recorded === undefined) {
        slopeDisagreeing += Math.max(1, listed);
        firstSlope ??= `solve ${event.index}: the events file records no facing cells`;
      } else if (recorded.cells.length !== listed || recorded.cells.some((p, k) => p !== now.cells[k])) {
        slopeDisagreeing += Math.max(1, listed, recorded.cells.length);
        firstSlope ??= `solve ${event.index}: recorded facing cells ${JSON.stringify(recorded.cells.slice(0, 8))}..., harness ${JSON.stringify(Array.from(now.cells.slice(0, 8)))}...`;
      } else {
        for (let k = 0; k < listed; k++) {
          const p = now.cells[k] as number;
          const fillSame = Object.is(recorded.fills[k], fill[p]);
          const tiltSame = Object.is(recorded.tilts[k], now.tilt[k]);
          const gSame = Object.is(recorded.g[k], now.g[k]);
          if (fillSame && tiltSame && gSame) continue;
          slopeDisagreeing++;
          firstSlope ??=
            `solve ${event.index}, cell ${p}: recorded fill ${String(recorded.fills[k])}, t ${String(recorded.tilts[k])}, g ${String(recorded.g[k])}; ` +
            `harness fill ${String(fill[p])}, t ${String(now.tilt[k])}, g ${String(now.g[k])}`;
        }
      }
      // Item 6's per-solve readings under slope.
      gBasal = [0, 0, 0, 0, 0, 0];
      gPrism = [0, 0, 0, 0, 0, 0];
      facetLaw = 0;
      dropWithoutFills = 0;
      const rimCells = new Set<number>();
      if (rim !== null) for (let i = rim.first; i <= rim.last; i++) rimCells.add(i + nr * rim.line);
      const axisRun = new Set<number>();
      for (const run of registered.runs) {
        if (run.kind !== classes.basalUp || run.first !== 0) continue;
        for (let i = run.first; i <= run.last; i++) axisRun.add(i + nr * run.line);
      }
      convex = JAN_LOCATIONS.map(() => [0, 0] as [number, number]);
      const gLaw = new Uint8Array(n);
      for (let k = 0; k < listed; k++) {
        const p = now.cells[k] as number;
        const kind = now.classes[k] as number;
        const g = now.g[k] as number;
        const basal = kind === classes.basalUp || kind === classes.basalDown;
        (basal ? gBasal : gPrism)[janGBin(g)]++;
        if (g < JAN_FACET_LAW_G) {
          facetLaw++;
          if (now.points[k] === 1) facetLawOnePoint++;
          gLaw[p] = basal ? laws.basal : laws.prism;
        } else if ((bare.g[k] as number) < JAN_FACET_LAW_G) {
          dropWithoutFills++;
        }
        const location = rimCells.has(p) ? 0 : axisRun.has(p) ? 1 : basal ? 2 : kind === classes.prismOut ? 3 : 4;
        const entry = convex[location] as [number, number];
        entry[0]++;
        if (now.convex[k] === 1) entry[1]++;
      }
      switchesG.add(gLaw, registered.boundary);
      if (rim !== null) {
        let sum = 0;
        for (let i = rim.first; i <= rim.last; i++) sum += now.gByCell[i + nr * rim.line] as number;
        rimMeanG = sum / (rim.last - rim.first + 1);
      }
    }
    samples.push({
      timeS: event.timeS,
      boundary,
      facing,
      facetLaw,
      facetLawOnePoint,
      stepped,
      basalDown,
      prismIn,
      kink,
      concave,
      gBasal,
      gPrism,
      dropWithoutFills,
      convex,
      rimTop: rim === null ? null : { width: rim.last - rim.first + 1, outerCell: [rim.last, rim.line], surface: rimSurface, meanG: rimMeanG },
    });
    for (const p of cells) fill[p] = 0;
    for (const [i, j] of event.completed) {
      const p = i + nr * j;
      if (!Number.isSafeInteger(i) || !Number.isSafeInteger(j) || i < 0 || j < 0 || i >= nr || j >= nz || occupancy[p] === 1) {
        problem ??= `completion (${String(i)}, ${String(j)}) at event ${event.index} is not an empty cell`;
        continue;
      }
      occupancy[p] = 1;
    }
  }
  return {
    samples,
    runs: { compared: events.length, disagreeing: runsDisagreeing, first: firstRun },
    measures: { compared: events.length, disagreeing: measuresDisagreeing, first: firstMeasure },
    slope: slope ? { solves: events.length, cells: slopeCells, disagreeing: slopeDisagreeing, first: firstSlope } : null,
    rimTopDisagreements,
    lawSwitches: { v4: switchesV4.result(), own: switchesOwn.result(), gCross: slope ? switchesG.result() : null },
    occupancyAt,
    gAt,
    finalOccupancy: occupancy,
    problem,
  };
}

/**
 * The law-bearing classification of a stepped arm at an occupancy, every arm named (follow-up item 1):
 * all-top's (every run a top terrace), corner-basal's (all-top's with the basal law on kink and concave
 * cells), and none under slope, whose runs are V4's, a record. Any other kind is refused by name.
 */
function janLawBearingClassification(kind: string, nr: number, nz: number, occupancy: ArrayLike<number>): HarnessTerraceClassification | null {
  switch (kind) {
    case "all-top":
      return harnessAllTopClassification(nr, nz, occupancy);
    case "corner-basal":
      return harnessCornerBasalClassification(nr, nz, occupancy);
    case "slope":
      return null;
    default:
      throw new Error(`January trajectory: the ${kind} arm has no law-bearing classification`);
  }
}

/**
 * Item 6's readings of a row from its trajectory: the window from the readout to the end time (4 to
 * 8 s on every registered row), and the readout's and the end time's solves.
 */
export function janReadingsOf(
  trajectory: JanTrajectory,
  row: Pick<JanCase, "endTimeS" | "readoutTimesS" | "cellSizeM">,
  slope: boolean,
  stateEvents: { readonly readout: number | null; readonly end: number | null },
): JanReadings {
  const samples = trajectory.samples;
  const times = samples.map((sample) => sample.timeS);
  const fromS = row.readoutTimesS[0] ?? 0;
  const toS = row.endTimeS;
  const count = (pick: (sample: JanSolveSample) => number): JanCountReading => {
    const values = samples.map(pick);
    return {
      mean: janWindowMean(times, values, row.endTimeS, fromS, toS),
      atReadout: stateEvents.readout === null ? null : (values[stateEvents.readout] ?? null),
      atEnd: stateEvents.end === null ? null : (values[stateEvents.end] ?? null),
      largest: values.reduce((most, value) => Math.max(most, value), 0),
    };
  };
  const facing = count((sample) => sample.facing);
  const facetLaw = count((sample) => sample.facetLaw);
  const bins = (pick: (sample: JanSolveSample) => readonly number[] | null): JanGBins => ({
    atReadout: stateEvents.readout === null ? null : [...(pick(samples[stateEvents.readout] as JanSolveSample) ?? [])],
    atEnd: stateEvents.end === null ? null : [...(pick(samples[stateEvents.end] as JanSolveSample) ?? [])],
    mean: JAN_G_BIN_EDGES.map((_, b) => janWindowMean(times, samples.map((sample) => (pick(sample) as readonly number[])[b] as number), row.endTimeS, fromS, toS).mean),
  });
  const rimWindow = v4RimTopWindow(
    samples.map((sample) => ({ timeS: sample.timeS, width: sample.rimTop === null ? null : sample.rimTop.width, surface: sample.rimTop === null ? null : sample.rimTop.surface })),
    row.endTimeS,
    fromS,
    toS,
  );
  let solvesInWindow = 0;
  let solvesWithFacetLawCell = 0;
  for (const sample of samples) {
    if (!(sample.timeS >= fromS && sample.timeS <= toS)) continue;
    solvesInWindow++;
    if (sample.facetLaw > 0) solvesWithFacetLawCell++;
  }
  return {
    fromS,
    toS,
    solves: samples.length,
    boundary: count((sample) => sample.boundary),
    facing,
    facetLaw,
    facetLawShare: facing.mean.mean === null || facetLaw.mean.mean === null || !(facing.mean.mean > 0) ? null : facetLaw.mean.mean / facing.mean.mean,
    facetLawOnePoint: slope ? count((sample) => sample.facetLawOnePoint) : null,
    steppedCells: count((sample) => sample.stepped),
    basalDown: count((sample) => sample.basalDown),
    prismIn: count((sample) => sample.prismIn),
    gBins: slope ? { edges: [...JAN_G_BIN_EDGES], basal: bins((sample) => sample.gBasal), prism: bins((sample) => sample.gPrism) } : null,
    dropWithoutFills: slope ? count((sample) => sample.dropWithoutFills ?? 0) : null,
    convexCut: slope
      ? JAN_LOCATIONS.map((location, k) => {
          const cells = janWindowMean(times, samples.map((sample) => (sample.convex?.[k]?.[0] ?? 0)), row.endTimeS, fromS, toS);
          const cut = janWindowMean(times, samples.map((sample) => (sample.convex?.[k]?.[1] ?? 0)), row.endTimeS, fromS, toS);
          return { location, cells, cut, share: cells.mean === null || cut.mean === null || !(cells.mean > 0) ? null : cut.mean / cells.mean };
        })
      : null,
    rimTop: {
      ...rimWindow,
      widthMeanM: rimWindow.widthMean === null ? null : rimWindow.widthMean * row.cellSizeM,
      meanG: slope ? janWindowMean(times, samples.map((sample) => (sample.rimTop === null ? null : sample.rimTop.meanG)), row.endTimeS, fromS, toS) : null,
    },
    lawSwitches: trajectory.lawSwitches,
    precondition: slope ? { solvesInWindow, solvesWithFacetLawCell } : null,
  };
}

/** Assemble a January row record from a solved row, its events file and the two files' digests (item 1's extract). */
export function assembleJanRow(
  solved: SolvedJanCase,
  eventsFile: JanEventsFile,
  field: AxiFieldRecord,
  events: { readonly file: string; readonly bytes: number; readonly sha256: string },
  run: JanRunRecord,
): JanRowRecord {
  const row = solved.case;
  const arm = janSolverArm(row);
  const records = eventsFile.events;
  const parts = steppedRowParts(solved, row, arm, records);
  const readings = parts.trajectory === null ? null : janReadingsOf(parts.trajectory, row, arm.kind === "slope", parts.stateEvents);
  return {
    schema: JAN_ROW_SCHEMA,
    label: JAN_LABEL,
    claimBoundary: JAN_CLAIM_BOUNDARY,
    id: row.id,
    case: row,
    kind: "timed-growth",
    arm: parts.arm,
    conditions: parts.conditions,
    physics: parts.physics,
    outer: parts.outer,
    grid: parts.grid,
    startFilledCells: parts.startFilledCells,
    growth: parts.growth,
    states: parts.states,
    startCheck: parts.startCheck,
    readings,
    field,
    events: { ...events, count: records.length },
    run,
  };
}

/**
 * The parts of a stepped row record that January's rows and the follow-up's corner-basal rows share
 * (January item 1's extract): the solver's own record of the arm, conditions, constants and outer
 * faces, the grid, the start cells, the growth summary, the published states and check 5's two starts,
 * and the replay of the events from which each protocol's own readings are computed.
 */
interface SteppedRowParts {
  readonly arm: AxiArm;
  readonly conditions: AxiConditionsRecord;
  readonly physics: AxiPhysicsRecord;
  readonly outer: AxiOuter;
  readonly grid: AxiSteadyRow["grid"];
  readonly startFilledCells: Array<[number, number]>;
  readonly growth: V4RowRecord["growth"];
  readonly states: V4StateRecord[];
  readonly startCheck: JanStartCheckRecord | null;
  /** The replay of the events (January's trajectory); null when the growth threw. */
  readonly trajectory: JanTrajectory | null;
  /** The solves of the readout and the final state. */
  readonly stateEvents: { readonly readout: number | null; readonly end: number | null };
}

function steppedRowParts(
  solved: { readonly grid: AxiGrid; readonly startFilled: Uint8Array; readonly result: TimedGrowthResult | null; readonly error: string | null },
  row: Pick<JanCase, "cellSizeM" | "grid" | "outer" | "endTimeS" | "readoutTimesS">,
  arm: AxiArm,
  records: readonly JanEventRecord[],
): SteppedRowParts {
  const { grid, result } = solved;
  const harness = harnessGrid(janGridSpec(row));
  const startCells = cellList(grid, solved.startFilled);
  const states: V4StateRecord[] = [];
  let trajectory: JanTrajectory | null = null;
  let stateEvents: SteppedRowParts["stateEvents"] = { readout: null, end: null };
  if (result !== null) {
    const published = v4States(result);
    trajectory = janTrajectory(harness, arm, startCells, records, []);
    stateEvents = {
      readout: published.find(({ name }) => name === "readout")?.state.eventIndex ?? null,
      end: published.find(({ name }) => name === "final")?.state.eventIndex ?? null,
    };
    for (const { name, state } of published) {
      let filledCells = 0;
      let partialCells = 0;
      let partialAtOne = 0;
      for (let p = 0; p < state.fill.length; p++) {
        if (state.filled[p] === 1) filledCells++;
        const f = state.fill[p] as number;
        if (f !== 0) partialCells++;
        if (f >= 1 - 1e-12) partialAtOne++;
      }
      states.push({
        name,
        timeS: state.timeS,
        eventIndex: state.eventIndex,
        heldAtOne: state.heldAtOne,
        filledCells,
        partialCells,
        partialAtOne,
        ledger: { ...state.ledger },
        shape: v4ShapeProfile(grid, state.filled, state.fill),
        coreMargin: v4CoreMargin(grid, state.filled, state.fill),
        rimTop: rimTopRecord(harnessClassifyTerraces(grid.nr, grid.nz, state.filled), state.surface),
      });
    }
  }
  const largest = { outerMeasure: 0, balance: 0, uptakeErrorBound: 0 };
  let newtonTotal = 0;
  let newtonLargest = 0;
  let anyNewton = false;
  for (const event of records) {
    if (event.solve.newton !== null) {
      anyNewton = true;
      newtonTotal += event.solve.newton.steps;
      newtonLargest = Math.max(newtonLargest, event.solve.newton.steps);
    }
    if (!event.solve.converged) continue;
    largest.outerMeasure = Math.max(largest.outerMeasure, event.solve.relativeScaledResidual);
    largest.balance = Math.max(largest.balance, event.solve.balance);
    largest.uptakeErrorBound = Math.max(largest.uptakeErrorBound, event.solve.uptakeErrorBound);
  }
  const start = result?.steppedStartCheck;
  const startCheck: JanStartCheckRecord | null =
    start === undefined
      ? null
      : {
          fromZero: solveSummary(start.fromZero),
          constantArm: { arm: { kind: "constant", alphaHK: start.constantArm.arm.alphaHK }, solve: solveSummary(start.constantArm.result) },
          fromConstantArm: start.fromConstantArm === null ? null : solveSummary(start.fromConstantArm),
        };
  return {
    arm: result === null ? arm : result.arm,
    conditions: result === null ? v4Conditions() : result.conditions,
    physics: result === null ? axiPhysics(v4Conditions()) : result.physics,
    outer: result === null ? row.outer : result.outer,
    grid: gridRecord(grid),
    startFilledCells: startCells,
    growth: {
      status: result === null ? "error" : result.status,
      failure: result === null ? solved.error : result.failure,
      endTimeS: result === null ? row.endTimeS : result.endTimeS,
      readoutTimesS: result === null ? row.readoutTimesS : result.readoutTimesS,
      innerBalanceFloor: result === null ? null : result.innerBalanceFloor,
      startRadiusM: result === null ? null : result.startRadiusM,
      events: records.length,
      completions: records.reduce((sum, event) => sum + event.completed.length, 0),
      heldAtOne: records.reduce((sum, event) => sum + event.heldAtOne, 0),
      newtonSteps: anyNewton ? { total: newtonTotal, largestPerSolve: newtonLargest } : null,
      innerIterations: records.reduce((sum, event) => sum + event.solve.iterations, 0),
      restarts: records.reduce((sum, event) => sum + event.solve.restarts, 0),
      largest,
      ledger: result === null ? null : { ...result.ledger },
    },
    states,
    startCheck,
    trajectory,
    stateEvents,
  };
}

// ---------------------------------------------------------------------------------------------
// January table: each row scored (identity, files, checks 1, 2, 3, 5, 7, 8, 12 and 13, item 6's
// readings, item 7's probe agreement), V4's twelve controls scored by V4's own scorer, then G5's
// reading of each candidate, conditional arm and control (item 6), the isolation reading, the
// triggers (item 5), check 11, F51-F58 (item 7) and the table's refusals (item 10).

/** A January row record as the table reads it, with its two files as read. */
export interface JanRowInput {
  readonly source: string;
  readonly rowSha256: string;
  readonly row: JanRowRecord;
  readonly field: AxiRowInput["field"];
  readonly events: null | { readonly sha256: string; readonly bytes: number; readonly record: JanEventsFile };
}

/** Item 7's probe agreement of one row: L, R0, D, H0 and V at 4 s and 8 s, the solve count and event times, bit for bit. */
export interface JanProbeAgreementRow {
  readonly id: string;
  readonly file: string;
  readonly values: ReadonlyArray<{
    readonly timeS: number;
    readonly measure: "L" | "R0" | "D" | "H0" | "V";
    readonly solver: number | null;
    readonly probe: number | null;
    readonly relative: number | null;
    readonly equal: boolean;
  }>;
  readonly solves: { readonly solver: number; readonly probe: number | null; readonly equal: boolean };
  /** Each event's start time, step and completion count against the probe's; times decide, steps and counts are reported. */
  readonly events: { readonly compared: number; readonly timesDiffer: number; readonly stepsDiffer: number; readonly completionsDiffer: number; readonly largestTimeRelative: number; readonly first: string | null };
  readonly allEqual: boolean;
  readonly largestRelative: number | null;
  /** A difference above 1e-6 relative, a missing value or a different count: diagnosed before the table is read, both values reported. */
  readonly diagnose: boolean;
}

export interface JanTableRow {
  readonly id: string;
  readonly family: JanCase["family"];
  readonly role: JanCase["role"];
  readonly cellTag: string;
  readonly cellSizeM: number;
  readonly heldOut: boolean;
  readonly description: string;
  readonly status: V4RowStatus;
  readonly refusal: string | null;
  readonly failure: string | null;
  readonly source: string;
  readonly rowSha256: string;
  readonly states: readonly V4TableState[];
  readonly checks: readonly CheckResult[];
  readonly checksPassed: boolean;
  readonly solves: V4TableRow["solves"];
  /**
   * Check 5's two starts (item 4), each uptake recomputed with the copy at its own field, and the order
   * argument's quantity at the solution from u = 0: on all-top the largest alphaHK(s*) F over its facing
   * cells (F their window F, V4 item 3), on slope the largest c(s*), which is at most one.
   */
  readonly startCheck: null | {
    readonly uptakeFromZero: number;
    readonly uptakeFromConstantArm: number | null;
    readonly relativeDifference: number | null;
    readonly orderArgument: { readonly quantity: string; readonly largest: number | null; readonly cell: readonly [number, number] | null; readonly atMostOne: boolean | null };
  };
  readonly readings: JanReadings | null;
  readonly probe: JanProbeAgreementRow | null;
  readonly stall: null | { readonly signature: boolean; readonly detail: string };
  readonly wallSeconds: number;
  readonly peakResidentKiB: number | null;
}

function janBase(registered: JanCase): Pick<JanTableRow, "id" | "family" | "role" | "cellTag" | "cellSizeM" | "heldOut" | "description"> {
  return {
    id: registered.id,
    family: registered.family,
    role: registered.role,
    cellTag: registered.cellTag,
    cellSizeM: registered.cellSizeM,
    heldOut: registered.heldOut,
    description: registered.description,
  };
}

function janUnscored(registered: JanCase, input: JanRowInput, status: V4RowStatus, refusal: string | null, failure: string | null): JanTableRow {
  const run = input.row?.run;
  return {
    ...janBase(registered),
    status,
    refusal,
    failure,
    source: input.source,
    rowSha256: input.rowSha256,
    states: [],
    checks: [],
    checksPassed: false,
    solves: null,
    startCheck: null,
    readings: null,
    probe: null,
    stall: null,
    wallSeconds: Number.isFinite(run?.wallSeconds) ? run.wallSeconds : Number.NaN,
    peakResidentKiB: Number.isFinite(run?.peakResidentKiB) ? run.peakResidentKiB : null,
  };
}

/** The arrays a January row's field file must hold, in order, with their lengths (item 1). */
function janExpectedLayout(row: Pick<SteppedRowRecord, "states" | "startCheck">, grid: HarnessGrid): Array<{ readonly name: string; readonly length: number }> {
  const n = grid.nr * grid.nz;
  const layout: Array<{ readonly name: string; readonly length: number }> = [];
  for (const state of row.states) {
    for (const name of ["filled", "fill", "u"]) layout.push({ name: `${state.name}.${name}`, length: n });
    for (const name of V4_OPERATOR_ARRAY_NAMES) {
      layout.push({ name: `${state.name}.${name}`, length: name === "areaR" ? (grid.nr + 1) * grid.nz : name === "areaZ" ? grid.nr : n });
    }
    layout.push({ name: `${state.name}.class`, length: n });
    layout.push({ name: `${state.name}.law`, length: n });
  }
  if (row.startCheck !== null) {
    layout.push({ name: "start.uFromZero", length: n });
    if (row.startCheck.fromConstantArm !== null) layout.push({ name: "start.uFromConstantArm", length: n });
  }
  return layout;
}

function janCheckField(input: SteppedRowInput, layout: ReadonlyArray<{ readonly name: string; readonly length: number }>): void {
  const { row, field } = input;
  if (field === null) throw new Error(`refusing to assemble: ${row.id}'s field file is missing, so its checks cannot be computed`);
  if (field.sha256 !== row.field.sha256 || field.bytes !== row.field.bytes) throw new Error(`refusing to assemble: ${row.id}'s field file is not the one its row records`);
  const recorded = row.field.layout;
  if (recorded.length !== layout.length || recorded.some((entry, k) => entry.name !== layout[k]?.name || entry.length !== layout[k]?.length)) {
    throw new Error(`refusing to assemble: ${row.id}'s field layout is not the registered one`);
  }
  for (const entry of layout) {
    const array = field.arrays.get(entry.name);
    if (array === undefined || array.length !== entry.length) throw new Error(`refusing to assemble: ${row.id}'s field array ${entry.name} is missing or of the wrong length`);
  }
}

function janArray(input: SteppedRowInput, name: string): Float64Array {
  const array = input.field?.arrays.get(name);
  if (array === undefined) throw new Error(`${input.row.id}: field array ${name} is missing`);
  return array;
}

/** A published state's operator arrays, as checks 1, 2 and 7 read them. */
function janSolverArrays(input: SteppedRowInput, prefix: string): SolverArrays {
  const of = (name: string): Float64Array => janArray(input, `${prefix}.${name}`);
  return {
    volume: of("volume"),
    areaR: of("areaR"),
    areaZ: of("areaZ"),
    diag: of("diag"),
    offW: of("offW"),
    offE: of("offE"),
    offS: of("offS"),
    offN: of("offN"),
    crystalG: of("crystalG"),
    outerG: of("outerG"),
    rhs: of("rhs"),
    areaFactor: of("areaFactor"),
  };
}

/** A stepped row record as the shared scorer reads it: January's (JanRowRecord) or the follow-up's (CornerRowRecord), one layout. */
export interface SteppedRowRecord {
  readonly schema: string;
  readonly label: string;
  readonly id: string;
  readonly case: unknown;
  readonly kind: string;
  readonly arm: AxiArm;
  readonly conditions: AxiConditionsRecord;
  readonly physics: AxiPhysicsRecord;
  readonly outer: AxiOuter;
  readonly grid: AxiSteadyRow["grid"];
  readonly startFilledCells: ReadonlyArray<readonly [number, number]>;
  readonly growth: V4RowRecord["growth"];
  readonly states: readonly V4StateRecord[];
  readonly startCheck: JanStartCheckRecord | null;
  readonly field: AxiFieldRecord;
  readonly events: { readonly file: string; readonly bytes: number; readonly sha256: string; readonly count: number };
  readonly run: JanRunRecord;
}

/** A stepped row's events file as the shared scorer reads it: January's per-solve records under each protocol's own header. */
export interface SteppedEventsFile {
  readonly schema: string;
  readonly id: string;
  readonly arm: AxiArm;
  readonly events: readonly JanEventRecord[];
}

/** A stepped row record as the table reads it, with its two files as read: January's (JanRowInput) or the follow-up's (CornerRowInput). */
export interface SteppedRowInput {
  readonly source: string;
  readonly rowSha256: string;
  readonly row: SteppedRowRecord;
  readonly field: AxiRowInput["field"];
  readonly events: null | { readonly sha256: string; readonly bytes: number; readonly record: SteppedEventsFile };
}

/** A registered stepped row as the shared scorer reads it: January's case or the follow-up's. */
type SteppedCase = Pick<JanCase, "id" | "cellSizeM" | "grid" | "body" | "outer" | "endTimeS" | "readoutTimesS" | "coreMarginM" | "checks">;

/**
 * Problems with a stepped row's identity and its own records (January's rule, shared by the
 * follow-up with its own schemas, label and start-check name); a reason refuses the row.
 */
function steppedIdentityProblem(
  registered: SteppedCase & { readonly arm: unknown },
  input: SteppedRowInput,
  grid: HarnessGrid,
  spec: { readonly rowSchema: string; readonly label: string; readonly eventsSchema: string; readonly noStartCheck: string },
): string | null {
  const row = input.row;
  if (row.schema !== spec.rowSchema) return "schema is missing or unknown";
  if (row.label !== spec.label) return "label is missing";
  if (row.id !== registered.id) return "row belongs to another id";
  if (!sameJson(row.case, registered)) return "row's case differs from the registered roster";
  if (row.kind !== "timed-growth") return "row is not a timed-growth row";
  if (!sameJson(row.arm, registered.arm)) return "the solver's arm differs from the registered one";
  if (!sameJson(row.conditions, v4Conditions())) return "conditions differ from the registered ones";
  if (!sameJson(row.physics, harnessPhysics(V4_TEMP_C, V4_PRESSURE_PA))) return "physics differ from core's";
  if (!sameJson(row.outer, registered.outer)) return "outer faces differ from the registered ones";
  if (
    row.grid === undefined ||
    row.grid.nr !== grid.nr ||
    row.grid.nz !== grid.nz ||
    row.grid.coreCellsR !== grid.coreCellsR ||
    row.grid.coreCellsZ !== grid.coreCellsZ ||
    row.grid.cellSizeM !== grid.cellSizeM
  ) {
    return "grid dimensions differ from V4 item 2's grid";
  }
  if (!sameJson(row.startFilledCells, nominalCells(registered.body, registered.grid.coreCellsR, registered.grid.coreCellsZ))) return "start cells are not the registered cylinder's";
  const growth = row.growth;
  if (growth === undefined || growth.endTimeS !== registered.endTimeS || !sameJson(growth.readoutTimesS, registered.readoutTimesS)) return "end or readout times are not the registered ones";
  if (growth.status !== "error" && growth.innerBalanceFloor !== 1e-9 && growth.innerBalanceFloor !== 0.5e-9) return "the inner sum floor is neither V1b's 1e-9 nor the registered remedy";
  if (growth.status === "error") return null;
  if (input.events === null) return "its events file is missing";
  if (input.events.sha256 !== row.events?.sha256 || input.events.bytes !== row.events.bytes) return "its events file is not the one its row records";
  const file = input.events.record;
  if (file.schema !== spec.eventsSchema || file.id !== registered.id || !sameJson(file.arm, registered.arm)) return "its events file belongs to another row";
  if (!Array.isArray(file.events) || file.events.length !== growth.events || file.events.length !== row.events.count) return "its events file does not hold the row's events";
  const readouts = row.states.filter((state) => state.name !== "final");
  const final = row.states[row.states.length - 1];
  if (final === undefined || final.name !== "final") return "the final state is missing";
  if (growth.status === "reached") {
    if (final.timeS !== registered.endTimeS) return "the final state is not at the end time";
    if (readouts.length !== registered.readoutTimesS.length || readouts.some((state, k) => state.timeS !== registered.readoutTimesS[k])) return "the readouts are not at the registered times";
  }
  if (row.startCheck === null) return spec.noStartCheck;
  return null;
}

/** Problems with a January row's identity and its own records; a reason refuses the row. */
function janIdentityProblem(registered: JanCase, input: JanRowInput, grid: HarnessGrid): string | null {
  if (!registered.built) return "the floor arm is built only on its trigger (item 5); a row of it cannot be read";
  return steppedIdentityProblem(registered, input, grid, {
    rowSchema: JAN_ROW_SCHEMA,
    label: JAN_LABEL,
    eventsSchema: JAN_EVENTS_SCHEMA,
    noStartCheck: "a January row records no start check (check 5)",
  });
}

/** Item 7's agreement of one row with its committed probe record. */
function janProbeAgreement(registered: JanCase, states: readonly V4TableState[], events: readonly JanEventRecord[], scratch: ReadonlyMap<string, unknown>): JanProbeAgreementRow | null {
  if (registered.probe === null) return null;
  const record = scratch.get(registered.probe.file) as Record<string, unknown> | undefined;
  const probeStates = (Array.isArray(record?.["states"]) ? record["states"] : []) as ReadonlyArray<{ readonly timeS?: unknown; readonly shape?: Record<string, unknown> }>;
  const values: Array<JanProbeAgreementRow["values"][number]> = [];
  for (const timeS of [...registered.readoutTimesS, registered.endTimeS]) {
    const mine = states.find((state) => state.timeS === timeS);
    const theirs = probeStates.find((state) => state.timeS === timeS)?.shape;
    const pairs: Array<readonly ["L" | "R0" | "D" | "H0" | "V", number | null]> = [
      ["L", mine === undefined ? null : mine.shape.halfLengthM],
      ["R0", mine === undefined ? null : mine.shape.equatorRadiusM],
      ["D", mine === undefined ? null : mine.shape.hollowDepthM],
      ["H0", mine === undefined ? null : mine.shape.axisHeightM],
      ["V", mine === undefined ? null : mine.shape.volumeM3],
    ];
    for (const [measure, solver] of pairs) {
      const value = theirs?.[measure];
      const probe = typeof value === "number" ? value : null;
      const relative = solver === null || probe === null ? null : solver === probe ? 0 : Math.abs(solver - probe) / Math.abs(probe);
      values.push({ timeS, measure, solver, probe, relative, equal: solver !== null && probe !== null && solver === probe });
    }
  }
  const probeSolves = typeof record?.["solves"] === "number" ? (record["solves"] as number) : null;
  const probeEvents = (Array.isArray(record?.["events"]) ? record["events"] : []) as ReadonlyArray<readonly unknown[]>;
  let compared = 0;
  let timesDiffer = 0;
  let stepsDiffer = 0;
  let completionsDiffer = 0;
  let largestTimeRelative = 0;
  let first: string | null = null;
  for (let k = 0; k < Math.min(events.length, probeEvents.length); k++) {
    const entry = probeEvents[k] as readonly unknown[];
    const event = events[k] as JanEventRecord;
    compared++;
    const [timeS, stepS, completions] = entry;
    if (timeS !== event.timeS) {
      timesDiffer++;
      const relative = typeof timeS === "number" && timeS !== 0 ? Math.abs(event.timeS - timeS) / Math.abs(timeS) : Number.POSITIVE_INFINITY;
      largestTimeRelative = Math.max(largestTimeRelative, relative);
      first ??= `event ${k}: start time ${String(event.timeS)} s, probe ${String(timeS)} s`;
    }
    if (stepS !== event.stepS) stepsDiffer++;
    // The probe records a completion event's count, and the cut's (empty) list itself.
    if ((Array.isArray(completions) ? completions.length : completions) !== event.completed.length) completionsDiffer++;
  }
  const solvesEqual = probeSolves === events.length && probeEvents.length === events.length;
  const relatives = values.map((value) => value.relative).filter((value): value is number => value !== null);
  const largestRelative = relatives.length === 0 ? null : relatives.reduce((most, value) => Math.max(most, value), 0);
  return {
    id: registered.id,
    file: registered.probe.file,
    values,
    solves: { solver: events.length, probe: probeSolves, equal: solvesEqual },
    events: { compared, timesDiffer, stepsDiffer, completionsDiffer, largestTimeRelative, first },
    allEqual: values.every((value) => value.equal) && solvesEqual && timesDiffer === 0,
    largestRelative,
    diagnose:
      values.some((value) => value.relative === null || value.relative > JAN_PROBE_DIAGNOSE_RELATIVE) || !solvesEqual || largestTimeRelative > JAN_PROBE_DIAGNOSE_RELATIVE,
  };
}

/** Score one January row: identity, files, the published states, checks, item 6's readings and item 7's probe agreement. */
export function scoreJanRow(registered: JanCase, input: JanRowInput, scratch: ReadonlyMap<string, unknown>): JanTableRow {
  const grid = harnessGrid(janGridSpec(registered));
  const problem = janIdentityProblem(registered, input, grid);
  if (problem !== null) return janUnscored(registered, input, "refused", problem, null);
  const arm = janSolverArm(registered);
  // January's scorer reads January's two arms; any other kind is refused by name (the follow-up's
  // corner-basal rows are scoreCornerRow's), never read as all-top or slope.
  if (arm.kind !== "all-top" && arm.kind !== "slope") {
    throw new Error(`refusing to assemble: ${registered.id} names the ${arm.kind} arm, which January's scorer does not read (a follow-up corner-basal row is scoreCornerRow's)`);
  }
  const score = scoreSteppedRow(registered, input, grid, arm);
  if (!score.scored) return janUnscored(registered, input, score.status, score.refusal, score.failure);
  const row = input.row;
  const growth = row.growth;
  const readout = row.states.find((state) => state.name === "readout");
  const final = row.states.find((state) => state.name === "final");
  return {
    ...janBase(registered),
    status: score.status,
    refusal: null,
    failure: growth.failure,
    source: input.source,
    rowSha256: input.rowSha256,
    states: score.states,
    checks: score.checks,
    checksPassed: score.checksPassed,
    solves: score.solves,
    startCheck: score.startCheck,
    readings: janReadingsOf(score.trajectory, registered, arm.kind === "slope", { readout: readout?.eventIndex ?? null, end: final?.eventIndex ?? null }),
    probe: janProbeAgreement(registered, score.states, score.events, scratch),
    stall: growth.failure === "newton-step-limit" ? v4StallSignature(score.events[score.events.length - 1]?.newtonSteps ?? null, growth.innerBalanceFloor) : null,
    wallSeconds: row.run.wallSeconds,
    peakResidentKiB: Number.isFinite(row.run.peakResidentKiB) ? row.run.peakResidentKiB : null,
  };
}

/** One published state of a scored stepped row with the harness's copy at it (the follow-up's corner-cell readings read the copy's closure). */
export interface SteppedStateCopy {
  readonly name: string;
  readonly timeS: number;
  readonly copy: HarnessTopTerraceOperator;
}

/** The shared scorer's result: the row unscored with its reason, or scored with its states, checks, solves, start check, trajectory and published copies. */
type SteppedScore =
  | { readonly scored: false; readonly status: V4RowStatus; readonly refusal: string | null; readonly failure: string | null }
  | {
      readonly scored: true;
      readonly status: V4RowStatus;
      readonly states: V4TableState[];
      readonly checks: CheckResult[];
      readonly checksPassed: boolean;
      readonly solves: JanTableRow["solves"];
      readonly startCheck: JanTableRow["startCheck"];
      readonly trajectory: JanTrajectory;
      readonly events: readonly JanEventRecord[];
      readonly copies: readonly SteppedStateCopy[];
    };

/**
 * Check 7 by the arm, every stepped arm named (follow-up item 1): all-top's F = 1 on its facing cells
 * and the window F on its other boundary cells (V4's check 7 on its top terraces); corner-basal's F read
 * from the class, F = 1 on facing cells and the window F on kink and concave cells (follow-up item 8);
 * slope's window F on every boundary cell (V1-V3's check 7). Any other kind is refused by name.
 */
function steppedCheck7(arm: AxiArm, copy: HarnessTopTerraceOperator, solverFactors: Float64Array): CheckResult {
  switch (arm.kind) {
    case "all-top":
      return check7TopTerraceAreaFactor(copy, solverFactors);
    case "corner-basal":
      return check7CornerBasalAreaFactor(copy, solverFactors);
    case "slope":
      return check7AreaFactor(copy, solverFactors, false);
    default:
      throw new Error(`check 7: the ${arm.kind} arm is not a stepped arm`);
  }
}

/**
 * Check 12's runs by the arm, every stepped arm named: all-top's and corner-basal's runs (every run a top
 * terrace) against the solver's record at every solve; none under slope, whose runs are V4's, a record.
 */
function steppedRuns(arm: AxiArm, trajectory: JanTrajectory): JanTrajectory["runs"] | null {
  switch (arm.kind) {
    case "all-top":
    case "corner-basal":
      return trajectory.runs;
    case "slope":
      return null;
    default:
      throw new Error(`check 12: the ${arm.kind} arm is not a stepped arm`);
  }
}

/**
 * Check 5's order argument by the arm (January item 4), every stepped arm named: all-top's and
 * corner-basal's largest alphaHK(s*) F over their facet-law cells, F the window F; slope's largest c(s*).
 */
function steppedOrderArgument(arm: AxiArm): { readonly quantity: string; readonly composite: boolean } {
  switch (arm.kind) {
    case "all-top":
    case "corner-basal":
      return { quantity: "alphaHK(s*) F (window F)", composite: false };
    case "slope":
      return { quantity: "c(s*)", composite: true };
    default:
      throw new Error(`check 5: the ${arm.kind} arm is not a stepped arm`);
  }
}

/**
 * The scorer January's rows and the follow-up's corner-basal rows share, after the identity check:
 * the files, the replay of the events, the published states, checks 1, 2, 3, 5, 7, 8, 12 and 13 with
 * the harness's copy of the row's arm (every stepped arm named, never by fall-through; follow-up item
 * 1), check 5's order argument and the solves' summary.
 */
function scoreSteppedRow(registered: SteppedCase, input: SteppedRowInput, grid: HarnessGrid, arm: AxiArm): SteppedScore {
  const unscored = (status: V4RowStatus, refusal: string | null, failure: string | null): SteppedScore => ({ scored: false, status, refusal, failure });
  const row = input.row;
  const growth = row.growth;
  if (growth.status === "error") return unscored("failed", null, growth.failure ?? "the growth threw");
  janCheckField(input, janExpectedLayout(row, grid));
  const events = (input.events as NonNullable<SteppedRowInput["events"]>).record.events;
  const physics = harnessPhysics(V4_TEMP_C, V4_PRESSURE_PA);
  const allConverged = events.every((event) => event.solve.converged);
  const stateIndices = row.states.map((state) => state.eventIndex);
  const trajectory = janTrajectory(grid, arm, row.startFilledCells, events, [0, ...stateIndices]);
  if (trajectory.problem !== null) return unscored("refused", trajectory.problem, null);
  if (trajectory.measures.disagreeing > 0) {
    return unscored("refused", `the events file's measures do not follow from its fills and completions (${trajectory.measures.first ?? ""})`, null);
  }
  // The copy's arm at a solve, every stepped arm named: all-top's and corner-basal's own classifications,
  // or slope's g from that solve's occupancy and recorded fills.
  const copyArm = (eventIndex: number): HarnessSteppedArm => {
    switch (arm.kind) {
      case "all-top":
        return { kind: "all-top" };
      case "corner-basal":
        return { kind: "corner-basal" };
      case "slope": {
        const gByCell = trajectory.gAt.get(eventIndex);
        if (gByCell === undefined) throw new Error(`${registered.id}: no g at solve ${eventIndex}`);
        return { kind: "slope", gByCell };
      }
      default:
        throw new Error(`${registered.id}: the ${arm.kind} arm has no stepped copy`);
    }
  };

  interface StateInput {
    readonly record: V4StateRecord;
    readonly occupancy: Uint8Array;
    readonly fill: Float64Array;
    readonly u: Float64Array;
    readonly copy: HarnessTopTerraceOperator;
    readonly solver: SolverArrays;
    readonly registered: HarnessTerraceClassification;
  }
  const stateInputs: StateInput[] = [];
  for (const record of row.states) {
    const occupancy = v4Occupancy(janArray(input, `${record.name}.filled`));
    if (occupancy === null) return unscored("refused", `${record.name}: the published filled cells are not 0/1`, null);
    const rebuilt = record.name === "final" && growth.status === "reached" ? trajectory.finalOccupancy : trajectory.occupancyAt.get(record.eventIndex);
    if (rebuilt === undefined || !occupancy.every((value, p) => value === rebuilt[p])) {
      return unscored("refused", `${record.name}: the published crystal is not the start cells plus the recorded completions`, null);
    }
    const u = janArray(input, `${record.name}.u`);
    stateInputs.push({
      record,
      occupancy,
      fill: janArray(input, `${record.name}.fill`),
      u,
      // Check 3: on slope rows g comes from the occupancy and fills recorded at the state's solve, never the state's advanced fills.
      copy: harnessSteppedOperator(grid, occupancy, physics, registered.outer, V4_SIGMA_INFINITY, { tempC: V4_TEMP_C, u }, copyArm(record.eventIndex)),
      solver: janSolverArrays(input, record.name),
      registered: harnessClassifyTerraces(grid.nr, grid.nz, occupancy),
    });
  }
  const states: V4TableState[] = stateInputs.map(({ record, occupancy, fill, copy, registered: classification }) => {
    const rim = harnessRimTop(classification);
    const event = events[record.eventIndex];
    let partialAtOne = 0;
    for (const f of fill) if (f >= 1 - 1e-12) partialAtOne++;
    return {
      name: record.name,
      timeS: record.timeS,
      eventIndex: record.eventIndex,
      shape: v4ShapeProfile(grid, occupancy, fill),
      coreMargin: v4CoreMargin(grid, occupancy, fill),
      heldAtOne: record.heldAtOne,
      partialAtOne,
      topRuns: harnessTopRunCodes(classification)
        .map((run) => run.join(","))
        .join(";"),
      rimTop:
        rim === null
          ? null
          : {
              width: rim.last - rim.first + 1,
              outerCell: [rim.last, rim.line],
              surfaceHarness: copy.surface[rim.last + grid.nr * rim.line] as number,
              surfaceSolver: event?.rimTop !== null && event?.rimTop?.[0] === rim.last && event.rimTop[1] === rim.line ? event.rimTop[2] : null,
            },
    };
  });
  // The row record's measures follow from the published state (Rule 9).
  for (const [k, state] of states.entries()) {
    if (!sameJson(state.shape, row.states[k]?.shape)) {
      return unscored("refused", `${state.name}: the recorded measures do not follow from the published state`, null);
    }
  }
  const ledgerEvents: TimedLedgerEvent[] = events.map((event) => ({
    index: event.index,
    timeS: event.timeS,
    stepS: event.stepS,
    uptakeHalf: event.solve.uptakeHalf,
    converged: event.solve.converged,
    end: event.end,
    completed: event.completed,
    fills: event.fills,
  }));

  // Check 5's two starts (item 4) on the start body, g from the first solve's occupancy and recorded fills.
  const startOccupancy = harnessOccupancy(grid, row.startFilledCells);
  const startCopies: Array<{ readonly label: string; readonly u: Float64Array; readonly copy: HarnessTopTerraceOperator; readonly reported: V4SolveSummary }> = [];
  if (row.startCheck !== null) {
    const fromZero = janArray(input, "start.uFromZero");
    startCopies.push({
      label: "start from u = 0",
      u: fromZero,
      copy: harnessSteppedOperator(grid, startOccupancy, physics, registered.outer, V4_SIGMA_INFINITY, { tempC: V4_TEMP_C, u: fromZero }, copyArm(0)),
      reported: row.startCheck.fromZero,
    });
    if (row.startCheck.fromConstantArm !== null) {
      const second = janArray(input, "start.uFromConstantArm");
      startCopies.push({
        label: "start from the constant arm at coefficient one",
        u: second,
        copy: harnessSteppedOperator(grid, startOccupancy, physics, registered.outer, V4_SIGMA_INFINITY, { tempC: V4_TEMP_C, u: second }, copyArm(0)),
        reported: row.startCheck.fromConstantArm,
      });
    }
  }

  const checks: CheckResult[] = [];
  for (const check of registered.checks) {
    switch (check) {
      case 1:
        checks.push(v4CombineChecks(1, stateInputs.map((state) => ({ label: state.record.name, result: check1Geometry(grid, { re: row.grid.re, ze: row.grid.ze }, state.solver, state.copy) })), stateInputs[0] === undefined ? null : 1e-12));
        break;
      case 2:
        checks.push(v4CombineChecks(2, stateInputs.map((state) => ({ label: state.record.name, result: check2Matrix(grid, state.occupancy, state.solver, state.copy) })), 1e-12));
        break;
      case 3: {
        // Every solve's own record (item 8: "every other solve from its record"): reported converged,
        // its outer measure within 1e-11, the balance within 1e-9 and a finite one-norm bound.
        let recordFailures = 0;
        const recordProblems: string[] = [];
        for (const event of events) {
          const solve = event.solve;
          const holds = solve.converged === true && solve.relativeScaledResidual <= V1B_OUTER_LIMIT && solve.balance <= BALANCE_LIMIT && Number.isFinite(solve.uptakeErrorBound) && solve.uptakeErrorBound >= 0;
          if (holds) continue;
          recordFailures++;
          if (recordProblems.length < 5) recordProblems.push(`solve ${event.index}: reported converged ${String(solve.converged)}, measure ${String(solve.relativeScaledResidual)}, balance ${String(solve.balance)}`);
        }
        const parts: Array<{ readonly label: string; readonly result: CheckResult }> = [];
        for (const state of stateInputs) {
          const event = events[state.record.eventIndex] as JanEventRecord;
          parts.push({
            label: state.record.name,
            result: check3FacetConvergence([{ reported: { start: state.record.name, converged: event.solve.converged, uptakeHalf: event.solve.uptakeHalf }, u: state.u, copy: state.copy }]),
          });
        }
        for (const start of startCopies) {
          parts.push({ label: start.label, result: check3FacetConvergence([{ reported: { start: start.label, converged: start.reported.converged, uptakeHalf: start.reported.uptakeHalf }, u: start.u, copy: start.copy }]) });
        }
        const combined = v4CombineChecks(3, parts, V1B_OUTER_LIMIT);
        checks.push({
          ...combined,
          passed: combined.passed && recordFailures === 0,
          detail:
            `${combined.detail} | every solve's record tested (${events.length} solves: reported converged, measure <= ${String(V1B_OUTER_LIMIT)}, balance <= ${String(BALANCE_LIMIT)}, ` +
            `finite uptake error bound): ${recordFailures === 0 ? "all hold" : `${recordFailures} FAIL (${recordProblems.join("; ")})`}`,
        });
        break;
      }
      case 5: {
        const [zero, second] = startCopies;
        checks.push(
          zero === undefined || second === undefined
            ? v4FailedCheck(5, "the start body's second start (the constant arm at coefficient one) did not converge or is missing")
            : check5FacetStarts({ copy: zero.copy, u: zero.u }, { copy: second.copy, u: second.u }),
        );
        break;
      }
      case 7:
        checks.push(
          v4CombineChecks(
            7,
            stateInputs.map((state) => ({
              label: state.record.name,
              // all-top: F = 1 on its facing cells and the window F on its other boundary cells; corner-basal: F from
              // the class, F = 1 on facing and the window F on kink and concave cells; slope: the window F everywhere.
              result: steppedCheck7(arm, state.copy, state.solver.areaFactor),
            })),
            1e-12,
          ),
        );
        break;
      case 8: {
        const parts = stateInputs.map((state) => {
          const ledgerState: TimedLedgerState = {
            label: state.record.name,
            timeS: state.record.timeS,
            eventIndex: state.record.eventIndex,
            occupancy: state.occupancy,
            fill: state.fill,
            crystalFaces: state.copy.crystalFaces,
          };
          return { state: ledgerState, ledger: harnessTimedLedger(state.copy.volume, grid.nr, row.startFilledCells, ledgerState, ledgerEvents, physics.cIcePerM3) };
        });
        checks.push(check8TimedGrowth(parts, ledgerEvents, registered.endTimeS));
        break;
      }
      case 12: {
        const agreements = stateInputs.map((state) => ({
          label: state.record.name,
          agreement: harnessClassAgreement(state.copy.classification, janArray(input, `${state.record.name}.class`), janArray(input, `${state.record.name}.law`)),
        }));
        checks.push(check12Stepped(agreements, steppedRuns(arm, trajectory), trajectory.slope));
        break;
      }
      case 13: {
        const final = stateInputs.find((state) => state.record.name === "final");
        checks.push(final === undefined ? v4FailedCheck(13, "no final state") : check13CoreMargin(v4CoreMargin(grid, final.occupancy, final.fill), registered.coreMarginM, grid.cellSizeM));
        break;
      }
      default:
        throw new Error(`refusing to assemble: ${registered.id} names check ${String(check)}, which a January or follow-up row cannot compute`);
    }
  }
  finiteChecks(registered.id, checks);
  const checksPassed = checks.length === registered.checks.length && checks.every((entry) => entry.passed);
  const status: V4RowStatus = growth.status === "reached" && allConverged ? "scored" : "not-converged";

  let startCheck: JanTableRow["startCheck"] = null;
  const zero = startCopies[0];
  if (zero !== undefined) {
    const uptakeFromZero = harnessFluxTotals(zero.copy, zero.u).uptake;
    const second = startCopies[1];
    const uptakeFromConstantArm = second === undefined ? null : harnessFluxTotals(second.copy, second.u).uptake;
    // The order argument (item 4): all-top's and corner-basal's largest alphaHK(s*) F over their facet-law cells, F the window F; slope's largest c(s*).
    const order = steppedOrderArgument(arm);
    let largest: number | null = null;
    let cell: readonly [number, number] | null = null;
    for (let p = 0; p < zero.copy.n; p++) {
      if (zero.copy.crystalFaces[p] === 0 || zero.copy.classification.law[p] === HARNESS_TERRACE_CODES.laws.one) continue;
      const value = order.composite ? (zero.copy.coefficient[p] as number) : (zero.copy.coefficient[p] as number) * (zero.copy.windowAreaFactor[p] as number);
      if (largest === null || value > largest) {
        largest = value;
        cell = [p % grid.nr, Math.floor(p / grid.nr)];
      }
    }
    startCheck = {
      uptakeFromZero,
      uptakeFromConstantArm,
      relativeDifference: uptakeFromConstantArm === null ? null : Math.abs(uptakeFromConstantArm / uptakeFromZero - 1),
      orderArgument: { quantity: order.quantity, largest, cell, atMostOne: largest === null ? null : largest <= 1 },
    };
  }
  const newtonEvents = events.filter((event) => event.solve.newton !== null);
  const largest = { outerMeasure: 0, balance: 0, uptakeErrorBound: 0 };
  for (const event of events) {
    if (!event.solve.converged) continue;
    largest.outerMeasure = Math.max(largest.outerMeasure, event.solve.relativeScaledResidual);
    largest.balance = Math.max(largest.balance, event.solve.balance);
    largest.uptakeErrorBound = Math.max(largest.uptakeErrorBound, event.solve.uptakeErrorBound);
  }
  return {
    scored: true,
    status,
    states,
    checks,
    checksPassed,
    solves: {
      count: events.length,
      completions: events.reduce((sum, event) => sum + event.completed.length, 0),
      newtonStepsTotal: newtonEvents.length === 0 ? null : newtonEvents.reduce((sum, event) => sum + (event.solve.newton?.steps ?? 0), 0),
      newtonStepsLargest: newtonEvents.length === 0 ? null : newtonEvents.reduce((most, event) => Math.max(most, event.solve.newton?.steps ?? 0), 0),
      innerIterations: events.reduce((sum, event) => sum + event.solve.iterations, 0),
      restarts: events.reduce((sum, event) => sum + event.solve.restarts, 0),
      largestOuterMeasure: largest.outerMeasure,
      largestBalance: largest.balance,
      largestUptakeErrorBound: largest.uptakeErrorBound,
      innerBalanceFloor: growth.innerBalanceFloor,
      heldAtOne: events.reduce((sum, event) => sum + event.heldAtOne, 0),
    },
    startCheck,
    trajectory,
    events,
    copies: stateInputs.map((state) => ({ name: state.record.name, timeS: state.record.timeS, copy: state.copy })),
  };
}

/** A ladder's row as item 6 reads it: a candidate's, a conditional arm's or a control's. */
export interface JanReadable {
  readonly id: string;
  readonly status: V4RowStatus;
  readonly refusal: string | null;
  readonly failure: string | null;
  readonly checksPassed: boolean;
  readonly failing: readonly number[];
  readonly states: ReadonlyArray<{ readonly timeS: number; readonly shape: V4Shape }>;
  /** slope: some facing cell has g under 0.1 at a solve starting from 4 to 8 s (item 6's precondition); null on every other arm. */
  readonly exercised: boolean | null;
  readonly facetLawSolves: number | null;
  /** slope: the facet-law share and g bins (G5's slope line); null otherwise. */
  readonly facetLaw: null | { readonly share: number | null; readonly gBins: JanReadings["gBins"] };
}

export function janReadableOf(row: JanTableRow): JanReadable {
  const precondition = row.readings?.precondition ?? null;
  return {
    id: row.id,
    status: row.status,
    refusal: row.refusal,
    failure: row.failure,
    checksPassed: row.checksPassed,
    failing: row.checks.filter((check) => !check.passed).map((check) => check.check),
    states: row.states,
    exercised: precondition === null ? null : precondition.solvesWithFacetLawCell > 0,
    facetLawSolves: precondition === null ? null : precondition.solvesWithFacetLawCell,
    facetLaw: precondition === null ? null : { share: row.readings?.facetLawShare ?? null, gBins: row.readings?.gBins ?? null },
  };
}

export function janReadableOfControl(row: V4TableRow): JanReadable {
  return {
    id: row.id,
    status: row.status,
    refusal: row.refusal,
    failure: row.failure,
    checksPassed: row.checksPassed,
    failing: row.checks.filter((check) => !check.passed).map((check) => check.check),
    states: row.states,
    exercised: null,
    facetLawSolves: null,
    facetLaw: null,
  };
}

/** A state's measure on a scored row; null when the row is missing, not scored or has no state at that time. */
function janValueAt(rows: ReadonlyMap<string, JanReadable>, id: string, timeS: number, measure: JanMeasure): number | null {
  const row = rows.get(id);
  if (row === undefined || row.status !== "scored") return null;
  const state = row.states.find((entry) => entry.timeS === timeS);
  return state === undefined ? null : janMeasureValue(state.shape, measure);
}

export interface JanG5Clause {
  readonly measure: JanMeasure;
  readonly fine: number | null;
  readonly coarse: number | null;
  readonly difference: number | null;
  readonly bound: number | null;
  readonly pair: number | null;
  readonly under: boolean;
}

/** Item 6's grid error, measured, not extrapolated (V5 item 5's form): per measure, the three increments, two observed orders and the last increment. */
export interface JanGridErrorRecord {
  readonly measure: JanMeasure;
  readonly timeS: number;
  readonly rows: readonly string[];
  readonly values: ReadonlyArray<number | null>;
  readonly increments: ReadonlyArray<number | null>;
  readonly orders: ReadonlyArray<V4ObservedOrder | null>;
  readonly lastIncrement: number | null;
}

/** G5's reading of one rule (item 6): "converged" with its labels, "not converged", "not read" with its reasons; a conditional arm "dropped by name" or "owed". */
export interface JanG5Reading {
  readonly ladder: string;
  readonly family: string;
  readonly role: JanLadder["role"];
  readonly rows: readonly string[];
  readonly reading: "converged" | "not converged" | "not read" | "dropped by name" | "owed";
  readonly labels: readonly string[];
  readonly notReadBecause: readonly string[];
  readonly precondition: null | {
    readonly holds: boolean;
    readonly rows: ReadonlyArray<{ readonly id: string; readonly hollowDepthM: number | null; readonly positive: boolean; readonly facetLawSolves: number | null; readonly exercised: boolean | null }>;
  };
  /** The converged test at the end time and the same test at the readout (the "at 8 s only" label). */
  readonly clauses: readonly JanG5Clause[];
  readonly clausesAtReadout: readonly JanG5Clause[];
  /** The growth pairs at the end time and whether each is 5% or more in magnitude (the "growth not converged" label). */
  readonly growthPairs: ReadonlyArray<{ readonly measure: JanMeasure; readonly fine: number | null; readonly coarse: number | null; readonly pair: number | null; readonly fractionOrMore: boolean }>;
  readonly gridError: readonly JanGridErrorRecord[];
  /** slope: its facet-law share and g bins at the finest grid; null otherwise. */
  readonly facetLaw: null | { readonly row: string; readonly share: number | null; readonly gBins: JanReadings["gBins"] };
  readonly detail: string;
}

export const JAN_G5_LABEL_GROWTH = "passes V4's test, growth not converged";
export const JAN_G5_LABEL_END_ONLY = "at 8 s only";
export const JAN_G5_LABEL_DEPENDS = "depends on R_w";
export const JAN_G5_LABEL_UNTESTED = "R_w not tested";

/** Item 6's grid error of a ladder at the end time, per measure. */
export function janGridError(ladder: JanLadder, rows: ReadonlyMap<string, JanReadable>, timeS: number, measures: readonly JanMeasure[]): JanGridErrorRecord[] {
  return measures.map((measure) => {
    const values = ladder.ids.map((id) => janValueAt(rows, id, timeS, measure));
    const increments = values.slice(1).map((fine, k) => (fine === null || values[k] === null ? null : v4Increment(fine, values[k] as number)));
    const orders = values.slice(2).map((fine, k) => (fine === null || values[k] === null || values[k + 1] === null ? null : v4ObservedOrder(values[k] as number, values[k + 1] as number, fine)));
    return { measure, timeS, rows: ladder.ids, values, increments, orders, lastIncrement: increments[increments.length - 1] ?? null };
  });
}

function janClauses(rows: ReadonlyMap<string, JanReadable>, fine: string, coarse: string, timeS: number, measures: readonly JanMeasure[], fraction: number): JanG5Clause[] {
  return measures.map((measure) => {
    const fineValue = janValueAt(rows, fine, timeS, measure);
    const coarseValue = janValueAt(rows, coarse, timeS, measure);
    const both = fineValue !== null && coarseValue !== null;
    return {
      measure,
      fine: fineValue,
      coarse: coarseValue,
      difference: both ? Math.abs(fineValue - coarseValue) : null,
      bound: fineValue === null ? null : fraction * Math.abs(fineValue),
      pair: both ? v4Pair(fineValue, coarseValue) : null,
      under: both && v4DiffersUnder(fineValue, coarseValue, fraction),
    };
  });
}

/**
 * G5's reading of one ladder by item 6: not read when a row has a named failure, a refusal or a failed
 * check, or when the precondition fails ("not exercised": D at the end time not positive on a finest
 * row, or on slope no facing cell with g under 0.1 at a solve from 4 to 8 s); otherwise converged when
 * each of L, R0 and D at the end time differs between the two finest grids by under 5% of the finest
 * value, with the labels "passes V4's test, growth not converged" and "at 8 s only"; otherwise not
 * converged. slope's R_w labels are added by janSecondWindowLabel.
 */
export function janG5Reading(ladder: JanLadder, rows: ReadonlyMap<string, JanReadable>, rule: JanRoster["g5"], slope: boolean): JanG5Reading {
  const ids = ladder.ids;
  const fine = ids[ids.length - 1] as string;
  const coarse = ids[ids.length - 2] as string;
  const notRead: string[] = [];
  for (const id of ids) {
    const row = rows.get(id);
    if (row === undefined) notRead.push(`${id} is missing`);
    else if (row.status === "refused") notRead.push(`${id} is refused (${row.refusal ?? ""})`);
    else if (row.status === "failed" || row.status === "not-converged") notRead.push(`${id} has a named failure (${row.failure ?? row.status})`);
    else if (!row.checksPassed) notRead.push(`${id} fails check(s) ${row.failing.join(", ")}`);
  }
  const preconditionRows = [coarse, fine].map((id) => {
    const depth = janValueAt(rows, id, rule.endTimeS, "D");
    const row = rows.get(id);
    const exercised = slope ? (row?.exercised ?? null) : null;
    return { id, hollowDepthM: depth, positive: depth !== null && depth > 0, facetLawSolves: slope ? (row?.facetLawSolves ?? null) : null, exercised };
  });
  const holds = preconditionRows.every((entry) => entry.positive && (!slope || entry.exercised === true));
  if (!holds) {
    // A finest row that is not scored leaves the precondition unread (its reason is listed above); a scored one that fails it is not exercised.
    const unread: string[] = [];
    const failing: string[] = [];
    for (const entry of preconditionRows) {
      if (entry.hollowDepthM === null) {
        unread.push(entry.id);
        continue;
      }
      if (!entry.positive) failing.push(`D at ${String(rule.endTimeS)} s is not positive on ${entry.id}`);
      if (slope && entry.exercised !== true) failing.push(`no facing cell of ${entry.id} has g under ${String(JAN_FACET_LAW_G)} at a solve from ${String(JAN_WINDOW_FROM_S)} to ${String(JAN_WINDOW_TO_S)} s`);
    }
    if (unread.length > 0) notRead.push(`the precondition is not read on ${unread.join(" and ")}`);
    if (failing.length > 0) notRead.push(`not exercised: ${failing.join("; ")}`);
  }
  const clauses = janClauses(rows, fine, coarse, rule.endTimeS, rule.measures, rule.fraction);
  const clausesAtReadout = janClauses(rows, fine, coarse, rule.readoutTimeS, rule.measures, rule.fraction);
  const growthPairs = rule.growthMeasures.map((measure) => {
    const fineValue = janValueAt(rows, fine, rule.endTimeS, measure);
    const coarseValue = janValueAt(rows, coarse, rule.endTimeS, measure);
    const both = fineValue !== null && coarseValue !== null;
    return { measure, fine: fineValue, coarse: coarseValue, pair: both ? v4Pair(fineValue, coarseValue) : null, fractionOrMore: both && v4DiffersAtLeast(fineValue, coarseValue, rule.fraction) };
  });
  const read = notRead.length === 0;
  const converged = read && clauses.every((clause) => clause.under);
  const labels: string[] = [];
  if (converged) {
    if (growthPairs.some((pair) => pair.fractionOrMore)) labels.push(JAN_G5_LABEL_GROWTH);
    if (!clausesAtReadout.every((clause) => clause.under)) labels.push(JAN_G5_LABEL_END_ONLY);
  }
  const reading: JanG5Reading["reading"] = !read ? "not read" : converged ? "converged" : "not converged";
  const fineRow = rows.get(fine);
  return {
    ladder: ladder.name,
    family: ladder.family,
    role: ladder.role,
    rows: ids,
    reading,
    labels,
    notReadBecause: notRead,
    precondition: { holds, rows: preconditionRows },
    clauses,
    clausesAtReadout,
    growthPairs,
    gridError: janGridError(ladder, rows, rule.endTimeS, [...rule.measures, ...rule.growthMeasures]),
    facetLaw: slope ? { row: fine, share: fineRow?.facetLaw?.share ?? null, gBins: fineRow?.facetLaw?.gBins ?? null } : null,
    detail: read
      ? `${reading}${labels.length === 0 ? "" : ` (${labels.join("; ")})`}: ${clauses.map((clause) => `${clause.measure} pair ${clause.pair === null ? "none" : String(clause.pair)}`).join(", ")}`
      : `not read (${notRead.join("; ")})`,
  };
}

/** A conditional arm G5 drops by name (untriggered) or whose rows are owed (triggered, not all run). */
function janConditionalReading(ladder: JanLadder, reading: "dropped by name" | "owed", because: string): JanG5Reading {
  return {
    ladder: ladder.name,
    family: ladder.family,
    role: ladder.role,
    rows: ladder.ids,
    reading,
    labels: [],
    notReadBecause: [because],
    precondition: null,
    clauses: [],
    clausesAtReadout: [],
    growthPairs: [],
    gridError: [],
    facetLaw: null,
    detail: `${reading}: ${because}`,
  };
}

/**
 * slope's R_w label (item 6), given the second window's reading: "depends on R_w" when the second
 * window reads "not converged", or its finest row differs from slope's finest at the end time by 5% or
 * more in L, R0 or D (relative to slope's value); "R_w not tested" when the second window is dropped,
 * unfinished (owed) or not read; none when it converges within 5% of slope's.
 */
export function janSecondWindowLabel(
  secondWindow: JanG5Reading,
  rows: ReadonlyMap<string, JanReadable>,
  rule: JanRoster["g5"],
): { readonly label: string | null; readonly comparisons: ReadonlyArray<{ readonly measure: JanMeasure; readonly secondWindow: number | null; readonly slope: number | null; readonly fractionOrMore: boolean }> } {
  if (secondWindow.reading === "dropped by name" || secondWindow.reading === "owed" || secondWindow.reading === "not read") return { label: JAN_G5_LABEL_UNTESTED, comparisons: [] };
  const fine = secondWindow.rows[secondWindow.rows.length - 1] as string;
  const comparisons = rule.secondWindow.measures.map((measure) => {
    const value = janValueAt(rows, fine, rule.endTimeS, measure);
    const against = janValueAt(rows, rule.secondWindow.against, rule.endTimeS, measure);
    const both = value !== null && against !== null;
    return { measure, secondWindow: value, slope: against, fractionOrMore: !both || v4DiffersAtLeast(against, value, rule.secondWindow.fraction) };
  });
  if (secondWindow.reading === "not converged" || comparisons.some((entry) => entry.fractionOrMore)) return { label: JAN_G5_LABEL_DEPENDS, comparisons };
  return { label: null, comparisons };
}

/** Item 5's triggers, read from the candidates' finest pairs and readings. */
export interface JanTriggerReading {
  readonly ladder: string;
  readonly fired: boolean;
  readonly detail: string;
  /** The floor arm's test per candidate (L - 4 um under 5%, D and H0 - 4 um at 5% or more in magnitude); empty for the second window. */
  readonly candidates: ReadonlyArray<{
    readonly ladder: string;
    readonly meets: boolean;
    readonly pairs: ReadonlyArray<{ readonly measure: JanMeasure; readonly test: "under" | "at least"; readonly pair: number | null; readonly holds: boolean }>;
  }>;
  /** The arm's rows read below --in, and, when it fired, those not yet run (owed). */
  readonly rowsPresent: readonly string[];
  readonly owed: readonly string[];
}

function janLadderNamed(roster: JanRoster, name: string): JanLadder {
  const found = [...roster.ladders.candidates, ...roster.ladders.conditional, ...roster.ladders.controls].find((ladder) => ladder.name === name);
  if (found === undefined) throw new Error(`January roster: no ladder ${name}`);
  return found;
}

/** The floor arm's trigger (item 5): a candidate whose finest pairs at the end time have L - 4 um under 5%, D at 5% or more and H0 - 4 um at 5% or more in magnitude. */
export function janFloorTrigger(rows: ReadonlyMap<string, JanReadable>, roster: JanRoster, present: readonly string[]): JanTriggerReading {
  const rule = roster.triggers.floor;
  const candidates = rule.candidates.map((name) => {
    const ladder = janLadderNamed(roster, name);
    const fine = ladder.ids[ladder.ids.length - 1] as string;
    const coarse = ladder.ids[ladder.ids.length - 2] as string;
    const pair = (measure: JanMeasure, test: "under" | "at least") => {
      const fineValue = janValueAt(rows, fine, roster.g5.endTimeS, measure);
      const coarseValue = janValueAt(rows, coarse, roster.g5.endTimeS, measure);
      const both = fineValue !== null && coarseValue !== null;
      const holds = both && (test === "under" ? v4DiffersUnder(fineValue, coarseValue, rule.fraction) : v4DiffersAtLeast(fineValue, coarseValue, rule.fraction));
      return { measure, test, pair: both ? v4Pair(fineValue, coarseValue) : null, holds };
    };
    const pairs = [...rule.under.map((measure) => pair(measure, "under")), ...rule.atLeast.map((measure) => pair(measure, "at least"))];
    return { ladder: name, meets: pairs.every((entry) => entry.holds), pairs };
  });
  const fired = candidates.some((candidate) => candidate.meets);
  const ladder = janLadderNamed(roster, rule.ladder);
  return {
    ladder: rule.ladder,
    fired,
    detail: fired
      ? `fired by ${candidates.filter((candidate) => candidate.meets).map((candidate) => candidate.ladder).join(" and ")}`
      : "not fired: no candidate has L - 4 um under 5% with D and H0 - 4 um at 5% or more in magnitude between the two finest grids at the end time",
    candidates,
    rowsPresent: present,
    owed: fired ? ladder.ids.filter((id) => !present.includes(id)) : [],
  };
}

/** The second window's trigger (item 5): slope reads "converged". */
export function janSecondWindowTrigger(slopeReading: JanG5Reading, roster: JanRoster, present: readonly string[]): JanTriggerReading {
  const fired = slopeReading.reading === "converged";
  const ladder = janLadderNamed(roster, roster.triggers.secondWindow.ladder);
  return {
    ladder: ladder.name,
    fired,
    detail: fired ? `fired: ${roster.triggers.secondWindow.candidate} reads "converged"` : `not fired: ${roster.triggers.secondWindow.candidate} reads "${slopeReading.reading}"`,
    candidates: [],
    rowsPresent: present,
    owed: fired ? ladder.ids.filter((id) => !present.includes(id)) : [],
  };
}

/** Item 6's isolation reading: all-top's finest pairs of D, L - 4 um and H0 - 4 um at the end time called nearer v4t's or v4u's. */
export interface JanIsolationReading {
  readonly read: boolean;
  readonly notReadBecause: readonly string[];
  readonly calls: ReadonlyArray<{
    readonly measure: JanMeasure;
    readonly candidate: number | null;
    readonly first: number | null;
    readonly second: number | null;
    readonly nearness: JanNearness | null;
    /** The control family the pair is nearer, or "neither" on an exact tie; null when not read. */
    readonly call: string | null;
  }>;
  readonly reading: string;
  readonly statement: string;
}

export function janIsolationReading(rows: ReadonlyMap<string, JanReadable>, roster: JanRoster): JanIsolationReading {
  const rule = roster.isolation;
  const candidate = janLadderNamed(roster, rule.candidate);
  const first = janLadderNamed(roster, rule.like[0]);
  const second = janLadderNamed(roster, rule.like[1]);
  const pairOf = (ladder: JanLadder, measure: JanMeasure): number | null => {
    const fine = janValueAt(rows, ladder.ids[ladder.ids.length - 1] as string, roster.g5.endTimeS, measure);
    const coarse = janValueAt(rows, ladder.ids[ladder.ids.length - 2] as string, roster.g5.endTimeS, measure);
    return fine === null || coarse === null ? null : v4Pair(fine, coarse);
  };
  const notRead: string[] = [];
  const calls = rule.measures.map((measure) => {
    const candidatePair = pairOf(candidate, measure);
    const firstPair = pairOf(first, measure);
    const secondPair = pairOf(second, measure);
    if (candidatePair === null || firstPair === null || secondPair === null) {
      notRead.push(`a ${measure} pair is not read (a row is missing or not scored)`);
      return { measure, candidate: candidatePair, first: firstPair, second: secondPair, nearness: null, call: null };
    }
    const nearness = janNearness(candidatePair, firstPair, secondPair);
    return { measure, candidate: candidatePair, first: firstPair, second: secondPair, nearness, call: nearness.call === "first" ? first.family : nearness.call === "second" ? second.family : "neither" };
  });
  const read = notRead.length === 0;
  const allFirst = read && calls.every((entry) => entry.call === first.family);
  const allSecond = read && calls.every((entry) => entry.call === second.family);
  const reading = !read ? "not read" : allFirst ? `like ${first.family}` : allSecond ? `like ${second.family}` : "mixed";
  const each = calls.map((entry) => `${entry.measure} nearer ${entry.call ?? "none"}${entry.nearness === null ? "" : ` (${String(entry.nearness.toFirstPoints)} against ${String(entry.nearness.toSecondPoints)} points)`}`).join("; ");
  return {
    read,
    notReadBecause: notRead,
    calls,
    reading,
    statement: !read
      ? `not read: ${notRead.join("; ")}`
      : allFirst
        ? `like ${first.family} (${each}): in this implementation, on this case, the top-terrace test does not carry the non-convergence; the effect of one matched code change, not a mechanism (Rule 13)`
        : allSecond
          ? `like ${second.family} (${each}): in this implementation, on this case, the top-terrace test carries the non-convergence; the effect of one matched code change, not a mechanism (Rule 13)`
          : `mixed (${each}); the effect of one matched code change in this implementation, not a mechanism (Rule 13)`,
  };
}

export interface JanPairRecord {
  readonly ladder: string;
  readonly timeS: number;
  readonly measure: JanMeasure;
  readonly coarse: string;
  readonly fine: string;
  readonly coarseValue: number | null;
  readonly fineValue: number | null;
  readonly pair: number | null;
  readonly increment: number | null;
}

export interface JanOrderRecord {
  readonly ladder: string;
  readonly timeS: number;
  readonly measure: JanMeasure;
  readonly rows: readonly [string, string, string];
  readonly threeFinest: boolean;
  readonly order: V4ObservedOrder | null;
}

/** Item 6's pairs, increments and observed orders, unrounded, per ladder, time and measure (V4 item 5's forms, with H0 - 4 um). */
export function janPairsAndOrders(rows: ReadonlyMap<string, JanReadable>, ladders: readonly JanLadder[], times: readonly number[]): { readonly pairs: JanPairRecord[]; readonly orders: JanOrderRecord[] } {
  const pairs: JanPairRecord[] = [];
  const orders: JanOrderRecord[] = [];
  for (const ladder of ladders) {
    const ids = ladder.ids;
    for (const timeS of times) {
      for (const measure of JAN_PAIR_MEASURES) {
        for (let k = 1; k < ids.length; k++) {
          const coarse = ids[k - 1] as string;
          const fine = ids[k] as string;
          const coarseValue = janValueAt(rows, coarse, timeS, measure);
          const fineValue = janValueAt(rows, fine, timeS, measure);
          const both = coarseValue !== null && fineValue !== null;
          pairs.push({ ladder: ladder.name, timeS, measure, coarse, fine, coarseValue, fineValue, pair: both ? v4Pair(fineValue, coarseValue) : null, increment: both ? v4Increment(fineValue, coarseValue) : null });
        }
        for (let k = 2; k < ids.length; k++) {
          const triple = [ids[k - 2], ids[k - 1], ids[k]] as [string, string, string];
          const values = triple.map((id) => janValueAt(rows, id, timeS, measure));
          orders.push({
            ladder: ladder.name,
            timeS,
            measure,
            rows: triple,
            threeFinest: k === ids.length - 1,
            order: values.every((value) => value !== null) ? v4ObservedOrder(values[0] as number, values[1] as number, values[2] as number) : null,
          });
        }
      }
    }
  }
  return { pairs, orders };
}

export interface JanForecastMark extends AxiForecastMark {
  readonly clauses: number;
  readonly clausesInside: number;
}

const JAN_FORECAST_READING =
  "a forecast hits only when every clause holds on every row it names, a row counting only when every growth solve it reports converged " +
  "(and it is not refused); ranges inclusive, \"under\" strict, \"or more\" inclusive; values unrounded at 8 s; pairs from 0.1 to 0.05 um; " +
  "F58 sums the twenty rows' wall times from their run blocks (a stopped attempt is in no row record), and a load-check stop is a miss of its first clause";

/** Item 7's forecasts F51-F58, marked by the protocol's rules. */
export function janMarkForecast(
  forecast: JanForecast,
  rows: ReadonlyMap<string, JanReadable>,
  scored: ReadonlyMap<string, { readonly status: V4RowStatus; readonly wallSeconds: number; readonly readings: JanReadings | null }>,
  triggers: { readonly floor: JanTriggerReading; readonly secondWindow: JanTriggerReading },
  roster: JanRoster,
): JanForecastMark {
  const rule = forecast.rule;
  const endTime = roster.g5.endTimeS;
  const mark = (clauses: number, inside: number, detail: string): JanForecastMark => ({
    id: forecast.id,
    statement: forecast.statement,
    outcome: inside === clauses ? "hit" : "miss",
    reading: JAN_FORECAST_READING,
    detail: `${inside} of ${clauses} clause(s) inside: ${detail}`,
    clauses,
    clausesInside: inside,
  });
  const show = (value: number | null): string => (value === null ? "not counted" : String(value));
  const countedReadings = (id: string): JanReadings | null => {
    const row = scored.get(id);
    return row !== undefined && row.status === "scored" ? row.readings : null;
  };
  switch (rule.kind) {
    case "pair-at-least": {
      const fine = janValueAt(rows, rule.fine, endTime, rule.measure);
      const coarse = janValueAt(rows, rule.coarse, endTime, rule.measure);
      const inside = fine !== null && coarse !== null && v4DiffersAtLeast(fine, coarse, rule.fraction) ? 1 : 0;
      return mark(1, inside, `${rule.measure} pair ${fine === null || coarse === null ? "not counted" : String(v4Pair(fine, coarse))}`);
    }
    case "pair-ranges": {
      const parts = rule.ranges.map(({ measure, low, high }) => {
        const fine = janValueAt(rows, rule.fine, endTime, measure);
        const coarse = janValueAt(rows, rule.coarse, endTime, measure);
        const pair = fine === null || coarse === null ? null : v4Pair(fine, coarse);
        return { inside: pair !== null && pair >= low && pair <= high, text: `${measure} pair ${show(pair)} in [${String(low)}, ${String(high)}]` };
      });
      return mark(parts.length, parts.filter((part) => part.inside).length, parts.map((part) => part.text).join("; "));
    }
    case "facet-law-share": {
      const readings = countedReadings(rule.row);
      const windowMatches = readings !== null && readings.fromS === rule.fromS && readings.toS === rule.toS;
      const share = readings === null ? null : readings.facetLawShare;
      const inside = windowMatches && share !== null && share >= rule.low && share <= rule.high ? 1 : 0;
      return mark(1, inside, `${rule.row}'s facet-law share ${show(share)} over ${String(rule.fromS)} to ${String(rule.toS)} s in [${String(rule.low)}, ${String(rule.high)}]`);
    }
    case "rim-width": {
      const parts = rule.clauses.map(({ row, low, high }) => {
        const readings = countedReadings(row);
        const windowMatches = readings !== null && readings.rimTop.fromS === rule.fromS && readings.rimTop.toS === rule.toS;
        const width = readings === null ? null : readings.rimTop.widthMeanM;
        return { inside: windowMatches && width !== null && width >= low && width <= high, text: `${row}'s rim-top width ${show(width)} m in [${String(low)}, ${String(high)}] (no rim top in the window misses)` };
      });
      return mark(parts.length, parts.filter((part) => part.inside).length, parts.map((part) => part.text).join("; "));
    }
    case "untriggered": {
      const parts = [triggers.floor, triggers.secondWindow].map((trigger) => ({ inside: !trigger.fired, text: `${trigger.ladder} ${trigger.fired ? "triggered" : "not triggered"}` }));
      return mark(parts.length, parts.filter((part) => part.inside).length, parts.map((part) => part.text).join("; "));
    }
    case "wall-time": {
      let total = 0;
      const ids = [...roster.cases.map((row) => row.id), ...roster.controls.map((row) => row.id)];
      const parts = ids.map((id) => {
        const row = scored.get(id);
        const counted = row !== undefined && row.status === "scored" && Number.isFinite(row.wallSeconds);
        if (counted) total += row.wallSeconds;
        return { counted, inside: counted && row.wallSeconds < rule.perRowSeconds, text: `${id} ${counted ? `${row.wallSeconds.toFixed(1)} s` : "not counted"}` };
      });
      const totalInside = parts.every((part) => part.counted) && total < rule.totalSeconds;
      return mark(
        parts.length + 1,
        parts.filter((part) => part.inside).length + (totalInside ? 1 : 0),
        `${parts.map((part) => part.text).join("; ")}; sum ${total.toFixed(1)} s (${(total / 3600).toFixed(3)} core-hours) under ${String(rule.totalSeconds)} s: ${String(totalInside)}`,
      );
    }
  }
}

/** The table's refusals of its input (item 10): duplicates, unregistered and missing ids, unclean trees, other commits. */
export function janInputProblems(candidates: readonly JanRowInput[], controls: readonly V4RowInput[], roster: JanRoster): string[] {
  const problems: string[] = [];
  const candidateIds = new Set(roster.cases.map((row) => row.id));
  const conditionalIds = new Set(roster.conditional.map((row) => row.id));
  const controlIds = new Set(roster.controls.map((row) => row.id));
  const group = <T extends { readonly source: string; readonly row: { readonly id: string } }>(inputs: readonly T[]): Map<string, T[]> => {
    const byId = new Map<string, T[]>();
    for (const input of inputs) {
      const id = String(input.row?.id);
      byId.set(id, [...(byId.get(id) ?? []), input]);
    }
    return byId;
  };
  const candidateById = group(candidates);
  for (const [id, list] of candidateById) {
    if (!candidateIds.has(id) && !conditionalIds.has(id)) problems.push(`${id} is not a registered January row (${list.map((input) => input.source).join(", ")})`);
    else if (list.length > 1) problems.push(`${id} appears ${list.length} times (${list.map((input) => input.source).join(", ")})`);
  }
  const missingCandidates = roster.cases.filter((row) => !candidateById.has(row.id)).map((row) => row.id);
  if (missingCandidates.length > 0) problems.push(`${missingCandidates.length} registered candidate row(s) missing (${missingCandidates.join(", ")})`);
  const controlById = group(controls);
  for (const [id, list] of controlById) {
    if (!controlIds.has(id)) problems.push(`${id} is not one of the twelve control rows (${list.map((input) => input.source).join(", ")})`);
    else if (list.length > 1) problems.push(`${id} appears ${list.length} times (${list.map((input) => input.source).join(", ")})`);
  }
  const missingControls = roster.controls.filter((row) => !controlById.has(row.id)).map((row) => row.id);
  if (missingControls.length > 0) problems.push(`${missingControls.length} control row(s) missing (${missingControls.join(", ")})`);
  const all: ReadonlyArray<{ readonly row: { readonly id: string; readonly run?: { readonly clean?: unknown; readonly commit?: unknown } } }> = [...candidates, ...controls];
  const unclean = all.filter((input) => input.row?.run?.clean !== true).map((input) => String(input.row?.id));
  if (unclean.length > 0) problems.push(`row(s) whose run block names a tree that was not clean (${unclean.join(", ")})`);
  const commits = new Map<string, string[]>();
  for (const input of all) {
    const commit = String(input.row?.run?.commit);
    commits.set(commit, [...(commits.get(commit) ?? []), String(input.row?.id)]);
  }
  if (commits.size > 1) problems.push(`rows ran at different commits (${[...commits].map(([commit, ids]) => `${commit}: ${ids.join(", ")}`).join("; ")})`);
  return problems;
}

/** The committed probe records the table reads (item 7): one per probe-known candidate or conditional row. */
export function janScratchFiles(roster: JanRoster = JAN_ROSTER): string[] {
  return [...new Set([...roster.cases, ...roster.conditional].flatMap((row) => (row.probe === null ? [] : [row.probe.file])))].sort();
}

/** A row's probe record must be read and hold its states, solve count and events (item 7). */
function janScratchProblems(rows: readonly JanCase[], scratch: ReadonlyMap<string, unknown>): string[] {
  const problems: string[] = [];
  for (const row of rows) {
    if (row.probe === null) continue;
    const record = scratch.get(row.probe.file) as Record<string, unknown> | undefined;
    if (record === undefined) problems.push(`${row.id}: the committed probe record ${row.probe.file} was not read`);
    else if (!Array.isArray(record["states"]) || typeof record["solves"] !== "number" || !Array.isArray(record["events"])) problems.push(`${row.id}: ${row.probe.file} holds no states, solve count or events`);
  }
  return problems;
}

/** Check 11 over V4's twelve control rows (item 8): each row's field and events files, as read and as recorded, against the committed digests. */
export function janControlRegression(
  controls: ReadonlyArray<{
    readonly row: { readonly id: string; readonly field?: unknown; readonly events?: unknown };
    readonly field: { readonly sha256: string; readonly bytes: number } | null;
    readonly events: { readonly sha256: string; readonly bytes: number } | null;
  }>,
  committed: ReadonlyMap<string, { readonly field: RegressionDigest; readonly events: RegressionDigest }>,
): { readonly fields: RegressionInput; readonly events: RegressionInput } {
  const digestOf = (value: unknown): RegressionDigest | null => {
    const entry = value as { sha256?: unknown; bytes?: unknown } | null | undefined;
    return typeof entry?.sha256 === "string" && typeof entry.bytes === "number" ? { sha256: entry.sha256, bytes: entry.bytes } : null;
  };
  const committedFields = new Map<string, RegressionDigest>();
  const committedEvents = new Map<string, RegressionDigest>();
  for (const [id, digest] of committed) {
    committedFields.set(id, digest.field);
    committedEvents.set(id, digest.events);
  }
  const fields = new Map<string, RegressionRerun>();
  const events = new Map<string, RegressionRerun>();
  for (const input of controls) {
    const id = String(input.row?.id);
    fields.set(id, { recorded: digestOf(input.row?.field), file: input.field === null ? null : { sha256: input.field.sha256, bytes: input.field.bytes } });
    events.set(id, { recorded: digestOf(input.row?.events), file: input.events === null ? null : { sha256: input.events.sha256, bytes: input.events.bytes } });
  }
  return { fields: { committed: committedFields, rerun: fields }, events: { committed: committedEvents, rerun: events } };
}

export interface JanReadingsSummary {
  readonly rows: ReadonlyArray<{
    readonly id: string;
    readonly rimTopWidthCells: number | null;
    readonly rimTopWidthM: number | null;
    readonly rimTopSurfaceMean: number | null;
    readonly rimTopMeanG: number | null;
    readonly facetLawShare: number | null;
    readonly steppedCellsMean: number | null;
    readonly oneCell: ReadonlyArray<{ readonly state: string; readonly timeS: number; readonly rims: number; readonly plates: number }>;
  }>;
}

export interface JanTable {
  readonly schema: typeof JAN_TABLE_SCHEMA;
  readonly label: typeof JAN_LABEL;
  readonly claimBoundary: string;
  readonly registeredRows: number;
  readonly commit: string;
  readonly clean: boolean;
  readonly node: { readonly pinned: string | null; readonly table: string | null; readonly rows: readonly string[]; readonly regression: readonly string[]; readonly allOnPinned: boolean };
  /** Every consumed record: where it was read, its sha256 and its files' digests. */
  readonly consumed: ReadonlyArray<{ readonly id: string; readonly role: string; readonly source: string; readonly rowSha256: string; readonly fieldSha256: string; readonly eventsSha256: string; readonly commit: string }>;
  readonly rows: readonly JanTableRow[];
  /** V4's twelve controls, scored by V4's own scorer (V4's checks hold through check 11). */
  readonly controls: readonly V4TableRow[];
  readonly pairs: readonly JanPairRecord[];
  readonly orders: readonly JanOrderRecord[];
  readonly g5: {
    readonly candidates: readonly JanG5Reading[];
    readonly conditional: readonly JanG5Reading[];
    readonly controls: readonly JanG5Reading[];
    /** V4 item 6's control clause on v4k, reported through check 11. */
    readonly controlClause: { readonly passes: boolean; readonly clauses: ReadonlyArray<{ readonly measure: JanMeasure; readonly fine: number | null; readonly coarse: number | null; readonly pair: number | null; readonly under: boolean }> };
  };
  readonly isolation: JanIsolationReading;
  readonly triggers: { readonly floor: JanTriggerReading; readonly secondWindow: JanTriggerReading };
  readonly forecasts: readonly JanForecastMark[];
  readonly agreement: { readonly rows: readonly JanProbeAgreementRow[]; readonly allEqual: boolean; readonly diagnose: readonly string[] };
  readonly readings: JanReadingsSummary;
  readonly regression: { readonly v1v3: RegressionReading; readonly v1b: RegressionReading; readonly v4Fields: RegressionReading; readonly v4Events: RegressionReading };
  readonly scope: string;
  readonly checksBySuite: readonly string[];
  readonly controlsExecutedBySuite: readonly string[];
}

export const JAN_CHECKS_BY_SUITE: readonly string[] = [
  "check 9: the import-boundary test, unchanged (solver-axi/test/import-boundary.test.ts); stepped.ts is reached from index.ts (solver-axi/test/stepped.test.ts)",
];

export const JAN_SUITE_CONTROLS: readonly string[] = [
  "all-top with the top-terrace test restored (module replacement of stepped.ts) on jat-0p2 grown to 8 s: must fail checks 3 and 12",
  "slope with surface points read without fills (module replacement of stepped.ts) on jsl-0p4 grown to 8 s: must fail checks 3 and 12",
  "slope with the no-barrier g, both steps capturing (module replacement of stepped.ts) on jsl-0p4: must fail checks 3 and 12",
  "slope with a walk that does not stop at convex edges (module replacement of stepped.ts) on jsl-0p4 grown to 8 s: must fail checks 3 and 12",
];

export const JAN_SCOPE =
  "Grid agreement of two rules on one case, temperature and far field: no reference error, no transferred mark (Rule 11), no physical claim. " +
  "A slope reading, either way, cannot separate R_w from the occupancy's convex-edge spacing (Rule 13); the second window and \"depends on R_w\" vary R_w only.";

/**
 * The January table (items 5 to 10). `candidates` are every row record below --in with its two files as
 * read (the eight candidate rows and any conditional rows); `controls` every row record below
 * --regression-v4 (V4's twelve control rows); `regression` check 11's V1-V3 and V1b inputs and the
 * committed V4 digests of the twelve controls; `scratch` the committed probe records by repository path
 * (janScratchFiles); `v4Scratch` V4's committed scratch records for V4's scorer; `own` the table's
 * commit, tree state and Node versions. A unit test may pass a synthetic roster; the command line has
 * no option to change it.
 */
export function assembleJanTable(
  candidates: readonly JanRowInput[],
  controls: readonly V4RowInput[],
  regression: null | {
    readonly v1v3: RegressionInput;
    readonly v1b: RegressionInput;
    readonly v4Committed: ReadonlyMap<string, { readonly field: RegressionDigest; readonly events: RegressionDigest }>;
  },
  scratch: ReadonlyMap<string, unknown>,
  v4Scratch: ReadonlyMap<string, unknown>,
  own: { readonly commit: string; readonly clean: boolean; readonly node?: string; readonly pinnedNode?: string; readonly regressionNodes?: readonly string[] },
  roster: JanRoster = JAN_ROSTER,
): JanTable {
  const problems = janInputProblems(candidates, controls, roster);
  if (regression === null) problems.push("the regression comparison (check 11) is missing");
  if (problems.length > 0) throw new Error(`refusing to assemble the January table: ${problems.join("; ")}`);
  const check11 = regression as NonNullable<typeof regression>;
  const controlIds = roster.controls.map((row) => row.id);
  const v1v3 = check11Regression(AXI_CASES.map((row) => row.id), check11.v1v3);
  const v1b = check11Regression(V1B_CASES.map((row) => row.id), check11.v1b);
  const committedControls = new Map([...check11.v4Committed].filter(([id]) => controlIds.includes(id)));
  const v4Inputs = janControlRegression(controls, committedControls);
  const v4Fields = check11Regression(controlIds, v4Inputs.fields);
  const v4Events = check11Regression(controlIds, v4Inputs.events);
  if (!v1v3.passed || !v1b.passed || !v4Fields.passed || !v4Events.passed) {
    throw new Error(
      `refusing to assemble the January table: check 11 does not hold (${v1v3.equal} of ${v1v3.registeredRows} V1-V3, ${v1b.equal} of ${v1b.registeredRows} V1b, ` +
        `${v4Fields.equal} and ${v4Events.equal} of ${v4Fields.registeredRows} V4 control field and events files reproduce their committed digests): ` +
        `${[...v1v3.problems, ...v1b.problems, ...v4Fields.problems, ...v4Events.problems].slice(0, 5).join("; ")}`,
    );
  }
  const presentConditional = roster.conditional.filter((row) => candidates.some((input) => input.row.id === row.id));
  const scratchProblems = janScratchProblems([...roster.cases, ...presentConditional], scratch);
  if (scratchProblems.length > 0) throw new Error(`refusing to assemble the January table: ${scratchProblems.join("; ")}`);

  // The eight candidates and the twelve controls, scored.
  const inputOf = (id: string): JanRowInput => candidates.find((input) => input.row.id === id) as JanRowInput;
  const scoredCandidates = roster.cases.map((registered) => scoreJanRow(registered, inputOf(registered.id), scratch));
  const scoredControls = roster.controls.map((registered) => scoreV4Row(registered, controls.find((input) => input.row.id === registered.id) as V4RowInput, v4Scratch));
  const readable = new Map<string, JanReadable>();
  for (const row of scoredCandidates) readable.set(row.id, janReadableOf(row));
  for (const row of scoredControls) readable.set(row.id, janReadableOfControl(row));
  const candidateReadings = new Map(roster.ladders.candidates.map((ladder) => [ladder.name, janG5Reading(ladder, readable, roster.g5, ladder.family === "jsl")]));

  // Item 5's triggers, then the conditional rows: a row whose trigger did not fire refuses the table; a fired trigger's missing rows are owed.
  const presentOf = (ladderName: string): string[] => janLadderNamed(roster, ladderName).ids.filter((id) => presentConditional.some((row) => row.id === id));
  const floor = janFloorTrigger(readable, roster, presentOf(roster.triggers.floor.ladder));
  const slopeReading = candidateReadings.get(roster.triggers.secondWindow.candidate) as JanG5Reading;
  const secondWindow = janSecondWindowTrigger(slopeReading, roster, presentOf(roster.triggers.secondWindow.ladder));
  const conditionalProblems: string[] = [];
  for (const trigger of [floor, secondWindow]) {
    if (trigger.rowsPresent.length > 0 && !trigger.fired) conditionalProblems.push(`${trigger.rowsPresent.join(", ")} ran, but the ${trigger.ladder}'s trigger did not fire (${trigger.detail})`);
  }
  for (const row of presentConditional) if (!row.built) conditionalProblems.push(`${row.id}: the floor arm is not built, so no row of it can be read`);
  if (conditionalProblems.length > 0) throw new Error(`refusing to assemble the January table: ${conditionalProblems.join("; ")}`);
  const scoredConditional = presentConditional.map((registered) => scoreJanRow(registered, inputOf(registered.id), scratch));
  for (const row of scoredConditional) readable.set(row.id, janReadableOf(row));
  const conditionalReadings = roster.ladders.conditional.map((ladder) => {
    const trigger = ladder.name === floor.ladder ? floor : secondWindow;
    if (!trigger.fired) return janConditionalReading(ladder, "dropped by name", `untriggered (${trigger.detail})`);
    if (trigger.owed.length > 0) return janConditionalReading(ladder, "owed", `triggered; rows owed: ${trigger.owed.join(", ")} (G5 drops it by name if unfinished by 2027-01-10)`);
    return janG5Reading(ladder, readable, roster.g5, ladder.family === "jsw");
  });
  // slope's R_w label, from the second window's reading (item 6).
  const secondWindowReading = conditionalReadings.find((reading) => reading.ladder === roster.g5.secondWindow.ladder) as JanG5Reading;
  const candidateList = roster.ladders.candidates.map((ladder) => {
    const reading = candidateReadings.get(ladder.name) as JanG5Reading;
    if (ladder.name !== roster.triggers.secondWindow.candidate || reading.reading !== "converged") return reading;
    const { label } = janSecondWindowLabel(secondWindowReading, readable, roster.g5);
    return label === null ? reading : { ...reading, labels: [...reading.labels, label], detail: `${reading.detail} (${label})` };
  });
  const controlReadings = roster.ladders.controls.map((ladder) => janG5Reading(ladder, readable, roster.g5, false));
  const clauseRule = roster.controlClause;
  const controlClauses = clauseRule.measures.map((measure) => {
    const fine = janValueAt(readable, clauseRule.fine, roster.g5.endTimeS, measure);
    const coarse = janValueAt(readable, clauseRule.coarse, roster.g5.endTimeS, measure);
    const both = fine !== null && coarse !== null;
    return { measure, fine, coarse, pair: both ? v4Pair(fine, coarse) : null, under: both && v4DiffersUnder(fine, coarse, clauseRule.fraction) };
  });

  const allRows = [...scoredCandidates, ...scoredConditional];
  const ladders = [
    ...roster.ladders.candidates,
    ...roster.ladders.conditional.filter((ladder) => ladder.ids.some((id) => presentConditional.some((row) => row.id === id))),
    ...roster.ladders.controls,
  ];
  const { pairs, orders } = janPairsAndOrders(readable, ladders, [roster.g5.readoutTimeS, roster.g5.endTimeS]);
  const scoredForForecasts = new Map<string, { readonly status: V4RowStatus; readonly wallSeconds: number; readonly readings: JanReadings | null }>();
  for (const row of allRows) scoredForForecasts.set(row.id, row);
  for (const row of scoredControls) scoredForForecasts.set(row.id, { status: row.status, wallSeconds: row.wallSeconds, readings: null });
  const triggers = { floor, secondWindow };
  const agreementRows = allRows.map((row) => row.probe).filter((row): row is JanProbeAgreementRow => row !== null);
  const pinned = own.pinnedNode === undefined ? null : own.pinnedNode.trim().replace(/^v?/, "v");
  const rowNodes = [...new Set([...candidates, ...controls].map((input) => String(input.row.run?.node)))].sort();
  const regressionNodes = [...new Set(own.regressionNodes ?? [])].sort();
  const consumedOf = (role: string, input: { readonly source: string; readonly rowSha256: string; readonly row: { readonly id: string; readonly run: { readonly commit: string } }; readonly field: AxiRowInput["field"]; readonly events: null | { readonly sha256: string } }) => ({
    id: input.row.id,
    role,
    source: input.source,
    rowSha256: input.rowSha256,
    fieldSha256: input.field?.sha256 ?? "",
    eventsSha256: input.events?.sha256 ?? "",
    commit: input.row.run.commit,
  });
  return {
    schema: JAN_TABLE_SCHEMA,
    label: JAN_LABEL,
    claimBoundary: JAN_CLAIM_BOUNDARY,
    registeredRows: roster.cases.length + roster.controls.length,
    commit: own.commit,
    clean: own.clean,
    node: {
      pinned,
      table: own.node ?? null,
      rows: rowNodes,
      regression: regressionNodes,
      allOnPinned: pinned !== null && own.node === pinned && rowNodes.every((node) => node === pinned) && regressionNodes.length > 0 && regressionNodes.every((node) => node === pinned),
    },
    consumed: [
      ...roster.cases.map((registered) => consumedOf("candidate", inputOf(registered.id))),
      ...presentConditional.map((registered) => consumedOf("conditional", inputOf(registered.id))),
      ...roster.controls.map((registered) => consumedOf("control", controls.find((input) => input.row.id === registered.id) as V4RowInput)),
    ],
    rows: allRows,
    controls: scoredControls,
    pairs,
    orders,
    g5: {
      candidates: candidateList,
      conditional: conditionalReadings,
      controls: controlReadings,
      controlClause: { passes: controlClauses.every((clause) => clause.under), clauses: controlClauses },
    },
    isolation: janIsolationReading(readable, roster),
    triggers,
    forecasts: roster.forecasts.map((forecast) => janMarkForecast(forecast, readable, scoredForForecasts, triggers, roster)),
    agreement: { rows: agreementRows, allEqual: agreementRows.every((row) => row.allEqual), diagnose: agreementRows.filter((row) => row.diagnose).map((row) => row.id) },
    readings: {
      rows: allRows.map((row) => ({
        id: row.id,
        rimTopWidthCells: row.readings?.rimTop.widthMean ?? null,
        rimTopWidthM: row.readings?.rimTop.widthMeanM ?? null,
        rimTopSurfaceMean: row.readings?.rimTop.surfaceMean ?? null,
        rimTopMeanG: row.readings?.rimTop.meanG?.mean ?? null,
        facetLawShare: row.readings?.facetLawShare ?? null,
        steppedCellsMean: row.readings?.steppedCells.mean.mean ?? null,
        oneCell: row.states.map((state) => ({ state: state.name, timeS: state.timeS, rims: state.shape.oneCellRimCells, plates: state.shape.oneCellPlateCells })),
      })),
    },
    regression: { v1v3, v1b, v4Fields, v4Events },
    scope: JAN_SCOPE,
    checksBySuite: JAN_CHECKS_BY_SUITE,
    controlsExecutedBySuite: JAN_SUITE_CONTROLS,
  };
}

// ---------------------------------------------------------------------------------------------
// The WP4 follow-up protocol on corner cells (registered 2026-12-05 before any follow-up code; items 1
// and 5 to 10). The producer grows a corner-basal row (fcb-<h>) by solver-axi's growToTime to 8 s
// with its 4 s readout and writes January's three files: the field file in January's layout (the
// published states with their classes and laws, and check 5's two start fields; item 7 compares its
// bytes with the probe's), the events file (January's per-solve records under this protocol's own
// header, which names the fcb id and the corner-basal arm) and the row record (January's extract with
// item 6's corner-cell readings and V4's run block). The table reads the four candidate rows below
// --in, January's eight reruns below --regression-jan and V4's twelve reruns below --regression-v4,
// refuses to assemble while any registered row, reading, check or check 11's comparison is missing or
// fails, and recomputes every number it reports from the published bytes with checks.ts's copies,
// corner-basal's among them (Rule 9), reading the probe's side from the committed probe records.
// Numerics and development evidence only: no physical or validation claim. Pure module: no Node APIs.

export const CORNER_ROW_SCHEMA = "phase10-axisymmetric-corner-row-v1" as const;
export const CORNER_EVENTS_SCHEMA = "phase10-axisymmetric-corner-events-v1" as const;
export const CORNER_TABLE_SCHEMA = "phase10-axisymmetric-corner-table-v1" as const;

/** A corner-basal row's events file: January's per-solve records (no slope cells) under the follow-up's header. */
export interface CornerEventsFile {
  readonly schema: typeof CORNER_EVENTS_SCHEMA;
  readonly label: typeof CORNER_LABEL;
  readonly id: string;
  readonly arm: AxiArm;
  readonly measureOrder: readonly string[];
  readonly runOrder: readonly string[];
  readonly stepOrder: readonly string[];
  readonly events: readonly JanEventRecord[];
}

/**
 * Item 6's readings of a corner-basal row ("Reported, not deciding", and the precondition's count), over
 * 4 to 8 s and at the two states' solves, every solve's classes from the occupancy rebuilt from the
 * recorded completions. None decides a reading but the precondition's.
 */
export interface CornerReadings {
  readonly fromS: number;
  readonly toS: number;
  readonly solves: number;
  readonly boundary: JanCountReading;
  readonly facing: JanCountReading;
  readonly kink: JanCountReading;
  readonly concave: JanCountReading;
  /** Kink and concave cells together (the corner cells). */
  readonly corner: JanCountReading;
  /** The corner cells' time-weighted mean over the boundary cells', 4 to 8 s; null without boundary cells. */
  readonly cornerShareOfBoundary: number | null;
  /** Facing cells in runs V4's classification does not call top terraces. */
  readonly steppedCells: JanCountReading;
  readonly basalDown: JanCountReading;
  readonly prismIn: JanCountReading;
  /** V4 item 5's rim top on V4's classification: width in cells and metres, its outer cell's surface value. */
  readonly rimTop: V4RimTopWindow & { readonly widthMeanM: number | null };
  /** Law switches between consecutive solves by V4's classification and by the arm's own law (corner-basal's). */
  readonly lawSwitches: { readonly v4: V4LawSwitches; readonly own: V4LawSwitches };
  /**
   * The precondition's count, read as January's build reads its window (the solves starting in [4, 8] s): those with a kink or concave
   * cell, those with none, and those with a kink cell (F62's second clause, item 7).
   */
  readonly precondition: { readonly solvesInWindow: number; readonly solvesWithCornerCell: number; readonly solvesWithNone: number; readonly solvesWithKinkCell: number };
  /** Solves, at any time, with a concave cell (item 2, "Concave cells"; item 6, "Scope"). */
  readonly solvesWithConcaveCell: number;
}

export interface CornerRowRecord {
  readonly schema: typeof CORNER_ROW_SCHEMA;
  readonly label: typeof CORNER_LABEL;
  readonly claimBoundary: string;
  readonly id: string;
  readonly case: CornerCase;
  readonly kind: "timed-growth";
  /** The solver's own record of the arm, conditions, constants and outer faces. */
  readonly arm: AxiArm;
  readonly conditions: AxiConditionsRecord;
  readonly physics: AxiPhysicsRecord;
  readonly outer: AxiOuter;
  readonly grid: AxiSteadyRow["grid"];
  readonly startFilledCells: ReadonlyArray<readonly [number, number]>;
  readonly growth: V4RowRecord["growth"];
  readonly states: readonly V4StateRecord[];
  readonly startCheck: JanStartCheckRecord | null;
  readonly readings: CornerReadings | null;
  readonly field: AxiFieldRecord;
  readonly events: { readonly file: string; readonly bytes: number; readonly sha256: string; readonly count: number };
  readonly run: JanRunRecord;
}

// ---------------------------------------------------------------------------------------------
// The follow-up's producer.

export interface SolvedCornerCase {
  readonly case: CornerCase;
  readonly grid: AxiGrid;
  readonly startFilled: Uint8Array;
  readonly result: TimedGrowthResult | null;
  /** A thrown error out of growToTime (a zero conductance): the row's failure. */
  readonly error: string | null;
  readonly growthSeconds: number;
}

/** The solver's arm of a follow-up row: corner-basal, refused by name if a case names any other. */
export function cornerSolverArm(row: Pick<CornerCase, "id" | "arm">): AxiArm {
  if (row.arm.kind !== "corner-basal") throw new Error(`${row.id}: a follow-up row grows the corner-basal arm, not the ${row.arm.kind} arm (follow-up item 1)`);
  return row.arm;
}

/** Grow a follow-up row to its end time with its readout (items 3 and 4: January's engine through growToTime). */
export function solveCornerCase(row: CornerCase): SolvedCornerCase {
  const arm = cornerSolverArm(row);
  const grid = makeAxiGrid(janGridSpec(row));
  const startFilled = fillByCentre(grid, (rCells, zCells) => insideNominalBody(row.body, rCells, zCells));
  const began = performance.now();
  let result: TimedGrowthResult | null = null;
  let error: string | null = null;
  try {
    result = growToTime({ grid, filled: startFilled, arm, conditions: v4Conditions(), outer: row.outer, endTimeS: row.endTimeS, readoutTimesS: row.readoutTimesS });
  } catch (thrown) {
    error = message(thrown);
  }
  return { case: row, grid, startFilled, result, error, growthSeconds: (performance.now() - began) / 1000 };
}

/** The field file's arrays in January's layout (item 1; item 7 compares the file's bytes with the probe's). */
export function cornerFieldArrays(solved: SolvedCornerCase): Array<{ readonly name: string; readonly data: Float64Array }> {
  return janFieldArrays(solved);
}

/** The events file of a grown corner-basal row: January's per-solve records under the follow-up's header. */
export function cornerEventsFile(solved: SolvedCornerCase): CornerEventsFile {
  const events = steppedEventRecords(solved.grid, solved.startFilled, solved.result);
  return {
    schema: CORNER_EVENTS_SCHEMA,
    label: CORNER_LABEL,
    id: solved.case.id,
    arm: cornerSolverArm(solved.case),
    measureOrder: [...V4_MEASURE_ORDER],
    runOrder: [...V4_RUN_ORDER],
    stepOrder: [...V4_STEP_ORDER],
    events,
  };
}

/**
 * Item 6's readings of a corner-basal row from its trajectory (January's replay, corner-basal taken
 * explicitly): the window from the readout to the end time (4 to 8 s on every registered row), and the
 * readout's and the end time's solves.
 */
export function cornerReadingsOf(
  trajectory: JanTrajectory,
  row: Pick<CornerCase, "endTimeS" | "readoutTimesS" | "cellSizeM">,
  stateEvents: { readonly readout: number | null; readonly end: number | null },
): CornerReadings {
  const samples = trajectory.samples;
  const times = samples.map((sample) => sample.timeS);
  const fromS = row.readoutTimesS[0] ?? 0;
  const toS = row.endTimeS;
  const count = (pick: (sample: JanSolveSample) => number): JanCountReading => {
    const values = samples.map(pick);
    return {
      mean: janWindowMean(times, values, row.endTimeS, fromS, toS),
      atReadout: stateEvents.readout === null ? null : (values[stateEvents.readout] ?? null),
      atEnd: stateEvents.end === null ? null : (values[stateEvents.end] ?? null),
      largest: values.reduce((most, value) => Math.max(most, value), 0),
    };
  };
  const boundary = count((sample) => sample.boundary);
  const corner = count((sample) => sample.kink + sample.concave);
  const rimWindow = v4RimTopWindow(
    samples.map((sample) => ({ timeS: sample.timeS, width: sample.rimTop === null ? null : sample.rimTop.width, surface: sample.rimTop === null ? null : sample.rimTop.surface })),
    row.endTimeS,
    fromS,
    toS,
  );
  let solvesInWindow = 0;
  let solvesWithCornerCell = 0;
  let solvesWithKinkCell = 0;
  for (const sample of samples) {
    // January's build reads the window as the solves starting in [4, 8] s.
    if (!(sample.timeS >= fromS && sample.timeS <= toS)) continue;
    solvesInWindow++;
    if (sample.kink + sample.concave > 0) solvesWithCornerCell++;
    if (sample.kink > 0) solvesWithKinkCell++;
  }
  return {
    fromS,
    toS,
    solves: samples.length,
    boundary,
    facing: count((sample) => sample.facing),
    kink: count((sample) => sample.kink),
    concave: count((sample) => sample.concave),
    corner,
    cornerShareOfBoundary: corner.mean.mean === null || boundary.mean.mean === null || !(boundary.mean.mean > 0) ? null : corner.mean.mean / boundary.mean.mean,
    steppedCells: count((sample) => sample.stepped),
    basalDown: count((sample) => sample.basalDown),
    prismIn: count((sample) => sample.prismIn),
    rimTop: { ...rimWindow, widthMeanM: rimWindow.widthMean === null ? null : rimWindow.widthMean * row.cellSizeM },
    lawSwitches: { v4: trajectory.lawSwitches.v4, own: trajectory.lawSwitches.own },
    precondition: { solvesInWindow, solvesWithCornerCell, solvesWithNone: solvesInWindow - solvesWithCornerCell, solvesWithKinkCell },
    solvesWithConcaveCell: samples.filter((sample) => sample.concave > 0).length,
  };
}

/** Assemble a corner-basal row record from a solved row, its events file and the two files' digests (item 1: January's extract). */
export function assembleCornerRow(
  solved: SolvedCornerCase,
  eventsFile: CornerEventsFile,
  field: AxiFieldRecord,
  events: { readonly file: string; readonly bytes: number; readonly sha256: string },
  run: JanRunRecord,
): CornerRowRecord {
  const row = solved.case;
  const arm = cornerSolverArm(row);
  const records = eventsFile.events;
  const parts = steppedRowParts(solved, row, arm, records);
  const readings = parts.trajectory === null ? null : cornerReadingsOf(parts.trajectory, row, parts.stateEvents);
  return {
    schema: CORNER_ROW_SCHEMA,
    label: CORNER_LABEL,
    claimBoundary: CORNER_CLAIM_BOUNDARY,
    id: row.id,
    case: row,
    kind: "timed-growth",
    arm: parts.arm,
    conditions: parts.conditions,
    physics: parts.physics,
    outer: parts.outer,
    grid: parts.grid,
    startFilledCells: parts.startFilledCells,
    growth: parts.growth,
    states: parts.states,
    startCheck: parts.startCheck,
    readings,
    field,
    events: { ...events, count: records.length },
    run,
  };
}

// ---------------------------------------------------------------------------------------------
// The follow-up's table: each fcb row scored by the scorer January's rows share (identity, files,
// checks 1, 2, 3, 5, 7, 8, 12 and 13 with corner-basal's copy), item 6's corner-cell readings and item
// 7's probe agreement; January's eight reruns by January's scorer and V4's twelve by V4's; then G6's
// reading of corner-basal (item 6), the reruns' readings by January's rules, the isolation reading,
// check 11 and the table's refusals (item 10).

/** A corner-basal row record as the table reads it, with its two files as read. */
export interface CornerRowInput {
  readonly source: string;
  readonly rowSha256: string;
  readonly row: CornerRowRecord;
  readonly field: AxiRowInput["field"];
  readonly events: null | { readonly sha256: string; readonly bytes: number; readonly record: CornerEventsFile };
}

/**
 * Item 7's probe agreement of one fcb row with the probe's corner-basal record (probe/corner-basal/
 * jat-<h>.row.json): L, R0, D, H0 and V at 4 s and 8 s, the solve and completion counts, Newton steps,
 * inner iterations, restarts, the largest outer measure and balance, and the field file's sha256 and
 * bytes, bit for bit. The probe's side is read from the committed record; the solver's is recomputed from
 * the published bytes (the states from the field file, the counts and maxima from the events file, the
 * digest from the field file as read).
 */
export interface CornerProbeAgreementRow {
  readonly id: string;
  readonly file: string;
  readonly values: ReadonlyArray<{
    readonly timeS: number;
    readonly measure: "L" | "R0" | "D" | "H0" | "V";
    readonly solver: number | null;
    readonly probe: number | null;
    readonly relative: number | null;
    readonly equal: boolean;
  }>;
  readonly counts: ReadonlyArray<{ readonly name: string; readonly solver: number | null; readonly probe: number | null; readonly equal: boolean }>;
  readonly largest: ReadonlyArray<{ readonly name: "outer measure" | "balance"; readonly solver: number | null; readonly probe: number | null; readonly relative: number | null; readonly equal: boolean }>;
  readonly field: { readonly solver: RegressionDigest | null; readonly probe: RegressionDigest | null; readonly equal: boolean };
  readonly allEqual: boolean;
  readonly largestRelative: number | null;
  /** A difference above 1e-6 relative, a missing value, a different count or any digest difference: diagnosed before the table is read, both values reported. */
  readonly diagnose: boolean;
}

/** The kink and concave cells' coefficient and surface value at one published state, from the copy's closure (item 6, reported). */
export interface CornerClosureReading {
  readonly state: string;
  readonly timeS: number;
  readonly kink: number;
  readonly concave: number;
  readonly coefficient: null | { readonly smallest: number; readonly mean: number; readonly largest: number };
  readonly surface: null | { readonly smallest: number; readonly mean: number; readonly largest: number };
}

export interface CornerTableRow {
  readonly id: string;
  readonly family: CornerCase["family"];
  readonly role: CornerCase["role"];
  readonly cellTag: string;
  readonly cellSizeM: number;
  readonly heldOut: boolean;
  readonly description: string;
  readonly status: V4RowStatus;
  readonly refusal: string | null;
  readonly failure: string | null;
  readonly source: string;
  readonly rowSha256: string;
  readonly states: readonly V4TableState[];
  readonly checks: readonly CheckResult[];
  readonly checksPassed: boolean;
  readonly solves: V4TableRow["solves"];
  /** Check 5's two starts (item 4: on the start body corner-basal is all-top), each uptake recomputed with the copy, and the order argument's largest alphaHK(s*) F (F the window F). */
  readonly startCheck: JanTableRow["startCheck"];
  readonly readings: CornerReadings | null;
  readonly cornerClosure: readonly CornerClosureReading[];
  readonly probe: CornerProbeAgreementRow | null;
  readonly stall: null | { readonly signature: boolean; readonly detail: string };
  readonly wallSeconds: number;
  readonly peakResidentKiB: number | null;
}

function cornerBase(registered: CornerCase): Pick<CornerTableRow, "id" | "family" | "role" | "cellTag" | "cellSizeM" | "heldOut" | "description"> {
  return {
    id: registered.id,
    family: registered.family,
    role: registered.role,
    cellTag: registered.cellTag,
    cellSizeM: registered.cellSizeM,
    heldOut: registered.heldOut,
    description: registered.description,
  };
}

function cornerUnscored(registered: CornerCase, input: CornerRowInput, status: V4RowStatus, refusal: string | null, failure: string | null): CornerTableRow {
  const run = input.row?.run;
  return {
    ...cornerBase(registered),
    status,
    refusal,
    failure,
    source: input.source,
    rowSha256: input.rowSha256,
    states: [],
    checks: [],
    checksPassed: false,
    solves: null,
    startCheck: null,
    readings: null,
    cornerClosure: [],
    probe: null,
    stall: null,
    wallSeconds: Number.isFinite(run?.wallSeconds) ? run.wallSeconds : Number.NaN,
    peakResidentKiB: Number.isFinite(run?.peakResidentKiB) ? run.peakResidentKiB : null,
  };
}

/** The kink and concave cells' closure at each published state, from the copy (item 6: smallest, mean, largest). */
export function cornerClosureAtStates(copies: readonly SteppedStateCopy[]): CornerClosureReading[] {
  const { classes } = HARNESS_TERRACE_CODES;
  return copies.map(({ name, timeS, copy }) => {
    let kink = 0;
    let concave = 0;
    const coefficients: number[] = [];
    const surfaces: number[] = [];
    for (let p = 0; p < copy.n; p++) {
      if (copy.active[p] !== 1 || copy.crystalFaces[p] === 0) continue;
      const kind = copy.classification.cellClass[p] as number;
      if (!harnessCornerClass(kind)) continue;
      if (kind === classes.kink) kink++;
      else concave++;
      coefficients.push(copy.coefficient[p] as number);
      surfaces.push(copy.surface[p] as number);
    }
    const summary = (values: readonly number[]): CornerClosureReading["coefficient"] =>
      values.length === 0
        ? null
        : {
            smallest: values.reduce((least, value) => Math.min(least, value), Number.POSITIVE_INFINITY),
            mean: values.reduce((sum, value) => sum + value, 0) / values.length,
            largest: values.reduce((most, value) => Math.max(most, value), Number.NEGATIVE_INFINITY),
          };
    return { state: name, timeS, kink, concave, coefficient: summary(coefficients), surface: summary(surfaces) };
  });
}

/** Item 7's agreement of one fcb row with its committed probe record. */
function cornerProbeAgreement(
  registered: CornerCase,
  states: readonly V4TableState[],
  solves: NonNullable<V4TableRow["solves"]>,
  field: RegressionDigest | null,
  scratch: ReadonlyMap<string, unknown>,
): CornerProbeAgreementRow | null {
  if (registered.probe === null) return null;
  const record = scratch.get(registered.probe.file) as Record<string, unknown> | undefined;
  const probeStates = (Array.isArray(record?.["states"]) ? record["states"] : []) as ReadonlyArray<{ readonly timeS?: unknown; readonly shape?: Record<string, unknown> }>;
  const relativeOf = (solver: number | null, probe: number | null): number | null =>
    solver === null || probe === null ? null : solver === probe ? 0 : Math.abs(solver - probe) / Math.abs(probe);
  const numberOf = (value: unknown): number | null => (typeof value === "number" ? value : null);
  const values: Array<CornerProbeAgreementRow["values"][number]> = [];
  for (const timeS of [...registered.readoutTimesS, registered.endTimeS]) {
    const mine = states.find((state) => state.timeS === timeS);
    const theirs = probeStates.find((state) => state.timeS === timeS)?.shape;
    const pairs: Array<readonly ["L" | "R0" | "D" | "H0" | "V", "halfLengthM" | "equatorRadiusM" | "hollowDepthM" | "axisHeightM" | "volumeM3"]> = [
      ["L", "halfLengthM"],
      ["R0", "equatorRadiusM"],
      ["D", "hollowDepthM"],
      ["H0", "axisHeightM"],
      ["V", "volumeM3"],
    ];
    for (const [measure, key] of pairs) {
      const solver = mine === undefined ? null : mine.shape[key];
      const probe = numberOf(theirs?.[key]);
      values.push({ timeS, measure, solver, probe, relative: relativeOf(solver, probe), equal: solver !== null && probe !== null && solver === probe });
    }
  }
  const growth = (record?.["growth"] ?? null) as null | Record<string, unknown>;
  const newton = (growth?.["newtonSteps"] ?? null) as null | Record<string, unknown>;
  const largestRecord = (growth?.["largest"] ?? null) as null | Record<string, unknown>;
  const counts = (
    [
      ["solves", solves.count, numberOf(growth?.["events"])],
      ["completions", solves.completions, numberOf(growth?.["completions"])],
      ["Newton steps", solves.newtonStepsTotal, numberOf(newton?.["total"])],
      ["largest Newton steps in a solve", solves.newtonStepsLargest, numberOf(newton?.["largestPerSolve"])],
      ["inner iterations", solves.innerIterations, numberOf(growth?.["innerIterations"])],
      ["restarts", solves.restarts, numberOf(growth?.["restarts"])],
    ] as const
  ).map(([name, solver, probe]) => ({ name, solver, probe, equal: solver !== null && probe !== null && solver === probe }));
  const largest = (
    [
      ["outer measure", solves.largestOuterMeasure, numberOf(largestRecord?.["outerMeasure"])],
      ["balance", solves.largestBalance, numberOf(largestRecord?.["balance"])],
    ] as const
  ).map(([name, solver, probe]) => ({ name, solver, probe, relative: relativeOf(solver, probe), equal: solver !== null && probe !== null && solver === probe }));
  const probeField = (record?.["field"] ?? null) as null | Record<string, unknown>;
  const probeDigest: RegressionDigest | null =
    typeof probeField?.["sha256"] === "string" && typeof probeField["bytes"] === "number" ? { sha256: probeField["sha256"], bytes: probeField["bytes"] } : null;
  const fieldEqual = field !== null && probeDigest !== null && field.sha256 === probeDigest.sha256 && field.bytes === probeDigest.bytes;
  const relatives = [...values, ...largest].map((entry) => entry.relative).filter((value): value is number => value !== null);
  const largestRelative = relatives.length === 0 ? null : relatives.reduce((most, value) => Math.max(most, value), 0);
  return {
    id: registered.id,
    file: registered.probe.file,
    values,
    counts,
    largest,
    field: { solver: field, probe: probeDigest, equal: fieldEqual },
    allEqual: values.every((entry) => entry.equal) && counts.every((entry) => entry.equal) && largest.every((entry) => entry.equal) && fieldEqual,
    largestRelative,
    diagnose:
      [...values, ...largest].some((entry) => entry.relative === null || entry.relative > CORNER_PROBE_DIAGNOSE_RELATIVE) || counts.some((entry) => !entry.equal) || !fieldEqual,
  };
}

/** Score one fcb row: identity, files, the published states, checks with corner-basal's copy, item 6's readings and item 7's probe agreement. */
export function scoreCornerRow(registered: CornerCase, input: CornerRowInput, scratch: ReadonlyMap<string, unknown>): CornerTableRow {
  const grid = harnessGrid(janGridSpec(registered));
  const problem = steppedIdentityProblem(registered, input, grid, {
    rowSchema: CORNER_ROW_SCHEMA,
    label: CORNER_LABEL,
    eventsSchema: CORNER_EVENTS_SCHEMA,
    noStartCheck: "a corner-basal row records no start check (check 5)",
  });
  if (problem !== null) return cornerUnscored(registered, input, "refused", problem, null);
  const arm = cornerSolverArm(registered);
  const score = scoreSteppedRow(registered, input, grid, arm);
  if (!score.scored) return cornerUnscored(registered, input, score.status, score.refusal, score.failure);
  const row = input.row;
  const growth = row.growth;
  const readout = row.states.find((state) => state.name === "readout");
  const final = row.states.find((state) => state.name === "final");
  return {
    ...cornerBase(registered),
    status: score.status,
    refusal: null,
    failure: growth.failure,
    source: input.source,
    rowSha256: input.rowSha256,
    states: score.states,
    checks: score.checks,
    checksPassed: score.checksPassed,
    solves: score.solves,
    startCheck: score.startCheck,
    readings: cornerReadingsOf(score.trajectory, registered, { readout: readout?.eventIndex ?? null, end: final?.eventIndex ?? null }),
    cornerClosure: cornerClosureAtStates(score.copies),
    probe: score.solves === null ? null : cornerProbeAgreement(registered, score.states, score.solves, input.field === null ? null : { sha256: input.field.sha256, bytes: input.field.bytes }, scratch),
    stall: growth.failure === "newton-step-limit" ? v4StallSignature(score.events[score.events.length - 1]?.newtonSteps ?? null, growth.innerBalanceFloor) : null,
    wallSeconds: row.run.wallSeconds,
    peakResidentKiB: Number.isFinite(row.run.peakResidentKiB) ? row.run.peakResidentKiB : null,
  };
}

/** An fcb row as G6's reading reads it (January's readable form; corner-basal has no facet-law precondition of slope's). */
export function cornerReadableOf(row: CornerTableRow): JanReadable {
  return {
    id: row.id,
    status: row.status,
    refusal: row.refusal,
    failure: row.failure,
    checksPassed: row.checksPassed,
    failing: row.checks.filter((check) => !check.passed).map((check) => check.check),
    states: row.states,
    exercised: null,
    facetLawSolves: null,
    facetLaw: null,
  };
}

/** The precondition's corner-cell count of an fcb row (item 6): the solves starting from 4 to 8 s, and those with a kink or concave cell; null when the row is not scored. */
export interface CornerExercise {
  readonly solvesInWindow: number;
  readonly solvesWithCornerCell: number;
}

/** G6's reading of corner-basal (item 6): "converged" with its labels, "not converged", or "not read" with its reasons. */
export interface CornerG6Reading {
  readonly ladder: string;
  readonly family: string;
  readonly role: JanLadder["role"];
  readonly rows: readonly string[];
  readonly reading: "converged" | "not converged" | "not read";
  readonly labels: readonly string[];
  readonly notReadBecause: readonly string[];
  readonly precondition: {
    readonly holds: boolean;
    readonly rows: ReadonlyArray<{
      readonly id: string;
      readonly hollowDepthM: number | null;
      readonly positive: boolean;
      readonly solvesInWindow: number | null;
      readonly solvesWithCornerCell: number | null;
      readonly exercised: boolean | null;
    }>;
  };
  /** The converged test at the end time and the same test at the readout (the "at 8 s only" label). */
  readonly clauses: readonly JanG5Clause[];
  readonly clausesAtReadout: readonly JanG5Clause[];
  /** The growth pairs at the end time and whether each is 5% or more in magnitude (the "growth not converged" label). */
  readonly growthPairs: ReadonlyArray<{ readonly measure: JanMeasure; readonly fine: number | null; readonly coarse: number | null; readonly pair: number | null; readonly fractionOrMore: boolean }>;
  readonly gridError: readonly JanGridErrorRecord[];
  readonly detail: string;
}

/**
 * G6's reading of corner-basal by item 6 (January item 6's test, thresholds and labels, unchanged): not
 * read when a row has a named failure, a refusal or a failed check, or when the precondition fails
 * ("not exercised": D at 8 s not positive on fcb-0p1 or fcb-0p05, or no kink or concave cell on one of
 * them at a solve starting from 4 to 8 s); otherwise converged when each of L, R0 and D at 8 s differs
 * between 0.1 and 0.05 um by under 5% of its 0.05 um value, with "passes V4's test, growth not converged"
 * and "at 8 s only" as there (slope's labels do not apply); otherwise not converged.
 */
export function cornerG6Reading(ladder: JanLadder, rows: ReadonlyMap<string, JanReadable>, exercise: ReadonlyMap<string, CornerExercise | null>, rule: JanRoster["g5"]): CornerG6Reading {
  const ids = ladder.ids;
  const fine = ids[ids.length - 1] as string;
  const coarse = ids[ids.length - 2] as string;
  const notRead: string[] = [];
  for (const id of ids) {
    const row = rows.get(id);
    if (row === undefined) notRead.push(`${id} is missing`);
    else if (row.status === "refused") notRead.push(`${id} is refused (${row.refusal ?? ""})`);
    else if (row.status === "failed" || row.status === "not-converged") notRead.push(`${id} has a named failure (${row.failure ?? row.status})`);
    else if (!row.checksPassed) notRead.push(`${id} fails check(s) ${row.failing.join(", ")}`);
  }
  const preconditionRows = [coarse, fine].map((id) => {
    const depth = janValueAt(rows, id, rule.endTimeS, "D");
    const count = exercise.get(id) ?? null;
    return {
      id,
      hollowDepthM: depth,
      positive: depth !== null && depth > 0,
      solvesInWindow: count === null ? null : count.solvesInWindow,
      solvesWithCornerCell: count === null ? null : count.solvesWithCornerCell,
      exercised: count === null ? null : count.solvesWithCornerCell > 0,
    };
  });
  const holds = preconditionRows.every((entry) => entry.positive && entry.exercised === true);
  if (!holds) {
    // A finest row that is not scored leaves the precondition unread (its reason is listed above); a scored one that fails it is not exercised.
    const unread: string[] = [];
    const failing: string[] = [];
    for (const entry of preconditionRows) {
      if (entry.hollowDepthM === null || entry.exercised === null) {
        unread.push(entry.id);
        continue;
      }
      if (!entry.positive) failing.push(`D at ${String(rule.endTimeS)} s is not positive on ${entry.id}`);
      if (entry.exercised !== true) failing.push(`no kink or concave cell of ${entry.id} at a solve from ${String(JAN_WINDOW_FROM_S)} to ${String(JAN_WINDOW_TO_S)} s`);
    }
    if (unread.length > 0) notRead.push(`the precondition is not read on ${unread.join(" and ")}`);
    if (failing.length > 0) notRead.push(`not exercised: ${failing.join("; ")}`);
  }
  const clauses = janClauses(rows, fine, coarse, rule.endTimeS, rule.measures, rule.fraction);
  const clausesAtReadout = janClauses(rows, fine, coarse, rule.readoutTimeS, rule.measures, rule.fraction);
  const growthPairs = rule.growthMeasures.map((measure) => {
    const fineValue = janValueAt(rows, fine, rule.endTimeS, measure);
    const coarseValue = janValueAt(rows, coarse, rule.endTimeS, measure);
    const both = fineValue !== null && coarseValue !== null;
    return { measure, fine: fineValue, coarse: coarseValue, pair: both ? v4Pair(fineValue, coarseValue) : null, fractionOrMore: both && v4DiffersAtLeast(fineValue, coarseValue, rule.fraction) };
  });
  const read = notRead.length === 0;
  const converged = read && clauses.every((clause) => clause.under);
  const labels: string[] = [];
  if (converged) {
    if (growthPairs.some((pair) => pair.fractionOrMore)) labels.push(JAN_G5_LABEL_GROWTH);
    if (!clausesAtReadout.every((clause) => clause.under)) labels.push(JAN_G5_LABEL_END_ONLY);
  }
  const reading: CornerG6Reading["reading"] = !read ? "not read" : converged ? "converged" : "not converged";
  return {
    ladder: ladder.name,
    family: ladder.family,
    role: ladder.role,
    rows: ids,
    reading,
    labels,
    notReadBecause: notRead,
    precondition: { holds, rows: preconditionRows },
    clauses,
    clausesAtReadout,
    growthPairs,
    gridError: janGridError(ladder, rows, rule.endTimeS, [...rule.measures, ...rule.growthMeasures]),
    detail: read
      ? `${reading}${labels.length === 0 ? "" : ` (${labels.join("; ")})`}: ${clauses.map((clause) => `${clause.measure} pair ${clause.pair === null ? "none" : String(clause.pair)}`).join(", ")}`
      : `not read (${notRead.join("; ")})`,
  };
}

/** Item 6's isolation reading: corner-basal's finest pairs of D, L - 4 um and H0 - 4 um at 8 s called nearer all-top's or uniform-facet's. */
export interface CornerIsolationReading {
  readonly read: boolean;
  readonly notReadBecause: readonly string[];
  readonly calls: ReadonlyArray<{
    readonly measure: JanMeasure;
    readonly candidate: number | null;
    /** all-top's pair (jat), then uniform-facet's (v4u). */
    readonly first: number | null;
    readonly second: number | null;
    readonly nearness: JanNearness | null;
    /** The rule the pair is nearer ("all-top" or "uniform-facet"), or "neither" on an exact tie; null when not read. */
    readonly call: string | null;
  }>;
  readonly reading: "like uniform-facet" | "like all-top" | "mixed" | "not read";
  /** G6's reading of corner-basal, which the results page states beside this one (item 6). */
  readonly converged: CornerG6Reading["reading"];
  readonly statement: string;
}

/**
 * Item 6's isolation reading, made only when corner-basal is read, on the reruns' pairs: each 0.1 to
 * 0.05 um pair at 8 s of D, L - 4 um and H0 - 4 um is called nearer all-top's or uniform-facet's by
 * January's rule, the smaller absolute difference in percentage points between unrounded pairs, an exact
 * tie called neither. All three nearer uniform-facet's reads "like uniform-facet", all three nearer
 * all-top's "like all-top", anything else "mixed", with each call. It concerns the nearness of pairs and
 * never stands in for the converged test; its statement carries G6's reading beside it.
 */
export function cornerIsolationReading(rows: ReadonlyMap<string, JanReadable>, roster: CornerRoster, candidateReading: CornerG6Reading): CornerIsolationReading {
  const rule = roster.isolation;
  const ladders = [roster.ladders.candidate, ...roster.ladders.reruns, ...roster.ladders.controls];
  const named = (name: string): JanLadder => {
    const found = ladders.find((ladder) => ladder.name === name);
    if (found === undefined) throw new Error(`corner-cell roster: no ladder ${name}`);
    return found;
  };
  const candidate = named(rule.candidate);
  const first = named(rule.like[0]);
  const second = named(rule.like[1]);
  const [firstName, secondName] = rule.names;
  const pairOf = (ladder: JanLadder, measure: JanMeasure): number | null => {
    const fine = janValueAt(rows, ladder.ids[ladder.ids.length - 1] as string, roster.g6.endTimeS, measure);
    const coarse = janValueAt(rows, ladder.ids[ladder.ids.length - 2] as string, roster.g6.endTimeS, measure);
    return fine === null || coarse === null ? null : v4Pair(fine, coarse);
  };
  const notRead: string[] = [];
  if (candidateReading.reading === "not read") notRead.push(`corner-basal is not read (${candidateReading.notReadBecause.join("; ")}), and the isolation reading is made only when it is read`);
  const calls = rule.measures.map((measure) => {
    const candidatePair = pairOf(candidate, measure);
    const firstPair = pairOf(first, measure);
    const secondPair = pairOf(second, measure);
    if (candidatePair === null || firstPair === null || secondPair === null) {
      notRead.push(`a ${measure} pair is not read (a row is missing or not scored)`);
      return { measure, candidate: candidatePair, first: firstPair, second: secondPair, nearness: null, call: null };
    }
    const nearness = janNearness(candidatePair, firstPair, secondPair);
    return { measure, candidate: candidatePair, first: firstPair, second: secondPair, nearness, call: nearness.call === "first" ? firstName : nearness.call === "second" ? secondName : "neither" };
  });
  const read = notRead.length === 0;
  const allFirst = read && calls.every((entry) => entry.call === firstName);
  const allSecond = read && calls.every((entry) => entry.call === secondName);
  const reading: CornerIsolationReading["reading"] = !read ? "not read" : allSecond ? "like uniform-facet" : allFirst ? "like all-top" : "mixed";
  const each = calls.map((entry) => `${entry.measure} nearer ${entry.call ?? "none"}${entry.nearness === null ? "" : ` (${String(entry.nearness.toFirstPoints)} against ${String(entry.nearness.toSecondPoints)} points)`}`).join("; ");
  const beside =
    `This reading concerns the nearness of pairs and never stands in for the converged test: corner-basal reads "${candidateReading.reading}"` +
    (reading === "like uniform-facet" && candidateReading.reading === "not converged" ? ", so the pairs moved, not that corner-basal converges" : "") +
    ". It concerns one replacement law, core's M1 basal law: whether the corner cells' coefficient matters under another law stays open (Rule 13).";
  const statement = !read
    ? `not read: ${notRead.join("; ")}`
    : reading === "like uniform-facet"
      ? `like uniform-facet (${each}): in this implementation, on this case, giving kink and concave cells core's M1 basal law in place of coefficient one moves the three pairs to uniform-facet's side, the effect of one matched code change, not a mechanism. ${beside}`
      : reading === "like all-top"
        ? `like all-top (${each}): giving kink and concave cells core's M1 basal law in place of coefficient one does not move them, and uniform-facet's other two differences from all-top (the window F and the basal law on facing cells) stay untested. ${beside}`
        : `mixed (${each}); the effect of one matched code change in this implementation, not a mechanism. ${beside}`;
  return { read, notReadBecause: notRead, calls, reading, converged: candidateReading.reading, statement };
}

const CORNER_FORECAST_READING =
  "a forecast hits only when every clause holds on every row it names, a row counting only when every growth solve it reports converged " +
  "(and it is not refused); ranges inclusive, \"under\" strict, \"or more\" inclusive; values unrounded at 8 s; pairs from 0.1 to 0.05 um; " +
  "F61 closes as not scored when the isolation is not read; " +
  "F63 sums the twenty-four rows' wall times from their run blocks (a stopped attempt is in no row record; the results page adds any), " +
  "and a load-check stop is a miss of its first clause";

/**
 * Item 7's forecasts F59-F63, marked from the published bytes by January item 7's rules, as
 * janMarkForecast marks F51-F58: F59 and F60 on the fcb rows' pairs, F61 on the isolation reading (not
 * scored when it is not read), F62 on fcb-0p05's corner-cell readings, F63 on the twenty-four rows' run
 * blocks. A clause on a row that is missing or not scored misses.
 */
export function cornerMarkForecast(
  forecast: CornerForecast,
  rows: ReadonlyMap<string, JanReadable>,
  scored: ReadonlyMap<string, { readonly status: V4RowStatus; readonly wallSeconds: number; readonly readings: CornerReadings | null }>,
  isolation: Pick<CornerIsolationReading, "read" | "reading" | "notReadBecause">,
  roster: CornerRoster,
): JanForecastMark {
  const rule = forecast.rule;
  const endTime = roster.g6.endTimeS;
  const mark = (clauses: number, inside: number, detail: string, outcome: ForecastOutcome = inside === clauses ? "hit" : "miss"): JanForecastMark => ({
    id: forecast.id,
    statement: forecast.statement,
    outcome,
    reading: CORNER_FORECAST_READING,
    detail: `${inside} of ${clauses} clause(s) inside: ${detail}`,
    clauses,
    clausesInside: inside,
  });
  const show = (value: number | null): string => (value === null ? "not counted" : String(value));
  switch (rule.kind) {
    case "pair-at-least": {
      const fine = janValueAt(rows, rule.fine, endTime, rule.measure);
      const coarse = janValueAt(rows, rule.coarse, endTime, rule.measure);
      const inside = fine !== null && coarse !== null && v4DiffersAtLeast(fine, coarse, rule.fraction) ? 1 : 0;
      return mark(1, inside, `${rule.measure} pair ${fine === null || coarse === null ? "not counted" : String(v4Pair(fine, coarse))}`);
    }
    case "pair-ranges": {
      const parts = rule.ranges.map(({ measure, low, high }) => {
        const fine = janValueAt(rows, rule.fine, endTime, measure);
        const coarse = janValueAt(rows, rule.coarse, endTime, measure);
        const pair = fine === null || coarse === null ? null : v4Pair(fine, coarse);
        return { inside: pair !== null && pair >= low && pair <= high, text: `${measure} pair ${show(pair)} in [${String(low)}, ${String(high)}]` };
      });
      return mark(parts.length, parts.filter((part) => part.inside).length, parts.map((part) => part.text).join("; "));
    }
    case "isolation": {
      if (!isolation.read || isolation.reading === "not read") {
        return mark(1, 0, `the isolation reading is not read (${isolation.notReadBecause.join("; ")}): not scored`, "not-scored");
      }
      return mark(1, isolation.reading === rule.reading ? 1 : 0, `the isolation reading is "${isolation.reading}", against "${rule.reading}"`);
    }
    case "kink-cells": {
      const row = scored.get(rule.row);
      const readings = row !== undefined && row.status === "scored" ? row.readings : null;
      // The window is the readings' own (the readout to the end time): both window clauses hold only on the rule's window.
      const windowMatches = readings !== null && readings.fromS === rule.fromS && readings.toS === rule.toS;
      const window = `${String(rule.fromS)} to ${String(rule.toS)} s${readings !== null && !windowMatches ? ` (the readings' window is ${String(readings.fromS)} to ${String(readings.toS)} s)` : ""}`;
      const concave = readings === null ? null : readings.solvesWithConcaveCell;
      const count = readings === null ? null : readings.precondition;
      const mean = readings === null ? null : readings.kink.mean.mean;
      const parts = [
        { inside: concave === 0, text: `${rule.row}'s solves with a concave cell ${show(concave)} (none at any solve)` },
        {
          inside: windowMatches && count !== null && count.solvesInWindow > 0 && count.solvesWithKinkCell === count.solvesInWindow,
          text: `solves with a kink cell ${count === null ? "not counted" : `${String(count.solvesWithKinkCell)} of ${String(count.solvesInWindow)}`} starting from ${window} (every one)`,
        },
        {
          inside: windowMatches && mean !== null && mean >= rule.low && mean <= rule.high,
          text: `kink cells a solve, time-weighted over ${window}, ${readings === null ? "not counted" : mean === null ? "none" : String(mean)} in [${String(rule.low)}, ${String(rule.high)}]`,
        },
      ];
      return mark(parts.length, parts.filter((part) => part.inside).length, parts.map((part) => part.text).join("; "));
    }
    case "wall-time": {
      let total = 0;
      const ids = [...roster.cases.map((row) => row.id), ...roster.reruns.map((row) => row.id), ...roster.controls.map((row) => row.id)];
      const parts = ids.map((id) => {
        const row = scored.get(id);
        const counted = row !== undefined && row.status === "scored" && Number.isFinite(row.wallSeconds);
        if (counted) total += row.wallSeconds;
        return { counted, inside: counted && row.wallSeconds < rule.perRowSeconds, text: `${id} ${counted ? `${row.wallSeconds.toFixed(1)} s` : "not counted"}` };
      });
      const totalInside = parts.every((part) => part.counted) && total < rule.totalSeconds;
      return mark(
        parts.length + 1,
        parts.filter((part) => part.inside).length + (totalInside ? 1 : 0),
        `${parts.map((part) => part.text).join("; ")}; sum ${total.toFixed(1)} s (${(total / 3600).toFixed(3)} core-hours) under ${String(rule.totalSeconds)} s: ${String(totalInside)}`,
      );
    }
  }
}

/** The table's refusals of its input (item 10): duplicates, unregistered and missing ids among the four candidates, January's eight and V4's twelve reruns, unclean trees and other commits. */
export function cornerInputProblems(candidates: readonly CornerRowInput[], reruns: readonly JanRowInput[], controls: readonly V4RowInput[], roster: CornerRoster): string[] {
  const problems: string[] = [];
  type Input = { readonly source: string; readonly row: { readonly id: string; readonly run?: { readonly clean?: unknown; readonly commit?: unknown } } };
  const group = (inputs: readonly Input[]): Map<string, Input[]> => {
    const byId = new Map<string, Input[]>();
    for (const input of inputs) {
      const id = String(input.row?.id);
      byId.set(id, [...(byId.get(id) ?? []), input]);
    }
    return byId;
  };
  const sets: ReadonlyArray<{ readonly inputs: readonly Input[]; readonly ids: readonly string[]; readonly what: string; readonly where: string }> = [
    { inputs: candidates, ids: roster.cases.map((row) => row.id), what: "candidate", where: "a registered corner-basal row" },
    { inputs: reruns, ids: roster.reruns.map((row) => row.id), what: "January rerun", where: "one of January's eight candidate rows" },
    { inputs: controls, ids: roster.controls.map((row) => row.id), what: "V4 control rerun", where: "one of V4's twelve control rows" },
  ];
  for (const set of sets) {
    const byId = group(set.inputs);
    for (const [id, list] of byId) {
      if (!set.ids.includes(id)) problems.push(`${id} is not ${set.where} (${list.map((input) => input.source).join(", ")})`);
      else if (list.length > 1) problems.push(`${id} appears ${list.length} times (${list.map((input) => input.source).join(", ")})`);
    }
    const missing = set.ids.filter((id) => !byId.has(id));
    if (missing.length > 0) problems.push(`${missing.length} registered ${set.what} row(s) missing (${missing.join(", ")})`);
  }
  const all: readonly Input[] = [...candidates, ...reruns, ...controls];
  const unclean = all.filter((input) => input.row?.run?.clean !== true).map((input) => String(input.row?.id));
  if (unclean.length > 0) problems.push(`row(s) whose run block names a tree that was not clean (${unclean.join(", ")})`);
  const commits = new Map<string, string[]>();
  for (const input of all) {
    const commit = String(input.row?.run?.commit);
    commits.set(commit, [...(commits.get(commit) ?? []), String(input.row?.id)]);
  }
  if (commits.size > 1) problems.push(`rows ran at different commits (${[...commits].map(([commit, ids]) => `${commit}: ${ids.join(", ")}`).join("; ")})`);
  return problems;
}

/** The committed probe records the table reads (item 7): one per probe-known fcb row. */
export function cornerScratchFiles(roster: CornerRoster = CORNER_ROSTER): string[] {
  return [...new Set(roster.cases.flatMap((row) => (row.probe === null ? [] : [row.probe.file])))].sort();
}

/** A row's probe record must be read and be the probe's corner-basal record of that grid: a jat id and the all-top arm (the module was replaced beneath it), its states, growth and field digest (item 7). */
function cornerScratchProblems(rows: readonly CornerCase[], scratch: ReadonlyMap<string, unknown>): string[] {
  const problems: string[] = [];
  for (const row of rows) {
    if (row.probe === null) continue;
    const record = scratch.get(row.probe.file) as Record<string, unknown> | undefined;
    if (record === undefined) {
      problems.push(`${row.id}: the committed probe record ${row.probe.file} was not read`);
      continue;
    }
    const field = record["field"] as Record<string, unknown> | undefined;
    if (!Array.isArray(record["states"]) || typeof record["growth"] !== "object" || record["growth"] === null || typeof field?.["sha256"] !== "string") {
      problems.push(`${row.id}: ${row.probe.file} holds no states, growth or field digest`);
      continue;
    }
    if (record["id"] !== `jat-${row.cellTag}` || !sameJson(record["arm"], { kind: "all-top", set: "M1" })) {
      problems.push(`${row.id}: ${row.probe.file} is not the probe's record of the jat-${row.cellTag} grid under the all-top arm (item 7)`);
    }
  }
  return problems;
}

export interface CornerReadingsSummary {
  readonly rows: ReadonlyArray<{
    readonly id: string;
    readonly kinkMean: number | null;
    readonly concaveMean: number | null;
    readonly cornerAtReadout: number | null;
    readonly cornerAtEnd: number | null;
    readonly cornerLargest: number | null;
    readonly cornerShareOfBoundary: number | null;
    readonly solvesInWindow: number | null;
    readonly solvesWithNone: number | null;
    readonly solvesWithKinkCell: number | null;
    readonly solvesWithConcaveCell: number | null;
    readonly rimTopWidthCells: number | null;
    readonly rimTopWidthM: number | null;
    readonly rimTopSurfaceMean: number | null;
    readonly steppedCellsMean: number | null;
    readonly oneCell: ReadonlyArray<{ readonly state: string; readonly timeS: number; readonly rims: number; readonly plates: number }>;
    readonly cornerClosure: readonly CornerClosureReading[];
  }>;
  /** Item 6, "Scope": true when no concave cell formed at any solve of fcb-0p1 and fcb-0p05, so every reading concerns kink cells only; null when either is not scored. */
  readonly kinkOnly: boolean | null;
  readonly kinkOnlyStatement: string;
}

export interface CornerTable {
  readonly schema: typeof CORNER_TABLE_SCHEMA;
  readonly label: typeof CORNER_LABEL;
  readonly claimBoundary: string;
  readonly registeredRows: number;
  readonly commit: string;
  readonly clean: boolean;
  readonly node: { readonly pinned: string | null; readonly table: string | null; readonly rows: readonly string[]; readonly regression: readonly string[]; readonly allOnPinned: boolean };
  /** Every consumed record: where it was read, its sha256 and its files' digests. */
  readonly consumed: ReadonlyArray<{ readonly id: string; readonly role: string; readonly source: string; readonly rowSha256: string; readonly fieldSha256: string; readonly eventsSha256: string; readonly commit: string }>;
  readonly rows: readonly CornerTableRow[];
  /** January's eight reruns, scored by January's own scorer (January's checks hold through check 11). */
  readonly reruns: readonly JanTableRow[];
  /** V4's twelve reruns, scored by V4's own scorer (V4's checks hold through check 11). */
  readonly controls: readonly V4TableRow[];
  readonly pairs: readonly JanPairRecord[];
  readonly orders: readonly JanOrderRecord[];
  readonly g6: {
    readonly candidate: CornerG6Reading;
    /** The reruns, reported by January's rules, not as candidates (slope's R_w labels are January's table's). */
    readonly reruns: readonly JanG5Reading[];
    readonly controls: readonly JanG5Reading[];
    /** V4 item 6's control clause on v4k, reported through check 11. */
    readonly controlClause: { readonly passes: boolean; readonly clauses: ReadonlyArray<{ readonly measure: JanMeasure; readonly fine: number | null; readonly coarse: number | null; readonly pair: number | null; readonly under: boolean }> };
  };
  readonly isolation: CornerIsolationReading;
  /** Item 7's forecasts F59-F63, marked from the published bytes after the isolation reading (F61 reads it). */
  readonly forecasts: readonly JanForecastMark[];
  readonly agreement: { readonly rows: readonly CornerProbeAgreementRow[]; readonly allEqual: boolean; readonly diagnose: readonly string[] };
  readonly readings: CornerReadingsSummary;
  readonly regression: {
    readonly v1v3: RegressionReading;
    readonly v1b: RegressionReading;
    readonly janFields: RegressionReading;
    readonly janEvents: RegressionReading;
    readonly v4Fields: RegressionReading;
    readonly v4Events: RegressionReading;
  };
  readonly scope: string;
  readonly checksBySuite: readonly string[];
  readonly controlsExecutedBySuite: readonly string[];
}

export const CORNER_CHECKS_BY_SUITE: readonly string[] = [
  "check 9: the import-boundary test, unchanged (solver-axi/test/import-boundary.test.ts); stepped.ts, cornerBasalClassification among its exports, is reached from index.ts (solver-axi/test/stepped.test.ts)",
];

export const CORNER_SUITE_CONTROLS: readonly string[] = [
  "corner-basal with kink and concave cells restored to coefficient one (module replacement of stepped.ts) on fcb-0p2 grown to 8 s: must fail checks 3 and 12",
  "corner-basal with F = 1 on kink and concave cells (module replacement of stepped.ts) on fcb-0p2 grown to 8 s: must fail checks 7 and 3",
];

export const CORNER_SCOPE =
  "Grid agreement of one rule on one case, temperature and far field: no reference error, no transferred mark (Rule 11), no physical claim. " +
  "The isolation reading is one matched code change's effect in this implementation, not a mechanism (Rule 13); it says nothing about attachment at kinks on ice, " +
  "nor about the 3D oracle's rough pixels, which no follow-up code or run touches. Every reading concerns one replacement law, core's M1 basal law: " +
  "whether the corner cells' coefficient matters under another law stays open.";

/**
 * The follow-up's table (items 5 to 10). `candidates` are every row record below --in with its two files
 * as read (the four fcb rows), `reruns` every row record below --regression-jan (January's eight candidate
 * rows) and `controls` every row record below --regression-v4 (V4's twelve control rows); `regression`
 * check 11's V1-V3 and V1b inputs and the committed field and events digests of the twenty records
 * January's table consumed; `scratch` the committed corner-basal probe records by repository path
 * (cornerScratchFiles), `janScratch` January's committed probe records for January's scorer, `v4Scratch`
 * V4's for V4's scorer; `own` the table's commit, tree state and Node versions. A unit test may pass a
 * synthetic roster; the command line has no option to change it.
 */
export function assembleCornerTable(
  candidates: readonly CornerRowInput[],
  reruns: readonly JanRowInput[],
  controls: readonly V4RowInput[],
  regression: null | {
    readonly v1v3: RegressionInput;
    readonly v1b: RegressionInput;
    readonly committed: ReadonlyMap<string, { readonly field: RegressionDigest; readonly events: RegressionDigest }>;
  },
  scratch: ReadonlyMap<string, unknown>,
  janScratch: ReadonlyMap<string, unknown>,
  v4Scratch: ReadonlyMap<string, unknown>,
  own: { readonly commit: string; readonly clean: boolean; readonly node?: string; readonly pinnedNode?: string; readonly regressionNodes?: readonly string[] },
  roster: CornerRoster = CORNER_ROSTER,
): CornerTable {
  const problems = cornerInputProblems(candidates, reruns, controls, roster);
  if (regression === null) problems.push("the regression comparison (check 11) is missing");
  if (problems.length > 0) throw new Error(`refusing to assemble the corner-cell table: ${problems.join("; ")}`);
  const check11 = regression as NonNullable<typeof regression>;
  // Check 11 (item 8): V1-V3 (46) and V1b (20) fields, and January's eight and V4's twelve reruns' field and events files.
  const rerunIds = roster.reruns.map((row) => row.id);
  const controlIds = roster.controls.map((row) => row.id);
  const v1v3 = check11Regression(AXI_CASES.map((row) => row.id), check11.v1v3);
  const v1b = check11Regression(V1B_CASES.map((row) => row.id), check11.v1b);
  const janInputs = janControlRegression(reruns, new Map([...check11.committed].filter(([id]) => rerunIds.includes(id))));
  const janFields = check11Regression(rerunIds, janInputs.fields);
  const janEvents = check11Regression(rerunIds, janInputs.events);
  const v4Inputs = janControlRegression(controls, new Map([...check11.committed].filter(([id]) => controlIds.includes(id))));
  const v4Fields = check11Regression(controlIds, v4Inputs.fields);
  const v4Events = check11Regression(controlIds, v4Inputs.events);
  if (!v1v3.passed || !v1b.passed || !janFields.passed || !janEvents.passed || !v4Fields.passed || !v4Events.passed) {
    throw new Error(
      `refusing to assemble the corner-cell table: check 11 does not hold (${v1v3.equal} of ${v1v3.registeredRows} V1-V3, ${v1b.equal} of ${v1b.registeredRows} V1b, ` +
        `${janFields.equal} and ${janEvents.equal} of ${janFields.registeredRows} January field and events files, ` +
        `${v4Fields.equal} and ${v4Events.equal} of ${v4Fields.registeredRows} V4 control field and events files reproduce their committed digests): ` +
        `${[...v1v3.problems, ...v1b.problems, ...janFields.problems, ...janEvents.problems, ...v4Fields.problems, ...v4Events.problems].slice(0, 5).join("; ")}`,
    );
  }
  const scratchProblems = cornerScratchProblems(roster.cases, scratch);
  if (scratchProblems.length > 0) throw new Error(`refusing to assemble the corner-cell table: ${scratchProblems.join("; ")}`);

  // The four candidates, January's eight and V4's twelve reruns, scored.
  const scoredCandidates = roster.cases.map((registered) => scoreCornerRow(registered, candidates.find((input) => input.row.id === registered.id) as CornerRowInput, scratch));
  const scoredReruns = roster.reruns.map((registered) => scoreJanRow(registered, reruns.find((input) => input.row.id === registered.id) as JanRowInput, janScratch));
  const scoredControls = roster.controls.map((registered) => scoreV4Row(registered, controls.find((input) => input.row.id === registered.id) as V4RowInput, v4Scratch));
  const readable = new Map<string, JanReadable>();
  for (const row of scoredCandidates) readable.set(row.id, cornerReadableOf(row));
  for (const row of scoredReruns) readable.set(row.id, janReadableOf(row));
  for (const row of scoredControls) readable.set(row.id, janReadableOfControl(row));
  const exercise = new Map<string, CornerExercise | null>();
  for (const row of scoredCandidates) {
    const count = row.status === "scored" ? (row.readings?.precondition ?? null) : null;
    exercise.set(row.id, count === null ? null : { solvesInWindow: count.solvesInWindow, solvesWithCornerCell: count.solvesWithCornerCell });
  }
  const candidateReading = cornerG6Reading(roster.ladders.candidate, readable, exercise, roster.g6);
  const rerunReadings = roster.ladders.reruns.map((ladder) => janG5Reading(ladder, readable, roster.g6, ladder.family === "jsl"));
  const controlReadings = roster.ladders.controls.map((ladder) => janG5Reading(ladder, readable, roster.g6, false));
  const clauseRule = roster.controlClause;
  const controlClauses = clauseRule.measures.map((measure) => {
    const fine = janValueAt(readable, clauseRule.fine, roster.g6.endTimeS, measure);
    const coarse = janValueAt(readable, clauseRule.coarse, roster.g6.endTimeS, measure);
    const both = fine !== null && coarse !== null;
    return { measure, fine, coarse, pair: both ? v4Pair(fine, coarse) : null, under: both && v4DiffersUnder(fine, coarse, clauseRule.fraction) };
  });
  const ladders = [roster.ladders.candidate, ...roster.ladders.reruns, ...roster.ladders.controls];
  const { pairs, orders } = janPairsAndOrders(readable, ladders, [roster.g6.readoutTimeS, roster.g6.endTimeS]);
  const isolation = cornerIsolationReading(readable, roster, candidateReading);
  // Item 7's forecasts, after the isolation reading: each row's status and wall time from its run block, the fcb rows' corner-cell readings.
  const scoredForForecasts = new Map<string, { readonly status: V4RowStatus; readonly wallSeconds: number; readonly readings: CornerReadings | null }>();
  for (const row of scoredCandidates) scoredForForecasts.set(row.id, row);
  for (const row of [...scoredReruns, ...scoredControls]) scoredForForecasts.set(row.id, { status: row.status, wallSeconds: row.wallSeconds, readings: null });
  const forecasts = roster.forecasts.map((forecast) => cornerMarkForecast(forecast, readable, scoredForForecasts, isolation, roster));
  const agreementRows = scoredCandidates.map((row) => row.probe).filter((row): row is CornerProbeAgreementRow => row !== null);
  // Item 6, "Scope": kink cells only when no concave cell formed at any solve of the two finest rows.
  const finest = roster.ladders.candidate.ids.slice(-2);
  const concaveCounts = finest.map((id) => {
    const row = scoredCandidates.find((entry) => entry.id === id);
    return { id, solves: row === undefined || row.status !== "scored" || row.readings === null ? null : row.readings.solvesWithConcaveCell };
  });
  const kinkOnly = concaveCounts.some((entry) => entry.solves === null) ? null : concaveCounts.every((entry) => entry.solves === 0);
  const kinkOnlyStatement =
    kinkOnly === null
      ? `not read: ${concaveCounts.filter((entry) => entry.solves === null).map((entry) => entry.id).join(" and ")} not scored`
      : kinkOnly
        ? `no concave cell formed at any solve of ${finest.join(" or ")}: every reading concerns kink cells only`
        : `a concave cell formed on ${concaveCounts.filter((entry) => (entry.solves ?? 0) > 0).map((entry) => `${entry.id} (${String(entry.solves)} solves)`).join(" and ")}: the readings concern kink and concave cells`;
  const pinned = own.pinnedNode === undefined ? null : own.pinnedNode.trim().replace(/^v?/, "v");
  const rowNodes = [...new Set([...candidates, ...reruns, ...controls].map((input) => String(input.row.run?.node)))].sort();
  const regressionNodes = [...new Set(own.regressionNodes ?? [])].sort();
  const consumedOf = (role: string, input: { readonly source: string; readonly rowSha256: string; readonly row: { readonly id: string; readonly run: { readonly commit: string } }; readonly field: AxiRowInput["field"]; readonly events: null | { readonly sha256: string } }) => ({
    id: input.row.id,
    role,
    source: input.source,
    rowSha256: input.rowSha256,
    fieldSha256: input.field?.sha256 ?? "",
    eventsSha256: input.events?.sha256 ?? "",
    commit: input.row.run.commit,
  });
  return {
    schema: CORNER_TABLE_SCHEMA,
    label: CORNER_LABEL,
    claimBoundary: CORNER_CLAIM_BOUNDARY,
    registeredRows: roster.cases.length + roster.reruns.length + roster.controls.length,
    commit: own.commit,
    clean: own.clean,
    node: {
      pinned,
      table: own.node ?? null,
      rows: rowNodes,
      regression: regressionNodes,
      allOnPinned: pinned !== null && own.node === pinned && rowNodes.every((node) => node === pinned) && regressionNodes.length > 0 && regressionNodes.every((node) => node === pinned),
    },
    consumed: [
      ...roster.cases.map((registered) => consumedOf("candidate", candidates.find((input) => input.row.id === registered.id) as CornerRowInput)),
      ...roster.reruns.map((registered) => consumedOf("rerun", reruns.find((input) => input.row.id === registered.id) as JanRowInput)),
      ...roster.controls.map((registered) => consumedOf("control", controls.find((input) => input.row.id === registered.id) as V4RowInput)),
    ],
    rows: scoredCandidates,
    reruns: scoredReruns,
    controls: scoredControls,
    pairs,
    orders,
    g6: {
      candidate: candidateReading,
      reruns: rerunReadings,
      controls: controlReadings,
      controlClause: { passes: controlClauses.every((clause) => clause.under), clauses: controlClauses },
    },
    isolation,
    forecasts,
    agreement: { rows: agreementRows, allEqual: agreementRows.every((row) => row.allEqual), diagnose: agreementRows.filter((row) => row.diagnose).map((row) => row.id) },
    readings: {
      rows: scoredCandidates.map((row) => ({
        id: row.id,
        kinkMean: row.readings?.kink.mean.mean ?? null,
        concaveMean: row.readings?.concave.mean.mean ?? null,
        cornerAtReadout: row.readings?.corner.atReadout ?? null,
        cornerAtEnd: row.readings?.corner.atEnd ?? null,
        cornerLargest: row.readings?.corner.largest ?? null,
        cornerShareOfBoundary: row.readings?.cornerShareOfBoundary ?? null,
        solvesInWindow: row.readings?.precondition.solvesInWindow ?? null,
        solvesWithNone: row.readings?.precondition.solvesWithNone ?? null,
        solvesWithKinkCell: row.readings?.precondition.solvesWithKinkCell ?? null,
        solvesWithConcaveCell: row.readings?.solvesWithConcaveCell ?? null,
        rimTopWidthCells: row.readings?.rimTop.widthMean ?? null,
        rimTopWidthM: row.readings?.rimTop.widthMeanM ?? null,
        rimTopSurfaceMean: row.readings?.rimTop.surfaceMean ?? null,
        steppedCellsMean: row.readings?.steppedCells.mean.mean ?? null,
        oneCell: row.states.map((state) => ({ state: state.name, timeS: state.timeS, rims: state.shape.oneCellRimCells, plates: state.shape.oneCellPlateCells })),
        cornerClosure: row.cornerClosure,
      })),
      kinkOnly,
      kinkOnlyStatement,
    },
    regression: { v1v3, v1b, janFields, janEvents, v4Fields, v4Events },
    scope: CORNER_SCOPE,
    checksBySuite: CORNER_CHECKS_BY_SUITE,
    controlsExecutedBySuite: CORNER_SUITE_CONTROLS,
  };
}

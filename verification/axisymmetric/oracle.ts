// Numerics verification only (decision 0063 item 3): the driver of the 3D oracle's V5 rows (WP4 V5
// protocol, registered 2026-12-01, item 2). The only file of verification/axisymmetric/ that
// constructs LKSolver: a production solver with exactly item 2's options, all explicit, and no test
// hook, override, extra seed site or mode option (decision 0063 item 4), so its modes are the
// defaults. O4 reads the published options and both mode records.
//
// The loop is the probe's (probe/oracle.mts lines 166-260): relaxField(), record the update's start,
// then stop or advanceSurface(). Every reading of the state is taken after relaxField() and before
// advanceSurface(), so a record's mass, ledgers and shape are one instant (the probe read its ledgers
// after the update; item 6 compares only times, masses, zLayers and r). A record holds the solver's
// time, its attached count, the partial fill summed over boundaryCells() in list order from index 0
// and the geometric mass (oracle-mass.ts, the reader control (c) replaces), the ledgers fillLedger,
// saturationClippedFill, holeFillDeficit and holeFillCountTotal, the shape (zLayers, r, nCentral,
// c/a_c from the attached sites), the domain-contact guard, the boundary pixels and kinetic-demand rate
// in each class (facetClassOf, with balanceBoundaryState under v7 or boundaryState under v6, all
// read-only, as the probe read them), the relaxation report and, once the update is advanced, its
// surface report.
//
// Stops (item 2): after recording the first update whose geometric mass reaches the upper threshold,
// or, on v5s-c7, the first update that starts at or after 14.648307646109096 s. An unconverged
// relaxation, a thrown solve, a stall, a record with 17 layers or more, or a domain contact before the
// stop ends the row as invalid; a thrown boundary solve is diagnosed, never rerun under another
// option. modeRecord() is read after construction and at the stop.
//
// Readings of this module (choices where the protocol is silent; none changes a tolerance):
//  - Every recorded update counts as "before the stop" (the stop follows the recording), so a record
//    with 17 layers or more or a contact ends the row as invalid even when it is the stop's record.
//  - An unconverged relaxation leaves no record (the boundary states need an accepted relaxation);
//    its report is published in the row's end.
//  - The shape is scanned from the attached-cell array at each record, the set the probe kept
//    incrementally (hole fills included): zLayers = kMax - kMin + 1 over the attached sites, r the
//    largest hex distance among attached sites in the seed's layer (the domain centre's k), nCentral
//    their count, c/a_c = (zLayers / 2) / sqrt(r^2 + r + 1/3) in the probe's order (lines 98-150).
//
// Not a pure module (it drives LKSolver), but it has no file I/O: main.ts writes what it returns.

import { coordsOf, domainCenter, hexDistance } from "@vcc/core";
import { LKSolver, type LKModeRecord, type RelaxationReport, type SurfaceReport } from "@vcc/solver-cpu";
import { V5_CLASS_ORDER, V5_LAYER_LIMIT, V5_PRESSURE_PA, V5_DIV_TOL, V5_NOISE_EPSILON, V5_RELAX_MAX_SWEEPS, V5_RELAX_TOL, V5_RNG_SEED, V5_SEED_RADIUS, V5_SEED_THICKNESS, type V5OracleCase } from "./cases.ts";
import { readGeometricMass } from "./oracle-mass.ts";

/** Item 2's constructor options, every one explicit, in the protocol's order. */
export interface V5OracleOptions {
  readonly surfacePolicy: V5OracleCase["surfacePolicy"];
  readonly paramSet: "M1";
  readonly dims: { readonly nx: number; readonly ny: number; readonly nz: number };
  readonly domain: "hexPrism";
  readonly center: readonly [number, number, number];
  readonly farField: "monopole-matched";
  readonly dxUm: number;
  readonly pressurePa: number;
  readonly tempC: number;
  readonly sigmaInfinity: number;
  readonly seedRadius: number;
  readonly seedThickness: number;
  readonly cflFill: number;
  readonly relaxTol: number;
  readonly divTol: number;
  readonly relaxMaxSweeps: number;
  readonly noiseEpsilon: number;
  readonly rngSeed: number;
}

/** Item 2's options for an oracle row: `paramSet`, `farField` and `divTol` differ from the constructor's defaults. */
export function v5OracleOptions(row: Pick<V5OracleCase, "surfacePolicy" | "dims" | "dxUm" | "tempC" | "sigmaInfinity" | "cflFill">): V5OracleOptions {
  const dims = { nx: row.dims, ny: row.dims, nz: row.dims };
  return {
    surfacePolicy: row.surfacePolicy,
    paramSet: "M1",
    dims,
    domain: "hexPrism",
    center: domainCenter(dims),
    farField: "monopole-matched",
    dxUm: row.dxUm,
    pressurePa: V5_PRESSURE_PA,
    tempC: row.tempC,
    sigmaInfinity: row.sigmaInfinity,
    seedRadius: V5_SEED_RADIUS,
    seedThickness: V5_SEED_THICKNESS,
    cflFill: row.cflFill,
    relaxTol: V5_RELAX_TOL,
    divTol: V5_DIV_TOL,
    relaxMaxSweeps: V5_RELAX_MAX_SWEEPS,
    noiseEpsilon: V5_NOISE_EPSILON,
    rngSeed: V5_RNG_SEED,
  };
}

/** The shape at a record (item 2, "Compact"). */
export interface V5OracleShape {
  readonly zLayers: number;
  /** The largest hex distance among attached sites in the seed's layer; -1 when it holds none. */
  readonly r: number;
  readonly nCentral: number;
  /** (zLayers / 2) / sqrt(r^2 + r + 1/3). */
  readonly cOverCircumradius: number;
}

/** One recorded update: every reading after its relaxation and before its advance. */
export interface V5OracleUpdate {
  /** Record index k from 0; the probe's tick of the same update is k + 1. */
  readonly index: number;
  /** The solver's update count at the reading (equal to `index`). */
  readonly tick: number;
  readonly simTimeSeconds: number;
  readonly attachedCount: number;
  readonly partialFill: number;
  readonly geometricMass: number;
  readonly fillLedger: number;
  readonly saturationClippedFill: number;
  readonly holeFillDeficit: number;
  readonly holeFillCountTotal: number;
  readonly shape: V5OracleShape;
  readonly contact: boolean;
  /** Boundary pixels and kinetic-demand rate (sites per second) in each class, V5_CLASS_ORDER. */
  readonly boundaryPixels: readonly number[];
  readonly demandRateSitesPerS: readonly number[];
  /** The demand rate summed over the boundary in list order. */
  readonly demandRateTotalSitesPerS: number;
  readonly relaxation: RelaxationReport;
  /** The update's surface report; null on the stop's record and on a record the row ended at. */
  readonly surface: SurfaceReport | null;
}

/** How the row ended: at the registered stop, or invalid with its reason. */
export interface V5OracleEnd {
  readonly kind: "registered" | "invalid";
  readonly reason: string;
  /** An unconverged relaxation's report (it leaves no record); null otherwise. */
  readonly relaxation: RelaxationReport | null;
  /** A thrown solve's message; null otherwise. */
  readonly error: string | null;
}

export interface V5OracleRun {
  readonly options: V5OracleOptions;
  /** The seed's sites (attachedCount after construction) and the solver's derived scales. */
  readonly derived: { readonly seedSites: number; readonly vKinMS: number; readonly x0M: number; readonly mIceLedger: number };
  readonly modes: { readonly atConstruction: LKModeRecord; readonly atStop: LKModeRecord };
  readonly updates: readonly V5OracleUpdate[];
  readonly end: V5OracleEnd;
}

function shapeOf(solver: LKSolver, center: readonly [number, number, number]): V5OracleShape {
  const dims = solver.dims;
  const [ic, jc, kc] = center;
  const attached = solver.a;
  let kMin = Infinity;
  let kMax = -Infinity;
  let r = -1;
  let nCentral = 0;
  for (let x = 0; x < attached.length; x++) {
    if (attached[x] !== 1) continue;
    const [i, j, k] = coordsOf(dims, x);
    if (k < kMin) kMin = k;
    if (k > kMax) kMax = k;
    if (k !== kc) continue;
    nCentral++;
    const distance = hexDistance(i - ic, j - jc);
    if (distance > r) r = distance;
  }
  const zLayers = kMax - kMin + 1;
  const circumradius = Math.sqrt(r * r + r + 1 / 3);
  return { zLayers, r, nCentral, cOverCircumradius: zLayers / 2 / circumradius };
}

function message(thrown: unknown): string {
  return thrown instanceof Error ? thrown.message : String(thrown);
}

/** Item 2's stop on a record: the first update reaching the upper threshold, or (v5s-c7) starting at or after the time. */
export function v5OracleStops(row: Pick<V5OracleCase, "stop">, update: Pick<V5OracleUpdate, "geometricMass" | "simTimeSeconds">): boolean {
  return row.stop.kind === "mass" ? update.geometricMass >= row.stop.thresholdSites : update.simTimeSeconds >= row.stop.atOrAfterS;
}

/**
 * Drive one oracle row from construction to its stop (item 2). `onRecord` sees each record as it is
 * taken (main.ts prints progress); it cannot change the run.
 */
export function runV5Oracle(row: V5OracleCase, onRecord?: (update: V5OracleUpdate) => void): V5OracleRun {
  const options = v5OracleOptions(row);
  const solver = new LKSolver(options);
  const atConstruction = solver.modeRecord();
  const derived = { seedSites: solver.attachedCount, vKinMS: solver.vKinMS, x0M: solver.x0M, mIceLedger: solver.mIceLedger };
  const dxM = options.dxUm * 1e-6;
  const vKinMS = solver.vKinMS;
  const balance = options.surfacePolicy === "balance-hv-facet-v7";
  const updates: V5OracleUpdate[] = [];
  let end: V5OracleEnd | null = null;
  const invalid = (reason: string, relaxation: RelaxationReport | null = null, error: string | null = null): V5OracleEnd => ({ kind: "invalid", reason, relaxation, error });
  for (let index = 0; end === null; index++) {
    let relaxation: RelaxationReport;
    try {
      relaxation = solver.relaxField();
    } catch (thrown) {
      end = invalid(`a thrown solve in the relaxation of update ${index}`, null, message(thrown));
      break;
    }
    if (!relaxation.converged) {
      end = invalid(`the relaxation of update ${index} did not converge`, { ...relaxation });
      break;
    }
    const tick = solver.tick;
    const simTimeSeconds = solver.simTimeSeconds;
    const mass = readGeometricMass(solver);
    const boundaryPixels = [0, 0, 0, 0];
    const demandRate = [0, 0, 0, 0];
    let demandTotal = 0;
    for (const x of solver.boundaryCells()) {
      const cls = V5_CLASS_ORDER.indexOf(solver.facetClassOf(x));
      let rate: number;
      if (balance) {
        const state = solver.balanceBoundaryState(x);
        rate = (state.facetArea * state.alphaHKBoundary * vKinMS * state.sigmaBoundary) / dxM;
      } else {
        const state = solver.boundaryState(x);
        rate = (state.alphaHKBoundary * vKinMS * state.sigmaBoundary) / dxM;
      }
      boundaryPixels[cls] = (boundaryPixels[cls] as number) + 1;
      demandRate[cls] = (demandRate[cls] as number) + rate;
      demandTotal += rate;
    }
    const reading = {
      index,
      tick,
      simTimeSeconds,
      attachedCount: mass.attachedCount,
      partialFill: mass.partialFill,
      geometricMass: mass.geometricMass,
      fillLedger: solver.fillLedger,
      saturationClippedFill: solver.saturationClippedFill,
      holeFillDeficit: solver.holeFillDeficit,
      holeFillCountTotal: solver.holeFillCountTotal,
      shape: shapeOf(solver, options.center),
      contact: solver.domainContact(),
      boundaryPixels,
      demandRateSitesPerS: demandRate,
      demandRateTotalSitesPerS: demandTotal,
      relaxation: { ...relaxation },
    };
    if (reading.shape.zLayers >= V5_LAYER_LIMIT || reading.contact || v5OracleStops(row, reading)) {
      const record: V5OracleUpdate = { ...reading, surface: null };
      updates.push(record);
      onRecord?.(record);
      if (reading.shape.zLayers >= V5_LAYER_LIMIT) end = invalid(`record ${index} has ${reading.shape.zLayers} layers, ${V5_LAYER_LIMIT} or more`);
      else if (reading.contact) end = invalid(`record ${index} has a domain contact`);
      else {
        end = {
          kind: "registered",
          reason:
            row.stop.kind === "mass"
              ? `record ${index} is the first whose geometric mass reaches ${row.stop.thresholdSites} sites`
              : `record ${index} is the first that starts at or after ${row.stop.atOrAfterS} s`,
          relaxation: null,
          error: null,
        };
      }
      break;
    }
    let surface: SurfaceReport;
    try {
      surface = solver.advanceSurface();
    } catch (thrown) {
      const record: V5OracleUpdate = { ...reading, surface: null };
      updates.push(record);
      onRecord?.(record);
      end = invalid(`a thrown solve in the advance of update ${index}`, null, message(thrown));
      break;
    }
    const record: V5OracleUpdate = { ...reading, surface: { ...surface } };
    updates.push(record);
    onRecord?.(record);
    if (surface.stalled) end = invalid(`update ${index} stalled`);
  }
  return { options, derived, modes: { atConstruction, atStop: solver.modeRecord() }, updates, end: end as V5OracleEnd };
}

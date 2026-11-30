// Numerics verification only (decision 0063 item 4). This is the one named harness that may
// construct LKSolver with testMode: true, solely to impose a constant attachment coefficient and
// exact seed geometries for the closed-form transport cases K1 to K4 of
// docs/plans/phase10-two-month-program-nov30.md. Nothing it produces is evidence about attachment
// kinetics, morphology or agreement with measurement. Pure module: no Node APIs.
//
// One static case is ONE converged relaxation of the vapor field around a fixed shape. The
// interface is never advanced, so the far-field shell stays at exactly sigmaInfinity.
//
// Two totals are read from the converged state (plan, WP1 protocol item 1):
//
//  transport  the vapor the converged field delivers to the body. One smoother sweep is an
//             in-plane pass, (1/7) of the difference along each in-plane bond, followed by a
//             vertical pass on that result, (3/14) along each vertical bond. Composed, the two
//             are an isotropic diffusion step of (3/14) dx^2 at second order (the cross term is
//             fourth order), and a site holds (sqrt(3)/2) dx^3. The sum over boundary cells of
//             (smoothed value - imposed value) is therefore (sqrt(3)/7) / dx times the
//             closed-surface integral of grad(sigma): a property of the converged field, with
//             no physical time in it. It equals the strength of the field's 1/rho term.
//  growth     the kinetic demand alphaHK * vKin * sigma_b / dx summed over boundary cells, times
//             the site volume: the volume rate the interface update credits, before clipping
//             and hole filling. It is NOT the vapor the field removes; the two are equal only on
//             an infinite flat basal facet (and differ by 4/3 on an infinite flat prism facet).
//
// Both are reported as a capacitance in cells, C = (volume rate) / (4 pi x0 vKin sigmaInfinity dx),
// so that a perfect-absorber sphere of radius R cells in free space would read R.

import { coordsOf, domainCenter, type Dims } from "@vcc/core";
import { LKSolver, type LKSolverOptions, type RelaxationReport } from "@vcc/solver-cpu";
import { inPlaneSquared, shapeSites, SITE_VOLUME_CELLS, type LatticeShape } from "./shapes.ts";

export const KNOWN_ANSWER_LABEL = "numerics verification";
export const KNOWN_ANSWER_CLAIM_BOUNDARY =
  "Numerics verification of the vapor solve with test hooks. Not evidence about attachment " +
  "kinetics, morphology or agreement with measurement, and no credit toward the static check " +
  "the August package refused (decision 0063 item 4).";

/** Conditions shared by every case (plan, WP1 protocol item 4). */
export const KNOWN_ANSWER_CONDITIONS = {
  surfacePolicy: "aggregate-hv-g1h1-v6",
  domain: "hexPrism",
  farField: "dirichlet",
  tempC: -15,
  sigmaInfinity: 0.01,
  dxUm: 0.35,
  relaxTol: 1e-9,
  divTol: 1e-7,
  rngSeed: 1,
  noiseEpsilon: 0,
} as const;

/** Transport factor: per-sweep diffusivity (3/14) over site volume (sqrt(3)/2). */
export const TRANSPORT_FACTOR = Math.sqrt(3) / 7;

export interface StaticCase {
  readonly id: string;
  readonly shape: LatticeShape;
  /** The constant coefficient imposed on every boundary cell. */
  readonly alphaHKConstant: number;
  readonly pressurePa: number;
  /** Hex radius and half height of the hexPrism domain, in cells. */
  readonly domainHalfExtent: number;
}

export type KnownAnswerHook = "testAlphaOverride" | "testExtraSeedSites";

export interface BuiltCase {
  readonly solver: LKSolver;
  readonly dims: Dims;
  readonly center: readonly [number, number, number];
  /** Hooks actually passed. `testMode: true` is the opt-in that every case needs. */
  readonly hooks: readonly KnownAnswerHook[];
  readonly chunkSweeps: number;
}

export function caseDims(staticCase: StaticCase): Dims {
  const extent = staticCase.domainHalfExtent;
  if (!Number.isSafeInteger(extent) || extent <= 0) {
    throw new Error("domain half extent must be a positive integer");
  }
  const n = 2 * extent + 1;
  return { nx: n, ny: n, nz: n };
}

/** Build the solver for one case. `chunkSweeps` is the most sweeps one relaxField call may take. */
export function buildCase(staticCase: StaticCase, chunkSweeps: number): BuiltCase {
  if (!Number.isSafeInteger(chunkSweeps) || chunkSweeps <= 0) {
    throw new Error("chunk size must be a positive integer");
  }
  const alphaHKConstant = staticCase.alphaHKConstant;
  if (!(alphaHKConstant > 0 && alphaHKConstant <= 1)) {
    throw new Error("constant alphaHK must lie in (0, 1]");
  }
  const dims = caseDims(staticCase);
  const center = domainCenter(dims);
  const hooks: KnownAnswerHook[] = ["testAlphaOverride"];
  const shape = staticCase.shape;
  const seed: Pick<LKSolverOptions, "seedRadius" | "seedThickness" | "testExtraSeedSites"> =
    shape.kind === "hexPrism"
      ? { seedRadius: shape.hexRadiusCells, seedThickness: shape.layers }
      : { seedRadius: null, testExtraSeedSites: shapeSites(dims, center, shape) };
  if (shape.kind !== "hexPrism") hooks.push("testExtraSeedSites");
  const solver = new LKSolver({
    surfacePolicy: KNOWN_ANSWER_CONDITIONS.surfacePolicy,
    dims,
    center,
    domain: KNOWN_ANSWER_CONDITIONS.domain,
    farField: KNOWN_ANSWER_CONDITIONS.farField,
    tempC: KNOWN_ANSWER_CONDITIONS.tempC,
    sigmaInfinity: KNOWN_ANSWER_CONDITIONS.sigmaInfinity,
    dxUm: KNOWN_ANSWER_CONDITIONS.dxUm,
    pressurePa: staticCase.pressurePa,
    relaxTol: KNOWN_ANSWER_CONDITIONS.relaxTol,
    divTol: KNOWN_ANSWER_CONDITIONS.divTol,
    relaxMaxSweeps: chunkSweeps,
    rngSeed: KNOWN_ANSWER_CONDITIONS.rngSeed,
    noiseEpsilon: KNOWN_ANSWER_CONDITIONS.noiseEpsilon,
    ...seed,
    testMode: true,
    // A true constant: it must not fall to zero at zero supersaturation, which is the
    // discontinuity behind the rough-site failures diagnosed on 2026-11-22.
    testAlphaOverride: () => alphaHKConstant,
  });
  return { solver, dims, center, hooks, chunkSweeps };
}

export interface RelaxationOutcome {
  readonly converged: boolean;
  /** Sweeps summed over every relaxField call; one report counts a single call only. */
  readonly totalSweeps: number;
  readonly calls: number;
  readonly lastReport: RelaxationReport;
}

/**
 * Relax to the solver's own dual criterion in chunks of at most `chunkSweeps`. An unconverged call
 * leaves the state "incomplete" and the next call continues the same Jacobi iteration from the
 * stored field. `afterCall` may return false to stop early (used to stage a long solve).
 */
export function relaxInChunks(
  built: BuiltCase,
  maxTotalSweeps: number,
  sweepsAlreadyDone = 0,
  afterCall?: (totalSweeps: number, report: RelaxationReport) => boolean,
): RelaxationOutcome {
  let totalSweeps = sweepsAlreadyDone;
  let calls = 0;
  let report: RelaxationReport;
  for (;;) {
    report = built.solver.relaxField();
    calls++;
    totalSweeps += report.sweeps;
    const proceed = afterCall === undefined ? true : afterCall(totalSweeps, report);
    if (report.converged || !proceed || totalSweeps >= maxTotalSweeps) break;
  }
  return { converged: report.converged, totalSweeps, calls, lastReport: report };
}

/** Copy of the vapor field, for harness-owned staging (a hooked solver refuses resume export). */
export function fieldSnapshot(solver: LKSolver): Float64Array {
  return Float64Array.from(solver.sigma);
}

/** Put a saved field into a solver that has not converged yet. The field is the whole relaxation state. */
export function restoreField(solver: LKSolver, field: Float64Array): void {
  const phase = solver.cyclePhase();
  if (phase !== "boundary" && phase !== "incomplete") {
    throw new Error(`a field can be restored only before convergence, not in state ${phase}`);
  }
  if (field.length !== solver.sigma.length) throw new Error("saved field has the wrong length");
  solver.sigma.set(field);
}

export interface StaticReadout {
  /** Sum over boundary cells of (smoothed - imposed), rebuilt here from the public field. */
  readonly transportPerSweep: number;
  /** The solver's own last-sweep exchange diagnostic, for comparison only. */
  readonly reportedExchangePerSweep: number;
  readonly exchangeRelativeDifference: number;
  readonly shellInjectionPerSweep: number;
  readonly smootherDriftPerSweep: number;
  /** |injection + drift - exchange| / |exchange|, recomputed from the three report terms. */
  readonly divergenceRecomputed: number;
  /** Sum over boundary cells of alphaHK_b * sigma_b. */
  readonly alphaHKSigmaSum: number;
  readonly meanBoundarySigma: number;
  readonly minBoundarySigma: number;
  readonly maxBoundarySigma: number;
  readonly cellOverKineticLength: number;
  readonly transportCapacitanceCells: number;
  readonly growthCapacitanceCells: number;
  readonly growthOverTransport: number;
  readonly transportVolumeRateM3PerS: number;
  readonly growthVolumeRateM3PerS: number;
  readonly attachedSites: number;
  readonly boundaryCells: number;
  /** Boundary cells where the coefficient was not the imposed constant. Must be zero. */
  readonly overrideBypassedCells: number;
  /** Boundary cells by (in-plane attached neighbours, vertical attached neighbours). */
  readonly boundaryCensus: Readonly<Record<string, number>>;
  /** Distance of boundary-cell centres from the centre site, in cells. */
  readonly boundaryRadius: { readonly mean: number; readonly min: number; readonly max: number };
}

/**
 * Read both totals from a converged solver. Everything is recomputed from public state: the
 * boundary list, the per-cell boundary state and the field itself. The solver's own exchange
 * diagnostic is kept only to check that this module reads the stencil the same way.
 */
export function readStaticTotals(
  built: BuiltCase,
  alphaHKConstant: number,
  report: RelaxationReport,
): StaticReadout {
  const solver = built.solver;
  if (solver.cyclePhase() !== "ready" || !report.converged) {
    throw new Error("totals can be read only from an accepted converged relaxation");
  }
  const reportedExchange = report.surfaceExchangeDiagnostic;
  const injection = report.shellClampDiagnostic;
  const drift = report.smootherDriftDiagnostic;
  if (reportedExchange === null || injection === null || drift === null) {
    throw new Error("the relaxation report lacks the shell, exchange or drift term");
  }
  const { nx, ny, nz } = built.dims;
  const plane = nx * ny;
  const sigma = solver.sigma;
  const attached = solver.a;
  const wall = solver.wall;
  const blocked = (index: number): boolean => attached[index] === 1 || wall[index] === 1;

  // In-plane pass of the smoother at one cell: (own + six neighbours) / 7, a blocked or missing
  // neighbour replaced by the cell's own value. Written independently of the solver's loop.
  const inPlane = (index: number): number => {
    const own = sigma[index];
    const inPlaneIndex = index % plane;
    const i = inPlaneIndex % nx;
    const j = (inPlaneIndex - i) / nx;
    const value = (di: number, dj: number): number => {
      const ni = i + di;
      const nj = j + dj;
      if (ni < 0 || ni >= nx || nj < 0 || nj >= ny) return own;
      const neighbor = index + di + dj * nx;
      return blocked(neighbor) ? own : sigma[neighbor];
    };
    return (
      (own + value(1, 0) + value(-1, 0) + value(0, 1) + value(0, -1) + value(1, -1) + value(-1, 1)) / 7
    );
  };
  // Full two-pass candidate at one cell.
  const smoothed = (index: number): number => {
    const k = Math.floor(index / plane);
    const own = inPlane(index);
    const up = k + 1 < nz && !blocked(index + plane) ? inPlane(index + plane) : own;
    const down = k - 1 >= 0 && !blocked(index - plane) ? inPlane(index - plane) : own;
    return (4 / 7) * own + (3 / 14) * (up + down);
  };

  const boundary = [...solver.boundaryCells()];
  if (boundary.length === 0) throw new Error("the shape has no boundary cells");
  let transportPerSweep = 0;
  let alphaHKSigmaSum = 0;
  let sigmaSum = 0;
  let minSigma = Infinity;
  let maxSigma = -Infinity;
  let bypassed = 0;
  let radiusSum = 0;
  let radiusMin = Infinity;
  let radiusMax = 0;
  const census: Record<string, number> = {};
  for (const cell of boundary) {
    const state = solver.boundaryState(cell);
    if (state.alphaHKBoundary !== alphaHKConstant) bypassed++;
    if (state.sigmaBoundary !== sigma[cell]) {
      throw new Error("the stored field does not hold the imposed boundary value");
    }
    transportPerSweep += smoothed(cell) - state.sigmaBoundary;
    alphaHKSigmaSum += state.alphaHKBoundary * state.sigmaBoundary;
    sigmaSum += state.sigmaBoundary;
    if (state.sigmaBoundary < minSigma) minSigma = state.sigmaBoundary;
    if (state.sigmaBoundary > maxSigma) maxSigma = state.sigmaBoundary;
    const [nT, nZ] = solver.neighborCounts(cell);
    const key = `${nT},${nZ}`;
    census[key] = (census[key] ?? 0) + 1;
    const [i, j, k] = coordsOf(built.dims, cell);
    const radius = Math.sqrt(
      inPlaneSquared(i - built.center[0], j - built.center[1]) + (k - built.center[2]) ** 2,
    );
    radiusSum += radius;
    if (radius < radiusMin) radiusMin = radius;
    if (radius > radiusMax) radiusMax = radius;
  }

  const sigmaInfinity = solver.sigmaInfinity;
  const ratio = solver.dxM / solver.x0M;
  const transportCapacitanceCells = transportPerSweep / (TRANSPORT_FACTOR * 4 * Math.PI * sigmaInfinity);
  const growthCapacitanceCells =
    (SITE_VOLUME_CELLS * ratio * alphaHKSigmaSum) / (4 * Math.PI * sigmaInfinity);
  const rateScale = 4 * Math.PI * solver.x0M * solver.vKinMS * sigmaInfinity * solver.dxM;
  return {
    transportPerSweep,
    reportedExchangePerSweep: reportedExchange,
    exchangeRelativeDifference: Math.abs(transportPerSweep - reportedExchange) / Math.abs(reportedExchange),
    shellInjectionPerSweep: injection,
    smootherDriftPerSweep: drift,
    divergenceRecomputed:
      Math.abs(injection + drift - reportedExchange) / Math.max(Math.abs(reportedExchange), 1e-300),
    alphaHKSigmaSum,
    meanBoundarySigma: sigmaSum / boundary.length,
    minBoundarySigma: minSigma,
    maxBoundarySigma: maxSigma,
    cellOverKineticLength: ratio,
    transportCapacitanceCells,
    growthCapacitanceCells,
    growthOverTransport: growthCapacitanceCells / transportCapacitanceCells,
    transportVolumeRateM3PerS: transportCapacitanceCells * rateScale,
    growthVolumeRateM3PerS: growthCapacitanceCells * rateScale,
    attachedSites: solver.attachedCount,
    boundaryCells: boundary.length,
    overrideBypassedCells: bypassed,
    boundaryCensus: census,
    boundaryRadius: { mean: radiusSum / boundary.length, min: radiusMin, max: radiusMax },
  };
}

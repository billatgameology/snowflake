// Development evidence about one implementation (WP7 lead 2 protocol of docs/plans/
// phase10-two-month-program-nov30.md, items 2 to 6): the saved-field read of the cold core/tip
// lag. It rebuilds occupancy from the seed and the event log (C1's definitions, readout.mjs lines
// 20 and 28-40), checks every saved boundary snapshot against that rebuild, the paired update and
// the cell law (checks 2 to 4, controls A to C), reproduces C1's and October 18's published values
// (check 5, control D), splits present kinetic demand on the central plane into a vapor and a
// conductance term, and marks the readings, G6's reading and forecasts F64 to F68. An accounting
// of saved demand, not a mechanism and not a validation claim. Pure module: no Node APIs.

import {
  alphaHKFromPrepared,
  classifyFacet,
  coordsOf,
  domainCenter,
  hexSeedSites,
  kineticLength,
  neighborIndices,
  prepareAlphaHK,
  vKin,
  type Dims,
  type FacetClass,
  type PreparedAlphaHK,
} from "@vcc/core";
import {
  C1_FIXED,
  LEAD2_LABEL,
  ROWS,
  SURFACE_POLICY,
  snapshotFile,
  type Arm,
  type RegisteredRow,
  type Representation,
} from "./inputs.ts";

export const TABLE_SCHEMA = "phase10-lead2-saved-field-table-v1" as const;
export const SCOPE_SENTENCE =
  "An accounting split of present kinetic demand in saved boundary snapshots of one implementation " +
  "(`aggregate-hv-g1h1-v6`) at -14.4 C and fraction 0.1, one kinetic preparation per row. The tip side and " +
  "the lag are different cells of one geometry, so this is not a fixed-geometry test, and partly filled cells " +
  "get no credit for their fill. Every coarse and h1 prism-enabled stage snapshot is the stage's entry state, " +
  "so those readings say nothing about the plateau after entry. The conductance term mixes class composition " +
  "with each law's dependence on the cell's own vapor: no reading isolates attachment, and none says why tips " +
  "lead in nature. It is development evidence about the central plane, not a validation claim.";
export const RULE8_NOTE =
  "Operating rule 8: on WP1's 34 static rows v6, whose boundary and fill law v4 and v5 share, credited the " +
  "crystal with 0.60 to 0.79 of the vapor the field removed, and production kinetics and growth were not tested.";
export const ARM_NOTE = "Arm differences are software ablations (lesson E5).";

/** Registered before any read code; none changes after values are seen (item 6). */
export const TOLERANCES = Object.freeze({
  deltaTimeRelative: 1e-12,
  sigmaBoundaryRelative: 1e-14,
  lawResidual: 1e-9,
  publishedMeanRelative: 1e-12,
  controlBScale: 1 + 1e-9,
});

const PROBLEM_SAMPLE = 8;

// ---------------------------------------------------------------------------------------------
// Saved records, as the discovery runner writes them (runner/src/post-phase10-discovery.ts).

export interface SnapshotRecord {
  readonly path: string;
  readonly triggerExtent: number;
  readonly actualExtent: number;
  readonly completedCycles: number;
  readonly simTimeSeconds: number;
}

export interface SnapshotCell {
  readonly index: number;
  readonly coords: readonly number[];
  readonly neighborCounts: readonly number[];
  readonly facet: FacetClass;
  readonly fill: number;
  readonly sigmaOpp: number;
  readonly sigmaBoundary: number;
  readonly alphaHKBoundary: number;
  readonly robinGeometry: number;
  readonly fillGeometry: number;
}

export interface Snapshot {
  readonly record: SnapshotRecord;
  readonly dxUm: number;
  readonly tempC: number;
  readonly attachedCount: number;
  readonly cells: readonly SnapshotCell[];
}

export interface CycleEvent {
  readonly rowId: string;
  readonly cycle: number;
  readonly experimentalFacetDips?: string;
  readonly attached: readonly { readonly index: number; readonly coords: readonly number[] }[];
  readonly attachedCount: number;
  readonly extent: number;
  readonly simTimeSeconds: number;
  readonly boundary: { readonly count: number } | null;
  readonly surface: { readonly deltaTimeSeconds: number | null; readonly attachedNow: number; readonly holeFillCount: number } | null;
}

export interface RowResult {
  readonly seedSites: number;
  readonly attachedCount: number;
  readonly extent: number;
  readonly simTimeSeconds: number;
  readonly cycles: number;
}

/** The fields of a cycle record the read uses; everything else is dropped on parsing. */
export function parseEventLines(text: string): CycleEvent[] {
  return text.trim().split(/\r?\n/).filter(Boolean).map((line) => {
    const event = JSON.parse(line) as Record<string, any>;
    return {
      rowId: event.rowId,
      cycle: event.cycle,
      experimentalFacetDips: event.experimentalFacetDips,
      attached: (event.attached ?? []).map((cell: { index: number; coords: number[] }) => ({ index: cell.index, coords: cell.coords })),
      attachedCount: event.attachedCount,
      extent: event.extent,
      simTimeSeconds: event.simTimeSeconds,
      boundary: event.boundary == null ? null : { count: event.boundary.count },
      surface: event.surface == null ? null : {
        deltaTimeSeconds: event.surface.deltaTimeSeconds,
        attachedNow: event.surface.attachedNow,
        holeFillCount: event.surface.holeFillCount,
      },
    };
  });
}

/** What the read needs of a row: identity, geometry and the spec's environment. */
export interface RowSubject {
  readonly id: string;
  readonly arm: Arm;
  readonly dimsN: number;
  readonly dxUm: number;
  readonly seedRadius: number;
  readonly seedThickness: number;
  readonly tempC: number;
  readonly pressurePa: number;
  readonly cflFill: number;
}

/** A registered row's subject; check 1 has bound these values to its spec.json. */
export function registeredSubject(row: RegisteredRow): RowSubject {
  return {
    id: row.id, arm: row.arm, dimsN: row.dimsN, dxUm: row.dxUm, seedRadius: row.seedRadius,
    seedThickness: row.seedThickness, tempC: C1_FIXED.tempC, pressurePa: C1_FIXED.pressurePa, cflFill: C1_FIXED.cflFill,
  };
}

function dimsOf(subject: RowSubject): Dims {
  return { nx: subject.dimsN, ny: subject.dimsN, nz: subject.dimsN };
}

// ---------------------------------------------------------------------------------------------
// Item 2: occupancy, plane, tip, core and gap (readout.mjs lines 20 and 28-40, unchanged).

export function hexRadius(x: number, y: number): number {
  return Math.max(Math.abs(x), Math.abs(y), Math.abs(x + y));
}

export interface PlaneState {
  readonly cycle: number;
  readonly simTimeSeconds: number;
  readonly extent: number;
  readonly attachedCount: number;
  readonly tip: number;
  readonly core: number;
  readonly gap: number;
  readonly tipUm: number;
  readonly gapUm: number;
}

/** Every rebuilt state on plane `planeK`, with C1's per-event and terminal assertions (fatal, as in C1). */
export function rebuildPlane(subject: RowSubject, events: readonly CycleEvent[], result: RowResult, planeK: number): PlaneState[] {
  const dims = dimsOf(subject);
  const center = domainCenter(dims);
  const fail = (what: string): never => {
    throw new Error(`${subject.id}: ${what} (readout.mjs lines 28-40)`);
  };
  const occupied = new Set<number>();
  const plane = new Set<string>();
  const rings = new Map<number, number>();
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  let tip = 0;
  const add = (index: number): void => {
    if (occupied.has(index)) fail(`cell ${index} attached twice`);
    occupied.add(index);
    const c = coordsOf(dims, index);
    for (let axis = 0; axis < 3; axis++) {
      low[axis] = Math.min(low[axis], c[axis]);
      high[axis] = Math.max(high[axis], c[axis]);
    }
    if (c[2] === planeK) {
      const x = c[0] - center[0];
      const y = c[1] - center[1];
      const d = hexRadius(x, y);
      plane.add(`${x},${y}`);
      rings.set(d, (rings.get(d) ?? 0) + 1);
      tip = Math.max(tip, d);
    }
  };
  const state = (cycle: number, simTimeSeconds: number): PlaneState => {
    let core = -1;
    for (let d = 0; d <= tip; d++) {
      if ((rings.get(d) ?? 0) !== (d === 0 ? 1 : 6 * d)) break;
      core = d;
    }
    let missing = Infinity;
    for (let x = -tip; x <= tip; x++) {
      for (let y = -tip; y <= tip; y++) {
        const d = hexRadius(x, y);
        if (d <= tip && !plane.has(`${x},${y}`)) missing = Math.min(missing, d);
      }
    }
    if (core !== (missing === Infinity ? tip : missing - 1)) fail(`membership check at cycle ${cycle}`);
    let census = 0;
    for (let d = 0; d <= tip; d++) census += rings.get(d) ?? 0;
    if (census !== plane.size) fail(`ring census at cycle ${cycle}`);
    return {
      cycle, simTimeSeconds, extent: Math.max(...high.map((value, axis) => value - low[axis] + 1)),
      attachedCount: occupied.size, tip, core, gap: tip - core, tipUm: tip * subject.dxUm, gapUm: (tip - core) * subject.dxUm,
    };
  };
  for (const index of hexSeedSites(dims, subject.seedRadius, subject.seedThickness)) add(index);
  if (occupied.size !== result.seedSites) fail(`seed has ${occupied.size} sites, result ${result.seedSites}`);
  const states = [state(0, 0)];
  for (const event of events) {
    const previous = states[states.length - 1];
    if (event.rowId !== subject.id) fail(`event of row ${event.rowId}`);
    if (event.cycle !== states.length) fail(`event cycle ${event.cycle}, expected ${states.length}`);
    if (!(event.simTimeSeconds > previous.simTimeSeconds)) fail(`event ${event.cycle} time does not increase`);
    if (event.experimentalFacetDips !== subject.arm) fail(`event ${event.cycle} arm ${String(event.experimentalFacetDips)}`);
    for (const cell of event.attached) {
      if (!sameNumbers(coordsOf(dims, cell.index), cell.coords)) fail(`event ${event.cycle} coordinates of ${cell.index}`);
      add(cell.index);
    }
    const next = state(event.cycle, event.simTimeSeconds);
    if (next.extent !== event.extent) fail(`event ${event.cycle} extent ${event.extent}, rebuilt ${next.extent}`);
    if (next.attachedCount !== event.attachedCount) fail(`event ${event.cycle} attachedCount ${event.attachedCount}, rebuilt ${next.attachedCount}`);
    states.push(next);
  }
  const last = states[states.length - 1];
  if (last.attachedCount !== result.attachedCount || last.extent !== result.extent || last.simTimeSeconds !== result.simTimeSeconds) {
    fail("terminal state differs from result.json");
  }
  if (events.length !== result.cycles) fail(`${events.length} events, result ${result.cycles} cycles`);
  return states;
}

function sameNumbers(left: readonly number[], right: readonly number[]): boolean {
  return left.length === right.length && left.every((value, position) => value === right[position]);
}

export interface Occupancy {
  readonly cells: Uint8Array;
  readonly list: readonly number[];
}

/** The seed plus the attached cells of events 1 to n (item 2). */
export function occupancyThrough(dims: Dims, seed: readonly number[], events: readonly CycleEvent[], n: number): Occupancy {
  const cells = new Uint8Array(dims.nx * dims.ny * dims.nz);
  const list: number[] = [];
  const add = (index: number): void => {
    cells[index] = 1;
    list.push(index);
  };
  seed.forEach(add);
  for (let event = 0; event < n; event++) for (const cell of events[event].attached) add(cell.index);
  return { cells, list };
}

// ---------------------------------------------------------------------------------------------
// Check outcomes.

export interface CheckOutcome {
  readonly passed: boolean;
  readonly problemCount: number;
  readonly problems: readonly string[];
}

export type ControlOutcome = "failed" | "passed" | "void" | "not applicable";

export function outcomeOf(problems: readonly string[]): CheckOutcome {
  return { passed: problems.length === 0, problemCount: problems.length, problems: problems.slice(0, PROBLEM_SAMPLE) };
}

function collect(problems: string[], label: string, cells: readonly string[]): void {
  if (cells.length > 0) problems.push(`${cells.length} ${label}: ${cells.slice(0, PROBLEM_SAMPLE).join("; ")}`);
}

// ---------------------------------------------------------------------------------------------
// Check 2: occupancy and boundary.

/** The hexPrism's radius and half height (lk-solver.ts lines 1429-1452). */
export function hexPrismLimits(dims: Dims): { readonly radius: number; readonly halfZ: number } {
  const [ic, jc, kc] = domainCenter(dims);
  return { radius: Math.min(ic, dims.nx - 1 - ic, jc, dims.ny - 1 - jc), halfZ: Math.min(kc, dims.nz - 1 - kc) };
}

export interface RebuiltCell {
  readonly coords: readonly number[];
  readonly nT: number;
  readonly nZ: number;
  readonly facet: FacetClass;
}

export function rebuiltCell(dims: Dims, occupied: Uint8Array, index: number): RebuiltCell {
  const coords = coordsOf(dims, index);
  const neighbours = neighborIndices(dims, coords[0], coords[1], coords[2]);
  let nT = 0;
  let nZ = 0;
  for (let m = 0; m < 8; m++) {
    if (neighbours[m] >= 0 && occupied[neighbours[m]] === 1) {
      if (m < 6) nT++;
      else nZ++;
    }
  }
  return { coords, nT, nZ, facet: classifyFacet(nT, nZ, SURFACE_POLICY) };
}

/** Directions whose neighbour is attached and whose opposite cell is not (the P4 opposing mask). */
export function maskCount(dims: Dims, occupied: Uint8Array, index: number): number {
  const [i, j, k] = coordsOf(dims, index);
  const neighbours = neighborIndices(dims, i, j, k);
  let count = 0;
  // neighborIndices pairs opposite directions as (0,1), (2,3), (4,5) in plane and (6,7) vertically.
  for (let m = 0; m < 8; m++) {
    const neighbour = neighbours[m];
    const opposite = neighbours[m ^ 1];
    if (neighbour >= 0 && opposite >= 0 && occupied[neighbour] === 1 && occupied[opposite] === 0) count++;
  }
  return count;
}

export function check2Problems(
  dims: Dims,
  snapshot: Snapshot,
  occupancy: Occupancy,
  state: { readonly extent: number; readonly simTimeSeconds: number },
  next: CycleEvent | undefined,
): string[] {
  const problems: string[] = [];
  const center = domainCenter(dims);
  const limits = hexPrismLimits(dims);
  if (snapshot.attachedCount !== occupancy.list.length) problems.push(`attachedCount ${snapshot.attachedCount}, rebuilt ${occupancy.list.length}`);
  if (snapshot.record.actualExtent !== state.extent) problems.push(`actualExtent ${snapshot.record.actualExtent}, rebuilt ${state.extent}`);
  if (snapshot.record.simTimeSeconds !== state.simTimeSeconds) problems.push(`simTimeSeconds ${snapshot.record.simTimeSeconds}, rebuilt ${state.simTimeSeconds}`);
  const outside: string[] = [];
  const expected = new Set<number>();
  for (const index of occupancy.list) {
    const [i, j, k] = coordsOf(dims, index);
    if (hexRadius(i - center[0], j - center[1]) > limits.radius - 2 || Math.abs(k - center[2]) > limits.halfZ - 2) outside.push(String(index));
    for (const neighbour of neighborIndices(dims, i, j, k)) if (neighbour >= 0 && occupancy.cells[neighbour] === 0) expected.add(neighbour);
  }
  collect(problems, `occupied cells beyond hex radius ${limits.radius - 2} or |k - kc| ${limits.halfZ - 2}`, outside);
  const seen = new Set<number>();
  const wrong: string[] = [];
  for (const cell of snapshot.cells) {
    if (!expected.has(cell.index) || seen.has(cell.index)) {
      wrong.push(`${cell.index} is not an unseen unoccupied neighbour`);
      continue;
    }
    seen.add(cell.index);
    const rebuilt = rebuiltCell(dims, occupancy.cells, cell.index);
    if (!sameNumbers(cell.coords, rebuilt.coords) || !sameNumbers(cell.neighborCounts, [rebuilt.nT, rebuilt.nZ]) || cell.facet !== rebuilt.facet) {
      wrong.push(`${cell.index} records ${cell.facet} [${cell.neighborCounts.join(",")}], rebuilt ${rebuilt.facet} [${rebuilt.nT},${rebuilt.nZ}]`);
    }
  }
  collect(problems, "snapshot cells differ from the rebuild", wrong);
  if (snapshot.cells.length !== expected.size) problems.push(`${snapshot.cells.length} cells, rebuilt boundary ${expected.size}`);
  if (next?.boundary?.count !== snapshot.cells.length) {
    problems.push(`event n + 1 boundary count ${String(next?.boundary?.count)}, snapshot ${snapshot.cells.length}`);
  }
  return problems;
}

// ---------------------------------------------------------------------------------------------
// Check 3: the paired update (lk-solver.ts lines 3018-3118, operand order kept).

export interface UpdatePrediction {
  readonly deltaTimeSeconds: number;
  readonly maxRate: number;
  readonly kinetic: readonly number[];
  readonly hole: readonly number[];
}

export function predictUpdate(cells: readonly SnapshotCell[], tempC: number, dxUm: number, cflFill: number): UpdatePrediction {
  const vKinMS = vKin(tempC);
  const dxM = dxUm * 1e-6;
  const rates = cells.map((cell) => (cell.alphaHKBoundary * vKinMS * cell.sigmaBoundary) / dxM);
  let maxRate = 0;
  for (const rate of rates) if (rate > maxRate) maxRate = rate;
  const fills = cells.map((cell) => cell.fill);
  const kinetic: number[] = [];
  const hole: number[] = [];
  let deltaTime = 0;
  if (maxRate > 0) {
    deltaTime = cflFill / maxRate;
    cells.forEach((cell, position) => {
      const raw = rates[position] * deltaTime;
      const room = 1 - cell.fill;
      if (raw >= room) {
        fills[position] = 1;
        kinetic.push(cell.index);
      } else {
        fills[position] = cell.fill + raw;
      }
    });
  }
  cells.forEach((cell, position) => {
    if (fills[position] < 1 && cell.neighborCounts[0] >= 4 && cell.neighborCounts[1] >= 1) hole.push(cell.index);
  });
  return { deltaTimeSeconds: deltaTime, maxRate, kinetic, hole };
}

export function timeStepAgrees(prediction: UpdatePrediction, next: CycleEvent | undefined): boolean {
  const recorded = next?.surface?.deltaTimeSeconds;
  return typeof recorded === "number" &&
    Math.abs(prediction.deltaTimeSeconds - recorded) <= TOLERANCES.deltaTimeRelative * Math.abs(recorded);
}

export function check3Problems(prediction: UpdatePrediction, next: CycleEvent | undefined): string[] {
  if (next === undefined || next.surface === null) return ["no paired update (event n + 1)"];
  const problems: string[] = [];
  if (!timeStepAgrees(prediction, next)) {
    problems.push(`deltaTimeSeconds ${String(next.surface.deltaTimeSeconds)}, predicted ${prediction.deltaTimeSeconds}`);
  }
  const predicted = new Set([...prediction.kinetic, ...prediction.hole]);
  const recorded = new Set(next.attached.map((cell) => cell.index));
  const missing = [...predicted].filter((index) => !recorded.has(index));
  const extra = [...recorded].filter((index) => !predicted.has(index));
  if (missing.length > 0 || extra.length > 0 || recorded.size !== next.attached.length) {
    problems.push(`attached set differs: predicted not recorded [${missing.slice(0, PROBLEM_SAMPLE).join(", ")}], recorded not predicted [${extra.slice(0, PROBLEM_SAMPLE).join(", ")}]`);
  }
  if (next.surface.attachedNow !== predicted.size) problems.push(`attachedNow ${next.surface.attachedNow}, predicted ${predicted.size}`);
  if (next.surface.holeFillCount !== prediction.hole.length) problems.push(`holeFillCount ${next.surface.holeFillCount}, predicted ${prediction.hole.length}`);
  return problems;
}

/** Control B's mutation: every sigmaBoundary times (1 + 1e-9). */
export function scaledSigmaBoundary(cells: readonly SnapshotCell[]): SnapshotCell[] {
  return cells.map((cell) => ({ ...cell, sigmaBoundary: cell.sigmaBoundary * TOLERANCES.controlBScale }));
}

// ---------------------------------------------------------------------------------------------
// Check 4: the cell law.

/** Each facet's constants taken by the harness itself: M1 where the arm dips that facet, else the no-dip set. */
export function armConstants(tempC: number, arm: Arm): PreparedAlphaHK {
  const dipped = prepareAlphaHK(tempC, "M1");
  const broad = prepareAlphaHK(tempC, "M1_NO_DIP_ABLATION");
  const basal = arm === "basal-only" || arm === "both" ? dipped : broad;
  const prism = arm === "prism-only" || arm === "both" ? dipped : broad;
  return Object.freeze({
    basalPrefactor: basal.basalPrefactor,
    basalSigma0: basal.basalSigma0,
    prismPrefactor: prism.prismPrefactor,
    prismSigma0: prism.prismSigma0,
  });
}

/** Control C: prism-only is checked with neither's constants, both with basal-only's. */
export function controlCArm(arm: Arm): Arm | null {
  return arm === "prism-only" ? "neither" : arm === "both" ? "basal-only" : null;
}

/** The law clause alone; also the clause control C runs with the control's constants. */
export function lawProblems(cells: readonly SnapshotCell[], prepared: PreparedAlphaHK): { problems: string[]; maxLawDifference: number | null } {
  const wrong: string[] = [];
  let maxLawDifference: number | null = null;
  for (const cell of cells) {
    if (cell.sigmaOpp <= 0) {
      if (cell.alphaHKBoundary !== 0 || cell.sigmaBoundary !== cell.sigmaOpp) wrong.push(`${cell.index} has sigmaOpp ${cell.sigmaOpp} but alphaHKBoundary ${cell.alphaHKBoundary}, sigmaBoundary ${cell.sigmaBoundary}`);
      continue;
    }
    const residual = TOLERANCES.lawResidual * cell.sigmaOpp;
    const low = alphaHKFromPrepared(cell.facet, cell.sigmaBoundary - residual, prepared);
    const high = alphaHKFromPrepared(cell.facet, cell.sigmaBoundary + residual, prepared);
    if (!(low <= cell.alphaHKBoundary && cell.alphaHKBoundary <= high)) {
      wrong.push(`${cell.index} ${cell.facet} alphaHKBoundary ${cell.alphaHKBoundary} outside [${low}, ${high}]`);
    }
    const difference = Math.abs(cell.alphaHKBoundary - alphaHKFromPrepared(cell.facet, cell.sigmaBoundary, prepared));
    maxLawDifference = maxLawDifference === null ? difference : Math.max(maxLawDifference, difference);
  }
  const problems: string[] = [];
  collect(problems, "cells off the class law", wrong);
  return { problems, maxLawDifference };
}

export function check4Problems(
  cells: readonly SnapshotCell[],
  masks: readonly number[],
  environment: { readonly tempC: number; readonly dxUm: number; readonly pressurePa: number },
  prepared: PreparedAlphaHK,
): { problems: string[]; maxLawDifference: number | null } {
  const ratio = (environment.dxUm * 1e-6) / kineticLength(environment.tempC, environment.pressurePa);
  const relation: string[] = [];
  const mask: string[] = [];
  const range: string[] = [];
  cells.forEach((cell, position) => {
    const solved = cell.sigmaOpp / (1 + cell.alphaHKBoundary * ratio);
    if (!(Math.abs(cell.sigmaBoundary - solved) <= TOLERANCES.sigmaBoundaryRelative * Math.abs(cell.sigmaBoundary))) {
      relation.push(`${cell.index} sigmaBoundary ${cell.sigmaBoundary}, solved ${solved}`);
    }
    if (masks[position] === 0 && !(cell.sigmaOpp === 0 && cell.sigmaBoundary === 0 && cell.alphaHKBoundary === 0)) {
      mask.push(`${cell.index} has an empty mask but sigmaOpp ${cell.sigmaOpp}`);
    }
    if (!(cell.fill >= 0 && cell.fill <= 1) || cell.robinGeometry !== 1 || cell.fillGeometry !== 1) {
      range.push(`${cell.index} fill ${cell.fill}, geometry ${cell.robinGeometry}/${cell.fillGeometry}`);
    }
  });
  const law = lawProblems(cells, prepared);
  const problems: string[] = [];
  collect(problems, "cells off sigmaOpp / (1 + alphaHKBoundary dx/X0)", relation);
  collect(problems, "empty-mask cells with a nonzero field", mask);
  collect(problems, "cells with fill outside [0, 1] or a geometry factor not 1", range);
  return { problems: [...problems, ...law.problems], maxLawDifference: law.maxLawDifference };
}

// ---------------------------------------------------------------------------------------------
// Item 3: groups and quantities.

export interface GroupCell {
  readonly index: number;
  readonly radius: number;
  readonly facet: FacetClass;
  readonly nT: number;
  readonly nZ: number;
  readonly maskCount: number;
  readonly ruleZero: "inhibited" | "empty-mask" | null;
  readonly fill: number;
  readonly sigmaOpp: number;
  readonly sigmaBoundary: number;
  readonly alphaHKBoundary: number;
  readonly q: number;
  readonly attaches: "kinetic" | "hole" | null;
}

export interface Means {
  readonly q: number;
  readonly sigmaOpp: number;
  readonly sigmaBoundary: number;
  readonly alphaHKBoundary: number;
  readonly fill: number;
}

export interface GroupSummary {
  readonly cells: number;
  readonly open: number;
  readonly ruleZero: number;
  readonly ruleZeroShare: number | null;
  readonly ruleZeroByKind: { readonly inhibited: number; readonly emptyMask: number };
  /** Over open cells: Q = mean q, S = mean sigmaOpp, A = Q/S. */
  readonly Q: number | null;
  readonly S: number | null;
  readonly A: number | null;
  readonly byFacet: Readonly<Record<FacetClass, number>>;
  readonly byCounts: Readonly<Record<string, number>>;
  readonly meansAll: Means | null;
  readonly meansOpen: Means | null;
  readonly openNonpositiveSigmaOpp: number;
  readonly holeFillEligible: number;
  readonly attachesKinetic: number;
  readonly attachesHole: number;
  readonly qShares: { readonly prism: number; readonly basal: number; readonly rough: number } | null;
}

export interface PlaneGroups {
  readonly P: GroupCell[];
  readonly L: GroupCell[];
  /** r >= T + 2: reported, not read. */
  readonly beyond: GroupCell[];
  /** r <= K: none when check 2 passes. */
  readonly inside: GroupCell[];
}

/** The central plane's boundary cells by radius: P is T <= r <= T + 1, L is K + 1 <= r <= T - 1. */
export function planeGroups(
  dims: Dims,
  cells: readonly SnapshotCell[],
  masks: readonly number[],
  prediction: UpdatePrediction,
  tip: number,
  core: number,
): PlaneGroups {
  const center = domainCenter(dims);
  const kinetic = new Set(prediction.kinetic);
  const hole = new Set(prediction.hole);
  const groups: PlaneGroups = { P: [], L: [], beyond: [], inside: [] };
  cells.forEach((cell, position) => {
    if (cell.coords[2] !== center[2]) return;
    const radius = hexRadius(cell.coords[0] - center[0], cell.coords[1] - center[1]);
    const maskSize = masks[position];
    const entry: GroupCell = {
      index: cell.index, radius, facet: cell.facet, nT: cell.neighborCounts[0], nZ: cell.neighborCounts[1], maskCount: maskSize,
      ruleZero: cell.facet === "inhibited" ? "inhibited" : maskSize === 0 ? "empty-mask" : null,
      fill: cell.fill, sigmaOpp: cell.sigmaOpp, sigmaBoundary: cell.sigmaBoundary, alphaHKBoundary: cell.alphaHKBoundary,
      q: cell.alphaHKBoundary * cell.sigmaBoundary,
      attaches: kinetic.has(cell.index) ? "kinetic" : hole.has(cell.index) ? "hole" : null,
    };
    if (radius >= tip && radius <= tip + 1) groups.P.push(entry);
    else if (radius >= core + 1 && radius <= tip - 1) groups.L.push(entry);
    else if (radius >= tip + 2) groups.beyond.push(entry);
    else groups.inside.push(entry);
  });
  return groups;
}

function meansOf(cells: readonly GroupCell[]): Means | null {
  if (cells.length === 0) return null;
  const mean = (pick: (cell: GroupCell) => number): number => cells.reduce((sum, cell) => sum + pick(cell), 0) / cells.length;
  return {
    q: mean((cell) => cell.q),
    sigmaOpp: mean((cell) => cell.sigmaOpp),
    sigmaBoundary: mean((cell) => cell.sigmaBoundary),
    alphaHKBoundary: mean((cell) => cell.alphaHKBoundary),
    fill: mean((cell) => cell.fill),
  };
}

export function summariseGroup(cells: readonly GroupCell[]): GroupSummary {
  const open = cells.filter((cell) => cell.ruleZero === null);
  const meansOpen = meansOf(open);
  const byFacet: Record<FacetClass, number> = { basal: 0, prism: 0, inhibited: 0, rough: 0 };
  const byCounts: Record<string, number> = {};
  for (const cell of cells) {
    byFacet[cell.facet]++;
    byCounts[`${cell.nT},${cell.nZ}`] = (byCounts[`${cell.nT},${cell.nZ}`] ?? 0) + 1;
  }
  const qSum = (facet: FacetClass): number => open.filter((cell) => cell.facet === facet).reduce((sum, cell) => sum + cell.q, 0);
  const total = open.reduce((sum, cell) => sum + cell.q, 0);
  const ruleZero = cells.length - open.length;
  const Q = meansOpen?.q ?? null;
  const S = meansOpen?.sigmaOpp ?? null;
  return {
    cells: cells.length,
    open: open.length,
    ruleZero,
    ruleZeroShare: cells.length === 0 ? null : ruleZero / cells.length,
    ruleZeroByKind: {
      inhibited: cells.filter((cell) => cell.ruleZero === "inhibited").length,
      emptyMask: cells.filter((cell) => cell.ruleZero === "empty-mask").length,
    },
    Q,
    S,
    A: Q === null || S === null || S === 0 ? null : Q / S,
    byFacet,
    byCounts,
    meansAll: meansOf(cells),
    meansOpen,
    openNonpositiveSigmaOpp: open.filter((cell) => cell.sigmaOpp <= 0).length,
    holeFillEligible: cells.filter((cell) => cell.nT >= 4 && cell.nZ >= 1).length,
    attachesKinetic: cells.filter((cell) => cell.attaches === "kinetic").length,
    attachesHole: cells.filter((cell) => cell.attaches === "hole").length,
    qShares: total === 0 ? null : { prism: qSum("prism") / total, basal: qSum("basal") / total, rough: qSum("rough") / total },
  };
}

export interface Split {
  readonly D: number;
  readonly V: number;
  readonly W: number;
}

/** D = Q_P - Q_L = V + W, V = (S_P - S_L)(A_P + A_L)/2, W = (A_P - A_L)(S_P + S_L)/2. */
export function splitOf(
  P: { readonly Q: number; readonly S: number; readonly A: number },
  L: { readonly Q: number; readonly S: number; readonly A: number },
): Split {
  return { D: P.Q - L.Q, V: 0.5 * (P.S - L.S) * (P.A + L.A), W: 0.5 * (P.A - L.A) * (P.S + L.S) };
}

function splitOfGroups(P: GroupSummary, L: GroupSummary): Split | null {
  return P.Q === null || P.S === null || P.A === null || L.Q === null || L.S === null || L.A === null
    ? null
    : splitOf({ Q: P.Q, S: P.S, A: P.A }, { Q: L.Q, S: L.S, A: L.A });
}

// ---------------------------------------------------------------------------------------------
// Item 4: readings.

export interface Reading {
  readonly label: string;
  readonly rule: "not read" | "i" | "ii" | "iii" | "iv" | "v" | "vi";
  /** Readings (iii), (v) and (vi) are calls. */
  readonly call: boolean;
}

export const VAPOR = "vapor term dominates";
export const CONDUCTANCE = "conductance term dominates";

/** The first rule that applies decides; "not read (check n)" comes before rule (i). */
export function readingOf(input: {
  readonly notRead: readonly number[];
  readonly hasSnapshot: boolean;
  readonly gap: number | null;
  readonly P: GroupSummary | null;
  readonly L: GroupSummary | null;
}): Reading {
  if (input.notRead.length > 0) return { label: `not read (check ${input.notRead.join(", ")})`, rule: "not read", call: false };
  if (!input.hasSnapshot || input.gap === null || input.P === null || input.L === null) return { label: "not available", rule: "i", call: false };
  if (input.gap <= 1) return { label: "no lagging ring", rule: "ii", call: false };
  const closed = [input.P.open === 0 ? "P" : null, input.L.open === 0 ? "L" : null].filter((name) => name !== null);
  if (closed.length > 0) return { label: `closed by rule: ${closed.join(", ")}`, rule: "iii", call: true };
  if ((input.P.S as number) <= 0 || (input.L.S as number) <= 0) return { label: "no vapor at open cells", rule: "iv", call: false };
  const split = splitOfGroups(input.P, input.L) as Split;
  if (split.D <= 0) return { label: "open tip side not ahead", rule: "v", call: true };
  if (3 * split.V >= 2 * split.D) return { label: VAPOR, rule: "vi", call: true };
  if (3 * split.V <= split.D) return { label: CONDUCTANCE, rule: "vi", call: true };
  return { label: "mixed", rule: "vi", call: true };
}

// ---------------------------------------------------------------------------------------------
// One row: every snapshot through checks 2 to 4 and controls A to C.

export interface Oct18Measure {
  readonly tip: number;
  readonly core: number;
  readonly prismCount: number;
  readonly centralPrismCount: number;
  readonly centralPrism: Readonly<Record<(typeof OCT18_MEANS)[number], number>> | null;
}

export const OCT18_MEANS = ["sigmaBoundary", "sigmaOpp", "alphaHKBoundary", "alphaHKSigmaBoundary", "fill"] as const;

/** October 18's spatial() quantities (read-spatial.mjs lines 20-29 and 70-72) on plane `planeK`. */
export function october18Measure(cells: readonly SnapshotCell[], planeK: number, state: PlaneState): Oct18Measure {
  const central = cells.filter((cell) => cell.coords[2] === planeK && cell.facet === "prism");
  const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length;
  return {
    tip: state.tip,
    core: state.core,
    prismCount: cells.filter((cell) => cell.facet === "prism").length,
    centralPrismCount: central.length,
    centralPrism: central.length === 0 ? null : {
      sigmaBoundary: mean(central.map((cell) => cell.sigmaBoundary)),
      sigmaOpp: mean(central.map((cell) => cell.sigmaOpp)),
      alphaHKBoundary: mean(central.map((cell) => cell.alphaHKBoundary)),
      alphaHKSigmaBoundary: mean(central.map((cell) => cell.alphaHKBoundary * cell.sigmaBoundary)),
      fill: mean(central.map((cell) => cell.fill)),
    },
  };
}

export interface SnapshotAnalysis {
  readonly path: string;
  readonly triggerExtent: number;
  readonly completedCycles: number;
  readonly simTimeSeconds: number;
  readonly tip: number;
  readonly core: number;
  readonly gap: number;
  readonly check2: CheckOutcome;
  readonly check3: CheckOutcome;
  readonly check4: CheckOutcome & { readonly maxLawDifference: number | null };
  readonly controlA: ControlOutcome;
  readonly controlB: ControlOutcome;
  /** Control C's law clause under the control's constants (prism-enabled rows only). */
  readonly controlCLaw: CheckOutcome | null;
  readonly prismPositive: boolean;
  readonly prediction: { readonly deltaTimeSeconds: number; readonly kinetic: number; readonly hole: number };
  readonly P: GroupSummary;
  readonly L: GroupSummary;
  readonly beyond: { readonly cells: number; readonly open: number; readonly ruleZero: number };
  readonly inside: number;
  readonly split: Split | null;
  readonly cellsP: readonly GroupCell[];
  readonly cellsL: readonly GroupCell[];
  readonly october18: { readonly plane: Oct18Measure; readonly planePlus: Oct18Measure };
}

export interface RowInput {
  readonly subject: RowSubject;
  readonly result: RowResult;
  readonly events: readonly CycleEvent[];
  /** In roster order. */
  readonly snapshots: readonly Snapshot[];
}

export interface RowAnalysis {
  readonly id: string;
  readonly arm: Arm;
  readonly seedRadius: number;
  readonly seedThickness: number;
  readonly dxUm: number;
  readonly states: readonly PlaneState[];
  readonly statesPlus: readonly PlaneState[];
  readonly snapshots: readonly SnapshotAnalysis[];
  /** Controls A and B run on each snapshot; their row outcome passes if either passes on any snapshot. */
  readonly controlA: RowControlSummary;
  readonly controlB: RowControlSummary;
  readonly controlC: { readonly outcome: ControlOutcome; readonly failingSnapshots: readonly string[] };
}

export interface RowControlSummary {
  readonly outcome: ControlOutcome;
  readonly passingSnapshots: readonly string[];
}

/**
 * A per-snapshot control's outcome for its row. Item 6: "A control that passes where it must fail
 * voids its check for those rows", so one snapshot where it passes voids the check for the row.
 */
export function rowControl(outcomes: readonly { readonly path: string; readonly outcome: ControlOutcome }[]): RowControlSummary {
  const passingSnapshots = outcomes.filter((entry) => entry.outcome === "passed").map((entry) => entry.path);
  const outcome: ControlOutcome = passingSnapshots.length > 0 ? "passed"
    : outcomes.some((entry) => entry.outcome === "failed") ? "failed" : "not applicable";
  return { outcome, passingSnapshots };
}

/** The row's control outcomes that can void checks 2, 3 and 4. */
export interface RowControls {
  readonly controlA: ControlOutcome;
  readonly controlB: ControlOutcome;
  readonly controlC: ControlOutcome;
}

export function rowControls(analysis: Pick<RowAnalysis, "controlA" | "controlB" | "controlC">): RowControls {
  return { controlA: analysis.controlA.outcome, controlB: analysis.controlB.outcome, controlC: analysis.controlC.outcome };
}

export function analyseSnapshot(
  subject: RowSubject,
  snapshot: Snapshot,
  seed: readonly number[],
  events: readonly CycleEvent[],
  states: readonly PlaneState[],
  statesPlus: readonly PlaneState[],
): SnapshotAnalysis {
  const dims = dimsOf(subject);
  const center = domainCenter(dims);
  const n = snapshot.record.completedCycles;
  if (!Number.isSafeInteger(n) || n < 0 || n >= states.length) throw new Error(`${subject.id} ${snapshot.record.path}: no rebuilt state ${n}`);
  const occupancy = occupancyThrough(dims, seed, events, n);
  const next = events[n];
  const check2 = check2Problems(dims, snapshot, occupancy, states[n], next);
  let controlA: ControlOutcome = "not applicable";
  if (n >= 1) {
    const before = check2Problems(dims, snapshot, occupancyThrough(dims, seed, events, n - 1), states[n - 1], next);
    controlA = before.length > 0 ? "failed" : "passed";
  }
  const masks = snapshot.cells.map((cell) => maskCount(dims, occupancy.cells, cell.index));
  const prediction = predictUpdate(snapshot.cells, snapshot.tempC, snapshot.dxUm, subject.cflFill);
  const check3 = check3Problems(prediction, next);
  const mutated = predictUpdate(scaledSigmaBoundary(snapshot.cells), snapshot.tempC, snapshot.dxUm, subject.cflFill);
  const controlB: ControlOutcome = timeStepAgrees(mutated, next) ? "passed" : "failed";
  const environment = { tempC: snapshot.tempC, dxUm: snapshot.dxUm, pressurePa: subject.pressurePa };
  const check4 = check4Problems(snapshot.cells, masks, environment, armConstants(snapshot.tempC, subject.arm));
  const control = controlCArm(subject.arm);
  const controlCLaw = control === null ? null : outcomeOf(lawProblems(snapshot.cells, armConstants(snapshot.tempC, control)).problems);
  const state = states[n];
  const groups = planeGroups(dims, snapshot.cells, masks, prediction, state.tip, state.core);
  const P = summariseGroup(groups.P);
  const L = summariseGroup(groups.L);
  const beyond = summariseGroup(groups.beyond);
  return {
    path: snapshot.record.path,
    triggerExtent: snapshot.record.triggerExtent,
    completedCycles: n,
    simTimeSeconds: snapshot.record.simTimeSeconds,
    tip: state.tip,
    core: state.core,
    gap: state.gap,
    check2: outcomeOf(check2),
    check3: outcomeOf(check3),
    check4: { ...outcomeOf(check4.problems), maxLawDifference: check4.maxLawDifference },
    controlA,
    controlB,
    controlCLaw,
    prismPositive: snapshot.cells.some((cell) => cell.facet === "prism" && cell.sigmaBoundary > 0),
    prediction: { deltaTimeSeconds: prediction.deltaTimeSeconds, kinetic: prediction.kinetic.length, hole: prediction.hole.length },
    P,
    L,
    beyond: { cells: beyond.cells, open: beyond.open, ruleZero: beyond.ruleZero },
    inside: groups.inside.length,
    split: splitOfGroups(P, L),
    cellsP: groups.P,
    cellsL: groups.L,
    october18: {
      plane: october18Measure(snapshot.cells, center[2], state),
      planePlus: october18Measure(snapshot.cells, center[2] + 1, statesPlus[n]),
    },
  };
}

export function analyseRow(input: RowInput): RowAnalysis {
  const { subject } = input;
  const dims = dimsOf(subject);
  const center = domainCenter(dims);
  const states = rebuildPlane(subject, input.events, input.result, center[2]);
  const statesPlus = rebuildPlane(subject, input.events, input.result, center[2] + 1);
  const seed = hexSeedSites(dims, subject.seedRadius, subject.seedThickness);
  const snapshots = input.snapshots.map((snapshot) => analyseSnapshot(subject, snapshot, seed, input.events, states, statesPlus));
  const failing = snapshots.filter((entry) => entry.controlCLaw !== null && !entry.controlCLaw.passed).map((entry) => entry.path);
  const outcome: ControlOutcome = controlCArm(subject.arm) === null ? "not applicable"
    : !snapshots.some((entry) => entry.prismPositive) ? "void"
    : failing.length > 0 ? "failed" : "passed";
  return {
    id: subject.id, arm: subject.arm, seedRadius: subject.seedRadius, seedThickness: subject.seedThickness, dxUm: subject.dxUm,
    states, statesPlus, snapshots,
    controlA: rowControl(snapshots.map((entry) => ({ path: entry.path, outcome: entry.controlA }))),
    controlB: rowControl(snapshots.map((entry) => ({ path: entry.path, outcome: entry.controlB }))),
    controlC: { outcome, failingSnapshots: failing },
  };
}

/** Checks 2, 3 and 4 a snapshot fails, or whose control passed where it must fail on its row (item 6). */
export function snapshotNotRead(snapshot: Pick<SnapshotAnalysis, "check2" | "check3" | "check4">, controls: RowControls): number[] {
  const checks: number[] = [];
  if (!snapshot.check2.passed || controls.controlA === "passed") checks.push(2);
  if (!snapshot.check3.passed || controls.controlB === "passed") checks.push(3);
  if (!snapshot.check4.passed || controls.controlC === "passed") checks.push(4);
  return checks;
}

// ---------------------------------------------------------------------------------------------
// Check 5: C1's and October 18's published values (readout.mjs lines 45 and 51-63).

export interface C1Summary {
  readonly cohorts: readonly {
    readonly name: string;
    readonly rowIds: readonly string[];
    readonly TcommonSeconds: number;
    readonly stages: readonly {
      readonly coarseTip: number;
      readonly available: boolean;
      readonly DtipSeconds?: number;
      readonly samples?: readonly { readonly fractionOfDtip: number; readonly rows: readonly { readonly id: string; readonly gapCells: number; readonly cycle: number }[] }[];
      readonly missing?: readonly { readonly id: string; readonly entryCycle: number }[];
    }[];
    readonly commonAgeSamples: readonly {
      readonly fractionOfTcommon: number;
      readonly rows: readonly { readonly id: string; readonly tipUm: number; readonly gapUm: number }[];
    }[];
  }[];
}

export interface Oct18Profile {
  readonly id: string;
  readonly snapshotSummaries: readonly {
    readonly record: { readonly path: string };
    readonly tip: number;
    readonly core: number;
    readonly prismCount: number;
    readonly centralPrismCount: number;
    readonly centralPrism: null | Readonly<Record<(typeof OCT18_MEANS)[number], { readonly mean: number }>>;
  }[];
}

export interface ReproductionRow {
  readonly id: string;
  readonly representation: Representation;
  readonly seedRadius: number;
  readonly states: readonly PlaneState[];
  /** Coarse rows: each snapshot's October 18 quantities; null for fine rows. */
  readonly october18: readonly { readonly path: string; readonly measure: Oct18Measure }[] | null;
}

export const C1_COHORTS = Object.freeze([
  { name: "coarse-plus-fine-thin", excludes: "fine-thick" },
  { name: "coarse-plus-fine-thick", excludes: "fine-thin" },
  { name: "cross-thickness-union", excludes: null },
] as const);
export const C1_STAGE_FRACTIONS = Object.freeze([0, 0.25, 0.5, 0.75]);
export const C1_COMMON_AGE_FRACTIONS = Object.freeze([0, 0.25, 0.5, 0.75, 1]);

export interface Plateau {
  readonly entry: PlaneState | null;
  readonly exit: PlaneState | null;
  readonly durationSeconds: number | null;
  readonly available: boolean;
}

/** The first exact-tip plateau and its observed exit (readout.mjs line 53). */
export function plateauOf(states: readonly PlaneState[], tip: number): Plateau {
  const index = states.findIndex((state) => state.tip === tip);
  const entry = index < 0 ? null : states[index];
  const exit = entry === null ? null : states.slice(index + 1).find((state) => state.tip > tip) ?? null;
  const durationSeconds = entry !== null && exit !== null ? exit.simTimeSeconds - entry.simTimeSeconds : null;
  return { entry, exit, durationSeconds, available: durationSeconds !== null && durationSeconds > 0 };
}

/** The at-or-before state (readout.mjs line 45). */
export function bracketIndex(states: readonly PlaneState[], time: number): number {
  if (!(time >= 0 && time <= states[states.length - 1].simTimeSeconds)) throw new Error(`uncovered age ${time}`);
  let index = 0;
  while (index + 1 < states.length && states[index + 1].simTimeSeconds <= time) index++;
  return index;
}

export interface CohortRecord {
  readonly name: string;
  readonly TcommonSeconds: { readonly rebuilt: number; readonly published: number | null };
  readonly stages: readonly {
    readonly coarseTip: number;
    readonly available: { readonly rebuilt: boolean; readonly published: boolean | null };
    readonly DtipSeconds: { readonly rebuilt: number | null; readonly published: number | null };
  }[];
}

function relativeClose(value: number, published: number, tolerance: number): boolean {
  return Math.abs(value - published) <= tolerance * Math.abs(published);
}

/** Check 5's comparisons, attributed by row; a cohort-level difference counts against every row of the cohort. */
export function reproductionProblems(
  rows: readonly ReproductionRow[],
  summary: C1Summary,
  october18: readonly Oct18Profile[],
): { readonly byRow: Readonly<Record<string, string[]>>; readonly cohorts: readonly CohortRecord[] } {
  const byRow: Record<string, string[]> = Object.fromEntries(rows.map((row) => [row.id, []]));
  const charge = (ids: readonly string[], problem: string): void => {
    for (const id of ids) (byRow[id] ??= []).push(problem);
  };
  for (const row of rows) {
    const zero = row.states[0];
    if (zero.tip !== row.seedRadius || zero.core !== row.seedRadius) {
      charge([row.id], `state 0 tip ${zero.tip}, core ${zero.core}, not the seed radius ${row.seedRadius}`);
    }
  }
  const cohorts = C1_COHORTS.map((definition): CohortRecord => {
    const selected = rows.filter((row) => row.representation !== definition.excludes);
    const ids = selected.map((row) => row.id);
    const published = summary.cohorts.find((cohort) => cohort.name === definition.name);
    if (published === undefined || published.rowIds.join(",") !== ids.join(",")) {
      charge([...new Set([...ids, ...(published?.rowIds ?? [])])], `${definition.name}: cohort rows differ from C1's`);
    }
    const stages = [8, 9].map((coarseTip) => {
      const plateaus = selected.map((row) => ({ row, plateau: plateauOf(row.states, coarseTip * (row.representation === "coarse" ? 1 : 2)) }));
      const available = plateaus.every((entry) => entry.plateau.available);
      const Dtip = available ? Math.min(...plateaus.map((entry) => entry.plateau.durationSeconds as number)) : null;
      const stage = published?.stages.find((entry) => entry.coarseTip === coarseTip);
      const label = `${definition.name} tip ${coarseTip}`;
      if (stage === undefined || stage.available !== available) {
        charge(ids, `${label}: availability ${available}, C1 ${String(stage?.available)}`);
      } else if (available && Dtip !== null) {
        for (const fraction of C1_STAGE_FRACTIONS) {
          const sample = stage.samples?.find((entry) => entry.fractionOfDtip === fraction);
          for (const { row, plateau } of plateaus) {
            const state = row.states[bracketIndex(row.states, (plateau.entry as PlaneState).simTimeSeconds + fraction * Dtip)];
            const publishedRow = sample?.rows.find((entry) => entry.id === row.id);
            if (publishedRow?.cycle !== state.cycle || publishedRow?.gapCells !== state.gap) {
              charge([row.id], `${label} fraction ${fraction}: cycle ${state.cycle}, gap ${state.gap}; C1 ${String(publishedRow?.cycle)}, ${String(publishedRow?.gapCells)}`);
            }
          }
        }
      } else {
        for (const witness of stage.missing ?? []) {
          const entry = plateaus.find((candidate) => candidate.row.id === witness.id);
          if (entry?.plateau.entry?.cycle !== witness.entryCycle) {
            charge([witness.id], `${label} missing witness: entry cycle ${String(entry?.plateau.entry?.cycle)}, C1 ${witness.entryCycle}`);
          }
        }
      }
      return { coarseTip, available: { rebuilt: available, published: stage?.available ?? null }, DtipSeconds: { rebuilt: Dtip, published: stage?.DtipSeconds ?? null } };
    });
    const Tcommon = Math.min(...selected.map((row) => row.states[row.states.length - 1].simTimeSeconds));
    for (const fraction of C1_COMMON_AGE_FRACTIONS) {
      const sample = published?.commonAgeSamples.find((entry) => entry.fractionOfTcommon === fraction);
      for (const row of selected) {
        const state = row.states[bracketIndex(row.states, fraction * Tcommon)];
        const publishedRow = sample?.rows.find((entry) => entry.id === row.id);
        if (publishedRow?.tipUm !== state.tipUm || publishedRow?.gapUm !== state.gapUm) {
          charge([row.id], `${definition.name} common age ${fraction}: tip ${state.tipUm} um, gap ${state.gapUm} um; C1 ${String(publishedRow?.tipUm)}, ${String(publishedRow?.gapUm)}`);
        }
      }
    }
    return { name: definition.name, TcommonSeconds: { rebuilt: Tcommon, published: published?.TcommonSeconds ?? null }, stages };
  });
  for (const row of rows) {
    if (row.october18 === null) continue;
    const profile = october18.find((entry) => entry.id === row.id);
    for (const { path, measure } of row.october18) {
      const publishedEntry = profile?.snapshotSummaries.find((entry) => entry.record.path === path);
      if (publishedEntry === undefined) {
        charge([row.id], `October 18 has no ${path}`);
        continue;
      }
      for (const key of ["tip", "core", "prismCount", "centralPrismCount"] as const) {
        if (measure[key] !== publishedEntry[key]) charge([row.id], `${path} ${key} ${measure[key]}, October 18 ${publishedEntry[key]}`);
      }
      if ((measure.centralPrism === null) !== (publishedEntry.centralPrism === null)) {
        charge([row.id], `${path} central prism statistics present ${measure.centralPrism !== null}, October 18 ${publishedEntry.centralPrism !== null}`);
      } else if (measure.centralPrism !== null && publishedEntry.centralPrism !== null) {
        for (const key of OCT18_MEANS) {
          const publishedMean = publishedEntry.centralPrism[key].mean;
          if (!relativeClose(measure.centralPrism[key], publishedMean, TOLERANCES.publishedMeanRelative)) {
            charge([row.id], `${path} central prism mean ${key} ${measure.centralPrism[key]}, October 18 ${publishedMean}`);
          }
        }
      }
    }
  }
  return { byRow, cohorts };
}

// ---------------------------------------------------------------------------------------------
// Stage readings, G6's reading and the forecasts.

export interface StageReading {
  readonly rowId: string;
  readonly representation: Representation;
  readonly arm: Arm;
  readonly stageTip: number;
  readonly stageTipUm: number;
  readonly entry: { readonly cycle: number; readonly simTimeSeconds: number } | null;
  readonly snapshot: string | null;
  readonly completedCycles: number | null;
  readonly elapsedSeconds: number | null;
  readonly tip: number | null;
  readonly core: number | null;
  readonly gap: number | null;
  readonly P: GroupSummary | null;
  readonly L: GroupSummary | null;
  readonly split: Split | null;
  readonly reading: Reading;
  readonly laterSnapshotsAtTip: readonly { readonly path: string; readonly completedCycles: number; readonly elapsedSeconds: number | null; readonly gap: number }[];
  readonly cells: { readonly P: readonly GroupCell[]; readonly L: readonly GroupCell[] } | null;
}

export function stageReading(
  row: RegisteredRow,
  analysis: RowAnalysis,
  rowNotRead: readonly number[],
  stageTip: number,
): StageReading {
  const entry = analysis.states.find((state) => state.tip === stageTip) ?? null;
  const atTip = analysis.snapshots.filter((snapshot) => snapshot.tip === stageTip);
  const stage = atTip.length > 0 ? atTip[0] : null;
  const elapsed = (simTimeSeconds: number): number | null => (entry === null ? null : simTimeSeconds - entry.simTimeSeconds);
  const notRead = [...new Set([...rowNotRead, ...(stage === null ? [] : snapshotNotRead(stage, rowControls(analysis)))])].sort((a, b) => a - b);
  return {
    rowId: row.id,
    representation: row.representation,
    arm: row.arm,
    stageTip,
    stageTipUm: stageTip * row.dxUm,
    entry: entry === null ? null : { cycle: entry.cycle, simTimeSeconds: entry.simTimeSeconds },
    snapshot: stage?.path ?? null,
    completedCycles: stage?.completedCycles ?? null,
    elapsedSeconds: stage === null ? null : elapsed(stage.simTimeSeconds),
    tip: stage?.tip ?? null,
    core: stage?.core ?? null,
    gap: stage?.gap ?? null,
    P: stage?.P ?? null,
    L: stage?.L ?? null,
    split: stage?.split ?? null,
    reading: readingOf({ notRead, hasSnapshot: stage !== null, gap: stage?.gap ?? null, P: stage?.P ?? null, L: stage?.L ?? null }),
    laterSnapshotsAtTip: atTip.slice(1).map((snapshot) => ({
      path: snapshot.path, completedCycles: snapshot.completedCycles, elapsedSeconds: elapsed(snapshot.simTimeSeconds), gap: snapshot.gap,
    })),
    cells: stage === null ? null : { P: stage.cellsP, L: stage.cellsL },
  };
}

function prismEnabled(arm: Arm): boolean {
  return arm === "prism-only" || arm === "both";
}

function ruleZeroBeside(stage: StageReading): Record<string, number | null> {
  return {
    P: stage.P?.ruleZero ?? null, PShare: stage.P?.ruleZeroShare ?? null,
    L: stage.L?.ruleZero ?? null, LShare: stage.L?.ruleZeroShare ?? null,
  };
}

export interface G6Reading {
  readonly label: string;
  readonly calls: readonly { readonly rowId: string; readonly stageTip: number; readonly elapsedSeconds: number | null; readonly reading: string; readonly ruleZero: Record<string, number | null> }[];
  readonly callCount: number;
  readonly callsOutOfEleven: string;
  readonly prismEnabledPositions: number;
  readonly notRead: readonly { readonly rowId: string; readonly stageTip: number; readonly reading: string }[];
  readonly controls: readonly { readonly rowId: string; readonly stageTip: number; readonly elapsedSeconds: number | null; readonly reading: string; readonly ruleZero: Record<string, number | null> }[];
}

/** Item 4: one call if every call is the same, "not available" with none, else row- or stage-dependent. */
export function g6Reading(stages: readonly StageReading[]): G6Reading {
  const enabled = stages.filter((stage) => prismEnabled(stage.arm));
  const calls = enabled.filter((stage) => stage.reading.call);
  const labels = [...new Set(calls.map((stage) => stage.reading.label))];
  return {
    label: calls.length === 0 ? "not available" : labels.length === 1 ? labels[0] : "row- or stage-dependent",
    calls: calls.map((stage) => ({ rowId: stage.rowId, stageTip: stage.stageTip, elapsedSeconds: stage.elapsedSeconds, reading: stage.reading.label, ruleZero: ruleZeroBeside(stage) })),
    callCount: calls.length,
    callsOutOfEleven: `${calls.length} of 11`,
    prismEnabledPositions: enabled.length,
    notRead: stages.filter((stage) => stage.reading.rule === "not read").map((stage) => ({ rowId: stage.rowId, stageTip: stage.stageTip, reading: stage.reading.label })),
    controls: stages.filter((stage) => !prismEnabled(stage.arm)).map((stage) => ({
      rowId: stage.rowId, stageTip: stage.stageTip, elapsedSeconds: stage.elapsedSeconds, reading: stage.reading.label, ruleZero: ruleZeroBeside(stage),
    })),
  };
}

export interface ForecastMark {
  readonly id: string;
  readonly forecast: string;
  readonly confidence: string;
  readonly status: "hit" | "miss" | "not tested";
  readonly clauses: number;
  readonly clausesHeld: number | null;
  readonly note: string;
  readonly positions: readonly {
    readonly rowId: string;
    readonly stageTip: number;
    readonly namedSnapshot: string | null;
    readonly snapshot: string | null;
    /** Whether the stage snapshot is the one the forecast names; null where it names none. */
    readonly namedIsStage: boolean | null;
    readonly reading: string;
  }[];
}

const H1_PRISM = ["gd21-hil-c1-h1-prism-only", "gd21-hil-c1-h1-both"];
const H1_NAMED = [{ stageTip: 16, named: snapshotFile(33) }, { stageTip: 18, named: snapshotFile(37) }];

/** Item 5: every clause on every named snapshot, or not tested. Values unrounded. */
export function markForecasts(stages: readonly StageReading[]): ForecastMark[] {
  const at = (rowId: string, stageTip: number): StageReading => {
    const stage = stages.find((entry) => entry.rowId === rowId && entry.stageTip === stageTip);
    if (stage === undefined) throw new Error(`no stage reading for ${rowId} at tip ${stageTip}`);
    return stage;
  };
  const four = H1_PRISM.flatMap((rowId) => H1_NAMED.map(({ stageTip, named }) => ({ stage: at(rowId, stageTip), named })));
  const noOpenCell = (stage: StageReading): boolean => stage.P === null || stage.L === null || stage.P.open === 0 || stage.L.open === 0;
  const mark = (
    id: string,
    forecast: string,
    confidence: string,
    named: readonly { readonly stage: StageReading; readonly named: string | null }[],
    clauses: readonly boolean[],
    untested: (stage: StageReading, name: string | null) => string | null,
  ): ForecastMark => {
    const reasons = named.map(({ stage, named: name }) => untested(stage, name)).filter((reason) => reason !== null);
    const held = clauses.filter(Boolean).length;
    const status = reasons.length > 0 ? "not tested" : held === clauses.length ? "hit" : "miss";
    return {
      id, forecast, confidence, status, clauses: clauses.length, clausesHeld: status === "not tested" ? null : held,
      note: status === "not tested" ? reasons.join("; ") : `${held} of ${clauses.length} clauses hold`,
      positions: named.map(({ stage, named: name }) => ({
        rowId: stage.rowId, stageTip: stage.stageTip, namedSnapshot: name, snapshot: stage.snapshot,
        namedIsStage: name === null ? null : stage.snapshot === name, reading: stage.reading.label,
      })),
    };
  };
  const notReadOrUnavailable = (stage: StageReading): string | null =>
    stage.reading.rule === "not read" || stage.reading.rule === "i" ? `${stage.rowId} tip ${stage.stageTip} reads ${stage.reading.label}` : null;
  // F64 to F66 name e33 and e37 as the tip-16 and tip-18 stage snapshots (item 5); if the rebuild
  // puts another snapshot there, the named snapshot is not the stage's and the forecast is untested.
  const namedElsewhere = (stage: StageReading, name: string | null): string | null =>
    name !== null && stage.snapshot !== null && stage.snapshot !== name
      ? `${stage.rowId} tip ${stage.stageTip}: the stage snapshot is ${stage.snapshot}, not the named ${name}` : null;
  const atNamed = (stage: StageReading, name: string | null): string | null => notReadOrUnavailable(stage) ?? namedElsewhere(stage, name);
  const orNoOpenCell = (stage: StageReading, name: string | null): string | null =>
    atNamed(stage, name) ?? (noOpenCell(stage) ? `${stage.rowId} tip ${stage.stageTip} has no open cell in P or L` : null);
  const h3Neither = at("gd21-hil-c1-h3-neither", 18);
  return [
    mark("F64", "At h1-prism-only's and h1-both's e33 (tip 16) and e37 (tip 18), S_P > S_L", "75%", four,
      four.map(({ stage }) => stage.P?.S != null && stage.L?.S != null && stage.P.S > stage.L.S), orNoOpenCell),
    mark("F65", "At those four snapshots the tip side's rule-zero share exceeds the lag's", "65%", four,
      four.map(({ stage }) => stage.P?.ruleZeroShare != null && stage.L?.ruleZeroShare != null && stage.P.ruleZeroShare > stage.L.ruleZeroShare),
      atNamed),
    mark("F66", `None of those four reads "${CONDUCTANCE}"`, "70%", four,
      four.map(({ stage }) => stage.reading.label !== CONDUCTANCE), orNoOpenCell),
    mark("F67", "h1-prism-only and h1-both read the same at each stage", "85%", four,
      H1_NAMED.map(({ stageTip }) => at(H1_PRISM[0], stageTip).reading.label === at(H1_PRISM[1], stageTip).reading.label),
      notReadOrUnavailable),
    mark("F68", "h3-neither reads \"not available\" or \"no lagging ring\" at tip 18", "90%", [{ stage: h3Neither, named: null }],
      [h3Neither.reading.label === "not available" || h3Neither.reading.label === "no lagging ring"],
      (stage) => (stage.reading.rule === "not read" ? `${stage.rowId} tip 18 reads ${stage.reading.label}` : null)),
  ];
}

// ---------------------------------------------------------------------------------------------
// The whole read and the table.

export interface RowPart {
  readonly id: string;
  readonly representation: Representation;
  readonly arm: Arm;
  readonly seedThickness: number;
  readonly stateZero: { readonly tip: number; readonly core: number };
  readonly check5: CheckOutcome;
  readonly controlA: RowControlSummary;
  readonly controlB: RowControlSummary;
  readonly controlC: { readonly outcome: ControlOutcome; readonly failingSnapshots: readonly string[] };
  /** Check 5 with this row alone on plane k + 1 and every other row on the central plane. */
  readonly controlD: { readonly outcome: ControlOutcome; readonly mustFail: boolean; readonly problems: CheckOutcome };
  readonly notRead: readonly number[];
  readonly snapshots: readonly (Omit<SnapshotAnalysis, "cellsP" | "cellsL" | "october18"> & { readonly notRead: readonly number[] })[];
}

/** Control D's cohort records for one row read alone on plane k + 1. */
export interface ControlDRecord {
  readonly rowId: string;
  readonly cohorts: readonly CohortRecord[];
}

export interface ReadParts {
  readonly rows: readonly RowPart[];
  readonly stages: readonly StageReading[];
  readonly g6: G6Reading;
  readonly forecasts: readonly ForecastMark[];
  readonly reproduction: { readonly check5: readonly CohortRecord[]; readonly controlD: readonly ControlDRecord[] };
}

/** Every row on the central plane, except the row `plusId` (if any), which is read on plane k + 1. */
function reproductionRows(analyses: readonly RowAnalysis[], plusId: string | null): ReproductionRow[] {
  return analyses.map((analysis) => {
    const row = ROWS.find((entry) => entry.id === analysis.id) as RegisteredRow;
    const plus = analysis.id === plusId;
    return {
      id: analysis.id,
      representation: row.representation,
      seedRadius: analysis.seedRadius,
      states: plus ? analysis.statesPlus : analysis.states,
      october18: row.representation !== "coarse" ? null : analysis.snapshots.map((snapshot) => ({
        path: snapshot.path, measure: plus ? snapshot.october18.planePlus : snapshot.october18.plane,
      })),
    };
  });
}

/** Check 5, control D, every stage reading, G6's reading and the forecasts from the twelve rows' analyses. */
export function readSavedField(analyses: readonly RowAnalysis[], summary: C1Summary, october18: readonly Oct18Profile[]): ReadParts {
  const present = ROWS.filter((row) => analyses.some((analysis) => analysis.id === row.id));
  const ordered = present.map((row) => analyses.find((analysis) => analysis.id === row.id) as RowAnalysis);
  const check5 = reproductionProblems(reproductionRows(ordered, null), summary, october18);
  // Control D one row at a time: a cohort-level difference is charged to every row of the cohort,
  // so with all twelve rows on plane k + 1 at once a thickness-3 row's reported outcome would be
  // set by the thickness-1 rows' planes. Read alone, each row's outcome is its own plane's.
  const controlD = ordered.map((analysis) => {
    const swapped = reproductionProblems(reproductionRows(ordered, analysis.id), summary, october18);
    return { rowId: analysis.id, problems: swapped.byRow[analysis.id] ?? [], cohorts: swapped.cohorts };
  });
  const rows: RowPart[] = [];
  const stages: StageReading[] = [];
  present.forEach((row, position) => {
    const analysis = ordered[position];
    const check = outcomeOf(check5.byRow[row.id] ?? []);
    const controlProblems = controlD[position].problems;
    const mustFail = row.seedThickness === 1;
    const controlOutcome: ControlOutcome = controlProblems.length > 0 ? "failed" : "passed";
    const notRead = !check.passed || (mustFail && controlOutcome === "passed") ? [5] : [];
    rows.push({
      id: row.id, representation: row.representation, arm: row.arm, seedThickness: row.seedThickness,
      stateZero: { tip: analysis.states[0].tip, core: analysis.states[0].core },
      check5: check,
      controlA: analysis.controlA,
      controlB: analysis.controlB,
      controlC: analysis.controlC,
      controlD: { outcome: controlOutcome, mustFail, problems: outcomeOf(controlProblems) },
      notRead,
      snapshots: analysis.snapshots.map(({ cellsP: _P, cellsL: _L, october18: _measures, ...rest }) => ({
        ...rest, notRead: snapshotNotRead(rest, rowControls(analysis)),
      })),
    });
    for (const stageTip of row.stageTips) stages.push(stageReading(row, analysis, notRead, stageTip));
  });
  return {
    rows, stages, g6: g6Reading(stages), forecasts: markForecasts(stages),
    reproduction: { check5: check5.cohorts, controlD: controlD.map(({ rowId, cohorts }) => ({ rowId, cohorts })) },
  };
}

/** Lessons B1 and B2: nothing registered may be missing when the table assembles. */
export function completenessProblems(parts: ReadParts): string[] {
  const problems: string[] = [];
  const outcomes: readonly unknown[] = ["failed", "passed", "void", "not applicable"];
  const isCheck = (value: unknown): boolean => typeof (value as CheckOutcome | undefined)?.passed === "boolean";
  for (const row of ROWS) {
    const part = parts.rows?.find((entry) => entry.id === row.id);
    if (part === undefined) {
      problems.push(`row ${row.id}`);
      continue;
    }
    if (!isCheck(part.check5)) problems.push(`${row.id} check 5`);
    if (!outcomes.includes(part.controlD?.outcome)) problems.push(`${row.id} control D`);
    if (!outcomes.includes(part.controlC?.outcome)) problems.push(`${row.id} control C`);
    if (!outcomes.includes(part.controlA?.outcome)) problems.push(`${row.id} control A`);
    if (!outcomes.includes(part.controlB?.outcome)) problems.push(`${row.id} control B`);
    if (!Array.isArray(part.notRead)) problems.push(`${row.id} row status`);
    row.snapshotExtents.forEach((extent, position) => {
      const snapshot = part.snapshots?.[position];
      const label = `${row.id} ${snapshotFile(extent)}`;
      if (snapshot?.path !== snapshotFile(extent)) {
        problems.push(`stage snapshot ${label}`);
        return;
      }
      for (const check of ["check2", "check3", "check4"] as const) if (!isCheck(snapshot[check])) problems.push(`${label} ${check}`);
      for (const control of ["controlA", "controlB"] as const) if (!outcomes.includes(snapshot[control])) problems.push(`${label} ${control}`);
      if (!Array.isArray(snapshot.notRead)) problems.push(`${label} status`);
    });
    for (const stageTip of row.stageTips) {
      const stage = parts.stages?.find((entry) => entry.rowId === row.id && entry.stageTip === stageTip);
      if (typeof stage?.reading?.label !== "string") problems.push(`${row.id} tip ${stageTip} reading`);
    }
  }
  if (typeof parts.g6?.label !== "string") problems.push("G6's reading");
  for (const id of ["F64", "F65", "F66", "F67", "F68"]) {
    if (!parts.forecasts?.some((mark) => mark.id === id && typeof mark.status === "string")) problems.push(`forecast ${id}`);
  }
  if (!Array.isArray(parts.reproduction?.check5) || !Array.isArray(parts.reproduction?.controlD)) problems.push("check 5 cohort records");
  return problems;
}

export function assembleTable(parts: ReadParts, inputsReceiptSha256: string): Record<string, unknown> {
  const missing = completenessProblems(parts);
  if (missing.length > 0) throw new Error(`the table refuses to assemble; missing: ${missing.join("; ")}`);
  return {
    schema: TABLE_SCHEMA,
    label: LEAD2_LABEL,
    protocol: "docs/plans/phase10-two-month-program-nov30.md, WP7 lead 2 protocol: saved-field read (registered 2026-12-05)",
    scopeSentence: SCOPE_SENTENCE,
    rule8Note: RULE8_NOTE,
    armNote: ARM_NOTE,
    inputsReceiptSha256,
    conventions: {
      groups: "Central plane k = center[2], hex radius max(|x|, |y|, |x+y|). P: T <= r <= T + 1; L: K + 1 <= r <= T - 1; r >= T + 2 reported, not read (the author's convention).",
      ruleZero: "Class [10], or an empty opposing mask rebuilt from occupancy; every other cell is open.",
      quantities: "q = alphaHKBoundary * sigmaBoundary per cell; over open cells Q = mean q, S = mean sigmaOpp, A = Q/S; D = Q_P - Q_L = V + W.",
      cuts: "vapor term dominates if 3V >= 2D; conductance term dominates if 3V <= D; mixed between (the author's convention).",
      means: "Cell means in snapshot cell order describe cells, not independent samples; no uncertainty is computed.",
      relativeTolerance: "|value - reference| <= tolerance * |reference|, the reference being the recorded or published value.",
      controlD: "Check 5 rerun once per row, that row alone on plane k = center[2] + 1 and every other row on the central plane; the row's outcome is check 5's charges to it, and reproduction.controlD holds each rerun's cohort records.",
      tolerances: TOLERANCES,
    },
    g6: { ...parts.g6, scopeSentence: SCOPE_SENTENCE, rule8Note: RULE8_NOTE, armNote: ARM_NOTE },
    forecasts: parts.forecasts,
    stages: parts.stages,
    rows: parts.rows,
    reproduction: parts.reproduction,
  };
}

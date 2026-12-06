// WP7 lead 2 saved-field read (docs/plans/phase10-two-month-program-nov30.md, item 7 *Test*): the
// harness's checks, controls, refusals, readings, G6 aggregation and forecast marks, on
// hand-built occupancies and snapshots and on one small real v6 run made here. No archived input
// is read: the restored collections are not staged when this runs.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  alphaHKFromPrepared,
  classifyFacet,
  domainCenter,
  hexSeedSites,
  idx,
  kineticLength,
  prepareAlphaHK,
  vKin,
  type Dims,
  type FacetClass,
} from "@vcc/core";
import { prepareFacetDipExperiment } from "@vcc/solver-cpu";
import { HIL_GROWTH_DYNAMICS_OCT21_ROWS } from "../src/hil-growth-dynamics-oct21-roster.ts";
import { HIL_LARGE_BATCH_OCT11_ROWS } from "../src/hil-large-batch-oct11-roster.ts";
import { phase6SigmaWaterFromTable } from "../src/phase6-protocol.ts";
import {
  POST_PHASE10_SMOKE_ROWS,
  runPostPhase10DiscoveryRow,
  type DiscoveryRow,
  type DiscoveryTerminalResult,
} from "../src/post-phase10-discovery.ts";
import * as inputs from "../../verification/lead2-saved-field/inputs.ts";
import * as read from "../../verification/lead2-saved-field/read.ts";

const REPOSITORY = resolve(import.meta.dirname, "../..");
const MAIN = join(REPOSITORY, "verification/lead2-saved-field/main.ts");
const sha256 = (bytes: string | Uint8Array): string => createHash("sha256").update(bytes).digest("hex");
const temporary: string[] = [];
function scratch(): string {
  const directory = mkdtempSync(join(tmpdir(), "vcc-lead2-"));
  temporary.push(directory);
  return directory;
}
afterAll(() => {
  for (const directory of temporary.splice(0)) rmSync(directory, { recursive: true, force: true });
});

// A small lattice for hand-built occupancies: hexPrism radius 11, centre (12, 12, 12).
const DIMS: Dims = { nx: 24, ny: 24, nz: 24 };
const CENTER = domainCenter(DIMS);
const site = (x: number, y: number, dz = 0): number => idx(DIMS, CENTER[0] + x, CENTER[1] + y, CENTER[2] + dz);
const radiusOf = (x: number, y: number): number => Math.max(Math.abs(x), Math.abs(y), Math.abs(x + y));
function ball(radius: number): number[] {
  const sites: number[] = [];
  for (let x = -radius; x <= radius; x++) for (let y = -radius; y <= radius; y++) if (radiusOf(x, y) <= radius) sites.push(site(x, y));
  return sites;
}
const IN_PLANE = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]] as const;

/** The test's own boundary rebuild, written from coordinates rather than neighborIndices. */
function boundaryOf(occupied: ReadonlySet<number>): { index: number; coords: number[]; nT: number; nZ: number; facet: FacetClass; mask: number }[] {
  const plane = DIMS.nx * DIMS.ny;
  const coords = (index: number): number[] => [index % DIMS.nx, Math.floor((index % plane) / DIMS.nx), Math.floor(index / plane)];
  const at = (i: number, j: number, k: number): number => k * plane + j * DIMS.nx + i;
  const offsets = [...IN_PLANE.map(([di, dj]) => [di, dj, 0]), [0, 0, 1], [0, 0, -1]];
  const cells = new Set<number>();
  for (const index of occupied) {
    const [i, j, k] = coords(index);
    for (const [di, dj, dk] of offsets) if (!occupied.has(at(i + di, j + dj, k + dk))) cells.add(at(i + di, j + dj, k + dk));
  }
  return [...cells].sort((a, b) => a - b).map((index) => {
    const [i, j, k] = coords(index);
    const filled = offsets.map(([di, dj, dk]) => occupied.has(at(i + di, j + dj, k + dk)));
    const nT = filled.slice(0, 6).filter(Boolean).length;
    const nZ = filled.slice(6).filter(Boolean).length;
    // Opposite directions are adjacent entries of `offsets`.
    const mask = offsets.filter((_, m) => filled[m] && !filled[m ^ 1]).length;
    return { index, coords: [i, j, k], nT, nZ, facet: classifyFacet(nT, nZ, "aggregate-hv-g1h1-v6"), mask };
  });
}

type Fields = Pick<read.SnapshotCell, "sigmaOpp" | "sigmaBoundary" | "alphaHKBoundary" | "fill">;
function snapshotCells(occupied: ReadonlySet<number>, fields: (cell: { radius: number; facet: FacetClass; mask: number; nT: number; nZ: number; k: number }) => Fields): read.SnapshotCell[] {
  return boundaryOf(occupied).map((cell) => ({
    index: cell.index, coords: cell.coords, neighborCounts: [cell.nT, cell.nZ], facet: cell.facet, robinGeometry: 1, fillGeometry: 1,
    ...fields({ radius: radiusOf(cell.coords[0] - CENTER[0], cell.coords[1] - CENTER[1]), facet: cell.facet, mask: cell.mask, nT: cell.nT, nZ: cell.nZ, k: cell.coords[2] }),
  }));
}
const occupancyOf = (sites: Iterable<number>): Uint8Array => {
  const cells = new Uint8Array(DIMS.nx * DIMS.ny * DIMS.nz);
  for (const index of sites) cells[index] = 1;
  return cells;
};
const NO_UPDATE: read.UpdatePrediction = { deltaTimeSeconds: 0, maxRate: 0, kinetic: [], hole: [] };

function groupsOf(occupied: ReadonlySet<number>, cells: readonly read.SnapshotCell[], tip: number, core: number): { P: read.GroupSummary; L: read.GroupSummary; groups: read.PlaneGroups } {
  const cellsOccupied = occupancyOf(occupied);
  const masks = cells.map((cell) => read.maskCount(DIMS, cellsOccupied, cell.index));
  const groups = read.planeGroups(DIMS, cells, masks, NO_UPDATE, tip, core);
  return { P: read.summariseGroup(groups.P), L: read.summariseGroup(groups.L), groups };
}

const enabled = (row: inputs.RegisteredRow): boolean => row.arm === "prism-only" || row.arm === "both";

// Synthetic states for the twelve registered rows, with C1's values written in closed form. State
// c lies at c seconds; its tip is f*max(2, floor(c/4)) cells (f = 1 coarse, 2 fine), so every tip
// after the seed's lasts four states; its gap is 0 at the seed's tip and 3 - (c mod 4) after it,
// falling within each plateau. The tip-8 and tip-9 stages (16 and 18 fine) enter at cycles 32 and
// 36 and last 4 s, so C1's samples at 0, 0.25, 0.5 and 0.75 Dtip are four different states with
// gaps 3, 2, 1 and 0. h3-basal-only stops at cycle 37, inside its tip-18 plateau, which leaves the
// thick and union tip-9 stages unavailable, as in C1.
const SHORT = "gd21-hil-c1-h3-basal-only";
const LAST_CYCLE = 44;
const SHORT_LAST_CYCLE = 37;
const tipCellsAt = (c: number): number => Math.max(2, Math.floor(c / 4));
const gapAt = (c: number): number => (tipCellsAt(c) === 2 ? 0 : 3 - (c % 4));
function syntheticStates(row: inputs.RegisteredRow): read.PlaneState[] {
  const factor = row.representation === "coarse" ? 1 : 2;
  return Array.from({ length: (row.id === SHORT ? SHORT_LAST_CYCLE : LAST_CYCLE) + 1 }, (_, c): read.PlaneState => {
    const tip = factor * tipCellsAt(c);
    const gap = gapAt(c);
    return { cycle: c, simTimeSeconds: c, extent: 0, attachedCount: 0, tip, core: tip - gap, gap, tipUm: tip * row.dxUm, gapUm: gap * row.dxUm };
  });
}
function syntheticRows(): read.ReproductionRow[] {
  return inputs.ROWS.map((row) => ({ id: row.id, representation: row.representation, seedRadius: row.seedRadius, states: syntheticStates(row), october18: null }));
}
function closedFormSummary(): read.C1Summary {
  const cohorts = read.C1_COHORTS.map((definition) => {
    const rows = inputs.ROWS.filter((row) => row.representation !== definition.excludes);
    const short = rows.some((row) => row.id === SHORT);
    const Tcommon = short ? SHORT_LAST_CYCLE : LAST_CYCLE;
    return {
      name: definition.name, rowIds: rows.map((row) => row.id), TcommonSeconds: Tcommon,
      stages: [8, 9].map((coarseTip) => (short && coarseTip === 9
        ? { coarseTip, available: false, missing: [{ id: SHORT, entryCycle: 4 * coarseTip }] }
        : { coarseTip, available: true, DtipSeconds: 4, samples: [0, 0.25, 0.5, 0.75].map((fractionOfDtip) => {
          const cycle = 4 * coarseTip + 4 * fractionOfDtip;
          return { fractionOfDtip, rows: rows.map((row) => ({ id: row.id, cycle, gapCells: gapAt(cycle) })) };
        }) })),
      commonAgeSamples: [0, 0.25, 0.5, 0.75, 1].map((fraction) => ({
        fractionOfTcommon: fraction,
        rows: rows.map((row) => {
          const c = Math.floor(fraction * Tcommon);
          const factor = row.representation === "coarse" ? 1 : 2;
          return { id: row.id, tipUm: factor * tipCellsAt(c) * row.dxUm, gapUm: gapAt(c) * row.dxUm };
        }),
      })),
    };
  });
  return { cohorts };
}

/** The twelve rows' analyses on the synthetic states, with no snapshot: every stage reads "not available" unless not read. */
function syntheticAnalyses(
  plus: (row: inputs.RegisteredRow, states: read.PlaneState[]) => read.PlaneState[],
): read.RowAnalysis[] {
  return inputs.ROWS.map((row) => ({
    id: row.id, arm: row.arm, seedRadius: row.seedRadius, seedThickness: row.seedThickness, dxUm: row.dxUm,
    states: syntheticStates(row), statesPlus: plus(row, syntheticStates(row)), snapshots: [],
    controlA: { outcome: "failed", passingSnapshots: [] }, controlB: { outcome: "failed", passingSnapshots: [] },
    controlC: { outcome: enabled(row) ? "failed" : "not applicable", failingSnapshots: [] },
  }));
}
/** A thickness-1 seed leaves plane k + 1 empty at state 0, which the rebuild gives as tip 0, core -1. */
const emptyAtZero = (row: inputs.RegisteredRow, states: read.PlaneState[]): read.PlaneState[] =>
  states.map((state, c) => (c === 0 ? { ...state, tip: 0, core: -1, gap: 1, tipUm: 0, gapUm: row.dxUm } : state));
const thinEmpty = (row: inputs.RegisteredRow, states: read.PlaneState[]): read.PlaneState[] =>
  (row.seedThickness === 1 ? emptyAtZero(row, states) : states);

describe("check 1: rows, members and the input refusals", () => {
  it("registers C1's twelve rows with their roster fields and 192 members", () => {
    const c1 = JSON.parse(readFileSync(join(REPOSITORY, "evidence/hil-results-review-2026-11-11/cold/inputs.json"), "utf8")) as {
      rows: { id: string; arm: string; producer: string; representation: string }[];
    };
    expect(inputs.ROWS.map((row) => [row.id, row.arm, row.producer, row.representation])).toEqual(
      c1.rows.map((row) => [row.id, row.arm, row.producer, row.representation]),
    );
    const roster = [...HIL_LARGE_BATCH_OCT11_ROWS, ...HIL_GROWTH_DYNAMICS_OCT21_ROWS].map((entry) => entry.row);
    for (const row of inputs.ROWS) {
      const registered = roster.find((entry) => entry.id === row.id) as DiscoveryRow;
      expect(registered, row.id).toBeDefined();
      expect([registered.dimsN, registered.dxUm, registered.seedRadius, registered.seedThickness, registered.targetExtent,
        registered.maxSteps, registered.tempC, registered.fraction, registered.cflFill, registered.paramSet, registered.experimentalFacetDips])
        .toEqual([row.dimsN, row.dxUm, row.seedRadius, row.seedThickness, row.targetExtent, row.maxSteps, -14.4, 0.1, 0.025, "M1", row.arm]);
      expect(registered.spatialSampleExtents).toEqual(row.snapshotExtents);
      expect(registered.experimentalHoleFilling).toBeUndefined();
    }
    const coarse = inputs.collectionMemberPaths("coarse");
    const fine = inputs.collectionMemberPaths("fine");
    expect(coarse.length + fine.length).toBe(192);
    expect(new Set([...coarse, ...fine]).size).toBe(192);
    expect(coarse).toContain("hil-large-batch-oct11/rows/oct11-hil-cold-step-t14p4-f0p1-cfl0p025-both/boundary-e27.json");
    expect(fine).toContain("hil-growth-dynamics-oct21/rows/gd21-hil-c1-h3-neither/boundary-e53.json");
    expect(fine).toContain("hil-growth-dynamics-oct21/rows/gd21-hil-c1-h1-prism-only/events.jsonl");
  });

  it("takes the archive and member-index digests from the owner manifests", () => {
    const manifests = [
      ["coarse", "docs/nas-assets/manifests/hil-exploration-results/2026-10-21.json"],
      ["fine", "docs/nas-assets/manifests/hil-growth-dynamics/2026-10-21-v1.json"],
    ] as const;
    for (const [key, path] of manifests) {
      const text = readFileSync(join(REPOSITORY, path), "utf8");
      const source = inputs.COLLECTIONS[key];
      for (const [suffix, digest] of [["-archive.json", source.memberIndexSha256], ["-output.tar.gz", source.archiveSha256]]) {
        const entry = new RegExp(`"path": "[^"]*/${source.label}${suffix.replace(".", "\\.")}",\\s*"bytes": \\d+,\\s*"sha256": "([0-9a-f]{64})"`).exec(text);
        expect(entry?.[1], `${key}${suffix}`).toBe(digest);
      }
    }
  });

  it("binds the 48 row files to the files C1 read", () => {
    const c1 = JSON.parse(readFileSync(join(REPOSITORY, "evidence/hil-results-review-2026-11-11/cold/inputs.json"), "utf8")) as { inputs: inputs.DigestedFile[] };
    expect(c1.inputs).toHaveLength(48);
    const members = c1.inputs.map((entry) => {
      const [id, file] = inputs.rowFileKey(entry.path).split("/");
      return { path: inputs.memberPath(inputs.registeredRow(id), file), bytes: entry.bytes, sha256: entry.sha256 };
    });
    expect(inputs.c1InputProblems(c1.inputs, members)).toEqual([]);
    const altered = members.map((entry, position) => (position === 5 ? { ...entry, sha256: "0".repeat(64) } : entry));
    expect(inputs.c1InputProblems(c1.inputs, altered)).toHaveLength(1);
    expect(inputs.c1InputProblems(c1.inputs, members.slice(1))).toHaveLength(1);
  });

  it("refuses an index with one altered digest (control)", () => {
    const source = inputs.COLLECTIONS.coarse;
    const paths = inputs.collectionMemberPaths("coarse");
    const content = (path: string): string => `bytes of ${path}`;
    const indexText = (alter: boolean): string => JSON.stringify({
      label: source.label, archive: `${source.label}-output.tar.gz`, archiveBytes: 1, archiveSha256: source.archiveSha256,
      inventory: { entries: paths.map((path, position) => ({
        path, kind: "file", bytes: content(path).length, sha256: alter && position === 7 ? "f".repeat(64) : sha256(content(path)),
      })) },
    });
    const run = (alter: boolean): inputs.InputsReceipt => {
      const text = indexText(alter);
      const index = inputs.parseMemberIndex(text, source.label);
      const problems = inputs.ownerDigestProblems(source, { archiveSha256: source.archiveSha256, memberIndexSha256: alter ? sha256(text) : source.memberIndexSha256 }, index);
      const members = paths.map((path) => {
        const entry = inputs.requireMember(index, path);
        const observed = { bytes: content(path).length, sha256: sha256(content(path)) };
        problems.push(...inputs.extractedProblems(entry, observed));
        return { path, ...observed, file: `coarse/${path}` };
      });
      const fine = inputs.collectionMemberPaths("fine").map((path) => ({ path, bytes: 1, sha256: "a".repeat(64), file: `fine/${path}` }));
      return inputs.inputsReceipt({
        tar: { path: "tar", version: inputs.REQUIRED_TAR_VERSION },
        collections: [
          { key: "coarse", collection: source.collection, label: source.label, archive: index.archive, archiveBytes: 1, archiveSha256: source.archiveSha256, memberIndexSha256: sha256(text), members },
          { key: "fine", collection: inputs.COLLECTIONS.fine.collection, label: "hil-gd21-campaign", archive: "x", archiveBytes: 1, archiveSha256: "x", memberIndexSha256: "x", members: fine },
        ],
        c1Problems: [], problems, command: "test",
      });
    };
    expect(inputs.requirePassedReceipt(run(false)).passed).toBe(true);
    const refused = run(true);
    expect(refused.passed).toBe(false);
    expect(refused.problems.join("\n")).toContain(`${paths[7]}: SHA-256`);
    expect(refused.problems.join("\n")).toContain("member index SHA-256");
    expect(() => inputs.requirePassedReceipt(refused)).toThrow(/check 1 failed; the read stops/);
    expect(() => inputs.requireMember(inputs.parseMemberIndex(indexText(false), source.label), "hil-large-batch-oct11/rows/x/spec.json")).toThrow(/has no/);
  });

  it("refuses a result missing one snapshot (control) and checks the spec and snapshot identity", () => {
    const row = inputs.registeredRow("gd21-hil-c1-h1-both");
    const records = row.snapshotExtents.map((extent) => ({ path: inputs.snapshotFile(extent), triggerExtent: extent, actualExtent: extent, completedCycles: extent, simTimeSeconds: extent }));
    const result = { gitHead: row.producer, node: "v24.13.1", spatialSnapshots: records };
    expect(inputs.resultProblems(row, result)).toEqual([]);
    const missing = { ...result, spatialSnapshots: records.filter((record) => record.path !== "boundary-e33.json") };
    expect(inputs.resultProblems(row, missing).join()).toMatch(/not the twelve roster snapshots/);
    expect(() => inputs.requireNoProblems(inputs.resultProblems(row, missing), "check 1")).toThrow(/the read stops/);
    expect(inputs.resultProblems(row, { ...result, node: "v24.13.0" })).toHaveLength(1);

    const spec = {
      row: { id: row.id, tempC: -14.4, fraction: 0.1, cflFill: 0.025, pressurePa: 101325, paramSet: "M1", experimentalFacetDips: "both",
        dimsN: 126, dxUm: 0.175, seedRadius: 4, seedThickness: 1, targetExtent: 57, maxSteps: 100000, sigmaInfinity: 0.0123 },
      fixed: { surfacePolicy: "aggregate-hv-g1h1-v6" },
    };
    expect(inputs.specProblems(row, spec)).toEqual([]);
    expect(inputs.specProblems(row, { ...spec, row: { ...spec.row, experimentalHoleFilling: "disabled" } })).toHaveLength(1);
    expect(inputs.specProblems(row, { ...spec, fixed: { surfacePolicy: "aggregate-hv-g1h1-v5" } })).toHaveLength(1);
    expect(inputs.specProblems(row, { ...spec, row: { ...spec.row, cflFill: 0.05 } })).toHaveLength(1);
    expect(inputs.fixedProblems([{ id: "a", spec }, { id: "b", spec: { ...spec, fixed: { surfacePolicy: "x" } } }])).toHaveLength(1);

    const dims = { nx: 126, ny: 126, nz: 126 };
    const snapshot = {
      schema: "post-phase10-spatial-boundary-v1", rowId: row.id, timing: "after-converged-relaxation-before-surface-advance",
      experimentalFacetDips: "both", experimentId: "post-phase10-facet-isolation-v1", record: records[6], dims, center: [63, 63, 63],
      dxUm: 0.175, tempC: -14.4, sigmaInfinity: 0.0123, seedRadius: 4, seedThickness: 1, attachedCount: 1, cells: [],
    };
    expect(inputs.snapshotIdentityProblems(row, spec, records[6], snapshot)).toEqual([]);
    expect(inputs.snapshotIdentityProblems(row, spec, records[6], { ...snapshot, record: records[7] })).toHaveLength(1);
    expect(inputs.snapshotIdentityProblems(row, spec, records[6], { ...snapshot, experimentalFacetDips: "prism-only" })).toHaveLength(1);
  });
});

describe("item 2 and check 5: C1's definitions, its published values and control D", () => {
  it("rebuilds tip, core and gap from the seed and events, with C1's event assertions", () => {
    const subject: read.RowSubject = { id: "fixture", arm: "neither", dimsN: 24, dxUm: 0.35, seedRadius: 2, seedThickness: 1, tempC: -14.4, pressurePa: 101325, cflFill: 0.025 };
    const seed = hexSeedSites(DIMS, 2, 1);
    const added = [site(3, 0), site(4, 0), site(0, 0, 1)];
    const occupied = new Set(seed);
    const events = added.map((index, position): read.CycleEvent => {
      occupied.add(index);
      const coords = [...occupied].map((cell) => [cell % 24, Math.floor((cell % 576) / 24), Math.floor(cell / 576)]);
      const extent = Math.max(...[0, 1, 2].map((axis) => Math.max(...coords.map((c) => c[axis])) - Math.min(...coords.map((c) => c[axis])) + 1));
      return {
        rowId: "fixture", cycle: position + 1, experimentalFacetDips: "neither", attached: [{ index, coords: [index % 24, Math.floor((index % 576) / 24), Math.floor(index / 576)] }],
        attachedCount: occupied.size, extent, simTimeSeconds: position + 1, boundary: { count: 0 }, surface: { deltaTimeSeconds: 1, attachedNow: 1, holeFillCount: 0 },
      };
    });
    const result = { seedSites: 19, attachedCount: 22, extent: events[2].extent, simTimeSeconds: 3, cycles: 3 };
    const states = read.rebuildPlane(subject, events, result, CENTER[2]);
    expect(states.map((state) => [state.tip, state.core, state.gap])).toEqual([[2, 2, 0], [3, 2, 1], [4, 2, 2], [4, 2, 2]]);
    expect(states[2].tipUm).toBe(4 * 0.35);
    expect(states[2].gapUm).toBe(2 * 0.35);
    const plus = read.rebuildPlane(subject, events, result, CENTER[2] + 1);
    expect(plus.map((state) => [state.tip, state.core])).toEqual([[0, -1], [0, -1], [0, -1], [0, 0]]);
    expect(() => read.rebuildPlane(subject, [events[0], events[0]], result, CENTER[2])).toThrow(/cycle|twice/);
    expect(() => read.rebuildPlane(subject, events, { ...result, cycles: 4 }, CENTER[2])).toThrow(/3 events/);
    expect(() => read.rebuildPlane(subject, [{ ...events[0], extent: 9 }], result, CENTER[2])).toThrow(/extent/);
    const thick = { ...subject, seedThickness: 3 };
    const thickSeed = hexSeedSites(DIMS, 2, 3).length;
    const zero = read.rebuildPlane(thick, [], { seedSites: thickSeed, attachedCount: thickSeed, extent: 5, simTimeSeconds: 0, cycles: 0 }, CENTER[2] + 1);
    expect([zero[0].tip, zero[0].core]).toEqual([2, 2]);
  });

  it("reproduces C1's samples, common-age values and missing witness, and charges each difference to its row", () => {
    const rows = syntheticRows();
    const summary = closedFormSummary();
    const clean = read.reproductionProblems(rows, summary, []);
    expect(Object.values(clean.byRow).flat()).toEqual([]);
    expect(clean.cohorts.map((cohort) => cohort.stages.map((stage) => stage.available.rebuilt))).toEqual([[true, true], [true, false], [true, false]]);
    expect(clean.cohorts.map((cohort) => cohort.stages.map((stage) => stage.DtipSeconds.rebuilt))).toEqual([[4, 4], [4, null], [4, null]]);
    expect(clean.cohorts.map((cohort) => cohort.TcommonSeconds.rebuilt)).toEqual([LAST_CYCLE, SHORT_LAST_CYCLE, SHORT_LAST_CYCLE]);
    // The four Dtip fractions sample four different states of each plateau, so the clean pass above
    // holds only if each sample sits at its own fraction of Dtip after the row's entry.
    for (const cohort of summary.cohorts) {
      for (const stage of cohort.stages.filter((entry) => entry.available)) {
        expect(stage.samples?.map((sample) => [sample.rows[0].cycle, sample.rows[0].gapCells]))
          .toEqual([0, 1, 2, 3].map((step) => [4 * stage.coarseTip + step, 3 - step]));
      }
    }

    type Editable = { cohorts: { stages: { available: boolean; samples: { rows: { cycle: number; gapCells: number }[] }[]; missing: { entryCycle: number }[] }[];
      commonAgeSamples: { rows: { tipUm: number; gapUm: number }[] }[] }[] };
    const charged = (mutate: (copy: Editable) => void): string[] => {
      const copy = JSON.parse(JSON.stringify(summary)) as Editable;
      mutate(copy);
      const problems = read.reproductionProblems(rows, copy as unknown as read.C1Summary, []).byRow;
      return Object.keys(problems).filter((id) => problems[id].length > 0);
    };
    expect(charged((copy) => { copy.cohorts[0].stages[0].samples[2].rows[5].cycle = 7; })).toEqual([inputs.ROWS[5].id]);
    expect(charged((copy) => { copy.cohorts[0].stages[0].samples[1].rows[6].gapCells += 1; })).toEqual([inputs.ROWS[6].id]);
    expect(charged((copy) => { copy.cohorts[2].stages[1].missing[0].entryCycle = 4586; })).toEqual([SHORT]);
    expect(charged((copy) => { copy.cohorts[1].commonAgeSamples[3].rows[2].tipUm += 1e-15; })).toEqual([inputs.ROWS[2].id]);
    // Union cohort, half of Tcommon: cycle 18, gap 1 cell, so gapUm is 0.175 for h3-basal-only.
    expect(charged((copy) => { copy.cohorts[2].commonAgeSamples[2].rows[9].gapUm += 1e-15; })).toEqual([SHORT]);
    expect(charged((copy) => { copy.cohorts[0].stages[1].available = false; }))
      .toEqual(inputs.ROWS.filter((row) => row.representation !== "fine-thick").map((row) => row.id));
    // The state-0 clause reads the core as well as the tip.
    const coreOnly = rows.map((row, position) => (position === 0
      ? { ...row, states: row.states.map((state, c) => (c === 0 ? { ...state, core: state.core - 1 } : state)) }
      : row));
    expect(read.reproductionProblems(coreOnly, summary, []).byRow[rows[0].id]).toEqual(["state 0 tip 2, core 1, not the seed radius 2"]);
  });

  it("control D: the plane above the center fails a thickness-1 seed by the state-0 clause", () => {
    const rows = syntheticRows();
    const shifted = rows.map((row, position) => (position === 0
      ? { ...row, states: row.states.map((state, c) => (c === 0 ? { ...state, tip: 0, core: -1, gap: 1 } : state)) }
      : row));
    const problems = read.reproductionProblems(shifted, closedFormSummary(), []).byRow;
    expect(problems[rows[0].id].join()).toMatch(/state 0 tip 0, core -1/);
  });

  it("control D reads each row alone on plane k + 1, so a thickness-3 row's outcome is its own", () => {
    // The thickness-3 rows' plane k + 1 equals their central plane. Every coarse row's plane k + 1 is
    // empty at state 0 and also stays below tip 8, which changes all three cohorts' tip-8 availability.
    const capped = (row: inputs.RegisteredRow, states: read.PlaneState[]): read.PlaneState[] => states.map((state) => {
      const tip = Math.min(state.tip, 7);
      const core = Math.min(state.core, tip);
      return { ...state, tip, core, gap: tip - core, tipUm: tip * row.dxUm, gapUm: (tip - core) * row.dxUm };
    });
    const parts = read.readSavedField(
      syntheticAnalyses((row, states) => (row.representation === "coarse" ? capped(row, emptyAtZero(row, states)) : thinEmpty(row, states))),
      closedFormSummary(),
      [],
    );
    expect(parts.rows.map((row) => [row.id, row.check5.passed, row.controlD.outcome, row.controlD.mustFail, row.notRead])).toEqual(
      inputs.ROWS.map((row) => [row.id, true, row.seedThickness === 1 ? "failed" : "passed", row.seedThickness === 1, []]),
    );
    expect(parts.rows[0].controlD.problems.problems[0]).toBe("state 0 tip 0, core -1, not the seed radius 2");
    expect(parts.rows[8].controlD.problems.problemCount).toBe(0);
    // Each rerun's cohort records: the coarse row's loses tip 8 everywhere; a thick row's equal check 5's.
    expect(parts.reproduction.controlD.map((record) => record.rowId)).toEqual(inputs.ROWS.map((row) => row.id));
    expect(parts.reproduction.controlD[0].cohorts.map((cohort) => cohort.stages[0].available.rebuilt)).toEqual([false, false, false]);
    expect(parts.reproduction.controlD[8].cohorts).toEqual(parts.reproduction.check5);
    expect(parts.stages.every((stage) => stage.reading.label === "not available")).toBe(true);
  });

  it("a control D that passes on a thickness-1 row voids check 5 there; a thickness-3 row is never voided by it", () => {
    // Every row's plane k + 1 equal to its central plane: control D passes on all twelve.
    const passing = read.readSavedField(syntheticAnalyses((_, states) => states), closedFormSummary(), []);
    expect(passing.rows.map((row) => [row.id, row.check5.passed, row.controlD.outcome, row.notRead])).toEqual(
      inputs.ROWS.map((row) => [row.id, true, "passed", row.seedThickness === 1 ? [5] : []]),
    );
    expect(passing.stages.map((stage) => [stage.rowId, stage.stageTip, stage.reading.label])).toEqual(
      inputs.ROWS.flatMap((row) => row.stageTips.map((stageTip) => [row.id, stageTip, row.seedThickness === 1 ? "not read (check 5)" : "not available"])),
    );
    expect(passing.g6.notRead).toHaveLength(16);
    expect(passing.forecasts.map((mark) => mark.status)).toEqual(["not tested", "not tested", "not tested", "not tested", "hit"]);
    // Every row's plane k + 1 empty at state 0: control D fails on all twelve, which voids nothing.
    const failing = read.readSavedField(syntheticAnalyses(emptyAtZero), closedFormSummary(), []);
    expect(failing.rows.map((row) => [row.id, row.controlD.outcome, row.notRead])).toEqual(inputs.ROWS.map((row) => [row.id, "failed", []]));
    expect(failing.stages.every((stage) => stage.reading.label === "not available")).toBe(true);
    expect(failing.g6.notRead).toEqual([]);
  });

  it("a failed check 5 marks the row not read at both of its stage tips", () => {
    const summary = closedFormSummary();
    const sample = summary.cohorts[1].stages[0].samples?.[2].rows.find((entry) => entry.id === "gd21-hil-c1-h3-neither") as { cycle: number };
    sample.cycle += 1;
    const parts = read.readSavedField(syntheticAnalyses(thinEmpty), summary, []);
    expect(parts.rows.filter((row) => !row.check5.passed || row.notRead.length > 0).map((row) => [row.id, row.check5.passed, row.notRead]))
      .toEqual([["gd21-hil-c1-h3-neither", false, [5]]]);
    expect(parts.stages.filter((stage) => stage.rowId === "gd21-hil-c1-h3-neither").map((stage) => [stage.stageTip, stage.reading.label]))
      .toEqual([[16, "not read (check 5)"], [18, "not read (check 5)"]]);
    expect(parts.forecasts.find((mark) => mark.id === "F68")).toMatchObject({ status: "not tested", note: "gd21-hil-c1-h3-neither tip 18 reads not read (check 5)" });
  });

  it("compares October 18's tip, core, prism counts exactly and its means within 1e-12 relative", () => {
    const cells = snapshotCells(new Set([...ball(2), site(3, 0), site(3, -1)]), () => ({ sigmaOpp: 0.02, sigmaBoundary: 0.015, alphaHKBoundary: 0.3, fill: 0.25 }));
    const state = { cycle: 4, simTimeSeconds: 1, extent: 7, attachedCount: 21, tip: 3, core: 2, gap: 1, tipUm: 1.05, gapUm: 0.35 };
    const measure = read.october18Measure(cells, CENTER[2], state);
    const prisms = cells.filter((cell) => cell.facet === "prism" && cell.coords[2] === CENTER[2]);
    expect(measure.centralPrismCount).toBe(prisms.length);
    expect(prisms.length).toBeGreaterThan(0);
    const rows = syntheticRows().map((row, position) => (position === 0 ? { ...row, october18: [{ path: "boundary-e7.json", measure }] } : row));
    const published = (scale: number): read.Oct18Profile => ({
      id: rows[0].id,
      snapshotSummaries: [{
        record: { path: "boundary-e7.json" }, tip: 3, core: 2, prismCount: measure.prismCount, centralPrismCount: measure.centralPrismCount,
        centralPrism: Object.fromEntries(read.OCT18_MEANS.map((key) => [key, { mean: (measure.centralPrism as Record<string, number>)[key] * scale }])) as never,
      }],
    });
    expect(read.reproductionProblems(rows, closedFormSummary(), [published(1 + 5e-13)]).byRow[rows[0].id]).toEqual([]);
    expect(read.reproductionProblems(rows, closedFormSummary(), [published(1 + 5e-12)]).byRow[rows[0].id]).toHaveLength(5);
    expect(read.reproductionProblems(rows, closedFormSummary(), []).byRow[rows[0].id]).toEqual(["October 18 has no boundary-e7.json"]);
    // Each exact field, altered alone by one, is charged alone.
    for (const key of ["tip", "core", "prismCount", "centralPrismCount"] as const) {
      const profile = published(1);
      const altered: read.Oct18Profile = { ...profile, snapshotSummaries: [{ ...profile.snapshotSummaries[0], [key]: measure[key] + 1 }] };
      expect(read.reproductionProblems(rows, closedFormSummary(), [altered]).byRow[rows[0].id], key)
        .toEqual([`boundary-e7.json ${key} ${measure[key]}, October 18 ${measure[key] + 1}`]);
    }
  });
});

describe("checks 2 to 4 and controls A to C on a real aggregate-hv-g1h1-v6 run", () => {
  const row: DiscoveryRow = {
    ...POST_PHASE10_SMOKE_ROWS[0], id: "lead2-real-prism-only", tempC: -14.4, fraction: 0.1,
    sigmaInfinity: phase6SigmaWaterFromTable(-14.4) * 0.1, paramSet: "M1", experimentalFacetDips: "prism-only",
    dimsN: 24, dxUm: 0.35, cflFill: 0.5, seedRadius: 1, seedThickness: 1, targetExtent: 13, maxSteps: 400,
    spatialSampleExtents: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  };
  const subject: read.RowSubject = { id: row.id, arm: "prism-only", dimsN: 24, dxUm: 0.35, seedRadius: 1, seedThickness: 1, tempC: -14.4, pressurePa: 101325, cflFill: 0.5 };
  let result: DiscoveryTerminalResult;
  let events: read.CycleEvent[];
  let snapshots: read.Snapshot[];
  let analysis: read.RowAnalysis;
  beforeAll(() => {
    const output = scratch();
    result = runPostPhase10DiscoveryRow(row, output);
    events = read.parseEventLines(readFileSync(join(output, "events.jsonl"), "utf8"));
    snapshots = (result.spatialSnapshots ?? []).map((record) => JSON.parse(readFileSync(join(output, record.path), "utf8")) as read.Snapshot);
    analysis = read.analyseRow({ subject, result, events, snapshots });
  });

  it("passes checks 2, 3 and 4 on every snapshot, and controls A, B and C fail", () => {
    expect(result.stopReason).toBe("size-target");
    expect(analysis.snapshots.length).toBe(result.spatialSnapshots?.length);
    expect(analysis.snapshots.length).toBeGreaterThanOrEqual(8);
    for (const snapshot of analysis.snapshots) {
      expect(snapshot.check2.problems, snapshot.path).toEqual([]);
      expect(snapshot.check3.problems, snapshot.path).toEqual([]);
      expect(snapshot.check4.problems, snapshot.path).toEqual([]);
      expect(snapshot.controlA).toBe(snapshot.completedCycles === 0 ? "not applicable" : "failed");
      expect(snapshot.controlB).toBe("failed");
      expect(read.snapshotNotRead(snapshot, read.rowControls(analysis))).toEqual([]);
    }
    expect([analysis.controlA, analysis.controlB]).toEqual([{ outcome: "failed", passingSnapshots: [] }, { outcome: "failed", passingSnapshots: [] }]);
    expect(analysis.controlC.outcome).toBe("failed");
    expect(analysis.snapshots.some((snapshot) => snapshot.prediction.kinetic > 0)).toBe(true);
    expect(analysis.states[0]).toMatchObject({ tip: 1, core: 1 });
  });

  it("recomputes the time step, masks and law values independently", () => {
    const vKinMS = vKin(-14.4);
    const ratio = (0.35 * 1e-6) / kineticLength(-14.4, 101325);
    const constants = prepareFacetDipExperiment(-14.4, "prism-only");
    for (const snapshot of snapshots) {
      const n = snapshot.record.completedCycles;
      const maxRate = Math.max(...snapshot.cells.map((cell) => (cell.alphaHKBoundary * vKinMS * cell.sigmaBoundary) / (0.35 * 1e-6)));
      const recorded = events[n].surface?.deltaTimeSeconds as number;
      expect(Math.abs(0.5 / maxRate - recorded)).toBeLessThanOrEqual(1e-12 * recorded);
      const occupied = new Set(hexSeedSites(DIMS, 1, 1));
      for (const event of events.slice(0, n)) for (const cell of event.attached) occupied.add(cell.index);
      const rebuilt = boundaryOf(occupied);
      expect(rebuilt.map((cell) => cell.index)).toEqual(snapshot.cells.map((cell) => cell.index).sort((a, b) => a - b));
      const cells = occupancyOf(occupied);
      for (const cell of rebuilt) expect(read.maskCount(DIMS, cells, cell.index)).toBe(cell.mask);
      for (const cell of snapshot.cells) {
        expect(Math.abs(cell.sigmaBoundary - cell.sigmaOpp / (1 + cell.alphaHKBoundary * ratio))).toBeLessThanOrEqual(1e-14 * Math.abs(cell.sigmaBoundary));
        if (cell.sigmaOpp > 0) expect(Math.abs(cell.alphaHKBoundary - alphaHKFromPrepared(cell.facet, cell.sigmaBoundary, constants))).toBeLessThan(1e-9);
      }
    }
  });

  it("check 2 refuses an altered cell, a missing cell, a wrong boundary count and a wall contact", () => {
    const snapshot = snapshots[5];
    const n = snapshot.record.completedCycles;
    const occupancy = read.occupancyThrough(DIMS, hexSeedSites(DIMS, 1, 1), events, n);
    const state = analysis.states[n];
    expect(read.check2Problems(DIMS, snapshot, occupancy, state, events[n])).toEqual([]);
    const flipped = { ...snapshot, cells: snapshot.cells.map((cell, position) => (position === 0 ? { ...cell, facet: cell.facet === "rough" ? "basal" as const : "rough" as const } : cell)) };
    expect(read.check2Problems(DIMS, flipped, occupancy, state, events[n]).join()).toMatch(/differ from the rebuild/);
    expect(read.check2Problems(DIMS, { ...snapshot, cells: snapshot.cells.slice(1) }, occupancy, state, events[n]).join()).toMatch(/rebuilt boundary/);
    expect(read.check2Problems(DIMS, snapshot, occupancy, state, { ...events[n], boundary: { count: 1 } }).join()).toMatch(/boundary count/);
    const far = { cells: Uint8Array.from(occupancy.cells), list: [...occupancy.list, site(10, 0)] };
    far.cells[site(10, 0)] = 1;
    expect(read.check2Problems(DIMS, snapshot, far, state, events[n]).join()).toMatch(/beyond hex radius 9/);
  });

  it("control C voids, not passes, when no prism cell has positive sigmaBoundary", () => {
    const flattened = snapshots.map((snapshot) => ({
      ...snapshot, cells: snapshot.cells.map((cell) => (cell.facet === "prism" ? { ...cell, sigmaBoundary: 0 } : cell)),
    }));
    const voided = read.analyseRow({ subject, result, events, snapshots: flattened });
    expect(voided.controlC.outcome).toBe("void");
    expect(read.analyseRow({ subject: { ...subject, arm: "neither" }, result, events: events.map((event) => ({ ...event, experimentalFacetDips: "neither" })), snapshots }).controlC.outcome)
      .toBe("not applicable");
    // A control that passes where it must fail voids its check for the whole row (item 6).
    const controls = read.rowControls(analysis);
    for (const snapshot of analysis.snapshots) {
      expect(read.snapshotNotRead(snapshot, { ...controls, controlC: "passed" })).toEqual([4]);
      expect(read.snapshotNotRead(snapshot, { ...controls, controlA: "passed" })).toEqual([2]);
      expect(read.snapshotNotRead(snapshot, { ...controls, controlB: "passed" })).toEqual([3]);
    }
    const [e5, e7, e9] = ["boundary-e5.json", "boundary-e7.json", "boundary-e9.json"];
    expect(read.rowControl([{ path: e5, outcome: "not applicable" }, { path: e7, outcome: "failed" }, { path: e9, outcome: "passed" }]))
      .toEqual({ outcome: "passed", passingSnapshots: [e9] });
    expect(read.rowControl([{ path: e5, outcome: "not applicable" }, { path: e7, outcome: "failed" }]).outcome).toBe("failed");
    expect(read.rowControl([{ path: e5, outcome: "not applicable" }]).outcome).toBe("not applicable");
  });
});

describe("check 3 fixtures: the paired update", () => {
  const cell = (index: number, fields: Partial<read.SnapshotCell>): read.SnapshotCell => ({
    index, coords: [0, 0, 0], neighborCounts: [2, 0], facet: "rough", fill: 0, sigmaOpp: 0.01, sigmaBoundary: 0.01, alphaHKBoundary: 1,
    robinGeometry: 1, fillGeometry: 1, ...fields,
  });
  const cells = [
    cell(1, {}),
    cell(2, { facet: "inhibited", alphaHKBoundary: 0, fill: 1, neighborCounts: [1, 0] }),
    cell(3, { alphaHKBoundary: 0, sigmaBoundary: 0, sigmaOpp: 0, fill: 0.2, neighborCounts: [4, 1] }),
    cell(4, { alphaHKBoundary: 0, sigmaBoundary: 0, sigmaOpp: 0, fill: 0.5, neighborCounts: [4, 0] }),
  ];
  const event = (attached: number[], deltaTimeSeconds: number, holeFillCount: number): read.CycleEvent => ({
    rowId: "x", cycle: 1, attached: attached.map((index) => ({ index, coords: [0, 0, 0] })), attachedCount: 0, extent: 0, simTimeSeconds: 1,
    boundary: { count: 4 }, surface: { deltaTimeSeconds, attachedNow: attached.length, holeFillCount },
  });

  it("attaches a cell at fill 1 whenever a kinetic step runs, then hole-fills from the post-kinetic fill", () => {
    const prediction = read.predictUpdate(cells, -14.4, 0.35, 0.025);
    const rate = (1 * vKin(-14.4) * 0.01) / (0.35 * 1e-6);
    expect(prediction.deltaTimeSeconds).toBe(0.025 / rate);
    expect(prediction.kinetic).toEqual([2]);
    expect(prediction.hole).toEqual([3]);
    expect(read.check3Problems(prediction, event([2, 3], 0.025 / rate, 1))).toEqual([]);
    expect(read.check3Problems(prediction, event([2, 3], (0.025 / rate) * (1 + 1e-9), 1)).join()).toMatch(/deltaTimeSeconds/);
    expect(read.check3Problems(prediction, event([2], 0.025 / rate, 0)).join()).toMatch(/attached set differs/);
    const still = read.predictUpdate(cells.map((entry) => ({ ...entry, alphaHKBoundary: 0 })), -14.4, 0.35, 0.025);
    expect([still.deltaTimeSeconds, still.kinetic, still.hole]).toEqual([0, [], [3]]);
    // A hole-fill-eligible cell that completes kinetically is not hole-filled again: the hole
    // rule reads the post-kinetic fill. One that stays short of 1 is.
    const nearlyFull = read.predictUpdate([
      cells[0],
      cell(5, { fill: 0.99, alphaHKBoundary: 0.5, neighborCounts: [4, 1] }),
      cell(6, { fill: 0.5, alphaHKBoundary: 0.5, neighborCounts: [4, 1] }),
    ], -14.4, 0.35, 0.025);
    expect([nearlyFull.kinetic, nearlyFull.hole]).toEqual([[5], [6]]);
  });

  it("control B fails when a kinetic step runs and passes, voiding check 3, when none does", () => {
    const prediction = read.predictUpdate(cells, -14.4, 0.35, 0.025);
    const recorded = event([2, 3], prediction.deltaTimeSeconds, 1);
    expect(read.timeStepAgrees(read.predictUpdate(read.scaledSigmaBoundary(cells), -14.4, 0.35, 0.025), recorded)).toBe(false);
    const stillCells = cells.map((entry) => ({ ...entry, alphaHKBoundary: 0 }));
    const stillEvent = event([3], 0, 1);
    expect(read.check3Problems(read.predictUpdate(stillCells, -14.4, 0.35, 0.025), stillEvent)).toEqual([]);
    expect(read.timeStepAgrees(read.predictUpdate(read.scaledSigmaBoundary(stillCells), -14.4, 0.35, 0.025), stillEvent)).toBe(true);
  });
});

describe("check 4 fixtures: the cell law", () => {
  it("takes the arm's constants as the solver does, and refuses each clause's violation", () => {
    for (const arm of inputs.ARMS) expect(read.armConstants(-14.4, arm)).toEqual(prepareFacetDipExperiment(-14.4, arm));
    expect(prepareAlphaHK(-14.4, "M1").prismSigma0).toBeCloseTo(0.0016047, 7);
    expect(prepareAlphaHK(-14.4, "M1_NO_DIP_ABLATION").prismSigma0).toBeCloseTo(0.0320949, 7);
    const ratio = (0.35 * 1e-6) / kineticLength(-14.4, 101325);
    const constants = read.armConstants(-14.4, "prism-only");
    const solved = (facet: FacetClass, sigmaBoundary: number): read.SnapshotCell => {
      const alphaHKBoundary = alphaHKFromPrepared(facet, sigmaBoundary, constants);
      return { index: 7, coords: [0, 0, 0], neighborCounts: [2, 0], facet, fill: 0.5, robinGeometry: 1, fillGeometry: 1,
        sigmaOpp: sigmaBoundary * (1 + alphaHKBoundary * ratio), sigmaBoundary, alphaHKBoundary };
    };
    const prism = solved("prism", 0.01);
    const environment = { tempC: -14.4, dxUm: 0.35, pressurePa: 101325 };
    const run = (cell: read.SnapshotCell, mask = 2, prepared = constants): string[] => read.check4Problems([cell], [mask], environment, prepared).problems;
    expect(run(prism)).toEqual([]);
    expect(run(solved("rough", 0.01))).toEqual([]);
    expect(run({ ...solved("inhibited", 0.01) })).toEqual([]);
    expect(run(prism, 2, read.armConstants(-14.4, "neither")).join()).toMatch(/off the class law/);
    expect(run({ ...prism, alphaHKBoundary: prism.alphaHKBoundary * (1 + 1e-6) }).join()).toMatch(/off the class law|sigmaOpp/);
    expect(run({ ...prism, sigmaBoundary: prism.sigmaBoundary * (1 + 1e-12) }).join()).toMatch(/1 \+ alphaHKBoundary/);
    expect(run(prism, 0).join()).toMatch(/empty mask/);
    expect(run({ ...prism, sigmaOpp: 0, sigmaBoundary: 0, alphaHKBoundary: 0 }, 0)).toEqual([]);
    expect(run({ ...prism, fill: 1.0000001 }).join()).toMatch(/fill outside/);
    expect(run({ ...prism, fill: 1 })).toEqual([]);
    expect(run({ ...prism, fillGeometry: 2 }).join()).toMatch(/geometry factor/);
    expect(run({ ...prism, sigmaOpp: -0.001, sigmaBoundary: -0.001, alphaHKBoundary: 0 })).toEqual([]);
    expect(run({ ...prism, sigmaOpp: -0.001, sigmaBoundary: -0.001, alphaHKBoundary: 0.1 }).join()).toMatch(/off the class law/);
    expect(read.controlCArm("prism-only")).toBe("neither");
    expect(read.controlCArm("both")).toBe("basal-only");
    expect(read.controlCArm("basal-only")).toBeNull();
  });
});

describe("items 3 and 4: groups, the split and every reading", () => {
  // Core K = 2 (a full ball), ring 3 missing (2,1) only, a tip cell at (4,0): T = 4, gap 2.
  const ringThree = [...Array.from({ length: 7 }, (_, x) => x - 3)].flatMap((x) => Array.from({ length: 7 }, (_, y) => y - 3).map((y) => [x, y]))
    .filter(([x, y]) => radiusOf(x, y) === 3 && !(x === 2 && y === 1));
  const lagged = new Set([...ball(2), ...ringThree.map(([x, y]) => site(x, y)), site(4, 0)]);
  const ofGroup = (vaporP: number, conductanceP: number, vaporL: number, conductanceL: number) => (cell: { radius: number; facet: FacetClass; mask: number }): Fields => {
    if (cell.facet === "inhibited" || cell.mask === 0) return { sigmaOpp: cell.mask === 0 ? 0 : 0.01, sigmaBoundary: cell.mask === 0 ? 0 : 0.01, alphaHKBoundary: 0, fill: 0.1 };
    const [vapor, conductance] = cell.radius >= 4 ? [vaporP, conductanceP] : [vaporL, conductanceL];
    return { sigmaOpp: vapor, sigmaBoundary: vapor / 2, alphaHKBoundary: 2 * conductance, fill: 0.1 };
  };

  it("builds P and L, counts [10] and empty-mask cells as rule-zero, and recomputes Q, S and A", () => {
    const cells = snapshotCells(lagged, ofGroup(0.02, 0.25, 0.005, 0.25));
    const { P, L, groups } = groupsOf(lagged, cells, 4, 2);
    expect(groups.L.map((cell) => cell.index)).toEqual([site(2, 1)]);
    expect(L).toMatchObject({ cells: 1, open: 1, ruleZero: 0 });
    expect(groups.P.every((cell) => cell.radius === 4 || cell.radius === 5)).toBe(true);
    const inhibited = groups.P.filter((cell) => cell.facet === "inhibited");
    expect(inhibited.length).toBeGreaterThan(0);
    expect(P.ruleZeroByKind.inhibited).toBe(inhibited.length);
    // The test's own rebuild decides which tip-side cells are open.
    const tipSide = boundaryOf(lagged).filter((cell) => cell.coords[2] === CENTER[2] && radiusOf(cell.coords[0] - CENTER[0], cell.coords[1] - CENTER[1]) >= 4);
    const open = tipSide.filter((cell) => cell.facet !== "inhibited" && cell.mask > 0);
    expect(groups.P).toHaveLength(tipSide.length);
    expect(P.open).toBe(open.length);
    expect(P.Q).toBeCloseTo(0.25 * 0.02, 15);
    expect(P.S).toBeCloseTo(0.02, 15);
    expect(P.A).toBeCloseTo(0.25, 14);
    expect(P.ruleZeroShare).toBe((tipSide.length - open.length) / tipSide.length);
    // The empty-mask cell: (2,1) closed on every side.
    const closed = new Set([...lagged, site(3, 1), site(2, 2)]);
    const closedGroups = groupsOf(closed, snapshotCells(closed, ofGroup(0.02, 0.25, 0.005, 0.25)), 4, 2);
    expect(closedGroups.groups.L).toHaveLength(1);
    expect(closedGroups.groups.L[0]).toMatchObject({ facet: "rough", maskCount: 0, ruleZero: "empty-mask" });
    expect(closedGroups.L.ruleZeroByKind.emptyMask).toBe(1);
  });

  it("reaches every reading, with not read before rule (i)", () => {
    const readingFor = (occupied: Set<number>, tip: number, core: number, fields: (cell: { radius: number; facet: FacetClass; mask: number }) => Fields): read.Reading => {
      const { P, L } = groupsOf(occupied, snapshotCells(occupied, fields), tip, core);
      return read.readingOf({ notRead: [], hasSnapshot: true, gap: tip - core, P, L });
    };
    expect(readingFor(lagged, 4, 2, ofGroup(0.02, 0.25, 0.005, 0.25)).label).toBe(read.VAPOR);
    expect(readingFor(lagged, 4, 2, ofGroup(0.01, 0.4, 0.01, 0.1)).label).toBe(read.CONDUCTANCE);
    expect(readingFor(lagged, 4, 2, ofGroup(0.02, 0.3, 0.01, 0.1)).label).toBe("mixed");
    expect(readingFor(lagged, 4, 2, ofGroup(0.02, 0.05, 0.01, 0.4))).toEqual({ label: "open tip side not ahead", rule: "v", call: true });
    expect(readingFor(lagged, 4, 2, ofGroup(0.02, 0.25, -0.001, 0))).toEqual({ label: "no vapor at open cells", rule: "iv", call: false });
    const closed = new Set([...lagged, site(3, 1), site(2, 2)]);
    expect(readingFor(closed, 4, 2, ofGroup(0.02, 0.25, 0.005, 0.25))).toEqual({ label: "closed by rule: L", rule: "iii", call: true });
    const near = new Set([...ball(3), site(4, 0)]);
    expect(readingFor(near, 4, 3, ofGroup(0.02, 0.25, 0.005, 0.25))).toEqual({ label: "no lagging ring", rule: "ii", call: false });
    expect(read.readingOf({ notRead: [], hasSnapshot: false, gap: null, P: null, L: null })).toEqual({ label: "not available", rule: "i", call: false });
    expect(read.readingOf({ notRead: [2, 4], hasSnapshot: false, gap: null, P: null, L: null })).toEqual({ label: "not read (check 2, 4)", rule: "not read", call: false });
    const tipOnly = new Set([...ball(2), site(4, 0)]);
    const isolated = groupsOf(tipOnly, snapshotCells(tipOnly, ofGroup(0.02, 0.25, 0.005, 0.25)), 4, 2);
    expect(read.readingOf({ notRead: [], hasSnapshot: true, gap: 2, P: isolated.P, L: isolated.L }).label).toBe("closed by rule: P");
    const closedL = groupsOf(closed, snapshotCells(closed, ofGroup(0.02, 0.25, 0.005, 0.25)), 4, 2);
    expect(read.readingOf({ notRead: [], hasSnapshot: true, gap: 2, P: isolated.P, L: closedL.L })).toEqual({ label: "closed by rule: P, L", rule: "iii", call: true });
  });

  const open = (q: number, sigmaOpp: number): read.GroupCell => ({
    index: 0, radius: 0, facet: "rough", nT: 3, nZ: 0, maskCount: 1, ruleZero: null, fill: 0, sigmaOpp, sigmaBoundary: sigmaOpp, alphaHKBoundary: q / sigmaOpp, q, attaches: null,
  });

  it("lands integer fixtures exactly on the cuts and keeps the split's identity", () => {
    const reading = (P: read.GroupCell[], L: read.GroupCell[]) => {
      const groupP = read.summariseGroup(P);
      const groupL = read.summariseGroup(L);
      return { split: read.splitOf(groupP as never, groupL as never), reading: read.readingOf({ notRead: [], hasSnapshot: true, gap: 3, P: groupP, L: groupL }) };
    };
    const twoThirds = reading([open(20, 10)], [open(2, 2)]);
    expect(twoThirds.split).toEqual({ D: 18, V: 12, W: 6 });
    expect(3 * twoThirds.split.V).toBe(2 * twoThirds.split.D);
    expect(twoThirds.reading.label).toBe(read.VAPOR);
    const oneThird = reading([open(14, 7)], [open(5, 5)]);
    expect(oneThird.split).toEqual({ D: 9, V: 3, W: 6 });
    expect(3 * oneThird.split.V).toBe(oneThird.split.D);
    expect(oneThird.reading.label).toBe(read.CONDUCTANCE);
    for (const [qP, sP, qL, sL] of [[0.0031, 0.017, 0.0007, 0.009], [1e-5, 3e-3, 4e-6, 1.1e-3], [0.25, 0.5, 0.3, 0.2]]) {
      const split = read.splitOf({ Q: qP, S: sP, A: qP / sP }, { Q: qL, S: sL, A: qL / sL });
      expect(Math.abs(split.V + split.W - split.D)).toBeLessThanOrEqual(1e-15 * (Math.abs(qP) + Math.abs(qL)));
    }
  });

  it("takes A = Q/S over a group's open cells, not the mean of the cells' conductances", () => {
    // Two P cells with conductances 0.2 and 0.1 but vapor 0.1 and 1e-5: A_P is about 0.2, not 0.15.
    const P = read.summariseGroup([open(0.02, 0.1), open(1e-6, 1e-5)]);
    const L = read.summariseGroup([open(0.003, 0.02)]);
    expect([P.Q, P.S, P.A]).toEqual([(0.02 + 1e-6) / 2, (0.1 + 1e-5) / 2, (P.Q as number) / (P.S as number)]);
    expect(P.A as number).toBeGreaterThan(0.19);
    const split = read.splitOf({ Q: P.Q as number, S: P.S as number, A: P.A as number }, { Q: L.Q as number, S: L.S as number, A: L.A as number });
    expect(Math.abs(split.V + split.W - split.D)).toBeLessThanOrEqual(1e-15 * ((P.Q as number) + (L.Q as number)));
    expect(read.readingOf({ notRead: [], hasSnapshot: true, gap: 3, P, L })).toEqual({ label: read.VAPOR, rule: "vi", call: true });
  });

  it("takes a stage's first snapshot at its tip, with its elapsed time from the stage entry", () => {
    // h1-prism-only on the synthetic states: tip 16 enters at cycle 32 (32 s), tip 18 at 36.
    const row = inputs.registeredRow("gd21-hil-c1-h1-prism-only");
    const states = syntheticStates(row);
    const pass: read.CheckOutcome = { passed: true, problemCount: 0, problems: [] };
    const fail: read.CheckOutcome = { passed: false, problemCount: 1, problems: ["synthetic"] };
    const empty = read.summariseGroup([]);
    const snapshotAt = (extent: number, cycle: number, check3 = pass): read.SnapshotAnalysis => {
      const state = states[cycle];
      const measure: read.Oct18Measure = { tip: state.tip, core: state.core, prismCount: 0, centralPrismCount: 0, centralPrism: null };
      return {
        path: inputs.snapshotFile(extent), triggerExtent: extent, completedCycles: cycle, simTimeSeconds: state.simTimeSeconds,
        tip: state.tip, core: state.core, gap: state.gap, check2: pass, check3, check4: { ...pass, maxLawDifference: 0 },
        controlA: "failed", controlB: "failed", controlCLaw: fail, prismPositive: true, prediction: { deltaTimeSeconds: 1, kinetic: 0, hole: 0 },
        P: empty, L: empty, beyond: { cells: 0, open: 0, ruleZero: 0 }, inside: 0, split: null, cellsP: [], cellsL: [],
        october18: { plane: measure, planePlus: measure },
      };
    };
    const analysis = (snapshots: read.SnapshotAnalysis[], controlA: read.ControlOutcome = "failed"): read.RowAnalysis => ({
      id: row.id, arm: row.arm, seedRadius: row.seedRadius, seedThickness: row.seedThickness, dxUm: row.dxUm, states, statesPlus: states, snapshots,
      controlA: { outcome: controlA, passingSnapshots: [] }, controlB: { outcome: "failed", passingSnapshots: [] }, controlC: { outcome: "failed", failingSnapshots: [] },
    });
    // Cycle 20 is at tip 10; cycles 33 (gap 2) and 35 (gap 0) are at tip 16; no snapshot is at tip 18.
    const snapshots = [snapshotAt(9, 20), snapshotAt(13, 33), snapshotAt(17, 35)];
    const sixteen = read.stageReading(row, analysis(snapshots), [], 16);
    expect(sixteen).toMatchObject({ entry: { cycle: 32, simTimeSeconds: 32 }, snapshot: "boundary-e13.json", completedCycles: 33, elapsedSeconds: 1, gap: 2 });
    expect(sixteen.reading).toEqual({ label: "closed by rule: P, L", rule: "iii", call: true });
    expect(sixteen.laterSnapshotsAtTip).toEqual([{ path: "boundary-e17.json", completedCycles: 35, elapsedSeconds: 3, gap: 0 }]);
    const eighteen = read.stageReading(row, analysis(snapshots), [], 18);
    expect([eighteen.entry, eighteen.snapshot, eighteen.elapsedSeconds, eighteen.reading.label]).toEqual([{ cycle: 36, simTimeSeconds: 36 }, null, null, "not available"]);
    // The row's mark comes before rule (i), and the stage snapshot's own marks join it.
    expect(read.stageReading(row, analysis(snapshots), [5], 18).reading.label).toBe("not read (check 5)");
    expect(read.stageReading(row, analysis([snapshotAt(9, 20), snapshotAt(13, 33, fail), snapshotAt(17, 35)]), [5], 16).reading.label).toBe("not read (check 3, 5)");
    expect(read.stageReading(row, analysis(snapshots, "passed"), [], 16).reading.label).toBe("not read (check 2)");
  });
});

// Synthetic stage readings for G6, the forecasts and the completeness refusal.
function stageOf(row: inputs.RegisteredRow, stageTip: number, label: string, groups: { S?: [number, number]; share?: [number, number]; open?: [number, number] } = {}): read.StageReading {
  const rule = label.startsWith("not read") ? "not read" : label === "not available" ? "i" : label === "no lagging ring" ? "ii"
    : label.startsWith("closed") ? "iii" : label === "no vapor at open cells" ? "iv" : label === "open tip side not ahead" ? "v" : "vi";
  const group = (position: 0 | 1): read.GroupSummary => ({
    cells: 10, open: groups.open?.[position] ?? 5, ruleZero: 5, ruleZeroShare: groups.share?.[position] ?? 0.5, ruleZeroByKind: { inhibited: 5, emptyMask: 0 },
    Q: 0.001, S: groups.S?.[position] ?? 0.01, A: 0.1, byFacet: { basal: 0, prism: 5, inhibited: 5, rough: 0 }, byCounts: {}, meansAll: null, meansOpen: null,
    openNonpositiveSigmaOpp: 0, holeFillEligible: 0, attachesKinetic: 0, attachesHole: 0, qShares: null,
  });
  return {
    rowId: row.id, representation: row.representation, arm: row.arm, stageTip, stageTipUm: stageTip * row.dxUm, entry: { cycle: 1, simTimeSeconds: 1 },
    snapshot: rule === "i" ? null : stageTip === 18 ? "boundary-e37.json" : "boundary-e33.json", completedCycles: 1, elapsedSeconds: 0, tip: stageTip, core: stageTip - 3, gap: 3,
    P: group(0), L: group(1), split: null, reading: { label, rule, call: rule === "iii" || rule === "v" || rule === "vi" }, laterSnapshotsAtTip: [], cells: null,
  };
}
function allStages(label: (row: inputs.RegisteredRow, stageTip: number) => string, groups: Parameters<typeof stageOf>[3] = {}): read.StageReading[] {
  return inputs.ROWS.flatMap((row) => row.stageTips.map((stageTip) => stageOf(row, stageTip, label(row, stageTip), groups)));
}

describe("G6's reading, the forecasts and the completeness refusal", () => {
  it("aggregates the prism-enabled calls into G6's reading", () => {
    const same = read.g6Reading(allStages((row) => (enabled(row) ? "closed by rule: P" : "no lagging ring")));
    expect(same.label).toBe("closed by rule: P");
    expect([same.callCount, same.callsOutOfEleven, same.prismEnabledPositions, same.controls.length]).toEqual([12, "12 of 11", 12, 12]);
    expect(read.g6Reading(allStages((row) => (enabled(row) ? "no vapor at open cells" : read.VAPOR))).label).toBe("not available");
    const groupsDiffer = read.g6Reading(allStages((row, tip) => (enabled(row) ? (tip % 2 === 0 ? "closed by rule: P" : "closed by rule: P, L") : "no lagging ring")));
    expect(groupsDiffer.label).toBe("row- or stage-dependent");
    const oneNotRead = read.g6Reading(allStages((row, tip) => (row.id === "gd21-hil-c1-h3-prism-only" && tip === 16 ? "not available"
      : row.id === "gd21-hil-c1-h3-both" && tip === 18 ? "not read (check 3)" : enabled(row) ? read.VAPOR : "no lagging ring")));
    expect([oneNotRead.label, oneNotRead.callCount, oneNotRead.notRead.length]).toEqual([read.VAPOR, 10, 1]);
    expect(oneNotRead.calls[0]).toMatchObject({ rowId: inputs.ROWS[2].id, stageTip: 8, reading: read.VAPOR, ruleZero: { P: 5, PShare: 0.5 } });
  });

  it("marks forecasts hit, miss with the count of clauses held, and not tested", () => {
    const status = (marks: read.ForecastMark[]) => Object.fromEntries(marks.map((mark) => [mark.id, [mark.status, mark.clausesHeld]]));
    const hits = read.markForecasts(allStages((row) => (row.id === "gd21-hil-c1-h3-neither" ? "no lagging ring" : read.VAPOR), { S: [0.02, 0.01], share: [0.6, 0.2] }));
    expect(status(hits)).toEqual({ F64: ["hit", 4], F65: ["hit", 4], F66: ["hit", 4], F67: ["hit", 2], F68: ["hit", 1] });
    const misses = read.markForecasts(allStages((row, tip) => (row.id === "gd21-hil-c1-h1-both" && tip === 18 ? read.CONDUCTANCE
      : row.id === "gd21-hil-c1-h3-neither" ? read.VAPOR : read.VAPOR), { S: [0.01, 0.01], share: [0.2, 0.6] }));
    expect(status(misses)).toEqual({ F64: ["miss", 0], F65: ["miss", 0], F66: ["miss", 3], F67: ["miss", 1], F68: ["miss", 0] });
    expect(misses.find((mark) => mark.id === "F66")?.note).toBe("3 of 4 clauses hold");
    const untested = read.markForecasts(allStages((row, tip) => (row.id === "gd21-hil-c1-h1-prism-only" && tip === 16 ? "not available"
      : row.id === "gd21-hil-c1-h3-neither" ? "not read (check 5)" : read.VAPOR), { open: [5, 0] }));
    expect(status(untested)).toEqual({ F64: ["not tested", null], F65: ["not tested", null], F66: ["not tested", null], F67: ["not tested", null], F68: ["not tested", null] });
    const noOpen = read.markForecasts(allStages(() => "closed by rule: L", { open: [5, 0], share: [0.6, 0.2] }));
    expect(status(noOpen)).toMatchObject({ F64: ["not tested", null], F65: ["hit", 4], F66: ["not tested", null], F67: ["hit", 2] });
    expect(hits[0].positions.map((position) => position.namedSnapshot)).toEqual(["boundary-e33.json", "boundary-e37.json", "boundary-e33.json", "boundary-e37.json"]);
    expect(hits[0].positions.every((position) => position.namedIsStage === true)).toBe(true);
    // A rebuild that puts another snapshot at a named stage leaves F64 to F66 untested, not marked on it.
    const moved = allStages((row) => (row.id === "gd21-hil-c1-h3-neither" ? "no lagging ring" : read.VAPOR), { S: [0.02, 0.01], share: [0.6, 0.2] })
      .map((stage) => (stage.rowId === "gd21-hil-c1-h1-both" && stage.stageTip === 18 ? { ...stage, snapshot: "boundary-e41.json" } : stage));
    const elsewhere = read.markForecasts(moved);
    expect(status(elsewhere)).toEqual({ F64: ["not tested", null], F65: ["not tested", null], F66: ["not tested", null], F67: ["hit", 2], F68: ["hit", 1] });
    expect(elsewhere[0].note).toBe("gd21-hil-c1-h1-both tip 18: the stage snapshot is boundary-e41.json, not the named boundary-e37.json");
    expect(elsewhere[0].positions[3].namedIsStage).toBe(false);
  });

  it("refuses to assemble the table while a row, snapshot, reading, check or control result is missing", () => {
    const check: read.CheckOutcome = { passed: true, problemCount: 0, problems: [] };
    const complete = (): read.ReadParts => {
      const stages = allStages((row) => (enabled(row) ? read.VAPOR : "no lagging ring"));
      return {
        rows: inputs.ROWS.map((row) => ({
          id: row.id, representation: row.representation, arm: row.arm, seedThickness: row.seedThickness, stateZero: { tip: row.seedRadius, core: row.seedRadius },
          check5: check, controlA: { outcome: "failed", passingSnapshots: [] }, controlB: { outcome: "failed", passingSnapshots: [] },
          controlC: { outcome: enabled(row) ? "failed" : "not applicable", failingSnapshots: [] },
          controlD: { outcome: "failed", mustFail: row.seedThickness === 1, problems: check }, notRead: [],
          snapshots: row.snapshotExtents.map((extent) => ({ path: inputs.snapshotFile(extent), check2: check, check3: check, check4: { ...check, maxLawDifference: 0 }, controlA: "failed", controlB: "failed", notRead: [] })),
        })) as unknown as read.RowPart[],
        stages,
        g6: read.g6Reading(stages),
        forecasts: read.markForecasts(stages),
        reproduction: { check5: [], controlD: [] },
      };
    };
    const table = read.assembleTable(complete(), "0".repeat(64));
    expect(table.scopeSentence).toBe(read.SCOPE_SENTENCE);
    expect(JSON.stringify(read.assembleTable(complete(), "0".repeat(64)))).toBe(JSON.stringify(table));
    const deletions: [string, (parts: read.ReadParts) => void][] = [
      ["a row", (parts) => (parts.rows as read.RowPart[]).splice(3, 1)],
      ["a stage reading", (parts) => (parts.stages as read.StageReading[]).splice(7, 1)],
      ["a snapshot", (parts) => (parts.rows[5].snapshots as unknown[]).splice(11, 1)],
      ["a check result", (parts) => { delete (parts.rows[2].snapshots[4] as unknown as Record<string, unknown>).check3; }],
      ["a control result", (parts) => { delete (parts.rows[9] as unknown as Record<string, unknown>).controlD; }],
      ["a row's control A", (parts) => { delete (parts.rows[1] as unknown as Record<string, unknown>).controlA; }],
      ["a snapshot's control B", (parts) => { delete (parts.rows[6].snapshots[2] as unknown as Record<string, unknown>).controlB; }],
      ["a forecast", (parts) => (parts.forecasts as read.ForecastMark[]).splice(2, 1)],
    ];
    for (const [what, remove] of deletions) {
      const parts = complete();
      remove(parts);
      expect(() => read.assembleTable(parts, "0".repeat(64)), what).toThrow(/the table refuses to assemble/);
    }
  });
});

describe("main.ts", () => {
  const cli = (...args: string[]) => spawnSync(process.execPath, [MAIN, ...args], { encoding: "utf8" });

  it("prints its usage and exits nonzero without a command", () => {
    for (const args of [[], ["--help"]]) {
      const run = cli(...args);
      expect(run.status).toBe(1);
      expect(run.stderr).toMatch(/^usage: node verification\/lead2-saved-field\/main\.ts inputs --coarse/);
    }
  });

  it("refuses an existing output before reading anything", () => {
    const directory = scratch();
    const table = join(directory, "table.json");
    writeFileSync(table, "{}\n");
    const readRun = cli("read", "--in", join(directory, "absent"), "--out", table);
    expect(readRun.status).toBe(1);
    expect(readRun.stderr).toContain("refusing to overwrite");
    expect(readFileSync(table, "utf8")).toBe("{}\n");
    const existing = join(directory, "inputs");
    mkdirSync(existing);
    const inputsRun = cli("inputs", "--coarse", directory, "--fine", directory, "--tar", "no-such-tar", "--out", existing);
    expect(inputsRun.status).toBe(1);
    expect(inputsRun.stderr).toContain("refusing to overwrite");
  });

  it("refuses a tar that is not GNU tar 1.35 before creating its output", () => {
    const directory = scratch();
    const out = join(directory, "inputs");
    // Node answers --version with its own version, which is not the registered tar.
    const run = cli("inputs", "--coarse", directory, "--fine", directory, "--tar", process.execPath, "--out", out);
    expect(run.status).toBe(1);
    expect(run.stderr).toContain(`--tar is ${process.version}, not ${inputs.REQUIRED_TAR_VERSION}`);
    expect(existsSync(out)).toBe(false);
  });

  it("stops the read on a failed receipt and refuses a member changed after its receipt", () => {
    const directory = scratch();
    const inputsDirectory = join(directory, "inputs");
    const row = inputs.ROWS[0];
    const bytesOf = (path: string): string => `${JSON.stringify({ member: path })}\n`;
    const receipt = (problems: string[]): inputs.InputsReceipt => inputs.inputsReceipt({
      tar: { path: "tar", version: inputs.REQUIRED_TAR_VERSION },
      collections: (["coarse", "fine"] as const).map((key): inputs.ReceiptCollection => {
        const source = inputs.COLLECTIONS[key];
        return {
          key, collection: source.collection, label: source.label, archive: `${source.label}-output.tar.gz`, archiveBytes: 1,
          archiveSha256: source.archiveSha256, memberIndexSha256: source.memberIndexSha256,
          members: inputs.collectionMemberPaths(key).map((path) => ({ path, bytes: Buffer.byteLength(bytesOf(path)), sha256: sha256(bytesOf(path)), file: `${key}/${path}` })),
        };
      }),
      c1Problems: [], problems, command: "test",
    });
    // The first row's sixteen members as extracted; the read stops at that row.
    for (const file of inputs.rowMemberFiles(row)) {
      const path = join(inputsDirectory, "coarse", inputs.memberPath(row, file));
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, bytesOf(inputs.memberPath(row, file)));
    }
    const readWith = (problems: string[], table: string): string => {
      writeFileSync(join(inputsDirectory, "receipt.json"), `${JSON.stringify(receipt(problems), null, 1)}\n`);
      const run = cli("read", "--in", inputsDirectory, "--out", join(directory, table));
      expect(run.status, table).toBe(1);
      expect(existsSync(join(directory, table)), table).toBe(false);
      return run.stderr;
    };
    expect(readWith(["synthetic inputs problem"], "failed.json")).toContain("check 1 failed; the read stops: synthetic inputs problem");
    // A passed receipt over unchanged members: they re-hash, and check 1's spec clause stops the read.
    expect(readWith([], "unchanged.json")).toContain(`check 1 (${row.id}) failed; the read stops: ${row.id} spec.json has no row`);
    const spec = inputs.memberPath(row, "spec.json");
    writeFileSync(join(inputsDirectory, "coarse", spec), `${bytesOf(spec)} `);
    expect(readWith([], "changed.json")).toContain(`coarse/${spec} no longer matches its receipt`);
  });
});

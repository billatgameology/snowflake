import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { hexSeedSites, type Dims } from "@vcc/core";
import { FRONT_REFERENCE } from "./hil-front-forecast-nov26-roster.ts";
import type { DiscoveryRow } from "./post-phase10-discovery.ts";

export interface FrontState {
  readonly tick: number;
  readonly simTimeSeconds: number;
  readonly a: Uint8Array;
  readonly f: Float64Array;
}

export const frontDigest = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const same = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && a.every((v, i) => v === b[i]);

// Original 103 occupied sites reconstructed from the published switch events. The protocol
// commits the full-mask digest independently. These indices let us distinguish off-path sites.
const switchSites = [
  124832,124833,124834,124895,124898,124958,124962,125022,125025,125086,125087,125088,128865,
  128866,128927,128928,128929,128930,128931,128990,128991,128994,128995,129054,129058,129117,
  129118,129121,129122,129181,129182,129183,129184,129185,129246,129247,132961,132962,133023,
  133024,133025,133026,133027,133086,133087,133088,133089,133090,133091,133150,133151,133152,
  133153,133154,133213,133214,133215,133216,133217,133218,133277,133278,133279,133280,133281,
  133342,133343,137057,137058,137119,137120,137121,137122,137123,137182,137183,137186,137187,
  137246,137250,137309,137310,137313,137314,137373,137374,137375,137376,137377,137438,137439,
  141216,141217,141218,141279,141282,141342,141346,141406,141409,141470,141471,141472,
];
const target = new Uint8Array(64 ** 3);
for (const i of switchSites) target[i] = 1;
assert.equal(frontDigest(target), FRONT_REFERENCE.switchOccupiedSha256);
for (const group of FRONT_REFERENCE.orderedNineNonemptyPostSwitchBatches) for (const i of group) target[i] = 1;
assert.equal(frontDigest(target), FRONT_REFERENCE.stageOccupiedSha256);

/** Read-only projection of one measured update. Candidate ordering never sees subsequent events. */
export function scoreFrontPair(before: FrontState, after: FrontState) {
  assert.equal(after.tick, before.tick + 1);
  assert.equal(before.a.length, after.a.length);
  assert.equal(before.f.length, after.a.length);
  assert.equal(after.f.length, after.a.length);
  const dt = after.simTimeSeconds - before.simTimeSeconds;
  assert(Number.isFinite(dt) && dt > 0);
  const stable = Buffer.from(before.a).equals(after.a);
  const candidates: { index: number; fill: number; gain: number; additionalUpdates: number }[] = [];
  let unavailable: string | null = stable ? null : "occupancy-changed-across-pair";
  if (stable) {
    for (let i = 0; i < after.a.length; i++) {
      if (after.a[i]) continue;
      const fill = after.f[i], gain = fill - before.f[i];
      if (!Number.isFinite(fill) || !Number.isFinite(gain) || gain < 0) {
        unavailable = "nonfinite-input-or-decreasing-fill"; break;
      }
      if (gain === 0) continue;
      const additionalUpdates = Math.ceil((1 - fill) / gain);
      if (!Number.isFinite(additionalUpdates) || additionalUpdates < 1) {
        unavailable = "unrepresentable-time-to-fill"; break;
      }
      candidates.push({ index: i, fill, gain, additionalUpdates });
    }
    if (candidates.length === 0 && unavailable === null) unavailable = "no-positive-gain";
  }
  if (unavailable !== null) return { unavailable, dtSeconds: dt, candidateCount: null, candidates: null, prediction: null };
  let first = Infinity, mostFilled = -Infinity, fastest = -Infinity;
  for (const candidate of candidates) {
    first = Math.min(first, candidate.additionalUpdates);
    mostFilled = Math.max(mostFilled, candidate.fill);
    fastest = Math.max(fastest, candidate.gain);
  }
  const indices = candidates.filter(c => c.additionalUpdates === first).map(c => c.index);
  const group = same(indices, FRONT_REFERENCE.candidateSiteGroups.lateral24) ? "lateral24" :
    same(indices, FRONT_REFERENCE.candidateSiteGroups.axial12) ? "axial12" : "other-or-mixed";
  return { unavailable, dtSeconds: dt, candidateCount: candidates.length, candidates, prediction: {
    additionalUpdates: first, indices, group,
    highestFillIndices: candidates.filter(c => c.fill === mostFilled).map(c => c.index),
    highestGainIndices: candidates.filter(c => c.gain === fastest).map(c => c.index),
  }};
}

interface FrontEvent {
  rowId: string; cycle: number; attachedCount: number; simTimeSeconds: number;
  basalWidthObservation: { historyActive: boolean };
  attached: { index: number }[];
}

export function stageHistory(row: DiscoveryRow, before: FrontState, after: FrontState, prefix: Buffer) {
  const dims: Dims = { nx: row.dimsN, ny: row.dimsN, nz: row.dimsN };
  const mask = new Uint8Array(row.dimsN ** 3), seed = hexSeedSites(dims, row.seedRadius, row.seedThickness);
  for (const index of seed) mask[index] = 1;
  const batches: { cycle: number; indices: number[] }[] = [];
  let switchCycle: number | null = null, switchSeconds: number | null = null, switchOccupancy: string | null = null;
  let count = seed.length, seconds = 0, visitedReference = false;
  const lines = prefix.toString("utf8").trimEnd().split("\n");
  assert.equal(lines.length, after.tick, "stage event-prefix cycle count");
  if (before.tick === 0) assert(Buffer.from(mask).equals(before.a), "pre-stage seed occupancy");
  const cutoff = row.experimentalBasalWidthHistory?.cutoffSeconds;
  assert(cutoff !== undefined && row.experimentalBasalWidthHistory?.mode === "early-only");
  for (let i = 0; i < lines.length; i++) {
    const e = JSON.parse(lines[i]) as FrontEvent;
    assert.equal(e.rowId, row.id); assert.equal(e.cycle, i + 1);
    assert.equal(e.basalWidthObservation.historyActive, seconds < cutoff);
    for (const { index } of e.attached) { assert.equal(mask[index], 0); mask[index] = 1; }
    count += e.attached.length;
    assert.equal(e.attachedCount, count);
    if (seconds < cutoff && e.simTimeSeconds >= cutoff) {
      switchCycle = e.cycle; switchSeconds = e.simTimeSeconds; switchOccupancy = frontDigest(mask);
    }
    if (!e.basalWidthObservation.historyActive && e.attached.length) {
      batches.push({ cycle: e.cycle, indices: e.attached.map(a => a.index).sort((a, b) => a - b) });
    }
    if (count === 223 && e.attached.length && frontDigest(mask) === FRONT_REFERENCE.stageOccupiedSha256) visitedReference = true;
    seconds = e.simTimeSeconds;
    if (e.cycle === before.tick) { assert(Buffer.from(mask).equals(before.a), "reconstructed pre-stage occupancy"); assert.equal(seconds, before.simTimeSeconds); }
  }
  assert(Buffer.from(mask).equals(after.a), "reconstructed stage occupancy"); assert.equal(seconds, after.simTimeSeconds);
  const stageOccupancy = frontDigest(mask);
  const sameGeometry = stageOccupancy === FRONT_REFERENCE.stageOccupiedSha256;
  const matchedOrder = switchOccupancy === FRONT_REFERENCE.switchOccupiedSha256 &&
    batches.length === FRONT_REFERENCE.orderedNineNonemptyPostSwitchBatches.length &&
    batches.every((batch, i) => same(batch.indices, FRONT_REFERENCE.orderedNineNonemptyPostSwitchBatches[i]));
  const geometry = sameGeometry ? matchedOrder ? "reference-geometry-and-order" : "reference-geometry-other-order" :
    visitedReference ? "reference-already-passed" :
    mask.some((v, i) => v === 1 && target[i] !== 1) ? "different-path" : "reference-not-yet-reached";
  return { switchCycle, switchSeconds, switchOccupancy, stageOccupancy, stageOccupiedCount: count,
    chronologicalPostSwitchBatches: batches, geometry };
}

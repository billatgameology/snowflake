import { phase6SigmaWaterFromTable } from "./phase6-protocol.ts";
import { namedBatchRows, type DiscoveryBatchDefinition, type FirstBatchEntry,
  type FirstBatchHost } from "./hil-bld-batch-roster.ts";
import type { DiscoveryRow } from "./post-phase10-discovery.ts";
import type { DiscoveryRetainedObservations } from "./discovery-retained-observations.ts";

const tag = (value: number) => String(Math.abs(value)).replace(".", "p");
const common = Object.freeze({ conditional: false, lane: "cavity-mechanism" as const,
  paramSet: "M1" as const, dimsN: 64, dxUm: .35, targetExtent: 29, maxSteps: 100000,
  spatialSampleExtents: Object.freeze([5, 9, 13, 17, 21, 25]) });
const supplies = [{ fraction: .05, cutoff: 8 }, { fraction: .10, cutoff: 3 }] as const;
const anchors = [-4.5, -5] as const;
type Block = "a" | "b" | "c" | "d";
function entry(block: Block, tempC: number, fraction: number, cutoffSeconds: number,
  width: number, seedRadius: number, seedThickness: number, pressurePa: number,
  cflFill: number, fixedSigmaInfinity?: number): FirstBatchEntry {
  const pressureTag = pressurePa === 50662.5 ? "half" : "normal";
  // Block C fixes the actual solver input; fraction is descriptive metadata only.
  const sigmaInfinity = fixedSigmaInfinity ?? phase6SigmaWaterFromTable(tempC) * fraction;
  const supplyTag = block === "c" ? `q${tag(sigmaInfinity)}` : `f${tag(fraction)}`;
  return Object.freeze({ host: "HIL", track: "warm-history", row: Object.freeze({
    ...common,
    id: `tr22-hil-${block}-t${tag(tempC)}-${supplyTag}-p${pressureTag}-r${seedRadius}-h${seedThickness}-w${width}-s${tag(cutoffSeconds)}`,
    tempC, fraction, sigmaInfinity, pressurePa, cflFill, seedRadius, seedThickness,
    experimentalBasalWidthCells: width,
    experimentalBasalWidthHistory: Object.freeze({ mode: "early-only" as const, cutoffSeconds }),
  }) });
}

const blocks: Record<Block, FirstBatchEntry[]> = { a: [], b: [], c: [], d: [] };
for (const tempC of anchors) for (const { fraction, cutoff } of supplies)
  for (const [radius, thickness] of [[2, 1], [2, 3], [3, 1]]) for (const width of [3, 4])
    for (const multiplier of [1.5, 2])
      blocks.a.push(entry("a", tempC, fraction, cutoff * multiplier, width, radius, thickness, 101325, .00625));
for (const tempC of [-4, -5.5, -6]) for (const { fraction, cutoff } of supplies)
  for (const width of [3, 4]) for (const multiplier of [1.5, 2])
    blocks.b.push(entry("b", tempC, fraction, cutoff * multiplier, width, 2, 1, 101325, .00625));
for (const tempC of [-3.5, -4, -4.5, -5.5, -6])
  for (const { sigmaInfinity, cutoff } of [{ sigmaInfinity: .0025, cutoff: 8 }, { sigmaInfinity: .005, cutoff: 3 }])
    for (const width of [3, 4]) for (const multiplier of [1, 1.5, 2])
      blocks.c.push(entry("c", tempC, sigmaInfinity / phase6SigmaWaterFromTable(tempC),
        cutoff * multiplier, width, 2, 1, 101325, .0125, sigmaInfinity));
for (const tempC of anchors) for (const { fraction, cutoff } of supplies)
  for (const [radius, thickness] of [[2, 3], [3, 1]]) for (const width of [3, 4])
    for (const multiplier of [1, 1.5, 2])
      blocks.d.push(entry("d", tempC, fraction, cutoff * multiplier, width, radius, thickness, 50662.5, .0125));

// Four-row chunks bring all questions into the first sixteen dispatch slots.
const interleaved: FirstBatchEntry[] = [];
for (let offset = 0; offset < Math.max(...Object.values(blocks).map((rows) => rows.length)); offset += 4)
  for (const block of ["a", "b", "c", "d"] as const)
    interleaved.push(...blocks[block].slice(offset, offset + 4));
export const HIL_TRANSFER_NOV22_ROWS: readonly FirstBatchEntry[] = Object.freeze(interleaved);
export const HIL_TRANSFER_NOV22: DiscoveryBatchDefinition = Object.freeze({
  id: "hil-transfer-2026-11-22", launchPrefix: "hil-transfer-nov22",
  rows: HIL_TRANSFER_NOV22_ROWS, workerCeilings: Object.freeze({ HIL: 16 }),
  representatives: (host: FirstBatchHost) => namedBatchRows(HIL_TRANSFER_NOV22, host),
});

/** Existing observation settings; permanent switch fields survive restart rotation. */
export function transferObservations(row: DiscoveryRow): DiscoveryRetainedObservations {
  return Object.freeze({ ageSeconds: Object.freeze([1, 1.5, 2, 2.5, 3, 4, 4.5, 5, 6, 8, 10, 12, 16, 20]),
    widthHistorySwitch: row.experimentalBasalWidthHistory?.mode === "early-only",
    centralAttachments: Object.freeze({ maxHexRadiusCells: 1,
      absoluteZOffsets: Object.freeze([Math.floor(row.seedThickness / 2) + 1]) }),
  });
}

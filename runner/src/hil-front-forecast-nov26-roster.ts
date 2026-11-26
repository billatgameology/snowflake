import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { namedBatchRows, type FirstBatchEntry, type DiscoveryBatchDefinition, type FirstBatchHost } from "./hil-bld-batch-roster.ts";
import type { DiscoveryRetainedObservations } from "./discovery-retained-observations.ts";
import { phase6SigmaWaterFromTable } from "./phase6-protocol.ts";

export interface FrontForecastEntry extends FirstBatchEntry {
  readonly queuePosition: number;
  readonly block: "A" | "B";
  readonly forecastPauseAfterCycles: number | null;
}

const registration = new URL("../../evidence/hil-front-forecast-2026-11-26/", import.meta.url);
const parsed = JSON.parse(readFileSync(new URL("registered-roster.json", registration), "utf8")) as {
  schema: string; rows: FrontForecastEntry[];
};
assert.equal(parsed.schema, "hil-front-width-nov26-registered-roster-v1");
assert.equal(parsed.rows.length, 13);
for (const [i, entry] of parsed.rows.entries()) {
  assert.equal(entry.queuePosition, i + 1);
  assert.equal(entry.row.sigmaInfinity, phase6SigmaWaterFromTable(entry.row.tempC) * entry.row.fraction);
}
export const FRONT_FORECAST_ROWS: readonly FrontForecastEntry[] = Object.freeze(parsed.rows);
export const HIL_FRONT_FORECAST_NOV26: DiscoveryBatchDefinition = Object.freeze({
  id: "hil-front-forecast-2026-11-26", launchPrefix: "hil-front-forecast-nov26",
  rows: FRONT_FORECAST_ROWS, workerCeilings: Object.freeze({ HIL: 13 }),
  representatives: (host: FirstBatchHost) => namedBatchRows(HIL_FRONT_FORECAST_NOV26, host),
});
export const FRONT_OBSERVATIONS: DiscoveryRetainedObservations = Object.freeze({
  ageSeconds: Object.freeze([8]), widthHistorySwitch: true,
  centralAttachments: Object.freeze({ maxHexRadiusCells: 1,
    absoluteZOffsets: Object.freeze(Array.from({ length: 28 }, (_, i) => i + 1)), retainBoundary: true }),
});

export const FRONT_REFERENCE = (JSON.parse(readFileSync(new URL("registered-comparisons.json", registration), "utf8")) as {
  historicalReference: {
    readonly dims: readonly number[];
    readonly switchOccupiedSha256: string;
    readonly stageOccupiedSha256: string;
    readonly orderedNineNonemptyPostSwitchBatches: readonly (readonly number[])[];
    readonly candidateSiteGroups: { readonly axial12: readonly number[]; readonly lateral24: readonly number[] };
  };
}).historicalReference;

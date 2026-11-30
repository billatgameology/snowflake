// Phase 10 WP2 driver: score the kinetic-sphere comparator on the sixteen levitation histories.
//
// The driver reads the two source archives from a restored content root, regenerates the
// registered Phase 8B native-history rows in memory with the registered producer, verifies those
// bytes against the tracked Phase 8B and Phase 9 records, and writes one table. Row bodies are
// never written to disk and never enter the table: their redistribution rights are unresolved.
//
// Every comparison with a registered number is recomputed here from the published bytes (Rule 9).
// A mismatch stops the run before any kinetic arm is evaluated.
//
// usage:
//   node runner/src/phase10-kinetic-sphere-main.ts check-continuum --content-root <dir>
//   node runner/src/phase10-kinetic-sphere-main.ts score --content-root <dir> --out <dir>

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  CELSIUS_ZERO_K,
  NUCLEATION_PARAM_SETS,
  sigma0BasalFor,
  sigma0PrismFor,
  type NucleationParamSet,
} from "../../core/src/libbrecht.ts";
import { canonicalJson, sha256Bytes } from "./gate4-evidence.ts";
import { capturePhase8NativeInputs, derivePhase8NativeBundle } from "./phase8-native-history.ts";
import {
  phase9DbtEqualHistoryMse,
  phase9DbtPrepareObservations,
  phase9DbtSphereMassKg,
  phase9DbtSummarizeResiduals,
  type Phase9DbtCondition,
  type Phase9DbtHistory,
  type Phase9DbtResidualSummary,
} from "./phase9-dbt-model.ts";
import {
  PHASE10_CONSTANT_ALPHA_HK_SEARCH,
  PHASE10_FITTED_BARRIER_SEARCH,
  PHASE10_KINETIC_FLUX_CONVENTIONS,
  PHASE10_KINETIC_SPHERE_CLAIM_BOUNDARY,
  PHASE9_DBT_REGISTERED_TEMPERATURE_DOMAIN_K,
  phase10KineticFluxScaleKgM2S,
  phase10KineticSphereContinuumTransferKgM1S1,
  phase10KineticSphereFitBarrier,
  phase10KineticSphereFitConstantAlphaHK,
  phase10KineticSphereFitContinuumRescale,
  phase10KineticSphereIntegrateMassRatios,
  phase10KineticSphereLeaveOneHistoryOutBarrier,
  phase10KineticSphereLeaveOneHistoryOutConstantAlphaHK,
  phase10KineticSphereLeaveOneHistoryOutContinuumRescale,
  phase10KineticSphereSurfaceState,
  type Phase10KineticFluxConvention,
  type Phase10SurfaceKinetics,
} from "./phase10-kinetic-sphere.ts";

export const PHASE10_KINETIC_SPHERE_TABLE_SCHEMA = "phase10-kinetic-sphere-table-v1" as const;
export const PHASE10_KINETIC_SPHERE_TABLE_NAME = "table.json" as const;

const NATIVE_RECORDS_PATH = "evidence/phase8b-native-histories-v1/records.jsonl";
const PHASE9_DIRECTORY = "evidence/phase9-dbt-six-history-development-v3";
const MASS_HEADER = "sourceRowIndex\ttime_s\tmass_ratio";
const SIGNIFICANT_DIGITS = 7;
const SCORED_SETS: readonly NucleationParamSet[] = ["M1", "CAK", "M1_NO_DIP_ABLATION"];
const FACETS = ["basal", "prism"] as const;
const OUTLIER_HISTORY_ID = "731b";
const FORECAST_SECOND = 300;

type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };

export interface Phase10ConditionRecord {
  readonly tempC: number;
  readonly tempRangeC: number;
  readonly pressurePa: number;
  readonly sigmaIcePercent: number;
  readonly sigmaIceRangePercent: number;
  readonly initialRadiusUm: number;
  readonly initialRadiusRangeUm: number;
}

export interface Phase10LoadedHistory {
  readonly id: string;
  readonly recordId: string;
  readonly conditionRecord: Phase10ConditionRecord;
  readonly history: Phase9DbtHistory;
  readonly inPhase9Roster: boolean;
  readonly inPhase9Domain: boolean;
  readonly rowSha256: string;
  readonly rowByteLength: number;
  readonly sourceRowCount: number;
  readonly lastSourceTimeS: number;
  readonly duplicateRowCount: number;
  readonly timeZeroAnchorInserted: boolean;
}

export interface Phase10RegisteredPhase9 {
  readonly rosterIds: readonly string[];
  readonly continuumFamilyMse: number;
  readonly rescaleFamilyMse: number;
  readonly perHistory: ReadonlyMap<string, {
    readonly continuum: { readonly mse: number; readonly endResidual: number; readonly meanSignedResidual: number; readonly sampleCount: number };
    readonly rescaleMse: number;
    readonly rescaleMultiplier: number;
  }>;
  readonly rosterPins: ReadonlyMap<string, {
    readonly sha256: string;
    readonly byteLength: number;
    readonly rowCount: number;
    readonly lastTimeS: number;
    readonly conditions: Phase10ConditionRecord;
    readonly sampleCount: number;
  }>;
}

function fail(message: string): never {
  throw new Error(message);
}

function seven(value: number): number {
  if (!Number.isFinite(value)) fail("refusing to publish a non-finite number");
  return Number.isInteger(value) || value === 0 ? value : Number(value.toPrecision(SIGNIFICANT_DIGITS));
}

/** Publication representation: seven significant decimal digits, as the Phase 9 report uses. */
function rounded(value: unknown): Json {
  if (value === null || typeof value === "boolean" || typeof value === "string") return value;
  if (typeof value === "number") return seven(value);
  if (Array.isArray(value)) return value.map((entry) => rounded(entry));
  if (typeof value === "object") {
    const out: { [key: string]: Json } = {};
    for (const [key, entry] of Object.entries(value as object)) {
      if (entry !== undefined) out[key] = rounded(entry);
    }
    return out;
  }
  return fail(`unsupported table value of type ${typeof value}`);
}

function object(value: unknown, label: string): { readonly [key: string]: unknown } {
  if (value === null || typeof value !== "object" || Array.isArray(value)) fail(`${label} is not an object`);
  return value as { readonly [key: string]: unknown };
}

function finiteNumber(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) fail(`${label} is not a finite number`);
  return value;
}

function text(value: unknown, label: string): string {
  if (typeof value !== "string" || value.length === 0) fail(`${label} is not a nonempty string`);
  return value;
}

function conditionRecord(value: unknown, label: string): Phase10ConditionRecord {
  const source = object(value, label);
  return {
    tempC: finiteNumber(source.tempC, `${label}.tempC`),
    tempRangeC: finiteNumber(source.tempRangeC, `${label}.tempRangeC`),
    pressurePa: finiteNumber(source.pressurePa, `${label}.pressurePa`),
    sigmaIcePercent: finiteNumber(source.sigmaIcePercent, `${label}.sigmaIcePercent`),
    sigmaIceRangePercent: finiteNumber(source.sigmaIceRangePercent, `${label}.sigmaIceRangePercent`),
    initialRadiusUm: finiteNumber(source.initialRadiusUm, `${label}.initialRadiusUm`),
    initialRadiusRangeUm: finiteNumber(source.initialRadiusRangeUm, `${label}.initialRadiusRangeUm`),
  };
}

/** The Phase 9 producer's own mapping from a record's conditions to a model condition. */
function conditionFromRecord(record: Phase10ConditionRecord): Phase9DbtCondition {
  return {
    tempK: record.tempC + 273.15,
    pressurePa: record.pressurePa,
    excessIceSupersaturationFraction: record.sigmaIcePercent / 100,
    initialRadiusUm: record.initialRadiusUm,
  };
}

function readJsonLines(path: string): readonly { readonly [key: string]: unknown }[] {
  return readFileSync(path, "utf8").split("\n").filter((line) => line.length > 0)
    .map((line, index) => object(JSON.parse(line), `${path} line ${index + 1}`));
}

function loadRegisteredPhase9(repositoryRoot: string): Phase10RegisteredPhase9 {
  const directory = resolve(repositoryRoot, PHASE9_DIRECTORY);
  const report = object(JSON.parse(readFileSync(join(directory, "report.json"), "utf8")), "Phase 9 report");
  const family = object(object(report.result, "report.result").comparatorFamilyMse, "comparatorFamilyMse");
  const launch = object(JSON.parse(readFileSync(join(directory, "launch-manifest.json"), "utf8")), "launch manifest");
  const roster = object(launch.launchManifest, "launchManifest").primaryRoster;
  if (!Array.isArray(roster)) fail("Phase 9 primary roster is not an array");
  const rosterPins = new Map<string, {
    sha256: string; byteLength: number; rowCount: number; lastTimeS: number;
    conditions: Phase10ConditionRecord; sampleCount: number;
  }>();
  for (const entry of roster) {
    const pin = object(entry, "roster pin");
    const rows = object(pin.rowArtifact, "rowArtifact");
    const runId = text(pin.runId, "roster runId");
    rosterPins.set(runId, {
      sha256: text(rows.sha256, `${runId} row sha256`),
      byteLength: finiteNumber(rows.byteLength, `${runId} row byteLength`),
      rowCount: finiteNumber(rows.rowCount, `${runId} rowCount`),
      lastTimeS: finiteNumber(rows.lastTimeS, `${runId} lastTimeS`),
      conditions: conditionRecord(pin.conditions, `${runId} roster conditions`),
      sampleCount: finiteNumber(object(pin.scoreGrid, "scoreGrid").sampleCount, `${runId} sampleCount`),
    });
  }
  const perHistory = new Map<string, {
    continuum: { mse: number; endResidual: number; meanSignedResidual: number; sampleCount: number };
    rescaleMse: number; rescaleMultiplier: number;
  }>();
  for (const line of readJsonLines(join(directory, "scores.jsonl"))) {
    const runId = text(line.runId, "score runId");
    const central = object(line.central, `${runId} central`);
    const continuum = object(central.continuum, `${runId} continuum`);
    perHistory.set(runId, {
      continuum: {
        mse: finiteNumber(continuum.mse, `${runId} continuum mse`),
        endResidual: finiteNumber(continuum.endResidual, `${runId} continuum endResidual`),
        meanSignedResidual: finiteNumber(continuum.meanSignedResidual, `${runId} continuum mean`),
        sampleCount: finiteNumber(continuum.sampleCount, `${runId} continuum sampleCount`),
      },
      rescaleMse: finiteNumber(
        object(central.leaveOneHistoryOutContinuumRescale, `${runId} rescale`).mse,
        `${runId} rescale mse`,
      ),
      rescaleMultiplier: finiteNumber(
        object(line.leaveOneHistoryOutFit, `${runId} fit`).multiplier,
        `${runId} rescale multiplier`,
      ),
    });
  }
  const rosterIds = [...rosterPins.keys()];
  if (rosterIds.length !== 6 || rosterIds.some((id) => !perHistory.has(id))) {
    fail("Phase 9 roster and score lines do not name the same six histories");
  }
  return {
    rosterIds,
    continuumFamilyMse: finiteNumber(family.continuum, "registered continuum family MSE"),
    rescaleFamilyMse: finiteNumber(
      family.leaveOneHistoryOutContinuumRescale,
      "registered rescale family MSE",
    ),
    perHistory,
    rosterPins,
  };
}

function parseMassRows(bytes: Uint8Array, id: string): readonly { timeS: number; massRatio: number }[] {
  const lines = Buffer.from(bytes).toString("utf8").split("\n");
  if (lines.at(-1) === "") lines.pop();
  if (lines[0] !== MASS_HEADER) fail(`${id} normalized header differs`);
  return lines.slice(1).map((line, index) => {
    const fields = line.split("\t");
    if (fields.length !== 3) fail(`${id} row ${index + 1} does not have three fields`);
    const timeS = Number(fields[1]);
    const massRatio = Number(fields[2]);
    if (!Number.isFinite(timeS) || !Number.isFinite(massRatio)) fail(`${id} row ${index + 1} is not numeric`);
    return { timeS, massRatio };
  });
}

function loadHistories(
  repositoryRoot: string,
  contentRoot: string,
  registered: Phase10RegisteredPhase9,
): readonly Phase10LoadedHistory[] {
  const bundle = derivePhase8NativeBundle(capturePhase8NativeInputs({ repositoryRoot, contentRoot }));
  const loaded: Phase10LoadedHistory[] = [];
  for (const record of readJsonLines(resolve(repositoryRoot, NATIVE_RECORDS_PATH))) {
    if (record.historyKind !== "mass-ratio") continue;
    const id = text(record.runId, "native record runId");
    const normalized = object(record.normalized, `${id} normalized`);
    const path = text(normalized.path, `${id} normalized path`);
    const bytes = bundle.dataArtifacts.get(path) ?? fail(`${id} is absent from the regenerated bundle`);
    const rowSha256 = sha256Bytes(bytes);
    if (
      rowSha256 !== text(normalized.sha256, `${id} normalized sha256`) ||
      bytes.byteLength !== finiteNumber(normalized.byteLength, `${id} normalized byteLength`)
    ) {
      fail(`${id} regenerated rows differ from the Phase 8B record`);
    }
    const rows = parseMassRows(bytes, id);
    if (rows.length !== finiteNumber(record.sourceRows, `${id} sourceRows`)) {
      fail(`${id} regenerated row count differs from the Phase 8B record`);
    }
    const conditions = conditionRecord(record.conditions, `${id} conditions`);
    const pin = registered.rosterPins.get(id);
    if (pin !== undefined) {
      if (
        pin.sha256 !== rowSha256 || pin.byteLength !== bytes.byteLength ||
        pin.rowCount !== rows.length || pin.lastTimeS !== rows.at(-1)?.timeS ||
        canonicalJson(pin.conditions) !== canonicalJson(conditions)
      ) {
        fail(`${id} differs from its frozen Phase 9 roster pin`);
      }
    }
    const prepared = phase9DbtPrepareObservations(rows);
    if (pin !== undefined && pin.sampleCount !== prepared.timesS.length) {
      fail(`${id} score grid differs from its frozen Phase 9 roster pin`);
    }
    const condition = conditionFromRecord(conditions);
    loaded.push({
      id,
      recordId: text(record.id, `${id} record id`),
      conditionRecord: conditions,
      history: {
        id,
        condition,
        timesS: prepared.timesS,
        observedMassRatios: prepared.massRatios,
      },
      inPhase9Roster: pin !== undefined,
      inPhase9Domain:
        condition.tempK >= PHASE9_DBT_REGISTERED_TEMPERATURE_DOMAIN_K.min &&
        condition.tempK <= PHASE9_DBT_REGISTERED_TEMPERATURE_DOMAIN_K.max,
      rowSha256,
      rowByteLength: bytes.byteLength,
      sourceRowCount: rows.length,
      lastSourceTimeS: rows.at(-1)?.timeS as number,
      duplicateRowCount: prepared.duplicateRowCount,
      timeZeroAnchorInserted: prepared.timeZeroAnchorInserted,
    });
  }
  if (loaded.length !== 16) fail(`expected sixteen mass histories, found ${loaded.length}`);
  for (const id of registered.rosterIds) {
    if (!loaded.some((entry) => entry.id === id)) fail(`registered history ${id} was not loaded`);
  }
  return loaded;
}

interface ArmHistoryRow {
  readonly summary: Phase9DbtResidualSummary;
  readonly predictedMassRatioAtEnd: number;
  readonly observedMassRatioAtEnd: number;
  readonly predictedOverObservedAtEnd: number;
  readonly predictedOverObservedAt300: number | null;
}

function scoreArm(
  history: Phase9DbtHistory,
  kinetics: Phase10SurfaceKinetics,
  convention: Phase10KineticFluxConvention = "core",
): ArmHistoryRow {
  const predicted = phase10KineticSphereIntegrateMassRatios(
    history.condition,
    kinetics,
    history.timesS,
    convention,
  );
  const observed = history.observedMassRatios;
  const last = observed.length - 1;
  return {
    summary: phase9DbtSummarizeResiduals(observed, predicted),
    predictedMassRatioAtEnd: predicted[last],
    observedMassRatioAtEnd: observed[last],
    predictedOverObservedAtEnd: predicted[last] / observed[last],
    predictedOverObservedAt300: last >= FORECAST_SECOND
      ? predicted[FORECAST_SECOND] / observed[FORECAST_SECOND]
      : null,
  };
}

function equalHistory(
  rows: ReadonlyMap<string, { readonly summary: Pick<Phase9DbtResidualSummary, "mse"> }>,
  ids: readonly string[],
): number {
  return phase9DbtEqualHistoryMse(ids.map((id) => (rows.get(id) ?? fail(`missing ${id}`)).summary));
}

function armTable(
  histories: readonly Phase10LoadedHistory[],
  kinetics: Phase10SurfaceKinetics,
  groups: { readonly [name: string]: readonly string[] },
  convention: Phase10KineticFluxConvention = "core",
): {
  readonly rows: ReadonlyMap<string, ArmHistoryRow>;
  readonly table: { readonly equalHistoryMse: { [name: string]: number }; readonly perHistory: { [id: string]: ArmHistoryRow } };
} {
  const rows = new Map<string, ArmHistoryRow>();
  for (const entry of histories) rows.set(entry.id, scoreArm(entry.history, kinetics, convention));
  const equalHistoryMse: { [name: string]: number } = {};
  for (const [name, ids] of Object.entries(groups)) equalHistoryMse[name] = equalHistory(rows, ids);
  return { rows, table: { equalHistoryMse, perHistory: Object.fromEntries(rows) } };
}

function surfaceDiagnostics(
  entry: Phase10LoadedHistory,
  kinetics: Phase10SurfaceKinetics,
  predictedMassRatioAtEnd: number,
): Json {
  const initialMassKg = phase9DbtSphereMassKg(entry.history.condition.initialRadiusUm);
  return rounded({
    atStart: phase10KineticSphereSurfaceState(initialMassKg, entry.history.condition, kinetics),
    atEnd: phase10KineticSphereSurfaceState(
      initialMassKg * predictedMassRatioAtEnd,
      entry.history.condition,
      kinetics,
    ),
  });
}

function shifted(
  entries: readonly Phase10LoadedHistory[],
  change: (record: Phase10ConditionRecord) => Phase10ConditionRecord,
): readonly Phase10LoadedHistory[] {
  return entries.map((entry) => {
    const conditionRecordShifted = change(entry.conditionRecord);
    return {
      ...entry,
      conditionRecord: conditionRecordShifted,
      history: { ...entry.history, condition: conditionFromRecord(conditionRecordShifted) },
    };
  });
}

function between(value: number, low: number, high: number): boolean {
  return value >= low && value <= high;
}

/** The eight histories forecast F2 names, with the band each must fall in (plan, Marking rules). */
export const PHASE10_F2_GROUPS = Object.freeze([
  Object.freeze({
    ids: Object.freeze(["724b", "724c"]),
    band: Object.freeze([0.8, 1.3]),
  }),
  Object.freeze({
    ids: Object.freeze(["725c", "725e", "805a", "805b", "805h", "805l"]),
    band: Object.freeze([1.5, 2.3]),
  }),
]);

export type Phase10ForecastOutcome = "hit" | "miss" | "split";

/** F1: both facet scores in [20, 50] is a hit; exactly one is a split. */
export function phase10MarkF1(basalSix: number, prismSix: number): Phase10ForecastOutcome {
  const inside = [basalSix, prismSix].filter((value) => between(value, 20, 50)).length;
  return inside === 2 ? "hit" : inside === 1 ? "split" : "miss";
}

/** F2: sixteen values (eight named histories, two facets); a hit needs every one in its band. */
export function phase10MarkF2(
  values: readonly { readonly band: readonly number[]; readonly value: number | null }[],
): { readonly inside: number; readonly total: number; readonly outcome: "hit" | "miss" } {
  if (values.length !== 16) fail("F2 is marked on sixteen values: eight named histories on two facets");
  let inside = 0;
  for (const { band, value } of values) {
    if (value === null || !Number.isFinite(value)) fail("an F2 history has no finite value at 300 s");
    if (band.length !== 2) fail("an F2 band needs two ends");
    if (between(value, band[0], band[1])) inside++;
  }
  return { inside, total: values.length, outcome: inside === values.length ? "hit" : "miss" };
}

/** F3: all sixteen fold constants in [0.008, 0.0095] and at least 14 histories won. */
export function phase10MarkF3(
  foldConstants: readonly number[],
  historiesWhereConstantBeatsBothM1Facets: number,
): { readonly inside: number; readonly outcome: "hit" | "miss" } {
  if (foldConstants.length !== 16) fail("F3 is marked on sixteen leave-one-history-out constants");
  const inside = foldConstants.filter((value) => between(value, 0.008, 0.0095)).length;
  return {
    inside,
    outcome:
      inside === foldConstants.length && historiesWhereConstantBeatsBothM1Facets >= 14
        ? "hit"
        : "miss",
  };
}

/** F4: the held-out constant must score strictly below the registered rescale score. */
export function phase10MarkF4(constantSix: number, registeredRescaleSix: number): "hit" | "miss" {
  return constantSix < registeredRescaleSix ? "hit" : "miss";
}

/**
 * The plan's G1 reading of the two facet scores. The plan gives one rule for one score; with two
 * scores this driver reads "20 to 50" and "under 5" as needing both, and "87 or above" as
 * triggered by either, because one such score is already a reason to check the comparator. Any
 * other pair has no reading in the plan.
 */
export function phase10GateBandG1(basalSix: number, prismSix: number): string {
  const scores = [basalSix, prismSix];
  if (scores.every((value) => between(value, 20, 50))) {
    return "20-to-50: the cold regime becomes a named lead";
  }
  if (scores.every((value) => value < 5)) {
    return "under-5: the forecast is wrong and the Phase 9 reading is revised";
  }
  if (scores.some((value) => value >= 87)) {
    return "87-or-above: check the comparator before concluding anything";
  }
  return "outside every band the plan named";
}

/** A registered number is reproduced when the computed one equals it at seven significant digits. */
export function phase10MatchesRegistered(computed: number, registered: number): boolean {
  return seven(computed) === registered;
}

export function phase10CheckContinuumReproduction(
  histories: readonly Phase10LoadedHistory[],
  registered: Phase10RegisteredPhase9,
): Json {
  const byId = new Map(histories.map((entry) => [entry.id, entry]));
  const perHistory: { [id: string]: Json } = {};
  const summaries: Phase9DbtResidualSummary[] = [];
  let allMatch = true;
  for (const id of registered.rosterIds) {
    const entry = byId.get(id) ?? fail(`missing registered history ${id}`);
    const summary = scoreArm(entry.history, { kind: "none" }).summary;
    summaries.push(summary);
    const published = (registered.perHistory.get(id) ?? fail(`missing score ${id}`)).continuum;
    const match =
      phase10MatchesRegistered(summary.mse, published.mse) &&
      phase10MatchesRegistered(summary.endResidual, published.endResidual) &&
      phase10MatchesRegistered(summary.meanSignedResidual, published.meanSignedResidual) &&
      summary.sampleCount === published.sampleCount;
    allMatch &&= match;
    perHistory[id] = {
      computed: rounded({
        mse: summary.mse,
        endResidual: summary.endResidual,
        meanSignedResidual: summary.meanSignedResidual,
        sampleCount: summary.sampleCount,
      }),
      registered: published,
      match,
    };
  }
  const family = phase9DbtEqualHistoryMse(summaries);
  const familyMatch = phase10MatchesRegistered(family, registered.continuumFamilyMse);
  return {
    source: `${PHASE9_DIRECTORY}/report.json and scores.jsonl`,
    computedEqualHistoryMse: seven(family),
    registeredEqualHistoryMse: registered.continuumFamilyMse,
    familyMatch,
    perHistory,
    allMatch: allMatch && familyMatch,
  };
}

function meanOf(values: readonly number[]): number {
  let sum = 0;
  for (const value of values) sum += value;
  return sum / values.length;
}

function fivePercentScale(observed: readonly number[]): number {
  return observed.reduce((sum, value) => sum + (0.05 * value) ** 2, 0) / observed.length;
}

const PROVENANCE_PATHS = [
  "runner/src/phase10-kinetic-sphere.ts",
  "runner/src/phase10-kinetic-sphere-main.ts",
  "runner/src/phase9-dbt-model.ts",
  "runner/src/phase8-native-history.ts",
  "core/src/libbrecht.ts",
  NATIVE_RECORDS_PATH,
  `${PHASE9_DIRECTORY}/launch-manifest.json`,
  `${PHASE9_DIRECTORY}/report.json`,
  `${PHASE9_DIRECTORY}/scores.jsonl`,
] as const;

/** Byte identity of every source and registered input this table was computed from. */
function sourceProvenance(repositoryRoot: string): Json {
  return {
    node: process.version,
    files: PROVENANCE_PATHS.map((path) => {
      const bytes = new Uint8Array(readFileSync(resolve(repositoryRoot, path)));
      return { path, byteLength: bytes.byteLength, sha256: sha256Bytes(bytes) };
    }),
  };
}

function buildTable(
  histories: readonly Phase10LoadedHistory[],
  registered: Phase10RegisteredPhase9,
  continuumCheck: Json,
  repositoryRoot: string,
): Json {
  const allIds = histories.map((entry) => entry.id);
  const sixIds = registered.rosterIds;
  const tenIds = allIds.filter((id) => !sixIds.includes(id));
  const fifteenIds = allIds.filter((id) => id !== OUTLIER_HISTORY_ID);
  const nineIds = tenIds.filter((id) => id !== OUTLIER_HISTORY_ID);
  const groups = {
    sixRegistered: sixIds,
    tenOther: tenIds,
    nineOtherWithout731b: nineIds,
    sixteenAll: allIds,
    fifteenWithout731b: fifteenIds,
  };
  const byId = new Map(histories.map((entry) => [entry.id, entry]));
  const rosterOf = (ids: readonly string[]): readonly Phase9DbtHistory[] =>
    ids.map((id) => (byId.get(id) ?? fail(`missing ${id}`)).history);

  // Arms with nothing fitted.
  const arms: { [name: string]: Json } = {};
  const armRows = new Map<string, ReadonlyMap<string, ArmHistoryRow>>();
  const continuum = armTable(histories, { kind: "none" }, groups);
  arms.continuum = rounded(continuum.table);
  armRows.set("continuum", continuum.rows);
  const surface: { [arm: string]: { [id: string]: Json } } = {};
  for (const set of SCORED_SETS) {
    for (const facet of FACETS) {
      const name = `${set}-${facet}`;
      const kinetics = { kind: "libbrecht", set, facet } as const;
      const arm = armTable(histories, kinetics, groups);
      arms[name] = rounded(arm.table);
      armRows.set(name, arm.rows);
      surface[name] = {};
      for (const entry of histories) {
        surface[name][entry.id] = surfaceDiagnostics(
          entry,
          kinetics,
          (arm.rows.get(entry.id) as ArmHistoryRow).predictedMassRatioAtEnd,
        );
      }
    }
  }

  // Descriptive baselines: one fitted scalar each.
  const constantFolds16 = phase10KineticSphereLeaveOneHistoryOutConstantAlphaHK(rosterOf(allIds));
  const constantFolds15 = phase10KineticSphereLeaveOneHistoryOutConstantAlphaHK(rosterOf(fifteenIds));
  const constantFolds6 = phase10KineticSphereLeaveOneHistoryOutConstantAlphaHK(rosterOf(sixIds));
  const rescaleFolds16 = phase10KineticSphereLeaveOneHistoryOutContinuumRescale(rosterOf(allIds));
  const rescaleFolds15 = phase10KineticSphereLeaveOneHistoryOutContinuumRescale(rosterOf(fifteenIds));
  const rescaleFolds6 = phase10KineticSphereLeaveOneHistoryOutContinuumRescale(rosterOf(sixIds));
  const heldOutRows = (
    folds: readonly { readonly heldOutHistoryId: string; readonly heldOut: Phase9DbtResidualSummary }[],
  ): ReadonlyMap<string, { readonly summary: Phase9DbtResidualSummary }> =>
    new Map(folds.map((fold) => [fold.heldOutHistoryId, { summary: fold.heldOut }]));
  const groupScores = (
    rows: ReadonlyMap<string, { readonly summary: Phase9DbtResidualSummary }>,
  ): { [name: string]: number } => {
    const out: { [name: string]: number } = {};
    for (const [name, ids] of Object.entries(groups)) {
      if (ids.every((id) => rows.has(id))) out[name] = equalHistory(rows, ids);
    }
    return out;
  };
  const perHistoryFits: { [id: string]: Json } = {};
  for (const entry of histories) {
    const constant = phase10KineticSphereFitConstantAlphaHK([entry.history]);
    const rescale = phase10KineticSphereFitContinuumRescale([entry.history]);
    perHistoryFits[entry.id] = rounded({
      constantAlphaHK: {
        alphaHK: constant.alphaHK,
        mse: constant.equalHistoryMse,
        boundary: constant.boundary,
        surfaceAtStart: phase10KineticSphereSurfaceState(
          phase9DbtSphereMassKg(entry.history.condition.initialRadiusUm),
          entry.history.condition,
          { kind: "constant", alphaHK: constant.alphaHK },
        ),
      },
      continuumRescale: { multiplier: rescale.multiplier, mse: rescale.equalHistoryMse, boundary: rescale.boundary },
    });
  }

  // Post-hoc diagnostic, added after the G1 numbers were seen: one free barrier with prefactor
  // one. It is not part of any forecast and decides no mark.
  const barrierInSample16 = phase10KineticSphereFitBarrier(rosterOf(allIds));
  const barrierFolds16 = phase10KineticSphereLeaveOneHistoryOutBarrier(rosterOf(allIds));

  // Reproduction of the registered leave-one-history-out rescale on the six.
  const rescale6Rows = heldOutRows(rescaleFolds6);
  const rescale6Family = equalHistory(rescale6Rows, sixIds);
  let rescaleMatch = phase10MatchesRegistered(rescale6Family, registered.rescaleFamilyMse);
  const rescale6PerHistory: { [id: string]: Json } = {};
  for (const fold of rescaleFolds6) {
    const published = registered.perHistory.get(fold.heldOutHistoryId) ?? fail("missing rescale score");
    const match =
      phase10MatchesRegistered(fold.heldOut.mse, published.rescaleMse) &&
      phase10MatchesRegistered(fold.multiplier, published.rescaleMultiplier);
    rescaleMatch &&= match;
    rescale6PerHistory[fold.heldOutHistoryId] = {
      computed: rounded({ mse: fold.heldOut.mse, multiplier: fold.multiplier }),
      registered: { mse: published.rescaleMse, multiplier: published.rescaleMultiplier },
      match,
    };
  }
  if (!rescaleMatch) fail("the registered leave-one-history-out rescale score was not reproduced");

  // Sensitivity of the unfitted scores to the flux convention and to the stated marginal ranges.
  const conventionSensitivity: { [name: string]: Json } = {};
  for (const convention of PHASE10_KINETIC_FLUX_CONVENTIONS) {
    const row: { [name: string]: Json } = {};
    for (const facet of FACETS) {
      row[`M1-${facet}`] = rounded(
        armTable(histories, { kind: "libbrecht", set: "M1", facet }, groups, convention).table.equalHistoryMse,
      );
    }
    const fit = phase10KineticSphereFitConstantAlphaHK(rosterOf(allIds), convention);
    row.constantAlphaHKSixteenInSample = rounded({ alphaHK: fit.alphaHK, equalHistoryMse: fit.equalHistoryMse });
    row.fluxScaleKgM2SAt237p45K = seven(phase10KineticFluxScaleKgM2S(237.45, convention));
    conventionSensitivity[convention] = row;
  }
  const conditionSensitivity: { [name: string]: Json } = {};
  const shifts: { readonly [name: string]: (record: Phase10ConditionRecord) => Phase10ConditionRecord } = {
    supersaturationLower: (r) => ({ ...r, sigmaIcePercent: r.sigmaIcePercent - r.sigmaIceRangePercent }),
    supersaturationUpper: (r) => ({ ...r, sigmaIcePercent: r.sigmaIcePercent + r.sigmaIceRangePercent }),
    initialRadiusLower: (r) => ({ ...r, initialRadiusUm: r.initialRadiusUm - r.initialRadiusRangeUm }),
    initialRadiusUpper: (r) => ({ ...r, initialRadiusUm: r.initialRadiusUm + r.initialRadiusRangeUm }),
    temperatureLower: (r) => ({ ...r, tempC: r.tempC - r.tempRangeC }),
    temperatureUpper: (r) => ({ ...r, tempC: r.tempC + r.tempRangeC }),
  };
  for (const [name, change] of Object.entries(shifts)) {
    const moved = shifted(histories, change);
    const row: { [arm: string]: { [group: string]: number } } = {
      continuum: armTable(moved, { kind: "none" }, groups).table.equalHistoryMse,
    };
    for (const set of SCORED_SETS) {
      for (const facet of FACETS) {
        row[`${set}-${facet}`] =
          armTable(moved, { kind: "libbrecht", set, facet }, groups).table.equalHistoryMse;
      }
    }
    conditionSensitivity[name] = rounded(row);
  }

  // Forecast outcomes, computed from the values above by the rules the plan fixed before the run.
  const m1Basal = armRows.get("M1-basal") as ReadonlyMap<string, ArmHistoryRow>;
  const m1Prism = armRows.get("M1-prism") as ReadonlyMap<string, ArmHistoryRow>;
  const m1BasalSix = equalHistory(m1Basal, sixIds);
  const m1PrismSix = equalHistory(m1Prism, sixIds);
  const f2Rows: { [id: string]: Json } = {};
  const f2Values: { band: readonly number[]; value: number | null }[] = [];
  for (const group of PHASE10_F2_GROUPS) {
    for (const id of group.ids) {
      const entry = byId.get(id) ?? fail(`F2 history ${id} was not loaded`);
      const values = {
        basal: (m1Basal.get(id) ?? fail(`F2 history ${id} has no M1 basal row`)).predictedOverObservedAt300,
        prism: (m1Prism.get(id) ?? fail(`F2 history ${id} has no M1 prism row`)).predictedOverObservedAt300,
      };
      f2Values.push({ band: group.band, value: values.basal }, { band: group.band, value: values.prism });
      f2Rows[id] = rounded({
        sigmaIcePercent: entry.conditionRecord.sigmaIcePercent,
        band: group.band,
        predictedOverObservedAt300: values,
      });
    }
  }
  const f2 = phase10MarkF2(f2Values);
  const constant16Rows = heldOutRows(constantFolds16);
  const foldConstants = constantFolds16.map((fold) => fold.alphaHK);
  let constantWins = 0;
  const f3Rows: { [id: string]: Json } = {};
  for (const fold of constantFolds16) {
    const id = fold.heldOutHistoryId;
    const best = Math.min(
      (m1Basal.get(id) as ArmHistoryRow).summary.mse,
      (m1Prism.get(id) as ArmHistoryRow).summary.mse,
    );
    const win = fold.heldOut.mse < best;
    if (win) constantWins++;
    f3Rows[id] = rounded({
      foldAlphaHK: fold.alphaHK,
      heldOutMse: fold.heldOut.mse,
      betterM1FacetMse: best,
      constantBeatsBothM1Facets: win,
    });
  }
  const constant16OnSix = equalHistory(constant16Rows, sixIds);
  const f3 = phase10MarkF3(foldConstants, constantWins);
  const forecasts = {
    F1: {
      rule: "hit when both the all-basal and the all-prism M1 six-history scores lie in [20, 50]; split when exactly one does",
      m1BasalSixHistoryMse: seven(m1BasalSix),
      m1PrismSixHistoryMse: seven(m1PrismSix),
      outcome: phase10MarkF1(m1BasalSix, m1PrismSix),
    },
    F2: {
      rule: "M1 predicted over observed mass ratio at 300 s within [0.8, 1.3] at 4 percent and within [1.5, 2.3] at 17 and 28.6 percent, for both facets; hit when every value is inside",
      inside: f2.inside,
      total: f2.total,
      perHistory: f2Rows,
      outcome: f2.outcome,
    },
    F3: {
      rule: "hit when every leave-one-history-out constant over the sixteen lies in [0.008, 0.0095] and the held-out constant beats both M1 facets on at least 14 histories",
      foldConstantMinimum: seven(Math.min(...foldConstants)),
      foldConstantMaximum: seven(Math.max(...foldConstants)),
      foldConstantsInsideRange: f3.inside,
      historiesWhereConstantBeatsBothM1Facets: constantWins,
      perHistory: f3Rows,
      outcome: f3.outcome,
    },
    F4: {
      rule: "hit when the sixteen-history leave-one-history-out constant scores below the registered leave-one-history-out rescale score on the six registered histories",
      constantSixHistoryMse: seven(constant16OnSix),
      registeredRescaleSixHistoryMse: registered.rescaleFamilyMse,
      sixOnlyLeaveOneOutConstantSixHistoryMse: seven(equalHistory(heldOutRows(constantFolds6), sixIds)),
      outcome: phase10MarkF4(constant16OnSix, registered.rescaleFamilyMse),
    },
  };
  const gate = {
    quantity: "equal-history MSE of the M1 kinetic sphere on the six registered levitation histories",
    m1BasalSixHistoryMse: seven(m1BasalSix),
    m1PrismSixHistoryMse: seven(m1PrismSix),
    continuumSixHistoryMse: registered.continuumFamilyMse,
    band: phase10GateBandG1(m1BasalSix, m1PrismSix),
    bandRule:
      "20-to-50 and under-5 need both facet scores; 87-or-above is triggered by either; computed at the stated central conditions",
  };

  const foldTable = (
    folds: readonly (
      | { heldOutHistoryId: string; alphaHK: number; equalHistoryMse: number; boundary: string; heldOut: Phase9DbtResidualSummary }
      | { heldOutHistoryId: string; multiplier: number; equalHistoryMse: number; boundary: string; heldOut: Phase9DbtResidualSummary }
      | { heldOutHistoryId: string; sigma0: number; equalHistoryMse: number; boundary: string; heldOut: Phase9DbtResidualSummary }
    )[],
  ): Json => rounded({
    equalHistoryMse: groupScores(heldOutRows(folds)),
    folds: Object.fromEntries(folds.map((fold) => [fold.heldOutHistoryId, {
      ...("alphaHK" in fold
        ? { alphaHK: fold.alphaHK }
        : "sigma0" in fold
          ? { sigma0: fold.sigma0 }
          : { multiplier: fold.multiplier }),
      trainingEqualHistoryMse: fold.equalHistoryMse,
      boundary: fold.boundary,
      heldOutMse: fold.heldOut.mse,
      heldOutMeanSignedResidual: fold.heldOut.meanSignedResidual,
      heldOutEndResidual: fold.heldOut.endResidual,
    }])),
  });

  return {
    schema: PHASE10_KINETIC_SPHERE_TABLE_SCHEMA,
    claimBoundary: {
      ...PHASE10_KINETIC_SPHERE_CLAIM_BOUNDARY,
      apparatusLimit:
        "Snomax-frozen droplets levitated in an electric field; shape, grain count and crystal structure during growth were not observed. The comparator assumes a sphere.",
      temperatureScope:
        "Kinetics are evaluated at 30.9 to 35.7 C below freezing: inside the registered 1 to 50 C domain of the M1 forms, and colder than the audited numeric and inversion anchors, where core/src/libbrecht.ts calls the rows the source model's prescription.",
    },
    numericRepresentation: { significantDecimalDigits: SIGNIFICANT_DIGITS },
    conventions: {
      scoring: "Phase 9 mass-ratio residuals on integer seconds 0..min(499, floor(last observation)); per-history MSE; equal-history mean",
      integration: "RK4 on mass, one-second step, sphere of 910 kg/m^3 (Phase 9)",
      transport: "Phase 9 continuum transfer; outside 205-240 K the same expression from the same exported primitives",
      kineticFluxScale: "core: C_ICE * M_MOL * vKin(T), i.e. core's saturation vapor density times sqrt(kB T / (2 pi m))",
      surfaceEquation: "s * (1 + B * alphaHK(s)) = sigma, B = J0 * r / K, solved by bisection",
      constantSearch: PHASE10_CONSTANT_ALPHA_HK_SEARCH,
      scoredParameterSets: SCORED_SETS,
      availableParameterSets: NUCLEATION_PARAM_SETS,
    },
    histories: histories.map((entry) => rounded({
      id: entry.id,
      recordId: entry.recordId,
      inPhase9Roster: entry.inPhase9Roster,
      inPhase9TemperatureDomain: entry.inPhase9Domain,
      conditions: entry.conditionRecord,
      tempK: entry.history.condition.tempK,
      sampleCount: entry.history.timesS.length,
      lastSourceTimeS: entry.lastSourceTimeS,
      sourceRowCount: entry.sourceRowCount,
      duplicateRowCount: entry.duplicateRowCount,
      timeZeroAnchorInserted: entry.timeZeroAnchorInserted,
      normalizedRowsSha256: entry.rowSha256,
      continuumTransferKgM1S1: phase10KineticSphereContinuumTransferKgM1S1(entry.history.condition),
      publishedSigma0: Object.fromEntries(SCORED_SETS.map((set) => [set, {
        basal: sigma0BasalFor(entry.history.condition.tempK - CELSIUS_ZERO_K, set),
        prism: sigma0PrismFor(entry.history.condition.tempK - CELSIUS_ZERO_K, set),
      }])),
      fivePercentOfObservedSquaredMean: fivePercentScale(entry.history.observedMassRatios),
      kineticNumberAtStart: phase10KineticSphereSurfaceState(
        phase9DbtSphereMassKg(entry.history.condition.initialRadiusUm),
        entry.history.condition,
        { kind: "none" },
      ).kineticNumber,
    })),
    groups,
    observationErrorScale: {
      meaning:
        "mean over a history's samples of (0.05 * observed mass ratio)^2, then the equal-history mean per group: the size a coherent 5 percent error in the mass ratio would have in the score's units. The source states 5 percent as an estimated maximum relative error; this is a scale, not a confidence interval",
      equalHistoryMean: rounded(Object.fromEntries(Object.entries(groups).map(([name, ids]) => [
        name,
        meanOf([...ids].map((id) => fivePercentScale(
          (byId.get(id) ?? fail(`missing ${id}`)).history.observedMassRatios,
        ))),
      ]))),
    },
    provenance: sourceProvenance(repositoryRoot),
    registeredReproduction: {
      continuum: continuumCheck,
      leaveOneHistoryOutContinuumRescale: {
        source: `${PHASE9_DIRECTORY}/report.json and scores.jsonl`,
        computedEqualHistoryMse: seven(rescale6Family),
        registeredEqualHistoryMse: registered.rescaleFamilyMse,
        perHistory: rescale6PerHistory,
        allMatch: rescaleMatch,
      },
    },
    arms,
    surface,
    fits: {
      perHistory: perHistoryFits,
      constantAlphaHK: {
        leaveOneHistoryOutSixteen: foldTable(constantFolds16),
        leaveOneHistoryOutFifteenWithout731b: foldTable(constantFolds15),
        leaveOneHistoryOutSixOnly: foldTable(constantFolds6),
      },
      continuumRescale: {
        leaveOneHistoryOutSixteen: foldTable(rescaleFolds16),
        leaveOneHistoryOutFifteenWithout731b: foldTable(rescaleFolds15),
        leaveOneHistoryOutSixOnly: foldTable(rescaleFolds6),
      },
    },
    sensitivity: { kineticFluxConvention: conventionSensitivity, statedConditionRanges: conditionSensitivity },
    postHocDiagnostics: {
      status:
        "added after the G1 numbers were seen; not part of any forecast, decides no mark, and is a descriptive fit that identifies no physical barrier",
      fittedBarrier: {
        law: "alphaHK(s) = exp(-sigma0 / s), prefactor one, one barrier for every history",
        search: PHASE10_FITTED_BARRIER_SEARCH,
        inSampleSixteen: rounded({
          sigma0: barrierInSample16.sigma0,
          equalHistoryMse: barrierInSample16.equalHistoryMse,
          boundary: barrierInSample16.boundary,
        }),
        leaveOneHistoryOutSixteen: foldTable(barrierFolds16),
      },
    },
    forecasts,
    gateG1: gate,
  };
}

function usage(): never {
  return fail(
    "usage: node runner/src/phase10-kinetic-sphere-main.ts check-continuum --content-root <dir>\n" +
    "       node runner/src/phase10-kinetic-sphere-main.ts score --content-root <dir> --out <dir>",
  );
}

export function phase10KineticSphereCli(argv: readonly string[]): void {
  const command = argv[0];
  if (command !== "check-continuum" && command !== "score") usage();
  const values = new Map<string, string>();
  const allowed = new Set(["--content-root", "--out", "--repository-root"]);
  for (let index = 1; index < argv.length; index += 2) {
    const key = argv[index];
    const value = argv[index + 1];
    if (!allowed.has(key) || value === undefined || values.has(key)) usage();
    values.set(key, value);
  }
  const contentRoot = values.get("--content-root") ?? usage();
  const repositoryRoot = values.get("--repository-root") ??
    resolve(dirname(fileURLToPath(import.meta.url)), "../..");
  const registered = loadRegisteredPhase9(repositoryRoot);
  const histories = loadHistories(repositoryRoot, resolve(contentRoot), registered);
  const continuumCheck = phase10CheckContinuumReproduction(histories, registered);
  if ((continuumCheck as { allMatch: boolean }).allMatch !== true) {
    process.stdout.write(`${canonicalJson(continuumCheck)}\n`);
    fail("the registered continuum score was not reproduced; no kinetic arm was evaluated");
  }
  if (command === "check-continuum") {
    if (values.has("--out")) usage();
    process.stdout.write(`${canonicalJson(continuumCheck)}\n`);
    return;
  }
  const out = values.get("--out") ?? usage();
  const directory = resolve(out);
  const target = join(directory, PHASE10_KINETIC_SPHERE_TABLE_NAME);
  if (existsSync(target)) fail(`refusing to overwrite ${target}`);
  const table = buildTable(histories, registered, continuumCheck, repositoryRoot);
  mkdirSync(directory, { recursive: true });
  writeFileSync(target, `${canonicalJson(table)}\n`, { flag: "wx" });
  const written = object(table, "table");
  process.stdout.write(`${canonicalJson({
    state: "wrote-kinetic-sphere-table",
    path: target,
    gateG1: written.gateG1,
    forecasts: Object.fromEntries(Object.entries(object(written.forecasts, "forecasts"))
      .map(([name, forecast]) => [name, object(forecast, name).outcome])),
  })}\n`);
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    phase10KineticSphereCli(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}

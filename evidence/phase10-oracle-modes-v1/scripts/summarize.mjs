// Numerics verification and development evidence (WP3 protocol of docs/plans/
// phase10-two-month-program-nov30.md, item 9 Outputs). Writes the tracked per-run summaries and
// per-cell attachment times of WP3's evidence runs from their records, deterministically: no clock,
// host or absolute path enters the output, runs follow the registered order of cases.ts, keys a
// fixed order, and numbers JSON's shortest round-trip form. It computes no verdict, criterion or
// mark; the harness's table step does that from the same records (Rule 9).
//
//   node evidence/phase10-oracle-modes-v1/scripts/summarize.mjs --runs <dir> --inputs <dir> --out <dir>
//
// --runs is the harness's runs directory (out/phase10-oracle-modes/runs of the checkout that ran
// item 10's commands): the 57 run records <id>.json, each run's stored fields under <id>/ and the
// per-run and roster logs under logs/. --inputs is the `inputs` step's directory: inputs.json and the
// extracted fw26 events.jsonl members, each checked against the receipt's bytes and SHA-256 before
// use, as the table step checks them. Nothing is written under either; --out receives
// runs-summary.json and attachment-times.json. An existing output whose bytes equal this run's is
// left as it is and any other is refused, so a rerun on the same or a restored copy is a
// byte-for-byte check.
//
// Attachment times are read with the harness's own functions: compare.ts's attachmentsOf for every
// (i) and (iii) run (a cell's time is simTimeSeconds after the update that attached it, R-i1; for an
// event run it is that cell's group time), and archivedAttachments over inputs.ts's parseEventLines
// through each fw26 row's tenth post-switch batch plus one, the archived cycles R-iii2 reads.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { parseArgs } from "node:util";
import {
  FW26_ROWS,
  ORACLE_MODES_CLAIM_BOUNDARY,
  ORACLE_MODES_LABEL,
  REGISTERED_RUNS,
} from "../../../verification/oracle-modes/cases.ts";
import { archivedAttachments, attachmentsOf, validateRecord } from "../../../verification/oracle-modes/compare.ts";
import { fw26Members, fw26Seed, INPUTS_SCHEMA, parseEventLines } from "../../../verification/oracle-modes/inputs.ts";

const PRODUCER = "evidence/phase10-oracle-modes-v1/scripts/summarize.mjs";
const SUMMARY_SCHEMA = "phase10-oracle-modes-runs-summary-v1";
const TIMES_SCHEMA = "phase10-oracle-modes-attachment-times-v1";

const { values } = parseArgs({
  options: { runs: { type: "string" }, inputs: { type: "string" }, out: { type: "string" } },
  strict: true,
});
for (const name of ["runs", "inputs", "out"]) {
  if (values[name] === undefined) throw new Error(`--${name} is required`);
}
const runsDirectory = resolve(values.runs);
const inputsDirectory = resolve(values.inputs);
const outDirectory = resolve(values.out);
for (const source of [runsDirectory, inputsDirectory]) {
  const path = relative(source, outDirectory);
  if (path === "" || (!path.startsWith("..") && !isAbsolute(path))) {
    throw new Error(`--out ${outDirectory} lies inside the read-only source ${source}`);
  }
}

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const parseJson = (bytes) => JSON.parse(bytes.toString("utf8").replace(/^﻿/, ""));
const byName = (left, right) => (left < right ? -1 : left > right ? 1 : 0);

// ---------------------------------------------------------------------------------------------
// The records: exactly the registered runs, each validated as the table validates it.

const registeredIds = REGISTERED_RUNS.map((run) => run.id);
const presentIds = readdirSync(runsDirectory, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".json"))
  .map((entry) => entry.name.slice(0, -".json".length))
  .sort(byName);
const unregistered = presentIds.filter((id) => !registeredIds.includes(id));
const absent = registeredIds.filter((id) => !presentIds.includes(id));
if (unregistered.length > 0 || absent.length > 0) {
  throw new Error(
    `the runs directory must hold exactly the ${registeredIds.length} registered records: ` +
      `unregistered ${unregistered.join(", ") || "none"}; absent ${absent.join(", ") || "none"}`,
  );
}

const loaded = new Map();
for (const run of REGISTERED_RUNS) {
  const bytes = readFileSync(join(runsDirectory, `${run.id}.json`));
  const record = validateRecord(parseJson(bytes), `record ${run.id}`);
  if (record.id !== run.id || record.test !== run.test) {
    throw new Error(`record ${run.id} holds run ${record.id} of test ${record.test}`);
  }
  if ((record.mutation?.name ?? null) !== run.mutation) {
    throw new Error(`record ${run.id} carries mutation ${record.mutation?.name ?? "none"}, not ${run.mutation ?? "none"}`);
  }
  if (record.label !== ORACLE_MODES_LABEL || record.claimBoundary !== ORACLE_MODES_CLAIM_BOUNDARY) {
    throw new Error(`record ${run.id} does not carry the harness's label and claim boundary`);
  }
  if (record.run === null || typeof record.run !== "object") throw new Error(`record ${run.id} has no run block`);
  loaded.set(run.id, { run, record, bytes: bytes.length, sha256: sha256(bytes) });
}

// ---------------------------------------------------------------------------------------------
// One concise entry per record.

function groupAndArm(run) {
  switch (run.test) {
    case "i":
      return { group: `${run.policy}-${run.caseTag}`, arm: run.arm };
    case "ii":
      return { group: run.row, arm: run.arm };
    case "iii":
      return { group: run.id.slice("iii-".length), arm: "event" };
    case "iv":
      return { group: run.row, arm: run.option };
    default:
      throw new Error(`run ${run.id} has an unknown test ${String(run.test)}`);
  }
}

/** N of test (i): an event-mode run's own group rule; a default run's from its case's event run. */
function testIN(run, record) {
  if (run.test !== "i") return null;
  const rule = run.cflFill === null ? record.stopRule : loaded.get(run.eventRunId).record.stopRule;
  if (rule.kind !== "groups") throw new Error(`${run.id}: no group stop rule gives its N`);
  return rule.groups;
}

/** The stop rule as recorded, with iii-4p375's union of cells written as its size. */
function compactStopRule(rule) {
  const compact = {};
  for (const [key, value] of Object.entries(rule)) {
    if (key === "union") compact.unionCells = value === null ? null : value.length;
    else compact[key] = value;
  }
  return compact;
}

function summaryOf({ run, record, bytes, sha256: digest }) {
  const kinds = {};
  let sweeps = 0;
  let updates = 0;
  let storedFields = 0;
  for (const update of record.updates) {
    sweeps += update.relaxation.sweeps;
    if (update.surface !== null) updates++;
    if (update.field !== null) storedFields++;
    if (update.updateKind !== null) kinds[update.updateKind] = (kinds[update.updateKind] ?? 0) + 1;
  }
  const last = record.updates.at(-1);
  const conditions = record.conditions;
  const { group, arm } = groupAndArm(run);
  return {
    id: record.id,
    set: record.test,
    group,
    arm,
    mutation: record.mutation === null ? null : record.mutation.name,
    modes: {
      steppingMode: record.steppingMode,
      relaxationMode: record.relaxationMode,
      boundaryZeroCrossing: record.boundaryZeroCrossing,
      cflFill: record.cflFill,
    },
    counts: {
      zeroTimeTopologyUpdates: record.zeroTimeTopologyUpdates,
      farFieldUpdates: record.farFieldUpdates,
      zeroCrossingCompletions: record.zeroCrossingCompletions,
    },
    conditions: {
      surfacePolicy: conditions.surfacePolicy,
      farField: conditions.farField,
      tempC: conditions.tempC,
      sigmaInfinity: conditions.sigmaInfinity,
      pressurePa: conditions.pressurePa,
      paramSet: conditions.paramSet,
      widthCutoffSeconds: conditions.experimentalBasalWidthHistory?.cutoffSeconds ?? null,
    },
    n: testIN(run, record),
    stopRule: compactStopRule(record.stopRule),
    stop: { reason: record.stop.reason, detail: record.stop.detail, error: record.stop.error },
    start: { tick: record.start.tick, simTimeSeconds: record.start.simTimeSeconds, attachedCount: record.start.attachedCount },
    end: last === undefined ? null : { tick: last.tick, simTimeSeconds: last.simTimeSeconds, attachedCount: last.attachedCount },
    relaxations: record.updates.length,
    updates,
    updateKinds: Object.fromEntries(Object.keys(kinds).sort(byName).map((kind) => [kind, kinds[kind]])),
    sweeps,
    fieldPolicy: record.fields,
    storedFields,
    wallSeconds: record.run.wallSeconds,
    nodeProcesses: { atStart: record.run.nodeProcessesAtStart, atEnd: record.run.nodeProcessesAtEnd },
    startedAt: record.run.startedAt,
    finishedAt: record.run.finishedAt,
    node: record.run.node,
    command: record.run.command,
    record: { file: `${record.id}.json`, bytes, sha256: digest },
  };
}

// ---------------------------------------------------------------------------------------------
// The runs directory's inventory: the collection item 9 sends to the NAS.

function regularFiles(directory) {
  const files = [];
  const visit = (current) => {
    const entries = readdirSync(current, { withFileTypes: true }).sort((left, right) => byName(left.name, right.name));
    for (const entry of entries) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (entry.isFile()) files.push({ path: relative(directory, path).split(sep).join("/"), bytes: statSync(path).size });
      else throw new Error(`${path} is neither a regular file nor a directory`);
    }
  };
  visit(directory);
  return files;
}

function inventory() {
  const files = regularFiles(runsDirectory);
  const total = (list) => list.reduce((sum, file) => sum + file.bytes, 0);
  const records = files.filter((file) => !file.path.includes("/") && file.path.endsWith(".json"));
  const logs = files.filter((file) => file.path.startsWith("logs/"));
  const fields = files.filter((file) => {
    const parts = file.path.split("/");
    return parts.length === 2 && registeredIds.includes(parts[0]) && parts[1].endsWith(".f64");
  });
  const classified = new Set([...records, ...logs, ...fields].map((file) => file.path));
  const referenced = new Set();
  for (const { record } of loaded.values()) {
    for (const update of record.updates) if (update.field !== null) referenced.add(update.field.file);
  }
  const fieldPaths = new Set(fields.map((file) => file.path));
  return {
    files: files.length,
    bytes: total(files),
    records: { files: records.length, bytes: total(records) },
    fields: {
      directories: new Set(fields.map((file) => file.path.split("/")[0])).size,
      files: fields.length,
      bytes: total(fields),
      referencedByRecords: referenced.size,
      missing: [...referenced].filter((path) => !fieldPaths.has(path)).sort(byName),
      unreferenced: [...fieldPaths].filter((path) => !referenced.has(path)).sort(byName),
    },
    logs: { files: logs.length, bytes: total(logs) },
    other: files.filter((file) => !classified.has(file.path)),
  };
}

// ---------------------------------------------------------------------------------------------
// The archived per-cell times (iii) reads, from the inputs receipt's pinned events members.

const receiptBytes = readFileSync(join(inputsDirectory, "inputs.json"));
const receipt = parseJson(receiptBytes);
if (receipt.schema !== INPUTS_SCHEMA) throw new Error(`${inputsDirectory} holds no ${INPUTS_SCHEMA} receipt`);
const seedSites = fw26Seed().length;
const archiveSources = {};
const archiveCells = {};
for (const row of FW26_ROWS) {
  const memberPath = fw26Members(row).events;
  const member = receipt.fw26.members.find((entry) => entry.path === memberPath);
  if (member === undefined) throw new Error(`the inputs receipt has no member ${memberPath}`);
  const bytes = readFileSync(join(inputsDirectory, member.file));
  if (bytes.length !== member.bytes || sha256(bytes) !== member.sha256) {
    throw new Error(`${member.file} does not match its inputs receipt entry`);
  }
  const derived = receipt.fw26.rows.find((entry) => entry.tag === row.tag);
  if (derived === undefined) throw new Error(`the inputs receipt lacks row ${row.tag}`);
  const throughCycle = derived.tenthPostSwitchCycle + 1;
  const attached = archivedAttachments(parseEventLines(bytes.toString("utf8"), row.id, seedSites), throughCycle);
  archiveSources[row.tag] = {
    row: row.id,
    member: member.path,
    bytes: member.bytes,
    sha256: member.sha256,
    tenthPostSwitchCycle: derived.tenthPostSwitchCycle,
    throughCycle,
    cells: attached.size,
  };
  archiveCells[row.tag] = [...attached].map(([cell, attachment]) => [cell, attachment.ordinal, attachment.time, attachment.step]);
}

const runTimes = {};
for (const run of REGISTERED_RUNS) {
  if (run.test !== "i" && run.test !== "iii") continue;
  runTimes[run.id] = [...attachmentsOf(loaded.get(run.id).record)].map(([cell, attachment]) => [cell, attachment.time]);
}

// ---------------------------------------------------------------------------------------------
// Rendering and writing.

/**
 * JSON text of top-level blocks [key, value, layout]: "inline" writes the value on one line, "rows"
 * writes an array's items or an object's members one per line.
 */
function render(blocks) {
  const lines = blocks.map(([key, value, layout]) => {
    const name = JSON.stringify(key);
    if (layout === "inline") return ` ${name}: ${JSON.stringify(value)}`;
    const array = Array.isArray(value);
    const items = array
      ? value.map((item) => JSON.stringify(item))
      : Object.entries(value).map(([member, item]) => `${JSON.stringify(member)}: ${JSON.stringify(item)}`);
    const [open, close] = array ? ["[", "]"] : ["{", "}"];
    if (items.length === 0) return ` ${name}: ${open}${close}`;
    return ` ${name}: ${open}\n${items.map((item) => `  ${item}`).join(",\n")}\n ${close}`;
  });
  const text = `{\n${lines.join(",\n")}\n}\n`;
  JSON.parse(text);
  return text;
}

const summaryText = render([
  ["schema", SUMMARY_SCHEMA, "inline"],
  ["label", ORACLE_MODES_LABEL, "inline"],
  ["claimBoundary", ORACLE_MODES_CLAIM_BOUNDARY, "inline"],
  ["producer", PRODUCER, "inline"],
  [
    "format",
    "One entry per registered run, in cases.ts's order. set, group and arm come from the registered run; " +
      "n is test (i)'s N (a default run's from its case's event run); relaxations counts the relaxField calls " +
      "that returned (a relaxation that threw is the stop, not counted), updates the advanceSurface calls that " +
      "returned, and sweeps sums RelaxationReport.sweeps over them; storedFields counts accepted fields the run " +
      "stored under <id>/; record.file is relative to the runs directory. collection inventories that directory.",
    "inline",
  ],
  ["collection", inventory(), "rows"],
  ["runs", REGISTERED_RUNS.map((run) => summaryOf(loaded.get(run.id))), "rows"],
]);

const timesText = render([
  ["schema", TIMES_SCHEMA, "inline"],
  ["label", ORACLE_MODES_LABEL, "inline"],
  ["claimBoundary", ORACLE_MODES_CLAIM_BOUNDARY, "inline"],
  ["producer", PRODUCER, "inline"],
  [
    "reading",
    "runs: for every (i) and (iii) record, compare.ts attachmentsOf in record order, each cell's simTimeSeconds " +
      "after the update that attached it (R-i1; an event run's group time). archives: compare.ts " +
      "archivedAttachments over the archived fw26 events.jsonl through tenthPostSwitchCycle + 1, as R-iii2 reads " +
      "them, the cycle being the archive's update order and deltaTimeSeconds its default step. The records' " +
      "SHA-256 are in runs-summary.json; the events members' are below and in the inputs receipt.",
    "inline",
  ],
  ["columns", { runs: ["cell", "simTimeSeconds"], archives: ["cell", "cycle", "simTimeSeconds", "deltaTimeSeconds"] }, "inline"],
  ["inputsReceipt", { file: "inputs.json", bytes: receiptBytes.length, sha256: sha256(receiptBytes) }, "inline"],
  ["archiveSources", archiveSources, "rows"],
  ["runs", runTimes, "rows"],
  ["archives", archiveCells, "rows"],
]);

function writeOnce(path, text) {
  const bytes = Buffer.from(text, "utf8");
  let status = "written";
  if (existsSync(path)) {
    if (!readFileSync(path).equals(bytes)) throw new Error(`refusing to overwrite ${path}: its bytes differ from this run's`);
    status = "unchanged";
  } else {
    writeFileSync(path, bytes, { flag: "wx" });
  }
  process.stdout.write(`${status} ${path} (${bytes.length} bytes, sha256 ${sha256(bytes)})\n`);
}

writeOnce(join(outDirectory, "runs-summary.json"), summaryText);
writeOnce(join(outDirectory, "attachment-times.json"), timesText);

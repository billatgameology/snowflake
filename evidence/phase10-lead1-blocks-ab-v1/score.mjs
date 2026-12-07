// WP7 lead 1 scorer: central-filling blocks A and B (docs/plans/phase10-two-month-program-nov30.md,
// "WP7 lead 1 protocol", registered at f9e492e before any block A or B result was read).
// Development evidence about one implementation (aggregate-hv-g1h1-v6), not a validation claim.
//
// Reads the 18 cavity-analyzer outputs of protocol item 1, WP0's campaign readout (restored copy),
// the collection's owner manifest, the November 12 triage and WP0's table.json (for the readout's
// pin); applies items 2 to 5 and writes table.json. Every check of item 4 fails the scorer by name:
// the table is still written, with both verdicts "no verdict", and the process exits 1.
//
//   node score.mjs --repo <repoRoot> --readout <campaign-readout.json> --analysis-dir <dir>
//                  --manifest <owner manifest> --triage <triage.json> --wp0-table <table.json>
//                  --out <table.json>
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";

const PROTOCOL = {
  document: "docs/plans/phase10-two-month-program-nov30.md",
  section: "WP7 lead 1 protocol: central-filling blocks A and B (registered 2026-12-06, before any block A or B result is read)",
  registrationCommit: "f9e492e57e1552d22df0a29bfd680ab83904b1ef",
};
const LABEL = "Development evidence about one implementation (aggregate-hv-g1h1-v6), not a validation claim.";
const REGISTERED = {
  manifestSha256: "9b4d7f36dcd9b8e9fe64214977e3ae3bd31797e0defd7425d3696cffed9e4741",
  triageSha256: "1f2ba79504521197f57907ad40db71fefa21e2cb79c858180e839cd81487c006",
  readoutBytes: 19100273,
  readoutSha256: "2d23b1f319acc038d5b1dc4482ae5b1b88b7ad4075a63b991055f0f410ec5a50",
};
const MANIFEST_PREFIX = "collections/hil-central-filling/2026-11-11/payload/";
const RESTORE_MARKER = "out/restores/hil-central-filling-2026-11-11/";
const TEMPS = [{ key: "4p5", tempC: -4.5 }, { key: "5", tempC: -5 }];
const WIDTHS = [3, 4];
const A_CUTOFFS = [{ key: "2", s: 2 }, { key: "2p25", s: 2.25 }, { key: "2p5", s: 2.5 }, { key: "2p75", s: 2.75 },
  { key: "3", s: 3 }, { key: "4", s: 4 }];
const B_CUTOFFS = A_CUTOFFS.filter((cutoff) => ["2p25", "2p5", "2p75"].includes(cutoff.key));
const CFL = { a: 0.025, b: 0.0125 };
const DX_UM = 0.35;
const SIZE_UM = 9.8;
const REGION_SITES = 14;
const PLANE_TOLERANCE = 1e-9;
const ADVANCING_PLANES = 2;
const FORECASTS = {
  F80: { text: "Block A's prediction is missed: width-4 rows with an unfilled center at the switch exist, and none reads \"advancing\"", confidence: 0.85 },
  F81: { text: "Block B reads \"met\": all 12 CFL pairs share their class", confidence: 0.45 },
};
const rowId = (block, t, w, s) => `cf11-hil-${block}-t${t}-w${w}-s${s}`;

// ---------------------------------------------------------------------------------------------
// Arguments and inputs.
const args = process.argv.slice(2);
const option = (name) => {
  const at = args.indexOf(name);
  if (at < 0 || at + 1 >= args.length) throw new Error(`missing ${name}`);
  return args[at + 1];
};
const repo = resolve(option("--repo"));
const outPath = resolve(option("--out"));
if (existsSync(outPath)) throw new Error(`${outPath} exists; refusing to overwrite`);
const inputs = [];
function readJson(path, role) {
  const bytes = readFileSync(path);
  const identity = { role, path: resolve(path), bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
  inputs.push(identity);
  return { json: JSON.parse(bytes.toString("utf8")), identity };
}
const readout = readJson(option("--readout"), "campaign readout (WP0, restored from hil-central-filling@2026-11-11)");
const manifest = readJson(option("--manifest"), "owner manifest of hil-central-filling@2026-11-11");
const triage = readJson(option("--triage"), "November 12 central-filling triage (check 5 only)");
const wp0Table = readJson(option("--wp0-table"), "WP0 table.json (the readout's pin)");
const analysisDir = resolve(option("--analysis-dir"));

/** The 18 calls of item 1, with the rows each must hold. */
const CALLS = [];
for (const t of TEMPS) {
  CALLS.push({ name: `a-t${t.key}`, kind: "A cohort", t, rows: WIDTHS.flatMap((w) => A_CUTOFFS.map((c) => rowId("a", t.key, w, c.key))) });
}
for (const t of TEMPS) for (const c of A_CUTOFFS) {
  CALLS.push({ name: `a-pair-t${t.key}-s${c.key}`, kind: "A pair", t, cutoff: c, rows: WIDTHS.map((w) => rowId("a", t.key, w, c.key)) });
}
for (const t of TEMPS) for (const w of WIDTHS) {
  CALLS.push({ name: `b-t${t.key}-w${w}`, kind: "B cohort", t, width: w,
    rows: [...B_CUTOFFS.map((c) => rowId("a", t.key, w, c.key)), ...B_CUTOFFS.map((c) => rowId("b", t.key, w, c.key))] });
}
if (CALLS.length !== 18) throw new Error(`expected 18 calls, built ${CALLS.length}`);
const reports = new Map(CALLS.map((call) => [call.name,
  readJson(join(analysisDir, `${call.name}.json`), `cavity analyzer, ${call.kind} ${call.name} (post-phase10-cavity-analysis.ts rows)`).json]));

/** Every row id of blocks A and B, with its registered operands. */
const ROWS = [];
for (const block of ["a", "b"]) for (const t of TEMPS) for (const w of WIDTHS) {
  for (const c of block === "a" ? A_CUTOFFS : B_CUTOFFS) ROWS.push({ id: rowId(block, t.key, w, c.key), block, t, width: w, cutoff: c });
}
if (ROWS.length !== 36) throw new Error(`expected 36 rows, built ${ROWS.length}`);
const registeredRow = new Map(ROWS.map((row) => [row.id, row]));

// ---------------------------------------------------------------------------------------------
// Helpers over the analyzer's output and the readout's rows.
const checks = [];
const check = (id, name, passed, detail) => {
  checks.push({ id, name, passed: Boolean(passed), detail });
  return Boolean(passed);
};
const analyzerRow = (report, id) => report.rows.find((row) => row.rowId === id) ?? null;
const frameAt = (arow, cycle) => {
  const frame = arow.analysis.frames.find((value) => value.cycle === cycle);
  if (frame === undefined) throw new Error(`${arow.rowId}: no analyzer frame at cycle ${cycle}`);
  return frame;
};
const regionOffset = (row) => Math.floor(row.seedThickness / 2) + 1;
/** Region occupancy from the analyzer frame: the probe is the region's own hex ball (item 3). */
function occupancy(frame, row) {
  const z0 = regionOffset(row);
  const count = (offset) => frame.geometry.layers.find((layer) => layer.offset === offset)?.probeOccupiedCount ?? 0;
  const sites = 2 * frame.geometry.probe.siteCount;
  const attached = count(-z0) + count(z0);
  return { attached, sites, fraction: attached / sites };
}
const depth = (frame) => frame.enclosureWitnesses.maxStraightOpenDepthBelowAxialEnvelopeUm;
function stateSummary(frame, row) {
  if (frame === null) return null;
  const spans = frame.geometry.spans;
  return { cycle: frame.cycle, simTimeSeconds: frame.simTimeSeconds, attachedCount: frame.attachedCount, extent: frame.extent,
    F_occ: occupancy(frame, row), D: depth(frame), straightOpenLayers: frame.enclosureWitnesses.straightAxiallyOpenLayers,
    laterallyEnclosedLayers: frame.enclosureWitnesses.laterallyEnclosedLayers, waistUm: frame.geometry.waist.inclusiveThicknessUm,
    spansCells: spans === null ? null : { i: spans.i.inclusiveCells, j: spans.j.inclusiveCells, k: spans.k.inclusiveCells } };
}
function intervalSummary(interval, dxUm) {
  const advanceUm = interval.postCutoff.maxTipAdvanceWhileOpenUm;
  const planes = advanceUm / dxUm;
  const n = Math.round(planes);
  return { offset: interval.offset, side: interval.side, origin: interval.postCutoff.origin,
    startCycle: interval.start.cycle, startSimTimeSeconds: interval.start.simTimeSeconds,
    endExclusiveCycle: interval.endExclusive?.cycle ?? null, endExclusiveSimTimeSeconds: interval.endExclusive?.simTimeSeconds ?? null,
    openAtStop: interval.endExclusive === null, advanceUm, planesUnrounded: planes, n,
    wholePlane: Math.abs(planes - n) <= PLANE_TOLERANCE,
    maxDepthBelowAxialEnvelopeUm: interval.postCutoff.maxDepthBelowAxialEnvelopeUm,
    axisOccupiedAtWitnessLoss: interval.postCutoff.axisOccupiedAtWitnessLoss ?? null };
}
/** Item 3's class, the first that applies. */
function classify(original) {
  if (original.some((interval) => interval.n >= ADVANCING_PLANES)) return "advancing";
  if (original.some((interval) => interval.openAtStop)) return "survives";
  if (original.length > 0) return "closed";
  return "absent at the cutoff";
}
const readoutRows = new Map(readout.json.rows.map((row) => [row.rowId, row]));
const stateOf = (readoutRow, directory) => readoutRow.retainedObservations.states.find((state) => state.source.directory === directory);
const labelOf = (readoutRow, name) => readoutRow.retainedObservations.labels.find((label) => label.label === name) ?? null;
function localFill(cells) {
  const value = (cell) => (cell.attached ? 1 : cell.fill);
  const unattached = cells.filter((cell) => !cell.attached).map((cell) => cell.fill);
  return { F_fill: cells.reduce((sum, cell) => sum + value(cell), 0) / cells.length, cells: cells.length,
    attached: cells.filter((cell) => cell.attached).length,
    unattachedFill: unattached.length === 0 ? null : { min: Math.min(...unattached), max: Math.max(...unattached),
      mean: unattached.reduce((sum, fill) => sum + fill, 0) / unattached.length } };
}

/** Every per-row measure of item 3 from one call; the quantities do not depend on the call. */
function measure(report, callName, id) {
  const arow = analyzerRow(report, id);
  if (arow === null) throw new Error(`${callName}: row ${id} missing`);
  if (arow.status !== "complete" || arow.analysis === null) {
    return { rowId: id, call: callName, analyzerStatus: arow.status, exitCode: arow.exitCode ?? null, analyzed: false };
  }
  const a = arow.analysis;
  const row = a.row;
  const history = a.basalWidthHistory;
  const switchFrame = frameAt(arow, history.boundaryFrameCycle);
  const size = a.sizeSelections.find((value) => value.targetCenterSpanUm === SIZE_UM) ?? null;
  const sizeFrame = size === null || size.selectedCycle === null ? null : frameAt(arow, size.selectedCycle);
  const initialFrame = frameAt(arow, 0);
  const terminalFrame = frameAt(arow, a.result.cycles);
  const original = history.originalOpeningIntervals.map((interval) => intervalSummary(interval, row.dxUm));
  const fresh = history.newPostCutoffOpeningIntervals.map((interval) => intervalSummary(interval, row.dxUm));
  return {
    rowId: id, call: callName, analyzerStatus: arow.status, exitCode: arow.exitCode ?? null, analyzed: true,
    operands: { tempC: row.tempC, widthCells: row.experimentalBasalWidthCells, history: row.experimentalBasalWidthHistory ?? null,
      cflFill: row.cflFill, dxUm: row.dxUm, dimsN: row.dimsN, seedRadius: row.seedRadius, seedThickness: row.seedThickness },
    switch: { cycle: switchFrame.cycle, simTimeSeconds: switchFrame.simTimeSeconds,
      actualSwitchTimeSeconds: history.actualSwitchTimeSeconds, cutoffBoundary: history.cutoffBoundary,
      ...stateSummary(switchFrame, row) },
    centerAtSwitch: occupancy(switchFrame, row).attached < occupancy(switchFrame, row).sites ? "unfilled" : "filled",
    original, newPostSwitch: fresh,
    maxOriginalN: original.length === 0 ? null : Math.max(...original.map((interval) => interval.n)),
    class: classify(original),
    initial: stateSummary(initialFrame, row),
    size: size === null ? null : { ...size, state: stateSummary(sizeFrame, row),
      waistAddedOverSeedUm: sizeFrame === null ? null : sizeFrame.geometry.waist.inclusiveThicknessUm - initialFrame.geometry.waist.inclusiveThicknessUm },
    terminal: { cycle: a.result.cycles, simTimeSeconds: a.result.simTimeSeconds, extent: a.result.extent ?? null,
      stopReason: a.result.stopReason ?? null, admissible: a.result.admissible ?? null, state: stateSummary(terminalFrame, row) },
    commonAge: a.physicalTimeSelections.map((selection) => ({ fraction: selection.fraction, requestedTimeSeconds: selection.requestedTimeSeconds,
      exactEventTime: selection.exactEventTime,
      atOrBefore: stateSummary(frameAt(arow, selection.atOrBefore.cycle), row),
      nextEvent: selection.nextEvent === null ? null : stateSummary(frameAt(arow, selection.nextEvent.cycle), row) })),
    sourceCount: a.sources.length,
    whole: { maxTipAdvanceWhileOpenUm: Math.max(0, ...a.straightOpenPlaneIntervals.map((interval) => interval.maxTipAdvanceWhileOpenUm)),
      maxDepthBelowAxialEnvelopeUm: Math.max(0, ...a.straightOpenPlaneIntervals.map((interval) => interval.maxDepthBelowAxialEnvelopeUm)),
      intervals: a.straightOpenPlaneIntervals.length },
  };
}

// ---------------------------------------------------------------------------------------------
// Per-row measures: A rows from their A cohort call, B rows from their B cohort call.
const homeCall = (row) => row.block === "a" ? `a-t${row.t.key}` : `b-t${row.t.key}-w${row.width}`;
const rows = {};
for (const row of ROWS) rows[row.id] = measure(reports.get(homeCall(row)), homeCall(row), row.id);

// Readout status, local fill and check 2 (two paths agree).
for (const row of ROWS) {
  const m = rows[row.id];
  const r = readoutRows.get(row.id);
  m.readout = r === undefined ? { status: "missing from readout" } : {
    status: r.status, stopReason: r.stopReason ?? r.checked?.stopReason ?? null,
    terminalCycle: r.reconstruction?.terminal?.cycle ?? null, terminalSimTimeSeconds: r.reconstruction?.terminal?.simTimeSeconds ?? null,
    extent: r.reconstruction?.terminal?.extent ?? r.checked?.extent ?? null, missingLabels: r.retainedObservations?.missingLabels ?? null };
  m.scored = m.analyzed && m.readout.status === "size-endpoint" && m.size !== null && m.size.selectedCycle !== null;
  if (r === undefined || !m.analyzed) {
    check("2", `switch, region occupancy and terminal agree across the analyzer and the readout: ${row.id}`, false,
      { analyzed: m.analyzed, inReadout: r !== undefined });
    continue;
  }
  const last = labelOf(r, "width-last-active");
  const terminalLabel = labelOf(r, "terminal");
  const switchState = last === null ? undefined : stateOf(r, last.states.at(-1).directory);
  m.localFill = switchState === undefined ? null : { source: "campaign readout, decoded retained full state at the switch",
    tick: switchState.tick, simTimeSeconds: switchState.simTimeSeconds, ...localFill(switchState.centralCells) };
  const terminalTick = terminalLabel?.states.at(-1).tick ?? null;
  const detail = {
    switch: { analyzer: [m.switch.cycle, m.switch.simTimeSeconds], readout: switchState === undefined ? null : [switchState.tick, switchState.simTimeSeconds] },
    regionAttached: { fromEvents: m.switch.F_occ.attached, fromState: switchState?.centralAttachedCount ?? null },
    regionSites: { analyzer: m.switch.F_occ.sites, readoutCentralCells: switchState?.centralCells.length ?? null,
      readoutCentralRegionSites: r.retainedObservations.centralRegionSites },
    terminal: { label: terminalTick, reconstruction: [r.reconstruction?.terminal?.cycle ?? null, r.reconstruction?.terminal?.simTimeSeconds ?? null],
      analyzer: [m.terminal.cycle, m.terminal.simTimeSeconds] },
  };
  check("2", `switch, region occupancy and terminal agree across the analyzer and the readout: ${row.id}`,
    switchState !== undefined && switchState.tick === m.switch.cycle && switchState.simTimeSeconds === m.switch.simTimeSeconds &&
    switchState.centralAttachedCount === m.switch.F_occ.attached &&
    m.switch.F_occ.sites === REGION_SITES && switchState.centralCells.length === REGION_SITES &&
    r.retainedObservations.centralRegionSites === REGION_SITES &&
    terminalTick === m.terminal.cycle && r.reconstruction.terminal.cycle === m.terminal.cycle &&
    r.reconstruction.terminal.simTimeSeconds === m.terminal.simTimeSeconds, detail);
}

// Whole planes (item 3) and the same row quantities in every call that holds the row.
const allIntervals = ROWS.flatMap((row) => rows[row.id].analyzed ? [...rows[row.id].original, ...rows[row.id].newPostSwitch].map((interval) => ({ rowId: row.id, ...interval })) : []);
check("n", "every post-switch tip advance is a whole number of planes (within 1e-9)",
  allIntervals.every((interval) => interval.wholePlane),
  { intervals: allIntervals.length, offWhole: allIntervals.filter((interval) => !interval.wholePlane) });
const fingerprint = (m) => m.analyzed ? JSON.stringify([m.switch.cycle, m.switch.simTimeSeconds, m.switch.F_occ, m.original, m.newPostSwitch,
  m.class, m.size?.selectedCycle ?? null, m.terminal.cycle, m.terminal.simTimeSeconds]) : `unanalyzed:${m.analyzerStatus}`;
const crossCall = [];
for (const call of CALLS) for (const id of call.rows) {
  const other = measure(reports.get(call.name), call.name, id);
  if (fingerprint(other) !== fingerprint(rows[id])) crossCall.push({ rowId: id, call: call.name, home: rows[id].call });
}
check("2", "every row's switch, intervals, class, size and terminal are the same in every call that holds it",
  crossCall.length === 0, { comparedRowCalls: CALLS.reduce((sum, call) => sum + call.rows.length, 0), differing: crossCall });

// ---------------------------------------------------------------------------------------------
// Check 1: inputs.
const manifestFiles = new Map(manifest.json.files.map((file) => [file.path, file]));
const sourceProblems = [];
let sourcesChecked = 0;
for (const call of CALLS) for (const arow of reports.get(call.name).rows) {
  const sources = arow.analysis?.sources ?? arow.sources ?? [];
  if (sources.length === 0) sourceProblems.push({ call: call.name, rowId: arow.rowId, problem: "no sources recorded" });
  for (const source of sources) {
    sourcesChecked += 1;
    const normalized = source.path.replace(/\\/g, "/");
    const at = normalized.indexOf(RESTORE_MARKER);
    if (at < 0) { sourceProblems.push({ call: call.name, rowId: arow.rowId, path: source.path, problem: "outside the restore" }); continue; }
    const entry = manifestFiles.get(MANIFEST_PREFIX + normalized.slice(at + RESTORE_MARKER.length));
    if (entry === undefined) { sourceProblems.push({ call: call.name, rowId: arow.rowId, path: source.path, problem: "not in the owner manifest" }); continue; }
    if (entry.bytes !== source.byteLength || entry.sha256 !== source.sha256) {
      sourceProblems.push({ call: call.name, rowId: arow.rowId, path: source.path, problem: "bytes or SHA-256 differ",
        manifest: [entry.bytes, entry.sha256], source: [source.byteLength, source.sha256] });
    }
  }
}
check("1", "every analyzer source equals its owner-manifest entry", sourceProblems.length === 0 && sourcesChecked > 0,
  { sourcesChecked, problems: sourceProblems });
const readoutPin = wp0Table.json.inputs.find((input) => input.role.startsWith("campaign readout")) ?? null;
check("1", "the readout equals WP0's pin and the registered digest",
  readoutPin !== null && readout.identity.bytes === readoutPin.bytes && readout.identity.sha256 === readoutPin.sha256 &&
  readout.identity.bytes === REGISTERED.readoutBytes && readout.identity.sha256 === REGISTERED.readoutSha256,
  { readout: [readout.identity.bytes, readout.identity.sha256], wp0Pin: readoutPin === null ? null : [readoutPin.bytes, readoutPin.sha256] });
check("1", "the owner manifest and the triage equal their registered digests",
  manifest.identity.sha256 === REGISTERED.manifestSha256 && triage.identity.sha256 === REGISTERED.triageSha256,
  { manifest: manifest.identity.sha256, triage: triage.identity.sha256 });
const outputProvenance = CALLS.map((call) => ({ call: call.name, analysisGitHead: reports.get(call.name).provenance?.analysisGitHead ?? null,
  analysisWorktreeDirty: reports.get(call.name).provenance?.analysisWorktreeDirty ?? null }));
check("1", "every analyzer output was written at the registration commit in a clean worktree",
  outputProvenance.every((value) => value.analysisGitHead === PROTOCOL.registrationCommit && value.analysisWorktreeDirty === false),
  outputProvenance);

// ---------------------------------------------------------------------------------------------
// Check 3: matching.
for (const call of CALLS) {
  const report = reports.get(call.name);
  const group = report.groups.length === 1 ? report.groups[0] : null;
  const expectedDiffering = call.kind === "B cohort" ? ["cflFill"] : [];
  const differing = group?.facetFactorial.differingFields ?? null;
  check("3", `call holds exactly its rows as one group, differing only in ${expectedDiffering.length === 0 ? "nothing recorded" : "cflFill"}: ${call.name}`,
    group !== null && JSON.stringify([...group.requestedRowIds].sort()) === JSON.stringify([...call.rows].sort()) &&
    JSON.stringify([...report.rows.map((row) => row.rowId)].sort()) === JSON.stringify([...call.rows].sort()) &&
    JSON.stringify(differing) === JSON.stringify(expectedDiffering),
    { groups: report.groups.length, requestedRowIds: group?.requestedRowIds ?? null, differingFields: differing });
}
for (const row of ROWS) {
  const m = rows[row.id];
  const o = m.operands;
  check("3", `row operands match its id: ${row.id}`,
    m.analyzed && o.tempC === row.t.tempC && o.widthCells === row.width && o.cflFill === CFL[row.block] &&
    o.history?.mode === "early-only" && o.history?.cutoffSeconds === row.cutoff.s && o.dxUm === DX_UM &&
    o.seedRadius === 2 && o.seedThickness === 1 && o.dimsN === 64,
    { operands: o ?? null, registered: { tempC: row.t.tempC, width: row.width, cflFill: CFL[row.block], cutoffSeconds: row.cutoff.s } });
}

// ---------------------------------------------------------------------------------------------
// Item 5: verdicts, as functions so that the negative controls run the same code.
function verdictA(measures) {
  const aRows = ROWS.filter((row) => row.block === "a");
  const width4 = aRows.filter((row) => row.width === 4).map((row) => measures[row.id]);
  const scored4 = width4.filter((m) => m.scored);
  const unfilled = scored4.filter((m) => m.centerAtSwitch === "unfilled");
  const advancing = unfilled.filter((m) => m.class === "advancing");
  const unscored = aRows.map((row) => measures[row.id]).filter((m) => !m.scored).map((m) => m.rowId);
  const verdict = advancing.length > 0 ? "met" : unscored.length > 0 ? "incomplete" : unfilled.length === 0 ? "untestable" : "missed";
  return { verdict, width4UnfilledAtSwitch: unfilled.map((m) => m.rowId), width4UnfilledAdvancing: advancing.map((m) => m.rowId), unscoredARows: unscored };
}
function pairReading(left, right) {
  if (!left.scored || !right.scored) return "incomplete";
  if (left.class === right.class) return "same class";
  if ((left.class === "advancing") === (right.class === "advancing")) return "same on advancing";
  return "disagree";
}
function verdictB(measures) {
  const pairs = [];
  for (const t of TEMPS) for (const w of WIDTHS) for (const c of B_CUTOFFS) {
    const a = measures[rowId("a", t.key, w, c.key)];
    const b = measures[rowId("b", t.key, w, c.key)];
    pairs.push({ tempC: t.tempC, width: w, cutoffSeconds: c.s, a: a.rowId, b: b.rowId, classes: [a.class ?? null, b.class ?? null],
      reading: pairReading(a, b) });
  }
  const readings = pairs.map((pair) => pair.reading);
  const verdict = readings.includes("disagree") ? "missed" : readings.includes("incomplete") ? "incomplete" :
    readings.includes("same on advancing") ? "partial" : "met";
  return { verdict, pairs };
}
const blockA = verdictA(rows);
const blockB = verdictB(rows);

// Check 4: executed negative controls, on copies.
const copy = (value) => JSON.parse(JSON.stringify(value));
const reclassify = (m) => { m.class = classify(m.original); m.maxOriginalN = m.original.length === 0 ? null : Math.max(...m.original.map((i) => i.n)); return m; };
const injected = { offset: 99, side: "upper", origin: "open-at-cutoff-boundary", openAtStop: false, n: ADVANCING_PLANES, wholePlane: true, injected: true };
const controls = [];
{
  const scenario = copy(rows);
  const unfilled4 = ROWS.filter((row) => row.block === "a" && row.width === 4).map((row) => scenario[row.id])
    .filter((m) => m.scored && m.centerAtSwitch === "unfilled");
  let expected = null;
  let result = null;
  if (blockA.verdict === "missed" && unfilled4.length > 0) {
    unfilled4[0].original.push({ ...injected });
    reclassify(unfilled4[0]);
    expected = "met";
    result = verdictA(scenario).verdict;
  } else if (blockA.verdict === "met") {
    for (const m of unfilled4) { m.original = m.original.map((i) => ({ ...i, n: Math.min(i.n, 1) })); reclassify(m); }
    expected = "missed";
    result = verdictA(scenario).verdict;
  }
  controls.push({ name: "advancing injected into (or removed from) the unfilled-center width-4 rows flips A",
    executed: expected !== null, expected, result, passed: expected === null || result === expected,
    notExecutableBecause: expected === null ? `A reads ${blockA.verdict}` : null });
}
for (const [label, pick] of [
  ["a filled-center width-4 row", (m, row) => row.block === "a" && row.width === 4 && m.scored && m.centerAtSwitch === "filled"],
  ["a width-3 row", (m, row) => row.block === "a" && row.width === 3 && m.scored],
]) {
  const scenario = copy(rows);
  const target = ROWS.find((row) => pick(scenario[row.id], row));
  if (target === undefined) {
    controls.push({ name: `advancing injected into ${label} leaves A unchanged`, executed: false, expected: blockA.verdict, result: null,
      passed: true, notExecutableBecause: `no ${label}` });
    continue;
  }
  scenario[target.id].original.push({ ...injected });
  reclassify(scenario[target.id]);
  const result = verdictA(scenario).verdict;
  controls.push({ name: `advancing injected into ${label} leaves A unchanged`, executed: true, target: target.id,
    expected: blockA.verdict, result, passed: result === blockA.verdict });
}
{
  // The first scored pair that does not already disagree, so that the change can make it disagree.
  const candidate = blockB.pairs.find((pair) => pair.reading === "same class" || pair.reading === "same on advancing") ?? null;
  if (candidate === null) {
    controls.push({ name: "changing one B row's class makes its pair disagree and B missed", executed: false,
      expected: ["disagree", "missed"], result: null, passed: true, notExecutableBecause: "no scored pair that does not already disagree" });
  } else {
    const scenario = copy(rows);
    const target = scenario[candidate.b];
    if (target.class === "advancing") target.original = []; else target.original.push({ ...injected });
    reclassify(target);
    const result = verdictB(scenario);
    const pair = result.pairs.find((value) => value.b === target.rowId);
    controls.push({ name: "changing one B row's class makes its pair disagree and B missed", executed: true, target: target.rowId,
      changedTo: target.class, expected: ["disagree", "missed"], result: [pair.reading, result.verdict],
      passed: pair.reading === "disagree" && result.verdict === "missed" });
  }
}
{
  const m = rows[rowId("a", TEMPS[0].key, WIDTHS[0], B_CUTOFFS[0].key)];
  const reading = pairReading(m, m);
  controls.push({ name: "a row paired with itself reads same class", executed: true, target: m.rowId, expected: "same class",
    result: reading, passed: reading === "same class" });
}
for (const control of controls) check("4", `negative control: ${control.name}`, control.passed, control);

// ---------------------------------------------------------------------------------------------
// Check 5: the triage.
const triageRows = new Map(triage.json.rows.map((row) => [row.id, row]));
const triageComparison = [];
for (const row of ROWS) {
  const m = rows[row.id];
  const t = triageRows.get(row.id);
  if (t === undefined || !m.analyzed) {
    check("5", `triage switch identity: ${row.id}`, false, { inTriage: t !== undefined, analyzed: m.analyzed });
    continue;
  }
  const identity = { switchTick: [t.switchTick, m.switch.cycle], switchTimeSeconds: [t.switchTimeSeconds, m.switch.simTimeSeconds],
    centralAttachedAtSwitch: [t.centralAttachedAtSwitch, m.switch.F_occ.attached] };
  check("5", `triage switch identity: ${row.id}`, Object.values(identity).every(([left, right]) => left === right), identity);
  const terminalState = m.terminal.state;
  const maxOrNull = (values) => values.length === 0 ? null : Math.max(...values);
  const analogs = {
    maximumTipAdvanceWhileOpenUm: [t.maximumTipAdvanceWhileOpenUm, m.whole.maxTipAdvanceWhileOpenUm, "largest tip advance while open over every interval of the history"],
    originalOpeningMaxAdvanceAfterSwitchUm: [t.originalOpeningMaxAdvanceAfterSwitchUm, maxOrNull(m.original.map((i) => i.advanceUm)), "largest post-switch tip advance over the original intervals"],
    maximumOpenDepthUm: [t.maximumOpenDepthUm, m.whole.maxDepthBelowAxialEnvelopeUm, "largest depth below the axial envelope over every interval"],
    originalOpeningLatestLossSeconds: [t.originalOpeningLatestLossSeconds,
      m.original.length === 0 || m.original.some((i) => i.openAtStop) ? null : Math.max(...m.original.map((i) => i.endExclusiveSimTimeSeconds)),
      "latest loss among the original intervals; null when none existed or one survives"],
    centralMeanFillAtSwitch: [t.centralMeanFillAtSwitch, m.localFill?.F_fill ?? null, "F_fill, attached cells counting 1"],
    terminalAxialCenterSpanUm: [t.terminalAxialCenterSpanUm, terminalState?.spansCells === null || terminalState === null ? null : (terminalState.spansCells.k - 1) * DX_UM, "(terminal k span - 1) x 0.35 um"],
    terminalWaistPlanes: [t.terminalWaistPlanes, terminalState === null ? null : terminalState.waistUm / DX_UM, "terminal waist thickness / 0.35 um"],
    terminalEnclosedPlanes: [t.terminalEnclosedPlanes, terminalState?.laterallyEnclosedLayers ?? null, "terminal laterally enclosed layers"],
    terminalOccupancy: [t.terminalOccupancy, terminalState?.F_occ.attached ?? null, "terminal region attached count (14 sites)"],
  };
  triageComparison.push({ rowId: row.id, fields: Object.fromEntries(Object.entries(analogs).map(([key, [triageValue, analog, definition]]) =>
    [key, { triage: triageValue ?? null, analyzerAnalog: analog, analogDefinition: definition,
      equal: JSON.stringify(triageValue ?? null) === JSON.stringify(analog) }])) });
}

// ---------------------------------------------------------------------------------------------
// Reported, not deciding: cohorts, pairs and per-temperature summaries.
const cohort = (call) => {
  const report = reports.get(call.name);
  return { call: call.name, kind: call.kind, rows: call.rows, commonTerminalTimeSeconds: report.groups[0]?.commonTerminalTimeSeconds ?? null,
    samples: call.rows.map((id) => {
      const m = measure(report, call.name, id);
      return { rowId: id, commonAge: m.analyzed ? m.commonAge : null };
    }) };
};
const cohorts = CALLS.filter((call) => call.kind !== "A pair").map(cohort);
const aPairs = CALLS.filter((call) => call.kind === "A pair").map((call) => {
  const report = reports.get(call.name);
  const T_pair = report.groups[0]?.commonTerminalTimeSeconds ?? null;
  return { call: call.name, tempC: call.t.tempC, cutoffSeconds: call.cutoff.s, T_pair,
    rows: call.rows.map((id) => {
      const m = measure(report, call.name, id);
      if (!m.analyzed) return { rowId: id, analyzed: false };
      const end = m.commonAge.find((sample) => sample.fraction === 1);
      const from = m.switch;
      const to = end.atOrBefore;
      return { rowId: id, width: registeredRow.get(id).width, switch: { cycle: from.cycle, simTimeSeconds: from.simTimeSeconds },
        windowEnd: { cycle: to.cycle, simTimeSeconds: to.simTimeSeconds, nextEvent: end.nextEvent === null ? null : { cycle: end.nextEvent.cycle, simTimeSeconds: end.nextEvent.simTimeSeconds } },
        addedSpanCells: { i: to.spansCells.i - from.spansCells.i, j: to.spansCells.j - from.spansCells.j, k: to.spansCells.k - from.spansCells.k },
        addedSpanUm: { i: (to.spansCells.i - from.spansCells.i) * DX_UM, j: (to.spansCells.j - from.spansCells.j) * DX_UM, k: (to.spansCells.k - from.spansCells.k) * DX_UM },
        addedAttachedCount: to.attachedCount - from.attachedCount,
        atWindowEnd: { D: to.D, waistUm: to.waistUm, straightOpenLayers: to.straightOpenLayers, F_occ: to.F_occ } };
    }) };
});
const perTemperature = TEMPS.map((t) => ({ tempC: t.tempC,
  width4: A_CUTOFFS.map((c) => {
    const m = rows[rowId("a", t.key, 4, c.key)];
    return { cutoffSeconds: c.s, rowId: m.rowId, F_occAttached: m.switch?.F_occ.attached ?? null, centerAtSwitch: m.centerAtSwitch ?? null,
      class: m.class ?? null, maxOriginalN: m.maxOriginalN ?? null };
  }),
  width4FilledCutoffs: A_CUTOFFS.filter((c) => rows[rowId("a", t.key, 4, c.key)].centerAtSwitch === "filled").map((c) => c.s),
  width3: A_CUTOFFS.map((c) => {
    const m = rows[rowId("a", t.key, 3, c.key)];
    return { cutoffSeconds: c.s, rowId: m.rowId, F_occAttached: m.switch?.F_occ.attached ?? null, centerAtSwitch: m.centerAtSwitch ?? null,
      class: m.class ?? null, maxOriginalN: m.maxOriginalN ?? null };
  }) }));
const bPairDetail = blockB.pairs.map((pair) => {
  const a = rows[pair.a];
  const b = rows[pair.b];
  const call = reports.get(`b-t${pair.tempC === -4.5 ? "4p5" : "5"}-w${pair.width}`);
  const T_B = call.groups[0]?.commonTerminalTimeSeconds ?? null;
  const atT = (m) => m.analyzed ? measure(call, "b", m.rowId).commonAge.find((sample) => sample.fraction === 1) : null;
  const bracket = (m) => m.analyzed ? {
    lastUpdateStartingBeforeCutoff: m.switch.cutoffBoundary.lastUpdateStartingBeforeCutoff,
    firstUpdateStartingAtOrAfterCutoff: m.switch.cutoffBoundary.firstUpdateStartingAtOrAfterCutoff } : null;
  return { ...pair, T_B,
    switch: { a: a.switch === undefined ? null : [a.switch.cycle, a.switch.simTimeSeconds], b: b.switch === undefined ? null : [b.switch.cycle, b.switch.simTimeSeconds],
      differenceSeconds: a.switch === undefined || b.switch === undefined ? null : b.switch.simTimeSeconds - a.switch.simTimeSeconds,
      brackets: { a: bracket(a), b: bracket(b) } },
    F_occAttached: [a.switch?.F_occ.attached ?? null, b.switch?.F_occ.attached ?? null],
    D_atT_B: [atT(a)?.atOrBefore.D ?? null, atT(b)?.atOrBefore.D ?? null],
    D_atSize: [a.size?.state?.D ?? null, b.size?.state?.D ?? null],
    maxOriginalN: [a.maxOriginalN ?? null, b.maxOriginalN ?? null],
    originalIntervals: [a.original?.length ?? null, b.original?.length ?? null] };
});
const rowsWithLargestN1 = ROWS.filter((row) => rows[row.id].maxOriginalN === 1).map((row) => row.id);
const classCensus = Object.fromEntries(["advancing", "survives", "closed", "absent at the cutoff"].map((name) =>
  [name, ROWS.filter((row) => rows[row.id].class === name).map((row) => row.id)]));

// ---------------------------------------------------------------------------------------------
// Verdicts, forecasts and output.
const allChecksPassed = checks.every((value) => value.passed);
const failed = checks.filter((value) => !value.passed).map((value) => `${value.id}: ${value.name}`);
const finalA = allChecksPassed ? blockA.verdict : "no verdict";
const finalB = allChecksPassed ? blockB.verdict : "no verdict";
const git = (...a) => execFileSync("git", a, { cwd: repo, encoding: "utf8" }).trim();
const table = {
  schema: "phase10-lead1-blocks-ab-table-v1",
  label: LABEL,
  protocol: PROTOCOL,
  scope: "Within-model comparison of 36 coarse rows (N64, 0.35 um, seed 2/1) of one implementation; not physical causality, continuum convergence, domain independence or a validation claim. Phase 7 stays on hold.",
  definitions: {
    switch: "First completed state at or after the row's cutoff (analyzer basalWidthHistory.boundaryFrameCycle; readout width-last-active label's last state).",
    region: "Hex radius <= 1 on z offsets +-1: 14 sites. F_occ from the analyzer frame's probeOccupiedCount; F_fill from the readout's centralCells, attached counting 1.",
    centerAtSwitch: "unfilled when F_occ < 1 at the switch, filled when F_occ = 1.",
    n: "postCutoff.maxTipAdvanceWhileOpenUm / 0.35 um for an original interval (open at the switch): planes by which that side's tip advanced after the switch while the interval stayed open.",
    class: "advancing (some original interval with n >= 2, more than one coarse cell, the triage's boundary); survives (some original interval open at the stop); closed (original intervals existed and all ended); absent at the cutoff (none existed). The first that applies.",
    verdictA: "met if some width-4 row with an unfilled center at its switch reads advancing; missed if such rows exist and none does; untestable if none exists; incomplete if an A row is unscored and A is not met.",
    verdictB: "Each CFL pair reads same class, same on advancing, or disagree; B is met if every pair reads same class, partial if none disagrees but some differ in class, missed if any disagrees; incomplete if a pair has an unscored row and B is not missed.",
    commonAge: "The call's commonTerminalTimeSeconds (minimum terminal age of its rows); samples at fractions 0, .25, .5, .75 and 1, each at-or-before with its next-event state.",
  },
  checks,
  allChecksPassed,
  failedChecks: failed,
  verdicts: {
    A: finalA, B: finalB,
    provisional: allChecksPassed ? null : { A: blockA.verdict, B: blockB.verdict },
  },
  blockA: { ...blockA, verdict: finalA, perTemperature, aPairs },
  blockB: { ...blockB, verdict: finalB, pairs: bPairDetail },
  census: { classes: classCensus, rowsWithLargestN1, scoredRows: ROWS.filter((row) => rows[row.id].scored).length,
    unscoredRows: ROWS.filter((row) => !rows[row.id].scored).map((row) => ({ rowId: row.id, analyzerStatus: rows[row.id].analyzerStatus, readout: rows[row.id].readout })) },
  cohorts,
  // Each row's common-age samples are under cohorts (its A cohort and, for cutoffs 2.25 to 2.75 s,
  // its B cohort); its per-file sources are checked against the owner manifest by check 1.
  rows: Object.fromEntries(Object.entries(rows).map(([id, { commonAge, ...rest }]) => [id, rest])),
  triage: { source: { sourceReadout: triage.json.sourceReadout ?? null, sourceReadoutSha256: triage.json.sourceReadoutSha256 ?? null },
    note: "Identity fields decide check 5; the other fields are compared with the analyzer's nearest analogs, whose definitions this protocol does not fix, and every difference is reported without failing.",
    differingRows: triageComparison.filter((value) => Object.values(value.fields).some((field) => !field.equal)).map((value) => value.rowId),
    comparison: triageComparison },
  forecasts: {
    F80: { ...FORECASTS.F80, outcome: finalA === "missed" ? "hit" : finalA === "no verdict" || finalA === "incomplete" ? "not tested" : "miss" },
    F81: { ...FORECASTS.F81, outcome: finalB === "met" ? "hit" : finalB === "no verdict" || finalB === "incomplete" ? "not tested" : "miss" },
  },
  inputs,
  provenance: { argv: process.argv, node: process.version, scoredAt: new Date().toISOString(),
    gitHead: git("rev-parse", "HEAD"), worktreeDirty: git("status", "--porcelain").length > 0 },
};
writeFileSync(outPath, JSON.stringify(table, null, 2) + "\n", { flag: "wx" });
console.log(JSON.stringify({ out: outPath, allChecksPassed, failed, verdicts: table.verdicts,
  forecasts: { F80: table.forecasts.F80.outcome, F81: table.forecasts.F81.outcome },
  classes: Object.fromEntries(Object.entries(classCensus).map(([key, value]) => [key, value.length])) }, null, 2));
process.exit(allChecksPassed ? 0 : 1);

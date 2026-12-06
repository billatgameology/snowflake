// WP0 closeout scorer (docs/plans/phase10-two-month-program-nov30.md, WP0 closeout protocol,
// registered at 9510877 before any fine-row result was read). Development evidence about one
// implementation (aggregate-hv-g1h1-v6), not a validation claim.
//
// Reads the owning plan's campaign readout, the cavity analyzer's output on the six block C
// operands, the analyzer's coarse-only demonstration and four committed coarse records, applies
// items 2 to 6 of the protocol and writes table.json. Every check of item 4 fails the scorer by
// name: the table is still written, with verdict "no verdict", and the process exits 1.
//
//   node score.mjs --repo <repoRoot> --readout <campaign-readout.json> --analysis <c-operands.json>
//                  --coarse-demo <coarse-demonstration.json> --out <table.json>
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const PROTOCOL = {
  document: "docs/plans/phase10-two-month-program-nov30.md",
  section: "WP0 closeout protocol: fine endpoint table (registered 2026-12-06, before any fine-row result is read)",
  registrationCommit: "95108775f082cd60828f15cf0c90cf11ac6e453e",
};
const LABEL = "Development evidence about one implementation (aggregate-hv-g1h1-v6), not a validation claim.";
const COARSE = { narrow: "gd21-bld-w1-t4p5-c025-early5-w3", wide: "gd21-bld-w2-t4p5-w4-early5" };
const FINE = {
  h1: { narrow: "cf11-hil-c-h1-w6-s5", wide: "cf11-hil-c-h1-w8-s5" },
  h3: { narrow: "cf11-hil-c-h3-w6-s5", wide: "cf11-hil-c-h3-w8-s5" },
};
const SIZE_UM = 9.8;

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
  inputs.push({ role, path: resolve(path), bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") });
  return JSON.parse(bytes.toString("utf8"));
}
const readout = readJson(option("--readout"), "campaign readout (hil-central-filling-nov11-readout.ts campaign)");
const analysis = readJson(option("--analysis"), "cavity analyzer on the block C operands (post-phase10-cavity-analysis.ts rows)");
const demo = readJson(option("--coarse-demo"), "cavity analyzer on the coarse pair alone (check 1's demonstration)");
const committed = {
  pins: readJson(resolve(repo, "evidence/hil-central-filling-2026-11-11/comparison-inputs.json"), "committed coarse operand pins"),
  recovered: readJson(resolve(repo, "evidence/warm-switch-analysis-2026-11-11/recovered-state/summary.json"), "committed coarse switch states C and C+1"),
  warm: readJson(resolve(repo, "evidence/hil-adventures-2026-11-12/analysis-2026-11-13/warm.json"), "committed coarse terminal outcomes"),
};

// ---------------------------------------------------------------------------------------------
// Helpers over the analyzer's output (post-phase10-cavity-analysis.ts) and the readout's rows.
const checks = [];
const check = (id, name, passed, detail) => {
  checks.push({ id, name, passed: Boolean(passed), detail });
  return Boolean(passed);
};
const analyzerRow = (report, id) => report.rows.find((row) => row.rowId === id) ?? null;
const frameAt = (analysisRow, cycle) => {
  const frame = analysisRow.analysis.frames.find((value) => value.cycle === cycle);
  if (frame === undefined) throw new Error(`${analysisRow.rowId}: no analyzer frame at cycle ${cycle}`);
  return frame;
};
const regionOffset = (row) => Math.floor(row.seedThickness / 2) + 1;
/** Region occupancy from the analyzer frame: the probe is the region's own hex ball. */
function occupancy(frame, row) {
  const z0 = regionOffset(row);
  const count = (offset) => frame.geometry.layers.find((layer) => layer.offset === offset)?.probeOccupiedCount ?? 0;
  const sites = 2 * frame.geometry.probe.siteCount;
  return { attached: count(-z0) + count(z0), sites, fraction: (count(-z0) + count(z0)) / sites };
}
const depth = (frame) => frame.enclosureWitnesses.maxStraightOpenDepthBelowAxialEnvelopeUm;
const hexRadius = ([x, y]) => Math.max(Math.abs(x), Math.abs(y), Math.abs(x + y));
/** Local fill over the region's cells, attached cells counting 1 (item 3). */
function localFill(cells, dxUm) {
  const value = (cell) => (cell.attached ? 1 : cell.fill);
  const unattached = cells.filter((cell) => !cell.attached).map((cell) => cell.fill);
  const profile = new Map();
  for (const cell of cells) {
    const key = `${cell.offset[2]}/${hexRadius(cell.offset)}`;
    const bin = profile.get(key) ?? { zUm: cell.offset[2] * dxUm, hexRadiusCells: hexRadius(cell.offset),
      hexRadiusTimesDxUm: hexRadius(cell.offset) * dxUm, cells: 0, attached: 0, sum: 0 };
    bin.cells += 1;
    bin.attached += cell.attached ? 1 : 0;
    bin.sum += value(cell);
    profile.set(key, bin);
  }
  return {
    F_fill: cells.reduce((sum, cell) => sum + value(cell), 0) / cells.length,
    cells: cells.length,
    attached: cells.filter((cell) => cell.attached).length,
    attachedCellsHaveFillOne: cells.filter((cell) => cell.attached).every((cell) => cell.fill === 1),
    unattachedFill: unattached.length === 0 ? null : {
      min: Math.min(...unattached), max: Math.max(...unattached),
      mean: unattached.reduce((sum, fill) => sum + fill, 0) / unattached.length },
    axisCells: cells.filter((cell) => cell.offset[0] === 0 && cell.offset[1] === 0)
      .map((cell) => ({ offset: cell.offset, zUm: cell.offset[2] * dxUm, attached: cell.attached, fill: cell.fill })),
    profileByPlaneAndRing: [...profile.values()].sort((a, b) => a.zUm - b.zUm || a.hexRadiusCells - b.hexRadiusCells)
      .map((bin) => ({ zUm: bin.zUm, hexRadiusCells: bin.hexRadiusCells, hexRadiusTimesDxUm: bin.hexRadiusTimesDxUm,
        cells: bin.cells, attached: bin.attached, meanFillAttachedAsOne: bin.sum / bin.cells })),
  };
}
const stateOf = (readoutRow, directory) => readoutRow.retainedObservations.states.find((state) => state.source.directory === directory);
const labelOf = (readoutRow, name) => readoutRow.retainedObservations.labels.find((label) => label.label === name) ?? null;

/** Every measure of item 3 for one operand in the six-operand analyzer call. */
function measure(id, representation) {
  const arow = analyzerRow(analysis, id);
  const row = arow.analysis.row;
  const a = arow.analysis;
  const history = a.basalWidthHistory;
  const switchFrame = frameAt(arow, history.boundaryFrameCycle);
  const size = a.sizeSelections.find((value) => value.targetCenterSpanUm === SIZE_UM);
  const sizeFrame = frameAt(arow, size.selectedCycle);
  const initialFrame = frameAt(arow, 0);
  const times = a.physicalTimeSelections.map((selection) => {
    const before = frameAt(arow, selection.atOrBefore.cycle);
    const next = selection.nextEvent === null ? null : frameAt(arow, selection.nextEvent.cycle);
    return { fraction: selection.fraction, requestedTimeSeconds: selection.requestedTimeSeconds,
      atOrBefore: { cycle: before.cycle, simTimeSeconds: before.simTimeSeconds, D: depth(before), F_occ: occupancy(before, row) },
      nextEvent: next === null ? null : { cycle: next.cycle, simTimeSeconds: next.simTimeSeconds, D: depth(next), F_occ: occupancy(next, row) } };
  });
  const original = history.originalOpeningIntervals;
  const surviving = original.filter((interval) => interval.endExclusive === null).length;
  return {
    rowId: id, representation, widthCells: row.experimentalBasalWidthCells, seedRadius: row.seedRadius,
    seedThickness: row.seedThickness, dxUm: row.dxUm, dimsN: row.dimsN,
    region: { zOffsetCells: regionOffset(row), zUm: regionOffset(row) * row.dxUm, hexRadiusCells: switchFrame.geometry.probe.integerHexRadius,
      sites: 2 * switchFrame.geometry.probe.siteCount },
    terminal: { cycle: a.result.cycles, simTimeSeconds: a.result.simTimeSeconds, extent: a.result.extent, stopReason: a.result.stopReason ?? null },
    switch: { cycle: switchFrame.cycle, simTimeSeconds: switchFrame.simTimeSeconds, F_occ: occupancy(switchFrame, row) },
    commonSize: { ...size, F_occ: occupancy(sizeFrame, row), D_size: depth(sizeFrame),
      terminalOpenLayers: sizeFrame.enclosureWitnesses.straightAxiallyOpenLayers,
      waist: sizeFrame.geometry.waist, seedWaist: initialFrame.geometry.waist,
      addedWaistUm: sizeFrame.geometry.waist.inclusiveThicknessUm - initialFrame.geometry.waist.inclusiveThicknessUm },
    survival: { originalIntervals: original.length, survivingAtStop: surviving, newPostCutoffIntervals: history.newPostCutoffOpeningIntervals.length,
      reading: surviving > 0 ? "survives" : original.length === 0 ? "absent at the cutoff" : "closed",
      maxOriginalDepthUm: Math.max(0, ...original.map((interval) => interval.maxDepthBelowAxialEnvelopeUm)) },
    commonAge: times,
  };
}

// ---------------------------------------------------------------------------------------------
// Item 2 and 3 for the fine rows from the readout; statuses decide which rows were analyzed.
const fineIds = [FINE.h1.narrow, FINE.h1.wide, FINE.h3.narrow, FINE.h3.wide];
const readoutRows = new Map(readout.rows.map((row) => [row.rowId, row]));
const fineStatus = Object.fromEntries(fineIds.map((id) => {
  const row = readoutRows.get(id);
  return [id, row === undefined ? { status: "missing from readout" } : {
    status: row.status, stopReason: row.stopReason ?? row.checked?.stopReason ?? null,
    terminalCycle: row.reconstruction?.terminal?.cycle ?? row.checked?.completedUpdates ?? null,
    terminalSimTimeSeconds: row.reconstruction?.terminal?.simTimeSeconds ?? row.checked?.physicalTimeSeconds ?? null,
    extent: row.reconstruction?.terminal?.extent ?? row.checked?.extent ?? null,
    exitCode: row.checked?.exitCode ?? null, errors: row.checked?.errors ?? [],
    missingLabels: row.retainedObservations?.missingLabels ?? null }];
}));
const analyzedIds = analysis.rows.map((row) => row.rowId);
const expectedAnalyzed = [COARSE.narrow, COARSE.wide, ...fineIds.filter((id) => fineStatus[id].status === "size-endpoint")];
check("0", "the analyzer call holds exactly the coarse pair and every fine size endpoint",
  JSON.stringify([...analyzedIds].sort()) === JSON.stringify([...expectedAnalyzed].sort()) &&
  analysis.rows.every((row) => row.status === "complete"),
  { analyzedIds, expectedAnalyzed, statuses: analysis.rows.map((row) => [row.rowId, row.status]) });

// ---------------------------------------------------------------------------------------------
// Check 1: the coarse demonstration, on the coarse-only call and on the six-operand call.
const recoveredRow = (id) => committed.recovered.rows.find((row) => row.id === id);
const warmOutcome = (id) => committed.warm.onsetOutcomes.find((row) => row.rowId === id);
const pinOf = (id) => committed.pins.rows.find((row) => row.rowId === id);
function coarseExpectation(id) {
  const state = recoveredRow(id).states[0];
  const outcome = warmOutcome(id);
  return { switchCycle: state.tick, switchSimTimeSeconds: state.simTimeSeconds,
    F_occ: state.patch.filter((cell) => cell.attached).length / state.patch.length,
    D_size: outcome.terminalDepthUm, originalIntervals: outcome.original.count, survivingAtStop: outcome.original.survivingAtStop,
    terminalSimTimeSeconds: outcome.terminalTimeSeconds, actualSwitchSeconds: outcome.actualSwitchSeconds };
}
function coarseObserved(report, id) {
  const arow = analyzerRow(report, id);
  const a = arow.analysis;
  const switchFrame = frameAt(arow, a.basalWidthHistory.boundaryFrameCycle);
  const size = a.sizeSelections.find((value) => value.targetCenterSpanUm === SIZE_UM);
  return { switchCycle: switchFrame.cycle, switchSimTimeSeconds: switchFrame.simTimeSeconds,
    F_occ: occupancy(switchFrame, a.row).fraction, D_size: depth(frameAt(arow, size.selectedCycle)),
    originalIntervals: a.basalWidthHistory.originalOpeningIntervals.length,
    survivingAtStop: a.basalWidthHistory.originalOpeningIntervals.filter((interval) => interval.endExclusive === null).length,
    terminalSimTimeSeconds: a.result.simTimeSeconds, actualSwitchSeconds: a.basalWidthHistory.actualSwitchTimeSeconds,
    exactTarget: size.exactTarget };
}
const coarseDemonstration = {};
for (const id of [COARSE.narrow, COARSE.wide]) {
  const expected = coarseExpectation(id);
  const observed = { demonstration: coarseObserved(demo, id), operands: coarseObserved(analysis, id) };
  const same = (o) => Object.keys(expected).every((key) => o[key] === expected[key]) && o.exactTarget === true;
  const pins = pinOf(id);
  const digests = (report) => {
    const sources = analyzerRow(report, id).analysis.sources;
    const named = (file) => sources.find((source) => source.path.split(/[\\/]/).pop() === file)?.sha256;
    return { spec: named("spec.json"), result: named("result.json"), events: named("events.jsonl") };
  };
  const pinned = { spec: pins.spec.sha256, result: pins.result.sha256, events: pins.events.sha256 };
  const digestsMatch = [demo, analysis].every((report) => JSON.stringify(digests(report)) === JSON.stringify(pinned));
  coarseDemonstration[id] = { expected, observed, pinned, digestsMatch };
  check("1", `coarse demonstration reproduces the committed values: ${id}`,
    same(observed.demonstration) && same(observed.operands) && digestsMatch, coarseDemonstration[id]);
}

// ---------------------------------------------------------------------------------------------
// Operands, local fill and check 2.
const operands = {};
for (const id of [COARSE.narrow, COARSE.wide]) operands[id] = measure(id, "coarse N64, 0.35 um, seed 2/1");
for (const id of fineIds) if (analyzedIds.includes(id)) {
  operands[id] = measure(id, `fine N126, 0.175 um, seed 4/${id.includes("-h1-") ? 1 : 3}`);
}
for (const id of [COARSE.narrow, COARSE.wide]) {
  const states = recoveredRow(id).states;
  const dx = operands[id].dxUm;
  const toCells = (state) => state.patch.map((cell) => ({ offset: cell.offset, attached: cell.attached, fill: cell.fill }));
  operands[id].localFill = { source: "recovered-state summary (replay consistent with the original event prefix)",
    switch: { tick: states[0].tick, simTimeSeconds: states[0].simTimeSeconds, ...localFill(toCells(states[0]), dx) },
    afterSwitch: { tick: states[1].tick, simTimeSeconds: states[1].simTimeSeconds, ...localFill(toCells(states[1]), dx) } };
  check("2", `coarse region occupancy from events equals the recovered state: ${id}`,
    operands[id].switch.cycle === states[0].tick &&
    operands[id].switch.F_occ.attached === operands[id].localFill.switch.attached,
    { analyzerSwitchCycle: operands[id].switch.cycle, recoveredTick: states[0].tick,
      fromEvents: operands[id].switch.F_occ.attached, fromState: operands[id].localFill.switch.attached });
}
for (const id of fineIds) {
  if (operands[id] === undefined) continue;
  const row = readoutRows.get(id);
  const last = labelOf(row, "width-last-active");
  const first = labelOf(row, "width-first-inactive");
  const terminalLabel = labelOf(row, "terminal");
  const switchState = last === null ? undefined : stateOf(row, last.states.at(-1).directory);
  const afterState = first === null ? undefined : stateOf(row, first.states.at(-1).directory);
  const dx = operands[id].dxUm;
  const cells = (state) => state.centralCells.map((cell) => ({ offset: cell.offset, attached: cell.attached, fill: cell.fill }));
  operands[id].localFill = { source: "campaign readout, decoded retained full states",
    switch: switchState === undefined ? null : { tick: switchState.tick, simTimeSeconds: switchState.simTimeSeconds, ...localFill(cells(switchState), dx) },
    afterSwitch: afterState === undefined ? null : { tick: afterState.tick, simTimeSeconds: afterState.simTimeSeconds, ...localFill(cells(afterState), dx) },
    firstInactiveBoundary: first?.boundaryReadout === null || first?.boundaryReadout === undefined ? null : {
      completedCycles: first.boundaryReadout.completedCycles, simTimeSeconds: first.boundaryReadout.simTimeSeconds,
      cells: first.boundaryReadout.centralCells.map((cell) => ({ offset: cell.offset, presentOnBoundary: cell.presentOnBoundary,
        fill: cell.values?.fill ?? null, sigmaBoundary: cell.values?.sigmaBoundary ?? null,
        alphaHKBoundary: cell.values?.alphaHKBoundary ?? null, facet: cell.values?.facet ?? null })) },
    readoutCentralAttachedCount: switchState?.centralAttachedCount ?? null, centralRegionSites: row.retainedObservations.centralRegionSites };
  const terminalTick = terminalLabel?.states.at(-1).tick ?? null;
  check("2", `fine switch, region occupancy and terminal agree across event and decoded-state paths: ${id}`,
    switchState !== undefined && switchState.tick === operands[id].switch.cycle &&
    switchState.centralAttachedCount === operands[id].switch.F_occ.attached &&
    row.retainedObservations.centralRegionSites === operands[id].switch.F_occ.sites &&
    terminalTick === row.reconstruction.terminal.cycle && terminalTick === operands[id].terminal.cycle &&
    row.reconstruction.terminal.simTimeSeconds === operands[id].terminal.simTimeSeconds,
    { analyzerSwitchCycle: operands[id].switch.cycle, readoutSwitchTick: switchState?.tick ?? null,
      fromEvents: operands[id].switch.F_occ.attached, fromState: switchState?.centralAttachedCount ?? null,
      regionSites: [operands[id].switch.F_occ.sites, row.retainedObservations.centralRegionSites],
      terminal: { label: terminalTick, reconstruction: row.reconstruction.terminal.cycle, analyzer: operands[id].terminal.cycle } });
}

// ---------------------------------------------------------------------------------------------
// Check 3: pairs differ only in width.
function pairIdentity(narrowId, wideId, widths) {
  const narrow = analyzerRow(analysis, narrowId)?.analysis.row;
  const wide = analyzerRow(analysis, wideId)?.analysis.row;
  if (narrow === undefined || wide === undefined) return null;
  const keys = [...new Set([...Object.keys(narrow), ...Object.keys(wide)])].filter((key) => key !== "id" && key !== "experimentalBasalWidthCells");
  const differing = keys.filter((key) => JSON.stringify(narrow[key]) !== JSON.stringify(wide[key]));
  const ok = differing.length === 0 && narrow.experimentalBasalWidthCells === widths[0] && wide.experimentalBasalWidthCells === widths[1] &&
    narrow.experimentalBasalWidthHistory?.mode === "early-only" && narrow.experimentalBasalWidthHistory?.cutoffSeconds === 5;
  check("3", `pair differs only in width: ${narrowId} / ${wideId}`, ok,
    { differing, widths: [narrow.experimentalBasalWidthCells, wide.experimentalBasalWidthCells], history: narrow.experimentalBasalWidthHistory });
  return ok;
}
pairIdentity(COARSE.narrow, COARSE.wide, [3, 4]);
for (const pair of Object.values(FINE)) pairIdentity(pair.narrow, pair.wide, [6, 8]);

// ---------------------------------------------------------------------------------------------
// Item 5: faces, readings and the verdict.
const sign = (value) => (value > 0 ? "same" : value < 0 ? "opposite" : "none");
const commonAgeAtOrBefore = (op) => op.commonAge.find((sample) => sample.fraction === 1).atOrBefore;
function faces(narrow, wide) {
  const values = {
    deltaF: wide.localFill.switch.F_fill - narrow.localFill.switch.F_fill,
    deltaS: narrow.commonSize.D_size - wide.commonSize.D_size,
    deltaA: commonAgeAtOrBefore(narrow).D - commonAgeAtOrBefore(wide).D,
  };
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, { value, reading: sign(value) }]));
}
function thicknessReading(face) {
  const readings = Object.values(face).map((value) => value.reading);
  if (readings.every((reading) => reading === "same")) return "same direction";
  if (readings.includes("opposite")) return "opposite";
  return "partial";
}
// Check 4: executed negative controls on the coarse pair.
const coarseFaces = faces(operands[COARSE.narrow], operands[COARSE.wide]);
const swapped = faces(operands[COARSE.wide], operands[COARSE.narrow]);
const self = faces(operands[COARSE.narrow], operands[COARSE.narrow]);
check("4", "swapping the coarse widths reads opposite on every face", Object.values(swapped).every((face) => face.reading === "opposite"), swapped);
check("4", "a row against itself reads none on every face", Object.values(self).every((face) => face.reading === "none"), self);
// Check 5: the coarse direction at T_common (and, as recorded, on the other two faces).
const coarseAgeOk = check("5", "W3's depth at T_common exceeds W4's", coarseFaces.deltaA.reading === "same", coarseFaces.deltaA);
check("5", "the coarse pair reads same on its local-fill and common-size faces",
  coarseFaces.deltaF.reading === "same" && coarseFaces.deltaS.reading === "same", { deltaF: coarseFaces.deltaF, deltaS: coarseFaces.deltaS });

const thickness = {};
for (const [key, pair] of Object.entries(FINE)) {
  const scored = operands[pair.narrow] !== undefined && operands[pair.wide] !== undefined;
  if (!scored) {
    thickness[key] = { scored: false, rows: pair, reason: "a row of this pair is not a size endpoint",
      statuses: { [pair.narrow]: fineStatus[pair.narrow], [pair.wide]: fineStatus[pair.wide] } };
    continue;
  }
  const face = faces(operands[pair.narrow], operands[pair.wide]);
  if (!coarseAgeOk) face.deltaA.reading = "void";
  const split = operands[pair.narrow].survival.reading === "survives" && operands[pair.wide].survival.reading !== "survives";
  thickness[key] = { scored: true, rows: pair, faces: face, reading: thicknessReading(face),
    binarySplit: { narrow: operands[pair.narrow].survival.reading, wide: operands[pair.wide].survival.reading, reproduced: split } };
}
const allPassed = checks.every((value) => value.passed);
const scoredKeys = Object.keys(thickness).filter((key) => thickness[key].scored);
let verdict;
if (!allPassed) verdict = "no verdict";
else if (scoredKeys.some((key) => thickness[key].reading !== "same direction")) verdict = "missed";
else if (scoredKeys.length === 2) verdict = "met";
else verdict = "incomplete";
const splitAtBoth = scoredKeys.length === 2 && scoredKeys.every((key) => thickness[key].binarySplit.reproduced);
const splitCount = scoredKeys.filter((key) => thickness[key].binarySplit.reproduced).length;

const table = {
  schema: "phase10-wp0-fine-endpoints-table-v1",
  scope: LABEL,
  protocol: PROTOCOL,
  definitions: {
    switch: "First completed state at or after the 5 s cutoff (analyzer basalWidthHistory.boundaryFrameCycle).",
    F_fill: "Mean over the registered central region's cells of fill f at the switch, attached cells counting 1 (block C's local fill).",
    F_occ: "Attached fraction of the registered central region from the analyzer frame's probe counts at offsets +/-(floor(h/2)+1).",
    D: "Analyzer frame enclosureWitnesses.maxStraightOpenDepthBelowAxialEnvelopeUm: deepest laterally enclosed, straight-axis-open layer below the outward occupied axial envelope.",
    T_common: "Analyzer group's minimum terminal age over the operands of the call; D_age at its at-or-before state.",
    survival: "At least one original interval (open at the switch) still open at the 9.8 um stop; otherwise absent at the cutoff or closed.",
    faces: "deltaF = F_fill(wide) - F_fill(narrow); deltaS = D_size(narrow) - D_size(wide); deltaA = D_age(narrow) - D_age(wide). Positive reads same, zero none, negative opposite.",
    profile: "Local fill by plane z (um) and hex ring; hexRadiusTimesDxUm is the ring's hex radius scaled by dx, not a Cartesian distance.",
  },
  T_common: analysis.groups.map((group) => ({ condition: group.condition, rows: group.contributingRowIds, seconds: group.commonTerminalTimeSeconds })),
  fineStatus,
  operands,
  coarseDemonstration,
  coarseFaces,
  thickness,
  verdict,
  binarySplit: { reproducedAtBoth: splitAtBoth, thicknessesReproduced: splitCount,
    consequence: splitAtBoth ? "Revisit the 4.46875 s entry (Tried and rejected); the question goes to the maker; nothing is launched."
      : "The 4.46875 s entry stands." },
  forecasts: {
    F78: verdict === "met" ? "hit" : verdict === "missed" ? "miss" : "not tested",
    F79: scoredKeys.length === 2 ? (splitCount === 0 ? "hit" : "miss") : "not tested",
  },
  checks,
  inputs,
  analyzerProvenance: { operands: analysis.provenance, demonstration: demo.provenance },
  readoutProvenance: { createdAt: readout.createdAt, command: readout.command, census: readout.census },
  command: process.argv,
};
writeFileSync(outPath, JSON.stringify(table, null, 2) + "\n", { flag: "wx" });
console.log(JSON.stringify({ verdict, thickness: Object.fromEntries(Object.entries(thickness).map(([key, value]) =>
  [key, value.scored ? value.reading : "not scored"])), binarySplit: table.binarySplit, failedChecks: checks.filter((value) => !value.passed).map((value) => `${value.id}: ${value.name}`) }));
process.exit(allPassed ? 0 : 1);

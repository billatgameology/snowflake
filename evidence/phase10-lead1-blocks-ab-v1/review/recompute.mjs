// Non-author recomputation of the lead 1 blocks A and B read (protocol items 1 to 5).
// Reads only: the 18 analyzer outputs, the campaign readout and the triage rows.
// Run from the repository root: node evidence/phase10-lead1-blocks-ab-v1/review/recompute.mjs
import fs from 'node:fs';

const ANALYSIS = 'out/phase10-lead1-blocks-ab/analysis';
const READOUT = 'out/restores/hil-central-filling-2026-11-11/phase10-wp0-closeout/readout/campaign-readout.json';
const TRIAGE = 'evidence/hil-adventures-2026-11-12/central-filling-triage.json';
const OUT = 'evidence/phase10-lead1-blocks-ab-v1/review/own-results.json';
const DX = 0.35;

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const files = fs.readdirSync(ANALYSIS).filter((f) => f.endsWith('.json')).sort();
if (files.length !== 18) throw new Error('expected 18 analyzer outputs, found ' + files.length);
const readout = readJson(READOUT);
const triage = readJson(TRIAGE);
const roRows = new Map(readout.rows.map((r) => [r.rowId, r]));
const triRows = new Map(triage.rows.map((r) => [r.id, r]));

const tl = ['4p5', '5'];
const wl = [3, 4];
const cutsA = ['2', '2p25', '2p5', '2p75', '3', '4'];
const cutsB = ['2p25', '2p5', '2p75'];
const rowIds = [];
for (const t of tl) for (const w of wl) for (const s of cutsA) rowIds.push(`cf11-hil-a-t${t}-w${w}-s${s}`);
for (const t of tl) for (const w of wl) for (const s of cutsB) rowIds.push(`cf11-hil-b-t${t}-w${w}-s${s}`);

// ---- per-call reads ----
const calls = {};
const perRowFromCalls = new Map(); // rowId -> [{call, value}]
function rowValue(a, rowId) {
  const h = a.basalWidthHistory;
  const sw = h.boundaryFrameCycle;
  const frame = a.frames.find((f) => f.cycle === sw);
  if (!frame) throw new Error('no frame at switch for ' + rowId);
  const layers = frame.geometry.layers;
  const occ = (off) => {
    const l = layers.find((x) => x.offset === off);
    return l ? l.probeOccupiedCount : 0;
  };
  const siteCountProbe = frame.geometry.probe.siteCount;
  const attached = occ(-1) + occ(1);
  const sites = 2 * siteCountProbe;
  const missingLayers = [-1, 1].filter((o) => !layers.find((x) => x.offset === o));
  const ivs = h.originalOpeningIntervals.map((iv) => {
    const n = iv.postCutoff.maxTipAdvanceWhileOpenUm / DX;
    return {
      offset: iv.offset,
      side: iv.side,
      n,
      nRounded: Math.round(n),
      nIntegerOk: Math.abs(n - Math.round(n)) <= 1e-9,
      openAtStop: iv.endExclusive === null || iv.endExclusive === undefined,
    };
  });
  const nonInteger = ivs.filter((x) => !x.nIntegerOk).length;
  const nr = ivs.map((x) => x.nRounded);
  const maxN = nr.length ? Math.max(...nr) : null;
  let cls;
  if (nr.some((n) => n >= 2)) cls = 'advancing';
  else if (ivs.some((x) => x.openAtStop)) cls = 'survives';
  else if (ivs.length > 0) cls = 'closed';
  else cls = 'absent at the cutoff';
  return {
    switchCycle: sw,
    switchTimeSeconds: h.actualSwitchTimeSeconds,
    frameTimeSeconds: frame.simTimeSeconds,
    cutoffBoundaryStateCycle: h.cutoffBoundary.boundaryState.cycle,
    foccAttached: attached,
    foccSites: sites,
    probeSiteCount: siteCountProbe,
    missingProbeLayers: missingLayers,
    intervals: ivs,
    nonIntegerN: nonInteger,
    maxN,
    advancingIntervalsOpenAtStop: ivs.filter((x) => x.nRounded >= 2).map((x) => x.openAtStop),
    class: cls,
    terminalCycle: a.result.cycles,
    terminalTimeSeconds: a.result.simTimeSeconds,
    stopReason: a.result.stopReason,
    cflFill: a.row.cflFill,
    widthCells: a.row.experimentalBasalWidthCells,
    cutoffSeconds: a.row.experimentalBasalWidthHistory.cutoffSeconds,
    resultAdmissible: a.result.admissible,
  };
}

for (const f of files) {
  const j = readJson(`${ANALYSIS}/${f}`);
  const g = j.groups;
  calls[f.replace('.json', '')] = {
    groupCount: g.length,
    commonTerminalTimeSeconds: g[0].commonTerminalTimeSeconds,
    differingFields: g[0].facetFactorial.differingFields,
    rowIds: j.rows.map((r) => r.rowId).sort(),
    allRequestedRowsAdmissible: j.allRequestedRowsAdmissible,
    rowStatuses: j.rows.map((r) => r.status + ':' + r.exitCode),
  };
  for (const r of j.rows) {
    const v = rowValue(r.analysis, r.rowId);
    if (!perRowFromCalls.has(r.rowId)) perRowFromCalls.set(r.rowId, []);
    perRowFromCalls.get(r.rowId).push({ call: f.replace('.json', ''), v });
  }
}

// ---- readout side ----
function readoutSide(rowId) {
  const rr = roRows.get(rowId);
  const ro = rr.retainedObservations;
  const wla = ro.labels.find((l) => l.label === 'width-last-active');
  const lastDir = wla.states[wla.states.length - 1].directory;
  const lastTick = wla.states[wla.states.length - 1].tick;
  const st = ro.states.find((s) => s.source.directory === lastDir);
  const tl_ = ro.labels.find((l) => l.label === 'terminal');
  return {
    status: rr.status,
    stopReason: rr.stopReason,
    lastLabelTick: lastTick,
    lastLabelStateTick: st.tick,
    lastLabelStateTime: st.simTimeSeconds,
    centralAttachedCount: st.centralAttachedCount,
    centralCellCount: st.centralCells.length,
    terminalLabelTick: tl_.states[0].tick,
    terminalLabelTime: tl_.states[0].simTimeSeconds,
    reconTerminalCycle: rr.reconstruction.terminal.cycle,
    reconTerminalTime: rr.reconstruction.terminal.simTimeSeconds,
    reconExtent: rr.reconstruction.terminal.extent,
  };
}

const rows = {};
const crossCallDisagreements = [];
for (const id of rowIds) {
  const list = perRowFromCalls.get(id);
  if (!list) throw new Error('row missing from all calls: ' + id);
  const canon = JSON.stringify(list[0].v);
  for (const e of list) if (JSON.stringify(e.v) !== canon) crossCallDisagreements.push({ id, call: e.call });
  const v = list[0].v;
  const ro = readoutSide(id);
  const tri = triRows.get(id);
  rows[id] = {
    callsContaining: list.map((e) => e.call),
    switchCycle: v.switchCycle,
    switchTimeSeconds: v.switchTimeSeconds,
    foccAttached: v.foccAttached,
    foccSites: v.foccSites,
    filled: v.foccAttached === v.foccSites,
    intervals: v.intervals,
    nonIntegerN: v.nonIntegerN,
    maxN: v.maxN,
    advancingIntervalsOpenAtStop: v.advancingIntervalsOpenAtStop,
    class: v.class,
    readoutStatus: ro.status,
    readoutStopReason: ro.stopReason,
    analyzerStopReason: v.stopReason,
    terminalCycle: v.terminalCycle,
    terminalTimeSeconds: v.terminalTimeSeconds,
    cflFill: v.cflFill,
    widthCells: v.widthCells,
    cutoffSeconds: v.cutoffSeconds,
    readout: ro,
    twoPaths: {
      switchCycleEqualsReadoutTick: v.switchCycle === ro.lastLabelStateTick,
      switchTimeEqualsReadout: v.switchTimeSeconds === ro.lastLabelStateTime,
      foccEqualsReadoutCentral: v.foccAttached === ro.centralAttachedCount,
      centralCellsIs14: ro.centralCellCount === 14,
      terminalCycleEqualsReadout: v.terminalCycle === ro.terminalLabelTick && v.terminalCycle === ro.reconTerminalCycle,
      terminalTimeEqualsReadout: v.terminalTimeSeconds === ro.terminalLabelTime && v.terminalTimeSeconds === ro.reconTerminalTime,
    },
    triage: {
      switchTickEquals: tri.switchTick === v.switchCycle,
      switchTimeEquals: tri.switchTimeSeconds === v.switchTimeSeconds,
      centralAttachedEquals: tri.centralAttachedAtSwitch === v.foccAttached,
    },
  };
}

// ---- verdicts ----
const scored = (id) => rows[id].readoutStatus === 'size-endpoint';
const unscored = rowIds.filter((id) => !scored(id)).map((id) => ({
  id,
  status: rows[id].readoutStatus,
  stopReason: rows[id].readoutStopReason,
  terminalTimeSeconds: rows[id].terminalTimeSeconds,
}));

const aRows = rowIds.filter((id) => id.startsWith('cf11-hil-a-'));
const bRows = rowIds.filter((id) => id.startsWith('cf11-hil-b-'));
const w4 = aRows.filter((id) => rows[id].widthCells === 4);
const w4Unfilled = w4.filter((id) => !rows[id].filled);
const w4UnfilledScored = w4Unfilled.filter(scored);
let verdictA;
const w4UnfilledAdv = w4UnfilledScored.filter((id) => rows[id].class === 'advancing');
if (w4UnfilledAdv.length > 0) verdictA = 'met';
else if (aRows.some((id) => !scored(id))) verdictA = 'incomplete';
else if (w4UnfilledScored.length > 0) verdictA = 'missed';
else verdictA = 'untestable';

const perTemp = {};
for (const t of tl) {
  perTemp[t] = {
    width4: aRows.filter((id) => id.includes(`-t${t}-w4-`)).map((id) => ({ id, foccAttached: rows[id].foccAttached, foccSites: rows[id].foccSites, class: rows[id].class })),
    width3: aRows.filter((id) => id.includes(`-t${t}-w3-`)).map((id) => ({ id, class: rows[id].class })),
    width4FilledCutoffs: w4.filter((id) => id.includes(`-t${t}-`) && rows[id].filled).map((id) => rows[id].cutoffSeconds),
  };
}

const pairs = [];
for (const t of tl) for (const w of wl) for (const s of cutsB) {
  const a = `cf11-hil-a-t${t}-w${w}-s${s}`;
  const b = `cf11-hil-b-t${t}-w${w}-s${s}`;
  let reading;
  if (!scored(a) || !scored(b)) reading = 'unscored';
  else if (rows[a].class === rows[b].class) reading = 'same class';
  else if ((rows[a].class === 'advancing') !== (rows[b].class === 'advancing')) reading = 'disagree';
  else reading = 'same on advancing';
  pairs.push({
    a, b, classA: rows[a].class, classB: rows[b].class, reading,
    switchCycleA: rows[a].switchCycle, switchCycleB: rows[b].switchCycle,
    switchTimeA: rows[a].switchTimeSeconds, switchTimeB: rows[b].switchTimeSeconds,
    switchTimeDiff: rows[b].switchTimeSeconds - rows[a].switchTimeSeconds,
    foccA: rows[a].foccAttached, foccB: rows[b].foccAttached,
  });
}
let verdictB;
if (pairs.some((p) => p.reading === 'disagree')) verdictB = 'missed';
else if (pairs.some((p) => p.reading === 'unscored')) verdictB = 'incomplete';
else if (pairs.every((p) => p.reading === 'same class')) verdictB = 'met';
else verdictB = 'partial';

const census = {};
for (const id of rowIds) census[rows[id].class] = (census[rows[id].class] || 0) + 1;

const out = {
  schema: 'lead1-blocks-ab-own-recompute-v1',
  rowCount: rowIds.length,
  calls,
  rows,
  crossCallDisagreements,
  unscoredRows: unscored,
  A: { verdict: verdictA, width4UnfilledAtSwitch: w4Unfilled, width4UnfilledAdvancing: w4UnfilledAdv, perTemperature: perTemp },
  pairs,
  B: { verdict: verdictB },
  classCensus: census,
  allTwoPathsEqual: rowIds.every((id) => Object.values(rows[id].twoPaths).every(Boolean)),
  allTriageSwitchFieldsEqual: rowIds.every((id) => Object.values(rows[id].triage).every(Boolean)),
  anyNonIntegerN: rowIds.some((id) => rows[id].nonIntegerN > 0),
  anyRowNGE2: rowIds.filter((id) => rows[id].maxN !== null && rows[id].maxN >= 2),
};
fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n');
console.log(JSON.stringify({ A: out.A.verdict, B: out.B.verdict, census, unscored, w4Unfilled, crossCallDisagreements, twoPaths: out.allTwoPathsEqual, triage: out.allTriageSwitchFieldsEqual, nonInt: out.anyNonIntegerN, nGE2: out.anyRowNGE2 }, null, 1));
console.log(pairs.map((p) => `${p.a.slice(9)} ${p.classA}/${p.classB} ${p.reading}`).join('\n'));

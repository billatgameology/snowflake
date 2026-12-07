// Compares own-results.json with the scorer's table.json by exact equality.
// Run from the repository root: node evidence/phase10-lead1-blocks-ab-v1/review/compare.mjs
import fs from 'node:fs';

const own = JSON.parse(fs.readFileSync('evidence/phase10-lead1-blocks-ab-v1/review/own-results.json', 'utf8'));
const tab = JSON.parse(fs.readFileSync('out/phase10-lead1-blocks-ab/score/table.json', 'utf8'));

let compared = 0;
const differences = [];
function eq(what, o, t) {
  compared++;
  if (JSON.stringify(o) !== JSON.stringify(t)) differences.push({ what, own: o, table: t });
}
const cutoffOf = (id) => own.rows[id].cutoffSeconds;

// ---- per row ----
for (const [id, r] of Object.entries(own.rows)) {
  const t = tab.rows[id];
  if (!t) { compared++; differences.push({ what: id + ': row present in table', own: true, table: null }); continue; }
  const p = id + ': ';
  eq(p + 'switch.cycle', r.switchCycle, t.switch.cycle);
  eq(p + 'switch.simTimeSeconds', r.switchTimeSeconds, t.switch.simTimeSeconds);
  eq(p + 'switch.actualSwitchTimeSeconds', r.switchTimeSeconds, t.switch.actualSwitchTimeSeconds);
  eq(p + 'F_occ.attached', r.foccAttached, t.switch.F_occ.attached);
  eq(p + 'F_occ.sites', r.foccSites, t.switch.F_occ.sites);
  eq(p + 'centerAtSwitch', r.filled ? 'filled' : 'unfilled', t.centerAtSwitch);
  eq(p + 'original interval count', r.intervals.length, t.original.length);
  r.intervals.forEach((iv, i) => {
    const ti = t.original[i] || {};
    eq(p + `original[${i}].offset`, iv.offset, ti.offset);
    eq(p + `original[${i}].side`, iv.side, ti.side);
    eq(p + `original[${i}].n`, iv.nRounded, ti.n);
    eq(p + `original[${i}].openAtStop`, iv.openAtStop, ti.openAtStop);
  });
  eq(p + 'maxOriginalN', r.maxN, t.maxOriginalN);
  eq(p + 'class', r.class, t.class);
  eq(p + 'readout.status', r.readoutStatus, t.readout.status);
  eq(p + 'readout.stopReason', r.readoutStopReason, t.readout.stopReason);
  eq(p + 'scored', r.readoutStatus === 'size-endpoint', t.scored);
  eq(p + 'terminal.cycle', r.terminalCycle, t.terminal.cycle);
  eq(p + 'terminal.simTimeSeconds', r.terminalTimeSeconds, t.terminal.simTimeSeconds);
  eq(p + 'terminal.stopReason', r.analyzerStopReason, t.terminal.stopReason);
  eq(p + 'operands.cflFill', r.cflFill, t.operands.cflFill);
  eq(p + 'operands.widthCells', r.widthCells, t.operands.widthCells);
  eq(p + 'operands.history.cutoffSeconds', r.cutoffSeconds, t.operands.history.cutoffSeconds);
}

// ---- A ----
eq('verdict A', own.A.verdict, tab.verdicts.A);
eq('verdict A (blockA)', own.A.verdict, tab.blockA.verdict);
eq('width4UnfilledAtSwitch', own.A.width4UnfilledAtSwitch, tab.blockA.width4UnfilledAtSwitch);
eq('width4UnfilledAdvancing', own.A.width4UnfilledAdvancing, tab.blockA.width4UnfilledAdvancing);
eq('unscoredARows', own.unscoredRows.filter((u) => u.id.startsWith('cf11-hil-a-')), tab.blockA.unscoredARows);
for (const pt of tab.blockA.perTemperature) {
  const key = pt.tempC === -4.5 ? '4p5' : '5';
  const o = own.A.perTemperature[key];
  eq(`perTemp ${key} width4 list`, o.width4.map((x) => [x.id, x.foccAttached, x.class]), pt.width4.map((x) => [x.rowId, x.F_occAttached, x.class]));
  eq(`perTemp ${key} width4 centerAtSwitch`, o.width4.map((x) => (x.foccAttached === 14 ? 'filled' : 'unfilled')), pt.width4.map((x) => x.centerAtSwitch));
  eq(`perTemp ${key} width4FilledCutoffs`, o.width4FilledCutoffs, pt.width4FilledCutoffs);
  eq(`perTemp ${key} width3 classes`, o.width3.map((x) => [x.id, x.class]), pt.width3.map((x) => [x.rowId, x.class]));
}
eq('tempC list of perTemperature', own.A.perTemperature && ['4p5', '5'], tab.blockA.perTemperature.map((x) => (x.tempC === -4.5 ? '4p5' : '5')));

// ---- A cohorts, pairs and B cohorts: terminal common times and membership ----
for (const c of tab.cohorts) {
  const oc = own.calls[c.call];
  eq(`call ${c.call} commonTerminalTimeSeconds`, oc.commonTerminalTimeSeconds, c.commonTerminalTimeSeconds);
  eq(`call ${c.call} rows`, oc.rowIds, [...c.rows].sort());
}
for (const p of tab.blockA.aPairs) {
  const oc = own.calls[p.call];
  eq(`call ${p.call} T_pair`, oc.commonTerminalTimeSeconds, p.T_pair);
  eq(`call ${p.call} rows`, oc.rowIds, p.rows.map((x) => x.rowId).sort());
}
// differingFields by call, against the scorer's per-call check names
for (const [call, oc] of Object.entries(own.calls)) {
  const expectA = call.startsWith('a-');
  const exp = oc.differingFields;
  const nameFrag = exp.length === 0 ? 'differing only in nothing recorded: ' + call : 'differing only in ' + exp.join(', ') + ': ' + call;
  const chk = tab.checks.find((c) => c.name.endsWith(nameFrag) && c.name.startsWith('call holds'));
  eq(`call ${call} differingFields (own ${JSON.stringify(exp)}; check named in table)`, !!chk && chk.passed === true, true);
  eq(`call ${call} differingFields expected by protocol`, exp, expectA ? [] : ['cflFill']);
}

// ---- B ----
eq('verdict B', own.B.verdict, tab.verdicts.B);
eq('verdict B (blockB)', own.B.verdict, tab.blockB.verdict);
eq('B pair count', own.pairs.length, tab.blockB.pairs.length);
own.pairs.forEach((p, i) => {
  const t = tab.blockB.pairs.find((x) => x.a === p.a && x.b === p.b) || {};
  const q = `pair ${p.a}|${p.b}: `;
  eq(q + 'classes', [p.classA, p.classB], t.classes);
  eq(q + 'reading', p.reading, t.reading);
  eq(q + 'switch.a', [p.switchCycleA, p.switchTimeA], t.switch && t.switch.a);
  eq(q + 'switch.b', [p.switchCycleB, p.switchTimeB], t.switch && t.switch.b);
  eq(q + 'differenceSeconds', p.switchTimeDiff, t.switch && t.switch.differenceSeconds);
  eq(q + 'F_occAttached', [p.foccA, p.foccB], t.F_occAttached);
  const m = p.a.match(/-t(4p5|5)-w(3|4)-/);
  eq(q + 'T_B', own.calls[`b-t${m[1]}-w${m[2]}`].commonTerminalTimeSeconds, t.T_B);
});

// ---- census ----
const cls = {};
for (const c of ['advancing', 'survives', 'closed', 'absent at the cutoff']) {
  cls[c] = Object.keys(own.rows).filter((id) => own.rows[id].class === c).sort();
}
for (const c of Object.keys(cls)) eq('census class ' + c, cls[c], [...(tab.census.classes[c] || [])].sort());
eq('census rowsWithLargestN1', Object.keys(own.rows).filter((id) => own.rows[id].maxN === 1).sort(), [...tab.census.rowsWithLargestN1].sort());
eq('census scoredRows', Object.keys(own.rows).filter((id) => own.rows[id].readoutStatus === 'size-endpoint').length, tab.census.scoredRows);
eq('census unscoredRows', own.unscoredRows, tab.census.unscoredRows);

// ---- triage identity: own findings vs the table's recorded checks ----
for (const id of Object.keys(own.rows)) {
  const chk = tab.checks.find((c) => c.name === 'triage switch identity: ' + id);
  eq(`triage identity ${id}`, Object.values(own.rows[id].triage).every(Boolean), !!chk && chk.passed === true);
  const c2 = tab.checks.find((c) => c.name.endsWith('agree across the analyzer and the readout: ' + id));
  eq(`two-path ${id}`, Object.values(own.rows[id].twoPaths).every(Boolean), !!c2 && c2.passed === true);
}

const result = { schema: 'lead1-blocks-ab-compare-v1', fieldsCompared: compared, differenceCount: differences.length, differences };
fs.writeFileSync('evidence/phase10-lead1-blocks-ab-v1/review/compare-results.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ fieldsCompared: compared, differenceCount: differences.length }));
for (const d of differences.slice(0, 30)) console.log(JSON.stringify(d).slice(0, 400));

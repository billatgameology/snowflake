import fs from 'node:fs';
const base = 'C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/out/phase10-lead2-saved-field/inputs/coarse/hil-large-batch-oct11/rows/oct11-hil-cold-step-t14p4-f0p1-cfl0p025-prism-only/';
const J = (f) => JSON.parse(fs.readFileSync(base + f, 'utf8'));
const spec = J('spec.json'), result = J('result.json');
const events = fs.readFileSync(base + 'events.jsonl', 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l));
const r = spec.row;
const nx = r.dimsN, ny = r.dimsN, nz = r.dimsN, plane = nx * ny;
const center = [Math.floor(nx / 2), Math.floor(ny / 2), Math.floor(nz / 2)];
const idx = (i, j, k) => k * plane + j * nx + i;
const coordsOf = (n) => { const k = Math.floor(n / plane); const q = n - k * plane; const j = Math.floor(q / nx); return [q - j * nx, j, k]; };
const hexd = (a, b) => (Math.abs(a) + Math.abs(b) + Math.abs(a + b)) / 2;
const rad = (x, y) => Math.max(Math.abs(x), Math.abs(y), Math.abs(x + y));
const seed = [];
{ const R = r.seedRadius, half = (r.seedThickness - 1) / 2;
  for (let k = center[2] - half; k <= center[2] + half; k++) for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) { if (hexd(di, dj) > R) continue; seed.push(idx(center[0] + di, center[1] + dj, k)); } }
if (seed.length !== result.seedSites) throw new Error('seed count');
const occ = new Set(seed);
function planeState(occ) {
  const rings = new Map(); let tip = 0;
  for (const n of occ) { const c = coordsOf(n); if (c[2] !== center[2]) continue; const d = rad(c[0] - center[0], c[1] - center[1]); rings.set(d, (rings.get(d) ?? 0) + 1); tip = Math.max(tip, d); }
  let core = -1; for (let d = 0; d <= tip; d++) { if ((rings.get(d) ?? 0) !== (d === 0 ? 1 : 6 * d)) break; core = d; }
  return { tip, core };
}
const states = [{ n: 0, time: 0, ...planeState(occ), count: occ.size }];
for (let e = 0; e < events.length; e++) {
  const ev = events[e]; if (ev.cycle !== e + 1) throw new Error('cycle');
  for (const c of ev.attached) occ.add(c.index);
  states.push({ n: e + 1, time: ev.simTimeSeconds, ...planeState(occ), count: occ.size });
}
const out = {};
const entry = states.find((s) => s.tip === 9);
out.entry = entry;
const snaps = result.spatialSnapshots;
out.roster = [];
function occAt(n) { const o = new Set(seed); for (let e = 0; e < n; e++) for (const c of events[e].attached) o.add(c.index); return o; }
let stage = null;
for (const rec of snaps) {
  const s = states[rec.completedCycles];
  out.roster.push({ path: rec.path, completedCycles: rec.completedCycles, tip: s.tip, core: s.core, time: rec.simTimeSeconds, stateTime: s.time, count: s.count });
  if (!stage && s.tip === 9) stage = rec;
}
out.stage = stage;
out.rosterStatesTipsFirstAt = {};
for (const s of states) if (!(s.tip in out.rosterStatesTipsFirstAt)) out.rosterStatesTipsFirstAt[s.tip] = { n: s.n, time: s.time, core: s.core };

// group computation at stage snapshot
const snap = J(stage.path);
const n = snap.record.completedCycles;
const O = occAt(n);
const { tip: T, core: K } = planeState(O);
const OFF = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]];
const dirs = [...OFF.map(([a, b]) => [a, b, 0]), [0, 0, 1], [0, 0, -1]];
function mask(c) {
  let m = 0;
  for (const [a, b, z] of dirs) {
    const nb = idx(c[0] + a, c[1] + b, c[2] + z), op = idx(c[0] - a, c[1] - b, c[2] - z);
    if (O.has(nb) && !O.has(op)) m++;
  }
  return m;
}
const groups = { P: [], L: [] };
const other = { hi: 0, lo: 0 };
const mismatches = [];
let tPlane = 0;
for (const cell of snap.cells) {
  const c = cell.coords;
  if (c[2] !== center[2]) continue;
  tPlane++;
  const rr = rad(c[0] - center[0], c[1] - center[1]);
  // recompute counts
  let nT = 0, nZ = 0;
  for (const [a, b, z] of dirs) { if (O.has(idx(c[0] + a, c[1] + b, c[2] + z))) { if (z === 0) nT++; else nZ++; } }
  if (nT !== cell.neighborCounts[0] || nZ !== cell.neighborCounts[1]) mismatches.push({ index: cell.index, rebuilt: [nT, nZ], stored: cell.neighborCounts });
  const m = mask(c);
  const inhibited = cell.facet === 'inhibited';
  const kind = inhibited ? 'class10' : (m === 0 ? 'emptyMask' : 'open');
  const rec = { r: rr, cell, m, kind, nT: cell.neighborCounts[0], nZ: cell.neighborCounts[1] };
  if (rr >= T && rr <= T + 1) groups.P.push(rec);
  else if (rr >= K + 1 && rr <= T - 1) groups.L.push(rec);
  else if (rr >= T + 2) other.hi++;
  else other.lo++;
}
const res = { T, K, gap: T - K, planeCells: tPlane, mismatches: mismatches.length, other };
for (const g of ['P', 'L']) {
  const arr = groups[g];
  const open = arr.filter((x) => x.kind === 'open');
  let sq = 0, ss = 0;
  for (const x of open) { sq += x.cell.alphaHKBoundary * x.cell.sigmaBoundary; ss += x.cell.sigmaOpp; }
  const Q = open.length ? sq / open.length : null, S = open.length ? ss / open.length : null;
  const byCounts = {}, radii = {}, shareNum = {};
  for (const x of arr) { const k = `${x.nT},${x.nZ}`; byCounts[k] = (byCounts[k] ?? 0) + 1; const rk = `r${x.r}-${x.kind}`; radii[rk] = (radii[rk] ?? 0) + 1; }
  for (const x of open) shareNum[x.cell.facet] = (shareNum[x.cell.facet] ?? 0) + x.cell.alphaHKBoundary * x.cell.sigmaBoundary;
  const shares = {}; for (const k of Object.keys(shareNum)) shares[k] = sq !== 0 ? shareNum[k] / sq : null;
  // sanity: open cells with sigmaOpp<=0
  res[g] = { cells: arr.length, open: open.length, ruleZeroInhibited: arr.filter((x) => x.kind === 'class10').length, ruleZeroEmptyMask: arr.filter((x) => x.kind === 'emptyMask').length,
    bothInhibitedAndEmptyMask: arr.filter((x) => x.kind === 'class10' && x.m === 0).length,
    openNonPositiveSigmaOpp: open.filter((x) => x.cell.sigmaOpp <= 0).length,
    Q, S, A: open.length ? Q / S : null, byCounts, qSharesByClass: shares, radii };
}
const P = res.P, L = res.L;
if (P.open && L.open) {
  res.D = P.Q - L.Q;
  res.V = 0.5 * (P.S - L.S) * (P.A + L.A);
  res.W = 0.5 * (P.A - L.A) * (P.S + L.S);
  res.identityResidual = res.D - (res.V + res.W);
}
let reading;
if (res.gap <= 1) reading = 'no lagging ring';
else if (!P.open || !L.open) reading = 'closed by rule';
else if (P.S <= 0 || L.S <= 0) reading = 'no vapor at open cells';
else if (res.D <= 0) reading = 'open tip side not ahead';
else if (3 * res.V >= 2 * res.D) reading = 'vapor term dominates';
else if (3 * res.V <= res.D) reading = 'conductance term dominates';
else reading = 'mixed';
res.reading = reading;
out.stageSnapshot = { path: stage.path, completedCycles: n, entryCycle: entry.n, entryTime: entry.time, elapsed: snap.record.simTimeSeconds - entry.time, snapTime: snap.record.simTimeSeconds };
out.result = res;
out.rosterTips = out.roster.map((x) => `${x.path} n=${x.completedCycles} tip=${x.tip} core=${x.core}`);
fs.writeFileSync(new URL('./blind-out.json', import.meta.url), JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));

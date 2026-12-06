import fs from "node:fs";
const W = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/";
const S = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/lead2/review/";
const t = JSON.parse(fs.readFileSync(W + "evidence/phase10-lead2-saved-field/table.json", "utf8"));
const b = JSON.parse(fs.readFileSync(S + "blind/blind-out.json", "utf8"));
const R=b.result; const B={completedCycles:b.stage.completedCycles, entryCycle:b.entry.n, entrySimTimeSeconds:b.entry.time, simTimeSeconds:b.stage.simTimeSeconds, elapsedSeconds:b.stageSnapshot.elapsed, tip:R.T, core:R.K, gap:R.gap, P:{...R.P, ruleZeroInhibited:R.P.ruleZeroInhibited, ruleZeroEmptyMask:R.P.ruleZeroEmptyMask}, L:R.L, D:R.D,V:R.V,W:R.W, reading:R.reading};
console.log("blind keys", Object.keys(b));
const s = t.stages.find((x) => x.rowId.includes("oct11") && x.rowId.endsWith("prism-only") && x.stageTip === 9);
const row = t.rows.find((r) => r.id === s.rowId);
const rs = row.snapshots.find((x) => x.path === "boundary-e19.json");
const rel = (a, c) => (a === c ? 0 : Math.abs(a - c) / Math.max(Math.abs(a), Math.abs(c)));
const out = [];
function cmp(name, mine, theirs, exact = true) {
  const r = typeof mine === "number" && typeof theirs === "number" ? rel(mine, theirs) : mine === theirs ? 0 : 1;
  out.push(`${name}: table=${JSON.stringify(mine)} blind=${JSON.stringify(theirs)} rel=${r}`);
}
const g = (o, k) => o[k];
cmp("snapshot", s.snapshot, "boundary-e" + 19 + ".json");
cmp("completedCycles", s.completedCycles, B.completedCycles);
cmp("rows.snapshot completedCycles", rs.completedCycles, B.completedCycles);
cmp("entry cycle", s.entry.cycle, B.entryCycle);
cmp("entry time", s.entry.simTimeSeconds, B.entrySimTimeSeconds);
cmp("snapshot time (rows)", rs.simTimeSeconds, B.simTimeSeconds ?? B.entrySimTimeSeconds);
cmp("elapsed", s.elapsedSeconds, B.elapsedSeconds);
cmp("T", s.tip, B.tip);
cmp("K", s.core, B.core);
cmp("gap", s.gap, B.gap);
for (const G of ["P", "L"]) {
  const m = s[G], x = B[G];
  cmp(G + " cells", s.cells[G].length, x.cells);cmp(G+" cells count field", m.cells, x.cells);
  cmp(G + " open", m.open, x.open);
  cmp(G + " ruleZero", m.ruleZero, x.ruleZeroInhibited + x.ruleZeroEmptyMask);
  cmp(G + " inhibited", m.ruleZeroByKind.inhibited, x.ruleZeroInhibited);
  cmp(G + " emptyMask", m.ruleZeroByKind.emptyMask, x.ruleZeroEmptyMask);
  cmp(G + " Q", m.Q, x.Q);
  cmp(G + " S", m.S, x.S);
  cmp(G + " A", m.A, x.A);
  const bc = {};
  for (const [k, v] of Object.entries(m.byCounts)) bc[k] = v;
  cmp(G + " byCounts", JSON.stringify(Object.entries(bc).sort()), JSON.stringify(Object.entries(x.byCounts).sort()));
  cmp(G + " qShares rough", m.qShares.rough, x.qSharesByClass.rough ?? 0);
  cmp(G + " qShares prism", m.qShares.prism, x.qSharesByClass.prism ?? 0);
  // radii from cells
  const rad = {};
  for (const c of s.cells[G]) {
    const k = `r${c.radius}-${c.ruleZero ? "class10" : "open"}`;
    rad[k] = (rad[k] ?? 0) + 1;
  }
  cmp(G + " radii", JSON.stringify(Object.entries(rad).sort()), JSON.stringify(Object.entries(x.radii).sort()));
}
cmp("D", s.split.D, B.D);
cmp("V", s.split.V, B.V);
cmp("W", s.split.W, B.W);
cmp("reading", s.reading.label, B.reading.startsWith("open tip side not ahead") ? "open tip side not ahead" : B.reading);
cmp("rule", s.reading.rule, "v");
console.log(out.join("\n"));
console.log("identity D-(V+W) table:", s.split.D - (s.split.V + s.split.W));
// ruleZero cells' representation
console.log("P ruleZero cell example", JSON.stringify(s.cells.P.find((c) => c.ruleZero)));
fs.writeFileSync(S + "main/t1.log", out.join("\n") + "\n");

// all 12 roster snapshots tips
const lines=[];
for(const sn of row.snapshots){const bs=b.roster.find(r=>r.path===sn.path);lines.push(sn.path+" table n="+sn.completedCycles+" tip="+sn.tip+" core="+sn.core+" | blind n="+bs.completedCycles+" tip="+bs.tip+" core="+bs.core+" time "+(sn.simTimeSeconds===bs.time?"eq":"DIFF"));}
const joined = lines.join(String.fromCharCode(10));
console.log(joined);
fs.appendFileSync(S + "main/t1.log", joined + String.fromCharCode(10));

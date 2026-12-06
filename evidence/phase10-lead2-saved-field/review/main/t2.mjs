import fs from "node:fs";
const W = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/";
const S = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/lead2/review/main/";
const t = JSON.parse(fs.readFileSync(W + "evidence/phase10-lead2-saved-field/table.json", "utf8"));
const NL = String.fromCharCode(10);
const log = [];
const say = (s) => { log.push(s); console.log(s); };
let bad = 0;
const fail = (s) => { bad++; say("FAIL " + s); };

// --- my own readings from cells
function summarize(cells) {
  const open = cells.filter((c) => !c.ruleZero);
  const n = open.length;
  if (n === 0) return { open: 0, rz: cells.length, Q: null, S: null, A: null };
  let q = 0, s = 0;
  for (const c of open) { q += c.alphaHKBoundary * c.sigmaBoundary; s += c.sigmaOpp; }
  const Q = q / n, Sv = s / n;
  return { open: n, rz: cells.length - n, Q, S: Sv, A: Q / Sv, nonpos: open.filter((c) => c.sigmaOpp <= 0).length };
}
function readingOf(entry) {
  if (!entry.snapshot) return { label: "not available", rule: "i" };
  if (entry.gap <= 1) return { label: "no lagging ring", rule: "ii" };
  const P = summarize(entry.cells.P), L = summarize(entry.cells.L);
  if (P.open === 0 || L.open === 0) return { label: "closed by rule", rule: "iii", groups: [P.open === 0 ? "P" : null, L.open === 0 ? "L" : null].filter(Boolean) };
  if (P.S <= 0 || L.S <= 0) return { label: "no vapor at open cells", rule: "iv" };
  const D = P.Q - L.Q;
  const V = 0.5 * (P.S - L.S) * (P.A + L.A);
  const Wt = 0.5 * (P.A - L.A) * (P.S + L.S);
  if (D <= 0) return { label: "open tip side not ahead", rule: "v", D, V, W: Wt };
  let label;
  if (3 * V >= 2 * D) label = "vapor term dominates";
  else if (3 * V <= D) label = "conductance term dominates";
  else label = "mixed";
  return { label, rule: "vi", D, V, W: Wt, P, L };
}
const rel = (a, b) => (a === b ? 0 : Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), 1e-300));
const near = (a, b, tol = 1e-12) => (a === null && b === null) || (a !== null && b !== null && rel(a, b) <= tol);

say("== Stage positions (24)");
const readings = new Map();
let nMatch = 0;
for (const e of t.stages) {
  const mine = readingOf(e);
  const rec = e.reading;
  const key = e.rowId + "@" + e.stageTip;
  readings.set(key, { mine, e });
  const ok = mine.label === rec.label && mine.rule === rec.rule;
  if (ok) nMatch++; else fail(key + " mine " + JSON.stringify(mine.label) + "/" + mine.rule + " rec " + rec.label + "/" + rec.rule);
  if (e.snapshot) {
    for (const G of ["P", "L"]) {
      const m = summarize(e.cells[G]);
      const r = e[G];
      if (r.cells !== e.cells[G].length) fail(key + G + " cells count");
      if (r.open !== m.open || r.ruleZero !== m.rz) fail(key + G + " open/ruleZero count");
      if (m.open > 0 && !(near(r.Q, m.Q, 1e-15) && near(r.S, m.S, 1e-15) && near(r.A, m.A, 1e-15))) fail(key + G + " Q/S/A " + rel(r.Q, m.Q) + " " + rel(r.S, m.S));
      if (r.ruleZeroByKind.inhibited + r.ruleZeroByKind.emptyMask !== r.ruleZero) fail(key + G + " kinds sum");
      const sh = r.cells ? r.ruleZero / r.cells : null;
      if (r.cells > 0 && r.ruleZeroShare !== sh) fail(key + G + " share");
      if (r.openNonpositiveSigmaOpp !== (m.nonpos ?? 0)) fail(key + G + " nonpos");
      for (const c of e.cells[G]) {
        if (G === "P" && !(c.radius >= e.tip && c.radius <= e.tip + 1)) fail(key + " P radius " + c.radius);
        if (G === "L" && !(c.radius >= e.core + 1 && c.radius <= e.tip - 1)) fail(key + " L radius " + c.radius);
        if (c.ruleZero && c.q !== 0) fail(key + " ruleZero cell q nonzero");
        if (!c.ruleZero && c.q !== c.alphaHKBoundary * c.sigmaBoundary) fail(key + " cell q");
        if (!c.ruleZero && c.facet === "inhibited") fail(key + " open cell is inhibited");
      }
    }
    if (e.split && mine.D !== undefined) {
      for (const k of ["D", "V", "W"]) if (!near(e.split[k], mine[k], 1e-14) && Math.abs(e.split[k] - mine[k]) > 1e-18) fail(key + " split " + k + " " + e.split[k] + " vs " + mine[k]);
      if (Math.abs(e.split.D - (e.split.V + e.split.W)) > 1e-15 * Math.abs(e.split.D) + 1e-18) fail(key + " identity");
    }
    if (e.gap !== e.tip - e.core) fail(key + " gap");
  }
}
say("stage readings matching recorded: " + nMatch + " of " + t.stages.length);
say("distinct (row,tip) stages: " + readings.size);

say("== Stage snapshot choice: first snapshot whose tip == stage tip");
for (const e of t.stages) {
  const row = t.rows.find((r) => r.id === e.rowId);
  const first = row.snapshots.find((s) => s.tip === e.stageTip);
  const exp = first ? first.path : null;
  if ((e.snapshot ?? null) !== exp) fail(e.rowId + " tip " + e.stageTip + " snapshot " + e.snapshot + " expected " + exp);
  if (first && (first.completedCycles !== e.completedCycles || first.core !== e.core || first.gap !== e.gap)) fail("snap mismatch " + e.rowId);
  const later = row.snapshots.filter((s) => s.tip === e.stageTip && s.path !== exp).map((s) => s.path);
  if (JSON.stringify(later) !== JSON.stringify((e.laterSnapshotsAtTip ?? []).map((x) => (typeof x === "string" ? x : x.path)))) say("note later snapshots differ " + e.rowId + e.stageTip + " " + JSON.stringify(later) + " vs " + JSON.stringify(e.laterSnapshotsAtTip));
  // tips monotone
  for (let i = 1; i < row.snapshots.length; i++) if (row.snapshots[i].tip < row.snapshots[i - 1].tip) fail("tip falls " + e.rowId);
}

say("== G6");
const isPrism = (id) => id.endsWith("prism-only") || id.endsWith("both");
const prismEntries = t.stages.filter((e) => isPrism(e.rowId));
const calls = prismEntries.filter((e) => readings.get(e.rowId + "@" + e.stageTip).mine.rule === "iii" || readings.get(e.rowId + "@" + e.stageTip).mine.rule === "v" || readings.get(e.rowId + "@" + e.stageTip).mine.rule === "vi");
say("prism-enabled positions " + prismEntries.length + ", calls " + calls.length);
const labels = new Set(calls.map((e) => readings.get(e.rowId + "@" + e.stageTip).mine.label));
let g6;
if (calls.length === 0) g6 = "not available";
else if (labels.size === 1 && [...labels][0] === "closed by rule") g6 = "closed by rule (same groups needed)";
else g6 = labels.size === 1 ? "single label " + [...labels][0] + " (only 'closed by rule' counts as one call)" : "row- or stage-dependent";
say("mine G6: " + g6 + "; labels: " + [...labels].join(" | "));
if (t.g6.label !== "row- or stage-dependent") fail("g6 label " + t.g6.label);
if (t.g6.callCount !== calls.length) fail("g6 callCount");
if (t.g6.calls.length !== calls.length) fail("g6 calls length");
for (const c of t.g6.calls) {
  const e = t.stages.find((x) => x.rowId === c.rowId && x.stageTip === c.stageTip);
  const m = readings.get(c.rowId + "@" + c.stageTip).mine;
  if (c.reading !== m.label) fail("g6 call reading " + c.rowId);
  if (c.elapsedSeconds !== e.elapsedSeconds) fail("g6 elapsed");
  if (c.ruleZero.P !== e.P.ruleZero || c.ruleZero.L !== e.L.ruleZero || c.ruleZero.PShare !== e.P.ruleZeroShare || c.ruleZero.LShare !== e.L.ruleZeroShare) fail("g6 ruleZero " + c.rowId);
}
const mineCallKeys = calls.map((e) => e.rowId + "@" + e.stageTip).sort().join();
const recCallKeys = t.g6.calls.map((c) => c.rowId + "@" + c.stageTip).sort().join();
if (mineCallKeys !== recCallKeys) fail("call set differs");
say("g6.callsOutOfEleven=" + t.g6.callsOutOfEleven + " prismEnabledPositions=" + t.g6.prismEnabledPositions + " notRead=" + JSON.stringify(t.g6.notRead));
const notAvail = prismEntries.filter((e) => !e.snapshot).map((e) => e.rowId + "@" + e.stageTip);
say("prism-enabled 'not available': " + notAvail.join(", "));
const ctrl = t.stages.filter((e) => !isPrism(e.rowId));
say("controls " + ctrl.length + ": " + JSON.stringify(ctrl.reduce((a, e) => { const l = readings.get(e.rowId + "@" + e.stageTip).mine.label; a[l] = (a[l] ?? 0) + 1; return a; }, {})));
if (t.g6.controls.length !== ctrl.length) fail("g6.controls length");
// 3V/D
for (const e of prismEntries.filter((x) => x.split)) {
  say("3V/D " + e.rowId.slice(-30) + " tip " + e.stageTip + " = " + (3 * e.split.V / e.split.D).toFixed(5) + "  |W|/V " + (Math.abs(e.split.W) / Math.abs(e.split.V)).toExponential(3) + " A rel diff " + rel(e.P.A, e.L.A).toExponential(2) + " facets P " + JSON.stringify(e.P.byFacet) + " L " + JSON.stringify(e.L.byFacet));
}

say("== Forecasts");
const h1 = ["gd21-hil-c1-h1-prism-only", "gd21-hil-c1-h1-both"];
const pos = [];
for (const r of h1) for (const tip of [16, 18]) pos.push(t.stages.find((x) => x.rowId === r && x.stageTip === tip));
const named = { 16: "boundary-e33.json", 18: "boundary-e37.json" };
const status = (clauses, held, notTested) => (notTested ? "not tested" : held === clauses ? "hit" : "miss");
function f(idn) {
  const rec = t.forecasts.find((x) => x.id === idn);
  let clauses = 0, held = 0, nt = false;
  if (idn === "F64" || idn === "F65" || idn === "F66") {
    for (const e of pos) {
      if (!e.snapshot) { nt = true; continue; }
      if (e.snapshot !== named[e.stageTip]) { nt = true; continue; }
      const P = summarize(e.cells.P), L = summarize(e.cells.L);
      if ((idn === "F64" || idn === "F66") && (P.open === 0 || L.open === 0)) { nt = true; continue; }
      clauses++;
      if (idn === "F64" && P.S > L.S) held++;
      if (idn === "F65" && e.P.ruleZero / e.P.cells > e.L.ruleZero / e.L.cells) held++;
      if (idn === "F66" && readings.get(e.rowId + "@" + e.stageTip).mine.label !== "conductance term dominates") held++;
    }
  } else if (idn === "F67") {
    for (const tip of [16, 18]) {
      const a = readings.get(h1[0] + "@" + tip).mine, b = readings.get(h1[1] + "@" + tip).mine;
      if (a.rule === "i" || b.rule === "i") { nt = true; continue; }
      clauses++;
      if (a.label === b.label && JSON.stringify(a.groups ?? null) === JSON.stringify(b.groups ?? null)) held++;
    }
  } else if (idn === "F68") {
    const m = readings.get("gd21-hil-c1-h3-neither@18").mine;
    clauses = 1;
    if (m.label === "not available" || m.label === "no lagging ring") held = 1;
  }
  const st = status(clauses, held, nt);
  say(idn + " mine " + st + " " + held + "/" + clauses + " | rec " + rec.status + " " + rec.clausesHeld + "/" + rec.clauses);
  if (st !== rec.status || held !== rec.clausesHeld || clauses !== rec.clauses) fail(idn);
  return st;
}
for (const id of ["F64", "F65", "F66", "F67", "F68"]) f(id);
for (const e of pos) say("F64-66 inputs " + e.rowId.slice(-10) + " tip " + e.stageTip + ": S_P " + e.P.S + " S_L " + e.L.S + " rzP " + e.P.ruleZeroShare + " rzL " + e.L.ruleZeroShare + " " + e.reading.label);
// F64/F65 ranges quoted in plan
const sps = pos.map((e) => e.P.S), sls = pos.map((e) => e.L.S);
say("S_P range " + Math.min(...sps) + " to " + Math.max(...sps) + "; S_L range " + Math.min(...sls) + " to " + Math.max(...sls));

say("== Checks and controls");
let allPass = true;
for (const r of t.rows) {
  const snaps = r.snapshots;
  const c2 = snaps.filter((s) => s.check2.passed).length, c3 = snaps.filter((s) => s.check3.passed).length, c4 = snaps.filter((s) => s.check4.passed).length;
  const cA = snaps.filter((s) => s.controlA === "failed").length, cAna = snaps.filter((s) => s.controlA === "not applicable").length;
  const cB = snaps.filter((s) => s.controlB === "failed").length;
  const cCf = snaps.filter((s) => s.controlCLaw && s.controlCLaw.passed === false).length;
  const cCp = snaps.filter((s) => s.controlCLaw && s.controlCLaw.passed === true).length;
  const maxLaw = Math.max(...snaps.map((s) => s.check4.maxLawDifference));
  const prismPos = snaps.filter((s) => s.prismPositive).length;
  const prismEnabled = isPrism(r.id);
  const nr = snaps.filter((s) => s.notRead && s.notRead.length).length + r.notRead.length;
  say(r.id.slice(-24).padEnd(24) + " n=" + snaps.length + " c2/3/4 " + c2 + "/" + c3 + "/" + c4 + " A fail " + cA + " na " + cAna + " B fail " + cB + " C fail " + cCf + " C pass " + cCp + " prismPos " + prismPos + " maxLaw " + maxLaw.toExponential(5) + " c5 " + r.check5.passed + " D " + r.controlD.outcome + "(" + r.controlD.problems.problemCount + ") notRead " + nr + " rowC " + r.controlC.outcome);
  if (snaps.length !== 12 || c2 !== 12 || c3 !== 12 || c4 !== 12 || !r.check5.passed || nr) { allPass = false; fail("check pass " + r.id); }
  if (cB !== 12 || cA !== 11 || cAna !== 1 || r.controlA.outcome !== "failed" || r.controlB.outcome !== "failed") fail("control A/B " + r.id);
  if (prismEnabled && (cCp !== 0 || cCf === 0 || r.controlC.outcome !== "failed")) fail("control C " + r.id);
  if (!prismEnabled && r.controlC.outcome !== "not applicable") fail("control C na " + r.id);
  if (r.controlD.outcome !== "failed") fail("control D " + r.id);
  if (r.controlD.mustFail !== (r.seedThickness === 1)) fail("D mustFail " + r.id);
  if (snaps[0].completedCycles !== 0 || snaps[0].controlA !== "not applicable") fail("first snapshot not seed " + r.id);
}
say("all rows pass checks 2-5 and no notRead: " + allPass);
say("total snapshots " + t.rows.reduce((a, r) => a + r.snapshots.length, 0));
const maxAll = Math.max(...t.rows.flatMap((r) => r.snapshots.map((s) => s.check4.maxLawDifference)));
say("max law difference over all: " + maxAll.toExponential(5));
// aggregate claims on the page
let emptyMaskAny = 0, nonposAny = 0, beyondAny = 0, insideAny = 0, holeElig = 0, attaches = 0;
for (const r of t.rows) for (const s of r.snapshots) {
  for (const G of ["P", "L"]) { emptyMaskAny += s[G].ruleZeroByKind.emptyMask; nonposAny += s[G].openNonpositiveSigmaOpp; }
  if (s.beyond && (typeof s.beyond === "number" ? s.beyond : s.beyond.cells ?? s.beyond.count ?? 0)) beyondAny++;
  if (s.inside && (typeof s.inside === "number" ? s.inside : s.inside.cells ?? s.inside.count ?? 0)) insideAny++;
}
say("emptyMask total in P/L over 144: " + emptyMaskAny + "; nonpos open: " + nonposAny + "; beyond nonzero snapshots " + beyondAny + "; inside nonzero " + insideAny);
const s0 = t.rows[2].snapshots[7];
say("beyond/inside example " + JSON.stringify(s0.beyond) + " " + JSON.stringify(s0.inside));
// hole fill eligibility / attaches at calls
for (const e of prismEntries.filter((x) => x.snapshot)) for (const G of ["P", "L"]) {
  holeElig += e[G].holeFillEligible; attaches += e[G].attachesKinetic + e[G].attachesHole;
}
say("at the eight calls: holeFillEligible " + holeElig + ", attaches " + attaches);
// the 'every open cell rough' claim for six calls
for (const e of prismEntries.filter((x) => x.snapshot)) {
  const open = [...e.cells.P, ...e.cells.L].filter((c) => !c.ruleZero);
  const nonRough = open.filter((c) => c.facet !== "rough").length;
  const alphas = new Set(open.map((c) => c.alphaHKBoundary));
  const rzNon10 = [...e.cells.P, ...e.cells.L].filter((c) => c.ruleZero && c.facet !== "inhibited").length;
  const pOpenSig = new Set(e.cells.P.filter((c) => !c.ruleZero).map((c) => c.sigmaOpp)).size;
  const r1 = e.cells.P.filter((c) => c.radius === e.tip + 1);
  const r1all10 = r1.every((c) => c.ruleZero === "inhibited");
  const pRing = e.cells.P.filter((c) => c.radius === e.tip);
  say(e.rowId.slice(-12) + " tip " + e.stageTip + ": open " + open.length + " nonRough " + nonRough + " alphaHK set " + [...alphas].join("|") + " rz non-[10] " + rzNon10 + " P-open distinct sigmaOpp " + pOpenSig + " r=T+1 cells " + r1.length + " all [10] " + r1all10 + " tip ring cells " + pRing.length + " tip ring open " + pRing.filter((c) => !c.ruleZero).length + " nZ>0 any " + open.some((c) => c.nZ > 0));
}
fs.writeFileSync(S + "t2.log", log.join(NL) + NL);
say("FAILS: " + bad);

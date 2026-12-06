import fs from "node:fs";
const W = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/";
const S = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/lead2/review/main/";
const E = W + "evidence/phase10-lead2-saved-field/";
const t = JSON.parse(fs.readFileSync(E + "table.json", "utf8"));
const readme = fs.readFileSync(E + "README.md", "utf8");
const NL = String.fromCharCode(10);
const lines = readme.split(NL);
const out = [];
const say = (s) => { out.push(s); console.log(s); };
const p6 = (x) => (x === 0 ? "0.00000" : Number(x).toPrecision(6).replace("e-", "e-"));
const fix = (x, n) => Number(x).toFixed(n);
const um = (tip, rep) => (tip * (rep === "coarse" ? 0.35 : 0.175)).toFixed(2);
const short = (id) => {
  if (id.startsWith("oct11")) return "coarse " + id.split("-cfl0p025-")[1];
  return id.replace("gd21-hil-c1-", "");
};
// helper: does README contain exact line
const lineSet = new Set(lines.map((l) => l.trim()));
let expectedLines = 0, foundLines = 0;
const missing = [];
function expect(l, label) {
  expectedLines++;
  if (lineSet.has(l)) foundLines++;
  else missing.push(label + NL + "   expected: " + l);
}
const prismRows = ["oct11-hil-cold-step-t14p4-f0p1-cfl0p025-prism-only", "oct11-hil-cold-step-t14p4-f0p1-cfl0p025-both", "gd21-hil-c1-h1-prism-only", "gd21-hil-c1-h1-both"];
const stagesOf = (id) => t.stages.filter((s) => s.rowId === id);
const share = (g) => (g.ruleZeroShare === null ? "–" : fix(g.ruleZeroShare, 3));
// G6 table
for (const id of ["oct11-hil-cold-step-t14p4-f0p1-cfl0p025-prism-only", "oct11-hil-cold-step-t14p4-f0p1-cfl0p025-both", "gd21-hil-c1-h1-prism-only", "gd21-hil-c1-h1-both"]) {
  for (const s of stagesOf(id)) {
    const l = `| ${short(id)} | tip ${s.stageTip} (${um(s.stageTip, s.representation ?? (id.startsWith("oct11") ? "coarse" : "fine"))} µm) | e${s.snapshot.replace("boundary-e", "").replace(".json", "")} | ${s.elapsedSeconds} | ${s.reading.label} | ${s.P.ruleZero} (${share(s.P)}) | ${s.L.ruleZero} (${share(s.L)}) |`;
    expect(l, "G6 " + id + s.stageTip);
  }
}
// split table
for (const id of prismRows) {
  for (const s of stagesOf(id)) {
    const sp = s.split;
    const l = `| ${short(id)} | ${s.stageTip} | ${p6(s.P.Q)} | ${p6(s.L.Q)} | ${p6(s.P.S)} | ${p6(s.L.S)} | ${p6(s.P.A)} | ${p6(s.L.A)} | ${p6(sp.D)} | ${p6(sp.V)} | ${p6(sp.W)} | ${p6((3 * sp.V) / sp.D)} | ${s.reading.label} |`;
    expect(l, "split " + id + s.stageTip);
  }
}
// counts and shares table
const shares = (g) => `${fix(g.qShares.prism, 3)}, ${fix(g.qShares.rough, 3)}`;
const counts = (g) => Object.entries(g.byCounts).map(([k, v]) => [k, v]).sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => `(${k}) ${v}`).join(", ");
for (const id of prismRows) {
  for (const s of stagesOf(id)) {
    const l = `| ${short(id)} | ${s.stageTip} | ${counts(s.P)} | ${shares(s.P)} | ${counts(s.L)} | ${shares(s.L)} | ${fix(s.P.meansOpen.fill, 3)}, ${fix(s.L.meansOpen.fill, 3)} |`;
    expect(l, "counts " + id + s.stageTip);
  }
}
// 24 stage table
const all = t.stages;
for (const s of all) {
  const rep = s.rowId.startsWith("oct11") ? "coarse" : "fine";
  const tipum = `${s.stageTip} (${um(s.stageTip, rep)})`;
  let l;
  if (!s.snapshot) l = `| ${short(s.rowId)} | ${tipum} | none | – | – | – | – | – | ${s.reading.label} |`;
  else l = `| ${short(s.rowId)} | ${tipum} | e${s.snapshot.replace("boundary-e", "").replace(".json", "")} | ${s.completedCycles} | ${fix(s.elapsedSeconds, 3)} | ${s.tip} / ${s.core} / ${s.gap} | ${s.P.cells}, ${s.P.open}, ${s.P.ruleZero} (${share(s.P)}) | ${s.L.cells}, ${s.L.open}, ${s.L.ruleZero} (${share(s.L)}) | ${s.reading.label} |`;
  expect(l, "stage24 " + s.rowId + s.stageTip);
}
// checks table
for (const r of t.rows) {
  const sn = r.snapshots;
  const c2 = sn.filter((s) => s.check2.passed).length, c3 = sn.filter((s) => s.check3.passed).length, c4 = sn.filter((s) => s.check4.passed).length;
  const maxLaw = Math.max(...sn.map((s) => s.check4.maxLawDifference));
  const A = sn.filter((s) => s.controlA === "failed").length, Ana = sn.filter((s) => s.controlA === "not applicable").length;
  const B = sn.filter((s) => s.controlB === "failed").length;
  const C = r.controlC.outcome === "not applicable" ? "not applicable" : `failed (on ${r.controlC.failingSnapshots.length})`;
  const mf = r.controlD.mustFail ? "yes" : "reported";
  const l = `| ${short(r.id)} | ${c2} / ${c3} / ${c4} | ${p6(maxLaw)} | failed (on ${A}; ${Ana} at n = 0) | failed (on ${B}) | ${C} | ${r.check5.passed ? "passed" : "FAILED"} | failed, ${r.controlD.problems.problemCount} differences (${mf}) |`;
  expect(l, "check " + r.id);
}
// forecast table
for (const f of t.forecasts) {
  const l = `| ${f.id} | ${f.forecast.replace("S_P > S_L", "S_P > S_L")} | ${f.confidence} | **${f.status === "hit" ? "Hit" : f.status}**: ${f.clausesHeld} of ${f.clauses} clause${f.clauses === 1 ? "" : "s"} hold${f.clauses === 1 ? "s" : ""} |`;
  expect(l, "forecast " + f.id);
}
// host table from meta
const metaLabels = ["line2-verify-coarse", "line3-restore-coarse", "line4-verify-restored-coarse", "line5-verify-fine", "line6-restore-fine", "line7-verify-restored-fine", "line8-inputs", "line9-read"];
metaLabels.forEach((lab, i) => {
  const m = fs.readFileSync(E + "logs/" + lab + ".meta", "utf8");
  const wall = Number(m.match(/wall_s: (\d+)e-3/)[1]) / 1000;
  const peak = Number(m.match(/peak_rss_mib: ([\d.]+)/)[1]);
  const ex = fs.readFileSync(E + "logs/" + lab + ".exit", "utf8").trim();
  expect(`| ${i + 2} | \`${lab}\` | ${ex} | ${wall.toFixed(3)} | ${peak.toFixed(1)} |`, "host " + lab);
});
say(`regenerated table lines expected ${expectedLines}, found verbatim in README ${foundLines}`);
for (const m of missing) say("MISSING " + m);

// --- token pool pass for prose numbers
const tokens = [];
const tokRe = /[−-]?\d[\d,]*\.?\d*(?:e[−-]?\d+)?/g;
let inFence = false;
lines.forEach((l, i) => {
  if (l.startsWith("```")) { inFence = !inFence; return; }
  if (inFence) return;
  if (l.startsWith("|")) return; // tables covered above (rows regenerated)
  for (const m of l.matchAll(tokRe)) tokens.push({ line: i + 1, tok: m[0], ctx: l.trim().slice(0, 100) });
});
say("prose numeric tokens (outside code fences and table rows): " + tokens.length);
fs.writeFileSync(S + "t3-prose-tokens.json", JSON.stringify(tokens, null, 1));
// tables lines not matched to a generated row (all pipe rows) -> report count of pipe rows not expected
const expectedSet = new Set();
fs.writeFileSync(S + "t3.log", out.join(NL) + NL);

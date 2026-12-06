import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const W = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/";
const S = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/lead2/review/main/";
const NL = String.fromCharCode(10);
const out = [];
const say = (s) => { out.push(s); console.log(s); };
const sha = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const E = W + "evidence/phase10-lead2-saved-field/";
const t = JSON.parse(fs.readFileSync(E + "table.json", "utf8"));
const i = JSON.parse(fs.readFileSync(E + "inputs.json", "utf8"));
// table receipt digest
say("table.inputsReceiptSha256 == sha256(inputs.json): " + (t.inputsReceiptSha256 === sha(E + "inputs.json")));
say("table.json == out original: " + fs.readFileSync(E + "table.json").equals(fs.readFileSync(W + "out/phase10-lead2-saved-field/table.json")));
say("inputs.json == out receipt: " + fs.readFileSync(E + "inputs.json").equals(fs.readFileSync(W + "out/phase10-lead2-saved-field/inputs/receipt.json")));
// owner manifests
const m1 = JSON.parse(fs.readFileSync(W + "docs/nas-assets/manifests/hil-exploration-results/2026-10-21.json", "utf8"));
const m2 = JSON.parse(fs.readFileSync(W + "docs/nas-assets/manifests/hil-growth-dynamics/2026-10-21-v1.json", "utf8"));
const s1 = fs.readFileSync(W + "docs/nas-assets/manifests/hil-exploration-results/2026-10-21.json", "utf8");
const s2 = fs.readFileSync(W + "docs/nas-assets/manifests/hil-growth-dynamics/2026-10-21-v1.json", "utf8");
for (const [c, s] of [[i.collections[0], s1], [i.collections[1], s2]]) {
  say(c.key + ": archiveSha in owner manifest " + s.includes(c.archiveSha256) + ", memberIndexSha in owner manifest " + s.includes(c.memberIndexSha256) + ", members " + c.members.length);
}
say("expected protocol digests: 8264fa65 " + i.collections[0].archiveSha256.startsWith("8264fa65") + ", b1306bb0 " + i.collections[0].memberIndexSha256.startsWith("b1306bb0") + ", 7b62ee77 " + i.collections[1].archiveSha256.startsWith("7b62ee77") + ", fd76641b " + i.collections[1].memberIndexSha256.startsWith("fd76641b"));
say("receipt members total " + (i.collections[0].members.length + i.collections[1].members.length) + "; c1Inputs " + JSON.stringify(i.c1Inputs) + "; problems " + i.problems.length + "; passed " + i.passed);
// member bytes on disk in out/
let ok = 0, bad = 0;
for (const c of i.collections) for (const m of c.members) {
  const f = W + "out/phase10-lead2-saved-field/inputs/" + m.file;
  if (!fs.existsSync(f)) { bad++; continue; }
  const b = fs.readFileSync(f);
  if (b.length === m.bytes && crypto.createHash("sha256").update(b).digest("hex") === m.sha256) ok++; else bad++;
}
say("extracted members matching receipt bytes+sha256 on disk: " + ok + " ok, " + bad + " bad");
// per-row member count 16
const per = {};
for (const c of i.collections) for (const m of c.members) { const row = m.path.split("/rows/")[1].split("/")[0]; per[row] = (per[row] ?? 0) + 1; }
say("rows " + Object.keys(per).length + ", members per row: " + [...new Set(Object.values(per))].join(","));
// MANIFEST pins
const man = JSON.parse(fs.readFileSync(W + "evidence/MANIFEST.json", "utf8"));
const pins = man.files ?? man;
function walk(d) {
  const r = [];
  for (const n of fs.readdirSync(d)) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) r.push(...walk(p)); else r.push(p); }
  return r;
}
const files = walk(E);
let pinOk = 0, pinBad = [];
for (const f of files) {
  const rel = "phase10-lead2-saved-field/" + path.relative(E, f).split(path.sep).join("/");
  const pin = pins[rel];
  if (!pin) { pinBad.push("unpinned " + rel); continue; }
  const b = fs.readFileSync(f);
  if (pin.bytes === b.length && pin.sha256 === crypto.createHash("sha256").update(b).digest("hex")) pinOk++; else pinBad.push("mismatch " + rel);
}
const pinnedForFolder = Object.keys(pins).filter((k) => k.startsWith("phase10-lead2-saved-field/"));
say("folder files " + files.length + ", pinned and matching " + pinOk + ", problems " + JSON.stringify(pinBad) + ", pins for folder " + pinnedForFolder.length);
const extraPins = pinnedForFolder.filter((k) => !fs.existsSync(E + k.slice("phase10-lead2-saved-field/".length)));
say("pins without a file: " + JSON.stringify(extraPins));
say("manifest top keys: " + Object.keys(man).slice(0, 5).join(","));
// exits
const logs = fs.readdirSync(E + "logs").filter((n) => n.endsWith(".exit"));
say("exit files " + logs.length + ": " + logs.map((n) => n + "=" + fs.readFileSync(E + "logs/" + n, "utf8").trim()).join(" "));
const errs = fs.readdirSync(E + "logs").filter((n) => n.endsWith(".err")).map((n) => n + ":" + fs.statSync(E + "logs/" + n).size);
say("err sizes " + errs.join(" "));
say("head-at-start " + fs.readFileSync(E + "logs/head-at-start.txt", "utf8").trim() + "; tree-at-start bytes " + fs.statSync(E + "logs/tree-at-start.txt").size);
fs.writeFileSync(S + "t4.log", out.join(NL) + NL);

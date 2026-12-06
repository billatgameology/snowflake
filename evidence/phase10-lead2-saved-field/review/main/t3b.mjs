import fs from "node:fs";
const W = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/";
const S = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/lead2/review/main/";
const E = W + "evidence/phase10-lead2-saved-field/";
const NL = String.fromCharCode(10);
const t = JSON.parse(fs.readFileSync(E + "table.json", "utf8"));
const readme = fs.readFileSync(E + "README.md", "utf8");
const flat = readme.split(NL).join(" ");
const out = [];
let pass = 0, fail = 0;
function chk(name, cond, tokens) {
  const present = tokens.every((x) => flat.includes(x));
  if (cond && present) pass++; else { fail++; out.push("FAIL " + name + " cond=" + cond + " tokensPresent=" + present); }
}
const st = (rowEnd, tip) => t.stages.find((s) => s.rowId.endsWith(rowEnd) && s.stageTip === tip);
const cp9 = st("cfl0p025-prism-only", 9), cb9 = st("cfl0p025-both", 9);
const six = t.stages.filter((s) => s.reading.rule === "vi");
chk("six calls", six.length === 6, ["The six \"vapor term dominates\" calls"]);
chk("A_L tip8 0.293326", Number(six[0].L.A.toPrecision(6)) === 0.293326, ["0.293326 at 0.35"]);
chk("A fine 0.453599", Number(six[2].L.A.toPrecision(6)) === 0.453599, ["0.453599 at 0.175"]);
const relmax = Math.max(...six.map((s) => Math.abs(s.P.A - s.L.A) / Math.max(s.P.A, s.L.A)));
chk("A agree 4.9e-16", relmax < 4.95e-16 && relmax > 4.85e-16, ["4.9e-16"]);
const wmax = Math.max(...six.map((s) => Math.abs(s.split.W)));
chk("|W| max 1.7e-18", wmax < 1.75e-18 && wmax > 1.65e-18, ["1.7e-18"]);
chk("3V/D", six.every((s) => (3 * s.split.V / s.split.D).toFixed(5) === "3.00000"), ["3.00000"]);
chk("six [20] carry 0.320", cp9.P.qShares.prism.toFixed(3) === "0.320" && cb9.P.qShares.prism.toFixed(3) === "0.320", ["0.320 of P"]);
chk("A_P e19", cp9.P.A.toPrecision(6) === "0.276485" && cb9.P.A.toPrecision(6) === "0.276443", ["0.276485 for prism-only, 0.276443 for both"]);
const mn = (x) => x.toPrecision(6).replace("-", String.fromCharCode(8722));
chk("W e19", mn(cp9.split.W) === String.fromCharCode(8722) + "0.000120650" && mn(cb9.split.W) === String.fromCharCode(8722) + "0.000120575", [mn(cp9.split.W), mn(cb9.split.W)]);
chk("V e19", cp9.split.V.toPrecision(6) === "0.0000946838" && cb9.split.V.toPrecision(6) === "0.0000948810", ["0.0000946838", "0.0000948810"]);
chk("D e19", mn(cp9.split.D) === String.fromCharCode(8722) + "0.0000259658" && mn(cb9.split.D) === String.fromCharCode(8722) + "0.0000256936", [mn(cp9.split.D), mn(cb9.split.D)]);
const snaps = t.rows.flatMap((r) => r.snapshots);
chk("144 snapshots", snaps.length === 144, ["144 snapshots"]);
chk("empty mask zero", snaps.every((s) => s.P.ruleZeroByKind.emptyMask === 0 && s.L.ruleZeroByKind.emptyMask === 0), ["no P or L cell has an empty opposing mask"]);
chk("nonpos zero", snaps.every((s) => s.P.openNonpositiveSigmaOpp === 0 && s.L.openNonpositiveSigmaOpp === 0), ["No open cell has `sigmaOpp` ≤ 0"]);
chk("beyond/inside zero", snaps.every((s) => (s.beyond?.cells ?? 0) === 0 && (typeof s.inside === "number" ? s.inside : s.inside?.cells ?? 0) === 0), ["No central-plane boundary"]);
chk("8 of 11", t.g6.callsOutOfEleven === "8 of 11", ["8 calls of at most 11"]);
chk("eleven controls 'no lagging ring'", t.g6.controls.filter((c) => c.reading === "no lagging ring").length === 11 && t.g6.controls.filter((c) => c.reading === "not available").length === 1, ["eleven read", "h3-basal-only"]);
chk("h3 e33 e37 e41 tips", ["h3-prism-only", "h3-both"].every((id) => { const r = t.rows.find((x) => x.id.endsWith(id)); return [33, 37, 41].map((k) => r.snapshots.find((s) => s.path === "boundary-e" + k + ".json").tip).join() === "15,17,19"; }), ["tips 15, 17 and 19"]);
chk("size 1,152,877", fs.statSync(E + "table.json").size === 1152877, ["1,152,877 bytes"]);
chk("F68 e53 1.212", st("h3-neither", 18).snapshot === "boundary-e53.json" && st("h3-neither", 18).elapsedSeconds.toFixed(3) === "1.212" && st("h3-neither", 18).gap === 0, ["e53", "1.212 s"]);
const rows = (id) => t.rows.find((r) => r.id.endsWith(id));
const dd = (id, k) => rows(id).controlD.problems.problems.filter((p) => p.startsWith("coarse-plus-fine-thick tip 8 fraction 0:"));
chk("control D thick entries", dd("h3-neither")[0].includes("cycle 3379") && dd("h3-neither")[0].includes("C1 3385") && dd("h3-basal-only")[0].includes("cycle 3503") && dd("h3-basal-only")[0].includes("C1 3509") && dd("h3-prism-only")[0].includes("cycle 675") && dd("h3-prism-only")[0].includes("C1 720") && dd("h3-both")[0].includes("cycle 674") && dd("h3-both")[0].includes("C1 718"), ["3379", "3503", "3385", "3509", "675", "720", "674", "718"]);
chk("hole fill/attaches at calls", t.stages.filter((s) => s.reading.call).every((s) => ["P", "L"].every((g) => s[g].holeFillEligible === 0 && s[g].attachesKinetic === 0 && s[g].attachesHole === 0)), ["no P or L cell is eligible for hole fill"]);
chk("F66 W zero [20] none", t.stages.filter((s) => s.rowId.includes("h1") && s.reading.call).every((s) => [...s.cells.P, ...s.cells.L].every((c) => c.facet !== "prism")), ["no P or L cell is [20]"]);
// fill column claim for e19 etc. verified by table regeneration
out.push("prose/claim checks passed " + pass + ", failed " + fail);
// token counts
const tokRe = /[−-]?\d[\d,]*\.?\d*(?:e[−-]?\d+)?/g;
let tableTokens = 0, proseTokens = 0, fenced = 0, inFence = false;
for (const l of readme.split(NL)) {
  if (l.startsWith("```")) { inFence = !inFence; continue; }
  const n = [...l.matchAll(tokRe)].length;
  if (inFence) fenced += n; else if (l.startsWith("|")) tableTokens += n; else proseTokens += n;
}
out.push("numeric tokens: table rows " + tableTokens + ", prose " + proseTokens + ", command fences " + fenced);
console.log(out.join(NL));
fs.writeFileSync(S + "t3b.log", out.join(NL) + NL);

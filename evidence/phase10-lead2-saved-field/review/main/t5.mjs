import fs from "node:fs";
const W = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/";
const S = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/lead2/review/main/";
const NL = String.fromCharCode(10);
const out = [];
const say = (s) => { out.push(s); console.log(s); };
const plan = fs.readFileSync(W + "docs/plans/phase10-two-month-program-nov30.md", "utf8").split(NL);
const readme = fs.readFileSync(W + "evidence/phase10-lead2-saved-field/README.md", "utf8");
const t = JSON.parse(fs.readFileSync(W + "evidence/phase10-lead2-saved-field/table.json", "utf8"));
const protoLine = plan[2958]; // line 2959
const q1 = protoLine.indexOf(String.fromCharCode(34));
const q2 = protoLine.indexOf(String.fromCharCode(34) + " Operating rule 8");
const scope = protoLine.slice(q1 + 1, q2);
say("protocol scope sentence length " + scope.length);
const flat = readme.split(NL).join(" ").split("> ").join("");
const flatR = flat.split("  ").join(" ");
say("README contains scope sentence verbatim (after joining quote lines): " + flatR.includes(scope));
say("table.json scopeSentence equals protocol: " + (t.scopeSentence === scope));
say("g6.scopeSentence equals protocol: " + (t.g6.scopeSentence === scope));
const r8 = plan[352] + " " + plan[353] + " " + plan[354];
say("rule 8 text in plan: " + r8.trim());
say("README rule8 note equals table.json rule8Note: " + flatR.includes(t.rule8Note));
say("README arm note present: " + readme.includes("Arm differences are software ablations (lesson E5)."));
say("README F64/F65 caveat present: " + readme.includes("a hit is not evidence about lead 2"));
// words scan
const words = ["because", "mechanism", "explain", "validat", "caus", "physical", "nature", "attachment", "proves", "shows", "demonstrat", "confirm"];
const lines = readme.split(NL);
for (const w of words) {
  lines.forEach((l, i) => { if (l.toLowerCase().includes(w)) say("word '" + w + "' L" + (i + 1) + ": " + l.trim().slice(0, 150)); });
}
fs.writeFileSync(S + "t5.log", out.join(NL) + NL);

import { readFileSync } from "node:fs";
const rec = readFileSync("C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/docs/decisions/0065-add-event-stepping-accelerated-relaxation-and-rough-site-completion.md", "utf8").replace(/\s+/g, " ");
const d = readFileSync("C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/wp3-protocol/drafter/protocol-final.md", "utf8").split("\n");
const quoted = d.filter((l) => l.trim().startsWith(">")).map((l) => l.replace(/^\s*>\s?/, "").trim()).filter(Boolean);
for (const q of quoted) {
  const s = q.replace(/^- /, "").replace(/\s+/g, " ").replace(/^\*Checks that the code is the rule:\*/, "*Checks that the code is the rule:*");
  const ok = rec.includes(s);
  console.log(ok ? "OK  " : "DIFF", s.slice(0, 80));
  if (!ok) {
    // find longest matching prefix
    let lo = 0;
    for (let i = 1; i <= s.length; i++) { if (rec.includes(s.slice(0, i))) lo = i; else break; }
    console.log("   first mismatch at", lo, JSON.stringify(s.slice(Math.max(0, lo - 30), lo + 60)));
    const at = rec.indexOf(s.slice(0, lo));
    console.log("   record   :", JSON.stringify(rec.slice(at + Math.max(0, lo - 30), at + lo + 60)));
  }
}

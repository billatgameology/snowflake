import fs from 'node:fs';
const d = fs.readFileSync('C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/wp3-protocol/drafter/protocol-draft.md','utf8').split('\n');
const r = fs.readFileSync('C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/docs/decisions/0065-add-event-stepping-accelerated-relaxation-and-rough-site-completion.md','utf8').split('\n');
const strip = s => s.replace(/^\s*>\s?/,'').replace(/^\s*[-*]\s+/,'').trim();
const pairs = [[237,42],[440,45],[441,46],[442,47],[443,48],[445,50]];
for (const [dl, rl] of pairs) {
  let a = strip(d[dl-1]), b = strip(r[rl-1]);
  if (dl===440) a = a.replace(/^- /,'');
  const norm = s => s.replace(/^- /,'').replace(/^\*Checks that the code is the rule:\*\s*/,'*Checks that the code is the rule:* ').replace(/^The protocol/,'The protocol');
  a = norm(a); b = norm(b);
  if (a === b) { console.log(dl, 'IDENTICAL'); continue; }
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  console.log(dl, 'DIFF at', i, '\nDRAFT:', a.slice(Math.max(0,i-40), i+80), '\nREC  :', b.slice(Math.max(0,i-40), i+80));
}
// futureChecks lines

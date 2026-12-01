import fs from 'node:fs';
const root='C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/';
const j = JSON.parse(fs.readFileSync(root+'evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json','utf8'));
const d = fs.readFileSync('C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/wp3-protocol/drafter/protocol-draft.md','utf8').split('\n');
for (let k=0;k<4;k++){
  const line = d[450+k];
  const m = line.match(/"(.*)"\s*$/);
  console.log(k+1, m && m[1]===j.futureChecks[k] ? 'SAME' : 'DIFF\n'+(m&&m[1])+'\n'+j.futureChecks[k]);
}
// row bytes
for (const r of j.rows) console.log(r.rowId, r.tick, r.cell, r.simTimeSeconds, r.ratioDxOverX0, r.replayWallSeconds);
// results.json
const res = JSON.parse(fs.readFileSync(root+'evidence/hil-front-forecast-2026-11-26/results.json','utf8'));
console.log(Object.keys(res));
fs.writeFileSync('C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/wp3-protocol/facts/res-keys.txt', JSON.stringify(res,null,1).slice(0,200));

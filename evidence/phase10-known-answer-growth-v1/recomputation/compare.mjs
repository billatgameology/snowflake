import fs from 'node:fs';
const WT='C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/';
const R=JSON.parse(fs.readFileSync('recomputed.json','utf8'));
const T=JSON.parse(fs.readFileSync(WT+'out/phase10-known-answer-growth/table.json','utf8'));
const rows=[];
function cmp(field,rv,tv){
  let agree,rel=null;
  if(typeof rv==='number'&&typeof tv==='number'){ rel=rv===tv?0:Math.abs(rv-tv)/Math.max(Math.abs(rv),Math.abs(tv)); agree=Number.isInteger(rv)&&Number.isInteger(tv)?rv===tv:rel<=1e-12; }
  else agree=rv===tv;
  rows.push({field,recomputed:String(rv),table:String(tv),agree,relativeDifference:rel});
}
for(const arm of ['k5-v7','k5-v6']){
  const a=R.arms[arm],t=T.arms[arm],p=arm+'.';
  cmp(p+'stop',a.stopReason,t.stop);
  cmp(p+'timeToSizeSeconds',a.tK5Seconds,t.timeToSizeSeconds);
  cmp(p+'referenceSeconds',a.tRefSeconds,t.referenceSeconds);
  cmp(p+'error',a.e,t.error);
  cmp(p+'checkMet',a.checkMet,t.checkMet);
  cmp(p+'reachedTarget',a.stopReason==='target'&&a.rowsReachStopMass,t.reachedTarget);
  a.history.forEach((h,i)=>{const th=t.history[i];
    cmp(p+`history${h.radiusCells}.radius`,h.radiusCells,th.radiusCells);
    cmp(p+`history${h.radiusCells}.seconds`,h.seconds,th.seconds);
    cmp(p+`history${h.radiusCells}.referenceSeconds`,h.referenceSeconds,th.referenceSeconds);
    cmp(p+`history${h.radiusCells}.error`,h.e,th.error);});
  cmp(p+'startRadiusCells',a.R0,t.startRadiusCells);
  cmp(p+'stopRadiusCells',a.Rstop,t.stopRadiusCells);
  for(const [k,tk] of [['compactnessMean','compactnessMean'],['ledgerLargestResidual','ledgerLargestResidual'],['ledgerLargestOverRoundingBound','ledgerLargestOverRoundingBound'],['timeConsistent','timeConsistent'],['batchesD6h','batchesD6h'],['readoutsD6h','readoutsD6h'],['updates','updates'],['steps','steps'],['topologyUpdates','topologyUpdates'],['holeFills','holeFills'],['sweeps','sweeps']]) cmp(p+k,a[k],t[tk]);
}
for(const f of T.forecasts) cmp('forecast '+f.id,R.forecasts[f.id].outcome,f.outcome);
fs.writeFileSync('comparison.json',JSON.stringify(rows,null,1));
for(const r of rows) if(!r.agree||r.relativeDifference>0) console.log(r.field,r.recomputed,r.table,r.agree,r.relativeDifference);
console.log(rows.length,'compared;','disagree:',rows.filter(r=>!r.agree).length);

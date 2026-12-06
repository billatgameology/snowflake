import fs from 'node:fs';
import { kineticLength, vKin } from 'file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/core/src/index.ts';
const WT='C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/';
const SQ=Math.sqrt(3)/2;
const Rm=m=>Math.cbrt(3*m*SQ/(4*Math.PI));
const massOf=R=>4*Math.PI*R**3/(3*SQ);
const refRow=JSON.parse(fs.readFileSync(WT+'evidence/phase10-known-answer-v1/rows/k1-ball12-a0p1.reference.json','utf8'));
const REff=refRow.cavityRadius.value;
function tref(cond,R0,R){
  const dx=cond.dxUm*1e-6, X0=kineticLength(cond.tempC,cond.pressurePa), v=vKin(cond.tempC);
  const Re=REff*dx, r0=R0*dx, r=R*dx, a=cond.alphaHKConstant;
  return ((r*r-r0*r0)/2+(X0/a)*(r-r0)-(r**3-r0**3)/(3*Re))/(X0*v*cond.sigmaInfinity);
}
function crossing(rec,mass){
  const rows=rec.rows; let tb=rec.start.simTimeSeconds, mb=rec.start.mass;
  for(let i=0;i<rows.length;i++){
    const [,kind,t,fs_,,m]=rows[i];
    if(m>=mass){
      const t_= (fs_>0 && m>mb)? tb+fs_*(mass-mb)/(m-mb) : t;
      return {t:t_,i,tb};
    }
    tb=t; mb=m;
  }
  return null;
}
const out={refCavity:REff, arms:{}};
const u=2**-53;
for(const arm of ['k5-v7','k5-v6']){
  const rec=JSON.parse(fs.readFileSync(WT+`out/phase10-known-answer-growth/runs/${arm}.json`,'utf8'));
  const c=rec.conditions, rows=rec.rows, stopMass=rec.stopMass;
  const cavOk=rec.domain.cavity.cavityRadiusCells===REff;
  const R0=Rm(1027), Rs=Rm(stopMass);
  const reach=rows.some(r=>r[5]>=stopMass);
  const first=rows.findIndex(r=>r[5]>=stopMass);
  const firstIsLast=first===rows.length-1;
  const stopReason=rec.stop.reason;
  const cr=reach?crossing(rec,stopMass):null;
  const tK5=cr?cr.t:null;
  const tRef=tref(c,R0,Rs);
  const e=tK5===null?null:tK5/tRef-1;
  const checkMet=stopReason==='target'&&reach&&firstIsLast&&e!==null&&Math.abs(e)<=0.10;
  const history=[9,12,15].map(R=>{
    const x=crossing(rec,massOf(R)); const rr=tref(c,R0,R);
    return {radiusCells:R,seconds:x?x.t:null,referenceSeconds:rr,e:x?x.t/rr-1:null};
  });
  // compactness
  const meas=(b,a)=>b*SQ/(4*Math.PI*Rm(a)**2);
  let cur=meas(rec.start.boundaryCells,rec.start.attachedSites), num=0, den=0;
  for(let i=0;i<rows.length;i++){
    const r=rows[i]; let w=r[3];
    if(stopReason==='target'&&cr&&i===cr.i){ w=tK5-cr.tb; }
    num+=w*cur; den+=w;
    if(stopReason==='target'&&cr&&i===cr.i) break;
    cur=meas(r[6],r[4]);
  }
  const compactnessMean=den>0?num/den:null;
  // ledger
  let maxRes=Math.abs(rec.start.mass-1027), maxRatio=0, S=0;
  { const b=u*((rec.start.boundaryCells+3)*rec.start.mass); const res=Math.abs(rec.start.mass-1027); maxRatio=res===0?0:res/b; }
  let prevB=rec.start.boundaryCells, tprev=rec.start.simTimeSeconds, tc=true;
  let steps=0,topo=0,hf=0,sw=0,bd=true;
  for(const r of rows){
    const [tick,kind,t,fst,att,m,bc,swp,,ice,hd,,hfl,b6]=r;
    const res=Math.abs(m-(1027+ice+hd)); if(res>maxRes)maxRes=res;
    S+=((fst>0?prevB:0)+hfl)*m;
    const bound=u*(S+(bc+3)*m);
    const ratio=res===0?0:res/bound; if(ratio>maxRatio)maxRatio=ratio;
    prevB=bc;
    if(kind==='step'){ if(!(fst>0&&t===tprev+fst))tc=false; steps++; }
    else { if(!(fst===0&&t===tprev))tc=false; if(kind==='topology')topo++; }
    tprev=t; hf+=hfl; sw+=swp; if(b6!==true)bd=false;
  }
  const kinds=[...new Set(rows.map(r=>r[1]))];
  const readoutsD6h=rec.readouts.every(r=>r.d6hInvariant===true);
  out.arms[arm]={arm,stopReason,rowsReachStopMass:reach,firstReachingRowIsLast:firstIsLast,cavityMatches:cavOk,R0,Rstop:Rs,
    tK5Seconds:tK5,tRefSeconds:tRef,e,checkMet,history,compactnessMean,
    ledgerLargestResidual:maxRes,ledgerLargestOverRoundingBound:maxRatio,timeConsistent:tc,batchesD6h:bd,readoutsD6h,
    updates:rows.length,steps,topologyUpdates:topo,holeFills:hf,sweeps:sw,kinds,wallSeconds:rec.run.wallSeconds,extent:rec.domain.extent};
}
// reference at M=40 sanity
const a=out.arms['k5-v7']; out.tRefStopCheck={recomputed:a.tRefSeconds,registered:59.76098673511509};
// forecasts
const A=out.arms['k5-v7'],B=out.arms['k5-v6'];
const F={};
const tgt=x=>x.stopReason==='target';
F.F69={outcome:tgt(A)&&tgt(B)?'hit':'miss',reason:`stops ${A.stopReason}, ${B.stopReason}`};
const inr=(x,lo,hi)=>x>=lo&&x<=hi;
F.F70=!tgt(A)?{outcome:'not tested',reason:'v7 not target'}:{outcome:inr(A.e,-0.02,0.07)?'hit':'miss',reason:`k5-v7 e=${A.e}`};
F.F71=!tgt(B)?{outcome:'not tested',reason:'v6 not target'}:{outcome:B.e>0.10?'hit':'miss',reason:`k5-v6 e=${B.e}`};
F.F72=!tgt(B)?{outcome:'not tested',reason:'v6 not target'}:{outcome:inr(B.e,0.25,0.45)?'hit':'miss',reason:`k5-v6 e=${B.e}`};
const ms=[A.compactnessMean,B.compactnessMean];
if(ms.some(m=>m!==null&&m>1.2)) F.F73={outcome:'miss',reason:`means ${ms}, one exceeds 1.2`};
else if(ms.some(m=>m===null)) F.F73={outcome:'not tested',reason:'a mean missing'};
else F.F73={outcome:'hit',reason:`means ${ms} both <=1.2`};
F.F74=(tgt(A)&&tgt(B)&&A.wallSeconds<=86400&&B.wallSeconds<=86400&&A.extent===40&&B.extent===40)?{outcome:'hit',reason:`both target, wall ${A.wallSeconds}, ${B.wallSeconds} s <= 86400, extent 40`}:{outcome:'miss',reason:`stops/wall/extent: ${A.stopReason},${B.stopReason},${A.wallSeconds},${B.wallSeconds},${A.extent},${B.extent}`};
F.F75={outcome:A.readoutsD6h&&B.readoutsD6h?'hit':'miss',reason:`readoutsD6h ${A.readoutsD6h}, ${B.readoutsD6h}`};
F.F76={outcome:A.ledgerLargestOverRoundingBound<=1&&B.ledgerLargestOverRoundingBound<=1?'hit':'miss',reason:`largest ratios ${A.ledgerLargestOverRoundingBound}, ${B.ledgerLargestOverRoundingBound}`};
F.F77={outcome:(A.ledgerLargestResidual>1e-9||B.ledgerLargestResidual>1e-9)?'hit':'miss',reason:`largest residuals ${A.ledgerLargestResidual}, ${B.ledgerLargestResidual}`};
const mean_ok=A.compactnessMean!==null&&A.compactnessMean<=1.2;
F.F26=!tgt(A)?(['wall-cap'].includes(A.stopReason)?{outcome:'not tested',reason:'wall-cap'}:{outcome:'miss',reason:`stop ${A.stopReason} (not wall-cap)`}):
  (A.compactnessMean>1.2?{outcome:'not tested',reason:`mean ${A.compactnessMean} > 1.2`}:{outcome:(Math.abs(A.e)<=0.10)?'hit':'miss',reason:`target, mean ${A.compactnessMean}, e=${A.e}`});
out.forecasts=F;
fs.writeFileSync('recomputed.json',JSON.stringify(out,null,1));
console.log(JSON.stringify(out,null,1));

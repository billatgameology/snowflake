import fs from "node:fs";
const D="C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/evidence/phase10-wp0-fine-endpoints-v1/table.json";
const t=JSON.parse(fs.readFileSync(D,"utf8"));
const o=JSON.parse(fs.readFileSync("C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/wp0/recompute/own-results.json","utf8"));
const names={W3:"gd21-bld-w1-t4p5-c025-early5-w3",W4:"gd21-bld-w2-t4p5-w4-early5","h1-w6":"cf11-hil-c-h1-w6-s5","h1-w8":"cf11-hil-c-h1-w8-s5","h3-w6":"cf11-hil-c-h3-w6-s5","h3-w8":"cf11-hil-c-h3-w8-s5"};
let n=0,mm=[],maxd=0;
function cmp(label,a,b){n++; if(a===b)return; if(typeof a==="number"&&typeof b==="number"){maxd=Math.max(maxd,Math.abs(a-b));} mm.push(`${label}: own=${JSON.stringify(a)} table=${JSON.stringify(b)}`);}
cmp("T_common",o.T_common,t.T_common[0].seconds);
for(const [k,id] of Object.entries(names)){
 const m=o.operands[k], x=t.operands[id];
 cmp(k+" switchCycle",m.switchCycle,x.switch.cycle);
 cmp(k+" switchTime",m.switchSimTimeSeconds,x.switch.simTimeSeconds);
 cmp(k+" F_occ",m.F_occ_switch,x.switch.F_occ.fraction);
 cmp(k+" sites",m.probeSites*2,x.switch.F_occ.sites);
 cmp(k+" F_fill",m.F_fill_switch,x.localFill.switch.F_fill);
 cmp(k+" commonSizeCycle",m.commonSizeCycle,x.commonSize.selectedCycle);
 cmp(k+" exact",m.exactTarget,x.commonSize.exactTarget);
 cmp(k+" D_size",m.D_size,x.commonSize.D_size);
 const ca=x.commonAge.find(c=>c.fraction===1);
 cmp(k+" ageCycle",m.ageAtOrBeforeCycle,ca.atOrBefore.cycle);
 cmp(k+" D_age",m.D_age,ca.atOrBefore.D);
 cmp(k+" D_age_next",m.D_age_nextEvent??null,ca.nextEvent?ca.nextEvent.D:null);
 for(const q of m.quarters){const c=x.commonAge.find(c=>c.fraction===q.f);cmp(k+" q"+q.f+" cycle",q.cycle,c.atOrBefore.cycle);cmp(k+" q"+q.f+" D",q.D,c.atOrBefore.D);}
 cmp(k+" orig",m.originalIntervals,x.survival.originalIntervals);
 cmp(k+" surv",m.survivingAtStop,x.survival.survivingAtStop);
 cmp(k+" survReading",m.survivalReading,x.survival.reading);
 cmp(k+" termCycle",m.terminalCycle,x.terminal.cycle);
 cmp(k+" termTime",m.terminalSimTimeSeconds,x.terminal.simTimeSeconds);
}
const cf=t.coarseFaces;
cmp("coarse dF",o.coarse.deltaF,cf.deltaF.value);cmp("coarse dS",o.coarse.deltaS,cf.deltaS.value);cmp("coarse dA",o.coarse.deltaA,cf.deltaA.value);
cmp("coarse rd",o.coarse.readings.join(),[cf.deltaF.reading,cf.deltaS.reading,cf.deltaA.reading].join());
for(const h of ["h1","h3"]){const m=o.thickness[h],x=t.thickness[h];
 cmp(h+" dF",m.deltaF,x.faces.deltaF.value);cmp(h+" dS",m.deltaS,x.faces.deltaS.value);cmp(h+" dA",m.deltaA,x.faces.deltaA.value);
 cmp(h+" rd",m.readings.join(),[x.faces.deltaF.reading,x.faces.deltaS.reading,x.faces.deltaA.reading].join());
 cmp(h+" reading",m.thicknessReading,x.reading);
 cmp(h+" split",o.binarySplit[h],x.binarySplit.reproduced);
 cmp(h+" narrow",o.operands[h+"-w6"].survivalReading,x.binarySplit.narrow);cmp(h+" wide",o.operands[h+"-w8"].survivalReading,x.binarySplit.wide);}
cmp("verdict",o.verdict,t.verdict);
cmp("F78",o.marks.F78_true?"hit":"miss",t.forecasts.F78);cmp("F79",o.marks.F79_true?"hit":"miss",t.forecasts.F79);
cmp("splitBoth",o.binarySplitReproducedBoth,t.binarySplit.reproducedAtBoth);
console.log(n,mm.length,maxd);console.log(mm.join("\n"));

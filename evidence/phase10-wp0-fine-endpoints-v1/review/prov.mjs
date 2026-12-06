import fs from "node:fs"; import crypto from "node:crypto";
const J=(p)=>JSON.parse(fs.readFileSync(p,"utf8"));
const sha=(p)=>crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex");
const an=J("out/phase10-wp0-closeout/analysis/c-operands.json");
const ci=J("evidence/hil-central-filling-2026-11-11/comparison-inputs.json");
for(const id of ["gd21-bld-w1-t4p5-c025-early5-w3","gd21-bld-w2-t4p5-w4-early5"]){
 const row=an.rows.find(r=>r.rowId===id).analysis; const pin=ci.rows.find(r=>r.rowId===id);
 for(const f of ["spec","result","events"]){ const s=row.sources.find(x=>x.path.endsWith(f==="events"?"events.jsonl":f+".json"));
  const actual=sha(s.path); console.log(id,f,s.sha256===pin[f].sha256, actual===pin[f].sha256);}
}
// (e) coarse demo
const cd=J("out/phase10-wp0-closeout/analysis/coarse-demonstration.json");
const warm=J("evidence/hil-adventures-2026-11-12/analysis-2026-11-13/warm.json");
const rec=J("evidence/warm-switch-analysis-2026-11-11/recovered-state/summary.json");
for(const id of ["gd21-bld-w1-t4p5-c025-early5-w3","gd21-bld-w2-t4p5-w4-early5"]){
 const a=cd.rows.find(r=>r.rowId===id).analysis; const w=warm.onsetOutcomes.find(r=>r.rowId===id); const st=rec.rows.find(r=>r.id===id).states[0];
 const bh=a.basalWidthHistory; const sf=a.frames.find(f=>f.cycle===bh.boundaryFrameCycle);
 const sel=a.sizeSelections.find(s=>Math.abs(s.targetCenterSpanUm-9.8)<1e-9); const D=a.frames.find(f=>f.cycle===sel.selectedCycle).enclosureWitnesses.maxStraightOpenDepthBelowAxialEnvelopeUm;
 const att=sf.geometry.layers.filter(l=>Math.abs(l.offset)===1).reduce((s,l)=>s+l.probeOccupiedCount,0);
 console.log(id,{cycle:[bh.boundaryFrameCycle,st.tick],time:[sf.simTimeSeconds,st.simTimeSeconds,w.actualSwitchSeconds],attachedDemo:att,patchAttached:st.patch.filter(c=>c.attached).length,D:[D,w.terminalDepthUm],orig:[bh.originalOpeningIntervals.length,w.original.count],surv:[bh.originalOpeningIntervals.filter(x=>x.endExclusive===null).length,w.original.survivingAtStop],term:[a.result.simTimeSeconds,w.terminalTimeSeconds]});
 console.log("demo common time",cd.groups[0].commonTerminalTimeSeconds);
}
// (f)
const t=J("evidence/phase10-wp0-fine-endpoints-v1/table.json");
for(const i of t.inputs){ const p=i.path; const ex=fs.existsSync(p); console.log(i.role.slice(0,50),ex&&sha(p)===i.sha256,ex&&fs.statSync(p).size===i.bytes);}

import fs from "fs";
const P=(...x)=>console.log(...x.map(v=>typeof v==="string"?v:JSON.stringify(v)));
const f=["fcb","jat","jsl","v4t","v4u","v4k"], H=["0p4","0p2","0p1","0p05"];
for (const a of f) { const rows=H.map(h=>JSON.parse(fs.readFileSync(`rows/${a}-${h}.row.json`,"utf8"))); P(a,"wall",rows.map(r=>r.run.wallSeconds.toFixed(1)),"peak",rows.map(r=>r.run.peakResidentKiB),"solves",rows.map(r=>r.growth.events)); }
const meta={a:1646.829,b:1614.971,c:1707.324,d:1808.778,e:1576.918,f:951.455};
const m2={a:"fcb-0p05",b:"jat-0p05",c:"jsl-0p05",d:"v4t-0p05",e:"v4u-0p05",f:"v4k-0p05"};
for (const k in meta){const r=JSON.parse(fs.readFileSync(`rows/${m2[k]}.row.json`,"utf8")); P(m2[k], (meta[k]-r.run.wallSeconds).toFixed(2));}
// bulk bytes
let fcbBytes=0, others=0;
for (const a of f) for (const h of H){const r=JSON.parse(fs.readFileSync(`rows/${a}-${h}.row.json`,"utf8")); const b=r.field.bytes+r.events.bytes; if(a==="fcb")fcbBytes+=b; else others+=b;}
P("fcb files bytes",fcbBytes,"others",others);
const t=JSON.parse(fs.readFileSync("table.json","utf8"));
P(JSON.stringify(t.rows.map(r=>[r.id,r.startCheck&&r.startCheck.fromZero&&0])).slice(0,0));
// check 5 order argument: largest alphaHK(s*)F
const js=JSON.stringify(t); const i=js.indexOf("0.781"); P(i, js.slice(i-300,i+100));
// margins
for (const h of H){const r=JSON.parse(fs.readFileSync(`rows/fcb-${h}.row.json`,"utf8")); P(h, r.states.map(s=>JSON.stringify(s.coreMargin)));}

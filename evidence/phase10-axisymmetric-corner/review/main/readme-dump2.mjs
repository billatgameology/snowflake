import fs from "fs";
const t=JSON.parse(fs.readFileSync("table.json","utf8"));
const R=(id)=>JSON.parse(fs.readFileSync(`rows/${id}.row.json`,"utf8"));
const P=(...x)=>console.log(...x.map(v=>typeof v==="string"?v:JSON.stringify(v)));
for (const h of ["0p4","0p2","0p1","0p05"]) { const r=R("fcb-"+h).readings; P("fcb-"+h,"prismIn largest",r.prismIn.largest,"basalDown largest",r.basalDown.largest,"v4 largestFacetToOne",r.lawSwitches.v4.largestFacetToOne,"own",r.lawSwitches.own, "solves",r.solves, "run", R("fcb-"+h).run.wallSeconds, R("fcb-"+h).run.peakResidentKiB, "growth", R("fcb-"+h).growth.largest, R("fcb-"+h).growth.newtonSteps.largestPerSolve, R("fcb-"+h).growth.events); }
// check results per fcb row
for (const row of t.rows) { P(row.id, row.checksPassed, row.checks.map(c=>[c.id??c.name??c.check, c.worst??c.value??c.maxDeviation??c.measure, c.passed??c.pass])); }

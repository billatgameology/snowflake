import fs from "fs"; import crypto from "crypto";
const R = "evidence/phase10-axisymmetric-corner/";
const L=[]; const say=(s)=>{L.push(s);console.log(s);};
const table = JSON.parse(fs.readFileSync(R+"table.json","utf8"));
const jan = JSON.parse(fs.readFileSync("evidence/phase10-axisymmetric-jan/table.json","utf8"));
const sha=(f)=>crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const ids = table.consumed.map(c=>c.id);
say(`consumed entries ${table.consumed.length}; unique ids ${new Set(ids).size}`);
const expected = ["fcb","jat","jsl","v4t","v4u","v4k"].flatMap(f=>["0p4","0p2","0p1","0p05"].map(h=>`${f}-${h}`));
say(`ids equal the registered 24: ${expected.every(i=>ids.includes(i)) && ids.length===24}`);
let bad=0;
for (const c of table.consumed) {
  const f=R+"rows/"+c.id+".row.json"; const d=sha(f);
  const r=JSON.parse(fs.readFileSync(f,"utf8"));
  const ok = d===c.rowSha256 && c.commit.startsWith("84d74e4") && r.run.commit===c.commit && r.run.clean===true && r.run.treeAtStart.clean && r.run.treeAtEnd.clean && r.run.treeAtStart.commit===c.commit && r.run.treeAtEnd.commit===c.commit && r.field.sha256===c.fieldSha256 && r.events.sha256===c.eventsSha256;
  if(!ok){bad++; say("MISMATCH "+c.id+" "+d+" "+c.rowSha256+" "+r.run.commit+" "+r.run.clean);}
}
say(`rows with any mismatch (row sha256, field/events sha256 vs record, commit 84d74e4b9..., clean true start/end): ${bad}`);
say(`all commits: ${[...new Set(table.consumed.map(c=>c.commit))]}`);
say(`table.commit ${table.commit} clean ${table.clean}; table.json sha256 ${sha(R+"table.json")}`);
// January table consumed vs this run's reruns
const janc = Object.fromEntries(jan.consumed.map(c=>[c.id,c]));
for (const id of ids.filter(i=>!i.startsWith("fcb"))) { const a=table.consumed.find(c=>c.id===id), b=janc[id]; if(!b){say(`${id}: not in January's consumed`);continue;} say(`${id}: field ${a.fieldSha256===b.fieldSha256} events ${a.eventsSha256===b.eventsSha256}`); }
fs.writeFileSync("evidence/phase10-axisymmetric-corner/review/main/records.log", L.join("\n")+"\n");

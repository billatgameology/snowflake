import fs from "fs"; import crypto from "crypto";
const M="evidence/phase10-axisymmetric-corner/review/main/";
const sha=(f)=>crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const L=[]; const say=(s)=>{L.push(s);console.log(s);};
for (const [dir,id,reg] of [["rerun-fcb","fcb-0p4","evidence/phase10-axisymmetric-corner/rows/fcb-0p4.row.json"],["rerun-jat","jat-0p4","evidence/phase10-axisymmetric-corner/rows/jat-0p4.row.json"]]) {
  const n=JSON.parse(fs.readFileSync(M+dir+"/"+id+".row.json","utf8")), r=JSON.parse(fs.readFileSync(reg,"utf8"));
  const fs_=fs.statSync(M+dir+"/"+id+".field.f64").size, es=fs.statSync(M+dir+"/"+id+".events.json").size;
  const fh=sha(M+dir+"/"+id+".field.f64"), eh=sha(M+dir+"/"+id+".events.json");
  say(`${id}: field sha256 ${fh} bytes ${fs_} | registered ${r.field.sha256} ${r.field.bytes} | equal ${fh===r.field.sha256 && fs_===r.field.bytes}`);
  say(`${id}: events sha256 ${eh} bytes ${es} | registered ${r.events.sha256} ${r.events.bytes} | equal ${eh===r.events.sha256 && es===r.events.bytes}`);
  // everything outside run block
  const strip=(o)=>{const c=JSON.parse(JSON.stringify(o)); delete c.run; delete c.field; delete c.events; return JSON.stringify(c);};
  say(`${id}: row record minus run/field/events identical: ${strip(n)===strip(r)}; field/events blocks equal: ${JSON.stringify(n.field)===JSON.stringify(r.field)} ${JSON.stringify(n.events)===JSON.stringify(r.events)}`);
  say(`${id}: new run block commit ${n.run.commit} clean ${n.run.clean}; registered ${r.run.commit} clean ${r.run.clean}`);
}
fs.writeFileSync(M+"rerun-compare.log", L.join("\n")+"\n");

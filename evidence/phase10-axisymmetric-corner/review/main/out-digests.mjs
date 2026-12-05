import fs from "fs"; import crypto from "crypto"; import path from "path";
const base="out/phase10-axisymmetric-corner/";
const find=(n)=>{ for (const d of ["rows/a","rows/g"]) { const p=base+d+"/"+n; if (fs.existsSync(p)) return p; } return null; };
const L=[];
for (const h of ["0p4","0p2","0p1","0p05"]) {
  const r=JSON.parse(fs.readFileSync(`evidence/phase10-axisymmetric-corner/rows/fcb-${h}.row.json`,"utf8"));
  for (const k of ["field","events"]) { const p=find(r[k].file); const b=fs.readFileSync(p); const s=crypto.createHash("sha256").update(b).digest("hex"); L.push(`${r[k].file}: ${p} bytes ${b.length}==${r[k].bytes} ${b.length===r[k].bytes} sha ${s===r[k].sha256}`); }
}
console.log(L.join("\n")); fs.writeFileSync("evidence/phase10-axisymmetric-corner/review/main/out-digests.log",L.join("\n")+"\n");

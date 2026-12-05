import fs from 'fs';
const r=JSON.parse(fs.readFileSync('rows/fcb-0p05.row.json','utf8'));
const show=(o,d=0,pre='')=>{ if(d>3||o===null||typeof o!=='object'){return;} for(const k of Object.keys(o)){const v=o[k]; const t=Array.isArray(v)?`array[${v.length}]`:typeof v==='object'&&v?'object':JSON.stringify(v).slice(0,70); console.log(pre+k+': '+t); if(v&&typeof v==='object'&&!Array.isArray(v)) show(v,d+1,pre+'  ');}};
show(r);
console.log(JSON.stringify(r.states[0]).slice(0,1500));

import fs from 'fs';
const r=JSON.parse(fs.readFileSync('rows/fcb-0p05.row.json','utf8'));
console.log(Object.keys(r));
const s=r.states[0]; console.log(Object.keys(s)); console.log(JSON.stringify(s.shape), s.timeS);
console.log(JSON.stringify(r.states.map(x=>x.timeS)));
console.log(JSON.stringify(r.readings,null,0).slice(0,3500));
console.log(JSON.stringify(r.run,null,0).slice(0,1200));
console.log(JSON.stringify(r.field), JSON.stringify(r.events).slice(0,300));

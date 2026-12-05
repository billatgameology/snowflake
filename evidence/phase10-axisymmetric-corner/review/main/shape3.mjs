import fs from 'fs';
const r=JSON.parse(fs.readFileSync('rows/fcb-0p1.row.json','utf8'));
for(const s of r.states){const {columnHeightsM,rowRadiiM,...rest}=s.shape;console.log(s.timeS,JSON.stringify(rest));}
const t=JSON.parse(fs.readFileSync('table.json','utf8'));
console.log(JSON.stringify(t.g6.candidate,null,0).slice(0,3000));
console.log(Object.keys(t.g6), Object.keys(t.isolation), Object.keys(t.readings), Object.keys(t.pairs));
console.log(JSON.stringify(t.consumed.slice(0,2)));
console.log(t.registeredRows, t.commit, t.clean, t.node);

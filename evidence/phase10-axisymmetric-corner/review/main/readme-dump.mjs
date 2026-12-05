import fs from "fs";
const t=JSON.parse(fs.readFileSync("table.json","utf8"));
const r=(id)=>JSON.parse(fs.readFileSync(`rows/${id}.row.json`,"utf8"));
const P=(x)=>console.log(JSON.stringify(x));
for (const row of t.readings.rows) P({id:row.id,kinkMean:row.kinkMean,concave:row.concaveMean,atRead:row.cornerAtReadout,atEnd:row.cornerAtEnd,largest:row.cornerLargest,share:row.cornerShareOfBoundary,win:row.solvesInWindow,none:row.solvesWithNone,rimCells:row.rimTopWidthCells,rimM:row.rimTopWidthM,rimS:row.rimTopSurfaceMean,stepped:row.steppedCellsMean,oneCell:row.oneCell});
console.log("cornerClosure"); for (const row of t.readings.rows) P({id:row.id,cc:row.cornerClosure});
console.log("reruns"); for (const x of t.g6.reruns) P({l:x.ladder,keys:Object.keys(x)});
console.log("reruns readings"); P(Object.keys(t));
for (const x of t.reruns) { P({id:x.id, keys:Object.keys(x)}); break; }
for (const x of t.reruns) if (x.id.startsWith("jat")) P({id:x.id, rim:x.readings&&x.readings.rimTop && {w:x.readings.rimTop.widthMean, s:x.readings.rimTop.surfaceMean}, stepped:x.readings&&x.readings.steppedCells&&x.readings.steppedCells.mean.mean});
console.log("pairs"); 

const h = x => { const b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, x); return b.getBigUint64(0).toString(16).padStart(16,'0'); };
for (const x of [4.375, 4.405660600214821, 4.380642722495915, 4.382359983941278, 0.003375, 0.0075, 0.002]) console.log(x, h(x));
console.log(Number.MIN_VALUE, 2**53*Number.MIN_VALUE, 8*Number.EPSILON);
console.log('1/160', 0.00625*0 + 1/ (1/0.00625));

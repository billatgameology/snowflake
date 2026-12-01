import { readFileSync } from "node:fs";
const file = process.argv[2];
const lines = readFileSync(file, "utf8").trim().split("\n").filter((l) => l.includes("solver:"));
const pick = (seg, key) => {
  const m = seg.match(new RegExp(key + " (\\S+)"));
  return m ? Number(m[1]) : NaN;
};
const rows = [];
for (const l of lines) {
  const id = l.split(" ")[0];
  const segs = l.split(" | ");
  const get = (name) => segs.find((s) => s.includes(name + ":"));
  const s = get("solver");
  const nn = get("nearest");
  const p9 = get("pcg1e-9");
  const p6 = get("pcg1e-6");
  const p3 = get("pcg1e-3");
  rows.push({
    id,
    solverL1: pick(s, "l1"),
    solverErr: pick(s, "err"),
    nearestL1: pick(nn, "l1"),
    nearestL1x: pick(nn, "l1x"),
    ev: pick(nn, "ev"),
    p9L1: pick(p9, "l1"),
    p9Err: pick(p9, "err"),
    p6L1: pick(p6, "l1"),
    p6Err: pick(p6, "err"),
    p3L1: pick(p3, "l1"),
    p3Err: pick(p3, "err"),
  });
}
const f = (v) => v.toExponential(2);
console.log("id | solver l1 | solver err | nearest l1 | nearest l1x | ev | pcg1e-9 l1 | pcg1e-9 err | pcg1e-6 l1 | pcg1e-6 err | pcg1e-3 l1 | pcg1e-3 err");
for (const r of rows) console.log([r.id, f(r.solverL1), f(r.solverErr), f(r.nearestL1), f(r.nearestL1x), f(r.ev), f(r.p9L1), f(r.p9Err), f(r.p6L1), f(r.p6Err), f(r.p3L1), f(r.p3Err)].join(" | "));
const max = (k) => rows.reduce((a, r) => (Math.abs(r[k]) > Math.abs(a[k]) ? r : a));
const min = (k) => rows.reduce((a, r) => (Math.abs(r[k]) < Math.abs(a[k]) ? r : a));
for (const k of ["nearestL1", "nearestL1x", "ev", "solverErr", "solverL1", "p9Err", "p6Err", "p3Err"]) console.log(`max |${k}|: ${f(max(k)[k])} (${max(k).id})`);
for (const k of ["p9L1", "p6L1"]) console.log(`min |${k}|: ${f(min(k)[k])} (${min(k).id})`);
console.log(`rows ${rows.length}`);

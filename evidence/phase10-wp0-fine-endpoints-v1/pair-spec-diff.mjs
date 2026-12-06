// One-off supplement to the scorer's check 3: diff each pair's full spec.json (not only the
// analyzer's 18-field row projection) and list every differing leaf path. Read-only.
//   node spec-diff.mjs <fineRowsRoot> <coarseInputsRowsRoot>
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";

const [fineRoot, coarseRoot] = process.argv.slice(2);
const load = (p) => { const b = readFileSync(p); return { json: JSON.parse(b.toString("utf8")), bytes: b.length, sha256: createHash("sha256").update(b).digest("hex") }; };
function leaves(value, path = "", out = new Map()) {
  if (value !== null && typeof value === "object") {
    const keys = Array.isArray(value) ? value.map((_, i) => String(i)) : Object.keys(value);
    if (keys.length === 0) out.set(path, JSON.stringify(value));
    for (const k of keys) leaves(value[k], path === "" ? k : `${path}.${k}`, out);
  } else out.set(path, JSON.stringify(value));
  return out;
}
function diff(a, b) {
  const la = leaves(a), lb = leaves(b), paths = [...new Set([...la.keys(), ...lb.keys()])].sort();
  return paths.filter((p) => la.get(p) !== lb.get(p)).map((p) => ({ path: p, narrow: la.get(p) ?? null, wide: lb.get(p) ?? null }));
}
const pairs = [
  { label: "coarse", narrow: resolve(coarseRoot, "gd21-bld-w1-t4p5-c025-early5-w3/spec.json"), wide: resolve(coarseRoot, "gd21-bld-w2-t4p5-w4-early5/spec.json") },
  { label: "h1", narrow: resolve(fineRoot, "cf11-hil-c-h1-w6-s5/spec.json"), wide: resolve(fineRoot, "cf11-hil-c-h1-w8-s5/spec.json") },
  { label: "h3", narrow: resolve(fineRoot, "cf11-hil-c-h3-w6-s5/spec.json"), wide: resolve(fineRoot, "cf11-hil-c-h3-w8-s5/spec.json") },
];
const report = pairs.map((p) => {
  const n = load(p.narrow), w = load(p.wide);
  return { pair: p.label, narrow: { file: p.narrow, bytes: n.bytes, sha256: n.sha256 }, wide: { file: p.wide, bytes: w.bytes, sha256: w.sha256 }, leafCount: leaves(n.json).size, differing: diff(n.json, w.json) };
});
console.log(JSON.stringify(report, null, 1));

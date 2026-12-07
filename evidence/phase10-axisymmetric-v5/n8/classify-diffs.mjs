// N8: classify every differing leaf between V5's committed table and the rerun from the restore.
// A leaf is "location" when both values are strings and the rerun's equals the committed one with
// the run-folder prefix replaced by the restore's; "commit" for the top-level commit; else "other".
//   node classify-diffs.mjs <committed table.json> <rerun table.json>
import { readFileSync } from "node:fs";

const [committedPath, rerunPath] = process.argv.slice(2);
const a = JSON.parse(readFileSync(committedPath, "utf8")), b = JSON.parse(readFileSync(rerunPath, "utf8"));
const FROM = "out/phase10-axisymmetric-v5/", TO = "out/restores/phase10-axisymmetric-runs-2026-12-01-cli/v5/";
const diffs = [];
const walk = (x, y, path) => {
  if (Object.is(x, y)) return;
  const kind = (v) => (Array.isArray(v) ? "array" : v === null ? "null" : typeof v);
  if (kind(x) !== kind(y) || (kind(x) !== "object" && kind(x) !== "array")) { diffs.push({ path, x, y }); return; }
  if (kind(x) === "array") {
    if (x.length !== y.length) diffs.push({ path: `${path}.length`, x: x.length, y: y.length });
    for (let i = 0; i < Math.min(x.length, y.length); i++) walk(x[i], y[i], `${path}[${i}]`);
    return;
  }
  for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
    if (!(k in x) || !(k in y)) diffs.push({ path: `${path}.${k}`, x: x[k], y: y[k], absent: true });
    else walk(x[k], y[k], `${path}.${k}`);
  }
};
walk(a, b, "$");
const classOf = (d) => {
  if (d.path === "$.commit") return "commit";
  if (typeof d.x === "string" && typeof d.y === "string" && d.x.startsWith(FROM) && d.y === TO + d.x.slice(FROM.length)) return "location";
  return "other";
};
const byClass = {}, patterns = {};
for (const d of diffs) {
  const c = classOf(d);
  byClass[c] = (byClass[c] ?? 0) + 1;
  const p = `${c} ${d.path.replace(/\[\d+\]/gu, "[]")}`;
  patterns[p] = (patterns[p] ?? 0) + 1;
}
const others = diffs.filter((d) => classOf(d) === "other");
console.log(JSON.stringify({ differingLeaves: diffs.length, byClass, patterns, others: others.slice(0, 20) }, null, 1));

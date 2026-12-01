// Compare the blind derivation with terrace-shapes.ts's expectations, shape by shape.
//   node compare.mjs <expected.json> <blind.json> <out.json>
import { readFileSync, writeFileSync } from "node:fs";
const [expPath, blindPath, outPath] = process.argv.slice(2);
const expected = JSON.parse(readFileSync(expPath, "utf8"));
const blindAll = JSON.parse(readFileSync(blindPath, "utf8"));
const blind = blindAll.shapes ?? blindAll;
const key = (r) => JSON.stringify(r);
const report = [];
for (const e of expected) {
  const b = blind.find((s) => s.name === e.name);
  if (!b) { report.push({ name: e.name, missing: true }); continue; }
  const classDiffs = [];
  for (let row = 0; row < e.classes.length; row++) {
    const er = e.classes[row], br = (b.classes[row] ?? "");
    for (let i = 0; i < er.length; i++) if (er[i] !== br[i]) classDiffs.push({ pictureRow: row, i, expected: er[i], blind: br[i] ?? null });
  }
  const eRuns = e.runs.map(key), bRuns = b.runs.map(key);
  const onlyExpected = eRuns.filter((r) => !bRuns.includes(r));
  const onlyBlind = bRuns.filter((r) => !eRuns.includes(r));
  const orderEqual = eRuns.length === bRuns.length && eRuns.every((r, k) => r === bRuns[k]);
  const rimEqual = key(e.rimTopOuter) === key(b.rimTopOuter);
  report.push({ name: e.name, classesEqual: classDiffs.length === 0, classDiffs, runsEqual: onlyExpected.length === 0 && onlyBlind.length === 0, orderEqual, onlyExpected, onlyBlind, rimTopOuterEqual: rimEqual, expectedRim: e.rimTopOuter, blindRim: b.rimTopOuter });
}
writeFileSync(outPath, JSON.stringify(report, null, 1));
for (const r of report) {
  console.log(`${r.name}: classes ${r.classesEqual ? "equal" : "DIFFER " + JSON.stringify(r.classDiffs)}; runs ${r.runsEqual ? "equal" : "DIFFER"}${r.runsEqual && !r.orderEqual ? " (order differs)" : ""}; rim top ${r.rimTopOuterEqual ? "equal" : "DIFFER " + JSON.stringify([r.expectedRim, r.blindRim])}`);
  if (!r.runsEqual) { console.log("   only expected: " + r.onlyExpected.join(" ")); console.log("   only blind:    " + r.onlyBlind.join(" ")); }
}

// SCRATCH: select the facts returned to the workflow (one number each) from facts.json; table.log and
// facts.json keep the rest. Usage: node facts-select.mts <facts.json> <out.json>
import { readFileSync, writeFileSync } from "node:fs";

const all = JSON.parse(readFileSync(process.argv[2] as string, "utf8")) as Array<{ topic: string; fact: string; locator: string }>;
const keep = all.filter(({ topic, fact }) => {
  const row = topic.match(/^(v4u|v4k) h (\S+) um at (\d) s$/);
  if (row) {
    if (/^(L|H_0|D|R0|Rmax|V|solves|wall time) = /.test(fact)) return true;
    if (row[3] === "8" && /^(largest Newton steps per solve|PCG iterations|PCG restarts|largest outer measure|largest balance|ledger imbalance|non-positive cell values)/.test(fact)) return true;
    return false;
  }
  const pair = topic.match(/^(v4u|v4k) pair (\S+) um at (\d) s$/);
  if (pair) {
    if (/^\(fine - coarse\)\/fine (L|R0|D) /.test(fact)) return true;
    if (pair[3] === "8" && /^increment D /.test(fact)) return true;
    return false;
  }
  if (/^v4u h \S+ um at \d s, end face$/.test(topic)) return /^surface value/.test(fact) || (topic.endsWith("8 s, end face") && /^core margin/.test(fact));
  if (/^v4k h \S+ um at 8 s, end face$/.test(topic)) return /^core margin/.test(fact);
  if (/^v4u h \S+ um hollow timing$/.test(topic)) return /^first D > 0/.test(fact) || /^first D >= 0\.4 um/.test(fact);
  if (topic.startsWith("self-test") && !topic.includes("second route")) return true;
  if (topic.startsWith("trajectory cross-check")) return fact.startsWith("mismatched");
  if (topic.startsWith("core diagnostic") && topic.endsWith("at 8 s")) return fact.startsWith("largest change");
  if (topic.startsWith("extrapolated")) return topic.includes("at 8 s");
  if (topic.startsWith("estimate")) return true;
  return false;
});
writeFileSync(process.argv[3] as string, JSON.stringify(keep));
console.log(`${keep.length} of ${all.length} facts kept`);

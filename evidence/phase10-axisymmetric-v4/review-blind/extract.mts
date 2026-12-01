// Extract the eight fixture shapes' occupancy (no expectations) and item 2's text for a blind
// derivation, and keep the expectations in a separate file for the comparison afterwards.
//   node extract.mts <worktree> <outdir>
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { join } from "node:path";

const [wt, out] = process.argv.slice(2) as [string, string];
mkdirSync(out, { recursive: true });
const fixture = await import(pathToFileURL(join(wt, "solver-axi/test/terrace-shapes.ts")).href);
const shapes = fixture.SHAPES as { name: string; occupancy: string[]; classes: string[]; runs: unknown[]; rimTopOuter: unknown }[];
writeFileSync(join(out, "occupancy.json"), JSON.stringify(shapes.map((s) => ({ name: s.name, occupancy: s.occupancy })), null, 1));
writeFileSync(join(out, "expected.json"), JSON.stringify(shapes.map((s) => ({ name: s.name, classes: s.classes, runs: s.runs, rimTopOuter: s.rimTopOuter })), null, 1));

const plan = readFileSync(join(wt, "docs/plans/phase10-two-month-program-nov30.md"), "utf8");
const start = plan.indexOf("- *Classification.* This is the design note's rule exactly as the probe built it");
const end = plan.indexOf("- *Closure.*", start);
if (start < 0 || end < 0) throw new Error("item 2 text not found");
let item2 = plan.slice(start, end);
// Drop the pointer to the probe's code: the derivation must use the text alone.
item2 = item2.replace(" (`probe/v4lib.mts`, header and `classify`)", "");
const rimStart = plan.indexOf("- *Rim top.* At each solve, the basal-up top-terrace run in the highest row");
const rimEnd = plan.indexOf("\n", rimStart);
const rim = plan.slice(rimStart, rimEnd);
writeFileSync(join(out, "item2.md"), item2 + "\n" + rim + "\n");
console.log(`shapes ${shapes.length}; item2 ${item2.length} chars`);

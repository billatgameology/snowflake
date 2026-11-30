// Run the whole design probe: flat facets at rest and moving, the area count, the static bodies
// and the growing balls.
// Usage: node evidence/phase10-closure-design-probe-v1/run.mjs <repoRoot> <logDir> [concurrency] [parts]
// Outputs land beside this file (planar.json, moving-facet.json, area-count.json, static/,
// growth/); logs go to <logDir>.
// parts is a comma list of planar, moving, area, static, growth; all five when omitted.
import { spawn } from "node:child_process";
import { closeSync, mkdirSync, openSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [root, logDir, concurrencyText, partsText] = process.argv.slice(2);
if (!root || !logDir) throw new Error("usage: node run.mjs <repoRoot> <logDir> [concurrency] [parts]");
const parts = new Set((partsText ?? "planar,moving,area,static,growth").split(","));
const here = dirname(fileURLToPath(import.meta.url));
const concurrency = Number(concurrencyText ?? "6");
const rowsDir = `${root}/evidence/phase10-known-answer-v1/rows`;
mkdirSync(logDir, { recursive: true });
mkdirSync(join(here, "static"), { recursive: true });
mkdirSync(join(here, "growth"), { recursive: true });

// Registered rows the probe looks at (11 of the 34), and the three concave bodies.
export const STATIC_BODIES = [
  "k1-ball6-a1", "k1-ball6-a0p1", "k1-ball6-a0p01", "k1p-ball6",
  "k1-ball12-a1", "k1-ball12-a0p01", "k1p-ball12",
  "k3-block-7-15", "k3-block-3-7", "k3-plate-13-7", "k3-column-3-29",
  "x-pit-a1", "x-pit-a0p01", "x-pit-pa",
  "x-groove-a1", "x-groove-a0p01", "x-groove-pa",
  "x-groove2-a1",
];
const GROWTH_CLOSURES = ["aggregate-v6", "balance-unit", "balance-facet", "balance-facet-face"];
const GROWTH_COEFFICIENTS = ["1", "0.1"];

const jobs = [];
if (parts.has("planar")) {
  jobs.push({ tag: "planar", args: [join(here, "probe-planar.ts"), root, join(here, "planar.json")] });
}
if (parts.has("moving")) {
  jobs.push({ tag: "moving", args: [join(here, "probe-moving-facet.ts"), root, join(here, "moving-facet.json")] });
}
if (parts.has("area")) {
  jobs.push({ tag: "area", args: [join(here, "probe-area-count.ts"), root, join(here, "area-count.json")] });
}
if (parts.has("static")) {
  for (const id of STATIC_BODIES) {
    jobs.push({ tag: `static-${id}`, args: [join(here, "probe-static.ts"), root, rowsDir, join(here, "static"), id] });
  }
}
if (parts.has("growth")) {
  for (const closure of GROWTH_CLOSURES) {
    for (const coefficient of GROWTH_COEFFICIENTS) {
      const tag = `${closure}-a${coefficient.replace(".", "p")}`;
      jobs.push({
        tag: `growth-${tag}`,
        // start radius 6 cells, stop at 3500 attached sites, largest fill increment 0.2 per step
        args: [join(here, "probe-growth.ts"), root, rowsDir, join(here, "growth", `${tag}.json`), closure, coefficient, "6", "3500", "0.2"],
      });
    }
  }
}

let next = 0;
let running = 0;
const failures = [];
const began = Date.now();
function launch() {
  while (running < concurrency && next < jobs.length) {
    const job = jobs[next++];
    const out = openSync(join(logDir, `${job.tag}.log`), "w");
    const err = openSync(join(logDir, `${job.tag}.err`), "w");
    const child = spawn(process.execPath, job.args, { stdio: ["ignore", out, err] });
    running++;
    child.on("exit", (code) => {
      closeSync(out);
      closeSync(err);
      if (code !== 0) failures.push(job.tag);
      running--;
      if (next < jobs.length) launch();
      else if (running === 0) {
        console.log(
          `design probe: ${jobs.length} jobs, ${failures.length} failed, ${((Date.now() - began) / 1000).toFixed(0)} s wall, concurrency ${concurrency}` +
            (failures.length ? `; failed: ${failures.join(", ")}` : ""),
        );
        process.exitCode = failures.length ? 1 : 0;
      }
    });
  }
}
launch();

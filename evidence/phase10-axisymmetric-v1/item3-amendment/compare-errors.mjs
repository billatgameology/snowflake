// Scratch: compare per-row totals and solve records between two dev row directories.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
const [a, b] = process.argv.slice(2);
const ids = readdirSync(b).filter((f) => f.endsWith(".row.json")).map((f) => f.slice(0, -9)).sort();
let worst = 0;
for (const id of ids) {
  const rb = JSON.parse(readFileSync(join(b, id + ".row.json"), "utf8"));
  const pa = join(a, id + ".row.json");
  const ra = existsSync(pa) ? JSON.parse(readFileSync(pa, "utf8")) : null;
  const tb = rb.totals ?? {};
  const ta = ra?.totals ?? {};
  const keys = Object.keys(tb).filter((k) => typeof tb[k] === "number");
  const diffs = [];
  for (const k of keys) {
    if (typeof ta[k] !== "number") continue;
    const d = Math.abs(tb[k] - ta[k]) / Math.max(Math.abs(ta[k]), 1e-300);
    if (d > 0) diffs.push(`${k} ${d.toExponential(1)}`);
    worst = Math.max(worst, d);
  }
  const solves = rb.solves ?? [];
  const conv = Array.isArray(solves) ? solves.map((s) => `${s.converged ? "ok" : "FAIL"}:${s.iterations}${s.restarts ? "r" + s.restarts : ""}`).join(",") : JSON.stringify(solves).slice(0, 120);
  const growth = rb.growth ?? rb.totals?.timeToSize ?? null;
  console.log(`${id}: ${conv} | ${diffs.join("; ") || "totals identical or absent"}${ra ? "" : " | no baseline"}`);
}
console.log(`worst relative totals difference: ${worst.toExponential(2)}`);

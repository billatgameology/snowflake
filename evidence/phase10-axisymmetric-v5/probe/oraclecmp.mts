// SCRATCH: compare oracle runs at matched simulated times (not evidence).
// Mass at a time t is interpolated linearly between the step boundaries that bracket it (steps are
// small; the geometric mass is exact at step boundaries). Two readings: geometric mass (attached +
// partial fill) and the kinetic-demand integral (seed + placed fill + clipping).
// Usage: node oraclecmp.mts <runA> <runB> <t1> <t2> [more times...]
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

function load(dir: string) {
  const spec = JSON.parse(readFileSync(resolve(dir, "spec.json"), "utf8"));
  const ev = readFileSync(resolve(dir, "events.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((e: any) => e.shapeBefore !== undefined);
  const seed = spec.derived.seedSites as number;
  // Step boundaries: (tBefore, geometric mass before, demand integral before).
  const pts: Array<[number, number, number]> = [];
  let prevLedger = 0;
  let prevClip = 0;
  for (const e of ev) {
    pts.push([e.tBefore, e.massBeforeSites, seed + prevLedger + prevClip]);
    prevLedger = e.fillLedger;
    prevClip = e.clipped;
  }
  return { dir, spec, ev, pts };
}
function at(run: any, t: number): [number, number] | null {
  const p = run.pts as Array<[number, number, number]>;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1] as [number, number, number];
    const b = p[i] as [number, number, number];
    if (a[0] <= t && t <= b[0]) {
      const w = b[0] === a[0] ? 0 : (t - a[0]) / (b[0] - a[0]);
      return [a[1] + w * (b[1] - a[1]), a[2] + w * (b[2] - a[2])];
    }
  }
  return null;
}
const A = load(resolve(process.argv[2] as string));
const B = load(resolve(process.argv[3] as string));
const times = process.argv.slice(4).map(Number);
console.log(`A ${A.dir} (${A.spec.options.surfacePolicy}, N ${A.spec.options.dims.nx}, cfl ${A.spec.options.cflFill}); last t ${A.pts[A.pts.length - 1]?.[0]}`);
console.log(`B ${B.dir} (${B.spec.options.surfacePolicy}, N ${B.spec.options.dims.nx}, cfl ${B.spec.options.cflFill}); last t ${B.pts[B.pts.length - 1]?.[0]}`);
for (const t of times) {
  const a = at(A, t);
  const b = at(B, t);
  console.log(`  t ${t}: A geometric ${a?.[0].toFixed(3)} demand ${a?.[1].toFixed(3)} | B geometric ${b?.[0].toFixed(3)} demand ${b?.[1].toFixed(3)} | B/A geometric ${a && b ? (b[0] / a[0]).toFixed(4) : "-"}`);
}
if (times.length >= 2) {
  const t1 = times[0] as number;
  const t2 = times[times.length - 1] as number;
  const a1 = at(A, t1), a2 = at(A, t2), b1 = at(B, t1), b2 = at(B, t2);
  if (a1 && a2 && b1 && b2) {
    console.log(`  growth ${t1}..${t2}: A geometric ${(a2[0] - a1[0]).toFixed(3)} demand ${(a2[1] - a1[1]).toFixed(3)}; B geometric ${(b2[0] - b1[0]).toFixed(3)} demand ${(b2[1] - b1[1]).toFixed(3)}; ` +
      `B/A geometric ${((b2[0] - b1[0]) / (a2[0] - a1[0])).toFixed(4)}, demand ${((b2[1] - b1[1]) / (a2[1] - a1[1])).toFixed(4)}`);
  }
}

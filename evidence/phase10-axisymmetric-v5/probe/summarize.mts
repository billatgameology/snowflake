// SCRATCH: summarize an oracle run's events.jsonl (not evidence).
// Usage: node summarize.mts runs/<label> [every]
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const dir = resolve(process.argv[2] as string);
const every = Number(process.argv[3] ?? "0");
const ev = readFileSync(resolve(dir, "events.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
const spec = JSON.parse(readFileSync(resolve(dir, "spec.json"), "utf8"));
const res = existsSync(resolve(dir, "result.json")) ? JSON.parse(readFileSync(resolve(dir, "result.json"), "utf8")) : null;
const dx = spec.options.dxUm * 1e-6;
const siteV = (Math.sqrt(3) / 2) * dx ** 3;
let sweeps = 0;
let relaxMs = 0;
let attachSteps = 0;
for (const e of ev) {
  sweeps += e.sweeps ?? 0;
  relaxMs += e.relaxMs ?? 0;
  if ((e.attachedNow ?? 0) > 0) attachSteps++;
}
const last = ev[ev.length - 1];
console.log(`${dir}`);
console.log(`  ${spec.options.surfacePolicy} T ${spec.options.tempC} sigma ${spec.options.sigmaInfinity} N ${spec.options.dims.nx}; steps ${ev.length}, attach steps ${attachSteps}, sweeps ${sweeps}, relax ${(relaxMs / 1000).toFixed(1)} s, ms/sweep ${(relaxMs / sweeps).toFixed(3)}`);
if (res !== null) console.log(`  result: stop ${res.stop}, t ${res.simTimeSeconds.toFixed(4)} s, attached ${res.attachedCount}, mass ${res.massSites.toFixed(3)} (ledger ${res.ledgerMassSites.toFixed(3)}), clipped ${res.clipped.toExponential(3)}, holeDeficit ${res.holeDeficit.toFixed(4)} holes ${res.holeFillCountTotal}, wall ${res.wallS.toFixed(1)} s, maxDiv ${res.maxDivergence.toExponential(2)}`);
// Change points of shape (layers, r) with time, mass, rate, c/a.
let prev = "";
const rows: string[] = [];
for (let i = 0; i < ev.length; i++) {
  const e = ev[i];
  if (e.shapeBefore === undefined) continue;
  const key = `${e.shapeBefore.zLayers}/${e.shapeBefore.rCentral}`;
  if (key !== prev || (every > 0 && i % every === 0) || i === ev.length - 1) {
    prev = key;
    const s = e.shapeBefore;
    rows.push(
      `  tick ${String(e.tick).padStart(5)} t ${e.tBefore.toFixed(4).padStart(9)} s  mass ${e.massBeforeSites.toFixed(1).padStart(8)} (att ${String(e.attachedBefore).padStart(5)})  ` +
        `layers ${String(s.zLayers).padStart(2)} r ${String(s.rCentral).padStart(2)} rMax ${String(s.rMax).padStart(2)}  c/a_c ${s.cOverCirc.toFixed(3)} c/a_p ${s.cOverApothem.toFixed(3)}  ` +
        `centralFill ${s.centralFill.toFixed(3)} boxFill ${s.boxFill.toFixed(3)}  rate ${(e.demandRateM3PerS * 1e18).toFixed(4)} um3/s  ` +
        `bnd b/p/i/r ${e.boundaryByClass.join("/")}  rateShare b/p/r ${e.rateByClass.map((x: number) => (x / e.demandRateSitesPerS).toFixed(2)).filter((_: string, k: number) => k !== 2).join("/")}  ` +
        `sB ${e.sigmaBRange.map((x: number) => (x * 100).toFixed(3)).join("-")}%  wall ${e.wallS.toFixed(0)} s`,
    );
  }
}
for (const r of rows) console.log(r);
console.log(`  site volume ${siteV.toExponential(6)} m3`);

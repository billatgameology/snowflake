// SCRATCH (not evidence): instantaneous growth-rate ratio, solver-axi over oracle, along an oracle
// run. At sampled interface updates the oracle's kinetic-demand rate (dV/dt from the accepted
// boundary state) is compared with solver-axi's uptake rate on the matched start cylinder (rule
// eqarea or apothem, equal volume, cell-centre filled at h), one converged solve per arm.
// Usage: node ratecurve.mts runs/<label> [h_um=0.175] [rule=eqarea] [every=1] [minMass=150]
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { axi, growV4 } from "./v5lib.mts";

const dir = resolve(process.argv[2] as string);
const hUm = Number(process.argv[3] ?? "0.175");
const rule = process.argv[4] ?? "eqarea";
const every = Number(process.argv[5] ?? "1");
const minMass = Number(process.argv[6] ?? "150");
const fillMode = process.argv[7] ?? "centre"; // centre | topup
const spec = JSON.parse(readFileSync(resolve(dir, "spec.json"), "utf8"));
const ev = readFileSync(resolve(dir, "events.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l)).filter((e: any) => e.shapeBefore !== undefined);
const dxM = spec.options.dxUm * 1e-6;
const siteV = (Math.sqrt(3) / 2) * dxM ** 3;
const h = hUm * 1e-6;
const arms = ["uniform-basal", "uniform-prism", "top-terrace"] as const;
const rows: any[] = [];
let lastKey = "";
let count = 0;
console.log(`${dir}: ${spec.options.surfacePolicy} T ${spec.options.tempC} sigma ${spec.options.sigmaInfinity}; h ${hUm} um, rule ${rule}, start ${fillMode}`);
console.log("tick   t(s)     mass  layers r  boxFill c/a_c | V_axi/V  | rate ratio basal prism top-terrace | per-volume basal prism top-terrace");
for (const e of ev) {
  if (e.massBeforeSites < minMass) continue;
  const s = e.shapeBefore;
  const key = `${s.zLayers}/${s.rCentral}/${e.attachedBefore}`;
  if (key === lastKey) continue; // one sample per attached state
  lastKey = key;
  count++;
  if ((count - 1) % every !== 0) continue;
  const m1 = e.massBeforeSites * siteV;
  const r1 = s.rCentral;
  const nCentral = Math.round(s.centralFill * (3 * r1 * r1 + 3 * r1 + 1));
  const c = (s.zLayers * dxM) / 2;
  const area = nCentral * (Math.sqrt(3) / 2) * dxM * dxM;
  const ref = rule === "eqarea" ? Math.sqrt(area / Math.PI) : Math.sqrt(area / (2 * Math.sqrt(3)));
  const k = c / ref;
  const R = Math.cbrt(m1 / (2 * Math.PI * k));
  const cc = k * R;
  const coreR = Math.ceil((R * 1.2) / h) + Math.max(4, Math.ceil(Math.max(R, cc) / (2 * h)));
  const coreZ = Math.ceil((cc * 1.2) / h) + Math.max(4, Math.ceil(Math.max(R, cc) / (2 * h)));
  const extentM = 200 * Math.max(R, cc);
  const ratios: number[] = [];
  const perVol: number[] = [];
  let vStart = 0;
  for (const arm of arms) {
    const res: any = growV4({ ...(fillMode === "topup" ? { topUpVolumeM3: m1 } : {}), cellSizeM: h, sigmaInf: spec.options.sigmaInfinity, tempC: spec.options.tempC, pressurePa: spec.options.pressurePa, tEndS: 1e-12, radiusM: R, halfLengthM: cc, coreRM: coreR * h, coreZM: coreZ * h, extentM, completionsPerSolve: 1, arm, readTimes: [0] });
    vStart = res.ledger.startTotalM3;
    const rate = res.readouts[0].rateM3PerS as number;
    ratios.push(rate / e.demandRateM3PerS);
    perVol.push((rate / vStart) / (e.demandRateM3PerS / m1));
  }
  rows.push({ tick: e.tick, t: e.tBefore, mass: e.massBeforeSites, layers: s.zLayers, r: r1, boxFill: s.boxFill, cOverCirc: s.cOverCirc, vRatio: vStart / m1, ratios, perVol, oracleRate: e.demandRateM3PerS });
  console.log(`${String(e.tick).padStart(5)} ${e.tBefore.toFixed(3).padStart(7)} ${e.massBeforeSites.toFixed(0).padStart(7)} ${String(s.zLayers).padStart(4)} ${String(r1).padStart(3)}  ${s.boxFill.toFixed(3)}  ${s.cOverCirc.toFixed(3)} | ${(vStart / m1).toFixed(3)}  | ${ratios.map((x) => x.toFixed(3)).join("  ")} | ${perVol.map((x) => x.toFixed(3)).join("  ")}`);
}
const label = dir.split(/[\\/]/).pop();
writeFileSync(resolve(dir, "..", "..", "cmp", `ratecurve-${label}-${hUm}-${rule}-${fillMode}.json`), JSON.stringify({ hUm, rule, fillMode, rows }, null, 1));
const mean = (k: number, key: "ratios" | "perVol") => rows.reduce((a, r) => a + r[key][k], 0) / rows.length;
const sd = (k: number, key: "ratios" | "perVol") => Math.sqrt(rows.reduce((a, r) => a + (r[key][k] - mean(k, key)) ** 2, 0) / Math.max(1, rows.length - 1));
console.log(`n ${rows.length}; rate ratio mean (sd): ${arms.map((a, k) => `${a} ${mean(k, "ratios").toFixed(4)} (${sd(k, "ratios").toFixed(4)})`).join(", ")}`);

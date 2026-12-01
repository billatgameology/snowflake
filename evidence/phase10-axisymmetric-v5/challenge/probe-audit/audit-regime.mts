// SCRATCH probe audit (not evidence). regime.mts's static sphere balance, s (1 + (R/X0) alphaHK(s)) =
// sigma_inf, evaluated at the volume-equivalent sphere radii of the four registered oracle intervals
// (from oracle-audit.json), under M1 basal and prism and under a constant alphaHK of 1. The ratio
// (sigma_inf - s_const) / (sigma_inf - s_M1) is the sphere's growth-rate ratio, constant arm over M1:
// an arithmetic indication only, not a solver-axi run (v5lib.mts has no constant arm).
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SNAP = "file:///C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe/src-1fa4b6b";
const core: any = await import(`${SNAP}/core/src/libbrecht.ts`);
const oracle = JSON.parse(readFileSync(resolve(HERE, "oracle-audit.json"), "utf8"));

function balance(facet: string | null, T: number, sigma: number, R: number) {
  const X0 = core.kineticLength(T, 101325);
  const a = (s: number) => (facet === null ? 1 : core.alphaHK(facet, T, s, "M1"));
  let lo = 0;
  let hi = sigma;
  for (let i = 0; i < 200; i++) {
    const m = 0.5 * (lo + hi);
    const g = m * (1 + (R / X0) * a(m)) - sigma;
    if (g < 0) lo = m;
    else hi = m;
  }
  const s = 0.5 * (lo + hi);
  return { s, share: s / sigma, X0 };
}
const cases: Array<[string, number, number]> = [
  ["case C v7", -8, 0.01],
  ["case C v6", -8, 0.01],
  ["case A v7", -6, 0.00906],
  ["case A v6", -6, 0.00906],
];
for (const [name, T, sigma] of cases) {
  const o = oracle[name];
  for (const [label, mUm3] of [["t1", o.m1Um3], ["t2", o.m2Um3]] as const) {
    const R = Math.cbrt((3 * mUm3) / (4 * Math.PI)) * 1e-6;
    const b = balance("basal", T, sigma, R);
    const p = balance("prism", T, sigma, R);
    const k = balance(null, T, sigma, R);
    console.log(
      `${name} at ${label}: volume ${mUm3.toFixed(4)} um3, sphere radius ${(R * 1e6).toFixed(4)} um, X0 ${(k.X0 * 1e6).toFixed(5)} um; kinetic share basal ${b.share.toFixed(4)}, prism ${p.share.toFixed(4)}, constant 1 ${k.share.toFixed(4)}; ` +
        `rate ratio constant-1 over M1: basal ${((1 - k.share) / (1 - b.share)).toFixed(4)}, prism ${((1 - k.share) / (1 - p.share)).toFixed(4)}`,
    );
  }
}
console.log(`node ${process.version}`);

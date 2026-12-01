// SCRATCH (numerics challenge): the same-grid frozen-field batching error at 4 s. The frozen-field
// runs' per-solve samples are interpolated linearly at t = 4 s and compared with the exact 4 s runs of
// the same grid (probe records). Usage: node ff-at-4s.mts
import { readFileSync } from "node:fs";

const runs = "../../v4-probe/runs/";
const um = 1e-6;
for (const [ff, exact] of [["h0.05-s1-t8-K4-ff.json", "h0.05-s1-t4-K1.json"], ["h0.1-s1-t8-K4-ff.json", "h0.1-s1-t4-K1.json"], ["h0.2-s1-t8-K4-ff.json", "h0.2-s1-t4-K1.json"], ["h0.4-s1-t8-K4-ff.json", "h0.4-s1-t4-K1.json"]] as const) {
  const r = JSON.parse(readFileSync(runs + ff, "utf8"));
  const e = JSON.parse(readFileSync(runs + exact, "utf8"));
  const s = r.samples as Array<any>;
  const k = s.findIndex((x) => x.t > 4);
  const a = s[k - 1];
  const b = s[k];
  const w = (4 - a.t) / (b.t - a.t);
  const at = (q: string) => (a[q] + (b[q] - a[q]) * w) as number;
  const sh = e.shape;
  const rel = (x: number, y: number) => `${((100 * (x - y)) / y).toFixed(3)}%`;
  console.log(
    `${ff} at 4 s (samples at ${a.t.toFixed(4)} and ${b.t.toFixed(4)} s) vs ${exact}: ` +
      `L ${(at("L") / um).toFixed(4)} vs ${(sh.halfLengthM / um).toFixed(4)} (${rel(at("L"), sh.halfLengthM)}), ` +
      `D ${(at("D") / um).toFixed(4)} vs ${(sh.hollowDepthM / um).toFixed(4)} (${rel(at("D"), sh.hollowDepthM)}), ` +
      `R0 ${(at("R") / um).toFixed(4)} vs ${(sh.equatorRadiusM / um).toFixed(4)} (${rel(at("R"), sh.equatorRadiusM)}), ` +
      `V ${(at("V") / um ** 3).toFixed(3)} vs ${(sh.volumeM3 / um ** 3).toFixed(3)} (${rel(at("V"), sh.volumeM3)})`,
  );
}

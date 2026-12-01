// SCRATCH (drafter): arithmetic behind the draft's forecasts, from the probe's run records. Read-only.
import { readFileSync } from "node:fs";
const PROBE = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v4-probe";
const um = 1e-6;
const run = (name: string) => JSON.parse(readFileSync(`${PROBE}/runs/${name}.json`, "utf8"));
const m = (r: any) => ({
  L: r.shape.halfLengthM / um,
  D: r.shape.hollowDepthM / um,
  R0: r.shape.equatorRadiusM / um,
  V: r.shape.volumeM3 / um ** 3,
});
const pct = (x: number) => `${(100 * x).toFixed(2)}%`;
const t8 = ["h0.4-s1-t8-K1", "h0.2-s1-t8-K1", "h0.1-s1-t8-K1", "h0.05-s1-t8-K4-ff"].map((n) => m(run(n)));
const t4 = ["h0.4-s1-t4-K1", "h0.2-s1-t4-K1", "h0.1-s1-t4-K1", "h0.05-s1-t4-K1"].map((n) => m(run(n)));
for (const [label, rows] of [["8 s (0.05 frozen-field K4)", t8], ["4 s (all exact)", t4]] as const) {
  console.log(`=== top-terrace probe, ${label}`);
  for (let k = 1; k < rows.length; k++) {
    const c = rows[k - 1]!;
    const f = rows[k]!;
    console.log(
      `  pair ${k}: L ${pct((f.L - c.L) / f.L)} D ${pct((f.D - c.D) / f.D)} R0 ${pct((f.R0 - c.R0) / f.R0)} V ${pct((f.V - c.V) / f.V)}; ` +
        `growth-relative (L - 4) ${pct((f.L - c.L) / (f.L - 4))} (R0 - 2) ${pct((f.R0 - c.R0) / (f.R0 - 2))}`,
    );
  }
}
// Exact 0.05 um at 8 s estimated from the frozen-field row with the K4 frozen-field errors measured at 0.4, 0.2, 0.1 um.
const ff = t8[3]!;
const exact01 = t8[2]!;
const err = { L: [0.02987, 0.01812, 0.00533], D: [0.12143, 0.07716, 0.00299], R0: [-0.02094, -0.00978, -0.00426] };
console.log("=== exact v4t-0p05 at 8 s, frozen-field value / (1 + error), errors as measured at 0.4, 0.2, 0.1 um and zero");
for (const key of ["L", "D", "R0"] as const) {
  const vals = [...err[key], 0].map((e) => ff[key] / (1 + e));
  console.log(`  ${key}: ff ${ff[key].toFixed(4)}; estimates ${vals.map((v) => v.toFixed(4)).join(", ")}; pair with 0.1 um exact: ${vals.map((v) => pct((v - exact01[key]) / v)).join(", ")}`);
}
console.log(`  D(0.05) needed for a pass (pair under 5%): below ${(exact01.D / 0.95).toFixed(4)} um, ${pct(1 - exact01.D / 0.95 / ff.D)} below the frozen-field value`);
console.log(`  L(0.05) needed for a pass: below ${(exact01.L / 0.95).toFixed(4)} um`);
// Range implications.
for (const [key, lo, hi] of [["L", 6.8, 7.0], ["D", 2.1, 2.45], ["R0", 3.0, 3.06]] as const) {
  const x = exact01[key];
  console.log(`  range ${key} ${lo} to ${hi}: implied (0.1, 0.05) pair ${pct((lo - x) / lo)} to ${pct((hi - x) / hi)}; implied batching error ${pct(ff[key] / hi - 1)} to ${pct(ff[key] / lo - 1)}`);
}
// Costs.
const r01_4 = run("h0.1-s1-t4-K1");
const r01_8 = run("h0.1-s1-t8-K1");
const r005_4 = run("h0.05-s1-t4-K1");
console.log("=== cost arithmetic");
console.log(`  0.1 um: solves 8 s / 4 s ${(r01_8.solves / r01_4.solves).toFixed(3)}, wall ${(r01_8.wallS / r01_4.wallS).toFixed(3)}`);
console.log(`  0.05 um to 4 s: ${r005_4.solves} solves, ${r005_4.wallS.toFixed(1)} s, ${(1000 * r005_4.wallS / r005_4.solves).toFixed(1)} ms per solve`);
console.log(`  0.05 um to 8 s at the 0.1 um ratios: ${Math.round(r005_4.solves * r01_8.solves / r01_4.solves)} solves, ${(r005_4.wallS * r01_8.wallS / r01_4.wallS / 60).toFixed(1)} min`);
console.log(`  monopole terms: (7/1200)^2 ${((7 / 1200) ** 2).toExponential(2)}, (7/2400)^2 ${((7 / 2400) ** 2).toExponential(2)}; 1200 um over R0 3.02 um ${(1200 / 3.02).toFixed(0)}, over 7 um ${(1200 / 7).toFixed(0)}; 2400 over 7 ${(2400 / 7).toFixed(0)}`);

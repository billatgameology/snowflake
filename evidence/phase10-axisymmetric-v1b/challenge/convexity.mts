// CHALLENGE SCRATCH (numerics role). Is the per-face uptake q(sigma_P) = D A sigma_P / (h/2 + F X0 / alphaHK(s_P))
// convex and nondecreasing in sigma_P (so that F(u) = T u + Q(u) is a convex M-function and undamped Newton is
// globally convergent)? Checks the analytic J = dq/dsigma for monotonicity on a fine sweep, both facets, F 1 and
// sqrt(2), h of 8 and 32 cells per radius. Also phi'(s) at s = 0 and at a subnormal s with the probe's formula.
import * as L from "file:///C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v1b-probe/lib.mts";

const D = L.PHYS.diffusivityM2S;
const X0 = L.PHYS.kineticLengthM;
for (const facet of ["basal", "prism"]) {
  for (const n of [8, 32]) {
    const hHalf = 0.5 * (L.R_NOM / n);
    for (const F of [1, Math.SQRT2]) {
      let violations = 0;
      let prevJ = -Infinity;
      let prevQ = -Infinity;
      let qViol = 0;
      for (let k = 1; k <= 20000; k++) {
        const sigma = (k / 20000) * 0.02; // 0 .. 2 sigma_inf
        const s = L.faceValue(facet, sigma, F, hHalf).s;
        const a = L.law(facet, s);
        const q = (D * sigma) / (hHalf + (F * X0) / a);
        const J = D / (hHalf + (F * X0) / L.dphi(facet, s));
        if (J < prevJ * (1 - 1e-12)) violations++;
        if (q < prevQ) qViol++;
        prevJ = J;
        prevQ = q;
      }
      console.log(`${facet} n ${n} F ${F.toFixed(4)}: dq/dsigma decreasing at ${violations} of 20000 steps (convexity), q decreasing at ${qViol}`);
    }
  }
}
console.log(`probe dphi at s = 0: ${L.dphi("basal", 0)}; formula alphaHK(s)(1 + sigma0/s) at s = 0: ${L.law("basal", 0) * (1 + L.sigma0Of("basal") / 0)}; at s = 5e-324: ${L.dphi("basal", 5e-324)}; at s = 1e-311: ${L.dphi("basal", 1e-311)}`);
const tiny = L.faceValue("basal", 5e-324, 1, 0.5 * (L.R_NOM / 32));
console.log(`faceValue at sigma_P = 5e-324: s = ${tiny.s}; J there = ${D / (0.5 * (L.R_NOM / 32) + X0 / L.dphi("basal", tiny.s))}`);

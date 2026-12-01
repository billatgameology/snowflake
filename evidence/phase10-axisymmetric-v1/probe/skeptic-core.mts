// Skeptic scratch (reviewer): core numbers and closed-form checks. Reads repository modules only.
const ROOT = "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const lb = await import(`${ROOT}/core/src/libbrecht.ts`);
const T = -15, P = 101325;
const x0 = lb.kineticLength(T, P);
const v = lb.vKin(T);
const D = lb.diffusivity(P);
const cs = lb.cSat(T);
console.log("X0 um", x0 * 1e6, "vKin", v, "D", D, "cSat", cs, "C_ICE", lb.C_ICE);
console.log("D*cSat/(C_ICE*vKin*X0) (should be 1)", (D * cs) / (lb.C_ICE * v * x0));
const h = 0.35e-6;
const kin1 = x0 / 1 / h;
console.log("X0/(alphaHK h) at alphaHK 1, h 0.35:", kin1);
// h/2 dropped control on plates, gap 16 cells, alphaHK 1
for (const g of [16, 160]) {
  for (const a of [1, 0.01]) {
    const kin = x0 / a / h;
    const exact = 1 / (g + kin);
    const control = 1 / (g - 0.5 + kin);
    console.log(`plates g ${g} alphaHK ${a}: h/2-dropped control error ${((control / exact - 1) * 100).toFixed(4)}%`);
  }
}
// M1 sigma0 at -15 C, and the V1b reference roots for R = 5.6 um
console.log("sigma0 basal M1 -15", lb.sigma0BasalM1(T), "prism", lb.sigma0PrismM1(T));
for (const facet of ["basal", "prism"]) {
  const R = 5.6e-6;
  let lo = 0, hi = 0.01;
  for (let i = 0; i < 200; i++) {
    const mid = lo + (hi - lo) / 2;
    if (mid === lo || mid === hi) break;
    if (mid * (1 + (R / x0) * lb.alphaHK(facet, T, mid, "M1")) - 0.01 < 0) lo = mid; else hi = mid;
  }
  const a = lb.alphaHK(facet, T, hi, "M1");
  console.log(`V1b ${facet}: s ${hi} alphaHK(s) ${a} B=alphaHK R/X0 ${(a * R) / x0}  kinetic share of resistance ${(1 / (1 + (a * R) / x0)).toFixed(4)}`);
}

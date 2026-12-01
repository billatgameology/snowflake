// Scratch design probe for WP4 V4 (not evidence, not registered): the constants at -5 C, 101325 Pa,
// read from core, and what M1's two barriers imply for growth.
const WT = "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const core = await import(`${WT}/core/src/libbrecht.ts`);

const T = -5;
const P = 101325;
const s0b = core.sigma0BasalFor(T, "M1");
const s0p = core.sigma0PrismFor(T, "M1");
const X0 = core.kineticLength(T, P);
const vk = core.vKin(T);
const D = core.diffusivity(P);
const cs = core.cSat(T);
console.log(`T ${T} C, P ${P} Pa`);
console.log(`sigma0 basal M1 ${s0b} (${(100 * s0b).toFixed(4)}%), prism M1 ${s0p} (${(100 * s0p).toFixed(4)}%)`);
console.log(`prefactors: basal ${core.nucleationABasal(T, "M1")}, prism ${core.nucleationAPrism(T, "M1")}`);
console.log(`X0 ${X0 * 1e6} um, vKin ${vk * 1e6} um/s, D ${D} m2/s, cSat ${cs} /m3, cSat/C_ICE ${cs / core.C_ICE}`);
console.log(`identity check D cSat / (C_ICE vKin X0) = ${(D * cs) / (core.C_ICE * vk * X0)}`);
console.log("s(%)   alphaHK basal  alphaHK prism  ratio  v_basal(um/s) v_prism(um/s)");
for (const s of [0.0005, 0.001, 0.002, 0.003, 0.005, 0.01, 0.02, 0.04]) {
  const ab = core.alphaHK("basal", T, s, "M1");
  const ap = core.alphaHK("prism", T, s, "M1");
  console.log(
    `${(100 * s).toFixed(2).padStart(5)}  ${ab.toFixed(4).padStart(12)}  ${ap.toFixed(4).padStart(12)}  ${(ab / ap).toFixed(2).padStart(6)}  ${(vk * ab * s * 1e6).toFixed(4).padStart(10)}  ${(vk * ap * s * 1e6).toFixed(4).padStart(10)}`,
  );
}
// Kinetic sphere of radius R with one law: s (1 + (R/X0) alphaHK(s)) = sigma_inf (the V1b reference form),
// as an order-of-magnitude guide for a crystal of about 3 um.
function sphereS(facet: "basal" | "prism", R: number, sinf: number): number {
  let lo = 0;
  let hi = sinf;
  for (let k = 0; k < 200; k++) {
    const m = 0.5 * (lo + hi);
    const g = m * (1 + (R / X0) * core.alphaHK(facet, T, m, "M1")) - sinf;
    if (g > 0) hi = m;
    else lo = m;
  }
  return 0.5 * (lo + hi);
}
console.log("kinetic sphere guide, R = 3 um: sigma_inf(%)  s_basal(%) aHK_b  v_b(um/s)  s_prism(%) aHK_p  v_p(um/s)");
for (const sinf of [0.005, 0.01, 0.02, 0.04]) {
  const sb = sphereS("basal", 3e-6, sinf);
  const sp = sphereS("prism", 3e-6, sinf);
  const ab = core.alphaHK("basal", T, sb, "M1");
  const ap = core.alphaHK("prism", T, sp, "M1");
  console.log(
    `  ${(100 * sinf).toFixed(1).padStart(4)}   ${(100 * sb).toFixed(4)} ${ab.toFixed(3)} ${(vk * ab * sb * 1e6).toFixed(3)}   ${(100 * sp).toFixed(4)} ${ap.toFixed(3)} ${(vk * ap * sp * 1e6).toFixed(3)}`,
  );
}

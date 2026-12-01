// SCRATCH: kinetic share of the resistance for a sphere of radius R (V1b's static balance), per facet law.
// s solves s (1 + (R / X0) alphaHK(facet, T, s)) = sigma_inf; kinetic share = s / sigma_inf.
const SNAP = "file:///C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe/src-1fa4b6b";
const core: any = await import(`${SNAP}/core/src/libbrecht.ts`);
function share(facet: string, T: number, sigma: number, R: number) {
  const X0 = core.kineticLength(T, 101325);
  let lo = 0;
  let hi = sigma;
  for (let i = 0; i < 200; i++) {
    const m = 0.5 * (lo + hi);
    const g = m * (1 + (R / X0) * core.alphaHK(facet, T, m, "M1")) - sigma;
    if (g < 0) lo = m;
    else hi = m;
  }
  const s = 0.5 * (lo + hi);
  return { s, share: s / sigma, a: core.alphaHK(facet, T, s, "M1") };
}
for (const [T, sigma] of [[-6, 0.00906], [-8, 0.02], [-8, 0.01]] as const) {
  for (const Rum of [1, 1.5, 2, 3]) {
    const b = share("basal", T, sigma, Rum * 1e-6);
    const p = share("prism", T, sigma, Rum * 1e-6);
    console.log(`T ${T} sigma ${sigma} R ${Rum} um: basal s ${(100 * b.s).toFixed(4)}% alphaHK ${b.a.toFixed(3)} kinetic share ${b.share.toFixed(3)}; prism s ${(100 * p.s).toFixed(4)}% alphaHK ${p.a.toFixed(3)} kinetic share ${p.share.toFixed(3)}`);
  }
}

// SCRATCH: M1 constants at candidate temperatures (not evidence).
const SNAP = "file:///C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe/src-1fa4b6b";
const core: any = await import(`${SNAP}/core/src/libbrecht.ts`);
for (const T of [-5, -6, -7, -8, -9, -10, -12, -15]) {
  const sb = core.sigma0BasalM1(T);
  const sp = core.sigma0PrismM1(T);
  const x0 = core.kineticLength(T, 101325);
  const vk = core.vKin(T);
  const sw = core.sigmaWater(T);
  const coef = (s: number) => `${core.alphaHK("basal", T, s, "M1").toFixed(3)}/${core.alphaHK("prism", T, s, "M1").toFixed(3)}`;
  console.log(
    `T ${T}: sigma0 basal ${(100 * sb).toFixed(4)}% prism ${(100 * sp).toFixed(4)}%, X0 ${(x0 * 1e6).toFixed(4)} um, dx/X0 ${(0.35e-6 / x0).toFixed(3)}, vKin ${(vk * 1e6).toFixed(1)} um/s, sigmaWater ${sw.toFixed(5)}; ` +
      `alphaHK basal/prism at s=0.2% ${coef(0.002)}, 0.5% ${coef(0.005)}, 1% ${coef(0.01)}, 2% ${coef(0.02)}`,
  );
}
console.log(`node ${process.version}`);

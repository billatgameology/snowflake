// Scratch: BEM against Paffuti arXiv:1801.08202 Table 1 (solid cylinder, x = L/a, C/a), as relayed by a web reader.
process.env.R3_LIB = "1";
const lib = await import("./reader3-bem-lib.mjs");
const table = [[1, 0.9639434], [0.5, 0.8281367], [0.1, 0.6894760], [0.01, 0.6441727], [0.001, 0.6376071], [0.0001, 0.6367396]];
for (const [x, paffuti] of table) {
  const h = x / 2;
  const coarse = lib.capacitance(lib.cylinderPanels(h, 1e-9, 0.85, 0.01), true);
  const fine = lib.capacitance(lib.cylinderPanels(h, 1e-11, 0.92, 0.004), true);
  console.log(`x=${x}  BEM coarse ${coarse.toFixed(8)} fine ${fine.toFixed(8)}  Paffuti ${paffuti}  BEM/Paffuti-1 = ${(fine / paffuti - 1).toExponential(2)}`);
}
const eq71 = (x) => 2 / Math.PI + (x * (Math.log(1 / x) + 2.852)) / (Math.PI * Math.PI);
const mine = (x) => 2 / Math.PI + (x * (Math.log(1 / x) + 1 + Math.log(2 * Math.PI))) / (Math.PI * Math.PI);
for (const x of [1 / 8, 1 / 16, 1 / 32, 1 / 64]) {
  const fine = lib.capacitance(lib.cylinderPanels(x / 2, 1e-11, 0.92, 0.004), true);
  console.log(`x=${x}  BEM ${fine.toFixed(7)}  over 2/pi ${(fine * Math.PI / 2 - 1).toFixed(5)}  Eq71 ${eq71(x).toFixed(7)} (BEM/Eq71-1 ${(fine / eq71(x) - 1).toExponential(2)})  1+ln(2pi) form ${mine(x).toFixed(7)}  Smythe fit ${(0.637 * (1 + 0.868 * (x / 2) ** 0.76)).toFixed(5)} (fit/BEM-1 ${((0.637 * (1 + 0.868 * (x / 2) ** 0.76)) / fine - 1).toFixed(4)})`);
}

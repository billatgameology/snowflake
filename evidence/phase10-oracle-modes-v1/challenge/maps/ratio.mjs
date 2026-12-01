// Read-only cross-check of the diagnosis ratios dx/X0 from core's kinetic length.
// Usage: node ratio.mjs <path-to-core/src/libbrecht.ts>
import { pathToFileURL } from "node:url";

const lib = await import(pathToFileURL(process.argv[2]).href);
const dx = 0.35e-6;
const cases = [
  { label: "ex18 t4p5 double pressure", tempC: -4.5, pressurePa: 202650, recorded: 4.909672761746783 },
  { label: "ex18 t5 double pressure", tempC: -5, pressurePa: 202650, recorded: 4.905101796449186 },
  { label: "fw26 A rows normal pressure", tempC: -4.5, pressurePa: 101325, recorded: null },
];
for (const c of cases) {
  const x0 = lib.kineticLength(c.tempC, c.pressurePa);
  const ratio = dx / x0;
  console.log(JSON.stringify({
    label: c.label,
    tempC: c.tempC,
    pressurePa: c.pressurePa,
    kineticLengthUm: x0 * 1e6,
    dxOverX0: ratio,
    recorded: c.recorded,
    bitIdentical: c.recorded === null ? null : ratio === c.recorded,
    floorHalfOnePlusRatio: Math.floor((1 + ratio) / 2),
  }));
}

// SCRATCH (numerics challenge): count the balance-measure stall's preconditions along a growth run.
// Usage: node run-diag.mts --arm top-terrace|uniform-facet --h 0.05 --tend 1.5
import { growV4, newtonDiag } from "./v4lib.mts";

const args = process.argv.slice(2);
const arg = (name: string, fallback?: string) => {
  const k = args.indexOf(`--${name}`);
  if (k < 0) {
    if (fallback === undefined) throw new Error(`missing --${name}`);
    return fallback;
  }
  return args[k + 1] as string;
};
const um = 1e-6;
newtonDiag.enabled = true;
const r: any = growV4({
  cellSizeM: Number(arg("h")) * um, sigmaInf: 0.01, tempC: -5, pressurePa: 101325, tEndS: Number(arg("tend")),
  radiusM: 2 * um, halfLengthM: 4 * um, coreRM: 6.4 * um, coreZM: 10.4 * um, extentM: 1200 * um,
  completionsPerSolve: 1, maxWallS: 840, arm: arg("arm") as any,
});
console.log(
  `${arg("arm")} h ${arg("h")} um to ${r.time} s (${r.status}${r.failure ? " " + r.failure : ""}): solves ${r.solves}, Newton steps ${r.newtonSteps}, wall ${r.wallS.toFixed(1)} s; ` +
    `max outer ${r.maxOuterFinal.toExponential(3)}, max balance ${r.maxBalance.toExponential(4)}`,
);
console.log(
  `  inner solves ${newtonDiag.inner}; zero-iteration inner exits ${newtonDiag.zeroIteration}; exits with both targets at their floors and the sum binding (exit sum > 5e-10 U) ${newtonDiag.sumBindsAtFloors}; ` +
    `largest exit sum at the scaled floor ${newtonDiag.maxExitSumAtScaledFloor.toExponential(3)} U; largest |flux balance - plain-sum balance| ${newtonDiag.maxAbsGap.toExponential(3)}; ` +
    `iterates in the stall state (m <= 1e-12, plain sum <= 1e-9 < flux balance) ${newtonDiag.stallStates}; iterates with flux balance in (0.9e-9, 1e-9] ${newtonDiag.nearLimitBalances}`,
);

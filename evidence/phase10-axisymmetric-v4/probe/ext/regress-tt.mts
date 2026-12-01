// SCRATCH regression of the extension's loop on the probe's own arm (not evidence): the top-terrace
// arm run once to 8 s with the 4 s readout must reproduce the probe's separate exact runs bit for bit,
// ../runs/h<h>-s1-t8-K1.json at 8 s and ../runs/h<h>-s1-t4-K1.json at the readout (shape, counts,
// solver maxima, ledger). This checks that the readout does not change the trajectory and that it
// equals a run stopped at 4 s by the end rule.
// Usage: node regress-tt.mts <h in um> [<h> ...]
import { readFileSync } from "node:fs";
import { growV4 } from "./v4lib.mts";

const um = 1e-6;
const probeRuns = "C:\\Users\\biao3\\AppData\\Local\\Temp\\claude\\b9bb4fea776bc6e1\\ec92fa2b-049f-4a62-925c-c3d0369768ff\\scratchpad\\v4-probe\\runs";
const keys = ["halfLengthM", "axisHeightM", "hollowDepthM", "equatorRadiusM", "maxRadiusM", "volumeM3"];
let failures = 0;
for (const hArg of process.argv.slice(2)) {
  const hUm = Number(hArg);
  const r: any = growV4({
    cellSizeM: hUm * um,
    sigmaInf: 0.01,
    tempC: -5,
    pressurePa: 101325,
    tEndS: 8,
    tReadS: 4,
    radiusM: 2 * um,
    halfLengthM: 4 * um,
    coreRM: 6.4 * um,
    coreZM: 10.4 * um,
    extentM: 1200 * um,
    completionsPerSolve: 1,
    arm: "top-terrace",
  });
  for (const [label, mine, path] of [
    ["8 s end", r, `${probeRuns}\\h${hArg}-s1-t8-K1.json`],
    ["4 s readout", r.readout, `${probeRuns}\\h${hArg}-s1-t4-K1.json`],
  ] as Array<[string, any, string]>) {
    const p = JSON.parse(readFileSync(path, "utf8"));
    const diffs: string[] = [];
    for (const k of keys) if (!Object.is(mine.shape[k], p.shape[k])) diffs.push(`${k} ${mine.shape[k]} vs ${p.shape[k]}`);
    for (const k of ["solves", "events", "newtonSteps", "iterations", "restarts", "maxNewton", "maxOuterFinal", "maxBalance", "nonPositive"]) {
      if (!Object.is(mine[k], p[k])) diffs.push(`${k} ${mine[k]} vs ${p[k]}`);
    }
    if (!Object.is(mine.ledger.imbalanceOverStart, p.ledger.imbalanceOverStart)) {
      diffs.push(`ledger imbalance ${mine.ledger.imbalanceOverStart} vs ${p.ledger.imbalanceOverStart}`);
    }
    if (diffs.length > 0) failures++;
    console.log(
      `h ${hArg} um, ${label} vs ${path.split("\\").pop()}: L ${(mine.shape.halfLengthM / um).toFixed(6)} um, D ${(mine.shape.hollowDepthM / um).toFixed(6)} um, ` +
        `R0 ${(mine.shape.equatorRadiusM / um).toFixed(6)} um, V ${(mine.shape.volumeM3 / um ** 3).toFixed(6)} um3, solves ${mine.solves}; ` +
        (diffs.length === 0 ? "IDENTICAL (shape, counts, maxima, ledger)" : `DIFFERS: ${diffs.join("; ")}`),
    );
  }
}
console.log(failures === 0 ? "regress-tt: all identical" : `regress-tt: ${failures} comparison(s) differ`);
process.exitCode = failures === 0 ? 0 : 1;

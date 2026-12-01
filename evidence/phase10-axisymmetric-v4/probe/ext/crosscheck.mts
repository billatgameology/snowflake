// SCRATCH trajectory cross-check of the extension arms against solver-axi's own growCrystal (not
// evidence). growV4 runs the arm to t_end recording every completion event; growCrystal then grows the
// same start crystal under the same arm until its mass-equivalent radius passes the t_end volume by
// 0.1%, so that it steps through t_end. Every completion event before t_end must agree bit for bit:
// start time, step length, the cells completed and the fill each reached.
// Usage: node crosscheck.mts --arm uniform-facet|constant --h 0.4 [--tend 8]
import { axi, growV4, makeCase } from "./v4lib.mts";

const args = process.argv.slice(2);
const arg = (name: string, fallback?: string): string => {
  const k = args.indexOf(`--${name}`);
  if (k < 0) {
    if (fallback === undefined) throw new Error(`missing --${name}`);
    return fallback;
  }
  return args[k + 1] as string;
};
const um = 1e-6;
const arm = arg("arm");
const hUm = Number(arg("h"));
const tEnd = Number(arg("tend", "8"));
const base = {
  cellSizeM: hUm * um,
  sigmaInf: 0.01,
  tempC: -5,
  pressurePa: 101325,
  tEndS: tEnd,
  radiusM: 2 * um,
  halfLengthM: 4 * um,
  coreRM: 6.4 * um,
  coreZM: 10.4 * um,
  extentM: 1200 * um,
  completionsPerSolve: 1,
  arm: arm as any,
  constantAlphaHK: 0.1,
  recordEvents: true,
};
const t0 = performance.now();
const r: any = growV4(base);
const t1 = performance.now();
const { grid, filled } = makeCase(base);
const startVolume = 2 * r.ledger.startVolumeHalf;
const endRadiusFactor = Math.cbrt(r.shape.volumeM3 / startVolume) * 1.001;
const armSpec = arm === "constant" ? { kind: "constant", alphaHK: 0.1 } : { kind: "uniform-facet", facet: "basal", set: "M1" };
const g: any = axi.growCrystal({
  grid,
  filled,
  arm: armSpec,
  conditions: { tempC: -5, pressurePa: 101325, sigmaInfinity: 0.01 },
  outer: { side: "monopole", top: "monopole" },
  endRadiusFactor,
});
const t2 = performance.now();
const mine = r.eventRecords as Array<{ t: number; step: number; completed: number[]; f: number[] }>;
let mismatches = 0;
let first: string | null = null;
for (let k = 0; k < mine.length; k++) {
  const a = mine[k] as { t: number; step: number; completed: number[]; f: number[] };
  const b = g.events[k];
  let ok = b !== undefined && Object.is(a.t, b.timeS) && Object.is(a.step, b.stepS) && a.completed.length === b.completed.length;
  if (ok) {
    for (let c = 0; c < a.completed.length; c++) {
      const [i, j, f] = b.completed[c];
      if (a.completed[c] !== i + grid.nr * j || !Object.is(a.f[c], f)) ok = false;
    }
  }
  if (!ok) {
    mismatches++;
    if (first === null) first = `event ${k}: mine t ${a.t} step ${a.step} cells ${a.completed.join(",")}; growCrystal ${b === undefined ? "none" : `t ${b.timeS} step ${b.stepS} cells ${b.completed.map((x: number[]) => (x[0] as number) + grid.nr * (x[1] as number)).join(",")}`}`;
  }
}
// The event after my last completion is my final (partial) step: growCrystal's next event must start there.
const next = g.events[mine.length];
const lastT = mine.length > 0 ? (mine[mine.length - 1] as any).t + (mine[mine.length - 1] as any).step : 0;
const nextOk = next !== undefined && Object.is(next.timeS, lastT) && next.timeS < tEnd && next.timeS + next.stepS >= tEnd;
console.log(
  `crosscheck ${arm} h ${hUm} um to ${tEnd} s: my completion events ${mine.length} (status ${r.status}, solves ${r.solves}, completed cells ${r.events}); ` +
    `growCrystal events ${g.events.length} (status ${g.status}, to radius factor ${endRadiusFactor.toFixed(6)}, time to target ${g.timeToTargetS}); ` +
    `mismatched events before t_end: ${mismatches}${first === null ? "" : ` (first: ${first})`}; ` +
    `growCrystal's event ${mine.length} starts at my last completion time: ${next !== undefined && Object.is(next.timeS, lastT)} (its step passes t_end: ${nextOk}); ` +
    `wall: mine ${((t1 - t0) / 1000).toFixed(1)} s, growCrystal ${((t2 - t1) / 1000).toFixed(1)} s`,
);
process.exitCode = mismatches === 0 && nextOk ? 0 : 1;

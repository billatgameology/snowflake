// CHALLENGE SCRATCH (numerics role). Non-held-out growing V1b rows under the draft's REGISTERED Newton
// design (outer 1e-11, inner max(1e-12, 1e-3 m) in D_G, full steps, no line search): per-event Newton
// steps, and how close each event's final outer measure sits to the 1e-11 bound (the margin check 3's
// independent recomputation has). Stepping copied from the probe's growth.mts (itself growth.ts's).
// Usage: node registered-growth.mts <n> <basal|prism>
import * as L from "file:///C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v1b-probe/lib.mts";

const nCells = Number(process.argv[2]);
const facet = process.argv[3];
const REG: L.NewtonOptions = { tolOuter: 1e-11, inner: "gscaled", innerFactor: 0.1, innerEta: 1e-3, maxOuter: 50, lineSearch: false };

const { grid, filled: startFilled } = L.growthSphere(nCells);
const n = grid.nr * grid.nz;
const filled = Uint8Array.from(startFilled);
const fill = new Float64Array(n);
let field = new Float64Array(n);
let ctx = L.makeCtx(grid, filled);
let startVolumeHalf = 0;
for (let p = 0; p < n; p++) if (filled[p] === 1) startVolumeHalf += ctx.base.volume[p];
const startRadiusM = Math.cbrt((3 * 2 * startVolumeHalf) / (4 * Math.PI));
const targetVolumeHalf = ((4 / 3) * Math.PI * (1.5 * startRadiusM) ** 3) / 2;
const cSat = L.PHYS.cSatPerM3;
const cIce = L.PHYS.cIcePerM3;
let completedVolumeHalf = startVolumeHalf;
let time = 0;
let timeToTarget: number | null = null;
const rate = new Float64Array(n);
const reached = new Float64Array(n);
const steps: number[] = [];
const finals: number[] = [];
const balances: number[] = [];
const bounds: number[] = [];
const t0 = performance.now();
for (let index = 0; ; index++) {
  if (index > 0) ctx = L.makeCtx(grid, filled);
  for (let p = 0; p < n; p++) if (filled[p] === 1) field[p] = 0;
  const sol = L.newton(ctx, facet, "face", field, REG);
  if (!sol.converged) throw new Error(`event ${index} did not converge`);
  field = sol.u;
  steps.push(sol.outerIterations);
  finals.push(sol.final.m.scaled);
  balances.push(sol.final.m.balance);
  bounds.push(sol.final.m.oneNormBound);
  const op = sol.final.op;
  let totalRate = 0;
  let earliest = Infinity;
  for (let p = 0; p < n; p++) {
    rate[p] = 0;
    if (op.active[p] !== 1 || !(op.crystalG[p] > 0)) continue;
    const uptake = cSat * op.crystalG[p] * (field[p] + L.SIGMA_INF);
    rate[p] = uptake;
    totalRate += uptake;
    earliest = Math.min(earliest, ((1 - fill[p]) * cIce * op.volume[p]) / uptake);
  }
  let partial = 0;
  for (let p = 0; p < n; p++) if (fill[p] !== 0) partial += fill[p] * op.volume[p];
  const massRate = totalRate / cIce;
  if (completedVolumeHalf + partial + massRate * earliest >= targetVolumeHalf) {
    timeToTarget = time + (targetVolumeHalf - completedVolumeHalf - partial) / massRate;
    break;
  }
  let step = earliest;
  for (let s = 0; ; s++) {
    let over = false;
    for (let p = 0; p < n; p++) {
      if (rate[p] === 0) continue;
      const f = fill[p] + (rate[p] * step) / (cIce * op.volume[p]);
      reached[p] = f;
      if (f > 1) over = true;
    }
    if (!over) break;
    if (s > 64) throw new Error("fill above one");
    step -= step * 2 ** -52;
  }
  for (let p = 0; p < n; p++) {
    if (rate[p] === 0) continue;
    if (reached[p] >= L.axi.AXI_COMPLETION_FILL) {
      filled[p] = 1;
      fill[p] = 0;
      field[p] = 0;
      completedVolumeHalf += op.volume[p];
    } else fill[p] = reached[p];
  }
  time += step;
}
const tRef = L.growthTimeNonlinear(facet, startRadiusM, 1.5 * startRadiusM, 64);
const hist = new Map<number, number>();
for (const s of steps) hist.set(s, (hist.get(s) ?? 0) + 1);
const near = (lo: number): number => finals.filter((m) => m >= lo).length;
const ratios = finals.map((m, i) => balances[i] / m); const lowM = balances.filter((b, i) => finals[i] <= 1e-12); console.log(`balance/m max ${Math.max(...ratios).toExponential(2)}; events with m <= 1e-12: ${lowM.length}, their max balance ${lowM.length ? Math.max(...lowM).toExponential(2) : "-"}; events with balance > 3e-10: ${balances.filter((b) => b > 3e-10).length}`);
const line =
  `${nCells} ${facet}: error ${(((timeToTarget as number) / tRef - 1) * 100).toFixed(4)}% (probe design D value in summary.txt), ${steps.length} events, ` +
  `Newton steps per event ${[...hist.entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => `${k}:${v}`).join(" ")}; ` +
  `final outer measure max ${Math.max(...finals).toExponential(4)}, events with m >= 9e-12: ${near(9e-12)}, >= 9.9e-12: ${near(9.9e-12)}, >= 9.99e-12: ${near(9.99e-12)}; ` +
  `max balance ${Math.max(...balances).toExponential(2)}, max 1-norm bound ${Math.max(...bounds).toExponential(2)}; ${((performance.now() - t0) / 1000).toFixed(1)} s`;
console.log(line);
const fs = await import("node:fs");
fs.appendFileSync(new URL("./registered-growth-ratio.log", import.meta.url), line + "\n");

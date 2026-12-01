// V1b DESIGN PROBE, SCRATCH ONLY. Growing spheres with one core facet law on every crystal face,
// event stepping as solver-axi/src/growth.ts with the nonlinear face closure re-solved by Newton
// (design D) at every event, against t(1.5 R0) = integral dR / (vKin alphaHK(s(R)) s(R)).
// Usage:
//   node growth.mts <n> <basal|prism> nonlinear     the V1b growth row
//   node growth.mts <n> <basal|prism> constant      registered growCrystal at alphaHK(s(1.25 R0)), closed-form reference
//   node growth.mts <n> <alphaHK> fixed             implementation check: this stepping loop with a fixed coefficient vs growCrystal
import * as L from "./lib.mts";

const nCells = Number(process.argv[2]);
const facetOrAlpha = process.argv[3];
const kind = process.argv[4] ?? "nonlinear";
// Design D: outer tau 1e-12, inner theta 0.5, eta 1e-3. "nonlinear-loose": outer 1e-11, inner theta 0.1.
const design: L.NewtonOptions =
  kind === "nonlinear-loose"
    ? { tolOuter: 1e-11, inner: "gscaled", innerFactor: 0.1, innerEta: 1e-3, maxOuter: 60, lineSearch: true }
    : { tolOuter: 1e-12, inner: "gscaled", innerFactor: 0.5, innerEta: 1e-3, maxOuter: 60, lineSearch: true };

function partialVolume(op: any, fill: Float64Array): number {
  let sum = 0;
  for (let p = 0; p < op.n; p++) if (fill[p] !== 0) sum += fill[p] * op.volume[p];
  return sum;
}

/** growth.ts's stepping with the field solve replaced by Newton on the face closure (mode "face" or "fixed"). */
function grow(facet: string, mode: L.Mode): any {
  const { grid, filled: startFilled } = L.growthSphere(nCells);
  const n = grid.nr * grid.nz;
  const filled = Uint8Array.from(startFilled);
  const fill = new Float64Array(n);
  let field = new Float64Array(n);
  let ctx = L.makeCtx(grid, filled);
  let startVolumeHalf = 0;
  for (let p = 0; p < n; p++) if (filled[p] === 1) startVolumeHalf += ctx.base.volume[p];
  const startRadiusM = Math.cbrt((3 * 2 * startVolumeHalf) / (4 * Math.PI));
  const targetRadiusM = 1.5 * startRadiusM;
  const targetVolumeHalf = ((4 / 3) * Math.PI * targetRadiusM ** 3) / 2;
  const cSat = L.PHYS.cSatPerM3;
  const cIce = L.PHYS.cIcePerM3;
  let completedVolumeHalf = startVolumeHalf;
  let creditsHalf = 0;
  let suppliedHalf = 0;
  let time = 0;
  const rate = new Float64Array(n);
  const reached = new Float64Array(n);
  const events: any[] = [];
  let timeToTargetS: number | null = null;
  let status = "running";
  let maxScaled = 0;
  let maxBound = 0;
  let maxBalance = 0;
  let solvesTotal = 0;
  let itsTotal = 0;
  let maxSolves = 0;
  let maxIts = 0;
  let dampedSteps = 0;
  let restartsTotal = 0;
  const ratios: number[] = [];
  let lastOp: any = null;
  for (let index = 0; status === "running"; index++) {
    if (index > 0) ctx = L.makeCtx(grid, filled);
    for (let p = 0; p < n; p++) if (filled[p] === 1) field[p] = 0;
    const sol = L.newton(ctx, facet, mode, field, design);
    if (!sol.converged) {
      status = "not-converged";
      break;
    }
    field = sol.u;
    const op = sol.final.op;
    lastOp = op;
    maxScaled = Math.max(maxScaled, sol.final.m.scaled);
    maxBound = Math.max(maxBound, sol.final.m.oneNormBound);
    maxBalance = Math.max(maxBalance, sol.final.m.balance);
    solvesTotal += sol.outerIterations;
    itsTotal += sol.innerIterations;
    maxSolves = Math.max(maxSolves, sol.outerIterations);
    maxIts = Math.max(maxIts, sol.innerIterations);
    dampedSteps += sol.history.filter((h) => h.damping !== 1).length;
    restartsTotal += sol.history.reduce((x, h) => x + h.innerRestarts, 0);
    // F28-like: uptake over the kinetic sphere of the completed volume (heat-free reference equation).
    if (mode === "face") {
      const rc = Math.cbrt((3 * 2 * completedVolumeHalf) / (4 * Math.PI));
      const s = L.sphereSurface(facet, rc);
      ratios.push((2 * sol.final.m.uptakeHalf) / (4 * Math.PI * L.PHYS.diffusivityM2S * cSat * rc * (L.SIGMA_INF - s)));
    }
    let totalRate = 0;
    let earliest = Infinity;
    for (let p = 0; p < n; p++) {
      rate[p] = 0;
      if (op.active[p] !== 1) continue;
      const conductance = op.crystalG[p];
      if (!(conductance > 0)) continue;
      const uptake = cSat * conductance * (field[p] + L.SIGMA_INF);
      if (!(uptake > 0)) throw new Error(`non-positive uptake at ${p}`);
      rate[p] = uptake;
      totalRate += uptake;
      const toComplete = ((1 - fill[p]) * cIce * op.volume[p]) / uptake;
      if (toComplete < earliest) earliest = toComplete;
    }
    const massRateHalf = totalRate / cIce;
    const partialHalf = partialVolume(op, fill);
    const massNow = completedVolumeHalf + partialHalf;
    if (massNow + massRateHalf * earliest >= targetVolumeHalf) {
      const step = (targetVolumeHalf - massNow) / massRateHalf;
      timeToTargetS = time + step;
      status = "reached";
      events.push({ index, timeS: time, stepS: step, solves: sol.outerIterations, its: sol.innerIterations, scaled: sol.final.m.scaled, completed: 0 });
      break;
    }
    let step = earliest;
    for (let shortenings = 0; ; shortenings++) {
      let over = false;
      for (let p = 0; p < n; p++) {
        const uptake = rate[p];
        if (uptake === 0) continue;
        const f = fill[p] + (uptake * step) / (cIce * op.volume[p]);
        reached[p] = f;
        if (f > 1) over = true;
      }
      if (!over) break;
      if (shortenings > 64) throw new Error("fill stays above one");
      step -= step * 2 ** -52;
    }
    let completedNow = 0;
    let creditHalf = 0;
    for (let p = 0; p < n; p++) {
      if (rate[p] === 0) continue;
      const f = reached[p];
      if (f >= L.axi.AXI_COMPLETION_FILL) {
        filled[p] = 1;
        fill[p] = 0;
        field[p] = 0;
        completedVolumeHalf += op.volume[p];
        creditHalf += (1 - f) * op.volume[p];
        completedNow++;
      } else {
        fill[p] = f;
      }
    }
    if (completedNow === 0) throw new Error(`no completion at event ${index}`);
    creditsHalf += creditHalf;
    suppliedHalf += massRateHalf * step;
    events.push({ index, timeS: time, stepS: step, solves: sol.outerIterations, its: sol.innerIterations, scaled: sol.final.m.scaled, completed: completedNow });
    time += step;
  }
  const finalPartial = lastOp === null ? 0 : partialVolume(lastOp, fill);
  const imbalance = (completedVolumeHalf + finalPartial - creditsHalf - (startVolumeHalf + suppliedHalf)) / startVolumeHalf;
  const shape = L.shapes.compactness(filled, grid.nr, grid.nz, grid.re, grid.ze);
  const layerArea = 4 * Math.PI * targetRadiusM * targetRadiusM;
  return {
    status,
    grid: { nr: grid.nr, nz: grid.nz, h: grid.cellSizeM },
    startRadiusM,
    targetRadiusM,
    timeToTargetS,
    events: events.length,
    solvesTotal,
    itsTotal,
    maxSolvesPerEvent: maxSolves,
    maxItsPerEvent: maxIts,
    restartsTotal,
    dampedSteps,
    maxScaled,
    maxOneNormBound: maxBound,
    maxBalance,
    ledgerImbalanceOverStart: imbalance,
    creditsOverStart: creditsHalf / startVolumeHalf,
    meanPartialFillCells: (2 * finalPartial) / layerArea / grid.cellSizeM,
    compact: { polarCells: shape.polarCells, equatorialCells: shape.equatorialCells, enclosed: shape.enclosedVaporCells, compact: shape.compact },
    uptakeRatio:
      ratios.length === 0
        ? null
        : { mean: ratios.reduce((x, y) => x + y, 0) / ratios.length, min: Math.min(...ratios), max: Math.max(...ratios), n: ratios.length },
    eventSample: events.filter((e, i) => i < 3 || i === events.length - 1),
  };
}

const t0 = performance.now();
let out: any;
if (kind === "nonlinear" || kind === "nonlinear-loose") {
  const facet = facetOrAlpha;
  const res = grow(facet, "face");
  const tRef = L.growthTimeNonlinear(facet, res.startRadiusM, res.targetRadiusM, 64);
  const tRef2 = L.growthTimeBySubstitution(facet, res.startRadiusM, res.targetRadiusM, 64);
  const tRef3 = L.growthTimeNonlinear(facet, res.startRadiusM, res.targetRadiusM, 32);
  const err = res.timeToTargetS / tRef - 1;
  out = { kind, n: nCells, facet, ...res, reference: { tRefS: tRef, bySubstitution: tRef2, relDiffSubstitution: tRef2 / tRef - 1, nodes32RelDiff: tRef3 / tRef - 1, s0: L.sphereSurface(facet, res.startRadiusM), s1: L.sphereSurface(facet, res.targetRadiusM) }, error: err, errorTimesN: err * nCells };
} else if (kind === "constant") {
  const facet = facetOrAlpha;
  const { grid, filled } = L.growthSphere(nCells);
  const r0 = Math.cbrt((3 * L.shapes.filledVolume(L.filledCells(grid, filled), grid.re, grid.ze)) / (4 * Math.PI));
  const a = L.law(facet, L.sphereSurface(facet, 1.25 * r0));
  const res = L.axi.growCrystal({ grid, filled, arm: { kind: "constant", alphaHK: a }, conditions: L.CONDITIONS, outer: L.MONOPOLE, endRadiusFactor: 1.5 });
  const tRef = L.growthTimeConstant(1.5 * res.startRadiusM, res.startRadiusM, a);
  const tQuad = L.integrate((R) => {
    const s = L.SIGMA_INF / (1 + (R / L.PHYS.kineticLengthM) * a);
    return 1 / (L.PHYS.vKinMS * a * s);
  }, res.startRadiusM, 1.5 * res.startRadiusM, 64);
  const err = res.timeToTargetS / tRef - 1;
  const its = res.events.reduce((x: number, e: any) => x + e.solve.iterations, 0);
  out = { kind, n: nCells, facet, alphaHK: a, status: res.status, timeToTargetS: res.timeToTargetS, reference: { tRefS: tRef, quadratureRelDiff: tQuad / tRef - 1 }, error: err, errorTimesN: err * nCells, events: res.events.length, itsTotal: its, ledgerImbalanceOverStart: res.ledger.imbalanceOverStart };
} else if (kind === "fixed") {
  const a = Number(facetOrAlpha);
  L.FIXED.alphaHK = a;
  const mine = grow("basal", "fixed");
  const { grid, filled } = L.growthSphere(nCells);
  const reg = L.axi.growCrystal({ grid, filled, arm: { kind: "constant", alphaHK: a }, conditions: L.CONDITIONS, outer: L.MONOPOLE, endRadiusFactor: 1.5 });
  out = { kind, n: nCells, alphaHK: a, mineTime: mine.timeToTargetS, registeredTime: reg.timeToTargetS, relDiff: mine.timeToTargetS / reg.timeToTargetS - 1, mineEvents: mine.events, registeredEvents: reg.events.length, mineImbalance: mine.ledgerImbalanceOverStart, registeredImbalance: reg.ledger.imbalanceOverStart };
} else {
  throw new Error(`unknown kind ${kind}`);
}
out.wallS = (performance.now() - t0) / 1000;
const fs = await import("node:fs");
const name = `growth-${nCells}-${facetOrAlpha}-${kind}`;
fs.writeFileSync(new URL(`./${name}.json`, import.meta.url), JSON.stringify(out, null, 1) + "\n");
console.log(JSON.stringify(out));

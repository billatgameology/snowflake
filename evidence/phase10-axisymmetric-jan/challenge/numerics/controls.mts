// Challenge (numerics), scratch, not evidence. Can the draft's negative controls fail? A proxy of
// each, run on the probe's machinery (janlib.mts and solver-axi, imported read-only):
//
//  Control 1, all-top with the top-terrace test restored, on jat-0p2: the mutated row is the
//  top-terrace trajectory (the probe's tt-0p2). At its 4 s and 8 s states, the boundary cells whose
//  law or F differs between the copy (all-top) and the mutated solver (top-terrace), and the outer
//  test at the mutated solver's field under the copy's all-top closure (check 3).
//
//  Controls 2 and 3 on jsl-0p4, and one this challenge adds (a walk that does not stop at convex
//  edges): a copy of the probe's growth loop with a pluggable `slope` law (checked first to equal
//  the probe's sl-0p4 bit for bit unmutated). Each mutated row grows to 8 s; at every solve the
//  unmutated copy's g, from that solve's occupancy and fills, is compared with the mutated solver's
//  (check 12); at the 4 s and 8 s states the outer test is recomputed at the mutated field with the
//  copy's g from the solve's fills (check 3).
// Usage: node controls.mts
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";

const PROBE_DIR = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/jan-protocol/probe";
const J: any = await import(pathToFileURL(`${PROBE_DIR}/janlib.mts`).href);
const axi = J.axi;
const OUTER = { side: "monopole", top: "monopole" };
const TT_ARM = { kind: "top-terrace", set: "M1" };
const LABEL = { kind: "jan-slope-probe" };
const physics = axi.axiPhysics({ tempC: -5, pressurePa: 101325, sigmaInfinity: 0.01 });

// ---------------------------------------------------------------------------------------------
// Control 1.
{
  const r: any = J.growRule({ rule: "top-terrace", cellSizeM: 0.2e-6 });
  const grid = r.grid;
  const n = grid.nr * grid.nz;
  for (const [name, st] of [["4 s", r.readouts[0]], ["8 s", r.final]] as Array<[string, any]>) {
    const tt = axi.topTerraceProblem(grid, st.filled, physics, OUTER, 0.01, TT_ARM, -5);
    const at = J.allTopProblem(grid, st.filled, physics);
    let lawDiff = 0;
    let fDiff = 0;
    for (const p of tt.geometry.boundaryCells as Int32Array) {
      if (tt.classification.law[p] !== at.classification.law[p]) lawDiff++;
      if (tt.geometry.base.areaFactor[p] !== at.geometry.base.areaFactor[p]) fDiff++;
    }
    const solved = axi.solveTopTerrace(tt, new Float64Array(n));
    const u = solved.u;
    const closure = axi.topTerraceClosure(at, u);
    const picard = axi.topTerracePicardOperator(at, closure);
    const m = axi.residualMeasures(picard, u);
    console.log(
      `control 1 proxy (tt-0p2 trajectory, ${name}): boundary cells whose law differs ${lawDiff}, whose F differs ${fDiff}; mutated solve converged ${solved.converged}; ` +
        `check 3 under the copy's all-top closure: measure ${m.relativeScaledResidual.toExponential(3)}, balance ${m.balance.toExponential(3)}, holds ${axi.outerTestHolds(m)}`,
    );
  }
  let nonTopSolves = 0;
  for (const s of r.perSolve) if (s.steppedCells > 0) nonTopSolves++;
  console.log(`control 1 proxy: solves with a non-top run (check 12's run comparison sees them) ${nonTopSolves} of ${r.perSolve.length}`);
}

// ---------------------------------------------------------------------------------------------
// The slope law with options, written from the draft's item 3.
interface Opts {
  fills: boolean;
  noBarrier: boolean;
  convexStop: boolean;
}
const UNMUTATED: Opts = { fills: true, noBarrier: false, convexStop: true };
function slopeLawsWith(grid: any, filled: Uint8Array, fill: Float64Array, boundaryCells: Int32Array, K: number, o: Opts) {
  const { nr, nz, re, ze, rc, zc } = grid;
  const h = grid.cellSizeM as number;
  const n = nr * nz;
  const cls = axi.terraceCellClasses(grid, filled) as Uint8Array;
  const law = new Uint8Array(n);
  const g = new Float64Array(n);
  const ice = (i: number, j: number) => i >= 0 && j >= 0 && i < nr && j < nz && filled[i + nr * j] === 1;
  for (const p of boundaryCells) {
    const c = cls[p] as number;
    if (c === axi.TERRACE_KINK || c === axi.TERRACE_CONCAVE) continue;
    const basal = c === axi.TERRACE_BASAL_UP || c === axi.TERRACE_BASAL_DOWN;
    law[p] = basal ? 1 : 2;
    const i0 = p % nr;
    const j0 = (p - i0) / nr;
    const f = (i: number, j: number) => (o.fills ? (fill[i + nr * j] as number) : 0);
    const height = (i: number, j: number) =>
      c === axi.TERRACE_BASAL_UP ? (ze[j] as number) + h * f(i, j) : c === axi.TERRACE_BASAL_DOWN ? (ze[j + 1] as number) - h * f(i, j) : c === axi.TERRACE_PRISM_OUT ? (re[i] as number) + h * f(i, j) : (re[i + 1] as number) - h * f(i, j);
    const along = (i: number, j: number) => (basal ? (rc[i] as number) : (zc[j] as number));
    const x = [along(i0, j0)];
    const y = [height(i0, j0)];
    for (const dir of [-1, 1]) {
      let ci = i0;
      let cj = j0;
      for (let k = 1; k <= K; k++) {
        const ni = basal ? ci + dir : ci;
        const nj = basal ? cj : cj + dir;
        if (ni < 0 || nj < 0 || ni >= nr || nj >= nz) break;
        const si = c === axi.TERRACE_PRISM_OUT ? ci - 1 : c === axi.TERRACE_PRISM_IN ? ci + 1 : ni;
        const sj = c === axi.TERRACE_BASAL_UP ? cj - 1 : c === axi.TERRACE_BASAL_DOWN ? cj + 1 : nj;
        if (!ice(si, sj) && o.convexStop) break;
        let li = ni;
        let lj = nj;
        const di = c === axi.TERRACE_PRISM_OUT ? 1 : c === axi.TERRACE_PRISM_IN ? -1 : 0;
        const dj = c === axi.TERRACE_BASAL_UP ? 1 : c === axi.TERRACE_BASAL_DOWN ? -1 : 0;
        while (ice(li, lj)) {
          li += di;
          lj += dj;
        }
        if (li < 0 || lj < 0 || li >= nr || lj >= nz) break;
        x.push(along(li, lj));
        y.push(height(li, lj));
        ci = li;
        cj = lj;
      }
    }
    const t = J.lsqTilt({ x, y });
    const a = basal ? J.A_BASAL_M : J.A_PRISM_M;
    if (!(t > 0)) g[p] = 0;
    else if (o.noBarrier) {
      const u2 = (2 * J.XS_M * t) / a;
      g[p] = u2 * Math.tanh(1 / u2);
    } else g[p] = J.gOfTilt(t, a);
  }
  return { law, g };
}

function problemWith(grid: any, filled: Uint8Array, fill: Float64Array, K: number, o: Opts) {
  const geometry = axi.assembleCrystalGeometry(grid, filled, physics, OUTER, 0.01);
  const sl = slopeLawsWith(grid, filled, fill, geometry.boundaryCells, K, o);
  return { geometry, physics, laws: axi.topTerraceLaws(TT_ARM, -5), law: sl.law, g: sl.g };
}

function outerAt(problem: any, u: Float64Array) {
  const closure = J.slopeClosure(problem, u);
  const picard = axi.operatorFromCrystal(problem.geometry, LABEL, closure.conductance, null);
  const m = axi.residualMeasures(picard, u);
  return { measure: m.relativeScaledResidual, balance: m.balance, holds: axi.outerTestHolds(m) };
}

// A copy of janlib.mts growRule's growth arithmetic for `slope` (end-time mode with the 4 s readout).
function grow(hM: number, o: Opts) {
  const { grid, filled: start } = J.makeCase(hM);
  const n = grid.nr * grid.nz;
  const K = J.windowCells(hM, 0.4e-6);
  const cSat = physics.cSatPerM3 as number;
  const cIce = physics.cIcePerM3 as number;
  const filled = Uint8Array.from(start);
  const fill = new Float64Array(n);
  let field = new Float64Array(n);
  let time = 0;
  let readout: any = null;
  let final: any = null;
  let solves = 0;
  let check12Solves = 0;
  let check12Cells = 0;
  const rate = new Float64Array(n);
  const reached = new Float64Array(n);
  for (let index = 0; ; index++) {
    const problem = problemWith(grid, filled, fill, K, o);
    // Check 12's comparison at this solve: the unmutated copy's g from this occupancy and these fills.
    if (o !== UNMUTATED) {
      const copy = slopeLawsWith(grid, filled, fill, problem.geometry.boundaryCells, K, UNMUTATED);
      let differ = 0;
      for (const p of problem.geometry.boundaryCells as Int32Array) if (copy.g[p] !== problem.g[p] || copy.law[p] !== problem.law[p]) differ++;
      if (differ > 0) check12Solves++;
      check12Cells += differ;
    }
    const solveFill = Float64Array.from(fill);
    for (let p = 0; p < n; p++) if (filled[p] === 1) field[p] = 0;
    const result = J.solveSlope(problem, field);
    solves++;
    if (!result.converged) throw new Error(`not converged at solve ${index}: ${result.failure}`);
    const operator = result.operator;
    field = result.u;
    let totalRate = 0;
    let earliest = Infinity;
    for (let p = 0; p < n; p++) {
      rate[p] = 0;
      if (operator.active[p] !== 1) continue;
      const conductance = operator.crystalG[p] as number;
      if (!(conductance > 0)) {
        if ((operator.crystalFaces[p] as number) !== 0) throw new Error("zero conductance on a boundary cell");
        continue;
      }
      const uptake = cSat * conductance * ((field[p] as number) + 0.01);
      if (!(uptake > 0)) throw new Error("non-positive uptake");
      rate[p] = uptake;
      totalRate += uptake;
      const toComplete = ((1 - (fill[p] as number)) * cIce * (operator.volume[p] as number)) / uptake;
      if (toComplete < earliest) earliest = toComplete;
    }
    const snapshot = (tEnd: number) => {
      const remaining = tEnd - time;
      const fillAt = Float64Array.from(fill);
      for (let p = 0; p < n; p++) {
        const uptake = rate[p] as number;
        if (uptake === 0) continue;
        let f = (fill[p] as number) + (uptake * remaining) / (cIce * (operator.volume[p] as number));
        if (f > 1) f = 1;
        fillAt[p] = f;
      }
      return { timeS: tEnd, filled: Uint8Array.from(filled), fill: fillAt, solveFill: Float64Array.from(solveFill), u: Float64Array.from(field), problem };
    };
    if (readout === null && earliest >= 4 - time) readout = snapshot(4);
    if (earliest >= 8 - time) {
      final = snapshot(8);
      break;
    }
    let step = earliest;
    let shortenings = 0;
    for (;;) {
      let over = false;
      for (let p = 0; p < n; p++) {
        const uptake = rate[p] as number;
        if (uptake === 0) continue;
        const f = (fill[p] as number) + (uptake * step) / (cIce * (operator.volume[p] as number));
        reached[p] = f;
        if (f > 1) over = true;
      }
      if (!over) break;
      if (++shortenings > 64) throw new Error("fill above one");
      step -= step * 2 ** -52;
    }
    let completed = 0;
    for (let p = 0; p < n; p++) {
      if ((rate[p] as number) === 0) continue;
      const f = reached[p] as number;
      if (f >= axi.AXI_COMPLETION_FILL) {
        filled[p] = 1;
        fill[p] = 0;
        field[p] = 0;
        completed++;
      } else fill[p] = f;
    }
    if (completed === 0) throw new Error("no completion");
    time += step;
  }
  return { grid, readout, final, solves, check12Solves, check12Cells };
}

function shape(grid: any, st: any) {
  const s = J.meas.v4ShapeProfile(grid, st.filled, st.fill);
  return [s.halfLengthM, s.equatorRadiusM, s.hollowDepthM, s.axisHeightM, s.volumeM3];
}

const probe = JSON.parse(readFileSync(`${PROBE_DIR}/runs/sl-0p4.json`, "utf8"));
const base = grow(0.4e-6, UNMUTATED);
{
  const want4 = probe.states[0].shape;
  const want8 = probe.states[1].shape;
  const got4 = shape(base.grid, base.readout);
  const got8 = shape(base.grid, base.final);
  const w4 = [want4.L, want4.R0, want4.D, want4.H0, want4.V];
  const w8 = [want8.L, want8.R0, want8.D, want8.H0, want8.V];
  const same = got4.every((v, k) => v === w4[k]) && got8.every((v, k) => v === w8[k]) && base.solves === probe.solves;
  console.log(`engine copy, unmutated sl-0p4: solves ${base.solves} (probe ${probe.solves}); L, R0, D, H0, V at 4 s and 8 s ${same ? "equal the probe's bit for bit" : "DIFFER from the probe's"}`);
  for (const [name, st] of [["4 s", base.readout], ["8 s", base.final]] as Array<[string, any]>) {
    const a = outerAt(problemWith(base.grid, st.filled, st.solveFill, J.windowCells(0.4e-6, 0.4e-6), UNMUTATED), st.u);
    console.log(`   unmutated ${name}: check 3 with the copy's g from the solve's fills: measure ${a.measure.toExponential(3)}, balance ${a.balance.toExponential(3)}, holds ${a.holds}`);
  }
}
for (const [name, o] of [
  ["control 2, surface points without fills", { fills: false, noBarrier: false, convexStop: true }],
  ["control 3, no-barrier g", { fills: true, noBarrier: true, convexStop: true }],
  ["added control, walk that does not stop at convex edges", { fills: true, noBarrier: false, convexStop: false }],
] as Array<[string, Opts]>) {
  const r = grow(0.4e-6, o);
  const K = J.windowCells(0.4e-6, 0.4e-6);
  const parts: string[] = [];
  for (const [label, st] of [["4 s", r.readout], ["8 s", r.final]] as Array<[string, any]>) {
    const mutated = st.problem;
    const copy = problemWith(r.grid, st.filled, st.solveFill, K, UNMUTATED);
    let changed = 0;
    for (const p of copy.geometry.boundaryCells as Int32Array) if (copy.g[p] !== mutated.g[p]) changed++;
    const self = outerAt(mutated, st.u);
    const check3 = outerAt(copy, st.u);
    parts.push(`${label}: cells changed ${changed}, mutated solver's own test ${self.holds ? "holds" : "fails"} (${self.measure.toExponential(2)}), check 3 with the copy's g measure ${check3.measure.toExponential(3)} balance ${check3.balance.toExponential(3)} ${check3.holds ? "HOLDS" : "fails"}`);
  }
  const s8 = shape(r.grid, r.final);
  console.log(
    `${name} on jsl-0p4: grew to 8 s in ${r.solves} solves (8 s L ${(s8[0] * 1e6).toFixed(5)}, D ${(s8[2] * 1e6).toFixed(5)} um); check 12 disagreements at ${r.check12Solves} of ${r.solves} solves, ${r.check12Cells} cell-solves; ${parts.join("; ")}`,
  );
}

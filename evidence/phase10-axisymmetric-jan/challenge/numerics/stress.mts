// Challenge (numerics), scratch, not evidence. Stress of the draft's `slope` rule statement on the
// probe's own trajectories (janlib.mts's growRule, unchanged, imported read-only), sampled at 80
// uniform times in [4, 8) s, so every statistic is a time-weighted mean over 4 to 8 s.
//
//  A. A walk written from the draft's item 3 text (not from janlib.mts's walk), with each side's stop
//     reason, compared with janlib's windowPoints/lsqTilt on every facing cell of every sampled state.
//  B. What bounds each window: K steps, a convex edge, the axis/mirror plane or the grid's edge, and
//     the window's span in metres, by location (V4 rim top, the run at the axis, other basal, prism).
//  C. The facet-law cells (the solve's g < 0.1): how many have a one-point window (t = 0 exactly).
//  D. g from a published state's fills (advanced to the readout time) against the solve's g, which
//     the draft's item 3 holds through the step and the readout.
//  E. At the 4 s and 8 s published states: the outer test at the solve's field, with the solve's g and
//     with g recomputed from the published fills (what a check written "at each published state"
//     would compute).
// Usage: node stress.mts <h_um> [R_w_um]
import { pathToFileURL } from "node:url";

const PROBE = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/jan-protocol/probe/janlib.mts";
const J: any = await import(pathToFileURL(PROBE).href);
const axi = J.axi;

const hUm = Number(process.argv[2]);
const rwUm = Number(process.argv[3] ?? "0.4");
const h = hUm * 1e-6;
const rw = rwUm * 1e-6;
const K = J.windowCells(h, rw);
const samples: number[] = [];
for (let k = 0; k < 80; k++) samples.push(4 + 0.05 * k);
const began = performance.now();
const r: any = J.growRule({ rule: "slope", cellSizeM: h, rwM: rw, readoutTimesS: samples });
const grid = r.grid;
const { nr, nz, re, ze, rc, zc } = grid;
const n = nr * nz;
console.log(`slope h ${hUm} um, R_w ${rwUm} um, K ${K}: status ${r.status}, solves ${r.solves}, readouts ${r.readouts.length}, wall ${((performance.now() - began) / 1000).toFixed(1)} s`);

// ---------------------------------------------------------------------------------------------
// A. The walk from the draft's item 3 text.
type Stop = "K" | "convex" | "axis" | "grid";
function textWalk(filled: Uint8Array, fill: Float64Array, p: number, cls: number, centre: "grid" | "alt") {
  const i0 = p % nr;
  const j0 = (p - i0) / nr;
  const ice = (i: number, j: number) => i >= 0 && j >= 0 && i < nr && j < nz && filled[i + nr * j] === 1;
  const basal = cls === axi.TERRACE_BASAL_UP || cls === axi.TERRACE_BASAL_DOWN;
  // "Surface point of facing cell (i, j) with fill f: basal-up ze[j] + h f, basal-down ze[j+1] - h f,
  //  prism-out re[i] + h f, prism-in re[i+1] - h f, at the cell centre along the face."
  const height = (i: number, j: number) => {
    const f = fill[i + nr * j] as number;
    if (cls === axi.TERRACE_BASAL_UP) return (ze[j] as number) + h * f;
    if (cls === axi.TERRACE_BASAL_DOWN) return (ze[j + 1] as number) - h * f;
    if (cls === axi.TERRACE_PRISM_OUT) return (re[i] as number) + h * f;
    return (re[i + 1] as number) - h * f;
  };
  const along = (i: number, j: number) =>
    basal ? (centre === "grid" ? (rc[i] as number) : (re[i] as number) + 0.5 * h) : centre === "grid" ? (zc[j] as number) : (ze[j] as number) + 0.5 * h;
  const xs = [along(i0, j0)];
  const ys = [height(i0, j0)];
  const stops: Stop[] = [];
  const reach: number[] = [];
  for (const dir of [-1, 1]) {
    // "walk one column (basal) or row (prism) at a time, at most K steps toward the axis or mirror
    //  plane, then at most K away"
    let ci = i0;
    let cj = j0;
    let steps = 0;
    let stop: Stop | null = null;
    for (;;) {
      if (steps === K) {
        stop = "K";
        break;
      }
      let ni = ci;
      let nj = cj;
      if (basal) ni += dir;
      else nj += dir;
      if (ni < 0 || nj < 0) {
        stop = "axis";
        break;
      }
      if (ni >= nr || nj >= nz) {
        stop = "grid";
        break;
      }
      // "read the supporting layer's cell in the next column or row: below the current point for
      //  basal-up, above for basal-down, at smaller r for prism-out, at larger r for prism-in"
      let si = ni;
      let sj = nj;
      if (cls === axi.TERRACE_BASAL_UP) sj = cj - 1;
      else if (cls === axi.TERRACE_BASAL_DOWN) sj = cj + 1;
      else if (cls === axi.TERRACE_PRISM_OUT) si = ci - 1;
      else si = ci + 1;
      if (!ice(si, sj)) {
        stop = "convex";
        break;
      }
      // "the next point is the first empty cell reached by climbing from the current point's level
      //  (up, down, outward or inward by sense), the level cell itself when that is empty"
      let li = ni;
      let lj = nj;
      const di = cls === axi.TERRACE_PRISM_OUT ? 1 : cls === axi.TERRACE_PRISM_IN ? -1 : 0;
      const dj = cls === axi.TERRACE_BASAL_UP ? 1 : cls === axi.TERRACE_BASAL_DOWN ? -1 : 0;
      while (ice(li, lj)) {
        li += di;
        lj += dj;
      }
      if (li < 0 || lj < 0 || li >= nr || lj >= nz) {
        stop = li < 0 || lj < 0 ? "axis" : "grid";
        break;
      }
      xs.push(along(li, lj));
      ys.push(height(li, lj));
      ci = li;
      cj = lj;
      steps++;
    }
    stops.push(stop as Stop);
    reach.push(steps);
  }
  return { x: xs, y: ys, stops, reach };
}
// "t = |sxy/sxx| of the unweighted least-squares line through the points, in metres, with
//  coordinates relative to the cell's own point, points in the walk's order (own, toward, away) and
//  means taken first; t = 0 for one point. Then u = (x_s t)/a and g = u tanh(1/u)."
function textTilt(x: number[], y: number[]): number {
  const m = x.length;
  if (m < 2) return 0;
  const dx = x.map((v) => v - (x[0] as number));
  const dy = y.map((v) => v - (y[0] as number));
  let xm = 0;
  let ym = 0;
  for (let k = 0; k < m; k++) {
    xm += dx[k] as number;
    ym += dy[k] as number;
  }
  xm /= m;
  ym /= m;
  let sxx = 0;
  let sxy = 0;
  for (let k = 0; k < m; k++) {
    const ex = (dx[k] as number) - xm;
    sxx += ex * ex;
    sxy += ex * ((dy[k] as number) - ym);
  }
  return Math.abs(sxy / sxx);
}
function textG(t: number, basal: boolean): number {
  if (t === 0) return 0;
  const u = (1e-8 * t) / (basal ? 3.7e-10 : 3.9e-10);
  return u * Math.tanh(1 / u);
}

// ---------------------------------------------------------------------------------------------
const cat = (p: number, cls: number, rimCells: Set<number>, axisRun: Set<number>) =>
  rimCells.has(p) ? "rimTop" : axisRun.has(p) ? "axisRun" : cls === axi.TERRACE_BASAL_UP || cls === axi.TERRACE_BASAL_DOWN ? "basalOther" : cls === axi.TERRACE_PRISM_OUT ? "prismOut" : "prismIn";
const CATS = ["rimTop", "axisRun", "basalOther", "prismOut", "prismIn"];
const stat: any = {};
for (const c of [...CATS, "all"]) stat[c] = { cells: 0, onePoint: 0, bothK: 0, anyConvex: 0, axisStop: 0, span: 0, spanUnderRw: 0, facet: 0, facetOnePoint: 0, facetTiltZero: 0 };
let membershipDiff = 0;
let tiltDiffBits = 0;
let tiltDiffAlt = 0;
let gDiffBits = 0;
let compared = 0;
let pubDiff = 0;
let pubDiffBig = 0;
let pubCross = 0;
let pubMaxAbs = 0;
let samplesUsed = 0;
const facetPerSample: number[] = [];
for (const s of r.readouts) {
  samplesUsed++;
  const filled: Uint8Array = s.filled;
  const fillPub: Float64Array = s.fill;
  const view = s.view;
  const reg = axi.classifyTerraces(grid, filled);
  const rim = axi.rimTopRun(axi.topTerraceRuns(reg));
  const rimCells = new Set<number>();
  if (rim) for (let i = rim.first; i <= rim.last; i++) rimCells.add(i + nr * rim.line);
  const axisRun = new Set<number>();
  for (const run of reg.runs) if (run.kind === axi.TERRACE_BASAL_UP && run.first === 0) for (let i = run.first; i <= run.last; i++) axisRun.add(i + nr * run.line);
  // The solve's g and tilt are in view.g / view.tilt; membership depends on occupancy only, so it is
  // the solve's membership too. Heights at the solve are not published; A compares on the published
  // fills (any state does for comparing two codings).
  let facetHere = 0;
  for (let p = 0; p < n; p++) {
    const cls = view.cls[p] as number;
    if (!(cls >= 1 && cls <= 4)) continue;
    const basal = cls <= 2;
    const w = textWalk(filled, fillPub, p, cls, "grid");
    const wAlt = textWalk(filled, fillPub, p, cls, "alt");
    const pj = J.windowPoints(grid, filled, fillPub, p, cls, K);
    compared++;
    if (pj.x.length !== w.x.length || pj.x.some((v: number, k: number) => v !== w.x[k]) || pj.y.some((v: number, k: number) => v !== w.y[k])) membershipDiff++;
    const tJ = J.lsqTilt(pj);
    const tT = textTilt(w.x, w.y);
    if (tJ !== tT) tiltDiffBits++;
    if (textTilt(wAlt.x, wAlt.y) !== tT) tiltDiffAlt++;
    const gJ = J.gOfTilt(tJ, basal ? J.A_BASAL_M : J.A_PRISM_M);
    if (gJ !== textG(tT, basal)) gDiffBits++;
    // D. published-fill g against the solve's g.
    const gSolve = view.g[p] as number;
    if (gJ !== gSolve) {
      pubDiff++;
      const d = Math.abs(gJ - gSolve);
      if (d > 1e-9) pubDiffBig++;
      if (d > pubMaxAbs) pubMaxAbs = d;
      if (gJ < 0.1 !== gSolve < 0.1) pubCross++;
    }
    // B, C.
    const c = cat(p, cls, rimCells, axisRun);
    const span = Math.max(...w.x) - Math.min(...w.x);
    for (const key of [c, "all"]) {
      const st = stat[key];
      st.cells++;
      if (w.x.length === 1) st.onePoint++;
      if (w.stops[0] === "K" && w.stops[1] === "K") st.bothK++;
      if (w.stops.includes("convex")) st.anyConvex++;
      if (w.stops.includes("axis")) st.axisStop++;
      st.span += span;
      if (span < rw - 1e-12) st.spanUnderRw++;
      if (gSolve < 0.1) {
        st.facet++;
        if (w.x.length === 1) st.facetOnePoint++;
        if ((view.tilt[p] as number) === 0) st.facetTiltZero++;
      }
    }
    if (gSolve < 0.1) facetHere++;
  }
  facetPerSample.push(facetHere);
}
console.log(`A. walk from item 3's text vs janlib: ${compared} (cell, state) pairs over ${samplesUsed} states; membership or heights differ ${membershipDiff}; t differs bitwise ${tiltDiffBits}; g differs bitwise ${gDiffBits}; with centres re[i] + h/2 in place of grid.rc, t differs bitwise on ${tiltDiffAlt}`);
const pct = (a: number, b: number) => (b === 0 ? "-" : `${((100 * a) / b).toFixed(1)}%`);
console.log(`B. what bounds the window (time-weighted over 4-8 s, all facing cells and by location); 2 R_w = ${(2 * rwUm).toFixed(2)} um`);
for (const c of [...CATS, "all"]) {
  const st = stat[c];
  if (st.cells === 0) continue;
  console.log(
    `   ${c.padEnd(10)} cells/state ${(st.cells / samplesUsed).toFixed(2)}; one point ${pct(st.onePoint, st.cells)}; both sides reach K ${pct(st.bothK, st.cells)}; a convex edge stops a side ${pct(st.anyConvex, st.cells)}; axis/mirror stops a side ${pct(st.axisStop, st.cells)}; ` +
      `mean span ${((st.span / st.cells) * 1e6).toFixed(3)} um, span under R_w ${pct(st.spanUnderRw, st.cells)}`,
  );
}
console.log(`C. facet-law cells (the solve's g < 0.1): ${(stat.all.facet / samplesUsed).toFixed(3)} per state of ${(stat.all.cells / samplesUsed).toFixed(2)} facing (${pct(stat.all.facet, stat.all.cells)}); one-point window ${pct(stat.all.facetOnePoint, stat.all.facet)}; solve's t exactly 0 ${pct(stat.all.facetTiltZero, stat.all.facet)}; sampled states with no facet-law cell ${facetPerSample.filter((x) => x === 0).length} of ${samplesUsed}`);
for (const c of CATS) {
  const st = stat[c];
  if (st.facet === 0) continue;
  console.log(`   ${c.padEnd(10)} facet-law ${(st.facet / samplesUsed).toFixed(3)} per state (${pct(st.facet, st.cells)} of its cells); one-point ${pct(st.facetOnePoint, st.facet)}; t = 0 ${pct(st.facetTiltZero, st.facet)}`);
}
console.log(`D. g from the published (advanced) fills vs the solve's g: differ on ${pubDiff} of ${compared} (cell, state) pairs (${pct(pubDiff, compared)}); by more than 1e-9 on ${pubDiffBig}; largest |difference| ${pubMaxAbs.toExponential(3)}; cross g = 0.1 on ${pubCross}`);

// ---------------------------------------------------------------------------------------------
// E. The outer test at the 4 s and 8 s published states.
const physics = axi.axiPhysics({ tempC: -5, pressurePa: 101325, sigmaInfinity: 0.01 });
const LABEL = { kind: "jan-slope-probe" };
const at4 = r.readouts.find((s: any) => s.timeS === 4);
for (const [name, st] of [["4 s", at4], ["8 s", r.final]] as Array<[string, any]>) {
  const pub = J.slopeProblem(grid, st.filled, st.fill, physics, K);
  const solveProblem = { ...pub, g: Float64Array.from(st.view.g) };
  let cellsDiffer = 0;
  for (const p of pub.geometry.boundaryCells as Int32Array) if (pub.law[p] !== 0 && pub.g[p] !== solveProblem.g[p]) cellsDiffer++;
  const solved = J.solveSlope(solveProblem, new Float64Array(n));
  const u = solved.u;
  const measure = (problem: any) => {
    const closure = J.slopeClosure(problem, u);
    const picard = axi.operatorFromCrystal(problem.geometry, LABEL, closure.conductance, null);
    const m = axi.residualMeasures(picard, u);
    return { m, holds: axi.outerTestHolds(m), uptake: axi.matrixUptake(picard, u) };
  };
  const a = measure(solveProblem);
  const b = measure(pub);
  console.log(
    `E. ${name}: facing cells whose g differs ${cellsDiffer}; solve with the solve's g converged ${solved.converged} in ${solved.newtonSteps} steps; ` +
      `outer test with the solve's g: measure ${a.m.relativeScaledResidual.toExponential(3)}, balance ${a.m.balance.toExponential(3)}, holds ${a.holds}; ` +
      `with g from the published fills: measure ${b.m.relativeScaledResidual.toExponential(3)}, balance ${b.m.balance.toExponential(3)}, holds ${b.holds}; uptake ratio - 1 = ${(b.uptake / a.uptake - 1).toExponential(3)}`,
  );
}

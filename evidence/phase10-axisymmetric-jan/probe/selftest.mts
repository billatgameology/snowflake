// SCRATCH self-test of the January design probe (not evidence). Usage: node selftest.mts
//  1. The engine copy (janlib growRule, rule top-terrace) against solver-axi's growToTime on the
//     registered top-terrace arm at 0.4 and 0.2 um: every event's time, step and completed cells, the
//     4 s and 8 s fills and occupancies, bit for bit; and V4's committed v4t measures (table.json) at
//     4 s and 8 s, bit for bit.
//  2. g(t) at the design note's quoted points.
//  3. The tilt estimator on hand-built shapes (flat, fill tilt, centred one-cell step, mesa with
//     convex edges, rising-step crossing, axis truncation, prism-out, basal-down).
//  4. The slope closure: g = 0 against solver-axi's surfaceValue over a grid of inputs; g = 1 on the
//     start body against the constant arm at alphaHK 1; the Jacobian coefficient against a
//     difference quotient of the cell uptake.
import { readFileSync } from "node:fs";
import {
  axi,
  meas,
  growRule,
  makeCase,
  windowPoints,
  lsqTilt,
  gOfTilt,
  slopeSurfaceValue,
  slopeCoefficient,
  slopeCoefficientLiteral,
  slopeDerivative,
  slopeProblem,
  solveSlope,
  windowCells,
  A_BASAL_M,
  A_PRISM_M,
  XS_M,
  CASE,
  UM,
} from "./janlib.mts";

let failures = 0;
const ok = (cond: boolean, label: string, detail = "") => {
  if (!cond) failures++;
  console.log(`${cond ? "PASS" : "FAIL"} ${label}${detail ? `: ${detail}` : ""}`);
};
const sameArray = (a: ArrayLike<number>, b: ArrayLike<number>) => {
  if (a.length !== b.length) return -1;
  let d = 0;
  for (let k = 0; k < a.length; k++) if (!Object.is(a[k], b[k])) d++;
  return d;
};

// ---------------------------------------------------------------------------------------------
// 1. Engine copy against growToTime and against V4's committed rows.
const WT = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const table = JSON.parse(readFileSync(`${WT}/evidence/phase10-axisymmetric-v4/table.json`, "utf8"));
const conditions = { tempC: CASE.tempC, pressurePa: CASE.pressurePa, sigmaInfinity: CASE.sigmaInf };
for (const [hUm, tag] of [
  [0.4, "0p4"],
  [0.2, "0p2"],
] as Array<[number, string]>) {
  const mine: any = growRule({ rule: "top-terrace", cellSizeM: hUm * UM, keepEvents: true });
  const { grid, filled } = makeCase(hUm * UM);
  const ref: any = axi.growToTime({ grid, filled, arm: { kind: "top-terrace", set: "M1" }, conditions, outer: { side: "monopole", top: "monopole" }, endTimeS: 8, readoutTimesS: [4] });
  let eventDiff = 0;
  if (mine.events.length !== ref.events.length) eventDiff = -1;
  else {
    for (let k = 0; k < ref.events.length; k++) {
      const a = mine.events[k];
      const b = ref.events[k];
      const bCells = b.completed.map(([i, j]: [number, number]) => i + grid.nr * j);
      if (!Object.is(a.timeS, b.timeS) || !Object.is(a.stepS, b.stepS) || JSON.stringify(a.completed) !== JSON.stringify(bCells)) eventDiff++;
    }
  }
  ok(eventDiff === 0, `engine copy = growToTime, top-terrace ${hUm} um, events`, `${mine.events.length} vs ${ref.events.length} events, ${eventDiff} differing`);
  ok(sameArray(mine.final.fill, ref.final.fill) === 0 && sameArray(mine.final.filled, ref.final.filled) === 0, `engine copy = growToTime, ${hUm} um, 8 s fills and occupancy`);
  ok(sameArray(mine.readouts[0].fill, ref.readouts[0].fill) === 0 && sameArray(mine.readouts[0].filled, ref.readouts[0].filled) === 0, `engine copy = growToTime, ${hUm} um, 4 s fills and occupancy`);
  const row = table.rows.find((x: any) => x.id === `v4t-${tag}`);
  for (const [k, st] of [
    [0, mine.readouts[0]],
    [1, mine.final],
  ] as Array<[number, any]>) {
    const shape = meas.v4ShapeProfile(grid, st.filled, st.fill);
    const committed = row.states[k].shape;
    const keys = ["halfLengthM", "equatorRadiusM", "hollowDepthM", "axisHeightM", "volumeM3", "maxRadiusM"];
    const diffs = keys.filter((key) => !Object.is(shape[key], committed[key]));
    ok(diffs.length === 0, `engine copy = committed v4t-${tag} at ${row.states[k].timeS} s (L, R0, D, H0, V, Rmax)`, diffs.join(", "));
  }
}

// ---------------------------------------------------------------------------------------------
// 2. g(t).
const close = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;
ok(gOfTilt(0, A_BASAL_M) === 0, "g(0) = 0");
ok(close(gOfTilt(0.019, A_BASAL_M), 0.4930, 5e-4), "g(0.019) basal about 0.5 (design note)", gOfTilt(0.019, A_BASAL_M).toFixed(6));
ok(close(gOfTilt(A_BASAL_M / XS_M, A_BASAL_M), Math.tanh(1), 1e-15), "g(a/x_s) = tanh 1", gOfTilt(A_BASAL_M / XS_M, A_BASAL_M).toFixed(6));
{
  const u = XS_M / A_BASAL_M;
  ok(close(gOfTilt(1, A_BASAL_M), 1 - 1 / (3 * u * u), 1e-6) && gOfTilt(1, A_BASAL_M) < 1, "g(1) = 1 - 1/(3 u^2) to 1e-6, u = x_s/a", String(gOfTilt(1, A_BASAL_M)));
}
ok(gOfTilt(0.1, A_PRISM_M) < gOfTilt(0.1, A_BASAL_M), "prism a larger -> smaller g at one tilt");

// ---------------------------------------------------------------------------------------------
// 3. Tilt estimator on hand-built shapes, on V4's 0.05 um grid (K = 8 at R_w 0.4 um).
{
  const h = 0.05 * UM;
  const { grid } = makeCase(h);
  const { nr } = grid;
  const K = windowCells(h, 0.4 * UM);
  ok(K === 8 && windowCells(0.1 * UM, 0.4 * UM) === 4 && windowCells(0.2 * UM, 0.4 * UM) === 2 && windowCells(0.4 * UM, 0.4 * UM) === 1, "K = floor(R_w/h): 8, 4, 2, 1 at 0.05 to 0.4 um", String(K));
  const blank = () => new Uint8Array(grid.nr * grid.nz);
  const fillNone = () => new Float64Array(grid.nr * grid.nz);
  const set = (f: Uint8Array, i0: number, i1: number, j0: number, j1: number) => {
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f[i + nr * j] = 1;
  };
  const tiltAt = (f: Uint8Array, fl: Float64Array, i: number, j: number, k = K) => {
    const cls = axi.terraceCellClasses(grid, f);
    const p = i + nr * j;
    const pts = windowPoints(grid, f, fl, p, cls[p], k);
    return { t: lsqTilt(pts), n: pts.x.length, cls: cls[p], pts };
  };
  // Flat end face: cylinder 40 x 80 cells; basal-up cells on row 80.
  const cyl = blank();
  set(cyl, 0, 39, 0, 79);
  let maxT = 0;
  for (let i = 0; i < 40; i++) maxT = Math.max(maxT, tiltAt(cyl, fillNone(), i, 80).t);
  ok(maxT === 0, "flat end face, no fills: t = 0 on every basal-up cell");
  const corner = tiltAt(cyl, fillNone(), 39, 80);
  ok(corner.n === 9, "end-face corner cell: window stops at the convex edge (9 points, i 31..39)", `${corner.n} points`);
  const axisCell = tiltAt(cyl, fillNone(), 0, 80);
  ok(axisCell.n === 9, "axis cell: window truncated at the axis (9 points, i 0..8)", `${axisCell.n} points`);
  // Fill tilt: f = 0.02 i on the end face -> slope 0.02 h / h = 0.02.
  const fl = fillNone();
  for (let i = 0; i < 40; i++) fl[i + nr * 80] = 0.02 * i;
  const ft = tiltAt(cyl, fl, 20, 80);
  ok(close(ft.t, 0.02, 1e-12), "fill-corrected tilt: f = 0.02 i gives t = 0.02", ft.t.toExponential(6));
  // Centred one-cell step: columns 0..20 at height 80, columns 21..39 at 81 (cell i = 20 sits below the step).
  const step = blank();
  set(step, 0, 39, 0, 79);
  set(step, 21, 39, 80, 80);
  ok(axi.terraceCellClasses(grid, step)[20 + nr * 80] === axi.TERRACE_KINK, "the cell at the foot of the riser is a kink (coefficient one, no tilt needed)");
  const below = tiltAt(step, fillNone(), 19, 80); // one cell back from the riser
  const centred = (() => {
    // A centred window: x = -8..8, y = 0 for x <= 0, 1 for x >= 1: slope 36/17/24 = 0.0882353 cells per cell.
    return 36 / 17 / 24;
  })();
  // The design note's "centred one-cell step": evaluate the window of the basal-up cell i = 20 - 0 on the
  // lower terrace... the foot is a kink; take the upper-terrace cell next to the riser looking down:
  const upper = tiltAt(step, fillNone(), 21, 81);
  ok(upper.n === 1 + 8, "upper-terrace cell next to a down-step: window stops at the down-step (convex), uphill side only", `${upper.n} points`);
  ok(below.n === 17, "lower-terrace cell: window crosses the rising step (17 points)", `${below.n} points`);
  const expectBelow = (() => {
    const x: number[] = [];
    const y: number[] = [];
    for (let d = -8; d <= 8; d++) {
      x.push(d);
      y.push(19 + d >= 21 ? 1 : 0);
    }
    return lsqTilt({ x, y });
  })();
  ok(close(below.t, expectBelow, 1e-12), "lower-terrace cell: t = least squares of the step profile", `${below.t.toFixed(6)} vs ${expectBelow.toFixed(6)}`);
  console.log(`  centred one-cell step (K 8): t ${centred.toFixed(6)}, g ${gOfTilt(centred, A_BASAL_M).toFixed(4)} (design note: at least 0.94); off-centre by one cell: t ${below.t.toFixed(6)}, g ${gOfTilt(below.t, A_BASAL_M).toFixed(4)}`);
  // Mesa (a rim top 4 cells wide on a hollow): columns 0..29 at 80, 30..33 at 84, 34..39 at 80; cells on the mesa top see only the mesa.
  const mesa = blank();
  set(mesa, 0, 39, 0, 79);
  set(mesa, 30, 33, 80, 83);
  const m = tiltAt(mesa, fillNone(), 31, 84);
  ok(m.n === 4 && m.t === 0, "mesa top: window = the mesa (4 points), t = 0", `${m.n} points, t ${m.t}`);
  // Prism-out side face with a fill gradient along z: f = 0.01 j on rows 0..79 at column 40 -> t = 0.01.
  const pf = fillNone();
  for (let j = 0; j < 80; j++) pf[40 + nr * j] = 0.01 * j;
  const pr = tiltAt(cyl, pf, 40, 40);
  ok(pr.cls === axi.TERRACE_PRISM_OUT && close(pr.t, 0.01, 1e-12) && pr.n === 17, "prism-out side face: fill gradient 0.01 per row gives t = 0.01 over 17 points", `${pr.n} points, t ${pr.t}`);
  const prMirror = tiltAt(cyl, pf, 40, 0);
  ok(prMirror.n === 9, "prism-out cell at the mirror plane: window truncated there (9 points)", `${prMirror.n}`);
  const prTop = tiltAt(cyl, pf, 40, 79);
  ok(prTop.n === 9, "prism-out cell at the top corner: window stops at the convex edge (9 points)", `${prTop.n}`);
  // Basal-down: an overhang slab at rows 90..91 over columns 10..30, vapor below it at row 89.
  const ov = blank();
  set(ov, 0, 39, 0, 79);
  set(ov, 10, 30, 90, 91);
  const bd = tiltAt(ov, fillNone(), 20, 89);
  ok(bd.cls === axi.TERRACE_BASAL_DOWN && bd.n === 17 && bd.t === 0, "basal-down underside: flat, 17 points, t = 0", `${bd.n} points, t ${bd.t}`);
  const bdEdge = tiltAt(ov, fillNone(), 10, 89);
  ok(bdEdge.n === 9, "basal-down cell at the overhang's end: window stops at the convex edge (9 points)", `${bdEdge.n}`);
}

// ---------------------------------------------------------------------------------------------
// 4. Slope closure.
{
  const { grid, filled } = makeCase(0.1 * UM);
  const physics = axi.axiPhysics(conditions);
  const laws = axi.topTerraceLaws({ kind: "top-terrace", set: "M1" }, CASE.tempC);
  const X0 = physics.kineticLengthM;
  const hw = 0.05 * UM;
  let sDiffer = 0;
  let coefDiffer = 0;
  let worstDeriv = 0;
  let worstLiteral = 0;
  let literalZero = 0;
  let count = 0;
  for (const lw of [laws.basal, laws.prism]) {
    for (let a = 1; a <= 40; a++) {
      const sigmaP = 0.0001 * a; // 0.01% to 0.4% (cell values)
      for (const F of [1, 1.05, 1.2, Math.SQRT2]) {
        const s0 = axi.surfaceValue(lw, sigmaP, F, hw, X0);
        const s1 = slopeSurfaceValue(lw, 0, sigmaP, F, hw, X0);
        if (!Object.is(s0, s1)) sDiffer++;
        const a0 = axi.facetCoefficient(lw, s0);
        if (!Object.is(slopeCoefficient(lw, 0, s0), a0)) coefDiffer++;
        worstDeriv = Math.max(worstDeriv, Math.abs(slopeDerivative(lw, 0, s0) - axi.jacobianCoefficient(lw, s0)) / axi.jacobianCoefficient(lw, s0));
        const lit = slopeCoefficientLiteral(lw, 0, s0);
        if (lit === 0) literalZero++;
        worstLiteral = Math.max(worstLiteral, Math.abs(lit - a0) / a0);
        count++;
      }
    }
  }
  ok(sDiffer === 0 && coefDiffer === 0 && worstDeriv < 1e-14, `g = 0: slope closure = solver-axi's facet closure over ${count} inputs (s and coefficient bit for bit)`, `s differing ${sDiffer}, coefficient differing ${coefDiffer}, derivative ${worstDeriv.toExponential(2)} relative`);
  console.log(`  the note's literal order 1 - (1 - a)(1 - g) at g = 0 on the same inputs: worst relative error of the coefficient ${worstLiteral.toExponential(3)}, ${literalZero} of ${count} rounded to exactly 0 (a under 1.1e-16)`);
  // g = 1: coefficient exactly one, derivative exactly one.
  ok(slopeCoefficient(laws.basal, 1, 0.001) === 1 && slopeDerivative(laws.basal, 1, 0.001) === 1, "g = 1: coefficient and Jacobian coefficient exactly 1");
  // Jacobian against a difference quotient of the one-face uptake q(sigma) = (sigma - s(sigma)) / (h/2), g = 0.6.
  let worstJ = 0;
  for (const lw of [laws.basal, laws.prism]) {
    for (const sigmaP of [0.0008, 0.0015, 0.003]) {
      const F = 1.1;
      const g = 0.6;
      const q = (sg: number) => (sg - slopeSurfaceValue(lw, g, sg, F, hw, X0)) / hw;
      const d = 1e-9;
      const fd = (q(sigmaP + d) - q(sigmaP - d)) / (2 * d);
      const s = slopeSurfaceValue(lw, g, sigmaP, F, hw, X0);
      const phi = slopeDerivative(lw, g, s);
      const analytic = 1 / (hw + (F * X0) / phi); // dq/dsigma per unit D A
      worstJ = Math.max(worstJ, Math.abs(fd - analytic) / analytic);
    }
  }
  ok(worstJ < 1e-5, "Jacobian coefficient matches a centred difference of the face uptake (g 0.6)", worstJ.toExponential(2));
  // g = 1 on the start body: the solve equals the constant arm at alphaHK 1.
  const fill0 = new Float64Array(grid.nr * grid.nz);
  const prob = slopeProblem(grid, filled, fill0, physics, 4, { g: 1 });
  // kink/concave cells are already coefficient one; facing cells now c = 1 exactly.
  const res: any = solveSlope(prob, new Float64Array(grid.nr * grid.nz));
  const op = axi.assembleOperator(grid, filled, physics, { kind: "constant", alphaHK: 1 }, { side: "monopole", top: "monopole" }, CASE.sigmaInf);
  const lin: any = axi.solvePcg(op, new Float64Array(op.n));
  const up = axi.matrixUptake(res.operator, res.u);
  const upLin = axi.matrixUptake(op, lin.u);
  let gEq = 0;
  for (let p = 0; p < op.n; p++) if (!Object.is(op.crystalG[p], res.operator.crystalG[p])) gEq++;
  ok(res.converged && Math.abs(up / upLin - 1) < 1e-9 && gEq === 0, "g = 1 on the start body: conductances equal the constant arm's at alphaHK 1 bit for bit, uptake within 1e-9", `uptake ratio - 1 = ${(up / upLin - 1).toExponential(2)}, Newton steps ${res.newtonSteps}, conductance differences ${gEq}`);
  // The start body under slope proper: every facing cell flat with zero fills -> g = 0, the facet laws with window F.
  const prob0 = slopeProblem(grid, filled, fill0, physics, 4);
  let gMax = 0;
  for (const p of prob0.geometry.boundaryCells as Int32Array) if (prob0.law[p] !== 0) gMax = Math.max(gMax, prob0.g[p]);
  ok(gMax === 0, "start body under slope: every facing cell has t = 0 and g = 0", String(gMax));
}

console.log(failures === 0 ? "ALL PASS" : `${failures} FAILED`);
process.exitCode = failures === 0 ? 0 : 1;

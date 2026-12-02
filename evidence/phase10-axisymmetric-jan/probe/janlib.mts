// SCRATCH design probe for January's question (WP4, Phase 10 program plan, "January design note
// (2026-12-01, before any January code)"): which lattice rule for stepped surfaces converges in
// solver-axi. Not evidence, not registered, no repository file edited. solver-axi, core (through
// solver-axi) and the harness's pure measures module are imported read-only from the task worktree
// through file:// URLs, as the V4 probe did (evidence/phase10-axisymmetric-v4/probe/v4lib.mts).
// Numerics and development evidence only: no physical claim, no validation claim.
//
// Case (V4's, unchanged): cylinder r 2 um, half-length 4 um, -5 C, 101325 Pa, sigma_inf 0.01, M1,
// uniform core 6.4 x 10.4 um, monopole on both outer faces at 1,200 um, to 8 s with a 4 s readout.
//
// Readings (mine; the design note leaves them to the protocol's "text to pin"):
//
// Shared by both candidates
//  R1 Classes are V4's, from solver-axi's terraceCellClasses unchanged: boundary cell = empty cell
//     with a filled face neighbour (axis and mirror plane are not faces); exactly one filled face
//     neighbour in z = basal-facing (up: ice below; down: ice above); exactly one in r =
//     prism-facing (out: ice at smaller r; in: ice at larger r); filled neighbours in r and z =
//     kink; two along one direction only = concave.
//  R2 Stepping, Newton tests and limits, end time and readout are V4's exactly: the engine below is a
//     line-for-line copy of solver-axi growth.ts's stepGrowth in its end-time mode (completion at
//     f >= 1 - 1e-12 with credit, ulp shortening, reclassify and re-solve warm, the cut at 8 s, the
//     4 s readout on a copy); Newton is V1b's (outer 1e-11 with flux balance 1e-9, inner targets
//     max(1e-12, 1e-3 m) and max(1e-9, 1e-3 bal) U, full steps, 50 steps, 20,000 inner iterations,
//     enclosed-vapor refusal). selftest.mts checks the copy bit for bit against growToTime.
//  R3 A boundary cell with zero crystal conductance stops the run with an error, as V4 does for the
//     top-terrace arm (never met).
//
// all-top (candidate 1)
//  R4 Control 1's classifier (solver-axi/test/negative-controls.test.ts:70-76): V4's runs with every
//     run's top flag set true, laws from terrace.ts's terraceLaws, F from terraceAreaFactors, solved
//     by solver-axi's own solveTopTerrace. So every basal- or prism-facing cell takes core's M1 law
//     for its facing (basal law on basal-facing, prism law on prism-facing cells) with F = 1; kink
//     and concave cells take coefficient one with the window F. Basal-down and prism-in cells take
//     their facet's law like the up/out senses (runs carry the sense; the law depends on facing only).
//
// slope (candidate 2)
//  R5 Law per class: basal-facing (up or down) cells take
//       alphaHK = 1 - (1 - alphaHK(basal, T, s, M1)) (1 - g),
//     prism-facing (out or in) cells the same with the prism law; kink and concave cells take
//     coefficient one. Evaluated as g + (1 - g) a, equal in exact arithmetic to the note's form and
//     to [P15]'s C(a, g) = a + g - a g, exact at g = 0 (a) and at g = 1 (one), with no cancellation.
//     The literal 1 - (1 - a)(1 - g) rounds any a under 1.1e-16 to a zero coefficient when g = 0
//     (a flat window), which R3 would turn into a stopped run; selftest.log shows the difference.
//  R6 F: the solver's window area factor (assembleCrystalGeometry's) on every boundary cell, never
//     reset to one ("with the window F, as in v4u").
//  R7 g(t) = (x_s t / a) tanh(a / (x_s t)), g(0) = 0; x_s = 10 nm on both facets; a = 0.37 nm on
//     basal-facing cells, 0.39 nm on prism-facing cells. g is computed from the cell's own facing.
//  R8 Where g is evaluated: once per event, from the occupancy and fills at that event's solve (the
//     start of the step), before the field solve; held fixed through the Newton solve and the whole
//     step ("g holds within each event step"). g does not depend on the field.
//  R9 Fill-corrected surface point of a cell (V4 item 5's H_i and R_j corrections, applied at the
//     cell): basal-up cell (i, j): z = ze[j] + h f; basal-down: z = ze[j+1] - h f; prism-out:
//     r = re[i] + h f; prism-in: r = re[i+1] - h f; f the cell's own fill.
//  R10 Window membership, a walk along the face: from the cell, step one column (basal) or one row
//     (prism) at a time in each direction, at most K = floor(R_w / h + 1e-9) steps each way (cell
//     centres within R_w of the cell's centre along the face). At each step, look at the supporting
//     layer's cell in the next column/row (the cell the current point's ice sits on, one step along:
//     V4 item 2 clause 4's "cell diagonally beyond"):
//       - empty: a CONVEX EDGE (V4's "outside edge": the supporting layer ends, the surface turns
//         down) -> the walk stops, that column/row and everything beyond is excluded;
//       - filled, and the cell level with the current point empty: the surface continues flat ->
//         that cell is the next point;
//       - filled, and the level cell filled too: a rising step (V4's "step", concave at its foot) ->
//         climb (basal-up: up; basal-down: down; prism-out: outward; prism-in: inward) to the first
//         empty cell; that cell is the next point (a tall riser makes a large tilt, by design).
//     The walk also stops at the axis (basal; no mirrored points), the mirror plane (prism; no
//     mirrored points) and the grid's edge. Every point reached counts, whatever its class (kink and
//     concave cells included), with its fill-corrected height by R9 in the start cell's sense.
//     Consequence: windows cross rising steps in both directions but stop at every down-step, so on a
//     staircase they reach uphill only, and a terrace bounded by down-steps on both sides (a mesa,
//     e.g. the rim top) sees only itself.
//  R11 Tilt t = |slope| of the unweighted least-squares line height = c0 + slope x through the window's
//     points, x the cell centre along the face (r for basal, z for prism), in metres; t = 0 when the
//     window holds fewer than two points.
//  R12 Basal-down and prism-in cells: the same walk mirrored in z (basal-down: support is the row
//     above, climbing goes down) or in r (prism-in: support is the column at larger r, climbing goes
//     inward), heights by R9, a = 0.37 / 0.39 nm by facing.
//  R13 Closure: V1b item 2's closure with the cell's composite coefficient c(s) = 1 - (1 - a(s))(1 - g):
//     s_P solves (sigma_P - s)/(h/2) = c(s) s / (F X0) on [0, sigma_P] by bisection to adjacent doubles,
//     keeping the end with the smaller residual (surfaceValue's algorithm, coefficient swapped); s_P = 0
//     when sigma_P <= 0. Jacobian coefficient phi'(s) = c(s) + (1 - g) a(s) sigma0 / s (the derivative
//     of s c(s) under M1's A exp(-sigma0/s)), = c(s) where a(s) = 0. One coefficient per cell, shared
//     by its crystal faces; kink and concave cells use solver-axi's cellClosure(null, ...) (linear).
//  R14 Convexity: s c(s) = g s + (1 - g) s a(s) is convex nondecreasing for fixed g, so each cell's
//     uptake stays V1b's convex nondecreasing closure and V4 item 3's argument should carry.
//
// Readings measured (none decides anything here):
//  - V4 item 5's measures via the harness's own measures.ts (v4ShapeProfile, v4CoreMargin,
//    v4RimTopWindow, V4LawSwitchCounter), so they are V4's yardstick exactly.
//  - Rim top: V4's definition on V4's registered classification (classifyTerraces, unmodified), as
//    V4 read it for v4u and v4k; width time-weighted over 4 to 8 s.
//  - Stepped cells: basal- or prism-facing cells in runs that V4's registered classifier does not
//    call top terraces (a step at an end); the cells where all-top and top-terrace differ.
//  - Law switches three ways: V4's (registered classification, as the V4 table counts them for every
//    arm), the candidate's own class law (facing vs kink/concave), and for slope g crossing 0.1.
//  - slope: facet-law cells = facing cells with g < 0.1; g histogram by facing.

const WT = "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
export const axi: any = await import(`${WT}/solver-axi/src/index.ts`);
export const meas: any = await import(`${WT}/verification/axisymmetric/measures.ts`);

export const UM = 1e-6;
export const XS_M = 10e-9;
export const A_BASAL_M = 0.37e-9;
export const A_PRISM_M = 0.39e-9;
export const G_FACET = 0.1;
export const G_BINS = [0, 0.01, 0.1, 0.5, 0.9, 0.99]; // lower edges; last bin [0.99, 1]

export const CASE = {
  tempC: -5,
  pressurePa: 101325,
  sigmaInf: 0.01,
  radiusM: 2e-6,
  halfLengthM: 4e-6,
  coreRM: 6.4e-6,
  coreZM: 10.4e-6,
  extentM: 1.2e-3,
  endTimeS: 8,
  readoutS: 4,
};
const OUTER = { side: "monopole", top: "monopole" };
const TT_ARM = { kind: "top-terrace", set: "M1" };
const SLOPE_LABEL = { kind: "jan-slope-probe" };

export type RuleName = "top-terrace" | "all-top" | "slope";

// ---------------------------------------------------------------------------------------------
// Case.

export function makeCase(cellSizeM: number) {
  const h = cellSizeM;
  const coreCellsR = Math.round(CASE.coreRM / h);
  const coreCellsZ = Math.round(CASE.coreZM / h);
  if (Math.abs(coreCellsR * h - CASE.coreRM) > 1e-9 * CASE.coreRM || Math.abs(coreCellsZ * h - CASE.coreZM) > 1e-9 * CASE.coreZM) {
    throw new Error("core extents must be whole cells");
  }
  const grid = axi.makeAxiGrid({ cellSizeM: h, coreCellsR, coreCellsZ, extentRM: CASE.extentM, extentZM: CASE.extentM });
  const rCells = Math.round(CASE.radiusM / h);
  const zCells = Math.round(CASE.halfLengthM / h);
  const filled = axi.fillByCentre(grid, (rc: number, zc: number) => rc < rCells && zc < zCells) as Uint8Array;
  return { grid, filled };
}

// ---------------------------------------------------------------------------------------------
// all-top: control 1's classifier (every run a top terrace).

export function allTopClassification(grid: any, filled: Uint8Array) {
  const result = axi.classifyTerraces(grid, filled);
  const runs = result.runs.map((run: any) => ({ ...run, top: true }));
  return { ...result, runs, ...axi.terraceLaws(grid, result.cellClass, runs) };
}

/** newton.ts's topTerraceProblem with control 1's classification in place of the registered one. */
export function allTopProblem(grid: any, filled: Uint8Array, physics: any) {
  const geometry = axi.assembleCrystalGeometry(grid, filled, physics, OUTER, CASE.sigmaInf);
  const classification = allTopClassification(grid, filled);
  const areaFactor = axi.terraceAreaFactors(classification, geometry.base.areaFactor);
  return {
    geometry: { ...geometry, base: { ...geometry.base, areaFactor } },
    windowAreaFactor: geometry.base.areaFactor,
    physics,
    arm: TT_ARM,
    laws: axi.topTerraceLaws(TT_ARM, CASE.tempC),
    classification,
  };
}

// ---------------------------------------------------------------------------------------------
// slope: the tilt estimator (R9-R12) and g (R7).

export function gOfTilt(t: number, a: number): number {
  if (!(t > 0)) return 0;
  const u = (XS_M * t) / a;
  return u * Math.tanh(1 / u);
}

export interface WindowPoints {
  x: number[];
  y: number[];
}

/** The fill-corrected surface points of a facing cell's window (R9, R10, R12). */
export function windowPoints(grid: any, filled: Uint8Array, fill: Float64Array, p: number, cls: number, K: number): WindowPoints {
  const { nr, nz, re, ze } = grid;
  const h = grid.cellSizeM as number;
  const i0 = p % nr;
  const j0 = (p - i0) / nr;
  const x: number[] = [];
  const y: number[] = [];
  const ice = (i: number, j: number): boolean => i >= 0 && j >= 0 && i < nr && j < nz && filled[i + nr * j] === 1;
  const rc = (i: number) => 0.5 * ((re[i] as number) + (re[i + 1] as number));
  const zc = (j: number) => 0.5 * ((ze[j] as number) + (ze[j + 1] as number));
  const f = (i: number, j: number) => fill[i + nr * j] as number;
  if (cls === axi.TERRACE_BASAL_UP || cls === axi.TERRACE_BASAL_DOWN) {
    const up = cls === axi.TERRACE_BASAL_UP;
    const height = (i: number, j: number) => (up ? (ze[j] as number) + h * f(i, j) : (ze[j + 1] as number) - h * f(i, j));
    x.push(rc(i0));
    y.push(height(i0, j0));
    for (const d of [-1, 1]) {
      let ic = i0;
      let jc = j0;
      for (let k = 1; k <= K; k++) {
        const inext = ic + d;
        if (inext < 0 || inext >= nr) break; // axis (no mirrored points) or grid edge
        const support = up ? jc - 1 : jc + 1;
        if (!ice(inext, support)) break; // convex edge: the supporting layer ends
        let jn = jc;
        if (up) {
          while (jn < nz && ice(inext, jn)) jn++;
          if (jn >= nz) break;
        } else {
          while (jn >= 0 && ice(inext, jn)) jn--;
          if (jn < 0) break;
        }
        x.push(rc(inext));
        y.push(height(inext, jn));
        ic = inext;
        jc = jn;
      }
    }
  } else if (cls === axi.TERRACE_PRISM_OUT || cls === axi.TERRACE_PRISM_IN) {
    const out = cls === axi.TERRACE_PRISM_OUT;
    const radius = (i: number, j: number) => (out ? (re[i] as number) + h * f(i, j) : (re[i + 1] as number) - h * f(i, j));
    x.push(zc(j0));
    y.push(radius(i0, j0));
    for (const d of [-1, 1]) {
      let ic = i0;
      let jc = j0;
      for (let k = 1; k <= K; k++) {
        const jnext = jc + d;
        if (jnext < 0 || jnext >= nz) break; // mirror plane (no mirrored points) or grid edge
        const support = out ? ic - 1 : ic + 1;
        if (!ice(support, jnext)) break; // convex edge
        let inn = ic;
        if (out) {
          while (inn < nr && ice(inn, jnext)) inn++;
          if (inn >= nr) break;
        } else {
          while (inn >= 0 && ice(inn, jnext)) inn--;
          if (inn < 0) break;
        }
        x.push(zc(jnext));
        y.push(radius(inn, jnext));
        ic = inn;
        jc = jnext;
      }
    }
  } else {
    throw new Error(`windowPoints: class ${cls} is not a facing class`);
  }
  return { x, y };
}

/**
 * R11: |slope| of the unweighted least-squares line through the points. Coordinates are first taken
 * relative to the cell's own point (the first), so that a flat window gives exactly zero.
 */
export function lsqTilt(pts: WindowPoints): number {
  const n = pts.x.length;
  if (n < 2) return 0;
  const x0 = pts.x[0] as number;
  const y0 = pts.y[0] as number;
  let xm = 0;
  let ym = 0;
  for (let k = 0; k < n; k++) {
    xm += (pts.x[k] as number) - x0;
    ym += (pts.y[k] as number) - y0;
  }
  xm /= n;
  ym /= n;
  let sxx = 0;
  let sxy = 0;
  for (let k = 0; k < n; k++) {
    const dx = (pts.x[k] as number) - x0 - xm;
    sxx += dx * dx;
    sxy += dx * ((pts.y[k] as number) - y0 - ym);
  }
  return Math.abs(sxy / sxx);
}

export function windowCells(cellSizeM: number, rwM: number): number {
  return Math.floor(rwM / cellSizeM + 1e-9);
}

/** Per-cell law code (0 one, 1 basal, 2 prism), tilt and g of every boundary cell under slope. */
export function slopeLaws(grid: any, filled: Uint8Array, fill: Float64Array, boundaryCells: Int32Array, K: number) {
  const n = grid.nr * grid.nz;
  const cls = axi.terraceCellClasses(grid, filled) as Uint8Array;
  const law = new Uint8Array(n);
  const tilt = new Float64Array(n);
  const g = new Float64Array(n);
  const npts = new Uint8Array(n);
  for (const p of boundaryCells) {
    const c = cls[p] as number;
    if (c === axi.TERRACE_KINK || c === axi.TERRACE_CONCAVE) continue; // coefficient one
    if (c === axi.TERRACE_NONE) throw new Error(`slopeLaws: boundary cell ${p} has no class`);
    const basal = c === axi.TERRACE_BASAL_UP || c === axi.TERRACE_BASAL_DOWN;
    law[p] = basal ? 1 : 2;
    const pts = windowPoints(grid, filled, fill, p, c, K);
    const t = lsqTilt(pts);
    tilt[p] = t;
    npts[p] = Math.min(255, pts.x.length);
    g[p] = gOfTilt(t, basal ? A_BASAL_M : A_PRISM_M);
  }
  return { cls, law, tilt, g, npts };
}

// ---------------------------------------------------------------------------------------------
// slope: closure (R13) and Newton entry (copy of solveTopTerrace's loop with this closure).

const BISECTION_GUARD = 4096;

/** R5: c = g + (1 - g) a(s), the note's 1 - (1 - a)(1 - g) evaluated without cancellation. */
export function slopeCoefficient(law: any, g: number, s: number): number {
  return g + (1 - g) * axi.facetCoefficient(law, s);
}

/** The note's literal order, 1 - (1 - a)(1 - g); kept for the self-test's comparison only. */
export function slopeCoefficientLiteral(law: any, g: number, s: number): number {
  return 1 - (1 - axi.facetCoefficient(law, s)) * (1 - g);
}

export function slopeSurfaceValue(law: any, g: number, sigmaP: number, areaFactor: number, halfWidthM: number, kineticLengthM: number): number {
  if (!Number.isFinite(sigmaP)) throw new Error(`slope closure: cell value ${String(sigmaP)} is not finite`);
  if (!(sigmaP > 0)) return 0;
  const kinetic = areaFactor * kineticLengthM;
  const residual = (s: number): number => (sigmaP - s) / halfWidthM - (slopeCoefficient(law, g, s) * s) / kinetic;
  let low = 0;
  let high = sigmaP;
  for (let step = 0; ; step++) {
    if (step > BISECTION_GUARD) throw new Error("slope closure: bisection did not reach adjacent doubles");
    const middle = 0.5 * (low + high);
    if (middle === low || middle === high) break;
    if (residual(middle) > 0) low = middle;
    else high = middle;
  }
  return Math.abs(residual(low)) <= Math.abs(residual(high)) ? low : high;
}

export function slopeDerivative(law: any, g: number, s: number): number {
  const a = axi.facetCoefficient(law, s) as number;
  const c = g + (1 - g) * a;
  if (a === 0) return c;
  return c + (1 - g) * a * (law.sigma0 / s);
}

export function slopeClosure(problem: any, u: Float64Array) {
  const { geometry, physics, laws, law, g } = problem;
  const { base, halfWidthM } = geometry;
  const n = base.n;
  const surface = new Float64Array(n);
  const coefficient = new Float64Array(n);
  const derivative = new Float64Array(n);
  const X0 = physics.kineticLengthM as number;
  for (const p of geometry.boundaryCells as Int32Array) {
    const sigmaP = (u[p] as number) + base.sigmaInfinity;
    const F = base.areaFactor[p] as number;
    const code = law[p] as number;
    if (code === 0) {
      const cell = axi.cellClosure(null, sigmaP, F, halfWidthM, X0);
      surface[p] = cell.surface;
      coefficient[p] = cell.coefficient;
      derivative[p] = cell.derivative;
    } else {
      const lw = code === 1 ? laws.basal : laws.prism;
      const gp = g[p] as number;
      const s = slopeSurfaceValue(lw, gp, sigmaP, F, halfWidthM, X0);
      surface[p] = s;
      coefficient[p] = slopeCoefficient(lw, gp, s);
      derivative[p] = slopeDerivative(lw, gp, s);
    }
  }
  return {
    surface,
    coefficient,
    derivative,
    conductance: axi.crystalConductances(geometry, physics, coefficient),
    jacobian: axi.crystalConductances(geometry, physics, derivative),
  };
}

export function slopeProblem(grid: any, filled: Uint8Array, fill: Float64Array, physics: any, K: number, override?: { g?: number }) {
  const geometry = axi.assembleCrystalGeometry(grid, filled, physics, OUTER, CASE.sigmaInf);
  const sl = slopeLaws(grid, filled, fill, geometry.boundaryCells, K);
  if (override?.g !== undefined) for (const p of geometry.boundaryCells as Int32Array) if (sl.law[p] !== 0) sl.g[p] = override.g;
  return {
    geometry,
    physics,
    laws: axi.topTerraceLaws(TT_ARM, CASE.tempC),
    law: sl.law,
    g: sl.g,
    tilt: sl.tilt,
    npts: sl.npts,
    cls: sl.cls,
  };
}

export function solveSlope(problem: any, start: Float64Array) {
  const base = problem.geometry.base;
  const n = base.n;
  let u: Float64Array = Float64Array.from(start);
  for (let p = 0; p < n; p++) {
    if (!Number.isFinite(u[p] as number)) throw new Error("slope Newton: start field is not finite");
    if (base.active[p] !== 1 && u[p] !== 0) throw new Error("slope Newton: a filled cell must start at zero");
  }
  const enclosed = axi.enclosedVaporCells(base) as number;
  let closure = slopeClosure(problem, u);
  let picard = axi.operatorFromCrystal(problem.geometry, SLOPE_LABEL, closure.conductance, null);
  let measures = axi.residualMeasures(picard, u);
  const steps: any[] = [];
  const outerMeasures: number[] = [measures.relativeScaledResidual];
  let iterations = 0;
  let restarts = 0;
  const finish = (converged: boolean, failure: string | null) => ({
    ...measures,
    u,
    converged,
    failure,
    newtonSteps: steps.length,
    steps,
    iterations,
    restarts,
    outerMeasures,
    operator: picard,
    surface: closure.surface,
    coefficient: closure.coefficient,
    enclosedVaporCells: enclosed,
  });
  if (enclosed > 0) return finish(false, axi.AXI_ENCLOSED_VAPOR_FAILURE);
  for (;;) {
    const uptake = axi.matrixUptake(picard, u) as number;
    if (!(measures.scaledRhsNorm > 0) || !(uptake > 0)) throw new Error("slope Newton: no crystal face takes up vapor at this iterate");
    if (axi.outerTestHolds(measures)) return finish(true, null);
    if (steps.length >= axi.AXI_NEWTON_MAX_STEPS) return finish(false, axi.AXI_NEWTON_STEP_LIMIT_FAILURE);
    const sigmaInfinity = base.sigmaInfinity as number;
    const rhs = new Float64Array(n);
    for (const p of problem.geometry.boundaryCells as Int32Array) {
      const value = u[p] as number;
      rhs[p] = (closure.jacobian[p] as number) * value - (closure.conductance[p] as number) * (value + sigmaInfinity);
    }
    const system = axi.operatorFromCrystal(problem.geometry, SLOPE_LABEL, closure.jacobian, rhs);
    const targets = axi.innerTargets(picard, measures, uptake);
    const inner = axi.solvePcgToTargets(system, u, targets, axi.AXI_PCG_MAX_ITERATIONS);
    iterations += inner.iterations as number;
    restarts += inner.restarts as number;
    steps.push({ innerIterations: inner.iterations, innerRestarts: inner.restarts });
    if (!inner.converged) return finish(false, axi.AXI_PCG_ITERATION_LIMIT_FAILURE);
    u = inner.x;
    closure = slopeClosure(problem, u);
    picard = axi.operatorFromCrystal(problem.geometry, SLOPE_LABEL, closure.conductance, null);
    measures = axi.residualMeasures(picard, u);
    outerMeasures.push(measures.relativeScaledResidual);
  }
}

// ---------------------------------------------------------------------------------------------
// Readings helpers.

function gBin(g: number): number {
  let b = 0;
  for (let k = 0; k < G_BINS.length; k++) if (g >= (G_BINS[k] as number)) b = k;
  return b;
}

/** Stepped cells: facing cells in runs that V4's registered classifier does not call top terraces. */
function steppedCount(registered: any): { runs: number; cells: number } {
  let runs = 0;
  let cells = 0;
  for (const run of registered.runs) {
    if (run.top) continue;
    runs++;
    cells += run.last - run.first + 1;
  }
  return { runs, cells };
}

// ---------------------------------------------------------------------------------------------
// The engine: solver-axi growth.ts stepGrowth's end-time mode, copied line for line (R2), with the
// rule's problem and solve plugged in, and light per-solve records for the readings.

export interface RunOptions {
  rule: RuleName;
  cellSizeM: number;
  rwM?: number; // slope only
  endTimeS?: number;
  readoutTimesS?: number[];
  log?: (s: string) => void;
  keepEvents?: boolean; // keep every event's time, step and completions (cross-checks)
  progressEvery?: number;
  gOverride?: number; // slope self-test only: one g on every facing cell
}

export function growRule(o: RunOptions) {
  const log = o.log ?? (() => {});
  const began = performance.now();
  const { grid, filled: startFilled } = makeCase(o.cellSizeM);
  const n = grid.nr * grid.nz;
  const conditions = { tempC: CASE.tempC, pressurePa: CASE.pressurePa, sigmaInfinity: CASE.sigmaInf };
  const physics = axi.axiPhysics(conditions);
  const sigmaInfinity = CASE.sigmaInf;
  const cSat = physics.cSatPerM3 as number;
  const cIce = physics.cIcePerM3 as number;
  const halfWidthM = 0.5 * grid.cellSizeM;
  const endTimeS = o.endTimeS ?? CASE.endTimeS;
  const readoutTimesS = o.readoutTimesS ?? [CASE.readoutS];
  const K = o.rule === "slope" ? windowCells(o.cellSizeM, o.rwM ?? 0.4e-6) : 0;

  const filled = Uint8Array.from(startFilled);
  const fill = new Float64Array(n);
  let field: Float64Array = new Float64Array(n);

  const build = (): any => {
    if (o.rule === "top-terrace") return axi.topTerraceProblem(grid, filled, physics, OUTER, sigmaInfinity, TT_ARM, CASE.tempC);
    if (o.rule === "all-top") return allTopProblem(grid, filled, physics);
    return slopeProblem(grid, filled, fill, physics, K, o.gOverride === undefined ? undefined : { g: o.gOverride });
  };
  const solve = (problem: any, start: Float64Array): any =>
    o.rule === "slope" ? solveSlope(problem, start) : axi.solveTopTerrace(problem, start);

  let problem = build();
  let operator = o.rule === "slope" ? problem.geometry.base : problem.geometry.base;
  let startVolumeHalf = 0;
  for (let p = 0; p < n; p++) if (filled[p] === 1) startVolumeHalf += operator.volume[p] as number;
  const initialFillHalf = 0;

  let completedVolumeHalf = startVolumeHalf;
  let creditsHalf = 0;
  let suppliedHalf = 0;
  let time = 0;
  const readouts: any[] = [];
  let nextReadout = 0;
  const rate = new Float64Array(n);
  const reached = new Float64Array(n);
  let status: string | null = null;
  let failure: string | null = null;
  let finalHeldAtOne = 0;

  // Records.
  const events: any[] = [];
  const rimSamples: any[] = []; // V4 rim-top samples {timeS, width, surface}
  const swV4 = new meas.V4LawSwitchCounter();
  const swOwn = new meas.V4LawSwitchCounter();
  const swG = new meas.V4LawSwitchCounter();
  const perSolve: any[] = []; // light: t, boundary, stepped, facet-law counts, newton, measure, balance, ms
  let maxNewton = 0;
  let newtonTotal = 0;
  let innerTotal = 0;
  let restartsTotal = 0;
  let maxOuter = 0;
  let maxBalance = 0;
  let solveMsTotal = 0;
  let lastView: any = null;

  for (let index = 0; status === null; index++) {
    if (index > 0) problem = build();
    for (let p = 0; p < n; p++) if (filled[p] === 1) field[p] = 0;
    const ts = performance.now();
    const result = solve(problem, field);
    const solveMs = performance.now() - ts;
    solveMsTotal += solveMs;
    operator = result.operator;
    field = result.u;
    const converged = result.converged as boolean;
    newtonTotal += result.newtonSteps;
    innerTotal += result.iterations;
    restartsTotal += result.restarts;
    maxNewton = Math.max(maxNewton, result.newtonSteps);
    if (converged) {
      maxOuter = Math.max(maxOuter, result.relativeScaledResidual);
      maxBalance = Math.max(maxBalance, result.balance);
    }

    // Readings at this solve (classification of the occupancy the solve used).
    const registered = axi.classifyTerraces(grid, filled);
    const boundaryFlag = new Uint8Array(n);
    for (const p of problem.geometry.boundaryCells as Int32Array) boundaryFlag[p] = 1;
    swV4.add(registered.law, boundaryFlag);
    const ownLaw: Uint8Array = o.rule === "slope" ? problem.law : problem.classification.law;
    swOwn.add(ownLaw, boundaryFlag);
    let facing = 0;
    let facetLawCells = 0;
    let kinkConcave = 0;
    const gHist = { basal: [0, 0, 0, 0, 0, 0], prism: [0, 0, 0, 0, 0, 0] };
    if (o.rule === "slope") {
      const gLaw = new Uint8Array(n);
      for (const p of problem.geometry.boundaryCells as Int32Array) {
        if (problem.law[p] === 0) {
          kinkConcave++;
          continue;
        }
        facing++;
        const gp = problem.g[p] as number;
        if (gp < G_FACET) {
          facetLawCells++;
          gLaw[p] = problem.law[p];
        }
        (problem.law[p] === 1 ? gHist.basal : gHist.prism)[gBin(gp)]++;
      }
      swG.add(gLaw, boundaryFlag);
    } else {
      // facing and kink/concave by class; facet-law cells by the rule's own law (top-terrace: top cells only).
      for (const p of problem.geometry.boundaryCells as Int32Array) {
        const c = registered.cellClass[p] as number;
        if (c === axi.TERRACE_KINK || c === axi.TERRACE_CONCAVE) kinkConcave++;
        else facing++;
        if (problem.classification.law[p] !== 0) facetLawCells++;
      }
    }
    const stepped = steppedCount(registered);
    const rim = axi.rimTopRun(axi.topTerraceRuns(registered));
    const rimWidth = rim === null ? null : rim.last - rim.first + 1;
    const rimSurface = rim === null ? null : (result.surface[rim.last + grid.nr * rim.line] as number);
    let rimG: number | null = null;
    if (rim !== null && o.rule === "slope") {
      let sum = 0;
      for (let i = rim.first; i <= rim.last; i++) sum += problem.g[i + grid.nr * rim.line] as number;
      rimG = sum / (rim.last - rim.first + 1);
    }
    rimSamples.push({ timeS: time, width: rimWidth, surface: rimSurface });
    const rec = {
      index,
      t: time,
      boundary: (problem.geometry.boundaryCells as Int32Array).length,
      facing,
      facetLawCells,
      kinkConcave,
      steppedRuns: stepped.runs,
      steppedCells: stepped.cells,
      rimWidth,
      rimSurface,
      rimG,
      gHist,
      newton: result.newtonSteps,
      outer: result.relativeScaledResidual,
      balance: result.balance,
      ms: solveMs,
    };
    perSolve.push(rec);
    lastView = { registered, problem, surface: result.surface, rec };

    if (o.progressEvery && index % o.progressEvery === 0) {
      log(`solve ${index}: t ${time.toFixed(4)} s, boundary ${rec.boundary}, facing ${facing}, facet-law ${facetLawCells}, stepped ${stepped.cells}, wall ${((performance.now() - began) / 1000).toFixed(1)} s`);
    }

    const partialHalf = partialVolume(operator, fill);
    if (!converged) {
      status = "not-converged";
      failure = result.failure;
      events.push({ index, timeS: time, stepS: 0, completed: [] });
      break;
    }

    // Uptake of each boundary cell and the earliest completion (growth.ts, verbatim arithmetic).
    let totalRate = 0;
    let earliest = Infinity;
    for (let p = 0; p < n; p++) {
      rate[p] = 0;
      if (operator.active[p] !== 1) continue;
      const conductance = operator.crystalG[p] as number;
      if (!(conductance > 0)) {
        if ((operator.crystalFaces[p] as number) !== 0) {
          throw new Error(`jan probe growth: non-positive uptake 0 at cell ${p} (a boundary cell with zero conductance)`);
        }
        continue;
      }
      const uptake = cSat * conductance * ((field[p] as number) + sigmaInfinity);
      if (!(uptake > 0)) throw new Error(`jan probe growth: non-positive uptake ${String(uptake)} at cell ${p}`);
      rate[p] = uptake;
      totalRate += uptake;
      const toComplete = ((1 - (fill[p] as number)) * cIce * (operator.volume[p] as number)) / uptake;
      if (toComplete < earliest) earliest = toComplete;
    }
    if (!(earliest > 0) || !Number.isFinite(earliest)) throw new Error(`jan probe growth: no positive completion time at event ${index}`);
    const massRateHalf = totalRate / cIce;

    // Readouts inside this step.
    while (nextReadout < readoutTimesS.length && earliest >= (readoutTimesS[nextReadout] as number) - time) {
      const readoutTime = readoutTimesS[nextReadout] as number;
      const remaining = readoutTime - time;
      const fillAt = Float64Array.from(fill);
      let held = 0;
      for (let p = 0; p < n; p++) {
        const uptake = rate[p] as number;
        if (uptake === 0) continue;
        let f = (fill[p] as number) + (uptake * remaining) / (cIce * (operator.volume[p] as number));
        if (f > 1) {
          f = 1;
          held++;
        }
        fillAt[p] = f;
      }
      const supplied = suppliedHalf + massRateHalf * remaining;
      const partial = partialVolume(operator, fillAt);
      const imbalance = completedVolumeHalf + partial - creditsHalf - (startVolumeHalf + initialFillHalf + supplied);
      readouts.push({
        timeS: readoutTime,
        eventIndex: index,
        filled: Uint8Array.from(filled),
        fill: fillAt,
        heldAtOne: held,
        imbalanceOverStart: imbalance / startVolumeHalf,
        view: { rec, law: Uint8Array.from(ownLaw), cls: Uint8Array.from(registered.cellClass), top: Uint8Array.from(registered.topTerrace), g: o.rule === "slope" ? Float64Array.from(problem.g) : null, tilt: o.rule === "slope" ? Float64Array.from(problem.tilt) : null, surface: Float64Array.from(result.surface) },
      });
      nextReadout++;
    }
    // The cut at t_end.
    const remaining = endTimeS - time;
    if (earliest >= remaining) {
      let held = 0;
      for (let p = 0; p < n; p++) {
        const uptake = rate[p] as number;
        if (uptake === 0) continue;
        let f = (fill[p] as number) + (uptake * remaining) / (cIce * (operator.volume[p] as number));
        if (f > 1) {
          f = 1;
          held++;
        }
        fill[p] = f;
      }
      suppliedHalf += massRateHalf * remaining;
      events.push({ index, timeS: time, stepS: remaining, completed: [] });
      finalHeldAtOne = held;
      time = endTimeS;
      status = "reached";
      break;
    }

    // Advance exactly to the earliest completion, shortened by rounding only if a fill would pass one.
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
      if (++shortenings > 64) throw new Error(`jan probe growth: a fill stays above one at event ${index}`);
      step -= step * 2 ** -52;
    }
    const completed: number[] = [];
    let creditHalf = 0;
    for (let p = 0; p < n; p++) {
      if ((rate[p] as number) === 0) continue;
      const f = reached[p] as number;
      if (f >= axi.AXI_COMPLETION_FILL) {
        const volume = operator.volume[p] as number;
        filled[p] = 1;
        fill[p] = 0;
        field[p] = 0;
        completedVolumeHalf += volume;
        creditHalf += (1 - f) * volume;
        completed.push(p);
      } else {
        fill[p] = f;
      }
    }
    if (completed.length === 0) throw new Error(`jan probe growth: no cell completed at event ${index}`);
    creditsHalf += creditHalf;
    suppliedHalf += massRateHalf * step;
    events.push(o.keepEvents ? { index, timeS: time, stepS: step, completed } : { index, timeS: time, stepS: step, completed: completed.length });
    time += step;
  }

  const finalPartial = partialVolume(operator, fill);
  const imbalance = completedVolumeHalf + finalPartial - creditsHalf - (startVolumeHalf + initialFillHalf + suppliedHalf);
  const wallS = (performance.now() - began) / 1000;
  const finalState = {
    timeS: time,
    filled,
    fill,
    heldAtOne: finalHeldAtOne,
    imbalanceOverStart: imbalance / startVolumeHalf,
    view:
      lastView === null
        ? null
        : {
            rec: lastView.rec,
            law: Uint8Array.from(o.rule === "slope" ? lastView.problem.law : lastView.problem.classification.law),
            cls: Uint8Array.from(lastView.registered.cellClass),
            top: Uint8Array.from(lastView.registered.topTerrace),
            g: o.rule === "slope" ? Float64Array.from(lastView.problem.g) : null,
            tilt: o.rule === "slope" ? Float64Array.from(lastView.problem.tilt) : null,
            surface: Float64Array.from(lastView.surface),
          },
  };
  return {
    rule: o.rule,
    cellSizeM: o.cellSizeM,
    rwM: o.rule === "slope" ? (o.rwM ?? 0.4e-6) : null,
    windowCells: K,
    grid,
    status,
    failure,
    time,
    events,
    solves: perSolve.length,
    completions: events.reduce((s: number, e: any) => s + (Array.isArray(e.completed) ? e.completed.length : e.completed), 0),
    readouts,
    final: finalState,
    perSolve,
    rimSamples,
    switches: { v4: swV4.result(), own: swOwn.result(), g: o.rule === "slope" ? swG.result() : null },
    solver: { maxNewton, newtonTotal, innerTotal, restartsTotal, maxOuter, maxBalance },
    ledger: { startVolumeHalf, completedVolumeHalf, finalPartial, creditsHalf, suppliedHalf, imbalanceOverStart: imbalance / startVolumeHalf },
    wallS,
    solveMsTotal,
    meanSolveMs: solveMsTotal / Math.max(1, perSolve.length),
  };
}

function partialVolume(operator: any, fill: Float64Array): number {
  let sum = 0;
  for (let p = 0; p < operator.n; p++) {
    const f = fill[p] as number;
    if (f !== 0) sum += f * (operator.volume[p] as number);
  }
  return sum;
}

// ---------------------------------------------------------------------------------------------
// Maps of the core region near the crystal (for reading the shape; not a measure).
// '#' ice; kink 'k', concave 'c'; facing cells: all-top/top-terrace 'B'/'P' facet law (top), 'b'/'p'
// coefficient one; slope: the digit floor(10 g) (0 = g under 0.1, the facet-law cells), '9' up to 1.

export function asciiMap(grid: any, filled: Uint8Array, view: any, rule: RuleName, maxI: number, maxJ: number, minJ = 0): string {
  const { nr } = grid;
  const lines: string[] = [];
  for (let j = maxJ; j >= minJ; j--) {
    let line = `${String(j).padStart(4)} `;
    for (let i = 0; i <= maxI; i++) {
      const p = i + nr * j;
      if (filled[p] === 1) {
        line += "#";
        continue;
      }
      const c = view.cls[p] as number;
      if (c === 0) line += ".";
      else if (c === axi.TERRACE_KINK) line += "k";
      else if (c === axi.TERRACE_CONCAVE) line += "c";
      else if (rule === "slope") line += String(Math.min(9, Math.floor(10 * (view.g[p] as number))));
      else {
        const basal = c === axi.TERRACE_BASAL_UP || c === axi.TERRACE_BASAL_DOWN;
        const facet = (view.law[p] as number) !== 0;
        line += basal ? (facet ? "B" : "b") : facet ? "P" : "p";
      }
    }
    lines.push(line);
  }
  return lines.join("\n");
}

export function crystalBox(grid: any, filled: Uint8Array) {
  let maxI = 0;
  let maxJ = 0;
  for (let j = 0; j < grid.nz; j++) {
    for (let i = 0; i < grid.nr; i++) {
      if (filled[i + grid.nr * j] === 1) {
        maxI = Math.max(maxI, i);
        maxJ = Math.max(maxJ, j);
      }
    }
  }
  return { maxI, maxJ };
}

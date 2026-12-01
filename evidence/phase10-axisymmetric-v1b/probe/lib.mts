// V1b DESIGN PROBE, SCRATCH ONLY: not evidence, not registered, not a solver result.
// Shared machinery: imports the worktree's solver-axi, core and harness shapes read-only by file URL,
// and adds the nonlinear face closure (one core facet law on every crystal face), Newton and Picard
// outer iterations, a PCG copy with a free stopping target, references and growth stepping.

const ROOT = "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
export const axi: any = await import(`${ROOT}/solver-axi/src/index.ts`);
export const lb: any = await import(`${ROOT}/core/src/libbrecht.ts`);
export const shapes: any = await import(`${ROOT}/verification/axisymmetric/shapes.ts`);

export const TEMP_C = -15;
export const PRESSURE_PA = 101325;
export const SIGMA_INF = 0.01;
export const R_NOM = 5.6e-6;
export const CONDITIONS = { tempC: TEMP_C, pressurePa: PRESSURE_PA, sigmaInfinity: SIGMA_INF };
export const PHYS = axi.axiPhysics(CONDITIONS);
export const PREP = lb.prepareAlphaHK(TEMP_C, "M1");
export const MONOPOLE = { side: "monopole", top: "monopole" };
export const SCALED_LIMIT = 1e-12; // item 3
export const BALANCE_LIMIT = 1e-9; // item 3

export function sigma0Of(facet: string): number {
  return facet === "basal" ? PREP.basalSigma0 : PREP.prismSigma0;
}
/** core's law, A exp(-sigma0/s), zero at s <= 0 (alphaHKFromPrepared is bit-identical to alphaHK). */
export function law(facet: string, s: number): number {
  return lb.alphaHKFromPrepared(facet, s, PREP);
}
/** phi'(s) for phi(s) = s alphaHK(s) = A s exp(-sigma0/s): alphaHK(s) (1 + sigma0/s). */
export function dphi(facet: string, s: number): number {
  if (!(s > 0)) return 0;
  return law(facet, s) * (1 + sigma0Of(facet) / s);
}

// ---------------------------------------------------------------- face closure
/**
 * Surface value s_f of a crystal face of empty cell P with cell value sigmaP: continuity of the
 * diffusive flux from the centre to the face, D c_sat (sigmaP - s)/(h/2), and the kinetic flux per
 * exposed face area, C_ICE vKin alphaHK(s) s / F = D c_sat alphaHK(s) s / (F X0) (as D c_sat / (C_ICE
 * vKin X0) = 1). Bisection on [0, sigmaP] to adjacent doubles; the end with the smaller |g| is kept.
 */
export function faceValue(facet: string, sigmaP: number, factor: number, hHalf: number): { s: number; steps: number } {
  if (!(sigmaP > 0)) return { s: 0, steps: 0 };
  const kin = factor * PHYS.kineticLengthM;
  const g = (s: number): number => (sigmaP - s) / hHalf - (law(facet, s) * s) / kin;
  let lo = 0;
  let hi = sigmaP;
  let steps = 0;
  for (; steps < 4000; steps++) {
    const mid = 0.5 * (lo + hi);
    if (mid === lo || mid === hi) break;
    if (g(mid) > 0) lo = mid;
    else hi = mid;
  }
  return { s: Math.abs(g(lo)) <= Math.abs(g(hi)) ? lo : hi, steps };
}

/** Registered per-face form: D A / (h/2 + F X0 / coef). */
export function faceConductance(area: number, hHalf: number, factor: number, coef: number): number {
  return (PHYS.diffusivityM2S * area) / (hHalf + (factor * PHYS.kineticLengthM) / coef);
}

// ---------------------------------------------------------------- geometry context
export interface BoundaryCell {
  p: number;
  i: number;
  j: number;
  F: number;
  areas: number[];
}
export interface Ctx {
  grid: any;
  filled: Uint8Array;
  base: any; // the perfect-absorber operator: geometry, couplings, outer conductances, areas, F
  couplings: Float64Array;
  cells: BoundaryCell[];
  hHalf: number;
}

export function makeCtx(grid: any, filled: Uint8Array): Ctx {
  const base = axi.assembleOperator(grid, filled, PHYS, { kind: "perfect-absorber" }, MONOPOLE, SIGMA_INF);
  const n = base.n;
  const nr = base.nr;
  const couplings = new Float64Array(n);
  for (let p = 0; p < n; p++) {
    if (base.active[p] !== 1) continue;
    // operator.ts accumulates couplings W, E, S, N into one sum; -(-g) = g exactly.
    let c = 0;
    if (base.offW[p] !== 0) c += -base.offW[p];
    if (base.offE[p] !== 0) c += -base.offE[p];
    if (base.offS[p] !== 0) c += -base.offS[p];
    if (base.offN[p] !== 0) c += -base.offN[p];
    couplings[p] = c;
  }
  const cells: BoundaryCell[] = [];
  for (let j = 0; j < base.nz; j++) {
    for (let i = 0; i < nr; i++) {
      const p = i + nr * j;
      const mask = base.crystalFaces[p];
      if (base.active[p] !== 1 || mask === 0) continue;
      const areas: number[] = [];
      if (mask & axi.FACE_WEST) areas.push(base.areaR[i + (nr + 1) * j]);
      if (mask & axi.FACE_EAST) areas.push(base.areaR[i + 1 + (nr + 1) * j]);
      if (mask & axi.FACE_SOUTH) areas.push(base.areaZ[i]);
      if (mask & axi.FACE_NORTH) areas.push(base.areaZ[i]);
      cells.push({ p, i, j, F: base.areaFactor[p], areas });
    }
  }
  return { grid, filled, base, couplings, cells, hHalf: 0.5 * grid.cellSizeM };
}

/** Operator with per-boundary-cell crystal conductance (summed over faces), Picard form b = -G sigma_inf. */
export function opFromCrystal(ctx: Ctx, crystalByCell: Float64Array, rhsByCell: Float64Array | null = null): any {
  const { base, couplings, cells } = ctx;
  const diag = Float64Array.from(base.diag);
  const rhs = Float64Array.from(base.rhs);
  const crystalG = new Float64Array(base.n);
  for (let k = 0; k < cells.length; k++) {
    const p = cells[k].p;
    const crystal = crystalByCell[k];
    crystalG[p] = crystal;
    diag[p] = couplings[p] + crystal + base.outerG[p];
    rhs[p] = rhsByCell === null ? -crystal * SIGMA_INF : rhsByCell[k];
  }
  return { ...base, diag, rhs, crystalG, arm: { kind: "constant", alphaHK: Number.NaN } };
}

/** Crystal conductance of each boundary cell with one kinetic coefficient per cell (faces summed W, E, S, N). */
export function crystalFromCoef(ctx: Ctx, coef: Float64Array, useF = true): Float64Array {
  const out = new Float64Array(ctx.cells.length);
  for (let k = 0; k < ctx.cells.length; k++) {
    const cell = ctx.cells[k];
    let crystal = 0;
    for (const area of cell.areas) crystal += faceConductance(area, ctx.hHalf, useF ? cell.F : 1, coef[k]);
    out[k] = crystal;
  }
  return out;
}

// ---------------------------------------------------------------- closures (modes)
// "face"    : the registered-to-be closure, alphaHK at the face value s_f (nonlinear).
// "faceNoF" : control, the same with the area factor dropped (F = 1).
// "cell"    : control, alphaHK evaluated at the cell value sigma_P (no face solve).
// "fixed"   : implementation check only, a constant coefficient FIXED.alphaHK (linear; Newton is exact in one step).
export type Mode = "face" | "faceNoF" | "cell" | "fixed";
export const FIXED = { alphaHK: Number.NaN };

export interface Closure {
  sFace: Float64Array; // per boundary cell (cell value for mode "cell")
  coef: Float64Array; // alphaHK used in the Picard conductance
  G: Float64Array; // Picard conductance per cell
  J: Float64Array; // dQ/dsigma per cell (Newton)
  bisectionSteps: number;
}

export function closure(ctx: Ctx, facet: string, mode: Mode, u: Float64Array): Closure {
  const m = ctx.cells.length;
  const sFace = new Float64Array(m);
  const coef = new Float64Array(m);
  const jcoef = new Float64Array(m);
  let bisectionSteps = 0;
  for (let k = 0; k < m; k++) {
    const cell = ctx.cells[k];
    const sigmaP = u[cell.p] + SIGMA_INF;
    if (mode === "cell") {
      sFace[k] = sigmaP;
      coef[k] = law(facet, sigmaP);
      continue;
    }
    if (mode === "fixed") {
      sFace[k] = sigmaP;
      coef[k] = FIXED.alphaHK;
      jcoef[k] = FIXED.alphaHK;
      continue;
    }
    const root = faceValue(facet, sigmaP, mode === "faceNoF" ? 1 : cell.F, ctx.hHalf);
    bisectionSteps += root.steps;
    sFace[k] = root.s;
    coef[k] = law(facet, root.s);
    jcoef[k] = dphi(facet, root.s);
  }
  const useF = mode !== "faceNoF";
  const G = crystalFromCoef(ctx, coef, useF);
  let J: Float64Array;
  if (mode === "cell") {
    // Q = sum_f D A sigma / (h/2 + F X0 / a(sigma)); dQ/dsigma = D A [h/2 + F X0/a + F X0 sigma0/(a sigma)] / (h/2 + F X0/a)^2
    J = new Float64Array(m);
    const s0 = sigma0Of(facet);
    for (let k = 0; k < m; k++) {
      const cell = ctx.cells[k];
      const sigmaP = u[cell.p] + SIGMA_INF;
      const a = coef[k];
      const kx = cell.F * PHYS.kineticLengthM;
      let sum = 0;
      for (const area of cell.areas) {
        const den = ctx.hHalf + kx / a;
        sum += (PHYS.diffusivityM2S * area * (den + (kx * s0) / (a * sigmaP))) / (den * den);
      }
      J[k] = sum;
    }
  } else {
    J = crystalFromCoef(ctx, jcoef, useF);
  }
  return { sFace, coef, G, J, bisectionSteps };
}

// ---------------------------------------------------------------- measures
function scaledNorm(op: any, v: Float64Array): number {
  let sum = 0;
  for (let p = 0; p < v.length; p++) {
    const x = v[p] / op.diag[p];
    sum += x * x;
  }
  return Math.sqrt(sum);
}
function norm2(v: Float64Array): number {
  let s = 0;
  for (let p = 0; p < v.length; p++) s += v[p] * v[p];
  return Math.sqrt(s);
}

export interface Measures {
  scaled: number; // item 3's measure on the operator rebuilt from the field
  plain: number;
  oneNormBound: number; // ||b - A u||_1 c_sat / uptake
  balance: number;
  uptakeHalf: number;
  inflowHalf: number;
}
export function measures(op: any, u: Float64Array): Measures {
  const r = new Float64Array(op.n);
  axi.residual(op, u, r);
  let one = 0;
  for (let p = 0; p < op.n; p++) one += Math.abs(r[p]);
  const totals = axi.fluxTotals(op, u);
  return {
    scaled: scaledNorm(op, r) / scaledNorm(op, op.rhs),
    plain: norm2(r) / norm2(op.rhs),
    oneNormBound: (one * op.cSatPerM3) / totals.uptake,
    balance: Math.abs(totals.inflow - totals.uptake) / totals.uptake,
    uptakeHalf: totals.uptake,
    inflowHalf: totals.inflow,
  };
}

// ---------------------------------------------------------------- PCG with a free target
/**
 * IC(0)-PCG as solver-axi's solvePcg (same recurrences and restarts), stopping on ||W^-1 (b - A u)||_2 <= target
 * only, W = the operator's own diagonal or, when given, another positive diagonal (the outer operator's).
 */
export function pcgTo(op: any, start: Float64Array, target: number, maxIterations = 20000, weightDiag: Float64Array | null = null): { u: Float64Array; iterations: number; restarts: number; converged: boolean; achieved: number } {
  const n = op.n;
  const scaledNorm = (o: any, v: Float64Array): number => {
    const d = weightDiag ?? o.diag;
    let sum = 0;
    for (let p = 0; p < v.length; p++) {
      const x = v[p] / d[p];
      sum += x * x;
    }
    return Math.sqrt(sum);
  };
  const u = Float64Array.from(start);
  const pivots = axi.incompleteCholesky(op);
  const r = new Float64Array(n);
  const z = new Float64Array(n);
  const direction = new Float64Array(n);
  const product = new Float64Array(n);
  const work = new Float64Array(n);
  const trueResidual = new Float64Array(n);
  axi.residual(op, u, r);
  axi.applyPreconditioner(op, pivots, r, z, work);
  direction.set(z);
  let rz = 0;
  for (let p = 0; p < n; p++) rz += r[p] * z[p];
  let iterations = 0;
  let restarts = 0;
  let stepsSinceTest = 1;
  for (;;) {
    const recurrenceNorm = scaledNorm(op, r);
    if (recurrenceNorm <= target && stepsSinceTest > 0) {
      axi.residual(op, u, trueResidual);
      const achieved = scaledNorm(op, trueResidual);
      if (achieved <= target) return { u, iterations, restarts, converged: true, achieved };
      r.set(trueResidual);
      axi.applyPreconditioner(op, pivots, r, z, work);
      direction.set(z);
      rz = 0;
      for (let p = 0; p < n; p++) rz += r[p] * z[p];
      restarts++;
      stepsSinceTest = 0;
    }
    if (iterations >= maxIterations) {
      axi.residual(op, u, trueResidual);
      return { u, iterations, restarts, converged: false, achieved: scaledNorm(op, trueResidual) };
    }
    axi.applyOperator(op, direction, product);
    let curvature = 0;
    for (let p = 0; p < n; p++) curvature += direction[p] * product[p];
    if (!(curvature > 0)) throw new Error(`pcgTo: non-positive curvature ${curvature}`);
    const stepLength = rz / curvature;
    for (let p = 0; p < n; p++) {
      u[p] += stepLength * direction[p];
      r[p] -= stepLength * product[p];
    }
    axi.applyPreconditioner(op, pivots, r, z, work);
    let rzNext = 0;
    for (let p = 0; p < n; p++) rzNext += r[p] * z[p];
    const directionWeight = rzNext / rz;
    rz = rzNext;
    for (let p = 0; p < n; p++) direction[p] = z[p] + directionWeight * direction[p];
    iterations++;
    stepsSinceTest++;
  }
}

// ---------------------------------------------------------------- outer iterations
export interface OuterRecord {
  k: number;
  scaled: number;
  oneNormBound: number;
  balance: number;
  uptakeHalf: number;
  dAlphaMax: number | null; // max over cells |alphaHK_k - alphaHK_{k-1}| / alphaHK_k
  dSMax: number | null; // max over cells |s_k - s_{k-1}| / s_k
  dUptake: number | null; // |U_k - U_{k-1}| / U_k
  innerIterations: number; // of the solve that follows this record (0 on the last)
  innerRestarts: number;
  damping: number;
}
export interface OuterResult {
  u: Float64Array;
  converged: boolean;
  outerIterations: number; // linear solves done
  innerIterations: number;
  history: OuterRecord[];
  final: { closure: Closure; op: any; m: Measures };
}

export interface NewtonOptions {
  tolOuter: number;
  // own: 1e-12 relative to its own scaled right side; outer-scale: innerFactor * tolOuter * ||D_G^-1 b_G|| measured in
  // the Jacobian's own D (approximate); gscaled: the same target measured in D_G, the outer operator's diagonal (exact).
  inner: "own" | "outer-scale" | "gscaled";
  innerRel?: number; // for "own" (default 1e-12)
  innerFactor?: number;
  innerEta?: number; // relative forcing of the inner solve far from the solution (default 0)
  maxOuter: number;
  extra?: number; // keep iterating this many steps after the test is met (floor study)
  lineSearch?: boolean;
}

function changes(prev: Closure | null, cur: Closure, prevU: number | null, curU: number): { dA: number | null; dS: number | null; dU: number | null } {
  if (prev === null || prevU === null) return { dA: null, dS: null, dU: null };
  let dA = 0;
  let dS = 0;
  for (let k = 0; k < cur.coef.length; k++) {
    if (cur.coef[k] > 0) dA = Math.max(dA, Math.abs(cur.coef[k] - prev.coef[k]) / cur.coef[k]);
    if (cur.sFace[k] > 0) dS = Math.max(dS, Math.abs(cur.sFace[k] - prev.sFace[k]) / cur.sFace[k]);
  }
  return { dA, dS, dU: Math.abs(curU - prevU) / curU };
}

/** Newton on the cell values with the face closure eliminated: J u_new = J u - Q(u). */
export function newton(ctx: Ctx, facet: string, mode: Mode, start: Float64Array, opt: NewtonOptions): OuterResult {
  let u = Float64Array.from(start);
  for (let p = 0; p < u.length; p++) if (ctx.base.active[p] !== 1) u[p] = 0;
  const history: OuterRecord[] = [];
  let prev: Closure | null = null;
  let prevU: number | null = null;
  let innerTotal = 0;
  let solves = 0;
  let metAt = -1;
  for (let k = 0; ; k++) {
    const cl = closure(ctx, facet, mode, u);
    const opG = opFromCrystal(ctx, cl.G);
    const m = measures(opG, u);
    const ch = changes(prev, cl, prevU, m.uptakeHalf);
    const rec: OuterRecord = { k, scaled: m.scaled, oneNormBound: m.oneNormBound, balance: m.balance, uptakeHalf: m.uptakeHalf, dAlphaMax: ch.dA, dSMax: ch.dS, dUptake: ch.dU, innerIterations: 0, innerRestarts: 0, damping: 1 };
    history.push(rec);
    const met = m.scaled <= opt.tolOuter && m.balance <= BALANCE_LIMIT;
    if (met && metAt < 0) metAt = k;
    const extra = opt.extra ?? 0;
    if ((met && k >= metAt + extra) || k >= opt.maxOuter) {
      return { u, converged: met, outerIterations: solves, innerIterations: innerTotal, history, final: { closure: cl, op: opG, m } };
    }
    // Newton step in Picard form.
    const rhs = new Float64Array(ctx.cells.length);
    for (let c = 0; c < ctx.cells.length; c++) {
      const p = ctx.cells[c].p;
      rhs[c] = cl.J[c] * u[p] - cl.G[c] * (u[p] + SIGMA_INF);
    }
    const opJ = opFromCrystal(ctx, cl.J, rhs);
    let target: number;
    if (opt.inner === "own") target = (opt.innerRel ?? 1e-12) * scaledNorm(opJ, opJ.rhs);
    // Outer-scale target theta tau ||D_G^-1 b_G||, or, far from the solution, a relative reduction eta of the
    // current nonlinear residual (m.scaled ||D_G^-1 b_G|| is ||D_G^-1 F(u)||): an iterate where alphaHK ~ 0 at
    // every face has ||D_G^-1 b_G|| ~ 1e-58 and an absolute target there is unattainable.
    else target = scaledNorm(opG, opG.rhs) * Math.max((opt.innerFactor ?? 0.1) * opt.tolOuter, (opt.innerEta ?? 0) * m.scaled);
    const sol = pcgTo(opJ, u, target, 20000, opt.inner === "gscaled" ? opG.diag : null);
    if (!sol.converged) throw new Error(`newton: inner PCG did not converge at outer ${k} (achieved ${sol.achieved}, target ${target})`);
    rec.innerIterations = sol.iterations;
    rec.innerRestarts = sol.restarts;
    innerTotal += sol.iterations;
    solves++;
    let next = sol.u;
    if (opt.lineSearch) {
      // Halve the step while the scaled nonlinear residual grows (never needed when monotone).
      let damping = 1;
      for (let tries = 0; tries < 6; tries++) {
        const clN = closure(ctx, facet, mode, next);
        const mN = measures(opFromCrystal(ctx, clN.G), next);
        if (mN.scaled <= m.scaled || m.scaled < 1e-10) break;
        damping *= 0.5;
        const trial = new Float64Array(u.length);
        for (let p = 0; p < u.length; p++) trial[p] = u[p] + damping * (sol.u[p] - u[p]);
        next = trial;
      }
      rec.damping = damping;
    }
    prev = cl;
    prevU = m.uptakeHalf;
    u = next;
  }
}

/** Picard with the field under-relaxed: u <- (1 - w) u + w solve(A_G(u) x = -G(u) sigma_inf), each solve the registered solvePcg. */
export function picard(ctx: Ctx, facet: string, mode: Mode, start: Float64Array, w: number, tolOuter: number, maxOuter: number): OuterResult {
  let u = Float64Array.from(start);
  const history: OuterRecord[] = [];
  let prev: Closure | null = null;
  let prevU: number | null = null;
  let innerTotal = 0;
  let solves = 0;
  for (let k = 0; ; k++) {
    const cl = closure(ctx, facet, mode, u);
    const opG = opFromCrystal(ctx, cl.G);
    const m = measures(opG, u);
    const ch = changes(prev, cl, prevU, m.uptakeHalf);
    const rec: OuterRecord = { k, scaled: m.scaled, oneNormBound: m.oneNormBound, balance: m.balance, uptakeHalf: m.uptakeHalf, dAlphaMax: ch.dA, dSMax: ch.dS, dUptake: ch.dU, innerIterations: 0, innerRestarts: 0, damping: w };
    history.push(rec);
    const met = m.scaled <= tolOuter && m.balance <= BALANCE_LIMIT;
    if (met || k >= maxOuter) return { u, converged: met, outerIterations: solves, innerIterations: innerTotal, history, final: { closure: cl, op: opG, m } };
    const sol = axi.solvePcg(opG, u);
    if (!sol.converged) throw new Error(`picard: solvePcg failed at outer ${k}`);
    rec.innerIterations = sol.iterations;
    rec.innerRestarts = sol.restarts;
    innerTotal += sol.iterations;
    solves++;
    const next = new Float64Array(u.length);
    for (let p = 0; p < u.length; p++) next[p] = ctx.base.active[p] === 1 ? (1 - w) * u[p] + w * sol.u[p] : 0;
    prev = cl;
    prevU = m.uptakeHalf;
    u = next;
  }
}

// ---------------------------------------------------------------- rows, references
export function coreMarginCells(rcCells: number): number {
  return Math.max(4, Math.ceil(rcCells / 2));
}
/** The V1 static sphere grid of cases.ts (sphereCase): h = 5.6 um / n, monopole at 200 R_c. */
export function staticSphere(nCells: number): { grid: any; filled: Uint8Array } {
  const core = nCells + coreMarginCells(nCells);
  const extent = 200 * R_NOM;
  const grid = axi.makeAxiGrid({ cellSizeM: R_NOM / nCells, coreCellsR: core, coreCellsZ: core, extentRM: extent, extentZM: extent });
  const filled = axi.fillByCentre(grid, (r: number, z: number) => r * r + z * z <= nCells * nCells);
  return { grid, filled };
}
/** The V1 growing grid of cases.ts: sized for 1.5 R, monopole at 200 end radii. */
export function growthSphere(nCells: number): { grid: any; filled: Uint8Array } {
  const endCells = 1.5 * nCells;
  const core = Math.ceil(endCells) + coreMarginCells(endCells);
  const extent = 200 * 1.5 * R_NOM;
  const grid = axi.makeAxiGrid({ cellSizeM: R_NOM / nCells, coreCellsR: core, coreCellsZ: core, extentRM: extent, extentZM: extent });
  const filled = axi.fillByCentre(grid, (r: number, z: number) => r * r + z * z <= nCells * nCells);
  return { grid, filled };
}
export function filledCells(grid: any, filled: Uint8Array): Array<[number, number]> {
  return axi.filledCellList(grid, filled);
}
export function volumeRadius(grid: any, filled: Uint8Array): number {
  const v = shapes.filledVolume(filledCells(grid, filled), grid.re, grid.ze);
  return shapes.volumeEquivalentRadius(v);
}

/** Heat-free kinetic sphere: s (1 + (R/X0) alphaHK(facet, T, s)) = sigma_inf by bisection (core's alphaHK, the unprepared call). */
export function sphereSurface(facet: string, radiusM: number): number {
  const X0 = PHYS.kineticLengthM;
  const f = (s: number): number => s * (1 + (radiusM / X0) * lb.alphaHK(facet, TEMP_C, s, "M1")) - SIGMA_INF;
  let lo = 0;
  let hi = SIGMA_INF;
  for (let it = 0; it < 4000; it++) {
    const mid = 0.5 * (lo + hi);
    if (mid === lo || mid === hi) break;
    if (f(mid) < 0) lo = mid;
    else hi = mid;
  }
  return Math.abs(f(lo)) <= Math.abs(f(hi)) ? lo : hi;
}
/** Capacitance-like total of the reference, metres: R (sigma_inf - s) / sigma_inf. */
export function sphereTotal(facet: string, radiusM: number): { s: number; alphaHK: number; total: number; B: number } {
  const s = sphereSurface(facet, radiusM);
  const a = lb.alphaHK(facet, TEMP_C, s, "M1");
  return { s, alphaHK: a, total: (radiusM * (SIGMA_INF - s)) / SIGMA_INF, B: (a * radiusM) / PHYS.kineticLengthM };
}
/** Solver total as table.ts: 2 U_half / (4 pi D c_sat sigma_inf). */
export function solverTotal(uptakeHalf: number): number {
  return (2 * uptakeHalf) / (4 * Math.PI * PHYS.diffusivityM2S * PHYS.cSatPerM3 * SIGMA_INF);
}

// Gauss-Legendre nodes on [-1, 1].
export function gaussLegendre(n: number): { x: Float64Array; w: Float64Array } {
  const x = new Float64Array(n);
  const w = new Float64Array(n);
  const m = Math.floor((n + 1) / 2);
  for (let i = 0; i < m; i++) {
    let z = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let pp = 0;
    for (let it = 0; it < 200; it++) {
      let p1 = 1;
      let p2 = 0;
      for (let k = 1; k <= n; k++) {
        const p3 = p2;
        p2 = p1;
        p1 = ((2 * k - 1) * z * p2 - (k - 1) * p3) / k;
      }
      pp = (n * (z * p1 - p2)) / (z * z - 1);
      const z1 = z;
      z = z1 - p1 / pp;
      if (Math.abs(z - z1) <= 1e-16) break;
    }
    x[i] = -z;
    x[n - 1 - i] = z;
    w[i] = 2 / ((1 - z * z) * pp * pp);
    w[n - 1 - i] = w[i];
  }
  return { x, w };
}
export function integrate(f: (t: number) => number, a: number, b: number, nodes: number): number {
  const { x, w } = gaussLegendre(nodes);
  const half = 0.5 * (b - a);
  const mid = 0.5 * (a + b);
  let sum = 0;
  for (let k = 0; k < nodes; k++) sum += w[k] * f(mid + half * x[k]);
  return sum * half;
}
/** t(R1) - t(R0) = integral dR / v(R), v = vKin alphaHK(s(R)) s(R), by Gauss-Legendre in R. */
export function growthTimeNonlinear(facet: string, r0: number, r1: number, nodes = 64): number {
  return integrate((R) => {
    const s = sphereSurface(facet, R);
    return 1 / (PHYS.vKinMS * lb.alphaHK(facet, TEMP_C, s, "M1") * s);
  }, r0, r1, nodes);
}
/** The same in the variable s: R(s) = X0 (sigma_inf - s) / phi(s), dt = R'(s) ds / (vKin phi(s)). */
export function growthTimeBySubstitution(facet: string, r0: number, r1: number, nodes = 64): number {
  const X0 = PHYS.kineticLengthM;
  const s0 = sphereSurface(facet, r0);
  const s1 = sphereSurface(facet, r1);
  const phi = (s: number): number => s * lb.alphaHK(facet, TEMP_C, s, "M1");
  const dphiS = (s: number): number => lb.alphaHK(facet, TEMP_C, s, "M1") * (1 + sigma0Of(facet) / s);
  // R(s) decreasing in s; t = integral over s from s1 to s0 of -R'(s) / (vKin phi(s)).
  return integrate((s) => {
    const p = phi(s);
    const dR = X0 * ((-p - (SIGMA_INF - s) * dphiS(s)) / (p * p));
    return -dR / (PHYS.vKinMS * p);
  }, s1, s0, nodes);
}
/** Closed form for constant alphaHK (item 5, "Growing"). */
export function growthTimeConstant(r: number, r0: number, a: number): number {
  const X0 = PHYS.kineticLengthM;
  return ((r * r - r0 * r0) / 2 + (X0 / a) * (r - r0)) / (X0 * PHYS.vKinMS * SIGMA_INF);
}

export function fmtE(x: number | null, d = 3): string {
  return x === null || x === undefined ? "-" : x.toExponential(d);
}
export function pct(x: number, d = 4): string {
  return `${(x * 100).toFixed(d)}%`;
}

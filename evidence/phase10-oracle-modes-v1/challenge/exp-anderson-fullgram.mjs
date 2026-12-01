// Scratch numerics probe for the WP3 protocol review (role: numerics). Read-only use of the
// repository modules: nothing here writes into the repository. It builds the test (ii) row
// conditions (fw26 c025: N64, v6, monopole-matched, M1 width 3 early-only 4.375 s, -4.5 C,
// sigmaInfinity 0.003375, relaxTol 1e-9, divTol 1e-7) from the seed, takes representative states,
// and relaxes copies of each state (restored through the discovery resume codec) with:
//   P   the real relaxField (plain)
//   T   an instrumented copy of the relaxField loop (must equal P bit for bit)
//   A   Anderson acceleration of the sweep as the draft protocol item 2 specifies (depth 10)
//   Mk  the draft's stop-1e-6 mutation: residual < 1e-6 in place of relaxTol, divergence kept
//   Md  stop-1e-6 with the divergence criterion dropped
// Usage: node exp-anderson.mjs <state: cold|second|attach> [cfl]
const ROOT = "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/";
const core = await import(ROOT + "core/src/index.ts");
const { LKSolver } = await import(ROOT + "solver-cpu/src/index.ts");

const which = process.argv[2] ?? "cold";
const cfl = Number(process.argv[3] ?? "0.025");
const N = 64;
const dims = { nx: N, ny: N, nz: N };
const options = {
  surfacePolicy: "aggregate-hv-g1h1-v6", dims, tempC: -4.5, sigmaInfinity: 0.045 * 0.075,
  dxUm: 0.35, pressurePa: 101325, paramSet: "M1", experimentalBasalWidthCells: 3,
  experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds: 4.375 },
  cflFill: cfl, relaxTol: 1e-9, divTol: 1e-7, relaxMaxSweeps: 200000, rngSeed: 1,
  noiseEpsilon: 0, domain: "hexPrism", farField: "monopole-matched", seedRadius: 2,
  seedThickness: 1, center: core.domainCenter(dims),
};

const t0 = Date.now();
const base = new LKSolver(options);
let steps = 0;
let sweepsToState = 0;
if (which === "second") {
  const r = base.step(); steps++; sweepsToState += r.relaxation.sweeps;
} else if (which === "attach") {
  for (;;) {
    const r = base.step(); steps++; sweepsToState += r.relaxation.sweeps;
    if (r.surface.attachedNow > 0) break;
    if (steps > 2000) throw new Error("no attachment");
  }
}
const bytes = core.encodeDiscoveryResumeCheckpoint(base.exportDiscoveryResumeState());
console.log(JSON.stringify({ which, cfl, stepsToState: steps, sweepsToState, attached: base.attachedCount,
  tick: base.tick, simTime: base.simTimeSeconds, buildSeconds: (Date.now() - t0) / 1000 }));
const fresh = () => LKSolver.restoreDiscovery(core.decodeDiscoveryResumeCheckpoint(bytes));
const sigInf = options.sigmaInfinity;

function setup(s) {
  s.cycleState = "relaxing";
  s.lastRelaxation = null;
  s.sEff.fill(0); s.boundaryAlphaHK.fill(0); s.boundarySigma.fill(0); s.boundarySigmaOpp.fill(0);
  s.boundarySigmaCandidate.fill(0);
  s.basalWidthUpdateActive = s.basalWidthHistoryActive();
  s.refreshBasalWidthCache();
}

// mode: "plain" | "anderson"; stop(residual, divergence, divOk) -> boolean
function relaxCustom(s, mode, stop, trace) {
  setup(s);
  const n = s.sigma.length;
  const blocked = s.blocked;
  const shell = new Uint8Array(n);
  for (const x of s.dirichletCells) shell[x] = 1;
  const free = [];
  for (let x = 0; x < n; x++) if (blocked[x] === 0 && shell[x] === 0) free.push(x);
  const nf = free.length;
  const depth = 10;
  const dR = [], dG = []; // oldest first
  let gram = []; // gram[i][j] for history order
  let prevR = null, prevG = null;
  const r = new Float64Array(nf), g = new Float64Array(nf);
  let src = s.sigma, dst = s.scratch2;
  let sweeps = 0, residual = Infinity, divergence = Infinity, minResidual = Infinity;
  let extrap = 0, restarts = 0, drops = 0, sweepMs = 0, extrapMs = 0;
  const firsts = { res1e6: null, res1e9: null, div1e7: null };
  let lastInj = 0, lastExch = 0, lastDrift = 0;
  while (sweeps < s.relaxMaxSweeps) {
    const ts = performance.now();
    const [maxAbs, inj, exch, , drift, driftLimit] = s.sweep(src, dst);
    sweepMs += performance.now() - ts;
    sweeps++;
    residual = maxAbs / sigInf;
    if (drift === null || !Number.isFinite(drift) || !Number.isFinite(driftLimit) || driftLimit < 0) throw new Error("drift nonfinite");
    if (Math.abs(drift) > driftLimit) throw new Error(`drift bound exceeded at sweep ${sweeps}`);
    divergence = Math.abs(inj + drift - exch) / Math.max(Math.abs(exch), 1e-300);
    lastInj = inj; lastExch = exch; lastDrift = drift;
    const tmp = src; src = dst; dst = tmp; // src = output g, dst = input x
    const divOk = divergence < s.divTol;
    if (firsts.res1e6 === null && residual < 1e-6) firsts.res1e6 = { sweeps, residual, divergence };
    if (firsts.res1e9 === null && residual < 1e-9) firsts.res1e9 = { sweeps, residual, divergence };
    if (firsts.div1e7 === null && divOk) firsts.div1e7 = { sweeps, residual, divergence };
    if (trace && (sweeps <= 3 || sweeps % 500 === 0)) trace.push([sweeps, residual, divergence]);
    if (stop(residual, divergence, divOk)) break;
    if (mode !== "anderson" || sweeps >= s.relaxMaxSweeps) { minResidual = Math.min(minResidual, residual); continue; }
    const te = performance.now();
    for (let q = 0; q < nf; q++) { const x = free[q]; g[q] = src[x]; r[q] = src[x] - dst[x]; }
    let restart = residual > 100 * minResidual;
    minResidual = Math.min(minResidual, residual);
    if (restart) {
      restarts++; dR.length = 0; dG.length = 0; gram = [];
      prevR = Float64Array.from(r); prevG = Float64Array.from(g);
      extrapMs += performance.now() - te;
      continue; // next input is this sweep's output
    }
    if (prevR !== null) {
      const nr = new Float64Array(nf), ng = new Float64Array(nf);
      for (let q = 0; q < nf; q++) { nr[q] = r[q] - prevR[q]; ng[q] = g[q] - prevG[q]; }
      if (dR.length === depth) { dR.shift(); dG.shift(); gram.shift(); for (const row of gram) row.shift(); }
      const row = [];
      for (let i = 0; i < dR.length; i++) { let sum = 0; const v = dR[i]; for (let q = 0; q < nf; q++) sum += v[q] * nr[q]; row.push(sum); gram[i].push(sum); }
      let self = 0; for (let q = 0; q < nf; q++) self += nr[q] * nr[q]; row.push(self);
      gram.push(row); dR.push(nr); dG.push(ng);
    }
    if (prevR === null) { prevR = new Float64Array(nf); prevG = new Float64Array(nf); }
    prevR.set(r); prevG.set(g);
    if (process.env.FULLGRAM === "1") { for (let i = 0; i < dR.length; i++) for (let j = 0; j <= i; j++) { let sum = 0; const a = dR[i], b = dR[j]; for (let q = 0; q < nf; q++) sum += a[q] * b[q]; gram[i][j] = sum; gram[j][i] = sum; } }
    // Solve normal equations by Cholesky; drop the oldest while a pivot is not above 1e-8 of its diagonal.
    let gamma = null;
    while (dR.length > 0) {
      const m = dR.length;
      const L = Array.from({ length: m }, () => new Float64Array(m));
      let ok = true;
      for (let i = 0; i < m && ok; i++) {
        for (let j = 0; j <= i; j++) {
          let sum = gram[i][j];
          for (let k = 0; k < j; k++) sum -= L[i][k] * L[j][k];
          if (i === j) { if (!(sum > 1e-8 * gram[i][i])) { ok = false; break; } L[i][i] = Math.sqrt(sum); }
          else L[i][j] = sum / L[j][j];
        }
      }
      if (!ok) { drops++; dR.shift(); dG.shift(); gram.shift(); for (const row of gram) row.shift(); continue; }
      const rhs = new Float64Array(m);
      for (let i = 0; i < m; i++) { let sum = 0; const v = dR[i]; for (let q = 0; q < nf; q++) sum += v[q] * r[q]; rhs[i] = sum; }
      const y = new Float64Array(m);
      for (let i = 0; i < m; i++) { let sum = rhs[i]; for (let k = 0; k < i; k++) sum -= L[i][k] * y[k]; y[i] = sum / L[i][i]; }
      gamma = new Float64Array(m);
      for (let i = m - 1; i >= 0; i--) { let sum = y[i]; for (let k = i + 1; k < m; k++) sum -= L[k][i] * gamma[k]; gamma[i] = sum / L[i][i]; }
      break;
    }
    if (gamma !== null) {
      let finite = true;
      const m = gamma.length;
      const next = new Float64Array(nf);
      for (let q = 0; q < nf; q++) {
        let v = g[q];
        for (let i = 0; i < m; i++) v -= gamma[i] * dG[i][q];
        next[q] = v;
        if (!Number.isFinite(v)) finite = false;
      }
      if (!finite) { restarts++; dR.length = 0; dG.length = 0; gram = []; }
      else { for (let q = 0; q < nf; q++) src[free[q]] = next[q]; extrap++; }
    }
    extrapMs += performance.now() - te;
  }
  if (src !== s.sigma) s.sigma.set(src);
  return { sweeps, residual, divergence, extrap, restarts, drops, sweepMs, extrapMs, firsts,
    inj: lastInj, exch: lastExch, drift: lastDrift, nf };
}

function maxDiff(a, b) { let m = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d > m) m = d; } return m; }
function maxDiffBoundary(sa, sb) {
  let m = 0; for (const x of sa.boundaryList) { const d = Math.abs(sa.boundarySigma[x] - sb.boundarySigma[x]); if (d > m) m = d; } return m;
}

const P = fresh();
let tp = performance.now();
const pr = P.relaxField();
const pWall = (performance.now() - tp) / 1000;
console.log("P", JSON.stringify({ sweeps: pr.sweeps, residual: pr.residual, div: pr.divergenceResidual, conv: pr.converged, wall: pWall, msPerSweep: 1000 * pWall / pr.sweeps }));

const T = fresh();
const traceT = [];
const tr = relaxCustom(T, "plain", (res, div, ok) => res < 1e-9 && ok, traceT);
console.log("T", JSON.stringify({ sweeps: tr.sweeps, residual: tr.residual, div: tr.divergence, firsts: tr.firsts,
  equalsP: maxDiff(T.sigma, P.sigma) === 0 }));
console.log("Ttrace", JSON.stringify(traceT.slice(0, 40)));

const runs = process.env.ONLYA === "1" ? [["A", "anderson", (res, div, ok) => res < 1e-9 && ok]] : [
  ["A", "anderson", (res, div, ok) => res < 1e-9 && ok],
  ["Mk", "anderson", (res, div, ok) => res < 1e-6 && ok],
  ["Md", "anderson", (res) => res < 1e-6],
  ["PlainStop1e6", "plain", (res) => res < 1e-6],
];
for (const [name, mode, stop] of runs) {
  const S = fresh();
  const out = relaxCustom(S, mode, stop, null);
  console.log(name, JSON.stringify({ sweeps: out.sweeps, residual: out.residual, div: out.divergence,
    extrap: out.extrap, restarts: out.restarts, drops: out.drops, msPerSweep: out.sweepMs / out.sweeps,
    msExtrapPerIter: out.extrap ? out.extrapMs / out.extrap : 0, nfree: out.nf, firsts: out.firsts,
    fieldVsP_rel: maxDiff(S.sigma, P.sigma) / sigInf, boundaryVsP_rel: maxDiffBoundary(S, P) / sigInf,
    sweepRatioPoverThis: pr.sweeps / out.sweeps,
    wallRatioPoverThis: (pWall * 1000) / (out.sweepMs + out.extrapMs) }));
}

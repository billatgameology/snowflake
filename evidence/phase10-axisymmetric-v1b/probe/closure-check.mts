// V1b DESIGN PROBE, SCRATCH ONLY. Checks of the face closure before it is trusted:
// units identity, prepared-law identity, reduction to the registered constant closure,
// bitwise operator identity in the constant case, monotonicity/uniqueness, Jacobian by differences.
import * as L from "./lib.mts";

const { PHYS, lb, axi } = L;
const out: string[] = [];
const log = (s: string): void => {
  out.push(s);
  console.log(s);
};

log(`physics: D ${PHYS.diffusivityM2S} m2/s, c_sat ${PHYS.cSatPerM3} /m3, X0 ${PHYS.kineticLengthM} m, vKin ${PHYS.vKinMS} m/s, C_ICE ${PHYS.cIcePerM3}`);
log(`identity D c_sat / (C_ICE vKin X0) = ${(PHYS.diffusivityM2S * PHYS.cSatPerM3) / (PHYS.cIcePerM3 * PHYS.vKinMS * PHYS.kineticLengthM)} (so C_ICE vKin alphaHK s = D c_sat alphaHK s / X0)`);
log(`M1 at -15 C: sigma0 basal ${L.sigma0Of("basal")}, prism ${L.sigma0Of("prism")}; prefactors ${L.PREP.basalPrefactor}, ${L.PREP.prismPrefactor}`);

// 1. Prepared law is bit-identical to core's alphaHK on a sweep.
let mismatches = 0;
for (const facet of ["basal", "prism"]) {
  for (let k = -2000; k <= 2000; k++) {
    const s = 0.0125 * Math.exp(k / 300) * (k % 2 === 0 ? 1 : -1);
    const a = lb.alphaHK(facet, L.TEMP_C, s, "M1");
    const b = L.law(facet, s);
    if (!Object.is(a, b)) mismatches++;
  }
}
log(`alphaHKFromPrepared vs alphaHK, 8002 values incl. negative s: ${mismatches} mismatches`);

// 2. Reduction to the registered closure with a constant coefficient: solve the same continuity
//    (sigmaP - s)/(h/2) = a s/(F X0) by the same bisection, then compare the face flux with
//    c_sat D A sigmaP / (h/2 + F X0/a) (kinetics.ts crystalFaceConductance).
let worstConst = 0;
for (const a of [1, 0.1, 0.01, 0.0161770, 0.1957239]) {
  for (const hHalf of [0.35e-6, 0.175e-6, 0.0875e-6, 0.14e-6, 0.07e-6]) {
    for (const F of [1, 1.1, 1.2649, Math.SQRT2]) {
      for (const sigmaP of [0.001, 0.0062, 0.0099]) {
        const kin = F * PHYS.kineticLengthM;
        const g = (s: number): number => (sigmaP - s) / hHalf - (a * s) / kin;
        let lo = 0;
        let hi = sigmaP;
        for (;;) {
          const mid = 0.5 * (lo + hi);
          if (mid === lo || mid === hi) break;
          if (g(mid) > 0) lo = mid;
          else hi = mid;
        }
        const s = Math.abs(g(lo)) <= Math.abs(g(hi)) ? lo : hi;
        const area = 1e-12;
        const fluxKinetic = (PHYS.diffusivityM2S * area * a * s) / kin; // per c_sat
        const fluxRegistered = L.faceConductance(area, hHalf, F, a) * sigmaP;
        const fluxClosed = (PHYS.diffusivityM2S * area * sigmaP) / (hHalf + kin / a);
        worstConst = Math.max(worstConst, Math.abs(fluxKinetic / fluxRegistered - 1), Math.abs(fluxClosed / fluxRegistered - 1));
      }
    }
  }
}
log(`constant coefficient: face-closure flux vs registered D A sigmaP/(h/2 + F X0/alphaHK): worst relative difference ${worstConst.toExponential(3)} over 300 cases`);

// 3. Nonlinear root: G_eff = D A/(h/2 + F X0/alphaHK(s_f)) equals the kinetic-side and diffusive-side fluxes over sigmaP.
let worstRoot = 0;
let worstDiff = 0;
let maxSteps = 0;
for (const facet of ["basal", "prism"]) {
  for (const hHalf of [0.35e-6, 0.175e-6, 0.14e-6, 0.0875e-6, 0.07e-6]) {
    for (const F of [1, 1.2, Math.SQRT2]) {
      for (const sigmaP of [1e-4, 0.001, 0.0012, 0.003, 0.0062, 0.0099]) {
        const root = L.faceValue(facet, sigmaP, F, hHalf);
        maxSteps = Math.max(maxSteps, root.steps);
        const s = root.s;
        const a = L.law(facet, s);
        const area = 1e-12;
        const gEff = L.faceConductance(area, hHalf, F, a);
        const kineticFlux = (PHYS.diffusivityM2S * area * a * s) / (F * PHYS.kineticLengthM);
        const diffusiveFlux = (PHYS.diffusivityM2S * area * (sigmaP - s)) / hHalf;
        worstRoot = Math.max(worstRoot, Math.abs((gEff * sigmaP) / kineticFlux - 1));
        // Diffusive side is exact only up to the cancellation in sigmaP - s; skip the degenerate
        // sigmaP = 1e-4 basal case where alphaHK ~ exp(-254) and the root is sigmaP itself.
        if (s < sigmaP) worstDiff = Math.max(worstDiff, Math.abs(diffusiveFlux / kineticFlux - 1));
        // Monotone on [0, sigmaP]: left side falls, right side rises; check on a sweep and that root is inside.
        // At sigmaP 1e-4 basal alphaHK ~ exp(-254): the root rounds to sigmaP itself (fully kinetic face).
        if (!(s > 0 && s <= sigmaP)) throw new Error("root outside (0, sigmaP]");
      }
    }
  }
}
log(`nonlinear root: G_eff sigmaP vs kinetic-side flux worst ${worstRoot.toExponential(3)}; diffusive vs kinetic side worst ${worstDiff.toExponential(3)}; bisection steps at most ${maxSteps}`);
let nonMonotone = 0;
for (const facet of ["basal", "prism"]) {
  for (const F of [1, Math.SQRT2]) {
    const sigmaP = 0.0062;
    const hHalf = 0.0875e-6;
    let prev = Infinity;
    for (let k = 1; k <= 20000; k++) {
      const s = (sigmaP * k) / 20000;
      const right = (L.law(facet, s) * s) / (F * PHYS.kineticLengthM);
      const g = (sigmaP - s) / hHalf - right;
      if (!(g < prev)) nonMonotone++;
      prev = g;
    }
  }
}
log(`g(s) = (sigmaP - s)/(h/2) - alphaHK(s) s/(F X0) strictly decreasing on 20000-point sweeps: ${nonMonotone} violations`);

// 4. Operator identity with the registered assembly in the constant case.
for (const n of [8, 16, 32]) {
  const { grid, filled } = L.staticSphere(n);
  const ctx = L.makeCtx(grid, filled);
  for (const a of [0.1, 0.0161770351, 0.19572]) {
    const reg = axi.assembleOperator(grid, filled, PHYS, { kind: "constant", alphaHK: a }, L.MONOPOLE, L.SIGMA_INF);
    const coef = new Float64Array(ctx.cells.length).fill(a);
    const mine = L.opFromCrystal(ctx, L.crystalFromCoef(ctx, coef));
    let diff = 0;
    for (const name of ["diag", "rhs", "crystalG", "offW", "offE", "offS", "offN", "outerG"]) {
      for (let p = 0; p < reg.n; p++) if (!Object.is(reg[name][p], mine[name][p])) diff++;
    }
    log(`n ${n} alphaHK ${a}: probe operator vs assembleOperator constant arm, entries differing bitwise: ${diff} (boundary cells ${ctx.cells.length}, kink cells ${ctx.cells.filter((c) => c.areas.length > 1).length})`);
  }
}

// 5. Jacobian against central differences of Q(sigma) for the face closure and the cell control.
{
  const { grid, filled } = L.staticSphere(16);
  const ctx = L.makeCtx(grid, filled);
  for (const facet of ["basal", "prism"]) {
    for (const mode of ["face", "faceNoF", "cell"] as const) {
      const u = new Float64Array(ctx.base.n);
      for (const c of ctx.cells) u[c.p] = (facet === "basal" ? 0.0062 : 0.0012) - L.SIGMA_INF;
      const cl = L.closure(ctx, facet, mode, u);
      let worst = 0;
      for (let k = 0; k < ctx.cells.length; k += 7) {
        const p = ctx.cells[k].p;
        const sigma = u[p] + L.SIGMA_INF;
        const d = sigma * 1e-6;
        const up = Float64Array.from(u);
        const dn = Float64Array.from(u);
        up[p] += d;
        dn[p] -= d;
        const qp = L.closure(ctx, facet, mode, up).G[k] * (sigma + d);
        const qm = L.closure(ctx, facet, mode, dn).G[k] * (sigma - d);
        const fd = (qp - qm) / (2 * d);
        worst = Math.max(worst, Math.abs(cl.J[k] / fd - 1));
      }
      log(`Jacobian ${facet} ${mode}: analytic dQ/dsigma vs central difference, worst relative ${worst.toExponential(2)}`);
    }
  }
}

// 6. Scalar Picard factor of the reference sphere, and the closure's local face numbers.
for (const facet of ["basal", "prism"]) {
  const ref = L.sphereTotal(facet, L.R_NOM);
  const s0 = L.sigma0Of(facet);
  const lambda = (ref.B / (1 + ref.B)) * (s0 / ref.s);
  log(`${facet} at R 5.6 um: s ${ref.s}, alphaHK(s) ${ref.alphaHK}, B ${ref.B}, sigma0/s ${s0 / ref.s}; scalar Picard map derivative -${lambda.toFixed(4)} (plain Picard ${lambda > 1 ? "DIVERGES" : "contracts"}); best fixed under-relaxation 1/(1+lambda) = ${(1 / (1 + lambda)).toFixed(4)}`);
  for (const n of [8, 16, 32]) {
    const hHalf = (0.5 * L.R_NOM) / n;
    for (const F of [1, Math.SQRT2]) {
      const root = L.faceValue(facet, ref.s / 0.99, F, hHalf);
      const kinShare = (F * L.PHYS.kineticLengthM) / L.law(facet, root.s) / (hHalf + (F * L.PHYS.kineticLengthM) / L.law(facet, root.s));
      log(`   n ${n} F ${F.toFixed(4)}: s_f/sigma_P ${(root.s / (ref.s / 0.99)).toFixed(5)}, kinetic share of the face's own resistance ${kinShare.toFixed(5)}, alphaHK(sigma_P)/alphaHK(s_f) ${(L.law(facet, ref.s / 0.99) / L.law(facet, root.s)).toFixed(5)}`);
    }
  }
}

const fs = await import("node:fs");
fs.writeFileSync(new URL("./closure-check.log", import.meta.url), out.join("\n") + "\n");

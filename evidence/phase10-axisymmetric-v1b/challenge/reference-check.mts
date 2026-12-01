// CHALLENGE SCRATCH (numerics role). Independent checks of the V1b references (draft item 5):
//  (1) the static surface value s* by scalar Newton from a different start vs the probe's bisection,
//      and its residual sign change at adjacent doubles;
//  (2) the growth time t(1.5 R0) by RK4 integration of dR/dt = vKin alphaHK(s(R)) s(R) in TIME (not a
//      quadrature in R), with step halving, vs the probe's 64-point Gauss-Legendre in R and its
//      substitution in s;
//  (3) core's identity D c_sat = C_ICE vKin X0 in float64.
// Radii: the nominal 5.6 um and the probe's 8/16/32-cell growth start radii (not held-out rows).
import * as L from "file:///C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v1b-probe/lib.mts";

const out: string[] = [];
const log = (s: string): void => {
  out.push(s);
  console.log(s);
};
const X0 = L.PHYS.kineticLengthM;
const P = L.PHYS;
log(`identity D c_sat / (C_ICE vKin X0) - 1 = ${(P.diffusivityM2S * P.cSatPerM3) / (P.cIcePerM3 * P.vKinMS * X0) - 1}`);

function sigma0(facet: string): number {
  return L.sigma0Of(facet);
}
function a(facet: string, s: number): number {
  return L.lb.alphaHK(facet, L.TEMP_C, s, "M1");
}
function newtonS(facet: string, R: number): number {
  let s = 0.5 * L.SIGMA_INF;
  for (let it = 0; it < 200; it++) {
    const f = s * (1 + (R / X0) * a(facet, s)) - L.SIGMA_INF;
    const fp = 1 + (R / X0) * a(facet, s) * (1 + sigma0(facet) / s);
    const next = s - f / fp;
    if (next === s) break;
    s = next;
  }
  return s;
}
function vOf(facet: string, R: number): number {
  const s = L.sphereSurface(facet, R);
  return P.vKinMS * a(facet, s) * s;
}
function rk4Time(facet: string, r0: number, r1: number, steps: number): number {
  // Integrate dR/dt = v(R) with a fixed dt chosen from the GL estimate; find the crossing by Hermite interpolation.
  const tEst = L.growthTimeNonlinear(facet, r0, r1, 64);
  const dt = (1.02 * tEst) / steps;
  let t = 0;
  let R = r0;
  for (let k = 0; k < steps; k++) {
    const k1 = vOf(facet, R);
    const k2 = vOf(facet, R + 0.5 * dt * k1);
    const k3 = vOf(facet, R + 0.5 * dt * k2);
    const k4 = vOf(facet, R + dt * k3);
    const Rn = R + (dt / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    if (Rn >= r1) {
      // Cubic Hermite in t on [t, t + dt] with endpoint slopes v(R), v(Rn); solve H(theta) = r1 by bisection.
      const v0 = k1;
      const v1 = vOf(facet, Rn);
      const H = (th: number): number => {
        const h00 = 2 * th ** 3 - 3 * th ** 2 + 1;
        const h10 = th ** 3 - 2 * th ** 2 + th;
        const h01 = -2 * th ** 3 + 3 * th ** 2;
        const h11 = th ** 3 - th ** 2;
        return h00 * R + h10 * dt * v0 + h01 * Rn + h11 * dt * v1;
      };
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 200; i++) {
        const mid = 0.5 * (lo + hi);
        if (mid === lo || mid === hi) break;
        if (H(mid) < r1) lo = mid;
        else hi = mid;
      }
      return t + 0.5 * (lo + hi) * dt;
    }
    R = Rn;
    t += dt;
  }
  throw new Error("target not reached");
}

for (const facet of ["basal", "prism"]) {
  for (const R of [5.6e-6, 5.6e-6 * 1.25, 5.6e-6 * 1.5]) {
    const sb = L.sphereSurface(facet, R);
    const sn = newtonS(facet, R);
    const f = (s: number): number => s * (1 + (R / X0) * a(facet, s)) - L.SIGMA_INF;
    const up = sb + Number.EPSILON * sb;
    const prev = sb - Number.EPSILON * sb;
    log(`${facet} R ${(R * 1e6).toFixed(3)} um: s* bisection ${sb.toPrecision(17)}, Newton ${sn.toPrecision(17)}, rel diff ${(sn / sb - 1).toExponential(2)}; f(s*) ${f(sb).toExponential(2)}, f(s*(1-eps)) ${f(prev).toExponential(2)}, f(s*(1+eps)) ${f(up).toExponential(2)}`);
  }
  for (const r0 of [5.6e-6]) {
    const r1 = 1.5 * r0;
    const gl = L.growthTimeNonlinear(facet, r0, r1, 64);
    const sub = L.growthTimeBySubstitution(facet, r0, r1, 64);
    const rkA = rk4Time(facet, r0, r1, 2000);
    const rkB = rk4Time(facet, r0, r1, 4000);
    const rich = rkB + (rkB - rkA) / 15;
    log(
      `${facet} growth ${(r0 * 1e6).toFixed(3)} -> ${(r1 * 1e6).toFixed(3)} um: GL64 ${gl.toPrecision(15)} s; substitution ${(sub / gl - 1).toExponential(2)}; ` +
        `RK4 in time 2000 steps ${(rkA / gl - 1).toExponential(2)}, 4000 steps ${(rkB / gl - 1).toExponential(2)}, Richardson ${(rich / gl - 1).toExponential(2)}`,
    );
  }
}
const fs = await import("node:fs");
fs.writeFileSync(new URL("./reference-check.log", import.meta.url), out.join("\n") + "\n");

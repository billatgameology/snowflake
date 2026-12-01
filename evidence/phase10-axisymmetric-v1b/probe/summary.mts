// V1b DESIGN PROBE, SCRATCH ONLY. Collects static-8-16-32-20-40.json and growth-*.json into one table.
import { readFileSync, existsSync, writeFileSync } from "node:fs";

const dir = new URL("./", import.meta.url);
const read = (name: string): any => (existsSync(new URL(name, dir)) ? JSON.parse(readFileSync(new URL(name, dir), "utf8")) : null);
const pct = (x: number | null | undefined, d = 4): string => (x === null || x === undefined ? "-" : `${x >= 0 ? "+" : ""}${(x * 100).toFixed(d)}%`);
const e = (x: number | null | undefined, d = 2): string => (x === null || x === undefined ? "-" : x.toExponential(d));
const lines: string[] = [];
const log = (s: string): void => {
  lines.push(s);
  console.log(s);
};

const stat = read("static-8-16-32-20-40.json") as any[];
log("STATIC (5.6 um sphere, -15 C, 101325 Pa, sigma_inf 0.01, monopole at 200 R; error = solver total / reference - 1)");
log("n  facet | ref s        alphaHK(s)  kin.share | NONLINEAR err   x n     | CONST@ref err  | NL-CONST | s_f spread  aHK max/min | solves PCG its wall s | ctl sigma_P  ctl F=1   ctl sigma_inf  absorber");
for (const r of [...stat].sort((a, b) => a.n - b.n || a.facet.localeCompare(b.facet))) {
  log(
    `${String(r.n).padStart(2)} ${r.facet.padEnd(5)} | ${r.reference.s.toPrecision(7)}  ${r.reference.alphaHK.toPrecision(5)}  ${r.reference.kineticShare.toFixed(4)}    | ${pct(r.nonlinear.error).padStart(9)}  ${r.nonlinear.errorTimesN.toFixed(4).padStart(7)} | ${pct(r.constantAtReference.error).padStart(9)}      | ${pct(r.nonlinear.error - r.constantAtReference.error).padStart(8)} | ${pct(r.nonlinear.sFace.spreadOverRef, 2).padStart(8)}   ${r.nonlinear.alphaHK.ratio.toFixed(4)}      | ${String(r.nonlinear.solves).padStart(2)}  ${String(r.nonlinear.innerIterations).padStart(5)}  ${r.nonlinear.wallS.toFixed(2)} | ${pct(r.controls.alphaAtCell, 3).padStart(8)}  ${pct(r.controls.noAreaFactor, 3).padStart(8)}  ${pct(r.controls.alphaAtSigmaInf.error, 3).padStart(9)}  ${pct(r.controls.perfectAbsorber, 3).padStart(9)}`,
  );
}
log("");
log("STATIC convergence: final scaled (outer test 1e-12), 1-norm uptake bound, balance; second start (absorber field) uptake agreement; loose design (1e-11) and exact-inner variants");
for (const r of [...stat].sort((a, b) => a.n - b.n || a.facet.localeCompare(b.facet))) {
  log(
    `${String(r.n).padStart(2)} ${r.facet.padEnd(5)} | scaled ${e(r.nonlinear.scaled)}  bound ${e(r.nonlinear.oneNormBound)}  balance ${e(r.nonlinear.balance)} | 2nd start ${r.nonlinear.secondStart.solves} solves ${r.nonlinear.secondStart.inner} its agree ${e(r.nonlinear.secondStart.uptakeAgreement)} | loose ${r.nonlinear.loose.solves} solves ${r.nonlinear.loose.inner} its agree ${e(r.nonlinear.loose.uptakeAgreement)} | exact-inner ${r.nonlinear.exactInner.solves} solves ${r.nonlinear.exactInner.inner} its`,
  );
}

log("");
log("GROWTH to 1.5 R0 (time-to-size error = solver / reference - 1)");
log("n  facet | NONLINEAR err  x n     events solves PCG its  max/event  maxScaled  maxBound   ledger     partial  compact  uptake ratio mean (min..max) wall s | CONST(alphaHK at 1.25 R0) err  x n    | NL-CONST");
for (const n of [8, 16, 32]) {
  for (const facet of ["basal", "prism"]) {
    const g = read(`growth-${n}-${facet}-nonlinear.json`);
    const c = read(`growth-${n}-${facet}-constant.json`);
    if (g === null) {
      log(`${String(n).padStart(2)} ${facet.padEnd(5)} | (not run)`);
      continue;
    }
    log(
      `${String(n).padStart(2)} ${facet.padEnd(5)} | ${pct(g.error).padStart(9)}  ${g.errorTimesN.toFixed(4)}  ${String(g.events).padStart(5)}  ${String(g.solvesTotal).padStart(5)}  ${String(g.itsTotal).padStart(7)}  ${g.maxSolvesPerEvent}/${g.maxItsPerEvent}  ${e(g.maxScaled)}  ${e(g.maxOneNormBound)}  ${e(g.ledgerImbalanceOverStart, 1)}  ${g.meanPartialFillCells.toFixed(3)}  ${g.compact.compact} (${g.compact.polarCells}/${g.compact.equatorialCells}, ${g.compact.enclosed})  ${g.uptakeRatio.mean.toFixed(6)} (${g.uptakeRatio.min.toFixed(4)}..${g.uptakeRatio.max.toFixed(4)})  ${g.wallS.toFixed(1)} | ${c === null ? "-" : `${pct(c.error)} a ${c.alphaHK.toPrecision(5)}  ${c.errorTimesN.toFixed(4)}  (${c.wallS.toFixed(1)} s)`} | ${c === null ? "-" : pct(g.error - c.error)}`,
    );
    log(`          reference t ${g.reference.tRefS.toPrecision(12)} s, s(R0) ${g.reference.s0.toPrecision(7)}, s(1.5 R0) ${g.reference.s1.toPrecision(7)}; GL64 vs substitution ${e(g.reference.relDiffSubstitution)}, GL32 vs GL64 ${e(g.reference.nodes32RelDiff)}; restarts ${g.restartsTotal}, damped steps ${g.dampedSteps}`);
  }
}
for (const facet of ["basal", "prism"]) {
  const a = read(`growth-32-${facet}-nonlinear.json`);
  const b = read(`growth-32-${facet}-nonlinear-loose.json`);
  if (a !== null && b !== null) {
    log(
      `32 ${facet} design D (outer 1e-12, inner 0.5x) vs loose (outer 1e-11, inner 0.1x): time rel diff ${e(b.timeToTargetS / a.timeToTargetS - 1)}; solves ${a.solvesTotal} vs ${b.solvesTotal}; PCG its ${a.itsTotal} vs ${b.itsTotal}; restarts ${a.restartsTotal} vs ${b.restartsTotal}; max outer measure ${e(a.maxScaled)} vs ${e(b.maxScaled)}; max 1-norm bound ${e(a.maxOneNormBound)} vs ${e(b.maxOneNormBound)}; wall ${a.wallS.toFixed(1)} vs ${b.wallS.toFixed(1)} s`,
    );
  }
}
for (const f of ["growth-8-0.0161-fixed.json", "growth-16-0.1957-fixed.json"]) {
  const x = read(f);
  if (x !== null) log(`implementation check ${f}: this loop vs growCrystal, constant alphaHK ${x.alphaHK}: time ${x.mineTime} vs ${x.registeredTime} (rel ${e(x.relDiff)}), events ${x.mineEvents} vs ${x.registeredEvents}`);
}
writeFileSync(new URL("./summary.txt", dir), lines.join("\n") + "\n");

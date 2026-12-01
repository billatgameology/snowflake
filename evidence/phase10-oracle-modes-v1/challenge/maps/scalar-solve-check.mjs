// Scratch only: a scalar copy of LKSolver.solveAggregateBoundary (solver-cpu/src/lk-solver.ts
// lines 1727-1770 at 3fc5a80) with a pluggable coefficient, to confirm where the existing solve
// throws at the rough-site zero crossing and what decision 0065 item 8's candidate check returns.
// Not a test of the repository; reads no repository file.

const MIN = Number.MIN_VALUE;

function solve(sigmaOpp, ratio, coefficientAt, completeOption) {
  if (sigmaOpp <= 0) return { alphaHK: 0, sigmaB: sigmaOpp, path: "nonpositive" };
  const iterationTolerance = Math.max(1e-13 * sigmaOpp, MIN);
  let sigmaBoundary = sigmaOpp;
  let previous = NaN;
  for (let iteration = 0; iteration < 60; iteration++) {
    const coefficient = coefficientAt(sigmaBoundary);
    const next = sigmaOpp / (1 + coefficient * ratio);
    if (Math.abs(next - sigmaBoundary) <= iterationTolerance) {
      previous = sigmaBoundary;
      sigmaBoundary = next;
      break;
    }
    sigmaBoundary = 0.5 * (sigmaBoundary + next);
  }
  const alphaHKBoundary = coefficientAt(sigmaBoundary);
  const solved = sigmaOpp / (1 + alphaHKBoundary * ratio);
  const residualTolerance = Math.max(1e-9 * sigmaOpp, MIN);
  if (Math.abs(solved - sigmaBoundary) > residualTolerance) {
    if (completeOption && sigmaBoundary === 0 && sigmaOpp > 0) {
      const candidateCoefficient = coefficientAt(MIN);
      const candidateMap = sigmaOpp / (1 + candidateCoefficient * ratio);
      if (Math.abs(candidateMap - MIN) <= residualTolerance) {
        return { alphaHK: candidateCoefficient, sigmaB: candidateMap, path: "completed", previous };
      }
    }
    return { throws: true, solved, iterate: sigmaBoundary, previous };
  }
  return { alphaHK: alphaHKBoundary, sigmaB: solved, path: "ok", previous };
}

// Production rough-site coefficient: 1 at positive sigma, 0 at sigma <= 0 (core/src/libbrecht.ts 457-458).
const rough = (s) => (s <= 0 ? 0 : 1);

const rows = [];
for (const ratio of [2.9, 3, 4.905101796449186, 4.909672761746783, 7, 12.1, 14, 100]) {
  const results = [];
  for (let k = 1; k <= 12; k++) {
    const off = solve(k * MIN, ratio, rough, false);
    const on = solve(k * MIN, ratio, rough, true);
    results.push(`${k}:${off.throws ? "THROW" : off.path}->${on.throws ? "THROW" : on.path}` +
      (on.path === "completed" ? `(a=${on.alphaHK},sb=${on.sigmaB / MIN}ulp,prev=${on.previous / MIN}ulp)` : ""));
  }
  rows.push(`ratio ${ratio}: ${results.join(" ")}`);
}
console.log(rows.join("\n"));

// Test (iv) residual-too-large control: coefficient 1 at positive values, 0 at zero AND at the
// candidate call. Model "the candidate call" as the first call with argument MIN after the
// iteration accepted 0 (a closure that changes between calls).
function controlCoefficient() {
  let acceptedZero = false;
  return (s) => {
    if (s === 0) { acceptedZero = true; return 0; }
    if (acceptedZero && s === MIN) return 0; // the candidate call
    return 1;
  };
}
for (const ratio of [7, 10]) {
  for (const k of [2, 4]) {
    const r = solve(k * MIN, ratio, controlCoefficient(), true);
    console.log(`control ratio ${ratio} input ${k}ulp: ${r.throws ? `THROW solved=${r.solved / MIN}ulp iterate=${r.iterate}` : r.path}`);
  }
}

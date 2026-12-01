// SCRATCH self-test of the V4 probe extension (not evidence).
// On the start cylinder (r 2 um, half-length 4 um, -5 C, 101325 Pa, sigma_inf 0.01, core 6.4 x 10.4 um,
// monopole at 1200 um) at 0.4, 0.2 and 0.1 um, the first solve of each extension arm, taken through
// growV4 itself (t_end 1e-9 s, so the run stops after its first solve and no fill completes), against
// solver-axi's own steady solve from u = 0:
//  (a) uniform-facet basal M1, window F everywhere: bit for bit with solveSteady's Newton result
//      (field, surface values, Newton steps, inner iterations, uptake).
//  (b) constant alphaHK 0.1: bit for bit with solveSteady's constant-arm result; and the operator
//      rebuilt by a second route (crystalConductances with one coefficient 0.1 per cell and
//      operatorFromCrystal) equal entry by entry to assembleOperator's, with the same field from solvePcg.
// Usage: node selftest-ext.mts
import { axi, growV4, makeCase } from "./v4lib.mts";

const um = 1e-6;
const conditions = { tempC: -5, pressurePa: 101325, sigmaInfinity: 0.01 };
const outer = { side: "monopole", top: "monopole" };
const physics = axi.axiPhysics(conditions);

function differing(a: Float64Array, b: Float64Array): number {
  if (a.length !== b.length) return Infinity;
  let d = 0;
  for (let p = 0; p < a.length; p++) if (!Object.is(a[p], b[p])) d++;
  return d;
}

let failures = 0;
for (const hUm of [0.4, 0.2, 0.1]) {
  const base = {
    cellSizeM: hUm * um,
    sigmaInf: 0.01,
    tempC: -5,
    pressurePa: 101325,
    tEndS: 1e-9,
    radiusM: 2 * um,
    halfLengthM: 4 * um,
    coreRM: 6.4 * um,
    coreZM: 10.4 * um,
    extentM: 1200 * um,
    completionsPerSolve: 1,
  };
  const { grid, filled } = makeCase(base);
  const n = grid.nr * grid.nz;
  let ice = 0;
  for (let p = 0; p < n; p++) ice += filled[p] as number;
  console.log(`=== h ${hUm} um: grid ${grid.nr} x ${grid.nz} = ${n} cells, core ${grid.coreCellsR} x ${grid.coreCellsZ}, start cylinder ${ice} cells (${2 / hUm} x ${4 / hUm} expected ${(2 / hUm) * (4 / hUm)})`);

  // (a) uniform-facet basal.
  const mine = growV4({ ...base, arm: "uniform-facet" }) as any;
  const ref = axi.solveSteady({ grid, filled, arm: { kind: "uniform-facet", facet: "basal", set: "M1" }, conditions, outer }, ["zero"]);
  const refRes = ref.solves[0].result;
  const dU = differing(mine.final.field, refRes.u);
  const dS = differing(mine.final.surface, refRes.surface);
  const okA =
    mine.solves === 1 && mine.events === 0 && dU === 0 && dS === 0 && mine.newtonSteps === refRes.newtonSteps && mine.iterations === refRes.iterations && refRes.converged;
  if (!okA) failures++;
  console.log(
    `(a) uniform-facet basal, my growth path's first solve vs solveSteady (Newton): ${dU} of ${n} field entries differ, ${dS} surface values differ; ` +
      `Newton steps ${mine.newtonSteps} vs ${refRes.newtonSteps}, inner iterations ${mine.iterations} vs ${refRes.iterations}, restarts ${mine.restarts} vs ${refRes.restarts}; ` +
      `solver-axi outer measure ${refRes.relativeScaledResidual.toExponential(3)}, balance ${refRes.balance.toExponential(3)}, uptake ${refRes.uptake}; ${okA ? "BIT FOR BIT" : "MISMATCH"}`,
  );

  // (b) constant alphaHK 0.1.
  const mineK = growV4({ ...base, arm: "constant", constantAlphaHK: 0.1 }) as any;
  const constantArm = { kind: "constant", alphaHK: 0.1 };
  const refK = axi.solveSteady({ grid, filled, arm: constantArm, conditions, outer }, ["zero"]);
  const refKRes = refK.solves[0].result;
  const dUK = differing(mineK.final.field, refKRes.u);
  const okB = mineK.solves === 1 && mineK.events === 0 && dUK === 0 && mineK.iterations === refKRes.iterations && refKRes.converged;
  if (!okB) failures++;
  console.log(
    `(b) constant alphaHK 0.1, my growth path's first solve vs solveSteady (solvePcg): ${dUK} of ${n} field entries differ; iterations ${mineK.iterations} vs ${refKRes.iterations}, ` +
      `restarts ${mineK.restarts} vs ${refKRes.restarts}; solver-axi measure ${refKRes.relativeScaledResidual.toExponential(3)}, balance ${refKRes.balance.toExponential(3)}, uptake ${refKRes.uptake}; ${okB ? "BIT FOR BIT" : "MISMATCH"}`,
  );
  // Second route to the constant arm's operator.
  const op = axi.assembleOperator(grid, filled, physics, constantArm, outer, 0.01);
  const geometry = axi.assembleCrystalGeometry(grid, filled, physics, outer, 0.01);
  const coefficient = new Float64Array(n);
  for (const p of geometry.boundaryCells as Int32Array) coefficient[p] = 0.1;
  const g = axi.crystalConductances(geometry, physics, coefficient);
  const op2 = axi.operatorFromCrystal(geometry, constantArm, g, null);
  const dDiag = differing(op.diag, op2.diag);
  const dRhs = differing(op.rhs, op2.rhs);
  const dG = differing(op.crystalG, op2.crystalG);
  const dOff = differing(op.offW, op2.offW) + differing(op.offE, op2.offE) + differing(op.offS, op2.offS) + differing(op.offN, op2.offN);
  const u2 = axi.solvePcg(op2, new Float64Array(n)).u as Float64Array;
  const dU2 = differing(u2, refKRes.u);
  const okC = dDiag === 0 && dRhs === 0 && dG === 0 && dOff === 0 && dU2 === 0;
  if (!okC) failures++;
  console.log(
    `    second route (crystalConductances at 0.1 + operatorFromCrystal) vs assembleOperator: diag ${dDiag}, rhs ${dRhs}, crystalG ${dG}, off-diagonals ${dOff} entries differ; ` +
      `its solvePcg field differs in ${dU2} entries; boundary cells ${(geometry.boundaryCells as Int32Array).length}; ${okC ? "IDENTICAL" : "MISMATCH"}`,
  );
}
console.log(failures === 0 ? "selftest-ext: all checks pass" : `selftest-ext: ${failures} check(s) FAILED`);
process.exitCode = failures === 0 ? 0 : 1;

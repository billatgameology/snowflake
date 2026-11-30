// Executed mutation check of the balance policy's tests: each mutant changes one part of the
// implemented law or of the harness's reading; the listed test files must then fail. Each file
// touched is restored after every mutant and every file is verified against its original bytes
// at the end.
// Usage: node mutate-law.mjs <repoRoot> <out json>
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [root, outPath] = process.argv.slice(2);
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const SOLVER = 'solver-cpu/src/lk-solver.ts';
const REGISTRY = 'core/src/surface-policy.ts';
const STATIC = 'verification/known-answer/static-solve.ts';
const TABLE = 'verification/known-answer/table.ts';
const RUNNER = 'runner/src/main.ts';
const TESTS = [
  'core/test/surface-policy.test.ts',
  'solver-cpu/test/lk-balance-policy.test.ts',
  'solver-cpu/test/lk-balance-policy-negative-controls.test.ts',
  'solver-cpu/test/known-answer-balance.test.ts',
  'runner/test/grow-lk-balance-policy.test.ts',
];
const originals = new Map([SOLVER, REGISTRY, STATIC, TABLE, RUNNER].map((file) => [file, readFileSync(join(root, file))]));

// [name, file, [[from, to], ...]]
const mutants = [
  ['m1 fill omits A_b (the sink has it)', SOLVER, [[
    'rate = (balanceFacetArea(this.nTAtt[x], this.nZAtt[x]) * velocity) / this.dxM;',
    'rate = velocity / this.dxM;',
  ]]],
  ['m2 sink omits A_b (the fill has it)', SOLVER, [[
    '(3 / 14) * balanceFacetArea(this.nTAtt[index], this.nZAtt[index]) * (this.dxM / this.x0M);',
    '(3 / 14) * (this.dxM / this.x0M);',
  ]]],
  ['m3 coefficient evaluated at the candidate, not at the solved boundary value', SOLVER, [
    ['const next = sigmaCandidate / (1 + coefficient * sinkRatio);', 'const next = sigmaCandidate / (1 + this.cellAlphaHK(index, sigmaCandidate) * sinkRatio);'],
    ['const alphaHKBoundary = this.cellAlphaHK(index, sigmaBoundary);\n    const solved = sigmaCandidate / (1 + alphaHKBoundary * sinkRatio);', 'const alphaHKBoundary = this.cellAlphaHK(index, sigmaCandidate);\n    const solved = sigmaCandidate / (1 + alphaHKBoundary * sinkRatio);'],
  ]],
  ['m4a factor 1/7 instead of 3/14', SOLVER, [[
    '(3 / 14) * balanceFacetArea(this.nTAtt[index], this.nZAtt[index]) * (this.dxM / this.x0M);',
    '(1 / 7) * balanceFacetArea(this.nTAtt[index], this.nZAtt[index]) * (this.dxM / this.x0M);',
  ]]],
  ['m4b factor 3/7 instead of 3/14', SOLVER, [[
    '(3 / 14) * balanceFacetArea(this.nTAtt[index], this.nZAtt[index]) * (this.dxM / this.x0M);',
    '(3 / 7) * balanceFacetArea(this.nTAtt[index], this.nZAtt[index]) * (this.dxM / this.x0M);',
  ]]],
  ['m5a prism area also on [02]', REGISTRY, [[
    'return rawNT === 2 && rawNZ === 0 ? BALANCE_PRISM_FACET_AREA : 1;',
    'return (rawNT === 2 && rawNZ === 0) || (rawNT === 0 && rawNZ === 2) ? BALANCE_PRISM_FACET_AREA : 1;',
  ]]],
  ['m5b prism area also on [01]', REGISTRY, [[
    'return rawNT === 2 && rawNZ === 0 ? BALANCE_PRISM_FACET_AREA : 1;',
    'return (rawNT === 2 && rawNZ === 0) || (rawNT === 0 && rawNZ === 1) ? BALANCE_PRISM_FACET_AREA : 1;',
  ]]],
  ['m5c prism area on a clamped count (n_T of 2 or more, n_Z 0)', REGISTRY, [[
    'return rawNT === 2 && rawNZ === 0 ? BALANCE_PRISM_FACET_AREA : 1;',
    'return rawNT >= 2 && rawNZ === 0 ? BALANCE_PRISM_FACET_AREA : 1;',
  ]]],
  ['m6 boundary value from the opposing pixel, as aggregate-hv-g1h1-v4, under the new name', SOLVER, [[
    'if (this.boundaryPixelBalance) {\n      // Decision 0064. Each pixel is solved from its OWN candidate',
    'if (false) {\n      // Decision 0064. Each pixel is solved from its OWN candidate',
  ]]],
  ['m7 drift meter not applied under the new policy', REGISTRY, [[
    'return usesBoundaryPixelBalance(policy) || executedPolicyMetersSmootherDrift(policy);',
    'return executedPolicyMetersSmootherDrift(policy as never);',
  ]]],
  ['m8 noise in the sink coefficient but not in the fill', SOLVER, [[
    'const velocity = this.boundaryAlphaHK[x] * this.vKinMS * this.boundarySigma[x];\n        rate = (balanceFacetArea(',
    'const velocity = (this.noiseEpsilon > 0 ? this.boundaryAlphaHK[x] / (1 - this.noiseEpsilon * randomBit(this.rngSeed, x, this.tick, STREAM_NOISE_ALPHA_HK)) : this.boundaryAlphaHK[x]) * this.vKinMS * this.boundarySigma[x];\n        rate = (balanceFacetArea(',
  ]]],
  ['m9 timeline event not refused', SOLVER, [[
    'if (this.boundaryPixelBalance) {\n      // Decision 0064 item 5: timeline events',
    'if (false) {\n      // Decision 0064 item 5: timeline events',
  ]]],
  ['m10 accessor reports the value before the sweep as the candidate', SOLVER, [[
    'this.boundarySigmaCandidate[x] = candidate;',
    'this.boundarySigmaCandidate[x] = src[x];',
  ]]],
  ['m12 harness reads the growth total without A_b', STATIC, [[
    'areaWeightedAlphaHKSigmaSum += harnessFacetArea(nT, nZ) * classSums[key];',
    'areaWeightedAlphaHKSigmaSum += classSums[key];',
  ]]],
  ['m13 a row of one policy scored in a table of the other', TABLE, [[
    'if (declaredPolicy !== policy) {\n    return fail(',
    'if (false) {\n    return fail(',
  ]]],
  ['m14 boundary solve loosened: iteration tolerance 1e-8, residual tolerance 1e-6', SOLVER, [
    ['const iterationTolerance = Math.max(1e-13 * sigmaCandidate, Number.MIN_VALUE);', 'const iterationTolerance = Math.max(1e-8 * sigmaCandidate, Number.MIN_VALUE);'],
    ['const residualTolerance = Math.max(1e-9 * sigmaCandidate, Number.MIN_VALUE);', 'const residualTolerance = Math.max(1e-6 * sigmaCandidate, Number.MIN_VALUE);'],
  ]],
  ['m15 a candidate at or below zero clamped to zero', SOLVER, [[
    'return { alphaHKBoundary: 0, sigmaBoundary: sigmaCandidate };',
    'return { alphaHKBoundary: 0, sigmaBoundary: 0 };',
  ]]],
  ['m16 exchange total not accumulated on [20] pixels', SOLVER, [[
    'const localExchange = candidate - boundary.sigmaBoundary;\n        surfaceExchange += localExchange;',
    'const localExchange = candidate - boundary.sigmaBoundary;\n        if (!(this.nTAtt[x] === 2 && this.nZAtt[x] === 0)) surfaceExchange += localExchange;',
  ]]],
  ['m17 runner flag not refused', RUNNER, [[
    'if (usesBoundaryPixelBalance(policy)) {',
    'if (false) {',
  ]]],
];

const run = () => {
  const result = spawnSync('npx.cmd', ['vitest', 'run', ...TESTS], { cwd: root, shell: true, encoding: 'utf8' });
  const text = `${result.stdout}\n${result.stderr}`.replace(/\u001b\[[0-9;]*m/g, '');
  const failedFiles = [...text.matchAll(/^ ❯ (\S+\.test\.ts) \((\d+) tests? \| (\d+) failed\)/gm)].map((match) => `${match[1]} (${match[3]} failed)`);
  const failedTests = [...text.matchAll(/^\s+×\s+(.+?)\s+\d+ms$/gm)].map((match) => match[1]);
  const summary = (text.match(/Tests\s+(.+)\n/) ?? [null, ''])[1].trim();
  return { exit: result.status, failedFiles, failedTests: failedTests.length, firstFailed: failedTests.slice(0, 3), summary };
};

const results = [];
try {
  const baseline = run();
  results.push({ mutant: 'none (baseline)', applied: true, killed: null, ...baseline });
  console.log(`BASELINE exit ${baseline.exit} :: ${baseline.summary}`);
  for (const [name, file, replacements] of mutants) {
    const originalText = originals.get(file).toString('utf8');
    let text = originalText;
    let note = null;
    for (const [from, to] of replacements) {
      const occurrences = text.split(from).length - 1;
      if (occurrences !== 1) {
        note = `target text occurs ${occurrences} times: ${from.slice(0, 60)}`;
        break;
      }
      text = text.replace(from, to);
    }
    if (note !== null) {
      results.push({ mutant: name, file, applied: false, note, killed: null });
      console.log(`NOT APPLIED ${name} :: ${note}`);
      continue;
    }
    writeFileSync(join(root, file), text);
    let outcome;
    try {
      outcome = run();
    } finally {
      writeFileSync(join(root, file), originals.get(file));
    }
    const killed = outcome.exit !== 0;
    results.push({ mutant: name, file, applied: true, killed, ...outcome });
    console.log(`${killed ? 'KILLED  ' : 'SURVIVED'} ${name} (exit ${outcome.exit}) :: ${outcome.summary} :: ${outcome.failedFiles.join('; ')} :: ${outcome.firstFailed.join(' | ')}`);
  }
} finally {
  for (const [file, bytes] of originals) writeFileSync(join(root, file), bytes);
}
const restored = [...originals].every(([file, bytes]) => sha(readFileSync(join(root, file))) === sha(bytes));
const summary = {
  tests: TESTS,
  files: Object.fromEntries([...originals].map(([file, bytes]) => [file, sha(bytes)])),
  restoredByteIdentical: restored,
  baselineExit: results[0].exit,
  applied: results.filter((entry) => entry.mutant !== 'none (baseline)' && entry.applied).length,
  killed: results.filter((entry) => entry.killed === true).length,
  survived: results.filter((entry) => entry.killed === false).map((entry) => entry.mutant),
  notApplied: results.filter((entry) => !entry.applied).map((entry) => `${entry.mutant}: ${entry.note}`),
  results,
};
writeFileSync(outPath, `${JSON.stringify(summary, null, 1)}\n`);
console.log(`restored byte-identical: ${restored}; killed ${summary.killed} of ${summary.applied} applied mutants; survived: ${JSON.stringify(summary.survived)}; not applied: ${JSON.stringify(summary.notApplied)}`);
process.exitCode = restored ? 0 : 1;

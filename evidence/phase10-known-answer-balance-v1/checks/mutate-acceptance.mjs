// Executed mutation check of the acceptance step's tests: each mutant changes one registered
// clause of verification/known-answer/acceptance.ts; the harness test file must then fail.
// The original bytes are restored after every mutant and verified at the end.
// Usage: node mutate-acceptance.mjs <repoRoot> <out json>
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [root, outPath] = process.argv.slice(2);
const target = join(root, 'verification/known-answer/acceptance.ts');
const original = readFileSync(target);
const originalText = original.toString('utf8');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

const mutants = [
  ['F19 without the worst-band clause', '      table.gateG2.worstBand === "recorded",', '      true,'],
  ['F19 reading only the column for "within 5%"', 'const withinFive = ["k2-oblate-32-8", "k3-plate-25-13", "k3-column-7-61"];', 'const withinFive = ["k3-column-7-61"];'],
  ['F19 prolate lower bound removed', '      Math.abs(prolate) > 0.05 &&', '      true &&'],
  ['F22 radius-12 lower bound 0 instead of +1%', 'between(errorOf("k1-ball12-a0p1"), 0.01, 0.05)', 'between(errorOf("k1-ball12-a0p1"), 0, 0.05)'],
  ['F22 radius-12 upper bound 6% instead of +5%', 'between(errorOf("k1-ball12-a0p1"), 0.01, 0.05)', 'between(errorOf("k1-ball12-a0p1"), 0.01, 0.06)'],
  ['F22 radius-24 upper bound +5% instead of +3.5%', 'between(errorOf("k1-ball24-a0p1"), -0.01, 0.035)', 'between(errorOf("k1-ball24-a0p1"), -0.01, 0.05)'],
  ['F22 radius-24 lower bound -2% instead of -1%', 'between(errorOf("k1-ball24-a0p1"), -0.01, 0.035)', 'between(errorOf("k1-ball24-a0p1"), -0.02, 0.035)'],
  ['F21 upper bound 4% instead of 3.4%', 'between(errorOf("k1-ball24-a1"), 0.025, 0.034)', 'between(errorOf("k1-ball24-a1"), 0.025, 0.04)'],
  ['F23 lower bound -12% instead of -9%', 'between(errorOf("k1-ball24-a0p01"), -0.09, -0.02)', 'between(errorOf("k1-ball24-a0p01"), -0.12, -0.02)'],
  ['F20 upper bound 0.30 points instead of 0.15', 'between(shift, 0, 0.0015)', 'between(shift, 0, 0.003)'],
  ['F20 lower bound removed (a shift the wrong way allowed)', 'between(shift, 0, 0.0015)', 'between(shift, -1, 0.0015)'],
  ['F24 needs five pairs instead of nine', '      pairsWithin >= 9 &&', '      pairsWithin >= 5 &&'],
  ['F24 needs eleven pairs instead of nine', '      pairsWithin >= 9 &&', '      pairsWithin >= 11 &&'],
  ['F24 without the verdict clause', '      table.gateG2.verdict === "domain-change-above-one-point",', '      true,'],
  ['F24 without the block-pair clause', '      !(Math.abs(blockPair.transportErrorChange) < 0.01) &&', '      true &&'],
  ['F18 limit 1e-3 instead of the registered limit', 'const unprobedUnbalanced = unprobed.filter(\n    (row) => !(Math.abs(row.growthOverTransport - 1) <= BALANCE_TOTALS_AGREEMENT_LIMIT),', 'const unprobedUnbalanced = unprobed.filter(\n    (row) => !(Math.abs(row.growthOverTransport - 1) <= 1e-3),'],
  ['criterion (a) allowance 5 points instead of 0.5', 'export const NO_REGRESSION_ALLOWANCE = 0.005;', 'export const NO_REGRESSION_ALLOWANCE = 0.05;'],
  ['criterion (a) on the signed error', 'withinAllowance: Math.abs(row.transportError) <= allowance,', 'withinAllowance: row.transportError <= allowance,'],
  ['criterion (b) bound 20% instead of 10%', 'export const ABSOLUTE_BOUND = 0.1;', 'export const ABSOLUTE_BOUND = 0.2;'],
  ['criterion (b) without the radius-12 slow row', '  "k1-ball12-a0p01",\n  "k1-ball12-a0p01-k4",\n  "k1-ball24-a1",', '  "k1-ball12-a0p01-k4",\n  "k1-ball24-a1",'],
  ['criterion (c) allows an equal magnitude', 'const falls = magnitudes[0] > magnitudes[1] && magnitudes[1] > magnitudes[2];', 'const falls = magnitudes[0] > magnitudes[1] && magnitudes[1] >= magnitudes[2];'],
  ['criterion (c) reads only the alphaHK 1 balls', '    if (!falls) trendFailures.push(...ids);', '    if (!falls && name === "alphaHKOne") trendFailures.push(...ids);'],
  ['criterion (c) on signed errors', 'const magnitudes = (errors as number[]).map(Math.abs);', 'const magnitudes = errors as number[];'],
  ['criteria read although the preconditions failed', '    preconditionsMet\n      ? result\n      :', '    true\n      ? result\n      :'],
  ['forecasts scored although the preconditions failed', 'const scored = rows.length === expectedRows && preconditionsMet;', 'const scored = rows.length === expectedRows;'],
  ['references not compared', '      row.referenceCapacitanceCells !== before.referenceCapacitanceCells ||', '      false ||'],
  ['growth = transport not required for allPassed', 'allPassed: preconditionsMet && growthEqualsTransport.passed && referencesReused.passed && a.passed && b.passed && c.passed,', 'allPassed: preconditionsMet && referencesReused.passed && a.passed && b.passed && c.passed,'],
  ['table refusals not copied into the report', 'tableProblems: { refused: table.problems, missing: table.missing },', 'tableProblems: { refused: [], missing: [] },'],
];

const run = () => {
  const result = spawnSync('npx.cmd', ['vitest', 'run', 'solver-cpu/test/known-answer-balance.test.ts'], {
    cwd: root,
    shell: true,
    encoding: 'utf8',
  });
  const text = `${result.stdout}\n${result.stderr}`.replace(/\u001b\[[0-9;]*m/g, '');
  const failed = [...text.matchAll(/^\s+×\s+(.+?)\s+\d+ms$/gm)].map((match) => match[1].replace(/^known-answer [^>]+> /, ''));
  return { exit: result.status, failed };
};

const results = [];
try {
  const baseline = run();
  results.push({ mutant: 'none (baseline)', applied: true, exit: baseline.exit, killed: null, failingTests: baseline.failed });
  for (const [name, from, to] of mutants) {
    const occurrences = originalText.split(from).length - 1;
    if (occurrences !== 1) {
      results.push({ mutant: name, applied: false, note: `target text occurs ${occurrences} times`, exit: null, killed: null, failingTests: [] });
      continue;
    }
    writeFileSync(target, originalText.replace(from, to));
    const outcome = run();
    writeFileSync(target, original);
    results.push({ mutant: name, applied: true, exit: outcome.exit, killed: outcome.exit !== 0, failingTests: outcome.failed });
  }
} finally {
  writeFileSync(target, original);
}
const restored = sha(readFileSync(target)) === sha(original);
const summary = {
  target: 'verification/known-answer/acceptance.ts',
  targetSha256: sha(original),
  restoredByteIdentical: restored,
  testFile: 'solver-cpu/test/known-answer-balance.test.ts',
  baselineExit: results[0].exit,
  mutants: results.length - 1,
  applied: results.filter((entry) => entry.mutant !== 'none (baseline)' && entry.applied).length,
  killed: results.filter((entry) => entry.killed === true).length,
  survived: results.filter((entry) => entry.killed === false).map((entry) => entry.mutant),
  notApplied: results.filter((entry) => !entry.applied).map((entry) => `${entry.mutant}: ${entry.note}`),
  results,
};
writeFileSync(outPath, `${JSON.stringify(summary, null, 1)}\n`);
for (const entry of results) {
  console.log(`${entry.applied ? (entry.killed === null ? 'BASELINE' : entry.killed ? 'KILLED  ' : 'SURVIVED') : 'NOT APPLIED'} ${entry.mutant} (exit ${entry.exit})${entry.failingTests.length ? ` :: ${entry.failingTests.join(' | ')}` : ''}${entry.note ? ` :: ${entry.note}` : ''}`);
}
console.log(`restored byte-identical: ${restored}; killed ${summary.killed} of ${summary.applied} applied mutants`);
process.exitCode = restored ? 0 : 1;

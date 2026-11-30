// Re-run mutant m16 alone, stopping vitest at the first failing test (--bail 1), because under
// it no maintained-shell relaxation converges and the full run waits out every test timeout.
// The file is restored and verified byte for byte.
// Usage: node mutate-m16-bail.mjs <repoRoot> <out json>
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [root, outPath] = process.argv.slice(2);
const file = join(root, 'solver-cpu/src/lk-solver.ts');
const original = readFileSync(file);
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const from = 'const localExchange = candidate - boundary.sigmaBoundary;\n        surfaceExchange += localExchange;';
const to = 'const localExchange = candidate - boundary.sigmaBoundary;\n        if (!(this.nTAtt[x] === 2 && this.nZAtt[x] === 0)) surfaceExchange += localExchange;';
const text = original.toString('utf8');
if (text.split(from).length !== 2) throw new Error('m16 target text is not unique');
let result;
const began = Date.now();
try {
  writeFileSync(file, text.replace(from, to));
  result = spawnSync('npx.cmd', ['vitest', 'run', 'solver-cpu/test/lk-balance-policy.test.ts', '--bail', '1'], {
    cwd: root,
    shell: true,
    encoding: 'utf8',
  });
} finally {
  writeFileSync(file, original);
}
const restored = sha(readFileSync(file)) === sha(original);
const output = `${result.stdout}\n${result.stderr}`.replace(/\u001b\[[0-9;]*m/g, '');
const failed = [...output.matchAll(/^\s+×\s+(.+?)\s+\d+ms$/gm)].map((match) => match[1]);
const assertion = (output.match(/AssertionError: [^\n]+/) ?? [''])[0];
const where = (output.match(/❯ solver-cpu\/test\/lk-balance-policy\.test\.ts:\d+:\d+/) ?? [''])[0];
const summary = {
  mutant: 'm16 exchange total not accumulated on [20] pixels',
  command: 'npx.cmd vitest run solver-cpu/test/lk-balance-policy.test.ts --bail 1',
  exit: result.status,
  killed: result.status !== 0 && failed.length > 0,
  firstFailingTests: failed.slice(0, 3),
  assertion,
  where,
  seconds: (Date.now() - began) / 1000,
  restoredByteIdentical: restored,
  fileSha256: sha(original),
};
writeFileSync(outPath, `${JSON.stringify(summary, null, 1)}\n`);
console.log(JSON.stringify(summary, null, 1));
process.exitCode = restored ? 0 : 1;

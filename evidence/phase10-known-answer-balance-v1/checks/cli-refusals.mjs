// Run, by hand and once, the refusals that live only in the known-answer harness command line
// (no test imports main.ts), and keep what each printed. Everything is written under a scratch
// directory of this worktree's out/.
// Usage: node cli-refusals.mjs <repoRoot> <work dir relative to the root> <out log path>
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [root, work, logPath] = process.argv.slice(2);
if (existsSync(join(root, work))) throw new Error(`${work} already exists; use a fresh directory`);
mkdirSync(join(root, work), { recursive: true });
const MAIN = 'verification/known-answer/main.ts';
const BALANCE = 'balance-hv-facet-v7';
const lines = [];
const say = (text) => {
  lines.push(text);
  console.log(text);
};
const head = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim();
const status = spawnSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).stdout.trim();
say(`# Refusals of the known-answer harness command line, run by hand`);
say(`# commit ${head}; tracked tree ${status === '' ? 'clean' : `NOT clean:\n${status}`}; node ${process.version}`);

let failures = 0;
function run(title, args, expectExit, expectText) {
  const result = spawnSync(process.execPath, [MAIN, ...args], { cwd: root, encoding: 'utf8' });
  const output = `${result.stdout}\n${result.stderr}`;
  const exitOk = typeof expectExit === 'function' ? expectExit(result.status) : result.status === expectExit;
  const textOk = expectText === null || expectText.test(output);
  // The command line prints a refusal as the bare message on stderr; keep stderr whole, and the
  // summary line of stdout.
  const message = [
    ...result.stderr.split('\n').map((line) => line.trim()).filter((line) => line.length > 0),
    ...result.stdout
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.startsWith('table (') || line.startsWith('acceptance (') || /converged in/.test(line)),
  ]
    .slice(0, 2)
    .join(' / ');
  if (!(exitOk && textOk)) failures++;
  say(`\n## ${title}`);
  say(`node ${MAIN} ${args.join(' ')}`);
  say(`exit ${result.status} ${exitOk ? '(as expected)' : '(NOT AS EXPECTED)'}; message ${textOk ? 'as expected' : 'NOT AS EXPECTED'}: ${message}`);
}

const dir = (name) => `${work}/${name}`;

// Fixtures: one finished row of each policy, each in its own directory, made by the commands themselves.
run('fixture: a balance row finishes in its own directory', ['lattice', 'k3-block-3-7', '--out', dir('balance'), '--policy', BALANCE], 0, /converged in \d+ sweeps.*balance-hv-facet-v7/);
mkdirSync(join(root, dir('v6')), { recursive: true });
copyFileSync(join(root, 'evidence/phase10-known-answer-v1/rows/k3-block-3-7.lattice.json'), join(root, dir('v6'), 'k3-block-3-7.lattice.json'));
say(`\n(fixture: ${dir('v6')} holds the committed v6 row k3-block-3-7.lattice.json, copied)`);

run('a policy the harness does not admit', ['lattice', 'k1p-ball6', '--out', dir('unknown'), '--policy', 'aggregate-hv-g1h1-v5'], (code) => code !== 0, /--policy must be one of aggregate-hv-g1h1-v6, balance-hv-facet-v7; got aggregate-hv-g1h1-v5/);
run('a balance row sent to a directory that holds a v6 row', ['lattice', 'k1p-ball6', '--out', dir('v6'), '--policy', BALANCE], (code) => code !== 0, /holds k3-block-3-7\.lattice\.json of surface policy aggregate-hv-g1h1-v6; rows of balance-hv-facet-v7 go to their own directory/);
run('a v6 row sent to a directory that holds a balance row', ['lattice', 'k1p-ball6', '--out', dir('balance')], (code) => code !== 0, /holds k3-block-3-7\.lattice\.json of surface policy balance-hv-facet-v7; rows of aggregate-hv-g1h1-v6 go to their own directory/);
run('a v6 table over a directory with a balance row', ['table', '--in', dir('balance'), '--references', 'evidence/phase10-known-answer-v1/rows', '--out', dir('wrong-v6-table.json')], (code) => code !== 0, /refusing a table for aggregate-hv-g1h1-v6: 1 lattice row\(s\) are of another surface policy: k3-block-3-7 \(balance-hv-facet-v7\)/);
run('a balance table over the committed v6 rows', ['table', '--in', 'evidence/phase10-known-answer-v1/rows', '--policy', BALANCE, '--out', dir('wrong-balance-table.json')], (code) => code !== 0, /refusing a table for balance-hv-facet-v7: 34 lattice row\(s\) are of another surface policy/);
run('an incomplete balance table is written and exits 3', ['table', '--in', dir('balance'), '--references', 'evidence/phase10-known-answer-v1/rows', '--policy', BALANCE, '--out', dir('incomplete-table.json')], 3, /table \(balance-hv-facet-v7\): 1 of 34 rows scored, 0 refused, 33 missing/);
run('the acceptance step on that incomplete table reads nothing and exits 4', ['acceptance', '--table', dir('incomplete-table.json'), '--control', 'evidence/phase10-known-answer-v1/table.json', '--out', dir('incomplete-acceptance.json')], 4, /preconditions NOT MET/);
run('a control that is not the committed v6 table', ['acceptance', '--table', dir('incomplete-table.json'), '--control', dir('incomplete-table.json'), '--out', dir('wrong-control-acceptance.json')], (code) => code !== 0 && code !== 4, /--control is not the committed v6 table: sha256 [0-9a-f]{64}, expected 6149ed8ace58c1bca55b7776f90bc854a912c2aae628bf365e65bdfd7e0b7e4c/);
for (const name of ['wrong-v6-table.json', 'wrong-balance-table.json', 'wrong-control-acceptance.json']) {
  if (existsSync(join(root, dir(name)))) {
    failures++;
    say(`NOT AS EXPECTED: ${name} was written`);
  }
}

// A saved field of one policy offered to a run of the other: start a balance row, kill it after
// its first saved field, then give the same directory to the v6 command.
const stageArgs = ['lattice', 'k1-ball12-a1', '--out', dir('stage'), '--chunk', '250', '--stage-seconds', '2'];
const stagePath = join(root, dir('stage'), 'k1-ball12-a1.stage.json');
await new Promise((resolve) => {
  const first = spawn(process.execPath, [MAIN, ...stageArgs, '--policy', BALANCE], { cwd: root, stdio: 'ignore' });
  const watch = setInterval(() => {
    if (!existsSync(stagePath)) return;
    clearInterval(watch);
    first.kill();
  }, 100);
  first.on('exit', (code, signal) => {
    clearInterval(watch);
    say(`\n(fixture: a balance row of k1-ball12-a1 was started with --chunk 250 --stage-seconds 2 and killed after its first saved field: exit ${String(code)}, signal ${String(signal)}, stage present ${existsSync(stagePath)}, finished row present ${existsSync(join(root, dir('stage'), 'k1-ball12-a1.lattice.json'))})`);
    resolve();
  });
});
run('a v6 run offered a field saved under the balance policy', stageArgs, (code) => code !== 0, /was saved under surface policy balance-hv-facet-v7; this run is aggregate-hv-g1h1-v6\. A row does not resume from a field of another policy/);
if (existsSync(join(root, dir('stage'), 'k1-ball12-a1.lattice.json'))) {
  failures++;
  say('NOT AS EXPECTED: the refused run wrote a row');
}

say(`\n# ${failures === 0 ? 'every refusal behaved as expected' : `${failures} check(s) NOT as expected`}`);
writeFileSync(logPath, `${lines.join('\n')}\n`, { flag: 'wx' });
process.exitCode = failures === 0 ? 0 : 1;

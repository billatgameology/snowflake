// Run one command from the repository root with its stdout and stderr in separate log files, and
// write a receipt: the exact argv, working directory, Node version, git HEAD and porcelain status
// before and after, start and end times, wall seconds and exit code. WP0 closeout protocol,
// item 8 (run receipts).
//   node run-with-receipt.mjs <logDir> <name> -- <command> [args...]
import { spawn, execFileSync } from "node:child_process";
import { createWriteStream, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join, resolve } from "node:path";

const [logDir, name, separator, command, ...args] = process.argv.slice(2);
if (!logDir || !name || separator !== "--" || !command) {
  console.error("usage: node run-with-receipt.mjs <logDir> <name> -- <command> [args...]");
  process.exit(2);
}
mkdirSync(logDir, { recursive: true });
const receiptPath = join(logDir, `${name}.receipt.json`);
if (existsSync(receiptPath)) {
  console.error(`${receiptPath} exists; refusing to overwrite`);
  process.exit(2);
}
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const before = { head: git("rev-parse", "HEAD"), porcelain: git("status", "--porcelain") };
const started = new Date();
const stdout = createWriteStream(join(logDir, `${name}.stdout.log`), { flags: "wx" });
const stderr = createWriteStream(join(logDir, `${name}.stderr.log`), { flags: "wx" });
const child = spawn(command, args, { cwd: process.cwd(), shell: false });
child.stdout.pipe(stdout);
child.stderr.pipe(stderr);
child.on("close", (code, signal) => {
  const ended = new Date();
  const after = { head: git("rev-parse", "HEAD"), porcelain: git("status", "--porcelain") };
  const receipt = {
    schema: "phase10-wp0-run-receipt-v1",
    name,
    argv: [command, ...args],
    cwd: resolve(process.cwd()),
    node: process.version,
    pid: child.pid,
    startedAt: started.toISOString(),
    endedAt: ended.toISOString(),
    wallSeconds: (ended.getTime() - started.getTime()) / 1000,
    exitCode: code,
    signal,
    gitBefore: { head: before.head, clean: before.porcelain === "", porcelain: before.porcelain },
    gitAfter: { head: after.head, clean: after.porcelain === "", porcelain: after.porcelain },
    stdoutLog: `${name}.stdout.log`,
    stderrLog: `${name}.stderr.log`,
  };
  writeFileSync(receiptPath, JSON.stringify(receipt, null, 2) + "\n", { flag: "wx" });
  console.log(JSON.stringify({ name, exitCode: code, wallSeconds: receipt.wallSeconds, clean: receipt.gitBefore.clean && receipt.gitAfter.clean }));
  process.exit(code ?? 1);
});

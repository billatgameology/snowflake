// SCRATCH (not evidence): the identity switch's rows (CORNER_LAW=off, through the module replacement)
// against the committed January row records, bit for bit. Usage: node identity.mts <rows dir> <id> [<id> ...]
// Compares: the field and events files' sha256 and bytes (both as recorded and as recomputed from the
// files on disk), L, R0, D, H0 and V at 4 s and 8 s, the solve count, and every other key of the row
// record except its run block (command, times, wall, memory, commit, clean), with Object.is on numbers.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const COMMITTED = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/evidence/phase10-axisymmetric-jan/rows";
const [dir, ...ids] = process.argv.slice(2);
if (dir === undefined || ids.length === 0) throw new Error("usage: node identity.mts <rows dir> <id> [<id> ...]");

const sha = (path: string): { sha256: string; bytes: number } => {
  const bytes = readFileSync(path);
  return { sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length };
};

// Deep comparison, numbers by Object.is; returns the first few differing paths.
function diff(a: unknown, b: unknown, path: string, out: string[]): void {
  if (out.length >= 10) return;
  if (typeof a === "number" && typeof b === "number") {
    if (!Object.is(a, b)) out.push(`${path}: ${a} vs ${b}`);
    return;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) out.push(`${path}: length ${a.length} vs ${b.length}`);
    for (let k = 0; k < Math.min(a.length, b.length); k++) diff(a[k], b[k], `${path}[${k}]`, out);
    return;
  }
  if (a !== null && b !== null && typeof a === "object" && typeof b === "object") {
    const keys = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
    for (const key of keys) diff((a as any)[key], (b as any)[key], `${path}.${key}`, out);
    return;
  }
  if (a !== b) out.push(`${path}: ${JSON.stringify(a)} vs ${JSON.stringify(b)}`);
}

let failures = 0;
for (const id of ids) {
  const mine = JSON.parse(readFileSync(join(dir, `${id}.row.json`), "utf8"));
  const ref = JSON.parse(readFileSync(join(COMMITTED, `${id}.row.json`), "utf8"));
  const lines: string[] = [];
  let ok = true;
  const check = (name: string, a: unknown, b: unknown): void => {
    const same = typeof a === "number" && typeof b === "number" ? Object.is(a, b) : JSON.stringify(a) === JSON.stringify(b);
    if (!same) ok = false;
    lines.push(`  ${same ? "equal " : "DIFFER"} ${name}: ${JSON.stringify(a)}${same ? "" : ` vs committed ${JSON.stringify(b)}`}`);
  };
  check("field sha256", mine.field.sha256, ref.field.sha256);
  check("field bytes", mine.field.bytes, ref.field.bytes);
  check("events sha256", mine.events.sha256, ref.events.sha256);
  check("events bytes", mine.events.bytes, ref.events.bytes);
  const onDiskField = sha(join(dir, mine.field.file));
  const onDiskEvents = sha(join(dir, mine.events.file));
  check("field file on disk sha256", onDiskField.sha256, ref.field.sha256);
  check("events file on disk sha256", onDiskEvents.sha256, ref.events.sha256);
  for (const name of ["readout", "final"]) {
    const a = mine.states.find((s: any) => s.name === name);
    const b = ref.states.find((s: any) => s.name === name);
    check(`${name} time`, a.timeS, b.timeS);
    check(`${name} L (halfLengthM)`, a.shape.halfLengthM, b.shape.halfLengthM);
    check(`${name} R0 (equatorRadiusM)`, a.shape.equatorRadiusM, b.shape.equatorRadiusM);
    check(`${name} D (hollowDepthM)`, a.shape.hollowDepthM, b.shape.hollowDepthM);
    check(`${name} H0 (axisHeightM)`, a.shape.axisHeightM, b.shape.axisHeightM);
    check(`${name} V (volumeM3)`, a.shape.volumeM3, b.shape.volumeM3);
  }
  check("solve count (growth.events)", mine.growth.events, ref.growth.events);
  check("events count", mine.events.count, ref.events.count);
  const { run: runA, ...restA } = mine;
  const { run: runB, ...restB } = ref;
  const differences: string[] = [];
  diff(restA, restB, id, differences);
  if (differences.length > 0) ok = false;
  lines.push(`  ${differences.length === 0 ? "equal " : "DIFFER"} every key of the row record but its run block${differences.length === 0 ? "" : `: ${differences.join("; ")}`}`);
  lines.push(`  (run blocks: this ${runA.commit.slice(0, 12)} clean ${runA.clean} ${runA.wallSeconds.toFixed(2)} s; committed ${runB.commit.slice(0, 12)} clean ${runB.clean} ${runB.wallSeconds.toFixed(2)} s)`);
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}: identity-switch row against evidence/phase10-axisymmetric-jan/rows/${id}.row.json`);
  for (const line of lines) console.log(line);
}
console.log(failures === 0 ? `ALL PASS (${ids.length} rows)` : `${failures} FAILED`);
process.exitCode = failures === 0 ? 0 : 1;

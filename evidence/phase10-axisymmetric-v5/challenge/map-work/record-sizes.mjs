// Scratch (V5 code map): sizes of the probe's per-update oracle records up to each case's upper
// threshold, to say whether V5's oracle per-update records can be committed or only digested.
// Reads only scratch probe files; writes nothing.
import { readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";

const PROBE = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe/runs";
const rows = [
  ["e2-v7-m8-s10-n48", 1000, 4000, "case C v7 (marked)"],
  ["p5-v6-m8-s10-n48", 1000, 4000, "case C v6"],
  ["p1-v7-m6-s906-n48", 500, 2000, "case A v7"],
  ["p2-v6-m6-s906-n48", 500, 2000, "case A v6"],
  ["p3-v7-m6-s906-n48-c05", 500, 2000, "(-6 C cfl 0.05, case A interval; V5's held-out cfl row is case C)"],
];
for (const [label, m1, m2, what] of rows) {
  const dir = `${PROBE}/${label}`;
  const ev = readFileSync(`${dir}/events.jsonl`, "utf8");
  const lines = ev.split("\n").filter((l) => l.length > 0);
  const recs = lines.map((l) => JSON.parse(l));
  const i1 = recs.findIndex((e) => e.massBeforeSites >= m1);
  const i2 = recs.findIndex((e) => e.massBeforeSites >= m2);
  const upTo = i2 >= 0 ? lines.slice(0, i2 + 1) : lines;
  const bytesUpTo = upTo.reduce((s, l) => s + Buffer.byteLength(l) + 1, 0);
  const snaps = readFileSync(`${dir}/snapshots.jsonl`, "utf8").split("\n").filter((l) => l.length > 0);
  const t2tick = i2 >= 0 ? recs[i2].tick : Infinity;
  const snapsUpTo = snaps.filter((l) => JSON.parse(l).tick <= t2tick);
  const snapBytesUpTo = snapsUpTo.reduce((s, l) => s + Buffer.byteLength(l) + 1, 0);
  const sha = createHash("sha256").update(readFileSync(`${dir}/events.jsonl`)).digest("hex");
  console.log(
    `${label} (${what}): events.jsonl ${statSync(`${dir}/events.jsonl`).size} bytes, ${lines.length} records (sha256 ${sha.slice(0, 16)}...), ` +
      `${Math.round(statSync(`${dir}/events.jsonl`).size / lines.length)} bytes/record; t1 index ${i1} (tick ${recs[i1]?.tick}, mass ${recs[i1]?.massBeforeSites}), ` +
      `t2 index ${i2} (tick ${recs[i2]?.tick}, mass ${recs[i2]?.massBeforeSites}); records to t2 inclusive ${upTo.length}, ${bytesUpTo} bytes; ` +
      `snapshots.jsonl ${statSync(`${dir}/snapshots.jsonl`).size} bytes, ${snaps.length} records, to t2 ${snapsUpTo.length} records ${snapBytesUpTo} bytes`,
  );
}
console.log(`node ${process.version}`);

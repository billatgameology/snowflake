// SCRATCH (not evidence): the January table's own row scorer (verification/axisymmetric/table.ts,
// scoreJanRow, as negative-controls.test.ts uses it) on the probe's rows, without the module replacement.
// The harness's copy of the laws is all-top's, so on corner-basal and corner-prism rows checks 3 and 12
// fail by construction; on the identity rows every check passes. Usage: node score.mts
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const WT_PATH = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const WT = `file:///${WT_PATH}`;
const P = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/corner/probe";
const table: any = await import(`${WT}/verification/axisymmetric/table.ts`);
const cases: any = await import(`${WT}/verification/axisymmetric/cases.ts`);

function decode(bytes: Buffer, layout: ReadonlyArray<{ name: string; length: number }>): Map<string, Float64Array> {
  const arrays = new Map<string, Float64Array>();
  let offset = 0;
  for (const e of layout) {
    const data = new Float64Array(e.length);
    for (let k = 0; k < e.length; k++) {
      data[k] = bytes.readDoubleLE(offset);
      offset += 8;
    }
    arrays.set(e.name, data);
  }
  return arrays;
}
const sha = (b: Buffer): string => createHash("sha256").update(b).digest("hex");

for (const [label, dir] of [
  ["all-top (identity switch)", `${P}/load-ref/jat`],
  ["corner-basal", `${P}/corner-basal`],
  ["corner-prism", `${P}/corner-prism`],
] as const) {
  for (const id of ["jat-0p4", "jat-0p2", "jat-0p1"]) {
    const rowBytes = readFileSync(join(dir, `${id}.row.json`));
    const row = JSON.parse(rowBytes.toString("utf8"));
    const fieldBytes = readFileSync(join(dir, row.field.file));
    const eventsBytes = readFileSync(join(dir, row.events.file));
    const input = {
      source: `${label}/${id}`,
      rowSha256: sha(rowBytes),
      row,
      field: { sha256: sha(fieldBytes), bytes: fieldBytes.length, arrays: decode(fieldBytes, row.field.layout) },
      events: { sha256: sha(eventsBytes), bytes: eventsBytes.length, record: JSON.parse(eventsBytes.toString("utf8")) },
    };
    const registered = cases.janCase(id);
    const probe = JSON.parse(readFileSync(`${WT_PATH}/${registered.probe.file}`, "utf8"));
    const scored = table.scoreJanRow(registered, input, new Map([[registered.probe.file, probe]]));
    const checks = scored.checks.map((c: any) => `${c.check} ${c.passed ? "pass" : "FAIL"} (${String(c.value)})`).join("; ");
    console.log(`${label} ${id}: status ${scored.status}${scored.refusal === null ? "" : ` (${scored.refusal})`}; checks: ${checks}`);
    for (const c of scored.checks) if (!c.passed) console.log(`    check ${c.check}: ${String(c.detail).slice(0, 300)}`);
    console.log(`    probe agreement: ${scored.probe === null ? "none" : JSON.stringify(scored.probe).slice(0, 200)}`);
  }
}

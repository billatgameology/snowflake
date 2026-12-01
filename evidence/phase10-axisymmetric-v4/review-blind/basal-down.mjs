// Count basal-down cells (class code 2) in every published classification of the top-terrace rows:
// the 4 s and 8 s states and the fixed-shape solves. Read-only on the detached worktree's out/.
//   node basal-down.mjs <evidence rows dir> <out rows dir>
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
const [rowsDir, outRows] = process.argv.slice(2);
const BASAL_DOWN = 2;
let total = 0;
for (const f of readdirSync(rowsDir).filter((n) => /^(v4t|v4d)-.*\.row\.json$/.test(n)).sort()) {
  const row = JSON.parse(readFileSync(join(rowsDir, f), "utf8"));
  const id = f.replace(".row.json", "");
  const sub = readdirSync(outRows).find((d) => { try { return readdirSync(join(outRows, d)).includes(`${id}.field.f64`); } catch { return false; } });
  const bytes = readFileSync(join(outRows, sub, `${id}.field.f64`));
  const data = new Float64Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 8);
  let offset = 0;
  const counts = [];
  for (const entry of row.field.layout) {
    if (entry.name.endsWith(".class")) {
      let c = 0;
      for (let k = 0; k < entry.length; k++) if (data[offset + k] === BASAL_DOWN) c++;
      counts.push(`${entry.name}=${c}`);
      total += c;
    }
    offset += entry.length;
  }
  if (offset !== data.length) throw new Error(`${id}: layout covers ${offset} of ${data.length} values`);
  console.log(`${id}: ${counts.join(" ")}`);
}
console.log(`basal-down cells over every published classification: ${total}`);

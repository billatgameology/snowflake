import { readFileSync } from "node:fs";
const rec = readFileSync(process.argv[2], "utf8").split("\n");
const draft = readFileSync(process.argv[3], "utf8");
const want = [];
// record lines 42 (checks), 45-48 (tests), 50 (mutations); strip list/indent markers
for (const n of [42, 45, 46, 47, 48, 50]) want.push(rec[n - 1].replace(/^\s*(- )?/, ""));
let ok = 0;
for (const w of want) {
  const found = draft.includes(w);
  console.log(found ? "FOUND" : "MISSING", w.slice(0, 70));
  if (found) ok++;
}
// futureChecks lines 88-91 (JSON strings)
const diag = JSON.parse(readFileSync(process.argv[4], "utf8"));
diag.futureChecks.slice(0, 4).forEach((f, i) => {
  const found = draft.includes(`"${f}"`);
  console.log(found ? "FOUND" : "MISSING", `futureCheck ${i + 1}`);
});

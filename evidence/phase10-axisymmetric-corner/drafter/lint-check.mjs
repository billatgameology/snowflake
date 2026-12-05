// SCRATCH check (not evidence): does `node scripts/lint-rule7.mjs --file` scan the file types the probe and
// drafter folders hold? Usage, from the task worktree: node <this file> > lint-check.log
// It writes one-line fixtures holding the banned stem as an identifier into a folder outside drafter/ (the
// stem is assembled at run time, so this file and its log never spell it), runs the lint on each with
// --file, and prints each exit code. Then it scans every file in the probe and drafter folders for the two
// banned stems as whole words, case-insensitive, which is the check the lint's file mode skips.
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const WT = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const CORNER = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/corner";
const FIXTURES = `${CORNER}/lint-fixtures`;
const stem = ["al", "pha"].join("");
const other = ["be", "ta"].join("");

rmSync(FIXTURES, { recursive: true, force: true });
mkdirSync(FIXTURES, { recursive: true });
const cases = [
  ["fixture.ts", `const ${stem} = 1;\n`],
  ["fixture.mjs", `const ${stem} = 1;\n`],
  ["fixture.sh", `${stem}=1\n`],
  ["fixture.mts", `const ${stem} = 1;\n`],
  ["fixture.log", `${stem} 0.5\n`],
  ["fixture.txt", `${stem} 0.5\n`],
  ["fixture.json", `{"${stem}": 1}\n`],
  ["fixture.meta", `${stem}: 1\n`],
];
process.stdout.write("lint-rule7.mjs --file on one-line fixtures that use the banned stem as an identifier (exit 1 = found):\n");
for (const [name, text] of cases) {
  const path = join(FIXTURES, name);
  writeFileSync(path, text);
  const run = spawnSync(process.execPath, ["scripts/lint-rule7.mjs", "--file", path], { cwd: WT, encoding: "utf8" });
  process.stdout.write(`  ${name.padEnd(13)} exit ${run.status}\n`);
}

const word = new RegExp(`\\b(${stem}|${other})\\b`, "i");
let files = 0;
const hits = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      walk(path);
      continue;
    }
    if (name.endsWith(".field.f64")) continue;
    files++;
    const lines = readFileSync(path, "utf8").split("\n");
    lines.forEach((line, k) => {
      if (word.test(line)) hits.push(`${path}:${k + 1}`);
    });
  }
};
walk(`${CORNER}/probe`);
walk(`${CORNER}/drafter`);
process.stdout.write(`whole-word scan for the two banned stems over the probe and drafter folders (field files excluded): ${files} files, ${hits.length} hits\n`);
for (const hit of hits) process.stdout.write(`  ${hit}\n`);

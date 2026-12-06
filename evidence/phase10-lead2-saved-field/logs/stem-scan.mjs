// WP7 lead 2 protocol, item 7, Rule 7: `node scripts/lint-rule7.mjs --file` skips .json, .log, .txt
// and other non-code files, so every file of the evidence folder also gets a whole-word,
// case-insensitive scan for the two banned stems. The stems are assembled at run time, so this file
// and its log never spell them. The scan first runs on a one-line fixture holding one stem, written
// to a fresh folder outside the evidence folder, and must report it; otherwise it stops.
//   node stem-scan.mjs <evidence folder> <fixture folder>
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const [folder, fixtures] = process.argv.slice(2);
if (folder === undefined || fixtures === undefined) throw new Error("usage: node stem-scan.mjs <evidence folder> <fixture folder>");
const stems = [["al", "pha"].join(""), ["be", "ta"].join("")];
const word = new RegExp(`\\b(${stems.join("|")})\\b`, "i");

function scanFile(path) {
  const hits = [];
  readFileSync(path, "utf8").split(/\r?\n/).forEach((line, index) => {
    if (word.test(line)) hits.push(index + 1);
  });
  return hits;
}

function walk(directory, files = []) {
  for (const name of readdirSync(directory).sort()) {
    const path = join(directory, name);
    if (statSync(path).isDirectory()) walk(path, files);
    else files.push(path);
  }
  return files;
}

rmSync(fixtures, { recursive: true, force: true });
mkdirSync(fixtures, { recursive: true });
const fixture = join(fixtures, "fixture.log");
writeFileSync(fixture, `${stems[0]} 0.5\n`);
const fixtureHits = scanFile(fixture);
process.stdout.write(`fixture (one line holding one banned stem): ${fixtureHits.length} hit(s) reported\n`);
if (fixtureHits.length !== 1) {
  process.stdout.write("the scan did not report the fixture; it stops\n");
  process.exit(1);
}

const files = walk(folder);
let total = 0;
const byExtension = {};
for (const path of files) {
  const extension = path.includes(".") ? path.slice(path.lastIndexOf(".")) : "(none)";
  byExtension[extension] = (byExtension[extension] ?? 0) + 1;
  const hits = scanFile(path);
  total += hits.length;
  for (const line of hits) process.stdout.write(`hit ${relative(folder, path).replace(/\\/g, "/")}:${line}\n`);
}
const extensions = Object.entries(byExtension).map(([extension, count]) => `${extension} ${count}`).join(", ");
process.stdout.write(`whole-word scan for the two banned stems: ${files.length} files (${extensions}), ${total} hits\n`);
if (total > 0) process.exitCode = 1;

// Prints the largest peak resident memory among the records peak-memory.mjs appended to one line's
// .peak.jsonl file, in the form run-registered.sh's meta files use.
//   node peak-summary.mjs <line>.peak.jsonl
import { existsSync, readFileSync } from "node:fs";

const file = process.argv[2];
const records = file && existsSync(file)
  ? readFileSync(file, "utf8").trim().split(/\n/).filter(Boolean).map((line) => JSON.parse(line))
  : [];
const peak = records.reduce((top, record) => (record.maxRssKiB > top.maxRssKiB ? record : top), { maxRssKiB: 0, argv: "none" });
console.log(`peak_rss_mib: ${(peak.maxRssKiB / 1024).toFixed(1)} (largest of ${records.length} Node processes: ${peak.argv})`);

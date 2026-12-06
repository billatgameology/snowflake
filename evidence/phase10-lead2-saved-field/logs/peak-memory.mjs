// Preloaded through NODE_OPTIONS=--import into every Node process of one logged command line:
// at exit it appends this process's peak resident memory (process.resourceUsage().maxRSS, KiB)
// and wall time to the file named by LEAD2_PEAK_FILE. It changes nothing else.
import { appendFileSync } from "node:fs";

const started = performance.now();
const file = process.env.LEAD2_PEAK_FILE;
if (file) {
  process.on("exit", (code) => {
    const record = {
      pid: process.pid,
      argv: process.argv.slice(1).join(" "),
      exitCode: code,
      maxRssKiB: process.resourceUsage().maxRSS,
      wallSeconds: Number(((performance.now() - started) / 1000).toFixed(3)),
    };
    appendFileSync(file, `${JSON.stringify(record)}\n`);
  });
}

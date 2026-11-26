import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runHilOperationalBatch } from "./hil-operational-batch-main.ts";
import { FRONT_FORECAST_ROWS, HIL_FRONT_FORECAST_NOV26 } from "./hil-front-forecast-nov26-roster.ts";
import { runFrontForecastWorker } from "./hil-front-forecast-worker.ts";

export const FRONT_FORECAST_CONFIG = Object.freeze({
  batch: HIL_FRONT_FORECAST_NOV26, entryPath: fileURLToPath(import.meta.url), concurrency: 13,
  workerCeiling: 13, campaignSchema: "hil-front-forecast-nov26-campaign-v1",
  label: "HIL November 26 prospective attachment and pressure comparison", plan: "docs/plans/hil-front-forecast-nov26.md",
  budgetBasis: "Thirteen finite HIL rows alongside four fine workers. Retain pre-continuation forecasts, width switch and near-axis precursor fields. No wall deadline.",
});

export async function runFrontForecastBatch(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  if (command !== "run-row" && command !== "resume-row") return runHilOperationalBatch(FRONT_FORECAST_CONFIG);
  if (args.length !== 2) throw new Error("row command requires exactly row ID and output directory");
  const entry = FRONT_FORECAST_ROWS.find(e => e.row.id === args[0]);
  if (!entry) throw new Error(`unknown HIL forecast row: ${args[0]}`);
  const result = runFrontForecastWorker(entry, args[1], command === "run-row" ? "create" : "resume", {
    heartbeat: message => console.log(`${new Date().toISOString()} ${message}`),
  });
  if (result.stopReason === "solver-error" || result.stopReason === "unconverged" || result.integrityErrors.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runFrontForecastBatch().catch((error: unknown) => {
    console.error(error instanceof Error ? error.stack ?? error.message : String(error)); process.exitCode = 1;
  });
}

// SCRATCH preload (not evidence): node --import <this file> verification/axisymmetric/main.ts rows --set jan
// --only jat-0p4,jat-0p2,jat-0p1 --out <scratch dir>, with CORNER_LAW=off|basal|prism.
// Registers a synchronous module-resolution hook (node:module registerHooks) that sends every import of
// solver-axi/src/stepped.ts, from any parent but the replacement itself, to stepped-corner.mts, the way
// January's probe replaced terrace.ts (evidence/phase10-axisymmetric-jan/probe/hook-alltop.mts) and the
// negative controls replace stepped.ts under vitest. Refuses any command that is not the harness's rows
// command on the three permitted January ids into this scratch folder: no 0.05 um row can start.
// At exit it prints what it redirected and what the replacement did.
import { registerHooks } from "node:module";
import { writeSync } from "node:fs";
import { resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";

const SCRATCH = fileURLToPath(new URL("../", import.meta.url)).toLowerCase(); // ...\scratchpad\corner\
const PERMITTED = new Set(["jat-0p4", "jat-0p2", "jat-0p1"]);

function refuse(why: string): never {
  writeSync(2, `register-corner: REFUSED: ${why}\n`);
  process.exit(64);
}

const mode = process.env.CORNER_LAW;
if (mode !== "off" && mode !== "basal" && mode !== "prism") refuse(`CORNER_LAW must be off, basal or prism, got ${String(mode)}`);
const argv = process.argv.slice(2);
const main = (process.argv[1] ?? "").split("\\").join("/").toLowerCase();
if (!main.endsWith("verification/axisymmetric/main.ts")) refuse(`the main script is not the harness: ${process.argv[1]}`);
const value = (name: string): string | undefined => {
  const k = argv.indexOf(name);
  return k === -1 ? undefined : argv[k + 1];
};
if (argv[0] !== "rows" || value("--set") !== "jan") refuse(`only "rows --set jan" is permitted: ${argv.join(" ")}`);
const only = value("--only");
if (only === undefined) refuse("--only is required (without it the 0.05 um rows would run)");
for (const prefix of only.split(",")) if (!PERMITTED.has(prefix)) refuse(`--only prefix ${prefix} is not one of ${[...PERMITTED].join(", ")}`);
const out = value("--out");
if (out === undefined || !resolvePath(out).toLowerCase().startsWith(SCRATCH)) refuse(`--out must lie in ${SCRATCH}: ${String(out)}`);

const WRAPPER = new URL("./stepped-corner.mts", import.meta.url).href;
let originalStepped: string | null = null;
let redirected = 0;
const parents = new Set<string>();
registerHooks({
  resolve(specifier: string, context: any, nextResolve: any) {
    if (specifier === "corner-hook:original-stepped" || specifier === "corner-hook:original-terrace") {
      if (context.parentURL !== WRAPPER || originalStepped === null) throw new Error(`register-corner: ${specifier} asked for by ${String(context.parentURL)} before any redirect`);
      const url = specifier === "corner-hook:original-stepped" ? originalStepped : new URL("./terrace.ts", originalStepped).href;
      return nextResolve(url, context);
    }
    const result = nextResolve(specifier, context);
    if (result.url.toLowerCase().endsWith("/solver-axi/src/stepped.ts") && context.parentURL !== WRAPPER) {
      if (originalStepped === null) originalStepped = result.url;
      else if (originalStepped !== result.url) throw new Error(`register-corner: stepped.ts resolved to two URLs: ${originalStepped} and ${result.url}`);
      redirected++;
      parents.add(String(context.parentURL).replace(/^.*\/snowflake\/\.claude\/worktrees\/[^/]+\//, ""));
      return { ...result, url: WRAPPER };
    }
    return result;
  },
});

process.on("exit", (code) => {
  const stats = (globalThis as any).__cornerStats;
  writeSync(
    1,
    `register-corner: CORNER_LAW=${mode}; stepped.ts imports redirected ${redirected} (from ${[...parents].sort().join(", ")}); ` +
      `original ${originalStepped ?? "never resolved"}; replacement ${stats === undefined ? "NEVER LOADED" : JSON.stringify(stats)}; exit ${code}\n`,
  );
});

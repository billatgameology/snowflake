// PROBE ONLY (scratch, never evidence): serves pcg-jacobi.ts in place of solver-axi/src/pcg.ts,
// in memory, so the rows run with the diagonally scaled convergence test. The file on disk is not
// touched.
import { readFileSync } from "node:fs";
const patched = readFileSync(new URL("./pcg-jacobi.ts", import.meta.url), "utf8");
export async function load(url, context, nextLoad) {
  const result = await nextLoad(url, context);
  if (url.replaceAll("\\", "/").endsWith("/solver-axi/src/pcg.ts")) {
    return { ...result, source: patched };
  }
  return result;
}

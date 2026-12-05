// SCRATCH module replacement of solver-axi/src/stepped.ts (not evidence, not registered). Loaded only
// through register-corner.mts's resolve hook, which sends solver-axi's own imports of ./stepped.ts here.
// Every export is the registered module's, except allTopClassification:
//   CORNER_LAW=off    the registered function's own result object, unchanged (the identity switch);
//   CORNER_LAW=basal  corner-basal: the registered result with TERRACE_LAW_BASAL on every cell whose class
//                     is TERRACE_KINK or TERRACE_CONCAVE, nothing else changed (runs, top flags, classes,
//                     so terraceAreaFactors keeps the window F on those cells, as under all-top);
//   CORNER_LAW=prism  corner-prism (design information only): the same with TERRACE_LAW_PRISM.
// "corner-hook:original-*" are resolved by the hook to the exact URLs solver-axi itself resolved, so the
// registered stepped.ts and terrace.ts are the same module instances newton.ts uses.
// Numerics and development evidence only; no physical or validation claim.
export * from "corner-hook:original-stepped";
import * as original from "corner-hook:original-stepped";
import { TERRACE_CONCAVE, TERRACE_KINK, TERRACE_LAW_BASAL, TERRACE_LAW_ONE, TERRACE_LAW_PRISM } from "corner-hook:original-terrace";

const MODE = process.env.CORNER_LAW;
if (MODE !== "off" && MODE !== "basal" && MODE !== "prism") throw new Error(`stepped-corner: CORNER_LAW must be off, basal or prism, got ${String(MODE)}`);
// The registered codes, as terrace.ts states them (a guard against reading the wrong module).
if (TERRACE_KINK !== 5 || TERRACE_CONCAVE !== 6 || TERRACE_LAW_ONE !== 0 || TERRACE_LAW_BASAL !== 1 || TERRACE_LAW_PRISM !== 2) {
  throw new Error("stepped-corner: terrace.ts's codes are not the registered ones");
}
const TARGET = MODE === "basal" ? TERRACE_LAW_BASAL : MODE === "prism" ? TERRACE_LAW_PRISM : null;

/** What the replacement did, printed by the hook at exit. */
export const cornerStats = {
  mode: MODE,
  calls: 0,
  kinkCells: 0,
  concaveCells: 0,
  largestCornerCellsPerCall: 0,
  /** Corner cells whose registered law was not TERRACE_LAW_ONE (expected zero under all-top). */
  cornerCellsNotAtOne: 0,
  /** Cells whose law the replacement changed, summed over calls (zero when the switch is off). */
  lawChanges: 0,
};
(globalThis as any).__cornerStats = cornerStats;

export function allTopClassification(...args: Parameters<typeof original.allTopClassification>): ReturnType<typeof original.allTopClassification> {
  const registered = original.allTopClassification(...args);
  cornerStats.calls++;
  let corner = 0;
  for (let p = 0; p < registered.cellClass.length; p++) {
    const kind = registered.cellClass[p] as number;
    if (kind !== TERRACE_KINK && kind !== TERRACE_CONCAVE) continue;
    corner++;
    if (kind === TERRACE_KINK) cornerStats.kinkCells++;
    else cornerStats.concaveCells++;
    if (registered.law[p] !== TERRACE_LAW_ONE) cornerStats.cornerCellsNotAtOne++;
  }
  cornerStats.largestCornerCellsPerCall = Math.max(cornerStats.largestCornerCellsPerCall, corner);
  if (TARGET === null) return registered; // the identity switch: the registered function's own result
  const law = Uint8Array.from(registered.law);
  for (let p = 0; p < law.length; p++) {
    const kind = registered.cellClass[p] as number;
    if (kind !== TERRACE_KINK && kind !== TERRACE_CONCAVE) continue;
    if (law[p] !== TARGET) cornerStats.lawChanges++;
    law[p] = TARGET;
  }
  return { ...registered, law };
}

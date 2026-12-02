// SCRATCH cross-check of all-top (not evidence). Usage: node hook-alltop.mts 0.4 [0.2 ...]
// Registers a module-resolution hook that sends solver-axi's own imports of ./terrace.ts to
// terrace-alltop.mts (control 1's classifier), the way the V4 negative control replaces the module
// under vitest, then grows the case with solver-axi's growToTime on the top-terrace arm, i.e. the
// path a protocol's all-top arm would take. Writes runs/hook-alltop-<h>.json with every event's
// time, step and completed cells and the 4 s and 8 s fills and occupancy, for compare-hook.mts.
import { registerHooks } from "node:module";
import { writeFileSync } from "node:fs";

const WRAPPER = new URL("./terrace-alltop.mts", import.meta.url).href;
let redirected = 0;
registerHooks({
  resolve(specifier: string, context: any, nextResolve: any) {
    const result = nextResolve(specifier, context);
    if (result.url.toLowerCase().endsWith("/solver-axi/src/terrace.ts") && context.parentURL !== WRAPPER) {
      redirected++;
      return { ...result, url: WRAPPER };
    }
    return result;
  },
});
const WT = "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const axi: any = await import(`${WT}/solver-axi/src/index.ts`);
console.log(`terrace.ts imports redirected to control 1's classifier: ${redirected}`);

for (const hArg of process.argv.slice(2)) {
  const h = Number(hArg) * 1e-6;
  const coreCellsR = Math.round(6.4e-6 / h);
  const coreCellsZ = Math.round(10.4e-6 / h);
  const grid = axi.makeAxiGrid({ cellSizeM: h, coreCellsR, coreCellsZ, extentRM: 1.2e-3, extentZM: 1.2e-3 });
  const rCells = Math.round(2e-6 / h);
  const zCells = Math.round(4e-6 / h);
  const filled = axi.fillByCentre(grid, (rc: number, zc: number) => rc < rCells && zc < zCells);
  const t0 = performance.now();
  const r = axi.growToTime({
    grid,
    filled,
    arm: { kind: "top-terrace", set: "M1" },
    conditions: { tempC: -5, pressurePa: 101325, sigmaInfinity: 0.01 },
    outer: { side: "monopole", top: "monopole" },
    endTimeS: 8,
    readoutTimesS: [4],
  });
  // Every top run of every event is top (all runs of the classification): a sanity count.
  let notTop = 0;
  for (const e of r.events) for (const run of e.topRuns) if (!run.top) notTop++;
  const out = {
    hUm: Number(hArg),
    status: r.status,
    events: r.events.map((e: any) => [e.timeS, e.stepS, e.completed.map(([i, j]: [number, number]) => i + grid.nr * j)]),
    readout: { filled: Array.from(r.readouts[0].filled), fill: Array.from(r.readouts[0].fill) },
    final: { filled: Array.from(r.final.filled), fill: Array.from(r.final.fill) },
    wallS: (performance.now() - t0) / 1000,
  };
  writeFileSync(new URL(`./runs/hook-alltop-${hArg.replace(".", "p")}.json`, import.meta.url), JSON.stringify(out));
  console.log(`h ${hArg} um: growToTime under control 1's classifier: status ${r.status}, ${r.events.length} events, non-top runs listed ${notTop}, wall ${out.wallS.toFixed(1)} s`);
}

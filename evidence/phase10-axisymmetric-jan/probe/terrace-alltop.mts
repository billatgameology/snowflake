// SCRATCH module replacement of solver-axi/src/terrace.ts for hook-alltop.mts (not evidence): every
// export unchanged except classifyTerraces, which is control 1's (solver-axi/test/negative-controls
// .test.ts:70-76): every run a top terrace, laws from terraceLaws.
export * from "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/solver-axi/src/terrace.ts";
import * as original from "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/solver-axi/src/terrace.ts";

export function classifyTerraces(grid: any, filled: Uint8Array): any {
  const result = original.classifyTerraces(grid, filled);
  const runs = result.runs.map((run: any) => ({ ...run, top: true }));
  return { ...result, runs, ...original.terraceLaws(grid, result.cellClass, runs) };
}

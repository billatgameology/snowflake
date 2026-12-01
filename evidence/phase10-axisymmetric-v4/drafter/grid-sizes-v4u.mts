// SCRATCH (drafter, read-only for the repository): grid sizes for the v4u rows on the 8.0 x 12.0 um core at
// 1,200 um, beside the 6.4 x 10.4 um rows, on solver-axi's own makeAxiGrid. No solve, no write.
const WT = "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const axi: any = await import(`${WT}/solver-axi/src/index.ts`);
const rows: Array<[string, number, number, number, number]> = [
  ["core 6.4 x 10.4, 1200 um, h 0.4", 0.4e-6, 6.4e-6, 10.4e-6, 1200e-6],
  ["core 8.0 x 12.0, 1200 um, h 0.4", 0.4e-6, 8.0e-6, 12.0e-6, 1200e-6],
  ["core 6.4 x 10.4, 1200 um, h 0.2", 0.2e-6, 6.4e-6, 10.4e-6, 1200e-6],
  ["core 8.0 x 12.0, 1200 um, h 0.2", 0.2e-6, 8.0e-6, 12.0e-6, 1200e-6],
  ["core 6.4 x 10.4, 1200 um, h 0.1", 0.1e-6, 6.4e-6, 10.4e-6, 1200e-6],
  ["core 8.0 x 12.0, 1200 um, h 0.1", 0.1e-6, 8.0e-6, 12.0e-6, 1200e-6],
  ["core 8.0 x 12.0, 2400 um, h 0.1", 0.1e-6, 8.0e-6, 12.0e-6, 2400e-6],
  ["core 6.4 x 10.4, 1200 um, h 0.05", 0.05e-6, 6.4e-6, 10.4e-6, 1200e-6],
  ["core 8.0 x 12.0, 1200 um, h 0.05", 0.05e-6, 8.0e-6, 12.0e-6, 1200e-6],
];
for (const [label, h, coreR, coreZ, extent] of rows) {
  const coreCellsR = Math.round(coreR / h);
  const coreCellsZ = Math.round(coreZ / h);
  const grid = axi.makeAxiGrid({ cellSizeM: h, coreCellsR, coreCellsZ, extentRM: extent, extentZM: extent });
  console.log(`${label}: core ${coreCellsR} x ${coreCellsZ}, nr ${grid.nr} nz ${grid.nz} n ${grid.nr * grid.nz}; ratio r ${grid.ratioR} z ${grid.ratioZ}`);
}

// Scratch (read-only): grid sizes of the brief's V4 rows on solver-axi's own makeAxiGrid, and the
// start cylinder by cell-centre fill through the harness's disc body rule. No repository file is written.
const WT = "file:///C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const axi: any = await import(`${WT}/solver-axi/src/index.ts`);
const shapes: any = await import(`${WT}/verification/axisymmetric/shapes.ts`);

const rows: Array<[string, number, number, number, number]> = [
  ["v4t-0p4", 0.4e-6, 6.4e-6, 10.4e-6, 1200e-6],
  ["v4t-0p2", 0.2e-6, 6.4e-6, 10.4e-6, 1200e-6],
  ["v4t-0p1", 0.1e-6, 6.4e-6, 10.4e-6, 1200e-6],
  ["v4t-0p05", 0.05e-6, 6.4e-6, 10.4e-6, 1200e-6],
  ["v4d-0p1", 0.1e-6, 8.0e-6, 12.0e-6, 2400e-6],
];
for (const [id, h, coreR, coreZ, extent] of rows) {
  const coreCellsR = Math.round(coreR / h);
  const coreCellsZ = Math.round(coreZ / h);
  const grid = axi.makeAxiGrid({ cellSizeM: h, coreCellsR, coreCellsZ, extentRM: extent, extentZM: extent });
  const body = { kind: "disc", radiusCells: Math.round(2e-6 / h), halfThicknessCells: Math.round(4e-6 / h) };
  const viaBody = axi.fillByCentre(grid, (r: number, z: number) => shapes.insideNominalBody(body, r, z));
  const viaProbe = axi.fillByCentre(grid, (r: number, z: number) => r < 2e-6 / h && z < 4e-6 / h);
  let same = true;
  let count = 0;
  for (let p = 0; p < viaBody.length; p++) {
    if (viaBody[p] !== viaProbe[p]) same = false;
    count += viaBody[p];
  }
  const n = grid.nr * grid.nz;
  // Growth field file of one state: u, fill + 10 operator arrays of n, areaR (nr+1) nz, areaZ nr (as GROWTH_FIELD_ARRAY_NAMES).
  const oneState = 8 * (13 * n + (grid.nr + 1) * grid.nz + grid.nr - n);
  console.log(
    `${id}: core ${coreCellsR} x ${coreCellsZ}, stretched ${grid.stretchedCellsR} x ${grid.stretchedCellsZ}, nr ${grid.nr} nz ${grid.nz} n ${n}; ` +
      `ratio r ${grid.ratioR} z ${grid.ratioZ}; start body disc ${body.radiusCells} x ${body.halfThicknessCells} cells, ${count} filled, equal to the probe's fill: ${same}; ` +
      `one growth-state field file ~${(oneState / 1e6).toFixed(2)} MB`,
  );
}

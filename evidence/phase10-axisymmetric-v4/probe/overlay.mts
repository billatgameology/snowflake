// SCRATCH: draw final crystals of several runs side by side on one physical raster (not evidence).
// Usage: node overlay.mts <raster um> <r max um> <z min um> <z max um> <run.json> ...
// A raster point is '#' when it lies in a completed ice cell, '+' when it lies in an empty cell with
// fill >= 0.5, '.' otherwise. Points sit at raster-cell centres.
import { readFileSync } from "node:fs";
import { makeCase } from "./v4lib.mts";

const um = 1e-6;
const [rasterS, rMaxS, zMinS, zMaxS, ...paths] = process.argv.slice(2);
const raster = Number(rasterS) * um;
const rMax = Number(rMaxS) * um;
const zMin = Number(zMinS) * um;
const zMax = Number(zMaxS) * um;
const nCols = Math.round(rMax / raster);
const nRows = Math.round((zMax - zMin) / raster);
const pictures: string[][] = [];
const titles: string[] = [];
for (const path of paths as string[]) {
  const r = JSON.parse(readFileSync(path, "utf8"));
  const { grid } = makeCase(r.options);
  const nr = grid.nr;
  const filled = new Uint8Array(grid.nr * grid.nz);
  const fill = new Float64Array(grid.nr * grid.nz);
  for (const [i, j] of r.finalCrystal.filledCells as Array<[number, number]>) filled[i + nr * j] = 1;
  for (const [i, j, f] of r.finalCrystal.partial as Array<[number, number, number]>) fill[i + nr * j] = f;
  const h = grid.cellSizeM;
  const lines: string[] = [];
  for (let row = nRows - 1; row >= 0; row--) {
    let line = "";
    const z = zMin + (row + 0.5) * raster;
    for (let col = 0; col < nCols; col++) {
      const rr = (col + 0.5) * raster;
      const i = Math.floor(rr / h);
      const j = Math.floor(z / h);
      const p = i + nr * j;
      line += filled[p] === 1 ? "#" : (fill[p] as number) >= 0.5 ? "+" : ".";
    }
    lines.push(line);
  }
  pictures.push(lines);
  const mode = r.options.completionsPerSolve > 1 ? ` ${r.batchMode} K${r.options.completionsPerSolve}` : "";
  titles.push(`h ${grid.cellSizeM / um} um${mode}`.padEnd(nCols));
}
console.log(`raster ${rasterS} um; columns r = 0..${rMaxS} um (left = axis), rows z = ${zMinS}..${zMaxS} um (top = ${zMaxS})`);
console.log(`z(um)  ${titles.join("   ")}`);
for (let k = 0; k < nRows; k++) {
  const z = zMax - (k + 0.5) * raster;
  console.log(`${(z / um).toFixed(2).padStart(5)}  ${pictures.map((pic) => pic[k]).join("   ")}`);
}

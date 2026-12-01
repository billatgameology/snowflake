// WP4 V1-V3 protocol item 2, "Grid" and "Geometry, exact": uniform core cells, then the fewest
// cells at ratio 1.1 that reach the outer extent with the ratio lowered so the last edge lands
// on it; exact ring volumes and face areas. Every expectation is recomputed here by a different
// route (closed-form geometric sums, telescoping volumes), not read back from the module.

import { describe, expect, it } from "vitest";
import {
  AXI_STRETCH_RATIO,
  axialFaceArea,
  axisEdges,
  makeAxiGrid,
  radialFaceArea,
  ringVolume,
} from "../src/index.ts";

const H = 0.35e-6;

/** Fewest n with sum_{k=1..n} 1.1^k >= target, from the closed form 11 (1.1^n - 1). */
function fewestCells(target: number): number {
  return Math.ceil(Math.log(target / 11 + 1) / Math.log(1.1) - 1e-12);
}

/** sum_{k=1..n} q^k by the closed form. */
function closedSum(q: number, n: number): number {
  return (q * (q ** n - 1)) / (q - 1);
}

describe("solver-axi grid (protocol item 2)", () => {
  it("keeps a core with no stretched cells when the extent is the core's end", () => {
    const axis = axisEdges({ cellSizeM: H, coreCells: 4, extentM: 4 * H });
    expect(axis.stretchedCells).toBe(0);
    expect(axis.ratio).toBeNull();
    expect(Array.from(axis.edges)).toEqual([0, H, 2 * H, 3 * H, 4 * H]);
  });

  it("stretches the V3 cylinder's r axis to b with the fewest cells and a lowered ratio", () => {
    for (const [shellCells, expectedCount, printedRatio] of [
      [32, 6, 1.0828],
      [160, 28, 1.0955],
    ] as const) {
      const axis = axisEdges({ cellSizeM: H, coreCells: 24, extentM: shellCells * H });
      const target = shellCells - 24;
      expect(axis.stretchedCells).toBe(expectedCount);
      expect(axis.stretchedCells).toBe(fewestCells(target));
      // One cell fewer at 1.1 does not reach the extent; this many does.
      expect(closedSum(AXI_STRETCH_RATIO, expectedCount - 1)).toBeLessThan(target);
      expect(closedSum(AXI_STRETCH_RATIO, expectedCount)).toBeGreaterThanOrEqual(target);
      // The lowered ratio solves sum q^k = target; the reviewers' 1D rerun printed it to 4 places.
      const q = axis.ratio as number;
      expect(q).toBeLessThanOrEqual(AXI_STRETCH_RATIO);
      expect(Math.abs(closedSum(q, expectedCount) / target - 1)).toBeLessThan(1e-12);
      expect(q.toFixed(4)).toBe(printedRatio.toFixed(4));
      // Uniform core, geometric stretched cells of size h q^k, last edge exactly on b.
      const edges = Array.from(axis.edges);
      expect(edges.length).toBe(24 + expectedCount + 1);
      for (let i = 1; i <= 24; i++) expect(Math.abs(edges[i]! - edges[i - 1]! - H)).toBeLessThan(1e-12 * H);
      for (let k = 1; k < expectedCount; k++) {
        const size = edges[24 + k]! - edges[24 + k - 1]!;
        expect(Math.abs(size / (H * q ** k) - 1)).toBeLessThan(1e-9);
      }
      expect(edges[edges.length - 1]).toBe(shellCells * H);
    }
  });

  it("builds the 16-cell V1 grid to exactly 200 radii with volumes summing to the cylinder", () => {
    const radius = 5.6e-6;
    const h = radius / 16;
    const grid = makeAxiGrid({ cellSizeM: h, coreCellsR: 24, coreCellsZ: 24, extentRM: 200 * radius, extentZM: 200 * radius });
    expect(grid.re[grid.nr]).toBe(200 * radius);
    expect(grid.ze[grid.nz]).toBe(200 * radius);
    expect(grid.stretchedCellsR).toBe(fewestCells(200 * 16 - 24));
    expect(grid.nr).toBe(24 + grid.stretchedCellsR);
    // The probe's grid kept ratio 1.1 and overshot with the same cell count (84 x 84).
    expect(grid.nr).toBe(84);
    // Centres are interval midpoints.
    for (let i = 0; i < grid.nr; i++) expect(grid.rc[i]).toBe(0.5 * (grid.re[i]! + grid.re[i + 1]!));
    // Ring volumes telescope to pi R^2 Z; face areas follow the exact formulas.
    let total = 0;
    for (let j = 0; j < grid.nz; j++) {
      const dz = grid.ze[j + 1]! - grid.ze[j]!;
      for (let i = 0; i < grid.nr; i++) total += ringVolume(grid.re[i]!, grid.re[i + 1]!, dz);
    }
    const cylinder = Math.PI * grid.re[grid.nr]! ** 2 * grid.ze[grid.nz]!;
    expect(Math.abs(total / cylinder - 1)).toBeLessThan(1e-12);
  });

  it("gives the exact ring areas: zero on the axis, 2 pi r dz and pi (r1^2 - r0^2)", () => {
    expect(radialFaceArea(0, H)).toBe(0);
    expect(Math.abs(radialFaceArea(3 * H, H) / (6 * Math.PI * H * H) - 1)).toBeLessThan(1e-15);
    expect(Math.abs(axialFaceArea(2 * H, 3 * H) / (5 * Math.PI * H * H) - 1)).toBeLessThan(1e-15);
    expect(Math.abs(ringVolume(2 * H, 3 * H, 2 * H) / (10 * Math.PI * H ** 3) - 1)).toBeLessThan(1e-15);
    // A ring's volume is its axial face times its height.
    expect(Math.abs(ringVolume(5 * H, 6 * H, 0.5 * H) / (axialFaceArea(5 * H, 6 * H) * 0.5 * H) - 1)).toBeLessThan(1e-15);
  });

  it("refuses an extent inside the core and a non-integer core", () => {
    expect(() => axisEdges({ cellSizeM: H, coreCells: 10, extentM: 5 * H })).toThrow(/inside the core/);
    expect(() => axisEdges({ cellSizeM: H, coreCells: 2.5, extentM: 10 * H })).toThrow(/positive integer/);
  });
});

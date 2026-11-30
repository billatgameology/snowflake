// DESIGN PROBE, NOT THE ORACLE AND NOT EVIDENCE ABOUT IT (proposed decision 0064). A geometric
// count, with no vapor solve: how much surface area do the candidate per-pixel areas credit a
// lattice ball with, against the sphere of the same volume? In the limit where the surface
// kinetics set the rate, the credited growth is proportional to this area, so its ratio to the
// sphere's area is the error that limit carries. It also counts how the [20] class (two
// in-plane attached neighbours, none vertical) splits into adjacent pairs, which is a flat
// prism facet, and pairs 120 or 180 degrees apart, which are not.
//
// Usage: node probe-area-count.ts <repoRoot> <outJson>
import { writeFileSync } from "node:fs";

const [root, outJson] = process.argv.slice(2);
const shapes = await import(`file:///${root}/verification/known-answer/shapes.ts`);

const SQRT3 = Math.sqrt(3);
const SITE_VOLUME = SQRT3 / 2; // also the basal face area, in cells squared
// In-plane neighbour directions in angular order, 60 degrees apart.
const RING: Array<[number, number]> = [
  [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1],
];

function count(radiusCells: number) {
  // In axial coordinates a ball of radius R reaches |i| or |j| of 2R/sqrt(3), not R.
  const extent = Math.ceil((2 * radiusCells) / SQRT3) + 2;
  const n = 2 * extent + 1;
  const plane = n * n;
  const attached = new Uint8Array(plane * n);
  let sites = 0;
  for (let k = -extent; k <= extent; k++) {
    for (let j = -extent; j <= extent; j++) {
      for (let i = -extent; i <= extent; i++) {
        if (shapes.inPlaneSquared(i, j) + k * k <= radiusCells * radiusCells) {
          attached[(k + extent) * plane + (j + extent) * n + (i + extent)] = 1;
          sites++;
        }
      }
    }
  }
  const isIce = (i: number, j: number, k: number): boolean => {
    if (Math.abs(i) > extent || Math.abs(j) > extent || Math.abs(k) > extent) return false;
    return attached[(k + extent) * plane + (j + extent) * n + (i + extent)] === 1;
  };
  let boundary = 0;
  let unit = 0;
  let facet = 0;
  let contact = 0;
  let prismAdjacent = 0;
  let prism120 = 0;
  let prism180 = 0;
  let basal = 0;
  for (let k = -extent; k <= extent; k++) {
    for (let j = -extent; j <= extent; j++) {
      for (let i = -extent; i <= extent; i++) {
        if (isIce(i, j, k)) continue;
        const ring = RING.map(([di, dj]) => isIce(i + di, j + dj, k));
        const nT = ring.filter(Boolean).length;
        const nZ = (isIce(i, j, k + 1) ? 1 : 0) + (isIce(i, j, k - 1) ? 1 : 0);
        if (nT + nZ === 0) continue;
        boundary++;
        unit += 1;
        contact += nZ + nT / SQRT3;
        if (nT === 0 && nZ === 1) basal++;
        if (nT === 2 && nZ === 0) {
          facet += 2 / SQRT3;
          const first = ring.indexOf(true);
          const second = ring.lastIndexOf(true);
          const gap = Math.min(second - first, 6 - (second - first));
          if (gap === 1) prismAdjacent++;
          else if (gap === 2) prism120++;
          else prism180++;
        } else {
          facet += 1;
        }
      }
    }
  }
  const radiusEquivalent = Math.cbrt((3 * sites * SITE_VOLUME) / (4 * Math.PI));
  const sphereArea = 4 * Math.PI * radiusEquivalent * radiusEquivalent;
  return {
    radiusCells,
    attachedSites: sites,
    boundaryCells: boundary,
    radiusEquivalent,
    // Credited area over the area of the sphere of the same volume.
    areaOverSphereUnit: (unit * SITE_VOLUME) / sphereArea,
    areaOverSphereFacet: (facet * SITE_VOLUME) / sphereArea,
    areaOverSphereContact: (contact * SITE_VOLUME) / sphereArea,
    basalCells: basal,
    prismClassCells: prismAdjacent + prism120 + prism180,
    prismAdjacentPairs: prismAdjacent,
    prismPairs120: prism120,
    prismPairs180: prism180,
  };
}

const rows = [6, 12, 24, 48, 96].map((radius) => {
  const row = count(radius);
  console.log(
    `ball ${String(radius).padStart(2)}: ${String(row.attachedSites).padStart(8)} sites, ${String(row.boundaryCells).padStart(6)} boundary cells; area over sphere: unit ${row.areaOverSphereUnit.toFixed(4)}, facet ${row.areaOverSphereFacet.toFixed(4)}, contact ${row.areaOverSphereContact.toFixed(4)}; ` +
      `[20] cells ${row.prismClassCells} (adjacent ${row.prismAdjacentPairs}, 120 degrees ${row.prismPairs120}, 180 degrees ${row.prismPairs180})`,
  );
  return row;
});
writeFileSync(outJson, `${JSON.stringify({ label: "design probe, not the oracle; a geometric count with no solve", rows }, null, 1)}\n`);

// ADR 0064 item 7, "Negative controls fail a [20] factor of 4/3 and of 1 under this policy" —
// executed, not argued. The solver reads the facet area from core's `balanceFacetArea`. This file
// replaces that one function inside the running solver and applies the planar checks of spec §4.4
// test 9. With the registered area they hold; with the per-contact 4/3 that decision 0009
// rejected, and with the unit value, they fail in the way the derivation says: the steady prism
// profile stops being a fixed point and the facet moves at 1.155 or 0.866 of the surface law.
//
// A mutated value changes nothing on a basal facet, which is checked too: the controls are
// specific to the prism area and do not fail for an unrelated reason.

import { describe, expect, it, vi } from "vitest";

const mutation = vi.hoisted(() => ({ prismArea: 2 / Math.sqrt(3) }));

vi.mock("@vcc/core", async (importOriginal) => {
  const original = await importOriginal<typeof import("@vcc/core")>();
  return {
    ...original,
    balanceFacetArea: (rawNT: number, rawNZ: number): number =>
      rawNT === 2 && rawNZ === 0 ? mutation.prismArea : original.balanceFacetArea(rawNT, rawNZ),
  };
});

import { coordsOf, domainCenter, hexDistance, type Dims } from "@vcc/core";
import { LKSolver } from "@vcc/solver-cpu";

const coefficient = 0.3;
const hexRadius = 6;
const layers = 9;
const half = (layers - 1) / 2;
const dims: Dims = { nx: 27, ny: 27, nz: 27 };
const center = domainCenter(dims);
const [ic, jc, kc] = center;
const sigmaSurface = 0.004;
const rowSpacing = Math.sqrt(3) / 2;

function plate(): LKSolver {
  return new LKSolver({
    surfacePolicy: "balance-hv-facet-v7",
    dims,
    center,
    tempC: -5,
    sigmaInfinity: 0.01,
    dxUm: 0.35,
    rngSeed: 1,
    farField: "reflecting",
    relaxTol: 1e9,
    relaxMaxSweeps: 1,
    seedRadius: hexRadius,
    seedThickness: layers,
    testMode: true,
    testAlphaOverride: () => coefficient,
  });
}

interface PlanarReading {
  /** Largest |sigma_b / sigma_surface - 1| over the facet interior after one sweep. */
  readonly profileDeviation: number;
  /** Normal speed over alphaHK * v_kin * sigma_b, one value shared by the facet interior. */
  readonly speedOverSurfaceLaw: number;
  readonly pixels: number;
}

/** One sweep and one interface update on the steady profile of the REGISTERED law. */
function readPrismFacet(): PlanarReading {
  const solver = plate();
  const firstRow = hexRadius + 1;
  const slope = coefficient * rowSpacing * (solver.dxM / solver.x0M);
  for (let index = 0; index < solver.sigma.length; index++) {
    if (solver.a[index] === 1 || solver.wall[index] === 1) continue;
    const di = coordsOf(dims, index)[0] - ic;
    solver.sigma[index] = di >= firstRow ? sigmaSurface * (1 + slope * (di - firstRow)) : sigmaSurface;
  }
  const interior = [...solver.boundaryCells()].filter((cell) => {
    const [i, j, k] = coordsOf(dims, cell);
    const dj = j - jc;
    return i - ic === firstRow && dj >= -hexRadius && dj <= -1 && Math.abs(k - kc) <= half - 1;
  });
  expect(solver.relaxField().converged).toBe(true);
  const boundaryValue = new Map(interior.map((cell) => [cell, solver.sigma[cell]]));
  const surface = solver.advanceSurface();
  const deltaTime = surface.deltaTimeSeconds as number;
  let profileDeviation = 0;
  let speedMin = Infinity;
  let speedMax = -Infinity;
  for (const cell of interior) {
    const sigmaBoundary = boundaryValue.get(cell) as number;
    profileDeviation = Math.max(profileDeviation, Math.abs(sigmaBoundary / sigmaSurface - 1));
    const speed = (solver.f[cell] * rowSpacing * solver.dxM) / deltaTime;
    const ratio = speed / (coefficient * solver.vKinMS * sigmaBoundary);
    speedMin = Math.min(speedMin, ratio);
    speedMax = Math.max(speedMax, ratio);
  }
  expect(speedMax - speedMin).toBeLessThan(1e-12);
  return { profileDeviation, speedOverSurfaceLaw: speedMax, pixels: interior.length };
}

function readBasalFacet(): PlanarReading {
  const solver = plate();
  const top = kc + half + 1;
  const slope = coefficient * (solver.dxM / solver.x0M);
  for (let index = 0; index < solver.sigma.length; index++) {
    if (solver.a[index] === 1 || solver.wall[index] === 1) continue;
    const k = coordsOf(dims, index)[2];
    solver.sigma[index] = k >= top ? sigmaSurface * (1 + slope * (k - top)) : sigmaSurface;
  }
  const interior = [...solver.boundaryCells()].filter((cell) => {
    const [i, j, k] = coordsOf(dims, cell);
    return k === top && hexDistance(i - ic, j - jc) <= hexRadius - 2;
  });
  expect(solver.relaxField().converged).toBe(true);
  const boundaryValue = new Map(interior.map((cell) => [cell, solver.sigma[cell]]));
  const surface = solver.advanceSurface();
  const deltaTime = surface.deltaTimeSeconds as number;
  let profileDeviation = 0;
  let speedMin = Infinity;
  let speedMax = -Infinity;
  for (const cell of interior) {
    const sigmaBoundary = boundaryValue.get(cell) as number;
    profileDeviation = Math.max(profileDeviation, Math.abs(sigmaBoundary / sigmaSurface - 1));
    const ratio = (solver.f[cell] * solver.dxM) / deltaTime / (coefficient * solver.vKinMS * sigmaBoundary);
    speedMin = Math.min(speedMin, ratio);
    speedMax = Math.max(speedMax, ratio);
  }
  expect(speedMax - speedMin).toBeLessThan(1e-12);
  return { profileDeviation, speedOverSurfaceLaw: speedMax, pixels: interior.length };
}

describe("balance-hv-facet-v7 — executed negative controls on the prism area (ADR 0064 item 7)", () => {
  it("passes the planar checks with the registered area 2/sqrt(3)", () => {
    mutation.prismArea = 2 / Math.sqrt(3);
    const prism = readPrismFacet();
    expect(prism.pixels).toBe(hexRadius * (layers - 2));
    expect(prism.profileDeviation).toBeLessThan(1e-13);
    expect(prism.speedOverSurfaceLaw).toBeCloseTo(1, 12);
    const basal = readBasalFacet();
    expect(basal.pixels).toBeGreaterThan(30);
    expect(basal.profileDeviation).toBeLessThan(1e-13);
    expect(basal.speedOverSurfaceLaw).toBeCloseTo(1, 12);
  });

  it("FAILS them with the per-contact area 4/3: the facet runs at 1.155 of the surface law", () => {
    mutation.prismArea = 4 / 3;
    const prism = readPrismFacet();
    // The registered profile is no longer a fixed point of the sweep...
    expect(prism.profileDeviation).toBeGreaterThan(5e-3);
    // ...and a filled row is over-credited by (4/3)*(sqrt(3)/2).
    expect(prism.speedOverSurfaceLaw).toBeCloseTo((4 / 3) * rowSpacing, 12);
    expect(Math.abs(prism.speedOverSurfaceLaw - 1)).toBeGreaterThan(0.15);
    // The basal facet does not read the mutated value.
    const basal = readBasalFacet();
    expect(basal.profileDeviation).toBeLessThan(1e-13);
    expect(basal.speedOverSurfaceLaw).toBeCloseTo(1, 12);
  });

  it("FAILS them with the unit area: the facet runs at 0.866 of the surface law", () => {
    mutation.prismArea = 1;
    const prism = readPrismFacet();
    expect(prism.profileDeviation).toBeGreaterThan(5e-3);
    expect(prism.speedOverSurfaceLaw).toBeCloseTo(rowSpacing, 12);
    expect(Math.abs(prism.speedOverSurfaceLaw - 1)).toBeGreaterThan(0.13);
    const basal = readBasalFacet();
    expect(basal.profileDeviation).toBeLessThan(1e-13);
    expect(basal.speedOverSurfaceLaw).toBeCloseTo(1, 12);
  });

  it("restores the registered area for anything that runs after this file's mutations", () => {
    mutation.prismArea = 2 / Math.sqrt(3);
    expect(readPrismFacet().speedOverSurfaceLaw).toBeCloseTo(1, 12);
  });
});

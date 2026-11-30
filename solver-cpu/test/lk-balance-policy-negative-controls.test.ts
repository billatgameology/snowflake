// ADR 0064 item 7, "Negative controls fail a [20] factor of 4/3 and of 1 under this policy" —
// executed, not argued. The solver reads the facet area from core's `balanceFacetArea`. This file
// replaces that one function inside the running solver and applies the planar checks of spec §4.4
// test 9. With the registered area they hold; with the per-contact 4/3 that decision 0009
// rejected, and with the unit value, they fail in the way the derivation says: the steady prism
// profile stops being a fixed point and the facet moves at 1.155 or 0.866 of the surface law.
//
// A mutated value changes nothing on a basal facet, which is checked too: the controls are
// specific to the prism area and do not fail for an unrelated reason.
//
// The same replacement gives the known-answer harness its executed control (WP1b protocol item 2):
// a solver that weights [20] by 1 fails the harness's growth-equals-transport check on a prism.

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
import { PERFECT_ABSORBER_PRESSURE_PA } from "../../verification/known-answer/cases.ts";
import {
  buildCase,
  KNOWN_ANSWER_BALANCE_POLICY,
  readStaticTotals,
  relaxInChunks,
  type StaticCase,
} from "../../verification/known-answer/static-solve.ts";
import { BALANCE_TOTALS_AGREEMENT_LIMIT } from "../../verification/known-answer/table.ts";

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

  // WP1b protocol item 2, Harness: "a control that weights [20] by 1 fails the
  // growth-equals-transport check on a prism" — executed through the harness itself. The solver
  // under test sinks and fills with the mutated area; the harness keeps its own written-out rule
  // (harnessFacetArea is a local function this file's replacement does not reach), so the two
  // totals it reads part company and it counts the disagreeing cells.
  const prismCase: StaticCase = {
    id: "test-prism",
    shape: { kind: "hexPrism", hexRadiusCells: 2, layers: 3 },
    alphaHKConstant: 1,
    pressurePa: PERFECT_ABSORBER_PRESSURE_PA,
    domainHalfExtent: 9,
  };
  function harnessReading() {
    const built = buildCase(prismCase, 100_000, KNOWN_ANSWER_BALANCE_POLICY);
    const outcome = relaxInChunks(built, 400_000);
    expect(outcome.converged).toBe(true);
    return readStaticTotals(built, prismCase.alphaHKConstant, outcome.lastReport);
  }

  it("the harness's growth-equals-transport check holds on a prism with the registered area", () => {
    mutation.prismArea = 2 / Math.sqrt(3);
    const totals = harnessReading();
    expect(totals.boundaryCensus["2,0"]).toBeGreaterThan(0);
    expect(totals.balance?.facetAreaMismatchCells).toBe(0);
    expect(Math.abs(totals.growthOverTransport - 1)).toBeLessThanOrEqual(BALANCE_TOTALS_AGREEMENT_LIMIT);
  });

  it("FAILS it when the solver weights [20] by 1, and with the per-contact 4/3", () => {
    for (const area of [1, 4 / 3]) {
      mutation.prismArea = area;
      const totals = harnessReading();
      // Every [20] cell is seen to disagree with the registered rule...
      expect(totals.balance?.facetAreaMismatchCells, String(area)).toBe(totals.boundaryCensus["2,0"]);
      // ...and growth, read with the registered area, is not what the field gave up.
      const deviation = totals.growthOverTransport - 1;
      expect(Math.abs(deviation), String(area)).toBeGreaterThan(1000 * BALANCE_TOTALS_AGREEMENT_LIMIT);
      // The sign follows the mutation: a solver that under-weights the facet sinks less than the
      // harness credits, and one that over-weights it sinks more.
      expect(Math.sign(deviation), String(area)).toBe(area < 2 / Math.sqrt(3) ? 1 : -1);
    }
  });

  it("restores the registered area for anything that runs after this file's mutations", () => {
    mutation.prismArea = 2 / Math.sqrt(3);
    expect(readPrismFacet().speedOverSurfaceLaw).toBeCloseTo(1, 12);
  });
});

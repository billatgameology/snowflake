// Numerics verification only (decision 0063 item 4): the reference side of one known-answer row.
// It never constructs the oracle: it uses the lattice shape only to count sites (the volume of
// the continuum body), the closed forms, the project's own one-dimensional sphere reference and
// the walk-on-spheres estimates. Pure module.

import { kineticLength, vKin } from "@vcc/core";
import { sphericalAnalytic } from "@vcc/solver-cpu";
import type { KnownAnswerCase } from "./cases.ts";
import {
  capacitanceInCavity,
  kineticSphereCapacitance,
  publishedFreeSpaceCapacitance,
} from "./references.ts";
import { circumscribedRadius, continuumBody, shapeOffsets, type ContinuumBody } from "./shapes.ts";
import { KNOWN_ANSWER_CONDITIONS, KNOWN_ANSWER_LABEL } from "./static-solve.ts";
import {
  capacitanceInCavityByWalk,
  cavityRadiusByWalk,
  freeSpaceCapacitanceByWalk,
  type Estimate,
  type WalkBody,
  type WalkCavity,
  type WalkOptions,
} from "./walk-on-spheres.ts";

export interface ReferenceOptions {
  readonly walkers: number;
  readonly seed: number;
  /** Capture thickness of the walk, in cells. */
  readonly epsilonCells: number;
}

// Every row uses the same seed, so the walks are common random numbers across rows: the cavity
// radius of two domain sizes is one draw rescaled, and the in-cavity and free-space inner
// launches of a row share their walkers until one nears a wall. That reduces the noise of
// differences (the K4 change, the far-field correction) and means deviations of different rows
// from an outside value are not independent confirmations. It introduces no bias.
export const DEFAULT_REFERENCE_OPTIONS: ReferenceOptions = {
  walkers: 4_000_000,
  seed: 20261130,
  epsilonCells: 1e-3,
};

export interface ReferenceRow {
  readonly schema: "phase10-known-answer-reference-v1";
  readonly label: typeof KNOWN_ANSWER_LABEL;
  readonly id: string;
  readonly options: ReferenceOptions;
  readonly siteCount: number;
  readonly body: ContinuumBody;
  readonly bodyCircumscribedRadiusCells: number;
  readonly cavity: WalkCavity;
  readonly cavityInscribedRadiusCells: number;
  /** Radius of the empty cavity seen from its centre, in cells. */
  readonly cavityRadius: Estimate;
  readonly kineticLengthCells: number;
  /** The reference the row is scored against, as a capacitance in cells, with how it was made. */
  readonly reference: {
    readonly capacitanceCells: number;
    readonly standardErrorCells: number;
    readonly kind: "sphere-analytic-with-cavity-radius" | "walk-in-cavity";
    readonly note: string;
  };
  /** Finite kinetics only: the project's sphere reference and this module's own series form. */
  readonly sphere: null | {
    readonly growthVelocityMS: number;
    readonly sigmaSurface: number;
    readonly finiteShellBias: number;
    readonly volumeRateM3PerS: number;
    readonly seriesFormCapacitanceCells: number;
    readonly freeSpaceCapacitanceCells: number;
  };
  /** Perfect absorbers only: independent walk estimates and the published form beside them. */
  readonly absorber: null | {
    readonly inCavityByWalk: Estimate;
    readonly launchRadiiCells: readonly [number, number];
    readonly freeSpaceByWalk: Estimate;
    readonly publishedFreeSpaceCells: number;
    readonly publishedKind: "exact" | "empirical-fit";
    readonly publishedSource: string;
    /** Named far-field correction: cavity value over free-space value, both by walk. */
    readonly farFieldCorrection: number;
    /** Leading-order cavity value from the published free-space form and the cavity radius. */
    readonly publishedInCavityLeadingOrderCells: number;
    /** Upper bound on the neglected kinetic resistance: kinetic length over the smallest half-dimension. */
    readonly neglectedKineticFraction: number;
  };
}

function smallestHalfDimension(body: ContinuumBody): number {
  switch (body.kind) {
    case "sphere":
      return body.radius;
    case "spheroid":
      return Math.min(body.equatorial, body.polar);
    case "hexPrism":
      return Math.min((Math.sqrt(3) / 2) * body.circumradius, body.halfLength);
  }
}

export function computeReference(
  row: KnownAnswerCase,
  options: ReferenceOptions = DEFAULT_REFERENCE_OPTIONS,
): ReferenceRow {
  const siteCount = shapeOffsets(row.shape).length;
  const body = continuumBody(row.shape, siteCount);
  const extent = row.domainHalfExtent;
  // The lattice shell passes through the centres of the cells at hex distance `extent` and at
  // |dk| = `extent`: a hexagonal prism of circumradius and half height `extent` cells.
  const cavity: WalkCavity = { kind: "hexPrism", circumradius: extent, halfHeight: extent };
  const inscribed = Math.min((Math.sqrt(3) / 2) * extent, extent);
  const circumscribed = circumscribedRadius(body);
  const walk: WalkOptions = {
    walkers: options.walkers,
    seed: options.seed,
    epsilon: options.epsilonCells,
  };
  const cavityRadius = cavityRadiusByWalk(cavity, walk);

  const { tempC, sigmaInfinity, dxUm } = KNOWN_ANSWER_CONDITIONS;
  const dxM = dxUm * 1e-6;
  const x0M = kineticLength(tempC, row.pressurePa);
  const kineticLengthCells = x0M / dxM;

  let sphere: ReferenceRow["sphere"] = null;
  if (body.kind === "sphere") {
    const radiusM = body.radius * dxM;
    const analytic = sphericalAnalytic(
      { radiusM, farRadiusM: cavityRadius.value * dxM, sigmaInfinity, tempC, pressurePa: row.pressurePa },
      row.alphaHKConstant,
    );
    const freeSpace = kineticSphereCapacitance(body.radius, kineticLengthCells, row.alphaHKConstant);
    sphere = {
      growthVelocityMS: analytic.growthVelocityMS,
      sigmaSurface: analytic.sigmaSurface,
      finiteShellBias: analytic.finiteShellBias,
      volumeRateM3PerS: 4 * Math.PI * radiusM * radiusM * analytic.growthVelocityMS,
      seriesFormCapacitanceCells: capacitanceInCavity(freeSpace, cavityRadius.value),
      freeSpaceCapacitanceCells: freeSpace,
    };
  }

  let absorber: ReferenceRow["absorber"] = null;
  if (row.perfectAbsorber) {
    if (!(inscribed >= 1.5 * circumscribed)) {
      throw new Error(`cavity of ${row.id} is too small for the two-sphere estimate`);
    }
    const walkBody: WalkBody = body;
    const inner = 1.02 * circumscribed;
    const outer = 0.98 * inscribed;
    const inCavity = capacitanceInCavityByWalk(walkBody, cavity, inner, outer, walk);
    const freeSpace = freeSpaceCapacitanceByWalk(walkBody, circumscribed, walk);
    const published = publishedFreeSpaceCapacitance(body);
    absorber = {
      inCavityByWalk: inCavity.capacitance,
      launchRadiiCells: [inner, outer],
      freeSpaceByWalk: freeSpace.capacitance,
      publishedFreeSpaceCells: published.capacitance,
      publishedKind: published.kind,
      publishedSource: published.source,
      farFieldCorrection: inCavity.capacitance.value / freeSpace.capacitance.value,
      publishedInCavityLeadingOrderCells: capacitanceInCavity(published.capacitance, cavityRadius.value),
      neglectedKineticFraction: kineticLengthCells / smallestHalfDimension(body),
    };
  }

  // The registered routes (plan, WP1 protocol item 3): perfect absorbers, the K1p balls included,
  // are scored against the walk in the same cavity; only the finite-kinetics balls of K1 are
  // scored against the project's sphere reference with the cavity radius as its shell radius.
  // For a K1p ball the sphere value is still computed above and kept as a cross-check.
  let reference: ReferenceRow["reference"];
  if (absorber !== null) {
    reference = {
      capacitanceCells: absorber.inCavityByWalk.value,
      standardErrorCells: absorber.inCavityByWalk.standardError,
      kind: "walk-in-cavity",
      note: "capacitance of the volume-equivalent body inside the same hexagonal-prism cavity, by walk on spheres",
    };
  } else if (sphere !== null) {
    // The capacitance in cells is the volume rate over 4 pi x0 vKin sigmaInfinity dx.
    const capacitanceCells =
      sphere.volumeRateM3PerS / (4 * Math.PI * x0M * vKin(tempC) * sigmaInfinity * dxM);
    // d(1/C_cavity) = d(1/R_eff): the reference inherits the cavity radius's statistical error.
    const standardErrorCells =
      (capacitanceCells * capacitanceCells * cavityRadius.standardError) /
      (cavityRadius.value * cavityRadius.value);
    reference = {
      capacitanceCells,
      standardErrorCells,
      kind: "sphere-analytic-with-cavity-radius",
      note:
        "sphericalAnalytic with farRadiusM set to the cavity radius; exact for a centred sphere up to " +
        "sixth order in sphere radius over cavity size",
    };
  } else {
    throw new Error(`row ${row.id} has no reference route`);
  }

  return {
    schema: "phase10-known-answer-reference-v1",
    label: KNOWN_ANSWER_LABEL,
    id: row.id,
    options,
    siteCount,
    body,
    bodyCircumscribedRadiusCells: circumscribed,
    cavity,
    cavityInscribedRadiusCells: inscribed,
    cavityRadius,
    kineticLengthCells,
    reference,
    sphere,
    absorber,
  };
}

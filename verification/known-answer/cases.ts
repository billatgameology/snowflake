// Numerics verification only (decision 0063 item 4): the registered roster of known-answer rows,
// exactly as the WP1 protocol of docs/plans/phase10-two-month-program-nov30.md lists it (item 4,
// committed in fd64ff3 before this file existed). Pure module.

import type { LatticeShape } from "./shapes.ts";
import type { StaticCase } from "./static-solve.ts";

export const ONE_ATMOSPHERE_PA = 101325;
/** Perfect-absorber rows: at 100 atm the cell is about 240 kinetic lengths wide. */
export const PERFECT_ABSORBER_PRESSURE_PA = 100 * ONE_ATMOSPHERE_PA;

export type KnownAnswerFamily = "K1" | "K1p" | "K2" | "K3";

export interface KnownAnswerCase extends StaticCase {
  readonly family: KnownAnswerFamily;
  /** A marked resolution of gate G2. */
  readonly marked: boolean;
  /** For a K4 repeat, the id of the base row in the smaller domain; otherwise null. */
  readonly k4Of: string | null;
  /** True when the row is a perfect absorber (reference by walk); false for finite kinetics. */
  readonly perfectAbsorber: boolean;
  readonly description: string;
}

function k4Extent(base: number): number {
  const scaled = 1.5 * base;
  if (!Number.isInteger(scaled)) throw new Error("K4 domain must be 1.5 times an even base extent");
  return scaled;
}

function tag(value: number): string {
  return String(value).replace(".", "p");
}

function build(): KnownAnswerCase[] {
  const cases: KnownAnswerCase[] = [];

  // K1: balls with a constant coefficient at one atmosphere; K4 repeats every row.
  const ballDomains: ReadonlyArray<readonly [number, number]> = [
    [6, 24],
    [12, 40],
    [24, 60],
  ];
  for (const [radiusCells, extent] of ballDomains) {
    const shape: LatticeShape = { kind: "ball", radiusCells };
    for (const alphaHKConstant of [1, 0.1, 0.01]) {
      const id = `k1-ball${radiusCells}-a${tag(alphaHKConstant)}`;
      const common = {
        family: "K1" as const,
        shape,
        alphaHKConstant,
        pressurePa: ONE_ATMOSPHERE_PA,
        perfectAbsorber: false,
      };
      cases.push({
        ...common,
        id,
        domainHalfExtent: extent,
        marked: radiusCells === 12 && alphaHKConstant === 1,
        k4Of: null,
        description: `ball of radius ${radiusCells} cells, constant alphaHK ${alphaHKConstant}, 1 atm`,
      });
      cases.push({
        ...common,
        id: `${id}-k4`,
        domainHalfExtent: k4Extent(extent),
        marked: false,
        k4Of: id,
        description: `the same ball in a domain 1.5 times larger`,
      });
    }
    // K1p: the same ball as a perfect absorber, connecting K1 to K2 and K3.
    cases.push({
      family: "K1p",
      id: `k1p-ball${radiusCells}`,
      shape,
      alphaHKConstant: 1,
      pressurePa: PERFECT_ABSORBER_PRESSURE_PA,
      domainHalfExtent: extent,
      marked: false,
      k4Of: null,
      perfectAbsorber: true,
      description: `ball of radius ${radiusCells} cells as a perfect absorber (100 atm)`,
    });
  }

  // K2: 4:1 spheroids about lattice z as perfect absorbers. "8 cells on the short axis" is
  // read as a semi-axis; the 4-cell pair is the coarser row.
  const spheroids: ReadonlyArray<readonly [string, number, number, number, boolean]> = [
    ["oblate", 32, 8, 60, true],
    ["prolate", 8, 32, 60, true],
    ["oblate", 16, 4, 30, false],
    ["prolate", 4, 16, 30, false],
  ];
  for (const [name, equatorialCells, polarCells, extent, marked] of spheroids) {
    cases.push({
      family: "K2",
      id: `k2-${name}-${equatorialCells}-${polarCells}`,
      shape: { kind: "spheroid", equatorialCells, polarCells },
      alphaHKConstant: 1,
      pressurePa: PERFECT_ABSORBER_PRESSURE_PA,
      domainHalfExtent: extent,
      marked,
      k4Of: null,
      perfectAbsorber: true,
      description: `${name} spheroid, semi-axes ${equatorialCells} (equatorial) and ${polarCells} (polar) cells`,
    });
  }

  // K3: hexagonal prisms (hex radius r, t layers) as perfect absorbers; K4 repeats the marked ones.
  const prisms: ReadonlyArray<readonly [string, number, number, number, boolean]> = [
    ["plate", 25, 13, 48, true],
    ["block", 7, 15, 24, true],
    ["column", 7, 61, 58, true],
    ["plate", 13, 7, 28, false],
    ["block", 3, 7, 16, false],
    ["column", 3, 29, 28, false],
  ];
  for (const [name, hexRadiusCells, layers, extent, marked] of prisms) {
    const id = `k3-${name}-${hexRadiusCells}-${layers}`;
    const common = {
      family: "K3" as const,
      shape: { kind: "hexPrism", hexRadiusCells, layers } as const,
      alphaHKConstant: 1,
      pressurePa: PERFECT_ABSORBER_PRESSURE_PA,
      perfectAbsorber: true,
    };
    cases.push({
      ...common,
      id,
      domainHalfExtent: extent,
      marked,
      k4Of: null,
      description: `hexagonal ${name}, hex radius ${hexRadiusCells} cells, ${layers} layers`,
    });
    if (marked) {
      cases.push({
        ...common,
        id: `${id}-k4`,
        domainHalfExtent: k4Extent(extent),
        marked: false,
        k4Of: id,
        description: `the same prism in a domain 1.5 times larger`,
      });
    }
  }
  return cases;
}

export const KNOWN_ANSWER_CASES: readonly KnownAnswerCase[] = build();

export function knownAnswerCase(id: string): KnownAnswerCase {
  const found = KNOWN_ANSWER_CASES.find((candidate) => candidate.id === id);
  if (found === undefined) throw new Error(`unknown known-answer row: ${id}`);
  return found;
}

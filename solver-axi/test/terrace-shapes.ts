// WP4 V4 protocol (registered 2026-12-01), item 1, "Tests": the hand-built shapes of terrace.test.ts
// (a cylinder, a hollowed column with a rim, a one-cell spike, a staircase, kink and concave cells,
// axis and mirror-plane ends, and a down-step), with every expected class, run, end and top flag
// derived by hand from item 2's text, clause by clause. They are held in this fixture module, not in
// a test file, so that negative-controls.test.ts can show the down-step control failing on the same
// down-step shape (item 8). Not a test file: it registers no test.

import {
  TERRACE_BASAL_DOWN,
  TERRACE_BASAL_UP,
  TERRACE_CONCAVE,
  TERRACE_END_AXIS,
  TERRACE_END_EDGE,
  TERRACE_END_MIRROR,
  TERRACE_END_STEP,
  TERRACE_KINK,
  TERRACE_LAW_BASAL,
  TERRACE_LAW_PRISM,
  TERRACE_NONE,
  TERRACE_PRISM_IN,
  TERRACE_PRISM_OUT,
  type TerraceRun,
} from "../src/index.ts";

// ---------------------------------------------------------------------------------------------
// Hand-built shapes. A picture lists rows from the top (j = nz - 1) down to the mirror plane
// (j = 0); column i = 0 is at the axis, on the left. Occupancy: '#' filled, '.' empty. Expected
// classes: '#' filled, '.' not a boundary cell, 'u' basal-up, 'd' basal-down, 'o' prism-out,
// 'i' prism-in, 'k' kink, 'c' concave.

export const CLASS_OF: Record<string, number> = {
  "#": TERRACE_NONE,
  ".": TERRACE_NONE,
  u: TERRACE_BASAL_UP,
  d: TERRACE_BASAL_DOWN,
  o: TERRACE_PRISM_OUT,
  i: TERRACE_PRISM_IN,
  k: TERRACE_KINK,
  c: TERRACE_CONCAVE,
};
export const END_OF = { axis: TERRACE_END_AXIS, mirror: TERRACE_END_MIRROR, edge: TERRACE_END_EDGE, step: TERRACE_END_STEP } as const;
export type EndName = keyof typeof END_OF;

/** An expected run: class letter, line (row j or column i), first, last, the two ends, top. */
export type ExpectedRun = readonly [letter: "u" | "d" | "o" | "i", line: number, first: number, last: number, firstEnd: EndName, lastEnd: EndName, top: boolean];

export interface Shape {
  readonly name: string;
  readonly occupancy: readonly string[];
  readonly classes: readonly string[];
  /** Every run, basal rows from the mirror plane up (each from the axis out), then prism columns from the axis out (each from the mirror plane up). */
  readonly runs: readonly ExpectedRun[];
  /** The rim top's outer cell (i, j), or null. */
  readonly rimTopOuter: readonly [number, number] | null;
}

export function parse(picture: readonly string[]): { nr: number; nz: number; rows: string[] } {
  const nz = picture.length;
  const nr = (picture[0] as string).length;
  for (const row of picture) if (row.length !== nr) throw new Error(`picture row "${row}" is not ${nr} cells wide`);
  // rows[j] is the row at height j.
  return { nr, nz, rows: [...picture].reverse() };
}

export function occupancyOf(shape: Shape): { nr: number; nz: number; filled: Uint8Array } {
  const { nr, nz, rows } = parse(shape.occupancy);
  const filled = new Uint8Array(nr * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nr; i++) if ((rows[j] as string)[i] === "#") filled[i + nr * j] = 1;
  return { nr, nz, filled };
}

export const SHAPES: readonly Shape[] = [
  {
    // Clause 2: the end face's cells have one filled neighbour, below; the side's, one, at smaller r.
    // Clause 4: the end face reaches i = 0 (axis); beyond its last cell the supporting row 4 holds
    // (3, 4), empty: an outside edge. The side reaches j = 0 (mirror plane); beyond its last cell the
    // supporting column 2 holds (2, 5), empty: an outside edge. Both runs are top terraces.
    name: "cylinder",
    occupancy: ["......", "......", "......", "###...", "###...", "###...", "###...", "###..."],
    classes: ["......", "......", "uuu...", "###o..", "###o..", "###o..", "###o..", "###o.."],
    runs: [
      ["u", 5, 0, 2, "axis", "edge", true],
      ["o", 3, 0, 4, "mirror", "edge", true],
    ],
    rimTopOuter: [2, 5],
  },
  {
    // A column of radius 4 cells and half-length 6 with a rim two cells wide and two high, a hollow
    // over the axis. (1, 6) has ice below and at larger r: a kink. The hollow floor (0, 6) reaches
    // the axis; beyond it the supporting row 5 holds (1, 5), filled: a step, so it is not a top
    // terrace. The inner wall (1, 7) faces in; its supporting column 2 holds (2, 6), filled, below
    // it (step) and (2, 8), empty, above it (edge). The rim top (2..3, 8): beyond each end the
    // supporting row 7 holds (1, 7) and (4, 7), both empty: outside edges, a top terrace. The outer
    // side (4, 0..7) ends at the mirror plane and, past (4, 7), at (3, 8), empty: a top terrace.
    name: "hollowed column with a rim",
    occupancy: [".......", ".......", ".......", "..##...", "..##...", "####...", "####...", "####...", "####...", "####...", "####..."],
    classes: [".......", ".......", "..uu...", ".i##o..", "uk##o..", "####o..", "####o..", "####o..", "####o..", "####o..", "####o.."],
    runs: [
      ["u", 6, 0, 0, "axis", "step", false],
      ["u", 8, 2, 3, "edge", "edge", true],
      ["i", 1, 7, 7, "step", "edge", false],
      ["o", 4, 0, 7, "mirror", "edge", true],
    ],
    rimTopOuter: [3, 8],
  },
  {
    // A one-cell spike, (2, 3) and (2, 4), on a body of radius 4 and half-length 3. Its top (2, 5)
    // is a run of one cell whose supporting row 4 holds (1, 4) and (3, 4) beyond it, both empty: a
    // one-cell top terrace. Its sides (1, 4) facing in and (3, 4) facing out stand on the spike's
    // column 2: (2, 3) filled below (step), (2, 5) empty above (edge). (1, 3) and (3, 3) have ice
    // in r and z: kinks. The body's top (0, 3) ends at the axis and at (1, 2), filled: a step.
    name: "one-cell spike",
    occupancy: [".......", ".......", ".......", "..#....", "..#....", "####...", "####...", "####..."],
    classes: [".......", ".......", "..u....", ".i#o...", "uk#k...", "####o..", "####o..", "####o.."],
    runs: [
      ["u", 3, 0, 0, "axis", "step", false],
      ["u", 5, 2, 2, "edge", "edge", true],
      ["i", 1, 4, 4, "step", "edge", false],
      ["o", 3, 4, 4, "step", "edge", false],
      ["o", 4, 0, 2, "mirror", "edge", true],
    ],
    rimTopOuter: [2, 5],
  },
  {
    // A one-cell spike on the axis, (0, 3) and (0, 4), on a body of radius 3 and half-length 3. Its
    // top (0, 5) ends at the axis and at (1, 4), empty: a top terrace. Its side (1, 4) stands on
    // column 0: (0, 3) filled (step) and (0, 5) empty (edge). The body's top (2, 3) has (1, 2),
    // filled, beyond its first end: a step.
    name: "one-cell spike on the axis",
    occupancy: ["......", "......", "#.....", "#.....", "###...", "###...", "###..."],
    classes: ["......", "u.....", "#o....", "#ku...", "###o..", "###o..", "###o.."],
    runs: [
      ["u", 3, 2, 2, "step", "edge", false],
      ["u", 5, 0, 0, "axis", "edge", true],
      ["o", 1, 4, 4, "step", "edge", false],
      ["o", 3, 0, 2, "mirror", "edge", true],
    ],
    rimTopOuter: [0, 5],
  },
  {
    // A staircase of two-cell treads descending outward. Each riser's foot (2, 2), (4, 1) has ice
    // in r and z: a kink. The lower treads (3, 2) and (5, 1) have a filled cell beyond their inner
    // end in their supporting row, (2, 1) and (4, 0): steps rise from them, so they are not top
    // terraces. Beyond each tread's outer end the supporting cell is empty, (4, 1) and (6, 0) and,
    // for the top tread, (2, 2): outside edges, although ice lies one cell lower (down-steps).
    name: "staircase",
    occupancy: [".........", ".........", ".........", "##.......", "####.....", "######..."],
    classes: [".........", ".........", "uu.......", "##ku.....", "####ku...", "######o.."],
    runs: [
      ["u", 1, 5, 5, "step", "edge", false],
      ["u", 2, 3, 3, "step", "edge", false],
      ["u", 3, 0, 1, "axis", "edge", true],
      ["o", 6, 0, 0, "mirror", "edge", true],
    ],
    rimTopOuter: [1, 3],
  },
  {
    // A column (0..1, 0..4), a plate (2..3, 0..1) and a floating overhang (3..5, 3). (2, 2) has ice
    // at smaller r and below: a kink. (2, 3) has ice on both sides in r only, and (3, 2) below and
    // above only: two concave cells, one of each kind. (4, 2) and (5, 2) have ice above only:
    // basal-down, next to the concave cell (3, 2) in the same row; their supporting row 3 holds
    // (3, 3), filled, beyond the first end (step) and (6, 3), empty, beyond the last (edge). (2, 4)
    // faces out next to the basal-up run (3..5, 4) of the same row, a separate run: different
    // facing. The overhang's top ends at (2, 3) and (6, 3), both empty, and the column's top at the
    // axis and at (2, 4), empty: both top terraces, and the higher one is the rim top.
    name: "kink and concave cells",
    occupancy: ["........", "........", "........", "##......", "##.###..", "##......", "####....", "####...."],
    classes: ["........", "........", "uu......", "##ouuu..", "##c###o.", "##kcdd..", "####o...", "####o..."],
    runs: [
      ["d", 2, 4, 5, "step", "edge", false],
      ["u", 4, 3, 5, "edge", "edge", true],
      ["u", 5, 0, 1, "axis", "edge", true],
      ["o", 2, 4, 4, "step", "edge", false],
      ["o", 4, 0, 1, "mirror", "edge", true],
      ["o", 6, 3, 3, "edge", "edge", true],
    ],
    rimTopOuter: [1, 5],
  },
  {
    // A tube (3..4, 0..2) around the axis and a floating cap (0..2, 5). The tube's inner wall
    // (2, 0..2) faces in (ice at larger r) and reaches the mirror plane: a prism-in top terrace,
    // its last end at (3, 3), empty. The cap's underside (0..2, 4) has ice above only, basal-down,
    // and reaches the axis; past its last cell the supporting row 5 holds (3, 5), empty. The cap's
    // top (0..2, 6) reaches the axis too. Every run here is a top terrace.
    name: "axis and mirror-plane ends",
    occupancy: ["........", "........", "###.....", "........", "........", "...##...", "...##...", "...##..."],
    classes: ["........", "uuu.....", "###o....", "ddd.....", "...uu...", "..i##o..", "..i##o..", "..i##o.."],
    runs: [
      ["u", 3, 3, 4, "edge", "edge", true],
      ["d", 4, 0, 2, "axis", "edge", true],
      ["u", 6, 0, 2, "axis", "edge", true],
      ["i", 2, 0, 2, "mirror", "edge", true],
      ["o", 3, 5, 5, "edge", "edge", true],
      ["o", 5, 0, 2, "mirror", "edge", true],
    ],
    rimTopOuter: [2, 6],
  },
  {
    // A down-step: an upper level (0..2, 0..3) beside a lower one (3..5, 0..2). Past the upper
    // terrace's last cell (2, 4) the supporting row 3 holds (3, 3), empty, while (3, 2) one cell
    // lower is ice. Clause 4: the end is decided by the supporting row alone, so it is an outside
    // edge and the upper terrace is a top terrace. The lower terrace (4..5, 3) has (3, 2), filled,
    // beyond its first end: a step rises from it.
    name: "down-step",
    occupancy: [".........", ".........", "###......", "######...", "######...", "######..."],
    classes: [".........", "uuu......", "###kuu...", "######o..", "######o..", "######o.."],
    runs: [
      ["u", 3, 4, 5, "step", "edge", false],
      ["u", 4, 0, 2, "axis", "edge", true],
      ["o", 6, 0, 2, "mirror", "edge", true],
    ],
    rimTopOuter: [2, 4],
  },
];

export function expectedClasses(shape: Shape, nr: number, nz: number): Uint8Array {
  const { rows } = parse(shape.classes);
  const occupancy = parse(shape.occupancy).rows;
  const classes = new Uint8Array(nr * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nr; i++) {
      const letter = (rows[j] as string)[i] as string;
      // The class picture and the occupancy picture agree on the filled cells.
      if ((letter === "#") !== ((occupancy[j] as string)[i] === "#")) throw new Error(`${shape.name} (${i}, ${j}): the class and occupancy pictures disagree`);
      const value = CLASS_OF[letter];
      if (value === undefined) throw new Error(`unknown class letter ${letter}`);
      classes[i + nr * j] = value;
    }
  }
  return classes;
}

export function runOf(expected: ExpectedRun): Omit<TerraceRun, never> {
  const [letter, line, first, last, firstEnd, lastEnd, top] = expected;
  return { kind: CLASS_OF[letter] as number, line, first, last, firstEnd: END_OF[firstEnd], lastEnd: END_OF[lastEnd], top };
}

/** The laws the expected runs imply: a top run's cells take its facet's law; everything else one. */
export function expectedLaws(shape: Shape, nr: number, nz: number): { law: Uint8Array; top: Uint8Array } {
  const law = new Uint8Array(nr * nz);
  const top = new Uint8Array(nr * nz);
  for (const [letter, line, first, last, , , isTop] of shape.runs) {
    if (!isTop) continue;
    for (let k = first; k <= last; k++) {
      const basal = letter === "u" || letter === "d";
      const p = basal ? k + nr * line : line + nr * k;
      top[p] = 1;
      law[p] = basal ? TERRACE_LAW_BASAL : TERRACE_LAW_PRISM;
    }
  }
  return { law, top };
}

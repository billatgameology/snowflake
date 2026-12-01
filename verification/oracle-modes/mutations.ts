// Numerics verification and development evidence (WP3 protocol, docs/plans/
// phase10-two-month-program-nov30.md, items 5 and 7, reading R-M). The three registered source
// mutations of decision 0065 item 9, written as replacements on a copy of solver-cpu/src. Each
// search text must occur exactly once in its file, so a replacement can neither miss nor hit twice.
// They are executed, never reasoned: `main.ts mutant <name>` copies solver-cpu/src/*.ts under out/,
// applies the replacements there and records every file's SHA-256 before and after; the tracked
// source is never edited. Pure module: no Node APIs.

export const MUTATION_NAMES = ["step-x1p1", "far-field-off", "stop-1e-6"] as const;
export type MutationName = (typeof MUTATION_NAMES)[number];

export function isMutationName(value: unknown): value is MutationName {
  return typeof value === "string" && (MUTATION_NAMES as readonly string[]).includes(value);
}

export interface Replacement {
  /** File name inside solver-cpu/src. */
  readonly file: string;
  readonly search: string;
  readonly replace: string;
}

export interface MutationDefinition {
  readonly name: MutationName;
  /** The test it must fail, and where it is substituted (R-M). */
  readonly test: "i" | "ii";
  readonly substitutedIn: string;
  readonly description: string;
  /** What a run of it must show, or it is a failed execution rather than a detection (R-M). */
  readonly acting: string;
  readonly replacements: readonly Replacement[];
}

export const MUTATIONS: Readonly<Record<MutationName, MutationDefinition>> = Object.freeze({
  "step-x1p1": {
    name: "step-x1p1",
    test: "i",
    substitutedIn: "all six (i) cases, in place of each case's event run",
    description:
      "the event step's factor (1 + 4·Number.EPSILON) becomes 1.1·(1 + 4·Number.EPSILON), before the guards, " +
      "the fill and the landing logic",
    acting: "at least one completion clips more than 8·Number.EPSILON",
    replacements: [
      {
        file: "lk-solver.ts",
        search: "const step = (1 + 4 * Number.EPSILON) * smallestQuotient;",
        replace: "const step = 1.1 * (1 + 4 * Number.EPSILON) * smallestQuotient;",
      },
    ],
  },
  "far-field-off": {
    name: "far-field-off",
    test: "i",
    substitutedIn: "both m15 cases, in place of each case's event run",
    description:
      "the comparison that fires item 3 (b) is replaced by false; the difference is still computed and " +
      "recorded, and every update publishes its staged rate, the default's lag",
    acting:
      "no far-field update, and at least one update whose recorded shell-target difference exceeds " +
      "1e-6·sigmaInfinity",
    replacements: [
      {
        file: "lk-solver.ts",
        search: "const farFieldFires = shellTargetDifference > 1e-6 * this.sigmaInfinity;",
        replace: "const farFieldFires = false;",
      },
    ],
  },
  "stop-1e-6": {
    name: "stop-1e-6",
    test: "ii",
    substitutedIn: "all three (ii) rows, in place of each row's accelerated arm",
    description:
      "under relaxationMode accelerated only, a sweep is accepted when its residual (maxAbs / sigmaInfinity) is " +
      "below 1e-6 and the divergence criterion is not tested; the same predicate replaces the loop exit and " +
      "the report's converged, so the arm advances; plain relaxation is unchanged",
    acting: "at least one accepted relaxation whose report fails the unmutated dual criterion",
    replacements: [
      {
        file: "lk-solver.ts",
        search: "if (residual < this.relaxTol && divergenceSatisfied) break;",
        replace:
          'if (this.relaxationMode === "accelerated" ? residual < 1e-6 : residual < this.relaxTol && divergenceSatisfied) break;',
      },
      {
        // The conditional binds looser than the conjunction on the lines that follow, so the plain
        // branch keeps the unchanged two-criterion expression.
        file: "lk-solver.ts",
        search: "const converged =",
        replace: 'const converged = this.relaxationMode === "accelerated" ? residual < 1e-6 :',
      },
    ],
  },
});

/** Non-overlapping occurrences of `search` in `text`. */
export function occurrences(text: string, search: string): number {
  if (search.length === 0) throw new Error("a search text must not be empty");
  let count = 0;
  let from = 0;
  for (;;) {
    const at = text.indexOf(search, from);
    if (at === -1) return count;
    count++;
    from = at + search.length;
  }
}

/**
 * Apply a mutation's registered replacements to a copy of the sources (file name to text). Every
 * search text must occur exactly once in its file at the moment it is applied, or nothing is
 * returned: a mutation that misses its target, or could hit two places, is refused by name.
 */
export function applyMutation(
  name: MutationName,
  sources: ReadonlyMap<string, string>,
): Map<string, string> {
  if (!isMutationName(name)) throw new Error(`unknown mutation ${String(name)}`);
  const mutated = new Map(sources);
  for (const replacement of MUTATIONS[name].replacements) {
    const text = mutated.get(replacement.file);
    if (text === undefined) {
      throw new Error(`mutation ${name}: file ${replacement.file} is not among the copied sources`);
    }
    const found = occurrences(text, replacement.search);
    if (found !== 1) {
      throw new Error(
        `mutation ${name}: search text ${JSON.stringify(replacement.search)} occurs ${found} times in ` +
          `${replacement.file}; exactly once is required`,
      );
    }
    mutated.set(replacement.file, text.replace(replacement.search, () => replacement.replace));
  }
  return mutated;
}

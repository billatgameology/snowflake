// WP3 protocol item 1, "No runner route" (decision 0065 item 4; docs/plans/
// phase10-two-month-program-nov30.md). The runner has no route to the opt-in oracle modes: no
// `.ts` file under runner/src names steppingMode, relaxationMode or boundaryZeroCrossing, and
// restore's construction-time argument is one of the last two, so a runner that passed it would
// name it here too. No version-2 final snapshot or resume export is written from a new-mode state:
// no file of the WP3 harness (verification/oracle-modes/, which must hold files, so that a moved
// or renamed harness fails rather than being scanned blind) or of the known-answer harness names
// encodeLKCheckpoint, resumeStateV3 or exportDiscoveryResumeState.
//
// Rule 14A, as the protocol records it: the plausible failure is an accidental flag or helper that
// routes a mode into the runner, or an ordinary snapshot written from a new-mode state; it would mix
// modes silently in claim-bearing output; the existing check reads only runner/src/main.ts, and
// only for the hook names. This scan sees names, not every indirect route, which stays with review.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const REPO_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const MODE_NAMES = ["steppingMode", "relaxationMode", "boundaryZeroCrossing"] as const;
const SNAPSHOT_NAMES = ["encodeLKCheckpoint", "resumeStateV3", "exportDiscoveryResumeState"] as const;

/** Regular files below a repository directory, recursively; none when it does not exist. */
function filesUnder(directory: string, keep: (name: string) => boolean): string[] {
  const root = join(REPO_ROOT, directory);
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && keep(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));
}

/** Every (file, name) pair where the file's text contains the name. */
function namesFound(files: readonly string[], names: readonly string[]): string[] {
  const found: string[] = [];
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const name of names) {
      if (text.includes(name)) found.push(`${relative(REPO_ROOT, file)}: ${name}`);
    }
  }
  return found;
}

describe("decision 0065 item 4: the runner has no route to the oracle modes", () => {
  it("no .ts file under runner/src names a mode, the completion or the restore argument", () => {
    const files = filesUnder("runner/src", (name) => name.endsWith(".ts"));
    // Not vacuous: the runner's sources are all read (234 files when this was written).
    expect(files.length).toBeGreaterThan(200);
    expect(namesFound(files, MODE_NAMES)).toEqual([]);
  });

  it("no harness file names a final snapshot or a resume export", () => {
    const knownAnswer = filesUnder("verification/known-answer", () => true);
    const oracleModes = filesUnder("verification/oracle-modes", () => true);
    expect(knownAnswer.length).toBeGreaterThan(0);
    expect(oracleModes.length).toBeGreaterThan(0);
    expect(namesFound([...knownAnswer, ...oracleModes], SNAPSHOT_NAMES)).toEqual([]);
  });

  it("finds each name where it is known to occur, so an empty result is not a blind scan", () => {
    const solver = join(REPO_ROOT, "solver-cpu", "src", "lk-solver.ts");
    const checkpoint = join(REPO_ROOT, "core", "src", "checkpoint.ts");
    expect(namesFound([solver], MODE_NAMES)).toHaveLength(MODE_NAMES.length);
    expect(namesFound([solver, checkpoint], SNAPSHOT_NAMES)).toEqual([
      `${relative(REPO_ROOT, solver)}: resumeStateV3`,
      `${relative(REPO_ROOT, solver)}: exportDiscoveryResumeState`,
      `${relative(REPO_ROOT, checkpoint)}: encodeLKCheckpoint`,
    ]);
  });
});

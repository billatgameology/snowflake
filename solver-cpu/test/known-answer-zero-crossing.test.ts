// WP3 protocol item 5 (docs/plans/phase10-two-month-program-nov30.md), the one thing WP3 adds to
// the known-answer harness for decision 0065's test (iv): `--zero-crossing complete` on `lattice`
// and run-roster.ts. Held here: the flag reaches the solver; it is recorded in the row's `run`
// section with the row's count of completions; its absence reads "throw", so every row and command
// of WP1 and WP1b means what it meant; run-roster.ts with it schedules no reference; and a table
// refuses a directory that mixes the two settings. The lattice command itself is in main.ts, which
// no test imports. Tiny lattice only; numerics verification, no physical claim.

import { describe, expect, it } from "vitest";
import { KNOWN_ANSWER_CASES, ONE_ATMOSPHERE_PA, type KnownAnswerCase } from "../../verification/known-answer/cases.ts";
import {
  latticeArguments,
  rosterOptions,
  rosterTasks,
  taskArguments,
  withReferences,
} from "../../verification/known-answer/run-roster.ts";
import {
  assertZeroCrossingAdmitted,
  buildCase,
  readStaticTotals,
  relaxInChunks,
  zeroCrossingRunFields,
  KNOWN_ANSWER_BALANCE_POLICY,
  KNOWN_ANSWER_DEFAULT_POLICY,
  type KnownAnswerZeroCrossing,
} from "../../verification/known-answer/static-solve.ts";
import {
  assembleLatticeRow,
  assertSingleZeroCrossing,
  rowZeroCrossing,
  type LatticeRow,
} from "../../verification/known-answer/table.ts";

const ball: KnownAnswerCase = {
  id: "test-ball3",
  family: "K1",
  shape: { kind: "ball", radiusCells: 3 },
  alphaHKConstant: 1,
  pressurePa: ONE_ATMOSPHERE_PA,
  domainHalfExtent: 10,
  marked: false,
  k4Of: null,
  perfectAbsorber: false,
  description: "test ball of radius 3 cells",
};
const RUN = { command: "test", node: "test", startedAt: "test", finishedAt: "test", wallSeconds: 0, resumedAtSweeps: [] };

function latticeRow(zeroCrossing: KnownAnswerZeroCrossing): LatticeRow {
  const built = buildCase(ball, 100_000, KNOWN_ANSWER_DEFAULT_POLICY, zeroCrossing);
  const outcome = relaxInChunks(built, 400_000);
  expect(outcome.converged).toBe(true);
  const totals = readStaticTotals(built, ball.alphaHKConstant, outcome.lastReport);
  return assembleLatticeRow(ball, built, outcome, totals, { ...RUN, ...zeroCrossingRunFields(built) });
}

describe("known-answer harness: --zero-crossing complete (WP3 protocol item 5)", () => {
  it("passes the flag to the solver, and builds the default solver without it", () => {
    const flagged = buildCase(ball, 100, KNOWN_ANSWER_DEFAULT_POLICY, "complete");
    expect(flagged.zeroCrossing).toBe("complete");
    expect(flagged.solver.boundaryZeroCrossing).toBe("complete");
    expect(flagged.solver.modeRecord().boundaryZeroCrossing).toBe("complete");
    const plain = buildCase(ball, 100);
    expect(plain.zeroCrossing).toBe("throw");
    expect(plain.solver.boundaryZeroCrossing).toBe("throw");
    expect(plain.solver.modeRecord().boundaryZeroCrossing).toBe("throw");
    // The other selections stay at their defaults either way.
    expect(flagged.solver.steppingMode).toBe("fill-cfl");
    expect(flagged.solver.relaxationMode).toBe("plain");
  });

  it("refuses the completion by name under any policy but v6, before building a solver", () => {
    expect(() => assertZeroCrossingAdmitted(KNOWN_ANSWER_BALANCE_POLICY, "complete")).toThrow(
      /--zero-crossing complete is admitted under aggregate-hv-g1h1-v6 only/,
    );
    expect(() => buildCase(ball, 100, KNOWN_ANSWER_BALANCE_POLICY, "complete")).toThrow(/admitted under aggregate-hv-g1h1-v6 only/);
    expect(() => assertZeroCrossingAdmitted(KNOWN_ANSWER_DEFAULT_POLICY, "sometimes" as never)).toThrow(/must be complete/);
    // Controls: both admitted pairs pass.
    expect(() => assertZeroCrossingAdmitted(KNOWN_ANSWER_DEFAULT_POLICY, "complete")).not.toThrow();
    expect(() => assertZeroCrossingAdmitted(KNOWN_ANSWER_BALANCE_POLICY, "throw")).not.toThrow();
  });

  it("records the setting and the row's count in its run section, and only there", () => {
    const flagged = latticeRow("complete");
    const plain = latticeRow("throw");
    expect(flagged.run.boundaryZeroCrossing).toBe("complete");
    // A constant test coefficient never falls to zero at zero, so the completion cannot act.
    expect(flagged.run.zeroCrossingCompletions).toBe(0);
    expect("boundaryZeroCrossing" in plain.run).toBe(false);
    expect("zeroCrossingCompletions" in plain.run).toBe(false);
    // Outside its run section the row is bit for bit the row without the flag (R-iv5 in small).
    const { run: flaggedRun, ...flaggedRest } = flagged;
    const { run: plainRun, ...plainRest } = plain;
    expect(JSON.stringify(flaggedRest)).toBe(JSON.stringify(plainRest));
    expect(Object.keys(flaggedRun).slice(0, Object.keys(plainRun).length)).toEqual(Object.keys(plainRun));
  });

  it("reads an absent setting as throw and refuses an unknown one", () => {
    const plain = latticeRow("throw");
    expect(rowZeroCrossing(plain)).toBe("throw");
    expect(rowZeroCrossing({ ...plain, run: { ...plain.run, boundaryZeroCrossing: "complete" } })).toBe("complete");
    expect(() => rowZeroCrossing({ ...plain, run: { ...plain.run, boundaryZeroCrossing: "maybe" as never } })).toThrow(
      /unknown zero-crossing setting maybe/,
    );
  });

  it("run-roster.ts with the flag schedules every lattice row with it and no reference", () => {
    const flagged = rosterOptions(["--out", "out/x", "--zero-crossing", "complete"]);
    expect(withReferences(flagged)).toBe(false);
    const tasks = rosterTasks(flagged, () => false);
    expect(tasks).toHaveLength(KNOWN_ANSWER_CASES.length);
    expect(tasks.every((task) => task.kind === "lattice")).toBe(true);
    for (const task of tasks) {
      expect(taskArguments(task, flagged)).toEqual([
        "verification/known-answer/main.ts",
        "lattice",
        task.id,
        "--out",
        "out/x",
        "--zero-crossing",
        "complete",
      ]);
    }
    // Control: without the flag the registered v6 roster keeps its references and its commands.
    const plain = rosterOptions(["--out", "out/x"]);
    expect(withReferences(plain)).toBe(true);
    const plainTasks = rosterTasks(plain, () => false);
    expect(plainTasks.filter((task) => task.kind === "reference")).toHaveLength(KNOWN_ANSWER_CASES.length);
    expect(latticeArguments(plain)).toEqual([]);
    const lattice = plainTasks.find((task) => task.kind === "lattice")!;
    expect(taskArguments(lattice, plain)).toEqual(["verification/known-answer/main.ts", "lattice", lattice.id, "--out", "out/x"]);
    // Finished rows are skipped, as before.
    expect(rosterTasks(flagged, (file) => file === `${tasks[0].id}.lattice.json`)).toHaveLength(KNOWN_ANSWER_CASES.length - 1);
    // The flag takes only "complete", and only under v6.
    expect(() => rosterOptions(["--out", "out/x", "--zero-crossing", "throw"])).toThrow(/must be complete/);
    expect(() =>
      rosterOptions(["--out", "out/x", "--policy", KNOWN_ANSWER_BALANCE_POLICY, "--zero-crossing", "complete"]),
    ).toThrow(/admitted under aggregate-hv-g1h1-v6 only/);
  });

  it("a table refuses a directory whose rows mix the two settings, and reads a single one", () => {
    const plain = latticeRow("throw");
    const flagged = { ...plain, id: "test-ball3-b", run: { ...plain.run, boundaryZeroCrossing: "complete" as const, zeroCrossingCompletions: 0 } };
    expect(() => assertSingleZeroCrossing(new Map([[plain.id, plain], [flagged.id, flagged]]))).toThrow(
      /mix zero-crossing settings: throw \(test-ball3\); complete \(test-ball3-b\)/,
    );
    expect(assertSingleZeroCrossing(new Map([[plain.id, plain]]))).toBe("throw");
    expect(assertSingleZeroCrossing(new Map([[flagged.id, flagged]]))).toBe("complete");
    expect(assertSingleZeroCrossing(new Map())).toBe(null);
  });
});

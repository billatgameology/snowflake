# K5 review (review.md)

**Reviewer:** Claude Sonnet 5.5 (`claude-sonnet-5-5`), non-author. I share no context with the author (Claude Opus 5.5) beyond the files in the repository. Date 2026-12-06. Commit reviewed: `dcc646e`, branch `claude/phase10-two-month-kickoff-2a4432`.

## Verdict: no blocker

I found no divergence that changes e, the check, the compactness mean, a stop reason or a forecast mark for a run the driver can produce. There are 9 non-blocking findings below.

## What I re-executed or recomputed

- **Unit tests:** `npx.cmd vitest run solver-cpu/test/known-answer-growth.test.ts` passed, 10 of 10, in 2.1 s.
- **Rule 7:** `node scripts/lint-rule7.mjs` printed "rule7: clean (5098 files scanned)". I also grepped the new code, tests and the plan prose from the commit for Greek letters and bare `alpha`; there were none.
- **Reference integral:** I derived the closed form myself from the sphere in a Dirichlet cavity.
  - The derivation gives v = vKin·alphaHK·sigmaInfinity·X0 / (X0 + alphaHK·R(1−R/Re)). Integrating dR/v gives the protocol's closed form exactly.
  - I evaluated that closed form against `growthReferenceTime` with a scratch script in my own temp directory.
  - R_0 = 5.965829289575953 and R(28,165) = 17.99080484811349.
  - M = 40 (Re = 39.93520486544772): 59.76098673511509 s from both, so the protocol's figure reproduces.
  - M = 36: 57.64806913216489 s from both.
  - Free space: 78.77690519031341 s (closed form) against 78.77690519031343 s (quadrature).
  - History radii 9, 12, 15 agree to better than 1e-14 relative.
  - dx/X_0: X_0 = 0.41556102310209186 cells, so dx/X_0 = 2.4064, as registered.
- **Reference row:** `k1-ball12-a0p1.reference.json` has a hexPrism cavity with circumradius 40 and half height 40, and cavity radius 39.93520486544772. The M = 36 row has circumradius and half height 36 and 35.941620121574225. Both match `cavityOfReferenceRow`.
- **Hooks and route test:** no file under `verification/known-answer/` names `encodeLKCheckpoint`, `resumeStateV3` or `exportDiscoveryResumeState`. Outside tests and the solver, the hook names appear only in files this commit does not touch: `runner/src/phase10-c0v-s6-import-audit.ts`, `app/scripts/phase5-wp4.mjs` and `verification/known-answer/static-solve.ts` and `table.ts` (existing). The new code uses them only in `growth.ts`.
- **Crossing and mean, synthetic cases:**
  - A crossing inside a zero-time topology row returns that row's time (5 s), with zero partial weight in the mean.
  - A crossing inside a step gives 4.683325855106478 s for mass 1,027 → 30,000 in 5 s. That matches the hand formula.
- **Crossing and mean, real solver:** I ran a real small case (extent 12, radius-3 start, stop mass 450) under both policies. I computed the weighted mean independently from the rows as piecewise-constant states, state before each step.
  - v7: 1.0390646058897963 from both implementations.
  - v6: 1.0460685859291459 against 1.046068585929146.
  - The crossing rows were steps with mass 298.19 → 463.47 (v7) and 307.05 → 462.49 (v6).
- **Solver reading:** I read `advanceEventUpdate` to check the premises of the interpolation and the compactness weighting.
  - Every boundary fill rises as rate × fill step.
  - A completing cell adds exactly its room, so mass is linear in time within a step. The only exception is the 4-epsilon clipping on tied cells.
  - Hole fills occur only in zero-time topology rows, never inside a step row.
  - A zero-time update sets `lastUpdateFillStepSeconds` to 0 and does not carry the previous value.
  - `lastAttached` is `[]` for stalled and far-field updates.
- **Probe convention:** `probe-growth.ts` records each step's measure before the fill and weights it by the step's dt. K5's `compactnessMean` uses the same convention and the same measure.

**Not checked.**
- `npm test` and both typechecks (forbidden while the costing runs). I did not re-verify the author's claim that they pass.
- The `k5` and `k5-table` commands end to end (file I/O, lock, costing record, exit codes). No unit test covers them either.
- The launcher script beyond reading it.
- Anything under `out/`.
- The strict boundary behavior of the full M = 40 run, which I cannot reach without a long run.

## Item-by-item against the protocol

| Item | Result |
|---|---|
| 1 Arms and hooks | Matches: v7 and v6 policies, `testAlphaOverride` returning 0.1, `testMode`, `testExtraSeedSites` with the radius-6 ball, `seedRadius: null`, K1 conditions, 101,325 Pa, "throw" in both arms. |
| 2 Domain and cavity | Matches: hexPrism M = 40, 81³, 398,601 active cells (tested), Dirichlet. The cavity comes from the committed row and is checked in the table. M = 36 is the only other extent and has its own row. |
| 3 Modes and relaxation | Matches: event stepping with no `cflFill` key (tested), accelerated relaxation, default 200,000-sweep cap (tested), one `relaxField` per cycle. |
| 4 Cycle and stops | All named stops exist and are exercised in tests. Stop precedence is stall, then target, then contact, then groups, with the wall cap checked at the top of each cycle. The protocol lists the stops without an order; the order appears only in the Plan changes entry. See finding 1. |
| 5 Mass, radius, crossing, reference, check | Matches. The history radii use the same code path as the check. The check is inclusive (`<=`). |
| 5 Compactness and shape readouts | Matches. The readouts are read at the first update at or above each mass, which is a coarser reading than "at R_m = 9" (finding 8). |
| 5 Ledger and records | Matches. The extra record fields do no harm. |
| 6 Costing | Matches: wall × 1,400 / groups, 15 h limit. The wall time includes the last partial group, a slight overestimate that is harmless here. |
| 8 Table refusals | All four named refusals work (missing arm, missing mode field, mixed modes, unnamed pair), and the cavity and costing refusals are tested. |
| Forecast marks | I read each mark against the "Marking rules" paragraph. Code and rules agree on all boundaries (-0.02 and +0.07 inclusive, 0.25 to 0.45 inclusive, above 0.10, at most 1.2). The differences are findings 2 to 4. |

## Rule 9 assessment

Every reported e, history point, mean and mark is recomputed in the table from the per-update rows and a fresh `sphericalAnalytic` integral. The only reference input, the cavity radius, is read from the committed row. No component supplies both sides of its own comparison.

The one place the table trusts the producer for something it could recompute is the stop reason (finding 2).

The tests are non-vacuous in the places that matter.
- (a) compares the quadrature with an independently written closed form that I re-derived, and with the axisymmetric free-space reference.
- (c) checks mass over all cells, not the boundary list the harness reads, and rebuilds the rates with the WP3 harness.
- (d) uses hand arithmetic: 10 + 20·14065/16000 = 27.58125 s. Its compactness expectation uses the state-before convention, so a state-after weighting would fail it.
- The 1.25 mutation and the wall-cap, contact and error tests execute the failure they name.

## Findings (all non-blocking)

1. **Stop precedence is not in the registered text.**
   - `growth.ts:414-422`. A stall is read first, then target, then contact. The order is justified only in the Plan changes entry.
   - Scenario: an update that crosses 28,165 and also trips the 65% guard reports `target`, with the contact not recorded. The crossing precedes the attachments, so this is defensible, but AGENTS.md calls contact-stopped states invalid gate evidence. At M = 40 this needs a span of at least 53 cells against the target ball's 41, so it is very unlikely.
   - Fix: record the guard flag at the final update, and add the precedence sentence to the protocol item 4 text.

2. **`markForecasts` takes the stop reason from the record instead of recomputing `reached`.**
   - `growth.ts:926,935,963`. The score's `stop` is `record.stop.reason`, but e and the check use `reached` (target and a non-null crossing).
   - Scenario: a record whose reason is `target` but whose rows never reach 28,165. The driver cannot produce this, but F69 and F74 would read "hit" while e is null and F70 and F26 read "miss".
   - Fix: derive "target" in the marks from `reached`, so the two sides come from the rows.

3. **F74 does not test "each under the 24-hour cap".**
   - `growth.ts:963`, with the cap checked only at cycle start (`growth.ts:357`).
   - Scenario: a cycle that starts at 23.9 h and ends at 25 h still gives a `target` stop and F74 "hit". The overshoot is bounded by one cycle, which should be seconds to minutes.
   - Fix: add `wallSeconds <= 86400` to F74, or record it.

4. **F73 reads "not tested" when one arm's mean is null and the other exceeds 1.2.**
   - `growth.ts:954`. One arm over 1.2 already falsifies "both at most 1.2", so it should be a miss.
   - Scenario: the v6 arm stops with `error` in its first cycle (zero weight, null mean) while v7's mean is 1.4.
   - Fix: return "miss" when either non-null mean exceeds 1.2.

5. **The table does not refuse evidence-hygiene mismatches.**
   - It lists `cleanTree` and the commit but does not refuse a false `cleanTree`, differing commits between arms, or a nonzero `start.simTimeSeconds` or `start.tick`. `start.simTimeSeconds` is the origin of every reported time, so a nonzero value would silently shift t_K5.
   - It also does not compare `relaxTol`, `divTol`, `rngSeed`, `relaxMaxSweeps` or `cflFill` with the registered values, only the arms with each other.
   - Launch readiness: `git status` shows `scripts/start-k5-growth-dec06.ps1` untracked. The launcher and `main.ts` record `cleanTree` at start, so launching before committing the script records `cleanTree: false` in both records. Commit it first.
   - Fix: refuse or flag these in `assembleGrowthTable`.

6. **An unexpected throw outside the two `try` blocks loses the whole run.**
   - `growth.ts:385-408`. Examples are `shapeReadout` (`growth.ts:195` throws on a count mismatch), `onUpdate`, or `geometricMass`.
   - The record is written only at the end (`main.ts:548`). A late throw after many hours leaves no record and forces a restart from the start.
   - Fix: wrap the whole cycle body so any throw ends the run as `error` with its message, as item 4 says ("any throw").

7. **The recorded hook list omits `testMode`.**
   - `growth.ts:42`. `testMode: true` is also used. Add it so "hook list" is complete.

8. **Test gaps (no wrong answer found).**
   - No test covers:
     - F70 at the -0.02 and +0.07 bounds, F71 at 0.10, or F72 at 0.25 and 0.45;
     - F73 "miss";
     - F26 "not tested" (mean over 1.2, or wall-cap);
     - F75 "miss";
     - a crossing in a zero-time row (I checked it by hand, above);
     - the `k5` and `k5-table` commands.
   - The table tests build rows from the harness's own reference (`oneStep`). That checks plumbing only; the reference itself is covered independently by test (a).
   - Shape readouts are taken at the first update at or above each mass, up to one step beyond "at R_m = 9, 12, 15". They are reported, not criteria.
   - F73 is read to t_K5 for target arms, while the marking paragraph says "to each arm's stop". The difference is the part of the final step after the crossing, which is negligible.

9. **Interruption is not representable.** F26's "interruption past item 7's restarts" cannot appear in a record. It stays a manual decision for the maker.

## Verdict

**no blocker**

---

## The author's disposition (not part of the review)

Written by the author, Claude Opus 5.5, on 2026-12-06. Findings 1 to 8 were applied before
launch, at `935a385` (the plan's K5 entry, "Changes before launch"):

1. Each record carries the guard read at the stop (`contactAtStop`). The stop order, stall, then
   target, then contact, is stated in the plan's K5 entry, not in the registered item 4 text.
2. The forecast marks read a target from the rows, and the table refuses a record whose target
   stop its rows do not reach, or reach before their last row.
3. F74 also compares each run's wall seconds with 24 hours.
4. F73 misses on any mean above 1.2, even beside a missing one.
5. The table refuses an unclean tree, arms run from different commits, a start other than the
   fresh ball at tick 0 and time 0, and a relaxation tolerance, divergence tolerance, seed, noise,
   sweep cap or `cflFill` other than the registered ones. The launcher was committed before
   launch, and both records carry `cleanTree: true`.
6. A throw anywhere in a cycle, in the update's own record or log line, or in the stop readout
   ends the run as `error` and still writes the record.
7. The hook list names `testMode` beside the two hooks.
8. Four new tests and additions to two existing ones cover the listed gaps (14 tests in all). The
   two commands were exercised end to end by a scratch dry run, not by a unit test.

Finding 9 stays manual: item 7's restarts are read from the invocation and exit receipts. Neither
arm restarted. The changes were not reviewed again (Rule 14B's one engagement); the unit tests,
both typechecks, the dry runs and the exact suite at `935a385` cover them.

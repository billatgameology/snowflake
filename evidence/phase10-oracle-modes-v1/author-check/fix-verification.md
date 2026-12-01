# WP3 harness fixes (8aa9d7a): the verification

Returned as written by the verifying agent (Claude Sonnet 5.5, not the fixer's model) on 2026-12-01.

All of D1 to D4 and N1 to N8 are confirmed. I found no registered text changed and no defect in the fix, only four readings the fix adds that the plan doesn't register.

**Scope of the diff.** `git show --stat 8aa9d7a` touches exactly the 9 paths the fixer listed. `docs/`, `evidence/`, `core/`, `solver-cpu/src` and `runner/src` are untouched. In `cases.ts`, `mutations.ts`, `trajectory.ts` and `run-roster.ts` the diff only adds `commandLine`, adds `staleMutantProblems`, changes the `cflFillField` type and rewires the roster launch. A grep of the diff for `1e-`, `EPSILON`, `FOURFOLD` and `TOLERANCE` finds only unchanged quoted prose and the existing F7 and F37 band bounds. These are: `MUTATIONS`, the roster sets, `TEST_I` constants, F7 at 10 to 30, F37 at 3 to 10, the 1e-6 field tolerance, the fourfold rule and the ten-update clause. None changed.

**Tests run.**
- **Four touched test files, run by me.** I ran `lk-event-stepping`, `oracle-modes-harness`, `known-answer-zero-crossing` and `oracle-modes-route`. All 4 files pass, 91 tests, exit 0.
- **Unfixed-code check, run by me.** I took `git show HEAD~1:verification/oracle-modes/*.ts` (c45cd52) into `C:\Users\biao3\AppData\Local\Temp\claude\b9bb4fea776bc6e1\ec92fa2b-049f-4a62-925c-c3d0369768ff\scratchpad\wp3-fixes\verify\run` and ran the new `oracle-modes-harness.test.ts` against it. Ten of the fixer's cases fail; the five D4 cases pass there, as the fixer said. The messages match the fixer's report.
- **Eleventh failure, a scratch artifact.** The "mutations.ts … live solver source" case failed with ENOENT because my scratch layout lacks `solver-cpu/src`. It is not a defect.

**Per item.**
- **D1: confirmed.**
  - `fieldAgreement` now aligns by tick, and a final record with `surface: null` is a shortfall instead of a throw.
  - `testIIReadings` computes G3, F7, F37 and F32 only when every row's `windowProblems` is empty. F7 and F37 miss by their own rules, F32 misses by R-ii2, and G3 reads "not computed". This matches R-ii2 and R-ii4 ("totals over every relaxation of the three windows").
  - The bands and bounds are unchanged.
  - Two cases fail on the unfixed code: `[ 'hit','hit','hit' ]` against `miss`, and "R-ii2 cannot align … at update 1".
- **D2: confirmed.**
  - `assertConstructionPassed` recomputes `constructionCheck` from the receipt's record against the c00625 archive and never reads the stored verdict. The gate is called in `main.ts` `run` for every (iii) run, in `cost` for (iii), and in the iii roster before launch (`requireConstructionBeside`). I read the call sites. The default `check` and `inputs` paths line up with item 10's `cost iii-4p375 --out out/phase10-oracle-modes/cost` and the roster command layout.
  - The table reports (iii), `c00625Passed`, F31 and F38 as "not-evaluated" on a failed check.
  - On the unfixed code the gate function does not exist, and "expected true to be 'not-evaluated'" fails.
  - The `main.ts` call sites have no unit test, because item 5 says no test imports `main.ts`. I checked them by reading only.
- **D3: confirmed.** `constructionCheck` requires start tick 0, stop reason `stop-rule`, ticks exactly 1 to `constructionThrough`, and bit-for-bit reproduction. `check-construction`, the gate and the table all use it. The unfixed code fails with "expected true to be false".
- **D4: confirmed as coverage.** The five cases assert real values: per-case mutation labels, `[testFailsAsWhole, meetsRecord]` pairs, null after a failed execution, F30 and F32 hit and miss, and `eventGroupTime` refusals. They pass on the unfixed code, as expected for a coverage defect.
- **N1: confirmed.** The route test now asserts `oracleModes.length > 0`. It passes today. It would not fail the old code, since the directory exists.
- **N2: confirmed.** `cflFillField` is "not-applicable" in the event mode. The unfixed code gives 0.1. No other reader of the field exists.
- **N3: confirmed.** `staleMutantProblems` checks every stamped `sha256Before` against the current `solver-cpu/src` digests, lk-solver.ts included, and `main.ts` calls it before the existing `sha256After` check. The unfixed code has no such function. Both sides hash the same bytes (UTF-8 round trip), so a mutant made from the current sources is not refused.
- **N4: confirmed.** The six (i) event runs and the mutated (i) runs must share one N, and `testI.n` is reported. The unfixed code does not throw.
- **N5: confirmed.**
  - Only an unmutated (i) default run whose event record ended by a named stop may be absent. Every other absence still refuses, and the case is marked "not met (event run stopped: …)".
  - The unfixed code throws "missing run i-v6-d15-c0p1, …".
- **N6: confirmed by reading only, no unit case.** The roster summary is written once at `finish`. It records set, command, per-run start and end, exits, running count at start, and peak concurrency. The known-answer roster is left unchanged, as the fixer said.
- **N7: confirmed.** `commandLine` quotes arguments with whitespace or quotes, and the case checks the item 10 inputs text. The unfixed code has no `commandLine`.
- **N8: confirmed.** `snapshot()` drops `lastRelaxationExtrapolationMilliseconds`. The three added branch cases are non-vacuous: the stale-secant case asserts `staleSecant !== staged`, and the control asserts the unforced secant is published.

**New defects.** None that changes a number or verdict. Four readings the fix adds that the plan does not register:
1. The "not-evaluated" outcome for F31 and F38 is new. The plan's text says F38 is "anything else is a miss" and F31 is "not marked until the maker reads it". The fix reads "(iii) does not start" as neither hit nor miss. This is a reading that needs a dated plan entry.
2. In the mutation substitution, a "not-evaluated" case pushes `false` into `wholeTest` (`stoppedEventCase` returns `passed: false`). So `testFailsAsWhole` and `meetsRecord` read true even though the mutation never acted. The same already held for an unmutated case that fails for another reason, so it is the existing "same other runs" reading. The results page should say that.
3. The fixer's residual is real. After a failed construction check the gate leaves the four (iii) runs absent, so the table refuses on a missing run. The "not-evaluated" path is reachable only if (iii) records exist while the recomputed check fails.
4. D1 changes the stop-1e-6 labelling: a plain arm that is incomplete now reads R-ii2 false, so "detected". (ii) already fails unmutated in that state, so no adoption reading changes.

**Not checked.**
- The `main.ts` I/O paths (`requireConstruction`, `launchRoster` summary, `solverClassFor` staleness) were read, not executed.
- I did not run item 10 step 2's eight files, the typecheck or `lint:rule7`. I did not run `npm test` or any roster, mutation, cost or check-construction command.
- I did not re-verify the solver-side behaviour of the N8 branches beyond the test text. I did not touch the V4 lane's uncommitted files.

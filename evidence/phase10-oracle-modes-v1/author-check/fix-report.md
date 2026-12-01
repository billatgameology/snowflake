# WP3 harness fixes (8aa9d7a): the fixer's report

Returned as written by the fix agent (Claude Opus 5.5) on 2026-12-01.

All D1–D4 and N1–N8 items are fixed and committed as 8aa9d7a. Ten of the new cases fail against the unfixed modules. The five D4 cases pass there too, as expected for a coverage defect.

How I showed the failures: I saved the HEAD (c45cd52) harness modules to a scratch folder and ran the new test file against them with a scratch vitest config (`C:\Users\biao3\AppData\Local\Temp\claude\b9bb4fea776bc6e1\ec92fa2b-049f-4a62-925c-c3d0369768ff\scratchpad\wp3-fixes\vitest.unfixed.config.mjs`). Result: 62 tests, 10 failed, 52 passed.

**Items:**
- **D1 fixed** (compare.ts). R-ii2 now aligns the two arms by tick. A final record with no update counts as a window shortfall instead of throwing. G3, F7, F37 and F32 are computed only when every (ii) window is complete; otherwise G3 reads "not computed", F7 and F37 miss by their rules and F32 misses by R-ii2.
  - Case "D1: reads G3, F7, F37 and F32 only on complete windows: an accelerated relaxation that threw". Unfixed: `expected [ 'hit', 'hit', 'hit' ] to deeply equal [ 'miss', 'miss', 'miss' ]`.
  - Case "D1: aligns R-ii2 by tick and reads a final record without an update as a shortfall, not an error". Unfixed: `Error: R-ii2 cannot align ii-c025-plain and ii-c025-accelerated at update 1`.
- **D2 fixed.** Every (iii) `run` and `cost` now refuses unless `<check>/construction.json` holds a record that passes the construction check. The check is recomputed against the c00625 archive, never read from the stored verdict. The iii roster refuses before launching. When the check fails, the table reports (iii) and c00625Passed as not evaluated, and F31 and F38 get a new outcome, "not-evaluated".
  - Case "D2: reports (iii), c00625Passed, F31 and F38 as not evaluated when the construction check fails". Unfixed: `expected true to be 'not-evaluated'`.
  - Case "D2: (iii) does not start without a construction check that passed, recomputed from its record". Unfixed: `TypeError: assertConstructionPassed is not a function`, because no gate existed (main.ts:430-445 and 531-541 never read the receipt). The main.ts call itself is covered only by reading, since no test imports main.ts.
  - With the gate on, a failed check leaves the four (iii) runs absent, and the table then refuses on the missing-run rule. Your N5 wording kept every other missing run refusing, so I did not add an exception for this; it would need its own decision.
- **D3 fixed.** The construction check now requires the stop rule, start tick 0 and cycles 1 to the second nonempty update, each exactly once. `check-construction`, the gate and the table all use this one check.
  - Case "D3: a construction record that matches the archive on a prefix and then stopped does not pass". Unfixed: `expected true to be false`.
- **D4 fixed (coverage).** A constructed bundle holds all 57 registered records plus the inputs receipt, three archives, the construction record and a rerun stand-in. Five cases:
  - "assembles every registered run into a table whose tests pass and whose marks all hit"
  - "labels each mutation insensitive where its cases still pass, and detected where one fails"
  - "leaves meetsRecord null after a failed execution: a throw, or a mutation that shows no acting"
  - "marks F30 and F32 hit on passing records, and miss on one failing case or one row's fields"
  - "takes T_N from an event record that reached its N groups by its stop rule, and refuses any other"
- **N1 fixed.** The route test now asserts that verification/oracle-modes holds files. By reasoning: `filesUnder` returns [] for a missing folder, so a moved harness would now fail instead of being scanned blind.
- **N2 fixed.** Event records write `cflFillField` as "not-applicable". Case "writes an event record's fill-CFL field as not applicable, and a default record's as its number (N2)". Unfixed: `expected 0.1 to be 'not-applicable'`.
- **N3 fixed.** A mutant is refused if any copied file's recorded sha256Before differs from the tracked solver-cpu/src file's current SHA-256, lk-solver.ts included. Case "N3: refuses a mutant whose copied sources were not the tracked ones when it was made". Unfixed: `TypeError: staleMutantProblems is not a function`; the old code checked only sha256After (main.ts:359-370).
- **N4 fixed.** The table refuses unless the six (i) event runs share one N, and reports it as `testI.n`. I also included the eight mutated (i) runs in the check, since they take N from their event run. Case "N4: refuses a table whose (i) event runs ran different N, and reports the one N". Unfixed: `expected [Function] to throw an error`.
- **N5 fixed.** The table accepts only the four absent defaults of a case whose event run ended by a named stop, and marks that case "not met (event run stopped: <name>)". In the mutation substitution that case gets a new label, "not-evaluated". Case "N5: admits the absent defaults of a case whose event run ended by a named stop, and no other absence", which also checks that three other absences still refuse. Unfixed: `Error: refusing to assemble the table: missing run i-v6-d15-c0p1, …`.
- **N6 fixed for the oracle-modes roster.** Each roster writes `<out>/logs/roster-<set>-<start>.json` with the set, command, ids, start and end times, exits and peak concurrency. No unit case, since this is file I/O in main.ts. I did not change the known-answer roster, because item 5 allows WP3 to add only the flag to that harness; capture its stdout as WP1's roster.log did.
- **N7 fixed.** Recorded commands now quote arguments that contain spaces. Case "N7: records a command with its spaced arguments quoted, as item 10 writes the inputs command" checks the inputs command against item 10's text exactly. Unfixed: `TypeError: commandLine is not a function`; the old code at main.ts:286 joined arguments with spaces.
- **N8 fixed.**
  - `snapshot()` drops lastRelaxationExtrapolationMilliseconds.
  - The three optional branch cases from the probe are added; they pin existing solver behaviour, so they pass on the unchanged solver:
    - "fills for the time to the cutoff, lands on it exactly as a step with nothing placed, and the next update stalls"
    - "an attachment resets the sequence: the next far-field update publishes the staged rate, not a stale secant"
    - "a negative or a non-finite secant falls back to the staged rate, where the unforced secant is published"

**Checks:**
- The four named files: 4 files, 91 tests passed, exit 0.
- Item 10 step 2's eight files: 8 files, 239 tests passed (221 before this change, plus 18 new), 208 s, exit 0.
- `npm.cmd run typecheck`: exit 2. Its only error is in `solver-axi/test/harness.test.ts(2231,3)` TS2322, in the V4 lane's uncommitted work, which I did not touch. `tsc -p app --noEmit`, run separately, exits 0. None of my files has an error.
- `npm.cmd run lint:rule7`: exit 0, "rule7: clean (4296 files scanned)".

**Commit:** 8aa9d7aeeb3e28b89c88a700b3bd93f8ada5e385, nine paths only, no new files:
- verification/oracle-modes/{cases,compare,main,mutations,run-roster,trajectory}.ts
- solver-cpu/test/oracle-modes-harness.test.ts
- solver-cpu/test/lk-event-stepping.test.ts
- runner/test/oracle-modes-route.test.ts

Notes are in `C:\Users\biao3\AppData\Local\Temp\claude\b9bb4fea776bc6e1\ec92fa2b-049f-4a62-925c-c3d0369768ff\scratchpad\wp3-fixes\notes.md`; the logs are in the same folder.

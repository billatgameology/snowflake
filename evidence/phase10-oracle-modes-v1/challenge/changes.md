# WP3 protocol: change log from draft to final (2026-12-01)

Drafter: Claude Opus 5.5. Input: protocol-draft.md and the three challenges (numerics, rules,
facts; 32 findings). Output: protocol-final.md. Checks run on the final text: every quoted record
block matches decision 0065 item 9 (drafter verbatim.mjs: 6 of 6 found; rules verb.mjs with
whitespace normalized: 6 OK), the four futureChecks match the diagnosis JSON (4 of 4), and the
Rule 7 scan finds 0 bare names or Greek letters. Facts re-verified for this revision: HEAD is
`9c0eadc`; `solver-cpu/src`, `core/src`, `runner/src`, `verification/known-answer`,
`vitest.config.ts` and `tsconfig.json` are unchanged since `3fc5a80`; the newest exact-suite
receipt is `df4b3df`; the 34 lattice rows' `run.wallSeconds` sum to 16,890.122 s; the K rows'
constant coefficient (`static-solve.ts:171-174`); the `run` block keys; `relaxInChunks` counts
calls per process; GNU tar 1.35 at `C:/Program Files/Git/usr/bin/tar.exe`; the fw26 roster's
`fixed` block names v6 and monopole-matched, the ex18 roster does not; the discovery runner's
`FIXED` (lines 261-269); `residual < this.relaxTol` occurs only at lk-solver.ts:2274 and 2278;
tracked hil-bld N64 rows stop at residual 6.24e-12 to 6.42e-12 with divergence 9.98e-8 to
9.997e-8 in cycles 1 to 3; the probe logs' numbers quoted in the final.

## Numerics challenge

- N1 (blocker) stop-1e-6 cannot fail (ii). Applied: R-M's `stop-1e-6` now accepts on residual
  below 1e-6 with no divergence test, accelerated mode only, at both the loop exit (2274) and
  `converged` (2277-2279), two replacements each found once; every mutation needs an acting check,
  and a throw, an unconverged relaxation or no acting is a failed execution. Records already carry
  residual and divergence per relaxation (`RelaxationReport`); R-ii5 recomputes convergence and is
  that mutation's acting check. Recorded under Tried and rejected.
- N2 (should-fix) incremental normal equations. Applied, with wording matched to what the probe
  ran (one new matrix row per iteration, right-hand side recomputed each iteration), plus the
  per-relaxation extrapolation wall time in `modeRecord()` (read from `performance.now()`, a
  diagnostic no result or comparison reads). Recorded under Tried and rejected.
- N3 (should-fix) R-iv5 `run` block and chunk size. Applied: compared outside the `run` block, at
  chunk 2000; `relaxation.calls` also listed for a resumed rerun row, since it counts one
  process's calls (found while applying).
- N4 (should-fix) F31 merge order and hole-fill mapping. Applied in substance, with a different
  mechanism: the hole-fill mapping moves each archived hole fill to the earliest batch after which
  the unchanged predicate holds (covers second-level fills and pre-switch triggers); ties use
  R-iii2's existing per-pair order rule plus an exact-union condition instead of chain-merging
  groups, which is ambiguous when three groups each lie within a step of the next; `iii-4p375`
  runs up to ten groups past its tenth so a split batch cannot end the comparison early.
- N5 (note) `deltaTimeSeconds`. Applied as proposed (item 1, Records; case (8) and (10)).
- N6 (note) tolerance stacking. Applied into R-i4 with its measured scope; the threshold on B is
  written as about 5e-3, not 1e-3, because counting both relaxation errors (about 3e-9 each of
  `sigmaInfinity` against 1e-6) gives 1/(1 + B) + 0.005 > 1 only for B below about 5e-3. The
  blocker bullet about stacking is removed.
- N7 (note) mutation per case or per test. Applied (same as R2).
- N8 (note) G3 timing load bias. Applied: per-relaxation sweep and extrapolation times recorded;
  R-ii4 adds a load-check ratio beside G3's ratio, which stays the reading.
- N9 (note) 34-row rerun unreachable, 187,551 cells, 5-minute claim. Applied: (iv) says the
  completion cannot act in K rows and the rerun is a plumbing check; Units uses 187,551 cells and
  the probe's lone sweep times; the new files' suite time is measured on their first focused run.

## Rules challenge

- R1 (should-fix) F31 marking. Partly applied: the reading is now recorded as a marking rule in
  the Plan-changes entry and flagged for the maker, the literal reading is reported beside it, and
  the c00625 step is stated as a registered tie scale, not a transferred measurement. Rejected:
  making the literal reading decide, because the plan marks F30 to F33 "by that test's own pass
  rule" and (iii)'s pass rule excuses ties "as in (i)", and because the two steppings place hole
  fills differently by construction (N4).
- R2 (should-fix) mutation rule stricter than the record. Applied as proposed.
- R3 (should-fix) futureCheck 4 clean tree. Applied as a fallback: a clean tree in this worktree
  first, which WP4's V1b receipt achieved (`treeCleanBefore`/`treeCleanAfter` at `df4b3df`), else
  one recorded temporary detached worktree with its own `npm.cmd ci` (Rule 16); other sessions'
  failing suites are reported by name and leave futureCheck 4 unmet at that commit.
- R4 (should-fix) two review engagements. Applied as one engagement; rejected its placement before
  the evidence runs, because operating rule 6 and Rule 13 need G3's non-author review to see the
  verdict, which a pre-evidence review cannot; an author conformance pass precedes the runs and is
  not an engagement.
- R5 (should-fix) D6h claim. Applied: invariance from an invariant state only, no equivariance
  claimed.
- R6 (should-fix) 34-row rerun. Applied: expected count 0 per row, reported; plumbing only; R-iv5
  per N3.
- R7 (should-fix) Outputs under Rule 15. Applied: provisional collection
  `phase10-oracle-modes-runs@2026-12-<publication day>`, external-evidence, not served, permanent;
  scratch declared; tracked list named, including the challenge folder.
- R8 (should-fix) `inputs` command placeholder and restore prose. Applied: exact tar path, and the
  prose names the two restore targets.
- R9 (should-fix) stale suite-integrity statement and floors. Applied: parenthetical replaced;
  floors left unchanged because the record's check keeps every existing test file unmodified and
  the floors guard against lost files.
- R10 (should-fix) Rule 14A for other seams. Applied: unit-test receipt dropped from `table`;
  `inputs` reduced to member-index and diagnosis digests with a 14A note (R-ii1 and the option-off
  throw catch a wrong state); 14A answers added for the harness tests and the acting checks.
  Rejected "nothing else is tested" for `oracle-modes-harness.test.ts`: `compare.ts` alone
  computes every verdict, so one pass and one fail per rule is the non-vacuity Rule 6 asks for
  (precedent `solver-axi/test/harness.test.ts`).
- R11 (should-fix) N fixed. Applied: N = 10 fixed; a dated wall-time entry may set 8, then 6; the
  hour limit is cited as (i)'s "each under an hour", not "item 9's cost rule".
- R12 (note) explicit `cflFill` refusal. Applied: listed among the readings for the maker.
- R13 (note) `experimentalHoleFilling` refusal. Applied: either defined value refused; mode cases
  leave it unset, including the `[6,1]` case.
- R14 (note) F37 inclusive bounds. Applied: marking rules for F37 and F38.

## Facts challenge

- F1 (should-fix) stale suite receipt. Applied with a newer receipt than proposed: `df4b3df`
  (275 files, 1,119.5 s) superseded `b473de1` after the challenge ran.
- F2 (should-fix) stale "uncommitted" statements. Applied: header names `3fc5a80` and `9c0eadc`;
  suite-integrity, traps row and futureCheck 4 rewritten.
- F3 (should-fix) 34-row cost. Applied as proposed (4.69 h over 34 rows; roster.log covers 32).
- F4 (should-fix) ex18 roster lacks policy and far field. Applied as proposed, citing the runner's
  `FIXED` for the two constants.
- F5 (note) 0.2 fill-CFL scope. Applied (solver-cpu symmetry tests only).
- F6 (note) −15 °C `sigmaInfinity`. Applied as a stated test value.
- F7 (note) Phase 2b lines. Applied (209-233; 96³ there).
- F8 (note) cost totals. Applied: about 12 to 35 core-hours.
- F9 (note) T₁₀ symbol. Applied: T_N in (i); U₁ and U₂ in (ii).

## Other changes made while applying

- F37's basis now cites the probe (wall ratios 3.76 to 5.57; 3.3 to 3.6 sweeps per accelerated
  iteration), and its confidence moved from 55% to 70% on that basis, before any WP3 code or run.
- The protocol now cites the numerics probe in item 2, R-i4, R-M, F37 and item 9; the registering
  commit must copy its scripts and logs, the findings and this log into
  `evidence/phase10-oracle-modes-v1/challenge/` and pin them, as V1b's protocol commit did, or
  drop those numbers. The recomputed-matrix run's log was not retained; its numbers are cited from
  the numerics findings.
- Schedule: evidence runs Dec 7 to 12, the single review Dec 13 to 14, results Dec 15 to 17, G3
  Dec 18.
- Traps table: a row for a negative control that cannot fail.

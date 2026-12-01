# Non-author review of the WP4 V1–V3 results

One bounded review for G4's V1–V3 reading (AGENTS.md Rules 10 and 13; the maker's "one non-author
review per gate").

- **Reviewer:** Claude Sonnet 5.5. The protocol, its item 3 amendment, the code changes that
  brought the solver to the amendment and this results page were written on Claude Opus 5.5; the
  build lanes also ran on Claude Opus 5.5, and their conformance check on Claude Sonnet 5.5.
- **Shared context:** the author's brief named the contract (the protocol in the program plan,
  its marking rules, the Plan changes and Tried and rejected entries), the files and six tasks. The
  reviewer did not see the author's conversation or the build lanes' notes. It was read-only on
  the repository and wrote scripts only to scratch.
- **Reviewed:** code at `e0af620`; the table, rows, walk records, logs and results page as later
  committed in `b473de1`, before the corrections listed below.
- **Verdict:** no blocker.

## What the reviewer re-executed

- **The table.** `node verification/axisymmetric/main.ts table` from the evidence rows and walks
  into scratch: byte-identical to [`table.json`](table.json).
- **Independent recomputation,** with its own script that imports nothing from `solver-axi` or the
  harness, from the row files' grids, filled cells, physics and uptakes:
  - spheres `v1s-16-a1`, `v1s-16-a0p1`, `v1s-16-a0p01`, `v1h-20-a0p01` and `v1h-40-a0p01`:
    references and totals agree with the table to 2e-16 relative;
  - growth `v1g-16-a0p1`, `v1g-16-a0p01`, `v1g-32-a0p1` and `v1g-32-a0p01`: references agree
    exactly, times to size to 5e-15. An interpolation of the time to 1.5 R0 from the recorded
    events reproduces the reported times, and the ledgers close to 1.2e-14 of the start volume on
    all seven growing rows;
  - V3 `v3c-2-a1`, `v3c-10-a0p01`, `v3c-10-pa`, `v3p-16-a1`, `v3p-160-a0p01` and `v3p-160-pa`, and
    the four disc rows: references, totals and errors agree; the disc constants match
    [the research record](../../research/1801.08202v1.md).
- **Verdict logic** in `table.ts` against protocol items 6 and 7 and the marking rules: V1 unmet
  through the growing rows, V2 and V3 met, F8 miss, F27 to F29 as reported. F28's ratios were
  recomputed from the row events.
- **Traceability** of the page's numbers to the table, the logs, the row files and the field
  bytes; the probe locators of all 46 rows.
- **Code:** `npx.cmd vitest run solver-axi/test` (7 files, 56 of 56), `npx.cmd tsc --noEmit` (no
  diagnostics), the protocol's five runner checks, and a reading of `pcg.ts`, the harness residual
  and check 3, and the module-replacement failure-path test (the mock reaches the code under test).
- **The amendment:** the derivation of the one-norm bound was re-derived; `floor-measures-all.log`
  was re-parsed for all 46 rows; the evidence rows' field digests were compared with the scratch
  rerun (46 of 46 identical) and with the files on disk.
- **Extra:** the table command on the development rows under item 3 as first registered gave F27
  miss (0 of 2 inside under the convergence clause, 2 of 2 without it), F28 miss, V1 and V2 unmet.

## Not checked

The eleven walks were not rerun, and the walk values were not compared with the boundary-element
calculation beyond the table's own agreement field. Earlier growth events' fields are not
published, so their uptakes were not recomputed independently. Checks 4 and 6 were not rerun, and no
independent operator was built from the field files. The plan's conductance ratios and residual
shares, the Paffuti transcription beyond the research record, the host facts, and the exact suite
receipt (pending at the time) were not checked.

## Findings and what was done

| # | Severity | Finding | Done |
|---|---|---|---|
| 1 | should-fix | The page gave 9.97e-13 as the largest scaled residual; that is the largest check 3 recomputes. A growth event of `v1g-16-a0p1` reports 9.999e-13 | Both values are now given, each named |
| 2 | should-fix | "Growth lags by about a third of a cell" could not be traced: 0.40 and 0.52 are error times cells per radius, and 0.30 to 0.32 cell is the partial layer, a different quantity | Rewritten as the first-order coefficients, with the partial layer stated separately |
| 3 | should-fix | Under item 3 as first registered, F27 misses only through the convergence clause added with the amendment, and the page omitted that V1's static marks and V2 would also be unmet | The page and the plan now say so |
| 4 | note | The F27 reading string in `table.ts`, copied into `table.json`, still says item 7 gives forecasts no convergence clause | Stated on the page. The code is not changed: the outcome is the same, and a change would need a new exact suite run |
| 5 | note | The reported one-norm bound is the float64-evaluated residual; the rigorous bound adds the evaluation's rounding term, up to 1.38e-8 of the uptake (`v2p-32`) | The page and plan item 3 now say "to float64 evaluation of the residual", with the term |
| 6 | note | The derivation of the bound is correct, and the steady test of it is non-vacuous | None needed |
| 7 | note | The adequacy evidence for the amendment checks out (margin about 30, 9.6e-11, 11 rows); the amendment moves no number but flips V2, V1's static marks, F27 and F28 relative to the first test | Disclosed on the page and in the plan |
| 8 | note | Check 3 on growing rows recomputes only the final solve; the miss is 0.5 points above the mark and the 32-cell rows 0.4 points inside, so the verdicts are not sensitive to it | Already stated as a limit |
| 9 | note | F28's "event-averaged" is the unweighted mean over events; weighted by step length it is 0.99936 and 1.00144; 7 of 244 and 10 of 242 events fall outside 0.99 to 1.01 | Stated on the page |
| 10 | note | "Every number here is read from table.json" was too strong | Reworded to name the logs and records |
| 11 | note | "91 of 91" could not be reproduced because the set was not named | The set is now named on the page |

No finding was left unanswered, and no second review ran (Rule 14B).

# Method, checks and commands

Notes to the [results page](README.md) of the known-answer cases K1 to K4 under
`balance-hv-facet-v7` (Phase 10 WP1b). Numerics verification with test hooks; the claim boundary
on the results page applies here.

## Method

- **What changed from WP1.** Only the surface policy. The 34 rows keep WP1's shapes,
  coefficients, pressures, domains, K4 domains, hooks, marks, tolerances (`relaxTol` 1e-9,
  `divTol` 1e-7) and fixed-value shell. The policy's law, its derivation and its refusals are in
  [decision 0064](../../docs/decisions/0064-add-boundary-pixel-balance-surface-policy.md). The
  roster, the commands, the criteria and the forecast marks were registered in the
  [WP1b protocol](../../docs/plans/phase10-two-month-program-nov30.md#wp1b-protocol-registered-2026-11-30-after-acceptance-and-before-any-solver-code-or-run-under-the-policy)
  at `55c1343`, before any solver code.
- **References.** WP1's 34 reference rows, read from
  [`../phase10-known-answer-v1/rows/`](../phase10-known-answer-v1/rows) and not recomputed. A
  reference depends on the shape, the cavity, the coefficient and the conditions, never on the
  surface policy. The acceptance step checks that every row carries the committed reference,
  body and conditions bit for bit.
- **The one total.** The transport total is rebuilt from the public field with a separate copy
  of the stencil, as in WP1. The growth total is `A_b·alphaHK·v_kin·sigma_b/Δx` summed over
  boundary cells times the site volume, with `A_b = 2/sqrt(3)` where the raw neighbour counts
  are `(n_T, n_Z) = (2, 0)` and 1 elsewhere. The row step stores the sum of `alphaHK·sigma_b`
  for each `(n_T, n_Z)` class. The row step and the table step each weight those sums by `A_b`,
  written out for themselves. The row step also counts every cell where the solver's area
  differs. Under the rule the two totals are equal; the table step refuses a row where they
  differ by more than 1e-6, or where the solver's reported exchange differs from the summed
  kinetic sink by more than 1e-9.
- **Acceptance step.** [`acceptance.json`](acceptance.json) is computed from this package's
  table and the committed v6 table, which the step identifies by its sha256. It launches
  nothing. It computes criteria (a) to (c) of decision 0064 item 7 and the marks of F18 to F24,
  and reports G2 and K4 by their registered rules beside them. Unless every row is scored and
  none is refused or missing, it reads no criterion and scores no forecast.

## Checks on this run

- All 34 rows met both stopping criteria. The residual is at most 1.9e-10. The divergence
  identity is 9.881e-8 to 9.9998e-8, under 1e-7 only just, as in WP1: it is the quantity
  relaxation stops on, so it holds without a margin.
- The rebuilt exchange matched the solver's reported exchange to 1.8e-9 or better on every row.
  The per-pixel balance, rebuilt from the stored field one sweep after the solver's last, holds
  to 3.3e-10 of the candidate. That is far above rounding, and is taken to be the last sweep's
  change because the rebuild comes one sweep late (an inference; the unit tests check the
  balance at the sweep itself to a few units in the last place).
- The smallest local exchange of the last sweep is 3.3e-5, and positive. No cell has negative
  rebuilt exchange, no cell's area differs from the registered rule, and no row was refused or
  is missing.
- Kill and restart, before the roster as registered: `k1-ball12-a1` was killed (SIGTERM) after
  its saved field at 500 sweeps and restarted with the same command. It resumed at 500 and
  finished in 6927 sweeps. Both raw sums and the area-weighted sum are bit-identical to the
  uninterrupted row ([`resume-proof.json`](resume-proof.json)).
- Cost: 476,816 sweeps in all, 1.9% more than v6's 468,006. Row by row the count is 1.000 to
  1.066 times v6's. The rows took 4.66 core-hours of summed wall time. The first row ran alone;
  the launcher then ran the other 33 at most eight at a time ([`roster.log`](roster.log): 33
  tasks, peak concurrency 8, none failed, 3637 s wall). The longest row, `k1-ball24-a0p01-k4`,
  took 60.6 minutes; see the results page's limits.
- Nothing else moved, before any row: with the changed harness the committed v6 table
  reassembles from the committed rows byte for byte (sha256 `6149ed8a…`). The eight quickest v6
  rows, re-run through the changed solver, are identical to the committed rows in every field
  outside the run block. Exact `npm.cmd test` at `c47bf12` passed 267 files and 3315 tests, 23
  skipped, exit 0 ([`npm-test-c47bf12.log`](npm-test-c47bf12.log)); the final run is in
  [`verification.json`](verification.json).
- The command line's own refusals were each run by hand at `2105e7c` and behaved as specified:
  an unadmitted policy, a row sent to a directory of the other policy (both ways), a table of
  either policy over rows of the other, a field saved under the other policy, a control that is
  not the committed v6 table, and the exit codes 3 and 4 of an incomplete table
  ([`checks/cli-refusals.log`](checks/cli-refusals.log)).

## Reproduce

All 34 rows, the restart proof, the table and the acceptance step were computed at `2105e7c` on
Node v24.13.1. The tracked tree was clean when the first row, the restart proof and the roster
started. While the roster ran the program plan (prose only) was edited, and the table and the
acceptance step ran with that edit uncommitted. No source file changed.

```
node verification/known-answer/main.ts lattice k1-ball12-a1 --out out/phase10-known-answer-balance --policy balance-hv-facet-v7
node verification/known-answer/resume-proof.ts k1-ball12-a1 --out out/phase10-known-answer-balance-resume --compare out/phase10-known-answer-balance --policy balance-hv-facet-v7
node verification/known-answer/run-roster.ts --out out/phase10-known-answer-balance --policy balance-hv-facet-v7 --concurrency 8
node verification/known-answer/main.ts table --in out/phase10-known-answer-balance --references evidence/phase10-known-answer-v1/rows --policy balance-hv-facet-v7 --out out/phase10-known-answer-balance/table.json
node verification/known-answer/main.ts acceptance --table out/phase10-known-answer-balance/table.json --control evidence/phase10-known-answer-v1/table.json --probe evidence/phase10-closure-design-probe-v1/summary.json --out out/phase10-known-answer-balance/acceptance.json
```

To rescore without solving, point the last two commands at this package's
[`rows/`](rows) and at new output files; neither command overwrites a file. Row output is small
and is kept here; no field or checkpoint was retained, so nothing in this package needs the NAS.

The mutation checks and the refusal run in [`review.md`](review.md) are reproduced with the
scripts in [`checks/`](checks), each given the repository root and a new output path. The
mutation scripts edit tracked source files while they run and restore them afterwards, so they
must not run beside anything else that reads those files.

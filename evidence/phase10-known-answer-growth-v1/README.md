# K5, the growing ball: time to size under event stepping

Phase 10 two-month program, work package WP1, case K5, run 2026-12-06 **following an unmatched
(iii)**: decision 0065's test (iii) did not match on c00625, and the maker answered "Yes, run K5".
**Numerics verification with test hooks**: a constant `alphaHK` of 0.1 and the start ball are
imposed by test hooks, so nothing here is evidence about attachment kinetics, morphology or
agreement with measurement (decision 0063 item 4). Unless another file is named beside it, every
number is computed from [`table.json`](table.json), which `k5-table` recomputed from the
per-update rows of the two run records in [`records/`](records), or read from those records and
their receipts. The protocol is the [K5
protocol](../../docs/plans/phase10-two-month-program-nov30.md#k5-protocol-growing-ball-registered-2026-12-06-before-any-k5-code),
registered before any K5 code (commit `75ac9d2`). The review is in [`review.md`](review.md) and
the non-author recomputation in [`verification.json`](verification.json).

## Result

Each arm grows the radius-6 lattice ball, 1,027 sites, at a constant `alphaHK` of 0.1. It runs
under event stepping and accelerated relaxation, in the hexagonal-prism cavity of K1's radius-12
rows (half extent 40, walked radius 39.935 cells). Its registered stop is the radius-18 ball's
mass: 28,165 sites of geometric mass, a mass-equivalent radius R_m of 17.991 cells. The check
(protocol item 5) compares the simulated time to that size, t_K5, with t_ref. t_ref is the time
the sphere law in the same cavity takes from the same start radius, 5.966 cells, to the same stop
radius. An arm meets the check when it stops at `target` and |e| = |t_K5/t_ref − 1| is at most
0.10.

**`k5-v7`, the marked arm under `balance-hv-facet-v7`, meets the check: e = +0.0317.**
**`k5-v6`, its matched control under `aggregate-hv-g1h1-v6`, does not.** The 65% contact guard
stopped it at R_m 17.607 cells, before the stop radius, so it has no t_K5. By item 4 a stop other
than `target` leaves that arm's check unmet, and K5 goes to the maker with the record.

| Arm | Surface policy | Stop | t_K5 (s) | t_ref (s) | e | Check |
|---|---|---|---|---|---|---|
| `k5-v7` | `balance-hv-facet-v7` | `target`, at tick 1,256 | 61.658 | 59.761 | +0.0317 | met |
| `k5-v6` | `aggregate-hv-g1h1-v6` | `domain-contact`, after tick 1,211, at 82.409 s and m 26,400.2 sites | none | 59.761 | none | unmet |

Values are rounded here and unrounded in the table.

**The one comparison** is `k5-v7` against its matched `k5-v6` control, the two runs the same in
everything but the surface policy. The protocol names that comparison but registers no figure for
it. The table's figure, the difference of the two arms' e at the stop, does not exist, because
`k5-v6` has no t_K5 (`errorDifferenceV7LessV6` is null). The radius history is reported, not a
criterion. It reads both arms at the same radii, all before the contact:

| R_m (cells) | t_ref (s) | `k5-v7` e | `k5-v6` e | v7 − v6 |
|---|---|---|---|---|
| 9 | 12.588 | +0.0403 | +0.3774 | −0.3371 |
| 12 | 27.054 | +0.0455 | +0.4150 | −0.3695 |
| 15 | 42.979 | +0.0413 | +0.4298 | −0.3885 |

Beside the v6 numbers, operating rule 8: on WP1's 34 static rows v6, whose boundary and fill law
v4 and v5 share, credited the crystal with 0.60 to 0.79 of the vapor the field removed, and
production kinetics and growth were not tested there. K5 grows with a constant `alphaHK` set by a
test hook, so it does not test production kinetics either.

## What the runs show

- **Why `k5-v6` stopped.** The guard compares the attached sites' index span along each lattice
  axis with 65% of the domain's 81 cells, 52.65 cells. At its stop the v6 body's attached sites
  reached an axial offset of 26 cells on either side of the centre plane, a span of 53. Its last
  update attached two sites, the on-axis pair at that offset, so the in-plane spans did not change
  and stayed at 51 cells, under the limit. That is the non-author provenance check's derivation
  from the rows and the recorded D6h flags; the records hold no attached set. The v7 body reached
  an axial offset of 24, a span of 49, at a larger mass.
  Contact-stopped states are invalid gate evidence (AGENTS.md), so the v6 readings at the stop
  below are reported only. The v6 history readings above were all taken before the contact.
- **Event stepping.** Neither arm stalled, and every relaxation converged within its cap:
  - `k5-v7`: 1,256 updates, 1,044 of them steps and 212 zero-time topology updates, with 4,572
    hole fills.
  - `k5-v6`: 1,211 updates, 986 steps and 225 topology updates, with 3,990 hole fills.
  - Neither arm had a far-field update or a zero-crossing completion (decision 0065 item 4's
    counts).
  - Every step advanced simulated time by exactly its fill step, and every zero-time update left
    it unchanged (`timeConsistent`).
  - The largest saturation clipping in one update was 2.1e-14 sites in `k5-v7` and 2.3e-15 in
    `k5-v6`.
  - The first 40 updates of `k5-v7` and the first 43 of `k5-v6` equal the costing records' rows
    exactly in every column but wall time. The costing ran at `dcc646e`, before the pre-launch
    changes, so those changes did not move the trajectory over that stretch (the non-author
    provenance check).
- **Accelerated relaxation.** Converging took 391,664 sweeps in `k5-v7` and 328,031 in `k5-v6`,
  from 124 to 737 per relaxation in v7 and from 61 to 730 in v6 (means 311.8 and 270.9; the
  author's tally from the rows).
- **Symmetry.** In both arms every update's attached cells and the whole attached set at every
  shape readout are exactly D6h-invariant. These are the flags the runs recorded, from core's
  exact `isD6hInvariantSet`; the records hold no attached set.
- **Ledger.** The registered reading is m = 1,027 + `fillLedgerIceCells` + `holeFillDeficit`
  within 1e-9 sites. It fails in both arms; F77 expected at least one to fail:
  - `k5-v7`: the largest residual is 1.46e-8 sites, first above 1e-9 at tick 470 (mass 11,274
    sites).
  - `k5-v6`: the largest residual is 4.87e-9 sites, first above 1e-9 at tick 418 (mass 9,796
    sites).

  Every update's residual lies within its first-order rounding bound, at most 1.10% of it in v7
  and 1.06% in v6, as F76 expected. A residual inside the bound is consistent with float64
  roundoff in the running totals. Saturation clipping and hole fills are reported and never added
  to m.
- **Compactness, F26's condition.** The time-weighted mean of the boundary-area measure is
  0.916 for `k5-v7` (to t_K5) and 0.972 for `k5-v6` (to its stop). Both are at most 1.2, so both
  bodies count as compact. An exact lattice ball reads 0.9914 at radius 6 and 0.8985 at radius 18.
- **Shape readouts.** These are numerics readouts, never morphology evidence. The start readout
  is the start state. Those at R_m 9, 12 and 15, and `k5-v7`'s stop readout, are taken after the
  first update at or above that radius's mass; `k5-v6`'s stop readout is the state after its last
  update, tick 1,211, at the contact stop. Distances are in cells from the centre site, and the
  last column is the mean boundary-cell distance over R_m, with its least and largest values in
  brackets.

  | Readout | Arm | Mass (sites) | Compactness | Largest axial offset | Largest in-plane distance | Boundary distance over R_m |
  |---|---|---|---|---|---|---|
  | start | both | 1,027 | 0.991 | 6 | 6 | 1.076 (1.020 to 1.173) |
  | R_m 9 | v7 | 3,602.1 | 0.898 | 10 | 9 | 0.988 (0.903 to 1.214) |
  | R_m 9 | v6 | 3,561.0 | 0.917 | 10 | 10 | 0.997 (0.906 to 1.218) |
  | R_m 12 | v7 | 8,373.5 | 0.834 | 14 | 13 | 1.014 (0.916 to 1.249) |
  | R_m 12 | v6 | 8,403.2 | 0.940 | 15 | 14 | 1.011 (0.856 to 1.331) |
  | R_m 15 | v7 | 16,357.0 | 0.957 | 19 | 17.09 | 1.019 (0.874 to 1.332) |
  | R_m 15 | v6 | 16,411.7 | 1.008 | 20 | 20 | 1.031 (0.829 to 1.398) |
  | stop | v7 | 28,175.4 | 0.919 | 24 | 21.07 | 1.018 (0.857 to 1.389) |
  | stop | v6 | 26,400.2 | 1.076 | 26 | 25 | 1.038 (0.819 to 1.533) |

- **Against the forecasts' bases, for orientation only.** This is not a registered reading, and
  it attributes nothing.
  - The marking rules based F70 to F72 on three inputs:
    - the static growth totals at `alphaHK` 0.1;
    - the late arrival of a growing sphere that V1 measured in `solver-axi`, about 0.40 cell over
      the radius;
    - the [design probe](../phase10-closure-design-probe-v1/README.md), which copies the oracle's
      stencil, so its numbers are probe values, never oracle results. Its proposed-rule ball took
      1.051 of the sphere law's time from radius 6 to 9.2 in its own cavity, and its v6 control
      1.369.
  - In this cavity the static radius-12 ball read −23.3% under v6
    ([K1 table](../phase10-known-answer-v1/table.json), row `k1-ball12-a0p1`). It read +1.7% under
    v7 ([WP1b table](../phase10-known-answer-balance-v1/table.json), same row).
  - From these the agent expected e of about +0.025 for `k5-v7` and about +0.35 for `k5-v6`.
  - K5 reads +0.0317 for `k5-v7` at the stop, and +0.377 to +0.430 for `k5-v6` at R_m 9 to 15. At
    R_m 9 the two arms read +0.040 and +0.377.
  - The static totals are instantaneous rates on exact balls. K5's e is a time integrated over a
    growing lattice body whose mass includes partly filled cells. K5 does not test which of these
    differences accounts for the gaps.

## Forecasts, marked by the rules fixed before any K5 code (commit `75ac9d2`)

| # | Forecast | Outcome |
|---|---|---|
| F26 | K5, if it runs under that policy at `alphaHK` 0.1 on a ball that stays compact, meets its registered check, time to size within 10% (65%) | **Hit**: `k5-v7` stops at `target`, mean 0.916, e +0.0317 |
| F69 | Both K5 arms stop at `target` (80%) | **Miss**: `k5-v6` stops at `domain-contact` |
| F70 | `k5-v7`'s e lies from −0.02 to +0.07 (65%) | **Hit**: +0.0317 |
| F71 | `k5-v6`'s e is above +0.10, outside the check (95%) | **Not tested**: `k5-v6` has no e |
| F72 | `k5-v6`'s e lies from +0.25 to +0.45 (70%) | **Not tested**: `k5-v6` has no e. Its history e at R_m 9, 12 and 15, +0.377 to +0.430, is not the marked quantity |
| F73 | Both arms' time-weighted mean boundary area over the sphere is at most 1.2 (70%) | **Hit**: 0.916 and 0.972 |
| F74 | Both arms reach `target` at half extent 40, each under the 24-hour cap (70%) | **Miss**: `k5-v6` stops at `domain-contact`. Run wall times are 5,041.6 s and 4,422.8 s |
| F75 | In both arms the attached set is exactly D6h-invariant at every shape readout (90%) | **Hit** |
| F76 | In both arms every row's ledger residual is within its first-order rounding bound (95%) | **Hit**: at most 1.10% and 1.06% of the bound |
| F77 | At least one arm's largest ledger residual exceeds item 5's registered 1e-9 sites (90%) | **Hit**: 1.46e-8 and 4.87e-9 sites |

F69 to F75 and F26's reading are the agent's, registered with the protocol. F76 and F77 were added
before launch (commit `935a385`), with the ledger reading, before either full run started but
after the costing at `dcc646e`. Their stated basis was the costing records' ledger residuals, 1.1%
of their rounding bounds. Those records equal the runs' first 40 and 43 rows, which hold each
arm's largest ratio (1.10% at row 3 of `k5-v7` and 1.06% at row 8 of `k5-v6`; the author's
recomputation from the records). Two misses: both expected `k5-v6` to reach the stop radius at
half extent 40, and it did not.

## Limits

- One growth run per policy, from one start (the radius-6 ball) to one stop (the radius-18 ball's
  mass), at one condition (-15 C, 101,325 Pa, `sigmaInfinity` 0.01, 0.35 µm cells), with
  `alphaHK` held at 0.1 everywhere by a test hook. The cell is 2.4 kinetic lengths wide. Production
  runs use a coefficient that depends on the surface supersaturation; nothing here tests that.
- The v6 control did not reach the stop radius, so the table's comparison at the stop is
  missing. The v6 history and the v7 − v6 differences are reported readings, not criteria.
- The reference is the sphere law in the walked cavity of K1's radius-12 rows, under two
  approximations:
  - It neglects the cavity's departure from a sphere, a term of sixth order in body size over
    cavity size. At the stop R/R_eff is 0.450.
  - It treats the growing body as a sphere of the same mass. The lattice body is not a sphere; the
    compactness measure and the shape readouts report how far it departs.
- Event stepping and accelerated relaxation run together here for the first time in an evidence
  run (protocol item 0). Neither run resumed: each is one uninterrupted trajectory.
- The review read the protocol and the implementation at `dcc646e`. The eight changes made from
  it before launch are the author's and were not reviewed again (Rule 14B's one engagement). The
  unit tests, both typechecks, a scratch dry run of each command and the exact suite at the
  launch commit cover them.
- Wall time is reported, never a criterion. The costing and the run times are this host's
  (Rule 11, non-transferable). The costing projected 2.81 and 2.75 hours for 1,400 groups; the
  runs completed 1,043 and 985 groups and took 1.40 hours (`k5-v7`, to its target) and 1.23 hours
  (`k5-v6`, to its contact).

## How it ran

**Where and at which commit.** Both arms ran on this host (HIL, 24 logical processors), each as
its own Node v24.13.1 process, concurrency 2, from commit `935a385` with a clean tree. Both started
on 2026-12-06 at 17:08:24Z. `k5-v6` ended at 18:22:07Z with exit code 3, the code for a stop
other than `target`; `k5-v7` ended at 18:32:26Z with exit code 0. Both stderr logs are empty, and
neither arm restarted (attempt 1 each).

Each was started by
[`scripts/start-k5-growth-dec06.ps1`](../../scripts/start-k5-growth-dec06.ps1), itself started
through WMI (`Invoke-CimMethod -ClassName Win32_Process -MethodName Create`), so that a restart of
the desktop app could not end it. The wrapper held a per-process keep-awake request while it ran.
The exact suite ran beside them at the same commit and passed
([`npm-test-935a385.log`](npm-test-935a385.log)). It passed again at the results commit
`174055c`, which pins this folder: 287 files, 3,871 tests passed and 23 skipped
([`npm-test-174055c.log`](npm-test-174055c.log)). Receipts and logs are in [`logs/`](logs).

**Costing (item 6).** Both arms ran together from their start to their 30th group at `dcc646e`:
`k5-v7` in 217.1 s (40 updates), `k5-v6` in 212.5 s (43 updates). Wall seconds times 1,400/30
projected 2.81 and 2.75 hours, under the 15-hour limit, so both arms ran at half extent 40 and
the fallback to 36 was not used. The costing records are in [`costing/`](costing). They were
written before the pre-launch changes, so they list two hooks and carry no `contactAtStop`.

**Commands.**

```
node verification/known-answer/main.ts k5 k5-v7 --out out/phase10-known-answer-growth/cost --groups 30
node verification/known-answer/main.ts k5 k5-v6 --out out/phase10-known-answer-growth/cost --groups 30
powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File scripts/start-k5-growth-dec06.ps1 -Arm k5-v7 -Attempt 1
powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File scripts/start-k5-growth-dec06.ps1 -Arm k5-v6 -Attempt 1
node verification/known-answer/main.ts k5-table --in out/phase10-known-answer-growth/runs --out out/phase10-known-answer-growth/table.json
```

Each wrapper runs `node verification/known-answer/main.ts k5 <arm> --out
<repo>/out/phase10-known-answer-growth/runs --attempt 1`. Running `k5-table` on this folder's
`records/` reproduces [`table.json`](table.json) apart from its `command` field.

## Files

- [`table.json`](table.json): the table, a byte copy of
  `out/phase10-known-answer-growth/table.json`.
- [`records/`](records): the two run records, byte copies of
  `out/phase10-known-answer-growth/runs/`.
- [`costing/`](costing): the two costing records and their logs.
- [`logs/`](logs): each arm's invocation and exit receipts, stdout and stderr.
- [`review.md`](review.md): the non-author review at `dcc646e`, and the author's disposition.
- [`verification.json`](verification.json): the non-author recomputation and provenance check,
  the table's regeneration and the exact suite's receipts at the launch and results commits.
- [`recomputation/`](recomputation): the four scripts those two checks executed, copied as they
  ran. Their absolute paths point at this worktree and its scratch.
- [`npm-test-935a385.log`](npm-test-935a385.log): the exact suite at the launch commit.
- [`npm-test-174055c.log`](npm-test-174055c.log): the exact suite at the results commit.

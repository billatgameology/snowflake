# Opt-in modes for the 3D oracle: WP3's four tests and G3

Phase 10 two-month program, work package WP3, gate G3 (dated 2026-12-18, reported early on
2026-12-01): the four tests of
[decision 0065](../../docs/decisions/0065-add-event-stepping-accelerated-relaxation-and-rough-site-completion.md)
for its three opt-in options of the CPU oracle, run under the
[registered WP3 protocol](../../docs/plans/phase10-two-month-program-nov30.md#wp3-protocol-registered-2026-12-01-before-any-wp3-code)
and the readings the plan records (Readings, below). The options are event stepping
(`steppingMode: "event"`), in which an update that advances time ends at the next cell completion
or an earlier cutoff; accelerated relaxation (`relaxationMode: "accelerated"`), Anderson
acceleration of the existing sweep at depth 10 with convergence decided on a plain sweep; and the
rough-site zero-crossing completion (`boundaryZeroCrossing: "complete"`, v6 only). **Numerics
verification and development evidence:** no physical claim, no validation, habit or gate claim, and
no default change (decision 0065 item 6). The runs of tests (i) to (iv) use production kinetics and
no test hook; test hooks appear only in unit tests under `solver-cpu/test/` and in test (iv)'s
34-row rerun through the known-answer harness, with its constant test coefficient (decision 0063
item 4). G2 has not passed, so G3's ratio opens nothing.

Numbers come from [`table.json`](table.json), which `main.ts table` recomputes from the 57 run
records, their stored fields, the extracted inputs with their receipt and the 34-row rerun (Rule
9); from [`runs-summary.json`](runs-summary.json) and
[`attachment-times.json`](attachment-times.json), which
[`scripts/summarize.mjs`](scripts/summarize.mjs) writes from the same records with the harness's
own reading functions; from [`receipts/`](receipts), [`logs/`](logs) and the suite receipt
[`verification.json`](verification.json); or from the protocol, as named. Values are
rounded for display and deciding values quoted unrounded. A number no table field holds is the
author's arithmetic on the named file, or the author's read-only recomputation from the run records
with `compare.ts`'s own functions, and says so. The run records and stored fields are the bulk
collection of item 9 ([`collection.md`](collection.md)), not in Git. The protocol's maps,
challenges and scratch probe are in [`challenge/`](challenge) and the author's item-by-item check
of the code in [`author-check/`](author-check); their numbers are scratch values, not results.

## Result

| Test | Registered consequence | Reading |
|---|---|---|
| (i) Event stepping against the default at four fill-CFLs, six cases, N = 10 | A failure: the event mode is not adopted as specified and K5 waits | **Passes in all six cases** (`testI.passed`); at -15 C on one-step lags of the default at both ends, with D not falling at every halving (Test (i)) |
| (ii) Accelerated against plain relaxation on three archived rows | A failure: the mode is not adopted | **Passes on all three rows** (`testII.passed`) |
| (iii) Event stepping against three archived default rows | The c00625 row must match, or K5 waits for the maker | **c00625 not matched** (`testIII.c00625Passed` false); c025 matches and c0125 does not, both reported |
| (iv) The zero-crossing completion: the diagnosis's first four `futureChecks` | A failure: the completion is not adopted | **Passes** (`testIV.passed`: futureCheck 3 and the 34-row rerun; futureChecks 1, 2 and 4 in both suite receipts) |
| Three executed mutations | Each must fail its test as a whole, or that mode is not adopted on that test | **All three meet the record**, detected in all 11 substitutions (`mutations[].meetsRecord`) |

**G3's ratio is 6.464029465563995**, total plain over total accelerated relaxation wall time on test
(ii)'s three rows (`testII.g3.wallRatio`): 202.11 s over 31.27 s across 157 relaxations in each
arm. In sweeps the ratio is 17.09201954397394 (83,956 over 4,912, the accelerated arms' final plain
sweeps counted; `sweepRatio`), and R-ii4's load check reads 6.83157336488381 (`loadCheckRatio`).
The fields agree within 5.29980104073402e-10 at every one of the 157 matched updates, against
`1e-6 · sigmaInfinity` = 3.375e-9 (`testII.rows[].fields`), so G3's field rule holds. **The ratio
lies in G3's band from 3 to under 10: WP8 stays closed unless the maker opens it**
(`testII.g3.reading`). It is not under 3, so optimizing does not stop by G3's rule. G2 has not
passed, so the ratio would open nothing in any band, and even with G2 passed 6.46 would not reach
the 10 that opens WP8. The six timing runs shared the host, and the accelerated arms ran only while
four to six of them were going, so contention more likely lowered the ratio than raised it; its
size is unmeasured, and the ratio would reach 10 on a quiet host only if contention had slowed the
accelerated arms by a factor 1.55 times the plain arms' (10 over 6.464, the author's arithmetic;
Timing conditions, below). G3, dated 2026-12-18 (item 10 step 6), is reported early from this
table, on 2026-12-01 (the plan's gates table).

**K5 waits for the maker.** Item 10 step 6: "If (i) passes and (iii) matches, K5's entry follows
and K5 reports with G4 on 2026-12-24; otherwise K5 waits for the maker." Test (i) passes and test
(iii) does not match on c00625, so K5 has no entry and F26 stays open; the plan's
[Open questions](../../docs/plans/phase10-two-month-program-nov30.md#open-questions) put it to the
maker. Test (ii) has passed, so a K5 entry may name accelerated relaxation (item 6, K5). Test (i)'s
pass at -15 C rests on one-step lags: there the default lags by about one step per layer at both
0.1 and 0.0125, so each ratio is about 8.0, the ratio of the two steps, while at 0.05 and 0.025 it
lags far less; the rule is met, but D does not fall at every halving (Test (i), below). (iii)'s
difference lies at the tenth post-switch group: under event stepping the 12-site axial group
completes before the 24-site lateral group at every cutoff, while the two finer default rows attach
them the other way round. The event groups lie 3.3 and 7.6 default steps apart there, so R-i3's tie
rule would not excuse the reversal. R-iii2 reads it as 12 cells the archive had not attached when
its window ended; its order rule never sees the reversal, because it reads the run's groups only
through the tenth post-switch group and `lateral24` is the run's eleventh (Test (iii), below).

**Forecasts:** F7, F30, F32, F33 and F37 hit; F31 and F38 miss (Forecasts, below).

**Not changed.** Both modes and the completion stay opt-in, and no registered protocol adopts them;
the default stepping, plain relaxation and the throwing solve are unchanged (decision 0065 item 6).
At `3759550` the default path reproduced 23, 48 and 86 archived cycles (R-ii1) and the c00625
row's first 165 cycles (the construction check) bit for bit. G4's reading and WP8's closure stand.

## What the runs show

Operating rule 8 applies to every growth time on this page measured under
`aggregate-hv-g1h1-v6`, which covers tests (ii) to (iv) and the v6 half of (i): on WP1's 34 static
rows v6, whose boundary and fill law v4 and v5 share, credited the crystal with 0.60 to 0.79 of the
vapor the field removed, and production kinetics and growth were not tested. Each comparison here
holds the policy fixed across its arms.

### Test (i): event stepping against the default at four fill-CFLs

Fifteen runs per policy, an event run and four defaults in each case, from the canonical 19-site
seed on a 64³ `hexPrism` (centre `[32,32,32]`, 0.35 µm cells), CAK_A1, `sigmaInfinity` 0.002,
101325 Pa, `rngSeed` 1, no noise, `relaxTol` 1e-9, `divTol` 1e-7, plain relaxation, under
`aggregate-hv-g1h1-v6` and `balance-hv-facet-v7`: the fixed-sigma (Dirichlet) far field at -5 C
(`d5`) and -15 C (`d15`), monopole-matched at -15 C (`m15`). The event run stops after its first
update past T_10, the time of its tenth group; each default runs to 1.5 T_10. D(c) is the largest
per-cell difference between the default's attachment time at fill-CFL c and the event run's, over
the 90 or 126 cells of groups 1 to 10 (R-i2). Every run stopped by its stop rule, no default left a
cell of those groups unattached, and no case recorded a problem (`testI.cases[]`). Unrounded values
are in `testI.cases[].differences`.

| Case | Groups 1 to 10: cells, T_1 to T_10 (s) | D(0.1) | D(0.05) | D(0.025) | D(0.0125) | D(0.1)/D(0.0125), at least 4 | Halvings | Order at 0.0125 |
|---|---|---|---|---|---|---|---|---|
| v6 `d5` | 90, 4.4469 to 20.3303 | 1.315 s | 0.3220 s | 0.2129 s | 0.1921 s | 6.84334604172628 | 4.08, 1.51, 1.11 | 3,600 pairs, 0 violations |
| v6 `d15` | 126, 137,378.53 to 549,504.50 | 54,950 s | 1.167 s | 0.5830 s | 6,869 s | 8.000001155955564 | 47,085, 2.00, 8.5e-5 | 7,140 pairs, 0 |
| v6 `m15` | 126, 137,380.77 to 549,513.39 | 54,951 s | 676.1 s | 338.1 s | 6,869 s | 7.999774453677581 | 81.3, 2.00, 0.049 | 7,140 pairs, 0 |
| v7 `d5` | 90, 2.3928 to 11.0184 | 0.8569 s | 0.2231 s | 0.1110 s | 0.09172 s | 9.342705761784723 | 3.84, 2.01, 1.21 | 3,600 pairs, 0 |
| v7 `d15` | 126, 137,348.36 to 549,384.56 | 54,938 s | 0.9030 s | 0.4511 s | 6,867 s | 8.000000721040896 | 60,842, 2.00, 6.6e-5 | 7,140 pairs, 0 |
| v7 `m15` | 126, 137,350.61 to 549,393.47 | 54,939 s | 757.3 s | 378.8 s | 6,868 s | 7.99974441930005 | 72.5, 2.00, 0.055 | 7,140 pairs, 0 |

- **At -5 C** D falls at every halving, fastest at the first, and at 0.0125 it is 0.94% (v6) and
  0.83% (v7) of T_10 (the author's arithmetic).
- **At -15 C the halvings are not monotone.** The event groups come in layers of three, about
  137,376 s apart. At 0.1 and 0.0125 every cell lags by about one default step per layer, 13,737 s
  and 1,717 s, the layer time times the fill-CFL, so D(0.1)/D(0.0125) is 8.0, the ratio of the
  two steps; at 0.05 and 0.025 under the fixed far field the lag is at most 1.17 s and 0.58 s (the
  author's per-group recomputation from `attachment-times.json`). In the v6 `d15` records a whole
  layer of 38 cells attaches in one update, the 11th of the layer at 0.1 and the 81st at 0.0125,
  while at 0.05 and 0.025 a layer's first 12 cells attach on its 20th and 40th update and the rest
  over the next two; at every update of these runs the largest fill increment
  (`maxKineticFillIncrement`) is exactly the fill-CFL. In binary64, 10 additions of 0.1 and 80 of
  0.0125 sum to just under one (0.9999999999999999 and 0.9999999999999984) and 20 of 0.05 and 40
  of 0.025 to just over (the author's arithmetic, consistent with the records and not traced cell
  by cell). The fourfold rule reads only the two ends, and it passes there.
- **Under the monopole far field** the 0.05 and 0.025 runs lag by about a further 225 s and 113 s
  per layer from the second layer on (v6; about 252 s and 126 s under v7), halving with the step,
  which the fixed far field does not show (the same recomputation).
- **The monopole clause holds in both `m15` cases** (R-i4; `testI.cases[].monopole`). At the event
  run's 13th topology, 133 attached cells, which the 0.0125 default held for 81 updates, the fields
  differ by at most 9.738394379094073e-11 (v6) and 1.1024997755015864e-10 (v7) against 2e-9. The
  last far-field difference there is 9.74e-11 and 1.10e-10, and the secant measure B is 0.0208 and
  0.0330, below the numerics challenge's expected 0.05 to 0.2 and above the 5e-3 under which the
  protocol's estimate lets tolerance stacking fail the clause.
- **The event runs** made 11 steps each; the `d15` and `m15` runs added 3 zero-time topology
  updates and the `m15` runs 18 far-field updates (`records[]`). No far-field sequence reached its
  eighth update. In the six event runs, and in the four (iii) runs, the largest completion clipping
  is 8.9e-16 to 1.1e-15, inside `8·Number.EPSILON` = 1.78e-15 (the author's reading of
  `maxCompletionClipping`).

### Test (ii) and G3: accelerated relaxation on three archived rows

Each fw26 row restarts from its tick-S capture (-4.5 C, `sigmaInfinity` 0.003375, 101325 Pa, N64,
M1 without dips, width 3 early-only at 4.375 s, v6, monopole-matched, `relaxTol` 1e-9, `divTol`
1e-7) and runs the default stepping over cycles S + 1 to U₂ + 1, plain and accelerated (R-ii1). The
window holds the relaxations after the first two attachment batches past S. The plain arm
reproduced every archived cycle of its window bit for bit in attached indices and order,
`attachedCount`, `extent`, `simTimeSeconds`, both reports and the seven ledger fields; R-ii3 found
no missing cell and no pair attached in opposite orders, and every relaxation of both arms meets
the dual criterion recomputed from its report (R-ii5).

| Row (`cflFill`) | S; window | Batches in the window | Plain: relaxations, sweeps, wall | Accelerated: sweeps (extrapolations), wall (extrapolating) | Wall ratio | Sweep ratio | Largest field difference |
|---|---|---|---|---|---|---|---|
| c025 (0.025) | 218; 219 to 241 | 234 `axial12`, 240 `lateral24` | 23, 42,982, 101.19 s | 2,439 (2,398), 15.47 s (8.67 s) | 6.543 | 17.62 | 5.29980104073402e-10 |
| c0125 (0.0125) | 434; 435 to 482 | 478 `lateral24`, 481 six cells | 48, 25,472, 60.96 s | 1,440 (1,380), 9.23 s (5.21 s) | 6.601 | 17.69 | 3.5544436664813883e-10 |
| c00625 (0.00625) | 868; 869 to 954 | 951 `lateral24`, 953 `axial12` | 86, 15,502, 39.97 s | 1,033 (944), 6.57 s (3.87 s) | 6.085 | 15.01 | 2.8843192070859835e-10 |
| All three | | | 157, 83,956, 202.11 s | 4,912 (4,722), 31.27 s (17.76 s) | **6.464029465563995** | **17.09201954397394** | 5.29980104073402e-10 |

The batch labels are the tracked `candidateSiteGroups` of
[`registered-comparisons.json`](../hil-front-forecast-2026-11-26/registered-comparisons.json);
the per-row ratios are the author's arithmetic on `testII.rows[]`.

- **Fields.** The largest difference, 5.3e-10, is 1.57e-7 of `sigmaInfinity` (c025; 1.05e-7 and
  8.5e-8 on the others), against the 1e-6 of R-ii2 and G3. A plain relaxation took 1 to 5,964
  sweeps, 534.8 on average; an accelerated one 1 to 433, 31.3 on average. No accelerated relaxation
  restarted its history. The plain arms stopped at residuals of at most 1.32e-11 and divergence
  residuals up to 9.9996e-8; the accelerated arms at residuals up to 9.65e-10 and divergence
  residuals up to 9.93e-8 (the author's reading of the records).
- **Costs per step.** A plain sweep took 2.41 ms on average; in the accelerated arms a sweep took
  2.75 ms outside the extrapolation and an extrapolation 3.76 ms, about 1.56 plain sweeps (the
  author's arithmetic on `testII.g3`). The protocol's scratch probe measured about 2.2 ms and 5.2 to
  6.0 ms on other states; those values do not transfer (Rule 11).
- **The load check** costs every sweep at the plain arms' mean and every extrapolation at the
  accelerated arms' mean, because each accelerated arm ends first (6.8 to 15.5 s against 40.2 to
  101.2 s). It reads 6.83, above the measured 6.46, in the same band; it cannot separate host load
  from the accelerated branch's own per-sweep work, and since it reuses the same runs' means it is
  no independent measure of load.
- **Timing conditions.** The six runs started together at 21:36:02Z, a row's two arms side by side,
  44 s after the suite run of stage 2 ended and with no other WP3 process; they ended at 21:37:44Z,
  before V5's driver started in the task worktree at 21:41:47Z
  ([V5 page](../phase10-axisymmetric-v5/README.md)). At every start the host counted 11 node
  processes, the six runs, their roster and the four long-resident ones; nothing records non-node
  load. The accelerated arms ran only while four to six of the six runs were going, and the plain
  arms spent 61% to 85% of their time with three or fewer (the author's arithmetic on the records'
  start and finish times). If running together slowed the runs, it slowed the accelerated arms
  throughout and the plain arms over a minority of their time, so contention more likely lowered
  G3's ratio than raised it. How much is unmeasured: no run was timed alone, and which of the
  host's 24 cores, of two kinds on this hybrid processor, each run used is unrecorded.

### Test (iii): event stepping against the archived default rows

Four event-mode runs from the seed, plain relaxation, under (ii)'s conditions with no `cflFill`,
switching at 4.375 s (`iii-4p375`) or at each archived row's recorded `switchSeconds`
(4.405660600214821, 4.380642722495915 and 4.382359983941278 s). Each stopped by its stop rule at
update 54, the one that attached its 11th post-switch group; its 54 updates are 18 steps and 36
far-field updates, with no zero-time topology update (`records[]`). Before any (iii) run the
harness's default build of the c00625 row reproduced the archive bit for bit through cycle 165, its
second nonempty update: 165 cycles, none differing
([`receipts/check/construction.json`](receipts/check/construction.json); `construction`).
Each comparison reads the run's six pre-switch and first ten post-switch groups, 216 cells,
against the archive through the update after its tenth post-switch batch (R-iii2):

| Run against archived row | Largest time difference, archive minus run (cell) | Cells the archive had not attached | Order pairs, violations | Reading |
|---|---|---|---|---|
| `iii-c025` against c025 (through cycle 235) | +0.0840 s (141214) | none | 21,636, 0 | matches, reported |
| `iii-c0125` against c0125 (through 479) | +0.0380 s (141152) | 12 | 19,188, 0 | not matched, reported |
| `iii-c00625` against c00625 (through 952) | +0.0161 s (141152) | 12 | 19,188, 0 | **not matched: the pass rule** |
| `iii-4p375` against c025, c0125, c00625 | +0.0877, +0.0388, +0.0171 s | none, 12, 12 | 21,636, 19,188, 19,188; 0 each | reported |

The 12 cells are 120736, 120738, 120862, 120866, 120990, 120992, 145312, 145314, 145438, 145442,
145566 and 145568: exactly the tracked `axial12` group. All four runs and all three archives
attach the same six pre-switch groups and the same first nine post-switch groups, cell for cell
(the author's comparison of `attachment-times.json`). The rows differ at the tenth:

| | Tenth post-switch group | Next |
|---|---|---|
| `iii-4p375` (event) | `axial12` at 8.638442715637394 s | `lateral24` at 8.666774289913162 s |
| `iii-c025` (event) | `axial12` at 8.538245035052993 s | `lateral24` at 8.691695291659942 s |
| `iii-c0125` (event) | `axial12` at 8.620002512173969 s | `lateral24` at 8.67136070688452 s |
| `iii-c00625` (event) | `axial12` at 8.61439056679205 s | `lateral24` at 8.67275650067785 s |
| c025 archive (`cflFill` 0.025) | `axial12`, cycle 234, 8.56981794206038 s | `lateral24`, cycle 240, 8.771720367532668 s |
| c0125 archive (0.0125) | `lateral24`, cycle 478, 8.700631551890696 s | six cells, cycle 481; `axial12`, cycle 485, 8.807808409942973 s |
| c00625 archive (0.00625) | `lateral24`, cycle 951, 8.678069212362454 s | `axial12`, cycle 953, 8.693340990382705 s |

The archive lines past cycles 479 and 952 come from the (ii) plain runs, which reproduce those
archives bit for bit through cycles 482 and 954; c0125's cycle 485 comes from its archived
`events.jsonl` as the inputs step extracted it (sha256 `3a2ecdd0…`, pinned in the inputs receipt;
the author's reading).

**The measured difference.** Under event stepping `axial12` completes before `lateral24` at all four
cutoffs, by 0.028 to 0.153 s. The c025 default row attaches them in the same order; the two finer
default rows in the opposite order, c0125 attaching `lateral24` seven updates (0.1072 s) before
`axial12` and c00625 two updates (0.0153 s) before. R-iii2 finds no order violation for two
reasons. It compares only cells the archive attached through the update after its tenth batch, and
`axial12` falls outside both finer windows, so those rows fail on the 12 missing cells instead. And
it compares only the run's groups through its tenth post-switch group, which leave out `lateral24`,
the run's eleventh: none of its 24 cells is among the 216 in any of the four runs (the author's
check of the records). So its order rule could not see the reversal even with the archive window
widened. Read by R-i3's order rule, neither reversal would be excused: the event groups lie 0.051 s
(c0125) and 0.058 s (c00625) apart, 3.3 and 7.6 times the larger default step of the two archive
updates that attach the groups (0.0154 s at cycles 478 and 485; 0.0077 s at cycles 951 and 953),
so in default steps the gap grows as the fill-CFL halves (the author's reading; no table field).
These runs show where the two steppings differ, not why, and say nothing about which order a
converged stepping would give. F31's basis read the c025 row's axial group as the coarse step's
overshoot; at every cutoff the event runs attach it tenth.

**F31's readings.** The hole-fill mapping is empty: the c00625 archive hole-fills no cell from its
first post-switch batch (cycle 473) through cycle 952 (`fw26.f31Mapping.moves` in
[`receipts/inputs/inputs.json`](receipts/inputs/inputs.json)), so its ten batches stand, a union of
144 cells at cycles 473, 558, 566, 719, 750, 780, 798, 847, 856 and 951, and no (iii) run has a
zero-time update. By the registered reading `iii-4p375` completes the union with its 11th
post-switch group, and groups 1 to 11 attach the union and `axial12`, so it does not attach exactly
the union; its 9,108 order pairs have no violation (`testIII.f31`). F31 misses. The literal
reading, reported beside it: the first nine post-switch groups equal the nine tracked batches (6,
24, 12, 12, 6, 12, 12, 12 and 24 sites, at 4.5661 to 7.9395 s), and the tenth is not `lateral24`.
It misses by either reading.

### Test (iv): the zero-crossing completion

futureChecks 1 and 2 are the unit cases of `solver-cpu/test/lk-zero-crossing.test.ts`: the
production rough-site regression at the diagnosed `dx/X_0` and the zero, minimum-positive,
normal-field and residual-too-large controls, with cache and fill coupling. Its 14 tests passed in
both exact suite runs (Verification). futureCheck 4 is those suite runs. futureCheck 3 replays the
three retained checkpoints of
[the November 22 diagnosis](../hil-exploration-2026-11-18/failure-diagnosis-nov22.json), each
restored with its controls checked against the ex18 roster (202650 Pa, N64, `cflFill` 0.0125,
width 3 early-only, v6, monopole-matched; `sigmaInfinity` at the roster's 14 decimal places):

| Checkpoint (tick, cell) | Option off (wall) | Option on: sweeps of the two relaxations | Completions, all sweeps / final sweep | Checks after each update | Failing cell's cached pair |
|---|---|---|---|---|---|
| `ex18-hil-a-t4p5-f0p05-pdouble-r2-h1-w3-s16` (621, 141280) | throws (1.32 s) | 4,967 and 3,356 | 12 / 0, then 0 / 0 | all pass; ledger 1.5e-12, 5.9e-13 | coefficient 0, `sigma_b` 0, `sigmaOpp` 0 |
| `ex18-hil-a-t5-f0p05-pdouble-r2-h1-w3-s12` (652, 137184) | throws (1.03 s) | 4,861 and 4,879 | 12 / 0, then 0 / 0 | all pass; ledger 3.7e-13, 2.4e-13 | the same |
| `ex18-hil-a-t5-f0p1-pdouble-r2-h1-w3-s6` (1275, 137184) | throws (1.55 s) | 3,454 and 3,708 | 36 / 0, then 0 / 0 | all pass; ledger 9.8e-14, 3.1e-12 | the same |

- **Option off** each replay stops at its first relaxation with the existing message,
  `aggregate boundary solve did not converge (cell 141280: sigma_b 1e-323 vs iterate 0)` and the
  same for cell 137184 twice, at the diagnosed tick, which `compare.ts` requires byte for byte
  (`testIV.rows[].offError`). The replays took 1.32, 1.03 and 1.55 s against the diagnosis's 1.337,
  1.05 and 1.563 s.
- **Option on** each completes the failing relaxation, its update, one more relaxation and its
  update (R-iv1). After each update both convergence criteria hold, `symmetryError` is 0, the
  attached set is D6h-invariant, no orbit of the field is broken, and placed fill plus clipping
  equals the demand recomputed outside the solver with core's kinetics for `M1_NO_DIP_ABLATION`
  within 3.06e-12 relative, against 1e-8 (`cycleChecks`). No cell attached in either cycle.
- **The completion acted only before the final sweep.** It completed 12, 12 and 36 boundary solves
  over the failing relaxation's sweeps and none in its final sweep or in the next relaxation, so
  each record's `zeroCrossingCompletions`, the sum of final-sweep counts, is 0. The failing cell's
  cached pair after the failing relaxation reads coefficient 0, `sigma_b` 0 and `sigmaOpp` 0: at
  the final sweep its opposing mean was exactly 0. So no replay leaves a completed pair in the
  cache; the coefficient 1 and `sigma_b` 0 that the completion returns at `2·Number.MIN_VALUE`
  (decision 0065 item 8), and their coupling to the fill, are checked in a cached pair by the unit
  cases of futureChecks 1 and 2 only.

**The 34-row rerun (R-iv5).** All 34 v6 rows of the WP1 roster reran through the known-answer
harness with `--zero-crossing complete` at the committed chunk size of 2,000 sweeps
(`relaxation.chunkSweeps`). Each rerun row equals its committed row in
[`../phase10-known-answer-v1/rows/`](../phase10-known-answer-v1/rows) in every field outside its
`run` block; no row resumed, so no `relaxation.calls` was set aside; each row records
`boundaryZeroCrossing: "complete"` and 0 completions; and the table assembled from the rerun rows
equals the committed `table.json` in every field but the copied `wallSeconds`, which are listed
(`testIV.knownAnswer`: 34 rows, none missing, none differing, no table difference). The
rows and their table are in [`receipts/k-zero-crossing/`](receipts/k-zero-crossing). Each row
imposes a constant test coefficient that does not fall to zero at zero, so the completion cannot
act: the rerun shows only that the option leaves the static path bit-identical, and supports no
claim about production kinetics.

**The first (iv) attempt, superseded.** It ran at `f6842e5` in stage 1, 20:10:26Z to 20:10:47Z.
`iv-s16-off` and `iv-s16-on` completed. The four `s12` and `s6` runs stopped before any relaxation,
refused by the harness's restored-control check: those solvers carry `sigmaInfinity`
0.0025000000000000005 and 0.005000000000000001, the runner's binary64 product, where the registered
roster records 0.0025 and 0.005 and says to compare them at 14 decimal places. The roster exited 1.
`3759550` compares the ex18 `sigmaInfinity` at 14 decimal places and keeps every other control and
every fw26 control exact (Plan changes, 2026-12-01). Stage 2 moved the attempt's 23 files to
`out/phase10-oracle-modes/superseded/iv-attempt-1/` and reran the whole (iv) set at `3759550`; the
table reads only the rerun. The attempt's 17 non-empty files are copied byte for byte to
[`receipts/superseded/iv-attempt-1/`](receipts/superseded/iv-attempt-1); its six empty log and
error files are not. Its `s16` records equal the rerun's in every field outside the `run` block
except each update's relaxation wall time (the author's comparison). The 34-row rerun ran in the
same stage at `f6842e5`, where `solver-cpu/src` and `verification/known-answer/` are identical to
`3759550`'s, so it stands.

### Mutations (R-M)

`main.ts mutant` copied the seven files of `solver-cpu/src` to `out/` and changed only
`lk-solver.ts`, whose recorded SHA-256 before is `a078ade5…`, the tracked file at both `f6842e5`
and `3759550` ([`receipts/mutants/`](receipts/mutants)). Each mutated run's acting check reads
fields its record already carries; the table labels a substitution "detected" only when the
mutated run stopped by its stop rule, shows its mutation acting and the case then fails. The acting
values are the author's recomputation with `compare.ts`'s `actingCheck`; the substitution outcomes
are `mutations[]`.

| Mutation | Replacement in `lk-solver.ts` | Substituted in | Acting check | Outcome in each case |
|---|---|---|---|---|
| `step-x1p1` | the event step's factor `(1 + 4 * Number.EPSILON)` becomes `1.1 * (1 + 4 * Number.EPSILON)` | the six (i) cases, for the event run | largest completion clipping 0.10000000000000098 (`d5`) and 0.1000000000000012 (`d15`, `m15`), above 1.78e-15 | **detected** in all six: at `d5` D(0.1)/D(0.0125) is 0.178 (v6) and 0.241 (v7); at `d15` and `m15` the defaults leave 152 to 190 cells of the mutated groups unattached |
| `far-field-off` | `const farFieldFires = false;` | both `m15` cases, for the event run | no far-field update; 11 updates with a shell-target difference above 2e-9 | **detected** in both: the monopole clause's fields differ by 5.80e-6 (v6) and 6.52e-6 (v7) against 2e-9 (the author's recomputation with `monopoleClause`) |
| `stop-1e-6` | under accelerated relaxation, accept a sweep at residual below 1e-6 without the divergence test, in the loop exit and in `converged` | the three (ii) rows, for the accelerated arm | 23, 48 and 3 accepted relaxations fail the unmutated dual criterion | **detected** in all three: R-ii2 fails, R-ii3 holds; the fields exceed 3.375e-9 at 23 of 23, 48 of 48 and 3 of 86 updates, by up to 9.6e-7, 9.2e-7 and 1.04e-6 (the author's recomputation with `fieldAgreement`) |

With each mutation in place its test fails as a whole, so each meets the record
(`testFailsAsWhole`, `meetsRecord`). No mutated run threw, stopped early or showed no acting, so
none is a failed execution, and no case is insensitive.

## Forecasts

By the rules fixed before any WP3 code: F30 to F33 on each test's own pass rule (fixed 2026-11-30
with decision 0065), F7 on test (ii)'s sweep ratio with 10 to 30 a hit (fixed at its acceptance on
2026-12-01), and F37 on R-ii4's G3 ratio and F38 on R-iii2's c00625 pass rule (fixed 2026-12-01
with the protocol); bounds inclusive, values unrounded, anything else a miss (`forecasts[]`).

| # | Forecast (confidence) | Outcome | Numbers |
|---|---|---|---|
| F7 | Accelerated relaxation needs 10 to 30 times fewer sweeps at N64 (65%) | **Hit** | 17.09201954397394 |
| F30 | Test (i) passes for both policies in all three cases (75%) | **Hit** | 6 of 6 cases |
| F31 | In (iii) the exact-4.375 s run repeats the nine shared post-switch groups and attaches the 24-site lateral group tenth (70%) | **Miss** | union completed by post-switch group 11, not exactly the union; 0 unexcused of 9,108 pairs; literally, nine groups equal and the tenth is `axial12` |
| F32 | In G3 accelerated and plain fields agree within 1e-6 of `sigmaInfinity` at every matched tick (85%) | **Hit** | 5.29980104073402e-10 against 3.375e-9, all 157 updates |
| F33 | With the completion on, all three retained failure checkpoints complete the failing relaxation and the next cycle, every check passing (85%) | **Hit** | 3 of 3 |
| F37 | G3's wall ratio lies in 3 to 10 (70%) | **Hit** | 6.464029465563995 |
| F38 | In (iii) the c00625 row matches its matched run's order, apart from ties (75%) | **Miss** | 12 cells (`axial12`) not attached by the archive through cycle 952 |

Both F31's basis and F38's cite the two finer rows attaching `lateral24` tenth. The event runs
attach `axial12` tenth at every cutoff.

## Commands and costs

**Where and at which commit.** Everything after the inputs step ran in the recorded temporary
detached worktree `.claude/worktrees/phase10-detached-runs` (plan, Plan changes, 2026-12-01), which
had run V4 at `f6842e5` first. Stage 1 ran at `f6842e5` (tree
`5d6d2e02ea57f100a3be91e868ec365c73a97b9a`), whose WP3 code equals `8aa9d7a`'s; stages 2 to 6 ran
at `3759550` (tree `ad45b2c09eeb518debd0d0613cebc4c2e08cb575`), which wrote all 57 run records.
Every stage log ([`logs/stage1.log`](logs/stage1.log) to [`stage6.log`](logs/stage6.log)) records
HEAD, `clean-lines 0`, a zero-line WP3 code diff and 4 node processes at the stage's start and end.
The run records carry no commit or clean field (each `run` block holds the command, Node v24.13.1,
V8 13.6.233.17-node.40, times, wall seconds and node counts), so commit and clean rest on the stage
logs. Stage 1 checked the copied inputs receipt's SHA-256 against the registered `f3be3860…`.

**Inputs** ran earlier, at `02f1cf1` in the task worktree, from the restored
`hil-front-forecast@2026-11-26` and `hil-exploration@2026-11-18` with GNU tar 1.35, and passed
([`receipts/inputs/inputs.json`](receipts/inputs/inputs.json), 21,076 bytes, sha256
`f3be38607945644ed5d35543d610f5fe41e53a5a4453b9f7adb344ad3d9bb3a8`). It fixed S, U₁ and U₂ at
218, 234, 240 (c025), 434, 478, 481 (c0125) and 868, 951, 953 (c00625), each switch at its
registered time and each `spec.json` row equal to its restatement; the c00625 batch check passed;
the three ex18 checkpoints match the diagnosis's bytes, SHA-256 and manifest SHA-256. Its receipt
records the command with the arguments joined by spaces; as registered (item 10):

```text
node verification/oracle-modes/main.ts inputs --fw26 out/restores/hil-front-forecast-2026-11-26 --ex18 out/restores/hil-exploration-2026-11-18 --tar "C:/Program Files/Git/usr/bin/tar.exe" --out out/phase10-oracle-modes/inputs
```

**The evidence runs**, as the stage logs and roster summaries record them:

```text
# stage 1, f6842e5, 20:10:25Z to 21:11:41Z
node verification/oracle-modes/main.ts mutant step-x1p1 --out out/phase10-oracle-modes/mutants
node verification/oracle-modes/main.ts mutant far-field-off --out out/phase10-oracle-modes/mutants
node verification/oracle-modes/main.ts mutant stop-1e-6 --out out/phase10-oracle-modes/mutants
node verification/oracle-modes/run-roster.ts --set iv --inputs out/phase10-oracle-modes/inputs --out out/phase10-oracle-modes/runs --concurrency 6
node verification/known-answer/run-roster.ts --out out/phase10-oracle-modes/k-zero-crossing --concurrency 8 --zero-crossing complete
node verification/known-answer/main.ts table --in out/phase10-oracle-modes/k-zero-crossing --references evidence/phase10-known-answer-v1/rows --out out/phase10-oracle-modes/k-zero-crossing/table.json
# stage 2, 3759550, 21:11:56Z to 21:35:18Z
node verification/oracle-modes/run-roster.ts --set iv --inputs out/phase10-oracle-modes/inputs --out out/phase10-oracle-modes/runs --concurrency 6
npm.cmd test
# stage 3, 3759550, 21:36:02Z to 21:41:21Z
node verification/oracle-modes/run-roster.ts --set ii --inputs out/phase10-oracle-modes/inputs --out out/phase10-oracle-modes/runs --concurrency 6
node verification/oracle-modes/main.ts cost i-v6-m15-event --groups 2 --out out/phase10-oracle-modes/cost
node verification/oracle-modes/main.ts cost i-v6-m15-c0p0125 --groups 2 --out out/phase10-oracle-modes/cost
# stage 4, 3759550, 22:55:41Z to 23:19:20Z
node verification/oracle-modes/run-roster.ts --set i --n 10 --out out/phase10-oracle-modes/runs --concurrency 12
# stage 5, 3759550, 23:19:41Z to 23:37:55Z
node verification/oracle-modes/main.ts check-construction --inputs out/phase10-oracle-modes/inputs --out out/phase10-oracle-modes/check
node verification/oracle-modes/main.ts cost iii-4p375 --groups 3 --out out/phase10-oracle-modes/cost
node verification/oracle-modes/run-roster.ts --set iii --inputs out/phase10-oracle-modes/inputs --out out/phase10-oracle-modes/runs --concurrency 4 --wall-cap-hours 12
# stage 6, 3759550, 23:38:15Z to 23:43:40Z
node verification/oracle-modes/run-roster.ts --set mutations --inputs out/phase10-oracle-modes/inputs --out out/phase10-oracle-modes/runs --concurrency 8
node verification/oracle-modes/main.ts table --runs out/phase10-oracle-modes/runs --inputs out/phase10-oracle-modes/inputs --k-table out/phase10-oracle-modes/k-zero-crossing --out out/phase10-oracle-modes/table.json
```

The first stage-1 roster line is the superseded (iv) attempt, which exited 1; stages 2, 4 and 5
log their roster lines without the command, which their roster summaries in
[`receipts/runs/logs/`](receipts/runs/logs) record as above, and `npm.cmd test` is the receipt's
`command`. Each roster ran each run as its own process with the command in its record
(`runs-summary.json`, `command`): `node verification/oracle-modes/main.ts run <id> --out
out/phase10-oracle-modes/runs`, with `--n 10` on the six (i) event runs, `--inputs
out/phase10-oracle-modes/inputs` on (ii), (iii) and (iv), `--wall-cap-hours 12` on (iii) and
`--mutation <name>` on the mutated runs. The known-answer roster ran each of the 34 rows as `node
verification/known-answer/main.ts lattice <id> --out out/phase10-oracle-modes/k-zero-crossing
--zero-crossing complete` (each row's `run.command`). The order is item 10 step 3's, with
futureCheck 4's second suite run after the (iv) rerun (Plan changes). Every `.exit` file in
[`logs/`](logs) reads 0; the superseded attempt's roster exit, 1, is in its own folder. Between
stages 3 and 4, from 21:41:21Z to 22:55:41Z, WP3 ran nothing while V5's rows and suite ran in the
task worktree.

**Costs and concurrency.** Wall times are the records' and roster summaries'; the summed wall of
single-threaded processes is the core time.

| Set | Runs | Concurrency limit, peak | Roster wall | Summed run wall | Longest run |
|---|---|---|---|---|---|
| (iv), first attempt (superseded) | 6 | 6, 6 | 20.3 s | not summed | `iv-s16-on`, 20.3 s |
| 34-row rerun | 34 | 8, 8 | 3,654 s | 17,663.852 s (4.907 h) | `k1-ball24-a0p01-k4`, 3,654.101 s |
| (iv) | 6 | 6, 6 | 26.3 s | 72.803 s | `iv-s12-on`, 25.898 s |
| (ii) | 6 | 6, 6 | 101.6 s | 234.170 s | `ii-c025-plain`, 101.247 s |
| (i) costing | 2, one after the other | 1 | | 216.487 s | `i-v6-m15-event`, 136.453 s |
| (i) | 30 | 12, 12 | 1,419.3 s | 10,782.644 s (2.995 h) | `i-v6-m15-event`, 726.698 s |
| Construction check | 1 | 1 | | 100.635 s | |
| (iii) costing | 1 | 1 | | 150.980 s | |
| (iii) | 4 | 4, 4 | 820.4 s | 3,252.243 s | `iii-c0125`, 820.046 s |
| Mutations | 11 | 8, 8 | 322.9 s | 1,734.951 s | `i-v6-m15-farfield-off`, 322.434 s |
| All | | | | 34,208.8 s, **9.50 core-hours** | |

The protocol estimated about 12 to 35 core-hours against WP3's 100 (item 9). The 34 rows took 1.046
times their committed 16,890.122 s (0.95 to 1.20 times per row). The costing step projected
`i-v6-m15-event` at 682.3 s to ten groups and `i-v6-m15-c0p0125` at 600.3 s to 1.5 T_10, both under
an hour, so N stayed 10 with no dated entry; they took 726.698 s and 239.46 s. `iii-4p375`'s first
three groups in 151.0 s projected 503.3 s to ten groups; the (iii) runs took 808.2 to 820.0 s, far
inside the 12-hour cap, which no run reached. No log records the keep-awake request item 9 names.
The two suite runs took 1,365 s and 1,373 s of wall time and are not in the sum.

**Node processes.** The harness counted the host's `node.exe` processes at each run's start and end,
other sessions' included: 6 to 18 over the 114 counts. The stage logs count 4 at every stage's
start and end: long-resident processes created 2026-11-24 to 11-26, the same four the V5 page
counts. In 113 of the 114 counts the number equals the four, the run's roster and the WP3 runs then
running; the one exception is 18 against 17 at the end of `i-v7-d15-event`, 23:01:09Z (the author's
arithmetic on `runs-summary.json` and the roster summaries). So at every other count no node
process ran beside WP3's and the four; nothing is recorded between counts, or about how busy any
other process was.

**The collection.** The 57 run records (10,104,500 bytes), their 561 stored fields (1,176,502,272
bytes) and 176 log files, 794 files and 1,186,670,194 bytes, are not in Git. With the rest of the
detached worktree's `out/phase10-oracle-modes/` output tree except the extracted inputs (declared
scratch by item 9), they form item 9's collection `phase10-oracle-modes-runs@2026-12-01`: 1,019
files, 1,188,116,660 bytes, tree SHA-256
`7ff5df132c302f901780e11fc7a7a03fc5ab8389048ffeeb4fe0983804a0bcbb`, published to the NAS and
fresh-restored by its transaction and by the catalogue CLI on 2026-12-02 UTC (2026-12-01 Pacific;
[`collection.md`](collection.md),
[the preservation plan](../../docs/plans/phase10-program-preservation-dec01.md)).
`runs-summary.json` holds each record's SHA-256 and each record its fields'. The detached worktree
still holds the originals. It may be removed only after the recovery bindings of this collection
and of `phase10-axisymmetric-runs@2026-12-01`, which holds V4's runs from the same worktree, are
committed, and its removal, a local prune of external evidence, is a separate reviewed decision
(ADR 0061; Rules 15 and 16).

## Readings recorded in the plan

These are the agent's, recorded in the plan's protocol and Plan changes before the runs they bear
on; the maker may overrule any. None changes a verdict of this table:

- **R-iv4 and R-iv5.** "Existing suites ... stay bit-identical" with the option on reads as every
  existing test passing unmodified under exact `npm test` plus `lk-zero-crossing.test.ts` case 4's
  identity runs; "the v6 34-row table stay bit-identical" reads as every field outside each row's
  `run` block. The literal clauses cannot be met: no unmodified test file can take a non-default
  option, and run blocks hold times no rerun reproduces.
- **"Each under an hour" for (i)** reads as each run, and each case's event run plus its longest
  default. It holds on any reading: the longest run took 726.7 s, the longest such pair 1,418.4 s
  (v6 `m15`), and the five runs of the costliest case 2,559.2 s together (the author's arithmetic).
- **The window of (ii),** cycles S + 1 to U₂ + 1, read so that it holds the relaxation after each
  of the two batches.
- **The `stop-1e-6` definition,** which drops the divergence test in the accelerated arm because at
  (ii)'s tolerances a looser residual stop alone could not bite.
- **F31's marking reading,** with hole-filled cells moved to the batch that made them eligible and
  ties within one archived default step excused. The mapping is empty here, and F31 misses by the
  literal reading too.
- **The refusal of an explicit `cflFill` in the event mode.** No run sets one.
- **"No version-2 final snapshot is written under them"** is kept by callers, checked by the route
  test, since the solver has no seam for it.
- **"Default bytes"** reads as the same numerical statements in the same order; the default path
  also evaluates the mode guards and writes two private record fields. An explicit `null` mode
  reads as absent.
- **`testIV.passed` covers futureCheck 3 and the 34-row rerun;** futureChecks 1, 2 and 4 come from
  the suite receipts.
- **The ex18 restored controls** compare `sigmaInfinity` at the 14 decimal places the roster's own
  `sigmaInfinityMethod` states (the fix of `3759550`); compared bit for bit, the `s12` and `s6`
  replays are refused, as in the first attempt.
- **Readings for failures that did not occur:** a not-evaluated (i) case counts as failing in a
  mutation's substitution; `stop-1e-6` may be labelled detected while a plain window is incomplete;
  a (iii) run ended by the wall cap reads not matched; F31 and F38 close as not tested if (iii)
  cannot start.
- **Two harness readings:** case 8 of `lk-event-stepping.test.ts` runs M1, because its cutoff needs
  decision 0058's width option; `verification/known-answer/run-roster.ts` was restructured beyond
  the one flag, its default plan pinned by `known-answer-zero-crossing.test.ts`.

## Limits

- **Scope.** (i) runs one seed, one 64³ domain (Phase 2b used 96³), `sigmaInfinity` 0.002 and
  CAK_A1 at two temperatures, to N = 10 groups; (ii) and (iii) one fw26 configuration; (iv) three
  checkpoints. Every number holds for these runs only; the speed-up does not transfer beyond (ii)'s
  three rows (Rule 11).
- **(i) at -15 C** passes on one-step lags at both ends of the fill-CFL ladder; its intermediate
  halvings are not monotone, and the default's lag there follows whether the accumulated fill
  reaches one, which these runs do not trace cell by cell.
- **(ii)'s timing** comes from six processes sharing the host, the accelerated arms ending first;
  contention more likely lowered G3's ratio than raised it, by an amount no run measures. The
  extrapolation time comes from `performance.now()` and feeds only the load check.
- **(iii)'s window** ends one update after each archive's tenth batch, so it reads alike an
  `axial12` that the archive attaches two updates later (c00625) and one it attaches seven updates
  later (c0125, cycle 485, read from the archive outside the window). Its order rule reads the run's
  groups only through the tenth post-switch group, which leave out `lateral24`, so no window would
  show the reversal as an order violation. The stepping difference is measured, not explained. The
  matched cutoffs separate the late switch only.
- **(iv)'s completion** acted only in non-final sweeps of the three failing relaxations; its
  coefficient-1 branch at `2·Number.MIN_VALUE` is shown by unit cases, not by a replay's cached
  pair. The 34-row rerun runs under test hooks and checks plumbing only.
- **Retention.** The run records and fields are not in Git: they rest on the NAS collection,
  checked by two fresh restores, and on the detached worktree's originals (above).
- **Floating point.** Bitwise statements hold for this float64 Node/V8 build only.

## Verification

Exact `npm.cmd test` ran twice, each in the recorded detached worktree with its own `npm.cmd ci`
and the tree clean before and after with HEAD unchanged ([receipt](verification.json)):

- **At `8aa9d7a`** (tree `53a7b43e27cb2287f33f32cfd5575b414b85115b`), the stable implementation
  after the author's check and its harness fixes: exit 0 from 18:41:47Z to 19:04:32Z, Rule 7 lint
  clean on 4,292 files, both typechecks, 282 of 282 test files with 3,636 tests passed and 23
  skipped ([log](npm-test-8aa9d7a.log), sha256
  `bd483a5cbed83412d88e50d2bc8302806c604e63d45adffda5f791594680083b`, 159,738 bytes).
- **At `3759550`** (tree `ad45b2c09eeb518debd0d0613cebc4c2e08cb575`), after the (iv)
  restored-control fix and the (iv) rerun, in stage 2: exit 0 from 21:12:24Z to 21:35:17Z, Rule 7
  lint clean on 4,338 files, 283 of 283 test files with 3,700 tests passed and 23 skipped
  ([log](npm-test-3759550.log), sha256
  `75ff26bfa1a84274c2d9929f89d481dcf850f6a178ad876199696cc8feeaf7d9`, 162,929 bytes).

In both, `lk-oracle-modes.test.ts` (53 tests), `lk-oracle-modes-suites.test.ts` (71),
`lk-event-stepping.test.ts` (20), `lk-zero-crossing.test.ts` (14),
`known-answer-zero-crossing.test.ts` (6), `oracle-modes-route.test.ts` (3),
`phase10-c0v-moving-static-reference.test.ts` (10) and `lk-solver.test.ts` (41) passed, with
`oracle-modes-harness.test.ts` at 62 and then 67 tests. These are futureCheck 4 and the record's
"every existing test unmodified under exact `npm test`"; they are not a scientific gate result. The
copies in this folder were checked against their sources by SHA-256 and length when assembled.
Rerun by the author from the detached worktree's records into an empty scratch folder,
`scripts/summarize.mjs` wrote `runs-summary.json` and `attachment-times.json` byte for byte as
committed, and that worktree stayed clean. This page changes no code.

## Review

One non-author review, item 10 step 4's (Rule 14B's one engagement and operating rule 6's review
for G3), on Claude Sonnet 5.5 (`claude-sonnet-5-5`), a subagent started by the workflow script,
found no blocker ([`review.md`](review.md)). The author is Claude Opus 5.5; Claude Sonnet 5.5
instances also ran the protocol's cost map and its rules and facts challenges and the code's
conformance and fix checks, so the review shares a model with those earlier reads, not with the
author. It shared no context with the implementation, the harness, the runs or the table and did
not see the author's session, but it received the author's hand-off note and the draft of this page
with its task, so the four points the author had flagged were known to it. It read the detached
worktree at `3759550`, clean when it looked, and this folder, and wrote only `review.md` here, its
scratch scripts kept outside the repository.

With its own scripts, from the stored records and fields rather than from `table.json` or
`compare.ts`, it recomputed G3 and (ii) on all three rows (both ratios, the per-row ratios, the 157
field differences, the load check and the per-relaxation statistics); (ii)'s reproduction against
the archived lines, 0 differing cycles in 23, 48 and 86; (i)'s D at all four fill-CFLs, fourfold
ratio and order rule for v6 `d5`, v7 `d15` and v6 `m15`, and v6 `d15`'s per-group lags, layer
splits and fill increments; (iii)'s 216 cells, missing cells, order pairs and group times and F31's
mapping for the three matched runs; (iv)'s six records, the first attempt's `s16` records and the
34 rerun rows against the committed rows; the mutations' acting values and detections; the seven
forecast marks; and the provenance: the 57 record SHA-256s, the inputs digest, both suite logs, the
stage logs and windows, `solver-cpu/src`, `core/src` and `verification/known-answer/` identical at
`f6842e5` and `3759550`, every exit file, the superseded copies, the cost sum and Rule 7 lint. It
read, without running, the accelerator, `relaxField`, the event update, the zero-crossing branch
and the harness's comparisons, and found no defect that could move a WP3 number. Every number it
recomputed agreed with the table and this page.

Its four should-fix findings were each rechecked against the records. S1, that R-iii2's order
rule cannot see the reversal at all, since it reads the run's groups only through the tenth
post-switch group and `lateral24` is the eleventh (none of its 24 cells is among the 216), is
applied in the K5 paragraph, Test (iii) and Limits. S2 concerns the plan's Open question and Plan
changes entry, not this page, which already said the c00625 reversal would not be excused; this
page now states it for both finer rows, 3.3 and 7.6 default steps, with c0125's `axial12` at
archive cycle 485, the measured statement those plan entries are to carry. S3, that at -15 C test
(i) passes on one-step lags at both ends, is applied in the Result row and the K5 paragraph. S4,
that contention more likely lowered G3's ratio than raised it, by an unmeasured amount, is applied
in the G3 paragraph, the timing and load-check bullets and Limits; the solo rerun of one row that
the review names as a way to measure it is outside the registered protocol and was not run. Of the
notes, N3 is applied: G3, dated 2026-12-18, is reported early (opening paragraph and G3
paragraph). N5 is applied here: `collection.md` already records the published collection, and the
collection paragraph and the Retention limit, which still said "not yet on the NAS", now state the
verified publication. N4, pinning this folder's untracked files in `evidence/MANIFEST.json`, is a
step of their commit. N1, N2 and N6 need no change: the page already says that commit and clean
rest on the stage logs and reports `stop-1e-6`'s 3 of 86 on c00625, and the review found no
physical or causal claim about ice growth and no "validated" or habit claim. No finding needs a
code change or a rerun.

It did not re-run `npm test` or read the unit tests beyond the suite logs' summary lines and
per-file counts; re-run any solve or check bitwise reproduction on another engine; recompute the
monopole clause's field differences (9.74e-11 and 1.10e-10, and 5.80e-6 and 6.52e-6 under
`far-field-off`), the secant B values or the 13th-topology selection; check (i)'s v7 `d5` and v7
`m15` cases, v6 `d15` beyond the parts `review.md` lists, the `m15` per-layer far-field lags or the
node counts beyond their range of 6 to 18; check the costing projections, the 12-hour cap or the
choice of N = 10, or the 34-row rerun's own table; read the `challenge/` and `author-check/`
folders, decision 0065's text or the charter, or of the plan more than the protocol, its readings,
item 10 and the edits for G3, the forecast marks, WP8 and the Open questions; or assess non-node
host load, which nothing records, or the NAS preservation. With no blocker, no second review
follows (Rule 14B).

# WP7 lead 1: the central-filling campaign's blocks A and B against their predictions

Phase 10 two-month program, WP7, read 2026-12-06 under the maker's standing direction.
**Development evidence about one implementation** (`aggregate-hv-g1h1-v6`) on 0.35 µm cells (N64,
seed 2/1): a comparison within the model, not physical causality, continuum convergence, domain
independence or a validation claim; Phase 7 stays on hold. Unless another file is named beside it,
every number is copied from [`table.json`](table.json), which [`score.mjs`](score.mjs) computed from
the 18 cavity-analyzer outputs and WP0's campaign readout whose bytes and SHA-256 it records. The
protocol is the [WP7 lead 1
protocol](../../docs/plans/phase10-two-month-program-nov30.md#wp7-lead-1-protocol-central-filling-blocks-a-and-b-registered-2026-12-06-before-any-block-a-or-b-result-is-read),
committed at `f9e492e` before any block A or B result was read; `score.mjs` was committed at
`c18f1aa` before it read any output. The protocol is not blind to the November 12 triage of these
rows, which it quotes under "Known before the read". The non-author recomputation is in
[`verification.json`](verification.json).

## Result

**Block A's prediction is missed** (protocol item 5). The owning plan's prediction, verbatim
([central-filling plan](../../docs/plans/hil-central-filling-nov11.md), lines 67-71): "Primary
prediction: some width4 preparation cutoffs before central filling will leave an opening that
advances after enhancement ends, whereas later cutoffs allow the center to fill. [...] A width4
opening would strengthen the timing account; its absence despite an unfilled center would show
central occupancy alone is insufficient." At both temperatures the width-4 center is unfilled at
the switch for the 2 and 2.25 s cutoffs (0 of 14 sites attached) and filled from 2.5 s on (14 of
14). Each of those four unfilled-center width-4 rows had 2 original intervals, and all of them
closed with no tip advance (largest n 0). No row of the 36 reads "advancing".

**Block B's prediction is met**: all 12 CFL pairs share their class, 8 "closed" and 4 "absent at
the cutoff". Halving the CFL moved the switch by -0.04007482860457445 to +0.006915941365881917 s
and changed no pair's region count at the switch.

F80, A missed (85%), is a **hit**; F81, B met (45%), is a **hit**.

## Block A

n is the number of planes by which a side's tip advanced after the switch while an original
interval (open at the switch) stayed open; "advancing" needs n ≥ 2 (protocol item 3).
F_fill is the region's mean fill with attached cells counting 1, from the readout's decoded state.

### -4.5 C

| Cutoff (s) | Width | Switch: cycle, age (s) | Region attached | F_fill | Original intervals | Largest n | Class |
|---|---|---|---|---|---|---|---|
| 2 | 4 | 46, 2.0066832652628843 | 0 of 14 | 0.8029059194768374 | 2 | 0 | closed |
| 2.25 | 4 | 52, 2.2756862856324154 | 0 of 14 | 0.8587365551506753 | 2 | 0 | closed |
| 2.5 | 4 | 57, 2.500416126058739 | 14 of 14 | 1 | 0 | none | absent at the cutoff |
| 2.75 | 4 | 63, 2.7710735860733045 | 14 of 14 | 1 | 0 | none | absent at the cutoff |
| 3 | 4 | 69, 3.0417119603868943 | 14 of 14 | 1 | 0 | none | absent at the cutoff |
| 4 | 4 | 97, 4.024584702564979 | 14 of 14 | 1 | 2 | 0 | closed |
| 2 | 3 | 50, 2.025744191905915 | 0 of 14 | 0.24770823871645017 | 2 | 0 | closed |
| 2.25 | 3 | 56, 2.294747206997644 | 0 of 14 | 0.3035388740691623 | 2 | 0 | closed |
| 2.5 | 3 | 61, 2.5189163862378123 | 0 of 14 | 0.3500644035296142 | 2 | 0 | closed |
| 2.75 | 3 | 67, 2.7879194013228843 | 0 of 14 | 0.40589503888200923 | 2 | 0 | closed |
| 3 | 3 | 72, 3.0120885805581357 | 0 of 14 | 0.45242056834223254 | 2 | 1 | closed |
| 4 | 3 | 101, 4.013214020291431 | 0 of 14 | 0.5767314040116523 | 4 | 0 | closed |

### -5 C

| Cutoff (s) | Width | Switch: cycle, age (s) | Region attached | F_fill | Original intervals | Largest n | Class |
|---|---|---|---|---|---|---|---|
| 2 | 4 | 48, 2.011579394996069 | 0 of 14 | 0.8293541207783595 | 2 | 0 | closed |
| 2.25 | 4 | 54, 2.269823265921394 | 0 of 14 | 0.8885923011123757 | 2 | 0 | closed |
| 2.5 | 4 | 60, 2.529110014377978 | 14 of 14 | 1 | 0 | none | absent at the cutoff |
| 2.75 | 4 | 66, 2.7882444579408547 | 14 of 14 | 1 | 0 | none | absent at the cutoff |
| 3 | 4 | 71, 3.0041898275968046 | 14 of 14 | 1 | 0 | none | absent at the cutoff |
| 4 | 4 | 102, 4.027595365950434 | 14 of 14 | 1 | 2 | 0 | closed |
| 2 | 3 | 52, 2.034556146752752 | 0 of 14 | 0.29030088329631815 | 2 | 0 | closed |
| 2.25 | 3 | 58, 2.2928000176586347 | 0 of 14 | 0.3495390636289581 | 2 | 0 | closed |
| 2.5 | 3 | 63, 2.5080032434048785 | 0 of 14 | 0.39890421390555275 | 2 | 0 | closed |
| 2.75 | 3 | 69, 2.7662471142903042 | 0 of 14 | 0.4581423942367658 | 2 | 0 | closed |
| 3 | 3 | 75, 3.024490985165111 | 0 of 14 | 0.5173805745672417 | 2 | 1 | closed |
| 4 | 3 | 106, 4.016349819321067 | 0 of 14 | 0.6230124018682978 | 4 | 1 | closed |

## Block B

| Temperature, width, cutoff | CFL .025: switch cycle, age (s) | CFL .0125: switch cycle, age (s) | Age difference (s) | Region attached | Classes | Reading |
|---|---|---|---|---|---|---|
| -4.5 C, w3, 2.25 s | 56, 2.294747206997644 | 110, 2.2546723783930696 | -0.04007482860457445 | 0 and 0 | closed; closed | same class |
| -4.5 C, w3, 2.5 s | 61, 2.5189163862378123 | 121, 2.50125847554987 | -0.017657910687942202 | 0 and 0 | closed; closed | same class |
| -4.5 C, w3, 2.75 s | 67, 2.7879194013228843 | 133, 2.7702614906260328 | -0.01765791069685152 | 0 and 0 | closed; closed | same class |
| -4.5 C, w4, 2.25 s | 52, 2.2756862856324154 | 103, 2.2601835541821176 | -0.015502731450297791 | 0 and 0 | closed; closed | same class |
| -4.5 C, w4, 2.5 s | 57, 2.500416126058739 | 114, 2.507332067424621 | 0.006915941365881917 | 14 and 14 | absent at the cutoff; absent at the cutoff | same class |
| -4.5 C, w4, 2.75 s | 63, 2.7710735860733045 | 125, 2.755417261113514 | -0.015656324959790524 | 14 and 14 | absent at the cutoff; absent at the cutoff | same class |
| -5 C, w3, 2.25 s | 58, 2.2928000176586347 | 114, 2.2540744271829696 | -0.03872559047566515 | 0 and 0 | closed; closed | same class |
| -5 C, w3, 2.5 s | 63, 2.5080032434048785 | 126, 2.5123182980459373 | 0.0043150546410588575 | 0 and 0 | closed; closed | same class |
| -5 C, w3, 2.75 s | 69, 2.7662471142903042 | 138, 2.770562168889806 | 0.004315054599501877 | 0 and 0 | closed; closed | same class |
| -5 C, w4, 2.25 s | 54, 2.269823265921394 | 107, 2.2546220109823105 | -0.01520125493908342 | 0 and 0 | closed; closed | same class |
| -5 C, w4, 2.5 s | 60, 2.529110014377978 | 119, 2.5138326069903716 | -0.015277407387606523 | 14 and 14 | absent at the cutoff; absent at the cutoff | same class |
| -5 C, w4, 2.75 s | 66, 2.7882444579408547 | 130, 2.7513725136188594 | -0.036871944321995365 | 14 and 14 | absent at the cutoff; absent at the cutoff | same class |

The switch is the first completed state at or after the cutoff; each row's bracket (the last
update starting before the cutoff and the first starting at or after it) is under `blockB.pairs`
in `table.json`. The age difference is measured, not an exact-time boundary.

## What the rows show (reported, not deciding)

- *Classes.* 26 rows read "closed" and 10 "absent at the cutoff"; none reads "advancing" or
  "survives". Every row whose center was unfilled at the switch reads "closed": all 12 width-3 A
  rows, the four width-4 A rows at 2 and 2.25 s, and 8 B rows. Of the 12 filled-center rows, the
  10 width-4 rows at 2.5 to 3 s (A and B) read "absent at the cutoff" and the two width-4 rows at
  4 s read "closed".
- *Tip advance.* The 36 rows hold 56 original intervals. The largest n is 1, in three width-3 rows
  (`cf11-hil-a-t4p5-w3-s3`, `cf11-hil-a-t5-w3-s3` and `cf11-hil-a-t5-w3-s4`); every other original
  interval has n 0. All 412 new post-switch intervals have n 0. Four of them are open at the stop
  with depth 0, at offsets ±7 in the two -4.5 C width-3 rows at 2.5 s (A and B).
- *Depth.* D is 0 at 9.8 µm in all 36 rows: each reached the exact 9.8 µm target and stopped at
  `size-target`. D is also 0 at every quarter sample of the six cohorts. After the switch the
  deepest original interval reached 0.35 µm below the axial envelope.
- *Local fill.* At the 2 and 2.25 s switches the width-4 region holds F_fill 0.8029059194768374 to
  0.8885923011123757 with no site attached, and the width-3 region 0.24770823871645017 to
  0.3495390636289581.
- *Common ages.* T_A is 73.11121692714747 s at -4.5 C and 74.46926615273286 s at -5 C. T_B is
  72.87928313038074 and 72.70115392803262 s at -4.5 C (width 3 and 4), and 74.42166732650686 and
  74.34845407959664 s at -5 C. Terminal ages run from 72.70115392803262 to 77.71748513748722 s.
- *Width-3 against width-4 windows*, from each row's switch to the pair's T_pair (occupancy count,
  not mass). Axial span is the lattice k span; lateral is the i span, a lattice coordinate, not a
  Cartesian projection.

| Temperature, cutoff | T_pair (s) | Added axial k cells, w3 / w4 | Added lateral i cells, w3 / w4 | Added attached sites, w3 / w4 | D at T_pair (µm), w3 / w4 |
|---|---|---|---|---|---|
| -4.5 C, 2 s | 73.11121692714747 | 10 / 10 | 22 / 24 | 7068 / 7092 | 0 / 0 |
| -4.5 C, 2.25 s | 73.33609643281629 | 10 / 10 | 22 / 24 | 7068 / 7092 | 0 / 0 |
| -4.5 C, 2.5 s | 73.6749229135414 | 12 / 12 | 22 / 24 | 7620 / 7162 | 0 / 0 |
| -4.5 C, 2.75 s | 75.00097906044122 | 12 / 12 | 22 / 24 | 8162 / 8172 | 0 / 0 |
| -4.5 C, 3 s | 74.92528922353165 | 12 / 12 | 24 / 22 | 8186 / 8148 | 0 / 0 |
| -4.5 C, 4 s | 76.92909865671278 | 10 / 10 | 22 / 20 | 8150 / 8112 | 0 / 0 |
| -5 C, 2 s | 74.46926615273286 | 12 / 12 | 22 / 24 | 8162 / 8186 | 0 / 0 |
| -5 C, 2.25 s | 74.89066500892164 | 12 / 12 | 22 / 24 | 8162 / 8186 | 0 / 0 |
| -5 C, 2.5 s | 75.29065013037199 | 12 / 12 | 24 / 22 | 8186 / 8148 | 0 / 0 |
| -5 C, 2.75 s | 75.30241494993484 | 12 / 12 | 24 / 22 | 8186 / 8148 | 0 / 0 |
| -5 C, 3 s | 75.34774673350604 | 14 / 14 | 22 / 24 | 8438 / 8232 | 0 / 0 |
| -5 C, 4 s | 77.49374968537998 | 12 / 12 | 22 / 20 | 9220 / 9206 | 0 / 0 |

  The added axial span is equal within every pair; the lateral and attached-count additions differ
  in both directions.

## The November 12 triage

The registered read agrees with the triage summarized in the [adventures
plan](../../docs/plans/hil-adventures-nov12.md) (lines 15-21): no opening advanced more than one
coarse cell. Check 5 passes in all 36 rows: switch tick, switch age and region count are equal. Of
the nine other fields compared, six are equal in every row: the largest tip advance while open, the
largest post-switch advance of the original intervals, the largest open depth, the latest loss of
an original interval, the terminal axial span and the terminal enclosed planes. F_fill and the
waist in planes differ only by rounding, at most 2.220446049250313e-16 and 1.7763568394002505e-15.
The scorer compared the triage's `terminalOccupancy` with the terminal region count, which is not
its quantity; recomputed from `table.json` for this page, it equals the terminal attached count in
36 of 36 rows. The triage's summary stands as written, and no correction is owed (protocol item
6).

## What follows (protocol item 6)

- **Lead 1** ([portfolio review](../../docs/reviews/phase10-portfolio-review-g6.md)). A's verdict
  becomes lead 1's timing check at the switch. In the governing text's words, it is the "absence
  despite an unfilled center" that "would show central occupancy alone is insufficient", here on
  0.35 µm cells at the 2 and 2.25 s cutoffs. B's verdict becomes its timestep check at the 2.25 to
  2.75 s cutoffs, and it is met. A missed A and a met B leave lead 1's narrowing and the
  recommendation (leads 2 to 4) unchanged. Both replace the review's Pending entry on blocks A and
  B.
- **The owning plan** records the 36 classes and both verdicts in a dated section, ticks its step
  and answers the timestep half of its Open question.
- Nothing is launched, and lead 1's named comparison (W4, early-only against broad) is not
  retested.

## Checks

All 137 checks of protocol item 4 pass (`table.json`, key `checks`):
- 4 input checks: 720 analyzer sources equal their owner-manifest entries; the readout equals
  WP0's pin; the manifest and the triage equal their registered digests; and every analyzer output
  was written at `f9e492e` in a clean worktree.
- 37 two-path checks: one per row (switch cycle and age, region count over 14 `centralCells` and
  the terminal against the readout), and one that every row's quantities are the same in all 72
  row-calls that hold it.
- 54 matching checks: each of the 18 calls holds its rows as one group, with `differingFields`
  `[]` for A and `["cflFill"]` for B; and each of the 36 rows' operands matches its id.
- 1 check that all 468 tip advances are whole planes.
- 5 negative controls, all executed. Injecting n = 2 into one unfilled-center width-4 row turned A
  to met. The same injection into `cf11-hil-a-t4p5-w4-s2p5` (filled center) and into
  `cf11-hil-a-t4p5-w3-s2` left A missed. Changing `cf11-hil-b-t4p5-w3-s2p25` to "advancing" made
  its pair disagree and B missed. A row paired with itself read "same class".
- 36 triage identity checks (check 5).

Exact `npm.cmd test` at the results commit `21c1347`, which pins this folder (item 8), passed:
287 of 287 test files, 3,871 tests passed and 23 skipped, Rule 7 clean on 5,231 files, the tree clean
before and after and HEAD unchanged ([`npm-test-21c1347.log`](npm-test-21c1347.log); receipt in
[`verification.json`](verification.json), `fullChecks`).

## Review

One non-author recomputation (Sonnet 5.5, a fresh workflow subagent given the protocol's location,
the raw input paths and the order of work, not this conversation) is recorded in
[`verification.json`](verification.json), with its own script and results in [`review/`](review).
It wrote and ran [`review/recompute.mjs`](review/recompute.mjs) from the 18 analyzer outputs, the
readout and the triage before it first opened `table.json`; its transcript and the files'
modification times support that order but do not prove it. From those inputs alone it rederived
all 36 rows' switch, region count, the readout's switch state, each original interval's n, the
class, both verdicts, the B readings and the triage's switch identity, and it read each call's
common age and differing fields as the analyzer reports them.
Its [`review/compare.mjs`](review/compare.mjs) compared 1,124 values with `table.json` by exact
equality and found no difference. Its provenance checks (a) to (e) pass: every analyzer output
was written at `f9e492e` in a clean worktree, after that commit; `table.json` was written at
`c18f1aa`, after that commit; `f9e492e` is an ancestor of `c18f1aa`; and all 19 receipts exit 0.
It found no blocker in `score.mjs`, and noted two differences from the protocol text that change
nothing here: a scored row also needs a 9.8 µm size selection, and the terminal label is compared
by tick, with the terminal age compared through the readout's reconstruction. It did not recompute
the reported, not deciding values (depths, waists, spans, local fill, new intervals and the
triage's other fields), re-execute check 1's digests or the negative controls, or examine the
analyzer and readout code themselves.

## Limits

- *Not blind.* The triage's summary was known, and "advances" took its boundary, n ≥ 2. Under the
  other reading in view, n ≥ 1, both verdicts are unchanged: the only rows with n 1 are width-3 A
  rows at 3 and 4 s, which enter neither verdict.
- *Within the model.* One implementation (v6), 0.35 µm cells, one seed, fraction .075, two
  temperatures. The governing text's caution holds: "This still does not isolate geometry from
  partial fill/vapor/lag, which evolve together."
- *The opening witness.* The analyzer's straight axial opening "is a sufficient opening witness,
  not a complete 3D closure test" (its definitions).
- *The timestep check* is one halving at three cutoffs; a pair's switch ages differ by up to
  0.04007482860457445 s.
- *Cutoffs.* Block A ends at 4 s. The adventures' later cutoffs, where width-3 openings persist
  from 4.5 s, are outside this read.

## Runs

From this worktree at `f9e492e`, with outputs under `out/phase10-lead1-blocks-ab/`:
- `node evidence/phase10-lead1-blocks-ab-v1/launch-calls.mjs <repoRoot>` ran the 18 calls in
  parallel, each as `node evidence/phase10-wp0-fine-endpoints-v1/run-with-receipt.mjs
  out/phase10-lead1-blocks-ab/logs <name> -- node runner/src/post-phase10-cavity-analysis.ts rows
  out/phase10-lead1-blocks-ab/analysis/<name>.json <row directories>`. They ran from
  2026-12-07T01:56:28.816Z to 01:56:30.478Z, 0.653 to 1.61 s each, and all exited 0 with empty
  stderr. The row directories are this worktree's restore of `hil-central-filling@2026-11-11`.
- At `c18f1aa`, `score.mjs` ran through the same receipt runner as `score`, with `--repo .`,
  `--readout out/restores/hil-central-filling-2026-11-11/phase10-wp0-closeout/readout/campaign-readout.json`,
  `--analysis-dir out/phase10-lead1-blocks-ab/analysis`,
  `--manifest docs/nas-assets/manifests/hil-central-filling/2026-11-11.json`,
  `--triage evidence/hil-adventures-2026-11-12/central-filling-triage.json`,
  `--wp0-table evidence/phase10-wp0-fine-endpoints-v1/table.json` and
  `--out out/phase10-lead1-blocks-ab/score/table.json`. It exited 0 in 0.219 s, and its output
  is [`table.json`](table.json), byte for byte.
- Every receipt, log and the call list are in [`runs/`](runs).

## Preservation

The 18 analyzer outputs (16,348,784 bytes) are bulk and untracked under
`out/phase10-lead1-blocks-ab/analysis/`. `table.json` records each one's bytes and SHA-256 under
`inputs`. With the run's scores and logs they are on the NAS in `phase10-closeout-runs@2026-12-06`
(external evidence, decision 0061), under `phase10-lead1-blocks-ab/`, published, fresh-restored
and verified in full on 2026-12-06 Pacific; `prepare` refused unless all 18 were present with the
bytes and SHA-256 the table records
([preservation plan](../../docs/plans/phase10-program-preservation-dec01.md), section F).
The rows themselves are in `hil-central-filling@2026-11-11`.

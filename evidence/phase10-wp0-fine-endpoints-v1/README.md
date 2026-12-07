# WP0: the central-filling campaign's four fine endpoints against block C's prediction

Phase 10 two-month program, work package WP0, read 2026-12-06 after the maker handed the closeout
to the program with "Hand it over". **Development evidence about one implementation**
(`aggregate-hv-g1h1-v6`): a representation check of the 5 s width contrast on 0.175 µm cells, not
continuum convergence, domain independence or a validation claim; Phase 7 stays on hold. Unless
another file is named beside it, every number is copied from [`table.json`](table.json), which
[`score.mjs`](score.mjs) computed from the campaign readout and the cavity analyzer's outputs whose
bytes and SHA-256 it records. The protocol is the [WP0 closeout
protocol](../../docs/plans/phase10-two-month-program-nov30.md#wp0-closeout-protocol-fine-endpoint-table-registered-2026-12-06-before-any-fine-row-result-is-read),
committed at `9510877` before any fine-row result was read. It is not blind to the November 26
interim, which it quotes under "Known before the read". The non-author recomputation is in
[`verification.json`](verification.json). Line locators refer to each file as committed with this
page.

## Result

**Block C's prediction is missed** (protocol item 5). The owning plan's prediction, verbatim
([central-filling plan](../../docs/plans/hil-central-filling-nov11.md), lines 87-88): "Prediction
is the same direction of central-filling/opening contrast; failure narrows it to
representation/seed." Each face is signed so that the coarse pair is positive, and the unrounded
float64 values decide:

| Pair | ΔF, local fill at the switch | ΔS, depth at 9.8 µm (µm) | ΔA, depth at T_common (µm) | Reading |
|---|---|---|---|---|
| Coarse W3 against W4 (N64, 0.35 µm cells, seed 2/1) | 0.3831755245618025, same | 2.0999999999999996, same | 2.0999999999999996, same | same direction |
| Fine h1: w6 against w8 (N126, 0.175 µm cells, seed 4/1) | 0, none | 0.3500000000000001, same | 0.3500000000000001, same | partial |
| Fine h3: w6 against w8 (N126, 0.175 µm cells, seed 4/3) | 0, none | 0.3500000000000001, same | 0.3500000000000001, same | partial |

ΔF = F_fill(wide) − F_fill(narrow), ΔS = D_size(narrow) − D_size(wide) and
ΔA = D_age(narrow) − D_age(wide). Both fine thicknesses read "partial", so the prediction is
missed. T_common is 66.49712254309645 s, the minimum terminal age over the six operands (h1-w6's).
**The coarse width-3 against width-4 binary split is reproduced at neither thickness**: w6 and w8
both keep an original opening at the 9.8 µm stop at both thicknesses.

Forecasts (program plan, written before the read with the interim in view): F78, met (45%), is a
**miss**; F79, the split reproduced at neither thickness (80%), is a **hit**.

## The six operands

All six are size endpoints that stopped at `size-target` on an exact 9.8 µm center span
(9.799999999999999 µm), exit 0, with no row error and no missing label. The central region is the
owning plan's: hex radius ≤ 1 coarse and ≤ 2 fine on the z offsets ±(floor(h/2)+1), 14 and 38
sites, 0.35 µm in radius in both representations.

| Row | Terminal cycle, age (s) | Switch cycle, age (s) | F_fill at the switch | Attached at the switch | D_size (µm) | D_age (µm), cycle | Original openings surviving | Waist added (µm) |
|---|---|---|---|---|---|---|---|---|
| W3 `gd21-bld-w1-t4p5-c025-early5-w3` | 1,523, 77.05818766378351 | 131, 5.021064751997452 | 0.6168244754381975 | 0 of 14 | 2.0999999999999996 | 2.0999999999999996, 1,353 | 4 of 4 | 0 |
| W4 `gd21-bld-w2-t4p5-w4-early5` | 1,558, 77.27576076756682 | 127, 5.026772717363253 | 1 | 14 of 14 | 0 | 0, 1,387 | 0 of 2 | 4.9 |
| h1-w6 `cf11-hil-c-h1-w6-s5` | 4,534, 66.49712254309645 | 401, 5.005876624510995 | 1 | 38 of 38 | 2.275 | 2.275, 4,534 | 8 of 8 | 0.3499999999999999 |
| h1-w8 `cf11-hil-c-h1-w8-s5` | 4,522, 66.53573642396009 | 398, 5.003783679570893 | 1 | 38 of 38 | 1.9249999999999998 | 1.9249999999999998, 4,519 | 4 of 6 | 1.0499999999999998 |
| h3-w6 `cf11-hil-c-h3-w6-s5` | 4,623, 67.68544206534918 | 394, 5.008023410013196 | 1 | 38 of 38 | 2.275 | 2.275, 4,548 | 8 of 8 | 0.3500000000000001 |
| h3-w8 `cf11-hil-c-h3-w8-s5` | 4,614, 67.73011329325074 | 392, 5.006897154874841 | 1 | 38 of 38 | 1.9249999999999998 | 1.9249999999999998, 4,536 | 4 of 6 | 1.05 |

D_age is read at the at-or-before state at T_common; where a next-event state exists (all but
h1-w6, whose terminal age is T_common), it has the same depth.
The switch is the first completed state at or after 5 s. W3's unattached central fills at the
switch run from 0.5755063242444574 to 0.6237108339704877. Each row also has 10 (coarse) or 20
(fine) new intervals that opened after the cutoff. The quarter samples of T_common read, at or
before:

| Row | D at T/4 | D at T/2 | D at 3T/4 | D at T (µm) |
|---|---|---|---|---|
| W3 | 0.7 | 1.4 | 1.75 | 2.0999999999999996 |
| W4 | 0 | 0 | 0 | 0 |
| h1-w6 / h1-w8 | 1.0499999999999998 / 0.7 | 1.575 / 1.2249999999999999 | 1.9249999999999998 / 1.575 | 2.275 / 1.9249999999999998 |
| h3-w6 / h3-w8 | 1.0499999999999998 / 0.7 | 1.575 / 1.2249999999999999 | 1.9249999999999998 / 1.575 | 2.275 / 1.9249999999999998 |

## What the rows show

Measured in this implementation, at -4.5 C, fraction .075 and 101325 Pa, with the 5 s early-only
preparation:
- **No central-filling contrast at 0.175 µm cells.** At the switch every one of the 38 central
  sites is attached in all four fine rows, at both widths and both seed thicknesses. In the coarse
  pair W3 had none of its 14 attached and W4 all 14.
- **A filled center did not close the opening.** Both fine widths keep an original opening to the
  9.8 µm stop: w6 keeps all 8 and w8 4 of its 6. Coarse W4, its center filled, lost both of its
  originals and ends at depth 0.
- **The narrower width opens deeper.** At every quarter sample from T/4 on, at the stop and at
  T_common, the w6 opening is 0.35 µm, two cells, deeper than w8's at both thicknesses (to
  rounding: 0.34999999999999987 or 0.3500000000000001), and w6 adds less waist (0.35 against
  1.05 µm).
- Seed thickness 1 against 3 changes no deciding value.

Reading (the author's, under Rule 13): under the registered rule the prediction is missed because
the central-filling face reads "none"; the opening face keeps the coarse direction, as the
interim's "narrower-width advantage" did. In the owning plan's words, failure narrows the contrast
"to representation/seed". In these four rows central occupancy at the switch does not decide
whether the opening survives. That is a statement about this lattice at two spacings, not about
ice: the 0.175 µm cells are still above the kinetic length of about 0.14 µm; all 420 losses of
original openings reconstructed for the November 26 review ended through the geometric hole-fill
rule, and the two losses in each w8 row here were not traced to their cause; and "Fine widths
double the inclusive chord threshold; that does not match seed volume or prove a physical width
law" (central-filling plan, lines 55-56). A reading that scored only the two depth faces would
read "same direction" at both thicknesses; the registered rule requires all three, and the table reports every face so
that another reading can be applied.

## What follows (protocol item 6)

- **Lead 1** ([portfolio review](../../docs/reviews/phase10-portfolio-review-g6.md), "Before G6"):
  "lead 1 narrows to 'representation/seed' in that prediction's words, and leads 2 to 4 still meet
  the criterion, so the recommendation stands with three leads". The review is amended accordingly
  on 2026-12-06. Lead 1's named comparison, W4's early20 against broad, was not retested.
- **The 4.46875 s pair.** Its Tried-and-rejected entry stands: the split is reproduced at neither
  thickness, and nothing is launched.
- **The owning plan** records the four endpoints and the verdict as block C's; its analysis of
  blocks A and B stays open.

## Checks

All 16 of the scorer's checks pass (protocol item 4; `table.json`, key `checks`). A failed check
would have written "no verdict" and exited 1.
- *The analyzer call* holds exactly the coarse pair and every fine size endpoint.
- *Coarse demonstration* (lesson C6), run on the coarse pair alone before the readout: switch
  cycles 131 and 127, region occupancy 0 and 1, D_size 2.0999999999999996 and 0 µm, original
  openings 4 of 4 and 0 of 2 surviving, and terminal ages 77.05818766378351 and
  77.27576076756682 s, each equal to the committed records. Each coarse row's region occupancy from
  events equals its recovered-state count.
- *Two paths*, for each fine row: the analyzer's switch cycle equals the readout's
  `width-last-active` tick, the occupancy from events equals the decoded state's
  `centralAttachedCount` over 38, and the `terminal` label tick equals the reconstructed terminal
  cycle.
- *Pairs*: each pair's analyzer row (18 fields) differs only in width. After the review the author
  also diffed each pair's full `spec.json` ([`pair-spec-diff.json`](pair-spec-diff.json), by
  [`pair-spec-diff.mjs`](pair-spec-diff.mjs)): each pair differs only in
  `experimentalBasalWidthCells` and `row.id`, over 39 leaves coarse and 51 fine.
- *Negative controls*, executed: the coarse pair with its widths swapped reads "opposite" on every
  face, and a row against itself reads "none" on every face.
- *Coarse direction at T_common*: W3's D_age, 2.0999999999999996 µm at cycle 1,353, exceeds W4's,
  0 at cycle 1,387.

Exact `npm.cmd test` (protocol item 8) passed at the results commit `f585030`, which carries this
page as it stood before this sentence was added: 287 of 287 test files, 3,871 tests passed and 23
skipped, on a clean tree from 2026-12-06 23:52:34Z to 2026-12-07 00:17:31Z
([receipt](../phase10-program-preservation-dec01/verification-2026-12-06.json)).

## Review

One non-author recomputation (Rule 10): Claude Sonnet 5.5, a fresh workflow subagent without the
author's conversation, read-only, was instructed to write its own script and results from the
readout and analyzer outputs before it opened `table.json`; its files' modification times agree
with that order but do not prove it ([`review/`](review)). It compared 181 fields: every number
and reading matched (largest absolute difference 0), and its one listed mismatch is a label, its
own "lost" for W4's survival against the table's "closed", which it recorded as the same meaning.
It passed provenance checks (a) to (f): the protocol
commit (22:45:10Z) precedes the readout run (22:46:32Z) and its `createdAt`; the readout, analyzer
and demonstration receipts show that commit and a clean tree before and after; the scorer commit
precedes the scoring run; the coarse inputs re-hash to their pins; the demonstration equals the
committed coarse values; and the three outputs re-hash to the digests `table.json` records. Its
four findings on the
scorer's departures from the protocol text change no value, reading or mark (`blocker` false); the
author's dispositions are in `verification.json` and the limits below. It did not check the
analyzer's or readout's own code, the reported values that decide nothing, the decoded checkpoint
bytes, the producer checkout or the NAS copy.

## Limits

- One implementation (v6), one temperature, one preparation (early5), two widths per spacing,
  two fine seed thicknesses and one shell half-length, which "is not domain independence"
  (central-filling plan, line 57).
- The rule was written with the November 26 interim in view (protocol, "Known before the read").
- The scorer is stricter than the protocol text in check 5 (it also requires the coarse fill and
  size faces to read "same"; they do). Its check 3 compares the analyzer's 18-field row, which the
  full spec diff above supplements. Had check 5 failed, it would have read the age face "void" and
  the thickness "partial", which the protocol leaves unstated; it did not fail.
- Development evidence; no validation; Phase 7 stays on hold.

## Runs

All from the task worktree on this host, Node v24.13.1, through
[`run-with-receipt.mjs`](run-with-receipt.mjs), with the exact argv, HEAD and a clean tree before
and after in each receipt ([`runs/`](runs)):

| Step | HEAD | Start (UTC) | Wall (s) | Exit |
|---|---|---|---|---|
| Coarse demonstration: `node runner/src/post-phase10-cavity-analysis.ts rows <analysis>/coarse-demonstration.json <W3> <W4>` | `9510877` | 2026-12-06 22:46:09.579 | 0.413 | 0 |
| Campaign readout: `node runner/src/hil-central-filling-nov11-readout.ts campaign <producer>/out/hil-central-filling-nov11 <readout>/campaign-readout.json` | `9510877` | 22:46:32.269 | 58.92 | 0 |
| Analyzer on the six operands: `node runner/src/post-phase10-cavity-analysis.ts rows <analysis>/c-operands.json <W3> <W4> <four fine rows>` | `9510877` | 22:48:40.020 | 25.01 | 0 |
| Scoring: `node evidence/phase10-wp0-fine-endpoints-v1/score.mjs --repo . --readout … --analysis … --coarse-demo … --out …` | `0ec3939` | 22:50:00.236 | 0.09 | 0 |

Before them, `bld-growth-dynamics@2026-10-21-v1` was restored and verified with the catalogue CLI
(2 files, 196,041,058 bytes, tree SHA-256 `768f8b0b…`), and the coarse rows' 20 members were
extracted with GNU tar 1.35 (`extract-coarse-receipt.json`; all 20 equal the member index). The
readout read all 40 rows read-only and exited 0: 40 size endpoints and 944 retained states, each
retained generation checked against its recorded digests (protocol item 1). The producer checkout
was opened for reading only, and no process was started there.

## Preservation

The readout, the analyzer outputs, the table and the logs are preserved with the campaign as
`hil-central-filling@2026-11-11` (external evidence under decisions 0051 and 0061; [preservation
plan](../../docs/plans/phase10-program-preservation-dec01.md), section E and its executed record),
under the payload folder `phase10-wp0-closeout/`. On 2026-12-06 the collection was published to
the NAS at `collections/hil-central-filling/2026-11-11/payload`, restored fresh by the transaction
and again by the catalogue CLI, verified in full and registered active: 4,372 files,
8,786,614,182 bytes, tree SHA-256 `b934e0bb8be12e402e2513b45f6c4f07938803a932a3b2604c110f69da9b5281`.
The `readout`, `c-operands` and `coarse-demonstration` digests recorded in `table.json` were checked
before staging, and every campaign file those outputs name by bytes and SHA-256 (2,979) is in the
collection with those bytes. Its owner manifest is
[`2026-11-11.json`](../../docs/nas-assets/manifests/hil-central-filling/2026-11-11.json) and its
verification record
[`2026-11-11-verification.json`](../../docs/nas-assets/manifests/hil-central-filling/2026-11-11-verification.json).
To recover it into a fresh checkout:

```powershell
npm.cmd run assets:restore -- --collection hil-central-filling@2026-11-11 --to out/restores/hil-central-filling-2026-11-11
npm.cmd run assets:verify-restored -- --collection hil-central-filling@2026-11-11 --from out/restores/hil-central-filling-2026-11-11
```

The originals stay as the collection's workstation copy: the producer checkout, read only to this
program, and the task worktree's `out/phase10-wp0-closeout/`. Closing or pruning either is a
separate decision under Rules 15 and 16.

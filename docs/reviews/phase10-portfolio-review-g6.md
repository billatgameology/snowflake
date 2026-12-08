# Phase 10 portfolio review for G6

**Status.** Decided at G6 on 2026-12-08, early (the note before The criterion). Drafted 2026-12-05
by Claude Opus 5.5, the program session's agent, early, for the
maker's decision at G6 on 2027-01-29; amended if a later result or a maker decision changes a lead
before then. What G6 decides ([gates table](../plans/phase10-two-month-program-nov30.md), line 66):
"The maker decides which leads count and whether Phase 10 closes." Claim boundary: development
evidence in this model; no physical identification, no validation, no held-out credit; Phase 7
stays on hold. Provenance (Rule 10): the author shares the program's context. Every number was
copied on 2026-12-05 from the committed record linked beside it, with a line or key locator; no
readout, run or solver was re-executed, and files the records bind only by hash were not opened.
One non-author review (Claude Sonnet 5.5, no shared conversation) is
[beside this page](phase10-portfolio-review-g6-review.md); its blocker and should-fix items are
applied, as its Author's disposition records.

**Amended 2026-12-06** after lead 2's saved-field read, as its
[protocol](../plans/phase10-two-month-program-nov30.md#wp7-lead-2-protocol-saved-field-read-registered-2026-12-05-before-any-read-code)
requires (item 4). Lead 2's summary row and section, reason 3, the Before G6 paragraph, the
pending entry and the Sources changed; no other lead did. The amendment's quotations and numbers
were copied on 2026-12-06 from the read's
[results page](../../evidence/phase10-lead2-saved-field/README.md), which had its one non-author
[review](../../evidence/phase10-lead2-saved-field/review.md). The amendment itself had the
author's pass only, and the review beside this page read the 2026-12-05 text. Line locators
into the program plan refer to it as committed with this page at `623e909`; the plan has grown
since, and the amendment cites it by section link only.

**Amended again 2026-12-06** after the
[levitation-conditions correction](../../research/phase10-levitation-conditions-correction.md),
which the 2016 paper, read that day, made possible. Lead 8's summary row and section, the pending
entry on the 2016 paper, the outside-drafts entry and the Sources changed; no other lead did, and
lead 8's reading stays "not yet a lead". This amendment also had the author's pass only.

**Updated 2026-12-06** after K5 ran and the maker accepted it as read. Only the "Waiting for the
maker" entry changed. Its K5 sentences now report the run and the maker's answer, with e = +0.0317
copied that day from the [K5 results page](../../evidence/phase10-known-answer-growth-v1/README.md)
(`table.json`, key `arms.k5-v7.error`). No lead changed, and this update also had the author's
pass only.

**Amended a third time 2026-12-06** after WP0's fine endpoint table missed block C's registered
prediction, applying item 6 of the
[WP0 closeout protocol](../plans/phase10-two-month-program-nov30.md#wp0-closeout-protocol-fine-endpoint-table-registered-2026-12-06-before-any-fine-row-result-is-read)
as registered before any fine-row result was read. Lead 1's summary row and section, the
definitions under the summary table, the recommendation and its reasons 1 to 3, the Before G6
paragraph, the alternatives, lead 6's next experiment, the pending WP0 entry and the Sources
changed; no other lead did. Its numbers were copied that day from the
[WP0 results page](../../evidence/phase10-wp0-fine-endpoints-v1/README.md) and its `table.json`
(keys `thickness`, `operands` and `binarySplit`), whose numbers and readings one non-author
recomputation matched among the 181 fields it compared; it did not recompute every `operands`
value (waist, open layers, new intervals, axis cells, profile). The amendment itself had the
author's pass only.

**Updated 2026-12-06** after the maker's standing direction, "don't ask me anymore, proceed until
i tell you to stop" (program plan, Plan changes). Only the "Waiting for the maker" entry changed:
the items for which the agent's recommendation was on record are settled by it, and G6 and the
outside drafts stay with the maker. No lead changed, and this update also had the author's pass
only.

**Amended a fourth time 2026-12-06** after the read of the central-filling plan's blocks A and B,
applying item 6 of the
[WP7 lead 1 protocol](../plans/phase10-two-month-program-nov30.md#wp7-lead-1-protocol-central-filling-blocks-a-and-b-registered-2026-12-06-before-any-block-a-or-b-result-is-read)
as registered before any block A or B result was read. Block A's prediction is missed and block
B's is met. Lead 1's summary row, its Checks and reading, the Summary's paragraph on lead 1 and
the pending WP0 entry changed; no other lead did, and the recommendation stands. Its numbers were
copied that day from the [blocks A and B results page](../../evidence/phase10-lead1-blocks-ab-v1/README.md)
and its `table.json`, which one non-author recomputation matched in all 1,124 values it compared.
The amendment itself had the author's pass only.

**Decided at G6 on 2026-12-08, early.** Asked "Decide G6 now instead of on 2027-01-29?", the maker
answered "Count 2–4 and close", taking the recommendation below as written: leads 2 to 4 count as
promising, each with its recorded unresolved checks, and Phase 10 closes (program plan, gates table
and Plan changes). This note, the Status's first sentence and the G6 sentence of the "Waiting for
the maker" entry are the only changes; no lead, reading or number changed.

## The criterion

From the [charter](../../project%20charter.md), Phase 10, line 441, verbatim:

> Done when the maker accepts multiple distinct promising model-development leads, each supported by a named matched comparison, a result with its scope and uncertainty, the numerical, representation and observation checks relevant to that result (or a specifically recorded unresolved check), and a concrete next discriminating experiment. Repeated configurations of one effect do not count as separate leads. Current candidates do not close the phase automatically; the maker's portfolio review decides when enough leads are promising. This criterion creates no automatic gate or quantitative-validation label.

## Summary

Every number of leads 1 to 7 comes from crystals grown on the 3D lattice under
`aggregate-hv-g1h1-v6`; lead 8 is a sphere with no lattice. On WP1's 34 static rows v6, whose
boundary and fill law v4 and v5 share, credited the crystal with 0.60 to 0.79 of the vapor the
field removed, and production kinetics and growth were not tested (program plan, operating rule 8,
lines 347-351; [WP1b](../../evidence/phase10-known-answer-balance-v1/README.md), lines 16-18).

| Lead | Matched comparison | Result in one line | Checks | Next discriminating experiment | The agent's reading |
|---|---|---|---|---|---|
| 1. Warm preparation history | Early-only width arm against broad control, coarse grid and two fine seeds (W4) | Opening depth 3.50 µm coarse and 4.025 µm on both fine seeds, 0 in every control, at 9.8 µm span | Timestep (with block B's 12 CFL pairs), spacing, seed thickness, +20 s readout, prospective forecast; failed: the coarse width-3/4 central-filling contrast missed its fine-row prediction (WP0), and no opening advanced more than one coarse cell after a switch before central filling (block A); unresolved: v6 dependence; every loss through geometric hole fill; cells above the kinetic length; timestep halving shifts some depths and times; the race at 4.375 s depends on timestep and stepping mode | A hole-fill-withheld early-width test (not registered) | Narrowed to "representation/seed" by WP0's miss; not counted in the recommendation |
| 2. Cold core/tip lag | Four facet preparations at matched tip stages; N64 and N96; three CFLs; 0.35 and 0.175 µm | Prism-enabled gap 2 lattice units at the tip 8 and 9 samples against 0 or 1; 0.70 µm against 0.35 and 0.175 µm at the 2.8 µm tip | Timestep, domain, spacing, seed thickness; saved-field read "row- or stage-dependent" at entry states; unresolved: stage-specific; one-cell representation and attachment law; sizes differ across representations; v6 dependence | Shared-geometry intervention (to be defined; not registered) | Promising with a recorded unresolved check |
| 3. Facet competition | Basal-only, prism-only and both against neither, -6.5 and -9.5 C, CFL .05 and .025 | +6/-2/+4 axial layers at -6.5 C and +2/-4/-2 at -9.5 C at 16.499190872203283 s | Timestep on the axial contrasts; both-minus-neither signs repeat on a tall seed; unresolved: occupancy not converged in timestep; separate arms on one wide seed, one spacing and domain; not additive; prescribed dips; v6 dependence | Tall-seed basal-only and prism-only arms (not registered) | Promising with a recorded unresolved check |
| 4. Environment-history head start | Warming switch at extent 7 against 15, three pressures, source statics | 2.80/2.10/2.10 µm more axial growth over 27.824753761835478 s; later half .70/0/.70 µm | Timestep and domain (N64 to N96) on a shorter window; unresolved: the deciding N96 window has no timestep check; memory carrier unknown; source controls partial; no spacing check; occupancy timestep-sensitive; v6 dependence | Common-state intervention varying one retained component (not registered) | Promising with a recorded unresolved check |
| 5. Starting-shape head start | Tall against wide seed, 32 condition and preparation pairs | Tall seed adds 2-6 more axial layers early in all 32; later windows mostly tie | Observation; final windows tie at both CFLs; unresolved: deciding difference at CFL .05 only; no spacing or domain check; shape, volume and surface vary together | Readout of the difference in the CFL .025 rows; tall-seed facet arms (neither registered) | Not yet a lead |
| 6. Attachment race at the switch | 13-row prospective forecast at the registered stage | Next group named in 9 of 9; that group foretold survival in 6 of 9 | Field and gain agreement in two matched pairs; unresolved: at 4.375 s the tenth group depends on timestep and stepping mode | 4.46875 s pair, closed by decision 0063 | Not yet a lead (part of lead 1) |
| 7. Pressure and vapor transport | 48 half-pressure pairs; three-pressure arm | Deeper in 26 and tied in 22 at the target; tip advance up in 10, tied in 29, down in 9 | Timestep; unresolved: preparation and pressure not separated; three pressures only; double-pressure rows failed numerically | Intermediate-pressure or facet-isolated pressure comparison (not registered) | Not yet a lead (configurations of lead 1) |
| 8. Published kinetics on a sphere (G1) | M1 all-basal and all-prism spheres against the continuum, six levitation histories | 43.61 and 29.55 against 87.45 | Fairness and numerical checks in its notes; unresolved: reading not robust to stated ranges; at -33.8 C the 2016 analysis used 14.5% against the table's 17.0 +/- 1.1; kinetics not separated from the rate scale | Rescore the -33.8 C pair at 14.5% (not registered), then the 28.6% histories as the kinetics test (WP5a dropped at G4) | Not yet a lead |

"Promising with a recorded unresolved check" means every part the criterion names is present, with
at least one numerical check of the deciding quantity and the rest recorded as unresolved; "not
yet a lead" means a part is missing or the effect repeats another lead; "narrowed" means a
registered prediction missed and its registered consequence applies. Sources are under each lead.

### The agent's recommendation for G6

**Count leads 2 to 4 as promising, each with its recorded unresolved checks, and close Phase 10 at
G6.** Until 2026-12-06 this read "leads 1 to 4"; lead 1 left it when WP0 missed its prediction
(Before G6). The reasons, each checkable below:
1. Each has every part the criterion names: a matched comparison; a result with its scope and
   uncertainty; a timestep check of its deciding quantity (for lead 4 only on a shorter window,
   with the deciding window's check recorded as unresolved); spacing or domain checks (leads 2
   and 4; recorded as unresolved for lead 3); observation checks; and a next experiment aimed at
   its main unresolved check, as
   [decision 0062](../decisions/0062-continue-phase10-exploration.md) requires (lines 111-112).
2. They are three effects on three of the charter's five tracks (line 433): a cold tip lead,
   opposed facet responses and a history head start. Lead 3 answers the starting-shape track's
   question ([adaptive discovery](../plans/post-phase10-adaptive-discovery.md), line 444) only in
   part: its separate facet arms ran on one wide seed. Leads 2 and 3 share the facet preparations
   but read different quantities at different temperatures; if the maker judges them one effect,
   two leads remain.
3. The criterion asks for each lead's next discriminating experiment, not its result. Each is
   concrete and none is registered: lead 2's saved-field read ran before G6, and its next, a
   shared-geometry intervention, is still to be defined; lead 3's tall-seed arms are N64 rows on
   the existing stepping, which the charter's stop on new fine-grid rows does not cover (line
   439), though under v6 they would carry its recorded error; lead 4's needs a state-intervention
   contract first. More configurations of the same effects would add no lead.
4. Closing grants nothing: the leads stay development evidence with their unresolved checks;
   decision 0062 started no Phase 11 (line 21), Phase 7 stays on hold, and what follows is the
   maker's charter decision.

**Before G6.** The registered result this page was waiting for arrived on 2026-12-06: WP0's fine
endpoint table missed block C's registered prediction. Both fine seed thicknesses read "partial":
at the 5 s switch all 38 central sites are attached at both widths, so the local-fill face reads
"none", while the width-6 opening is 0.35 µm deeper than the width-8 one at 9.8 µm and at the
common age (lead 1). As this page said before the read, lead 1 therefore "narrows to
'representation/seed' in that prediction's words, and leads 2 to 4 still meet the criterion, so the
recommendation stands with three leads". WP0 did not retest lead 1's named comparison, W4's
early-only against broad contrast. Blocks A and B of the central-filling plan, read the same day,
leave that unchanged: block A's prediction is missed and block B's is met (lead 1). A maker
decision can still change a lead. Lead 2's saved-field read, which the agent recommended here on 2026-12-05, was
registered that day on the maker's "Yes, register it" and ran on 2026-12-06. Its reading,
"row- or stage-dependent" at entry states, neither sharpens nor weakens lead 2's reading (lead 2,
below).

The alternatives, and what each changes:
- *Also count lead 1, narrowed.* Four leads, and Phase 10 closes. W4's contrast keeps its
  timestep, spacing and seed checks; what failed is the width-3/4 central-filling contrast this
  page counts inside lead 1, which on 0.175 µm cells did not appear in the predicted form. The
  maker would accept lead 1 with that failure recorded as its representation check.
- *Count only leads 1 and 2, the two with a spacing check, and close.* This needs lead 1 counted
  narrowed. Phase 10 closes; the facet and history results stay candidates the maker did not
  accept.
- *Also count lead 5.* Adds a lead that does not separate shape from volume and surface, whose
  later windows mostly tie, and whose deciding number has no timestep, spacing or domain check on
  the committed record.
- *Keep Phase 10 open.* It stays the charter's exploration program (line 433) after this program
  ends on 2027-01-31 (program plan, line 15); each next experiment needs its own registration.

## Leads

The v6 note under Summary applies throughout. "Adjacent-event alternatives are observation
sensitivity, not confidence intervals"
([C1 findings](../../evidence/hil-results-review-2026-11-11/cold/findings.md), lines 23-24);
"Occupied sites are not deposited mass"
([H1 findings](../../evidence/hil-results-review-2026-11-11/history/findings.md), line 33); and
"Neither two sides of one crystal nor multiple signed planes are independent crystals"
([review, November 26](../plans/phase10-review-nov26.md), line 23).

### 1. Warm preparation history

- **Effect.** Near -4.5 and -5 C an early-only width preparation leaves a straight axial opening
  that persists and keeps advancing after the intervention ends; the broad control has none.
  Counted once: W1 to W3, the onset brackets, fixed supersaturation, seed radius and thickness, the
  180-case transfer, leads 6 and 7, and WP0's four fine rows.
- **Matched comparison.** W4: an early-only width arm (20 s cutoff, broad prism kinetics) against a
  broad ordinary control at -4.5 C, fraction .075, 101325 Pa and a 9.8 µm target span, in three
  representations: N64 at 0.35 µm, seed 2/1, width 3; N126 at 0.175 µm, seeds 4/1 and 4/3, width 6
  ([warm refinement plan](../plans/hil-warm-refinement.md), lines 29-41); CFL .05 and .025.
- **Result.** At the exact 9.8 µm span the early-only depth is 3.50 µm coarse and 4.025 µm on both
  fine seeds at both timesteps, 0 in every control; at the common age 55.9289191088165 s it is
  3.15/3.675/3.675 µm ([W4 findings](../../evidence/hil-results-review-2026-11-11/warm/findings.md),
  lines 3-9); after the switch the fine tips advance another 1.225 µm with zero selected basal
  demand (line 13), while in matched post-switch windows early and broad axial span increments are
  equal (line 15). Scope: v6, two spacings, -4.5 C, and -5 C in W1
  ([BLD plan](../plans/hil-bld-growth-dynamics-oct21.md), lines 930-933). Uncertainty: "Full-width
  time to size at -4.5 C still changes from 65.45642003632683 to 55.41259724182945 s under timestep
  halving; terminal-depth agreement is not general convergence" (lines 936-937).
- **Checks.** Timestep: W4's depths agree at both CFLs, and all 72 timestep pairs of the 180-case
  transfer agreed on survival class, maximum depth and open planes (review, line 33). In the
  central-filling campaign all 12 of block B's CFL pairs, at the 2.25 to 2.75 s cutoffs, share
  their class ([blocks A and B](../../evidence/phase10-lead1-blocks-ab-v1/README.md)). Spacing and
  seed: same direction on both grids and fine seeds, but "Two spacings with changed seed
  voxelization do not establish continuum convergence" (warm refinement plan, line 454).
  Observation: survival at +20 s matched the size target for 682 earlier and 788 new original
  intervals (review, line 47). Unresolved:
  - v6: v7 refuses decision 0059's width option, "so the warm lead stays a recorded unresolved v6
    dependence" (program plan, lines 4197-4198).
  - Hole fill: "All 420 losses of original signed-plane openings in these 393 histories ended when
    the geometric hole-fill rule attached the central cell in that same layer" (review, line 23).
  - Scale: openings "a few cells wide on 0.35 µm cells, above the kinetic length of about
    0.14 µm" (program plan, lines 33-34); the 0.175 µm cells are above it too.
  - Fine endpoints, read 2026-12-06 and now a failed check: block C's prediction is missed
    ([WP0 results](../../evidence/phase10-wp0-fine-endpoints-v1/README.md); `table.json`, keys
    `thickness` and `operands`). At the 5 s switch every fine row has all 38 central sites
    attached, where coarse W3 has 0 of 14 and W4 14 of 14, so the local-fill face reads "none" at
    both seed thicknesses. The width-6 opening is deeper than the width-8 one at both, 2.275
    against 1.9249999999999998 µm at 9.8 µm and at the common age 66.49712254309645 s, and both
    fine widths keep original openings to 9.8 µm (8 of 8 and 4 of 6), so the coarse binary split
    is reproduced at neither thickness.
  - Timing at the switch, read 2026-12-06 and a failed check: block A's prediction is missed
    ([results](../../evidence/phase10-lead1-blocks-ab-v1/README.md); `table.json`, keys `blockA`
    and `rows`). At both temperatures the width-4 center is unfilled at the 2 and 2.25 s switches
    (0 of 14 sites attached) and filled from 2.5 s on. The four unfilled-center width-4 rows left
    no advancing opening: each had 2 original openings, which closed with no tip advance. No
    original opening in the 36 rows survived to 9.8 µm, where D is 0 in every row. In the owning
    plan's words, this "absence despite an unfilled center would show central occupancy alone is
    insufficient", here at the 2 and 2.25 s cutoffs on 0.35 µm cells.
  - Timestep: halving it preserves persistence but shifts one depth, -5 C at fraction .10 and 3 s
    of preparation, from 2.8 to 2.45 µm ([supply-onset plan](../plans/hil-supply-onset-nov13.md),
    lines 156-158), and W4's fine thin broad time to size from 56.70347153158861 to
    55.9289191088165 s (W4 findings, line 17).
  - Stepping: at the 4.375 s preparation event stepping "attaches a 12-cell axial group tenth",
    where the two finer archive rows attach "the 24-site lateral group first" (program plan, lines
    147 and 4233-4237; [WP3](../../evidence/phase10-oracle-modes-v1/README.md), line 39); the
    largest fixed timestep also gave the 12-site axial group (front-forecast plan, line 85).
- **Next discriminating experiment.** The first, WP0's four fine endpoints against their
  registered prediction, "same direction of central-filling/opening contrast; failure narrows it
  to representation/seed" ([central-filling plan](../plans/hil-central-filling-nov11.md), line
  88), ran and missed (above). The next is whether withholding geometric completion changes the
  fate of matched early-width histories (review, line 52), an explicit extension of the chartered
  experiment ([front-forecast plan](../plans/hil-front-forecast-nov26.md), line 67); not
  registered.
- **The agent's reading.** Narrowed to "representation/seed"; not counted in the recommendation,
  as registered before the read. The early-only against broad contrast survived every timestep,
  spacing and seed check it received, and WP0 did not retest it. What missed is the width-3/4
  central-filling contrast at the switch: on 0.175 µm cells the central region is fully attached
  at both widths while openings persist at both, so the coarse pairing of a center filled at the
  switch with lost openings did not hold on the finer cells. Every recorded loss in
  the 393 reviewed histories ran through hole filling, the cells are above the kinetic length and
  the numbers are v6's. Counting lead 1 narrowed is an alternative under the recommendation.
  Blocks A and B add that an unfilled center at the switch left no advancing opening at cutoffs
  from 2 to 4 s, and that at 2.25 to 2.75 s every row's class held at a halved timestep; neither
  changes the reading.

### 2. Cold core/tip lag

- **Effect.** Near -14.4 C at fraction .10 the prism-enabled preparations (prism-only, both) leave
  the tips further ahead of the fully occupied central-plane core than the neither and basal-only
  controls at matched tip stages; this "does not establish a permanent hollow core" (C1 findings,
  lines 82-83). Counted once: the -17.5 to -20.5 C map and the -20 C forcing feature
  ([October 18 cold](../../evidence/hil-results-review-2026-10-18/cold/findings.md), lines 36-58),
  BLD's C0, the seed and pressure cohorts, and the 28-case transfer forecast (review, line 13).
- **Matched comparison.** The four facet preparations on otherwise identical rows, read at equal
  elapsed time after entering a named tip plateau: N64 against N96 at 0.35 µm
  ([October 21 cold](../../evidence/hil-results-review-2026-10-21/cold/README.md), lines 10-15);
  CFL .05, .025 and .0125 at N64 (October 18, lines 26-30); 0.35 against 0.175 µm with thin and
  thick seeds at the matched 2.8 µm tip radius, CFL .025 (C1, lines 15-17 and 40-48).
- **Result.** Tip-minus-core gap in lattice-radius units, neither/basal-only/prism-only/both: at
  tip 8, 1/1/2/2 at plateau fractions 0 and .25 and 0/0/2/2 at .5 and .75; at tip 9, 1/1/2/2; the
  same at N64 and N96 (October 21, lines 22-26). At the 2.8 µm tip the prism-enabled gap is
  0.70 µm in all three representations against 0.35 µm coarse and 0.175 µm fine controls (C1,
  lines 44-48). Scope: -14.4 C, fraction .10, the registered samples. Uncertainty: adjacent
  alternatives agree at these samples, but later sizes differ: at 13.09203065212253 s prism-only
  has gap 4 at N64 and 3 at N96 (October 21, lines 29-41).
- **Checks.** Timestep: tip-8 half-plateau gaps 0/0/2/2 at all three CFLs (October 18, lines
  26-30). Domain: N64 and N96 agree at the samples. Spacing and seed: same direction on both grids
  and seeds, "not simply a gap of the same cell count" (C1, lines 52-53). Observation: at the
  common age 8.92067178910807 s all six controls have zero gap and all six prism-enabled cases a
  positive one (C1, lines 66-69). Unresolved:
  - Stage: "The transfer was stage-specific. At 3.15 µm all 28 added twelve sites" (review, line
    13); at -20 C the tip-9 prism gap is one at CFL .05 and zero at .025 (October 18, lines 39-41).
  - Representation: the domain check "leaves the one-cell lattice representation and
    state-dependent attachment law unresolved" (October 21, lines 59-60); at common age "the
    magnitudes and tip speeds do not agree across representations" (C1, lines 68-69).
  - v6: v7 refuses the dips these preparations switch (decision 0064, lines 242-243).
- **Saved-field read.** C1's "next low-cost analysis" (lines 86-88), named again before any new
  cold sweep ([exploration plan](../plans/hil-exploration-nov18.md), lines 276-277), was
  registered on 2026-12-05 on the maker's "Yes, register it" and ran on 2026-12-06
  ([protocol](../plans/phase10-two-month-program-nov30.md#wp7-lead-2-protocol-saved-field-read-registered-2026-12-05-before-any-read-code);
  [results](../../evidence/phase10-lead2-saved-field/README.md), whose one non-author
  [review](../../evidence/phase10-lead2-saved-field/review.md) found no blocker). G6's reading,
  quoted from the results (lines 35-36 and 44-51), with the v6 note under Summary beside its
  numbers:

  > **Row- or stage-dependent.** There are 8 calls of at most 11, all at entry states, 0 s after
  > the stage entry. No snapshot or row reads "not read".

  | Row | Stage | Snapshot | After entry (s) | Call | P rule-zero (share) | L rule-zero (share) |
  |---|---|---|---|---|---|---|
  | coarse prism-only | tip 8 (2.80 µm) | e17 | 0 | vapor term dominates | 24 (0.667) | 6 (0.333) |
  | coarse prism-only | tip 9 (3.15 µm) | e19 | 0 | open tip side not ahead | 24 (0.571) | 6 (0.333) |
  | coarse both | tip 8 (2.80 µm) | e17 | 0 | vapor term dominates | 24 (0.667) | 6 (0.333) |
  | coarse both | tip 9 (3.15 µm) | e19 | 0 | open tip side not ahead | 24 (0.571) | 6 (0.333) |
  | h1-prism-only | tip 16 (2.80 µm) | e33 | 0 | vapor term dominates | 24 (0.667) | 30 (0.455) |
  | h1-prism-only | tip 18 (3.15 µm) | e37 | 0 | vapor term dominates | 24 (0.667) | 36 (0.462) |
  | h1-both | tip 16 (2.80 µm) | e33 | 0 | vapor term dominates | 24 (0.667) | 30 (0.455) |
  | h1-both | tip 18 (3.15 µm) | e37 | 0 | vapor term dominates | 24 (0.667) | 36 (0.462) |

  P is the tip side (the tip ring and the ring just beyond it) and L the lag (the incomplete rings
  inside it), on the central plane; rule-zero cells have zero demand whatever the vapor.
  - *The rest of the reading.* The h3 prism-enabled rows have no snapshot at tip 16 or 18, so
    their four positions read "not available" and every call comes from a thickness-1 row. Of the
    twelve control readings, eleven are "no lagging ring", and h3-basal-only's at tip 18 is "not
    available" (lines 53-59).
  - *The six "vapor term dominates" calls.* Every open cell on both sides is rough, so the
    conductance term W is zero to rounding: "These calls say that the tip ring's open cells saw
    more vapor than the lag's open cells of the same class" (lines 75-76).
  - *The two "open tip side not ahead" calls*, coarse e19. Six [20] cells just beyond the tip
    lower the tip side's A_P below the lag's, and W outweighs V (lines 78-84).
  - *The review's condition.* No call reads "conductance term dominates", and "W does not isolate
    attachment, so no reading meets that condition by itself. Whether any reading bears on it is
    the maker's call at G6" (lines 62-63).

  The scope sentence, verbatim (lines 12-19):

  > An accounting split of present kinetic demand in saved boundary snapshots of one
  > implementation (`aggregate-hv-g1h1-v6`) at -14.4 C and fraction 0.1, one kinetic preparation
  > per row. The tip side and the lag are different cells of one geometry, so this is not a
  > fixed-geometry test, and partly filled cells get no credit for their fill. Every coarse and h1
  > prism-enabled stage snapshot is the stage's entry state, so those readings say nothing about
  > the plateau after entry. The conductance term mixes class composition with each law's
  > dependence on the cell's own vapor: no reading isolates attachment, and none says why tips
  > lead in nature. It is development evidence about the central plane, not a validation claim.
- **Next discriminating experiment.** For mechanism attribution, "a bounded shared-geometry
  intervention/readout separating the attachment response from inherited shape" (October 21,
  lines 67-68), still to be defined and not registered. The saved-field read cannot stand in for
  it: "Existing crossing fields can nominate states but cannot supply that counterfactual" (line
  69).
- **The agent's reading.** Promising with a recorded unresolved check: the direction survives three
  timesteps, two domains and two spacings; its size and timing depend on stage and representation.
  The saved-field read neither sharpens nor weakens this: its calls are entry states of
  thickness-1 rows, they differ by row and stage, and none isolates attachment.

### 3. Facet competition

- **Effect.** In this implementation the basal preparation raises and the prism preparation lowers
  axial growth against neither, and their balance shifts with temperature: the combined contrast is
  positive at -6.5 C and negative at -9.5 C. Counted once: the both-minus-neither seed table and
  forcing comparison ([seed notes](../../evidence/hil-results-review-2026-10-18/seed/notes.md),
  lines 31-51), the October 19 both/neither pairs and BLD's F0 to F3.
- **Matched comparison.** Sixteen rows: four preparations at -6.5 and -9.5 C, each at CFL .05 and
  .025; one 37-site wide seed, N64, 0.35 µm, fraction .15, 101325 Pa, target extent 29; pairs
  differ only in ID and CFL
  ([facet readout](../../evidence/hil-results-review-2026-10-21/facet/README.md), lines 9-18).
- **Result.** At the common age 16.499190872203283 s, basal-only, prism-only and both minus neither
  are +6, -2 and +4 axial layers at -6.5 C and +2, -4 and -2 at -9.5 C, a layer being 0.35 µm, at
  both CFLs and under the adjacent alternatives (lines 20-35); prism-only also widens the crystal,
  by 0.70 and 2.10 µm (lines 45-48). Scope: separate arms on one wide seed, one spacing and
  domain, two temperatures.
- **Checks.** Timestep: the axial contrasts are identical at CFL .05 and .025. Seed: on a tall
  seed both minus neither is +8 layers at -6.5 C and -2 at -9.5 C, the wide seed's signs,
  identically at both CFLs, at the October 19 rows' common age 17.570948037089007 s
  ([domain-seed plan](../plans/hil-domain-seed-oct19.md), lines 226-227). Observation: both minus
  neither over the four -6.5 C quarter windows is +2, +2, +2 and -2 layers, so the cumulative
  contrast is not a steadily faster rate, and at -9.5 C and 8.249595436101641 s basal-only minus
  neither is +2 layers at CFL .05 against 0 at .025, so the catch-up timing differs (lines 54-59).
  Unresolved:
  - Occupancy: the late -9.5 C basal-minus-neither occupancy is -202, +122 and +248 sites at CFL
    .05, .025 and .0125, and the finer ranges [122,128] and [224,248] do not overlap (BLD plan,
    lines 944-948).
  - Representation: the separate basal-only and prism-only arms ran on the wide seed only; "one
    seed shape, one spacing/domain, and two sampled temperatures limit interpretation" (facet
    readout, lines 71-72).
  - Additivity: "the combined response is not generally the sum of the individual responses" (BLD
    plan, lines 950-951).
  - What it reads: the preparations switch M1's facet dips, "placed to match the Nakaya diagram"
    ([G1 results](../../evidence/phase10-kinetic-sphere-v1/README.md), line 25); v7 refuses them.
- **Next discriminating experiment.** Basal-only and prism-only tall-seed arms at -6.5 and -9.5 C,
  beside the tall-seed both/neither rows already run at CFL .05 and .025 (domain-seed plan, lines
  226-228), addressing the one-seed limit and the starting-shape question (adaptive discovery,
  line 444); not registered. Both timesteps are needed: the BLD plan records a tall-seed timestep
  sensitivity at -8.5 C (lines 951-952).
- **The agent's reading.** Promising with a recorded unresolved check, on its axial contrasts only;
  its occupancy result is not converged in timestep.

### 4. Environment-history head start

- **Effect.** A warming switch from -14.4 to -6 C made earlier in growth (extent 7) leaves more
  post-event axial growth than the same switch made later (extent 15); the lead is retained, not a
  steadily faster rate. Counted once: the three pressures, the N64 timestep pairs and the longer
  N96 window.
- **Matched comparison.** Switch-7 against switch-15 histories, ordinary M1, fraction .20, seed
  2/1, at 50662.5, 101325 and 202650 Pa, each prefix equal to its source static through the trigger
  cycle; source and destination statics as context (H1 findings, lines 10-15 and 48-64).
- **Result.** Over the frozen 27.824753761835478 s post-event window at N96 and CFL .025, early
  minus late axial growth is 2.80, 2.10 and 2.10 µm at increasing pressure, and .70, 0 and .70 µm
  in its later half (lines 17-26), with identical at-or-before and adjacent-event bounds (line 20).
  The earlier switch adds fewer occupied sites: -4264, -2702 and -1440 (lines 30-32).
- **Checks.** Timestep: at N64, over the joint 7.547248938077988 s window, all six CFL .05 and .025
  pairs have identical axial increments in each of seven windows, and the later-half difference is
  .70 µm in all six
  ([October 21 history](../../evidence/hil-results-review-2026-10-21/history-pressure/README.md),
  lines 21-40). Domain: over that same window early minus late is 6/6/4 cells at N64 and 6/4/4 at
  N96, so the sign survives and the normal-pressure size changes by .70 µm (H1, lines 37-46).
  Observation: inherited trigger-cycle attachment is excluded and coverage was checked before any
  window (lines 12-15 and 50-52). Unresolved:
  - Timestep of the deciding window: the 27.824753761835478 s window ran at N96 and CFL .025 only
    (lines 10-12 and 17-18), so its numbers have no timestep check.
  - Carrier: "The main unresolved question is what carried the memory: geometry, partial fill,
    vapor field or their coupled evolution" (lines 68-69).
  - Controls: continued-source statics cover the full window only at 202650 Pa (lines 54-58).
  - Representation: "same spacing is not grid convergence" (line 45); no spacing check exists.
  - Occupancy: one of six timestep pairs has identical full-window occupied-site increments
    (October 21 history, lines 38-40); v7 refuses timeline events.
- **Next discriminating experiment.** "A registered common-state intervention that varies one
  retained component", which "requires a separate state-intervention contract and must not be
  mislabeled ordinary resume" (H1, lines 70-72); not registered.
- **The agent's reading.** Promising with a recorded unresolved check: a retained head start whose
  sign survives a timestep and a domain check on a shorter window, with its carrier unknown and its
  deciding window not checked in timestep.

### 5. Starting-shape head start

- **Effect.** A tall seed starts ahead of a near-volume-matched wide seed in axial growth. Counted
  once: its 32 condition and preparation pairs and the October 19 pairs.
- **Matched comparison.** After subtracting each seed, a tall seed (35 sites, five axial layers)
  against a wide seed (37 sites, one layer), same condition and facet preparation, N64, CFL .05.
- **Result.** The tall seed adds 2 to 6 more axial layers in all 32 pairs at each condition's
  common age; of 24 later windows, 14 tie, seven favor the tall seed, one wide seed catches up and
  two are bracket-sensitive (seed notes, lines 9-30 and 93).
- **Checks.** Observation checks are recorded (seed notes, lines 88-91). Timestep, on the final
  windows only: in the October 19 rows tall-minus-wide axial additions are zero in both final
  quarter-windows for all eight temperature, preparation and CFL combinations (domain-seed plan,
  lines 229-231). Unresolved: the committed records give the accumulated difference, the deciding
  number, at CFL .05 only; no "grid/domain test" was run (line 91); "Shape, volume, surface and
  diffusion environment still vary together" (line 16).
- **Next discriminating experiment.** A readout of the accumulated difference in the October 19
  CFL .025 rows (domain-seed plan, lines 229-231), then lead 3's tall-seed arms; neither registered.
- **The agent's reading.** Not yet a lead: it does not separate shape from volume and surface, its
  later windows mostly tie, and its deciding number has no timestep, spacing or domain check on the
  record.

### 6. Attachment race at the switch

- **Effect.** Stored partial fill decides which group of sites attaches next, and so which way an
  opening goes (review, lines 19-21); this is how lead 1's openings persist or close.
- **Matched comparison.** The 13-row prospective forecast at the registered stage.
- **Result.** The frozen forecast named the exact sites and update count of the next group in 9 of
  9, highest fill alone 4 and highest gain 0
  ([results](../../evidence/hil-front-forecast-2026-11-26/results.json), key `primary`); that
  group foretold survival at 9.8 µm in 6 of 9 (front-forecast plan, line 87).
- **Checks.** In two matched pairs the whole vapor field and the gains at all 176 growing sites
  agreed exactly while partial fills and the winning group differed (line 85). Unresolved: at the
  4.375 s preparation the largest timestep gave a 12-site axial tenth group and both finer
  timesteps a 24-site lateral one (line 85), and event stepping attaches the axial group (lead 1).
- **Next discriminating experiment.** The 4.46875 s pair (line 91) is closed: "The timing-bisection
  series closes without the proposed 4.46875 s pair" (charter, line 439); the plan calls its reason
  "My judgment, not a measured result" (program plan, lines 2954-2959). WP0's fine endpoints
  reproduced the coarse width-3/4 binary split at neither seed thickness, so the entry that
  closed the pair stands ([WP0 results](../../evidence/phase10-wp0-fine-endpoints-v1/README.md);
  `table.json`, key `binarySplit`).
- **The agent's reading.** Not yet a lead: part of lead 1, and its only next experiment is closed.

### 7. Pressure and vapor transport

- **Effect.** At half pressure, which changes modeled diffusion only
  ([November 17 analysis](../../evidence/hil-onset-pressure-2026-11-16/analysis-nov17.json), key
  `limits`), lead 1's openings are deeper or tied at the target; counted once: both comparisons.
- **Matched comparison.** 48 half-pressure against normal-pressure pairs; the forecast's arm at
  50662.5, 75993.75 and 101325 Pa.
- **Result.** Every half-pressure row reached the target sooner, its opening deeper in 26 and tied
  in 22, and five pairs gained survival; post-switch tip advance increased in 10, tied in 29 and
  decreased in nine (review, line 35). The arm kept six, four and zero original planes, depths
  1.75, 1.40 and 0 µm, at both timesteps (front-forecast plan, lines 20-21 and 89).
- **Checks.** Timestep: the arm agrees at both steps. Unresolved: "The ordered totals include
  differences in openings already established during preparation" (line 89); "Three pressures
  cannot establish a monotonic threshold or isolate pressure from stage" (line 39); three
  double-pressure rows failed numerically (see Negative and unresolved results).
- **Next discriminating experiment.** Not registered: "an intermediate-pressure or facet-isolated
  pressure comparison that separates the surviving explanations" (adaptive discovery, line 445).
- **The agent's reading.** Not yet a lead: its comparisons repeat lead 1 under changed transport,
  and the track's own question, what changes the sign, has no isolating comparison.

### 8. Published kinetics on a sphere (G1's named cold regime)

- **Effect.** With nothing fitted, M1's published kinetics on a sphere have a lower equal-history
  MSE than diffusion and heat conduction alone. Counted once: both facet spheres.
- **Matched comparison.** M1 all-basal and all-prism spheres against the continuum, on Phase 9's
  score and its six registered levitation histories, at 33.8 and 35.7 C below freezing (G1
  results, lines 64-65; `table.json`, `histories[].tempK` 239.35 and 237.45 where
  `inPhase9Roster` is true).
- **Result.** 43.61193 and 29.54744 against 87.45272, overpredicting more at high ambient
  supersaturation (G1 results, lines 10-16, 34-36, 56-65 and 153); by the gate rule, "From 20 to 50
  the cold regime becomes a named lead" (program plan, line 61).
- **Checks.** Fairness and numerical checks are in its notes (G1 results, lines 3-6). Unresolved:
  "That reading is not robust: moving the six histories by one stated supersaturation or
  starting-radius range puts M1 prism at 17.0 to 17.5 or M1 basal at 63 to 72" (lines 14-16);
  "These histories do not separate slow surface kinetics from a constant bias" (line 80); the
  stated conditions "are not one consistent public set" and a governed correction is owed (program
  plan, lines 3164-3173); "M1 at these temperatures is a prescription" (line 3174). The
  correction, recorded on 2026-12-06 from the 2016 paper, finds that the 2020 table reprints that
  paper's analytical column while its own analysis used the modeled one. At G1's -33.8 C pair,
  two of the six histories, that is 14.5% against 17.0 +/- 1.1, beyond the one-range move above;
  the four at -35.7 C use 28.6% in both
  ([correction](../../research/phase10-levitation-conditions-correction.md), "What this changes
  for Phase 10").
- **Next discriminating experiment.** Rescore the -33.8 C pair at the 2016 analysis value, 14.5%,
  with its forecast written first (not registered); then the 28.6% histories as "the test of the
  kinetics" (lines 3162-3163). That was WP5a, dropped with WP5 at G4 (line 64).
- **The agent's reading.** Not yet a lead: its score does not separate kinetics from rate scale,
  and two of its six histories have published supersaturations further apart than its robustness
  check moved them, so its result has no settled scope and uncertainty yet.

## What the instrument measurements mean for every lead

These measure the instrument and are not leads; consequences are in the records' words.

- **Goal 1, G2: oracle transport against closed-form answers.** At the six marks transport is
  +4.3% to +8.2% under v6 and on v7's single total, and growth -31.6% to -18.2% under v6
  ([WP1](../../evidence/phase10-known-answer-v1/README.md), lines 21-32; WP1b, lines 35-48): "G2
  does not pass ... every later 3D result carries its policy's recorded error, and WP8 stays
  closed" (gates table, line 62). For the leads: all are v6 growth numbers, and none can be rerun
  under v7, which refuses their options and timeline events (decision 0064, lines 242-243).
- **Goal 2, G1: published kinetics against measured histories.** 43.61 and 29.55 against 87.45;
  "the cold regime is a named lead" (line 61), which lead 8 reads, by the criterion, as not yet a
  lead.
- **Goal 3: a hollow's survival range on a grid that resolves the kinetic length.** "Dropped at G4
  on 2026-12-01 with WP5b" (program plan, lines 21-25). For the leads: lead 1 is not restated as "a
  supersaturation range a two-step laboratory experiment could test" (decision 0063, lines 175-176).
- **G3: the accelerated oracle.** Plain over accelerated relaxation wall time is 6.464029465563995
  (line 63): "it opens nothing: WP8 stays closed unless the maker opens it. Test (iii) did not match
  on c00625, so K5 waits for the maker". For the leads: WP8's deciding warm pair and "The cold
  core-and-tip lead on a fine grid" stay unrun (program plan, lines 2913-2915).
- **G4: the axisymmetric solver.** V1 growing reads +2.50% and +3.27% at 16 cells per radius against
  2%, met by V1b at 32 cells; hollow depth differs by 18.69% between 0.1 and 0.05 µm at 8 s (V4); on
  marked case C at 0.04375 µm V5's `uniform-facet` arms grow 1.0242 and 1.0154 of the oracle's
  geometric mass growth, but "V5 does not test the rule V4 found not to converge" (line 64). "WP5
  and WP6 are dropped by name and January holds one question, which rule for stepped surfaces
  converges". For the leads: no resolved-grid test of any lead runs in this program.
- **G5 and the corner follow-up: stepped-surface rules.** Hollow depth differs by 16.13% under
  `all-top` and 35.84% under `slope` (line 65): "No registered rule converges: a numerical finding
  for G6 about these lattice rules in `solver-axi`, not a lead". `corner-basal` reads "not
  converged": between 0.1 and 0.05 µm at 8 s `D` differs by 20.28%, `L` by 6.48% and `R0` by
  -0.39%, and its isolation reads "like all-top"
  ([corner follow-up](../../evidence/phase10-axisymmetric-corner/README.md), lines 25-47); "it says
  nothing about attachment at kinks on ice, nor about the 3D oracle's rough pixels" (lines 68-70).
- **For every lead.** Decision 0063 recorded the risk beforehand: "A surface rule built from facets
  and steps may not converge as cells shrink, because on a grid one cell is one step. If gate G4
  shows that, the main January science does not happen and the finding also bears on the 3D
  oracle" (lines 186-188). Leads 1 to 7 were all grown on the 3D lattice.

## Negative and unresolved results

Each lead's unresolved checks are listed under it; these are the other negatives on record.

- The August verification package stays a completed negative milestone (charter, line 435).
- Forecasts: group-to-survival 6 of 9 (front-forecast plan, line 87); the retrospective six-layer
  and enclosed-size rules gave 18 and 15 false negatives and one false positive each among 148
  cases (review, line 41); pre-terminal forecasts scored 10 of 12 and 11 of 12, both missing the
  -6 C fixed-0.005 width-3 6 s case (line 43).
- Warm: the high-supply suppression prediction failed, as 5 to 3 s of preparation at fraction .10
  did not remove persistence
  ([onset follow-up](../../evidence/hil-onset-followup-2026-11-13/analysis/README.md), lines 16-24);
  at -3.5 C none of 16 fixed-fraction histories retained originals (review, line 34).
- Cold: 26 of 28 transfer forecasts matched and seven cases had no observed plateau exit (review,
  line 13); the six-site pattern "disappears at 3.15 µm in all 28 tested alternate cases"
  (front-forecast plan, line 103); C0's tip-9 comparison and the thick-seed tip-18 cohort are
  unavailable (BLD plan, lines 956-958; C1, lines 59-62).
- History: no continuing rate advantage, and the normal-pressure later halves tie (H1, line 28).
- Numerical failures, preserved, not null results: three double-pressure rows at a rough-site zero
  crossing ([diagnosis](../../evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json),
  keys `outcome` and `mechanism`); `gd21-bld-w3-pDouble-early20-w3` at 34.45725867784839 s (BLD
  plan, lines 960-964); a cooling row at fraction .10 (October 21 history, lines 92-93). Decision
  0065's completion passed WP3's test (iv) (WP3, line 40); no rerun is recorded.
- G1's forecast F3 missed: one of the 16 held-out constants, 0.00768 with 716d held out, fell
  below its range of 0.008 to 0.0095 (G1 results, line 141). Separately, a barrier law with
  `A = 1`, an arm "added after the G1 numbers were seen" that "decided no forecast", scored 7.7
  times worse than one constant on all sixteen histories and 23 times worse on the six (lines
  75-79).
- Untested, not rejected: the window `F`, the basal law on facing cells and any other law on corner
  cells (program plan, lines 3075-3077).

## Pending results and open decisions

- **WP0's long run.** No longer pending. The maker handed its closeout to this program on
  2026-12-06 ("Hand it over"), and it was read that day under the registered protocol: block C's
  prediction is missed (lead 1), and the binary split is reproduced at neither fine thickness, so
  the timing bisection stays closed (lead 6). The campaign's decision 0061 preservation is
  `hil-central-filling@2026-11-11` ([preservation plan](../plans/phase10-program-preservation-dec01.md),
  section E). Blocks A and B of the [central-filling plan](../plans/hil-central-filling-nov11.md)
  were read on 2026-12-06 under the program's WP7 lead 1 protocol: block A's prediction is missed
  and block B's is met, which leaves lead 1's narrowing unchanged (lead 1).
- **Lead 2's saved-field read.** Registered 2026-12-05 and run 2026-12-06; G6's reading and the
  scope sentence are under lead 2.
- **Waiting for the maker** (program plan, Open questions). K5 no longer waits: it ran on
  2026-12-06, after the maker's "Yes, run K5". Under the balance policy the growing ball meets its
  time-to-size check (e = +0.0317), and its matched v6 control stopped at the contact guard before
  reaching size. The maker accepted it as read the same day
  ([K5 results](../../evidence/phase10-known-answer-growth-v1/README.md)). It is numerics
  verification with test hooks, not a lead. WP8 (lines 4240-4243): recommended closed; its warm pair needs decision 0059's
  width option, which v7 refuses. January's transport candidate and the `slope` reading (lines
  4261-4274): an overrule could withdraw G5's reading or `slope`'s. Readings to overrule (lines
  4287-4290): "None changes G4's consequence for January." The detached worktree (lines
  4244-4250): a local prune. None of these three changes a lead. On 2026-12-06 the maker wrote
  "don't ask me anymore, proceed until i tell you to stop", and the agent's recommendations now
  apply to all four: WP8 stays closed, January gets no transport candidate, neither reading is
  overruled, and the detached worktree was retired that day without a prune, its output moved
  rather than deleted (program plan, Plan changes). The 2016 levitation paper (lines
  4251-4260) no longer waits: the agent read it on 2026-12-06 from the Internet Archive's copy of
  the publisher's PDF, and lead 8 carries the correction it supports. G6 was decided on
  2026-12-08 (the "Decided at G6" note at the top). Still the maker's: whether either outside draft is sent,
  and by whom (lines 4178-4180); the agent sends nothing outside the project.
- **The two outside drafts** (WP7, lines 2898-2902). The Eq. 3.35 note is drafted at
  [eq-3-35-erratum-note.md](../drafts/eq-3-35-erratum-note.md); nothing is sent. The levitation
  note, which waited for the source correction, is drafted at
  [levitation-comparison-note.md](../drafts/levitation-comparison-note.md) (2026-12-06); nothing
  is sent.

## Sources

| Area | Records |
|---|---|
| Governance | [charter](../../project%20charter.md), lines 431-441; [decision 0062](../decisions/0062-continue-phase10-exploration.md); [decision 0063](../decisions/0063-adopt-phase10-instrument-and-measurement-program.md); [decision 0064](../decisions/0064-add-boundary-pixel-balance-surface-policy.md); [decision 0065](../decisions/0065-add-event-stepping-accelerated-relaxation-and-rough-site-completion.md); [program plan](../plans/phase10-two-month-program-nov30.md); [PROGRESS](../PROGRESS.md) |
| Warm lead, forecast and pressure | [review, November 26](../plans/phase10-review-nov26.md); [front-forecast plan](../plans/hil-front-forecast-nov26.md) and [results](../../evidence/hil-front-forecast-2026-11-26/results.json); [warm refinement plan](../plans/hil-warm-refinement.md); [supply-onset plan](../plans/hil-supply-onset-nov13.md); [W4 findings](../../evidence/hil-results-review-2026-11-11/warm/findings.md); [BLD plan](../plans/hil-bld-growth-dynamics-oct21.md); [central-filling plan](../plans/hil-central-filling-nov11.md); [WP0 fine endpoints](../../evidence/phase10-wp0-fine-endpoints-v1/README.md); [onset follow-up](../../evidence/hil-onset-followup-2026-11-13/analysis/README.md); [November 17 analysis](../../evidence/hil-onset-pressure-2026-11-16/analysis-nov17.json); [failure diagnosis](../../evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json) |
| Cold lead | [October 18 cold](../../evidence/hil-results-review-2026-10-18/cold/findings.md); [October 21 cold](../../evidence/hil-results-review-2026-10-21/cold/README.md); [C1 findings](../../evidence/hil-results-review-2026-11-11/cold/findings.md); [exploration plan](../plans/hil-exploration-nov18.md); [lead 2's saved-field read](../../evidence/phase10-lead2-saved-field/README.md) and its [review](../../evidence/phase10-lead2-saved-field/review.md) |
| Facet, seed and history leads | [facet readout](../../evidence/hil-results-review-2026-10-21/facet/README.md); [seed notes](../../evidence/hil-results-review-2026-10-18/seed/notes.md); [domain-seed plan](../plans/hil-domain-seed-oct19.md); [H1 findings](../../evidence/hil-results-review-2026-11-11/history/findings.md); [October 21 history](../../evidence/hil-results-review-2026-10-21/history-pressure/README.md); [adaptive discovery](../plans/post-phase10-adaptive-discovery.md) |
| Instrument | [WP1](../../evidence/phase10-known-answer-v1/README.md); [WP1b](../../evidence/phase10-known-answer-balance-v1/README.md); [WP3](../../evidence/phase10-oracle-modes-v1/README.md); [G1 results](../../evidence/phase10-kinetic-sphere-v1/README.md), its [source currency](../../research/phase10-wp2-source-currency.md) and the [levitation-conditions correction](../../research/phase10-levitation-conditions-correction.md); [V1 to V3](../../evidence/phase10-axisymmetric-v1/README.md); [V1b](../../evidence/phase10-axisymmetric-v1b/README.md); [V4](../../evidence/phase10-axisymmetric-v4/README.md); [V5](../../evidence/phase10-axisymmetric-v5/README.md); [G4 review](../../evidence/phase10-gate-g4/review.md); [January](../../evidence/phase10-axisymmetric-jan/README.md) and its [review](../../evidence/phase10-axisymmetric-jan/review.md); [corner follow-up](../../evidence/phase10-axisymmetric-corner/README.md) and its [review](../../evidence/phase10-axisymmetric-corner/review.md) |
| Outside drafts | [eq-3-35-erratum-note.md](../drafts/eq-3-35-erratum-note.md); [levitation-comparison-note.md](../drafts/levitation-comparison-note.md) |

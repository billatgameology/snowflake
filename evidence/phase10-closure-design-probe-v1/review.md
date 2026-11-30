# Review record: proposed decision 0064 and its design probe

Two passes on 2026-11-30, both before the draft was committed. The author is Claude Fable 5.2.
Every reviewer ran on Claude Opus 5.5 with no shared context with the author or with one
another, read-only on the repository, with scratch output outside it. Reviews are not reviewed
again; what was changed after each pass is listed, and the last section says what nobody
checked.

## First pass: five reviewers, thirteen challengers

Five reviewers each took one view of the first draft: the derivations, the quotations and
authority, the numbers, the probe's code, and an adversarial reading. Each finding above minor
went to a separate challenger told to refute it, up to six per reviewer; three of the
adversarial reviewer's nine substantive findings were not challenged. 40 findings: 2 blockers,
14 significant, 24 minor. No reviewer found a quotation that does not match its source or an
error in the algebra; of the numbers, two were loosely stated and one characterisation was
overstated, all three minor and corrected.

What they executed themselves:

- *Derivations.* A flat-facet script of their own, written before reading the record's
  derivations, which matched `planar.json` to the printed digits; a lattice-ball area count;
  the conversion of the pinned 0.3858 diagnostic.
- *Numbers.* A rebuild of every number in the record, the probe page and the plan and progress
  edits from the raw probe files and the registered table, with no use of `summarize.mjs`
  (`summary.json` then agreed exactly); a re-run of the flat-facet probe and one static body,
  byte-identical.
- *Quotations and authority.* All 37 quotations by script; the monograph's printed pp. 204, 205
  and 208 as page images and pp. 207 and 209 as extracted text; pages 8 and 9 of the 2008
  paper, rendered; the cited line numbers and the code facts about defaults, refusals and
  checkpoint formats.
- *Probe code.* A line-by-line comparison of the probe's smoother, domain, shell and control arm
  with the solver and the harness; a re-run of three growing balls through an instrumented
  copy, whose summaries were bit-identical.
- *Adversarial.* A re-run of the flat-facet probe and two static bodies, by value; a
  decomposition of the growing-ball means from their step records.

**A run outside the registered harness.** The probe-code reviewer also drove the project's
solver itself, with its test hooks, on the seven concave bodies in a scratch script. It
reported the probe's control arm matching within 3.2e-9 in transport and 1.1e-15 in growth,
with the same sweep counts, the same negative-exchange counts (108 for the groove and 25 for
the pit at `alphaHK` 0.01) and the same split inside the opening. Decision 0063 item 4 limits
the hooks to one named harness and to the closed-form cases, so that run is not an artifact:
nothing of it is retained, and it is cited nowhere as evidence. It is recorded here because it
happened and because it is the only check of the control arm on a concave body. The second
pass was told not to repeat it.

### Findings and what was done

Severity as the reviewer gave it; the challenger's verdict in brackets where there was one.

**Derivations**

1. Significant [partly]. The rounded-surface error was shown only at two radii, not at the size
   where it settles. *Done:* an area count was added to the probe (0.955, 0.918, 0.906, 0.898 of
   the sphere's area at radius 12 to 96) and the record states it, with the challenger's
   correction that the flux error is that deficit times the kinetic share and does not tend to
   −10% as a ball grows at a fixed coefficient.
2. Minor. The continuum reference of the flat-facet probe puts its surface at the centre of the
   first vapor row, and the record did not say so. *Done:* stated on the probe page;
   `planar.json` now also carries the comparison with the surface on the attached face; the
   record's finding 1 uses the moving facet.
3. Minor. “0.75 to 0.87 of the surface law” mixed two measures. *Done:* reworded.
4. Minor. `[20]` also covers pairs that are not adjacent, and “ice area” should read projected
   facet area. *Done:* item 3 labels those pairs P4 and uses the corrected term; the area count
   shows none occur on a convex ball.

**Quotations and authority**

1. Significant [confirmed]. F18, F19, F20 and F24 covered rows the probe had already run, while
   the text said nothing was forecast for those rows. *Done:* F18 to F23 are for the 23 unprobed
   rows; F19 lists the two probe-known marks apart; F24 says which rows are unprobed; the
   marking rules name fields and denominators.
2. Significant [confirmed]. On acceptance the charter would have said “never an identity” in one
   place and “by construction” in another, and two spec passages were missing from the list of
   texts to qualify. *Done:* one sentence of §2.4 and the last clause of §2.5 are scoped in the
   exact charter changes; the added paragraph states the condition on the unit factors; the
   list is extended.
3. Minor. Two charter passages the proposal relies on were not quoted. *Done:* quoted, with a
   sentence on how the policy enters the program.
4. Minor. The cell-value part of the standing warning was not answered, and `AGENTS.md` was
   missing from the texts to amend. *Done:* Decision item 4, “Against the standing warnings”;
   `AGENTS.md` added to the list.
5. Minor. Two caveats on the source reading: the monograph's own stencil ratio fits this
   project's lattice, and the 2008 paper supports the fill side directly. *Done:* both stated;
   the charter text says the values match the source's stated convention.
6. Minor. Decision 0009 was characterised slightly wrongly. *Done:* reworded.
7. Minor. `legacy-v3`'s accuracy was overstated. *Done:* both bands quoted.
8. Minor. The proposed charter paragraph omitted the refusal of timeline events. *Done:* added.
9. Minor. The probe folder had no manifest entry. *Done:* pinned before the commit.
10. Minor. The probe's status was worded three ways. *Done:* one wording: probe values that give
    the forecasts a basis, never results of the oracle.

**Numbers**

1. Significant [partly]. F19 said G2 “reads recorded”, but the harness's verdict field would read
   `domain-change-above-one-point` if F24 holds. *Done:* F19 forecasts `gateG2.worstBand`, F24
   names `gateG2.verdict`, and the record, plan and progress index say G2 still does not pass.
2. Significant [confirmed]. As quotations and authority 1.
3. Minor. The marked ball's 5.004% was printed as +5.00%. *Done:* written in full, with the
   margin noted.
4. Minor. The marking rules of F20 and F26 left room for judgment. *Done:* F20 has an unrounded
   inclusive bound; F26 is marked on K5's registered check.
5. Minor. The non-regression criterion binds only on the perfect absorbers. *Done:* said in item
   7; see the adversarial reviewer's second finding.
6. Minor. Two ranges mixed measures. *Done:* reworded with the probe's own ranges.
7. Minor. “About 2,500 grown” and “+19% to +47%” were loose. *Done:* corrected.

**Probe code**

1. Significant [partly]. The growing ball does not show the centre placement to be “the right
   place on average”. *Done:* as the adversarial reviewer's first finding; the phrase is gone.
   Not adopted: per-cycle means, which depend on where a cycle is cut; the two factors now on
   the probe page carry the same information.
2. Significant [partly]. F26 did not say which statistic is marked. *Done:* restated as K5's
   registered check, with the probe's window in its basis.
3. Minor. The end-of-run area at `alphaHK` 0.1 depends on the phase of the fill cycle. *Done:*
   the mean is quoted there.
4. Minor. As derivations 2.
5. Minor. The face-placed variant was not in the flat-facet probe and its compact ball was not
   mentioned. *Done:* it is in the moving-facet probe; its compactness and effective
   coefficient are stated.
6. Minor. The control's growing ball at `alphaHK` 1 is inflated by cells the oracle's hole-fill
   rule would recover. *Done:* stated.
7. Minor. Two readings were properties of the rule, not findings. *Done:* “by construction”.

**Adversarial**

1. Blocker [partly]. The record rested the placement of the kinetic condition on a growing ball
   that adds no independent information, and left out the run that cuts the other way. *Done:*
   the probe gained the test the reviewer asked for, a flat facet moving through twelve fill
   cycles against a sharp surface at the mass-equivalent position: the centre is exact and the
   face lags by 0.8% to 2.6%. The growing balls are reported in full with their two factors and
   are no longer cited as support. The record calls the placement a modelling choice and lists
   the face-placed variant as an alternative the maker may prefer.
2. Blocker [partly]. The acceptance criteria could not fail. *Done:* item 7 separates checks
   that hold by construction from tests that could reject the rule, labels the non-regression
   guard as a guard, adds an absolute 10% bound on the twelve finite-kinetics ball rows of
   radius 12 and 24, keeps K1's registered trend, drops a clause the guard implied, and lists
   what is accepted untested. Not adopted: a 5% bound, which would have been set with the
   probe's values in view; and a production-kinetics comparison against a finer grid, for
   which no reference exists before the axisymmetric solver.
3. Significant [partly]. The forecasts looked more independent than they are. *Done:* F19's
   basis says it follows from F20; the ball's margin and the fallback's value are given.
4. Significant [confirmed]. WP8 and the carried offset were not stated, and “would probably pass
   G2” ignored K4. *Done:* the first cost in Consequences; the alternative reworded; a sentence
   in the plan's WP1b.
5. Significant [confirmed]. As quotations and authority 2.
6. Significant [partly]. As quotations and authority 9; the reviewer ran the integrity test and
   saw it fail on exactly the probe's files.
7. Significant [not challenged]. The rule and its thresholds were chosen after the probe, and
   “no factor is tuned” could not be enforced. *Done:* the forecasts and the probe page say so;
   item 7 bars proposing a face-placed variant on the strength of static rows.
8. Significant [not challenged]. As derivations 4; and “the derivation decision 0009 asked for”
   overreached. *Done:* reworded to the flat-facet part, with the planar evidence named as the
   probe's.
9. Significant [not challenged]. The effect on the warm lead and on V5 was understated. *Done:*
   a consequence on the warm lead; item 8 leaves the policy for K5, V5 and WP8 to the maker.
10. Minor. The source-currency check should precede the freeze. *Done:* the record says the
    areas rest on the lattice's geometry and the sources are corroboration; the unread sources
    are listed.
11. Minor. Growth runs take more interface steps. *Done:* added.
12. Minor. Three places likely to be misread. *Done:* new title, an “In short” paragraph, the
    G2 and WP8 consequence first, and the tests that could reject the rule set apart.

## Second pass: a bounded follow-up on the repairs

Three checkers read only what had changed: the placement evidence, the acceptance tests and
forecasts, and the charter text and quotations. Each was told the two blockers and asked whether
they were resolved. The first blocker was judged partly resolved by the placement checker and
resolved by the charter checker; the second partly resolved by the acceptance checker and
resolved by the charter checker. None found a blocker. 27 findings: 9 significant, 18 minor,
all of scope, wording or consistency. All were applied, and no third pass was run.

What they executed themselves:

- *Placement.* Its own derivation of the moving flat facet before reading the probe, then its
  own solver for it (a dense solve of the stencil's fixed point with a different prism
  orientation), which matched all 24 cases of `moving-facet.json` to 1e-12; a re-run of the two
  added probe parts, byte for byte; the area count's site and boundary counts against the
  registered table.
- *Acceptance.* A table of every probe rule on every static row against the registered table,
  with the probe's other rules used as stand-ins for a wrong rule. Test (a) rejects the
  per-contact rule; (b) rejects it and both opposing-pixel rules; (c) rejects the opposing-pixel
  rules and the face-placed variant; the fallback rule with area 1 passes all three.
- *Charter and quotations.* All 35 quotations by script; the four proposed changes applied to a
  scratch copy of the charter and the result read for consistency.

### Findings and what was done

**Placement**

1. Significant. “The moving facet already does” decide the placement: true only of flat facets
   with a constant coefficient. *Done:* the alternative now says so and offers the maker a
   second arm.
2. Significant. The 88% to 91% share does not cover the marks. *Done:* both shares are quoted,
   the face-placed variant's two probed marks are cited, and the reading is scoped to flat
   facets, with curved bodies and production kinetics untested until K5.
3. Significant. The face-placed variant's lag was quoted at the probe's arbitrary far-plane
   distance. *Done:* the formula is given, with the checker's estimate of about 4% at the marked
   ball's scale (from the formula, not a run), and the choice is stated as which reference
   governs.
4. Significant. “Exact, also while they move” was unscoped. *Done:* scoped to a constant
   coefficient in the probe's copy of the stencil; second order otherwise.
5. Minor. “Favour it by construction” was too strong. *Done:* reworded.
6. Minor. “Exact over the cycle” could be read as exact at every instant. *Done:* each row's
   fill time.
7. Minor. A mean of a product is not the product of the means. *Done:* “≈” on the probe page,
   with the difference stated.
8. Minor. The face-placed variant's effective coefficient differs by class. *Done:* both given.

**Acceptance**

1. Significant. No rejecting test tells the prism area `2/sqrt(3)` from 1. *Done:* listed under
   what is accepted untested, with what that value rests on.
2. Minor. “Under 0.1 point in the probe” covered six of the sixteen rows. *Done:* said.
3. Minor. The allowance at `alphaHK` 0.01 starts at 19 points, not 20. *Done:* corrected.
4. Minor. Test (d) cannot reject anything. *Done:* moved out of the rejecting tests.
5. Minor. Test (c) did not say which rows it reads, and its perfect-absorber half is a guard.
   *Done:* said.
6. Minor. The radius-6 rows were left out of (b) without a reason. *Done:* the reason and the
   probe's value there are given.
7. Minor. F26 could not be marked without judgment. *Done:* a compactness threshold, the
   corrected radius, and a rule for closing it as not tested.
8. Minor. F19 had a lower confidence than F20, which implies it. *Done:* raised.
9. Minor. The record said both to fix and to stop when an existing test fails. *Done:* stop.

**Charter and quotations**

1. Significant. The record cited this file before it existed. *Done:* this file.
2. Significant. The manifest pins were still missing. *Done:* pinned; the integrity test passes.
3. Significant. The proposed charter limit was narrower than Decision item 8. *Done:* the charter
   text now names protocols committed in the plan and a registered roster for growth runs.
4. Significant. Only one of the two standing warnings is scoped to the aggregate path. *Done:*
   corrected; the ledger warning is answered on its own terms.
5. Minor. “The two paragraphs above” pointed at the wrong paragraphs. *Done:* they are named.
6. Minor. The charter text called all three areas derived. *Done:* corrected.
7. Minor. The §2.4 rewrite dropped `legacy-v3` from its scope. *Done:* restored.
8. Minor. The Charter-impact line and the paragraph's keep-list were incomplete. *Done:*
   completed.
9. Minor. The record's account of its first review was a little flattering. *Done:* reworded.
10. Minor. The progress index offered only accept or reject. *Done:* the other options are listed.

## Not checked by anyone

- The oracle under the proposed policy. None exists.
- The print edition of the monograph and the 2013 journal paper.
- The maker's words in the Status line, which are in the session and in no file.
- Whether an existing test fails once `core/src/libbrecht.ts` gains a policy name. The exact
  `npm test` was not run for this draft, which changes no workspace code.
- Production kinetics, growth on the oracle, and the geometry of the openings in the completed
  exploration evidence.

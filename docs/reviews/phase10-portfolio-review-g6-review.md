# Review of the Phase 10 portfolio review for G6 and the Eq. 3.35 erratum draft

**Verdict.** Revise before the maker reads it: one blocker (recommendation reason 3 is contradicted
by the records' own next experiments), nine should-fix items in the portfolio review and three in the
erratum draft; the numbers are copied correctly except the one scope error under S2, links and Rule 7
are clean, and the erratum draft is technically sound and correctly framed.

## Provenance (Rule 10)

- Reviewer: Claude Sonnet 5.5. No shared conversation with the author (Claude Opus 5.5); I saw only
  the brief, the repository and the files named. Development evidence only; this review grants no
  gate or validation credit.
- Read: both documents in full; charter Phase 10 (lines 431-441); the program plan's gates table,
  Open questions and every cited line range; PROGRESS (Current state, Next step); the November 26
  review; the front-forecast, warm-refinement, central-filling, domain-seed, exploration-nov18,
  adventures, supply-onset and pressure-check plans; the W4, C1, H1, October 18/21 cold, facet,
  seed, history, G1, WP1, WP1b, WP3 and corner records; decisions 0062 to 0065 (cited lines);
  libbrecht-parameters, the stretch register, findings ledger, both research records and
  `spherical-reference.ts` and its test.
- Re-executed: a link resolver (all relative links and fragments in both files); a verbatim-quote
  search of every quoted string against the tracked corpus; `node scripts/lint-rule7.mjs --file`
  on both files; a lookup of the six registered G1 histories in `table.json`; PyMuPDF renders of
  the book pp. 98 and 101 and the 2013 paper p. 5 from the local PDFs (sha256 match the draft's).
  Scripts are under the session scratchpad `wp7/review`.
- Not re-executed: any readout, run, solver or test; the numeric table values behind the
  evidence READMEs (copied, not recomputed).

## 1. Numbers

Every number I traced to its locator matches (value, units, scope), including the lead tables, G1
to G5 readings, WP1b 0.60 to 0.79, F31, the corner follow-up pairs, and the draft's 0.10797279,
1.18947162, 1.01965991 and 3.7539e-N series. Line locators checked all resolve to the quoted text.
Discrepancies: S2 (G1 temperature range), S4 (W4 "more"), S9 (F3 and the A = 1 arm joined). All 70-plus
quoted strings were found verbatim in a tracked record (two misses are the document's own labels).

## 2. The criterion

All five parts are present for leads 1 to 4 as the document defines "promising with a recorded
unresolved check". Leads 2 and 3 are flagged as possibly one effect; leads 1 and 4 (both a retained
prepared state with unknown carrier) are not, see S8. Lead 6 (part of 1), 7 (configurations of 1) and
8 (not yet a lead) are correctly not counted; no numerical finding or negative result is presented as
a lead. Blocker B1 and S5 to S7 bear on whether "every part supported" holds as stated.

## 3. Completeness

No lead, negative result or pending item in the gates table, Open questions or PROGRESS is missing.
Omitted detail inside leads: supply-onset's timestep shift (S3), the A/B (36-row) analysis step in
the central-filling plan that is still unchecked (Note 1), BLD's tall -8.5 C timestep sensitivity
(Note 2).

## 4. Rule 13 and claim boundary

No physical, validation, held-out or causal-in-nature wording found. The recommendation overreaches
once: B1.

## 5. Erratum draft

Verified from page renders, writing alphaHK for the attachment coefficient and X_0/R for the
diffusion term: book Eq. 3.35 prints (alphaHK + X_0/R)/(X_0/R) (p. 100); the 2013 paper's Eq. (29)
prints (alphaHK + X_0/R)/alphaHK, with the diffusion term defined as X_0/R after Eq. (26) (p. 5);
Eq. 3.25 (p. 97) shows X_0/R; the bibliography (PDF p. 518) names [2013Lib1] as ID-174806. The
opposite-direction statement is correct (printed gamma minus one is a/x against x/a). Framed as a
contradiction with the cited source, no priority claim, no email address (zero "@"), "nothing has
been sent". Research record, parameters and ledger locators match. Should-fix: E1 to E3.

## 6. Links and 7. Rule 7

74 and 19 relative links resolve; no missing fragment. Rule 7 lint: clean on both files.

## Blocker

**B1. Reason 3 of the recommendation (lines 54-59) is contradicted by the document's own leads.**
Text: "More exploration would add configurations, which do not count, while each main unresolved
check waits on the instrument". Lead 2's next experiment is a saved-field read of existing
snapshots (C1 line 86: "next low-cost analysis"), no instrument involved; lead 3's tall-seed arms
are N64 rows on the existing stepping (decision 0063 forecloses only "further fine-grid rows");
lead 1 waits on an executor or the maker, not the instrument; lead 4's waits on a state-intervention
contract. Discriminating experiments are not "configurations". Replace with what the records support:
the next experiments are unregistered, cost-bearing choices, and closing at G6 leaves them to the
maker's later registration; or drop reason 3.

## Should-fix

- **S1.** Line 20 "Every lead number was measured under `aggregate-hv-g1h1-v6`" and line 347 "All eight
  candidates were grown on the 3D lattice": lead 8 is an equal-volume sphere scalar comparison (G1
  notes, fairness check). Change to "Every number of leads 1 to 7" and "All seven candidates grown".
- **S2.** Line 295 "six registered levitation histories at 30.9 to 35.7 C below freezing": the six
  are 725c, 725e (-33.8 C) and 805a/b/h/l (-35.7 C) (`table.json`). 30.9 to 35.7 is all sixteen.
  Write "33.8 to 35.7 C".
- **S3.** Lines 127-129 "survived every timestep, spacing and seed check it received" contradicts
  lines 116-117 (the width-3/4 split did not carry to the fine rows). Write "the early-only against
  broad contrast survived...; the width-3/4 survival split did not carry at the interim". Add to
  lead 1's unresolved list: "-5 C high-3 depth shifts 2.8 to 2.45 um under timestep halving"
  (hil-supply-onset-nov13.md, Completed readout) and W4's fine broad time to size 56.70 to 55.93 s.
- **S4.** Line 99 "the fine tips advance 1.225 µm more": W4 line 13 says "another 1.225 um" and
  line 15 says early and broad increments are equal. Write "another".
- **S5.** Lines 71-72, 245-247, 250 ("no timestep or spacing check on the committed record"): the
  domain-seed plan lines 226-231 record the October 19 CFL .025 rows: both-minus-neither +6 wide and
  +8 tall at -6.5 C, -2 and -2 at -9.5 C, identical at CFL .05 and .025, tall-minus-wide zero in the
  final windows of all eight. State this partial timestep check; "not yet a lead" may stand but on
  the shape/volume confound. Lead 3's "one seed" limit (lines 184, 191-192) likewise omits the
  same-sign tall-seed both/neither contrasts.
- **S6.** Lead 4 timestep check (lines 217-219) is on the N64, 7.547 s window; the deciding
  27.82 s, N96 numbers have no timestep check, and the normal-pressure later half is .70 um at
  N64/7.5 s but 0 at N96/27.8 s. Say so, and soften reason 1 (lines 44-46) accordingly.
- **S7.** Lead 6 table "Timestep pairs" (line 32) and line 262: front-forecast plan line 85 says the
  largest timestep gave the 12-site axial tenth group and both finer gave the 24-site lateral group
  at 4.375 s. Record that as a timestep sensitivity of the race, not only the event-stepping reversal.
- **S8.** Reason 2 (lines 49-53): lead 3 is a one-seed facet-preparation comparison, so it covers the
  starting-shape track only through its unrun tall-seed arms; say "four tracks' questions, lead 3
  in part". Add that leads 1 and 4 both retain a prepared state with an unknown carrier, as leads
  2 and 3 share preparations.
- **S9.** Line 186 "the -6.5 C quarter windows give +2, +2, +2 and -2": add "both-minus-neither";
  add the -9.5 C age-8.25 s timing difference (+2 at CFL .05, 0 at .025; facet readout lines 57-59).
  Lines 372-373: the A = 1 arm "was added after the G1 numbers were seen and decided no forecast"
  (G1 line 79); do not join it to the F3 miss.

### Erratum draft

- **E1.** The email says "A short derivation is attached"; none exists. Bracket it:
  "[attach: one-page derivation, not yet written]".
- **E2.** The body writes "alphaHK" and "X_0/R"; sent verbatim the recipient sees a symbol the book
  does not use (the book writes a Greek letter for the attachment coefficient and a subscripted
  diffusion term). Write the body in the book's notation; keep the Rule 7 note.
- **E3.** Note 3 says the cross-checks, with 0.10797279, 1.18947162, 1.01965991 and 3.7539e-N, are
  "pinned in spherical-reference.test.ts": the test pins the relations and bounds (< 1e-6), the
  numbers are from the parameters record. Attribute each number to lines 197-214.

## Notes

1. Central-filling plan's last step ("Analyze complete matched groups") is unchecked for the 36 A/B
   rows; the review names only WP0's four fine rows.
2. BLD plan lines 951-952 record a tall -8.5 C timestep sensitivity; relevant to the tall-seed arms
   proposed for leads 3 and 5.
3. The program plan's next-session list still says the 2013 paper is unread; the draft now reads it.
4. Lead 8's "named lead" (gate rule) versus "not yet a lead" is handled openly; I agree with the
   author's reading.

## Not checked

Recomputation of any evidence number; the 2013 PDF beyond p. 5 and the book beyond pp. 97, 100,
518; physical correctness of the model; the 2016 paper and 2008/2009 arXiv preprints; whether
`MANIFEST.json` pins the cited evidence; NAS records; whether the maker's gate date will change a
lead.

## Author's disposition (main session, Claude Opus 5.5, 2026-12-05)

The author checked each item against its cited source before applying it; every one held.

- **B1, applied.** Reason 3 now names each lead's next experiment with its status: lead 1's waits
  for WP0's executor or the maker, lead 2's reads saved boundary snapshots and grows nothing, lead
  3's tall-seed arms are N64 rows that the charter's stop on new fine-grid rows does not cover,
  and lead 4's needs a state-intervention contract. A new "Before G6" paragraph recommends
  registering lead 2's saved-field read now, quoting C1's "next low-cost analysis"; the program
  plan's Open questions carry it to the maker.
- **S1, applied.** "Leads 1 to 7" in the Summary and the instrument section; lead 8 is a sphere
  with no lattice.
- **S2, applied.** The six registered histories are at 33.8 and 35.7 C below freezing: in
  `table.json`, `tempK` is 239.35 for 725c and 725e and 237.45 for 805a, 805b, 805h and 805l, the
  six with `inPhase9Roster` true.
- **S3, applied.** Lead 1's reading separates the early-only against broad contrast, which
  survived its checks, from the width-3/4 split, which did not carry at the interim. A Timestep
  bullet adds the -5 C depth shift (fraction .10, 3 s; 2.8 to 2.45 µm; supply-onset plan, lines
  156-158) and W4's fine thin broad time to size (56.70347153158861 to 55.9289191088165 s).
- **S4, applied.** "another 1.225 µm", with W4 line 15's equal post-switch increments.
- **S5, applied.** Lead 5 records the final-window timestep check (domain-seed plan, lines
  229-231), and its reading now leads with the shape and volume confound. Lead 3 records the
  tall seed's both-minus-neither contrasts (+8 and -2 layers, the wide seed's signs, at both CFLs)
  and narrows "one seed" to its separate arms.
- **S6, applied.** Lead 4's domain check gives the 6/6/4 and 6/4/4 cells over the shorter window;
  the deciding N96 window's missing timestep check is a new unresolved item; reason 1 notes it.
- **S7, applied.** Lead 6 lists field and gain agreement as its check and the 4.375 s race's
  dependence on timestep and stepping mode as unresolved; lead 1's Stepping bullet adds that the
  largest fixed timestep also gave the axial group.
- **S8, applied.** Reason 2 says lead 3 answers the starting-shape question only in part and names
  leads 1 and 4 as a second pair the maker may judge one effect: three leads if either pair is
  merged, two if both.
- **S9, applied.** "Both minus neither" on the -6.5 C quarters, plus the -9.5 C catch-up timing at
  8.249595436101641 s. F3's miss is stated as its own (one held-out constant, 0.00768, below the
  0.008 to 0.0095 range) and kept apart from the `A = 1` arm.
- **E1, applied differently.** The derivation now exists: a five-step attachment in the book's
  notation, checked against the 2013 paper's Eqs. (29) to (31) and against
  `solver-cpu/src/spherical-reference.ts`.
- **E2, applied.** The email uses the book's symbols, each defined in its own sentence; the Rule 7
  note stays.
- **E3, applied.** The numbers are attributed to the parameter provenance (lines 197-214); the
  test asserts relations and bounds.
- **Notes 1 to 3, applied.** The pending section names the central-filling plan's open last step;
  lead 3's next experiment notes the tall-seed timestep sensitivity at -8.5 C; the program plan's
  stale next-session lines are corrected. Note 4 needs no change.
- **Added from the gathering stage.** The erratum notes record the reader agent's 2026-12-05
  checks: arXiv lists only v1 and v2 of the book; Crossref identifies the 2022 review; its full
  text answered HTTP 403. Item 9 records two page features left out of the email.

**Edited in the review's own text.** Section 5 and E2 spelled the book's symbol as a bare stem in
prose (Rule 7), and E2 referred to the monograph's writer with a gendered pronoun that no record
here states. The author rewrote those three lines with `alphaHK` and "the book's", without
changing what they say.

**Line numbers.** Where this review gives a line of the portfolio review itself, it means the draft
it read; applying the fixes above moved those lines. Its line numbers in other files are unchanged.

No second review: the maker asked for one non-author review per gate, and Rule 14B applies.

**Rules-and-facts challenge of the January protocol draft** (scratch, not evidence)

I could not write `findings.md`: the harness refused report files from a subagent. This text is the findings, as returned. My scratch page extracts and one rendered page image of the monograph are in `C:\Users\biao3\AppData\Local\Temp\claude\b9bb4fea776bc6e1\ec92fa2b-049f-4a62-925c-c3d0369768ff\scratchpad\jan-protocol\challenge\rules\`.

**Model and context.** Claude Sonnet 5.5, a non-author with no shared context beyond the task text. I read the repository and the probe and drafter folders myself. No repository file was edited, and nothing was re-run.

**Verdict: no blocker.** There are nine should-fix items (S1 to S9) and six notes (N1 to N6). Every quotation I checked is verbatim. Every number I traced matches its source, except for the S3 attribution. I found no bare `alpha` or `beta`, no `Math.random`, and no physical or validation claim in the draft.

## What I checked

**Quotations.**
- The WP4 January item and its Check sentence (plan lines 1985–1998) and G5's row (line 65) are verbatim.
- The G4 row, the design note and the V4 protocol were read in full.
- The note's "If both probes read like `v4t`, transport goes to the maker before any code" is quoted faithfully.

**Decision 0063 and the charter.** I read items 1, 3, 7 and 8, the Consequences, and the charter's Phase 10 clause. See S1, S2 and N1.

**V4 numbers** (`evidence/phase10-axisymmetric-v4/README.md` and `table.json`):
- v4t pairs from 0.1 to 0.05 µm at 8 s are `D` 18.69%, `L - 4 µm` 11.38% and `H0 - 4 µm` -14.12%. I recomputed the last from `H0` 4.741856 and 4.650087 µm.
- v4u pairs are `D` 3.47%, `L - 4 µm` 0.73% and `H0 - 4 µm` -2.95% (recomputed). Its 4 s `D` pair is 6.38%.
- v4k pairs are 0.24%, 0.018%, 1.03% and 0.056%.
- The twelve control rows (v4d excluded) sum to 1879.92 + 1661.94 + 1014.62 + 372.42 = 4,928.90 s. v4t-0p05 took 31.3 min.
- The NAS manifest `docs/nas-assets/manifests/phase10-axisymmetric-runs/2026-12-01.json` lists the field and events files of all thirteen V4 rows.
- `core/src/libbrecht.ts` has sha256 `d18d3086…`.
- The `solver-axi` floor in `runner/test/suite-integrity.test.ts` is 10, so "10 to 11" is right.

**Probe numbers** (`compare.log`, `gsource-0p4.log`, `selftest.log`, `batch.status`):
- Every cited pair and line number matches. That covers lines 33–36, 71–74, 112, 138, 150, 223–226, 261–264, 305–306, 309–312, 345–347, 352, 366, 380, 436 and 484.
- The 168.5 ms figure equals 134.47 s over 798 solves. The 4 of 320 rounded-to-zero inputs and the 13 of 15 cells at 0.4 µm also match.
- Margins: the minimum is 3.20 µm on `all-top` rows and 2.80 µm on `slope` rows.
- I recomputed the forecast arithmetic for F51 to F55 and F58 and it agrees:
  - F51's threshold is 0.1188 µm and F53's is 0.0757 µm.
  - F52's admitted multiples are 0.68–1.25, 0.72–1.42 and 0.24–1.32, with repeats of 16.64%, 13.38% and -8.85%.
  - F54's multiples are 0.37–2.76, 0.49–3.03 and 0.24–1.30, with repeats of 22.88%, 15.07% and -8.96%.
  - F55 reads 3.9, 2.3, 5.4 and 10.7%, and F52's midpoint is 11.08%.
  - F58's 2.3 to 2.5 core-hours comes to 2.33 to 2.47 by my sum.
- Roster and commands: 8 + 12 = 20 rows, 15 coarser rows in the sixth process, and the command block's line numbers match the prose.

**Rule 12 and source currency.** I used page text, plus one rendered image of PDF p. 213 of `research/1910.06389v2.pdf`, and the research records.
- [M] p. 54 gives 0.37 nm basal and 0.39 nm prism. [M] p. 198 calls `a` "the size of a water molecule". [M] p. 232 carries the supersaturation caveat on the step-velocity measurements.
- [M] p. 213 gives x_surf ≈ 10 nm (read on the rendered image) and calls the measurements "quite poor", possibly different per facet.
- `research/1509.08543v1.md` has 14 nm for arXiv:1512.03389, about 10 nm at -8.4 C for arXiv:1509.06609, and a ≈ 0.3 nm.
- `research/libbrecht-papers-extracts.md` (3D, 8D) has about 100 nm on a prism facet at -14 C with a large stated uncertainty, and about 20 nm in a quasi-liquid layer.
- The claim that g = u·tanh(1/u) rises with x_s holds (derivative checked). So "10 nm is where the facet law acts most" is right.

**Algebra.** g + (1−g)a equals 1−(1−a)(1−g), and the Jacobian coefficient is c + (1−g)·alphaHK_facet·sigma0/s, both as drafted.

**Rule 7, `Math.random` and Rule 15.** The draft, the probe `.mts` files and the drafter files are clean. The probe folder is 2.0 MB over 75 files with no bulk payloads, so decision 0061 does not block committing it.

## Should-fix

**S1. The agent resolves the maker's gate itself.**
- The note says transport "goes to the maker before any code". The draft reads that as before any *transport* code and builds now, with the maker free to overrule.
- This is disclosed and matches the V1b precedent, but V1b also said what is lost if the maker holds the reading. Add one sentence: if the maker asks for the transport candidate, it needs its own registration, and nothing registered here changes.
- Confirm the commit actually writes the "Open questions" entry. The draft only points at it.
- The recommendation leans on the floor arm, which is conditional and may never run.

**S2. `slope` puts a new attachment-coefficient formula and constants inside `solver-axi`.**
- Decision 0063 item 3 and the charter's reference-tier clause say the solver "imports attachment kinetics unchanged from core". The draft says only that `core/src/libbrecht.ts` is unchanged.
- State why item 3 is not amended: core's alphaHK law is still the facet law inside the closure, `g` is a lattice-rule layer, the WP4 list invites "rules whose step density follows the local slope over a physical length", and the charter's Phase 10 clause lets a plan amendment cover a new scientific intervention.
- "The monograph's facet-vicinal rule" overstates. The 2015 record calls the monograph's rule an outline, "not yet tried". The tanh form and the choices of R_w, x_s and `a` are this plan's design. Say "this plan's reading of". I could not confirm the tanh form against [M] pp. 196–198, because the symbols are lost in text extraction.

**S3. The `all-top` negative control's stepped-cell count is attributed to the wrong run, or is unclear.**
- The draft says the control runs "on `jat-0p2` grown to 8 s, whose restored crystal has 6 and 15 stepped cells (line 459)". Line 459 of `compare.log` is `tt-0p2`, the top-terrace run.
- The `all-top` crystal at 0.2 µm has 22 stepped cells at 4 s and 16 at 8 s (line 328).
- If "restored crystal" means the crystal the restored classifier grows, 6 and 15 is right, but the sentence does not read that way. Say which crystal the mutation runs on and give both counts. Both are above zero, so the control is not void either way.

**S4. "Roughly 40 to 70 MB at `jsl-0p05` (the drafter's estimate)" has no source.** The drafter folder holds no such estimate. V4's events files were 62.6 MB over 13 rows. Put the arithmetic in `drafter/` before committing it, or call the figure unsourced.

**S5. The load-check base is not January's.**
- The probe's 168.5 ms was measured under six-process load. The "34 min" is V4's number for v4t-0p05 (V4 item 9), not January's 26.0 to 31.4 min.
- V4 compared a loaded run with an alone-run probe figure. Here both are loaded, so the ratio will sit near 1.
- It is conservative as written, but state the base and why it was kept, or use 31.4 min.

**S6. `growth.ts` is edited in place.**
- Item 1 says the end-time entry gains the reclassification and the per-event `g`. V4 added a sibling export and left `growCrystal` alone.
- V5's start-fill seam sits in the same code (`growth.ts` lines 56 and 497).
- Check 11's reason for not rerunning V5 holds only if the edit is additive and the start-fill path is untouched. Say "sibling export", or rerun V5's digests.

**S7. Check 13's thresholds have no Rule 14A answer.** The thresholds are 3 µm for `all-top` and 2 µm for `slope`, chosen after the probe. The draft cites only the probe margins and V4's number. A sentence on the failure, why no other check covers it, and its cost closes it.

**S8. The isolation reading is worded causally and "nearer" is undefined.**
- "The top-terrace test does not carry D's non-convergence" is stronger than its sibling "is associated with it".
- `all-top` against `v4t` is a matched code change, so Rule 13 allows an effect in this implementation, but say that and use the same verb on both sides.
- Register the nearness metric (absolute difference per measure). Say mixed results read "mixed": the probe's `H0 - 4 µm` pair of -8.13% lies between `v4t`'s and `v4u`'s.

**S9. The registration commit must carry items the draft does not list.**
- Forecast rows F51 to F58 in the plan's forecast table (the last existing one is F50, so there is no collision), a Plan changes entry, and PROGRESS.md's Next step (Rule 8).
- The `2026-12-<day>` placeholder filled in.
- The `challenge/` folders in item 10's list of committed folders (V4 committed its `challenge/`, with each step's model, for Rule 10).
- Under decision 0061, bulk claim inputs use the external-evidence class with the decision and plan binding. The draft says only "kept in `out/`", as V4 did.

## Notes

**N1.** Decision 0063 item 7 says "a forecast is recorded before each run". The draft forecasts only the 0.05 µm rows, the triggers and the cost. One sentence saying probe agreement (item 7) covers the probe-known rows, as V4 did, closes it.

**N2.**
- The Rule 12 "not checked" list is honest but incomplete. `research/libbrecht-later-papers.md` indexes nine post-monograph papers whose PDFs are not in the worktree, and none was read for x_s. It holds no x_s value, so "none supersedes 10 nm" stands.
- The 14 nm for arXiv:1512.03389 was read by a search classifier on an ar5iv rendering, so say "(classifier)".
- `a` is the layer spacing (0.37 and 0.39 nm), not the molecule size of about 0.3 nm. The draft states both, and the choice is numerical.

**N3.** The note's "the basal-down open point is moot for both" no longer holds for `slope`: its walk's convex-edge stop reads supporting layers on basal-down and prism-in faces. The draft handles this but never says the note's "moot" is superseded.

**N4.** Probe runs for `R_w` 0.8 µm exist only at 0.2 and 0.1 µm. `jsw` at 0.4 and 0.05 µm has no probe counterpart, so write "at 0.2 and 0.1 µm". The `compare-hook` bitwise check covers 0.4 and 0.2 µm only, and the draft does not claim otherwise.

**N5.** "Depends on `R_w`" fires when the second window "does not read converged". A triggered but unfinished `jsw` that G5 drops would then trigger it by default. Say a dropped `jsw` leaves the label "not tested".

**N6.** "Inside WP4's 100" (plan line 306, "Estimates, not measurements") omits WP4's running total. V4 took 1.422 and V5 2.566 core-hours, so about 3 more fits. Add the sum if the line stays.

## Not checked

- I re-ran nothing: not the probe, not the vitest suites, not check 11, not the lint.
- I read `solver-axi` source only to confirm names (`AXI_ARM_KINDS`, `validateArm`, `solveTopTerrace`, `terraceLaws`, `terraceAreaFactors`, `surfaceValue`, `growToTime`, `everyTerraceTop`). Claims about what the new code will do, or that existing arms keep their bytes, are untested.
- I did not verify the probe's estimator readings R1–R14, the hand-built tilt cases, the `slope` Newton entry, or the convexity argument beyond the derivative above.
- I confirmed lessons B1, B2 and E5 exist and match their one-line uses, but did not read them fully. I did not read decisions 0049 or 0064 in full. I read decision 0061 in part.
- V4's review, challenge and blind-review folders were not read.
- [M] pp. 196–198 and arXiv:1509.06609, 1512.03389 and 2012.12916 were not read; I used the records' readings.
- I did not test whether V4 item 3's order argument holds for the starts check when `slope` uses the window F on every cell. The table's report of the largest alphaHK(s*) F is the right place to catch it.

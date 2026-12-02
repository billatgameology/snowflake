# January protocol: revision changes (scratch, not evidence)

Reviser: Claude Opus 5.5 subagent, 2026-12-01, same model as the probe author, drafter and numerics challenger, none of their conversation. Read: the draft and both challenges (task text); the plan's WP4 list, V4 protocol and January design note; decision 0063 items 3 and 7; the charter's reference-tier and Phase 10 clauses; the probe, drafter and challenge folders; V4's `table.json`; the V4 NAS owner manifest; `growth.ts`, `kinetics.ts`, `grid.ts`, `checks.ts`. Every number touched was recomputed in `drafter/revise.mjs`, output `drafter/revise.log`, or read from the cited log. Nothing ran into `out/`; no repository file was edited.

## Numerics challenge

- B1 (check 13's 3 µm can void `all-top` at 0.05 µm): applied, the recommended fix. 2 µm in r and z on every candidate and conditional row (`jat`, `jsl`, `jaf`, `jsw`), with V4's Rule 14A answer. The basis now gives `all-top`'s falling z margins (4.40, 4.00, 3.70 µm) and the 0.05 µm projections (3.25 and 3.10 µm). It also gives the thresholds: 7.40 µm and 20.87% under 3 µm; 8.40 µm and 38.86% under 2 µm; 8.40 µm and 52.32% for `jsl`. These were recomputed and match `margin.log`.
- S1 (`g` at a published state comes from the solve's fills): applied in four places: item 3's per-event `g`, check 3, the zeroed-fill reading (now at each solve's fills, noting the probe's split used published fills) and control 2's "13 of 15" (now labelled as published fills, beside the proxy's 17 and 18 cells).
- S2 (F52 and F54 quote only "repeat"): applied.
  - F52's `H0 - 4 µm` range is widened to -12% to -1%. It now admits 0.12 to 1.32 times the last increment, so the trend's -1.90% is inside.
  - F54 states the trend values (51.18%, 67.20%, -5.31%). It gives one reason for excluding `D` and `L - 4 µm`: on V4's case every growing 8 s increment shrank at the finest pair (`v4t` 1.20–1.30 times, then 0.91–0.94 times). The `L - 4 µm` trend also puts `L` at 10.40 µm and fails check 13.
- S3 (no control on window membership): applied. A fourth control, a walk that does not stop at convex edges on `jsl-0p4`, must fail checks 3 and 12. It has its own Rule 14A text, and its proxy numbers come from `controls.log`.
- S4 (on the rim top, convex edges, not `R_w`, set the window): applied. A new reported reading gives the share of windows cut by a convex edge before `K`, by location. The scope gains a Rule 13 sentence citing 67.3%, 72.0% and 97.0% (`stress-0p*.log`, section B).
- N1 (precondition and saturation): applied in part.
  - The precondition now holds on each of `slope`'s two finest rows.
  - G5's `slope` line carries the facet-law share and the `g` bins.
  - Facet-law cells are reported together with their one-point windows.
  - The remark that the precondition cannot plausibly fail needed no change.
- N2 (bitwise pins): applied.
  - The cell centre is pinned as `0.5 (re[i] + re[i+1])`. I confirmed this in `grid.ts` and `checks.ts`.
  - The Jacobian grouping is pinned as the probe's. I confirmed this in `janlib.mts` and `jacobianCoefficient`.
  - At `g = 0` the test's "bit for bit" now covers only the surface value and the coefficient. The Jacobian is off by up to 2.33e-16 (`selftest.log` line 32).
- N3 (stale fills pass check 12): applied. Check 12's Rule 14A text now says that recorded stale fills pass it and that bitwise probe agreement catches them.
- N4 (check 5 on `slope`): applied. `all-top` needs `alphaHK(s*) F <= 1`. `slope` needs only `c(s*) <= 1`, because both of its starts carry the window `F`; the derivation was checked.
- N5 ("nearer" undefined): applied, together with rules S8. Nearness is the absolute difference in percentage points between unrounded pairs. A tie is called "neither", and the reading is "mixed" unless all three measures agree. The midpoints are 11.08%, 6.06% and -8.53%, from V4's unrounded values. F52 notes that its `H0 - 4 µm` range straddles -8.53%.
- N6 (conditional arms): applied.
  - A dropped, unfinished or unread `jsw` gives "`R_w` not tested".
  - `jsw` has probe counterparts at 0.2 and 0.1 µm only; `jsw-0p4`, `jsw-0p05` and the `jaf` rows have none.
  - `d = (k + 1) h` is marked as a design choice (the far edge).
- N7 (costs; F58 and stopped attempts): applied. A load-check stop misses F58's first clause, and stopped attempts' wall time counts in its sum. The arithmetic was reconfirmed (168.50 ms of wall time per solve).
- N8 (how F55's share is computed): applied. It is the ratio of the time-weighted means, as in the probe's figures; the mean of per-solve ratios is within 0.03 points.
- N9 (non-finite tilt): applied. A non-finite `t` now stops the run by name. I confirmed that the probe's `gOfTilt` returns 0 for NaN.
- N10 (Rule 7 clean): no change needed. The revised files were linted again.
- N11 (axis bias; at `K = 1` the own point drops out): not applied. These are observations about the registered estimator, and no change was asked; mirrored windows stay unregistered.

## Rules-and-facts challenge

- S1 (the agent settles the maker's gate): applied.
  - The introduction now says that a transport candidate needs its own registration.
  - It also says that if the maker holds "before any code", January's rows are not run or cited and the new code is left unreachable. That is the agent's risk, as for V1b.
  - The floor arm's reach is stated as conditional (F57).
  - The Open questions entry is on item 10's commit list.
- S2 (a new coefficient formula inside `solver-axi`): applied.
  - A new "Kinetics from core" bullet quotes decision 0063 item 3, the charter's reference tier, the WP4 list and the charter's Phase 10 clause. It reads them as needing no amendment and names what waits if the maker disagrees.
  - `slope` is now described as "this plan's reading" of a model the monograph states as not yet tried. The `tanh` form, `x_s`, `a` and `R_w` are marked as design.
- S3 (control 1's cell count): applied. The mutated run grows `v4t`'s crystal (6 and 15 stepped cells, line 459); the unmutated `jat-0p2` crystal has 22 and 16 (line 328).
- S4 (unsourced 40–70 MB): applied. The estimate is dropped. The protocol now cites measured sizes from the NAS owner manifest: V4's thirteen events files total 62.6 MB, and `v4u-0p05`'s is 18.3 MB (summed in `revise.log`).
- S5 (the load-check base is not January's): applied.
  - The comparison is now wall time per solve, which is what 168.5 ms is.
  - The probe's load was like January's, so the expected ratio is near 1.
  - 34 min is kept as a conservative base. It sits above every 0.05 µm projection at the probe's load (largest 32.96 min) and above `v4t-0p05`'s measured 31.33 min.
- S6 (`growth.ts` edited in place): applied. Only branches for the new arms are added. Existing arms' arithmetic and V5's start-fill code keep their text, which check 11's case for not rerunning V5 needs.
- S7 (check 13 has no Rule 14A answer): applied, together with B1.
- S8 (causal wording; "nearer"): applied, together with N5.
  - Both outcomes use one verb, "carries" or "does not carry", as the effect of one matched code change in this implementation.
  - "Mixed" is now a registered outcome.
  - The introduction now says that the probe's `H0 - 4 µm` pair lies between the controls'. Under the registered rule the probe's pairs would read "mixed" (`revise.log`).
- S9 (what the registration commit must carry): applied.
  - Item 10 lists `challenge/`, F51–F58, the Plan changes entry, Open questions, PROGRESS's Next step and the date.
  - Item 1 names the external-evidence class with its plan binding.
  - The heading's date is left to the commit.
  - Added beyond the finding: the monograph page extracts and page image in `challenge/rules/` stay out of Git as source text, as the drafter's were deleted.
- N1 (decision 0063 item 7): applied. The probe-known rows' forecast is their probe values, which probe agreement tests, as in V4.
- N2 (Rule 12 not-checked list, the classifier, `a`): applied.
  - Not checked now includes the other eight indexed post-monograph papers, among them Comprehensive Model 6 near -5 C.
  - The 14 nm is marked as the classifier's reading.
  - Using the layer spacing for `a` is marked as design.
- N3 (the note's "moot"): applied. Item 3 says it no longer holds for `slope`.
- N4 (`jsw` at 0.2 and 0.1 µm only): applied, together with numerics N6.
- N5 (label when `jsw` is dropped): applied, together with numerics N6.
- N6 (WP4 running total): applied. Rows so far took 4.11 core-hours (V1–V3 148.3 s, V1b 295.8 s, V4 5,118.1 s, V5 9,237.1 s, from their results pages). With January the total is about 7 core-hours, at most about 9.

## Where the challengers' numbers differed

- The rules challenger gave F52's and F54's repeats as -8.85% and 22.88%. At full precision they are -8.8437% and 22.8740%, so the draft's -8.84% and 22.87% stand.
- The numerics challenger's `H0` midpoint, -8.535%, came from rounded pairs. Unrounded it is -8.5341%, written -8.53%.
- The rules challenger confirmed the margin minima (3.20 and 2.80 µm). The numerics challenger's falling z margins are also right (compare.log 324, 335, 346), and they decide check 13.

## Choices for the author

1. Check 13: 2 µm on every candidate row (applied), or 3 µm on `jat` and `jaf` with a registered "not read (check 13)" and a stated closure for F51 and F52.
2. Forecast ranges.
   - F52's `H0 - 4 µm` range: -1% (applied), or -2% with a stated reason.
   - F54: the ranges kept with the stated exclusion (applied), or `D` widened to admit the trend's 51.18%.
   - The 55% confidences are unchanged either way.
3. F58: a load-check stop counts as a miss and stopped time counts toward the sum (applied), or stopped attempts are excluded.
4. The isolation metric: absolute percentage-point difference, a tie called "neither", "mixed" unless all three agree (applied). A relative metric or a reading on `D` alone are the alternatives.
5. Decision 0063 item 3: whether `slope`'s `g` is a lattice rule (no amendment, as written) or new attachment kinetics (then `slope` waits for an amendment). This one is the maker's.
6. "Before any code" read as before any transport code. This one is also the maker's.
7. `growth.ts` edited additively with V5 not rerun (applied), or V5's 42 rows added to check 11 at about 2.6 core-hours.
8. The floor arm's `d`: `(k + 1) h`, the far edge (as written), or `(k + 1/2) h`, the centre.
9. The load-check base: 34 min (kept), or 31.37 min (`jat-0p05`) or 32.96 min (the `top-terrace` control).
10. The registration date in the heading, set at commit.

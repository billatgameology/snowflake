# Review of the WP4 January package (HEAD 4096f4a; results package uncommitted)

**Verdict: no blockers.** Every registered number I re-derived equals `table.json` and the README. I found no difference that could change a reading, a mark or a claim. There are 9 should-fix items, all wording or completeness in the README, and 6 notes.

## Provenance (Rule 10)

- **Model:** Claude Sonnet 5.5. I share no conversation with the author (Claude Opus 5.5). I read the protocol, the design note and F51 to F58, `stepped.ts` after the blind step, the README, `table.json`, the row records, the logs, `verification.json`, the suite log and the `0e31a19..4096f4a` diffs of `operator.ts` and `kinetics.ts`.
- **Re-executed:**
  - Blind comparison, plus an added orientation test.
  - G5 recomputation from the row records, with no harness imports, plus the slope facet-law counts and share from the `out/` events files.
  - Two-row rerun at the dirty tree.
  - sha256 checks of the twenty rows, `table.json` and the suite log.
  - `lint-rule7` on the README: clean.
- **Scripts and logs:** `main/blind-compare.mts`, `main/orient-symmetry.mts` with `orient-symmetry.log`, `main/g5-recompute.mjs` with `g5-recompute.log`, and `main/rerun/`.

## 1. Blind comparison: no disagreement

I built the four occupancies and fills at h = 1 and called `slopeWindow`, `slopeTilt` and `slopeG`. Window membership and surface points were equal. All four shapes classified as basal-up through `classifyTerraces`.

| Shape | Points | t | g |
|---|---|---|---|
| down-step | 4 | 0.1625 | 0.9830697426581114 |
| rising-step | 5 | 0.1125 | 0.9654386383432315 |
| mesa | 3 | 0.3125 | 0.9953532014977867 |
| overhang | 5 | 0.025000000000000005 | 0.6090999917783425 |

- **Differences:** t and g differ from the blind values by exactly 0. Overhang's t shows the same last-bit residue (…05) on both sides.
- **Overhang, empty support under a filled level cell:** the walk stops, as the blind step read it. Item 3 reads the supporting layer first, so I agree with that reading.
- **Rising-step second point:** the window climbs to (10,3), as the blind step found. Both agree with item 3 ("reaches uphill only").
- **Beyond the blind step:** it covered basal-up only, and the rows use prism-out heavily. I mapped each shape by reflection and transposition to basal-down, prism-out and prism-in. All 16 combinations gave the same point count and t (`orient-symmetry.log`). This is a symmetry check, not an independent derivation for those senses, so the check on them rests on the hand-derived `stepped.test.ts` cases.
- **Reach into rows:** none.

## 2. G5's reading recomputed from the twenty rows

- **Digests:** 0 differences. Each row's sha256 equals its `consumed` entry, and the evidence copy equals the `out/` copy. `table.json` equals its `out/` copy. The field and events digests inside each row equal the `consumed` entries. All 20 rows record commit 4096f4a and `clean: true`.
- **Pairs:** the maximum |mine − table| over every clause and growth pair of the 5 ladders is 0.
- **Pairs at 8 s, 0.1 to 0.05 µm:**

| Rule | L | R0 | D | L−4 | R0−2 | H0−4 |
|---|---|---|---|---|---|---|
| all-top | 5.717% | −0.546% | 16.127% | 13.103% | −1.870% | −7.032% |
| slope | 10.438% | 2.435% | 35.841% | 25.303% | 7.074% | −16.360% |
| top-terrace | 4.804% | 0.441% | 18.686% | 11.384% | 1.298% | −14.116% |
| uniform-facet | 0.218% | −0.169% | 3.471% | 0.730% | −0.509% | −2.952% |
| constant | 0.240% | 0.018% | 12.624% | 1.035% | 0.056% | −1.817% |

- **4 s pairs:** all-top D is 17.386%. slope D is 31.378% and slope L is 5.698%. uniform-facet D is 6.379%. All equal the README.
- **Readings and labels:** all-top and slope read "not converged". top-terrace and constant read "not converged". uniform-facet reads "converged" with the label "at 8 s only". The growth-pair labels fire nowhere.
- **Slope labels:** `labels` is `[]`, so "R_w not tested" is not attached to slope. See note N3.
- **Precondition:** D is positive on both finest rows of both candidates. I recomputed slope's facet-law solves from the events files: 419 on jsl-0p1 and 1,789 on jsl-0p05, equal to the table. The events sha256 equals the row records.
- **Facet-law share:** 0.054380 and 0.112943, equal to the row records to the last digit (same time weighting in my script).
- **Isolation reading:** points to v4t and v4u are D 2.5595 and 12.6553, L−4 1.7182 and 12.3723, H0−4 7.0848 and 4.0798. The calls are v4t, v4t, v4u, so the reading is "mixed", as in the table.
- **Triggers:** neither fires. The floor arm needs L−4 under 5%, and the pairs are 13.10% and 25.30%. The second window needs slope to read "converged".
- **Forecast marks:** F51 hit, F52 hit, F53 hit, F54 miss (2 of 3; H0−4 is −16.36%, outside [−12%, −2%]), F55 hit (11.29%), F56 hit (0.1923 and 0.2664 µm taken from the row records, not independently recomputed), F57 hit, F58 hit.
- **F58 sums:** 9,224.6 s is 2.562 core-hours. The longest row is v4t-0p05 at 2,003.9 s.
- **Row validity:** for every row, `growth.status` is "reached" and the largest outer measure and balance are within limits.
- **Largest values:** outer measure 9.995e-12 on jsl-0p05, balance 9.995e-10 on jsl-0p1, as the README says.
- **Check values in the README:** the largest check values and the order-argument values (0.7807 and 0.6028) equal the README.

## 3. Rerun of two rows

I ran `rows --set jan --only jat-0p4,jsl-0p4`. The task text reads `jat-0p4,jsl-0p4`; I used that. It exited 0 with an empty error file and "tree NOT CLEAN" in the run block, as expected.

- **Digests:** the field and events sha256 and bytes equal the committed row records for both rows.
- **Rest of the record:** the rest of each row record is identical apart from the `run` block.

## 4. README against its artifacts

Every number I could check matches its source, including the rim-top table and the three bullets that follow it. The law-switch counts, the convex-cut shares (67.4%, 71.6%, 96.7%, 100%), the g bins and mean g, the checks table, the four-control table against suite-log lines 446 to 476, the timings, peak memory, load check (135.2405 s over 798 solves, ratio 1.0057, 34.19 min), the 142,317,262 January bytes and the verification receipt are all correct.

The README's wording keeps to Rule 13 and the protocol's scope. The numbers and the "not a mechanism" scoping hold up.

### Should-fix (all wording or completeness; none changes a number)

1. **README:130-133, "the sub-cell fill, not a resolved step, lifts those cells off the facet law".** The counterfactual (fills set to zero at each solve's own fills) leaves 36% of facing cells at 0.05 µm (167.2 facing, 107.6 below 0.1), so resolved steps lift some. "Not a resolved step" is a stronger statement than the measurement. Propose: "with fills at zero, 107.6 of 167.2 facing cells at 0.05 µm would have g under 0.1, against 18.9 with the fills; the fill correction accounts for most of the difference, a counterfactual in this implementation."
2. **README:134-135, "On the rim top a convex edge, not `R_w`, sets the window".** The cut share is 67.4% and 71.6% at 0.4 and 0.2 µm, so the walk is cut on roughly two thirds of cells there, not all. Item 6's scope separates the two only where cut. Propose: "a convex edge cuts a side of the window on 67.4% to 100% of the rim top's cells, so there the window is mesa-limited; the reading cannot separate `R_w` from that spacing".
3. **README:79, "`slope` moves further away with each halving".** This holds for D and L−4 pairs (11.93, 29.66, 35.84 and 1.87, 17.75, 25.30). H0−4 (−12.38, −8.22, −16.36) is non-monotone, and R0−2 changes sign. Say "its D and L pairs grow with each halving".
4. **README:67-68, "all-top's increments barely shrink".** L's increments are 0.2985, 0.4154, 0.4057, so the first grows. Say "do not shrink".
5. **README:121, "stays a few cells wide" for both rules.** slope's rim top is 5.1, 5.9 and 5.3 cells at 0.2, 0.1 and 0.05 µm. Report the numbers or drop "a few".
6. **README:151, column "Largest on the candidate rows" and the check 13 row.** The 2.8 µm entry is the smallest margin; the table's own "largest" is 3.25 µm. Rename the column "Worst".
7. **README:234-235, "as six processes from 05:14:05Z until `c` ended".** Concurrency fell as processes ended. By `orchestrator.log` the lines 9 and 10 chain ended 05:19:04 and 05:25:20, `e` at 05:31:47, `d` at 05:43:44, `a` at 05:44:20 and `b` at 05:45:57. AGENTS.md wants actual concurrency recorded, so list those.
8. **README:212, host "24 logical CPUs, 63 GB".** The row records hold only platform, arch and CPU model. `os` on this host confirms 24 and 63.35 GiB, but no artifact in the package records them. Add them to a log or cite `docs/PROGRESS.md:52` ("64 GB").
9. **README:294, "REVIEW" placeholder; README:288-290, "the evidence-integrity test checks them".** Link `review.md`. State that the integrity test runs at the pinning commit, because the suite receipt predates every file in the results package. The untracked files fail integrity until `evidence/MANIFEST.json` pins them (`PROGRESS.md` trap).

## 5. Nothing registered missing? Mostly present; four readings are table-only

- **Item 9:** commands, Node, host and per-row wall times and peak memory are present (host details per should-fix 8). The load check is present. Process wall times differ from the row wall times by about 5 s (jat-0p05: 1,814.3 s against 1,809.0 s); the README does not say which it uses. Nit.
- **Item 8:** the four controls with their cell counts, check 3 values and check 12 counts are present, with the receipt as the suite log. Check 11 is present (46, 20, 12 and 12, on the pinned Node).
- **Item 6 reported readings.**
  - In the README: stepped cells, rim top (cells, µm, outer-cell value, mean g), g bins at 0.05 µm (time-weighted only), the rim-top convex-cut share, fills-at-zero drop, law switches, one-cell features, basal-down and prism-in.
  - In `table.json` only: V and Rmax pairs; facet-law cells whose window is one point (`facetLawOnePoint`; 0.071 to 0.277); g bins at 4 s and 8 s separately; convex-cut shares for the other four locations; most 4 s pairs.
  - The README opens by saying "every number below is copied from" the table, but it does not say these readings are table-only. Add a one-line pointer (`readings`, `pairs`); they are registered as "reported, not deciding".
- **Limits section:** present and mostly adequate. Two additions would help:
  - The `slope` precondition (some facing cell has g under 0.1) is met mainly by the fill correction (should-fix 1), so what "exercised" means is narrower than it sounds.
  - Item 12's unrun arms: neither conditional arm's code was built, so "dropped by name" carries no reading. The floor arm and second window are named in the Result section but never described there.

## Notes

- **N1.** The plan file is byte-identical between `0e31a19` and `4096f4a`, so nothing registered was edited after registration. `core/src/libbrecht.ts` is unchanged (`d18d30868a20…`).
- **N2.** `operator.ts` gained a 7-line refusal for the new arms. Check 11 equality (V1–V3, V1b, V4) shows the existing arms' bytes are untouched.
- **N3.** `slope` shows `labels: []` while its second window is dropped. Item 6 can be read as attaching "R_w not tested" only to a "converged" reading, which is how the table treats it. I read it that way, but a sentence in the README would remove the doubt.
- **N4.** The README says the run took place on 2026-12-02 (UTC). The suite's `Start at 21:07:48` is local time on 2026-12-01. Harmless; say "UTC" once.
- **N5.** F58 counts stopped attempts. The script refuses to start if `out/…jan` exists and `orchestrator.log` shows one start, so I found no stopped attempt. I cannot see earlier attempts outside the logged run.
- **N6.** The README's claim that the largest outer measure and balance are "as close to the limits as V4's rows" checks against V4's README: 9.97e-12 and 9.99e-10.

## Not checked

- Row-record quantities not recomputed from events: rim-top width, stepped-cell counts, convex-cut shares, law-switch counts and fills-at-zero counts. I compared the README's copies against the row records only.
- Field files' contents, the harness's copy of the laws, and check 12's per-solve agreement. I read the passing and failing values from the table and the suite log; I did not re-execute the controls.
- `kinetics.ts`'s closure arithmetic and `growth.ts`'s per-event `g` wiring, beyond the diffs of `operator.ts` and `kinetics.ts` I read.
- Probe agreement against `probe/runs/*.json`. I took `agreement.allEqual` from the table.
- The suite (`npm test`) itself and the NAS contents. I took the suite result from `verification.json` and the raw log's sha256 (`c01e60b7…`, equal).
- Source currency and parameter choices (item 2's `x_s`, `a`, `R_w`). I did not read the cited papers.
- Whether the protocol's claims about the `0e31a19` registration time are true beyond the git order and the unchanged plan.

---

## Author's disposition (main session, Claude Opus 5.5, 2026-12-01)

The review above is the reviewer's returned text, unchanged. Its line numbers refer to the page
as it read it, before these changes. No blocker, so no second review runs (Rule 14B). Applied to
`README.md`:

1. The fills: the claim is now the counterfactual it measures. At 0.05 µm, 107.6 of the 148.3
   facing cells at `g` 0.1 or more fall under 0.1 with the fills set to zero, and the other 40.7
   stay there, so the fill correction, more than resolved steps, keeps cells off the facet law on
   these recorded states. The review's own proposal used 167.2 facing cells and "18.9 with the
   fills", which mixes the cells already under 0.1 into the count. The page's figures come from
   the bins: 167.17 facing cells, 18.88 of them under 0.1.
2. The rim top's windows: "a convex edge cuts most windows", with the four shares, and "mostly
   the mesa".
3. `slope`: "its `D` and `L` pairs grow with each halving"; `R0`'s increments change sign and
   `H0 - 4 µm`'s neither grow nor shrink steadily.
4. `all-top`: "its increments do not shrink".
5. The rim top's width: the numbers in cells, 2.47 to 3.85 and 2.79 to 5.92, in place of "a few
   cells".
6. The checks table: the column reads "Worst on the candidate rows", and check 13 reports its
   smallest margin.
7. Concurrency: each process's end time from `logs/orchestrator.log`.
8. The host: `logs/host.txt`, recorded on the same host after the run, gives the CPU count and
   memory.
9. The review is linked. The Verification section says the results files were pinned after the
   suite and checked by the evidence-integrity test at their commit.

Also applied: a pointer to the readings reported only in the table (section 5); the conditional
arms described where they are dropped, with a statement that item 6's labels qualify only a
"converged" reading (note N3); "UTC" stated once (N4); and which wall times the page uses (item 9
nit). One Limits addition was rephrased. The review suggested that the fill correction is what
meets `slope`'s precondition. It does the opposite: it lifts `g`, removing facet-law cells. The
limit now says that "exercised" means some cells take the facet law (2.3% to 11.3% of facing
cells), not that the surface is mostly facet-governed. The other Limits addition, that the floor
arm's code was never built, is applied as written.

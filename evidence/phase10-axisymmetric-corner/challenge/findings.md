Model: Claude Sonnet 5.5, a different model from the Opus 5.5 author and drafter. It shares no context with them. I saw only the task text and the files below.

**Verdict: no blocker changes a registered number.** There are two claim-wording blockers (B1, B2). The numbers, citations and quotations hold. I did not edit, commit or write any repository file or anything in `out/`. I ran no 0.05 µm row.

## What I re-executed
- **Identity check.** I reran `CORNER_LAW=off` on `jat-0p4` and `jat-0p2` into my own folder `...\scratchpad\corner\challenge\id`.
  - The field digests are `d66fe232…` and `ddcc105f…`, equal to the committed row records.
  - The events digests are `1c21e7d9…` and `a1513c13…`, equal to the committed values the probe reported.
  - The hook ran 237 times, saw 1,268 kink and 0 concave cells, and changed 0 laws.
- **Probe agreement.** I reran `CORNER_LAW=basal` on 0.4 µm. The field digest is `8b7216c9…`, equal to the draft's. L, R0, D, H0 and V at 4 s and 8 s match as well.
- **Design read.** I read `stepped.ts`, `newton.ts` (`steppedProblem`), `terrace.ts` and `checks.ts` line 2893.
  - A boundary cell is only a facing, kink or concave cell, because `terraceCellClasses` has no other class.
  - So corner-basal differs from all-top in the corner cells' law and nothing else. Their `F` stays the window `F`, because `topTerrace` is untouched.
  - It differs from uniform-facet in exactly the two ways the draft names: `F = 1` on facing cells, and the prism law on prism-facing cells.
  - The start cylinder has no kink cell (a kink needs filled neighbours in both r and z), so the draft's check-5 claim holds.
- **Rule 7 lint.** `CODE_EXTENSIONS` in `scripts/lint-rule7.mjs` lacks `.mts`, and `--file` returns 0 on a `.mts` fixture. Of the file types the draft says are skipped, I tested only `.mts` and `.ts`, directly. The draft contains no bare banned stem.
- **Citations.** About 40 `A:n` lines and about 45 `D:n` lines match the logs.
  - The plan's quotations (Open question, G5 row, F58 last, G6 date, 6.80 core-hours) are verbatim.
  - The 8,780 solves (1025 + 1033 + 3296 + 3426) and the cost sums (6.80 + 3.12 to 3.27 gives 9.92 to 10.07) are correct.
  - The F59 pass window (-0.0974 to 0.1077 µm) and the F61 thresholds (0.549, 0.565, 0.655) recompute correctly.

## Blockers (they change what a registered reading may claim)
**B1. Item 6, *Isolation reading*, "like uniform-facet" (line starting "All three nearer `uniform-facet`'s").**
- The midpoint rule sits far above the 5% test. The D midpoint is 9.80%, and 5% is the "converged" threshold.
- So corner-basal could read "like uniform-facet" with D at 9.7%, which is "not converged", and the page would say corner cells at coefficient one "carry the non-convergence".
- Fix: say that this reading is about nearness of pairs and never replaces the converged label. Require that wording only be paired with the converged result, and add a "nearer uniform-facet, itself not converged" sentence. Alternatively, call "like uniform-facet" only when D and `L - 4 µm` are also under 5%.

**B2. Item 6, same bullet, and the Scope bullet.**
- The reading attributes the result to "corner cells at coefficient one". The test varies one replacement law.
- The probe's `corner-prism` shows large leverage in the law. At 0.1 µm and 8 s, D is 2.046 µm (basal), 3.971 µm (prism) and 2.258 µm (all-top).
- "Like all-top: they do not carry it" is therefore stronger than the evidence. The evidence is that replacing coefficient one on kink cells by the M1 basal law does not move the pairs toward uniform-facet's.
- Fix: scope both readings to "kink cells given the M1 basal law". Add that a different law on those cells changed D by a different amount in an unregistered probe (`corner-prism`). Say that the question of whether corner coefficient matters in general stays open (Rule 13).

## Should-fix
1. **Arm switches (item 1).** "Every other switch on the arm refuses it by name" is not enough, because some switches fall through silently.
   - `checks.ts` line 2836 reads `arm.kind === "all-top" ? allTop : slope classification`, so a new kind would take the slope path.
   - `table.ts` lines 7252 and 7902 read `slope = arm.kind === "slope"`, then `if (!slope) return {kind:"all-top"}`, so a new kind would be treated as all-top.
   - Fix: list these sites in item 1, or use a discriminant that cannot fall through. Add a test per site.
2. **Check 7 has no negative control (item 8).**
   - On the probe's rows check 7 passes under all-top's copy, so those scores show nothing about check 7. The draft's own `score.log` lines show 7 passing.
   - "All four need it" is true only for correctness of the new copy, not for evidence. The control mutates laws and so exercises checks 3 and 12 only.
   - Fix: add a mutation that gives corner cells `F = 1`, which must fail checks 7 and 3. Or state under Rule 14A that probe agreement and check 3 cover it.
3. **Rule 14B on the reruns (items 5, 9, 10).**
   - Twenty of the 24 rows are reruns costing 2.56 core-hours. They also raise concurrency to six 0.05 µm rows at once, which the probe never measured.
   - Rerunning the 0.05 µm rows of the five other arms adds little over digest equality at 0.4 to 0.1 µm, since the code path is shared across grids.
   - Option, for the maker: rerun only the 0.4, 0.2 and 0.1 µm rows plus `fcb-0p05`, and take the other arms' 0.05 µm pairs from the committed table. That removes the load check and most of F63's risk. If the maker keeps the draft, no change.
4. **Memory (item 9).** "Seven processes under 4 GiB" is computed as 7 × 568,056 KiB = 3.79 GiB, a margin of 0.21 GiB. Record the host RAM, or note the margin is thin.
5. **No design note.** The Open question's recommendation promised "one design note". Add a line to the Plan changes entry saying item 2 replaces it.
6. **Forecast F59.** 90% is slightly low given a pass needs the next D increment under 0.266 of the last, and the last doubled. Optional: 93%.

## Notes
- F60 (55%) and F61 (60%) are consistent with the ratios in D:37–42. A F60 hit implies D and `L - 4 µm` nearer all-top, since 10% exceeds 9.80% and 8% exceeds 6.92%, as the draft says. `H0 - 4 µm` can still call uniform-facet, because -3% is above its -4.99% midpoint.
- The draft's own check-5 evidence (identical start uptake 5.02e-12, 5.89e-12, 1.17e-12) is consistent with a start body without corner cells.
- The concave clause is dead code on this case, and the draft says so. A concave-only control would change no cell, so none is warranted.
- The `corner-prism` rejection holds. Its 0.1 µm z margin is 2.00 µm, at check 13's limit. L projects to 9.26 to 9.36 µm against the 8.40 µm check 13 allows (A:196).
- The draft's check 11 compares the 0.05 µm reruns of other arms with committed digests, while the isolation reads their pairs from those same reruns. If item 3 above is adopted, state that the pairs come from the committed table.
- Commands: the table's `--in`, `--regression-jan` and `--regression-v4` paths match the `rows` output paths. Whether `--only fcb-0p1,fcb-0p4,fcb-0p2` runs 0.1 µm first depends on harness ordering, as in January. State the order explicitly, since the load check needs 0.1 µm first.

## Not checked
- I did not rerun the 0.2 and 0.1 µm corner-basal rows. The 0.4 µm row matches the digest, and I trust the other two from the probe's own duplicate-process agreement (A:205–207).
- I did not recompute `analysis.json`, the scoring, or the projection arithmetic beyond the F59 and F61 thresholds.
- I did not read the plan's January items 11 and 12, V4's check 13 source, or decision 0063 beyond items 3 and 7.
- I did not verify host RAM or the two memory figures.

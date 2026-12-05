# Review of the WP4 follow-up on corner cells (build 84d74e4; results package uncommitted)

**Verdict: no blockers.** Every number I re-derived equals `table.json` and the README, the blind derivation agrees with the code on every class, law and F, and the two reruns equal their registered digests. There are 4 should-fix items, all README wording or presentation, and 6 notes.

## Provenance (Rule 10)

- **Model:** Claude Sonnet 5.5. I share no conversation with the author (Claude Opus 5.5). The blind step ran on my model in a separate step and read no code.
- **Read:** the registered protocol (plan lines 2737 to 2849) and January items 6 and 7, `solver-axi/src/stepped.ts`, `terrace.ts`, `body.ts` and `newton.ts`'s `steppedProblem`, the harness copies in `checks.ts` (`harnessCornerBasalClassification`, `harnessSteppedOperator`, `harnessAreaFactor`), the README, `table.json`, the 24 row records, `logs/`, `verification.json`, January's `review.md` for shape.
- **Re-executed:**
  - Blind comparison against the solver and the harness (step 1).
  - G6 reading, isolation and F59 to F63 from the 24 row records, no harness imports (step 2).
  - sha256 and commit checks of the records, plus the eight `fcb` field and events files in `out/` (step 3).
  - Two reruns (step 4).
  - A script-checked pass over the README's numbers, plus `lint-rule7` on the README (clean).
- **Not re-executed:** the exact `npm.cmd test`, check 11's regressions, the 0.05 µm rows, the checks 1, 2, 3, 5, 7, 8, 12 and 13 (I read their recorded values, not recomputed them), the negative controls (read from the suite log), and the NAS closeout. See Not checked.
- **Scripts and logs**, all in `review/main/`: `blind-compare.mts` and `.log`, `g6-recompute.mjs` and `.log`, `records.mjs` and `.log`, `rerun-compare.mjs` and `.log`, `rerun-fcb.log`, `rerun-jat.log`, `rerun-head.txt`, `out-digests.mjs` and `.log`, `readme-dump*.mjs` with `readme-check.log`. The blind files are in `review/blind/` unchanged.

## 1. Blind comparison: no disagreement

**Mapping.** The blind step's conventions are the code's. Column `i` counts from the axis (`i = 0`), row `j` upward from the mirror plane `z = 0`, and the code's cell index is `i + nr*j` (`cellIndex`). The blind step's mirror of occupancy at the axis (`i -> -1-i`) and the floor (`j -> -1-j`) is `mirroredOccupancy`'s, and its "outside the grid is empty" is `mirrors.side/top = false` under the monopole outer. I used a real `makeAxiGrid` (core 24 by 16 cells, h = 0.1 µm, monopole at 1.2 mm, 98 by 90 cells), put each blind occupancy at the lower left with no transformation, and called `steppedProblem` under `corner-basal` and `all-top` (class, law, `geometry.base.areaFactor`, `windowAreaFactor`), then the harness's `harnessCornerBasalClassification`, `harnessAllTopClassification` and `harnessSteppedOperator` (law, `areaFactor`). Neither shape is symmetric in r or z, so a swapped or flipped axis would have disagreed; none did. The 98 by 90 grid keeps the stretched cells and outer faces far outside every window, so the blind step's finite 16 by 8 grid and the code's grid differ only by empty cells.

**Result** (`main/blind-compare.log`): 475 comparisons, 0 disagreements.

- Boundary sets: staircase 13 cells and slot 19 cells, identical both ways.
- Classes: equal for all 32 cells in the solver (both arms) and both harness copies.
- Laws: kink and concave take basal under `corner-basal` and one under `all-top`; basal-up cells basal, prism-out cells prism, in both arms, solver and harness.
- F: exactly 1 (bitwise) on every facing cell in both arms, solver and harness. On kink and concave cells F equals the window F: staircase kinks (3,3), (6,2) and (9,1) take 1.264911064, 1.264911064 and 1.299867367, and the blind values are 1.264911, 1.264911 and 1.299867 (agree to its 6 printed decimals). The slot's (6,4) and (6,5) take 1 under both arms, as the blind step found.
- The blind window F equals the code's window F on all 32 boundary cells, facing cells included (for example 1.305428 at (4,3)).

The differing cells are exactly the three staircase kinks and the two slot cells, in law only, as the blind step stated. The blind step's reading choices (unweighted centroid, mirror at the floor, empty outside the grid, 4-neighbour faces) are the code's.

## 2. G6's reading, the isolation and F59 to F63: all equal

From the row records alone (`main/g6-recompute.mjs`, `.log`): L is `halfLengthM`, R0 `equatorRadiusM`, D `hollowDepthM`, H0 `axisHeightM` of the state at 8 s (or 4 s).

- **Converged test at 8 s:** L 6.478154%, R0 -0.385264%, D 20.275767%; L and D fail. Table clauses equal to the last bit (difference 0) with `fine` and `coarse` equal. At 4 s D alone fails (18.1275%; L 3.5587%, R0 -0.0583%).
- **Labels:** none, since the reading is "not converged". Growth pairs L - 4 µm 14.63%, R0 - 2 µm -1.30%, H0 - 4 µm -9.08% equal the table. Had the test passed, the "growth not converged" label would apply (two pairs at 5% or more) and "at 8 s only" would not (the 4 s test also fails on D).
- **Precondition:** D at 8 s is 2.0460624 µm and 2.5664246 µm; corner cells at 412 of 412 and 1,659 of 1,659 solves, all kink, none concave. Holds.
- **Not-read conditions:** all 24 records have `status: reached` and `failure: null`; all 24 have every solve inside 1e-11 and 1e-9 (largest outer measure 9.983e-12). The recorded check results (all 8 checks of each `fcb` row passed) are the table's.
- **Isolation:** D 4.149 against 16.804 points, L - 4 µm 1.532 against 13.904, H0 - 4 µm 2.048 against 6.127; all three nearer `all-top`, so "like all-top". Equal to the table's `calls` (pairs and point differences, difference 0). No tie.
- **F59:** hit (20.28% is 5% or more). **F60:** hit (20.28 in [10, 30]; 14.63 in [8, 24]; -9.08 in [-12, -3]). **F61:** hit. **F62:** hit (0 concave solves; 1,659 of 1,659 with a kink; mean 26.840 in [15, 40]). **F63:** hit (24 of 24 under 3,600 s, longest `v4t-0p05` 1,805.96 s; sum 10,002.66 s = 2.7785 core-hours under 4). Table marks: all five hit, clause counts 1/1, 3/3, 1/1, 3/3, 25/25, equal.

## 3. Records: clean

`main/records.log`. The consumed list has 24 entries, 24 unique ids, equal to the registered roster (`fcb`, `jat`, `jsl`, `v4t`, `v4u`, `v4k` at four grids). Each row record's sha256 equals its `rowSha256`; each record's field and events sha256 equal the consumed entries; every record has `commit` 84d74e4b901f4894e81267051ddb37399d6e5774 and `clean: true` at start and end. `table.commit` equals it, `clean` is true, all on Node v24.13.1. `table.json` equals its `out/` copy (sha256 `d737392a…`); the 24 row records equal their `out/` copies byte for byte; the eight `fcb` field and events files in `out/` equal their records in sha256 and bytes (52,098,844 bytes in all, as the README says). The twenty January and V4 rows' field and events digests equal January's `consumed` entries for the same ids (check 11's content, read independently).

## 4. Rerun: equal

HEAD was 84d74e4b901f4894e81267051ddb37399d6e5774, with the plan edit and the untracked results files present, so the run blocks record `clean: false`. Commands as given, into `main/rerun-fcb/` and `main/rerun-jat/` (`main/rerun-compare.log`).

| Row | Field sha256 and bytes | Events sha256 and bytes | Row record minus run block |
|---|---|---|---|
| `fcb-0p4` | `8b7216c9…`, 1,736,560, equal | `4598dacab…`, 91,506, equal | identical |
| `jat-0p4` | `d66fe232…`, 1,736,560, equal | `1c21e7d9…`, 90,312, equal | identical |

The field and events files were deleted; the produced row records and logs are kept.

## 5. The README against its artifacts

Every number I checked matches its source: the converged table, pairs and unrounded fields; the ladder values, increments and orders; the pair table for each halving (`pairs`); the isolation table; the kink, rim top, stepped and law-switch counts; the corner cells' coefficient and surface ranges; the check worst values; forecast values; wall times, peaks and solve counts (`run`, `growth.events`); the 2.45 to 5.28 s gaps to `logs/*.meta`; the start, end and lane times against `logs/*.meta` and `orchestrator.log`; `d6860b2` at 18:52:49Z (10:52:49 -08:00); the load check (0.8990, 30.57 min); 2.901 core-hours and 9.70; the suite counts, log sha256 and `verification.json` fields; the control values on log lines 134 to 149 and 165 to 168. I found no wrong number.

Wording against item 6: the isolation reading is stated beside "not converged" in the Result section and in its first bullet; one replacement law is stated; "kink cells only" is stated because no concave cell formed on any of the four rows; no physical, validation or mechanism claim appears; Rule 13 is cited. Rule 7: `lint-rule7 --file` is clean and the only form used is `alphaHK`. Wording findings are in the should-fix list.

## 6. Nothing registered missing

Item 6's readings and where each is:

- **Precondition:** README Result; `g6.candidate.precondition`.
- **Converged test, labels, grid error:** README Result and "What the rows show"; `g6.candidate`.
- **Isolation reading:** README Result; `isolation`.
- **Scope statements:** README Result bullets, "Kink cells only" and Limits.
- **4 s pairs, V and Rmax:** the 4 s L, R0, D pairs and the 0.1 to 0.05 µm 8 s V and Rmax pairs in the README; the rest in `pairs` (324 entries), which the README says.
- **Kink and concave per solve, 4 s and 8 s, largest, share, solves with none:** README table; `readings.rows`.
- **Corner cells' coefficient and surface value (smallest, mean, largest):** README for 0.1 and 0.05 µm; all four rows in `readings.rows[].cornerClosure`.
- **Rim top (cells, µm, outer surface value), stepped cells:** README table.
- **One-cell features, law switches (V4 and own), basal-down, prism-in:** README bullets.
- **The reruns by January's rules and V4's control clause:** README.
- **The probe's `corner-prism` value:** README bullet.
- **Host, Node, concurrency, per-row wall time and peak, commands:** README "Commands and costs".

Nothing registered is missing.

## Should-fix

1. **README, Result, "So the follow-up's question has no positive answer..." paragraph.** Change "neither converges in `solver-axi` on V4's case and grids nor moves its three pairs toward `uniform-facet`'s" to "does not pass V4's test on V4's case and grids, and its three pairs lie further from `uniform-facet`'s than `all-top`'s do". Why: "converges" is a stronger word than the page's own Limits allow ("cannot tell slow convergence from none"), and the sentence has a singular subject with "neither". "Has no positive answer" is also unclear; say "the replacement does not reproduce `uniform-facet`'s pairs".
2. **README, Result, isolation table.** The two "points" columns print 16 digits while the other columns print two decimals. Round to 2 decimals in the page (the unrounded values stay in `isolation.calls`). Cosmetic; no number changes.
3. **README, "Law switches" bullet.** Add "by construction" after "The arm's own law gives no cell coefficient one": every boundary cell takes a facet law under `corner-basal`, so `lawSwitches.own` is 0 whatever the occupancy; it is not a finding about the crystal.
4. **README, "Review" section.** Replace "Pending" with this review's model, shared-context statement, re-executions and limits (copy from Provenance and Not checked) when the page is committed; the suite log and `verification.json` precede the review, so they cannot cover it.

## Notes

1. The slot shape cannot tell F-by-class from F-by-law: both cells' window F is exactly 1, so a mutation to F = 1 would change nothing there (the blind step said so). The staircase kinks (window F 1.2649 and 1.2999) do tell it, and the F = 1 control on `fcb-0p2` does (check 7 fails). No action.
2. The README's "does not move them" appears in the table's `isolation.statement` (item 6's words) but the pairs did move, away from `uniform-facet`'s (20.28 against 16.13, 14.63 against 13.10, -9.08 against -7.03). The README says so and reads the registered words as "not toward `uniform-facet`'s". That is the right reading; the table text is a copy of the protocol and is unchanged.
3. Check 5's order argument is read at window F (0.781 on `fcb-0p05`), which is item 4's quantity, not the arm's F = 1 on facing cells. As registered.
4. The blind step and I chose the same indexing, so the mapping check rests on the asymmetric shapes producing zero disagreements, not on an independent convention. I did not run noflux outer faces; the windows never reach an outer face on these grids.
5. `fcb-0p05`'s L (7.177 µm) is 1.2 µm under check 13's 8.40 µm. Any later row at a finer grid would need a new registration; none is registered.
6. Check 11's equality of twenty rows was read here from digests in the records and January's table; the table's own check 11 is the registered one.

## Not checked

- Exact `npm.cmd test` (read its log and `verification.json`; not rerun), check 11's two regression processes, the V1 to V3 and V1b rows, and V5.
- The 0.05 µm rows (rerun cost about 27 minutes each); only 0.4 µm rows were rerun. The reruns at 0.4 µm do not test the 0.1 µm and 0.05 µm paths beyond what the digests and probe agreement show.
- Checks 1, 2, 3, 5, 7, 8, 12 and 13 on the rows were not recomputed; their recorded values were read.
- The two negative controls were read from the suite log, not run.
- Probe agreement was read from `table.json` (`agreement.allEqual`), not rerun against `probe/`.
- The 3D oracle, NAS closeout and Rule 15 and 16 closeout; `evidence/MANIFEST.json` pinning.
- The wording of the protocol's text itself (registered before the build), the `probe/`, `drafter/` and `challenge/` folders, and the January package.

## Author's disposition (main session, Claude Opus 5.5, 2026-12-05)

All four should-fix items are applied to the README before its first commit.

1. Applied, reworded: the Result paragraph now opens "So the replacement does not reproduce `uniform-facet`'s pairs." and says the arm "does not pass V4's test in `solver-axi` on V4's case and grids, and its three pairs lie further from `uniform-facet`'s than `all-top`'s do, each 1.53 to 4.15 points beyond `all-top`'s". For the same reason, the sentence above the first table now says a candidate reads "converged" only if the test passes.
2. Applied, with one addition: the isolation table prints the differences to two decimals. The page promises unrounded values where they decide something, so the six unrounded differences follow the table in one sentence, as the unrounded pairs follow the G6 table.
3. Applied: the bullet now opens "By construction the arm's own law gives no cell coefficient one" and says `lawSwitches.own` is 0 whatever the crystal, not a finding about it. Checked against `allTopClassification`, which sets every run's top flag, and `cornerBasalClassification`.
4. Applied: the Review section names this review's model, shared-context status, verdict, re-executions and limits.

The drafter flagged the same wording point as Note 2: the registered words "does not move them" are loose. The plan's Tried and rejected entry for `corner-basal` now says the replacement does not move the pairs toward `uniform-facet`'s, each lying 1.53 to 4.15 points beyond `all-top`'s. The table's `isolation.statement` copies item 6's text and stays as produced. Notes 1 and 3 to 6 need no change. `review/main/` also holds three field-listing scripts, `shape.mjs`, `shape2.mjs` and `shape3.mjs`, not named under Provenance; they write nothing. No blocker was found, so no second review follows (Rule 14B).

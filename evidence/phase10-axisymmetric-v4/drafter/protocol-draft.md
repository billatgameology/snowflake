# WP4 V4 protocol: the drafter's text (2026-12-01)

Drafter: a Claude Opus 5.5 subagent of the session, read-only for the repository, working from the
author's brief (`v4-protocol/brief.md`), the probe (`v4-probe/`), the probe extension
(`v4-probe/ext/`) and the code map (`v4-protocol/map-code.md`). Below: the protocol section, a Plan
changes entry, two Tried and rejected entries and three companion edits (the WP4 step's status line,
the forecast rows, the marking rules).

Paths in the text are as committed with the registration: `probe/` is `scratchpad\v4-probe\`,
`probe/ext/` is `scratchpad\v4-probe\ext\`, and `drafter/` is `scratchpad\v4-protocol\drafter\`.
The drafter folder holds three scripts and their logs:

- `probe-facts.mts`/`.log`: every probe run's measures, the batching errors and the rim-top width on
  the brief's definition;
- `derived.mts`/`.log`: the forecasts' arithmetic;
- `grid-sizes-v4u.mts`/`.log`: the grid sizes for the two core options.

The drafter ran only these three scripts, on existing probe records and `makeAxiGrid`: no new solve and
no held-out row.

For the author to rule on (the drafter's choices, not the brief's):

1. Check 13 is stated per arm: 2 µm on `uniform-facet` rows, 3 µm elsewhere. The extension recommends
   giving `v4u` the 8.0 × 12.0 µm core instead, which would bring `v4u-0p05` to about 45 min (second
   Tried and rejected entry). To swap, change item 2's grid line, item 4's diagnostic line, check 13,
   item 7's `v4u` records (`probe/ext/runs/v4u-core8x12-*.json`), item 9, F45 and that entry.
2. Check 5 applies to `top-terrace` rows only. `v4u` and `v4k` keep their existing paths unchanged
   (brief, item 5).
3. Check 12 also covers every solve's runs, rebuilt from the recorded completions, so the harness
   computes the rim-top width itself (Rule 9). The brief named only the published states.
4. A `top-terrace` row's field file holds four states: the start body's two fields for check 5, the
   4 s state and the 8 s state.
5. Parallel rows: one directory per process, `--only` with a comma-separated list, `table` reading
   every row directory under `--in`, and two regression flags.
6. `v4d-0p1` is costed at about 3 min by the measured scaling, where the brief has 2 min.
7. The forecast numbers and confidences, F39 to F45. F44 keeps the brief's "all four grids", three of
   which are in-sample.
8. Item 5 classifies the `v4u` and `v4k` states for the readings only. On that definition the
   extension's "corner" is the rim top's outer cell.

Gaps found:

- **Rule 12.** The 2015 paper's record says "later work not checked" (`research/1509.08543v1.md`, Not
  checked). This protocol freezes a test of a rule read from that paper. Before the commit, record a
  currency check of the author's later output, or state in item 1 why V4 is exempt.
- **Solver maxima.** The brief gives largest outer `9.93e-12` and balance `9.9e-10`, which are the
  exact runs' figures. Over all 5,355 Newton solves at 0.1 and 0.05 µm the maxima are `9.944e-12` and
  `9.982e-10`, both on frozen-all batched runs (`drafter/probe-facts.log`). Item 3 gives both.
- **Probe summary figure.** `probe/summary.txt` section 4 gives the finest pair of `L - 4 µm` at 8 s as
  13.8%. The values in `probe/table.log` give 12.10% (`drafter/derived.log`). The protocol does not
  quote this figure; Plan changes records the correction.
- **HEAD moved.** HEAD is now `218f0e0` (WP3 seams, another session). That commit changed `solver-cpu`,
  which the harness loads at import (`references.ts:10`), and added 969 lines to the plan's WP3.
  `solver-axi`, `core`, `verification` and the V1 and V1b evidence are unchanged since `9c0eadc`.
  The tree again carries another session's uncommitted `solver-cpu` changes (`lk-solver.ts` and a
  new `lk-event-stepping.test.ts`). Run check 11, the rows and the exact suite on a committed tree.
- **Row-record size.** `v4t-0p05` will have about 3,630 events. At V1b's 840 bytes per event plus the
  runs, its record is several megabytes, and all thirteen come to about 10 MB. The brief commits row
  records to evidence, so ADR 0061's line between concise records and bulk payloads may apply.

---

#### WP4 V4 protocol (registered 2026-12-0X, before any V4 code)

V4 asks whether the design note's rule for stepped surfaces converges as the cells shrink, on a growing column. The governing text, verbatim, comes from three places. WP4's step: "V4 faceted column at -5 C with M1 at cells of 0.4, 0.2, 0.1 and 0.05 µm. Check: length, radius and hollow depth at a fixed time; converged if the two finest differ by under 5%." G4's row: "V4 converged means the two finest grids differ by under 5%. Not converged: January narrows as WP4 states." WP4's list: "If V4 does not converge with cells below the kinetic length, record it as a finding about facet-and-step lattice rules. January then holds WP2's note, WP8 and one question: which rule for stepped surfaces converges, tried first in two dimensions." As with V1b, kinetics in this solver rest on two readings of the V1–V3 protocol, item 6's 32-cell reading and the item 3 amendment, both kept by the maker on 2026-12-01 (Plan changes). F9, "Hollow depth converges only at cells of 0.1 µm or smaller" (60%), is marked by item 6.

A scratch design probe built the rule on the solver and ran it on every grid, and a probe extension ran the two comparison arms. Both are committed with this registration in [`evidence/phase10-axisymmetric-v4/`](../../evidence/phase10-axisymmetric-v4/): `probe/` (start with `summary.txt`), `probe/ext/`, `challenge/`, and `drafter/` (the drafter's arithmetic on the probe's records). Their numbers are probe values, not solver results. On the rule as built, radius converges and volume converges slowly, but hollow depth and the growth in length do not. At 8 s, hollow depth's three pairs differ by 26.07%, 25.00% and 19.53% (`probe/table.log`); the last pair uses frozen-field batching, four completions per field solve. The probe associates this with the rim top, the only facet-law part of the basal end once a hollow opens. The rim top stays a few cells wide on every grid, so it sharpens as the cells shrink, and at 4 s its outer cell's surface value rises from 0.127% to 0.165% (`probe/summary.txt`, section 4). The extension applies one M1 basal law on every face, with no top-terrace test; there the hollow-depth pairs shrink (7.18%, then 4.60% at 8 s), and its constant arm converges in length and radius (`probe/ext/table.log`). V4 is therefore expected to read not converged, and this protocol says so before any V4 code. Everything here is numerics and development evidence about one lattice rule on one case: no physical claim, no validation claim, no test hook.

**1. Package and repository.**

- **Arm.** A fourth named arm, `top-terrace` (`set` `M1`), is recorded in every result. Item 2's classification gives each boundary cell core's `alphaHK(facet, T, s, M1)` on a top terrace and coefficient one elsewhere. Kinetics come from `core/src/libbrecht.ts` unchanged (`d18d3086…`). M1's source-currency check is V1b's (item 1), and V4 freezes no new parameter.
- **`solver-axi/src`.** A new `terrace.ts` holds the classes, runs, top flags, the law per cell and `F = 1` on top terraces. The per-cell closure goes in `kinetics.ts`, and a sibling Newton entry built from V1b's pieces goes in `newton.ts`, so `solveNewton` keeps its bytes. `growth.ts` gains the reclassification after each completion and a sibling export that grows to an end time with readouts; it shares `growCrystal`'s stepping, and `growCrystal`'s signature and results stay unchanged. Exports go in `index.ts`. `assembleOperator` refuses the new arm, as it refuses `uniform-facet`. The source still imports only `@vcc/core` and its own files.
- **Harness `verification/axisymmetric/`.** The V4 roster and its -5 C producer go in `cases.ts` and `table.ts`; `AXI_CASES` and `V1B_CASES` are unchanged. Item 5's measures go in a new `measures.ts`, item 8's copies in `checks.ts` and a V4 table in `table.ts`. `main.ts` gains `--set v4` for `rows` and `table`. Under it, `rows --only` takes a comma-separated list of prefixes, and `table` reads every row directory below `--in` and takes `--regression` and `--regression-v1b` (check 11). `references.ts` refuses the new arm by name in its two arm switches, which the typecheck needs. The V1–V3 and V1b commands and outputs are unchanged.
- **Field file and row record.** Each row has one field file. It holds the states at 4 s and 8 s and, for `top-terrace`, the start body's two converged fields (check 5). A state holds the filled cells, the fills, the field, the operator and, under `top-terrace`, every boundary cell's class and law. The row record holds the file's sha256 and bytes. For every solve it also holds the completions, the measures and the top-terrace runs (kind, line, first and last cell, end kinds), coded as numbers.
- **Tests.** A new `solver-axi/test/terrace.test.ts` covers hand-built shapes: a cylinder, a hollowed column with a rim, a one-cell spike, a staircase, kink and concave cells, axis and mirror-plane ends, and a down-step. Growth tests check that an end-time run's events before the cut equal a radius-rule run's and that the 4 s readout equals a run ended at 4 s, both bit for bit, and that the ledger closes with the cut. Item 8's two controls go in `negative-controls.test.ts`. Harness tests check the verdict, F9's marking and check 13 on constructed records. The one root change is the `solver-axi` floor in `runner/test/suite-integrity.test.ts`, from 8 to 9. Nothing else in the repository changes, and the existing arms keep their bytes (check 11).
- **Outputs.** Rows go to the ignored `out/phase10-axisymmetric-v4/`. The table, row records, logs, receipt, review and results page go to `evidence/phase10-axisymmetric-v4/`, pinned in `evidence/MANIFEST.json`. The fields stay in `out/`, with their digests in the row records. Their NAS fate is settled at worktree closeout, with the V1 and V1b fields (Rule 15).

**2. Discretization.** V1–V3 item 2 and V1b item 2 are unchanged except for the core, the area factor on top terraces and the crystal faces under `top-terrace`.

- *Grid.* The uniform core is fixed at 6.4 µm in r and 10.4 µm in z, in place of item 2's `max(4, ceil(R_c/2h))` cells. Item 2's stretch follows, at ratio 1.1 lowered to land, to 1,200 µm in r and z, with the monopole on both outer faces. The core has 16 × 26 cells at 0.4 µm and 128 × 208 at 0.05 µm. `n` is 6,375, 11,781, 24,564 and 60,401 (`probe/table.log`). `v4d-0p1` has a core of 8.0 × 12.0 µm (80 × 120 cells) and extends to 2,400 µm, with `n` 32,361.
- *Far field.* `L` is at most about 7 µm at 8 s, so the monopole's error is about `(L/R_out)^2 = (7/1200)^2 = 3.4e-5`, the order V1–V3 item 4 admits as free space (`2.5e-5` there). This protocol reads the design note's "at least 200 crystal radii" on the equatorial radius, about 3 µm at 8 s (`R0` 2.95 to 3.02 µm, `probe/table.log`). On that reading 1,200 µm is about 400 radii, or 171 half-lengths of 7 µm. V4 compares grids and arms under this one far field, and `v4d-0p1` measures the effect of doubling it (`(7/2400)^2 = 8.5e-6`).
- *Start.* The start is a cylinder of radius 2 µm and half-length 4 µm, by cell-centre fill (the harness's `disc` body, strict `<`). It is exact on every grid, from 5 × 10 cells at 0.4 µm to 40 × 80 at 0.05 µm.
- *Classification.* This is the design note's rule exactly as the probe built it (`probe/v4lib.mts`, header and `classify`):
  1. A boundary cell is an empty cell with a filled face neighbour. The axis and the mirror plane are not faces.
  2. A cell with exactly one filled face neighbour, in z, is basal-facing: up if the ice is below, down if above. One with exactly one, in r, is prism-facing: out if the ice is at smaller r, in if larger. Filled neighbours in both r and z make a kink cell. Two along one direction only (below and above, or both sides in r) make a concave cell. Kink and concave cells are never terrace cells.
  3. A run is a maximal set of adjacent cells of the same facing and sense: along r in one row (basal), or along z in one column (prism).
  4. A basal run that reaches `i = 0` ends at the axis, and a prism run that reaches `j = 0` ends at the mirror plane. Any other end depends on the cell diagonally beyond it in the supporting row or column, the filled layer the run sits on. If that cell is empty, the end is an outside edge. If it is filled, the end is a step: the neighbour beyond the end is then ice, a kink or a concave cell. A down-step is therefore an outside edge.
  5. A top terrace is a run whose two ends are each the axis, the mirror plane or an outside edge.
- *Reclassification.* Cells are reclassified, with the faces and area factors, after every completion event and before the next solve. The classification depends on the occupancy only, so a solve does not change it. Observed in every probe run, though not a rule: a boundary cell's law switched only from a facet law to coefficient one, never back (`probe/summary.txt`, section 1).
- *Closure.* A top-terrace cell takes V1b item 2's closure with its facet's M1 law and `F = 1`: the basal law on basal-facing runs, the prism law on prism-facing runs. `F = 1` is the design note's facet clause, which V1–V3 item 2 deferred to V4. Every other boundary cell takes coefficient one, `G = D A / (h/2 + F X0)` with item 2's window `F`. That closure is linear in the field, for either sign of the cell value. Each cell has one coefficient, shared by its crystal faces, and its uptake is `c_sat G sigma_P` as in item 2. A non-positive uptake stops the growth with the solver's existing error. Neither the probe nor the extension met a non-positive cell value.

**3. Solver.** V1b item 3 applies with its tests and limits unchanged: the outer test `1e-11` with balance `1e-9`, the inner targets with forcing `1e-3 m`, full steps, 50 Newton steps, 20,000 inner iterations, the named failures and the `enclosed-vapor` refusal.

- *Convexity.* A coefficient-one cell's Jacobian coefficient is its own conductance. Each cell's uptake is then either affine or V1b's convex nondecreasing closure, so the mixed system stays a convex M-function (V1b item 3's argument).
- *Probe record.* The probe met these limits on all 5,355 Newton solves of its runs at 0.1 and 0.05 µm, exact and batched, in at most 6 steps each. The largest outer measure was `9.944e-12` and the largest balance `9.982e-10`; on its exact runs they were `9.931e-12` and `9.912e-10` (`drafter/probe-facts.log`). Values just under the limits are where Newton stops under the inner forcing, not a float64 floor.
- *Contingency, registered now.* A named failure in any row stops the V4 reading. The failure is diagnosed and recorded, nothing is rerun before a dated plan entry, and tolerances never change silently.
- *Starts.* Each row's first solve starts from `u = 0`, and every later event starts warm from the previous event's field. For check 5, a `top-terrace` row also solves its start body from the converged field of the constant arm at coefficient one. That field lies below the solution whenever each top-terrace coefficient at the solution is under `1/sqrt(2)`, the window's smallest `1/F`. For the basal law that means a surface value under 0.285%; the probe's basal rim reads 0.09% to 0.17%.
- *Existing arms.* `uniform-facet` and `constant` rows take their existing paths unchanged: V1b's Newton, and item 3's `solvePcg`.
- *Growth.* V1b's event stepping is unchanged (complete every `f >= 1 - 1e-12` with a rounding credit, reclassify, rebuild faces and `F`, re-solve warm), with two additions. *End time:* the step whose earliest completion would reach or pass `t_end = 8 s` (`earliest >= t_end - time`, the probe's test) is cut at `t_end`. Every boundary cell's fill advances by its rate over the remaining time, in the step's own arithmetic, no cell completes, and the cut's supply enters the ledger; a fill that rounding would take above one is held at one and counted (none expected). *Readout at 4 s:* in the step for which the same test would cut at 4 s, the fills are advanced to 4 s on a copy with no completion, and the field and operator are the last solve's. The trajectory does not change, so the 8 s run equals an uninterrupted one and the 4 s state equals a run ended at 4 s; done this way, the extension reproduced the probe's separate 4 s and 8 s runs exactly at 0.4 and 0.2 µm (`probe/ext/table.log`, lines 23 to 26). Both states are published, with the field file's digest in the row record (item 1).

**4. Roster.** -5 C, 101325 Pa, `sigma_inf` 0.01, `X0` 0.1427 µm (`probe/constants.log`), and M1 from core. Item 2's start and grids, at `h` 0.4, 0.2, 0.1 and 0.05 µm (ids `0p4`, `0p2`, `0p1`, `0p05`). Every row grows to 8 s, with a readout at 4 s.

- *Verdict arm* (`v4t-<h>`): `top-terrace`.
- *Diagnostic* (`v4u-<h>`): `uniform-facet` basal, V1b's arm unchanged, with one M1 basal law on every crystal face and the window `F` everywhere. It keeps the nonlinear law at corners and drops the top-terrace test, which the design note names as the first suspect.
- *Control* (`v4k-<h>`): `constant` at `alphaHK` 0.1, V1's arm unchanged. It is the mark's positive control on this geometry and stepping.
- *Domain* (`v4d-0p1`): `top-terrace` at 0.1 µm with a core of 8.0 × 12.0 µm and an outer extent of 2,400 µm, read against `v4t-0p1`. Rule 14A: the domain could move the rim by accident; check 13 places the crystal in the core but does not measure that effect; and the row costs about three minutes.

Thirteen rows. Both finest grids lie below the kinetic length, so a not-converged reading meets the WP4 list's condition.

**5. Measures and readings.** On each published state the harness computes the probe's measures from the filled cells and fills (`probe/summary.txt`, section 1, verbatim):

- "`H_i` is the top edge of the highest filled cell in column i, plus h times the fill of the cell above it."
- "Half-length `L` = max over i of `H_i` (the rim, once a hollow exists)."
- "Hollow depth `D = L - H_0`, where `H_0` is the axis column."
- "`R0` is the outer edge of row 0 (the mirror plane) plus h times the fill of the cell beyond it." `Rmax` is the largest such radius over the rows (`probe/v4lib.mts`, `measureShape`).
- "`V` is the volume of both halves, completed plus partial."

Columns are read outward from the axis and rows upward from the mirror plane, inside the core, each up to the first without ice. For the finding the harness also records, from its own classification (check 12): every solve's top-terrace runs; the rim top, at each solve the basal-up top-terrace run in the highest row (ties to the larger r), and its width in cells time-weighted over 4 to 8 s, each solve's classification counting until the next solve and the last until 8 s (time without a rim top is reported, not counted); the surface value of the rim top's outer cell (its largest r) at 4 s and 8 s, from the published field and the row's own closure; the law switches between consecutive solves, facet law to one and back; and at 4 s and 8 s the one-cell rim and plate cells as the probe counts them, which the design note reads as its sixth failure mode, not as growth. The `v4u` and `v4k` states are classified the same way for these readings; their laws do not use it. A pair is `(x_fine - x_coarse)/x_fine` and an increment `x_fine - x_coarse`; the observed order over three grids is `log2` of the ratio of successive increments; growth-relative pairs use `L - 4 µm` and `R0 - 2 µm` in place of `L` and `R0`. All are unrounded.

**6. Verdict.**

- *Converged.* V4 is converged when, for `top-terrace` at 8 s, each of `L`, `R0` and `D` differs between 0.1 and 0.05 µm by under 5% of its 0.05 µm value: `|x(0.05) - x(0.1)| < 0.05 x(0.05)`.
- *Not converged.* Otherwise G4's V4 reading is "not converged". The finding about facet-and-step lattice rules is recorded for this case, with item 5's mechanism readings, and January narrows as the WP4 list states. The finding is an association on one case at one temperature, not a demonstrated mechanism (Rule 13).
- *Unread.* The verdict is not read while any row has a named failure, a refusal or a failed check (item 3's contingency).
- *Control.* If `v4k`'s `L` or `R0` differs by 5% or more between 0.1 and 0.05 µm at 8 s, the results page says that the V4 verdict cannot be laid on the facet rule.
- *Reported, not deciding:* every pair at 4 s and 8 s for every arm; the increments and observed orders over the three finest grids; the growth-relative pairs, because `L` includes the identical 4 µm start (in the probe `L`'s finest pair at 4 s is 2.90%, that of `L - 4 µm` 10.37%; `probe/table.log`, `drafter/derived.log`); `V`, `Rmax` and item 5's readings; `v4u` by the verdict's rule, as a diagnostic; `v4d-0p1` against `v4t-0p1`, measure by measure; and `v4k`'s `D`, not read: a shallow dish of 0.07 to 2.08 cells whose pairs differ by 22% to 71% (`probe/ext/table.log`).
- *F9.* F9 is a hit when `top-terrace`'s `D` at 8 s differs by under 5% between 0.1 and 0.05 µm, and by 5% or more between 0.2 and 0.1 µm; otherwise it is a miss. The rule follows the forecast's words. It is fixed after the probe, which expects a miss (25.00% and 19.53%).
- *No tuning.* Nothing is tuned. An implementation error is fixed and rerun, and both runs are reported.

**7. Probe agreement and forecasts.**

*Probe agreement* is an implementation check, not a forecast. The solver's `v4t` rows must equal the probe's `L`, `R0`, `D` and `V` within 0.1% relative, at 0.4, 0.2 and 0.1 µm (4 s and 8 s) and at 0.05 µm (4 s) (`probe/runs/h<h>-s1-t<4|8>-K1.json`). The `v4u` and `v4k` rows must likewise equal the extension's at 0.4, 0.2 and 0.1 µm, at 4 s and 8 s (`probe/ext/runs/v4u-<h>.json`, `v4k-<h>.json`). Agreement is expected far inside 0.1%. The probe's growth loop, copied into the extension with only the readout and the two arms added, reproduces the probe's own runs exactly and equals `growCrystal` event for event on those arms, and its Newton port reproduced `solveNewton` bit for bit (`probe/ext/table.log`, lines 11 to 32; `probe/selftest.log`). A larger difference is diagnosed before the table is read, and both values are reported.

The probe ran `v4t` with exact stepping to 8 s at 0.4, 0.2 and 0.1 µm and to 4 s at 0.05 µm, and reached 8 s at 0.05 µm only with frozen-field batching; the extension ran `v4u` and `v4k` at 0.4, 0.2 and 0.1 µm. New are `v4t-0p05` exact to 8 s, `v4u-0p05`, `v4k-0p05`, `v4d-0p1` and the verdict. The forecasts cover only these, except F44's three in-sample grids, which it names. A forecast hits only when every clause holds on every row it names, counting a row only when every solve it reports converged; otherwise it misses, with the count of clauses inside. Bounds are inclusive and values unrounded, all at 8 s.

| # | Forecast | Conf. | Basis |
|---|---|---|---|
| F39 | V4 reads not converged: `v4t`'s `D` differs between 0.1 and 0.05 µm by 5% or more | 90% | Probe `D` pairs: 26.07%, 25.00%, 19.53% (the last frozen-field). A pass needs `D` at 0.05 µm under 1.9433 µm, 15.3% below the frozen-field 2.2942 µm. That batching raised `D` by 12.14%, 7.72% and 0.30% at 0.4, 0.2 and 0.1 µm (`drafter/probe-facts.log`, `derived.log`) |
| F40 | `v4t-0p05`: `L` 6.80 to 7.00 µm, `D` 2.10 to 2.45 µm, `R0` 3.00 to 3.06 µm | 75% | Frozen-field row: `L` 6.9443, `D` 2.2942, `R0` 3.0219 µm. Its error at 0.1 µm: `L` +0.53%, `D` +0.30%, `R0` -0.43%, larger at 0.2 and 0.4 µm with the same signs. The ranges admit errors of -0.80% to +2.12% (`L`), -6.36% to +9.25% (`D`) and -1.24% to +0.73% (`R0`) (`drafter/derived.log`) |
| F41 | `v4k`: `L` differs between 0.1 and 0.05 µm by under 1.5%, and `R0` by under 0.5% | 85% | Extension pairs: `L` 0.13%, 0.31%; `R0` 0.33%, 0.08%. The next `L` pair is 0.74% at the observed order -1.25, or 0.31% if the increment repeats. The next `R0` pair is 0.02% to 0.08% (`probe/ext/extrapolate.log`) |
| F42 | `v4u` converges by item 6's rule: `L`, `R0` and `D` each differ by under 5% between 0.1 and 0.05 µm | 70% | Extension `D` pairs: 7.18%, 4.60% (increments 0.0647 and 0.0435 µm; order 0.57). The next pair is 3.00% at that order, or 4.40% if the increment repeats; it stays under 5% unless the next increment exceeds about 0.050 µm. `L` pairs 0.27%, 0.23%; `R0` pairs -0.14%, -0.13% (`probe/ext/table.log`, `extrapolate.log`) |
| F43 | `v4d-0p1` reads within 0.5% of `v4t-0p1` in `L`, `R0` and `V`, and within 3% in `D` | 70% | Uncertain. A smooth response is small: a core of 8.0 × 12.0 µm moved every `v4u` measure by at most 0.02% (`probe/ext/table.log`, lines 113 to 118), and the monopole term falls from 3.4e-5 to 8.5e-6. But `top-terrace` floors grow plateaus that turn on near-ties of completion times (at 0.1 µm, 0.505 s of the 8 s; `probe/plateaus.log`), and this change may flip them. Frozen-field batching at 0.1 µm, a larger change, moved `L`, `R0`, `V` and `D` by at most 0.53%, 0.43%, 0.05% and 0.83% |
| F44 | The rim top's width, time-weighted over 4 to 8 s, lies in 2 to 6 cells on all four `v4t` grids, and in 3.0 to 5.0 cells at 0.05 µm | 80% | Item 5's definition applied to the probe's terrace histories: 2.42, 3.11 and 3.29 cells at 0.4, 0.2 and 0.1 µm (in-sample). At 0.05 µm, 3.98 cells with frozen-field batching, which raised the width by 0.09 to 0.27 cells on the coarser grids (`drafter/probe-facts.log`) |
| F45 | Every row takes under one hour of wall time, and the thirteen take under 2.5 core-hours | 85% | Item 9: the slowest row, `v4t-0p05`, takes about 30 to 34 min, and all thirteen about 1.4 core-hours at the probe's speed |

**8. Checks and controls.** Every check is recomputed from public state, and the V4 table refuses to assemble while any registered row or check result is missing. Checks keep V1b item 8's numbers. Checks 4, 6 and 10 do not apply to growing columns. On `v4u` and `v4k` rows, checks 2, 3 and 7 are V1b's and V1–V3's, unchanged.

1. Volumes and face areas, as in item 8.
2. The operator at each published state is symmetric with item 2's signs, and its row sums equal the crystal plus outer conductances. Every entry equals the copy's, and the copy sees the closure (V1b item 8, as corrected).
3. The outer test holds at each published state, recomputed with the harness's copy. The copy has its own classification (check 12) and its own closure: core's `alphaHK`, its own bisection, `F = 1` on its own top terraces and the window `F` elsewhere. It keeps the solver's order of arithmetic, so that a measure near `1e-11` reads what the solver read; the probe's exact runs reach `9.931e-12`. Reported and recomputed uptakes agree to `1e-10` relative, and the one-norm bound is recomputed and reported. Every other solve is tested from its record.
5. On `top-terrace` rows, the two starts of item 3 agree in uptake to `1e-9` relative.
7. `1 <= F <= sqrt(2)` on coefficient-one cells, `F = 1` on the copy's top-terrace cells, and the solver's `F` equals the copy's on every cell.
8. The growth ledger, as in item 8, with the cut's supply included. No fill exceeds one. At 4 s and 8 s a fill at or above `1 - 1e-12` stays partial and is reported; at every earlier event the completion rule holds.
9. The import-boundary test, unchanged. `terrace.ts` is reached from `index.ts`.
11. After the V4 code, `rows` without `--set` writes the 46 V1–V3 rows to `out/phase10-axisymmetric-v4/v1v3-regression`, and `rows --set v1b` writes the 20 V1b rows to `out/phase10-axisymmetric-v4/v1b-regression`. The V4 table refuses to assemble unless all 66 are present and each `field.sha256` equals the committed one in `evidence/phase10-axisymmetric-v1/rows/` or `evidence/phase10-axisymmetric-v1b/rows/`. The comparison runs on the pinned Node (`.nvmrc`, 24.13.1).
12. *New.* The harness's own classifier, written from item 2's text with no runtime import from `solver-axi`, agrees with the solver's class and law on every boundary cell of every published `top-terrace` state, and its top-terrace runs equal the solver's recorded runs at every solve, each solve's occupancy rebuilt from the recorded completions. Rule 14A: by accident the solver could misread item 2 (an end test, a sense, a tie), so that the verdict tests a rule other than the registered one; every `v4t` number and item 5's readings depend on it; check 3 sees only errors that change a law, and the hand-built shapes only the cases their author chose; the check costs one linear pass per solve.
13. *New.* At 8 s every filled or partly filled cell lies at least 3 µm inside the uniform core, in r and in z, and 2 µm on `uniform-facet` rows; otherwise the row is invalid. Rule 14A: by accident the crystal could grow into the stretched cells, which widen by 1.1 per cell, and be under-resolved there, moving `L`, `R0` and `D`; no other check reads the crystal's place against the grid; the check costs one pass over the final state. The 2 µm is measured: on `uniform-facet` rows the prism face bulges to margins in r of 2.40 to 2.60 µm at 8 s, and a core of 8.0 × 12.0 µm moved no `v4u` measure by more than 0.02% (`probe/ext/table.log`, lines 62 to 64 and 113 to 118). The probe's `top-terrace` rows keep at least 3.20 µm and the extension's constant rows 3.20 µm (`probe/ext/margins-tt.log`, `probe/ext/table.log`).

Each control is executed (lesson B1; AGENTS.md Rules 6 and 9), by module replacement in `negative-controls.test.ts`, on `v4t-0p4` grown to 8 s. That crystal is stepped: the probe's hollow there is 1.02 µm deep. On the start cylinder every run is already a top terrace (`probe/selftest.log`), so a control there would show nothing.

- A classifier that makes every terrace a top terrace must fail checks 3 and 12, and check 2 sees it too. This shows that the copy and check 12 catch a classification error that leaves the solver running.
- An area factor not reset to one on top terraces must fail checks 3 and 7, and check 2 sees it too. This shows that the copy's facet clause does not lean on the solver's.

**9. Costs.** Probe and extension on this host, Node v24.13.1, not transferable (Rule 11). To 8 s: `v4t` 1.1, 10.9 and 124.4 s at 0.4, 0.2 and 0.1 µm (`probe/table.log`); `v4u` 1.2, 11.0 and 123.4 s; `v4k` 0.4, 4.7 and 58.3 s (`probe/ext/table.log`). At 0.05 µm, estimated: `v4t` about 30 to 34 min (1,716 solves to 4 s took 897.5 s, 523 ms per solve with one other probe process running, and 8 s takes about 2.1 times the solves, as at 0.1 µm; `drafter/derived.log`), `v4u` about 31 min and `v4k` about 12 to 14 min (`probe/ext/summary.txt`, section 6). `v4d-0p1` takes about 3 min (`n` 32,361 against 24,564, at the cost growth the extension measured for a larger core). In all about 1.4 core-hours; check 11's reruns add about 7 min (V1b's summed row times, 147.3 s and 295.8 s). The rows are independent and run as four processes at once, each in its own directory: `v4t-0p05`; `v4u-0p05`; `v4k-0p05` then `v4d-0p1`; and the nine coarser rows one after another. Each is expected under the one-hour rule, so there is no resume code; a killed row is rerun. The results page records host, Node version, actual concurrency, each row's wall time and the exact commands.

**10. Execution.** The probe, extension, challenge and drafter folders are committed and pinned with this registration, before any V4 code. `lint:rule7` skips `.mts`, `.txt`, `.log` and `.json`, so they are checked by hand with the lint's matcher (on 2026-12-01, the probe's 217 files: no Rule 7 name, no `Math.random`). Order: `terrace.ts`, the closure and Newton entry, the end time and readout, with their tests; check 11's two reruns, as two processes; the rows; the table; the results page; one non-author review; exact `npm.cmd test`. The V4 table is committed by Dec 18, WP4's check date, and G4 reads it on Dec 24.

```text
npx.cmd vitest run solver-axi/test
node verification/axisymmetric/main.ts rows --out out/phase10-axisymmetric-v4/v1v3-regression
node verification/axisymmetric/main.ts rows --set v1b --out out/phase10-axisymmetric-v4/v1b-regression
node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p05 --out out/phase10-axisymmetric-v4/rows/a
node verification/axisymmetric/main.ts rows --set v4 --only v4u-0p05 --out out/phase10-axisymmetric-v4/rows/b
node verification/axisymmetric/main.ts rows --set v4 --only v4k-0p05,v4d-0p1 --out out/phase10-axisymmetric-v4/rows/c
node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p4,v4t-0p2,v4t-0p1,v4u-0p4,v4u-0p2,v4u-0p1,v4k-0p4,v4k-0p2,v4k-0p1 --out out/phase10-axisymmetric-v4/rows/d
node verification/axisymmetric/main.ts table --set v4 --in out/phase10-axisymmetric-v4/rows --regression out/phase10-axisymmetric-v4/v1v3-regression --regression-v1b out/phase10-axisymmetric-v4/v1b-regression --out out/phase10-axisymmetric-v4/table.json
npm.cmd test
```

`rows` never overwrites a finished file. Rows and table are separate steps, so no step supplies both sides of its own comparison (Rule 9). The table recomputes every measure, pair, verdict, forecast and agreement, and it reads the probe's side from the committed probe records.

---

#### Plan changes entry

- **2026-12-0X, WP4 V4 protocol registered (the agent's).** A subagent on Claude Opus 5.5 drafted the [protocol](#wp4-v4-protocol-registered-2026-12-0x-before-any-v4-code) from the author's design brief and three scratch sources: a scratch design probe by one agent on the same model, which built the rule on the solver and ran every grid; a probe extension, which ran the `uniform-facet` and constant arms and the readout; and a read-only code map. [To fill after the challenge: each challenger's model, what it reran or checked, its findings and what was applied, and whether a second pass ran.] The protocol reads or changes WP4's text in these places:
  - *Not in V4.* The design note's second readout, hollow depth "with a stated physical reach", is dropped, for two reasons. First, the probe places the non-convergence at the rim top. The rim top is a top terrace, which a reach on lower terraces does not change, and length, which includes the rim, does not converge either. Second, a physical surface-diffusion length is unanchored: the 2015 paper cites about 5 µm and about 10 nm ([record](../../research/1509.08543v1.md), p. 4). The reach moves to January's question, as one candidate rule. Also not in V4: relief under one cell, any physical claim, a second temperature and a second far field.
  - *Fixed time and the two finest.* The fixed time is 8 s, with a 4 s readout reported. Length is the half-length `L` and radius the equatorial `R0`; `Rmax` is reported. "The two finest differ by under 5%" is read for each of `L`, `R0` and `D`, relative to the 0.05 µm value, and "under" is strict.
  - *Far field.* The design note's "at least 200 crystal radii" is read on the equatorial radius. On that reading 1,200 µm is about 400 radii, or 171 half-lengths. A domain row at 2,400 µm measures the effect.
  - *Area factor.* `F = 1` on top terraces: the facet clause that V1–V3 item 2 deferred to V4.
  - *Stepping.* Stepping is exact on every grid; the design note's allowance to share solves is not used (Tried and rejected).
  - *First suspect.* The design note names the top-terrace test as the first suspect. V4 adds three row sets around it: the `uniform-facet` arm, which separates that test from the nonlinear law at corners; the constant arm, the mark's positive control; and a domain row.
  - *Forecasts.* F9 gains a marking rule, fixed after the probe, which expects a miss. F39 to F45 join the forecasts with their own rules.
  - *Checks.* V1b item 8's numbers are kept; checks 4, 6 and 10 do not apply. Checks 12 and 13 are new, and check 13 takes 2 µm on `uniform-facet` rows (Tried and rejected).
  - *Repository.* The `solver-axi` suite floor goes from 8 to 9, and `references.ts` refuses the new arm by name.
  - *A correction to the committed probe summary.* Its section 4 gives the finest pair of `L - 4 µm` at 8 s as 13.8%. The values in `probe/table.log` give 12.10% (`drafter/derived.log`). The probe folder is committed unchanged, and the protocol does not quote that figure.

#### Tried and rejected entries

- **Batching completions at 0.05 µm, and the column's other supersaturations (WP4 V4 probe, 2026-12-01, before registration).** The design note lets several completions share one solve if the finest grid cannot finish in a few hours. Freezing everything between solves slows growth on every grid: at 0.1 µm, four completions per solve lower `L` by 4.93% and `D` by 21.39% at 8 s. Sharing only the field solve (frozen-field) comes closer at 0.1 µm: two completions per solve move `L` by +0.25% and `D` by +0.83%, four by +0.53% and +0.30% at 31% of the wall time, and eight by +2.06% and +5.90%. The error is larger on coarser grids: four per solve move `D` by +7.72% at 0.2 µm and by +12.14% at 0.4 µm. At 0.05 µm, frozen-field leaves `L`'s finest pair at 5.13%, which crosses the mark by less than its own error. Exact stepping at 0.05 µm to 8 s is estimated at about half an hour (1,716 solves to 4 s took 897.5 s), inside the one-hour rule, so V4 registers exact stepping on every grid. The frozen-field row remains only as the basis of F40 and F44 (probe `table.log` and `runs/`; `drafter/probe-facts.log`). The probe also grew the 0.4 µm column at `sigma_inf` 0.5% to 16 s and at 2% to 4 s; hollow depths were 1.11 and 1.01 µm, against 1.02 µm at 1% to 8 s. V4 keeps 1%: it is V1's and V1b's value and the lowest value in WP5b's list.
- **A core of 8.0 × 12.0 µm for the `uniform-facet` rows (WP4 V4 probe extension, 2026-12-01, before registration).** On the 6.4 × 10.4 µm core the `v4u` rows have margins of 2.40 to 2.60 µm, so the larger core would let check 13 stay at 3 µm for every arm. But it moved no `v4u` measure by more than 0.02%, and it would raise the cost of `v4u-0p05` from about 31 to about 45 minutes, near the one-hour rule: its `n` is 77,361 against 60,401, and at 0.1 µm it took 1.40 times the wall time (172.7 against 123.4 s). Check 13 takes 2 µm on `uniform-facet` rows instead ([extension](../../evidence/phase10-axisymmetric-v4/probe/ext/); `drafter/grid-sizes-v4u.log`).

#### Companion edits

Under the WP4 step "V4 faceted column …", add a status line:

> Status 2026-12-0X: the [V4 protocol](#wp4-v4-protocol-registered-2026-12-0x-before-any-v4-code) is registered below the V1b protocol, before any V4 code. Plan changes lists where it reads or changes this step and the design note.

Rows for the table "Forecasts registered before any run":

| # | Forecast | Confidence | Tested by | Outcome |
|---|---|---|---|---|
| F39 | V4 reads not converged: `top-terrace`'s hollow depth differs between 0.1 and 0.05 µm at 8 s by 5% or more | 90% | WP4, G4 | open |
| F40 | `v4t-0p05` at 8 s reads `L` 6.80 to 7.00 µm, `D` 2.10 to 2.45 µm and `R0` 3.00 to 3.06 µm | 75% | WP4 | open |
| F41 | The constant control's `L` differs between 0.1 and 0.05 µm at 8 s by under 1.5%, and its `R0` by under 0.5% | 85% | WP4 | open |
| F42 | The `uniform-facet` diagnostic converges at 8 s by V4's rule | 70% | WP4 | open |
| F43 | `v4d-0p1` reads within 0.5% of `v4t-0p1` in `L`, `R0` and `V`, and within 3% in `D` | 70% | WP4 | open |
| F44 | The rim top's width, time-weighted over 4 to 8 s, lies in 2 to 6 cells on all four `top-terrace` grids, and in 3.0 to 5.0 cells at 0.05 µm | 80% | WP4 | open |
| F45 | Every V4 row takes under one hour, and the thirteen take under 2.5 core-hours | 85% | WP4 | open |

Marking rules, after the F34 to F36 paragraph:

> **Marking rules for F9 and F39–F45, fixed 2026-12-0X with the [WP4 V4 protocol](#wp4-v4-protocol-registered-2026-12-0x-before-any-v4-code), before any V4 code.** F9 had none. It is a hit when `top-terrace`'s hollow depth at 8 s differs by under 5% between 0.1 and 0.05 µm, and by 5% or more between 0.2 and 0.1 µm; otherwise it is a miss. The rule follows the forecast's words, and it is fixed after the design probe, which expects a miss. The probe ran `v4t` with exact stepping to 8 s at 0.4, 0.2 and 0.1 µm and to 4 s at 0.05 µm. The extension ran `v4u` and `v4k` at 0.4, 0.2 and 0.1 µm. On those rows the solver is checked against the scratch runs (protocol item 7), and nothing is forecast, except F44's three in-sample grids, which it names. A forecast hits only when every clause holds on every row it names, counting a row only when every solve it reports converged. Otherwise it misses, and the count of clauses inside is recorded. Bounds are inclusive, and values are unrounded and read at 8 s. F45's core-hours are the sum of the rows' wall times.

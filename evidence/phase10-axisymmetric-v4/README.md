# A lattice rule for stepped surfaces on a growing column: V4

Phase 10 two-month program, work package WP4, case V4: does the design note's rule for stepped
surfaces converge as the cells shrink? In `solver-axi`'s `top-terrace` arm a boundary cell on a top
terrace takes core's M1 law for its facet with area factor `F = 1`, and every other boundary cell
takes coefficient one. A cylinder of radius 2 µm and half-length 4 µm grows at -5 C, 101325 Pa and
`sigma_inf` 0.01 to 8 s, read also at 4 s, on cells of 0.4, 0.2, 0.1 and 0.05 µm, under the
[registered V4 protocol](../../docs/plans/phase10-two-month-program-nov30.md#wp4-v4-protocol-registered-2026-12-01-before-any-v4-code)
and the two readings the maker kept on 2026-12-01 (the V1–V3 protocol's 32-cell reading and its
item 3 amendment). **Numerics verification and development evidence about one lattice rule on one
case:** grid agreement, not an error against a reference. No physical claim, no validation claim,
no test hook.

Numbers come from [`table.json`](table.json), [`rows/`](rows), [`logs/`](logs), the
[receipt](verification.json) or the protocol, as named; percentages are rounded for display and
deciding values quoted unrounded. `table --set v4` recomputes every measure, pair, verdict,
forecast and agreement from the row records with their field and events files, check 11's reruns
and the committed probe records in [`probe/`](probe). The challengers' and drafter's records
([`challenge/`](challenge), [`drafter/`](drafter)) are sources of the protocol. Their numbers and
the probe's are scratch values, not solver results. The non-author review is
[`review.md`](review.md).

## Result

**G4's V4 reading is "not converged".** The verdict is read: no row has a named failure, a refusal
or a failed check, and its precondition holds, hollow depth `D` at 8 s being positive on both
finest grids. Every growth solve converged. One fixed-shape solve did not, the 4 × 4 split of
`v4t-0p05`'s 4 s crystal; by item 5 it is not a row and does not stop the reading (Readings,
below). V4 is converged only if the half-length `L`, the equatorial radius `R0` and `D` (`L` less
the axis column's height `H0`) each differ between 0.1 and 0.05 µm at 8 s by under 5% of the
0.05 µm value (item 6):

| `top-terrace` at 8 s | 0.1 µm | 0.05 µm | Pair, `(x(0.05) - x(0.1)) / x(0.05)` | Under 5% |
|---|---|---|---|---|
| `L` | 6.587991875518454 µm | 6.9204701725650335 µm | 0.0480427324670266 | yes |
| `R0` | 3.016596225299059 µm | 3.0299619805963535 µm | 0.0044111957123183654 | yes |
| `D` | 1.8461360481147013 µm | 2.2703831795286523 µm | 0.18686146692737027 | **no** |

**The control passes:** the constant arm (`alphaHK` 0.1) differs between 0.1 and 0.05 µm at 8 s
by 0.24% in `L`, 0.018% in `R0`, 1.03% in `L - 4 µm` and 0.056% in `R0 - 2 µm` (unrounded under
F41), all under 5%. It covers length and radius growth, not hollow depth.

**So January narrows as the WP4 list states:** "If V4 does not converge with cells below the
kinetic length, record it as a finding about facet-and-step lattice rules. January then holds
WP2's note, WP8 and one question: which rule for stepped surfaces converges, tried first in two
dimensions." Both finest grids are below the kinetic length `X0`, 0.14270855714079807 µm
(`physics.kineticLengthM`): `h/X0` is 0.70 and 0.35. G4 reads this table on 2026-12-24.

**The finding, for this case and these grids:** `R0` passes with falling pairs, `L` passes
narrowly and `D` fails, as the probe expected before any V4 code. Item 5's readings sit alongside
the design note's first failure mode, a corner cell that samples a field still changing with the
grid: the surface value at the rim top's outer cell rises as the cells shrink, in its
time-weighted mean on the grown crystals and on fixed crystals, and no reading ties that rise to
`D`'s non-convergence (Rule 13). V4 does not isolate the top-terrace test and cannot tell slow
convergence from none. F9 misses, F39 to F45 hit, and every probe-known value equals its scratch
value bit for bit.

**Not changed.** V4 measures no rule of the 3D oracle: decision 0063 counts a non-convergence at G4
as a finding about facet-and-step lattice rules that bears on the oracle, but no V4 number transfers
to it except through V5's matched cross-check. The V1–V3 reading for G4 (unmet) and V1b's (met)
stand.

## What the rows show

**`R0` and `L` pass their registered clauses and `D` does not.** `R0`'s pairs fall, 1.39%, 0.78%
and 0.44%. `L` passes narrowly, at 4.80%, because its 4 µm start, identical on every grid, sits in
the denominator: its growth `L - 4 µm` differs by 11.38%, reported and not deciding (item 6). `D`
fails at 18.69%. Pairs at 8 s, `(fine - coarse) / fine`, with the observed order over the three
finest grids (`pairs`, `orders`):

| Arm and measure | 0.4 → 0.2 µm | 0.2 → 0.1 µm | 0.1 → 0.05 µm | Order |
|---|---|---|---|---|
| `top-terrace` `L` | 4.50% | 5.53% | 4.80% | 0.132 |
| `top-terrace` `L - 4 µm` | 12.59% | 14.08% | 11.38% | 0.132 |
| `top-terrace` `R0` | 1.39% | 0.78% | 0.44% | 0.819 |
| `top-terrace` `D` | 26.07% | 25.00% | 18.69% | 0.122 |
| `uniform-facet` `D` | 7.18% | 4.60% | 3.47% | 0.356 |
| `constant` `D`, not read | 70.99% | 21.99% | 12.62% | 0.606 |

At 4 s the rule's finest pairs are 2.90% (`L`), 0.62% (`R0`) and 18.48% (`D`), so the rule reads
alike at both times. The other arms' `L` and `R0` pairs, `V`, `Rmax`, `H0`, the other 4 s pairs and
the coarser orders are in the table. **Most of `D`'s change is the rim's height:** from 0.1 to
0.05 µm `D` grows 0.4242 µm as `L` rises 0.3325 µm and `H0` falls 0.0918 µm. `D`'s increments
barely shrink, 0.4616 and then 0.4242 µm.

**`uniform-facet` meets item 6's rule at 8 s (F42 hits), not at 4 s:** read the same way at 4 s,
its finest `D` pair is 6.38%, so its two times disagree. Its `D` increments at 8 s, 0.0647, 0.0435
and 0.0339 µm (order 0.356), cannot tell slow convergence from none either. It differs from the
rule in three ways (no top-terrace test, the window `F` where the rule sets `F = 1`, the basal law
on prism faces), so it does not show that the top-terrace test causes the rule's non-convergence
(item 4). `v4d-0p1` (core 8.0 × 12.0 µm, extent 2,400 µm) reads above `v4t-0p1` by 0.0023% (`L`),
0.0030% (`R0`), 0.0079% (`D`) and 0.0084% (`V`) at 8 s, and by at most 0.0105% at either time
(`domain`).

### Readings: an association, not a mechanism

None decides the verdict (item 5). The rim top is the basal-up top-terrace run in the highest row.
On the rule it stays a few cells wide, and its outer cell's surface value, time-weighted over 4 to
8 s, rises with each halving (`readings.rimTop`). Every solve had a rim top; a snapshot catches one
point of the rim's layer cycle, so no trend is read from one.

| `top-terrace`, 4 to 8 s | 0.4 µm | 0.2 µm | 0.1 µm | 0.05 µm |
|---|---|---|---|---|
| Rim top's width (cells) | 2.4216 | 3.1075 | 3.2945 | 3.8458 |
| Outer cell's surface value, mean | 0.1157% | 0.1263% | 0.1375% | 0.1459% |
| Minimum to maximum | 0.1041–0.1268% | 0.1056–0.1421% | 0.1026–0.1549% | 0.0930–0.1653% |
| Snapshot at 8 s | 0.1205% | 0.1111% | 0.1458% | 0.1247% |

**Fixed shapes.** Each `v4t` row solved its 4 s crystal again with every cell split 2 × 2 and
4 × 4, beside the start body's end-face corner from check 5's solve from `u = 0`
(`readings.fixedShape`):

| Outer cell's surface value | 0.4 µm | 0.2 µm | 0.1 µm | 0.05 µm | 0.025 µm | 0.0125 µm |
|---|---|---|---|---|---|---|
| `v4t-0p4`'s 4 s crystal | 0.1268% | 0.1424% | 0.1576% | | | |
| `v4t-0p2`'s | | 0.1421% | 0.1570% | 0.1698% | | |
| `v4t-0p1`'s | | | 0.1542% | 0.1670% | 0.1767% | |
| `v4t-0p05`'s | | | | 0.1653% | 0.1752% | 0.1819%, not converged |
| Start body's end-face corner | 0.1349% | 0.1517% | 0.1681% | 0.1823% | | |

Over the converged solves each halving of a grown crystal's cells raises the value by 0.0098 to
0.0156 percentage points, and of the start body's by 0.0142 to 0.0168, while at one cell size the
grown crystals differ by at most 0.0045 points: in this solver the rise comes with the cell size,
and that it drives `D`'s non-convergence is not shown. The 4 × 4 split of `v4t-0p05`'s crystal
ended in `newton-step-limit` after 50 Newton steps (outer measure 7.85e-13, balance 1.12e-9
against 1e-9; [row record](rows/v4t-0p05.row.json)), so its value, 0.0067 points above the 2 × 2
split's, is an unconverged iterate's; by item 5 it does not stop the reading. Those figures meet
two of item 3's four stall-signature conditions, and the record keeps neither of the others. The
other seven converged in 6 Newton steps each.

**One-cell features**, counted as the probe counts them (the design note's sixth failure mode), are
zero at 4 s and 8 s on every row except `v4t-0p2` (one rim cell at 8 s) and `v4u-0p4` (one rim and
one plate cell at both times). In the rule's classification no boundary cell on any row went back
from coefficient one to a facet law; on the rule 34, 173, 643 and 2,651 went the other way, from
0.4 to 0.05 µm.

## Checks and controls (protocol items 7 and 8)

| Check | Rows | Worst value | Limit |
|---|---|---|---|
| 1 Volumes and face areas | 13 | 1.8e-15 | 1e-12 |
| 2 Operator at each published state | 13 | 3.3e-16 | 1e-12 |
| 3 Outer test (Newton rows) or scaled residual (constant rows), recomputed | 9 + 4 | 5.4e-12 (`v4d-0p1`); 9.3e-13 (`v4k-0p2`) | 1e-11; 1e-12 |
| 5 A `top-terrace` row's two starts agree in uptake | 5 | 5.9e-12 (`v4t-0p2`) | 1e-9 |
| 7 Area factor, solver against copy | 13 | 0 | 1e-12 |
| 8 Growth ledger with the cut, over the start volume, recomputed | 13 | 2.6e-14 (`v4t-0p05`, `v4u-0p05`) | 1e-12 |
| 11 V1–V3 and V1b rows rerun at `f6842e5` | 66 | 46 of 46 and 20 of 20 field digests equal | equal |
| 12 Harness classifier against the solver | 5 | 0 disagreements | none |
| 13 Margin inside the uniform core at 8 s | 13 | 3.15 µm (`v4k-0p05`); 2.40 µm (`v4u-0p4`) | 3 µm; 2 µm on `uniform-facet`; in whole cells |

Checks 4, 6 and 10 do not apply to growing columns; check 9, the import-boundary test, passed in
both suite runs. Check 3 also tests all 13,604 growth-solve records: the largest outer measure is
9.97e-12 (`v4u-0p05`; 9.999e-13 against 1e-12 on the constant rows), the largest balance 9.99e-10
(`v4d-0p1`); no growth solve took over 6 Newton steps, and no row needed item 3's registered
remedy. Check 8's value is the harness's own recomputation; the solver's recorded
`imbalanceOverStart` reaches 3.8e-14 (`v4t-0p05` at 4 s) and 3.7e-14 (`v4u-0p05` at 8 s), also far
inside 1e-12. No fill reached `1 - 1e-12` at 4 s or 8 s. Check 13 compares whole cells, at least
8, 15, 30 and 60 for 3 µm and 5, 10, 20 and 40 for 2 µm from 0.4 to 0.05 µm, so at 0.4 µm it asks
3.2 µm, which `v4t-0p4` and `v4k-0p4` meet exactly. Check 12 found no disagreement at any
published state or fixed-shape solve, the unconverged one included, nor in the top-terrace runs of
the 5,340 growth solves of the five rule rows.

**Probe agreement** (item 7). On the nineteen probe-known (row, time) pairs, the nine rows at 0.4
to 0.1 µm at 4 s and 8 s and `v4t-0p05` at 4 s, all 76 values of `L`, `R0`, `D` and `V` equal the
scratch values bit for bit, and each of the 13 scratch runs equals its row solve for solve in count,
times, recorded measures and, on `v4t`, top-terrace runs. `v4t-0p05` at 8 s, the verdict's finest
state, has no scratch counterpart: the probe reached it only with frozen-field batching.

**Controls**, by module replacement on `v4t-0p4` grown to 8 s, in the focused suite run
([log](logs/vitest-solver-axi.log)) after the unmutated solver passed every check there, and with
the same counts and results in the exact suite run ([log](npm-test-f6842e5.log)):

- *Every terrace a top terrace* changed 2 and 0 boundary cells at 4 s and 8 s, so its 8 s state
  tests nothing; it fails checks 3 (0.047) and 12 (63 disagreements), and 2 and 7.
- *A down-step read as a step* changed 13 and 5; it fails checks 3 (0.10) and 12 (61), the
  down-step shape of `terrace.test.ts`, and 2, 7 and 13.
- *An area factor not reset on top terraces* covers 5 and 6 top-terrace cells whose window `F` is
  not one (largest 1.3416); it fails checks 3 (0.019) and 7 (0.34), and 2, and passes check 12.

## Forecasts

By the rules fixed before any V4 code: a hit needs every clause on every named row, a row counting
only if every solve it reports converged; ranges inclusive, "under" strict, "or more" inclusive;
values unrounded, at 8 s except F44's. The table counts a row's growth solves, and all converged.
`v4t-0p05`'s record also reports its unconverged fixed-shape solve, which item 5 says is not a row;
had it counted, `v4t-0p05` would not count, and F39, F40, F44 and F45, which name it, would miss
(F9 misses either way).

| # | Forecast (confidence) | Outcome | Numbers |
|---|---|---|---|
| F9 | Hollow depth converges only at cells of 0.1 µm or smaller (60%) | **Miss**, 1 of 2 clauses | `D`'s pair from 0.1 to 0.05 µm, 0.18686146692737027, is not under 5%; from 0.2 to 0.1 µm, 0.25001540922572957, it is 5% or more |
| F39 | The rule's `D` differs between 0.1 and 0.05 µm by 5% or more, so V4 reads not converged (90%) | **Hit** | 0.18686146692737027 |
| F40 | `v4t-0p05`: `L` 6.80 to 7.00 µm, `D` 2.10 to 2.45 µm, `R0` 3.00 to 3.06 µm (75%) | **Hit**, 3 of 3 | 6.9204701725650335, 2.2703831795286523, 3.0299619805963535 µm |
| F41 | The control: `L - 4 µm` under 5%, `R0 - 2 µm` under 1%, `L` under 1.5%, `R0` under 0.5% (80%) | **Hit**, 4 of 4 | 0.010347188857048946, 0.0005600600653272574, 0.002400769723029329, 0.000180245995906935 |
| F42 | `uniform-facet` converges by item 6's rule (70%) | **Hit**, 3 of 3 | `L` 0.002183736693644649, `R0` -0.0016922993776906808, `D` 0.034713411300451705 |
| F43 | `v4d-0p1` within 0.1% of `v4t-0p1` in `L`, `R0`, `V`, within 0.5% in `D` (75%) | **Hit**, 4 of 4 | 0.000023287922334746893, 0.000029679687838305893, 0.0000842127439061005, 0.00007942233071092842 |
| F44 | The rim top's width at 0.05 µm, time-weighted over 4 to 8 s, in 3.0 to 5.0 cells (80%) | **Hit** | 3.8457958930076694 cells, a rim top at all 1,705 solves |
| F45 | Every row under one hour, the thirteen under 2.5 core-hours (85%) | **Hit**, 14 of 14 | Longest `v4t-0p05`, 1879.9156710000002 s; sum 5118.1 s, 1.422 core-hours |

## Commands and costs

Commit `f6842e5` (tree `5d6d2e02ea57f100a3be91e868ec365c73a97b9a`) in the temporary detached
worktree `.claude/worktrees/phase10-detached-runs` with its own `npm.cmd ci` (plan, Plan changes);
Node v24.13.1, the pinned version (`node.allOnPinned`); win32 x64, Intel(R) Core(TM) Ultra 9 285K.
Every row's run block names that commit with a clean tree at start and end, and the table records
it with `clean` true. [`driver.log`](logs/driver.log) shows HEAD `f6842e5` and no dirty line before
the first step and after the table, with the focused suite passing at 19:08:57Z, check 11's reruns
exiting 0 and 0 by 19:13:54Z, the rows 0 by 19:45:16Z and the table 0 at 19:45:26Z.

```text
npx.cmd vitest run solver-axi/test
node verification/axisymmetric/main.ts rows --out out/phase10-axisymmetric-v4/v1v3-regression
node verification/axisymmetric/main.ts rows --set v1b --out out/phase10-axisymmetric-v4/v1b-regression
node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p05 --out out/phase10-axisymmetric-v4/rows/a
node verification/axisymmetric/main.ts rows --set v4 --only v4u-0p05 --out out/phase10-axisymmetric-v4/rows/b
node verification/axisymmetric/main.ts rows --set v4 --only v4k-0p05,v4d-0p1 --out out/phase10-axisymmetric-v4/rows/c
node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p1,v4t-0p4,v4t-0p2,v4u-0p4,v4u-0p2,v4u-0p1,v4k-0p4,v4k-0p2,v4k-0p1 --out out/phase10-axisymmetric-v4/rows/d
node verification/axisymmetric/main.ts table --set v4 --in out/phase10-axisymmetric-v4/rows --regression out/phase10-axisymmetric-v4/v1v3-regression --regression-v1b out/phase10-axisymmetric-v4/v1b-regression --out out/phase10-axisymmetric-v4/table.json
npm.cmd test
```

Every `rows` line is the `run.command` of the rows it wrote: V4's in [`rows/`](rows), check 11's
reruns' in their records in `out/`. Those rerun records carry no commit or clean field, so check
11's commit and clean tree rest on `driver.log`'s checks at 19:08:28Z and 19:45:26Z. The driver log
keeps exits, not command lines, so the `vitest` and `table` lines are item 10's registered lines;
`npm.cmd test` is the receipt's `command`. No run was superseded: the driver log shows each step
once, and `out/` holds no `superseded/` folder (item 10).

**Four processes** ran at once from 19:13:54Z, as item 9 registers, until `d` ended at 19:20:08Z;
then three until `c` ended at 19:34:00Z and two until `b` ended at 19:41:36Z, and `a` ended at
19:45:14Z (run blocks). Wall times are as the row logs print them; peak resident memory is Node's
`maxRSS` at the row's end, the process's peak so far:

| Process | Rows and wall times (s) | Peak resident memory (KiB) |
|---|---|---|
| a | `v4t-0p05` 1879.92 | 422,864 |
| b | `v4u-0p05` 1661.94 | 231,300 |
| c | `v4k-0p05` 1014.62, then `v4d-0p1` 189.20 | 204,772, then 304,808 |
| d | `v4t-0p1` 147.42, `v4t-0p4` 1.73, `v4t-0p2` 13.58, `v4u-0p4` 1.29, `v4u-0p2` 12.10, `v4u-0p1` 127.82, `v4k-0p4` 0.56, `v4k-0p2` 4.74, `v4k-0p1` 63.18 | 251,364 on each |

A `v4t` row's time includes its fixed-shape solves (40.35 s at 0.05 µm). **Load check**
([`load-check.json`](logs/load-check.json)): `v4t-0p1`'s growth took 139.91304330000003 s over 837
solves, 167.16014731182798 ms per solve, 1.1348278839906856 times the probe's 147.3 ms (item 9).
That projected `v4t-0p05` at 38.58414805568331 min, under the 60 min stop (`stop` false); it took
31.3 min. No record says whether another process shared the host during the rows; this ratio is
the only measure of load.

The field and events files, 118,078,304 and 62,623,509 bytes in all (summed from the row records,
which hold each file's sha256 and bytes), stay in the detached worktree's ignored
`out/phase10-axisymmetric-v4/rows/`: a full collection under decision 0061, settled at closeout
with the V1 and V1b fields (item 1). They exist only there, so that worktree is not removed before
they are preserved (Rules 15 and 16). Until then `table --set v4` cannot be rerun from the
committed evidence alone; `table.json` records each file's sha256 (`consumed`).

## Limits

- One case, one temperature and one far field: the cylinder at -5 C, 101325 Pa and `sigma_inf`
  0.01, M1 only, to 8 s, with the monopole at 1,200 µm, about 400 equatorial radii but 171
  half-lengths (item 2).
- Two finest grids, at `h/X0` 0.70 and 0.35; nothing is measured on finer cells.
- No reference error: grid agreement only, and no V1–V3 or V1b mark transfers to grids of 5 to 40
  cells across the start radius (Rule 11).
- Slow convergence and none cannot be told apart: `D`'s increments shrink only from 0.4616 to
  0.4242 µm, and the start body's corner pairs still fall down to 0.0125 µm (7.8%, 5.7% and 3.9%
  from 0.1 µm; item 6).
- The readings are associations at these grids; nothing isolates the top-terrace test, and the
  control does not cover hollow depth.
- Check 12 compares two codings of one reading of item 2, the solver's and the harness's, and the
  review's classifier is a third. Where item 2's text is open (the supporting row of a basal-down
  run, an end at the grid's edge, the cell a basal-up run's end is tested at) all three read alike,
  so check 12 catches a divergence between codings, not a shared misreading of the design note.
- A blind reading of item 2 found one more open point (Review): whether "a down-step is therefore
  an outside edge" makes every end of a basal-down run an outside edge. The solver reads it as a
  terrace end where the surface steps down, as the design note's "terraces with a step rising from
  them" does. No basal-down cell occurs at any of the 5,340 growth solves of the five rule rows,
  rebuilt from their recorded completions, or in any published classification
  ([`review-blind/`](review-blind/)), so the point changes no V4 number.
- `v4t-0p05` at 8 s rests on the arm's bitwise agreement at its other seven (grid, time) pairs,
  which run the same code, and on checks 3, 8 and 12 at its own states.
- The reading was expected (the probe; F39 at 90%), the 8 s time was chosen after the probe, and
  only F39 to F45 were out of sample. Bitwise statements hold for this float64 Node/V8 build only.

## Verification

Exact `npm.cmd test` at `f6842e5`, run in the detached worktree after the table, passed
([receipt](verification.json), [log](npm-test-f6842e5.log), sha256
`6f48acd3b1076936ad64a6b42a774d2a48e9f0acf588e453b3627e8772c9c077`): Rule 7 lint (4,302 files
clean), both typechecks, and 283 of 283 test files with 3,695 tests, 23 skipped, from 19:45:46Z to
20:09:36Z, with the tree clean before and after and HEAD unchanged. The nine `solver-axi` files
passed, among them `negative-controls.test.ts` (16 tests), which runs the three controls the table
lists, `terrace.test.ts` (22) and `harness.test.ts` (60). Before the rows the focused `solver-axi`
suite passed there (9 files, 147 tests; [log](logs/vitest-solver-axi.log)), item 10's first step.
This page and the review record were written after the exact run and change no code.

## Review

One non-author review on Claude Sonnet 5.5, sharing no context with the author, found no blocker
([`review.md`](review.md)). It saw the protocol, the code at `f6842e5`, the row records,
`table.json`, the logs, the receipt, the probe records and a draft of this page, not the session's
conversation. With its own read-only scripts it recomputed the digests of the 26 field and events
files, the measures at all 26 states from the field files, the 144 pairs and 96 orders, the
verdict, the control and every forecast mark (F44's from the events files), the 76 probe values,
check 11's 66 field digests, the solver's classes and laws at 10 states and the growth ledger of
four rows from their events; every number agreed with `table.json`, bit for bit where compared.
**It met item 10's registered step only in part:** it derived two shapes of its own from item 2's
text before reading `terrace.ts`, and `classifyTerraces` matched them, but it compared
`terrace.test.ts`'s eight shapes only after reading `terrace.ts` and the harness classifier. **The
author then completed that step** ([`review-blind/`](review-blind/)). A separate agent on Claude
Sonnet 5.5 received only item 2's text and the eight shapes' occupancy, with no code and no
expectations, and derived every class, run, end, top flag and rim top. A script compared its
answers with `terrace-shapes.ts`. Seven shapes agree in every entry. On the eighth, "kink and
concave cells", it read the shape's one basal-down run's inner end as an outside edge, and so the
run as a top terrace, where the test has a step. It read "a down-step is therefore an outside
edge" as covering every end of a basal-down run (Limits); no V4 state has a basal-down cell. Its
five should-fix findings (two stale sections, three statements that needed qualifying) and eight of
its nine notes are applied here, three of them corrected against the records: S5 adds F45 to the
forecasts that name `v4t-0p05`, N2 the solver's 4 s ledger value, and N5 names the rows on the
bound. N3, pinning this page and the review in `evidence/MANIFEST.json`, is a step of their
commit. It did not rerun a solver, rerun or read a control's mutation, recompute the operator,
closure or check 3 with code of its own, reach `v4t-0p05` at 8 s by another path, or check the
challengers' and drafter's records, host load during the rows, the detached worktree's git state,
M1's source currency or the files' NAS preservation. It found no blocker, so item 10 calls for no
second review (Rule 14B).

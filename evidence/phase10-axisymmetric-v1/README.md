# The axisymmetric reference solver against closed forms: V1 to V3

Phase 10 two-month program, work package WP4: the transport cases V1 to V3 of `solver-axi`, the
axisymmetric float64 solver of [decision 0063](../../docs/decisions/0063-adopt-phase10-instrument-and-measurement-program.md)
item 3, run under the
[registered V1–V3 protocol](../../docs/plans/phase10-two-month-program-nov30.md#wp4-v1v3-protocol-registered-2026-11-30-before-any-solver-code)
with its item 3 amended before any evidence run (below). **Numerics verification and development
evidence**: no validation claim and no test hook. Every number here is read from
[`table.json`](table.json) or from a log, row file or record named beside it. The `table` command
recomputes the table from the row files in [`rows/`](rows) and the walk records in
[`references/`](references); the solver's reports are not trusted for references, errors, marks or
forecasts. The design probe and its reviews are in
[`probe/`](probe), the measurements behind the amendment in [`item3-amendment/`](item3-amendment),
and the non-author review in [`review.md`](review.md).

## Result

**V1 is unmet, so G4's V1–V3 reading is unmet and F8 misses.** Every static mark is met. The
growing sphere misses its 2% mark at 16 cells per radius: it reaches 1.5 times its start radius
+2.50% late at `alphaHK` 0.1 and +3.27% late at 0.01. The design probe expected this miss before
any code (+2.49% and +3.27%). The lag of the growing interface halves with each doubling of the
cells per radius, while the static rows meet their marks at every resolution. Under the
protocol's rule the miss is recorded, not met with a carried error.

**V2 and V3 are met.** All 46 rows converged and were scored. Every check passes on every row,
and the Dirichlet box control fails as required. Every probe-known row agrees with its scratch
value within item 7's tolerance.

| Case | Marked rows (error against the reference) | Mark | Verdict |
|---|---|---|---|
| V1 static, 16 cells | `alphaHK` 1 −0.0088%, 0.1 −0.1547%, 0.01 +0.0059% | 2% | met |
| V1 growing, 16 cells | `alphaHK` 0.1 **+2.4973%**, 0.01 **+3.2696%** (time to 1.5 R0) | 2%, compact | **unmet** |
| V2 | oblate 16 +0.0754%, prolate 16 −0.0157%, disc `t/a` 0.1 −0.9151%, disc `t/a` 0.01 −0.1480% | 2% | met |
| V3 | cylinders −0.0089% to −0.0766%; plates at most 2.0e-13 (fraction) | 1% | met |

**The 32-cell reading applies, and the table reads it as met.** Item 6 registered it before any
code because the probe expected the miss. Both 32-cell growing rows meet the same mark on compact
spheres: +1.2223% at `alphaHK` 0.1 and +1.5822% at 0.01. Every other V1–V3 mark, check and control
on the table is met, so V1b may proceed with its marks read at 32 cells per radius. The
module-replacement controls are executed by the test suite, not the table, and the exact suite run
below is their receipt. G4's reading and F8 do not change. The maker may still overrule this
reading (plan, Open questions).

## What the rows show

1. **The static spheres are within 0.23% at every resolution and arm** (absorber and `alphaHK` 1,
   0.1 and 0.01, at 8, 16 and 32 cells): largest −0.2251% (`v1s-8-a0p1`). The two held-out spheres
   at `alphaHK` 0.01 read +0.1489% (20 cells) and +0.0895% (40 cells).
2. **Two errors of opposite sign net to that small error.** The walk on the 16-cell staircase
   puts the staircase +0.880% above its volume-equivalent sphere. The solver is −0.747% below the
   walk on its own staircase, which is the transport error item 5 carries forward, not V1's net
   +0.127%. The transport error is −1.431%, −0.747% and −0.391% at 8, 16 and 32 cells, which is
   first order. The split rows (cells divided 2×2 and 4×4) read +0.5145% and +0.6842% and
   extrapolate to +0.816% at their observed order of 1.19, or +0.854% at first order. For the
   spheroids the transport error falls from −0.61% and −0.67% at a short semi-axis of 8 cells to
   −0.16% and −0.18% at 32.
3. **The growing sphere arrives late by a first-order amount.** The time-to-size error times the
   cells per radius stays near 0.40 at `alphaHK` 0.1 (0.4061, 0.3996 and 0.3911 at 8, 16 and 32
   cells) and near 0.52 at 0.01 (0.5352, 0.5231 and 0.5063). That holds for constant kinetics on a
   compact sphere and does not transfer beyond it (Rule 11). Separately, the mean partial layer at
   the end is 0.30 and 0.32 cell at 16 cells, as in the probe. The probe's two lag closures did not
   meet 2% (plan, Tried and rejected), so none is applied.
4. **The growth ledgers close to rounding, and growth tracks the static solution.** Completed
   plus partial volume, less credits, equals the start volume plus the supplied vapor to within
   5.9e-15 of the start volume on all seven growing rows. The uptake at each event, over that of
   the free-space kinetic sphere of the completed volume, averages 1.000039 (`alphaHK` 0.1) and
   1.002396 (0.01) at 16 cells. The diagnostic row at `alphaHK` 1 averages 1.0142.
5. **The discs and the far field behave as registered.** The free-space walks on the two discs
   agree with Paffuti's table values within 0.13 and 0.42 standard errors: 13.78891 ± 0.00480
   cells against 13.78952, and 128.81393 ± 0.04938 against 128.83454. The disc at `t/a` 0.1 reads
   −0.92%, −0.39% and −0.19% at radii of 20, 40 and 80 cells. The Dirichlet box at 20 radii reads
   +5.0031% against free space; it is a control and is refused for a mark.

## The convergence test, and how it changed before any evidence run

Item 3 first required the plain residual, recomputed from the field, to reach 1e-12 of `||b||`.
The development runs of the build showed that no float64 field can meet that on 11 of the 46
rows: even the exact solution, rounded to the nearest doubles, reads up to 1.56e-11. The plan
records the measurement and the three replacements rejected along with it
([Tried and rejected](../../docs/plans/phase10-two-month-program-nov30.md#tried-and-rejected)). On
2026-12-01, before any evidence run, item 3 was amended to the residual of the diagonally scaled
system at the same 1e-12, keeping the balance test and the iteration limit. Each solve now also
reports `||b - A u||_1` over its uptake. That ratio bounds the uptake's relative error from the
exact discrete solution, because the matrix is an M-matrix and the right side is `-sigma_inf`
times the crystal conductances
([plan, Plan changes](../../docs/plans/phase10-two-month-program-nov30.md#plan-changes)). On these
rows:

- Every solve converged. The largest scaled residual that check 3 recomputes is 9.97e-13
  (`v2d-0p01-200`). The largest that any solve reports is 9.999e-13, on a growth event of
  `v1g-16-a0p1`. The largest balance is 9.998e-10 (`v1s-32-pa` from `-sigma_inf`): from that start
  the balance is often the test that binds, after the scaled residual has passed. A static solve
  took at most 1,779 iterations, with 1,458 restarts (`v2p-32` from `-sigma_inf`). A growth event
  took at most 214.
- The uptake error bound is at most 1.07e-8 on the starts from zero, which give every reported
  total; at most 4.48e-8 on the starts from `-sigma_inf`, which enter only check 5; and at most
  1.73e-9 on any growth event. Each figure is the float64-evaluated residual, so the bound holds
  up to the rounding of that evaluation. On the stored operators that rounding term reaches 1.4e-8
  of the uptake (`v2p-32`, column `ev` in
  [`dual-bound-probe-summary.txt`](item3-amendment/dual-bound-probe-summary.txt)). With it, every
  bound stays more than five orders of magnitude below the 2% and 1% marks.
- The evidence rows are bit-identical, in fields and totals, to the scratch rerun that justified
  the amendment.

The test was chosen after the development runs had computed every row. Those runs included the
held-out spheres (F27) and the 16-cell growing rows (F28). The amendment is therefore in-sample
for these rows. It changes when a solve stops, not what it converges to. Under item 3 as first
registered, the development runs (`out/phase10-axisymmetric-dev/rows-recheck`) ended these in the
named failure: five static V1 rows (the marked `v1s-16-a0p01`, `v1s-32-a0p1`, `v1s-32-a0p01` and
the two held-out spheres), `v2p-32`, and the first solve of the four 16- and 32-cell growing rows
at `alphaHK` 0.1 and 0.01. V1's static marks and V2 would then be unmet, F28 would miss and the
32-cell reading would fail. F27 would miss only through the convergence clause that the amendment
added to its marking rule. Without that clause both held-out spheres are within 0.5% under either
test, at the same +0.1489% and +0.0895%.

## Checks and controls (protocol item 8)

| Check | Rows | Largest deviation | Limit |
|---|---|---|---|
| 1 Volumes and face areas | 46 | 3.0e-15 (`v1r-4`) | 1e-12 |
| 2 Symmetry, signs and row sums | 46 | 3.3e-16 (`v2d-0p01-200`) | 1e-12 |
| 3 Item 3's bounds, recomputed; uptake agreement | 46 | scaled residual 9.97e-13 (`v2d-0p01-200`) | 1e-12 |
| 4 *Independent* far-field fit, 20 to 100 radii | 26 | 0.148% (`v2p-8`) | 1% |
| 5 Two starts agree in uptake | 39 | 1.84e-10 (`v2p-32`) | 1e-9 |
| 6 *Independent* V3 profile, in units of `sigma_inf` | 12 | cylinders 6.7e-4 (`v3c-2-pa`), plates 3.7e-13 | 0.005, 1e-6 |
| 7 Area factor, and the copied window rule | 46 | 0 | 1e-12 |
| 8 Growth ledger, over the start volume | 7 | 5.9e-15 (`v1g-32-a0p1`) | 1e-12 |

Check 9 is the import-boundary test. It runs the S6 audit on `solver-axi/src/index.ts` and passes:
the closure stays within `solver-axi/src` and `core/src`. Checks 1, 2, 3, 5, 7 and 8 use the
harness's cell-loop copy of item 2, so they catch coding errors but share the protocol's reading,
and they back no transport claim. Checks 4 and 6 use only the field, the cell centres and closed
forms. The Dirichlet box control reads +5.0031% and fails as required. The four module-replacement
controls are planar areas, the area factor fixed at one, `h/2` dropped and one kink face omitted.
They run in `solver-axi/test/negative-controls.test.ts`, which asserts that each one fails its
check; that file passed in the suite runs named below.

## Forecasts, marked by the rules fixed before any solver code

| # | Forecast | Conf. | Outcome |
|---|---|---|---|
| F8 | The axisymmetric solver passes V1–V3 at the stated marks | 85% | **miss**: V1 unmet (V1 growing at 16 cells) |
| F27 | `v1h-20-a0p01` and `v1h-40-a0p01` each within 0.5% | 70% | **hit**: +0.1489% and +0.0895% |
| F28 | In `v1g-16-a0p1` and `v1g-16-a0p01` the event-averaged uptake ratio is 0.99 to 1.01 | 70% | **hit**: 1.000039 and 1.002396 |
| F29 | The 46 rows take under one core-hour together, none over ten minutes | 90% | **hit**: 148.3 s, longest 62.3 s (`v1g-32-a0p01`) |

F27 and F28 count a row only when every solve it reports converged (the marking rule added with
the amendment). Under item 3 as first registered F28 misses, and F27 misses only by that clause
(see above). The table's F27 reading string still says item 7 gives forecasts no convergence
clause. It was written before the marking rule carried one, and the outcome is the same. F28's
average is unweighted over events. Weighted by step length it reads 0.99936 and 1.00144, also
inside, as the review recomputed. Individual events fall outside 0.99 to 1.01 on 7 of 244 and 10 of
242 events.

## What this means for later work

This section is this page's reading, not a measurement.

- In this solver, transport against closed forms is correct within the marks at 16 cells per
  radius, static and growing, for spheres, spheroids, discs, a cylinder in a shell and parallel
  plates. Growth at 16 cells carries a lag of 2.5% to 3.3% in the time to reach 1.5 times the
  radius. That figure is for constant kinetics on a compact sphere.
- By the registered 32-cell reading V1b may proceed, with its marks read at 32 cells per radius;
  the exact suite confirmed the module-replacement controls (Verification). V4 and V5 measure
  their own grid error. The maker may overrule this reading, or the item 3 amendment (plan, Open
  questions).
- Nothing here bears on attachment kinetics, morphology or agreement with measurement.

## Commands and costs

From commit `e0af620`, Node v24.13.1, Windows 11 x64, Intel Core Ultra 9 285K (24 logical
processors), 63 GiB. Rows and walks ran at the same time, as two processes.

```text
node verification/axisymmetric/main.ts rows --out out/phase10-axisymmetric/rows
node verification/axisymmetric/main.ts walks --out out/phase10-axisymmetric/references
node verification/axisymmetric/main.ts table --in out/phase10-axisymmetric/rows --references out/phase10-axisymmetric/references --out out/phase10-axisymmetric/table.json
```

The 46 rows took 148.3 s in all; the longest, `v1g-32-a0p01`, took 62.3 s ([`rows.log`](rows.log)).
The development runs had already measured every row's cost, longest 62 s, so no row came near the
one-hour rule and none needed staging or resume code. The eleven walks, of 8,000,000 walkers each
(4,000,000 per launch sphere), took 23 to 61 s each and 420 s in all ([`walks.log`](walks.log)); the
table's summary line is in [`table.log`](table.log). Each row's field (55 MB in all) stays in the
ignored `out/phase10-axisymmetric/rows/`. Its sha256 is recorded in the row file, and rerunning
`rows` reproduces it bit for bit. That was shown twice: by the build's recheck, and by the evidence
run against the scratch rerun.

## Limits

- Constant kinetics only, at −15 C, 101325 Pa and `sigma_inf` 0.01. The bodies are a sphere, 4:1
  spheroids, discs, a cylinder in a shell and plates. Growth runs to 1.5 times the start radius on
  compact spheres.
- The staircase references are walks, with standard errors up to 0.054% of the capacitance
  (the prolate staircases). The disc values come from Paffuti's table, checked by the
  walks. The monopole far field at 200 radii stands in for free space, exactly for a centred sphere
  and within about 2.5e-5 for the other bodies.
- Check 3 on a growing row recomputes only the final solve, because earlier events' fields are not
  published. Earlier events' convergence and uptakes are read from the row's record, and the
  ledger's supplied volume uses those reported uptakes.
- The amended convergence test is in-sample for these rows (above). The area-factor window was
  chosen on the V1 static rows (plan, Tried and rejected), so those rows are in-sample for it; the
  held-out spheres tested it out of sample.
- Before the evidence run, the focused suite runs at `e0af620` passed 56 of 56 `solver-axi` tests.
  They also passed 91 of 91 in the protocol's five runner checks (suite integrity, evidence
  integrity, the two S6 import audits and the Phase 9 rehash) together with the walk tests in
  `solver-cpu/test/known-answer.test.ts`. The exact suite run is recorded below.

## Verification

Exact `npm.cmd test` at `b473de1`, the commit holding this package's code and evidence before the
review corrections, passed: Rule 7 lint, both typechecks, and 274 test files with 3,375 tests, 23
skipped, in 1,107 s ([receipt](verification.json), [log](npm-test-b473de1.log)). The seven
`solver-axi` files passed. They include `negative-controls.test.ts` (7 tests), the receipt the
table names for the four module-replacement controls, and the import-boundary test, which is check
9. The review corrections, the review record and this section came after that run and change no
code; the focused metadata checks cover them.

## Review

One non-author review on Claude Sonnet 5.5 found no blocker ([`review.md`](review.md)). It
re-executed the table byte for byte. With its own script it recomputed the references, totals and
errors of 19 rows, all within 5e-15 relative or better. It also confirmed the verdicts and forecast
marks. Its three should-fix findings, two misstated figures and an incomplete account of the first
convergence test, are corrected on this page and in the plan. It did not rerun the walks or checks
4 and 6.

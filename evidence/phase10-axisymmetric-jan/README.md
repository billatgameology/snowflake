# Two rules for stepped surfaces on a growing column: January (WP4)

The results page of the
[WP4 January protocol](../../docs/plans/phase10-two-month-program-nov30.md#wp4-january-protocol-registered-2026-12-01-before-any-january-code),
registered on 2026-12-01 at `0e31a19`, before any January code. The build is commit `4096f4a`;
the solver-axi tests, the twenty registered rows, check 11's reruns and the table ran there on a
clean tree, in the registered order and concurrency (protocol item 10), on 2026-12-02 between
05:07:47Z and 05:48:11Z UTC (the evening of 2026-12-01 in Pacific time). [`table.json`](table.json)
is the table's own output, copied byte for byte; every number below is copied from it, from the
row records in [`rows/`](rows/) or from the logs in [`logs/`](logs/), unrounded where it decides
something. Item 6's other reported readings are in the table only: the `V` and `Rmax` pairs and
most 4 s pairs (`pairs`), facet-law cells whose window is one point, `g` bins at 4 s and 8 s, and
convex-edge cuts away from the rim top (`rows[].readings`). The probe, draft and challenges behind
the protocol are in [`challenge/README.md`](challenge/README.md); the review is
[`review.md`](review.md).

Everything here is numerics and development evidence: grid agreement of two lattice rules for
stepped surfaces on one case, at one temperature, in one far field. No physical claim, no
validation claim, no reference error.

## Result

**G5's readings: `all-top` reads "not converged", and so does `slope`.** Both are read: no row has
a named failure, a refusal or a failed check, and each candidate's precondition holds (`D` is
positive on both finest rows; `slope` has facet-law cells at 419 and 1,789 solves between 4 and
8 s on its two finest rows). A candidate converges only if `L`, `R0` and `D` each differ
between 0.1 and 0.05 µm at 8 s by under 5% of the 0.05 µm value (item 6, V4's test):

| At 8 s | `all-top`, 0.1 µm | 0.05 µm | Pair | `slope`, 0.1 µm | 0.05 µm | Pair |
|---|---|---|---|---|---|---|
| `L` | 6.6903513 µm | 7.0960109 µm | 5.72% | 6.0981366 µm | 6.8088706 µm | 10.44% |
| `R0` | 2.8397749 µm | 2.8243619 µm | -0.55% | 2.9757464 µm | 3.0500244 µm | 2.44% |
| `D` | 2.2576509 µm | 2.6917376 µm | **16.13%** | 1.4383540 µm | 2.2418504 µm | **35.84%** |

Pairs are `(x(0.05) - x(0.1)) / x(0.05)`; the unrounded values are in `g5.candidates[].clauses`
(`all-top`: `L` 0.05716727843790168, `R0` -0.0054571613284833675, `D` 0.16126632942199573;
`slope`: 0.10438354061885934, 0.024353242822135888, 0.35840766295299703). At 4 s the same test
fails on `D` for both (17.39% and 31.38%) and on `L` for `slope` (5.70%).

**Neither conditional arm ran; both are dropped by name** (`triggers`). The floor arm, `all-top`
with a boost decaying as `exp(-d/0.8 µm)` from each step end of a run, needed a candidate with `L - 4 µm`
under 5% between the two finest grids, and the pairs are 13.10% and 25.30%; its code was never
built. The second window, `slope` at `R_w` 0.8 µm, needed `slope` to read "converged". Item 6's
labels qualify a "converged" reading, so none attaches to either candidate.

**The isolation reading is "mixed"** (item 6). `all-top` differs from `top-terrace` by the
top-terrace test alone, a matched code change. Its `D` and `L - 4 µm` pairs, 16.13% and 13.10%,
lie nearer `top-terrace`'s, 18.69% and 11.38%, than `uniform-facet`'s, 3.47% and 0.73% (by 2.56
against 12.66 and 1.72 against 12.37 percentage points); its `H0 - 4 µm` pair, -7.03%, lies nearer
`uniform-facet`'s, -2.95%, than `top-terrace`'s, -14.12% (4.08 against 7.08 points). In this
implementation, on this case, removing the top-terrace test leaves hollow depth's and length's
non-convergence close to where it was, while the axis column's pair moves toward
`uniform-facet`'s: the effect of one code change, not a mechanism (Rule 13).

**The controls reproduce V4.** Check 11 finds the twelve control rows' field and events digests
equal to V4's committed ones, and the 46 V1–V3 and 20 V1b field digests equal theirs
(`regression`). Read by the candidates' rules, `top-terrace` reads "not converged" (`D` 18.69%),
`uniform-facet` "converged, at 8 s only", and `constant` "not converged" on `D` (12.62%), a
measure V4 never read on that arm; V4's control clause on `constant` passes: `L` 0.24%, `R0`
0.018%, `L - 4 µm` 1.03% and `R0 - 2 µm` 0.056% (`g5.controlClause`).

**So January's question has no positive answer from these two rules.** Neither rule the protocol
registered converges in `solver-axi` on V4's case and grids; as G5's row states, the finding goes
to G6 as a numerical one, about these lattice rules in this solver. Not tested here (protocol
item 12): a rule that changes the coefficient of kink and concave cells, which both candidates
keep at one, as `top-terrace` does, where `uniform-facet` gives every boundary cell core's facet
law; a candidate that moves mass along a run, which waits for the maker (plan, Open questions);
a 0.025 µm grid; any other case, temperature or far field. Seven of the eight forecasts hit; F54
misses on `slope`'s `H0 - 4 µm` pair.

## What the rows show

**`all-top`'s growth is not settling.** Its increments do not shrink: `D`'s three are 0.4519,
0.4506 and 0.4341 µm, observed orders 0.004 and 0.054; `L`'s are 0.2985, 0.4154 and 0.4057 µm.
The column's axis height `H0` is the one measure whose increments shrink. Values at 8 s in µm
(`g5.candidates[0].gridError`):

| `all-top` at 8 s | 0.4 µm | 0.2 µm | 0.1 µm | 0.05 µm | Increments | Orders |
|---|---|---|---|---|---|---|
| `L` | 5.97648 | 6.27495 | 6.69035 | 7.09601 | 0.2985, 0.4154, 0.4057 | -0.477, 0.034 |
| `R0` | 2.85250 | 2.84951 | 2.83977 | 2.82436 | -0.0030, -0.0097, -0.0154 | -1.703, -0.663 |
| `D` | 1.35524 | 1.80709 | 2.25765 | 2.69174 | 0.4519, 0.4506, 0.4341 | 0.004, 0.054 |
| `H0 - 4 µm` | 0.62124 | 0.46786 | 0.43270 | 0.40427 | -0.1534, -0.0352, -0.0284 | 2.125, 0.307 |

**`slope`'s `D` and `L` pairs grow with each halving.** Its `D` increments are 0.1207, 0.4266
and 0.8035 µm and `L`'s 0.0323, 0.3723 and 0.7107 µm; `R0`'s change sign, and `H0 - 4 µm`'s
neither grow nor shrink steadily. The window holds 1, 2,
4 and 8 cells from the coarsest grid to the finest, so each halving also widens the window in
cells; the probe found the same rule's pairs growing with `R_w` at 0.1 µm (protocol item 5). Values
at 8 s in µm (`g5.candidates[1].gridError`):

| `slope` at 8 s | 0.4 µm | 0.2 µm | 0.1 µm | 0.05 µm | Increments | Orders |
|---|---|---|---|---|---|---|
| `L` | 5.69355 | 5.72580 | 6.09814 | 6.80887 | 0.0323, 0.3723, 0.7107 | -3.529, -0.933 |
| `R0` | 3.02864 | 2.96420 | 2.97575 | 3.05002 | -0.0644, 0.0115, 0.0743 | signs differ, -2.685 |
| `D` | 0.89109 | 1.01177 | 1.43835 | 2.24185 | 0.1207, 0.4266, 0.8035 | -1.822, -0.914 |
| `H0 - 4 µm` | 0.80246 | 0.71404 | 0.65978 | 0.56702 | -0.0884, -0.0543, -0.0928 | 0.705, -0.774 |

Pairs at 8 s for each halving, `(fine - coarse) / fine` (`pairs`):

| Pair at 8 s | 0.4 → 0.2 µm | 0.2 → 0.1 µm | 0.1 → 0.05 µm |
|---|---|---|---|
| `all-top` `D` | 25.00% | 19.96% | 16.13% |
| `all-top` `L - 4 µm` | 13.12% | 15.44% | 13.10% |
| `all-top` `H0 - 4 µm` | -32.78% | -8.13% | -7.03% |
| `slope` `D` | 11.93% | 29.66% | 35.84% |
| `slope` `L - 4 µm` | 1.87% | 17.75% | 25.30% |
| `slope` `R0 - 2 µm` | -6.68% | 1.18% | 7.07% |
| `slope` `H0 - 4 µm` | -12.38% | -8.22% | -16.36% |
| `top-terrace` `D` | 26.07% | 25.00% | 18.69% |
| `uniform-facet` `D` | 7.18% | 4.60% | 3.47% |

### Readings: reported, not deciding (item 6)

Time-weighted over 4 to 8 s on each row (`readings.rows`, `rows[].readings`):

| Row | Rim top, cells | Rim top, µm | Outer cell's surface value | Stepped cells | Facet-law share |
|---|---|---|---|---|---|
| `jat-0p4` | 2.468 | 0.987 | 0.1164% | 3.30 | 1 |
| `jat-0p2` | 3.153 | 0.631 | 0.1265% | 14.58 | 1 |
| `jat-0p1` | 3.436 | 0.344 | 0.1406% | 44.97 | 1 |
| `jat-0p05` | 3.846 | 0.192 | 0.1513% | 111.86 | 1 |
| `jsl-0p4` | 2.788 | 1.115 | 0.0627% | 7.10 | 3.93% |
| `jsl-0p2` | 5.141 | 1.028 | 0.0709% | 21.16 | 2.26% |
| `jsl-0p1` | 5.917 | 0.592 | 0.0947% | 54.19 | 5.44% |
| `jsl-0p05` | 5.328 | 0.266 | 0.1123% | 124.30 | 11.29% |

- **The rim top narrows in metres while its width in cells changes little**: 2.47 to 3.85 cells
  under `all-top` and 2.79 to 5.92 under `slope`, against 3.85 cells for `top-terrace` at 0.05 µm in
  V4. Its outer cell's surface value rises with each halving on both rules, as V4 found on
  `top-terrace` (0.1157% to 0.1459%). Under `all-top` every facing cell takes
  its facet law (share 1); the share is reported for `slope`.
- **`slope`'s facet law acts on few cells**, more at the finest grid: 11.29% of facing cells at
  0.05 µm have `g` under 0.1. There, time-weighted, the basal-facing cells in the bins from 0, 0.01,
  0.1, 0.5, 0.9 and 0.99 number 1.44, 2.87, 10.42, 7.48, 7.99 and 5.74, the prism-facing 2.24, 12.34,
  44.84, 59.87, 0.23 and 11.73 (`g5.candidates[1].facetLaw`). The rim top's mean `g` is 0.794,
  0.708, 0.587 and 0.653 from the coarsest grid to the finest.
- **The fills set most of `g`.** With every fill set to zero at each solve's own fills, 14.3,
  28.1, 52.5 and 107.6 facing cells (time-weighted means) fall from `g` 0.1 or more to under 0.1
  (`dropWithoutFills`). At 0.05 µm that is 107.6 of the 148.3 facing cells at 0.1 or more, the
  other 40.7 staying there (the bins above). On these recorded states the fill correction, more
  than resolved steps, keeps cells off the facet law, a counterfactual in this implementation, as
  the probe found with published fills.
- **On the rim top a convex edge cuts most windows:** a convex edge cuts a side of the rim top's
  windows on 67.4%, 71.6%, 96.7% and 100% of its time-weighted cells (`convexCut`), so there the
  window is mostly the mesa, a lattice length, and `slope`'s reading cannot separate `R_w` from
  that spacing (item 6, Scope).
- **Law switches.** `all-top`'s own law changes on at most 2 cells per solve, where V4's
  classification of the same crystals changes up to 12, 27, 48 and 89. On `slope`, `g` crosses
  0.1 both ways: 26, 83, 563 and 2,548 crossings toward one, 6, 32, 343 and 1,486 back, at most
  12, 21, 31 and 40 cells per solve (`lawSwitches`).
- **One-cell features:** one rim cell on `jat-0p05` at 4 s and one on `jsl-0p1` at 8 s; none
  otherwise. Basal-down cells: none on any row; prism-in cells: at most 20 (`jat-0p05`) and 18
  (`jsl-0p05`).

## Checks and controls (protocol items 7 and 8)

Every check the table recomputes passes on every candidate row (`rows[].checks`); the controls
pass V4's checks under V4's own scorer (`controls[].checksPassed`):

| Check | Worst on the candidate rows | Limit |
|---|---|---|
| 1, 2 and 8 (geometry, symmetry, ledger) | 2.452e-14 (check 8, `jat-0p05`) | V4's |
| 3, the outer test recomputed by the harness's copy | 7.568e-12 (`jsl-0p4`) | 1e-11 |
| 5, the two starts' uptake | 5.892e-12 (`jat-0p2`) | 1e-9 relative |
| 7, `F` per class against the copy | 0 | equal |
| 12, classes, laws, runs, `t` and `g` at every solve | 0 differences | equal |
| 13, margin inside the uniform core at 8 s | 2.8 µm, the smallest (`jsl-0p4`, `jsl-0p2`) | at least 2 µm |

Check 5's order argument holds on every row: the largest `alphaHK(s*) F` on `all-top` is 0.781
(`jat-0p05`) and the largest `c(s*)` on `slope` 0.603 (`jsl-0p05`), both at most one. Every
growth solve converged; the largest outer measure is 9.995e-12 (`jsl-0p05`) and the largest flux
balance 9.995e-10 (`jsl-0p1`), against 1e-11 and 1e-9, as close to the limits as V4's rows.

**Probe agreement** (item 7): `jat` and `jsl` at 0.4, 0.2 and 0.1 µm equal the probe's records
bit for bit in `L`, `R0`, `D`, `H0` and `V` at 4 s and 8 s, the solve count and every event time
(`agreement.allEqual` true; largest relative difference 0). For these rows decision 0063 item 7's
forecast is the probe's value, which this check tests.

**Check 11:** V1–V3 46 of 46, V1b 20 of 20, and the twelve V4 controls 12 of 12 in fields and
12 of 12 in events, equal on the pinned Node v24.13.1 (`regression`, `node.allOnPinned`).

**Negative controls** (item 8), by module replacement of `stepped.ts` in
`solver-axi/test/negative-controls.test.ts`. Unmutated, `jat-0p2` and `jsl-0p4` pass every check
and equal the probe's records bit for bit; each mutation then changes boundary cells and fails
checks 3 and 12. Their receipt is the exact suite at `4096f4a` (Verification), whose log prints
these values ([`npm-test-4096f4a.log`](npm-test-4096f4a.log), lines 446 to 476); each count and
value equals the challenge's proxy ([`challenge/numerics/controls.log`](challenge/numerics/controls.log)):

| Control | Row | Cells changed, 4 s and 8 s | Check 3's outer measure, 4 s and 8 s | Check 12 |
|---|---|---|---|---|
| 1. `all-top` with the top-terrace test restored | `jat-0p2` | 6, 15 | 2.027e-2, 3.537e-2 | runs differ at 201 of 202 solves |
| 2. Surface points read without fills | `jsl-0p4` | 17, 18 | 1.244e-1, 1.046e-1 | 609 cell-solves, at 42 of 43 solves |
| 3. The no-barrier `g` | `jsl-0p4` | 17, 15 | 4.051e-3, 4.653e-3 | 644, at 45 of 46 |
| 4. A walk that does not stop at convex edges | `jsl-0p4` | 3, 4 (windows of another membership) | 1.289e-4, 1.034e-2 | 168, at 45 of 46 |

Control 1's mutated run grows `top-terrace`'s crystal, as item 8 states. Checks 2 and 7 also fail
on some controls; item 8 registers checks 3 and 12 only, so those are logged, not asserted.

## Forecasts

Registered before any January code (plan, forecast table); marked by the table (`forecasts`)
under the protocol's rule: every clause on every named row, each row's growth solves all
converged.

| # | Forecast | Outcome |
|---|---|---|
| F51 | `all-top` reads "not converged": its `D` pair is 5% or more (90%) | **Hit**: 16.13% |
| F52 | `jat-0p05`: `D` 12% to 20%, `L - 4 µm` 10% to 18%, `H0 - 4 µm` -12% to -1% (55%) | **Hit**: 16.13%, 13.10%, -7.03% |
| F53 | `slope` reads "not converged": its `D` pair is 5% or more (85%) | **Hit**: 35.84% |
| F54 | `jsl-0p05`: `D` 10% to 45%, `L - 4 µm` 8% to 35%, `H0 - 4 µm` -12% to -2% (55%) | **Miss**, 2 of 3 clauses: 35.84% and 25.30% inside; `H0 - 4 µm` -16.36% |
| F55 | `jsl-0p05`'s facet-law cells, 4 to 8 s, 1% to 15% of facing cells (70%) | **Hit**: 11.29% |
| F56 | Rim top at 0.05 µm, 4 to 8 s: `jat` 0.15 to 0.25 µm, `jsl` 0.20 to 0.60 µm (60%) | **Hit**: 0.192 and 0.266 µm |
| F57 | Neither conditional arm is triggered (85%) | **Hit** |
| F58 | Every row under one hour; the twenty under 3.5 core-hours (85%) | **Hit**: longest 2,003.9 s (`v4t-0p05`); 9,224.6 s, 2.562 core-hours |

F54's miss is in the excluded direction: its basis kept `slope`'s `H0 - 4 µm` increment from
growing, and it grew from 0.0543 to 0.0928 µm, as `slope`'s `D` and `L` increments did.

## Commands and costs

Host: Windows 11, Intel Core Ultra 9 285K, 24 logical CPUs, 63.35 GiB, recorded on the same host
after the run in [`logs/host.txt`](logs/host.txt) (the row records name the platform and CPU
model); Node v24.13.1, the pinned Node. Commit `4096f4a`, tree clean before and after (`logs/tree-at-start.txt`,
`logs/tree-at-end.txt`). The orchestration script is [`logs/run-registered.sh`](logs/run-registered.sh);
each process has its own `.meta` (command, start, end, wall time, exit), `.log`, `.err` and `.exit`
file, and `logs/orchestrator.log` holds the sequence.

```text
npx.cmd vitest run solver-axi/test
node verification/axisymmetric/main.ts rows --out out/phase10-axisymmetric-jan/v1v3-regression
node verification/axisymmetric/main.ts rows --set v1b --out out/phase10-axisymmetric-jan/v1b-regression
node verification/axisymmetric/main.ts rows --set jan --only jat-0p05 --out out/phase10-axisymmetric-jan/rows/a
node verification/axisymmetric/main.ts rows --set jan --only jsl-0p05 --out out/phase10-axisymmetric-jan/rows/b
node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p05 --out out/phase10-axisymmetric-jan/controls/c
node verification/axisymmetric/main.ts rows --set v4 --only v4u-0p05 --out out/phase10-axisymmetric-jan/controls/d
node verification/axisymmetric/main.ts rows --set v4 --only v4k-0p05 --out out/phase10-axisymmetric-jan/controls/e
node verification/axisymmetric/main.ts rows --set jan --only jat-0p1,jsl-0p1,jat-0p4,jat-0p2,jsl-0p4,jsl-0p2 --out out/phase10-axisymmetric-jan/rows/f
node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p4,v4t-0p2,v4t-0p1,v4u-0p4,v4u-0p2,v4u-0p1,v4k-0p4,v4k-0p2,v4k-0p1 --out out/phase10-axisymmetric-jan/controls/f
node verification/axisymmetric/main.ts table --set jan --in out/phase10-axisymmetric-jan/rows --regression out/phase10-axisymmetric-jan/v1v3-regression --regression-v1b out/phase10-axisymmetric-jan/v1b-regression --regression-v4 out/phase10-axisymmetric-jan/controls --out out/phase10-axisymmetric-jan/table.json
npm.cmd test
```

Line 1 ran from 05:07:47Z (83.5 s; 11 test files, 236 tests passed); lines 2 and 3 as two processes from 05:09:11Z
(147.3 s and 294.7 s); lines 4 to 8, and lines 9 and 10 as one process, as six processes from
05:14:05Z. Six ran together until the line 9 and 10 process ended at 05:25:20Z (line 9 at
05:19:04Z); then `e` ended at 05:31:47Z, `d` at 05:43:44Z, `a` at 05:44:20Z, `b` at 05:45:57Z and
`c` at 05:47:32Z (`logs/orchestrator.log`). Line 11 ran at 05:47:49Z and line 12 after it
(Verification). Every process exited 0 with an empty error file.

**Load check** (item 9): `jat-0p1` took 135.24 s over 798 solves, 169.474 ms a solve against the
probe's 168.509 ms, a ratio of 1.0057, which projects a 0.05 µm row at 34.19 minutes, under the
hour; no process was stopped (`logs/load-check.log`).

| Row | Wall time (s) | Peak resident (KiB) | Solves |
|---|---|---|---|
| `jat-0p05` | 1,809.0 | 344,192 | 3,296 |
| `jsl-0p05` | 1,906.6 | 568,056 | 3,535 |
| `v4t-0p05` | 2,003.9 | 423,152 | 3,420 |
| `v4u-0p05` | 1,775.6 | 308,008 | 3,426 |
| `v4k-0p05` | 1,058.7 | 271,556 | 2,863 |
| `jat-0p1`, `jsl-0p1` | 135.2, 135.5 | 207,552, 257,140 | 798, 863 |
| `jat-0p4`, `jat-0p2`, `jsl-0p4`, `jsl-0p2` | 1.4, 12.2, 1.2, 11.3 | 257,388 each | 43, 192, 46, 208 |
| `v4t`, `v4u`, `v4k` at 0.4, 0.2, 0.1 µm | 1.6, 13.8, 150.5; 1.5, 12.3, 126.6; 0.6, 4.4, 62.6 | 172,528 to 318,716 | as V4 |

Wall times are the row records' own, about 5 s under each process's (`logs/*.meta`). A row that
shares a process reports that process's running peak, so `rows/f` and `controls/f` repeat
values. The twenty rows took 9,224.6 s, 2.562 core-hours (F58); with check 11's two
regression processes, 9,666.6 s, 2.685 core-hours, which brings WP4's registered rows from 4.11 to
6.80 core-hours, against the plan's estimate of 100.

**Bulk outputs** (decision 0061): the field and events files stay in the ignored
`out/phase10-axisymmetric-jan/` until this worktree's NAS closeout publishes them as external
evidence bound to the plan and decision 0063; each row record names its files' bytes and sha256.
January's sixteen files take 142,317,262 bytes (`jsl-0p05.events.json` 54,586,780); the controls' files equal
V4's, which are already on the NAS (`phase10-axisymmetric-runs@2026-12-01`).

## Limits

- One case (V4's: -5 C, 101325 Pa, `sigma_inf` 0.01, M1, the 2 µm by 4 µm cylinder), one far field
  and four grids, the finest at `h/X0` 0.35. Grid agreement, not a reference error; no mark or
  number transfers to another case or to the 3D oracle (Rule 11).
- "Not converged" on these grids cannot tell slow convergence from none, except that `slope`'s
  increments grow; no extrapolated limit is read (V5 item 5's form, measured only).
- The isolation reading is the effect of one code change in this implementation. Both candidates
  keep kink and concave cells at one, so no January reading isolates that difference from
  `uniform-facet`.
- `slope`'s readings mix `R_w` with the convex-edge spacing of the occupancy; only one `R_w` ran
  at 0.05 µm. `x_s`, `a` and the `tanh` terrace mean are this plan's numerical choices, not
  measured values at -5 C.
- `slope`'s facet law acts on 2.3% to 11.3% of facing cells, so its precondition, "exercised",
  means that some cells take the facet law, not that the surface is mostly facet-governed.
- The conditional arms did not run, and the floor arm's code was never built, so "dropped by
  name" carries no reading of either.
- Wall times and memory are for this host and load, not transferable.

## Verification

Exact `npm.cmd test` at `4096f4a` on the clean task worktree, after the rows and the table, with
no tracked edit during it: exit 0, 285 of 285 test files, 3,789 tests passed and 23 skipped, Rule
7 clean on 4,689 files, HEAD unchanged and the tree clean afterwards, 2026-12-02 05:48:31Z to
06:12:10Z ([`verification.json`](verification.json); the raw log
[`npm-test-4096f4a.log`](npm-test-4096f4a.log), sha256 `c01e60b7…`). It covers the new arms, the
harness and table, and the four negative controls. This page, the table copy, the row records,
the logs and the review were added and pinned after it, at the commit that holds them, where the
evidence-integrity test passed on them; the next exact suite covers them in full. A green suite
is not a scientific gate result.

## Review

One non-author review on Claude Sonnet 5.5, sharing no conversation with the author (Claude Opus
5.5), as protocol item 10 and decision 0063 item 7 ask: [`review.md`](review.md), with its files in
[`review/`](review/). A blind step first derived the window points, `t` and `g` of a down-step, a
rising step, a mesa and an overhang from item 3's text alone, reading no code; `stepped.ts` then
gave the same windows, surface points, `t` and `g` exactly, and the same counts and `t` under
reflection to the other three facings. The reviewer recomputed G5's readings, the isolation calls,
the triggers and F51 to F58's marks from the twenty row records without the harness and found no
difference from the table, matched every row record's sha256 to the table's consumed list, and
reran `jat-0p4` and `jsl-0p4` to the same field and events digests. **Verdict: no blocker.** Its
nine should-fix items, all wording or completeness on this page, are applied (`review.md`,
"Author's disposition"). It did not re-execute the controls, the probe agreement, the suite or the
field files' contents, and did not read the cited sources.

# Corner cells on core's basal law: the corner-cell follow-up (WP4)

The results page of the
[WP4 follow-up protocol on corner cells](../../docs/plans/phase10-two-month-program-nov30.md#wp4-follow-up-protocol-corner-cells-registered-2026-12-05-before-any-follow-up-code),
registered on 2026-12-05 at `d6860b2`, before any follow-up code. The build is commit `84d74e4`;
the solver-axi tests, check 11's two regressions, the twenty-four registered rows, the table and
the exact suite ran there on a clean tree, in the registered order and concurrency (protocol item
10), on 2026-12-05 between 20:25:22Z and 21:27:51Z UTC (12:25 to 13:27 Pacific time).
[`table.json`](table.json) is the table's own output, copied byte for byte; the row records in
[`rows/`](rows/) are the twenty-four it consumed, whose sha256 equal its `consumed` list. Every
number below is copied from the table, the row records or the logs in [`logs/`](logs/), unrounded
where it decides something. Item 6's other reported readings are in the table only: the other `V`
and `Rmax` pairs and most 4 s pairs (`pairs`), the reruns' observed orders (`orders`), the corner
cells' coefficient and surface value at 0.4 and 0.2 µm (`readings.rows[].cornerClosure`), and
boundary, facing and prism-in counts at 4 s and 8 s (`rows[].readings`). The probe, draft and
challenge behind the protocol are in [`challenge/README.md`](challenge/README.md).

Everything here is numerics and development evidence: grid agreement of one lattice rule for
stepped surfaces, `corner-basal`, on one case, at one temperature, in one far field. Core's M1
basal law on kink and concave cells is the plan's isolation device, not a sourced law for kink or
concave sites. No physical claim, no validation claim, no reference error.

## Result

**G6's reading: `corner-basal` reads "not converged"** (`g6.candidate`). It is read: no `fcb` row
has a named failure, a refusal or a failed check, and its precondition holds. `D` at 8 s is
positive on both finest rows, 2.0460623667749765 µm on `fcb-0p1` and 2.5664246476749877 µm on
`fcb-0p05`, and a corner cell exists at 412 of the 412 solves starting between 4 and 8 s on
`fcb-0p1` and at 1,659 of 1,659 on `fcb-0p05` (`precondition.rows`; the window as January's build
reads it, the solves starting in [4, 8] s). A candidate reads "converged" only if `L`, `R0` and `D`
each differ between 0.1 and 0.05 µm at 8 s by under 5% of the 0.05 µm value (item 6, V4's test):

| At 8 s | `fcb-0p1` | `fcb-0p05` | Pair | Under 5% |
|---|---|---|---|---|
| `L` | 6.7119989 µm | 7.1769316 µm | **6.48%** | no |
| `R0` | 2.8516400 µm | 2.8406958 µm | -0.39% | yes |
| `D` | 2.0460624 µm | 2.5664246 µm | **20.28%** | no |

Pairs are `(x(0.05) - x(0.1)) / x(0.05)`; the unrounded values are in `g6.candidate.clauses`:
`L` 0.06478153749780857, `R0` -0.0038526415653700173, `D` 0.20275766965199046. At 4 s the test
fails on `D` alone (18.13%; `L` 3.56%, `R0` -0.06%; `clausesAtReadout`). Item 6's labels qualify a
"converged" reading, so none attaches. The grid error, measured and not extrapolated
(`gridError`): `D` is 1.43402, 1.64106, 2.04606 and 2.56642 µm at 0.4, 0.2, 0.1 and 0.05 µm, and
its increments, 0.2070, 0.4050 and 0.5204 µm, grow with each halving, as `L`'s do (What the rows
show).

**The isolation reading is "like all-top"** (`isolation.reading`), beside "not converged"
(`isolation.converged`). Each of `corner-basal`'s 0.1 to 0.05 µm pairs at 8 s lies nearer
`all-top`'s (`jat`) than `uniform-facet`'s (`v4u`) by January's rule, the smaller absolute
difference in percentage points between unrounded pairs, read on the reruns' pairs, which check 11
makes January's and V4's (`isolation.calls`, which holds the unrounded pairs and differences):

| Pair at 8 s, 0.1 → 0.05 µm | `corner-basal` | `all-top` | `uniform-facet` | Points from `all-top`'s | From `uniform-facet`'s | Call |
|---|---|---|---|---|---|---|
| `D` | 20.28% | 16.13% | 3.47% | 4.15 | 16.80 | `all-top` |
| `L - 4 µm` | 14.63% | 13.10% | 0.73% | 1.53 | 13.90 | `all-top` |
| `H0 - 4 µm` | -9.08% | -7.03% | -2.95% | 2.05 | 6.13 | `all-top` |

Unrounded, the differences that decide the calls are 4.1491340229994735 against
16.804425835153875 points for `D`, 1.5319900858008855 against 13.904259629976675 for `L - 4 µm`
and 2.0476486669149625 against 6.127411024997387 for `H0 - 4 µm`; no call is near a tie.

- The isolation reading concerns the nearness of pairs and never stands in for the converged
  test: `corner-basal` is "like all-top" and "not converged" together.
- In this implementation, on this case, giving kink cells core's M1 basal law in place of
  coefficient one leaves all three pairs on `all-top`'s side of the midpoints (9.80%, 6.92% and
  -4.99%), each further from `uniform-facet`'s than `all-top`'s is; the table's "does not move
  them" (item 6's words) holds as "not toward `uniform-facet`'s". That is one matched code change's
  effect in this implementation, not a mechanism (Rule 13): it says nothing about attachment at
  kinks on ice, nor about the 3D oracle's rough pixels, which no follow-up code or run touches.
  `uniform-facet`'s other two differences from `all-top`, the window `F` and the basal law on
  facing cells, stay untested.
- Every reading here concerns one replacement law, core's M1 basal law: whether the corner cells'
  coefficient matters under another law stays open. The probe's unregistered `corner-prism`, the
  prism law on corner cells, moved `D` at 0.1 µm and 8 s by a different amount, to 3.97073 µm
  against `corner-basal`'s 2.04606 µm and `all-top`'s 2.25765 µm (item 6, *Scope*;
  [`probe/summary.txt`](probe/summary.txt), section 4; a scratch value).
- "Like all-top" concerns pairs, not values: at 8 s `D` is 2.0460624 and 2.5664246 µm under
  `corner-basal` at 0.1 and 0.05 µm, and 2.2576509 and 2.6917376 µm under `all-top`
  (`g6.reruns[0].gridError`).

**Kink cells only.** The table's statement (`readings.kinkOnlyStatement`): "no concave cell
formed at any solve of fcb-0p1 or fcb-0p05: every reading concerns kink cells only". None formed on
`fcb-0p4` or `fcb-0p2` either (`solvesWithConcaveCell` 0 on all four rows).

**The reruns reproduce January and V4** (check 11, `regression`): the 46 V1–V3 and 20 V1b field
digests, and January's eight candidate rows' and V4's twelve control rows' field and events
digests, equal the committed ones on the pinned Node v24.13.1 (`node.allOnPinned`). Read by
January's rules, and reported, not as candidates (`g6.reruns`, `g6.controls`): `all-top` "not
converged" (`D` 16.13%), `slope` "not converged" (`D` 35.84%), `top-terrace` "not converged" (`D`
18.69%), `uniform-facet` "converged, at 8 s only" and `constant` "not converged" on `D` (12.62%),
as January read them; V4's control clause on `constant` passes: `L` 0.24%, `R0` 0.018%,
`L - 4 µm` 1.03% and `R0 - 2 µm` 0.056% (`g6.controlClause`).

**So the replacement does not reproduce `uniform-facet`'s pairs.** `all-top` with core's M1 basal
law on its kink cells, one matched code change, does not pass V4's test in `solver-axi` on V4's
case and grids, and its three pairs lie further from `uniform-facet`'s than `all-top`'s do, each
1.53 to 4.15 points beyond `all-top`'s. As the protocol states, the reading goes to G6 on
2027-01-29, through WP7's portfolio review, as a numerical finding about one lattice rule in
`solver-axi`, beside January's: not a lead and not a physical identification.
Not tested here (protocol item 12): any other law on corner cells, `uniform-facet`'s other two
differences from `all-top`, and the rest of that item's list. All five forecasts hit (F59 to F63).

## What the rows show

**`corner-basal`'s growth is not settling.** Its `D` and `L` increments grow with each halving,
their observed orders negative; `H0 - 4 µm`'s grow more slowly, and `R0`'s change sign. Values at
8 s in µm (`g6.candidate.gridError`):

| `corner-basal` at 8 s | 0.4 µm | 0.2 µm | 0.1 µm | 0.05 µm | Increments | Orders |
|---|---|---|---|---|---|---|
| `L` | 6.19285 | 6.35531 | 6.71200 | 7.17693 | 0.1625, 0.3567, 0.4649 | -1.135, -0.382 |
| `R0` | 2.85267 | 2.85546 | 2.85164 | 2.84070 | 0.0028, -0.0038, -0.0109 | signs differ, -1.520 |
| `D` | 1.43402 | 1.64106 | 2.04606 | 2.56642 | 0.2070, 0.4050, 0.5204 | -0.968, -0.362 |
| `H0 - 4 µm` | 0.75883 | 0.71425 | 0.66594 | 0.61051 | -0.0446, -0.0483, -0.0554 | -0.116, -0.198 |

Between 0.1 and 0.05 µm at 8 s its `R0 - 2 µm` pair is -1.30%, its `V` and `Rmax` pairs 1.95% and
1.20% (`growthPairs`, `pairs`); `all-top`'s `D` increments were 0.4519, 0.4506 and 0.4341 µm
([January](../phase10-axisymmetric-jan/README.md)). Pairs at 8 s for each halving (`pairs`):

| Pair at 8 s | 0.4 → 0.2 µm | 0.2 → 0.1 µm | 0.1 → 0.05 µm |
|---|---|---|---|
| `corner-basal` `D` | 12.62% | 19.79% | 20.28% |
| `corner-basal` `L - 4 µm` | 6.90% | 13.15% | 14.63% |
| `corner-basal` `H0 - 4 µm` | -6.24% | -7.26% | -9.08% |
| `all-top` `D` | 25.00% | 19.96% | 16.13% |
| `all-top` `L - 4 µm` | 13.12% | 15.44% | 13.10% |
| `all-top` `H0 - 4 µm` | -32.78% | -8.13% | -7.03% |
| `uniform-facet` `D` | 7.18% | 4.60% | 3.47% |

At the coarsest halving `corner-basal`'s `D` pair, 12.62%, lies nearer `uniform-facet`'s 7.18%
than `all-top`'s 25.00%, the trap item 11 names; item 6 reads the 0.1 to 0.05 µm pairs only. From
0.2 to 0.1 µm its three pairs already lay nearer `all-top`'s, as the probe found, and at the finest
halving each lies beyond `all-top`'s: its `D` pair grows with each halving, `all-top`'s shrinks.

### Readings: reported, not deciding (item 6)

Kink cells a solve, time-weighted over 4 to 8 s; at the 4 s and 8 s states; the largest; their
time-weighted share of boundary cells; solves starting in [4, 8] s with none (`readings.rows`):

| Row | Kink cells, mean | At 4 s, 8 s | Largest | Share of boundary cells | Solves with none |
|---|---|---|---|---|---|
| `fcb-0p4` | 4.364 | 3, 4 | 6 | 22.31% | 0 of 22 |
| `fcb-0p2` | 6.382 | 5, 6 | 10 | 14.63% | 0 of 101 |
| `fcb-0p1` | 11.934 | 8, 18 | 18 | 12.66% | 0 of 412 |
| `fcb-0p05` | 26.840 | 18, 35 | 36 | 13.28% | 0 of 1,659 |

Time-weighted over 4 to 8 s, beside the `all-top` reruns' (`readings.rows`, `reruns[].readings`):

| Row | Rim top, cells | Rim top, µm | Outer cell's surface value | Stepped cells | `all-top`: rim top, cells; surface value |
|---|---|---|---|---|---|
| `fcb-0p4` | 1.446 | 0.578 | 0.1209% | 4.52 | 2.468; 0.1164% |
| `fcb-0p2` | 3.085 | 0.617 | 0.1283% | 19.81 | 3.153; 0.1265% |
| `fcb-0p1` | 3.539 | 0.354 | 0.1414% | 53.56 | 3.436; 0.1406% |
| `fcb-0p05` | 3.785 | 0.189 | 0.1561% | 131.97 | 3.846; 0.1513% |

- **The kink cells' coefficient lies well under one**, where `all-top` gives them one. Core's M1
  basal `alphaHK` at each kink cell's own surface value, from the copy's closure
  (`readings.rows[].cornerClosure`), runs on `fcb-0p05` from 0.162 to 0.559 (mean 0.348) over 18
  cells at 4 s and from 0.082 to 0.545 (mean 0.283) over 35 at 8 s, at surface values of 0.0542%
  to 0.1700% and 0.0395% to 0.1624%; on `fcb-0p1`, from 0.182 to 0.505 (mean 0.340) over 8 cells
  and 0.100 to 0.485 (mean 0.309) over 18. Over the eight published states of the four rows it
  runs from 0.08200534675110019 to 0.5594735469825015.
- **The rim top stays close to `all-top`'s** from 0.2 µm down: 3.085, 3.539 and 3.785 cells
  against 3.153, 3.436 and 3.846; at 0.4 µm it is 1.446 against 2.468. Its outer cell's surface
  value rises with each halving, from 0.1209% to 0.1561%, and lies above `all-top`'s on every grid.
- **One-cell features:** one rim cell on `fcb-0p4` at 4 s and one on `fcb-0p1` at 8 s; no plate
  on any row (`oneCell`). Basal-down cells: none on any row; prism-in cells: at most 1, 4, 9 and
  25 from the coarsest grid to the finest.
- **Law switches.** By construction the arm's own law gives no cell coefficient one: every boundary
  cell takes a facet law, so no cell switches between a facet law and one (`lawSwitches.own`, 0 on
  every row whatever the crystal, not a finding about it). V4's classification of the same crystals
  moves up to 12, 26, 47 and 86 cells a solve from a facet law to one (`lawSwitches.v4`).

## Checks and controls (protocol items 7 and 8)

Every check the table recomputes passes on every `fcb` row, read with the harness's copy of item
2's law (`rows[].checks`); the reruns pass January's and V4's checks (`reruns[]`, `controls[]`):

| Check | Worst on the `fcb` rows | Limit |
|---|---|---|
| 1, 2 and 8 (geometry, symmetry, ledger) | 2.992e-14 (check 8, `fcb-0p05`) | 1e-12 |
| 3, the outer test recomputed by the harness's copy | 3.838e-12 (`fcb-0p4`) | 1e-11 |
| 5, the two starts' uptake | 5.892e-12 (`fcb-0p2`) | 1e-9 relative |
| 7, `F` per class against the copy | 0 | equal |
| 12, classes and laws at both states, `all-top`'s runs at every solve | 0 differences | equal |
| 13, margin inside the uniform core at 8 s | 3.2 µm, the smallest (r on `fcb-0p4` to `fcb-0p1`, z on `fcb-0p05`) | at least 2 µm |

`fcb-0p05`'s `L`, 7.17693 µm, stays under the 8.40 µm past which check 13 would void it (item 8).
Check 5's order argument holds: the largest `alphaHK(s*) F` is 0.781 (`fcb-0p05`), at most one;
the start body has no corner cell, so the two starts are `jat`'s (item 4). Every growth solve
converged, in at most 6 Newton steps, the largest outer measure 9.983e-12 (`fcb-0p05`) and flux
balance 9.875e-10 (`fcb-0p1`) against 1e-11 and 1e-9 (`rows[].solves`); no row stalled.

**Probe agreement** (item 7): `fcb-0p4`, `fcb-0p2` and `fcb-0p1` equal the probe's `corner-basal`
records bit for bit in `L`, `R0`, `D`, `H0` and `V` at 4 s and 8 s, the solve (43, 189 and 793) and
other counts, the largest outer measure and balance, and the field file's sha256 and bytes
(`8b7216c9…`, `a1ded494…`, `e0b9ba0f…`): `agreement.allEqual` true, largest relative difference
0, nothing to diagnose; events files are not compared (item 7). For these rows decision 0063 item
7's forecast is the probe's value, which this check tests; for the reruns, the committed values.

**Check 11:** V1–V3 46 of 46, V1b 20 of 20, January's eight 8 of 8 in fields and 8 of 8 in
events, and V4's twelve 12 of 12 in fields and 12 of 12 in events, equal on the pinned Node
v24.13.1 (`regression`, `node.allOnPinned`).

**Negative controls** (item 8), by module replacement of `stepped.ts` in
`solver-axi/test/negative-controls.test.ts`. Unmutated, `fcb-0p2` takes 189 solves, equals the
probe's record bit for bit and passes every check. Their receipt is the exact suite at `84d74e4`
(Verification), whose log prints these values
([`logs/line14-npm-test.log`](logs/line14-npm-test.log), lines 134 to 147):

| Control on `fcb-0p2` | Cells changed, 4 s and 8 s | Check 3's outer measure, 4 s and 8 s | Registered checks |
|---|---|---|---|
| 1. Kink and concave cells restored to coefficient one | 6, 9 | 1.289e-1, 1.328e-1 | 3 fails (0.13278538855300856); 12 fails: 6 and 9 law disagreements at 4 s and 8 s, `all-top`'s runs equal at all 192 solves |
| 2. `F = 1` on kink and concave cells | 5, 7 | 1.866e-2, 2.077e-2 | 7 fails: largest `\|F - copy\|` 0.4142135623730949 at 4 s and 0.41004797582126473 at 8 s, on 5 and 7 kink cells; 3 fails (0.020774785659886396) |

Control 1's mutated run is `all-top`: the test asserts that its field file equals the committed
`jat-0p2`'s in sha256 and bytes, and it takes `jat-0p2`'s 192 solves. Control 2 keeps the basal law
on every kink cell, as the test asserts, and passes check 12. Check 2 also fails on both
(0.9999907018447376 and 0.24528494211785246), logged, not asserted, as item 8 registers 3 and 12,
and 7 and 3. A last test restores the registered solver (`fcb-0p4` passes every check and equals
the probe); the file's 27 tests passed (log lines 149 and 165 to 168).

## Forecasts

Registered before any follow-up code (plan, forecast table; item 7); marked by the table
(`forecasts`) under January item 7's rule: every clause on every named row, every solve converged.

| # | Forecast | Outcome |
|---|---|---|
| F59 | `corner-basal` reads "not converged": its `D` pair is 5% or more (90%) | **Hit**: 20.28% |
| F60 | `fcb-0p05`: `D` 10% to 30%, `L - 4 µm` 8% to 24%, `H0 - 4 µm` -12% to -3% (55%) | **Hit**: 20.28%, 14.63%, -9.08% |
| F61 | The isolation reading is "like all-top" (60%) | **Hit**: all three calls `all-top` |
| F62 | `fcb-0p05`: no concave cell, a kink cell at every solve between 4 and 8 s, 15 to 40 kink cells a solve (80%) | **Hit**: none; 1,659 of 1,659; 26.84036689980499 |
| F63 | Every row under one hour; the twenty-four under 4 core-hours (85%) | **Hit**, 25 of 25 clauses: longest 1,806.0 s (`v4t-0p05`); 10,002.7 s, 2.779 core-hours |

No forecast missed. `fcb-0p05`, held out until the registration was committed (`d6860b2`,
18:52:49Z), started at 20:32:26Z (`rows/fcb-0p05.row.json`, `run.startedAt`).

## Commands and costs

Host: Windows (win32 10.0.26300), Intel Core Ultra 9 285K, 24 logical CPUs, 63.35 GiB, recorded
before the run in [`logs/host.txt`](logs/host.txt); Node v24.13.1, the pinned Node. Commit
`84d74e4`, HEAD unchanged and the tree clean at the start, before the suite and at the end
(`logs/head-*.txt`; the three `logs/tree-*.txt` are empty). The script is
[`logs/run-registered.sh`](logs/run-registered.sh); each process has its `.meta` (command, start,
end, wall time, exit), `.log`, `.err` and `.exit`, `logs/orchestrator.log` holds the sequence, and
all are copied unchanged from the scratch folder the script wrote (its `L`).

```text
npx.cmd vitest run solver-axi/test
node verification/axisymmetric/main.ts rows --out out/phase10-axisymmetric-corner/v1v3-regression
node verification/axisymmetric/main.ts rows --set v1b --out out/phase10-axisymmetric-corner/v1b-regression
node verification/axisymmetric/main.ts rows --set corner --only fcb-0p05 --out out/phase10-axisymmetric-corner/rows/a
node verification/axisymmetric/main.ts rows --set jan --only jat-0p05 --out out/phase10-axisymmetric-corner/jan/b
node verification/axisymmetric/main.ts rows --set jan --only jsl-0p05 --out out/phase10-axisymmetric-corner/jan/c
node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p05 --out out/phase10-axisymmetric-corner/controls/d
node verification/axisymmetric/main.ts rows --set v4 --only v4u-0p05 --out out/phase10-axisymmetric-corner/controls/e
node verification/axisymmetric/main.ts rows --set v4 --only v4k-0p05 --out out/phase10-axisymmetric-corner/controls/f
node verification/axisymmetric/main.ts rows --set corner --only fcb-0p1,fcb-0p4,fcb-0p2 --out out/phase10-axisymmetric-corner/rows/g
node verification/axisymmetric/main.ts rows --set jan --only jat-0p4,jat-0p2,jat-0p1,jsl-0p4,jsl-0p2,jsl-0p1 --out out/phase10-axisymmetric-corner/jan/g
node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p4,v4t-0p2,v4t-0p1,v4u-0p4,v4u-0p2,v4u-0p1,v4k-0p4,v4k-0p2,v4k-0p1 --out out/phase10-axisymmetric-corner/controls/g
node verification/axisymmetric/main.ts table --set corner --in out/phase10-axisymmetric-corner/rows --regression out/phase10-axisymmetric-corner/v1v3-regression --regression-v1b out/phase10-axisymmetric-corner/v1b-regression --regression-v4 out/phase10-axisymmetric-corner/controls --regression-jan out/phase10-axisymmetric-corner/jan --out out/phase10-axisymmetric-corner/table.json
npm.cmd test
```

Line 1 ran from 20:25:23Z (129.2 s; 11 test files, 273 tests passed); lines 2 and 3 as two
processes from 20:27:32Z (145.6 s and 293.7 s); then lines 4 to 9, and lines 10 to 12 one after
another in a seventh lane, as seven processes at once from 20:32:26Z. Seven ran together until the
lane ended at 20:44:30Z (line 10 at 20:34:40Z, line 11 at 20:38:57Z); then `f` ended at 20:48:17Z,
`e` at 20:58:43Z, `b` at 20:59:21Z, `a` at 20:59:53Z, `c` at 21:00:53Z and `d` at 21:02:35Z
(`logs/orchestrator.log`). Line 13 ran at 21:02:35Z (27.6 s) and line 14 at 21:03:02Z
(Verification). Every process exited 0; every error file but the suite's is empty.

**Load check** (item 9): `fcb-0p1` took 120.49 s over 793 solves, 151.940 ms a solve against the
probe's 169.004 ms, a ratio of 0.8990, which projects a 0.05 µm row at 30.57 minutes, under the
hour; no process was stopped (`logs/load-check.log`).

| Row | Wall time (s) | Peak resident (KiB) | Solves |
|---|---|---|---|
| `fcb-0p05` | 1,641.5 | 352,644 | 3,275 |
| `jat-0p05` | 1,610.0 | 348,496 | 3,296 |
| `jsl-0p05` | 1,702.6 | 570,916 | 3,535 |
| `v4t-0p05` | 1,806.0 | 424,516 | 3,420 |
| `v4u-0p05` | 1,574.1 | 309,400 | 3,426 |
| `v4k-0p05` | 949.0 | 274,888 | 2,863 |
| `fcb-0p1`, `fcb-0p4`, `fcb-0p2` | 120.5, 1.3, 11.2 | 190,592, 206,276, 225,800 | 793, 43, 189 |
| `jat`, `jsl` at 0.4, 0.2, 0.1 µm | 1.3, 11.0, 116.1; 1.2, 10.2, 115.5 | 159,860 to 268,080 | 43, 192, 798; 46, 208, 863 |
| `v4t`, `v4u`, `v4k` at 0.4, 0.2, 0.1 µm | 1.6, 12.4, 132.1; 1.2, 10.6, 111.9; 0.5, 4.4, 56.4 | 174,720 to 321,896 | 44, 202, 837; 46, 202, 847; 34, 159, 687 |

Wall times are the row records' own (`run.wallSeconds`), 2.45 to 5.28 s under each 0.05 µm row's
process (`logs/*.meta`). A row that shares a process reports that process's running peak, so the
`v4u` and `v4k` rows at 0.4 to 0.1 µm repeat `v4t-0p1`'s 321,896. The twenty-four rows took
10,002.7 s, 2.779 core-hours (F63), under item 9's projection of 2.99 to 3.15; with check 11's two
regression processes, 10,442.0 s, 2.901 core-hours (projected 3.12 to 3.27), which brings WP4's
registered rows from 6.80 to 9.70 core-hours, inside WP4's estimate of 100 and the plan's 1,500.

**Bulk outputs** (decision 0061): the field and events files stay in the ignored
`out/phase10-axisymmetric-corner/` until this worktree's NAS closeout publishes them, with
January's, as external evidence bound to the plan and decision 0063; each row record names its
files' bytes and sha256. The four `fcb` rows' eight files take 52,098,844 bytes
(`fcb-0p05.events.json` 20,441,350); the reruns' forty, 311,213,705 bytes, equal the committed
digests (check 11).

## Limits

- One case (V4's: -5 C, 101325 Pa, `sigma_inf` 0.01, M1, the 2 µm by 4 µm cylinder), one far field
  and four grids, the finest at `h/X0` 0.35. Grid agreement, not a reference error; no mark or
  number transfers to another case or to the 3D oracle (Rule 11).
- "Not converged" on these grids cannot tell slow convergence from none, except that
  `corner-basal`'s `D` and `L` increments grow; no extrapolated limit is read.
- One replacement law, an isolation device, not a sourced law for kink sites, acting on kink cells
  only: no concave cell formed on any row. Whether the corner cells' coefficient matters under
  another law stays open; the probe's `corner-prism` is scratch and unregistered.
- The isolation reading is one matched code change's effect in this implementation. Neither of
  `uniform-facet`'s other two differences from `all-top` ran, so no reading here says which, if
  either, carries `uniform-facet`'s convergence.
- Wall times and memory are for this host and its load of seven processes, not transferable.

## Verification

Exact `npm.cmd test` at `84d74e4` (tree `1ea0d6e2…`) on the clean task worktree, after the rows
and the table, with no tracked edit during it: exit 0, 285 of 285 test files, 3,826 tests passed
and 23 skipped, Rule 7 clean on 4,879 files, HEAD unchanged and the tree clean before and after,
2026-12-05 21:03:02Z to 21:27:51Z, 1,488.4 s ([`verification.json`](verification.json); the raw
log [`logs/line14-npm-test.log`](logs/line14-npm-test.log), sha256 `df3790ae…`). It covers the
new arm, the harness's corner set and table, and the two negative controls, whose receipt it is.
Its error file holds stderr from tests that drive git (249 line-ending warnings, a fetch from a
temporary repository, a branch switch) and two lock-recovery notes from the evidence-pin tests.
This page, the table copy, the row records, the logs and the receipt came after it and are pinned
at the commit that holds them; the next exact suite covers them. A green suite is not a scientific
gate result.

## Review

One non-author review (protocol item 10), [`review.md`](review.md), by Claude Sonnet 5.5, which
shares no conversation with the author (Claude Opus 5.5: the main session and its build and
drafting agents). A separate blind step on the same model derived the classes, laws and `F` of two
test shapes from the protocol text alone, reading no code ([`review/blind/`](review/blind/)).
**Verdict: no blockers.** With its scripts and logs in [`review/main/`](review/main/), it
re-executed: the blind comparison against the solver and the harness's copy (475 comparisons, no
disagreement); G6's reading, the isolation calls and F59 to F63's marks from the twenty-four row
records without the harness (all equal to the table); the records' sha256, commit and clean-tree
checks, and the eight `fcb` field and events files in `out/` (52,098,844 bytes, equal); and reruns
of `fcb-0p4` and `jat-0p4` at `84d74e4` with this package uncommitted, whose field and events
files equal the registered digests. It did not re-execute the exact suite, check 11's
regressions, the 0.05 µm rows, checks 1, 2, 3, 5, 7, 8, 12 and 13 (it read their recorded
values), the negative controls (read from the suite log), probe agreement (read from the table)
or the NAS closeout. Its four should-fix items, all wording or presentation, are applied on this
page; the author's disposition closes `review.md`.

# The axisymmetric solver against the 3D oracle: V5

Phase 10 two-month program, work package WP4, case V5: on a case both solvers can run, does
`solver-axi` grow a compact prism by the 3D oracle's mass growth, within 10%? A production
`LKSolver` under `balance-hv-facet-v7` (M1, N48 `hexPrism` at 0.35 µm, `monopole-matched`,
`cflFill` 0.1) grows the 19-site seed. In the marked case C (-8 C, 101325 Pa, `sigma_inf` 0.01) its
interval runs from its first update at 1000 sites to its first at 4000. Over the same time,
`solver-axi`'s `uniform-facet` arm, basal or prism, grows a cylinder of the oracle's start mass and
aspect on cells of 0.35, 0.175, 0.0875 and 0.04375 µm. Case A (-6 C, `sigma_inf` 0.00906, 500 to
2000 sites) is reported only, and each case also runs under the matched v6 control
(`aggregate-hv-g1h1-v6`, decision 0064 item 8). All of it ran under the
[registered V5 protocol](../../docs/plans/phase10-two-month-program-nov30.md#wp4-v5-protocol-registered-2026-12-01-before-any-v5-code)
and the two readings the maker kept on 2026-12-01, the V1–V3 protocol's 32-cell reading and its
item 3 amendment. **Numerics verification and development evidence about one case:** the
agreement of two solvers' mass growth under two kinetic rules and two discretizations. No physical
claim, no validation claim, no test hook.

Numbers come from [`table.json`](table.json), the row records in [`oracle/`](oracle) and
[`rows/`](rows), [`logs/`](logs), the [receipt](verification.json) and its log, or the protocol, as
named; ratios and percentages are rounded for display, deciding values quoted unrounded.
`table --set v5` recomputes the table's own numbers, those cited by a `table.json` field, from the
row records, their events and field files (each read by its sha256), check 11's reruns and the
committed probe records in [`probe/`](probe) (check R; Rule 9). The rest are not table outputs:
start, end and exit times from the run blocks and `driver.log`, the receipt's numbers, values cited
to the probe, [`challenge/`](challenge) or [`drafter/`](drafter) folders, which are sources of the
protocol and hold scratch values, not solver results, and the author's arithmetic on table values
and events files, named as such where it appears and re-derived for this page.

## Result

**V5 is met, and so is G4's V5 reading** (`verdict.met`, `verdict.g4Reading`). By the agent's
reading of the step (protocol preamble; the maker may overrule), the mark reads `solver-axi` at its
finest grid: its volume growth over the oracle's geometric growth `G` on case C v7's interval must
lie in `0.9 <= ratio <= 1.1`, unrounded, in float64 (where `|1.1 - 1| <= 0.1` is false).

| Marked row (case C v7, 0.04375 µm) | Ratio over `G` | Inside |
|---|---|---|
| `v5a-0p04375-c7-basal` | 1.0241889795860486 | yes |
| `v5a-0p04375-c7-prism` | 1.0154291294952873 | yes |

The other clauses hold. `v5o-c7` passes O3: `c/a_c` runs from 0.537931295557488 to
0.7891094518108812 over records 122 to 258, `t1` to `t2`. Every check passes on every row except
check S on control (a), which must fail it, and every control fails as item 7 requires: (a) and (b)
on the table (`verdict.controls`, `allFailAsRequired` true), (c) in the exact suite run after the
table, which the table names and does not read (Controls). All 42 rows were scored and counted;
none was refused, ended invalid or reported an unconverged solve or relaxation. The probe had
already read both marked rows inside (1.024189 and 1.015429), so the mark checks the committed
harness against the probe's expectation; it is not a new measurement (item 5). F46 to F50 all hit.

**The literal reading is also met.** At the oracle's own cell size, 0.35 µm, the same arms read
0.91205281377894 and 0.9042061151032739 (`verdict.literal`). Over the cfl 0.05 oracle row's
equal-start growth they read 0.8864520817887476 and 0.8788256348647, below 0.90, where the marked
rows read 0.9954406580222425 and 0.9869266912521178 (`stepping.ratios`). So F47 hits, and, as its
basis says, the literal reading's pass depends on the oracle's fill-CFL. That is a re-reading of the
same `solver-axi` growth, from the same cfl 0.1 start, over another denominator; no `solver-axi`
row started from the cfl 0.05 oracle.

**The reading's second reason holds.** At 0.04375 µm the v6 control reads 1.175593983012311
(basal) and 1.1654075796713175 (prism), outside the mark (`verdict.v6Reason`, `failed` false); at
0.35 µm it reads 1.0358783993585348 and 1.0266331449972608, inside (`gridError`). On this case the
mark at 0.04375 µm tells the oracle's v6 growth from its v7 growth, and at 0.35 µm it does not.
**The first reason rests on arithmetic, not on a measured order.** At 0.35 µm the marked arms read
10.95% below their 0.04375 µm values (the author's arithmetic on `gridError`; `drafter/derived.log`
has the same from the probe), and their three measured increments sum to 11.21 and 11.12 points.
If the increments kept shrinking at their last ratio (0.5895 and 0.5888, an order of 0.76), the
error left at 0.04375 µm would be 2.93 and 2.89 points, about a fifth (20.7%) of the error at
0.35 µm: most of `solver-axi`'s own grid error would be gone at the finest grid, leaving the
oracle's error together with the kinetic-rule difference beside the rest of it. The order is not
established (below), and at an order of 0.3 the same arithmetic leaves about 44%.

**What a met means.** Agreement in mass growth between two kinetic rules and two discretizations on
one case (item 5, Scope; `scope`). The oracle gives rough pixels `alphaHK` 1 and `[10]` pixels 0,
which no `solver-axi` arm represents (next section), and a met does not show that the two kinetics
agree within 10% (Limits, the mark's reach).
**The agent reads this met as decision 0063's "matched cross-check" for this case only**, matched
in case, seed, conditions, parameter set, far field and interval, with the kinetic-rule difference
a stated term, under the maker's delegation of 2026-11-30; the far field is matched in kind, a
monopole closure, not in extent (Limits). **The maker may overrule that reading**, and the marked
case, the compactness bound and the denominator are also the agent's. Under an overrule the
table's reported numbers are read instead: case A v7 at 0.04375 µm reads 1.1380586872638219
(basal, outside the mark) and 0.9295950492459243 (prism); the published `c/a_c` ranges are under
Checks; over the demand integral `D` the marked rows read 0.9907201186447687 and
0.9822465264716359. Under the literal reading V5 is met as well.

**Not changed.** Axisymmetric results reach the oracle only through this cross-check (decision
0063), and only over its case and arm (Rule 11). G4's V1–V3 reading (unmet), V1b's (met) and V4's
("not converged") stand; G4 reads this table with V4's.

## Two kinetic rules, not one

`solver-axi`'s `uniform-facet` arm, V1b's, puts core's M1 law for one facet class, basal or prism,
on every crystal face. The oracle classifies boundary pixels as v6 does (decision 0064): basal and
prism pixels take M1's law for their class, `[10]` pixels `alphaHK` 0, and rough pixels, every
configuration outside those three classes, `alphaHK` 1 at every temperature (item 2). Case C is
marked because at -8 C M1's two laws coincide within 2.5% (`sigma0` 0.6827% basal, 0.6995% prism;
`probe/constants.log`), so one uniform law stands for both facet classes. It is still not the
oracle's law. Each oracle row's kinetic demand by class over `[t1, t2)` and its time-mean boundary
pixels (`oracleRows[].classes`, `boxFillAtT1`):

| Oracle row | Demand: basal, prism, `[10]`, rough | Pixels: basal, prism, `[10]`, rough | Box fill at `t1` |
|---|---|---|---|
| `v5o-c7` (marked) | 29.62%, 43.64%, 0, 26.74% | 36.90%, 44.84%, 10.59%, 7.67% | 0.9258 |
| `v5o-c6` | 26.59%, 30.87%, 0, 42.54% | 33.29%, 34.29%, 16.60%, 15.81% | 0.7358 |
| `v5o-a7` | 21.73%, 25.97%, 0, 52.30% | 17.65%, 36.32%, 24.79%, 21.24% | 0.7122 |
| `v5o-a6` | 16.99%, 18.19%, 0, 64.81% | 15.12%, 19.51%, 28.28%, 37.09% | 0.6484 |

On the marked interval rough pixels, 7.67% of boundary pixels, carry 26.74% of the kinetic demand,
and `[10]` pixels, 10.59%, carry none, as the challenger found from the probe
(`challenge/numerics/class-shares.log`); the box fills round to the probe's 0.926, 0.736, 0.712 and
0.648. No axisymmetric arm can carry the oracle's three-dimensional pixel classes, so "matched"
cannot mean the same lattice rule (Plan changes, 2026-12-01). Another rule shows how large a rule
term can be: the probe's `top-terrace` arm, V4's, which gives kink and step cells coefficient one,
as the oracle gives rough pixels, but also lower terraces, read 1.125073 on the marked case at
0.04375 µm, 10.09 points above the basal arm (`probe/cmp/e2-1000-4000-F-top-terrace.json`; a
scratch value, cited and not rerun).

## What the rows show

**The oracle's intervals** (`oracleRows[].intervalReading`, rounded; sites of `(sqrt(3)/2) dx^3`,
3.71308391872578e-20 m³):

| Oracle row | Records | `t1` to `t2` (s) | `m1` to `m2` (sites) | `G`, `D`, `P` (sites) | Shape at `t1` |
|---|---|---|---|---|---|
| `v5o-c7` | 259 | 5.7145 to 14.1483 | 1001.763 to 4004.072 | 3002.309, 3103.734, 2995.390 | 7 layers, `r` 6 |
| `v5o-c6` | 224 | 7.3650 to 16.8428 | 1000.756 to 4014.215 | 3013.460, 3116.046, 3012.143 | 9 layers, `r` 6 |
| `v5o-a7` | 157 | 2.9864 to 7.5869 | 507.781 to 2010.228 | 1502.447, 1551.747, 1493.254 | 9 layers, `r` 4 |
| `v5o-a6` | 141 | 4.1893 to 9.7018 | 501.691 to 2020.811 | 1519.121, 1571.118, 1518.301 | 7 layers, `r` 5 |

The marked denominator is `G` = 1.1147825035142019e-16 m³ over `t_end` = 8.433838638995109 s. It is
`G` because the step says "mass growth" (item 3); `D` includes unapplied saturation excess, which is
not deposited ice, and `G` over `D` is 0.967322 on case C v7 (plan, Tried and rejected). `G` exceeds
`P` by the hole-fill deficit, fill the hole-filling rule grants without vapor withdrawal
(`lk-solver.ts`): 6.919 sites on `v5o-c7`, 0.23% of `G`, and 1.317, 9.193 and 0.820 sites on `c6`,
`a7` and `a6` (the author's arithmetic: `holeFillDeficit` at `t2`'s record less `t1`'s in each
events file, equal to `G - P` within 2e-10 sites, as O1's identity implies).

**Ratios over `G` and the grid error**, measured and not extrapolated (`axiRows[].readings`,
`gridError`; increments in points; observed order `log2` of the ratio of successive increments):

| Interval, arm | 0.35 µm | 0.175 µm | 0.0875 µm | 0.04375 µm | Increments (points) | Orders |
|---|---|---|---|---|---|---|
| `c7` basal | 0.912053 | 0.969166 | 1.003784 | **1.024189** | 5.7114, 3.4617, 2.0405 | 0.722, 0.763 |
| `c7` prism | 0.904206 | 0.960894 | 0.995218 | **1.015429** | 5.6688, 3.4324, 2.0211 | 0.724, 0.764 |
| `c6` basal | 1.035878 | 1.108671 | 1.149899 | 1.175594 | 7.2793, 4.1228, 2.5695 | 0.820, 0.682 |
| `c6` prism | 1.026633 | 1.099046 | 1.139969 | 1.165408 | 7.2413, 4.0922, 2.5439 | 0.823, 0.686 |
| `a7` basal | 0.990012 | 1.060374 | 1.107921 | 1.138059 | 7.0362, 4.7547, 3.0138 | 0.565, 0.658 |
| `a7` prism | 0.805992 | 0.866648 | 0.905873 | 0.929595 | 6.0656, 3.9226, 2.3722 | 0.629, 0.726 |
| `a6` basal | 1.210598 | 1.314970 | 1.371050 | 1.405820 | 10.4372, 5.6080, 3.4770 | 0.896, 0.690 |
| `a6` prism | 0.979883 | 1.069581 | 1.116981 | 1.144710 | 8.9698, 4.7400, 2.7729 | 0.920, 0.773 |

- *Grid error.* Every increment is positive and smaller than the one before, and every observed
  order lies in 0.565 to 0.920, so the order is not established and no Richardson step is taken
  (item 5). The marked rows' last increments, 0.0875 to 0.04375 µm, are 0.020405453498349546 and
  0.020211446577398817. While the increments shrink at an order below one, the remaining error
  exceeds the last increment. At the last increment ratios, 0.5895 and 0.5888, a geometric tail
  would add 2.93 and 2.89 points (the author's arithmetic on `gridError`; item 5 quotes the same
  tails from `challenge/numerics/arith.log`, whose ratio 0.5894 comes from increments rounded to
  four places), neither a Richardson step nor deciding.
- *The arms.* On case C the basal arm reads above the prism arm at every grid, by 0.78 to 0.88
  points on `c7` and 0.92 to 1.02 on `c6`. On case A, where M1's laws differ 2.4-fold (`sigma0`
  0.2310% and 0.5475%), they are 20.8 points apart at 0.04375 µm on `a7` and 26.1 on `a6`. On `a7`
  they bracket the oracle from 0.175 µm on and not at 0.35 µm, where both read below 1, as the probe
  found (`challenge/map-probe.md`, item 7); on `a6` they bracket it at 0.35 µm only, and from
  0.175 µm on both read above 1 (`gridError`; the gaps are the author's arithmetic). Case A v7's
  0.04375 µm rows carry no forecast; they read 1.1380586872638219 and 0.9295950492459243 beside
  the probe's near-twin centre-start rows (start 0.0163% heavy), 1.1395883114093266 and
  0.930628845652779 (`nearTwin`). The v6 rows read above the v7 rows at every grid on both cases:
  the oracle's known v6 growth deficit.
- *Over `D` and `P`* each interval's ratios are those over `G` times its `G/D` or `G/P`. At
  0.04375 µm, over `D` and `P`: `c7` 0.990720 and 1.026555 (basal), 0.982247 and 1.017775 (prism);
  `c6` 1.136891, 1.176108 and 1.127040, 1.165917; `a7` 1.101902, 1.145065 and 0.900061, 0.935318;
  `a6` 1.359294, 1.406580 and 1.106825, 1.145328 (`axiRows[].readings`).

### The stepping row, `v5s-c7`

`v5s-c7` grew the marked case at `cflFill` 0.05 and stopped as registered at record 505 of 506,
the first update starting at or after 14.648307646109096 s (it starts at 14.659586352702911 s, past
`v5o-c7`'s `t2`). Its geometric reading reaches `v5o-c7`'s `m1` at `t1'` = 5.5646926195084285 s,
against `v5o-c7`'s `t1` of 5.714469007113987 s. Over `v5o-c7`'s interval length (`stepping`):

| Reading | Window (s) | `G` (sites) | `D` (sites) | `x_G` | `x_D` |
|---|---|---|---|---|---|
| Equal start (F46, F47) | 5.5646926195084285 to 13.998531258503537 | 3089.015605694031 | 3120.307374284418 | 0.02887999533887231 | 0.005339814455411984 |
| Fixed time | 5.714469007113987 to 14.148307646109096 | 3117.8340574882113 | 3149.7809520885357 | 0.03847875828879532 | 0.014835981879534499 |
| `v5o-c7`, `cflFill` 0.1 | 5.714469007113987 to 14.148307646109096 | 3002.3089375711224 | 3103.734010549134 | | |

From an equal start, halving the fill-CFL raised the oracle's geometric growth by 2.888% and its
demand integral by 0.534%; the fixed-time reading also counts `v5s-c7`'s heavier crystal at `t1`.
If the stepping error is first order, the oracle's at `cflFill` 0.1 is about twice `x_G` (item 3);
that is not measured. Over the fixed-time growth too the marked rows read inside (0.9862397005343727
and 0.9778044292100025) and the literal rows below 0.90 (`stepping.ratios`).

### The oracle against the uniform-facet model: an estimate

With `solver-axi` as the reference, `G / dm_axi - 1` at 0.04375 µm is -0.02361769172308914
(basal) and -0.015194688676063883 (prism) (`estimate`; probe -2.3618% and -1.5195%). **This is an
estimate, not a measured error of the oracle.** Its known terms (item 5; `estimate.knownTerms`) are
the kinetic-rule difference (another rule, `top-terrace`, moved the ratio by ten points, above);
`solver-axi`'s remaining grid error, which exceeds the last increments of 2.04 and 2.02 points while
the order stays below one; the oracle's stepping error, of which `x_G`, 2.888%, is the measured
change on halving; the hexagon-to-cylinder shape factor, geometric only, about +1.5% to +2% in the
hexagon's favour (`probe/summary.txt` section 3); and the oracle's domain, unmeasured at -8 C. The
grid and stepping terms act in opposite directions, as `solver-axi`'s growth still rises as its
cells shrink and the oracle's as its step shrinks. No term is separated.

## Checks and controls (protocol item 7)

| Check | Rows | Worst value | Limit |
|---|---|---|---|
| S Start rebuilt from the oracle record | 33 top-up | 0 | equal cells; 1e-12 |
| 1 Volumes and face areas | 37 | 5.1e-15 (case C v7, 0.04375 µm) | 1e-12 |
| 2 Operator at each published state | 37 | 3.3e-16 (`v5a-0p04375-a6-*`) | 1e-12 |
| 3 Outer test, or scaled residual on control (b), recomputed | 36 + 1 | 8.0e-12 (`v5a-0p0875-c6-basal`); 9.3e-13 (`v5k-0p04375-c7`) | 1e-11; 1e-12 |
| 7 Area factor, solver against copy | 37 | 0 | 1e-12 |
| 8 Growth ledger with the start fill, over `m1/2`, recomputed | 37 | 1.7e-14 (`v5a-0p04375-c6-prism`) | 1e-12 |
| 11 V1–V3, V1b and V4 rows rerun at `2ea9558` | 75 | 46 of 46 and 20 of 20 field digests; V4's 9 of 9 field and 9 of 9 events digests | equal |
| O1 Geometric mass against `19 + fillLedger + holeFillDeficit` | 5 | 1.1e-13 (`v5s-c7`) | 1e-12 |
| O2 Every relaxation converged; registered stop | 5 | residual 1.6e-10 (`v5s-c7`); divergence 9.999983e-8 (`v5o-c7`) | 1e-9; 1e-7 |
| O3 `0.5 <= c/a_c <= 2` from `t1` to `t2` | 5, deciding on `v5o-c7` | no record outside | none outside |
| O4 Options and modes | 5 | every key equal; default modes; counts zero | exact |

Checks 4, 5 and 10 do not apply to growing rows; check 9, the import-boundary test, passed in both
suite runs. Check 3 also tests every solve's record: over the 21,956 solves of the 36 Newton rows
the largest outer measure is 9.997769720194879e-12 (`v5a-0p04375-a6-prism`), and no solve took over
6 Newton steps. Over all 24,953 solves, control (b)'s 2,997 included, the largest balance is
4.105130767811991e-10 (`v5a-0p04375-a6-basal`), under 1e-9 (`axiRows[].solves`; the two solve
counts are the author's sums of its `count`). O2 counts the stop's own record as before the stop,
as `oracle.ts` ("Readings of this module") and `checkV5O2`'s comment in `checks.ts` read item 2,
which cannot matter here: no record reached 17 layers or touched the domain (at most 15 layers on
every oracle row, by the events files). O3's other ranges are 0.5995560487738422 to
0.76426525662788 (`v5o-c6`), 0.8170571691028833 to 1.1801936887041646 (`v5o-a7`),
0.6354889093022426 to 0.9992600812897369 (`v5o-a6`) and 0.537931295557488 to 0.76426525662788
(`v5s-c7`). The bound was set after the probe saw both cases' v7 ranges, so it describes this
trajectory and tests nothing (item 2). O4 found item 2's options key for key, a 19-site seed, and
both mode records holding the fifteen keys, with `fill-cfl`, `plain` and `throw`, zero counts and
the stop's update `fill-cfl`.

**Check R.** The table read the 42 registered ids, each once, all at `2ea9558` on a clean tree
(`consumed`); each `solver-axi` row's recorded oracle digest is its oracle record's; `v5s-c7` starts
an update past `v5o-c7`'s `t2`; and the table's own copy of item 3 reproduces every producer's
ratio, 37 of 37 `producerRatio` values bit for bit.

**Controls**, each executed, each named counterpart passing the check its control must fail. The
table scores (a) and (b) (`verdict.controls`, `allFailAsRequired` true); (c) ran in the suite:

- *(a) The centre start.* The four `v5c` rows fail check S, with start errors of +4.2910% at
  0.35 µm (6 × 4 cells against the floor cylinder's 6 × 3, no start fill) and -8.7454% at 0.175 µm
  (12 × 7 cells, no start fill); `v5a-0p35-c7-*` and `v5a-0p175-c7-*` pass it. Their ratios,
  0.9238212495519164 and 0.9156912727188607 at 0.35 µm and 0.9516535501944128 and
  0.9434854337994374 at 0.175 µm, are the start rule's sensitivity: +1.18 and -1.75 points on the
  basal arm against the top-up start (the author's arithmetic; `drafter/derived.log` has the same).
- *(b) `alphaHK` 1.* `v5k-0p04375-c7`, V1's `constant` arm at `alphaHK` 1 over case C v7's interval,
  reads 1.5732670441346253, outside the mark, while the marked rows read inside: the mark sees most
  of the kinetic resistance removed. On spheres of case C's volume kinetics carry 0.30 to 0.34 of
  M1's resistance and 0.04 to 0.06 at `alphaHK` 1 (`challenge/probe-audit/regime-audit.log`).
- *(c) A mass reader without the partial fill*, by module replacement of `oracle-mass.ts`, fails
  O1 on the N16 driver test in the exact suite run, 0.6777298262738816 at record 10 of 12, where
  the unmutated reader gives 2.63485670374077e-16 ([log](npm-test-2ea9558.log), line 613). The
  table does not read this outcome: it exited at 22:32:24Z, before the suite began at 22:32:43Z, and
  `verdict.controls.c` names the control and points to the receipt, as V1b's table names its
  module-replacement controls. The suite run is the control's executed evidence and the log's
  line 613 its record; the receipt pins the log by sha256 and byte length and has no field for the
  values. Item 7 says the table reads the outcome from the receipt; it names the receipt instead,
  as item 9's order, the suite after the table, requires.

## Probe agreement (protocol item 6)

**Oracle rows, bit for bit.** `v5o-c7`, `v5o-c6`, `v5o-a7` and `v5o-a6` reproduce probe runs e2,
p5, p1 and p2 to `t2` on Node v24.13.1, the probe's: of 259, 224, 157 and 141 records, 781 in all,
none differs in `tBefore`, `massBeforeSites`, `zLayers` or `rCentral` from
`probe/runs-extract.json` (`agreement.oracle`), and their `t1`, `t2`, `m1`, `G` and `D` equal the
probe's comparison records (`probe/cmp/<stem>-C.json`). The probe ran `1fa4b6b`, before WP3's code,
so over these four runs and these fields WP3 left the oracle's default path byte-stable, which no
committed test replays.

**`solver-axi` rows, within 1e-6.** The 26 roster rows and four control (a) rows the probe ran all
match its ratio within 1e-6 relative (`agreement.axi`, `allWithin` true, nothing to diagnose); 24
equal it bit for bit, the marked rows among them. The six case A v7 rows at 0.35, 0.175 and
0.0875 µm differ by 1.3506435711919385e-13 to 7.582683059621783e-13 relative, because both
copies of item 3 evaluate its arithmetic in the text's written order, left to right
(`endR = 1.3 g R` as `(1.3 g) R`, `R_out = 200 g max(R, c_cyl)` as `(200 g) max(...)`), where the
probe computed `200 max(endR/1.3, endC/1.3)` (`verification/axisymmetric/crosscheck.ts` lines 36
to 42, "Readings of the text"; `checks.ts` line 1783). On case A v7 the two outer extents differ by
one ulp, so those rows are not bit-identical with the probe. That order reads the protocol's
written formula; it is not a defect, and item 6 asks 1e-6.
`v5s-c7`, the four 0.04375 µm rows of `c6` and `a6` and control (b) had no scratch counterpart, and
case A v7's two 0.04375 µm rows only the near-twins above.

## Forecasts

By the rules fixed before any V5 code: a hit needs every clause on every named row, a row counting
only if every solve it reports converged and, for an oracle row, every relaxation; ranges
inclusive, "below" and "under" strict, values unrounded; F46 and F47 read `v5s-c7` from an equal
start; F50's core-hours are the sum of the rows' wall times. All 42 rows count.

| # | Forecast (confidence) | Outcome | Numbers |
|---|---|---|---|
| F46 | `x_G` in 1.0% to 3.5% and `x_D` in -0.5% to 1.0% (70%) | **Hit**, 2 of 2 | 0.02887999533887231; 0.005339814455411984 |
| F47 | Over `v5s-c7`'s equal-start growth, `v5a-0p35-c7-*` below 0.90 and `v5a-0p04375-c7-*` 0.95 to 1.02 (65%) | **Hit**, 4 of 4 | 0.8864520817887476, 0.8788256348647; 0.9954406580222425, 0.9869266912521178 |
| F48 | `v5a-0p04375-c6-basal` and `-prism` each 1.15 to 1.20 (80%) | **Hit**, 2 of 2 | 1.175593983012311, 1.1654075796713175 |
| F49 | `v5a-0p04375-a6-basal` 1.38 to 1.44, `-prism` 1.12 to 1.17 (75%) | **Hit**, 2 of 2 | 1.4058202384663583, 1.1447100136749624 |
| F50 | Every row under one hour, the 42 under 4 core-hours (80%) | **Hit**, 43 of 43 | Longest `v5s-c7`, 1264.4107523 s; sum 9237.1 s, 2.566 core-hours |

## Commands and costs

Commit `2ea9558` (tree `2431deccdf7e2d45bf71102ed2a10acc00b07f95`) on a clean tree in the task
worktree, as item 9 allows; V5's code is `8a27652`, and `2ea9558` adds only WP3's second
futureCheck 4 receipt with its manifest entries and plan entry. The recorded detached worktree
carried WP3's evidence runs and was not used (Plan changes). Node v24.13.1, the pinned version
(`node.allOnPinned`); win32 x64, Intel(R) Core(TM) Ultra 9 285K. All 42 run blocks name that commit
with a clean tree at start and end, and the table records it with `clean` true.
[`driver.log`](logs/driver.log) shows HEAD `2ea9558` and no dirty line at 21:41:47Z, before the
first step, and after the table; the focused suite passed at 21:42:28Z, check 11's reruns exited 0,
0 and 0 by 21:48:13Z, the oracle rows 0 by 22:09:17Z, the `solver-axi` rows 0 by 22:32:23Z and the
table 0 at 22:32:24Z. Every `.exit` file in [`logs/`](logs) reads 0.

```text
npx.cmd vitest run solver-axi/test
node verification/axisymmetric/main.ts rows --out out/phase10-axisymmetric-v5/v1v3-regression
node verification/axisymmetric/main.ts rows --set v1b --out out/phase10-axisymmetric-v5/v1b-regression
node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p4,v4t-0p2,v4t-0p1,v4u-0p4,v4u-0p2,v4u-0p1,v4k-0p4,v4k-0p2,v4k-0p1 --out out/phase10-axisymmetric-v5/v4-regression
node verification/axisymmetric/main.ts rows --set v5 --only v5s-c7 --out out/phase10-axisymmetric-v5/oracle/a
node verification/axisymmetric/main.ts rows --set v5 --only v5o-c7 --out out/phase10-axisymmetric-v5/oracle/b
node verification/axisymmetric/main.ts rows --set v5 --only v5o-c6,v5o-a6 --out out/phase10-axisymmetric-v5/oracle/c
node verification/axisymmetric/main.ts rows --set v5 --only v5o-a7 --out out/phase10-axisymmetric-v5/oracle/d
node verification/axisymmetric/main.ts rows --set v5 --oracle out/phase10-axisymmetric-v5/oracle --only v5a-0p04375-c7-basal,v5a-0p04375-a7-basal,v5a-0p04375-a6-basal --out out/phase10-axisymmetric-v5/rows/a
node verification/axisymmetric/main.ts rows --set v5 --oracle out/phase10-axisymmetric-v5/oracle --only v5a-0p04375-c7-prism,v5a-0p04375-a7-prism,v5a-0p04375-a6-prism --out out/phase10-axisymmetric-v5/rows/b
node verification/axisymmetric/main.ts rows --set v5 --oracle out/phase10-axisymmetric-v5/oracle --only v5a-0p04375-c6 --out out/phase10-axisymmetric-v5/rows/c
node verification/axisymmetric/main.ts rows --set v5 --oracle out/phase10-axisymmetric-v5/oracle --only v5k,v5c,v5a-0p35,v5a-0p175,v5a-0p0875 --out out/phase10-axisymmetric-v5/rows/d
node verification/axisymmetric/main.ts table --set v5 --oracle out/phase10-axisymmetric-v5/oracle --in out/phase10-axisymmetric-v5/rows --regression out/phase10-axisymmetric-v5/v1v3-regression --regression-v1b out/phase10-axisymmetric-v5/v1b-regression --regression-v4 out/phase10-axisymmetric-v5/v4-regression --out out/phase10-axisymmetric-v5/table.json
npm.cmd test
```

Every `rows` line is the `run.command` of the rows it wrote: V5's in [`oracle/`](oracle) and
[`rows/`](rows), check 11's reruns' in their records in `out/`. The V1–V3 and V1b rerun records
carry no commit or clean field, so their commit and clean tree rest on `driver.log`; V4's nine name
`2ea9558`, clean. The driver log keeps exits, not command lines, so the `vitest` and `table` lines
are item 9's registered lines; `npm.cmd test` is the receipt's `command`. No run was superseded:
each step appears once, and `out/phase10-axisymmetric-v5/` holds no `superseded/` folder.

**At most four V5 processes ran at once**, as item 9 registers (run blocks; `driver.log`). Check
11's three reruns ran from 21:42:28Z until 21:45:04Z (V1–V3), 21:47:36Z (V1b) and 21:48:12Z (V4),
by their last rows' `run.finishedAt` in the rerun records in `out/`; the driver logged the three
exits at 21:48:13Z. The four oracle processes started at 21:48:13Z; `d` ended at 21:55:30Z, `b` at
22:01:19Z and `c` at 22:03:27Z, when `solver-axi` processes `a`, `b` and `c` started beside oracle
`a`. Oracle `a` ended at 22:09:17Z and `solver-axi` `d` started at 22:09:18Z; four ran until `d`
ended at 22:26:35Z, three until `b` ended at 22:28:28Z and two until `a` ended at 22:29:32Z, and
`c` ended at 22:32:23Z. The driver also counted four `node.exe` processes on the host before the
first step and after the table, when no V5 process was running. Four `node.exe` processes created
2026-11-24 to 11-26 were still running when this page was revised (their creation times on the
host), so they ran at both counts and match the four counted. WP3's evidence runs, in the recorded
detached worktree, ran none of their steps from 21:41:21Z, when its stage 3 ended, to 22:55:41Z,
when its stage 4 began (its `stage3.log` and `stage4.log`, committed with WP3's results in
`evidence/phase10-oracle-modes-v1/logs/`), so no WP3 run overlapped these rows; (ii)'s timing runs
ended at 21:37:44Z. Nothing records how busy any other process was. Wall times are the run blocks'; peak
resident memory is Node's `maxRSS` at the row's end, the process's peak so far:

| Process | Rows and wall times (s) | Peak resident memory (KiB) |
|---|---|---|
| oracle `a` | `v5s-c7` 1264.41 | 136,332 |
| oracle `b` | `v5o-c7` 786.39 | 116,308 |
| oracle `c` | `v5o-c6` 584.50, then `v5o-a6` 329.60 | 114,628, then 125,104 |
| oracle `d` | `v5o-a7` 436.86 | 113,964 |
| `solver-axi` `a` | `v5a-0p04375-c7-basal` 807.55, `-a7-basal` 381.90, `-a6-basal` 375.02 | 223,976, 239,036, 248,392 |
| `solver-axi` `b` | `v5a-0p04375-c7-prism` 811.48, `-a7-prism` 344.99, `-a6-prism` 343.80 | 227,468, 230,324, 230,324 |
| `solver-axi` `c` | `v5a-0p04375-c6-basal` 886.26, `-prism` 848.88 | 247,516, 247,784 |
| `solver-axi` `d` | `v5k-0p04375-c7` 605.08; `v5c` 0.80 and 0.78 (0.35 µm), 5.69 and 5.77 (0.175 µm); then `v5a`, basal and prism, at 0.35 µm: `c7` 0.73, 0.80; `c6` 0.80, 0.89; `a7` 0.54, 0.46; `a6` 0.49, 0.49; at 0.175 µm: `c7` 5.81, 5.78; `c6` 6.80, 6.29; `a7` 3.33, 2.91; `a6` 3.41, 3.16; at 0.0875 µm: `c7` 58.21, 58.71; `c6` 65.86, 66.22; `a7` 31.79, 28.86; `a6` 34.53, 30.43 | 235,624; 235,976 on the next three; 240,488 from `v5c-0p175-c7-prism` on |

Item 8 estimated about 2.5 to 2.6 core-hours before control (b), budgeted at 30 min; the 42 rows
took 9237.1 s, 2.566 core-hours, control (b) 605.08 s of it, and `v5s-c7` 1264.41 s against the
estimated 1,300 to 1,540 s. These are this host's times beside the processes above; they do not
transfer (Rule 11).

The events files of the 42 rows (90,236,458 bytes) and the field files of the 37 `solver-axi` rows
(77,121,376 bytes), summed from the row records, which hold each file's sha256 and bytes, stay in
the ignored `out/phase10-axisymmetric-v5/oracle/` and `rows/`. The case C `solver-axi` events files
at 0.04375 µm are 9,050,373 and 8,992,053 bytes, against item 1's estimate of about 1.9 MB. The
files are a full event collection under decision 0061, kept with the probe runs' files in
`out/phase10-axisymmetric-v5/probe-runs/` until the worktree's NAS closeout (Rules 15 and 16).
Until then `table --set v5` cannot be rerun from the committed evidence alone; `table.json` records
each consumed file's sha256 (`consumed`).

## Limits

- **One case marked:** one seed (19 sites, `rngSeed` 1, `noiseEpsilon` 0), one domain (N48
  `hexPrism`, `monopole-matched`) and one condition, -8 C, 101325 Pa, `sigma_inf` 0.01, 1000 to 4000
  sites. Case A is reported only; there no uniform arm stands for both facet classes.
- **N48 at 0.35 µm.** Decision 0063 forecloses finer oracle cells in this window, and V5 has no N64
  row; N64's growth over case A's interval was 0.9977 of N48's at -6 C only (`probe/domain.log`).
  The domain at -8 C is unmeasured. The two far fields share a kind, a monopole closure, not an
  extent: the oracle's maintained shell is its domain's outer layer, 23 cells (8.05 µm) from the
  centre in z and along the lattice axes (`lk-solver.ts`, N48 centred at cell 24), and
  `solver-axi`'s outer faces lie at 485.5 to 678.5 µm (`grid.extentRM` in the row records).
- **Fill-CFL 0.1.** The oracle runs its default stepping; halving it raised `G` by 2.888% from an
  equal start, and the stepping error at 0.1 is not measured.
- **The kinetic-rule difference.** The `uniform-facet` arm is not the oracle's v7 classification:
  rough pixels, 26.74% of the marked interval's demand, and `[10]` pixels have no counterpart, so
  the ratio is not the oracle's discretization error alone.
- **The mark's reach.** On the sphere split, with growth scaling as `1/(1 + s e)` for a relative
  error `e` in the kinetic resistance and a kinetic share `s` of 0.30 to 0.34, the marked rows leave
  the mark only for `e` beyond about -20% to -26% or +38% to +46% (item 5, Scope;
  `challenge/numerics/arith.log`). A met does not show that the two kinetics agree within 10%.
- **`solver-axi`'s grid error.** Orders of 0.565 to 0.920 establish none; the remaining error
  exceeds the last increment while the order stays below one. At the marked rows' last ratios a
  geometric tail would leave about a fifth of the 0.35 µm error at 0.04375 µm, and an order of 0.3
  about 44% (Result); neither is measured.
- **Start and shape.** `solver-axi` starts from a cylinder of the oracle's mass and aspect at `t1`,
  not the hexagonal prism or its partial fill; the shape factor is geometric only, and the centre
  start moved the ratio by +1.18 and -1.75 points.
- **Readings after the probe.** The step's reading, the marked case, the compactness bound and the
  denominator are the agent's, chosen after the probe had read both grids and both marked rows.
  Bitwise statements hold for this float64 Node/V8 build only.

## Verification

Exact `npm.cmd test` at `2ea9558`, run in the task worktree on the same clean tree after the table,
passed ([receipt](verification.json), [log](npm-test-2ea9558.log), sha256
`7890d88cfc8b2ae9921eef4bbbfcdf55614c6316da6096dbba89ce69160cca1e`, 163,339 bytes): Rule 7 lint
(4,357 files clean), both typechecks, and 284 of 284 test files with 3,736 tests, 23 skipped, from
22:32:43Z to 22:55:25Z, exit 0, with the tree clean before and after and HEAD unchanged. The ten
`solver-axi` files passed, among them `crosscheck.test.ts` (32 tests), `harness.test.ts` (63),
`negative-controls.test.ts` (17), which runs control (c), and `import-boundary.test.ts` (1), check
9. Before the rows the focused `solver-axi` suite passed there with the same control (c) values
(10 files, 183 tests; [log](logs/vitest-solver-axi.log)), item 9's first step. The receipt is not a
scientific gate result. This page and the review record were written after the exact run and
change no code.

## Review

One non-author review on Claude Sonnet 5.5, item 9's, found no blocker ([`review.md`](review.md)).
The author is Claude Opus 5.5; a Claude Sonnet 5.5 instance was also the protocol's rules-and-facts
challenger, so the review shares a model with that earlier read, not with the author. It saw the
protocol, the harness and solver code at `4cd936c` (which adds only evidence files to `2ea9558`),
the row records, `table.json`, the events and field files in `out/` (read by sha256), the logs, the
receipt and a draft of this page; not the author's session conversation or uncommitted build
notes, and the probe, challenge and drafter folders only for the numbers the page cites. With its
own scripts, from the published bytes, it recomputed the four oracle intervals with `G`, `D`, `P`,
box fill, compactness and class shares; O1, O2 and the layer and contact limits on all five oracle
rows; all 37 `solver-axi` ratios from the field files (worst relative difference 4.4e-16), the 33
top-up starts and the grids; the verdict in float64, the literal and v6 rows, control (b) and F46
to F50; `v5s-c7`'s stop, equal start, `x_G`, `x_D` and 13 ratios; item 6's 781 oracle records and
30 `solver-axi` agreements; and check 11's 66 field digests and V4's 18. It reran `table --set v5`
into scratch, byte-identical but for `commit` and `clean`, and four mutated copies, each refused or
unmet, and it reran control (c) alone, with the values of the log's line 613. Every number that
decides V5 or a forecast agreed.

Its five should-fix findings are applied: S1, the case A arms bracket the oracle from 0.175 µm on
`a7` and at 0.35 µm only on `a6`; S2, the table names control (c) and reads no receipt; S3, the
table recomputes its own numbers, not the page's arithmetic, though the wall-time sum the review
listed is a table output (F50's detail); S4, the build notes' labels H1 and H2 give way to the
committed comments; S5, the first reason's "most of the grid error is gone" is stated as
geometric-tail arithmetic under a named assumption. Notes N1, N2, N3, N4 and N6 are applied after
checking them against the records: the far fields are matched in kind, not extent, with the
oracle's shell at 8.05 µm, one cell inside the 8.4 µm the review gave; F47's statement is a
re-reading; the last ratio is 0.5895; check 11's end times are the rerun records' `run.finishedAt`,
not file times; and `G` includes the hole-fill deficit. N5 is closed: the four Node processes
counted match four long-resident ones, and WP3's stage logs show that no WP3 run overlapped the
rows (the author's check of those logs). N7, pinning this page and the review in `evidence/MANIFEST.json`, is a step of their
commit. N8, a rerun of the table from retained evidence, ran on 2026-12-06, after the run folder's
NAS preservation ([`n8/`](n8/receipt.json)): read from the catalogue CLI's verified restore of
`phase10-axisymmetric-runs@2026-12-01`, the table equals this one in every field but its commit and
the 84 `source` paths, which name the restore, and its console output equals `logs/table.log`.
Rechecking the arms for S1 found one statement the review did not flag, now
corrected: the case C arms differ by under 0.9 points on `c7` only, by 0.92 to 1.02 on `c6`.

It did not rerun a row or the exact suite, recompute the operator, the Newton solves or checks 2
and 3 with code of its own, or check the oracle's physics, the choice of the mark, M1's constants,
whether `uniform-facet` stands in well at -8 C, the probe, challenge and drafter folders beyond the
cited lines, the committed V1–V3, V1b and V4 records themselves, the suite files beyond their
counts, any WP3 run, the detached worktree, the NAS or hostile-actor cases (ADR 0042). Whether the
agent's "matched cross-check" reading is right is the maker's call. With no blocker, no second
review follows (Rule 14B).

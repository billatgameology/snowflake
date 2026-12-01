# V5 probe audit (scratch, not evidence)

Author: a Claude Opus 5.5 subagent of the main session, 2026-12-01, task "probe audit". Read-only
for the repository: nothing under the worktree was edited, created, deleted, staged or run; no
`npm test`, no vitest. Solver code was read from the probe's own snapshot `v5-probe/src-1fa4b6b`
(the code that produced the runs), not from the live worktree.

Every number below was recomputed from the probe's raw files (`runs/<label>/events.jsonl`,
`spec.json`, `cmp/*.json`) by this audit's own scripts, not copied from `summary.txt`. Paths are
relative to `C:\Users\biao3\AppData\Local\Temp\claude\b9bb4fea776bc6e1\ec92fa2b-049f-4a62-925c-c3d0369768ff\scratchpad\`
unless absolute. Audit scripts and their outputs are in `v5-protocol\probe-audit\`:

| Script | Output | What |
|---|---|---|
| `audit-oracle.mts` | `oracle-audit.log`, `oracle-audit.json` | (a): intervals, ledgers, shapes, walls; cross-check of every `cmp` oracle field |
| `audit-cmp.mts` | `cmp-audit.log`, `cmp-audit.json` | (b), (c), (e): ratios recomputed, missing rows, start rule and grid recomputed |
| `oraclecmp.mts` (probe's, rerun) | `oraclecmp-rerun.log` | (d): the probe's script rerun unchanged |
| `audit-stepping.mts` | `stepping-audit.log` | (d): independent re-implementation of the reading rule, unrounded |
| probe's `compare.mts` (rerun at 0.35 and 0.175 um only) | `rerun\*.json`, `rerun\rerun.log`, `rerun-compare.log` | determinism check of the probe's solver-axi rows |
| `audit-regime.mts` | `regime-audit.log` | (f): sphere-balance arithmetic (no solver-axi run) |
| `tables.mts` | `tables.md` | the tables below, generated from the two JSON files |

Node v24.13.1 for every run. At most one audit process ran at a time; the longest took 75 s.

## Disagreements and gaps (read first)

Every value the brief copies from `summary.txt` and that this audit recomputed agrees with the raw
files to the digits quoted, except as listed here (all oracle fields in all 26 `cmp` files of the
four intervals equal this audit's recomputation exactly; all 52 solver-axi ratios equal `dmAxiM3 /
dmOracle` exactly). The disagreements are in wording, provenance, range and coverage:

1. **Kinetic share for case C (brief item 9(b); summary section 1).** "0.34 to 0.38, regime.log"
   are `regime.log`'s rows for spheres of 1.5 and 2 um at -8 C, `sigma_inf` 0.01 (basal 0.373 and
   0.344, prism 0.378 and 0.348). Case C's oracle volume is a sphere of 2.0708 um at t1 and 3.2864 um
   at t2; the same balance there gives basal 0.3402 to 0.2994 and prism 0.3449 to 0.3038
   (`probe-audit\regime-audit.log`). Suggest "about 0.30 to 0.34".
2. **Stepping, direction and condition (brief "What the probe found").** "The oracle's geometric
   reading at fill-CFL 0.1 sits 2.75-3.51% below its cfl 0.05 reading" inverts the measured
   quantity. Measured: cfl 0.05 growth over cfl 0.1 growth = +2.750841% (p1 against p3 over case C's
   time window 5.714469 to 14.148308 s, at -6 C) and +3.514719% (case A's interval). Read the other
   way, cfl 0.1 is 2.6772% and 3.3954% below. Both are growth over an interval, at -6 C only; the
   +2.75% row is the -6 C runs over case C's times, not a run at case C's condition (Rule 11).
3. **solver-axi cost at 0.04375 um (brief item 10).** "6-8 min per arm for case A and 14-19 min for
   case C": the 8 and 19 min ends are the top-terrace arm (457.2 s, `cmp/p1-500-2000-D.json`; 1140.5 s,
   `cmp/e2-1000-4000-F-top-terrace.json`), which V5 excludes. The uniform arms: case A 381.2 s
   (basal) and 345.0 s (prism), with the centre start, not the topup start; case C 846.3 s and
   840.9 s, topup. So 5.8-6.4 min and 14.0-14.1 min.
4. **cfl 0.05 row cost (brief item 10).** "about 1.5 times its cfl 0.1 row": p3 over p1 wall at
   -6 C is 1.378, 1.446, 1.482, 1.617 at equal mass 500, 1000, 2000, 4000 sites, and 1.429, 1.520,
   1.698 at equal time 2.986, 7.587, 14.148 s (first record at or after the time). The held-out row
   stops at a time (case C v7's t2 = 14.148 s), where the -6 C ratio is 1.70: from e2's 877.0 s,
   about 1,210 to 1,490 s.
5. **A held-out pair the brief does not list.** Case A v7 at 0.04375 um with the topup start (both
   arms) was never run. The probe ran only the centre start there (`cmp/p1-500-2000-D.json`, start
   +0.0163%, ratios 1.139588 / 0.930629). Item 7 has no probe value for these two rows and item 8
   no forecast. Extrapolating the topup increments (basal 7.036, 4.755 points, ratio 0.676; prism
   6.066, 3.923, ratio 0.647) gives about 1.140 basal and 0.931 prism (arithmetic only).
6. **Two "c/a_c" in the probe.** The ranges in the brief (0.54-0.79, 0.82-1.18) are `oracle.mts`'s
   `shapeBefore.cOverCirc` (section (a)). `compare.mts` line 87/100 prints another "c/a_c" at t1, from
   the central layer's actual cell count (the equal-area hexagon of n cells): 0.5511 against 0.5379 at
   e2's t1, 0.6575 against 0.6355 at p2's t1 (equal where the central layer is full, p1 and p5). The
   brief's words "the WP1 equal-area circumradius of the central layer" fit both; the protocol should
   give the formula.
7. **"The uniform arms bracket the oracle" at -6 C (brief "What the probe found").** Not at 0.35 um:
   there basal reads 0.990012 (topup) and 0.971883 (centre), both below 1 with prism (0.805992,
   0.789175). They bracket from 0.175 um (basal 1.060374, prism 0.866648, topup).
8. **Shape factor provenance (brief item 6).** `shapefactor.log` gives only the two factors
   (capacitance, hexagon over eqarea cylinder, 1.0092 to 1.0104 for c/a_c 0.5 to 1.5; surface area
   1.0262 to 1.0384). "+1.5% to +2%" is `summary.txt` section 3's combination with kinetic shares of
   20-38%; cite that section.
9. **Observed orders (brief item 6, "about 0.6 to 0.8").** Case C v7: 0.722 and 0.763 (basal),
   0.724 and 0.764 (prism). Case A v7: 0.565, 0.586 (basal) and 0.629, 0.664 (prism), its 0.04375 um
   point being the centre start. The v6 rows, one pair each: 0.820/0.823 (case C), 0.896/0.920
   (case A).
10. **Driver settings not in brief item 3.** `relaxMaxSweeps` 200,000 and `center` [24, 24, 24]
    (`domainCenter` of 48^3) are part of the probe's options (`runs/*/spec.json`). `divTol` 1e-7 must be
    passed explicitly: the solver default is 1e-6 (`src-1fa4b6b/solver-cpu/src/lk-solver.ts` line
    703); `cflFill` 0.1, `relaxTol` 1e-9 and `relaxMaxSweeps` 200,000 equal the defaults (lines
    689-691). e2 carried `--maxWall 900` and finished at 877.0 s, 23 s inside it.
11. **Ledger check 8 with an initial fill.** v5lib's imbalance (`v5lib.mts` line 774) divides by
    the floor cylinder's whole-cell half volume, and its start term includes the initial fill. With
    the item 11 seam the protocol should say that check 8's "start volume" includes the initial
    partial fill. Over the 52 rows, the largest |imbalance| is 2.2e-14.
12. **Reading rule needs a record at or after t2 (item 3, held-out row).** `oraclecmp.mts` reads only
    recorded update starts, so the cfl 0.05 row must record an update starting at or after case C
    v7's t2 (14.148307646109096 s). "Run to t2" should be "stop at the start of the first update whose
    start time is at or after t2, after recording it".

## (a) The four oracle intervals, from `runs\<label>\events.jsonl`

Rule (as `compare.mts` lines 47-48 and 57-60): t1, t2 are the `tBefore` of the first record, in
record order, with `massBeforeSites >= threshold`. `massBeforeSites` = `attachedBefore +
partialBefore` at the start of the update, after its relaxation, before `advanceSurface`
(`oracle.mts` lines 205-207). Mass in um3 = sites x (sqrt(3)/2) dx^3, dx 0.35 um (3.71308391872578e-20
m3 per site, both `compare.mts`'s and the driver's arithmetic). Kinetic demand at the start of update k =
seed (19) + `fillLedger` + `clipped` of record k-1; over [t1, t2) it equals the sum of
`demandRateSitesPerS` x `dt` to 3.0e-14 to 6.5e-14 relative. Placed fill, clipped excess and hole-fill
deficit are the differences of `fillLedger`, `clipped`, `holeDeficit` between records tick1-1 and
tick2-1; hole fills are the sum of `holeFillCount` over ticks tick1 to tick2-1; updates = tick2 -
tick1.

Table A1. Interval, mass and geometric growth.

| Row | Run | tick1 / tick2 | t1 (s) | t2 (s) | t2 - t1 (s) | mass at t1 (sites) | mass at t2 (sites) | geometric growth (sites) | geometric growth (um3) |
|---|---|---|---|---|---|---|---|---|---|
| case C v7 | `runs/e2-v7-m8-s10-n48/events.jsonl` | 123 / 259 | 5.714469007113987 | 14.148307646109096 | 8.433838638995109 | 1001.7631551330708 | 4004.0720927041934 | 3002.3089375711224 | 111.47825035142019 |
| case C v6 | `runs/p5-v6-m8-s10-n48/events.jsonl` | 108 / 224 | 7.365037011564347 | 16.842797506370793 | 9.477760494806446 | 1000.755896542897 | 4014.215431194841 | 3013.459534651944 | 111.89228137847007 |
| case A v7 | `runs/p1-v7-m6-s906-n48/events.jsonl` | 71 / 157 | 2.986444077552193 | 7.586916194700555 | 4.600472117148362 | 507.78093861356933 | 2010.228001125055 | 1502.4470625114857 | 55.78712026548183 |
| case A v6 | `runs/p2-v6-m6-s906-n48/events.jsonl` | 66 / 141 | 4.189273994944414 | 9.70180061500935 | 5.5125266200649365 | 501.6905741618383 | 2020.8111518550434 | 1519.1205776932052 | 56.40622187638057 |

The records before t1 and t2 are below the thresholds (e2: 988.573 and 3976.531; p5: 983.734 and
3980.601; p1: 495.737 and 1987.635; p2: 489.685 and 1993.802 sites).

Table A2. Ledger over [t1, t2).

| Row | demand integral (sites) | demand (um3) | placed fill (sites) | placed (um3) | clipped excess (sites) | hole-fill deficit (sites) / hole fills | geometric / demand | geometric / placed | updates (with attachment) | sweeps; relaxation s |
|---|---|---|---|---|---|---|---|---|---|---|
| case C v7 | 3103.734010549134 | 115.2442484257226 | 2995.3899677497766 | 111.22134319564229 | 108.344042799358 | 6.91896982115147 / 78 | 0.967322 | 1.002310 | 136 (91) | 233869; 491.7 |
| case C v6 | 3116.0456287054762 | 115.70138913962067 | 3012.1426198564727 | 111.84338322697609 | 103.90300884900319 | 1.316914795324325 / 18 | 0.967078 | 1.000437 | 116 (72) | 200402; 313.2 |
| case A v7 | 1551.7465914941736 | 57.61765314814559 | 1493.2536270155786 | 55.44576029050489 | 58.49296447859518 | 9.193435495851642 / 52 | 0.968230 | 1.006157 | 86 (53) | 168398; 251.1 |
| case A v6 | 1571.1178644846989 | 58.336924770409254 | 1518.300552793537 | 56.37577366370145 | 52.81731169116172 | 0.8200248996204578 / 12 | 0.966904 | 1.000540 | 75 (49) | 154653; 223.2 |

Geometric growth minus (placed + hole deficit): 1.9e-10, 1.5e-10, 5.5e-11, 4.8e-11 sites.

Table A3. Shape at t1 and t2 and c/a_c over the interval.

| Row | t1: layers, r, central cells, attached + partial | t2: layers, r, central cells, attached + partial | c/a_c at t1; at t2 | c/a_c min (tick); max (tick), ticks t1..t2 | c/a_p min; max |
|---|---|---|---|---|---|
| case C v7 | 7, 6, 121 of 127, 823 + 178.7632 | 15, 9, 271 of 271, 3535 + 469.0721 | 0.537931; 0.789109 | 0.537931 (123); 0.789109 (259) | 0.6211; 0.9112 |
| case C v6 | 9, 6, 127 of 127, 841 + 159.7559 | 13, 9, 271 of 271, 3415 + 599.2154 | 0.691626; 0.683895 | 0.599556 (118); 0.764265 (189) | 0.6923; 0.8825 |
| case A v7 | 9, 4, 61 of 61, 391 + 116.7809 | 15, 6, 127 of 127, 1733 + 277.2280 | 0.997949; 1.152710 | 0.817057 (79); 1.180194 (115) | 0.9435; 1.3628 |
| case A v6 | 7, 5, 85 of 91, 413 + 88.6906 | 15, 7, 169 of 169, 1793 + 227.8112 | 0.635489; 0.999260 | 0.635489 (66); 0.999260 (140) | 0.7338; 1.1538 |

Central-layer extent, as the WP1 equal-area circumradius sqrt(r^2 + r + 1/3) x dx, and half-length
layers x dx / 2: case C v7 2.27724 / 1.2250 um at t1 and 3.32653 / 2.6250 um at t2; case C v6
2.27724 / 1.5750 and 3.32653 / 2.2750; case A v7 1.57824 / 1.5750 and 2.27724 / 2.6250; case A v6
1.92765 / 1.2250 and 2.62694 / 2.6250. Excluding t2's record, case C v7's maximum is 0.764265.

Where c/a_c is computed: `v5-probe\oracle.mts`, `shape()` lines 98-150, from the probe's own list of
attached sites before each update. `zLayers` = kMax - kMin + 1 over all attached sites; `rCentral` =
the largest `core.hexDistance(i - ic, j - jc)` among attached sites in layer k = kc = 24 (the
`domainCenter` layer, the seed's); `circ = sqrt(r^2 + r + 1/3)` (line 124); `cOverCirc =
(zLayers / 2) / circ` (line 144); written per update as `shapeBefore.cOverCirc` (line 234). It treats
a partly filled outer ring as full. This audit recomputed it from `zLayers` and `rCentral` at every
record of the four intervals: identical (difference 0). `c/a_p` = `cOverApothem`, the same over the
apothem (x 2/sqrt(3)).

Checks on the whole records (each run, all records; `oracle-audit.log`): ticks consecutive from 1;
`tBefore(k+1) == tBefore(k) + dt(k)` exactly; mass non-decreasing; ledger identity attached +
partial = 19 + `fillLedger` + `holeDeficit` (previous record) within 8.1e-14 (e2), 6.4e-14 (p5),
1.5e-13 (p1), 7.3e-14 (p2) relative; per update, the increment of `fillLedger + clipped` equals
`demandRateSitesPerS x dt` within 2.9e-12, 3.2e-12, 6.2e-12, 3.3e-12 relative. To t2: largest
divergence 9.999983e-8, 9.999614e-8, 9.999549e-8, 9.999173e-8 (the solver's test is `divergence <
divTol` = 1e-7, `lk-solver.ts` line 2279); largest residual 1.01e-10, 9.5e-11, 6.0e-11, 6.2e-11;
no contact; at most 15, 13, 15, 15 layers; no record without a shape. Every oracle field (tick1,
tick2, t1, t2, m1, m2, dmOracle, dmDemand, clip12, hole12) in the 26 `cmp/<case>-*.json` files of
these intervals equals this audit's value exactly.

## (b) solver-axi ratios, from `cmp\*.json` (rule eqarea, uniform arms)

Ratio = `dmAxiM3` / oracle growth (Table A1); "demand" and "placed" use Table A2's denominators
(the probe never computed the placed-fill ratio; this audit adds it). Start error = `vStartM3` / m1
- 1. This audit's ratio equals the JSON's `ratioDm` exactly on all 52 rows. Every row: status
`reached`, at most 6 Newton steps, no non-positive cell, outer measure at most 9.99e-12, balance at
most 3.4e-10, |ledger imbalance| at most 2.2e-14 of the start, no core hit. The 32 rows at 0.35 and
0.175 um were rerun with the probe's `compare.mts` (`rerun\rerun.log`): dm, start, solves, events and
readouts bit-identical to the probe's files (`rerun-compare.log`).

Table B1. case C v7 (e2, 1000 to 4000 sites)

| h (um) | fill | start error | basal / prism over geometric | basal / prism over demand | basal / prism over placed | probe file |
|---|---|---|---|---|---|---|
| 0.35 | topup | 0 (exact) | 0.912053 / 0.904206 | 0.882248 / 0.874658 | 0.914160 / 0.906295 | `cmp/e2-1000-4000-C.json` |
| 0.35 | centre | 4.2910% | 0.923821 / 0.915691 | 0.893632 / 0.885768 | 0.925955 / 0.917806 | `cmp/e2-1000-4000-A.json` |
| 0.175 | topup | 0 (exact) | 0.969166 / 0.960894 | 0.937496 / 0.929493 | 0.971405 / 0.963113 | `cmp/e2-1000-4000-C.json` |
| 0.175 | centre | -8.7454% | 0.951654 / 0.943485 | 0.920555 / 0.912654 | 0.953852 / 0.945665 | `cmp/e2-1000-4000-A.json` |
| 0.0875 | topup | 0 (exact) | 1.003784 / 0.995218 | 0.970981 / 0.962696 | 1.006102 / 0.997517 | `cmp/e2-1000-4000-E.json` |
| 0.0875 | centre | -2.2272% | 0.999390 / 0.990847 | 0.966732 / 0.958468 | 1.001699 / 0.993136 | `cmp/e2-1000-4000-A.json` |
| 0.04375 | topup | 0 (exact) | 1.024189 / 1.015429 | 0.990720 / 0.982247 | 1.026555 / 1.017775 | `cmp/e2-1000-4000-F-uniform-basal.json`, `cmp/e2-1000-4000-F-uniform-prism.json` |
| 0.04375 | centre | not run | | | | none |

Table B2. case C v6 (p5, 1000 to 4000 sites)

| h (um) | fill | start error | basal / prism over geometric | basal / prism over demand | basal / prism over placed | probe file |
|---|---|---|---|---|---|---|
| 0.35 | topup | 0 (exact) | 1.035878 / 1.026633 | 1.001775 / 0.992834 | 1.036331 / 1.027082 | `cmp/p5-1000-4000-C.json` |
| 0.35 | centre | 4.3959% | 1.066235 / 1.056971 | 1.031133 / 1.022173 | 1.066702 / 1.057433 | `cmp/p5-1000-4000-A.json` |
| 0.175 | topup | 0 (exact) | 1.108671 / 1.099046 | 1.072172 / 1.062863 | 1.109156 / 1.099527 | `cmp/p5-1000-4000-C.json` |
| 0.175 | centre | -1.3132% | 1.109770 / 1.100089 | 1.073234 / 1.063872 | 1.110255 / 1.100570 | `cmp/p5-1000-4000-A.json` |
| 0.0875 | topup | 0 (exact) | 1.149899 / 1.139969 | 1.112043 / 1.102439 | 1.150402 / 1.140467 | `cmp/p5-1000-4000-E.json` |
| 0.0875 | centre | 1.8699% | 1.158261 / 1.148275 | 1.120129 / 1.110472 | 1.158768 / 1.148777 | `cmp/p5-1000-4000-A.json` |
| 0.04375 | topup | not run (held out) | | | | none |
| 0.04375 | centre | not run | | | | none |

Table B3. case A v7 (p1, 500 to 2000 sites)

| h (um) | fill | start error | basal / prism over geometric | basal / prism over demand | basal / prism over placed | probe file |
|---|---|---|---|---|---|---|
| 0.35 | topup | 0 (exact) | 0.990012 / 0.805992 | 0.958559 / 0.780385 | 0.996107 / 0.810954 | `cmp/p1-500-2000-C.json` |
| 0.35 | centre | -8.5565% | 0.971883 / 0.789175 | 0.941006 / 0.764103 | 0.977867 / 0.794034 | `cmp/p1-500-2000-A.json` |
| 0.175 | topup | 0 (exact) | 1.060374 / 0.866648 | 1.026686 / 0.839114 | 1.066903 / 0.871983 | `cmp/p1-500-2000-C.json` |
| 0.175 | centre | 2.8739% | 1.078248 / 0.879451 | 1.043992 / 0.851511 | 1.084886 / 0.884866 | `cmp/p1-500-2000-A.json` |
| 0.0875 | topup | 0 (exact) | 1.107921 / 0.905873 | 1.072722 / 0.877093 | 1.114742 / 0.911450 | `cmp/p1-500-2000-E.json` |
| 0.0875 | centre | 2.8739% | 1.120442 / 0.916047 | 1.084845 / 0.886943 | 1.127340 / 0.921686 | `cmp/p1-500-2000-A.json` |
| 0.04375 | topup | not run (held out) | | | | none |
| 0.04375 | centre | 0.0163% | 1.139588 / 0.930629 | 1.103383 / 0.901062 | 1.146604 / 0.936358 | `cmp/p1-500-2000-D.json` |

Table B4. case A v6 (p2, 500 to 2000 sites)

| h (um) | fill | start error | basal / prism over geometric | basal / prism over demand | basal / prism over placed | probe file |
|---|---|---|---|---|---|---|
| 0.35 | topup | 0 (exact) | 1.210598 / 0.979883 | 1.170533 / 0.947453 | 1.211252 / 0.980412 | `cmp/p2-500-2000-C.json` |
| 0.35 | centre | 8.4612% | 1.261146 / 1.027364 | 1.219408 / 0.993362 | 1.261827 / 1.027919 | `cmp/p2-500-2000-A.json` |
| 0.175 | topup | 0 (exact) | 1.314970 / 1.069581 | 1.271450 / 1.034182 | 1.315680 / 1.070158 | `cmp/p2-500-2000-C.json` |
| 0.175 | centre | 2.4959% | 1.327333 / 1.079666 | 1.283404 / 1.043934 | 1.328050 / 1.080249 | `cmp/p2-500-2000-A.json` |
| 0.0875 | topup | 0 (exact) | 1.371050 / 1.116981 | 1.325674 / 1.080013 | 1.371790 / 1.117584 | `cmp/p2-500-2000-E.json` |
| 0.0875 | centre | -4.8253% | 1.359807 / 1.106293 | 1.314803 / 1.069679 | 1.360541 / 1.106890 | `cmp/p2-500-2000-A.json` |
| 0.04375 | topup | not run (held out) | | | | none |
| 0.04375 | centre | not run | | | | none |

"0 (exact)": `vStartM3 / m1 - 1` is exactly 0 in double on all 26 topup rows.

Never run by the probe (the held-out rows):

| Row | Why it matters |
|---|---|
| case C v6, 0.04375 um, topup, basal and prism | roster rows (item 5); forecast in item 8 |
| case A v7, 0.04375 um, topup, basal and prism | roster rows; **no forecast in item 8 and no probe value for item 7** (disagreement 5) |
| case A v6, 0.04375 um, topup, basal and prism | roster rows; forecast in item 8 |
| centre start at 0.04375 um: case C v7, case C v6, case A v6 (both arms) | not in the roster (control (a) is at 0.35 and 0.175 um) |
| oracle, case C v7 at `cflFill` 0.05 | held out (item 3); the only cfl 0.05 run is p3, at -6 C |
| constant arm at `alphaHK` 1, any grid | control (b); v5lib has no constant arm (section (f)) |

Grid error and order (topup unless marked): case C v7 increments 5.711, 3.462, 2.041 points (basal)
and 5.669, 3.432, 2.021 (prism); 0.0875 to 0.04375 um difference 2.0405 and 2.0211 points. Oracle
error estimate `1/ratio - 1` at 0.04375 um: -2.3618% (basal), -1.5195% (prism). Held-out v6 rows by
the same arithmetic (last increment times the last increment ratio): case C basal 1.1732, prism
1.1631; case A basal 1.4012, prism 1.1420; inside the brief's ranges (arithmetic, not a forecast).

For the brief's cfl 0.05 forecast clauses, with x the cfl 0.05 row's geometric growth over the cfl
0.1 row's minus one: both arms below 0.90 at 0.35 um needs x > 1.3392% (basal; prism 0.4673%); both
inside 0.95 to 1.02 at 0.04375 um needs 0.4107% <= x <= 6.8873%. At x = 2.75%: 0.8876 / 0.8800 and
0.9968 / 0.9882.

## (c) Wall times

Table C1. Oracle, to the upper threshold (`wallS` from `events.jsonl`; seconds from just before the
`LKSolver` constructor).

| Row | end of the update before t2 | t2's relaxation done | record t2 written | updates and sweeps to t2 | whole run (`costs.log`) | clock (`cmd.txt`) |
|---|---|---|---|---|---|---|
| case C v7 (e2) | 873.0 | 877.0 | 877.0 | 259; 496,775 | 877 s, stop max-layers at t2's record | 06:35:45 to 06:50:23 |
| case C v6 (p5) | 583.0 | 586.2 | 586.2 | 224; 436,200 | 741 s, stop max-layers 17 | 06:50:55 to 07:03:15 |
| case A v7 (p1) | 425.1 | 427.5 | 427.5 | 157; 322,775 | 1056 s, domain contact | 06:40:24 to 06:58:00 |
| case A v6 (p2) | 390.5 | 393.3 | 393.3 | 141; 296,949 | 969 s, domain contact | 06:40:33 to 06:56:42 |

`progress.log` brackets agree (e2 ended at 877.0 s, tick 259; p5 567 s at tick 217 and 597 s at
228; p1 411 s at 151 and 443 s at 163; p2 379 s at 136 and 410 s at 147). Concurrency, from the
`cmd.txt` clock times: four probe processes at once for most of each run (e2 with t0, e1, e3, e4,
then p1, p2, p4; p1 and p2 with e2, p4, then p3, p5, p6; p5 with p1, p2 and p3, then p3, p6 and
comparison batches), five briefly during 06:41-06:48 (summary section 5), plus one process of another lane
(summary section 4; not verifiable from the probe's files). Whole-run sweep cost 1.76, 1.45, 1.79,
1.69 ms per sweep (`costs.log`).

cfl 0.05 row (case C, held out): p3 over p1 at -6 C, see disagreement 4; estimate from e2's 877.0 s
times 1.38 to 1.70: 1,209 to 1,489 s.

Table C2. solver-axi wall per row, seconds, basal / prism (`wallS` in the `cmp` JSON).

| Row | 0.35 topup | 0.35 centre | 0.175 topup | 0.175 centre | 0.0875 topup | 0.0875 centre | 0.04375 topup | 0.04375 centre |
|---|---|---|---|---|---|---|---|---|
| case C v7 | 0.7 / 0.6 | 0.7 / 0.6 | 6.0 / 6.1 | 5.9 / 5.6 | 62.3 / 62.1 | 58.8 / 57.4 | 846.3 / 840.9 | not run |
| case C v6 | 0.8 / 0.7 | 0.7 / 0.6 | 6.6 / 6.8 | 6.1 / 5.9 | 68.2 / 71.0 | 61.8 / 62.7 | not run | not run |
| case A v7 | 0.5 / 0.4 | 0.3 / 0.3 | 3.5 / 3.4 | 3.0 / 2.7 | 31.1 / 26.8 | 29.7 / 27.1 | not run | 381.2 / 345.0 |
| case A v6 | 0.4 / 0.4 | 0.4 / 0.3 | 3.4 / 3.0 | 3.4 / 3.0 | 30.8 / 27.2 | 32.7 / 30.3 | not run | not run |

Concurrency: case C 0.04375 um ran as three processes started together at 07:41:17 (with the N64
oracle run p6 until 07:42:00; `cmp/e2-1000-4000-F-*.cmd.log`); case A 0.04375 um ran its three arms
one after another in one process (07:03:52 to 07:23:36, total 1183.5 s; `cmp/p1-500-2000-D.log`)
beside p3, p6 and a comparison batch; the 0.0875 topup rows ran one after another in one process
beside p6 (`cmp/topup-0p0875.log`). The 0.04375 / 0.0875 wall ratio was 13.57 (case C v7, topup) and
12.78 (case A v7, centre).

Roster estimate for item 8's cost forecast (arithmetic on these walls, non-transferable): measured
topup rows 2,110.2 s plus control (a) 12.8 s; unrun 0.04375 um pairs about 1,780-1,890 s (case C
v6), 740-790 s (case A v7), 740-790 s (case A v6); constant row unknown. Oracle rows 2,284.0 s plus
the cfl 0.05 row 1,210-1,490 s. In all about 8,880 to 9,370 s, 2.5 to 2.6 core-hours, before the
constant row. Longest single row expected: the cfl 0.05 oracle row (about 25 min) or a case C v6
0.04375 um arm (about 15-16 min); none near an hour.

## (d) Stepping: `oraclecmp.mts` rerun and the reading rule

Rerun unchanged (`oraclecmp-rerun.log`): `node v5-probe\oraclecmp.mts runs\p1-v7-m6-s906-n48
runs\p3-v7-m6-s906-n48-c05 <t1> <t2>`, with the times as in `stepping.log` and at full precision:
both give the same printed values.

| Window | Times (s) | geometric growth cfl 0.1 / cfl 0.05 (sites) | demand cfl 0.1 / cfl 0.05 (sites) | cfl 0.05 over cfl 0.1, geometric | demand | summary |
|---|---|---|---|---|---|---|
| case A interval | 2.986444077552193 to 7.586916194700555 | 1502.4470625114857 / 1555.253852127793 | 1551.7465914941736 / 1572.3929080898668 | +3.514719% | +1.330521% | +3.51% / +1.33%: agree |
| case C's time window (runs at -6 C) | 5.714469007113987 to 14.148307646109096 | 3963.7965190992977 / 4072.8342651431776 | 4083.259649332443 / 4127.337110103279 | +2.750841% | +1.079467% | +2.75% / +1.08%: agree |

Unrounded values from `stepping-audit.log` (independent re-implementation); `oraclecmp.mts` prints
1.0351 / 1.0133 and 1.0275 / 1.0108. Geometric over demand: cfl 0.1 0.968230 and 0.970743; cfl 0.05
0.989100 and 0.986795.

The reading rule, exactly (`oraclecmp.mts` lines 9-35):
1. Keep the records that carry `shapeBefore`. For each recorded update k, in record order, form the
   point (t_k, G_k, D_k): t_k = `tBefore`, G_k = `massBeforeSites` (attached + partial at the start of
   update k), D_k = seed + `fillLedger` + `clipped` of the previous record (seed alone for the first).
   The end of the last update is not a point.
2. At time t take the first consecutive pair, in record order, with t_(k-1) <= t <= t_k; w = (t -
   t_(k-1)) / (t_k - t_(k-1)), or 0 if the two times are equal; the reading is v_(k-1) + w (v_k -
   v_(k-1)) for G and for D separately. If no pair brackets t (t after the last recorded start),
   there is no reading and no growth line.
3. Growth over [t1, t2] is reading(t2) - reading(t1) in each run; the comparison is run B's growth over
   run A's, geometric and demand separately. When the times are run A's own t1 and t2 (the case A
   interval here; the held-out case C row against e2), run A's readings are its record values (w = 1
   on the pair ending at that record; exact here, by Sterbenz, since consecutive values are within a
   factor 2) and only the cfl 0.05 run is interpolated (p3: w 0.9516 and 0.9868). Over case C's time
   window both -6 C runs were interpolated (p1: w 0.2251 and 0.1507; p3: 0.2752 and 0.9698).

## (e) Start rule and grid sizing, as `compare.mts` and `v5lib.mts` implement them

- **Shape at t1** (`compare.mts` lines 78-87): r1 = `shapeBefore.rCentral`; n = round(`centralFill` x
  (3 r1^2 + 3 r1 + 1)) (the central layer's attached count); c = `zLayers` x dx / 2; area = n
  (sqrt(3)/2) dx^2; R_eq = sqrt(area / pi).
- **Eqarea aspect and volume** (lines 110-112): k = c / R_eq; R = cbrt(m1 / (2 pi k)); half-length
  c_cyl = k R; so pi R^2 (2 c_cyl) = m1 (both halves).
- **Topup start** (`v5lib.mts` lines 449-452 and 489-504): the floor cylinder is nR = floor(R/h +
  1e-9) by nZ = floor(c_cyl/h + 1e-9) whole core cells, selected by `fillByCentre` with cell centres
  (i + 0.5, j + 0.5) < (nR, nZ) (`solver-axi/src/body.ts` lines 30-41). Its boundary cells are the
  empty cells with a filled face neighbour (`crystalFaceMask`; the axis and the mirror plane are not
  faces): the nR cells above its top and the nZ cells beside its side, not the corner. One fraction
  f0 = (m1/2 - V_floor,half) / V_boundary,half is put on every boundary cell, refused unless 0 <= f0 <
  1. In closed form, with ring volumes pi (2i + 1) h^3: V_floor,half = pi h^3 nR^2 nZ, V_boundary,half =
  pi h^3 (nR^2 + (2 nR + 1) nZ). This closed form reproduces the probe's f0 to 7.7e-15 on the 13
  (interval, h) pairs it ran with the topup start, and the start volume to 0 relative. f0 ranges
  0.265 to 0.994 on those pairs (0.993542 for case A v7 at 0.175 um, close to the refusal at 1); the
  unrun 0.04375 um pairs give 0.346 (case C v6), 0.695 (case A v7), 0.535 (case A v6): all feasible. To reproduce the probe's f0 bit for bit,
  sum the ring volumes as v5lib does (cell index order) rather than the closed form.
- **Centre start** (control (a)): cells with (i + 0.5) < R/h and (j + 0.5) < c_cyl/h, no fill.
- **Core** (`compare.mts` lines 106 and 117-121): g = cbrt(m2/m1); endR = 1.3 g R, endC = 1.3 g c_cyl;
  margin = max(4, ceil(max(endR, endC) / (2h))); core = (ceil(endR/h) + margin) by (ceil(endC/h) +
  margin) cells.
- **Outer extent and stretch** (line 122; `solver-axi/src/grid.ts`): R_out = Z_out = 200 g max(R,
  c_cyl) (200 times the unpadded end estimate, not the grown crystal's measured size); the fewest cells
  at ratio 1.1 (`AXI_STRETCH_RATIO`) that reach it, the ratio lowered by bisection so the last edge
  lands on it (lowered ratios 1.098066 to 1.099996 here); monopole on side and top (`v5lib.mts` line
  471); the axis and the mirror plane no-flux.
- **Growth** (`v5lib.mts` lines 615-764): exact event stepping (`completionsPerSolve` 1; complete
  every f >= 1 - 1e-12 with a rounding credit; reclassify; re-solve warm from the previous field);
  last step cut at t_end = t2 - t1 when the earliest completion is at or beyond the remaining time
  (`earliest >= remaining`, line 680): every boundary fill advances by its rate over the remaining
  time, held at 1 by `Math.min` without a count (V4's draft says "held at one and counted"). Newton
  outer test 1e-11 and balance 1e-9, at most 50 steps (`AXI_NEWTON_MAX_STEPS`). Uniform arms: core's
  M1 law of one facet on every boundary cell, the solver's window F unchanged.
- **Ratio** (`compare.mts` lines 173-182): dm_axi = `measureShape` volume at t_end (both halves,
  filled rings plus fill times ring volume) minus the start total (both halves, floor plus f0 fill);
  ratio = dm_axi / oracle geometric growth, unrounded.

Table E. Start and grid by h (recomputed; "probe printed" matches the `cmp` `.txt` lines wherever the
probe ran that h).

| Row | h (um) | R/h; c/h | topup floor cylinder | f0 (closed form) | f0 (probe) | centre cells; start error | core (margin) | grid nr x nz | lowered ratio r; z | R_out = Z_out (um) |
|---|---|---|---|---|---|---|---|---|---|---|
| case C v7 | 0.35 | 6.1077; 3.7014 | 6 x 3 | 0.401003246 | 0.401003246 | 6 x 4; 4.2910% | 20 x 15 (7) | 75 x 70 | 1.098169; 1.098233 | 678.506 |
| case C v7 | 0.175 | 12.2154; 7.4027 | 12 x 7 | 0.302827422 | 0.302827422 | 12 x 7; -8.7454% | 39 x 29 (13) | 101 x 91 | 1.098910; 1.098965 | 678.506 |
| case C v7 | 0.0875 | 24.4308; 14.8055 | 24 x 14 | 0.612373677 | 0.612373677 | 24 x 15; -2.2272% | 77 x 57 (26) | 146 x 126 | 1.099500; 1.099548 | 678.506 |
| case C v7 | 0.04375 | 48.8615; 29.6109 | 48 x 29 | 0.757968467 | 0.757968467 | 49 x 30; 1.8891% | 152 x 113 (51) | 228 x 190 | 1.099976; 1.098453 | 678.506 |
| case C v6 | 0.35 | 5.6605; 4.3050 | 5 x 4 | 0.549803054 | 0.549803054 | 6 x 4; 4.3959% | 18 x 15 (6) | 72 x 69 | 1.098658; 1.098700 | 629.567 |
| case C v6 | 0.175 | 11.3210; 8.6100 | 11 x 8 | 0.444233725 | 0.444233725 | 11 x 9; -1.3132% | 36 x 30 (12) | 97 x 91 | 1.099336; 1.099372 | 629.567 |
| case C v6 | 0.0875 | 22.6419; 17.2200 | 22 x 17 | 0.480328494 | 0.480328494 | 23 x 17; 1.8699% | 71 x 60 (24) | 139 x 128 | 1.099882; 1.099911 | 629.567 |
| case C v6 | 0.04375 | 45.2838; 34.4400 | 45 x 34 | 0.346443115 | not run | 45 x 34; -2.5111% | 141 x 119 (47) | 217 x 195 | 1.098729; 1.098755 | 629.567 |
| case A v7 | 0.35 | 3.9954; 4.3844 | 3 x 4 | 0.918610162 | 0.918610162 | 4 x 4; -8.5565% | 14 x 15 (5) | 65 x 66 | 1.099307; 1.099288 | 485.514 |
| case A v7 | 0.175 | 7.9907; 8.7689 | 7 x 8 | 0.993542059 | 0.993542059 | 8 x 9; 2.8739% | 27 x 29 (10) | 85 x 87 | 1.099920; 1.099903 | 485.514 |
| case A v7 | 0.0875 | 15.9815; 17.5377 | 15 x 17 | 0.870038383 | 0.870038383 | 16 x 18; 2.8739% | 52 x 56 (19) | 118 x 122 | 1.098537; 1.098523 | 485.514 |
| case A v7 | 0.04375 | 31.9629; 35.0755 | 31 x 35 | 0.694614944 | not run | 32 x 35; 0.0163% | 103 x 110 (37) | 176 x 183 | 1.099137; 1.099126 | 485.514 |
| case A v6 | 0.35 | 4.5731; 3.3065 | 4 x 3 | 0.491840175 | 0.491840175 | 5 x 3; 8.4612% | 15 x 12 (5) | 67 x 64 | 1.098066; 1.098121 | 509.332 |
| case A v6 | 0.175 | 9.1461; 6.6131 | 9 x 6 | 0.344579591 | 0.344579591 | 9 x 7; 2.4959% | 29 x 24 (10) | 88 x 83 | 1.098848; 1.098887 | 509.332 |
| case A v6 | 0.0875 | 18.2922; 13.2262 | 18 x 13 | 0.265272250 | 0.265272250 | 18 x 13; -4.8253% | 57 x 47 (19) | 123 x 113 | 1.099468; 1.099502 | 509.332 |
| case A v6 | 0.04375 | 36.5844; 26.4524 | 36 x 26 | 0.534863272 | not run | 37 x 26; 0.5357% | 114 x 93 (38) | 187 x 166 | 1.099964; 1.099996 | 509.332 |

Start cylinders: case C v7 c 1.225 um, R_eq 2.021395 um, k 0.606017, R 2.137691 um, c_cyl 1.295478
um, g 1.587007; case C v6 1.575, 2.070906, 0.760537, 1.981166, 1.506750, 1.588879; case A v7 1.575,
1.435236, 1.097380, 1.398378, 1.534553, 1.581939; case A v6 1.225, 1.694213, 0.723050, 1.600568,
1.157291, 1.591097 (`cmp-audit.log`).

## (f) Constant arm at `alphaHK` 1

Not run. `v5lib.mts` has no constant arm: its arms are `top-terrace`, `uniform-basal` and
`uniform-prism` (line 431; any other name throws, lines 547-548). Its `LAW_ONE` is only the
top-terrace arm's coefficient one on non-terrace cells. The snapshot's `growCrystal` has a
`constant` arm (`solver-axi/src/kinetics.ts` line 37) but grows to an end radius
(`endRadiusFactor`), with no end time and no initial partial fill, so control (b) needs V4's end
time and V5's item 11 seam. No arm was built.

An indication instead, arithmetic only, `regime.mts`'s balance s (1 + (R/X0) alphaHK(s)) = sigma_inf
on the oracle's volume-equivalent spheres (`regime-audit.log`):

| Row | sphere radius t1 / t2 (um) | kinetic share basal, prism (M1) | share at alphaHK 1 | sphere rate, alphaHK 1 over M1 (basal; prism) |
|---|---|---|---|---|
| case C v7 | 2.0708 / 3.2864 | 0.3402 to 0.2994; 0.3449 to 0.3038 | 0.0648 to 0.0418 | 1.4174 to 1.3675; 1.4276 to 1.3764 |
| case A v7 | 1.6511 / 2.6119 | 0.2180 to 0.1819; 0.3394 to 0.2962 | 0.0797 to 0.0519 | 1.1769 to 1.1589; 1.3931 to 1.3472 |

On spheres of case C's size a constant `alphaHK` 1 grows 1.37 to 1.43 times as fast as M1, so a
constant row against the oracle would read roughly 1.4 at the finest grid if solver-axi's grid
behaviour carried over: far outside the 10% mark. This is not a solver-axi number and is not a basis
for a forecast range.

## Files

Probe (read only): `v5-probe\summary.txt`, `oracle.mts`, `compare.mts`, `v5lib.mts`,
`oraclecmp.mts`, `runs\{e2-v7-m8-s10-n48,p5-v6-m8-s10-n48,p1-v7-m6-s906-n48,p2-v6-m6-s906-n48,p3-v7-m6-s906-n48-c05}\`
(`events.jsonl`, `spec.json`, `cmd.txt`, `progress.log`, `result.json`), `cmp\*.json`, `cmp\*.txt`,
`cmp\*.log`, `costs.log`, `stepping.log`, `domain.log`, `axi-checks.log`, `regime.log`,
`shapefactor.log`, `constants.log`, `table.log`; snapshot `src-1fa4b6b\solver-cpu\src\lk-solver.ts`,
`src-1fa4b6b\solver-axi\src\{grid,body,operator,rings,growth,kinetics,newton}.ts`. Plan (read only):
WP4 section, V1-V3 and V1b protocols, forecast table, Plan changes 2026-11-30. V4 draft (no
`protocol-final.md` existed): `v4-protocol\drafter\protocol-draft.md` line 99 (end time).

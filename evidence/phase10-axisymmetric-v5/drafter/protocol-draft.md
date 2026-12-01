# WP4 V5 protocol: the drafter's text (2026-12-01)

Drafter: a Claude Opus 5.5 subagent of the session, read-only for the repository. Written from the
author's brief (`v5-protocol/brief.md`), the design probe (`v5-probe/`), the code map
(`v5-protocol/map-code.md`) and the probe audit (`v5-protocol/map-probe.md`,
`v5-protocol/probe-audit/`). The drafter ran one arithmetic script, `drafter/derived.mjs` (log
`drafter/derived.log`), and no solver. The protocol section is 107 plan lines (V1b's is 91);
`lint-rule7.mjs --file` reports this file clean.

Paths in the text are as committed with the registration: `probe/` is `scratchpad\v5-probe\`
without `src-1fa4b6b`; `challenge/` holds `brief.md`, `map-code.md` and `map-probe.md` from
`scratchpad\v5-protocol\`, with `challenge/probe-audit/` = `scratchpad\v5-protocol\probe-audit\`;
`drafter/` is `scratchpad\v5-protocol\drafter\`. "Table A1" to "Table E", "section (b)" and
"disagreement N" are `challenge/map-probe.md`'s.

For the author to rule on, each a departure from the brief or a choice it left open:

1. *Audit numbers over the brief and `summary.txt`* (disagreements 1 to 4 and 7 to 9): case C's
   kinetic share 0.30 to 0.34, not 0.34 to 0.38; halving the fill-CFL raises geometric growth by
   2.75% to 3.51% (-6 C only), where the brief inverted the direction; uniform arms at 0.04375 µm
   take 14.0 to 14.1 min (case C) and 5.8 to 6.4 min (case A, centre start), the brief's 8 and
   19 min being the top-terrace arm's; `v5s-c7` costs 1.38 to 1.70 times e2's wall, not 1.5; the
   marked rows' orders are 0.72 to 0.76; the shape factor's source is `summary.txt` section 3; at
   -6 C the uniform arms bracket the oracle from 0.175 µm only.
2. *Harness and `solver-cpu`* (code map §3.5): `references.ts:10` already imports `@vcc/solver-cpu`,
   so `oracle.ts` is "the only harness file that constructs `LKSolver`", and V1–V3 item 1's "the
   harness constructs none" is recorded as changed.
3. *A held-out pair the brief missed* (disagreement 5): case A v7 at 0.04375 µm never ran with the
   top-up start; F5e forecasts it.
4. *F5b* is the brief's. Given the in-sample ratios it holds for `x_G` above 1.3392% and up to
   6.8873%, wider than F5a's range, so it can hit when F5a misses; it adds no row. Fold it into
   item 5's readings if you prefer.
5. *`v5s-c7`'s stop* is the probe's `t2` constant, 14.148307646109096 s, so the row can run beside
   `v5o-c7`; R refuses it without a recorded start at or after `v5o-c7`'s own `t2` (disagreement 12).
6. *No boundary state is read.* `balanceBoundaryState`, `boundaryState`, `facetClassOf` and
   `domainContact` are read-only at `1e8e876` (`map-work\head\solver-cpu_src_lk-solver.ts` lines
   3216 to 3294, 1888 and 3190), so a driver without the probe's rate readings follows its
   trajectory, and the probe's non-solver order for the v7 rate (code map §2.2) stops mattering.
7. *Records in `out/`.* The brief allowed committing the oracle per-update records "if small"; at
   about 1.2 MB, beside about 18 MB of solver-axi per-solve records, the draft keeps both in `out/`
   by digest, as V4 does under decision 0061.
8. *Check 11* adds V4's nine rows at 0.4 to 0.1 µm (about 6 min), because the start fill enters the
   stepping V4's end-time entry shares; V5's rows then wait for V4's committed row records.
9. *Seam details left open* (code map §1.2 and §7): `initialFill` sits on V4's end-time problem,
   `growCrystal` refuses it if the type is shared, check 8's start term includes it and divides by
   `m1/2`, and its ledger key is written only when present.
10. *The mark in float64:* `|1.1 - 1| <= 0.1` is false in float64 (`drafter/derived.log`), so the
    mark is evaluated as `0.9 <= ratio <= 1.1`.
11. *Compactness* is given as a formula (`oracle.mts`'s, not `compare.mts`'s count-based variant;
    disagreement 6), and item 6 compares `zLayers` and `r` with the probe, which covers the
    driver's shape reader.
12. *Not added:* a core-margin check like V4's check 13 (no probe run reached its core: "core hits
    0" over 291 runs, `probe/axi-checks.log`), and a forecast for control (b), whose only basis is
    sphere arithmetic (audit section (f)).
13. *Registration commit* (code map §5.2 and trap 10): `probe/src-1fa4b6b` holds directory
    junctions and stays out. The runs' `snapshots.jsonl` (4,404,585 B) feed no V5 reading and are a
    snapshot collection under decision 0061, so they could stay out too. `brief.md` line 185 names
    a bare Rule 7 stem in inline code, which `lint:rule7` scans in Markdown: it needs a
    `rule7-waive:` marker. `map-work\head\` copies committed `solver-cpu` source; do not commit it.
14. *Tree at drafting:* HEAD `a59f362`; the plan holds V4's registration uncommitted, and
    `evidence/phase10-axisymmetric-v4/` and `verification/oracle-modes/` are untracked (other
    sessions' work). Item 9's clean-tree rule covers V5's runs.

---

#### WP4 V5 protocol (registered 2026-12-0X, before any V5 code)

V5 checks the axisymmetric solver against the 3D oracle on a case both can run. The governing text, verbatim: WP4's step, "V5 compact prism at the oracle's cell size against the 3D oracle. Check: mass growth within 10%. The V1 and V5 comparisons live in a verification harness or test that may import `solver-cpu`; `solver-axi` source imports only `core`."; G4's row, "Axisymmetric solver: V1–V3 errors, V4 grid convergence, V5 cross-check"; charter §3.1, "Each tier is checked against the one below it on a case both can run."; decision 0063 item 3, solver-axi "is a reference tier beside the exact sphere: it measures the oracle's error and reaches substrate, needle and droplet geometries and cells below the kinetic length", and its Consequences, "axisymmetric results transfer to it only through the matched cross-check." By the maker's decisions after WP1b (Plan changes, 2026-11-30) V5 runs under `balance-hv-facet-v7` with the matched `aggregate-hv-g1h1-v6` control of decision 0064 item 8. As with V1b and V4, kinetics in this solver rest on V1–V3 item 6's 32-cell reading and the item 3 amendment, both kept by the maker on 2026-12-01.

*Reading of the step* (the agent's; the maker may overrule). The oracle runs at its own cell size, 0.35 µm. solver-axi is read at its finest grid, 0.04375 µm, with its grid error measured over four grids, as V1–V3 item 6 asks: "V4 and V5 measure their own grid error as WP4 registers them". solver-axi at 0.35 µm, the literal reading, is reported beside the mark. Reasons: decision 0063 item 3 makes solver-axi the tier that measures the oracle's error, which needs it resolved; and at 0.35 µm the v6 control also reads inside 10% (1.035878 and 1.026633, Table B2), so that reading cannot tell the oracle's known v6 growth deficit from v7, while at 0.0875 µm the v6 control reads 1.149899 and 1.139969. Both readings put the marked v7 rows inside 10% in the probe (0.912053 and 0.904206 at 0.35 µm, 1.024189 and 1.015429 at 0.04375 µm, Table B1): the choice decides what a pass means, not the expected verdict. If the maker holds the literal reading, the verdict is read at 0.35 µm from the same rows.

A scratch design probe, a read-only code map and an audit that recomputed every probe number from the raw records are committed with this registration in [`evidence/phase10-axisymmetric-v5/`](../../evidence/phase10-axisymmetric-v5/): `probe/` (start with `summary.txt`), `challenge/` (the author's brief, `map-code.md`, `map-probe.md` with its scripts and logs in `probe-audit/`, and the challenge records) and `drafter/`. Their numbers are scratch values, not solver results. Where the audit and `probe/summary.txt` differ, this protocol quotes the audit; "Table A1" to "Table E", "section (b)" and "disagreement N" refer to `challenge/map-probe.md`. Everything here is numerics verification and development evidence: no physical claim, no validation claim, no test hook.

**1. Package and repository.**

- *`solver-axi/src`.* `growth.ts` gains one opt-in input on the problem V4's end-time entry takes: `initialFill`, one partial fill per cell; absent, every byte is today's. It is refused unless it holds one finite value per cell with `0 <= f < AXI_COMPLETION_FILL` (`1 - 1e-12`), zero on filled cells and on cells without a crystal face. Its volume, exactly `+0` when absent, joins the ledger's start term, and its ledger key is written only when present, so V1–V3 and V1b row records keep their bytes (code map §1.2). If the field sits on a type `growCrystal` takes, `growCrystal` refuses it by name, since its radius rule's `R0` excludes the fill. Nothing else in the solver changes; V5's code is built after V4's is committed. The source still imports only `@vcc/core` and its own files and names no identifier the S6 audit refuses (check 9).
- *Harness `verification/axisymmetric/`.* A new `oracle.ts` drives the oracle (item 2) and is the only harness file that constructs `LKSolver` (`references.ts` already imports `sphericalAnalytic` from `@vcc/solver-cpu`). V1–V3 item 1's "the harness constructs none" therefore no longer holds; its "uses no test hook" does, checked by O5. The geometric-mass reader sits in its own `oracle-mass.ts`, so that control (c) can replace it. A new `crosscheck.ts` holds item 3. `cases.ts` gains the V5 roster with its own type (`AXI_CASES`, `V1B_CASES` and V4's unchanged), `checks.ts` item 7's checks, `table.ts` the V5 producer and table, and `main.ts` `--set v5` for `rows` and `table`. A solver-axi row reads its oracle row's record below `--oracle <dir>` and records that record's sha256. The V1–V3, V1b and V4 commands and outputs are unchanged.
- *Records and outputs.* Rows go to the ignored `out/phase10-axisymmetric-v5/`. Each writes an events file there (an oracle row's per-update records, a solver-axi row's per-solve records as V4's), and a solver-axi row also a field file with its start and end states. The committed row record holds both files' sha256 and bytes, item 5's readings and V4 item 1's run block; an oracle row's record adds its constructor options and both mode records. The events files are a full event collection under decision 0061 (about 1.2 MB for the oracle rows and 1.9 MB per case C solver-axi row at 0.04375 µm; code map §5.2), kept in `out/` with the fields until the worktree's NAS closeout (Rule 15). The table, row records, logs, receipt, review and results page go to `evidence/phase10-axisymmetric-v5/`, pinned in `evidence/MANIFEST.json`.
- *Tests.* A new `solver-axi/test/crosscheck.test.ts` covers the seam (absent and all-zero fills give the same bytes; a nonzero fill grows and completes with the ledger closed to 1e-12; each refusal); the start rule's exact volume on Table E's sixteen pairs; the interval, reading rule, ratio, compactness and verdict on constructed records, ratios of 0.9 and 1.1 and their neighbouring doubles included; and the driver for a few production updates at N16, which pass O1, O2, O4 and O5. Control (c) goes in `negative-controls.test.ts`, and `harness.test.ts` pins the roster. The one root change is the `solver-axi` floor in `runner/test/suite-integrity.test.ts`, from 9 (after V4) to 10.

**2. Case and oracle rows.**

- *Marked case* (the probe's case C): -8 C, 101325 Pa, `sigma_inf` 0.01, oracle mass from 1000 to 4000 sites. The reason is independent of the outcome: V1b's `uniform-facet` arm, the only solver-axi kinetics that has met a mark, is the oracle's classified M1 law only where M1's two laws coincide, and at -8 C `sigma0` is 0.6827% basal and 0.6995% prism, within 2.5% (`probe/constants.log`). *Reported only* (case A): -6 C, `sigma_inf` 0.00906, 500 to 2000 sites, where `sigma0` is 0.2310% and 0.5475%, 2.4-fold apart; the two arms bracket the oracle there from 0.175 µm, not at 0.35 µm (disagreement 7).
- *Compact* means `0.5 <= c/a_c <= 2` at every record from `t1` to `t2`, with `c/a_c = (zLayers/2) / sqrt(r^2 + r + 1/3)`, `zLayers` the number of z layers holding attached sites and `r` the largest hex distance among attached sites in the seed's layer (`probe/oracle.mts` lines 98–150, not `compare.mts`'s count-based variant). The bound was set after the probe saw 0.537931 to 0.789109 (case C, v7) and 0.817057 to 1.180194 (case A, v7) (`challenge/probe-audit/oracle-audit.log`); it describes the case and tests nothing.
- *Oracle rows.* A production `LKSolver` with exactly these options, all explicit and published (`probe/oracle.mts` lines 50–69): `surfacePolicy` `balance-hv-facet-v7` or `aggregate-hv-g1h1-v6`, `paramSet` `M1`, `dims` 48 × 48 × 48, `domain` `hexPrism`, `center` `domainCenter(dims)`, `farField` `monopole-matched`, `dxUm` 0.35, `pressurePa` 101325, `tempC`, `sigmaInfinity`, `seedRadius` 2, `seedThickness` 1 (19 sites), `cflFill` 0.1 (0.05 on `v5s-c7`), `relaxTol` 1e-9, `divTol` 1e-7, `relaxMaxSweeps` 200000, `noiseEpsilon` 0, `rngSeed` 1. No test hook, override, extra seed site or mode option is passed, so the modes are the defaults. `paramSet`, `farField` and `divTol` differ from the constructor's defaults (code map §2.1).
- *Loop*, as the probe's (`probe/oracle.mts` lines 166–260): `relaxField()`, record the update's start, then stop or `advanceSurface()`. A record holds `simTimeSeconds`, `attachedCount`, the partial fill summed over `boundaryCells()` in list order from index 0, the geometric mass (the two summed), `fillLedger`, `saturationClippedFill`, `holeFillDeficit`, `holeFillCountTotal`, the shape (`zLayers`, `r`, `nCentral`, `c/a_c`), the relaxation report and, once the update is advanced, its surface report. No boundary state is read. A row stops after recording the first update whose geometric mass reaches the upper threshold; `v5s-c7` stops after recording the first update that starts at or after 14.148307646109096 s, the probe's case C v7 `t2`. An unconverged relaxation, a thrown solve, a stall, a record with 17 layers or more, or a domain contact before that stop ends the row as invalid. `modeRecord()` is read after construction and at the stop.

**3. Interval, start and ratio** (`probe/compare.mts` lines 47–122 and 173–182; `probe/v5lib.mts` lines 449–504).

- *Interval.* `t1` and `t2` are the start times of the first records whose geometric mass reaches the two thresholds, and `m1`, `m2` the masses there, at `(sqrt(3)/2) dx^3` = 3.71308391872578e-20 m3 per site. The oracle's geometric growth is `G = m2 - m1`; its kinetic-demand integral `D` is the change in `19 + fillLedger + saturationClippedFill`, and its placed fill `P` the change in `fillLedger`, between the two starts; all in µm3 for the whole crystal.
- *Start.* From `t1`'s record: `c = zLayers dx/2`, `R_eq = sqrt(nCentral (sqrt(3)/2) dx^2 / pi)` and the probe's eqarea aspect `k = c/R_eq`; the cylinder of volume `m1` and aspect `k` has `R = cbrt(m1/(2 pi k))` and half-length `c_cyl = k R`. At cell size `h` the start is the `floor(R/h + 1e-9)` by `floor(c_cyl/h + 1e-9)` whole cells of the harness `disc` body, plus one fraction `f0 = (m1/2 - V_floor)/V_boundary` on each of its boundary cells (empty, with a filled face neighbour; the axis and the mirror plane are not faces), `V_floor` and `V_boundary` being the two sets' half volumes, so the start volume is `m1`. An `f0` outside `[0, 1 - 1e-12)` refuses the row. The probe's `f0` ran from 0.265 to 0.994; the held-out rows' are 0.346 to 0.695 (Table E). Control (a)'s centre start is the cells whose centres lie inside `R` and `c_cyl`, with no fill.
- *Grid.* With `g = cbrt(m2/m1)`, `endR = 1.3 g R`, `endC = 1.3 g c_cyl` and `n = max(4, ceil(max(endR, endC)/(2h)))`, the uniform core has `ceil(endR/h) + n` by `ceil(endC/h) + n` cells, followed by V1–V3 item 2's stretch to `R_out = Z_out = 200 g max(R, c_cyl)` (485.514 to 678.506 µm), with the monopole on both outer faces.
- *Growth.* V4's end-time entry (V4 item 3) to `t_end = t2 - t1`, exact event stepping from the start fill, with V1b's `uniform-facet` arm, basal or prism, and V1b item 3's solver and limits, all unchanged.
- *Ratio* = solver-axi's volume at `t_end` (both halves, completed plus partial) less `m1`, over `G`, unrounded. The ratios over `D` and over `P` are reported beside it, never as the mark. `G` is the denominator because the step says "mass growth", and `D` includes unapplied saturation excess, which "is not deposited ice or physical uptake" (AGENTS.md).
- *Reading at a time* (`v5s-c7`; `probe/oraclecmp.mts` lines 9–35). Each recorded start gives a point `(t, geometric mass, 19 + fillLedger + saturationClippedFill)`. At time `t` the first consecutive pair with `t_(k-1) <= t <= t_k` is interpolated linearly, with weight 0 when the two times are equal; after the last recorded start there is no reading. Growth over `[t1, t2]` is the difference of the readings at `v5o-c7`'s `t1` and `t2`.

**4. Roster.** Intervals `c7`, `c6`, `a7`, `a6` (case C or A, v7 or v6); grids `0p35`, `0p175`, `0p0875`, `0p04375` (µm).

- *Oracle* (`v5o-<interval>`): `v5o-c7` (marked), `v5o-c6`, `v5o-a7` and `v5o-a6`, as item 2 at `cflFill` 0.1.
- *Stepping* (`v5s-c7`): case C under v7 at `cflFill` 0.05; held out.
- *solver-axi* (`v5a-<grid>-<interval>-<facet>`): four grids, four intervals, `basal` and `prism`, top-up start; 32 rows, each from its own oracle row's record.
- *Control (a)* (`v5c-<grid>-c7-<facet>`): the centre start at 0.35 and 0.175 µm, both facets; four rows.
- *Control (b)* (`v5k-0p04375-c7`): V1's `constant` arm at `alphaHK` 1 over case C v7's interval at 0.04375 µm, top-up start; one row.

Forty-two rows. Not in V5: the `top-terrace` arm (V4's question; its probe values stay in `probe/cmp/` for January); shapes beyond the start (the oracle's corner nuclei and solver-axi's shallow basal hollows); a second seed, domain or N64 (N64's geometric growth over case A's interval was 0.9977 of N48's, -6 C only, `probe/domain.log`); oracle rows in WP3's event or accelerated modes (a January item if WP3 is accepted); finer oracle cells (decision 0063 item 2: "no new fine-grid row starts on the existing stepping"); latent heat; and any physical claim.

**5. Readings and verdict.**

- *Mark.* V5 is met when `v5a-0p04375-c7-basal` and `v5a-0p04375-c7-prism` each have |ratio - 1| <= 0.10, evaluated as `0.9 <= ratio <= 1.1` in float64, unrounded; `v5o-c7` is compact; every check passes on every row except check S on control (a); and every control fails as item 7 requires. Otherwise V5 is unmet, and so is G4's V5 reading; a row that does not converge, ends invalid or is refused leaves it unmet. A miss is recorded with its number and cause, and nothing is tuned. An implementation error is fixed and rerun, both runs reported, the superseded one outside the table's input (V4 item 10). As V1b item 6 says of its rows, the probe already reads the marked rows inside (1.024189 and 1.015429), so the mark checks the committed harness against the probe's expectation; it is not a new measurement.
- *Literal reading*, beside the mark: `v5a-0p35-c7-basal` and `-prism` (probe 0.912053 and 0.904206). If the maker holds it, the verdict is read there, every other clause unchanged.
- *Reported, not deciding:* every other ratio over `G`, `D` and `P`; every oracle row's compactness; and, per arm and interval, solver-axi's grid error as the difference between 0.0875 and 0.04375 µm, with its three increments and two observed orders (`log2` of the ratio of successive increments; none when an increment is zero or two differ in sign, as V4 item 5). No Richardson step: the order is not established (0.72 to 0.76 on the marked rows, 0.57 to 0.92 over all probe rows; disagreement 9).
- *Oracle error estimate*, `G / dm_axi - 1` per arm at 0.04375 µm (probe -2.3618% and -1.5195%), labelled an estimate, with the known terms beside it: solver-axi's remaining grid error (last increments 2.0405 and 2.0211 points, still rising); `x_G` (item 6); the hexagon-to-cylinder shape factor, about +1.5% to +2% in the hexagon's favour (`probe/summary.txt` section 3, from `probe/shapefactor.log`'s 1.0092 to 1.0104 and 1.0262 to 1.0384); and the domain, unmeasured at -8 C.
- *Scope.* The verdict reads agreement in mass growth between two discretizations on one case: one seed, domain and condition, N48 at 0.35 µm, default stepping at `cflFill` 0.1. Axisymmetric results reach the oracle only through this matched cross-check (decision 0063), and only over its case (Rule 11).

**6. Probe agreement and forecasts.**

*Probe agreement* is an implementation check, not a forecast. `v5o-c7`, `v5o-c6`, `v5o-a7` and `v5o-a6` must reproduce `probe/runs/{e2-v7-m8-s10-n48,p5-v6-m8-s10-n48,p1-v7-m6-s906-n48,p2-v6-m6-s906-n48}/events.jsonl` to `t2` (259, 224, 157 and 141 updates): `tBefore`, `massBeforeSites` and `shapeBefore`'s `zLayers` and `rCentral` equal bit for bit, on the pinned Node (24.13.1, the probe's). The probe ran `1fa4b6b`, before WP3's code, so this also shows that WP3 left the default path byte-stable on these runs, which no committed test replays (code map §2.4). The 26 roster rows and four control (a) rows the probe ran must match its ratio within 0.1 percentage points (V1b's standard): `probe/cmp/<stem>-C.json` at 0.35 and 0.175 µm and `<stem>-E.json` at 0.0875 µm, for stems `e2-1000-4000`, `p5-1000-4000`, `p1-500-2000` and `p2-500-2000`; `e2-1000-4000-F-uniform-{basal,prism}.json` at 0.04375 µm; and `e2-1000-4000-A.json` for control (a). The audit reran the 32 rows at 0.35 and 0.175 µm bit-identical (`challenge/probe-audit/rerun-compare.log`). A larger difference is diagnosed before the table is read, and both values are reported.

*Forecasts* cover the eight rows no scratch run has seen: `v5s-c7`; the six 0.04375 µm rows of `c6`, `a7` and `a6` (case A v7 there ran only with the centre start, `probe/cmp/p1-500-2000-D.json`; disagreement 5); and control (b), which carries none. F5f's cost covers all 42. A forecast hits only when every clause holds on every row it names, counting a row only when every solve it reports converged (for an oracle row, every relaxation); otherwise it misses, with the count of clauses inside. Ranges are inclusive, "below" and "under" strict, values unrounded. `x_G` and `x_D` are `v5s-c7`'s growth in `G` and in `D` over `v5o-c7`'s, minus one, by item 3's reading rule.

| # | Forecast | Conf. | Basis |
|---|---|---|---|
| F5a | `x_G` lies in 2.0% to 4.0% and `x_D` in 0.5% to 2.0% | 70% | At -6 C only (Rule 11), cfl 0.05 over cfl 0.1: +3.514719% in `G` and +1.330521% in `D` over case A's interval, +2.750841% and +1.079467% over case C's times (`challenge/probe-audit/stepping-audit.log`). The clipped excess that a smaller step removes is 3.49% of `D` over case C and 3.77% over case A (Table A2; `drafter/derived.log`) |
| F5b | Over `v5s-c7`'s `G`, `v5a-0p35-c7-basal` and `-prism` read below 0.90, and `v5a-0p04375-c7-basal` and `-prism` 0.95 to 1.02 | 85% | Given the in-sample ratios this holds for `x_G` above 1.3392% and up to 6.8873% (section (b)), wider than F5a; at 2.750841% the four read 0.8876, 0.8800, 0.9968 and 0.9882. It says the literal reading's pass rests on the oracle's stepping error |
| F5c | `v5a-0p04375-c6-basal` and `-prism` each read 1.15 to 1.20 | 80% | Probe at 0.35, 0.175 and 0.0875 µm: 1.035878, 1.108671, 1.149899 and 1.026633, 1.099046, 1.139969 (Table B2). The last increment times the last increment ratio gives 1.1732 and 1.1631; the range admits next increments of 0.01 to 5.01 and 1.00 to 6.00 points, a repeat of the last included (`drafter/derived.log`) |
| F5d | `v5a-0p04375-a6-basal` reads 1.38 to 1.44 and `-prism` 1.12 to 1.17 | 75% | Probe 1.210598, 1.314970, 1.371050 and 0.979883, 1.069581, 1.116981 (Table B4); the same arithmetic gives 1.4012 and 1.1420, and the ranges admit next increments of 0.90 to 6.90 and 0.30 to 5.30 points |
| F5e | `v5a-0p04375-a7-basal` reads 1.13 to 1.15 and `-prism` 0.92 to 0.94 | 75% | The centre start there, 0.0163% off `m1`, read 1.139588 and 0.930629 (`probe/cmp/p1-500-2000-D.json`); the top-up increments extrapolate to 1.1401 and 0.9312; at 0.0875 µm a centre start 2.8739% heavy read 1.25 and 1.02 points above the top-up (Table B3) |
| F5f | Every V5 row takes under one hour of wall time, and the 42 under 4 core-hours, summed over the rows | 80% | Item 8: about 2.5 to 2.6 core-hours before control (b), which is budgeted at 30 min; the longest expected row is `v5s-c7`, at about 20 to 25 min |

**7. Checks and controls.** Every check is recomputed from public state, and the V5 table refuses to assemble while any registered row or check result is missing (lesson B2). Solver-axi rows take V1b item 8's checks 1, 2, 3, 7, 8 and 9 with their numbers (4, 5 and 10 do not apply to growing rows; on control (b), 2, 3 and 7 are V1–V3's). Check 8 adds the start fill to the start term, divides by the start volume `m1/2` and counts the cut's supply as V4 check 8 does (probe: at most 2.2e-14, section (b)).

11. After the V5 code, `rows` writes the 46 V1–V3 rows, `rows --set v1b` the 20 V1b rows and `rows --set v4` V4's nine rows at 0.4, 0.2 and 0.1 µm, each to its own directory, and the V5 table refuses to assemble unless every field file's sha256, and on V4's rows the events file's, equals the committed one in `evidence/phase10-axisymmetric-v1/rows/`, `-v1b/rows/` or `-v4/rows/`; V5's rows therefore follow V4's committed row records. Rule 14A: the start fill enters the stepping V4's end-time entry shares, and the nine rows cover its three arms in about 6 min, where V4's four finest would add about 1.3 core-hours.

New checks, each with its Rule 14A answer:

- S. *Start.* The table rebuilds each solver-axi row's start from its oracle record by item 3 with its own volumes: the cylinder, `f0` and the cells holding it equal the row's, the start volume equals `m1` within 1e-12 relative, and the first event's partial volume equals the start fill's. Rule 14A: a wrong start moves the ratio directly (the centre start moved it by up to 5.05 points, Tables B1–B4), and no other check reads the start against the oracle.
- O1. *Oracle ledger.* At every record the published geometric mass equals `19 + fillLedger + holeFillDeficit` within 1e-12 relative (probe: within 1.5e-13, `challenge/probe-audit/oracle-audit.log`). Rule 14A: `G` is the driver's own reading, a reading without the partial fill (16% to 23% of `m1` at `t1`; Table A3, `drafter/derived.log`) would reach the mark unseen, and the solver's ledgers are the only independent account.
- O2. *Oracle convergence.* Every record's relaxation report is converged, with published residual under 1e-9 and divergence under 1e-7 (probe maxima to `t2`: 1.01e-10 and 9.999983e-8); no record before the stop has 17 layers or more or a contact; and the stop is the registered one. Rule 14A: a driver that recorded past an unaccepted relaxation would feed `G` and `t2` from an invalid state, and only the published reports reach the table.
- O3. *Compactness*, item 2's, from the published `zLayers` and `r` at every record from `t1` to `t2`. Rule 14A: the step requires "compact", and no other check reads the oracle's shape (item 6 checks the shape reader against the probe's).
- O4. *Modes.* Both mode records of every oracle row read `fill-cfl`, `plain` and `throw`, the registered `cflFill` and zero counts; the table refuses any other row and never reads `lastRelaxationExtrapolationMilliseconds`. Rule 14A: WP3's options land in the same `lk-solver.ts`, decision 0063 item 5 forbids silent comparison across modes, and no test scans this harness for mode names (code map §3.5).
- O5. *No test hook.* Every oracle row's published options equal item 2's list key for key, and the seed has 19 sites. Rule 14A: a hook is one constructor option away (decision 0063 item 4; lesson D3), and the R26 suite test scans only `runner/src/main.ts`.
- R. *Recomputation.* The table recomputes every interval, mass, growth, start, ratio, increment, order, estimate, forecast, agreement and the verdict from the records and from the events and field files, each read by its digest (Rule 9). It refuses a duplicate, unregistered or missing id; a solver-axi row whose recorded oracle digest is not its oracle record's; `v5s-c7` without a start at or after `v5o-c7`'s `t2`; and rows from different commits or an unclean tree (V4 item 10). Rule 14A: the producers compute both sides of the ratio, which Rule 9 does not accept as a verdict, and a stale oracle record could pair silently.

Controls, each executed (lesson B1; AGENTS.md Rules 6 and 9); each control's named counterpart passes the check the control must fail:

- (a) The four `v5c` rows must fail check S (start errors +4.2910% at 0.35 µm and -8.7454% at 0.175 µm, Table B1); their ratios (probe 0.923821, 0.915691; 0.951654, 0.943485) are reported as the start rule's sensitivity. Counterparts: `v5a-0p35-c7-*` and `v5a-0p175-c7-*`.
- (b) `v5k-0p04375-c7` must read outside the mark, showing that the mark sees the kinetic resistance at the marked grid: on spheres of case C's volume, kinetics carry 0.30 to 0.34 of M1's resistance, and a constant `alphaHK` 1 grows 1.37 to 1.43 times as fast (`challenge/probe-audit/regime-audit.log`, sphere arithmetic; the brief's 0.34 to 0.38 are `probe/regime.log`'s 1.5 and 2 µm spheres). Counterparts: `v5a-0p04375-c7-*`.
- (c) A module replacement of `oracle-mass.ts` in `negative-controls.test.ts` that leaves out the partial fill must fail O1 on the N16 driver test, which passes O1 unmutated; one test.

**8. Costs.** Probe on this host, Node v24.13.1, about four probe processes at once; not transferable (Rule 11). Oracle rows to `t2`: 877.0, 586.2, 427.5 and 393.3 s (`c7`, `c6`, `a7`, `a6`; Table C1); `v5s-c7` about 1,210 to 1,490 s, 877.0 s times the -6 C wall ratio of cfl 0.05 to cfl 0.1 at equal times, 1.38 to 1.70 (disagreement 4). solver-axi arms (Table C2): under 1 s at 0.35 µm, 3.0 to 6.8 s at 0.175 µm, 26.8 to 71.0 s at 0.0875 µm, and at 0.04375 µm 846.3 and 840.9 s (case C v7) and 381.2 and 345.0 s (case A v7, centre start); the unrun 0.04375 µm pairs (both arms) take about 1,780 to 1,890 s for `c6` and 740 to 790 s for `a7` and for `a6`. Control (b) is unmeasured: it grows about 1.4 times as much as a uniform row, with linear solves, and is budgeted at 30 min. In all about 2.5 to 2.6 core-hours before control (b) (section (c)); check 11 adds about 13 min (147.3, 295.8 and 335.4 s; V4 item 9). At most four processes run at once, each in its own directory: the oracle rows first, then each solver-axi process once the oracle rows it reads exist. The longest row, `v5s-c7`, is far inside the one-hour rule (decision 0064 item 8 as the plan applies it to rosters, Plan changes 2026-11-30), so there is no resume code, and a killed row is rerun. The results page records host, Node version, actual concurrency, each row's wall time and peak memory, and the exact commands.

**9. Execution.** The probe, challenge and drafter folders are committed and pinned with this registration, before any V5 code; `probe/src-1fa4b6b`, a `git archive` with directory junctions that the evidence-integrity test refuses, stays out. `lint:rule7` skips `.mts`, `.txt`, `.log` and `.json`, so every committed file is checked with `node scripts/lint-rule7.mjs --file` (on 2026-12-01 the 262 probe files held no Rule 7 name and no `Math.random` line; code map, trap 10). Order, after V4's code and row records are committed: the seam and its tests; `oracle.ts`, `crosscheck.ts`, the checks, the table and their tests; check 11's three reruns; the oracle rows; the solver-axi rows and controls; the table; the results page; one non-author review, G4's, with V4's if both are ready, recording its model, shared-context status, what it re-executed and what it did not check (Rule 10); and exact `npm.cmd test`. Check 11, the rows and the suite run on a clean tree at one named commit, or in one detached worktree at that commit recorded in this plan with its path, purpose and removal condition (Rule 16; V4 item 10). The V5 table is committed by Dec 22, and G4 reads it on Dec 24.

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

Lines 2 to 4 run as three processes. Lines 5 to 8 then run as four; lines 9 to 11 start once lines 6 to 8 have ended, and line 12 once line 5 has. `rows` never overwrites a finished file, and rows and table are separate steps, so no step supplies both sides of its own comparison (Rule 9). The table reads exactly the 42 registered ids, each once, below `--oracle` and `--in`, records each consumed record's sha256, and reads the probe's side from the committed probe records.

---

#### Plan changes entry

- **2026-12-0X, WP4 V5 protocol registered (the agent's).** A subagent on Claude Opus 5.5 drafted the [protocol](#wp4-v5-protocol-registered-2026-12-0x-before-any-v5-code) from the author's design brief and three scratch sources, all on the same model: a design probe, which ran the oracle at both conditions and solver-axi on every grid but the held-out rows; a read-only code map; and an audit, which recomputed every probe number from the raw records and reran 32 solver-axi rows bit for bit. [Challengers, their models, shared-context status and findings: to fill from the workflow record.] Not run by anyone: the eight held-out rows, deliberately. The protocol reads or changes WP4's text in these places:
  - *Reading of the step* (the agent's; the maker may overrule). The oracle runs at its own cell size and solver-axi is read at 0.04375 µm, its grid error measured over four grids; solver-axi at 0.35 µm, the literal reading, is reported beside the mark. Reason: decision 0063 item 3's tier measures the oracle's error only when resolved, and at 0.35 µm the v6 control also reads inside 10% (Tried and rejected).
  - *"Compact prism."* The marked case is -8 C, `sigma_inf` 0.01, 1000 to 4000 sites, because there M1's two laws coincide within 2.5% and V1b's `uniform-facet` arm is the oracle's law; "compact" is `0.5 <= c/a_c <= 2` at every update, a bound set after the probe saw 0.54 to 0.79.
  - *"Mass growth"* is the oracle's geometric growth, attached plus partial fill; the demand integral and placed fill are reported. Reason: the demand includes unapplied excess, which AGENTS.md says is not deposited ice (Tried and rejected).
  - *Case A* (-6 C) is reported only: M1's laws differ 2.4-fold there, so no uniform arm is the oracle's law (Tried and rejected).
  - *Grid error.* V1–V3 item 6's "V4 and V5 measure their own grid error as WP4 registers them" is met by the 0.0875-to-0.04375 µm difference with increments and orders and no Richardson step, because the order (0.72 to 0.76 on the marked rows) is not established.
  - *Harness.* V1–V3 item 1's "the harness constructs none" (of `LKSolver`) no longer holds: `oracle.ts` constructs a production `LKSolver`, as the WP4 step allows, and check O5 shows that it uses no test hook.
  - *Check 11* adds V4's nine rows at 0.4 to 0.1 µm, because the start fill enters the stepping V4's end-time entry shares; V5's rows run after V4's row records are committed.
  - *Not in V5:* the `top-terrace` arm (V4's question; its probe values stay in the committed probe folder for January), shapes beyond the start, N64, WP3's modes and finer oracle cells.
  - *Repository.* `solver-axi`'s end-time growth takes an optional start fill (absent: today's bytes), and the `solver-axi` suite floor goes from 9 to 10.
  - *Corrections to the brief and the probe summary,* both committed unchanged. Case C's kinetic share is 0.30 to 0.34 on its volume-equivalent spheres, not 0.34 to 0.38. Halving the fill-CFL raises geometric growth by 2.75% to 3.51% (cfl 0.1 is 2.68% to 3.40% below), at -6 C only; the brief inverted the direction. At -6 C the uniform arms bracket the oracle from 0.175 µm only. The 0.04375 µm costs of 8 and 19 min are the top-terrace arm's. The brief's "the only harness file that imports `@vcc/solver-cpu`" reads "constructs `LKSolver`".

#### Tried and rejected entry

- **Alternatives the V5 design probe measured and the protocol rejects (WP4 V5 probe and audit, 2026-12-01, before registration).**
  - *The kinetic-demand integral as the mark's denominator.* Over case C v7 it exceeds the geometric growth by the clipped excess, 108.344 sites (3.49% of it), less a hole-fill deficit of 6.919 sites: geometric over demand is 0.967322 (`challenge/probe-audit/oracle-audit.log`). It lies nearer converged stepping (halving the fill-CFL moved it by +1.08% to +1.33%, against +2.75% to +3.51% for the geometric growth, -6 C only), but its excess is not deposited ice and the step reads mass growth. Over it the marked rows read 0.990720 and 0.982247 at 0.04375 µm, reported beside the mark.
  - *The cell-centre start.* On these intervals at 0.35 and 0.175 µm it missed `m1` by -8.7454% to +8.4612% and moved the ratio by up to 5.05 points (case A v6 at 0.35 µm: 1.261146 against 1.210598 with the top-up); the top-up start is exact at every cell size (its start error is 0 in double on all 26 top-up rows; Tables B1–B4). It stays as control (a). The "attached" start, the oracle's attached volume centre-filled and topped up to `m1`, could not start on 27 fine-grid runs, because the oracle's partial fill (16% to 23% of `m1` at `t1`; Table A3, `drafter/derived.log`) exceeds one fine boundary layer (`probe/axi-checks.log`; `probe/summary.txt` section 2). The apothem aspect rule gave case A's eqarea body at 0.175 µm and moved case C by 1.0 point there (`probe/summary.txt` section 2); eqarea is kept.
  - *The literal reading as the verdict.* At 0.35 µm the marked rows read 0.912053 and 0.904206 and the v6 control 1.035878 and 1.026633, all inside the mark, so the reading cannot tell v6's known growth deficit from v7. There solver-axi is 10.95% below its own 0.04375 µm value on case C (`drafter/derived.log`), and against the cfl 0.05 row it is forecast below 0.90 (F5b). It is reported beside the mark.
  - *-6 C as the marked case.* The probe first chose it (c/a_c 0.82 to 1.18), but M1's `sigma0` is 0.2310% basal and 0.5475% prism there, and the two uniform arms read 1.139588 and 0.930629 at 0.04375 µm (centre start), 21 points apart, neither of them the oracle's law. -8 C at `sigma_inf` 0.02 (c/a_c 0.45 to 0.69, a borderline plate) and -10 C at 0.015 (0.11 to 0.38, a plate) were not compact (`probe/summary.txt` section 1).
  - *Instantaneous rates as the readout.* Along the t0 run the solver-axi to oracle rate ratio at matched states scattered with a standard deviation of 0.05, because the oracle's rate moves with each layer's nucleation and spreading (`probe/cmp/ratecurve-t0-topup.log`); integrated growth over a fourfold mass is stable.
  - *An N64 oracle row.* Over case A's interval the N64 run's geometric growth was 0.9977 of N48's and its demand 0.9998 (`probe/domain.log`), at 4.3 to 4.4 times the cost (`probe/summary.txt` section 4); measured at -6 C under v7 only, and not registered.

#### Companion edits

Under the WP4 step "V5 compact prism …", a status line:

> Status 2026-12-0X: the [V5 protocol](#wp4-v5-protocol-registered-2026-12-0x-before-any-v5-code) is registered below the V4 protocol, before any V5 code. Plan changes lists where it reads or changes this step and V1–V3 item 1.

In V1–V3 item 1, after "and the harness constructs none": "(V5's `oracle.ts` constructs one, with no test hook: Plan changes, 2026-12-0X.)"

Rows for the table "Forecasts registered before any run" (ids to renumber after F45):

| # | Forecast | Confidence | Tested by | Outcome |
|---|---|---|---|---|
| F5a | The cfl 0.05 oracle row's growth over case C v7's interval exceeds the cfl 0.1 row's by 2.0% to 4.0% (geometric) and by 0.5% to 2.0% (kinetic demand) | 70% | WP4 | open |
| F5b | Against the cfl 0.05 row's growth, both case C v7 uniform arms read below 0.90 at 0.35 µm and 0.95 to 1.02 at 0.04375 µm | 85% | WP4 | open |
| F5c | The case C v6 uniform arms at 0.04375 µm each read 1.15 to 1.20 | 80% | WP4 | open |
| F5d | The case A v6 uniform arms at 0.04375 µm read 1.38 to 1.44 (basal) and 1.12 to 1.17 (prism) | 75% | WP4 | open |
| F5e | The case A v7 uniform arms at 0.04375 µm, top-up start, read 1.13 to 1.15 (basal) and 0.92 to 0.94 (prism) | 75% | WP4 | open |
| F5f | Every V5 row takes under one hour, and the 42 take under 4 core-hours | 80% | WP4 | open |

Marking rules, after the F9 and F39–F45 paragraph:

> **Marking rules for F5a–F5f, fixed 2026-12-0X with the [WP4 V5 protocol](#wp4-v5-protocol-registered-2026-12-0x-before-any-v5-code), before any V5 code.** The design probe ran four of the five oracle rows and every solver-axi row except six at 0.04375 µm (case A v7 there only with the centre start) and control (b). On the rows it ran the harness is checked against the probe (protocol item 6), and nothing is forecast except F5f's cost. A forecast hits only when every clause holds on every row it names, counting a row only when every solve it reports converged and, for an oracle row, every relaxation. Otherwise it misses, and the count of clauses inside is recorded. Ranges are inclusive, "below" and "under" strict, and values unrounded. F5a and F5b read the cfl 0.05 row by the protocol's reading rule at the cfl 0.1 row's `t1` and `t2`; F5f's core-hours are the sum of the rows' wall times. If V5 does not run, F5a–F5f close as not tested.

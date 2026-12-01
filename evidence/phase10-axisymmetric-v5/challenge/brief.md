# V5 protocol: the author's design brief (2026-12-01)

The author is the main session (Claude Opus 5.5). These are decisions, not suggestions. A drafter
turns them into protocol text for `docs/plans/phase10-two-month-program-nov30.md`, in the style
and numbering of "#### WP4 V1b protocol (registered 2026-12-01, before any V1b code)" (read it in
full first, and the V1-V3 protocol it builds on). Challengers may argue against a decision; the
author rules. **Length budget: the protocol text is at most about 120 lines of the plan (V1b's is
about 90). The maker asked for light process (Rule 14B); WP3's protocol ran to 870 lines and was
reported to the maker as too long. Do not restate what V1b or V1-V3 already registered: cite their
item numbers.**

## Governing text (quote, do not soften)

- WP4 step: "V5 compact prism at the oracle's cell size against the 3D oracle. Check: mass growth
  within 10%. The V1 and V5 comparisons live in a verification harness or test that may import
  `solver-cpu`; `solver-axi` source imports only `core`."
- G4 row: "Axisymmetric solver: V1–V3 errors, V4 grid convergence, V5 cross-check".
- Decision 0063 item 3: solver-axi "is a reference tier beside the exact sphere: it measures the
  oracle's error and reaches substrate, needle and droplet geometries and cells below the kinetic
  length." Charter §3.1 (v1.32): "Each tier is checked against the one below it on a case both can
  run." Decision 0063 Consequences: "axisymmetric results transfer to it only through the matched
  cross-check."
- Decision 0063 item 4: test hooks only for K1-K5. V5 uses none: production M1, the canonical
  19-site seed, no `testMode`, no `alphaHK` override, no extra seed sites.
- Decision 0063 item 5: every output records its stepping and relaxation mode; results are never
  compared across modes silently. Item 7: a forecast before each run; one results page per
  package; one non-author review per gate.
- The maker's decision of 2026-11-30 (plan, Plan changes, "the maker's decisions after WP1b"):
  V5 runs under `balance-hv-facet-v7`, and each growth roster under it carries the matched
  `aggregate-hv-g1h1-v6` control that decision 0064 item 8 requires.
- V1-V3 protocol item 6 and its Plan changes entry: "V4 and V5 measure their own grid error as
  WP4 registers them."
- AGENTS.md ledger rule: placed fill plus recorded unapplied saturation excess equals computed
  kinetic demand; excess is not deposited ice. So the demand integral is not mass growth.

## What the probe found (scratch; `scratchpad/v5-probe/summary.txt`, read it whole)

Every number below is from that file; the drafter copies numbers from it (and from the files it
names), with the path, never from this brief. In short: at -8 C, `sigma_inf` 0.01, M1's basal and
prism laws coincide within 2.5% (`sigma0` 0.6827% / 0.6995%), and over oracle mass 1000 -> 4000
sites both uniform-facet arms read 0.912 / 0.904 at 0.35 um, 0.969 / 0.961, 1.004 / 0.995 and
1.024 / 1.015 at 0.04375 um (topup start, over the oracle's geometric mass growth). The v6
control at the same condition reads 1.036 / 1.027 at 0.35 um and 1.150 / 1.140 at 0.0875 um. At
-6 C the two laws differ 2.4-fold and the uniform arms bracket the oracle. solver-axi has not
converged at 0.04375 um (increments 5.7, 3.5, 2.0 points per halving at -8 C). The oracle's
geometric reading at fill-CFL 0.1 sits 2.75-3.51% below its cfl 0.05 reading (-6 C only).

## Decisions

1. **Reading of the step (the agent's; the maker may overrule).** The oracle runs at its own cell
   size, 0.35 um, as the step says. solver-axi is read at its finest registered grid, 0.04375 um
   (eight times finer than the oracle's cell), with its grid error measured over four grids, as
   the V1-V3 entry requires. solver-axi at 0.35 um, the oracle's cell size, is the literal reading;
   it is computed and reported beside the mark, not used for it. Reasons, both stated in the
   protocol: decision 0063 item 3 makes solver-axi the tier that measures the oracle's error, which
   needs it resolved; and at 0.35 um the probe's v6 control also reads inside 10% (1.036 / 1.027),
   so that reading cannot tell the oracle's known v6 growth deficit from v7, while at the finest
   grid the v6 control is expected outside it. Both readings put the marked v7 rows inside 10% in
   the probe, so the choice does not move the expected verdict; it decides what a pass means. If
   the maker holds the literal reading, the verdict is read at 0.35 um from the same rows.
2. **Marked case and "compact".** Marked: -8 C, 101325 Pa, `sigma_inf` 0.01, oracle interval from
   1000 to 4000 sites (probe case C). Reason, independent of the outcome: a uniform-facet arm (V1b's,
   the only solver-axi kinetics that has met a mark) is the same law as the oracle's classified M1
   only where M1's two laws coincide; at -8 C they agree within 2.5%. Reported only: -6 C,
   `sigma_inf` 0.00906, 500 to 2000 sites (case A), where the laws differ 2.4-fold and no uniform
   arm is matched. "Compact" is read as `0.5 <= c/a_c <= 2` at every oracle update in the
   interval, `c/a_c` as the probe defines it (half-length over the WP1 equal-area circumradius of
   the central layer); the protocol says this bound was set after the probe saw 0.54-0.79 (case C)
   and 0.82-1.18 (case A), so it describes the case and tests nothing.
3. **Oracle rows.** Exactly the probe's driver configuration (`v5-probe/oracle.mts`; summary
   section 0): production `LKSolver`, policy v7 or v6, M1, N48 `hexPrism`, monopole-matched, dx
   0.35 um, 101325 Pa, the 19-site seed, `cflFill` 0.1, relaxTol 1e-9, divTol 1e-7, noise 0,
   rngSeed 1, default stepping and relaxation modes, relax-then-advance as the probe. Each row
   stops at the start of the first update whose geometric mass reaches the interval's upper
   threshold, after recording it; a 17-layer cap or a contact stop before that invalidates the
   row. Five rows: case C under v7 (marked) and v6; case A under v7 and v6; and, held out, case C
   under v7 at `cflFill` 0.05, run to the case C v7 row's `t2`, read at that row's `t1` and `t2`
   (the drafter takes the time-reading rule from `v5-probe/oraclecmp.mts` and states it).
4. **Interval, start and ratio** (the probe's, `compare.mts`): `t1`, `t2` the start times of the
   first updates whose geometric mass (attached plus partial fill) reaches the two thresholds;
   solver-axi starts at `t1` from a cylinder of the oracle's geometric volume at `t1` and the
   eqarea aspect, filled by the topup rule (floor cylinder plus one uniform fill on its boundary
   cells so the start volume is exact), and grows to `t2 - t1` by event stepping with a partial last
   step (V4's end time). Ratio = solver-axi volume growth over the oracle's geometric mass growth,
   both in um3 over both halves, unrounded. Reported beside it, never as the mark: the ratio over
   the oracle's kinetic-demand integral and over its placed fill. The denominator is the
   geometric growth because the step says "mass growth", and the demand integral includes
   unapplied excess, which is not deposited ice.
5. **solver-axi rows.** Arms `uniform-facet` basal and prism (V1b's, unchanged). Grids 0.35, 0.175,
   0.0875, 0.04375 um. Intervals: case C v7, case C v6, case A v7, case A v6 (each solver-axi row
   uses its own oracle row's `t1`, `t2` and start volume). Grid and far field as the probe's
   (`compare.mts`: uniform core sized from the end crystal estimate plus a margin, stretched at
   1.1 to a monopole at 200 times the end size). Not in V5: the top-terrace arm (V4's question;
   its probe values stay in the committed probe folder for January).
6. **Mark and verdict.** V5 is met when both case C v7 uniform arms at 0.04375 um have
   `|ratio - 1| <= 0.10` (inclusive, unrounded), the case C oracle row is compact by item 2, every
   check passes on every row and every control fails. Otherwise unmet: a miss is recorded with its
   number and cause, nothing is tuned. Reported, not deciding: every other row's ratio; the
   literal reading at 0.35 um; solver-axi's grid error as the difference between 0.0875 and
   0.04375 um per arm, the increments and the observed orders (no Richardson step: the order,
   about 0.6 to 0.8 in the probe, is not established); and an estimate of the oracle's error for
   this case, `oracle dm / solver-axi dm - 1` at the finest grid, with the known terms beside it
   (solver-axi's remaining grid error, the stepping row, the hexagon-to-cylinder shape factor of
   about +1.5% to +2% from `shapefactor.log`), labelled an estimate. As V1b item 6 says of its
   rows, the probe already reads the marked rows inside 10%, so the mark checks the committed
   harness against the probe's expectation; it is not a new measurement.
7. **Probe agreement** (implementation check, not a forecast): each oracle row reproduces the
   probe's per-update time and geometric mass bit for bit up to its stop (probe runs e2, p5, p1,
   p2; this also checks that WP3 left the default path byte-stable). Each solver-axi row the probe
   ran matches the probe's ratio within 0.1 percentage points (V1b's standard); a larger
   difference is diagnosed before the table is read, both values reported. Name the probe file
   each row is compared with.
8. **Forecasts** cover only rows no scratch run has seen. Placeholder numbers F5a, F5b, ... (the
   author renumbers after V4's registration). One hits only when every clause holds on every row
   it names, counting a row only when every solve converged. Proposed set (the drafter sets the
   ranges from the probe, with the basis column):
   - The held-out cfl 0.05 row: its geometric growth over case C v7's `[t1, t2]` exceeds the cfl
     0.1 row's by 2.0% to 4.0%, and its demand integral by 0.5% to 2.0%.
   - Against that row's growth, both case C v7 uniform arms read below 0.90 at 0.35 um and inside
     0.95 to 1.02 at 0.04375 um (the literal reading's dependence on the oracle's stepping).
   - The v6 rows at 0.04375 um (the probe stopped at 0.0875): case C both arms 1.15 to 1.21; case
     A basal 1.38 to 1.44, prism 1.12 to 1.17.
   - Cost: every row under an hour; the roster's core-hours under a stated number.
9. **Checks** (V1b item 8's numbers where they apply, on every solver-axi row: 1, 2, 3, 7, 8, 9,
   and 11 because V5 changes solver-axi source, item 11 below). New, each with Rule 14A's answer
   in one line:
   - S. The topup start's volume equals the oracle's geometric volume at `t1` within 1e-12
     relative, and its radius and half-length follow the rule.
   - O1. Oracle ledger identity at every recorded update: attached plus partial equals seed plus
     placed fill plus hole-fill deficit within 1e-12 relative (probe: agreement at rounding).
   - O2. Every relaxation met both the residual and divergence tolerances; no zero-crossing throw;
     no contact stop before the upper threshold.
   - O3. Compactness, item 2, recomputed from the published shape records.
   - O4. Mode record: every oracle row records stepping `fill-cfl` and relaxation `plain` (or
     WP3's committed names for the default modes), and the table refuses to compare rows whose
     modes differ (decision 0063 item 5).
   - O5. No test hook: the published constructor options of every oracle row contain no
     `testMode`, override or extra seed key, and the seed has 19 sites (decision 0063 item 4,
     lesson D3).
   - R. The table recomputes every ratio, mass and time from the published row records (Rule 9)
     and refuses to assemble while any registered row or check is missing.
   Controls, executed: (a) the centre-fill start at 0.35 and 0.175 um, case C v7, both arms, must
   fail check S (its start mass misses by several percent in the probe), and its ratios are
   reported as the start-rule sensitivity; (b) one constant-arm row at `alphaHK` 1 over case C
   v7's interval at 0.04375 um must read outside the mark: it shows the comparison sees the
   kinetic resistance (kinetic share 0.34 to 0.38, `regime.log`) at the marked grid; (c) by module
   replacement in a test, an oracle mass reading that leaves out the partial fill must fail O1.
10. **Costs.** From the probe (non-transferable, Rule 11): oracle rows 393 to 877 s to their upper
    thresholds at N48, the cfl 0.05 row about 1.5 times its cfl 0.1 row; solver-axi 0.04375 um at
    6-8 min per arm for case A and 14-19 min for case C. Rows run as independent processes, at
    most four at once (state it); every row under the one-hour rule, so no resume code. The
    results page records host, Node version, actual concurrency, each row's wall time and the
    exact commands.
11. **Package.** `solver-axi/src`: `GrowthProblem` gains an optional initial partial fill (opt-in;
    absent means today's zeros and today's bytes), the only solver change V5 needs; V4's end time
    is reused, so V5 is built after V4's code is committed. The source still imports only
    `@vcc/core` and its own files. Harness `verification/axisymmetric/`: `--set v5` for `rows` and
    `table`; a new oracle driver module (the only harness file that imports `@vcc/solver-cpu`);
    the start rule, interval and ratio; checks; the V5 table. Tests: the initial-fill seam (zeros
    path byte-identical; a nonzero start fill grows and completes under the ledger); the start
    rule's exact volume; interval selection, ratio recomputation, compactness and the verdict on
    constructed records; control (c). Rows to the ignored `out/phase10-axisymmetric-v5/`; table,
    row records (oracle per-update records included if small; otherwise digests, with the size
    stated), logs, receipt, review and results page to `evidence/phase10-axisymmetric-v5/`,
    pinned; the probe and challenge folders committed and pinned with the registration. Bulk
    snapshots stay in `out/` with digests in the row records (Rule 15, as V1 and V1b fields). The
    drafter checks `runner/test/suite-integrity.test.ts` for any floor a new test file moves.
12. **Execution.** After V4's code is committed: the seam and tests; check 11; oracle rows; solver-
    axi rows; the table; the results page; one non-author review (G4's, with V4's if both are
    ready); exact `npm.cmd test`. V5's table by Dec 22; G4 reads it on Dec 24. Give the command
    block as V1b item 10 does.
13. **Not in V5:** shapes beyond the start (the oracle's corner nuclei and solver-axi's shallow
    basal hollows are not compared); a second seed, domain size or N64 (the probe measured the
    domain at -6 C as 0.2% of growth); oracle rows in WP3's event or accelerated modes (never
    compared across modes silently; a January item if WP3 is accepted); finer oracle cells
    (decision 0063 forecloses fine-grid rows on the existing stepping); latent heat; any physical
    claim. Everything is numerics verification and development evidence.
14. **Plan changes the drafter lists for the author** (short, one line each, for the plan's Plan
    changes entry): the reading in item 1; the marked case and compactness bound in item 2; the
    denominator in item 4; case A reported only; the top-terrace arm left out.

## Style

Plain English, short sentences, the plan's register. Numbers copied from named files with their
path. Rule 7: write `alphaHK`, never a bare Greek name, in identifiers and prose; no bare `beta`.
Never `Math.random()`.

# Plan — Phase 10 two-month program: measure the instrument, then reach measurements

- **Phase:** Phase 10 — Continuing exploration toward multiple promising leads (decision 0062), with the scope added by decision 0063
- **Status:** complete 2026-12-08: at G6, decided early, the maker counted leads 2 to 4 and closed Phase 10 (gates table; Plan changes)
- **Started:** 2026-11-29 (session 1 began the evening before the dated schedule, which still counts from Monday 2026-11-30)
- **Last touched:** 2026-12-08 by Claude Opus 5.5 (local session 1)

Decision [0063](../decisions/0063-adopt-phase10-instrument-and-measurement-program.md) carries the
charter amendment this plan depends on. The maker accepted it on 2026-11-29, which put the charter
at v1.32 and opened every work package. The plan as the cloud planning session wrote it, before any
of the changes listed under [Plan changes](#plan-changes), is commit `536f757`.

## Goal

From 2026-11-30 to 2027-01-31 Phase 10 exploration runs as one bounded program that earns three
numbers an outside scientist can check:

1. the error of the 3D oracle's vapor transport against closed-form answers;
2. the error of the published attachment kinetics, unadjusted, against measured growth
   histories in the Phase 8B corpus (a fitted arm, where one appears, is a labelled descriptive
   baseline and is reported separately);
3. the range of supersaturation over which a hollow survives a step down, on a grid that resolves
   the kinetic length, against a control grown at the lower value throughout. *Dropped at G4 on
   2026-12-01 with WP5b:* hollow depth under the design note's rule did not converge (V4), so
   January asks which rule for stepped surfaces converges instead (Plan changes).

Three recorded facts motivate it. Phase 9 checked the permanent operators against all 51
selections and authorized zero solver runs and zero scores, because `LibbrechtKinetics` lacked the
needed support or substrate, initial geometry and related maps
([guide, permanent controls](../phase9-model-development-guide.md)). The August package refused
its static 3D check for lack of an independent spatial reference
([refusal](../../evidence/phase10-numerical-verification-v1/c0v-static-reference-refusal.json)).
The exploration since then has studied openings a few cells wide on 0.35 µm cells, above the
kinetic length of about 0.14 µm. All 420 losses of original signed-plane openings in the 393
reconstructed histories ended when the geometric hole-fill rule attached the central cell in that
same layer. At the interim observation of the four fine rows, which use a 5 s preparation, the
coarse width-3 against width-4 split between survival and loss did not carry across, although
halving the timestep preserved the endpoint class in all 72 pairs
([review, November 26](phase10-review-nov26.md)). Read in full on 2026-12-06, the four fine
endpoints reproduce that split at neither seed thickness (WP0).
Each is a property of the instrument, so December changes the instrument and runs the WP2 sphere
comparison, and January asks the resolved-geometry science questions. (G4 narrowed January on
2026-12-01 to one question about the instrument, which rule for stepped surfaces converges; Plan
changes.) Once this lands, every later 3D result carries a stated numerical error, the
project has its first scores of the published attachment kinetics against measured growth
histories (Phase 9 scored bulk-transfer rules on six of them and ran no solver), and the warm
history lead is stated as a quantity a laboratory could test.

## Done when

The governing milestone is Phase 10. Its charter criterion, verbatim and unchanged by this plan:

> Done when the maker accepts multiple distinct promising model-development leads, each supported by a named matched comparison, a result with its scope and uncertainty, the numerical, representation and observation checks relevant to that result (or a specifically recorded unresolved check), and a concrete next discriminating experiment. Repeated configurations of one effect do not count as separate leads. Current candidates do not close the phase automatically; the maker's portfolio review decides when enough leads are promising. This criterion creates no automatic gate or quantitative-validation label.

This plan is done when each gate below has its tracked artifact, or a dated record of why it has
none, and the portfolio review is in front of the maker on 2027-01-29. A gate is one decision made
from one table on one day. A late number is reported on the gate date; the gate does not slide
silently.

| Gate | Date | Measured quantity | Rule |
|---|---|---|---|
| G1 | 2026-12-04 | Equal-history MSE of the M1 kinetic sphere on the six registered levitation histories | No threshold; this measures the model. Both facet scores are read. From 20 to 50 the cold regime becomes a named lead. Under 5 the forecast below is wrong and the Phase 9 reading of this family is revised. At 87 or above, check the comparator before concluding anything. **Reported 2026-11-29: 43.61 and 29.55; the cold regime is a named lead** ([results page](../../evidence/phase10-kinetic-sphere-v1/README.md)). |
| G2 | 2026-12-11 | Relative error of the 3D oracle's total vapor flux in K1–K4 | Pass at 5% at the marked resolutions of the diffusion-limited cases (K1 at 12 cells, K2 at 8 cells on the short axis, K3) and under 1% domain change in K4. Above 10% at a marked resolution, stop 3D science for a repair of at most one week. From 5% to 10%, no stop: the error is recorded and every later 3D result carries it. Read on both totals of the [WP1 protocol](#wp1-protocol-registered-2026-11-30-before-any-harness-code-or-solve); the verdict at each mark is the worse of the two. **Reported 2026-11-30: at the six marks the transport total is +4.3% to +8.2% and the growth total -31.6% to -18.2%; by the registered rule G2 reads stop for repair. The decision is the maker's** ([results page](../../evidence/phase10-known-answer-v1/README.md)). **Decided 2026-11-30 on the WP1b table: G2 does not pass.** Under `balance-hv-facet-v7` the six marks read +4.3% to +8.2% on its single total, so the band is recorded and nothing stops, and two K4 pairs change by more than one point. The maker took the reading as computed; every later 3D result carries its policy's recorded error, and WP8 stays closed ([results](../../evidence/phase10-known-answer-balance-v1/README.md); Plan changes). |
| G3 | 2026-12-18 | Wall-time ratio, sweep counts and field agreement of the accelerated oracle on three archived N64 rows; the ratio is the one decision 0065's test (ii) defines, total plain over total accelerated wall time | Field difference at most 1e-6 of the far-field value. The ratio opens nothing while G2 has not passed (test (ii)); with G2 passed, a ratio of 10 or more opens WP8. Under 3, stop optimizing. From 3 to 10, WP8 stays closed unless the maker opens it. **Reported 2026-12-01, early, from WP3's committed table:** on test (ii)'s three archived N64 rows plain over accelerated relaxation wall time is 6.464029465563995 (202.1 s over 31.3 s, 157 relaxations each) and plain over accelerated sweeps 17.09; accelerated and plain fields agree within 5.3e-10 of `sigmaInfinity` at every matched tick, and the plain runs reproduce the archived batches. The six timing runs shared the host, and contention, if it acted, lowers the ratio. The ratio lies from 3 to under 10 and G2 has not passed, so it opens nothing: WP8 stays closed unless the maker opens it. Test (iii) did not match on c00625, so K5 waits for the maker ([WP3 results](../../evidence/phase10-oracle-modes-v1/README.md), with its one non-author review, G3's). **K5 ran on 2026-12-06 after the maker's "Yes, run K5":** `k5-v7` meets its time-to-size check (e = +0.0317), and its matched v6 control stopped at the contact guard before reaching size ([K5 results](../../evidence/phase10-known-answer-growth-v1/README.md)). The maker accepted it as read the same day. |
| G4 | 2026-12-24 | Axisymmetric solver: V1–V3 errors, V4 grid convergence, V5 cross-check | V1–V3 at their marks. V4 converged means the two finest grids differ by under 5%. Not converged: January narrows as WP4 states. **Reported 2026-12-01, early, from the four committed tables: V1–V3 are not all at their marks, V4 reads "not converged" and V5 is met.** V1 growing at 16 cells per radius reads +2.50% and +3.27% against 2%, while V2 and V3 are met and V1b is met at 32 cells ([V1–V3](../../evidence/phase10-axisymmetric-v1/README.md), [V1b](../../evidence/phase10-axisymmetric-v1b/README.md)). Hollow depth differs by 18.69% between 0.1 and 0.05 µm at 8 s, while `L`, `R0` and the control pass ([V4](../../evidence/phase10-axisymmetric-v4/README.md)). On marked case C v7 (-8 C) at 0.04375 µm, `solver-axi`'s `uniform-facet` arms grow 1.0242 and 1.0154 of the oracle's geometric mass growth ([V5](../../evidence/phase10-axisymmetric-v5/README.md)); V5 does not test the rule V4 found not to converge, "matched cross-check" is the agent's reading, and an overrule of the marked case could make V5 unmet (case A's basal arm reads 1.138). By the rule January narrows as WP4 states: WP5 and WP6 are dropped by name and January holds one question, which rule for stepped surfaces converges (Plan changes). K5, which was to report with G4, is decided at G3 (WP3 item 10 step 6). One non-author gate review found no blocker ([review](../../evidence/phase10-gate-g4/review.md)). |
| G5 | 2027-01-15 | The stepped-surface question's candidate rules (re-targeted at G4 on 2026-12-01; it read each WP5 comparison before, Plan changes) | Each candidate rule the question's protocol registers is read "converged", "not converged" or "not read" by the converged test and thresholds that protocol registers, with its grid error, or dropped by name. Unfinished candidates are cut, not extended. A rule that converges is reported to G6 as a numerical finding, not a lead and not a physical identification. **Reported 2026-12-01, early, from January's committed table: both registered candidates read "not converged".** Between 0.1 and 0.05 µm at 8 s hollow depth differs by 16.13% under `all-top` and 35.84% under `slope`, with `L` at 5.72% and 10.44%; grid error at 8 s, `D`'s increments 0.4519, 0.4506 and 0.4341 µm under `all-top` and 0.1207, 0.4266 and 0.8035 µm under `slope`, measured, not extrapolated. The floor arm and the second window are dropped by name, untriggered. No registered rule converges: a numerical finding for G6 about these lattice rules in `solver-axi`, not a lead ([results](../../evidence/phase10-axisymmetric-jan/README.md), [review](../../evidence/phase10-axisymmetric-jan/review.md)). |
| G6 | 2027-01-29 | The portfolio | The maker decides which leads count and whether Phase 10 closes. **Ready to read since 2026-12-06:** the [portfolio review](../reviews/phase10-portfolio-review-g6.md), amended four times that day (for lead 2's saved-field read, the levitation-conditions correction, WP0's missed prediction and lead 1's blocks A and B), recommends counting leads 2 to 4 and closing; lead 1 narrows to "representation/seed", as registered before the read ([WP0 results](../../evidence/phase10-wp0-fine-endpoints-v1/README.md)). Blocks A and B leave that unchanged: block A's prediction is missed and block B's is met ([results](../../evidence/phase10-lead1-blocks-ab-v1/README.md)). Lead 2's read reads "row- or stage-dependent" at entry states ([results](../../evidence/phase10-lead2-saved-field/README.md)). **Decided 2026-12-08, early, by the maker:** asked "Decide G6 now instead of on 2027-01-29?", the maker answered "Count 2–4 and close". Leads 2 to 4 (cold core/tip lag, facet competition, environment-history head start) count as promising model-development leads, each with the unresolved checks the review records under it, and Phase 10 closes under its charter criterion. Lead 1 stays narrowed, and leads 5 to 8 stay "not yet a lead" and are not counted. Every lead stays development evidence: no validation, held-out credit or physical identification. No Phase 11 opens, Phase 7 stays on hold, and what follows is the maker's charter decision (Plan changes). |

## Approach

**Three reference tiers.** The one-dimensional sphere
([`spherical-reference.ts`](../../solver-cpu/src/spherical-reference.ts)), which is exact for a
steady sphere with a constant attachment coefficient, checks a new axisymmetric
solver, the axisymmetric solver reaches measurement geometries and cells below the kinetic length,
and the 3D oracle keeps six-fold structure. Each tier is checked against the one below it on a case
both can run. The axisymmetric solver is a reference tier. It is not a product solver and it never
replaces the oracle. For nucleation-limited kinetics that file gives a self-consistent fixed point
which it labels a physical reference and not an accuracy check, and it holds no time-dependent
solution, so a radius history (V1, K5) is its growth velocity integrated in time.

**Why an axisymmetric solver.** A mirror plane is a substrate, a long shaft is a needle and a ball
is a frozen droplet. Those geometries cover 26 of the 51 Phase 8B records: 16 levitation
histories, six supported-plate series at -15 C and four needle series at -5 C. In two dimensions a
cell of 0.05 to 0.1 µm at crystal sizes of 100 µm is affordable; the same resolution in 3D is not.
The source's own quantitative comparison used a two-dimensional cylindrical model with adjusted
parameters ([extracts, section 8](../../research/libbrecht-papers-extracts.md)); this program runs
that geometry with the published kinetics unadjusted in its primary arms.

**Fixing the oracle is not an alternative to the new solver.** WP3 is cheap and makes 3D usable for
the questions only 3D can answer. WP4 is what reaches measurements.

**Vertical slice first (Rule 14B).** The first deliverable is the G1 score. Its shortest meaningful
check: with kinetics switched off, the new comparator reproduces the registered continuum value
87.45272 from
[`phase9-dbt-six-history-development-v3`](../../evidence/phase9-dbt-six-history-development-v3/report.json)
to its seven published digits. No shared infrastructure is built before that number exists.

**Opt-in numerics.** Every new oracle mode (accelerated relaxation, event stepping) is an explicit
option. The default path, existing checkpoints and all archived evidence stay byte-stable, and the
existing stepping remains the control. New modes are accepted against a reference by a stated
tolerance, as decision 0063 records. Bitwise claims stay limited to the pinned float64 oracle in
its existing default mode.

### Forecasts registered before any run

These are planning-session calculations, not project artifacts. Forecasts 1–4 come from a sphere
model that replicates the formulas in `runner/src/phase9-dbt-model.ts`, adds the kinetic resistance
`1 / (rhoSat * u * r * alphaHK)` with the Hertz-Knudsen molecular speed
`u = sqrt(kB * T / (2 * pi * m))`, and uses only the five mass ratios per history transcribed in
[`research/pokrifka-2020.md`](../../research/pokrifka-2020.md) at 97 kPa. In the notation of
`core/src/libbrecht.ts` the product `rhoSat * u` equals `C_ICE * M_MOL * vKin`, because `vKin`
already contains the vapor-to-ice density ratio; that ice density is core's 930 kg/m3, not the
910 kg/m3 Phase 9 uses for the particle. WP2 supersedes these forecasts with the registered
scorer's output. Keep every row, hit or miss, and record the outcome beside it.

| # | Forecast | Confidence | Tested by | Outcome |
|---|---|---|---|---|
| F1 | The M1 kinetic sphere scores 20 to 50 on the six registered histories, against 87.45272 for the continuum | 75% | WP2, G1 | **Hit**, 2026-11-29: 43.61 (all basal) and 29.55 (all prism) |
| F2 | M1 prediction over measurement of the mass ratio at 300 s is 0.8 to 1.3 at 4% supersaturation and 1.5 to 2.3 at 17% and 28.6% | 80% | WP2 | **Hit**: 16 of 16 values inside |
| F3 | One constant `alphaHK`, fitted leave-one-history-out, lands between 0.008 and 0.0095 and beats M1 on at least 14 of the 16 histories | 80% | WP2 | **Miss**: fold constants 0.00768 to 0.00868, 15 of 16 inside; the constant beats both M1 facets on 15 of 16 |
| F4 | That constant also scores below 0.6578183, the registered leave-one-history-out rescale score (an equal-history MSE), on the six histories | 55% | WP2 | **Hit**: 0.395429 |
| F5 | The oracle's flux error is 1 to 5% for diffusion-limited shapes 12 cells in radius | 70% | WP1, G2 | **Miss**, 2026-11-30: transport total inside for 3 of 6 marked rows (+4.3% to +8.2%); growth total, recorded beside it, -31.6% to -18.2% |
| F6 | A kinetics-limited lattice ball (`alphaHK` 0.01) shows a flux bias of 10 to 40% | 65% | WP1 | **Hit**: transport total +28.3%; growth total, recorded beside it, -11.8% |
| F7 | Accelerated relaxation needs 10 to 30 times fewer sweeps at N64 | 65% | WP3, G3 | **Hit**, 2026-12-01: 17.09 ([WP3 results](../../evidence/phase10-oracle-modes-v1/README.md)) |
| F8 | The axisymmetric solver passes V1–V3 at the stated marks | 85% | WP4 | **Miss**, 2026-12-01 V1–V3 table (G4 reads it on 2026-12-24): V1 growing at 16 cells reads +2.50% and +3.27% against 2%; V2 and V3 met ([results](../../evidence/phase10-axisymmetric-v1/README.md)) |
| F9 | Hollow depth converges only at cells of 0.1 µm or smaller | 60% | WP4, G4 | **Miss**, 2026-12-01: hollow depth's pair from 0.1 to 0.05 µm at 8 s is 18.69% ([V4 results](../../evidence/phase10-axisymmetric-v4/README.md)) |
| F10 | Faceted levitation runs land within 15% of the sphere bracket | 75% | WP5a | **Not tested**: WP5 dropped by name at G4, 2026-12-01 |
| F11 | A hollow deeper than its width survives a twofold step down in supersaturation | 60% | WP5b | **Not tested**: WP5 dropped by name at G4 |
| F12 | Neither M1 nor the no-dip set reproduces the onset of fast edge growth in the -15 C plates | 55% | WP5c | **Not tested**: WP5 dropped by name at G4 |
| F13 | The transport total of the radius-12 ball at `alphaHK` 1 is 3% to 8% above its reference | 70% | WP1, G2 | **Hit**: +7.0% |
| F14 | For that ball the growth total is 0.65 to 0.90 of the transport total | 70% | WP1, G2 | **Miss**: 0.639 |
| F15 | At `alphaHK` 0.01 the radius-12 ball's transport total is 20% to 45% high and its growth total 5% to 20% low | 70% | WP1 | **Hit**: +28.3% and -11.8% |
| F16 | In every K4 pair the transport error changes by under 1 percentage point | 75% | WP1, G2 | **Miss**: 6 of 12 pairs; with each row's cavity term removed the largest change is 0.19 points |
| F17 | The published prism fit is within 2% of this program's own Monte Carlo capacitance at the three marked aspect ratios | 80% | WP1 | **Hit**: +0.23% to +0.37% at the three marked prisms |
| F18 | Under the balance policy of proposed decision 0064, on the 23 rows its design probe did not run, growth over transport is 1 to within 1e-6 as the harness reads them | 97% | WP1b | **Hit**: largest deviation 1.3e-9 over the 23 rows ([results](../../evidence/phase10-known-answer-balance-v1/README.md)) |
| F19 | Under that policy the four unprobed marks read: oblate 32:8, plate (25, 13) and column (7, 61) within 5%, prolate 8:32 between 5% and 10%. With the two probe-known marks (ball +5.004%, block +8.16%) `gateG2.worstBand` reads `recorded` | 90% | WP1b, G2 | **Hit**: +4.26%, +4.29%, +4.87%; prolate +5.92%; worst band `recorded` |
| F20 | On each of the ten unprobed perfect-absorber rows the single total is the row's present transport error less 0.00 to 0.15 percentage points | 85% | WP1b | **Hit**: 0.010 to 0.048 points |
| F21 | Ball of radius 24 at `alphaHK` 1 reads +2.5% to +3.4% | 70% | WP1b | **Hit**: +2.86% |
| F22 | At `alphaHK` 0.1 the ball of radius 12 reads +1% to +5% and the ball of radius 24 reads -1% to +3.5% | 60% | WP1b | **Hit**: +1.72% and +0.21% |
| F23 | Ball of radius 24 at `alphaHK` 0.01 reads -9% to -2% | 60% | WP1b | **Hit**: -5.59% |
| F24 | K4: at least nine of the twelve pairs change by under one point and the block (7, 15) pair does not, so `gateG2.verdict` reads `domain-change-above-one-point`, neither a pass nor a stop | 65% | WP1b | **Hit**: 10 of 12 pairs; block pair -1.32 points; verdict as forecast |
| F25 | In unit tests on a pit and on grooves one and two layers thick no boundary pixel has negative exchange and none removes vapor without credit | 97% | WP1b unit tests | **Hit**: the identity tests on all four bodies and the per-body fill checks pass in the exact full suites at `c47bf12` and `c3f2512` |
| F26 | K5, if it runs under that policy at `alphaHK` 0.1 on a ball that stays compact, meets its registered check, time to size within 10% | 65% | K5 under WP3 | **Hit**, 2026-12-06: `k5-v7` stops at `target`, mean boundary area 0.916, e +0.0317 ([K5 results](../../evidence/phase10-known-answer-growth-v1/README.md)) |
| F27 | The two held-out kinetic spheres, `v1h-20-a0p01` and `v1h-40-a0p01`, are each within 0.5% of their reference | 70% | WP4 | **Hit**, 2026-12-01: +0.1489% and +0.0895%. Under item 3 as first registered both rows end in the named failure, so it misses by the convergence clause added that day; without the clause both are inside (Plan changes) |
| F28 | In `v1g-16-a0p1` and `v1g-16-a0p01` the event-averaged uptake over the completed-volume sphere's is 0.99 to 1.01 | 70% | WP4 | **Hit**: 1.000039 and 1.002396. Under item 3 as first registered both rows stop at their first solve and it misses |
| F29 | The 46 V1–V3 rows take under one core-hour together and none over ten minutes | 90% | WP4 | **Hit**: 148.3 s in all, longest 62.3 s |
| F30 | Under proposed decision 0065, its test (i) passes for both policies in all three cases | 75% | WP3 | **Hit**, 2026-12-01: 6 of 6 cases |
| F31 | In that record's test (iii) the exact-4.375 s event-stepping run repeats the nine shared post-switch groups and attaches the 24-site lateral group tenth | 70% | WP3 | **Miss**: it repeats the nine, then attaches a 12-cell axial group tenth, 28 ms before the 24-site lateral group |
| F32 | In G3 accelerated and plain fields agree within 1e-6 of `sigmaInfinity` at every matched tick | 85% | WP3, G3 | **Hit**: largest difference 5.3e-10 |
| F33 | With that record's zero-crossing completion on, all three retained failure checkpoints complete the failing relaxation and the next cycle, every check passing | 85% | WP3 | **Hit**: 3 of 3 |
| F34 | The four held-out static V1b spheres, `v1bhs-24` and `v1bhs-48` at both facets, are each within 0.25% of their reference | 85% | WP4 | **Hit**, 2026-12-01: -0.1073%, -0.0571%, -0.0823% and -0.0830% ([results](../../evidence/phase10-axisymmetric-v1b/README.md)) |
| F35 | `v1bhg-24-basal` reads +1.55% to +1.85% and `v1bhg-24-prism` +1.10% to +1.40% | 70% | WP4 | **Hit**: +1.6862% and +1.1865% |
| F36 | Every Newton solve of the six held-out V1b rows meets the outer test within 10 Newton steps | 85% | WP4 | **Hit**: at most 7 steps |
| F37 | G3's wall ratio, total plain over total accelerated relaxation wall time on test (ii)'s three rows, lies in 3 to 10 | 70% | WP3, G3 | **Hit**: 6.464 |
| F38 | In test (iii) the c00625 row matches its matched run's order, apart from ties | 75% | WP3 | **Miss**: at the tenth post-switch group the archive attaches the 24-site lateral group first; the run's 12-cell axial group, 58 ms earlier there, falls outside the archive's window |
| F39 | The verdict arm's hollow depth differs between 0.1 and 0.05 µm at 8 s by 5% or more, so V4 reads not converged | 90% | WP4, G4 | **Hit**, 2026-12-01: 18.69% |
| F40 | `v4t-0p05` at 8 s reads `L` 6.80 to 7.00 µm, `D` 2.10 to 2.45 µm and `R0` 3.00 to 3.06 µm | 75% | WP4 | **Hit**: `L` 6.9205, `D` 2.2704, `R0` 3.0300 µm |
| F41 | The constant control's `L - 4 µm` differs between 0.1 and 0.05 µm at 8 s by under 5% and its `R0 - 2 µm` by under 1%; its `L` by under 1.5% and its `R0` by under 0.5% | 80% | WP4 | **Hit**: 1.03%, 0.056%, 0.24% and 0.018% |
| F42 | The `uniform-facet` diagnostic converges at 8 s by V4's rule | 70% | WP4 | **Hit**: `L` 0.22%, `R0` -0.17%, `D` 3.47% |
| F43 | `v4d-0p1` reads within 0.1% of `v4t-0p1` in `L`, `R0` and `V`, and within 0.5% in `D` | 75% | WP4 | **Hit**: 0.0023%, 0.0030%, 0.0084% and 0.0079% |
| F44 | The rim top's width at 0.05 µm, time-weighted over 4 to 8 s, lies in 3.0 to 5.0 cells | 80% | WP4 | **Hit**: 3.85 cells |
| F45 | Every V4 row takes under one hour, and the thirteen take under 2.5 core-hours | 85% | WP4 | **Hit**: longest 1,879.9 s; 1.422 core-hours |
| F46 | Read from an equal start, the cfl 0.05 oracle row's growth over case C v7's interval differs from the cfl 0.1 row's by +1.0% to +3.5% (geometric) and -0.5% to +1.0% (kinetic demand) | 70% | WP4 | **Hit**, 2026-12-01: +2.888% and +0.534% ([V5 results](../../evidence/phase10-axisymmetric-v5/README.md)) |
| F47 | Against that growth, both case C v7 uniform arms read below 0.90 at 0.35 µm and 0.95 to 1.02 at 0.04375 µm | 65% | WP4 | **Hit**: 0.8865 and 0.8788; 0.9954 and 0.9869 |
| F48 | The case C v6 uniform arms at 0.04375 µm each read 1.15 to 1.20 | 80% | WP4 | **Hit**: 1.1756 and 1.1654 |
| F49 | The case A v6 uniform arms at 0.04375 µm read 1.38 to 1.44 (basal) and 1.12 to 1.17 (prism) | 75% | WP4 | **Hit**: 1.4058 and 1.1447 |
| F50 | Every V5 row takes under one hour, and the 42 take under 4 core-hours | 80% | WP4 | **Hit**: longest 1,264.4 s; 2.566 core-hours |
| F51 | `all-top` reads "not converged" by V4's test: its `D` pair between 0.1 and 0.05 µm at 8 s is 5% or more | 90% | WP4, G5 | **Hit**, 2026-12-01: 16.13% ([January results](../../evidence/phase10-axisymmetric-jan/README.md)) |
| F52 | `jat-0p05`'s pairs at 8 s: `D` 12% to 20%, `L - 4 µm` 10% to 18%, `H0 - 4 µm` -12% to -1% | 55% | WP4 | **Hit**: 16.13%, 13.10% and -7.03% |
| F53 | `slope` reads "not converged": its `D` pair is 5% or more | 85% | WP4, G5 | **Hit**: 35.84% |
| F54 | `jsl-0p05`'s pairs at 8 s: `D` 10% to 45%, `L - 4 µm` 8% to 35%, `H0 - 4 µm` -12% to -2% | 55% | WP4 | **Miss**, 2 of 3 clauses: `D` 35.84% and `L - 4 µm` 25.30% inside; `H0 - 4 µm` -16.36% |
| F55 | `jsl-0p05`'s facet-law cells (`g` under 0.1), time-weighted over 4 to 8 s, are 1% to 15% of its facing cells | 70% | WP4 | **Hit**: 11.29% |
| F56 | The rim top's width at 0.05 µm, time-weighted over 4 to 8 s: `jat` 0.15 to 0.25 µm, `jsl` 0.20 to 0.60 µm | 60% | WP4 | **Hit**: 0.192 and 0.266 µm |
| F57 | Neither conditional January arm is triggered | 85% | WP4 | **Hit**: neither triggered |
| F58 | Every registered January row takes under one hour, and the twenty under 3.5 core-hours | 85% | WP4 | **Hit**: longest 2,003.9 s (`v4t-0p05`); 9,224.6 s, 2.562 core-hours |
| F59 | `corner-basal` reads "not converged": its `D` pair between 0.1 and 0.05 µm at 8 s is 5% or more | 90% | WP4, G6 | **Hit**, 2026-12-05: 20.28% ([follow-up results](../../evidence/phase10-axisymmetric-corner/README.md)) |
| F60 | `fcb-0p05`'s pairs at 8 s: `D` 10% to 30%, `L - 4 µm` 8% to 24%, `H0 - 4 µm` -12% to -3% | 55% | WP4 | **Hit**: 20.28%, 14.63% and -9.08% |
| F61 | The follow-up's isolation reading is "like all-top" | 60% | WP4, G6 | **Hit**: "like all-top" on all three pairs |
| F62 | `fcb-0p05`: no concave cell at any solve, a kink cell at every solve between 4 and 8 s, and 15 to 40 kink cells a solve over 4 to 8 s | 80% | WP4 | **Hit**: no concave cell; a kink cell at 1,659 of 1,659 solves; 26.84 kink cells a solve |
| F63 | Every registered follow-up row takes under one hour, and the twenty-four under 4 core-hours | 85% | WP4 | **Hit**: longest 1,806.0 s (`v4t-0p05`); 10,002.7 s, 2.779 core-hours |
| F64 | At h1-prism-only's and h1-both's stage snapshots e33 (tip 16) and e37 (tip 18), the tip side's open cells have a higher mean `sigmaOpp` than the lag's (lead 2 protocol, item 3) | 75% | WP7 | **Hit**, 4 of 4: S_P 0.00700079 to 0.00783215 against S_L 0.00630258 to 0.00733220; expected from entry geometry, not evidence about lead 2 |
| F65 | At those four snapshots the tip side's rule-zero share (class [10] or an empty opposing mask) exceeds the lag's | 65% | WP7 | **Hit**, 4 of 4: 0.667 against 0.455 and 0.462; expected from entry geometry, not evidence about lead 2 |
| F66 | None of those four reads "conductance term dominates" | 70% | WP7, G6 | **Hit**, 4 of 4: all read "vapor term dominates"; every open cell on both sides is rough, so W is zero to rounding, not negative as the basis expected |
| F67 | h1-prism-only and h1-both read the same at each stage, tip 16 and tip 18 | 85% | WP7, G6 | **Hit**, 2 of 2: "vapor term dominates" at both tips |
| F68 | h3-neither reads "not available" or "no lagging ring" at tip 18 | 90% | WP7 | **Hit**: "no lagging ring" at e53, gap 0, 1.212 s after entry |
| F69 | Both K5 arms stop at `target` ([K5 protocol](#k5-protocol-growing-ball-registered-2026-12-06-before-any-k5-code), item 4) | 80% | K5 | **Miss**: `k5-v6` stops at `domain-contact` at R_m 17.607 |
| F70 | `k5-v7`'s time-to-size error e lies from -0.02 to +0.07 | 65% | K5 | **Hit**: +0.0317 |
| F71 | `k5-v6`'s e is above +0.10, outside the check | 95% | K5 | **Not tested**: `k5-v6` has no e |
| F72 | `k5-v6`'s e lies from +0.25 to +0.45 | 70% | K5 | **Not tested**: `k5-v6` has no e; its history e at R_m 9 to 15, +0.377 to +0.430, is not the marked quantity |
| F73 | Both arms' time-weighted mean boundary area over the sphere is at most 1.2 (item 5) | 70% | K5 | **Hit**: 0.916 and 0.972 |
| F74 | Both arms reach `target` at half extent 40, each under the 24-hour cap | 70% | K5 | **Miss**: `k5-v6` stops at `domain-contact`; run wall times 5,041.6 s and 4,422.8 s |
| F75 | In both arms the attached set is exactly D6h-invariant at every shape readout | 90% | K5 | **Hit** |
| F76 | In both K5 arms every row's ledger residual is within its first-order rounding bound (K5 entry of Plan changes, ledger reading) | 95% | K5 | **Hit**: at most 1.10% and 1.06% of the bound |
| F77 | At least one K5 arm's largest ledger residual exceeds item 5's registered 1e-9 sites | 90% | K5 | **Hit**: 1.46e-8 and 4.87e-9 sites |
| F78 | Block C's prediction is met: both fine thicknesses read "same direction" on all three faces ([WP0 closeout protocol](#wp0-closeout-protocol-fine-endpoint-table-registered-2026-12-06-before-any-fine-row-result-is-read), item 5). Written with the November 26 interim in view: the narrower width's advantage carried, but the central-fill face or a tie at depth 0 can still miss | 45% | WP0 | **Miss**: both thicknesses read "partial"; the local-fill face reads "none" (38 of 38 central sites attached at the switch in all four rows) and both depth faces "same" (0.3500000000000001 µm) ([results](../../evidence/phase10-wp0-fine-endpoints-v1/README.md)) |
| F79 | The coarse binary split (w6 survives at the 9.8 µm stop, w8 does not) is reproduced at neither fine thickness. Written with the interim in view, which says the split did not carry | 80% | WP0 | **Hit**: w6 keeps 8 of 8 original intervals and w8 4 of 6 at both thicknesses |
| F80 | Block A's prediction is missed: width-4 rows with an unfilled center at the switch exist, and none reads "advancing" ([WP7 lead 1 protocol](#wp7-lead-1-protocol-central-filling-blocks-a-and-b-registered-2026-12-06-before-any-block-a-or-b-result-is-read), item 5). Written with the November 12 triage in view, which reports no opening advancing more than one coarse cell in these rows; the residual is a difference between its reader and the analyzer | 85% | WP7 | **Hit**: at both temperatures the width-4 center is unfilled (0 of 14 sites attached) at the 2 and 2.25 s switches, and those four rows read "closed", largest n 0 ([results](../../evidence/phase10-lead1-blocks-ab-v1/README.md)) |
| F81 | Block B reads "met": all 12 CFL pairs share their class. Written with the triage in view; its summary states no class, and the 2.25 to 2.75 s cutoffs straddle width 4's central filling, where one update's displacement can change whether an opening exists at the switch | 45% | WP7 | **Hit**: all 12 pairs read "same class", 8 "closed" and 4 "absent at the cutoff"; the switch ages differ by -0.04007482860457445 to +0.006915941365881917 s |

Planning-session values behind F1–F4, for comparison with WP2: continuum over measurement at 300 s
is 1.8 to 2.8 (history 731b: 5.2); M1 over measurement is 0.93 to 1.23 at 4% and 1.61 to 2.22 at
17% and 28.6%; per-history constant fits are 0.0070 to 0.0111 for fifteen histories and 0.0044 for
731b; the leave-one-out constant is 0.0083 to 0.0091. A plain multiplier of about 0.45 on the
continuum fits nearly as well as the constant, so these histories alone do not separate slow
surface kinetics from a constant bias in the stated conditions.

**Marking rules for F1–F4, fixed 2026-11-29 before any kinetic arm was scored.** The forecasts did
not say which facet "the M1 sphere" means or how a range over several histories is judged. These
rules are commit `35df3eb`, made when the scorer had only reproduced the continuum value 87.45272:

- F1 is a hit when both the all-basal and the all-prism M1 six-history scores lie in 20 to 50. If
  exactly one does, the outcome is recorded as split, with both numbers.
- F2 uses the predicted over observed mass ratio at 300 s, for both facets. It is a hit when every
  value lies in 0.8 to 1.3 for the two 4% histories (724b, 724c) and in 1.5 to 2.3 for the six
  histories at 17% and 28.6% (725c, 725e, 805a, 805b, 805h, 805l). Otherwise it is a miss and the
  count inside is reported.
- F3 is a hit when all sixteen leave-one-history-out constants lie in 0.008 to 0.0095 and the
  held-out constant has a lower MSE than both M1 facets on at least 14 histories.
- F4 is a hit when those sixteen-history leave-one-out constants, scored on the six registered
  histories, give an equal-history MSE below 0.6578183. The six-only leave-one-out variant, which
  matches how the registered rescale was trained, is reported beside it and does not decide F4.
- The constant is searched on log10 from 1e-5 to 1 with the Phase 9 rescale search's scan,
  refinement and tie rule. The kinetic flux uses core's own saturation density
  (`C_ICE * M_MOL * vKin`). Results are reported with and without history 731b; the marks use all
  sixteen.

**Marking rules for F5, F6 and F13–F17, fixed 2026-11-30 before any harness code or solve.** F5
and F6 were written before the two totals of the WP1 protocol were known. Both are read on the
transport total, and the growth total is recorded beside them. F13–F17 are session 1's, from the
stencil arithmetic of the oracle map and the author, not from any solve.

- F5 is a hit when the absolute error at each of the six marked diffusion-limited rows is from 1%
  to 5%; otherwise a miss, with the count inside.
- F6 is a hit when the radius-12 ball at `alphaHK` 0.01 is 10% to 40% from its reference in either
  direction.
- F13–F15 use the K1 rows in the base domain; bounds are inclusive. F15 is a hit only when both
  parts hold.
- F16 uses the transport total of all twelve K4 pairs.
- F17 compares free-space values at the realized aspect ratios of the three marked prisms.

**Marking rules for F18–F26, fixed 2026-11-30 with proposed decision 0064, before any oracle run
under its policy.** They are session 1's, from the stencil and from a
[design probe](../../evidence/phase10-closure-design-probe-v1/README.md) that is not the oracle.
The probe ran eleven of the 34 rows under candidate rules, the marked ball and the marked block
among them, and the proposed rule and its acceptance tests were chosen afterwards. For those
eleven a re-run on the oracle confirms that the implementation reproduces the probe; it is not a
forecast. F18–F23 are for the 23 rows the probe did not run. F18 and F20 use unrounded fractions:
F20 counts a row as inside when its present transport error minus its new error lies in 0 to
0.0015 inclusive. F19 is marked on the four unprobed marks and on the field
`gateG2.worstBand`; the marked ball sits 0.004 points above the 5% line in the probe, so its
band could differ on the oracle. F21–F23 use the base-domain rows and inclusive bounds. F24 is
marked on all twelve pairs with the single total and on the field `gateG2.verdict`; every
larger-domain row is unprobed and six base rows are probe-known. F26 is marked on K5's
registered check as WP3 registers it. It closes as not tested if K5 does not run under that
policy at `alphaHK` 0.1, or if the ball does not stay compact, meaning a mean boundary area
of at most 1.2 times a compact ball's; the probe value behind it covers radius 6 to about 9.2
in a cavity. If decision 0064 is rejected, F18–F26 close as not tested.

**Marking rules for F8 and F27–F29, fixed 2026-11-30 with the
[WP4 V1–V3 protocol](#wp4-v1v3-protocol-registered-2026-11-30-before-any-solver-code), before any
solver code.** They are session 1's. A scratch probe and two reviewers' reruns, committed in
[`evidence/phase10-axisymmetric-v1/probe/`](../../evidence/phase10-axisymmetric-v1/probe/), already
ran every V1 row but the two held-out ones, every V2 row and the cylinder rows in one dimension; on
those the solver is checked against the probe (protocol item 7) and nothing is forecast. F27–F29
cover only work no scratch run has seen. A forecast hits only when every clause holds on every row
it names; otherwise it misses, with the count of clauses inside. Bounds are inclusive and errors
unrounded. F8 is marked at G4 by the protocol's item 6: a V case passes when every marked row is
within its mark, every item 8 check passes and every control fails, and a row that does not
converge or is refused leaves it unmet. The probe expects V1 growing to miss its mark at 16 cells;
if it does, F8 misses, whatever the 32-cell reading of item 6 allows next. Added 2026-12-01 with
the amendment of item 3 (Plan changes): F27 and F28 count a row as inside only when every solve it
reports converged under item 3.

**Marking rules for F30–F33, fixed 2026-11-30 with proposed decision 0065, before any WP3 code.**
They are the record's, written before any code or run; its Forecasts table gives each basis. Each
is marked on the record's test named in the table above, by that test's own pass rule, once the
protocol the record requires is committed. F32's basis is an estimate, not a measurement. If
decision 0065 is rejected, F30–F33 close as not tested; if only its item 8 is declined, F33 closes
as not tested. Marked 2026-12-01 from WP3's table
([WP3 results](../../evidence/phase10-oracle-modes-v1/README.md)): F30, F32 and F33 hit and F31
misses.

**Marking rule for F7, fixed 2026-12-01 at the acceptance of decision 0065, before any WP3 code.**
F7 had none. As that record's test (ii) says, it is marked on G3's ratio in sweeps: total plain
sweeps over total accelerated sweeps on that test's three rows, the accelerated runs' final plain
sweeps counted, with 10 to 30 a hit. As in the F27–F29 rules, bounds are inclusive and anything
else is a miss. Marked 2026-12-01 from WP3's table: 83,956 over 4,912 sweeps, 17.09, a hit.

**Marking rules for F34–F36, fixed 2026-12-01 with the
[WP4 V1b protocol](#wp4-v1b-protocol-registered-2026-12-01-before-any-v1b-code), before any V1b
code.** The design probe ran every V1b row but the six held-out ones (four static, two growing),
and the challengers reran some of the probed rows; F34 and F35 cover the held-out rows' errors and
F36 their Newton step counts. A forecast hits only when every clause holds on every row it names,
counting a row only when every solve it reports converged; otherwise it misses, with the count of
clauses inside. Bounds are inclusive and errors unrounded. If the maker holds the 32-cell reading or
the item 3 amendment, F34–F36 close as not tested.

**Marking rules for F9 and F39–F45, fixed 2026-12-01 with the [WP4 V4
protocol](#wp4-v4-protocol-registered-2026-12-01-before-any-v4-code), before any V4 code.** F9 had
none. It is a hit when `top-terrace`'s hollow depth at 8 s differs by under 5% between 0.1 and 0.05
µm, and by 5% or more between 0.2 and 0.1 µm; otherwise it is a miss. The rule follows the
forecast's words, and it is fixed after the design probe, which expects a miss. The probe ran `v4t`
with exact stepping to 8 s at 0.4, 0.2 and 0.1 µm and to 4 s at 0.05 µm. The extension ran `v4u` and
`v4k` at 0.4, 0.2 and 0.1 µm. On those rows the solver is checked against the scratch runs (protocol
item 7), and nothing is forecast except F45's cost, which includes the nine rows the scratch runs
timed. A forecast hits only when every clause holds on every row it names, counting a row only when
every solve it reports converged. Otherwise it misses, and the count of clauses inside is recorded.
Ranges are inclusive, "under" is strict and "or more" inclusive. Values are unrounded and read at 8
s, except F44's: it is read over 4 to 8 s, and it misses if the row has no rim top at any solve in
that time. F39 is marked on `D`'s pair alone, F43 on `|(v4d - v4t)/v4t|` for each measure, and F45's
core-hours are the sum of the rows' wall times. Marked 2026-12-01 from the V4 table ([V4 results](../../evidence/phase10-axisymmetric-v4/README.md)): the
table counts a row's growth solves, all of which converged. `v4t-0p05`'s 4 × 4 fixed-shape solve
ended in `newton-step-limit`; item 5 says it is not a row, and it is not counted. Had it counted,
F39, F40, F44 and F45 would miss (the agent's reading; the maker may overrule).

**Marking rules for F46–F50, fixed 2026-12-01 with the [WP4 V5
protocol](#wp4-v5-protocol-registered-2026-12-01-before-any-v5-code), before any V5 code.** The
design probe ran four of the five oracle rows and every solver-axi row except six at 0.04375 µm
(case A v7 there only with the centre start) and control (b). On the rows it ran the harness is
checked against the probe (protocol item 6), and nothing is forecast on them except F50's cost and
F47, whose only unseen quantity is the cfl 0.05 oracle row's growth. A forecast hits only when every
clause holds on every row it names, counting a row only when every solve it reports converged and,
for an oracle row, every relaxation. Otherwise it misses, and the count of clauses inside is
recorded. Ranges are inclusive, "below" and "under" strict, and values unrounded. F46 and F47 read
the cfl 0.05 row from an equal start by the protocol's item 3; F50's core-hours are the sum of the
rows' wall times. If V5 does not run, F46–F50 close as not tested. Marked 2026-12-01 from the V5
table ([V5 results](../../evidence/phase10-axisymmetric-v5/README.md)): all 42 rows count, every
solve and relaxation they report converged, and F46 to F50 hit.

**Marking rules for F69–F75, and F26's reading, fixed 2026-12-06 with the [K5
protocol](#k5-protocol-growing-ball-registered-2026-12-06-before-any-k5-code), before any K5 code
or run.** They are the agent's. Each is marked from the K5 table; bounds are inclusive and values
unrounded. F70 to F72 close as not tested for an arm that does not stop at `target`; F73 is read up
to each arm's stop; F74 misses if item 2's fallback domain is used. F26 is marked on `k5-v7`: a hit
when its stop is `target`, its mean boundary area is at most 1.2 and |e| is at most 0.10; not
tested when that mean exceeds 1.2, or the stop is `wall-cap` or an interruption past item 7's
restarts; otherwise a miss. Bases, none of them the oracle's growth: for F70, K1's static single
totals under v7 at `alphaHK` 0.1 run ahead of the reference (+6.6% at radius 6, +1.7% at radius 12
in this cavity), the growing sphere arrives late by about 0.40 cell over the radius (V1, solver-axi)
and the design probe took 1.051 of the sphere law's time over radius 6 to 9.2; the agent expects
about +0.025. For F71 and F72, v6's growth totals at 0.1 (-18.3%, -23.3% and -25.9% at radius 6,
12 and 24) with the same lag give about +0.35; the probe's control took 1.369. For F73, the probe's
means at 0.1 were 0.94 and 0.98 up to radius 9.2, and its balls at `alphaHK` 1 roughened (1.51 and
1.66); at K5's stop the radius over `X_0/alphaHK` is 4.3, between the probe's 0.1 and 1 starts (1.4
and 14). F74 rests on arithmetic the costing replaces. F75: decision 0065 has D6h orbits tie exactly
under both policies, the start set is exact and the accelerator's coefficients are scalars. F76 and
F77 were added on 2026-12-06 before launch, with the ledger reading in the K5 entry of Plan
changes: F76 is a hit when every row of both arms stays within its rounding bound, F77 when either
arm's largest residual exceeds 1e-9 sites; both read every row to each arm's stop. Bases: the
costing's residuals were 1.1% of their bounds and about four times an uncorrelated walk of their
rounding, and at that factor the stop's residual is of order 7e-9 sites against a bound near
7.9e-6 (the agent's model of the run, non-transferable).

### Budget and limits

HIL only. The ceiling is 1,500 core-hours for the whole plan, with WP8 capped at 600. No run goes
past 72 hours without a gate decision behind it. Axisymmetric runs are kept to a few hours each and
are split into independently terminal stages instead of gaining resume machinery. 3D runs in WP8
reuse the [pause/resume contract](../../evidence/discovery-resume-2026-10-07/verification.json)
verified for the existing stepping on one N64 representative; a run in a new stepping or
relaxation mode first repeats a representative pause/resume.
Estimates, not measurements: WP1 150, WP2 under 1, WP3 100, WP4 100, WP5 250, WP6 20 core-hours.
The speed-up measured in WP3 is non-transferable beyond its three rows (Rule 11).

**Standing permission (maker, 2026-11-29).** Asked whether runs inside these limits may start
without a request each time, the maker answered “you may modify the plan, start whenever you need
and or ready, do not ask. be autonomaous”, and “you don't have to wait for existing run to finish,
you may use any resource available.” Runs inside the limits above therefore start without a
further request, and work does not wait for the long run to end. That run's processes, checkout,
`out/` trees and checkpoints stay untouched (decision 0063 item 2). Integration into main, any
push and anything sent outside the project stay with the maker (item 8). The maker also said the
executing agent “may add or change as needed if you discover important reasons to pivot”; such
changes are recorded under [Plan changes](#plan-changes), and a change at charter level still
needs its own decision record (Rule 5).

### Operating rules

1. Every package ends in a number with its error, or in a named refusal.
2. The forecast is written before the run and kept.
3. One results page per package, in that package's `evidence/` folder and pinned in
   `evidence/MANIFEST.json`. A low-risk run gets no separate registration, launcher and review
   documents; its roster, matched controls, observables, endpoints, checks and actual execution
   and resume commands are registered in this plan before it starts, as the Phase 10 charter
   clause requires (Rules 14, 14A, 14B; decision 0049).
4. Accept by tolerance against a reference. Byte identity is required only where the charter
   already requires it.
5. All outputs are development evidence. Phase 7 stays on hold. No validation label is claimed.
6. One review per gate by a model that did not write the work, with its limits stated (Rule 10).
7. The decision 0061 backup comes before closing any worktree that owns useful output.
8. A new page that quotes a growth number measured under `aggregate-hv-g1h1-v4` to `v6` says
   beside it that on WP1's 34 static rows v6, whose boundary and fill law v4 and v5 share,
   credited the crystal with 0.60 to 0.79 of the vapor the field removed, and that production
   kinetics and growth were not tested (added 2026-11-30, in place of a note on completed
   evidence).

### Lessons to reread before the risky actions

| Action | Known failure | Reread | Check (existing unless marked to be built) |
|---|---|---|---|
| WP1 constant-kinetics and custom-seed cases | Test-only hooks were reachable from the evidence path: an executed mutation that set `testAlphaOverride` in the runner scored plate/AGREE with every hash unmoved | [phase6-lessons D3](../phase6-lessons.md) and decision 0063 item 4 | The R26 suite in `solver-cpu/test/lk-solver.test.ts` stays unchanged; `runner/test/suite-integrity.test.ts` asserts that `runner/src/main.ts` names none of the three hook identifiers. It does not scan the rest of `runner/src`, so the harness's place outside `runner/` is kept by review |
| WP3 stepping change | Endpoint classes held in all 72 timestep pairs, but the tenth post-switch attachment group (the first after nine shared ones) at the 4.375 s preparation changed at the largest timestep, and facet occupancy has been timestep-sensitive | [November 26 terminal readout](hil-front-forecast-nov26.md#terminal-scientific-readout), [review](phase10-review-nov26.md) and [Next step](../PROGRESS.md#next-step) | To be built: decision 0065's test (i), spec §4.4 test 13, in which the old stepping's attachment times must converge toward event stepping's as its fill-CFL is halved from 0.1 to 0.0125 |
| WP3 boundary repair | Aggregate boundary-solve nonconvergence at subnormal operands (`sigma_b 1e-323` against iterate 0): one unchanged retry on October 15 reproduced an earlier cooling-row failure without a diagnosis; on November 22 three later double-pressure failures were replayed and diagnosed as a rough-site zero-crossing iteration failure, a diagnosis that did not replay the October case. "Do not relax convergence or retry unchanged" | [failure diagnosis](../../evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json), [October 15 retry](../../evidence/hil-reboot-recovery-2026-10-15/retry-outcome.json) and [Next step](../PROGRESS.md#next-step), which holds the quoted sentence | None yet. The nearest test, "accepts a one-ULP positive-subnormal aggregate boundary update" in `solver-cpu/test/lk-solver.test.ts`, does not cover this case by the diagnosis's own statement. To be built: decision 0065's test (iv), spec §4.4 test 16, the first four of the diagnosis's `futureChecks`, a replay of the three retained checkpoints among them |
| WP3 accelerated relaxation and event stepping | D6h symmetry lost through evaluated arithmetic, residual-only convergence, unmetered smoother drift | AGENTS.md numerical warnings (convergence, drift, D6h); decisions 0013, 0014 and 0023; [attachment kinetics §4.4](../attachment-kinetics.md) | Existing LK and monopole suites, run again in each new mode at the largest admissible step: decision 0065's checks, spec §4.4 test 12 (exact D6h invariance on the canonical seed in the event mode and under accelerated relaxation at the largest admissible fill-CFL; the named LK, monopole, hole-filling and balance-policy cases in each mode) |
| WP2 and WP5 comparisons | Phase 9 found the operator could not represent the measured geometry | [Phase 9 guide](../phase9-model-development-guide.md) | To be built: a recorded fairness check before each comparison, the levitation one included (charter §3.2 as amended); drop by name on failure |
| WP2 and WP4 source use | Freezing a comparison before checking later source output | Rule 12 | To be built: literature and source-currency check started before the comparison is scored and recorded with each note |
| Any run over an hour | Multi-day non-resumable campaigns | AGENTS.md, Execution and common traps | Plan rule: 72-hour limit; staged or resumable runs only |

## Steps

Dates are targets that assume work starts Monday 2026-11-30.

### WP0 — Close the bisection series (Nov 30 to Dec 6)

- [x] Leave the remaining fine-grid run and its producer untouched: producer `aa20f96` in the
      `codex/hil-oct31-resume-record` checkout at
      `C:/Users/biao3/.codex/worktrees/hil-oct31-resume-record/snowflake`, owned by the
      [central-filling plan](hil-central-filling-nov11.md). The maker reports one run still going
      on 2026-11-29. Check: no process, worktree or `out/` path of that producer is modified by
      this plan's sessions. Session 1, 2026-11-29 21:20 Pacific, from the process list and
      directory metadata only (no file in that checkout was opened): row `cf11-hil-c-h1-w6-s5`
      is still running as one single-threaded worker, its newest boundary file is extent 49 of
      57, written November 26; the other three fine rows have exit records dated November 28
      and 29, unread. Session 1, 2026-11-30 19:46 Pacific, again from the process list and
      file timestamps only: PIDs 612 and 30832 are gone, no process names that checkout, and the
      row's `exit.json` was written at 15:57 that day. The run has ended; its exit record is
      unread. Done 2026-12-06: from the maker's "Hand it over" on, this program's sessions opened
      files in that checkout for reading only and started no process there. At staging the
      producer's seven selected `out/` entries held 4,350 files and 8,764,790,744 bytes, the
      protocol's pre-read metadata walk (item 9); `register` found the originals unchanged since
      staging, and the producer's `restores/` equals `warm-switch-recovery@2026-11-11`'s owner
      manifest ([preservation plan](phase10-program-preservation-dec01.md), section E).
- [x] When it ends, record the four fine-row endpoints in that owning plan as its registered
      representation check of the 5 s width contrast on 0.175 µm cells, and run the decision 0061
      preservation steps. That check is not continuum convergence or domain independence, and no
      fine row uses the 4.4375 s or 4.50 s preparation. Check: endpoint table committed; NAS
      restore verified. Done 2026-12-06: the endpoints and the verdict, missed, are in the
      owning plan's Block C section and on the
      [results page](../../evidence/phase10-wp0-fine-endpoints-v1/README.md), committed at
      `f585030` with `hil-central-filling@2026-11-11`'s bindings after its publication, two fresh
      restores and full verification (Plan changes). Exact `npm.cmd test` passed there: 287 of 287
      test files, 3,871 tests passed and 23 skipped
      ([receipt](../../evidence/phase10-program-preservation-dec01/verification-2026-12-06.json)).
- [x] Do not launch the 4.46875 s pair. Check: the reason is recorded under Tried and rejected
      below and `PROGRESS.md` Next step no longer proposes it. Done 2026-11-29.

#### WP0 closeout protocol: fine endpoint table (registered 2026-12-06, before any fine-row result is read)

The maker handed WP0's closeout to this program on 2026-12-06 with "Hand it over" (Open questions): the four fine rows' endpoint table, recorded in the [central-filling plan](hil-central-filling-nov11.md) against its block C prediction, and the decision 0061 preservation of the producer's output. The governing text, verbatim (central-filling plan, lines 82-84): "C: six early5 operands at-4.5: old coarse widths3/4 plus new fine thin/thick widths6/8. Use common physical age and size, and local fill in physical coordinates. Prediction is the same direction of central-filling/opening contrast; failure narrows it to representation/seed." Block A's comparison rules, which this protocol uses for C's "common physical age and size" (lines 70-75): "compute the minimum terminal age across every member, sample at quarters of that common age, and preserve at-or-before plus adjacent-event alternatives"; "opening depth, waist, and occupancy count (not mass)"; "Compare exact9.8um center span when attained, otherwise actual bracketing/overshoot. Never silently exclude an invalid member." The owning plan defines "same direction" no further, so this protocol fixes an operational reading before any fine-row result is read.

The work reads a finished run: no solver change, no new run, no GPU. The producer checkout (`aa20f969f8b25ad98cf7a25f1015a4f373080657`, `C:/Users/biao3/.codex/worktrees/hil-oct31-resume-record/snowflake`) is read only. No file there is modified, moved or deleted, and no process is started there; every command runs from this worktree and writes below its `out/phase10-wp0-closeout/`. The owning plan's `summarize` command is not run, because it writes the campaign root's `summary.json`. Everything here is development evidence about one implementation (`aggregate-hv-g1h1-v6`): a representation check of the 5 s width contrast on 0.175 µm cells, not continuum convergence, domain independence or a validation claim. No fine row uses the 4.4375 s or 4.50 s preparation, and Phase 7 stays on hold.

*Known before the read.*
- *The coarse contrast* (item 4, check 1): at the switch W3 has 0 of its 14 central sites attached and W4 has 14 of 14. At 9.8 µm W3's opening is 2.0999999999999996 µm deep with all four original intervals open, and W4's depth is 0 with both of its original intervals lost. W4's depth is 0 at every committed sample.
- *About the fine rows*, before this commit: process and file-date metadata (the WP0 boxes above); the four row folders' file counts and byte totals from a metadata walk (125, 112, 117 and 112 files for h1-w6, h1-w8, h3-w6 and h3-w8); and the November 26 interim. This plan's Tried and rejected quotes it, and its Goal (lines 36-39) and the portfolio review restate it: "At the interim observation of the four fine rows the coarse width-3 against width-4 binary split between survival and loss did not carry across, although the narrower-width advantage did". The author wrote those quotations, so this rule is not blind to the interim. It follows the prediction's words and the definitions already registered for blocks A and C and in the [front-forecast plan](hil-front-forecast-nov26.md) (line 34), and the table reports every face's values so that another reading can be applied.
- No agent of this program opened a fine-row file, a campaign-level file written after November 13, or the readout before this commit.

**1. Inputs.**
- *Fine rows.* `cf11-hil-c-h{1|3}-w{6|8}-s5` under the producer's `out/hil-central-filling-nov11/rows/`, read by the owning plan's readout: `node runner/src/hil-central-filling-nov11-readout.ts campaign <producer>/out/hil-central-filling-nov11 out/phase10-wp0-closeout/readout/campaign-readout.json`. It reads all 40 rows read-only and checks every retained generation's digests, row, tick and time. Its import closure here differs from the producer's in three places: the retained-observation store (an additive option), the discovery lease and the solver's restore modes (decision 0065). The readout restores with no mode, which is the default path.
- *Coarse operands.* `gd21-bld-w1-t4p5-c025-early5-w3` (W3) and `gd21-bld-w2-t4p5-w4-early5` (W4). `bld-growth-dynamics@2026-10-21-v1` is restored whole into this worktree (`npm run assets:restore -- --collection bld-growth-dynamics@2026-10-21-v1 --to out/restores/bld-growth-dynamics-2026-10-21-v1`, then `assets:verify-restored`). Each row's `spec.json`, `result.json`, `exit.json`, `events.jsonl` and `boundary-e{5,9,13,17,21,25}.json` are extracted with GNU tar 1.35 into `out/phase10-wp0-closeout/inputs/` (declared scratch). The spec, result and events digests must equal [comparison-inputs.json](../../evidence/hil-central-filling-2026-11-11/comparison-inputs.json). No other checkout's `out/` is read.
- *Committed coarse states.* The switch states C in the [recovered-state summary](../../evidence/warm-switch-analysis-2026-11-11/recovered-state/summary.json): W3 at tick 131 and W4 at tick 127. They are replays consistent with the original event prefixes, not original checkpoints.
- *One analyzer.* `node runner/src/post-phase10-cavity-analysis.ts rows <output> <row directories>`, with its default spans. It runs first on the coarse pair alone (check 1, before the readout) and then on the coarse pair and every fine row that the readout gives status `size-endpoint`.

**2. States.**
- *Switch*: the first completed state at or after 5 s: the analyzer's `basalWidthHistory.boundaryFrameCycle`, the second state of a fine row's `width-last-active` label, and the coarse state C.
- *Common size*: the analyzer's 9.8 µm selection, exact or overshoot as recorded.
- *Common age*: T_common, the analyzer group's minimum terminal age over the operands of the second call. The at-or-before state at T_common decides; its next-event state and the quarter samples are reported.

**3. Measures.** They use the registered central region (hex radius ≤ 1 coarse and ≤ 2 fine, on z offsets ±(floor(h/2)+1): 14 and 38 sites) and the analyzer's definitions.
- *F_fill*, local fill: the mean over the region's cells of `f` at the switch, with attached cells counting 1 (fine: the readout's `centralCells`; coarse: the recovered-state `patch`). It is reported with each cell's offset in µm and the plane's z (±0.35 µm coarse and h3, ±0.175 µm h1).
- *F_occ*, occupancy: the region's attached fraction, from the analyzer frame's `probeOccupiedCount` at the two offsets over twice the probe's site count. The probe is the region's own hex ball, of radius floor(0.35 µm/dx) cells.
- *D*, opening depth: the frame's `enclosureWitnesses.maxStraightOpenDepthBelowAxialEnvelopeUm`; D_size at the common size and D_age at T_common.
- *Survival* at the 9.8 µm stop (front-forecast plan, line 34): at least one original interval (open at the switch) with no end. Otherwise the row reads "absent at the cutoff" or "closed".
- *Reported, not deciding*: F_occ at every state above; unattached fills (min, mean, max) and the axis cells; the waist and its addition over the seed; terminal open layers; original and new interval counts; terminal age and cycle; the fine rows' `width-first-inactive` boundary values on the region; and the quarter samples.

**4. Checks.** Each one fails the scorer by name.
1. *Coarse demonstration* (lesson C6), before any fine row is read. On the coarse pair the analyzer reproduces the switch cycles 131 and 127 at 5.021064751997452 and 5.026772717363253 s, F_occ 0 and 1 at those frames, D_size 2.0999999999999996 and 0 µm, original intervals 4 of 4 and 0 of 2 surviving, and terminal ages 77.05818766378351 and 77.27576076756682 s. The sources are the [warm-switch summary](../../evidence/warm-switch-analysis-2026-11-11/summary.json), the recovered-state summary and the [adventures' warm.json](../../evidence/hil-adventures-2026-11-12/analysis-2026-11-13/warm.json). The extracted digests equal the pins.
2. *Two paths agree.* For each fine row the analyzer's switch cycle equals the readout's `width-last-active` tick, and F_occ from events equals the readout's `centralAttachedCount`/38 from the decoded state. The readout's `terminal` label tick equals its reconstructed terminal cycle. The coarse F_occ equals the recovered-state count.
3. *Pairs.* Each pair's rows agree in every recorded nonkinetic field and in the width history except the width (3 and 4 coarse, 6 and 8 fine).
4. *Negative controls*, executed in the scorer: the coarse pair with its widths swapped reads "opposite" on every face, and a row compared with itself reads "none" on every face.
5. *Coarse direction at T_common.* W3's D_age must exceed W4's. If it does not, that face is void for every pair and the table says so.

**5. Direction and verdict.** Each fine thickness has three faces, each signed so that the coarse pair is positive: ΔF = F_fill(w8) − F_fill(w6), ΔS = D_size(w6) − D_size(w8) and ΔA = D_age(w6) − D_age(w8). A face reads "same" when its value is positive, "none" at zero and "opposite" when negative; the unrounded float64 values decide. A thickness reads "same direction" when all three faces read "same", "opposite" when any reads "opposite", and "partial" otherwise. The prediction is *met* when both thicknesses read "same direction", *missed* when any scored thickness reads "opposite" or "partial", and *incomplete* otherwise. A fine row that is not a size endpoint is reported by name with its status, stop reason, terminal age and extent, and its thickness is not scored.

**6. What follows.**
- *Lead 1* ([portfolio review](../reviews/phase10-portfolio-review-g6.md), "Before G6"). If the prediction is met, the fine-endpoint check under lead 1 becomes "same direction on 0.175 µm cells at both seed thicknesses", and lead 1's other unresolved checks and its reading stand. If it is missed, "lead 1 narrows to 'representation/seed' in that prediction's words, and leads 2 to 4 still meet the criterion, so the recommendation stands with three leads". If it is incomplete, lead 1 is unchanged and the missing row is named. Lead 1's named comparison (W4, early20 against broad) is not retested.
- *The binary split.* Tried and rejected's entry on the 4.46875 s pair says: "Revisit this entry if the fine endpoints recorded in WP0 reproduce the coarse width-3 against width-4 binary split". The split is reproduced when, at both thicknesses, w6 survives and w8 does not. The entry is then revisited and the question goes to the maker; nothing is launched. A split at one thickness only is recorded, and the entry stands.

**7. Forecasts.** F78 and F79 (Forecasts registered before any run) are the author's, written with the interim in view.

**8. Records, review and checks.**
- *Evidence*: `evidence/phase10-wp0-fine-endpoints-v1/`, pinned in `evidence/MANIFEST.json`: the results page, `score.mjs`, `table.json` (every value of items 3 to 5 and every input's bytes and SHA-256), the run receipts and logs, and the review's `verification.json`. The readout and analyzer outputs are bulk and go to the NAS with the campaign (item 9); `table.json` carries their digests.
- *The owning plan* records the four endpoints (status, stop reason, terminal cycle and age, extent, F_fill, F_occ, D_size, D_age, survival) and the verdict. Its last step's analysis stays open for blocks A and B.
- *Review*: one non-author recomputation in a fresh context (Sonnet 5.5) from the readout and analyzer outputs, with its own script, before it reads `table.json`. It recomputes every value, reading and the verdict, and checks that this protocol's commit precedes the readout's `createdAt`. It is a check, not a second review (Rule 14B).
- *Suite*: the exact `npm.cmd test` at the results commit (Rule 6: evidence and claim logic).

**9. Preservation** (decision 0061; [preservation plan](phase10-program-preservation-dec01.md), section E). The external-evidence collection `hil-central-filling@2026-11-11` takes from the producer's `out/` the campaign root, its controls, record, verification and witness folders, the November 12 triage folder and `status-nov16.json` (4,350 files and 8,764,790,744 bytes by the metadata walk), plus this protocol's readout and analyzer outputs. It leaves out `restores/`, which `warm-switch-recovery@2026-11-11` holds byte for byte, and the empty test folder. Publication is copy-first, followed by a fresh restore, a CLI restore and `assets:verify-restored`; the catalogue entry becomes active only after those pass. The producer checkout stays as the collection's independent workstation copy, and closing or pruning it is a separate decision under Rules 15 and 16. The packer's member indexes list fine-row file names, so packing starts only after this commit.

*Targets*: read, score and preserve by 2026-12-08; the amended portfolio review before G6.

### WP1 — Known-answer tests for the 3D oracle (Nov 30 to Dec 18; needs 0063)

Static cases need no solver change. A first converged solve holds the shell at exactly
`sigmaInfinity`, because the monopole correction uses the volume rate of the last completed
interface update (`solver-cpu/src/lk-solver.ts`, decision 0024), so a single solve is a fixed-σ
problem on the finite domain. Each case states which far field its number carries: that fixed-σ
shell, compared with a finite-shell closed form where one exists, or the monopole-matched shell
after at least one interface update. A perfect absorber means
`alphaHK` 1 with pressure raised until the kinetic length is far below one cell. That overlaps
the conditions of the three rough-site failures diagnosed on November 22: double pressure, cells
about 4.9 kinetic lengths wide, and a rough boundary cell whose opposing vapor was exactly
`2 * Number.MIN_VALUE`. Those failures also depended on the production coefficient dropping from
1 to 0 at exactly zero supersaturation, which a constant test override does not have, so that
throw is not expected in these cases; the diagnosis establishes no safe-parameter guarantee. If a
static solve does throw, record it, keep the convergence tolerances, and run the case at the
largest ratio of cell size to kinetic length that converges.

- [x] Name the harness path in this plan before any harness code is written; it is outside both
      `runner/` and `solver-cpu/src/`. Then build the harness, constructing `LKSolver` directly
      with `testMode: true`. Check: the R26 hook-refusal tests and the runner-route test pass
      unmodified, and every harness artifact is labelled numerics verification and records the
      hook. Those tests cannot fail because of the harness, so the label and the gate review
      are what guard the new path. Path named 2026-11-30: `verification/known-answer/`, with
      its tests in `solver-cpu/test/known-answer.test.ts` (protocol below). Built 2026-11-30.
      The exact `npm.cmd test` at clean `570526e` passed 261 files / 3211 tests, 23 skipped, with the R26 and runner-route tests unmodified ([receipt](../../evidence/phase10-known-answer-v1/verification.json)).
- [x] Each K case names its far-field condition and shell radius. A finite-shell result is
      compared only with a reference under the same condition (for the sphere,
      `sphericalAnalytic` with the same shell radius), or the difference is reported as a named
      far-field correction. Check: every row of the error table carries its far field. Done:
      each row of `table.json` has its far field, domain extent and cavity radius.
- [x] K1: lattice balls of radius 6, 12 and 24 cells with constant `alphaHK` 1, 0.1 and 0.01,
      against `sphericalAnalytic`. Check: flux within 5% at 12 cells where diffusion limits growth,
      and error shrinking with radius. The 0.01 case has no pass mark; its bias is recorded.
      Run 2026-11-30. Transport total at `alphaHK` 1: +14.0%, +7.0%, +4.0% for radius 6, 12, 24
      (+10.4%, +4.9%, +2.4% with the cavity removed), so it shrinks with radius. Growth total at the
      same coefficient:
      -30.4%, -31.6%, -32.6%, which does not shrink.
- [x] K2: oblate and prolate 4:1 lattice spheroids as perfect absorbers against closed-form
      capacitance. Check: flux within 5% at 8 cells on the short axis. Read as a semi-axis
      (protocol below). Run 2026-11-30. Marked rows, transport and growth: oblate +4.3% and
      -27.8%; prolate +5.9% and -30.2%.
- [x] K3: hexagonal prisms of aspect ratio 0.25, 1 and 4 as perfect absorbers against the published
      prism capacitance, which is a published formula and may not be a closed form: the table says
      which (Westbrook, Hogan and Illingworth 2008, "The capacitance of pristine ice
      crystals and aggregate snowflakes"). Read the paper and transcribe its formula with locators
      before coding. Check: flux within 5%. Transcribed 2026-11-29 in
      [`research/westbrook-2008.md`](../../research/westbrook-2008.md) from the third arXiv
      version: the prism result is an empirical fit to Monte Carlo values, good to about 1 to 2%,
      and its length `a` is half the corner-to-corner width of the hexagon. The check against the
      journal article was owed before the formula is frozen; done 2026-12-01 from the Internet
      Archive's capture of the journal's full-text page and the publisher's equation images: Eq.(3),
      Eq.(4), the width, the aspect ratio and the stated accuracy match the arXiv version, and
      Crossref lists no correction (record, "Journal check"). The same record holds the exact
      sphere, disc and spheroid forms for K1 and K2. Run 2026-11-30. Marked rows, transport and
      growth: plate +4.3% and -18.2%; block +8.2% and -24.1%; column +4.9% and -25.2%. The
      published fit is +0.22% to +0.37% from this program's own walk.
- [x] K4: K1 and K3 repeated in a domain 1.5 times larger. Check: change under 1%. Judged on the
      change of the same-condition error (protocol below). Run 2026-11-30: not met as
      registered. Both totals change by under one point in 6 of 12 pairs. With each row's own
      cavity term removed, the transport error changes by at most 0.19 points, which is consistent
      with a fixed offset reading larger in a smaller cavity.
- [x] K5, after decision 0065's test (i) passes and its test (iii) matches (the c00625 row in
      its matched run's order, apart from ties, or K5 waits for the maker): a ball growing from 6 to
      18 cells at constant `alphaHK`. Check: time to size within 10% of the radius history
      integrated from the sphere reference's growth velocity, with shape drift reported. The
      maker answered on 2026-12-06, "Yes, run K5"; it is registered in the
      [K5 protocol](#k5-protocol-growing-ball-registered-2026-12-06-before-any-k5-code).
      Run 2026-12-06 at `935a385`, following an unmatched (iii). `k5-v7`, under the balance
      policy, meets the check: e = +0.0317. Its matched v6 control stopped at the 65% contact
      guard at R_m 17.607 cells, before the stop radius, so its check is unmet, and by item 4 K5
      goes to the maker (Open questions;
      [K5 results](../../evidence/phase10-known-answer-growth-v1/README.md)). The maker answered
      on 2026-12-06, "Accept as read": no rerun is registered.
- [x] Commit the error table and one results page (K1–K4 by Dec 11; K5 with the G4 table on
      Dec 24). Check: page committed and pinned in `evidence/MANIFEST.json`. The K1–K4 table,
      rows, review and [results page](../../evidence/phase10-known-answer-v1/README.md) were committed on 2026-11-30;
      this box closes with K5. G4 was read early, on 2026-12-01, without K5, whose trigger is read
      at G3 (Plan changes). G3, read the same day, finds test (iii) unmatched on c00625, so K5
      waits for the maker (Open questions). K5's table, records, review, recomputation and
      [results page](../../evidence/phase10-known-answer-growth-v1/README.md) were committed and
      pinned on 2026-12-06 in their own folder (K5 protocol, item 0), which closes this box.

#### WP1 protocol (registered 2026-11-30, before any harness code or solve)

A read-only map of the oracle by six reader agents came first (workflow `wf_95a1e858-245`; nothing
was run). Four of its findings change how WP1 is read, so they are fixed here before any number
exists.

**1. The oracle keeps two totals, and the code never asserts them equal.**

- *Transport total.* The vapor that enters through the shell in one relaxation sweep, which at
  convergence equals the vapor removed at the crystal surface (`surfaceExchangeDiagnostic`). One
  sweep is `(3/14) dx^2 / D` of diffusion time and a site holds `(sqrt(3)/2) dx^3`, so the volume
  rate is `(7/sqrt(3)) * x0M * vKinMS * dxM` times the per-sweep total. This conversion is the
  harness's own, derived separately by two readers and the author; no project file states it.
- *Growth total.* The kinetic demand `alphaHK * vKinMS * sigma_b / dxM` summed over boundary
  cells, times the site volume. It is the solver's own `dV/dt` and it is what moves the interface.

On a flat basal facet the two agree. On a flat prism facet the transport total is 4/3 of the
growth total, because the boundary law and the fill rule use the cell spacing where the row
spacing is `sqrt(3)/2` of it (derived from the stencil; no solver output yet). **G2 is read on
both.** The transport total says whether the vapor field is right; the growth total is what every
later 3D result moves by. The verdict at each marked resolution is the worse of the two.

**2. What continuum body a lattice shape stands for.** The reference body has the volume of the
attached sites: a sphere of that volume for a ball, the nominal spheroid scaled to that volume, and
for a prism of hex radius `r` and `t` layers the hexagon of circumradius `sqrt(r^2 + r + 1/3)`
cells with length `t` cells. The oracle imposes its boundary value on the first vapor layer, about
half a cell outside that body. That offset is part of the measured error and is not tuned away.
The nominal and boundary-layer sizes are recorded beside the reference size.

**3. The shell is a hexagonal prism, so each reference solves the same cavity.** A first converged
solve holds the shell at exactly the far-field value (confirmed in the code). The references are
independent of the oracle:

- *Cavity radius.* `R_eff = 1 / E[1/rho_exit]` for random walks from the centre of the empty
  hexagonal prism to its wall (walk on spheres). For a centred sphere the flux in the cavity is
  the concentric-shell formula with that radius, up to terms of sixth order in body size over
  cavity size (this record's derivation). K1 uses `sphericalAnalytic` with `farRadiusM = R_eff`.
- *Perfect absorbers* (K2, K3 and the K1p rows). The capacitance of the body inside the cavity,
  from the same walk: the hit probability averaged over a sphere of radius `s` between body and
  wall is `A + C/s`, so two radii give `C`. The cavity is sized so that its inscribed sphere is at
  least 1.5 times the body's circumscribed sphere.
- *Published forms* stay beside them: the exact spheroid forms and the prism fit of
  [`research/westbrook-2008.md`](../../research/westbrook-2008.md), each with its far-field
  correction named as the ratio of the Monte Carlo cavity value to the Monte Carlo free-space
  value. The walk is validated against exact answers before use: a sphere in a sphere, spheroids
  in free space and the unit cube's 0.6607.

Each row carries its far field, cavity dimensions and `R_eff`. K4 is judged on the change of the
same-condition error between the two domains, in percentage points, because the raw fixed-shell
flux cannot agree to 1% between domains: the finite-shell factor alone moves it by roughly 10%.

**4. Roster.** Surface policy `aggregate-hv-g1h1-v6`, domain `hexPrism` with odd dimensions and
the body on the centre site, far field `dirichlet`, -15 C, supersaturation 0.01, 0.35 µm cells,
`relaxTol` 1e-9, `divTol` 1e-7, no noise. `M` is the hex radius and half height of the domain in
cells; the K4 domain is 1.5 times larger.

| Case | Shape (cells) | Coefficient and pressure | `M` | K4 `M` | Hooks |
|---|---|---|---|---|---|
| K1 | balls of radius 6, 12, 24 | constant `alphaHK` 1, 0.1, 0.01 at 1 atm | 24, 40, 60 | 36, 60, 90 | coefficient, seed sites |
| K1p | the same three balls | `alphaHK` 1 at 100 atm (perfect absorber) | 24, 40, 60 | none | coefficient, seed sites |
| K2 | oblate 32:8 and prolate 8:32 (marked); 16:4 and 4:16 (coarser) | `alphaHK` 1 at 100 atm | 60; 30 | none | coefficient, seed sites |
| K3 | prisms `(r, t)`: plate (25, 13), block (7, 15), column (7, 61) (marked); (13, 7), (3, 7), (3, 29) (coarser) | `alphaHK` 1 at 100 atm | 48, 24, 58; 28, 16, 28 | 72, 36, 87 | coefficient only |

"8 cells on the short axis" is read as a semi-axis. At 100 atm the cell is about 240 kinetic
lengths, so the surface value is under half a percent of the neighbouring value. Marked
resolutions for G2: the radius-12 ball at `alphaHK` 1, the two marked spheroids and the three
marked prisms.

**5. Checks built into the harness.** Each is recomputed from the solver's public state, not taken
from its report.

- The override is the coefficient at every boundary cell; a cell that bypassed it fails the row.
- The surface exchange is rebuilt with an independent copy of the smoother stencil and must match
  the reported diagnostic.
- Both convergence criteria are met at the tolerances above. A row that does not converge is
  recorded as such and the tolerances stay.
- Relaxation runs in chunks. A unit test shows that chunked calls, and a field saved and put back
  into a fresh solver, reproduce one uninterrupted solve. A hooked solver refuses every resume
  export, so this harness-owned staging is the only restart path; one real kill and restart of a
  radius-12 row is recorded before any row longer than an hour starts.
- Lattice rows, reference values and the final table are three separate commands, so no step
  supplies both sides of its own comparison. The table step recomputes every error and mark.

**6. Execution.** `node verification/known-answer/main.ts lattice <row> --out <dir>` for a lattice
row, `... reference <row> --out <dir>` for its reference and `... table --in <dir> --out <file>`
for the table. A lattice row restarted with the same command resumes from its last saved field.
Rows run as separate single-threaded processes, at most eight at once, after the first radius-12
row has given a measured cost; the actual concurrency and commands go in the results page.
`main.ts` is the only file with file I/O and no test imports it, so the oracle package keeps no
Node import in its source or tests. Run output goes to the ignored `out/phase10-known-answer/`;
only the table and the results page go to `evidence/phase10-known-answer-v1/`. Estimate, not a
measurement: 34 lattice rows, under 15 core-hours in all.

Every artifact carries the label "numerics verification" and the hooks it used. None is evidence
about attachment kinetics, morphology or agreement with measurement, and none counts toward the
static check the August package refused (decision 0063 item 4).

**Notes after the non-author review (2026-11-30, before the table was assembled).** No rule above
changed. Three readings are sharpened and one deviation was fixed:

- The values 1 and 4/3 in item 1 are exact for infinite flat facets only. A finite or curved
  lattice body exposes more bonds per boundary cell; over the 34 rows the growth total is 0.60 to
  0.79 of the transport total.
- At `alphaHK` 1 and for perfect absorbers the growth total's error does not shrink with radius.
  At slower kinetics it is smaller and grows with radius, and the ratio of the two totals depends
  on size and on `alphaHK`, so it is not one geometric factor (scoped after the second pass).
- "What moves the interface" means the volume rate the interface update credits, before clipping
  and hole filling. The vapor the field removes is the transport total.
- Deviation fixed: the K1p balls had been scored against the sphere formula, not the walk that
  item 3 registers. They are in no mark. The review record is
  [`review.md`](../../evidence/phase10-known-answer-v1/review.md).

#### WP1b — A balanced surface policy (decision 0064, accepted 2026-11-30)

[Decision 0064](../decisions/0064-add-boundary-pixel-balance-surface-policy.md) answers
the G2 stop with a fifth named surface policy in which each boundary pixel keeps the smoother's
value less a kinetic sink over its facet area, so the field gives up what the crystal is
credited with, and the flat prism facet uses this lattice's row spacing. The record holds the
rule, the acceptance criteria, the forecasts and the exact charter text. The maker accepted it
as written on 2026-11-30 ("Accept as written"), so these steps follow in order, and the
estimate is one week, the repair the G2 rule allows. Acceptance does not make G2
pass: by F19 and F24 a smaller recorded error, +5.0% and +8.2% at the two probed marks, is
then carried on every 3D result, and WP8 stays closed unless the maker amends the condition
that opens it.

- [x] Acceptance session: charter to v1.33 in the record's exact wording, with one sentence of
      §2.4 and the last clause of §2.5 scoped; spec §4.4 gains the policy's rule, the derivation
      of the `3/14` factor and its tests; the texts the record lists are qualified. Check:
      the record's quote and link checks pass again. Done 2026-11-30: the four accepted texts
      are in the charter and the three they replace are gone; quotations and links checked by
      script.
- [x] Commit the protocol here before any solver code: the roster (the 34 registered rows under
      the new policy, references reused), the harness change that lets a row name its policy and
      refuses a table that mixes policies, the commands, and the record's acceptance criteria
      copied verbatim. Check: protocol commit precedes the first implementation commit. Done
      2026-11-30: "WP1b protocol" below, in the same commit as the acceptance texts.
- [x] Implement the policy in `solver-cpu/src/lk-solver.ts` and its recognition in a new core
      module beside `core/src/libbrecht.ts`, which is pinned and is not edited (protocol
      item 0; this step first named that file). Check: the record's identity, planar, symmetry,
      ledger and checkpoint tests; every existing test and pin unmodified; exact `npm.cmd test`.
      Done 2026-11-30 at `c47bf12`: exact `npm.cmd test` on the clean tree passed 267 files and
      3315 tests, 23 skipped, exit 0, in 1125 s; `core/src/libbrecht.ts` still hashes to
      `d18d3086…`; the committed v6 table reassembles byte for byte and the eight quickest v6
      rows re-run bit-identical. A non-author review found no blocker; its fixes are `2105e7c`
      (tests, the acceptance step and this plan only), after which 28 of 28 mutants of the
      acceptance step and 19 of 19 of the law and harness fail the tests
      ([review record](../../evidence/phase10-known-answer-balance-v1/review.md)).
- [x] Run the 34 rows and assemble the table. Check: the record's tests (a) to (c); G2 and K4
      read by their registered rules and reported beside them; F18–F25 marked.
      Done 2026-11-30 at `2105e7c`: all 34 rows converged, none refused or missing; (a) 34 of
      34 rows, (b) at most 5.59%, (c) both trends fall; G2 worst band `recorded`, verdict
      `domain-change-above-one-point`; F18 to F25 hit, F26 open
      ([results](../../evidence/phase10-known-answer-balance-v1/README.md)).
- [x] One results page and one non-author review; the maker reads G2 again.
      Page and review done 2026-11-30: the [results page](../../evidence/phase10-known-answer-balance-v1/README.md),
      and the [review record](../../evidence/phase10-known-answer-balance-v1/review.md) in two parts
      (the implementation before the rows; the page after them, on a third model), no blocker in
      either. Exact `npm.cmd test` at `c3f2512` passed 267 files and 3319 tests, 23 skipped, exit 0.
      The maker read G2 the same day and took the agent's recommendations (Plan changes,
      "the maker's decisions after WP1b").

Lessons and traps for whoever implements it (Rule 2):

| Risk | Known failure | Reread | Check |
|---|---|---|---|
| Restoring something already rejected | `legacy-v3`'s per-contact fill and face ghost; decision 0006's rejected "forced equality" | Decisions 0006 and 0009; `AGENTS.md`, "Use one coupled boundary/fill law" and "Keep ledger meanings honest" | The record's Decision item 4 says how the policy differs; negative controls fail a `[20]` factor of `4/3` and of 1 |
| An existing check that reads the solver source | `runner/test/phase10-c0v-moving-static-reference.test.ts` parses the live `lk-solver.ts` and spec §4.4 and expects an exact list of five errors, one per field of `boundaryState`. They exist because no `return` in that method is an object literal naming the fields. A new literal return naming one of them, a renamed or public `sweepAggregate`, a reshaped `relaxField`, or a structured operand line in §4.4 changes the list (corrected 2026-11-30: the first wording had this the wrong way round) | That test and `runner/src/phase10-c0v-static-refusal-check.ts` | The test passes unmodified |
| A new policy missed at one branch site | A recognised string with nothing else changed runs `aggregate-hv-g1h1-v4`'s arithmetic under the new name: gather-order opposing mean, unit fill, two-term identity, timeline events accepted | WP1b protocol, item 1 | One sweep under the new policy and one under v4 give different fields; tests that list policies gain the new name; two tests keep rejecting the name `aggregate-hv-g1h1-v7` |
| Recorded source bytes | `core/src/libbrecht.ts` is an entry artifact of the frozen Phase 9 M-F/M-K2 protocol, and `runner/test/phase9-mf-mk2-model.test.ts` rehashes the live file, so one added byte fails an existing test (found 2026-11-30, before any code; the first wording named only provenance records and the retired radial packet). `docs/libbrecht-parameters.md` is pinned the same way | WP1b protocol, item 0 | The file is not edited: `sha256sum core/src/libbrecht.ts` still prints `d18d3086…`; exact `npm.cmd test` |
| A live audit of core's exports | `runner/test/phase10-c0v-s6-radial.test.ts` audits every module the core index exports and refuses `process`, `module`, `constructor`, `Reflect`, `require`, any `node:` import and the test-hook names | `runner/src/phase10-c0v-s6-import-audit.ts` | The new core module uses none of them; the test passes unmodified |
| Symmetry lost in evaluated arithmetic | Gather-order reductions under v4 and v5 | Decisions 0023 and 0024 | The policy's boundary update reads one cell; the existing largest-step symmetry test is repeated under it |
| Reporting a property the rule guarantees as a result | Growth equal to transport is true by construction | Rule 9 | Acceptance is against the independent references, not against that equality |
| A vapor pocket decaying to the smallest doubles in a long growth run | The damped boundary solve throws "did not converge" when a candidate a few units above the smallest double meets a coefficient that steps from 1 to 0 at zero, as the rough class does, on a coarse grid. It ended an archived v6 run ([terminal readout](../../evidence/bld-growth-dynamics-2026-10-21/terminal-readout.json), "sigma_b 1e-323 vs iterate 0"), and the balance policy inherits it because the record's item 2 has it use the same solve and residual check (found 2026-11-30 by a reader's hand trace, then executed) | That readout; `solver-cpu/test/lk-balance-policy.test.ts`, "inherits the aggregate solve's loud failure" | The test shows a named throw under both policies at `Δx/X_0` 35 and a clean solve at 2.45, never a stored wrong value. It cannot arise in the static rows. The record that registers the first long growth roster under the policy has to say what a run does when it meets it |

#### WP1b protocol (registered 2026-11-30, after acceptance and before any solver code or run under the policy)

[Decision 0064](../decisions/0064-add-boundary-pixel-balance-surface-policy.md) was accepted as
written on 2026-11-30 ("Accept as written"). The policy's name is now final:
`balance-hv-facet-v7`. Its rule is the record's Decision items 2 and 3, written out in
[spec §4.4, component 3](../attachment-kinetics.md#component-3--vapor-flux-and-ice-gain-coupled-the-robin-condition).
This protocol fixes what is built, which rows run, with which commands, and how the result is
read. It is committed before the first line of solver code. Everything under it is numerics
verification with test hooks and development evidence; none of it is validation.

A read-only map by six reader agents and one completeness critic came first (workflow
`wf_3247368a-405`; nothing was run). One of its findings changes where the policy is registered,
so it is fixed here before any code exists.

**0. The file the plan named cannot be edited, and is not.** The record and WP1b's third step
expected the name to be added in `core/src/libbrecht.ts`. That file's live bytes are an entry
artifact of the frozen Phase 9 M-F/M-K2 protocol (`research/phase9-mf-mk2-protocol-v1.json`:
23328 bytes, sha256 `d18d3086…`), and `runner/test/phase9-mf-mk2-model.test.ts` rehashes the live
file against it, so one added byte fails an existing test. The record's rule for that case is to
stop and return to the maker, and this program may not edit a Phase 9 protocol. The edit is
therefore not made. The policy is registered in a new module beside that file, which wraps the
executed guard, predicates and classifier and adds the fifth name; `core/src/libbrecht.ts` and
every Phase 9 pin stay byte-identical, and no existing test or pin is changed. This is a change
of where the name lives, not of the decision: the rule, its tests, its refusals and its criteria
are the record's. It is reported to the maker with the results.

**1. What is implemented, and where.**

- `core/src/surface-policy.ts` (new): the policy union widened by the new name; the runtime
  guard; the drift predicate, true for the new policy because it keeps the v5/v6 identity; the
  opposing-order predicate, false for it because it reads no opposing cell; a classifier that
  gives the new policy `aggregate-hv-g1h1-v6`'s table by delegating to the executed classifier;
  one predicate that names the balance law; and one function that returns `A_b` from the raw
  counts `(n_T, n_Z)`. For the four executed policies each function returns what
  `core/src/libbrecht.ts` returns.
- `core/src/index.ts`: the package exports those names from the new module. `core/src/checkpoint.ts`:
  the version-2 final snapshot takes its policy guard and type from the new module, two import
  lines, so a snapshot may name the new policy. Both files are in the closure of the retired
  August radial packet, which the record does not reopen; eight of that closure's 23 files
  already differ from the live tree, `core/src/index.ts` among them.
- `solver-cpu/src/lk-solver.ts`: inside the aggregate sweep, after the unchanged smoother, a
  boundary pixel under the policy is solved from its own candidate by a new function that
  mirrors the aggregate solve (finite check, zero coefficient at or below zero, the same damped
  fixed point, tolerances and failure); the fill rate carries `A_b`; a new read-only accessor
  returns a boundary pixel's candidate, boundary value, coefficient and area after an accepted
  relaxation, and the existing `boundaryState` refuses the policy by name; timeline events are
  refused under the policy before any mutation; the ledger's one-sentence claim names the
  policy's geometry. The stored coefficient stays the bare `alphaHK`.
- `runner/src/main.ts`: the command line refuses `--surface-policy balance-hv-facet-v7` by
  name. The record does not list this refusal; it is added because Decision item 8 and the
  charter allow a growth run only from a registered roster with a matched v6 control, and the
  flag would otherwise be an open route. A registered growth roster lifts it.
- Not touched: `core/src/libbrecht.ts`; the smoother; the opposing-pixel solve and the fill of
  v4, v5 and v6; `legacy-v3`; the runner's default; `gate2b`; the Phase 6 registration; the GPU
  solver; the two resume formats; the four experimental options. Each keeps its statements and
  its operand order, so every executed path stays bit-identical.

**2. Unit tests, written with the implementation** (spec §4.4, tests 8 to 10; forecast F25), in
new files so that every existing test file but one stays byte-identical:
`core/test/surface-policy.test.ts`, `solver-cpu/test/lk-balance-policy.test.ts`,
`solver-cpu/test/known-answer-balance.test.ts`, and one case each for the runner and the GPU
refusals. `core/test/libbrecht.test.ts` gains the new name in the test that lists the recognised
policies; no existing assertion is edited.

- *Identity.* With its own copy of the smoother the test rebuilds every boundary pixel's
  candidate from the field before one sweep and requires
  `sigma_cand − sigma_b = (3/14)·(Δx/X_0)·A_b·alphaHK·sigma_b` for the solved pair
  `(alphaHK, sigma_b)` the fill will use, with `A_b` recomputed from the raw counts, to an
  absolute tolerance of a few units in the last place of the candidate. The stored coefficient
  is separately checked against the kinetics recomputed outside the solver at the stored
  boundary value, class and noise bit, to the solve's own residual tolerance, and exactly for a
  constant. Bodies: the canonical 19-site seed, a pit, a one-layer groove and a two-layer
  groove. Kinetics: production parameters, a constant coefficient, and noise on. Fields: the
  uniform start and arbitrary positive fields, in the reflecting diagnostic mode where one sweep
  is accepted. No pixel with a positive candidate has negative exchange, none removes vapor
  without credit, and a pixel with zero coefficient or a candidate at or below zero keeps its
  candidate.
- *Not an alias.* From the same options and a nonuniform field, one sweep under the new policy
  and one under `aggregate-hv-g1h1-v4` give different fields; a name added to the guard alone
  would run v4's arithmetic.
- *Planar law.* The two steady profiles are fixed points of one sweep in a facet interior, and
  the fill rates give `alphaHK·v_kin·sigma_b` as the normal speed of both flat facets. Negative
  controls: with the `[20]` area set to `4/3` and to 1 the same checks fail.
- *Symmetry, ledger, checkpoints, refusals.* Exact D6h invariance of field, fills and attached
  set at the largest registered fill step, `cflFill` 0.2, on the monopole-matched shell; placed
  fill plus clipping equal to the demand recomputed outside the solver across saturating steps;
  a version-2 snapshot round trip of the policy name; one named refusal each for the v3 resume
  export, the discovery resume export, the four experimental options, a timeline event (with
  the mutation epoch, the cycle phase and the field unchanged after it), the runner flag and the
  GPU conversion.
- *Harness.* Companions of the existing harness tests under the new policy: chunked and
  restarted relaxation reproduce one uninterrupted solve bit for bit; the growth total is the
  fill the solver then places, cell by cell, with `A_b`; growth is within 1% of the strength of
  the field's far `1/ρ` term, the one check of the balance that does not pass through a copy of
  the stencil; a row of one policy is refused by a table of the other; and a control that
  weights `[20]` by 1 fails the growth-equals-transport check on a prism.
- *Nothing else moves.* Exact `npm.cmd test`. The committed 34 v6 rows still join, and the v6
  table the harness assembles from them is byte for byte the committed `table.json`. After the
  solver edit the eight quickest v6 rows (`k3-block-3-7`, `k3-block-7-15`, `k1p-ball6`,
  `k1-ball6-a1`, `k1-ball6-a0p1`, `k1-ball6-a0p01`, `k3-plate-13-7`, `k3-column-3-29`) are run
  again under v6 and their sweep counts, both raw sums, the residual and the exchange diagnostic
  compared bit for bit with the committed rows. If an existing test or pin fails, the work
  stops and returns to the maker.

**3. Roster.** The 34 rows of the WP1 protocol, item 4, with one condition changed:
`surfacePolicy` is `balance-hv-facet-v7`. Shapes, coefficients, pressures, domains, K4 domains,
hooks, marks, the tolerances (`relaxTol` 1e-9, `divTol` 1e-7) and the fixed-σ shell are the
registered ones, and the roster's ids and fields do not change. The 34 reference rows are reused
as committed, from `evidence/phase10-known-answer-v1/rows/`: a reference is computed from the
shape, the cavity, the coefficient and the conditions, never from the surface policy, and none
is recomputed. The acceptance step checks that every row's reference value equals the committed
table's bit for bit.

**4. Harness changes** (`verification/known-answer/`, the one named harness of decision 0063
item 4; no new route to the test hooks).

- A lattice row names its policy. The harness admits exactly two: `aggregate-hv-g1h1-v6`, whose
  rows and table keep their committed form and schema, and `balance-hv-facet-v7`, whose rows
  and table get a second schema that records the policy. `lattice`, `table`, `run-roster.ts`
  and `resume-proof.ts` take `--policy`; without it they mean v6, so every command recorded for
  WP1 still means what it meant. No exported type or function gains a required member.
- A saved stage records its policy, and a row refuses to resume from a stage of another policy.
  Rows of the two policies go to different output directories, the new one empty at the start,
  and a finished file is never overwritten.
- Under the balance policy the row stores the sum of `alphaHK·sigma_b` for each `(n_T, n_Z)`
  class, and the growth total is those sums weighted by `A_b`, which the row step and the table
  step each write out for themselves from the registered rule; the row step also compares its
  `A_b` with the solver's accessor and counts any difference, and a row with one is refused.
- The table step takes `--policy` and refuses, by name and with a nonzero exit, a directory
  that holds a lattice row of any other policy. A table of the balance policy records the
  policy; refuses a row whose growth over transport is not within 1e-6 of 1, whose smallest
  local exchange of the last sweep is negative, or whose stored and solver areas differ; and does
  not re-mark WP1's forecasts F5 to F17, which are statements about v6.
- A new `acceptance` step reads the finished balance table and the committed v6 table and
  computes the three criteria of item 6 and the marks of F18 to F24. It requires all 34 rows,
  none refused and none missing. It reads what the row and table steps wrote and launches
  nothing, so no step supplies both sides of its own comparison. For the eleven rows the design
  probe already ran it also reports the oracle's total beside the probe's.

**5. Commands.** From the repository root, with the runtime in `.nvmrc`.

```text
npx.cmd vitest run core/test/surface-policy.test.ts core/test/libbrecht.test.ts solver-cpu/test/lk-balance-policy.test.ts solver-cpu/test/known-answer-balance.test.ts solver-cpu/test/known-answer.test.ts
npm.cmd test
node verification/known-answer/main.ts table --in evidence/phase10-known-answer-v1/rows --out out/phase10-known-answer-balance-checks/v6-table.json
node verification/known-answer/main.ts lattice <each of the eight quickest rows> --out out/phase10-known-answer-balance-checks/v6-rows
node verification/known-answer/main.ts lattice k1-ball12-a1 --out out/phase10-known-answer-balance --policy balance-hv-facet-v7
node verification/known-answer/resume-proof.ts k1-ball12-a1 --out out/phase10-known-answer-balance-resume --compare out/phase10-known-answer-balance --policy balance-hv-facet-v7
node verification/known-answer/run-roster.ts --out out/phase10-known-answer-balance --policy balance-hv-facet-v7 --concurrency 8
node verification/known-answer/main.ts table --in out/phase10-known-answer-balance --references evidence/phase10-known-answer-v1/rows --policy balance-hv-facet-v7 --out out/phase10-known-answer-balance/table.json
node verification/known-answer/main.ts acceptance --table out/phase10-known-answer-balance/table.json --control evidence/phase10-known-answer-v1/table.json --probe evidence/phase10-closure-design-probe-v1/summary.json --out out/phase10-known-answer-balance/acceptance.json
```

The first radius-12 row gives the cost under the new policy. The kill-and-restart proof on that
row is recorded before the roster starts: the saved stage changes, and the largest v6 row took
59 minutes. A static row is one relaxation with no interface update and restarts from its saved
field, which is the harness's own staging and not one of the solver's resume formats; Decision
item 8's one-hour rule for growth runs is read as met for static rows by that recorded proof, as
WP1's protocol read it. Rows are separate single-threaded processes, at most eight at once. The
v6 rows cost 4.7 core-hours at eight at a time on a loaded host, a figure that does not transfer
to the new policy; in the design probe the new rule needed about 5% more sweeps. The actual
concurrency and commands go on the results page. Row output goes to the ignored
`out/phase10-known-answer-balance/`. The 34 lattice rows, the table, the acceptance file, the
restart proof, one results page and one review record go to
`evidence/phase10-known-answer-balance-v1/`, pinned in `evidence/MANIFEST.json`.

**6. Criteria, fixed before any run** (decision 0064, Decision item 7, copied verbatim):

> 7. **Acceptance, fixed here before any run.** Two kinds of check, kept apart because only the
>    second can reject the rule.
>    *Checks that the code is the rule.* The first three hold by construction; a failure is an
>    implementation error and is fixed. The fourth is different: if an existing test or pin
>    fails, the work stops and returns to the maker.
>    - *Identity.* On arbitrary fields and on the canonical seed, a pit, a one-layer groove and a
>      two-layer groove, with production kinetics, with a constant coefficient and with noise on:
>      the equation of item 4 holds at every boundary pixel to rounding, no pixel with a positive
>      candidate has negative exchange, and a pixel with zero coefficient keeps its candidate. On
>      the 34 rows growth equals transport, to rounding inside the solver and to 1e-6 as the
>      harness rebuilds the exchange from the stored field.
>    - *Planar law.* The two steady profiles of item 3 are fixed points of a sweep in a facet
>      interior, and the fill rates give the stated normal speeds. Negative controls fail a `[20]`
>      factor of `4/3` and of 1 under this policy.
>    - *Symmetry, ledger, checkpoints.* Field, fills and attached set stay exactly D6h-invariant at
>      the largest admissible fill step. Placed fill plus clipping equals demand recomputed outside
>      the solver across saturating steps. A version-2 snapshot round-trips the policy name, and
>      each refusal of item 5 is tested.
>    - *Nothing else moves.* Every existing test and pin passes unmodified under exact `npm test`.
>      Tests that enumerate the recognised policies gain the new name; no assertion about v3 to v6
>      is edited.
>
>    *Tests that could reject the rule.* The 34 registered rows are re-run under the policy
>    through the named harness with shapes, domains, conditions and references unchanged.
>    - (a) *No regression of the field.* On every row the absolute error of the single total is at
>      most the absolute transport error of the same row under v6 plus 0.5 percentage points. This
>      is a guard, not an accuracy test. Sixteen rows are perfect absorbers, five of the six marks
>      among them; on the six of those the probe ran the policy differs from v6's transport by
>      under 0.1 point, and F20 forecasts at most 0.15 for the other ten. At `alphaHK` 0.01 the
>      allowance is 19 to 47.5 points.
>    - (b) *An absolute bound where the policy differs from v6.* On the twelve finite-kinetics
>      ball rows of radius 12 and 24 (three coefficients, both domains) the absolute error is at
>      most 10%, G2's own stop threshold. Under v6 the worse total of each of those rows is 18%
>      to 33% from its reference. The probe ran two of the twelve, at +5.004% and −3.04%. Radius
>      6 is below the marked resolution and is reported without a bound; the probe reads +9.94%
>      there at `alphaHK` 1.
>    - (c) *The registered trend.* In the base domain, at `alphaHK` 1, the error magnitude falls
>      from radius 6 to 12 to 24, as K1's check reads. The same is read for the perfect-absorber
>      balls, where it is a guard like (a).
>
>    Also reported, and not a rejection criterion: G2 and K4 read by their registered rules.
>    If (a), (b) or (c) fails, the policy is not adopted as specified: the result is reported, no
>    factor is tuned in response, and another closure needs another record. A face-placed variant
>    in particular may not be proposed on the strength of static rows, which compare with the
>    attached body alone, the geometry at which the face sits, and so favour it.
>    *Accepted untested by this record.* Production kinetics. Growth in time: K5 under WP3 is its
>    first test. Concave bodies and openings beyond the identity. Finite kinetics on prisms, for
>    which no reference exists. The prism area itself: none of (a) to (c) tells `2/sqrt(3)`
>    from 1, and the fallback rule passes all three on the eleven probed rows, so that value
>    rests on item 3's derivation and on the probe's flat-facet runs. Convergence with resolution
>    on rounded surfaces at slow kinetics, which is not expected (see Consequences).

**7. How the criteria are computed.** The single total of a row is its transport error. Growth
equals it to 1e-6, or the row is refused as an implementation error.

- (a): on each of the 34 rows the absolute single-total error is at most the absolute
  `transportError` of the same row in the committed v6 table plus 0.005.
- (b): on the twelve rows `k1-ball12-a1`, `k1-ball12-a0p1`, `k1-ball12-a0p01`, `k1-ball24-a1`,
  `k1-ball24-a0p1`, `k1-ball24-a0p01` and their six `-k4` rows the absolute single-total error
  is at most 0.10.
- (c): the error magnitude falls strictly from `k1-ball6-a1` to `k1-ball12-a1` to
  `k1-ball24-a1`, and from `k1p-ball6` to `k1p-ball12` to `k1p-ball24`. Both readings must hold.
- G2 and K4 are read from the table's `gateG2` block by the registered rules and reported. They
  are not criteria.

**8. Forecast marks** (the record's Marking paragraph; bounds inclusive, unrounded fractions).

- F18: all 23 unprobed rows have growth over transport within 1e-6 of 1.
- F19: `k2-oblate-32-8`, `k3-plate-25-13` and `k3-column-7-61` are at most 5% in magnitude,
  `k2-prolate-8-32` is above 5% and at most 10%, and `gateG2.worstBand` equals `recorded`.
- F20: on each of the ten unprobed perfect absorbers (`k1p-ball24`, the four K2 rows,
  `k3-plate-25-13`, `k3-column-7-61` and the three K3 `-k4` rows) the v6 transport error minus
  the new error lies in 0 to 0.0015.
- F21: `k1-ball24-a1` reads +2.5% to +3.4%.
- F22: `k1-ball12-a0p1` reads +1% to +5% and `k1-ball24-a0p1` reads −1% to +3.5%.
- F23: `k1-ball24-a0p01` reads −9% to −2%.
- F24: at least nine of the twelve K4 pairs change by under one point, the `k3-block-7-15` pair
  does not, and `gateG2.verdict` equals `domain-change-above-one-point`.
- F25 is marked from the unit tests of item 2. F26 stays open until K5.
- *Added 2026-11-30 after the non-author code review, before any registered row.* A row that
  would miss F18 is one the table step refuses (item 4), and the acceptance step then scores no
  forecast at all. If that happens F18 is marked by hand from the refused row's own lattice
  file (`totals.growthCapacitanceCells` over `totals.transportCapacitanceCells`), the
  acceptance file names the row and the reason, and a miss on a protocol run stays a miss even
  if a corrected re-run later reads hit. One refusal of the balance table was in the code and
  not in item 4's list, and is registered here: a row whose reported exchange differs from its
  summed kinetic sink by more than 1e-9 of the larger of the two is refused (Decision item 7,
  "to rounding inside the solver").

The eleven rows the probe ran are `k1-ball6-a1`, `k1-ball6-a0p1`, `k1-ball6-a0p01`,
`k1-ball12-a1`, `k1-ball12-a0p01`, `k1p-ball6`, `k1p-ball12`, `k3-plate-13-7`, `k3-block-3-7`,
`k3-block-7-15` and `k3-column-3-29`. The other 23 are the unprobed rows. For the eleven, the
oracle's value against the probe's is a check of the implementation and not a forecast.

**9. Stops.**

- An existing test or pin fails on an edit: stop and return to the maker.
- A row does not converge: it is recorded as such, the tolerances stay, and the table is
  incomplete until the maker reads it.
- (a), (b) or (c) fails: the policy is not adopted as specified. The result is reported, no
  factor is tuned in response, and another closure needs another record.
- Nothing here starts a growth run, a campaign, a timeline run or a GPU port, and no default
  changes. Which policy K5, V5 and WP8 run under stays with the maker.

### WP2 — Levitation histories on an exact kinetic sphere (Nov 30 to Dec 11)

- [x] Restore the sixteen histories (`harrison-2016.zip`, record `CUR-P0-HARRISON-POKRIFKA`) from
      the NAS collection and verify hashes against the Phase 8B record. Check: restore verification
      passes; source rows stay NAS-only. Done 2026-11-29 by the route recorded under
      [Plan changes](#plan-changes):
      `npm.cmd run assets:restore -- --collection research-private-freeze@2026-08-11 --to out/restores/research-private-freeze-2026-08-11`
      restored 3,778 files / 2,024,519,833 bytes, tree SHA-256
      `82a5527798cf3dd03f7f24a02d0ca3e5054edf62c69825ec333ad0bdf08e00ca`, and
      `npm.cmd run assets:verify-restored -- --collection research-private-freeze@2026-08-11 --from out/restores/research-private-freeze-2026-08-11`
      passed. The scorer regenerates the Phase 8B rows in memory with the registered producer and
      refuses to score unless all sixteen match
      [the Phase 8B record](../../evidence/phase8b-native-histories-v1/records.jsonl) and the six
      match the Phase 9 launch manifest. Row bodies are never written to disk. The restored tree
      is declared scratch: it is an exact copy of an immutable NAS collection and may be deleted.
- [x] Add a kinetic-sphere comparator in a new file beside `runner/src/phase9-dbt-model.ts`,
      importing its exported transport helpers and leaving every frozen Phase 9 file and protocol
      untouched. The surface takes up mass at `4 * pi * r^2 * rhoIce * alphaHK(s) * vKin * s`,
      with `alphaHK` and `vKin` called unchanged from `core/src/libbrecht.ts`. Matching that to the
      Phase 9 transport, surface supersaturation `s` solves
      `s * (1 + rhoIce * vKin * r * G * alphaHK(s)) = sigma` with `G = Rv + Rh`, and
      `dm/dt = 4 * pi * r * (sigma - s) / G`; same RK4 one-second grid as Phase 9. `vKin` already
      contains the vapor-to-ice density ratio, so it is multiplied by the ice density and never by
      the vapor density. Here `rhoIce` means core's `C_ICE * M_MOL`, 930 kg/m3, not Phase 9's 910
      (Plan changes, kinetic flux convention). Planning-session checkpoint: for a 10.3 µm particle at -35.7 C and 97 kPa
      the number `rhoIce * vKin * r * G` is about 84. Check: with the kinetic resistance set to
      zero it reproduces 87.45272 to seven digits. Done 2026-11-29: reproduced, with all six
      per-history values and the registered held-out multiplier score 0.6578183; the kinetic
      number for that particle is 85.50612 under core's own saturation density.
- [x] Record the fairness check for the levitation comparison in the results page before G1 is
      reported: what the experiment did, what the kinetic sphere represents and what it cannot.
      The amended charter §3.2 applies "each admitted by a recorded fairness check" to this
      comparison too. Check: section present in the results page. It sits in `notes.md` beside the
      page, which was split on 2026-11-29 to keep the page near two pages.
- [x] Run all-basal and all-prism surfaces as the bracket, for M1, CAK and the no-dip set, with the
      Phase 9 transport constants. The three sets are reported as separate named arms and never
      pooled (charter §3.3, results from Nakaya-informed inputs). Check: G1 score table for the six registered histories by Dec 4.
- [x] Score once on the other ten histories, which Phase 9 left outside its 205–240 K domain.
      Check: table committed; all sixteen labelled development evidence.
- [x] Add the descriptive baseline: one constant `alphaHK` fitted leave-one-history-out. Check:
      fold table committed beside the registered rescale score.
- [x] Reconcile with the measurement paper, which reports fitted `alphaHK` from 0.008 to 1 across
      its heterogeneous cases, and search for an existing published comparison of these histories
      with nucleation-limited kinetics. Check: both recorded in the note with locators. Done
      2026-11-29: the results page has the reconciliation and
      [`research/phase10-wp2-source-currency.md`](../../research/phase10-wp2-source-currency.md)
      has the literature and source-currency check. The paper fits the shape of each growth curve,
      so its coefficients do not depend on the stated supersaturation; the scorer fits the absolute
      rate. The two agree only at 28.6%. No published comparison with the barrier law was found;
      the measuring group compared the histories with a nucleation-limited law of another form.
- [x] Two-page note with scores, figure and limits (Snomax-frozen droplets, electric field,
      unobserved shape and crystal structure). Check: committed by Dec 11. The [results page](../../evidence/phase10-kinetic-sphere-v1/README.md)
      of 2026-11-29 has the scores, the reconciliation and the limits, with the fairness check in its
      notes file. The figure was added on 2026-11-30: predicted over observed mass ratio at 300 s
      for every history and the continuum and M1 arms, drawn by `figure.mjs` from `table.json`
      alone, so no source row enters it and no number changed.

Verification of the WP2 code, 2026-11-29: exact `npm.cmd test` at clean `eda4a5c` on Node
v24.13.1 exited 0 with 260 test files and 3176 tests passed, 23 skipped, in
1079.42 s ([receipt and raw log](../../evidence/phase10-kinetic-sphere-v1/verification.json)). That is a
repository check, not a scientific gate result. The scores themselves were recomputed
independently in the [gate review](../../evidence/phase10-kinetic-sphere-v1/review.md).

### WP3 — Faster oracle with exact stepping (Dec 7 to Dec 18; needs 0063 and a further record)

- [x] Before any stepping code: a further decision record for the event-limited mode. Decision
      0063 names the mode but does not quote charter §2.4 or the Phase 2b fill-CFL clause, and
      the solver spec says adopting such a step "requires a later amending ADR, a committed new
      protocol before its first run, and a full two-temperature rerun"
      ([attachment kinetics §4.4](../attachment-kinetics.md)). The record quotes those clauses,
      amends the spec, requires the protocol, follows the spec's rule for an unattached `f = 1`
      cell and replaces the spec's snap of tied cells with its item 3's margin of
      `4·Number.EPSILON` on the step, and says how the rerun requirement is met for an opt-in mode. The
      same record, or another, decides whether the rough-site repair is an explicit opt-in or a
      new named surface-policy version; the default path does not change. Check: record accepted
      by the maker before the first stepping commit. Done 2026-12-01:
      [decision 0065](../decisions/0065-add-event-stepping-accelerated-relaxation-and-rough-site-completion.md)
      was accepted as written, with item 8, the repair as an explicit opt-in on v6; the charter is
      at v1.34 and spec §4.4 holds the modes and tests 12 to 16 (Plan changes). Its item 9's
      corrections are applied to this step, to the accelerated-relaxation, event-stepping, repair
      and acceptance steps below, to K5's trigger, the G3 row, F7 and the WP3 lessons rows.
- [x] Commit the protocol here before any WP3 code, as decision 0065 item 9 requires: rosters,
      harness path, commands, test files and cases, and the record's criteria copied verbatim.
      Check: the protocol commit precedes the first WP3 code commit. Done 2026-12-01: the
      [WP3 protocol](#wp3-protocol-registered-2026-12-01-before-any-wp3-code) is registered below
      the step list, before any WP3 code (Plan changes).
- [x] Confirm by test that the relaxation does not read the per-cell fill array, so the field is
      unchanged between attachments. Check: test committed. If false, stop and record it. Done
      2026-12-01: case 4 of `solver-cpu/test/lk-oracle-modes.test.ts` passes under v6 and v7,
      plain and accelerated, so there was no stop (Plan changes).
- [x] Opt-in accelerated relaxation (decision 0065 item 2): the accelerator, named in the
      protocol, wraps the existing sweep, restarts its history in each relaxation, keeps every
      sweep's drift check and decides convergence on a final plain sweep applying the current
      convergence tests. Conjugate gradients, which would replace the sweep rather than wrap it,
      are not part of that record. Check: default-path golden tests unchanged. Done 2026-12-01:
      every existing test passes unmodified under exact `npm.cmd test` at `8aa9d7a` (282 files,
      3,636 tests, 23 skipped; [receipt](../../evidence/phase10-oracle-modes-v1/verification.json));
      its acceptance is test (ii), below, which passed on all three rows
      ([WP3 results](../../evidence/phase10-oracle-modes-v1/README.md)).
- [x] Opt-in event stepping (decision 0065 items 1 and 3): an update that advances time ends at
      the next cell completion or an earlier cutoff of decision 0059, and attachments and
      monopole-shell refreshes that need no time get updates of their own. No scheduled
      environment events, since the mode refuses timeline events, and no 1% rule, since item 3 (b)
      keeps the monopole shell self-consistent. Check: decision 0065's test (i) (spec §4.4 test
      13): on short cases the existing stepping converges toward it as fill-CFL is halved three
      times, from 0.1 to 0.0125. Done 2026-12-01: test (i) passed at N 10 in all six cases, both
      policies, with D(0.1)/D(0.0125) from 6.84 to 9.34 against the fourfold rule. At -15 C the
      ratio divides two one-step rounding lags (Plan changes, WP3 run).
- [x] The rough-site repair, decision 0065 item 8: the opt-in `boundaryZeroCrossing: "complete"`
      under v6 only, acting only where the existing solve fails. Check: test (iv) (spec §4.4 test
      16), the first four of the November 22 diagnosis's `futureChecks`, a replay of the three
      retained failure checkpoints among them; convergence tolerances are not relaxed, and the
      failed rows are not continued (item 6). Done 2026-12-01: with the option off all three
      checkpoints throw the archived message, with it on all three complete the failing
      relaxation and the next cycle with every check passing, the 34 v6 known-answer rows rerun
      with the option on reproduce their table, and futureCheck 4, exact `npm.cmd test`, passed at
      `8aa9d7a` and again at `3759550`.
- [x] Record the stepping and relaxation mode in every output. Check: a test fails when the
      field is missing, and a comparison across different modes is refused unless it is named.
      Done 2026-12-01: `modeRecord()` carries the modes, `validateRecord` refuses a record that
      lacks any mode field, and the table refuses a mix of modes outside the named comparisons
      (`solver-cpu/test/oracle-modes-harness.test.ts`; Plan changes).
- [x] Acceptance by decision 0065's tests (ii) and (iii) (spec §4.4 tests 14 and 15). (ii), G3,
      with the old stepping: three archived N64 rows, each run plain and accelerated from its pause
      state through the second attachment batch after it, so that relaxations after attachments
      are measured; the plain run reproduces the archived batches, fields agree within 1e-6 of the
      far-field value at every matched tick, the attachment order matches apart from ties, and
      sweeps and wall time are recorded per relaxation. (iii): event stepping from the seed, once
      switching exactly at 4.375 s and once per archived row at its recorded switch time, which
      separates stepping from the late switch. Check: G3 table committed by Dec 18. Done
      2026-12-01, early: (ii) passed on all three rows. (iii) matched on c025 and not on c0125 or
      c00625. At the tenth post-switch group those two archive rows attach the 24-site lateral
      group first, while event stepping attaches a 12-cell axial group 51 and 58 ms before it, so
      K5 waits for the maker; decision 0065 gives (iii) no other consequence.

#### WP3 protocol (registered 2026-12-01, before any WP3 code)

[Decision 0065](../decisions/0065-add-event-stepping-accelerated-relaxation-and-rough-site-completion.md)
was accepted as written on 2026-12-01 (charter v1.34). Its item 9 requires this protocol before any
WP3 code: "rosters, harness path, commands, test files and cases, these criteria verbatim". Three
read-only maps came first (code, assets, costs; scratch files only), then a draft, three read-only
challenges of it (numerics, rules, facts) and a revision that applied their findings. The code
and asset maps, the draft, the numerics challenge and the revision ran on Claude Opus 5.5, the
cost map and the rules and facts challenges on Claude Sonnet 5.5, each from the record, the
repository and the files its brief named, without the session's conversation. The code map
read `solver-cpu/src/lk-solver.ts` at `3fc5a80` and ran one scratch scalar copy of the boundary
solve; `solver-cpu/src`, `core/src`, `runner/src`, `verification/known-answer/`, `vitest.config.ts`
and `tsconfig.json` are unchanged from `3fc5a80` to `9c0eadc`, the head when this text was revised,
and the registering commit re-checks that against its parent. The asset map ran the read-only NAS
commands of [local assets](../local-assets.md) and opened no archive or member index; the cost map
ran nothing. The numerics challenge ran a scratch probe of item 2's method on N64 states built from
the seed under (ii)'s c025 conditions, importing the solver's source and writing nothing to the
repository; its scripts and logs, the three challenges' findings and the change log are committed
with this protocol in
[`evidence/phase10-oracle-modes-v1/challenge/`](../../evidence/phase10-oracle-modes-v1/challenge/).
No repository test or build ran for this registration. Everything below is numerics verification
and development evidence: no validation, habit or gate claim, no default change (decision 0065
item 6), and test hooks only where item 1 allows them. G2 has not passed, so G3's ratio opens
nothing (G3 row).

**1. Package and repository.**

- *Options.* `LKSolverOptions` gains three optional fields, the record's provisional names kept as
  final: `steppingMode: "fill-cfl" | "event"`, `relaxationMode: "plain" | "accelerated"` and
  `boundaryZeroCrossing: "throw" | "complete"`, each defaulting to its first value. Each becomes a
  `readonly` field assigned in both constructor branches (the adoption branch returns early at
  `lk-solver.ts:660`). No setter exists.
- *Admitted* (items 1 and 8). Either mode under `aggregate-hv-g1h1-v6` or `balance-hv-facet-v7`,
  any far field, and under v6 with the width options of decisions 0058 and 0059. The completion
  under v6 only, width options allowed. The completion may combine with either mode; no registered
  run combines them.
- *Refused by name*, each placed after the R26 hook guard, which stays the first validation
  (`lk-solver.ts:712-722`, pinned at `solver-cpu/test/lk-solver.test.ts:1282-1293`), each with a
  test and a control that the admitted configuration constructs:
  - either mode, or the completion, under `legacy-v3`, `aggregate-hv-g1h1-v4` or `-v5`;
  - either mode, or the completion, with `experimentalFacetDips` set, or with
    `experimentalHoleFilling` set to either value, `"enabled"` or `"disabled"` (decisions 0055 to
    0057; for the completion this is the protocol's reading, because item 8 names only the width
    options as allowed). Left unset, the unchanged hole-fill rule stays active
    (`lk-solver.ts:2421`), and every mode case below leaves both options unset;
  - the completion under v7 ("v7 refuses it until a run needs it");
  - in the event mode: `noiseEpsilon` above 0 (noise is keyed to `tick`, `lk-solver.ts:1592`); an
    explicit `cflFill` (the protocol's reading of "the fill-CFL as not applicable in the event
    mode": the field keeps its default, is never read, and every record says not applicable); and
    a timeline event, refused in `applyTimelineEnvironment` beside the existing refusals and before
    `beginMutation` (`lk-solver.ts:1250-1267`), so the mutation epoch, cycle phase and field stay
    unchanged;
  - an unknown value of any of the three fields.

  Timeline events under v7 stay refused exactly as decision 0064 left them.
- *Records* (item 4). `tick` already counts every update, zero-time ones included
  (`lk-solver.ts:2322`). A read-only accessor `modeRecord()` returns `steppingMode`,
  `relaxationMode`, `boundaryZeroCrossing`, `cflFill` (the number, or `"not-applicable"` in the
  event mode) and the run counts `zeroTimeTopologyUpdates`, `farFieldUpdates` and
  `zeroCrossingCompletions`; for the last update, its kind (`"fill-cfl"`, `"topology"`,
  `"far-field"`, `"step"` or `"stalled"`), its fill step and, in the event mode under
  monopole-matched, the largest shell-target difference item 3 (b) tested; and for the last
  relaxation, its extrapolations, its restarts, the wall time it spent in extrapolation, and its
  zero-crossing completions in its final sweep and over all its sweeps. The extrapolation time is
  read from `performance.now()`, a web-standard clock present in Node and in a Web Worker, in the
  accelerated mode only; no result, criterion or bitwise comparison reads it. `RelaxationReport`
  and `SurfaceReport` gain no key in any mode: the discovery runner writes both whole into its
  event lines (`runner/src/post-phase10-discovery.ts:946`, `1093`, `1109`), so a new key would move
  default output bytes. In the event mode `deltaTimeSeconds` is the fill step, the time the fill
  used: 0 for a zero-time update or a stall. The change of `simTimeSeconds` can differ from it by
  rounding (a cutoff reached by rounding, or a step below half an ULP of `simTimeSeconds`);
  trajectories record both, and ledger recomputations use the fill step. Every harness record and
  table carries the three mode values and the three counts; a record missing one is refused by
  name (tested, item 5); a table refuses mixed modes outside the comparisons item 7 names.
- *Resume, restore and snapshots* (item 4). `exportDiscoveryResumeState` (`lk-solver.ts:1028`) and
  `resumeStateV3` (`1087`) refuse, by name and before their other checks, a solver whose mode or
  option is not the default. `LKSolver.restoreDiscovery(decoded, modes?)` gains the record's
  construction-time argument: `modes` admits exactly `{ relaxationMode: "accelerated" }` (test
  (ii)) and `{ boundaryZeroCrossing: "complete" }` (test (iv)) and refuses any other key or value
  by name, event stepping included, since no test restores into it. It travels inside the
  one-shot `LK_RESUME_ADOPTIONS` value (`lk-solver.ts:352`, `525-534`), never as a public
  constructor parameter, and the restored solver applies the refusals above. `fromResumeStateV3`
  is unchanged: the (ii) and (iv) checkpoints are decision 0060's discovery format, because their
  width rows are refused by `resumeStateV3` (`lk-solver.ts:1088-1091`). Restored runs claim no
  resumed equality and extend no row's evidence. The version-2 final snapshot is built by callers
  from public fields and cannot see a mode (`core/src/checkpoint.ts:471-494`, `666-712`), so "no
  version-2 final snapshot is written under them" is kept by callers: no WP3 file calls
  `encodeLKCheckpoint`, and the route test checks that.
- *No runner route.* Nothing under `runner/src` names the three fields or passes the restore
  argument. A new test, `runner/test/oracle-modes-route.test.ts`, fails if any `.ts` file under
  `runner/src` contains `steppingMode`, `relaxationMode` or `boundaryZeroCrossing`, or if any file
  of `verification/oracle-modes/` or `verification/known-answer/` contains `encodeLKCheckpoint`,
  `resumeStateV3` or `exportDiscoveryResumeState`. Rule 14A: the plausible failure is an
  accidental flag or helper that routes a mode into the runner, or an ordinary snapshot written
  from a new-mode state; it is accidental and in scope; it would mix modes silently in
  claim-bearing output; the existing check reads only `runner/src/main.ts`, and only for the hook
  names (`runner/test/suite-integrity.test.ts:85-98`); one scan costs seconds. It sees names, not
  every indirect route, which stays with review.
- *Files.* In the solver only `solver-cpu/src/lk-solver.ts` changes: options, refusals, the
  accessor, the accelerated branch of `relaxField`, the event update beside
  `advanceSurfaceUpdate`, the completion in `solveAggregateBoundary`, the export refusals and the
  restore argument. `operator.ts` (the report types), `index.ts` (it re-exports `lk-solver.ts`) and
  `gg-solver.ts` stay unchanged. Not touched:
  `core/` (`core/src/libbrecht.ts` stays `d18d3086…`, pinned by the frozen Phase 9 M-F/M-K2
  protocol; no codec changes, since no format records a mode); `solver-gpu/` (v5 only,
  `solver-gpu/src/lk-conversion.ts:91-92`, so neither mode can reach it); `runner/src`;
  `vitest.config.ts`; `tsconfig.json`; `runner/test/suite-integrity.test.ts` (WP3 raises no
  floor: the record's check keeps every existing test file unmodified, and the floors guard against
  lost files; the new files are named in item 5); every existing test file; every registered
  protocol and archived artifact. WP3 commits stage named paths only.
- *Default bytes.* The default path runs the same statements in the same order. `relaxField` keeps
  its loop on `relaxMaxSweeps`, `let src = this.sigma`, `this.sweep(src, dst)`, the swap and
  `this.sigma.set(src)`, which `runner/test/phase10-c0v-moving-static-reference.test.ts:679-695`
  parses in the live file; the accelerated step is a private method called inside that loop that
  writes into the array `src` holds and never rebinds `src` or `dst`; `boundaryState`'s return
  statements do not change. The dispatch to a private `sweepAggregate` and its six-tuple stay
  (`solver-cpu/test/lk-solver.test.ts:677-692` replaces it on the instance). No private member a
  test reads is renamed (`cycleState`, `boundarySigma`, `volumeRateM3PerS`, `shellRadiusM`,
  `mutationEpoch` and the rest the code map lists). History arrays are allocated only in the
  accelerated mode. Rule 7: no identifier or comment carries a bare Greek letter; the
  accelerator's quantities are named in words.

**2. Accelerated relaxation (item 2): Anderson acceleration of the sweep, depth 10.**

- *Method.* One sweep is a fixed-point map `G` of the field. After every sweep that fails the
  unchanged dual criterion, the next input is Anderson's extrapolation (Anderson 1965, in the form
  of Walker and Ni 2011; both cited from memory for the method's identity only, with no project
  record): with `x` a sweep's input, `g = G(x)` its output and `r = g − x` its residual, and the
  differences between consecutive residuals and between consecutive outputs over the last up to
  ten sweeps, the coefficients minimize the 2-norm of `r` less their combination of residual
  differences, and the next input is `g` less the same combination of output differences. Mixing
  weight one, no damping.
- *Cells.* It acts on the free cells: active vapor cells that are not shell, attached, wall or
  blocked, listed by increasing index at the start of each relaxation (topology is fixed inside
  one). Every other cell keeps what the sweep wrote, so a shell cell holds its target and an
  attached or wall cell holds zero, bit for bit.
- *Least squares.* Normal equations from inner products summed over the free cells in index order,
  kept incrementally: each iteration computes the inner products of the newest residual difference
  with itself and with every retained difference (one new row of the matrix) and of every retained
  difference with the current residual (the right-hand side); every other matrix entry is reused
  while both of its differences remain in the history, and is dropped with them. Solved by
  Cholesky. While a pivot is not above 1e-8 of its diagonal entry, the oldest difference is
  dropped and the factorization repeated; with none left the step is plain. The incremental form is
  part of the method because the extrapolation's cost enters G3's wall ratio: on one probe
  relaxation the numerics challenge measured 9.63 ms per extrapolation with every entry recomputed
  against 5.88 ms incremental, and a wall ratio of 2.70 against 4.01, across G3's floor of 3
  (reported in its findings; that run's log was not retained).
- *D6h.* Each coefficient is one scalar, applied identically at every cell in a fixed order of
  accumulation. From an exactly D6h-invariant state the free-cell set and every history entry are
  invariant, so the members of each orbit get bitwise-equal inputs, and the step keeps the
  invariance the sweep keeps under v6 and v7 (decisions 0023 and 0024); the restart and pivot
  decisions are global, the same at every cell. No equivariance is claimed for a non-invariant
  state, whose index-order sums depend on the order of the cells. The D6h cases of item 5 test
  invariance on the canonical seed.
- *Restart.* The history is empty at the start of every relaxation (the record's restart). Inside
  one it is cleared, and the next input is that sweep's output, when an extrapolated input holds a
  non-finite value or a sweep's residual (its existing `maxAbs / sigmaInfinity`,
  `lk-solver.ts:2226`) exceeds 100 times the smallest residual of that relaxation.
- *Convergence.* Every sweep is the existing `this.sweep(src, dst)` call with its drift finiteness
  and bound checks (`lk-solver.ts:2231-2252`) and is tested by the unchanged dual criterion
  (`2274`). No extrapolation follows a sweep that passes or the sweep that reaches
  `relaxMaxSweeps`. So the accepted field is always a sweep's output: the final plain sweep decides
  convergence, its cache holds the `(alphaHK, sigma_b)` pair the interface update reads, and the
  installed field equals the cached `sigma_b` at every boundary pixel. There is no separate inner
  stop. Every sweep counts against `relaxMaxSweeps`, in `RelaxationReport.sweeps` and toward F7. A
  relaxation whose first sweep passes costs one sweep and equals plain relaxation bit for bit.
- *Why this method.* It needs only evaluations of `G`, so it wraps the sweep unchanged; it needs no
  spectral bound, which Chebyshev iteration would have to carry between relaxations (history the
  record restarts) or re-measure in each; it tolerates the nonlinear boundary solve and the
  non-symmetric boundary update; with unlimited depth on a linear map it is essentially GMRES
  (Walker and Ni 2011, from memory). Depth 10 is a common setting, chosen before any measurement.
  One extrapolation in the incremental form reads or writes about 30 to 40 arrays over the free
  cells. The numerics challenge's probe of this method (three N64 relaxations under c025's
  conditions from the seed, one process on an idle host; `challenge/cold.log`, `second.log`,
  `attach.log`) measured 5.2 to 6.0 ms per extrapolation against about 2.2 ms per plain sweep, so
  an accelerated iteration cost 3.3 to 3.6 plain sweeps; the accelerated relaxations took 14.2 to
  19.5 times fewer sweeps, ran at plain-over-accelerated wall ratios of 3.76 to 5.57, and ended
  within 3.1e-8 of `sigmaInfinity` of the plain fields. Non-transferable (Rule 11): the probe's
  states are not (ii)'s pause states, and its accelerator was a scratch implementation.
- *If it does not help.* Depth, thresholds and the incremental form are fixed here and are not
  tuned after any (ii) run. If G3's wall ratio is under 3, G3's rule applies: stop optimizing;
  plain relaxation stays the only relaxation K5 and later 3D work use, and the result goes under
  Tried and rejected. If an accelerated relaxation in (ii) does not converge within its sweep cap
  or throws, (ii) fails and the mode is not adopted. Another accelerator needs its own protocol
  entry before code; Chebyshev iteration with a per-relaxation spectral estimate is the recorded
  candidate (Tried and rejected).

**3. Event stepping (item 3).** After an accepted relaxation, `advanceSurface` in the event mode
makes exactly one of these updates, tested in the record's order (a), (b), (c); each advances
`tick`.

- (a) *Topology at zero time.* At start of step, every unattached boundary cell with `f === 1` and
  every cell the unchanged hole-fill rule fills (`f < 1 && nTAtt >= 4 && nZAtt >= 1`,
  `lk-solver.ts:2424`) attach together. No time advances and no kinetic fill is placed; hole-fill
  deficit `1 − f` and count are kept as today; an `f = 1` cell adds neither. Each hole-fill level
  is thus its own update. Counted in `zeroTimeTopologyUpdates`.
- (b) *Far field* (monopole-matched only). The staged rate is computed as today
  (`lk-solver.ts:2384-2390`). If the largest absolute difference over shell cells between the
  target from the staged rate and the target from the rate the relaxation used
  (`volumeRateM3PerS`), both by the clamp's own expression (`2138-2147`), exceeds
  `1e-6 · sigmaInfinity`, the update advances no time, places no fill, attaches nothing, and
  publishes for the next relaxation the staged rate at the first such update since the run's start
  or the last attachment or time advance, and from the second on the secant step on the last two
  such updates, `u2 − d2 · (u2 − u1)/(d2 − d1)` with `u` the rate the relaxation used and `d` the
  staged rate minus `u`, or the staged rate when the denominator is zero or the result is not
  finite or is negative. Counted in `farFieldUpdates`. The eighth consecutive such update fails
  the run by name before it publishes, so at most seven occur (protocol reading of "eight such
  updates ... fail the run"). The count and the secant pairs reset at any attachment or time
  advance (protocol reading of "at one topology": a cutoff landing changes the kinetics without
  changing topology).
- (c) *Step.* `step = (1 + 4·Number.EPSILON) · min over boundary cells with rate > 0 of
  (1 − f)/rate`, rates from the cached pair as today (`lk-solver.ts:2336-2356`). When any rate is
  positive and `step` is not finite or not above `2^53 · Number.MIN_VALUE`, the update fails by
  name before any fill. If `experimentalBasalWidthHistory` has `cutoffSeconds > simTimeSeconds`
  and `simTimeSeconds + step >= cutoffSeconds` in binary64, the fill step is
  `min(step, cutoffSeconds − simTimeSeconds)` and `simTimeSeconds` becomes `cutoffSeconds`
  exactly; otherwise the fill step is `step` and `simTimeSeconds += step`. With no positive rate
  the fill step is the time to a cutoff ahead, landing the same way; with neither, the update
  stalls as today (`stalled: true`, nothing advances but `tick`).
- (d) *Completion.* Each boundary cell gains `raw = rate · fillStep`. If `raw >= 1 − f` it places
  `1 − f`, records `raw − (1 − f)` as clipping and completes; else if `f + raw` equals 1 in
  binary64 it places `raw` and completes; else `f += raw`. Decided from start-of-step state;
  completions attach together; this update fills no hole, since (a) takes the next level.
- *Rate published.* Every event update publishes its staged volume rate as the default does
  (`lk-solver.ts:2440`), except (b), which publishes the rate it selects; a zero-time topology
  update so leaves the pre-attachment field's rate, which (b) then iterates (protocol reading; the
  record leaves it open).
- *Ties.* No snap (record, Ties). Each cell's quotient comes from its own rate and fill and the
  minimum is exact, so an orbit with bitwise-equal rates and fills completes together.
- *Width window.* Decision 0059's window stays chosen once per relaxation (`lk-solver.ts:2212`):
  an update landing on the cutoff fills with the pre-switch pair, and the next relaxation switches.
- *Ledger.* Placed fill plus clipping equals `Σ rate · fillStep` over the boundary cells of each
  time-advancing update; hole-fill deficit and count stay separate.

**4. The zero-crossing completion (item 8).** In `solveAggregateBoundary` only, at today's throw
(`lk-solver.ts:1764`), and only with `boundaryZeroCrossing: "complete"`, `sigmaBoundary === 0` and
`sigmaOpp > 0`: the coefficient `c = cellAlphaHK(index, Number.MIN_VALUE)` and the map
`m = sigmaOpp/(1 + c · ratio)` are evaluated; if `|m − Number.MIN_VALUE|` is within the unchanged
residual tolerance (`1763`), the solve returns `{ alphaHKBoundary: c, sigmaBoundary: m, sigmaOpp }`
and counts one completion; otherwise it throws today's error with today's values (`solved` and the
iterate 0), byte for byte (protocol reading of "throws as today"). Counts: per relaxation, the
completions in its final sweep and over all its sweeps; `zeroCrossingCompletions` sums the
final-sweep counts, the pixels whose cached pair the fill used (protocol reading of "counts the
event per relaxation"). The balance solve (`1790-1827`) is untouched. Where the solve succeeds
today the executed statements are today's. At the diagnosed maps the candidate gives coefficient 1
and `sigma_b = 0`, so that pixel's fill rate is 0 (`2351-2352`); the code map's scratch copy of
the solve reproduces this and the (iv) control (4 ULP against iterate 0 at `dx/X_0` 7 and 10).

**5. Harness and test files.**

- *The named harness* for tests (i) to (iv) and their mutations is `verification/oracle-modes/`:
  `cases.ts` (rosters, option builders, registered constants), `trajectory.ts` (drives a
  constructed or restored solver to a stop rule, recording every update and the fields item 6
  names), `inputs.ts` (decodes archived checkpoints and event lines from bytes it is handed, and
  computes F31's hole-fill mapping, item 8), `mutations.ts` (item 7's three source mutations as
  registered replacements, each search text found exactly once), `compare.ts` (every criterion,
  mark, ratio, acting check and refusal, computed from records alone), `run-roster.ts`, and
  `main.ts`, the only file with file I/O, which no test imports. It uses production kinetics and
  never `testMode`, so decision 0063 item 4 is not engaged; it is the only caller outside
  `solver-cpu/test` of the restore argument; it imports from `@vcc/core` and `@vcc/solver-cpu`,
  nothing from `runner/`, and restates the discovery runner's fixed controls and the fw26 rows'
  options under a construction check (item 6 (iii)). `tsconfig.json` already typechecks
  `verification/**/*.ts`.
- *Test hooks.* Only in unit tests under `solver-cpu/test/` and in decision 0063 item 4's harness,
  `verification/known-answer/`, which is also K5's (item 1). WP3 adds one thing to that harness,
  for test (iv): `--zero-crossing complete` on `lattice` and `run-roster.ts`, recorded in each
  row's `run` section with the row's `zeroCrossingCompletions`; absent means `"throw"`, so every
  command recorded for WP1 and WP1b means what it meant. With the flag, `run-roster.ts` schedules
  lattice rows only, as it does for a non-default policy, since no reference depends on the
  option; `table` refuses a directory whose rows differ in it and copies it nowhere.
- *Unit tests* go in new files in `solver-cpu/test/` (the include list is fixed and checked
  exactly, `runner/test/suite-integrity.test.ts:52-60`, and does not cover `verification/`), with
  no Node import; every existing test file stays byte-identical: `lk-oracle-modes.test.ts`,
  `lk-event-stepping.test.ts`, `lk-oracle-modes-suites.test.ts`, `lk-zero-crossing.test.ts`,
  `oracle-modes-harness.test.ts`, `known-answer-zero-crossing.test.ts`, plus
  `runner/test/oracle-modes-route.test.ts` (item 1).
- *The record's checks*, copied verbatim (decision item 9):

  > *Checks that the code is the rule:* relaxation does not read `f` (if it does, stop); unit cases for a tied orbit, a zero-rate unattached `f = 1` cell, E4's rounding witness, a two-level hole fill, the far-field rule firing and failing by name under a test coefficient that keeps it from settling, a non-finite or too-small completion step, and a cutoff reached by rounding; the ledger identity recomputed outside the solver, clipping at most `8·Number.EPSILON` per completion; exact D6h invariance on the canonical seed with production kinetics under both policies, in the event mode and under accelerated relaxation at the largest admissible fill-CFL; a width-history run switching exactly at its cutoff; the named LK, monopole, hole-filling and balance-policy cases in each mode; every existing test unmodified under exact `npm test`.

- *Cases, file by file.* A case may be split, not dropped. Hooks appear only where named. No case
  compares `modeRecord()`'s extrapolation time.
  - `lk-oracle-modes.test.ts`. (1) Admitted constructions (each mode under v6 and v7; v6 with the
    width options in each mode and with the completion) show their values in the fields and in
    `modeRecord()`, counts zero, `cflFill` `"not-applicable"` in the event mode. (2) Each refusal
    of item 1 by name, with its admitted control. (3) After a relaxation and an update in each
    mode, `RelaxationReport` has exactly its 8 keys and `SurfaceReport` its 6. (4) Relaxation does
    not read `f`: two solvers identical except `f` on unattached boundary cells (values in
    [0, 1)), relaxed from the same state, give bitwise-equal fields, reports and cached pairs
    (through `boundaryState` and `balanceBoundaryState`), under v6 and v7, plain and accelerated;
    if not, work stops (record). (5) Accelerated relaxation on Dirichlet and monopole shells under
    v6 and v7: both criteria met; installed field equal bitwise to the cached `sigma_b` at every
    boundary pixel and to the target at every shell cell, zero at attached and wall cells; a
    relaxation whose first sweep passes equals plain bitwise; one state relaxed fresh and after an
    unrelated earlier relaxation gives the same field bitwise (history restarts); a
    `sweepAggregate` stub breaking the drift bound on its third call throws the existing drift
    message; with `relaxMaxSweeps` 5 the state is `incomplete`, `sweeps` is 5 and `advanceSurface`
    throws. (6) An in-memory discovery round trip of a short v6 monopole M1 width run (the
    `solver-cpu/test/discovery-resume.test.ts:17-29` pattern) restores with
    `{ relaxationMode: "accelerated" }` and with `{ boundaryZeroCrossing: "complete" }`; event
    stepping, any other key and any other value are refused by name; both exports refuse each
    non-default value by name. (7) In the event mode a timeline event throws by name and
    `mutationEpoch`, `cyclePhase()` and the field are unchanged (the
    `lk-balance-policy.test.ts:1041-1074` pattern).
  - `lk-event-stepping.test.ts` (production CAK_A1 unless a hook is named). (1) *Tied orbit*: the
    first event group on the canonical 19-site seed is a union of whole D6h orbits
    (`isD6hInvariantSet`), every cell reaching `f = 1` and clipping at most `8·Number.EPSILON`.
    (2) *Zero-rate unattached `f = 1`*: an inhibited boundary cell set to `f = 1` (the
    `lk-resume.test.ts:475-503` pattern) attaches in a zero-time topology update with no fill and
    no deficit. (3) *E4's rounding witness*: `f = 1 − 2^-53` and a computed `raw` in
    `[2^-54, 2^-53)` complete through `f + raw === 1`, placing `raw`, no clipping. (4) *Two-level
    hole fill*: a geometry built with `testExtraSeedSites` in which a second cell qualifies only
    after the first attaches gives two consecutive zero-time updates at one `simTimeSeconds`, with
    deficits and counts separate. (5) *Far field firing*: on a monopole shell (b) fires at least
    once, then settles, after which the two targets differ by at most `1e-6 · sigmaInfinity`; the
    secant falls back to the staged rate on a zero denominator. (6) *Far field failing by name*: a
    `testAlphaOverride` the test switches between 1 and 0.5 after every update keeps the rate from
    settling, and the eighth consecutive far-field update throws by name with nothing published.
    (7) *Non-finite and too-small step*: the cached pair written through a cast (as existing tests
    reach private state) makes the only positive rate subnormal, so the quotient overflows, and in
    a second case gives a rate near 1e298 with `1 − f = 2^-53`, so the quotient is subnormal; each
    fails by name with `f`, the ledgers, `simTimeSeconds` and the attached set unchanged and the
    state `incomplete`. (8) *Cutoff reached by rounding*: `simTimeSeconds` one ULP below the
    cutoff and fills set so the step lies between half that ULP and one ULP: time becomes the
    cutoff exactly and the fill uses the step, which `deltaTimeSeconds` reports. (9) *Width-history
    run switching exactly at its cutoff*: an early-only run (M1, v6, width 3) with its cutoff at
    half the first completion time of the same run under the width option alone (identical
    kinetics before the cutoff) lands `simTimeSeconds === cutoffSeconds`, fills that update with
    the pre-switch pair, and the next relaxation has the window off. (10) *Ledger*: over at least
    40 updates with saturating completions and hole fills, under v6 and v7, placed fill plus
    clipping equals `Σ rate · fillStep` recomputed outside the solver from the public field, raw
    counts, core's `alphaHK` (with `A_b` under v7) and each update's `deltaTimeSeconds`, to 1e-8
    relative, as `lk-solver.test.ts:815-853` does for the default; every completion clips at most
    `8·Number.EPSILON`. (11) *Order and counts*: (a) before (b) before (c); `tick` counts every
    update; each count equals the number of updates of its kind.
  - `lk-oracle-modes-suites.test.ts`. (1) *D6h*: the canonical seed in 32³ `hexPrism`,
    monopole-matched, CAK_A1, `sigmaInfinity` 0.0075, `relaxTol` 1e-8, `divTol` 1e-6 (the
    `monopole-far-field.test.ts:131-150` configuration at −5 °C, repeated at −15 °C with the same
    `sigmaInfinity` as a stated test value), under v6 and v7: the event mode for 40 updates, and
    accelerated relaxation at `cflFill` 0.2 and at 0.9 for 40 updates; after every update the
    attached set is D6h-invariant, and at the end `symmetryError(a)` is 0 and no orbit of `sigma`
    or `f` is broken (the `fieldBreaks` pattern, `lk-solver.test.ts:1176-1187`). 0.2 is the
    largest fill-CFL any existing `solver-cpu` symmetry test uses (decision 0024's erratum; runner
    smoke tests use up to 0.5 and check no symmetry); 0.9 lies near the validated bound (0, 1)
    (`lk-solver.ts:752-754`); "largest admissible" is read as both. (2) *Named cases in each mode*,
    re-instantiated as properties, never as copies of default-mode numbers (E event, A
    accelerated): LK Robin limits (A; `lk-solver.test.ts:556-630`), divergence identity and drift
    controls (A; `632-788`), unconverged never advances and one advance per relaxation (E, A;
    `944-1026`), two identical runs bitwise equal (E, A; `1074-1092`), the ledger with the default
    step (A); monopole: the first relaxation's shell exactly `sigmaInfinity`, and after 60 updates
    every shell cell below `sigmaInfinity` and deeper at 28³ than at 40³ (E, A;
    `monopole-far-field.test.ts:111-124`); hole filling: the `[6,1]` gap geometry
    (`lk-hole-filling.test.ts:42-95`) with `experimentalHoleFilling` unset, the rule and not
    decision 0056's option, which the modes refuse, filled in its own zero-time update (E) and as
    in the default (A), deficit and count separate; balance policy under v7: the identity on the
    accepted final sweep (A; `lk-balance-policy.test.ts:294-432`), the planar fixed points (A;
    `433-561`), the ledger with `A_b` (E) and the refusals (E, A).
  - `lk-zero-crossing.test.ts`. (1) *futureCheck 1*: production M1 at −4.5 °C and −5 °C, 202650
    Pa, 0.35 µm, whose `dxM/x0M` must equal the diagnosed 4.909672761746783 and 4.905101796449186
    bit for bit; a boundary cell the v6 classifier calls rough, built with `testExtraSeedSites`
    (no coefficient override); `solveAggregateBoundary` called through a cast on an input whose
    opposing cells all hold `2*Number.MIN_VALUE`: option off throws the existing message with
    `sigma_b 1e-323 vs iterate 0`; option on returns coefficient 1, `sigma_b` 0 and `sigmaOpp`
    1e-323. (2) *futureCheck 2 controls*, same results with the option on and off: opposing mean 0
    (coefficient 0, value kept), one ULP (coefficient 0, `sigma_b` 5e-324, accepted today), a
    normal value; and the residual-too-large control: input `4*Number.MIN_VALUE` at a pressure that
    makes `dx/X_0` at least 7 (the ratio recorded), under a `testAlphaOverride` that returns 1 at
    positive values, 0 at zero, and 0 at the first positive call after a call at zero (the
    candidate call): option on throws the option-off message byte for byte. (3) *Cache and fill
    coupling*: the instance's `opposingSigma` replaced for one rough cell to return
    `2*Number.MIN_VALUE`; option on, the relaxation converges, that cell's `boundaryState` reads
    coefficient 1 and `sigma_b` 0, `sigma` there is 0, the next update leaves its `f` and its
    ledger contribution unchanged, and the counts read one completion in the final sweep; option
    off, the relaxation throws. (4) *Option-on identity* (item 7, reading R-iv4): with the option on
    and off, compared bitwise after every update (field, `f`, `a`, ledgers, `tick`,
    `simTimeSeconds`, reports): the v6 run of `lk-solver.test.ts:1220-1231`, the 28³ monopole run
    of `monopole-far-field.test.ts:79-90`, the width-history cutoff run of
    `lk-basal-width.test.ts:305-361` and the `[6,1]` hole-fill geometry. (5) The option's
    refusals of item 1.
  - `oracle-modes-harness.test.ts`, on constructed records, one passing and one failing record for
    each rule `compare.ts` computes: the fourfold rule and the halving ratios, the per-cell order
    rule and its one-default-step excuse, the unattached-cell failure, the monopole clause's
    topology search and ten-update condition, (ii)'s reproduction, field, order and convergence
    rules, (iii)'s per-cell comparison, F31's hole-fill mapping and reading, F7's and F37's marks
    and G3's reading; the refusal of a record missing each mode field, of a table mixing modes
    outside the named comparisons, and of a mutation run inside a criterion; each mutation's acting
    check refusing a run that shows no effect; `mutations.ts` applying each mutation's registered
    replacements to a copy and refusing a search text found zero or two times; and one short real
    trajectory per mode at 16³ through `trajectory.ts`. Rule 14A: `compare.ts` alone computes every
    verdict and mark from records (Rule 9), so an error there would flip a claim-bearing verdict
    silently; nothing else computes them; constructed records cost seconds.
  - `known-answer-zero-crossing.test.ts`: the flag reaches the solver, is recorded in the row with
    its count, its absence reads `"throw"`, `run-roster.ts` with it schedules no reference, and
    `table` refuses a directory that mixes the two.

**6. Rosters.**

- *Test (i).* Six cases, `{aggregate-hv-g1h1-v6, balance-hv-facet-v7}` × `{d5, d15, m15}`:

  | Case | Far field | Temperature | Runs per policy |
  |---|---|---|---|
  | `d5` | `dirichlet` (fixed-sigma) | −5 °C | event; defaults at `cflFill` 0.1, 0.05, 0.025, 0.0125; event with step × 1.1 |
  | `d15` | `dirichlet` | −15 °C | the same |
  | `m15` | `monopole-matched` | −15 °C | the same, plus event with item 3 (b) disabled |

  Common to all: the Phase 2b frozen controls
  ([`phase-2b-v4-convergence-failure-and-v5.md`](phase-2b-v4-convergence-failure-and-v5.md),
  lines 209-233) except domain, policy and length: `64 × 64 × 64` `hexPrism` (96³ there), centre
  `[32,32,32]`, `sigmaInfinity` 0.002, 101325 Pa, 0.35 µm, CAK_A1, canonical seed (radius 2,
  thickness 1, 19 sites), `rngSeed` 1, noise 0, `relaxTol` 1e-9, `divTol` 1e-7, 200000 sweeps,
  plain relaxation in every run. N = 10, fixed (item 9 says when a dated entry may lower it). 38
  runs: 30, six step mutations and two far-field mutations. Why: decision 0065 item 5 names the
  Phase 2b pair as test (i)'s temperatures, so its controls make (i) the small-scale counterpart of
  the spec's "full two-temperature rerun"; 64³ keeps each case well inside the record's "each under
  an hour" (item 9). Stop rules: the event run stops after its first update that advances time past
  T_N, the time of its Nth group (that update is recorded and unused); a default run stops at its
  first update with `simTimeSeconds >= 1.5 · T_N`, from the unmutated event run of its case and
  policy; any run stops by name on domain contact (the 65% guard), a stall, a relaxation that does
  not converge, or a throw, and its case is then not met. Ids:
  `i-<v6|v7>-<case>-<event|c0p1|c0p05|c0p025|c0p0125|step1p1|farfield-off>`.
- *Test (ii).* Rows from `hil-front-forecast@2026-11-26`; common conditions from the tracked roster
  (`evidence/hil-front-forecast-2026-11-26/registered-roster.json`, its `fixed` block and rows):
  −4.5 °C, `sigmaInfinity` 0.003375 (binary64 `3f6ba5e353f7ced9`), 101325 Pa, N64, 0.35 µm,
  canonical seed, `paramSet` M1 without facet dips, `experimentalBasalWidthCells` 3 with the
  early-only history at 4.375 s, v6, monopole-matched, `relaxTol` 1e-9, `divTol` 1e-7, 200000
  sweeps, `rngSeed` 1, noise 0.

  | Row | `cflFill` | Pause S | Switch cycle | U₁, first batch after S (results.json) | U₂, second batch after S |
  |---|---|---|---|---|---|
  | `fw26-hil-a-s4p375-c025` | 0.025 | 218 | 113 | 234 (S + 16), `axial12` | read from the archive |
  | `fw26-hil-a-s4p375-c0125` | 0.0125 | 434 | 224 | 478 (S + 44), `lateral24` | read from the archive |
  | `fw26-hil-a-s4p375-c00625` | 0.00625 | 868 | 448 | 951 (S + 83), `lateral24` | read from the archive |

  The start state is each row's tick-S capture (`captures/generations/tick-<S>/`), after the
  switch in all three rows, so the width window is off throughout. U₁, the tick of the first
  nonempty update after S, is the row's tenth post-switch batch; U₂, the tick of the second, is in
  no committed record: the `inputs` step reads it from the restored `events.jsonl`, and the plan
  records it before any (ii) run. Each row runs the default stepping over cycles S + 1 to U₂ + 1
  in three arms: plain (the ordinary `restoreDiscovery`), accelerated
  (`{ relaxationMode: "accelerated" }`) and the `stop-1e-6` mutation (accelerated arm only). Nine
  runs. The window holds the relaxation after each of the two batches (protocol reading of
  "through the second attachment batch after it, so that relaxations after attachments are
  measured"). The harness checks, as the discovery runner does
  (`runner/src/post-phase10-discovery.ts:864-867`), that every restored control equals the
  roster's.
- *Test (iii).* Four event-mode runs, plain relaxation, from the seed, each with (ii)'s conditions
  and no `cflFill`:

  | Run | Cutoff (s) | binary64 | Compared with |
  |---|---|---|---|
  | `iii-4p375` | 4.375 | `4011800000000000` | the c00625 archive's first ten post-switch batches, mapped (F31, item 8); the three rows, reported |
  | `iii-c025` | 4.405660600214821 | `40119f657e0ccb26` | `fw26-hil-a-s4p375-c025`, reported |
  | `iii-c0125` | 4.380642722495915 | `401185c734b25249` | `fw26-hil-a-s4p375-c0125`, reported |
  | `iii-c00625` | 4.382359983941278 | `4011878960294eb8` | `fw26-hil-a-s4p375-c00625`, the pass rule |

  Cutoffs are each row's recorded `switchSeconds` (`evidence/hil-front-forecast-2026-11-26/results.json`
  lines 136, 173, 321). Each run stops after its tenth post-switch group; `iii-4p375` runs on as
  F31's reading needs, at most ten groups more (item 8), and every other comparison uses its first
  ten post-switch groups. Comparison data: each archived row's `events.jsonl` from cycle 1 through
  its tenth post-switch batch (cycles 234, 478 and 951) and one update past it. Construction check
  before any (iii) run: the harness builds the c00625 row in the default stepping, its options
  checked against the archived `spec.json` row, and runs it through the archived row's second
  nonempty update; every cycle's attached indices, `simTimeSeconds`, relaxation report and ledgers
  must equal the archive bit for bit, or (iii) does not start. Rule 14A: the harness restates the
  runner's option mapping outside `runner/` and could differ silently; the failure is accidental;
  it would confound (iii)'s comparison; no existing check covers the harness's construction; it
  costs minutes.
- *Test (iv).* futureChecks 1 and 2 are the unit tests of item 5. futureCheck 3 replays the three
  retained checkpoints from `hil-exploration@2026-11-18`
  ([diagnosis](../../evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json), lines
  15-69): `ex18-hil-a-t4p5-f0p05-pdouble-r2-h1-w3-s16` at tick 621 (cell 141280),
  `ex18-hil-a-t5-f0p05-pdouble-r2-h1-w3-s12` at tick 652 (cell 137184) and
  `ex18-hil-a-t5-f0p1-pdouble-r2-h1-w3-s6` at tick 1275 (cell 137184). Each restored solver's
  controls are checked against `evidence/hil-exploration-2026-11-18/registered-roster.json`
  (202650 Pa, N64, width 3 early-only, `cflFill` 0.0125, and each row's `tempC`, `sigmaInfinity`
  and cutoff); that roster carries no `surfacePolicy` or `farField`, so the harness requires
  `aggregate-hv-g1h1-v6` and `monopole-matched`, the discovery runner's fixed values
  (`runner/src/post-phase10-discovery.ts:261-269`), as its own constants and checks them against
  the decoded checkpoint's controls. Option off (ordinary restore): the next relaxation throws the
  existing message naming that cell with `sigma_b 1e-323 vs iterate 0`. Option on
  (`{ boundaryZeroCrossing: "complete" }`): the failing relaxation, its update, then one more
  relaxation and update ("the subsequent complete cycle"). Ids `iv-<s16|s12|s6>-<off|on>`.
  futureCheck 4 is exact `npm.cmd test` at the stable implementation commit (R-iv2). The 34-row
  rerun: all 34 v6 rows of the WP1 roster, through `verification/known-answer/` with
  `--zero-crossing complete`, compared with `evidence/phase10-known-answer-v1/rows/` and
  `table.json` (60,756 bytes). Every K row imposes a constant test coefficient that does not fall
  to zero at zero (`verification/known-answer/static-solve.ts:171-174`), so the completion cannot
  act there: each row's expected `zeroCrossingCompletions` is 0, the receipt reports it, and the
  rerun shows only that the option leaves the static path bit-identical. It supports no claim
  about production kinetics; futureChecks 1 to 3 carry that.
- *K5* is not registered here. It needs its own entry, committed after (i) passes and (iii) matches
  and before any K5 code, in `verification/known-answer/` (decision 0063 item 4). It must fix: v7
  at constant `alphaHK` 0.1 with the matched v6 control (plan, 2026-11-30 decisions; F26 also needs
  a compact ball, mean boundary area at most 1.2 times a compact ball's); the 6-to-18-cell stop and
  the radius history from `sphericalAnalytic`'s growth velocity in the same cavity, as K1 compares;
  the domain and far field; event stepping, with plain relaxation unless (ii) has passed; no use of
  the harness's chunked staging, because no new-mode run can resume and accelerated relaxation's
  history makes a chunked relaxation differ from an uninterrupted one; and one uninterrupted run
  per policy, costed on its first groups, under a cap of at most 24 hours (item 7). The record
  estimates about 27,000 sites in at least 1,100 groups (Consequences).

**7. Criteria, copied verbatim (decision item 9), and the protocol's readings.**

> - (i) *Event stepping.* Short cases on the canonical seed, production kinetics, both policies, each under an hour: fixed-sigma at −5 °C and −15 °C, monopole-matched at −15 °C. The mode runs to its Nth group (N fixed in the protocol; a group is the cells attached at one simulated time), the default at fill-CFL 0.1, 0.05, 0.025 and 0.0125 to 1.5 times that time; a cell of those groups left unattached fails the test. A cell's attachment time is `simTimeSeconds` after the update that attached it; one default step is that update's `cflFill/max(rate)`. Pass: the largest per-cell attachment-time difference falls at least fourfold from 0.1 to 0.0125, each halving reported, and at 0.0125 the default attaches the mode's groups in order, apart from groups the mode completes within one default step of each other. In the monopole case also, at the last topology up to the Nth group that both runs reach and the default at 0.0125 holds for ten updates or more, the default's field at its last update there and the mode's last field there agree within 1e-6 of `sigmaInfinity` at every cell (the default's lag has settled). Otherwise the mode is not adopted as specified and K5 waits.
> - (ii) *G3: accelerated relaxation, default stepping.* Rows `fw26-hil-a-s4p375-c025`, `-c0125` and `-c00625`, restored from `hil-front-forecast@2026-11-26`, each run plain and accelerated from its pause state through the second attachment batch after it, so that relaxations after attachments are measured. Pass: the plain run reproduces the archived batches, fields agree within 1e-6 of `sigmaInfinity` at every tick with matching topology, and the attachment order matches apart from cells attached within one update of each other. Sweeps and wall time are recorded per relaxation. G3's ratio, total plain over total accelerated wall time, opens nothing while G2 has not passed; F7 is marked on the same ratio in sweeps, final plain sweeps counted, with 10 to 30 a hit.
> - (iii) *Stepping comparison* on G3's configuration: the event mode, plain relaxation, from the seed to the tenth post-switch group, once switching exactly at 4.375 s (the intended protocol) and once per archived row with the cutoff at that row's recorded `switchSeconds`, which separates stepping from the late switch. Each row's batches are compared with its matched run's groups and times. The c00625 row must match its matched run's order, apart from ties as in (i), or K5 waits for the maker; the rest is reported.
> - (iv) *The completion:* the first four of the diagnosis's `futureChecks`. Its regression at `dx/X_0` 4.9097 and 4.9051 gives, option on, coefficient 1 and `sigma_b = 0`. Its residual-too-large control must still throw with the existing message, option on: input `4·Number.MIN_VALUE` at `dx/X_0` 7 or more, under a test coefficient that is 1 at positive values and 0 at zero and at the candidate call (at 2 ULP, the regression's input, the check cannot fail). With the option off each retained checkpoint still throws; with it on, existing suites and the v6 34-row table stay bit-identical.
>
> The protocol names executed mutations that must fail their tests, or the mode is not adopted on that test: step × 1.1 for (i), item 3 (b) disabled for (i)'s monopole case, and a 1e-6 stop for (ii); (iv) has its own control.

The first four `futureChecks`, verbatim
([diagnosis](../../evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json), lines
88-91):

> 1. "A production-coefficient rough-site regression at this ratio and sigmaOpp=2*MIN_VALUE; no constant test override that hides the discontinuity."
> 2. "Explicit zero, minimum-positive, normal-field and residual-too-large refusal controls; inspect cached coefficient/sigma and fill coupling, not only absence of an exception."
> 3. "Replay these three frozen checkpoint witnesses through the corrected local seam and subsequent complete cycle; verify D6h, divergence/drift and ledger requirements remain enforced."
> 4. "Exact npm test at one stable scientific implementation checkpoint, with proper plan/ADR or spec amendment if the returned-value/zero-branch contract changes; preserve all historical evidence and producer identity."

*Readings, each the protocol's where the record is open.* Bounds are inclusive, values unrounded,
and "within" a tolerance means at most it.

- R-i1 *Groups and times.* A group is the cells attached by updates at one value of
  `simTimeSeconds`, zero-time updates at that time included; T_k is the k-th group's time. A cell's
  time in either stepping is `simTimeSeconds` after the update that attached it, hole-filled cells
  included.
- R-i2 *Difference.* D(c) is the largest absolute difference, over the cells of the event run's
  groups 1 to N, between the default run's time at fill-CFL c and the event run's. Pass needs
  D(0.1)/D(0.0125) of at least 4; D(0.1)/D(0.05), D(0.05)/D(0.025) and D(0.025)/D(0.0125) are
  reported. A cell of those groups unattached when a default run stops fails the case.
- R-i3 *Order at 0.0125.* For cells p of group g and q of group h with T_g < T_h, a violation is the
  default at 0.0125 attaching q at a strictly earlier update than p. It is excused when
  T_h − T_g is at most the larger `deltaTimeSeconds` of the two default updates that attached p and
  q. Any unexcused violation fails the case.
- R-i4 *Monopole clause.* A topology is an attached set. Candidates are the topologies the event
  run reached at or before T_N that the default at 0.0125 also reached and kept as the
  start-of-step set of ten updates or more; the clause uses the last candidate in the event run's
  order, the default's accepted field before its last update there and the event run's last
  accepted field there, compared at every cell. With no candidate the clause fails. *Tolerance
  stacking, with its measured scope:* the clause compares fields within `1e-6 · sigmaInfinity`,
  the number at which item 3 (b) stops. At these tolerances the divergence criterion decides each
  relaxation: tracked N64 monopole rows stop near residual 6e-12 at divergence just under 1e-7
  (`evidence/hil-bld-first-batch-2026-10-07/actual-prefix/rows/*/events.jsonl`, cycles 1 to 3),
  and the probe's measured decay makes that a field error near 3e-9 of `sigmaInfinity`. (b)'s stop
  leaves the event shell within its threshold divided by 1 + B of self-consistency, where B is the
  staged rate's decrease per unit of the rate used, which the secant pairs measure as
  −(d2 − d1)/(u2 − u1) − 1; the default's remaining lag after ten updates is B^10 of its
  post-attachment jump. With both relaxation errors counted, stacking can fail the clause only if B
  is below about 5e-3 (an estimate; the numerics challenge expects B near 0.05 to 0.2, roughly the
  crystal's capacitance over the shell radius, unmeasured). The result reports the last far-field
  difference and B where a secant pair exists.
- R-ii1 *Window and reproduction.* (ii) runs cycles S + 1 to U₂ + 1 in every arm. "Reproduces"
  means that each plain cycle equals the archived line bit for bit in attached indices and their
  order, `attachedCount`, `extent`, `simTimeSeconds`, the relaxation and surface reports and the
  seven ledger fields. Any difference stops WP3 and returns to the maker: it is a default-path
  change or a restore defect.
- R-ii2 *Fields.* At every update of the window whose start-of-step attached sets agree in the two
  arms, the accepted fields agree within `1e-6 · sigmaInfinity` = 3.375e-9 at every cell.
- R-ii3 *Order.* Every cell either arm attaches by U₂ is attached by the other by U₂ + 1; a pair of
  cells attached in opposite orders by the two arms is excused when the plain arm attaches them
  within one update of each other.
- R-ii4 *Ratios.* Wall time is each `relaxField` call timed by the harness; sweeps are
  `RelaxationReport.sweeps`; each accelerated relaxation's record also carries its extrapolation
  time (item 1). G3's ratio and F7's sweep ratio are totals over every relaxation of the three
  windows, plain over accelerated. G3's reading: under 3, stop optimizing; from 3 to under 10, WP8
  stays closed unless the maker opens it; 10 or more, nothing opens because G2 has not passed.
  Beside G3's ratio, which stays the reading, the results give a load check: the ratio recomputed
  with every sweep of both arms costed at the plain arm's mean per-sweep time and every
  extrapolation at the accelerated arm's mean per-extrapolation time (each accelerated arm ends
  first, so host load falls while plain arms still run).
- R-ii5 *Convergence.* `compare.ts` recomputes each relaxation's dual criterion from its report
  (`residual` below `relaxTol` and `divergenceResidual` below `divTol`) and requires `converged`;
  any failure fails (ii). For a `stop-1e-6` run this recomputation is the mutation's acting check
  (R-M), not a detection.
- R-iii1 *Post-switch groups* are those with time strictly after the cutoff. The grader counts
  nonempty updates after the first update reaching the cutoff (`grade.mjs:114-118`); the two agree
  except for a group completing exactly at the cutoff, filled under the pre-switch kinetics, which
  this reading keeps pre-switch.
- R-iii2 *Comparison.* For each archived row and its matched run: per-cell time differences
  (archived update time minus group time) over the matched run's groups through its tenth
  post-switch group, the largest reported; the order rule of R-i3 with the archived update's
  `deltaTimeSeconds` as the default step; and every cell of those groups attached by the archive
  through its tenth post-switch batch or in the update after it. The c00625 row passes when it has
  no unexcused violation and no missing cell; the rest is reported.
- R-iv1 *futureCheck 3.* "Subsequent complete cycle" is one relaxation and update after the
  failing relaxation's update. After each: both convergence criteria (the drift bound is enforced
  by the solver), the attached set D6h-invariant, `symmetryError(a)` 0 and no broken orbit of the
  field, and placed fill plus clipping equal to the demand recomputed outside the solver from the
  public field with core's kinetics for `M1_NO_DIP_ABLATION`, which the width option uses outside
  its window (`lk-solver.ts:844`; every failure lies after its cutoff: 31.6, 34.2 and 31.3 s
  against 16, 12 and 6 s); the completion counts and the failing cell's cached pair are reported.
  F33 hits when all three complete both relaxations and updates with every check passing.
- R-iv2 *futureCheck 4* is exact `npm.cmd test` at the stable implementation commit, on a clean
  tree in this worktree, as the V1b receipt was (`treeCleanBefore` and `treeCleanAfter`,
  `evidence/phase10-axisymmetric-v1b/verification.json`). If another session's uncommitted files
  are present when it must start, it runs instead in one temporary detached worktree at that
  commit with its own `npm.cmd ci`, whose path, commit, tree, purpose and removal condition the
  plan records and which is removed once the receipt is committed (Rule 16). The receipt, in
  `evidence/phase10-oracle-modes-v1/`, names commit, tree, Node, exit, duration and file and test
  counts. Other sessions' suites in that commit are part of the run; one that fails is reported by
  name, futureCheck 4 is then not met at that commit, and WP3 edits none of that session's files.
  The returned-value contract changes only under the option, and the spec already carries it
  (component 3, decision 0065).
- R-iv3 *"Still throw with the existing message"*: the option-on message equals the option-off
  message byte for byte.
- R-iv4 *"Existing suites ... stay bit-identical" with the option on.* No unmodified test file can
  take a non-default option, so this reads as: every existing test passes unmodified under exact
  `npm.cmd test`, and the v6 scenarios those suites pin run bitwise identically with the option on
  and off (`lk-zero-crossing.test.ts` case 4).
- R-iv5 *"The v6 34-row table stay bit-identical."* Each rerun row runs at the committed chunk
  size of 2000 sweeps (the default, which `run-roster.ts` uses) and equals its committed row bit
  for bit in every field outside its `run` block. The `run` block (`command`, `node`, `startedAt`,
  `finishedAt`, `wallSeconds`, `resumedAtSweeps`, and the new flag and count) is listed, not
  compared; so is `relaxation.calls` for a rerun row that resumed, since it counts one process's
  calls (`verification/known-answer/static-solve.ts:192-209`; no committed row resumed). The table
  assembled from the rerun rows with the committed references equals the committed `table.json` in
  every field but the copied `wallSeconds` (`verification/known-answer/table.ts:499`), which the
  comparison lists. Any other difference fails.
- R-M *Mutations.* Each is executed, not reasoned: `main.ts mutant <name>` copies
  `solver-cpu/src/*.ts` to `out/phase10-oracle-modes/mutants/<name>/solver-cpu/src/`, applies its
  registered replacements, each of whose search texts must occur exactly once, and records every
  file's SHA-256 before and after; `run ... --mutation <name>` loads that copy, and its records
  carry the mutation, so no criterion can read them as unmutated.
  - `step-x1p1`: the event step's factor `(1 + 4·Number.EPSILON)` becomes
    `1.1 · (1 + 4·Number.EPSILON)`, before the guards, the fill and the landing logic. Acting: at
    least one completion clips more than `8·Number.EPSILON`.
  - `far-field-off`: the comparison that fires item 3 (b) is replaced by `false`; the difference is
    still computed and recorded, and every update publishes its staged rate, the default's lag.
    Acting: no far-field update, and at least one update whose recorded shell-target difference
    exceeds `1e-6 · sigmaInfinity`.
  - `stop-1e-6`: under `relaxationMode: "accelerated"` only, a sweep is accepted when its residual
    (`maxAbs / sigmaInfinity`) is below 1e-6, and the divergence criterion is not tested; the same
    predicate replaces the loop exit (`lk-solver.ts:2274`) and the report's `converged`
    (`2277-2279`), so the arm advances; plain relaxation is unchanged. Two replacements. Acting: at
    least one accepted relaxation whose report fails the unmutated dual criterion. Reason: at
    (ii)'s tolerances the divergence criterion decides every acceptance (tracked N64 monopole rows
    stop near residual 6e-12 at divergence just under 1e-7, the `events.jsonl` of R-i4; an 81³
    Dirichlet known-answer row stops at residual 3.8e-11 at divergence 9.985e-8,
    `evidence/phase10-known-answer-v1/rows/k1-ball12-a1.lattice.json`), so loosening `relaxTol`
    alone accepts the same sweep: in the probe that mutant stopped where the unmutated arm did in
    all three states, while dropping the divergence test stopped at 168, 149 and 45 sweeps with
    fields 3.42e-4, 1.92e-4 and 4.81e-5 of `sigmaInfinity` from plain (`challenge/*.log`).

  A mutation meets the record when its test, evaluated with the mutated runs in place of the
  unmutated ones and the same other runs, fails as a whole by its own criteria (decision 0065
  item 9): `step-x1p1` substituted in all six (i) cases, `far-field-off` in both `m15` cases,
  `stop-1e-6` in all three (ii) rows. For (ii) those criteria are R-ii2 and R-ii3. A mutated run
  that throws, leaves a relaxation unconverged, stops before its stop rule or shows no acting is a
  failed execution, not a detection: its cause is recorded, and a corrected mutation needs a dated
  plan entry before it runs. Each case's or row's outcome is reported, and one on which a mutation
  passes is labelled insensitive to it; an insensitive case does not by itself reject the mode.
  The mode is not adopted on a test only when its mutation leaves that test passing as a whole.
  Rule 14A for the acting checks: a mutation that cannot bite, as a looser residual stop alone
  could not here, would be read as an insensitive test and would reject a sound mode; the test's
  own criteria cannot tell the two apart; each check reads fields the records already carry.
- *Named comparisons* (the only mixes a table admits): (i) one event run against defaults of the
  same case and policy; (ii) plain against accelerated on one row; (iii) one event run against one
  archived default row; (iv) option on against option off, and the rerun table against the
  committed one.

**8. Forecasts.** F30 to F33 are the record's (Forecasts table), marked by each test's pass rule as
the marking rules already say. F7 is marked by its existing rule on R-ii4's sweep ratio.

F31 is marked on `iii-4p375` by (iii)'s own pass rule, order "apart from ties as in (i)", applied
to F31's words, as the plan's marking rules for F30 to F33 require. The reference is the c00625
archive, the row that rule binds; `inputs` checks that its first nine post-switch batches are the
nine tracked batches (6, 24, 12, 12, 6, 12, 12, 12 and 24 sites;
`evidence/hil-front-forecast-2026-11-26/registered-comparisons.json`,
`historicalReference.orderedNineNonemptyPostSwitchBatches`) and its tenth is
`historicalReference.candidateSiteGroups.lateral24`; if not, F31 is not marked until the maker
reads it. Two steps make the comparison see stepping rather than construction:

1. *Hole fills.* The default fills a hole at the update after the attachment that made it eligible
   (start-of-step counts, `lk-solver.ts:2416-2434`); item 3 (a) fills it at that attachment's
   time, in that group (R-i1). Each cell the archive hole-fills from its first post-switch batch
   through the update after its tenth is therefore moved to the earliest archived batch, pre-switch
   ones included, after which the unchanged predicate holds for it given every earlier batch and
   the cells already moved. `inputs` identifies these cells from each line's
   `surface.holeFillCount` and the predicate recomputed on the archive's preceding attached set,
   and records them with the batches they leave and join; with none, the batches stand.
2. *Order, apart from ties.* F31 hits when the run's post-switch groups, taken up to the first that
   completes the union of the ten mapped batches, attach exactly that union, and R-iii2's order
   rule, with each archived batch's `deltaTimeSeconds` as its default step, finds no unexcused
   violation between the run's groups and the mapped batches; otherwise it misses. A batch the
   event mode splits, or two it completes in the other order within one default step, are ties as
   in (i). For this `iii-4p375` runs on past its tenth post-switch group until that union is
   attached or a cell outside it attaches, at most ten groups more.

The c00625 step is a registered tie scale for comparing with that archive, not a measurement
transferred to the 4.375 s run (Rule 11). The literal reading, the first nine post-switch groups
equal to the nine batches and the tenth to `lateral24` with neither step, is reported beside it with
every group's size and time.

Two forecasts are added here, because G3's wall ratio decides G3's reading and (iii)'s c00625 match
decides K5's start, and the record forecasts neither:

| # | Forecast | Confidence | Basis | Tested by |
|---|---|---|---|---|
| F37 | G3's wall ratio, total plain over total accelerated relaxation wall time on (ii)'s three rows, lies in 3 to 10 | 70% | the probe's three N64 relaxations under c025's conditions from the seed ran at wall ratios of 3.76 to 5.57 (a scratch implementation in one process; the windows' relaxations from the pause states are unseen, so non-transferable); F7's 10 to 30 in sweeps divided by the probe's 3.3 to 3.6 sweeps per accelerated iteration gives 2.8 to 9.1 | (ii), G3 |
| F38 | In (iii) the c00625 row matches its matched run's order, apart from ties | 75% | at fill-CFL 0.00625 one default step is 1/160 of the fastest cell's fill time, and the matched cutoff removes the row's 7.36 ms late switch; both finer rows attached `lateral24` tenth (F31's basis) | (iii) |

Marking rules for F37 and F38, fixed 2026-12-01 before any WP3 code: bounds inclusive and values
unrounded; F37 on R-ii4's G3 ratio; F38 on R-iii2's c00625 pass rule; anything else is a miss.
Marked 2026-12-01 from WP3's table: F37 hits (6.464029465563995) and F38 misses (c00625 fails
R-iii2 on 12 cells).

**9. Costs, staging and item 7.** Every figure here is non-transferable (Rule 11) and rests on
other configurations; the costing steps replace it.

- *Units.* 64³ `hexPrism` has 187,551 active cells, 63 active layers of 2,977 (the probe's 170,232
  free cells are those less 17,300 shell cells and the 19 seed sites; the cost map's 190,528
  assumed 64 layers). A plain N64 sweep took 2.17 to 2.23 ms in one process on an idle host
  (probe), and about 2.9 ms at the 15.4 to 15.7 ns per active cell per sweep the WP1 rows measured
  at concurrency 8 (`evidence/phase10-known-answer-v1/rows/`). An update that changes topology or
  the shell is followed by a full relaxation (the probe's took 4,261 to 7,139 plain sweeps, 9 to
  16 s alone), and every event-mode update but a stall is such an update, so cost follows the
  number of those updates.
- *(i).* 38 single-threaded processes, one per trajectory. Estimated at N = 10 and 64³: 1 to 15
  minutes for the 0.0125 default, 1 to 8 for a fixed-sigma event run, 2 to 17 for a monopole event
  run; 6 to 18 core-hours for the 30 trajectories, plus the eight mutation runs, not separately
  estimated (cost map). Costing step, before the roster: the first two groups of
  `i-v6-m15-event` and of `i-v6-m15-c0p0125`, extrapolated linearly to 10 groups (the default to
  1.5 T_N). The record asks for cases "each under an hour", read here as each run, and each case's
  event run plus its longest default, which run one after the other. N stays 10 unless the costing
  step projects either over an hour at the planned concurrency; then a dated plan entry before the
  roster starts, using wall time only and never a criterion, sets N to 8, then 6, as that limit
  requires, and tells the maker; below 6 the maker decides. Each run is expected under an hour, so
  none needs staging.
- *(ii).* Nine runs of minutes each, under one core-hour. The six timing runs start together, a
  row's two arms side by side, with no other WP3 process running; the harness records the host's
  node process count at each run's start and end, other sessions' included, and each relaxation's
  wall time, with its extrapolation time in the accelerated arm (R-ii4's load check). The three
  mutation runs follow separately.
- *(iii).* Four runs from the seed to the tenth post-switch group, `iii-4p375` up to ten groups
  more; how many groups precede the switch is in no tracked record. Estimated 0.1 to 1.5 hours
  each on a loaded host (cost map). A new-mode growth trajectory has no resume, so each run is item
  7's "cannot be split" case: costed on the first three groups of `iii-4p375`, then run
  uninterrupted under a registered wall cap of 12 hours per run (item 7 allows 24), restarted from
  its start if interrupted; a run that reaches the cap ends in a named failure and (iii) is
  incomplete until the maker reads it. A keep-awake request covers their duration (two earlier
  long runs were lost to host shutdowns).
- *(iv).* Option-off replays throw in 1.05 to 1.56 s (diagnosis `replayWallSeconds`); option-on
  replays are two N64 cycles each, estimated under a minute. The 34 lattice rows cost 4.69
  core-hours in all (the sum of the rows' `run.wallSeconds`; `roster.log` covers 32 of them, 4.68
  h, at concurrency 8), longest row 3,560 s (`evidence/phase10-known-answer-v1/roster.log`); no
  reference is rerun. Its static rows restart from their saved field, a restart proof the maker
  accepted on 2026-11-30 as meeting decision 0064 item 8's one-hour rule for static rows (plan,
  Open questions), and item 8's option is not one of item 7's two modes.
- *Suite.* The last recorded exact `npm.cmd test` took 1,119.5 s (275 files, `df4b3df`;
  `evidence/phase10-axisymmetric-v1b/verification.json`); the new files' time is measured on their
  first focused run, before the full suite. Rule 6: the maker is told before each full run starts.
- *Concurrency.* At most 12 WP3 processes at once (another session works on this host; the
  capacity ladder recommends 16 for N64, [new-host acceptance](new-host-acceptance-and-capacity-2026-10-07.md)).
  Actual concurrency and the exact commands go in the results page. Total estimate: about 12 to 35
  core-hours (the cost map's roll-up with the 4.7 core-hour rerun), against WP3's 100.
- *Outputs.* The bulk run records and fields that `compare.ts` reads to rederive every verdict
  (Rule 9) form one provisional collection, `phase10-oracle-modes-runs@2026-12-<publication day>`,
  class external-evidence, not served, retained permanently; its provisional `docs/nas-assets.json`
  entry precedes placement, and it is published and its fresh restore verified under ADR 0061 and
  [local assets](../local-assets.md#standard-procedure-for-a-new-retained-collection) before this
  worktree closes (Rule 16). Declared scratch, discarded at closeout: the mutant copies, the
  restored collections and extracted inputs (exact copies of immutable collections; WP2
  precedent) and the 34 rows' stage files. Tracked in `evidence/phase10-oracle-modes-v1/` and
  pinned in `evidence/MANIFEST.json`: this protocol's `challenge/` folder; the table, per-run
  summaries, per-cell attachment times, the input, mutation and 34-row receipts, the suite
  receipt, the review record, the results page, and the collection's ID, locator and catalogue
  binding. Every artifact is labelled numerics verification and development evidence; the 34
  rerun rows also record their hooks (decision 0063 item 4). The results page states operating
  rule 8 beside any v6 growth number it quotes.

**10. Execution order, commands and dates.** From the repository root, Node per `.nvmrc`.

1. *Inputs* (Dec 2). Restore both collections to `out/restores/hil-front-forecast-2026-11-26` and
   `out/restores/hil-exploration-2026-11-18` (absent targets below this worktree's
   `out/restores/`, by the commands below), then extract and check only the named members. Only
   the restore and its verification need the NAS; `assets:audit` is not used as a mount check (it
   exits 1 today for three unclassified share entries unrelated to WP3). The archive member paths
   are derived from committed recipes, not read
   (`hil-front-forecast-nov26/rows/<row>/{events.jsonl,spec.json,captures/generations/tick-<S>/{manifest.json,solver.bin}}`;
   `hil-exploration-nov18/rows/<row>/resume/generation-<tick>-<uuid>/{manifest.json,solver.bin}`
   with the diagnosis's three UUIDs); `inputs` confirms each in the member index before extracting
   it with GNU tar 1.35 and refuses on any absence. It checks every extracted file against the
   member index, and each failure checkpoint against the diagnosis's bytes, SHA-256 and manifest
   SHA-256, which name the witnesses futureCheck 3 replays. Rule 14A: a wrong pause state or
   checkpoint is caught downstream (R-ii1's bit-for-bit reproduction; the option-off replay's
   named throw), so `inputs` adds no receipt cross-checks. It writes U₁ (checked equal to S plus
   `additionalUpdates`) and U₂ for each (ii) row, the c00625 batch check and F31's hole-fill
   mapping (item 8). These go into the plan before any (ii) or (iii) run.

   ```text
   npm.cmd run assets:verify -- --collection hil-front-forecast@2026-11-26 --full
   npm.cmd run assets:restore -- --collection hil-front-forecast@2026-11-26 --to out/restores/hil-front-forecast-2026-11-26
   npm.cmd run assets:verify-restored -- --collection hil-front-forecast@2026-11-26 --from out/restores/hil-front-forecast-2026-11-26
   npm.cmd run assets:verify -- --collection hil-exploration@2026-11-18 --full
   npm.cmd run assets:restore -- --collection hil-exploration@2026-11-18 --to out/restores/hil-exploration-2026-11-18
   npm.cmd run assets:verify-restored -- --collection hil-exploration@2026-11-18 --from out/restores/hil-exploration-2026-11-18
   node verification/oracle-modes/main.ts inputs --fw26 out/restores/hil-front-forecast-2026-11-26 --ex18 out/restores/hil-exploration-2026-11-18 --tar "C:/Program Files/Git/usr/bin/tar.exe" --out out/phase10-oracle-modes/inputs
   ```

   The tar path is GNU tar 1.35 (Git for Windows), not `C:\Windows\System32\tar.exe`. The
   whole-archive member verifiers (`archives.py ... verify`, `2026-11-18-verify-archives.py`) are
   not rerun: each collection's recorded fresh restore reopened every member
   (`docs/nas-assets/manifests/hil-front-forecast/2026-11-26-verification.json`,
   `docs/nas-assets/manifests/hil-exploration/2026-11-18-verification.json`), and the needed
   members are checked one by one here (Rule 14).
2. *Code* (Dec 2 to 6), each step with its tests, in this order: options, refusals, records and the
   route test; the relaxation-does-not-read-`f` test (if it fails, stop and record it); the
   completion and `lk-zero-crossing.test.ts`; event stepping and `lk-event-stepping.test.ts`;
   accelerated relaxation; `lk-oracle-modes-suites.test.ts`; the harness and its tests; the
   known-answer flag. Before step 3 the author checks the code and harness against this protocol
   item by item and records the result in the plan (not a review engagement).

   ```text
   npx.cmd vitest run solver-cpu/test/lk-oracle-modes.test.ts solver-cpu/test/lk-event-stepping.test.ts solver-cpu/test/lk-oracle-modes-suites.test.ts solver-cpu/test/lk-zero-crossing.test.ts solver-cpu/test/oracle-modes-harness.test.ts solver-cpu/test/known-answer-zero-crossing.test.ts runner/test/oracle-modes-route.test.ts runner/test/phase10-c0v-moving-static-reference.test.ts
   npm.cmd run lint:rule7
   npm.cmd test
   ```

   The last line, at the implementation commit as R-iv2 says, is futureCheck 4 and the record's
   "every existing test unmodified under exact `npm test`".
3. *Evidence runs* (Dec 7 to 12), in this order: (iv), the (ii) timing runs alone, (i) costing then
   roster, (iii) construction check, costing and runs, then the mutation runs.

   ```text
   node verification/oracle-modes/main.ts mutant step-x1p1 --out out/phase10-oracle-modes/mutants
   node verification/oracle-modes/main.ts mutant far-field-off --out out/phase10-oracle-modes/mutants
   node verification/oracle-modes/main.ts mutant stop-1e-6 --out out/phase10-oracle-modes/mutants
   node verification/oracle-modes/run-roster.ts --set iv --inputs out/phase10-oracle-modes/inputs --out out/phase10-oracle-modes/runs --concurrency 6
   node verification/known-answer/run-roster.ts --out out/phase10-oracle-modes/k-zero-crossing --concurrency 8 --zero-crossing complete
   node verification/known-answer/main.ts table --in out/phase10-oracle-modes/k-zero-crossing --references evidence/phase10-known-answer-v1/rows --out out/phase10-oracle-modes/k-zero-crossing/table.json
   node verification/oracle-modes/run-roster.ts --set ii --inputs out/phase10-oracle-modes/inputs --out out/phase10-oracle-modes/runs --concurrency 6
   node verification/oracle-modes/main.ts cost i-v6-m15-event --groups 2 --out out/phase10-oracle-modes/cost
   node verification/oracle-modes/main.ts cost i-v6-m15-c0p0125 --groups 2 --out out/phase10-oracle-modes/cost
   node verification/oracle-modes/run-roster.ts --set i --n 10 --out out/phase10-oracle-modes/runs --concurrency 12
   node verification/oracle-modes/main.ts check-construction --inputs out/phase10-oracle-modes/inputs --out out/phase10-oracle-modes/check
   node verification/oracle-modes/main.ts cost iii-4p375 --groups 3 --out out/phase10-oracle-modes/cost
   node verification/oracle-modes/run-roster.ts --set iii --inputs out/phase10-oracle-modes/inputs --out out/phase10-oracle-modes/runs --concurrency 4 --wall-cap-hours 12
   node verification/oracle-modes/run-roster.ts --set mutations --inputs out/phase10-oracle-modes/inputs --out out/phase10-oracle-modes/runs --concurrency 8
   node verification/oracle-modes/main.ts table --runs out/phase10-oracle-modes/runs --inputs out/phase10-oracle-modes/inputs --k-table out/phase10-oracle-modes/k-zero-crossing --out out/phase10-oracle-modes/table.json
   ```

   `run-roster.ts` runs a case's event run before its defaults (they need T_N), never overwrites a
   finished record, and restarts an interrupted run from its start. The `table` step reads records
   only, launches nothing, recomputes every criterion, mark, ratio and acting check, and refuses to
   assemble while any registered run, mutation run or input check is missing (lessons B1, B2).
4. *Review* (Dec 13 to 14): one non-author review, Rule 14B's one engagement and operating rule 6's
   review for G3, after the evidence runs and before the results commit, of the implementation, the
   harness, the records, the table and the draft results page, with its provenance (model,
   shared-context status, what it re-executed, what it did not check; Rule 10) on the results page.
   Its fixes are tested; runs a code fix affects are repeated, with exact `npm.cmd test` at the new
   implementation commit; a second blocker-bearing verdict goes to the maker (Rule 14B).
5. *Results* (Dec 15 to 17): the table and results page committed after the author's skeptical pass
   (Rule 13); F7, F30 to F33, F37 and F38 marked.
6. *G3* is reported on 2026-12-18 from the committed table, or with a dated record of why it has
   none. If (i) passes and (iii) matches, K5's entry follows and K5 reports with G4 on 2026-12-24;
   otherwise K5 waits for the maker.

Traps for whoever implements it (Rule 2):

| Risk | Known failure | Reread | Check |
|---|---|---|---|
| A reshaped default path | A live test parses `relaxField`, `sweep`, `sweepAggregate` and `boundaryState` and expects exactly five errors; another replaces `sweepAggregate` on the instance; a new report key moves the discovery runner's output bytes | WP1b traps table; this protocol, item 1 | `phase10-c0v-moving-static-reference.test.ts` and `lk-solver.test.ts:677-692` unmodified; report key test (item 5) |
| Pinned source bytes | `core/src/libbrecht.ts` is an entry artifact of the frozen Phase 9 protocol | WP1b protocol, item 0 | Not edited; the completion lives in `lk-solver.ts`; exact `npm.cmd test` |
| Symmetry lost in evaluated arithmetic | Decision 0024's erratum: a ulp shell asymmetry visible only at `cflFill` 0.2 | Decisions 0023, 0024; AGENTS.md D6h warning | D6h cases at 0.2 and 0.9 and in the event mode; scalar coefficients only in the accelerator, invariance claimed for invariant states only |
| Residual-only convergence, unmetered drift | AGENTS.md convergence and drift warnings | Decisions 0013, 0014 | Every sweep keeps its checks; the drift-stub case under accelerated relaxation; R-ii5 |
| Accelerated inputs outside the plain path's range | An extrapolated input can be negative or subnormal near the crystal; at `dx/X_0` of 3 or more a rough pixel can then meet today's zero-crossing throw (decision 0065, Context) | Decision 0065 item 8; the diagnosis | (ii)'s rows sit at `dx/X_0` 2.4548 (asset map), below the throwing range; a throw there fails (ii) by name and is reported, never retried with a looser tolerance |
| A negative control that cannot fail | A looser residual stop is a no-op where the divergence test decides acceptance (tracked N64 rows stop near residual 6e-12) | This protocol, R-M; AGENTS.md Rule 9 | Each mutation run must show its mutation acting, or it is a failed execution |
| A reachable state a design forbids | Lesson E4: an unattached `f = 1` cell | [phase6 lessons](../phase6-lessons.md) E4 | Zero-rate `f = 1` and rounding-witness cases |
| Test hooks on an evidence path | Lesson D3, R26 | Decision 0063 item 4 | The named harness never sets `testMode`; R26 tests unmodified; route test |
| A check that passes because its input is missing | Restored bytes are absent on a fresh checkout, and a skipping test passes vacuously | Lessons B1, B2 | Replays run only through `main.ts`; the table refuses missing runs; no unit test reads `out/` |
| Relaxing a tolerance to make a failure go away | "Do not relax convergence or retry unchanged" | [Diagnosis](../../evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json); PROGRESS | The completion keeps the residual check; the residual-too-large control |
| A multi-hour run lost to an interruption | AGENTS.md execution traps | Decision 0065 item 7 | (iii) costed first, 12-hour cap, keep-awake, restart from the start |
| Mixing modes silently | Charter Phase 10 clause | Decision 0063 item 5 | Records carry modes; tables refuse unnamed mixes |
| Other work in this worktree | WP4 commits `solver-axi/` and `verification/axisymmetric/` work in this worktree | Rule 16 | WP3 commits stage named paths only; futureCheck 4 on a clean tree or in one recorded detached worktree (R-iv2) |

#### K5 protocol: growing ball (registered 2026-12-06, before any K5 code)

The maker answered the K5 question on 2026-12-06 with "Yes, run K5" (Open questions). This is the
entry WP3 item 6 asks for. It fixes every point that item lists, and the one the WP1b traps table
leaves to the first long growth roster under the balance policy (item 4). K5 is numerics
verification under decision 0063 item 4, labelled as following an unmatched (iii): its records say
a test hook was used, and they are never evidence about attachment kinetics, morphology or
agreement with measurement.

**0. Where the sources disagree, and the reading here.**

- *The trigger.* Item 6 commits the entry "after (i) passes and (iii) matches"; (iii) did not match
  on c00625 ([WP3 results](../../evidence/phase10-oracle-modes-v1/README.md)). The maker's answer
  replaces the trigger, and every K5 record and the results page say "following an unmatched (iii)".
- *Run length.* Decision 0064 item 8 asks any run over an hour for a resume decision or
  independently terminal stages. Decision 0065 item 7, the later record and the one item 6 names,
  lets a new-mode run that cannot be split run uninterrupted under a registered cap of at most 24
  hours, restarting from its start. A K5 run is one trajectory, and no checkpoint format records a
  mode, so item 7 governs. The budget paragraph's "a run in a new stepping or relaxation mode first
  repeats a representative pause/resume" is about WP8's 3D runs; a K5 run never resumes.
- *Date and page.* The WP1 box has K5 report "with the G4 table on Dec 24", but G4 was read without
  K5. K5 reports on its own page when its runs end. The K1–K4 page is committed and pinned, so K5's
  records and page go to a new folder, `evidence/phase10-known-answer-growth-v1/`, and the WP1 box
  closes with it.
- *Relaxation.* Item 6 allows accelerated relaxation once (ii) has passed, which it has. No evidence
  run has combined it with event stepping (only `solver-cpu/test/lk-oracle-modes.test.ts` does), so
  K5 is the first, and its page says so.

**1. Arms.** Two runs, the same in everything but the surface policy.

| Arm | `surfacePolicy` | Role |
|---|---|---|
| `k5-v7` | `balance-hv-facet-v7` | marked arm; F26 |
| `k5-v6` | `aggregate-hv-g1h1-v6` | the matched control decision 0064 item 8 requires |

Each arm imposes constant `alphaHK` 0.1 at every boundary pixel by `testAlphaOverride: () => 0.1`
with `testMode: true`, as K1's builder does (`verification/known-answer/static-solve.ts`,
`buildCase`). The start set is the radius-6 lattice ball, 1,027 sites from `shapeSites`, with
`seedRadius: null`. Conditions are K1's (`KNOWN_ANSWER_CONDITIONS`: -15 C, `sigmaInfinity` 0.01,
0.35 µm cells, `relaxTol` 1e-9, `divTol` 1e-7, `rngSeed` 1, no noise) at 101,325 Pa, with
`boundaryZeroCrossing` "throw" in both arms (v7 refuses "complete"). The cell size over the kinetic
length, `dx/X_0`, is 2.4064, below decision 0065's throwing ranges (from 3 under v6, from 12.1
under v7).

**2. Domain and far field.** `hexPrism` of half extent M = 40 (81³ cells, 398,601 active), the ball
on the centre site, far field `dirichlet`: the cavity of K1's radius-12 rows. Its walked radius,
R_eff = 39.93520486544772 cells, is read from the committed
`evidence/phase10-known-answer-v1/rows/k1-ball12-a0p1.reference.json` (4,000,000 walkers, seed
20261130), whose cavity the table checks against the run's domain. Why 40:
- the 65% contact guard needs M of at least 32 for an exact radius-18 ball (index span 41 cells);
  at 40 it trips only above 52 cells, which leaves room for a roughened surface;
- at the stop R/R_eff is 0.450, so the cavity term the reference neglects (WP1 protocol, item 2:
  sixth order in body size over cavity size) is about 0.8% times a coefficient not known here;
- the costing (item 6) decides whether it fits item 7's cap.

Fallback, decided on wall time only and never on a criterion: if the costing projects either arm
over 15 hours at M = 40, a dated plan entry before launch moves both arms to M = 36, the cavity of
K1's radius-6 K4 rows (R_eff 35.941620121574225 cells from `k1-ball6-a0p1-k4.reference.json`; the
guard trips above 47 cells; R/R_eff 0.501 at the stop), and they are costed again. If M = 36 also
projects over 15 hours, K5 waits for the maker with both costings.

**3. Stepping and relaxation.** Event stepping (`steppingMode: "event"`, with no `cflFill` key,
which the mode refuses) and accelerated relaxation (`relaxationMode: "accelerated"`) in both arms.
Each relaxation is one uninterrupted `relaxField` call under the solver's default cap of 200,000
sweeps, a convergence cap and not a chunk. The harness's chunked staging (`relaxInChunks`, stage
files, `restoreField`) is not used. Plain relaxation is not chosen: WP3's event runs averaged 5,400
to 8,551 plain sweeps per relaxation on 187,551 cells (`runs-summary.json`, the author's
arithmetic), which at 398,601 cells and about 1,400 groups projects past item 7's cap
(non-transferable, Rule 11). The check reads simulated time, which the relaxation mode reaches only
through the converged field, accepted by the same criteria in both modes.

**4. Cycle and stops.** Each cycle is one `relaxField` and, if it converged, one `advanceSurface`. A
run stops by name at the first of these:
- `target`: the geometric mass reaches the stop mass (item 5); the registered end.
- `unconverged`: a relaxation does not converge within its cap.
- `error`: any throw. A boundary-solve "did not converge" throw, the case the WP1b traps table
  leaves to this entry, ends the run here: its message is recorded, nothing is retried unchanged and
  no tolerance is relaxed.
- `stalled`: an event update stalls.
- `domain-contact`: the 65% guard.
- `wall-cap`: 24 hours of wall time since the run's start (item 7's limit).

Every stop but `target` leaves that arm's check unmet, and K5 then goes to the maker with the
record.

**5. Observables and the check.** Bounds are inclusive and values unrounded.
- *Mass and radius.* The geometric mass m is the attached sites plus the sum of `f` over boundary
  cells, in sites (V5's observable). The mass-equivalent radius is R_m = (3 m (sqrt(3)/2) /
  (4 pi))^(1/3) cells. Start: m = 1,027, R_0 = 5.965829289575953 cells, K1's reference radius for
  that ball (`continuumBody`). Stop mass: 28,165 sites, the radius-18 lattice ball's count
  (R_m = 17.99080484811349).
- *Time to size.* t_K5 is the `simTimeSeconds` at which m first reaches 28,165. Inside a step every
  boundary fill rises at its fixed rate, so m rises linearly, and t_K5 = t_before + fill step ×
  (28,165 − m_before)/(m_after − m_before). If a zero-time update reaches it, t_K5 is that update's
  time. Both are read from the per-update record.
- *Reference.* t_ref is the integral from R_0 to the stop radius of dR/v(R), with v from
  `sphericalAnalytic({ radiusM, farRadiusM: R_eff × dx, sigmaInfinity, tempC, pressurePa }, 0.1)`
  `.growthVelocityMS`, by 64-point Gauss–Legendre quadrature in R (V1b's rule). A unit test checks
  it against the closed form, t = [(R² − R_0²)/2 + (X_0/`alphaHK`)(R − R_0) − (R³ − R_0³)/(3
  R_eff)]/(X_0 vKin `sigmaInfinity`), within 1e-12 relative, and its free-space limit against
  `growthTimeToRadius` (`verification/axisymmetric/references.ts`). At M = 40 the closed form
  gives 59.76098673511509 s (free space: 78.77690519031341 s; the author's arithmetic at
  registration).
- *Check.* e = t_K5/t_ref − 1. An arm meets the check when its stop is `target` and |e| is at most
  0.10.
- *Radius history* (reported, not a criterion). e at R_m = 9, 12 and 15 cells, read the same way
  against the reference from R_0 to each.
- *Compactness, F26's condition.* After every update, the design probe's measure: boundary cells
  × (sqrt(3)/2)/(4 pi R_a²), with R_a the radius of the attached sites alone
  (`evidence/phase10-closure-design-probe-v1/probe-growth.ts`). Its mean is weighted by each
  step's simulated time, zero-time updates weighing nothing, from the start to t_K5. Compact means
  that mean is at most 1.2. An exact lattice ball reads 0.9914 at radius 6 and 0.8985 at radius 18:
  the count is not an isotropic area.
- *Shape drift* (reported; a numerics readout, never morphology evidence). At the start, at R_m =
  9, 12 and 15, and at the stop:
  - the compactness measure;
  - the largest |dk| over attached sites against the largest in-plane distance;
  - the mean, least and largest distance of boundary-cell centres from the centre site, over R_m;
  - whether the attached set is exactly D6h-invariant (`isD6hInvariantSet`).
- *Ledger* (reported, every update). m equals 1,027 + `fillLedgerIceCells` + `holeFillDeficit`
  within 1e-9 sites. Saturation clipping and hole-fill counts are reported, never added to m.
- *Records.* Each arm's record carries:
  - the label, hook list, conditions, domain and cavity radius;
  - decision 0065 item 4's three modes and three counts (a record missing one is refused by name);
  - every update: tick, kind, time, fill step, attached sites, m, boundary cells, sweeps and wall
    milliseconds;
  - the shape readouts, the stop and the run block (command, Node, commit, clean tree, start, end,
    wall seconds, attempt).

  The table names its one comparison across policies, v7 against its matched v6 control, and
  states operating rule 8 beside the v6 number.

**6. Costing.** Both arms run together, as the runs will, from their start to their 30th group
(R-i1: the cells attached at one simulated time) with `--groups 30`. Each projection is its wall
seconds × 1,400/30. The shell between the radius-6 and radius-18 balls holds 1,361 D6h orbits (920
of 24 sites, 410 of 12, 19 of 6 and 12 of 2; the author's count), and a group is expected to
complete about one orbit. Launch at M = 40 when both projections are at most 15 hours, which is 24
hours divided by 1.6, the factor by which WP3's (iii) costing undershot; otherwise item 2's
fallback applies.

**7. Runs.** Both arms start together, each as its own Node process launched by a hidden PowerShell
`Start-Process` wrapper with its own stdout and stderr logs and its own invocation and exit
receipts (precedent: `scripts/start-hil-front-forecast-nov26.ps1`); concurrency 2. A keep-awake
request covers their duration and is logged. The tree stays clean at the K5 commit while they run,
and live runs are read from process lists and directory metadata only. A run interrupted from
outside restarts from its start under the same command, with its logs numbered by attempt; after
two restarts of one arm, the maker decides.

**8. Code and checks.** In `verification/known-answer/`:
- `growth.ts` (pure): builder, driver, observables and scoring;
- `growth-reference.ts` (pure): the reference;
- two commands in `main.ts`, which stays the harness's only file with file I/O:
  `k5 <arm> --out <dir> [--groups <n>] [--extent 36]` and `k5-table --in <dir> --out <file>`.

The table step reads records only and recomputes every value from the per-update rows. It refuses a
missing arm, a missing mode field, mixed modes or an unnamed policy pair. Existing commands, cases,
the 34-row roster, `buildCase` and every existing test stay unchanged, and no harness file names a
resume export (route test).

Unit tests go in a new `solver-cpu/test/known-answer-growth.test.ts`, each against something it did
not produce:
- (a) the quadrature against the closed form and its free-space limit;
- (b) the builder: modes, hooks, no `cflFill` key, the 1,027-site D6h-invariant start, and the
  constant at every boundary pixel with a positive potential after one relaxation;
- (c) the driver on a small case under both policies: the ledger identity and exact D6h invariance
  after every update, the linear fill inside a step, and each stop by name (target, contact in a
  small domain, wall cap with an injected clock);
- (d) scoring on synthetic records with hand-computed values, and an executed mutation that must
  fail: the same record with its times multiplied by 1.25 misses the check.

Checks before costing: these tests, both typechecks and Rule 7. Exact `npm.cmd test` runs at the
implementation commit, with the maker told first, and again at the results commit that pins the
evidence.

**9. Review and outputs.** One non-author review of this entry and the implementation runs before
launch (Rule 14B's one engagement; a different model where available), and its provenance goes on
the results page. After the runs, a non-author recomputation of e, the compactness means and the
stops from the published records (Rule 9) is a check, not a second review.

Run output goes to the ignored `out/phase10-known-answer-growth/`. The records, costings, table,
logs, receipts and one results page go to `evidence/phase10-known-answer-growth-v1/`, pinned in
`evidence/MANIFEST.json`. If an arm's record is too large for Git, it goes to a NAS collection
(Rule 15) with its locator and digest in the folder, and the table keeps what the verdict needs.

Traps:

| Risk | Known failure | Reread | Check |
|---|---|---|---|
| Hooks on an evidence path | Lesson D3, R26 | Decision 0063 item 4 | Hooks only in `verification/known-answer/`; R26 suites and the route test unchanged |
| Chunked relaxation | `buildCase` caps each call at the chunk size, and accelerated history restarts at every call | WP3 item 6 | K5's own builder; one call per relaxation |
| A multi-hour run lost | Two long runs lost to host shutdowns; process losses on this host with no known cause | AGENTS.md execution traps; decision 0065 item 7 | Costing first, 24-hour cap, keep-awake, restart from the start |
| Relaxing a tolerance | "Do not relax convergence or retry unchanged" | WP1b traps table, last row | Item 4's stops |
| Mixing policies or modes silently | Charter Phase 10 clause | Decisions 0063 item 5 and 0064 | Records carry policy and modes; the table names its one comparison |
| A check that passes vacuously | Lessons B1, B2 and C6 | AGENTS.md Rule 9 | Item 8 (d)'s mutation; the table refuses missing records |
| A reference in the wrong cavity | The cavity moves t_ref by 24% between M = 40 and free space | WP1 protocol, item 2 | The table checks the reference row's cavity against the run's domain |

### WP4 — Axisymmetric reference solver (Nov 30 to Dec 24, and January's question to Jan 15; code needs 0063)

- [x] Read Libbrecht's cellular-automaton papers ("Quantitative Modeling of Faceted Ice Crystal
      Growth from Water Vapor Using Cellular Automata", 2013, and "Incorporating Surface Diffusion
      into a Cellular Automata Model of Ice Growth from Water Vapor", arXiv 1509.08543) and write a
      one-page design note inside this plan: grid, surface classes, the rule for stepped surfaces,
      far field, stepping. Check: note added here before any solver code. Status 2026-11-29: the
      note is below, written from the 2015 paper and the 2008 arXiv precursor of the method. The
      2013 journal paper (DOI 10.1155/2013/174806) was refused to automated download and is still
      to be read; this box closes when it has been read and the note revised if needed. The shelf
      file `1211.5555v1.pdf` is a different paper, not this one. Done 2026-12-01: the 2013 paper
      is read ([record](../../research/libbrecht-2013-174806.md)) and the note below revised
      (Plan changes).
- [x] New package `solver-axi/`: float64, radius-and-height finite volumes with exact ring volumes
      and face areas, kinetics imported unchanged from `core/src/libbrecht.ts`, uniform fine cells
      around the crystal and a stretched grid to at least 200 crystal radii ending in a monopole condition (design note), warm-started sparse
      solve, event stepping, no geometric hole-fill rule. Check: mass conserved to rounding.
      Status 2026-12-06, closed late: the package was built at `e0af620` (2026-12-01) and this box
      was never ticked. A read-only check of each clause against the source, this plan and the
      committed tables (workflow `wf_840d8707-7bd`: one Sonnet 5.5 auditor, then one Opus 5.5
      verifier; nothing executed) finds the work done and the check met under readings this plan
      records. The author recomputed the counts and ratios below from the committed tables and
      rows; the rest is cited.
      - *Check.* Read as check 8, the ice ledger to 1e-12 of the start volume (Plan changes, V1–V3
        registration). All 109 check-8 results in the six solver-axi tables pass (V1, V1b, V4, V5,
        January and the corner follow-up, control reruns included); the largest is 2.99e-14.
      - *Kinetics.* Core's M1 law is imported unchanged (`solver-axi/src/kinetics.ts`). `slope`'s
        composite, the coefficient-one cells and `corner-basal`'s kink law are lattice rules under
        the January and follow-up protocols' reading, which the maker may overrule (Open
        questions).
      - *Far field.* The package builds the stretch and the monopole; each protocol sets the
        extent. V1 and V1b use `200 R_c`, as registered (V1–V3 item 2; V1b item 4). V4, January
        and the follow-up use 1,200 µm: at 8 s at least 393 equatorial radii (V4's reading), but
        173.40, 169.11 and 167.20 half-lengths on their finest rows. V5 follows its registered
        rule, `200 g max(R, c_cyl)`; at the end of growth that extent is under 200 times the
        crystal's largest radius on 28 of its 37 solver-axi rows (167.23 to 198.99; the marked rows
        196.80 and 197.33). The V5 protocol's probe doubled that extent and moved case C v7's basal
        ratio by -1.4e-5 and +3.7e-6 (V5 protocol, item 3).
      - *Stepping.* Each event ends at the earliest completion, and every cell within 1e-12 of full
        completes in it (the V1–V3 reading); no solve is shared between completions.
- [ ] Transport first, kinetics second (charter guardrail "Never physics ahead of the machinery").
      V1 sphere, static and growing, constant kinetics: 2% at 16 cells per
      radius. V2 thin disk and 4:1 spheroids as perfect absorbers: 2%. V3 infinite cylinder in a
      shell and parallel plates: 1%. Only then V1b, the same sphere with nucleation-limited
      kinetics from core against the kinetic-sphere solution of WP2: 2%. Each V case names its
      far-field condition and shell radius and is compared only with a reference under the same
      condition. Check: V1–V3 and V1b table by Dec 18. Status 2026-11-30: the
      [V1–V3 protocol](#wp4-v1v3-protocol-registered-2026-11-30-before-any-solver-code) is
      registered below before any solver code; Plan changes lists where it reads or changes this
      step, V1b's reference among them. Status 2026-12-01: the solver and harness are built; item
      3's residual test, which float64 cannot meet on 11 rows, was amended before any evidence
      run (Plan changes). The V1–V3 table is committed
      ([results](../../evidence/phase10-axisymmetric-v1/README.md)): V1 is unmet because the
      growing sphere at 16 cells reads +2.50% and +3.27% against 2%, so G4's V1–V3 reading is
      unmet and F8 misses; V2 and V3 are met, and every check passes on all 46 rows. By item 6's
      32-cell reading (+1.22% and +1.58%, compact) V1b may proceed at 32 cells per radius, under
      its own registration; exact `npm.cmd test` at `b473de1` passed (274 files, 3,375 tests, 23
      skipped), the receipt for the module-replacement controls. One non-author review on Claude
      Sonnet 5.5 found no blocker; its corrections are applied on the results page and here. V1b
      and the table's row for it remain to do. The
      [V1b protocol](#wp4-v1b-protocol-registered-2026-12-01-before-any-v1b-code) is registered
      (2026-12-01) below the V1–V3 protocol, before any V1b code. V1b is met
      ([results](../../evidence/phase10-axisymmetric-v1b/README.md)): at 32 cells per radius
      the static spheres read -0.0423% (basal) and -0.0519% (prism) and the growing spheres
      +1.2549% and +0.9273%, every check passes on all twenty rows, both control rows fail, and the
      46 V1–V3 rows reproduce bit for bit; F34 to F36 hit. One non-author review on Claude Sonnet
      5.5 found no blocker, and exact `npm.cmd test` at `df4b3df` passed (275 files, 3,407
      tests, 23 skipped). This step's V1–V3 marks at 16 cells stay unmet (V1 growing).
- [x] V4 faceted column at -5 C with M1 at cells of 0.4, 0.2, 0.1 and 0.05 µm. Check: length,
      radius and hollow depth at a fixed time; converged if the two finest differ by under 5%.
      Status 2026-12-01: the
      [V4 protocol](#wp4-v4-protocol-registered-2026-12-01-before-any-v4-code) is registered below
      the V1b protocol, before any V4 code. Plan changes lists where it reads or changes this step
      and the design note. Done 2026-12-01, at `f6842e5` ([V4 results](../../evidence/phase10-axisymmetric-v4/README.md)): G4's V4
      reading is "not converged". Hollow depth differs by 18.69% between 0.1 and 0.05 µm at 8 s,
      while `L` (4.80%) and `R0` (0.44%) are under 5%. The control passes. F9 misses and F39 to
      F45 hit. One non-author review on Claude Sonnet 5.5 found no blocker, and exact
      `npm.cmd test` at `f6842e5` passed (283 files, 3,695 tests, 23 skipped).
- [x] V5 compact prism at the oracle's cell size against the 3D oracle. Check: mass growth within
      10%. The V1 and V5 comparisons live in a verification harness or test that may import
      `solver-cpu`; `solver-axi` source imports only `core`. Status 2026-12-01: the
      [V5 protocol](#wp4-v5-protocol-registered-2026-12-01-before-any-v5-code) is registered below
      the V4 protocol, before any V5 code. Plan changes lists where it reads or changes this step
      and V1–V3 item 1, and its reading of "matched cross-check", which the maker may overrule.
      Done 2026-12-01 (code `8a27652`, rows and table at `2ea9558`;
      [V5 results](../../evidence/phase10-axisymmetric-v5/README.md)): V5 is met. On case C v7 at
      0.04375 µm the `uniform-facet` arms read 1.0241889795860486 (basal) and 1.0154291294952873
      (prism) of the oracle's geometric growth, O3 holds and every control fails as required; the
      literal 0.35 µm reading, 0.9121 and 0.9042, is met as well. F46 to F50 hit. One non-author
      review on Claude Sonnet 5.5 found no blocker, and exact `npm.cmd test` at `2ea9558` passed
      (284 files, 3,736 tests, 23 skipped).
- [ ] Options in trimming order if the build overruns: needle shaft and source plate go first, then
      heat. Mirror plane, ball seed and time-varying conditions are protected.
- [x] If V4 does not converge with cells below the kinetic length, record it as a finding about
      facet-and-step lattice rules. January then holds WP2's note, WP8 and one question: which rule
      for stepped surfaces converges, tried first in two dimensions. Done 2026-12-01: V4 did not
      converge with both finest grids below the kinetic length (`h/X0` 0.70 and 0.35), and the
      finding is recorded on [V4's results page](../../evidence/phase10-axisymmetric-v4/README.md). G4 was to read it on
      2026-12-24 and January's plan be rewritten then; G4 was reported early, on 2026-12-01, and
      January's plan is rewritten below (Plan changes). WP8 is already closed, since G2 did not
      pass.
- [x] January's question, from G4 (2026-12-01): which rule for stepped surfaces converges, tried
      first in two dimensions, in `solver-axi`. Order: a design note from V4's finding and the
      sources, then a protocol registered in this plan before any code (case, candidate rules,
      grids, the converged test and its thresholds, controls, forecasts, commands), then the
      build, the rows and one results page.
      Candidates already sent here: the design note's `top-terrace` rule, which V4 found not to
      converge, as the control; the arm a V4 challenger proposed to isolate the top-terrace test,
      every run a top terrace; and a rule with a stated physical reach, which the V4 protocol moved
      here. The design note may add others, among them rules whose step density follows the local
      slope over a physical length rather than the cell. V4's open point on basal-down runs is
      inherited (Plan changes, V4 run). No code or run of this question touches the 3D oracle.
      Decision 0063 says the finding bears on the oracle; a rule that converges reaches the oracle
      only through a new decision record. Check: protocol committed before any code; each
      candidate read by G5 on 2027-01-15. Status 2026-12-01: the
      [January design note](#january-design-note-2026-12-01-before-any-january-code) is written,
      below the V5 protocol: two candidates, `all-top` (every run a top terrace) and `slope` (the
      monograph's facet-vicinal rule over a tilt window of 0.4 µm), with V4's three arms rerun as
      controls on V4's case, grids and test. The scratch probe found that neither converges on
      0.4 to 0.1 µm, and the
      [protocol](#wp4-january-protocol-registered-2026-12-01-before-any-january-code) is
      registered below the note, with F51 to F58 (Plan changes). Built at `4096f4a` and run there
      on 2026-12-01: both candidates read "not converged", and G5 is reported early
      ([results](../../evidence/phase10-axisymmetric-jan/README.md)). Done.
- [x] The corner-cell follow-up, a question for G6 (the maker, 2026-12-05: "Yes, register it"):
      `corner-basal`, `all-top` with kink and concave cells on core's basal law, one matched
      change, on January's case and grids. Check: the
      [protocol](#wp4-follow-up-protocol-corner-cells-registered-2026-12-05-before-any-follow-up-code)
      committed before any follow-up code; build and rows by 2027-01-15; one results page and one
      non-author review by 2027-01-22, for WP7's portfolio review and G6 on 2027-01-29. Registered
      at `d6860b2` with F59 to F63, built at `84d74e4` and run there on 2026-12-05: `corner-basal`
      reads "not converged" (hollow depth 20.28% between 0.1 and 0.05 µm at 8 s) and its isolation
      reading is "like all-top", on kink cells only, since no concave cell formed; F59 to F63 hit
      ([results](../../evidence/phase10-axisymmetric-corner/README.md)). Done.

#### WP4 design note (2026-11-29, session 1)

Sources: the 2008 arXiv precursor of the cellular-automaton method
([record](../../research/0807.2616v1.md)) and the 2015 surface-diffusion paper
([record](../../research/1509.08543v1.md)), and, read 2026-12-01, the 2013 journal paper between
them ([record](../../research/libbrecht-2013-174806.md)). Items marked *design* are this plan's
choices, not the papers'.

**What the reading settled.** None of the three papers tests grid convergence; the 2013 paper says
its author has not yet explored in detail how grid size affects the results. Each uses one cell
size, about 0.15 µm, the kinetic length in air, and the 2013 paper bounds the cell at `X0/alphaHK`
for the stability of its update. The 2008 method gives every one-neighbour cell the slow
facet coefficient, kink cells a constant (0.7, or the facet value over `sqrt(2)`) and deeper
concave cells one. The 2013 paper is the same automaton on a radius-height grid, the geometry of
this program's solver, with the same classes and the kink value set to the facet value over
`sqrt(2)` for a constant coefficient. Its sphere and cylinder approach their exact growth only as
its time-step speedup falls, and slowly; for comparison with data it instead lowers the far-field
supersaturation by 30% to offset the method's own error (its Fig. 2). Its constant-coefficient sphere grows a few percent fast and its (12) surface
about 8% faster than the facets, which the author calls an intrinsic anisotropy of the grid. The
2015 paper says such purely local rules are wrong for stepped surfaces: by its tilt argument every
terrace below a resolved step should take a coefficient near one, and the slow facet law survives
only on the top terrace. It gives a step a reach counted in cells (10^4 in its worked example,
where the rule is saturated near one) and fits its far-field value (2.5% at a 72 µm boundary for
an experiment at 11%). These two papers supply a rule and no evidence that it converges.

**Grid** (*design*). Radius and height. Ring-shaped finite volumes with exact volumes and face
areas, a mirror plane at z = 0 and a no-flux axis. Uniform cells of one size in r and z around the
crystal, then a geometrically stretched grid.

**Far field** (*design*). The stretched grid runs to at least 200 crystal radii and ends in a
monopole condition on `u = sigma - sigma_inf`: `du/dn = -(u/rho) * (rho_hat . n)`, with `rho` the
distance from the crystal centre and `n` the outward normal. (V4 reads crystal radii as equatorial
radii: Plan changes, 2026-12-01.) This is the monopole assumption of
decision 0024 in differential form, so it needs no feedback from the total flux. A fixed value at
20 radii over-supplies a sphere by 5.3%, the exact finite-shell factor `1/(1 - 1/20)`, more than
twice the 2% mark of the V cases. The far-field value is the experiment's and is never fitted.
Every V case still names its far field and is compared only with a reference under the same one.

**Surface classes.** A boundary cell is an empty cell with a filled face neighbour. One filled
neighbour in z only is basal-facing, one in r only is prism-facing, and filled neighbours in both
directions make a kink cell.

**Rule for stepped surfaces.** It has two parts.

1. *Kinetics*, the 2015 rule in its saturated limit. The published facet law applies only on a
   top terrace: a run of same-facing cells that ends on both sides at an outside edge, the axis or
   the mirror plane. Every other boundary cell takes a coefficient of one: kink cells, deeper
   concave cells, and terraces with a step rising from them. No mass moves along the surface, as
   in that paper's base rule. The rule is stated by topology and not by a reach in cells, so its
   statement does not change with the grid.
2. *Geometry* (*design*). A staircase exposes more face area than the surface it stands for, by
   the factor `|n_r| + |n_z|` for unit normal `n`. Off a facet the kinetic flux through each
   exposed face is divided by that factor, with `n` from a local fit to the interface; on a facet
   the factor is one. The sources' `1/sqrt(2)` on kink cells is this correction at 45 degrees
   only. This plan's arithmetic: with it a (12) staircase still collects
   `(1 + sqrt(2))/sqrt(5) = 1.08` times the true surface, which matches the 8% the 2008 paper
   reports; the factor here removes it. V1 with a kinetics-limited sphere tests that.

**Stepping.** As in the 2015 paper: after each converged field solve the solver advances exactly
to the earliest cell completion, then reclassifies and re-solves from the previous field. Cells
that complete within rounding of that time are completed together (*design*). No cell is filled
past one, so there is no excess to move and no geometric hole-fill rule. If the finest V4 grid
cannot finish in a few hours, several completions may share one solve, and the error of doing so
is measured against exact stepping on the next coarser grid. (Not used in V4, which steps exactly
on every grid: Plan changes, 2026-12-01.)

**Why this may converge, and how it can fail** (*design reasoning, untested*). A facet advances
one cell each time its fastest top-terrace cell fills and the rest of the layer follows at
coefficient one. Both times scale with the cell height, so the facet velocity is the facet law at
the point of highest surface supersaturation and does not depend on the cell size. A hollow starts
where the supply at coefficient one cannot keep the layer up with that velocity. Six things can
break this: the corner cell samples a field that still changes with the grid; the top-terrace test
flips on single-cell noise; relief under one cell is invisible, so a slightly tilted surface is
treated as a perfect facet (the 2015 paper states this limit); the area factor is wrong near
corners; the rule gives the floor of a hollow a coefficient of one however wide it is, as the
source's does, where a physical reach (the surface diffusion length) would restore the facet law
on a wide floor; and without surface energy, strongly anisotropic kinetics grow features one cell
wide. The 2013 paper shows the last: at -15 C and `sigma_inf` 0.01, with a basal law of
`exp(-0.03/s)` and prism `alphaHK` 1, a column grows capping plates one cell thick within six
seconds, which its curvature term (0.3 to 1 nm) suppresses (its Fig. 5); V4 has no such term, so a
one-cell plate or rim there is read as this failure, not as growth. V4 therefore reports length, radius and hollow depth on four grids, and hollow
depth both with the reach unlimited and with a stated physical reach. (V4 reports the first
readout only: Plan changes, 2026-12-01.) If the two finest grids
differ by more than 5%, the first suspect is the top-terrace test, and the fallback is the January
narrowing in the list above. (V4 does not isolate this test; it records an association with the
first failure mode: Plan changes, 2026-12-01.)

**Not covered.** Facet-width dependence of the barrier, surface diffusion as mass transport,
curvature, and heat (WP6).

#### WP4 V1–V3 protocol (registered 2026-11-30, before any solver code)

The author's scratch design probe, reader 3's boundary-element scripts and two skeptical reviews' reruns are committed in [`evidence/phase10-axisymmetric-v1/probe/`](../../evidence/phase10-axisymmetric-v1/probe/); their numbers are prototype values, not solver results. Everything here is numerics verification and development evidence: no validation claim, no test hook. Plan changes ("WP4 V1–V3 protocol registered") lists where this protocol reads or changes WP4's text above.

**1. Package and repository.**

- `solver-axi/src` (`rings`, `grid`, `body`, `kinetics`, `operator`, `pcg`, `steady`, `growth`, `index`) imports only `@vcc/core` and its own files, with no Node import and none of the globals the S6 import audit refuses (check 9). The arms `perfect-absorber` and `constant` are named options, recorded in every result.
- Harness `verification/axisymmetric/`: `cases`, `shapes`, `references`, `checks`, `table`, and `main`, the only file with I/O. It may import `sphericalAnalytic` from `@vcc/solver-cpu` and, from `verification/known-answer/`, only `references.ts` and `walk-on-spheres.ts`. Neither of those constructs `LKSolver`, and the harness constructs none (its `@vcc/solver-cpu` import also exports `LKSolver`), so it uses no test hook (decision 0063 item 4). V5's `oracle.ts` constructs a production `LKSolver`, with no test hook (Plan changes, 2026-12-01). WP1's walk settings sit in `reference.ts`, which imports `LKSolver`, so the harness restates them instead of importing them.
- The walk gains a union of coaxial cylinders (a disc is one; a staircase, its filled layers) with an exact distance and a brute-force test. Only that member and case are added; existing walk tests pass unmodified, and a new test pins bit for bit small walks of each existing body taken before the edit. Walks run in cells: capture 1e-3 cells, 4,000,000 walkers per launch sphere, as in WP1.
- Tests in `solver-axi/test/`: `grid`, `operator`, `steady`, `growth`, `harness`, `negative-controls` (module replacement, own file as in WP1b), `import-boundary`.
- One commit makes the root changes, before any check that hashes them:
  - the workspace, `solver-axi/package.json` (depending only on `@vcc/core`) and `solver-axi/.gitattributes` holding `package.json -text`, like the other five workspaces; the root `.gitattributes` is untouched (Phase 8 froze an earlier version at `ae69530`; the evidence-integrity and scope-overlay tests read the live file);
  - `package-lock.json`, accepted only if its diff adds the workspace name, the `node_modules/@vcc/solver-axi` link and the `solver-axi` entry, and nothing else;
  - `tsconfig.json` gains the `solver-axi` globs and `verification/**/*.ts`, newly checking `main.ts`, `run-roster.ts` and `resume-proof.ts` of `verification/known-answer/` (the other eight are checked through solver-cpu tests; scratch checks at `a3ec54d` found no diagnostic);
  - `vitest.config.ts` gains `solver-axi/test/**/*.test.ts`, and `runner/test/suite-integrity.test.ts` exactly one `REGISTERED_SUITES` row with that glob and floor 7, the file count then, and nothing else;
  - `AGENTS.md` alone gains a `solver-axi/` row (`CLAUDE.md` links to it).
- Not edited: the `typecheck` script and `core/src/libbrecht.ts` (`d18d3086…`).
- Of the tests reading those files live, only suite integrity (changed as stated) and the S6 import audits (`phase10-c0v-s6-aggregate`, `-radial`) depend on what changes. The audits need root `package.json`, `package-lock.json` and `tsconfig.json` (with the unchanged `tsconfig.base.json`) and every workspace manifest equal to HEAD, so they fail until the commit lands; they do not read `vitest.config.ts` or `AGENTS.md`. Afterwards evidence integrity, both audits, the Phase 9 rehash and Rule 7 pass unmodified; if one fails, work stops for the maker.
- Rows go to the ignored `out/phase10-axisymmetric/`; table, rows, references, probe, review and results page to `evidence/phase10-axisymmetric-v1/`, pinned by hand in `evidence/MANIFEST.json`.

**2. Discretization.** SI units; `D = diffusivity(P)`, `c_sat = cSat(T)`, `X0 = kineticLength(T, P)`, `vKin` and `C_ICE` from core.

- *Grid.* Half plane `0 <= r <= R_out`, `0 <= z <= Z_out`. Uniform cells `h` cover the crystal plus `max(4, ceil(R_c/2h))` cells each way (`R_c` the largest semi-axis, or the end radius in growth); then the fewest cells at ratio 1.1 reach the outer extent, the ratio lowered so the last edge lands on it. V1 and V2 extend to `200 R_c`.
- *Geometry, exact.* Cell volume `pi (r[i+1]^2 - r[i]^2) dz[j]`, radial face `2 pi r[i] dz[j]`, axial face `pi (r[i+1]^2 - r[i]^2)`; centres at interval midpoints.
- *Transport.* `G = D A / delta`, `delta` between centres; flux `c_sat G (sigma_P - sigma_N)`. The axis and `z = 0` are no-flux.
- *Crystal.* Core cells whose centre lies in the nominal body. A crystal face of empty cell `P` has `G_c = D A / (h/2 + F X0 / alphaHK)`, or `D A / (h/2)` for the absorber; uptake `c_sat G_c sigma_P`.
- *Area factor* (design note). `F = |n_r| + |n_z|`, `n` the unit vector to `P` from the centroid of the filled cells among the 29 within `di^2 + dj^2 <= 9`, occupancy mirrored at the axis, the mirror plane and no-flux faces; `F = 1` if the centroid is `P`. No facet override (V4). Chosen as the best of four windows on the V1 rows at 8 to 32 cells, it is in-sample there; the held-out rows, V1b and V4 test it out of sample.
- *Outer faces.* Monopole, `du/dn = -(u/rho)(rho_hat . n)`: `G = D A / (delta_b + rho_f^2/R_out)` on the side (`Z_out` on top), `rho_f` from the body centre to the face midpoint, `delta_b` half a cell. Dirichlet `G = D A / delta_b` (a source plane is a Dirichlet top); no-flux `G = 0`.
- *Matrix.* Each face's conductance enters its two rows with opposite signs, and every vapor region touches a positive crystal or outer conductance: a symmetric, irreducibly diagonally dominant M-matrix, so positive definite. The unknown is `u = sigma - sigma_inf` (probe balance 4e-11; `sigma` gave 1.2e-8), right side `-G_c sigma_inf` at crystal faces.

**3. Solver.** Conjugate gradients (weights `stepLength`, `directionWeight`) with IC(0) in natural order, from `u = 0` (static) or the previous field (growth). Converged when, recomputed with the harness's own copy of item 2, `||D^-1 (b - A u)||_2 <= 1e-12 ||D^-1 b||_2`, with `D` the diagonal of `A`, and `|inflow - uptake| <= 1e-9 uptake`. Each solve also reports `||b - A u||_1` over its uptake, both in the matrix's units, which bounds the uptake's relative error from the exact discrete solution, up to the rounding of the residual's float64 evaluation: `A` is a nonsingular M-matrix and `b = -sigma_inf g`, with `g` the crystal conductances, so the exact solution lies in `[-sigma_inf, 0]` and the uptake's error is `(u_exact / sigma_inf)^T (b - A u)`. At 20,000 iterations the solve ends in a named failure; tolerances never change. *Amended 2026-12-01, before any evidence run (Plan changes):* the first test was registered as `||b - A u||_2 <= 1e-12 ||b||_2`, which the nearest doubles of the exact solution fail on 11 of the 46 rows.

*Growth*, as in the design note: a boundary cell's fill `f` rises at `U_P / (C_ICE V_P)`; a step ends exactly at the earliest completion; cells with `f >= 1 - 1e-12` complete together, each booking its unsupplied `(1 - f) V` as a rounding credit; faces, factors and operator are rebuilt and the field re-solved warm. No fill passes one; holes are not filled.

**4. Roster.** -15 C, 101325 Pa, `sigma_inf` 0.01 (`X0` 0.14545 µm); V2 and V3 at `h` 0.35 µm; item 2's grid unless stated. In ids, `n` counts cells on the (short) radius; arms are `pa`, `a1`, `a0p1`, `a0p01`.

- *V1 static* (`v1s-<n>-<arm>`): 5.6 µm sphere at `h` 0.7, 0.35, 0.175 µm (8, 16, 32 cells per radius); absorber and `alphaHK` 1, 0.1, 0.01. All V1 rows but the box: monopole at `200 R_c`.
- *V1 held out* (`v1h-<n>-a0p01`): the same sphere at 20 and 40 cells, `alphaHK` 0.01.
- *V1 growing* (`v1g-<n>-<arm>`): 8, 16, 32 cells grown to 1.5 × start radius, grid sized for the end; 0.1 and 0.01, and 1 at 16 cells as a diagnostic.
- *V1 checks* (`v1r-2`, `v1r-4`, `v1c-box20`): the 16-cell absorber with cells split 2×2 and 4×4; a Dirichlet box at `20 R_c`.
- *V2* (`v2o-<n>`, `v2p-<n>`, `v2d-<t/a>-<a>`): absorbers with a monopole at 200 long semi-axes: 4:1 oblate and prolate spheroids, short semi-axis 8, 16, 32; discs at `t/a` 0.1 with `a` 20, 40, 80 (`t/2` 1, 2, 4) and at `t/a` 0.01 with `a` 200.
- *V3 cylinder* (`v3c-<b/a>-<arm>`): `a` 16, `b/a` 2 and 10; absorber and `alphaHK` 1, 0.01. r: core 24, stretched to `b`, Dirichlet there; z: 4 cells, top no-flux.
- *V3 plates* (`v3p-<g>-<arm>`): ice below `z` 4, gap `g` 16 and 160, same arms. z: core 12, stretched to `4 + g`, source plane there; r: 4 cells, side no-flux.

Admitted pairs: monopole at `200 R_c` or more with free space (exact for a centred sphere, else within about `(R_c/R_out)^2 = 2.5e-5`); Dirichlet at `b` with the shell formula at that `b`; source plane at `g` with the plate formula at that `g`. The table refuses any other pairing for a mark, the box's included.

**5. References and totals.** The table recomputes volumes from each row's filled-cell list, so no reference reads the solver's report.

- *Totals.* V1, V2: twice the half-plane uptake, as capacitance `total / (4 pi D c_sat sigma_inf)`. V3: half-plane uptake over `Z_out` (cylinder, per length) or `pi R_out^2` (plates, per area).
- *Sphere.* The sphere of the filled volume via `sphericalAnalytic`, `farRadiusM` infinite; an absorber's capacitance is its radius.
- *Representation and transport.* Against a volume-equivalent body the error nets two opposite terms: in a scratch boundary-element calculation the 16-cell staircase sphere is 0.87% above its volume-equivalent sphere and the grid 0.74% below the staircase; spheroid staircases at 8 and 16 cells are 0.33% to 0.57% high. Each V1 and V2 absorber row therefore also reports the walk on its own staircase; solver over that walk, minus one, is its transport error, shown at 16 cells beside the split rows' extrapolation at their observed order (rerun +0.82%; first-order Richardson +0.85%, corrected 2026-12-01). Discs are exactly representable.
- *Growing.* `t(R) = [(R^2 - R0^2)/2 + (X0/alphaHK)(R - R0)]/(X0 vKin sigma_inf)`, matched by a test to `sphericalAnalytic`'s velocity integrated by RK4 within 1e-10. `R0` is the start volume-equivalent radius; the solver's radius is mass-equivalent (completed volume plus `sum(f V)`), read at `1.5 R0`, interpolated inside the step.
- *Spheroids.* The nominal spheroid scaled to the filled volume (`spheroidCapacitance`).
- *Discs* (exact finite cylinders): `C/a` 0.6894760 at `t/a` 0.1 and 0.6441727 at 0.01, transcribed on 2026-11-30 with the Rule 12 check from Paffuti, arXiv 1801.08202v1, Table 1, p. 14, column `C/a` (`x = L/a` with `L` the full length; Gaussian units, so a sphere's capacitance is its radius) ([record](../../research/1801.08202v1.md)), and matched to 1e-7 by the scratch boundary-element calculation. Before scoring, the free-space walk on each disc, the independent check, must agree within four standard errors (about 0.14% at `t/a` 0.1 and 0.15% at 0.01; capture bias about 1e-4 at `a` 20). A disagreement is diagnosed and recorded first, a walk error fixed and re-run, both reported; unresolved at G4, the discs are unscored and V2 unmet.
- *V3.* Cylinder per length `2 pi D c_sat sigma_inf / (ln(b/a) + X0/(alphaHK a))`; plates per area `D c_sat sigma_inf / (g + X0/alphaHK)`; absorbers drop the kinetic term.

**6. Marks.** Error = solver total / reference - 1, unrounded; bounds inclusive.

- *V1.* The three `alphaHK` static rows at 16 cells: |error| <= 0.02. Growing at 16 cells (0.1, 0.01): |time-to-size error| <= 0.02, the sphere compact (polar and equatorial extents within 5%, no enclosed vapor cell). "16 cells per radius" is the start sphere's nominal radius.
- *V2.* `v2o-16`, `v2p-16` and both one-cell-thick discs, `v2d-0p1-20` and `v2d-0p01-200`: |error| <= 0.02.
- *V3.* All twelve rows: |error| <= 0.01.
- Other rows are reported only. A case is met when every marked row is, every item 8 check passes and every control fails; a row that does not converge or is refused leaves it unmet.
- A miss is recorded with its number and cause; nothing is tuned. An implementation error is fixed and re-run, both runs reported. A method miss is recorded with its first-order coefficient (error times cells per radius at 8, 16, 32 cells), non-transferable beyond the measured configuration (Rule 11): for V1 growing, constant kinetics on a compact sphere. V4 and January measure their own. The transport error carried forward is item 5's, never V1's net error.
- F8 is marked at G4 by these rules. The probe expects V1 growing to miss at 16 cells (+2.49% at 0.1, +3.27% at 0.01); if so, the results page states that V1, hence G4's V1–V3 reading, is unmet and F8 missed, not met with a carried error.
- *If V1 growing misses at 16 cells* (registered now because the probe expects it): the 32-cell growing rows, `v1g-32-a0p1` and `v1g-32-a0p01`, are read against the same mark and compactness rule. If both meet it and every other V1–V3 mark, check and control is met, V1b may proceed with its marks read at 32 cells per radius, and V4 and V5 measure their own grid error as WP4 registers them; otherwise kinetics in this solver waits for the maker. G4's reading and F8 stay as above.

**7. Probe agreement and forecasts.** The probe or reruns already ran every V1 row but the held-out ones, every V2 row and, in one dimension, the cylinder rows; plates are exact by item 2's arithmetic. There the solver must match the scratch value within 0.1 percentage points (plates 1e-6), an implementation check, not a forecast; a larger difference is diagnosed before the table is read, both values reported. The probe's grids keep the ratio 1.1 and overshoot `200 R_c`; re-solved on item 2's grid its values move by at most 0.022 points. Staircase walks at 8 and 16 cells match the boundary-element values within four standard errors.

Forecasts cover only what no scratch run has seen. One hits only when every clause holds on every row it names; otherwise it misses, with the count of clauses inside.

| # | Forecast | Conf. | Basis |
|---|---|---|---|
| F27 | `v1h-20-a0p01` and `v1h-40-a0p01` each within 0.5% | 70% | in-sample at 0.01, 8 to 32 cells: −0.118% to +0.171% |
| F28 | In `v1g-16-a0p1` and `v1g-16-a0p01`, event-averaged uptake over the completed-volume sphere's is 0.99 to 1.01 | 70% | static kinetic rows at 16 cells within 0.16%; probe partial fill 0.30, 0.32 cell |
| F29 | The 46 rows take under one core-hour together, none over ten minutes | 90% | slowest probe row 54 s |

**8. Checks and controls.** Checks are recomputed from public state, and the table refuses to assemble while any registered row, reference or check result is missing (lesson B2, as in WP1b). *Independent* checks bypass item 2's text; the rest use the harness's cell-loop copy of it, which catches coding errors but shares this reading, so they back no transport claim (Rule 9).

1. Volumes sum to `pi R_out^2 Z_out` and face areas match item 2, to 1e-12 relative.
2. The matrix is exactly symmetric with item 2's signs and row sums; no conductance crosses the axis or mirror plane.
3. Item 3's bounds hold, and its one-norm bound is recomputed and reported; reported and recomputed uptake agree to 1e-10 relative. A growing row publishes only its final field, so its earlier solves are read from the row's record.
4. *Independent.* On V1 static and V2 rows a least-squares fit of `-u = q/rho` at centres 20 to 100 `R_c` out gives `4 pi D c_sat q` within 1% of the total (reruns +0.13% to +0.15%).
5. Solves from `u = 0` and `u = -sigma_inf` agree in uptake to 1e-9 relative.
6. *Independent.* On V3 every centre matches the exact profile within `1e-6 sigma_inf` (plates) or `0.005 sigma_inf` (cylinder), absolute. The cylinder rerun's worst is `6.7e-4 sigma_inf`, though 1.5% relative at the first vapor cell (an `O(h/a)` closure effect). A uniform field is never evidence of transport.
7. `1 <= F <= sqrt(2)`, `F = 1` on V3, and the copied window rule reproduces `F`.
8. In growth, completed volume plus `sum(f V)` minus credits equals start volume plus `sum(U dt)/C_ICE` to 1e-12 of the start volume, credits reported; no `f` exceeds one; event times increase. Each growing row reports its mean partial fill and each event's uptake over the completed-volume sphere's (F28).
9. The import-boundary test runs the S6 audit `phase10C0VS6ImportClosure` unchanged on `solver-axi/src/index.ts` and asserts on its result: the closure stays within `solver-axi/src` and `core/src`, and its report lists no external package, builtin module or test-hook name (the audit reports these without throwing); the audit itself throws on `process`, `globalThis`, `require`, `Reflect` and `Function`. Rule 14A: a stray Node or `solver-cpu` import would break "depends only on core", and nothing checks `solver-axi` today.

Each negative control is executed (lesson B1) and must fail, showing its check can (AGENTS.md Rules 6 and 9):

- Planar areas (no `2 pi r`): the 16-cell V1 absorber beyond 2%.
- `F` fixed at one: V1 at 0.01, 16 cells, beyond 2% (probe +18.5%).
- `h/2` dropped from the closure: plates at `g` 16, `alphaHK` 1, beyond 1% (`0.5/15.92` = +3.14%); valid there only (+0.88% at `g` 16 with 0.01, +0.31% at `g` 160 with 1).
- The Dirichlet box at `20 R_c`: beyond 2% against free space (probe +4.97%), and refused for a mark.
- An operator omitting one crystal face of each kink cell fails check 3.

**9. Costs and limits.** Estimate from the scratch prototype, not a measurement and not transferable (Rule 11): the 46 rows under one core-hour, the eleven walks (nine staircases, two discs) under one more. Before the other rows start, each row's time is estimated from the solver's measured cost on the vertical slice, and a row expected to come near an hour is staged first (the one-hour rule, Plan changes 2026-11-30). Rows run one after another; none is expected near an hour, so no resume code; a killed row is re-run. The results page records host, Node version, each row's wall time and the exact commands.

V1b follows once V1–V3 are met, or under item 6's 32-cell reading (decision 0063 item 3; WP4's "Only then V1b"), under its own registration: the same spheres, one core facet law on every crystal face (arm `uniform-facet`; M1 basal, then prism), against the heat-free kinetic-sphere equation with core's transport, `s (1 + (R/X0) alphaHK(facet, T, s)) = sigma_inf`, by bisection. WP2's comparator carries heat and Phase 9's diffusivity, so this replaces the plan's wording (Plan changes). At -15 C, 5.6 µm and `sigma_inf` 0.01, kinetics carry 62% of the basal resistance and 12% of the prism's (`skeptic-core.mts`): the prism arm is nearly diffusion-limited, as its registration must say.

**10. Execution.** Order: V1 static as the vertical slice (grid, operator, solver, two arms, a row, the table); V3; V2 with the walks; V1 growing; V1b. The V1–V3 table is committed by Dec 18, WP4's check date, and G4 reads it on Dec 24.

```text
npx.cmd vitest run solver-axi/test
npx.cmd vitest run runner/test/suite-integrity.test.ts runner/test/evidence-integrity.test.ts runner/test/phase10-c0v-s6-aggregate.test.ts runner/test/phase10-c0v-s6-radial.test.ts runner/test/phase9-mf-mk2-model.test.ts
node verification/axisymmetric/main.ts rows --out out/phase10-axisymmetric/rows [--only <prefix>]
node verification/axisymmetric/main.ts walks --out out/phase10-axisymmetric/references
node verification/axisymmetric/main.ts table --in out/phase10-axisymmetric/rows --references out/phase10-axisymmetric/references --out out/phase10-axisymmetric/table.json
npm.cmd test
```

`rows` and `walks` never overwrite a finished file. Rows, references and table are separate steps, so none supplies both sides of its comparison (Rule 9, as in WP1); the table recomputes every reference, error, mark, forecast and agreement. Exact `npm.cmd test` runs at the stable checkpoint before the results commit (Rule 6); one non-author review follows before G4. The probe folder holds byte for byte, as labelled scratch prototypes, the author's eight scripts and reader 3's three boundary-element scripts (`reader3-*`) with `probe-output.txt` (sha256 `c83b37fa…`; its line 143, a timing line, comes from a command not kept, and its numbers repeat line 142), and the reviews' four with `review-reruns-output.txt` (`9f08cd8b…`). None uses `Math.random` or a Rule 7 name: checked on all seventeen with the lint's matcher, since `lint:rule7` itself skips `.mts` and `.txt`. They are pinned in the protocol commit, which runs `lint:rule7` and evidence integrity.

#### WP4 V1b protocol (registered 2026-12-01, before any V1b code)

V1b runs under item 6's 32-cell reading of the V1–V3 protocol, the agent's reading of decision 0063 item 3's "closed-form transport checks pass before any Libbrecht kinetics run in it"; the maker has not confirmed it. It rests on two readings the maker can hold: the 32-cell reading itself, and the 2026-12-01 amendment of item 3, without which V1 and V2 are unmet and the reading fails ([results](../../evidence/phase10-axisymmetric-v1/README.md)). V1 growing at 16 cells stays unmet, F8 stays a miss and G4's V1–V3 reading is unchanged: V1b is not V1–V3 evidence, and no V1b result alters either. If the maker holds either reading, no V1b row is run or cited, the `uniform-facet` path is removed or left unreachable from `steady.ts` and `growth.ts`, and F34–F36 close as not tested; the agent takes that risk by building before the answer.

A scratch design probe ran every row below except the six held-out ones, and three read-only challengers reran parts of it under this design. Both are committed with this registration in [`evidence/phase10-axisymmetric-v1b/`](../../evidence/phase10-axisymmetric-v1b/) (`probe/`, start with `summary.txt`; `challenge/`); their numbers are probe values, not solver results. Everything here is numerics verification and development evidence. The solver and the reference share the surface balance and core's identity `D c_sat = C_ICE vKin X0`, so agreement tests the solver's discretization of that balance, not the balance, the identity, the M1 law, ice growth or any measurement. No validation claim, no test hook.

**1. Package and repository.**

- A third named arm, `uniform-facet` (`facet` `basal` or `prism`, `set` `M1`), recorded in every result: every crystal face takes core's `alphaHK(facet, T, s, set)` at its own surface value `s`. Kinetics come from `core/src/libbrecht.ts` unchanged (`d18d3086…`). M1 is core's frozen set; its source-currency check is in [`research/phase10-wp2-source-currency.md`](../../research/phase10-wp2-source-currency.md) (arXiv 2306.13087v1 read whole, nothing superseding found as of 2026-11-29; Rule 12), and V1b freezes no new parameter.
- `solver-axi/src`: the closure and its Jacobian coefficient in `kinetics.ts`; an operator built from per-cell crystal conductances in `operator.ts`; a new `newton.ts` with the outer iteration; a second conjugate-gradient entry in `pcg.ts` that stops on the targets of item 3 below (`solvePcg` and its tests unchanged); `steady.ts` and `growth.ts` send `uniform-facet` to the Newton path and every other arm down today's path. The source still imports only `@vcc/core` and its own files.
- Harness `verification/axisymmetric/`: the V1b roster in `cases.ts`, its references in `references.ts`, the harness's own copy of the closure in `checks.ts` (core's `alphaHK`, its own bisection, the solver's order of arithmetic), a V1b table in `table.ts`, and `--set v1b` for `rows` and `table` in `main.ts`. Under it `rows` writes the V1b roster to its own directory, and `table` takes `--regression <dir>` (check 11) and no `--references`, since V1b has no walks. The V1–V3 commands and their flags are unchanged.
- Tests in `solver-axi/test/`: a new `newton.test.ts`; two controls added to `negative-controls.test.ts` (item 8); harness tests, among them that with `alphaHK` held constant the V1b static reference equals the harness's `sphericalAnalytic`-based capacitance and the V1b growth quadrature equals item 5's closed form, each within 1e-12. The one root change is `runner/test/suite-integrity.test.ts`'s `solver-axi` floor, 7 to 8.
- Nothing else in the repository changes. The existing arms keep their bytes (check 11).
- Rows go to the ignored `out/phase10-axisymmetric-v1b/`; table, row records, logs, receipt, review and results page to `evidence/phase10-axisymmetric-v1b/`, pinned in `evidence/MANIFEST.json`. The fields stay in `out/` with their digests in the row records.

**2. Discretization.** Item 2 unchanged except the crystal faces under `uniform-facet`. A boundary cell `P` with value `sigma_P` has surface value `s_P` solving

`(sigma_P - s)/(h/2) = alphaHK(facet, T, s) s / (F X0)`

on `[0, sigma_P]`: continuity of the diffusive flux over the half cell and the kinetic flux per exposed face area, `C_ICE vKin alphaHK s / F`, using `D c_sat = C_ICE vKin X0`. The left side falls and the right side rises in `s`, so bisection finds the root, to adjacent doubles, keeping the end with the smaller residual. Every crystal face of `P` shares `s_P` (same `sigma_P`, `h/2` and `F`) and has `G = D A / (h/2 + F X0 / alphaHK(facet, T, s_P))`; uptake is `c_sat G sigma_P`, as in item 2. With `sigma_P <= 0`, `s_P = 0` and the face carries nothing. For a constant coefficient this is item 2's closure bit for bit (probe: 0 differing operator entries at 8, 16 and 32 cells).

**3. Solver.** Newton on `u` with the closure eliminated. Per boundary cell, `Q_P(u) = (u_P + sigma_inf) sum_f G_f(s_P)` and `J_P = sum_f D A / (h/2 + F X0 / phi'(s_P))`, with `phi'(s) = alphaHK(s) (1 + sigma0/s)` the derivative of `s alphaHK(s)`, `sigma0` the facet's M1 value at T, and `J_P = 0` wherever `alphaHK(facet, T, s_P) = 0` (including `sigma_P <= 0`).

- *Outer test.* At the current field, rebuild the operator `A_G`, `b_G` from the closure. Converged when `||D_G^-1 (b_G - A_G u)||_2 <= 1e-11 ||D_G^-1 b_G||_2`, `D_G` the diagonal of `A_G`, and `|inflow - uptake| <= 1e-9 uptake`. That residual is the nonlinear residual itself.
- *Newton step.* Solve `(T + diag J) u_new = J u - Q(u)` on boundary cells (the rest of the right side as in `b_G`), `T` the transport and outer part of `A_G`, by IC(0) conjugate gradients from `u`. Stop when `||D_G^-1 (b_J - A_J x)||_2 <= max(1e-12, 1e-3 m) ||D_G^-1 b_G||_2` and `|sum(b_J - A_J x)| <= max(1e-9, 1e-3 bal) U`, where `m` and `bal` are the current outer measure and balance and `U` the uptake at `u` in the matrix's units (the second is the linearized balance). Both are recomputed from the matrix, and as `solvePcg` does the solve restarts from the recomputed residual when the recurrence meets the targets and the recomputed test does not. At `x = u` the two quantities are the outer residual's own, so the solve returns at once only when `m <= 1e-12` and `bal <= 1e-9`, where the outer test already holds; without the balance clause an iterate with `m <= 1e-12` and `bal` above 1e-9 would repeat itself. The relative terms keep early steps from demanding the final balance.
- *Full steps, no damping.* `s alphaHK(s)` is convex for M1's `exp(-sigma0/s)`, so each `Q_P` is nondecreasing and convex in `sigma_P` and `T u + Q(u)` is a convex M-function; undamped Newton then converges from any start, from above after the first step (Ortega and Rheinboldt 1970, §13.3, for exact steps). No probe or challenger run needed damping.
- *Failures.* An inner solve at 20,000 iterations ends in `pcg-iteration-limit`; 50 Newton steps without the outer test, in `newton-step-limit`. A `uniform-facet` solve whose vapor region has a cell or pocket with no path to an outer face is refused as `enclosed-vapor` before it starts, because there `J` and `G` vanish as the vapor depletes and the matrix turns singular. Tolerances never change.
- *Starts.* Static rows from `u = 0` and, for check 5, from the converged field of the constant arm at `alphaHK(facet, T, sigma_inf)` on the same body, which lies below the solution with coefficients that are not negligible. From `u = -sigma_inf` every coefficient is zero and Newton's first step returns exactly to `u = 0`. From the perfect-absorber field the basal coefficients are 9e-153 to 3e-16 at 8 to 32 cells, and the first step lands within 2e-4 `sigma_inf` of `u = 0` (prism at 32 cells: 4.3e-3), so it repeats that start. A growing row solves its first event from `u = 0` and every later one warm from the previous event's field.
- *Reported.* Newton steps, inner iterations and restarts, the final outer measure and balance, uptake, and `||b_G - A_G u||_1` over the uptake. That ratio bounds the uptake's relative error from the exact discrete solution, up to the rounding of its float64 evaluation: the residual is `-J-bar (u - u*)` with `J-bar = T + diag j`, `j` the per-cell secant slopes of `Q`, a symmetric nonsingular M-matrix; the uptake error is `-w^T` times the residual with `w = J-bar^-1 j = 1 - J-bar^-1 g_out`, `g_out` the outer conductances, so `0 <= w <= 1`.
- *Growth* is item 3's event stepping unchanged, with each event's field from this solver.

**4. Roster.** -15 C, 101325 Pa, `sigma_inf` 0.01, the 5.6 µm sphere of V1, M1, monopole at `200 R_c`, item 2's grid (sized for the end radius in growth). Facets `basal` and `prism`.

- *Static* (`v1bs-<n>-<facet>`): 8, 16 and 32 cells per radius.
- *Held out, static* (`v1bhs-<n>-<facet>`): 24 and 48 cells.
- *Growing* (`v1bg-<n>-<facet>`): 8, 16 and 32 cells, to 1.5 times the start radius.
- *Held out, growing* (`v1bhg-24-<facet>`): 24 cells.
- *Controls* (`v1bc-sinf-32-<facet>`): the 32-cell static sphere with the constant arm at `alphaHK(facet, T, sigma_inf)`, read against the V1b reference.

Twenty rows. Admitted pairing as item 4: the monopole at `200 R_c` with free space, exact for a centred sphere.

**5. References.**

- *Static.* The sphere of the filled volume, `R_eq`; `s*` solves `s (1 + (R_eq/X0) alphaHK(facet, T, s)) = sigma_inf` by bisection on `[0, sigma_inf]` to adjacent doubles; the total in item 5's capacitance unit is `R_eq (sigma_inf - s*) / sigma_inf`. For a constant coefficient this equals `R/(1 + X0/(alphaHK R))`, which the harness's `sphereFreeSpaceCapacitance` gets from `sphericalAnalytic`'s velocity.
- *Growing.* `t(1.5 R0) = integral from R0 to 1.5 R0 of dR / v(R)`, `v = vKin alphaHK(s(R)) s(R)` with `s(R)` from the same equation, by 64-point Gauss–Legendre in `R`; a second quadrature by substitution in `s` must agree within 1e-12 (check 10). `R0` and the solver's mass-equivalent radius as item 5.

**6. Marks.** Error = solver total / reference - 1, unrounded; bounds inclusive.

- `v1bs-32-basal`, `v1bs-32-prism`, `v1bg-32-basal`, `v1bg-32-prism`: |error| <= 0.02, the growing spheres compact by item 6's rule. Other rows are reported only.
- V1b is met when the four marked rows are, every check passes on every row and every control fails; a row that does not converge or is refused leaves it unmet. A miss is recorded with its number and cause; nothing is tuned. An implementation error is fixed and re-run, both runs reported.
- The probe already reads the four marked rows inside 2% (static -0.0423% and -0.0519%, growing +1.2549% and +0.9273%), so the marks check the committed solver against the probe's expectation; they are not a new measurement.
- At -15 C, 5.6 µm and `sigma_inf` 0.01 kinetics carry 62% of the basal resistance and 12% of the prism's (probe kinetic share 0.616 and 0.117 at 32 cells). The prism arm is nearly diffusion-limited: its marks see an error in the kinetic resistance only above about 17% of it, its `sigma_inf` control (+9.769%) and its closure control (item 8) are its sensitivity witnesses, and the basal arm carries the weight of the kinetic coupling.

**7. Probe agreement and forecasts.** The probe ran every row but the six held-out ones. There the solver must match it within 0.1 percentage points, an implementation check; a larger difference is diagnosed before the table is read, both values reported. Forecasts cover only the held-out rows. One hits only when every clause holds on every row it names, counting a row only when every solve it reports converged; otherwise it misses, with the count of clauses inside.

| # | Forecast | Conf. | Basis |
|---|---|---|---|
| F34 | `v1bhs-24` and `v1bhs-48`, both facets, each within 0.25% | 85% | probe static rows at 8 to 40 cells: -0.0148% to -0.1960% |
| F35 | `v1bhg-24-basal` +1.55% to +1.85% and `v1bhg-24-prism` +1.10% to +1.40% | 70% | probe error times cells per radius 0.416, 0.410, 0.402 (basal) and 0.321, 0.310, 0.297 (prism) at 8, 16, 32 |
| F36 | Every Newton solve of the six held-out rows (both starts of `v1bhs-24` and `v1bhs-48`, every event of `v1bhg-24`; both facets) meets the outer test within 10 Newton steps | 85% | challenger reruns under this design without the inner balance clause, on the probed rows: at most 6 steps from `u = 0`, 7 from the constant-arm start, 6 per growth event |

**8. Checks and controls.** Recomputed from public state; the V1b table refuses to assemble while any registered row or check result is missing. Checks keep item 8's numbers; check 6 is V3's and does not apply.

1. Volumes and face areas as item 8.
2. The operator at the converged field is symmetric with item 2's signs; row sums equal the crystal plus outer conductances.
3. The outer test holds, recomputed with the harness's copy (its closure from core's `alphaHK` and its own bisection, in the solver's order of arithmetic as item 8's copy keeps it, so that a measure near 1e-11 reads what the solver read); reported and recomputed uptake agree to 1e-10 relative; the one-norm bound is recomputed and reported. A growing row's earlier solves are read from its record.
4. *Independent.* On static rows the far-field fit of item 8, within 1%.
5. The two starts agree in uptake to 1e-9 relative.
7. Area factor as item 8.
8. The growth ledger as item 8.
9. The import-boundary test, unchanged.
10. The two growth-time quadratures agree within 1e-12 relative, and the reference `s*` changes sign of its equation's residual across adjacent doubles.
11. After the V1b code, `rows` without `--set` writes the 46 V1–V3 rows to `out/phase10-axisymmetric-v1b/v1v3-regression`; the V1b table reads that directory and refuses to assemble unless all 46 are present and each `field.sha256` equals the one in `evidence/phase10-axisymmetric-v1/rows/`.

Controls, each executed (lesson B1; AGENTS.md Rules 6 and 9), with Rule 14A's case:

- The two `v1bc-sinf-32` rows must fail beyond 2% against the V1b reference (probe +95.856% basal, +9.769% prism). They show the mark sees a closure that reads the far-field value instead of the surface value, which V1's constant-coefficient controls cannot; one row each.
- The area factor fixed at one under `uniform-facet` basal at 32 cells, by module replacement in `negative-controls.test.ts`, must fail beyond 2% (probe +5.602%): the area factor dropped from the nonlinear closure; one test.
- A closure that reads `alphaHK` at the cell value `sigma_P` in place of `s_P`, by module replacement of `kinetics.ts` in `negative-controls.test.ts`, at 32 cells and both facets, must fail check 3 though its error is inside the mark (challenger: +0.719% and +0.671%; check 3's recomputed outer measure 1.88e-2 and 1.55e-2 against 1e-11). Check 3 compares the new closure's residual with an independent copy, and this control shows it can catch an error the mark misses; one test. *(Corrected 2026-12-01 after the V1b build's conformance check: check 2, which compares every operator entry with the copy's, sees the closure too, so this control fails checks 2 and 3, and the area-factor control fails 2, 3 and 7. The requirement is unchanged.)*

**9. Costs.** Probe, not transferable (Rule 11): static rows 0.02 to 0.16 s; growing rows at 32 cells 98 to 122 s, four to twelve probe processes running at once at their start (the 98 and 111 s figures are the reruns under this outer tolerance, with two). Run one after another, the twenty rows are expected to take about six minutes, none near the one-hour rule, so no resume code. The results page records host, Node version, actual concurrency, each row's wall time and the exact commands.

**10. Execution.** The probe and challenge directories are committed and pinned with this registration, before any V1b code. Order: the closure, Newton and their tests; check 11; static rows; growing rows; the table; the results page; one non-author review; exact `npm.cmd test`. The V1b table is committed by Dec 18, WP4's check date.

```text
npx.cmd vitest run solver-axi/test
node verification/axisymmetric/main.ts rows --out out/phase10-axisymmetric-v1b/v1v3-regression
node verification/axisymmetric/main.ts rows --set v1b --out out/phase10-axisymmetric-v1b/rows
node verification/axisymmetric/main.ts table --set v1b --in out/phase10-axisymmetric-v1b/rows --regression out/phase10-axisymmetric-v1b/v1v3-regression --out out/phase10-axisymmetric-v1b/table.json
npm.cmd test
```

#### WP4 V4 protocol (registered 2026-12-01, before any V4 code)

V4 asks whether the design note's rule for stepped surfaces converges as the cells shrink, on a growing column. The governing text, verbatim, comes from three places. WP4's step: "V4 faceted column at -5 C with M1 at cells of 0.4, 0.2, 0.1 and 0.05 µm. Check: length, radius and hollow depth at a fixed time; converged if the two finest differ by under 5%." G4's row: "V4 converged means the two finest grids differ by under 5%. Not converged: January narrows as WP4 states." WP4's list: "If V4 does not converge with cells below the kinetic length, record it as a finding about facet-and-step lattice rules. January then holds WP2's note, WP8 and one question: which rule for stepped surfaces converges, tried first in two dimensions." As with V1b, kinetics in this solver rest on two readings of the V1–V3 protocol, item 6's 32-cell reading and the item 3 amendment, both kept by the maker on 2026-12-01 (Plan changes). F9, "Hollow depth converges only at cells of 0.1 µm or smaller" (60%), is marked by item 6.

A scratch design probe built the rule on the solver and ran it on every grid, a probe extension ran the two comparison arms, and three challengers reran parts of both. All are committed with this registration in [`evidence/phase10-axisymmetric-v4/`](../../evidence/phase10-axisymmetric-v4/): `probe/` (start with `summary.txt`), `probe/ext/`, `challenge/` (with the author's brief and the code map; its README gives each step's model) and `drafter/`. Their numbers are scratch values, not solver results. On the rule as built, radius converges and volume converges slowly, but hollow depth and the growth in length do not. At 8 s, hollow depth's three pairs differ by 26.07%, 25.00% and 19.53% (`probe/table.log`); the last pair uses frozen-field batching, four completions per field solve. The probe associates this with the rim top, the only facet-law part of the basal end once a hollow opens: at 4 s the rim top's outer cell samples a surface value that rises from 0.127% to 0.165% from 0.4 to 0.05 µm (`probe/summary.txt`, section 4). A challenger held the probe's 0.4 µm crystal at 4 s fixed and only split its cells. The same cell then reads 0.1268%, 0.1424%, 0.1576% and 0.1708% at cells of 0.4, 0.2, 0.1 and 0.05 µm, while the crystal's total uptake moves by 0.63% (`challenge/numerics/refine-shape.log`). The rise therefore matches the design note's first failure mode, a corner cell that samples a field still changing with the grid, and needs no sharpening of the rim, though the rim top does stay a few cells wide on every grid. The extension's `uniform-facet` arm, with one M1 basal law and the window `F` on every face, grows a hollow whose pairs shrink (7.18%, then 4.60% at 8 s), and its constant arm converges in length and radius (`probe/ext/table.log`); the first differs from the rule in three ways, not one (item 4). V4 is therefore expected to read not converged, and this protocol says so before any V4 code. Everything here is numerics and development evidence about one lattice rule on one case: no physical claim, no validation claim, no test hook.

**1. Package and repository.**

- **Arm.** A fourth named arm, `top-terrace` (`set` `M1`), is recorded in every result. Item 2's classification gives each boundary cell core's `alphaHK(facet, T, s, M1)` on a top terrace and coefficient one elsewhere. Kinetics come from `core/src/libbrecht.ts` unchanged (`d18d3086…`). M1's source-currency check is V1b's (item 1), and V4 freezes no new parameter. The rule is the design note's reading of the 2015 paper in its saturated limit. Before this registration was committed, one bounded search of Libbrecht's later cellular-automaton and surface-diffusion output and a read of the cylindrical cellular-automaton section of his 2021 monograph were recorded in [the 2015 paper's record](../../research/1509.08543v1.md#later-work-checked-2026-12-01-rule-12) (Rule 12; the lessons table's row "WP2 and WP4 source use"). Nothing found supersedes the rule. The monograph restates it as the fast-surface-diffusion approximation and leaves its convergence untested. Later papers change its inputs (a finite reach, facet laws that depend on facet width), which the design note lists as not covered. V4 tests this plan's rule; the monograph's untried facet-vicinal rule goes to January's question.
- **`solver-axi/src`.** A new `terrace.ts` holds the classes, runs, top flags, the law per cell and `F = 1` on top terraces. The per-cell closure goes in `kinetics.ts`, and a sibling Newton entry built from V1b's pieces goes in `newton.ts`, so `solveNewton` keeps its bytes. `growth.ts` gains the reclassification after each completion and a sibling export that grows to an end time with readouts; it shares `growCrystal`'s stepping, and `growCrystal`'s signature and results stay unchanged. Exports go in `index.ts`. `assembleOperator` refuses the new arm, as it refuses `uniform-facet`. The source still imports only `@vcc/core` and its own files.
- **Harness `verification/axisymmetric/`.** The V4 roster and its -5 C producer go in `cases.ts` and `table.ts`; `AXI_CASES` and `V1B_CASES` are unchanged. Item 5's measures go in a new `measures.ts`, item 8's copies in `checks.ts` and a V4 table in `table.ts`. `main.ts` gains `--set v4` for `rows` and `table`. Under it, `rows --only` takes a comma-separated list of prefixes, and `table` reads the row directories below `--in` (item 10) and takes `--regression` and `--regression-v1b` (check 11). `references.ts` refuses the new arm by name in its two arm switches, which the typecheck needs. The V1–V3 and V1b commands and outputs are unchanged.
- **Field file, events file and row record.** Each row writes two files to `out/`. The field file holds the states at 4 s and 8 s and, for `top-terrace`, the start body's two converged fields (check 5); on `v4t` rows it also holds item 5's two fixed-shape solves. A state holds the filled cells, the fills, the field, the operator and, under `top-terrace`, every boundary cell's class and law; a fixed-shape solve holds its filled cells, field, classes and laws. The events file holds, for every solve, its report (convergence, Newton steps, inner iterations and restarts, outer measure, balance, uptake), the completions, the measures, the top-terrace runs (kind, line, first and last cell, end kinds) and the rim top's outer cell with its surface value from the solver's closure, coded as numbers. The committed row record holds both files' sha256 and bytes, the counts and solver maxima, the readout measures and item 5's readings, and a run block: the command, Node version, host, start and end times, peak resident memory, the commit (`git rev-parse HEAD`) and whether the tree was clean. The per-solve arrays are a full event collection under decision 0061, about 12 MB for the thirteen rows at V1b's 840 bytes per event, against 3.3 MB for all twenty V1b row records, so they stay out of Git with the fields.
- **Tests.** A new `solver-axi/test/terrace.test.ts` covers hand-built shapes: a cylinder, a hollowed column with a rim, a one-cell spike, a staircase, kink and concave cells, axis and mirror-plane ends, and a down-step. Growth tests check that an end-time run's events before the cut equal a radius-rule run's and that the 4 s readout equals a run ended at 4 s, both bit for bit, and that the ledger closes with the cut. Item 8's three controls go in `negative-controls.test.ts`. Harness tests check, on constructed records, the verdict (among them a pair of exactly 5%, one of 4.999% and one whose 0.05 µm value lies below its 0.1 µm value), F9's marking, the observed order's undefined cases (item 5), check 13 and the table's refusals (item 10). The one root change is the `solver-axi` floor in `runner/test/suite-integrity.test.ts`, from 8 to 9. Nothing else in the repository changes, and the existing arms keep their bytes (check 11).
- **Outputs.** Rows go to the ignored `out/phase10-axisymmetric-v4/`. The table, row records, logs, receipt, review and results page go to `evidence/phase10-axisymmetric-v4/`, pinned in `evidence/MANIFEST.json`. The field and events files stay in `out/`, with their digests in the row records. Their NAS fate is settled at worktree closeout, with the V1 and V1b fields (Rule 15; decision 0061).

**2. Discretization.** V1–V3 item 2 and V1b item 2 are unchanged except for the core, the area factor on top terraces and the crystal faces under `top-terrace`.

- *Grid.* The uniform core is fixed at 6.4 µm in r and 10.4 µm in z, in place of item 2's `max(4, ceil(R_c/2h))` cells. Item 2's stretch follows, at ratio 1.1 lowered to land, to 1,200 µm in r and z, with the monopole on both outer faces. The core has 16 × 26 cells at 0.4 µm and 128 × 208 at 0.05 µm. `n` is 6,375, 11,781, 24,564 and 60,401 (`probe/table.log`). `v4d-0p1` has a core of 8.0 × 12.0 µm (80 × 120 cells) and extends to 2,400 µm, with `n` 32,361.
- *Far field.* `L` is at most about 7 µm at 8 s, so the monopole's error is about `(L/R_out)^2 = (7/1200)^2 = 3.4e-5`, the order V1–V3 item 4 admits as free space (`2.5e-5` there). This protocol reads the design note's "at least 200 crystal radii" on the equatorial radius, about 3 µm at 8 s (`R0` 2.95 to 3.02 µm, `probe/table.log`). On that reading 1,200 µm is about 400 radii, but only 171 half-lengths of 7 µm. V4 compares grids and arms under this one far field, and `v4d-0p1` measures the effect of doubling it (`(7/2400)^2 = 8.5e-6`), reported beside the verdict (item 6).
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
- *Probe record.* The probe met these limits on all 5,355 Newton solves of its runs at 0.1 and 0.05 µm, exact and batched, in at most 6 steps each. The largest outer measure was `9.944e-12` and the largest balance `9.982e-10`; on its exact runs they were `9.931e-12` and `9.912e-10` (`drafter/probe-facts.log`). The outer measure's values just under its limit are where Newton stops under the inner forcing, not a float64 floor. The balance also carries a float64 offset between its two forms, up to 1.8e-10 at 0.05 µm (next bullet).
- *Contingency, registered now.* A named failure in any row stops the V4 reading. The failure is diagnosed and recorded, nothing is rerun before a dated plan entry, and tolerances never change silently. One failure is foreseen. The outer test computes the balance from the flux totals, `|inflow - uptake|/uptake`, and the inner solve tests the plain sum `|sum(b_J - A_J x)|/U`. The two are equal in exact arithmetic, but in float64 they differ by up to 2.0e-11 at 0.2 µm, 2.7e-11 at 0.1 µm and 1.8e-10 at 0.05 µm, growing with the grid (`challenge/numerics/diag-*.log`). An iterate with `m <= 1e-12`, a sum balance at most 1e-9 and a flux balance above 1e-9 meets both inner targets at once, so every later Newton step repeats it and the solve ends in `newton-step-limit`. A challenger met this on the start body at 0.0125 µm under a variant closure (`challenge/numerics/balance-gap-TTwF-0p0125.log`). On `v4t` at 0.2 and 0.1 µm to 8 s and at 0.05 µm to 1.5 s, and on `v4u` at 0.1 µm to 8 s, no inner solve returned at once and no iterate was in that state; the largest sum balance at an inner exit on its floor was 1.9e-10 of `U` at 0.05 µm, where a stall needs a gap of about 8e-10 (`challenge/numerics/diag-*.log`). V1b's targets are therefore kept, and this residual risk is accepted. Its signature is a `newton-step-limit` whose last steps take zero inner iterations, with `m <= 1e-12`, a sum balance at most 1e-9 and a flux balance above it. If a `top-terrace` row fails with that signature, the dated entry applies the remedy registered here: in the sibling Newton entry only (item 1), the inner sum target becomes `max(0.5e-9, 1e-3 bal) U`, with the outer test and every limit unchanged; the row is rerun, and the results page names it. A `uniform-facet` row with that signature (its path is V1b's and keeps its bytes, check 11) and any other failure return to the author.
- *Starts.* Each row's first solve starts from `u = 0`, and every later event starts warm from the previous event's field. For check 5, a `top-terrace` row also solves its start body from the converged field of the constant arm at coefficient one. That field lies below the solution when every top-terrace cell has `alphaHK(s*) F <= 1` at the solution, with `s*` its surface value there and `F` its window factor. The coefficient-one conductance `D A / (h/2 + F X0)` is then at least the top-terrace one, `D A / (h/2 + X0/alphaHK(s*))`; every other boundary cell has the same conductance in both; and, with every cell value positive, the comparison of the two linear M-matrix systems, the second frozen at the solution's conductances, gives the order. Since `F <= sqrt(2)`, `alphaHK(s*) <= 1/sqrt(2)` suffices: a surface value under 0.285% for the basal law and 1.20% for the prism law (`sigma0` 0.0987% and 0.4155% at -5 C, `probe/constants.log`; `s* < sigma0/ln(sqrt(2))`). On the start body the largest basal surface value is 0.1349% to 0.1823% from 0.4 to 0.05 µm, `alphaHK(s*) F` is at most 0.645 to 0.781 on its top-terrace cells, the coefficient-one field lies below the solution on every vapor cell, and the two starts agree in uptake to 5.0e-12 or better (`challenge/numerics/start-check5.log`).
- *Existing arms.* `uniform-facet` and `constant` rows take their existing paths unchanged: V1b's Newton, and item 3's `solvePcg`.
- *Growth.* V1b's event stepping is unchanged (complete every `f >= 1 - 1e-12` with a rounding credit, reclassify, rebuild faces and `F`, re-solve warm), with two additions. *End time:* the step whose earliest completion would reach or pass `t_end = 8 s` (`earliest >= t_end - time`, the probe's test) is cut at `t_end`. Every boundary cell's fill advances by its rate over the remaining time, in the step's own arithmetic, no cell completes, and the cut's supply enters the ledger; a fill that rounding would take above one is held at one and counted (none expected). *Readout at 4 s:* in the step for which the same test would cut at 4 s, the fills are advanced to 4 s on a copy with no completion, and the field and operator are the last solve's. The trajectory does not change, so the 8 s run equals an uninterrupted one and the 4 s state equals a run ended at 4 s; done this way, the extension reproduced the probe's separate 4 s and 8 s runs exactly at 0.4 and 0.2 µm (`probe/ext/table.log`, lines 23 to 26). Both states are published, with the field file's digest in the row record (item 1).

**4. Roster.** -5 C, 101325 Pa, `sigma_inf` 0.01, `X0` 0.1427 µm (`probe/constants.log`), and M1 from core. Item 2's start and grids, at `h` 0.4, 0.2, 0.1 and 0.05 µm (ids `0p4`, `0p2`, `0p1`, `0p05`). Every row grows to 8 s, with a readout at 4 s.

- *Verdict arm* (`v4t-<h>`): `top-terrace`.
- *Diagnostic* (`v4u-<h>`): `uniform-facet` basal, V1b's arm unchanged: one M1 basal law on every crystal face and the window `F` everywhere. It differs from the rule in three ways: it has no top-terrace test, it keeps the window `F` where the rule sets `F = 1` on top terraces, and it puts the basal law on prism faces, where the rule puts the prism law. So it cannot isolate the top-terrace test, which the design note names as the first suspect. On the start cylinder, where every run is a top terrace and the test does nothing, the end-face corner's surface value moves between 0.1 and 0.05 µm by 7.8% under the rule, 5.3% under the rule's laws with the window `F`, 4.2% under the basal law on every face with `F = 1`, and 1.9% under this arm's closure (`challenge/numerics/start-corner-isolate.log`): `F = 1` and the prism law each slow it on their own. A `v4u` pass therefore shows that this combination converges on this case, not that the top-terrace test causes `v4t`'s non-convergence.
- *Control* (`v4k-<h>`): `constant` at `alphaHK` 0.1, V1's arm unchanged. It is the mark's positive control on this geometry and stepping, read on length and radius and on their growth (item 6).
- *Domain* (`v4d-0p1`): `top-terrace` at 0.1 µm with a core of 8.0 × 12.0 µm and an outer extent of 2,400 µm, read against `v4t-0p1`. Rule 14A: the domain could move the rim by accident; check 13 places the crystal in the core but does not measure that effect; and the row costs about three minutes.

Thirteen rows. Both finest grids lie below the kinetic length, so a not-converged reading meets the WP4 list's condition.

**5. Measures and readings.** On each published state the harness computes the probe's measures from the filled cells and fills (`probe/summary.txt`, section 1, verbatim):

- "`H_i` is the top edge of the highest filled cell in column i, plus h times the fill of the cell above it."
- "Half-length `L` = max over i of `H_i` (the rim, once a hollow exists)."
- "Hollow depth `D = L - H_0`, where `H_0` is the axis column."
- "`R0` is the outer edge of row 0 (the mirror plane) plus h times the fill of the cell beyond it." `Rmax` is the largest such radius over the rows (`probe/v4lib.mts`, `measureShape`).
- "`V` is the volume of both halves, completed plus partial."

Columns are read outward from the axis and rows upward from the mirror plane, inside the core, each up to the first without ice.

For the finding the harness also records these readings, each from its own classification (check 12). None decides the verdict.

- *Runs.* Every solve's top-terrace runs, and the law switches between consecutive solves, facet law to one and back.
- *Rim top.* At each solve, the basal-up top-terrace run in the highest row (ties to the larger r). Its width in cells is time-weighted over 4 to 8 s, each solve's classification counting until the next solve and the last until 8 s; time without a rim top is reported, not counted. On the start body the rim top is the end face, and its outer cell is the end-face corner.
- *Rim top's outer cell* (its largest r). Its surface value at every solve, from the solver's closure, with its time-weighted mean, minimum and maximum over 4 to 8 s, beside the 4 s and 8 s snapshots, which the harness recomputes with its own closure. A snapshot catches the rim at one point of its layer cycle: on the probe's rows the 8 s value is 0.1205%, 0.1111% and 0.1458% at 0.4, 0.2 and 0.1 µm, while the 4 to 8 s means are 0.1157%, 0.1263% and 0.1375% (`challenge/numerics/rim-analysis.log`). No trend is read from a snapshot.
- *Fixed shape.* After its 8 s state, each `v4t` row solves its 4 s crystal once more with the rule on cells split 2 × 2 and 4 × 4 (item 2's grid at `h/2` and `h/4`; each filled cell becomes 4 or 16 filled cells, and fills play no part in a solve). The harness reports the rim top's outer cell's surface value at the three cell sizes, beside the start body's end-face corner on the four grids from check 5's solve from `u = 0`. This separates the corner sample's dependence on the cell from the crystal's; a challenger found the same rise on the probe's fixed crystals as on its grown ones (`challenge/numerics/refine-shape.log`). A converged fixed-shape solve is checked like a state (checks 3 and 12). One that ends in a named failure is reported with it; it is not a row and does not stop the V4 reading.
- *One-cell features.* At 4 s and 8 s, the one-cell rim and plate cells as the probe counts them, which the design note reads as its sixth failure mode, not as growth.

The `v4u` and `v4k` states are classified the same way for these readings; their laws do not use it. A pair is `(x_fine - x_coarse)/x_fine` and an increment `x_fine - x_coarse`. The observed order over three grids is `log2` of the ratio of successive increments; when an increment is zero or the two differ in sign, it is not computed and the increments are reported instead. Growth-relative pairs use `L - 4 µm` and `R0 - 2 µm` in place of `L` and `R0`. All are unrounded.

**6. Verdict.**

- *Precondition.* `D` at 8 s is positive on `v4t-0p1` and `v4t-0p05`, as on every probe row; otherwise the verdict is not read.
- *Converged.* V4 is converged when, for `top-terrace` at 8 s, each of `L`, `R0` and `D` differs between 0.1 and 0.05 µm by under 5% of its 0.05 µm value: `|x(0.05) - x(0.1)| < 0.05 x(0.05)`.
- *Not converged.* Otherwise G4's V4 reading is "not converged". The finding about facet-and-step lattice rules is recorded for this case, at the registered grids (`h/X0` 0.70 and 0.35), with item 5's readings. Those readings measure an association with the design note's first failure mode, a corner cell that samples a field still changing with the grid. They demonstrate no mechanism (Rule 13), and they do not isolate the top-terrace test (item 4). V4 cannot tell slow convergence from none: on the start body the corner sample's pairs still fall, 7.8%, 5.7% and 3.9% from 0.1 to 0.0125 µm, while the end-face centre has converged (0.0978% at 0.1 and 0.05 µm; `challenge/numerics/start-corner.log`, `start-corner-fine.log`). January narrows as the WP4 list states.
- *Unread.* The verdict is not read while any row has a named failure, a refusal or a failed check (item 3's contingency), or when the precondition fails.
- *Control.* If any of `v4k`'s `L`, `R0`, `L - 4 µm` and `R0 - 2 µm` differs by 5% or more between 0.1 and 0.05 µm at 8 s, the results page says that the V4 verdict cannot be laid on the facet rule. `L` and `R0` include the identical start, so alone they would trip only at growth differences of 21.7% and 15.5% (`5% × 5.196/1.196` and `5% × 2.9486/0.9486`, at 0.1 µm), larger than `v4t`'s own growth pairs (12.10% to 14.08%; `drafter/derived.log`); the growth-relative clauses let the control fail. It covers length and radius growth under smooth kinetics on this geometry and stepping, not hollow depth: the constant arm grows a shallow dish, and `v4u` is the only other arm with a hollow.
- *G4's reading, in every branch.* G4's V4 reading is "converged" or "not converged" by the bullets above when the verdict is read, and "not read" otherwise. January narrows as the WP4 list states only on a read "not converged" with a passing control, and a read "converged" with a passing control leaves January as planned. When the verdict is not read, or the control fails, January's plan is held for the maker, and nothing reruns before a dated plan entry.
- *Scope.* The verdict reads grid agreement of this solver's rule on one case, at one temperature and one far field. It is not an error against a reference, and no V1–V3 or V1b mark transfers to V4's grids of 5 to 40 cells across the start radius (V1 growing is unmet at 16 cells; Rule 11). Decision 0063 says a non-convergence at G4 also bears on the 3D oracle, as a finding about facet-and-step lattice rules; V4 measures no oracle rule, and no V4 number transfers to the oracle except through the matched cross-check (V5). The registered far field is 171 half-lengths, below 200, so `v4d-0p1`'s effect on `L`, `R0` and `D` is reported beside the verdict.
- *Reported, not deciding:* every pair at 4 s and 8 s for every arm; the increments and observed orders over the three finest grids; the growth-relative pairs, because `L` includes the identical 4 µm start (in the probe `L`'s finest pair at 4 s is 2.90%, that of `L - 4 µm` 10.37%; `probe/table.log`, `drafter/derived.log`); `V`, `Rmax` and item 5's readings; `v4u` by the verdict's rule, as a diagnostic; `v4d-0p1` against `v4t-0p1`, measure by measure; and `v4k`'s `D`, not read: a shallow dish of 0.07 to 2.08 cells whose pairs differ by 22% to 71% (`probe/ext/table.log`). The fixed time of 8 s was chosen after the probe, which reads not converged at both times (`D`'s finest pair 18.48% at 4 s, exact, and 19.53% at 8 s, frozen-field); a disagreement between the 4 s and 8 s readings is reported.
- *F9.* F9 is a hit when `top-terrace`'s `D` at 8 s differs by under 5% between 0.1 and 0.05 µm, and by 5% or more between 0.2 and 0.1 µm; otherwise it is a miss. The rule follows the forecast's words. It is fixed after the probe, which expects a miss (25.00% and 19.53%).
- *No tuning.* Nothing is tuned. An implementation error is fixed and rerun, and both runs are reported; the superseded run is kept outside the table's input (item 10).

**7. Probe agreement and forecasts.**

*Probe agreement* is an implementation check, not a forecast. The solver's `v4t` rows must equal the probe's `L`, `R0`, `D` and `V` at 0.4, 0.2 and 0.1 µm (4 s and 8 s) and at 0.05 µm (4 s) (`probe/runs/h<h>-s1-t<4|8>-K1.json`), and the `v4u` and `v4k` rows the extension's at 0.4, 0.2 and 0.1 µm, at 4 s and 8 s (`probe/ext/runs/v4u-<h>.json`, `v4k-<h>.json`). Equality is expected bit for bit. The extension's copy of the probe's growth loop, with only the readout and the two arms added, reproduces the probe's own runs exactly and equals `growCrystal` event for event on those arms, and its Newton port reproduced `solveNewton` bit for bit (`probe/ext/table.log`, lines 11 to 32; `probe/selftest.log`). A challenger's copy reproduced the probe's `v4t` rows to every printed digit, and a perturbation of every boundary cell's rate by 1e-6 relative at every solve moved no 8 s measure by more than 1.3e-6 relative (`challenge/numerics/jitter-table.log`). A difference above 1e-6 relative is diagnosed before the table is read, and both values are reported. The table also reports whether each row equals its scratch run solve for solve, in times and measures. `v4t-0p05` at 8 s, the verdict's finest state, has no scratch counterpart. It rests on agreement at the other seven (grid, time) pairs, which run the same code, and on checks 3, 8 and 12 at its own states; the results page names that limit.

The probe ran `v4t` with exact stepping to 8 s at 0.4, 0.2 and 0.1 µm and to 4 s at 0.05 µm, and reached 8 s at 0.05 µm only with frozen-field batching; the extension ran `v4u` and `v4k` at 0.4, 0.2 and 0.1 µm. New are `v4t-0p05` exact to 8 s, `v4u-0p05`, `v4k-0p05`, `v4d-0p1` and the verdict. The forecasts cover only these, except F45's cost, which includes the nine rows the scratch runs timed. A forecast hits only when every clause holds on every row it names, counting a row only when every solve it reports converged; otherwise it misses, with the count of clauses inside. Ranges are inclusive, "under" is strict and "or more" inclusive, as in item 6. Values are unrounded and read at 8 s, except F44's.

| # | Forecast | Conf. | Basis |
|---|---|---|---|
| F39 | `v4t`'s `D` differs between 0.1 and 0.05 µm by 5% or more, so V4 reads not converged | 90% | Probe `D` pairs: 26.07%, 25.00%, 19.53% (the last frozen-field). A pass needs `D` at 0.05 µm under 1.9433 µm, 15.3% below the frozen-field 2.2942 µm. That batching raised `D` at 8 s by 12.14%, 7.72% and 0.30% at 0.4, 0.2 and 0.1 µm (`drafter/probe-facts.log`, `derived.log`), and on the 0.05 µm grid itself by 1.43% at 4 s (`challenge/numerics/ff-at-4s.log`); on that last basis exact `D` is about 2.26 µm and the pair about 18.4% |
| F40 | `v4t-0p05`: `L` 6.80 to 7.00 µm, `D` 2.10 to 2.45 µm, `R0` 3.00 to 3.06 µm | 75% | Frozen-field row: `L` 6.9443, `D` 2.2942, `R0` 3.0219 µm. Its error at 0.1 µm (8 s): `L` +0.53%, `D` +0.30%, `R0` -0.43%, larger at 0.2 and 0.4 µm with the same signs. On the 0.05 µm grid at 4 s: `L` +0.33%, `D` +1.43%, `R0` -0.17% (`challenge/numerics/ff-at-4s.log`), which would give `L` 6.92, `D` 2.26 and `R0` 3.03 µm. The ranges admit errors of -0.80% to +2.12% (`L`), -6.36% to +9.25% (`D`) and -1.24% to +0.73% (`R0`) (`drafter/derived.log`). The `L` range rests on the frozen-field row: the exact rows' increments (0.280 and 0.364 µm) extrapolate to 7.06 µm, above it |
| F41 | `v4k`: `L - 4 µm` differs between 0.1 and 0.05 µm by under 5% and `R0 - 2 µm` by under 1%; `L` by under 1.5% and `R0` by under 0.5% | 80% | Extension pairs: `L - 4 µm` 0.58%, 1.35%; `R0 - 2 µm` 1.04%, 0.26%; `L` 0.13%, 0.31%; `R0` 0.33%, 0.08%. `L`'s increment grew (0.0068, then 0.0162 µm), and not by readout noise: its 8 s value lies within 0.01% of its smooth 6 to 8 s trend (`challenge/numerics/phase-noise.log`). If the increment grows by the same factor, the next `L - 4 µm` pair is 3.1% and `L`'s 0.74%; if it repeats, 1.3% and 0.31%. The next `R0 - 2 µm` pair is 0.07% to 0.26% (`probe/ext/table.log`, `extrapolate.log`) |
| F42 | `v4u` converges by item 6's rule: `L`, `R0` and `D` each differ by under 5% between 0.1 and 0.05 µm | 70% | Extension `D` pairs: 7.18%, 4.60% (increments 0.0647 and 0.0435 µm; order 0.57). The next pair is 3.00% at that order, or 4.40% if the increment repeats; it stays under 5% unless the next increment exceeds about 0.050 µm. `L` pairs 0.27%, 0.23%; `R0` pairs -0.14%, -0.13% (`probe/ext/table.log`, `extrapolate.log`) |
| F43 | `v4d-0p1` reads within 0.1% of `v4t-0p1` in `L`, `R0` and `V`, and within 0.5% in `D`, each as `|(v4d - v4t)/v4t|` | 75% | Rate jitter of 1e-12, 1e-10 and 1e-6 relative on every boundary cell at every solve left every `v4t` row at 0.4, 0.2 and 0.1 µm unchanged in its top-terrace runs, solve counts and plateau time. Jitter of 1e-4 and 1e-3 changed event orders (first differing solve 13 to 360) but moved the 8 s measures linearly in the jitter, by at most 0.013% (`L`), 0.0025% (`R0`), 0.0065% (`V`) and 0.124% (`D`) at 0.4 µm, and 0.016% (`D`) at 0.1 µm (`challenge/numerics/jitter-table.log`). A core of 8.0 × 12.0 µm moved every `v4u` measure by at most 0.02% (`probe/ext/table.log`, lines 113 to 118), and the monopole term falls from 3.4e-5 to 8.5e-6. Not run: the domain change is smooth and correlated, unlike the jitter |
| F44 | The rim top's width at 0.05 µm, time-weighted over 4 to 8 s, lies in 3.0 to 5.0 cells | 80% | Item 5's definition on the probe's histories: 3.98 cells at 0.05 µm with frozen-field batching, which raised the width by 0.09 to 0.27 cells on the coarser grids, and 3.93 cells over 2 to 4 s in the exact 4 s run. The exact rows read 2.42, 3.11 and 3.29 cells at 0.4, 0.2 and 0.1 µm, reported and not forecast (`drafter/probe-facts.log`; recomputed in `challenge/numerics/rim-analysis.log`) |
| F45 | Every row takes under one hour of wall time, and the thirteen take under 2.5 core-hours | 85% | Item 9: the slowest row, `v4t-0p05`, takes about 30 to 34 min alone, 33 to 41 min at 1.1 to 1.2 times under load, plus a minute or two for its fixed-shape solves; all thirteen about 1.4 core-hours at the probe's speed. The nine coarser rows were timed by the scratch runs |

**8. Checks and controls.** Every check is recomputed from public state, and the V4 table refuses to assemble while any registered row or check result is missing. Checks keep V1b item 8's numbers. Checks 4, 6 and 10 do not apply to growing columns. On `v4u` and `v4k` rows, checks 2, 3 and 7 are V1b's and V1–V3's, unchanged.

1. Volumes and face areas, as in item 8.
2. The operator at each published state is symmetric with item 2's signs, and its row sums equal the crystal plus outer conductances. Every entry equals the copy's, and the copy sees the closure (V1b item 8, as corrected).
3. The outer test holds at each published state and converged fixed-shape solve, recomputed with the harness's copy. The copy has its own classification (check 12) and its own closure: core's `alphaHK`, its own bisection, `F = 1` on its own top terraces and the window `F` elsewhere. It keeps the solver's order of arithmetic, so that a measure near `1e-11` reads what the solver read; the probe's exact runs reach `9.931e-12`. The balance is recomputed from the flux totals in the solver's order (`harnessFluxTotals`), as the outer test computes it, never from the plain sum of the residual, which differs by up to 1.8e-10 at 0.05 µm (item 3), enough to move a balance of 9.98e-10 across the limit. Reported and recomputed uptakes agree to `1e-10` relative, and the one-norm bound is recomputed and reported. Every other solve is tested from its record in the events file.
5. On `top-terrace` rows, the two starts of item 3 agree in uptake to `1e-9` relative.
7. `1 <= F <= sqrt(2)` on coefficient-one cells, `F = 1` on the copy's top-terrace cells, and the solver's `F` equals the copy's on every cell.
8. The growth ledger, as in item 8, with the cut's supply included. No fill exceeds one. At 4 s and 8 s a fill at or above `1 - 1e-12` stays partial and is reported; at every earlier event the completion rule holds.
9. The import-boundary test, unchanged. `terrace.ts` is reached from `index.ts`.
11. After the V4 code, `rows` without `--set` writes the 46 V1–V3 rows to `out/phase10-axisymmetric-v4/v1v3-regression`, and `rows --set v1b` writes the 20 V1b rows to `out/phase10-axisymmetric-v4/v1b-regression`. The V4 table refuses to assemble unless all 66 are present and each `field.sha256` equals the committed one in `evidence/phase10-axisymmetric-v1/rows/` or `evidence/phase10-axisymmetric-v1b/rows/`. The comparison runs on the pinned Node (`.nvmrc`, 24.13.1).
12. *New.* The harness's own classifier, written from item 2's text with no runtime import from `solver-axi`, agrees with the solver's class and law on every boundary cell of every published `top-terrace` state and fixed-shape solve, and its top-terrace runs equal the solver's recorded runs at every solve, each solve's occupancy rebuilt from the recorded completions. Rule 14A: by accident the solver could misread item 2 (an end test, a sense, a tie), so that the verdict tests a rule other than the registered one; every `v4t` number and item 5's readings depend on it; check 3 sees only errors that change a law, and the hand-built shapes only the cases their author chose; the check costs one linear pass per solve.
13. *New.* At 8 s every filled or partly filled cell lies at least 3 µm inside the uniform core, in r and in z, and 2 µm on `uniform-facet` rows; otherwise the row is invalid. Rule 14A: by accident the crystal could grow into the stretched cells, which widen by 1.1 per cell, and be under-resolved there, moving `L`, `R0` and `D`; no other check reads the crystal's place against the grid; the check costs one pass over the final state. The 2 µm was chosen after the probe, from measurements: on `uniform-facet` rows the prism face bulges to margins in r of 2.40 to 2.60 µm at 8 s, and a core of 8.0 × 12.0 µm moved no `v4u` measure by more than 0.02% (`probe/ext/table.log`, lines 62 to 64 and 113 to 118). The probe's `top-terrace` rows keep at least 3.20 µm and the extension's constant rows 3.20 µm (`probe/ext/margins-tt.log`, `probe/ext/table.log`).

Each control is executed (lesson B1; AGENTS.md Rules 6 and 9), by module replacement in `negative-controls.test.ts`, on `v4t-0p4` grown to 8 s. That crystal is stepped: the probe's hollow there is 1.02 µm deep. On the probe's state at 8 s, 6 of the 18 top-terrace cells have a window `F` other than one (largest 1.3416), and the rim top's inner end is a down-step (`drafter/revise-checks/top-terrace-window-f.log`). On the start cylinder every run is already a top terrace (`probe/selftest.log`), so a control there would show nothing. Each control first runs unmutated on the same row and passes every check it is then shown to fail. Each reports how many boundary cells its mutation changed at the checked states; at zero it is void, not passed.

- A classifier that makes every terrace a top terrace must fail checks 3 and 12, and check 2 sees it too. This shows that the copy and check 12 catch a classification error that leaves the solver running.
- A classifier that reads a down-step as a step (an end whose supporting layer stops, read as a step when ice lies one cell lower beyond it) must fail checks 3 and 12, and the down-step shape of `terrace.test.ts`. Rule 14A: check 12 was admitted for subtle misreadings, and only a subtle mutation shows that it sees one; one test.
- An area factor not reset to one on top terraces must fail checks 3 and 7, and check 2 sees it too; its count is the top-terrace cells whose window `F` is not one. This shows that the copy's facet clause does not lean on the solver's.

**9. Costs.** Probe and extension on this host, Node v24.13.1, not transferable (Rule 11). To 8 s: `v4t` 1.1, 10.9 and 124.4 s at 0.4, 0.2 and 0.1 µm (`probe/table.log`); `v4u` 1.2, 11.0 and 123.4 s; `v4k` 0.4, 4.7 and 58.3 s (`probe/ext/table.log`). At 0.05 µm, estimated: `v4t` about 30 to 34 min (1,716 solves to 4 s took 897.5 s, 523 ms per solve as wall time over solves, where the table's mean is 520.3 ms, with one other probe process running; 8 s takes about 2.1 times the solves, as at 0.1 µm; `drafter/derived.log`), `v4u` about 31 min and `v4k` about 12 to 14 min (`probe/ext/summary.txt`, section 6). `v4d-0p1` takes about 3 min (`n` 32,361 against 24,564, at the cost growth the extension measured for a larger core). Item 5's fixed-shape solves add about a minute or two per `v4t` row, most of it at 0.05 µm (a challenger's estimate). In all about 1.4 core-hours; check 11's reruns add about 7 min (V1b's summed row times, 147.3 s and 295.8 s). In a challenger's batch, twelve 0.1 µm processes at once took 147 to 149 s (`v4t`), 135 to 136 s (`v4u`) and 67 s (`v4k`), 1.1 to 1.2 times their times alone (`challenge/numerics/runs/batch.status`). The rows are independent and run as four processes at once, each in its own directory: `v4t-0p05`; `v4u-0p05`; `v4k-0p05` then `v4d-0p1`; and the nine coarser rows one after another, `v4t-0p1` first.

The one-hour rule is decision 0064 item 8's, as the plan applies it to rosters (Plan changes, 2026-11-30, the maker's decisions after WP1b): each row's time is estimated from a measured cost before launch, and a row expected to come near an hour is staged or given a resume proof. *Load check:* when `v4t-0p1` ends, about 2.5 min in, its ms per solve under the four-process load is compared with the probe's 147.3 ms, and `v4t-0p05`'s time is projected as 34 min times that ratio. If the projection exceeds 60 min, the three 0.05 µm processes are stopped, and they restart only after a dated plan entry lowers the concurrency or records a resume decision. Otherwise every row is expected under an hour, so there is no resume code; a killed row is rerun. The results page records host, Node version, actual concurrency, each row's wall time and peak memory, and the exact commands.

**10. Execution.** The probe, extension, challenge and drafter folders are committed and pinned with this registration, before any V4 code. `lint:rule7` scans only its listed code extensions and Markdown, so it skips `.mts`, `.ps1`, `.txt`, `.log`, `.err` and `.json`, among others. So every committed file was checked with `node scripts/lint-rule7.mjs --file` at the registration, on 2026-12-01: 394 files, all clean. `Math.random` appears only in prose that reports its absence. The 126 empty standard-error files were not committed ([challenge README](../../evidence/phase10-axisymmetric-v4/challenge/README.md)).

Order: `terrace.ts`, the closure and Newton entry, the end time and readout, with their tests; check 11's two reruns, as two processes; the rows; the table; the results page; one non-author review; exact `npm.cmd test`. Check 11's reruns, the rows and the exact suite run on a clean tree at one named commit, or in one detached worktree at that commit, recorded in this plan with its path, purpose and removal condition (Rule 16). The shared tree carries other sessions' work, and the harness loads `solver-cpu` at import (`references.ts:10`). The review derives the classes and runs of `terrace.test.ts`'s hand-built shapes from item 2's text alone, without reading `terrace.ts` or the harness classifier, and compares them with the test's expectations. It records its model, shared-context status, what it re-executed and what it did not check (Rule 10); no second review runs unless it finds a blocker (Rule 14B). The V4 table is committed by Dec 18, WP4's check date, and G4 reads it on Dec 24.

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

`rows` never overwrites a finished file. Rows and table are separate steps, so no step supplies both sides of its own comparison (Rule 9). The table reads exactly the thirteen registered ids, each once, from the row directories below `--in`. It refuses a duplicate id, an id outside the roster and a missing one, and it records each consumed record's sha256. A superseded run is moved out of `--in`, to `out/phase10-axisymmetric-v4/superseded/`, and cited on the results page. The table also refuses a row whose run block names a tree that was not clean or a commit other than the other rows', and it records its own commit. Rule 14A, for both refusals: by accident a stale record could sit beside its replacement, or rows could run different code, and be read silently; the refusal of absence and check 11 do not see either; each costs one comparison per row. The table recomputes every measure, pair, verdict, forecast and agreement, and it reads the probe's side from the committed probe records.

#### WP4 V5 protocol (registered 2026-12-01, before any V5 code)

V5 checks the axisymmetric solver against the 3D oracle on a case both can run. The governing text, verbatim: WP4's step, "V5 compact prism at the oracle's cell size against the 3D oracle. Check: mass growth within 10%. The V1 and V5 comparisons live in a verification harness or test that may import `solver-cpu`; `solver-axi` source imports only `core`."; G4's row, "Axisymmetric solver: V1–V3 errors, V4 grid convergence, V5 cross-check"; charter §3.1, "Each tier is checked against the one below it on a case both can run."; decision 0063 item 3, solver-axi "is a reference tier beside the exact sphere: it measures the oracle's error and reaches substrate, needle and droplet geometries and cells below the kinetic length", and its Consequences, "axisymmetric results transfer to it only through the matched cross-check." By the maker's decisions after WP1b (Plan changes, 2026-11-30) V5 runs under `balance-hv-facet-v7` with the matched `aggregate-hv-g1h1-v6` control of decision 0064 item 8. As with V1b and V4, kinetics in this solver rest on V1–V3 item 6's 32-cell reading and the item 3 amendment, both kept by the maker on 2026-12-01. M1's source-currency check is V1b item 1's, and V5 freezes no new parameter.

*Reading of the step* (the agent's; the maker may overrule). The oracle runs at its own cell size, 0.35 µm, since decision 0063 forecloses "further fine-grid rows on the existing stepping" in this window (Consequences), read here as covering finer oracle cells; the step's "at the oracle's cell size" therefore plainly places solver-axi there too. That literal reading, solver-axi at 0.35 µm, is reported beside the mark. The mark reads solver-axi at its finest grid, 0.04375 µm, its grid error measured over four grids, as V1–V3 item 6 asks: "V4 and V5 measure their own grid error as WP4 registers them". The reading was chosen after the probe had read both grids, for two reasons. First, decision 0063 item 3 makes solver-axi the tier that measures the oracle's error; at 0.04375 µm most of its own grid error is gone (the marked rows read 10.95% lower at 0.35 µm, `drafter/derived.log`), though what remains is the oracle's error together with item 2's kinetic rule difference. Second, the 10% mark at 0.35 µm does not separate the oracle's known v6 growth deficit from v7: the v6 control reads 1.035878 and 1.026633 there and 1.149899 and 1.139969 at 0.0875 µm (Table B2), and F48 forecasts it outside at 0.04375 µm. If `v5a-0p04375-c6-basal` or `-prism` reads inside the mark, the results page states that this reason failed and that V5 does not separate v6 from v7 on this case; the verdict does not change. Both readings put the marked v7 rows inside 10% in the probe (item 5), so the choice decides what a pass means, not the expected verdict. The marked case, the compactness bound (item 2) and the denominator (item 3) are also the agent's readings; under an overrule the table's reported numbers are read instead: case A's rows, the published `c/a_c` against another bound, or the ratios over `D`.

A scratch design probe, a read-only code map, a probe audit and two read-only challenges are committed with this registration in [`evidence/phase10-axisymmetric-v5/`](../../evidence/phase10-axisymmetric-v5/) (item 9): `probe/` (start with `summary.txt`), `challenge/` (the author's brief, `map-code.md`, `map-probe.md` with its scripts and logs in `probe-audit/`, the two challenges' findings and `numerics/`) and `drafter/`. Their numbers are scratch values, not solver results. The audit recomputed the oracle intervals, ledgers and shapes, the 52 solver-axi ratios, the wall times, the stepping comparison and the sphere arithmetic from the raw records, not `constants.log`, `shapefactor.log`, `domain.log` or `summary.txt`'s milestone tables; where it and `probe/summary.txt` differ, this protocol quotes the audit. Everything here is numerics verification and development evidence: no physical claim, no validation claim, no test hook.

**1. Package and repository.**

- *`solver-axi/src`.* `growth.ts` gains one opt-in input on the problem V4's end-time entry takes: `initialFill`, one partial fill per cell; absent, every byte is today's. It is refused unless it holds one finite value per cell with `0 <= f < AXI_COMPLETION_FILL` (`1 - 1e-12`), zero on filled cells and on cells without a crystal face. Its volume, exactly `+0` when absent, joins the ledger's start term, and its ledger key is written only when present, so V1–V3 and V1b row records keep their bytes (code map §1.2). If the field sits on a type `growCrystal` takes, `growCrystal` refuses it by name, since its radius rule's `R0` excludes the fill. Nothing else in the solver changes; V5's code is built after V4's is committed. The source still imports only `@vcc/core` and its own files and names no identifier the S6 audit refuses (check 9).
- *Harness `verification/axisymmetric/`.* A new `oracle.ts` drives the oracle (item 2) and is the only file of this harness that constructs `LKSolver` (`references.ts` already imports `sphericalAnalytic` from `@vcc/solver-cpu`). V1–V3 item 1's "the harness constructs none" therefore no longer holds; its "uses no test hook" does, checked by O4. The geometric-mass reader sits in its own `oracle-mass.ts`, so that control (c) can replace it. A new `crosscheck.ts` holds item 3 for the producers; `checks.ts` holds item 7's checks and the table's own copy of item 3, which reads records and events only and imports nothing from `crosscheck.ts` (Rule 9). `cases.ts` gains the V5 roster with its own type (`AXI_CASES`, `V1B_CASES` and V4's unchanged), `table.ts` the V5 producer and table, and `main.ts` `--set v5` for `rows` and `table`. A solver-axi row reads its oracle row's record below `--oracle <dir>` and records that record's sha256. The V1–V3, V1b and V4 commands and outputs are unchanged.
- *Records and outputs.* Rows go to the ignored `out/phase10-axisymmetric-v5/`. Each writes an events file there (an oracle row's per-update records, a solver-axi row's per-solve records as V4's), and a solver-axi row also a field file with its start and end states. The committed row record holds both files' sha256 and bytes, item 5's readings and V4 item 1's run block; an oracle row's record adds its constructor options and both mode records. The events files are a full event collection under decision 0061 (about 1.2 MB for the oracle rows and 1.9 MB per case C solver-axi row at 0.04375 µm; code map §5.2), kept in `out/` with the fields until the worktree's NAS closeout (Rule 15). The table, row records, logs, receipt, review and results page go to `evidence/phase10-axisymmetric-v5/`, pinned in `evidence/MANIFEST.json`.
- *Tests.* A new `solver-axi/test/crosscheck.test.ts` covers the seam (absent and all-zero fills give the same bytes; a nonzero fill grows and completes with the ledger closed to 1e-12; each refusal); the start rule's exact volume on Table E's sixteen pairs; on constructed records, the interval, both readings of item 3, the ratio, compactness and the verdict through both copies of item 3 (ratios of 0.9 and 1.1 and their neighbouring doubles included), and each refusal of O2, O4 and R by name beside a passing counterpart; and the driver for a few production updates at N16, which pass O1, O2 and O4. Control (c) goes in `negative-controls.test.ts`, and `harness.test.ts` pins the roster. The one root change is the `solver-axi` floor in `runner/test/suite-integrity.test.ts`, from 9 (after V4) to 10.

**2. Case and oracle rows.**

- *Marked case* (the probe's case C): -8 C, 101325 Pa, `sigma_inf` 0.01, oracle mass from 1000 to 4000 sites. The reason is independent of the outcome: there M1's basal and prism laws coincide within 2.5% (`sigma0` 0.6827% and 0.6995%, `probe/constants.log`), so V1b's `uniform-facet` arm, the only M1 kinetics that has met a mark, stands for both facet classes. It is not the oracle's law. The v7 classification is v6's table (decision 0064): `[10]` pixels take `alphaHK` 0 and rough pixels (every configuration outside the basal, prism and `[10]` classes) 1, at every temperature, and no solver-axi arm represents either. Over case C v7's interval rough pixels, 7.7% of boundary pixels, carry 26.74% of the oracle's kinetic demand, and `[10]` pixels, 10.6%, carry none (time means; `challenge/numerics/class-shares.log`, `arith.log`). V5 therefore compares two kinetic rules as well as two discretizations. *Reported only* (case A): -6 C, `sigma_inf` 0.00906, 500 to 2000 sites, where `sigma0` is 0.2310% and 0.5475%, 2.4-fold apart, so no uniform arm stands for both facet classes; the two arms bracket the oracle there from 0.175 µm, not at 0.35 µm (disagreement 7).
- *Compact* means `0.5 <= c/a_c <= 2` at every record from `t1` to `t2`, with `c/a_c = (zLayers/2) / sqrt(r^2 + r + 1/3)`, `zLayers` the number of z layers holding attached sites and `r` the largest hex distance among attached sites in the seed's layer (`probe/oracle.mts` lines 98–150, not `compare.mts`'s count-based variant). The bound was set after the probe saw 0.537931 to 0.789109 (case C, v7) and 0.817057 to 1.180194 (case A, v7) (`challenge/probe-audit/oracle-audit.log`); it describes this trajectory and interval and tests nothing. `c/a_c` moves in steps of a layer pair or a ring: one more central ring at 7 or 9 layers would read 0.466321 or 0.529107, and over 500 to 2000 sites case C reads down to 0.453921 (`drafter/revise/revise-derived.log`).
- *Oracle rows.* A production `LKSolver` with exactly these options, all explicit and published (`probe/oracle.mts` lines 50–69): `surfacePolicy` `balance-hv-facet-v7` or `aggregate-hv-g1h1-v6`, `paramSet` `M1`, `dims` 48 × 48 × 48, `domain` `hexPrism`, `center` `domainCenter(dims)`, `farField` `monopole-matched`, `dxUm` 0.35, `pressurePa` 101325, `tempC`, `sigmaInfinity`, `seedRadius` 2, `seedThickness` 1 (19 sites), `cflFill` 0.1 (0.05 on `v5s-c7`), `relaxTol` 1e-9, `divTol` 1e-7, `relaxMaxSweeps` 200000, `noiseEpsilon` 0, `rngSeed` 1. No test hook, override, extra seed site or mode option is passed, so the modes are the defaults. `paramSet`, `farField` and `divTol` differ from the constructor's defaults (code map §2.1).
- *Loop*, as the probe's (`probe/oracle.mts` lines 166–260): `relaxField()`, record the update's start, then stop or `advanceSurface()`. Every reading of the state is taken after `relaxField()` and before `advanceSurface()`, so a record's mass, ledgers and shape are one instant; the probe read its ledgers after the update, so item 6 compares only times, masses, `zLayers` and `r`. A record holds `simTimeSeconds`, `attachedCount`, the partial fill summed over `boundaryCells()` in list order from index 0, the geometric mass (the two summed), `fillLedger`, `saturationClippedFill`, `holeFillDeficit`, `holeFillCountTotal`, the shape (`zLayers`, `r`, `nCentral`, `c/a_c`), the boundary pixels and kinetic-demand rate in each class (`facetClassOf`, with `balanceBoundaryState` under v7 or `boundaryState` under v6, all read-only, as the probe read them), the relaxation report and, once the update is advanced, its surface report. A row stops after recording the first update whose geometric mass reaches the upper threshold. `v5s-c7` stops after recording the first update that starts at or after 14.648307646109096 s, the probe's case C v7 `t2` plus 0.5 s, so that a later `t2` of `v5o-c7` still lies inside it (17 layers come after about 16 s by the probe's layer times, `challenge/numerics/o1-and-layers.log`). An unconverged relaxation, a thrown solve, a stall, a record with 17 layers or more, or a domain contact before the stop ends the row as invalid. A thrown boundary solve, the "did not converge" of the WP1b trap row on vapor pockets in long growth runs (not expected at `dx/X0` 2.44 to 2.45, `probe/constants.log`), is diagnosed, never rerun under another option. `modeRecord()` is read after construction and at the stop.

**3. Interval, start and ratio** (`probe/compare.mts` lines 47–122 and 173–182; `probe/v5lib.mts` lines 449–504).

- *Interval.* `t1` and `t2` are the start times of the first records whose geometric mass reaches the two thresholds, and `m1`, `m2` the masses there, at `(sqrt(3)/2) dx^3` = 3.71308391872578e-20 m3 per site. The oracle's geometric growth is `G = m2 - m1`; its kinetic-demand integral `D` is the change in `19 + fillLedger + saturationClippedFill`, and its placed fill `P` the change in `fillLedger`, between the two starts; all in µm3 for the whole crystal.
- *Start.* From `t1`'s record: `c = zLayers dx/2`, `R_eq = sqrt(nCentral (sqrt(3)/2) dx^2 / pi)` and the probe's eqarea aspect `k = c/R_eq`; the cylinder of volume `m1` and aspect `k` has `R = cbrt(m1/(2 pi k))` and half-length `c_cyl = k R`. At cell size `h` the start is the `floor(R/h + 1e-9)` by `floor(c_cyl/h + 1e-9)` whole cells of the harness `disc` body, plus one fraction `f0 = (m1/2 - V_floor)/V_boundary` on each of its boundary cells (empty, with a filled face neighbour; the axis and the mirror plane are not faces), `V_floor` and `V_boundary` being the two sets' half volumes, so the start volume is `m1`. An `f0` outside `[0, 1 - 1e-12)` refuses the row. The probe's `f0` ran from 0.265 to 0.994; the held-out rows' are 0.346 to 0.695 (Table E). Control (a)'s centre start is the cells whose centres lie inside `R` and `c_cyl`, with no fill.
- *Grid.* With `g = cbrt(m2/m1)`, `endR = 1.3 g R`, `endC = 1.3 g c_cyl` and `n = max(4, ceil(max(endR, endC)/(2h)))`, the uniform core has `ceil(endR/h) + n` by `ceil(endC/h) + n` cells, followed by V1–V3 item 2's stretch to `R_out = Z_out = 200 g max(R, c_cyl)` (485.514 to 678.506 µm), with the monopole on both outer faces. Doubling that extent moved case C v7's basal ratio by -1.4e-5 relative at 0.175 µm and +3.7e-6 at 0.0875 µm (`challenge/numerics/extent400.log`).
- *Growth.* V4's end-time entry (V4 item 3) to `t_end = t2 - t1`, exact event stepping from the start fill, with V1b's `uniform-facet` arm, basal or prism, and V1b item 3's solver and limits, all unchanged.
- *Ratio* = solver-axi's volume at `t_end` (both halves, completed plus partial) less the row's own start volume, over `G`, unrounded. The ratios over `D` and over `P` are reported beside it, never as the mark. `G` is the denominator because the step says "mass growth", and `D` includes unapplied saturation excess, which "is not deposited ice or physical uptake" (AGENTS.md).
- *Readings of `v5s-c7`* (`probe/oraclecmp.mts` lines 9–35). Each recorded start gives a point `(t, geometric mass, 19 + fillLedger + saturationClippedFill)`. At time `t` the first consecutive pair with `t_(k-1) <= t <= t_k` is interpolated linearly, with weight 0 when the two times are equal; after the last recorded start there is no reading. The equal start `t1'` is the time at which `v5s-c7`'s geometric reading equals `v5o-c7`'s `m1`, by the same rule on mass. `x_G` and `x_D` are `v5s-c7`'s growth in `G` and in `D` over `[t1', t1' + (t2 - t1)]` over `v5o-c7`'s over `[t1, t2]`, minus one: the change from halving the fill-CFL, from the start every solver-axi row gets. If the stepping error is first order, at `cflFill` 0.1 it is about twice that. The fixed-time reading, over `v5o-c7`'s own `t1` and `t2`, is reported beside it; at -6 C it also counted the cfl 0.05 run's 4.2% to 4.6% heavier start and read 1.34 to 1.54 times the equal-start value in `G` (`challenge/numerics/stepping-equal-start.log`).

**4. Roster.** Intervals `c7`, `c6`, `a7`, `a6` (case C or A, v7 or v6); grids `0p35`, `0p175`, `0p0875`, `0p04375` (µm).

- *Oracle* (`v5o-<interval>`): `v5o-c7` (marked), `v5o-c6`, `v5o-a7` and `v5o-a6`, as item 2 at `cflFill` 0.1.
- *Stepping* (`v5s-c7`): case C under v7 at `cflFill` 0.05; held out.
- *solver-axi* (`v5a-<grid>-<interval>-<facet>`): four grids, four intervals, `basal` and `prism`, top-up start; 32 rows, each from its own oracle row's record.
- *Control (a)* (`v5c-<grid>-c7-<facet>`): the centre start at 0.35 and 0.175 µm, both facets; four rows.
- *Control (b)* (`v5k-0p04375-c7`): V1's `constant` arm at `alphaHK` 1 over case C v7's interval at 0.04375 µm, top-up start; one row.

Forty-two rows. Not in V5: the `top-terrace` arm (V4's question; its probe values stay in `probe/cmp/`), shapes beyond the start, a second seed, domain or N64 (N64's geometric growth over case A's interval was 0.9977 of N48's, -6 C only, `probe/domain.log`), WP3's event or accelerated modes, finer oracle cells, latent heat and any physical claim.

**5. Readings and verdict.**

- *Mark.* V5 is met when `v5a-0p04375-c7-basal` and `v5a-0p04375-c7-prism` each have |ratio - 1| <= 0.10, the oracle being the reference, evaluated as `0.9 <= ratio <= 1.1` in float64 (where `|1.1 - 1| <= 0.1` is false; `drafter/derived.log`), unrounded; `v5o-c7` passes O3, which on the other oracle rows is reported only; every other check passes on every row except check S on control (a); and every control fails as item 7 requires. Otherwise V5 is unmet, and so is G4's V5 reading; a row that does not converge, ends invalid or is refused leaves it unmet. A named failure on a solver-axi row, V4 item 3's balance-gap signature among them, returns to the author before any rerun, as V4 item 3 says of `uniform-facet` rows. A miss is recorded with its number and cause, and nothing is tuned. An implementation error is fixed and rerun, both runs reported, the superseded one outside the table's input (V4 item 10). As V1b item 6 says of its rows, the probe already reads the marked rows inside (1.024189 and 1.015429), so the mark checks the committed harness against the probe's expectation; it is not a new measurement.
- *Literal reading*, beside the mark: `v5a-0p35-c7-basal` and `-prism` (probe 0.912053 and 0.904206). If the maker holds it, the verdict is read there, every other clause unchanged.
- *Reported, not deciding:* every other ratio over `G`, `D` and `P`; the case C v7 ratios over `v5s-c7`'s equal-start and fixed-time growth, with `x_G` and `x_D` by both readings; every oracle row's compactness, box fill at `t1` (attached sites over `zLayers (3 r^2 + 3 r + 1)`; probe 0.926, 0.736, 0.712 and 0.648 for `c7`, `c6`, `a7` and `a6`) and kinetic demand by class over its interval; and the grid error below.
- *Grid error*, measured, not extrapolated: per arm and interval, solver-axi's three increments and two observed orders (`log2` of the ratio of successive increments; none when an increment is zero or two differ in sign, as V4 item 5), and the last increment, 0.0875 to 0.04375 µm. While the increments shrink at an order below one, the remaining error exceeds the last increment: on the marked rows the probe's last increments are 2.0405 and 2.0211 points, and a geometric tail at their last ratios (0.5894 and 0.5888) would add 2.93 and 2.89 points (`challenge/numerics/arith.log`; arithmetic, neither a Richardson step nor deciding). The order is not established: 0.72 to 0.76 on the marked rows, 0.57 to 0.92 over the uniform arms on the four intervals, case A v7's finest point a centre start (disagreement 9).
- *The oracle against the uniform-facet model*, `G / dm_axi - 1` per arm at 0.04375 µm with solver-axi as the reference (probe -2.3618% and -1.5195%), an estimate. Its known terms are, first, item 2's rule difference: the probe's `top-terrace` arm, another rule, giving kink and step cells coefficient one as the oracle gives rough pixels but also lower terraces, read 1.125073 there, 10.09 points above the basal arm (`probe/cmp/e2-1000-4000-F-top-terrace.json`); then solver-axi's grid error; `x_G`; the hexagon-to-cylinder shape factor, geometric only, about +1.5% to +2% in the hexagon's favour (`probe/summary.txt` section 3, from `probe/shapefactor.log`'s 1.0092 to 1.0104 and 1.0262 to 1.0384); and the oracle's domain, unmeasured at -8 C.
- *Scope.* The verdict reads agreement in mass growth between two kinetic rules and two discretizations on one case: one seed, domain and condition, N48 at 0.35 µm, default stepping at `cflFill` 0.1, solver-axi's `uniform-facet` arm against the oracle's v7 classification. On the sphere split, with growth scaling as `1/(1 + s e)` for a relative error `e` in the kinetic resistance and a kinetic share `s` of 0.30 to 0.34, the marked rows leave the mark only for `e` beyond about -20% to -26% or +38% to +46% (`challenge/numerics/arith.log`, sphere arithmetic), so a met does not show that the two kinetics agree within 10%. Axisymmetric results reach the oracle only through this cross-check (decision 0063), and only over its case and arm (Rule 11); the agent reads a met under this arm as decision 0063's "matched cross-check" for this case only, matched in case, seed, conditions, parameter set, far field and interval, with the kinetic-rule difference a stated term, under the maker's delegation of 2026-11-30 (Plan changes), and the maker may overrule that reading.

**6. Probe agreement and forecasts.**

*Probe agreement* is an implementation check, not a forecast. `v5o-c7`, `v5o-c6`, `v5o-a7` and `v5o-a6` must reproduce probe runs e2, p5, p1 and p2 to `t2` (259, 224, 157 and 141 updates) as `probe/runs-extract.json` holds them (item 9): `tBefore`, `massBeforeSites` and `shapeBefore`'s `zLayers` and `rCentral` equal bit for bit, on the pinned Node (24.13.1, the probe's). The probe ran `1fa4b6b`, before WP3's code, so this also shows that WP3 left the default path byte-stable on these runs, which no committed test replays (code map §2.4). An oracle row that differs in any compared field stops the table: the difference is diagnosed, and the rows are read only after a dated plan entry says whether the default path changed. The 26 roster rows and four control (a) rows the probe ran must match its ratio within 1e-6 relative, as V4 item 7 asks of the same end-time code (the probe's uniform arms reproduced `growCrystal` to 2.2e-16 relative, `probe/selftest.log`): `probe/cmp/<stem>-C.json` at 0.35 and 0.175 µm and `<stem>-E.json` at 0.0875 µm, for stems `e2-1000-4000`, `p5-1000-4000`, `p1-500-2000` and `p2-500-2000`; `e2-1000-4000-F-uniform-{basal,prism}.json` at 0.04375 µm; and `e2-1000-4000-A.json` for control (a). The audit reran the 32 rows at 0.35 and 0.175 µm, top-up and centre starts, bit-identical (`challenge/probe-audit/rerun-compare.log`). A larger difference is diagnosed before the table is read, and both values are reported.

*Forecasts* cover what no scratch run has seen: `v5s-c7`, through `x_G`, `x_D` and the ratios over its growth (F47's only unseen quantity); the four 0.04375 µm rows of `c6` and `a6`; and control (b), which carries none. Case A v7's two 0.04375 µm rows are near-twins of the probe's centre-start rows there (start 0.0163% heavy; 1.139588 and 0.930629, `probe/cmp/p1-500-2000-D.json`), so they carry no forecast and are reported beside those values. F50's cost covers all 42 rows. A forecast hits only when every clause holds on every row it names, counting a row only when every solve it reports converged (for an oracle row, every relaxation); otherwise it misses, with the count of clauses inside. Ranges are inclusive, "below" and "under" strict, values unrounded.

| # | Forecast | Conf. | Basis |
|---|---|---|---|
| F46 | `x_G` lies in 1.0% to 3.5% and `x_D` in -0.5% to 1.0% | 70% | At -6 C only (Rule 11), cfl 0.05 over cfl 0.1 from an equal start: +2.6259% in `G` and +0.3883% in `D` over case A's interval, +1.7915% and +0.1525% over case C's times; at fixed times +3.5147% and +1.3305%, +2.7508% and +1.0795% (`challenge/numerics/stepping-equal-start.log`, recomputed in `drafter/revise/revise-derived.log`). The clipped excess that a smaller step removes is 3.49% of `D` over case C and 3.77% over case A (Table A2; `drafter/derived.log`) |
| F47 | Over `v5s-c7`'s equal-start growth, `v5a-0p35-c7-basal` and `-prism` read below 0.90, and `v5a-0p04375-c7-basal` and `-prism` 0.95 to 1.02 | 65% | With the probe's ratios this holds exactly for 1.3392% < `x_G` <= 6.8873% (section (b)). At the -6 C equal-start values the four read 0.8960, 0.8883, 1.0062 and 0.9976 (`x_G` 1.7915%) and 0.8887, 0.8811, 0.9980 and 0.9894 (2.6259%). A hit says the literal reading's pass depends on the oracle's fill-CFL |
| F48 | `v5a-0p04375-c6-basal` and `-prism` each read 1.15 to 1.20 | 80% | Probe at 0.35, 0.175 and 0.0875 µm: 1.035878, 1.108671, 1.149899 and 1.026633, 1.099046, 1.139969 (Table B2). The last increment times the last increment ratio gives 1.1732 and 1.1631; the range admits next increments of 0.01 to 5.01 and 1.00 to 6.00 points, a repeat of the last included (`drafter/derived.log`) |
| F49 | `v5a-0p04375-a6-basal` reads 1.38 to 1.44 and `-prism` 1.12 to 1.17 | 75% | Probe 1.210598, 1.314970, 1.371050 and 0.979883, 1.069581, 1.116981 (Table B4); the same arithmetic gives 1.4012 and 1.1420, and the ranges admit next increments of 0.90 to 6.90 and 0.30 to 5.30 points |
| F50 | Every V5 row takes under one hour of wall time, and the 42 under 4 core-hours, summed over the rows | 80% | Item 8: about 2.5 to 2.6 core-hours before control (b), which is budgeted at 30 min; the longest expected row is `v5s-c7`, at about 22 to 26 min |

**7. Checks and controls.** Every check is recomputed from public state, and the V5 table refuses to assemble while any registered row or check result is missing (lesson B2). Solver-axi rows take V1b item 8's checks 1, 2, 3, 7, 8 and 9 with their numbers (4, 5 and 10 do not apply to growing rows; on control (b), 2, 3 and 7 are V1–V3's). Check 8 adds the start fill to the start term, divides by the start volume `m1/2` and counts the cut's supply as V4 check 8 does (probe: at most 2.2e-14, section (b)).

11. After the V5 code, `rows` writes the 46 V1–V3 rows, `rows --set v1b` the 20 V1b rows and `rows --set v4` V4's nine rows at 0.4, 0.2 and 0.1 µm, each to its own directory, and the V5 table refuses to assemble unless every field file's sha256, and on V4's rows the events file's, equals the committed one in `evidence/phase10-axisymmetric-v1/rows/`, `-v1b/rows/` or `-v4/rows/`; V5's rows therefore follow V4's committed row records. Rule 14A: the start fill enters the stepping V4's end-time entry shares, and the nine rows cover its three arms in about 6 min, where V4's four finest would add about 1.3 core-hours.

New checks, each with its Rule 14A answer:

- S. *Start.* The table rebuilds each solver-axi row's start from its oracle record by item 3 with its own volumes: the floor cylinder's cell counts equal the row's exactly, and `f0`, the start volume against `m1` and the first event's partial volume against the start fill's agree within 1e-12 relative. Rule 14A: a wrong start moves the ratio directly (the centre start moved it by up to 5.05 points, Tables B1–B4), and no other check reads the start against the oracle.
- O1. *Oracle ledger.* At every record the published geometric mass equals `19 + fillLedger + holeFillDeficit` within 1e-12 relative (probe: within 1.5e-13 on the four runs, `challenge/probe-audit/oracle-audit.log`, and 2.1e-13 over all eleven, `challenge/numerics/o1-and-layers.log`). Rule 14A: `G` is the driver's own reading; on the four probe-known rows item 6's bit-for-bit match would already catch a reading without the partial fill (16% to 23% of `m1` at `t1`; Table A3, `drafter/derived.log`), so O1 covers `v5s-c7` and any row that differs from its probe run, with the solver's ledgers as the independent account.
- O2. *Oracle convergence.* Every record's relaxation report is converged, with published residual under 1e-9 and divergence under 1e-7 (probe maxima to `t2`: 1.01e-10 and 9.999983e-8); no record before the stop has 17 layers or more or a contact; and the stop is the registered one. Rule 14A: a driver that recorded past an unaccepted relaxation would feed `G` and `t2` from an invalid state, and only the published reports reach the table.
- O3. *Compactness*, item 2's, from the published `zLayers` and `r` at every record from `t1` to `t2`: deciding on `v5o-c7`, reported on the other oracle rows. Rule 14A: the step requires "compact"; item 6 already matches the four probe-known rows' shapes bit for bit, and O3 adds the bound itself.
- O4. *Options and modes.* Every oracle row's published options equal item 2's list key for key, and the seed has 19 sites. Both mode records hold exactly the fifteen keys `modeRecord()` has at the V5 commit and read `fill-cfl`, `plain` and `throw` as exact strings, the registered `cflFill`, the three counts zero and, at the stop, `lastUpdateKind` `fill-cfl`; the table refuses any other row and never reads `lastRelaxationExtrapolationMilliseconds`. Rule 14A: a test hook is one constructor option away (decision 0063 item 4; lesson D3) and WP3's mode options sit in the same `lk-solver.ts` (decision 0063 item 5), while the R26 suite test scans only `runner/src/main.ts` and no test scans this harness for mode names (code map §3.5).
- R. *Recomputation.* With `checks.ts`'s copy of item 3, the table recomputes every interval, mass, growth, start, ratio (those over `v5s-c7`'s readings included), increment, order, estimate, class share, forecast, agreement and the verdict from the records and the events and field files, each read by its digest (Rule 9). It refuses a duplicate, unregistered or missing id; a solver-axi row whose recorded oracle digest is not its oracle record's; `v5s-c7` without a start at or after `v5o-c7`'s `t2`; and rows from different commits or an unclean tree (V4 item 10). Rule 14A: the producers compute both sides of the ratio, which Rule 9 does not accept as a verdict, and a stale oracle record could pair silently.

Controls, each executed (lesson B1; AGENTS.md Rules 6 and 9); each control's named counterpart passes the check the control must fail:

- (a) The four `v5c` rows must fail check S (start errors +4.2910% at 0.35 µm and -8.7454% at 0.175 µm, Table B1); their ratios (probe 0.923821, 0.915691; 0.951654, 0.943485) are reported as the start rule's sensitivity. Counterparts: `v5a-0p35-c7-*` and `v5a-0p175-c7-*`.
- (b) `v5k-0p04375-c7` must read outside the mark, showing that the mark sees most of the kinetic resistance removed: on spheres of case C's volume kinetics carry 0.30 to 0.34 of M1's resistance and 0.04 to 0.06 at `alphaHK` 1, which grows 1.37 to 1.43 times as fast (`challenge/probe-audit/regime-audit.log`, sphere arithmetic). Item 5's Scope states the error the mark needs. Counterparts: `v5a-0p04375-c7-*`.
- (c) A module replacement of `oracle-mass.ts` in `negative-controls.test.ts` that leaves out the partial fill must fail O1 on the N16 driver test, which passes O1 unmutated; one test. The table reads its outcome from the exact `npm.cmd test` receipt, as V1b's table reads its module-replacement controls.

**8. Costs.** Probe on this host, Node v24.13.1, about four probe processes at once; not transferable (Rule 11). Oracle rows to `t2`: 877.0, 586.2, 427.5 and 393.3 s (`c7`, `c6`, `a7`, `a6`; Table C1). `v5s-c7`, to `t2` plus 0.5 s, takes about 1,300 to 1,540 s: e2's 877.0 s plus 30.9 s for the extra half second, times the -6 C wall ratio of cfl 0.05 to cfl 0.1 at equal times, 1.429 to 1.698 (disagreement 4; `drafter/revise/revise-derived.log`). solver-axi rows (Table C2) take at most 71.0 s at 0.0875 µm and coarser and 840.9 to 846.3 s at 0.04375 µm on case C v7; the unrun 0.04375 µm pairs about 1,780 to 1,890 s (`c6`) and 740 to 790 s each (`a7`, `a6`; section (c)); control (b) is budgeted at 30 min. In all about 2.5 to 2.6 core-hours before control (b) (`drafter/revise/revise-derived.log`); check 11 adds about 13 min (V4 item 9). At most four processes run at once, each in its own directory: the oracle rows first, then each solver-axi process once the oracle rows it reads exist. Every row is far inside the one-hour rule (decision 0064 item 8 as the plan applies it to rosters, Plan changes 2026-11-30), so there is no resume code, and a killed row is rerun. The results page records host, Node version, actual concurrency, each row's wall time and peak memory, and the exact commands.

**9. Execution.** The probe, challenge and drafter folders are committed and pinned with this registration, before any V5 code, except what decision 0061 and the evidence-integrity test keep out: `probe/src-1fa4b6b` (a `git archive` with directory junctions), the probe runs' `events.jsonl` and `snapshots.jsonl` (2,498,132 and 4,404,585 B, full event and snapshot collections) and copies of committed source (the code map's `map-work/head/`, `challenge/numerics/lk-solver-HEAD.ts`). In their place `probe/runs-extract.json` holds item 6's fields of e2, p5, p1 and p2 to each `t2` (781 records, about 80 KB) and the sha256 and bytes of every omitted run file; those files stay unchanged in `out/phase10-axisymmetric-v5/probe-runs/` until the worktree's NAS closeout (Rule 15). `lint:rule7` skips `.mts`, `.txt`, `.log` and `.json`, so every committed file is checked with `node scripts/lint-rule7.mjs --file`: on 2026-12-01, at the registration, 283 files, all clean, with `Math.random` only in prose and logs that report its absence ([challenge README](../../evidence/phase10-axisymmetric-v5/challenge/README.md)). Order, after V4's code and row records are committed: the seam and its tests; `oracle.ts`, `crosscheck.ts`, the checks, the table and their tests; check 11's three reruns; the oracle rows; the solver-axi rows and controls; the table; the results page; one non-author review, G4's, with V4's if both are ready, recording its model, shared-context status, what it re-executed and what it did not check (Rule 10); and exact `npm.cmd test`. Check 11, the rows and the suite run on a clean tree at one named commit, or in one detached worktree at that commit recorded in this plan with its path, purpose and removal condition (Rule 16; V4 item 10). The V5 table is committed by Dec 22, and G4 reads it on Dec 24.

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

#### January design note (2026-12-01, before any January code)

Keys: P, this plan as committed at `d45f734` (its line numbers there; later insertions shift them); E, `evidence/phase10-axisymmetric-v4/README.md` (T, its `table.json`); NC, `solver-axi/test/negative-controls.test.ts`; [P15], `research/1509.08543v1.md` by line (:n); [M], `research/1910.06389v2.pdf`, PDF pages. *Design* marks this plan's choices; "computed" is this note's arithmetic; reasoning is untested. Numerics and development evidence: no physical or validation claim.

**What V4 found, and the question.** Under `top-terrace`, hollow depth `D` differs by 18.69% between 0.1 and 0.05 µm at 8 s; `L` and `R0` pass (E:35-37). Neither growth converges: `L - 4 µm` pairs 12.59, 14.08, 11.38% (E:74), `H0 - 4 µm` -9.65, -13.10, -14.12% (T; computed); the rim's height carries 78% of `D`'s last increment (E:82-84; computed). The rim top stays a few cells wide (E:104); its outer cell's surface value rises with each halving (E:105, 113-124), associated with the first failure mode (P:2070-2071). `uniform-facet` passes at 8 s only, differing from the rule in three ways (E:77, 86-90). The question is which rule for stepped surfaces converges, in `solver-axi` (P:1985-1998). Sent with it: `top-terrace` as control, every run a top terrace, a stated physical reach and the monograph's untried facet-vicinal rule (P:2303).

**Candidate 1, `all-top`**: every run a top terrace. Basal- and prism-facing cells take core's M1 law for their facet (sigma0 0.0987% basal, 0.4155% prism at -5 C; E's `probe/constants.log`) with `F = 1`; kink and concave cells take one with the window `F`. No new parameter: control 1's classifier (NC:73-76), [P15]'s rule at `A_SD = 0` (:44-48). *Might converge* (reasoning): no whole run changes law on one cell (P:2071-2072), and floors keep their facet law. *Can fail*: kinks still take one, so the corner cell's completion still starts each layer, leaving `L - 4 µm` near `v4t`'s (reasoning); the rim's inner wall, at one under the rule, takes the prism law, 0.016 to 0.063 at s 0.10 to 0.15% (computed), and may grow one-cell rims (P:2076-2080).

*Physical reach.* At the source-current `x_s`, about 10 nm (:146-149, 219; [M] p.213), [P15]'s boost `exp(-d/x_s)` (:43) adds at most 0.0067 next to a rising step at 0.05 µm (computed), so with `F = 1` on runs (*design*) `all-top`'s rows read it within that bound. Dropped by name: 5 µm, whose step velocities may have met a lower supersaturation ([M] p.232); unsourced 0.4 to 1 µm; and the reach in cells, `x_s/a` ([M] p.212), 10.8 to 1.35 µm on V4's grids (computed), whose grid limit is `all-top`.

**Candidate 2, `slope`**, the facet-vicinal rule ([M] pp.196-198). Basal- and prism-facing cells take `alphaHK = 1 - (1 - alphaHK_facet(s))(1 - g(t))` ([P15] :46-48) with the window `F`, as in `v4u`; kink and concave cells take one. `t` is the least-squares tilt of the fill-corrected surface (P:2344, 2347) over the face's cells within `R_w`, stopping at convex edges; `g(t) = (x_s t/a) tanh(a/(x_s t))`, the textbook Burton-Cabrera-Frank terrace mean with only the rising step capturing ([P15]'s Ehrlich-Schwoebel assumption, :38-40). `x_s` 10 nm on both facets; `a` 0.37 nm basal, 0.39 nm prism ([M] p.54); `R_w` 0.4 µm, numerical, 4 and 8 cells on the finest grids, non-transferable (Rule 11). *Might converge* (reasoning): a layer starts where the surface near an edge tilts past about `a/x_s` (0.037) over `R_w`, a test in metres, not one cell's completion; elsewhere cells grow by their own laws, as in `v4u`, whose `L - 4 µm` pair was 0.73% while its rim corner's `s exp(-sigma0/s)` moved -6.76% (computed). *Can fail*: `g` is 0.5 at `t` 0.019 and at least 0.94 at a centred one-cell step (computed), so the facet law may barely act; the limit may depend on `R_w`; its start-body corner still moves 5.3 and 3.5% to 0.025 µm (E's `challenge/numerics/start-corner-isolate.log`:3-5). `g` holds within each event step, so V1b's convexity argument should carry (P:2326; reasoning).

**Not proposed.** Moving top-terrace uptake along a run (the design note moves no mass, P:2047, 2087); `top-terrace` on `v4u`'s closure and `v4u` with kinks at one (basal law on prism faces, not -5 C physics); tilt over a fixed baseline without fills (`g` 0.89 or more at every resolvable tilt, computed).

**Controls.** `v4t` (18.69%), `v4u` (3.47%) and `v4k` (`constant` 0.1, the control on `L`, `R0` and their growth; E:39-41), rerun at January's commit, field digests equal to V4's (check 11's pattern), 1.37 core-hours (computed, E:236-239).

**Case, grids and test.** V4's, unchanged (P:2312-2314, 2333, 2364-2365): one yardstick with the controls. No 0.025 µm grid: at the last halving's 12.75 to 16.06 times (E:236-239), 6.7 to 8.4 hours a row (both computed), past the one-hour rule (P:2412). No second temperature until a candidate passes.

**First probe** (scratch). `all-top` at 0.4, 0.2 and 0.1 µm to 8 s with control 1's classifier, about 163 s (E:239). Checks 3 and 12 fail there by construction (E:173-174); read `D > 0`, stepped cells, rim width in µm and the 0.2 to 0.1 µm pairs of `D`, `L - 4 µm` and `H0 - 4 µm` against `v4t`'s 25.00, 14.08, -13.10% and `v4u`'s 4.60, 0.77, -4.06% (E:76-77; computed). Near `v4u`'s, the top-terrace test carries the failure in this solver; near `v4t`'s, it does not. A scratch `slope` follows; both set forecasts, not the build order (`all-top` first). Candidates' 0.05 µm rows stay held out until registration, as in V4 (P:3260).

**Not covered.** Curvature, facet-width dependence, surface mass transport and heat (P:2087-2088); a second temperature or far field; the 3D oracle (P:1995-1997). A converged rule is a numerical finding for G6 (P:3523-3525).


**For the protocol** (written before any run; the protocol itself is not yet registered)

1. *Rows.* `all-top` and `slope` at 0.4, 0.2, 0.1 and 0.05 µm to 8 s with the 4 s readout, the 0.05 µm rows held out; the twelve control rows; each row's time projected from the probes against the one-hour rule, with V4's commands, concurrency and load check as the pattern (P:2410-2412).
2. *Conditional rows, named now.* Judge 1's numerical floor arm, `all-top` plus `exp(-d/0.8 µm)` near rising steps, runs only if a candidate passes `L - 4 µm` but fails `D` with `H0 - 4 µm` pairs of 5% or more; a second `R_w` runs only after `slope` passes. Otherwise G5 drops each by name (P:3520-3522).
3. *Text to pin.* The tilt estimator (window membership and weights, the convex-edge stop, basal-down and prism-in faces), `F` per class, and the arm names in `kinetics.ts`'s validation (46-119). Neither candidate's law reads run ends, so the basal-down open point (P:3459-3463) is moot for both; the floor arm reads them and must say how.
4. *Readings.* `L - 4 µm`, `R0 - 2 µm` and `H0 - 4 µm` pairs, a pass with any at 5% or more reading "passes V4's test, growth not converged"; facet-law cells (`g` under 0.1 on `slope`), with none, or `D <= 0`, reading "not exercised"; rim width in µm; one-cell features; law switches; the 4 s pairs, and how a pass at 8 s only reads (`v4u`'s case, E:86-88).
5. *Checks.* V4's set, with the harness's own copy of each new law (classifier, tilt estimator, closure) for checks 3, 7 and 12 and a start check for check 5; check 8; check 13 with each arm's margin; check 11 extended to V4's twelve rows; the `solver-axi` suite floor from 10 to 11 if a test file is added (`runner/test/suite-integrity.test.ts:31`); exact `npm test`; Rule 7 names (`alphaHK`).
6. *Negative controls*, by module replacement on a stepped row, each void at zero changed cells (E:169-178): `all-top` with the top-terrace test restored; `slope` with heights read without fills, and with the no-barrier `g`. Each must fail check 3 or check 12's counterpart.
7. *Forecasts*, from the probes and before any code: per candidate, the 0.1 to 0.05 µm pairs of `D`, `L - 4 µm` and `H0 - 4 µm`, the rim width at 0.05 µm, and the cost.

**Disagreements between the two judges, with the resolution the author accepted**

1. *Second candidate.* Judge 1: `top-terrace` plus a transport kernel at 0.8 µm, with `slope` registered but not run. Judge 2: `slope` at 10 nm and `R_w` 0.4 µm, with transport scored lowest. Resolution: `slope`. The plan sent the facet-vicinal rule here (P:2303) and invited slope rules (P:1993-1994); transport needs the design note's no-mass rule changed (P:2047, 2087) and a reach 40 to 80 times the source-current `x_s`; and `slope` keeps `v4u`'s cell-local structure. Judge 1's objection, that a saturated `g` may leave the facet law untested, becomes the facet-law-cell reading. If both probes read like `v4t`, transport goes to the maker before any code.
2. *Physical reach.* Judge 1: step capture at 0.8 µm, run on a named outcome. Judge 2: at 10 nm it is `all-top`, so drop the other settings. Resolution: Judge 2's for the physical reach (at most 0.0067 apart, computed); Judge 1's arm stays as a named numerical floor arm under Judge 1's own condition (protocol item 2).
3. *Deciding measures.* Judge 2: add `L - 4 µm` and `R0 - 2 µm` to the verdict. Judge 1: V4's test decides, and a pass with a growth pair of 5% or more is labelled. Resolution: Judge 1's, which keeps one yardstick with the committed controls while the label bars an unqualified "converged". No control's reading changes either way (`v4u` 0.73% and -0.51%, `v4k` 1.03% and 0.06%; computed).
4. *Controls.* Judge 1: reuse the committed rows, rerunning 0.4 to 0.1 µm (372 s) only if shared code changes. Judge 2: rerun all at January's commit (1.37 core-hours). Resolution: Judge 2's. Both builds change files every control path runs through (`kinetics.ts`, `growth.ts`), and `v4k`'s control clause reads its 0.05 µm row.
5. *Finest rows.* Judge 2 adds `all-top`'s 0.05 µm row before registering if it reads like `v4u`; Judge 1 leaves the timing open. Resolution: held out until registration, as in V4 (P:3260), so the verdict and its forecasts stay out of sample.
6. *The control crystal with no stepped run* (NC:605-608). Judge 2, with the physics and numerics designs, reads a risk that `D` goes unread; Judge 1 notes that a one-cell staircase is all kink cells (`solver-axi/src/terrace.ts:124`), so it does not imply `D <= 0`. Resolution: Judge 1's reading; `D > 0` and the stepped-cell count are registered separately, with `D <= 0` read as "not exercised".

#### WP4 January protocol (registered 2026-12-01, before any January code)

January asks one question: which lattice rule for stepped surfaces converges in `solver-axi`. The governing text, verbatim. WP4's list: "January's question, from G4 (2026-12-01): which rule for stepped surfaces converges, tried first in two dimensions, in `solver-axi`", with "Check: protocol committed before any code; each candidate read by G5 on 2027-01-15." G5's row: "Each candidate rule the question's protocol registers is read "converged", "not converged" or "not read" by the converged test and thresholds that protocol registers, with its grid error, or dropped by name. Unfinished candidates are cut, not extended. A rule that converges is reported to G6 as a numerical finding, not a lead and not a physical identification." The [January design note](#january-design-note-2026-12-01-before-any-january-code) sets the candidates, controls and case. As for V1b, V4 and V5, kinetics in this solver rest on V1–V3 item 6's 32-cell reading and the item 3 amendment.

A scratch design probe, committed with this registration in [`evidence/phase10-axisymmetric-jan/`](../../evidence/phase10-axisymmetric-jan/) (`probe/`, start with `summary.txt`; `drafter/`; `challenge/`), ran both candidates at 0.4, 0.2 and 0.1 µm; its numbers are scratch values. Neither converges there: at 8 s `all-top`'s 0.2 to 0.1 µm pairs of `D` and `L - 4 µm` (19.96%, 15.44%) lie near `v4t`'s (25.00%, 14.08%), not `v4u`'s (4.60%, 0.77%), while its `H0 - 4 µm` pair (-8.13%) lies between theirs (-13.10%, -4.06%); `slope`'s `D` and `L - 4 µm` pairs (29.66%, 17.75%) exceed both (`probe/compare.log` lines 33–38, 71–74, 223–228, 261–266). On `D` and `L - 4 µm` both read like `v4t`, so the condition the note set on the judges' first disagreement holds: a transport candidate goes to the maker before any code. It goes with this registration (Open questions), with the agent's recommendation that January keep to the rules registered here: transport would change the note's rule that no mass moves (its "Not proposed") and needs a reach 40 to 80 times the sourced `x_s`, and the floor arm (item 5) carries the 0.8 µm reach without moving mass, though only if its trigger fires, which F57 expects it not to. The build does not wait for the answer: the maker asked the agent not to wait ("do not ask. be autonomaous", Budget and limits), so this registration amends the note's "before any code" to "before any transport code" (Plan changes). If the maker asks for the transport candidate, it gets its own registration and changes nothing registered here; if the maker holds the note's words, no January row is cited before the answer and the new arms' code is left unreachable, a risk the agent takes by building first, as for V1b. Everything here is numerics and development evidence about lattice rules on one case: no physical claim, no validation claim, no test hook.

**1. Package, repository and records.**

- *Arms*, in `kinetics.ts`'s `AxiArm`, `AXI_ARM_KINDS` and `validateArm`, recorded in every result: `{ kind: "all-top", set: "M1" }`; `{ kind: "slope", set: "M1", tiltWindowM: 4e-7 }`, which also accepts 8e-7 (item 5) and nothing else; and, built only on its trigger, `{ kind: "all-top-floor", set: "M1", floorLengthM: 8e-7 }`. Constants: `AXI_SLOPE_SURFACE_DIFFUSION_LENGTH_M` 1e-8, `AXI_SLOPE_STEP_HEIGHT_BASAL_M` 3.7e-10, `AXI_SLOPE_STEP_HEIGHT_PRISM_M` 3.9e-10. Any new identifier for the attachment coefficient is `alphaHK`-prefixed (Rule 7). `core/src/libbrecht.ts` is unchanged (`d18d3086…`).
- *`solver-axi/src`.* A new `stepped.ts` holds the all-top classification, the window walk, the tilt, `g` and the per-cell laws, as separate exports that a module replacement reaches (item 8). `kinetics.ts` gains the composite closure and `newton.ts` a sibling entry running `solveTopTerrace`'s loop over per-cell laws. `growth.ts`'s shared engine gains branches for the two new arms only, beside `top-terrace`'s, carrying their reclassification and the per-event `g`; every existing arm's arithmetic and V5's start-fill code keep their text, as check 11's case for not rerunning V5 requires. `solveNewton` and `solveTopTerrace` keep their bytes and every existing arm its results (check 11), every existing switch on the arm refuses the new kinds by name, and the source still imports only `@vcc/core` and its own files.
- *Harness `verification/axisymmetric/`.* `--set jan` for `rows` and `table` in `main.ts`, the table taking `--regression-v4`; the roster, item 6's readings (with `H0 - 4 µm`), the copies of items 2 and 3, and the table in `cases.ts`, `measures.ts`, `checks.ts` and `table.ts`. Existing commands and outputs are unchanged.
- *Tests.* A new `solver-axi/test/stepped.test.ts` holds the probe's hand-built shapes and identities (`probe/selftest.mts`); the closure against `surfaceValue` at `g = 0`, bit for bit in the surface value and coefficient (item 3's Jacobian grouping differs there from `jacobianCoefficient`'s by up to 2.33e-16 relative, `probe/selftest.log` line 32), and against the constant arm at one at `g = 1`, bit for bit; and each arm's 0.4 µm probe run. Item 8's controls go in `negative-controls.test.ts`; harness tests mark constructed records (pairs of exactly 5% and 4.999%, `D <= 0`, no facet-law cell, a pass at 8 s only). The one root change: the `solver-axi` floor in `runner/test/suite-integrity.test.ts`, from 10 to 11.
- *Records.* Rows go to the ignored `out/phase10-axisymmetric-jan/` with V4's field and events files and a committed row record, the extract (both files' digests and bytes, counts, solver maxima, measures, item 6's readings, V4's run block). `slope`'s events files add each facing cell's fill, `t` and `g` at every solve (check 12); V4's thirteen events files took 62.6 MB together, `v4u-0p05`'s 18.3 MB (`docs/nas-assets/manifests/phase10-axisymmetric-runs/2026-12-01.json`; `drafter/revise.log`), and each row record gives its own files' bytes. Fields and events are bulk claim inputs, a full event collection under decision 0061: they stay in `out/` until the worktree's NAS closeout, which publishes them as external evidence bound to this plan and decision 0063, as V4's were in `phase10-axisymmetric-runs@2026-12-01` ([preservation plan](phase10-program-preservation-dec01.md), collection B); the controls' files equal V4's, already there. The table, row records, logs, receipt, review and results page go to `evidence/phase10-axisymmetric-jan/`, pinned in `evidence/MANIFEST.json`.

**2. The candidates.** Both keep V4's classes (V4 item 2, clauses 1 and 2).

- *`all-top`*: every run a top terrace, the classifier of V4's control 1 (`everyTerraceTop`). Basal- and prism-facing cells of either sense take core's M1 law for their facing (`sigma0` 0.0987% basal, 0.4155% prism at -5 C) with `F = 1`; kink and concave cells take one with the window `F`. It reads no run end and has no parameter: the 2015 rule at `A_SD = 0` ([record](../../research/1509.08543v1.md), "The surface rule").
- *`slope`*, this plan's reading of the monograph's facet-vicinal model, which the monograph states as not yet tried ([M] pp. 196–198; [record](../../research/1509.08543v1.md), "Later work"): basal- and prism-facing cells take `alphaHK = 1 - (1 - alphaHK_facet(s))(1 - g(t))`, evaluated as `g + (1 - g) alphaHK_facet(s)`, with the window `F` on every boundary cell, as `v4u`; kink and concave cells take one. `g(t) = (x_s t/a) tanh(a/(x_s t))`, `g(0) = 0`, the terrace mean with only the rising step capturing; `x_s` is 10 nm on both facets, `a` 0.37 nm on basal-facing and 0.39 nm on prism-facing cells, and `R_w` 0.4 µm, numerical and non-transferable (Rule 11), so `K = floor(R_w/h + 1e-9)` is 1, 2, 4 and 8 from 0.4 to 0.05 µm. The `tanh` form (the design note's textbook terrace mean), `x_s`, `a` and `R_w` are this plan's choices (*design*); the monograph's own form was not checked against its pages. The note's literal order would round any `alphaHK_facet` under 1.1e-16 to a zero coefficient at `g = 0` (4 of 320 inputs, `probe/selftest.log`).
- *Kinetics from core.* Decision 0063 item 3 has the solver import "attachment kinetics unchanged from `core/`", and the charter's reference tier has it import "the same kinetics from core". This registration reads both candidates as within those words, so neither is amended: core's M1 law enters unchanged, as `all-top`'s facet law and inside `slope`'s composite, as it enters `top-terrace` beside coefficient one; `g` is a lattice rule for stepped surfaces of the kind the WP4 list invites, "rules whose step density follows the local slope over a physical length rather than the cell"; and the charter's Phase 10 clause says "A new scientific intervention, source acquisition, provider contact or gate still needs the plan amendment or ADR required by its governing contract", here this registration under decision 0063. If the maker reads `g` as new attachment kinetics, `slope` waits for an amendment to decision 0063, and nothing else here changes.
- *Source currency* (Rule 12; checked 2026-12-01 in the research records and the monograph [M], `research/1910.06389v2.pdf`, by PDF page). `a`: [M] p. 54 gives the layer spacings `c0/2` = 0.37 nm and `(sqrt(3)/2) a0` = 0.39 nm; p. 198 calls `a` a molecule's size, and the record's arithmetic on the 2015 paper gives about 0.3 nm ("Misprints and inconsistencies"); taking the layer spacing is this plan's numerical choice (*design*). `x_s`: about 10 nm in the reanalysis that paper cites (its ref. [29], same section), in arXiv:1509.06609, the author's reanalysis of basal step velocities ([M]'s [2015Lib]), at -8.4 C, and in [M] p. 213, which calls the measurements poor and allows the facets to differ. Later, arXiv:1512.03389 (2015-12) uses 14 nm on both facets (read on its ar5iv rendering by the search's classifier; both in the record's "Later work"), and Comprehensive Model 10 (arXiv:2012.12916v1, 2020-12) estimates about 100 nm on a prism facet at -14 C, with a large stated uncertainty, and about 20 nm in a quasi-liquid layer (`research/libbrecht-papers-extracts.md`, sections 3D and 8D); about 5 µm stays dropped, as in the note ([M] p. 232). None of these supersedes 10 nm or measures `x_s` at -5 C. Every other sourced value is larger, and `g` rises with `x_s` at every tilt (`u tanh(1/u)` increases with `u`), so 10 nm is where the facet law acts most. It is frozen as a numerical candidate's parameter, not as a physical value. *Not checked:* the pages of arXiv:1509.06609, 1512.03389 and 2012.12916 (their values are the records' readings); the other eight post-monograph papers indexed in `research/libbrecht-later-papers.md`, among them Comprehensive Model 6 near -5 C (arXiv:1912.03230), whose PDFs are not in this worktree and whose index states no `x_s`; the step-velocity papers [M] p. 232 cites; the published book; any search after 2026-12-01's; and arXiv versions of 1910.06389 after v2.

**3. Readings the build follows**, the probe's R1–R14 (`probe/janlib.mts`, header), which probe agreement tests (item 7).

- *Engine.* V4's end-time growth (reclassification after every event, the cut at 8 s, the 4 s readout on a copy) and V1b item 3's Newton, unchanged (item 4); a boundary cell with zero conductance stops the run.
- *Per-event `g`*, computed once per event from the occupancy and fills at that event's solve, before the solve, and held through the solve, the step and any readout in it; it never reads the field. A published state's `g` is therefore its last solve's: every recomputation at 4 s or 8 s takes `g` from the fills recorded at that solve, never from the state's advanced fills (check 3).
- *Surface point* of facing cell `(i, j)` with fill `f`: basal-up `ze[j] + h f`, basal-down `ze[j+1] - h f`, prism-out `re[i] + h f`, prism-in `re[i+1] - h f`, at the cell centre along the face, `0.5 (re[i] + re[i+1])` on basal and `0.5 (ze[j] + ze[j+1])` on prism faces (the grid's `rc` and `zc`; `re[i] + h/2` moves `t` in its last bits, `challenge/numerics/stress-0p*.log`, section A).
- *Window.* From the cell, walk one column (basal) or row (prism) at a time, at most `K` steps toward the axis or mirror plane, then at most `K` away. At each step read the supporting layer's cell in the next column or row: below the current point for basal-up, above for basal-down, at smaller `r` for prism-out, at larger `r` for prism-in. If it is empty, the surface turns down (a convex edge, V4's outside edge) and the walk stops. If it is filled, the next point is the first empty cell reached by climbing from the current point's level (up, down, outward or inward by sense), the level cell itself when that is empty. The walk also stops at the axis, the mirror plane (no mirrored points) and the grid's edge. Every point reached counts, whatever its class, with its surface point in the start cell's sense. On a staircase a window thus reaches uphill only, and a mesa (the rim top) sees only itself. Supporting layers on basal-down and prism-in faces are read as `terrace.ts` reads V4's clause 4, not by the blind reading that makes every basal-down end an outside edge ([V4 results](../../evidence/phase10-axisymmetric-v4/README.md), Limits); the design note's "moot for both" (its item 3 for the protocol) therefore no longer holds for `slope`, whose walk reads these layers.
- *Tilt.* `t = |sxy/sxx|` of the unweighted least-squares line through the points, in metres, with coordinates relative to the cell's own point, points in the walk's order (own, toward, away) and means taken first; `t = 0` for one point. Then `u = (x_s t)/a` and `g = u tanh(1/u)`. A non-finite `t` stops the run by name (the probe's `gOfTilt` returns `g = 0` for a NaN `t`).
- *Closure.* V1b item 2's bisection with `c(s) = g + (1 - g) alphaHK_facet(s)`, one coefficient per cell; Jacobian coefficient `c(s) + ((1 - g) alphaHK_facet(s)) (sigma0/s)`, in that grouping (the probe's), or `c(s)` where `alphaHK_facet(s)` is zero. For fixed `g`, `s c(s)` is convex and nondecreasing, so V4 item 3's convexity argument carries.
- *Not registered*, and untested by the probe (`probe/summary.txt`, section 8): a convex edge at the crystal's corner only, mirrored windows, weights, `g` per Newton iterate.

**4. Solver and growth.** V4 item 3 applies unchanged to both candidates (the outer test at 1e-11 with flux balance 1e-9, V1b's inner targets and limits, the named failures, the `enclosed-vapor` refusal), and its balance-gap remedy extends to the sibling entry. The first solve starts from `u = 0`, every later one warm. Check 5's second start is the coefficient-one field on the start body, where `all-top` is `top-terrace` and every `slope` facing cell has `t = 0` and `g = 0` (`probe/selftest.log`). On `all-top` V4 item 3's order argument needs `alphaHK(s*) F <= 1` there, and the table reports its largest value; on `slope` both starts carry the window `F`, so the argument needs only `c(s*) <= 1`, which always holds.

**5. Roster and conditional arms.** V4 item 4's case, unchanged: -5 C, 101325 Pa, `sigma_inf` 0.01, `X0` 0.1427 µm, M1, the cylinder of radius 2 µm and half-length 4 µm, and V4 item 2's grids (core 6.4 × 10.4 µm, monopole at 1,200 µm) at `h` 0.4, 0.2, 0.1 and 0.05 µm (`0p4` to `0p05`); every row grows to 8 s with a 4 s readout.

- *Candidates:* `jat-<h>` (`all-top`) and `jsl-<h>` (`slope`), eight rows. `jat-0p05` and `jsl-0p05` are held out until this registration is committed.
- *Controls:* V4's `v4t-<h>`, `v4u-<h>` and `v4k-<h>`, twelve rows rerun at January's commit by `rows --set v4`; check 11 makes every control number V4's. `v4d-0p1` is not rerun.
- *Floor arm* (`jaf-<h>`), named now: `all-top`, except that a facing cell whose run has a step end takes `alphaHK = b + (1 - b) alphaHK_facet(s)`, with `b = b1 + b2 - b1 b2` over the run's two ends, `b_end = exp(-d/0.8 µm)` at a step end and zero at any other end, and `d = (k + 1/2) h` for the cell `k` cells in from that end (*design*: the cell's centre, where item 3 places surface points). Ends are read as `terrace.ts` reads V4's clause 4 (a basal-down run's supporting row is `j + 1`). The 0.8 µm is a numerical floor, 80 times `x_s`, and claims no physical reach. *Trigger:* a candidate whose 0.1 to 0.05 µm pairs at 8 s have `L - 4 µm` under 5%, `D` at 5% or more and `H0 - 4 µm` at 5% or more in magnitude. Its build adds its copy to checks 3, 7 and 12 and one control, `b` set to zero.
- *Second window* (`jsw-<h>`): `slope` at `R_w` 0.8 µm (`K` 2 to 16). *Trigger:* `slope` reads "converged". Not 0.2 µm, where the 0.4 µm grid has `K = 0`; the probe's sensitivity also grows with `R_w` (`L - 4 µm` pairs 9.81%, 17.75% and 29.27% at 0.2, 0.4 and 0.8 µm; lines 112, 74, 150).
- A triggered arm runs after a dated plan entry that cites this item and changes nothing else. Untriggered, or unfinished by 2027-01-10, G5 drops it by name.

Twenty registered rows, and up to eight conditional ones.

**6. Readings and G5's reading.** V4 item 5's measures from the harness's `measures.ts`; pairs `(x_fine - x_coarse)/x_fine`, increments and observed orders as there, unrounded; growth pairs on `L - 4 µm`, `R0 - 2 µm` and `H0 - 4 µm`.

- *Precondition:* on each of the candidate's two finest rows `D` at 8 s is positive, and on each of `slope`'s two finest rows some facing cell has `g < 0.1` at some solve between 4 and 8 s. Otherwise the candidate reads "not read (not exercised)".
- *Converged* (V4 item 6): each of `L`, `R0` and `D` at 8 s differs between 0.1 and 0.05 µm by under 5% of its 0.05 µm value, `|x(0.05) - x(0.1)| < 0.05 x(0.05)`. Otherwise "not converged".
- *Labels*, each barring an unqualified "converged": "passes V4's test, growth not converged" when the 0.1 to 0.05 µm pair at 8 s of `L - 4 µm`, `R0 - 2 µm` or `H0 - 4 µm` is 5% or more in magnitude; "at 8 s only" when the same test fails at 4 s, as `v4u`'s did (`D` 6.38%; V4 results); on `slope`, "depends on `R_w`" when the second window reads "not converged" or its 0.05 µm row differs from `jsl-0p05` at 8 s by 5% or more in `L`, `R0` or `D`, and "`R_w` not tested" when the second window is dropped, unfinished or not read.
- *Not read:* any row of the candidate with a named failure, a refusal or a failed check. V4 item 6's control clause on `v4k` holds through check 11 (0.24%, 0.018%, 1.03%, 0.056%).
- *Grid error*, measured, not extrapolated (V5 item 5's form): per measure, the three increments, two observed orders and the last increment.
- *G5* reads each candidate "converged" with its labels, "not converged", or "not read" with its reason, beside its grid error and, on `slope`, its facet-law share and `g` bins at 0.05 µm; a triggered conditional arm likewise, an untriggered one "dropped by name". The controls are reported by the same rules, not as candidates. A converged rule goes to G6 as a numerical finding and reaches the 3D oracle only through a new decision record.
- *Reported, not deciding:* the 4 s pairs, `V` and `Rmax`; stepped cells (in runs V4's classification does not call top terraces); facet-law cells, with those whose window is one point, and `g` by facing in bins from 0, 0.01, 0.1, 0.5, 0.9 and 0.99 (at 4 s, at 8 s and over 4 to 8 s); the cells that drop below `g` 0.1 with the fills set to zero, at each solve's own fills (the probe's split, `probe/gsource-*.log`, used the published fills, so its numbers are not the harness's); the share of windows a convex edge cuts before `K`, by location (rim top, axis run, other basal, prism-out, prism-in); the rim top's width in cells and µm over 4 to 8 s, its outer cell's surface value and, on `slope`, its mean `g`; one-cell features; law switches three ways (V4's classification, the arm's own law, `g` crossing 0.1); basal-down and prism-in cells.
- *Isolation reading.* `all-top` differs from `v4t` by the top-terrace test alone, a matched code change. Each of `all-top`'s 0.1 to 0.05 µm pairs at 8 s of `D`, `L - 4 µm` and `H0 - 4 µm` is called nearer `v4t`'s (18.69%, 11.38%, -14.12%) or `v4u`'s (3.47%, 0.73%, -2.95%) (`probe/compare.log` lines 305–306) by the smaller absolute difference in percentage points between unrounded pairs (midpoints 11.08%, 6.06% and -8.53%, `drafter/revise.log`); an exact tie is called neither. All three nearer `v4t`'s reads "like `v4t`": in this implementation, on this case, the top-terrace test does not carry the non-convergence. All three nearer `v4u`'s reads "like `v4u`": it carries it. Anything else reads "mixed", with each call; the probe's 0.2 to 0.1 µm pairs would read "mixed" (`D` and `L - 4 µm` nearer `v4t`'s, `H0 - 4 µm` nearer `v4u`'s by 4.06 against 4.97 points; `drafter/revise.log`). Each reading is the effect of one matched code change in this implementation, not a mechanism (Rule 13).
- *Scope.* Grid agreement of two rules on one case, temperature and far field: no reference error, no transferred mark (Rule 11), no physical claim. A `slope` reading, either way, cannot separate `R_w` from the occupancy's convex-edge spacing (Rule 13): on the rim top, where V4's failure sits, a convex edge cuts a side of the window in 67.3%, 72.0% and 97.0% of samples at 0.4, 0.2 and 0.1 µm (`challenge/numerics/stress-0p*.log`, section B), so there the window is the mesa, whose width is a lattice length (1.115, 1.028 and 0.592 µm on the probe's rows); the second window and "depends on `R_w`" vary `R_w` only.

**7. Probe agreement and forecasts.** *Probe agreement*, an implementation check: `jat` and `jsl` at 0.4, 0.2 and 0.1 µm equal the probe's `L`, `R0`, `D`, `H0` and `V` at 4 s and 8 s, solve count and event times, bit for bit (`probe/runs/at-*.json`, `sl-*.json`; if triggered, `jsw-0p2` and `jsw-0p1` against `sl-rw0p8-0p2.json` and `sl-rw0p8-0p1.json`, while `jsw-0p4`, `jsw-0p05` and every `jaf` row have no scratch counterpart), as the probe's own engine equals `growToTime` and the committed `v4t` rows (`probe/selftest.log`, `compare-hook.log`, `compare.log` lines 309–312). A difference above 1e-6 relative is diagnosed before the table is read, both values reported. For these probe-known rows, decision 0063 item 7's "A forecast is recorded before each run" is met by the probe's values, which this check tests, as in V4.

*Forecasts*, written before any code, cover only what no scratch run has seen (the rows at 0.4 to 0.1 µm are probe-known): the two 0.05 µm candidate rows, the triggers and the twenty rows' cost. A forecast hits only when every clause holds on every row it names, a row counting only when every growth solve it reports converged; otherwise it misses, with the count of clauses inside. Ranges are inclusive, "under" strict, "or more" inclusive; values unrounded at 8 s; pairs from 0.1 to 0.05 µm. A forecast on a row cut at G5 closes as not tested. F58 sums the twenty rows' wall times, stopped attempts included, and a load-check stop (item 9) is a miss of its first clause. "Trend" below means the next increment is the last times its ratio to the one before. Arithmetic: `drafter/derive.log`, `drafter/revise.log`.

| # | Forecast | Conf. | Basis |
|---|---|---|---|
| F51 | `all-top` reads "not converged": its `D` pair is 5% or more | 90% | Increments 0.4519 and 0.4506 µm, order 0.004 (lines 24, 33); a pass needs the next under 0.1188 µm, a quarter of the last; `v4t`'s last shrank only to 0.919 of its predecessor |
| F52 | `jat-0p05`: `D` pair 12% to 20%, `L - 4 µm` pair 10% to 18%, `H0 - 4 µm` pair -12% to -1% | 55% | Admits 0.68–1.25, 0.72–1.42 and 0.12–1.32 times the last increments (0.4506, 0.4154, -0.0352 µm); repeats give 16.64%, 13.38%, -8.84%, the trend 16.60%, 17.69%, -1.90%. A hit puts `D` nearer `v4t`'s than `v4u`'s (midpoint 11.08%); the `H0 - 4 µm` range straddles that measure's midpoint (-8.53%) |
| F53 | `slope` reads "not converged": its `D` pair is 5% or more | 85% | Increments 0.1207 then 0.4266 µm (lines 62, 71); a pass needs the next under 0.0757 µm; `K` doubles again at 0.05 µm, and at 0.1 µm doubling `R_w` raised `D` 23% (lines 62, 138) |
| F54 | `jsl-0p05`: `D` pair 10% to 45%, `L - 4 µm` pair 8% to 35%, `H0 - 4 µm` pair -12% to -2% | 55% | Admits 0.37–2.76, 0.49–3.03 and 0.24–1.30 times the last increments (0.4266, 0.3723, -0.0543 µm); repeats give 22.87%, 15.07%, -8.96%. The trend gives 51.18%, 67.20% and -5.31%; its `L - 4 µm` increment, 11.5 times the last, puts `L` at 10.40 µm, the core's edge, failing check 13. The ranges exclude the trend's `D` and `L - 4 µm` because on V4's case no 8 s increment of `D`, `L - 4 µm` or `H0 - 4 µm` grew in size at the finest pair: `v4t`'s, after growing 1.20 to 1.30 times, shrank to 0.91 to 0.94 times its predecessor, and `v4u`'s shrank throughout |
| F55 | `jsl-0p05`'s facet-law cells, time-weighted over 4 to 8 s, are 1% to 15% of its facing cells, as the ratio of the two time-weighted means | 70% | 3.9%, 2.3%, 5.4% at `K` 1, 2, 4 (lines 352, 366, 380); 10.7% at `K` 8 with `R_w` 0.8 µm on 0.1 µm (line 436); the mean of per-solve ratios differs by at most 0.03 points (`challenge/numerics/precondition.log`) |
| F56 | The rim top's width at 0.05 µm, time-weighted over 4 to 8 s: `jat` 0.15 to 0.25 µm, `jsl` 0.20 to 0.60 µm | 60% | `all-top` 0.987, 0.631, 0.344 µm, and `v4t-0p05` 3.85 cells; `slope` 1.115, 1.028, 0.592 µm (lines 320–384, 484) |
| F57 | Neither conditional arm is triggered | 85% | The floor arm needs an `L - 4 µm` pair under 5%; the probe's 0.2 to 0.1 µm pairs are 15.44% and 17.75%, each above its predecessor; the second window needs F53 to miss |
| F58 | Every registered row takes under one hour, and the twenty under 3.5 core-hours | 85% | Item 9: about 2.3 to 2.5 core-hours at the probe's load; the longest row about 31 min |

**8. Checks and controls.** Every check is recomputed from public state, and the table refuses to assemble while any registered row, reading, check or control result is missing (lessons B1, B2). V4 item 8's numbers are kept; checks 4, 6 and 10 do not apply; on the control rows V4's checks hold through check 11; checks 1, 2, 8 and 9 are V4's, with `stepped.ts` reached from `index.ts`.

3. The outer test at each published state, recomputed with the harness's copy, written from items 2 and 3 with no runtime import from `solver-axi` (classification, walk, tilt, `g`, composite closure, `F` per arm), in the solver's order of arithmetic, the balance from the flux totals; every other solve from its record. On `slope` rows the copy takes `g` from the occupancy and fills recorded at the state's solve (events file), as item 3 holds it, never from the state's advanced fills, with which the outer test fails on every unmutated probe row (1.121e-4 to 1.600e-2 against 1e-11; `challenge/numerics/stress-0p*.log`, section E).
5. On candidate rows, item 4's two starts agree in uptake to 1e-9 relative.
7. `F = 1` on `all-top`'s facing cells, the window `F` on its other boundary cells and on every `slope` boundary cell; the solver's `F` equals the copy's.
11. After the January code the table refuses to assemble unless the rerun V1–V3 (46) and V1b (20) rows' field digests, and V4's twelve control rows' field and events digests, equal the committed ones, on the pinned Node. Rule 14A: both builds change files every control path runs through (`kinetics.ts`, `newton.ts`, `growth.ts`), and the controls rerun anyway. V5's rows are not rerun: their path is V4's end-time entry, which `v4u` reruns, plus the start-fill seam, which January leaves alone (item 1) and `crosscheck.test.ts` exercises.
12. The copy's classes and laws equal the solver's on every boundary cell of every published state; `all-top`'s runs equal the solver's at every solve, each occupancy rebuilt from the recorded completions; on `slope` rows, at every solve, the copy's `t` and `g`, from that occupancy and the recorded fills, equal the solver's bit for bit. Rule 14A: by accident the solver could take the wrong `a` or another walk, and every `slope` number would rest on it; check 3 sees only published states; it costs one walk per facing cell per solve. Stale fills that the solver also records pass this check; bitwise probe agreement (item 7) catches them at 0.4 to 0.1 µm.
13. At 8 s every filled or partly filled cell lies at least 2 µm inside the uniform core, in r and in z, in whole cells, on every candidate and conditional row (`jat`, `jsl`, `jaf`, `jsw`); otherwise the row is invalid. The control rows keep V4's margins through check 11. Rule 14A, as for V4's check 13: by accident the crystal could grow into the stretched cells and be under-resolved there, moving `L`, `R0` and `D`; no other check reads the crystal's place against the grid; the check costs one pass over the final state. The 2 µm is V4's margin for `uniform-facet` rows, set there from a measured domain test (V4 check 13). On the probe's rows the 8 s margins are, on `all-top`, 3.20 µm in r on every grid and 4.40, 4.00 and 3.70 µm in z, falling with each halving, and on `slope` 2.80, 2.80 and 3.00 µm in r and 4.40, 4.60 and 4.30 µm in z (lines 324–388). At 0.05 µm `all-top`'s z margin projects to 3.25 µm with its last `L` increment repeated and 3.10 µm with its trend. V4's 3 µm would void `jat-0p05` once `L` passed 7.40 µm, an `L - 4 µm` pair of 20.87% or more, turning a "not converged" into "not read"; 2 µm voids it only past 8.40 µm (38.86%), and `jsl-0p05` past 8.40 µm (52.32%) (`challenge/numerics/margin.log`; `drafter/revise.log`).

*Controls*, each executed (lesson B1; Rules 6 and 9) by module replacement of `stepped.ts` in `negative-controls.test.ts`. Each first runs unmutated on its row, equals the probe and passes the checks it must then fail, and reports the boundary cells its mutation changed at 4 s and 8 s; at zero it is void, not passed.

- `all-top` with the top-terrace test restored, on `jat-0p2` grown to 8 s: must fail checks 3 and 12, as V4's control 1 did. The mutated run grows `v4t`'s crystal, with 6 and 15 stepped cells at 4 s and 8 s (`tt-0p2`, line 459); the unmutated `jat-0p2` crystal has 22 and 16 (line 328).
- `slope` with surface points read without fills, on `jsl-0p4` to 8 s: must fail checks 3 and 12. Rule 14A: the fills lift most facing cells to `g >= 0.1` on every grid (13 of 15 at 8 s at 0.4 µm with the published fills, `probe/gsource-0p4.log`; a proxy of this control changed 17 and 18 cells at 4 s and 8 s, `challenge/numerics/controls.log`), so a dropped fill correction is the likeliest error that leaves the solver running.
- `slope` with the no-barrier `g`, both steps capturing, `(2 x_s t/a) tanh(a/(2 x_s t))`, on `jsl-0p4`: must fail checks 3 and 12.
- `slope` with a walk that does not stop at convex edges, on `jsl-0p4` to 8 s: must fail checks 3 and 12. Rule 14A: check 12 is admitted for another walk among other errors, and neither control above changes a window's membership; as with V4's down-step control, only a membership mutation shows that check 12 sees one. A proxy changed 3 and 4 facing cells at 4 s and 8 s, disagreed with the unmutated copy at 45 of 46 solves and failed check 3 at both states (`challenge/numerics/controls.log`). One test.

**9. Costs, concurrency and the load check.** Probe on this host, Node v24.13.1, six processes then five, not transferable (Rule 11; `probe/runs/batch.status`, `compare.log` lines 315–500): `all-top` 1.11, 11.27 and 134.47 s, `slope` 1.08, 11.19 and 132.17 s, at most 168,916 KiB; `tt-0p1` 140.67 s against V4's 147.42 s. Projected at 0.05 µm: `jat-0p05` 26.7 to 31.4 min, `jsl-0p05` 26.0 to 29.7 min. The controls took 4,928.9 s in V4, `v4t-0p05` 31.3 min (V4 results, "Commands and costs"). The twenty rows: about 2.3 to 2.5 core-hours; check 11, about 7 min more (V4 item 9); each conditional arm, about 0.5 core-hours. January's estimate, about 3 core-hours and under 5 with both conditional arms, lies inside WP4's 100 and the plan's 1,500: WP4's registered rows so far took 4.11 core-hours (V1–V3 148.3 s, V1b 295.8 s, V4 5,118.1 s and V5 9,237.1 s, on their results pages), so January brings WP4 to about 7, at most about 9 (`drafter/revise.log`).

Six processes run at once, each in its own directory: `jat-0p05`; `jsl-0p05`; `v4t-0p05`; `v4u-0p05`; `v4k-0p05`; and the fifteen coarser rows one after another, `jat-0p1` first. *Load check* (the one-hour rule, decision 0064 item 8 as the plan applies it to rosters): when `jat-0p1` ends, its wall time per solve is compared with the probe's 168.5 ms (`at-0p1`, 134.47 s of wall time over 798 solves, lines 345–347), measured under a like load, so the ratio is expected near 1; every 0.05 µm row is projected at 34 min times that ratio. The 34 min, V4's upper estimate for `v4t-0p05`, is kept as a conservative base: it lies above every 0.05 µm projection at the probe's load (at most 32.96 min, `top-terrace` through the probe's engine, line 500; `jat-0p05` at most 31.37 min) and above `v4t-0p05`'s 31.33 min in V4 (`drafter/revise.log`). Above 60 min, a ratio above 1.765, the five 0.05 µm processes are stopped and restart only after a dated plan entry lowers the concurrency or records a resume decision; otherwise no row is expected near an hour, so there is no resume code, and a killed row is rerun. The results page records host, Node version, actual concurrency, each row's wall time and peak memory, and the exact commands.

**10. Execution.** The probe, drafter and challenge folders are committed and pinned with this registration, before any January code, except the monograph page extracts and page image in `challenge/rules/` (`*.txt`, `p213.png`), which are source text and stay out of Git, as the drafter's own were deleted (`drafter/source-check.log`); `lint:rule7` skips `.mts`, `.txt`, `.log` and `.json`, so every committed file is checked with `node scripts/lint-rule7.mjs --file`. The same commit adds F51–F58 to the plan's forecast table (F50 is its last), a Plan changes entry, the transport question to Open questions (introduction), PROGRESS.md's Next step, and this heading's date. Order: `stepped.ts`, the closure, the Newton entry and the per-event `g` with their tests; the harness; check 11's two reruns; the rows; the table; the results page; one non-author review; exact `npm.cmd test`, all at one named commit on a clean tree or in one detached worktree recorded in this plan with its path, purpose and removal condition (Rule 16). The review records its model, shared context, what it re-executed and what it did not check (Rule 10), and before reading code derives the window points and `t` of the down-step, rising-step, mesa and overhang shapes from item 3's text alone; no second review runs without a blocker (Rule 14B). Targets: build and rows by 2027-01-10, the results page for G5 on 2027-01-15.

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

Lines 2 and 3 run as two processes; then lines 4 to 8, and lines 9 and 10 as one process, run as six; line 11 follows when all have ended. `rows` never overwrites a finished file, and rows and table are separate steps (Rule 9). The table reads exactly the eight candidate and twelve control ids, each once, records each consumed record's sha256, and refuses a duplicate, unregistered or missing id, a row from an unclean tree or another commit, and a conditional row whose trigger did not fire; a fired trigger without its rows is reported as owed. A triggered arm's rows run with `--only jaf-…` or `--only jsw-…` into `rows/g`, and line 11 runs again. The table recomputes every number it reports, reading the probe's side from the committed probe records.

**11. Traps** (Rule 2).

| Risk | Known failure | Reread | Check |
|---|---|---|---|
| The estimator built otherwise than item 3 | V4's clause 4 open point, shared by three codings | Item 3; V4 item 2; V4 results, Limits | Check 12 and its walk control; bitwise probe agreement; `stepped.test.ts`; the blind step |
| The note's literal composite order | Zero conductance at `g = 0` | Item 2 | Closure test against `surfaceValue` |
| Existing arms' bytes moved | Controls no longer V4's rows | V4 item 1 | Check 11 |
| A held-out row seen early, or a choice made after it | Forecasts no longer out of sample | Item 7; Rule 6 | Rows after this commit; nothing tuned |
| Newton's balance-gap stall | V4 item 3's signature | V4 item 3 | Its registered remedy |
| A row near an hour | Long non-resumable runs | AGENTS.md, "Execution and common traps" | Item 9's load check |
| A registered output unproduced | Lessons B1, B2 | Lessons B1, B2 | The table's refusal |
| An association written as a mechanism | Lesson E5 | Rule 13 | Item 6's wording; the review |
| Bulk outputs committed | Rule 15 | Decision 0061 | Fields and events stay in `out/` |

**12. Not in this protocol.** A 0.025 µm grid (6.7 to 8.4 hours a row, past the one-hour rule; design note); a second temperature, far field or case; curvature, facet-width dependence and heat (the note's "Not covered"); `v4d-0p1`, and fixed-shape solves on candidate rows; V5's rows; another `x_s`; transport or any rule moving mass along a run (the note's "Not proposed", and the maker's question above); a rule that changes the coefficient of kink or concave cells, which both candidates keep at one, as `top-terrace` does, where `uniform-facet` gives every boundary cell core's facet law ([V4 results](../../evidence/phase10-axisymmetric-v4/README.md)), so no January reading isolates that difference; the estimator readings item 3 leaves unregistered; the 3D oracle, which no January code or run touches; any physical or validation claim.

#### WP4 follow-up protocol: corner cells (registered 2026-12-05, before any follow-up code)

The follow-up asks one question of `solver-axi`: whether kink and concave cells (together, corner cells) at coefficient one carry the non-convergence that separates January's `all-top` from V4's `uniform-facet`. The governing text, verbatim. The Open question after G5: "Both January rules and `top-terrace` keep kink and concave cells at coefficient one, while `uniform-facet`, which gives every boundary cell core's basal law, converges at 8 s only. Register a follow-up question for G6, a rule that changes only the coefficient of kink and concave cells, to see whether that difference carries the non-convergence in this solver? It bears on the 3D oracle, whose rough pixels also take one." The maker's answer, 2026-12-05: "Yes, register it". G5's row: "Unfinished candidates are cut, not extended. A rule that converges is reported to G6 as a numerical finding, not a lead and not a physical identification." G5 was reported on 2026-12-01 and is not reopened: this question's reading goes to G6 on 2027-01-29, through WP7's portfolio review, as a numerical finding. "January item n" is item n of the [January protocol](#wp4-january-protocol-registered-2026-12-01-before-any-january-code); where one holds unchanged this protocol says so and writes out only what changes. The candidate is the author's design (item 2). As for January, kinetics in this solver rest on V1–V3 item 6's 32-cell reading and the item 3 amendment.

A scratch probe ran the candidate at 0.4, 0.2 and 0.1 µm through the harness's own `rows` command with `stepped.ts` replaced by a module (`probe/stepped-corner.mts`, loaded by `probe/register-corner.mts`), and ran no 0.05 µm row (`probe/logs/s1-identity.meta`, `s2-*.meta`). With the replacement switched off it reproduced the committed `jat-0p4`, `jat-0p2` and `jat-0p1` bit for bit (`probe/logs/identity-check.log`, `identity-check-loadref.log`). It is committed with this registration in [`evidence/phase10-axisymmetric-corner/`](../../evidence/phase10-axisymmetric-corner/) (`probe/`, start with `summary.txt`; `drafter/`; `challenge/`, the one challenge, on Claude Sonnet 5.5); its numbers are scratch values. Paths beginning `probe/` or `drafter/` are in that folder; A:n is `probe/logs/analysis.log` line n and D:n `drafter/derive.log` line n. At 8 s the candidate's 0.2 to 0.1 µm pairs of `D`, `L - 4 µm` and `H0 - 4 µm`, 19.79%, 13.15% and -7.26%, lie nearer `all-top`'s (19.96%, 15.44%, -8.13%) than `uniform-facet`'s (4.60%, 0.77%, -4.06%), by 0.16 against 15.19, 2.29 against 12.39 and 0.87 against 3.19 points (A:174–176; D:22–24), and its `D` and `L` increments about doubled at that halving (D:5, 7, 41). No concave cell formed at any solve of the probe's `corner-basal` and `all-top` rows, of `jat-0p05` or of `v4u-0p05` (D:92), so on this case the rule changes kink cells only. Everything here is numerics and development evidence about one lattice rule on one case: no physical claim, no validation claim, no test hook.

**1. Package, repository and records.** January item 1 holds, with these changes.

- *Arm*, in `kinetics.ts`'s `AxiArm`, `AXI_ARM_KINDS` and `validateArm`, recorded in every result: `{ kind: "corner-basal", set: "M1" }`, which accepts set M1 and nothing else. It takes `all-top`'s stepped path (`isSteppedArm`, `steppedLaws`, `solveStepped`, check 5's second start), and every other switch on the arm refuses it by name. The harness's stepped switches take it explicitly, never by fall-through, each with a test: `checks.ts`'s `harnessSteppedOperator` sends every kind but `all-top` to `slope`'s classification, and `table.ts`'s January trajectory and scoring branch on `slope` alone (the challenge, should-fix 1). It adds no constant and no parameter; any new identifier for the attachment coefficient is `alphaHK`-prefixed (Rule 7). `core/src/libbrecht.ts` is unchanged (`d18d3086…`).
- *`solver-axi/src`.* `stepped.ts` gains one export, the corner-basal classification: `allTopClassification`'s result with `TERRACE_LAW_BASAL` on every cell whose class is `TERRACE_KINK` or `TERRACE_CONCAVE`, in a new law array, with runs, top flags and classes unchanged and `all-top`'s result never written. It is a separate export so that item 8's module replacement reaches it. `newton.ts`'s `steppedProblem` gains a branch, `all-top`'s with that export in place of `allTopClassification`; `terraceAreaFactors` is unchanged, so kink and concave cells keep the window `F`. `allTopClassification`, `solveNewton`, `solveTopTerrace` and `solveStepped` keep their bytes, as do every existing arm's arithmetic in `growth.ts` and V5's start-fill code; `growth.ts` admits the new arm where it admits `all-top`, and `index.ts` exports the new function. The source still imports only `@vcc/core` and its own files.
- *Harness `verification/axisymmetric/`.* `--set corner` for `list`, `rows` and `table` in `main.ts`, the table taking `--regression`, `--regression-v1b`, `--regression-v4` and a new `--regression-jan`; the roster, item 6's readings, the copy of item 2 and the table in `cases.ts`, `measures.ts`, `checks.ts` and `table.ts`. Existing commands and outputs are unchanged.
- *Tests.* In `solver-axi/test/stepped.test.ts`: hand-built shapes, a staircase with kink cells and a one-cell slot two cells deep, whose upper cell is concave and lower cell a kink, on which kink and concave cells take the basal law with the window `F`, facing cells `all-top`'s law with `F = 1`, and `allTopClassification`'s result is unchanged bit for bit; the arm's validation; `fcb-0p4`'s probe run. Item 8's control goes in `negative-controls.test.ts`. Harness tests mark constructed records: each isolation outcome and an exact tie, pairs of exactly 5% and 4.999%, `D <= 0`, no corner cell. Tests go in existing files, so the `solver-axi` floor in `runner/test/suite-integrity.test.ts` stays at 11; a new file would raise it to 12.
- *Records.* Rows go to the ignored `out/phase10-axisymmetric-corner/` with January's field and events files, the field file in January's layout (item 7), and a committed row record as January's. Fields and events are bulk claim inputs under decision 0061: they stay in `out/` until this worktree's NAS closeout, which publishes them with January's as external evidence bound to this plan and decision 0063; the reruns' files equal committed digests (check 11). The table, row records, logs, receipt, review and results page go to `evidence/phase10-axisymmetric-corner/`, pinned in `evidence/MANIFEST.json`.

**2. The candidate**, the author's design (*design*).

- *`corner-basal`*: `all-top` (January item 2), except that kink and concave cells take core's M1 basal law at their own surface value, by V1b item 2's closure, with the window `F` they have under `all-top`. Every other cell, law and area factor is `all-top`'s: facing cells of either sense take their facing's M1 law with `F = 1`. `F` follows the class, never the law. In `steppedProblem`'s `all-top` branch corner cells carry `TERRACE_LAW_ONE`; the candidate sets `TERRACE_LAW_BASAL` on cells whose class is `TERRACE_KINK` or `TERRACE_CONCAVE` and changes nothing else, as `probe/stepped-corner.mts` does: one matched code change from `all-top`.
- *Why the basal law.* `uniform-facet` (V4's `v4u`) gives every boundary cell core's M1 basal law with the window `F`, so on kink and concave cells `corner-basal` takes exactly `uniform-facet`'s law and `F`. It therefore sits one matched change from `all-top`, the corner cells' law, and still differs from `uniform-facet` in two ways: `F = 1` on facing cells and the prism law on prism-facing cells. The prism law on corner cells would be as much "not one" but matches neither arm (item 5).
- *An isolation of a lattice rule.* The basal law on corner cells is this plan's isolation device, not a sourced law for kink or concave sites; nothing here says how molecules attach at kinks on ice.
- *Kinetics from core.* Core's M1 basal law enters unchanged, assigned to a lattice class as `top-terrace` and `all-top` assign their facet laws, within decision 0063 item 3's "imports attachment kinetics unchanged from `core/`"; nothing is amended. No parameter is frozen, so Rule 12 asks no new source check; M1's is V1b item 1's.
- *Concave cells.* The rule covers them, but none formed at any of the 8,780 solves read on this case under `corner-basal`, `all-top` and `uniform-facet`: 1,025 `corner-basal` and 1,033 `all-top` solves at 0.4 to 0.1 µm (A:257, 259), 3,296 of `jat-0p05` and 3,426 of `v4u-0p05` (D:65–66, 92; each events file's sha256 equals its committed row record's). Unless one forms on `fcb-0p1` or `fcb-0p05`, the rule acts on kink cells only (item 6, *Scope*).

**3. Readings the build follows.** January item 3's *Engine* holds; its other bullets are `slope`'s and do not apply. The corner-basal classification is computed once per event from that event's occupancy, before the solve, as `all-top`'s is; it reads no fill and no field. Corner cells carry law code `TERRACE_LAW_BASAL` (1), as in the probe's field files, so the field file's law arrays are the probe's (item 7).

**4. Solver and growth.** January item 4 holds. A corner cell's uptake is now V1b's convex nondecreasing closure with the window `F` in place of the linear coefficient-one closure, so V4 item 3's convexity argument carries. The start cylinder has no corner cell, so there `corner-basal` is `all-top` and check 5's two starts are `jat`'s: the probe's uptake agreement equals `all-top`'s, 5.02e-12, 5.89e-12 and 1.17e-12 (A:6, 13, 20 against A:52, 59, 66). The probe met V4 item 3's limits at every solve, in at most 6 Newton steps, with a largest outer measure of 9.927e-12 and a largest balance of 9.875e-10 (D:11–13).

**5. Roster.** January item 5's case, unchanged: -5 C, 101325 Pa, `sigma_inf` 0.01, `X0` 0.1427 µm, M1, the cylinder of radius 2 µm and half-length 4 µm, V4 item 2's grids at `h` 0.4, 0.2, 0.1 and 0.05 µm (`0p4` to `0p05`); every row grows to 8 s with a 4 s readout.

- *Candidate:* `fcb-<h>` (`corner-basal`), four rows. `fcb-0p05` is held out until this registration is committed.
- *Reruns at the follow-up's commit:* January's eight candidate rows, `jat-<h>` and `jsl-<h>` (`rows --set jan`), and V4's twelve control rows, `v4t-<h>`, `v4u-<h>` and `v4k-<h>` (`rows --set v4`); check 11 makes every rerun number the committed one. `v4d-0p1` is not rerun.
- *No conditional arm.* The probe's `corner-prism`, the prism law on corner cells, would ask whether the law or only "not one" matters, and the probe does not support it. Its 0.1 µm row already sits at check 13's 2 µm in z, and its `L` increments, 0.8028 and 0.8906 µm, put `L` at 9.26 to 9.36 µm at 0.05 µm (A:44, 116, 196), past the 8.40 µm check 13 allows (D:53), so its finest row would read "not read" and the contrast could not be made on V4's grid. It also grows one-cell rims and concave slots: 65 one-cell rim cells and 54 concave cells at 8 s on 0.1 µm (A:44, 47).

Twenty-four registered rows, none conditional.

**6. Readings and the reading for G6.** January item 6's measures, pairs, increments and orders, from the harness's `measures.ts`, unrounded; growth pairs on `L - 4 µm`, `R0 - 2 µm` and `H0 - 4 µm`.

- *Precondition:* on each of `fcb-0p1` and `fcb-0p05`, `D` at 8 s is positive and some kink or concave cell exists at some solve between 4 and 8 s, read as January's build reads that window (the solves starting in [4, 8] s). Otherwise `corner-basal` reads "not read (not exercised)". The probe's `fcb-0p1` has `D` 2.04606 µm and a kink cell at every solve between 4 and 8 s (D:7, 60).
- *Converged, labels, not read and grid error:* January item 6, unchanged. Each of `L`, `R0` and `D` at 8 s must differ between 0.1 and 0.05 µm by under 5% of its 0.05 µm value; "passes V4's test, growth not converged" and "at 8 s only" attach as there, and `slope`'s labels do not apply; any `fcb` row with a named failure, a refusal or a failed check reads "not read", and V4 item 6's control clause on `v4k` holds through check 11; the grid error is measured, not extrapolated.
- *Isolation reading.* `corner-basal` differs from `all-top` by the corner cells' law alone, a matched code change. Each of its 0.1 to 0.05 µm pairs at 8 s of `D`, `L - 4 µm` and `H0 - 4 µm` is called nearer `all-top`'s (`jat`: 16.13%, 13.10%, -7.03%) or `uniform-facet`'s (`v4u`: 3.47%, 0.73%, -2.95%) by January's rule, the smaller absolute difference in percentage points between unrounded pairs, an exact tie called neither (midpoints 9.80%, 6.92% and -4.99%; D:16–18). All three nearer `uniform-facet`'s reads "like uniform-facet": in this implementation, on this case, giving kink and concave cells core's M1 basal law in place of coefficient one moves the three pairs to `uniform-facet`'s side, the effect of one matched code change. All three nearer `all-top`'s reads "like all-top": that replacement does not move them, and `uniform-facet`'s other two differences stay untested. Anything else reads "mixed", with each call. The isolation reading concerns the nearness of pairs and never stands in for the converged test: "like uniform-facet" beside "not converged" says that the pairs moved, not that `corner-basal` converges, and the results page states both together. The reading is made only when `corner-basal` is read, on the reruns' pairs, which check 11 makes January's. The probe's 0.2 to 0.1 µm pairs, against the same arms' 0.2 to 0.1 µm pairs, would read "like all-top" (D:22–24). "Like all-top" concerns pairs, not values: at 0.1 µm and 8 s `D` is 2.04606 µm under `corner-basal` and 2.25765 µm under `all-top` (D:7; A:65).
- *G6's reading:* `corner-basal` "converged" with its labels, "not converged", or "not read" with its reason, beside its grid error and the isolation reading; the reruns are reported by January's rules, not as candidates. It goes to G6 as a numerical finding about one lattice rule in `solver-axi`, beside January's: not a lead and not a physical identification. A converged rule reaches the 3D oracle only through a new decision record.
- *Scope.* Grid agreement of one rule on one case, temperature and far field: no reference error, no transferred mark (Rule 11), no physical claim. The isolation reading is one matched code change's effect in this implementation, not a mechanism (Rule 13); it says nothing about attachment at kinks on ice, nor about the 3D oracle's rough pixels, which no follow-up code or run touches. If no concave cell forms on `fcb-0p1` and `fcb-0p05`, the results page says that every reading concerns kink cells only. Every reading concerns one replacement law, core's M1 basal law: whether the corner cells' coefficient matters under another law stays open, and the probe's unregistered `corner-prism` already moved `D` at 0.1 µm and 8 s by a different amount, to 3.97073 µm against `corner-basal`'s 2.04606 µm (`probe/summary.txt`, section 4) and `all-top`'s 2.25765 µm (January's `jat-0p1`).
- *Reported, not deciding:* the 4 s pairs, `V` and `Rmax`; kink and concave cells per solve, time-weighted over 4 to 8 s, at 4 s and 8 s, their largest count and share of boundary cells, and the solves between 4 and 8 s with none; the corner cells' coefficient and surface value at each published state (smallest, mean, largest), from the copy's closure; January item 6's rim top (width in cells and µm, its outer cell's surface value), stepped cells, one-cell features, law switches by V4's classification and by the arm's own law, and basal-down and prism-in cells.

**7. Probe agreement and forecasts.** *Probe agreement*, an implementation check: `fcb` at 0.4, 0.2 and 0.1 µm equal the probe's `corner-basal` records (`probe/corner-basal/jat-<h>.row.json`) bit for bit in `L`, `R0`, `D`, `H0` and `V` at 4 s and 8 s, the solve and completion counts, Newton steps, inner iterations, restarts, the largest outer measure and balance, and the field file's sha256 and bytes, `8b7216c9…`, `a1ded494…` and `e0b9ba0f…` (D:11–13), which pin both published states and both start fields. The probe's records carry `jat` ids and the `all-top` arm, because the probe replaced the module beneath an unchanged arm (`probe/summary.txt`, section 1; the row records' `arm`); for the same reason its events files' headers differ from the registered rows', so events files are not compared, and they stay out of Git (item 10). Equality is expected: the probe's two `corner-basal` processes agree bit for bit (A:205–207), and its identity switch reproduced the committed `jat` rows. A difference above 1e-6 relative, or any digest difference, is diagnosed before the table is read, both values reported. For these probe-known rows decision 0063 item 7's "A forecast is recorded before each run" is met by the probe's values, which this check tests; for the twenty reruns, by the committed values, which check 11 tests.

*Forecasts*, written before any follow-up code, cover only what no scratch run has seen: `fcb-0p05`, the isolation reading and the twenty-four rows' cost. January item 7's rule holds: a forecast hits only when every clause holds on every row it names, a row counting only when every growth solve it reports converged; otherwise it misses, with the count of clauses inside. Ranges are inclusive, "under" strict, "or more" inclusive; values unrounded at 8 s; pairs from 0.1 to 0.05 µm. A forecast on a row cut at item 10's date closes as not tested, and F61 also when the isolation is not read. F63 sums the twenty-four rows' wall times, stopped attempts included, and a load-check stop (item 9) misses its first clause. "Repeat" means the next increment equals the last; "trend", the last times its ratio to the one before. Arithmetic: `drafter/derive.mts`, output `drafter/derive.log`.

| # | Forecast | Conf. | Basis |
|---|---|---|---|
| F59 | `corner-basal` reads "not converged": its `D` pair between 0.1 and 0.05 µm at 8 s is 5% or more | 90% | Increments 0.2070 and 0.4050 µm (D:7); a pass needs the next between -0.0974 and 0.1077 µm, at most 0.266 of the last (D:29). At its finest pair each January arm's last `D` increment was 0.781 (`v4u`) to 1.884 (`slope`) times its predecessor (D:37–40). The repeat gives 16.52% (D:45) |
| F60 | `fcb-0p05`'s pairs at 8 s: `D` 10% to 30%, `L - 4 µm` 8% to 24%, `H0 - 4 µm` -12% to -3% | 55% | Admit 0.561 to 2.165, 0.661 to 2.401 and 0.401 to 1.477 times the last increments (0.4050, 0.3567 and -0.0483 µm; D:7–9, 45–47). Repeats give 16.52%, 11.62% and -7.82%, trends 27.91%, 22.41% and -8.54% (D:45–47); on `all-top` the repeats gave 16.64%, 13.38% and -8.84% against January's measured 16.13%, 13.10% and -7.03% (A:198–200). Both are admitted, because `corner-basal`'s last `D` and `L` increments grew 1.956 and 2.195 times (D:41), while every January arm's but `slope`'s shrank at its finest pair (D:37–40). The `H0 - 4 µm` range reaches down to 0.401 of the last because that increment fell to 0.493 of its predecessor at 4 s (D:42). A hit puts `D` and `L - 4 µm` nearer `all-top`'s than `uniform-facet`'s (D:16–17) |
| F61 | The isolation reading is "like all-top" | 60% | At 0.2 to 0.1 µm all three pairs lie nearer `all-top`'s, by 0.16 against 15.19, 2.29 against 12.39 and 0.87 against 3.19 points (D:22–24). A call moves to `uniform-facet` only if the next increment falls under 0.549 (`D`), 0.565 (`L - 4 µm`) or 0.655 (`H0 - 4 µm`) of the last (D:32–34). At its finest pair no January arm's last increment fell under 0.781 (`D`), 0.912 (`L`) or 0.705 (`H0 - 4 µm`) of its predecessor (D:37–40), but `corner-basal`'s `H0 - 4 µm` increment fell to 0.493 at 4 s (D:42), so that call is the likeliest to move |
| F62 | `fcb-0p05`: no concave cell at any solve, a kink cell at every solve between 4 and 8 s, and 15 to 40 kink cells a solve, time-weighted over 4 to 8 s | 80% | No concave cell at any of 8,780 solves of the probe's `corner-basal` and `all-top` rows, `jat-0p05` and `v4u-0p05` (D:92), and a kink cell at every solve between 4 and 8 s on each (D:58–66). Kink means 4.364, 6.382 and 11.934 (ratios 1.462 and 1.870); `all-top`'s rose 2.165 times from 0.1 to 0.05 µm, to 34.468 (D:58–67). The band admits 1.257 to 3.352 times the 0.1 µm mean (D:67) |
| F63 | Every registered follow-up row takes under one hour, and the twenty-four under 4 core-hours | 85% | Item 9: about 2.99 to 3.15 core-hours at January's and the probe's loads (D:82); every row could take 1.27 times as long and the twenty-four stay under 4 (D:84); January's longest row took 33.40 min (D:78) |

**8. Checks and controls.** January item 8 holds on `fcb` rows, `corner-basal` in place of `all-top`, except as follows; on the reruns January's and V4's checks hold through check 11. The table refuses to assemble while any registered row, reading, check or control result is missing (lessons B1, B2).

- *Checks 2, 3, 7 and 12* read the harness's copy of the new law, written from item 2 with no runtime import from `solver-axi`: January's `all-top` classification, the basal law on kink and concave cells, `F = 1` on facing cells and the window `F` on kink and concave cells, `F` read from the class. All four need it: scored with `all-top`'s copy, the probe's `corner-basal` rows fail checks 2, 3 and 12 (operator entries or row sums off by 0.65 to 0.88, outer measures 4.460e-2 to 5.704e-2 against 1e-11, 3 to 18 law disagreements a state) while passing checks 1, 5, 7, 8 and 13 (`probe/logs/score.log`, lines 7 to 21). Check 7 reads `F = 1` on facing cells and the window `F` on every kink and concave cell; at the probe's published states no such cell has `F = 1` (D:68).
- *Check 5* is January's; on `fcb` rows the start body is `jat`'s (item 4).
- *Check 11.* After the follow-up code the table refuses to assemble unless the rerun V1–V3 (46) and V1b (20) rows' field digests, V4's twelve control rows' field and events digests, and January's eight candidate rows' field and events digests equal the committed ones, on the pinned Node: the twenty records January's table consumed (`evidence/phase10-axisymmetric-jan/table.json`, `consumed`) and the 66 of `evidence/phase10-axisymmetric-v1/rows/` and `evidence/phase10-axisymmetric-v1b/rows/`. Rule 14A, for January's eight: by accident the new branch could write `all-top`'s law array, which the new export copies, or move `steppedProblem`'s `slope` path; then `jat`'s pairs, which the isolation reads, or January's `slope` reading, which goes to G6 beside this one, would no longer describe this commit. January's check 11 covers neither arm and probe agreement covers `fcb` only; the eight rows cost about 1.11 core-hours (D:93) and the check one digest comparison per row. A refusal is diagnosed and recorded before anything reruns, and nothing is tuned (V4 item 6). V5's rows are not rerun, as in January.
- *Check 12*, on `fcb` rows: the copy's classes and laws equal the solver's on every boundary cell of every published state, and `all-top`'s runs equal the solver's at every solve, each occupancy rebuilt from the recorded completions (January's).
- *Check 13*, January's 2 µm in r and z on `fcb` rows. The probe's 8 s margins are 3.20 µm in r on every grid and 4.00, 4.00 and 3.60 µm in z (A:7, 14, 21). It voids `fcb-0p05` only past `L` 8.40 µm, an `L` pair of 20.10% and an `L - 4 µm` pair of 38.36%, 4.73 times the last `L` increment; the repeat and trend leave about 3.30 and 2.90 µm (D:52–55).
- Checks 1, 8 and 9 are January's (V4's, `stepped.ts` reached from `index.ts`); checks 4, 6 and 10 do not apply.

*Control*, executed (lesson B1; Rules 6 and 9) by module replacement of `stepped.ts` in `negative-controls.test.ts`: `corner-basal` with kink and concave cells restored to coefficient one, on `fcb-0p2` grown to 8 s, must fail checks 3 and 12. It first runs unmutated on its row, equals the probe and passes every check, and reports the boundary cells its mutation changed at 4 s and 8 s; at zero it is void, not passed. The mutated run is `all-top`: it grows `jat-0p2`'s crystal, whose 6 and 9 kink cells at 4 s and 8 s each carry a law the copy sets to basal (D:73). The probe saw the mirror image: `fcb-0p2` scored with `all-top`'s copy fails check 3 (5.494e-2 and 5.023e-2) and check 12 (5 and 6 law disagreements) (`probe/logs/score.log`, lines 12 to 15). Rule 14A: the likeliest error that leaves the solver running is a branch that returns `all-top`'s laws, making every `fcb` number `jat`'s while check 11 passes; probe agreement sees it at 0.4 to 0.1 µm, and at 0.05 µm only checks 3 and 12 do; one test. A control that restores only concave cells would change no cell on these grids (item 2), so none is registered.

*Second control*, by the same module replacement: `corner-basal` with `F = 1` on kink and concave cells, on `fcb-0p2` grown to 8 s, must fail checks 7 and 3, first running unmutated as above and void at zero changed cells. Rule 14A: the traps table's first risk, `F` read from the law rather than the class, is the one error the first control cannot show check 7 seeing, and on the probe's rows check 7 passes under `all-top`'s copy (`probe/logs/score.log`), so no executed control yet shows check 7 sees it (the challenge, should-fix 2); one test.

**9. Costs, concurrency and the load check.** Probe on this host, Node v24.13.1, eight processes at once (7.74 on average during the 0.1 µm row), not transferable (Rule 11; A:11, 18, 25): `fcb` 1.54, 12.78 and 134.02 s at 0.4, 0.2 and 0.1 µm, at most 224,448 KiB (D:76). Projected at 0.05 µm by five routes, 23.4 to 32.5 min (D:77; A:232–239); on `all-top` the same routes gave 23.2 to 31.7 min against January's measured 30.15 min (A:247–254). January's twenty rows took 9,224.6 s, the longest `v4t-0p05` 2,003.9 s (D:78–79), and check 11's two regressions 147.3 and 294.7 s (D:81). The twenty-four: about 2.99 to 3.15 core-hours, 3.12 to 3.27 with the regressions (D:82), the four `fcb` rows 0.43 to 0.58 of it (D:83). WP4's registered rows go from 6.80 to about 10 core-hours (D:86), inside WP4's estimate of 100 and the plan's 1,500.

Seven processes run at once, each in its own directory: `fcb-0p05`; `jat-0p05`; `jsl-0p05`; `v4t-0p05`; `v4u-0p05`; `v4k-0p05`; and the eighteen coarser rows one after another, `fcb-0p1` first. That is six 0.05 µm rows at once, one more than January ran; the probe ran eight processes at 0.4 to 0.1 µm, at 0.973 to 1.020 times January's per-solve cost at 0.1 µm (A:254), but no 0.05 µm row. January's largest peak, 568,056 KiB (`jsl-0p05`), puts seven processes under 4 GiB (D:80), of the host's 63.35 GiB (`evidence/phase10-axisymmetric-jan/logs/host.txt`). *Load check* (January item 9): when `fcb-0p1` ends, its wall time per solve is compared with the probe's 169.0 ms (134.02 s over 793 solves; D:76), measured under a like load, so the ratio is expected near 1; every 0.05 µm row is projected at 34 min times that ratio. The 34 min, January's base, lies above every projection for `fcb-0p05` (at most 32.49 min) and above January's longest 0.05 µm row (33.40 min) (D:77–78, 85). Above 60 min, a ratio above 1.765, the six 0.05 µm processes are stopped and restart only after a dated plan entry lowers the concurrency or records a resume decision; otherwise no row is expected near an hour, there is no resume code, and a killed row is rerun. The results page records host, Node version, actual concurrency, each row's wall time and peak memory, and the exact commands.

**10. Execution.** The probe, drafter and challenge folders are committed and pinned with this registration, before any follow-up code, except the probe's 52 field and events files, 142,624,944 bytes (D:89), and the challenge's identity rerun's field and events files: bulk outputs under decision 0061, declared scratch, whose sha256 and bytes are in the 26 committed row records. The `corner-basal` ones are what item 7 reproduces; the replicates and reruns equal their primaries or the committed January rows (A:205–210, 213–224; `probe/logs/identity-check.log`). `lint:rule7` scans no `.mts`, `.txt`, `.log`, `.meta` or `.json` file, and `node scripts/lint-rule7.mjs --file` skips them too: on a one-line fixture that uses the banned stem as an identifier it exits 1 for `.ts`, `.mjs` and `.sh` and 0 for those five (`drafter/lint-check.log`), so January's `--file` check of such files could find nothing. Every committed file of those types is therefore checked by a whole-word scan for the two banned stems (`drafter/lint-check.mjs`), the rest by `--file`. The same commit adds F59–F63 to the plan's forecast table (F58 is its last), a Plan changes entry, a Tried and rejected entry for `corner-prism` (item 5), the Open question's answer, PROGRESS.md's Next step and this heading's date. Order: the arm, the export and `steppedProblem`'s branch, with their tests; the harness; check 11's two regressions; the rows; the table; the results page; one non-author review; exact `npm.cmd test`; all at one named commit on a clean tree, or in one detached worktree recorded in this plan with its path, purpose and removal condition (Rule 16). The review records its model, shared context, what it re-executed and what it did not check (Rule 10), and before reading code derives the classes, laws and `F` of the staircase and one-cell slot shapes from item 2's text alone; no second review runs without a blocker (Rule 14B). Targets: build and rows by 2027-01-15; the results page by 2027-01-22, for WP7's portfolio review and G6 on 2027-01-29. A row unfinished by 2027-01-22 is cut, not extended, and reads "not read (unfinished)".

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

Lines 2 and 3 run as two processes; then lines 4 to 9, and lines 10 to 12 as one process, run as seven; line 13 follows when all have ended, and line 14 after it with no tracked edit during it. `rows --only` runs its rows in the list's order, so `fcb-0p1` runs first in line 10 and ends first, as `jat-0p1` did in January. `rows` never overwrites a finished file, and rows and table are separate steps (Rule 9). `rows --set corner` runs `fcb` rows only and refuses January's and V4's ids by name. The table reads exactly the four candidate, eight January and twelve control ids, each once, records each consumed record's sha256, and refuses a duplicate, unregistered or missing id and a row from an unclean tree or another commit. It recomputes every number it reports, reading the probe's side from the committed probe records (`fcb-<h>` against `probe/corner-basal/jat-<h>.row.json`).

**11. Traps** (Rule 2).

| Risk | Known failure | Reread | Check |
|---|---|---|---|
| `F` taken from the law, not the class | `all-top`'s harness copy sets `F = 1` wherever the law is a facet law (`verification/axisymmetric/checks.ts`, line 2893), which under `corner-basal` would put `F = 1` on every corner cell; none has it at the probe's states (D:68) | Item 2 | Check 7, with the copy written from item 2; bitwise probe agreement |
| `all-top`'s law array written in place | `jat` rows move, and the isolation reads a moved comparator | Item 1 | Check 11 on January's rows; `stepped.test.ts` |
| A new arm kind falling through a switch | `checks.ts` sends any kind but `all-top` to `slope`'s classification | Item 1 | A test per switch; checks 3 and 12 |
| A path that leaves corner cells at one | Every `fcb` number `jat`'s | Item 2 | Probe agreement; the control; checks 3 and 12 |
| Existing arms' bytes moved | Reruns no longer the committed rows | January item 1 | Check 11 |
| Reading coarse pairs | `D`'s pair is 12.62% against `all-top`'s 25.00% at 0.4 to 0.2 µm, but 19.79% against 19.96% at 0.2 to 0.1 µm (A:104, 132) | Item 6 | Item 6 reads the 0.1 to 0.05 µm pairs only |
| A held-out row seen early, or a choice made after it | Forecasts no longer out of sample | Item 7; Rule 6 | Rows after this commit; nothing tuned |
| Newton's balance-gap stall | V4 item 3's signature | V4 item 3 | Its registered remedy |
| Six 0.05 µm rows at once | Long non-resumable runs | AGENTS.md, "Execution and common traps" | Item 9's load check |
| A registered output unproduced | Lessons B1, B2 | Lessons B1, B2 | The table's refusal |
| A Rule 7 check that scans nothing | `--file` skips `.mts`, `.txt`, `.log`, `.meta` and `.json` (`drafter/lint-check.log`) | Rule 7 | Item 10's whole-word scan |
| A lattice rule read as kink physics, or an association as a mechanism | Lesson E5 | Rule 13 | Item 6's wording; the review |
| A kink-only reading reported as kink and concave | Lesson E1 | Item 6, *Scope* | Item 6's corner-cell readings |
| Bulk outputs committed | Rule 15 | Decision 0061 | Fields and events stay in `out/`; the probe's are declared scratch |

**12. Not in this protocol.** A 0.025 µm grid; a second temperature, far field or case; `v4d-0p1`, fixed-shape solves and V5's rows (January item 12); a conditional arm, `corner-prism` among them (item 5), or any other law on corner cells; `uniform-facet`'s other two differences from `all-top`, the window `F` and the basal law on facing cells, alone or with the corner law; `slope` with the corner law; transport or any rule moving mass along a run (Open questions); the 3D oracle, which no follow-up code or run touches; a new G5 reading; any physical or validation claim.

### WP5 — Resolved science on the axisymmetric solver (Dec 28 to Jan 22)

**Dropped by name at G4, 2026-12-01.** V4 read "not converged", so, as the WP4 list and decision
0063's Consequences state, the main January science does not happen: 5a to 5d below are dropped
by name, F10 to F12 close as not tested, and G5 reads January's question instead (Plan changes).
The text below is kept as registered.

Each comparison starts with a one-page fairness check: does the solver represent what the
experiment did. A comparison that fails is dropped by name, not approximated.

- [ ] 5a Levitation with facets (to Jan 3): rerun the sixteen histories from a ball seed. Check:
      scores beside the WP2 sphere bracket.
- [ ] 5b Hollow history (to Jan 15): onset map at -4, -5 and -6 C and 1, 2, 4, 8 and 16%
      supersaturation; step-down experiment against a control grown at the lower value throughout,
      compared at matched mass; deciding pair repeated on a grid twice as fine. Check: the survival
      range in percent supersaturation with its grid error.
- [ ] 5c Supported plates at -15 C (Jan 4 to Jan 15): two crystals, recorded supersaturation
      schedule, arms M1 and no-dip. A third arm, edge-width-dependent, fitted on one crystal and
      tested on the other, is a new scientific intervention that decision 0063 does not name: it
      runs only under its own decision record, as a labelled fitted rule with no physical
      identification, or it is dropped by name. The fairness check settles vapor source geometry and the substrate's thermal
      role first. Check: scores per arm, or the named drop.
- [ ] 5d Needles at -5 C (Jan 11 to Jan 22), only if WP6 passes. Check: scores, or the named drop.

### WP6 — Latent heat in the axisymmetric solver (Dec 28 to Jan 10)

**Dropped by name at G4, 2026-12-01,** with WP5: January holds only the WP4 list's one question,
and WP6's first use was 5d's needles. The step below is kept as registered.

- [ ] Temperature field in air with surface heating from growth; conduction into a substrate or
      along a needle as options. Check: a growing sphere with heat matches the exact resistance
      form used in Phase 9 within 2%.

### WP7 — Write-ups, outside drafts and portfolio review (Jan 15 to Jan 31)

**Started early, 2026-12-05,** once every package feeding the review had closed (Plan changes).

- [x] Results page per package, written as each package closes. Check: each page committed and
      pinned in `evidence/MANIFEST.json`. Checked 2026-12-05: the twelve pages of the closed
      packages (WP1, WP1b, WP2, WP3, V1 to V3, V1b, V4, V5 and the G4 review, January, the
      corner-cell follow-up and the closure probe) are tracked and pinned. Open until WP0 closes;
      WP5 and WP6 were dropped at G4 and WP8 is closed, so they owe no page. Done 2026-12-06:
      lead 2's read and K5 have their pinned pages, and WP0's
      [page](../../evidence/phase10-wp0-fine-endpoints-v1/README.md) is committed and pinned with
      its results. Lead 1's blocks A and B read has its
      [page](../../evidence/phase10-lead1-blocks-ab-v1/README.md) too, pinned with its results.
- [x] Portfolio review in the form the Phase 10 criterion requires, for the maker on Jan 29.
      Check: review committed by 2027-01-29. Done 2026-12-05, early:
      [portfolio review](../reviews/phase10-portfolio-review-g6.md), with its one non-author
      [review](../reviews/phase10-portfolio-review-g6-review.md); amended if a later result or a
      maker decision changes a lead before G6. Amended four times on 2026-12-06: for lead 2's
      saved-field read, the levitation-conditions correction, WP0's missed prediction and lead
      1's blocks A and B.
- [x] Two drafts for the maker to send or not: the Eq. 3.35 misprint note for the monograph's
      author, and the levitation comparison with shape questions for the group that measured it.
      Check: drafts exist; nothing is sent by an agent. The Eq. 3.35 note exists since 2026-12-05
      ([draft](../drafts/eq-3-35-erratum-note.md)). The owed correction of the 2020 conditions
      is recorded since 2026-12-06
      ([correction](../../research/phase10-levitation-conditions-correction.md)). Done
      2026-12-06, early: the [levitation note](../drafts/levitation-comparison-note.md) is
      drafted too. Nothing is sent; whether either is sent, and by whom, is yours (Open
      questions).
- [x] Lead 2's saved-field read, for G6 (the maker, 2026-12-05: "Yes, register it"). Check: the
      [protocol](#wp7-lead-2-protocol-saved-field-read-registered-2026-12-05-before-any-read-code)
      committed before any read code; harness and read by 2027-01-15; one results page and one
      non-author review by 2027-01-22; the portfolio review's lead 2 amended before G6 on
      2027-01-29. Done 2026-12-06, early. The protocol was registered at `a4273e2`, the harness
      committed at `e8de7e7` and the read run at `704919a`
      ([results](../../evidence/phase10-lead2-saved-field/README.md)). Its one non-author
      [review](../../evidence/phase10-lead2-saved-field/review.md) found no blocker (`6beb9c1`).
      Exact `npm.cmd test` passed at `6beb9c1`, and the portfolio review's lead 2 was amended
      the same day.
- [x] Lead 1's blocks A and B read, for G6 (the maker's standing direction, 2026-12-06). Check:
      the [protocol](#wp7-lead-1-protocol-central-filling-blocks-a-and-b-registered-2026-12-06-before-any-block-a-or-b-result-is-read)
      committed before any block A or B result is read; then the read, one results page and one
      non-author recomputation by 2026-12-08, and the portfolio review's lead 1 amended the same
      day. Registered 2026-12-06. Done 2026-12-06: the protocol was committed at `f9e492e` and
      the scorer at `c18f1aa`, before it read any output; block A's prediction is missed and
      block B's is met ([results](../../evidence/phase10-lead1-blocks-ab-v1/README.md)). Its one non-author recomputation matched all
      1,124 values it compared and found no blocker, and the portfolio review's lead 1 was
      amended the same day.

#### WP7 lead 2 protocol: saved-field read (registered 2026-12-05, before any read code)

The read asks one question of the saved boundary snapshots behind lead 2, the cold core/tip lag: at the registered tip stages, does the tip side carry more present kinetic demand per open cell than the lagging rings inside it, and is the difference between their open cells mostly vapor or mostly conductance? The governing text, verbatim. The C1 findings ([`findings.md`](../../evidence/hil-results-review-2026-11-11/cold/findings.md), lines 86-88): "The next low-cost analysis is to use the saved boundary snapshots near the registered tip stages to compare local solved vapor, kinetic coefficients and fill demand on tips versus lagging rings. This can distinguish candidate explanations before another expensive fine-grid run." The Open question: "Register it now and run it before G6, or leave it named and unrun?" The maker's answer, 2026-12-05: "Yes, register it". The [portfolio review](../reviews/phase10-portfolio-review-g6.md), lines 182-186, names the read as lead 2's next discriminating experiment and goes on: "Then, if it points to attachment, an unregistered shared-geometry intervention (October 21, lines 67-69)." The reading reaches G6 on 2027-01-29 through an amended portfolio review.

The read opens saved files and grows nothing: no new solver behavior, growth run, GPU or v7 (`balance-hv-facet-v7` refuses these rows' options). The oracle's default path, existing checkpoints, archived evidence, `core/src/libbrecht.ts` (`d18d3086…`), `runner/src/phase9-dbt-model.ts` and Phase 9's protocol and evidence are untouched. Everything here is development evidence about one implementation, the runner's `aggregate-hv-g1h1-v6` (`runner/src/post-phase10-discovery.ts` line 262): an accounting of saved demand, not a mechanism (Rule 13) and not a validation claim. Phase 7 stays on hold. This protocol is committed before any read code exists and before any snapshot cell value is read. One challenge reshaped items 3 to 7 and 9 before registration, and five verifiers then checked its citations, numbers and logic (Plan changes).

*Known before the read* (C1's `summary.json` and `findings.md`; October 18's [`cold-summary.json`](../../evidence/hil-results-review-2026-10-18/cold/cold-summary.json); the main session's listing, item 1, which the read re-derives):
- *Prism-enabled rows are read at entries.* Coarse prism-only's and both's stage snapshots are their stage entries: e17 (cycle 330; tip 8, core 6, extent 17) and e19 (412; tip 9, core 7, extent 19). h1-prism-only and h1-both take e33 at their tip-16 entries (cycles 670 and 668; gap 4) and e37 at their tip-18 entries (794 and 792; gap 5). After a tip-8 or tip-16 entry the next snapshot is the tip-9 or tip-18 entry, and coarse e21 is at tip 10, so these rows' tip-8 and tip-16 plateaus, and the coarse tip-9 plateaus, have no saved field after entry.
- *Thick.* h3-prism-only has no tip-16 snapshot: e33 (cycle 675) precedes its entry at 720, and e37 (5.016 s) follows its plateau's end, 4.4378 + 0.5711 = 5.0089 s (its own plateau sets the thick Dtip). h3-both's e37 (5.054 s), 0.604 s after its entry, may lie in its tip-16 plateau. Both rows' tip-18 stage snapshots are unknown.
- *Controls.* Every C1 control sample has a gap of 0 or 1 cell, a gap never rises within a plateau (item 2), and h3-basal-only reaches tip 18 after its last snapshot, so, if their checks pass, 11 of the 12 control readings are already "not available" or "no lagging ring": coarse neither at e21 and e23 and basal-only at e21 and e25 (gaps 0, 1, 0 and 0; October 18); the fine controls at tip 16 and the h1 controls at tip 18 (entry gaps 1); h3-basal-only at tip 18, first reached at cycle 4586, 39.131 s (C1 findings, line 60), after its last snapshot, e53 at 38.049 s. Only h3-neither at tip 18 is open (F68).
- *Already seen.* October 18 publishes coarse tips, cores, prism counts and central-prism means (its untracked `cold-spatial.json` holds per-ring classes and prism statistics): in the prism-enabled rows coarse e17 has no [20] cell anywhere and e19 six, all central. No group quantity of item 3 is published, and no fine snapshot cell value has been read.

**1. Inputs and staging.**
- *Rows.* C1's twelve (`evidence/hil-results-review-2026-11-11/cold/readout.mjs` lines 15-18): -14.4 C, fraction 0.1, CFL 0.025, M1; arms neither, basal-only, prism-only and both. Coarse `oct11-hil-cold-step-t14p4-f0p1-cfl0p025-<arm>` (N64, 0.35 µm, seed radius 2, thickness 1, producer `5a00e901…`) from `hil-exploration-results@2026-10-21`, group `hil-large-batch-oct11`; fine `gd21-hil-c1-h<1|3>-<arm>` (N126, 0.175 µm, seed radius 4, thickness 1 or 3, producer `2f2d605f…`) from `hil-growth-dynamics@2026-10-21-v1`, group `hil-gd21-campaign`.
- *Members.* Sixteen a row, 192 in all: `spec.json`, `result.json`, `exit.json`, `events.jsonl` and twelve `boundary-e<k>.json` (`runner/src/post-phase10-discovery.ts` line 972), coarse k = 5, 7, …, 27 (`runner/src/hil-large-batch-oct11-roster.ts` line 8), fine k = 9, 13, …, 53 (`runner/src/hil-growth-dynamics-oct21-roster.ts` line 12). Member paths are derived from committed recipes, not read: `hil-large-batch-oct11/rows/<id>/<file>` and `hil-growth-dynamics-oct21/rows/<id>/<file>`, root-relative under each group's recorded root and `include` (`docs/nas-assets/manifests/hil-exploration-results/2026-10-21-sources.json`, `docs/nas-assets/manifests/hil-growth-dynamics/2026-10-21-v1-sources.json`).
- *Staging*, as in WP3. Both collections are restored whole (about 1.0 GB) into absent targets below this worktree's `out/restores/` and verified; `inputs` confirms each member in its group's member index, extracts only the named members with GNU tar 1.35 into an absent `out/phase10-lead2-saved-field/inputs/`, and checks each (check 1). No other checkout's `out/` is read (the kickoff brief), and nothing comes from the NAS except through these commands, because raw extraction is ungoverned (`docs/local-assets.md` lines 280-281). The restored copies stay in `out/restores/`, as WP3's do; the extracted members are declared scratch, never committed (Rule 15, decision 0061).
- *The main session's listing.* Before registration the main session extracted the twelve rows' `result.json`, `spec.json` and `exit.json` from the NAS archives, off this route, and listed their snapshot records (trigger, extent, cycle, time); it extracted no snapshot or events file (Plan changes). All 36 files equal the files C1 read (its `inputs.json`, bytes and sha256). The listing is scratch; the read re-derives every fact it gave.

**2. Occupancy, plane and stages.** C1's definitions, unchanged (`readout.mjs` lines 20 and 28-38).
- *Occupancy.* Snapshots store none: a snapshot's occupancy is the seed (`hexSeedSites`) plus the `attached` cells of events 1 to n, where n = `record.completedCycles`.
- *Plane, tip, core and gap.* The central plane is k = `center[2]`; hex radius is max(|x|, |y|, |x+y|) about the center. Tip T is the plane's largest occupied radius, core K the largest radius up to which every ring is full, the gap T − K. Within a plateau the tip is fixed and occupancy only grows, so the gap never rises.
- *Stages.* Stage tips are 8 and 9 coarse, 16 and 18 fine (2.8 and 3.15 µm). A row's stage snapshot is its first snapshot whose tip equals the stage tip; with none, the row reads "not available" at that stage. Tips never fall, so a stage snapshot lies in the row's only plateau at that tip. Its elapsed time from the stage entry (the first rebuilt state at that tip) stands beside every reading.
- *Reported, not deciding.* Later snapshots at the same tip, and a plain table of all 144 snapshots: tip, core, gap, group sizes, rule-zero counts and item 3's group means.

**3. Groups and quantities.**
- *Groups*, over the central plane's boundary cells by radius r. Tip side P: T ≤ r ≤ T + 1, the tip ring's unfilled cells and the cells just beyond it. Lag L: K + 1 ≤ r ≤ T − 1, the incomplete rings inside the tip ring, empty exactly when the gap is 0 or 1. Cells at r ≥ T + 2 are reported, not read.
- *Rule-zero cells* have zero demand whatever the vapor: class [10] (`core/src/libbrecht.ts` lines 394-397; coefficient 0, line 456), or an empty opposing mask (no attached neighbor whose opposite cell is unblocked), whose `sigmaOpp` is 0 by the P4 closure (`solver-cpu/src/lk-solver.ts` lines 2301-2320; `docs/attachment-kinetics.md` lines 553-558) and `alphaHKBoundary` therefore 0 (lines 2352-2360). Every other cell is open. Each group's rule-zero count and share of its cells stand beside every reading.
- *Per open cell*, demand q = `alphaHKBoundary` × `sigmaBoundary`, the fill rate in units of vKin/dx (lines 3038-3039). Vapor is read on `sigmaOpp`, never on `sigmaBoundary`: `sigmaBoundary` = `sigmaOpp` / (1 + `alphaHKBoundary` × dx/X0) (check 4) already carries the cell's own uptake, and q / `sigmaOpp` = `alphaHKBoundary` / (1 + `alphaHKBoundary` × dx/X0) is the cell's conductance.
- *Per group, over its open cells*: Q = mean q, S = mean `sigmaOpp`, A = Q/S. *The split is exact*: D = Q_P − Q_L = V + W, with the vapor term V = ½(S_P − S_L)(A_P + A_L) and the conductance term W = ½(A_P − A_L)(S_P + S_L).
- *What W is.* When no open cell has `sigmaOpp` < 0, A is a `sigmaOpp`-weighted mean of the open cells' conductances. It mixes the groups' class composition (rough cells take 1 by rule, [20] and basal cells their law) with each law's dependence on the cell's own vapor, since `alphaHKBoundary` is the law at the boundary solve's final iterate (lines 2374-2375). W is not an attachment effect isolated from vapor, and no reading isolates attachment.
- *Present demand only.* `fill` is reported, not deciding: partly filled lag cells get no credit, and nothing here says which cells complete first.
- *Reported per group, not deciding*: cells by `facet` and by (nT, nZ); rule-zero cells by kind; means of q, `sigmaOpp`, `sigmaBoundary`, `alphaHKBoundary` and `fill`; open cells with `sigmaOpp` ≤ 0; cells eligible for hole fill (nT ≥ 4, nZ ≥ 1); the cells the paired update attaches, kinetic and hole fill apart; the prism, basal and rough shares of the group's summed q.
- *Means describe cells, not independent samples*: D6h copies carry equal values, and no uncertainty is computed. `table.json` carries every P and L cell of every stage snapshot (index, radius, `facet`, counts, mask count, fields, q), so every stage number recomputes from it.

**4. Readings and G6's reading.** At each stage snapshot the first rule that applies decides:
- (i) no stage snapshot: "not available";
- (ii) gap 0 or 1, so L is empty: "no lagging ring";
- (iii) P or L has no open cell: "closed by rule", naming the group or groups;
- (iv) S_P ≤ 0 or S_L ≤ 0: "no vapor at open cells";
- (v) D ≤ 0: "open tip side not ahead";
- (vi) otherwise "vapor term dominates" if 3V ≥ 2D, "conductance term dominates" if 3V ≤ D, and "mixed" between.

Readings (iii), (v) and (vi) are calls; (i), (ii) and (iv) are not. A snapshot or row marked "not read (check n)" (item 6) takes that reading before rule (i); it is not a call. The group bounds and the cuts at two thirds and one third of D are the author's convention.
- *G6's reading* is built from the prism-enabled rows' calls: at most eleven (coarse four and h1 four, all entry states; h3 at most three). If they are all one call ("closed by rule" naming the same groups), that call is the reading; with none, it reads "not available"; otherwise it reads "row- or stage-dependent". In every case it lists each call with its row, stage, elapsed time and rule-zero counts, the number of calls out of eleven and every "not read (check n)". The control readings stand beside it.
- *The review's condition.* No reading meets "if it points to attachment" by itself, because W does not isolate attachment; whether a "conductance term dominates" call bears on that condition is the maker's at G6 (decision 0063 item 8). The amended portfolio review quotes G6's reading and the scope sentence under lead 2 and changes no other lead.
- *Scope sentence*, quoted with every reading: "An accounting split of present kinetic demand in saved boundary snapshots of one implementation (`aggregate-hv-g1h1-v6`) at -14.4 C and fraction 0.1, one kinetic preparation per row. The tip side and the lag are different cells of one geometry, so this is not a fixed-geometry test, and partly filled cells get no credit for their fill. Every coarse and h1 prism-enabled stage snapshot is the stage's entry state, so those readings say nothing about the plateau after entry. The conductance term mixes class composition with each law's dependence on the cell's own vapor: no reading isolates attachment, and none says why tips lead in nature. It is development evidence about the central plane, not a validation claim." Operating rule 8's v6 note stands beside every quoted number, and arm differences are software ablations (lesson E5).

**5. Forecasts**, written before any read code, cover fine rows only, because October 18 publishes coarse snapshot values. A forecast hits only when every clause holds on every snapshot it names; otherwise it misses, with the count of clauses inside. Values are unrounded. A forecast closes as not tested when a snapshot it names reads "not read (check n)", or, for F64 to F67, "not available"; F64 and F66 also when a named snapshot has no open cell in P or L. F64 and F65 are expected from the geometry of entry states: a hit is not evidence about lead 2.

| # | Forecast | Conf. | Basis |
|---|---|---|---|
| F64 | At h1-prism-only's and h1-both's e33 (tip 16) and e37 (tip 18), S_P > S_L | 75% | Tip-side cells lie at the plane's outer edge, nearest the far field; lag cells lie between attached cells inside the tip radius. No fine vapor value has been read |
| F65 | At those four snapshots the tip side's rule-zero share exceeds the lag's | 65% | At an entry a cell at r = T + 1 touches at most two occupied in-plane cells, so without a vertical neighbor it is [10] or [20] (`core/src/libbrecht.ts` lines 394-397); coarse prism-enabled e17 has no [20] cell (October 18). Lag cells border the full core ring or attached cells on two or more sides. Against: a lag cell at a ring corner with one occupied neighbor is [10] too, and empty-mask cells can sit in the lag |
| F66 | None of those four reads "conductance term dominates" | 70% | Open cells in the plane are [20] or rough unless nT = 0. A rough cell's conductance is 0.4536 at 0.175 µm; a [20] cell's is lower and falls as its own vapor falls: 0.3504 at 0.175 µm for `alphaHKBoundary` 0.606250, coarse prism-only e19's prism mean (October 18). Lag cells, with more attached neighbors, are likelier rough, which makes W negative, and a positive D then reads "vapor term dominates". Against: open lag cells mostly [20] at low vapor make W positive |
| F67 | h1-prism-only and h1-both read the same at each stage | 85% | Their entries are two cycles apart (670 and 668; 794 and 792) with equal gaps, 4 and 5 (C1); at every coarse snapshot prism-only and both share cycle, tip, core and prism count (October 18). The arms differ only in the basal law, M1's threshold 2.27% below the no-dip value. Against: a value near a cut can flip a reading |
| F68 | h3-neither reads "not available" or "no lagging ring" at tip 18 | 90% | Every C1 control sample has a gap of 0 or 1 cell, and at the twelve-row common age all six controls have gap 0 (C1 findings, lines 66-68). h3-neither's tip-18 entry is not published |

**6. Checks and controls.**
- *Completeness.* The table refuses to assemble while any registered row, stage snapshot, reading, check or control result is missing (lessons B1, B2); a unit test deletes one and must see the refusal.
- *Failure handling.* A failed check 1 stops the read. A failed check 2, 3 or 4 marks the snapshot "not read (check n)" on the results page, and a failed check 5 the row. A control that passes where it must fail voids its check for those rows the same way. No tolerance changes after values are seen; a diagnosed harness defect is fixed under a dated plan entry before the read reruns.

1. *Inputs.* Each collection passes `assets:verify --full` and `assets:verify-restored`. `inputs` checks the archives' and member indexes' sha256 against the owner manifests (`hil-large-batch-oct11`: `8264fa65…`, `b1306bb0…`; `hil-gd21-campaign`: `7b62ee77…`, `fd76641b…`), each extracted member's bytes and sha256 against its index entry (`parseMemberIndex`, `requireMember`, `extractedProblems` from `verification/oracle-modes/inputs.ts`), and the 48 row files C1 read against C1's `inputs.json`. `read` checks that each `result.json` lists exactly the twelve roster snapshots; that each spec carries the fields C1 asserts (`readout.mjs` lines 24-26) and `aggregate-hv-g1h1-v6`, with no `experimentalHoleFilling`; and that each snapshot carries schema `post-phase10-spatial-boundary-v1`, timing `after-converged-relaxation-before-surface-advance`, its row id, arm and listed record. *Control*, in the test: an index with one altered digest, and a result missing one snapshot, must each refuse. Rule 14A: a path match could take an attempt or recovery copy; the 48 comparisons bind the files to those C1 read.
2. *Occupancy and boundary.* Each snapshot's `attachedCount`, `record.actualExtent` and `record.simTimeSeconds` equal the rebuilt ones (the time is event n's, or 0 at n = 0). Its cells are exactly the unoccupied neighbors of occupied cells, none repeated, with `coords`, `neighborCounts` and `facet` (`classifyFacet(nT, nZ, "aggregate-hv-g1h1-v6")`) equal to the rebuilt ones (October 18's rule, `evidence/hil-results-review-2026-10-18/cold/read-spatial.mjs` lines 54-68), and their count equals event n + 1's `boundary.count`. Every occupied cell lies at hex radius at most R − 2 and at |k − kc| at most halfZ − 2, with R and halfZ the hexPrism's (`lk-solver.ts` lines 1429-1452), so no opposite cell is wall, every blocked opposite cell is attached and masks rebuild from occupancy alone. *Control A*, executed on every snapshot with n ≥ 1: occupancy rebuilt only through event n − 1 must fail, since event n raised the extent to the trigger and so attached at least one cell.
3. *Paired update*, predicted from the snapshot alone in the solver's operand order (`lk-solver.ts` lines 3018-3118): rate = (`alphaHKBoundary` × vKin × `sigmaBoundary`) / dx, with vKin = `vKin(tempC)` and dx = `dxUm` × 1e-6; dt = the spec's `cflFill` / largest rate, with no kinetic step when that is 0; kinetic attachment where rate × dt ≥ 1 − `fill`, so a cell at `fill` 1 attaches with room 0 whenever a kinetic step runs; then hole fill where `fill` stays under 1 with nT ≥ 4 and nZ ≥ 1 (on by default, line 3108; these rows set no option). Event n + 1 must agree: `surface.deltaTimeSeconds` within 1e-12 relative, its `attached` set, `surface.attachedNow` and `surface.holeFillCount`. *Control B*, executed on every snapshot: every `sigmaBoundary` multiplied by (1 + 1e-9) must fail the time-step clause. Rule 14A: the fine controls were resumed on October 31, November 6 and November 7, and each resume moves unlisted files aside; only checks 2 and 3 tie a snapshot to the events it is read with.
4. *Cell law*, per cell.
   - `sigmaBoundary` equals `sigmaOpp` / (1 + `alphaHKBoundary` × dx/X0) within 1e-14 relative, computed as the solver does (lines 2362 and 2375), with X0 = `kineticLength(tempC, pressurePa)`.
   - A cell whose rebuilt mask is empty has `sigmaOpp`, `sigmaBoundary` and `alphaHKBoundary` all exactly 0 (lines 2320 and 2352-2360). Rule 14A: a wrongly rebuilt mask would move cells between the split and the rule-zero count silently, no other check reads the mask, and the cost is one comparison per cell.
   - Where `sigmaOpp` ≤ 0, `alphaHKBoundary` is 0 and `sigmaBoundary` equals `sigmaOpp`. Otherwise `alphaHKBoundary` lies in the closed interval between the class law's values at `sigmaBoundary` − 1e-9 × `sigmaOpp` and `sigmaBoundary` + 1e-9 × `sigmaOpp`, the solver's residual tolerance (lines 2376-2377). The law is core's `alphaHKFromPrepared`, nondecreasing in its argument (`core/src/libbrecht.ts` lines 451-463), with each facet's constants taken by the harness itself: `prepareAlphaHK(tempC, "M1")` where the arm dips that facet, `"M1_NO_DIP_ABLATION"` where it does not (`solver-cpu/src/lk-facet-dips.ts` lines 11-23, which the test compares). The largest difference from the law at `sigmaBoundary` is reported.
   - 0 ≤ `fill` ≤ 1 (lesson E4; `runner/test/post-phase10-spatial.test.ts` lines 82-83), and both geometry factors are 1.
   - *Control C*, executed: each prism-enabled row checked with its control's constants (prism-only with neither's, both with basal-only's) must fail on at least one snapshot. A row with no prism cell of positive `sigmaBoundary` at any snapshot voids the control for that row; it does not pass. At -14.4 C the dipped and broad prism thresholds are 0.0016047 and 0.0320949. Rule 14A, for this check's law clauses and control C: item 3 reads `alphaHKBoundary` as the arm's own law at the cell's vapor and `sigmaBoundary` as carrying the cell's uptake; check 1 binds files, not this physics, no other check reads the law, and the cost is two law evaluations per cell.
5. *C1 and October 18 reproduction.* The rebuilt plane, tip and core reproduce every C1 stage sample's `cycle` and `gapCells`, every common-age sample's `tipUm` and `gapUm` and each `missing` witness's `entryCycle` (`summary.json`, all three cohorts), with tip = core = seed radius at state 0. On the coarse rows' 48 snapshots they reproduce October 18's `tip`, `core`, `prismCount` and `centralPrismCount` exactly and `centralPrism`'s means within 1e-12 relative. *Control D*, executed: the plane k = `center[2]` + 1 must fail on the eight thickness-1 rows, whose seed leaves it empty at state 0; on the four thickness-3 rows its outcome is reported. Rule 14A: an off-by-one plane would move every group silently, and C1's and October 18's published values are the nearest references (lesson C5).

**7. Execution.** The order: this registration commit; the harness and its test; staging; the read; the results page; one non-author review; exact `npm.cmd test`; the portfolio review's amendment. All of it runs in this worktree, with no extra branch or worktree (Rule 16).
- *Harness* `verification/lead2-saved-field/`: pure `inputs.ts` (member list and checks, reusing `verification/oracle-modes/inputs.ts`) and `read.ts` (rebuild, groups, split, readings, checks, controls, table, forecast marks); `main.ts` holds all I/O, refuses an existing output, extracts as `verification/oracle-modes/main.ts` does (`--force-local`, GNU tar 1.35 required) and writes the `inputs` receipt to `out/phase10-lead2-saved-field/inputs/receipt.json`.
- *Test* `runner/test/lead2-saved-field.test.ts`, importing `../../verification/lead2-saved-field/*.ts` as WP3's `solver-cpu/test/oracle-modes-harness.test.ts` imports `../../verification/oracle-modes/*.ts`. `tsconfig.json` includes `verification/**/*.ts` and `runner/test/**/*.ts`, so `npm run typecheck` covers the import, and Vitest's `runner/test` glob runs it. It covers hand-built occupancies and snapshots reaching every reading; integer fixtures with 3V = 2D and 3V = D exactly; the split's identity; a [10] cell and an empty-mask cell counted as rule-zero; a cell at `fill` 1 attaching; each control's mutation and each refusal. The runner floor in `runner/test/suite-integrity.test.ts` stays 81 (189 files), following WP3, which raised no floor (lines 1151-1153).
- *Evidence* `evidence/phase10-lead2-saved-field/`, all pinned in `evidence/MANIFEST.json`: `README.md`, the results page, with the scope sentence and operating rule 8's note; `table.json`; `inputs.json`, the receipt (collections, archive and index digests, each member's path, bytes and sha256); `logs/`, each command's output with host, Node version, wall time and peak memory; `review.md`. `table.json` and `inputs.json` are byte copies of `out/phase10-lead2-saved-field/table.json` and `out/phase10-lead2-saved-field/inputs/receipt.json`.
- *Rule 7.* `node scripts/lint-rule7.mjs --file` runs on the new `.ts`, `.mjs` and `.md` files. It skips `.json`, `.log` and `.txt` files, so those get a whole-word scan for the two banned stems (the corner follow-up's item 10), first run on a one-line fixture holding one stem, which it must report.
- *Review*, by a model that wrote no read code. It records its model, shared context, what it re-executed and what it did not check (Rule 10); recomputes one prism-enabled stage snapshot's groups, rule-zero counts, split and reading from the staged inputs with its own code; and checks the results page against the scope sentence. No second review runs without a blocker (Rule 14B).
- *Targets.* Harness and read by 2027-01-15; the results page by 2027-01-22; the amendment before G6 on 2027-01-29. A read unfinished by 2027-01-22 is reported unfinished, and lead 2 reaches G6 as the review now states it.

```text
npx.cmd vitest run runner/test/lead2-saved-field.test.ts
npm.cmd run assets:verify -- --collection hil-exploration-results@2026-10-21 --full
npm.cmd run assets:restore -- --collection hil-exploration-results@2026-10-21 --to out/restores/hil-exploration-results-2026-10-21
npm.cmd run assets:verify-restored -- --collection hil-exploration-results@2026-10-21 --from out/restores/hil-exploration-results-2026-10-21
npm.cmd run assets:verify -- --collection hil-growth-dynamics@2026-10-21-v1 --full
npm.cmd run assets:restore -- --collection hil-growth-dynamics@2026-10-21-v1 --to out/restores/hil-growth-dynamics-2026-10-21-v1
npm.cmd run assets:verify-restored -- --collection hil-growth-dynamics@2026-10-21-v1 --from out/restores/hil-growth-dynamics-2026-10-21-v1
node verification/lead2-saved-field/main.ts inputs --coarse out/restores/hil-exploration-results-2026-10-21 --fine out/restores/hil-growth-dynamics-2026-10-21-v1 --tar "C:/Program Files/Git/usr/bin/tar.exe" --out out/phase10-lead2-saved-field/inputs
node verification/lead2-saved-field/main.ts read --in out/phase10-lead2-saved-field/inputs --out out/phase10-lead2-saved-field/table.json
npm.cmd test
```

Line 1 runs during the build. Lines 2 to 9 run in order, one process at a time, and only lines 2 to 7 touch the NAS. The read keeps no state, so a failed run is rerun whole with the same commands once its outputs, declared scratch, are removed; a failed restore's reserved folder counts among them. Line 10 runs at the named commit on a clean tree, announced before it starts (about 25 minutes), with no tracked file edited while it runs.

**8. Traps** (Rule 2).

| Risk | Known failure | Reread | Check |
|---|---|---|---|
| An entry state read as the plateau | Coarse and h1 prism-enabled stage snapshots are entry states | Item 4, scope sentence | Elapsed time beside each reading; the scope sentence quoted |
| A rule closure read as a demand comparison | At entries the cells just beyond the tip are [10] or [20] (the challenge's blocker) | Item 3 | Rule-zero cells outside the split; "closed by rule"; shares beside every reading |
| Vapor read on `sigmaBoundary` | It carries the cell's own uptake (`lk-solver.ts` line 2375) | Item 3 | The split reads `sigmaOpp`; check 4 |
| The split read as attachment or a mechanism | W mixes class composition with each law's vapor dependence; lesson E5 | Items 3 and 4; Rule 13 | Fixed wording; item 4's condition sentence; the review |
| A snapshot paired with the wrong state | Fine controls resumed October 31, November 6 and November 7 | Item 6 | Checks 2 and 3; controls A and B |
| A wrong rebuilt mask | Snapshots store no mask | Item 3 | Check 4's mask clause; check 2's wall clause |
| A legitimate `fill` of 1 refused | Lesson E4 | Item 6 | Check 4's 0 ≤ `fill` ≤ 1; check 3 attaches it |
| Known outcomes registered as forecasts | October 18 publishes coarse values; C1 publishes control gaps | Item 5 | Fine rows only; F68 alone among controls |
| A reading or census from a partial table; D6h copies as samples | Lessons B1, B2, C4 | Items 3 and 6 | The table's refusal; means descriptive, no uncertainty |
| A published field recomputed differently | Lesson C5 | Item 6 | Check 5; control D |
| Inputs from another checkout, or bulk inputs committed | The maker's instruction; Rule 15 | Item 1; decision 0061 | Restore route; check 1; members stay in `out/` |
| A Rule 7 check that scans nothing | `--file` skips `.json`, `.log` and `.txt` | Rule 7 | Item 7's scan and its fixture |
| A v6 number without its note, or G6's reading wider than its rows | Operating rule 8; lesson E1 | Item 4 | Each call listed with row and stage; the review |

**9. Not in this protocol.**
- Growth, new rows or reruns, including the thick tip-18 exit, which "needs a new registered row/protocol" (C1 findings, lines 88-90).
- v7, which refuses the dips these preparations switch (portfolio review, line 181); any solver or 3D-oracle change; GPU.
- A re-solve of saved fields under another arm's law, or any counterfactual: "Existing crossing fields can nominate states but cannot supply that counterfactual" (October 21 cold [`README.md`](../../evidence/hil-results-review-2026-10-21/cold/README.md), lines 67-69), so the shared-geometry intervention stays unregistered.
- Arm-pair contrasts. At one tip radius they compare different lattice states, with different gaps and ages: "Changing geometry prevents treating different snapshots as a fixed-geometry causal test" (October 18 findings, lines 79-80).
- A race projecting fill times from one snapshot's demand, which changes at every update.
- A D6h orbit check. v6 sorts its surface reductions' operands (decision 0023), and every event records `attachmentEventD6h` and `symmetryError` (`runner/src/post-phase10-discovery.ts` lines 1116-1120).
- Other leads, temperatures, fractions or time steps, the N64 and N96 crossings among them.
- Reinterpreting C1's or October 18's conclusions ("Completed evidence is not reinterpreted", decision 0063 item 2); check 5 only reproduces their numbers.
- Any physical, mechanism or validation claim.

#### WP7 lead 1 protocol: central-filling blocks A and B (registered 2026-12-06, before any block A or B result is read)

The portfolio review's Pending results say that blocks A and B of the [central-filling plan](hil-central-filling-nov11.md) "are unanalyzed; until they are, they could still bear on lead 1's timing and timestep checks". PROGRESS names their read as the next deliverable under the maker's standing direction (Plan changes, 2026-12-06). The governing text, verbatim. A's prediction (lines 67-72): "Primary prediction: some width4 preparation cutoffs before central filling will leave an opening that advances after enhancement ends, whereas later cutoffs allow the center to fill. This may fail: early termination can also prevent rim establishment, and nonmonotone responses are allowed. Width3 is the matched selection control. A width4 opening would strengthen the timing account; its absence despite an unfilled center would show central occupancy alone is insufficient. This still does not isolate geometry from partial fill/vapor/lag, which evolve together." A's comparisons (lines 74-79): "For each temperature A's 12-member cohort, compute the minimum terminal age across every member, sample at quarters of that common age, and preserve at-or-before plus adjacent-event alternatives. Also compare each cutoff's width3/4 pair on its own labeled shared window, post-switch added axial/lateral span, opening depth, waist, and occupancy count (not mass). Compare exact9.8um center span when attained, otherwise actual bracketing/overshoot. Never silently exclude an invalid member." B (lines 81-84): "B: per temperature/width six-member cohort of the three matching cutoffs at both CFLs; report the three pairwise comparisons separately. Prediction is qualitative agreement of establishment versus suppression; displacement by one update is measured with actual switch brackets, not called an exact-time boundary. Disagreement directs the next numerical investigation." The owning plan defines neither "advances" nor "establishment versus suppression", so items 3 and 5 fix operational readings, with the triage below in view.

The work reads finished runs: no solver change, no new run, no GPU. Every row is read from this worktree's verified restore of `hil-central-filling@2026-11-11` ([preservation plan](phase10-program-preservation-dec01.md), section E). The producer checkout is not read, and no file there is touched. Everything here is development evidence about one implementation (`aggregate-hv-g1h1-v6`) on 0.35 µm cells with one seed: a comparison within the model, not physical causality, continuum convergence, domain independence or a validation claim. Phase 7 stays on hold.

*Known before the read.*
- *The triage.* The November 12 [triage](../../evidence/hil-adventures-2026-11-12/central-filling-triage.json) (SHA-256 `1f2ba79504521197f57907ad40db71fefa21e2cb79c858180e839cd81487c006`) covers all 36 rows. The [adventures plan](hil-adventures-nov12.md) summarizes it (lines 15-21): "No observed opening advanced more than one coarse cell (.35um) in these individual histories; even width4 cutoffs2/2.25, before central attachment, did not rescue advancing openings. This weakens central occupancy alone as a selector in this measured set, without isolating geometry/fill/vapor causes." Its Tried and rejected repeats it (line 260). Its completed analysis reused the four cutoff-4 A rows as operands, reports "4.25s resealing versus4.5/4.75s persistence at both temperatures; width4 controls reseal" (lines 227-228), and lists "central emptiness is insufficient" among known traps (line 237).
- *What the agent has seen*: that summary; the triage's field names and two of its rows (`cf11-hil-a-t4p5-w3-s2` and `-s2p25`: switch ticks 50 and 56, no central site attached at the switch, maximum open depth 0); the [status receipt](../../evidence/hil-central-filling-2026-11-11/status-2026-11-12.json), with all 36 rows at extent 29; and the specs, in which an A row and its B row differ only in id and `cflFill`.
- *Not read before this commit*: the readout's A and B rows, any analyzer output on an A or B row, the triage's other 34 rows, and the A-row entries of the adventures' `warm.json` and `row-inputs.json`.
- So the triage's summary already answers A's question informally. This read registers that answer with the program's analyzer, a second path through the readout and executed controls, and adds B's classes, which the summary does not state. "Advances" takes the triage's own boundary, so that the verdict can be set against that record, and every row's values are reported so that another reading can be applied.

**1. Inputs.**
- *Rows*: the 36 folders `cf11-hil-{a|b}-t{4p5|5}-w{3|4}-s*` under `out/restores/hil-central-filling-2026-11-11/hil-central-filling-nov11/rows/`. Every file the analyzer reads must equal its entry in the [owner manifest](../nas-assets/manifests/hil-central-filling/2026-11-11.json) (SHA-256 `9b4d7f36dcd9b8e9fe64214977e3ae3bd31797e0defd7425d3696cffed9e4741`) in bytes and SHA-256.
- *Readout*: WP0's campaign readout, restored at `out/restores/hil-central-filling-2026-11-11/phase10-wp0-closeout/readout/campaign-readout.json`. It must equal the pin in WP0's [`table.json`](../../evidence/phase10-wp0-fine-endpoints-v1/table.json): 19,100,273 bytes, SHA-256 `2d23b1f319acc038d5b1dc4482ae5b1b88b7ad4075a63b991055f0f410ec5a50`. It is not rerun.
- *Triage*: the file above, used only by check 5.
- *Analyzer*: `node runner/src/post-phase10-cavity-analysis.ts rows <output> <row directories>` with its default spans, in 18 calls. Each runs through WP0's `run-with-receipt.mjs`, with its receipt and log in `out/phase10-lead1-blocks-ab/logs/`, and writes below `out/phase10-lead1-blocks-ab/analysis/`. The analyzer groups rows by temperature, supersaturation and pressure, so each call makes one group.
  - *A cohorts*: one call per temperature with its 12 A rows (`a-t4p5.json`, `a-t5.json`).
  - *A pairs*: one per temperature and cutoff with its width-3 and width-4 rows (`a-pair-t4p5-s2.json` to `a-pair-t5-s4.json`, 12 files).
  - *B cohorts*: one per temperature and width with its three B rows and the A rows of cutoffs 2.25, 2.5 and 2.75 s (`b-t4p5-w3.json` to `b-t5-w4.json`, 4 files).

**2. States.**
- *Switch*: the first completed state at or after the row's cutoff: the analyzer's `basalWidthHistory.boundaryFrameCycle`, and the last state of the readout's `width-last-active` label. Its bracket (`cutoffBoundary`) and `actualSwitchTimeSeconds` are reported.
- *Common age*: the call's `commonTerminalTimeSeconds`, the minimum terminal age of its rows: T_A for an A cohort, T_pair for a pair and T_B for a B cohort. Its quarter samples are reported, each at-or-before with its next-event state.
- *Common size*: the 9.8 µm selection, exact or overshoot as recorded.

**3. Measures.** They use the registered central region (hex radius ≤ 1 on z offsets ±1, 14 sites) and the analyzer's definitions.
- *F_occ*, occupancy: the region's attached fraction at the switch, from the frame's `probeOccupiedCount` at offsets ±1 over twice the probe's `siteCount`. The center is *unfilled* at the switch when F_occ < 1, and *filled* when F_occ = 1.
- *F_fill*, local fill: the mean of `f` over the readout's `centralCells` at the switch, with attached cells counting 1. Reported.
- *Tip advance*: for each original interval (open at the switch, `originalOpeningIntervals`), n = `postCutoff.maxTipAdvanceWhileOpenUm` / 0.35 µm. It counts the planes by which that side's tip advanced after the switch while the interval stayed open. Each n must lie within 1e-9 of an integer.
- *Class* of a row, the first that applies:
  1. "advancing": some original interval has n ≥ 2, more than one coarse cell (the triage's boundary);
  2. "survives": some original interval is open at the stop;
  3. "closed": original intervals existed, and all ended;
  4. "absent at the cutoff": none existed.

  Classes 2 to 4 are the [front-forecast plan](hil-front-forecast-nov26.md)'s distinction (line 34).
- *Reported, not deciding*:
  - the rows whose largest n is 1, and whether each advancing interval survives;
  - new post-switch intervals and their n;
  - at the switch, at each common age and at 9.8 µm: D (`enclosureWitnesses.maxStraightOpenDepthBelowAxialEnvelopeUm`), straight-open layers, the waist and the attached count;
  - for each A pair, from each row's switch to T_pair: the added axial (k) and lateral (i, j) spans and the added attached count (occupancy count, not mass), with D and the waist at T_pair;
  - terminal cycle and age.

**4. Checks.** Each one fails the scorer by name.
1. *Inputs*: every analyzer source equals its owner-manifest entry, and the readout equals WP0's pin.
2. *Two paths agree*: for each row, the analyzer's switch cycle and age equal the last state of the readout's `width-last-active` label, and its F_occ count equals that state's `centralAttachedCount` over its 14 `centralCells`. The analyzer's terminal cycle and age equal the readout's `terminal` label.
3. *Matching*: the A calls report `differingFields` `[]` and the B calls `["cflFill"]`. A rows have CFL 0.025 and B rows 0.0125, and each row's width and cutoff match its id.
4. *Negative controls*, executed by the scorer on copies:
   - Injecting n = 2 into an original interval of one unfilled-center width-4 row turns a missed A into met. If A reads met, removing those rows' advancing intervals turns it missed.
   - The same injection into a filled-center width-4 row, if one exists, and into a width-3 row leaves A unchanged.
   - Changing one B row's class, to "advancing" if it is not and to "absent at the cutoff" if it is, makes its pair "disagree" and B missed.
   - A row paired with itself reads "same class".
5. *Triage*: for every row, the triage's `switchTick`, `switchTimeSeconds` and `centralAttachedAtSwitch` equal the analyzer's switch cycle, age and F_occ count. Its other fields are compared and every difference is reported without failing, because they come from another reader whose definitions this protocol does not fix. Those fields are `maximumTipAdvanceWhileOpenUm`, `maximumOpenDepthUm`, `originalOpeningMaxAdvanceAfterSwitchUm` and the terminal ones.

**5. Verdicts.**
- *A*, over both temperatures:
  - *met* if some width-4 row with an unfilled center at its switch reads "advancing";
  - *missed* if such rows exist and none does;
  - *untestable* if no width-4 row has an unfilled center at its switch.

  The width-3 rows are the control and do not enter the verdict. Reported beside it, per temperature: each width-4 cutoff's F_occ and class, the cutoffs whose center is filled ("whereas later cutoffs allow the center to fill"), and each width-3 class. A missed A is, in the governing text's words, the "absence despite an unfilled center" that "would show central occupancy alone is insufficient".
- *B*: each of the 12 pairs (same temperature, width and cutoff, at CFL 0.025 and 0.0125) reads "same class", "same on advancing" when only the class differs, or "disagree" when one row is "advancing" and the other is not.
  - B is *met* if every pair reads "same class";
  - *partial* if none disagrees but some differ in class;
  - *missed* if any disagrees.

  Reported for each pair: both switch brackets, the switch-time difference, F_occ at both switches, and D at T_B and at 9.8 µm. A pair that differs in class is named as where "the next numerical investigation" starts; nothing is launched.
- A row that is not an admissible size endpoint (readout status `size-endpoint`, 9.8 µm attained) is named with its status, stop reason, terminal age and extent, and is not scored. A and B then read *incomplete*, unless the scored rows already give a met A or a missed B.

**6. What follows.**
- *Lead 1* ([portfolio review](../reviews/phase10-portfolio-review-g6.md)). A's verdict becomes lead 1's timing check at the switch, B's becomes its timestep check at the 2.25 to 2.75 s cutoffs, and both replace the Pending entry on blocks A and B.
  - A missed A or a met B leaves lead 1's narrowing and the recommendation (leads 2 to 4) unchanged.
  - A met A is recorded as strengthening "the timing account" on 0.35 µm cells only, beside WP0's failed representation check. The recommendation still stands with three leads, and the change is recorded for the maker as an alternative, not asked.
  - A partial or missed B is recorded as an unresolved timestep check of lead 1.
- *The owning plan* records the 36 rows' classes and both verdicts in a dated section, ticks its step and answers the timestep half of its Open question.
- *The triage*: if this read contradicts the adventures plan's summary, a dated correction is added beside it (Rule 13). A contradiction is an A or B row with n ≥ 2, or a failed check 5. Otherwise the results page cites the triage as consistent.
- Nothing is launched, and lead 1's named comparison (W4, early-only against broad) is not retested.

**7. Forecasts.** F80 and F81 (Forecasts registered before any run) are the author's, written with the triage in view.

**8. Records, review and checks.**
- *Evidence*: `evidence/phase10-lead1-blocks-ab-v1/`, pinned in `evidence/MANIFEST.json`. It holds the results page, `score.mjs`, `table.json` (every value of items 3 to 5, and every input's bytes and SHA-256), the run receipts and logs, and the recomputation's files. `score.mjs` is committed before it first reads an analyzer output; any later change is committed separately and listed on the results page.
- *Review*: one non-author recomputation in a fresh context (Sonnet 5.5) from the analyzer outputs and the readout, with its own script, before it reads `table.json`. It recomputes every F_occ, n, class and verdict, and checks that this protocol's commit precedes the analyzer outputs. It is a check, not a second review (Rule 14B).
- *Suite*: the exact `npm.cmd test` at the results commit (Rule 6: evidence and claim logic).

**9. Preservation.** The analyzer outputs and logs below `out/phase10-lead1-blocks-ab/` are bulk and untracked. `table.json` carries their digests, and they go to the NAS with this worktree's closeout before the worktree closes (decision 0061). The rows are already in `hil-central-filling@2026-11-11`.

*Targets*: read and score by 2026-12-08; amend the portfolio review the same day.

*Excluded*:
- new runs, reruns or solver changes, and GPU;
- block C, which WP0 read;
- comparisons across temperatures;
- the producer checkout;
- any physical, mechanism or validation claim: "This still does not isolate geometry from partial fill/vapor/lag, which evolve together".

### WP8 — Optional: questions only 3D can answer (Jan 4 to Jan 22; opens when G2 passes and the G3 ratio is 10 or more)

**Closed, 2026-12-01.** G2 did not pass (2026-11-30) and G3's ratio is 6.464 (2026-12-01), which
opens nothing while G2 has not passed; WP8 stays closed unless the maker opens it. The steps below
are kept as registered.

- [ ] Before any WP8 run longer than one stage: repeat the uninterrupted against resumed
      equality witness in the event-stepping mode, or split the run into independently terminal
      stages. Decision 0060's witness covered the existing stepping only.
- [ ] The deciding warm pair, the 4.4375 s and 4.50 s preparations, with event stepping on a
      coarse and a fine grid.
- [ ] The cold core-and-tip lead on a fine grid.
- [ ] One matched case, hexagonal against cylindrical: effect of six-fold shape on mass growth and
      hollow onset. Check: the three together within the 600 core-hour cap and each run within the
      72-hour limit; roster, matched control, observable and endpoint registered in this plan
      before launch.

## Out of scope

- Phase 7: product work, held-out validation and GPU parity. A GPU port of the current operator.
- A new 3D continuum solver (phase field, level set or front tracking).
- The 4.46875 s pair and any new fine-grid rows on the current stepping.
- Changing the oracle's default behavior, existing checkpoint meanings or any archived evidence.
- Any validation, held-out or physical-identification label.
- Sending anything outside the project. Agents draft; the maker sends.
- BLD. Education and media work. Hardening against hostile actors (Rule 14A).

## Tried and rejected

- **Timing bisection toward a critical preparation time on the 3D lattice (through November 26).**
  The [terminal readout](hil-front-forecast-nov26.md#terminal-scientific-readout) predicted the
  next attachment group in nine of nine cases but later survival in six of nine. In two matched
  pairs the whole vapor field and the gains at all 176 growing sites agreed exactly while stored
  partial fills and the winning group differed. In those thirteen prospective rows every one of
  the 42 original losses involved six neighbors completing a ring one update before geometric
  hole filling sealed its center; in the earlier 393-history census that held for 414 of 420, with
  an axial neighbor arriving last on the other six. The openings are a
  few cells wide on 0.35 µm cells, above the kinetic length of about 0.14 µm. At the interim
  observation of the four fine rows the coarse width-3 against width-4 binary split between
  survival and loss did not carry across, although the narrower-width advantage did, and the fine
  endpoints are still outstanding ([review, November 26](phase10-review-nov26.md)). No fine row
  tests the timing boundary: all four use a 5 s preparation and vary width and seed thickness.
  The timestep is not the objection. Halving it preserved the endpoint class in all 72 pairs, and
  in the terminal readout every preparation run at more than one timestep ended in the same class.
  (The nine-of-nine figure is the forecast issued before continuation; the six-of-nine figure is
  the separate historical association between the group type and later survival.)
  What the timestep did change there is the path: at the 4.375 s preparation the tenth post-switch
  attachment group, the first after nine shared ones, was a 12-site axial group at the largest
  timestep and a 24-site lateral group at both finer ones. The proposed 4.46875 s rows were
  written as a prospective test of the later ring competition; 4.46875 s is the midpoint of the
  4.4375 s to 4.50 s bracket, so they would also bisect the timing boundary again. My judgment,
  not a measured result: near the boundary a difference in stored partial fill of under a fifth of
  a cell (0.175 or 0.1875 cell between the 4.25 s and 4.50 s preparations) and the hole-fill rule
  decide the outcome on a lattice whose coarse width split the fine rows did not reproduce at
  their interim observations, so a finer bisection would mostly locate a property of this
  lattice. The 4.46875 s pair is therefore not launched. Revisit this entry if the fine endpoints
  recorded in WP0 reproduce the coarse width-3 against width-4 binary split. WP5b asks the
  physical question on a grid that resolves the kinetic length and has no hole-fill rule.
  *Checked 2026-12-06:* the fine endpoints reproduce the split at neither seed thickness (w6 and w8
  both keep original openings at the 9.8 µm stop), so the entry stands
  ([WP0 results](../../evidence/phase10-wp0-fine-endpoints-v1/README.md)).
- **GPU port now, and a new 3D continuum solver (considered at planning, not started).** Reasons in
  decision 0063, Alternatives considered.
- **Two closures for the growing sphere's lag, and three area-factor windows (WP4 design probe,
  2026-11-30, before registration).** In the probe the growing sphere reaches 1.5 times its radius
  late, by about 0.40 (`alphaHK` 0.1) and 0.52 (0.01) divided by the cells per radius: the
  completed body trails the deposited mass by about a third of a cell. A closure whose distance
  moves with the cell's fill read +1.4% and +2.8% at 16 cells, and a closure applied at the cell
  centre +0.8% and +2.6%, with +2.6% on a static row. Neither meets 2% at both coefficients, so
  neither was adopted; a lag correction would need its own registered item. For the area factor's
  normal, centroid windows of radius 2 and 4 and a Youngs-type gradient of radius 1 were compared
  with the radius-3 centroid window on the V1 static rows: largest errors 0.354%, 1.222% and
  1.911% against 0.228%. The radius-3 window is registered, which makes those rows in-sample for
  it ([probe](../../evidence/phase10-axisymmetric-v1/probe/)).
- **WP4 item 3's residual test as first registered, and three other replacements (WP4 build,
  2026-12-01, before any evidence run).** The registered test, `||b - A u||_2 <= 1e-12 ||b||_2`
  recomputed from the field, cannot be met in float64 on 11 of the 46 rows. Rounded to the
  nearest doubles and evaluated as the harness evaluates, the exact solution of each stored system
  (double-double refinement) reads up to 1.56e-11 (`v1g-32-a0p01`), and 2.27e-12 on the marked
  `v1s-16-a0p01`. The cells of the crystal's height run out to the outer radius, where their
  largest axial conductance is 3.7e5 to 1.3e7 times the largest crystal conductance, which sets
  `||b||` (ten of those rows measured); 84% to 98% of the squared residual sits in the stretched
  cells there. The normwise backward
  error `||r|| <= 1e-12 (||b|| + ||A|| ||u||)` would accept plain relative residuals of 4e-6 to
  1.8e-4. The componentwise backward error does not separate converged fields from fields stopped
  at a 1e-9 plain residual (4.2e-13 on `v3p-160-a0p01`). A one-norm test,
  `||r||_1 <= tau` times the uptake, bounds the uptake's error rigorously, but rounding alone
  reaches 8.2e-10 of the uptake on it (`v2p-32`), too near any useful `tau`; it is kept as a
  reported bound. The diagonally scaled residual is registered instead (Plan changes,
  [measurements](../../evidence/phase10-axisymmetric-v1/item3-amendment/)).

- **Four ways to solve V1b's nonlinear closure, two second starts and two controls (WP4 V1b
  probe and challenge, 2026-12-01, before registration).** Plain Picard, freezing each face's
  coefficient from the last field, does not converge: on the scalar sphere its map has derivative
  -1.58 (basal) and -1.44 (prism); on the grid basal falls into a two-cycle at every resolution,
  and prism creeps down at 8 cells and oscillates or plateaus near 0.5 to 0.6 of its start
  residual at 16 to 40. Under-relaxed Picard converges, but slowly: 27 to 28 solves at half
  weight. Newton whose inner solve uses item 3's own relative test stalls at 1.25e-12 to 2.25e-12
  of the outer measure on the eight static rows it ran (8, 16, 32 and 40 cells): above the 1e-12
  outer test then probed, though below the registered 1e-11, and a mismatch of scales, not a
  float64 floor. The registered `solvePcg` cannot be Newton's inner solver, because its balance
  test reads the Jacobian's diagonal as a crystal conductance. An absolute inner target is
  unattainable where the coefficients vanish: from the perfect-absorber field basal `alphaHK`
  spans 9e-153 to 2e-55 at 32 cells. Newton with the inner target on the outer scale is
  registered. As second starts, `u = -sigma_inf` and the perfect-absorber field both fall back
  onto the start from `u = 0` after one Newton step; the constant arm's field at
  `alphaHK(sigma_inf)` is registered. As controls on the mark, the coefficient read at the cell
  value instead of the surface value is a first-order error (+0.719% and +0.671% at 32 cells,
  beyond 2% only at 8 cells), and the area factor fixed at one moves the prism arm only +1.020%;
  the first is registered as check 3's control instead
  ([probe](../../evidence/phase10-axisymmetric-v1b/probe/),
  [challenge](../../evidence/phase10-axisymmetric-v1b/challenge/)).

- **Other accelerators for decision 0065 item 2, an inner stop, and two choices the probe measured
  (WP3 protocol, 2026-12-01, before any code).** Chebyshev iteration needs the sweep's spectral
  radius in every relaxation: carried across relaxations it is history the record restarts,
  re-measured it costs sweeps, and the boundary update makes the sweep non-symmetric, where its
  bound does not hold. Over-relaxed or Gauss-Seidel sweeps change the sweep and its order, so D6h
  and the drift metering would need new derivations. Conjugate gradients and multigrid replace the
  sweep, which the record wraps. A separate inner stop before a final plain sweep adds a tolerance
  and a sweep; testing every sweep's own dual criterion lets the final plain sweep decide without
  one. No measurement exists for these. Two choices were measured in the numerics challenge's
  scratch probe under (ii)'s c025 conditions from the seed
  ([challenge](../../evidence/phase10-oracle-modes-v1/challenge/)): recomputing the whole
  normal-equation matrix every iteration (on one relaxation 9.63 against 5.88 ms per
  extrapolation, wall ratio 2.70 against 4.01, across G3's floor; replaced by the incremental
  form), and, as (ii)'s mutation, a 1e-6 stop that keeps the divergence test (it accepted the same
  sweep as the unmutated arm in all three states, because the divergence criterion decides every
  acceptance at these tolerances; replaced by R-M's `stop-1e-6`). Chebyshev iteration is the
  candidate a later entry may register if Anderson acceleration misses G3's floor.

- **Batching completions at 0.05 µm, and the column's other supersaturations (WP4 V4 probe, 2026-12-01, before registration).** The design note lets several completions share one solve if the finest grid cannot finish in a few hours. Freezing everything between solves slows growth on every grid: at 0.1 µm, four completions per solve lower `L` by 4.93% and `D` by 21.39% at 8 s. Sharing only the field solve (frozen-field) comes closer at 0.1 µm: two completions per solve move `L` by +0.25% and `D` by +0.83%, four by +0.53% and +0.30% at 31% of the wall time, and eight by +2.06% and +5.90%. The error is larger on coarser grids: four per solve move `D` by +7.72% at 0.2 µm and by +12.14% at 0.4 µm. At 0.05 µm, frozen-field leaves `L`'s finest pair at 5.13%, which crosses the mark by less than its own error. Exact stepping at 0.05 µm to 8 s is estimated at about half an hour (1,716 solves to 4 s took 897.5 s), inside the one-hour rule, so V4 registers exact stepping on every grid. The frozen-field row remains only as the basis of F39, F40 and F44 (probe `table.log` and `runs/`; `drafter/probe-facts.log`). The probe also grew the 0.4 µm column at `sigma_inf` 0.5% to 16 s and at 2% to 4 s; hollow depths were 1.11 and 1.01 µm, against 1.02 µm at 1% to 8 s. V4 keeps 1%: it is V1's and V1b's value and the lowest value in WP5b's list.

- **A core of 8.0 × 12.0 µm for the `uniform-facet` rows (WP4 V4 probe extension, 2026-12-01, before registration).** On the 6.4 × 10.4 µm core the `v4u` rows have margins of 2.40 to 2.60 µm, so the larger core would let check 13 stay at 3 µm for every arm. But it moved no `v4u` measure by more than 0.02%, and it would raise the cost of `v4u-0p05` from about 31 to about 43 minutes (31 × 1.40), closer to the one-hour rule: its `n` is 77,361 against 60,401, and at 0.1 µm it took 1.40 times the wall time (172.7 against 123.4 s). Check 13 takes 2 µm on `uniform-facet` rows instead ([extension](../../evidence/phase10-axisymmetric-v4/probe/ext/); `drafter/grid-sizes-v4u.log`).

- **Reading the rim's sharpening as the cause, and the `uniform-facet` arm as isolating the top-terrace test (WP4 V4 challenge, 2026-12-01, before registration).** The first draft said that the rim top stays a few cells wide, so it sharpens as the cells shrink, and that its outer cell therefore samples a rising surface value (0.127% to 0.165% at 4 s, from 0.4 to 0.05 µm). Held fixed and only split, the probe's 0.4 µm crystal at 4 s shows the same rise (0.1268% to 0.1708%) while its total uptake moves by 0.63%, so the rise needs no sharpening; it matches the design note's first failure mode. On the start body the same corner cell still moves 3.9% per halving at 0.0125 µm, while the end-face centre has converged. The first draft also read the `uniform-facet` arm as separating the top-terrace test from the nonlinear law at corners. It differs from the rule in three ways: on the start body, where the test does nothing, the corner's pair from 0.1 to 0.05 µm is 7.8% under the rule, 5.3% under the rule's laws with the window `F`, 4.2% under the basal law on every face with `F = 1`, and 1.9% under that arm's closure, so `F = 1` and the prism law each slow it. V4 records an association with the first failure mode and reads the `uniform-facet` arm only as a combination (`challenge/numerics/refine-shape.log`, `start-corner.log`, `start-corner-fine.log`, `start-corner-isolate.log`).

- **Alternatives the V5 design probe measured and the protocol rejects (WP4 V5 probe, audit and challenges, 2026-12-01, before registration).**
  - *The kinetic-demand integral as the mark's denominator.* Over case C v7 it exceeds the geometric growth by the clipped excess, 108.344 sites (3.49% of it), less a hole-fill deficit of 6.919 sites: geometric over demand is 0.967322 (`challenge/probe-audit/oracle-audit.log`). It lies nearer converged stepping (from an equal start halving the fill-CFL moved it by +0.15% to +0.39%, against +1.79% to +2.63% for the geometric growth, -6 C only; `challenge/numerics/stepping-equal-start.log`), but its excess is not deposited ice and the step reads mass growth. Over it the marked rows read 0.990720 and 0.982247 at 0.04375 µm, reported beside the mark.
  - *The fixed-time stepping reading.* Reading the cfl 0.05 row at the cfl 0.1 row's own `t1` and `t2` mixes the stepping effect with growth from a crystal already 4.2% to 4.6% heavier at `t1`: at -6 C it gave +2.75% and +3.51% in geometric growth against +1.79% and +2.63% from an equal start (`challenge/numerics/stepping-equal-start.log`). It is reported beside the equal-start reading.
  - *The cell-centre start.* On these intervals at 0.35 and 0.175 µm it missed `m1` by -8.7454% to +8.4612% and moved the ratio by up to 5.05 points (case A v6 at 0.35 µm: 1.261146 against 1.210598 with the top-up); the top-up start is exact at every cell size (its start error is 0 in double on all 26 top-up rows; Tables B1–B4). It stays as control (a). The "attached" start, the oracle's attached volume centre-filled and topped up to `m1`, could not start on 27 fine-grid runs, because the oracle's partial fill (16% to 23% of `m1` at `t1`; Table A3, `drafter/derived.log`) exceeds one fine boundary layer (`probe/axi-checks.log`; `probe/summary.txt` section 2). The aspect rule matters little at exact start mass: with the top-up start the apothem rule moved case C's ratios by under 0.002 points at 0.175 and 0.0875 µm (`challenge/numerics/apothem-topup.log`); the summary's 1.0 point at 0.175 µm came from a centre start 4.3% heavy. Eqarea is kept.
  - *The literal reading as the verdict.* At 0.35 µm the marked rows read 0.912053 and 0.904206 and the v6 control 1.035878 and 1.026633, all inside the mark, so the 10% mark there does not separate v6's known growth deficit from v7. There solver-axi is 10.95% below its own 0.04375 µm value on case C (`drafter/derived.log`), and against the cfl 0.05 row it is forecast below 0.90 (F47). It is reported beside the mark.
  - *-6 C as the marked case.* The probe first chose it (c/a_c 0.82 to 1.18), but M1's `sigma0` is 0.2310% basal and 0.5475% prism there, and the two uniform arms read 1.139588 and 0.930629 at 0.04375 µm (centre start), 21 points apart, neither standing for both facet classes. -8 C at `sigma_inf` 0.02 is compact over 1012 to 3676 sites (c/a_c 0.599556 to 0.789109), but the probe stopped it there, short of a fourfold interval from 1000 sites, and its higher supersaturation lowers the kinetic share (0.20 to 0.31 against 0.31 to 0.43 at 0.01 on spheres of 1 to 3 µm, `probe/regime.log`; compactness from `drafter/revise/revise-derived.log`). -10 C at 0.015 grew a plate (c/a_c 0.11 to 0.38, `probe/summary.txt` section 1).
  - *Instantaneous rates as the readout.* Along the t0 run the solver-axi to oracle rate ratio at matched states scattered with a standard deviation of 0.05, because the oracle's rate moves with each layer's nucleation and spreading (`probe/cmp/ratecurve-t0-topup.log`); integrated growth over a fourfold mass is stable.
  - *An N64 oracle row.* Over case A's interval the N64 run's geometric growth was 0.9977 of N48's and its demand 0.9998 (`probe/domain.log`), at 4.3 to 4.4 times the cost (`probe/summary.txt` section 4); measured at -6 C under v7 only, and not registered.
- **Two lattice rules for stepped surfaces, `all-top` and `slope` (January, 2026-12-01).** On V4's
  case and grids neither converges by V4's test: between 0.1 and 0.05 µm at 8 s hollow depth
  differs by 16.13% under `all-top` (every run a top terrace, which removes V4's top-terrace test)
  and by 35.84% under `slope` (core's facet law blended toward one by a step factor from the
  fill-corrected tilt over 0.4 µm, at a 10 nm surface diffusion length), against 5%
  ([January results](../../evidence/phase10-axisymmetric-jan/README.md)). `all-top`'s increments
  do not shrink; `slope`'s grow with each halving, its window widening in cells, and on its
  recorded states the fill correction, more than resolved steps, keeps cells off the facet law.
  Both are dropped as candidates. Both keep kink and concave cells at one, as `top-terrace` does,
  where `uniform-facet`, which converges at 8 s only, gives every cell core's basal law; no
  January reading isolates that difference, so a rule that changes those cells is untested, not
  rejected (Open questions).
- **`corner-prism`, the prism law on corner cells (corner-cell probe, 2026-12-05).** Run as design
  information at 0.4 to 0.1 µm, it was not registered. At 0.2 to 0.1 µm its pairs, `D` 27.42%,
  `L - 4 µm` 20.39% and `H0 - 4 µm` -49.91%, lie nearer `all-top`'s; it grows one-cell rims (65 at
  8 s on 0.1 µm) and concave slots (54); its 0.1 µm row already sits at check 13's 2 µm in z, and its
  `L` increments put a 0.05 µm row past the 8.40 µm check 13 allows, so its finest row would read
  "not read" (follow-up protocol, item 5;
  [probe](../../evidence/phase10-axisymmetric-corner/probe/summary.txt)).
- **`corner-basal`, core's basal law on kink and concave cells (corner-cell follow-up,
  2026-12-05).** `all-top` with one matched change: kink and concave cells take core's M1 basal
  law with the window `F` in place of coefficient one. On January's case and grids it does not
  pass V4's test: between 0.1 and 0.05 µm at 8 s hollow depth differs by 20.28% and `L` by 6.48%,
  against 5%, and `D`'s increments grow with each halving, 0.2070, 0.4050 and 0.5204 µm
  ([follow-up results](../../evidence/phase10-axisymmetric-corner/README.md)). Its isolation
  reading is "like all-top": its `D`, `L - 4 µm` and `H0 - 4 µm` pairs lie nearer `all-top`'s than
  `uniform-facet`'s, each 1.53 to 4.15 points beyond `all-top`'s, away from `uniform-facet`'s, so
  in this implementation, on this case, that replacement does not move them toward
  `uniform-facet`'s. No concave cell formed, so the change acted on kink cells only. Dropped as a
  candidate. Untested,
  not rejected: `uniform-facet`'s other two differences from `all-top`, the window `F` and the basal
  law on facing cells, and any other law on corner cells (follow-up item 12).
- **A front-only tip group and arm-pair contrasts for lead 2's saved-field read (protocol design,
  2026-12-05, before registration).** The draft compared the cells just beyond the tip (r = T + 1)
  with the incomplete rings inside it. At the prism-enabled rows' stage snapshots, all entry
  states, each such cell touches at most two occupied in-plane cells and so is [10] or [20]; in
  those rows coarse e17 has no [20] cell (October 18), so the group's demand followed from
  classification, as the challenge found. The draft also contrasted arm pairs at one tip radius,
  which compares different lattice states with different gaps and ages ("Changing geometry
  prevents treating different snapshots as a fixed-geometry causal test", October 18 findings,
  lines 79-80). Both were dropped before registration: the tip side now holds the tip ring too,
  rule-zero cells sit outside the split, and no contrast is read
  ([protocol](#wp7-lead-2-protocol-saved-field-read-registered-2026-12-05-before-any-read-code),
  items 3 and 9).

Append as work proceeds.

## Plan changes

Recorded as they are made. The maker authorized changes by the executing agent on 2026-11-29 (see
Budget and limits). Commit `536f757` holds the plan before any of them.

- **2026-11-29, WP2 restore route.** The plan named the levitation archive's record. The rows
  Phase 9 scored are the Phase 8B normalized histories, and their NAS collection
  `phase8b-derived@2026-08-15` is catalogued `provisional`, which `assets:restore` refuses
  (`collection-not-active`). The governed route is the active collection
  `research-private-freeze@2026-08-11`, which holds `harrison-2016.zip`, followed by the registered
  Phase 8B producer run in memory. Nothing was copied around the tool.
- **2026-11-29, score grid.** The grid is integer seconds 0 to min(499, last whole second
  observed), not always 0 to 499. Histories 805a, 805b, 805h and 805l have 450, 464, 324 and 312
  samples ([launch manifest](../../evidence/phase9-dbt-six-history-development-v3/launch-manifest.json)).
- **2026-11-29, transport outside 205–240 K.** `phase9DbtContinuumTransferKgM1S1` refuses the ten
  other histories, which were measured at 240.15 to 242.25 K. The comparator rebuilds the same
  expression from that module's exported primitives, and a test asserts bitwise equality with the
  Phase 9 function inside its domain.
- **2026-11-29, kinetic flux convention.** `vKin` is multiplied by core's own ice density
  (`C_ICE * M_MOL`, 930 kg/m3), so the product is the saturation vapor density times the molecular
  speed. Phase 9's 910 kg/m3 belongs to the particle's mass and radius only. The plan did not
  say which ice density multiplies `vKin`, and the kickoff brief called it a convention choice;
  multiplying `vKin` by 910 is a 2.2% error in the flux, and it is reported only as a sensitivity.
- **2026-11-29, forecast marking rules** added under the forecast table before any kinetic arm was
  scored.
- **2026-11-29, fact-check corrections.** Read-only checkers (same model as this session, no
  shared context, nothing executed) compared the factual statements in this plan and in decision
  0063 with the artifacts they cite. Five of six had reported when this was committed. They found
  no statement that was simply wrong and about twenty that were imprecise; each one used here was
  re-verified against its source and corrected in place. The ones that change what a later step
  should do:
  - The four fine rows test the width contrast at a 5 s preparation on 0.175 µm cells, not the
    4.4375 s to 4.50 s timing boundary, so their endpoints are a representation check and not a
    "grid verdict" on that boundary (WP0, Tried and rejected).
  - The sphere reference is exact only for a steady sphere with a constant coefficient; it has no
    time-dependent solution and labels its nucleation-limited case a physical reference
    (Approach; bears on V1 and K5).
  - A single static 3D solve carries a fixed-σ shell on the finite domain; the monopole-matched
    shell exists only after an interface update (WP1).
  - The November 22 failure needs the production coefficient's drop to zero at exactly zero
    supersaturation, which a constant test override lacks (WP1).
  - No regression test from the three retained failure checkpoints exists yet, and the diagnosis
    asks for a registered repair with further checks (lessons table, WP3).
  - The pause/resume witness covers the existing stepping on one N64 representative; a new
    stepping mode needs its own (Budget and limits, WP8).
  - The suite-integrity check for test-only hooks reads `runner/src/main.ts` only (lessons table).
  - Counts now carry their unit and denominator: 420 losses of signed-plane openings in 393
    histories; six-neighbor ring completion in 42 of 42 prospective losses and 414 of 420 earlier
    ones; a partial-fill difference of 0.175 or 0.1875 cell between the 4.25 s and 4.50 s
    preparations; the group that changed with timestep was the tenth after the switch.
  - Phase 9 did score models against measurements (bulk-transfer rules on six levitation
    histories and a planar-facet diagnostic); what is new here is a score of the published
    attachment kinetics, and later a solver-level score (Goal).
- **2026-11-29, authority audit.** One checker asked which charter clauses the decision touches
  without quoting them (lesson E3). The decision record now lists what it does not authorize.
  The plan carries the consequences as steps: a further decision record before WP3's event
  stepping and before the rough-site repair; the WP5c fitted arm only under its own record; a
  resume witness in the new mode before WP8; a named far field for every K and V case; constant
  kinetics before nucleation-limited kinetics in the axisymmetric solver; a recorded fairness
  check for the levitation comparison; and run registration inside this plan. G5 now says what
  happens to 5d, whose window ran a week past the gate.
- **2026-11-29, G1 review.** The non-author review (Claude Opus 5.5, three agents, no shared
  context; [record](../../evidence/phase10-kinetic-sphere-v1/review.md)) found no blocker and
  reproduced the table independently. Changes it caused here: the marking rules inherit the
  Phase 9 search's structure and tie rule only, since the constant is scanned on 500 log10
  intervals against Phase 9's 256; the G1 rule, written for one score, is read on two as "20 to
  50" and "under 5" needing both facet scores and "87 or above" triggered by either; forecast F2
  selects its eight histories by name; and the G1 band is recorded as not robust to the stated
  measurement ranges. The planning checkpoint "about 84" used Phase 9's saturation density; with
  core's the number is 85.5.
- **2026-11-29, last checker.** The sixth checker reported after the acceptance commit: 251
  statements checked in all, 147 confirmed, 103 imprecise or unsupported and one wrong, the G5
  date against the WP5 window, already fixed above. Its remaining items are applied here: gate
  rules G1 to G3 now read every outcome; K5 follows WP3 and reports with G4; 5d starts after WP6
  ends; WP3 records sweep counts and the mode; the WP8 cap is for the three items together.
- **2026-11-29, source reading.** Six papers were read from local copies; four new records are
  under `research/`. What changed:
  - *The G1 lead is narrower than the gate reading suggests.* The measuring group's own fits use
    curve shape and agree with the absolute-rate fits here only at 28.6% and -35.7 C. At 17% and
    below the growth curves have a near-diffusion shape while the rate is about half the
    continuum's, so on a sphere those histories do not test attachment kinetics, and M1's match
    at 4% is not evidence for M1. WP5a should treat the 28.6% histories as the test of the
    kinetics and the others as a test of the rate scale.
  - *The stated conditions are not one consistent public set.* Two separate readings of the 2020
    manuscript found no statement that the 2016 conditions were recomputed: five of seven run
    families keep the 2016 archive value to rounding, and the table keeps 28.6% where the paper's
    flat-plate value is 32.6%. The project's source records `research/pokrifka-2020.md` and
    `research/harrison-2016.md` describe the table as corrected conditions on a revised
    calibration. Those records are bound into Phase 8B and Phase 9 evidence, so they are not
    edited here. The finding is in `research/phase10-wp2-source-currency.md`. A governed
    correction of the records is owed before any later comparison leans on the stated
    supersaturations; the 2016 paper's full text, which no reader could open, is the missing
    source.
  - *M1 at these temperatures is a prescription.* The M1 paper shows no barrier measurement, its
    own observations stop at -24 C, and it gives every non-faceted surface a coefficient of one.
  - *WP4:* the far field moves from 20 to 200 radii with a monopole condition, and the design note
    under WP4 replaces the open question about the surface rule.
  - *A wrong identification.* Session 1 took the shelf file `1211.5555v1.pdf` for the 2013
    cellular-automaton paper. It is a different paper. The 2013 paper is still to be obtained.
- **2026-11-29, downloads.** Under the maker's standing permission of that day ("you should have
  all permission to download anything"), three papers were fetched from arXiv into the ignored
  `research/` folder of this worktree, with their hashes in the tracked records:
  `1509.08543v1`, `physics/0610038v3` and `0807.2616v1`. They are not on the NAS yet. They can
  be fetched again from the recorded URLs, and NAS publication under the governed procedure
  comes before this worktree is closed.
- **2026-11-30, WP1 protocol.** Registered under WP1 before any harness code: the harness path;
  two totals in place of one "total vapor flux", with G2 read on both and decided by the worse;
  the reference body and cavity; the roster; K2's short axis read as a semi-axis; K3's sizes; K4
  judged on the change of the same-condition error. Reason: on a hexagonal-prism shell with two
  unequal totals, the plan's single flux, its sphere reference "with the same shell radius" and
  its 1% domain rule had no defined meaning. The 150 core-hour estimate for WP1 becomes about 15.
- **2026-11-30, WP1 results.** K1 to K4 ran and were reviewed the same day
  ([results page](../../evidence/phase10-known-answer-v1/README.md)). What the plan had wrong or
  lacked: it had one "flux" where the oracle has two totals, and the growth total is -31.6% to -18.2%
  at the marks; F5's 1 to 5% holds for the transport total at 3 of six marks; K4's one-point rule
  on the same-condition error is not met in 6 of 12 pairs, which is consistent with a fixed offset
  reading larger in a smaller cavity; and the rows cost 4.7 core-hours against the 150 first estimated. By the
  registered rule G2 reads stop for repair, eleven days before its date. The maker decides. A
  change to the fill rule or the boundary law is a change to a numerical contract and needs its
  own decision record and protocol first; WP8 stays closed meanwhile, and K5 waits for WP3.
  A second review pass then found the first results page explaining more than its rows support:
  the half-cell offset accounts for most of the transport error, and the growth error holds
  steady with size, at fast kinetics only. The page was rewritten the same day; no number moved.
- **2026-11-30, decision record 0064 drafted.** Asked whether to draft a record for a
  vapor-conserving closure, the maker answered "Draft the record".
  [Decision 0064](../decisions/0064-add-boundary-pixel-balance-surface-policy.md) is proposed and
  authorizes nothing; WP1b above holds the steps that would follow acceptance, and F18–F26 are
  its forecasts. What the plan and the K1–K4 page did not have:
  - *The source's unit factors assume the source's grid.* The monograph defines its grid spacing
    as the prism-terrace spacing and says its unit `G_b` and `H_b` on the primary facets follow
    from that choice; the 2008 paper, in this project's convention, gives the prism class
    `sqrt(3)/2`. The plan and the page had derived the flat-prism `4/3` from the stencil alone.
    Read on rendered pages for printed pp. 204, 205 and 208 and for the 2008 paper, and from
    extracted text for p. 209 (the record, Context 2).
  - *Two more ways the current rule fails to balance*, read from the code and seen only in a
    [design probe](../../evidence/phase10-closure-design-probe-v1/README.md), not on the oracle:
    a boundary pixel with no usable opposing cell is set to zero and credited nothing, and the
    boundary value can add vapor. The page had said the comparison inside an opening was unknown.
  - *What the proposal does not fix.* G2 still does not pass (forecast F19: worst band
    recorded; F24: the harness verdict reads a failed domain check), so WP8 stays closed and a
    4% to 8% offset is carried. A rounded surface at slow kinetics stays inexact and does not
    converge. Production kinetics, growth in time and openings stay untested by its protocol.
  - *Where the kinetic condition sits.* The proposal keeps it at the centre of the first vapor
    row. On a moving flat facet with a constant coefficient the probe finds that exact and a
    face-placed condition slow, by 0.8% to 2.6% over its twelve rows and by an estimated 4% at
    the marked ball's scale. The static rows compare with the attached body alone and so favour
    the face, by about the same amount. Which reference governs, a body at rest or a growing
    one, is the modelling choice the record puts to the maker.
  - *The warm lead.* It was measured under v6 in openings a few cells wide, where the record
    finds v6 least trustworthy. Whether it survives the new policy is open; a matched re-run
    under both policies would need its own roster here before any further claim rests on it.
  - *A caution for K5.* In the probe a lattice ball at `alphaHK` 1 roughened under the v6 arm and
    under the proposed rule, so K5 at that coefficient would not test a sphere. K5's coefficient
    and stop size should be chosen with that in mind when WP3 registers it.
  The record of the 2008 paper gained its hexagonal-grid equations (section 4a). The probe ran
  eleven registered rows under candidate rules before any protocol; the record and F18–F26 say so
  and forecast the other 23. One non-author review on a different model found no wrong number
  and two blockers in the first draft: its case for the placement of the kinetic condition, and
  acceptance criteria that could not fail. Both were repaired before the commit, and a bounded
  follow-up found no blocker
  ([review record](../../evidence/phase10-closure-design-probe-v1/review.md)).
- **2026-11-30, decision 0064 accepted; WP1b protocol registered.** Asked to accept as written,
  add the face-placed variant as a second arm, accept with the fallback area, or reject, the
  maker answered "Accept as written". The charter is at v1.33 in the record's exact wording.
  The specification holds the rule, the derivation of the `3/14` factor and tests 8 to 11, and
  the specification, the monograph review, education chapter 21 and two working-rule warnings
  now say that the source's unit factors assume the source's grid. Nothing in the rule, the
  criteria or the forecasts changed at acceptance. The protocol fixes four things the record
  left to it: the name is final; the harness keeps the committed v6 row and table forms and
  gives the new policy its own; criterion (c) needs both of its trends; and the eleven rows
  the probe ran are listed by id, so the 23 forecast rows are fixed before any run. WP1b's
  fourth step said "tests (a) to (d)", which predates the record's follow-up; it now says (a)
  to (c), with G2 and K4 reported beside them.
  *What the plan and the record had wrong.* Both expected the name to be added in
  `core/src/libbrecht.ts` and named only provenance records and the retired radial packet as
  holders of that file's bytes. A read-only map before any code (workflow `wf_3247368a-405`)
  found that the frozen Phase 9 M-F/M-K2 protocol lists the file as an entry artifact and that
  an existing test rehashes the live file against it, which the author then confirmed by
  reading the test and hashing the file. One added byte would fail that test, the record's
  rule for that is to stop, and this program may not edit a Phase 9 protocol. The repository's
  pin wins over the plan: the file is not edited, the fifth name is registered in a new core
  module that wraps the executed guard, predicates and classifier, and no existing test or
  pin changes (protocol item 0). The decision is unchanged. Three additions the record did not
  list are registered with it: the runner's command line refuses the policy until a growth
  roster exists; a row's saved stage names its policy; and one test shows the new policy is
  not `aggregate-hv-g1h1-v4` under another name. The same map found the traps table's row
  about the source-reading test worded the wrong way round, now corrected, and three education
  passages outside the record's list that describe the aggregate policies as the only ones
  (two glossary entries and one sentence of chapter 22); they are left for the commit that
  lands the code, when what they should say is settled.
- **2026-11-30, WP1b implementation committed, before any registered row.** It follows protocol
  items 0 to 2, with small additions, none of which changes the rule, the criteria or the
  forecasts. The area negative controls sit in their own test file,
  `solver-cpu/test/lk-balance-policy-negative-controls.test.ts`, because the module replacement
  they use applies to a whole file. After a reader's completeness pass over the map, the decode
  side of both resume formats and the second direction of the GPU conversion each gained a
  refusal case with its control, where the protocol named only the exports and one GPU case.
  A third glossary entry (surface policy) is scoped beside the two named, and chapter 22's line
  citation, already stale, is replaced by the function's name. One inherited limit of the
  boundary solve is recorded by an executed test and in WP1b's traps table (the last row).
  The same pass named three live checks the map had not listed: the workpack's text rule for
  `solver-cpu/src`, the suite-shape pins, and that manifest-listed evidence must be staged.
  None fails.
- **2026-11-30, WP1b rows run; the session's model changed.** After part 1 of the non-author
  review the maker switched the session from Claude Fable 5.2 to Claude Opus 5.5 because of a
  usage limit. The rows, the results page and what follows are Opus 5.5's, so part 2 of the
  review uses a third model. All 34 rows, the restart proof, the table and the acceptance step
  ran at `2105e7c` with the protocol's commands. The three criteria are met and F18 to F25 hit
  ([results](../../evidence/phase10-known-answer-balance-v1/README.md)).
  *Where the protocol met the run.* The longest row, `k1-ball24-a0p01-k4`, took 60.6 minutes,
  just over Decision item 8's hour. The protocol reads that rule as met for static rows by the
  restart proof; that reading is reported to the maker, not assumed. The protocol's cost note
  said the probe needed about 5% more sweeps; the oracle needed 1.9% more over all rows and at
  most 6.6% on one. In the mutation check, the mutant that leaves `[20]` pixels out of the
  exchange total stops every maintained-shell relaxation from converging, so its full run only
  waited out test timeouts. It was stopped by hand and run again with `--bail 1`.
- **2026-11-30, the maker's decisions after WP1b.** Asked which policy K5 and V5 run under, with
  the other open WP1b questions listed (G2's reading, the one-hour rule, a warm-lead roster),
  the maker answered "I have no idea and will take all of your recommendation". The agent's
  recommendations are therefore the decisions:
  - *Policy.* K5 and V5 run under `balance-hv-facet-v7`, and so would WP8 if it opened. Each
    growth roster under it carries the matched `aggregate-hv-g1h1-v6` control that decision 0064
    item 8 requires. Reason: the policy has one total and met (a) to (c) for 1.9% more sweeps,
    while under v6 the growth total was 0.60 to 0.79 of transport on the 34 static rows, so a V5
    read against v6 would mostly measure that known deficit, as the record's Alternatives say.
  - *G2.* The computed reading stands, and it is not a pass. Nothing stops, because the worst
    band is recorded. Every later 3D result carries its policy's recorded error: +4.3% to +8.2%
    at the marks under the balance policy, and the growth total's -31.6% to -18.2% under v6.
    WP8's opening condition is not amended after the result. With each row's cavity term
    removed the K4 change is at most 0.039 points under the balance policy; that is context,
    not a pass.
  - *The one-hour rule.* The restart proof, recorded before the roster started, meets Decision
    item 8 for these static rows, and nothing is re-run. A later roster estimates each row's
    time from a measured cost before launch and stages, or proves resume for, any row expected
    to come near an hour.
  - *Warm lead.* No roster now. The warm rows change conditions with a `timelineEvent`, and
    decision 0064 refuses timeline events and the runner flag under the policy, so a matched
    re-run needs a further record first. The WP3 record says whether event stepping and timeline
    events run under the policy; if they do, the matched pair is registered with it. Until then
    the portfolio carries the warm lead's dependence on v6 as a recorded unresolved check.
    *Corrected 2026-12-01, at the acceptance of decision 0065:* the premise is wrong. The warm
    rows use decision 0059's early-only width option at constant environment, not a
    `timelineEvent`. Event stepping runs under the policy and timeline events do not; the warm
    rows need neither, but v7 refuses their width option, so the warm lead stays a recorded
    unresolved v6 dependence.
  - *Completed v4 to v6 evidence.* No note is added to it; it stays byte-stable. The bias is
    stated in the charter (v1.33), the specification (§4.4) and both WP1 pages, and operating
    rule 8 covers new pages.
- **2026-11-30, order of work after G2 (the agent's change).** With G2 not passed WP8 stays
  closed, so G3's ratio no longer opens anything by itself. WP4's transport cases V1 to V3 come
  first: they are on the path to every January comparison, and need no new record. WP3 follows;
  it still carries K5, the first growth test of the balance policy, and the rough-site repair,
  and its decision record is drafted for the maker before any stepping code. G3 is reported on
  its date, or with a dated record of why it has none.
- **2026-11-30, WP4 V1–V3 protocol registered (the agent's).** The
  [protocol](#wp4-v1v3-protocol-registered-2026-11-30-before-any-solver-code) was drafted by one
  agent from three read-only maps, challenged by two read-only skeptics who saw the draft but not
  the maps or the author's reasoning (a numerical one on Claude Opus 5.5, the author's model, and a
  rules one on Claude Sonnet 5.5), and revised. A fact check then traced 38 of its numbers to the
  probe outputs or reran them (34 confirmed, none wrong; three ambiguous wordings and one
  untraceable output line are corrected or labelled in the text), checked 39 statements about the
  repository and this plan (one wrong, a Phase 8 pin on the root `.gitattributes` that no longer
  exists, corrected), and transcribed the two disc values from the paper with the Rule 12 check
  ([record](../../research/1801.08202v1.md); PDF 1,430,801 bytes, sha256 `26032d0f…`, in the
  ignored `research/`). The probe, reader 3's scripts and the reruns are committed as evidence.
  Where the protocol reads or changes WP4's text:
  - *V1b's reference.* WP4 named "the kinetic-sphere solution of WP2". WP2's comparator carries
    heat conduction and Phase 9's diffusivity, so V1b is compared with the heat-free kinetic-sphere
    equation with core's transport, under its own registration.
  - *Same far field.* A monopole condition at 200 or more crystal radii is admitted as free space:
    exactly for a centred sphere, and within about `(R_c/R_out)^2 = 2.5e-5` for V2's spheroids and
    discs. This replaces WP4's "compared only with a reference under the same condition" for those
    bodies. A Dirichlet shell and a source plane are compared only with the formula at their own
    radius or distance, so the solver also carries Dirichlet, source-plane and no-flux outer faces,
    for V3 and the 20-radius box control.
  - *Marks.* V1's 2% applies to the three constant-`alphaHK` static rows and to growth at
    `alphaHK` 0.1 and 0.01 at 16 cells (time to 1.5 times the radius, on a compact sphere); growth
    at `alphaHK` 1 is reported only. V2's thin disk is read as solid cylinders of `t/a` 0.1 and
    0.01 against the paper's tabulated values; the 2% mark applies to the spheroids at a short
    semi-axis of 16 cells and to the two one-cell-thick discs.
  - *V1 growing, and what follows a miss.* The probe reads the growing sphere +2.49% (`alphaHK`
    0.1) and +3.27% (0.01) slow at 16 cells, a lag that falls as one over the cells per radius
    (Tried and rejected). The 16-cell mark is not changed after the probe: if the solver agrees, V1
    and G4's V1–V3 reading are unmet and F8 misses. WP4's "Only then V1b" would then stop kinetics
    in this solver, and with it V4, V5 and WP5, on a first-order resolution error. So, before any
    code: the 32-cell growing rows are then read against the same mark, and if both meet it with
    every other mark, check and control, V1b may proceed with its marks read at 32 cells per
    radius, while V4 and V5 measure their own grid error as registered; otherwise kinetics waits
    for the maker. This reads decision 0063's "closed-form transport checks pass before any
    Libbrecht kinetics run in it" at the resolution of use. The maker may overrule it.
  - *Stepping and mass.* The design note's "within rounding of that time" is read as
    `f >= 1 - 1e-12`, each completing cell booking its unsupplied `(1 - f) V` as a reported
    rounding credit. WP4's "mass conserved to rounding" is read as check 8, the ice ledger to 1e-12
    of the start volume; the field's inflow and uptake agree to 1e-9 as a convergence test.
  - *Area factor.* The design note's "local fit to the interface" is the direction from the
    centroid of the filled cells in a 29-cell window, chosen on the V1 static rows (Tried and
    rejected); the facet clause, a factor of one on a facet, waits for V4.
  - *The walk.* WP4 adds a coaxial-cylinder body to `verification/known-answer/walk-on-spheres.ts`,
    WP1's harness file; a new test pins the existing bodies' walks bit for bit.
  - *Dates and run length.* The V1–V3 table is committed by Dec 18, WP4's check date, and G4
    reads it on Dec 24; V1b takes its date when it is registered. Each row's time is estimated from
    the solver's measured cost on the vertical slice before the other rows start (the one-hour rule
    above).
  - *Open choices,* settled as the author recommended: the expected miss is recorded with its
    coefficient; the radius-3 window stays for V1–V3; the perfect absorber is a named arm; growth
    at `alphaHK` 1 is a diagnostic; `verification/**/*.ts` joins the root typecheck; all nine
    absorber staircases get walks; the held-out rows are at `alphaHK` 0.01 only; V1b's reference is
    the heat-free equation; the seventeen probe files are kept.
- **2026-11-30, decision 0065 proposed (the agent's).** WP3's further record,
  [decision 0065](../decisions/0065-add-event-stepping-accelerated-relaxation-and-rough-site-completion.md),
  was drafted from a read-only map, challenged by two read-only skeptics (numerics on Claude Opus
  5.5, the author's model; authority on Claude Sonnet 5.5), revised, then reviewed once more by a
  non-author on Claude Sonnet 5.5 with a numerics and an authority lens. That review found one
  blocker, proposed charter sentences that were untrue for updates advancing no time, and gave the
  verdict "accept after fixes"; every finding was applied or answered in the record's revision,
  and no further pass ran (Rule 14B). Neither review ran the solver or a test. The record adds
  opt-in event stepping and accelerated relaxation under `aggregate-hv-g1h1-v6` and
  `balance-hv-facet-v7`, and a severable completion of the boundary solve at the rough-site zero
  crossing under v6 only; defaults, registered protocols and archived evidence do not change. It
  also finds this plan's warm-lead premise wrong: the warm rows use decision 0059's early-only
  width option, not timeline events, and v7 refuses that option, so the warm lead stays a
  recorded v6 dependence; the correction is made at acceptance. Forecasts F30–F33 join the table.
  Nothing in WP3 starts before the maker answers.
- **2026-12-01, WP4 item 3 amended before any evidence run (the agent's).** The build ran as one
  implementation lane on Claude Opus 5.5, a conformance check on Claude Sonnet 5.5 that read the
  code but not the builders' reasoning, and a fix lane. It implemented item 3 as registered and
  ran every row into the ignored `out/phase10-axisymmetric-dev/`: development runs, not evidence.
  Five static V1 rows, among them the marked `v1s-16-a0p01`, ended in the named failure at 20,000
  iterations, as did `v2p-32` and the first solve of the four 16- and 32-cell growing rows at
  `alphaHK` 0.1 and 0.01; where the probe has a value, those static errors still matched it
  within 0.0013 points. The
  registered residual test is below what float64 reaches on those rows (Tried and rejected). As
  registered, V1 and V2 would be unmet, F8, F27 and F28 would miss, and the 32-cell reading would
  fail, all for a reason of arithmetic, not transport. The first test is therefore replaced by
  the residual of the diagonally scaled system, at the same 1e-12; the balance test and the
  iteration limit stand, and each solve also reports a one-norm bound on its uptake's error.
  - *Why it is adequate.* On every stored operator the nearest doubles of the exact solution
    read at most 3.3e-14 under the new test, a margin of about 30, while fields stopped at a 1e-9
    plain relative residual read at least 9.6e-11. A rerun of all 46 rows under the new test
    (scratch: the solver's `pcg.ts` replaced in memory) converged both starts of every static
    row, in at most 1,779 iterations (`v2p-32` from `-sigma_inf`, where the balance test binds),
    and every event of the seven growing rows. Static totals moved by at most 2.6e-14 relative
    against the development runs; the uptakes of the accepted fields (the start from zero, and a
    growing row's final field) are within 5.4e-13 of the exact solutions'; the one-norm bound on
    those fields reads at most 1.1e-8; the two starts agree within 1.8e-10,
    against check 5's 1e-9; and the 46 rows took 147 s, the longest 62 s. Scripts and logs are in
    [`item3-amendment/`](../../evidence/phase10-axisymmetric-v1/item3-amendment/).
  - *In-sample, and what was seen first.* The test was chosen after the development runs of the
    registered rows, so it is in-sample for them. It changes when a solve stops, not what it
    converges to, and nothing in the discretization, references, marks or forecasts changes. But
    those runs, and the rerun, computed every row before this amendment, the held-out spheres
    (F27) and the 16-cell growing rows (F28) among them, and under the new test both forecasts
    would hit while under the old one both rows end in the named failure. F27 and F28 are marked
    on the evidence rows under the amended item 3, counting a row only when every solve it reports
    converged (marking rules); the results page also states both marks under item 3 as first
    registered, where F28 misses and F27 misses by that convergence clause, its values being
    inside 0.5% under either test (corrected after the review). The rerun also reads V1 growing
    +2.50% and +3.27% at 16 cells,
    so V1 and G4's V1–V3 reading stay unmet and F8 misses either way; the 32-cell rows read
    +1.22% and +1.58%.
  - *Two corrections.* Item 5's first-order Richardson figure is +0.85%, not +0.86%: the reruns'
    split rows give `2 x 0.6842 - 0.5138 = 0.8546` percent
    ([`review-reruns-output.txt`](../../evidence/phase10-axisymmetric-v1/probe/review-reruns-output.txt),
    lines 33 to 35). And check 3 on a growing row recomputes only the final solve, since earlier
    events' fields are not published; the text says so and the results page states the limit.

- **2026-12-01, WP4 V1b protocol registered (the agent's).** The
  [protocol](#wp4-v1b-protocol-registered-2026-12-01-before-any-v1b-code) was drafted by the
  agent (Claude Opus 5.5) from a scratch design probe by one agent on the same model, which built
  the nonlinear closure, compared Picard and Newton and ran every row but the held-out ones. Three
  read-only challengers then worked in one workflow, each given the draft, the probe and the
  repository but not the author's reasoning. The numerics challenger (Claude Opus 5.5, the
  author's model) reran this design on the probed static rows from both starts and on the growing
  rows at 8 to 32 cells, tried four second starts, checked the closure's convexity and the
  references against an independent integration, and ran both closure controls with check 3
  recomputed. The rules challenger (Claude Sonnet 5.5) checked authority, the repository rules and
  consistency with WP4. The fact checker (Claude Sonnet 5.5) traced every number to the probe and
  every repository statement. All three found no blocker. Their should-fix findings and notes were
  all applied: a balance clause in the inner stop, so Newton cannot repeat an iterate; a second
  start that does not fall back onto the first; a control that must fail check 3; a named
  comparator for check 11; F36 restricted to the held-out rows; the authority statement, the
  prism arm's diffusion limit and the Rule 12 line; and several counts and wordings. Not run by
  anyone: the held-out rows, deliberately, and the inner balance clause, added after the
  challenge. No second pass ran (Rule 14B). Where the protocol reads or changes WP4's text:
  - *Resolution.* V1b's marks are read at 32 cells per radius under item 6's 32-cell reading; the
    WP4 line names 16 cells for V1 and none for V1b.
  - *Reference.* The heat-free kinetic-sphere equation, as recorded with the V1–V3 protocol.
  - *Closure.* One coefficient per boundary cell at its own surface value, a choice the WP4 line
    leaves open; the top-terrace rule waits for V4.
  - *Outer tolerance.* 1e-11 on the nonlinear residual, where item 3 has 1e-12 on the linear one,
    so that the inner solve sits below it with a margin. The inner solve's attainable scaled
    residual is 1.30e-13 at worst (the 32-cell basal growth grid), so inner targets of
    0.5 × 1e-12 and 0.1 × 1e-11 leave margins of 3.8 and 7.7 times, and the nearest-doubles floor
    of the outer measure is at most 3.2e-14 (margins derived from the probe's `floor-growth.log`).
    The probe's growth rows ran with a line search that never damped a step.
  - *Second start.* The constant arm's field at `alphaHK(sigma_inf)`, for the reason item 3 gives.
  - *Controls.* Two rows and two module replacements, one of them on check 3.
  - *Held-out rows* at 24 and 48 cells, with forecasts F34–F36.
  - *Checks.* Item 8's numbers are kept, check 6 does not apply, and checks 10 and 11 are added.

- **2026-12-01, decision 0065 accepted (the maker's).** Asked "Decision 0065, the optional solver
  modes WP3 needs before any of its code: accept it as written (my recommendation), accept it
  without item 8 (the fix for the one case where today's boundary solve stops with an error), or
  reject it?", and in the same message "Keep both calls above (my recommendation), or hold V1b?"
  about the WP4 item 3 amendment and item 6's 32-cell reading, the maker answered "Hello, follow
  your recommendation".
  [Decision 0065](../decisions/0065-add-event-stepping-accelerated-relaxation-and-rough-site-completion.md)
  is therefore accepted as written, item 8 included, and both WP4 calls are kept, so V1b is not
  held (Open questions). The charter is at v1.34 in the record's exact wording, item 8's sentence
  included. The specification holds the record's items 1, 3, 4 and 5 under component 4, item 2
  in §4.3, the zero-crossing completion under component 3 and tests 12 to 16 under component 6,
  with the scoped sentences of §4.1, §4.3 and components 1, 3 and 4; AGENTS.md's ledger warning
  gains one line. Nothing in the record's decision, criteria or forecasts changed at acceptance.
  Item 9's corrections to this plan:
  - *The warm lead.* The "Warm lead" bullet of "the maker's decisions after WP1b" and the open
    question after the WP1b results page assumed the warm rows change conditions with a
    `timelineEvent`. They use decision 0059's early-only width option at constant environment.
    Asked whether event stepping and timeline events run under the balance policy, the record
    answers that event stepping does and timeline events do not. The warm rows need neither, but
    v7 refuses their width option, so the warm lead stays a recorded unresolved v6 dependence.
    Both places carry the correction.
  - *WP3's steps.* The first is done; it follows the spec's rule for the unattached `f = 1` cell
    and replaces the spec's snap of tied cells with item 3's margin, and since the record requires
    the protocol rather than committing it, a step for the protocol follows it. Accelerated
    relaxation is the accelerator named in the protocol, wrapping the existing sweep (item 2);
    the conjugate-gradient fallback, which would replace the sweep, is dropped. Event stepping
    has no scheduled environment events and no 1% rule (items 1 and 3): the mode refuses
    timeline events, and item 3 (b) keeps the monopole shell self-consistent. The repair is item
    8, checked by the first four `futureChecks` of the November 22 diagnosis (test (iv)).
    Acceptance is by tests (ii) and (iii): (ii) runs from each row's pause state through the
    second attachment batch after it so that relaxations after attachments are measured, and
    (iii) runs once at exactly 4.375 s and once at each row's recorded switch time, which
    separates stepping from the late switch.
  - *K5's trigger* is test (i) passing and test (iii) matching, in place of "WP3's event-stepping
    step passes its convergence check".
  - *The G3 row* reads the ratio test (ii) defines, total plain over total accelerated wall time,
    which opens nothing while G2 has not passed.
  - *F7* had no marking rule; it now has test (ii)'s (marking rules).
  - *The three WP3 lessons rows* point to their tests: the stepping change to test (i), the
    boundary repair to test (iv), and accelerated relaxation and event stepping to the record's
    checks (spec tests 13, 16 and 12).
  Next, before any WP3 code: the protocol, committed here with rosters, harness path, commands,
  test files and cases, and the record's criteria verbatim. K5 waits for WP3.
- **2026-12-01, the 2013 cellular-automaton paper read (the agent's).** The maker asked the agent
  to download it itself ("You have to use the computer for download, I am not available"). The
  publisher's file, the only open-access copy Semantic Scholar and OpenAlex list (CC BY), sits
  behind Cloudflare's interactive human check, which the agent may not complete, so the copy came
  from the Internet Archive's captures of that same file; the 2015 and 2020 captures differ in
  bytes and match word for word in text ([record](../../research/libbrecht-2013-174806.md)). The
  WP4 reading step closes and the design note changes in three places: its sources; what the
  reading settled (no paper of the three tests grid convergence, the 2013 kink value is the facet
  value over `sqrt(2)`, the 2013 cell bound is `X0/alphaHK`, and its validation lowers the far-field
  supersaturation by 30% to offset its own error); and a sixth failure mode for V4, one-cell-wide
  features without surface energy, which the 2013 paper shows on a capped column at -15 C. No
  registered protocol, mark or forecast changes. The PDF joins the four sources owed to the NAS
  before this worktree closes.
- **2026-12-01, WP4 V1b built and run (the agent's).** The build ran as a solver part and a
  harness part on Claude Opus 5.5 (a first attempt, cut off by an API connection error, left a
  draft that was reviewed and kept), a conformance check on Claude Sonnet 5.5 and a fix lane. The
  conformance check raised five notes. One was fixed: check 3 on a growing row now also tests
  every earlier event against its own record. Four were answered without code changes, and one of
  those corrects the protocol's wording (item 8 now says check 2 also sees the closure; the
  requirement is unchanged). No held-out row ran before the evidence run. The evidence run from
  `6c2ad4f` met V1b with F34 to F36 hit; one non-author review on Claude Sonnet 5.5 found no
  blocker, and its four should-fix findings, all on the results page, are applied; the exact suite
  passed at `df4b3df`.
- **2026-12-01, WP3 protocol registered (the agent's).** The
  [protocol](#wp3-protocol-registered-2026-12-01-before-any-wp3-code) was drafted from three
  read-only maps of the solver, the archived assets and the costs, then checked by three read-only
  challenges: numerics on Claude Opus 5.5, the drafter's model, and rules and facts on Claude
  Sonnet 5.5, each without the session's conversation. Their 32 findings, one a blocker (the 1e-6
  stop as first drafted could not fail (ii)), were applied except where the change log in
  [`evidence/phase10-oracle-modes-v1/challenge/`](../../evidence/phase10-oracle-modes-v1/challenge/)
  says why not; the maps, the numerics challenge's scratch probe and the findings are committed
  there. It commits what decision 0065 item 9 requires and settles what the record leaves open:
  - *Accelerator.* Anderson acceleration of the existing sweep, depth 10, on the free cells, with
    the normal equations kept incrementally (the probe found the recomputed form could cross G3's
    floor), every sweep tested by the unchanged dual criterion, so the final plain sweep decides
    convergence without a separate inner stop (item 2). If G3's wall ratio is under 3,
    optimization stops.
  - *Test (i).* Phase 2b's frozen controls (CAK_A1, `sigmaInfinity` 0.002) on a 64³ domain under
    v6 and v7, N = 10 groups, fixed, lowered to 8 or 6 only by a dated wall-time entry if the
    costing step projects a run or case over the record's hour; per-cell and per-pair readings of
    the fourfold, order and monopole clauses (R-i1 to R-i4).
  - *Test (ii).* A fixed window from each pause state to the relaxation after the second batch,
    U₂ read from the restored archive before any run; "reproduces" read as bit for bit on every
    archived field; each relaxation's convergence recomputed from its report.
  - *Test (iii).* Post-switch groups strictly after the cutoff; a construction check that the
    harness's default build reproduces the archived c00625 prefix before any event run.
  - *Test (iv).* The 34 v6 known-answer rows rerun with the option through one new flag of the
    known-answer harness; their constant test coefficient keeps the completion from acting, so
    the rerun checks only the plumbing; "the table stays bit-identical" read as every field outside
    each row's `run` block at the committed chunk size, and "existing suites with it on" as an
    identity test on the scenarios they pin (R-iv4, R-iv5).
  - *Mutations.* Executed on patched copies of `solver-cpu/src` under `out/`, never on the tracked
    source, because WP4 work shares this worktree. The 1e-6 stop also drops the divergence test in
    the accelerated arm, because at (ii)'s tolerances that test decides every acceptance; every
    mutation run must show its mutation acting; a mutation is met when its test fails as a whole,
    as the record says, and an insensitive case alone rejects nothing.
  - *Forecasts.* F37 (G3's wall ratio, 70%) and F38 ((iii)'s c00625 match, 75%) added. Marking
    rules fixed 2026-12-01 before any WP3 code: F37 and F38 with inclusive bounds, F37 on R-ii4's
    G3 ratio and F38 on R-iii2's c00625 pass rule; F31 by (iii)'s own pass rule applied to its
    words against the c00625 archive, hole-filled cells moved to the batch whose attachment made
    them eligible and ties within one archived default step excused, the literal reading reported
    beside it (item 8).
  - *Review.* One non-author review engagement, after the evidence runs and before the results
    commit, which is also G3's review (Rule 14B; operating rule 6).
  - *Readings for the maker to overrule:* R-iv4 and R-iv5; the refusal of an explicit `cflFill` in
    the event mode; "each under an hour" for (i); the window of (ii); the `stop-1e-6` definition;
    F31's marking reading, which one challenge would have left to the literal wording; and three
    record clauses that cannot be met literally ("existing suites ... stay bit-identical" with the
    option on, since no unmodified test file can take a non-default option; "the v6 34-row table
    stay bit-identical", since each row's `run` block holds times no rerun reproduces; and "no
    version-2 final snapshot is written under them", which callers keep, since the solver has no
    seam).
  - *Records and routes.* Mode values and counts through a read-only accessor, no new report key in
    any mode; the restore argument only on `restoreDiscovery`; a new runner test that scans
    `runner/src` and both verification harnesses (Rule 14A answered in item 1).
  - *Open conditions.* The NAS was mounted and both collections passed `assets:verify --full` on
    2026-12-01 (asset map). The pause states and the failure checkpoints are not yet confirmed:
    their member paths come from committed recipes, and if `inputs` finds any missing or with a
    wrong digest, the affected test returns to the maker. (ii) needs the default path to reproduce
    the archive, although `lk-solver.ts` has changed by 196 lines since the fw26 producer
    `efd5904`; if it does not, WP3 stops for the maker (R-ii1).
  - *K5* is registered separately after its trigger, with the constraints item 6 lists.
  - *WP3's protocol step* is checked by this commit; the code steps below it follow item 10.
  - Not changed: the record's criteria and forecasts, every default, registered protocol,
    checkpoint meaning, archived artifact, `runner/test/suite-integrity.test.ts` and the GPU path.
    WP3's core-hour estimate stays 100; the protocol expects about 12 to 35. `solver-cpu/src`,
    `core/src`, `runner/src`, `verification/known-answer/`, `vitest.config.ts` and
    `tsconfig.json` are unchanged from `3fc5a80`, which the maps read, to this commit's parent.
  - The protocol is long, about 870 lines, because the record requires its criteria verbatim and
    the maps found traps in the default path that the implementer needs named (item 1, the traps
    table); it was registered as revised rather than shortened further.
- **2026-12-01, WP4 V4 protocol registered (the agent's).** A subagent on Claude Opus 5.5 drafted the [protocol](#wp4-v4-protocol-registered-2026-12-01-before-any-v4-code) from the author's design brief and three scratch sources: a scratch design probe by one agent on the same model, which built the rule on the solver and ran every grid; a probe extension, which ran the `uniform-facet` and constant arms and the readout; and a read-only code map. Three read-only challengers then worked in one workflow. The numerics challenger (Claude Opus 5.5, with the brief, probe, extension, code map and draft, not the session's conversation) reran `v4t` at 0.4, 0.2 and 0.1 µm unperturbed and with rate jitter of 1e-12 to 1e-3, `v4u` and `v4k` with jitter, the rim-top readings per solve, the start body at 0.4 to 0.0125 µm under the rule and three variants, fixed-shape refinements of the probe's crystals and Newton's balance traces; it did not trace the cause of the balance offset. The rules challenger (Claude Sonnet 5.5, with the same files) checked the governing quotations, the repository rules, decisions 0063 and 0064 and the charter against the draft, and reran no script. The fact checker (Claude Sonnet 5.5, with the same files) traced every number to the probe, the extension, the drafter's logs and the repository, and reran no probe. The numerics challenger found one blocker, on the interpretation and not the verdict: a fixed-shape refinement contradicts the drafted mechanism. The other two found none. A revision by the drafter's model applied the findings, except where `drafter/changes.md` says why not. Not run by anyone: the held-out rows (`v4t-0p05` to 8 s, `v4u-0p05`, `v4k-0p05`, `v4d-0p1`), deliberately. No second pass runs unless the author finds a blocker (Rule 14B). The protocol reads or changes WP4's text in these places:
  - *Not in V4.* The design note's second readout, hollow depth "with a stated physical reach", is dropped, for two reasons. First, in the probe the non-convergence sits mainly in the growth of `L` beyond the start (its finest pair at 8 s is 12.10% for `L - 4 µm`, frozen-field), while the axis height `H_0` differs by about 2% per pair (-1.67%, -2.05% and -1.97% at 8 s; `probe/table.log`). A reach that restores the facet law on the hollow floor would change `H_0`, and with it `D`, but is not expected to close the gap in `L`; this is an association from one probe run. Second, a physical surface-diffusion length is unanchored: the 2015 paper cites about 5 µm and about 10 nm ([record](../../research/1509.08543v1.md), p. 4). The reach moves to January's question, as one candidate rule. Also not in V4: relief under one cell, any physical claim, a second temperature and a second far field.
  - *Fixed time and the two finest.* The fixed time is 8 s, chosen after the probe, with a 4 s readout reported. Length is the half-length `L` and radius the equatorial `R0`; `Rmax` is reported. "The two finest differ by under 5%" is read for each of `L`, `R0` and `D`, relative to the 0.05 µm value, and "under" is strict. The verdict is read only when `D` is positive on both finest grids.
  - *Far field.* The design note's "at least 200 crystal radii" is read on the equatorial radius. On that reading 1,200 µm is about 400 radii, but 171 half-lengths. A domain row at 2,400 µm measures the effect, reported beside the verdict.
  - *Area factor.* `F = 1` on top terraces: the facet clause that V1–V3 item 2 deferred to V4.
  - *Stepping.* Stepping is exact on every grid; the design note's allowance to share solves is not used (Tried and rejected).
  - *Mechanism.* The WP4 list asks V4 to record a finding about facet-and-step lattice rules. V4 records it with item 5's readings, as an association with the design note's first failure mode at the registered grids only; a fixed-shape refinement shows that the corner sample's rise needs no sharpening of the rim (Tried and rejected), and V4 cannot tell slow convergence from none.
  - *First suspect.* The design note names the top-terrace test as the first suspect. V4 does not isolate it: the `uniform-facet` arm differs from the rule in three ways (no top-terrace test, the window `F` on top terraces, the basal law on prism faces), so its result says only whether that combination converges on this case. A coarse arm that would isolate the test, the rule with every run a top terrace, was proposed by a challenger and not added.
  - *Control.* The constant arm, the mark's positive control on this geometry and stepping, is read on `L`, `R0`, `L - 4 µm` and `R0 - 2 µm`; any one at 5% or more means the verdict cannot be laid on the facet rule. It says nothing about hollow depth.
  - *G4's reading.* "Converged" or "not converged" when the verdict is read, "not read" otherwise. January narrows as the WP4 list states only on a read "not converged" with a passing control. An unread verdict or a failed control holds January's plan for the maker.
  - *Forecasts.* F9 gains a marking rule, fixed after the probe, which expects a miss. F39 to F45 join the forecasts with their own rules.
  - *Checks.* V1b item 8's numbers are kept; checks 4, 6 and 10 do not apply. Checks 12 and 13 are new, check 13 takes 2 µm on `uniform-facet` rows (Tried and rejected), and check 3 reads the balance in its flux form. Three controls: every terrace a top terrace, a down-step read as a step, and an area factor not reset on top terraces.
  - *Records.* Each row's per-solve arrays go to an events file in `out/`, a full event collection under decision 0061, with its digest in the committed row record. Rows, check 11 and the exact suite run at one named commit on a clean tree, recorded in each row.
  - *Repository.* The `solver-axi` suite floor goes from 8 to 9, and `references.ts` refuses the new arm by name.
  - *A correction to the committed probe summary.* Its section 4 gives the finest pair of `L - 4 µm` at 8 s as 13.8%, the difference over the coarse value (0.3563/2.5880). The protocol divides by the fine value, which gives 12.10% (0.3563/2.9443; `drafter/derived.log`); the summary's 4 s figure, 10.4%, already does. The probe folder is committed unchanged, and the protocol does not quote 13.8%.
  - *The author's rulings.* The author, the main session on Claude Opus 5.5, accepted the revision's
    seventeen choices as written, among them check 13 at 2 µm on `uniform-facet` rows, the remedy
    registered for Newton's balance stall, and the isolating arm left to January's question. The
    Rule 12 check of item 1 ran before this commit: a bounded search and a read of the
    cylindrical cellular-automaton section of the 2021 monograph. It found nothing that
    supersedes the rule. The committed folders omit the 126 empty standard-error files and the
    code map's Rule 7 scanner, whose pattern line has no waiver.
- **2026-12-01, WP4 V5 protocol registered (the agent's).** A subagent on Claude Opus 5.5 drafted the [protocol](#wp4-v5-protocol-registered-2026-12-01-before-any-v5-code) from the author's design brief and three scratch sources, all on the same model: a design probe, which ran the oracle at both conditions and solver-axi on every grid but the held-out rows; a read-only code map; and an audit, which recomputed the oracle intervals, ledgers and shapes, the solver-axi ratios, the wall times, the stepping comparison and the sphere arithmetic from the raw records and reran 32 solver-axi rows bit for bit. Two read-only challenges followed in one workflow, each with the brief, probe, audit, code map and draft and not the session's conversation. The numerics challenger (Claude Opus 5.5, the author's model) recomputed the oracle's demand by pixel class, the stepping comparison from an equal start, the ledger identity over all eleven probe runs and the mark's reach in kinetic resistance, and reran the probe's comparison with the apothem rule and with a doubled outer extent. The rules-and-facts challenger (Claude Sonnet 5.5) checked the governing quotations, the repository rules and decisions 0061, 0063 and 0064 against the draft and traced its numbers; it reran no probe. The numerics challenger found one blocker: the `uniform-facet` arm is not the oracle's law at -8 C. A revision by the drafter's model applied the findings, except where `drafter/changes.md` says why not. Not run by anyone: the held-out rows, deliberately, and any arm built on the oracle's own classification. The protocol reads or changes WP4's text in these places:
  - *Reading of the step* (the agent's; the maker may overrule). The oracle runs at its own cell size and solver-axi is read at 0.04375 µm, its grid error measured over four grids; solver-axi at 0.35 µm, the literal reading, is reported beside the mark. Reasons: resolving solver-axi removes most of its own grid error, so what remains is the oracle's error together with the kinetic rule difference; and the 10% mark at 0.35 µm does not separate the v6 control from v7, a reason the v6 rows at 0.04375 µm test. The reading was chosen after the probe (Tried and rejected).
  - *"Compact prism."* The marked case is -8 C, `sigma_inf` 0.01, 1000 to 4000 sites, because there M1's two laws coincide within 2.5%, so one uniform law stands for both facet classes; "compact" is `0.5 <= c/a_c <= 2` at every update, a bound set after the probe saw 0.54 to 0.79.
  - *"Matched cross-check"* (the agent's reading; the maker may overrule). The oracle's v7 classification gives rough pixels `alphaHK` 1 and `[10]` pixels 0, which no solver-axi arm represents; rough pixels carry 26.74% of the oracle's demand on the marked case. So V5 compares two kinetic rules as well as two discretizations. A met under the `uniform-facet` arm is read as decision 0063's "matched cross-check" for this case only, matched in case, seed, conditions, parameter set, far field and interval, with the rule difference a stated term. No axisymmetric arm can carry the oracle's three-dimensional pixel classes, so "matched" cannot mean the same lattice rule. The `top-terrace` arm, the design note's rule and also not the oracle's, reads 1.125073 on the marked case at 0.04375 µm in the probe; that scratch value is cited, not rerun.
  - *"Mass growth"* is the oracle's geometric growth, attached plus partial fill; the demand integral and placed fill are reported. Reason: the demand includes unapplied excess, which AGENTS.md says is not deposited ice (Tried and rejected).
  - *Case A* (-6 C) is reported only: M1's laws differ 2.4-fold there, so no uniform arm stands for both facet classes (Tried and rejected).
  - *Grid error.* V1–V3 item 6's "V4 and V5 measure their own grid error as WP4 registers them" is met by the increments and observed orders over four grids and the last increment, with no Richardson step, because the order (0.72 to 0.76 on the marked rows) is not established; while it stays below one, the remaining error exceeds the last increment.
  - *Harness.* V1–V3 item 1's "the harness constructs none" (of `LKSolver`) no longer holds: `oracle.ts`, the only file of `verification/axisymmetric/` that constructs one, constructs a production `LKSolver`, as the WP4 step allows, and check O4 shows that it uses no test hook.
  - *Check 11* adds V4's nine rows at 0.4 to 0.1 µm, because the start fill enters the stepping V4's end-time entry shares; V5's rows run after V4's row records are committed.
  - *Records.* The probe runs' event and snapshot files stay out of Git as full event and snapshot collections (decision 0061); an extract of the fields the protocol compares, with their digests, is committed.
  - *Not in V5:* the `top-terrace` arm (V4's question; its probe values stay in the committed probe folder), shapes beyond the start, N64, WP3's modes and finer oracle cells.
  - *Repository.* `solver-axi`'s end-time growth takes an optional start fill (absent: today's bytes), and the `solver-axi` suite floor goes from 9 to 10.
  - *Corrections to the brief and the probe summary,* both committed unchanged. The summary's "the registered uniform-facet arm is a faithful single law here" (section 1) is wrong: the oracle's classification also has rough and `[10]` pixels. Case C's kinetic share is 0.30 to 0.34 on its volume-equivalent spheres, not 0.34 to 0.38. Halving the fill-CFL raises geometric growth by 2.75% to 3.51% at fixed times and 1.79% to 2.63% from an equal start, at -6 C only; the brief inverted the direction. At -8 C, `sigma_inf` 0.02 the probe's run is compact over 1012 to 3676 sites by this protocol's bound (0.599556 to 0.789109); the summary's "borderline plate" describes its range from 350 sites. At -6 C the uniform arms bracket the oracle from 0.175 µm only. The 0.04375 µm costs of 8 and 19 min are the top-terrace arm's. The brief's "the only harness file that imports `@vcc/solver-cpu`" reads "constructs `LKSolver`".
  - *The author's rulings.* The author, the main session on Claude Opus 5.5, accepted the
    revision's departures from the brief: the stepping row read from an equal start, `v5s-c7`
    stopping half a second past `t2`, probe agreement at 1e-6 relative, and the probe runs' event
    and snapshot files kept out of Git with a committed extract. On the blocker the author chose
    to register the protocol as revised, with the claim corrected, and not to add the `top-terrace`
    arm, which V4 tests and whose probe values the text cites. The reading of "matched
    cross-check" above is the agent's under the maker's delegation of 2026-11-30 ("I have no idea
    and will take all of your recommendation"); a question to the maker would not change the
    rows or the verdict rule, only what a met is called. The protocol is 105 plan lines and about
    5,600 words, about twice V1b's words, mostly from the blocker's correction and the stepping
    reading (Rule 14B). The committed folders omit committed-source copies, the run event and
    snapshot files, two lint helpers and 22 empty output files ([challenge README](../../evidence/phase10-axisymmetric-v5/challenge/README.md)).
- **2026-12-01, WP3 code built, its inputs checked, and the author's check (item 10, steps 1 and
  2).**
  - *Code.* One workflow's lanes committed it in item 10's order: `218f0e0` (options, refusals,
    mode record, the zero-crossing completion), `1e8e876` (event stepping), `a59f362`
    (accelerated relaxation), `89fe9b8` (the harness), `02f1cf1` (the known-answer flag) and
    `0404235` (a unit case for item 2's non-finite restart). A conformance check on Claude Sonnet
    5.5, not the builders' model, found no blocker; its should-fix test gap is that unit case.
  - *Inputs (step 1).* `inputs` ran at `02f1cf1` and passed. Its receipt is
    `out/phase10-oracle-modes/inputs/inputs.json` (21,076 bytes, sha256
    `f3be38607945644ed5d35543d610f5fe41e53a5a4453b9f7adb344ad3d9bb3a8`). For c025, S is 218, U₁
    234 (S + 16) and U₂ 240, with the switch at cycle 113, 4.405660600214821 s. For c0125, S is
    434, U₁ 478 (S + 44) and U₂ 481, with the switch at cycle 224, 4.380642722495915 s. For c00625,
    S is 868, U₁ 951 (S + 83) and U₂ 953, with the switch at cycle 448, 4.382359983941278 s. Each
    switch equals the registered one, and each `spec.json` row its restatement. The c00625 batch
    check passed: the first nine post-switch batches are the tracked nine (6, 24, 12, 12, 6, 12,
    12, 12 and 24 sites), and the tenth is `lateral24`. F31's hole-fill mapping is empty: the
    c00625 archive hole-fills no cell from its first post-switch batch through cycle 952, so the
    ten batches stand. Their union is 144 cells, at cycles 473, 558, 566, 719, 750, 780, 798, 847,
    856 and 951. The three ex18 checkpoints match the diagnosis in bytes, sha256 and manifest
    sha256.
  - *The author's check (step 2).* Four read-only slices on Claude Opus 5.5, the author's model,
    checked 223 clauses of items 1 to 10 against the code at `0404235`, each from the protocol's
    text and not from the code's comments. 204 conform, 11 deviate, and 8 could not be checked
    before this suite or the evidence runs
    ([records](../../evidence/phase10-oracle-modes-v1/author-check/)). No solver deviation can
    change a number. Four harness defects could, each only in a failure the protocol foresees:
    - (D1) G3, F7, F37 and F32 were computed over incomplete (ii) windows, and an unconverged
      final record stopped the table.
    - (D2) Nothing enforced "(iii) does not start" without a passing construction check.
    - (D3) That check passed on a matching prefix.
    - (D4) The table's mutation outcomes and F30 and F32 had no passing and failing case.

    `8aa9d7a` fixes all four and eight smaller items. Among these: the route test's floor, an
    event record's fill-CFL field written as not applicable, a stale-mutant refusal, one N across
    the (i) event runs, and roster summary files. Ten new cases fail on the unfixed modules. A
    check on Claude Sonnet 5.5 confirmed each fix and found no registered tolerance, roster,
    criterion, mark rule or mutation text changed.
  - *Readings recorded* (the agent's; the maker may overrule any):
    - "Default bytes" is read as the same numerical statements in the same order. The default
      path also evaluates the mode guards (the constructor's refusal call, both exports, the
      timeline refusal, the checks in `sweepAggregate`, `relaxField` and `advanceSurface`).
      It writes two private record fields at the end of `advanceSurfaceUpdate`, which item 1's
      Records bullet requires. None of these touches a field, fill, ledger or time.
    - An explicit `null` mode reads as absent, as every other constructor option does, and
      `modeRecord()` reports the default the solver runs. The extrapolation time feeds only
      R-ii4's reported load check, never a verdict, a mark or a bitwise comparison.
    - F31 and F38 close as not tested if (iii) does not start because the construction check
      failed; the harness labels them not evaluated. The table would then refuse on the missing
      (iii) runs, and a dated entry decides how G3 is reported before any table is assembled.
    - In the mutation substitution a not-evaluated (i) case counts as failing, as an unmutated
      case failing for another reason already does. D1 can label `stop-1e-6` detected when the
      plain arm's window is incomplete; (ii) then fails unmutated, so no adoption reading changes.
    - A (iii) run ended by the wall cap reads not matched, and F38 a miss by F38's rule. The
      results page states item 9's "incomplete until the maker reads it" beside it.
      `testIV.passed` covers futureCheck 3 and the 34-row rerun; futureChecks 1, 2 and 4 come
      from the suite receipt.
    - Case 8 of `lk-event-stepping.test.ts` runs M1, because its cutoff needs decision 0058's
      width option, which the solver admits only under M1. Cited cases carry their own hooks,
      and guard-order checks pass refused hooks; no production-designated case runs under a
      hook. `verification/known-answer/run-roster.ts` was restructured beyond the one flag, so
      that the flag can be tested without a Node import. Its default plan is unchanged and
      pinned by `known-answer-zero-crossing.test.ts`.
  - *futureCheck 4 (R-iv2).* V4's build has uncommitted files in this worktree, so the full
    suite runs in one temporary detached worktree:
    - path: `.claude/worktrees/phase10-detached-runs`, beside this one;
    - commit `8aa9d7a`, tree `53a7b43e27cb2287f33f32cfd5575b414b85115b`, with its own
      `npm.cmd ci`;
    - purpose: WP3's futureCheck 4;
    - removed once the receipt is committed to `evidence/phase10-oracle-modes-v1/`.

    It passed: exact `npm.cmd test` exited 0 there, from 18:41:47Z to 19:04:32Z, on Node v24.13.1,
    with the tree clean before and after and HEAD unchanged. 282 test files and 3,636 tests
    passed, 23 skipped, and the Rule 7 lint scanned 4,292 files clean
    ([receipt](../../evidence/phase10-oracle-modes-v1/verification.json), with the raw log). The
    detached worktree is removed after the receipt's commit.
- **2026-12-01, WP4 V4 code built (`f6842e5`) and its run checkout.** One workflow built V4 to its
  protocol: a solver lane and a harness lane on Claude Opus 5.5, a conformance check on Claude
  Sonnet 5.5, and a fix lane. On the nine probe-known rows every measure and solve equals the
  probe's or extension's record bit for bit. Check 11 reproduces all 66 V1–V3 and V1b field
  digests, and the three controls fail as registered with non-zero cell counts. No held-out row
  ran. The conformance check found no blocker. Of its five notes, four were applied and one was
  kept as a report: the table reports the Node version, as item 10 names no refusal for it.
  The builders' readings that a reader of the results needs:
  - Check 13 compares whole cells (8, 15, 30 and 60 cells for 3 µm; 5, 10, 20 and 40 for 2 µm),
    because 12 placements exactly on the bound read below it in metres.
  - Under `top-terrace` a facet-law cell with zero coefficient stops the growth with the existing
    non-positive-uptake error, as item 2 states; no dev row met it.
  - The inner sum floor of item 3's registered remedy is a parameter of the sibling Newton entry
    only (1e-9, or the remedy's 0.5e-9), with no command-line flag.
  - A row is clean only if its tree was clean at its start and end, at the same commit.
  - The observed order is reported over both triples of grids, the three finest flagged.
  - F9's second pair is read relative to its 0.1 µm value, as item 5 defines a pair.

  The full lists are in the build notes, committed with the results. V4's rows, check 11 and its
  exact suite run in one temporary detached worktree, because the task worktree is about to
  carry V5's build:
  - path: `.claude/worktrees/phase10-detached-runs`, re-created after WP3's was removed;
  - commit `f6842e5`, tree `5d6d2e02ea57f100a3be91e868ec365c73a97b9a`, with its own
    `npm.cmd ci`;
  - purpose: V4 item 10's check 11, the thirteen rows, the table and exact `npm.cmd test`;
  - removed once V4's table, row records and receipt are committed. *Amended 2026-12-01, before
    any WP3 evidence run:* it is kept for WP3's evidence runs (next entry).
- **2026-12-01, WP3's evidence runs in the recorded detached worktree (the agent's).** V5's
  build now edits this worktree, so WP3's item 10 step 3 runs in the detached worktree that ran
  V4, still at `f6842e5`, after V4's exact suite there. WP3's code is identical at `8aa9d7a` and
  `f6842e5`: `git diff 8aa9d7a f6842e5` over `solver-cpu`, `core`, `verification/oracle-modes`,
  `verification/known-answer`, `scripts` and the package files is empty. The runs read an exact
  copy of this worktree's `out/phase10-oracle-modes/inputs/`, refused unless its receipt's
  sha256 is the recorded `f3be3860…`. Each stage logs the commit, the tree's cleanliness, that
  diff and the host's node process count at its start and end. Order and commands are item 10's,
  with the costing decisions item 9 names; (ii)'s six timing runs start with no other WP3
  process running. The worktree is removed once WP3's table and records are committed. Rule 16
  keeps one detached worktree, so V5's rows run in this worktree on a clean tree at V5's commit,
  or wait for this one.
- **2026-12-01, WP3 test (iv)'s first attempt and the restored-control comparison (the agent's).**
  The first (iv) roster ran at `f6842e5` in the recorded detached worktree. WP3's code there is
  identical to `8aa9d7a`.
  - *What happened.* `iv-s16-off` and `iv-s16-on` completed. The four `s12` and `s6` runs stopped
    before any relaxation, refused by the harness's restored-control check. Those restored
    solvers carry `sigmaInfinity` 0.0025000000000000005 and 0.005000000000000001. These are the
    runner's binary64 product `phase6SigmaWaterFromTable(tempC) * fraction`
    (`runner/src/hil-exploration-nov18-roster.ts:24`). The registered roster records 0.0025 and
    0.005, computed by independent decimal arithmetic, and its own `sigmaInfinityMethod` says to
    compare them "at14decimal places".
  - *The fix.* Test (iv) checks the controls against that roster, so the harness's bit-for-bit
    comparison misread it. `3759550` compares ex18 `sigmaInfinity` at 14 decimal places, as the
    roster states, and keeps every other control and every fw26 control exact; fw26's roster and
    archive agree in binary64. The roster's sentence is pinned by a test, the new cases fail on
    the unfixed module, and a check on Claude Sonnet 5.5 confirmed the fix and found no registered
    text changed.
  - *Reruns.* The whole (iv) set reruns at `3759550`. The first attempt's records and logs move to
    `out/phase10-oracle-modes/superseded/iv-attempt-1/` and are reported on the results page. The
    34-row known-answer rerun ran at `f6842e5`, where the known-answer harness and `solver-cpu`
    are identical to `3759550`'s, so it stands. Because the harness changed, futureCheck 4
    reruns exact `npm.cmd test` at `3759550` (R-iv2), and its receipt joins the first.
  - *Done 2026-12-01.* At `3759550` the (iv) set reran: the three option-off runs throw the
    archived message at the diagnosed ticks and cells, and the three option-on runs reach their
    stop rule, the table to score them. The 34-row rerun and its table scored 34 of 34 rows.
    futureCheck 4 passed there: exit 0, 283 test files and 3,700 tests passed, 23 skipped, Rule 7
    clean on 4,338 files, the tree clean before and after
    ([receipt](../../evidence/phase10-oracle-modes-v1/verification.json)).
- **2026-12-01, WP4 V4 run, read and reviewed.** The thirteen rows, check 11 and the table ran at
  `f6842e5` in the recorded detached worktree. G4's V4 reading is "not converged": hollow depth
  differs by 18.69% between 0.1 and 0.05 µm at 8 s, `L` and `R0` pass, and the control passes
  ([V4 results](../../evidence/phase10-axisymmetric-v4/README.md)). The verdict was expected: the probe saw it, and F39 forecast it
  at 90%. Two of the agent's readings are recorded on the page for the maker to overrule:
  - *Forecast marking.* The marking rules count a row only when every solve it reports
    converged. One fixed-shape solve of `v4t-0p05` did not, and item 5 says it is not a row. So
    the table counts growth solves only; had it counted, F39, F40, F44 and F45 would miss.
  - *The review's blind step.* Item 10 asked the review to derive `terrace.test.ts`'s shapes from
    item 2's text alone, and the review did so only in part. The author completed the step with
    a separate agent on Claude Sonnet 5.5 that saw only item 2's text and the shapes'
    occupancy. Seven of eight shapes agree in every entry. On the eighth, that agent read "a
    down-step is therefore an outside edge" as covering every end of a basal-down run, where the
    solver, the harness and the test read a step. This open point in item 2 is moot for V4: no
    basal-down cell occurs at any of the 5,340 growth solves of the rule rows, rebuilt from their
    recorded completions. January's stepped-surface question inherits it.

  The one non-author review found no blocker; its should-fix items and eight of its nine notes
  are applied on the page. Exact `npm.cmd test` at `f6842e5` passed. The detached worktree now
  carries WP3's evidence runs (above), and V4's field and events files stay in its `out/` until
  they are preserved (Rule 15).
- **2026-12-01, WP4 V5 built, run, read and reviewed (the agent's).**
  - *Code, `8a27652`.* `solver-axi`'s end-time growth takes an opt-in start fill (absent: every
    byte as before). The harness gains `oracle.ts`, its only constructor of `LKSolver`
    (production options, no hook, no mode option), `oracle-mass.ts`, `crosscheck.ts`, the table's
    own copy of item 3 with checks S, O1 to O4 and R, and `--set v5`; the `solver-axi` suite floor
    goes from 9 to 10. A conformance check on Claude Sonnet 5.5 found no blocker. Two builders'
    readings are stated in the code and on the results page: item 3's arithmetic is evaluated in
    the text's written order, which puts case A v7's outer extent one ulp from the probe's (inside
    item 6's 1e-6), and O2 counts the stop's own record as before the stop, which no record
    reaches.
  - *Run.* Check 11, the 42 rows and the table ran in this worktree on a clean tree at `2ea9558`,
    at most four processes at once, from 21:41:47Z to 22:32:24Z, because the detached worktree
    carried WP3 (entry above). WP3's stage logs show none of its steps in that window: its stage 3
    ended at 21:41:21Z and its stage 4 began at 22:55:41Z. Exact `npm.cmd test` at `2ea9558`
    then passed (284 files, 3,736 tests, 23 skipped).
  - *Result.* V5 is met: 1.0241889795860486 and 1.0154291294952873 at 0.04375 µm, the literal
    reading met as well, the v6 rows outside the mark, every control failing as required, and
    F46 to F50 hit ([V5 results](../../evidence/phase10-axisymmetric-v5/README.md)). The readings
    the maker may overrule are stated there with the numbers an overrule would read.
  - *Review.* One non-author review on Claude Sonnet 5.5 found no blocker; its five should-fix
    findings and notes N1 to N6 are applied on the page, N7 is this commit's pinning, and N8, a
    rerun of the table from retained bytes, waits on the NAS closeout below.
  - *Corrections to registered text, which stays as written.* Item 2's "the two arms bracket the
    oracle there from 0.175 µm, not at 0.35 µm" and the registration entry's "At -6 C the uniform
    arms bracket the oracle from 0.175 µm only" hold on `a7` only; on `a6` the arms bracket the
    oracle at 0.35 µm only. Item 7 (c)'s
    "The table reads its outcome from the exact `npm.cmd test` receipt" is not what the table
    does: it names control (c) and points to the receipt, since item 9 runs the suite after the
    table, and the suite run is the control's executed evidence.
  - *Owed.* The rows' events and field files (90,236,458 and 77,121,376 bytes) and the probe runs'
    files stay in `out/phase10-axisymmetric-v5/` until the worktree's NAS closeout (Rules 15 and
    16).
- **2026-12-01, G4 reported early and January narrowed (the agent's).**
  - *Why early.* All four tables G4 reads are committed (V1–V3, V1b, V4 and V5), as G1 and G2
    were reported before their dates. Reading now lets January's question be designed and
    registered in December instead of after 2026-12-24. The dated gate stays; nothing it reads
    can change before then unless the maker overrules a reading.
  - *The reading.* V1–V3 are not all at their marks, V4 reads "not converged" and V5 is met
    (gates table). G4's consequence rests on V4's verdict alone, so it holds under every overrule
    named on the V4 and V5 pages, with the V1–V3 readings the maker kept on 2026-12-01. Those
    overrules can change what V5 and the V4 forecasts are called; an overrule of V5's marked case
    could make V5 unmet (case A's basal arm reads 1.138); none changes V4's verdict.
  - *January.* As the WP4 list registered ("January then holds WP2's note, WP8 and one question:
    which rule for stepped surfaces converges, tried first in two dimensions") and decision 0063's
    Consequences state ("If gate G4 shows that, the main January science does not happen"), WP5's
    four comparisons are dropped by name, goal 3 with WP5b, and F10 to F12 close as not tested.
    WP2's note is done. WP8 stays closed: G2 did not pass, and G3's ratio opens nothing while it
    has not. January's one question is a new item in the WP4 list, kept inside WP4 so that the
    program stays within decision 0063's WP0–WP8. Three readings here are the agent's, of a list
    that names only WP2's note, WP8 and one question: WP6 drops with WP5, and WP7 and G6 stay as
    they are.
  - *G5.* With WP5 dropped G5 has nothing to read, so it is re-targeted to January's question on
    its date, before any protocol, code or run of that question exists. The rule keeps G5's form:
    each candidate is read or dropped by name, and unfinished work is cut, not extended. Its
    converged test and thresholds are the question's protocol's, registered before any code, and
    a rule that converges goes to G6 as a numerical finding: by itself it has none of what the
    Phase 10 criterion asks of a lead.
  - *Budget and dates.* WP5's 250 and WP6's 20 estimated core-hours are released; the question's
    estimate goes in its protocol, and the 1,500 core-hour ceiling is unchanged. Target dates: the
    design note and protocol by 2026-12-18, the build and rows by 2027-01-10, the results page
    for G5 on 2027-01-15.
  - *K5.* K5 was to report with G4. Its trigger, decision 0065's test (i) passing and test (iii)
    matching, is read at G3 (WP3 protocol, item 10 step 6), so G4 reports without it.
  - *Review.* One non-author gate review on Claude Sonnet 5.5, decision 0063 item 7's, recomputed
    the verdicts from the four tables and found no blocker
    ([review](../../evidence/phase10-gate-g4/review.md)). Its five should-fix findings are applied:
    K5 is decided at G3, not here; the description of test (iii) moves to G3's record; V5's
    reading names its case and arms and what an overrule could change; the overrule scope is
    stated; and G5's rule names its protocol's test and calls a converged rule a numerical
    finding. Its notes are applied: the goal's January sentence, stale dates in the V4 item, the
    WP1 K5 box and the WP4 heading, the oracle wording, the agent's readings labelled, and the
    review cited. PROGRESS records the reading.
- **2026-12-01, WP3 run, read and reviewed; G3 reported early (the agent's).**
  - *Runs.* Item 10 step 3 ran in six stages in the recorded detached worktree: stage 1 at
    `f6842e5` (the mutants, the first (iv) attempt and the 34-row rerun; WP3's code there equals
    `8aa9d7a`'s), stages 2 to 6 at `3759550`, every stage clean, with no WP3 code difference from
    its commit and four `node.exe` processes on the host at every stage boundary (four
    long-resident ones). (ii)'s six timing runs ran from 21:36:02Z to 21:37:44Z with no other WP3
    step and before V5's first step (21:41:47Z). Every roster and table step exited 0 except the
    first (iv) roster in stage 1 (exit 1, the attempt superseded at `3759550`). The stage logs are
    committed with the results.
  - *Result.* Test (i) passed in all six cases, (ii) on all three rows, and (iv) on all three
    checkpoints and the 34-row rerun; (iii) matched on c025 and not on c0125 or c00625. The three
    mutations were each detected where they were substituted. F7, F30, F32, F33 and F37 hit; F31
    and F38 miss ([WP3 results](../../evidence/phase10-oracle-modes-v1/README.md)). G3 reads 6.464
    (gates table) and K5 waits for the maker (Open questions).
  - *What (iii) shows, as a measured difference.* The event runs repeat the archive's nine shared
    post-switch groups. At the tenth, event stepping attaches a 12-cell axial group, two layers of
    six cells three layers either side of the centre plane, 28 ms (exact 4.375 s switch), 51 ms
    (c0125's switch) and 58 ms (c00625's) before the 24-site lateral group. The c025 archive row
    does the same; the c0125 and c00625 rows attach the lateral group first, so by R-iii2's window,
    which ends one update after the archive's tenth post-switch group, the axial group's 12 cells
    are missing there. Over the cells both attach no pair is out of order, but R-iii2's order
    rule cannot see this reversal: the lateral group is the run's eleventh, outside the compared
    groups, so it would stay unseen even with the archive's window widened. The two groups lie 3.3
    and 7.6 default steps apart in the c0125 and c00625 rows, so the reversal is not a tie, and
    the largest time difference over the shared cells falls from 0.084 to 0.038 to 0.016 s as the
    archive's fill-CFL halves. Decision 0065's F31 basis expected the finer rows' order; the run
    follows the coarse row's at that group, which the November 26 readout had already found
    timestep-sensitive. No cause is claimed (Rule 13).
  - *Test (i) at -15 C.* The four -15 C cases pass with ratios near 8.0 because the default at
    fill-CFL 0.1 and 0.0125 completes every layer one whole step late: ten or eighty binary64
    increments sum to just under one. At 0.05 and 0.025 the lag is at most 1.17 s and 0.58 s, so
    `D` is not monotone in the fill-CFL there. The registered rule is applied as registered; this
    reading is the review's and the results page's, and it is why the K5 question says "as
    registered".
  - *Timing.* (ii)'s accelerated arms ran while all six timing processes were running, the plain
    arms mostly with three or fewer, so host contention, if it acted, lowers the 6.464 ratio; its
    size is unmeasured.
  - *Kept and declared.* The first (iv) attempt is kept as superseded: its 17 non-empty files are
    committed under `receipts/superseded/`, all 23 go to the NAS collection. The table, per-run
    summaries, per-cell attachment times, the input, construction, cost, mutation and 34-row
    receipts and the logs are tracked; the bulk run records and fields form
    `phase10-oracle-modes-runs@2026-12-01`, published on the NAS, freshly restored twice and
    verified under [the preservation plan](phase10-program-preservation-dec01.md)
    ([record](../../evidence/phase10-oracle-modes-v1/collection.md)). The extracted inputs are
    declared scratch, as item 9 states.
  - *Review.* One non-author review on Claude Sonnet 5.5, item 10 step 4's and G3's, recomputed G3,
    (ii)'s reproduction and field agreement, three (i) cases, (iii) on all three rows, (iv), the
    mutations' acting values and the seven forecast marks from the records, and read the
    accelerator, the event update, the completion and the harness's comparison code. It found no
    blocker ([review](../../evidence/phase10-oracle-modes-v1/review.md)). Its four should-fix
    findings are applied on the page and here: R-iii2 cannot see (iii)'s reversal; the reversal
    is 3.3 and 7.6 default steps wide, not a tie; test (i)'s -15 C pass rests on one-step
    rounding lags; and contention biases G3's ratio low by an unmeasured amount. A solo timing
    rerun of one row, which the review names as a way to measure that bias, is outside the
    registered protocol and was not run. No finding needed a code change or a rerun, so the
    suite receipts at `8aa9d7a` and `3759550` stand.
- **2026-12-01, the program's run outputs and sources preserved on the NAS (the agent's).** Under
  [the preservation plan](phase10-program-preservation-dec01.md), registered at `4b8a2b8` before
  any placement, `phase10-oracle-modes-runs`, `phase10-axisymmetric-runs` and
  `phase10-program-sources`, all `@2026-12-01`, are published, freshly restored twice, verified in
  full and bound active (`d45f734`); exact `npm.cmd test` passed there (`8bbd06e`). WP3's item 9
  collection is the first; the second holds every V1 to V5 field and events file the committed
  row records name; the third holds the downloaded papers not already on the NAS, private. The
  detached worktree's useful output is therefore preserved, and byte-identical staged copies sit
  in this worktree's `out/nas-save-*`. Removing that worktree deletes its originals, a local prune
  under Rule 15, so it is kept until the maker decides (Open questions); its purpose, WP3's and
  V4's runs, is complete.
- **2026-12-01, January's design note (the agent's).** One workflow on Claude Opus 5.5 wrote it
  from V4's records, the sources and the `solver-axi` code, read-only: three readers (V4's
  evidence; the stepped-surface sources, the monograph read from its PDF; the code), three
  designers (physics-first, numerics-first, isolation-first), two judges scoring every candidate
  (convergence and test; grounding, cost and risk) and one synthesis. Nothing was run. The author,
  the main session on the same model, accepted the synthesis and its resolutions of the judges'
  six disagreements, spot-checked its arithmetic (the 0.0067 reach bound, the 10.8 to 1.35 µm
  cell reach, the 1.37 core-hour control rerun) and placed the note below the V5 protocol. Its
  physical reach follows the source-current surface diffusion length of about 10 nm: the 2015
  paper's reanalysis value, the monograph's, and arXiv 1509.06609's on basal ice at -8.4 C, as
  [the 2015 paper's record](../../research/1509.08543v1.md) lists them, with the dropped 5 µm
  value; Rule 12's check for the protocol's freeze is still owed. Next: the scratch probe of
  `all-top` at 0.4 to 0.1 µm, then the protocol, registered with forecasts before any January
  code, by 2026-12-18.
- **2026-12-01, January's protocol registered (the agent's).** One workflow (`wf_e04c16c3-44d`,
  five agents, none editing the repository) probed both candidates in scratch, drafted the
  [protocol](#wp4-january-protocol-registered-2026-12-01-before-any-january-code), challenged it
  on two models and revised it; its files are in
  [`evidence/phase10-axisymmetric-jan/`](../../evidence/phase10-axisymmetric-jan/challenge/README.md),
  except the monograph page extracts. The probe's engine reproduced `growToTime` and the
  committed `v4t` rows bit for bit, and neither candidate converges on 0.4 to 0.1 µm: `all-top`'s
  `D` and `L - 4 µm` pairs lie near `v4t`'s, and `slope`'s facet law acts on 2.3% to 5.4% of
  facing cells, the fills lifting most cells' `g` (`probe/summary.txt`). The numerics challenge
  (Claude Opus 5.5) found one blocker: check 13's 3 µm margin could turn `all-top`'s "not
  converged" at 0.05 µm into "not read"; the revision gives every candidate row V4's 2 µm
  `uniform-facet` margin. The rules-and-facts challenge (Claude Sonnet 5.5) found none. The
  author, the main session on Claude Opus 5.5, read the final text, the revision's
  `changes.md` and both findings, checked the quotations of decision 0063 item 3, the charter and
  the WP4 list, re-ran nothing, accepted the revision's choices 1 to 4, 7 and 9 as applied, and
  made three edits: the floor arm's distance is taken at the cell's centre, `(k + 1/2) h`, where
  item 3 places surface points (choice 8); item 12 names kink and concave cells, which both
  candidates keep at one and `uniform-facet` does not, as a difference no January reading
  isolates; and the introduction records the amendment below. On choice 5 the protocol reads
  `slope`'s step factor as a lattice rule the WP4 list invites, so decision 0063 is not amended;
  the maker may overrule (Open questions). Rule 12's check, owed since the design note, is the
  protocol's item 2.
  - *Amendment to the design note.* The note sent a transport candidate to the maker "before any
    code" if both probes read like `v4t`; on `D` and `L - 4 µm` both do. The question goes to the
    maker with the agent's recommendation (Open questions). Because the maker asked the agent not
    to wait (Budget and limits), "before any code" now reads "before any transport code": the
    build starts without the answer, at the agent's risk, as for V1b.
  - *Checks.* Evidence and plan text only: the evidence-integrity suite and Rule 7 on every new
    file; exact `npm.cmd test` runs at the build's named commit (protocol item 10).
- **2026-12-01, January's build (the agent's).** One sequential workflow on Claude Opus 5.5
  (`wf_29fa24c8-b01`: solver, harness, negative controls, integration; no stage committed or ran
  a held-out row) built the protocol, committed at `4096f4a`. Its acceptance, each run by its
  stage and again by the integration stage: `jat` and `jsl` at 0.4, 0.2 and 0.1 µm equal the
  probe's records bit for bit, through the solver, through the harness's probe agreement and
  through a byte-level comparison that imports no harness code; the V1–V3 (46) and V1b (20) field
  digests and nine V4 control rows' field and events digests reproduce; the four negative controls
  fail checks 3 and 12 with the challenge proxies' changed-cell counts and values; the solver-axi
  suite, both typechecks and Rule 7 pass. The author read the stages' reports and the changed lines
  in shared code (dispatch only; the existing arms' expressions are unchanged, as check 11 shows)
  and ruled on their open points:
  - Item 8's "control result" is read as the twelve control rows, which the table refuses
    without; the four negative controls' receipt is the exact suite at the named commit, as V4's
    table names its suite receipt for V4's controls.
  - A failed check reads "not read" (item 6), not a table refusal; the table refuses a missing or
    non-finite check result, a moved check 11 digest and item 10's input faults.
  - Kept as built, beyond the text and unreachable on a registered row: a negative tilt and a step
    factor outside [0, 1] are refused by name beside the registered non-finite stop; V5's start
    fill is not refused on the new arms; a per-cell window-point count is recorded for item 6's
    one-point-window reading.
  - Readings as built: the precondition's window is the solves starting in [4, 8] s; "depends on
    `R_w`" is measured relative to `jsl-0p05`; "changed cells" counts a law, `F` or `g` that
    differs from the unmutated problem at the same state; control 4's walk is the proxy's, without
    the supporting-layer test; peak memory accumulates within a process, as in V4.
- **2026-12-01, January's rows, table and review (the agent's).** At `4096f4a` on a clean tree the
  registered commands ran in their registered order and concurrency (2026-12-02 05:07:47Z to
  05:48:11Z UTC): the solver-axi tests, check 11's two regression processes, then six processes
  for the twenty rows, then the table. The load check read `jat-0p1` at 169.474 ms a solve
  against the probe's 168.509 ms, a ratio of 1.0057, so no process was stopped; the longest row,
  `v4t-0p05`, took 2,003.9 s, and the twenty 2.562 core-hours. Exact `npm.cmd test` passed there
  afterwards (285 of 285 files; 3,789 tests passed, 23 skipped). The table reads `all-top` and
  `slope` "not converged" (hollow depth 16.13% and 35.84% between 0.1 and 0.05 µm at 8 s), drops
  both conditional arms by name, reads the isolation "mixed", finds the six probe-known rows equal
  to the probe bit for bit and check 11 equal on 46, 20 and 12 rows; F51 to F53 and F55 to F58
  hit, and F54 misses on one clause
  ([results](../../evidence/phase10-axisymmetric-jan/README.md)). One non-author review on Claude
  Sonnet 5.5 ([review](../../evidence/phase10-axisymmetric-jan/review.md)): a blind step derived
  the window points, `t` and `g` of four shapes from item 3's text alone, and `stepped.ts` matched
  them exactly; the reviewer recomputed G5's readings and F51 to F58's marks from the row records
  without the harness, matched every row record's sha256 to the table and reran two rows to the
  same digests. No blocker. Its nine should-fix items, all wording or completeness on the results
  page, are applied; one Limits suggestion is rephrased, because the fill correction raises `g`
  rather than meeting the precondition (review, "Author's disposition"). G5 is reported early
  (gates table). The bulk field and events files, 142,317,262 bytes, stay in the ignored
  `out/phase10-axisymmetric-jan/` until this worktree's NAS closeout (decision 0061).
- **2026-12-05, the corner-cell follow-up registered (the agent's).** The maker answered the Open
  question after G5 with "Yes, register it". One workflow (`wf_73215439-421`, three agents, none
  editing the repository) probed the rule in scratch, drafted the
  [follow-up protocol](#wp4-follow-up-protocol-corner-cells-registered-2026-12-05-before-any-follow-up-code)
  on January's template and challenged it once on Claude Sonnet 5.5; its files are in
  [`evidence/phase10-axisymmetric-corner/`](../../evidence/phase10-axisymmetric-corner/challenge/README.md),
  without bulk field and events files. The probe's module replacement of `stepped.ts`, switched
  off, reproduced `jat-0p4`, `jat-0p2` and `jat-0p1` bit for bit; switched on, `corner-basal`'s
  0.2 to 0.1 µm pairs (`D` 19.79%, `L - 4 µm` 13.15%, `H0 - 4 µm` -7.26%) lie nearer `all-top`'s
  than `uniform-facet`'s, and no concave cell formed, so the rule acts on kink cells
  (`probe/summary.txt`). The protocol's item 2 is the design note the Open question's
  recommendation named. The challenge found two claim-wording blockers, both applied: the
  isolation reading never stands in for the converged test (B1), and every reading concerns one
  replacement law, core's basal law, with `corner-prism`'s different effect stated (B2). Of its
  six should-fix items the author applied four: the harness's fall-through switches are named and
  each gets a test; a second negative control gives corner cells `F = 1` and must fail checks 7
  and 3; the host's memory is cited; the row order is stated. Kept as drafted: the reruns of
  January's and V4's 0.05 µm rows, which keep every row the isolation reads at one commit under
  check 11 for about 35 min of parallel wall time, and F59's 90%.
  - *A correction to January's records.* The challenge showed that `scripts/lint-rule7.mjs --file`
    skips `.mts`, `.json`, `.log`, `.txt` and `.meta` files, so January's "Rule 7 on every new
    file" covered fewer files than it said. A whole-word scan for the two banned stems over those
    types in `evidence/phase10-axisymmetric-jan/` and this follow-up's folder found none; the
    follow-up's item 10 registers that scan for its own files.
  - *Checks.* Evidence and plan text only: the evidence-integrity test and Rule 7; the exact suite
    runs at the follow-up's build commit (its item 10).
- **2026-12-05, the corner-cell follow-up's build (the agent's).** One sequential workflow on
  Claude Opus 5.5 (`wf_ff3f4f6d-75a`: build, then integration; neither committed, wrote into
  `out/` or ran `fcb-0p05`) built items 1 to 4 and the harness, and one more agent on the same
  model added the forecast marks below; committed with this entry, the commit at which item 10's
  commands run. Acceptance, run by the build stage and again by the integration stage: `fcb-0p4`,
  `fcb-0p2` and `fcb-0p1` equal the probe's `corner-basal` records bit for bit in every item 7
  value and field digest; January's six coarse rows' and V4's nine coarse controls' field and
  events digests, and the V1–V3 (46) and V1b (20) field digests, reproduce; the first control
  (corner cells back at one) changes 6 and 9 cells at 4 s and 8 s and fails checks 3 and 12, the
  second (`F = 1` on corner cells) changes 5 and 7 and fails checks 7 and 3; the solver-axi suite,
  both typechecks, `lint:rule7` and the whole-word scan pass. The author read both reports and the
  changed lines in `solver-axi/src` (the new export, `steppedProblem`'s branch and the refusals;
  `allTopClassification`, `solveNewton`, `solveTopTerrace` and `solveStepped` unchanged) and ruled
  on their open points:
  - *Added after the workflow:* the table marks F59 to F63 from the published bytes by item 7's
    rule, as every earlier table marks its forecasts, F61 closing as not scored when the isolation
    is not read and F62's second clause counting kink cells alone; `janSolverArm` refuses any arm
    but `all-top` and `slope` by name, so a `corner-basal` arm cannot fall through January's
    producer, which reads every other arm as `all-top`.
  - *Readings as built:* item 1's "adds no constant" is read as no numerical constant or
    parameter, so a set-name constant, `AXI_CORNER_BASAL_SET`, mirrors `AXI_ALL_TOP_SET`; the
    byte-pinned `solveNewton` and `solveTopTerrace` refuse the arm with their existing messages,
    which name the arm they need; error text on paths that accept it (`steppedProblem`,
    `requireStepped`, `steppedStartCheck`, `growToTime`) still says "all-top and slope", left so
    those functions' bytes stay unchanged.
  - The row record and the events file's header carry the follow-up's own schema names, label and
    arm; the events body is January's per-solve records and the field file January's layout,
    whose digests item 7 compares. The precondition's window is the solves starting in [4, 8] s,
    as registered (22 of 22 at 0.4 µm, where the probe's interval-overlap count gave 23); check 7
    is a new class-based function; the reruns are read by January's rules, `slope`'s facet-law
    precondition included, and January's `R_w` labels and triggers are not re-read.
- **2026-12-05, the corner-cell follow-up's rows, table and review (the agent's).** Item 10's
  commands ran at `84d74e4` on a clean tree, in the registered order and concurrency, from
  20:25:22Z to 21:27:51Z UTC, by the orchestrator copied with every process's files into the
  results' [`logs/`](../../evidence/phase10-axisymmetric-corner/logs/run-registered.sh): the
  solver-axi tests (273 passed), check 11's two regression processes, seven processes for the
  twenty-four rows, then the table. The load check read `fcb-0p1` at 151.940 ms a solve against
  the probe's 169.004 ms, a ratio of 0.8990, so no process was stopped; the longest row,
  `v4t-0p05`, took 1,806.0 s, and the twenty-four 2.779 core-hours. Exact `npm.cmd test` passed
  there afterwards (285 of 285 files; 3,826 tests passed, 23 skipped). The table reads
  `corner-basal` "not converged" (hollow depth 20.28% and `L` 6.48% between 0.1 and 0.05 µm at
  8 s) with its precondition holding (a kink cell at 412 of 412 and 1,659 of 1,659 solves), and
  its isolation "like all-top" on all three pairs; no concave cell formed on any row, so every
  reading concerns kink cells; the three probe-known rows equal the probe bit for bit; check 11 is
  equal on 46, 20, 8 and 12 rows; F59 to F63 hit
  ([results](../../evidence/phase10-axisymmetric-corner/README.md)). One non-author review on
  Claude Sonnet 5.5 ([review](../../evidence/phase10-axisymmetric-corner/review.md)): a blind step
  derived the classes, laws and `F` of two shapes from the protocol text alone, and the solver and
  the harness's copy matched it in 475 comparisons; the reviewer recomputed G6's reading, the
  isolation and F59 to F63's marks from the row records without the harness, matched every row
  record's sha256 to the table and reran two rows to the same digests. No blocker. Its four
  should-fix items, all wording or presentation on the results page, are applied, and item 6's
  registered "does not move them" is read as "not toward `uniform-facet`'s", since each pair lies
  1.53 to 4.15 points beyond `all-top`'s (review, "Author's disposition"; Tried and rejected).
  The four `fcb` rows' eight field and events files, 52,098,844 bytes, stay in the ignored
  `out/phase10-axisymmetric-corner/`, with January's, until this worktree's NAS closeout
  (decision 0061); the reruns' forty equal committed digests.
- **2026-12-05, January's and the follow-up's run outputs on the NAS (the agent's).** Under
  decision 0061, the whole run folders of January (`out/phase10-axisymmetric-jan/`) and the
  corner-cell follow-up (`out/phase10-axisymmetric-corner/`) are published as
  `phase10-stepped-surface-runs@2026-12-05`, external evidence bound to this plan and both results
  pages: 398 files, 846,993,263 bytes, with all 88 field and events files the 44 committed row
  records name, verified in full on the NAS and fresh-restored by the transaction and by the
  catalogue CLI ([preservation plan](phase10-program-preservation-dec01.md), section D;
  registered at `6b350d7`). It is a new asset, not a version of `phase10-axisymmetric-runs`.
  Nothing is pruned: the originals stay in `out/` until the worktree's final closeout.
- **2026-12-05, WP7 started early (the agent's).** Every package that feeds the portfolio review
  has closed (WP1 to WP4 read at G1 to G5, the corner-cell follow-up read, WP5 and WP6 dropped at
  G4, WP8 closed), so WP7 starts now rather than on January 15; G6 stays on 2027-01-29, and the
  review is amended if WP0's endpoints, a maker decision or another result changes a lead before
  then. One workflow (`wf_e35df122-73a`: four readers, a drafter and a reviewer; none committed)
  wrote the [portfolio review](../reviews/phase10-portfolio-review-g6.md) and the
  [Eq. 3.35 draft](../drafts/eq-3-35-erratum-note.md) on Claude Opus 5.5, and one non-author
  review on Claude Sonnet 5.5 ([review](../reviews/phase10-portfolio-review-g6-review.md)) checked
  the numbers against their sources, the criterion, completeness, the claim boundary, both
  drafts, links and Rule 7. It found one blocker: recommendation reason 3 said each lead's main
  unresolved check waits on the instrument, while lead 2's next experiment reads saved snapshots.
  The author rewrote that reason, applied all twelve should-fix items and the review's notes, and
  ran no second review (the review's "Author's disposition").
  - *The review's reading.* Eight candidates: four promising with recorded unresolved checks (warm
    preparation history, cold core/tip lag, facet competition, environment-history head start)
    and four not yet leads (the starting-shape head start; the attachment race and pressure, which
    repeat lead 1; G1's sphere, whose conditions await correction). The agent recommends counting
    the four and closing Phase 10 at G6, and registering lead 2's saved-field read before G6
    (Open questions). G2 to G5 and the follow-up appear as what the instrument measured, not as
    leads.
  - *The Eq. 3.35 draft.* Written in the book's notation with a five-step derivation attached, and
    checked on 2026-12-05 against the rendered pages of the book and the 2013 paper. arXiv lists
    only v1 and v2 of the book. The 2022 review the stretch register names was identified through
    Crossref, but its full text answered HTTP 403, so reading it stays with the maker.
  - *Not written:* the levitation draft, which would lean on the stated supersaturations before
    their owed correction; it waits for the 2016 paper (Open questions).
  - *Checks.* Prose only (Rule 6): Rule 7 on the new files, a whole-word scan for the two banned
    stems, every relative link resolved and the progress-index test; no exact suite.
- **2026-12-05, lead 2's saved-field read registered (the agent's).** The maker answered the Open
  question on lead 2 with "Yes, register it". One workflow (`wf_1df00c2a-f80`: three readers, a
  drafter and a reviser on Claude Opus 5.5, and one challenge on Claude Sonnet 5.5 without the
  shared conversation; none edited the repository) wrote the
  [read protocol](#wp7-lead-2-protocol-saved-field-read-registered-2026-12-05-before-any-read-code)
  from tracked records, code and the main session's metadata listing (below). No agent opened a
  snapshot, an events file, an `out/` file or a NAS file; one reader listed the names in this
  worktree's top-level `out/`, beyond its brief, and opened nothing there.
  - *What it registers.* At the 2.8 and 3.15 µm stages the read compares the tip side (the tip
    ring's unfilled cells and the cells just beyond it) with the incomplete rings inside it. It
    counts rule-zero cells (class [10] or an empty opposing mask) apart and splits the open cells'
    difference in mean demand exactly into a vapor term and a conductance term. Five checks carry
    executed controls, and forecasts F64 to F68 cover fine rows only, since October 18 publishes
    coarse snapshot values.
  - *Known before the read.* Every coarse and h1 prism-enabled stage snapshot is an entry state,
    so those readings describe entries, not plateaus. If their checks pass, eleven of the twelve
    control readings are already "not available" or "no lagging ring": every C1 control sample has
    a gap of 0 or 1, a gap never rises within a plateau, and h3-basal-only reaches tip 18 after its
    last snapshot. Only h3-neither at tip 18 is forecast (F68).
  - *The challenge.* It read the boundary solve and surface update in `lk-solver.ts`, the facet
    table, C1's `readout.mjs` lines 20-40, the `assets:*` scripts and WP3's test imports, checked
    the split's algebra and whether the forecasts were already decidable, and audited Rules 7, 13
    and 14; it ran no read. Its one blocker was applied with a different fix: at entries the
    draft's front-only tip group was [10] or [20] cell by cell, so its reading followed largely
    from classification; the tip side now includes the tip ring, rule-zero cells sit outside the
    split with their own reading and shares, and the entry-state limit is in the scope sentence
    the amended review quotes (Tried and rejected). All seven should-fix items were applied:
    arm-pair contrasts and the draft's control forecast are dropped, the readings are named
    "vapor term" and "conductance term" with a statement that neither isolates attachment, the
    cuts are integer inequalities, `fill` may equal 1, check 3 loses its ledger clauses, and the
    test imports the harness as WP3's does.
  - *Five verifiers.* A second workflow (`wf_8fe621e6-2da`: five verifiers on Claude Opus 5.5
    without the shared conversation, none editing the repository) checked the revised text against
    the code at HEAD and at both producer commits, the tracked records and the metadata listing:
    citations, quotations, numbers, logic and forecasts. It recomputed the -14.4 C constants with
    core and swept check 4's interval over 11,501 values of `sigmaOpp` (no failure with closed
    bounds). It found no blocker, and its 39 flagged items were applied, among them: the fine
    controls were resumed three times (October 31, November 6 and November 7); h3-both's e37 is
    0.604 s after its entry; check 4's interval is closed; check 5 reads only the fields C1
    publishes for each kind of sample; "not read (check n)" and G6's listing are explicit, with the
    fallback "row- or stage-dependent"; F66 closes as not tested on a group with no open cell, and
    its basis now says a [20] cell's conductance falls as its own vapor falls; the scope sentence
    carries the development-evidence label. Not settled: whether the archives hold recovery copies
    of snapshot or events files; the read names only the row folders' own files, and checks 2 and
    3 tie each snapshot to its events. One verifier's searches touched four tracked snapshot and
    events files of unrelated October 7 rows, with no match and nothing shown.
  - *What the main session extracted before registration.* The twelve rows' `result.json`,
    `spec.json` and `exit.json`, 36 files, with GNU tar `--force-local -T` from the NAS archives
    into a fresh folder of the session scratchpad (`lead2/meta/`). All 36 matched the archive
    inventories and equal the files C1 read (its `inputs.json`, bytes and sha256). The snapshot
    records (trigger, extent, cycle, time) came from `result.json`'s `spatialSnapshots`; no
    snapshot or events file was extracted. This was off the restore route, and the read
    re-derives every fact it gave.
  - *Targets.* Harness and read by 2027-01-15; results page by 2027-01-22; the amended portfolio
    review before G6 on 2027-01-29.
  - *Checks.* Plan and PROGRESS text only: `runner/test/progress-index.test.ts`, Rule 7 on both
    files with a whole-word scan for the two banned stems, and every relative link resolved. The
    exact suite runs at the read's named commit (the protocol's item 7).
- **2026-12-06, lead 2's harness built (the agent's).** One workflow (`wf_3363f850-9b7`, all on
  Claude Opus 5.5 without the shared conversation) built `verification/lead2-saved-field/`
  (`inputs.ts`, `read.ts`, `main.ts`) and `runner/test/lead2-saved-field.test.ts`: one
  implementer, three read-only reviewers (protocol conformance; numerical fidelity against the
  solver and the published references; inputs, I/O, refusals and test strength) and one fixer.
  No agent staged, restored or read an input of the twelve rows; the implementer disclosed that it
  listed the names in this worktree's `out/` once and ran one recursive search from the worktree
  root, and opened nothing there.
  - *Reviews.* Four should-fix findings, all applied. Control D now reruns check 5 once per row,
    that row alone on plane k + 1: moved all together, a cohort-level difference charged the thin
    rows' planes to the thick rows' reported outcomes (two reviewers, each with an executed
    probe). Tests now reach `stageReading` and `readSavedField` (voiding by check 5 and control
    D, the first snapshot at a tip, elapsed time from the entry), and check 5's tests fail on each
    compared field alone. Of four nits, two were applied (a mixed-cell group fixture for A = Q/S;
    `main.ts`'s refusals through `spawnSync`, without building tar archives), one was not (check 3
    compares the attached set, `attachedNow` and `holeFillCount` as registered, not the order in
    which the event lists kinetic and hole-fill attachments; no reading uses that label), and one
    is recorded next.
  - *Item 5, read before any value is seen.* F64 to F66 name e33 and e37 as the h1 rows' tip-16
    and tip-18 stage snapshots. If the rebuild puts a different snapshot first at either tip, the
    named snapshot is not the stage's, and those forecasts close as not tested with the reason
    printed. The listing says this cannot occur; this records the harness's reading of item 5,
    not a change to it.
  - *Checks.* `npx.cmd vitest run runner/test/lead2-saved-field.test.ts` (31 passed),
    `npm.cmd run typecheck` (exit 0), Rule 7 lint clean on the four files, no `Math.random`. The
    fixer's 15 mutants each failed the test file. The exact suite runs at the read's named commit.
- **2026-12-06, lead 2's saved-field read run (the agent's).** Item 7's lines 2 to 9 ran in order,
  one process at a time, at `e8de7e7` on a clean tree, in 18.7 s
  ([results](../../evidence/phase10-lead2-saved-field/README.md), `logs/`). Both collections passed
  `assets:verify --full`, restore and `assets:verify-restored`; check 1 passed, with C1's 48 row
  files equal. Checks 2 to 4 passed on all 144 snapshots and check 5 on all twelve rows. Controls
  A, B and C failed wherever they apply, and control D failed on all twelve rows, as it must on the
  eight thin ones. No snapshot or row reads "not read".
  - *G6's reading.* "Row- or stage-dependent": 8 calls of at most 11, all entry states, all on
    thickness-1 rows. Six read "vapor term dominates" (coarse at tip 8, h1 at tips 16 and 18).
    There every open cell on both sides is rough, so A_P equals A_L and W is zero to rounding: the
    tip ring's 12 open cells saw more vapor than the lag's rough cells. Two read "open tip side not
    ahead" (coarse at tip 9, e19): six [20] cells just beyond the tip lower A_P, and W outweighs V.
    No call reads "conductance term dominates". The control readings are as known before.
  - *What the listing left open.* h3-both's e37 is at tip 17, so its tip-16 plateau ended before
    5.054 s. Neither h3 prism-enabled row has a snapshot at tip 16 or 18 (e33, e37 and e41 at tips
    15, 17 and 19), so the h3 rows give no call.
  - *Forecasts.* F64 to F68 hit (forecast table). F64 and F65 follow from entry geometry. F66 hit
    with W at zero, not negative as its basis expected.
  - *Logs.* Each line's command, output, exit and peak memory (a `NODE_OPTIONS` preload,
    `logs/peak-memory.mjs`) are in the evidence folder. Rule 7 lint is clean on the new `.md`,
    `.mjs` and `.sh` files. The whole-word scan reported its one-line fixture and found nothing in
    the 52 files the folder held before the scan wrote its two logs.
  - *Next.* One non-author review that recomputes one prism-enabled stage snapshot, exact
    `npm.cmd test` at the evidence commit, then the portfolio review's amendment.
- **2026-12-06, lead 2's non-author review (the agent's).** One workflow (`wf_ce46506f-d88`) ran
  item 7's review on Claude Sonnet 5.5, without the shared conversation
  ([review](../../evidence/phase10-lead2-saved-field/review.md)). Verdict: no blocker.
  - *Blind step.* It read the protocol, the definitions the protocol cites and coarse
    prism-only's staged files, and no read code or result. With its own code it recomputed e19,
    the tip-9 stage snapshot: groups, rule-zero counts by kind, Q, S, A, D, V, W and the reading
    "open tip side not ahead" all equal `table.json`'s exactly.
  - *Review step.* Without the harness, it recomputed all 24 readings, G6's reading, F64 to F68's
    marks and every row's checks and controls from `table.json`. It also checked the page's 73
    table rows and 23 prose claims, and the digests, byte copies and pins.
  - *Applied.* Two should-fix items and one note, all wording on the results page. Eleven is item
    4's cap on calls, not the number of positions. At six of the eight calls every open cell is
    rough, so W is zero to rounding and any positive D reads "vapor term dominates". Control C
    failed on exactly the snapshots with a prism cell of positive `sigmaBoundary`. The read's
    entry above now says which 52 files the first stem scan covered. The other notes need no
    change (the review's Author's disposition).
  - *The author's checks.* The blind step's structured output equals `table.json`'s e19 entry.
    Its transcript shows it opened only the files it was allowed, and neither step wrote outside
    its scratch folder. Rule 7 lint is clean on the folder's 13 `.md`, `.mjs` and `.sh` files.
    The stem scan reported its fixture and found nothing in the folder's 72 files, its own two
    logs as the first run left them. All 72 are pinned, and the manifest now holds 3,297 files.
  - *Next.* Exact `npm.cmd test` at this commit (item 7, line 10), then the portfolio review's
    amendment.
- **2026-12-06, lead 2's exact suite and the portfolio review's amendment (the agent's).**
  - *Line 10.* Exact `npm.cmd test` ran at the review commit `6beb9c1` on a clean tree, by
    `logs/run-line10.sh`, from 08:45:35.597Z to 09:10:14.967Z with the peak-memory preload. It
    exited 0: 286 of 286 test files passed (the read's own test with 31 tests), 3,857 tests passed
    and 23 were skipped. Rule 7 was clean on 5,085 files, `HEAD` and the clean tree were unchanged,
    and the largest process was `tsc --noEmit` at 1540.5 MiB. Its logs are in the evidence
    folder's `logs/`, and the results page's command table has its row.
  - *The amendment.* The portfolio review's lead 2 now quotes G6's reading with its eight calls
    and the scope sentence, as item 4 requires. It changes lead 2's summary row, reason 3, the
    Before G6 paragraph, the pending entry and the Sources, and no other lead. The agent's
    reading of lead 2 is unchanged: the read neither sharpens nor weakens it. Lead 2's next
    experiment is now October 21's shared-geometry intervention, still to be defined and not
    registered. A script found all 17 quotations verbatim in their cited source lines. The
    page's status now also says that its older line locators into this plan refer to `623e909`,
    where they were written; this plan has grown since, and six of them were checked there.
  - *Closed.* With this entry the WP7 item for lead 2's read is done, early. The read's inputs
    stay in `out/` as declared scratch. Its tracked bytes are the evidence folder and the harness.
    Nothing needs NAS publication: the tracked folder holds the read's whole output, and the
    inputs restore from their two collections.
  - *Checks.* Rule 7 lint is clean on the four edited documents and on the folder's 15 `.md`,
    `.mjs` and `.sh` files; the stem scan reported its fixture and found nothing in the folder's
    79 files (`logs/rule7.log`, `logs/stem-scan.log`). All 79 are pinned, and the manifest now
    holds 3,304 files. The evidence-integrity and progress-index tests passed (18 tests), and all
    426 relative links in those four documents and the read's review resolve.
  - *Next.* The owed correction of the 2020 conditions: the Internet Archive holds a 2024-07-29
    capture of the 2016 paper's full-text page, which the agent stages and reads next (Open
    questions).
- **2026-12-06, the 2016 levitation paper read and the conditions correction (the agent's).**
  - *The source.* The publisher answers automated access with HTTP 403, but the Internet
    Archive's index holds the publisher's PDF (captured 2024-08-08) as well as its full-text page
    (2024-07-29). Both were fetched in original-bytes form into new ignored folders:
    `research/intake-harrison-2016-pdf/` (2,398,170 bytes, SHA-256 `f53ef821...c031`) and
    `research/intake-harrison-2016/`. The PDF is the article of record: 16 pages, 2743 to 2758.
  - *The finding.* Its Table 1 prints two supersaturations per experiment, analytical and modeled.
    Its analysis used the modeled ones from -30.9 to -33.8 C (2.5% to 14.5%) and 28.6% at
    -35.7 C. Table 1(b) of the 2020 paper reprints the analytical column at all eight
    temperatures: 16% to 67% above the 2016 analysis values from -30.9 to -33.8 C, equal at -35.7 C.
    The archive is a third set, which for families 712 and 716 matches neither 2016 column.
  - *The correction.* The
    [levitation-conditions correction](../../research/phase10-levitation-conditions-correction.md)
    owns it, as `research/phase9-sato-source-correction.md` did for its source:
    `research/pokrifka-2020.md` and `research/harrison-2016.md` stay byte-unchanged under the
    Phase 8 freeze. It corrects their "revised calibration" and "several radii" statements,
    answers the source-currency record's open question on column (b) and withdraws that record's
    objection to CAL-02; the source-currency record carries a dated pointer to it.
  - *Check.* One independent transcription (Claude Sonnet 5.5, no shared conversation, its own
    renders of the PDF) agreed on every Table 1 row, both legends and the quoted sentences, the
    one check Rule 14 asks for a load-bearing input. No score, gate result or evidence file
    changed.
  - *Propagated.* The portfolio review's lead 8 now carries it: at G1's -33.8 C pair the 2016
    analysis used 14.5% against 17.0 +/- 1.1, beyond G1's one-range move. Its reading stays "not
    yet a lead", and its next experiment is a rescoring of that pair, not registered. The WP7
    drafts item and two Open questions entries changed with it.
  - *Preservation.* The two staged copies are local staging; they join a new version of the
    program's sources collection on the NAS before this worktree closes (Rules 15 and 16).
  - *Checks.* Source records and prose only (Rule 6): Rule 7 lint is clean on the five edited
    documents, all 442 relative links in them resolve, and the progress-index and
    evidence-integrity tests passed (18 tests); no exact suite.
  - *Next.* WP7's levitation draft for the maker: it names the condition set it uses and asks
    the group which set they recommend and how the archive's 712 and 716 values were computed.
- **2026-12-06, WP7's levitation draft (the agent's).** The
  [levitation note](../drafts/levitation-comparison-note.md) is drafted in the Eq. 3.35 note's
  form: a short letter to the measuring group, then notes for the maker on the recipient, each
  number's source and the limits. It reports G1 on all sixteen histories at Table 1(b)'s
  conditions (75.2 for diffusion and heat conduction alone, 14.8 to 29.9 for the published
  kinetics with nothing fitted, 0.94 for one held-out constant) and gives the shape-versus-rate
  conflict at 17% and below as the G1 page's reading. It asks which supersaturations the group
  recommends, given the correction's three sets; whether any shape information exists for these
  particles; and whether a comparison with a barrier law is already published.
  - *Checks.* A script recomputed each number in the letter from `table.json`, the G1 page, the
    correction and the source records (14 checks, all passed). Author's pass only. Nothing is
    sent. With it the WP7 drafts item is done; WP7 stays open for WP0's results page.
  - *Not done, on purpose.* Rescoring G1's -33.8 C pair at 14.5%. It bears on lead 8's
    conditions but not on its main unresolved check, kinetics against rate scale, so it could not
    change lead 8's G6 reading (Rule 14). It stays lead 8's recorded next experiment, not
    registered.
  - *Next.* Nothing in the program waits on the agent alone: WP0's closeout waits for its
    executor or the maker, and the rest are your Open questions. Before this worktree closes, the
    2016 paper's staged copies join the NAS sources collection.
- **2026-12-06, the maker's answer on K5, and its protocol (the agent's).** Asked whether to run K5
  under event stepping although (iii) did not match on c00625, with the agent recommending it, the
  maker answered "Yes, run K5". The [K5
  protocol](#k5-protocol-growing-ball-registered-2026-12-06-before-any-k5-code) is registered before
  any K5 code, with F69 to F75 and F26's reading.
  - *What disagreed, settled in its item 0.* WP3 item 6's trigger is replaced by the maker's
    answer. Decision 0064 item 8's one-hour rule gives way to decision 0065 item 7 for a run that
    cannot be split or resumed. The WP1 box's "with the G4 table on Dec 24" is stale, since G4 was
    read without K5, so K5 reports on its own page in a new evidence folder.
  - *Choices the protocol makes that item 6 left open.* Dirichlet `hexPrism` of half extent 40
    with K1's walked cavity radius; accelerated relaxation in both arms, the first evidence run to
    combine it with event stepping; the probe's boundary-area measure for F26's compactness; and a
    stop at the radius-18 ball's mass, 28,165 sites.
  - *Sources read for it.* A read-only map by five readers (workflow `wf_0990ca53-dcb`), then the
    author's own reading of the cited lines, and a scratch computation from existing code: the
    1,361 orbits, the exact balls' boundary counts and t_ref by the closed form against Simpson
    integration of `sphericalAnalytic` (agreement within 4e-15).
  - *Implementation (2026-12-06).* `verification/known-answer/growth.ts` (builder, driver,
    observables, scoring, table and forecast marks), `growth-reference.ts` (64-point
    Gauss-Legendre on `sphericalAnalytic`, reusing V1b's `gaussLegendre`), the `k5` and
    `k5-table` commands in `main.ts`, and 10 unit tests in
    `solver-cpu/test/known-answer-growth.test.ts`. Choices item 8 left open: `k5` takes
    `--attempt <n>` for item 7's attempt number and refuses an unknown flag; a costing record is
    `<arm>.cost.json`, marked "costing", which the table refuses; after an update the stall is read
    first, then the target (the crossing lies inside the update, before its attachments), then the
    contact guard, then the costing's groups; each update's attached cells are checked for D6h
    invariance (core's incremental gate) and the whole set at each readout, and the table reads
    those recorded flags, since the rows hold no attached set. The linear-fill test compares the
    running ledgers' increment with the demand rebuilt by the WP3 harness within an absolute 1e-10
    sites: a relative 1e-12 measured summation rounding (2.6e-12), not the law. Checks: the 10
    tests, both typechecks, Rule 7 and the route test pass; a two-group smoke of `k5-v7` at half
    extent 40 ran 3 updates in 21 s, 427 to 737 sweeps per relaxation (the author's scratch run,
    non-transferable).
  - *Costing (item 6), 2026-12-06 at `dcc646e`, clean tree.* Both arms ran together, each to its
    30th group: `k5-v7` in 217.1 s (40 updates, 9 of them zero-time topology updates; 249 to 737
    sweeps per relaxation) and `k5-v6` in 212.5 s (43 updates, 12 topology; 140 to 730 sweeps).
    The projections, wall seconds times 1,400/30, are 2.81 and 2.75 hours, both under 15, so both
    arms run at half extent 40 and item 2's fallback is not used. The records and logs are in
    `out/phase10-known-answer-growth/cost/` (record SHA-256 `c514dca0...` for `k5-v7`,
    `016d8ed9...` for `k5-v6`) and go to the evidence folder with the runs. Non-transferable
    (Rule 11): this host, these arms, their first 30 groups.
  - *Review (item 9), 2026-12-06, at `dcc646e`.* One non-author review of the protocol and the
    implementation: Sonnet 5.5, in a fresh context that shared only the repository files with the
    author. It re-ran the 10 unit tests (10 of 10) and the Rule 7 scan (clean over 5,098 files),
    re-derived the reference by the closed form (59.76098673511509 s at half extent 40,
    57.64806913216489 s at 36, 78.77690519031341 s in free space) and recomputed one small real
    case's compactness mean. It did not run the exact suite, the typechecks, either command end to
    end, the launcher or a full run, and read no `out/` tree. It found no blocker and nine
    non-blocking points; the first eight are applied below, before launch, and the ninth (an
    interruption leaves no record, so item 7's restarts are read from the receipts) stays manual.
  - *Changes before launch (2026-12-06), from the review.* Item 4 lists the stops without an
    order inside one update: the driver reads the stall first (a stalled event update places no
    fill, so it cannot hide a target), then the target, then the contact guard, and each record
    now carries the guard read at the stop (`contactAtStop`). A throw anywhere in a cycle, in the
    update's own record or log line, or in the stop readout ends the run as `error` and still
    writes the record. The forecasts read a target from the rows: a record whose target stop its
    rows do not reach, or reach before their last row, is refused, and any other stop reads as no
    target. F74 also compares each run's wall seconds with 24 hours, since the driver reads the cap
    only at the start of a cycle; F73 misses on any mean above 1.2, even beside a missing one. The
    table also refuses a run from a tree that was not clean, arms run from different commits, a
    start other than the fresh ball at tick 0 and time 0, a relaxation tolerance, divergence
    tolerance, seed, noise, sweep cap or `cflFill` other than the registered ones, and a hook list
    other than K5's, which now names `testMode` beside the two hooks. Four new tests and additions
    to two existing ones cover these (14 tests in all): every forecast bound, F73's and F26's
    untested cases and F74's cap; a crossing inside a zero-time update; the added refusals; the
    ledger bound below; the row-checked target; and a throw in an update's record. The costing
    records, written before these changes, list two hooks and carry no `contactAtStop`; the table
    never reads a costing record. The changes are the author's and were not reviewed again (Rule
    14B's one engagement): the tests, both typechecks, a scratch dry run of each command and the
    exact suite at the launch commit cover them.
  - *Ledger reading, registered before launch (2026-12-06).* Item 5 reads the ledger identity
    against 1e-9 sites absolute, a figure that small cases meet. The solver adds every boundary
    cell's increment into one float64 total in each step (`fillLedger`), so by the stop the
    identity carries the rounding of about 4.0 million additions on totals up to 27,000 sites. An
    uncorrelated walk of that rounding gives about 1.7e-9 sites, and D6h orbits add equal
    increments in turn, so the registered reading may fail by roundoff alone (a model of the run
    with 1,400 steps spread like the shell's orbits and boundary counts growing as R², the agent's
    arithmetic, non-transferable). The table therefore also reports
    each row's residual over a first-order rounding bound computed from the rows
    (`ledgerRoundingBound`: 2^-53 times the sum, over the updates so far, of the additions each made
    times the mass after it, plus the mass's own sum and the identity's three operations). A
    residual inside the bound is consistent with roundoff; one outside it is a ledger fault. The
    registered 1e-9 reading is kept and reported as it falls. On the costing records the residuals,
    2.0e-11 and 2.2e-11 sites after about 21,000 additions on totals up to 1,100 sites, were 1.1%
    of their bounds and about four times an uncorrelated walk (a scratch dry run of `k5-table` on
    copies relabelled as runs). At that factor the stop's residual is of order 7e-9 sites, against
    a bound near 7.9e-6. F76 and F77 record the agent's expectation before launch.
  - *Launch method (item 7).* `scripts/start-k5-growth-dec06.ps1 -Arm <arm> -Attempt <n>` starts
    one arm as a hidden Node process with its own stdout, stderr, invocation and exit files in
    `out/phase10-known-answer-growth/runs/logs/`. It holds a per-process keep-awake request
    (`SetThreadExecutionState`, recorded in its invocation receipt) while it runs, because the
    app's own hold lapses once the session is idle; no setting changes. Each wrapper is started
    through `Invoke-CimMethod -ClassName Win32_Process -MethodName Create`, outside the desktop
    app's process tree, so restarting the app does not end a run; a host restart still does, and
    the arm then restarts from its start with the next attempt.
  - *Runs (2026-12-06).* Both arms were launched together at 17:08:24Z from `935a385`, with a
    clean tree, by the launcher through WMI: one Node process each, PID 27240 for `k5-v7` and 2620
    for `k5-v6`. The exact `npm.cmd test` ran beside them at the same commit and passed: 287 files,
    3,871 tests passed and 23 skipped, 1,641.9 s, exit 0 at 17:36:32Z.
    - `k5-v6` stopped at 18:22:07Z by `domain-contact` (exit 3), after 1,211 updates, at R_m
      17.607 cells and 82.409 s. Its attached sites reached an axial offset of 26 cells, a span of
      53 against the guard's 52.65.
    - `k5-v7` stopped at 18:32:26Z at `target` (exit 0), after 1,256 updates.
    - Neither arm restarted, both stderr logs are empty, and both records carry `cleanTree: true`.
  - *Results.* `k5-table` read both records:
    - `k5-v7` meets the check: t_K5 61.658 s against t_ref 59.761 s, e = +0.0317.
    - `k5-v6` has no t_K5, so its check is unmet. The table's v7 − v6 difference at the stop
      therefore does not exist.
    - The history e at R_m 9, 12 and 15 is +0.040, +0.045 and +0.041 for v7, and +0.377, +0.415 and
      +0.430 for v6, all read before the contact.
    - Compactness means: 0.916 for v7 and 0.972 for v6.
    - Ledger residuals reach 1.46e-8 and 4.87e-9 sites. Both are outside the registered 1e-9 and
      within 1.10% and 1.06% of their rounding bounds.
    - Forecasts: F26, F70, F73, F75, F76 and F77 hit; F69 and F74 miss; F71 and F72 are not tested.
  - *Non-author recomputation (item 9), 2026-12-06.* Workflow `wf_b073809d-69b` ran two agents,
    each in a fresh context that wrote no K5 code.
    - The first, on Sonnet 5.5, recomputed from the records' rows with its own script before
      reading the table: e, the history, the compactness means, the ledger, the stops and the
      forecast marks. All 72 compared fields agree, the largest relative difference being 1.1e-14.
    - The second, on Opus 5.5 (the author's model), checked provenance and ran 27 checks:
      - no file under `core/` or `solver-cpu/src/` changed between `dcc646e` and `935a385`;
      - the costing records' rows equal the first 40 and 43 run rows in every column but wall time;
      - the receipts, exit codes, logs and the table's input digests agree with the records;
      - the axial span alone exceeds the guard's limit.
    - All 27 checks pass, and each of the second agent's 11 executed negative controls fails as it
      should.
    - Results are in the evidence folder's `verification.json`. It is a check, not a second review.
  - *Page and evidence.* [K5 results](../../evidence/phase10-known-answer-growth-v1/README.md), with
    the records, table, costing, receipts and logs, the review and the recomputation, pinned in
    `evidence/MANIFEST.json`. `k5-table` run on the folder's `records/` reproduces its
    `table.json`, apart from the `command` field.
  - *Exact suite at the results commit (item 8).* `npm.cmd test` at `174055c` passed: 287 files,
    3,871 tests passed and 23 skipped, 1,474.92 s, exit 0, with the tree clean at its start and
    end. Its log and receipt are in the evidence folder.
  - *Page audit (2026-12-06).* Workflow `wf_1d5e03df-107` checked the results page against its
    artifacts, as a second pass had checked the K1–K4 page: a check, not a second review.
    - Three Sonnet 5.5 auditors in fresh read-only contexts, one per lens (numbers, claims and
      cross-document consistency), and one Opus 5.5 verifier for each lens that reported findings.
    - The numbers lens recomputed every page number the records support, with its own scripts, and
      found none wrong.
    - Of 12 findings, 7 were confirmed and applied, and 5 refuted. Confirmed: F76 and F77 were said
      to precede "any run data", but they followed the costing, which was their stated basis; the
      page and the plan called the v7 − v6 difference at the stop "registered", but the protocol
      names the comparison and registers no figure; the page said every shape readout follows a
      radius crossing, but `k5-v6`'s stop readout is its contact state; the manifest pinned the
      page and `verification.json` as committed at `174055c`, not as edited; `verification.json`'s
      scope named one suite; the portfolio review's header did not mention the K5 update; and
      PROGRESS still said the suite takes about 23 minutes.
    - Two refuted findings led to optional clarifications: the D6h flags are named as the runs'
      own, and the costing's projection is stated for 1,400 groups beside the groups completed.
    - Not checked: the D6h flags (producer-computed, and the records hold no attached set), the
      design probe's values and t_ref from physical constants.
  - *Closed 2026-12-06.* The maker answered "Accept as read" (Open questions). No rerun or
    larger-domain pair is registered, and K5 needs nothing more.
- **2026-12-06, WP0 handed over and its closeout protocol registered (the agent's).** The maker
  answered the Open question on WP0 with "Hand it over", after the agent recommended it on these
  terms: read-only access to the producer checkout, with no file there modified, moved or deleted
  and no process started there, and the readout run from this worktree. That relaxes the kickoff
  brief's exclusion of that checkout for reading only. The [WP0 closeout
  protocol](#wp0-closeout-protocol-fine-endpoint-table-registered-2026-12-06-before-any-fine-row-result-is-read)
  is registered before any fine-row result is read, with F78 and F79.
  - *Sources read for it.* One workflow (`wf_bf0ded97-eaa`) ran three read-only readers on
    Claude Opus 5.5 without the shared conversation; none edited the repository. The first read
    the committed coarse contrast, lead 1 and block C's definitions; the second the readout's and
    analyzer's code; the third classified the producer's `out/` by name, size, time and hash
    outside the row folders, with a process and open-handle check (no process names that
    checkout, and nothing has been written there since 2026-11-30T23:57:18Z). None opened a file
    in the four fine row folders; each withheld the interim clause it met and listed what it
    did not open.
  - *Choices the owning plan left open.* "Same direction" is read face by face (local fill at the
    switch, depth at the common age and depth at the common size), and every face must agree at
    both thicknesses; block A's common-age and common-size rules are used for C. The coarse
    operands come from their NAS collection, not from another checkout's `out/`.
  - *Targets.* Read, score and preserve by 2026-12-08.
  - *Checks.* Plan text only: `runner/test/progress-index.test.ts`, Rule 7 on the file with the
    whole-word scan for the two banned stems, and the new links resolved.
- **2026-12-06, WP0 read, scored and reviewed (the agent's).** Item 1's steps ran in order at
  `9510877`: the coarse collection's restore and verification and the extraction of the two
  coarse rows' 20 members (all equal to the member index), then, each through
  `run-with-receipt.mjs` with a clean tree before and after, the analyzer on the coarse pair alone
  (check 1 reproduced every committed coarse value), the campaign readout (40 rows, exit 0: 40
  size endpoints and 944 retained states) and the analyzer on the six operands. `score.mjs` was
  committed at `0ec3939` before it scored. The receipts and logs are in the
  [results folder](../../evidence/phase10-wp0-fine-endpoints-v1/README.md).
  - *Result.* **Missed** (item 5): both fine thicknesses read "partial". At the 5 s switch all 38
    central sites are attached in all four fine rows, so the local-fill face reads "none", while
    both depth faces read "same": the width-6 opening is 0.3500000000000001 µm deeper at 9.8 µm
    and at T_common, 66.49712254309645 s. F78 is a miss and F79 a hit. The binary split is
    reproduced at neither thickness, so the 4.46875 s entry stands (Tried and rejected). Item 6
    applied the same day: lead 1 narrows to "representation/seed", and the
    [portfolio review](../reviews/phase10-portfolio-review-g6.md) now recommends leads 2 to 4.
  - *Review.* One Claude Sonnet 5.5 recomputation in a fresh context (`wf_0e7eaee1-8c2`) was
    instructed to write its own script and results before it opened `table.json`; its files'
    modification times agree with that order but do not prove it. Every number and reading among 181
    compared fields matched, and provenance checks (a) to (f) passed, including that the protocol
    commit precedes the readout's `createdAt`. Its four findings on the scorer's departures from
    the protocol text change no value, reading or mark (`blocker` false): check 5 is stricter than
    registered, a void age face would read "partial", "closed" is one of the protocol's own
    wordings, and check 3 compares the analyzer's 18-field projection of each spec rather than the
    whole width history. For that last one the author diffed each pair's full `spec.json`
    afterwards: each pair differs only in its width (top level and row) and its row id.
  - *Audit of the page and records.* Before the commit, three read-only lenses (numbers, claims,
    cross-document consistency) on fresh Claude Sonnet 5.5 contexts without the author's
    conversation, each lens's findings then put to one Claude Opus 5.5 refuter (workflow
    `wf_7de6c766-4b9`), confirmed 11 of 16 findings, seven distinct defects, all applied: line
    locators into the central-filling plan that its new Status lines had shifted; the review order,
    which the record supports only as instructed; the portfolio review's statement that blocks A
    and B change no lead; that review's scope for the recomputation and its list of changed blocks;
    and two stale "unread" statements. None changed a number, reading or mark. It did not open
    `out/`, the producer checkout or the NAS.
  - *Beyond item 8's list.* The results folder also holds the reviewer's script and results
    (`review/`) and the pair spec diff, both pinned. Item 9's "packer's member indexes" assumed an
    archive layer; the collection is loose files, and its owner manifest is the file list item 9
    guards ([preservation plan](phase10-program-preservation-dec01.md), section E).
  - *Records.* The [central-filling plan](hil-central-filling-nov11.md) holds the four endpoints
    and the verdict, with its blocks A and B still unanalyzed. WP0's boxes are ticked once the NAS
    restore is verified (next entry).
- **2026-12-06, the central-filling campaign on the NAS (the agent's).** Under item 9 and section E
  of the [preservation plan](phase10-program-preservation-dec01.md), registered at `b8007fb`
  before any placement, `hil-central-filling@2026-11-11` ran its eight lifecycle steps from
  23:04:00Z to 23:33:30Z, each with exit 0 and empty stderr: published copy-first, restored fresh
  by the transaction and by the catalogue CLI, verified in full and registered active, 4,372
  files and 8,786,614,182 bytes (tree SHA-256 `b934e0bb…`). All 2,979 files the readout and
  analyzer outputs name are present with their bytes and SHA-256. The producer's `restores/` is
  left out because `warm-switch-recovery@2026-11-11` holds it byte for byte. The owner manifest,
  receipt copies, verification record, catalogue entry (with WP0's page and table among its claim
  references) and census line are committed with WP0's results at `f585030`, where exact
  `npm.cmd test`, item 8's suite, then passed: 287 of 287 test files, 3,871 tests passed and 23
  skipped, from 2026-12-06 23:52:34Z to 2026-12-07 00:17:31Z
  ([receipt](../../evidence/phase10-program-preservation-dec01/verification-2026-12-06.json)).
  The producer checkout was read only throughout, and nothing was pruned or moved. WP0's two boxes
  are ticked.
- **2026-12-06, the branch pushed as a backup (the maker's).** The maker answered "Yes, push it" to
  pushing this branch to GitHub as a backup without merging, and, when asked again because
  `origin` (`github.com/billatgameology/snowflake`) is public, "should just keep going without my
  input". The branch `claude/phase10-two-month-kickoff-2a4432` went to `origin` through the commit
  that adds this entry, with no merge and no PR; the two outside drafts are public with it and
  still unsent. Before the push, the 93 commits over `origin/main` (2,155 new blobs, 94,199,897
  bytes, the largest 1,210,218) held no risky file name and no credential-shaped string, and the
  worktree list held the primary checkout on `main`, five Codex worktrees (their owners'), the
  detached worktree (the maker's decision) and this one, none touched. The agent reads the
  maker's words as covering later backup pushes of this branch, not integration into main, which
  still waits for the maker.
- **2026-12-06, the maker's standing direction (the maker's).** After the push the maker wrote
  "why am i required to keep giving input? you're on bypass permission and should just keep going
  without my input?" and then "don't ask me anymore, proceed until i tell you to stop". From then
  on the agent puts no questions to the maker. Where this plan left the maker a choice that the
  agent may make, the agent's recorded recommendation applies (Open questions): WP8 stays closed;
  January gets no transport candidate, so G5's reading and `slope`'s stand; V4's forecast counting
  and V5's "matched cross-check" stand; and the detached worktree is retired now (next entry).
  Three things stay with the maker, recorded rather than asked: G6, the charter decision on
  2027-01-29; sending either outside draft, because the kickoff brief says "Send nothing outside
  the project. Draft only."; and any Rule 15 prune of retained output. Integration into main no
  longer waits for a question. It is the last step of the task worktree's closeout
  ([preservation plan](phase10-program-preservation-dec01.md), closeout section), after Rule 16's
  reconcile steps.
- **2026-12-06, the detached worktree retired without a prune (the agent's).** The
  recommendation in Open questions applied under the standing direction, carried out by moving
  the output, not deleting it. The worktree's `out/` held 1,228 files and 1,516,625,744 bytes: A's
  source (1,019 files), B's `v4/` (190) and `phase10-oracle-modes/inputs/` (19, declared scratch).
  Every one has a byte-identical copy in this worktree, in the two collections' `out/nas-save-*`
  staging and in `out/phase10-oracle-modes/inputs/`. A process scan found nothing running there.
  The tree was then moved by one rename, on 2026-12-07 at 01:33:46Z, to the primary checkout's
  `out/phase10-retired-2026-12-06/phase10-detached-runs/out/`. The repository's
  `inventoryStableTree` found every file equal after the move (tree SHA-256 `48168bae…` both
  times). `git worktree remove` without `--force` then removed the clean checkout at `3759550`,
  an ancestor of this branch, with its rebuildable `app/dist/` and `node_modules/`. The six
  dangling npm workspace junctions it left were removed as links
  ([receipt](../../evidence/phase10-program-preservation-dec01/detached-retirement-2026-12-06.json)).
  Nothing was pruned: the moved originals, the staging and the NAS collections remain. The worktree
  list now holds the primary checkout, the five Codex worktrees and this one.
- **2026-12-06, lead 1's blocks A and B read registered (the agent's).** Under the standing
  direction, the read that PROGRESS names next is registered as the
  [WP7 lead 1 protocol](#wp7-lead-1-protocol-central-filling-blocks-a-and-b-registered-2026-12-06-before-any-block-a-or-b-result-is-read),
  with forecasts F80 and F81, before any block A or B result is read. It reads this worktree's
  restore of `hil-central-filling@2026-11-11` and WP0's readout, with no run. The November 12
  triage already reports no opening advancing more than one coarse cell in these 36 rows, so the
  protocol states what was known, takes that record's boundary for "advances", and adds B's
  classes, which the triage's summary does not state. WP7 gains a box for it.
- **2026-12-06, lead 1's blocks A and B read and scored (the agent's).** Item 1's 18 analyzer
  calls ran from this worktree at `f9e492e`, in parallel through WP0's `run-with-receipt.mjs`,
  from 2026-12-07T01:56:28.816Z to 01:56:30.478Z; each exited 0 with empty stderr. `score.mjs`
  was committed at `c18f1aa` before it read any output and ran there in 0.219 s; its
  `table.json` is the results folder's, byte for byte ([results](../../evidence/phase10-lead1-blocks-ab-v1/README.md)).
  - *Result* (item 5). **Block A's prediction is missed and block B's is met.** At both
    temperatures the width-4 center is unfilled at the 2 and 2.25 s switches (0 of 14 sites
    attached) and filled from 2.5 s on (14 of 14). The four unfilled-center rows' original
    intervals all closed with largest n 0, and no row of the 36 reads "advancing". All 12 CFL
    pairs read "same class", 8 "closed" and 4 "absent at the cutoff", with switch ages differing
    by -0.04007482860457445 to +0.006915941365881917 s. All 137 checks pass, among them the five
    executed negative controls and check 5's triage identity in all 36 rows. F80 and F81 hit.
  - *What followed* (item 6). Lead 1's narrowing and the recommendation (leads 2 to 4) are
    unchanged. The [portfolio review](../reviews/phase10-portfolio-review-g6.md) was amended a
    fourth time, and the [central-filling plan](hil-central-filling-nov11.md) records the 36
    classes and both verdicts in a dated section, ticks its step and answers its Open question.
    The triage stands as written. The scorer compared the triage's `terminalOccupancy`, a
    reported field, with the terminal region count, which is not its quantity; the results page
    says so and, recomputed from `table.json`, finds it equal to the terminal attached count in
    36 of 36 rows.
  - *Review.* One Claude Sonnet 5.5 recomputation in a fresh context (`wf_dbb6dee9-87f`) was
    instructed to write and run its own script before it opened `table.json`; its transcript and
    its files' modification times agree with that order but do not prove it. It matched all
    1,124 values it compared, its provenance checks (a) to (e) pass, and it found no blocker. Its
    two notes on `score.mjs`, that a scored row also needs a 9.8 µm size selection and that the
    terminal is compared by tick, with its age through the readout's reconstruction, change no
    class, verdict or number; they are recorded, not changed
    ([verification](../../evidence/phase10-lead1-blocks-ab-v1/verification.json)).
  - *Audit of the page and records.* Before the commit, three read-only lenses (numbers, claims,
    cross-document consistency) on fresh Claude Sonnet 5.5 contexts without the author's
    conversation, then one Claude Opus 5.5 refuter (workflow `wf_e77aef09-800`), raised seven
    findings; the numbers lens found none. The refuter confirmed one, now applied: the G6 row
    listed three of the portfolio review's four amendments. It refuted six as accurate under the
    protocol's definitions. Of those, the author applied the refuter's two optional
    clarifications (the review's summary row says "more than one coarse cell", and the
    central-filling plan's step says where the analyzer outputs go) and two tightenings (that
    plan's Open question answer keeps to item 6's timestep half, and the results page says which
    call values the recomputation read rather than rederived). The review's sentence on unfilled
    centers stands as written: it is true over every row it names. None of this changed a number,
    verdict or reading. The lenses were told not to open `out/`, the producer checkout or the NAS.
  - *Records.* The results folder holds the page, `score.mjs`, `launch-calls.mjs`, `table.json`,
    the 19 receipts with their logs and the call list (`runs/`), and the recomputation's files
    (`review/`, `verification.json`), all pinned. The 18 analyzer outputs (16,348,784 bytes) stay
    untracked under `out/phase10-lead1-blocks-ab/` until the closeout's NAS collection (item 9).
    Exact `npm.cmd test` at the results commit `21c1347`, item 8's suite, then passed: 287 of 287
    test files, 3,871 tests passed and 23 skipped, Rule 7 clean on 5,231 files, the tree clean
    before and after and HEAD unchanged, from 2026-12-07 02:36:54Z to 2026-12-07 03:02:09Z
    ([receipt](../../evidence/phase10-lead1-blocks-ab-v1/verification.json),
    [log](../../evidence/phase10-lead1-blocks-ab-v1/npm-test-21c1347.log)).
- **2026-12-06, the task worktree's closeout begun (the agent's).** Under the standing direction,
  after lead 1's suite.
  - *N8.* The V5 review's note N8, a rerun of the table from retained evidence, waited on the NAS
    closeout. V5's run folder has been in `phase10-axisymmetric-runs@2026-12-01` since 2026-12-02
    UTC, so the table was rerun from the catalogue CLI's restore of it, after
    `assets:verify-restored` passed on that restore again (773 files, 720,682,558 bytes). At clean
    `21c1347` the rerun equals the committed table in every field but its commit and the 84
    `source` paths, which name the restore; every consumed digest is equal, and its console output
    equals the committed table log byte for byte
    ([receipt](../../evidence/phase10-axisymmetric-v5/n8/receipt.json)). The V5 page now says so.
  - *Registered.* The worktree's remaining useful untracked output goes to the NAS as two new
    collections of the [preservation plan](phase10-program-preservation-dec01.md), registered
    before any placement: F, `phase10-closeout-runs@2026-12-06` (external evidence: the WP4
    build lanes' development runs, WP1's and WP1b's run outputs, lead 1's blocks A and B analyzer
    outputs, which item 9 of the lead 1 protocol sends to the NAS, and A to E's operation records;
    3,225 files, 1,498,574,492 bytes), and G, `phase10-levitation-sources@2026-12-06` (private
    source: the 2016 paper's two copies; 2 files, 3,547,344 bytes). G departs from this plan's
    2026-12-06 entries, which said the copies would join a new version of the program's sources
    collection: a version is an immutable snapshot of a whole collection, so that version would
    republish C's eight files beside the two new ones, while a new asset holds only the new files,
    as D does beside B. The research record and PROGRESS now name G. One bounded review (three
    lenses, each non-nit finding checked by a skeptic; Claude Opus 5.5 subagents with fresh
    context) found no blocker; its seven confirmed should-fix findings and eight nits were
    addressed before the registration commit (the preservation plan's register step).
  - *NAS preservation.* F and G were published, fresh-restored by the transaction and by the
    catalogue CLI and verified in full on 2026-12-06 Pacific (the preservation plan's executed
    records). F holds all 18 analyzer outputs lead 1's table names, so item 9 of the lead 1
    protocol is met, and F's check classified every other top-level `out/` entry and checked it
    against what holds it. The originals stay; nothing was pruned.
  - *Suite.* Exact `npm.cmd test` passed at the bindings commit `d7eff88` on a clean tree (287 of
    287 test files; 3,871 tests passed and 23 skipped;
    [receipt](../../evidence/phase10-program-preservation-dec01/verification-2026-12-06-fg.json)).
    It is also the first full suite over the N8 record, committed after lead 1's suite.
  - *Check.* Before main, one read-only check of the records added since `4ea92cd` (two Claude
    Opus 5.5 subagents with fresh context and the author's brief, one for numbers and artifacts and
    one for Git and Rule 16 claims, then one skeptic per non-nit finding) found no wrong number,
    hash, path or count. It recomputed both trees from the restores, the NAS payloads and the
    originals, hashed every receipt and owner manifest (the private one without printing it) and
    re-derived the suite counts from the log. Its two confirmed should-fix findings are fixed in the
    commit after `f1a0ac7`: PROGRESS said main had been fast-forwarded before it was, and "that
    collection's binding commit `1cc2f11`" read as covering F and G once they joined the list. So
    are its three nits: the Pacific date in two records, the census comment, and the bytes in the
    check-versus-prepare sentence. It did not rerun the suite, enter the Codex worktrees or print
    private manifest contents.
  - *Rule 16 and integration.* After the suite, on 2026-12-06 Pacific,
    `git worktree list --porcelain`, `git branch -vv` and `git for-each-ref` showed seven worktrees.
    The primary checkout is on `main` at `09c843e`, equal to `origin/main` and clean; its ignored
    `out/` keeps, among older retained output, the detached worktree's moved originals (A and B),
    which stay. Five Codex worktrees on their own `codex/*` branches belong to other work and were
    neither entered nor changed. This worktree, on `claude/phase10-two-month-kickoff-2a4432` and 0
    commits behind `origin/main`, holds no change outside the commit that carries this entry; that
    branch, local and on `origin`, is the task's only ref, with no stash and no backup ref (the
    `refs/codex/*` refs, the tag `run/bld-first-batch-2026-10-08` and
    `origin/explore/film-part1-plan` belong to other work). Its ignored entries are those the
    preservation plan's closeout section classifies: `node_modules/` and `app/dist/` (rebuildable),
    `out/` (the 28 entries section F classifies, plus F's and G's operation folders) and the
    research staging that C, G and `research-private-freeze@2026-08-11` hold. They stay, and so does
    the worktree, whose removal would delete the originals (a separate Rule 15 decision). `main` is
    then fast-forwarded to the commit that carries this entry and pushed: no merge commit and no PR.
- **2026-12-08, a wording fix found while summarizing for the maker (the agent's).** A read-only
  pass over the records (Claude Opus 5.5 subagents with fresh context, then one checker) found
  that this plan's 2026-12-06 levitation entry and PROGRESS put the 2020 table's 16% to 67% gap
  "below -35.7 C". Finding 2 of the correction record puts it at the seven warmer temperatures,
  from -30.9 to -33.8 C, with the two sets equal at -35.7 C. Both sentences now say so; no
  number, reading or lead changes.
- **2026-12-08, G6 decided early (the maker's).** The maker asked for a summary and for what
  waits on them ("give me summary of what you did, and what are the things you waiting on me?
  explain more"). The agent's answer set out each lead, the recommendation and its alternatives,
  and that the maker could judge leads 2 and 3 to be one effect. It ended "Do you want to decide
  G6 now, counting leads 2 to 4 and closing Phase 10, or wait for January 29?", with the question
  "Decide G6 now instead of on 2027-01-29?" and two answers, "Count 2–4 and close" and "Wait for
  Jan 29". The maker answered "Count 2–4 and close". The standing direction's entry lists G6 among
  the things "recorded rather than asked"; it was put as a question because the maker asked what
  waits on them, and only the maker can decide it. The date was this plan's: the charter and
  decision 0063 bound the program to 2026-11-30 to 2027-01-31 and give G6 no date, and no record
  forbade an earlier decision.
  - *What it decides.* The [portfolio review](../reviews/phase10-portfolio-review-g6.md)'s
    recommendation, taken as written: leads 2 (cold core/tip lag), 3 (facet competition) and 4
    (environment-history head start) count as promising model-development leads, each with the
    unresolved checks the review records under it, and Phase 10 closes under its charter
    criterion (charter, line 441). The answer counts three leads, as the recommendation does; read
    as one effect, leads 2 and 3 would leave two, still more than one. The maker took the review's
    readings as they stand, among them reason 3's that each next experiment is concrete, although
    lead 2's is still to be defined and lead 4's needs a state-intervention contract first. Lead 1
    stays narrowed to "representation/seed". Leads 5 to 8 stay "not yet a lead" and are not
    counted; for lead 8 that is the review's reading by the criterion, although G1's rule named the
    cold regime a lead (G1 row).
  - *What it does not do.* Every lead stays development evidence in this model, with no physical
    identification, validation or held-out credit. No Phase 11 opens, Phase 7 stays on maker hold,
    and each lead's next discriminating experiment stays unregistered. What follows is the maker's
    charter decision; until then nothing starts under this plan.
  - *Where it is recorded.* The G6 row, this plan's Status and Open questions, the portfolio
    review's status, the adaptive discovery plan's status, README's phase list and PROGRESS, whose
    older lines that read as live (among them the warm plan "now authorized", a resume command and
    an execution worktree "now active") now read as history. PROGRESS's index test pinned the
    phrase "Phase 10 is ACTIVE" and the active gate-row prefix; it now pins the completed status.
    Its contradictory-state patterns gain one for Phase 10 being active or open, as Phase 6 has
    one: a stale "remains open" line could send a later session into work nobody authorized, and
    the required phrase alone would not catch it.
  - *No decision record.* The closure is the event the charter criterion names; it contradicts
    and extends no clause, so Rule 5 does not apply. The charter defines intended behavior and
    PROGRESS records state (PROGRESS, line 3): Phases 6 and 9 completed without a charter edit,
    and the August package's closure took decision 0054 only because it needed an exception to its
    Done when. The charter's Phase 10 text keeps its 2026-10-10 and 2026-11-30 wording, an active
    phase that continues its waves and a program to 2027-01-31 (lines 433 to 439). PROGRESS's
    Phase 10 entry names that disagreement, and the text changes with the maker's next charter
    decision.
  - *Check.* Before the commit, one read-only check (two Claude Opus 5.5 subagents with fresh
    context and the author's brief, one on sources and one on stale state, then one refuter;
    workflow `wf_3012a82c-25a`) found one blocker: PROGRESS's new Next step listed only F's and
    G's originals as what the worktree holds and dropped the line that keeps it registered. The
    refuter confirmed it and every should-fix finding: "leads 5 to 8 are not leads" had lost
    "yet"; the backup census gave the wrong denominator and the integration sentence was written
    before the integration; the standing direction, the levitation correction and the push
    authority had dropped out of PROGRESS; PROGRESS did not name the charter's active-phase
    wording; and the adaptive plan's Status, PROGRESS's central-filling sentence and README's phase
    line were stale. All are fixed. Of the nits, the fuller question, the reading of the next
    experiments, the Next step's scope, four stale PROGRESS lines and the portfolio review's
    opening Status are applied;
    the HIL plans' "active Phase 10" headers and the run-history page stay as dated history. A
    confirmation pass (one Claude Opus 5.5 agent with fresh context, workflow `wf_ab8f3005-0b8`)
    found 19 of the 21 findings fixed and two partly fixed, both because the Next step's "while no
    work is authorized" was unscoped; it now reads "no phase work". Its two new nits are applied:
    the staging and restores are part of the workstation domain, not all of it, and the move
    includes correcting the four catalogue entries whose limits place the originals in this
    worktree (C, E, F and G of the preservation plan). Neither pass opened anything under `out/`,
    the Codex worktrees or the NAS, and neither ran a suite.
  - *This plan.* Every gate has its tracked artifact or dated record, and the portfolio review was
    in front of the maker, who decided on 2026-12-08 rather than the 2027-01-29 the Done when
    names: the gate moved on the maker's answer, not silently. The plan is complete. The outside
    drafts stay the maker's (Open questions), and so does any Rule 15 prune. This worktree's whole
    ignored output, not only F's and G's originals, is to be moved to the primary checkout before
    the worktree is removed (PROGRESS, Next step).

## Open questions

For the maker:

- Answered 2026-11-29: decision 0063 is accepted (its Status line carries the maker's words).
- Answered 2026-11-29: standing permission is granted (Budget and limits carries the words).
- Whether either outside draft in WP7 is sent, and by whom. Both are drafted, each with what
  remains to check before sending: the Eq. 3.35 note (2026-12-05,
  [draft](../drafts/eq-3-35-erratum-note.md)) and the levitation note (2026-12-06,
  [draft](../drafts/levitation-comparison-note.md)), which reports G1's comparison and asks the
  measuring group about the supersaturations, the particles' shape and prior work. Still yours
  after the standing direction of 2026-12-06 (Plan changes): the kickoff brief keeps the agent
  from sending anything outside the project, so both stay unsent until you send them or say who
  does.
- G2 (reported 2026-11-30): accept the oracle's growth bias and carry it on every 3D result, or
  open a decision record for a surface closure that credits the crystal with the vapor its field
  removes? The results page has the numbers and the mechanism. Answered 2026-11-30 with "Draft
  the record"; the draft is
  [decision 0064](../decisions/0064-add-boundary-pixel-balance-surface-policy.md).
- Decision 0064 (proposed 2026-11-30): accept it as written, accept it with the fallback rule of
  one basal-face area on every pixel, or reject it and carry the bias? The record's Forecasts
  say what acceptance is expected to buy, and its Consequences what it does not fix. Answered
  2026-11-30 with "Accept as written".
- The finding about the source's grid convention is now in the specification (§4.4,
  component 2). Should completed evidence under v4 to v6 carry a note about the growth bias?
  Answered 2026-11-30: no; see Plan changes and operating rule 8.
- After the WP1b results page: which policy do K5, V5 and WP8 run under, and does a matched
  re-run of one warm-lead case under both policies get a roster? Answered 2026-11-30: the
  balance policy with a v6 control; no warm-lead roster before the WP3 record. Corrected
  2026-12-01 by decision 0065 (Plan changes): event stepping runs under the balance policy and
  timeline events do not; the warm rows need neither but use decision 0059's width option, which
  v7 refuses, so the warm lead stays a recorded unresolved v6 dependence.
- G2 under the balance policy (reported 2026-11-30): accept `domain-change-above-one-point` as
  G2's result, or amend the condition? Answered 2026-11-30: the reading stands, G2 does not
  pass and WP8 stays closed.
- The longest WP1b row ran 60.6 minutes. Does the restart proof meet Decision item 8's one-hour
  rule for static rows? Answered 2026-11-30: yes.
- The long run ended on 2026-11-30 (WP0). Its checkout, plan and output belong to the
  central-filling plan's executor, and the kickoff brief keeps this program's sessions out of
  that checkout, so the endpoint table and the decision 0061 preservation wait for that
  executor, or for the maker to hand them to this program. **Answered 2026-12-06 with "Hand it
  over":** both move to this program, read-only on that checkout. No file there is modified,
  moved or deleted, and no campaign process is started; the readout runs from this worktree
  (WP0 closeout protocol, Plan changes).
- WP4 (registered 2026-11-30): if V1 growing misses its 2% mark at 16 cells, as the probe
  expects, the protocol reads the 32-cell growing rows before letting kinetics run in the
  axisymmetric solver (Plan changes). Keep that reading, or hold all kinetics there for the maker
  after such a miss? Applied 2026-12-01: V1 growing missed at 16 cells and both 32-cell rows met
  the mark on compact spheres, so by this reading V1b may proceed at 32 cells per radius, under
  its own registration; the maker can still hold it. Answered 2026-12-01 with "Hello, follow
  your recommendation": keep both calls, this reading and the item 3 amendment (below).
- [Decision 0065](../decisions/0065-add-event-stepping-accelerated-relaxation-and-rough-site-completion.md)
  (proposed 2026-11-30): accept it as written, accept it without item 8 (the rough-site
  completion, which no planned run needs), or reject it? No WP3 stepping code starts before the
  answer. Answered 2026-12-01 with "Hello, follow your recommendation": accepted as written,
  item 8 included (Plan changes).
- WP4 item 3 (amended 2026-12-01): the registered residual test cannot be met in float64 on 11
  of the 46 rows, so the agent replaced it with the diagonally scaled residual before any
  evidence run (Plan changes). Keep the amendment, or read V1–V3 under the test as first
  registered, where V1 and V2 are unmet and the 32-cell reading fails? Answered 2026-12-01 with
  "Hello, follow your recommendation": keep both calls, the amendment and the 32-cell reading.
- WP4 V1b (registered 2026-12-01) runs under the 32-cell reading and the item 3 amendment. If the
  maker holds either, V1b is not run or cited, its code path is removed or left unreachable, and
  F34–F36 close as not tested. Answered 2026-12-01 with the same words: keep both calls, so V1b
  is not held.
- K5 (G3, 2026-12-01): its trigger routes it to you, because decision 0065's test (iii) did not
  match on c00625. Run K5 under event stepping anyway, or leave it unrun so that F26 closes as not
  tested? The agent recommends running it, labelled as following an unmatched (iii). Test (i)
  passed as registered in all six cases, though at -15 C its ratio divides two one-step rounding
  lags (results page). (iii)'s failure is a reversal of two groups, not a tie: at the tenth
  post-switch group the two finer archive rows attach the 24-site lateral group first, where
  event stepping attaches a 12-cell axial group 51 and 58 ms earlier, 3.3 and 7.6 of those rows'
  default steps, and the gap does not shrink as the archive's step halves. c025 and the nine
  shared groups agree. K5's check, time to size within 10%, does not read attachment order. Until
  you answer, K5 waits and nothing else depends on it
  ([WP3 results](../../evidence/phase10-oracle-modes-v1/README.md)). **Answered 2026-12-06 with
  "Yes, run K5":** K5 runs under event stepping, labelled as following an unmatched (iii)
  ([K5 protocol](#k5-protocol-growing-ball-registered-2026-12-06-before-any-k5-code)).
- K5's result (2026-12-06): `k5-v7` meets its check, e = +0.0317. Its matched v6 control stopped at
  the 65% contact guard at R_m 17.607 cells, short of the stop radius of 17.991, so by item 4 K5
  comes to you with the record ([K5 results](../../evidence/phase10-known-answer-growth-v1/README.md)).
  Accept K5 as read, or register a matched pair in a larger domain so that the v6 control reaches
  the stop? The agent recommends accepting it as read:
  - The v6 arm is the control. Its history, read before the contact, already gives the comparison
    at R_m 9, 12 and 15: v7 − v6 is −0.337, −0.370 and −0.388.
  - A larger domain needs a new walked cavity and both arms again, because the arms must match.
  - A rerun cannot change `k5-v7`'s check or F26.

  Nothing else waits on the answer. **Answered 2026-12-06 with "Accept as read":** K5 is
  accepted as read, with no rerun. No larger-domain pair is registered, and `k5-v7`'s check, F26
  and the other forecast marks stand as recorded.
- WP8 (G3, 2026-12-01): the ratio, 6.464, lies from 3 to 10 and G2 has not passed, so WP8 stays
  closed unless you open it. The agent recommends leaving it closed: January's one question runs
  in `solver-axi`, and WP8's warm pair needs decision 0059's width option, which the balance
  policy refuses. Settled 2026-12-06 by the standing direction (Plan changes): closed, as
  recommended.
- The detached worktree `.claude/worktrees/phase10-detached-runs` (2026-12-01): its useful output,
  WP3's runs and V4's rows, is on the NAS (restored twice and verified) and staged byte for byte
  in this worktree's `out/nas-save-*`. Removing it deletes its original copies, a local prune that
  Rule 15 makes your decision; the rest of it is a clean checkout at `3759550`, rebuildable
  `node_modules/` and declared-scratch inputs. Remove it now, or keep it until the program's final
  closeout? The agent recommends removing it now, after an exact-target check that every file it
  deletes has a byte-identical copy in the staging; nothing else depends on it. Settled 2026-12-06
  by the standing direction: retired that day without a prune. Its output was moved, not deleted,
  to the primary checkout's `out/phase10-retired-2026-12-06/phase10-detached-runs/out/`, and the
  clean checkout was removed (Plan changes,
  [receipt](../../evidence/phase10-program-preservation-dec01/detached-retirement-2026-12-06.json)).
- The 2016 levitation paper (Harrison et al., J. Atmos. Sci. 73, 2743-2758, DOI
  10.1175/JAS-D-15-0234.1), 2026-12-01: it is the missing source for the owed correction of
  `research/pokrifka-2020.md` and `research/harrison-2016.md`, which call the 2020 table corrected
  conditions. AMS lists the journal as free to read a year after publication, but its site
  answers automated access with HTTP 403 (curl and the in-app browser), and OpenAlex, Semantic
  Scholar, Crossref, NSF's repository and Penn State's records hold no open copy (an agent's
  search, notes in the session scratch). If you save the PDF from
  `https://journals.ametsoc.org/view/journals/atsc/73/7/jas-d-15-0234.1.xml` into a new folder
  `research/intake-harrison-2016/` of this worktree, the agent records it and completes the
  correction before WP7's levitation draft leans on the stated supersaturations. **Answered
  2026-12-06 without your copy:** the Internet Archive holds the publisher's PDF (captured
  2024-08-08; an earlier note here said no PDF capture existed, which a later index query showed
  wrong) and its full-text page (2024-07-29). The agent read the PDF, and the
  [levitation-conditions correction](../../research/phase10-levitation-conditions-correction.md)
  is recorded (Plan changes, 2026-12-06). Nothing more is needed from you.
- January's transport candidate (2026-12-01): the design note sends it to you if both probes read
  like `v4t`, and on `D` and `L - 4 µm` they do. Add a candidate that moves top-terrace uptake
  along a run over 0.4 to 0.8 µm, or keep January to the two registered rules? The agent
  recommends keeping to them: transport changes the note's rule that no mass moves, its reach is
  40 to 80 times the sourced surface diffusion length, and the registered floor arm carries a
  0.8 µm reach without moving mass if its trigger fires. January was built and run on that
  recommendation
  ([protocol](#wp4-january-protocol-registered-2026-12-01-before-any-january-code),
  introduction): both registered rules read "not converged", the floor arm's trigger did not fire,
  and G5 is reported early. If you want transport, it gets its own registration and nothing
  registered changes; if you hold that no January code should have preceded your answer, G5's
  reading is withdrawn until you give it. Also yours to overrule: the protocol reads `slope`'s
  step factor as a lattice rule within decision 0063 item 3, not new attachment kinetics; read
  the other way, `slope`'s reading is withdrawn pending an amendment. Settled 2026-12-06 by the
  standing direction: no transport candidate, and the protocol's reading of `slope`'s step factor
  holds, so G5's reading and `slope`'s stand.
- After G5 (2026-12-01): no registered rule converges. Both January rules and `top-terrace` keep
  kink and concave cells at coefficient one, while `uniform-facet`, which gives every boundary
  cell core's basal law, converges at 8 s only. Register a follow-up question for G6, a rule that
  changes only the coefficient of kink and concave cells, to see whether that difference carries
  the non-convergence in this solver? It bears on the 3D oracle, whose rough pixels also take one.
  The agent recommends it: about 3 core-hours of rows plus one design note, protocol, build and
  review, reusing January's code, well before G6 on 2027-01-29. Otherwise G6 receives January's
  finding as it stands. Answered 2026-12-05 with "Yes, register it": the follow-up is registered
  as its own protocol, with forecasts, before any follow-up code (Plan changes). Run 2026-12-05
  at `84d74e4`: `corner-basal` reads "not converged" and its isolation "like all-top", on kink
  cells only ([results](../../evidence/phase10-axisymmetric-corner/README.md)); G6 receives both
  findings on 2027-01-29.
- Readings you may overrule, each with the numbers an overrule would read on its results page:
  V4's forecast counting (growth solves only; F39, F40, F44 and F45), and V5's "matched
  cross-check" for case C only, with its marked case, compactness bound and denominator. None
  changes G4's consequence for January. Settled 2026-12-06 by the standing direction: neither is
  overruled.
- Lead 2's saved-field read (2026-12-05): the
  [portfolio review](../reviews/phase10-portfolio-review-g6.md) names it as the cold core/tip
  lead's next discriminating experiment, which the C1 findings call "the next low-cost analysis":
  compare solved vapor, kinetic coefficients and fill demand on tips and on lagging rings in the
  saved boundary snapshots near the registered tip stages. Register it now and run it before G6,
  or leave it named and unrun? The agent recommends registering it: it reads saved data and grows
  nothing, its result can sharpen or weaken lead 2's reading at G6, and it cannot add a lead.
  Answered 2026-12-05 with "Yes, register it": the read is registered as its own
  [protocol](#wp7-lead-2-protocol-saved-field-read-registered-2026-12-05-before-any-read-code),
  with forecasts F64 to F68, before any read code (Plan changes). Its results page is due by
  2027-01-22 and reaches G6 through an amended portfolio review. Done 2026-12-06: the read ran,
  its [results page](../../evidence/phase10-lead2-saved-field/README.md) and review are
  committed, and the portfolio review's lead 2 quotes G6's reading, "row- or stage-dependent",
  with the scope sentence.
- G6 (2027-01-29): which leads count and whether Phase 10 closes. The portfolio review, ready to
  read now, recommends counting leads 2 to 4 and closing. Until 2026-12-06 it recommended leads 1
  to 4; WP0's fine endpoints then missed block C's prediction, and lead 1 narrows to
  "representation/seed" as registered; blocks A and B, read the same day, leave that
  unchanged. Counting lead 1 narrowed is one of the review's alternatives. It stays yours under the standing direction (Plan changes); nothing in this plan
  decides it. **Answered 2026-12-08 with "Count 2–4 and close":** leads 2 to 4 count, each with
  its recorded unresolved checks, and Phase 10 closes (gates table, Plan changes).

For the next session:

- Has the remaining long run finished? WP0 depends on it. Answered 2026-11-30: it has; its exit
  record is unread and its endpoint table waits for the central-filling plan's executor or the
  maker (the first WP0 step; For the maker). Done 2026-12-06 after the maker's "Hand it over":
  the table is read and scored (WP0).
- Answered 2026-11-29 for the 2008 and 2015 papers: neither reports grid convergence for a
  facet-and-step rule (WP4 design note). Answered 2026-12-01 for the 2013 paper too: it was read
  and reports none ([record](../../research/libbrecht-2013-174806.md); WP4 design note).
- What was the vapor source geometry in the supported-crystal experiments (WP5c fairness)? Moot
  since 2026-12-01: WP5 was dropped at G4.
- Answered 2026-11-29: the measurement paper fits the shape of each growth curve and this
  program fits the absolute rate; see the reconciliation on the WP2 results page.

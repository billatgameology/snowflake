# Plan — Phase 10 two-month program: measure the instrument, then reach measurements

- **Phase:** Phase 10 — Continuing exploration toward multiple promising leads (decision 0062), with the scope added by decision 0063
- **Status:** in progress
- **Started:** 2026-11-29 (session 1 began the evening before the dated schedule, which still counts from Monday 2026-11-30)
- **Last touched:** 2026-11-30 by Claude Opus 5.5 (local session 1)

Decision [0063](../decisions/0063-adopt-phase10-instrument-and-measurement-program.md) carries the
charter amendment this plan depends on. The maker accepted it on 2026-11-29 and the charter is at
v1.32, so every work package is open. The plan as the cloud planning session wrote it, before any
of the changes listed under [Plan changes](#plan-changes), is commit `536f757`.

## Goal

From 2026-11-30 to 2027-01-31 Phase 10 exploration runs as one bounded program that earns three
numbers an outside scientist can check:

1. the error of the 3D oracle's vapor transport against closed-form answers;
2. the error of the published attachment kinetics, unadjusted, against measured growth
   histories in the Phase 8B corpus (a fitted arm, where one appears, is a labelled descriptive
   baseline and is reported separately);
3. the range of supersaturation over which a hollow survives a step down, on a grid that resolves
   the kinetic length, against a control grown at the lower value throughout.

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
([review, November 26](phase10-review-nov26.md)).
Each is a property of the instrument, so December changes the instrument and runs the WP2 sphere
comparison, and January asks the resolved-geometry science questions. Once this lands, every later 3D result carries a stated numerical error, the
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
| G3 | 2026-12-18 | Wall-time ratio, sweep counts and field agreement of the accelerated oracle on three archived N64 rows; the ratio is the one decision 0065's test (ii) defines, total plain over total accelerated wall time | Field difference at most 1e-6 of the far-field value. The ratio opens nothing while G2 has not passed (test (ii)); with G2 passed, a ratio of 10 or more opens WP8. Under 3, stop optimizing. From 3 to 10, WP8 stays closed unless the maker opens it. |
| G4 | 2026-12-24 | Axisymmetric solver: V1–V3 errors, V4 grid convergence, V5 cross-check | V1–V3 at their marks. V4 converged means the two finest grids differ by under 5%. Not converged: January narrows as WP4 states. |
| G5 | 2027-01-15 | Each WP5 comparison | Fair and run with its score and grid error, or dropped by name. Unfinished comparisons are cut, not extended. 5d, which may run to Jan 22, is admitted or dropped by name at G5 and its score goes to G6. |
| G6 | 2027-01-29 | The portfolio | The maker decides which leads count and whether Phase 10 closes. |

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
| F7 | Accelerated relaxation needs 10 to 30 times fewer sweeps at N64 | 65% | WP3, G3 | open |
| F8 | The axisymmetric solver passes V1–V3 at the stated marks | 85% | WP4 | **Miss**, 2026-12-01 V1–V3 table (G4 reads it on 2026-12-24): V1 growing at 16 cells reads +2.50% and +3.27% against 2%; V2 and V3 met ([results](../../evidence/phase10-axisymmetric-v1/README.md)) |
| F9 | Hollow depth converges only at cells of 0.1 µm or smaller | 60% | WP4, G4 | open |
| F10 | Faceted levitation runs land within 15% of the sphere bracket | 75% | WP5a | open |
| F11 | A hollow deeper than its width survives a twofold step down in supersaturation | 60% | WP5b | open |
| F12 | Neither M1 nor the no-dip set reproduces the onset of fast edge growth in the -15 C plates | 55% | WP5c | open |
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
| F26 | K5, if it runs under that policy at `alphaHK` 0.1 on a ball that stays compact, meets its registered check, time to size within 10% | 65% | K5 under WP3 | open |
| F27 | The two held-out kinetic spheres, `v1h-20-a0p01` and `v1h-40-a0p01`, are each within 0.5% of their reference | 70% | WP4 | **Hit**, 2026-12-01: +0.1489% and +0.0895%. Under item 3 as first registered both rows end in the named failure, so it misses by the convergence clause added that day; without the clause both are inside (Plan changes) |
| F28 | In `v1g-16-a0p1` and `v1g-16-a0p01` the event-averaged uptake over the completed-volume sphere's is 0.99 to 1.01 | 70% | WP4 | **Hit**: 1.000039 and 1.002396. Under item 3 as first registered both rows stop at their first solve and it misses |
| F29 | The 46 V1–V3 rows take under one core-hour together and none over ten minutes | 90% | WP4 | **Hit**: 148.3 s in all, longest 62.3 s |
| F30 | Under proposed decision 0065, its test (i) passes for both policies in all three cases | 75% | WP3 | open |
| F31 | In that record's test (iii) the exact-4.375 s event-stepping run repeats the nine shared post-switch groups and attaches the 24-site lateral group tenth | 70% | WP3 | open |
| F32 | In G3 accelerated and plain fields agree within 1e-6 of `sigmaInfinity` at every matched tick | 85% | WP3, G3 | open |
| F33 | With that record's zero-crossing completion on, all three retained failure checkpoints complete the failing relaxation and the next cycle, every check passing | 85% | WP3 | open |
| F34 | The four held-out static V1b spheres, `v1bhs-24` and `v1bhs-48` at both facets, are each within 0.25% of their reference | 85% | WP4 | **Hit**, 2026-12-01: -0.1073%, -0.0571%, -0.0823% and -0.0830% ([results](../../evidence/phase10-axisymmetric-v1b/README.md)) |
| F35 | `v1bhg-24-basal` reads +1.55% to +1.85% and `v1bhg-24-prism` +1.10% to +1.40% | 70% | WP4 | **Hit**: +1.6862% and +1.1865% |
| F36 | Every Newton solve of the six held-out V1b rows meets the outer test within 10 Newton steps | 85% | WP4 | **Hit**: at most 7 steps |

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
as not tested.

**Marking rule for F7, fixed 2026-12-01 at the acceptance of decision 0065, before any WP3 code.**
F7 had none. As that record's test (ii) says, it is marked on G3's ratio in sweeps: total plain
sweeps over total accelerated sweeps on that test's three rows, the accelerated runs' final plain
sweeps counted, with 10 to 30 a hit. As in the F27–F29 rules, bounds are inclusive and anything
else is a miss.

**Marking rules for F34–F36, fixed 2026-12-01 with the
[WP4 V1b protocol](#wp4-v1b-protocol-registered-2026-12-01-before-any-v1b-code), before any V1b
code.** The design probe ran every V1b row but the six held-out ones (four static, two growing),
and the challengers reran some of the probed rows; F34 and F35 cover the held-out rows' errors and
F36 their Newton step counts. A forecast hits only when every clause holds on every row it names,
counting a row only when every solve it reports converged; otherwise it misses, with the count of
clauses inside. Bounds are inclusive and errors unrounded. If the maker holds the 32-cell reading or
the item 3 amendment, F34–F36 close as not tested.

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

- [ ] Leave the remaining fine-grid run and its producer untouched: producer `aa20f96` in the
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
      unread.
- [ ] When it ends, record the four fine-row endpoints in that owning plan as its registered
      representation check of the 5 s width contrast on 0.175 µm cells, and run the decision 0061
      preservation steps. That check is not continuum convergence or domain independence, and no
      fine row uses the 4.4375 s or 4.50 s preparation. Check: endpoint table committed; NAS
      restore verified.
- [x] Do not launch the 4.46875 s pair. Check: the reason is recorded under Tried and rejected
      below and `PROGRESS.md` Next step no longer proposes it. Done 2026-11-29.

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
      journal article is still owed before the formula is frozen. The same record holds the exact
      sphere, disc and spheroid forms for K1 and K2. Run 2026-11-30. Marked rows, transport and
      growth: plate +4.3% and -18.2%; block +8.2% and -24.1%; column +4.9% and -25.2%. The
      published fit is +0.22% to +0.37% from this program's own walk.
- [x] K4: K1 and K3 repeated in a domain 1.5 times larger. Check: change under 1%. Judged on the
      change of the same-condition error (protocol below). Run 2026-11-30: not met as
      registered. Both totals change by under one point in 6 of 12 pairs. With each row's own
      cavity term removed, the transport error changes by at most 0.19 points, which is consistent
      with a fixed offset reading larger in a smaller cavity.
- [ ] K5, after decision 0065's test (i) passes and its test (iii) matches (the c00625 row in
      its matched run's order, apart from ties, or K5 waits for the maker): a ball growing from 6 to
      18 cells at constant `alphaHK`. Check: time to size within 10% of the radius history
      integrated from the sphere reference's growth velocity, with shape drift reported.
- [ ] Commit the error table and one results page (K1–K4 by Dec 11; K5 with the G4 table on
      Dec 24). Check: page committed and pinned in `evidence/MANIFEST.json`. The K1–K4 table,
      rows, review and [results page](../../evidence/phase10-known-answer-v1/README.md) were committed on 2026-11-30;
      this box closes with K5.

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
- [ ] Commit the protocol here before any WP3 code, as decision 0065 item 9 requires: rosters,
      harness path, commands, test files and cases, and the record's criteria copied verbatim.
      Check: the protocol commit precedes the first WP3 code commit.
- [ ] Confirm by test that the relaxation does not read the per-cell fill array, so the field is
      unchanged between attachments. Check: test committed. If false, stop and record it.
- [ ] Opt-in accelerated relaxation (decision 0065 item 2): the accelerator, named in the
      protocol, wraps the existing sweep, restarts its history in each relaxation, keeps every
      sweep's drift check and decides convergence on a final plain sweep applying the current
      convergence tests. Conjugate gradients, which would replace the sweep rather than wrap it,
      are not part of that record. Check: default-path golden tests unchanged.
- [ ] Opt-in event stepping (decision 0065 items 1 and 3): an update that advances time ends at
      the next cell completion or an earlier cutoff of decision 0059, and attachments and
      monopole-shell refreshes that need no time get updates of their own. No scheduled
      environment events, since the mode refuses timeline events, and no 1% rule, since item 3 (b)
      keeps the monopole shell self-consistent. Check: decision 0065's test (i) (spec §4.4 test
      13): on short cases the existing stepping converges toward it as fill-CFL is halved three
      times, from 0.1 to 0.0125.
- [ ] The rough-site repair, decision 0065 item 8: the opt-in `boundaryZeroCrossing: "complete"`
      under v6 only, acting only where the existing solve fails. Check: test (iv) (spec §4.4 test
      16), the first four of the November 22 diagnosis's `futureChecks`, a replay of the three
      retained failure checkpoints among them; convergence tolerances are not relaxed, and the
      failed rows are not continued (item 6).
- [ ] Record the stepping and relaxation mode in every output. Check: a test fails when the
      field is missing, and a comparison across different modes is refused unless it is named.
- [ ] Acceptance by decision 0065's tests (ii) and (iii) (spec §4.4 tests 14 and 15). (ii), G3,
      with the old stepping: three archived N64 rows, each run plain and accelerated from its pause
      state through the second attachment batch after it, so that relaxations after attachments
      are measured; the plain run reproduces the archived batches, fields agree within 1e-6 of the
      far-field value at every matched tick, the attachment order matches apart from ties, and
      sweeps and wall time are recorded per relaxation. (iii): event stepping from the seed, once
      switching exactly at 4.375 s and once per archived row at its recorded switch time, which
      separates stepping from the late switch. Check: G3 table committed by Dec 18.

### WP4 — Axisymmetric reference solver (Nov 30 to Dec 24; code needs 0063)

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
- [ ] New package `solver-axi/`: float64, radius-and-height finite volumes with exact ring volumes
      and face areas, kinetics imported unchanged from `core/src/libbrecht.ts`, uniform fine cells
      around the crystal and a stretched grid to at least 200 crystal radii ending in a monopole condition (design note), warm-started sparse
      solve, event stepping, no geometric hole-fill rule. Check: mass conserved to rounding.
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
- [ ] V4 faceted column at -5 C with M1 at cells of 0.4, 0.2, 0.1 and 0.05 µm. Check: length,
      radius and hollow depth at a fixed time; converged if the two finest differ by under 5%.
- [ ] V5 compact prism at the oracle's cell size against the 3D oracle. Check: mass growth within
      10%. The V1 and V5 comparisons live in a verification harness or test that may import
      `solver-cpu`; `solver-axi` source imports only `core`.
- [ ] Options in trimming order if the build overruns: needle shaft and source plate go first, then
      heat. Mirror plane, ball seed and time-varying conditions are protected.
- [ ] If V4 does not converge with cells below the kinetic length, record it as a finding about
      facet-and-step lattice rules. January then holds WP2's note, WP8 and one question: which rule
      for stepped surfaces converges, tried first in two dimensions.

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
distance from the crystal centre and `n` the outward normal. This is the monopole assumption of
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
is measured against exact stepping on the next coarser grid.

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
depth both with the reach unlimited and with a stated physical reach. If the two finest grids
differ by more than 5%, the first suspect is the top-terrace test, and the fallback is the January
narrowing in the list above.

**Not covered.** Facet-width dependence of the barrier, surface diffusion as mass transport,
curvature, and heat (WP6).

#### WP4 V1–V3 protocol (registered 2026-11-30, before any solver code)

The author's scratch design probe, reader 3's boundary-element scripts and two skeptical reviews' reruns are committed in [`evidence/phase10-axisymmetric-v1/probe/`](../../evidence/phase10-axisymmetric-v1/probe/); their numbers are prototype values, not solver results. Everything here is numerics verification and development evidence: no validation claim, no test hook. Plan changes ("WP4 V1–V3 protocol registered") lists where this protocol reads or changes WP4's text above.

**1. Package and repository.**

- `solver-axi/src` (`rings`, `grid`, `body`, `kinetics`, `operator`, `pcg`, `steady`, `growth`, `index`) imports only `@vcc/core` and its own files, with no Node import and none of the globals the S6 import audit refuses (check 9). The arms `perfect-absorber` and `constant` are named options, recorded in every result.
- Harness `verification/axisymmetric/`: `cases`, `shapes`, `references`, `checks`, `table`, and `main`, the only file with I/O. It may import `sphericalAnalytic` from `@vcc/solver-cpu` and, from `verification/known-answer/`, only `references.ts` and `walk-on-spheres.ts`. Neither of those constructs `LKSolver`, and the harness constructs none (its `@vcc/solver-cpu` import also exports `LKSolver`), so it uses no test hook (decision 0063 item 4). WP1's walk settings sit in `reference.ts`, which imports `LKSolver`, so the harness restates them instead of importing them.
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

### WP5 — Resolved science on the axisymmetric solver (Dec 28 to Jan 22)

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

- [ ] Temperature field in air with surface heating from growth; conduction into a substrate or
      along a needle as options. Check: a growing sphere with heat matches the exact resistance
      form used in Phase 9 within 2%.

### WP7 — Write-ups, outside drafts and portfolio review (Jan 15 to Jan 31)

- [ ] Results page per package, written as each package closes. Check: each page committed and
      pinned in `evidence/MANIFEST.json`.
- [ ] Portfolio review in the form the Phase 10 criterion requires, for the maker on Jan 29.
      Check: review committed by 2027-01-29.
- [ ] Two drafts for the maker to send or not: the Eq. 3.35 misprint note for the monograph's
      author, and the levitation comparison with shape questions for the group that measured it.
      Check: drafts exist; nothing is sent by an agent.

### WP8 — Optional: questions only 3D can answer (Jan 4 to Jan 22; opens when G2 passes and the G3 ratio is 10 or more)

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

## Open questions

For the maker:

- Answered 2026-11-29: decision 0063 is accepted (its Status line carries the maker's words).
- Answered 2026-11-29: standing permission is granted (Budget and limits carries the words).
- Whether either outside draft in WP7 is sent, and by whom.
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
  executor, or for the maker to hand them to this program.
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

For the next session:

- Has the remaining long run finished? WP0 depends on it. Not as of 2026-11-29 21:20 Pacific; see
  the first WP0 step.
- Answered 2026-11-29 for the 2008 and 2015 papers: neither reports grid convergence for a
  facet-and-step rule (WP4 design note). The 2013 paper is still unread.
- What was the vapor source geometry in the supported-crystal experiments (WP5c fairness)?
- Answered 2026-11-29: the measurement paper fits the shape of each growth curve and this
  program fits the absolute rate; see the reconciliation on the WP2 results page.

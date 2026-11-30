# Plan — Phase 10 two-month program: measure the instrument, then reach measurements

- **Phase:** Phase 10 — Continuing exploration toward multiple promising leads (decision 0062), with the scope added by decision 0063
- **Status:** not started
- **Started:** 2026-11-30
- **Last touched:** 2026-11-30 by Claude (cloud planning session; nothing implemented, committed or run)

Decision [0063](../decisions/0063-adopt-phase10-instrument-and-measurement-program.md) carries the
charter amendment this plan depends on. While 0063 is only proposed, start nothing except WP0, WP2
and the reading and design note of WP4. Those three use existing seams and need no charter change.

## Goal

From 2026-11-30 to 2027-01-31 Phase 10 exploration runs as one bounded program that earns three
numbers an outside scientist can check:

1. the error of the 3D oracle's vapor transport against closed-form answers;
2. the error of the published attachment kinetics, with nothing fitted, against measured growth
   histories in the Phase 8B corpus;
3. the range of supersaturation over which a hollow survives a step down, on a grid that resolves
   the kinetic length, against a control grown at the lower value throughout.

Three recorded facts motivate it. Phase 9 checked the permanent operators against all 51
selections and authorized zero solver runs and zero scores, because `LibbrechtKinetics` lacked the
needed support or substrate, initial geometry and related maps
([guide, permanent controls](../phase9-model-development-guide.md)). The August package refused
its static 3D check for lack of an independent spatial reference
([refusal](../../evidence/phase10-numerical-verification-v1/c0v-static-reference-refusal.json)).
The exploration since then has studied openings a few cells wide on 0.35 µm cells, above the
kinetic length of about 0.14 µm. All 420 recorded losses of an original opening ended when the
geometric hole-fill rule attached the central cell, and at the interim fine-grid observation the
coarse binary split between survival and loss did not carry across, although halving the timestep
preserved the endpoint class in all 72 pairs ([review, November 26](phase10-review-nov26.md)).
Each is a property of the instrument, so December changes the instrument and January asks the
science questions. Once this lands, every later 3D result carries a stated numerical error, the
project has its first model-against-measurement numbers since Phase 6, and the warm history lead is
stated as a quantity a laboratory could test.

## Done when

The governing milestone is Phase 10. Its charter criterion, verbatim and unchanged by this plan:

> Done when the maker accepts multiple distinct promising model-development leads, each supported by a named matched comparison, a result with its scope and uncertainty, the numerical, representation and observation checks relevant to that result (or a specifically recorded unresolved check), and a concrete next discriminating experiment. Repeated configurations of one effect do not count as separate leads. Current candidates do not close the phase automatically; the maker's portfolio review decides when enough leads are promising. This criterion creates no automatic gate or quantitative-validation label.

This plan is done when each gate below has its tracked artifact, or a dated record of why it has
none, and the portfolio review is in front of the maker on 2027-01-29. A gate is one decision made
from one table on one day. A late number is reported on the gate date; the gate does not slide
silently.

| Gate | Date | Measured quantity | Rule |
|---|---|---|---|
| G1 | 2026-12-04 | Equal-history MSE of the M1 kinetic sphere on the six registered levitation histories | No threshold; this measures the model. From 20 to 50 the cold regime becomes a named lead. Under 5 the forecast below is wrong and the Phase 9 reading of this family is revised. At 87 or above, check the comparator before concluding anything. |
| G2 | 2026-12-11 | Relative error of the 3D oracle's total vapor flux in K1–K4 | Pass at 5% in the diffusion-limited cases. Above 10% in any diffusion-limited case, stop 3D science for a repair of at most one week. |
| G3 | 2026-12-18 | Wall-time ratio and field agreement of the accelerated oracle on three archived N64 rows | Field difference at most 1e-6 of the far-field value. A ratio of 10 or more opens WP8. Under 3, stop optimizing. |
| G4 | 2026-12-24 | Axisymmetric solver: V1–V3 errors, V4 grid convergence, V5 cross-check | V1–V3 at their marks. V4 converged means the two finest grids differ by under 5%. Not converged: January narrows as WP4 states. |
| G5 | 2027-01-15 | Each WP5 comparison | Fair and run with its score and grid error, or dropped by name. Unfinished comparisons are cut, not extended. |
| G6 | 2027-01-29 | The portfolio | The maker decides which leads count and whether Phase 10 closes. |

## Approach

**Three reference tiers.** The exact one-dimensional sphere
([`spherical-reference.ts`](../../solver-cpu/src/spherical-reference.ts)) checks a new axisymmetric
solver, the axisymmetric solver reaches measurement geometries and cells below the kinetic length,
and the 3D oracle keeps six-fold structure. Each tier is checked against the one below it on a case
both can run. The axisymmetric solver is a reference tier. It is not a product solver and it never
replaces the oracle.

**Why an axisymmetric solver.** A mirror plane is a substrate, a long shaft is a needle and a ball
is a frozen droplet. Those geometries cover 26 of the 51 Phase 8B records: 16 levitation
histories, six supported-plate series at -15 C and four needle series at -5 C. In two dimensions a
cell of 0.05 to 0.1 µm at crystal sizes of 100 µm is affordable; the same resolution in 3D is not.
The source's own quantitative comparison used a two-dimensional cylindrical model with adjusted
parameters ([extracts, section 8](../../research/libbrecht-papers-extracts.md)); this program runs
that geometry with the published kinetics and adjusts nothing.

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
`core/src/libbrecht.ts` the product `rhoSat * u` equals `rhoIce * vKin`, because `vKin` already
contains the vapor-to-ice density ratio. WP2 supersedes these forecasts with the registered
scorer's output. Keep every row, hit or miss, and record the outcome beside it.

| # | Forecast | Confidence | Tested by |
|---|---|---|---|
| F1 | The M1 kinetic sphere scores 20 to 50 on the six registered histories, against 87.45272 for the continuum | 75% | WP2, G1 |
| F2 | M1 prediction over measurement of the mass ratio at 300 s is 0.8 to 1.3 at 4% supersaturation and 1.5 to 2.3 at 17% and 28.6% | 80% | WP2 |
| F3 | One constant `alphaHK`, fitted leave-one-history-out, lands between 0.008 and 0.0095 and beats M1 on at least 14 of the 16 histories | 80% | WP2 |
| F4 | That constant also scores below 0.6578183, the registered leave-one-history-out rescale score (an equal-history MSE), on the six histories | 55% | WP2 |
| F5 | The oracle's flux error is 1 to 5% for diffusion-limited shapes 12 cells in radius | 70% | WP1, G2 |
| F6 | A kinetics-limited lattice ball (`alphaHK` 0.01) shows a flux bias of 10 to 40% | 65% | WP1 |
| F7 | Accelerated relaxation needs 10 to 30 times fewer sweeps at N64 | 65% | WP3, G3 |
| F8 | The axisymmetric solver passes V1–V3 at the stated marks | 85% | WP4 |
| F9 | Hollow depth converges only at cells of 0.1 µm or smaller | 60% | WP4, G4 |
| F10 | Faceted levitation runs land within 15% of the sphere bracket | 75% | WP5a |
| F11 | A hollow deeper than its width survives a twofold step down in supersaturation | 60% | WP5b |
| F12 | Neither M1 nor the no-dip set reproduces the onset of fast edge growth in the -15 C plates | 55% | WP5c |

Planning-session values behind F1–F4, for comparison with WP2: continuum over measurement at 300 s
is 1.8 to 2.8 (history 731b: 5.2); M1 over measurement is 0.93 to 1.23 at 4% and 1.61 to 2.22 at
17% and 28.6%; per-history constant fits are 0.0070 to 0.0111 for fifteen histories and 0.0044 for
731b; the leave-one-out constant is 0.0083 to 0.0091. A plain multiplier of about 0.45 on the
continuum fits nearly as well as the constant, so these histories alone do not separate slow
surface kinetics from a constant bias in the stated conditions.

### Budget and limits

HIL only. The ceiling is 1,500 core-hours for the whole plan, with WP8 capped at 600. No run goes
past 72 hours without a gate decision behind it. Axisymmetric runs are kept to a few hours each and
are split into independently terminal stages instead of gaining resume machinery. 3D runs in WP8
reuse the verified [pause/resume contract](../../evidence/discovery-resume-2026-10-07/verification.json).
Estimates, not measurements: WP1 150, WP2 under 1, WP3 100, WP4 100, WP5 250, WP6 20 core-hours.
The speed-up measured in WP3 is non-transferable beyond its three rows (Rule 11).

### Operating rules

1. Every package ends in a number with its error, or in a named refusal.
2. The forecast is written before the run and kept.
3. One results page per package, in that package's `evidence/` folder and pinned in
   `evidence/MANIFEST.json`. A low-risk run gets no separate registration, launcher and review
   documents (Rules 14, 14A, 14B; decision 0049).
4. Accept by tolerance against a reference. Byte identity is required only where the charter
   already requires it.
5. All outputs are development evidence. Phase 7 stays on hold. No validation label is claimed.
6. One review per gate by a model that did not write the work, with its limits stated (Rule 10).
7. The decision 0061 backup comes before closing any worktree that owns useful output.

### Lessons to reread before the risky actions

| Action | Known failure | Reread | Existing check |
|---|---|---|---|
| WP1 constant-kinetics and custom-seed cases | Test-only hooks reached an evidence path and scored AGREE | [phase6-lessons D3](../phase6-lessons.md) and decision 0063 item 4 | The R26 suite in `solver-cpu/test/lk-solver.test.ts` stays unchanged; the runner keeps no route to `testMode` |
| WP3 stepping change | Endpoint classes held in all 72 timestep pairs, but the first attachment group at the 4.375 s preparation changed at the largest timestep, and facet occupancy has been timestep-sensitive | [November 26 terminal readout](hil-front-forecast-nov26.md#terminal-scientific-readout), [review](phase10-review-nov26.md) and [Next step](../PROGRESS.md#next-step) | The old stepping must converge toward event stepping as its fill-CFL is halved |
| WP3 boundary repair | Rough-site zero-crossing failure at subnormal operands, reproduced October 15 and November 22; "Do not relax convergence or retry unchanged" | [failure diagnosis](../../evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json) | Regression test from the three retained checkpoints |
| WP5 comparisons | Phase 9 found the operator could not represent the measured geometry | [Phase 9 guide](../phase9-model-development-guide.md) | One-page fairness check before each comparison; drop by name on failure |
| WP2 and WP4 source use | Freezing a comparison before checking later source output | Rule 12 | Literature and source-currency check recorded with each note |
| Any run over an hour | Multi-day non-resumable campaigns | AGENTS.md, Execution and common traps | 72-hour limit; staged or resumable runs only |

## Steps

Dates are targets that assume work starts Monday 2026-11-30.

### WP0 — Close the bisection series (Nov 30 to Dec 6)

- [ ] Leave the remaining fine-grid run and its producer untouched: producer `aa20f96` in the
      `codex/hil-oct31-resume-record` checkout at
      `C:/Users/biao3/.codex/worktrees/hil-oct31-resume-record/snowflake`, owned by the
      [central-filling plan](hil-central-filling-nov11.md). The maker reports one run still going
      on 2026-11-29. Check: no process, worktree or `out/` path of that producer is modified by
      this plan's sessions.
- [ ] When it ends, record the fine-grid endpoints in that owning plan as the grid verdict on the
      warm lead and run the decision 0061 preservation steps. Check: endpoint table committed; NAS
      restore verified.
- [ ] Do not launch the 4.46875 s pair. Check: the reason is recorded under Tried and rejected
      below and `PROGRESS.md` Next step no longer proposes it.

### WP1 — Known-answer tests for the 3D oracle (Nov 30 to Dec 18; needs 0063)

Static cases need no solver change; each is one converged field solve. A perfect absorber means
`alphaHK` 1 with pressure raised until the kinetic length is far below one cell. That is the
regime of the November 22 rough-site failure, which needs a boundary cell whose opposing vapor has
decayed to the smallest float64 values. A convex static shape should not produce one. If a static
solve does throw there, record it, keep the convergence tolerances, and run the case at the
largest ratio of cell size to kinetic length that converges.

- [ ] Build the verification harness outside `runner/`, constructing `LKSolver` directly with
      `testMode: true`. Check: the R26 tests pass unmodified.
- [ ] K1: lattice balls of radius 6, 12 and 24 cells with constant `alphaHK` 1, 0.1 and 0.01,
      against `sphericalAnalytic`. Check: flux within 5% at 12 cells where diffusion limits growth,
      and error shrinking with radius. The 0.01 case has no pass mark; its bias is recorded.
- [ ] K2: oblate and prolate 4:1 lattice spheroids as perfect absorbers against closed-form
      capacitance. Check: flux within 5% at 8 cells on the short axis.
- [ ] K3: hexagonal prisms of aspect ratio 0.25, 1 and 4 as perfect absorbers against the published
      prism capacitance (Westbrook, Hogan and Illingworth 2008, "The capacitance of pristine ice
      crystals and aggregate snowflakes"). Read the paper and transcribe its formula with locators
      before coding. Check: flux within 5%.
- [ ] K4: K1 and K3 repeated in a domain 1.5 times larger. Check: change under 1%.
- [ ] K5, after WP3: a ball growing from 6 to 18 cells at constant `alphaHK`. Check: time to size
      within 10% of the exact radius history, with shape drift reported.
- [ ] Commit the error table and one results page (K1–K4 by Dec 11, K5 by Dec 18).

### WP2 — Levitation histories on an exact kinetic sphere (Nov 30 to Dec 11)

- [ ] Restore the sixteen histories (`harrison-2016.zip`, record `CUR-P0-HARRISON-POKRIFKA`) from
      the NAS collection and verify hashes against the Phase 8B record. Check: restore verification
      passes; source rows stay NAS-only.
- [ ] Add a kinetic-sphere comparator in a new file beside `runner/src/phase9-dbt-model.ts`,
      importing its exported transport helpers and leaving every frozen Phase 9 file and protocol
      untouched. The surface takes up mass at `4 * pi * r^2 * rhoIce * alphaHK(s) * vKin * s`,
      with `alphaHK` and `vKin` called unchanged from `core/src/libbrecht.ts`. Matching that to the
      Phase 9 transport, surface supersaturation `s` solves
      `s * (1 + rhoIce * vKin * r * G * alphaHK(s)) = sigma` with `G = Rv + Rh`, and
      `dm/dt = 4 * pi * r * (sigma - s) / G`; same RK4 one-second grid as Phase 9. `vKin` already
      contains the vapor-to-ice density ratio, so it is multiplied by the ice density and never by
      the vapor density. Planning-session checkpoint: for a 10.3 µm particle at -35.7 C and 97 kPa
      the number `rhoIce * vKin * r * G` is about 84. Check: with the kinetic resistance set to
      zero it reproduces 87.45272 to seven digits.
- [ ] Run all-basal and all-prism surfaces as the bracket, for M1, CAK and the no-dip set, with the
      Phase 9 transport constants. Check: G1 score table for the six registered histories by Dec 4.
- [ ] Score once on the other ten histories, which Phase 9 left outside its 205–240 K domain.
      Check: table committed; all sixteen labelled development evidence.
- [ ] Add the descriptive baseline: one constant `alphaHK` fitted leave-one-history-out. Check:
      fold table committed beside the registered rescale score.
- [ ] Reconcile with the measurement paper, which reports fitted `alphaHK` from 0.008 to 1 across
      its heterogeneous cases, and search for an existing published comparison of these histories
      with nucleation-limited kinetics. Check: both recorded in the note with locators.
- [ ] Two-page note with scores, figure and limits (Snomax-frozen droplets, electric field,
      unobserved shape and crystal structure). Check: committed by Dec 11.

### WP3 — Faster oracle with exact stepping (Dec 7 to Dec 18; needs 0063)

- [ ] Confirm by test that the relaxation does not read the per-cell fill array, so the field is
      unchanged between attachments. Check: test committed. If false, stop and record it.
- [ ] Opt-in accelerated relaxation (Anderson or Chebyshev) wrapped around the existing sweep, with
      a final plain sweep applying the current convergence tests. Try conjugate gradients only if
      the gain is under five times. Check: default-path golden tests unchanged.
- [ ] Opt-in event stepping: advance exactly to the next attachment; apply completion at the event;
      end a step early when a time-varying far-field value has moved by 1%. Check: on a short case
      the existing stepping converges toward it as fill-CFL is halved three times.
- [ ] Repair the rough-site zero-crossing failure. Check: regression test from the three retained
      November 22 checkpoints passes; convergence tolerances are not relaxed.
- [ ] Acceptance on three archived N64 rows with the old stepping: field within 1e-6 of the
      far-field value at matched states, same attachment order apart from ties, wall-time ratio
      recorded. Check: G3 table committed by Dec 18.

### WP4 — Axisymmetric reference solver (Nov 30 to Dec 24; code needs 0063)

- [ ] Read Libbrecht's cellular-automaton papers ("Quantitative Modeling of Faceted Ice Crystal
      Growth from Water Vapor Using Cellular Automata", 2013, and "Incorporating Surface Diffusion
      into a Cellular Automata Model of Ice Growth from Water Vapor", arXiv 1509.08543) and write a
      one-page design note inside this plan: grid, surface classes, the rule for stepped surfaces,
      far field, stepping. Check: note added here before any solver code.
- [ ] New package `solver-axi/`: float64, radius-and-height finite volumes with exact ring volumes
      and face areas, kinetics imported unchanged from `core/src/libbrecht.ts`, uniform fine cells
      around the crystal and a stretched grid to at least 20 crystal radii, warm-started sparse
      solve, event stepping, no geometric hole-fill rule. Check: mass conserved to rounding.
- [ ] Transport first, kinetics second (charter guardrail "Never physics ahead of the machinery").
      V1 sphere, static and growing, constant and nucleation-limited kinetics: 2% at 16 cells per
      radius. V2 thin disk and 4:1 spheroids as perfect absorbers: 2%. V3 infinite cylinder in a
      shell and parallel plates: 1%. Check: V1–V3 table by Dec 18.
- [ ] V4 faceted column at -5 C with M1 at cells of 0.4, 0.2, 0.1 and 0.05 µm. Check: length,
      radius and hollow depth at a fixed time; converged if the two finest differ by under 5%.
- [ ] V5 compact prism at the oracle's cell size against the 3D oracle. Check: mass growth within
      10%.
- [ ] Options in trimming order if the build overruns: needle shaft and source plate go first, then
      heat. Mirror plane, ball seed and time-varying conditions are protected.
- [ ] If V4 does not converge with cells below the kinetic length, record it as a finding about
      facet-and-step lattice rules. January then holds WP2's note, WP8 and one question: which rule
      for stepped surfaces converges, tried first in two dimensions.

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
      schedule, arms M1, no-dip, and one edge-width-dependent arm fitted on one crystal and tested
      on the other. The fairness check settles vapor source geometry and the substrate's thermal
      role first. Check: scores per arm, or the named drop.
- [ ] 5d Needles at -5 C (Jan 8 to Jan 22), only if WP6 passes. Check: scores, or the named drop.

### WP6 — Latent heat in the axisymmetric solver (Dec 28 to Jan 10)

- [ ] Temperature field in air with surface heating from growth; conduction into a substrate or
      along a needle as options. Check: a growing sphere with heat matches the exact resistance
      form used in Phase 9 within 2%.

### WP7 — Write-ups, outside drafts and portfolio review (Jan 15 to Jan 31)

- [ ] Results page per package, written as each package closes.
- [ ] Portfolio review in the form the Phase 10 criterion requires, for the maker on Jan 29.
- [ ] Two drafts for the maker to send or not: the Eq. 3.35 misprint note for the monograph's
      author, and the levitation comparison with shape questions for the group that measured it.
      Check: drafts exist; nothing is sent by an agent.

### WP8 — Optional: questions only 3D can answer (Jan 4 to Jan 22; opens after G2 and G3 pass)

- [ ] The deciding warm pair, the 4.4375 s and 4.50 s preparations, with event stepping on a
      coarse and a fine grid.
- [ ] The cold core-and-tip lead on a fine grid.
- [ ] One matched case, hexagonal against cylindrical: effect of six-fold shape on mass growth and
      hollow onset. Check: each within the 600 core-hour cap and the 72-hour limit.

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
  partial fills and the winning group differed. Every original loss involved six neighbors
  completing a ring one update before geometric hole filling sealed its center. The openings are a
  few cells wide on 0.35 µm cells, above the kinetic length of about 0.14 µm. At the interim
  fine-grid observation the coarse binary split between survival and loss did not carry across,
  and the fine endpoints are still outstanding ([review, November 26](phase10-review-nov26.md)).
  The timestep is not the objection. Halving it preserved the endpoint class in all 72 pairs, and
  in the terminal readout every preparation run at more than one timestep ended in the same class.
  What the timestep did change there is the path: at the 4.375 s preparation the first attachment
  group was a 12-site axial group at the largest timestep and a 24-site lateral group at both
  finer ones. My judgment, not a measured result: near the boundary a stored partial fill of under
  a fifth of a cell and the hole-fill rule decide the outcome on a grid that the fine rows may not
  reproduce, so a finer bisection would mostly locate a property of this lattice. The 4.46875 s
  pair is therefore not launched. Revisit this entry if the fine endpoints recorded in WP0
  reproduce the coarse binary split. WP5b asks the physical question on a grid that resolves the
  kinetic length and has no hole-fill rule.
- **GPU port now, and a new 3D continuum solver (considered at planning, not started).** Reasons in
  decision 0063, Alternatives considered.

Append as work proceeds.

## Open questions

For the maker:

- Accept decision 0063 as written, or name the changes.
- Standing permission for runs that fit this plan: HIL only, under 72 hours each, inside the 1,500
  core-hour ceiling.
- Whether either outside draft in WP7 is sent, and by whom.

For the next session:

- Has the remaining long run finished? WP0 depends on it.
- Do Libbrecht's cellular-automaton papers report grid convergence for a facet-and-step rule? The
  planning session could not read them.
- What was the vapor source geometry in the supported-crystal experiments (WP5c fairness)?
- Why does the measurement paper report fitted `alphaHK` up to 1 for heterogeneous cases when a
  constant near 0.009 fits these sixteen histories?

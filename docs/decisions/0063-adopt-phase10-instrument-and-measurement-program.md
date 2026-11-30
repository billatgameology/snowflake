# 0063 — Adopt a two-month Phase 10 program: verify the instrument, add an axisymmetric reference solver, reach measurements

- **Date:** 2026-11-30
- **Status:** proposed. The maker delegated the experiment direction on 2026-11-29: “I hereby authorize you to do a complete control take over of the xperiment direction and plan out in detail the next two months of exploration, please take the best and most impactful route you think could be meaningful.” The maker then asked for the plan to be saved locally and for a new local session “to start implementing the plan”. Neither message was written after reading this record. When the maker accepts it, replace this line with `accepted by explicit maker direction:` and the maker's words, set the date, and reword the next line to say the charter was updated in that session.
- **Charter impact:** none while this record is proposed; the charter stays at v1.31. On acceptance, in the accepting session: document marker and current-revision record, §3.1's solver and repository-structure clauses (two additions, no deletion) and §3.2's Phase 10 scope (one added paragraph), in the exact wording below. The Phase 10 completion criterion, validation authority, the Phase 7 hold, the permanence of the CPU oracle and `GGThreshold`, and all executed results are unchanged.

## Context

An independent review of Phases 8 to 10 (2026-11-29, requested by the maker) found the work honest
and carefully controlled but without a result an outside scientist could use, for three reasons that
are properties of the instrument:

1. **No known-answer check.** The 3D oracle has been compared with itself and never with a
   closed-form answer. The August package refused its static check because the contract lacked an
   independent spatial reference
   ([refusal](../../evidence/phase10-numerical-verification-v1/c0v-static-reference-refusal.json)),
   although an exact sphere solution is coded in `solver-cpu/src/spherical-reference.ts`.
2. **No model-against-measurement contact since Phase 6.** Phase 9 checked the permanent operators
   against all 51 Phase 8B selections and authorized zero solver runs and zero scores, because
   `LibbrechtKinetics` lacked the needed support or substrate, initial geometry and related maps;
   the needle records were refused for missing heat flow and supported geometry
   ([guide](../phase9-model-development-guide.md)).
3. **The warm lead lives at the grid scale.** Its openings are a few cells wide on 0.35 µm cells,
   above the kinetic length of about 0.14 µm. All 420 recorded losses of an original opening ended
   when the geometric hole-fill rule attached the central cell, and at the interim fine-grid
   observation the coarse binary split between survival and loss did not carry across
   ([review, November 26](../plans/phase10-review-nov26.md)). Timestep halving preserved the
   endpoint class in all 72 pairs, but the first attachment group predicted later survival in only
   6/9 prospective cases
   ([terminal readout](../plans/hil-front-forecast-nov26.md#terminal-scientific-readout)).

The maker then delegated the experiment direction for two months. Following that direction is a real
choice at charter level for four reasons. The proposed next step in `PROGRESS.md` is another timing
bisection. §3.1 fixes “Solver — two implementations, permanently.” The Phase 10 umbrella says
continuation “uses the already accepted experimental seams and preserves ordinary operators and
checkpoint meanings.” And the test-only hooks needed for closed-form cases are barred from evidence
paths by evidence pin register R26 and lesson D3.

## Decision

1. **Program.** From 2026-11-30 to 2027-01-31 Phase 10 exploration runs as one bounded program under
   [the committed plan](../plans/phase10-two-month-program-nov30.md): work packages WP0–WP8 and six
   dated gates G1–G6. Phase 10 stays active under decision 0062. No Phase 11 opens. The Phase 10
   completion criterion is unchanged and stays with the maker's portfolio review.
2. **Close the timing bisection.** The proposed 4.46875 s pair is not launched and no new fine-grid
   row starts on the existing stepping. The one remaining long run finishes on its original producer
   untouched and is preserved under decision 0061. Completed evidence is not reinterpreted.
3. **Axisymmetric reference solver.** A new package `solver-axi/` holds a float64 solver in radius and
   height that imports attachment kinetics unchanged from `core/`. It is a reference tier beside the
   exact sphere: it measures the oracle's error and reaches substrate, needle and droplet geometries
   and cells below the kinetic length. It is not a product solver, never replaces the CPU oracle or
   `GGThreshold`, is not ported to the GPU in this program, and depends only on `core/`. It may carry
   heat conduction; the oracle's latent-heat omission stays as §2.6 states it. It follows the
   guardrail “Never physics ahead of the machinery”: closed-form transport checks pass before any
   Libbrecht kinetics run in it.
4. **Bounded use of the test-only hooks.** One named verification harness outside `runner/` may
   construct `LKSolver` with `testMode: true`, solely to impose a constant `alphaHK` and exact seed
   geometries for the closed-form transport cases K1–K5 of the plan. Its artifacts are labelled
   numerics verification, record that a test hook was used, and may never be cited as evidence about
   attachment kinetics, morphology or agreement with measurement. `runner/` keeps no route to
   `testMode`. The R26 tests and lesson D3 stay as they are.
5. **Opt-in oracle numerics.** Accelerated relaxation and event-to-event stepping may be added to
   `LKSolver` as explicit options. The default path, existing checkpoint meanings and archived
   evidence stay byte-stable, and the existing stepping remains the control. A new mode is accepted
   by stated tolerance against the existing mode or an exact answer: fields within 1e-6 of the
   far-field value at matched states, and convergence of the existing stepping toward event stepping
   as fill-CFL is halved. Byte identity with earlier outputs is not required of a new mode. Bitwise
   claims stay limited to the pinned float64 oracle in its default mode. Every output records its
   stepping and relaxation mode, and results are never compared across modes silently.
6. **Measurement comparisons.** An exact kinetic-sphere comparator may be scored against the sixteen
   levitation histories with the Phase 9 scoring function unchanged. This is a new development
   comparison; it does not amend the Phase 9 protocol, evidence or outcome. Comparisons with the
   supported-plate and needle records each need a recorded one-page fairness check and are dropped by
   name when it fails. All 51 Phase 8B records remain development evidence with zero held out.
7. **Assurance and limits.** A forecast is recorded before each run. Each package has one results
   page and each gate one non-author review (Rules 10, 13, 14; decision 0049). HIL only, a ceiling of
   1,500 core-hours, and no run past 72 hours without a gate decision behind it. Agents draft outside
   notes and send nothing. Phase 7 stays on maker hold.
8. **What stays with the maker.** Permission to start runs (a standing permission may cover runs
   inside the limits of item 7), integration into main and publication, anything sent outside the
   project, and the G6 portfolio decision.

## Exact charter changes

The document marker changes from:

> Project Document — v1.31, October 2026

to `Project Document — v1.32, November 2026`. The former current-revision paragraph is preserved
verbatim except its leading label becomes `Prior revision.`:

> Current revision. v1.31 (2026-10-10) — decision 0062 continues Phase 10 as an active exploration program until the maker accepts multiple distinct promising model-development leads. The completed August evidence-verification package remains a negative milestone with its original gate10 meaning, incomplete C0V state and retired S6 lineage. Later adaptive discovery waves join the Phase 10 umbrella under their existing scientific contracts; historical records, producer identities and validation boundaries remain unchanged. Phase 11 is not opened.

The new current-revision paragraph is:

> Current revision. v1.32 (2026-11-30) — decision 0063 runs Phase 10 exploration from 2026-11-30 to 2027-01-31 as one bounded program: known-answer verification of the CPU oracle's vapor transport, opt-in accelerated relaxation and event stepping accepted by stated tolerance, an axisymmetric float64 reference solver that never replaces the oracle, and development comparisons with the Phase 8B records those instruments can represent. The timing-bisection series closes without its proposed 4.46875 s pair. The Phase 10 completion criterion, all executed results, validation boundaries and the Phase 7 hold are unchanged. Phase 11 is not opened.

### Section 3.1: solver implementations

The clause is:

> Solver — two implementations, permanently.
>
> CPU reference solver: plain TypeScript, float64, at a 128×128×64-class grid, running in a Web Worker. This is the ground truth and the debugging environment. It is never deleted.
>
> Production solver: WGSL compute passes on WebGPU — diffusion, boundary/semi-liquid update, attachment/freezing, diagnostics — over ping-pong storage buffers or 3D textures, f32. All fields stay GPU-resident; only probe values, metrics, and snapshots come back to JavaScript. Every pass is bounded (Windows' GPU watchdog resets dispatches that run ≈2 s), so bake-quality work is chunked across many dispatches by design.
>
> The GPU solver is validated against the CPU oracle with tolerance comparisons (f32 vs f64) on identical seeds. Debugging physics in WGSL is miserable; debugging it in inspectable TypeScript is merely hard. Never port ahead of the oracle.

It remains verbatim. This paragraph is added directly after it:

> Reference tiers (added v1.32, decision 0063). Two references stand beside the oracle and are not product solvers: the exact one-dimensional sphere solution, and an axisymmetric float64 solver in radius and height that imports the same kinetics from core. They exist to measure the oracle's numerical error and to reach measurement geometries and cell sizes the lattice cannot. They never replace the CPU oracle, are not ported to the GPU, and earn no validation label. Each tier is checked against the one below it on a case both can run. The count of two product implementations is unchanged.

### Section 3.1: repository structure

The clause is:

> Repository structure — the solver is not the app. Five parts from the start: core (model definitions, parameters, morphology metrics, checkpoint format), solver-cpu (the oracle), solver-gpu (WGSL passes), runner (headless CLI), and app (the Three.js instrument). The checkpoint format — JSON metadata plus binary field snapshots — lives in core and is defined early, because oracle-vs-GPU comparisons, regression tests, and the sweep harness all speak through it. Checkpoint metadata records the far-field boundary condition of every run (§2.4). The headless runner executes the same WGSL solver under Playwright 1.61.1's lockfile-pinned Chromium revision 1228 (decision 0017), so parameter sweeps, atlas generation, and overnight runs never require a visible browser tab. The controlled evidence runtime records its exact browser product/revision, observed backend, adapter, driver where exposed, limits, and launch flags on the Windows gate host. Chromium's development-only adapter fields are evidence instrumentation, not production-app dependencies. The GUI is one client of the solver, not its home.

It remains verbatim. This paragraph is added directly after it:

> Sixth package (added v1.32, decision 0063). solver-axi holds the axisymmetric reference solver. It depends only on core, and nothing in the product path depends on it.

### Section 3.2: Phase 10 scope

The heading and the clause this decision extends are:

> Phase 10 — Continuing exploration toward multiple promising leads (decision 0062, 2026-10-10).
>
> The active discovery plan and affected task plans register each finite roster, matched controls, observables, scientific endpoints, applicable checks and actual execution/resume commands. Continuation uses the already accepted experimental seams and preserves ordinary operators and checkpoint meanings. A new scientific intervention, source acquisition, provider contact or gate still needs the plan amendment or ADR required by its governing contract. This umbrella does not authorize unbounded fan-out, reopen C1–C5 or D–H, resume retired S6, alter another phase's evidence, or start Phase 7. All exploratory outputs remain development evidence, with no physical identification, held-out credit or quantitative-validation promotion.

Both remain verbatim. This paragraph is added directly after that clause and before the completion
criterion:

> Instrument and measurement program (decision 0063, 2026-11-30). From 2026-11-30 to 2027-01-31 the exploration runs as one bounded program under its committed plan: closed-form known-answer tests of the oracle's vapor transport; opt-in accelerated relaxation and event stepping, accepted by stated tolerance while the default path, existing checkpoint meanings and archived evidence stay unchanged; the axisymmetric reference solver of §3.1; and development comparisons of the published kinetics with the Phase 8B levitation, supported-plate and needle records, each admitted by a recorded fairness check or dropped by name. The timing-bisection series closes without the proposed 4.46875 s pair, and no new fine-grid row starts on the existing stepping. A verification harness outside the runner may use the solver's test-only hooks solely for the closed-form transport cases; those artifacts carry no claim about attachment kinetics, morphology or agreement with measurement. Results are never compared across stepping or relaxation modes silently. The program is bounded by its plan's compute ceiling, 72-hour run limit and six dated gates, authorizes no outside contact by agents, and leaves the completion criterion below unchanged.

### Unchanged authority supporting the claim boundary

The Phase 10 completion criterion stays verbatim:

> Done when the maker accepts multiple distinct promising model-development leads, each supported by a named matched comparison, a result with its scope and uncertainty, the numerical, representation and observation checks relevant to that result (or a specifically recorded unresolved check), and a concrete next discriminating experiment. Repeated configurations of one effect do not count as separate leads. Current candidates do not close the phase automatically; the maker's portfolio review decides when enough leads are promising. This criterion creates no automatic gate or quantitative-validation label.

Charter §2.6 states of the lattice model, and continues to state:

> The model also omits latent-heat transport and explicit surface-diffusion dynamics. Those omissions may remain in v1, but their regime-dependent error must be quantified or carried as a stated systematic before any Phase 6 validation claim; they are not assumed negligible merely because they are known.

Charter §3.3 states, and continues to state:

> The 2D spike stays throwaway; the CPU oracle stays forever. So does GGThreshold — the working floor is never deleted, for the same reason the oracle is never deleted.
>
> Never physics ahead of the machinery. Phase 2a is gated before any Libbrecht equation is written, exactly as the CPU oracle is gated before any WGSL is written. A physics bug on top of an unproven lattice is two bugs wearing one coat.
>
> Results are never compared across far-field boundary conditions silently (added v1.2); the checkpoint metadata carries the condition precisely so this is checkable by tooling.
>
> No UI label ever claims more physical confidence than the applicable executed validation gate has earned over its named domain. "The model was given real physics" and "the model was shown to reproduce reality" are different claims; only a pre-registered chartered validation gate — Phase 6 for Nakaya or a separately gated Phase 7 held-out comparison for its own domain — can promote the first to the second. Phase 8, Phase 9, and the selected Phase 10 package cannot.

The program grants no validation, held-out or physical-identification credit. The mode rule in
Decision item 5 follows the far-field guardrail's pattern and adds no new verification machinery.

## Consequences

What this buys: every later 3D result can carry a stated numerical error; the project gets its first
model-against-measurement numbers since Phase 6; the timestep stops being an experimental variable;
the warm history lead is restated as a supersaturation range a two-step laboratory experiment could
test.

What it costs and risks:

- About three weeks of instrument work before any new science, and December produces no new
  morphology result.
- A second solver codebase to maintain and keep consistent with `core/`.
- Axisymmetry gives up six-fold structure. Corners, branches and hexagonal faces stay with the 3D
  oracle, and axisymmetric results transfer to it only through the matched cross-check.
- A surface rule built from facets and steps may not converge as cells shrink, because on a grid one
  cell is one step. If gate G4 shows that, the main January science does not happen and the finding
  also bears on the 3D oracle.
- Item 4 turns a bright line into a labelled exception. It relies on the harness staying outside
  `runner/`, on the artifact label, and on reviewers refusing any physics citation of those numbers.
- Item 5 adds configuration surface and the possibility of comparing across modes; the recorded mode
  is the only defense.
- Stopping the bisection forgoes an estimate of the critical preparation time on the current grid.
- The levitation comparison may already be published, and the particles were Snomax-frozen droplets
  in an electric field with unobserved shape, so a disagreement may belong to the particles.
- The schedule assumes light process. If assurance work grows past the Rule 14B quarter, dates slip.

What it forecloses in this window: a GPU port of the current operator, a new 3D continuum solver, and
further fine-grid rows on the existing stepping.

## Alternatives considered

- **Continue the bisection and register the 4.46875 s pair:** the pair would place more finely a
  boundary that sits between the 4.4375 s and 4.50 s preparations on 0.35 µm cells. That boundary
  has held under timestep halving, but at the interim fine-grid observation the coarse binary split
  did not carry across, and near it the deciding difference is a stored partial fill of under a
  fifth of a cell followed by the hole-fill rule. A finer bisection would mostly locate a property
  of this lattice. The remaining fine endpoints give the grid verdict, and the plan flags the
  choice for review if they reproduce the coarse split.
- **Fix and speed up the 3D oracle only:** cheap and included as WP3, but it cannot resolve the
  kinetic length at laboratory sizes and cannot represent a substrate, a needle or heat flow.
- **GPU port of the current operator now:** an estimated three to five weeks for speed with the same
  resolution limits, and float32 limits how tightly the field converges. It belongs to Phase 7, which
  is on maker hold.
- **A new 3D continuum solver (phase field, level set or front tracking):** months to a validated
  state at high risk. Not in a two-month window.
- **Make constant kinetics and custom seeds first-class solver options instead of item 4:** more
  oracle code for the same effect, and it would make replaced kinetics reachable from `runner/`,
  which is the failure R26 exists to prevent.
- **Open Phase 11:** adds a phase boundary without changing the objective. Decision 0062 keeps Phase
  10 open until the maker's portfolio review.

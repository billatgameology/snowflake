# 0063 — Adopt a two-month Phase 10 program: verify the instrument, add an axisymmetric reference solver, reach measurements

- **Date:** 2026-11-30
- **Status:** accepted by explicit maker direction: “a) you don't have to wait for existing run to finish, you may use any resource available.  this was your plan, you may add or change as needed if you discover important reasons to pivot. I have no objections to the plan” and “b) you may modify the plan, start whenever you need and or ready, do not ask. be autonomaous”. The maker wrote these two lines on the evening of 2026-11-29 Pacific (2026-11-30 UTC) in reply to two questions from the first local session: (a) “Do you accept decision 0063 as written?”, asked with the eight Decision items listed, and (b) whether runs inside the plan's limits may start without a request each time. Earlier that day the maker had delegated the experiment direction: “I hereby authorize you to do a complete control take over of the xperiment direction and plan out in detail the next two months of exploration, please take the best and most impactful route you think could be meaningful.” The record as proposed is commit `536f757`.
- **Charter impact:** document marker and current-revision record, §3.1's solver and repository-structure clauses (two additions, no deletion) and §3.2's Phase 10 scope (one added paragraph) updated in this session to v1.32, in the exact wording below. The Phase 10 completion criterion, validation authority, the Phase 7 hold, the permanence of the CPU oracle and `GGThreshold`, and all executed results are unchanged.

## Context

An independent review of Phases 8 to 10 (2026-11-29, requested by the maker) found the work honest
and carefully controlled but without a result an outside scientist could use, for three reasons that
are properties of the instrument:

1. **No continuum known-answer check.** The 3D oracle's solved vapor field, flux and growth rate
   have been compared with the oracle itself across grids, domains and timesteps, and never with a
   closed-form continuum solution; its existing known-answer tests cover discrete pieces. The
   August package refused its static check because its frozen contract supplied no independent
   continuum field or flux reference for the actual boundary operator with the monopole-matched
   shell
   ([refusal](../../evidence/phase10-numerical-verification-v1/c0v-static-reference-refusal.json)).
   The constant-coefficient sphere solution in `solver-cpu/src/spherical-reference.ts` belonged to
   that package's separate radial layer.
2. **No solver-against-measurement score since Phase 6.** Phase 9 checked the permanent operators
   against all 51 Phase 8B selections and authorized zero solver runs and zero scores for them,
   because `LibbrechtKinetics` lacked the needed support or substrate, initial geometry and related
   maps. It did run two registered model-versus-source comparisons without the solver: bulk-transfer
   rules on six levitation histories, and a planar-facet diagnostic whose physical score stayed
   unavailable. The four needle series were kept as one-bar source envelopes with no residual
   score, because the solver lacks needle and substrate heat flow and asymmetric vapor transfer,
   the evolving supported geometry is not represented, and no cross-pressure coordinates were
   authorized ([guide](../phase9-model-development-guide.md)).
3. **The warm lead lives at the grid scale.** Its openings are a few cells wide on 0.35 µm cells,
   above the kinetic length of about 0.14 µm. All 420 losses of original signed-plane openings in
   the 393 reconstructed histories ended when the geometric hole-fill rule attached the central
   cell in that same layer. At the interim observation of the four fine rows, which use a 5 s
   preparation, the coarse width-3 against width-4 split between survival and loss did not carry
   across. Timestep halving preserved the endpoint class in all 72 pairs
   ([review, November 26](../plans/phase10-review-nov26.md)), but the next attachment group after
   the forecast stage predicted later survival in only 6/9 prospective cases
   ([terminal readout](../plans/hil-front-forecast-nov26.md#terminal-scientific-readout)).

The maker then delegated the experiment direction for two months. Following that direction is a real
choice at charter level for four reasons. The proposed next step in `PROGRESS.md` is a two-row
prospective test at a 4.46875 s preparation, the midpoint of the 4.4375 s to 4.50 s bracket, which
would also bisect the timing boundary again. §3.1 fixes “Solver — two implementations, permanently.” The Phase 10 umbrella says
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
scores of the published attachment kinetics, and later of a solver, against measured growth
histories; the timestep stops being an experimental variable;
the warm history lead is restated as a supersaturation range a two-step laboratory experiment could
test.

What it costs and risks:

- About three weeks of instrument work before any new science, and December produces no new
  morphology result.
- A third solver codebase, beside `solver-cpu` and `solver-gpu`, to maintain and keep consistent
  with `core/`.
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
  has held under timestep halving, but no fine-grid row tests it: the four fine rows use a 5 s
  preparation and vary width and seed thickness. At their interim observations the coarse
  width-3 against width-4 binary split did not carry across, although the narrower-width advantage
  did. Near the timing boundary the deciding difference is a difference in stored partial fill of
  under a fifth of a cell (0.175 or 0.1875 cell between the 4.25 s and 4.50 s preparations)
  followed by the hole-fill rule. In the planning session's judgment, which is not a measured
  result, a finer bisection would mostly locate a property of this lattice. The remaining fine endpoints qualify the width contrast on one finer grid, and the plan
  flags the choice for review if they reproduce the coarse width split.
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

## Corrections made at acceptance

The record the maker read is commit `536f757`. Before the acceptance commit, read-only checkers
(the same model as the accepting session, with no shared context; they executed nothing) compared
the factual statements in this record and in the plan with the artifacts they cite, one source
family each. Five of six had reported; the sixth, on links and internal consistency, had not, and
a script resolved all 140 links and anchors in the plan, this record and `PROGRESS.md` instead.
Each finding used here was re-verified against its source by the accepting session. No statement
was simply wrong. These were imprecise and are corrected in place above. None changes a Decision
item or a word of the charter text.

- Context 1 said the oracle had never been compared with a closed-form answer and that the August
  static check was refused "although" a sphere solution is coded. The oracle has discrete
  known-answer tests; what it lacks is a continuum one. The August refusal concerned the actual
  boundary operator with the monopole-matched shell, for which the sphere solution was never the
  proposed reference.
- Context 2 said there had been no model-against-measurement contact since Phase 6. Phase 9 ran
  two registered model-versus-source comparisons without the solver. The needle sentence now
  carries the guide's four stated reasons.
- Context 3 now gives the 420 losses their unit and denominator, attributes the 72-pair result to
  the review, and says which split failed to carry to the fine rows: width 3 against width 4 at a
  5 s preparation. No fine row tests the 4.4375 s to 4.50 s timing boundary.
- The proposed next step in `PROGRESS.md` was written as a prospective test of the later ring
  competition; it is also a bisection step because 4.46875 s is the bracket's midpoint.
- Alternatives, first entry: the partial-fill figure is a difference of 0.175 or 0.1875 cell
  between the 4.25 s and 4.50 s preparations, and the fine endpoints qualify the width contrast,
  not the timing boundary.
- Consequences: "first model-against-measurement numbers" became first scores of the published
  attachment kinetics, and later of a solver, against measured growth histories.
- Decision item 4 says `runner/` keeps no route to `testMode`. That holds in today's tree, but the
  existing test reads `runner/src/main.ts` only, so the rule rests on review for other runner
  files. The item is unchanged.
- Decision item 2 says one long run remains. Tracked records of November 26 show four fine rows
  running. On 2026-11-29 the process list showed one, and the other three rows had exit records.
- Consequences said a second solver codebase; `solver-cpu` and `solver-gpu` already exist, so the
  axisymmetric solver is the third. The Alternatives sentence about what a finer bisection would
  locate is now labelled as judgment, as the plan labels it.
- The sixth checker reported after the acceptance commit (251 statements in all: 147 confirmed,
  103 imprecise or unsupported, one wrong, a gate date in the plan). Its two items for this
  record are the two above.

## Authority this record does not supply

The acceptance fact-check also asked the question lesson E3 poses: which charter clauses do the
Decision items touch without quoting them. The eight Decision items and the charter wording stand
as accepted. The points below limit what they authorize. Each named work package takes the stated
step before it starts; the plan carries the same prerequisites.

- **Event stepping (item 5, WP3) needs its own record and protocol.** The charter bounds the
  interface update by the fill-CFL, in §2.4 and again in Phase 2b:

  > Physical time enters only through the interface update, bounded separately by the fill-CFL on the geometry-adjusted per-boundary-pixel kinetic increment defined by the recorded surface policy (see Phase 2b; decision 0009).

  > Physical time attaches to the interface update, bounded by the fill-CFL on the per-cell kinetic increment `alphaHK·v_kin·sigma_b·Δt/(H_b·Δx)` under the recorded surface policy.

  Advancing exactly to the next attachment replaces that bound for the leading cell. The delegated
  solver spec already rules on this candidate
  ([attachment kinetics §4.4](../attachment-kinetics.md)): adopting an event-limited step
  "requires a later amending ADR, a committed new protocol before its first run, and a full
  two-temperature rerun", and the implementation "must retain and snap all minimizing/tied event
  cells" and "process an unattached `f = 1` cell as a zero-time topology event". Item 5 names
  the mode but quotes none of this and commits no protocol. Before any WP3 stepping code, a
  further decision record quotes these clauses, amends the spec, commits the protocol and says how
  the rerun requirement is met for an opt-in mode. Accelerated relaxation keeps the convergence
  tests of §2.4 unchanged on a final plain sweep, as the plan states.
- **The rough-site repair (WP3) is not authorized here.** Item 5 keeps the default path
  byte-stable, and the repair changes the ordinary boundary solve on those operands. It needs an
  explicit opt-in or a new named surface-policy version under its own decision.
- **The fitted edge-width arm (WP5c) is not authorized here.** No Decision item names a fitted
  width-dependent arm, and the Phase 10 clause quoted above requires a plan amendment or decision
  record for a new scientific intervention. It gets its own record before it runs, or it is
  dropped by name.
- **Resume in a new stepping mode (WP8).** The charter's resume clause covers what was witnessed:

  > It preserves complete evolution and observation state, including experiment identity and environment-history cursors, and requires demonstrated uninterrupted/resumed equality on the pinned runtime before campaign use.

  That witness used the existing stepping. A run in a new mode repeats it, or runs in
  independently terminal stages.
- **Bitwise scope (item 5).** The charter clause is:

  > Determinism scope (added v1.2). Bitwise reproducibility is claimed only for the oracle pinned to one engine (Node/V8): the JS spec does not guarantee bit-identical Math.exp/Math.pow across engines, and LibbrechtKinetics leans on exp(). Float32 GPU vs float64 oracle and any future cross-engine or cross-backend comparison use stated tolerances, never bitwise equality; FMA contraction and driver shader compilers differ legitimately. “Deterministic seeds throughout” therefore means bitwise within the pinned oracle and tolerance-bounded on the recorded Windows GPU stack. Untested backends carry no Phase 5 claim.

  It has no default-mode qualifier. A new mode run against itself on the pinned runtime stays
  under it. What item 5 withdraws is any claim of byte identity between a new mode and the default
  mode; that comparison uses the stated tolerance.
- **Formerly unselected option families.** The quoted Phase 10 clause still says the umbrella
  "does not authorize unbounded fan-out, reopen C1–C5 or D–H". The program paragraph added after
  it is the decision for the specific work it names and for nothing else in those families. The
  two Phase 10 paragraphs between the heading and that clause also stay verbatim:

  > Phase 10 remains active as the model-development exploration program. Continue finite, question-driven waves across the existing portfolio: warm cavities and early-growth memory, cold core/tip structure, starting-shape memory, pressure and vapor transport, and environmental growth history. Review each wave's informative positive, negative or unresolved contrasts and use them to choose the next discriminating work. A completed package or exhausted single lead does not close this broader phase. No Phase 11 is opened by this amendment.

  > The August A-S + A-I + B + C0 + C0V verification package below remains a completed negative milestone under decisions 0052–0054. Its frozen execution plan, gate10 meaning, refusal artifacts, incomplete C0V state and retired S6 lineage remain unchanged. The adaptive discovery work previously named post-Phase-10, including the experiments in decisions 0055–0060 and the current October waves, belongs to this continuing Phase 10 exploration. Historical filenames, producer identities and completed records retain their original names. Only the phase-level closure and naming are superseded; the scientific permissions and limits of those experiments remain in force.

  WP1 is a new verification under this record. It does not rerun the refused August controls and
  earns no credit toward them. Item 1 runs the exploration as one bounded program for the
  window, so this record starts no portfolio wave outside it.
- **Where the Decision and the charter text differ, the charter text governs.** The new §3.1
  paragraph says the reference tiers "are not ported to the GPU" without item 3's "in this
  program". The new §3.2 paragraph applies "each admitted by a recorded fairness check" to the
  levitation comparison as well as to plates and needles, so WP2 records one. "The count of two
  product implementations" means the two solver implementations of the clause above it, the CPU
  reference oracle and the WebGPU production solver. "The Phase 7 hold" is recorded in decision
  0062 and `PROGRESS.md`; the charter itself says only that Phase 7 is not started.
- **Parameter sets stay separate (item 6).** The comparisons report M1, CAK and the no-dip set as
  separate named arms under this guardrail, and none is a validation:

  > Results from Nakaya-informed (P3) inputs are never labeled independent validation, and no-SDAK and SDAK results are never merged in a report (v1.3, decision 0005).

  The claim boundary of item 6 also rests on these clauses, which this record leaves unchanged:

  > All 51 Phase 8B successor records are model-development evidence and none is held out.

  > The selected Phase 10 package may classify and map those same families, consume inspected sources only as development evidence, and verify numerical machinery, but it performs no held-out comparison and does not satisfy or replace the Phase 7 work package.

  > Each active phase uses its own committed plan and isolated worktree; another phase's processes and artifacts are immutable, no incomplete claim or gate credit crosses a boundary, and no concurrent phase consumes the Phase 6 evidence host during a timing-sensitive row.
- **The review cited in Context has no tracked record.** The sentence in Context is this
  record's only description of it. By the maker's kickoff brief of 2026-11-29, the planning
  session that wrote this record could read the repository and could not run git, tests or the
  solver. Its findings were re-checked against the repository as described under Corrections made
  at acceptance.
- **Repository bookkeeping for the sixth package** is done when `solver-axi/` is created: a row
  in the `AGENTS.md` repository table, the root workspace list, and the harness path of item 4,
  which is named in the plan before any harness code is written.

# Attachment kinetics — the physics spec

The attachment rule — the only **physically parameterized** step of the update cycle; the rest
lives in [gg-machinery.md](gg-machinery.md). (Corrected v1.3, decision 0005: this header
previously said "the only step that is physics," which overstated it — diffusion is physical
too, while `κ`, `μ`, hole-filling, and noise are phenomenological machinery. What is unique
about this step is that its parameters carry physical provenance and units.)

**Source:** K. Libbrecht, "A quantitative physical model of the snow crystal morphology diagram"
(arXiv:1910.09067) — `research/1910.09067v2.pdf`. Primer: arXiv:1211.5555. Monograph:
arXiv:1910.06389.

Decision: [0003](decisions/0003-libbrecht-attachment-kinetics.md). Charter: §2.5.

> **⚠ Symbol ban (charter §3.3).** A bare `alpha` is banned repo-wide, because G-G's `α`
> (a boundary-mass threshold) and Libbrecht's `α` (the Hertz–Knudsen attachment coefficient) are
> unrelated and both conventionally written `α`. In this file, α always means Libbrecht's, and it
> is always written **`alphaHK`** — dimensionless, in [0, 1].

---

## 1. The governing equation

```
v_n = alphaHK · v_kin · sigma_surf
```

| Symbol | Meaning | Units |
|---|---|---|
| `v_n` | outward growth velocity of the surface, normal to the local facet | m/s |
| `alphaHK` | attachment coefficient — the probability an arriving molecule is incorporated | dimensionless, [0, 1] |
| `v_kin(T)` | kinetic maximum velocity — the speed if every arriving molecule stuck | m/s |
| `sigma_surf` | local supersaturation **at the surface**, delivered by the diffusion field | dimensionless |

`alphaHK` is the single most important quantity in this project. `v_kin` and `sigma_surf` are
comparatively boring: `v_kin` is a function of temperature only, and `sigma_surf` is whatever the
vapor field already computed.

## 2. Where `alphaHK` comes from

**Faceted growth is nucleation-limited.** New molecular layers must nucleate as 2D islands on a
flat facet, which gives:

```
alphaHK = A · exp(−sigma_0 / sigma_surf)
```

`A(T)` and `sigma_0(T)` are recorded per facet family in
[libbrecht-parameters.md](libbrecht-parameters.md), with provenance attached to each mapping. The
implemented sets mix P1 measurements, P2 source fits/digitizations, cited source-model choices, and
P3 Nakaya-informed prescriptions; “measured” is not a valid blanket label.

**This exponential is a load-bearing source-model nonlinearity.** It is strongly nonlinear in
`sigma_surf`: as `sigma_surf → 0`, `alphaHK → 0` far faster than linearly. A modest sag in facet-center
supersaturation from the Berg effect can therefore suppress center growth relative to a richer rim,
contributing to faceting or hollowing in the source hypothesis. The executed evidence has not isolated
this term as the cause—G–G can also hollow without `alphaHK`—and whether diffusion plus this
exponential suffices at this lattice resolution is exactly what Phase 4 pass B tests. No explicit
hollowing rule, SDAK, or width term is required by that named hypothesis. That is the
Phase 4 gate, and it is reachable without the risky part of this spec.

**Basal and prism facets have different coefficients:**

```
alphaHKBasal(T, sigma_surf) = A_basal(T) · exp(−sigma_0_basal(T) / sigma_surf)
alphaHKPrism(T, sigma_surf) = A_prism(T) · exp(−sigma_0_prism(T) / sigma_surf)
```

**The Nakaya hypothesis is expressed through competition between these two coefficients, but the
coefficient ordering is not itself a habit theorem.** Holding the local surface field and geometry
fixed, smaller basal attachment can favour lateral growth and smaller prism attachment can favour
c-axis growth. In the coupled solver, however, the two facet families generally see different,
evolving `sigma_surf`, and diffusion, size, seed and topology all participate in the resulting
shape. A crossing of `sigma_0_basal(T)` and `sigma_0_prism(T)` is equivalent to an `alphaHK`
ordering swap only in the restricted equal-prefactor/equal-surface-field comparison; it does not
bound habit transitions. Whether the plate/column sequence emerges is a registered forward-solver
measurement.

**The intended test is whether habit becomes an output rather than a knob.** That is the whole
of decision 0003: G-G lets you *set* plate-vs-column with its qualified attachment-threshold
ratio; LibbrechtKinetics is meant to *predict* it from T. Protocol v3 did not demonstrate that:
both registered temperatures reached the same one-layer plate at the measurement size. A
prediction can be wrong, but Phase 2b still requires two temperature-conditioned habits.

**Which facet is a given cell on?** Protocol v3 reused G-G's boundary configuration
`(n_T, n_Z)` through the explicit policy in component 2. That made the choice auditable, but a
post-result primary-source check found that the chosen mapping was not the monograph's mapping:
v3 treated `(1,0)` as prism and `[20]` as rough, while the source identifies `[20]` as the prism
facet and `[10]` as a weak isolated tip. The v3 table is preserved below as the executed
contract, not endorsed as the forward classifier. Mixed and concave configurations still need
an explicit policy — **write it down; do not let it emerge from an `if` chain.**

## 3. SDAK variants — evidence, approximation, and implementation boundary

Libbrecht's key hypothesis: `alphaHK` also depends on the **width of the facet**. Narrow facets may
grow more easily, producing positive feedback. The full model therefore needs a local geometric
query and a sourced mapping from facet width to kinetics.

That full width-dependent closure is not implemented at this lattice resolution. No sourced
sub-grid width mapping or strength parameter has been frozen, so inventing one would be a new P4/P3
model decision rather than completion of the current operator.

**Provenance (v1.3 decision 0005; correction accepted in decision 0040):** published model-dependent
inversions of narrow-facet growth-rate observations support barrier reductions in approximate
regions near −4 °C and −14 °C, but surface supersaturation was not directly verified. The exact M1
dip functions, depths, widths, and placement were selected using the Nakaya diagram and remain P3.
Any Nakaya comparison using M1 is therefore **in-sample reproduction**, and Phase 6 reports
no-SDAK and SDAK-bearing runs separately.

The solver currently implements two bounded alternatives: broad-facet CAK inputs and M1's
everywhere-narrow approximation. M1 does not query width and does not implement M2's feedback. The
replacement Phase 6 protocol also intends a matched M1/no-dip ablation; that pair isolates
the joint implemented dip factors' effect on this solver under the frozen configuration. It cannot
establish physical SDAK causality or necessity in nature. CAK→M1 changes broad functions,
prefactors, and dips simultaneously and is not causal evidence. Whether any of these inputs yields
a plate, column, hollow, or neutral shape is established only by the coupled forward operator and
frozen evaluator.

Decision 0055 adds a separately identified, constant-environment post-Phase-10 experiment:
`experimentalFacetDips` selects `both`, `neither`, `basal-only` or `prism-only` at construction.
The basal and prism prefactor/barrier pairs come independently from the existing M1 or matched
no-dip preparation. The opt-in requires M1 base metadata and aggregate-v6; its explicit arm, not
that base tag alone, identifies the effective kinetics. The same prepared coefficient feeds the
unchanged nonlinear Robin solution and cached fill pair. All rough/inhibited rules, geometry,
monopole lag, timestep and ledger remain unchanged. Timeline events and ordinary resume export
are unsupported for these experiments; their runner writes identified raw events/results, not
ordinary LK checkpoints. This finite preparation intervention is not a width-feedback closure.

Decision 0058 adds the separately identified `experimentalBasalWidthCells` experiment, with M1
base metadata, aggregate-v6 and constant environment. It uses no-dip prism kinetics and switches
each basal cell between the existing no-dip and M1 basal prefactor/barrier pairs. On each attached
vertical support, form the same-height exposed-face mask: attached sites whose outward vertical
neighbor is active and unattached. Through the support, count the inclusive contiguous chord in
each of the three opposite in-plane direction pairs; `L` is their integer minimum. For raw `[02]`,
take the minimum over both support faces as an explicit P4 aggregate choice. Use the M1 basal
pair exactly when `L <= experimentalBasalWidthCells`, a positive integer threshold. No center,
rim, enclosure, depth or partial-fill filter enters this definition. Integer chord counts and
the symmetric minimum provide the D6h-consistent geometry key. Cache the selection for fixed
attached geometry and refresh after attachments before relaxation; the same selected coefficient
must feed the Robin solve and cached fill pair. Rough/inhibited kinetics, geometric completion,
noise, monopole lag, timestep and ledger retain their existing rules. This opt-in cannot combine
with the earlier experimental flags, timeline events or ordinary checkpoint export. The active
plan selects two thresholds at two temperatures under `post-phase10-local-basal-width-v1`.
This is a mesoscopic P4 width-conditioned counterfactual, not a measured basal width law or full M2.

Decision 0059 adds only the separately identified optional object
`experimentalBasalWidthHistory: { mode: "early-only" | "late-only", cutoffSeconds: number }`,
with a finite positive cutoff and the existing width/M1/aggregate-v6 requirements. Absent retains
the full-history width rule. At pre-update physical time `t`, early-only activates width selection
when `t < cutoffSeconds`, and late-only when `t >= cutoffSeconds`. Inactive means the broad/no-dip
basal preparation regardless of width; prism remains no-dip. Keep this selection fixed through
the coupled relaxation/fill update. A step crossing the cutoff finishes in its old mode; the
next relaxation switches without resetting occupancy, partial fill, field, physical time,
monopole history or ledgers. Reuse cached integer geometry, but reevaluate time eligibility even
if no site attached. Record pre-update activity and the actual switch bracket. Width-eligible
cells and kinetically selected cells differ while inactive; demand partitions use the latter.
The finite twenty-second early/late protocol is an early-growth-history counterfactual under
`post-phase10-basal-width-history-v1`, not an exact-time environment event, seed-only perturbation,
measured timescale or physical SDAK claim. All earlier opt-in, timeline and export exclusions
remain in force except this named temporal extension of local width selection.

Decision 0060 adds one export exception through the separate `discovery-resume-v1` format;
ordinary checkpoint APIs and their refusals remain unchanged. It admits the four facet arms,
full-width selection and the early/late width family above only at completed cycle boundaries
under aggregate-v6, monopole matching and hexPrism float64 CPU execution. Exact experiment
identity, width threshold and cutoff travel with the complete solver and observation state.
Restore rebuilds geometry-only caches and reevaluates cutoff eligibility before the next
relaxation, retaining the existing coupled-update timing without resetting fields, physical
time, monopole lag or ledgers. Experimental modes still reject environment events. The format
also admits ordinary M1/no-dip rows with the registered single abrupt event under decision 0011;
it does not admit either geometric-closure opt-in or their combined experiment.

Decision 0056 separately permits `experimentalHoleFilling: "enabled" | "disabled"` for
constant-environment aggregate-v6 with ordinary M1/no-dip preparations. Absent or enabled retains
the geometric completion loop in component 4; disabled skips only that loop after kinetic fill.
Rough-site kinetics, kinetic saturation/attachment, the Robin/fill pair, monopole lag and timestep
are unchanged. The original separate comparisons do not combine this opt-in with experimental
dip selection. Decision 0057 permits only the separately identified `prism-only` plus `disabled`
combination, with M1 base metadata, under `post-phase10-prism-holefill-interaction-v1`.
It reuses both existing numerical paths unchanged; other simultaneous selections remain unsupported.
The opt-in rejects
timeline events and ordinary resume export; dedicated identified events/results carry its meaning.
Disabling is a closure counterfactual that can leave artificial sealed vacancies, not a claim to
improve the physical model. The ordinary rule remains retained as specified below.

## 4. The seam — continuous velocity → discrete lattice ⚠ THE REAL WORK

**This is the substance of Phase 2b, not an implementation detail of it.** G-G's attachment is a
**binary cell flip**. Libbrecht's `v_n` is a **continuous surface velocity**. Converting one into
the other is the actual engineering problem, and it is where physical units enter the model.

### 4.1 Units enter — and this is a gift

The model acquires real dimensions:

| Quantity | Units | Source |
|---|---|---|
| `Δx` — lattice spacing | microns | chosen; sets resolution vs. domain size |
| `Δt` — growth timestep | seconds | **derived**, see 4.3 |
| `D(T, P)` — vapor diffusivity in air | m²/s | [libbrecht-parameters.md](libbrecht-parameters.md) |
| `v_kin(T)` | m/s | same |

The charter previously waved at "run many diffusion iterations per growth step." Units instead
make the **interface timestep** a derived quantity through the fill-CFL (under the event stepping
of decision 0065, through the next cell completion or an earlier cutoff); the number of elliptic
relaxation sweeps is a convergence output, never a physical-time derivation (§4.3).

### 4.2 Velocity → attachment: the conversion

A surface advancing at `v_n` for time `Δt` moves forward `v_n · Δt`. A lattice cell of size `Δx`
is filled when that accumulated advance reaches `Δx`. So accumulate a **filled fraction** on each
boundary cell and attach when it saturates:

```text
f(x) += alphaHK · v_kin · sigma_b · Δt / (H_b · Δx)    # per growth step
attach when f(x) ≥ 1
```

*(Forward formula corrected by decision 0009 after the v3 source audit. The selected surface
policy supplies the aggregate boundary value and geometry; aggregate v4, v5, and v6 use the
cited `G_b = H_b = 1` on `[01]` and `[20]` and a labeled P4 unit extension elsewhere.
Decision 0006's per-contact expression remains the executed `legacy-v3` formula. §4.4
components 3–4 are governing; this section is the pedagogical intro.)*

*(Qualified by decision 0064, 2026-11-30. The source states those unit factors for a grid whose
spacing is its prism-terrace spacing. This lattice's `Δx` is the nearest-neighbour distance, so
its prism rows are `(sqrt(3)/2)·Δx` apart and the unit factors give a flat prism facet 0.866 of
`alphaHK·v_kin·sigma_b`. Aggregate v4, v5, and v6 keep them as executed. The opt-in policy
`balance-hv-facet-v7` uses `H_b = 1/A_b` with `A_b = 2/sqrt(3)` on `[20]` and 1 elsewhere, and a
boundary value taken from the pixel's own balance; §4.4 component 3 is governing.)*

**Where `f` lives — SETTLED 2026-07-15 by §4.4 below** (the surface-operator specification that
this paragraph used to demand; charter v1.3 explicitly delegated the decision to that spec, so
no ADR is required). The answer: a **separate dimensionless field**, not `b` — §4.4 component 4
carries the rationale. The analysis that forced the question stands and is kept for the record:
`b` is a **mass ledger** with its own per-tick dynamics (step (ii) freezing deposits into it,
step (iv) melting drains it), while `f` is a **dimensionless fraction**. Read together
literally, "attach at `b ≥ 1`" stops being an implementation of `v_n`, and adding `v_n·Δt/Δx`
to a mass ledger injects mass from nowhere. The physical surface condition is a **Robin
boundary condition**: the monograph derives the vapor flux balance and `v_n = alphaHK · v_kin ·
sigma_surf` *together* (printed p. 93 / pdf p. 94, Eqs. 3.5–3.10). Keeping G–G's `κ` freezing
transfer running alongside a separate `v_n` accumulator can double-count vapor uptake or
disconnect the two sides. The continuous equations are one coupled system; in the discrete
operator the claims are deliberately separated (decisions 0006 and 0009): **exact bookkeeping** is
`placed fill + saturationClippedFill = computed geometry-adjusted per-boundary-pixel Hertz–Knudsen kinetic demand`, where
the clipping term is unapplied numerical excess, while numerical surface exchange versus that
demand form is a measured discretization diagnostic, never asserted equal *(under `legacy-v3` and
aggregate v4/v5/v6; under `balance-hv-facet-v7` each boundary pixel's per-sweep exchange equals its
kinetic demand by construction, which is a property of the field solve and still not a
vapor-loss = ice-gain claim — decision 0064)*.
Decision 0005 D2 required the spec to define, as one coupled whole:

1. the `d` → dimensionless-σ normalization, and where `sigma_surf` is sampled (before or after
   which substep);
2. facet classification / local normal estimation (what `(n_T, n_Z)` is trusted for, and where
   it is not enough);
3. vapor flux into the surface cell and ice-volume gain, coupled (the Robin discipline above);
4. the fill state — the deterministic accumulator survives — and where it is stored (`b` under a
   defined normalization, or a separate dimensionless field), including what the answer does to
   the interface shape (a per-cell accumulator is state);
5. the explicit **kept / replaced / disabled** disposition of `κ`, `μ`, melting, and
   hole-filling under `LibbrechtKinetics`, each with a reason — gg-machinery §4's "(ii)/(iv)
   identical under both rules" is exact for `GGThreshold` and is *not assumed* here;
6. the interface: a **surface-operator interface**, wider than a per-cell `shouldAttach` — plus
   the exact kinetic-demand bookkeeping claim, solve-quality claim, and tests that assert them.

**This question is settled — charter §3.2 Phase 2b (v1.2) specifies (a) as the reference
implementation.** Both options stay recorded so the rationale survives the decision:

- **(a) Deterministic accumulation** — as above. **The reference implementation.** Determinism
  is a hard requirement (charter §3.1: deterministic seeds throughout; Phase 5's GPU-vs-oracle
  comparison is meaningless without it). Branches exist deterministically in G-G's published
  3D results; the optional labeled noise dial supplies natural asymmetry when requested. It slows
  G-G diffusion under `GGThreshold` and `alphaHK` under `LibbrechtKinetics`, never attachment by
  stochastic rounding.
- **(b) Stochastic attachment** — attach with probability `p = v_n·Δt/Δx`. **Rejected.** Tempting
  because it supplies noise for free, but it entangles the symmetry-breaking source with the
  attachment rule, meaning you can no longer turn noise off to run the symmetry gate. It also
  makes the oracle-vs-GPU comparison a statistical exercise rather than a tolerance check.

Departing from (a) now contradicts the charter: that takes an ADR (Rule 5), not a code comment.

### 4.3 Quasi-static numerics and the two timescales — REWRITTEN v1.3 (decision 0005 D3)

This section previously assigned a physical time increment to each Jacobi sweep and derived an
iteration count from it. That mixed two different models — **transient diffusion** (stability
timesteps, physical substeps) and **quasi-static diffusion** (an elliptic solve to a residual
tolerance) — and produced a wrong test: relaxation counts scale like `(L/Δx)²`, so *thousands of
Jacobi iterations per growth step are entirely expected* and prove nothing about units.
**Retracted.**

The formulation, per rule:

- **`GGThreshold`:** diffusion is G–G's single masked-average pass per tick, exactly as
  published. That *is* their dynamics — machinery fidelity, no physical-time claim attached.
- **`LibbrechtKinetics`:** the field is quasi-static. For either maintained Dirichlet-shell
  condition—fixed-σ or monopole-matched—
  between growth steps iterate the smoother
  (Jacobi is the baseline; accelerated elliptic solvers are permitted later) *(decision 0065,
  item 2: **Accelerated relaxation** wraps the existing sweep, restarts its history in each
  relaxation, keeps every sweep's drift check, and decides convergence on a final plain sweep
  under the unchanged dual criterion; that sweep caches the `(alphaHK, sigma_b)` pair.)* until a stated
  **residual norm** (e.g. relative max-residual of the discrete Laplacian with the surface
  condition applied) falls below a stated **tolerance** AND the **policy-versioned divergence identity** of the
  solve is under its own stated tolerance — convergence is DUAL *(decision 0006, synced here
  round-5: this bullet previously stated the residual alone, which was measured passing
  fields whose shell-vs-sink imbalance grew with domain size)* — with convergence tests in
  the suite. Under aggregate v5/v6, the identity is
  `abs(shellInjection + smootherDrift - surfaceExchange) / max(abs(surfaceExchange), 1e-300)`;
  the drift is independently metered before boundary replacement and clamp, and is zero in exact
  arithmetic (decision 0013). Legacy-v3 and aggregate-v4 retain their executed two-term identity;
  `balance-hv-facet-v7` uses the v5/v6 form and its drift bound (decision 0064).
  The reflecting mode is diagnostic-only: it has no far-field injection and therefore
  makes no divergence-identity claim; there convergence is residual-only. The iteration count is
  an *output*, not a target.

Physical time enters only through the interface update, with its own bounds:

- **fill-CFL:** the per-cell kinetic fill increment
  `alphaHK·v_kin·sigma_b·Δt/(H_b·Δx)` under the recorded forward surface policy, bounded
  below 1 *(aggregate boundary-pixel geometry, decision 0009; the per-contact v3 form is
  historical)* — and small enough
  that per-step shape change is sub-cell. This, not the diffusion sweep count, is where `Δt`
  lives. *(Under the event stepping of decision 0065, `Δt` is set by the next cell completion or
  an earlier cutoff of decision 0059, and clipping is rounding only.)*
- **Quasi-static validity check** (kept from the old text — it was the one right part): the
  field must relax much faster than the surface moves. Relaxation `~L²/D` against growth `~L/v_n`
  gives the Péclet-like condition `v_n·L/D ≪ 1`. Evaluate it with the extracted `v_kin`, the
  provenance-recorded `alphaHK` ranges, and `D(T, P)` across the target regimes; where it fails, the
  quasi-static model is invalid *there*, and that is a finding to report, not a nuisance to tune
  away. Record the arithmetic in the Phase 2b plan so a later model can check it rather than
  trust it.

## 4.4 The surface-operator specification (decision 0005 D2 — Phase 2b opening deliverable)

**Written 2026-07-15. Type: specification; Evidence: unvalidated** (§1.5 v1.3 taxonomy — this
section is a design with cited physics, not a validated model; every claim below is falsifiable
by the tests it names). Sources: monograph printed pp. 92–93 / pdf 93–94 (Eqs. 3.5–3.10, the
flux balance and mixed boundary condition), monograph Table 2.1 (printed p. 57 / pdf 58),
arXiv:1910.09067 Eqs. 1–4. Parameters: [libbrecht-parameters.md](libbrecht-parameters.md).

**The operator in one paragraph** *(forward policy synced 2026-07-16 to decision 0009 and
extended without changing its surface physics by decision 0023; the per-contact protocol-v3
operator remains documented below as immutable history)*. Under `LibbrechtKinetics` with a
maintained Dirichlet shell—fixed-σ or monopole-matched—one physics growth step is:
(1) apply the certified
reflecting smoother and replace each boundary-pixel value with the self-consistent aggregate
condition `sigma_b = sigma_opp/(1 + alphaHK·G_b·Δx/X_0)`, iterating until BOTH the field
residual and the divergence identity are under their stated tolerances, then clamp the far shell
to its named policy target: flat `sigma_infinity` under fixed-σ or the registered per-pixel,
lagged monopole target under monopole-matched (under the event stepping of decision 0065,
far-field updates refresh the target until it is self-consistent; item 3 (b)); (2) classify
the boundary pixel from raw
`(n_T,n_Z)` under the checkpointed surface policy—`[01]` basal, `[20]` prism, `[10]` inhibited
in aggregate v4/v5/v6; (3) use the same
converged `(alphaHK,sigma_b)` pair to advance the
pixel's fill by `alphaHK·v_kin·sigma_b·Δt/(H_b·Δx)`, with the source's `G_b = H_b = 1` on
both primary facets and a labeled P4 unit extension elsewhere; (4) attach cells reaching
`f ≥ 1` simultaneously from start-of-step state and record any saturation-clipped excess;
(5) settle the ledger—`placed fill + recorded clipping` equals the computed
geometry-adjusted per-boundary-pixel Hertz–Knudsen demand exactly. Clipping is unapplied
numerical excess and shell-clamp totals are numerical diagnostics, never physical uptake or a
mass claim. This replaces G–G steps (i)–(iv) **as one coupled whole** under
`LibbrechtKinetics`; under `GGThreshold` the four published steps run exactly as in Phase 2a,
bit-identical, behind the same interface. Reflecting LK is a residual-only diagnostic and omits
the divergence identity from step (1).

**A fifth policy, chosen explicitly (decision 0064, 2026-11-30).** Under `balance-hv-facet-v7`
steps (1) and (3) use the boundary-pixel balance scheme of component 3: the boundary value is the
pixel's own smoother candidate less its kinetic sink over the facet area `A_b`,
`sigma_b = sigma_cand/(1 + (3/14)·A_b·alphaHK·Δx/X_0)`, and fill advances by
`A_b·alphaHK·v_kin·sigma_b·Δt/Δx`. Steps (2), (4) and (5), the smoother, both convergence
criteria, the shell targets and the order smoother, boundary update, clamp are those of
`aggregate-hv-g1h1-v6`. The aggregate policies are unchanged, the runner's default and every
registered protocol stay where they are, and a result under one policy is never compared with a
result under another silently. Its first use is its unit tests and the closed-form known-answer
rows of the program plan's WP1b; it carries no validation label.

Phase 6 registers `aggregate-hv-g1h1-v6` with the monopole-matched shell. Fixed-σ remains a
supported, nameable maintained-shell condition and retains the evidence that used it; results from
the two shell conditions are never pooled silently.

### Component 1 — `d` → σ normalization, and where `sigma_surf` is sampled

Under `LibbrechtKinetics` the per-cell vapor field **is the dimensionless supersaturation**:
`d(x) ≡ sigma(x) = (c(x) − c_sat(T)) / c_sat(T)` (the paper's definition, arXiv:1910.09067
p. 3). No separate normalization step exists because the field is stored normalized.
Consequences, each deliberate:

- **The G–G smoother is reused unchanged.** The diffusion stencil is linear, and σ is an
  affine transform of number density `c`; a masked average of an affine transform equals the
  affine transform of the masked average. The machinery certified in Phase 2a is exactly the
  relaxation kernel (component 3 modifies only the *surface* substitution).
- **Initialization:** `sigma = sigma_infinity` uniformly. A fixed-σ Dirichlet shell continues to
  hold `sigma_infinity`; a monopole-matched shell begins there because its lagged volume rate is
  exactly zero before the first interface update, then holds the registered per-pixel monopole
  target on later solves (charter §2.4 and decision 0024) (under the event stepping of
  decision 0065, far-field updates refresh the target until it is self-consistent; item 3 (b)).
  Both are *maintained* far fields. The
  runtime requires a finite positive `sigma_infinity`. Table 2.1's
  supersaturation relative to liquid water is a useful source-side plausibility reference,
  **not a normative runtime ceiling in v1**: the available fit-difference expression becomes
  negative near −1 °C and no cited continuous ceiling interpolation has been adopted
  (`docs/libbrecht-parameters.md`, “Known source inconsistency”). The registered −5/−15 °C
  runs remain in the positive, source-tabulated regime; no code or evidence reader may claim
  it enforced `sigma_water(T)` until a cited interpolation/domain decision is added.
- **Sampling point (forward policy, decision 0009):** `sigma_surf` is the aggregate boundary
  value `sigma_b` solved self-consistently from the mean of opposing vapor pixels
  (`sigma_opp`, component 3). The same cached `(alphaHK,sigma_b)` pair defines the boundary
  condition and `v_n`; signed relaxation exchange remains a separate diagnostic. The
  legacy-v3 inward ghost called `sigma_face` is not reused or
  silently renamed. Read after relaxation, before the interface update. There is no "before
  or after step (ii)" ambiguity because no G–G freezing step exists under this rule
  (component 5). Under `balance-hv-facet-v7` (decision 0064) `sigma_surf` is the boundary value
  `sigma_b` solved from the pixel's own smoother candidate, with no opposing-pixel mean; the
  same cached `(alphaHK,sigma_b)` pair again defines the boundary condition and `v_n`.
- **Reflecting far field is diagnostic-only under this rule.** A quasi-static solve with
  reflecting outer walls and an absorbing crystal has only the fully-depleted steady state
  (`sigma → 0` everywhere): no physical growth claim can be made from it. It remains available
  for machinery tests (symmetry of the operator, determinism), never for physics. This is not
  a change to Phase 2a, whose G–G dynamics with reflecting walls is the published model.

### Component 2 — facet classification from `(n_T, n_Z)`

Nucleation-limited kinetics (`alphaHK = A·exp(−sigma_0/sigma_surf)`) applies to **perfect
facets**; step and kink sites incorporate admolecules essentially barrier-free (the paper's
molecularly-rough limit, `alphaHK ≈ 1`, arXiv:1910.09067 pp. 3–4). The boundary configuration
was mapped as follows in protocol v3 — the classifier was a policy table, not an `if`-chain
accident:

| `(n_T, n_Z)` | v3 reading | v3 `alphaHK` |
|---|---|---|
| `(0, n_Z ≥ 1)` | flat basal face — *(amended at implementation, 2026-07-15: originally `(0,1)` only, which left `(0,2)` — a cell between two perfect basal faces, still nucleation-limited — with no row)* | `alphaHKBasal(T, sigma_surf)` |
| `(1,0)` | flat prism face *(v3 interpretation; rejected for forward use below)* | `alphaHKPrism(T, sigma_surf)` |
| all others (`n_T ≥ 2`, or `n_T ≥ 1` and `n_Z ≥ 1`) | step/kink/concave site *(v3 interpretation; rejected for `[20]` below)* | `1` (rough) |
| raw `n_T ≥ 4` and `n_Z ≥ 1` | interior void | attach immediately (kept, see component 5) |

**Post-v3 source-audit finding (2026-07-16): this table is rejected for forward use, but remains
the exact v3 contract.** In monograph arXiv:1910.06389v2's `[HV]` notation, `H` is the in-plane
attached count and `V` the vertical count (Figure 5.26). It identifies `[01]` as basal (printed
p. 205) and `[20]` as prism; it then suggests `alphaHK = 0` for isolated `[10]` tips and
`alphaHK = 1` for `[30]`, `[40]`, `[21]`, etc. kink-dominated sites (printed p. 206).
The later `G_b`/`H_b` prose prints “`[10]` (basal facet)” (printed pp. 208–209), but that token
conflicts with Figure 5.26, the explicit `[01]`/`[20]` classification, the isolated-tip paragraph,
and the source's later return to “`[01]` and `[20]` facet surfaces” (printed p. 209). Decision
0009 explicitly treats those two tokens as `[01]` typos; this paragraph records the audit path.

The same source also sets the facet geometry factors `G_b = 1` for `[20]` in the Eq. 5.34
boundary condition and `H_b = 1` for `[20]` in the Eq. 5.36 fill update (printed pp. 208–209).
V3's per-attached-face formula instead gives `[20]` aggregate fill factor
`(2/3)·2 = 4/3`; its Robin stencil likewise represents the two contacts separately. The source
uses a different boundary-pixel/normal discretization, so the source observation alone did not
authorize a silent formula swap. Decision 0009 resolved the conflict at the governing level:
forward v4 adopts the aggregate `G_b=H_b=1` boundary-pixel rule and amends the charter, while
the classifier-only/per-contact alternative is rejected for Phase 2b-closing use.

The mismatch is load-bearing. An ad hoc canonical-seed audit (probe not retained) counted 38
`[01]`, 12 `[20]`, and 6 `[10]` boundary cells. V3 therefore assigned
temperature-independent `alphaHK = 1` to all 12 straight prism-facet cells from step zero, while
`alphaHKPrism` controlled only the six `[10]` sites. Among final unattached boundary cells in the
−15 °C checkpoint, maximum partial fill by those classes was 1.079e-4 (`[01]`), 0.0716
(`[20]`), and 5.90e-11 (`[10]`);
the maximum at `[30]` was 0.645. This diagnostic supports rough-path domination, while the
gate result itself establishes only identical final attached morphology for the pinned v3 run.

**The grid those unit factors assume (decision 0064, 2026-11-30).** The monograph defines its
`Δx` as the spacing between prism-facet terraces and usually sets the basal terrace spacing equal
to it (printed pp. 204–205, text and the Figure 5.27 caption). It gives that definition as the
reason `G_b = 1` holds on both primary facets (printed p. 208) and says `H_b = 1` describes
facet growth accurately partly because of it (printed p. 209). This lattice has unit
nearest-neighbour distance and unit layer height, the convention of the same author's 2008
paper, whose prism class carries `(sqrt(3)/2)·alphaHKPrism` so that the facet grows at
`alphaHKPrism·v_kin·sigma` ([record, section 4a](../research/0807.2616v1.md)). Prism rows here are
`(sqrt(3)/2)·Δx` apart. Used with this `Δx`, the unit factors solve a flat `[20]` facet's surface
condition over `2/sqrt(3)` of the right length and credit each filled row as a full cell of
advance: the facet moves at 0.866 of `alphaHK·v_kin·sigma_b` and its field removes 4/3 of what
is credited. On a flat `[01]` facet they are exact. Two caveats stand: the monograph's own
diffusion stencil is isotropic only when layer spacing equals nearest-neighbour distance, so its
grid is not uniquely defined by its text; and the print edition and the 2013 journal paper were
not read. Aggregate v4/v5/v6 keep the unit factors as executed and every result under them
stays what it is. The opt-in `balance-hv-facet-v7` policy takes its values from this lattice's
geometry (component 3).

**Aggregate surface policy adopted 2026-07-16 by decision 0009.** Aggregate v4, v5, and v6 validate raw
integer `n_T in [0,6]`, `n_Z in [0,2]`, rejects non-boundary `[00]`, and applies this exhaustive
nearest-neighbor closure:

| Configuration | Kinetic class | Provenance |
|---|---|---|
| `[01]` | basal | source-explicit broad-facet family |
| `[02]` | basal | P4 extension of the basal family |
| `[10]` | inhibited (`alphaHK = 0`) | source-suggested isolated-tip simplification |
| `[20]` | prism | source-explicit broad-facet family |
| `[21]`, `[30]`, `[40]` | rough (`alphaHK = 1`) | source-explicit kink-dominated examples |
| every other valid nonzero `[HV]` | rough (`alphaHK = 1`) | P4 nearest-neighbor closure |

The hole-fill predicate `n_T >= 4 && n_Z >= 1` remains a separate geometric attachment mode.
It does not alter the kinetic class or enter the fill-CFL. This policy is source-constrained,
not source-faithful: raw counts do not implement the source's nonlocal signed-terrace
classification. `balance-hv-facet-v7` uses this table and this predicate unchanged (decision
0064); it differs in the boundary value and the fill geometry only (component 3).

Checkpoint provenance covers the coupled policy, not only this table. Version-1 LK headers
must omit the field and decode as implicit `legacy-v3`; version 2 requires a recognized
`surfacePolicy` and remains the current final-state format. Existing solver writes are still v2,
and v1/v2 are not resumable. Proposed decision 0039 defines a candidate separate v3 resume-only
format at completed, constant-environment interface-cycle boundaries. Its corrected core design has
a clean non-author review and an implemented core codec/restore path, but the decision remains
proposed and its WP3-dependent production runner remains unauthorized. Decision 0060 authorizes
a distinct discovery-only resume format without widening that v3 contract or making final
snapshots resumable. Its production eligibility requires the active discovery plan's executed
continuation and interruption checks. The v4 surface-policy pre-registration was committed
before each historical two-temperature morphology probe. A version-2 final snapshot may name
`balance-hv-facet-v7`; the v3 resume format and the discovery resume format are bound to
`aggregate-hv-g1h1-v6` and refuse it, as do the experimental options of decisions 0055 to 0059,
and timeline events are refused under it until separately decided (decision 0064).

Discovery resume preserves field bits, historical boundary and attachment ordering, monopole
volume-rate lag, physical time, kinetic and geometric ledgers, counters, controls and observable
reports. Ordinary history rows additionally retain the accepted-event count, closed prior-
temperature vapor-unit total, current temperature-segment fill origin, schedule, complete cursor
and transition log. A checkpoint immediately after a valid environment event can have positive
tick with no last relaxation report and zero last velocity/monopole lag; the new format must
preserve that reachable state rather than impose v3's constant-environment report invariant.
The active shell remains transformed until the next ordinary reclamp, and transformed negative
supersaturation is retained. Checkpoints are taken only after a complete interface update and
any event at that boundary; an interrupted relaxation resumes from the preceding committed
boundary. No cached relaxed Robin/fill pair is reused across that restart.

Decision 0009 also resolves the adjacent geometry conflict by replacing the forward
per-contact rule with the source's aggregate `G_b = H_b = 1` primary-facet convention
(component 3). At `sigma_opp = 0.002`, the independently recomputed necessary broad-facet
demand ratios are 4.866678 prism/basal at −5 °C and 54.587910 basal/prism at −15 °C. These
are necessary coefficient-ordering checks, not habit margins; rough sites remain outside them.

The original third row was the v3 **mixed-configuration interpolation policy**: it assumed that
every site with more than one attached neighbor sat at a terrace step or concave corner where no
2D nucleation barrier exists. The source audit disproved that assumption for `[20]`. A fuller
facet-vicinal model would use the monograph's signed terrace distances to distinguish upper
terraces from nearby kink sites, but that larger nonlocal model is not automatically required
for the nearest-neighbor aggregate policy. The width-dependent M2 closure remains absent; M1's
everywhere-narrow parameter approximation may be enabled only by a frozen protocol, never as a
post-result rescue knob.

### Component 3 — vapor flux and ice gain, coupled (the Robin condition)

Continuous statement (monograph Eqs. 3.7–3.10): diffusive resupply equals kinetic uptake,
`X_0 · (∂σ/∂n)_surf = alphaHK · sigma_surf`, where `X_0(T, P) = (c_sat/c_ice) · D / v_kin` is
the kinetic length (Table 2.1: `X_0 ≈ 0.145 µm` in air at −15 °C; associating that approximate
air row with exactly 101325 Pa is this project's P2 exact-one-atmosphere closure). Growth then follows
`v_n = alphaHK · v_kin · sigma_surf` — the same equation system, never two mechanisms.

**Aggregate discrete scheme (v4/v5/v6, decisions 0009, 0013, and 0023).** For each attached-neighbor
direction `d` of boundary pixel `x`, the cell at `x-d` is nominated as an opposing pixel.
Eq. 5.35's mask retains unique active unattached vapor pixels; `sigma_opp` is their arithmetic
mean, or zero when the mask is empty. A primary `[01]` or `[20]` pixel has exactly `H+V`
opposing vapor pixels, as the source states. The partial/empty-mask rule is a P4 closure for
concave lattice configurations. V4/v5 add the operands in historical gather order; v6 sorts the
same operands by value before addition so the reduction is D6h-equivariant. Their mathematical
mean and surface physics are otherwise unchanged, and the historical policies remain bit-frozen.

The boundary value is the residual-verified nonlinear solution

```text
sigma_b = sigma_opp / (1 + alphaHK(sigma_b) · G_b · Δx/X_0)
```

with `G_b = 1` for `[01]` and `[20]` from monograph Eq. 5.34 and `G_b = 1` elsewhere under
the monograph's explicitly tentative simple geometry (printed p. 209), provenance P4. One
relaxation sweep applies the certified Phase 2a reflecting smoother, replaces boundary pixels
by this aggregate value, then clamps the maintained Dirichlet shell to its fixed-σ or
monopole-matched target. The replacement delta at one pixel may
have either sign: low tangential neighbors can make the reflecting candidate smaller than
`sigma_b`. Because σ is a potential, that signed local delta is relaxation redistribution, not
physical uptake, and is never clamped or deposited. The globally summed
`surfaceExchangeDiagnostic` is the net numerical boundary exchange; the convergence identity
for aggregate v5/v6 compares that signed total with far-shell injection plus the independently
metered signed float64 reflecting-smoother drift. Exact arithmetic makes the drift zero; it is a
numerical diagnostic, not uptake, and may not be inferred from the other terms (decision 0013).
Executed aggregate v4 compares the two original terms. The gate requires source and exchange
positive on its positive-demand runs. The nonnegative physical kinetic demand remains the
separate `alphaHK·v_kin·sigma_b/(H_b·Δx)` ledger quantity; no equality with the relaxation
diagnostic is promised. An unequal-neighbor negative control pins this distinction. The last
accepted sweep caches the identical `(alphaHK,sigma_b)` pair for the interface update.

At `alphaHK = 0`, the aggregate condition becomes `sigma_b = sigma_opp`: no kinetic sink or
growth. This includes nonpositive `sigma_opp` produced by decision 0011's density-conserving
temperature transform. The signed supersaturation potential is preserved, never clamped to
zero; the no-sublimation production law instead sets `alphaHK = 0`, so kinetic demand remains
zero. It does not claim that one transient v4 sweep on a nonuniform field is bitwise identical
to GG's reflecting pass. The permanent `GGThreshold` control remains bit-identical; the v4
limit is tested directly against the aggregate equation and a uniform zero-sink fixed point.

**Zero-crossing completion, an explicit option on v6 (decision 0065).**
`boundaryZeroCrossing: "complete"` (default `"throw"`) under `aggregate-hv-g1h1-v6` only, the width
options allowed; v7 refuses it until a run needs it. Where the boundary solve would throw with its
accepted iterate exactly 0 and a positive input, it tests the candidate `Number.MIN_VALUE` with the
unchanged residual check; if that passes it returns the coefficient there and the map's value (the
existing convention) and counts the event per relaxation, otherwise it throws as today. At the
diagnosed maps that gives coefficient 1 and `sigma_b = 0`, the correctly rounded root: for inputs
from 2 ULP up to the largest integer not above `(1 + dx/X_0)/2` the real root lies in (0,
`Number.MIN_VALUE`/2]. A coefficient that depends only on the value passes the check here, because
the iterate before an accepted 0 was `Number.MIN_VALUE` (for `dx/X_0` below 1e13); only a test
coefficient that changes between calls reaches the throw. Where the solve succeeds today nothing
changes, so completed trajectories reproduce bit for bit.

**Boundary-pixel balance scheme (`balance-hv-facet-v7`, decision 0064; opt-in, first used for
numerics verification).** The aggregate scheme above sets a boundary pixel from its
neighbours' values and credits growth once, so the vapor its field removes and the kinetic demand
it credits are two numbers: on the 34 known-answer rows of
[`evidence/phase10-known-answer-v1`](../evidence/phase10-known-answer-v1/README.md) growth is
0.597 to 0.788 of transport under v6. This scheme keeps the classification table, the kinetics,
the noise coupling, the fill field, clipping, hole filling, both convergence criteria with the
v5/v6 identity and drift bound, the far-field conditions and the sweep order, and replaces the
boundary value and the fill geometry. One relaxation sweep applies the certified Phase 2a
reflecting smoother to every active vapor cell, boundary pixels included, which gives each
boundary pixel a candidate value `sigma_cand`; then each boundary pixel takes, from its own
candidate and from no other cell, the residual-verified solution of

```text
sigma_b = sigma_cand / (1 + (3/14) · A_b · alphaHK(class, sigma_b) · Δx/X_0)
```

with the damped fixed point, tolerances and failure behaviour of the aggregate solve (the
zero-crossing completion of decision 0065 is v6 only); then the
maintained shell is clamped. A candidate at or below zero gets `alphaHK = 0` and is kept as it
is, never clamped. `A_b` is the facet area the pixel stands for, in units of the basal face:

| Configuration | `A_b` | Provenance |
|---|---|---|
| `[01]` | `1` | derived from this lattice: one basal face per pixel of a flat basal facet |
| `[20]` | `2/sqrt(3)` | derived from this lattice: `Δx` of row length times `Δx` of height per pixel of a flat prism facet |
| every other valid `[HV]`, `[02]` included | `1` | P4 choice, of the kind the unit extension is under v4/v5/v6 |

`A_b` is read from the raw counts `(n_T, n_Z)`, not from the kinetic class: `[02]` is basal
kinetics with `A_b = 1`. A `[20]` pixel whose two attached neighbours are not adjacent (a slot or
a concave corner) cannot be told from a facet by its counts and takes the prism value; that is
part of the P4 choice. The update reads one cell, so it has no neighbourhood reduction and needs
no operand order to be D6h-equivariant.

*Where `3/14` comes from.* The cell is a hexagonal prism with across-flats and height `Δx`:
volume `(sqrt(3)/2)·Δx³`, basal face `(sqrt(3)/2)·Δx²`, prism face `Δx²/sqrt(3)`, all eight bonds
of length `Δx`. Diffusion over a pseudo-time `τ` moves a share `D·τ·a/(Δx·V)` of the difference
across a face of area `a` of a cell of volume `V`: `D·τ/Δx²` across a basal face and two thirds
of that across a prism face. The smoother's weights `3/14` (vertical bond) and `1/7` (in-plane
bond) are those two numbers for `D·τ/Δx² = 3/14`, which is also what makes it isotropic on this
lattice. The surface condition `X_0·(∂σ/∂n) = alphaHK·sigma_surf` removes
`alphaHK·(D/X_0)·sigma_b` per unit of facet area, so a pixel standing for a facet area of
`A_b·(sqrt(3)/2)·Δx²` loses `(3/14)·A_b·alphaHK·(Δx/X_0)·sigma_b` of its value in one sweep. The
sink is taken at the new value, which is the division above. At a converged relaxation the same
exchange recurs every sweep, so it is a steady rate and `τ` cancels; no per-sweep total is ever
summed over sweeps.

*What follows by construction.* For every boundary pixel in every sweep

```text
sigma_cand − sigma_b = (3/14) · (Δx/X_0) · A_b · alphaHK · sigma_b
```

so the vapor a pixel gives up is its kinetic demand in the same units, no pixel with a positive
candidate adds vapor, and a pixel with zero coefficient keeps its candidate. Summed over the
boundary, the last sweep's `surfaceExchangeDiagnostic` equals `(3/14)·(Δx/X_0)·Σ A_b·alphaHK·sigma_b`
to rounding, and `minLocalSurfaceExchangeDiagnostic` is not negative when every boundary
candidate is positive. This is algebra on one update. It is not the equality decision 0006
rejected, where the sink was spread over two passes of a split stencil and could only be
measured against the demand. Steady planar profiles follow from the stencil: on a flat `[01]`
facet `sigma_b = sigma_next/(1 + alphaHK·Δx/X_0)`, which is Eq. 5.34 with `G_b = 1`, and on a
flat `[20]` facet `sigma_b = sigma_next/(1 + alphaHK·(sqrt(3)/2)·Δx/X_0)`, which is Eq. 5.34
with the row spacing; `sigma_next` is the next layer or row out.

*What is still not claimed.* The convergence identity keeps its v5/v6 form, and what it then
states is narrow: at an accepted relaxation the far shell supplies the summed kinetic demand to
within the divergence tolerance. No vapor-loss = ice-gain claim is made. Clipping still leaves
demand unapplied, hole filling still adds ice the field never supplied, and relaxation sweeps
still have no duration (component 4). The scheme is a numerical closure checked against
closed-form transport; it is not a new attachment law and not validation. Resume formats, the
experimental options of decisions 0055 to 0059 and timeline events are refused under it, and
results are never compared across surface policies silently.

**Executed legacy-v3 discrete scheme (history, not forward use).** During v3 relaxation, a
boundary cell's stencil term pointing at an attached face was replaced not by the cell's own
value (G–G reflecting) but by a partial reflection:

```
sigma_face = sigma(x) · (1 − s_eff),   s_eff = s / (1 + s),   s = alphaHK(x) · Δx / X_0
```

Legacy limits anchored it: `alphaHK → 0` recovers G–G's reflecting substitution exactly (a non-growing
facet is a wall); `alphaHK·Δx/X_0 → ∞` gives a perfect absorber (`sigma_face → 0`, fully
diffusion-limited). `s_eff = s/(1+s)` keeps the substitution stable for any `s > 0` (`Δx` is
expected to be of order `X_0` or larger, so `s > 1` is the normal regime, not an edge case).

**Legacy-v3 audit correction, 2026-07-15 (round-2 review blocker 3, re-corrected round-3 blocker 1): one
`sigma_face` feeds both sides, growth is PER FACE with the hexagonal-prism geometry factors,
and the flux claims are scoped to what is actually exact.**

- **One `(alphaHK, sigma_face)` pair.** Solved self-consistently per boundary cell (damped
  fixed point of `sigma_face = sigma_cell/(1 + alphaHK(sigma_face)·Δx/X_0)`, deterministic,
  order-free, residual-verified); drives the Robin substitution *and* the interface update.
  With noise on, the per-cell `(1 − ξ)` factor multiplies `alphaHK` **in both places** for
  the same tick (round-3: noising growth but not the sink silently split the coupling).
- **Face geometry (round-3 blocker 1a).** The cell is a hexagonal prism with across-flats =
  height = `Δx`: volume `(√3/2)·Δx³`, basal face area `(√3/2)·Δx²`, prism face area
  `(1/√3)·Δx²`. A basal face advancing at `v_n` fills a cell in `Δx/v_n`; a prism face in
  `(3/2)·Δx/v_n`. Fill is therefore **summed per attached face**:
  `Δf = [(2/3)·n_T + n_Z] · alphaHK·v_kin·sigma_face·Δt/Δx`. The first implementation's
  uniform `v_n·Δt/Δx` overdrove lateral growth by 50% — directly biasing the habit gate.
- **What is exact, and what is first-order (round-3 blocker 1b/1c — the previous "one number
  by construction at any Δx/X_0" claim overstated):** the **ledger** records *exactly* the
  computed per-face Hertz–Knudsen kinetic demand as placed fill plus unapplied saturation
  excess (component 4) — that is bookkeeping and is tested non-tautologically. The **field
  sink** is a first-order-consistent discretization of the same Robin condition: its stencil
  substitutions act on the operator's own substep fields with the diffusion weights, so the
  per-face absorbed quantity is not algebraically identical to `alphaHK·sigma_face` at
  finite `Δx/X_0`. The sink-vs-kinetic-demand ratio is a **computed diagnostic** *(round-4
  review: the previous sentence here called it "reported" while nothing in the repo computed
  it)*: the committed test `solver-cpu/test/lk-solver.test.ts`
  ("sink-vs-kinetic-demand diagnostic") recomputes the converged-field per-sweep kinetic demand outside the solver and
  divides the last sweep's actual Robin absorption by it — **measured 0.98922–1.01290**
  over 80 growth steps at its pinned configuration (hexPrism 24×24×14, −5 °C,
  `sigma_infinity = 0.01`, Δx = 0.35 µm, `CAK_A1`, seed 1; command `npm test`), values
  pinned in the test. At the gate resolution (96³) the round-3 audit measured
  0.95879–1.01266 for the same effect — an audit probe, attributed as such, not reproduced
  by a committed run. A discretization diagnostic, never claimed as 1. **Scope (round-5
  review):** the ratio observes the SINK side against the shared per-face kinetic-demand form — it
  never reads the ledger or `advanceSurface`, so ledger defects (e.g. silent clipping) do
  not move it. Component 4's independent demand-bookkeeping test covers placed fill plus
  unapplied clipping. Together the tests separately check sink discretization and demand
  bookkeeping; they do **not** assert that field sink equals deposited growth.
  For the executed legacy-v3 fixed-σ Dirichlet runs, the solve-quality statement is the
  divergence identity, which is
  **now part of the convergence criterion itself** (round-3 blocker 3: iterate-change alone reported
  "converged" fields whose shell-vs-sink imbalance grew with domain size; a solve is
  converged only when the residual AND the divergence identity are under their stated
  tolerances).

Decision 0009 preserves this block because it specifies and diagnoses the executed negative
result. It rejected the block for forward use after the source audit showed two coupled faults:
`[10]` was not the broad prism configuration, and per-contact `[20]` gives a `4/3` fill factor
plus a planar fixed point different from Eq. 5.34. Forward tests and ledger language use
`sigma_b`, aggregate `G_b/H_b`, and per-boundary-pixel demand instead.

**No separate freezing transfer is authorized** — the selected surface-policy boundary condition is
the sole specified surface-exchange path, and enforcing tests must fail if G–G freezing is invoked
beside it. This prevents a second accepted uptake channel without claiming that an implementation
defect is structurally impossible (ADR 0005's disease).
The converged field determines Hertz–Knudsen kinetic demand; only the part placed into `f`
advances ice, while saturation excess remains recorded and unapplied (component 4). The
**solve-consistency test** is the policy-versioned divergence identity of the converged maintained
Dirichlet-shell solve. Under aggregate v5/v6, the final sweep's shell-clamp injection plus the
independently metered
signed float64 reflecting-smoother drift must equal that sweep's **signed net numerical
surface-boundary exchange** to a stated relative tolerance. Under exact arithmetic the drift is
zero, recovering the executed legacy-v3/aggregate-v4 two-term identity. Local replacement deltas
may have either sign and are not uptake. `balance-hv-facet-v7` uses the v5/v6 three-term form;
there a local delta is the pixel's kinetic sink for that sweep, is not negative for a positive
candidate, and is still never deposited (decision 0064).
The drift must separately satisfy decision 0014's absolute float64 bound
`1024 * activeCellCount * max(Number.EPSILON * maxAbsSweepInput, Number.MIN_VALUE)` for a
nonzero field; an exact zero field has a zero bound. The minimum-subnormal floor prevents the
relative product itself from underflowing while rounded stencil operations remain nonzero. The
historical positive, fixed-temperature, fixed-σ Phase 2b gate independently substitutes
`sigma_infinity` for `maxAbsSweepInput` under decision 0014's then-registered maximum-principle
argument. That shortcut does not transfer to R15's binary64 aggregate-v6/monopole path: proposed
decision 0039's candidate resume/evidence design would instead require the production verifier to
derive an independently propagated outward-rounded input envelope. A finite or identity-canceling
term outside the
applicable bound is a smoother failure, not convergence.
Comparing
that numerical exchange with reconstructed kinetic demand is a separate discretization diagnostic; it
is not the divergence identity. Under `legacy-v3` and aggregate v4/v5/v6 that comparison is a
measured ratio; under `balance-hv-facet-v7` it is the per-pixel identity of the balance scheme
above, still a statement about the field solve and separate from the divergence identity.
A maintained Dirichlet-shell solve that fails the identity is not
converged,
whatever its residual norm says. Reflecting diagnostic mode has no shell source and makes no
identity claim.

### Component 4 — the fill state `f`

**`f` is a separate dimensionless Float64 field.** It is NOT stored in `b`. Rationale:

- `b` is a mass ledger with G–G dynamics (freeze/melt); `f` is a geometric fraction with
  Libbrecht dynamics. One array with two meanings under two rules is the field-level version
  of the `alpha` conflation this repo bans (Rule 7's spirit: G–G's α vs Libbrecht's α).
- `b` stays exclusively `GGThreshold`'s, so the control-group rule remains bit-identical
  behind the shared interface — the 2b plan gate demands exactly that.
- The checkpoint format carries `f` as a per-field entry for `LibbrechtKinetics` runs through a
  separate rule-tagged LK header and field table (`a`, `f`, `sigma`). Version 1 is the executed
  implicit `legacy-v3` policy. Decision 0009 advances forward writes to version 2, which requires
  the coupled `surfacePolicy`; v1 remains decodable only without that field. The header records
  the actual far-field condition; reflecting LK checkpoints are valid diagnostic data but cannot
  support a physics or habit-gate claim, whose acceptance requires the registered maintained
  Dirichlet-shell condition. Phase 6 registers monopole-matched, not fixed-σ.

Charter note: v1.3 explicitly delegated this decision to this spec ("v1.2's 'reuses the
boundary-mass machinery' was one candidate answer, not a decision") — choosing the separate
field therefore contradicts nothing and needs no ADR. The quasi-liquid layer language of
charter §2.2 is represented explicitly as an omission: this rule has no simulated quasi-liquid
mass pool. Premelting enters only insofar as a cited `sigma_0(T)`/`A(T)` parameterization already
encodes it; the project has not established that those inputs quantitatively absorb every
premelting effect (§5).

Forward update rule, per growth step, simultaneous across the boundary (start-of-step
`(n_T,n_Z)` and field):
`Δf = min(alphaHK·v_kin·sigma_b·Δt/(H_b·Δx), 1 − f)`, with `H_b = 1` under
aggregate v4/v5/v6 (source-explicit on `[01]`/`[20]`, P4 elsewhere). The executed
legacy-v3 rule was
`min([(2/3)·n_T+n_Z]·alphaHK·v_kin·sigma_face·Δt/Δx, 1−f)` and is retained only for decoding
and reproducing its named policy. Under `balance-hv-facet-v7` (decision 0064) the rule is
`Δf = min(A_b·alphaHK·v_kin·sigma_b·Δt/Δx, 1 − f)`, that is `H_b = 1/A_b` with component 3's
`A_b`: a flat basal facet fills a cell in `Δx/v_n` and advances `Δx`, a flat prism facet fills
a row in `(sqrt(3)/2)·Δx/v_n` and advances `(sqrt(3)/2)·Δx`, so both move at
`v_n = alphaHK·v_kin·sigma_b`. The fill-CFL keeps its form on that increment under the default
stepping and the monopole shell keeps its input, the sum of the fill rates times the site volume.
The active rule is truncated at saturation so the ledger
never overdraws; the truncated excess is **recorded** in `saturationClippedFill`
(round-3 blocker 2), so the kinetic-demand bookkeeping identity below stays exact. The kinetic rate is clamped at 0
from below (no sublimation — gg-machinery §2's permanence rule
survives; a negative `sigma_surf` grows nothing rather than un-growing something). On attach:
`a = 1`, `f` frozen at 1 for bookkeeping, cell leaves the vapor domain (`sigma = 0`
internally, excluded from the solve), neighbors' configurations update next step.

**Ledger — REWRITTEN 2026-07-15 (round-2 maker review, blocker 5; the previous text defined
an identity that was not physically well-defined).** The defect: it treated relaxation-sweep
clamp totals as a physical "metered source," but **elliptic relaxation sweeps have no
physical duration** — the charter is explicit that physical time enters only through the
interface update — so integrating clamp operations over sweeps measures numerics, not vapor.
The corrected claims, each measurable:

- **The bookkeeping identity, exactly stated (re-corrected round-3, blocker 2; forward geometry
  amended by decision 0009):** computed kinetic demand over a v4 step is the
  geometry-adjusted per-boundary-pixel Hertz–Knudsen integral
  `Σ alphaHK·v_kin·sigma_b·Δt/(H_b·Δx)`, and the bookkeeping identity is
  **`placed fill ledger + saturation-clipped fill = that demand`, exact** — when a cell
  saturates (`f` hits 1 mid-increment) the excess demand is *recorded* in
  `saturationClippedFill`, never silently dropped (the round-3 audit measured a 35% silent
  deficit on an ordinary saturating step — a historical audit probe whose script/config was
  not retained; see ADR 0006's evidence-status note). The clipped term is unapplied numerical excess,
  not deposited fill, ice, or physical uptake. Clipping per cell per step is bounded by the
  fill-CFL (under event stepping, by rounding; decision 0065) and reported in the ledger; ice-cell
  units convert by `M_ice(T) = c_ice/c_sat(T)` (≈ 6.7×10⁵ at −15 °C).
  There is no second uptake channel. The **non-tautological test** recomputes the integral
  outside the solver—from the converged public field, public neighbor topology, core's
  `alphaHK`, and the recorded aggregate geometry—across many steps *including saturating ones*, and
  asserts it equals ledger-delta + clipped-delta.
  **Numerical limitation, stated rather than repaired silently:** v1 chooses
  `Δt = cfl/max(rate)`. If a cell reaches `f = 1` before that interval ends, its remaining
  demand is recorded but not deposited or replayed after the topology change; recording
  repairs auditability, not the first-order timestep error. The physically cleaner candidate
  is an event-limited step,
  `Δt = min(cfl/max(rate), min_{rate>0}[(1-f)/rate])`, followed by attachment and a fresh
  field relaxation before more physical time advances. That changes event timing,
  relaxation frequency, and potentially size-conditioned habit, so it is **not** silently
  substituted into registered protocol v4; adopting it requires a later amending ADR, a
  committed new protocol before its first run, and a full two-temperature rerun. Implementation must
  retain and snap all minimizing/tied event cells (rather than trust rounded
  `rate·[(1-f)/rate] ≥ 1-f`) and process an unattached `f = 1` cell as a zero-time topology
  event, including when its rate is zero. (Decision 0065 adopts the zero-time topology event and
  replaces the explicit snap with a margin of `4·Number.EPSILON` on the step; see the paragraph
  below.)

  **Event stepping, an explicit option (decision 0065).** The candidate above is adopted as an
  option without its `cfl/max(rate)` term, because relaxation never reads `f` and the far-field
  rule keeps the monopole shell self-consistent. Items 1, 3, 4 and 5 of the decision follow
  verbatim; their item and test numbers are the record's, and its tests (i) to (iv) are tests 13
  to 16 of component 6.

  > 1. **Two opt-in modes.** `steppingMode: "event"` (default `"fill-cfl"`) and
  >    `relaxationMode: "accelerated"` (default `"plain"`), names provisional, on the float64 CPU
  >    oracle under `aggregate-hv-g1h1-v6` and `balance-hv-facet-v7`, any far field, and under v6
  >    with the width options of decisions 0058 and 0059. Test hooks may be used with them only in
  >    unit tests under `solver-cpu/test/` and in decision 0063 item 4's harness for K5; (i) to
  >    (iii) use production kinetics. Refused: `legacy-v3`, v4, v5 and the options of decisions
  >    0055 to 0057; in the event mode, noise (keyed to the update counter) and timeline events (no
  >    roster needs them; `tick` triggers would change meaning); under v7, timeline events, which
  >    Phase 2b refuses there "until separately decided". Neither mode is a resume format or an
  >    option of decisions 0055 to 0059, which decision 0064 item 5 refuses under v7, so this
  >    record authorizes both there. Laws, rates, convergence tests and drift metering are
  >    unchanged.

  > 3. **The event update**, after an accepted relaxation, is one of:
  >    - (a) *Topology at zero time.* If the start-of-step state has an unattached boundary cell at
  >      `f = 1`, whatever its rate, or a cell the unchanged hole-fill rule fills, they attach
  >      together and no time advances; each hole-fill level is thus its own update.
  >    - (b) *Far field.* Under monopole-matched, if a shell target from this update's volume rate
  >      differs from the relaxation's by more than 1e-6 of `sigmaInfinity` (decision 0063's
  >      tolerance), no time advances, and the next relaxation uses that rate or, from the second
  >      such update at one topology, a secant step on it (that rate again if the secant
  >      denominator is zero or its result is not finite or is negative). Eight such updates
  >      without an attachment or time advance fail the run by name; the secant should settle in
  >      two or three. The shell is thus the self-consistent one the default approaches as fill-CFL
  >      shrinks; this amends decision 0024's lag in the event mode only.
  >    - (c) *Step:* the completion step
  >      `(1 + 4·Number.EPSILON)·min over rate > 0 of (1 − f)/rate`. If a decision 0059 cutoff lies
  >      ahead and time plus that step reaches it in binary64, fill uses the smaller of the step
  >      and the time to the cutoff, and time is set to the cutoff exactly. With no positive rate
  >      the step is the time to a cutoff ahead; with neither, the update stalls, as now. A
  >      completion step that is not finite (a lone subnormal rate can overflow it), or not above
  >      `2^53·Number.MIN_VALUE` (below it the quotient can be subnormal and the margin fail),
  >      fails the update by name before any fill is placed.
  >    - (d) *Completion.* Each boundary cell gains `raw = rate·step` and completes when
  >      `raw ≥ 1 − f` (placed `1 − f`, excess recorded as clipping) or when `f + raw` rounds to
  >      one (placed `raw`), decided from start-of-step state; completions attach together.
  >
  >    *Ties.* Three roundings move a minimizer's demand by at most 1.5 units of `Number.EPSILON`,
  >    so the factor completes every cell whose computed completion time is the minimum, clipping
  >    at most 5.5 units. Cells whose computed times exceed the minimum by up to about
  >    `4·Number.EPSILON` relative also complete, so a group may merge such near-ties. This margin
  >    replaces the spec's explicit snap, which would place fill beyond computed demand, outside
  >    the ledger's two terms. D6h orbits tie exactly under v6 (sorted operands) and v7 (one-cell
  >    update).

  > 4. **Records and checkpoints.** `tick` counts every update, zero-time ones included. Placed
  >    fill plus clipping equals demand recomputed outside the solver; hole-fill deficit and count
  >    stay separate. Outputs record `steppingMode`, `relaxationMode`, `boundaryZeroCrossing` and
  >    counts of zero-time topology updates, far-field updates and zero-crossing completions, with
  >    the fill-CFL as not applicable in the event mode. A missing field fails a test; tables
  >    refuse mixed modes unless the plan names the comparison. No checkpoint format records a
  >    mode, so both resume exports refuse non-default modes and item 8's option by name, no
  >    version-2 final snapshot is written under them, and `runner/` has no route to them. Only
  >    item 9 (ii) and (iv) may restore a default-mode checkpoint with a new mode or item 8's
  >    option, through a construction-time argument of the resume restore passed only by item 9's
  >    harness and tests; no setter exists, and `runner/` never passes it. Those runs claim no
  >    resumed equality and extend no row's evidence.

  > 5. **The rerun requirement**, read here for the maker to accept: the spec's "full
  >    two-temperature rerun" protects registered habit evidence from a silent change of event
  >    timing, as the Phase 6 freeze does. No registered protocol adopts the mode; `gate2b`,
  >    Phase 6 and every executed row keep the default stepping. A habit, size-conditioned or gate
  >    claim made with the mode needs its own protocol run in full under it, as K5 has. Test (i)
  >    covers −5 °C and −15 °C, the pair of the Phase 2b protocols
  >    (`docs/plans/phase-2b-v4-convergence-failure-and-v5.md`).

  **Observed v3 magnitude (2026-07-16):** from log totals rounded to 0.001, the completed warm
  run recorded approximately 118.059 clipped units out of 3256.413 placed + 118.059 clipped
  (3.50%); the cold run recorded 151.133 out of 2145.874 + 151.133 (6.58%). Those nonzero fractions justify a controlled event-limited
  differential, but they do not identify clipping as the cause of the habit failure. Do not
  bundle this change with the classifier/geometry correction merely to force a pass.
- **Solve self-consistency = the divergence identity** (component 3): at aggregate-v5/v6
  convergence, per-sweep shell clamp plus the independently metered signed float64 smoother drift
  equals the signed net numerical surface-boundary exchange. The reflecting interior kernel
  conserves in exact arithmetic, where the added term is zero; metering its actual float64 drift
  prevents an absolute `~1e-13` stencil floor from being magnified at weak exchange (decision
  0013). Executed legacy-v3 and aggregate-v4 retain the two-term identity, to
  a tolerance that scales with the relaxation tolerance. This is the quasi-static statement
  that the global numerical boundary updates balance. Local signed exchange is not uptake;
  per-sweep clamp totals are
  reported **as numerical diagnostics only** and must never be integrated into a mass claim.
- **Hole-filling deficit is reported, never netted away**: cells attached by the geometric
  hygiene rule carry fill the vapor never supplied; the deficit is a first-class ledger line.

Anyone expecting the Phase 2a mass invariant here has mixed up the rules: G–G's invariant is
a reflecting-boundary property of a mass field; this rule's field is a quasi-static potential.
Maintained Dirichlet-shell runs have an implicit far-field supply; reflecting LK is a depleted,
residual-only diagnostic with no physics claim.

### Component 5 — disposition of the G–G machinery under `LibbrechtKinetics`

| Mechanism | Disposition | Reason |
|---|---|---|
| step (i) single diffusion pass | **replaced** — same kernel, iterated to the DUAL criterion for either maintained Dirichlet-shell condition, fixed-σ or monopole-matched (residual tolerance AND divergence identity); reflecting LK is residual-only diagnostic (ADR 0005 D3 as amended by 0006 and 0024) | the field is elliptic under this rule; one pass is a G–G-fidelity choice, not physics |
| step (ii) freezing (`κ`) | **replaced** by the selected surface-policy boundary update (component 3) | a second uptake channel double-counts vapor |
| step (iii) threshold attachment | **replaced** by the fill rule (component 4) | this is the seam itself |
| step (iv) melting (`μ`) | **disabled** | sublimation is not modeled (gg-machinery §2); `μ`'s smoothing role was phenomenological — if a smoothing dial is ever needed it enters as a labeled, documented dial, not as an inherited default |
| hole-filling (raw `n_T ≥ 4`, `n_Z ≥ 1`) | **kept** | P4 geometric hygiene against discretization voids; high-coordination kink sites are source-compatible with barrier-free attachment, but this nearest-neighbor rule does not prove that every filled void is physical. Events remain separately counted and deficit-ledgered |
| noise (gg-machinery §6) | **redefined for this rule** | §6's diffusion-slowdown perturbs a *mass* pass, which no longer exists. Under this rule noise is a per-cell multiplicative slowdown of the **attachment coefficient**, `alphaHK → (1 − ξ)·alphaHK`, `ξ ∈ {0, ε}` from the counter PRNG (own stream id), per growth step — applied identically in the relaxation boundary condition and in the interface update for the same tick *(round-3 correction, synced here round-4: the earlier `v_n → (1 − ξ)·v_n` phrasing noised growth but not the boundary condition, silently splitting the coupling)*. Default off; labeled dial; provenance class P4. The gate stays noise-off |
| drift `φ` | **unsupported — structurally unsettable** (corrected 2026-07-15: "error if set" was vacuous since no option exists; the solver has no `phi` input and the CLI rejects unknown flags — pinned by a test) | all §8 presets have `φ = 0`; a drift term inside a quasi-static solve is a different physical statement absent from the governing specification |

### Component 6 — the interface, and the tests that hold it together

```ts
interface SurfaceOperator {
  /** Field relaxation for one growth step. GGThreshold: exactly one published masked pass
      (vacuously converged). LibbrechtKinetics with a maintained Dirichlet shell: iterate until BOTH the
      stated residual tolerance AND the divergence identity hold — the dual criterion of decision 0006
      (round-5 sync: this sketch previously promised residual-only convergence); reports
      sweeps, residual, the divergence-identity residual, and the per-sweep clamp
      DIAGNOSTIC (never a physical mass number). */
  relaxField(): RelaxationReport;
  /** The surface exchange: freezing/attachment/melting under GGThreshold (bit-identical to
      Phase 2a); policy-versioned classification, aggregate boundary-pixel fill, and
      attachment under forward LibbrechtKinetics.
      Owns per-cell surface state (f). Attachment is simultaneous from start-of-step state.
      NEVER runs on an unconverged field — ENFORCED, not advisory (round-3 review: the
      public method itself throws without a converged relaxField for this step; step()
      additionally reports skippedUnconverged rather than advancing). */
  advanceSurface(): SurfaceReport;
  /** The rule's evidence/ledger report, measurably: GGThreshold reports Sigma(b+d) and its
      Dirichlet meter; LibbrechtKinetics reports exact kinetic-demand bookkeeping (ice-cell
      and vapor units), the RECORDED unapplied saturation excess (the ledger identity's
      second term — round-5
      sync: this sketch previously omitted it), the hole-fill deficit, and, for either maintained
      Dirichlet-shell condition,
      the last divergence residual. */
  ledger(): LedgerReport;
}
```

Both solvers implement this interface literally (`solver-cpu/src/operator.ts`; conformance
is compile-checked and exercised in `solver-cpu/test/operator.test.ts` — added 2026-07-15
after the round-2 review found the first implementation had shipped two unrelated report
shapes and no `ledger()` at all).

The old `AttachmentRule.shouldAttach` sketch is superseded (it could not own state or mediate
coupled surface exchange, exactly as the plan predicted). Tests the spec commits to, before any
habit claim:

1. **Bit-identity:** `GGThreshold` behind `SurfaceOperator` reproduces every Phase 2a gate
   bit-identically (pinned engine). This is the refactor gate — no physics lands before it.
2. **Boundary-law limits:** under aggregate v4/v5/v6, independently enumerate opposing
   pixels (including unequal `[20]` values), verify the nonlinear Eq. 5.34 residual, and show
   planar `[01]` and `[20]` recover the same `G_b=H_b=1` normal law. With `alphaHK ≡ 0`,
   `sigma_b = sigma_opp`, kinetic demand and growth are zero (signed numerical exchange may
   still be nonzero during relaxation), and a uniform field is a fixed point;
   with `alphaHK ≡ 1` and `Δx/X_0 → large`, boundary values relax far below the far field.
   A negative control must fail the legacy `[20]=4/3` fill rule. The v3 arbitrary-field
   one-pass bit-identity test remains only a `legacy-v3` regression; Phase 2a byte identity is
   still mandatory. *(Qualified by decision 0064: "the same normal law" means the same unit
   factors. On this lattice those give the surface law on a flat `[01]` facet and 0.866 of it on
   a flat `[20]` facet, whose rows are `(sqrt(3)/2)·Δx` apart; the tests of this item pin the
   aggregate policies as executed and are not edited. The planar law under
   `balance-hv-facet-v7` is test 9.)*
3. **Divergence identity** on converged maintained Dirichlet-shell solves (fixed-σ and
   monopole-matched): under legacy-v3/v4, far-shell injection equals signed net numerical boundary
   exchange; under v5/v6, far-shell injection plus independently metered smoother drift equals that
   exchange, with tolerance stated in the test. Unequal-neighbor
   negative control proves a local negative replacement is not called uptake or allowed to hide
   a failing global identity. Gate runs require positive global source and exchange totals;
   reflecting LK mode is diagnostic-only and makes no divergence claim.
4. **Ledger identity** exact in ledger arithmetic — `placed fill + recorded saturation
   clipping = computed geometry-adjusted per-boundary-pixel Hertz–Knudsen kinetic demand`, recomputed outside the solver
   across steps including saturating ones; clipping is unapplied numerical excess and
   shell-clamp totals are numerical diagnostics only *(round-5
   sync: this line previously still promised the rejected "metered-source accounting" —
   component 4 above is the governing statement)*.
5. **Fill-CFL:** max **kinetic** `Δf ≤` the stated bound (default 0.1) on every growth step.
   *(Amended at implementation, 2026-07-15: `Δt` is ADAPTIVE — `Δt = cfl / max(rate)` per
   step, where an aggregate v4/v5/v6 cell's fill rate is
   `alphaHK·v_kin·sigma_b/(H_b·Δx)` under its recorded surface policy; a deterministic
   function of the state, so slow-kinetics regimes advance in
   wall-clock-feasible step counts while the bound holds exactly by construction. Corrected
   same day, round-2 review blocker 6: hole-filling jumps `f → 1` are geometric events
   OUTSIDE the CFL claim and must never be absorbed into — or censored out of — the kinetic
   maximum; they are counted and deficit-ledgered separately, and the gate reads both.)*
   *(Under the event stepping of decision 0065, `Δt` is set by the next cell completion or an
   earlier cutoff of decision 0059, and clipping is rounding only.)*
6. **Quasi-static validity (Péclet):** `v_n·L/D ≪ 1` evaluated with extracted numbers per run
   regime; where it fails, the run is labeled invalid-as-physics. Worked arithmetic in the
   Phase 2 plan (Stage 2b steps).
7. **Discrete-surface diagnostic:** independently reconstruct the reflecting candidate and the
   applied aggregate boundary value, and require their signed difference to equal the reported
   last-sweep `surfaceExchangeDiagnostic`. Separately report net numerical exchange versus
   geometry-adjusted kinetic demand as a discretization diagnostic, never a ledger identity or
   a promised ratio of 1.
   The v4 dev-grid exchange/demand diagnostic is pinned at 0.3858030057 in
   `solver-cpu/test/lk-solver.test.ts`; it is deliberately not an identity. The legacy-v3
   sink band 0.98922–1.01290 remains pinned only under `legacy-v3`. In the units of that pin a
   balanced pixel reads `3/14` = 0.2143, so the pinned value means growth is credited at 0.555 of
   what the field removes on that grid (decision 0064, Context 4).

Tests for `balance-hv-facet-v7`, committed to by decision 0064 item 7 before any run under the
policy. Tests 8 to 10 check that the code is the rule; only the known-answer rows of test 11
could reject the rule.

8. **Balance identity.** On arbitrary fields and on the canonical seed, a pit, a one-layer
   groove and a two-layer groove, with production kinetics, with a constant coefficient and with
   noise on: rebuild every boundary pixel's candidate outside the solver from the pre-sweep
   field with an independent copy of the smoother, and require
   `sigma_cand − sigma_b = (3/14)·(Δx/X_0)·A_b·alphaHK·sigma_b` at every boundary pixel to
   rounding, with `A_b` recomputed from the raw counts. No pixel with a positive candidate has
   negative exchange, none removes vapor without credit, and a pixel with zero coefficient keeps
   its candidate. The summed exchange equals the reported `surfaceExchangeDiagnostic`.
9. **Planar law.** The two steady profiles of component 3 are fixed points of one sweep in a
   facet interior, and the fill rates give `alphaHK·v_kin·sigma_b` as the normal speed of both
   flat facets. Negative controls must fail a `[20]` area of `4/3` and of 1 under this policy.
10. **Symmetry, ledger, checkpoints, refusals.** Field, fills and attached set stay exactly
    D6h-invariant at the largest admissible fill step. Placed fill plus recorded clipping
    equals the demand `Σ A_b·alphaHK·v_kin·sigma_b·Δt/Δx` recomputed outside the solver across
    saturating steps. A version-2 final snapshot round-trips the policy name. The v3 resume
    export, the discovery resume export, each experimental option of decisions 0055 to 0059
    and a timeline event are each refused under the policy, by name.
11. **Known-answer rows (numerics verification).** The 34 registered rows of the program plan's
    WP1 protocol are re-run under the policy through the named harness with shapes, domains,
    conditions and references unchanged, and read by the three criteria of decision 0064 item
    7, as registered in the plan's WP1b protocol. Growth equal to transport on those rows is
    a consequence of test 8 and is not a result; the rows are judged against the independent
    references.

Every existing test and pin of `legacy-v3` and aggregate v4/v5/v6 passes unmodified beside
these; tests that enumerate the recognised policies gain the new name and no assertion about
the earlier policies is edited.

Tests for the options of decision 0065, committed to by its item 9 before any code. Test 12 checks
that the code is the rule; tests 13 to 16 are the record's tests (i) to (iv), which could reject a
mode.

12. **Checks that the code is the rule.** Relaxation does not read `f` (if it does, stop); unit
    cases for a tied orbit, a zero-rate unattached `f = 1` cell, E4's rounding witness, a two-level
    hole fill, the far-field rule firing and failing by name under a test coefficient that keeps it
    from settling, a non-finite or too-small completion step, and a cutoff reached by rounding; the
    ledger identity recomputed outside the solver, clipping at most `8·Number.EPSILON` per
    completion; exact D6h invariance on the canonical seed with production kinetics under both
    policies, in the event mode and under accelerated relaxation at the largest admissible
    fill-CFL; a width-history run switching exactly at its cutoff; the named LK, monopole,
    hole-filling and balance-policy cases in each mode; every existing test unmodified under exact
    `npm test`.
13. **(i) Event stepping.** Short cases on the canonical seed, production kinetics, both policies,
    each under an hour: fixed-sigma at −5 °C and −15 °C, monopole-matched at −15 °C. The mode runs
    to its Nth group (N fixed in the protocol; a group is the cells attached at one simulated
    time), the default at fill-CFL 0.1, 0.05, 0.025 and 0.0125 to 1.5 times that time; a cell of
    those groups left unattached fails the test. A cell's attachment time is `simTimeSeconds` after
    the update that attached it; one default step is that update's `cflFill/max(rate)`. Pass: the
    largest per-cell attachment-time difference falls at least fourfold from 0.1 to 0.0125, each
    halving reported, and at 0.0125 the default attaches the mode's groups in order, apart from
    groups the mode completes within one default step of each other. In the monopole case also, at
    the last topology up to the Nth group that both runs reach and the default at 0.0125 holds for
    ten updates or more, the default's field at its last update there and the mode's last field
    there agree within 1e-6 of `sigmaInfinity` at every cell (the default's lag has settled).
    Otherwise the mode is not adopted as specified and K5 waits.
14. **(ii) G3: accelerated relaxation, default stepping.** Rows `fw26-hil-a-s4p375-c025`, `-c0125`
    and `-c00625`, restored from `hil-front-forecast@2026-11-26`, each run plain and accelerated
    from its pause state through the second attachment batch after it, so that relaxations after
    attachments are measured. Pass: the plain run reproduces the archived batches, fields agree
    within 1e-6 of `sigmaInfinity` at every tick with matching topology, and the attachment order
    matches apart from cells attached within one update of each other. Sweeps and wall time are
    recorded per relaxation. G3's ratio, total plain over total accelerated wall time, opens
    nothing while G2 has not passed; F7 is marked on the same ratio in sweeps, final plain sweeps
    counted, with 10 to 30 a hit.
15. **(iii) Stepping comparison** on G3's configuration: the event mode, plain relaxation, from the
    seed to the tenth post-switch group, once switching exactly at 4.375 s (the intended protocol)
    and once per archived row with the cutoff at that row's recorded `switchSeconds`, which
    separates stepping from the late switch. Each row's batches are compared with its matched run's
    groups and times. The c00625 row must match its matched run's order, apart from ties as in (i),
    or K5 waits for the maker; the rest is reported.
16. **(iv) The completion:** the first four of the
    [diagnosis's](../evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json)
    `futureChecks`. Its regression at `dx/X_0` 4.9097 and 4.9051 gives, option on, coefficient 1
    and `sigma_b = 0`. Its residual-too-large control must still throw with the existing message,
    option on: input `4·Number.MIN_VALUE` at `dx/X_0` 7 or more, under a test coefficient that is 1
    at positive values and 0 at zero and at the candidate call (at 2 ULP, the regression's input,
    the check cannot fail). With the option off each retained checkpoint still throws; with it on,
    existing suites and the v6 34-row table stay bit-identical.

The protocol names executed mutations that must fail their tests, or the mode is not adopted on
that test: step × 1.1 for (i), item 3 (b) disabled for (i)'s monopole case, and a 1e-6 stop for
(ii); (iv) has its own control.

## 5. What this rule does *not* model

State these plainly; they are the honest limits of the v1 physics, and they belong in any writeup:

- **Latent heat transport.** Deposition warms the surface; the model ignores it. This is inherited
  from G–G but is not presumed negligible for a quantitative claim. **Source-side magnitude,
  recorded 2026-07-26 rather than left qualitative:**
  the monograph puts the heating parameter at `chi_0 ≈ 0.8` at −1 °C and `≈ 0.4` at −10 °C,
  falling with colder temperatures, and prints the first-order fix inside our existing model —
  in the diffusion-limited regime `v_n ∝ sigma_inf/(1 + chi_0)`, so ignoring heating
  overestimates diffusion-limited growth by roughly 40–80% on the warm side. The source says
  kinetics-limited growth is essentially unaffected, but this project has not executed the
  dimensionless regime audit needed to classify every Phase 6 run that way. Anchors and citation:
  `libbrecht-parameters.md` §7. A frozen validation protocol must either apply a supported
  correction or carry a quantified systematic and an explicit regime-validity rule.
- **The Gibbs–Thomson effect** (added 2026-07-15 with §4.4). Curvature raises the equilibrium
  vapor pressure; the monograph calls it minor and calculable (`d_sv ≈ 1 nm`, Appendix A) and
  uses it in the SDAK edge argument. v1 omits the curvature correction to `sigma_surf` —
  relevant mostly at sharp edges under high σ. M1 has already been executed as an
  everywhere-narrow parameter approximation, but it contains no curvature correction and is not
  the unimplemented width-dependent M2 closure. Any quantitative claim in a sharp-edge regime must
  therefore revisit this omission rather than treating M1's existence as its discharge.
- **Surface diffusion of admolecules** across facets before incorporation. The Ehrlich–Schwoebel
  barrier and facet transport (charter §2.5) are not modeled explicitly. Some source fits may
  encode effective consequences, but the current provenance does not establish that `A(T)` and
  `sigma_0(T)` quantitatively absorb surface diffusion across the validation domain.
- **Sublimation** — attachment remains permanent (gg-machinery §2).
- **Nucleation itself** — the seed is placed, not nucleated (charter §2.2).

# 0064 — Add a boundary-pixel balance surface policy: each surface pixel's vapor sink equals its kinetic demand

- **Date:** 2026-11-30
- **Status:** accepted by explicit maker direction on 2026-11-30: “Accept as written”. That was the maker's answer to the question “Accept decision 0064 as written?”, asked with four options listed: accept as written, add the face-placed variant as a second arm, accept with the fallback of one basal-face area on every pixel, or reject. The record had been drafted earlier the same day because the maker answered “Draft the record” to session 1's question about gate G2 (“G2 reads stop for repair. Draft a decision record for a vapor-conserving closure?”), and was committed as proposed at `f30c521`. Acceptance authorizes the order of work in Decision item 6 and nothing beyond Decision item 8. The text below is the record as accepted; what the accepting session did is in “Acceptance record” at the end.
- **Charter impact:** applied in the accepting session, charter v1.33: the document marker and current-revision record moved, one paragraph added after the Phase 2b seam paragraph, and one sentence of §2.4 and the last clause of §2.5 scoped to the policies they describe, each with one added sentence for the new policy, all in the exact wording under “Exact charter changes”. No clause is deleted. `legacy-v3` and aggregate v4, v5 and v6, the runner default, the Phase 6 registration, checkpoint meanings, archived evidence, the GPU path, the Phase 10 completion criterion and the Phase 7 hold are unchanged.

## Context

**In short.** Under the current surface rule the vapor field loses more than the crystal gains:
1.27 to 1.68 times as much on the 34 test bodies. The cause is in the rule's geometry, not in the
attachment kinetics. It measures the prism facet with a spacing that belongs to another grid, and
off a flat facet it sets each surface pixel from its neighbours' values, not from what flows
into that pixel. This record proposes a second, explicitly chosen rule in which each surface
pixel gives up exactly its kinetic demand and the prism facet uses this lattice's spacing. The
current rule stays untouched and remains the control. The new rule is expected to remove the
imbalance and, for a constant coefficient, to make both flat facets follow the sharp-surface
solution, also while they move. It is **not** expected to make gate G2 pass: a 4% to 8% offset
remains at the marks, WP8 stays closed, and three things stay untested by this record:
production kinetics, growth in time, and openings.

Work package WP1 compared 34 static solves of the CPU oracle under `aggregate-hv-g1h1-v6` with
independent references ([results page](../../evidence/phase10-known-answer-v1/README.md)). These
are numerics verification with test hooks: convex bodies, a constant `alphaHK`, a fixed-σ shell,
−15 °C and 0.35 µm cells. The oracle keeps two totals that its code never asserts equal: the
vapor its converged field delivers to the crystal (transport) and the kinetic demand it credits
as growth. At the six marked rows transport is +4.28% to +8.19% from its reference and growth is
−31.64% to −18.23%; over all 34 rows growth is 0.597 to 0.788 of transport
([`table.json`](../../evidence/phase10-known-answer-v1/table.json)). By its registered rule gate
G2 reads stop for repair, and the plan leaves the decision to the maker. The results page gave a
mechanism “from the stencil” and said the rows do not isolate it. This session read the governing
records, the source and the code again, and ran a small design probe
([page](../../evidence/phase10-closure-design-probe-v1/README.md)). The probe is a standalone copy
of the oracle's stencil, not the oracle. Its control arm repeats eleven registered rows to 2e-9
in transport and 2e-15 in growth. Its other numbers are probe values from that copy: the basis
for the forecasts below, never results of the oracle.

Four findings, with what supports each:

1. **On a flat prism facet the current law is off by a fixed factor; on a flat basal facet it is
   exact.** A prism facet's rows are `sqrt(3)/2` of a cell apart, and the boundary value and the
   fill rule both use the cell spacing. The boundary value then solves the surface condition
   over a length `2/sqrt(3)` times the right one, and each filled row is credited as a full cell
   of advance. Derived from the stencil and reproduced in the probe: credit is 0.75 of transport
   for every `alphaHK`, and the facet advances at 0.866 of `alphaHK·v_kin·sigma_b` at its own
   boundary value. A prism facet that moves through twelve rows toward a fixed far plane takes
   1.33, 1.30 and 1.20 times as long as a sharp surface in the same problem, at `alphaHK` 1, 0.1
   and 0.01.
2. **The source's unit geometry factors belong to the source's grid.** The monograph
   (arXiv:1910.06389v2) defines its `Δx` as the spacing between prism-facet terraces and usually
   sets the basal terrace spacing equal to it (printed pp. 204–205, text and the Figure 5.27
   caption). It then says `G_b = 1` on both primary facets is “why we defined Δx as we did in
   Figure 5.27” (printed p. 208), and that `H_b = 1` describes facet growth accurately partly
   because of that choice with `Δz = Δx` (printed p. 209). This project's lattice has unit
   nearest-neighbour distance and unit layer height (`core/src/lattice.ts` lines 4–5), which is
   also the convention of the same author's 2008 paper. That paper gives the prism class the
   coefficient `(sqrt(3)/2)·alphaHKPrism` so that the facet grows at `alphaHKPrism·v_kin·sigma`
   ([record, section 4a](../../research/0807.2616v1.md)). Read as a statement about a flat
   facet, the source's law is: take the gradient over the spacing of the terraces, and advance
   one terrace per fill. In units of this project's `Δx` that is `G_b = H_b = sqrt(3)/2` on the
   prism facet. Decision 0024 recorded the same convention difference for the site volume and
   for nothing else. Decision 0009 adopted the cited unit factors and rejected the per-contact
   `4/3` because it is not “the source's unit broad-facet normal speed”; on this lattice a
   `[20]` fill factor of `4/3` gives 1.155 of that speed, 1 gives 0.866, and `2/sqrt(3)` gives
   it.
   *Two caveats.* The monograph's own diffusion stencil (its Eq. 5.29, printed p. 207) weights
   in-plane and vertical neighbours in the ratio 2/3, which is isotropic only when the layer
   spacing equals the nearest-neighbour distance, so the source's grid is not uniquely defined
   by its text. And the 2008 paper supports the fill side directly; its field side is a ghost
   value per ice neighbour. The values proposed below therefore rest on this lattice's own
   geometry, and the two sources are corroboration.
   *How this was checked.* Printed pp. 204, 205 and 208 were read by the session author on
   rendered page images of the monograph (the NAS copy of the gitignored page bundle; locators in
   `docs/nas-ledger.json`). Printed pp. 207 and 209 were read as machine-extracted text only.
   Pages 8 and 9 of the 2008 paper were read on rendered pages of the local copy, whose hash is
   in its record. A reader agent and a reviewer, neither sharing context with the author,
   reached the same reading. Not checked: the print edition of the monograph and the 2013
   journal paper, which is still unread.
3. **Off the flat facet the opposing-pixel value does not balance, in three ways.** Each is read
   from the code; the numbers are the probe's control arm.
   - A boundary pixel exchanges vapor through every bond it has to a vapor cell, but its value is
     set from the mean of the cells opposite its attached neighbours, and growth is credited
     once. On the marked block (7, 15) as a perfect absorber, `[01]` pixels are credited 0.758 of
     what they remove, `[20]` pixels 0.701 and all other classes 0.586.
   - A boundary pixel with no usable opposing cell is set to zero each sweep and credited
     nothing: `opposingSigma` returns 0 for an empty mask and `solveAggregateBoundary` then
     returns a zero coefficient (`solver-cpu/src/lk-solver.ts` line 1671 and lines 1703–1712).
     The spec calls the empty-mask rule a P4 closure for concave configurations, and a test
     documents it for a `[02]` pixel (`solver-cpu/test/lk-basal-width.test.ts` lines 206–208).
     Such a pixel removes whatever diffuses into it and never fills unless the hole-fill rule
     applies. In the probe, a groove one layer thick and four cells deep around the marked block
     has 108 such pixels: at `alphaHK` 0.01 they remove 2.481 of the 2.537 capacitance units the
     body takes while the body is credited 1.376; at `alphaHK` 1 they remove 0.342 of 13.252.
   - The boundary value can add vapor. A local delta below zero is expected under v4 to v6
     (decision 0009) and is pinned by a test. In the same groove at `alphaHK` 0.01, 108 other
     pixels have negative exchange and the `[20]` pixels as a class return more vapor than they
     take.
   The concave bodies have no retained oracle run: decision 0063 item 4 limits the test hooks
   to the closed-form cases. One reviewer drove the solver on them in a scratch script and
   reported agreement with the control (see “Review of this draft”); that run is not an
   artifact and is not cited as evidence.
4. **A pinned test has carried the gap since July, with production kinetics.** The test “reports
   signed numerical exchange separately from aggregate kinetic demand”
   (`solver-cpu/test/lk-solver.test.ts`) pins exchange over `Σ alphaHK·(Δx/X_0)·sigma_b` at
   0.38580300568049064 on the 19-site seed at −5 °C. In those units a balanced pixel reads
   `3/14` = 0.2143, so growth is 0.555 of transport there (the session author's conversion; two
   reader agents and a reviewer reached the same figure). The spec calls the pin “deliberately
   not an identity”.

What the project already decided about this, in order:

- **`legacy-v3` (decision 0006)** substituted a ghost value at each attached face and filled per
  attached face with `(2/3)·n_T + n_Z`. Its field sink tracked its demand within 0.98922 to
  1.01290 on the pinned development grid, and within 0.95879 to 1.01266 in an unpinned audit at
  gate resolution. Decision 0009 replaced it after the v3 gate gave the same plate at both
  temperatures: its classifier sent the seed's twelve `[20]` cells to unit attachment, the
  per-contact `[20]` factor is `4/3`, and its planar fixed point is `1/(1+2s)` where the source's
  Eq. 5.34 requires `1/(1+s)`.
- **Decision 0009 left one alternative open:**

  > **Retain per-contact geometry as a separately justified finite-volume model.** Viable for a
  > future policy, but it first needs a complete macroscopic-normal derivation and planar
  > convergence evidence. V3 has neither, so it cannot be promoted as the source-backed repair.

- **Decision 0006 rejected forced equality and closed a door behind it:**

  > - **Force exact sink/growth equality instead of the recorded-identity + diagnostic split.**
  >   Rejected in round 3: the discrete stencil's absorbed quantity is not algebraically
  >   `alphaHK·sigma_face` at finite `Δx/X_0`; promising equality re-creates the overclaim. The
  >   honest object is the exact *ledger* identity plus the *measured* sink diagnostic.

  > - Foreclosed: no future "simplification" back to uniform fill, residual-only convergence, or
  >   bare-equality mass claims without overturning *measured* audit findings — that requires its
  >   own ADR citing new evidence.

- **The working rules carry both as standing warnings** (`AGENTS.md`): “Never restore legacy
  classification, cell-value/inward-ghost growth sampling or per-contact fill to the aggregate
  path.” and “Never hide loss with clipping or replace this contract with vapor-loss/ice-gain
  equality.”
- **Decision 0063** says of another change to the ordinary boundary solve: “It needs an explicit
  opt-in or a new named surface-policy version under its own decision.”

This record is that decision for the surface closure. The new evidence decision 0006 asks for is
the K1 to K4 package, finding 2's source reading and finding 3's code reading.

## Decision

1. **A fifth named surface policy, chosen explicitly.** `balance-hv-facet-v7` is added to the
   float64 CPU oracle. The name is provisional until the protocol is committed. Decision 0009
   defines a surface policy as covering “classification, the Robin sampling/geometry rule, and
   the fill geometry rule together so a checkpoint cannot name one while silently using another”;
   this change touches the second and third, so it is a policy and not an option on v6. It keeps
   v6's classification table, kinetics functions, noise coupling, fill field, clipping record,
   hole-fill rule, dual convergence with the v5/v6 identity and drift bound, far-field
   conditions and sweep order: reflecting smoother, then boundary update from one unchanged
   candidate, then shell clamp.
2. **Boundary value: the pixel's own balance.** Each boundary pixel keeps the smoother's
   candidate value `sigma_cand` for that sweep, less a kinetic sink over its facet area:

   ```text
   sigma_b = sigma_cand / (1 + (3/14) · A_b · alphaHK(class, sigma_b) · Δx/X_0)
   ```

   It is solved with the damped fixed point and residual check the aggregate policies use. A
   candidate at or below zero gets a zero coefficient and is kept as it is, never clamped. The
   update reads no other cell, so it has no neighbourhood reduction and needs no operand order to
   be D6h-equivariant.
   *Where `3/14` comes from.* The cell is a hexagonal prism with across-flats and height `Δx`:
   volume `(sqrt(3)/2)·Δx³`, basal face `(sqrt(3)/2)·Δx²`, prism face `Δx²/sqrt(3)`, all eight
   bonds of length `Δx`. Diffusion over a pseudo-time `τ` moves a share `D·τ·a/(Δx·V)` of the
   difference across a face of area `a` of a cell of volume `V`: `D·τ/Δx²` across a basal face
   and two thirds of that across a prism face. The certified smoother's weights `3/14` and `1/7`
   are those two numbers for `D·τ/Δx² = 3/14`; the same ratio is what makes the smoother
   isotropic on this lattice. The surface condition `X_0·(∂σ/∂n) = alphaHK·sigma_surf` removes
   `alphaHK·(D/X_0)·sigma_b` per unit of facet area, so a pixel standing for a facet area of
   `A_b·(sqrt(3)/2)·Δx²` loses `(3/14)·A_b·alphaHK·(Δx/X_0)·sigma_b` of its value in one sweep.
   At a converged relaxation the same exchange recurs every sweep, so it is a steady rate and
   `τ` cancels; no per-sweep total is summed over sweeps. The WP1 review measured the same
   conversion against the field's far-field strength (0.247423 and 0.247402 against
   `sqrt(3)/7` = 0.247436).
3. **Fill once per boundary pixel, with its facet area.**

   ```text
   rate_f = A_b · alphaHK · v_kin · sigma_b / Δx          (so H_b = 1/A_b)
   A_b = 1 on [01];   2/sqrt(3) on [20];   1 on every other class
   ```

   `A_b` is the projected facet area the pixel stands for, in units of the basal face. A flat
   basal facet has one basal face per pixel. A flat prism facet has `Δx` of row length times
   `Δx` of height per pixel, which is `2/sqrt(3)` basal faces. These two values are derived
   from this lattice's geometry, not transcribed. Everything else is a labelled choice of the
   kind `H_b = 1` is today: the unit value on other classes, including `[02]`, a pixel between
   two basal faces where two faces meet and one is counted; and the prism value on `[20]`
   pixels whose two attached neighbours are not adjacent, which the count-based class cannot
   tell from a facet and which occur only in slots and concave corners (none on the probe's
   lattice balls). All of it is provenance P4, a discretization choice. On the two flat facets
   the result matches the source's stated convention:

   | Flat facet | Steady boundary value | Fill time | Advance per fill | Normal speed |
   |---|---|---|---|---|
   | `[01]` basal | `sigma_next/(1 + alphaHK·Δx/X_0)` | `Δx/(alphaHK·v_kin·sigma_b)` | `Δx` | `alphaHK·v_kin·sigma_b` |
   | `[20]` prism | `sigma_next/(1 + alphaHK·(sqrt(3)/2)·Δx/X_0)` | `(sqrt(3)/2)·Δx/(alphaHK·v_kin·sigma_b)` | `(sqrt(3)/2)·Δx` | `alphaHK·v_kin·sigma_b` |

   `sigma_next` is the next row or layer out, which on a flat facet is the opposing-pixel mean.
   The basal row is Eq. 5.34 with `G_b = 1`, as today; the prism row is Eq. 5.34 with
   `G_b = sqrt(3)/2`, the row spacing. This supplies the flat-facet part of the derivation
   decision 0009 asked for: on each primary facet the gradient is taken over the spacing of the
   planes normal to it, and the fill advances the facet by that spacing. The planar evidence so
   far is the probe's, on a copy of the stencil: both facets at rest and in motion follow the
   sharp-surface solution at each of the three constant coefficients tried. The oracle's own
   planar tests are in item 7. The fill-CFL keeps its form on this increment,
   `Δt = cflFill/max(rate_f)`, and the monopole shell keeps its input, the sum of `rate_f` times
   the site volume.
4. **What becomes true, and what is still not claimed.** For every boundary pixel in every sweep

   ```text
   sigma_cand − sigma_b = (3/14) · (Δx/X_0) · A_b · alphaHK · sigma_b
   ```

   so the vapor a pixel gives up is its kinetic demand in the same units, and no pixel with a
   positive candidate adds vapor. This is algebra on one update, which is why it does not repeat
   the equality decision 0006 rejected: there the sink was spread over two passes of a split
   stencil and could only be measured against the demand. The convergence identity keeps its
   v5/v6 form. The ledger contract is unchanged: placed fill plus recorded unapplied saturation
   excess equals the computed geometry-adjusted per-boundary-pixel demand, now with `H_b = 1/A_b`.
   No vapor-loss = ice-gain claim is made. Clipping still leaves demand unapplied, hole filling
   still adds ice the field never supplied, and relaxation sweeps still have no duration. What
   is claimed is narrower: at an accepted relaxation, the far shell supplies the summed kinetic
   demand to within the divergence tolerance.
   *Against the standing warnings.* The policy is not per-contact fill: it fills once per pixel
   with a class area, and its `[20]` factor is `2/sqrt(3)`, not `4/3`. It samples no ghost. It
   does read the pixel's own value, but the fault the warning records was two values, growth at
   the cell value and absorption at a face value; here one solved `(alphaHK, sigma_b)` pair
   serves the field and the fill, noise multiplies the coefficient on both sides as before, and
   the planar fixed point is Eq. 5.34, not `1/(1+2s)`. That first warning is scoped to the
   aggregate path, which this record does not edit. The ledger warning applies to every policy,
   and this policy keeps its contract: no vapor-loss = ice-gain claim, with clipping and hole
   filling separately recorded.
5. **Everything already executed stays as it is.** `legacy-v3` and aggregate v4, v5 and v6 keep
   their laws, bytes, tests and pins. The runner default stays v5, `gate2b` stays on v5, Phase 6
   stays registered on v6, and the GPU keeps refusing every policy but v5. Ordinary final
   snapshots (version 2) may name the new policy, as they came to name v5 and v6. The resume
   formats (version 3 and `discovery-resume-v1`) and the four experimental options are bound to
   v6 and refuse it. Timeline events are refused under the new policy until separately decided.
   `runner/` keeps no route to the test hooks. Every output names its surface policy, and results
   are never compared across surface policies silently.
6. **Order of work after acceptance.** In the acceptance session the charter is updated, spec
   §4.4 gains the policy's rule, the derivation of item 2 and the tests of item 7, and the
   acceptance protocol is committed in the program plan: the roster, the harness changes, the
   commands and the criteria of item 7. Implementation and unit tests follow that commit. No
   known-answer row and no growth run under the policy starts before it. One results page and
   one non-author review close the package, and the maker reads G2 again.
7. **Acceptance, fixed here before any run.** Two kinds of check, kept apart because only the
   second can reject the rule.
   *Checks that the code is the rule.* The first three hold by construction; a failure is an
   implementation error and is fixed. The fourth is different: if an existing test or pin
   fails, the work stops and returns to the maker.
   - *Identity.* On arbitrary fields and on the canonical seed, a pit, a one-layer groove and a
     two-layer groove, with production kinetics, with a constant coefficient and with noise on:
     the equation of item 4 holds at every boundary pixel to rounding, no pixel with a positive
     candidate has negative exchange, and a pixel with zero coefficient keeps its candidate. On
     the 34 rows growth equals transport, to rounding inside the solver and to 1e-6 as the
     harness rebuilds the exchange from the stored field.
   - *Planar law.* The two steady profiles of item 3 are fixed points of a sweep in a facet
     interior, and the fill rates give the stated normal speeds. Negative controls fail a `[20]`
     factor of `4/3` and of 1 under this policy.
   - *Symmetry, ledger, checkpoints.* Field, fills and attached set stay exactly D6h-invariant at
     the largest admissible fill step. Placed fill plus clipping equals demand recomputed outside
     the solver across saturating steps. A version-2 snapshot round-trips the policy name, and
     each refusal of item 5 is tested.
   - *Nothing else moves.* Every existing test and pin passes unmodified under exact `npm test`.
     Tests that enumerate the recognised policies gain the new name; no assertion about v3 to v6
     is edited.

   *Tests that could reject the rule.* The 34 registered rows are re-run under the policy
   through the named harness with shapes, domains, conditions and references unchanged.
   - (a) *No regression of the field.* On every row the absolute error of the single total is at
     most the absolute transport error of the same row under v6 plus 0.5 percentage points. This
     is a guard, not an accuracy test. Sixteen rows are perfect absorbers, five of the six marks
     among them; on the six of those the probe ran the policy differs from v6's transport by
     under 0.1 point, and F20 forecasts at most 0.15 for the other ten. At `alphaHK` 0.01 the
     allowance is 19 to 47.5 points.
   - (b) *An absolute bound where the policy differs from v6.* On the twelve finite-kinetics
     ball rows of radius 12 and 24 (three coefficients, both domains) the absolute error is at
     most 10%, G2's own stop threshold. Under v6 the worse total of each of those rows is 18%
     to 33% from its reference. The probe ran two of the twelve, at +5.004% and −3.04%. Radius
     6 is below the marked resolution and is reported without a bound; the probe reads +9.94%
     there at `alphaHK` 1.
   - (c) *The registered trend.* In the base domain, at `alphaHK` 1, the error magnitude falls
     from radius 6 to 12 to 24, as K1's check reads. The same is read for the perfect-absorber
     balls, where it is a guard like (a).

   Also reported, and not a rejection criterion: G2 and K4 read by their registered rules.
   If (a), (b) or (c) fails, the policy is not adopted as specified: the result is reported, no
   factor is tuned in response, and another closure needs another record. A face-placed variant
   in particular may not be proposed on the strength of static rows, which compare with the
   attached body alone, the geometry at which the face sits, and so favour it.
   *Accepted untested by this record.* Production kinetics. Growth in time: K5 under WP3 is its
   first test. Concave bodies and openings beyond the identity. Finite kinetics on prisms, for
   which no reference exists. The prism area itself: none of (a) to (c) tells `2/sqrt(3)`
   from 1, and the fallback rule passes all three on the eleven probed rows, so that value
   rests on item 3's derivation and on the probe's flat-facet runs. Convergence with resolution
   on rounded surfaces at slow kinetics, which is not expected (see Consequences).
8. **Limits, and what stays with the maker.** First use is the unit tests and the 34 static rows.
   A growth run under the policy needs its own registered roster in the plan with a matched v6
   control, and any run over an hour needs a resume decision or independently terminal stages.
   Which policy K5, V5 and WP8 run under is the maker's to decide when the acceptance page is
   read. This record starts no campaign, changes no default, reinterprets no executed evidence
   and ports nothing to the GPU. Integration into main, any push and anything sent outside stay
   with the maker.

## Forecasts

Written before any oracle run under the policy, and kept. The rule, its areas and the criteria
of item 7 were chosen after the probe had run eleven of the 34 rows under six rules, the control
and five candidates. For those eleven, a re-run on the oracle confirms that the implementation
reproduces the probe; it is not a forecast. The forecasts below are for the 23 rows the probe
did not run, four marked ones among them, unless a row is labelled probe-known.

| # | Forecast | Confidence | Basis |
|---|---|---|---|
| F18 | On the 23 unprobed rows growth over transport is 1 to within 1e-6, as the harness reads them | 97% | by construction |
| F19 | The four unprobed marks: oblate 32:8, plate (25, 13) and column (7, 61) read within 5%, and prolate 8:32 between 5% and 10%. With the two probe-known marks (ball +5.004%, block +8.16%) `gateG2.worstBand` reads `recorded` | 90% | follows from today's transport values through F20 and needs less of it than F20 states, so it is not an independent prediction |
| F20 | On each of the ten unprobed perfect-absorber rows the single total is the row's present transport error less 0.00 to 0.15 percentage points | 85% | the six probed perfect-absorber rows moved by −0.03 to −0.07 points |
| F21 | Ball of radius 24 at `alphaHK` 1 reads +2.5% to +3.4% (today +4.01% transport, −32.62% growth) | 70% | probe: radius 6 +9.94%, radius 12 +5.004% |
| F22 | Balls at `alphaHK` 0.1: radius 12 reads +1% to +5% and radius 24 reads −1% to +3.5% | 60% | probe: radius 6 +6.57% |
| F23 | Ball of radius 24 at `alphaHK` 0.01 reads −9% to −2% | 60% | probe: radius 6 +3.72%, radius 12 −3.04%; the area count below |
| F24 | K4: at least nine of the twelve pairs change by under one point, and the block (7, 15) pair does not. `gateG2.verdict` then reads `domain-change-above-one-point`, which is neither a pass nor a stop | 65% | every larger-domain row is unprobed; six base rows are probe-known. Today the block pair changes by −1.33 points and the cavity still amplifies the surface offset |
| F25 | In unit tests on the pit and both grooves no boundary pixel has negative exchange and none removes vapor without credit | 97% | by construction |
| F26 | K5 under WP3, if it runs under this policy at `alphaHK` 0.1 on a ball that stays compact: its registered check, time to size within 10%, is met | 65% | probe, radius 6 to about 9.2 in the cavity: time to size 1.051 of the sphere law's under this policy and 1.369 under the v6 arm |

Marking. F18 and F20 use unrounded fractions: F20 counts a row as inside when its present
transport error minus its new error lies in 0 to 0.0015 inclusive. F19 is marked on the four
unprobed marks and on the field `gateG2.worstBand`. The marked ball sits 0.004 points above the
5% line in the probe, so its band could differ on the oracle; with the fallback area of 1 it
reads +4.84%. F21 to F23 use the base-domain rows and inclusive bounds. F24 is marked on all
twelve pairs with the single total, and on the field `gateG2.verdict`. F26 is marked on K5's
registered check as WP3 registers it. It closes as not tested if K5 does not run under this
policy at `alphaHK` 0.1, or if the ball does not stay compact, meaning a mean boundary area of
at most 1.2 times a compact ball's, the measure the probe reports.

## Exact charter changes

None is made by this proposal. On acceptance, in the accepting session:

The document marker changes from

> Project Document — v1.32, November 2026

to `Project Document — v1.33`, with the month of acceptance. The current-revision paragraph, which
begins “Current revision. v1.32 (2026-11-30) — decision 0063 runs Phase 10 exploration”, is kept
verbatim except that its leading label becomes `Prior revision.`. The new current-revision
paragraph, with the acceptance date in place of the bracket, is:

> Current revision. v1.33 ([date]) — decision 0064 adds a fifth named LibbrechtKinetics surface policy, `balance-hv-facet-v7`, as an explicit choice on the float64 CPU oracle: each boundary pixel keeps the smoother's value less a kinetic sink over its facet area, so the vapor the field gives up there is the pixel's kinetic demand, and the flat prism facet uses this lattice's row spacing. `legacy-v3` and aggregate v4, v5 and v6, the runner default, the Phase 6 registration, existing checkpoint meanings, archived evidence and the GPU path are unchanged. The policy is used only under protocols committed in the program plan, first its known-answer rows, and carries no validation label. The Phase 10 completion criterion and the Phase 7 hold are unchanged. Phase 11 is not opened.

### Section 3.2, Phase 2b: the seam

The paragraph that begins “The seam, which is the real work of this phase” remains verbatim. This
paragraph is added directly after it:

> Boundary-pixel balance policy (added v1.33, decision 0064). A fifth named surface policy, `balance-hv-facet-v7`, may be selected explicitly on the float64 CPU oracle. It keeps the classification, kinetics, noise coupling, fill field, clipping record, hole-fill rule, sweep order and dual convergence of `aggregate-hv-g1h1-v6`, with the aggregate v5/v6 divergence identity and drift bound of §2.4, and replaces the opposing-pixel boundary value: each boundary pixel keeps the reflecting smoother's candidate value less a kinetic sink over its facet area, `sigma_b = sigma_cand/(1 + (3/14)·A_b·alphaHK·Δx/X_0)`, and fill advances by `A_b·alphaHK·v_kin·sigma_b·Δt/Δx`, so `H_b = 1/A_b`. `A_b` is 1 on `[01]` and `2/sqrt(3)` on `[20]`, derived from this lattice's geometry, whose prism rows are `sqrt(3)/2` of the cell spacing apart, and 1 on other configurations as a labelled choice; all are P4. The unit factors that the physical-units and seam paragraphs above call the source's and cited are stated by the source for a grid spacing equal to its prism-terrace spacing; on this lattice they give a flat prism facet 0.866 of `alphaHK·v_kin·sigma_b`, and the values here match the source's stated convention on both flat facets. Under this policy each boundary pixel's per-sweep exchange equals its kinetic demand by construction. That is a property of the field solve and not a vapor-loss = ice-gain claim: only placed fill advances ice, saturation excess is recorded but unapplied, and hole filling stays separately ledgered. `legacy-v3` and aggregate v4, v5 and v6 keep their laws, bytes, checkpoint meanings and evidence; the runner default, the Phase 6 registration and the GPU path are unchanged; version-2 final snapshots may name the new policy, existing resume formats and the experimental options of decisions 0055 to 0059 do not carry it, and timeline events are refused under it until separately decided; results are never compared across surface policies silently. The policy is a numerical closure, used only under protocols committed in the program plan, first its known-answer rows and then any growth run only from a registered roster with a matched v6 control, and earns no validation label.

### Section 2.4: one sentence scoped

The sentence

> Local boundary-replacement deltas may have either sign because the field is a potential; they are never called uptake or deposited.

becomes

> Under `legacy-v3` and the aggregate policies, local boundary-replacement deltas may have either sign because the field is a potential; they are never called uptake or deposited. Under `balance-hv-facet-v7` a local delta is the pixel's kinetic sink for that sweep and is not negative for a positive candidate; it is still never deposited (v1.33, decision 0064).

### Section 2.5: the last clause scoped

The sentence

> Its exact v1 claim is narrower than continuous vapor-loss = ice-gain equality: only placed fill advances ice, saturation excess is recorded but unapplied, and signed numerical surface exchange versus computed demand is a measured discretization diagnostic, never an identity (v1.4–v1.7, decisions 0006 and 0009).

becomes

> Its exact v1 claim is narrower than continuous vapor-loss = ice-gain equality: only placed fill advances ice, saturation excess is recorded but unapplied, and, under `legacy-v3` and aggregate v4, v5 and v6, signed numerical surface exchange versus computed demand is a measured discretization diagnostic, never an identity (v1.4–v1.7, decisions 0006 and 0009). Under `balance-hv-facet-v7` each boundary pixel's per-sweep exchange equals its kinetic demand by construction, which is a property of the field solve and still narrower than vapor-loss = ice-gain equality (v1.33, decision 0064).

### Charter clauses this record touches or relies on, otherwise unchanged

Section 2.4, of the convergence identity and of the interface step:

> Aggregate-v5 and aggregate-v6 compare that exchange with far-field injection plus the independently metered signed change created by the float64 reflecting smoother before boundary replacement and shell clamp; exact arithmetic makes that third term zero, while the actual float64 term prevents harmless stencil roundoff from becoming a relative floor at weak cold exchange (decisions 0013 and 0023).

> Physical time enters only through the interface update, bounded separately by the fill-CFL on the geometry-adjusted per-boundary-pixel kinetic increment defined by the recorded surface policy (see Phase 2b; decision 0009).

The first names only v5 and v6; the added paragraph says the new policy uses their identity and
drift bound. The second covers the new policy as written.

Section 2.5, the sentences before the one scoped above:

> Coupling: the surface is one boundary condition, not two mechanisms — the monograph derives the continuous vapor flux balance and `v_n = alphaHK·v_kin·σ_surf` together (a Robin condition). The discrete solver therefore owns the field boundary condition, kinetic demand, and placed fill in one `SurfaceOperator`; running G–G's freezing transfer alongside it would double-count.

These hold for the new policy.

Section 3.2, Phase 2b:

> Physical time attaches to the interface update, bounded by the fill-CFL on the per-cell kinetic increment `alphaHK·v_kin·sigma_b·Δt/(H_b·Δx)` under the recorded surface policy. `aggregate-hv-g1h1-v5` retains v4's surface physics: `[01]` basal and `[20]` prism are aggregate boundary pixels with the source's `H_b = 1`; the same unit value on other configurations is an explicit P4 simplification (v1.7, decision 0009).

> The v1.4 per-contact expression `[(2/3)·n_T + n_Z]·alphaHK·v_kin·sigma_face·Δt/Δx` remains only the executed `legacy-v3` policy, because correcting its broad prism from `[10]` to `[20]` exposed a `4/3` normal-speed conflict.

> The self-consistent boundary value `sigma_b = sigma_opp/(1 + alphaHK·G_b·Δx/X_0)` defines the numerical boundary condition and the kinetic rate; `[01]` basal and `[20]` prism use the cited `G_b = H_b = 1`, and fill advances by `alphaHK·v_kin·sigma_b·Δt/(H_b·Δx)`. The signed relaxation exchange is a separate numerical diagnostic, not physical uptake. The complete coupled choice is a versioned surface policy in every forward LK checkpoint.

> Accumulation is deterministic; stochasticity enters only through the single labeled noise dial — GGThreshold slows diffusion, LibbrechtKinetics slows `alphaHK` identically on boundary condition and growth — never through stochastic rounding.

These stay verbatim as the record of the aggregate policies; the third begins its paragraph's
account of “The forward reference implementation (v1.7, decision 0009)”, which scopes it. The
phrases “the source's `H_b = 1`” and “the cited `G_b = H_b = 1`” omit the condition the source
attaches to those values. They are not rewritten; the added paragraph, which follows the seam
paragraph and names both, states the condition and what it costs on this lattice.

Section 3.2, Phase 6 protocol freeze, which lists “the named surface policy” among the frozen
controls and ends:

> Any post-freeze edit to parameters or protocol requires a logged ADR and invalidates prior sweep evidence for a replacement gate — the full sweep re-runs before replacement evidence is admissible. Historical executed measurements and their bytes remain valid records of what the superseded protocol produced; they are not silently upgraded to the replacement gate.

Phase 6 is not edited: it stays registered on v6 and this record starts no sweep.

Section 3.2, Phase 10:

> Continuation uses the already accepted experimental seams and preserves ordinary operators and checkpoint meanings. A new scientific intervention, source acquisition, provider contact or gate still needs the plan amendment or ADR required by its governing contract.

> All exploratory outputs remain development evidence, with no physical identification, held-out credit or quantitative-validation promotion.

> From 2026-11-30 to 2027-01-31 the exploration runs as one bounded program under its committed plan: closed-form known-answer tests of the oracle's vapor transport; opt-in accelerated relaxation and event stepping, accepted by stated tolerance while the default path, existing checkpoint meanings and archived evidence stay unchanged; the axisymmetric reference solver of §3.1; and development comparisons of the published kinetics with the Phase 8B levitation, supported-plate and needle records, each admitted by a recorded fairness check or dropped by name.

> A verification harness outside the runner may use the solver's test-only hooks solely for the closed-form transport cases; those artifacts carry no claim about attachment kinetics, morphology or agreement with measurement.

A named policy is not one of “the already accepted experimental seams”, and it is not among the
program's four elements, which is why it needs this record: it enters the program as the repair
its G2 rule allows, by this record and a plan amendment (WP1b). Re-running K1 to K4 under the
policy stays inside “the closed-form transport cases”. The concave bodies have no closed form,
so they are checked in unit tests and not through the harness. The August package's sentence
“`GGThreshold` and `LibbrechtKinetics` remain unchanged; C0V may verify but not amend their
scientific contracts.” governs that completed package only, as the charter says of it: “The
following scope, isolation and Done-when govern the completed August package only; they do not
define the current exploration endpoint.”

Sections 3.1 and 3.3:

> Determinism scope (added v1.2). Bitwise reproducibility is claimed only for the oracle pinned to one engine (Node/V8): the JS spec does not guarantee bit-identical Math.exp/Math.pow across engines, and LibbrechtKinetics leans on exp().

> The GPU solver is validated against the CPU oracle with tolerance comparisons (f32 vs f64) on identical seeds. Debugging physics in WGSL is miserable; debugging it in inspectable TypeScript is merely hard. Never port ahead of the oracle.

> Never physics ahead of the machinery. Phase 2a is gated before any Libbrecht equation is written, exactly as the CPU oracle is gated before any WGSL is written. A physics bug on top of an unproven lattice is two bugs wearing one coat.

> Results are never compared across far-field boundary conditions silently (added v1.2); the checkpoint metadata carries the condition precisely so this is checkable by tooling.

> No UI label ever claims more physical confidence than the applicable executed validation gate has earned over its named domain.

The policy is run against itself bitwise on the pinned runtime and against v6 by stated
tolerance only. Its acceptance on closed-form transport comes before any growth run, in the order
the third clause sets. The surface-policy rule of Decision item 5 follows the pattern of the
fourth.

## Consequences

What this buys, if the acceptance criteria are met:

- The vapor field near the crystal is depleted by the crystal's kinetic demand, on every
  geometry. Today's field takes 1.27 to 1.68 times the credit on the 34 rows (the inverse of the
  ratio above), which matters most where parts of a crystal compete for vapor.
- Both primary facets follow the surface law the model is given; in the probe, with a constant
  coefficient, at rest and in motion. Today the prism facet runs at 0.866 of
  `alphaHK·v_kin·sigma_b` at its own boundary value and, in the probe, at 0.75 to 0.83 of the
  sharp-surface speed.
- A one-cell gap stops being a vapor sink that never fills, and no boundary value adds vapor.
- The monopole shell is fed the rate the field actually delivers.
- G2's worst band changes from stop to recorded, by forecast F19.

What it costs and risks:

- **G2 still does not pass, and WP8 stays closed.** By F19 the worst band is recorded, and by
  F24 the harness's verdict reads `domain-change-above-one-point`. Under the plan every later 3D
  result then carries the recorded error, +5.0% and +8.2% at the two probed marks, and WP8,
  which opens only when G2 passes, stays closed unless the maker amends that condition.
- **The remaining offset is where the kinetic condition sits, and that placement is a modelling
  choice the maker is being asked to make.** The rule puts the condition at the centre of the
  first vapor row, half a row outside the attached faces. A static row compares that with a body
  made of the attached cells alone, which is the start of a fill cycle; during the cycle the
  ice surface crosses the whole row. For a flat facet with a constant coefficient each row's
  fill time equals the time a sharp surface takes to cross it, not only on average over many
  rows: the reciprocal of the planar speed is linear in the surface position, so the crossing
  time equals the fill time evaluated at mid-row. With a coefficient that depends on
  supersaturation the same holds to second order. The probe's moving facets show the constant
  case: lattice time over reference is 1.000000 on both facets at all three coefficients under
  this rule, and 1.008 to 1.026 with the condition on the face.
  On the results page of K1 to K4, moving the reference ball out by 0.44 to 0.45 cells accounts
  for 88% to 91% of the free-space error of the perfect-absorber balls and 77% to 78% at
  `alphaHK` 1. In the probe the face-placed variant brings the two probed marks to −1.1% and
  −1.0%. So at the probed marks most of the offset is this half-row. For a flat facet it is the
  difference between a snapshot at the start of a fill cycle and a growing surface; for curved
  bodies and for production kinetics that reading is untested until K5.
  The probe's growing balls do not add to this. Their field never sees the fill fraction, as
  the oracle's does not, so each run's rate against the sphere law at equal volume is its
  static reading times a fill-volume factor the rules nearly share (0.914 to 0.918 at
  `alphaHK` 0.1). At 0.1 this rule reads −4.9% and the face-placed variant −9.6%; at 1 this
  rule reads +7.9% and roughens while the face-placed variant reads −6.6% and stays compact.
  Neither pair isolates placement. K5 under WP3 is the first test on the oracle.
- **Rounded surfaces at slow kinetics stay inexact, and do not converge.** One facet area per
  boundary pixel under-measures a tilted surface. A geometric count on lattice balls credits
  0.955, 0.918, 0.906 and 0.898 of the equal-volume sphere's area at radius 12, 24, 48 and 96.
  The flux error is that deficit times the share of the resistance that is kinetic,
  `1/(1 + alphaHK·R/X_0)`: about −3% at radius 12 and `alphaHK` 0.01 in the probe. Under grid
  refinement at fixed physical size the share stays put while the deficit settles near a
  tenth, so the error tends to about −10% of that share and not to zero. The source says the
  same of its own factors off the facets. Production kinetics give rough pixels a unit
  coefficient, where the area matters less; that case has not been run.
- **The prism facet speeds up against v6**, by 1.20 to 1.33 times in the probe's moving facets
  and by 1.155 in the kinetics-limited limit, so the balance between the two facets moves.
  Every number measured under v4 to v6 stays what it is and does not transfer; morphology under
  the new policy is new development evidence. Growth runs also take more interface steps,
  because the largest fill rate rises by up to `2/sqrt(3)`.
- **The warm lead was measured where v6 is least trustworthy.** Central filling and the
  width-3 against width-4 split were measured under v6 in openings a few cells wide, where this
  record finds dead pixels, added vapor and a slow prism facet. Whether the lead survives the
  new policy is open. A matched re-run of one registered case under both policies, registered
  in the plan, should come before any further claim is built on it; this record does not
  authorize it.
- **Production kinetics, growth in time and openings a few cells wide are untested.** The 34 rows
  are static, convex and constant-coefficient. Zero-coefficient `[10]` pixels stop being pinned
  to their opposing value and become ordinary vapor cells, which changes the field around tips.
- **A lattice ball at `alphaHK` 1 is not a sphere test.** In the probe it roughened under the v6
  arm and under this rule: while the attached volume grew 3.5 times, the boundary area ended at
  2.3 and 2.0 times a compact ball's. The v6 figure is inflated by dead pixels that the oracle's
  hole-fill rule would recover. The face-placed variant stayed compact (1.14), with an
  effective coefficient of 0.45 at that setting (0.49 on `[20]` pixels). A diffusion-limited
  body with no surface energy is expected to roughen. A probe observation, recorded for K5's
  design.
- **One more policy to maintain**, and a wider chance of comparing across policies; the recorded
  name is the defense. Adding the name edits `core/src/libbrecht.ts`, whose bytes many provenance
  records carry; those records stay true of the commits they name. The retired radial packet of
  the August package pins that file's live bytes, and this record does not reopen it. If any
  existing check fails on that edit, the work stops and returns to the maker.
- **About a week**, which is the repair the G2 rule allows: the protocol and spec in one session,
  the implementation and tests in one or two, 5 to 10 core-hours of rows, then the page and
  review. WP3 and the axisymmetric solver do not wait for it.

What it forecloses: nothing permanently. v6 stays available and remains the control.

## Alternatives considered

- **Carry the bias.** Accept G2's reading, keep v6, and attach the growth error to every 3D
  result. It costs nothing now. It leaves a field that takes 1.27 to 1.68 times what is credited
  on convex bodies, a prism facet that moves at 0.75 to 0.83 of its speed, and dead one-cell
  gaps, in the part of the program whose lead lives in openings a few cells wide. This is the
  alternative if the record is rejected.
- **Credit what the field removes, and keep the v6 boundary value.** Growth then equals today's
  transport total. That reads well at fast kinetics and +19% to +47% high on the base-domain
  balls at `alphaHK` 0.01, because the opposing-pixel value draws vapor through every open bond
  whatever the coefficient. On a flat prism facet it is the `4/3` factor decision 0009 rejected,
  and a dead gap would fill at a perfect-absorber rate. The coefficient would no longer set the
  rate.
- **Correct only the prism factors inside the opposing-pixel law** (`G_b = H_b = sqrt(3)/2` on
  `[20]`). Exact on both flat facets in the probe, and the smallest change. It leaves edges,
  steps, gaps and added vapor as they are. In the probe the marked block's growth error moves
  from −24.1% to −10.5% and the marked ball's from −31.6% to −26.8%, with their transport within
  0.2 points of today's; growth stays at 0.65 to 0.83 of transport on the eleven rows; and the
  groove's 108 dead pixels still remove 2.52 units at `alphaHK` 0.01 with no credit.
- **One basal-face area on every pixel** (the balance law with `A_b = 1`). Balanced everywhere,
  with no class dependence at all. The flat prism facet then runs at 0.866 of the surface law at
  its own boundary value, and a moving one takes 1.00 to 1.11 times the reference time in the
  probe. Kept as the fallback if the maker prefers the literal `H_b = 1`.
- **Area summed per contact** (`n_Z + n_T/sqrt(3)`). Exact on both flat facets, and +29% to +32%
  high on the probe's balls at `alphaHK` 0.01, because a staircase has more face than the
  surface it stands for.
- **Put the kinetic condition on the cell face** (the half-row diffusion path in series). The
  eleven static rows read −4.0% to +2.6% in the probe, the two marked ones −1.1% and −1.0%, so
  the five-percent marks would probably pass; K4 was not probed under any candidate. A moving
  flat facet then runs slow, because the condition sits at the start of each row's cycle: by
  `alphaHK·(h/2)/(X_0 + alphaHK·D)` per row of spacing `h` at distance `D` from the far
  plane, which is 0.8% to 2.6% over the probe's twelve rows. With `D` near the radius of a
  ball that is about 4% at radius 12 and `alphaHK` 1, an estimate from the formula and not a
  run. That is the size of this policy's static offset at the same mark, with the other sign.
  So the choice is which reference governs, a body at rest or a growing one, and not a large
  error against a small one. The maker may prefer the face: it would probably pass the static
  marks, at the price of that lag in growth. A version that follows the fill fraction is a
  larger change with a singular limit near a full cell.
- **Register both placements as arms and report both.** Not proposed: the static rows compare
  with the attached body alone, and on flat facets with a constant coefficient the moving
  facet favours the centre. Curved bodies and coefficients that depend on supersaturation are
  untested until K5. A second arm would cost about the same row hours and give the maker both
  G2 readings; the maker may ask for it.
- **Restore `legacy-v3`'s per-face ghost.** Its sink tracked its demand to about 1% on the
  pinned grid, but its planar fixed point and its `4/3` prism factor are the faults decision
  0009 recorded, and the working rules forbid restoring it to the aggregate path.
- **An experimental option on v6 in place of a named policy.** The existing options (decisions
  0055 to 0059) each kept the boundary and fill pair; this change replaces it, and decision 0009
  makes that pair part of the policy a checkpoint names.
- **Wait for the axisymmetric solver and leave the 3D oracle as it is.** That solver cannot
  represent six-fold structure, and its cross-check against the oracle (V5) would be read
  against a biased growth total.

## Authority this record does not supply

- **Nothing before acceptance.** A proposed record authorizes no code, protocol or run.
- **The protocol.** Item 7 fixes the criteria; the roster amendment, harness changes and commands
  are committed in the plan before the first row.
- **Resume, timeline events and campaigns under the new policy.** Each needs its own decision.
  The resume formats are bound to v6, and no run over an hour starts without a resume decision
  or independently terminal stages.
- **Event stepping and the rough-site repair.** Decision 0063 still requires a separate record
  for each before any WP3 stepping code; this record is neither.
- **A GPU port, a change of default, or any Phase 6 or Phase 7 work.**
- **Any statement about nature.** The policy is a numerical closure checked against closed-form
  transport. It is not a new attachment law, not a source-faithful geometry beyond the two flat
  facets, and not validation.
- **Reinterpreting executed evidence.** Results under v4 to v6 keep their records and labels.
  Whether completed evidence should carry a note about the growth bias is a separate question
  for the maker.
- **Texts that repeat the unconditioned unit factors or the aggregate-only warnings.** If this
  record is accepted they are qualified in the same session: `docs/attachment-kinetics.md`
  (§4.2, the §4.4 summary, components 2, 3 and 4, and test 2), `docs/monograph-review.md`
  section 1, `docs/education/chapters/21-the-seam.html`, and the two numerical warnings of
  `AGENTS.md` quoted above, which need a line for the new policy. If it is rejected, finding 2
  still needs a home.
- **A source-currency freeze.** The monograph's print edition and the 2013 journal paper were
  not read. The proposed areas rest on this lattice's geometry; the source reading of finding 2
  rests on arXiv:1910.06389v2 and arXiv:0807.2616v1 and is corroboration.

## Review of this draft

One non-author review and a bounded follow-up, 2026-11-30, before the draft was committed. Five
reviewers on Claude Opus 5.5, a different model from the author (Claude Fable 5.2), with no
shared context: derivations, quotations and authority, numbers, the probe's code, and an
adversarial reading. Each substantive finding went to a separate challenger on the same model,
up to six per reviewer; three of the adversarial reviewer's findings were not challenged. The
record of all 40 findings of the review and all 27 of the follow-up, with what was done about
each, is [`review.md`](../../evidence/phase10-closure-design-probe-v1/review.md).

- *What they re-executed.* Their own flat-facet script, which matched the probe to the printed
  digits. A rebuild of every number in the record, the probe page and the plan and progress
  edits from the raw probe files and the registered table. A re-run of the flat-facet probe and
  one static body, identical by hash; of two more static bodies, by value; and of three
  growing balls through an instrumented copy whose summaries were bit-identical. Every
  quotation by script. The monograph pages and the 2008 paper pages, read again. One reviewer
  also drove the solver itself, with its test hooks, on the concave bodies in a scratch script
  and reported the probe's control arm matching within 3.2e-9 in transport and 1.1e-15 in
  growth. That run is outside the named harness of decision 0063 item 4, nothing of it is
  retained, and it is not evidence.
- *What they found.* No number wrong beyond two minor imprecisions and one overstated
  characterisation, since corrected; no broken quotation; no error in the algebra. Two
  blockers, each judged partly right by its challenger: the first draft rested the placement of
  the kinetic condition on a growing ball that adds no independent information and left out the
  run that cuts the other way; and its acceptance criteria could not fail. Fourteen significant
  findings, among them forecasts that covered rows the probe had already run, a gate reading
  that did not match the harness's verdict field, a charter that would have contradicted
  itself, and consequences left unsaid (WP8, the warm lead).
- *What changed.* The moving-facet probe and the area count were added and the placement
  argument rebuilt on them; item 7 was split into checks and tests, with an absolute bound and
  a list of what is accepted untested; the forecasts were restricted to unprobed rows; two
  charter sentences are now scoped; the consequences for WP8 and the warm lead are stated; the
  probe folder and the review record were pinned in the evidence manifest.
- *A bounded follow-up.* Three checkers on the same model then read only the repairs: the
  placement evidence, the acceptance tests and forecasts, and the charter text and quotations.
  One re-derived the moving-facet result and matched all 24 cases with a solver of its own to
  1e-12. They found no blocker and judged the two blockers resolved or partly resolved, with
  nine significant and eighteen minor corrections of scope and wording, all applied: the
  placement claims are scoped to flat facets with a constant coefficient, the face-placed
  alternative's lag is given at the scale of the marks, the prism area is listed as untested
  by the rejecting tests, and the proposed charter limit now matches Decision item 8.
- *Not reviewed.* The edits made after the follow-up. No third pass was run.

## Acceptance record (2026-11-30)

The maker accepted this record as written. At acceptance only the Status and Charter-impact
lines were rewritten and this section was added; Context, Decision, Forecasts, the charter
wording, Consequences, Alternatives and the limits read as they did at `f30c521`.

- **Name.** `balance-hv-facet-v7` is final as of the protocol commit.
- **Charter.** v1.33, applied by script from this record's own quoted text, with `November 2026`
  in the marker and `2026-11-30` in place of the bracketed date. One placement was left open by
  the record: the Phase 2b block is a run of one-line paragraphs with no blank lines between
  them, so the new paragraph is the line directly after the seam paragraph. A check confirms
  that the four accepted texts are in the charter and that the three texts they replace are
  gone and were present at `f30c521`.
- **Specification.** `docs/attachment-kinetics.md` gained the scheme and the derivation of
  `3/14` (§4.4, component 3), the fill rule (component 4), tests 8 to 11 (component 6) and one
  paragraph in §4.4's summary; §4.2, components 1 and 2 and tests 2 and 7 are qualified. No
  existing sentence about `legacy-v3` or aggregate v4, v5 or v6 was removed.
- **Other texts qualified in the same session.** `docs/monograph-review.md` section 1, the
  definition of the fill-geometry factor in `docs/education/chapters/21-the-seam.html`, and the
  two numerical warnings of `AGENTS.md`, each with a short addition and no deletion.
- **Protocol.** “WP1b protocol” in the program plan, committed with these texts and before any
  solver code. It copies Decision item 7 verbatim and says how each criterion and each forecast
  mark is computed.
- **One expectation of this record did not survive the repository.** Consequences says that
  adding the name edits `core/src/libbrecht.ts`, and names provenance records and the retired
  radial packet as holders of that file's bytes. A read-only map made before any code found a
  third holder: the frozen Phase 9 M-F/M-K2 protocol lists the file as an entry artifact, and
  `runner/test/phase9-mf-mk2-model.test.ts` rehashes the live file against it. One added byte
  would fail that test, and this program may not edit a Phase 9 protocol. So the file is not
  edited. The name, guard and predicates are registered in a new core module that wraps the
  executed ones, and no existing test or pin changes. Nothing in the Decision depends on which
  file holds the name; Decision item 7's stop rule is kept by not making the edit it guards.
  The protocol's item 0 holds the detail.
- **Three additions the record did not list, registered in the protocol.** The runner's command
  line refuses the policy until a growth roster exists (Decision item 8 and the charter allow a
  growth run only from one); a known-answer row's saved stage names its policy; and one unit
  test shows that the new policy does not run `aggregate-hv-g1h1-v4`'s arithmetic under another
  name. Each can be removed without touching the rule.
- **Still open, as the record says.** Where finding 2 leaves completed evidence: no executed
  result is relabelled, and whether completed evidence should carry a note about the growth
  bias stays a question for the maker.

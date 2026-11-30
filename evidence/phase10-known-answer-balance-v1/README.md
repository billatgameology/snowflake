# The 3D oracle under the balance surface policy: one total against known answers

Phase 10 two-month program, work package WP1b: the known-answer cases K1 to K4 of WP1 run again
under `balance-hv-facet-v7`, the opt-in surface policy of
[decision 0064](../../docs/decisions/0064-add-boundary-pixel-balance-surface-policy.md), and read
by the acceptance criteria that record fixed before any run. **Numerics verification with test
hooks**: not evidence about attachment kinetics, morphology or agreement with measurement, and no
validation. Every number here is computed from [`table.json`](table.json) and
[`acceptance.json`](acceptance.json), which are recomputed from the row files in [`rows/`](rows),
and compared with the committed v6 results in
[`../phase10-known-answer-v1/`](../phase10-known-answer-v1/README.md). The method, the checks and
the commands are in [`notes.md`](notes.md); the non-author review is in [`review.md`](review.md).

## Result

Under v6 the oracle keeps two totals: the vapor the converged field delivers to the crystal
(transport) and the growth the interface update credits (growth). Across the 34 rows growth was
0.60 to 0.79 of transport. Under the new policy each boundary pixel's sink is its own kinetic
demand, so the two totals are one number. On all 34 rows growth over transport is within 1.8e-9
of 1. That equality is a property of the rule; it is read here as a check of the code and never
as a result.

**The three criteria that could reject the rule are met** (decision 0064, item 7):

| Criterion | Registered test | Reading |
|---|---|---|
| (a) no regression of the field | each row within its v6 transport error plus 0.5 points | 34 of 34 rows; every row is in fact closer to its reference than its v6 transport total was. The record calls (a) a guard, not an accuracy test |
| (b) absolute bound | the twelve finite-kinetics balls of radius 12 and 24 within 10% | largest 5.59% (`k1-ball24-a0p01`, -5.592%) |
| (c) registered trend | magnitude falls from radius 6 to 12 to 24, at `alphaHK` 1 and as a perfect absorber | +9.94%, +5.00%, +2.86% and +11.34%, +5.94%, +3.48% |

The protocol's preconditions held: all 34 rows scored, none refused or missing, references,
bodies and conditions bit-identical to the v6 table. Which policy later work runs under is
the maker's to decide (decision 0064, item 8).

**G2, read by its registered rule, no longer reads stop. It is not a pass either.** At the six
marks the single total is +4.3% to +8.2% from its reference, so the worst band is *recorded*.
Two K4 pairs change by more than one point, so the verdict is
`domain-change-above-one-point`. The record's forecast F24 said this before any run. WP8 stays
closed unless the maker changes the condition that opens it; the maker reads G2 again.

| Marked row (sizes in cells) | v6 transport | v6 growth | Balance policy, one total | Band | In free space |
|---|---|---|---|---|---|
| ball, radius 12, `alphaHK` 1 at 1 atm | +7.0% | -31.6% | +5.004% | recorded, by 0.004 points | +3.5% |
| oblate spheroid 32:8, perfect absorber | +4.3% | -27.8% | +4.3% | pass | +2.5% |
| prolate spheroid 8:32, perfect absorber | +5.9% | -30.2% | +5.9% | recorded | +4.4% |
| hexagonal plate (25, 13), perfect absorber | +4.3% | -18.2% | +4.3% | pass | +2.4% |
| hexagonal block (7, 15), perfect absorber | +8.2% | -24.1% | +8.2% | recorded | +5.2% |
| hexagonal column (7, 61), perfect absorber | +4.9% | -25.2% | +4.9% | pass | +3.5% |

"Pass", "recorded" and "stop" are G2's bands: up to 5%, 5% to 10%, above 10%. Under v6 every
mark read stop on its growth total. The last column is the row's error rescaled to free space
with its own cavity term, as on the WP1 page: a transform, not a second measurement.

## What the rows show

1. **The growth deficit is gone, and on perfect absorbers the field barely moves.** On the 16
   perfect-absorber rows the single total is the v6 transport error less 0.010 to 0.071 points.
   WP1 accounted for 88% to 91% of the perfect-absorber balls' free-space error, and 77% to 78%
   at `alphaHK` 1, as a half-cell offset of the first vapor layer. This package does not test
   that again, and for the spheroids and prisms it is an inference. For the three balls the error
   reads +11.3%, +5.9% and +3.5% in the cavity; rescaled to free space it halves as the radius
   doubles: +8.3%, +4.1%, +2.1%.
2. **At finite kinetics the field itself changes, and its error drops.** On the 18
   finite-kinetics rows the new total is 0.94 to 43.30 points closer to the reference than v6's
   transport total. These rows show the effect; they do not isolate its cause.

   | Ball radius | `alphaHK` 1 | `alphaHK` 0.1 | `alphaHK` 0.01 | perfect absorber |
   |---|---|---|---|---|
   | 6 | +9.9% (+14.0% / -30.4%) | +6.6% (+27.9% / -18.3%) | +3.7% (+47.0% / -4.5%) | +11.3% (+11.4% / -33.5%) |
   | 12 | +5.0% (+7.0% / -31.6%) | +1.7% (+13.8% / -23.3%) | -3.0% (+28.3% / -11.8%) | +5.9% (+6.0% / -34.2%) |
   | 24 | +2.9% (+4.0% / -32.6%) | +0.2% (+7.9% / -25.9%) | -5.6% (+19.5% / -16.0%) | +3.5% (+3.5% / -35.0%) |

   Each cell is the balance policy's single total, with v6's transport / growth in brackets,
   all against the same reference in the same cavity.
3. **Slow kinetics does not converge with size.** At `alphaHK` 0.01 the error goes +3.7%,
   -3.0%, -5.6% from radius 6 to 24: it changes sign and grows. The record said in advance it did
   not expect convergence with resolution on rounded surfaces at slow kinetics. Within (b)'s
   bound this is a carried error, not a rejection.
4. **Domain size (K4).** The single total changes by under one point in 10 of 12 pairs; under
   v6, 6 of 12 pairs met that for both totals. The two pairs above it are the block (7, 15),
   -1.32 points (v6 transport -1.33), and the radius-6 ball at `alphaHK` 1, -1.005 points.
   Rescaled to free space, every pair changes by 0.04 points or less. That includes the three
   `alphaHK` 0.01 pairs that changed by 0.10 to 0.19 points under v6. That is consistent with
   the WP1 page's reading, that a fixed-value shell amplifies a fixed offset. It is an
   inference, not separately tested.
5. **The implementation reproduces the design probe.** On the eleven rows the probe ran before
   the protocol, the oracle's single total equals the probe's to 1.8e-9 of the reference. That
   is a check of the code; the probe is a copy of the stencil, not the oracle.

## Forecasts, marked by the rules fixed before any run (decision 0064; WP1b protocol item 8)

| # | Forecast | Outcome |
|---|---|---|
| F18 | On the 23 unprobed rows growth over transport is 1 to within 1e-6 | **Hit**: largest deviation 1.3e-9 |
| F19 | Oblate 32:8, plate (25, 13) and column (7, 61) within 5%; prolate 8:32 between 5% and 10%; worst band recorded | **Hit**: +4.26%, +4.29%, +4.87%; +5.92%; recorded |
| F20 | Each of the ten unprobed perfect absorbers is its v6 transport error less 0.00 to 0.15 points | **Hit**: 0.010 to 0.048 points |
| F21 | Ball radius 24, `alphaHK` 1: +2.5% to +3.4% | **Hit**: +2.86% |
| F22 | `alphaHK` 0.1: radius 12 at +1% to +5%, radius 24 at -1% to +3.5% | **Hit**: +1.72% and +0.21% |
| F23 | Ball radius 24, `alphaHK` 0.01: -9% to -2% | **Hit**: -5.59% |
| F24 | K4: at least nine pairs under one point, the block (7, 15) pair not, verdict `domain-change-above-one-point` | **Hit**: 10 of 12; block -1.32 points |
| F25 | In unit tests on a pit and on grooves one and two layers thick, no boundary pixel has negative exchange and none removes vapor without credit | **Hit**: the identity tests on all four bodies and the per-body fill checks pass in the exact full suites at `c47bf12` and `c3f2512` |
| F26 | (growth in time, K5) | Open until K5 |

The marks of F18 to F24 come from [`acceptance.json`](acceptance.json). These forecasts were
written with the design probe's numbers for eleven rows in hand, and the rows they speak about
are the other 23. All seven hit; that agreement is with the probe's trends, not with an
independent theory.

## What this means for later 3D results

This section is this record's reading, not a measurement.

- If the maker adopts the policy for later 3D work, a 3D result carries one error instead of two.
  At the marked resolutions that error is +4.3% to +8.2% here, about v6's transport error. At
  `alphaHK` 0.01 on rounded bodies it is -5.6% at radius 24 and does not shrink with size.
- G2's verdict by its registered rule is `domain-change-above-one-point`. That is not a pass, so
  WP8 stays closed unless its opening condition is amended.
- The record leaves these untested: production kinetics; growth in time (K5 under WP3 is the
  first test); concave bodies and openings beyond the identity; finite kinetics on prisms,
  which have no reference here; and the prism area itself. None of (a) to (c) tells `2/sqrt(3)`
  from 1, so that value rests on the record's derivation and the probe's flat-facet runs. The
  record also did not expect convergence with resolution on rounded surfaces at slow kinetics;
  the `alphaHK` 0.01 balls are now a measured instance of that.
- Agreement on static rows says how close the field comes to the reference body. It is not
  evidence that the policy's placement of the surface is the more physical one: the record warns
  that static rows compare with the attached body alone.
- Every earlier result under `aggregate-hv-g1h1-v4` to `v6` keeps its own meaning, and nothing is
  compared across policies without saying so.

## Limits

- Static solves of convex bodies only. The interface never moves, constant coefficients stand in
  for kinetics, and every row uses one domain shape, -15 C and 0.35 µm cells.
- The references are WP1's, reused bit for bit, so WP1's limits on them hold. Their statistical
  error is up to 0.12% and they share random numbers. The reference body is a convention.
  Another convention would move each row's reference by a fraction of a cell, and its error by
  the corresponding relative amount, which differs from row to row; this record did not test
  that. It would not change the agreement of the two totals.
- The longest row, `k1-ball24-a0p01-k4`, took 60.6 minutes, over the one hour the record names
  for runs without a resume decision. The protocol reads that rule as met for static rows by the
  recorded restart proof. Each row saves its field every five minutes, and the proof shows a
  killed row resuming from its saved field bit-identically
  ([`resume-proof.json`](resume-proof.json)).
- The rows ran on a shared host beside the producer process of the long-running exploration
  batch. Wall times include that contention; the results do not depend on it.
- The implementation was reviewed by a non-author before the rows ran (part 1 of
  [`review.md`](review.md)). This page was written on a different model from the implementation,
  because the maker switched the session's model after part 1. It was reviewed by a third model
  (part 2), and the fixes made after that pass were not reviewed again.

# Published attachment kinetics on a sphere against sixteen levitation histories

Phase 10 two-month program, work package WP2, gate G1. Development evidence only: no validation,
held-out or physical-identification credit. Every number is copied from [`table.json`](table.json);
the non-author review is in [`review.md`](review.md), and the fairness check, the numerical
checks and the reproduction commands are in [`notes.md`](notes.md).

## Result

With nothing fitted, the published M1 kinetics on a sphere score **43.61** (all-basal surface) and
**29.55** (all-prism surface) on the six registered levitation histories. Vapor diffusion and heat
conduction alone score **87.45**. The plan's rule for gate G1 was: from 20 to 50 the cold regime
becomes a named lead, under 5 the forecast is wrong, at 87 or above check the comparator. Both
scores are in 20 to 50 at the stated central conditions. That reading is not robust: moving the six
histories by one stated supersaturation or starting-radius range puts M1 prism at 17.0 to 17.5 or
M1 basal at 63 to 72. The reconciliation below also limits how much of the improvement can be
read as surface kinetics.

**Terms.** The score is Phase 9's, unchanged: per history, the mean squared difference between
predicted and observed mass ratio (mass over starting mass) on whole seconds up to 499 s, then the
plain mean over histories. Lower is better; particles here grow 3 to 18 times their starting mass.
`alphaHK` is the attachment coefficient, the fraction of arriving vapor molecules that join the
crystal. The published laws have the form `alphaHK = A * exp(-sigma0 / s)`, with `s` the
supersaturation at the surface, `sigma0` a barrier and `A` a prefactor, one pair per facet (basal,
prism). **M1** is the closed form of arXiv 2306.13087, whose dips were placed to match the Nakaya
diagram. **CAK** is digitized from Figure 4.5 of the Snow Crystals monograph. The **no-dip set** is
this project's ablation of M1 with both dips removed; it is not a published set. "All basal" and
"all prism" give the whole sphere one facet's kinetics; they bracket a faceted particle. The six
**registered** histories are those Phase 9 scored. The other ten were measured at 240.15 to
242.25 K, just outside Phase 9's limit, and are scored here once.

| Arm | Fitted numbers | Six registered | Ten other | All sixteen | Fifteen, 731b not scored |
|---|---|---|---|---|---|
| Diffusion and heat only (continuum) | 0 | 87.45272 | 67.91119 | 75.23926 | 65.38556 |
| M1, all basal | 0 | 43.61193 | 16.26031 | 26.51717 | 24.02025 |
| M1, all prism | 0 | 29.54744 | 7.013484 | 15.46372 | 14.22205 |
| CAK, all basal | 0 | 47.20204 | 19.44229 | 29.8522 | 26.89579 |
| CAK, all prism | 0 | 29.57855 | 5.93739 | 14.80283 | 13.88624 |
| No-dip ablation, all basal | 0 | 43.61166 | 16.25977 | 26.51673 | 24.01993 |
| No-dip ablation, all prism | 0 | 27.03348 | 4.819061 | 13.14947 | 12.38249 |
| One constant `alphaHK`, held out | 1 | 0.395429 | 1.274304 | 0.9447262 | 0.4856324 |
| Plain multiplier on the continuum, held out | 1 | 0.8802269 | 1.630299 | 1.349022 | 0.4091902 |
| One constant, held out, trained without 731b | 1 | 0.5682918 | | | 0.4181375 |
| Plain multiplier, held out, trained without 731b | 1 | 0.5885056 | | | 0.3130408 |
| One free barrier with `A = 1`, held out (added afterwards) | 1 | 8.926506 | 6.212662 | 7.230354 | 7.656349 |

"Held out" means the one number was fitted on the other histories and scored on the one left out,
in turn. The arms are never pooled. History 731b is reported separately because it is the outlier:
the continuum overpredicts it 5.2 times at 300 s against 1.8 to 2.8 for the others.

## What the scores show

1. **The unfitted arms reduce the continuum's error by 46% to 69% on the six** (M1: 50% and 66%)
   **and by 71% to 93% on the ten.** A one-number multiplier removes about 99%, so this shows the
   published laws slow growth by roughly the needed amount, not that surface kinetics is the cause.
2. **Against these histories the published laws overpredict more at high ambient supersaturation.**

   | Ambient supersaturation | Temperature | Histories | M1 predicted over observed at 300 s | Best constant per history | Best multiplier per history |
   |---|---|---|---|---|---|
   | 4% | -30.9 C | 2 | 0.93 to 1.24 | 0.0076 to 0.0088 | 0.38 to 0.41 |
   | 7.5% | -31.7, -32 C | 2 (and 731b) | 1.13 to 1.33 (731b: 2.63, 3.23) | 0.0081 to 0.0099 (731b: 0.0041) | 0.49 to 0.50 (731b: 0.22) |
   | 10% | -33 C | 3 | 1.32 to 1.83 | 0.0092 to 0.0102 | 0.45 to 0.49 |
   | 11% | -32.6 C | 2 | 1.32 to 1.55 | 0.0071 to 0.0089 | 0.46 to 0.51 |
   | 17% | -33.8 C | 2 | 1.72 to 2.22 | 0.0063 to 0.0072 | 0.41 to 0.46 |
   | 28.6% | -35.7 C | 4 | 1.61 to 2.17 | 0.0080 to 0.0094 | 0.47 to 0.56 |

   Supersaturation, temperature and starting radius change together in this set, and the
   supersaturation is a chamber calibration that the source revised once, so the trend is not
   attributed to supersaturation alone.
3. **Fifteen histories are fitted by one constant near 0.008; 731b needs half that.** Fitted to
   each history alone the constant is 0.0063 to 0.0102, a factor of 1.6, with no steady trend down
   the table above. The sixteen held-out constants (0.00768 to 0.00868) are closer together than
   that only because their training sets overlap. This describes an effective rate reduction. It
   does not measure how the attachment coefficient depends on surface supersaturation.
4. **A barrier law with `A = 1` fits much worse than the constant.** Both published sets have
   `A = 1` on both facets at these temperatures, with barriers of 0.073 to 0.18. With the barrier
   fitted freely the best value is 0.37, and it scores 7.7 times worse than the constant on all
   sixteen and 23 times worse on the six. Only `A = 1` was tried: with `A` free the law contains
   the constant. This arm was added after the G1 numbers were seen and decided no forecast.
5. **These histories do not separate slow surface kinetics from a constant bias.** Trained on all
   sixteen, the plain multiplier (0.44 to 0.47) loses to the constant on the six (0.88 against
   0.40). Trained without 731b the two are level on the six (0.59 against 0.57) and the multiplier
   wins on the fifteen (0.31 against 0.42). A coherent 5% error in the mass ratio, the source's
   stated maximum, is worth about 0.11 in these units on the six, so the smaller gaps are not
   resolved.

## Figure

![Predicted over observed mass ratio at 300 s against the stated supersaturation, for the continuum and the two M1 brackets](figure-ratio-300s.svg)

Each marker is one history at 300 s: the continuum (circles), M1 on an all-basal sphere (squares)
and M1 on an all-prism sphere (triangles), against the stated ambient supersaturation. The three
arms are offset sideways by 0.45 points, and histories at the same supersaturation by 0.15, so
that markers do not hide one another. The dashed line is agreement. The values are
`predictedOverObservedAt300` in [`table.json`](table.json), drawn by [`figure.mjs`](figure.mjs)
(added 2026-11-30; no number changed), and the table under item 2 gives their ranges. The stated
supersaturations are not one consistent public set (next section), so the horizontal positions
carry that uncertainty.

## Reconciliation with the measuring group's own fits

The 2020 reanalysis of these histories fits one constant coefficient per history to the **shape**
of the scaled growth curve, the rate over its own time mean as a function of mass ratio. A constant
factor on the rate cancels, so the stated supersaturation does not enter (accepted manuscript,
Section 3b, lines 212 to 271). The scorer here fits the **absolute** rate at the stated
supersaturation. The two methods give different answers.

- They agree at the one value the paper prints: 0.008 ± 0.002 for the particle at -35.7 C that
  starts at 10.3 µm. That is history 805a, where the constant here is 0.0094.
- Elsewhere the paper's coefficients are larger. Read from the vector markers of its Figure 8
  (reading error 1% to 2%; a separate pixel reading agrees within about 2%) they run from 0.026
  to 0.17 for the histories between 7.5% and 17% and are 0.19 and 1.0 for the two at 4%, against
  0.0041 to 0.0102 here. The paper states its range as 0.008 to unity, falling as supersaturation
  rises (lines 357 to 358 and 417 to 421).
- The table here shows the same signal. Fitted to each history alone, the plain multiplier matches
  the shape better than the constant coefficient in all twelve histories at 17% and below, and the
  constant matches better in three of the four at 28.6%.
- So at 17% and below the shape of each history is closer to diffusion-limited growth than to
  growth limited by a coefficient near 0.008, while the rate is about 40% to 50% of the continuum
  rate. In a sphere model one number, the coefficient scaled by the particle's size, sets both
  the rate and the shape, so the two readings conflict. Either the rate scale is biased in those
  histories (the stated supersaturation, or the sphere and density assumptions), or the particles
  are not spheres, in which case the paper notes that its shape method can read moderate kinetic
  limitation as diffusion-limited growth. This comparison cannot tell which, so M1's match at 4%
  is not evidence for M1. Only at 28.6% and -35.7 C do both methods point to a small coefficient,
  0.008 to 0.04, where M1 gives 0.046 to 0.083 at the surface. This item is this record's
  reading, not the paper's.
- The stated conditions are not one consistent public set. For the three runs of July 16 the
  2016 archive gives 16.15% supersaturation, the 2020 table 10.0% and the 2020 figures 10.7%; the
  4% runs are plotted at 3.3%. The scorer used the 2020 table. Supersaturation was not measured
  in these runs: the paper takes it from chamber theory with about 10% relative uncertainty, and
  does not say the table's values were recomputed from the 2016 ones. Locators are in
  [`research/phase10-wp2-source-currency.md`](../../research/phase10-wp2-source-currency.md).

## Forecasts, marked by the rules fixed before scoring (commit `35df3eb`)

| # | Forecast | Outcome |
|---|---|---|
| F1 | M1 scores 20 to 50 on the six | **Hit**: 43.61 and 29.55 |
| F2 | M1 over observed at 300 s is 0.8 to 1.3 at 4% and 1.5 to 2.3 at 17% and 28.6% | **Hit**: 16 of 16 values inside |
| F3 | Held-out constants all in 0.008 to 0.0095, and the constant beats both M1 facets on at least 14 histories | **Miss**: 15 of 16 constants inside (0.00768 when 716d is held out); the constant wins on 15 of 16 (M1 prism wins on 724c) |
| F4 | That constant scores below 0.6578183 on the six | **Hit**: 0.395429 (0.4418557 when fitted within the six only) |

## Limits

- The all-basal and all-prism spheres are this project's bracket for a fully faceted particle. M1
  as published gives every non-faceted surface a coefficient of one, which for a rough frozen
  droplet is the continuum arm. The M1 paper's own observations are photographs from -0.5 to
  -24 C; it prints model curves without data points, attaches its exponential law to 0 to -30 C,
  and calls its functional forms "completely ad hoc".
- No published comparison of these histories with this barrier law was found in the literature
  check of 2026-11-29.
- Kinetics are used at 30.9 to 35.7 C below freezing, inside M1's registered 1 to 50 C domain.
  `core/src/libbrecht.ts` calls rows colder than the audited anchors the source model's
  prescription. The CAK barriers are interpolated between digitized anchors at 30 C and 50 C that
  carry a 25% reading uncertainty. M1's dips were chosen to agree with the Nakaya diagram, so no M1
  result is an independent validation.
- The source's 5% estimated maximum relative error on the mass ratio is not propagated.
- The fitted arms are descriptive. The constant and the free barrier identify no mechanism.

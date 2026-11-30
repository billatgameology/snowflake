# Published attachment kinetics on a sphere against sixteen levitation histories

Phase 10 two-month program, work package WP2, gate G1. Development evidence only: no validation,
held-out or physical-identification credit. Every number is copied from [`table.json`](table.json);
the non-author review is in [`review.md`](review.md).

## Result

With nothing fitted, the published M1 kinetics on a sphere score **43.61** (all-basal surface) and
**29.55** (all-prism surface) on the six registered levitation histories. Vapor diffusion and heat
conduction alone score **87.45**. The plan's rule for gate G1 was: from 20 to 50 the cold regime
becomes a named lead, under 5 the forecast is wrong, at 87 or above check the comparator. Both
scores are in 20 to 50 at the stated central conditions. That reading is not robust: moving the six
histories by one stated supersaturation or starting-radius range puts M1 prism at 17.0 to 17.5 or
M1 basal at 63 to 72.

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

## Forecasts, marked by the rules fixed before scoring (commit `35df3eb`)

| # | Forecast | Outcome |
|---|---|---|
| F1 | M1 scores 20 to 50 on the six | **Hit**: 43.61 and 29.55 |
| F2 | M1 over observed at 300 s is 0.8 to 1.3 at 4% and 1.5 to 2.3 at 17% and 28.6% | **Hit**: 16 of 16 values inside |
| F3 | Held-out constants all in 0.008 to 0.0095, and the constant beats both M1 facets on at least 14 histories | **Miss**: 15 of 16 constants inside (0.00768 when 716d is held out); the constant wins on 15 of 16 (M1 prism wins on 724c) |
| F4 | That constant scores below 0.6578183 on the six | **Hit**: 0.395429 (0.4418557 when fitted within the six only) |

## Fairness check

Charter §3.2 admits a comparison by a recorded fairness check. **What the experiment did:** single
droplets frozen with Snomax were held in a button-electrode levitation diffusion chamber at -30.9
to -35.7 C, at 4% to 28.6% ambient ice supersaturation inferred from the chamber calibration,
starting at 5.8 to 12 µm radius. The pressures, 96.7 to 98.0 kPa, are per-run values with no stated
uncertainty. The mass ratio is the normalized levitation voltage. Later work on the same chamber
reports that such frozen droplets are likely polycrystalline
([`research/harrison-2016.md`](../../research/harrison-2016.md), CUR-03). **What the sphere
represents:** an equal-volume ice sphere growing by steady diffusion and heat conduction in still
air, with one attachment coefficient over its whole surface. **What it cannot represent:** shape,
facets with different kinetics, grain boundaries, changing density, the electric field. Effects it
neglects (surface warming, gas-kinetic corrections, curvature, ventilation, radiation) are each
about 1% of the rate or less by the review's estimates. **Admitted as** a scalar mass-history
comparison. It predicts no facet or habit, it says nothing about single-crystal facets, and it
cannot assign a misfit to the kinetics, to the stated conditions or to the particle's structure.

## Checks and sensitivity

- With the kinetic resistance set to zero the scorer reproduces the registered 87.45272 and all six
  per-history values to seven digits, and the registered held-out multiplier score 0.6578183 with
  its six multipliers. A test shows the continuum check fails when a registered value moves in its
  last digit; the multiplier check uses the same comparison.
- The rows are regenerated in memory from `harrison-2016.zip` by the registered Phase 8B producer
  and must match the sixteen hashes in
  [`phase8b-native-histories-v1`](../phase8b-native-histories-v1/records.jsonl). No row body is
  written to disk or published. The table publishes residual summaries and two observed points per
  history, the mass ratio at 300 s and at the end.
- [`first-run-table.json`](first-run-table.json) is the first scoring run, written 57 seconds
  after commit `35df3eb`. `table.json` is the fourth run. Its scores, forecast marks and gate
  values equal the first run's; the later runs added only labelled blocks.
- Flux convention: Phase 9's saturation pressure and molar mass move the M1 six-history scores to
  43.53 and 29.46; multiplying `vKin` by Phase 9's 910 kg/m3 moves them to 43.43 and 29.36.
- One stated range at a time, all six histories shifted together: the unfitted kinetic arms stay
  between 15.30 and 76.96. Pressure has no stated range and was not varied.

## Limits

- The measuring group's own fits to these cases, with a non-spherical model, give `alphaHK` from
  0.008 to 1 ([`research/pokrifka-2020.md`](../../research/pokrifka-2020.md), INT-01). The sphere
  constant here is not yet reconciled with them, and the literature check is still open (plan WP2).
- Kinetics are used at 30.9 to 35.7 C below freezing, inside M1's registered 1 to 50 C domain.
  `core/src/libbrecht.ts` calls rows colder than the audited anchors the source model's
  prescription. The CAK barriers are interpolated between digitized anchors at 30 C and 50 C that
  carry a 25% reading uncertainty. M1's dips were chosen to agree with the Nakaya diagram, so no M1
  result is an independent validation.
- The source's 5% estimated maximum relative error on the mass ratio is not propagated.
- The fitted arms are descriptive. The constant and the free barrier identify no mechanism.

## Reproduce

```
npm.cmd run assets:restore -- --collection research-private-freeze@2026-08-11 --to out/restores/research-private-freeze-2026-08-11
node runner/src/phase10-kinetic-sphere-main.ts score --content-root out/restores/research-private-freeze-2026-08-11 --out <empty directory>
```

Code: `runner/src/phase10-kinetic-sphere.ts` and `runner/src/phase10-kinetic-sphere-main.ts`, with
tests beside them in `runner/test/`; `table.json` records their hashes. Plan:
[two-month program](../../docs/plans/phase10-two-month-program-nov30.md).

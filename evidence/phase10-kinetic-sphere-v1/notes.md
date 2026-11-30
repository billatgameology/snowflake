# Fairness check, numerical checks and reproduction

Notes to the [results page](README.md) of the kinetic-sphere comparison (Phase 10 WP2, gate G1).
The fairness check below is the one charter §3.2 requires before a measurement comparison is
admitted.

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

## Reproduce

```
npm.cmd run assets:restore -- --collection research-private-freeze@2026-08-11 --to out/restores/research-private-freeze-2026-08-11
node runner/src/phase10-kinetic-sphere-main.ts score --content-root out/restores/research-private-freeze-2026-08-11 --out <empty directory>
```

Code: `runner/src/phase10-kinetic-sphere.ts` and `runner/src/phase10-kinetic-sphere-main.ts`, with
tests beside them in `runner/test/`; `table.json` records their hashes. Plan:
[two-month program](../../docs/plans/phase10-two-month-program-nov30.md).

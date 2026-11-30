# Method, checks and commands

Notes to the [results page](README.md) of the known-answer cases K1 to K4 (Phase 10 WP1).
Numerics verification with test hooks; the claim boundary on the results page applies here.

## Method

- **Harness.** [`verification/known-answer/`](../../verification/known-answer) is the one harness
  that decision 0063 item 4 allows to construct `LKSolver` with `testMode: true`. It imposes a
  constant `alphaHK` (`testAlphaOverride`) and, for balls and spheroids, exact seed sites
  (`testExtraSeedSites`); prisms use the ordinary seed options. Each row file records its hooks.
- **Protocol.** Registered in the [plan](../../docs/plans/phase10-two-month-program-nov30.md) at
  commit `fd64ff3`, before any harness file existed: the two totals, the reference body, the
  cavity references, the roster of 34 rows, the checks, the marks and the forecasts.
- **Transport total.** The sum over boundary cells of (smoothed value - imposed value), rebuilt
  from the public field with a separate copy of the stencil. One sweep diffuses `(3/14) dx^2` and
  a site holds `(sqrt(3)/2) dx^3`, so the total is `sqrt(3)/7` times the closed-surface integral
  of the field's gradient, in cells. The same number is the strength of the field's `1/rho` term:
  a fit over a spherical annulus agreed to 0.03 to 0.07% in four scratch cases, and a test pins
  it to 1%.
- **Growth total.** `alphaHK * vKin * sigma_b / dx` summed over boundary cells, times the site
  volume. A test executes one interface update and checks, cell by cell, that this is the fill
  the solver places.
- **References.** A walk on spheres, sharing nothing with the oracle. It gives the radius of the
  empty cavity seen from its centre, used as the shell radius of the project's sphere reference
  for the finite-kinetics balls, and the capacitance of each perfect absorber inside the cavity
  from two sphere averages. The walk reproduces a sphere in a sphere, a 4:1 spheroid and the unit
  cube's 0.6607 in the tests.
- **Table.** A third step joins lattice and reference rows. It compares the recorded conditions
  with the registered ones, recomputes the exchange agreement, the divergence identity and both
  capacitances from the stored sums, and marks the gate and the forecasts. It refuses a row that
  fails any of these; 23 such refusals are executed in the tests.

## Checks on this run

- All 34 rows converged on both criteria (residual under 1e-9, divergence identity under 1e-7),
  the override was the coefficient at every boundary cell, and the rebuilt exchange matched the
  solver's diagnostic to 1.6e-9 or better. No row was refused; none is missing.
- Kill and restart: row `k1-ball12-a0p1` was killed after its saved field at 500 sweeps and
  restarted with the same command. It resumed at 500, finished in 7782 sweeps, and both
  sums are bit-identical to the uninterrupted run ([`resume-proof.json`](resume-proof.json)).
- Cost: 468,006 sweeps and 4.7 core-hours for the 34 lattice rows, at most eight
  single-threaded processes at once; the longest row, `k1-ball24-a0p01-k4`, took 59 minutes. No row
  passed an hour, so the staging was not needed in the run itself. The launcher's log is
  [`roster.log`](roster.log): 64 tasks (the lattice rows and a first set of references), peak
  concurrency 8, none failed. The references in `rows/` are a second set, made after the review.

## Reproduce

The first two rows were computed at `5f0289b` and the other 32 between `68d9280` and `90f15e6`, which
do not differ in the lattice producer; later commits changed it in comments only. Every row with
a domain extent of 48 cells or less (19 of 34) was recomputed at `570526e` and is
bit-identical ([`reproduction.json`](reproduction.json)); the 15 larger rows were not recomputed.
References and the table were made at `570526e`.

```
node verification/known-answer/run-roster.ts --out out/phase10-known-answer/run-2026-11-30 --concurrency 8
node verification/known-answer/main.ts lattice <row> --out <dir>
node verification/known-answer/main.ts reference <row> --out <dir>
node verification/known-answer/main.ts table --in <dir> --out <dir>/table.json
node verification/known-answer/resume-proof.ts k1-ball12-a0p1 --out <proof dir> --compare <dir with the uninterrupted row>
npx.cmd vitest run solver-cpu/test/known-answer.test.ts
```

The first command runs every missing row and reference; a lattice row restarted with its command
resumes from its last saved field. Row output is small and is kept here in [`rows/`](rows); no
field or checkpoint was retained, so nothing in this package needs the NAS.

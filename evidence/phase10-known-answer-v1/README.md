# The 3D oracle against known answers: vapor flux and growth rate

Phase 10 two-month program, work package WP1, cases K1 to K4, gate G2 (due 2026-12-11, reported
2026-11-30). **Numerics verification with test hooks**: not evidence about attachment kinetics,
morphology or agreement with measurement, and no credit toward the static check the August package
refused (decision 0063 item 4). Every number is computed from [`table.json`](table.json), which is
recomputed from the row files in [`rows/`](rows). The method, the checks and the commands are in
[`notes.md`](notes.md); the two non-author passes are in [`review.md`](review.md).

## Result

Each row is one converged vapor solve of the CPU oracle around a fixed lattice shape with a
constant attachment coefficient `alphaHK`, compared with an independent reference for the same
body in the same hexagonal-prism cavity. The oracle keeps two totals that its code never asserts
equal, so the protocol registered before any run reads both:

- **Transport**: the vapor the converged field delivers to the crystal.
- **Growth**: the kinetic demand summed over boundary cells, the volume rate the interface update
  credits before clipping and hole filling.

At the six marked resolutions the transport total is +4.3% to +8.2% from its reference
and the growth total is -31.6% to -18.2%. By the registered rule (read both; the worse decides)
**G2 reads: stop 3D science for a repair of at most one week.** The decision is the maker's.

| Marked row (sizes in cells) | Transport | Growth | Growth / transport | Transport, in free space |
|---|---|---|---|---|
| ball, radius 12, `alphaHK` 1 at 1 atm | +7.0% (recorded) | -31.6% (stop) | 0.64 | +4.9% |
| oblate spheroid 32:8, perfect absorber | +4.3% (pass) | -27.8% (stop) | 0.69 | +2.5% |
| prolate spheroid 8:32, perfect absorber | +5.9% (recorded) | -30.2% (stop) | 0.66 | +4.4% |
| hexagonal plate (25, 13), perfect absorber | +4.3% (pass) | -18.2% (stop) | 0.78 | +2.4% |
| hexagonal block (7, 15), perfect absorber | +8.2% (recorded) | -24.1% (stop) | 0.70 | +5.2% |
| hexagonal column (7, 61), perfect absorber | +4.9% (pass) | -25.2% (stop) | 0.71 | +3.5% |

"Pass", "recorded" and "stop" are G2's bands: up to 5%, 5% to 10%, above 10%. The last column is
the transport error rescaled to free space with the row's own cavity term: a transform of the
registered error, not a second measurement and not a registered mark. Its treatment of perfect
absorbers was changed after a preview of 28 rows.

## What the rows show

1. **At fast kinetics the transport error is mostly a half-cell offset, and it shrinks with
   size.** The oracle imposes its boundary value on the first vapor layer, whose cells sit
   0.44 to 0.45 cells outside a ball's reference radius. Moving the reference body out by that much
   accounts for 88% to 91% of the free-space error of the perfect-absorber balls and 77% to 78% at
   `alphaHK` 1. For radius 6, 12 and 24 those free-space errors are +8.3%, +4.1%, +2.1% and
   +10.4%, +4.9%, +2.4%: they halve as the radius doubles. In the cavity the same offset reads larger
   (+14.0%, +7.0%, +4.0% at `alphaHK` 1) because a fixed-value shell amplifies it.
2. **At fast kinetics the growth error does not shrink with size.** For the three balls it is
   -30.4%, -31.6%, -32.6% at `alphaHK` 1 and -33.5%, -34.2%, -35.0% as perfect absorbers. Over all 34 rows
   the growth total is 0.60 to 0.79 of the transport total: 0.60 to 0.70 on balls, 0.63 to 0.69 on
   spheroids and 0.63 to 0.79 on prisms. That ratio changes with size and, on the same body, with
   `alphaHK` (radius 6: 0.61 at `alphaHK` 1, 0.65 at 0.01), so geometry alone does not set it.
3. **A mechanism, from the stencil; these rows do not isolate it.** A boundary cell exchanges
   vapor with the field through every bond it has to a vapor cell, but the boundary law and the
   fill rule use one value per cell, the mean of the cells opposite its attached neighbours, and
   credit growth once per cell. From the stencil the two totals agree on an infinite flat basal
   facet, and growth is 3/4 of transport on an infinite flat prism facet. Steps, edges and curved
   surfaces expose more bonds per boundary cell, which would lower the ratio further; no row
   varies that alone.
4. **Slow kinetics.** At `alphaHK` 0.01, where the surface limits growth, the transport error
   across radii 6, 12 and 24 is +47.0%, +28.3%, +19.5% and the growth error -4.5%, -11.8%, -16.0%: the
   growth error grows with radius here. The half-cell offset accounts for only 19% to 33% of the
   free-space transport error; the rest is not identified by these rows.

   | Ball radius | `alphaHK` 1 | `alphaHK` 0.1 | `alphaHK` 0.01 | perfect absorber |
   |---|---|---|---|---|
   | 6 | +14.0% / -30.4% | +27.9% / -18.3% | +47.0% / -4.5% | +11.4% / -33.5% |
   | 12 | +7.0% / -31.6% | +13.8% / -23.3% | +28.3% / -11.8% | +6.0% / -34.2% |
   | 24 | +4.0% / -32.6% | +7.9% / -25.9% | +19.5% / -16.0% | +3.5% / -35.0% |

   Each cell is transport / growth against the reference in the same cavity.
5. **Domain size (K4) is not met as registered.** Both totals' same-condition errors change by
   under one percentage point in 6 of 12 pairs; the largest transport change is -1.87 points.
   Rescaled to free space, the transport error changes by at most 0.04 points in nine pairs and by
   0.10, 0.12, 0.19 points in the three `alphaHK` 0.01 pairs. That is consistent with the cavity
   amplifying a fixed offset; the cause of the three larger changes is not identified.

## Forecasts, marked by the rules fixed before any harness code (commit `fd64ff3`)

| # | Forecast | Outcome |
|---|---|---|
| F5 | Flux error 1% to 5% for diffusion-limited shapes at the marked resolutions | **Miss**: transport inside for 3 of 6 rows |
| F6 | Kinetics-limited ball (`alphaHK` 0.01) biased by 10% to 40% | **Hit**: transport +28.3% (growth -11.8%) |
| F13 | Radius-12 ball, `alphaHK` 1: transport 3% to 8% high | **Hit**: +7.0% |
| F14 | For that ball, growth is 0.65 to 0.90 of transport | **Miss**: 0.639 |
| F15 | At `alphaHK` 0.01: transport 20% to 45% high and growth 5% to 20% low | **Hit**: +28.3% and -11.8% |
| F16 | Every K4 pair: transport error changes by under one point | **Miss**: 6 of 12 pairs |
| F17 | Published prism fit within 2% of this program's walk at the three marked prisms | **Hit**: +0.23% to +0.37% |

F5 and F6 are the planning session's. F13 to F17 are session 1's, written before any solve from
the stencil arithmetic of the oracle map and the author's estimates.

## What this means for later 3D results

This section is this record's reading, not a measurement.

- At a constant `alphaHK` of 1 or as a perfect absorber, the growth total is 28% to 35% low on
  the rounded shapes here and 18% to 25% low on the marked prisms. At slower kinetics the bias is smaller
  and depends on size. From the stencil the two totals agree on an infinite flat basal facet and
  differ by 4/3 on a flat prism facet, so the bias also depends on which facets a crystal shows.
  Production runs use a coefficient that depends on surface supersaturation; every row here uses
  a constant one.
- The vapor field is depleted by the transport total, so these bodies remove more vapor than
  they are credited with. All of them are convex. How the two totals compare inside an opening
  is not known from these rows; it bears on the openings a few cells wide that the exploration
  has studied, and is the natural next check.
- The production far field (`monopole-matched`) is set from the growth total (the code sums the
  kinetic demand), so on these shapes it corrects for only that fraction of the vapor delivered.
  The solver's own comment puts that correction near 1% of the far-field value at the registered
  domain, so the effect on the shell should be a fraction of a percent (inference from the code).
- No repair is proposed here. Changing the fill rule or the boundary law changes a numerical
  contract and needs its own decision record and protocol first.

## Limits

- Static solves of convex bodies only: the interface never moves, so nothing here tests growth
  in time (K5 is later), and no hollow or re-entrant shape was run.
- One surface policy (`aggregate-hv-g1h1-v6`), one domain shape, -15 C and 0.35 µm cells: the
  cell is 2.4 kinetic lengths wide at 1 atm and 241 at 100 atm.
- The reference body is the continuum body with the volume of the attached sites. Another
  convention would move the reference body by a fraction of a cell and the transport error by
  the corresponding relative amount; it would not move the ratio of the two totals.
- The references carry a statistical error of up to 0.12% and share their random numbers, so
  rows are not independent draws. A perfect absorber is approximated at 100 atm (neglected
  kinetic resistance under 0.14%). Clipping and the geometric hole-fill rule, which can make the
  applied volume differ from the growth total, do not act in a static solve.
- A different model from the author's reviewed the harness and the first rows, and a second pass
  audited the first version of this page against the table. The fixes made after each pass,
  this version of the page among them, were not reviewed again.

# Design probe: candidate surface closures on a copy of the oracle's stencil

Phase 10 two-month program, written 2026-11-30 for
[proposed decision 0064](../../docs/decisions/0064-add-boundary-pixel-balance-surface-policy.md).
**A design probe, not the oracle.** It is a standalone copy of the oracle's two-pass smoother,
domain and far shell with a pluggable surface rule. It never constructs the project's solver, it
ran before any decision or protocol, and nothing here is a result of the oracle under a new
closure or evidence about attachment kinetics, morphology or measurement. Its use is to choose
among candidates and to give the forecasts a basis. Every number below is in
[`summary.json`](summary.json), which `summarize.mjs` builds from the files in this folder. The
one review it had, and what changed afterwards, is in [`review.md`](review.md).

## What ties it to the oracle

The control arm applies the `aggregate-hv-g1h1-v6` rule. On the eleven registered known-answer
rows the probe ran, it repeats the oracle's
[registered totals](../phase10-known-answer-v1/table.json) to 1.6e-9 in transport and 1.1e-15 in
growth. No solve was left unconverged. The concave bodies have no retained oracle run to
compare with.

## The candidates

| Name | Rule |
|---|---|
| `aggregate-v6` | Control. Boundary value from the mean of the opposing cells, `G_b = H_b = 1` |
| `aggregate-facet` | The control with `G_b = H_b = sqrt(3)/2` on `[20]` cells only |
| `balance-unit` | The cell keeps its smoothed value less a kinetic sink over one basal-face area; growth is that sink |
| `balance-facet` | As `balance-unit`, with area `2/sqrt(3)` on `[20]` cells. **The proposed rule** |
| `balance-contact` | As `balance-unit`, with area `n_Z + n_T/sqrt(3)` |
| `balance-facet-face` | `balance-facet` with the kinetic condition on the cell face, half a row closer to the ice |

Under every balance rule growth equals transport, and no cell with a positive value has negative
exchange, by construction. Those two are properties of the rule, not findings of the probe.

## Results

**Flat facets at rest** (periodic patch; [`planar.json`](planar.json)). The reference is the
continuum planar solution with its surface at the centre of the first vapor row, where every
rule here puts its kinetic condition, and the far plane 20 rows beyond. For that placement an
exact rule reads 1.000 by algebra. Against the same solution with its surface on the attached
face, half a row closer to the ice, the proposed rule reads 1.024, 1.020 and 1.007 on the prism
facet at `alphaHK` 1, 0.1 and 0.01: that is the size of the placement question on a facet at
rest. On a basal facet every rule gives credit equal to transport and the reference speed. On a
prism facet:

| Rule | Implied `G_b` | Credit / transport | Speed / reference at `alphaHK` 1, 0.1, 0.01 |
|---|---|---|---|
| `aggregate-v6` | 1.000000 | 0.750000 | 0.752, 0.770, 0.828 |
| `aggregate`, prism `G_b = H_b = sqrt(3)/2` | 0.866025 | 1.000000 | 1.000, 1.000, 1.000 |
| `balance`, area 1 | 0.750000 | 1.000000 | 0.996, 0.971, 0.902 |
| `balance`, prism area `2/sqrt(3)` | 0.866025 | 1.000000 | 1.000, 1.000, 1.000 |
| `balance`, prism area `4/3` | 1.000000 | 1.000000 | 1.003, 1.027, 1.104 |

The `aggregate-v6` speeds depend on the distance to the far plane; they lie between 0.75, when
diffusion limits growth, and 0.866, when the surface does.

**Moving flat facets** ([`moving-facet.json`](moving-facet.json)). The facet advances twelve
rows toward a far plane that stays put, 24 rows from the first vapor row at the start. For each
row the field is relaxed in the stencil copy and the row's fill time read from it. The reference
is a sharp surface in the same quasi-static problem that starts each row on the attached face,
which is where a row with fill fraction zero has its surface; its crossing times are integrated
numerically. Lattice time over reference time for the twelve rows, at `alphaHK` 1, 0.1, 0.01:

| Rule | Basal | Prism |
|---|---|---|
| `aggregate-v6` | 1.000000, 1.000000, 1.000000 | 1.328817, 1.296543, 1.204407 |
| `balance-unit` | 1.000000, 1.000000, 1.000000 | 1.003911, 1.031862, 1.111654 |
| `balance-facet` | 1.000000, 1.000000, 1.000000 | 1.000000, 1.000000, 1.000000 |
| `balance-facet-face` | 1.026433, 1.022070, 1.008326 | 1.026344, 1.021461, 1.007521 |

With the condition at the cell centre the fill time of each row equals the time the sharp
surface takes to cross it, because the reciprocal of the planar speed is linear in the surface
position. With the condition on the face each row is timed at the start of its cycle, so the
facet lags, by more as the far plane nears (first row 1.020, last row 1.037 at `alphaHK` 1).

**Registered rows** (error against each row's registered reference; `*` marks a G2 row). The
balance rules have one total.

| Row | Oracle today: transport, growth | `aggregate-facet`: transport, growth | `balance-unit` | `balance-facet` | `balance-contact` | `balance-facet-face` |
|---|---|---|---|---|---|---|
| ball 6, `alphaHK` 1 | +14.00%, −30.38% | +13.76%, −24.74% | +9.61% | +9.94% | +10.33% | −0.75% |
| ball 6, `alphaHK` 0.1 | +27.87%, −18.32% | +26.05%, −13.02% | +4.59% | +6.57% | +18.46% | +0.75% |
| ball 6, `alphaHK` 0.01 | +47.02%, −4.52% | +42.43%, −0.21% | +0.11% | +3.72% | +32.00% | +2.64% |
| ball 6, perfect absorber | +11.40%, −33.53% | +11.39%, −27.90% | +11.34% | +11.34% | +11.31% | −1.02% |
| ball 12, `alphaHK` 1 * | +7.01%, −31.64% | +6.89%, −26.75% | +4.84% | +5.004% | +5.53% | −1.13% |
| ball 12, `alphaHK` 0.01 | +28.31%, −11.77% | +25.08%, −8.22% | −5.67% | −3.04% | +28.91% | −3.99% |
| ball 12, perfect absorber | +5.96%, −34.15% | +5.96%, −29.25% | +5.93% | +5.94% | +5.92% | −0.88% |
| block (7, 15) * | +8.19%, −24.06% | +8.19%, −10.50% | +8.15% | +8.16% | +8.14% | −1.04% |
| block (3, 7) | +13.90%, −28.22% | +13.89%, −17.30% | +13.82% | +13.83% | +13.78% | −2.58% |
| plate (13, 7) | +7.08%, −20.83% | +7.08%, −10.95% | +7.05% | +7.05% | +7.04% | −1.34% |
| column (3, 29) | +9.74%, −26.67% | +9.74%, −12.60% | +9.70% | +9.71% | +9.67% | −0.55% |

The marked ball reads 5.004% under the proposed rule, 0.004 points above G2's 5% line.

**Concave bodies** cut from the block (7, 15): a pit of hex radius 2 and five layers deep in a
basal face, and a groove four cells deep around the waist, one layer thick (`groove`) or two
(`groove2`). Capacitance in cells; there is no reference.

| Body, `alphaHK` | `aggregate-v6`: transport, growth | Inside the opening under `aggregate-v6`: removed, credited | `balance-facet`: single total | Inside the opening under `balance-facet` |
|---|---|---|---|---|
| groove, 0.01 | 2.537, 1.376 | 2.481, 0.000 | 1.760 | 0.169 |
| groove, 1 | 13.252, 9.105 | 0.342, 0.000 | 12.971 | 0.282 |
| groove, perfect absorber | 14.064, 9.614 | 0.200, 0.000 | 14.060 | 0.199 |
| groove2, 1 | 13.215, 8.939 | 0.683, 0.147 | 12.925 | 0.626 |
| pit, 0.01 | 2.104, 1.516 | 0.166, 0.056 | 1.727 | 0.079 |
| pit, 1 | 13.273, 9.306 | 0.077, 0.027 | 12.997 | 0.075 |
| pit, perfect absorber | 14.084, 9.799 | 0.048, 0.019 | 14.080 | 0.048 |

In the one-layer groove 108 boundary cells have no usable opposing cell; the control sets them to
zero and credits them nothing, and `aggregate-facet` does the same (2.515 removed at `alphaHK`
0.01). Under the control 108 other cells of the groove body at `alphaHK` 0.01, and 25 of the pit
body, have negative exchange, which adds vapor.

**Area count** ([`area-count.json`](area-count.json); geometry only, no solve). Credited area
over the area of the sphere of the same volume, for lattice balls. When the surface kinetics
set the rate, the credited growth is proportional to this area.

| Ball radius | One basal face per cell | Proposed (`2/sqrt(3)` on `[20]`) | Per contact |
|---|---|---|---|
| 6 | 0.9914 | 1.0309 | 1.3571 |
| 12 | 0.9242 | 0.9548 | 1.3599 |
| 24 | 0.8899 | 0.9182 | 1.3627 |
| 48 | 0.8783 | 0.9058 | 1.3656 |
| 96 | 0.8706 | 0.8981 | 1.3652 |

On these balls every `[20]` cell has its two attached neighbours adjacent, as on a flat prism
facet; pairs 120 or 180 degrees apart do not occur on a convex ball.

**Growing balls** (start radius 6, grown by 2,500 to 2,800 sites, constant `alphaHK`; credited
rate against the sphere law at the same volume, attached cells plus fills; time-weighted
means). The field never sees the fill fraction, so at every step the rate is the product of
two factors: the rate against the law at the attached volume, which stays constant through a
fill cycle, and the law at the attached volume over the law at the full volume. The two are
averaged separately below, so their product matches the mean only approximately (to 0.02
points at `alphaHK` 0.1 and 0.24 at 1).

| Rule | `alphaHK` 0.1: mean ≈ static factor × volume factor | `alphaHK` 1: mean ≈ static factor × volume factor | Boundary area over a compact ball: mean at 0.1; mean and end at 1 |
|---|---|---|---|
| `aggregate-v6` | −27.0% ≈ 0.7991 × 0.9135 | −36.5% ≈ 0.7301 × 0.8705 | 0.98; 1.66, 2.34 |
| `balance-unit` | −6.7% ≈ 1.0179 × 0.9172 | +7.8% ≈ 1.2350 × 0.8749 | 0.94; 1.52, 2.12 |
| `balance-facet` | −4.9% ≈ 1.0368 × 0.9177 | +7.9% ≈ 1.2353 × 0.8753 | 0.94; 1.51, 2.04 |
| `balance-facet-face` | −9.6% ≈ 0.9857 × 0.9172 | −6.6% ≈ 1.0255 × 0.9111 | 0.95; 1.09, 1.14 |

Under the control the field also removes more than is credited: +14.9% and +13.8% against the
same law. A time-weighted mean rate is the reference time over the lattice time to the same
size: at `alphaHK` 0.1 the proposed rule takes 1.051 of the sphere law's time and the control
1.369.

## Reading

- A balance rule equalizes growth and transport on every body and removes both the dead cells
  and the added vapor, by construction. Correcting only the prism factor inside the
  opposing-cell rule is exact on flat facets and leaves the rest: growth stays at 0.65 to 0.83
  of transport on the eleven rows.
- With area `2/sqrt(3)` on prism cells both flat facets follow the sharp-surface solution, at
  rest and in motion.
- What is left at fast kinetics is the position of the kinetic condition, at the centre of the
  first vapor layer: the balance totals sit within 0.1 points of the oracle's present transport
  error on the perfect absorbers. The static bodies compare that position with the attached
  cells alone, which is the start of a fill cycle. The moving facets are the only part of this
  probe that separates the two placements, and there the centre is exact and the face lags.
- The growing balls do not separate them. The volume factor is nearly the same for every rule,
  so the ordering of the means repeats the ordering of the static rows. At `alphaHK` 1 the ball
  roughens under three of the four rules and the control's figures are inflated by cells with
  no usable opposing cell, which the oracle's hole-fill rule would recover; the face-placed
  variant stays compact there, with an effective coefficient of 0.45 (0.49 on `[20]` cells).
- At slow kinetics a count of boundary cells is not an isotropic area measure, and it does not
  converge: the proposed count settles near 0.90 of the sphere's area. Summed per contact it is
  about 1.36.

## Limits

- The probe is not the oracle. It has no production kinetics, no noise, no hole filling, no
  clipping record and no monopole shell; the far shell is held at the far-field value.
- The rules were compared before any protocol existed, and the proposed rule and its acceptance
  criteria were chosen afterwards. The eleven registered rows it ran are therefore not
  forecasts in decision 0064; the other 23 rows, four marked ones among them, were not run
  under any candidate. No K4 pair was run.
- The moving facets are infinite flat facets facing a plane, with a constant coefficient. They
  say nothing about edges, steps or curved surfaces; with a coefficient that depends on
  supersaturation the centre placement is exact only to second order (a reviewer's derivation).
- The growing balls drop fill past a full cell (52 to 200 sites), take steps of up to 0.2 of a
  cell, and end mid-cycle. One start radius and one domain.
- One temperature, one cell size, one far-field value; constant coefficients only.

## Reproduce

From the repository root, with the runtime in `.nvmrc`:

```text
node evidence/phase10-closure-design-probe-v1/run.mjs <repoRoot> <logDir> 8
node evidence/phase10-closure-design-probe-v1/summarize.mjs <repoRoot>
```

29 jobs: about 5 minutes for the static bodies, 75 seconds for the growing balls and under a
minute for the rest, at eight at a time on the session host. The scripts read
`verification/known-answer/shapes.ts`, `verification/known-answer/cases.ts`, `core/src/index.ts`
and the registered rows; they were run at commit `df74aab` with those files unchanged.

After the last script edit the whole probe was run again with these two commands: 29 jobs, none
failed, 326 seconds of wall time, and all 30 output files (the three top-level probe files, the
18 static bodies, the 8 growing balls and `summary.json`) came out byte for byte the same as the
files recorded here.

# The axisymmetric solver with a facet law on every face: V1b

Phase 10 two-month program, work package WP4, case V1b: `solver-axi` with core's M1 attachment
law, basal or prism, on every crystal face of the 5.6 µm sphere of V1, compared with the heat-free
kinetic-sphere equation under the same law. It ran under the
[registered V1b protocol](../../docs/plans/phase10-two-month-program-nov30.md#wp4-v1b-protocol-registered-2026-12-01-before-any-v1b-code),
under the two readings the maker kept on 2026-12-01: the 32-cell reading of the V1–V3 protocol
and its item 3 amendment. **Numerics verification and development evidence.** The solver and the
reference share the surface balance and core's identity `D c_sat = C_ICE vKin X0`. Agreement
therefore tests the solver's discretization of that balance, not the balance itself, the M1 law,
ice growth or any measurement. No validation claim and no test hook.

Every number here is read from [`table.json`](table.json) or from a log or record named beside it.
The `table --set v1b` command recomputes the table from the row files in [`rows/`](rows) and from
the regression rows of check 11. The design probe and the challengers' reruns are in
[`probe/`](probe) and [`challenge/`](challenge), and the non-author review is in
[`review.md`](review.md).

## Result

**V1b is met.** All four marked rows are inside 2%, every check passes on all twenty rows, and both
control rows fail as required. The module-replacement controls fail in the exact suite run
recorded below. Every probe-known row agrees with the probe within 0.1 points.

| Marked row (32 cells per radius) | Basal | Prism | Mark |
|---|---|---|---|
| Static sphere, total against the reference | -0.0423% | -0.0519% | 2% |
| Growing sphere, time to 1.5 times the radius | +1.2549% | +0.9273% | 2%, compact |

**The three forecasts hit, on rows no earlier run had seen:**
- **F34.** The four held-out static spheres read -0.1073% and -0.0823% (basal, 24 and 48 cells)
  and -0.0571% and -0.0830% (prism). All are inside 0.25%.
- **F35.** At 24 cells the growing spheres read +1.6862% (basal, forecast +1.55% to +1.85%) and
  +1.1865% (prism, forecast +1.10% to +1.40%).
- **F36.** Every Newton solve of those six rows met the outer test within 7 steps; the forecast
  limit was 10.

**What this does not change.** V1 at 16 cells stays unmet, F8 stays a miss and G4's V1–V3
reading is unchanged. V1b is not V1–V3 evidence.

## What the rows show

1. **The static spheres are within 0.2% at every resolution, for both laws.** They read -0.1960%,
   -0.1381%, -0.1073%, -0.0423% and -0.0823% (basal, 8, 16, 24, 32 and 48 cells) and -0.0632%,
   -0.0496%, -0.0571%, -0.0519% and -0.0830% (prism). These errors do not fall steadily with
   resolution. They sit at the level of V1's constant-coefficient spheres, where a staircase error
   and a transport error of opposite sign net to a small total
   ([V1 results](../phase10-axisymmetric-v1/README.md), "What the rows show", item 2).
2. **The growing spheres lag at first order.** Error times cells per radius is 0.4157, 0.4098,
   0.4047 and 0.4016 for basal at 8, 16, 24 and 32 cells. For prism it is 0.3208, 0.3104, 0.2848
   and 0.2967. That is of the same order as V1's constant-coefficient lag (0.40 at `alphaHK` 0.1,
   0.52 at 0.01), and smaller than V1's at a comparable coefficient: the surface `alphaHK` here is
   about 0.016 (basal) and 0.20 (prism), as the design probe also found. It does not transfer
   beyond a compact sphere (Rule 11). The prism coefficient at 24 cells sits below its neighbours.
   It is reported, not explained.
3. **The nonlinear closure behaves as the probe found.** Every static solve took 5 to 7 Newton
   steps, and every growth event took at most 6. The two Newton starts agree in uptake within
   1.03e-11; check 5's largest value, 1.26e-11, is a control row's two linear starts. The growth
   ledgers close within 8.0e-15 of the start volume, and every grown sphere is compact. The event-
   averaged uptake over the kinetic sphere of the completed volume is 1.0001 to 1.0077.
4. **The controls show the checks can fail.** The constant coefficient at the far-field value
   reads +95.8559% (basal) and +9.7694% (prism) against the V1b reference. The prism arm is nearly
   diffusion-limited, which is why its control moves less: kinetics carry 12% of its resistance
   against 62% of the basal arm's (protocol item 6).

## Checks and controls (protocol item 8)

| Check | Rows | Largest value | Limit |
|---|---|---|---|
| 1 Volumes and face areas | 20 | 2.3e-15 | 1e-12 |
| 2 Operator at the converged field | 20 | 3.3e-16 | 1e-12 |
| 3 Outer test recomputed by the harness's own closure | 20 | 7.7e-12 | 1e-11 |
| 4 *Independent* far-field fit | 12 | 0.14% (`v1bhs-48-basal`) | 1% |
| 5 Two starts agree in uptake | 12 | 1.3e-11 | 1e-9 |
| 7 Area factor | 20 | 0 | 1e-12 |
| 8 Growth ledger, over the start volume | 8 | 8.0e-15 | 1e-12 |
| 10 Reference quadratures and roots | 20 | 2.0e-15 | 1e-12 |
| 11 The 46 V1–V3 rows rerun after the V1b code | 46 | 46 of 46 field digests equal | equal |

Check 6 is V3's and does not apply; check 9 is the import-boundary test. On a growing row,
check 3 recomputes the final solve from the published field. It tests every earlier event against
its own record, since those fields are not published. The largest recorded event measure is 9.99e-12
(`v1bhg-24-basal`), and the largest recorded balance is 9.72e-10 (`v1bg-32-prism`), close under its
1e-9 limit.

The two `v1bc-sinf-32` rows fail beyond 2%, as above. The suite runs two more controls by module
replacement in `solver-axi/test/negative-controls.test.ts`:
- **The area factor fixed at one**, basal at 32 cells. It reads beyond 2% (+5.602% in development),
  so it fails the mark.
- **A closure that reads the coefficient at the cell value** instead of the surface value, both
  facets. Its error stays inside the mark, but check 3 fails it, and check 2 does too.

The plan's protocol now says that check 2 also sees the closure (corrected after the build's
conformance check; the requirement is unchanged).

## Commands and costs

From commit `6c2ad4f`, Node v24.13.1, Windows 11 x64, Intel Core Ultra 9 285K (24 logical
processors), 63 GiB. The V1b rows and the check 11 rerun ran at the same time, as two processes.

```text
node verification/axisymmetric/main.ts rows --out out/phase10-axisymmetric-v1b/v1v3-regression
node verification/axisymmetric/main.ts rows --set v1b --out out/phase10-axisymmetric-v1b/rows
node verification/axisymmetric/main.ts table --set v1b --in out/phase10-axisymmetric-v1b/rows --regression out/phase10-axisymmetric-v1b/v1v3-regression --out out/phase10-axisymmetric-v1b/table.json
```

The twenty rows took 295.8 s in all. The longest, `v1bg-32-basal`, took 101.0 s, and the held-out
24-cell growing rows took 37.4 s and 35.8 s ([`rows.log`](rows.log)). The check 11 rerun's log is
[`regression.log`](regression.log), and the table's summary line is [`table.log`](table.log). Each
row's field, 24.8 MB in all, stays in the ignored `out/phase10-axisymmetric-v1b/rows/`, with its
sha256 in the row file.

## Limits

- One temperature, pressure and far field: -15 C, 101325 Pa, `sigma_inf` 0.01, the 5.6 µm sphere,
  growth to 1.5 times its radius. Only M1's law, and the same coefficient law on every face.
- The marks were expected to be met: the probe had already read all four marked rows inside 2%
  (protocol item 6). Only F34 to F36 were out of sample.
- The reference is the equation the solver discretizes. Agreement checks the discretization, not
  whether a sphere grows this way, and nothing here checks the facet rules of V4.
- The prism arm sees an error in its kinetic resistance only above about 17% of it.

## Verification

Exact `npm.cmd test` at `df4b3df`, the commit holding this package's code and evidence before the
review corrections, passed: Rule 7 lint, both typechecks, and 275 test files with 3,407 tests, 23
skipped, in 1,120 s ([receipt](verification.json), [log](npm-test-df4b3df.log)). The eight
`solver-axi` files passed, among them `negative-controls.test.ts` (11 tests), the receipt the
table names for the two module-replacement controls, and `newton.test.ts` (12 tests). The review
corrections, the review record and this section came after that run and change no code; the
focused metadata checks cover them.

## Review

One non-author review on Claude Sonnet 5.5 found no blocker ([`review.md`](review.md)). It
re-executed the table byte for byte. With its own script, importing only core and the row files,
it recomputed the references and errors of all twenty rows and hashed the 46 check 11 fields
against the committed digests. It also confirmed the verdict and the three forecast marks. Its four
should-fix findings were two records not yet written and two statements on this page, one
unsourced and one overstated; all four are corrected. It did not rerun the rows.

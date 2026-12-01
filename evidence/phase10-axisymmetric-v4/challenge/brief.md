# V4 protocol: the author's design brief (2026-12-01)

The author is the main session (Claude Opus 5.5). These are decisions, not suggestions. A drafter
turns them into protocol text for `docs/plans/phase10-two-month-program-nov30.md`, in the style
and numbering of "#### WP4 V1b protocol (registered 2026-12-01, before any V1b code)" (read it in
full first, and the V1-V3 protocol it builds on). Challengers may argue against a decision; the
author rules.

## Governing text (quote, do not soften)

- WP4 step: "V4 faceted column at -5 C with M1 at cells of 0.4, 0.2, 0.1 and 0.05 µm. Check:
  length, radius and hollow depth at a fixed time; converged if the two finest differ by under 5%."
- G4 row: "V4 converged means the two finest grids differ by under 5%. Not converged: January
  narrows as WP4 states."
- WP4 list: "If V4 does not converge with cells below the kinetic length, record it as a finding
  about facet-and-step lattice rules. January then holds WP2's note, WP8 and one question: which
  rule for stepped surfaces converges, tried first in two dimensions."
- Design note, "Rule for stepped surfaces" and "Why this may converge, and how it can fail".
- F9 (kickoff forecast, open): "Hollow depth converges only at cells of 0.1 µm or smaller", 60%.

## What the probe found (scratch; `scratchpad/v4-probe/summary.txt`, `table.log`, `runs/`)

The design note's rule, implemented on solver-axi, does not converge for hollow depth or for the
growth in length; radius converges; volume converges slowly. Exact rows at 0.4, 0.2, 0.1 µm to 8 s
and 4 s, and 0.05 µm to 4 s, exist; the 0.05 µm row to 8 s used frozen-field batching. V4 is
therefore expected to read "not converged", and the protocol says so in advance.

## Decisions

1. **Arms and rows.** One case (below), four grids `h` 0.4, 0.2, 0.1, 0.05 µm, three arms:
   - `top-terrace` (new, set `M1`): the design note's rule; the verdict arm. Rows `v4t-<h>`.
   - `uniform-facet` basal (V1b's arm, unchanged): one M1 basal law on every crystal face, the
     window area factor everywhere. Diagnostic: it separates the top-terrace test from the
     nonlinear law at corners, the design note's "first suspect". Rows `v4u-<h>`.
   - `constant` at `alphaHK` 0.1 (V1's arm, unchanged): the mark's positive control on this
     geometry and stepping. If its length or radius differs by 5% or more between the two finest
     grids, the results page says the V4 verdict cannot be laid on the facet rule. Rows `v4k-<h>`.
   - One domain row, `v4d-0p1`: `top-terrace` at 0.1 µm with core 8.0 x 12.0 µm and outer extent
     2,400 µm, read against `v4t-0p1`. Rule 14A: the domain could move the rim; the core-margin
     check does not measure the effect; it costs about two minutes.
   Ids use `0p4`, `0p2`, `0p1`, `0p05`. Thirteen rows.
2. **Case.** -5 C, 101325 Pa, `sigma_inf` 0.01, M1 from core unchanged (`d18d3086…`). Start: the
   cylinder of radius 2 µm and half-length 4 µm by cell-centre fill (exact on every grid). Uniform
   core 6.4 µm in r and 10.4 µm in z, then V1-V3 item 2's stretched grid (ratio 1.1, lowered to
   land) to 1,200 µm in r and z, monopole on both outer faces. These are the probe's, kept so the
   probe-agreement check is exact. Justify the far field by the monopole error, about
   `(L/R_out)^2 = (7/1200)^2 = 3.4e-5`, and V1-V3 item 4's admitted-pairs wording; the design
   note's "at least 200 crystal radii" is read on the equatorial radius (about 3 µm at 8 s); say
   this is a reading. Stop at 8 s; a readout at 4 s.
3. **The rule, exactly as the probe built it** (`v4lib.mts` header and `classify`): R1 to R7 of the
   probe summary, including its readings (exactly one filled neighbour; sense included; a run end
   is "step" when the supporting row or column continues past it, otherwise outside edge, axis or
   mirror plane; a down-step is an outside edge; kink and concave cells are never terrace cells).
   Reclassified with the faces and area factors after every completion event. State the probe's
   measured consequence (a cell switches only from facet law to one) as observed, not as a rule.
4. **Closure.** Top-terrace cells: V1b's closure (item 2) with the facet's M1 law and `F = 1`.
   Every other boundary cell: coefficient one, `G = D A / (h/2 + F X0)` with the window `F`,
   linear, for any sign of the cell value. One coefficient per cell, shared by its faces.
5. **Solver.** V1b's Newton (item 3) unchanged in tests and limits: outer 1e-11 with balance 1e-9,
   the inner targets, full steps, 50 steps, 20,000 iterations, the named failures, the enclosed
   vapor refusal. The Jacobian coefficient of a coefficient-one cell is its own conductance; the
   mixed system stays a convex M-function. The probe met these on about 5,000 solves at 0.05 and
   0.1 µm (largest outer 9.93e-12, balance 9.9e-10); the near-limit values come from V1b's inner
   forcing (`1e-3 m`), not from a float64 floor. Contingency, registered now: a named failure in any
   row stops the V4 reading, is diagnosed and recorded, and nothing reruns before a dated plan
   entry; tolerances never change silently. Starts: each row's first solve from `u = 0`; every later
   event warm. Check 5 on the first solve only: from `u = 0` and from the converged field of the
   constant arm at coefficient one on the start body (below the solution).
   `uniform-facet` and `constant` rows take their existing paths unchanged.
6. **Growth.** V1b's event stepping unchanged, plus an end time: the step that would pass `t_end` is
   cut there with partial fills and no completion (the probe's rule). The 4 s readout is computed
   from the state in force at 4 s without changing the trajectory (fills advanced on a copy; the
   field is the last solve's), so the 8 s run equals an uninterrupted one. Fields are published at
   4 s and at 8 s, with their sha256 in the row record.
7. **Measures** (probe's definitions, verbatim): `H_i`, `L`, `H_0`, `D`, `R0`, `Rmax`, `V`. Also
   recorded, for the finding: every solve's top-terrace runs (kind, line, ends), the basal rim top's
   width in cells time-weighted over 4 to 8 s, and the surface value of the rim top's outer cell at
   4 s and 8 s; define "rim top" exactly (the highest basal-up top-terrace run in the core; ties to
   the larger r).
8. **Verdict.** V4 is converged when, for `top-terrace` at 8 s, each of `L`, `R0` and `D` differs
   between 0.1 and 0.05 µm by under 5% of its 0.05 µm value (strict, as "under"). Otherwise it is
   not converged: G4's V4 reading is "not converged", the finding is recorded (with the probe's
   mechanism, now measured), and January narrows as the WP4 list states. Reported, not deciding:
   every pair at 4 s and 8 s; the increments and observed orders over the three finest grids;
   the growth-relative differences `(L - 4 µm)` and `(R0 - 2 µm)`, because the probe showed `L`'s
   relative difference can pass while its growth does not converge; `V` and `Rmax`.
   F9 marking rule: hit when `D`'s (0.1, 0.05) pair is under 5% and its (0.2, 0.1) pair is not;
   otherwise a miss.
9. **Probe agreement** (implementation check, not a forecast): the solver's `v4t` rows at 0.4,
   0.2, 0.1 µm (4 s and 8 s) and 0.05 µm (4 s) equal the probe's `L`, `R0`, `D`, `V` within 0.1%
   relative; a larger difference is diagnosed before the table is read, both values reported.
   Likewise the probe extension's `v4u` and `v4k` rows (see below).
10. **Forecasts** cover only what no scratch run has seen: `v4t-0p05` exact to 8 s, `v4u-0p05`,
    `v4k-0p05`, `v4d-0p1`, and the verdict. Number from F39 (WP3 takes F37, F38). One hits only when
    every clause holds on every row it names, counting a row only when every solve converged.
    Proposed set (the drafter sets numbers from the probe and the probe extension, and the
    challengers test them):
    - V4 reads not converged, with `D`'s finest pair at 8 s at 5% or more.
    - `v4t-0p05` at 8 s: `L`, `D` and `R0` inside stated ranges (from the frozen-field row and its
      measured batching error).
    - The constant control converges in `L` and `R0` (finest pair under 5%).
    - A forecast on `v4u`'s `D` convergence, from the probe extension's three grids.
    - `v4d-0p1` against `v4t-0p1`: `L`, `R0`, `V` within a stated percent, `D` within a stated
      percent (the plateau noise makes this uncertain; say so).
    - The basal rim top's time-weighted width at 4 to 8 s stays between 2 and 6 cells on all four
      grids (the mechanism).
    - Cost: every row under an hour, all thirteen under N core-hours.
11. **Checks** (V1b item 8's numbering kept where it applies): 1, 2, 3 (the harness's own copy of
    the classification and closure), 5, 7 (`F = 1` on top terraces, the window rule elsewhere), 8,
    9, 11 (after the V4 code, the 46 V1-V3 rows and the 20 V1b rows rerun with field digests equal
    to the committed ones), plus 12 (new): the harness's own classifier, written from this
    protocol's text and not copied from the solver, agrees with the solver's class and law on every
    boundary cell of every published field state; and 13 (new): at 8 s every filled or partly filled
    cell lies at least 3 µm inside the uniform core, else the row is invalid. Controls by module
    replacement: a classifier that makes every terrace a top terrace must fail checks 3 and 12; an
    area factor not reset to one on top terraces must fail checks 3 and 7. Answer Rule 14A in the
    protocol for 12 and 13.
12. **Package.** `solver-axi/src`: a new `terrace.ts` (classifier, law per cell); the arm and mixed
    closure in `kinetics.ts` and `newton.ts` (per-cell law; V1b's path unchanged); the end time and
    reclassification in `growth.ts`; exports in `index.ts`. Imports stay `@vcc/core` and own files.
    Harness: `--set v4` for `rows` and `table`; roster in `cases.ts`; measures in `shapes.ts` or a
    new file; the copies in `checks.ts`; the V4 table in `table.ts`. Tests: new
    `solver-axi/test/terrace.test.ts` (hand-built shapes: cylinder, hollowed column with a rim,
    one-cell spike, staircase, kink and concave cells, axis and mirror-plane ends, a down-step);
    growth tests for the end time and the 4 s readout; the two controls in
    `negative-controls.test.ts`; harness tests of the verdict and F9 marking on constructed
    records. `runner/test/suite-integrity.test.ts`'s `solver-axi` floor 8 to 9, nothing else at
    the root. Rows to the ignored `out/phase10-axisymmetric-v4/`; table, row records, logs,
    receipt, review and results page to `evidence/phase10-axisymmetric-v4/`, pinned; the probe
    and challenge folders committed and pinned with the registration. Fields stay in `out/` with
    their digests in the row records (Rule 15: their NAS fate at worktree closeout as the V1 and
    V1b fields').
13. **Costs.** From the probe (non-transferable, Rule 11): `v4t` 1.1 s, 10.9 s, 124 s and about
    32-34 min to 8 s; the probe extension's for `v4u` and `v4k`. Rows are independent and run as
    parallel processes (state the concurrency), each under the one-hour rule, so no resume code.
14. **Execution.** Code with tests; check 11; rows; table; results page; one non-author review;
    exact `npm.cmd test`. V4's table by Dec 18 (WP4's check date); G4 reads it on Dec 24.
15. **Not in V4** (Plan changes entry): the design note's second hollow-depth readout "with a
    stated physical reach". The probe places the non-convergence at the rim top, a top terrace that
    a reach on lower terraces does not change, while length, which includes the rim, does not
    converge; and a physical surface-diffusion length is unanchored (the 2015 paper cites about
    5 µm and about 10 nm). The reach moves to January's question as one candidate rule. Also not
    in V4: relief under one cell, any physical claim, a second temperature or far field.

## Style

Plain English, short sentences, the plan's register. Numbers copied from named files with their
path. Rule 7: write `alphaHK`, never a bare Greek name, in identifiers and prose; no bare `beta`.

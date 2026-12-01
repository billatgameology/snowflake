# Non-author review of the WP4 V1b results

One bounded review of V1b (AGENTS.md Rules 10 and 13).

- **Reviewer:** Claude Sonnet 5.5. The V1b protocol, this results page and the orchestration were
  written on Claude Opus 5.5; the build's implementation parts ran on Claude Opus 5.5 and its
  conformance check on Claude Sonnet 5.5.
- **Shared context:** the author's brief named the contract (the V1b protocol, its marking rules,
  the Plan changes entry and the V1–V3 items it cites), the commits, the files and five tasks. The
  reviewer did not see the author's conversation or the build's notes. It was read-only on the
  repository and wrote scripts only to scratch.
- **Reviewed:** code at `6c2ad4f`; the table, row records, logs and results page at `df4b3df`,
  before the corrections listed below.
- **Verdict:** no blocker.

## What the reviewer re-executed

- **The table.** `table --set v1b` from the evidence rows and the check 11 regression rows into
  scratch: byte-identical to [`table.json`](table.json).
- **Independent recomputation**, with its own script importing only `core/src/libbrecht.ts`, the
  Node standard library and the row files, for all twenty rows:
  - static rows: `R_eq` rebuilt from the filled cells and the grid edges, `s*` bisected, the
    reference `R_eq (sigma_inf - s*)/sigma_inf` and the solver total from the half-plane uptake;
    errors equal to the table's, references within 4.4e-16 relative;
  - growing rows: `t(1.5 R0)` by 64-point Gauss–Legendre in `R`, with `R0` from the start cells
    equal to the row's; errors equal to the table's;
  - control rows: +95.8559% and +9.7694%, as the table reads.
- **Verdict logic:** the four marks, compactness, both controls beyond 2%, no failed check on any
  row, every solve and event converged, F34 to F36 by their registered rule (held-out rows only,
  converged), and check 11, with all 46 regression fields hashed independently against the
  committed digests (46 of 46 equal). The twenty committed row files are byte-identical to those in
  `out/`, and every field digest matches its record.
- **The page:** errors, coefficients, largest check values, row counts, uptake ratios, ledger, wall
  times, field bytes, kinetic shares and probe agreement recomputed and matched, except the
  findings below.
- **The code:** the closure bisection and per-cell sharing, the Jacobian (re-derived by implicit
  differentiation), Newton's right side and system, the inner and outer tests and the step limit,
  the enclosed-vapor refusal, the second CG entry's restart rule, and the starts;
  `npx.cmd vitest run solver-axi/test` (8 files, 88 tests) and the root typecheck.

## Not checked

The full suite (run separately; see Verification on the results page); a rerun of the twenty rows
or the regression (their recorded outputs, digests and references were checked instead); the
field-based checks 1, 2, 4, 5, 7 and 8 independently of the harness; the plan's Plan-changes prose
and the probe and challenge logs beyond `summary.txt`; the manifest digests; the host's CPU and
memory figures.

## Findings and what was done

| # | Severity | Finding | Done |
|---|---|---|---|
| 1 | should-fix | The page linked a review record and an exact-suite receipt that did not exist yet | Both are now recorded (this file and Verification) |
| 2 | should-fix | "The module-replacement controls fail in the exact suite run recorded below" had no receipt yet | The receipt is recorded; the two controls are in its passing `negative-controls.test.ts` |
| 3 | should-fix | "V1's constant-coefficient spheres, whose staircase and transport errors partly cancel" had no source | Now cited to the V1 results page, item 2, which shows the two opposite-signed errors |
| 4 | should-fix | "That matches V1's constant-coefficient lag (0.40 at 0.1, 0.52 at 0.01)" overstated it: the surface coefficient here is about 0.016 basal and 0.20 prism, and the lag is 0.40 and 0.30 | Reworded: of the same order, and smaller than V1's at a comparable coefficient |
| 5 | note | Commit, CPU and memory figures are not in the row records | Unchanged; the commit is the evidence run's parent and the host figures were read from the host |
| 6 | note | "The two starts agree within 1.3e-11" is a control row's linear starts; over the Newton rows the largest is 1.03e-11 | Reworded with both figures |
| 7 | note | The plan's forecast rows F34 to F36 still read "open" | Marked in the plan |
| 8 | note | Check 3 tests a growing row's recorded measures in ratio form while the solver tests the product form | Unchanged: the ratio form is the stricter side, and the largest recorded measure is 9.9949e-12 |

No finding was left unanswered, and no second review ran (Rule 14B).

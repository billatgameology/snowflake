# Review record

Phase 10 two-month program, work package WP1b (decision 0064). One review engagement by a model
other than the author, in two parts: the implementation before any registered row, and the results
page after the rows. Rule 10 provenance and limits are stated for each part.

## Part 1 — the implementation, before any registered row (2026-11-30)

**Who.** The implementation was written on Claude Fable 5.2. The author launched workflow
`wf_831c6dee-c83` on the working tree that became commit `c47bf12`. It ran three readers on
Claude Opus 5.5, each with a fresh context and one lens: the law in the solver and registry;
whether the tests would catch a wrong implementation; the known-answer harness and the
acceptance step. Each reader's findings above note level were then
given to a second reader on the author's model, Claude Fable 5.2, with a fresh context and the
instruction to refute them. The readers shared no context with the author beyond the repository
and a brief naming the files and the authority texts. They were told to run no repository test
or command and to write only in a scratch folder. After part 1 the maker switched the
session's model to Claude Opus 5.5, the readers' model, which wrote the results page; part 2 is
therefore on a third model.

**What the readers executed themselves** (scratch scripts, not retained in the repository):

- The solver at `55c1343`, taken from Git and run against the working-tree core, compared with
  the working-tree solver: 16 configurations of `legacy-v3` and `aggregate-hv-g1h1-v4/v5/v6`
  (fixed-value and monopole shells, noise off and on), 60 growth steps each, bit-identical in
  the field, the fills, the attached set, every step report and the ledger text.
- Three growth runs under the new policy (21 to 25 steps, over 6000 boundary pixels each): the
  per-pixel identity held to 2.7e-16 of the candidate, no pixel with a positive candidate had
  negative exchange, the facet area matched an independently written rule on every pixel, and
  each fill increment matched `A_b·alphaHK·v_kin·sigma_b·Δt/Δx`.
- The committed v6 table reassembled from the committed rows with the changed harness, byte for
  byte, and its sha256 against the constant the acceptance step checks.
- Six probe-known rows built and joined under the new policy in process: sweep counts equal to
  the design probe's, single totals within 2e-9 of the probe's, growth over transport within
  1.8e-9 of 1, and each row refused by name by a v6 table.
- Mutated copies of the boundary solve and of the acceptance step, run against transcriptions
  of the tests.

**Findings and what was done.**

| # | Finding | Level after the second reader | Disposition |
|---|---|---|---|
| 1 | The check of the stored coefficient against recomputed production kinetics used a tolerance of 1e-6 where the protocol registers the solve's residual tolerance; its comment was wrong (measured agreement 3e-14) | should-fix | Fixed: tolerance 1e-9, comment corrected |
| 2 | The forecast-mark tests left clauses of F19, F22 and F24 without a failing control (found by the second reader by running mutated copies) | should-fix at most | Fixed: one test gives each clause its own failing control; see the executed mutation check below |
| 3 | A row that would miss F18 is refused by the table step, so the acceptance step could never mark F18 a miss; it marked every forecast not scored without naming the row | note | The acceptance file now copies the table's refusals. The protocol now says F18 is then marked by hand from the refused row's totals and that such a miss stands (plan, protocol item 8) |
| 4 | With a probe file lacking a row, forecasts were scored while the preconditions read not met; criteria (b) and (c) were not gated on the preconditions | note | Fixed: the probe comparison is read first, and a failed precondition leaves every criterion not met and every forecast not scored |
| 5 | The registered control "weights `[20]` by 1 fails the growth-equals-transport check on a prism" was argued by arithmetic, not run through the harness | note | Fixed: executed through the harness with the solver's area replaced |
| 6 | The assertion "none removes vapor without credit" in the identity helper only shows the rate is positive; the placed fill is checked in another test | note | Comment corrected to say where the placed fill is checked |
| 7 | Refusals that live only in the command line (a saved field or an output directory of another policy, a control table that is not the committed one, exit codes 3 and 4) have no test, and a test header claimed more than the tests hold | note | Header corrected. Each refusal was run by hand at the committed fixes and its output kept in [`checks/cli-refusals.log`](checks/cli-refusals.log) |
| 8 | The acceptance step trusts the table step's derived fields instead of recomputing them | note | Not changed: no accidental route to an inconsistent table was found, and part 2 of this review recomputes the verdict from the row files independently |
| 9 | The damped boundary solve stops contracting on a very coarse grid under production kinetics (`Δx/X_0` 352: v6 throws on its first step; the reader reports the new policy throwing on step 11) | note | Inherited from the aggregate solve by the record's wording. Recorded in the plan's traps table with the subnormal case. The author reproduced the v6 throw exactly; in the author's re-run with default options the new policy ran 30 steps at that grid |
| 10 | One balance refusal in the table step (reported exchange against summed sink, 1e-9) was not in the protocol's list | note | Registered in the protocol before any row |

No finding was a blocker: none could change a registered number or silently corrupt evidence.

**Executed mutation checks by the author, after the fixes** (scratch scripts; each mutant is one
changed clause in the real source file, the real test files are run, and every file is restored
and verified byte for byte):

- The acceptance step: 28 of 28 one-clause mutants fail its tests
  ([`checks/mutation-acceptance.json`](checks/mutation-acceptance.json)). They change a bound,
  a row list, an inclusive comparison or a conjunct of F18 to F24 (16 mutants), of criteria (a)
  to (c) (7), the gating on the preconditions (2), the reference comparison, the growth-equals-
  transport requirement and the copy of the table's refusals (1 each).
- The law, the registry, the harness reading and the runner refusal: 19 of 19 mutants fail the
  policy's five test files ([`checks/mutation-law.json`](checks/mutation-law.json)). They
  omit the facet area from the fill or from the sink; evaluate the coefficient at the candidate;
  use `1/7` or `3/7` for `3/14`; apply the prism area to `[02]`, to `[01]` or to a clamped
  count; take the boundary value from the opposing pixel as `aggregate-hv-g1h1-v4` does; drop
  the drift meter; apply noise to the sink only; accept a timeline event; report the
  pre-sweep value as the candidate; read the harness growth total without the area; score a row
  in a table of the other policy; loosen the boundary solve; clamp a non-positive candidate;
  leave the `[20]` pixels out of the exchange total; accept the runner flag. Under the
  exchange-total mutant no maintained-shell relaxation converges, so its full run only waited
  out test timeouts and was stopped by hand after 17 minutes. It was run again alone with
  `--bail 1`, and the first identity test fails at once: reported exchange 0.0716 against
  0.0936 summed over the pixels
  ([`checks/mutation-law-m16.json`](checks/mutation-law-m16.json)).
- The scripts are in [`checks/`](checks). Each mutant edits the real source file, runs the real
  test files, restores the file and verifies its bytes; all files ended byte-identical.

**Limits of part 1.**

- The readers ran no repository test, no runner and no harness command, by instruction. Their
  statements about the tests come from reading and from transcriptions; the executed mutation
  checks above are the author's.
- 28 of the 34 registered rows were not run by any reader, the 23 forecast rows on purpose.
- D6h invariance was argued from the code by the law reader, not executed by a reader; the
  repository's own symmetry tests are the executed check.
- The fixes made after the readers' findings were not reviewed again by a non-author.
- Hostile control of the maker's machine or repository is outside the threat model
  (decision 0042) and was not considered.

## Part 2 — the results page, after the rows

**Who.** The results page was written on Claude Opus 5.5. The author launched workflow
`wf_33f15edb-4ce` on commit `c3f2512`. It ran one reader on Claude Sonnet 5.5, a model that
wrote no part of this package, with a fresh context, the authority texts named and the
instruction to recompute the verdict from the row files rather than from the table. A second
reader on Claude Sonnet 5.5, also with a fresh context, tried to refute each finding above note
level. Both were read-only, ran no repository test or command, and wrote only in a scratch
folder. An exact `npm.cmd test` ran on the same commit at the same time.

**What the readers executed themselves** (scratch scripts, not retained in the repository):

- Every single-total, transport and growth error of the 34 rows, from the lattice and reference
  row files. All 136 compared fields of [`table.json`](table.json) agree to 4.4e-16. The v6
  errors agree with the committed v6 table to 1e-12.
- Criteria (a) to (c), the marks of F18 to F24, the G2 bands at the six marks on both totals
  and the twelve K4 pairs, on the error and in free space. Every reading agrees with
  [`acceptance.json`](acceptance.json).
- The free-space transform, rebuilt from the reference fields with the table step's formula.
- The aggregates the page and notes quote: sweep totals and ratios, summed wall time, longest
  row, residual, divergence identity, smallest local exchange, identity residual, reference
  standard error.
- 170 numbers on the page and in the notes, each against the artifacts.

**Findings and what was done.**

| # | Finding | Level after the second reader | Disposition |
|---|---|---|---|
| 1 | F22's radius-12 value read +1.73%, a second rounding of +1.725%; the value is +1.7246% | should-fix | Fixed: +1.72%, on the page and in the plan |
| 2 | The page's list of what the record leaves untested omitted slow-kinetics convergence on rounded surfaces, and said "beyond the unit tests" where the record says "beyond the identity" | should-fix | Fixed: the item is added, noting the `alphaHK` 0.01 balls as a measured instance; the record's wording restored |
| 3 | The limits said another reference-body convention would move every error by the same relative amount; WP1 said the corresponding amount, which differs by row | should-fix | Fixed: WP1's wording, and that this record did not test it |
| 4 | The half-cell-offset reading was carried over as settled, and read as covering spheroids and prisms although WP1 accounted for it on balls only | note | Fixed: attributed to WP1's accounting on balls, not re-tested here, an inference elsewhere |
| 5 | The marked ball read +5.0% yet was banded recorded; its margin over the pass line is 0.004 points | note | Fixed: the cell shows +5.004% and the margin |
| 6 | "Closer to its reference" could be read as evidence of a more physical policy | note | Fixed: (a) is called a guard, and a bullet says static-row agreement is not evidence of the more physical surface placement |
| 7 | The notes stated as fact that the 3.3e-10 identity residual is the last sweep's change, and pointed to a final suite receipt that did not exist yet | note | Fixed: marked as an inference; the receipt now holds the run on `c3f2512` |

No finding was a blocker: none changes a criterion, a forecast mark, a gate band or verdict,
or a stated conclusion. The figures recomputed from the rows match the published ones.

**Limits of part 2.**

- The readers did not recompute the probe comparison from the probe's summary, did not re-run
  the v6 bit-identity check or the restart proof, and did not review the implementation, which
  part 1 covered.
- Whether the row files were produced by the commands and commit they name was read from their
  run blocks and the roster log, not re-run.
- The second reader confirmed the findings it was given and recomputed one row itself; it did
  not repeat the full recomputation.
- The fixes made after part 2 were not reviewed again.

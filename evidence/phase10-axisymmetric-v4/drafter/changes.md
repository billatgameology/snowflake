# WP4 V4 protocol: change log of the revision (2026-12-01)

Reviser: the drafter's model (Claude Opus 5.5), read-only for the repository. Input:
`drafter/protocol-draft.md` and the three challenge records. Output: `drafter/protocol-final.md`.
One line per finding: id, applied or rejected, what changed or why not. "Flagged" marks a change to
a decision in the author's brief, made because the finding showed it wrong on the evidence; the
final text's "For the author" items 9 to 17 list them. Every number touched was re-read from its
file; the one new measurement is `drafter/revise-checks/top-terrace-window-f.log`.

## Numerics challenge

- N1 | applied, flagged | The "sharpens" causal sentence is replaced by the fixed-shape measurement (0.1268% to 0.1708% on a held crystal, uptake +0.63%); item 5 gains a fixed-shape reading (each v4t 4 s crystal split 2 × 2 and 4 × 4, and the start body's corner on the four grids); the finding is scoped to h/X0 0.70 and 0.35 with the start-body corner's 7.8%, 5.7% and 3.9% pairs; the design note's first failure mode is named as the association (brief items 7 and 8).
- N2 | applied, flagged | Item 4, the opening, Plan changes and a new Tried and rejected entry state v4u's three differences and register its reading (a pass shows that combination converges, not that the test causes non-convergence), citing start-corner-isolate.log; the optional isolating arm (about 2.5 min) is not added and is left to the author.
- N3 | applied, flagged | The control is read on L, R0, L - 4 µm and R0 - 2 µm at 5%, with the 21.7% and 15.5% thresholds and its scope stated (no D; v4u the only other hollow); F41 gains the growth-relative clauses and drops to 80% (brief item 1).
- N4 | applied | Item 3's "not a float64 floor" sentence now covers the outer measure only, the balance's float64 offset (up to 1.8e-10 at 0.05 µm) is stated, the contingency registers the stall's signature, accepts the residual risk with V1b's targets kept and registers a remedy for top-terrace rows (inner sum target max(0.5e-9, 1e-3 bal) U), and check 3 names the flux form (harnessFluxTotals).
- N5 | applied, flagged | F43's basis now cites the jitter test, the plateau rationale is removed, and the bounds are tightened to 0.1% (L, R0, V) and 0.5% (D) at 75% (brief item 10).
- N6 | applied | The rim top's outer cell is recorded at every solve and reported as a 4 to 8 s time-weighted mean, minimum and maximum beside the snapshots, with rim-analysis.log's numbers and "no trend is read from a snapshot".
- N7 | applied | F39 and F40 cite the same-grid 4 s errors (L +0.33%, D +1.43%, R0 -0.17%) and the values they imply (D about 2.26 µm, pair about 18.4%); F40 says its L range rests on the frozen-field row, not on the exact trend's 7.06 µm.
- N8 | applied | Check 5's argument cites the start-body values from start-check5.log (largest basal s 0.1349% to 0.1823%, alphaHK(s*) F at most 0.645 to 0.781, starts agreeing to 5.0e-12 or better).
- N9 | applied | The observed order is not computed for a zero increment or a sign change (increments reported); D > 0 on v4t-0p1 and v4t-0p05 at 8 s is a precondition, else the verdict is not read; harness tests cover these cases.
- N10 | applied, flagged | Probe agreement is expected bit for bit and any difference above 1e-6 relative is diagnosed, citing the 1e-6 jitter result (brief item 9's 0.1%).
- N11 | applied | The HEAD gap is updated to the state at the end of this revision: HEAD a59f362 and a clean tree (dirty again at this revision's start with another session's solver-cpu work, committed in a59f362); the committed-tree rule and the run commit are in items 1 and 10.
- N12 | applied | Plan changes says 13.8% divides by the coarse value and 12.10% is the protocol's pair; the summary's 4 s figure already uses the fine value.
- N13 | applied | Item 9 and F45's basis cite the twelve-process concurrency measurement (1.1 to 1.2 times).

## Rules challenge

- R1 | applied as a requirement | Item 1 requires one bounded search of Libbrecht's later cellular-automaton and surface-diffusion output, recorded in a dated note before the registration commit; the search itself is outside this read-only revision and is listed as a blocker.
- R2 | applied, one clause rejected | Item 10 requires a clean tree at one named commit or one recorded detached worktree, each run block records the commit and a clean flag, and the table refuses unclean or mixed-commit rows and records its own commit; refusing rows whose commit differs from the table's is rejected, because a table-only fix would then force rerunning all thirteen rows.
- R3 | applied | The table reads exactly the thirteen ids once each, refuses duplicate, unknown and missing ids, records each record's sha256, and superseded runs go to out/phase10-axisymmetric-v4/superseded/ and are cited, with a Rule 14A line.
- R4 | applied (second option) | Item 7 says v4t-0p05 at 8 s rests on agreement at the other seven (grid, time) pairs plus checks 3, 8 and 12, a limit the results page names; the per-cell fill recomputation is not added because the cut and readout code is covered bit for bit at seven pairs and by the growth tests (Rule 14B).
- R5 | applied | A control that reads a down-step as a step is added (must fail checks 3 and 12 and the down-step shape), with a Rule 14A line, and every control first passes unmutated; the probe's v4t-0p4 states have a down-step at the rim top's inner end (revise-checks log).
- R6 | applied | Every control reports how many cells its mutation changed and is void at zero; the area-factor control counts top-terrace cells with window F not one, 6 of 18 on the probe's v4t-0p4 state at 8 s (revise-checks log).
- R7 | applied (first option), flagged | F44 forecasts only the 0.05 µm width (3.0 to 5.0 cells) and is no longer called the mechanism; the coarse widths are reported, not forecast (brief item 10).
- R8 | applied | Marking rules: F44 is read over 4 to 8 s and misses without a rim top there; F43 is marked on |(v4d - v4t)/v4t|; F39 is retitled and marked on D's pair alone; and "ranges inclusive, under strict, or more inclusive" resolves the clash between "under" and "bounds inclusive".
- R9 | applied | Item 9 cites decision 0064 item 8 as the plan applies it (Plan changes, 2026-11-30, the maker's decisions after WP1b), adds a load check on v4t-0p1 that stops the 0.05 µm lanes for a dated entry if v4t-0p05 projects over 60 min, and records actual concurrency and peak memory.
- R10 | applied | "Not in V4" now gives the reason as an association from one probe run (L - 4 µm 12.10%, H_0 pairs about 2%), not as fact.
- R11 | applied | Four bracketed notes in the design note: the far-field reading, shared solves not used, the second readout not reported, and (under N2) the first suspect not isolated.
- R12 | applied, flagged | (a) G4's reading is stated in every branch, an unread verdict or a failed control holding January's plan for the maker; (b) the per-solve arrays move to an events file in out/ under decision 0061, with the committed record kept concise.
- R13 | applied | The review derives the hand-built shapes' classes and runs from item 2 alone and compares; the Plan changes provenance is filled from the challenge records, except the rules and facts challengers' model and shared-context status, which their records do not give (listed as a blocker).
- R14 | applied in part | (a) and (c) are in item 6's Scope bullet; (b)'s "does not by itself bear on the 3D oracle" is rejected because accepted decision 0063 says a G4 non-convergence "also bears on the 3D oracle", so the text keeps 0063's words and adds that V4 measures no oracle rule and no number transfers except through V5.
- R15 | applied in part | (a) the table reports solve-for-solve equality; (b) check 13's 2 µm is marked as chosen after the probe; (c) the prism bound (1.20%) and the per-cell condition are stated, but the claim that the comparison needs the condition at the lower field is rejected: with the solution's conductances frozen, the M-matrix comparison needs alphaHK(s*) F <= 1 only at the solution.
- R16 | applied | (a) Item 6 says 8 s was chosen after the probe and a 4 s and 8 s disagreement is reported; (b) the exact-5%, 4.999% and reversed-direction cases are in the harness tests; (c) the hand scan reruns over all four folders at the registration commit, with date and count.

## Fact check

- FA1 | applied | The HEAD gap names 1fa4b6b and f509f38 for the plan's 969 lines (873 in WP3) and 218f0e0, 1e8e876 and a59f362 for solver-cpu, and lists the three paths that were dirty at this revision's start.
- FA2 | applied | "523 ms per solve as wall time over solves, where the table's mean is 520.3 ms" and "about 43 minutes (31 × 1.40)".
- FA3 | applied | About 14,000 events, about 12 MB in all and about 3 MB for v4t-0p05; the arrays now stay in out/ (R12).
- FA4 | applied | Item 10 says the lint skips every extension it does not list, among them .mts, .ps1, .txt, .log, .err and .json, and the hand scan covers probe, extension, challenge and drafter at commit time.
- FA5 | applied | The exception names F45's cost; F44's in-sample grids are gone under R7.
- FA6 | applied (moot) | The frozen-field sentence it qualified is removed from F43's basis under N5.
- FA7 | applied | Check 5 cites start-body values and gives the prism bound of 1.20%.

## Other changes by the reviser

- Gap added: `v4-protocol/rule7-scan.mjs` fails `lint:rule7` on its line 11 (the Greek pattern has no waiver), checked with `node scripts/lint-rule7.mjs --file`; it needs a `rule7-waive:` marker if committed.
- New measurement: `drafter/revise-checks/top-terrace-window-f.mts` and `.log` (counts of top-terrace cells with window F not one, and of down-step ends, on the probe's v4t states at 0.4 and 0.2 µm), cited by controls R5 and R6.
- The frozen-field row's role in the first Tried and rejected entry now names F39 beside F40 and F44, which use it.

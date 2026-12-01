# V5 protocol revision: change log (2026-12-01)

Reviser: a Claude Opus 5.5 subagent, read-only for the repository. Draft `drafter/protocol-draft.md`,
final `drafter/protocol-final.md`. Every number the revision adds or changes was recomputed by
`drafter/revise/revise-derived.mjs` from the probe's run records and comparison files (log
`drafter/revise/revise-derived.log`) or read from the named challenge log; all matched, except
N-N2's +3.8e-6, which recomputes as +3.735e-6 and is quoted as +3.7e-6. No solver was run.

## Numerics challenge (`challenge-numerics.json`)

- N-B1 — applied, parts (1) to (4): item 2's reason now says one uniform law stands for both facet classes and that the oracle's `[10]` (0) and rough (1) pixels are represented by no arm (26.74% of case C's demand on rough pixels); the estimate is retitled "the oracle against the uniform-facet model", rule difference first, the top-terrace value quoted as another rule's reading, not as a "bracket" (an arm on the oracle's table is unbuilt and its reading unknown); Scope reads "two kinetic rules and two discretizations"; the driver records per-class pixels and demand rates, read-only. Part (5) is the author's open maker question, with a recommendation.
- N-S1 — applied: `x_G` and `x_D` read from an equal start (item 3), the fixed-time reading reported beside; F46 re-based (1.0% to 3.5%, -0.5% to 1.0%), F47 on equal-start `x_G` with confidence 85% lowered to 65%; `x_G` named the change from halving the fill-CFL. Flagged: departs from brief item 3's "read at that row's t1 and t2".
- N-S2 — applied: "the last increment", the remaining error exceeding it while the order stays below one, and the 2.93 and 2.89 point geometric tail as arithmetic (item 5, Plan changes).
- N-S3 — applied: the v6 rows at 0.04375 µm now test the reading's second reason (results page states a failure; verdict unchanged); putting the reading to the maker before the rows run is listed for the author.
- N-S4 — applied: control (b) no longer claims the mark "sees the kinetic resistance"; item 5's Scope gives the sphere-split reach (-20% to -26% or +38% to +46%).
- N-S5 — applied: check S compares `f0` and the first event's partial volume within 1e-12 relative, the integer cell counts exactly.
- N-S6 — applied: Tried and rejected gives the measured reasons against `sigma_inf` 0.02 (stopped at 3,676 sites; lower kinetic share) and drops "not compact"; item 2 says case C reads 0.453921 over 500 to 2000 sites; Plan changes corrects the summary.
- N-S7 — applied: `v5s-c7` stops at the first update starting at or after 14.648307646109096 s; an oracle row not bit-identical to its probe run stops the table until a dated plan entry; cost now 1,300 to 1,540 s (about 17 more updates). Flagged: departs from brief item 3's "run to the case C v7 row's t2".
- N-N1 — applied: the apothem bullet now says under 0.002 points at exact start mass; F5e dropped as nearly in-sample, its two rows reported beside the probe's centre-start values.
- N-N2 — applied: the extent-doubling result is cited in item 3's Grid (-1.4e-5 and +3.7e-6 relative).
- N-N3 — applied: O1's and O3's Rule 14A answers name what item 6 already covers and what each adds.
- N-N4 — applied: item 2 notes the layer-and-ring steps of `c/a_c` (0.466321, 0.529107) and that the bound describes this trajectory and interval.
- N-N5 — applied: each oracle row's box fill at `t1` is reported (probe 0.926, 0.736, 0.712, 0.648); the start rule is unchanged.
- N-N6 — applied: solver-axi probe agreement at 1e-6 relative, V4 item 7's standard (selftest 2.2e-16). Flagged: departs from brief item 7's 0.1 points.
- N-N7 — applied: the mark names the oracle as reference, the estimate solver-axi.
- N-N8 — applied: a named failure on a solver-axi row returns to the author before any rerun (V4 item 3); the invalid-row clause cites the WP1b trap row.

## Rules-and-facts challenge (`challenge-rules-facts.json`)

- RF1 — applied in part: O3 decides on `v5o-c7` only and is reported on the other oracle rows. Rejected: making an invalid `v5s-c7` non-deciding, because brief item 6 and V1b item 6 make every row's convergence and checks verdict-bearing, and N-S7's stop keeps the 17-layer clause out of reach (17 layers after about 16 s).
- RF2 — applied: every state reading is taken after `relaxField()` and before `advanceSurface()`; the difference from the probe's pairing is stated; item 6 compares only times, masses, `zLayers` and `r`.
- RF3 — applied in part: O4 and O5 merged, "Not in V5" cut to one sentence, per-grid costs trimmed, F5e dropped, length stated in lines and words (105 lines, 5,606 words; draft 4,585). Rejected: folding F5b into F5a, because it is the brief's forecast; it stays as F47, a conditional forecast (RF7 (a)).
- RF4 — applied: the probe runs' `events.jsonl` and `snapshots.jsonl` stay out of Git under decision 0061, with an extract of item 6's fields (781 records, about 80 KB) and digests committed. Flagged: departs from brief item 11; V4 committed its probe run records whole.
- RF5 — applied: the table recomputes with `checks.ts`'s own copy of item 3, importing nothing from `crosscheck.ts`; the constructed-record tests run both copies.
- RF6 — applied: tests show each refusal of O2, O4 and R by name beside a passing counterpart.
- RF7 — applied: (a) F47 named as resting on one unseen quantity and the marking sentence amended; (b) F5e dropped; (c) ids F46 to F50; (d) F48's 1.15 to 1.20 against the brief's 1.21 listed for the author; (e) ratios over `v5s-c7`'s growth added to item 5 and R.
- RF8 — applied: the second reason now reads "the 10% mark at 0.35 µm does not separate", with a registered test, and the text says the reading was chosen after the probe.
- RF9 — applied: the case, the compactness bound and the denominator are named as overrulable readings, with the reported numbers read under each overrule.
- RF10 — applied: the intro and Plan changes name what the audit recomputed and the files it did not.
- RF11 — applied: equal-time ratios 1.429 to 1.698; the estimate, with N-S7's longer stop, is 1,300 to 1,540 s.
- RF12 — applied: the header's untraceable 18 MB is gone; item 1 keeps the traceable 1.9 MB per case C row.
- RF13 — applied: the waiver instruction is dropped (the lint passes a span that is exactly one bare stem).
- RF14 — applied: the header's tree note now gives HEAD `0404235` and V4 registered at `176329f`.
- RF15 — applied: one sentence on M1's currency check (V1b item 1) and no new parameter.
- RF16 — applied: "the only M1 kinetics that has met a mark"; the oracle's other classes are stated.
- RF17 — applied: control (c) is read from the exact `npm.cmd test` receipt, as in V1b.
- RF18 — applied: O4 refuses a mode record whose key set differs from `modeRecord()`'s fifteen at the V5 commit and compares the mode values as exact strings.
- RF19 — applied: the ratio subtracts the row's own start volume.
- RF20 — applied: (a) the companion edit is its own sentence after "(decision 0063 item 4)."; (b) "the only file of this harness"; (c) the foreclosure is quoted from decision 0063's Consequences and "read here as covering finer oracle cells".
- RF21 — applied: "32 rows ..., top-up and centre starts", and the set behind 0.57 to 0.92 is named.

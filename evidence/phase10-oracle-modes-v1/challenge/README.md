# WP3 protocol: maps, challenges and the numerics probe

The scratch work behind the
[WP3 protocol](../../../docs/plans/phase10-two-month-program-nov30.md#wp3-protocol-registered-2026-12-01-before-any-wp3-code),
registered on 2026-12-01 before any WP3 code. These are labelled scratch prototypes and review
records, not solver results and not evidence from any WP3 test. Numbers the protocol cites from
them are prototype values. Numerics verification and development evidence only.

## Provenance (Rule 10)

One workflow on 2026-12-01, under the author's brief, ran:

- three read-only maps, of the code, the archived assets and the costs;
- a draft;
- three read-only challenges of the draft, on numerics, rules and facts;
- a revision that applied the challenges' findings.

Models:

| Step | Model |
|---|---|
| Code map, asset map | Claude Opus 5.5 |
| Cost map | Claude Sonnet 5.5 |
| Draft | Claude Opus 5.5 |
| Numerics challenge | Claude Opus 5.5 |
| Rules and facts challenges | Claude Sonnet 5.5 |
| Revision | Claude Opus 5.5 |

Each agent worked from decision 0065, the repository at `3fc5a80` (unchanged in every path WP3
touches through `9c0eadc`) and the files named in its brief, without the session's conversation.
None edited the repository. The asset map ran the read-only NAS commands of
[local assets](../../../docs/local-assets.md), `assets:verify --full` on both collections, which
passed. It opened no archive or member index.

## Files

**Maps** (`maps/`):

- `map-code.md`: the code map.
- `scalar-solve-check.mjs`: the code map's scratch scalar copy of the boundary solve. In this
  copy, the returned object's key is renamed from the bare Greek name to `alphaHK` for Rule 7.
  The script's output is unchanged: the original and the copy, rerun on 2026-12-01, print
  identical bytes (sha256 `9444cd51…`).
- `map-assets.md`, `ratio.mjs`: the asset map and its `dx/X_0` calculation.
- `map-costs.md`: the cost map.

Line 176 of `map-code.md` quotes the Rule 7 lint's banned forms, so the copy carries a
`rule7-waive` marker on that line. That marker is the only change from the scratch original.

**The numerics challenge's probe:** `exp-anderson.mjs`, `exp-anderson-fullgram.mjs`, `cold.log`,
`second.log` and `attach.log`. It ran the protocol's item 2 method on three N64 relaxations under
c025's conditions, starting from the seed. Its standard error output was empty. The log of the
run that recomputed the whole matrix was not kept; its numbers are in `findings-numerics.json`.

**Findings:** `findings-numerics.json`, `findings-rules.json` and `findings-facts.json` hold the
three challenges' findings as returned. There are 32: one blocker, 18 should-fix and 13 notes.
The blocker said the first-drafted 1e-6 stop could not fail test (ii).

**Checks** (`checks/`): the small verification scripts of the drafter and the challengers. They
check quotations against the record and facts against their sources. The drafter's own Rule 7
scan is not copied, because the repository's lint covers these files.

**Change log:** `changes.md` records, for each finding, whether the revision applied or rejected
it.

# WP4 V4 protocol: brief, code map, challenges

The scratch work behind the
[WP4 V4 protocol](../../../docs/plans/phase10-two-month-program-nov30.md#wp4-v4-protocol-registered-2026-12-01-before-any-v4-code),
registered on 2026-12-01 before any V4 code. These are scratch prototypes and review records, not
solver results and not evidence from any V4 row. Numbers the protocol cites from them are scratch
values. Numerics verification and development evidence only.

## Provenance (Rule 10)

- **Probe** (`../probe/`): one agent on Claude Opus 5.5, 2026-12-01, under the main session's
  brief. It built the design note's rule on solver-axi in scratch code and ran it on every grid.
- **One workflow** on 2026-12-01, under the author's brief (`brief.md`, written by the main
  session on Claude Opus 5.5), ran:
  - a probe extension (`../probe/ext/`) and a read-only code map (`maps/`), in parallel;
  - a draft (`../drafter/protocol-draft.md`);
  - three read-only challenges of the draft, on numerics, rules and facts;
  - a revision that applied the findings (`../drafter/protocol-final.md`, `../drafter/changes.md`).

| Step | Model |
|---|---|
| Probe, probe extension, code map | Claude Opus 5.5 |
| Draft | Claude Opus 5.5 |
| Numerics challenge | Claude Opus 5.5 |
| Rules and facts challenges | Claude Sonnet 5.5 |
| Revision | Claude Opus 5.5 |

Every agent after the probe worked from the brief, the probe, the plan, the repository (at
`9c0eadc`, and later commits that did not touch `solver-axi`, `core` or `verification`) and the
files its task named, without the session's conversation. The challengers also saw the extension,
the code map and the draft. None edited the repository.

## Files

- `brief.md`: the author's decisions, as the drafter received them.
- `maps/map-code.md`, `maps/grid-sizes.mts`: the code map and its grid-size script. The map's
  Rule 7 scanner, `rule7-scan.mjs`, is not copied: its pattern line names the banned letters
  without a waiver marker.
- `challenge-numerics.json`, `challenge-rules.json`, `challenge-facts.json`: the findings as
  returned. There are 36: one blocker, 20 should-fix and 15 notes. The blocker (numerics N1) was
  on the interpretation, not the verdict: a fixed-shape refinement contradicted the drafted
  sharpening mechanism.
- `numerics/`: the numerics challenger's scripts, logs and run records. It reran parts of the
  probe and extension, among them the fixed-shape refinement, rate jitter, the start-body corner
  at 0.4 to 0.0125 µm and Newton's balance traces. No challenger ran a held-out row.
- `../drafter/`: the draft, the final text, the change log, and the drafter's scripts and logs.

The probe's and challengers' 126 standard-error files were empty and are not copied. Every copied
file was scanned with `node scripts/lint-rule7.mjs --file` on 2026-12-01 (393 files, all clean).
`Math.random` appears only in prose that reports its absence.

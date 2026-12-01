# WP4 V5 protocol: brief, code map, probe audit, challenges

The scratch work behind the
[WP4 V5 protocol](../../../docs/plans/phase10-two-month-program-nov30.md#wp4-v5-protocol-registered-2026-12-01-before-any-v5-code),
registered on 2026-12-01 before any V5 code. These are scratch prototypes and review records, not
solver results and not evidence from any V5 row. Numbers the protocol cites from them are scratch
values. Numerics verification and development evidence only.

## Provenance (Rule 10)

- **Probe** (`../probe/`): one agent on Claude Opus 5.5, 2026-12-01, under the main session's
  brief. It ran the 3D oracle at -6 C and -8 C under both policies and solver-axi on every grid,
  except the rows the protocol holds out.
- **One workflow** on 2026-12-01, under the author's brief (`brief.md`, written by the main
  session on Claude Opus 5.5), ran:
  - a read-only code map (`map-code.md`, `map-work/`) and a probe audit (`map-probe.md`,
    `probe-audit/`), in parallel. The audit recomputed the probe's numbers from its raw records
    and reran 32 solver-axi rows bit for bit;
  - a draft (`../drafter/protocol-draft.md`);
  - two read-only challenges of the draft, one on numerics and science and one on rules and
    facts;
  - a revision that applied the findings (`../drafter/protocol-final.md`,
    `../drafter/changes.md`).

| Step | Model |
|---|---|
| Probe, code map, probe audit | Claude Opus 5.5 |
| Draft | Claude Opus 5.5 |
| Numerics and science challenge | Claude Opus 5.5 |
| Rules and facts challenge | Claude Sonnet 5.5 |
| Revision | Claude Opus 5.5 |

Every agent after the probe worked from the brief, the probe, the plan, the repository (HEAD
moved from `1e8e876` to `0404235` during the workflow, by WP3 commits to `solver-cpu` and
`verification/oracle-modes` only) and the files its task named. None saw the session's
conversation. The challengers also saw the code map, the audit and the draft. None edited the
repository.

## Files

- `brief.md`: the author's decisions, as the drafter received them.
- `map-code.md`, `map-work/`: the code map, with its record-size script and two diffs of
  `lk-solver.ts`.
- `map-probe.md`, `probe-audit/`: the probe audit's tables, scripts and logs.
- `challenge-numerics.json`, `challenge-rules-facts.json`: the findings as returned. There are 37:
  one blocker, 17 should-fix and 19 notes. The blocker (numerics N-B1) was that V1b's
  `uniform-facet` arm is not the oracle's law at -8 C. The oracle's v7 classification gives rough
  pixels `alphaHK` 1 and `[10]` pixels 0, and rough pixels carry 26.74% of its kinetic demand on
  the marked case. The protocol now states that V5 compares two kinetic rules as well as two
  discretizations.
- `numerics/`: the numerics challenger's scripts, logs and run records.
- `../drafter/`: the draft, the final text, the change log, and the drafter's and reviser's
  arithmetic scripts and logs.

## Not committed

- `probe/src-1fa4b6b`: a `git archive` of commit `1fa4b6b` with directory junctions. It is
  committed source.
- The probe runs' `events.jsonl` and `snapshots.jsonl` files: 22 files, 2,498,132 and 4,404,585
  bytes. These are full event and snapshot collections (decision 0061). They are kept unchanged
  in the ignored `out/phase10-axisymmetric-v5/probe-runs/` until the worktree's NAS closeout
  (Rule 15). `../probe/runs-extract.json` holds the fields the protocol's item 6 compares, 781
  records, and every omitted file's bytes and sha256.
- Copies of committed source: `map-work/head/`, `numerics/lk-solver-HEAD.ts` and the reviser's
  copy of the Rule 7 lint.
- A challenger's lint test file. Also the code map's Rule 7 scanner, whose pattern line names the
  banned letters without a waiver marker; its log is kept.
- 22 empty standard-output and standard-error files of the probe runs.

Every committed file was scanned with `node scripts/lint-rule7.mjs --file` on 2026-12-01: 283
files, all clean. `Math.random` appears only in prose and logs that report its absence.

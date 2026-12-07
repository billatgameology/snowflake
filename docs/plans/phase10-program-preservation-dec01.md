# Plan — Preserve the Phase 10 program's run outputs and downloaded sources on the NAS

- **Phase:** Phase 10, two-month program (WP3 and WP4 evidence-run outputs; the program's sources;
  from 2026-12-06, the HIL central-filling campaign handed over with WP0 and the task worktree's
  closeout)
- **Status:** A, B and C published, fresh-restored by the transaction and by the catalogue CLI,
  and registered active (2026-12-02 UTC, 2026-12-01 Pacific); their owner manifests, receipts,
  verification records and catalogue are committed (`d45f734`), and exact `npm.cmd test` passed
  there. D, the stepped-surface runs of January and the corner-cell follow-up, registered
  2026-12-05 (`6b350d7`), then published, fresh-restored by the transaction and by the catalogue
  CLI and registered active the same day; its bindings are committed (`1cc2f11`), and exact
  `npm.cmd test` passed there. E, the HIL central-filling campaign and WP0's readout of it,
  registered 2026-12-06 (`b8007fb`), then published, fresh-restored by the transaction and by the
  catalogue CLI and registered active the same day; its bindings are committed with WP0's results
  (`f585030`), and exact `npm.cmd test` passed there. Done for A to E. The program session retired
  the detached worktree on 2026-12-06 without a prune: its output was moved to the primary
  checkout's `out/`, then the clean checkout was removed (below). F, the task worktree's
  remaining run outputs, and G, two downloaded source copies, registered 2026-12-06 (`4ea92cd`) for
  the task worktree's closeout, then published, fresh-restored by the transaction and by the
  catalogue CLI and registered active the same day (Pacific); their bindings are committed
  (`d7eff88`), and exact `npm.cmd test` passed there. Done for F and G.
- **Started:** 2026-12-01, Claude Opus 5.5, a subagent of the program session (its brief, not the
  program's full history).
- **Authority:** [decision 0061](../decisions/0061-nas-backup-before-worktree-closeout.md) (bulk run
  payloads are external evidence; verified NAS preservation before a worktree closes),
  [decision 0051](../decisions/0051-govern-durable-untracked-assets-on-nas.md) (classes, lifecycle,
  private sources), [the program plan](phase10-two-month-program-nov30.md) and its WP3 protocol
  item 9 ("Outputs": `phase10-oracle-modes-runs@2026-12-<publication day>`, external evidence, not
  served, permanent, published with a verified fresh restore before the worktree closes), and the
  [standard procedure](../local-assets.md#standard-procedure-for-a-new-retained-collection).

Solo scientific research; hostile actors excluded (decision 0042, Rule 14A). Preservation makes no
simulation, scientific claim or interpretation.

## Goal and scope

Publish to the NAS, with a verified fresh restore, the bulk evidence-run outputs the program's
committed tables and row records cite by digest but Git does not hold, and the research sources the
program downloaded that are not already on the NAS. That is what lets the recorded detached
worktree be removed (Rule 16) and, later, the task worktree close; F and G, added 2026-12-06,
cover what the task worktree still held. Precedent:
[warm-switch recovery](warm-switch-recovery-preservation.md) (a loose payload through
`inventoryStableTree`, `publishCollectionFixture` and `restoreCollectionFixture`); the private owner
manifest follows `phase10-source-intake@2026-08-21-v1` (`runner/src/phase10-b-acquisition.ts`).

All counts below are each script's read-only `check` output on 2026-12-01 (complete inventories,
not samples). Worktree paths: task = `C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432`,
detached = `C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-detached-runs`
(HEAD `3759550`, detached, tracked tree clean).

### A. `phase10-oracle-modes-runs@2026-12-01`

WP3's item 9 collection. External evidence, project-owned, public metadata, not served, permanent,
immutable. Source: detached `out/phase10-oracle-modes/`, everything except `inputs/`; stages 2 to 6
ran at `3759550`, stage 1 (the three mutants, the 34-row rerun and its table, the first (iv)
attempt) at `f6842e5`. The payload mirrors the source tree (`payload/runs/...`, `payload/table.json`).

| Source subtree | Files | Bytes | Content |
|---|---:|---:|---|
| `runs/` | 794 | 1,186,670,194 | 57 run records (10,104,500 bytes), 561 accepted fields in 17 run folders (1,176,502,272), 176 logs (63,422) |
| `k-zero-crossing/` | 137 | 208,141 | 34 lattice rows (115,225), the table (60,756), 102 per-row logs (32,160) |
| `mutants/` | 24 | 695,868 | three `mutation.json` (7,377) and the 21 mutated `solver-cpu/src` copies the mutation runs executed (688,491) |
| `cost/` | 3 | 238,225 | costing receipts |
| `check/` | 1 | 211,727 | (iii) construction check |
| `logs/` | 36 | 14,102 | stage, roster, table, cost, mutant and check logs with exits |
| `superseded/` | 23 | 14,513 | the first (iv) attempt's records and logs (`iv-attempt-1/`) |
| `table.json` | 1 | 63,890 | the WP3 table |
| **Selection** | **1,019** | **1,188,116,660** | tree SHA-256 `7ff5df132c302f901780e11fc7a7a03fc5ab8389048ffeeb4fe0983804a0bcbb` |

A one-off read-only check at registration: the 57 run records name 561 field files by SHA-256
(`updates[].field`); all 561 are present with those digests and no field file is unnamed.

Excluded: `inputs/` (19 files, 62,008,426 bytes), the extracted members of
`hil-front-forecast@2026-11-26` and `hil-exploration@2026-11-18` (exact copies of immutable
collections, declared scratch by item 9) and their receipt `inputs.json`, SHA-256
`f3be38607945644ed5d35543d610f5fe41e53a5a4453b9f7adb344ad3d9bb3a8`, whose byte copy is
`evidence/phase10-oracle-modes-v1/receipts/inputs/inputs.json`. `prepare` refuses if that receipt
differs.

Dispositions this selection sets (see Open questions): item 9 declares "the mutant copies" scratch,
and the selection keeps `mutants/`. Under decision 0051 a scratch item kept in a durable collection
is reclassified; this records that reclassification: the copies are the exact sources the three
mutation runs executed. Item 9 names no disposition for `k-zero-crossing/logs/` and
`superseded/iv-attempt-1/`; both are kept as retained output (decision 0061: useful failed attempts
are not scratch). Several files also have byte copies in `evidence/phase10-oracle-modes-v1/`
(table, logs, receipts; uncommitted at registration); once committed, Git is authoritative for
those, and the NAS copy keeps the tree whole.

### B. `phase10-axisymmetric-runs@2026-12-01`

WP4's evidence-run outputs, V1 to V5. Same class and policy as A. Each case's whole run folder maps
to one payload folder.

| Payload folder | Source | Files | Bytes | Ran at | Records committed |
|---|---|---:|---:|---|---|
| `v1v3/` | task `out/phase10-axisymmetric/` | 112 | 57,267,438 | `e0af620` | `b473de1` |
| `v1b/` (with check 11's V1–V3 rerun) | task `out/phase10-axisymmetric-v1b/` | 141 | 85,349,391 | `6c2ad4f` | `df4b3df` |
| `v4/` (with check 11's reruns) | detached `out/phase10-axisymmetric-v4/` | 190 | 266,500,658 | `f6842e5` | `39814de` |
| `v5/` (with `probe-runs/` and check 11's reruns) | task `out/phase10-axisymmetric-v5/` | 330 | 311,565,071 | `2ea9558` (code `8a27652`); probe runs `1fa4b6b` | `4cd936c`; probe extract `c45cd52` |
| **Selection** | | **773** | **720,682,558** | tree SHA-256 `30381b70b1f46a4f820490977fa236de76015daa70dd1cc9aa3899f0c74f3bf8` | |

These are the evidence runs, not development runs. The script's completeness check reads the
committed records: each row record's `field` and `events` (file, bytes, SHA-256), located by the
`--out` of its `run.command`, and the 22 `omittedFiles` of
`evidence/phase10-axisymmetric-v5/probe/runs-extract.json`. They name 193 files: V1–V3 46 fields,
V1b 20 fields, V4 13 fields and 13 events, V5 37 fields and 37 events (rows) and 5 events (oracle),
and 22 probe-run files. **All 193 are present with equal bytes and SHA-256; none is missing.**
`prepare` refuses if any is missing or differs. Of the 580 files no record names, 196 are
bit-identical to a named file: check 11's reruns, 138 V1–V3 fields (46 each under V1b, V4 and V5),
40 V1b fields (20 each under V4 and V5) and V4's 9 fields and 9 events under V5. 187 have the bytes
of a tracked file in the four evidence folders (row records, tables, logs, walks). 197 match neither:
the reruns' 187 row records (the committed tables read their comparisons) and ten stderr and exit
files of the V1–V3 and V1b runs.

Excluded: the task worktree's development runs `out/phase10-axisymmetric-dev/`, `-dev-v1b/`,
`-dev-v4/` and `-dev-v5/` (2,296 files, 1,468,358,252 bytes). They stay for the task worktree's
later closeout and are not covered here.

### C. `phase10-program-sources@2026-12-01`

Private source, as `phase10-source-intake@2026-08-21-v1`: restricted third-party, private, not
served, maker-approved deletion only, garbage collection plan-only, immutable. Owner manifest
NAS-private at `collections/phase10-program-sources/2026-12-01/manifest.private.jsonl`, in that
precedent's format, written once by `register` after publication. Source: the task worktree's
ignored `research/`; each file's origin URL, bytes and SHA-256 are in its tracked record.

| File | Bytes | SHA-256 | Record |
|---|---:|---|---|
| `0807.2616v1.pdf` | 499,617 | `438926a0…` | [0807.2616v1.md](../../research/0807.2616v1.md) (arXiv) |
| `1509.08543v1.pdf` | 594,562 | `b142fdd5…` | [1509.08543v1.md](../../research/1509.08543v1.md) (arXiv) |
| `1801.08202v1.pdf` | 1,430,801 | `26032d0f…` | [1801.08202v1.md](../../research/1801.08202v1.md) (arXiv) |
| `libbrecht-2013-174806.pdf` | 2,114,760 | `dec8b181…` | [libbrecht-2013-174806.md](../../research/libbrecht-2013-174806.md) (Internet Archive capture of the publisher's file) |
| `physics-0610038v3.pdf` | 895,497 | `a5c84e13…` | [westbrook-2008.md](../../research/westbrook-2008.md) (arXiv) |
| `westbrook-2008-jas/` (3 files) | 108,617 | each in the record | [westbrook-2008.md](../../research/westbrook-2008.md) (Internet Archive capture, publisher's equation images) |
| **Selection** | **5,643,854** (8 files) | tree `9f02388d411321c797329e0a93a17aceaebd1f57072bf1f0062e324436931f2d` | |

`check` and `prepare` compare every file with its record's bytes and SHA-256 (all eight equal on
2026-12-01) and refuse any other file beside the three journal-check files.

Already preserved, excluded: `research/1910.06389v2.pdf` (25,611,913 bytes, SHA-256
`f6cd58ab841f841bcc310d2f722459122f7850cda9681ae0c7d1877bf21ef471`). The same bytes are the row
`1910.06389v2.pdf` of `research-private-freeze@2026-08-11`'s private owner manifest (read-only,
2026-12-01) and of its tracked overlay `research/media-inventory.json`; decision 0061 reuses an
existing collection that covers the exact bytes. No other candidate digest appears in any tracked
public owner manifest, `docs/nas-ledger.json`, the media inventory or the NAS-private owner
manifests of the seven private collections. The 2015 cross-check capture of the 2013 paper and the
unzipped journal page were not kept (only their digests are recorded), so there is nothing more to
preserve.

Rights and names: one rights policy for the collection, the stricter one (the 2013 paper is CC BY;
the others are not redistributable). The file names are already public in the tracked records; the
tracked receipts carry aggregates and record paths only.

### D. `phase10-stepped-surface-runs@2026-12-05` (added 2026-12-05)

WP4's stepped-surface evidence-run outputs, those of the
[January protocol](phase10-two-month-program-nov30.md#wp4-january-protocol-registered-2026-12-01-before-any-january-code)
and of the
[corner-cell follow-up](phase10-two-month-program-nov30.md#wp4-follow-up-protocol-corner-cells-registered-2026-12-05-before-any-follow-up-code).
Same class and policy as A and B. It is a new asset, not a second version of B: a catalogue
version is an immutable snapshot of one collection, and these runs are new content. Each
package's whole run folder maps to one payload folder, as in B. Registered by the program session
(Claude Opus 5.5) on 2026-12-05, after both packages' results commits; the counts are the
script's read-only `check` output that day.

| Payload folder | Source | Files | Bytes | Ran at | Records committed |
|---|---|---:|---:|---|---|
| `jan/` (with check 11's reruns and V4's controls) | task `out/phase10-axisymmetric-jan/` | 193 | 397,350,332 | `4096f4a` | `7ce17b9` |
| `corner/` (with check 11's reruns, January's and V4's) | task `out/phase10-axisymmetric-corner/` | 205 | 449,642,931 | `84d74e4` | `91ef310` |
| **Selection** | | **398** | **846,993,263** | tree SHA-256 `52fc213a7cd3fc04ef1a66715634febd1801cdab6182188e9fbbed160968518f` | |

The completeness check reads the 44 committed row records (January's 20, the follow-up's 24),
each record's `field` and `events` located by the `--out` of its `run.command`. They name 88
files: **all 88 are present with equal bytes and SHA-256; none is missing.** Of the 310 files no
record names, 132 have the bytes of a field file the V1–V3 and V1b records name (check 11's
reruns, whose originals are in B), 46 the bytes of a tracked file in the two evidence folders (44
row records and 2 tables), and 132 match neither: the row records of check 11's reruns, whose run
blocks differ. Only January's sixteen candidate field and events files (142,317,262 bytes) and the
follow-up's eight (52,098,844 bytes) are new bytes; the controls' and reruns' files repeat bytes
already in B or in this selection.

Excluded: the development runs in `out/phase10-axisymmetric-dev*/`, as in B, and the build
acceptance runs in the session scratchpad (declared scratch). Both packages' run logs are tracked
in their evidence folders. The script is B's with the two packages and one more listing category
(files with the bytes of a file the V1–V3, V1b and V4 records name); it adds no refusal (Rule 14A:
the guards are A to C's).

### E. `hil-central-filling@2026-11-11` (added 2026-12-06)

The HIL central-filling campaign's outputs, whose preservation the
[central-filling plan](hil-central-filling-nov11.md) registered under this identity
("Preservation and source currency"), and WP0's readout of them. The maker handed both to the
program on 2026-12-06 with "Hand it over"
([WP0 closeout protocol](phase10-two-month-program-nov30.md#wp0-closeout-protocol-fine-endpoint-table-registered-2026-12-06-before-any-fine-row-result-is-read),
item 9). External evidence, project-owned, public metadata, not served, permanent, immutable; owner
workstream `hil-central-filling-nov11`, producer `aa20f96`. Registered by the program session
(Claude Opus 5.5) on 2026-12-06, after the protocol commit `9510877` and the scorer commit
`0ec3939`; the counts are the script's read-only `check` output that day.

The producer checkout (`C:/Users/biao3/.codex/worktrees/hil-oct31-resume-record/snowflake`) is
read only: the script runs from the task worktree, opens files there for reading only and starts
no process there. The producer's `out/` names are kept in the payload, and WP0's closeout outputs
go to `phase10-wp0-closeout/`.

| Payload folder or file | Source | Files | Bytes |
|---|---|---:|---:|
| `hil-central-filling-nov11/` (campaign root, 40 rows) | producer `out/` | 4,157 | 8,577,914,312 |
| `hil-central-filling-nov11-controls/` | producer `out/` | 23 | 191,675 |
| `hil-central-filling-nov11-record/` | producer `out/` | 5 | 271,093 |
| `hil-central-filling-nov11-verification/` | producer `out/` | 8 | 374,104 |
| `hil-central-filling-nov11-witness/` | producer `out/` | 154 | 170,379,826 |
| `hil-central-filling-triage-20261112T1920/` | producer `out/` | 2 | 15,606,444 |
| `status-nov16.json` | producer `out/` | 1 | 53,290 |
| `phase10-wp0-closeout/` (readout, analysis, score, logs) | task `out/phase10-wp0-closeout/` | 22 | 21,823,438 |
| **Selection** | | **4,372** | **8,786,614,182** (tree SHA-256 `b934e0bb8be12e402e2513b45f6c4f07938803a932a3b2604c110f69da9b5281`) |

The producer's seven entries total 4,350 files and 8,764,790,744 bytes, the metadata walk's
figures in item 9.

Completeness. The script first checks that the readout, the six-operand analysis and the coarse
demonstration carry the bytes and SHA-256 that WP0's table names (`table.json`, its SHA-256
`3de51b35…` pinned in the script), then collects every file those outputs name by bytes and
SHA-256: the readout's per-row inputs and retained-observation inputs, and the analyzer's sources.
3,059 mentions name 2,979 distinct files in the selection: **all 2,979 are present with equal bytes
and SHA-256; none is missing and no path is named with two digests.** 43 mentions fall outside it:
three committed coarse records under `evidence/` and 40 extracted coarse members (below). The 1,393
files no record names are counted by folder, not refused: the rows' `resume/` 264, `attempts/`
224 and `captures/` 559, row-level files 120, campaign-level files 14, the five other producer
entries 193, and `phase10-wp0-closeout/` 19 (its logs and the table).

Excluded:
- Producer `out/restores/` (103 files, 56,351,044 bytes), a CLI restore of
  `warm-switch-recovery@2026-11-11`. The script checks that collection's owner manifest against its
  catalogue binding and compares the folder with it: all 103 files match by path, bytes and
  SHA-256. Decision 0061 reuses an existing collection that covers the exact bytes.
- Producer `out/phase10-c0v-s6-worker-progress-tests/`, which is empty. The script fails if it gains
  a file or if any other top-level entry appears.
- Task `out/phase10-wp0-closeout/inputs/` (20 files, 14,828,147 bytes): the extracted members of
  `bld-growth-dynamics@2026-10-21-v1`, declared scratch by WP0's protocol (item 1). The extraction
  receipt in the closeout logs records each extracted file's bytes and SHA-256; all 20 equal that
  collection's member index.

No archive layer, as in A, B and D. Item 9's "packer's member indexes" assumed the archive layout
of the earlier HIL collections; loose files need no member index. The file list item 9 guards is
the owner manifest, which `register` writes after the protocol commit, as item 9 requires.

The script is D's with the two sources and three changes, each fail-closed (Rule 14A). Plausible
failures, all accidental: names read from a readout other than the one the table scored, which
would make completeness prove coverage of the wrong set (the table-digest gate); bytes excluded
because they are believed preserved elsewhere when they are not, which a later prune would turn
into loss (the `restores/` comparison); and a new top-level entry dropped without a decision (the
classification). The existing checks compare the copy with the selection, not the selection with
the records or with another collection. Each costs one hash or one manifest read.

### F. `phase10-closeout-runs@2026-12-06` (added 2026-12-06)

The task worktree's remaining run outputs, preserved for its closeout (decision 0061): the WP4
build lanes' development runs, the WP1 and WP1b known-answer outputs, lead 1's blocks A and B
analyzer outputs (item 9 of the program plan's
[WP7 lead 1 protocol](phase10-two-month-program-nov30.md#wp7-lead-1-protocol-central-filling-blocks-a-and-b-registered-2026-12-06-before-any-block-a-or-b-result-is-read))
and the operation records of A to E. External evidence, project-owned, public metadata, not
served, permanent, immutable; owner workstream `phase10-two-month-program-nov30`. Registered by the
program session (Claude Opus 5.5) on 2026-12-06, after lead 1's results commit `21c1347`; the
counts are the script's read-only `check` output that day. Each source folder under the task
worktree's `out/` maps to the payload folder of the same name.

| Payload folder | Files | Bytes | Content |
|---|---:|---:|---|
| `phase10-axisymmetric-dev/` | 308 | 197,584,251 | V1 to V3 build runs (`rows/`, `rows-recheck/`, `rows-jacobi-probe/`, `v2-preview/`, `format-check/`) and their logs |
| `phase10-axisymmetric-dev-v1b/` | 573 | 329,269,586 | V1b build runs, conformance, V1–V3 regressions and table previews |
| `phase10-axisymmetric-dev-v4/` | 698 | 451,681,629 | V4 build runs and smoke runs, V1–V3 and V1b regressions, table previews and logs |
| `phase10-axisymmetric-dev-v5/` | 717 | 489,822,786 | V5 build runs, mutants, check 11's fix and harness runs, V1–V3, V1b and V4 regressions |
| `phase10-known-answer/` | 462 | 516,731 | WP1's run output (`final/`, `reproduce-570526e/`, `resume-proof/`, `run-2026-11-30/`) |
| `phase10-known-answer-balance/` | 135 | 244,635 | WP1b's 34 rows, table, acceptance file and logs |
| `phase10-known-answer-balance-checks/` | 53 | 8,693,842 | WP1b's v6 rows and table, CLI refusals, smoke run and logs |
| `phase10-known-answer-balance-resume/` | 2 | 5,163 | WP1b's restart proof |
| `phase10-known-answer-balance-run-logs/` | 11 | 6,278 | WP1b's run logs |
| `phase10-lead1-blocks-ab/` | 77 | 17,385,722 | lead 1's 18 analyzer outputs (`analysis/`), scores and logs |
| `nas-save-<asset-id>-<version>/` of A to E, without `payload/` | 189 | 3,363,869 | the lifecycle operation records: step logs, inventories, completeness and exclusion lists, publication and restore results |
| **Selection** | **3,225** | **1,498,574,492** | tree SHA-256 `dde1f0b7b851e89a16bda4a0aca668bb0478038c739db21607c15d802e3a98b5` |

The four development folders are B's exclusion (2,296 files, 1,468,358,252 bytes). The five
operation folders hold 39 (E), 38 (B), 37 (A), 37 (C) and 38 (D) records.

Class. External evidence for the whole selection, the stronger retention (decision 0061 forbids
the cache label for claim inputs, not the reverse). Lead 1's analyzer outputs are bulk claim
inputs: its committed table names them by digest. The known-answer folders are the run output
behind WP1's and WP1b's committed rows and tables. V1's results page cites
`phase10-axisymmetric-dev/rows-recheck` for its item 3 amendment, whose committed commands read
`rows/`, `rows-recheck/` and `rows-jacobi-probe/`. The development folders are not evidence rows,
and their code was not committed when they ran, so they have no exact recipe; the entry records
reproducibility `none` for the collection. The known-answer and lead 1 parts have their commands
and commits in their results pages.

Completeness. Lead 1's committed `table.json` names its 18 analyzer outputs by path, bytes and
SHA-256: **all 18 are present with those bytes and SHA-256; none is missing.** `prepare` refuses
otherwise. Other committed records cite files of the selection by SHA-256 too (all 1,773
distinct non-empty digests of the selection searched in every file at `HEAD` on 2026-12-06):
WP1b's `acceptance.json` names `phase10-known-answer-balance/table.json` by path, bytes and
SHA-256 (a byte copy is pinned in `evidence/phase10-known-answer-balance-v1/`); WP1b's
`checks/cli-refusals.log` quotes the SHA-256 of a refused control, `incomplete-table.json`, of
which `phase10-known-answer-balance-checks/` holds two copies; and A to E's tracked verification
records give the SHA-256 of their catalogue-CLI checks' stdout, 15 logs among the operation
records. Every other cited digest is also held by pinned evidence or a tracked owner manifest.
Outside lead 1's 18, 16 cited files have no other tracked holder: the two fixture copies and 14 of
the 15 logs. All are present with the cited digests, and the pinned tree that `prepare` checks
binds every selected file; the completeness check names only lead 1's 18 because item 9 of its
protocol sends them to the NAS.

Exclusions. The script classifies every other top-level entry of `out/` and checks it against what
holds it; `prepare` refuses an unclassified entry or a failed check. All 28 entries were classified
on 2026-12-06, before F's own operation folder existed, and every check passed:
- Held whole by a published collection, file for file against its tracked owner manifest:
  `phase10-axisymmetric/` (B's `v1v3/`, 112 files), `phase10-axisymmetric-v1b/` (B's `v1b/`, 141),
  `phase10-axisymmetric-v5/` (B's `v5/`, 330), `phase10-axisymmetric-jan/` (D's `jan/`, 193),
  `phase10-axisymmetric-corner/` (D's `corner/`, 205) and `phase10-wp0-closeout/` (E's, 22).
  The last also holds `inputs/` (20 files, 14,828,147 bytes), declared scratch by WP0's closeout
  protocol (item 1), as in E.
- Every file with a byte-identical copy pinned in evidence: `phase10-known-answer-growth/` (20
  files) and `phase10-k5-suite/` (2) in `evidence/phase10-known-answer-growth-v1/`, and
  `phase10-lead2-saved-field/`'s table and receipt in `evidence/phase10-lead2-saved-field/`. Its
  other 192 files (214,706,940 bytes) are the extracted members under `inputs/coarse/` and
  `inputs/fine/`, declared scratch by lead 2's protocol (Staging).
- `intake/`: three PDFs, each with the bytes and SHA-256 of one of C's eight files (the monograph
  row C's script also carries, a file C does not hold, does not count).
- `phase10-oracle-modes/`: only `inputs/`, declared scratch by WP3's item 9 (A's exclusion).
- `phase10-c0v-s6-worker-progress-tests/`: empty.
- `restores/`: 16 fresh restores of active catalogue collections, each with its collection's file
  count and bytes.
- The five operation folders of A to E: each `payload/` has its collection's file count and bytes.
  Their records are in the selection.

F's and G's own operation folders are the exception. A collection cannot hold the records of its
own publication, and G's records are not in F because F's selection is pinned before G runs. Their
`payload/` folders are copies of F and G. Their records are covered by the tracked receipt copies,
the verification records (each catalogue-CLI check with its stdout SHA-256 and parsed report) and
this plan's executed records; the raw step logs and inventories stay in `out/` as workstation-only
operational records (F's tracked owner manifest and G's NAS-private one carry the full file
lists). Nothing is deleted.

The script is D's with these parts, E's classification of every top-level entry, a part for the
operation records that skips `payload/`, and one added guard, fail-closed (Rule 14A): the
exclusion checks. The plausible failure is accidental: a folder believed preserved elsewhere gains
a file after its collection was published, and the closeout then leaves that file on the
workstation alone, which a later prune would turn into loss. The existing checks compare each copy
with its own selection, not the excluded folders with the collections said to hold them. The guard
costs two hash passes (inventory and verification) over the 1,242 files of the held, pinned and
intake folders and stat walks of the restores and staged payloads.

### G. `phase10-levitation-sources@2026-12-06` (added 2026-12-06)

The two copies of Harrison et al. (2016) the program downloaded on 2026-12-06 for its
levitation-conditions correction
([record](../../research/phase10-levitation-conditions-correction.md)). Private source, as C:
restricted third-party, private, not served, maker-approved deletion only, garbage collection
plan-only, immutable. Owner manifest NAS-private at
`collections/phase10-levitation-sources/2026-12-06/manifest.private.jsonl`, in C's format, written
once by `register` after publication. It is a new asset, not a second version of C, for D's
reason: a catalogue version is an immutable snapshot of one collection, and these are new files.
The program plan's 2026-12-06 entries, the record and PROGRESS had said the copies would join the
program's sources collection, a new version of C; that version would have had to republish C's
eight files beside the two new ones, so G replaces it, and the record, the program plan and
PROGRESS now name G. Source: the task worktree's ignored `research/`; the record gives each copy's
file name, Internet Archive capture, page, bytes and SHA-256. Registered with F.

| File | Bytes | SHA-256 |
|---|---:|---|
| `intake-harrison-2016-pdf/jas-d-15-0234.1.capture-20240808003941.pdf` | 2,398,170 | `f53ef821…` |
| `intake-harrison-2016/jas-d-15-0234.1.capture-20240729204602.html` | 1,149,174 | `39d2e81b…` |
| **Selection** | **3,547,344** (2 files) | tree `cae4f752553fa0705194319a369eb76ff8bd34e2633d06dc3d37087832b2a253` |

`check` and `prepare` compare each file with the record's bytes and SHA-256 (both equal on
2026-12-06) and refuse any other file in the two folders. Neither SHA-256 appears in a tracked
owner manifest, `docs/nas-ledger.json`, `research/media-inventory.json`, the catalogue or any of
the eight NAS-private owner manifests (read only, 2026-12-06), so no existing collection holds
these bytes. The script is C's with these two files and no added refusal.

### Layout, guards and the existing checks

- Local operation directory: task `out/nas-save-<asset-id>-<version>/` (prepared `payload/`,
  inventories, publication and restore results). Transaction fresh restore: task
  `out/restores/<asset-id>-<version>/`. CLI fresh restore: task
  `out/restores/<asset-id>-<version>-cli/`. NAS: `collections/<asset-id>/<version>/payload/`,
  receipts under `_control/receipts/`.
- Each script's modes: `check` (read-only; copies and writes nothing), `prepare`, `publish`,
  `restore`, `register`. `prepare` refuses a selection other than the pinned one (file count, bytes,
  tree SHA-256 above). Every copy step re-inventories its source before and after and refuses on any
  change; `publish` and `restore` refuse existing targets. `register` re-verifies the workstation
  originals, writes the owner manifest (tracked for A, B, D, E and F; NAS-private, write-once, for
  C and G), flips the entry to active and writes the receipt copies and the verification record.
- Rule 14A for the added guards (the pin, B's completeness check, C's record digests). Plausible
  failure: a source tree changes between registration and publication (for example V5's N8 table
  rerun, which waits on this closeout), or the selection omits a file a committed record names.
  Accidental, not hostile. Affected: the claim-bearing bytes behind the WP3 and WP4 tables. The
  existing checks (inventories, publication receipts, `assets:verify --full`) prove the copy equals
  the selection, not that the selection is the registered one or covers the records. Cost: constants
  and one more read pass.
- Lessons to reread before running: A1 (a hash is not preservation; the deliverable is the NAS copy
  and a fresh restore), A2 (owner manifests and receipts are raw-byte bindings;
  `docs/nas-assets/manifests/.gitattributes` keeps `*.json` `-text`), C4 (no census from a partial
  artifact). The prepare-to-register code and the catalogue CLI were rehearsed on 2026-12-01 in the
  session scratchpad only (a redirected share, catalogue copy and output folders; C on its real
  sources, A on a twelve-file stand-in; nothing real written): all five modes, `assets:verify --full`,
  `assets:restore` and `assets:verify-restored` passed, the rewritten catalogue re-serialized byte
  for byte, `prepare` refused a changed source, and B's check reported a deleted and a changed named
  file.

## Done when

Each collection (A to C, D from 2026-12-05, and E, F and G from 2026-12-06) has a copy-first
immutable NAS publication, verified final bytes, a tracked owner manifest (A, B, D, E, F) or a
NAS-private owner manifest (C, G) bound in the catalogue, and a
successful fresh-stage restore of every payload file, by the transaction and by the catalogue CLI.
This plan records the exact commands, counts and receipts, and the manifests, receipts and
catalogue are committed. No local or NAS bytes are pruned and no worktree is closed by this plan.

## Steps

- [x] Register (2026-12-01): this plan, the three provisional entries in `docs/nas-assets.json`,
  their `["provisional", 0, 0]` census lines in `runner/test/nas-assets-catalog.test.ts`, and the
  three scripts; each `check` run, the focused catalogue test and Rule 7 on the changed files.
- [x] Commit the registration before any placement (2026-12-01, the commit that adds this plan).
- [x] A: the lifecycle commands below; record the results here (2026-12-02 UTC; record below).
- [x] B: the same.
- [x] C: the same.
- [x] After each `register`: change its census line to `["active", <files>, <bytes>]` (and add C's
  identity to the private-manifest list in the same test file), then run
  `npx.cmd vitest run runner/test/nas-assets-catalog.test.ts` and Rule 7 on the new files.
- [x] Commit the owner manifests (A, B), receipt copies, verification records and catalogue as one
  unit, and record it here. Exact `npm.cmd test` (Rule 6: evidence integrity and publication) runs
  once at that commit; tell the maker before it starts. The owners of the program plan, PROGRESS and
  `evidence/phase10-oracle-modes-v1/collection.md` then add the locators and bindings there. Done
  2026-12-01: WP3's results commit `eca13f1` carries `collection.md` with A's locator and binding,
  and the binding commit, the one that ticks this box, adds WP3's results page and table to A's
  `claimRefs`. The exact suite's receipt is recorded below once it has run.
- [x] Exact `npm.cmd test` at the binding commit, on a clean tree; its receipt committed beside
  this plan's records. Done 2026-12-02 UTC at `d45f734`: exit 0, 284 of 284 test files, 3,736
  tests passed and 23 skipped, Rule 7 clean on 4,555 files, the tree clean before and after and
  HEAD unchanged, from 00:54:46Z to 01:17:35Z
  ([receipt](../../evidence/phase10-program-preservation-dec01/verification.json),
  [log](../../evidence/phase10-program-preservation-dec01/npm-test-d45f734.log)). The catalogue
  test passed 9 of 9 and the evidence integrity test 7 of 7 within it.
- [x] D, register (2026-12-05): section D, the provisional entry in `docs/nas-assets.json`, its
  `["provisional", 0, 0]` census line and the script; `check`, the focused catalogue test and
  Rule 7 on the changed files; committed before any placement.
- [x] D, the lifecycle commands below (2026-12-05; record below).
- [x] D, its census line to `["active", 398, 846_993_263]`, the focused catalogue test (9 of 9) and
  Rule 7; the owner manifest, receipt copies, verification record and catalogue committed as one
  unit, with the locator in the program plan and PROGRESS (the commit that ticks this box).
- [x] D, exact `npm.cmd test` at that commit on a clean tree (it also covers both packages'
  results files, pinned after their build commits' suites); its receipt committed beside A to C's.
  Done 2026-12-05 at the binding commit `1cc2f11`: exit 0, 285 of 285 test files, 3,826 tests
  passed and 23 skipped, Rule 7 clean on 5,004 files, the tree clean before and after and HEAD
  unchanged, from 22:22:27Z to 22:47:19Z
  ([receipt](../../evidence/phase10-program-preservation-dec01/verification-2026-12-05.json),
  [log](../../evidence/phase10-program-preservation-dec01/npm-test-1cc2f11.log)). The catalogue
  test passed 9 of 9 and the evidence integrity test 7 of 7 within it.
- [x] E, register (2026-12-06): section E, the provisional entry in `docs/nas-assets.json`, its
  `["provisional", 0, 0]` census line and the script; `check`, the focused catalogue test (9 of 9)
  and Rule 7 on the changed files; committed before any placement.
- [x] E, the lifecycle commands below (2026-12-06; record below).
- [x] E, its census line to `["active", 4_372, 8_786_614_182]`, the focused catalogue test (9 of 9)
  and Rule 7; the owner manifest, receipt copies, verification record and catalogue committed as
  one unit with WP0's results (the commit that ticks this box).
- [x] E, exact `npm.cmd test` at that commit on a clean tree; its receipt committed beside A to D's.
  Done 2026-12-06 Pacific at the binding commit `f585030`, which also carries WP0's results: exit
  0, 287 of 287 test files, 3,871 tests passed and 23 skipped, Rule 7 clean on 5,161 files, the
  tree clean before and after and HEAD unchanged, from 2026-12-06 23:52:34Z to 2026-12-07
  00:17:31Z ([receipt](../../evidence/phase10-program-preservation-dec01/verification-2026-12-06.json),
  [log](../../evidence/phase10-program-preservation-dec01/npm-test-f585030.log)). The catalogue
  test passed 9 of 9 and the evidence integrity test 7 of 7 within it.
- [x] F and G, register (2026-12-06): sections F and G, the two provisional entries in
  `docs/nas-assets.json`, their `["provisional", 0, 0]` census lines and the two scripts;
  `check`, the focused catalogue test and Rule 7 on the changed files; committed before any
  placement. Reviewed first, once (Rule 14B): three lenses (script logic, numbers, governance),
  each non-nit finding then checked by a skeptic; Claude Opus 5.5 subagents with fresh context and
  the author's brief, read-only. They re-hashed the whole selection, searched `HEAD` for its
  digests and emulated the exclusion guard against the catalogue; they ran no lifecycle mode, no
  `assets:*` command and no full suite, and did not read the NAS-private manifests (the author
  then searched all eight for G's digests: none). No blocker; seven confirmed should-fix findings
  and eight nits, all addressed before the commit: the exclusion guard no longer passes a
  non-active collection's folder without comparing counts, the intake check counts only C's own
  source rows, the completeness census in section F is scoped, G's departure from the earlier
  "new version of C" wording is recorded and propagated, and the shared text names F and G.
- [x] F, then G: the lifecycle commands below (2026-12-06 Pacific; records below).
- [x] F's census line to `["active", 3_225, 1_498_574_492]` and G's to `["active", 2, 3_547_344]`,
  with G's identity in the private-manifest list; the focused catalogue test and Rule 7; F's owner
  manifest, the receipt copies, verification records and catalogue committed as one unit, with the
  locators in the program plan, PROGRESS, the 2016 copies' research record and lead 1's results
  page (the commit that ticks this box; the catalogue test passed 9 of 9).
- [x] F and G, exact `npm.cmd test` at that commit on a clean tree; its receipt committed beside A
  to E's. Done 2026-12-06 Pacific at the bindings commit `d7eff88`: exit 0, 287 of 287 test files,
  3,871 tests passed and 23 skipped, Rule 7 clean on 5,245 files, the tree clean before and after
  and HEAD unchanged, from 2026-12-07 04:06:49Z to 2026-12-07 04:31:50Z
  ([receipt](../../evidence/phase10-program-preservation-dec01/verification-2026-12-06-fg.json),
  [log](../../evidence/phase10-program-preservation-dec01/npm-test-d7eff88.log)). The catalogue test
  passed 9 of 9 and the evidence integrity test 7 of 7 within it.

## Exact bounded lifecycle commands

From the task worktree root, with the NAS mounted (`VCC_NAS_ROOT=Z:/`) and no process writing to the
source trees. Finish one collection before starting the next.

```powershell
node docs/nas-assets/manifests/phase10-oracle-modes-runs/2026-12-01-preserve.mjs check
node docs/nas-assets/manifests/phase10-oracle-modes-runs/2026-12-01-preserve.mjs prepare
node docs/nas-assets/manifests/phase10-oracle-modes-runs/2026-12-01-preserve.mjs publish
node docs/nas-assets/manifests/phase10-oracle-modes-runs/2026-12-01-preserve.mjs restore
node docs/nas-assets/manifests/phase10-oracle-modes-runs/2026-12-01-preserve.mjs register
npm.cmd run assets:verify -- --collection phase10-oracle-modes-runs@2026-12-01 --full
npm.cmd run assets:restore -- --collection phase10-oracle-modes-runs@2026-12-01 --to out/restores/phase10-oracle-modes-runs-2026-12-01-cli
npm.cmd run assets:verify-restored -- --collection phase10-oracle-modes-runs@2026-12-01 --from out/restores/phase10-oracle-modes-runs-2026-12-01-cli
```

```powershell
node docs/nas-assets/manifests/phase10-axisymmetric-runs/2026-12-01-preserve.mjs check
node docs/nas-assets/manifests/phase10-axisymmetric-runs/2026-12-01-preserve.mjs prepare
node docs/nas-assets/manifests/phase10-axisymmetric-runs/2026-12-01-preserve.mjs publish
node docs/nas-assets/manifests/phase10-axisymmetric-runs/2026-12-01-preserve.mjs restore
node docs/nas-assets/manifests/phase10-axisymmetric-runs/2026-12-01-preserve.mjs register
npm.cmd run assets:verify -- --collection phase10-axisymmetric-runs@2026-12-01 --full
npm.cmd run assets:restore -- --collection phase10-axisymmetric-runs@2026-12-01 --to out/restores/phase10-axisymmetric-runs-2026-12-01-cli
npm.cmd run assets:verify-restored -- --collection phase10-axisymmetric-runs@2026-12-01 --from out/restores/phase10-axisymmetric-runs-2026-12-01-cli
```

```powershell
node docs/nas-assets/manifests/phase10-program-sources/2026-12-01-preserve.mjs check
node docs/nas-assets/manifests/phase10-program-sources/2026-12-01-preserve.mjs prepare
node docs/nas-assets/manifests/phase10-program-sources/2026-12-01-preserve.mjs publish
node docs/nas-assets/manifests/phase10-program-sources/2026-12-01-preserve.mjs restore
node docs/nas-assets/manifests/phase10-program-sources/2026-12-01-preserve.mjs register
npm.cmd run assets:verify -- --collection phase10-program-sources@2026-12-01 --full
npm.cmd run assets:restore -- --collection phase10-program-sources@2026-12-01 --to out/restores/phase10-program-sources-2026-12-01-cli
npm.cmd run assets:verify-restored -- --collection phase10-program-sources@2026-12-01 --from out/restores/phase10-program-sources-2026-12-01-cli
```

```powershell
node docs/nas-assets/manifests/phase10-stepped-surface-runs/2026-12-05-preserve.mjs check
node docs/nas-assets/manifests/phase10-stepped-surface-runs/2026-12-05-preserve.mjs prepare
node docs/nas-assets/manifests/phase10-stepped-surface-runs/2026-12-05-preserve.mjs publish
node docs/nas-assets/manifests/phase10-stepped-surface-runs/2026-12-05-preserve.mjs restore
node docs/nas-assets/manifests/phase10-stepped-surface-runs/2026-12-05-preserve.mjs register
npm.cmd run assets:verify -- --collection phase10-stepped-surface-runs@2026-12-05 --full
npm.cmd run assets:restore -- --collection phase10-stepped-surface-runs@2026-12-05 --to out/restores/phase10-stepped-surface-runs-2026-12-05-cli
npm.cmd run assets:verify-restored -- --collection phase10-stepped-surface-runs@2026-12-05 --from out/restores/phase10-stepped-surface-runs-2026-12-05-cli
```

```powershell
node docs/nas-assets/manifests/hil-central-filling/2026-11-11-preserve.mjs check
node docs/nas-assets/manifests/hil-central-filling/2026-11-11-preserve.mjs prepare
node docs/nas-assets/manifests/hil-central-filling/2026-11-11-preserve.mjs publish
node docs/nas-assets/manifests/hil-central-filling/2026-11-11-preserve.mjs restore
node docs/nas-assets/manifests/hil-central-filling/2026-11-11-preserve.mjs register
npm.cmd run assets:verify -- --collection hil-central-filling@2026-11-11 --full
npm.cmd run assets:restore -- --collection hil-central-filling@2026-11-11 --to out/restores/hil-central-filling-2026-11-11-cli
npm.cmd run assets:verify-restored -- --collection hil-central-filling@2026-11-11 --from out/restores/hil-central-filling-2026-11-11-cli
```

```powershell
node docs/nas-assets/manifests/phase10-closeout-runs/2026-12-06-preserve.mjs check
node docs/nas-assets/manifests/phase10-closeout-runs/2026-12-06-preserve.mjs prepare
node docs/nas-assets/manifests/phase10-closeout-runs/2026-12-06-preserve.mjs publish
node docs/nas-assets/manifests/phase10-closeout-runs/2026-12-06-preserve.mjs restore
node docs/nas-assets/manifests/phase10-closeout-runs/2026-12-06-preserve.mjs register
npm.cmd run assets:verify -- --collection phase10-closeout-runs@2026-12-06 --full
npm.cmd run assets:restore -- --collection phase10-closeout-runs@2026-12-06 --to out/restores/phase10-closeout-runs-2026-12-06-cli
npm.cmd run assets:verify-restored -- --collection phase10-closeout-runs@2026-12-06 --from out/restores/phase10-closeout-runs-2026-12-06-cli
```

```powershell
node docs/nas-assets/manifests/phase10-levitation-sources/2026-12-06-preserve.mjs check
node docs/nas-assets/manifests/phase10-levitation-sources/2026-12-06-preserve.mjs prepare
node docs/nas-assets/manifests/phase10-levitation-sources/2026-12-06-preserve.mjs publish
node docs/nas-assets/manifests/phase10-levitation-sources/2026-12-06-preserve.mjs restore
node docs/nas-assets/manifests/phase10-levitation-sources/2026-12-06-preserve.mjs register
npm.cmd run assets:verify -- --collection phase10-levitation-sources@2026-12-06 --full
npm.cmd run assets:restore -- --collection phase10-levitation-sources@2026-12-06 --to out/restores/phase10-levitation-sources-2026-12-06-cli
npm.cmd run assets:verify-restored -- --collection phase10-levitation-sources@2026-12-06 --from out/restores/phase10-levitation-sources-2026-12-06-cli
```

The catalogue's declared restore uses `out/restores/<asset-id>-<version>`, the destination the
catalogue test pins for active entries. In this worktree that folder holds the transaction restore,
so the CLI restore here uses `-cli`; a fresh checkout uses the declared commands. Later recovery
into another absent folder below `out/restores/` uses the same two CLI commands.

If a step fails after `publish`, the final collection and its receipt stay visible on the NAS: do
not delete or retry; record the state and ask (decision 0051, section 3). C's and G's `register`
accept an already-written private owner manifest only if its bytes are identical.

## Executed preservation record

Run on 2026-12-02 UTC (2026-12-01 Pacific) from the task worktree root on this host (Node v24.13.1,
`VCC_NAS_ROOT=Z:/`), by Claude Opus 5.5 under the program session's go-ahead, after the registration
commit `4b8a2b8`. No process was writing to the source trees. Each step is exactly the command in
the lifecycle list above, wrapped only to write its stdout, stderr, exit code and UTC start and end
as `<step>.log`, `.err`, `.exit` and `.times` under `out/nas-save-<asset-id>-2026-12-01/logs/`.
Every stderr file is empty. After each `register` the three catalogue-CLI results (exact command,
times, exit, stdout and stderr SHA-256, parsed report) were appended to the collection's
verification record as `existingCliChecks`, as in the warm-switch precedent. The tracked receipt
copies are byte-identical to the NAS receipts (equal SHA-256).

### A. `phase10-oracle-modes-runs@2026-12-01`

| Step | Start (UTC) | End (UTC) | Exit |
|---|---|---|---:|
| `check` | 00:27:26.241 | 00:27:27.736 | 0 |
| `prepare` | 00:27:32.080 | 00:27:36.974 | 0 |
| `publish` | 00:28:15.842 | 00:29:11.103 | 0 |
| `restore` | 00:29:20.583 | 00:30:00.801 | 0 |
| `register` | 00:30:08.837 | 00:30:10.353 | 0 |
| `assets:verify --full` | 00:30:29.413 | 00:30:42.741 | 0 |
| `assets:restore` (CLI) | 00:30:50.300 | 00:31:11.660 | 0 |
| `assets:verify-restored` (CLI) | 00:31:21.271 | 00:31:23.153 | 0 |

- Source, local staging, NAS staging, NAS final, transaction restore and CLI restore: each
  **1,019 files, 1,188,116,660 bytes**, tree SHA-256
  `7ff5df132c302f901780e11fc7a7a03fc5ab8389048ffeeb4fe0983804a0bcbb`. `assets:verify --full`:
  manifest, aggregate and payload verified in full (1,019 files, 1,188,116,660 bytes), no defect.
- Publication receipt `_control/receipts/publication/phase10-oracle-modes-runs/2026-12-01/phase10-oracle-modes-runs-20261201-publish.json`,
  SHA-256 `c7343cef640eed1faa1268176447d68fb8d0a8b0b85e23e7f513f2dea5124eee` (tracked copy
  `docs/nas-assets/manifests/phase10-oracle-modes-runs/2026-12-01-publication-receipt.json`, 1,001 bytes).
- Restore receipt `_control/receipts/restore/phase10-oracle-modes-runs/2026-12-01/phase10-oracle-modes-runs-20261201-restore.json`,
  SHA-256 `30c0f234fcfacb35ab74693b2512f16453443937bf959d62806675ec1ad5e440` (tracked copy
  `docs/nas-assets/manifests/phase10-oracle-modes-runs/2026-12-01-restore-receipt.json`, 994 bytes).
- Owner manifest [`2026-12-01.json`](../nas-assets/manifests/phase10-oracle-modes-runs/2026-12-01.json),
  236,184 bytes, SHA-256 `781d037837b8de02dd842b17a7366a7bcbc1ac01676c291e30c4b4657b70dfa2`, bound in
  the catalogue: active, full-hash verification dated 2026-12-02, backup verified.
- Verification record [`2026-12-01-verification.json`](../nas-assets/manifests/phase10-oracle-modes-runs/2026-12-01-verification.json),
  6,499 bytes, SHA-256 `76d15f56a4848b348e0db8f35642166612eb85f838cd6d318bbcef7a11ec4523` (with the
  CLI results).
- Fresh restores: transaction `out/restores/phase10-oracle-modes-runs-2026-12-01/`, CLI
  `out/restores/phase10-oracle-modes-runs-2026-12-01-cli/`. Census line
  `["active", 1_019, 1_188_116_660]`; the catalogue test passed 9 of 9.

### B. `phase10-axisymmetric-runs@2026-12-01`

| Step | Start (UTC) | End (UTC) | Exit |
|---|---|---|---:|
| `check` | 00:32:01.731 | 00:32:02.819 | 0 |
| `prepare` | 00:32:06.078 | 00:32:09.537 | 0 |
| `publish` | 00:32:15.791 | 00:32:52.104 | 0 |
| `restore` | 00:33:03.263 | 00:33:29.822 | 0 |
| `register` | 00:33:36.206 | 00:33:37.311 | 0 |
| `assets:verify --full` | 00:33:52.480 | 00:34:01.937 | 0 |
| `assets:restore` (CLI) | 00:34:09.022 | 00:34:22.131 | 0 |
| `assets:verify-restored` (CLI) | 00:34:28.007 | 00:34:29.443 | 0 |

- Completeness at `check` and `prepare`: 193 of 193 named files present with equal bytes and SHA-256,
  none missing; unnamed 196, 187 and 197 as registered.
- Source, local staging, NAS staging, NAS final, transaction restore and CLI restore: each
  **773 files, 720,682,558 bytes**, tree SHA-256
  `30381b70b1f46a4f820490977fa236de76015daa70dd1cc9aa3899f0c74f3bf8`. `assets:verify --full`:
  manifest, aggregate and payload verified in full (773 files, 720,682,558 bytes), no defect.
- Publication receipt `_control/receipts/publication/phase10-axisymmetric-runs/2026-12-01/phase10-axisymmetric-runs-20261201-publish.json`,
  SHA-256 `07c5a9620b2e35591be23542f0a15bc1539afa03bf736ad9414b39d3a6cd6e79` (tracked copy
  `docs/nas-assets/manifests/phase10-axisymmetric-runs/2026-12-01-publication-receipt.json`, 995 bytes).
- Restore receipt `_control/receipts/restore/phase10-axisymmetric-runs/2026-12-01/phase10-axisymmetric-runs-20261201-restore.json`,
  SHA-256 `2c729f746c5a3e9bb828b401ad92e8d4bbdc449d252fab9338a585ebd900aa5f` (tracked copy
  `docs/nas-assets/manifests/phase10-axisymmetric-runs/2026-12-01-restore-receipt.json`, 992 bytes).
- Owner manifest [`2026-12-01.json`](../nas-assets/manifests/phase10-axisymmetric-runs/2026-12-01.json),
  176,966 bytes, SHA-256 `4177fbbb0a9998edfe6e0c06522a140d271e6782852afd925b19211d0b5f925e`, bound in
  the catalogue: active, full-hash verification dated 2026-12-02, backup verified.
- Verification record [`2026-12-01-verification.json`](../nas-assets/manifests/phase10-axisymmetric-runs/2026-12-01-verification.json),
  6,725 bytes, SHA-256 `35393b6d6d35d289fda9a76ad78f8707a856f3a326700ef2d970f9959be31f5a` (with the
  completeness summary and the CLI results).
- Fresh restores: transaction `out/restores/phase10-axisymmetric-runs-2026-12-01/`, CLI
  `out/restores/phase10-axisymmetric-runs-2026-12-01-cli/`. Census line
  `["active", 773, 720_682_558]`; the catalogue test passed 9 of 9.

### C. `phase10-program-sources@2026-12-01`

| Step | Start (UTC) | End (UTC) | Exit |
|---|---|---|---:|
| `check` | 00:34:51.581 | 00:34:51.715 | 0 |
| `prepare` | 00:34:55.539 | 00:34:55.684 | 0 |
| `publish` | 00:35:02.017 | 00:35:02.605 | 0 |
| `restore` | 00:35:10.235 | 00:35:10.670 | 0 |
| `register` | 00:35:17.159 | 00:35:17.297 | 0 |
| `assets:verify --full` | 00:35:39.192 | 00:35:39.725 | 0 |
| `assets:restore` (CLI) | 00:35:46.656 | 00:35:47.233 | 0 |
| `assets:verify-restored` (CLI) | 00:35:53.582 | 00:35:54.057 | 0 |

- At `check` and `prepare` all eight files equal their records' bytes and SHA-256, and the excluded
  monograph's local bytes still equal the preserved row.
- Source, local staging, NAS staging, NAS final, transaction restore and CLI restore: each
  **8 files, 5,643,854 bytes**, tree SHA-256
  `9f02388d411321c797329e0a93a17aceaebd1f57072bf1f0062e324436931f2d`. `assets:verify --full`:
  the NAS-private owner manifest, aggregate and payload verified in full (8 files, 5,643,854 bytes),
  no defect.
- Publication receipt `_control/receipts/publication/phase10-program-sources/2026-12-01/phase10-program-sources-20261201-publish.json`,
  SHA-256 `b81276b0752cd1d35b50e15ad2a623126b7982c540e5251941721e0ca54cd898` (tracked copy
  `docs/nas-assets/manifests/phase10-program-sources/2026-12-01-publication-receipt.json`, 977 bytes).
- Restore receipt `_control/receipts/restore/phase10-program-sources/2026-12-01/phase10-program-sources-20261201-restore.json`,
  SHA-256 `854d20feb93fcdab9e039cf8e24af3039f21065d30ba715d02f693bae25a903f` (tracked copy
  `docs/nas-assets/manifests/phase10-program-sources/2026-12-01-restore-receipt.json`, 976 bytes).
- Private owner manifest `collections/phase10-program-sources/2026-12-01/manifest.private.jsonl` on
  the NAS, written once by `register`: 2,044 bytes, SHA-256
  `a1d8cc693861ac96d10fd1983c93c02876f5a8c8101e4b8f0a107dd29eb8fd45` (a header and 8 file rows, which
  stay on the NAS), bound in the catalogue as `nas-private` with the identity selector: active,
  full-hash verification dated 2026-12-02, backup verified.
- Verification record [`2026-12-01-verification.json`](../nas-assets/manifests/phase10-program-sources/2026-12-01-verification.json),
  5,851 bytes, SHA-256 `a902bd22f5ea4e8dff120953c97bbfd43488140728f4298a24bcf163df613dc2`
  (aggregates, the source record paths, the excluded duplicate and the CLI results; no payload file
  name).
- Fresh restores: transaction `out/restores/phase10-program-sources-2026-12-01/`, CLI
  `out/restores/phase10-program-sources-2026-12-01-cli/`. Census line `["active", 8, 5_643_854]` and
  the identity added to the test's private-manifest list; the catalogue test passed 9 of 9.

### Totals and state

The NAS gained 1,800 files, 1,914,443,072 bytes in three immutable collections. Nothing was
unexpected: no step wrote to stderr or was repeated, and each transaction released its lock and
removed its NAS staging folder. The catalogue's verification dates read 2026-12-02 (the UTC date of
the publication receipts); the versions stay `2026-12-01`, the Pacific publication day. Nothing was
pruned or moved: the sources, the local staging under `out/nas-save-<asset-id>-2026-12-01/` and all
six restore folders remain. Owed: the binding commit (with WP3's table and results page added to
A's `claimRefs`) and exact `npm.cmd test` there, both the program session's.

### D. `phase10-stepped-surface-runs@2026-12-05`

Run on 2026-12-05 (UTC and Pacific) from the task worktree root on this host (Node v24.13.1, the
NAS at `z:/`), by the program session (Claude Opus 5.5) under the maker's standing direction,
after the registration commit `6b350d7`. No process was writing to the source trees. Each step is
exactly the command in D's lifecycle list, wrapped only to write its stdout, stderr, exit code and
UTC start and end as `<step>.log`, `.err`, `.exit` and `.times` under
`out/nas-save-phase10-stepped-surface-runs-2026-12-05/logs/`. Every stderr file is empty. After
`register`, the three catalogue-CLI results were appended to the verification record as
`existingCliChecks`, as for A to C. The tracked receipt copies are byte-identical to the NAS
receipts (equal SHA-256).

| Step | Start (UTC) | End (UTC) | Exit |
|---|---|---|---:|
| `check` | 22:18:18.720 | 22:18:19.673 | 0 |
| `prepare` | 22:18:25.657 | 22:18:28.533 | 0 |
| `publish` | 22:18:34.577 | 22:19:02.185 | 0 |
| `restore` | 22:19:07.346 | 22:19:24.616 | 0 |
| `register` | 22:19:29.126 | 22:19:30.051 | 0 |
| `assets:verify --full` | 22:19:34.156 | 22:19:40.960 | 0 |
| `assets:restore` (CLI) | 22:19:45.527 | 22:19:52.102 | 0 |
| `assets:verify-restored` (CLI) | 22:19:52.202 | 22:19:53.539 | 0 |

- Completeness at `check` and `prepare`: 88 of 88 named files present with equal bytes and
  SHA-256, none missing; unnamed 132, 46 and 132 as registered.
- Source, local staging, NAS staging, NAS final, transaction restore and CLI restore: each
  **398 files, 846,993,263 bytes**, tree SHA-256
  `52fc213a7cd3fc04ef1a66715634febd1801cdab6182188e9fbbed160968518f`. `assets:verify --full`:
  manifest, aggregate and payload verified in full (398 files, 846,993,263 bytes), no defect.
- Publication receipt `_control/receipts/publication/phase10-stepped-surface-runs/2026-12-05/phase10-stepped-surface-runs-20261205-publish.json`,
  SHA-256 `fe6159a6debd27ecd4df60c7f6baca1f192c49139953449af0d3ec98bc1eb9dd` (tracked copy
  `docs/nas-assets/manifests/phase10-stepped-surface-runs/2026-12-05-publication-receipt.json`, 1,004 bytes).
- Restore receipt `_control/receipts/restore/phase10-stepped-surface-runs/2026-12-05/phase10-stepped-surface-runs-20261205-restore.json`,
  SHA-256 `c1319380ede74dcb4af7a9761e80ab55787eb9d138ce5ee53920d35dca279b1e` (tracked copy
  `docs/nas-assets/manifests/phase10-stepped-surface-runs/2026-12-05-restore-receipt.json`, 1,010 bytes).
- Owner manifest [`2026-12-05.json`](../nas-assets/manifests/phase10-stepped-surface-runs/2026-12-05.json),
  93,813 bytes, SHA-256 `cf0025d81b7cfddfe9784c0466bb0f412f03adc204e29f61f8e393c73850c887`, bound in
  the catalogue: active, full-hash verification dated 2026-12-05, backup verified.
- Verification record [`2026-12-05-verification.json`](../nas-assets/manifests/phase10-stepped-surface-runs/2026-12-05-verification.json),
  6,323 bytes, SHA-256 `0e0c2b9e570371c8fa8cd9efa75e4a09f51af0df4342762f9cbbf24114385a6d` (with the
  completeness summary and the CLI results).
- Fresh restores: transaction `out/restores/phase10-stepped-surface-runs-2026-12-05/`, CLI
  `out/restores/phase10-stepped-surface-runs-2026-12-05-cli/`, 398 files each. Census line
  `["active", 398, 846_993_263]`; the catalogue test passed 9 of 9.
- The NAS gained 398 files, 846,993,263 bytes. The transaction released its locks and removed its
  NAS staging folder; no step wrote to stderr or was repeated. Nothing was pruned or moved: the
  sources, the local staging and both restore folders remain.

### E. `hil-central-filling@2026-11-11`

Run on 2026-12-06 from 23:04:00Z to 23:33:30Z (15:04 to 15:33 Pacific) from the task worktree root
on this host (Node v24.13.1, the NAS at `z:/`), by the program session (Claude Opus 5.5) under the
maker's "Hand it over", after the registration commit `b8007fb`. No process was writing to the
source trees: the campaign's last row ended on 2026-11-30, and WP0's runs had finished. The
producer checkout was opened for reading only and no process was started there. Each step is
exactly the command in E's lifecycle list, wrapped only to write its stdout, stderr, exit code and
UTC start and end as `<step>.log`, `.err`, `.exit` and `.times` under
`out/nas-save-hil-central-filling-2026-11-11/logs/`. Every stderr file is empty. After the CLI
steps, their results were appended to the verification record as `existingCliChecks`, as for A
to D. The tracked receipt copies are byte-identical to the NAS receipts (equal SHA-256).

| Step | Start (UTC) | End (UTC) | Exit |
|---|---|---|---:|
| `check` | 23:04:00.214 | 23:04:09.373 | 0 |
| `prepare` | 23:04:09.405 | 23:04:43.693 | 0 |
| `publish` | 23:04:43.723 | 23:17:54.668 | 0 |
| `restore` | 23:17:54.697 | 23:28:59.101 | 0 |
| `register` | 23:28:59.132 | 23:29:08.363 | 0 |
| `assets:verify --full` | 23:29:08.397 | 23:30:41.149 | 0 |
| `assets:restore` (CLI) | 23:30:41.193 | 23:33:20.473 | 0 |
| `assets:verify-restored` (CLI) | 23:33:20.505 | 23:33:30.017 | 0 |

- `check` matched the pin, and its completeness and exclusion results equal the files `prepare`
  saved: 3,059 mentions name 2,979 distinct files, all 2,979 present with equal bytes and SHA-256,
  none missing and no path named with two digests; 3 mentions name committed records outside the
  selection and 40 the extracted coarse members; 1,393 files are unnamed, counted by folder as
  registered. `restores/` equals `warm-switch-recovery@2026-11-11`'s owner manifest in all 103
  files (none differing).
- Source, local staging, NAS staging, NAS final, transaction restore and CLI restore: each
  **4,372 files, 8,786,614,182 bytes**, tree SHA-256
  `b934e0bb8be12e402e2513b45f6c4f07938803a932a3b2604c110f69da9b5281`. `register` re-inventoried the
  workstation originals and found them equal to the staged selection. `assets:verify --full`:
  manifest, aggregate and payload verified in full (4,372 files, 8,786,614,182 bytes), no defect.
- Publication receipt `_control/receipts/publication/hil-central-filling/2026-11-11/hil-central-filling-20261111-publish.json`,
  SHA-256 `e4bccb115c9213cebdba88c34af683dc5e23f511bb164cdeb087d41e3eef6624` (tracked copy
  `docs/nas-assets/manifests/hil-central-filling/2026-11-11-publication-receipt.json`, 983 bytes).
- Restore receipt `_control/receipts/restore/hil-central-filling/2026-11-11/hil-central-filling-20261111-restore.json`,
  SHA-256 `5869e831ea9208db399c834c8b8b0aee3d52faa6448fc96d342a4aa6f4ab7933` (tracked copy
  `docs/nas-assets/manifests/hil-central-filling/2026-11-11-restore-receipt.json`, 958 bytes).
- Owner manifest [`2026-11-11.json`](../nas-assets/manifests/hil-central-filling/2026-11-11.json),
  1,210,218 bytes, SHA-256 `9b4d7f36dcd9b8e9fe64214977e3ae3bd31797e0defd7425d3696cffed9e4741`,
  bound in the catalogue: active, full-hash verification dated 2026-12-06, backup verified
  (`hil-workstation-c`). WP0's results page and table joined the entry's `claimRefs` after
  `register`.
- Verification record [`2026-11-11-verification.json`](../nas-assets/manifests/hil-central-filling/2026-11-11-verification.json),
  8,574 bytes, SHA-256 `b80fdb451fb571117ca65a63fc83d60ca757f2b2f3bcb1b269e4a869883406e5` (with the
  producer, parts, completeness and exclusion summaries and the CLI results).
- Fresh restores: transaction `out/restores/hil-central-filling-2026-11-11/`, CLI
  `out/restores/hil-central-filling-2026-11-11-cli/`, 4,372 files each. Census line
  `["active", 4_372, 8_786_614_182]`; the catalogue test passed 9 of 9.
- The NAS gained 4,372 files, 8,786,614,182 bytes. The publication removed its NAS staging
  folder and both transactions released their locks (the `publish` staging folder and both lock
  folders are empty, and no local restore staging folder remains); no step wrote to stderr or was
  repeated. Nothing was pruned or moved: the producer's originals,
  `out/phase10-wp0-closeout/`, the local staging and both restore folders remain.

### F. `phase10-closeout-runs@2026-12-06`

Run on 2026-12-07 from 03:53:12Z to 04:01:52Z (19:53 to 20:01 Pacific on 2026-12-06) from the task
worktree root on this host (Node v24.13.1, the NAS at `z:/`), by the program session (Claude Opus
5.5) under the maker's standing direction, after the registration commit `4ea92cd`. No process was
writing to the source trees. Each step is exactly the command in F's lifecycle list, wrapped only to
write its stdout, stderr, exit code and UTC start and end as `<step>.log`, `.err`, `.exit` and
`.times` under `out/nas-save-phase10-closeout-runs-2026-12-06/logs/`. Every stderr file is empty.
After the CLI steps, their results were appended to the verification record as `existingCliChecks`,
as for A to E. The tracked receipt copies are byte-identical to the NAS receipts (equal SHA-256).

| Step | Start (UTC) | End (UTC) | Exit |
|---|---|---|---:|
| `check` | 03:53:12.875 | 03:53:18.655 | 0 |
| `prepare` | 03:53:18.684 | 03:53:32.459 | 0 |
| `publish` | 03:53:32.488 | 03:57:06.020 | 0 |
| `restore` | 03:57:06.050 | 04:00:18.591 | 0 |
| `register` | 04:00:18.621 | 04:00:21.644 | 0 |
| `assets:verify --full` | 04:00:21.672 | 04:00:52.150 | 0 |
| `assets:restore` (CLI) | 04:00:52.179 | 04:01:48.591 | 0 |
| `assets:verify-restored` (CLI) | 04:01:48.620 | 04:01:52.146 | 0 |

- `check` matched the pin, and its completeness and exclusion results equal the files `prepare`
  saved: all 18 analyzer outputs lead 1's committed table names are present with equal bytes and
  SHA-256, none missing; all 29 top-level `out/` entries are classified (the 28 of section F and
  this collection's own operation folder, which then held only step logs), and every exclusion check
  passed; the two results differ only in that folder's step-log file and byte counts, which grew.
- Source, local staging, NAS staging, NAS final, transaction restore and CLI restore: each **3,225
  files, 1,498,574,492 bytes**, tree SHA-256
  `dde1f0b7b851e89a16bda4a0aca668bb0478038c739db21607c15d802e3a98b5`. `register` re-inventoried the
  workstation originals and found them equal to the staged selection. `assets:verify --full`:
  manifest, aggregate and payload verified in full (3,225 files, 1,498,574,492 bytes), no defect.
- Publication receipt
  `_control/receipts/publication/phase10-closeout-runs/2026-12-06/phase10-closeout-runs-20261206-publish.json`,
  SHA-256 `833d9e861490ecf5da47850bd3759a96ed796eb2307c834c98a18e9e72abea7d` (tracked copy
  `docs/nas-assets/manifests/phase10-closeout-runs/2026-12-06-publication-receipt.json`, 989 bytes).
- Restore receipt
  `_control/receipts/restore/phase10-closeout-runs/2026-12-06/phase10-closeout-runs-20261206-restore.json`,
  SHA-256 `2568b1dde95ec97f52082d7a23988175b4d3c872ba79bda9071809509f5c930d` (tracked copy
  `docs/nas-assets/manifests/phase10-closeout-runs/2026-12-06-restore-receipt.json`, 970 bytes).
- Owner manifest [`2026-12-06.json`](../nas-assets/manifests/phase10-closeout-runs/2026-12-06.json),
  816,729 bytes, SHA-256 `0f28d57f19bc2a2a825306aff548b43bfc3946498eaeb81776cc22a7c0ba7e81`, bound
  in the catalogue: active, full-hash verification dated 2026-12-07, backup verified
  (`hil-workstation-c`).
- Verification record
  [`2026-12-06-verification.json`](../nas-assets/manifests/phase10-closeout-runs/2026-12-06-verification.json),
  17,368 bytes, SHA-256 `2f771ad0405f3bc1fe67ca771707facdab23753ecacf8350d49143a830112f3d` (with the
  parts, completeness and exclusion summaries and the CLI results).
- Fresh restores: transaction `out/restores/phase10-closeout-runs-2026-12-06/`, CLI
  `out/restores/phase10-closeout-runs-2026-12-06-cli/`, 3,225 files each. Census line
  `["active", 3_225, 1_498_574_492]`; the catalogue test passed 9 of 9.
- The NAS gained 3,225 files, 1,498,574,492 bytes. The publication removed its NAS staging folder
  and both transactions released their locks (the `publish` staging folder and both lock folders are
  empty); no step wrote to stderr or was repeated. Nothing was pruned or moved: the originals, the
  local staging and both restore folders remain.

### G. `phase10-levitation-sources@2026-12-06`

Run on 2026-12-07 from 04:02:01Z to 04:02:04Z (20:02 Pacific on 2026-12-06) from the task worktree
root on this host (Node v24.13.1, the NAS at `z:/`), by the program session (Claude Opus 5.5) under
the maker's standing direction, after the registration commit `4ea92cd`. No process was writing to
the source trees. Each step is exactly the command in G's lifecycle list, wrapped only to write its
stdout, stderr, exit code and UTC start and end as `<step>.log`, `.err`, `.exit` and `.times` under
`out/nas-save-phase10-levitation-sources-2026-12-06/logs/`. Every stderr file is empty. After the
CLI steps, their results were appended to the verification record as `existingCliChecks`, as for A
to E. The tracked receipt copies are byte-identical to the NAS receipts (equal SHA-256).

| Step | Start (UTC) | End (UTC) | Exit |
|---|---|---|---:|
| `check` | 04:02:01.738 | 04:02:01.855 | 0 |
| `prepare` | 04:02:01.885 | 04:02:02.038 | 0 |
| `publish` | 04:02:02.066 | 04:02:02.455 | 0 |
| `restore` | 04:02:02.484 | 04:02:02.792 | 0 |
| `register` | 04:02:02.820 | 04:02:02.961 | 0 |
| `assets:verify --full` | 04:02:02.989 | 04:02:03.466 | 0 |
| `assets:restore` (CLI) | 04:02:03.494 | 04:02:04.027 | 0 |
| `assets:verify-restored` (CLI) | 04:02:04.055 | 04:02:04.530 | 0 |

- `check` and `prepare`: both files equal the research record's bytes and SHA-256, and no other file
  is in the two folders.
- Source, local staging, NAS staging, NAS final, transaction restore and CLI restore: each **2
  files, 3,547,344 bytes**, tree SHA-256
  `cae4f752553fa0705194319a369eb76ff8bd34e2633d06dc3d37087832b2a253`. `register` re-inventoried the
  workstation originals and found them equal to the staged selection. `assets:verify --full`:
  manifest, aggregate and payload verified in full (2 files, 3,547,344 bytes), no defect.
- Publication receipt
  `_control/receipts/publication/phase10-levitation-sources/2026-12-06/phase10-levitation-sources-20261206-publish.json`,
  SHA-256 `a82b0dfa2d84f5a907e36ad621e1f161879fcb54745891bc7e8e45c347ea7b24` (tracked copy
  `docs/nas-assets/manifests/phase10-levitation-sources/2026-12-06-publication-receipt.json`, 986
  bytes).
- Restore receipt
  `_control/receipts/restore/phase10-levitation-sources/2026-12-06/phase10-levitation-sources-20261206-restore.json`,
  SHA-256 `994b1e5a67406f6cefedbcefc2b654462f2e024dd62ebd2d39cc3d006b15dc99` (tracked copy
  `docs/nas-assets/manifests/phase10-levitation-sources/2026-12-06-restore-receipt.json`, 994
  bytes).
- NAS-private owner manifest
  `collections/phase10-levitation-sources/2026-12-06/manifest.private.jsonl`, 698 bytes, SHA-256
  `37cb3af3acefb5222f30f729780fcc7df8cd0dca808db503b8961533e7988e3f`, written once by `register`,
  bound in the catalogue: active, full-hash verification dated 2026-12-07, backup verified
  (`hil-workstation-c`).
- Verification record
  [`2026-12-06-verification.json`](../nas-assets/manifests/phase10-levitation-sources/2026-12-06-verification.json),
  5,608 bytes, SHA-256 `f83a2ca548fb674c95aa8320d16f988b416cd47235d116a66676b38eb35b4628` (with the
  source record and the CLI results).
- Fresh restores: transaction `out/restores/phase10-levitation-sources-2026-12-06/`, CLI
  `out/restores/phase10-levitation-sources-2026-12-06-cli/`, 2 files each. Census line
  `["active", 2, 3_547_344]`, with the identity in the private-manifest list; the catalogue test
  passed 9 of 9.
- The NAS gained 2 files, 3,547,344 bytes and the private owner manifest. The publication removed
  its NAS staging folder and both transactions released their locks (the `publish` staging folder
  and both lock folders are empty); no step wrote to stderr or was repeated. Nothing was pruned or
  moved: the originals, the local staging and both restore folders remain.

## The detached worktree and the task worktree's closeout

- The detached worktree's useful output is A's source and B's `v4/`. The rest of its `out/` is
  `phase10-oracle-modes/inputs/` (declared scratch) and an empty
  `phase10-c0v-s6-worker-progress-tests/`; `node_modules/` and `app/dist/` are rebuildable. It may be
  removed only after A and B are published, restored and verified and their bindings committed
  (Rule 16, decision 0061). Removing it deletes its ignored `out/`, the original copies of A and of
  V4's runs: that is a local prune of external evidence and a separate reviewed exact-target decision
  (Rule 15), which this plan does not make. The catalogue's workstation domain then rests on this
  worktree's `out/nas-save-<asset-id>-2026-12-01/payload/` and restores, which stay.
  *Done 2026-12-06 by the program session, without a prune*, under the maker's standing direction
  ([program plan](phase10-two-month-program-nov30.md), Plan changes). Each of the 1,228 files in
  its `out/` had a byte-identical copy in this worktree. The tree was moved by one rename to the
  primary checkout's `out/phase10-retired-2026-12-06/phase10-detached-runs/out/` and verified
  equal file by file. The clean checkout at `3759550` was then removed with `git worktree remove`
  ([receipt](../../evidence/phase10-program-preservation-dec01/detached-retirement-2026-12-06.json)).
  The moved originals stay; pruning them is still a separate decision.
- The task worktree's closeout, inventoried on 2026-12-06 by F's `check` and
  `git status --ignored`: F takes the development runs, the known-answer outputs, lead 1's
  analyzer outputs (item 9 of the program plan's WP7 lead 1 protocol) and A to E's operation
  records; G takes the two 2016 source copies in `research/`. Every other top-level `out/` entry
  is held by A to E, pinned in evidence, declared scratch, a fresh restore of an active collection
  or empty (section F); F's and G's own operation folders, which their lifecycles create, hold
  copies of F and G and operational records that the tracked receipts, verification records and
  executed records cover (section F). The other ignored research files are C's eight and the
  monograph, which `research-private-freeze@2026-08-11` holds; `node_modules/` and `app/dist/` are
  rebuildable. Removing the worktree would still delete the workstation originals, as for the
  detached worktree: that is a separate decision (Rule 15), and moving them first keeps them.
  *F and G were published, fresh-restored twice and verified in full on 2026-12-06 Pacific*
  (records above); the originals stay where they are.
- E's originals stay where they are: the producer checkout, read only to this program, and the
  task worktree's `out/phase10-wp0-closeout/`. Closing or pruning the producer checkout is its
  owner's separate decision under Rules 15 and 16; publishing E removes the need to keep that
  checkout open for preservation only.

## Out of scope

Pruning local or NAS bytes; closing or removing any worktree; restored inputs; serving; an
independent off-site copy; any change to the committed tables; changes to results pages, the
program plan, PROGRESS or research records beyond the locators and bindings the steps name (their
owners make those).

## Tried and rejected

- G as a new version of `phase10-program-sources`, as the program plan's 2026-12-06 entries said:
  a version is an immutable snapshot of the whole collection, so it would have republished C's
  eight files beside the two new ones (or presented two files as the whole collection). G is a new
  asset, as D is beside B.
- In F's exclusion guard (draft), passing the restore or staging folder of any non-active catalogue
  collection without comparing counts: the review showed it would admit folders named for 15 legacy
  provisional or unavailable entries unchecked. The guard now requires an active collection for a
  restore and equal counts everywhere; F's and G's own folders pass only with their entries'
  counts.

- Publishing straight from the source folders: `publishCollectionFixture` inventories its whole
  source root, which for A includes `inputs/` and for B spans two worktrees. `prepare` stages the
  exact selection in one local folder, as the precedent did.
- An archive layer: rejected as in the precedent; A and B are about a thousand loose files each, and
  loose files need no member index.
- Publishing the monograph PDF again in C: `research-private-freeze@2026-08-11` holds identical bytes.
- A placeholder restore declaration such as `out/restores/<asset-id>-fresh`, as the precedent's first
  provisional entry used: the catalogue test pins `out/restores/<asset-id>-<version>` for active
  entries (the precedent's own later correction), so these entries use it from the start.

## Open questions

Answered 2026-12-01 by the program session (the agent's, under the maker's delegation), before
any placement:

- **Version.** Item 9 names the version by publication day; all three are registered as
  `2026-12-01`, the registration day, because the version is fixed before placement. *Answer:*
  publication runs the same day, Pacific time, so `2026-12-01` stands.
- **`mutants/`.** Keep the reclassification above, or follow item 9 and drop
  `mutants/<name>/solver-cpu/` (21 files, 688,491 bytes) and re-pin before `prepare`. *Answer:*
  keep them. They are the exact code the three mutation runs executed, so a rerun of a negative
  control needs no regeneration; item 9 allowed their discard and did not require it.
- **A's claim references.** The entry cites the program plan only, because WP3's table and results
  page are not committed yet; add them to `claimRefs` when they are. *Answer:* yes, in the binding
  commit, after WP3's results commit.

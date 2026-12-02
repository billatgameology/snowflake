# Plan — Preserve the Phase 10 program's run outputs and downloaded sources on the NAS

- **Phase:** Phase 10, two-month program (WP3 and WP4 evidence-run outputs; the program's sources)
- **Status:** registered (phase A, 2026-12-01): three provisional catalogue entries, their census
  lines and three preserve scripts. Nothing is copied, published or restored yet.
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
worktree be removed (Rule 16) and, later, the task worktree close. Precedent:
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

### Layout, guards and the existing checks

- Local operation directory: task `out/nas-save-<asset-id>-2026-12-01/` (prepared `payload/`,
  inventories, publication and restore results). Transaction fresh restore: task
  `out/restores/<asset-id>-2026-12-01/`. CLI fresh restore: task
  `out/restores/<asset-id>-2026-12-01-cli/`. NAS: `collections/<asset-id>/2026-12-01/payload/`,
  receipts under `_control/receipts/`.
- Each script's modes: `check` (read-only; copies and writes nothing), `prepare`, `publish`,
  `restore`, `register`. `prepare` refuses a selection other than the pinned one (file count, bytes,
  tree SHA-256 above). Every copy step re-inventories its source before and after and refuses on any
  change; `publish` and `restore` refuse existing targets. `register` re-verifies the workstation
  originals, writes the owner manifest (tracked for A and B; NAS-private, write-once, for C), flips
  the entry to active and writes the receipt copies and the verification record.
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

Each of the three collections has a copy-first immutable NAS publication, verified final bytes, a
tracked owner manifest (A, B) or a NAS-private owner manifest (C) bound in the catalogue, and a
successful fresh-stage restore of every payload file, by the transaction and by the catalogue CLI.
This plan records the exact commands, counts and receipts, and the manifests, receipts and
catalogue are committed. No local or NAS bytes are pruned and no worktree is closed by this plan.

## Steps

- [x] Register (2026-12-01): this plan, the three provisional entries in `docs/nas-assets.json`,
  their `["provisional", 0, 0]` census lines in `runner/test/nas-assets-catalog.test.ts`, and the
  three scripts; each `check` run, the focused catalogue test and Rule 7 on the changed files.
- [x] Commit the registration before any placement (2026-12-01, the commit that adds this plan).
- [ ] A: the lifecycle commands below; record the results here.
- [ ] B: the same.
- [ ] C: the same.
- [ ] After each `register`: change its census line to `["active", <files>, <bytes>]` (and add C's
  identity to the private-manifest list in the same test file), then run
  `npx.cmd vitest run runner/test/nas-assets-catalog.test.ts` and Rule 7 on the new files.
- [ ] Commit the owner manifests (A, B), receipt copies, verification records and catalogue as one
  unit, and record it here. Exact `npm.cmd test` (Rule 6: evidence integrity and publication) runs
  once at that commit; tell the maker before it starts. The owners of the program plan, PROGRESS and
  `evidence/phase10-oracle-modes-v1/collection.md` then add the locators and bindings there.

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

The catalogue's declared restore uses `out/restores/<asset-id>-2026-12-01`, the destination the
catalogue test pins for active entries. In this worktree that folder holds the transaction restore,
so the CLI restore here uses `-cli`; a fresh checkout uses the declared commands. Later recovery
into another absent folder below `out/restores/` uses the same two CLI commands.

If a step fails after `publish`, the final collection and its receipt stay visible on the NAS: do
not delete or retry; record the state and ask (decision 0051, section 3). C's `register` accepts an
already-written private owner manifest only if its bytes are identical.

## Executed preservation record

None yet.

## The detached worktree and the task worktree's closeout

- The detached worktree's useful output is A's source and B's `v4/`. The rest of its `out/` is
  `phase10-oracle-modes/inputs/` (declared scratch) and an empty
  `phase10-c0v-s6-worker-progress-tests/`; `node_modules/` and `app/dist/` are rebuildable. It may be
  removed only after A and B are published, restored and verified and their bindings committed
  (Rule 16, decision 0061). Removing it deletes its ignored `out/`, the original copies of A and of
  V4's runs: that is a local prune of external evidence and a separate reviewed exact-target decision
  (Rule 15), which this plan does not make. The catalogue's workstation domain then rests on this
  worktree's `out/nas-save-<asset-id>-2026-12-01/payload/` and restores, which stay.
- The task worktree's full closeout is a later step: the development runs, the known-answer outputs
  (`out/phase10-known-answer*/`), `out/intake/`, `out/restores/` (exact copies of immutable
  collections), this plan's staging, and anything else its inventory finds then.

## Out of scope

Pruning local or NAS bytes; closing or removing any worktree; the development runs, known-answer
outputs and restored inputs; serving; an independent off-site copy; any change to the committed
tables, results pages, the program plan or PROGRESS (other lanes own them).

## Tried and rejected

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

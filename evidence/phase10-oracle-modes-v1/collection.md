# WP3 run collection: `phase10-oracle-modes-runs@2026-12-01`

Numerics verification and development evidence. No physical claim and no validation claim (Rules 6
and 13; decision 0065 item 6).

This file records the collection that item 9 of the WP3 protocol in
[the plan](../../docs/plans/phase10-two-month-program-nov30.md) sends to the NAS: "The bulk run
records and fields that `compare.ts` reads to rederive every verdict (Rule 9)", with its ID, locator
and catalogue binding. **It is published, freshly restored twice and verified**, under
[the preservation plan](../../docs/plans/phase10-program-preservation-dec01.md), which holds the
exact commands, times, exits and receipts.

## Identity, locator and binding

| Field | Value |
|---|---|
| ID | `phase10-oracle-modes-runs@2026-12-01` (published 2026-12-01 Pacific, 2026-12-02 UTC) |
| Storage class | external-evidence, project-owned, not served, permanent, immutable |
| Locator | `collections/phase10-oracle-modes-runs/2026-12-01/payload` on the marked NAS share |
| Catalogue binding | the entry of that ID in [`docs/nas-assets.json`](../../docs/nas-assets.json), state active, backup verified, restore tested |
| Owner manifest | [`docs/nas-assets/manifests/phase10-oracle-modes-runs/2026-12-01.json`](../../docs/nas-assets/manifests/phase10-oracle-modes-runs/2026-12-01.json), 236,184 bytes, SHA-256 `781d037837b8de02dd842b17a7366a7bcbc1ac01676c291e30c4b4657b70dfa2` |
| Payload | 1,019 files, 1,188,116,660 bytes, tree SHA-256 `7ff5df132c302f901780e11fc7a7a03fc5ab8389048ffeeb4fe0983804a0bcbb`, equal at source, staging, the NAS and both fresh restores |
| Publication receipt | SHA-256 `c7343cef640eed1faa1268176447d68fb8d0a8b0b85e23e7f513f2dea5124eee` (tracked copy beside the manifest) |
| Restore receipt | SHA-256 `30c0f234fcfacb35ab74693b2512f16453443937bf959d62806675ec1ad5e440` (tracked copy beside the manifest) |

Recovery into an absent folder below `out/restores/`:

```powershell
npm.cmd run assets:restore -- --collection phase10-oracle-modes-runs@2026-12-01 --to out/restores/phase10-oracle-modes-runs-2026-12-01
npm.cmd run assets:verify-restored -- --collection phase10-oracle-modes-runs@2026-12-01 --from out/restores/phase10-oracle-modes-runs-2026-12-01
```

## Source and selection

The source is item 10's output tree in the recorded detached worktree
(`.claude/worktrees/phase10-detached-runs`, HEAD `3759550`, tree clean at every stage's start and
end, [`logs/stage1.log`](logs/stage1.log) to [`logs/stage6.log`](logs/stage6.log)):

```text
C:\Users\biao3\Documents\GitHub\snowflake\.claude\worktrees\phase10-detached-runs\out\phase10-oracle-modes
```

Everything in it is in the collection except `inputs/`. The payload mirrors the source tree.

| Source | Files | Bytes | Disposition |
|---|---:|---:|---|
| `runs/`: 57 run records, 561 accepted fields in 17 run folders, 176 logs | 794 | 1,186,670,194 | collection; the records' SHA-256 are in [`runs-summary.json`](runs-summary.json), and the records name all 561 fields by SHA-256, none missing, none unnamed |
| `table.json` | 1 | 63,890 | collection, and tracked: [`table.json`](table.json) |
| `logs/` (stage, roster, table, cost, mutant and construction logs, with exits) | 36 | 14,102 | collection, and tracked: [`logs/`](logs) |
| `check/construction.json` | 1 | 211,727 | collection, and tracked: `receipts/check/` |
| `cost/*.cost.json` | 3 | 238,225 | collection, and tracked: `receipts/cost/` |
| `k-zero-crossing/`: 34 rows, the table, 102 per-row logs | 137 | 208,141 | collection; the rows and the table also tracked in `receipts/k-zero-crossing/` |
| `mutants/`: three `mutation.json` and the 21 mutated `solver-cpu/src` copies | 24 | 695,868 | collection; the three receipts also tracked in `receipts/mutants/`. Item 9 allowed the copies' discard; they are kept as the exact code the mutation runs executed (preservation plan, Open questions) |
| `superseded/iv-attempt-1/`: the first (iv) attempt | 23 | 14,513 | collection; its 17 non-empty files also tracked in `receipts/superseded/iv-attempt-1/` (the six empty ones are on the NAS only) |
| `inputs/`: the receipt and the extracted members | 19 | 62,008,426 | **not in the collection.** Declared scratch by item 9: exact copies of members of `hil-front-forecast@2026-11-26` and `hil-exploration@2026-11-18`, pinned by the receipt, whose byte copy is tracked as `receipts/inputs/inputs.json` (SHA-256 `f3be3860…`) |

All 57 records were written by stages 2 to 6 at `3759550`; stage 1 ran at `f6842e5`, where WP3's
code equals `8aa9d7a`'s (the three mutants, the 34-row rerun and its table, and the first (iv)
attempt, which stage 2 moved to `superseded/`).

## What remains

The detached worktree still holds the original copies. Its removal deletes them, a local prune of
external evidence that Rule 15 makes a separate reviewed exact-target decision; the preservation
plan records how that is handled. The task worktree keeps the staged payload and both restores,
the workstation copies behind the catalogue's backup claim.

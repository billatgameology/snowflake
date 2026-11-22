# Plan - Preserve completed HIL exploration and comparison inputs

- **Status:** registered scope; publication and fresh recovery pending.
- **Started / last touched:** 2026-11-22, Codex/GPT-6 shared-context preservation lane.
- **Authority:** maker "do it, and start a new batch" after the status recommendation to analyze,
  diagnose failures and archive output to NAS. Standing bulk-output policy ADR0051/0061 applies.
- **Checkout:** primary main as explicitly directed; no new branch/worktree or closure.

## Goal

Deliver a verified immutable NAS recovery copy of the complete November18 exploration campaign,
its24 reused controls through their three complete parent campaigns, and completed comparison/
failure-diagnosis work. Solo scientific research; hostile actors excluded. Reuse the existing
October21 archive and transaction functions; no new framework or scientific interpretation.

## Done when

Collection `hil-exploration@2026-11-18` has a stable regular-file source/member inventory,
copy-first immutable publication, final payload verification, tracked owner manifest/catalogue
binding, and successful fresh restore including every archived member. Exact commands and executed
receipts are retained. All workstation sources remain; no pruning or worktree closure is authorized.
Parent runs Rule6 exact `npm test` once at its stable implementation checkpoint for the bounded
executable preservation recipe, plus relevant metadata checks. A test suite is not a recovery proof.
This storage slice does not close Phase10 or validate any scientific finding.

## Classification and exact scope

External evidence under ADR0061 with ADR0051 lifecycle; project-owned/public metadata, serving
denied, immutable, permanent retention/no automatic garbage collection. The independent
`hil-workstation-c` source domain remains intact; the NAS supplies a second recovery domain but
no off-site claim. Compression does not make full output suitable for Git. Git carries concise
claims, source selections, recipes, owner manifest, hashes and recovery receipts only.

[The exact source selection](../nas-assets/manifests/hil-exploration/2026-11-18-sources.json)
contains five groups: ex18 campaign/controls/design/verification/status; op16 campaign/controls/
verification; pc17 campaign/controls/verification and prior pressure analysis; so13 campaign/
controls/verification; and the completed November22 analysis plus failure diagnosis. All three
failed ex18 attempts and their captures remain. The four campaign directories alone contain
30,635 regular files /40,788,069,904bytes in the initial size census; final stable inventory owns
exact totals including support records. No active fine-run source directory is included.

Local operation directory: `out/nas-save-hil-exploration-2026-11-18/`; immutable destination:
`collections/hil-exploration/2026-11-18/payload/`. Payload consists of five gzip tar archives and
five corresponding complete member inventories. Each archive preserves its group-relative paths.
Owner manifest: `docs/nas-assets/manifests/hil-exploration/2026-11-18.json`. Fresh transaction
restore: `out/restores/hil-exploration-2026-11-18/`. Current mount resolves through
`scripts/nas-root.ts` to Z:/; use share-relative paths in durable records.

## Approach and checks

Commit this plan, source list and provisional zero-aggregate catalogue intent before implementing
or publishing. Adapt October21's bounded pack/preserve/member-check recipes only in collection
identity, selected paths and descriptions. Pack the four already quiescent campaign groups first;
wait for analysis and diagnosis owners to finish before packing the fifth. Each pack hashes source
files before and after, rejects links/special files/aliases and refuses existing output targets.
Publication uses unchanged `publishCollectionFixture`; fresh recovery uses unchanged
`restoreCollectionFixture`; registration binds one owner manifest. Full-hash NAS and destination
checks use existing CLIs. The restored gzip member checker reopens every member and compares the
complete path/type/size/hash inventory, rejecting extras, omissions and unsafe names.

LessonsA1/A2 and Rule14A: accidental missing/changed useful output or partial copy can lose costly
mechanism evidence. Existing inventory, immutable transaction, hash and fresh-restore boundaries
address that plausible failure. No second validator layer, hostile-owner defense or generic
publisher is added. Existing source/path/runtime records retain their historical meaning.

## Exact bounded lifecycle

Run from the primary checkout. The new recipes use the unchanged October21 algorithm, with
this collection's source list and IDs. Do not run an immutable publication twice.

```powershell
python docs/nas-assets/manifests/hil-exploration/2026-11-18-pack.py ex18-campaign op16-campaign pc17-campaign so13-campaign
# Only after both November22 analysis producers report complete and stable:
python docs/nas-assets/manifests/hil-exploration/2026-11-18-pack.py nov22-analysis
node docs/nas-assets/manifests/hil-exploration/2026-11-18-preserve.mjs prepare
node docs/nas-assets/manifests/hil-exploration/2026-11-18-preserve.mjs publish
node docs/nas-assets/manifests/hil-exploration/2026-11-18-preserve.mjs restore
python docs/nas-assets/manifests/hil-exploration/2026-11-18-verify-archives.py out/restores/hil-exploration-2026-11-18
node docs/nas-assets/manifests/hil-exploration/2026-11-18-preserve.mjs register
npm.cmd run assets:verify -- --collection hil-exploration@2026-11-18 --full
npm.cmd run assets:verify-restored -- --collection hil-exploration@2026-11-18 --from out/restores/hil-exploration-2026-11-18
```

Capture the member-check JSON as `out/nas-save-hil-exploration-2026-11-18/restored-members.json`
for registration. Logs and exact exits are unique per invocation. Ordinary later recovery uses
`npm.cmd run assets:restore -- --collection hil-exploration@2026-11-18 --to
out/restores/hil-exploration-fresh`, followed by the matching `assets:verify-restored` and member
checker. Extract verified archives only into a separate empty destination. Original absolute
paths in saved recipes may need source-root selectors adapted for read-only reconstruction;
restoration never grants cross-host or changed-source resume authority.

## Steps

- [ ] Commit plan/source selection and provisional collection intent.
- [ ] Pack stable four campaigns; wait for completed analysis/diagnosis, then pack that group.
- [ ] Publish, fresh-restore, verify every archive member and register owner/catalogue bindings.
- [ ] Run catalogue full/destination checks and retain receipts; parent commits final bindings.

## Out of scope

Active fine-run output, new simulations, changed numerical contracts, public serving, pruning,
worktree/branch retirement, historical Git rewriting, other unreferenced output collections.

## Tried and rejected

- Copy only successful endpoints: loses failure prefixes and useful switch-state observations.
- Preserve hashes without bytes or treat a local relocation as NAS recovery: incomplete custody.
- Rebuild the publisher or invent a new storage layer: existing bounded October21 recipe suffices.
- Freeze the growing analysis directory mid-write: wait for its owner, then hash before/after pack.
- Same-NAS archives as independent backup: retain workstation originals as a separate domain.

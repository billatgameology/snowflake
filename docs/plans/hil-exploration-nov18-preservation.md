# Plan - Preserve completed HIL exploration and comparison inputs

- **Status:** published and freshly restored; all archive members verified. Parent repository check and final binding commit pending.
- **Started / last touched:** 2026-11-22, Codex/GPT-6 shared-context preservation lane.
- **Authority:** maker "do it, and start a new batch" after the status recommendation to analyze,
  diagnose failures and archive output to NAS. Standing bulk-output policy ADR 0051/0061 applies.
- **Checkout:** primary main as explicitly directed; no new branch/worktree or closure.

## Goal

Deliver a verified immutable NAS recovery copy of the complete November 18 exploration campaign,
its 24 reused controls through their three complete parent campaigns, and completed comparison/
failure-diagnosis work. Solo scientific research; hostile actors excluded. Reuse the existing
October 21 archive and transaction functions; no new framework or scientific interpretation.

## Done when

Collection `hil-exploration@2026-11-18` has a stable regular-file source/member inventory,
copy-first immutable publication, final payload verification, tracked owner manifest/catalogue
binding, and successful fresh restore including every archived member. Exact commands and executed
receipts are retained. All workstation sources remain; no pruning or worktree closure is authorized.
Parent runs Rule 6 exact `npm test` once at its stable implementation checkpoint for the bounded
executable preservation recipe, plus relevant metadata checks. A test suite is not a recovery proof.
This storage slice does not close Phase 10 or validate any scientific finding.

The [November 26 chronology correction](../../evidence/phase10-review-2026-11-26/chronology.md) distinguishes no opening through switch-off, earlier intervals that already resealed, openings present at switch-off and their subsequent fate, and later-born intervals. The immutable archive records the original calculation.

## Classification and exact scope

External evidence under ADR 0061 with ADR 0051 lifecycle; project-owned/public metadata, serving
denied, immutable, permanent retention/no automatic garbage collection. The independent
`hil-workstation-c` source domain remains intact; the NAS supplies a second recovery domain but
no off-site claim. Compression does not make full output suitable for Git. Git carries concise
claims, source selections, recipes, owner manifest, hashes and recovery receipts only.

[The exact source selection](../nas-assets/manifests/hil-exploration/2026-11-18-sources.json)
contains five groups: ex18 campaign/controls/design/verification/status; op16 campaign/controls/
verification; pc17 campaign/controls/verification and prior pressure analysis; so13 campaign/
controls/verification; and the completed November 22 analysis plus failure diagnosis. All three
failed ex18 attempts and their captures remain. The four campaign directories alone contain
30,635 regular files / 40,788,069,904 bytes in the [initial size census](../nas-assets/manifests/hil-exploration/2026-11-18-source-census.json); final stable inventory owns
exact totals including support records. No active fine-run source directory is included.

Local operation directory: `out/nas-save-hil-exploration-2026-11-18/`; immutable destination:
`collections/hil-exploration/2026-11-18/payload/`. Payload consists of five gzip tar archives and
five corresponding complete member inventories. Each archive preserves its group-relative paths.
Owner manifest: `docs/nas-assets/manifests/hil-exploration/2026-11-18.json`. Fresh transaction
restore: `out/restores/hil-exploration-2026-11-18/`. Current mount resolves through
`scripts/nas-root.ts` to Z:/; use share-relative paths in durable records.

## Approach and checks

Commit this plan, source list and provisional zero-aggregate catalogue intent before implementing
or publishing. Adapt October 21's bounded pack/preserve/member-check recipes only in collection
identity, selected paths and descriptions. Pack the four already quiescent campaign groups first;
wait for analysis and diagnosis owners to finish before packing the fifth. Each pack hashes source
files before and after, rejects links/special files/aliases and refuses existing output targets.
Publication uses unchanged `publishCollectionFixture`; fresh recovery uses unchanged
`restoreCollectionFixture`; registration binds one owner manifest. Full-hash NAS and destination
checks use existing CLIs. The restored gzip member checker reopens every member and compares the
complete path/type/size/hash inventory, rejecting extras, omissions and unsafe names.

Lessons A1/A2 and Rule 14A: accidental missing/changed useful output or partial copy can lose costly
mechanism evidence. Existing inventory, immutable transaction, hash and fresh-restore boundaries
address that plausible failure. No second validator layer, hostile-owner defense or generic
publisher is added. Existing source/path/runtime records retain their historical meaning.

## Exact bounded lifecycle

Run from the primary checkout. The new recipes use the unchanged October 21 algorithm, with
this collection's source list and IDs. Do not run an immutable publication twice.

```powershell
python docs/nas-assets/manifests/hil-exploration/2026-11-18-pack.py ex18-campaign op16-campaign pc17-campaign so13-campaign
# Only after both November 22 analysis producers report complete and stable:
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

## Executed recovery — November 22

The [verification receipt](../nas-assets/manifests/hil-exploration/2026-11-18-verification.json)
binds exact commands, exits, script hashes, source selection and all member checks. The five source
groups contain **30,864 files / 40,981,993,170 bytes**. The published payload contains **10 files /
4,180,556,927 bytes**, comprising five compressed archives and five full member inventories. Its tree
SHA-256 is `d81aff1dd7ddb68db6a37dd1eedde4c3d32bc78a8bb6a36242e4c81cbb386e4a`.

Immutable publication completed at `2026-11-22T20:35:11.092Z`; a fresh transaction restore completed
at `2026-11-22T20:36:52.283Z`. Every restored archive member then passed path/type/size/hash checks.
Both the existing full-hash NAS CLI and restored-destination CLI completed with exit 0 and no defects.
The [owner manifest](../nas-assets/manifests/hil-exploration/2026-11-18.json),
[publication receipt](../nas-assets/manifests/hil-exploration/2026-11-18-publication-receipt.json) and
[restore receipt](../nas-assets/manifests/hil-exploration/2026-11-18-restore-receipt.json) bind the
registered collection. All original workstation sources remain in their original locations;
no relocation, pruning, worktree closure or off-site recovery is claimed.

The immutable archive preserves the initial `concise-summary.json` wording. The tracked
[analysis correction](../../evidence/hil-exploration-2026-11-18/analysis-nov22.json) supersedes its
cohort descriptions of wider-seed width 3 and C at -3.5 °C: absence of a surviving original opening
includes cases with no original opening established at the switch, as well as cases that later
closed. The raw row tables and scientific state bytes are unchanged. Use the corrected tracked
analysis for interpretation; do not republish or silently alter the immutable archive.

## Steps

- [x] Commit plan/source selection and provisional collection intent (`0df92b8`).
- [x] Pack stable four campaigns; wait for completed analysis/diagnosis, then pack that group.
- [x] Publish, fresh-restore, verify every archive member and register owner/catalogue bindings.
- [x] Run catalogue full/destination checks and retain receipts.
- [x] Parent exact npm.cmd test passed; final bindings and the [verification record](../../evidence/hil-transfer-2026-11-22/verification.json) accompany the producer commit.

## Out of scope

Active fine-run output, new simulations, changed numerical contracts, public serving, pruning,
worktree/branch retirement, historical Git rewriting, other unreferenced output collections.

## Tried and rejected

- Copy only successful endpoints: loses failure prefixes and useful switch-state observations.
- Preserve hashes without bytes or treat a local relocation as NAS recovery: incomplete custody.
- Rebuild the publisher or invent a new storage layer: existing bounded October 21 recipe suffices.
- Freeze the growing analysis directory mid-write: wait for its owner, then hash before/after pack.
- Same-NAS archives as independent backup: retain workstation originals as a separate domain.

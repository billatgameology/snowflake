# Preserve the HIL prospective attachment and pressure wave

**Phase 10 · Published and freshly restored November 27, 2026**

The original HIL wrapper closed November 27 at 04:57:45.961 UTC with exit 0. All 13 original rows reached extent 29 with admissible results and exit 0, and the coordinator recorded 13 concurrent workers. The released `grade-20261127T045801Z.json` and `terminal-review-20261127T045801Z.md` are bound in the [terminal source selection](../nas-assets/manifests/hil-front-forecast/2026-11-26-sources.json). Its SHA-256 is `1b7d1ee94ce2b3230762467d9000479f65de0742dda9be937c1b1f7be4dd2637`.

## Goal and done criteria

Preserve the thirteen original HIL forecast and pressure trajectories, their pre-continuation predictions, graded outcomes and release evidence under the single external-evidence owner `hil-front-forecast@2026-11-26`. The experiment may have valid size endpoints, censored states or failures. Record the actual disposition of each row. Acquisition of more trajectories is outside this plan. [Science protocol](hil-front-forecast-nov26.md) · [Registered IDs and sources](../../evidence/hil-front-forecast-2026-11-26/README.md)

Recovery is complete when the original HIL files and all source/member hashes were retained, the marked NAS committed the immutable version, all files in a fresh workstation restore passed member/type/size/SHA-256 checks, both catalogue checks passed and the verified census and transaction receipts are committed. The local HIL domain supplies the independent copy. Treat this as project-owned, public-provenance, permanently retained, non-served evidence with no automatic garbage collection. Retain the original workstation sources. [Asset lifecycle](../local-assets.md) · [ADR 0051](../decisions/0051-govern-durable-untracked-assets-on-nas.md) · [ADR 0061](../decisions/0061-nas-backup-before-worktree-closeout.md)

## Source ownership

| Archive label | Source |
| --- | --- |
| `fw26-campaign` | Complete quiescent `out/hil-front-forecast-nov26`, including attempt logs, nine published pre-continuation receipts and frozen prefixes, permanent states and pre-advance maps, checkpoints, complete events and actual exits for all thirteen original rows. |
| `fw26-controls` | Exact regular files at the `out/hil-front-forecast-nov26-controls` root. Include all actual invocations, monitor snapshots, historical interim grades and the explicitly selected terminal grade. |
| `fw26-science` | Exact released files in `controls/science` under that wave, including the final scientific report, attachment-order matrix PNG, plotting source and input digest index, forecast mechanics, race margins, pressure and subsequent attachment analyses. The recorded terminal selector gives the actual report and every included filename. |
| `fw26-verification` | Exact root-level files under `out/hil-front-forecast-nov26-verification`, including runtime and release logs, full-suite and independent review receipts, historical control lookup and witness recipes, plus the complete `closure-witness` and `stage-witness-aR7VI7` directories. |

The separate November 12, 13, 18 and 22 external-evidence owners retain the six historical control rows. A recovery host uses their archive-relative group/member paths and the 96 scientific input hashes in the [historical source bindings](../../evidence/hil-front-forecast-2026-11-26/historical-inputs.json). The original workstation lookup is evidence of the executed paths. Rebind those paths in a disposable analysis directory. The four still-running finer-grid cases, other worktrees, operation payloads and restore directories have separate ownership. The verification group selects root files and the two witness directories by name. It excludes `recovery-draft`, package caches and publication scratch.

## Steps

1. Keep the campaign on its original committed producer while it is running or may resume. Once the coordinator and all thirteen workers have closed, obtain an explicit decision for any non-size endpoint or intended retry. Finish the readout and standalone terminal report, stop the scientific writers, and identify a dated terminal grade for all 13 rows. Freeze the four selections with the bounded recipe. It checks the terminal dispositions/current checkpoint and event-prefix bindings, individually issued forecast hashes, figure and science inputs, and the release witnesses before writing the source manifest. [Terminal recipe](../nas-assets/manifests/hil-front-forecast/2026-11-26-pack.py)
2. Commit this plan, final `2026-11-26-sources.json`, the provisional owner, its strict census entry `["provisional",0,0]`, the pack recipe, and the single identity added to the existing bounded Python and transaction entrypoints. Inspect current main first. Marked-share publication and restore receipts, immutable `collections/hil-front-forecast/2026-11-26/`, operation payload and the fresh local destination must be absent before first execution. Inspect an existing receipt on retry and resume at the next unfinished step. Retain all originals.
3. Execute the commands below from repository root with PowerShell 7.3 or later. Local operation directory is `out/nas-save-hil-front-forecast-2026-11-26`. The retained payload contains one gzip tar and one fully hashed member inventory per group. The older November 18 packer hashes every source before and after packing; the November 26 transaction recipe and archive-member verifier perform the same copy-first, fresh-recovery and full-byte checks as the preceding four collections.
4. Set the strict catalogue test’s single new active census row from the verified owner manifest and member receipt. Keep the canonical restore path below. The plan-stage provisional zero count is replaced only after recovery. Run the metadata-focused catalogue test and the Rule 6 full suite once at the stable changed-executable checkpoint. Capture actual exits. Keep later check logs in the NAS operation directory so frozen source selections remain fixed. Commit the small owner, operations, verification, publication and restore receipts and the active catalogue/census. Record the scientific outcomes and NAS locator in progress. Keep all bulk data out of Git.

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$recipe = 'docs/nas-assets/manifests/hil-front-forecast/2026-11-26-pack.py'
foreach ($step in @('pack','check-staged','prepare','publish','restore','verify-restored','register','full-catalogue','catalogue-restored','seal')) {
  python $recipe step $step
}
```

Having applied the provisional registration, run the metadata check with `npx.cmd vitest run runner/test/nas-assets-catalog.test.ts`. Run it again on the actual active census. The full suite and the actual fresh restore establish separate facts.

For later recovery on a host where the canonical destination is absent, use the following commands. Extract fully verified archives into separate empty directories when analysis requires their original members.

```powershell
npm.cmd run assets:restore -- --collection hil-front-forecast@2026-11-26 --to out/restores/hil-front-forecast-2026-11-26
npm.cmd run assets:verify-restored -- --collection hil-front-forecast@2026-11-26 --from out/restores/hil-front-forecast-2026-11-26
python docs/nas-assets/phase10-nov26/archives.py hil-front-forecast@2026-11-26 verify out/restores/hil-front-forecast-2026-11-26
```

## Executed recovery

The provisional protocol was committed as `a5bab25436bcb9115e3127023bd098ba5f42f7d1` before placement. All four source inventories matched before and after packing. Verified terminal material comprises **1,770 regular source files / 1,894,674,993 bytes**. The eight immutable payload files total **195,162,421 bytes**, tree SHA-256 `dfce5e1de298b0d1b5d80e5961116c34537cf8bd941009ef89698a7601bba81d`. [Owner manifest](../nas-assets/manifests/hil-front-forecast/2026-11-26.json) · [Complete member verification](../nas-assets/manifests/hil-front-forecast/2026-11-26-verification.json)

| Archive | Recovered source files | Uncompressed bytes |
| --- | ---: | ---: |
| Campaign | 1,577 | 1,838,696,110 |
| Controls and dated grades | 20 | 1,145,476 |
| Scientific findings, source recipes and figure | 28 | 2,256,472 |
| Release records and original witness runs | 145 | 52,576,935 |

The marked NAS committed `collections/hil-front-forecast/2026-11-26/payload/` at **04:59:37.041 UTC**. Fresh restoration to the absent canonical `out/restores/hil-front-forecast-2026-11-26` finished at **04:59:39.037 UTC**. Its regular-file inventory, every compressed member and both destination-aware catalogue checks passed. All command exits were 0, and the strict catalogue suite passed its nine checks in both provisional and active states. The originals remain on HIL. [Publication receipt](../nas-assets/manifests/hil-front-forecast/2026-11-26-publication-receipt.json) · [Fresh restore receipt](../nas-assets/manifests/hil-front-forecast/2026-11-26-restore-receipt.json) · [Executed commands, timings and hashes](../nas-assets/manifests/hil-front-forecast/2026-11-26-operations.json)

The final exact `npm.cmd test` completed successfully after activation and fresh restore, with 258 passing files, 3,154 passing tests and 23 skips. [Check receipt and tested custody files](../../evidence/hil-front-forecast-2026-11-26/terminal-checks.json)

## Tried and rejected

A location or a hash of a growing output tree cannot substitute for immutable coverage. Defer all durable placement until the genuine terminal results and sources are frozen. Recursive capture of the verification parent would include publication drafts. Indiscriminate reuse of a completed collection's census or an alternative restore suffix failed the strict catalogue check on November 26. Derive the actual totals from this owner's restored manifest and use its registered canonical destination.

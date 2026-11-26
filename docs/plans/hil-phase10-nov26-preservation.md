# Plan — Preserve four Phase 10 HIL collections

**November 26, 2026 · Plan stage · Primary HIL checkout**

## Goal and done criteria

Recover the original campaign inputs behind the Phase 10 review on another machine, including the review outputs needed to reproduce its decisions. Three historical campaigns have quiescent, locally staged archives. The November 22 transfer archive will own the terminal transfer campaign and the November 25–26 research review. Its final source census is due after the transfer and analysis writers finish.

Complete each identity independently. The source/member census, local payload inventory, immutable NAS publication receipt, fresh restore receipt, every restored member’s path/type/size/SHA-256, tested catalogue recovery recipe and the retained original workstation copy must agree. Record the executed commands, exit codes and hashes with each owner manifest. This storage task earns no science gate or Phase 10 closure.

## Collections

Use external evidence, project-owned rights with redistribution allowed, public provenance, serving denied, immutable versions, permanent retention and no automatic garbage collection. Keep the originals on the independent HIL workstation. The second storage domain is the marked project NAS. Same-share snapshots do not count as another domain. See [asset procedure](../local-assets.md), [ADR 0051](../decisions/0051-govern-durable-untracked-assets-on-nas.md) and [ADR 0061](../decisions/0061-nas-backup-before-worktree-closeout.md).

| Collection and exact source selection | Archive groups | Regular source files | Source bytes | Local payload files / bytes |
| --- | --- | ---: | ---: | ---: |
| [hil-growth-dynamics@2026-10-21-v1](../nas-assets/manifests/hil-growth-dynamics/2026-10-21-v1-sources.json) | Oct 21 HIL campaign and controls, Nov 11 analysis and Oct 23 status | 1,025 | 2,399,404,211 | 4 / 264,715,578 |
| [hil-adventures@2026-11-12](../nas-assets/manifests/hil-adventures/2026-11-12-sources.json) | Nov 12 campaign, its controls and verification, and primary analysis | 4,987 | 6,204,195,657 | 4 / 616,142,225 |
| [hil-onset-followup@2026-11-13](../nas-assets/manifests/hil-onset-followup/2026-11-13-sources.json) | Nov 13 campaign, its controls and verification, and primary analysis | 1,877 | 2,391,056,664 | 4 / 240,789,173 |
| [hil-transfer@2026-11-22](../nas-assets/manifests/hil-transfer/2026-11-22-sources.json) | Transfer campaign, support, complete phase review, frozen replay inputs | Due at terminal census | Due at terminal census | 8 expected / due at pack |

The three staged payload counts include a gzip tar and full member inventory per archive group. The selectors bind exact group identities, file counts, bytes, compressed archive hashes and member-index hashes. Source inventories matched before and after packing. The Nov 12/13 archives have already passed individual local member verification. Check all three again before publication, including every Oct 21 member. Keep the existing local packs at `out/nas-save-<asset-id>-<version>/payload/`. The published destination for each is `collections/<asset-id>/<version>/payload/`. No envelope or catalogue entry existed on the marked share or in the project catalogue, respectively, at the initial inspection.

Each collection owns its complete original campaign and attached support within the four selectors. Existing owners continue to supply the November 18 exploration and controls, BLD October 21, October 21 exploration and November 11 warm recovery identified in the transfer selector. In particular, the 92 reused transfer comparator rows have a separate registered owner. Use portable collection, archive, member and digest to join raw evidence across owners.

## Terminal transfer needs

Hold the November 22 pack until the original 180 registered attempts have terminal dispositions and the transfer coordinator and all review writers have closed their outputs. Account for size endpoints, solver failures, early stops and missing coverage explicitly. Resolve failures to the original attempt and its actual captures. Do not run a case again for archive completeness.

Require these outputs under `out/hil-review-nov25` and name their final relative paths and SHA-256 in `docs/nas-assets/manifests/hil-transfer/2026-11-22-terminal-files.json` before packing.

- **Scientific synthesis.** Preserve the current `review.md` updated for the terminal scope, `portfolio-review.md`, `physical-comparison.md`, methods and input bindings for the cold transfer, six-way coarse/fine comparison, staging and front-race comparisons. Include `figure/warm-growth-review.png` and `figure/one-layer-closure.png`, both plotting scripts and both source-provenance JSON records.
- **All 180 transfer dispositions and matched cohorts.** Preserve the terminal dated snapshot, dated readout, matched strata and named unusable or incomplete contrasts, pressure and timestep qualifications with inputs. Bind the exact snapshot SHA to each terminal derivative. Include the registered roster, model and analysis versions, 92 historical comparator bindings, all original row directories and control logs.
- **All 17 preterminal forecasts.** Preserve the initially timestamped selection, all individually issued forecasts and unaltered input or forecast hashes. Score all 17 named rows at size and at 20 seconds after cutoff. Retain unobserved and no-original-opening categories and their denominators. The issued forecast bytes remain distinguishable from later scoring.
- **Closure and elapsed time.** Refresh the closure traces, eligibility, precursors, summary and geometry/event-order readout for the terminal transfer scope. Keep openings present at cutoff separate from openings that formed later. Preserve the original 144-row elapsed score and its inputs. Save a distinct terminal per-row table and aggregate scores at 5, 10 and 20 seconds after cutoff with eligible, no-original and right-censored rows identified separately, plus the terminal size endpoint. The existing `opening-prediction/elapsed/elapsed.py` binds the first 144 rows. Give the terminal calculation its own dated or terminal filenames and retain its actual recipe.
- **Frozen finer-grid evidence.** The four still-running fine cases contribute only their four previously bound event prefixes, exact row specs and validated readout indices in `frozen-fine-inputs`, and 16 separately frozen, previously hash-bound switch labels, solved boundaries and generation data files. The frozen prefix group held 11 files / 64,218,534 bytes at source selection. The 16 switch inputs account for 137,305,424 bytes. The independent replay group binds 20 files / 138,296,581 bytes, including those switch files, a historical Oct 24 cold readout with its recipe and interpretation, and a portable recovery map for 779 source paths. The map records the identities of rotating manifests that were validated earlier but no longer had bytes available. The frozen prefixes are readout snapshots. Final fine-run results and operational restart state belong to the live campaign.

Only `tr22-phase-review` needs its plan-time file list superseded by the terminal list. The selector permits the named scientific subdirectories and listed extensions at the review root. Account explicitly for any new top-level scientific directory before freezing. Exclude bytecode and caches. `tr22-review-inputs` is rooted individually at `out/hil-review-nov25/nas-prep/registration` and selects only the pinned `replay-inputs` directory. The original fine campaign roots, entire `out`, `nas-prep` working directory, `out/nas-save-*`, restore destinations and the subsequent campaign lie outside the source selection. No pack may contain another publication payload. The terminal selector records every eligible regular file and pins the mandatory scientific outputs. Recheck that the named reports, both figures, all 17 frozen identities and their terminal outcomes are actually present before accepting it.

## Bounded publication and recovery

Use the November 18 [packer](../nas-assets/manifests/hil-exploration/2026-11-18-pack.py), [transaction recipe](../nas-assets/manifests/hil-exploration/2026-11-18-preserve.mjs) and [member check](../nas-assets/manifests/hil-exploration/2026-11-18-verify-archives.py) as the precedent. The bounded commands below name only the four registered identities. Commit the plan, its four provisional entries and selectors before implementation. Execute after explicit release and terminal source freeze. Validate the marked share again immediately before placement. Confirm the destination version and its fresh restore path are absent. On an existing envelope or partial operation, inspect the exact saved transaction and recover from its last valid receipt. Never merge into an existing final version.

The recipe must reject a changed staged group, unsupported ID or changed frozen input. For the transfer, inventory the source tree before and after packing and compare. The historical source selections carry the original producer path. Resolve that path on HIL only for initial staging. On another machine, use archive-relative member names and the portable map for inspection or a disposable analysis reconstruction. Copies of older analysis recipes may need their workstation-specific lookups rebound. Keep the original hashed sources intact.

From repository root with PowerShell 7.3 or later, stop on the first failed native command. Run each immutable publish operation once. `freeze-review` materializes the selectors only after the terminal conditions above. `check-staged` checks the named local hashes and archived member paths, types, size and content against the source selection. `verify-restored` writes the member receipt in the collection’s local operation directory.

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$collections = @(
  'hil-growth-dynamics@2026-10-21-v1',
  'hil-adventures@2026-11-12',
  'hil-onset-followup@2026-11-13',
  'hil-transfer@2026-11-22'
)
$archives = 'docs/nas-assets/phase10-nov26/archives.py'
$transaction = 'docs/nas-assets/phase10-nov26/preserve.mjs'

python $archives hil-transfer@2026-11-22 freeze-review
foreach ($identity in $collections) {
  if ($identity -eq 'hil-transfer@2026-11-22') {
    python $archives $identity pack
  } else {
    python $archives $identity check-staged
  }
  node $transaction $identity prepare
  node $transaction $identity publish
  node $transaction $identity restore
  python $archives $identity verify-restored
  node $transaction $identity register
  $restore = 'out/restores/' + $identity.Replace('@','-')
  npm.cmd run assets:verify -- --collection $identity --full
  npm.cmd run assets:verify-restored -- --collection $identity --from $restore
}
```

Attach the owner manifest, publication and restore receipts, classification, complete archive/list verification and exact CLI results to each catalogue record. Keep the workstation domain listed only when its copy has been independently verified. Record a failure in the affected collection without activating it. The proposed bounded executable recipes affect publication and recovery. The implementation owner runs exact `npm test` once at its stable checkpoint under Rule 6. Verify claims of recovered bytes with the actual fresh restore in addition to that suite.

For later recovery, use the four exact destinations derived below in a workspace where they are absent. The generic restore command recovers the payload files from the catalogue-approved immutable collection. The member verifier checks the contents of every compressed archive. Extract verified archives into separate, empty destination directories only if further analysis requires it.

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$collections = @(
  'hil-growth-dynamics@2026-10-21-v1',
  'hil-adventures@2026-11-12',
  'hil-onset-followup@2026-11-13',
  'hil-transfer@2026-11-22'
)
foreach ($identity in $collections) {
  $fresh = 'out/restores/' + $identity.Replace('@','-') + '-fresh'
  if (Test-Path -LiteralPath $fresh) { throw "Existing recovery directory: $fresh" }
  npm.cmd run assets:restore -- --collection $identity --to $fresh
  npm.cmd run assets:verify-restored -- --collection $identity --from $fresh
  python docs/nas-assets/phase10-nov26/archives.py $identity verify $fresh
}
```

## Exclusions and verification limits

Scientific publication, website serving, numerical changes, new experiments, transfer of live fine-run restart authority and deletion or worktree closure are outside this storage plan. Retain project-owned data and permissible provenance only. Preserve terminal failures, source/row exclusions and incomplete physical horizons even when findings are more limited. Include no private paper copies, credentials, machine configuration dumps or unrelated output.

## Tried and rejected

Historical catalogue locators and coarse worktree-level status offered no evidence that the November 12/13 parent event streams had been restored. Their 62 checked event streams had no byte-identical match in the six relevant registered archives. Preserve the two distinct campaign owners. Packing the entire review or parent output directory would include the archive operation itself and risk mixing active producers with fixed science inputs. Use explicit source roots and member digests. A rolling generation can disappear while its old digest still exists. Preserve the actual available separately bound event bytes and mark unavailable historical manifest bytes in the replay map.

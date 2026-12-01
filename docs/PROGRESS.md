# Progress — The Virtual Cloud Chamber

This is the compact **current-state index**. Read it completely, then the affected active plan including **Tried and rejected**. The charter defines intended behavior; this index records state. The handoff mechanism is retired. [HANDOFF.md](HANDOFF.md) remains a tombstone.
- **Last updated:** 2026-12-01 by Claude
- **Storage/closeout policy:** [ADR 0061](decisions/0061-nas-backup-before-worktree-closeout.md) requires verified NAS recovery before output-owning worktree closure; new bulk run payloads stay out of Git. [HIL catch-up](plans/nas-worktree-closeout.md) published and freshly restored `hil-completed-runs@2026-10-09`: six archive/inventory payload files, 135501385 bytes, covering all 3745 HIL member files / 1587912611 bytes. Primary workstation copies remain; historical Git archives and active HIL execution are unchanged. The [verification record](nas-assets/manifests/hil-completed-runs/2026-10-09-verification.json) and catalogue supply exact recovery commands. Reuse verified immutable coverage rather than repeat a backup for identical bytes.
- **Execution policy:** HIL completed the [180 transfer cases](plans/hil-transfer-nov22.md) and the [13 prospective attachment/pressure cases](plans/hil-front-forecast-nov26.md) with all size targets and zero worker or coordinator errors. Both have [verified bulk recovery](plans/hil-front-forecast-nov26-preservation.md). One fine row was still running on its separate producer `aa20f96` on November 29 at 21:20 Pacific; the other three have exit records, unread (process list and directory metadata only). The primary main producer is released. [Portfolio review](plans/phase10-review-nov26.md) · [Earlier four collections](plans/hil-phase10-nov26-preservation.md).
  The [approved portfolio](plans/post-phase10-adaptive-discovery.md#exploration-portfolio-for-hil-and-bld) covers cavities, cold core/tip structure, seed memory, pressure/transport and environment history.
  Each host owns its named implementation and queue; numerical contracts remain shared. The new plan supersedes older allocations. Shared main publication includes `5c97292`; BLD's `b333782` is preserved by pushed tag `run/bld-first-batch-2026-10-08` and its
  [evidence/NAS records are imported](../evidence/hil-bld-pickup-2026-10-08/README.md), with HIL verification complete.
  HIL has 56 + 16 checked endpoints and BLD has 42. The [joint 114-case review](../evidence/hil-bld-joint-review-2026-10-08/README.md) identifies warm growth memory, prism-sensitive cold structure and age-sensitive seed response. These are internal model-development leads; the maker selected warm representation qualification.
  The [saved-data follow-up](../evidence/hil-bld-joint-review-2026-10-08/followup/README.md) locates pressure occupancy differences, separates inherited axial span from new growth, and shows the cold exception depends on observation stage. Exact `npm.cmd test` at `b465e1f` passed 235 files / 3045 tests, 23 skipped; [receipt and bounded review](../evidence/hil-bld-joint-review-2026-10-08/followup/verification.json) retain limits. The [warm refinement plan](plans/hil-warm-refinement.md) is now authorized.
  [HIL retirement](../evidence/hil-bld-joint-review-2026-10-08/retirement.json) is complete: only primary `main` remains. All 5828 output files / 2638078397 bytes are retained in primary `out/hil-retired-2026-10-08/`; compressed HIL evidence is tracked and pinned. Exact `npm.cmd test` at `862ff1f` passed 235 files / 3045 tests, 23 skipped ([receipt](../evidence/hil-bld-joint-review-2026-10-08/verification.json)).
- **New-host follow-up:** [complete](plans/new-host-acceptance-and-capacity-2026-10-07.md),
  locally integrated through `cf1386e`. Glass/camera browser and direct visual acceptance pass;
  the six comparison inputs and both small independent C-drive backups are restored and verified.
  The scoped core continuation matches uninterrupted bytes. Durable results and full-check receipts
  live in `evidence/new-host-readiness-2026-10-07/`. The single task checkout/ref are reconciled
  and removed at readiness closeout. Publication was deferred then and is included in the approved main update.
  The short-row ladder recommends 16 workers for its ordinary N64 workload (capacity receipt
  SHA-256 `eb79aa6ddcaddaf79c2ec45aa919e0a6e7363674bfe0dcfcb83dcb0b33b4936b`);
  this batch separately qualifies its registered experimental prefixes. Larger/mature configurations
  remain unqualified. Discovery-runner restart is verified; the completed second HIL batch independently qualified 1/4/8/16 and used sixteen workers.
- **Verification scope:** maker clarification is recorded through local `91c0684`: website/education
  presentation uses focused product/content checks; executable science and evidence retain rigorous
  requirements. The active glass/camera plan's inherited full-suite criterion is removed; historical
  test records remain. Its task worktree/ref are reconciled and removed; publication was deferred at that milestone.
- **Agent-rules cleanup:** [complete](plans/repository-housekeeping-2026-10-07.md#agent-rules-follow-up--2026-10-07),
  integrated into local main through `23de3a8`; its task worktree/ref are removed without force.
  Repeated detail now links to its authority while explicit learned warnings, required reading and
  existing enforcement remain. This integrated work is included in the approved main publication.
  Bounded text review has no unresolved finding (primary `out/agent-rules-cleanup-2026-10-07/review.json`).
- **Repository housekeeping:** [complete](plans/repository-housekeeping-2026-10-07.md), integrated
  into local `main` through `6f4e050`; its reconciled task worktree and branch are removed.
  This integrated work is included in the approved main publication. At housekeeping closeout, only the primary worktree remained.

## Historical records

Completed chronology and failed attempts are retained, not live instructions:

- [History through 2026-08-02](progress-history-through-2026-08-02.md): byte-frozen original archive.
- [Phase 6/8/9 history](progress-history-phases-6-8-9.md): preserved earlier phase-state record.
- [History through 2026-10-07](progress-history-through-2026-10-07.md): exact pre-housekeeping
  progress body, 156,106 bytes, SHA-256
  `9ae658394425a8e04caeb8509b01319f8400d10dde79a76c72fa05088b134340`.
  Removed worktree paths, old server/process claims and superseded launch instructions there are
  historical provenance. Open history only when a current record points to it or provenance is needed.

## Current state

**The 192-case queue is terminal: 189 endpoints and 3 solver errors. Analysis and NAS recovery are complete; all 180 follow-up rows have since reached the size target. One fine row was still running on November 29.** The [readout](../evidence/hil-exploration-2026-11-18/analysis-nov22.json) covers 216 rows and 7,039 decoded states. Wider-seed width 3 has no surviving original openings in 12 cases (six never opened through switch, four had already resealed, two lost originals later), while width 4 preserves them in 8 longer-preparation cases, also at complete-cohort common ages. The subsequent [72-pair timestep qualification](plans/phase10-review-nov26.md) preserves endpoint classes and depths. [Diagnosis](../evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json) reproduces all three failed relaxations; no numerical fix or unchanged retry. [NAS recovery](plans/hil-exploration-nov18-preservation.md) verified all 30,864 archived members / 40,981,993,170 source bytes in `hil-exploration@2026-11-18`; all local originals remain. The primary checkout is
`C:/Users/biao3/Documents/GitHub/snowflake`; persistent `VCC_NAS_ROOT=Z:/` passes `detectNasMount()` at `z:/` in the [prelaunch receipt](../evidence/hil-domain-seed-2026-10-19/prelaunch.json). The October 18 credential failure is historical; no mapping or credential changes were made here.
The current host is Intel Core Ultra 9 285K (24 cores / 24 logical processors), 64 GB RAM and RTX 5080. The former Ryzen/RTX 3080 host's measurements do not establish this host's scientific worker budget. The [current measurement](plans/new-host-acceptance-and-capacity-2026-10-07.md#measured-host-budget--2026-10-07)
recommends 16 workers for its ordinary N64 three-cycle workload; the first batch has its own experimental
prefix qualification above. Larger domains/mature geometry remain outside both measured scopes.

The [completed readiness record](plans/local-consolidation-2026-10-01.md#new-windows-computer-readiness--2026-10-07)
and primary `out/host-readiness-2026-10-07/` receipts record Node v24.13.1, npm 11.8.0, Python
3.13.15/PyMuPDF, FFmpeg/FFprobe and Playwright Chromium; locked dependencies, Developer Mode,
long paths and the actual relative `CLAUDE.md` → `AGENTS.md` symlink are verified. Keep AGENTS canonical.
Both October NAS snapshots passed full verification; a fresh bounded science restore passed.
These are operational recovery checks, not new scientific results or source-prune authorization.

**The merged product catalog is complete.** The [named catalog](plans/named-crystal-animation-catalog.md)
contains 99 accepted animations / zero remaining. The completed [local gallery](plans/named-crystal-local-gallery.md),
[volume presentation](plans/named-crystal-volume-gallery.md),
[stability correction](plans/named-crystal-volume-stability-correction.md),
[animation selection queue](plans/gutcheck-animation-selection-queue.md) and
[dendrite studies](plans/dendrite-visual-studies.md) are downstream presentation work, without
quantitative-validation credit. The gallery reports 151 registered / 151 available inputs in
primary `out/host-readiness-2026-10-07/live-gallery-complete.json`.

The original Run B replay was recovered byte-for-byte from the existing deployed asset:
7,695,060 bytes, SHA-256 `475c1f7c227c45b005bfdb8691b1250599b405fa59902462110312a4f26ceb7d`.
Its exact destination, strict decode, occupancy identity and browser result are in primary
`out/host-readiness-2026-10-07/run-b-restore.json` and `run-b-browser-smoke.json`.
The other 150 registered inputs came from the render-closeout owner manifest. This restores compact
product inputs, not full scientific mesh trees, the complete glass/comparison bundle or a new NAS publication.
The tracked `npm run gallery:restore` now recovers those exact inputs and Run B into the chosen
checkout; `-- --check` verifies them without copying. See [local assets](local-assets.md).

**Local consolidation is complete.** The former Windows host integrated and pushed `f54cb7c` to
main, removed reconciled extra worktrees/branches, and retained its original output trees under
its `G:/Code Files/snowflake/out/`. This new computer holds the selected restorations above;
original-output custody is not inferred from a fresh checkout. The other computer's film branch
remains untouched. Housekeeping fast-forwarded local primary main and removed its reconciled task
worktree/ref without force. See [consolidation](plans/local-consolidation-2026-10-01.md) and primary
`out/housekeeping-2026-10-07/worktree-closeout.json` for the source/check/disposition record.

**Science is proceeding with bounded exploration.** The cavity/grid and early/late history
wave is complete in the [adaptive discovery plan](plans/post-phase10-adaptive-discovery.md).
Its closing findings, raw inventory and verification are recorded in
[the completed wave bundle](../evidence/post-phase10-wave-2026-10-01/README.md); exact retained
outputs are in `post-phase10-science-output@2026-10-01`. The first HIL replacement batch has finished as recorded above.
The maker resumed science planning after consolidation, with education handled separately. The
[approved portfolio](plans/post-phase10-adaptive-discovery.md#exploration-portfolio-for-hil-and-bld)
covers several independent exploration tracks. The earlier cavity grid/seed comparison becomes
one block within that program. Resource/restart qualification belongs to launch preparation;
reviewing existing results and designing other tracks can proceed now.

- **Phase 6 is COMPLETE (2026-08-20).** The accepted negative finding remains measured-only:
  no quantitative-validation label was earned. `gate6` exit 0 at `44488ab` re-derived the amended
  closure obligations; the numerical ladder is NO-PASS (criterion). The
  [science-first completion plan](plans/phase-6-science-first-completion.md),
  `research/phase6-conclusion.md` and pinned gate evidence own the details.
  The three-arm counts are measured-only ([pinned narrative](../evidence/phase6-three-arm-report/report.md)).
  They are not the registered conservative-intersection verdict: **not computed by decision 0045**.
  R15 and the full registered production campaign remain closed by that decision.
- **Phase 8 is COMPLETE (Phase 8A 2026-08-10; Phase 8B 2026-08-12).** The
  [8A plan](plans/phase-8-what-is-real.md) and [8B plan](plans/phase-8-measurement-corpus.md) are closed.
  Phase 8B writes separate artifacts; preserve `evidence/phase8-target-book/` byte-for-byte and
  rejected plot-adjudication history. Decision [0048](decisions/0048-focus-phase8b-on-phase9-ready-benchmarks.md)
  retains the successor corpus as model-development evidence, without held-out validation credit.
  [8A freeze](../evidence/phase8-target-book/freeze.json): 18 entries / 59,019 bytes, SHA-256
  `47a75f3fcc499d74d36cd08eeaed7f4e839bf991deb179fa19ce809d57e171ec`.
  [8B report](../evidence/phase8b-benchmark-final-v1/report.json): 51 development records
  (18 P0 / 28 P1 / 5 P2), 252,134 native history rows, 431 plot points, zero held-out records.
- **Phase 9 is COMPLETE (development-only, 2026-08-13).** The
  [Phase 9 execution plan](plans/phase-9-execution.md) is complete under decision
  [0050](decisions/0050-adopt-phase9-modular-physics-experiments.md). The all-no-pass branch closed:
  zero items promoted; all Phase 8B records remain development evidence. Historical ordering and
  mapping limitations remain in the completed plan. Phase 9 cannot grant a quantitative-validation label.
  The [earlier draft](plans/phase-9-modular-physics-arms.md) is superseded design history;
  8B's report records its producer-time source identity. Use the completed execution plan.
- **Phase 10 is ACTIVE (continuing exploration, 2026-10-10).** [ADR 0062](decisions/0062-continue-phase10-exploration.md)
  keeps it open until the maker accepts multiple distinct promising leads; the [adaptive plan](plans/post-phase10-adaptive-discovery.md) governs the portfolio. [ADR 0063](decisions/0063-adopt-phase10-instrument-and-measurement-program.md), accepted 2026-11-29 with charter v1.32, runs the exploration from 2026-11-30 to 2027-01-31 as one bounded [two-month program](plans/phase10-two-month-program-nov30.md) with six dated gates; the completion criterion is unchanged.
  The August verification package is complete-negative: its [execution plan](plans/phase-10-evidence-verification-execution.md)
  records B refusal, C0 criterion NO-PASS, C0V incomplete/non-PASS and zero S6 credit. `gate10` exit 0 at `e2cca93`
  re-derived that package closure. Do not resume retired S6 execution or reuse refused attempts.
  No C1–C5 row, habit row, validation claim or downstream authorization was earned.
- **Phase 7 remains unstarted and independently eligible.** It is on maker hold. A separately
  committed execution plan and isolated worktree are required before its work begins.

## Phase gates

The accepted gate outcomes are carried forward below. Phase 10 distinguishes its current scope from
the completed August package. Reproduction commands are not setup smoke tests; consult each plan.

| Phase | Current gate state | Reproduction/evidence |
|---|---|---|
| 0 | Complete, maker-asserted 2026-07-14 | Charter §2.8 knowledge checks; no automated metric is applicable. |
| 1 | Complete, maker-asserted 2026-07-15 | Informal UX sessions were positive; the four-task protocol was not run. [Plan](plans/phase-1-ux-spike.md). |
| 2a | Complete, maker-asserted 2026-07-15 | Seed 1, `128,128,64` hexPrism plate: symmetry error 0 through 4,800 ticks, AR `0.168831`; checkpoint SHA-256 `f1796b501564937874065d411455a02a7c8dfb673710df01f799500df0d3a389`. Repro: `node runner/src/main.ts grow --preset plate --dims 128,128,64 --ticks 10000 --seed 1 --out out/plate-gate.ckpt --enforce-gate`. |
| 2b | Complete 2026-07-20 | Clean `0dc0f86`, seed 1, `96³` hexPrism, extent 61: −5 °C AR `0.118644` plate; −15 °C AR `12.2000` column; symmetry error 0 and every relaxation converged. Repro: `node runner/src/main.ts gate2b`. |
| 3 | Complete, maker-asserted 2026-07-23 | `gate3` exit 0: depletion-ratio median `0.531454`, 90.2% below 1, radius 38, symmetry error 0. Repro: `node runner/src/main.ts gate3`. |
| 4 | Complete 2026-07-18 | `gate4` at `70a2496`: 24/24 blocking G-G records and 12/12 diagnostic LK records executed; `gatePass=true`, `passBDiagnosticPass=false`. Repro: `node runner/src/main.ts gate4`. |
| 5 | Complete, maker-asserted 2026-07-26 | Clean `c436df5`, observed Windows/Chromium/D3D12: 16/16 gate criteria, 560 bounded segments below 500 ms, zero device losses/errors/full-field display-frame reads, 16/16 negative controls rejected. Repro: `node runner/src/main.ts gate5-lane` and `node runner/src/main.ts gate5`. |
| 6 | **Complete 2026-08-20** | `gate6` exit 0 at `44488ab`: 13/13 criteria re-derive the amended obligations from committed evidence — strata freeze, three measured-only arms (3/90; 54/78·54/90; 5/78·5/90), ladder NO-PASS (criterion), narrative report, closure labels, 0043/0044 deferrals. Negative result accepted as the finding; no label upgraded. Repro: `node runner/src/main.ts gate6`. |
| 7 | Not started; independently eligible | Maker hold; a committed Phase 7 plan and isolated worktree are required. Product, held-out validation and v6 WGSL/preview-GPU parity remain its scope. |
| 8 | **Complete (8A + 8B)** | Immutable 8A book and separate all-development 8B successor remain pinned; no held-out row. [Completed plan](plans/phase-8-measurement-corpus.md). |
| 9 | **Complete (development-only)** | All-no-pass branch closed, zero items promoted. [Completed plan](plans/phase-9-execution.md); no validation credit. |
| 10 | **Active exploration; August verification package complete-negative** | `gate10` exit 0 at `e2cca93`: 7/7 closure checks re-derive the August package's `complete-negative`; terminal B refusal, C0 criterion NO-PASS, C0V incomplete/non-PASS and zero S6 credit. [Completed plan](plans/phase-10-evidence-verification-execution.md). This gate does not close current exploration. The [two-month program](plans/phase10-two-month-program-nov30.md) under ADR 0063 adds six dated decision gates, G1 on 2026-12-04 through G6 on 2027-01-29; none is a validation gate. G1 was reported on 2026-11-29: the M1 kinetic sphere scores 43.61 (all basal) and 29.55 (all prism) on the six registered levitation histories against 87.45272 for the continuum, development evidence only ([results](../evidence/phase10-kinetic-sphere-v1/README.md)). G2's cases K1 to K4 were reported on 2026-11-30 as numerics verification with test hooks: at the six marked resolutions the CPU oracle's vapor flux is +4.3% to +8.2% from its reference and its growth rate -31.6% to -18.2%, so G2 reads stop for repair by the rule registered beforehand; the decision is the maker's ([results](../evidence/phase10-known-answer-v1/README.md)). [Decision 0064](decisions/0064-add-boundary-pixel-balance-surface-policy.md), accepted 2026-11-30 with charter v1.33, adds an opt-in balanced surface policy, `balance-hv-facet-v7`, as the repair. Its 34 known-answer rows meet the record's three acceptance criteria: the oracle has one total, +4.3% to +8.2% from its reference at the six marks, and G2 now reads `domain-change-above-one-point`, which is not a pass ([results](../evidence/phase10-known-answer-balance-v1/README.md)). The maker took that reading on 2026-11-30: nothing stops, WP8 stays closed, and K5 and V5 run under the balance policy with a matched v6 control. Repro: `node runner/src/main.ts gate10`. |

## Verification

Local closeout metadata checks passed: `npx.cmd vitest run runner/test/evidence-integrity.test.ts runner/test/progress-index.test.ts` (**2 files / 18 tests**), `npm.cmd run lint:rule7` and `git -c core.whitespace=cr-at-eol diff --cached --check`.
The [closeout result](../evidence/new-host-readiness-2026-10-07/verification/closeout-checks.json)
binds commands, exits and exact logs; no implementation changes followed the full-check checkpoint.

New-host acceptance/evidence exact `npm.cmd test` at clean `cbe2542`, Node v24.13.1, exited zero:
**226 files / 2,950 tests passed, 23 skipped**, 803.18 seconds.
The tracked [full-check result](../evidence/new-host-readiness-2026-10-07/verification/full-check-result.json)
binds source, command, raw logs and exit; Rule 7 and both typechecks are included. Product acceptance
separately used five focused files / 59 tests, app build and the live browser/visual boundary.

The agent-rules cleanup's `npm.cmd run lint:rule7`, `git diff --check` and bounded text review
passed. Primary `out/agent-rules-cleanup-2026-10-07/document-checks-final.json` records 717 → 415
AGENTS lines, all 18 unchanged rule headings, resolved links/anchors and the actual CLAUDE symlink;
`review.json` records the repaired finding and review limits. This is prose verification, not a new
full-suite or scientific result. Accepted ADRs, charter, evidence and code remain unchanged.

Exact `npm.cmd test` at clean `f528d29`, Node v24.13.1, exited zero: **224 files / 2,945 tests passed,
23 skipped**, in 835.83 seconds. Primary `out/housekeeping-2026-10-07/final-v2-invocation.json`,
`final-v2.log` and `final-v2-result.json` record command, source and exit. Rule 7 and both typechecks
are included. Historical catalog/source/recovery fixtures now reopen their registered bytes;
current-source drift refusal and named corruption controls remain. Scientific pins are unchanged.

`npm.cmd run build --workspace app`, the live gallery smoke and exact Run B browser smoke passed.
All 151 previews decoded, and Run B reached all 961,597 registered events with zero browser errors;
primary housekeeping `app-build`, `gallery-browser`, `run-b-browser` and `task-verification/`
receipts name those checks. `gallery-closeout-parity.json` matches all 151 physical inputs in both
checkouts to their registered hashes. The immutable baseline (77 failed tests), first final run
and rejected attempts remain in the [housekeeping record](plans/repository-housekeeping-2026-10-07.md).

The approved cleanup removed **348 files / 846,636,474 bytes** (`local-prune-result.json`):
rebuildable primary `app/dist/`, downloaded Node ZIP, duplicate Run B download and redundant local
science recovery probe. Canonical gallery inputs, installed tools, primary dependencies and receipts remain.
The compact index and exact archives are checked by `runner/test/progress-index.test.ts`.
Use product-sized checks for isolated presentation work; scientific gates are not setup smoke tests.

The [bounded NAS review](plans/repository-housekeeping-2026-10-07.md#nas-retention-review) bound all
30 declared owner manifests across 35 entries. It retained unclassified and insufficiently preserved
custody, including recorded duplicate candidates. The two former-host backup sets now have verified
current C-drive copies and fresh-process recovery (37 files / 137,211,035 bytes; current task
`nas/independent-backup-recovery.json`, SHA-256
`e6cf3576f71a80407b4f5ed0833bf3b649e8dc751315e82d848af6277b961629`). Other backup gaps and mixed
custody remain retained. Primary `nas-retention-review.json` records the disposition requirements.

## Active plan
- [Phase 10 two-month program](plans/phase10-two-month-program-nov30.md) is the active Phase 10 program under ADR 0063: closed-form checks of the oracle's vapor transport, opt-in faster stepping, an axisymmetric reference solver, and development comparisons of the published kinetics with Phase 8B measurements. Its first deliverable, the G1 kinetic-sphere score, was reported on 2026-11-29 ([results](../evidence/phase10-kinetic-sphere-v1/README.md)), and the known-answer cases K1 to K4 of the 3D oracle on 2026-11-30 ([results](../evidence/phase10-known-answer-v1/README.md)).
- [New-host acceptance and capacity](plans/new-host-acceptance-and-capacity-2026-10-07.md) coordinates
  the completed maker-authorized three work blocks and their preserved protocols/results.
- [Agent-rules follow-up](plans/repository-housekeeping-2026-10-07.md#agent-rules-follow-up--2026-10-07)
  is complete and locally integrated; accepted ADRs, science and evidence remain unchanged.
  Relevant failure/lesson/check references now belong in each existing
  work plan before its risky action; agent discipline is distinguished from automated enforcement.
- [Repository housekeeping](plans/repository-housekeeping-2026-10-07.md) is complete. Its required
  checks, approved cleanup, local fast-forward and non-force worktree/ref closeout are recorded.
- [Phase 10 adaptive exploration](plans/post-phase10-adaptive-discovery.md) now has the completed
  [October21 comparisons](../evidence/hil-results-review-2026-10-21/README.md): warm refinement, cold domain sensitivity, facet attribution and pressure/history. The maker endorsed growth dynamics and morphology selection and selected the [116-row HIL/BLD design](plans/hil-bld-growth-dynamics-oct21.md), with HIL's last locally recorded launch at `2f2d605` and BLD's completed queue at `d7f76cb` with verified NAS preservation. The [visual history](run-history-guide.html) covers 27 study waves through October 10.
  All six old HIL operational failures reached size endpoints through
  [same-source recovery](plans/hil-bld-first-batch.md#recovery-completion-2026-10-08).
  All 72 HIL rows pass existing operational checks; their event geometry was independently reconstructed.
- [Glass/camera follow-up](plans/explore-gutcheck-growth-glass-camera.md) has an implementation candidate
  with completed local browser/visual acceptance: current tracked glass record SHA-256
  `052b4c0f92fc1f8ea9b5c88219322c4fd3ceaba4db79051a93b587d6bd4c51c8`.
  Its restored comparison bundle and accepted views are distinct from the 151-input gallery.
  Publication and hardware/mobile/cross-browser performance remain outside this acceptance.
- [Render worktree closeout](plans/render-worktrees-nas-closeout.md) has merged publication and completed
  worktree/branch consolidation. Full cross-machine restoration of the roughly 215 GB collection pair
  and any pruning of retained original output remain separate pending decisions.
- [NAS governance](plans/nas-asset-governance.md) is implemented; retained source/custody disposal remains
  collection-specific. [Local assets](local-assets.md) explains reconstruction and Rule 15 retention.
- [Education chapter-1 production](plans/explore-education-ch1-video.md) retains its unfinished production
  and interpretation-review decisions. The other computer's film branch is outside this housekeeping task.

The [compact Run B volume plan](plans/explore-gutcheck-growth-volume.md) is implemented locally; full comparison-bundle NAS publication remains deferred. Recovering the deployed replay does not publish that bundle. Completed catalog/gallery/phase plans are references, not active launch instructions.

## Next step

**November 29** [Decision 0063](decisions/0063-adopt-phase10-instrument-and-measurement-program.md) is accepted and the [two-month program](plans/phase10-two-month-program-nov30.md) is the active Phase 10 program: continue it at its next unchecked step. G1 is reported ([results page](../evidence/phase10-kinetic-sphere-v1/README.md)): with nothing fitted the M1 kinetic sphere scores 43.61 (all basal) and 29.55 (all prism) on the six registered levitation histories, against 87.45272 for the continuum; forecast marks F1 hit, F2 hit, F3 miss, F4 hit. One constant `alphaHK` near 0.008 fits all sixteen histories far better than any published set, and a plain multiplier does about as well, so the histories do not separate slow kinetics from a constant bias. The measuring group's own fits use the shape of each growth curve, not its rate, and agree with these only at 28.6%: at 17% and below the histories do not test attachment kinetics on a sphere, and the public conditions are not one consistent set ([source check](../research/phase10-wp2-source-currency.md)). Exact `npm.cmd test` at clean `eda4a5c` passed 260 files / 3176 tests, 23 skipped ([receipt](../evidence/phase10-kinetic-sphere-v1/verification.json)). WP1's known-answer cases K1 to K4 are run, reviewed and reported ([results page](../evidence/phase10-known-answer-v1/README.md); numerics verification with test hooks, no validation credit): at the six marked resolutions the oracle's vapor flux is +4.3% to +8.2% from its reference and its growth rate -31.6% to -18.2%. Over the 34 rows the oracle credits a crystal with 0.60 to 0.79 of the vapor its field removes, and at fast kinetics that growth error does not shrink with size, so G2 reads stop for repair by the rule registered beforehand. The maker decides at the gate; a change to the fill rule or the boundary law needs its own decision record and protocol first. Exact `npm.cmd test` at clean `570526e` passed 261 files / 3211 tests, 23 skipped, with the R26 and runner-route tests unmodified ([receipt](../evidence/phase10-known-answer-v1/verification.json)). Next unchecked steps, in order: (1) WP4's transport cases: the [V1–V3 protocol](plans/phase10-two-month-program-nov30.md#wp4-v1v3-protocol-registered-2026-11-30-before-any-solver-code) is registered (2026-11-30, before any solver code; roster, references, far fields, marks, checks, controls, F27–F29; the disc values are transcribed from [arXiv 1801.08202](../research/1801.08202v1.md)). On 2026-12-01 `solver-axi/` (source imports only `core`) and its harness `verification/axisymmetric/` were committed at `e0af620`. Before that, and before any evidence run, item 3's registered residual test, which float64 cannot meet on 11 of the 46 rows, was amended to the residual of the diagonally scaled system at the same 1e-12, and each solve now reports a one-norm bound on its uptake's error (plan, Plan changes; [`item3-amendment/`](../evidence/phase10-axisymmetric-v1/item3-amendment/)). The V1–V3 table is committed ([results](../evidence/phase10-axisymmetric-v1/README.md)). V1 is unmet: the growing sphere at 16 cells per radius reaches 1.5 times its radius +2.50% and +3.27% late against the 2% mark, a first-order lag the design probe expected. So G4's V1–V3 reading is unmet and F8 misses. V2 and V3 are met, every check passes on all 46 rows, and F27 to F29 hit. By the registered 32-cell reading (+1.22% and +1.58%) V1b may proceed at 32 cells per radius. One non-author review on Claude Sonnet 5.5 found no blocker, and exact `npm.cmd test` at `b473de1` passed 274 files / 3375 tests, 23 skipped ([receipt](../evidence/phase10-axisymmetric-v1/verification.json)). The [V1b protocol](plans/phase10-two-month-program-nov30.md#wp4-v1b-protocol-registered-2026-12-01-before-any-v1b-code) is registered (2026-12-01, before any V1b code; probe and challenge in [`evidence/phase10-axisymmetric-v1b/`](../evidence/phase10-axisymmetric-v1b/)): the 5.6 µm sphere with M1's basal or prism law on every crystal face, each boundary cell's surface value solved locally, Newton on the field with an outer test of 1e-11 on the nonlinear residual, marks of 2% at 32 cells, F34–F36 on six held-out rows. V1b is met ([results](../evidence/phase10-axisymmetric-v1b/README.md); code `6c2ad4f`, evidence `df4b3df`): at 32 cells the static spheres read -0.0423% (basal) and -0.0519% (prism) and the growing spheres +1.2549% and +0.9273%; every check passes on all twenty rows, both control rows fail, the 46 V1–V3 rows reproduce bit for bit, and F34–F36 hit. One non-author review found no blocker, and exact `npm.cmd test` at `df4b3df` passed 275 files / 3407 tests, 23 skipped ([receipt](../evidence/phase10-axisymmetric-v1b/verification.json)). The [V4 protocol](plans/phase10-two-month-program-nov30.md#wp4-v4-protocol-registered-2026-12-01-before-any-v4-code) is registered (2026-12-01, before any V4 code), with its scratch probe, extension, brief, code map and challenges in [`evidence/phase10-axisymmetric-v4/`](../evidence/phase10-axisymmetric-v4/), and F39–F45 with F9's marking rule. The probe expects V4 not to converge: at 8 s hollow depth differs by 19.5% between the two finest grids (the finest row with frozen-field batching) and the growth in length by 12.1%, while radius converges. A challenger's fixed-shape refinement ties this to the rim top's corner cell sampling a field that still changes with the grid, the design note's first failure mode; that is an association, not a demonstrated mechanism. If the registered rows confirm it, January narrows as WP4's list states, and F9 misses. Next for V4: build it in the protocol's item 10 order (`terrace.ts`, the closure, end time and readout with their tests; check 11; the thirteen rows on a clean tree at one named commit; the table; the results page; one non-author review; exact `npm.cmd test`), table by Dec 18. Trap: the shared tree carries WP3's work, so V4's rows and suite run at one named clean commit or in a recorded detached worktree. The [V5 protocol](plans/phase10-two-month-program-nov30.md#wp4-v5-protocol-registered-2026-12-01-before-any-v5-code) is registered (2026-12-01, before any V5 code), with its probe, audit and challenges in [`evidence/phase10-axisymmetric-v5/`](../evidence/phase10-axisymmetric-v5/) and F46–F50. Its mark reads solver-axi's `uniform-facet` arm at 0.04375 µm against the 3D oracle at -8 C (`sigma_inf` 0.01, 1000 to 4000 sites) under `balance-hv-facet-v7`; the probe reads the two marked rows at 1.024 and 1.015, inside 10%, so V5 is expected met. A challenger showed that the oracle's v7 classes (rough pixels at `alphaHK` 1, `[10]` pixels at 0) match no solver-axi arm, so V5 compares two kinetic rules as well as two grids; the agent reads a met as the matched cross-check for this case only, which the maker may overrule. Next for V5: build it after V4's code and row records are committed, in its item 9 order. Trap: the design note now lists one-cell-wide features without surface energy as a V4 failure mode. G4 is 2026-12-24 and also reads V4 and V5. On 2026-12-01 the maker kept both calls V1b depends on, the 32-cell reading and the item 3 amendment, so V1b is not held (plan, Open questions). The design probe expects V1 growing to miss 2% at 16 cells; the protocol then reads the 32-cell rows before V1b (plan, Plan changes). The [design note](plans/phase10-two-month-program-nov30.md#wp4-design-note-2026-11-29-session-1) is written from arXiv 0807.2616 and 1509.08543; the 2013 paper (DOI 10.1155/2013/174806) was read on 2026-12-01 from the Internet Archive's capture of the publisher's file, which sits behind a human check ([record](../research/libbrecht-2013-174806.md)), and the note gained its findings: no grid-convergence test in any of the three papers, and one-cell-wide features as a V4 failure mode. Decided after WP1b: [decision 0064](decisions/0064-add-boundary-pixel-balance-surface-policy.md) (charter v1.33) is implemented as an opt-in fifth surface policy, `balance-hv-facet-v7`, in which each boundary pixel keeps the smoother's value less a kinetic sink over its facet area. Under the [WP1b protocol](plans/phase10-two-month-program-nov30.md#wp1b-protocol-registered-2026-11-30-after-acceptance-and-before-any-solver-code-or-run-under-the-policy) its 34 known-answer rows meet the record's criteria (a) to (c) and F18 to F25 hit ([results](../evidence/phase10-known-answer-balance-v1/README.md)); a two-part non-author review found no blocker, and exact `npm.cmd test` at `c3f2512` passed 267 files / 3319 tests, 23 skipped ([receipt](../evidence/phase10-known-answer-balance-v1/verification.json)). On 2026-11-30 the maker took the agent's recommendations (plan, Plan changes): G2 does not pass, nothing stops and WP8 stays closed; K5 and V5 run under the balance policy, each growth roster with a matched v6 control; the restart proof covers the 60.6-minute static row; no warm-lead roster before the WP3 record; completed v4–v6 evidence gets no note, and a new page quoting a v4–v6 growth number states the bias (plan, operating rule 8). Trap: `core/src/libbrecht.ts` must stay byte-identical, because the frozen Phase 9 M-F/M-K2 protocol pins its live bytes and an existing test rehashes them; the policy name lives in `core/src/surface-policy.ts`; (2) WP2 is complete: its figure was added on 2026-11-30, and on 2026-12-01 the prism formula in [the Westbrook record](../research/westbrook-2008.md) was checked against the journal article (Internet Archive capture of the full-text page and the publisher's equation images; the formulas match the arXiv version, and Crossref lists no correction); (3) WP3's further record, [decision 0065](decisions/0065-add-event-stepping-accelerated-relaxation-and-rough-site-completion.md), was accepted as written on 2026-12-01 (charter v1.34): opt-in event stepping and accelerated relaxation under v6 and the balance policy, and a completion of the boundary solve at the rough-site zero crossing under v6 only. The [WP3 protocol](plans/phase10-two-month-program-nov30.md#wp3-protocol-registered-2026-12-01-before-any-wp3-code) is registered (2026-12-01, before any WP3 code; its maps, challenges and the numerics challenge's scratch probe are in [`evidence/phase10-oracle-modes-v1/challenge/`](../evidence/phase10-oracle-modes-v1/challenge/)): Anderson acceleration of the existing sweep at depth 10, test (i) on 64³ at N = 10, test (ii) from the three fw26 pause states, test (iii) from the seed, test (iv) on the three retained failure checkpoints and the 34 v6 known-answer rows, and F37 and F38. Both input collections are restored to `out/restores/` and verified (2026-12-01), and WP3's code is being built in item 10's order (`218f0e0`, `1e8e876` and `a59f362` so far). Next for WP3: when the harness exists, run `inputs` (item 10, step 1) and record its results in the plan before any (ii) or (iii) run. Traps: mutations run on patched copies under `out/`, never on the tracked source; if the default path does not reproduce the fw26 archive bit for bit, WP3 stops for the maker. K5 waits for WP3; (4) a governed correction of `research/pokrifka-2020.md` and `research/harrison-2016.md`, which call the 2020 table corrected conditions, before a later comparison leans on the stated supersaturations. Known traps: the [design probe](../evidence/phase10-closure-design-probe-v1/README.md) behind decision 0064 is a copy of the oracle's stencil, not the oracle, so its numbers are probe values that give the forecasts a basis and are never cited as oracle results; `assets:restore` refuses the provisional `phase8b-derived` collection, so the levitation rows come from `research-private-freeze@2026-08-11` and are regenerated in memory by the scorer; the three papers downloaded on 2026-11-29, arXiv 1801.08202v1 (2026-11-30) the 2013 paper (`research/libbrecht-2013-174806.pdf`, 2026-12-01) the three Westbrook journal-check files (`research/westbrook-2008-jas/`, 2026-12-01) the monograph arXiv 1910.06389v2 (`research/1910.06389v2.pdf`, 2026-12-01; its bundle index records the same sha256, so a NAS copy may already exist and is checked first) and the V5 probe runs' event and snapshot files (`out/phase10-axisymmetric-v5/probe-runs/`, 22 files, digests in the committed extract) exist only in this worktree's ignored `research/` folder and must be published to the NAS before the worktree is closed; a solver built with a test hook refuses every resume export, so known-answer rows run only through `verification/known-answer/main.ts`, which saves and restores its own field. Both HIL batches are terminal, 180/180 transfer and 13/13 prospective size endpoints. The [phase review](plans/phase10-review-nov26.md) and [terminal forecast results](plans/hil-front-forecast-nov26.md#terminal-scientific-readout) distinguish exact next attachment (9/9) from later survival (6/9). The 4.46875 s pair is not launched, for the reason recorded under the program plan's [Tried and rejected](plans/phase10-two-month-program-nov30.md#tried-and-rejected). The last fine row on its original producer `aa20f96` ended on 2026-11-30: its exit record was written at 15:57, read from file timestamps and not opened. Its four fine endpoints go into the central-filling plan and its output through the ADR 0061 preservation steps (WP0); that checkout belongs to the central-filling plan's executor, so this program waits for it, or for the maker to hand the closeout over. The [previous four collections](plans/hil-phase10-nov26-preservation.md) have verified NAS restores. Inspect the [new campaign recovery record](plans/hil-front-forecast-nov26-preservation.md) for the thirteen finished rows. Do not resume either completed batch.

**BLD recovery and saved-data analysis are complete on HIL:** the [October24 interpretation](plans/hil-bld-growth-dynamics-oct21.md#hil-verification-and-interpretation--october24) records all 2308 restored files matching, 91 checked size endpoints/92 rows, and the preserved double-pressure numerical failure. Main through `0e31be3` contains BLD's source and NAS bindings. Warm early preparation and the width3/width4 split strengthen the history lead; facet occupancy remains timestep-sensitive, and the cold tip9 plateau comparison is unavailable because some target-stopped rows never exited it. The [switch-state follow-up](../evidence/warm-switch-analysis-2026-11-11/README.md) now identifies central filling before cutoff and recovers full switch states through verified short replays. No reserve is selected or launched. BLD's [local Git closeout is complete](plans/hil-bld-growth-dynamics-oct21.md#bld-local-git-closeout--october24): its merged task branch/worktree were removed, and its only local checkout is primary main. All originals remain at BLD primary out/bld-retired-2026-10-24/out with verified NAS recovery; retain those copies. The prior full check retains two Windows symlink-setup failures; this analysis makes no full-suite-green claim.

**HIL is complete: 24 checked size endpoints, no failed or queued rows.** The [November 11 verification](plans/hil-bld-growth-dynamics-oct21.md#hil-completion--verified-november-11) rechecked all 24 endpoints with no errors. The final worker finished November 9 at 22:56 Pacific and the coordinator/wrapper exited zero. H1 is 12/12, C1 8/8 and W4 4/4 complete. The [completed matched analysis](../evidence/hil-results-review-2026-11-11/README.md) strengthens warm preparation-history and stage-specific cold core/tip leads; longer histories retain an axial head start without consistently faster later growth. The [completed switch-state follow-up](../evidence/warm-switch-analysis-2026-11-11/README.md) finds that width 4 fills 14 central sites that width 3 leaves open; 589 replayed updates recover 12 full states. The maker now authorizes the separately registered40-row HIL-only central-filling wave above, testing the2.3-2.5s sequence with permanent observation capture. Recovered states and detailed follow-up use NAS collection `warm-switch-recovery@2026-11-11`; the separate long HIL campaign still needs preservation. Publish/freshly restore HIL output and detailed analysis on NAS before closing its execution worktree. Do not resume the completed campaign. The original source/runtime and all recovery attempts remain retained. All 22 conditional reserves remain unselected. BLD's 92-row queue ended with 91 endpoints and one preserved failure; its output handoff is verified. Phase 10 remains open under ADR 0062.

- **Warm history:** the [six-row comparison](plans/hil-warm-refinement.md#completed-representation-readout--2026-10-21) gives early-only open-envelope depths 3.5/4.025/4.025 um at common largest center span 9.8 um, versus zero in all broad controls. Common-age and post-switch observations support continued growth in the coarse and both fine seed representations. This is a model history lead, not continuum convergence or a physical width law.
- **Cold domain:** the [eight-row comparison](plans/hil-domain-seed-oct19.md#completed-cold-domain-comparison--2026-10-21) preserves prism-enabled gap 2 versus control gaps 0–1 at registered tip 8/9 plateau samples in N64/N96. Ring counts and late common-age geometry differ; same spacing with a larger domain does not establish grid or domain independence.
- **Facet attribution:** the [sixteen-row comparison](plans/hil-facet-pressure-oct19.md#completed-matched-readouts--2026-10-21) gives basal/prism/both minus neither axial additions +6/-2/+4 layers at -6.5 C and +2/-4/-2 at -9.5 C, at shared age 16.499190872203283 s and both CFL settings. Late -9.5 C basal-minus-neither occupancy reverses sign under timestep halving; axial agreement does not qualify occupancy.
- **Pressure/history:** the same plan's twelve histories use joint post-event 7.547248938077988 s. Later-half early-minus-late axial growth remains .70 um at three pressures and both CFLs, but quarter 3 ties and quarter 4 supplies the advantage. All twelve source prefixes match; continued-source full windows at half/normal pressure are unavailable. See the linked report for brackets and fresh-seed static limits.

Retain the completed execution checkout `C:/Users/biao3/.codex/worktrees/hil-growth-dynamics-oct21/snowflake`. Check for existing workers before invoking `powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/start-hil-growth-dynamics-oct21.ps1 -Mode resume -Workers 20`. Preserve that checkout/runtime for exact resume; primary main records status separately. Logs are in `out/hil-growth-dynamics-oct21-controls/` and each row’s `attempts/`; the [launch receipt](../evidence/hil-growth-dynamics-2026-10-21/launch.json) binds commands, processes and checkpoints. [Verification](../evidence/hil-growth-dynamics-2026-10-21/verification.json): exact `npm.cmd test` passed 244 files / 3088 tests, 23 skipped; retained warm/cold/history reconstruction covers three endpoints/2269 updates. W4/C1/H1 matched comparisons are now recorded in the November 11 analysis bundle; its offline recipes extend the launch-time individual reconstruction. No reserve is queued, no capacity ladder was repeated, and production has no wall deadline. Fine predecessor rows took roughly 6–10 active days each; smaller timesteps/new contention may take longer.

**NAS preservation is verified.** The [October21 task](plans/hil-results-preservation-oct21.md) published external-evidence collection `hil-exploration-results@2026-10-21` for all seven output owners and supporting/detailed analysis bytes: 10,291 source files / 6,630,541,146 original bytes in 18 payload files / 739,465,345 bytes. The [receipt](nas-assets/manifests/hil-exploration-results/2026-10-21-verification.json) binds publication, fresh restore, every archive member and full catalogue hashes; the task plan gives exact restore commands. All output has been retained under primary `out/hil-retired-2026-10-21/<label>/out/` with exact before/after hashes; [local closeout](../evidence/hil-results-review-2026-10-21/closeout.json) retired all eight merged Git worktrees and local task branches; only primary/main remained at that closeout; the new HIL execution worktree is now active. The unmerged remote film branch is retained. Six dependency-only directory shells and five stale app attachments remain (tool limitations recorded in the plan). No useful output was pruned. Exact `npm.cmd test` completed with 240 passing/2 failing files (3071 passed, 3 failed, 23 skipped): the new collection census and omitted pause/resume reference are corrected; all 27 focused metadata checks and final Rule7 pass. No full-suite-green claim.

Existing representative [pause/resume before launch](../evidence/discovery-resume-2026-10-07/verification.json) remains verified; reuse its unchanged contract rather than repeat the probe.

The older [192-case wave](plans/hil-two-day-exploration-oct12.md) retains 191 checked endpoints and its one unresolved cooling solver failure. The [single requested retry](../evidence/hil-reboot-recovery-2026-10-15/retry-outcome.json) reproduced boundary nonconvergence at cell 145376 (sigma_b 1e-323 versus zero), update 414/extent 21. Preserve both attempts; diagnose separately before any numerical correction/newly identified rerun. Do not relax convergence or retry unchanged. The [102-case queue](plans/hil-large-batch-oct11.md), [ten-row exploration](plans/hil-exploration-oct10.md) and [eight-row supplement](plans/hil-supplement.md) are complete and must not be relaunched.

Earlier HIL originals remain in primary `out/hil-retired-2026-10-08/`; BLD recovery remains catalogue-bound to `bld-first-batch-output@2026-10-08`. Use `npm.cmd run assets:restore -- --collection bld-first-batch-output@2026-10-08 --to out/restores/bld-first-batch-output-next-review`, then its verify-restored command. Preserve producer identities; never resume BLD checkpoints with HIL code. Phase7 stays on hold, S6 stays closed, and education proceeds separately. Large older NAS restoration and unresolved custody/pruning remain separate decisions.

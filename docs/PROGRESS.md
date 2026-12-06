# Progress — The Virtual Cloud Chamber

This is the compact **current-state index**. Read it completely, then the affected active plan including **Tried and rejected**. The charter defines intended behavior; this index records state. The handoff mechanism is retired. [HANDOFF.md](HANDOFF.md) remains a tombstone.
- **Last updated:** 2026-12-06 by Claude
- **Storage/closeout policy:** [ADR 0061](decisions/0061-nas-backup-before-worktree-closeout.md) requires verified NAS recovery before output-owning worktree closure; new bulk run payloads stay out of Git. [HIL catch-up](plans/nas-worktree-closeout.md) published and freshly restored `hil-completed-runs@2026-10-09`: six archive/inventory payload files, 135501385 bytes, covering all 3745 HIL member files / 1587912611 bytes. Primary workstation copies remain; historical Git archives and active HIL execution are unchanged. The [verification record](nas-assets/manifests/hil-completed-runs/2026-10-09-verification.json) and catalogue supply exact recovery commands. Reuse verified immutable coverage rather than repeat a backup for identical bytes.
- **Execution policy:** HIL completed the [180 transfer cases](plans/hil-transfer-nov22.md) and the [13 prospective attachment/pressure cases](plans/hil-front-forecast-nov26.md) with all size targets and zero worker or coordinator errors. Both have [verified bulk recovery](plans/hil-front-forecast-nov26-preservation.md). One fine row was still running on its separate producer `aa20f96` on November 29 at 21:20 Pacific and ended on November 30; WP0 read all four fine rows' endpoints on December 6 (Next step). The primary main producer is released. [Portfolio review](plans/phase10-review-nov26.md) · [Earlier four collections](plans/hil-phase10-nov26-preservation.md).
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
| 10 | **Active exploration; August verification package complete-negative** | `gate10` exit 0 at `e2cca93`: 7/7 closure checks re-derive the August package's `complete-negative`; terminal B refusal, C0 criterion NO-PASS, C0V incomplete/non-PASS and zero S6 credit. [Completed plan](plans/phase-10-evidence-verification-execution.md). This gate does not close current exploration. The [two-month program](plans/phase10-two-month-program-nov30.md) under ADR 0063 adds six dated decision gates, G1 on 2026-12-04 through G6 on 2027-01-29; none is a validation gate. G1 was reported on 2026-11-29: the M1 kinetic sphere scores 43.61 (all basal) and 29.55 (all prism) on the six registered levitation histories against 87.45272 for the continuum, development evidence only ([results](../evidence/phase10-kinetic-sphere-v1/README.md)). G2's cases K1 to K4 were reported on 2026-11-30 as numerics verification with test hooks: at the six marked resolutions the CPU oracle's vapor flux is +4.3% to +8.2% from its reference and its growth rate -31.6% to -18.2%, so G2 reads stop for repair by the rule registered beforehand; the decision is the maker's ([results](../evidence/phase10-known-answer-v1/README.md)). [Decision 0064](decisions/0064-add-boundary-pixel-balance-surface-policy.md), accepted 2026-11-30 with charter v1.33, adds an opt-in balanced surface policy, `balance-hv-facet-v7`, as the repair. Its 34 known-answer rows meet the record's three acceptance criteria: the oracle has one total, +4.3% to +8.2% from its reference at the six marks, and G2 now reads `domain-change-above-one-point`, which is not a pass ([results](../evidence/phase10-known-answer-balance-v1/README.md)). The maker took that reading on 2026-11-30: nothing stops, WP8 stays closed, and K5 and V5 run under the balance policy with a matched v6 control. G3 and G4 were reported early on 2026-12-01: the accelerated oracle is 6.464 times faster in relaxation wall time on three archived rows, which opens nothing ([results](../evidence/phase10-oracle-modes-v1/README.md)); V4 reads "not converged", so January narrows to which lattice rule for stepped surfaces converges ([V4](../evidence/phase10-axisymmetric-v4/README.md)). G5 was reported early on 2026-12-01: neither rule January registered, `all-top` and `slope`, converges in `solver-axi`, a numerical finding for G6 ([results](../evidence/phase10-axisymmetric-jan/README.md)). The corner-cell follow-up for G6 ran on 2026-12-05: `corner-basal`, `all-top` with kink cells on core's basal law, reads "not converged" and its isolation "like all-top", development evidence only ([results](../evidence/phase10-axisymmetric-corner/README.md)). K5 was reported on 2026-12-06 as numerics verification with test hooks, following an unmatched (iii): under the balance policy the growing ball meets its time-to-size check, e = +0.0317, and its matched v6 control stopped at the contact guard before reaching size, so K5 went to the maker, who accepted it as read the same day ([results](../evidence/phase10-known-answer-growth-v1/README.md)). Repro: `node runner/src/main.ts gate10`. |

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

**December 6** The [two-month program](plans/phase10-two-month-program-nov30.md) under [decision 0063](decisions/0063-adopt-phase10-instrument-and-measurement-program.md) is the active Phase 10 work. Its gates table holds every reading, its Plan changes the chronology and its Open questions what waits for the maker; every output is development evidence and Phase 7 stays on hold. Reported so far: **G1** (2026-11-29) the M1 kinetic sphere scores 43.61 (all basal) and 29.55 (all prism) on the six registered levitation histories against 87.45272 for the continuum, so the cold regime is a named lead ([results](../evidence/phase10-kinetic-sphere-v1/README.md)); **G2** (2026-11-30) does not pass: under the opt-in balance policy of [decision 0064](decisions/0064-add-boundary-pixel-balance-surface-policy.md) the oracle's single total is +4.3% to +8.2% from its reference at the six marks, every later 3D result carries its policy's recorded error, and WP8 stays closed ([results](../evidence/phase10-known-answer-balance-v1/README.md)); **G3** (2026-12-01, early) under [decision 0065](decisions/0065-add-event-stepping-accelerated-relaxation-and-rough-site-completion.md)'s opt-in modes accelerated relaxation takes 6.464 times less relaxation wall time and 17.09 times fewer sweeps on three archived N64 rows, fields within 5.3e-10 of the far-field value; event stepping passed test (i) (at -15 C on one-step rounding lags) and the rough-site completion passed test (iv); test (iii) did not match on c00625, so K5 waits for the maker ([results](../evidence/phase10-oracle-modes-v1/README.md)); **G4** (2026-12-01, early) V1–V3 are not all at their marks (V1 growing at 16 cells), V4 reads "not converged" (hollow depth 18.69% between 0.1 and 0.05 µm) and V5 is met (1.0242 and 1.0154 of the oracle's mass growth) ([V4](../evidence/phase10-axisymmetric-v4/README.md), [V5](../evidence/phase10-axisymmetric-v5/README.md), [gate review](../evidence/phase10-gate-g4/review.md)); **G5** (2026-12-01, early) neither rule the January protocol registered for stepped surfaces converges in `solver-axi`: between 0.1 and 0.05 µm at 8 s hollow depth differs by 16.13% under `all-top` and 35.84% under `slope`, whose increments grow with each halving; both conditional arms are dropped by name ([results](../evidence/phase10-axisymmetric-jan/README.md), [review](../evidence/phase10-axisymmetric-jan/review.md)); the **corner-cell follow-up** (2026-12-05), a question for G6 the maker approved ("Yes, register it"), reads `corner-basal`, `all-top` with kink and concave cells on core's basal law, "not converged" (hollow depth 20.28% between 0.1 and 0.05 µm at 8 s) and its isolation "like all-top", each pair 1.53 to 4.15 points beyond `all-top`'s, away from `uniform-facet`'s; no concave cell formed, so it acted on kink cells only, and F59 to F63 hit ([results](../evidence/phase10-axisymmetric-corner/README.md), [review](../evidence/phase10-axisymmetric-corner/review.md)). By G4's registered rule January narrowed to that one question (WP5 and WP6 dropped by name); G6, the maker's portfolio review, is 2027-01-29. The program's bulk run outputs and downloaded sources are on the NAS (`phase10-oracle-modes-runs`, `phase10-axisymmetric-runs` and `phase10-program-sources`, all `@2026-12-01`, and `phase10-stepped-surface-runs@2026-12-05`, January's and the follow-up's whole run folders, 398 files; each restored twice and verified; [preservation plan](plans/phase10-program-preservation-dec01.md)). Exact `npm.cmd test` passed at that collection's binding commit `1cc2f11` (285 of 285 files; 3,826 tests passed, 23 skipped; [receipt](../evidence/phase10-program-preservation-dec01/verification-2026-12-05.json)), which also covers both packages' results files. **WP7 started early** (2026-12-05): the [portfolio review](reviews/phase10-portfolio-review-g6.md) for G6 reads eight candidates, four of them promising with recorded unresolved checks (warm preparation history, cold core/tip lag, facet competition, environment-history head start), and recommended counting those four and closing Phase 10 at G6 (three since WP0, below); its one non-author review found one blocker, now applied ([review](reviews/phase10-portfolio-review-g6-review.md)). **Lead 2's saved-field read** (2026-12-06, early; [protocol](plans/phase10-two-month-program-nov30.md#wp7-lead-2-protocol-saved-field-read-registered-2026-12-05-before-any-read-code), the maker's "Yes, register it") reads "row- or stage-dependent" for G6: 8 calls of at most 11, all entry states on thickness-1 rows. Six read "vapor term dominates", where every open cell on both sides is rough, so the conductance term is zero to rounding; two read "open tip side not ahead" (coarse tip 9); F64 to F68 hit ([results](../evidence/phase10-lead2-saved-field/README.md)). Its one non-author review found no blocker ([review](../evidence/phase10-lead2-saved-field/review.md)), exact `npm.cmd test` passed at `6beb9c1` (286 of 286 files; 3,857 tests passed, 23 skipped), and the portfolio review's lead 2 now quotes the reading and its scope sentence; the agent's reading of lead 2 is unchanged. The **levitation-conditions correction** (2026-12-06; [record](../research/phase10-levitation-conditions-correction.md)) read the 2016 paper from the Internet Archive's copy of the publisher's PDF. Its Table 1 prints analytical and modeled supersaturations, and its analysis used the modeled ones except at -35.7 C; the 2020 table, which G1 scored, reprints the analytical column, 16% to 67% higher below -35.7 C. One independent transcription agreed. At G1's -33.8 C pair that is 14.5% against 17.0 +/- 1.1, and the portfolio review's lead 8, still not a lead, now says so. Both WP7 outside drafts are written and nothing is sent: the [Eq. 3.35 note](drafts/eq-3-35-erratum-note.md) and the [levitation note](drafts/levitation-comparison-note.md) (2026-12-06), which reports G1 on all sixteen histories and asks the measuring group about the supersaturations, the particles' shape and prior work; a script recomputed its 14 numbers from their sources. **K5** (2026-12-06; [protocol](plans/phase10-two-month-program-nov30.md#k5-protocol-growing-ball-registered-2026-12-06-before-any-k5-code), the maker's "Yes, run K5") is numerics verification with test hooks, following an unmatched (iii). The radius-6 ball grows at a constant `alphaHK` of 0.1 under event stepping and accelerated relaxation, both arms from `935a385`. Under the balance policy it meets the time-to-size check: e = +0.0317, t_K5 61.658 s against 59.761 s. Its matched v6 control stopped at the 65% contact guard at R_m 17.607 cells, short of the stop radius of 17.991, so its check is unmet. The v6 history, read before the contact, runs from +0.377 to +0.430, against v7's +0.040 to +0.045. F26, F70, F73 and F75 to F77 hit; F69 and F74 miss; F71 and F72 are not tested. A non-author recomputation agrees on all 72 fields, and a provenance check passes 27 of 27 ([results](../evidence/phase10-known-answer-growth-v1/README.md)). Exact `npm.cmd test` passed at the results commit `174055c` (287 files, 3,871 tests passed and 23 skipped). The maker answered "Accept as read" on 2026-12-06, so K5 is closed with no rerun. **WP0** (2026-12-06; [protocol](plans/phase10-two-month-program-nov30.md#wp0-closeout-protocol-fine-endpoint-table-registered-2026-12-06-before-any-fine-row-result-is-read), after the maker's "Hand it over") read the central-filling campaign's four fine endpoints against block C's prediction from this worktree, with the producer checkout read only: **missed**. Both fine seed thicknesses read "partial": at the 5 s switch all 38 central sites are attached at both widths, so the local-fill face reads "none", while the width-6 opening is 0.3500000000000001 µm deeper than the width-8 one at 9.8 µm and at the common age. The coarse binary split is reproduced at neither thickness, so the 4.46875 s pair stays unlaunched; F78 misses and F79 hits ([results](../evidence/phase10-wp0-fine-endpoints-v1/README.md)). A non-author recomputation matched every number and reading among 181 compared fields. As registered, lead 1 narrows to "representation/seed", and the portfolio review now recommends counting leads 2 to 4 and closing; counting lead 1 narrowed is one of its alternatives. The campaign's output and WP0's readout of it are on the NAS as `hil-central-filling@2026-11-11` (4,372 files, 8,786,614,182 bytes; published, restored fresh twice, verified in full and registered active; [preservation plan](plans/phase10-program-preservation-dec01.md), section E). **Next, in order:** (1) For the maker (plan, Open questions): the portfolio review, amended three times on 2026-12-06 (lead 2, lead 8, then lead 1 after WP0) and updated that day for K5; whether either outside draft is sent, and by whom; January's transport candidate (the agent recommends none; January ran without it), WP8 (recommended closed), the readings to overrule (V4's forecast counting; V5's "matched cross-check"), and the detached worktree `.claude/worktrees/phase10-detached-runs`, whose useful output is published and also staged in this worktree; its removal deletes the originals, a local prune under Rule 15. (2) Nothing else is scheduled before G6 on 2027-01-29: every package that owes a results page has one, WP5 and WP6 were dropped at G4, and WP8 stays closed unless the maker opens it; the task worktree's final closeout comes last ([preservation plan](plans/phase10-program-preservation-dec01.md), closeout section). **Traps:** the central-filling producer checkout (`aa20f96`, `C:/Users/biao3/.codex/worktrees/hil-oct31-resume-record/snowflake`) is read only to this program, with no file there modified, moved or deleted and no process started there; its blocks A and B are unanalyzed, and closing or pruning that checkout is its owner's decision under Rules 15 and 16; a K5 run cannot resume (no checkpoint format records a mode): an interrupted run restarts from its start, and its live output is read from process lists and directory metadata only; every coarse and h1 prism-enabled stage snapshot of lead 2's read is an entry state, so no reading speaks for the plateau after entry, and its inputs come only through the protocol's restore commands, never from another checkout's `out/`; `core/src/libbrecht.ts` stays byte-identical (the frozen Phase 9 protocol pins it); `solver-axi` source imports only `core`; on this host the shell collapses backslash escapes in inline `node -e` code and in `$'…'` arguments, so write scripts to files and count CR bytes with a script (on 2026-12-01 an inline regex rewrote the plan's first line and a CR check read 0 on a CRLF file); `git restore` writes CRLF here (`core.autocrlf` true), which Git normalizes on commit; `scripts/lint-rule7.mjs --file` skips `.mts`, `.json`, `.log`, `.txt` and `.meta` files, so scan those for the two banned stems with a whole-word script (the follow-up's item 10); new solver behavior is opt-in and the oracle's default bytes stay stable; known-answer rows run only through `verification/known-answer/main.ts`; exact `npm.cmd test` takes about 25 minutes here (1,474.92 s at `174055c`; 1,641.89 s at `935a385` beside both K5 arms), must not overlap tracked edits and is the only full-suite claim; every file under `evidence/` is pinned in `evidence/MANIFEST.json`, and an untracked one fails the integrity test; the task worktree's `out/nas-save-*` staging and `out/restores/` copies are the catalogue's workstation domain and stay; the 2016 paper's two copies in `research/intake-harrison-2016-pdf/` and `research/intake-harrison-2016/` are ignored staging that joins the NAS sources collection before this worktree closes; the development runs in `out/phase10-axisymmetric-dev*` and the known-answer outputs await the worktree's final closeout; the [design probe](../evidence/phase10-closure-design-probe-v1/README.md) behind decision 0064 copies the oracle's stencil, so its numbers are probe values, never oracle results; `assets:restore` refuses the provisional `phase8b-derived` collection, so the levitation rows come from `research-private-freeze@2026-08-11` and are regenerated in memory by the scorer. Both HIL batches are terminal (180/180 transfer, 13/13 prospective; [phase review](plans/phase10-review-nov26.md)): do not resume either, and the 4.46875 s pair stays unlaunched (plan, Tried and rejected). Integration into main and any push wait for the maker.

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

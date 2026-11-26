# Plan - HIL seed reversal and temperature transfer

- **Phase:** active Phase10, charter2.4/2.5/3.2 and accepted ADR0058/0059/0060/0062.
- **Status:** implemented and verified for immediate dispatch after the final producer commit; actual launch state is indexed below.
- **Started / last touched:** 2026-11-22 by Codex.
- **Checkout:** primary main by explicit maker direction; no new branch/worktree.

## Goal

Launch180 finite resumable N64 cases,16 at a time beside the four continuing fine workers.
The maker authorizes analysis, failure diagnosis, NAS preservation and another several-day queue.
The completed November18 wave shows preparation/seed-dependent reversal of the width comparison
and temperature transfer that requires longer preparation. First qualify those new outcomes,
then test temperature at fixed absolute supersaturation and seed dependence at half pressure.
Solo scientific research; hostile actors excluded. One execution deliverable: the registered
queue, with permanent switch fields and complete-cycle recovery, running from a clean producer.

## Done when

> Done when the maker accepts multiple distinct promising model-development leads, each supported by a named matched comparison, a result with its scope and uncertainty, the numerical, representation and observation checks relevant to that result (or a specifically recorded unresolved check), and a concrete next discriminating experiment. Repeated configurations of one effect do not count as separate leads. Current candidates do not close the phase automatically; the maker's portfolio review decides when enough leads are promising. This criterion creates no automatic gate or quantitative-validation label.

Launch slice: committed protocol/controls, tested thin orchestration, stable verification and
NAS recovery records committed/pushed;16 live workers with initial full states and advancing
checkpoints,164 pending cases accounted for. Campaign completion later requires all terminal
classifications, complete named comparisons and NAS recovery. No physical-validation label.

## Basis and exclusions from diagnosis

The [November22 readout](../../evidence/hil-exploration-2026-11-18/analysis-nov22.json) uses
existing saved-state/event readers. Longer preparation rescues some width4 cases, and the wider
seed can reverse the original width ordering. Baseline timestep checks on closed shapes do not
qualify those newly positive long-preparation trajectories, so the first72cases are matched
smaller-step checks. Fixed-fraction temperature comparisons also changed absolute sigma infinity;
the new fixed-sigma block separates that input confound without isolating every temperature effect.

The [failure diagnosis](../../evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json)
reproduces all3 failed relaxations from retained checkpoints: positive-subnormal iteration rounds
to zero, the rough-site coefficient changes at zero and the recomputed local residual exceeds
the existing one-ULP bound. No code is repaired and no failed production case is retried here.
A separately registered numerical repair and its scientific checks remain future work. This
queue uses normal/half pressure; no universal safe-parameter claim is made.

The [November 26 chronology correction](../../evidence/phase10-review-2026-11-26/chronology.md) distinguishes no opening through switch-off, earlier intervals that already resealed, openings present at switch-off and their subsequent fate, and later-born intervals. All 180 new cases reached their target. The [final phase review](phase10-review-nov26.md) records all 20 primary cohorts and 120 pair comparisons.

## Frozen operands and queue

The independently prepared [literal180-row fixture](../../evidence/hil-transfer-2026-11-22/registered-roster.json)
fixes IDs, exact order and operands before implementation. Common settings remain N64, dx.35um,
target extent29=9.8um largest coordinate center span, max100000 complete updates; M1 base with
early-only basal-width history and no-dip prism; aggregate-v6/monopole-matched/hexPrism;
noise0/RNGseed1, residual1e-9, divergence1e-7 and max200000 relaxation sweeps. No environment
event or new experimental operator. Widths3/4, normal pressure101325Pa. Fraction/cutoff pairs
are .05/8s and .10/3s except blockC, which specifies absolute supersaturation directly.

| Block | Explicit factors | CFL | New cases |
|---|---|---:|---:|
| A seed reversal qualification | T-4.5/-5; two fraction/cutoff pairs; seeds r2h1/r2h3/r3h1; widths3/4; duration multipliers1.5/2; normal pressure |.00625|48|
| B temperature rescue qualification | T-4/-5.5/-6; two fraction/cutoff pairs; seedr2h1; widths3/4; multipliers1.5/2; normal pressure |.00625|24|
| C fixed-supersaturation transfer | T-3.5/-4/-4.5/-5.5/-6; sigmaInfinity .0025/.005 with baseline cutoffs8s/3s; seedr2h1; widths3/4; multipliers1/1.5/2; normal pressure |.0125|60|
| D seed/pressure transfer | T-4.5/-5; two fraction/cutoff pairs; seeds r2h3/r3h1; widths3/4; multipliers1/1.5/2; pressure50662.5Pa |.0125|48|

A/B/D use the existing water-table value times fraction. C sets `sigmaInfinity` to the literal
.0025 or .005 (0.25% or0.5%), not a recomputed product; `fraction` is target/table(T) metadata.
The independent fixture uses decimal table interpolation; tests allow1e-14 absolute agreement
for interpolated quantities/fractions but require the exact C supersaturation literals. Table
anchors include -5:.05 and -10:.102; no new physical parameter mapping is introduced.

Loop order A: T, fraction/cutoff, seed in printed order, width, multiplier. B: T, fraction/cutoff,
width, multiplier. C: T, sigma/cutoff, width, multiplier. D: T, fraction/cutoff, seed, width,
multiplier. Dispatch four-row chunks round-robin A/B/C/D, skipping exhausted blocks. IDs use
`tr22-hil-{block}-t...-{f...|q...}-p{normal|half}-r...-h...-w...-s...`; C uses q for sigma.
All180are unconditional HIL rows, with no automatic follow-on wave. The scoped duplicate check
in the design bundle compares scientific operands against existing exported rosters, including
supersaturation tolerance; no deliberate repeats are added for utilization.

## Controls and registered readouts

[Control bindings](../../evidence/hil-transfer-2026-11-22/comparison-inputs.json) identify92
unique existing rows/368spec-result-event-exit files and new-to-control mappings. Reuse, never
rerun controls for load. All are successful endpoints; NAS scope includes their parent sources.

- A:48complete two-member CFL pairs. Also4complete24-member cohorts (one perT/fraction),
  crossing3seeds,2widths,2long durations and2CFLs. These qualify the seed-dependent reversal,
  establishment by switch and continued original-opening growth rather than a universal width rule.
- B:24complete two-member CFL pairs and6complete8-member cohorts, one perT/fraction,
  crossing2widths,2long durations and2CFLs. Include both newly positive and closed contrasts.
- C:6complete12-member cohorts, one per absolute sigma/duration, crossing6temperatures and
  2widths. The sixth temperature,-5C, reuses12normal-pressure baseline/long-duration controls.
  Those reused controls carry .0025000000000000005/.005000000000000001 from table multiplication,
  one binary64 ULP above the new literals. The six-temperature contrast is nominal fixed supply
  within that explicit difference; only the five new temperatures have bitwise identical sigma.
  Compare original-opening survival, new openings, depth and post-switch advance. The earlier
  fixed-fraction result supplies motivation; the registered primary contrast is fixed sigma.
- D:4complete24-member cohorts, one perT/fraction, crossing2altered seeds,2widths,3durations
  and2pressures, plus48matched pressure pairs. Keep seed-established openings distinct from
  never-established and newly post-switch openings.

Use unchanged cavity/event and retained-state readers, with selectors only, from the executed
November22 recipes in `out/hil-exploration-analysis-20261122/`. At each complete cohort use the
minimum terminal physical age and quarter fractions, with at-or-before plus next-event alternatives.
Report exact size endpoints separately. Subtract inherited seed span for added growth; do not
call occupancy deposited mass. Retain actual last-active/first-inactive switch times, central
attachment/fill, solved boundary vapor and selected demand. Missing/failed/contact/capped cases
make their complete comparisons unavailable; never silently reduce the cohort or call failure
an absent effect. If the target precedes a requested switch, report that observation unavailable.

Fixed supersaturation still leaves temperature-dependent vapor density/kinetics; it does not
isolate attachment alone. Pressure changes model diffusion only, not a measured pressure law.
Seed changes alter volume, width selection and transport simultaneously. Neither same occupancy
nor central emptiness isolates a state cause. No exact threshold, universal ordering, continuum/
domain independence, full Nakaya explanation or physical-causality claim follows from these rows.

## Retention, execution and budget

Use unchanged permanent initial/terminal states, last-active/first-inactive full-state brackets
and solved boundary maps. Central patch radius1 at z offsets floor(seedThickness/2)+1; ages
[1,1.5,2,2.5,3,4,4.5,5,6,8,10,12,16,20]seconds; spatial extents[5,9,13,17,21,25]. Every complete
update checkpoints, retaining current/previous plus permanent captures. Reuse the existing real
N64 pause/resume/capture witness and family tests. No wall deadline, capacity ladder or new codec.

```
node runner/src/hil-transfer-nov22-main.ts list HIL
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/start-hil-transfer-nov22.ps1 -Mode launch -Workers 16
node runner/src/hil-transfer-nov22-main.ts summarize out/hil-transfer-nov22
```

After writer inspection, resume with the same wrapper `-Mode resume -Workers 16`, same source,
host and Node24.13.1/V813.6.233.17-node.40. Keep separate attempt stdout/stderr/exits. The existing
coordinator refills16slots; a failure preserves its attempt while other pending rows continue.
Do not retry scientific failures unchanged. Keep four fine workers and producer aa20f96 untouched.

180rows include72half-step and108ordinary cases. Earlier successful ex18 cases took3.73-10.97h,
median6.36h; prior pc17 half-step cases averaged8.50h. A planning scenario of6-8h ordinary and
8-12h half-step yields1224-1728worker-hours,76.5-108hours at16full slots (about3.2-4.5days before
tail effects). This is explicitly non-transferable to the new inputs and not a finish promise.
Check actual writers/RAM/commit/disk; preserve12GiB RAM/8GiB commit/100GiB disk headroom.

Commit/push completed prior NAS bindings, analysis, protocol and source before dispatch, then keep
main fixed at the producer while active. Actual command/PIDs/first16capture/checkpoint checks and
164pending count go in `out/hil-transfer-nov22-controls/launch-verification.json`, indexed here and
in PROGRESS. Bulk new output stays local until immutable external-evidence collection
`hil-transfer@2026-11-22` is published/freshly restored under ADR0051/0061. Keep all originals;
no pruning or worktree closure. The prior wave is separately covered by the registered
[November18 preservation plan](hil-exploration-nov18-preservation.md).

## Checks and source currency

Only new thin roster/entry/wrapper/tests. Before dispatch: literal180operand/order comparison,
exact C sigma and independent metadata fractions, all360create/resume observation routes,
identity/host/worker refusals and existing queue/recorder tests. Both typechecks and one bounded
shared-context non-author review at the stable interface. The concurrent bounded NAS recipe
requires exact `npm test` under Rule6 at one stable checkpoint; no full-suite claim unless it exits0.
Keep unique logs/real exits and metadata/Rule7/diff checks. No new scheduler or validator layer.

Rule14A failure: accidental copied operand/identity or dropped capture route can invalidate the
comparison; existing boundary tests and the pre-implementation literal fixture address it cheaply.
LessonsA1/B1/B2/C3/C6/E5 require preserved bytes, executed named outputs, matched complete controls
and model-scoped conclusions. Reuse established readers instead of inventing unavailable outcomes.
November22 currency check: M1v2 https://arxiv.org/abs/1910.09067 (2019-11-13), TAX2v1
https://arxiv.org/abs/2306.13087 (2023-06-22), and author's publication list
https://www.its.caltech.edu/~atomic/publist/kglpub.htm. No superseding adopted mapping identified
in the bounded check; no novelty assessment or new source fit. Pressure limitations remain.

## Steps

- [x] Protocol, literal operands, controls and completed analysis/diagnosis committed as96bc619.
- [x] Thin queue implemented;5 focused tests and both typechecks passed. Bounded review found
  no unresolved blocker; the one-ULP reused-control caveat is recorded above.
- [x] Prior NAS publication/fresh recovery and exact required full check passed; bindings included in the final producer commit.
- [x] Producer 1defb40 dispatched the 16-worker queue alongside the four fine workers.
- [x] Analyze completed cohorts and preserve new output on NAS. All 180 endpoints and 120 paired comparisons are in the [phase review](phase10-review-nov26.md). The [fresh restore](../nas-assets/manifests/hil-transfer/2026-11-22-verification.json) verified 23,816 archive members and 31,932,736,670 original bytes.

## Verified execution preparation - November 22

The [verification record](../../evidence/hil-transfer-2026-11-22/verification.json) binds exact
`npm.cmd test` exit 0: 257 files / 3149 tests passed, 23 skipped, plus focused routing,
both typechecks and the bounded review. No implementation changes followed that stable checkpoint.
The prior collection is published and freshly restored; all originals remain. Dispatch follows
this producer commit. Inspect `out/hil-transfer-nov22-controls/launch-verification.json` and live
writers before invoking the launch command; its actual 16-worker/164-pending census supersedes
this pre-dispatch record. Keep main at the producer while active.

## Out of scope

Numerical repair, unchanged failed-case retry, extra fine domains, state swaps, full/late-width
recorder extensions, BLD/GPU/S6/Phase7, wall cutoff, public validation, cleanup and pruning.

## Tried and rejected

- More duration scans at-3.5 alone: prior scanned histories close; fixed sigma asks a different question.
- Treating width3as universally superior or baseline closed-state CFL checks as qualification of new
  positives: the seed/duration reversal and long-preparation rescues need their own numerical pairs.
- Another broad double-pressure duration scan: the three deterministic numerical failures must be
  repaired separately; unchanged retries add no evidence about successful model trajectories.
- Fixing the boundary tolerance silently to rescue rows: changes scientific behavior/producer identity.
- Giant cross-product or runtime padding: finite numerical, supply and seed/transport blocks answer
  named questions; no target inflation just to consume several days.
- New worktree or only rolling snapshots: maker directs main and permanent mechanism observations.

## Open questions

Do the newly positive/reversed comparisons survive timestep halving, do temperature differences
persist at fixed absolute sigma, and does the wider-seed width4lead transfer to half pressure?

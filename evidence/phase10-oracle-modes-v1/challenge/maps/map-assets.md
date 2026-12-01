# WP3 asset map (role: map-assets), 2026-12-01

Worktree `phase10-two-month-kickoff-2a4432` at `3fc5a80`, host HIL. Read-only on the repository.
Sources: committed records in this worktree, file-system metadata of the NAS share, and the
read-only status commands that `docs/local-assets.md` names. Not opened: any file in another
checkout (the primary checkout's `out/` originals and restores included), any live run, and the
NAS member indexes (`*-archive.json`) or archives. So every archive member path below is
**derived** from committed recipes and code, not read from a member index. Paths are relative to
the worktree root unless absolute.

## 0. Bottom line

- The NAS is mounted now: `VCC_NAS_ROOT=Z:/`, Z: is `\\GameStation\snowcrystal`, the share
  marker is present, and on 2026-12-01 `assets:verify --full` passed for both collections WP3
  needs (section 7).
- Test (ii) and test (iii) need `hil-front-forecast@2026-11-26`. Test (iv)'s checkpoint replay
  (futureCheck 3) needs `hil-exploration@2026-11-18`. Test (i), K5 and futureChecks 1, 2 and 4
  need no archived asset.
- Neither collection is restored in this worktree (`out/restores/` holds only
  `research-private-freeze-2026-08-11`). The originals and earlier restores sit in the primary
  checkout `C:\Users\biao3\Documents\GitHub\snowflake\out\...`, which this program may not use.
  So WP3 restores from the NAS.
- Only `assets:restore`, `assets:verify-restored` and `assets:verify --full` need the NAS.
  Member checks, extraction and every test run afterwards are local (section 8).

## 1. Test (ii) rows: identity and conditions

Common to all three rows (`evidence/hil-front-forecast-2026-11-26/registered-roster.json`
`fixed` lines 40-53, `precision` lines 13-39, rows lines 129-202 and 314-350; the plan
`docs/plans/hil-front-forecast-nov26.md` line 14):

- CPU float64, `hexPrism`, `aggregate-hv-g1h1-v6`, far field `monopole-matched`, M1 with the
  broad prism law and no facet dips, `rngSeed` 1, `noiseEpsilon` 0, `relaxTol` 1e-9,
  `divTol` 1e-7, `relaxMaxSweeps` 200000, `maxSteps` 100000, checkpoint every complete cycle.
- −4.5 °C, water-table value 0.045 times fraction 0.075, so `sigmaInfinity` 0.003375 (binary64
  `3f6ba5e353f7ced9`, recorded in the roster), 101325 Pa.
- N64 (`dimsN` 64, so 64 × 64 × 64), `dxUm` 0.35, `seedRadius` 2, `seedThickness` 1 (the
  canonical 19-site seed), `experimentalBasalWidthCells` 3, `experimentalBasalWidthHistory`
  `{mode: "early-only", cutoffSeconds: 4.375}` (4.375 is exact in binary64, `4011800000000000`),
  `targetExtent` 29 (9.8 µm), `spatialSampleExtents` 5, 9, 13, 17, 21, 25.
- Producer `efd5904cf2fbc0f2567780f26f1266c19e6d9996` (results.json `producer`); an ancestor of
  `HEAD`. The tracked roster's SHA-256 `da3c1634…7d48` equals the collection's recorded
  `registeredRosterSha256` (`docs/nas-assets/manifests/hil-front-forecast/2026-11-26-sources.json`
  line 111), so the tracked roster is the archived rows' configuration.

| | `fw26-hil-a-s4p375-c025` | `fw26-hil-a-s4p375-c0125` | `fw26-hil-a-s4p375-c00625` |
|---|---|---|---|
| Roster queue position | 3 | 4 | 8 |
| `cflFill` | 0.025 | 0.0125 | 0.00625 |
| Pause state S (S−1) | tick 218 (217) | tick 434 (433) | tick 868 (867) |
| `switchCycle` | 113 | 224 | 448 |
| `switchSeconds` | 4.405660600214821 | 4.380642722495915 | 4.382359983941278 |
| binary64 of `switchSeconds` | `40119f657e0ccb26` | `401185c734b25249` | `4011878960294eb8` |
| Switch late by (derived) | 30.66 ms | 5.64 ms | 7.36 ms |
| Tenth post-switch group | `axial12` | `lateral24` | `lateral24` |
| Updates from S to it (`additionalUpdates`) | 16 | 44 | 83 |
| Its tick, S + updates (derived) | 234 | 478 | 951 |
| Time from S to it (figure, 0.001 s) | 0.494 s | 0.679 s | 0.640 s |
| Forecast receipt SHA-256 | `e8f0fa81…0bfd` | `03d1d3e8…7148` | `7f1741cf…138d` |
| Exit record SHA-256 | `5e647f55…15fc` | `93e31d76…5461` | `a6e699c2…67ee` |
| Size endpoint (cycle, s, sites) | 1492, 76.900388903464, 8229 | 3008, 76.70671783930166, 8253 | 6014, 76.45372376551337, 8229 |

Locators: results.json lines 125-161, 162-198, 310-346 (`switchCycle`, `switchSeconds`, `group`,
`additionalUpdates`, `sitesCorrect` and `updatesCorrect` true, `receiptSha256`, `size`);
sources.json lines 133-168 (`exitSha256`, `status` size-target); the figure
`evidence/hil-front-forecast-2026-11-26/attachment-order.png` (column 4.375 s: "16 updates ·
0.494 s", "44 updates · 0.679 s", "83 updates · 0.640 s"). The tenth-group tick is derived as
S + `additionalUpdates`, the convention the grader uses (`grade.mjs` lines 78-84, 130) and the
historical anchor confirms (434 + 43 = observed cycle 477, `verification.json` lines 114-188).
The lateness figures are `switchSeconds` − 4.375, matching decision 0065's "5.6 to 30.7 ms late"
(line 11) and F31's "5.6 and 7.4 ms late" (line 59).

- Since `switchCycle` < S in every row, each pause state lies after the switch, so test (ii)
  runs entirely in the post-switch phase (width selection off). c025's S is at 8.076262553628132 s
  (`later-ring-stage.json` line 40).
- Test (ii)'s field tolerance, 1e-6 of `sigmaInfinity`, is 3.375e-9 here (my arithmetic).
- The second attachment batch after the pause (the eleventh post-switch group) is in **no
  committed record** for any of the three rows. Its tick comes from the restored event stream.

## 2. Does the collection hold each row's pause state and attachment batches?

Yes, by the committed records. Per row, the derived archive members are (inside
`fw26-campaign-output.tar.gz`, arcnames relative to the original `out/`):

```
hil-front-forecast-nov26/rows/<row>/events.jsonl                      every update's attachments
hil-front-forecast-nov26/rows/<row>/captures/generations/tick-<S-1>/{manifest.json,solver.bin}
hil-front-forecast-nov26/rows/<row>/captures/generations/tick-<S>/{manifest.json,solver.bin}
hil-front-forecast-nov26/rows/<row>/forecast/{receipt.json,events-through-stage.jsonl}
hil-front-forecast-nov26/rows/<row>/{spec.json,result.json,exit.json,resume/...}
```

The evidence chain:

1. Preservation plan `docs/plans/hil-front-forecast-nov26-preservation.md` line 17: the
   `fw26-campaign` archive is the "Complete quiescent `out/hil-front-forecast-nov26`, including
   attempt logs, nine published pre-continuation receipts and frozen prefixes, permanent states
   and pre-advance maps, checkpoints, complete events and actual exits for all thirteen original
   rows."
2. sources.json lines 5-10: the group includes the whole `hil-front-forecast-nov26` directory;
   the packer walks it recursively (`docs/nas-assets/manifests/hil-exploration/2026-11-18-pack.py`
   lines 23-35, arcname relative to the root `out`).
3. The worker retains the pause pair at `<row>/captures/generations/tick-<n>`, the forecast at
   `<row>/forecast/receipt.json` and the frozen prefix `events-through-stage.jsonl`, and reads
   events from `<row>/events.jsonl` (`runner/src/hil-front-forecast-worker.ts` lines 61-115;
   `runner/src/discovery-retained-observations.ts` lines 127-132 and 247).
4. The pack recipe re-checked every A row's forecast receipt digest against the terminal grade
   before and after packing (`2026-11-26-pack.py` lines 97-98, 145, 166).
5. All three rows grade `primary-historical-order`, which requires the grader to open both stage
   manifests (`grade.mjs` lines 104-110, 124-125).
6. For c025 the pair is also recorded in a tracked file with digests (`later-ring-stage.json`
   lines 20-48, `known223StageRetained` [true, true]): tick 217 at 8.045420807539704 s, manifest
   `e06e3e73b05c254c49c8136d22b0b92f60a42ebf5aeaa8d02a44b27403bde999`, `solver.bin` 4,459,737
   bytes `d1e77b817fb81e6662ac510a690a9688ffbefde2a5834f3dd4bb0b161d6b7a62`; tick 218 at
   8.076262553628132 s, manifest `a64a30433526010648e00fc9499dff781ab8ab8adc699cf9fb098c1b3c312bbc`,
   `solver.bin` 4,459,737 bytes `b5cf4de97c6e5b1dab8f4202d160f28970aee0e69da5bb5a56bcb944c7ebb8d1`.
7. The fresh restore on 2026-11-27 matched all 1,577 campaign members (1,838,696,110 bytes)
   (`docs/nas-assets/manifests/hil-front-forecast/2026-11-26-verification.json` lines 29-36).

Not verified here: the member-index entries themselves. For c0125 and c00625 no committed record
carries the pause pair's digests. They sit in each row's forecast receipt (`report.states`),
whose own SHA-256 is in results.json.

**What an archived batch is.** Each `events.jsonl` line (`post-phase10-discovery-cycle-v1`,
`runner/src/post-phase10-discovery.ts` lines 1088-1140) holds `cycle`, the relaxation report
(`relaxation`, its `sweeps` among the fields), `surface` (including `deltaTimeSeconds`),
`attached` [{`index`, `coords`, `facetBeforeAttachment`}], `attachedCount`, `extent`,
`simTimeSeconds` and `ledgers` (`fillLedger`, `fillIncrement`, `saturationClippedFill`,
`saturationClippedIncrement`, `holeFillDeficit`, `holeFillDeficitIncrement`,
`holeFillCountTotal`). The grader treats one nonempty update's `attached` indices as one batch
(`grade.mjs` lines 62-77, 111-118). So the archive gives per-update sweep counts and step lengths
too, not only site sets.

**Checkpoint format.** `solver.bin` is a `discovery-resume-v1` state (decision 0060), written by
`runner/src/discovery-resume-io.ts` (line 230, `resume/generation-<tick>-<uuid>`) and decoded in
existing readers by `decodeDiscoveryResumeCheckpoint` / `takeDecodedDiscoveryResumeCheckpoint`
from `@vcc/core` (worker lines 79-88; `grade.mjs` line 10). Decision 0060 says the format keeps
the monopole volume-rate lag, the ledgers and the last relaxation report. Decision 0065 item 4
allows restoring such a default-mode state into a new mode or item 8's option only for item 9
(ii) and (iv), through a construction-time argument passed only by item 9's harness and tests.

## 3. The 4.375 s preparation, the nine shared groups and the tenth group

- Plan, Tried and rejected (`docs/plans/phase10-two-month-program-nov30.md` lines 1372-1374):
  "at the 4.375 s preparation the tenth post-switch attachment group, the first after nine shared
  ones, was a 12-site axial group at the largest timestep and a 24-site lateral group at both
  finer ones."
- Terminal readout (`docs/plans/hil-front-forecast-nov26.md` line 85): "At the 4.375 s
  preparation the largest timestep gave a 12-site axial group while both finer timesteps gave a
  24-site lateral group."
- Tracked reference (`evidence/hil-front-forecast-2026-11-26/registered-comparisons.json`):
  the switch mask has 103 sites (SHA-256 `7b1a7e10…61f8`, lines 10-11); the nine ordered
  nonempty post-switch batches (lines 14-153) have 6, 24, 12, 12, 6, 12, 12, 12 and 24 sites (120
  in all); the stage mask has 223 sites (`e75ea1c0…c906`, lines 12-13). `lateral24` is 24 sites at
  integer radius 4 on both |z| = 2 planes (lines 155-180, 197). `axial12` is 12 sites at radius 2
  on both |z| = 3 planes (lines 181-194, 198). Occupancy digests are over the 262,144 uint8 entries
  in lattice index order, `idx = k·4096 + j·64 + i` (`core/src/lattice.ts` line 18).
- All three rows reached that switch mask, the same nine batches and the 223-site mask
  (`stageScope` `primary-historical-order`; `grade.mjs` lines 111-125).
- So F31's reading (the exact-4.375 s event run repeats the nine shared groups and attaches
  `lateral24` tenth) can be marked from tracked files alone. Test (iii)'s per-row comparison of
  batches **and times** needs the archived event streams.

## 4. Test (iii) inputs

- Run configuration: each row as in section 1, with the event mode and plain relaxation, from
  the seed. Cutoffs: 4.375 s exactly, and each row's `switchSeconds` above. The JSON values
  round-trip to the binary64 the grader wrote. No checkpoint is needed.
- Comparison data: each row's `events.jsonl` from cycle 1 through its tenth post-switch group
  (cycles 1-234, 1-478 and 1-951 by the derivation above), from the restored collection.
- Archived updates can mix kinetic and hole-fill attachments (results.json
  `signedLostInMixedOperationUpdates` 6 among originals and 14 among later intervals, lines 851
  and 873). Decision 0065 item 3 (a) puts each hole-fill level in its own zero-time update, and a
  group is "the cells attached at one simulated time". The protocol has to state how a default
  batch maps to an event group.

## 5. The November 22 diagnosis (`evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json`)

Recorded 2026-11-22T20:28:15Z, source `54352a3dbc222fa58608c9448a232fd70a32e877`, Node v24.13.1,
V8 13.6.233.17-node.40 (lines 2-6). Pinned in `evidence/MANIFEST.json` (8,216 bytes, SHA-256
`6031195d…6ae1`, lines 5809-5812).

**The first four `futureChecks`, quoted exactly (lines 87-91):**

1. "A production-coefficient rough-site regression at this ratio and sigmaOpp=2*MIN_VALUE; no constant test override that hides the discontinuity."
2. "Explicit zero, minimum-positive, normal-field and residual-too-large refusal controls; inspect cached coefficient/sigma and fill coupling, not only absence of an exception."
3. "Replay these three frozen checkpoint witnesses through the corrected local seam and subsequent complete cycle; verify D6h, divergence/drift and ledger requirements remain enforced."
4. "Exact npm test at one stable scientific implementation checkpoint, with proper plan/ADR or spec amendment if the returned-value/zero-branch contract changes; preserve all historical evidence and producer identity."

The fifth (line 92) covers continuation or rerun records, which decision 0065 item 6 excludes.

**The three retained failure checkpoints** (rows lines 15-69; conditions from
`evidence/hil-exploration-2026-11-18/registered-roster.json` and
`docs/plans/hil-exploration-nov18.md` lines 44-50):

| Row | T | fraction, `sigmaInfinity` | Early-only cutoff | Failing tick, time | Cell (coords, derived) | dx/X0 | `solver.bin` bytes, SHA-256; manifest SHA-256 |
|---|---|---|---|---|---|---|---|
| `ex18-hil-a-t4p5-f0p05-pdouble-r2-h1-w3-s16` | −4.5 °C | 0.05, 0.00225 | 16 s | 621, 31.607968991851017 s | 141280 (32,31,34) | 4.909672761746783 | 4,460,177, `deef48d34d8ddd41d17f8bfbc45ac7da3e1175dbfc57a54a5f94ea44c0b2a089`; `36f79962cc68bda48e1f95378c72daa378dce27e88963e2aab0fb14d87bd470d` |
| `ex18-hil-a-t5-f0p05-pdouble-r2-h1-w3-s12` | −5 °C | 0.05, 0.0025 | 12 s | 652, 34.19116620366844 s | 137184 (32,31,33) | 4.905101796449186 | 4,460,185, `6da710f0047bcd4e86fd1a23d4c5ec0c24f415d8e44c1fa9f54ccb11a32c336c`; `41440799fc96f5e33fbf92cf86def14003c9890d4f26999aeb23fbeed7396c06` |
| `ex18-hil-a-t5-f0p1-pdouble-r2-h1-w3-s6` | −5 °C | 0.1, 0.005 | 6 s | 1275, 31.324334026295638 s | 137184 (32,31,33) | 4.905101796449186 | 4,461,881, `43daaa971072518a4ce77913966dc0b6dfca11c63e74c37ebe12aac331578e62`; `7eb4ebc9ff12162783fedc9e0e7f539b0f724407c87cf2464695c5333bbd9c58` |

Common to the three: 202650 Pa (double pressure), N64, dx 0.35 µm, seed radius 2 and thickness 1,
width 3, early-only history, `cflFill` 0.0125, M1 with no-dip prism, aggregate-v6,
monopole-matched, `hexPrism`, noise 0, RNG seed 1, `relaxTol` 1e-9, `divTol` 1e-7, 200000 sweeps.
Every failure lies after its cutoff. Each failing call: rough facet, `sigmaOpp` 1e-323
(2 × `Number.MIN_VALUE`, 2 ULP), final residual 2 ULP (lines 8-13 give the mechanism). The cells
sit at hex radius 1 above the centre (32,32,32), at z +2 and +1 (derived from `idx`).

**The maps at dx/X0 4.9097 and 4.9051.** I recomputed `0.35e-6 / kineticLength(T, 202650)` from
`core/src/libbrecht.ts` (scratch script `calc/ratio.mjs` beside this map). It gives
4.909672761746783 at −4.5 °C and 4.905101796449186 at −5 °C, bit-identical to the recorded ratios
(X0 0.071287846865679 µm and 0.07135427857039904 µm). In both, floor((1 + dx/X0)/2) = 2, so by
decision 0065's scalar analysis only the 2-ULP input throws. FutureChecks 1 and 2 can therefore
be built from core alone, without a restore. At the fw26 rows' conditions (−4.5 °C, 101325 Pa)
the same formula gives dx/X0 = 2.4548363808733913, below the 3 where throwing starts (derived).

**Where the checkpoints are.** The diagnosis records the original local paths in the primary
checkout,
`C:\Users\biao3\Documents\GitHub\snowflake\out\hil-exploration-nov18\rows\<row>\resume\generation-<tick>-<uuid>\solver.bin`
with uuids `76e2a945-955d-4c42-be04-439a66c755d2` (621), `42cf88e1-83c7-4173-b026-b94c941b518a`
(652) and `7e215949-ac08-4da2-b8ed-9c3946fe9a44` (1275). That checkout is off limits. Durable copy:
collection `hil-exploration@2026-11-18`, archive `ex18-campaign-output.tar.gz` (3,339,756,988
bytes, `e580a075…33f1`), member index `ex18-campaign-archive.json` (8,099,535 bytes,
`2ca9b7a0…2be1`). Derived member paths:
`hil-exploration-nov18/rows/<row>/resume/generation-<tick>-<uuid>/{solver.bin,manifest.json}`.
The convention "archiveMemberRoot plus row-relative file" with root `hil-exploration-nov18/rows/<row>`
is recorded for this same archive in `evidence/hil-front-forecast-2026-11-26/historical-inputs.json`
(`custody.published-ex18`).

Evidence the checkpoints are in that archive:

- the source record's role text: "Complete 192-attempt campaign, permanent captures, rolling
  restart generations, logs, launch and status receipts; includes 3 solver-error prefixes"
  (`docs/nas-assets/manifests/hil-exploration/2026-11-18-sources.json` line 15);
- the preservation plan: "All three failed ex18 attempts and their captures remain"
  (`docs/plans/hil-exploration-nov18-preservation.md` lines 39-40);
- the pack ran from 12:29:31 to 12:31:39 −08:00 on 2026-11-22, after the diagnosis was recorded
  at 12:28:15 −08:00. The rows were already terminal, so no generation rotated after that
  (`2026-11-18-verification.json` lines 64-72);
- the fresh restore matched all 24,685 ex18 members (lines 25-31).

Not verified: the three member entries themselves.

The replay files (`replay.mjs`, `replay.log`, `replay-command.json`, `replay-diagnosis.json`,
diagnosis lines 101-121) came from `out/hil-failure-diagnosis-20261122`, which is in the
`nov22-analysis` group of the same collection (sources.json line 56).

Nearest existing test: `solver-cpu/test/lk-solver.test.ts` line 267, "accepts a one-ULP
positive-subnormal aggregate boundary update" (still at that line). Its gap is the one the
diagnosis states (line 74). The v6 34-row table that test (iv) must keep bit-identical is
`evidence/phase10-known-answer-v1/table.json` (60,756 bytes), with rows in
`evidence/phase10-known-answer-v1/rows/`.

## 6. Canonical seed, test (i) and K5

- **Canonical seed.** `hexSeedSites(dims, 2, 1)` in `core/src/lattice.ts` lines 121-149 has 19
  sites, not 20 (pinned by `core/test/lattice.test.ts` line 133). It is centred on
  `domainCenter` = floor(n/2), which is (32,32,32) at N64. `LKSolver` defaults to `hexPrism`
  (`solver-cpu/src/lk-solver.ts` line 694; `GGSolver` defaults to `box`) and seeds through
  `hexSeedSites` (line 964).
- **Test (i)** needs no archive; every run starts from the seed. Decision 0065 line 31 names the
  Phase 2b pair as the temperature source. That protocol
  (`docs/plans/phase-2b-v4-convergence-failure-and-v5.md` lines 215-233) froze 96³ `hexPrism`,
  centre [48,48,48], fixed-σ Dirichlet, `sigmaInfinity` 0.002, 101325 Pa, 0.35 µm, `CAK_A1`,
  fill-CFL 0.1, 1e-9 / 1e-7, 200000 sweeps, the 19-site seed, seed 1 and noise 0, under v5. Test
  (i) itself specifies production kinetics under v6 and v7.
- **E4 witnesses already in the repository** (not read in detail):
  `solver-cpu/test/lk-resume.test.ts` line 475 ("preserves a reachable unattached boundary f=1
  through a stalled cycle, then attaches it") and `core/test/lk-resume-checkpoint.test.ts`
  line 694.
- **K5's registered setup.** The WP1 protocol (plan lines 394-505) registers **no** K5 row. Its
  roster (item 4) covers K1-K4 only. K5's registered text in full:
  - WP1 step (plan lines 385-388): "a ball growing from 6 to 18 cells at constant `alphaHK`.
    Check: time to size within 10% of the radius history integrated from the sphere reference's
    growth velocity, with shape drift reported." Trigger: test (i) passes and test (iii) matches
    (c00625 in its matched run's order, apart from ties). K5 reports with the G4 table on Dec 24
    (line 389).
  - Policy (lines 1657-1661): `balance-hv-facet-v7`, with the matched `aggregate-hv-g1h1-v6`
    control that decision 0064 item 8 requires.
  - F26 marking (lines 203-207): read at `alphaHK` 0.1 under v7 on a ball that stays compact,
    meaning a mean boundary area of at most 1.2 times a compact ball's. Otherwise F26 closes as
    not tested.
  - Caution (lines 1588-1590): at `alphaHK` 1 a lattice ball roughened in the probe.
  - Decision 0063 item 4 allows hooks (constant `alphaHK`, exact seed geometry) only in the named
    harness, `verification/known-answer/` (main.ts, cases.ts, shapes.ts, static-solve.ts,
    reference.ts, references.ts, resume-proof.ts, run-roster.ts, table.ts, walk-on-spheres.ts,
    acceptance.ts), with tests in `solver-cpu/test/known-answer.test.ts` and
    `known-answer-balance.test.ts`. The harness has no growth path or K5 entry today.
  - Reference: `sphericalAnalytic` in `solver-cpu/src/spherical-reference.ts` (line 127). Per
    plan line 74, a radius history is its growth velocity integrated in time.
  - K1 settings a K5 roster could inherit (plan lines 445-460): `hexPrism` with odd dimensions
    and the body on the centre site, Dirichlet far field, −15 °C, `sigmaInfinity` 0.01, 0.35 µm,
    1e-9 / 1e-7, no noise. `M` was 24, 40 and 60 for balls of radius 6, 12 and 24.
    Execution (lines 477-485): `node verification/known-answer/main.ts lattice|reference|table`.
    Output goes to the ignored `out/phase10-known-answer/`, at most eight single-threaded rows at
    once.
  - Restart: a hooked solver refuses every resume export (plan line 471). Decision 0065 item 7
    allows no resume in a new mode, so an event-mode K5 needs independently terminal stages or one
    uninterrupted run under a wall cap of at most 24 hours. The record estimates about 27,000
    sites in at least 1,100 groups (Consequences, line 117).

## 7. NAS status, executed 2026-12-01 in this worktree

| Command or check | Result |
|---|---|
| `$env:VCC_NAS_ROOT`; `Get-PSDrive` | `Z:/`; Z: is `\\GameStation\snowcrystal`; `GUTCHECK_NAS_ROOT` unset |
| `ls -la /z/.snowflake-nas.json` | marker present, 72 bytes |
| `npm.cmd run assets:audit` | `mount: attached`, but `ok: false` and exit 1: three unclassified top-level share entries (names never emitted). This defect predates WP3 and concerns neither collection |
| `npm.cmd run assets:verify -- --collection hil-front-forecast@2026-11-26` | ok, manifest and aggregate verified, mount not required, exit 0 |
| `npm.cmd run assets:verify -- --collection hil-exploration@2026-11-18` | ok, same, exit 0 |
| `npm.cmd run assets:verify -- --collection hil-front-forecast@2026-11-26 --full` | ok, payload `verified-full`, 8 files / 195,162,421 bytes, 1.3 s, exit 0 |
| `npm.cmd run assets:verify -- --collection hil-exploration@2026-11-18 --full` | ok, payload `verified-full`, 10 files / 4,180,556,927 bytes, 18.7 s, exit 0 |
| `ls -la` of both payload directories on Z: | all 18 files present, each size equal to its owner manifest |

Host facts: Node v24.13.1 and V8 13.6.233.17-node.40, the same as the diagnosis recorded; Python
3.13.15; GNU tar 1.35 (Git Bash); 2.7 TB free on C:. Since `efd5904`, `git diff --stat` shows
`solver-cpu/src/lk-solver.ts` (196 lines), `solver-cpu/src/operator.ts`, `core/src/checkpoint.ts`,
`core/src/index.ts` and the new `core/src/surface-policy.ts` changed (5 files, +325/−23).
Since `54352a3`, `runner/src/post-phase10-discovery.ts` also changed (12 lines).

## 8. Restore route per collection, and which steps need the NAS

Catalogue entries: `docs/nas-assets.json` lines 4017-4117 (`hil-front-forecast`) and 3509-3612
(`hil-exploration`). Both are `active`, `external-evidence`, immutable, permanent, serve `deny`,
restore status `tested`. Owner manifests:
`docs/nas-assets/manifests/hil-front-forecast/2026-11-26.json` (SHA-256 `912daa99…d0cf`, tree
`dfce5e1d…a81d`) and `docs/nas-assets/manifests/hil-exploration/2026-11-18.json` (`aaada23a…6e99`,
tree `d81aff1d…6e4a`). I rehashed both owner manifests, the roster, results.json and the sources
record on 2026-12-01, and each equals its recorded binding.

**hil-front-forecast@2026-11-26** (payload 8 files / 195,162,421 bytes; four groups holding 1,770
files / 1,894,674,993 bytes uncompressed). Record:
`docs/plans/hil-front-forecast-nov26-preservation.md` lines 42-48.

1. NAS: `npm.cmd run assets:restore -- --collection hil-front-forecast@2026-11-26 --to out/restores/hil-front-forecast-2026-11-26`
2. NAS: `npm.cmd run assets:verify-restored -- --collection hil-front-forecast@2026-11-26 --from out/restores/hil-front-forecast-2026-11-26`
   (this re-detects and revalidates the marked share: `scripts/nas-asset-restore.ts` lines
   144-157, 185-204; `scripts/nas-asset-legacy-restore-lib.ts` lines 1024-1038)
3. Local: `python docs/nas-assets/phase10-nov26/archives.py hil-front-forecast@2026-11-26 verify out/restores/hil-front-forecast-2026-11-26`
   (prints only). Do not use its `verify-restored` mode, which writes into
   `out/nas-save-hil-front-forecast-2026-11-26/` (lines 156-175).
4. Local: extract into a new empty directory only the three rows' members from
   `fw26-campaign-output.tar.gz` (188,787,325 bytes). No tracked extraction recipe exists. The
   plan says to extract only into separate empty directories (line 42).
5. Local: check the extracted bytes against the member index. Then check c025's pair against
   `later-ring-stage.json`, each `forecast/receipt.json` against results.json `receiptSha256`,
   and each `exit.json` against sources.json `exitSha256`.

An existing reader can re-derive the batches from the restored rows:
`node evidence/hil-front-forecast-2026-11-26/grade.mjs --campaign <dir>` (lines 1-4). It reads
`resume/latest.json`, the forecast and `events.jsonl`, so it needs whole row directories.

**hil-exploration@2026-11-18** (payload 10 files / 4,180,556,927 bytes; five groups holding
30,864 files / 40,981,993,170 bytes uncompressed). Record:
`docs/plans/hil-exploration-nov18-preservation.md` lines 86-92.

1. NAS: `npm.cmd run assets:restore -- --collection hil-exploration@2026-11-18 --to out/restores/hil-exploration-2026-11-18`
   (the catalogue's destination; the plan's prose also names `out/restores/hil-exploration-fresh`)
2. NAS: `npm.cmd run assets:verify-restored -- --collection hil-exploration@2026-11-18 --from out/restores/hil-exploration-2026-11-18`
3. Local: `python docs/nas-assets/manifests/hil-exploration/2026-11-18-verify-archives.py out/restores/hil-exploration-2026-11-18`
   (prints only; it reopens every member of all five archives)
4. Local: extract the three `resume/generation-*` directories from `ex18-campaign-output.tar.gz`
   into a new empty directory.
5. Local: check each `solver.bin` (bytes and SHA-256) and `manifest.json` (SHA-256) against the
   diagnosis.

Rules for both: the destination must be absent and below this worktree's `out/restores/`.
Restoring grants no resume or prune authority. Do not run `docs/nas-assets/phase10-nov26/preserve.mjs`
or `2026-11-18-preserve.mjs`: those are publication-transaction steps tied to the original
operation directories. `assets:verify` without `--full` does not need the NAS.

## 9. Traps for the protocol author

- Derived member paths. Confirm them in the member index after the restore, before any run.
- The second batch after each pause is not in any committed record. Read it from the restored
  `events.jsonl` before fixing test (ii)'s stop.
- Restored bytes are ignored local staging and are absent on a fresh checkout. No `solver-cpu`
  test imports `node:fs`. A Vitest case that skips when the restore is missing would pass
  vacuously. The WP1 precedent keeps file I/O in one harness `main.ts`. Decide where the (ii),
  (iii) and futureCheck-3 replays run and how their receipts are recorded.
- `runner/` may not route to the new modes (decision 0065 item 4). The row-to-`LKSolver` mapping
  the archived rows used lives in `runner/src/post-phase10-discovery.ts` (`FIXED`,
  `postPhase10DiscoveryRow`). The harness needs that mapping outside `runner/`; this is for the
  code map.
- `assets:audit` exits 1 on this share today for an unrelated reason, so it cannot serve as a
  mount check. Use the restore CLI's own share detection or `assets:verify --full`.
- At closeout the `out/restores/` copies duplicate immutable collections. Decision 0061 lets
  closeout reuse that coverage. WP3's new outputs still need their own preservation.

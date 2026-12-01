# WP3 protocol, role map-costs: what each test of decision 0065 item 9 costs, and what the cost rests on

Read-only survey, 2026-12-01, worktree at 3fc5a80. Nothing was run; every figure is read from a committed file or from file metadata and carries its source. Rule 11: every wall time below was measured under a different configuration than WP3's, so each is a non-transferable bound on order of magnitude, and the protocol should cost the first groups of each new-mode run (item 7) before it fixes N or a cap.

## 0. The one-paragraph answer

- Cost is set by the number of full relaxations, not by the number of updates. Between attachments a settled field needs about one sweep; after an attachment, a shell change or a hole fill it needs thousands.
- Per sweep on this host: 15.4 to 15.7 ns per active cell (WP1 rows). N64 hexPrism has about 190,000 active cells, so about 3 ms per sweep; N96 has about 650,000, so about 10 ms.
- Test (i): N = 10 groups is under an hour in every one of the six cases at N64. At 96 cubed the monopole event run is the marginal one. N = 20 is not safe at 96 cubed. The domain is not named in the record, so the protocol must name it.
- Test (ii): minutes per run. Test (iv): minutes, plus one optional hour-scale item (the v6 34-row table rerun). Test (iii): the expensive one, probably 0.3 to 2 hours per run at N64; it cannot be split, so it needs the item 7 cap.
- The solver-cpu floor in `runner/test/suite-integrity.test.ts` is 10 against 22 files present. It is stale, not tight. Raise it to the actual count plus the new files.

## 1. Host, concurrency, and item 7

Host (read now from Win32 queries): Intel Core Ultra 9 285K, 24 cores = 24 logical processors, 63.4 GiB (68,023,050,240 bytes), about 46.5 GiB free at the time of the query, C: has 2.94 TB free; four node processes were already running (the other session). PROGRESS.md line 52 says the same host; the former Ryzen host's figures do not transfer.

Measured throughput (capacity ladder, 2026-10-07, docs/plans/new-host-acceptance-and-capacity-2026-10-07.md, "Measured host budget"; N64, three-cycle workload, one rung of independent processes each):

| Processes | Rung wall (s) | Slowdown vs one |
|---:|---:|---:|
| 1 | 42.29 | 1.00 |
| 8 | 46.31 | 1.09 |
| 12 | 51.08 | 1.21 |
| 16 | 60.40 | 1.43 |
| 20 | 72.20 | 1.71 |

Recommended: 16 for N64; "larger domains and experimental rows remain unqualified". So wall times from a loaded run are 1.4 to 1.7 times a lone run. Memory is not the limit: peak RSS recorded for N64 to N96 rows is 0.31 to 0.61 GB each (hil-bld-growth-dynamics-oct21.md, costs table; phase-6-wp2-reconnaissance.md line 88, N96 0.30 GB), so even 40 processes fit in 63 GiB. Memory bandwidth and the 24 cores are. All WP3 runs are single-threaded node processes, scientifically independent (a case's mode run and its four defaults are separate trajectories), so they parallelize freely subject to the registered protocol. The other session builds solver-axi at the same time; schedule WP3 at 12 to 16 concurrent, and record actual concurrency and the exact launch command (AGENTS.md).

Decision 0065 item 7, verbatim in substance: a new-mode run expected to exceed an hour is split into independently terminal stages; one that cannot be, "such as each (iii) run", is costed on its first groups and runs uninterrupted under a registered wall cap of at most 24 hours, restarting from its start if interrupted. "Resume in a new mode needs a later record, a format recording the mode and a pause/resume witness." Consequences:

- A growth trajectory in a new mode cannot be paused. "Splitting" means separate terminal runs (for (i): one process per run, which the design already has), not checkpoints. If a single default run at fill-CFL 0.0125 to 1.5 T_N would pass an hour, the only lever is to lower N (or the domain), because the trajectory cannot be cut.
- Under (ii), the default-mode half (plain, restored from a default checkpoint) can use the ordinary complete-cycle resume; the accelerated half is restored through the construction-time argument item 4 describes and claims no resumed equality.
- The WP1 static rows used the harness's own field staging (`--chunk 2000`, kill-and-restart proof on `k1-ball12-a0p1`, evidence/phase10-known-answer-v1/resume-proof.json); item 7's hour rule was read as met for static rows. That reading does not extend to growth runs.
- A 24-hour run needs the host awake (a keep-awake request is available to the session); the first sequential v5 gate run was lost to an accidental shutdown (phase-2b-v5p-parallel-retry.md lines 26 to 40), and the Stage A recon lost a row to shutdowns three times (phase-6-wp2-reconnaissance.md line 85).
- The program-level ceiling is 1,500 core-hours with WP3 estimated at 100 (plan, "Budget and limits"). Everything in this map is far below that: see section 7.

## 2. Unit costs the estimates are built from

1. **Cost per active cell per sweep**, from evidence/phase10-known-answer-v1/rows/*.lattice.json, field `solver` and `relaxation` and `run.wallSeconds`, at roster concurrency 8 on a loaded host:
   - `k1-ball12-a1`: 398,601 active cells, 6,857 sweeps, 42.057 s: 6.13 ms per sweep, 15.4 ns per cell.
   - `k1-ball24-a0p01-k4`: 4,447,351 active cells, 50,888 sweeps, 3,559.5 s: 69.9 ms per sweep, 15.7 ns per cell.
   - `k1-ball6-a1`: 88,249 active cells, 2,760 sweeps, 3.765 s: 1.36 ms per sweep, 15.5 ns per cell.
   Stable to 2% across a 50-fold range of size, so a sweep count converts to wall time reliably on this host.
2. **Active cells of hexPrism**: 81 cubed with hexRadius 40 gives 398,601 = 81 x (3x40x41+1); the same formula for N64 (hexRadius 31) gives 64 x 2,977 = 190,528 before the shell; N96 (radius 47) gives 96 x 6,769 = 649,824. At 15.5 ns: about 2.95 ms per sweep at N64, about 10.1 ms at N96. The Phase 6 recon at N96 (phase-6-wp2-reconnaissance.md line 88: 587,206 sweeps in 10,472.8 s = 17.8 ms per sweep, an older host and older policy) is 1.8 times slower: a reminder that hosts differ.
3. **Cold relaxation sweeps.** Static solves from a uniform start: 2,760 sweeps (ball6, 49 cubed), 6,857 (ball12, 81 cubed), 50,888 (ball24 in 181 cubed). Sweeps rise as roughly the domain to the 2.5 power across the last two. The N64 witness (discovery-resume-2026-10-07/n64-receipt.json; capacity ladder row 1): three cycles at fill-CFL 0.05 in 42.3 s one process, including process start; so one cold N64 relaxation is of order 10 to 40 s.
4. **Production-runner N64 rows** (monopole-matched, v6, tolerance 1e-9/1e-7, to extent 29), from evidence/hil-pressure-check-2026-11-17/analysis-nov18.json (`cost.rows[].activeWallSeconds`, `rows[].terminal.cycle`), 20 workers on the host at once:
   - Pairs differing only in fill-CFL (pc17-hil-a, cycles about 2x the pc17-hil-b rows): `t4p5-f0p05-s8-phalf` 9.463 h at 6,670 cycles against `b-` 7.77 h at 3,448 cycles; `t5-f0p05-s8-phalf` 10.60 h at 6,843 against 8.09 h at 3,493; `t4p5-f0p1-s3-pdouble` 7.09 h at 5,762 against 5.43 h at 2,891.
   - Fit wall = A + B x cycles on those three pairs: B = 1.9, 2.7 and 2.1 s per extra cycle; A = 5.96, 5.47 and 3.76 h. I computed this decomposition; it is not a recorded quantity. Reading: roughly 4 to 6 hours of the row is the cost of attachments (full relaxations), and each additional default update costs about 2 s on average. The B figure includes the production runner's every-cycle checkpoint and event writes (4.4 MB solver state), which a harness need not pay, and it includes whatever monopole-lag re-relaxation each update needs. The split between those is not recorded anywhere I found.
   - The decision's own estimate is that a settled field needs about one sweep between attachments (item context, "The default step overshoots completion"); B = 2 s (about 700 sweeps equivalent at N64) is much larger than one sweep, so the cheap-update cost is the least-known number in this map. Test (i) harness will find out in its first minutes.
   - Whole-wave bound: the 13 fw26 rows (cycles to extent 29: 1,498 / 3,008 / 6,014 at fill-CFL 0.025 / 0.0125 / 0.00625 for the three N64 A rows, evidence/hil-front-forecast-2026-11-26/results.json) ran 14:14 to 20:57 Pacific on 2026-11-26 (hil-front-forecast-nov26.md, Steps), 6.7 h wall with 17 workers. No per-row wall time is stored for fw26 (I grepped results.json, README.md and the NAS manifests). The slowest row is therefore at most 6.7 h for at most 6,014+ cycles, i.e. at most about 4 s per cycle averaged, a bit under the pc17 fit.
5. **WP1/WP1b whole-roster costs** (evidence/phase10-known-answer-v1/roster.log, -balance-v1/roster.log): v6: 64 tasks (34 lattice rows, 30 references) in 3,560 s wall at concurrency 8, lattice rows 4.68 core-hours (notes.md line 51: 468,006 sweeps); critical path is `k1-ball24-a0p01-k4` at 3,560 s. v7: 33 tasks in 3,637 s wall at concurrency 8, same critical path; the plan's note that v7 needed about 5% more sweeps (plan line 727).

## 3. Test (i): event stepping, short cases on the canonical seed

Record text: "Short cases on the canonical seed, production kinetics, both policies, each under an hour: fixed-sigma at -5 C and -15 C, monopole-matched at -15 C. The mode runs to its Nth group ...; the default at fill-CFL 0.1, 0.05, 0.025 and 0.0125 to 1.5 times that time." Not stated: domain, far-field radius, sigmaInfinity, N. Those are protocol choices; costs below depend on the domain, so I give N64 and 96 cubed (the Phase 2b `gate2b` domain, plan phase-2b-v4-convergence-failure-and-v5.md, frozen controls, 96 cubed hexPrism, sigmaInfinity 0.002, fill-CFL 0.1, seed 19 sites).

**Run count.** 2 policies x 3 cases = 6 cases; each has 1 mode run + 4 default runs = 5 trajectories; 30 trajectories. The four defaults cost in proportion to their update counts, 1/c: (10 + 20 + 40 + 80)/80 = 1.875 times the c = 0.0125 default. So per case: c0125 default (the dominant one) plus 0.875 of it in the other three, plus the mode run.

**How many updates a default needs.** I know, from fw26, how many updates the default takes for the groups after the switch: at 4.375 s preparation, nine groups took ticks 113 to 218 (c = 0.025; 11.7 updates per group), 224 to 434 (c = 0.0125; 23.3), 448 to 868 (c = 0.00625; 46.7), so about 0.29 / c updates per group (results.json rows: `switchCycle`, pause ticks 218/434/868 from hil-front-forecast-nov26.md section A). That is for a 100-to-220-site crystal at -4.5 C with the early-only width option; the canonical 19-site seed at -5 and -15 C will differ, and the first group alone takes about 1/c updates (the fastest cell fills at c per update). Planning figure: N groups at c = 0.0125 over 1.5 T_N is 20 to 40 x N updates, i.e. 200 to 400 for N = 10, 400 to 800 for N = 20.

**Event mode updates per group.** Item 3 and Consequences: one step update, one zero-time topology update per hole-fill level, and under monopole-matched one or two far-field updates per group (the record's estimates, not measurements); each is followed by a relaxation after a topology or shell change. So per group: about 1 to 2 full relaxations at fixed sigma, 2 to 4 under monopole.

**Estimate.** R = one warm full relaxation: N64 5 to 25 s (cold about 10 to 40 s; warm after one attachment less), 96 cubed 30 to 120 s (190,000 vs 650,000 cells, sweeps about 6,000 or more: the interrupted v5 gate run was still unconverged after 6,144 sweeps at step 189, phase-2b-v5p-parallel-retry.md lines 34 to 36). Cheap default update c_u = 0.05 to 2 s (the 2 s is the B fit, which includes checkpoint I/O). Times at 12 to 16 concurrent (1.2 to 1.4 times a lone run), not re-scaled:

| Run | Formula | N = 10, N64 | N = 10, 96 cubed | N = 20, N64 | N = 20, 96 cubed |
|---|---|---|---|---|---|
| Default c = 0.0125, to 1.5 T_N | N x R + (20..40 N) x c_u | 1 to 15 min | 5 to 35 min | 2 to 30 min | 10 to 70 min |
| Mode, fixed sigma | N x (1..2) x R | 1 to 8 min | 5 to 40 min | 2 to 17 min | 10 to 80 min |
| Mode, monopole | N x (2..4) x R | 2 to 17 min | 10 to 80 min | 3 to 33 min | 20 to 160 min |
| Sum of defaults 0.1..0.0125 in one process | 1.875 x c0125 default | 2 to 28 min | 9 to 66 min | 4 to 56 min | 19 to 130 min |

Reading:
- Run each trajectory as its own process (a case is five independent processes), so "each under an hour" is per process; then N = 10 passes everywhere except possibly the 96 cubed monopole mode run (up to 80 min under my wide band), and N = 20 is safe only at N64.
- If the harness runs a case's four defaults in one process, the sum column applies and 96 cubed fails the hour at N = 10.
- Decision lever: N64 or smaller (cost falls roughly as cells x sweeps, about N^4.5; N48 is about 0.27 of N64). The test compares the mode against the default on the same domain; domain independence is not claimed, only for the monopole settling clause, which is a statement about the same two runs.
- Recommended N from cost alone: 10 (up to about 16 at N64). I would register a first-groups costing step (item 7) and let it set N inside that band; the unit costs above have a 5-fold spread.

**Parallel schedule.** 30 processes; at 16 concurrent that is two waves of at most an hour each (about 2 to 3 h wall), core-hours about 30 x 0.2 to 0.6 = 6 to 18 (N64, N = 10) or up to about 25 at 96 cubed. Memory about 10 to 20 GB.

**What this rests on, and what it does not.** Measured: per-cell-sweep cost; N64 production per-cycle averages; ratio of default updates per group from fw26. Estimated by the record, unmeasured: 1 to 2 extra relaxations per group for the monopole shell; one per hole-fill level. Unmeasured by anyone: the canonical seed's groups per update at -5 and -15 C, the cheap-update cost in a harness without checkpoint I/O, and sweeps for a warm relaxation after one attachment at either domain.

## 4. Test (ii): G3, accelerated relaxation, default stepping, three archived N64 rows

Rows `fw26-hil-a-s4p375-c025`, `-c0125`, `-c00625` from `hil-front-forecast@2026-11-26` (results.json). Each from its pause state through the second attachment batch after it; each run plain and accelerated: 6 runs. Facts used:

| Row | Switch cycle | Switch s | Pause tick (S) | Updates from pause to the next (tenth) group | Rows to extent 29 (cycle, sites) |
|---|---:|---:|---:|---:|---|
| c025 | 113 | 4.40566 | 218 | 16 | 1,492, 8,229 |
| c0125 | 224 | 4.38064 | 434 | 44 | 3,008, 8,253 |
| c00625 | 448 | 4.38236 | 868 | 83 | 6,014, 8,229 |

- The second batch after the pause is one more group interval: using the nine-group mean (11.7, 23.3, 46.7 updates) it lands about 28, 67 and 130 updates after the pause. That is my estimate; the archived events on NAS would give the exact tick but I did not open them.
- Each plain run then costs: restore (4.46 MB state, seconds; the NAS restore of the whole collection, 1,770 files / 1.89 GB, took 2 s at 04:59:37 to 04:59:39 UTC on 2026-11-27, hil-front-forecast-nov26-preservation.md) + two post-attachment full relaxations at N64 (5 to 25 s each) + 28 to 130 cheap updates (at most about 2 s each with the production writer, so at most 1 to 4 min) = about 1 to 6 minutes lone. Accelerated is at most that. All six runs together are minutes of wall and well under a core-hour.
- Wall-time ratio noise is the issue, not cost: G3's ratio is plain over accelerated wall time, and the ladder shows 1.2 to 1.7 times variation with load. Run each plain/accelerated pair at the same load (the same concurrency, both at once or alternately), and repeat the timing if the protocol wants an uncertainty. F7 is marked on the sweep ratio (10 to 30 a hit), which is load-independent, so there the sweep counts per relaxation are what matter and cost nothing extra.
- Limit on use: the speed-up is non-transferable beyond these three rows (plan, Budget and limits).
- The 3 default-mode paused states must be restored from the NAS collection (or from the local primary-checkout `out/` copies, which I did not open); the S minus 1 and S pair is what the forecast stage retained outside the rolling generations (hil-front-forecast-nov26.md, section A step 1).

## 5. Test (iii): event mode from the seed to the tenth post-switch group

Four runs: once switching exactly at 4.375 s, and once per archived row (c025, c0125, c00625) with the cutoff at that row's recorded `switchSeconds` (4.40566, 4.38064, 4.38236). Event mode, plain relaxation, N64, -4.5 C, v6, monopole-matched, early-only width option of decision 0059, M1, seed radius 2 (19 sites), seed thickness 1, width 3.

- **How long the archived rows took to get there:** not recorded per row in any tracked file. What is recorded: the default reaches the tenth group at tick 218+16 = 234 (c025), 434+44 = 478 (c0125), 868+83 = 951 (c00625), about 224 / 448 / 868 ticks at the switch, with 103 occupied sites at the switch and 223 after nine groups, so the early part of every row is at most 16 minutes of B-type cost (951 x 2 s = 32 min for c00625) plus attachment relaxations. Estimate: about 20 to 60 min for the archived rows to the tenth group, with 20 workers (derived from the A + B fit; the group count to the tenth group is not recorded, so treat as a guess).
- **Event mode cost:** groups to the tenth post-switch group = groups before the switch + 10. Groups before the switch are not recorded (the crystal grows from 19 to 103 sites; in 6 to 24 site groups that is tens of groups). Assume 25 to 40 groups total. Updates per group about 4 to 6 (item 3 plus the far-field iteration; the record estimates "one or two per group for the monopole shell and one per hole-fill level"), so about 100 to 240 updates, of which most need a full or half-full relaxation: about 70 to 150 relaxations at 5 to 25 s each, with 16 concurrent about 1.2 to 1.4 times that. Result: about 6 to 60 minutes lone, 0.1 to 1.5 hours loaded; the upper end exceeds an hour, which is why the record puts (iii) in the "cannot be split" class.
- Four processes, 4 core-hours at most; memory 2 GB. Cap suggestion for the protocol to choose: item 7 allows at most 24 h; on this evidence a cap of a few hours already has 2 to 4 times margin. I do not know the right number. Running the first groups before registering the cap is what item 7 asks.
- The c00625 row has a pass rule (matched order or K5 waits for the maker), so it is the one whose run must complete; the rest is "reported".

## 6. Test (iv): the zero-crossing completion, v6 only

The first four `futureChecks` of evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json:

- The three retained checkpoints exist locally right now. I checked file sizes only, on the exact `solver.bin` paths in the diagnosis: 4,460,177 / 4,460,185 / 4,461,881 bytes, matching the recorded bytes. The collection also exists on NAS as `hil-exploration@2026-11-18` (30,635 regular files, 40,788,069,904 bytes, five gzip tars: hil-exploration-nov18-preservation.md lines 41 to 45). If the harness must restore from NAS rather than the local primary-checkout copy, extracting three members from a gzip tar means streaming the archive that holds them; that restore is the only part of (iv) whose cost I cannot bound (a gzip stream over many GB, plausibly tens of minutes).
- Replay costs: the option-off control throws in 1.05, 1.34 and 1.56 s measured (`replayWallSeconds`, ticks 621, 652, 1275; row ids ex18-hil-a-t4p5-f0p05-pdouble-r2-h1-w3-s16, ex18-hil-a-t5-f0p05-pdouble-r2-h1-w3-s12, ex18-hil-a-t5-f0p1-pdouble-r2-h1-w3-s6). With the option on, the failing relaxation completes and the next cycle runs: two full N64 relaxations, about 10 to 60 s total per row, so under 5 minutes for all three.
- The scalar regression and the residual-too-large control (4 x Number.MIN_VALUE at dx/X_0 7 or more, test coefficient) are millisecond unit tests.
- The one expensive clause is "with it on, existing suites and the v6 34-row table stay bit-identical". If that means rerunning the WP1 table with the option on: 32 lattice rows in the roster log sum to 4.68 core-hours (17,929 s for all 64 tasks including references, evidence/phase10-known-answer-v1/roster.log); the critical path is 3,560 s (`k1-ball24-a0p01-k4`, 50,888 sweeps), so about one hour wall at concurrency 8 or more, and that single row is at the edge of item 7's hour. Cheaper readings: rows up to 300 s are 20 rows summing 1,311 s (about 22 core-minutes), rows up to 900 s are 27 rows summing 4,148 s. A reading that rests on the existing `known-answer.test.ts` (35 tests, 9.6 s in the c47bf12 full-suite log) covers only what those tests pin; I did not open them. The protocol should say which reading it adopts. I note that where the solve succeeds today nothing changes by construction (item 8), so the full-table rerun is a belt-and-braces check whose cost is an hour of wall, not of effort.
- The record's own forecast F33 (85%) is that all three checkpoints complete.

## 7. Core-hour roll-up (rough, for the plan's 100 core-hour estimate for WP3)

| Item | Core-hours (loaded) |
|---|---:|
| (i) 30 trajectories, N = 10, N64 | 6 to 18 |
| (i) same at 96 cubed | up to about 25 to 40 |
| (ii) 6 runs | under 1 |
| (iii) 4 runs | 1 to 6 |
| (iv) replays | under 1; plus 4.7 if the full table is rerun |
| Exact `npm test` once | about 0.4 (one worker) |
| Total | about 10 to 50, within the plan's 100 |

## 8. Test inventory and floors (where WP3's files go)

**Test runner:** `vitest.config.ts` includes six globs: `core/test`, `solver-cpu/test`, `solver-gpu/test`, `solver-axi/test`, `runner/test`, `app/test`, each `**/*.test.ts`; `pool: "threads"`, `maxWorkers: 1`, `fileParallelism: false`, `testTimeout: 120_000`. New files in `solver-cpu/test/` are picked up with no config change. The `verification/` tree is not a vitest include; its tests live in `solver-cpu/test` (for example `known-answer.test.ts` imports `../../verification/known-answer/reference.ts`), so a WP3 harness under `verification/` gets its tests in `solver-cpu/test/` too.

**Current files** (counted by `find ... -name "*.test.ts"` in this worktree): core 10, solver-cpu 22, solver-gpu 10, solver-axi 8, runner 188, app 37.

**solver-cpu/test (22 files)**, with last full-suite times (evidence/phase10-known-answer-balance-v1/npm-test-c47bf12.log, 267 files, 3,315 tests, 23 skipped, 1,125.23 s Duration, tests 1,054.39 s): monopole-far-field 93.1 s (10 tests), lk-hole-filling 31.2 s (9), lk-balance-policy 26.5 s (60), lk-solver 24.3 s (41), prepared-kinetics 16.7 s (35), lk-facet-dips 15.0 s (8), lk-resume 13.6 s (16), known-answer 9.6 s (35), discovery-resume 5.9 s (22), lk-basal-width 5.6 s (12), known-answer-balance 5.0 s (28), gg-solver 3.5 s (15), surface-cycle-hardening 1.4 s (18), timeline-environment 0.74 s (10), and eight files under 0.3 s each: phase6-ablation-arm, diffusion, operator, gg-plus-solver, dirichlet, lk-balance-policy-negative-controls, lk-cycle-phase, spherical-reference.

**Candidate homes for WP3 tests** (names are mine, for the protocol to choose): new files in `solver-cpu/test/` for the event update, the accelerated sweep wrapper, the relaxation-does-not-read-`f` check, the unit cases listed under "Checks that the code is the rule", the mode fields in the output records, and the (iv) scalar and replay cases. The "named LK, monopole, hole-filling and balance-policy cases in each mode" are re-runs of the four slowest existing files (93 + 31 + 27 + 24 = 175 s) per mode; for event, accelerated and one combination that is roughly 350 to 525 s added to the serial suite, bringing exact `npm test` from about 1,125 s to about 1,500 to 1,700 s (25 to 28 min); Rule 6 requires telling the maker before it starts because it exceeds five minutes. The record also requires "every existing test unmodified under exact `npm test`". The test that mode fields are missing fails and that tables refuse mixed modes may sit in `runner/test/` if the table code is in `runner/` (not checked), and a `runner/test` negative test that the runner has no route to the new options (item 4: "runner/ has no route to them") belongs there too.

**Floors** (`runner/test/suite-integrity.test.ts`, `REGISTERED_SUITES`, lines 27 to 38 at HEAD; the working tree changes only the solver-axi row from 7 to 8, which is the other session's):

| Suite | Floor now | Files present | Moves for WP3? |
|---|---:|---:|---|
| core/test | 7 | 10 | Only if WP3 adds a core test (event-mode fields in a codec are not planned; "no checkpoint format records a mode"). Probably not. |
| solver-cpu/test | 10 | 22 | Yes: raise to 22 plus the number of files added (the file's own comment, "Raising the floor on add is the point"). It is already 12 behind, so the honest edit sets it to the actual count plus the new files, not 11 more than 10. |
| solver-gpu/test | 9 | 10 | No (GPU out of scope, item 6). |
| solver-axi/test | 7 (HEAD), 8 (dirty tree) | 8 | No; another session's edit. A WP3 commit must not take it. |
| runner/test | 81 | 188 | Only if a runner test is added; same stale gap of 107. |
| app/test | 20 | 37 | No. |

Also: the same test file pins `main.ts` mentions none of `testAlphaOverride`, `testExtraSeedSites`, `testMode`; WP3's new options must not appear in `runner/src/main.ts` either (the decision says the runner has no route; the check only reads `main.ts`, so the harness's place outside `runner/` is kept by review, as plan line 292 says). Item 1 allows test hooks with the new modes only in unit tests under `solver-cpu/test/` and decision 0063 item 4's harness (K5); (i) to (iii) use production kinetics.

## 9. Open items the protocol must decide that change these costs

1. Domain and far-field radius for test (i) (N64? N96 as gate2b? smaller?), sigmaInfinity per case, N. Cost grows about as the domain to the 4.5 power; N and the domain trade against the hour.
2. Whether one process runs a case's four defaults or each runs alone (factor 1.875 in the longest process).
3. Whether (iv)'s "34-row table bit-identical" is rerun in full (about an hour wall, 4.7 core-hours), by a cheap subset, or by existing tests.
4. The wall cap for each (iii) run (item 7 says at most 24 h) and how the harness records actual concurrency and the launch command.
5. Whether the harness writes per-update checkpoints (about 2 s per cycle in the production runner, probably most of the cheap-update cost); a harness without them makes the default runs cheaper than my table.
6. Unmeasured: warm-relaxation sweeps after one attachment at N64 and N96; the canonical seed's updates per group at -5 and -15 C; the group count before the switch in the fw26 rows (the NAS events have it; I did not open them).

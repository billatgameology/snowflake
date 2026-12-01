# V5 code map: the seams the brief's items 3, 9 and 11 need

Mapper: a Claude Opus 5.5 subagent of the session, 2026-12-01, read-only for the repository.
Worktree `C:\Users\biao3\Documents\GitHub\snowflake\.claude\worktrees\phase10-two-month-kickoff-2a4432`,
branch `claude/phase10-two-month-kickoff-2a4432`. Locators are `file:line` at HEAD `1e8e876` as asked.
`solver-cpu` files were read only through `git show 1e8e876:<path>` (copies in
`scratchpad\v5-protocol\map-work\head\`); everything else was read from the tree after
`git diff --quiet HEAD` showed `solver-axi`, `verification`, `runner`, `evidence`, `core`,
`vitest.config.ts`, `tsconfig.json`, `package.json` and `scripts` clean.

**HEAD moved while mapping:** `a59f362` ("Add WP3 accelerated relaxation") landed. It touches only
`solver-cpu/src/lk-solver.ts` (+316/-29), `solver-cpu/test/lk-oracle-modes.test.ts` and a new
`solver-cpu/test/lk-oracle-modes-suites.test.ts`. Every non-`solver-cpu` locator below holds at
`a59f362`. In `lk-solver.ts` the class body moved by +251 lines (e.g. `modeRecord` 1328 -> 1584,
`relaxField` 2569 -> 2833, `advanceSurface` 2701 -> 2997, `boundaryState` 3218 -> 3514,
`balanceBoundaryState` 3269 -> 3565; `LKModeRecord` 123 -> 126, `LKSolverOptions` 156 -> 159). Its
plain-relaxation path only gains branches guarded by `relaxationMode === "accelerated"` (diff in
`map-work\lk-solver-1e8e876-a59f362.diff`). At the end of mapping the tracked tree was clean and
another session's untracked `evidence/phase10-axisymmetric-v4/` had appeared (V4's registration in
progress; not read).

Executed (scratch only, both read-only for the repository): `map-work\record-sizes.mjs` (probe record
sizes, log `record-sizes.log`) and `map-work\rule7-scan-v5.mjs` (the lint's matcher over the probe
folder, log `rule7-scan-v5.log`). Nothing in the repository was edited, staged or run.

---

## 1. solver-axi growth: a start fill on boundary cells (brief item 11)

### 1.1 Today

- `GrowthProblem` (`solver-axi/src/growth.ts:52-61`): `grid`, `filled`, `arm`, `conditions`, `outer`,
  `endRadiusFactor`. No fill input.
- `growCrystal` (`growth.ts:207-413`) allocates the fill itself: `const fill = new Float64Array(n);`
  (`growth.ts:221`). There is no way to pass a start fill; the probe wrote its own loop for this
  (`v5-probe/v5lib.mts:489-504`).
- Everything that reads the partial fill is in `growth.ts` (grep over `solver-axi/src`): `operator.ts`,
  `newton.ts`, `pcg.ts`, `steady.ts`, `kinetics.ts`, `body.ts` never read it, so a start fill cannot
  change any field solve (the oracle has the same property: `lk-oracle-modes.test.ts:355-412` at
  `1e8e876`, "relaxation does not read the fill array").
- Reads of `fill` in `growth.ts`, in loop order:
  - `startVolumeHalf` sums `operator.volume` over **filled cells only** (`230-232`); `startRadiusM`,
    `targetRadiusM`, `targetVolumeHalf` follow from it (`233-235`).
  - each event's `partialHalf = partialVolume(operator, fill)` (`273`; `partialVolume` at `196-204`),
    recorded as `partialVolumeHalfM3` (`286`, `327`, `380`); event 0 is always 0 today.
  - `toComplete = ((1 - fill[p]) * cIce * V) / uptake` (`306`): a start fill shortens the first steps.
  - `massNow = completedVolumeHalf + partialHalf` (`313`), used by the radius rule (`316-333`).
  - `reached[p] = fill[p] + uptake*step/(cIce V)` (`343`); completions and credits (`355-369`).
  - `finalPartial = partialVolume(operator, fill)` (`388`) and the ledger
    `imbalance = completed + finalPartial - credits - (startVolumeHalf + suppliedHalf)` (`389`),
    `imbalanceOverStart = imbalance / startVolumeHalf` (`410`).
  - `final.fill` (`403`) goes into every growth row's field file (`verification/axisymmetric/table.ts:575`, `2336`).
- `GrowthLedger` (`growth.ts:122-132`) has six keys. Both harness assemblers copy it whole:
  `ledger: { ...result.ledger }` (`table.ts:631` V1-V3, `table.ts:2412` V1b).
- Exports: `solver-axi/src/index.ts:122-133` (`AXI_COMPLETION_FILL`, `growCrystal` and the growth types).

### 1.2 Smallest opt-in change (absent = today's zeros and today's bytes)

1. `GrowthProblem` gains `readonly initialFill?: Float64Array` (one value per cell). If V4's end-time
   sibling takes its own problem type (V4 final protocol item 1, `v4-protocol/drafter/protocol-final.md:108`:
   "a sibling export that grows to an end time with readouts; it shares `growCrystal`'s stepping"),
   the field goes on the shared base so both entries see it.
2. Validation, only when present and after the occupancy-length check (`growth.ts:214`, so the
   pinned messages keep their order): length `n`; every value finite with `0 <= f < AXI_COMPLETION_FILL`
   (`1 - 1e-12`, `growth.ts:47`; an `f` at or above it would complete at the first event, and exactly
   1 makes `earliest` zero and throws at `309-311`); zero on filled cells; nonzero only on cells with
   a crystal face of the start crystal (`crystalFaceMask(...) !== 0`, `body.ts:73-87`, or
   `operator.crystalFaces[p] !== 0` once the operator exists at `229`). A fill on a cell without a
   face never advances (rate 0, `299-301`) and would sit in every partial sum.
3. Copy: line 221 becomes "copy of `initialFill`, else `new Float64Array(n)`".
4. Ledger: `initialPartialHalf = partialVolume(operator, fill)` after line 229 (exactly `+0` when
   absent: the sum starts at 0 and adds nothing), and line 389's start term becomes
   `startVolumeHalf + initialPartialHalf + suppliedHalf`. With `+0` this is bit-identical
   (`x + 0 === x` for finite `x > 0`). Keep the denominator at `410` or name the new one in the
   protocol (V1b check 8 says "to 1e-12 of the start volume").
5. Record: add an `initialPartialVolumeHalfM3` (or similar) to the ledger **only when present**
   (conditional spread). An always-present key would change every V1-V3 and V1b row record's JSON
   through `{ ...result.ledger }` (`table.ts:631`, `2412`); check 11 would not notice, because it
   compares field digests only (`checks.ts:1114-1155`).
6. Radius rule: `startRadiusM` (`233`) excludes the start fill, while `massNow` (`313`) includes it.
   Either refuse `initialFill` under the radius rule by name (one line; `growCrystal`'s meaning stays
   exactly V1-V3's) or define R0 from the start mass. V5 uses only V4's end time, so refusing costs
   nothing.
7. Everything else follows unchanged: the first event's `partialVolumeHalfM3` is the start fill's
   volume; `toComplete`, `reached`, completions, credits, V4's cut and readouts all include it.
   No new module, so the import audit's module list needs nothing (`solver-axi/test/import-boundary.test.ts:27-29`).

The probe's equivalent, for the tests' expectations: start term `startVolumeHalf + initialPartialHalf`
in the readouts (`v5lib.mts:668`) and in the ledger (`v5lib.mts:774`, reported as `startTotalM3`,
`805`); top-up range check `[0, 1)` (`v5lib.mts:499`). Its imbalance over the start volume stayed
below 4.0e-14 on all 291 solver-axi runs (`v5-probe/axi-checks.log`).

### 1.3 V4's end time, which V5 reuses

V4 final protocol (`protocol-final.md:135`): the step whose earliest completion would reach or pass
`t_end` (`earliest >= t_end - time`, the probe's test) is cut at `t_end`; every boundary cell's fill
advances over the remaining time in the step's own arithmetic, no cell completes, the cut's supply
enters the ledger, a fill rounding would take above one is held at one and counted. Readouts advance a
copy. V5's end time is `t2 - t1` from the oracle row (the probe: `tEndS: t2 - t1`,
`v5-probe/compare.mts:156`; cut at `v5lib.mts:680-689`). The V5 change therefore lands in the loop V4
shares between `growCrystal` and its sibling (today `growth.ts:221` and `389`), and V5 is built after
V4's code is committed (brief item 11). V4 check 8 (`protocol-final.md:202`) already lets a fill at or
above `1 - 1e-12` stay partial at the end time.

### 1.4 What V1b's check 8 needs to include a start fill

- `harnessLedger` (`verification/axisymmetric/checks.ts:834-867`): `start` = volumes of `startCells`
  only (`845`); identity `(completed + partial - credits - (start + supplied)) / start` (`865`);
  supply counted only for `converged && !reachesTarget` events (`857`; V4 adds the cut's supply). It
  needs one optional input, the start fill's volume recomputed with the copy's volumes, added to the
  start term. Callers: V1-V3 `table.ts:1523`, V1b `table.ts:2957`; passing nothing keeps their values.
- `check8Growth` (`checks.ts:876-918`) checks the final fills (`887-892`: in `[0,1]`, only on boundary
  cells, none at or above `1 - 1e-12`) and event order. A start-fill check (on start-crystal boundary
  cells by the copy's `harnessCrystalFaces`, `checks.ts:197-205`, value in `[0, 1 - 1e-12)`) belongs
  in V5's check S or in a V5 branch of check 8.
- The row must publish what the table needs to recompute the start: the floor cylinder (cells or
  integer radius and half-thickness), the top-up fraction and the oracle row it came from. With a
  uniform fraction the harness rebuilds the fill from its own face test; no fill array needs
  publishing (the field file can still carry it).
- The harness `disc` body is the probe's floor cylinder exactly: `insideNominalBody` uses strict `<`
  on centres (`shapes.ts:26-27`), so integer `radiusCells = floor(R/h + 1e-9)` and
  `halfThicknessCells = floor(c/h + 1e-9)` (the probe's rule, `v5lib.mts:449-452`) give the same cells.
  Note the probe's `+ 1e-9` in the floor: the protocol should state it.
- Event 0's recorded `partialVolumeHalfM3` equals the start fill's volume; a V5 identity check can tie
  the trajectory to the published start with it.

### 1.5 Existing tests and committed digests

With the change opt-in as above, no committed field digest can move and no existing test needs an
edit. What would break it:

- Field digests: the 46 V1-V3 rows (`evidence/phase10-axisymmetric-v1/rows/<id>.row.json`, key
  `field.sha256`) and the 20 V1b rows (`evidence/phase10-axisymmetric-v1b/rows/`), and V4's 13 once
  committed. Any change to the arithmetic of `growth.ts:248-386` (a reordered sum, an always-applied
  copy loop that changes order, the ledger) would move growth-row digests. Check 11 is the guard
  (`checks.ts:1114-1155`; `main.ts:381-410` reads the committed digests).
- `solver-axi/test/growth.test.ts:229-233` pins the messages /end radius factor/, /start crystal is
  empty/, /occupancy/; `164-227` mocks `pcg.ts` and expects exactly 3 `solvePcg` calls for
  `v1g-16-a0p1` (`188`), so no extra solve may appear on the linear path; `124-149` recomputes the
  ledger from start cells only (passes unchanged when absent).
- `solver-axi/test/newton.test.ts:634-672`: `growCrystal` uniform-facet, 58 events, +5.1968%.
- Row records (not digests): an always-present ledger key changes them (1.2 item 5).
- Check 11 scope is a protocol choice: V1b reran 46 rows (about 147 s), V4 reruns 46 + 20 (about 7 min,
  `protocol-final.md:204`, `214`). Adding V4's 13 rows costs about 1.4 core-hours by V4's own
  estimate (`protocol-final.md:214`); its nine coarse rows (0.4 to 0.1 µm) cost a few minutes.

---

## 2. The oracle side (brief items 3 and 9, checks O1 to O5)

### 2.1 Construction: the probe's options against the committed API

The probe builds `new cpu.LKSolver(options)` (`v5-probe/oracle.mts:50-71`) with exactly:
`surfacePolicy` (v7 `balance-hv-facet-v7` or v6 `aggregate-hv-g1h1-v6`), `dims` N^3, `tempC`,
`sigmaInfinity`, `dxUm` 0.35, `pressurePa` 101325, `paramSet` "M1", `cflFill` 0.1 (0.05), `relaxTol`
1e-9, `divTol` 1e-7, `relaxMaxSweeps` 200000, `rngSeed` 1, `noiseEpsilon` 0, `domain` "hexPrism",
`farField` "monopole-matched", `seedRadius` 2, `seedThickness` 1, `center` `domainCenter(dims)`.
No `testMode`, `testAlphaOverride`, `testExtraSeedSites`, no mode option. `spec.json` of each run
records these options (`oracle.mts:77-92`).

`LKSolverOptions` at `1e8e876`: `solver-cpu/src/lk-solver.ts:156-237`; defaults in the ordinary
constructor branch `958-986` and the seed at `1258-1266`:

| Option | Default | Probe | Trap |
|---|---|---|---|
| `paramSet` | `"CAK_A1"` (`959`) | `"M1"` | must be explicit |
| `divTol` | `1e-6` (`983`) | `1e-7` | must be explicit |
| `farField` | `"dirichlet"` (`975`) | `"monopole-matched"` | must be explicit |
| `pressurePa` | 101325 (`958`) | 101325 | |
| `cflFill` | 0.1 (`969`) | 0.1 / 0.05 | explicit is fine in fill-CFL stepping; refused only in the event mode (`492-497`, `1086`) |
| `relaxTol`, `relaxMaxSweeps`, `noiseEpsilon`, `domain` | 1e-9, 200000, 0, hexPrism (`970-974`) | same | |
| `rngSeed` | required (`198`, `972`) | 1 | |
| `center` | `domainCenter(dims)` (`976`) | same, explicit | |
| `seedRadius` / `seedThickness` | 2 / 1 (`1258-1260`) | 2 / 1 | 19 sites (`attachedCount` after construction; probe `spec.json` `seedSites` 19) |
| `steppingMode` / `relaxationMode` / `boundaryZeroCrossing` | `"fill-cfl"` / `"plain"` / `"throw"` (`984-986`) | absent | record them, do not pass them |

The R26 guard throws first if a hook is set without `testMode: true` (`995-1005`); the WP3 refusals
follow the ordinary checks (`1075-1087`, `refuseInadmissibleOracleModes` `448-499`).

### 2.2 The loop and each reading

The probe's loop (`oracle.mts:166-260`) is relax, read, advance, record, which is the discovery
runner's shape (`runner/src/post-phase10-discovery.ts:922-1174`).

| Probe reading (`oracle.mts`) | Committed API at `1e8e876` | Discovery runner |
|---|---|---|
| `relaxField()` (`168`); stop "unconverged" (`171-175`) | `relaxField(onProgress?)` `2569-2691` returns `RelaxationReport` (`solver-cpu/src/operator.ts:11-49`; built at `lk-solver.ts:2664-2676`): `sweeps`, `converged` (residual < relaxTol AND divergence < divTol with a clamped shell, `2661-2663`), `residual`, `divergenceResidual`, `shellClampDiagnostic`, `surfaceExchangeDiagnostic`, `smootherDriftDiagnostic`, `minLocalSurfaceExchangeDiagnostic` | `924-954`, `validateLKStepEvidence` (`runner/src/gate2b-validation.ts:240-`) |
| zero-crossing / boundary-solve throw (caught as "solver-error", `261-264`) | v6: "aggregate boundary solve did not converge" (`2135-2137`); v7: "balance boundary solve did not converge" (`2192-2194`); `relaxField` rethrows and leaves the state "incomplete" (`2684-2690`) | caught as "solver-error" (`1175-1181`) |
| attached count (`206`) | public field `attachedCount` (`685`) | `1117` |
| partial fill: `Σ f[x]` over `boundaryCells()` in list order (`184-185`) | `f` (`621`, public array, f = 1 on attached cells, `attachCell` `1847-1876`); `boundaryCells()` (`3209-3211`) returns the live internal list | `fill: solver.f[index]` (`966`, `997`) |
| geometric mass `attachedBefore + partial` (`205-207`), time `simTimeSeconds` before the update (`205`) | `simTimeSeconds` (`617`); `tick` getter (`1283-1285`, counts updates, `2713`) | `957`, `1121` |
| kinetic-demand rate: v7 `balanceBoundaryState(x)` -> `facetArea*alphaHKBoundary*vKinMS*sigmaBoundary/dxM` (`191-194`); v6 `boundaryState(x)` -> `alphaHKBoundary*vKinMS*sigmaBoundary/dxM` (`196-198`); `facetClassOf` (`186`) | `balanceBoundaryState` `3269-3294` (v7 only, after an accepted relaxation); `boundaryState` `3218-3260` (aggregate only, **throws under v7**, `3230-3237`); `facetClassOf` `1888-1890`; `vKinMS` `1291`; the solver's own fill rate `2735-2744` | `summarizeBoundary` `500-` calls `boundaryState` (`529`), so it cannot run v7 |
| `fillLedger`, `clipped`, `holeDeficit` (`231-233`, read after the update) | public `fillLedger` (`695`), `saturationClippedFill` (`701`), `holeFillDeficit` (`697`), `holeFillCountTotal` (`614`); `ledger()` `3124-3155` | read before and after the update and both written (`1005-1007`, `1122-1130`) |
| `advanceSurface()` (`209`) | `2701-2720` (needs state "ready"), default update `advanceSurfaceUpdate` `2722-2844`; `SurfaceReport` (`operator.ts:51-65`): `attachedNow`, `maxKineticFillIncrement`, `holeFillCount`, `deltaTimeSeconds`, `stalled`, `skippedUnconverged` | `1008-1043` |
| cells attached this update (`210`) | `lastAttached` (`686`, set `2827`) | `1045` |
| contact stop (`235`, `256`) | `domainContact()` `3190-3197` (65% guard, `DOMAIN_CONTACT_FRACTION` `core/src/metrics.ts:581`) | `1165` |
| layer stop and shape: `zLayers`, `rCentral`, `nCentral` from the attached set (`98-150`) with `core.coordsOf`, `core.hexDistance`, `core.domainCenter` | no solver accessor for z layers or the central layer; `a` (`619`) public; `largestExtent()` `3200-3203`; core `latticeExtents(a, dims).zExtent` (`core/src/metrics.ts:159-179`) | `latticeExtents` (`1050`), `aspectRatio` (`1048`) |
| sweeps, residual, divergence (`216-219`) | `RelaxationReport` above; `lastRelaxation` (`702`) | `relaxation` written whole (`1093`) |
| seed and derived scales (`74-75`, `86`) | `vKinMS` (`1291`), `x0M` (`1295`), `mIceLedger` (`1299`), `hexRadius`, `zHalfExtent`, `activeCellCount` (`675-677`) | |

Notes:

- Geometric mass and its order: the probe sums `f` over `boundaryCells()` in list order from 0, then
  adds to `attachedCount`. Item 7's bit-for-bit agreement needs exactly this order. Every unattached
  cell with `f > 0` is in that list (a boundary cell leaves it only by attaching, `1878-1886`), so the
  sum equals `Σ f - attachedCount` over all cells in exact arithmetic but not in float64.
- Demand rate: for v6 the probe's expression is the solver's in the same order (`2742-2743`); for v7
  the probe multiplies `facetArea*alphaHK*vKin*sigma_b` left to right, the solver forms
  `facetArea * (alphaHK*vKin*sigma_b)` (`2739-2740`), so the probe's v7 rate is not bitwise the
  solver's. It is reported only; the demand integral comes from the ledgers, which are exact.
- Demand integral: `seed + fillLedger + saturationClippedFill` at an update's start. The probe takes
  it from the previous record (`compare.mts:63-69`, `oraclecmp.mts:13-21`). Recording the ledgers
  before each update (as the discovery runner does, `1005-1007`) gives it directly and pairs it with
  the mass for O1.
- O1's identity (attached + partial = seed + fillLedger + holeFillDeficit) holds to rounding: e2 ends at
  4027.3612656492546 against 4027.3612656490914 sites (`runs/e2-v7-m8-s10-n48/result.json`), 4.1e-14
  relative. The probe's per-update records pair mass-before with ledgers-after, so O1 per update needs
  the previous record's ledgers or a record taken at one instant.
- Shape at `t1`: `compare.mts:80-81` recovers `nCentral` by rounding `centralFill * (3r^2+3r+1)`.
  Publish `nCentral` directly. `c = zLayers * dx / 2` counts end layers that hold only corner nuclei
  (summary section 7).
- The 17-layer cap is the driver's own test on the attached set; the solver has no z-layer accessor.
- Readings that need the boundary states must be taken between `relaxField` and `advanceSurface`
  (state "ready", `3238-3240`, `3278-3280`).

### 2.3 What WP3's committed commits added, and what V5 records

`218f0e0` (option seams, refusals, mode record, zero-crossing completion) and `1e8e876` (event update):

- Types: `LKSteppingMode` "fill-cfl" | "event" (`100`), `LKRelaxationMode` "plain" | "accelerated"
  (`102`), `LKBoundaryZeroCrossing` "throw" | "complete" (`104`), `LKUpdateKind` (`106`).
- Options (`176-185`): `steppingMode?`, `relaxationMode?`, `boundaryZeroCrossing?`. Defaults
  "fill-cfl", "plain", "throw" (`984-986`). Readonly fields with no setter (`584-587`).
- Refusals (`448-499`): event and accelerated admitted under v6 and v7 only; the completion under v6
  only (v7 refuses it); none with facet dips or either hole-filling value; the event mode refuses
  noise above 0 and an explicit `cflFill`; timeline events in the event mode refused
  (`1598`, `1615`); unknown values refused by name.
- Record: `modeRecord()` (`1328-1347`) returns a frozen `LKModeRecord` (`123-154`) of 15 keys:
  `steppingMode`, `relaxationMode`, `boundaryZeroCrossing`, `cflFill` (the number, or
  "not-applicable" in the event mode), `zeroTimeTopologyUpdates`, `farFieldUpdates`,
  `zeroCrossingCompletions`, `lastUpdateKind`, `lastUpdateFillStepSeconds`,
  `lastUpdateShellTargetDifference`, `lastRelaxationExtrapolations`, `lastRelaxationRestarts`,
  `lastRelaxationExtrapolationMilliseconds` (wall clock; "no result, criterion or bitwise comparison
  may read it", `150`), `lastRelaxationZeroCrossingCompletionsFinalSweep`,
  `lastRelaxationZeroCrossingCompletionsAllSweeps`. The key list is pinned in
  `solver-cpu/test/lk-oracle-modes.test.ts:57-73`.
- The default update now also writes `lastUpdateKind = "fill-cfl"` and `lastUpdateFillStepSeconds =
  deltaTime` (`2832-2834`); `RelaxationReport` and `SurfaceReport` gain no key in any mode
  (`lk-oracle-modes.test.ts:283-319`, which also shows `lastUpdateKind` "fill-cfl" after a default
  update under v6 and v7).
- Exports: `exportDiscoveryResumeState` (`1375-1376`) and `resumeStateV3` (`1435-1436`) refuse a
  non-default mode by name (`refuseOracleModesInExport`, `1353-1372`). V5 writes neither.
- Dispatch: `advanceSurface` picks `advanceEventUpdate` (`2879-`) only in the event mode (`2711-2712`).

So for O4 a V5 oracle row records, from `modeRecord()` read at the start and at the stop:
`steppingMode` "fill-cfl", `relaxationMode` "plain", `boundaryZeroCrossing` "throw", `cflFill` equal to
the row's registered value (0.1 or 0.05), the three counts 0 and `lastUpdateKind` "fill-cfl". The cfl
0.05 row is the same mode as the cfl 0.1 rows: decision 0063 item 5 is about stepping and relaxation
modes, and `cflFill` is a parameter of the default mode. WP3's own harness rule is the model: "Every
harness record and table carries the three mode values and the three counts; a record missing one is
refused by name ... a table refuses mixed modes" (plan `1032-1034`).

### 2.4 Is the default path's byte stability protected by a committed test?

Not by a recorded trajectory. No committed test replays a default-path LK growth run and compares it
bit for bit with bytes recorded before WP3. What exists:

- Structural: `runner/test/phase10-c0v-moving-static-reference.test.ts:679-695` parses the live
  `lk-solver.ts` (expects exactly five `boundaryState` return errors); `solver-cpu/test/lk-solver.test.ts:677-692`
  replaces `sweepAggregate` on the instance. The WP3 protocol names both as its guard (plan `1071-1079`, `1820`).
- Behavioural, at HEAD: `lk-oracle-modes.test.ts` case 1 (defaults, `114-161`), case 3 (report keys,
  `283-319`), case 4 (relaxation does not read `f`, v6 and v7, `355-412`); the existing LK, monopole,
  balance-policy and hole-filling suites, which assert properties (identities, D6h, two identical runs
  bitwise equal), not recorded bytes.
- WP3's own byte checks against archived runs are in its unbuilt harness `verification/oracle-modes/`
  and are v6 only: test (iii)'s construction check ("must equal the archive bit for bit, or (iii) does
  not start", plan `1421-1427`) and R-ii1 (plan `1512-1515`).
- Between the probe's snapshot (`1fa4b6b`) and `1e8e876` the only source change is `lk-solver.ts`
  (+679/-8; `map-work\lk-solver-1fa4b6b-HEAD.diff`): the default path gains guarded branches,
  counters under `boundaryZeroCrossing === "complete"`, and the two record writes at `2832-2834`;
  no numerical statement of the default path changed. `a59f362` adds only guarded accelerated
  branches. So V5 item 7 (oracle rows reproduce probe runs e2, p5, p1, p2 bit for bit) would be the
  first committed-code check that the default path is byte-stable for v7 growth after WP3's code, on
  the pinned Node (`.nvmrc` 24.13.1; the probe ran v24.13.1).

### 2.5 The discovery runner

`runner/src/post-phase10-discovery.ts` fixes `surfacePolicy: "aggregate-hv-g1h1-v6"` (`261-270`),
reads `boundaryState` (`529`, `966`, `998`), which throws under v7, and lives in `runner/src`, which may
not name the mode options (`runner/test/oracle-modes-route.test.ts:45-50`). V5 needs its own driver;
the runner is the pattern only: construct (`774-805`), relax with progress (`924-933`), stop on
non-convergence (`936-954`), ledgers before (`1005-1007`), advance (`1008`), stall (`1012-1013`),
step evidence and the fill-CFL bound (`1015-1028`), per-cycle record with both reports whole and the
ledger increments (`1088-1135`), stops in the order stalled, domain contact, size, step cap
(`1164-1167`).

---

## 3. The harness `verification/axisymmetric/` (brief items 9 and 11)

### 3.1 Files and imports

| File | Role | Imports |
|---|---|---|
| `cases.ts` (838) | V1-V3 roster (`build` `282-585`, `AXI_ROSTER`/`AXI_CASES` `588-589`, `axiCase` `591`), V1b roster (`buildV1b` `792-828`, `V1B_ROSTER`/`V1B_CASES` `831-832`, `v1bCase` `834`) | `alphaHK` from `@vcc/core` (`8`); types from `@vcc/solver-axi` (`9`) |
| `shapes.ts` (243) | nominal bodies (`insideNominalBody` `10-33`), `nominalCells`, `filledVolume`, `compactness` | types only (`7`) |
| `references.ts` (441) | references | `@vcc/core` (`8`), types from solver-axi (`9`), **`sphericalAnalytic` from `@vcc/solver-cpu` (`10`)**, known-answer `references.ts` and `walk-on-spheres.ts` (`11-12`) |
| `checks.ts` (1155) | the harness's own copy of item 2 and the checks | `@vcc/core` (`18`), types only from solver-axi (`19`), so a module replacement reaches the solver and not the copy (`4-10`) |
| `table.ts` (3318) | producers (solver calls) and tables | solver-axi runtime (`19-36`), cases, checks, references, shapes |
| `main.ts` (545) | CLI, the only file with I/O; no test imports it (`1-3`) | node builtins (`23-27`), `scripts/cli-entry.ts`, cases, checks (types), references, table |

### 3.2 How `--set v1b` is wired (`main.ts`)

- `rosterSet` (`280-286`) accepts only "v1b"; anything else throws.
- `axisymmetricCli` (`501-536`): `list` (`505-517`), `rows` -> `runV1bRows` or `runRows` (`518-521`),
  `walks` refused under v1b (`522-525`), `table` -> `runV1bTable` or `runTable` (`526-529`).
- `runV1bRows` (`288-347`): `--out`, `--only` prefix (`290-291`), one process per directory through
  `rows.lock` (`293`, `acquireLock` `126-143`), skip a finished `<id>.row.json` (`299-303`), producer ->
  field arrays -> `writeField` (`170-187`, writes `<id>.field.f64`, returns `{file, bytes, sha256, layout}`)
  -> row assembler -> `writeNew` (`118-123`, never overwrites) with `formatJson` (`101-115`; a shallow
  object such as an event stays on one line). `runRecord` (`158-167`): command, node, host
  (platform, arch, CPU model), start, end, wall seconds; no commit or clean-tree field (V4 adds them,
  `protocol-final.md:110`).
- `runV1bTable` (`412-426`): refuses `--references` (`413`), needs `--in`, `--regression`, `--out`,
  refuses to overwrite (`417`), calls `assembleV1bTable(readV1bRowInputs(in), readRegressionInput(regression), V1B_ROSTER)` (`418`).
- `readRowInputs` (`350-369`): row id must match the file name (`355`); the field file is read and
  hashed only when `row.field.file` names it (`358-365`). `readRegressionInput` (`381-410`) takes the
  committed digests from `COMMITTED_V1V3_ROWS` = `evidence/phase10-axisymmetric-v1/rows/` (`58`).

V5 consequences: `rosterSet` must accept "v5" (V4 adds "v4"); V5's solver-axi rows consume the oracle
rows' records (t1, t2, the start mass and the t1 shape), so `rows --set v5` needs the oracle row
directory as an input or a separate oracle command; parallel rows need one `--out` directory per
process (the lock), and the table must read several row directories (V4 adds this,
`protocol-final.md:109`, `234`).

### 3.3 The roster pattern (`cases.ts`)

A typed case (`AxiCase` `92-127`, `V1bCase` `633-671`: id, family, kind, arm, cell size, grid, outer,
far field, reference, total, mark, control, `probe` with its source file and line, `checks` list,
description), a builder, exported roster and cases, a lookup that throws on an unknown id. Probe
values carry "file line N, column" sources (`V1B_PROBE` `700-715`, `v1bProbe` `717-721`), re-read
from the committed file by a test (`solver-axi/test/harness.test.ts:1287-1325`). Forecasts are typed
rules (`V1bForecast` `673-680`). Tests pin each roster exactly (`harness.test.ts:172-191`,
`1226-1285`), and the tables compare `row.case` with the roster by JSON (`sameJson` `table.ts:941-943`;
`table.ts:1006`, `2590`). So V5 needs its own case type and export; appending to `AXI_CASES` or
`V1B_CASES` breaks those tests and check 11's id lists (`table.ts:3258-3261`). The V1-V3 and V1b
producers and identity checks are fixed at -15 C (`registeredConditions` `table.ts:347-349`;
`harnessPhysics(AXI_TEMP_C, ...)` in `v1bCommonIdentityProblem` `2593-2594`), so V5 needs its own.

### 3.4 How `checks.ts` and `table.ts` compute and refuse

- A check returns `CheckResult {check, passed, value, limit, detail}` (`checks.ts:49-56`). Limits
  `checks.ts:21-47` (ledger `LEDGER_LIMIT` 1e-12, `45`); V1b's outer limit 1e-11 (`956`).
- A row is scored to status "scored", "not-converged" or "refused" (`table.ts:701`). Identity problems
  refuse a row with a reason (`v1bCommonIdentityProblem` `2586-2607`, `v1bGrowthIdentityProblem`
  `2875-2926`: start cells, events in order, Newton records, final cells = start cells + completions).
  `checkField` (`1070-1088`) throws "refusing to assemble" when the field file is absent, not the
  recorded one, or of the wrong layout. `finiteChecks` (`2708-2714`) throws on a passed check with a
  non-finite value.
- `scoreV1bGrowthRow` (`2929-3158`): copy operator at the published field (`2943`), ledger events
  (`2949-2956`), `harnessLedger` (`2957`), checks by the row's list (`2976-3053`; unknown check
  number throws, `3051`), time to size recomputed from the final state (`3057-3062`), mark needs
  scored, admitted pairing, inside the bound and compact (`3088-3094`).
- `assembleV1bTable` (`3242-3318`) refuses to assemble when a registered row is missing, an
  unregistered row is present or the regression input is absent (`3247-3256`), and when check 11 fails
  (`3258-3267`); verdict met = every mark met, no row failing a check, every row scored, every control
  failing as required (`3287-3294`); module-replacement controls are read from the suite's receipt
  (`V1B_SUITE_CONTROLS` `2562-2565`).
- `check11Regression` (`checks.ts:1114-1155`): each registered id needs a committed record, a rerun
  record and its field file, all one digest and length; a committed record outside the list is a
  problem; a stray rerun is only reported.

### 3.5 Who may import `@vcc/solver-cpu`, and does anything refuse LKSolver without `testMode`?

- The import-boundary audit is `solver-axi/test/import-boundary.test.ts`. It runs
  `phase10C0VS6ImportClosure(REPO_ROOT, "solver-axi/src/index.ts")` (`20`) and asserts every closure
  path starts with `solver-axi/src/` or `core/src/` (`23-25`),
  `expect(paths.some((path) => path.startsWith("solver-cpu/"))).toBe(false)` (`32`), and empty
  `externalPackages`, `builtinModules`, `forbiddenIdentifiers`, `forbiddenPaths` (`33-36`). Its header
  states the rule: "the closure stays within solver-axi/src and core/src and names no external package,
  builtin module or test hook" (`2-6`). It audits only `solver-axi/src`; no committed test audits
  `verification/axisymmetric/` (callers of the audit: this test and `runner/test/phase10-c0v-s6-aggregate.test.ts:215-217`).
- So the rule for harness files is text only: V1-V3 item 1 (plan `1983`): the harness "may import
  `sphericalAnalytic` from `@vcc/solver-cpu`", "the harness constructs none" (of `LKSolver`), "so it
  uses no test hook"; the WP4 step (plan `1881-1883`): "The V1 and V5 comparisons live in a
  verification harness or test that may import `solver-cpu`; `solver-axi` source imports only `core`."
  `references.ts:10` already imports `@vcc/solver-cpu`. **The brief's "a new oracle driver module (the
  only harness file that imports `@vcc/solver-cpu`)" is therefore wrong as written; "the only harness
  file that constructs `LKSolver`" is what holds.** V5 also changes V1-V3 item 1's registered fact
  that the harness constructs no `LKSolver`; the V5 protocol should say so.
- Nothing refuses constructing `LKSolver` without `testMode`. The guard runs the other way: the
  constructor throws when a hook is set without `testMode: true` (`lk-solver.ts:990-1005`); the pin
  register's closure of R26 lists "an unhooked construction unaffected" among its six tests
  (`docs/phase6-evidence-pin-register.md:36`). The R26 suite test reads only `runner/src/main.ts` for
  the three hook names (`runner/test/suite-integrity.test.ts:83-98`); lesson D3 is "The hooks now throw
  without an explicit opt-in, and a suite-integrity test asserts the runner contains no route to
  satisfying it" (`docs/phase6-lessons.md:199-200`); decision 0063 item 4 lets one named harness use
  `testMode` (`verification/known-answer/`, `static-solve.ts:1-5`, `155-175`) and keeps the R26 tests and
  D3 as they are (`docs/decisions/0063-...md:66-71`). `runner/test/oracle-modes-route.test.ts` scans
  `runner/src` for the three mode names (`45-50`) and `verification/known-answer` plus
  `verification/oracle-modes` for `encodeLKCheckpoint`, `resumeStateV3`, `exportDiscoveryResumeState`
  (`52-57`), not `verification/axisymmetric`. The plan's lessons table says the harness's place outside
  `runner/` "is kept by review" (plan `294`). O5 is therefore V5's own check, recomputed from the
  published options.

---

## 4. Suite-integrity floors (brief item 11)

- `runner/test/suite-integrity.test.ts:27-39`: `solver-axi/test` floor 8 (`31`), `runner/test` 81 (`37`).
  `solver-axi/test` holds 8 files at HEAD (grid, growth, harness, import-boundary, negative-controls,
  newton, operator, steady); `runner/test` 189.
- The count test is "at least" (`62-68`), so a new file passes without a raise; raising on add is the
  registered act (comment `32-36`). V1b raised 7 -> 8 (`6c2ad4f`), V4 registers 8 -> 9 for
  `terrace.test.ts` (`protocol-final.md:111`). One new V5 file in `solver-axi/test` makes it 9 -> 10
  after V4 (8 -> 9 if V5 came first); tests added to existing files move nothing.
- The include list must equal the registered globs exactly (`52-60`; `vitest.config.ts:5-12`), so a
  `verification/**/*.test.ts` glob would fail; V5's harness tests belong in `solver-axi/test`, as V1b's.
  `tsconfig.json:15` already typechecks `verification/**/*.ts`.
- `vitest.config.ts:15` 120 s per test, one worker (`20-22`). A test that drives a production
  `LKSolver` at N48 costs about 1.6 to 3.5 s per update (median 1,436 to 1,938 sweeps at 1.1 to 1.8 ms
  per sweep; `v5-probe/summary.txt` section 4), and case C's `t1` is update 123: driver tests belong at
  N16 (`lk-oracle-modes.test.ts:27-49` uses N16 with relaxTol 1e-8) or on constructed records.

---

## 5. Evidence (brief item 11)

### 5.1 V1b's layout and how it is pinned

`evidence/phase10-axisymmetric-v1b/`: 90 files, 4,008,304 bytes. `README.md` (8,954), `table.json`
(154,156), `table.log`, `rows/` (20 `<id>.row.json`, 3,333,509 bytes, largest 826,264), `rows.log`,
`regression.log`, `npm-test-df4b3df.log` (150,967), `verification.json`, `review.md`, `probe/` (46 files,
245,859), `challenge/` (16 files, 90,480). No field file: `<id>.field.f64` stays in
`out/phase10-axisymmetric-v1b/rows/`, with `field.{file, bytes, sha256, layout}` in each row record.
Commits: probe and challenge with the registration (`363d3be`), code (`6c2ad4f`), rows and table
(`df4b3df`), review and receipt (`9c0eadc`).

`evidence/MANIFEST.json`: top-level keys exactly `schema` ("phase6-evidence-manifest-v1"), `movedFrom`,
`movedTo`, `note`, `fileCount`, `totalBytes`, `files` (`runner/test/evidence-integrity.test.ts:53-59`).
`files` maps a path relative to `evidence/` (forward slashes, no dot segments) to exactly
`{ "bytes", "sha256" }` (`82-110`); `fileCount` = entries, `totalBytes` = their sum (`62-63`); every file
must be tracked, regular (no symlink) and match (`93-110`); every file under `evidence/` except the two
root manifests must be listed (`115-125`); `git check-attr` must report `text: unset` (`132-163`;
root `.gitattributes:18` `evidence/** -text`). At HEAD: 1,864 entries, 340,400,896 bytes, 90 under
`phase10-axisymmetric-v1b/`. Pinning is by hand: `npm run evidence:pin` covers only
`evidence/gutcheck-gg-realism/` (AGENTS.md; `package.json:17`).

### 5.2 Size of the oracle per-update records

| Probe run (`v5-probe\runs\`) | `events.jsonl` | records | to t2 (inclusive) | `snapshots.jsonl` (to t2) |
|---|---|---|---|---|
| `e2-v7-m8-s10-n48` (case C v7) | 230,139 B | 259 (889 B each) | 259, 230,139 B (t1 index 122, t2 index 258, the last) | 289,183 B, 15 records (all) |
| `p5-v6-m8-s10-n48` (case C v6) | 249,351 B | 279 | 224, 199,869 B | 204,358 B, 14 |
| `p1-v7-m6-s906-n48` (case A v7) | 325,220 B | 364 | 157, 139,210 B | 112,618 B, 12 |
| `p2-v6-m6-s906-n48` (case A v6) | 333,479 B | 373 | 141, 124,821 B | 125,607 B, 13 |

(`map-work\record-sizes.log`.) The five V5 oracle rows to their stops come to about 1.2 MB at the
probe's schema: 694,039 B for the four probe-known rows to t2, plus the held-out cfl 0.05 row at about
twice e2's updates (p3 took 716 updates against p1's 364 to contact; `costs.log`), about 0.45 MB.
That is a third of V1b's committed `rows/` (3.33 MB). But decision 0061 lists "full event/snapshot
collections" among bulk payloads that belong on NAS, with "No numeric file-size threshold"
(`docs/decisions/0061-...md:49-52`), and V4's final protocol keeps its per-solve event arrays in `out/`
as "a full event collection under decision 0061", digests in the committed row records
(`protocol-final.md:110`, `112`). The author decides; either way the table must read them by digest.
The solver-axi side is larger: case C at 0.04375 µm took 2,252 and 2,264 solves per arm
(`cmp/e2-1000-4000-F-uniform-*.json`), about 1.9 MB per row at V1b's 840 B per event.

Probe folder for the registration commit (excluding `src-1fa4b6b`): 262 files, 8,169,423 B: `runs/`
6,972,401 B (events 2,498,132; snapshots 4,404,585), `cmp/` 1,036,952 B, top level 160,070 B. Item 7
needs only `(tick, tBefore, massBeforeSites)` of e2, p5, p1, p2 to each t2: 781 records, about 50 KB
as an extract. V4's probe folder, committed with its registration, is 217 files / 5,447,609 B.
`src-1fa4b6b` must not be copied: it is a `git archive` of committed source with three directory
junctions under `node_modules/@vcc/`, and the integrity test refuses symlinks.

---

## 6. Traps

1. **Three oracle defaults differ from the probe:** `paramSet` CAK_A1, `divTol` 1e-6, `farField`
   dirichlet (`lk-solver.ts:959`, `983`, `975`). All three must be explicit.
2. **Bit-for-bit probe agreement depends on reading order:** geometric mass = `attachedCount` +
   `Σ f` over `boundaryCells()` in list order (`oracle.mts:184-185`, `205-207`); time =
   `simTimeSeconds` before `advanceSurface`; pinned Node 24.13.1. The v7 demand rate is not the
   solver's own order (2.2).
3. **The stop rule:** the probe records an update after advancing it; the brief stops "at the start of
   the first update whose geometric mass reaches the interval's upper threshold, after recording it".
   e2's t2 update is its last record (stopped by its 15-layer cap at the same update). For the held-out
   cfl 0.05 row, `oraclecmp.mts`'s reading (`24-35`) interpolates the mass linearly between the
   bracketing update starts and returns nothing outside the recorded range, so that row must record an
   update start at or after case C's `t2`.
4. **`boundaryState` throws under v7** (`3230-3237`); `balanceBoundaryState` throws under v6 (`3275-3277`).
   Both need state "ready". `f` and `boundaryCells()` are live solver arrays: read only.
5. **The harness already imports `@vcc/solver-cpu`** (`references.ts:10`), and loading the harness loads
   `lk-solver.ts`: `growth.test.ts:21-23` and `negative-controls.test.ts` import `table.ts`. Rows, check
   11 and the suite must run on a clean committed tree (another session's WP3 work lands in the same
   worktree; `a59f362` landed during this mapping).
6. **Module replacement reaches only imported bindings** (`kinetics.ts:184-186`). Control (c) needs the
   geometric-mass reader in its own module imported by the driver, and O1 must compare the driver's
   published mass with the solver's ledgers, never recompute mass with the replaced function.
   Harness checks import only types from solver-axi (`checks.ts:4-10`).
7. **The S6 audit throws on names, not only imports**, anywhere in `solver-axi/src` and `core/src`:
   `require`, `eval`, `Function`, `createRequire`, `getBuiltinModule`, `constructor`, `__proto__`,
   `global`, `globalThis`, `module`, `process`, `Reflect`, and `Object.create`/`defineProperty`-style APIs
   (`runner/src/phase10-c0v-s6-import-audit.ts:53-67`, `614-684`); it reports `testMode` and the two hooks.
   The `growth.ts` edit must not use them, even as a local name.
8. **Row records vs field digests:** check 11 compares field digests only; an always-present new ledger
   key changes V1-V3 and V1b row records silently (1.2 item 5).
9. **Fixed -15 C helpers:** `registeredConditions` and the V1/V1b identity checks refuse other
   conditions (3.3); V5 at -8 C and -6 C needs its own producer and identity.
10. **Rule 7:** `scripts/lint-rule7.mjs` checks every identifier token in code files, comments included
    (`55-59`, `72-82`), and inline code and fenced blocks in Markdown (`88-103`, `120-145`). A token fails
    when it is a bare stem in any case or the stem followed by a digit, `_`, `$` or a capital (`62`, `64`);
    allowed prefixes `alphaHK` and `ggThresh` (`65`); a bare Greek letter fails unless a subscript digit
    follows (`69`); `rule7-waive: <reason>` skips a line (`70`). `.mts`, `.txt`, `.log`, `.json` are not
    scanned (`55-59`, `114`), so the probe's files need the matcher by hand: on 2026-12-01 the 262 probe
    files (without `src-1fa4b6b`) held no Rule 7 token and no `Math.random` line (`map-work\rule7-scan-v5.log`).
    Name every coefficient `alphaHK...` (the probe uses `alphaHKBoundary`); write no bare stem in a
    comment.
11. **Mode comparisons:** the WP3 refusals apply only to non-default modes; V5's rows all run the
    default mode. Never compare `lastRelaxationExtrapolationMilliseconds`; refuse a row whose
    `modeRecord()` differs from the registered default; event-mode oracle rows would refuse an explicit
    `cflFill` and noise, and are not in V5 (brief item 13).
12. **Suite cost:** the include list is fixed (4); production-LK tests must stay small (4).
13. **Evidence copy:** never copy `src-1fa4b6b` (junctions); pin by hand with `fileCount` and
    `totalBytes` updated (5.1).
14. **Top-up edge:** fractions run up to 0.994 in the probe (case A); validation must use the completion
    threshold, not 1 (1.2 item 2). Case C's are 0.401, 0.303, 0.612, 0.758 at 0.35, 0.175, 0.0875,
    0.04375 µm (`cmp/e2-1000-4000-C.txt`, `-E.txt`, `-F-uniform-basal.txt`).

## 7. Decisions the code leaves to the protocol

1. Where the start fill lives (`GrowthProblem` or V4's end-time problem through a shared base), its
   name, and whether `growCrystal`'s radius rule refuses it.
2. The ledger denominator with a start fill (start crystal or start mass) and the record key.
3. What a solver-axi row publishes about its start (floor cells, fraction, oracle row id and digest).
4. Whether oracle per-update records are committed (about 1.2 MB) or kept in `out/` by digest as V4
   keeps its events; whether the probe's `snapshots.jsonl` (4.40 MB) and `events.jsonl` (2.50 MB) are
   committed with the registration or replaced by an extract plus digests.
5. Check 11's scope: 46 + 20 rows, or also V4's 13.
6. The oracle command: inside `rows --set v5` (two row kinds) or a separate command, and how solver-axi
   rows read the oracle rows.
7. The driver's per-update schema: ledgers before each update (pairs with the mass for O1),
   `nCentral` explicit, mode record at start and stop.

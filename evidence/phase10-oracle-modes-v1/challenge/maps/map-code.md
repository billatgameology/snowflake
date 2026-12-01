# WP3 code map (role: map-code)

Read-only map of `solver-cpu/src` and its callers for what decision 0065's WP3 must change or rely
on. Worktree `phase10-two-month-kickoff-2a4432`, branch `claude/phase10-two-month-kickoff-2a4432`,
HEAD `3fc5a80`. `solver-cpu/`, `core/`, `runner/src/` and `verification/known-answer/` have no
working-tree diff against HEAD, so every locator below is a HEAD line. `runner/test/suite-integrity.test.ts`
is modified in the working tree by another session (one line); its locators are HEAD's
(`git show HEAD:runner/test/suite-integrity.test.ts`).

What was done: every line of `solver-cpu/src/lk-solver.ts` (2,624 lines), `operator.ts`, `index.ts`,
`lk-facet-dips.ts`; the core helpers the solver imports; the runner and harness call sites; the
listed test files' titles and the cases quoted below. One scratch script (a scalar copy of the
boundary solve, `scalar-solve-check.mjs` beside this file) was run; it reads no repository file.
What was not done: no repository test, solver run or build; nothing in `solver-axi/`,
`verification/axisymmetric/`, any other checkout or any `out/` tree was opened. The three retained
failure checkpoints and the fw26 pause states were not read (their paths are in tracked records).

All locators are `path:line` at `3fc5a80`. `lk-solver.ts` means `solver-cpu/src/lk-solver.ts`.

---

## 1. Inventory

| File | Lines | Role for WP3 |
|---|---|---|
| `lk-solver.ts` | 2624 | Everything WP3 changes: options, relaxation, interface update, boundary solve, exports, restores |
| `solver-cpu/src/operator.ts` | 103 | `RelaxationReport` (11–49), `SurfaceReport` (51–65), `LedgerReport` (67–96), `SurfaceOperator` (98–103), shared with `GGSolver` |
| `solver-cpu/src/index.ts` | 6 | re-exports all modules (3: lk-solver) |
| `solver-cpu/src/lk-facet-dips.ts` | 25 | decision 0055 preparations, refused by the new modes |
| `solver-cpu/src/spherical-reference.ts` | 321 | 1D sphere reference (K5's radius history comes from its growth velocity) |
| `solver-cpu/src/gg-solver.ts`, `gg-plus-solver.ts` | — | not touched (permanent control) |

Core inputs the solver relies on (none needs editing for WP3):

| Symbol | Locator | Note |
|---|---|---|
| `alphaHKFromPrepared` | `core/src/libbrecht.ts:451-465` | 457: `sigmaSurf <= 0` returns 0; 458: `rough` returns 1. This is the 1-to-0 step at zero behind the rough-site failure. **The live bytes of `core/src/libbrecht.ts` are pinned** by the frozen Phase 9 M-F/M-K2 protocol (`core/src/surface-policy.ts:5-10`, `core/test/surface-policy.test.ts:3`); the zero-crossing completion must live in `lk-solver.ts`. |
| `STREAM_NOISE_ALPHA_HK = 2` | `core/src/libbrecht.ts:466` | noise stream id |
| `randomBit(seed, cell, tick, stream)` | `core/src/prng.ts:52-59` | noise keyed to the update counter `tick` |
| policy registry | `core/src/surface-policy.ts:43-45` (`usesBoundaryPixelBalance`), `48-50` (`isLKSurfacePolicy`), `57-59` (`metersSmootherDrift`), `65-67` (`usesCanonicalOpposingOrder`), `74-80` (`classifyFacet`), `96-107` (`balanceFacetArea`) | index re-exports these names over libbrecht's (`core/src/index.ts:11-26`) |
| `TimelineTrigger` | `core/src/timeline.ts:17-21` | `tick`, `largestExtent`, `tExtent`, `zExtent`; matches the record's citation |
| `evaluateTimelineBoundary` | `core/src/timeline.ts:734` | tick triggers compare against `completedCycles` (= solver `tick`) |
| `encodeLKCheckpoint` (v2 final snapshot) | `core/src/checkpoint.ts:666-712`; `LKRunState` at `471-494` | built by CALLERS from public solver fields; no mode field exists |
| discovery format | `core/src/discovery-resume-checkpoint.ts:16-24` (state), `40-49` (`METADATA_KEYS`, exact), `50-51` (`REPORT_KEYS`, exact), `90-133` (`validate`), `135`/`164`/`208` (encode/decode/take) | exact key sets: a mode cannot ride in the format |
| symmetry helpers | `core/src/metrics.ts:50` (`symmetryError`), `91` (`isD6hInvariantSet`); `core/src/lattice.ts:85/96/107` (rot60/mirror/zmirror), `117` (`domainCenter`), `130` (`hexSeedSites`) | canonical seed radius 2, thickness 1, 19 sites (`lk-solver.ts:962-964`; pinned `solver-cpu/test/lk-solver.test.ts:208`) |

---

## 2. LKSolver lifecycle and the cycle state machine

- State type `LKCycleState` = boundary | relaxing | ready | advancing | incomplete | transitioning
  (`lk-solver.ts:338-344`); field `cycleState` (`484`); read-only accessor `cyclePhase()` (`1023-1025`).
- `relaxField` admits `boundary` or `incomplete` (`2198-2200`), sets `relaxing`, ends `ready` if
  converged else `incomplete` (`2294`); a throw leaves `incomplete` (`2296-2302`).
- `advanceSurface` admits only `ready` (`2312-2317`), sets `advancing`, calls
  `advanceSurfaceUpdate`, then `_tick++` (`2322`) and `boundary`; a throw leaves `incomplete`
  (`2325-2328`). So `tick` already counts every update, zero-time ones included (item 4 needs no
  change there).
- `step()` = relaxField + advanceSurface, skipping the advance when unconverged (`2493-2516`).
- `beginMutation()` advances `mutationEpoch` before any accepted mutation (`1230-1235`); the
  refusals of decision 0064 sit BEFORE it so a refused call changes nothing (`1254-1261`; pinned by
  `solver-cpu/test/lk-balance-policy.test.ts:1041-1074`, which checks `mutationEpoch`).
- Event stepping fits this machine unchanged: each event update (a)-(d) is one `advanceSurface()`
  after one accepted `relaxField()`.

---

## 3. Relaxation (accelerated relaxation, item 2)

### 3.1 `relaxField` (`lk-solver.ts:2197-2303`)

| Lines | What |
|---|---|
| 2198-2200 | entry guard (boundary or incomplete) |
| 2201 | `beginMutation()` |
| 2204-2210 | state `relaxing`; `lastRelaxation = null`; **clears every kinetic cache** (`sEff`, `boundaryAlphaHK`, `boundarySigma`, `boundarySigmaOpp`, `boundarySigmaCandidate`) |
| 2212-2213 | decision 0059 window selected once per relaxation (`basalWidthUpdateActive = basalWidthHistoryActive()`), width cache refreshed |
| 2214-2222 | `let src = this.sigma; let dst = this.scratch2;` and report locals |
| 2223 | `while (sweeps < this.relaxMaxSweeps)` — **the sweep cap** |
| 2224 | `this.sweep(src, dst)` returns `[maxAbs, injection, exchange, minLocal, drift, driftLimit]` |
| 2226 | residual = `maxAbs / sigmaInfinity` |
| 2231-2243 | drift and bound must be finite (v5/v6/v7) else throw |
| 2244-2252 | `|drift| > driftLimit` throws (decision 0014 bound) |
| 2253-2260 | divergence = `|inj + drift - exchange| / max(|exchange|, 1e-300)` (v5/v6/v7), 0 when no clamped shell |
| 2261-2263 | swap `src`/`dst` via `tmp` |
| 2264 | `divergenceSatisfied = !hasClampedShell || divergence < divTol` |
| 2265-2271 | `onProgress` at sweep 1 and every 1024 sweeps (the discovery runner's budget check hangs on this) |
| 2274 | break when `residual < relaxTol && divergenceSatisfied` — **the dual criterion** |
| 2276 | `this.sigma.set(src)` installs the last sweep's output |
| 2277-2279 | `converged` recomputed with both criteria |
| 2280-2292 | `RelaxationReport` (8 keys) |

Defaults: `relaxTol` 1e-9 (`690`), `divTol` 1e-6 (`703`), `relaxMaxSweeps` 200_000 (`691`);
validated at `755-759`. `relaxTol` is read live at 2274/2278 (a test mutates it through a cast:
`solver-cpu/test/surface-cycle-hardening.test.ts:188`).

### 3.2 One sweep: `sweep` → `sweepAggregate` (`2176-2185`, `1989-2174`)

| Lines | What |
|---|---|
| 2180-2184 | dispatch: legacy-v3 → `sweepLegacy` (`1842-1978`), else `sweepAggregate` |
| 1999-2000 | drift meter `BlockCompensatedSum` (`219-249`) when `metersSmootherDrift(policy)` |
| 2004-2069 | in-plane reflecting pass, sorted pair sums (D6h), reads `src`, `blocked`; writes `scratch1` |
| 2072-2093 | vertical pass; tracks `maxAbsSweepInput` over `src` (2082-2085); meters `candidate - src` (2091) |
| 2095-2101 | boundary solve reads only the immutable post-smoother candidate (`dst`), never `src`; order smoother → boundary → clamp (decision 0009) |
| 2102-2117 | v7: `solveBalanceBoundary(x, dst[x])`, caches `boundaryAlphaHK`, `boundarySigma`, `boundarySigmaCandidate` |
| 2118-2128 | v4/v5/v6: `solveAggregateBoundary(x, dst)`, caches `boundaryAlphaHK`, `boundarySigma`, `boundarySigmaOpp` |
| 2129 | then `dst[x] = boundarySigma[x]` for every boundary pixel (second loop, so no Gauss-Seidel order) |
| 2132-2151 | shell clamp; monopole target `sigmaInfinity - (volumeRateM3PerS / (4 pi x0M vKinMS)) / shellRadiusM[cell]` (2138-2147); injection metered |
| 2153-2160 | `maxAbs` over cells with `a == 0 && wall == 0` (shell cells included) |
| 2161-2165 | drift value and limit `float64SmootherDriftAbsLimit(activeCellCount, maxAbsSweepInput)` (`255-279`) |

### 3.3 Where `(alphaHK, sigma_b)` is cached

Every sweep overwrites `boundaryAlphaHK`/`boundarySigma` (and `boundarySigmaOpp` or
`boundarySigmaCandidate`) for every boundary pixel (`2114-2116`, `2124-2126`); the arrays are
declared at `441-448` and cleared at the start of each relaxation (`2206-2210`) and at a timeline
event (`1442-1446`). The interface update reads them (`2348`, `2351`); `boundaryState` /
`balanceBoundaryState` expose them only in state `ready` (`2547-2589`, `2598-2623`). So "the last
accepted sweep caches the pair" is implicit: the cache is whatever the LAST `sweepAggregate` call
wrote. Under accelerated relaxation the final plain sweep must be the last call, and the field
installed at 2276 must be that sweep's output, so that `sigma[x] === boundarySigma[x]` at every
boundary pixel and the shell holds its target. The known-answer harness asserts exactly that
equality (`verification/known-answer/static-solve.ts:361-363`).

### 3.4 Relaxation does not read `f`

Every read of `this.f` in `lk-solver.ts`: declaration `401`; restore `613`; construction `860`;
exports `1063`, `1184`; `attachCell` `1495`; interface update `2400`, `2404`, `2409`, `2424-2426`.
None is in `relaxField`, `sweep`, `sweepLegacy`, `sweepAggregate`, `solveAggregateBoundary`,
`solveBalanceBoundary`, `solveFace`, `opposingSigma`, `cellAlphaHK`, `refreshBasalWidthCache` or
`exposedBasalSupportWidth`. The record's statement (Context) holds at `3fc5a80`.

What relaxation DOES read besides the field and topology: `this.tick` (noise key, `1592`),
`simTimeSeconds` (decision 0059 window, `2192-2193` via `2212`), `volumeRateM3PerS` (monopole
target, `2140`), `sigmaInfinity`, `x0M`, `vKinMS`, `dxM`, `shellRadiusM`, `basalWidthCache`,
`nTAtt`/`nZAtt`, `a`, `blocked`, `wall`, `testAlphaOverride`. A differential test can show the
claim: two solvers in identical state except `f` on unattached boundary cells (the array is
public, `readonly` reference only), relax both, compare `sigma`, the report and the cached pairs
bitwise.

### 3.5 Constraints the code puts on any accelerator that wraps the sweep

1. **Shape test on the live source.** `runner/test/phase10-c0v-moving-static-reference.test.ts:679-695`
   parses the live `lk-solver.ts` and asserts the static-refusal check fails with EXACTLY five
   errors, all about `boundaryState`'s return keys. The checks (`runner/src/phase10-c0v-static-refusal-check.ts:422-594`)
   visit only `relaxField`'s OWN body (nested functions skipped, `350-360`) and require there: an
   `if` naming "boundary" and "incomplete"; a loop whose condition names `relaxMaxSweeps`;
   `src` initialised to exactly `this.sigma`; a call `this.sweep(src, dst)`; a `src`/`dst` swap;
   `this.sigma.set(...)` after it; a returned report naming `converged`; an assignment of
   "incomplete" tied to `converged`. Also: exported `LKSolverOptions` has `relaxMaxSweeps`; the
   constructor names `relaxMaxSweeps`; public `sigma`, `dims`, `a`, `wall`, `dirichletCells`,
   `boundaryCells`, `neighborCounts`, `boundaryState`; a `sweep` method that calls a PRIVATE
   `sweepAggregate`. Moving the loop into a helper, renaming `src`/`dst`, or changing
   `boundaryState`'s `return` statements (2585-2588; adding a literal return of the five keys)
   changes that error list and fails an existing test.
2. **Monkeypatched sweep.** `solver-cpu/test/lk-solver.test.ts:677-692` replaces the instance's
   `sweepAggregate` with a stub returning the 6-tuple and expects `relaxField` to throw on the
   drift bound. The dispatch `this.sweepAggregate(...)` and the tuple order must stay.
3. **Drift on every sweep.** The finiteness and bound checks (2231-2252) run per `this.sweep`
   call; an accelerated loop keeps them only if every underlying sweep goes through that code.
4. **Fixed cells.** `sweepAggregate` writes 0 for blocked cells (2078-2080, 2010-2012) and the shell
   target (2148-2149). An affine combination of iterates is not bitwise the target at shell cells;
   the accelerator must exclude or re-impose shell, attached and wall cells.
5. **D6h.** Per-cell combinations with global scalar coefficients keep exact equivariance;
   anything per cell that reads neighbours in gather order does not (AGENTS.md D6h warning,
   decision 0023).
6. **History lives inside one call.** "Restarts its history in each relaxation": history arrays
   must not persist across `relaxField` calls. Consequence: a relaxation chunked by
   `relaxMaxSweeps` (the known-answer harness does this, `static-solve.ts:187-209`, and tests chunk
   equality at `solver-cpu/test/known-answer.test.ts:355-379`) is no longer the same iteration as
   an uninterrupted one in accelerated mode.
7. **Allocation.** History arrays must be allocated only in accelerated mode so the default path
   allocates nothing new; private names the tests read must not be renamed (see §15.3).
8. **Rule 7.** `scripts/lint-rule7.mjs` rejects identifiers `alpha`/`beta` in any case and
   qualified forms (`betaMix`, `alpha1`), and bare Greek letters in code comments and in inline <!-- rule7-waive: quotes the lint's banned forms -->
   code spans of Markdown. Classic accelerator symbols (Anderson's mixing parameter, Chebyshev
   coefficients) must be named otherwise in code, comments and the protocol text.

---

## 4. Interface update (event stepping, items 3 and 4)

### 4.1 `advanceSurfaceUpdate` (`lk-solver.ts:2331-2450`)

| Lines | What |
|---|---|
| 2332-2356 | per-boundary-cell `rate` from the CACHED pair: v6 `alphaHK·vKin·sigma_b/dx` (2350-2352); v7 `A_b·alphaHK·vKin·sigma_b/dx` (2344-2349); legacy-v3 re-solves the face (2339-2343). `maxRate` = largest |
| 2357 | staged `maxRate·dx` |
| 2384-2390 | monopole only: staged volume rate = sum of rates (boundary-list order) × site volume `(sqrt(3)/2) dx^3` |
| 2392-2414 | **the fill-CFL step** (record's 2395-2414): `deltaTime = cflFill / maxRate` (2396); per cell `raw = rate·deltaTime`, `room = 1 - f` (2399-2400); `raw >= room` → ledger `room`, clipping `raw - room`, `f = 1`, attach (2401-2406); else `f += raw` (2407-2410); `simTimeSeconds += deltaTime` (2413). Whole block skipped when `maxRate <= 0` |
| 2416-2432 | **hole fill**, the unchanged rule: `f < 1 && nT >= 4 && nZ >= 1` (2424), deficit `1 - f` (2425), counted (2428, 2432); skipped only under decision 0056's `experimentalHoleFilling: "disabled"` (2421). Counts are start-of-step because attachment is deferred; `f < 1` is read AFTER the kinetic fill, so a cell completed kinetically this update is not hole-filled |
| 2434-2436 | attach all (`attachCell`), `rebuildBoundaryList`, `lastAttached = toAttach` (kinetic completions first, then hole fills) |
| 2437-2440 | publish `lastMaxFillVelocityMS` and `volumeRateM3PerS` only after success (a failed update keeps reporting the last completed one) |
| 2442-2449 | `SurfaceReport`: `attachedNow`, `maxKineticFillIncrement`, `holeFillCount`, `deltaTimeSeconds` (= one default step, the quantity test (i) calls `cflFill/max(rate)`), `stalled: maxRate <= 0`, `skippedUnconverged` |

`attachCell` (`1490-1519`): `a = 1`, `blocked = 1`, `f = 1`, `sigma = 0`, counts of neighbours,
pushes newly exposed cells onto `boundaryList`; marks the width cache dirty (1492).
`rebuildBoundaryList` (`1521-1529`) drops attached cells, keeping order.

### 4.2 E4: an unattached cell at exactly `f = 1`

Reachable at 2409 (`f[x] += raw` with `raw < room` rounding to 1). It persists when `maxRate <= 0`
(the fill loop is skipped, 2395) and is never hole-filled (`f < 1` false, 2424). It attaches on a
later update only if the fill loop runs and its `raw >= 0`. Witness test:
`solver-cpu/test/lk-resume.test.ts:475-503` (sets `f[index] = 1` on an inhibited cell, stalls, then
attaches). A rounding witness: `f = 1 - 2^-53` with `raw` in `[2^-54, 2^-53)` rounds to 1 under
round-to-nearest-even.

### 4.3 Where each event clause would sit

- (a) zero-time topology: scan `boundaryList` at start of step for `f[x] === 1` (any rate) and for
  the hole-fill predicate; attach together; no `simTimeSeconds` change. The default code never
  attaches an `f = 1` cell through the hole-fill branch, so (a) must separate the two counts (deficit
  0 for the `f = 1` cell). Each later hole-fill level then needs its own relaxation + update.
- (b) far field: available inside the update without new plumbing: the relaxation's rate is
  `this.volumeRateM3PerS` (still unpublished at that point), this update's rate is the staged
  value at 2384-2390; the target difference is the 2139-2147 expression evaluated with both rates
  (largest at the smallest `shellRadiusM`). New private state is needed for the secant pair and for
  the count of consecutive far-field updates (fail by name at eight). Publishing a rate without
  time or fill is new behaviour; the default publishes the staged rate after EVERY update
  (including a stalled one, where it is 0).
- (c)/(d) step and completion: per-cell `(1 - f)/rate` over `rate > 0`, the `(1 + 4·Number.EPSILON)`
  factor, the decision 0059 cutoff landing, and the named failures (non-finite step, step not above
  `2^53·Number.MIN_VALUE`) must all be decided before 2402-2411's mutations. The rate is bounded by
  the validated scale `maximumKineticFillRateScalePerSecond = 6·vKin·sigmaInfinity/dx`
  (`291-303`), finite by construction.
- The fill-CFL (`cflFill`, default 0.1 at `689`, validated in (0, 1) at `752-754`) stays a
  constructor input; in event mode it is unused and must be recorded "not applicable".
  `maxKineticFillIncrement` then approaches 1 and the runner's
  `validateLKStepEvidence`-based CFL comparison (`runner/src/post-phase10-discovery.ts:1023-1028`)
  would not apply (the runner has no route anyway).

### 4.4 The ledger

`fillLedger`, `holeFillDeficit`, `saturationClippedFill`, `holeFillCountTotal` are public mutable
fields (`394`, `475-481`); `ledger()` (`2453-2484`). The non-tautological recomputation pattern is
`solver-cpu/test/lk-solver.test.ts:815-853` (v4) and `solver-cpu/test/lk-balance-policy.test.ts:834-879`
(v7, with `A_b`); both assume `deltaT = 0.1/maxRate` and must be re-derived for the event step.

---

## 5. Monopole-matched shell and its lag (decision 0024; item 3 (b))

| Locator | What |
|---|---|
| `lk-solver.ts:414`, `931-932` | `hasClampedShell` for dirichlet and monopole-matched |
| `lk-solver.ts:420`, `944-960` | `shellRadiusM` per shell cell from the INTEGER form `di²+di·dj+dj²+dk²` (D6h-exact; the ADR 0024 erratum) |
| `lk-solver.ts:421-426` | `volumeRateM3PerS`, zero before the first update |
| `lk-solver.ts:2138-2150` | target per shell cell from the lagged rate |
| `lk-solver.ts:2384-2390`, `2440` | the lag: rate staged from this update's rates, published for the NEXT relaxation |
| `lk-solver.ts:1461` | zeroed at a timeline event |
| `lk-solver.ts:647`, `1065`, `1189` | restored / exported in both resume formats |
| `solver-cpu/test/lk-basal-width.test.ts:344-350` | an existing test recomputes the lagged shell target at one shell cell |

---

## 6. Decision 0058/0059 width options and the cutoff

| Locator | What |
|---|---|
| `lk-solver.ts:83-86`, `104-107` | option types |
| `lk-solver.ts:366-367`, `682-688` | readonly fields; history snapshotted and frozen |
| `lk-solver.ts:823-833` | history requires width cells; mode early-only or late-only; `cutoffSeconds` positive finite |
| `lk-solver.ts:834-846` | width cells: positive safe integer; **M1 and v6 only (838-839, the record's citation)**; no combination with 0055/0056/0057; prepares no-dip broad and M1 dipped kinetics |
| `lk-solver.ts:2188-2194` | `basalWidthHistoryActive()`: early-only `simTime < cutoff`, late-only `simTime >= cutoff` |
| `lk-solver.ts:2212`, `391`, `1583-1585` | window fixed at relaxation start and used by `cellAlphaHK` for both the boundary value and the fill rate |
| `lk-solver.ts:1559-1575`, `1536-1556` | width cache refreshed once per relaxation from attached geometry only |
| `lk-solver.ts:2583-2587` | `boundaryState` reports `basalWidthCells`/`basalWidthSelected` |
| `lk-solver.ts:568-574`, `1071-1073` | carried by the discovery format only |
| `lk-solver.ts:1088-1091` | `resumeStateV3` refuses all experimental modes |

The default "step crossing the cutoff completes unchanged; switch at the next relaxation" is
implicit: the window is chosen at relaxation start and the update uses the cached pairs. With time
set exactly to the cutoff (item 3 (c)), the existing predicate switches at the next relaxation for
both modes; `solver-cpu/test/lk-basal-width.test.ts:364-383` already pins equality-at-cutoff.

---

## 7. Timeline events

`applyTimelineEnvironment` (`lk-solver.ts:1249-1469`): refuses decision 0055-0059 modes
(`1250-1253`) and v7 (`1254-1261`, before `beginMutation`); requires state `boundary`
(`1262-1266`); stages everything, then commits (`1430-1463`): caches cleared (`1442-1448`),
monopole lag zeroed (`1461`), `acceptedEnvironmentEventCount++` (`1462`). The event-mode refusal
belongs beside 1254-1261, before `beginMutation`. Runner drivers that call it:
`runner/src/post-phase10-discovery.ts:816-840` (schedule, `largestExtent` trigger) and `1059-1085`;
`runner/src/gate4a.ts:907`; `runner/src/gate4b.ts:1495`; `runner/src/phase5-lk-reduction-shadow.ts:518`;
`runner/src/phase5-shadow.ts:343-344`, `471-476`.

---

## 8. Noise

`cellAlphaHK` (`lk-solver.ts:1581-1598`) multiplies by `1 - noiseEpsilon·randomBit(rngSeed, index,
tick, STREAM_NOISE_ALPHA_HK)` (`1590-1593`), identically in boundary solve and fill (both read the
cached pair). `noiseEpsilon` default 0 (`693`), validated in [0, 1] (`763-765`). Keyed to `tick`,
which event mode advances on zero-time updates, hence the refusal; the refusal belongs with the
constructor validation (after the hook guard).

---

## 9. Boundary solve and the rough-site zero crossing (item 8)

`solveAggregateBoundary` (`lk-solver.ts:1727-1770`), v4/v5/v6:

| Lines | What |
|---|---|
| 1732-1737 | `sigma_opp` from `opposingSigma` (`1662-1724`; v6 sorts operands, 1708-1722) must be finite |
| 1739-1748 | `sigma_opp <= 0` → coefficient 0, value kept |
| 1749 | `ratio = dxM / x0M` |
| 1750 | iteration tolerance `max(1e-13·sigma_opp, MIN_VALUE)` |
| 1751-1760 | damped fixed point, 60 iterations: accept `next` when `|next - iterate| <= tol`, else average |
| 1761-1762 | coefficient re-evaluated at the accepted iterate; map recomputed |
| 1763 | residual tolerance `max(1e-9·sigma_opp, MIN_VALUE)` |
| 1764-1768 | throw `aggregate boundary solve did not converge (cell ${index}: sigma_b ${solved} vs iterate ${sigmaBoundary})` — the record's 1750-1768 |
| 1769 | returns `{ alphaHKBoundary, sigmaBoundary: solved, sigmaOpp }` (coefficient at the iterate, value = map) |

`solveBalanceBoundary` (`1790-1827`) mirrors it for v7 (v7 refuses the option).
`solveFace` (`1611-1647`) is legacy-v3 only.

Scalar check (scratch copy of 1727-1770, `scalar-solve-check.mjs`): with the production rough
coefficient (1 at positive values, 0 at zero), inputs `k·MIN_VALUE` throw exactly for k from 2 to
the largest integer not above `(1 + ratio)/2` (ratio 3: k = 2; 4.905 and 4.9097: k = 2; 7: k = 2-4;
12.1: 2-6; 14: 2-7), never at ratio 2.9. In every throwing case the iterate before the accepted 0
was `MIN_VALUE`, and the item 8 candidate returns coefficient 1 and `sigma_b = 0`. The (iv) control
(coefficient 0 at zero and at the candidate call) throws at 4·MIN_VALUE for ratio 7 and 10 with the
original `solved` (4 ULP) and iterate (0), and cannot fail at 2·MIN_VALUE. This agrees with the
record and the spec; it is a copy, not the solver.

Item 8 seam: at 1764, only when the option is on, `sigmaBoundary === 0` and `sigmaOpp > 0`, call
`cellAlphaHK(index, Number.MIN_VALUE)`, recompute the map, test it with the unchanged residual
tolerance, return `{coefficient, map, sigmaOpp}` and count; otherwise throw the existing message.
Call sites: only `sweepAggregate` (`2120`). The cache then holds coefficient 1 and `sigma_b = 0`,
so the fill rate at that pixel is 0 (`2351-2352`).

---

## 10. Option plumbing: validation, refusal, recording

`LKSolverOptions` (`lk-solver.ts:88-159`). Construction order (`663-981`):

1. snapshot `surfacePolicy` and policy flags (`664-666`), dims (`669-673`), scalars (`674-703`);
   `testHookEverUsed` set from either hook (`704-705`);
2. **R26 hook guard FIRST** (`712-722`; pinned "refuses BEFORE any other validation",
   `solver-cpu/test/lk-solver.test.ts:1282-1293`) — new validations go after it;
3. `isLKSurfacePolicy` (`727-729`); dims, `tempC` [-50, -1] (`743-745`), positivity (`746-748`),
   `paramSet` (`749-751`), `cflFill` (0,1) (`752-754`), tolerances (`755-756`), sweep cap
   (`757-759`), seed (`760-762`), noise (`763-765`), domain (`766-768`), far field (`769-775`),
   centre (`776-786`), `phi` refused (`789-791`);
4. derived scales (`793-805`);
5. experimental options: 0055 facet dips need M1 + v6 (`806-809`); 0056/0057 hole filling needs
   v6 + M1/no-dip, only prism-only + disabled combine (`810-822`); 0059 history (`823-833`); 0058
   width (`834-846`).

Policy refusals by name are the pattern WP3 follows: e.g. `experimentalBasalWidthCells requires M1
base metadata and aggregate-hv-g1h1-v6` (839), each with a control that v6 accepts
(`solver-cpu/test/lk-balance-policy.test.ts:1020-1039`). Recording: options are public `readonly`
fields (`355-376`); new mode fields should be `readonly` too (no setter), assigned in BOTH
constructor branches (the restore branch returns early at `660`). Note `simTimeSeconds`,
`attachedCount`, `lastAttached`, the ledgers and `lastRelaxation` are public MUTABLE fields
(`393-397`, `465-466`, `475-482`).

Runner side: `grow-lk` parses an allow-list and rejects unknown flags
(`runner/src/main.ts:553-648`, unknown-flag throw at `647-648`); `--surface-policy` refuses v7 without a roster
(`553-568`); defaults `runner/src/grow-lk-defaults.ts:51-67` (runner default policy v5 at `52`,
cfl 0.1 at `57`, cap 200_000 at `67`).

---

## 11. Resume exports, restores and the construction-time seam (item 4)

| Locator | What |
|---|---|
| `lk-solver.ts:1028-1079` | `exportDiscoveryResumeState` (decision 0060): requires boundary state, v6 + monopole + hexPrism, M1/no-dip, no hole-fill option, never a test hook, at most one environment event; copies only the 8 report keys (1046-1051) |
| `lk-solver.ts:1087-1208` | `resumeStateV3` (decision 0039 format): refuses experimental modes (1088-1091), non-v6, non-monopole, non-hexPrism, non CAK/M1, test hooks, any environment event; copies the 8 report keys (1143-1152) |
| `lk-solver.ts:506-522` | `static fromResumeStateV3(decoded)` |
| `lk-solver.ts:525-534` | `static restoreDiscovery(decoded)` |
| `lk-solver.ts:352` | `LK_RESUME_ADOPTIONS` WeakMap: one-shot token → adopted state |
| `lk-solver.ts:536-661` | public overload `constructor(options)`; implementation takes one `input`; adoption branch assigns every field from the decoded state and returns at 660 |

Both exports need item 4's refusals by name. The only restore (ii) and (iv) need is
`restoreDiscovery`: the fw26 rows and the ex18 rows are decision 0058/0059 width rows, which
`resumeStateV3` refuses, so their checkpoints are discovery format. A construction-time argument
fits as an optional second parameter of `restoreDiscovery`, carried in the WeakMap value (or a
second `Reflect.construct` argument) so no public setter or public constructor parameter appears.
Callers that must never pass it: `runner/src/post-phase10-discovery.ts:861` and
`runner/src/hil-central-filling-nov11-readout.ts:84`; tracked evidence scripts also call
`restoreDiscovery` (`evidence/warm-switch-analysis-2026-11-11/replay-worker.mjs`,
`recovered-state-readout.mjs`). No runner caller of `fromResumeStateV3` exists; it is used by
tests and `evidence/new-host-readiness-2026-10-07/resume/worker.mjs`.

The v2 final snapshot is not written by the solver: callers build an `LKRunState` from public
fields and call `encodeLKCheckpoint` (`core/src/checkpoint.ts:666`). Callers: `runner/src/main.ts:842`,
`runner/src/gate4b.ts:1583` and `1728`, `app/scripts/phase4-fixture.ts:634`, tests. `LKRunState` has
no mode field, so a non-default solver's state would encode as an ordinary v2 snapshot without
error. "No version-2 final snapshot is written under them" therefore has no solver-side seam
today; it rests on callers (runner has no route; the WP3 harness and tests must not call it).

---

## 12. Test hooks

`testAlphaOverride` (`lk-solver.ts:136-146`, used at `1586-1589`), `testExtraSeedSites`
(`147-151`, `971-980`), `testMode` (`152-158`); guard `712-722`; sticky `testHookEverUsed`
(`491-492`, `704-705`) makes both exports refuse (`1038`, `1109-1111`). Users outside
`solver-cpu/test/`: `verification/known-answer/static-solve.ts:155-175` (`testMode: true` at 171,
constant override at 174, extra seed sites for non-prism shapes at 150-154),
`verification/known-answer/resume-proof.ts:101`, `verification/known-answer/table.ts:56`, `106`, `285`.
`runner/src/phase10-c0v-s6-import-audit.ts:53-57` lists the three as forbidden identifiers for
that audit. `runner/test/suite-integrity.test.ts:88-98` (HEAD) scans ONLY `runner/src/main.ts` for
the three identifiers. No check scans `runner/src` for the new mode names or the restore argument.

---

## 13. Routes to `LKSolver`

Runner (`runner/src`): `main.ts:658` (`grow-lk`, also `gate2b` workers via `gate2bOptions` at
`917` and the fork at `1014`); `gate4b.ts:1159`, `1732`; `phase5-lk-reduction-shadow.ts:419`, `492`;
`phase5-shadow.ts:461-462`; `post-phase10-discovery.ts:774-805` (construction with the experimental
options) and `861` (`restoreDiscovery`); `hil-central-filling-nov11-readout.ts:84`. None passes a
mode today, and the CLI has no flag for one. Outside the runner: `verification/known-answer/static-solve.ts:155`,
`scripts/diagnose-gate2b-v4.ts:77`, `254`, `app/scripts/phase5-wp4.mjs:185`, `3818`,
`app/scripts/phase6-calibration.mjs:301`, `app/scripts/phase6-wp2-ladder-row.mjs:126`,
`app/scripts/phase6-wp2-recon-stage-a.mjs:64`. `app/src` uses only `GGSolver` (`app/src/worker.ts:25`).

The discovery runner serialises whole report objects into its per-cycle JSON lines
(`runner/src/post-phase10-discovery.ts:946` and `1093` relaxation, `1109` surface). Any key added
to a default-mode `RelaxationReport` or `SurfaceReport` changes the default path's output bytes.

---

## 14. The known-answer harness and K-cases

- `buildCase` (`verification/known-answer/static-solve.ts:133-177`) constructs `LKSolver` directly
  with `KNOWN_ANSWER_CONDITIONS` (`47-58`: v6, hexPrism, dirichlet, -15 C, sigma 0.01, 0.35 µm,
  relaxTol 1e-9, divTol 1e-7, seed 1, no noise), `relaxMaxSweeps = chunkSweeps`, `testMode: true`,
  a constant `testAlphaOverride` that does not drop to zero at zero (comment 172-173), seed via
  hex options or `testExtraSeedSites`. Policies admitted: v6 and v7 (`60-68`).
- `relaxInChunks` (`192-209`), `fieldSnapshot`/`restoreField` (`212-224`): harness-owned staging,
  valid because plain Jacobi's whole state is the field.
- `readStaticTotals` (`287-448`) needs state `ready` and reads `boundaryState`/`balanceBoundaryState`.
- Commands: `node verification/known-answer/main.ts lattice|reference|table|acceptance ...`
  (`main.ts:1-19`); `main.ts` is the only file with file I/O and no test imports it.
- K rows are static: no `advanceSurface`, no monopole shell, constant coefficient, so they never
  reach the zero crossing.
- K5 (plan `385-388`) is not built. It needs `advanceSurface` in event mode with hooks, which item 1
  allows only in this harness. Tests under `verification/` are not run by vitest (globs at
  `vitest.config.ts`, and `runner/test/suite-integrity.test.ts:52-60` requires the glob list
  exactly); harness tests live in `solver-cpu/test/` (as `known-answer.test.ts` and
  `known-answer-balance.test.ts` do). `tsconfig.json` typechecks `verification/**/*.ts`.

---

## 15. Existing tests WP3 can reuse

### 15.1 By area (patterns to re-instantiate with the new options; the files themselves stay unmodified)

| Area | Cases |
|---|---|
| D6h | `solver-cpu/test/lk-solver.test.ts:1093-1103` (v4 attachments), `1205-1218` (v6 field, f, a exact over 40 updates, 16³, CAK_A1); `solver-cpu/test/monopole-far-field.test.ts:126-129`, `131-150` (v6 monopole 32³ at cflFill 0.2, "the LARGEST fill-CFL"); `solver-cpu/test/lk-balance-policy.test.ts:770-791` (v7 dirichlet), `793-815` (v7 monopole 32³ cfl 0.2); `solver-cpu/test/lk-hole-filling.test.ts:97-111` (cfl 0.2); helpers `isD6hInvariantSet`, `symmetryError`, `fieldBreaks` (`lk-solver.test.ts:1176-1187`, `lk-balance-policy.test.ts:735-752`) |
| LK contract | `lk-solver.test.ts:556-630` (Robin limits), `632-788` (divergence identity, drift controls), `790-854` (ledger, non-tautological), `944-1026` (unconverged never advances, one advance per relax, invalid options), `1028-1072` (fill-CFL; the hole-fill [6,1] ring at 1037-1071), `1074-1092` (growth, determinism) |
| Monopole | `monopole-far-field.test.ts:79-151` (28³/40³ pair, depletion, D6h), `153-247` (construction, bitwise `rho_far` per orbit, shell at sigma_infinity before growth), `249+` (validity limit); `timeline-environment.test.ts:335` (lag cleared at an event) |
| Hole filling | `lk-solver.test.ts:1037-1071`; `lk-hole-filling.test.ts:42-95` ([6,1] gap via `testExtraSeedSites`; the 0056 option itself is refused in the new modes) |
| Balance policy | `lk-balance-policy.test.ts:294-432` (identity), `433-561` (planar), `562-733` (converged solves; 651 "inherits the aggregate solve's loud failure at the bottom of the subnormal range"), `734-829` (D6h), `833-880` (ledger with `A_b`), `884-1079` (snapshot round trip and every refusal by name); negative controls `lk-balance-policy-negative-controls.test.ts:141-225` |
| Width history | `lk-basal-width.test.ts:239-404` (cutoff crossing 305-361, equality at cutoff 364-383, refusals 385-403); helpers `depletedStart` (25-32), `referenceWidths` (35-58) |
| Resume | `lk-resume.test.ts:189-580` (E4 witness 475-503); `discovery-resume.test.ts:31-240` (in-memory round trip helpers 17-29, cutoff resumes 74-93) |
| Cycle and timeline | `lk-cycle-phase.test.ts:38-139`; `surface-cycle-hardening.test.ts:91-544`; `timeline-environment.test.ts:228-516` |
| Hook guard | `lk-solver.test.ts:1252-1305` (R26); `lk-balance-policy.test.ts:1075` |
| Subnormal boundary | `lk-solver.test.ts:267-295` "accepts a one-ULP positive-subnormal aggregate boundary update" (nearest existing protection named by the diagnosis; does not reach the zero crossing) |

### 15.2 Default-path pins (must stay bit-identical)

`lk-solver.test.ts:491-507` (exchange/demand 0.38580300568049064), `856-943` (legacy-v3 band
0.98922-1.01290), `1189-1203` (v5 first break at update 14), `1220-1231` (v5 and v6 reach 165
attached, identical `a`); `monopole-far-field.test.ts:92-109` (28/40 equal counts and aspect
ratio); `prepared-kinetics.test.ts:178-241` (prepared vs direct, whole internal state and v2
checkpoint bytes, all four executed policies, noise on and off); `lk-hole-filling.test.ts:17-40`
and `lk-facet-dips.test.ts:22-55` (experimental arms reproduce ordinary evolution);
`lk-resume.test.ts:340-473` and `discovery-resume.test.ts:31-72` (direct vs resumed exact);
`known-answer.test.ts:299-502` and the committed 34-row tables
(`evidence/phase10-known-answer-v1/`, `evidence/phase10-known-answer-balance-v1/`).

### 15.3 Private members existing tests read or replace by name

`cycleState`, `sEff`, `boundaryAlphaHK`, `boundarySigma`, `boundarySigmaOpp`, `boundaryList`,
`scratch1`, `scratch2`, `opposingOperands`, `hasClampedShell`, `canonicalOpposingOrder`,
`preparedAlphaHK`, `volumeRateM3PerS`, `shellRadiusM`, `dirichletCells`, `blocked`, `inBoundary`,
`nTAtt`, `nZAtt`, `iMin`..`kMax`, `dxUmInput`, `mutationEpoch`, `testHookEverUsed`,
`acceptedEnvironmentEventCount`, `closedPlacedFillVaporUnits`, `currentTemperatureSegmentStartFill`,
and the method `sweepAggregate` (replaced). Sources: `prepared-kinetics.test.ts:17-121`,
`surface-cycle-hardening.test.ts:31-39`, `timeline-environment.test.ts:35-45`,
`lk-resume.test.ts:31-52`, `monopole-far-field.test.ts:41-46`, `lk-solver.test.ts:683-691`,
`1155-1173`, `1201`, `lk-balance-policy.test.ts:1044-1048`, `lk-cycle-phase.test.ts:30-35`.
Renaming any of these fails an existing test. No test enumerates the solver's own properties, so
new private fields are safe.

---

## 16. Traps this map found (each would break an existing test, a rule or a byte-stability claim)

1. The static-shape test on the live `relaxField`, `sweep`/`sweepAggregate` and `boundaryState`
   (§3.5 item 1).
2. The instance-replaced `sweepAggregate` and its 6-tuple (§3.5 item 2).
3. Report shapes: the discovery runner writes whole `RelaxationReport`/`SurfaceReport` objects; mode
   counters as always-present keys would change default-path output bytes (§13). Counters can live
   on solver accessors, or appear only in non-default modes.
4. `core/src/libbrecht.ts` is byte-pinned; the completion goes in `lk-solver.ts` (§1).
5. Vitest globs are fixed by an existing test: WP3 tests go in an existing workspace's test folder
   (§14).
6. Rule 7 identifiers and Greek letters in accelerator code and in the protocol's inline code (§3.5).
7. The hook guard must stay the first validation (§10).
8. Restore branch: new readonly fields must be assigned on the adoption path too (§10, §11).
9. Accelerated history restart breaks the harness's chunked-relaxation equality (§3.5 item 6).
10. `encodeLKCheckpoint` cannot see a mode (§11).
11. Decision 0064's v7 refusals already cover timeline events and the width options; event mode
    must add its own timeline and noise refusals before `beginMutation`.

---

## 17. Data locators for tests (ii)-(iv)

- G3 rows, `evidence/hil-front-forecast-2026-11-26/registered-roster.json`: `fw26-hil-a-s4p375-c025`
  (queue 3, pause after 218 cycles), `-c0125` (queue 4, 434), `-c00625` (queue 8, 868); all -4.5 C,
  sigma 0.003375, 1 atm, M1, N64, 0.35 µm, seed r2 h1, width 3, early-only cutoff 4.375 s; fixed
  v6, monopole, relaxTol 1e-9, divTol 1e-7, cap 200000, seed 1, no noise. Discovery runner `FIXED`
  at `runner/src/post-phase10-discovery.ts:261-270`.
- Recorded switches, `evidence/hil-front-forecast-2026-11-26/results.json` rows: c025 cycle 113,
  4.405660600214821 s (group axial12); c0125 cycle 224, 4.380642722495915 s (lateral24); c00625
  cycle 448, 4.382359983941278 s (lateral24). Late by 30.7, 5.6 and 7.4 ms.
- Pause states: the fw26 plan copied each pause pair to permanent analysis staging before resuming
  (`docs/plans/hil-front-forecast-nov26.md:29-31`); NAS `hil-front-forecast@2026-11-26`
  (`docs/nas-assets/manifests/hil-front-forecast/2026-11-26.json`, 8 payload files). Which member
  holds the pause pairs was not checked.
- (iv) checkpoints: `evidence/hil-exploration-2026-11-18/failure-diagnosis-nov22.json:15-69` (rows,
  ticks 621/652/1275, cell, ratio, sha256 `deef48d3…`, `6da710f0…`, `43daaa97…`); their recorded
  paths are in the primary checkout's `out/` tree (not opened). NAS `hil-exploration@2026-11-18`
  includes the ex18 rolling generations "includes 3 solver-error prefixes"
  (`docs/nas-assets/manifests/hil-exploration/2026-11-18-sources.json`); whether generations 621,
  652 and 1275 survive in it was not checked. Rows: `evidence/hil-exploration-2026-11-18/registered-roster.json`
  (double pressure 202650 Pa, width 3, early-only cutoffs 16, 12, 6 s, cfl 0.0125, N64).
  `futureChecks` 1-4: `failure-diagnosis-nov22.json:87-91`.

---

## 18. Open questions for the protocol

See the structured return; each is a choice the record leaves to the protocol or a fact this map
could not settle read-only.

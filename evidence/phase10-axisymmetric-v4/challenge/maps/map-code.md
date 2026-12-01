# V4 code map: the seams the brief's item 12 names

Mapper: a Claude Opus 5.5 subagent of the session, 2026-12-01, read-only for the repository.
Worktree `C:\Users\biao3\Documents\GitHub\snowflake\.claude\worktrees\phase10-two-month-kickoff-2a4432`,
branch `claude/phase10-two-month-kickoff-2a4432`. Locators are `file:line` at HEAD `9c0eadc`,
relative to the worktree.

HEAD moved while this map was made: `1fa4b6b` (WP3 protocol registered) and `f509f38` (Westbrook
check) landed, and the tree now carries an uncommitted change to `solver-cpu/src/lk-solver.ts`
(+370/-6) that this mapper did not make. `git diff --stat 9c0eadc HEAD` over `solver-axi`,
`verification`, `runner/test/suite-integrity.test.ts`, the V1 and V1b evidence, `vitest.config.ts`,
`tsconfig.json`, `scripts/lint-rule7.mjs` and the import audit is empty, so every code locator here
holds at `f509f38` too. The plan's lines did move (+880 in WP4): at `f509f38` the WP4 step list is at
1834, the design note at 1890, the V1-V3 protocol at 1976 and the V1b protocol at 2089. Plan lines
below are given as `9c0eadc` / `f509f38`.

Read in full: `solver-axi/src/*` (10 files), `solver-axi/test/*` (8 files), `verification/axisymmetric/*`
(6 files; in `table.ts` the producers, the V1b section and the V1-V3 parts V4 touches),
`runner/test/suite-integrity.test.ts`, the import audit's refusal code
(`runner/src/phase10-c0v-s6-import-audit.ts:53-87, 595-698, 722-784`), `scripts/lint-rule7.mjs`, the V1b
evidence (README, `table.json` head and line 1063, `rows/` listing, logs) and the V1 `rows/` listing,
and the probe (`v4lib.mts`, `run-v4.mts`, `selftest.log`, `terraces.mts`, `final-analysis.mts`, runs).
Executed, both read-only for the repository, both in this folder:
`grid-sizes.mts` (grid sizes and the start body on the solver's own grid rule) and `rule7-scan.mjs`
(the lint's matcher on the probe folder). Nothing in the repository was edited.

---

## 1. Where a fourth arm `top-terrace` plugs in

### 1.1 The union and its validation (`solver-axi/src/kinetics.ts`)

- `AxiArm`, `kinetics.ts:35-38`: three members today. Add `{ kind: "top-terrace"; set: "M1" }`
  (reuse `AXI_UNIFORM_FACET_SET`, `kinetics.ts:33`).
- `AxiLinearArm = Exclude<AxiArm, { kind: "uniform-facet" }>`, `kinetics.ts:41`. It must also exclude
  the new arm; otherwise `crystalFaceConductance` (`kinetics.ts:117-126`) stops type-checking at
  `arm.alphaHK` (line 125).
- `AxiUniformFacetArm`, `kinetics.ts:43`: add a matching `Extract` type for the new arm.
- `AXI_ARM_KINDS`, `kinetics.ts:45`: add the name (no test reads it).
- `validateArm`, `kinetics.ts:78-98`: add a branch before the final throw (line 97). Keep the three
  existing messages: `newton.test.ts:157-158` matches /uniform-facet/ and /set M1/;
  `steady.test.ts:235-237` matches /alphaHK/ and /unknown arm/.
- `facetLaw(arm: AxiUniformFacetArm, tempC)`, `kinetics.ts:158-169`, prepares one facet. The probe
  builds both laws with synthetic arms, `facetLaw({ kind: "uniform-facet", facet, set: "M1" }, T)`
  (`v4lib.mts:447-450`); that passes `validateArm`. A top-terrace problem carries both laws.

### 1.2 Everything the union reaches (typecheck or routing breaks if left alone)

| Place | Today | Needed |
|---|---|---|
| `kinetics.ts:41, 117-126` | `AxiLinearArm` = absorber or constant | exclude top-terrace |
| `operator.ts:108-111` `assembleOperator` | refuses uniform-facet ("depends on the field", pinned by `newton.test.ts:161`) | refuse top-terrace too; else the four `crystalFaceConductance` calls (`operator.ts:175, 187, 209, 221`) fail typecheck |
| `newton.ts:85-99, 115-121, 212-234, 244-315` | `NewtonProblem.arm`, `requireUniformFacet` (line 117), `NewtonResult.arm` typed uniform-facet; one law per problem | a per-cell-law problem and closure, and a Newton entry for it (section 1.3) |
| `steady.ts:146-162` `solveSteady` | uniform-facet at 148, else `buildSteadyOperator` (152, into `assembleOperator`) | a third route if check 5's two starts go through steady.ts (section 1.4) |
| `growth.ts:224-229, 252-271` | `uniform` is null for any other arm, so line 229 and the branch at 252 send it to `assembleOperator` | a third branch (section 1.5) |
| `verification/axisymmetric/references.ts:52-57, 64-81` | `arm.alphaHK` after excluding absorber and uniform-facet (lines 55, 77) | a throw for top-terrace; `tsconfig.json:15` includes `verification/**/*.ts`, so this fails typecheck otherwise. This edits V1-V3 reference code (no digest changes) |
| `checks.ts:328-486` `harnessOperator` | a closure only for uniform-facet (359-367); per-cell coefficient (402-408) | a top-terrace branch or a separate copy function (section 2) |
| `checks.ts:298-319` `harnessSurfaceValue` | takes a uniform-facet arm (facet, set) | callable per cell with a synthetic arm, or a copy that takes the facet |
| `cases.ts:239`; `table.ts:1488, 2265, 2620-2636, 2729, 2935` | V1-V3 and V1b only | no change; V4 gets its own code |

### 1.3 Closure, Jacobian and Newton entry points

Reused unchanged:
- `surfaceValue(law, sigmaP, areaFactor, halfWidthM, kineticLengthM)`, `kinetics.ts:188-209`: imported by
  `newton.ts:45`, called at `newton.ts:133`. This is where the V1b closure control replaces the
  module (comment `kinetics.ts:184-186`).
- `facetCoefficient`, `kinetics.ts:172-174`; `jacobianCoefficient`, `kinetics.ts:216-220` (zero
  wherever alphaHK is zero).
- `crystalFaceConductanceAt(physics, A, h/2, F, coefficient)`, `kinetics.ts:134-142`. With coefficient 1
  it is the constant arm's `D A / (h/2 + F X0)` bit for bit.
- `crystalConductances(geometry, physics, coefficient)`, `operator.ts:361-392`: one coefficient per cell,
  faces summed west, east, south, north. It reads F from `base.areaFactor[p]` (line 374), so F = 1 on
  top terraces must sit in `geometry.base.areaFactor` (the probe's way, `v4lib.mts:510-526`) or come in
  as a new argument.
- `operatorFromCrystal(geometry, arm, crystalG, rhs)`, `operator.ts:402-423`: Picard form when `rhs` is
  null, Jacobian form otherwise. It returns `{ ...base, arm, diag, rhs, crystalG }` (422), so the
  published `areaFactor` is `base.areaFactor`, F = 1 included.
- `enclosedVaporCells` (`operator.ts:430-458`), `residualMeasures` (`pcg.ts:274-297`),
  `solvePcgToTargets` (`pcg.ts:345-426`), `matrixUptake` (`newton.ts:168-175`), `innerTargets`
  (178-185), `outerTestHolds` (188-193).

New:
- A per-cell-law closure. `facetClosure` (`newton.ts:124-145`) applies one law to every boundary cell.
  The probe's `mixedClosure` (`v4lib.mts:162-199`): coefficient-one cells take coefficient 1 and
  derivative 1, so their Jacobian conductance equals their conductance exactly; top-terrace cells take
  `surfaceValue` at F = 1 with their facet's law, and `facetCoefficient`/`jacobianCoefficient` there.
  Both conductance sets then come from `crystalConductances` (as `newton.ts:142-143`).
- A Newton loop for it. `solveNewton` (`newton.ts:244-315`) refuses any other arm (245). The probe's
  `solveMixed` (`v4lib.mts:215-264`) is the same loop built from the exported pieces above. Its
  selftest: forced to the basal law on every cell at the window F, it reproduced `solveNewton` bit for
  bit (0 of 6,375 field entries, 5 steps each; `selftest.log`). A sibling function leaves V1b's code
  untouched; a generalized `solveNewton` must keep the uniform-facet call sequence exactly.
- Limits unchanged and pinned: outer 1e-11, 50 steps, inner floors 1e-12 and 1e-9, forcing 1e-3
  (`newton.ts:68-82`); balance 1e-9 and 20,000 iterations (`pcg.ts:23-27`); `newton.test.ts:523-526`.

### 1.4 Steady solve (check 5's two starts)

- `UNIFORM_FACET_STEADY_STARTS` = zero and constant-arm (`steady.ts:41-42`). `constantArmForStart`
  (`steady.ts:93-96`) gives alphaHK(facet, T, sigma_inf); the brief's second start is the constant
  arm at coefficient one, which is new.
- Template: `solveSteadyUniformFacet` (`steady.ts:98-143`): the constant arm solved by `solveSteady`'s
  own linear path (123, window F everywhere), then Newton from its field (131). `validateArm` already
  admits a constant alphaHK of 1 (`kinetics.ts:81`).
- Either a top-terrace route here or the producer calls the mixed Newton twice on the start body. A
  test should hold the growth's first event equal to the zero-start steady solve, as
  `newton.test.ts:645-648` does for uniform-facet.

### 1.5 Growth: routing, the rebuild after each completion, F = 1 on top terraces

- Routing today (`growth.ts`): 226 `uniform = arm.kind === "uniform-facet" ? arm : null`; 228 builds
  `geometry` only for uniform-facet; 229 calls `assembleOperator` for every other arm; 252
  `geometry === null || uniform === null || law === null` sends every non-uniform arm to the linear
  path.
- Rebuild after each completion: at the top of every event with index > 0. Linear arms: 253
  `assembleOperator(grid, filled, ...)` recomputes faces (`operator.ts:162`, `crystalFaceMask`) and the
  window F (`operator.ts:131`, `areaFactors`). Uniform-facet: 262 `assembleCrystalGeometry(...)`
  (`operator.ts:331-354`: the absorber base gives faces, areas, volumes, window F, coupling sums and
  the boundary list). Event 0's geometry is built before the loop (228-229).
- Completions set `filled[p] = 1`, `fill[p] = 0`, `field[p] = 0` (360-362); the warm start zeroes
  filled cells again (255, 264).
- A top-terrace branch, as the probe's `build()` (`v4lib.mts:507-558`): at every event,
  `assembleCrystalGeometry`; classify `filled`; copy `base.areaFactor` and set 1 on top-terrace cells;
  a new geometry object `{ ...geometry, base: { ...geometry.base, areaFactor: F } }`; the mixed Newton
  from the warm field (first event from u = 0); then `operator = result.operator`,
  `field = result.u` and the solve record via `newtonSolveRecord` (174-194). Rates (294-311), the step
  (335-352) and completions (353-370) are shared and unchanged.
- Copy, never write in place: `operatorFromCrystal` shares off-diagonal, volume, area and factor
  arrays with the base (`operator.ts:400`).
- Per-solve top-terrace runs (brief item 7): a new optional field on `GrowthEvent` (98-118). The V1-V3
  and V1b assemblers rebuild each event field by field (`table.ts:619-630`, `2380-2410`), so a new event
  field never reaches their row records. A new `GrowthSolveRecord` field would: `table.ts:623` spreads
  `{ ...event.solve }`. Keep any new solve field undefined on the existing arms.

### 1.6 End time and 4 s readout: section 6.

### 1.7 Probe code to solver seam

| Probe (`v4lib.mts`) | Seam |
|---|---|
| `classify` 68-141 | new `solver-axi/src/terrace.ts` |
| `mixedClosure` 162-199, `solveMixed` 215-264 | `newton.ts` (closure, Newton entry) |
| `build()` 507-558 (F override 510-526) | `growth.ts` top-terrace branch, `terrace.ts` F function |
| end-time cut 618-628 | `growth.ts` between 313 and 316 |
| `measureShape` 283-354 | harness `shapes.ts` or a new harness file |
| `makeCase` 422-434 | `cases.ts` V4 roster: `makeAxiGrid` with integer core cells, the `disc` body |

---

## 2. The V1b harness's own copies, and what a classifier copy needs

- Imports: `checks.ts:18-19`. Runtime only from `@vcc/core`; `import type` only from solver-axi. That is
  why a module replacement reaches the solver and not the copy (`checks.ts:4-10`,
  `negative-controls.test.ts:3-5`). Keep it so for every V4 copy.
- Copies of item 2: `harnessAxis`/`harnessGrid` (`checks.ts:86-157`), `harnessPhysics` (167-175,
  generic in T), `harnessOccupancy` (178-190), `harnessCrystalFaces` (197-205, bits 1, 2, 4, 8 as the
  solver's), `WINDOW` (208-214) and `harnessAreaFactor` (236-258; axis and mirror plane always
  mirrored, outer faces only when no-flux, 219-233).
- Closure copy: `harnessSurfaceValue(arm, tempC, sigmaP, F, h/2, X0)` (`checks.ts:298-319`): core's
  `alphaHK` called unprepared, its own bisection to adjacent doubles keeping the smaller |g|, in the
  solver's order of arithmetic. Pinned equal to the solver's double (`harness.test.ts:1436-1462`).
- Operator copy: `harnessOperator(grid, occupancy, physics, arm, outer, sigma_inf, closure?)`
  (`checks.ts:328-486`): faces in the solver's order west, east, south, north (412-457); crystal face
  `(D * area) / (half + (factor * kineticLength) / coefficient)` (370-371); right side
  `-crystal * sigma_inf` (461). Uniform-facet needs `{ tempC, u }` (360-362); any other arm with a
  closure throws (363-365). Pinned: rebuilds the solver's A_G bit for bit at both converged fields of
  `v1bs-8-basal` (`harness.test.ts:1464-1503`).
- Check 3 (V1b): `check3FacetConvergence` (`checks.ts:976-998`). Per solve: `harnessResidual`
  (500-534) gives `||D_G^-1 r||_2 / ||D_G^-1 b_G||_2 <= 1e-11` (`V1B_OUTER_LIMIT`, 956); balance from
  `harnessFluxTotals` (537-547) <= 1e-9; uptake agreement <= 1e-10; reported converged. Static rows build
  the copy at each published field (`table.ts:2739-2744, 2764-2775`). Growing rows recompute the final
  solve from the published field and test every event's recorded measures (`table.ts:2985-3027`),
  because earlier fields are not published.
- Check 2: `check2Matrix` (`checks.ts:630-689`): structure (identity rows on ice, signs, exact
  symmetry, nothing across the axis or mirror plane or into ice, outer conductance only on edge
  cells) and every entry (diag, off-diagonals, crystalG, outerG, rhs) against the copy to 1e-12 of the
  copy's diagonal. It sees the closure through crystalG (plan line 1287 / 2167, the V1b correction).
- Check 7: `check7AreaFactor(copy, solverFactors, unitExpected)` (`checks.ts:924-947`):
  1 <= F <= sqrt 2 on boundary cells (935) and the solver's F equal to the copy's on every empty cell.

What a classifier copy needs (checks 3, 7 and 12 of V4):
1. Its own classification from the occupancy alone, written from the protocol's text (the brief's R1
   to R7 readings), on `harnessCrystalFaces` bits. No runtime import from solver-axi: otherwise the
   classifier control would also mutate the copy and check 12 could not fail.
2. Per boundary cell: class (none, basal up or down, prism out or in, kink, concave), its run (kind,
   line, ends), the top flag and the law (one, basal, prism).
3. F per cell: 1 on its own top-terrace cells, `harnessAreaFactor` elsewhere, stored in the copy's
   `areaFactor` so `check7AreaFactor` can be reused with `unitExpected` false.
4. Closure per cell: top terrace, the copy's surface value at F = 1 with core's
   alphaHK(law's facet, -5 C, s, M1); coefficient one, coefficient 1 with the window F (`x / 1` keeps the
   bits). Keep the solver's order of arithmetic: the probe's largest outer measures were 9.931e-12
   (`runs/h0.05-s1-t4-K1.json`) and 9.904e-12 (`runs/h0.1-s1-t8-K1.json`) against 1e-11, so a copy that
   reorders a sum could fail check 3 on a converged solve.
5. What the solver must publish per state (4 s, 8 s, and the start body for check 5): filled cells,
   u, the A_G arrays, and its class and law per boundary cell, either as field arrays or as an
   (i, j, class, law) list like the row's `areaFactors` list (`table.ts:256-257`).
6. Option: every row records every completion, so the harness can rebuild the occupancy at every event
   (as `v1bGrowthIdentityProblem` already does, `table.ts:2912-2924`) and classify at every solve. Check
   12 would then cover every solve's runs, and the rim-top width would come from the harness's own
   classification instead of the solver's report. Classification is linear in the cell count.

---

## 3. Check 11

Today (V1b, the 46 V1-V3 rows):
- `check11Regression(registeredIds, input)`, `checks.ts:1114-1155`. Each registered id needs a committed
  digest, a rerun row record and its field file; the rerun file's sha256 and bytes must equal its own
  record's and the committed record's. A committed record outside the list is a problem; a stray rerun
  row is only reported (`unregistered`).
- Input: `readRegressionInput(regressionDirectory, committedDirectory = COMMITTED_V1V3_ROWS)`,
  `main.ts:381-410`; the default is `main.ts:58`, `evidence/phase10-axisymmetric-v1/rows/`. Committed:
  each `<id>.row.json`'s `field.sha256` and `field.bytes`. Rerun: each `<id>.row.json` and its
  `<id>.field.f64` hashed as read (401-406).
- Use: `assembleV1bTable` calls `check11Regression(AXI_CASES ids, regression)` and refuses to assemble
  unless it passes (`table.ts:3257-3267`); `runV1bTable` reads `--regression` (`main.ts:412-426`).
- Tests: `harness.test.ts:1506-1547`. Record: `evidence/phase10-axisymmetric-v1b/table.json` line 1063,
  46 of 46 equal.

For V4 (46 V1-V3 rows and 20 V1b rows):
- V1-V3 committed digests: `evidence/phase10-axisymmetric-v1/rows/<id>.row.json`, keys `field.sha256`,
  `field.bytes` (46 records; 54,960,528 field bytes in all). The fields sit in the ignored
  `out/phase10-axisymmetric/rows/`.
- V1b committed digests: `evidence/phase10-axisymmetric-v1b/rows/<id>.row.json`, same keys (20 records;
  24,814,688 bytes). Fields in the ignored `out/phase10-axisymmetric-v1b/rows/`. Layouts: uniform-facet
  static rows `V1B_FIELD_ARRAY_NAMES` (`table.ts:2005-2020`), the two controls `FIELD_ARRAY_NAMES`
  (131-146), growing rows `GROWTH_FIELD_ARRAY_NAMES` (153-168).
- Reruns after the V4 code: `rows --out out/phase10-axisymmetric-v4/v1v3-regression` (no `--set`) and
  `rows --set v1b --out out/phase10-axisymmetric-v4/v1b-regression`. From the V1b logs, summed per row:
  147.3 s for the 46 rows (`evidence/phase10-axisymmetric-v1b/regression.log`) and 295.8 s for the 20
  (`rows.log`). Separate directories, so they may run as two processes, as V1b did.
- Two readings: `check11Regression(AXI_CASES ids, readRegressionInput(v1v3Dir))` and
  `check11Regression(V1B_CASES ids, readRegressionInput(v1bDir, evidence/phase10-axisymmetric-v1b/rows/))`.
  The V4 table refuses unless both pass. A single call needs both maps merged and the 66 ids; two calls
  keep the problem lists apart.
- Bitwise only on the pinned Node: `.nvmrc` 24.13.1; `node --version` here v24.13.1; the V1b rerun
  matched 46 of 46 on v24.13.1 (V1b README line 98).

---

## 4. The suite floor for solver-axi

- Now: `runner/test/suite-integrity.test.ts:31`, `{ dir: "solver-axi/test", glob: "solver-axi/test/**/*.test.ts", floor: 8 }`.
  `solver-axi/test` holds 8 files: grid, growth, harness, import-boundary, negative-controls, newton,
  operator, steady.
- With `terrace.test.ts`: 9 files. The registered change is the floor 8 to 9 on line 31, nothing else.
  `vitest.config.ts:9` already includes the glob, and lines 52-60 of the suite test require the include
  list to equal the registered globs exactly, so no glob is added. `tsconfig.json:14` already covers
  `solver-axi/test/**/*.ts`. The count test (62-68) uses "at least", so it passes without the raise;
  raising it is the registered act (comment 32-33). V1b made the same one-line change, 7 to 8, in
  `6c2ad4f`. No other runner test names solver-axi.

---

## 5. Traps

### 5.1 Field digests of the 66 committed rows

Code whose arithmetic feeds them (a reordered sum changes a digest; check 11 is the guard):
- V1-V3 static: `grid.ts` (`axisEdges`, `makeAxiGrid`); `body.ts` (`fillByCentre`, `crystalFaceMask`,
  `mirroredOccupancy`, `areaFactorAt`, `areaFactors`); `rings.ts`; `operator.ts` `assembleOperator`
  (100-268), `applyOperator`, `residual`, `fluxTotals`; `kinetics.ts` `crystalFaceConductance`;
  `pcg.ts` `incompleteCholesky`, `applyPreconditioner`, `solvePcg` (179-248); `steady.ts`
  `startingField`; the array order of `fieldArrays` (`table.ts:131-146, 377-401`).
- V1-V3 growth: the linear path and the shared stepping (`growth.ts:248-386`); `growthFieldArrays`
  (`table.ts:570-590`).
- V1b: `assembleCrystalGeometry`, `crystalConductances`, `operatorFromCrystal` (`operator.ts:331-423`);
  `crystalFaceConductanceAt`, `surfaceValue`, `facetCoefficient`, `jacobianCoefficient`; all of
  `newton.ts`; `residualMeasures`, `solvePcgToTargets`; `steady.ts:93-143`; the Newton path
  `growth.ts:261-271`; `v1bFieldArrays` and `v1bGrowthFieldArrays` (`table.ts:2244-2271, 2331-2351`).
- `core/src/libbrecht.ts` is pinned (`d18d3086…`) and not edited.

Safe pattern: add branches and new functions; do not refactor these. If the growth loop moves into a
shared private function, every expression and loop order must stay as it is.

### 5.2 Tests that pin behaviour

- `growth.test.ts:164-227`: `vi.doMock("../src/pcg.ts")` counts `solvePcg` calls and expects exactly 3
  for `v1g-16-a0p1` (line 188). No extra `solvePcg` call may appear on the linear growth path, for
  instance a check-5 start inside `growCrystal`.
- `growth.test.ts:229-233`: messages /end radius factor/, /start crystal is empty/, /occupancy/.
  `74-122`: under the radius rule only the last event reaches the target, it completes nothing, and
  every final fill is below 1 - 1e-12.
- `newton.test.ts:161` /depends on the field/; 154-168; 301-326 (`operatorFromCrystal` equals
  `assembleOperator` bit for bit, `areaFactor` included: do not alter `assembleCrystalGeometry`); 634-672
  (58 events, +5.1968%).
- `steady.test.ts:231-238`: messages.
- `harness.test.ts:173-191` and `1227-1285` pin the 46-row and 20-row rosters and the forecasts
  F27-F29 and F34-F36. Keep V4 in its own roster export; appending to `AXI_CASES` or `V1B_CASES` would
  break them and change check 11's id lists. `1538-1546` needs exactly the 46 committed records.
- The tables' identity checks compare `row.case` with the roster by JSON (`table.ts:1006, 2590`): do
  not add fields to `AxiCase` or `V1bCase`.
- `vitest.config.ts:15`: 120,000 ms per test, one worker (22). V4 tests belong at 0.4 µm (probe: 1.1 s
  to 8 s, 0.5 s to 4 s).

### 5.3 Typecheck

Section 1.2. `npm test` runs `lint:rule7`, then both typechecks, then Vitest (`package.json:24`), so a
missed narrowing stops the whole suite.

### 5.4 Rule 7

- `scripts/lint-rule7.mjs` checks every identifier token in code files, comments included (`.ts` and
  other code extensions, 55-59; `violationsInLine` 72-82), and in Markdown the inline code spans and
  fenced blocks (`violationsInSpans` 90-103, `checkFile` 105-146). A token fails when it is the bare
  stem in any case, or the stem followed by a digit, an underscore, a dollar or a capital (62, 64).
  Allowed: the prefixes `alphaHK` and `ggThresh` (65) and three exact Reiter names (66). A bare Greek
  letter fails unless a subscript digit follows (69). A line carrying `rule7-waive: <reason>` is
  skipped (70).
- Name every V4 law or coefficient identifier with the `alphaHK` prefix (for instance
  `alphaHKTopTerrace`) or without the stem, and write comments the same way.
- `.mts`, `.txt`, `.log` and `.json` are skipped by extension, even with `--file` (`checkFile`
  returns nothing for them, line 114). The probe and challenge folders committed with the registration
  need the matcher run by hand, as the V1-V3 protocol did (plan line 1207 / 2087). Run here with
  `rule7-scan.mjs` on `scratchpad\v4-probe`: 147 files, 0 tokens, 0 `Math.random` lines.

### 5.5 The import audit (check 9)

- `import-boundary.test.ts:19-37` runs `phase10C0VS6ImportClosure` on `solver-axi/src/index.ts`. Closure
  paths only under `solver-axi/src/` and `core/src/`; no external package, builtin module, forbidden
  path or test-hook identifier. `terrace.ts` is audited only if `index.ts` or a module it reaches
  imports it; the brief exports it from `index.ts`. The test's module list (27) is a subset check and
  needs no edit.
- The audit throws on any identifier named `require`, `eval`, `Function`, `createRequire`,
  `getBuiltinModule`, `constructor` or `__proto__` (59-61, 641-653, computed access included) and
  `global`, `globalThis`, `module`, `process` or `Reflect` (62-64, 654-666), even as a local variable or a
  property name; on `Object.create` (except `Object.create(null)`), `defineProperty`,
  `defineProperties`, `getPrototypeOf`, `setPrototypeOf` (65-67, 667-684); on `node:module`/`vm` loaders
  (599-603) and unregistered external packages (606-610). It reports `testAlphaOverride`,
  `testExtraSeedSites` and `testMode` (53-57, 614-616), and the test asserts none: never name a growth
  option `testMode`.
- It binds the root `package.json`, `package-lock.json`, `tsconfig.json` and the workspace manifests to
  HEAD (`import-boundary.test.ts:8-10`). V4 needs no root change: `tsconfig.json:13` already includes
  `solver-axi/src/**/*.ts`.
- solver-axi has no clock: timing stays in the harness (`main.ts:205, 209`), not in `src`.

### 5.6 Module replacement (`negative-controls.test.ts`)

- Pattern: hoisted flags (26-32); one `vi.mock(path, async (importOriginal) => ({ ...original, fn: wrapper }))`
  per module (rings 34-45, body 47-63, kinetics 65-80); each control sets its flag in try/finally
  (171-230, 319-359); rows go through the harness producer and are scored by the table's row
  function (128-153, 263-287); a last test checks the solver is restored (244-248, 361-368).
  `growth.test.ts:172-226` shows the per-test variant: `vi.resetModules`, `vi.doMock`, dynamic import.
- The replaced export must be the binding the solver module imports. A call from one export of
  `terrace.ts` to another is not replaced (`kinetics.ts:184-186` says this for `surfaceValue`). For
  "every terrace a top terrace", wrap the classifier export that growth and Newton import and
  post-process its result; for "F not reset to one", replace the export that sets F = 1.
- The classifier control is vacuous on the start cylinder: every run there is already a top terrace
  (`selftest.log`, "cylinder 5 x 8 cells": basal axis/edge TOP, prism mirror/edge TOP; the corner's
  diagonal cell has no face). Run it on a state with a step: the 0.4 µm row after the hollow forms
  (D 1.02 µm at 8 s in the probe) or a hand-built hollow. The F control is not vacuous at the start:
  top-terrace cells within 3 cells of the corner have a window F above 1.
- The `...original` spread passes new exports through the existing mocks unchanged; their flags
  default to false.

### 5.7 Harness producers and I/O

- `registeredConditions()` (`table.ts:347-349`) is -15 C, and the V1b growth producer fixes
  `GROWTH_END_FACTOR` 1.5 (`table.ts:2319-2326`). V4 needs its own producer at -5 C with the end time.
- One process per output directory: `acquireLock(join(dir, "rows.lock"))` (`main.ts:126-143`, used at
  193 and 293). Parallel V4 rows in one directory stop with "another harness process ... holds". Give
  each process its own directory and let the table read them, or lock per row.
- One field file per row, named `<id>.field.f64`: `readRowInputs` (`main.ts:350-369`, 356-365),
  `readRegressionInput` (401-406), `checkField` (`table.ts:1070-1088`; lengths n, (nr + 1) nz and nr).
  Two published states mean one file holding both states' arrays under distinct names, or extended
  readers.
- `rosterSet` accepts only `v1b` (`main.ts:281-286`); `axisymmetricCli` switch at 501-536.
- `assembleV1bGrowthRow` throws on an event without a Newton record (`table.ts:2382`).
- `formatJson` keeps an event on one line only when every value is a scalar, a flat number array or an
  object of scalars (`main.ts:74-95`); runs coded as numbers keep records compact.
- Row size: the largest V1b row record is 826,264 bytes for 985 events (about 840 bytes per event);
  `v4t-0p05` has about 3,630 events plus every solve's top-terrace runs.
- The harness loads `@vcc/solver-cpu` (`references.ts:10`, `harness.test.ts:21`), whose index re-exports
  `./lk-solver.ts` (`solver-cpu/src/index.ts:3`). No V4 number depends on it, but a broken
  `lk-solver.ts` stops `main.ts`, the harness tests and every test that imports `table.ts`
  (growth, negative-controls) at load time. The tree now has an uncommitted WP3 change there: run
  check 11, the rows and the exact suite on a committed tree.

### 5.8 Growth semantics at the cut

- `check8Growth` flags any fill at or above 1 - 1e-12 as "should have completed" (`checks.ts:891`), and
  `harnessLedger` counts a step's supply only for events with `converged && !reachesTarget` (857). The
  cut event must have its supply counted (`reachesTarget` false, or a flag the V4 ledger reads). A
  cell that reaches 1 - 1e-12 exactly at t_end and is left uncompleted ("no completion") would fail
  check 8 unless the protocol says what happens. The probe clips with `Math.min(f, 1)`
  (`v4lib.mts:622`); a clip hides any excess.
- `GrowthResult.final` is "the state at the start of the last event" under the radius rule
  (`growth.ts:17-20, 149`). Under the time rule it is the state at t_end after the partial advance, and
  the ledger includes the cut step's supply.
- A crystal face outside the uniform core throws a plain Error, not a named failure
  (`operator.ts:164-166`). The enclosed-vapor refusal applies to every Newton solve (`newton.ts:283`).

### 5.9 Probe agreement and the measures

- The probe's stepping mirrors `growCrystal`'s arithmetic: the same uptake, completion-time, ulp
  shortening and completion expressions (`v4lib.mts:596-662` against `growth.ts:294-370`), and its
  Newton port equals `solveNewton` bit for bit (`selftest.log`). Only its supply ledger groups
  differently (`(totalRate * step) / cIce` against `massRateHalf * step`). The `v4t` rows can therefore
  agree with the probe far inside 0.1%, possibly bit for bit.
- The probe's rim-top width (`terraces.mts:16-54`) is time-weighted over the second half of the solves
  counted by index (lines 36-37, `Math.floor(w.length * t0)` with `t0` 0.5 at line 54), and a tie keeps
  the first run found, the smaller r (`run[1] > best[1]`, line 25). The brief registers 4 to 8 s by
  time and ties to the larger r. The probe's 2.55 to 3.98 cells were measured on the probe's
  definition; its `terraceHistory` in each run JSON holds what is needed to remeasure on the brief's.
- The probe's rim-cell surface values at 4 s come from `final-analysis.mts:28`, a fresh solve from u = 0
  on the final crystal, not the last solve's field; they agree to the solve tolerance.
- Start body: the harness's `disc` body (`cases.ts:54`, `shapes.ts:26-27`, strict `<`) with
  `radiusCells` 2 µm / h and `halfThicknessCells` 4 µm / h gives exactly the probe's fill on all five
  grids (`grid-sizes.mts`: 50, 200, 800 and 3,200 cells; `v4d-0p1` 800).
- Grids on `makeAxiGrid` (`grid-sizes.mts`): 0.4 µm core 16 x 26, n 6,375; 0.2 µm 32 x 52, n 11,781;
  0.1 µm 64 x 104, n 24,564; 0.05 µm 128 x 208, n 60,401; `v4d-0p1` core 80 x 120 at 2,400 µm, n 32,361
  (1.32 times `v4t-0p1`). The first four equal the probe's `table.log`. One growth state's field file is
  about 0.66, 1.23, 2.56, 6.29 and 3.37 MB.

---

## 6. A fixed end time

Today: no. `GrowthProblem` (`growth.ts:52-61`) has only `endRadiusFactor`, validated finite and above
one (210-212). The loop (248) ends only when the mass-equivalent radius reaches the target, interpolated
inside the step with no fill advanced (316-333), or when a solve fails (276-292). The probe wrote its own
loop (`v4lib.mts:440-749`).

Smallest change:
1. Cut. After `massRateHalf` and `massNow` (312-313), when an end time is set and
   `earliest >= endTimeS - time` (the probe's test, `v4lib.mts:618`): advance every boundary cell's fill
   by `(rate[p] * remaining) / (cIce * volume[p])` (the step's own form, line 343); add
   `massRateHalf * remaining` to the supply; push a final event (step `remaining`, no completion, its
   supply counted); set the time to `endTimeS`; status reached; stop. Skip the radius test (316) under
   the time rule and skip this block under the radius rule, so the radius rule's arithmetic is
   untouched.
2. Readout. After the ulp shortening (352) and before the completions change `fill` (353), for each
   readout time with `time <= tR < time + step`, keep copies: `filled`; `fill + (rate * (tR - time)) / (cIce * V)`
   in the same form, so it equals a separate run cut at tR bit for bit; `u`, this solve's field; the
   operator; for top-terrace also classes, laws and surface values. In the cut step, readouts before
   `endTimeS` follow the same rule. No event is added, so the 8 s trajectory equals an uninterrupted
   one.
3. API, two shapes:
   (a) optional `endTimeS` and `readoutTimesS` on `GrowthProblem`, exactly one stopping rule. Then
   `endRadiusFactor` becomes optional, and `GrowthResult`'s `endRadiusFactor`, `targetRadiusM`,
   `targetVolumeHalfM3` and `timeToTargetS` need a value or null under the time rule. The V1-V3 and
   V1b assemblers read them as numbers (`table.ts:615-618`, `2376-2379`; row type at 322-325), so their
   types would need edits.
   (b) a sibling export for growth to a time, sharing a private loop with `growCrystal`. `growCrystal`'s
   signature, result and callers stay untouched, and no harness code that produced the 66 rows
   changes.
4. Tests: an end-time run's events before the cut equal, bit for bit, the first events of a
   radius-rule run of the same case whose target lies beyond the end time; a readout at tR equals a
   separate run with `endTimeS = tR` bit for bit; the ledger closes with the cut step; the existing
   growth tests pass unmodified.

Edge: if `earliest` equals `endTimeS - time` exactly, a 4 s run cuts there without completing, while
the 8 s run completes at 4 s and reads out after the completion. It has measure zero, but the protocol
should say which state is "in force at 4 s".

---

## 7. Decisions the code leaves to the protocol

1. End-time API: optional fields on `GrowthProblem` (touches the V1-V3 and V1b assemblers' types) or a
   sibling export sharing a private loop (touches nothing that produced the 66 rows).
2. Field publication for two states: one `<id>.field.f64` holding both states' arrays, or two files
   (the readers assume one, `main.ts:356-365`); and where the solver's class and law per boundary cell
   are published (field arrays or a row list).
3. Parallel rows against the per-directory `rows.lock`: one directory per process, or a per-row lock.
4. The cut event: `reachesTarget` false or a new flag the V4 ledger reads; what happens to a fill at or
   above 1 - 1e-12 at t_end (check 8 flags it); whether the probe's `Math.min(f, 1)` clip is kept.
5. The rim-top width: the brief's definition (4 to 8 s by time, ties to the larger r) is not the one
   the probe measured (second half of the solves by index, ties to the smaller r); remeasure the probe
   runs before setting the "2 to 6 cells" forecast.
6. Check 12's scope: the published states only, or every solve rebuilt from the recorded completions.
7. The state "in force at 4 s" when an event lands exactly on 4 s.
8. Check 5 for `top-terrace`: a steady.ts route with the coefficient-one start, or two direct mixed
   Newton solves in the producer; and whether `v4u` and `v4k` rows get check 5 at all (V1b's growing
   rows did not).
9. Whether editing `references.ts:52-57, 64-81` (a throw for the new arm, needed for typecheck) is
   acceptable as a V1-V3 harness edit that changes no digest.

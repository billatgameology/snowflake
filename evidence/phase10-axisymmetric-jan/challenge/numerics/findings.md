# Numerics challenge: WP4 January protocol draft (scratch, not evidence)

- **Reviewer:** Claude Opus 5.5, a subagent in the workflow's "numerics challenge" step, 2026-12-01 (runs 2026-12-02 UTC). I wrote neither the probe nor the draft.
- **Shared context:** the same model as the probe author and the drafter (both Claude Opus 5.5 subagents, per the probe report), but none of their conversation. I saw the task text (the full draft and the probe report); AGENTS.md; `docs/phase6-lessons.md`; `docs/PROGRESS.md`; the plan's operating rules, WP4 list, V4 protocol and January design note; V4's README; the `probe/` and `drafter/` folders; parts of `solver-axi/src` (`terrace.ts`, `kinetics.ts`, `newton.ts`, `grid.ts`); and parts of the harness (`measures.ts`, `checks.ts`, `table.ts`).
- **What I did not do:** I edited no repository file and ran no registered row into `out/`. No 0.05 µm row was run.
- **findings.md was not written:** the harness refuses report files from subagents, so this text is the record.
- **Scope:** numerics and development evidence only. Nothing here is a physical or validation claim.

**Summary.** I found one blocker, four should-fix items and eleven notes. All six probe rows I reran match the probe bit for bit. The walk written from item 3's text reproduces the probe's estimator. All three registered controls can fail. The cost arithmetic checks out.

## What I re-executed

1. **Six probe rows, with the probe's own `run.mts`:** `at-0p4`, `at-0p2`, `at-0p1`, `sl-0p4`, `sl-0p2` and `sl-0p1`, with outputs written to `runs\` here. All six are identical to `probe/runs/*.json` (`compare-reruns.log`). The comparison covered:
   - `L`, `R0`, `D`, `H0`, `V` and `Rmax` at 4 s and 8 s;
   - every event's time, step and completion count (43, 192, 798, 46, 208 and 863 events);
   - every per-solve record except wall time;
   - the solver maxima;
   - the occupancy and fill digests at both states.

   For example, `sl-0p1` at 8 s: `L` 6.09814, `R0` 2.97575, `D` 1.43835 and `H0` 4.65978 µm.
2. **`stress.mts`:** the `slope` trajectories at 0.4, 0.2 and 0.1 µm through `janlib.mts`'s `growRule`, sampled at 80 uniform times from 4 s to 8 s. The samples do not change the trajectory.
3. **`controls.mts`:** proxies of the three registered controls plus one added control. They run on a copy of the probe's growth loop, which reproduces `sl-0p4` bit for bit when unmutated.
4. **Smaller scripts:**
   - `precondition.mjs` and `margin.mjs`, run on the probe records and on my reruns;
   - `laws.mts`, which evaluates core's M1 laws and `g` at sample values;
   - the Rule 7 lint over 27 scratch files.

## Blocker

**B1. Check 13's 3 µm margin can void `all-top`'s reading at 0.05 µm** (item 8, check 13; item 6, "Not read").

The draft justifies the threshold with "the probe's margins are at least 3.20 and 2.80 µm". But 3.20 µm is `all-top`'s margin in r. Its margin in z falls with each halving: 4.40, 4.00 and 3.70 µm at 0.4, 0.2 and 0.1 µm (`compare.log` lines 324, 335 and 346; `margin.log`).

At 0.05 µm the core holds 208 cells in z, and 3 µm is 60 whole cells. So `jat-0p05` is invalid if `L` at 8 s reaches 7.40 µm. That means:
- an increment of at least 0.70965 µm over `L(0.1)` = 6.69035 µm;
- 1.708 times the last increment (0.41540 µm);
- an `L - 4 µm` pair of 20.87% or more.

The probe's increments give these projections:
- "repeat": `L` 7.1058 µm, a margin of 65 cells (3.25 µm);
- "ratio as last": `L` 7.2685 µm, a margin of 62 cells (3.10 µm).

`L = H0 + D`. `D`'s increments are flat (0.4519, 0.4506 µm) and `H0`'s are shrinking (-0.1534, -0.0352 µm). So check 13 trips only if `D`'s next increment reaches about 0.72 µm, about 1.6 times the last, which is a `D` pair near 24%. That is beyond F52's 12–20%.

The tail is small. But inside it, G5 would read `all-top` "not read" (a failed check) instead of "not converged". F51 and F52 would then close by a rule the draft does not state.

**Fix before registration (one line). Recommended:** give `all-top` rows V4's 2 µm `uniform-facet` margin, the same transfer the draft already makes for `slope`, and print the z projection in check 13's basis. **Alternative:** keep 3 µm and register both that a check-13 failure reads "not read (check 13)" and how F51 and F52 then close. In either case, also state the margin for `jaf` rows.

## Should-fix

**S1. Check 3, and any recomputation at 4 s or 8 s, must name the fills that set `g` at a published state.**

Item 3 holds `g` from the fills at the event's solve "through the solve, the step and any readout in it". The 4 s and 8 s published fills are advanced past that solve. Check 3 says only "at each published state". A copy that uses the state's own fills fails check 3 on every unmutated `slope` row (`stress-0p*.log`, sections D and E):

- **`g` from the published fills against the solve's `g`:**
  - It differs on 1,166 of 1,188, 2,641 of 2,659 and 5,976 of 5,998 (cell, time) samples at 0.4, 0.2 and 0.1 µm.
  - The largest difference in `g` is 0.851, 0.553 and 0.246.
  - The two cross `g = 0.1` on 42, 22 and 38 samples.
- **The outer test at the solve's field:**
  - With the solve's `g` it holds, with a measure of at most 9.998e-13 at all six states.
  - With `g` from the published fills it fails against 1e-11: 1.600e-2 and 2.234e-3 at 0.4 µm (4 s and 8 s), 1.549e-3 and 2.659e-3 at 0.2 µm, and 1.121e-4 and 3.813e-4 at 0.1 µm.

This is not a blocker, because the unmutated-control step would expose it during the build.

**Fix:** in check 3, write "`g` from the fills recorded at the state's solve (events file)". The same applies to the registered reading "the cells that drop below `g` 0.1 with the fills set to zero". The `gsource` split it cites used published fills (probe summary, section 8), and so does control 2's rationale figure "13 of 15". The harness's numbers will therefore differ from the probe's there.

**S2. F52's and F54's bases quote only the "repeat" scenario. The measured trend falls outside three of their ranges.**

`drafter/derive.log` (lines 159 and 164–165) gives the "ratio as last" values:

| Forecast | Measure | "Ratio as last" | Range ends at |
|---|---|---|---|
| F52 | `all-top` `H0 - 4 µm` | -1.90% | -2% |
| F54 | `slope` `D` | 51.18% | 45% |
| F54 | `slope` `L - 4 µm` | 67.20% | 35% |

The probe's increments do not support a repeat for these three measures:
- `all-top` `H0`: order 2.125;
- `slope` `D`: order -1.82;
- `slope` `L - 4 µm`: increments 0.0323, then 0.3723 µm.

The ranges are not set to be certain. **Fix:** state the trend scenario and why each range excludes it, or widen F52's `H0` range to -1%. This affects the forecasts only; no verdict changes.

**S3. No control shows that check 12 sees a walk (membership) error.**

Check 12's Rule 14A text names "another walk". V4 registered a subtle membership control for exactly this reason. Both `slope` controls change heights or `g`, not membership.

A proxy here (`controls.log`) runs a walk that does not stop at convex edges, on `jsl-0p4` to 8 s:
- it changes 3 and 4 facing cells at 4 s and 8 s;
- the unmutated copy disagrees with it at 45 of 46 solves (168 cell-solves);
- it fails check 3 at 1.289e-4 and 1.034e-2.

**Fix:** add this one test, or a mirrored-axis walk.

**S4. Where V4's failure sits, the window is set by convex edges, not by `R_w`** (`stress-0p*.log`, section B).

On the rim top (V4's definition):

| Grid | A convex edge cuts a side | Both sides reach `K` | Mean span |
|---|---|---|---|
| 0.4 µm | 67.3% of samples | 32.7% | 0.513 µm |
| 0.2 µm | 72.0% | 28.0% | 0.568 µm |
| 0.1 µm | 97.0% | 3.0% | 0.480 µm |

All three spans are against 2 `R_w` = 0.8 µm.

There the window is the mesa, and the mesa's width is a lattice length that shrinks with `h`: the probe's `slope` rim top is 1.115, 1.028 and 0.592 µm wide. Over all facing cells, the share cut by a convex edge rises from 32.0% to 34.7% to 41.0%. At 0.1 µm, every prism-in sample is cut (mean span 0.349 µm).

The draft states the mechanism ("a mesa sees only itself") but not its consequence. The second window and the "depends on `R_w`" label test only `R_w`.

**Fix:**
- Report, not deciding, the share of windows cut by a convex edge before `K`, by location.
- Say in the scope that a `slope` reading, either way, cannot separate `R_w` from the occupancy's convex-edge spacing (Rule 13).

## Notes

**N1. The precondition and `g`'s saturation.**
- *The precondition cannot plausibly fail.* "Some facing cell has `g < 0.1` at some solve from 4 to 8 s" holds at 419 of the 443 solves starting in [4, 8) s at 0.1 µm, with none present only 5.4% of the time (`precondition.log`). At 0.05 µm there are about 1,700 such solves. It also does not say whether it applies on each finest row.
- *I found no vacuous pass.* Core's M1 prism law is 0.0002–0.063 at `s` 0.05–0.15% (`laws.log`), so on prism faces `c ≈ g`. At 0.1 µm, `g` lies in [0.1, 0.99) on 89.7% of prism cells and is 0.99 or more on 7.6% of all facing cells. `g < 1` for every finite `t`. The tilt term therefore acts almost everywhere.
- *One-point windows inflate the facet-law count at coarse grids.* They have `t = 0` exactly, and make up 47.8%, 31.0% and 6.7% of facet-law cells at 0.4, 0.2 and 0.1 µm, and 100% of the rim top's at 0.4 µm.
- *Where the facet law acts.* At 0.1 µm, 77% of facet-law cells are prism-out.
- *Suggestion:* put the facet-law share and the `g` bins on G5's `slope` line.

**N2. Bitwise pins.**
- My walk, written from item 3 (after reading `janlib.mts`, so not blind), equals the probe's membership, heights, `t` and `g` bit for bit on 1,188, 2,659 and 5,998 samples.
- Item 3 does not pin "cell centre". With `re[i] + h/2` in place of the grid's midpoint, `t` differs in the last bits on 181, 1,052 and 3,693 of those samples. The harness already uses the midpoint formula (`checks.ts`:166-167); pin it.
- Also pin the Jacobian's grouping as the probe evaluates it: `c + ((1 - g) alphaHK_facet)(sigma0/s)`.
- At `g = 0` that grouping differs from `jacobianCoefficient` by up to 2.33e-16 (`selftest.log` line 32). So `stepped.test.ts`'s "bit for bit" holds there for `s` and the coefficient, not for the Jacobian.

**N3. Check 12 and stale fills.** Check 12 recomputes `g` from the solver's own recorded fills. A solver that used stale fills, and recorded them, passes it. Bitwise probe agreement is what catches stale fills; the rationale should say so.

**N4. Check 5 for `slope`.** For `slope`, both starts carry the window `F`, so the order argument needs only `c(s*) ≤ 1`, which always holds. "`alphaHK(s*) F <= 1`" is `all-top`'s condition.

**N5. "Nearer" in the isolation reading.**
- Define "nearer" (for example, as the absolute difference in percentage points) and the tie rule.
- The `H0` midpoint between `v4t` and `v4u` (-8.535%) lies inside F52's range.
- The probe's 0.2-to-0.1 µm `H0` pair (-8.13%) sat 0.4 points from that midpoint.

**N6. Conditional arms.**
- State what a dropped or unfinished second window gives the `slope` label. As written, "does not read 'converged'" applies "depends on `R_w`" by default.
- `jsw-0p4`, `jsw-0p05` and every `jaf` row have no scratch counterpart. The probe ran `R_w` 0.8 µm only at 0.2 and 0.1 µm, and never ran the floor arm.
- `jaf`'s `d = (k + 1) h` places the boost at each cell's far edge, an O(h) offset; state it as a choice.

**N7. Costs and the one-hour rule.** I verified the arithmetic:

| Item | Value |
|---|---|
| Controls (V4's `v4t`, `v4u`, `v4k` at four grids) | 4,928.9 s |
| Candidates at 0.4–0.1 µm | 291.3 s |
| Candidates at 0.05 µm | 52.7–61.1 min |
| Total | 2.33–2.47 core-hours |
| Load-check baseline | 168.5 ms = 134.47 s / 798 solves |

At V4's harness-to-probe ratio of 1.135, the 34 min base projects to 38.6 min, under the 60 min stop. Load moves the 0.1 µm time by about 14%: my reruns took 118.0 s and 115.7 s with two heavy processes, against 134.47 s and 132.17 s in the probe.

F58's first clause is largely enforced by the stop rule. State whether stopped attempts count toward F58.

**N8. F55.** Name how the share is computed. The ratio of means and the mean of ratios differ by at most 0.03 points on the probe:

| Probe row | Ratio of means | Mean of ratios |
|---|---|---|
| `sl-0p4` | 3.93% | 3.95% |
| `sl-0p2` | 2.26% | 2.29% |
| `sl-0p1` | 5.44% | 5.46% |
| `sl-rw0p8-0p1` | 10.68% | 10.68% |

**N9. Non-finite tilt.** The probe's `gOfTilt` maps a non-finite `t` to `g = 0` without warning. The build should refuse it instead.

**N10. Rule 7.** The lint is clean on 27 files (`probe/`, `drafter/` including `protocol-draft.md`, and this folder). Only `alphaHK` forms appear, and there is no `Math.random`.

**N11. The estimator at the axis and at `K = 1`.**
- *At the axis:* the window is one-sided at the axis in 74.2%, 49.2% and 44.1% of axis-run samples. On a bowl `y = c r^2`, that gives the axis cell `t = c (R_w + h)`. The bias depends on `R_w` but is consistent in `h`.
- *At `K = 1`:* a full window has three points, and their least-squares slope ignores the middle point. So at 0.4 µm a cell's own fill never enters its own tilt unless a side is cut.

## Confirmed

- **Every number the draft cites from the probe checks:**
  - the introduction's pairs;
  - F51: 0.4519 and 0.4506, order 0.004, bound 0.1188, and `v4t` at 0.919;
  - F52 and F54: the admitted factors and the "repeat" pairs;
  - F53: 0.1207 and 0.4266, bound 0.0757, and the 23% rise;
  - F55–F57;
  - the `R_w` pairs 9.81%, 17.75% and 29.27%;
  - control 1's 6 and 15 cells;
  - `v4u`'s 4 s pair of 6.38%;
  - `v4k`'s 0.24%, 0.018%, 1.03% and 0.056%;
  - the costs.
- **All three registered controls can fail** (`controls.log`). Each mutated row reached 8 s with every solve converged. The unmutated copy passes check 3 when `g` comes from the solve's fills (7.568e-12 and 9.038e-13).

| Control | Cells changed (4 s, 8 s) | Solves where check 12 disagrees | Check 3 (4 s, 8 s) |
|---|---|---|---|
| 1 (`tt-0p2` trajectory) | 6 and 15 laws; `F` on 5 and 9 | 201 of 202 (non-top runs) | 2.027e-2, 3.537e-2 |
| 2 (no fills) | 17 and 18 | 42 of 43 | 1.244e-1, 1.046e-1 |
| 3 (no barrier) | 17 and 15 | 45 of 46 | 4.051e-3, 4.653e-3 |

- **Neither candidate passes vacuously:**
  - `D > 0` on every probe row at 4 s and 8 s.
  - `all-top`'s stepped cells are present throughout 4–8 s at 0.2 and 0.1 µm (time-weighted 14.58 and 44.97) and absent 9.9% of the time at 0.4 µm.
  - Beyond N1 there is no vacuous-pass path.
- **`g` rises with `x_s`:** `d/du[u tanh(1/u)] > 0`, because `sinh 2y > 2y`.

## Not checked

- The Rule 12 source pages and records, beyond the monotonicity argument above.
- Any 0.05 µm row. The `R_w` 0.2 and 0.8 µm rows, the `tt` rows, `selftest.mts` and the hook comparison were read from their logs, not rerun.
- `solver-axi`'s `growth.ts` against the probe's engine (I relied on the probe's `selftest` and `compare-hook` logs).
- The control proxies are not an independent check of the closure: they use a copy of the probe's loop and `janlib`'s closure, not module replacement in the solver.
- The six-process January load and the events-file size estimate.
- The draft's governance reading of "before any code", check 11's argument for not rerunning V5, and the 3D oracle.

## Files

All files are in `C:\Users\biao3\AppData\Local\Temp\claude\b9bb4fea776bc6e1\ec92fa2b-049f-4a62-925c-c3d0369768ff\scratchpad\jan-protocol\challenge\numerics\`:

- `compare-reruns.mjs`, `compare-reruns.log`
- `runs\` (the six rerun rows)
- `stress.mts`, `stress-0p4.log`, `stress-0p2.log`, `stress-0p1.log`
- `controls.mts`, `controls.log`
- `precondition.mjs`, `precondition.log`
- `margin.mjs`, `margin.log`
- `laws.mts`, `laws.log`

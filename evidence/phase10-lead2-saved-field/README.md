# Lead 2's saved-field read: tip side and lag at the registered tip stages

Development evidence about one implementation, `aggregate-hv-g1h1-v6`, not a validation claim;
Phase 7 stays on hold. The read follows the
[WP7 lead 2 protocol](../../docs/plans/phase10-two-month-program-nov30.md#wp7-lead-2-protocol-saved-field-read-registered-2026-12-05-before-any-read-code),
registered at `a4273e2` before any read code. The harness and its test were committed at `e8de7e7`.
The read ran on 2026-12-06 at `e8de7e7` on a clean tree (`logs/head-at-start.txt`,
`logs/tree-at-start.txt`). Every number below is copied from `table.json` or a named log.

## Scope, for every reading on this page

> An accounting split of present kinetic demand in saved boundary snapshots of one implementation
> (`aggregate-hv-g1h1-v6`) at -14.4 C and fraction 0.1, one kinetic preparation per row. The tip
> side and the lag are different cells of one geometry, so this is not a fixed-geometry test, and
> partly filled cells get no credit for their fill. Every coarse and h1 prism-enabled stage
> snapshot is the stage's entry state, so those readings say nothing about the plateau after
> entry. The conductance term mixes class composition with each law's dependence on the cell's own
> vapor: no reading isolates attachment, and none says why tips lead in nature. It is development
> evidence about the central plane, not a validation claim.

Operating rule 8: on WP1's 34 static rows v6, whose boundary and fill law v4 and v5 share,
credited the crystal with 0.60 to 0.79 of the vapor the field removed, and production kinetics and
growth were not tested. Arm differences are software ablations (lesson E5).

Terms (protocol items 3 and 4). On the central plane, the tip side P is the boundary cells at
radius T to T + 1, and the lag L the cells at K + 1 to T − 1, with T the tip and K the core.
Rule-zero cells (class [10], or an empty opposing mask) have zero demand whatever the vapor; every
other cell is open. Per open cell q = `alphaHKBoundary` × `sigmaBoundary`, the fill rate in units
of vKin/dx. Over each group's open cells, Q is the mean q, S the mean `sigmaOpp` and A = Q/S. Then
D = Q_P − Q_L = V + W, with the vapor term V = ½(S_P − S_L)(A_P + A_L) and the conductance term
W = ½(A_P − A_L)(S_P + S_L).

## G6's reading

**Row- or stage-dependent.** There are 8 calls of at most 11, all at entry states, 0 s after the
stage entry. No snapshot or row reads "not read".

At six of the eight calls every open cell on both sides is rough, so W is zero to rounding. There
any positive D reads "vapor term dominates" (3V = 3D ≥ 2D): the label says only that the tip
side's open cells saw more vapor than the lag's (see "What the calls are made of").

| Row | Stage | Snapshot | After entry (s) | Call | P rule-zero (share) | L rule-zero (share) |
|---|---|---|---|---|---|---|
| coarse prism-only | tip 8 (2.80 µm) | e17 | 0 | vapor term dominates | 24 (0.667) | 6 (0.333) |
| coarse prism-only | tip 9 (3.15 µm) | e19 | 0 | open tip side not ahead | 24 (0.571) | 6 (0.333) |
| coarse both | tip 8 (2.80 µm) | e17 | 0 | vapor term dominates | 24 (0.667) | 6 (0.333) |
| coarse both | tip 9 (3.15 µm) | e19 | 0 | open tip side not ahead | 24 (0.571) | 6 (0.333) |
| h1-prism-only | tip 16 (2.80 µm) | e33 | 0 | vapor term dominates | 24 (0.667) | 30 (0.455) |
| h1-prism-only | tip 18 (3.15 µm) | e37 | 0 | vapor term dominates | 24 (0.667) | 36 (0.462) |
| h1-both | tip 16 (2.80 µm) | e33 | 0 | vapor term dominates | 24 (0.667) | 30 (0.455) |
| h1-both | tip 18 (3.15 µm) | e37 | 0 | vapor term dominates | 24 (0.667) | 36 (0.462) |

The other four prism-enabled positions read "not available". h3-prism-only and h3-both have no
snapshot at tip 16 or tip 18: their e33, e37 and e41 sit at tips 15, 17 and 19. So all eight
calls come from thickness-1 rows. Eleven is the protocol's cap on calls (item 4), not the number
of positions: of the twelve prism-enabled positions, h3-prism-only's at tip 16 was known before
the read to have no snapshot. Beside the reading are the twelve control readings: eleven read
"no lagging ring", and h3-basal-only reads "not available" at tip 18, which it reaches after its
last snapshot.

The portfolio review's condition is "if it points to attachment". No call reads "conductance term
dominates". W does not isolate attachment, so no reading meets that condition by itself. Whether
any reading bears on it is the maker's call at G6 (protocol item 4).

### What the calls are made of

- **The six "vapor term dominates" calls**: coarse at tip 8, and h1 at tips 16 and 18. P's open
  cells are 12 unfilled (3,0) cells in the tip ring, which are rough, and all 12 share one
  `sigmaOpp` value. Every cell just beyond the tip (r = T + 1) is class [10], as are the tip ring's
  other 12 unfilled cells. L's open cells are (3,0) rough cells in the incomplete rings.
  - Every open cell on both sides is rough. Each has `alphaHKBoundary` 1 and the same conductance,
    1/(1 + dx/X0): 0.293326 at 0.35 µm and 0.453599 at 0.175 µm.
  - A_P and A_L agree within 4.9e-16 relative, and |W| is at most 1.7e-18. So D = V, and 3V/D
    rounds to 3.00000.
  - These calls say that the tip ring's open cells saw more vapor than the lag's open cells of the
    same class. They do not say that vapor outweighed a difference in the laws, because there was
    none to outweigh.
- **The two "open tip side not ahead" calls**: coarse at tip 9, snapshot e19. P's 18 open cells
  are the tip ring's 12 rough cells and six (2,0) [20] cells just beyond it.
  - The six [20] cells carry 0.320 of P's summed q.
  - A_P (0.276485 for prism-only, 0.276443 for both) falls below the rough value that L's open
    cells share.
  - W (−0.000120650 and −0.000120575) outweighs V (0.0000946838 and 0.0000948810), so D is
    −0.0000259658 and −0.0000256936.
- **Across all 144 snapshots** (not only the calls), no P or L cell has an empty opposing mask, so
  every rule-zero cell is class [10]. No open cell has `sigmaOpp` ≤ 0. No central-plane boundary
  cell lies at r ≥ T + 2 or inside the core.
- **At the calls**, no P or L cell is eligible for hole fill, and the paired update attaches none
  of them.

### The eight calls: open-cell means and the split

Rounded to six significant digits; `table.json` holds the unrounded values and every P and L cell
of every stage snapshot (radius, class, counts, mask count, fields, q). Operating rule 8's note
above stands beside these numbers.

| Row | Tip | Q_P | Q_L | S_P | S_L | A_P | A_L | D | V | W | 3V/D | Reading |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| coarse prism-only | 8 | 0.00202083 | 0.00179548 | 0.00688937 | 0.00612112 | 0.293326 | 0.293326 | 0.000225348 | 0.000225348 | -3.61114e-19 | 3.00000 | vapor term dominates |
| coarse prism-only | 9 | 0.00202679 | 0.00205276 | 0.00733055 | 0.00699822 | 0.276485 | 0.293326 | -0.0000259658 | 0.0000946838 | -0.000120650 | -10.9394 | open tip side not ahead |
| coarse both | 8 | 0.00201568 | 0.00179098 | 0.00687182 | 0.00610576 | 0.293326 | 0.293326 | 0.000224707 | 0.000224707 | 0.00000 | 3.00000 | vapor term dominates |
| coarse both | 9 | 0.00202038 | 0.00204608 | 0.00730850 | 0.00697545 | 0.276443 | 0.293326 | -0.0000256936 | 0.0000948810 | -0.000120575 | -11.0784 | open tip side not ahead |
| h1-prism-only | 16 | 0.00355265 | 0.00332588 | 0.00783215 | 0.00733220 | 0.453599 | 0.453599 | 0.000226775 | 0.000226775 | 0.00000 | 3.00000 | vapor term dominates |
| h1-prism-only | 18 | 0.00325768 | 0.00300844 | 0.00718184 | 0.00663237 | 0.453599 | 0.453599 | 0.000249241 | 0.000249241 | -1.15026e-18 | 3.00000 | vapor term dominates |
| h1-both | 16 | 0.00353824 | 0.00331122 | 0.00780036 | 0.00729987 | 0.453599 | 0.453599 | 0.000227020 | 0.000227020 | 1.67646e-18 | 3.00000 | vapor term dominates |
| h1-both | 18 | 0.00317555 | 0.00285884 | 0.00700079 | 0.00630258 | 0.453599 | 0.453599 | 0.000316707 | 0.000316707 | -1.10773e-18 | 3.00000 | vapor term dominates |

| Row | Tip | P cells by (nT, nZ) | P q shares (prism, rough) | L cells by (nT, nZ) | L q shares (prism, rough) | Mean fill of open cells, P and L |
|---|---|---|---|---|---|---|
| coarse prism-only | 8 | (1,0) 24, (3,0) 12 | 0.000, 1.000 | (1,0) 6, (3,0) 12 | 0.000, 1.000 | 0.130, 0.150 |
| coarse prism-only | 9 | (1,0) 24, (2,0) 6, (3,0) 12 | 0.320, 0.680 | (1,0) 6, (3,0) 12 | 0.000, 1.000 | 0.088, 0.133 |
| coarse both | 8 | (1,0) 24, (3,0) 12 | 0.000, 1.000 | (1,0) 6, (3,0) 12 | 0.000, 1.000 | 0.132, 0.150 |
| coarse both | 9 | (1,0) 24, (2,0) 6, (3,0) 12 | 0.320, 0.680 | (1,0) 6, (3,0) 12 | 0.000, 1.000 | 0.089, 0.134 |
| h1-prism-only | 16 | (1,0) 24, (3,0) 12 | 0.000, 1.000 | (1,0) 30, (3,0) 36 | 0.000, 1.000 | 0.231, 0.275 |
| h1-prism-only | 18 | (1,0) 24, (3,0) 12 | 0.000, 1.000 | (1,0) 36, (3,0) 42 | 0.000, 1.000 | 0.231, 0.226 |
| h1-both | 16 | (1,0) 24, (3,0) 12 | 0.000, 1.000 | (1,0) 30, (3,0) 36 | 0.000, 1.000 | 0.232, 0.254 |
| h1-both | 18 | (1,0) 24, (3,0) 12 | 0.000, 1.000 | (1,0) 36, (3,0) 42 | 0.000, 1.000 | 0.212, 0.202 |

Fill is reported and does not decide any reading: partly filled cells get no credit for their fill.

## All 24 stage positions

A row's stage snapshot is its first snapshot whose central-plane tip equals the stage tip. "After
entry" is that snapshot's time minus the time of the first rebuilt state at that tip. Every coarse
and h1 prism-enabled stage snapshot is its stage's entry state; no snapshot saves those plateaus'
fields after entry.

| Row | Stage tip (µm) | Stage snapshot | Cycle | After entry (s) | T / K / gap | P: cells, open, rule-zero (share) | L: cells, open, rule-zero (share) | Reading |
|---|---|---|---|---|---|---|---|---|
| coarse neither | 8 (2.80) | e21 | 1064 | 3.556 | 8 / 8 / 0 | 54, 48, 6 (0.111) | 0, 0, 0 (–) | no lagging ring |
| coarse neither | 9 (3.15) | e23 | 1190 | 0.125 | 9 / 8 / 1 | 66, 42, 24 (0.364) | 0, 0, 0 (–) | no lagging ring |
| coarse basal-only | 8 (2.80) | e21 | 1068 | 2.263 | 8 / 8 / 0 | 54, 48, 6 (0.111) | 0, 0, 0 (–) | no lagging ring |
| coarse basal-only | 9 (3.15) | e25 | 1350 | 3.543 | 9 / 9 / 0 | 60, 54, 6 (0.100) | 0, 0, 0 (–) | no lagging ring |
| coarse prism-only | 8 (2.80) | e17 | 330 | 0.000 | 8 / 6 / 2 | 36, 12, 24 (0.667) | 18, 12, 6 (0.333) | vapor term dominates |
| coarse prism-only | 9 (3.15) | e19 | 412 | 0.000 | 9 / 7 / 2 | 42, 18, 24 (0.571) | 18, 12, 6 (0.333) | open tip side not ahead |
| coarse both | 8 (2.80) | e17 | 330 | 0.000 | 8 / 6 / 2 | 36, 12, 24 (0.667) | 18, 12, 6 (0.333) | vapor term dominates |
| coarse both | 9 (3.15) | e19 | 412 | 0.000 | 9 / 7 / 2 | 42, 18, 24 (0.571) | 18, 12, 6 (0.333) | open tip side not ahead |
| h1-neither | 16 (2.80) | e45 | 3742 | 2.733 | 16 / 16 / 0 | 102, 96, 6 (0.059) | 0, 0, 0 (–) | no lagging ring |
| h1-neither | 18 (3.15) | e53 | 4865 | 3.373 | 18 / 18 / 0 | 114, 108, 6 (0.053) | 0, 0, 0 (–) | no lagging ring |
| h1-basal-only | 16 (2.80) | e45 | 3657 | 1.421 | 16 / 16 / 0 | 102, 96, 6 (0.059) | 0, 0, 0 (–) | no lagging ring |
| h1-basal-only | 18 (3.15) | e53 | 4730 | 1.732 | 18 / 18 / 0 | 114, 108, 6 (0.053) | 0, 0, 0 (–) | no lagging ring |
| h1-prism-only | 16 (2.80) | e33 | 670 | 0.000 | 16 / 12 / 4 | 36, 12, 24 (0.667) | 66, 36, 30 (0.455) | vapor term dominates |
| h1-prism-only | 18 (3.15) | e37 | 794 | 0.000 | 18 / 13 / 5 | 36, 12, 24 (0.667) | 78, 42, 36 (0.462) | vapor term dominates |
| h1-both | 16 (2.80) | e33 | 668 | 0.000 | 16 / 12 / 4 | 36, 12, 24 (0.667) | 66, 36, 30 (0.455) | vapor term dominates |
| h1-both | 18 (3.15) | e37 | 792 | 0.000 | 18 / 13 / 5 | 36, 12, 24 (0.667) | 78, 42, 36 (0.462) | vapor term dominates |
| h3-neither | 16 (2.80) | e45 | 3478 | 0.667 | 16 / 16 / 0 | 102, 96, 6 (0.059) | 0, 0, 0 (–) | no lagging ring |
| h3-neither | 18 (3.15) | e53 | 4612 | 1.212 | 18 / 18 / 0 | 114, 108, 6 (0.053) | 0, 0, 0 (–) | no lagging ring |
| h3-basal-only | 16 (2.80) | e49 | 3875 | 2.745 | 16 / 16 / 0 | 102, 96, 6 (0.059) | 0, 0, 0 (–) | no lagging ring |
| h3-basal-only | 18 (3.15) | none | – | – | – | – | – | not available |
| h3-prism-only | 16 (2.80) | none | – | – | – | – | – | not available |
| h3-prism-only | 18 (3.15) | none | – | – | – | – | – | not available |
| h3-both | 16 (2.80) | none | – | – | – | – | – | not available |
| h3-both | 18 (3.15) | none | – | – | – | – | – | not available |

Coarse rows are `oct11-hil-cold-step-t14p4-f0p1-cfl0p025-<arm>` (N64, 0.35 µm); fine rows are
`gd21-hil-c1-h<1|3>-<arm>` (N126, 0.175 µm). `table.json`'s `rows` also hold all 144 snapshots'
tips, cores, gaps, group summaries and splits.

## Forecasts F64 to F68

All five were written before any read code and cover fine rows only. A forecast hits only when
every clause holds on every snapshot it names. F64 and F65 are expected from the geometry of entry
states: a hit is not evidence about lead 2.

| # | Forecast | Conf. | Outcome |
|---|---|---|---|
| F64 | At h1-prism-only's and h1-both's e33 (tip 16) and e37 (tip 18), S_P > S_L | 75% | **Hit**: 4 of 4 clauses hold |
| F65 | At those four snapshots the tip side's rule-zero share exceeds the lag's | 65% | **Hit**: 4 of 4 clauses hold |
| F66 | None of those four reads "conductance term dominates" | 70% | **Hit**: 4 of 4 clauses hold |
| F67 | h1-prism-only and h1-both read the same at each stage | 85% | **Hit**: 2 of 2 clauses hold |
| F68 | h3-neither reads "not available" or "no lagging ring" at tip 18 | 90% | **Hit**: 1 of 1 clause holds |

At all four named snapshots, e33 and e37 are the stage snapshots, so item 5's not-tested closure
for a named snapshot that is not the stage's never applied.

F66 hit for a different reason than its basis gave. The basis expected [20] cells and a negative W.
At those four snapshots no P or L cell is [20], and W is zero to rounding.

F68 hit at e53, where h3-neither has gap 0, 1.212 s after its tip-18 entry.

## Checks and controls

Every check passed wherever it ran, and every control failed where the protocol requires it.

- **Check 1.**
  - Lines 2 to 7 passed for both collections: `assets:verify --full` (payload `verified-full`),
    `assets:restore` and `assets:verify-restored`. The collections are
    `hil-exploration-results@2026-10-21` (18 files, 739,465,345 bytes) and
    `hil-growth-dynamics@2026-10-21-v1` (4 files, 264,715,578 bytes).
  - In line 8, the archives' and member indexes' sha256 equal the owner manifests'. All 64 coarse
    and 128 fine members were extracted and equal their index entries, and C1's 48 row files are
    equal (`inputs.json`).
  - In line 9, every spec, result and snapshot identity check passed. The read stops on a failure.
- **Checks 2 to 5 and controls A to D**, by row:

| Row | Checks 2 / 3 / 4 passed (of 12) | Largest law difference | Control A | Control B | Control C | Check 5 | Control D (must fail?) |
|---|---|---|---|---|---|---|---|
| coarse neither | 12 / 12 / 12 | 6.84175e-15 | failed (on 11; 1 at n = 0) | failed (on 12) | not applicable | passed | failed, 72 differences (yes) |
| coarse basal-only | 12 / 12 / 12 | 6.23807e-15 | failed (on 11; 1 at n = 0) | failed (on 12) | not applicable | passed | failed, 77 differences (yes) |
| coarse prism-only | 12 / 12 / 12 | 2.12608e-14 | failed (on 11; 1 at n = 0) | failed (on 12) | failed (on 7) | passed | failed, 68 differences (yes) |
| coarse both | 12 / 12 / 12 | 2.03171e-14 | failed (on 11; 1 at n = 0) | failed (on 12) | failed (on 7) | passed | failed, 68 differences (yes) |
| h1-neither | 12 / 12 / 12 | 5.31519e-15 | failed (on 11; 1 at n = 0) | failed (on 12) | not applicable | passed | failed, 15 differences (yes) |
| h1-basal-only | 12 / 12 / 12 | 5.25968e-15 | failed (on 11; 1 at n = 0) | failed (on 12) | not applicable | passed | failed, 15 differences (yes) |
| h1-prism-only | 12 / 12 / 12 | 9.54792e-15 | failed (on 11; 1 at n = 0) | failed (on 12) | failed (on 5) | passed | failed, 23 differences (yes) |
| h1-both | 12 / 12 / 12 | 1.09912e-14 | failed (on 11; 1 at n = 0) | failed (on 12) | failed (on 5) | passed | failed, 23 differences (yes) |
| h3-neither | 12 / 12 / 12 | 5.09315e-15 | failed (on 11; 1 at n = 0) | failed (on 12) | not applicable | passed | failed, 8 differences (reported) |
| h3-basal-only | 12 / 12 / 12 | 5.45397e-15 | failed (on 11; 1 at n = 0) | failed (on 12) | not applicable | passed | failed, 11 differences (reported) |
| h3-prism-only | 12 / 12 / 12 | 1.05471e-14 | failed (on 11; 1 at n = 0) | failed (on 12) | failed (on 8) | passed | failed, 14 differences (reported) |
| h3-both | 12 / 12 / 12 | 9.76996e-15 | failed (on 11; 1 at n = 0) | failed (on 12) | failed (on 8) | passed | failed, 14 differences (reported) |

Each row's first snapshot is its seed state, which has no event n − 1, so control A does not apply
there. Control C failed on exactly the snapshots that hold a prism cell of positive
`sigmaBoundary` (`prismPositive`): 7 of 12 in each coarse row, 5 in each h1 row and 8 in each h3
row. The protocol asks for at least one failure in each prism-enabled row.

Control D is a check-5 rerun with one row at a time on plane k + 1. It also failed on the four
thickness-3 rows, where the protocol only reports its outcome. On plane k + 1:
- h3-neither enters tip 16 at cycle 3379, and h3-basal-only at 3503. C1's central-plane entries
  are 3385 and 3509.
- h3-prism-only enters at 675 against C1's 720, and h3-both at 674 against 718.

## Commands and host

Lines 2 to 9 of item 7 ran in order, one process at a time, by `logs/run-registered.sh`. The run
started 2026-12-06T08:20:26.288Z and ended at 08:20:44.954Z (`logs/orchestrator.log`). Every Node process of
a line preloaded `logs/peak-memory.mjs`, which writes the process's peak resident memory at exit
to `<line>.peak.jsonl`.

The host is HIL: Windows 11 (10.0.26300), Intel Core Ultra 9 285K, 24 logical processors,
63.35 GiB, Node v24.13.1, `VCC_NAS_ROOT` `Z:/` (`logs/host.txt`).

```text
npm.cmd run assets:verify -- --collection hil-exploration-results@2026-10-21 --full
npm.cmd run assets:restore -- --collection hil-exploration-results@2026-10-21 --to out/restores/hil-exploration-results-2026-10-21
npm.cmd run assets:verify-restored -- --collection hil-exploration-results@2026-10-21 --from out/restores/hil-exploration-results-2026-10-21
npm.cmd run assets:verify -- --collection hil-growth-dynamics@2026-10-21-v1 --full
npm.cmd run assets:restore -- --collection hil-growth-dynamics@2026-10-21-v1 --to out/restores/hil-growth-dynamics-2026-10-21-v1
npm.cmd run assets:verify-restored -- --collection hil-growth-dynamics@2026-10-21-v1 --from out/restores/hil-growth-dynamics-2026-10-21-v1
node verification/lead2-saved-field/main.ts inputs --coarse out/restores/hil-exploration-results-2026-10-21 --fine out/restores/hil-growth-dynamics-2026-10-21-v1 --tar "C:/Program Files/Git/usr/bin/tar.exe" --out out/phase10-lead2-saved-field/inputs
node verification/lead2-saved-field/main.ts read --in out/phase10-lead2-saved-field/inputs --out out/phase10-lead2-saved-field/table.json
```

| Line | Log label | Exit | Wall (s) | Peak memory (MiB) |
|---|---|---|---|---|
| 2 | `line2-verify-coarse` | 0 | 3.499 | 93.4 |
| 3 | `line3-restore-coarse` | 0 | 2.057 | 110.3 |
| 4 | `line4-verify-restored-coarse` | 0 | 0.969 | 118.8 |
| 5 | `line5-verify-fine` | 0 | 1.494 | 85.6 |
| 6 | `line6-restore-fine` | 0 | 1.021 | 92.5 |
| 7 | `line7-verify-restored-fine` | 0 | 0.657 | 90.4 |
| 8 | `line8-inputs` | 0 | 5.719 | 175.7 |
| 9 | `line9-read` | 0 | 2.060 | 386.5 |
| 10 | `line10-npm-test` | 0 | 1479.230 | 1540.5 |

Each line's command, output, errors and exit code are in `logs/<label>.meta`, `.log`, `.err` and
`.exit`.

Line 10, the exact `npm.cmd test`, ran after the review, at its commit `6beb9c1`, on a clean tree,
by `logs/run-line10.sh`. It ran from 2026-12-06T08:45:35.597Z to 09:10:14.967Z, with the same
peak-memory preload (`logs/line10-npm-test.meta`).
- Exit 0: 286 of 286 test files passed, among them this read's test with its 31 tests.
- 3,857 tests passed and 23 were skipped.
- The Rule 7 lint was clean on 5,085 files.
- `HEAD` and the clean tree were the same before and after.
- Its largest Node process was `tsc --noEmit`, at 1540.5 MiB, among 451 recorded processes.
- Its stderr holds Git's messages from tests that build temporary repositories, and the lock
  recovery notes that `runner/test/gutcheck-hardening.test.ts` expects.

The suite is a check of the code and the evidence pins, not a scientific gate result.

The restored collections stay in `out/restores/` and the extracted members in
`out/phase10-lead2-saved-field/inputs/`. Both are declared scratch and are never committed (Rule
15, decision 0061).

## Limits

- **Entry states only.** All eight calls are entry states, so they say nothing about the plateau
  after entry. At six of them the split compares cells of one class. The h3 prism-enabled rows
  have no stage snapshot, so no reading comes from a thickness-3 prism-enabled row.
- **Central plane only.** Means describe cells, not independent samples: copies under the D6h
  symmetry carry equal values, and no uncertainty is computed.
- **Outside the protocol.** It excludes growth, reruns, re-solves under another arm's law,
  counterfactuals, arm-pair contrasts, fill-time races and other leads (protocol item 9).
- **No physical claim.** The read does not show why tips lead in this implementation or in
  nature, and makes no physical, mechanism or validation claim.

## Review

One non-author review (protocol item 7), [`review.md`](review.md), by Claude Sonnet 5.5, which
shares no conversation with the author (Claude Opus 5.5: the main session and its build agents).
A separate blind step on the same model recomputed coarse prism-only's tip-9 stage snapshot, e19,
from the staged inputs with its own code. It read the protocol and the definitions it cites, but
no read code or result ([`review/blind/`](review/blind/)). **Verdict: no blocker.** With its
scripts and logs in [`review/main/`](review/main/), the review re-executed:
- the blind comparison against `table.json`: every compared value is equal, among them the
  groups, rule-zero counts by kind, Q, S, A, D, V, W and the reading;
- all 24 readings, G6's reading, F64 to F68's marks and every row's checks and controls, from
  `table.json` without the harness;
- the committed page's 73 table rows and 23 prose claims, against `table.json`, `inputs.json`
  and `logs/`;
- the digests, the byte copies, the 192 staged members and the manifest pins.

It did not re-execute lines 2 to 7, nor checks 1 to 5 and controls A to D from the raw snapshots
(it read their recorded outcomes). Nor did it re-execute the cell law, the harness's test or the
exact suite. Its two should-fix items, both wording, are applied on this page, and so is its
note on control C. The author's disposition closes `review.md`.

## Files

| File | What it is |
|---|---|
| `README.md` | This page |
| `table.json` | Byte copy of `out/phase10-lead2-saved-field/table.json` (1,152,877 bytes, sha256 `75f43760…`) |
| `inputs.json` | Byte copy of `out/phase10-lead2-saved-field/inputs/receipt.json`: collections, archive and index digests, each member's path, bytes and sha256 (sha256 `04dc7135…`, which `table.json` records) |
| `logs/` | Lines 2 to 10 (`.meta`, `.log`, `.err`, `.exit`, `.peak.jsonl`), `host.txt`, `orchestrator.log`, the head and tree at start and end of lines 2 to 9, `run-registered.sh` (lines 2 to 9), `run-line10.sh` with `peak-summary.mjs` (line 10), `peak-memory.mjs`, and the Rule 7 checks (`rule7.log`; `stem-scan.mjs` and `stem-scan.log`) |
| `review.md` | The non-author review, with the author's disposition |
| `review/` | The review's scripts and logs: `blind/` (`blind.mjs`, its log and its output) and `main/` (`t1.mjs` to `t5.mjs` and `t1b.mjs`, their logs, and `t3-prose-tokens.json`) |

Each file's bytes and sha256 are pinned in `evidence/MANIFEST.json`.

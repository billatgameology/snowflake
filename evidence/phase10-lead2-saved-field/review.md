# Review of lead 2's saved-field read (results at `704919a`, harness at `e8de7e7`)

**Verdict: no blocker. The registered read's readings, G6's reading, the F64 to F68 marks and the page's statements all recompute from `table.json`; the one independently recomputed stage snapshot (coarse prism-only e19, tip 9) agrees with the harness bit for bit. Two should-fix items on the page's wording, none touching a number, a reading or a mark; six notes.**

## Provenance (Rule 10)

- **Model.** Claude Sonnet 5.5. It wrote no read code and none of the harness. The author is Claude Opus 5.5.
- **Shared context.** None with the author's conversation. I received the task text, and the output of a separate blind Sonnet 5.5 step (same model as mine, a different context) that recomputed coarse prism-only e19 from the staged inputs before reading any read code or result. I read the harness only after the blind output and after my table recomputation. The blind step's and my work share one input, the saved snapshots and events, and the same model family.
- **What I read.** Protocol (plan lines 2914 to 3036); forecast rows F64 to F68 (lines 180 to 184); the two 2026-12-06 Plan changes entries (lines 4375 to 4421); operating rule 8 (plan lines 352 to 356); `README.md`, `table.json`, `inputs.json`, `logs/*`; `verification/lead2-saved-field/read.ts` (lines 584 to 730 and 1100 to 1315), plus names and sizes of `inputs.ts`, `main.ts` and the test file (not read in full); `git show --stat` of `704919a` and `e8de7e7`; the two owner manifests; `out/phase10-lead2-saved-field/table.json`, `inputs/receipt.json` and the 192 extracted members (read only). I did not open C1's `summary.json`, October 18's `cold-summary.json`, the test file's body or `main.ts`.
- **What I re-executed** (scripts and logs in `C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/lead2/review/main/`):
  - `t1.mjs` / `t1.log`: blind output against `table.json`'s e19 stage entry and the 12 roster tips.
  - `t2.mjs` / `t2.log`: all 24 readings, G6, F64 to F68, checks 2 to 5 and controls A to D, recomputed from `table.json` with no import from `verification/` or `runner/`.
  - `t3.mjs` / `t3.log`, `t3b.mjs` / `t3b.log`: the page's numbers against `table.json`, `inputs.json` and `logs/*.meta`.
  - `t4.mjs` / `t4.log`: artifacts, digests, byte copies, the MANIFEST pins, exit files.
  - `t5.mjs` / `t5.log`: scope sentence, rule 8 note, arm note, caveat, claim-word scan.
  - `node scripts/lint-rule7.mjs --file evidence/phase10-lead2-saved-field/README.md` (item 6).
  - Git use was read-only: `status`, `log`, `show --stat`.
- **What I did not re-execute.** The NAS verify, restore and `verify-restored` lines (no NAS access); the harness's checks 1 to 5 and controls A to D from the raw snapshots and events (I read their recorded outcomes in `table.json`; only the blind step rebuilt anything from staged inputs, and only for e19); the law check (`alphaHKFromPrepared` against each cell); `npm test`; the harness's test file. The seven other calls' snapshots were recomputed only from `table.json`'s P and L cell lists, not from the staged files.

## 1. Blind comparison (coarse prism-only, tip 9, e19)

`t1.log`: every compared field is equal, relative difference 0 (floating-point equal, not just near):

- Stage snapshot `boundary-e19.json`; `completedCycles` 412; entry cycle 412 at 7.08673640290484 s; snapshot time equal; elapsed 0 s.
- T 9, K 7, gap 2.
- P: 42 cells, 18 open, 24 rule-zero (24 class [10], 0 empty mask); Q 0.002026791600668343, S 0.007330554420442053, A 0.2764854449503046. L: 18 cells, 12 open, 6 rule-zero; Q 0.0020527574496304085, S 0.006998220308698487, A 0.2933256398171574.
- (nT,nZ) counts: P {(3,0) 12, (1,0) 24, (2,0) 6}, L {(3,0) 12, (1,0) 6}. Class q shares: P 0.680290764455708 rough and 0.31970923554429204 prism; L 1 rough. Radii by kind equal (the blind step's `r9-open 12, r9-class10 12, r10-class10 12, r10-open 6; r8-open 12, r8-class10 6`, rebuilt from `table.json`'s cells).
- D −0.000025965848962065333, V 0.00009468383035891611, W −0.00012064967932098163; reading "open tip side not ahead" by rule (v).
- All 12 coarse prism-only roster snapshots: cycles, tips, cores and times equal the blind step's.

No disagreement, so nothing to explain. Limit: both codes read the same stored `alphaHKBoundary`, `sigmaBoundary`, `sigmaOpp` and `facet` values, so this checks the geometry, the mask rule, the group cut, the sums and the reading, not the stored fields. I added one check on the fields: the implied kinetic length `dx / (sigmaOpp/sigmaBoundary − 1)` for a rough cell is 0.14527762675504755 µm at 0.35 µm and 0.14527762675504752 µm at 0.175 µm, and the same 0.145277626755 µm for an e19 [20] cell (alphaHKBoundary 0.60625). That supports the stored fields' internal consistency.

## 2. Recomputation from `table.json` (`t2.log`)

- **Readings.** My own `readingOf` (rules i to vi from the cells' own q, `sigmaOpp` and counts) matches the recorded reading and rule at all 24 stage positions (24 of 24). Also re-derived from cells and equal: each group's open and rule-zero counts, share, Q, S, A (within 1e-15), `openNonpositiveSigmaOpp`, D, V, W (the split identity D = V + W holds), the P and L radius windows, and q = `alphaHKBoundary` × `sigmaBoundary` at every cell. The stage snapshot is the first snapshot at the stage tip in every row (and tips never fall in any row).
- **G6.** 12 prism-enabled positions; 8 calls (6 "vapor term dominates", 2 "open tip side not ahead"); labels differ, so "row- or stage-dependent"; the four unavailable positions are h3-prism-only and h3-both at tips 16 and 18; no "not read". The 12 control readings are 11 "no lagging ring" and 1 "not available" (h3-basal-only, tip 18). `g6.calls` carry the right row, stage, elapsed 0 s and rule-zero counts and shares.
- **Forecasts.** F64 4 of 4, F65 4 of 4, F66 4 of 4, F67 2 of 2, F68 1 of 1, all "hit", all equal to the recorded marks; none closes as not tested (the named snapshots e33 and e37 are the stage snapshots; no named position is unavailable or has an empty group). S_P 0.00700079 to 0.00783215, S_L 0.00630258 to 0.00733220, as the plan's F64 row says. Rule-zero shares 0.667 against 0.455 and 0.462 as the plan says.
- **Checks and controls.** All 12 rows: 12 snapshots; checks 2, 3 and 4 passed on 12 of 12; check 5 passed; no snapshot or row "not read"; the largest law difference over all 144 snapshots is 2.12608e-14. Control A fails on 11 and is not applicable on the seed snapshot (n = 0) in every row; control B fails on all 12; control C is not applicable for the 8 non-prism rows and fails on 7 (coarse), 5 (h1) and 8 (h3) snapshots, which equal the snapshots with a positive-`sigmaBoundary` prism cell; control D fails on all 12 rows, `mustFail` true exactly on the 8 thickness-1 rows. This supports the page's "all checks passed; controls failed where required".
- **My script flagged six "control C" lines** because I asserted that control C fails on every snapshot. The protocol asks only that it fail on at least one snapshot per prism-enabled row, and voids it only for a row with no positive prism cell. Every prism-enabled row fails on all its prism-positive snapshots. The flag was my over-strict assertion, not a finding.

## 3. The page against its artifacts

- **Numbers.** `t3.log`: all 73 generated table rows (G6 table 8, split table 8, counts and shares table 8, 24 stage positions 24, check and control rows 12, forecast rows 5, host and timing rows 8) are in `README.md` verbatim, including the six-significant-digit formatting. `t3b.log`: 23 further claims in the prose (values, counts, cycles, tips, byte counts, "no empty mask", "no open cell with `sigmaOpp` ≤ 0", "no cell at r ≥ T + 2 or inside the core", hole fill and attachment at the calls, the control D entries 3379/3385, 3503/3509, 675/720, 674/718) all hold. The README has 821 numeric tokens in table rows (covered by the row regeneration), 215 in prose and 50 in the command block. The 23 prose claims cover the value-bearing prose tokens; the remaining prose tokens are dates, counts of files, versions, protocol line and decision numbers, which I read against `logs/` and `inputs.json` by eye and did not script. Wall time, peak memory and exit codes in the host table equal the `.meta` and `.exit` files.
- **Scope sentence.** Verbatim the protocol's (718 characters) after joining the page's quote lines; also equal in `table.json` (`scopeSentence`, `g6.scopeSentence`). It stands once, under "Scope, for every reading on this page", rather than beside each reading (note 4). Operating rule 8's note equals `table.json`'s `rule8Note` and the plan's operating rule 8 (34 static rows, 0.60 to 0.79). The arm note is present. The F64 and F65 caveat ("a hit is not evidence about lead 2") is present at lines 156 to 157, and the plan's forecast table has it too.
- **Claims.** A scan for causal and validation words finds only the negations (lines 3, 18 to 19, 55 to 57, 262 to 263) and one "because there was none" at line 70, which is about the data (the laws were equal). No physical, mechanism or validation claim, and nothing wider than the rows and entry states; the Limits section says the calls are entry states only.
- **The six "vapor term dominates" calls.** Supported. I rebuilt each from cells: all open cells on both sides are (3,0) rough with `alphaHKBoundary` 1; the 12 open P cells have one `sigmaOpp` value; every r = T + 1 cell (12) and the tip ring's other 12 cells are class [10]; A_P and A_L agree within 4.9e-16 relative; |W| at most 1.68e-18; 3V/D = 3.00000. The page's reading of them (the tip ring's open cells saw more vapor than the lag's same-class open cells, and there was no law difference to outweigh) is a correct description. These six calls read "vapor term dominates" by construction whenever D is positive and the classes match (W is zero, so 3V = 3D ≥ 2D), a point the page makes at lines 65 to 71; the page does not say that the label would appear for any positive D here (note 5).
- **The two "open tip side not ahead" calls.** Supported: e19 has six (2,0) [20] cells at r = 10 with `alphaHKBoundary` 0.606250 (prism-only) and 0.605585 (both), carrying 0.320 of P's q; A_P is 5.7e-2 below A_L (relative); W (−1.2065e-4, −1.2058e-4) exceeds V; D is negative.
- **G6's reading** is stated with every call listed by row, stage, snapshot, elapsed time and rule-zero count and share, "8 of at most 11", "no snapshot or row reads not read", and the control readings beside it (eleven "no lagging ring", one "not available", the full list in the 24-position table). The paragraph on the portfolio review's condition (lines 55 to 57) follows protocol item 4.

## 4. Artifacts (`t4.log`)

- `table.json`'s `inputsReceiptSha256` (04dc71358e5e…) equals the sha256 of `inputs.json`.
- `table.json` equals `out/phase10-lead2-saved-field/table.json`, and `inputs.json` equals `out/phase10-lead2-saved-field/inputs/receipt.json`, byte for byte.
- The receipt's archive and member-index digests equal the owner manifests' text (`hil-exploration-results/2026-10-21.json`: `8264fa65…`, `b1306bb0…`; `hil-growth-dynamics/2026-10-21-v1.json`: `7b62ee77…`, `fd76641b…`), and the protocol's four prefixes.
- 192 members (64 coarse, 128 fine), 16 for each of 12 rows; `c1Inputs` compared 48, problems 0, `passed` true. All 192 extracted files in `out/` match the receipt's bytes and sha256.
- All 8 `.exit` files are 0; all 8 `.err` files are empty. `head-at-start.txt` is `e8de7e7172fd32b9b4648179a25ad980ed4ab5fc`, `tree-at-start.txt` is empty (0 bytes), `head-at-end.txt` equals it.
- `evidence/MANIFEST.json` pins all 54 files of the folder with the right bytes and sha256 (recomputed), and pins nothing absent.

## 5. Harness spot-checks (`read.ts`)

Read against items 2 to 5, no defect that changes a result:

- Groups (`planeGroups`): central plane, P at T ≤ r ≤ T + 1, L at K + 1 ≤ r ≤ T − 1, the rest "beyond" or "inside"; rule-zero is `facet === "inhibited"` first, else an empty mask, so a cell with both counts once as [10]; q = `alphaHKBoundary` × `sigmaBoundary`; Q, S means over open cells; A = Q/S; `splitOf` is D, V, W as registered.
- `readingOf`: not read, (i), (ii) gap ≤ 1, (iii), (iv), (v) D ≤ 0, (vi) 3V ≥ 2D then 3V ≤ D, in the registered order and with the registered cuts.
- `stageReading`: the stage snapshot is the first snapshot whose tip equals the stage tip; elapsed is its time minus the first rebuilt state at that tip.
- `markForecasts`: F64 to F68 clauses, the not-tested closures (not read, not available for F64 to F67, no open cell for F64 and F66, a named snapshot that is not the stage's), as in item 5.
- `g6Reading`: calls from prism-enabled rows, `callsOutOfEleven`, every not-read, controls beside. One divergence from the protocol's wording that does not affect this result: note 2.

## Should-fix

1. **`README.md:35` to `README.md:53`, the "at most 11" count.** The page says "8 calls of at most 11" and then "The other four prism-enabled positions read not available", which makes 12 positions. The protocol's "at most eleven" assumed h3-prism-only's tip-16 position could not exist (the listing in the plan, line 2922), and the table's `prismEnabledPositions` is 12. A reader summing 8 + 4 meets 12 and the "11" without the reason. A one-clause reconciliation (11 is the protocol's cap; four h3 positions, all unavailable, bring the positions to 12) would close this. No number changes.
2. **`README.md:61` to `README.md:71` and the G6 table at `README.md:40` to `README.md:47`.** The table's "Call" column prints "vapor term dominates" six times before the paragraph that says these six are all-rough comparisons with W at zero to rounding. The explanation is on the same page, so this is not an error, but the table is the first thing quoted by the portfolio amendment, and the label alone reads as a finding. Consider adding "(every open cell rough, W zero to rounding)" to the table's six rows or one line above the table. The scope sentence's caveat covers "no reading isolates attachment" but not this construction.

## Notes

1. **`logs/stem-scan.log` and `docs/plans/phase10-two-month-program-nov30.md:4422`** say "the folder's 52 files". The folder holds 54 files at this commit; the 52 exclude `rule7.log` and `stem-scan.log`, which the scan wrote. The count is right for what was scanned; the plan's sentence reads as the whole folder.
2. **`verification/lead2-saved-field/read.ts:1184` to `1190` against protocol line 2957.** The protocol says that if the calls "are all one call ("closed by rule" naming the same groups), that call is the reading". `g6Reading` returns any single label as the reading, so eight identical "vapor term dominates" calls would read "vapor term dominates", not "row- or stage-dependent", if the parenthesis restricts the clause. With two distinct labels here the result is identical under either reading of the sentence.
3. **`read.ts:1184` as above, the `callsOutOfEleven` string** is built from a hard-coded 11 and is not derived from the rows; correct here.
4. **Scope sentence and rule 8 note once per page.** Protocol items 4 and 7 say the scope sentence is "quoted with every reading" and the rule 8 note "stands beside every quoted number". The page puts the scope sentence at line 12 to 19, rule 8 at line 21 and one back-reference at line 88. The later tables (lines 91 to 111, 122 to 147) are 70 to 130 lines away. I read this as satisfying the page-level form of the requirement and not as a defect.
5. **`README.md:65` to `README.md:71`.** The page could state that at these six snapshots D > 0 with W zero forces rule (vi)'s "vapor term dominates" (3V = 3D ≥ 2D), so the label carries no more than D > 0 and equal classes. The page's last sentence of that bullet already implies it.
6. **Check 4's law clause and control C** were read from the table's recorded outcomes. Control C fails on 7, 5 and 8 snapshots in the coarse, h1 and h3 prism-enabled rows, which equal their prism-positive snapshots; the five or four non-failing snapshots per row are those with no positive-`sigmaBoundary` prism cell. The page's "failed (on 7)" does not say why the others did not fail.

## Not checked

- The NAS verify, restore and restored-verify lines (2 to 7), the contents of the NAS archives, and `hil-*-results` provenance beyond the owner manifests' digests.
- The harness's checks 1 to 5 and controls A to D recomputed from the raw saved files, other than the blind step's e19 rebuild of occupancy, tips, cores and groups (it did not run checks 2 to 5 or the controls).
- The cell law (`alphaHKFromPrepared`, M1 constants) and the paired-update prediction against the solver.
- C1's `summary.json` and October 18's `cold-summary.json` (check 5's references) and the 48-file equality, beyond the receipt's recorded result.
- The harness's `inputs.ts`, `main.ts`, the test file, and the exact suite (`npm test`).
- Whether the amended portfolio review quotes G6's reading and the scope sentence correctly; it does not exist yet.
- Rule 7 beyond the README: `node scripts/lint-rule7.mjs --file evidence/phase10-lead2-saved-field/README.md` printed `rule7: clean (1 files scanned)` (exit 0), which equals the page's own `logs/rule7.log`.

## Author's disposition (main session, Claude Opus 5.5, 2026-12-06)

No blocker was found, so no second review follows (Rule 14B). Both should-fix items are applied to the README. The line numbers above refer to the page at `704919a`.

1. Applied. After the call table, the page now says that eleven is the protocol's cap on calls (item 4), not the number of positions. It adds that of the twelve prism-enabled positions, h3-prism-only's at tip 16 was known before the read to have no snapshot. G6's reading, its two sentences and the table are unchanged.
2. Applied, together with note 5. Between G6's reading and the call table, the page now says three things. At six of the eight calls every open cell on both sides is rough, so W is zero to rounding. There any positive D reads "vapor term dominates" (3V = 3D ≥ 2D). The label says only that the tip side's open cells saw more vapor than the lag's.

The notes:
1. Applied in the plan. Its 2026-12-06 entry now says the scan found nothing in the 52 files the folder held before the scan wrote its two logs. The scan reran after this review's files were added; its count is in `logs/stem-scan.log`.
2. No change. The harness labels a rule (iii) call `closed by rule: ` followed by the groups it names, so equal labels mean the same call naming the same groups. That is the parenthesis's condition. Reading the parenthesis as limiting the clause to "closed by rule" would make identical calls of any other kind read "row- or stage-dependent", which they would not be. Here there are two distinct labels, so either reading gives this result.
3. No change. Eleven is item 4's fixed denominator ("the number of calls out of eleven").
4. No change. The scope sentence heads the page under a heading that applies it to every reading on the page, and operating rule 8's note follows it.
5. Applied with should-fix 2.
6. Applied. Below the checks table, the page now says control C failed on exactly the snapshots that hold a prism cell of positive `sigmaBoundary` (`prismPositive`): 7 of 12 in each coarse row, 5 in each h1 row and 8 in each h3 row. The author checked this against `table.json` with a separate script before writing it.

What the author checked:
- The blind step's structured output against `table.json`'s e19 entry. Tip, core, elapsed time, both groups' cells, open cells, rule-zero cells by kind, Q, S, A, D, V, W and the reading are exactly equal.
- The blind step's transcript. It opened only the protocol's lines, the cited source lines and the row's staged files, and wrote only in its scratch folder.
- The review step's transcript. It wrote only in its own scratch folder, and `HEAD` and the clean tree were unchanged after it.

Where the scripts are. The review's scripts and logs are in `review/blind/` and `review/main/`, copied byte for byte from the scratch paths named above; this file is the scratch `review.md` with this section added. Two files there are not named under Provenance:
- `t1b.mjs` wrote `t1.log`. It is `t1.mjs`'s first 64 lines with the roster comparison rewritten, because `t1.mjs` does not parse after an edit at line 65.
- `t3-prose-tokens.json` is `t3.mjs`'s list of the page's prose tokens.

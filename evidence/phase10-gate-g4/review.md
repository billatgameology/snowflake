# Non-author review of gate G4 (reported early, January narrowed)

Date: 2026-12-01. Reviewer: Claude Sonnet 5.5. Author of the reviewed edits: Claude Opus 5.5.

## What was reviewed

- The uncommitted edits to `docs/plans/phase10-two-month-program-nov30.md`:
  `git diff -- docs/plans/phase10-two-month-program-nov30.md | sha256sum` =
  `4727444d068b7085e1848e8bf097b32f8036ded56cbeeec1071dede14c16af8a`, on committed HEAD
  `bdaef2d0dc46e32c6c092544b0ab74c48821bb0a`.
- Read against: the plan's G4 rule and "Done when", the WP4 list item on V4, the V4 protocol's
  "G4's reading" bullets, decision 0063 (items 1, 6, 7, 8, charter paragraphs, Consequences), WP3
  protocol item 10 step 6, the G1 to G3 rows, the committed `table.json` and `README.md` of
  `evidence/phase10-axisymmetric-v1`, `-v1b`, `-v4`, `-v5`, and WP3's table.

## Provenance (Rule 10)

Model Claude Sonnet 5.5. Shared context: the plan, the decision records, the committed tables and
pages, WP3's table (read-only). Not shared: the author's session conversation.

## What I re-executed

- Parsed the four `table.json` files and read verdict fields, not README prose. Recomputed from
  V4's clause values: L 4.8043% (under 5%), R0 0.4411%, D 18.6861% (not under), so `converged` is
  false, matching `verdict.converged` and `g4Reading` "not converged". The control's four clauses
  recompute to 0.240%, 0.018%, 1.035% and 0.056%, all under 5%; `control.passes` true;
  `unreadBecause` empty; the precondition holds.
- V1: the only unmet marked rows across V1 to V3 are `v1g-16-a0p1` (+2.4973%) and `v1g-16-a0p01`
  (+3.2696%) against 2%; V2 and V3 have none. `growthAt32` rows read +1.2223% and +1.5822%, met.
  V1b: `verdict.met` true, 4 of 4 marked rows met at 32 cells.
- V5: marked ratios 1.0241889795860486 and 1.0154291294952873, both inside 0.9 to 1.1 when
  recomputed; `met` true, `g4Reading` "met", literal reading met.
- `node scripts/lint-rule7.mjs --file docs/plans/phase10-two-month-program-nov30.md`: clean.
- WP3's table (`phase10-detached-runs/out/phase10-oracle-modes/table.json`): `testI.passed` true,
  six cases, 0 order violations; `testIII.c00625Passed` false. Its bytes equal the untracked
  `evidence/phase10-oracle-modes-v1/table.json` (sha256 `0181cb8a...ea3e`).

## Verdict

**No blocker.** Every number and verdict in the G4 row matches the tables. V4 is a read verdict
with a passing control, so the registered rule narrows January; WP5 and WP6 are dropped within the
text of the WP4 list and decision 0063's Consequences; no decision record is needed. Five
should-fix items and four notes follow. S1 and S2 concern K5, S3 and S4 the V5 and overrule scope,
S5 G5's wording.

## Checks asked for

1. **Numbers and verdicts: agree.** V1 +2.50% and +3.27% against 2%, V2 and V3 met, V1b met at 32
   cells, V4 18.69% with L, R0 and control passing, V5 1.0242 and 1.0154.
2. **The consequence follows the registered rules.** The V4 protocol says January narrows "only on a
   read 'not converged' with a passing control"; both hold, so the verdict is read, not "not read".
   "Holds WP2's note, WP8 and one question" is respected: WP2's note is done (WP2's list), and WP8
   stays closed (G2 row: "G2 does not pass ... WP8 stays closed"; G3 row: the ratio opens nothing
   while G2 has not passed). Dropping 5a to 5d by name fits "the main January science does not
   happen" and the charter paragraph's "dropped by name". WP6 is not named in the WP4 list; it
   follows only because the list says January holds nothing else (N3). The January item sits inside
   WP4, so decision 0063 item 1 ("WP0 to WP8 and six dated gates") is unchanged. Rule 5: no ADR is
   needed; no charter clause is touched, and item 8's maker-reserved matters (run permission,
   integration, publication, G6) are not decided by the diff. WP5c's fitted arm already needed its
   own record or a drop by name (decision 0063, "Authority this record does not supply").
3. **G5 re-target.** Forward-looking: `git log` and the tree show no protocol, code or run of
   January's question. Its form is kept (read or dropped by name; unfinished work cut), but see S5.
   "Rests on V4 alone": true of V4's verdict; the scope of "every overrule" is S4.
4. **K5 and WP8.** `testI.passed` true and `testIII.c00625Passed` false support "waits for the
   maker" under step 6, but see S1 and S2. WP8 "stays closed" agrees with G2's outcome and G3's rule.
5. **Unearned claims.** No physical, validation or causal claim found; scope issues are S3, S5, N2.
   Rule 7 clean. Dates and budget add up (270 core-hours released, 1,500 ceiling unchanged).

## Findings

**S1 (should-fix). K5 cites a page that does not exist and reads a trigger WP3 has not reached.**
Locators: Open questions "(WP3's results page)"; Plan changes "*K5.* ... WP3's table reads (iii)
unmatched"; G4 row "K5 does not report with G4; it waits for the maker". `evidence/phase10-oracle-modes-v1/`
has no README and its `table.json` is untracked. WP3's own steps put review on Dec 13 to 14,
results on Dec 15 to 17 and the K5 decision at G3 on 12-18. Fix: cite
`evidence/phase10-oracle-modes-v1/table.json` as an uncommitted, unreviewed table, say K5's trigger
is confirmed at G3, drop "WP3's results page". The question to the maker may stay as provisional.

**S2 (should-fix). The description of (iii)'s failure is incomplete.** Locator: Open question
"(iii)'s only failure is 12 cells ... with no order violation". Table: `iii-c00625` and `iii-c0125`
both fail on the same 12 cells (120736 to 145568; "not attached by the archive through cycle 952"
and "479"); `iii-c025` passes; order violations are 0 in all three rows. The 4.375 s run also
misses F31 (`testIII.f31.exactUnion` false, `tenthEqualsLateral24` false). The 12 cells and "no
order violation" are accurate; "only failure" hides the second failing row and F31. Fix: add
"c0125 fails the same way; F31 missed".

**S3 (should-fix). V5's G4 sentence omits what "met" covers.** Locator: G4 row "`solver-axi` grows
1.0242 and 1.0154 of the oracle's mass growth". The mark is case C v7, `uniform-facet` arms, volume
growth over the oracle's geometric growth `G`; V5's `estimate.knownTerms` records a rule
difference (the probe's top-terrace arm read 1.125073 there, 10.09 points above). So V5 does not
test the rule V4 found not to converge. Also, V5's page says under case A v7 the basal row reads
1.1380586872638219, outside the mark, so an overrule of the marked case could make V5 unmet; the
Plan changes phrase "change what V5 ... [is] called" understates that. Fix: name case C v7 and the
uniform-facet arms in the row, and say an overrule of the marked case may flip V5 (January is
unaffected).

**S4 (should-fix). "Every overrule the V4 and V5 pages offer" needs its scope.** The V4 page names
no overrule except the two kept readings (README line 9); the V1 page (lines 41 and 165) offers
one, and V4 and V5 ran only under the kept 32-cell and item 3 readings (answered 2026-12-01).
Fix: "under every overrule named on the V4 and V5 pages, and with the V1 readings as the maker kept
them", and state that an overrule of the V1 reading would change G4's V1 to V3 reading, not the
consequence.

**S5 (should-fix). G5's new rule overstates and defers its test.** Locator: G5 row "A rule that
converges is a candidate for G6's portfolio". "Done when" needs a named matched comparison, scope,
uncertainty, checks and a next experiment; a grid-convergent lattice rule has none. Its
"converged" test lives in a protocol not yet written. Fix: "reported to G6 as a numerical finding,
not a lead", and add "the converged test and thresholds" to the January item's protocol contents.

## Notes

- **N1 stale text.** Goal's "three numbers" and "January asks the resolved-geometry science
  questions"; WP1's K5 step ("K5 with the G4 table on Dec 24") and WP3 step 6; the WP4 V4 item
  reads "G4 reads it on 2026-12-24. January's plan is rewritten then" beside "reported early";
  the WP4 heading ends Dec 24 while the build runs to Jan 10 (a Sunday); `docs/PROGRESS.md` Next
  step is not updated (Rules 3 and 8). Update at commit.
- **N2 oracle wording.** "Nothing in this question touches the 3D oracle" sits beside decision
  0063's "the finding also bears on the 3D oracle". Reword to "no code or run touches the oracle".
- **N3 the agent's readings.** That WP6 drops with WP5 and that WP7 and G6 stay are readings of a
  list naming only WP2's note, WP8 and one question. Label them the agent's.
- **N4 review link.** Item 7 requires this review per gate; cite
  `evidence/phase10-gate-g4/review.md` in the G4 row once committed.

## Not checked

The physical meaning of V4's finding; whether V4's treatment of the unconverged 4 x 4 fixed-shape
solve as "not a row" is right (taken from protocol item 5 and V4's own review); protocol compliance
of V1 to V3 and V5 beyond the verdict fields; the suite receipts; the "design note may add others"
candidates; WP3's code and its other tests; any file beyond those named.

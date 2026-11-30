# Gate G2 review record (cases K1 to K4)

Two non-author passes, 2026-11-30, as the plan's operating rule 6 and AGENTS Rule 10 require.

- **Author:** Claude Fable 5.2, the session that registered the protocol and wrote the harness,
  the table step and the results page.
- **Reviewer:** Claude Opus 5.5, a different model of the same vendor. No agent shared context
  with the author or with another agent. All could read the repository and the row files that
  existed at the time, wrote only to a scratch directory, and ran no registered row.
- **Pass 1, while the rows were computing.** Three agents, one lens each, then nineteen more,
  one per finding, each told to try to refute it. They saw the harness at commit `90f15e6`, the
  registered protocol and the first finished rows; not the final table or the page.
- **Pass 2, after the first page was committed (`f0feee4`).** Two agents: a claims audit of the
  page, and a recomputation of the whole table from the row files without the table code.
- **Verdict:** no blocker in either pass. Pass 1: seven major and twelve minor findings; after
  the challenge twelve stood as filed, seven stood in part, none was refuted. Pass 2: five major
  and sixteen minor. One finding changed numbers, in three rows that are in no mark. None changed
  a gate or forecast mark. Every major finding of pass 2 was about an explanation that said more
  than the rows support.

## What the reviewers re-executed themselves

1. **The two totals, derived from the solver alone.** Before opening the harness or the
   protocol, the reviewer derived the relation between the per-sweep surface exchange and the
   closed-surface integral of the field's gradient (`sqrt(3)/7` in cells), the volume rate the
   interface update credits, the ratio of the two on flat facets (1 on basal, 4/3 on prism) and
   the second-order isotropy of the split smoother. Its own script, which imported only the
   solver, measured on a radius-5 ball and a hexagonal prism: exchange over far-field strength
   0.247423 and 0.247402 against `sqrt(3)/7` = 0.247436; transport over growth 1.699 and 1.441;
   and its own rebuild of the exchange within 1.9e-9 of the solver's diagnostic.
2. **The reference, with a walk of its own.** A different random source, a tighter capture
   layer, different estimators and an exact free-space escape. Cavity radius at extent 40:
   39.9379 ± 0.0009 against the row's 39.9352 ± 0.0020. Sphere of radius 12.009 in that cavity:
   17.1718 ± 0.0027 against 17.1727 from the concentric formula. Prism body in the extent-24
   cavity: 13.0308 ± 0.0035 against 13.0345 ± 0.0065 from the harness's function with other
   seeds. Free-space block and column: 8.4674 ± 0.0015 and 16.1532 ± 0.0056, with the published
   fit 0.23% above both. Unit cube: 0.66081 ± 0.00028 against the published 0.6607. It also
   tested the hash used as random source (no correlation between the two numbers of a step),
   checked the distance functions against brute force, and derived on paper that a centred
   sphere in this cavity follows the concentric-shell formula up to sixth order, bounding the
   neglected term by measurement at about 4e-4 for the largest ball.
3. **The code against the registered protocol.** The roster by hand against the plan's table;
   site counts with float distances (balls 1027 and 8377; spheroids 39413, 9905, 4875, 1245);
   the prism circumradius formula; the harness's copy of the stencil against the solver's;
   both capacitances of the marked ball by hand from its stored sums (17.5106 and 11.1866 cells
   against 17.5107 and 11.1868). It probed the table step with mutated copies of real row files
   and named the test mutations that survived.
4. **The challenges** re-measured what they could: transport over growth of a radius-6 ball
   (1.6374, reproducing the row), one executed interface update on a radius-3 ball (placed fill
   against the growth total, equal to about 1e-15), the Fourier symbol of the smoother, and the
   correlation between cavity and free-space estimates that share a seed (0.51).
5. **The table, recomputed from the 68 row files (pass 2).** Its own script, written before
   reading the table code, rebuilt every capacitance, error, K4 change, gate band and forecast
   mark, with the kinetic length recomputed from first principles. Everything agrees with
   `table.json` to 1e-9 and every mark is the same. It also rebuilt the nine finite-kinetics
   references from the closed form (agreement 2e-16).
6. **The page, line by line (pass 2).** Every number and range on the first page was traced to
   the table and found correct, and the gate reading and all seven forecast outcomes follow from
   the rules as registered. A diff of the plan from the registration commit to the page's commit
   showed no rule text changed: only outcomes, notes and a decision-log entry were added. Row
   start times were checked against commit times.

The reviewers' scripts constructed the solver with the test hooks. Their numbers are scratch
checks, labelled numerics verification like everything here, and are not artifacts.

## What changed because of the review

After pass 1:

- **A number changed.** The three perfect-absorber balls (K1p) were scored against the sphere
  formula; the registered protocol scores every perfect absorber against the walk in the same
  cavity. The reference route is fixed and all references were regenerated. The walk value is
  0.02% to 0.08% above the sphere formula for the three balls, so their scores moved by that
  much; they are in no mark.
- **The table step no longer takes the producer's word.** It compares recorded conditions with
  the registered ones (a row with loosened tolerances, another pressure or another policy used
  to pass), recomputes the exchange agreement and the divergence identity from the stored
  terms, takes physical constants from core and the site count from the roster's shape, writes
  out its own conversion constants, checks hooks, schema, cavity and reference route, and gives
  one gate verdict that is null unless the table is complete.
- **The growth conversion is pinned.** A slip of 4/3 there would have moved the marked ball
  across a gate band and passed every test. A test now ties the factor to the fill an executed
  interface update places, with the constants written out.
- **The restart proof proves a restart.** It used to pass even if the restarted process had
  recomputed from the beginning. It now requires exactly one recorded resume at the saved
  field's sweep count, and it was run again.
- **Operations and tests.** Finished files are written under a temporary name first; one process
  per row, with a lock a killed run does not leave behind; the recorded command is the arguments
  as given. The tests gained the whole roster as a literal table, spheroid counts with a float
  recount, twelve more executed refusals, the gate verdict, and forecast marks with negative
  errors.

After pass 2, all in the page, its notes, this record and the plan; no number or mark moved:

- **Explanations scoped to what the rows show.** The first page called the transport error "a
  half-cell offset" and the growth error "a fixed bias, not a resolution error". The offset
  accounts for most of the transport error only at fast kinetics, and the growth error holds
  steady with size only there; at `alphaHK` 0.01 it grows with radius. The mechanism is now
  labelled as coming from the stencil and not isolated by the rows. The reading for later 3D
  results now gives its numbers for constant `alphaHK` 1 and perfect absorbers only, and says
  that production kinetics were not tested.
- **K4.** "Not an error that depends on the domain" became "consistent with": rescaled to free
  space, nine pairs agree within 0.04 points, but the three `alphaHK` 0.01 pairs differ by 0.10,
  0.12 and 0.19 points, all of one sign and largest for the largest ball. The first version of
  this record called that "a few hundredths of a point" and offered it as evidence that the
  tolerances are tight enough. Both were wrong and are withdrawn.
- **All six marked rows are now recomputed.** Three of them had been computed once only.
- **Smaller corrections.** F17's range is quoted for the three marked prisms; "what moves the
  interface" is gone from the page; the history of the free-space column, the commits the rows
  ran at, the concurrency and the timing of the restart proof are stated as they were.

## Every finding, with what was done

Pass 1 (severity; outcome of the challenge; action):

1. Major, in part. The protocol gave only the flat-facet values of the two totals' ratio. Scoped
   in the plan and on the page.
2. Major, in part. The growth error does not converge with resolution. Stated; scoped again
   after pass 2.
3. Minor, in part. "What moves the interface" is accurate only as bookkeeping. Reworded.
4. Minor, stood. The vertical pass acts on the in-plane-smoothed field. Comment corrected.
5. Major, in part. The table checked tolerances against the row's own copy. Registered values
   enforced.
6. Major, stood. Precondition verdicts were inherited from producer fields. Recomputed.
7. Major, stood. K1p scored on the wrong registered route. Fixed; references regenerated.
8. Major, stood. The restart proof did not require a restart. Fixed and re-run.
9. Major, in part. No independent test pinned the growth conversion. Test added.
10. Minor, stood. The roster test did not pin extents, coefficients or pressures. Pinned.
11. Minor, in part. Spheroid membership untested beyond symmetry. Counts pinned.
12. Minor, stood. Cavity half height, reference route, hooks and schema unchecked. Checked.
13. Minor, stood. The final row write was not atomic. Fixed.
14. Minor, stood. No guard against two processes on one row. Lock added.
15. Minor, stood. The recorded command omitted flags; wall time omits work lost at a kill.
    Command fixed; the wall-time limit is stated in the notes.
16. Minor, stood. No single gate verdict; worst band reported over partial marks. Fixed.
17. Minor, stood. Forecast tests did not exercise negative errors. Added.
18. Minor, stood. The restart proof did not record its hooks. Added.
19. Minor, in part. A shared seed makes estimates within and across rows correlated. Stated on
    the page; not changed.

Pass 2 (severity; action):

20. Major. "A half-cell offset" explains only part of the transport error. Scoped; shares quoted.
21. Major. "A fixed bias, not a resolution error" fails below `alphaHK` 1. Scoped.
22. Major. The mechanism was stated as fact. Labelled as from the stencil, not isolated.
23. Major. The reading quoted the `alphaHK` 1 bias as general and called a basal facet exact.
    Reworded; constant-coefficient limit stated.
24. Major. This record misstated the K4 free-space agreement. Corrected above.
25. Minor. The K4 explanation read as established. Now "consistent with".
26. Minor. F17's quoted range used nine rows where the rule names three. Corrected.
27. Minor. The page still said "what moves the interface". Removed.
28. Minor. The free-space column's history was misdescribed. Stated.
29. Minor. "Comments only" overlooked the command-line file. Stated.
30. Minor. Three marked rows had never been reproduced. Recomputed; bit-identical.
31. Minor. The concurrency statement covered only the launcher. Stated.
32. Minor. F13 to F17 were attributed to stencil arithmetic alone. Reworded.
33. Minor. The far-field consequence gave no size. Added, marked as inference.
34. Minor. A limits sentence mixed a length with a percentage. Fixed.
35. Minor. This record did not list its findings, and the explanations were unreviewed. This
    list; the page says which parts no reviewer has seen.
36. Minor. The divergence check sits at its tolerance by construction. The notes say so.
37. Minor. The table ties a finite-kinetics reference to the producer's volume rate, not to the
    closed form. Not changed; the auditor rebuilt all nine and they agree.
38. Minor. F17's bound is strict where the convention is inclusive. Not changed; it cannot
    affect the mark.
39. Minor. The verdict string would drop "recorded" if K4 failed without a stop. Not changed;
    this table's verdict is a stop.
40. Minor. The free-space column is a transform of the registered error, and its growth half
    assumes a ratio that does not depend on the domain. Labelled on the page.

## What the review did not check

- The second version of the page and of its notes, this record, and the fixes made after each
  pass. The author applied them and re-ran the focused tests; pass 1's code fixes were also
  covered by the full check. No reviewer looked at them.
- Whether the convergence tolerances are tight enough for the largest domains. No direct test
  was made. The divergence identity holds at its tolerance without a margin.
- The cause of the transport error at slow kinetics beyond the half-cell offset, and the cause of
  the 0.10 to 0.19 point residuals in the three `alphaHK` 0.01 pairs of K4.
- The transcription of the published prism formula against the journal article. The reviewer's
  own walk agrees with the fit to 0.23%, which checks the formula's value, not its source.
- The solver itself beyond the routines the harness reads, and the behaviour of the kill used
  in the restart proof on other hosts.
- The reviewers were a different model from the author but the same vendor's family. A different
  vendor's model was not used.

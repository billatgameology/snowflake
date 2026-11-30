# Gate G2 review record (cases K1 to K4)

One non-author review, 2026-11-30, as the plan's operating rule 6 and AGENTS Rule 10 require.

- **Author:** Claude Fable 5.2, the session that registered the protocol and wrote the harness,
  the table step and the results page.
- **Reviewer:** Claude Opus 5.5. Three agents, one lens each, then nineteen more, one per finding,
  each told to try to refute it. They shared no context with the author or with each other. They
  could read the repository and the row files finished at that time, wrote only to a scratch
  directory, and ran no registered row.
- **When:** while the rows were still computing. The reviewers saw the harness at commit
  `90f15e6`, the registered protocol and the first finished rows. They did not see the final
  table or the results page.
- **Verdict:** no blocker. Seven major and twelve minor findings. After the challenge twelve
  stood as filed, seven stood in part and none was refuted. One changed numbers, in three rows
  that are in no mark. None changed a gate or forecast mark.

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

The reviewers' scripts constructed the solver with the test hooks. Their numbers are scratch
checks, labelled numerics verification like everything here, and are not artifacts.

## What changed because of the review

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
- **Operations.** Finished files are written under a temporary name first; one process per row,
  with a lock a killed run does not leave behind; the recorded command is the arguments as given.
- **Tests.** The whole roster as a literal table, spheroid counts with a float recount, twelve
  more executed refusals, the gate verdict, and forecast marks with negative errors.
- **Wording.** The protocol gave only the flat-facet values of the two totals' ratio. The plan
  and the results page now say those are limits for infinite flat facets, that finite and curved
  shapes fall well outside them, and that the growth error is a fixed bias and not a resolution
  error. "What moves the interface" became "the volume rate the interface update credits".
- **Recorded, not changed.** Every row's walk uses the same random numbers, so rows are not
  independent draws; the results page says so.

## What the review did not check

- The final table, the K4 pairs and marks beyond the rows then finished, the results page and
  its section on later 3D results. All of these were made after the review.
- The fixes listed above. The author applied them and re-ran the focused tests and the full
  check; no second review looked at them.
- The transcription of the published prism formula against the journal article; the reviewer's
  own walk agrees with the fit to 0.23%, which checks the formula's value, not its source.
- Whether the convergence tolerances are tight enough for the largest domains. The author's
  evidence is indirect: with the cavity removed, the errors of each K4 pair agree to a few
  hundredths of a point.
- The solver itself beyond the routines the harness reads, and the behaviour of the kill used
  in the restart proof on other hosts.
- The reviewers were a different model from the author but the same vendor's family. A different
  vendor's model was not used.

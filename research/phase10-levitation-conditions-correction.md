# Phase 10 levitation-conditions correction

- **Recorded:** 2026-12-06 by Claude Opus 5.5, the Phase 10 program session's agent.
- **Scope:** the stated chamber conditions of the heterogeneous levitation histories (the
  Harrison et al. 2016 archive, `harrison-2016.zip`, and Table 1(b) of Pokrifka et al. 2020).
  This record corrects statements in [`pokrifka-2020.md`](pokrifka-2020.md),
  [`harrison-2016.md`](harrison-2016.md) and
  [`phase10-wp2-source-currency.md`](phase10-wp2-source-currency.md). The first two stay
  byte-unchanged: the [Phase 8 freeze](../evidence/phase8-target-book/freeze.json) pins them, and
  Phase 8B and Phase 9 evidence cite their anchors. This record owns the correction for Phase 10
  and later work. It changes no score, gate result, frozen protocol or evidence file.
- **Source:** Harrison, A., A. M. Moyle, M. Hanson and J. Y. Harrington, 2016: Levitation
  diffusion chamber measurements of the mass growth of small ice crystals from vapor. *J. Atmos.
  Sci.*, **73**, 2743-2758, DOI `10.1175/JAS-D-15-0234.1` (received 11 August 2015, final form
  7 April 2016). Cited below as H16, by journal page. The 2020 paper is P20.
- **Copy read:** the publisher's PDF as the Internet Archive captured it on 2024-08-08 (capture
  `20240808003941` of `journals.ametsoc.org/downloadpdf/view/journals/atsc/73/7/jas-d-15-0234.1.pdf`,
  fetched on 2026-12-06 in its original-bytes form): 2,398,170 bytes, SHA-256
  `f53ef821f66a7d33a7ef59eeb12764063b16cec3f7eeb3a0fc22ef27d668c031`, 16 pages. The archive's
  capture of the publisher's full-text page (2024-07-29, capture `20240729204602`; the copy
  carries the page URL `journals.ametsoc.org/view/journals/atsc/73/7/jas-d-15-0234.1.xml`;
  1,149,174 bytes, SHA-256 `39d2e81b65416393fc7b171534485cc7832f51016a9641ec8e937945335fba34`)
  confirmed the title, authors, DOI, volume and pages. The publisher answers automated access with
  HTTP 403. Both copies are ignored local staging, as
  `research/intake-harrison-2016-pdf/jas-d-15-0234.1.capture-20240808003941.pdf` and
  `research/intake-harrison-2016/jas-d-15-0234.1.capture-20240729204602.html`. They are on the NAS
  as their own private-source collection, `phase10-levitation-sources@2026-12-06`, published,
  fresh-restored and verified in full on 2026-12-06 Pacific
  ([preservation plan](../docs/plans/phase10-program-preservation-dec01.md), section G), not in a
  new version of the program's sources collection as this record first said.

## What H16 prints

Table 1 (p. 2747) gives, for each of eight experiments, the temperature, two ice supersaturations
at the particle location, the pressure and the number of growth runs. The caption calls the two
supersaturations theoretical and modeled; the column headings are "Analytical" and "Modeled".

| Temperature (C) | Analytical (%) | Modeled (%) | Pressure (Pa) | Growth runs |
|---|---|---|---|---|
| -30.9 | 4.0 | 2.5 | 96 700 | 2 |
| -31.5 | 5.0 | 3.0 | 97 200 | 2 |
| -31.7 | 7.5 | 6.0 | 97 000 | 2 |
| -32.0 | 7.5 | 6.0 | 96 700 | 1 |
| -32.6 | 11.0 | 9.5 | 97 200 | 2 |
| -33.0 | 10.0 | 8.5 | 98 000 | 3 |
| -33.8 | 17.0 | 14.5 | 97 000 | 2 |
| -35.7 | 28.6 | 29.5 | 97 000 | 4 |

The table prints no uncertainties. Its growth runs total 18.

- *The two columns* (p. 2746). The paper calls diffusion-chamber theory relatively accurate while
  both plates are fully ice covered. In this chamber the button electrodes and the injection
  opening are not covered, so the paper adapted a numerical model of the uncovered regions
  (appendix). Reading: "Analytical"
  is the theory with full coverage and "Modeled" the numerical model.
- *The measurement* (p. 2747). Sulfuric-acid solution drops, after an experiment at -35.7 C, gave
  a mean of 28.6% +/- 1.8%, about 12% below the theoretical 32.6% and close to the model with
  uncovered regions. The method worked in few experiments, "so we use the model calculations of
  s_i (see Table 1) in the analysis below".
- *What the analysis used* (p. 2750). The legends of Fig. 7 and Fig. 8 give 2.5, 3.0, 6.0, 6.0,
  9.5, 8.5 and 14.5% for the seven experiments from -30.9 to -33.8 C, the modeled column, and
  28.6% at -35.7 C. The text on that page uses the same values (14.5% against 8.5% at -33.8 and
  -33 C; 6% at -31.7 and -32 C). The abstract (p. 2743) and section 3 (p. 2748) give the range as
  2.5% to 28.6%.
- *At -35.7 C* (this record's reading). The analytical entry, 28.6, equals the measured mean, not
  the 32.6% theory value the text gives. It is the only row whose modeled value exceeds the
  analytical one, and the only temperature at which the analysis used the analytical entry.
- *Starting radii* (p. 2750). Fig. 7 and the text print eight: 10.3 µm (-35.7 C), 9.9 and 8.9 µm
  (-33.8 C), 8.7 (-33.0 C), 10.4 (-32.6 C), 9.6 (-32.0 C), 6.3 (-31.7 C) and 7.7 µm (-30.9 C).

## How the 2020 table and the archive compare

The archive's `Conditions.txt` values and P20's Table 1(b) values are copied from
[`phase10-wp2-source-currency.md`](phase10-wp2-source-currency.md) (its V10, V11 and its table of
the four sets); P20 was not reopened. "H16 analysis" is the value H16's figures and text use.

| Temperature (C), archive family | Archive (DSi) | H16 analytical | H16 analysis | P20 Table 1(b) |
|---|---|---|---|---|
| -30.9, 724 | 3.785 +/- 0.6 | 4.0 | 2.5 | 4.0 +/- 0.5 |
| -31.5, none | none | 5.0 | 3.0 | 5.0 +/- 0.6 |
| -31.7, 731 | 7.49 +/- 1.2 | 7.5 | 6.0 | 7.5 +/- 0.7 |
| -32.0, 802 | 7.54 +/- 1.3 | 7.5 | 6.0 | 7.5 +/- 0.7 |
| -32.6, 712 | 11.8 +/- 1.8 | 11.0 | 9.5 | 11.0 +/- 0.9 |
| -33.0, 716 | 16.15 +/- 2.4 | 10.0 | 8.5 | 10.0 +/- 1.1 |
| -33.8, 725 | 17.04 +/- 2.6 | 17.0 | 14.5 | 17.0 +/- 1.1 |
| -35.7, 805 | 28.4 +/- 3.0 | 28.6 | 28.6 | 28.6 +/- 2.1 |

1. P20's Table 1(b) supersaturations equal H16's analytical column at all eight temperatures. That
   answers the source-currency record's open question ("What did the skeptic find?"): column (b)
   reproduces the 2016 paper's table. Its uncertainties are not in H16's table.
2. Against the values H16's analysis used, P20's are 1.5 to 2.5 points higher, 16% to 67%, at the
   seven temperatures from -30.9 to -33.8 C, most at the two lowest supersaturations (2.5 to 4.0
   and 3.0 to 5.0), and equal at -35.7 C. At each of the seven the difference exceeds P20's stated
   uncertainty (1.4 to 3.3 times it). The 2020 Appendix argues that the chamber is close to
   flat-plate theory (source-currency record, V9; `pokrifka-2020.md` CAL-02): the analytical
   column's convention, except at -35.7 C.
3. The archive is a third set that neither paper explains. It is within 0.22 points of the
   analytical column for five families. For 712 and 716 it matches neither 2016 column (11.8
   against 11.0 and 9.5; 16.15 against 10.0 and 8.5).
4. Counts. H16 lists 18 growth runs, two at -31.5 C; P20's Table 1(b) lists 17, one at -31.5 C;
   the archive holds 16 histories in this range, none at -31.5 C, and `heticegrowth_625.dat` at
   -42.4 C, a temperature H16's table does not list.
5. Each radius H16 prints equals P20's value for a run at that temperature, at H16's one decimal.
   The one radius on which P20 and the archive differ, 805l's (8.9 against 8.29 µm), is not
   printed in H16.

## Corrections

To `pokrifka-2020.md` (byte-frozen; this section owns the correction):

- PROT-04, PROT-05, CUR-01 and P8-01 describe the heterogeneous rows as corrected conditions from a
  revised flat-plate calibration. Corrected: the rows reprint H16's analytical column. Against the
  modeled values H16 analyzed, that is a revision upward from -30.9 to -33.8 C. It is a change of
  convention, which the 2020 Appendix argues for, not a per-run recalibration. At -35.7 C the value
  is H16's measured mean, not a flat-plate value (32.6%).
- COND-REVISION lists the archive-to-2020 changes as a calibration revision. Corrected: H16's own
  table already printed every 2020 value. Which values changed depends on the reference: none
  against H16's table; the seven below 28.6% against H16's analysis; and against the archive,
  712 and 716 plus differences of at most 0.22 points, which neither paper explains.
- CAL-02 places the largest revision at low supersaturation. That holds against H16's analysis
  values (+60% and +67% at 2.5% and 3.0%). The source-currency record's objection, made against
  the archive, is withdrawn.
- LIM-01 and P8-04 attribute the differences between the two papers to recalibration. Corrected:
  the supersaturation difference is the choice between H16's two printed columns. On the fitted
  coefficients the source-currency record's reading stands: P20's fit uses a target in which the
  supersaturation cancels.

To `harrison-2016.md` (byte-frozen; this section owns the correction):

- CUR-01 says P20 corrects the supersaturation calibration and several starting radii. Corrected:
  P20 adopts H16's analytical column in place of the modeled values H16 analyzed. Against the
  archive only 805l's radius changes, and H16 prints no radius for 805l.
- PROT-04 calls the archive's values historical values superseded by P20 where a corrected row
  exists, and PROT-05 calls them chamber-calibrated. Corrected: they match H16's analytical
  column within 0.22 points for five families and neither column for 712 and 716. Neither paper
  says how they were computed.
- LIM-03 calls 805l's archive radius stale. Not established: H16 prints no radius for that run.

To `phase10-wp2-source-currency.md` (its notes link here):

- Its open question on column (b) is answered (finding 1), and its objection to CAL-02, in
  "Where the project's source records are not supported by the paper", is withdrawn (finding 2).
  "Only 716 and 712 moved", in "What P20 says about the conditions", holds against the archive
  only. Its reading on stated ranges, under "What this changes for WP2", compares about 15.0
  against 17.0 +/- 1.1 for the -33.8 C pair; H16's analysis value, 14.5%, joins them.

## What this changes for Phase 10

Readings of this record, not a source's claims.

- G1's six registered histories ([results](../evidence/phase10-kinetic-sphere-v1/README.md)) are
  the four at -35.7 C, where both papers use 28.6%, and the pair at -33.8 C, where H16's analysis
  used 14.5% against Table 1(b)'s 17.0 +/- 1.1. That gap is 2.3 stated ranges; G1's robustness
  check moved the histories by one. G1's scores stand as measured at Table 1(b)'s conditions, and
  no score was recomputed here. Rescoring the pair at 14.5% would be a new measurement, registered
  with its forecast first.
- G1's ten other histories, from -30.9 to -33.0 C, are 1.5 points (16% to 60%) above H16's
  analysis values. The source-currency record's ratios of measured to capacitance growth rate
  (about 0.4 to 0.55 at Table 1(b)'s values) are inversely proportional to the supersaturation
  used, so at H16's values they would be larger by the same factors, 1.16 to 1.6: 724b's 0.43
  would be 0.69. This is arithmetic, not a rescoring.
- WP7's levitation draft can now be written. It should name the condition set it uses and ask the
  group which set they recommend for these runs and how the archive's 712 and 716 values were
  computed.
- Nothing here changes any result's evidence class: development evidence only.

## Audit provenance and limits

- The author, Claude Opus 5.5 (sharing the program's context), read rendered images of
  pp. 2743, 2747 and 2750 and the extracted text of all 16 pages.
- One independent transcription check: Claude Sonnet 5.5, without the shared conversation and
  without opening the repository's records, rendered the same PDF itself (with 300-dpi zooms of
  Table 1 and the Fig. 7 and Fig. 8 regions). It reported the same eight rows and 18 runs, the same
  two sentences on p. 2747, the same legends and radii on p. 2750, the same range statements, and
  the same column identification: modeled at seven temperatures, 28.6% at -35.7 C. It noted that
  the sentence on p. 2747 does not say which column "model calculations" means; the identification
  rests on the legends' numeric match.
- Not read: H16's fitted deposition coefficients and critical supersaturations (section 3d), its
  appendix model in detail, and its figures other than Figs. 2, 7 and 8. P20 was not reopened. No
  figure was digitized.

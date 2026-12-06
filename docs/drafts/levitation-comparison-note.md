# Draft: the 2016 levitation histories, a sphere comparison and three questions

**Subject:** Your heterogeneous levitation histories: a comparison with published attachment
kinetics, and three questions

Dear Professor Harrington,

Thank you for archiving the heterogeneous growth histories of Harrison et al. (2016) and for the
2020 reanalysis by Pokrifka et al. I am developing a snow-crystal growth model, and I used the
sixteen archived histories to test published attachment kinetics on a sphere. This is
model-development work, not a validation, and I would value your view on three points before I
read anything into it.

Each history was predicted from its starting radius, temperature, pressure and the supersaturation
in Table 1(b) of the 2020 paper, by vapor diffusion and heat conduction to a sphere, with and
without the published kinetics of Libbrecht (the closed form of arXiv:2306.13087 and values read
from Figure 4.5 of his *Snow Crystals*), given to the whole sphere as all-basal or all-prism
surfaces. The score is the mean squared difference between predicted and observed mass ratio over
the first 499 s, averaged over the histories. Diffusion and heat conduction alone score 75.2. The
published kinetics, with nothing fitted, score 14.8 to 29.9. One constant deposition coefficient,
fitted on the other histories and scored on each in turn, scores 0.94. Fitted to the 10.3 µm
particle at -35.7 C alone, the coefficient is 0.0094, within the 0.008 +/- 0.002 the 2020 paper
prints for that particle.

At 17% and below, though, the shape of each history is closer, by my reading, to diffusion-limited
growth at about 40% to 50% of the diffusion-limited rate than to growth limited by a coefficient
near 0.008. In a sphere model one number sets both the rate and the shape, so either the rate scale is
off in those runs or the particles are not spheres, and my comparison cannot tell which.

1. **Supersaturation.** Table 1(b) of the 2020 paper matches the analytical column of Table 1 in
   the 2016 paper, while the 2016 analysis used the modeled column, 2.5% to 14.5% from -30.9 to
   -33.8 C. The archive's `Conditions.txt` gives a third set: for the runs of 12 and 16 July it
   gives 11.8% and 16.15%, which match neither column. Which values would you recommend for these
   runs, and how were the archive's values computed? The choice matters here: at the 2016 analysis
   values, the runs from -30.9 to -33.8 C would grow at a fraction of the diffusion-limited rate
   larger by factors of 1.16 to 1.6.
2. **Shape.** The particles were frozen Snomax droplets whose shape during growth was not imaged.
   The 2016 paper found effective shape factors near 0.5, and the later morphology study
   (DOI 10.1175/JAS-D-23-0131.1) finds such frozen droplets likely polycrystalline. Is there any
   shape information for these runs, or a judgment of how compact they stayed over 5 to 15
   minutes? Would you expect non-sphericity or the rate scale to explain the conflict above?
3. **Prior work.** Do you know of a published comparison of these histories with a barrier law
   in which the deposition coefficient falls off as exp(-sigma0/s), with s the surface
   supersaturation and sigma0 a barrier? I did not find one.

I can send the per-history scores and the scripts if they are useful.

With thanks,

[name]

---

## Notes for the maker

### Before sending

1. **Recipient.** Jerry Y. Harrington, of The Pennsylvania State University, is an author of both
   papers; the 2016 paper prints his department as the Department of Meteorology. You may copy the
   2020 first author, Gwenore F. Pokrifka. Check current affiliations and addresses yourself; none
   is written here, and nothing has been sent.
2. **What the letter does not claim.** No validation and no physical identification: the sphere
   with all-basal or all-prism kinetics is this project's bracket for a faceted particle, the
   published kinetics at these temperatures are a prescription (the M1 paper's own observations
   stop at -24 C), and a fitted constant identifies no mechanism
   ([G1 results](../../evidence/phase10-kinetic-sphere-v1/README.md), Limits). The letter keeps
   "by my reading" on the shape-versus-rate conflict, which is the G1 page's reading, not the
   2020 paper's.
3. **Optional attachments.** The per-history rows of
   [`table.json`](../../evidence/phase10-kinetic-sphere-v1/table.json) and the figure
   [`figure-ratio-300s.svg`](../../evidence/phase10-kinetic-sphere-v1/figure-ratio-300s.svg).
   Both are the project's own; check what you are willing to share.

### Where each number comes from

| In the letter | Value | Source |
|---|---|---|
| Diffusion and heat conduction alone | 75.2 | `table.json`, `arms.continuum.equalHistoryMse.sixteenAll` = 75.23926 |
| Published kinetics, nothing fitted | 14.8 to 29.9 | `table.json`, `arms` M1 and CAK, `sixteenAll`: 26.51717, 15.46372, 29.8522, 14.80283 |
| One constant, held out | 0.94 | `table.json`, `fits.constantAlphaHK.leaveOneHistoryOutSixteen.equalHistoryMse.sixteenAll` = 0.9447262 |
| The 10.3 µm particle at -35.7 C, fitted alone | 0.0094; paper 0.008 +/- 0.002 | `table.json`, `fits.perHistory.805a.constantAlphaHK.alphaHK` = 0.009433978; G1 results, "Reconciliation", first bullet |
| 40% to 50% of the diffusion rate, at 17% and below | | G1 results, "Reconciliation", fourth bullet |
| 2016 columns, 2.5% to 14.5% | | [levitation-conditions correction](../../research/phase10-levitation-conditions-correction.md), "What H16 prints" |
| Archive 11.8% and 16.15% | | the same record, comparison table (families 712 and 716) |
| Factors 1.16 to 1.6 | | the same record, "What this changes for Phase 10", second bullet |
| Shape factors near 0.5 | | the 2016 abstract (p. 2743); `research/harrison-2016.md`, INT-01 |
| Likely polycrystalline | | `research/harrison-2016.md`, CUR-03 |
| No published comparison found | | `research/phase10-wp2-source-currency.md`, opening paragraph (search of 2026-11-29) |

### Checks done

On 2026-12-06 a script recomputed each number in the letter from the sources in the table above
and found it printed as stated (14 checks, all passed). The draft had the author's pass only (Claude
Opus 5.5, sharing the program's context); no non-author review.

### Known limits

- That the 2016 analysis used the modeled column rests on the numeric match of the Fig. 7 and
  Fig. 8 legends (p. 2750); the paper's sentence says only "model calculations". At -35.7 C it
  used 28.6%, which is both the analytical entry and the measured mean.
- The 2020 paper's values come from its accepted manuscript, through the project's records; the
  version of record was not compared.
- The comparison used Table 1(b)'s supersaturations. No score was recomputed at the 2016 analysis
  values; the factors in question 1 are arithmetic.
- G1 is development evidence. Its six registered histories gave the gate reading; the letter
  quotes all sixteen.

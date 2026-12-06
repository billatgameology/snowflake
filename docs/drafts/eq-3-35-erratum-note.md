# Draft: a note on Eq. 3.35 of *Snow Crystals*

**Subject:** Snow Crystals, Eq. 3.35: the denominator differs from the cited 2013 paper

Dear Professor Libbrecht,

Thank you for *Snow Crystals*. I believe Eq. 3.35 (arXiv:1910.06389v2, page 100) is inverted
relative to the paper it cites for that section. Writing α for the attachment coefficient and
α_diff = X_0/R for the diffusion term, as the book does, Eq. 3.35 prints
γ = (α + α_diff)/α_diff, while Eq. (29) of your 2013 paper in the Journal of Computational Methods
in Physics (article 174806, cited there as [2013Lib1]) prints γ = (α + α_diff)/α.

Eqs. 3.33, 3.34 and 3.36 agree with the 2013 form, and solving the same boundary-value problem
directly gives it too; a short derivation is attached. The text's check as R_far → ∞ holds for
both forms, so it cannot tell them apart. A crystal that is not growing can: as the attachment
coefficient α goes to zero the far boundary should make no difference, so the bracket in Eq. 3.36
should tend to 1. It does with the 2013 form, but tends to [1 − R/R_far]^(−1) with the printed one.

This is only a note on the text; the result is your own.

With thanks,

[name]

---

## Notes for the maker

### Before sending

1. **The printed form.** Eq. 3.35 on printed page 100 (PDF page 101) of arXiv:1910.06389v2 has the
   diffusion term in its denominator; the book's Eq. 3.25 on printed page 97 (PDF page 98) shows
   that term is X_0/R. The transcription was verified at magnification on 2026-07-26
   ([parameter provenance](../libbrecht-parameters.md), lines 190-196). On 2026-12-05 PDF page 101
   was rendered again by the session's reader agent and separately by the reviewer, and read by the
   author, from the local copy `research/1910.06389v2.pdf` (25,611,913 bytes, sha256
   `f6cd58ab841f841bcc310d2f722459122f7850cda9681ae0c7d1877bf21ef471`;
   [its record](../../research/1509.08543v1.md), lines 188-191).
2. **The cited source.** The book attributes Eqs. 3.33 to 3.36 to [2013Lib1] (printed page 100),
   which its bibliography (PDF page 518) gives as the JCMP 2013 article ID 174806. That paper's
   Eq. (29), on its page 5, has the attachment coefficient in the denominator, and the paper defines
   the diffusion term as X_0/R after its Eq. (26). Rendered on 2026-12-05 by the reader agent and
   the reviewer and read by the author, from `research/libbrecht-2013-174806.pdf`
   (sha256 `dec8b181606ee3271392ba0f375d014550816e08468e873eaac1df52895bf542`;
   [record](../../research/libbrecht-2013-174806.md), lines 19-21). That record read eqs. (26) to
   (32) only as extracted text (line 103), so the 2026-12-05 render is the page-image check; the
   2026-07-27 scan states the same form
   ([stretch register](../stretch-sharing-and-investigation.md), lines 40-42).
3. **The neighboring equations.** "Eqs. 3.33, 3.34, and 3.36 are all consistent with the corrected
   form and 3.35 alone is inverted" (stretch register, lines 44-45; 2026-07-27). The parameter
   provenance records three cross-checks of the same equation, found on 2026-07-26, each rejecting
   the printed form (lines 197-214): at the -5 °C test point the corrected form reproduces Eq. 3.17,
   0.10797279 against 0.10797279; an exact solve of the same problem gives 1.18947162, matched by
   the corrected bracket and not by the printed bracket's 1.01965991; and the corrected bias
   vanishes linearly, 3.7539e-6, 3.7539e-7 and 3.7539e-8 at alphaHK = 1e-6, 1e-7 and 1e-8.
   [spherical-reference.test.ts](../../solver-cpu/test/spherical-reference.test.ts), from line 103,
   asserts the relations and bounds behind these checks, not these printed numbers.
4. **Source currency of the cited paper.** Crossref records no `update-to` or `updated-by` entry
   and no correction; checked 2026-12-01 ([record](../../research/libbrecht-2013-174806.md), lines
   91-93).
5. **Source currency of the book.** On 2026-12-05 the session's reader agent found that arXiv lists
   only v1 (14 October 2019) and v2 (9 December 2021) of 1910.06389, with no comments or journal
   reference (`https://arxiv.org/abs/1910.06389`). The local copy is v2, downloaded 2026-12-01
   ([record](../../research/1509.08543v1.md), lines 188-191). The 2026-07-27 scan found "No arXiv
   v3" and no published erratum (stretch register, lines 45-46). Remains for the maker: whether
   the printed edition, *Snow Crystals* (Princeton University Press, 2021, per the same record),
   carries the same Eq. 3.35 on the same page.
6. **The 2022 book review.** The stretch register names the review in Crystallography Reviews
   28(4), 298 (2022) as "the one place a published correction could hide" (lines 52-53). On
   2026-12-05 the reader agent identified it through Crossref as "Snow crystals: a case study in
   spontaneous structure formation", by Tonchev and Stoyanova, pages 298 to 300, DOI
   10.1080/0889311X.2022.2104839, with no correction or update linked to it. Its full text answered
   automated access with HTTP 403 and was not read, so whether it mentions Eq. 3.35 is unknown.
   Remains for the maker: read it through publisher or library access.
7. **Priority.** The findings ledger withdrew "the earlier 'unreported anywhere' priority claim"
   pending a current systematic search ([findings ledger](../findings-ledger.md), lines 175-183).
   The email therefore claims no priority and no new result.
8. **Review provenance.** The July review behind the stretch register cannot name its reviewers or
   what each checked (stretch register, lines 16-21). This draft had one non-author review on
   2026-12-05 ([review](../reviews/phase10-portfolio-review-g6-review.md), section 5).
9. **Also on that page, not raised.** PDF page 101 cites equations as figures ("reduces to Figure
   3.19", "Figure 3.11 gives"), and Eq. 3.36 writes σ_∞ where Eq. 3.33 and the 2013 paper's
   Eq. (30) write σ_out for the supersaturation at the outer boundary. Both read as house style or
   notation rather than errors, so the email leaves them out.

Repository text keeps the attachment coefficient as `alphaHK` (AGENTS.md Rule 7). The email and
its attachment use the book's own symbols, each defined in the same sentence or heading.

### What to attach

The attachment below, in the book's notation. Its algebra is the exact solve behind the parameter
provenance's second cross-check (lines 204-207) and the erratum comment in
[spherical-reference.ts](../../solver-cpu/src/spherical-reference.ts) (lines 99-125, with the
corrected `gamma` at lines 148-150). `research/phase6-convergence.md`, which the stretch register
also names (lines 54-55), holds no Eq. 3.35 derivation (searched 2026-12-05).

### Attachment: the finite-boundary sphere in the book's notation (α is the attachment coefficient, alphaHK in this repository; α_diff = X_0/R is the diffusion term)

A sphere of radius R grows inside a shell held at σ(R_far) = σ_out. Quasi-static diffusion gives
σ(r) = A + B/r between them. At the surface, attachment uses what diffusion supplies, the condition
of the infinite-boundary case: α σ(R) = X_0 dσ/dr at r = R.

1. The surface condition reads α(A + B/R) = −X_0 B/R², so B = −A R α/(α + α_diff) = −A R/γ, with
   γ = (α + α_diff)/α.
2. The outer condition A + B/R_far = σ_out gives A = σ_out [1 − R/(γ R_far)]^(−1).
3. Then B = −σ_out R' with R' = [γ/R − 1/R_far]^(−1), so σ(r) = σ_out − (R'/r − R'/R_far) σ_out:
   Eqs. 3.33 and 3.34.
4. The growth velocity is v_n = α v_kin σ(R) = α v_kin A (1 − 1/γ)
   = [α α_diff/(α + α_diff)] v_kin σ_out [1 − R/(γ R_far)]^(−1): Eq. 3.36, with
   γ = (α + α_diff)/α, as in Eq. (29) of the 2013 paper. The same steps give that paper's Eq. (31),
   σ(R) = σ_out (γ − 1)/(γ − R/R_far).
5. Two limits. As R_far → ∞ the bracket tends to 1 for any γ, which recovers the infinite-boundary
   velocity but does not test γ. As α → 0, R/(γ R_far) = α R²/((α R + X_0) R_far) tends to 0, so
   the bracket tends to 1, as a crystal that is not growing requires; the printed
   γ = (α + α_diff)/α_diff instead gives R/(γ R_far) → R/R_far.

### Sources

- The book: arXiv:1910.06389v2, local `research/1910.06389v2.pdf` (ignored by Git): printed p. 100 /
  PDF p. 101, Eqs. 3.33 to 3.36; printed p. 97 / PDF p. 98, Eq. 3.25; PDF p. 518, entry [2013Lib1].
  Identity: [research/1509.08543v1.md](../../research/1509.08543v1.md), lines 188-191. Version
  listing: `https://arxiv.org/abs/1910.06389`, read 2026-12-05.
- The cited paper: K. G. Libbrecht, J. Comput. Methods Phys. 2013, article ID 174806, DOI
  10.1155/2013/174806, p. 5, Eqs. (26) to (31); local `research/libbrecht-2013-174806.pdf`;
  [record](../../research/libbrecht-2013-174806.md), lines 1-21 and 86-104.
- The 2022 review: Crystallography Reviews 28(4), 298-300, DOI 10.1080/0889311X.2022.2104839
  (Crossref record read 2026-12-05; full text not read).
- [docs/libbrecht-parameters.md](../libbrecht-parameters.md), lines 175-235.
- [docs/stretch-sharing-and-investigation.md](../stretch-sharing-and-investigation.md), lines 16-21
  and 37-55.
- [docs/findings-ledger.md](../findings-ledger.md), lines 175-183.
- [solver-cpu/src/spherical-reference.ts](../../solver-cpu/src/spherical-reference.ts), lines 95-126
  and 148-150; [solver-cpu/test/spherical-reference.test.ts](../../solver-cpu/test/spherical-reference.test.ts),
  lines 103-150.
- [The program plan](../plans/phase10-two-month-program-nov30.md): WP7, lines 2898-2902; Out of
  scope, line 2928; Open questions, lines 4178-4180.

Draft only: nothing has been sent. The maker decides whether and how to send it.

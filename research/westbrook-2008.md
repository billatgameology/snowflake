# arXiv:physics/0610038v3 — "The capacitance of pristine ice crystals and aggregate snowflakes"

C. D. Westbrook, R. J. Hogan and A. J. Illingworth, Reading. Obtained 2026-11-29 at maker direction.

Media is not versioned (decision 0004). This index is the tracked artifact: it carries the source
URL, size and hash so the local copy is re-verifiable, plus the formulas and numbers the project
relies on, each with its locator. Items labelled reader's are the reader agent's, not the paper's.

| field | value |
|---|---|
| source | `https://export.arxiv.org/pdf/physics/0610038v3` |
| local | `research/physics-0610038v3.pdf` (gitignored) |
| bytes | 895,497 |
| sha256 | `a5c84e131f9d25729f729977f58361d62b5c938277f60f6bf66b9b0c45e8dea2` |
| extraction | whole-file PDF read by a Claude reader agent on 2026-11-29; no figure was digitized |

## Why it was obtained

The Phase 10 two-month program (`docs/plans/phase10-two-month-program-nov30.md`, work package WP1)
tests the 3D lattice solver's total vapor flux against known answers. Case K3 uses hexagonal prisms
of aspect ratio 0.25, 1 and 4, and case K2 uses 4:1 spheroids. The plan requires the prism formula
to be transcribed with locators before any code is written.

## Version and currency

- The file is arXiv version 3, 14 pages, from the Department of Meteorology, University of
  Reading, UK. Its p.1 margin stamp reads `arXiv:physics/0610038v3 [physics.ao-ph] 17 Jul 2007`.
- Odd typeset date: September 1, 2018 under the affiliation, in conflict with the stamp (reader's
  inference, not stated in the file: a compile-time date from a later regeneration of the PDF).
- No journal reference is printed on p.1 or anywhere else, and nothing says accepted, in press or
  published; two entries in the reference list (pp.13-14) are still marked submitted or in press.
- Identity with the journal article (J. Atmos. Sci. 65(1), 206-219, January 2008) is confirmed
  for every formula and definition this project uses: Eq.(3), Eq.(4), the width 2a and the aspect
  ratio A, and the stated accuracy. The check of 2026-12-01 is recorded below; before it, this
  bullet said the check was owed before the formula is frozen (project Rule 12).
- Access attempt, 2026-11-30 (session 1). The arXiv listing for physics/0610038 shows three
  versions, v3 the last, with the comment "submitted to J. Atmospheric Sciences" and no journal
  reference. The University of Reading repository record (centaur.reading.ac.uk/1265) holds no
  full text. The publisher's page for DOI 10.1175/2007JAS2315.1 answered HTTP 403 from its
  content network both to a scripted request and in a browser, and was not tried further. The
  check therefore stays owed and needs a copy the maker obtains. It moves no WP1 number: the K3
  references are the project's own walk-on-spheres values, and Eq.(3) is reported beside them.
- Journal check, 2026-12-01 (session 1, the agent, at the maker's direction to download sources
  itself). OpenAlex lists the publisher's PDF as free to read, but the publisher's address still
  answered HTTP 403 to a scripted request, and both Internet Archive captures of that PDF address
  are the challenge page (HTTP 202), not the article. The agent completed no human check. Two
  sources served without one were used instead:
  - the Internet Archive's capture `20261018231418` of the article's full-text page
    `https://journals.ametsoc.org/view/journals/atsc/65/1/2007jas2315.1.xml`;
  - the two equation images that page references, fetched from the publisher.

  | file (in `research/westbrook-2008-jas/`, gitignored) | bytes | sha256 |
  |---|---|---|
  | `jas-full-text-wayback-20261018231418.html.gz` (gzip as served; the HTML is 1,081,236 bytes, sha256 `597f5fa9…`) | 104,435 | `e964fefeac90deef971082070348a57b8d3b77f67df550e5cd057249d89eafd0` |
  | `inline-i1520-0469-65-1-206-e3.gif` | 1,982 | `b9b7d7f3d4bc845bac8e19b2c6ad8dc73ffaa4b7d37c2fc4a0beba444fd05c1b` |
  | `inline-i1520-0469-65-1-206-e4.gif` | 2,200 | `5ce453046083015a3ee924c72e189d39e8a6a853735b06b1a87a6b941053b934` |

  The images were read by eye, and the page text by script.

  | Item | Journal | arXiv v3 |
  |---|---|---|
  | Eq.(3), image `e3` | `C = 0.58(1 + 0.95 A^0.75) a` | same |
  | Eq.(4), image `e4` | `C = 0.637(1 + 0.868 A^0.76) a_cyl` | same |
  | Fig. 5 caption | fitted curve `C/a = 0.58(1 + 0.95 A^0.75)` | same fit |
  | Width 2a (Sec. 3a) | the maximum span across the basal (hexagonal) crystal face | same wording |
  | Aspect ratio (Sec. 3a) | `A = L/2a`; columns are `A > 1`, plates `A < 1` | same |
  | Accuracy | 250 000 walkers per crystal; points accurate to about 1%, and the equation within 1% of them | same |
  | Bracketing cylinders | the prism data lie between the circumscribed cylinder (diameter 2a) and the inscribed one | same |

  The page's text renders the inscribed cylinder's diameter as "3 a": its square-root sign is
  lost in extraction, and `sqrt(3) a` above stands.

  The page also gives: received 06 Oct 2006, accepted 19 Apr 2007, published January 2008.

  For source currency, Crossref's record for the DOI lists no update, correction or retraction
  ("updated-by" absent). A bibliographic search found no corrigendum.

  The values the project uses are unchanged, and Eq.(3) may be frozen as transcribed above.

## Definition and convention

Capacitance C is defined by the steady-state diffusion growth law, Eq.(2) (p.1, Sec.1):

```
dm/dt = D * Integral_s( grad(rho) . ds ) = 4*pi*D*C*(rho_inf - rho_s)
```

- D is the diffusion coefficient of water vapor in air, rho the vapor density, rho_inf its
  background value and rho_s its uniform value on the particle surface s.
- Units: C is a length (reader's note: no sentence says so; Table 1, p.2, gives C = r for a sphere
  and p.5 quotes a measured C of 19.5 mm). Sphere value: `C = r = 0.5*Dmax` (Table 1; abstract).
- Normalising length: hexagonal prisms, scalene prisms and single bullets are given as C/a, a
  being HALF the corner-to-corner span of the basal hexagon (p.4 Sec.3a; Fig.5 p.5). Stars and
  dendrites are C/a with 2a the tip-to-tip span (pp.7-8 Sec.3d). Bullet rosettes (p.6 Sec.3c),
  aggregates (p.9 Sec.3e) and the abstract's headline numbers are C/Dmax, the maximum dimension.

## Hexagonal prism capacitance (case K3)

Eq.(3) with the aspect-ratio definition, both p.4 Sec.3a (A is a script A in the paper):

```
C = 0.58 * (1 + 0.95 * A^0.75) * a
A = L/2a   [meaning L divided by (2a)]
```

- C is the capacitance of Eq.(2), a length. L is the extent perpendicular to the basal face (column
  length or plate thickness). A above 1 is a column, below 1 a plate. The exponent acts on A only.
- 2a is the width, defined as "the maximum span across the basal (hexagonal) crystal face"
  (Westbrook et al., Sec.3a, p.4). It is measured ACROSS CORNERS, so a is the hexagon's
  circumradius, equal to its edge length (Fig.3, p.4). The across-flats width is `sqrt(3)*a`,
  which the paper states on p.5, p.6 and p.12. Reader's check: the equal-area disc value 0.579a
  (p.5) only comes out for the circumradius; an across-flats reading would give 0.668a.
- Fitted range: A from 0.01 to 50 at a = 1 (p.4; Fig.5 caption). Stated accuracy (p.4): the curve
  fits the data points within 1%; the points are estimated accurate to about 1% (250,000 walkers).

**Eq.(3) is an EMPIRICAL FIT to Monte Carlo results and NOT a closed form.** The Fig.5 caption and
p.5 call it a fit, no derivation is given and the coefficients have two significant figures, so
the oracle carries about 1 to 2 percent of its own uncertainty (reader's estimate). No data value
is stated at A = 0.25, 1 or 4: the values below are the reader's hand arithmetic on the fit alone.

| A | C/a | C/L, with L = 2aA | C/(2a), full corner-to-corner width |
|---|---|---|---|
| 0.25 | 0.7748 | 1.5496 | 0.3874 |
| 1 | 1.1310 | 0.5655 | 0.5655 |
| 4 | 2.1385 | 0.26731 | 1.0692 |

Rigorous bracket: the paper quotes Smythe's (1962) fit for a circular cylinder of radius a_cyl,
Eq.(4) (p.4), `C = 0.637 * (1 + 0.868 * A^0.76) * a_cyl`, reported accurate within 0.2% for aspect
ratios from 0 to 8 (pp.4-5). The prism data lie between the inscribed cylinder (diameter
`sqrt(3)*a`) and the circumscribed one (diameter 2a), which Appendix A argues are lower and upper
bounds (p.5; p.12). Reader's arithmetic for C/a, inscribed below and circumscribed above, with the
inscribed cylinder at its own aspect ratio `L/(2*a_cyl) = 1.1547 A` (the paper does not spell
this out): 0.7379 and 0.8298 at A = 0.25; 1.0858 and 1.1899 at A = 1; 2.0836 and 2.2227 at A = 4.
The reader puts these edges 2.6 to 6.6 percent from the fit, near the plan's 5% pass mark for K3.

Warning: the paper also quotes the earlier linear fit of Chiruta and Wang (2005),
`C = (0.751 + 0.491 * A) * a`, and finds it 10 to 25 percent too high over A = 0.2 to 3.33 and
above the circumscribed-cylinder bound (p.5; App.A p.12). Do not use it as a second oracle.

## Closed forms printed in Table 1 (cases K1 and K2)

Table 1 (p.2) quotes these from McDonald (1963) without derivation:

```
sphere, radius r:           C = r
thin disc, radius r:        C = 2r/pi
prolate, semi-axes a > b:   C = A / ln[(a + A)/b],  where A = sqrt(a^2 - b^2)
oblate, semi-axes a > c:    C = a*e / asin(e),  where e = sqrt(1 - c^2/a^2)   [printed with sin^-1]
```

- Symbols: a is the major semi-axis in both spheroid forms, b and c the minor ones, e the
  eccentricity; ln is natural, asin is in radians, and this A is NOT the aspect ratio.
- The paper did not use spheroids as validation shapes: its tests cover only the sphere and disc
  entries (p.3), so the spheroid forms rest on this second-hand table.
- Reader's limiting checks: prolate b -> a gives C -> a (sphere); oblate c -> 0 gives 2a/pi (disc);
  oblate c -> a gives C -> a (sphere). The prolate form reproduces the paper's 1.67 for Podzimek's
  column (p.5): a = 25 mm, b = 9.5 mm give C/9.5 = 1.5003, times the measured ratio 1.116 is 1.674.
- 4:1 values (reader's arithmetic): prolate (a = 4b) C = 1.876957 b = 0.469239 a; oblate
  (a = 4c) C = 0.734568 a = 2.938272 c.

## Method and validation

- Random walks (Sec.2, pp.2-3): walkers start uniformly on a sphere of radius R just enclosing the
  particle and jump in random directions. Each ends absorbed, within a thin layer delta of a face,
  or escaped, beyond the outer sphere R_inf. Then `C = f x R`, f being the hit fraction (p.3).
- Outer sphere `R_inf = 500*R`; absorbing layer delta below 0.1% of the shortest face edge (p.3).
- Walker counts: 250,000 per hexagonal prism (p.4); 1e4 for the disc and sphere tests (p.3).
- Stated accuracy: about 1% once roughly 1e4 or more walkers are used (abstract, p.3, p.4);
  moving R_inf to `1000*R` changed C by no more than about 0.1% (p.3).
- Validation bodies (p.3): unit cube, reference 0.6607 (Hwang and Mascagni 2004, numerical), well
  within 1% above 1e4 walkers (Fig.2, p.4); thin disc of unit radius and thickness 0.001, 0.639
  against the exact 2/pi = 0.637, within 1%; unit sphere, C = 1 to well within 1%.

## Limits the paper states

- Perfect absorber (rho_s = 0); said to hold for any uniform rho_s, growth or evaporation (p.2).
- Stationary particle in steady state, so no ventilation (p.1, p.2).
- Unbounded medium: an isolated particle against a uniform background density (p.1).
- Surface kinetics are not included, which the authors name as the key limitation (p.11; also
  p.6): molecular accommodation and surface migration (in project terms attachment kinetics,
  alphaHK) may limit real rates. They expect the theory to apply directly to evaporation of most
  natural particles and regard deposition as less certain, especially for small cold crystals.
- Finite outer boundary: the paper gives nothing. Its boundary is only a numerical truncation at
  `R_inf = 500*R` (p.3); NO formula or data covers a far field imposed at a finite distance.

## Traps for an implementer

1. Flux convention: total rate = `4*pi*D*C*(rho_inf - rho_s)` with C_sphere = radius; not `2*pi`,
   and no extra `4*pi*epsilon`. A solver flux F converts as `C = F/(4*pi*D*(rho_inf - rho_s))`.
2. Corner versus flat: A = L/(2a) is full length over full corner width. A prism laid out by its
   across-flats width needs `a = width_flats/sqrt(3)` and `A = 0.8660*L/width_flats`. With the flat
   half-width used as a, the correct value is 12.5%, 9.7% and 6.9% above the mistaken one at nominal
   A = 0.25, 1, 4 (reader's figures; direction recomputed by the record writer).
3. Symbols: script A is the aspect ratio, but A is sqrt(a^2 - b^2) in Table 1 and a thermodynamic
   term in Eq.(9) (p.10). The prism's a is a corner half-width; Table 1's a is a MAJOR semi-axis.
4. Far field: every value is for an isolated body in an unbounded medium. Reader's notes: a far
   field at a finite distance collects MORE flux (by `1/(1 - r/R_out)` for concentric spheres), and
   nearby sinks or periodic images spoil a comparison (inferred from the screening example, Sec.4).
5. Boundary: uniform fixed surface vapor density. Reader's note: under a kinetic condition this is
   the diffusion-limited limit, which a small body with alphaHK = 1 does not automatically reach.
6. Resolution (reader's note): on a lattice the effective a and L are uncertain by about half a
   cell, already several percent at 8 cells across.

## Not checked

- No figure was digitized: markers in Figs.5, 8, 9, 11, 13 and 14 were not readable beyond a
  coarse visual check, and the A = 50 point (fit 10.94) lies above the plotted range of Fig.5.
- The journal article was not consulted: it could not be obtained (Version and currency, access
  attempt of 2026-11-30). The arXiv listing and version history were read on that date.
- Cited primary sources were not read: McDonald 1963, Smythe 1962, Hwang and Mascagni 2004,
  Chiruta and Wang 2005, Podzimek 1966, Zhou et al. 1994, Pruppacher and Klett 1997.
- The paper's other shapes (Secs.3b-3e, Eqs.5-8) were read but are not transcribed here.
- Checked directly against the PDF by the record writer: Eq.(2), Eq.(3), the definitions of 2a
  and A, Eq.(4), the linear fit and Table 1 match. Recomputing the reader's numbers gave no change.
- Not established here: that the journal article prints the same Eq.(3); any finite-boundary
  correction; primary provenance for the spheroid formulas; anything about the project's solver.

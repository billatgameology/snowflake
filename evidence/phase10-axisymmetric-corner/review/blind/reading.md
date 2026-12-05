# Blind derivation: corner-basal vs all-top on two hand-built shapes

## Blindness
I read only: V1-V3 item 2 (Discretization, area factor bullet), V1b item 2, V4 item 2 (Classification and Closure bullets), January item 2, and the follow-up's item 1 Tests bullet and item 2. I opened nothing under solver-axi/, verification/, core/, runner/, scripts/, evidence/, out/, app/, no tests, no other documents, no git history, and ran no repository code. gen.mjs in this folder is my own script; it only computes the window F.

## Rules as I read them
- Class (V4 clause 2): boundary cell = empty cell with a filled face neighbour; axis and mirror plane are not faces. One filled neighbour in z: basal-up (ice below) / basal-down; one in r: prism-out (ice at smaller r) / prism-in. Filled neighbours in both r and z: kink. Two along one direction only: concave.
- Window F (V1 item 2): F = |n_r|+|n_z|, n = unit vector from centroid of filled cells among the 29 cells with di^2+dj^2<=9 to P; occupancy mirrored at axis, mirror plane, no-flux faces; F=1 if centroid is P.
- all-top (January item 2): facing cells (either sense) take core's M1 law for their facing (basal / prism) with F=1; kink and concave take coefficient one with window F.
- corner-basal (follow-up item 2): same, but kink and concave take core's M1 basal law (own surface value, V1b closure) with the same window F. F follows class, never law.
Consequence: the two rules differ only in the law of kink and concave cells (basal vs one); F is identical. My derivation agrees.

## Conventions (my choices)
- Lattice 16 columns x 8 rows, h=1. Cell (i,j) has centre (i+0.5, j+0.5); column i counts from the axis (i=0), row j upward from z=0. Cells outside the grid are empty.
- Axis r=0 and floor z=0 are mirror/no-flux planes: they are not faces, but window occupancy is mirrored (cell i<0 -> -1-i; j<0 -> -1-j). So the crystal is the half plane's upper half, filled j=0 up to a column height.
- Face neighbours: 4-neighbours (i+-1,j),(i,j+-1).
- Centroid: plain unweighted mean of filled cell centres (not volume weighted by 2*pi*r). The text says "centroid of the filled cells" and gives no weights; this is room in the words.
- "n the unit vector to P": P taken as P's cell centre.

## Shape 1: staircase
Column heights i=0..11: 4,4,4,3,3,3,2,2,2,1,1,1; i>=12 empty. Steps down outward are one cell high and 3 wide. Boundary cells: basal-up cells over each tread, kink cells at (3,3),(6,2),(9,1) (ice below and at smaller r), and prism-out (12,0) at the outer rim (the only exposed wall, one cell tall). No concave cells; the riser of each step is one cell high so it holds only the kink cell. Full list in shapes.json. Law/F:
- kink (3,3),(6,2),(9,1): corner-basal = basal law, window F; all-top = one, window F. windowF 1.264911, 1.264911, 1.299867.
- basal-up (0..2,4),(4,5,3),(7,8,2),(10,11,1): basal law, F=1 under both.
- prism-out (12,0): prism law, F=1 under both.
Differing cells: only the three kinks, in law (basal vs one).

## Shape 2: slot
Flat top at height 6 for i=0..11, i>=12 empty; the annular groove at i=6 has ice only up to j=3, so empty cells (6,4) and (6,5): a one-cell-wide, two-deep slot (axisymmetric, so an annulus).
Reading V4 clauses: (6,5) has ice at i=5 and i=7 only (nothing above or below): concave. (6,4) has ice at i=5, i=7 and below (6,3): filled neighbours in both r and z, so kink. This matches the follow-up's description (upper concave, lower kink); no disagreement. (6,6) is not a boundary cell (no filled face neighbour). Remaining cells: basal-up along the top (i=0..5,7..11, j=6) and prism-out (12, j=0..5).
- kink (6,4): corner-basal basal law, window F = 1 (centroid sits on the column by mirror symmetry in r, n purely axial; 21 filled cells in window); all-top one, F window = 1.
- concave (6,5): corner-basal basal, window F = 1 (16 filled); all-top one, window F = 1.
- basal-up and prism-out: facing law, F=1 (their window F values, e.g. 1.2239, are listed but not used).
Differing cells: (6,4),(6,5), law only. Note the numeric window F of both slot cells is 1, so on this exact shape F's window factor is numerically 1 for them; the label stays "window".

## Where the words leave room
1. Centroid weighting (unweighted vs 2*pi*r volume weights): chose unweighted. This affects only numeric windowF.
2. Mirror at the floor: I treated z=0 as a mirror plane for window occupancy (the text lists "mirror plane and no-flux faces"); crystal body is then rows j>=0 only in the half plane.
3. Whether grid-outside cells are empty: assumed empty.
4. Slot geometry in axisymmetry is an annular groove (a true one-cell slot needs the groove not to touch the axis); I put it at i=6.
5. Whether 4 or 8 neighbours; V4 says face neighbours, so 4.
6. Run ends are irrelevant to both rules (every run is a top terrace under all-top; corner-basal inherits it), so I did not classify runs.

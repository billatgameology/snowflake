# Blind reading of WP4 January protocol, item 3 (Window, Tilt), h = 1

Sources read: January protocol items 2 and 3, V4 item 2 clauses 1-5 (classes). Nothing under solver-axi, verification or the January evidence folder was opened.

## Reading of the walk (basal-up)
- Point = cell + surface point (x, y) = ((i+1/2) h, (j + f) h), f = the cell's fill, 0 if unlisted. Own point first, then up to K steps toward the axis (decreasing i), then up to K steps away (increasing i), each side restarting from the own cell.
- One step from current point (i, j) to column i' = i -/+ 1: (a) read the supporting cell (i', j-1). Empty: stop, the next column adds no point (convex edge). Filled: (b) climb from level j in column i': the first empty cell (i', j') with j' >= j is the next point; it is (i', j) itself when empty.
- Step counting: each point added is one step, K per side. A walk reaching K steps stops by cap, without testing the next column. The axis (i' < 0) and grid edge also stop it. In every shape below the nearest point is at column >= 5, so the axis never acts.
- Every point reached counts, kink or other class (item 3: "whatever its class"). The test cell itself must be basal-up (one filled face neighbour, below); I checked each.
- Fills of filled cells play no part; only reached empty cells' fills enter. Fills in shapes.json are listed for partial boundary cells only; filled cells are full ice.

## Choices where the words leave room
1. Overhang: item 3 says the supporting cell is read first and, if empty, the walk stops. I took that literally: a filled level cell above an empty support is NOT climbed; the walk stops at the column before. The alternative (climb first, then support) would add point (10,3) in shape 4; the text's order of reading and "the surface turns down" rule out it.
2. "At most K steps" counts points added, one per column, including climbing steps. A climb of several layers in one column is one step.
3. t = 0 for one point; unweighted fit with x as the independent variable, t = |sxy/sxx|, sxx = sum (dx - mean dx)^2, sxy = sum (dx-mean dx)(dy-mean dy), dx, dy relative to own point (this offset cancels once means are removed; I applied it as written).
4. Test cell fill counts in the own point. Surface point of a kink cell reached on the walk uses the same basal-up formula (ze[j] + h f), per "in the start cell's sense".
5. g = u tanh(1/u), u = x_s t / a, x_s/a = 1e-8/3.7e-10 = 27.027027; t in units where x is in h and y in h (a ratio, so unit-free).

## Shape 1: down-step (nr 14, nz 6, K = 2)
Filled: j = 0 for i = 0..12; j = 1 for i = 0..9. Test cell (8,2), fill 0.5. Fills: (7,2) 0.25, (6,2) 0.75, (9,2) 0.125, plus off-window (10,1) 0.375, (11,1) 0.5.
- Toward: support (7,1) filled, level (7,2) empty -> point. Support (6,1) filled -> (6,2). K = 2 reached: stop by cap.
- Away: support (9,1) filled -> (9,2). Next column 10: support (10,1) is empty -> stop (down-step is a convex edge).
- Points (h): own (8.5, 2.5); (7.5, 2.25); (6.5, 2.75); (9.5, 2.125).
- dx = 0, -1, -2, 1 (mean -0.5); dy = 0, -0.25, 0.25, -0.375 (mean -0.09375). sxx = 5. sxy = -0.8125. t = 0.1625.
- u = 4.39189, g = 0.98307.

## Shape 2: rising step (nr 14, nz 6, K = 2)
Filled: j = 0, 1 for i = 0..13; j = 2 for i = 10..13. Test (8,2) fill 0.5 (neighbours (7,2),(9,2) empty, below filled, above empty: basal-up). Fills: (7,2) 0.25, (6,2) 0.75, (9,2) 0.125, (10,3) 0.375; off-window (11,3) 0.5, (5,2) 0.625.
- Toward: (7,2), (6,2), both with filled supports; stop by cap.
- Away step 1: support (9,1) filled, level (9,2) empty -> point (9,2) (a kink cell, it has ice at (10,2): counts regardless). Step 2: column 10, support (10,1) filled; level (10,2) is ice, climb: (10,3) empty -> point. K = 2: stop by cap. The window reaches uphill.
- Points: (8.5, 2.5); (7.5, 2.25); (6.5, 2.75); (9.5, 2.125); (10.5, 3.375).
- dx = 0, -1, -2, 1, 2 (mean 0); dy = 0, -0.25, 0.25, -0.375, 0.875 (mean 0.1). sxx = 10. sxy = sum dx dy = 0.25 - 0.5 - 0.375 + 1.75 = 1.125. t = 0.1125.
- u = 3.04054, g = 0.96544.

## Shape 3: mesa (nr 14, nz 6, K = 2)
Filled: j = 0 for i = 0..13; j = 1 for i = 8..10 (three wide). Test (9,2) fill 0.5. Fills: (8,2) 0.25, (10,2) 0.875; off-window (7,1) 0.5, (11,1) 0.25.
- Toward: support (8,1) filled -> (8,2). Next column 7: support (7,1) empty -> stop (convex edge, step down).
- Away: support (10,1) filled -> (10,2). Column 11: support (11,1) empty -> stop.
- Points: (9.5, 2.5); (8.5, 2.25); (10.5, 2.875).
- dx = 0, -1, 1 (mean 0); dy = 0, -0.25, 0.375 (mean 0.041667). sxx = 2; sxy = 0.25 + 0.375 = 0.625. t = 0.3125.
- u = 8.44595, g = 0.99535. Both sides stopped by convex edges before K. (Note (8,2) and (10,2) here are the mesa edge cells; the window never leaves the top.)

## Shape 4: overhang (nr 14, nz 6, K = 3)
Filled: j = 0 for i = 0..13; j = 1 for i = 0..9 and i = 11..13; j = 2 for i = 11..13 and the cell (10,2). So (10,1) is empty and (10,2) is ice: an overhang. Test (8,2) fill 0.5. Fills: (7,2) 0.25, (6,2) 0.75, (5,2) 0.125, (9,2) 0.375; off-window (4,2) 0.5, (10,1) 0.5.
- Toward: (7,2), (6,2), (5,2): three steps, cap K = 3 (column 5 is 5 columns from the axis; the axis does not act).
- Away: step 1 column 9: support (9,1) filled, (9,2) empty -> point (9,2). Step 2 column 10: support (10,1) is empty -> stop, although the level cell (10,2) is ice (choice 1). No point (10,3).
- Points: (8.5, 2.5); (7.5, 2.25); (6.5, 2.75); (5.5, 2.125); (9.5, 2.375).
- dx = 0, -1, -2, -3, 1 (mean -1); dy = 0, -0.25, 0.25, -0.375, -0.125 (mean -0.1). sxx = 10; sxy = 0.25. t = 0.025.
- u = 0.67568, g = 0.60910.

## Cross-check
A throwaway script (build.mjs, same folder) implements only the walk in this reading from the occupancy and reproduced my hand-derived window points for all four shapes before computing t, g (hand sxx, sxy match).

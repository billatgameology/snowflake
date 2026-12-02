// Blind derivation: walk implemented from item 3's words (basal-up only), h = 1.
import fs from "node:fs";
const shapes = [];
function mk(name, nr, nz, filled, fills, test, K, handPoints) {
  const F = new Set(filled.map(([i, j]) => i + "," + j));
  const isF = (i, j) => F.has(i + "," + j);
  const pt = (i, j) => [i + 0.5, j + (fills[i + "," + j] ?? 0)];
  const pts = [[test[0], test[1]]];
  const stops = {};
  for (const [dir, label] of [[-1, "toward"], [1, "away"]]) {
    let ci = test[0], cj = test[1];
    stops[label] = "K";
    for (let s = 0; s < K; s++) {
      const ni = ci + dir;
      if (ni < 0) { stops[label] = "axis"; break; }
      if (ni >= nr) { stops[label] = "grid-edge"; break; }
      if (!isF(ni, cj - 1)) { stops[label] = "convex-edge at column " + ni; break; }
      let nj = cj;
      while (isF(ni, nj)) nj++;
      pts.push([ni, nj]); ci = ni; cj = nj;
    }
  }
  if (JSON.stringify(pts) !== JSON.stringify(handPoints)) throw new Error(name + " hand/script mismatch " + JSON.stringify(pts));
  const sp = pts.map(([i, j]) => pt(i, j));
  const n = sp.length;
  const dx = sp.map((p) => p[0] - sp[0][0]), dy = sp.map((p) => p[1] - sp[0][1]);
  const mx = dx.reduce((a, b) => a + b) / n, my = dy.reduce((a, b) => a + b) / n;
  let sxx = 0, sxy = 0;
  for (let k = 0; k < n; k++) { sxx += (dx[k] - mx) ** 2; sxy += (dx[k] - mx) * (dy[k] - my); }
  const t = sxx === 0 ? 0 : Math.abs(sxy / sxx);
  const u = (1e-8 * t) / 3.7e-10;
  const g = u === 0 ? 0 : u * Math.tanh(1 / u);
  shapes.push({ name, nr, nz, filled, fills, test, facing: "basal-up", K, window_cells: pts, window_surface_points_h: sp, stops, sxx, sxy, expected_t: t, expected_u: u, expected_g: g });
}
const rect = (i0, i1, j0, j1) => { const o = []; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) o.push([i, j]); return o; };
mk("down-step", 14, 6, [...rect(0, 12, 0, 0), ...rect(0, 9, 1, 1)],
  { "8,2": 0.5, "7,2": 0.25, "6,2": 0.75, "9,2": 0.125, "10,1": 0.375, "11,1": 0.5 },
  [8, 2], 2, [[8, 2], [7, 2], [6, 2], [9, 2]]);
mk("rising-step", 14, 6, [...rect(0, 13, 0, 1), ...rect(10, 13, 2, 2)],
  { "8,2": 0.5, "7,2": 0.25, "6,2": 0.75, "9,2": 0.125, "10,3": 0.375, "11,3": 0.5, "5,2": 0.625 },
  [8, 2], 2, [[8, 2], [7, 2], [6, 2], [9, 2], [10, 3]]);
mk("mesa", 14, 6, [...rect(0, 13, 0, 0), ...rect(8, 10, 1, 1)],
  { "9,2": 0.5, "8,2": 0.25, "10,2": 0.875, "7,1": 0.5, "11,1": 0.25 },
  [9, 2], 2, [[9, 2], [8, 2], [10, 2]]);
mk("overhang", 14, 6, [...rect(0, 13, 0, 0), ...rect(0, 9, 1, 1), ...rect(11, 13, 1, 2), [10, 2]],
  { "8,2": 0.5, "7,2": 0.25, "6,2": 0.75, "5,2": 0.125, "9,2": 0.375, "4,2": 0.5, "10,1": 0.5 },
  [8, 2], 3, [[8, 2], [7, 2], [6, 2], [5, 2], [9, 2]]);
fs.writeFileSync(new URL("./shapes.json", import.meta.url), JSON.stringify(shapes, null, 1));
for (const s of shapes) console.log(s.name, s.sxx, s.sxy, s.expected_t, s.expected_u, s.expected_g, JSON.stringify(s.stops));

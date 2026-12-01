// Scratch: capacitance of the cell-centre staircase (union of rings) of a 4:1 spheroid against the
// smooth spheroid, mirror plane at z = 0, cell size 1. Not project code.
process.env.R3_LIB = "1";
const lib = await import("./reader3-bem-lib.mjs");
function segmentPoints(p, q, smin, ratio, hmax) {
  // points strictly after p up to q, graded toward both ends
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const halfSizes = lib.gradedSizes(len / 2, smin, ratio, hmax);
  const sizes = [...halfSizes, ...halfSizes.slice().reverse()];
  const pts = [];
  let s = 0;
  for (let k = 0; k < sizes.length; k++) {
    s += sizes[k];
    const t = k === sizes.length - 1 ? 1 : s / len;
    pts.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
  }
  return pts;
}
function staircase(equatorial, polar, smin, ratio, hmax) {
  const heights = [];
  for (let i = 0; i < Math.ceil(equatorial); i++) {
    let n = 0;
    while (((i + 0.5) / equatorial) ** 2 + ((n + 0.5) / polar) ** 2 <= 1) n++;
    heights.push(n);
  }
  while (heights.length && heights[heights.length - 1] === 0) heights.pop();
  const corners = [[0, heights[0]]];
  for (let i = 0; i < heights.length; i++) {
    const right = i + 1;
    // horizontal top of column i to r = right (merge equal heights)
    if (i + 1 < heights.length && heights[i + 1] === heights[i]) continue;
    corners.push([right, heights[i]]);
    const next = i + 1 < heights.length ? heights[i + 1] : 0;
    corners.push([right, next]);
  }
  const pts = [corners[0]];
  for (let k = 1; k < corners.length; k++) {
    const a = pts[pts.length - 1];
    const b = corners[k];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-12) continue;
    pts.push(...segmentPoints(a, b, smin, ratio, hmax));
  }
  let cells = 0;
  for (const h of heights) cells += h;
  return { panels: lib.makePanels(pts), heights, cells };
}
const t0 = Date.now();
for (const [eq, pol] of [[32, 8], [8, 32], [64, 16], [16, 64]]) {
  const smooth = lib.capacitance(lib.spheroidPanels(eq, pol, 600), true);
  const st = staircase(eq, pol, 1e-4, 0.5, 0.25);
  const c = lib.capacitance(st.panels, true);
  const st2 = staircase(eq, pol, 1e-5, 0.6, 0.2);
  const c2 = st2.panels.length < 4200 ? lib.capacitance(st2.panels, true) : NaN;
  // volume of the union of rings (both halves) against the spheroid's
  let vol = 0;
  st.heights.forEach((h, i) => { vol += Math.PI * ((i + 1) ** 2 - i ** 2) * h * 2; });
  const vsm = (4 / 3) * Math.PI * eq * eq * pol;
  console.log(`spheroid eq ${eq} polar ${pol}: smooth ${smooth.toFixed(5)}  staircase ${c.toFixed(5)} (finer mesh ${c2.toFixed(5)}, panels ${st.panels.length}/${st2.panels.length})  staircase/smooth-1 ${((c / smooth - 1) * 100).toFixed(3)}%  volume ratio ${(vol / vsm).toFixed(4)}  t=${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

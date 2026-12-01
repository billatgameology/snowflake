// Scratch: BEM capacitance of the cell-centre staircase of a sphere of radius 8 and 16 cells
// (union of rings, mirror plane), to check the prototype's fixed-body refinement limit. Not project code.
process.env.R3_LIB = "1";
const lib = await import("./reader3-bem-lib.mjs");
function segmentPoints(p, q, smin, ratio, hmax) {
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
for (const R of [8, 16]) {
  const heights = [];
  for (let i = 0; i < R + 1; i++) {
    let n = 0;
    while ((i + 0.5) ** 2 + (n + 0.5) ** 2 <= R * R) n++;
    heights.push(n);
  }
  while (heights.length && heights[heights.length - 1] === 0) heights.pop();
  const corners = [[0, heights[0]]];
  for (let i = 0; i < heights.length; i++) {
    if (i + 1 < heights.length && heights[i + 1] === heights[i]) continue;
    corners.push([i + 1, heights[i]]);
    corners.push([i + 1, i + 1 < heights.length ? heights[i + 1] : 0]);
  }
  for (const [smin, ratio, hmax] of [[1e-4, 0.5, 0.25], [1e-5, 0.6, 0.15]]) {
    const pts = [corners[0]];
    for (let k = 1; k < corners.length; k++) {
      const a = pts[pts.length - 1];
      const b = corners[k];
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-12) continue;
      pts.push(...segmentPoints(a, b, smin, ratio, hmax));
    }
    const panels = lib.makePanels(pts);
    const C = lib.capacitance(panels, true);
    let vol = 0;
    heights.forEach((h, i) => { vol += Math.PI * ((i + 1) ** 2 - i ** 2) * h * 2; });
    const Req = Math.cbrt((3 * vol) / (4 * Math.PI));
    console.log(`R=${R}: staircase C ${C.toFixed(5)} (${panels.length} panels), Req ${Req.toFixed(5)}, staircase/Req-1 ${((C / Req - 1) * 100).toFixed(3)}%`);
  }
}

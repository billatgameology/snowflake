// Scratch (reader 3, not project code): axisymmetric boundary-element capacitance by collocation
// with piecewise-constant surface density. Convention C(sphere) = radius. Deterministic, no RNG.

const TWO_PI = 2 * Math.PI;

function agm(a, b) {
  for (let n = 0; n < 80; n++) {
    const an = 0.5 * (a + b);
    const bn = Math.sqrt(a * b);
    if (Math.abs(an - bn) <= 1e-15 * an) return 0.5 * (an + bn);
    a = an;
    b = bn;
  }
  return 0.5 * (a + b);
}

// Potential at (r, z) of a ring at (rp, zp) with unit surface density per unit generating length:
// ring charge 2 pi rp, unit-charge ring potential (2/pi) K(m)/D = 1/(agm(1,k') D).
function kernel(r, z, rp, zp) {
  const dz = z - zp;
  const sum = r + rp;
  const dif = r - rp;
  const D2 = sum * sum + dz * dz;
  const d2 = dif * dif + dz * dz;
  const kp = Math.sqrt(d2 / D2);
  return (TWO_PI * rp) / (agm(1, kp) * Math.sqrt(D2));
}

// Same kernel with the squared source-target distance supplied exactly (self panel, source on the
// straight line through the target), so rounding of the coordinates cannot make it zero.
function kernelD2(r, z, rp, zp, d2) {
  const dz = z - zp;
  const sum = r + rp;
  const D2 = sum * sum + dz * dz;
  const kp = Math.sqrt(d2 / D2);
  return (TWO_PI * rp) / (agm(1, kp) * Math.sqrt(D2));
}

function gaussLegendre(n) {
  const x = new Float64Array(n);
  const w = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let t = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let dp = 0;
    for (let it = 0; it < 100; it++) {
      let p0 = 1;
      let p1 = t;
      for (let k = 2; k <= n; k++) {
        const p2 = ((2 * k - 1) * t * p1 - (k - 1) * p0) / k;
        p0 = p1;
        p1 = p2;
      }
      dp = (n * (t * p1 - p0)) / (t * t - 1);
      const dt = p1 / dp;
      t -= dt;
      if (Math.abs(dt) < 1e-16) break;
    }
    let p0 = 1;
    let p1 = t;
    for (let k = 2; k <= n; k++) {
      const p2 = ((2 * k - 1) * t * p1 - (k - 1) * p0) / k;
      p0 = p1;
      p1 = p2;
    }
    dp = (n * (t * p1 - p0)) / (t * t - 1);
    x[i] = t;
    w[i] = 2 / ((1 - t * t) * dp * dp);
  }
  return { x, w };
}

const GL = gaussLegendre(10);

function gaussSeg(r, z, ra, za, rb, zb, mirror) {
  const L = Math.hypot(rb - ra, zb - za);
  let s = 0;
  for (let k = 0; k < GL.x.length; k++) {
    const t = 0.5 * (1 + GL.x[k]);
    const rp = ra + t * (rb - ra);
    let zp = za + t * (zb - za);
    if (mirror) zp = -zp;
    s += GL.w[k] * kernel(r, z, rp, zp);
  }
  return 0.5 * L * s;
}

function distToSeg(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const len2 = vx * vx + vy * vy;
  let t = ((px - ax) * vx + (py - ay) * vy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
}

function adaptSeg(r, z, ra, za, rb, zb, mirror, depth) {
  const L = Math.hypot(rb - ra, zb - za);
  const d = distToSeg(r, z, ra, mirror ? -za : za, rb, mirror ? -zb : zb);
  if (d >= 1.5 * L || depth >= 45) return gaussSeg(r, z, ra, za, rb, zb, mirror);
  const rm = 0.5 * (ra + rb);
  const zm = 0.5 * (za + zb);
  return (
    adaptSeg(r, z, ra, za, rm, zm, mirror, depth + 1) + adaptSeg(r, z, rm, zm, rb, zb, mirror, depth + 1)
  );
}

// Direct (non-mirrored) integral over the panel that contains the target at its midpoint.
function selfIntegral(p) {
  const r = p.rm;
  const z = p.zm;
  const half = 0.5 * p.L;
  let total = 0;
  for (const [re, ze] of [
    [p.ra, p.za],
    [p.rb, p.zb],
  ]) {
    const ur = (re - r) / half;
    const uz = (ze - z) / half;
    let hi = half;
    const q = 0.15;
    for (let lev = 0; lev < 16; lev++) {
      const lo = lev === 15 ? 0 : hi * q;
      let s = 0;
      for (let k = 0; k < GL.x.length; k++) {
        const x = lo + 0.5 * (hi - lo) * (1 + GL.x[k]);
        s += GL.w[k] * (kernelD2(r, z, r + ur * x, z + uz * x, x * x) + 2 * Math.log(x));
      }
      total += 0.5 * (hi - lo) * s;
      hi = lo;
    }
    total += 2 * half * (1 - Math.log(half));
  }
  return total;
}

function makePanels(points) {
  const panels = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [ra, za] = points[i];
    const [rb, zb] = points[i + 1];
    panels.push({ ra, za, rb, zb, rm: 0.5 * (ra + rb), zm: 0.5 * (za + zb), L: Math.hypot(rb - ra, zb - za) });
  }
  return panels;
}

// Sizes graded from one end: smallest smin, growth 1/ratio, capped at hmax, summing to len.
function gradedSizes(len, smin, ratio, hmax) {
  const sizes = [];
  let s = Math.min(smin, len);
  let acc = 0;
  while (acc + s < len) {
    sizes.push(s);
    acc += s;
    s = Math.min(s / ratio, hmax);
  }
  const rest = len - acc;
  if (sizes.length > 0 && rest < 0.5 * sizes[sizes.length - 1]) sizes[sizes.length - 1] += rest;
  else sizes.push(rest);
  return sizes;
}

function solve(A, b, n) {
  for (let col = 0; col < n; col++) {
    let piv = col;
    let best = Math.abs(A[col * n + col]);
    for (let row = col + 1; row < n; row++) {
      const v = Math.abs(A[row * n + col]);
      if (v > best) {
        best = v;
        piv = row;
      }
    }
    if (piv !== col) {
      for (let k = 0; k < n; k++) {
        const t = A[col * n + k];
        A[col * n + k] = A[piv * n + k];
        A[piv * n + k] = t;
      }
      const t = b[col];
      b[col] = b[piv];
      b[piv] = t;
    }
    const d = A[col * n + col];
    for (let row = col + 1; row < n; row++) {
      const f = A[row * n + col] / d;
      if (f === 0) continue;
      for (let k = col; k < n; k++) A[row * n + k] -= f * A[col * n + k];
      b[row] -= f * b[col];
    }
  }
  const x = new Float64Array(n);
  for (let row = n - 1; row >= 0; row--) {
    let s = b[row];
    for (let k = row + 1; k < n; k++) s -= A[row * n + k] * x[k];
    x[row] = s / A[row * n + row];
  }
  return x;
}

// Capacitance of the body whose upper-half generating curve is `panels`; mirror adds the z -> -z half.
function capacitance(panels, mirror) {
  const n = panels.length;
  const A = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    const { rm: r, zm: z } = panels[i];
    for (let j = 0; j < n; j++) {
      const p = panels[j];
      let v = i === j ? selfIntegral(p) : adaptSeg(r, z, p.ra, p.za, p.rb, p.zb, false, 0);
      if (mirror) v += adaptSeg(r, z, p.ra, p.za, p.rb, p.zb, true, 0);
      A[i * n + j] = v;
    }
  }
  const b = new Float64Array(n).fill(1);
  const sigma = solve(A, b, n);
  let q = 0;
  for (let j = 0; j < n; j++) q += sigma[j] * Math.PI * panels[j].L * (panels[j].ra + panels[j].rb);
  return mirror ? 2 * q : q;
}

function cylinderPanels(h, smin, ratio, hmax) {
  // Top face from the axis (0, h) to the edge (1, h), graded toward the edge; side from (1, h) to (1, 0).
  const top = gradedSizes(1, smin, ratio, hmax);
  const pts = [];
  let rr = 1;
  const topPts = [[1, h]];
  for (const s of top) {
    rr -= s;
    topPts.push([Math.max(rr, 0), h]);
  }
  topPts[topPts.length - 1][0] = 0;
  topPts.reverse();
  for (const p of topPts) pts.push(p);
  const side = gradedSizes(h, smin, ratio, Math.min(hmax, h / 4));
  let zz = h;
  for (const s of side) {
    zz -= s;
    pts.push([1, Math.max(zz, 0)]);
  }
  pts[pts.length - 1][1] = 0;
  return makePanels(pts);
}

function discPanels(smin, ratio, hmax) {
  const top = gradedSizes(1, smin, ratio, hmax);
  const pts = [[1, 0]];
  let rr = 1;
  for (const s of top) {
    rr -= s;
    pts.push([Math.max(rr, 0), 0]);
  }
  pts[pts.length - 1][0] = 0;
  pts.reverse();
  return makePanels(pts);
}

function spheroidPanels(equatorial, polar, count) {
  const pts = [];
  for (let k = 0; k <= count; k++) {
    const th = (0.5 * Math.PI * k) / count;
    pts.push([k === 0 ? 0 : equatorial * Math.sin(th), k === count ? 0 : polar * Math.cos(th)]);
  }
  return makePanels(pts);
}

export { capacitance, spheroidPanels, selfIntegral, adaptSeg, kernel, cylinderPanels, discPanels, makePanels, gradedSizes };
if (process.env.R3_LIB !== "1") {
const t0 = Date.now();
const out = [];
out.push(["sphere r=1, 300 chords", capacitance(spheroidPanels(1, 1, 300), true), 1]);
out.push(["disc sheet, coarse", capacitance(discPanels(1e-9, 0.85, 0.01), false), 2 / Math.PI]);
out.push(["disc sheet, fine", capacitance(discPanels(1e-10, 0.92, 0.005), false), 2 / Math.PI]);
const ob = (4 * Math.sqrt(15) / 4) / Math.asin(Math.sqrt(15) / 4);
const pr = Math.sqrt(15) / Math.log(4 + Math.sqrt(15));
out.push(["oblate 4:1 (a=4,c=1), 600 chords", capacitance(spheroidPanels(4, 1, 600), true), ob]);
out.push(["prolate 4:1 (b=1,c=4), 600 chords", capacitance(spheroidPanels(1, 4, 600), true), pr]);
for (const [name, value, exact] of out) {
  console.log(`${name}: ${value.toFixed(8)}  closed form ${exact.toFixed(8)}  rel ${((value / exact - 1) * 100).toFixed(5)}%`);
}
console.log(`validation time ${((Date.now() - t0) / 1000).toFixed(1)} s`);

const smythe = (aspect) => 0.637 * (1 + 0.868 * aspect ** 0.76);
const rows = [];
for (const tOverA of [1 / 8, 1 / 16, 1 / 32, 1 / 64, 1 / 128, 1 / 256, 2]) {
  const h = tOverA / 2;
  const coarse = capacitance(cylinderPanels(h, 1e-9, 0.85, 0.01), true);
  const fine = capacitance(cylinderPanels(h, 1e-10, 0.92, 0.005), true);
  rows.push({ tOverA, coarse, fine, smythe: smythe(tOverA / 2) });
  console.log(
    `t/a=${tOverA.toFixed(6)}  C/a coarse ${coarse.toFixed(7)} fine ${fine.toFixed(7)}  ` +
      `fine/(2/pi)-1 = ${((fine / (2 / Math.PI) - 1) * 100).toFixed(4)}%  Smythe fit ${smythe(tOverA / 2).toFixed(5)} ` +
      `(fit/BEM-1 = ${((smythe(tOverA / 2) / fine - 1) * 100).toFixed(3)}%)`,
  );
}
console.log(`total time ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(JSON.stringify(rows));
}

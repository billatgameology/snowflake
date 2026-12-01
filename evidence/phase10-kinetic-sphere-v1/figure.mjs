// Draws the WP2 figure from this folder's table.json: predicted over observed mass ratio at 300 s
// for every history, against the stated ambient supersaturation, for the continuum arm and the two
// M1 brackets. Reads only table.json; writes one SVG. No randomness: marker offsets are fixed.
//
//   node evidence/phase10-kinetic-sphere-v1/figure.mjs <table.json> <out.svg>
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const [tablePath, outPath] = process.argv.slice(2);
if (!tablePath || !outPath) {
  console.error("usage: node figure.mjs <table.json> <out.svg>");
  process.exit(2);
}
if (existsSync(outPath)) {
  console.error(`refusing to overwrite ${outPath}`);
  process.exit(3);
}
const table = JSON.parse(readFileSync(tablePath, "utf8"));

// Fixed categorical order (reference palette slots 1-3, validated on the light surface #fcfcfb).
const SERIES = [
  { arm: "continuum", label: "Diffusion and heat only", color: "#2a78d6", shape: "circle", dx: -0.45 },
  { arm: "M1-basal", label: "M1, all basal", color: "#eb6834", shape: "square", dx: 0 },
  { arm: "M1-prism", label: "M1, all prism", color: "#1baf7a", shape: "triangle", dx: 0.45 },
];
const SURFACE = "#fcfcfb";
const INK = "#0b0b0b";
const INK2 = "#52514e";
const GRID = "#e4e3de";

const histories = table.histories.map((h) => ({ id: h.id, sigma: h.conditions.sigmaIcePercent }));
if (histories.length !== 16) throw new Error(`expected 16 histories, found ${histories.length}`);
for (const s of SERIES) {
  const arm = table.arms[s.arm];
  if (!arm) throw new Error(`arm ${s.arm} missing`);
  for (const h of histories) {
    const v = arm.perHistory[h.id]?.predictedOverObservedAt300;
    if (!Number.isFinite(v)) throw new Error(`${s.arm} ${h.id}: no predictedOverObservedAt300`);
  }
}

// Histories that share a stated supersaturation are spread by 0.15 points, in id order.
const bySigma = new Map();
for (const h of [...histories].sort((a, b) => a.id.localeCompare(b.id))) {
  if (!bySigma.has(h.sigma)) bySigma.set(h.sigma, []);
  bySigma.get(h.sigma).push(h.id);
}
const spread = new Map();
for (const ids of bySigma.values()) {
  ids.forEach((id, k) => spread.set(id, (k - (ids.length - 1) / 2) * 0.15));
}

const W = 760, H = 450;
const L = 74, R = 590, T = 52, B = 386;
const X_MAX = 30, Y_MAX = 5.5;
const x = (v) => L + (v / X_MAX) * (R - L);
const y = (v) => B - (v / Y_MAX) * (B - T);
const f = (n) => n.toFixed(1);

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="t d" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif">`);
out.push(`<title id="t">Predicted over observed mass ratio at 300 s, sixteen levitation histories</title>`);
out.push(`<desc id="d">For each history, the predicted over observed mass ratio at 300 s against the stated ambient supersaturation over ice, for diffusion and heat only, M1 on an all-basal sphere and M1 on an all-prism sphere. Values are predictedOverObservedAt300 from table.json. A dashed line marks agreement.</desc>`);
out.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="${SURFACE}"/>`);

// Grid and axes.
for (let v = 0; v <= 5; v += 1) {
  out.push(`<line x1="${L}" y1="${f(y(v))}" x2="${R}" y2="${f(y(v))}" stroke="${GRID}" stroke-width="1"/>`);
  out.push(`<text x="${L - 8}" y="${f(y(v) + 4)}" font-size="12" fill="${INK2}" text-anchor="end">${v}</text>`);
}
for (let v = 0; v <= X_MAX; v += 5) {
  out.push(`<line x1="${f(x(v))}" y1="${B}" x2="${f(x(v))}" y2="${B + 5}" stroke="${INK2}" stroke-width="1"/>`);
  out.push(`<text x="${f(x(v))}" y="${B + 20}" font-size="12" fill="${INK2}" text-anchor="middle">${v}</text>`);
}
out.push(`<line x1="${L}" y1="${B}" x2="${R}" y2="${B}" stroke="${INK2}" stroke-width="1"/>`);
out.push(`<text x="${(L + R) / 2}" y="${B + 42}" font-size="13" fill="${INK}" text-anchor="middle">Stated ambient supersaturation over ice (%)</text>`);
out.push(`<text transform="translate(22 ${(T + B) / 2}) rotate(-90)" font-size="13" fill="${INK}" text-anchor="middle">Predicted / observed mass ratio at 300 s</text>`);

// Agreement line.
out.push(`<line x1="${L}" y1="${f(y(1))}" x2="${R}" y2="${f(y(1))}" stroke="${INK2}" stroke-width="1.5" stroke-dasharray="5 4"/>`);
out.push(`<text x="${R - 4}" y="${f(y(1) + 16)}" font-size="12" fill="${INK2}" text-anchor="end">predicted = observed</text>`);

function marker(s, cx, cy) {
  const ring = `stroke="${SURFACE}" stroke-width="2"`;
  if (s.shape === "circle") return `<circle cx="${f(cx)}" cy="${f(cy)}" r="5.5" fill="${s.color}" ${ring}/>`;
  if (s.shape === "square") return `<rect x="${f(cx - 5)}" y="${f(cy - 5)}" width="10" height="10" rx="1.5" fill="${s.color}" ${ring}/>`;
  const p = [[cx, cy - 6.5], [cx + 6, cy + 4.5], [cx - 6, cy + 4.5]].map(([a, b]) => `${f(a)},${f(b)}`).join(" ");
  return `<polygon points="${p}" fill="${s.color}" ${ring}/>`;
}

// Markers, one per history and arm.
const last = {};
for (const s of SERIES) {
  const arm = table.arms[s.arm].perHistory;
  for (const h of histories) {
    const v = arm[h.id].predictedOverObservedAt300;
    const cx = x(h.sigma + s.dx + spread.get(h.id));
    out.push(marker(s, cx, y(v)));
    if (h.id === "731b") last[`731b-${s.arm}`] = { cx, cy: y(v) };
  }
}
// Label the outlier once, beside its highest marker.
const o = last["731b-continuum"];
if (o) out.push(`<text x="${f(o.cx + 10)}" y="${f(o.cy + 4)}" font-size="12" fill="${INK2}">731b</text>`);

// Direct labels to the right of the 28.6% cluster, at each arm's mean there, kept 16 px apart.
const top = Math.max(...histories.map((h) => h.sigma));
const atTop = histories.filter((h) => h.sigma === top).map((h) => h.id);
const labels = SERIES.map((s) => {
  const vals = atTop.map((id) => table.arms[s.arm].perHistory[id].predictedOverObservedAt300);
  return { s, yy: y(vals.reduce((a, b) => a + b, 0) / vals.length) };
}).sort((a, b) => a.yy - b.yy);
for (let i = 1; i < labels.length; i += 1) {
  if (labels[i].yy - labels[i - 1].yy < 16) labels[i].yy = labels[i - 1].yy + 16;
}
for (const { s, yy } of labels) {
  out.push(marker(s, R + 18, yy));
  out.push(`<text x="${R + 30}" y="${f(yy + 4)}" font-size="12" fill="${INK}">${s.label}</text>`);
}

// Legend in one row above the plot.
let lx = L;
for (const s of SERIES) {
  out.push(marker(s, lx + 6, 26));
  out.push(`<text x="${lx + 18}" y="30" font-size="12" fill="${INK}">${s.label}</text>`);
  lx += 18 + s.label.length * 6.6 + 26;
}
out.push(`</svg>`);
writeFileSync(outPath, out.join("\n") + "\n", { flag: "wx" });
console.log(`wrote ${outPath}`);

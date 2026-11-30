// DESIGN PROBE, NOT THE ORACLE AND NOT EVIDENCE ABOUT IT (proposed decision 0064). A growing
// ball in the standalone stencil copy, to see where each closure puts the surface once boundary
// cells carry partial fills. A static row compares against the attached cells only; a growing
// body also holds fills, so the question is whether the credited rate follows the sphere law AT
// THE SAME VOLUME (attached cells plus fills).
// Simplifications against the oracle: constant alphaHK, no noise, no hole filling, the far shell
// held at sigmaInfinity, and fill past a full cell dropped and counted.
// Non-transferable: this copy, these settings.
//
// Usage: node probe-growth.ts <repoRoot> <rowsDir> <outJson> <closure> <alphaHK> <startRadius> <stopSites> <fillStep>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [root, rowsDir, outJson, closureText, alphaHKText, startText, stopText, fillStepText] = process.argv.slice(2);
const shapes = await import(`file:///${root}/verification/known-answer/shapes.ts`);
const core = await import(`file:///${root}/core/src/index.ts`);

type ClosureName = "aggregate-v6" | "balance-unit" | "balance-facet" | "balance-facet-face";
const closure = closureText as ClosureName;
const alphaHKConstant = Number(alphaHKText);
const startRadius = Number(startText);
const stopSites = Number(stopText);
const fillStep = Number(fillStepText);

const SIGMA_INF = 0.01;
const TEMP_C = -15;
const DX_M = 0.35e-6;
const RELAX_TOL = 1e-9;
const DIV_TOL = 1e-7;
const SQRT3 = Math.sqrt(3);
const SITE_VOLUME = SQRT3 / 2;
const BOND_Z = 3 / 14;
const TRANSPORT_FACTOR = BOND_Z / SITE_VOLUME;
const extent = 24;
const n = 2 * extent + 1;
const dims = { nx: n, ny: n, nz: n };
const plane = n * n;
const total = plane * n;
const center: [number, number, number] = [extent, extent, extent];
const x0M = core.kineticLength(TEMP_C, 101325);
const ratio = DX_M / x0M;
// Radius of the empty cavity seen from its centre, from the registered walk for this domain.
const cavityRadius = JSON.parse(readFileSync(join(rowsDir, "k1-ball6-a1.reference.json"), "utf8")).cavityRadius.value;

const blocked = new Uint8Array(total);
const attached = new Uint8Array(total);
const fill = new Float64Array(total);
const shell: number[] = [];
let src = new Float64Array(total);
let dst = new Float64Array(total);
const out1 = new Float64Array(total);
for (let k = 0; k < n; k++) {
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = k * plane + j * n + i;
      const dist = core.hexDistance(i - extent, j - extent);
      if (dist <= extent && Math.abs(k - extent) <= extent) {
        src[x] = SIGMA_INF;
        if (dist === extent || Math.abs(k - extent) === extent) shell.push(x);
      } else {
        blocked[x] = 1;
      }
    }
  }
}
let attachedCount = 0;
for (const site of shapes.shapeSites(dims, center, { kind: "ball", radiusCells: startRadius })) {
  attached[site] = 1;
  blocked[site] = 1;
  src[site] = 0;
  attachedCount++;
}
const offsets: Array<[number, number, number]> = [
  [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [1, -1, 0], [-1, 1, 0], [0, 0, 1], [0, 0, -1],
];
const neighbor = (x: number, di: number, dj: number, dk: number): number => {
  const k = Math.floor(x / plane);
  const r = x - k * plane;
  const j = Math.floor(r / n);
  const i = r - j * n;
  const ni = i + di;
  const nj = j + dj;
  const nk = k + dk;
  if (ni < 0 || ni >= n || nj < 0 || nj >= n || nk < 0 || nk >= n) return -1;
  return nk * plane + nj * n + ni;
};

interface Surface {
  boundary: number[];
  areas: number[];
  coefficients: number[];
  opposing: number[][];
}
function buildSurface(): Surface {
  const boundary: number[] = [];
  const areas: number[] = [];
  const coefficients: number[] = [];
  const opposing: number[][] = [];
  for (let x = 0; x < total; x++) {
    if (blocked[x] === 1) continue;
    let t = 0;
    let z = 0;
    const usable: number[] = [];
    for (const [di, dj, dk] of offsets) {
      const a = neighbor(x, di, dj, dk);
      if (a >= 0 && attached[a] === 1) {
        if (dk === 0) t++;
        else z++;
        const o = neighbor(x, -di, -dj, -dk);
        if (o >= 0 && blocked[o] === 0) usable.push(o);
      }
    }
    if (t + z === 0) continue;
    const prism = t === 2 && z === 0;
    boundary.push(x);
    areas.push((closure === "balance-facet" || closure === "balance-facet-face") && prism ? 2 / SQRT3 : 1);
    const half = prism ? SQRT3 / 4 : 0.5;
    coefficients.push(
      closure === "balance-facet-face" ? alphaHKConstant / (1 + half * alphaHKConstant * ratio) : alphaHKConstant,
    );
    opposing.push(usable);
  }
  return { boundary, areas, coefficients, opposing };
}

function relax(surface: Surface): { sweeps: number; converged: boolean; exchange: number; sigma: Float64Array } {
  const { boundary, areas, coefficients, opposing } = surface;
  const boundarySigma = new Float64Array(boundary.length);
  let sweeps = 0;
  let converged = false;
  let exchange = 0;
  while (sweeps < 200_000) {
    for (let k = 0; k < n; k++) {
      for (let j = 0; j < n; j++) {
        const rowBase = k * plane + j * n;
        for (let i = 0; i < n; i++) {
          const x = rowBase + i;
          if (blocked[x] === 1) {
            out1[x] = 0;
            continue;
          }
          const own = src[x];
          let sum = own;
          sum += i + 1 < n && blocked[x + 1] === 0 ? src[x + 1] : own;
          sum += i - 1 >= 0 && blocked[x - 1] === 0 ? src[x - 1] : own;
          sum += j + 1 < n && blocked[x + n] === 0 ? src[x + n] : own;
          sum += j - 1 >= 0 && blocked[x - n] === 0 ? src[x - n] : own;
          sum += i + 1 < n && j - 1 >= 0 && blocked[x + 1 - n] === 0 ? src[x + 1 - n] : own;
          sum += i - 1 >= 0 && j + 1 < n && blocked[x - 1 + n] === 0 ? src[x - 1 + n] : own;
          out1[x] = sum / 7;
        }
      }
    }
    for (let k = 0; k < n; k++) {
      const base = k * plane;
      for (let p = 0; p < plane; p++) {
        const x = base + p;
        if (blocked[x] === 1) {
          dst[x] = 0;
          continue;
        }
        const own = out1[x];
        const up = k + 1 < n && blocked[x + plane] === 0 ? out1[x + plane] : own;
        const down = k - 1 >= 0 && blocked[x - plane] === 0 ? out1[x - plane] : own;
        dst[x] = (4 / 7) * own + BOND_Z * (up + down);
      }
    }
    exchange = 0;
    for (let b = 0; b < boundary.length; b++) {
      const x = boundary[b];
      let value: number;
      if (closure === "aggregate-v6") {
        const usable = opposing[b];
        let sum = 0;
        for (const o of usable) sum += dst[o];
        const mean = usable.length === 0 ? 0 : sum / usable.length;
        value = mean <= 0 ? mean : mean / (1 + alphaHKConstant * ratio);
      } else {
        value = dst[x] / (1 + BOND_Z * areas[b] * coefficients[b] * ratio);
      }
      boundarySigma[b] = value;
      exchange += dst[x] - value;
    }
    for (let b = 0; b < boundary.length; b++) dst[boundary[b]] = boundarySigma[b];
    let injection = 0;
    for (const x of shell) {
      if (blocked[x] === 1) continue;
      injection += SIGMA_INF - dst[x];
      dst[x] = SIGMA_INF;
    }
    let maxChange = 0;
    for (let x = 0; x < total; x++) {
      if (blocked[x] === 0) {
        const change = Math.abs(dst[x] - src[x]);
        if (change > maxChange) maxChange = change;
      }
    }
    sweeps++;
    const tmp = src;
    src = dst;
    dst = tmp;
    if (
      maxChange / SIGMA_INF < RELAX_TOL &&
      Math.abs(injection - exchange) / Math.max(Math.abs(exchange), 1e-300) < DIV_TOL
    ) {
      converged = true;
      break;
    }
  }
  return { sweeps, converged, exchange, sigma: boundarySigma };
}

const fourPiSigma = 4 * Math.PI * SIGMA_INF;
const x0Cells = 1 / ratio;
function sphereLawInCavity(radius: number): number {
  const free = 1 / (1 / radius + x0Cells / (alphaHKConstant * radius * radius));
  return 1 / (1 / free - 1 / cavityRadius);
}

interface Step {
  step: number;
  elapsed: number;
  attached: number;
  fills: number;
  boundaryCells: number;
  meanFill: number;
  radiusEquivalent: number;
  radiusAttached: number;
  boundaryAreaOverSphere: number;
  growthCapacitance: number;
  transportCapacitance: number;
  lawAtVolume: number;
  lawAtAttached: number;
  sweeps: number;
  converged: boolean;
}
const steps: Step[] = [];
let droppedExcess = 0;
let elapsed = 0; // in units where a fill increment is rate * dt
while (attachedCount < stopSites) {
  const surface = buildSurface();
  const solved = relax(surface);
  const { boundary, areas, coefficients, opposing } = surface;
  // Fill rate of each boundary cell: area * coefficient * sigma_b (the control credits area 1).
  const rates = boundary.map((_, b) =>
    closure === "aggregate-v6" && opposing[b].length === 0 ? 0 : areas[b] * coefficients[b] * solved.sigma[b],
  );
  let demand = 0;
  let fills = 0;
  let maxRate = 0;
  for (let b = 0; b < boundary.length; b++) {
    demand += rates[b];
    fills += fill[boundary[b]];
    if (rates[b] > maxRate) maxRate = rates[b];
  }
  const volumeSites = attachedCount + fills;
  const radiusEquivalent = Math.cbrt((3 * volumeSites * SITE_VOLUME) / (4 * Math.PI));
  const radiusAttached = Math.cbrt((3 * attachedCount * SITE_VOLUME) / (4 * Math.PI));
  steps.push({
    step: steps.length,
    elapsed,
    attached: attachedCount,
    fills,
    boundaryCells: boundary.length,
    meanFill: fills / boundary.length,
    radiusEquivalent,
    radiusAttached,
    // One basal-face area per boundary cell over the area of the sphere of the attached volume:
    // near 1 for a compact ball, larger once the surface roughens.
    boundaryAreaOverSphere: (boundary.length * SITE_VOLUME) / (4 * Math.PI * radiusAttached * radiusAttached),
    growthCapacitance: (SITE_VOLUME * ratio * demand) / fourPiSigma,
    transportCapacitance: solved.exchange / (TRANSPORT_FACTOR * fourPiSigma),
    lawAtVolume: sphereLawInCavity(radiusEquivalent),
    lawAtAttached: sphereLawInCavity(radiusAttached),
    sweeps: solved.sweeps,
    converged: solved.converged,
  });
  const dt = fillStep / maxRate;
  elapsed += dt;
  const newlyAttached: number[] = [];
  for (let b = 0; b < boundary.length; b++) {
    const x = boundary[b];
    fill[x] += rates[b] * dt;
    if (fill[x] >= 1) newlyAttached.push(x);
  }
  for (const x of newlyAttached) {
    droppedExcess += fill[x] - 1;
    fill[x] = 0;
    attached[x] = 1;
    blocked[x] = 1;
    src[x] = 0;
    attachedCount++;
  }
}
// Time-weighted means of the relative difference from the sphere law.
let weight = 0;
let growthAtVolume = 0;
let transportAtVolume = 0;
let growthAtAttached = 0;
let roughness = 0;
for (let s = 0; s + 1 < steps.length; s++) {
  const dt = steps[s + 1].elapsed - steps[s].elapsed;
  weight += dt;
  growthAtVolume += dt * (steps[s].growthCapacitance / steps[s].lawAtVolume - 1);
  transportAtVolume += dt * (steps[s].transportCapacitance / steps[s].lawAtVolume - 1);
  growthAtAttached += dt * (steps[s].growthCapacitance / steps[s].lawAtAttached - 1);
  roughness += dt * steps[s].boundaryAreaOverSphere;
}
const summary = {
  label: "design probe, not the oracle",
  closure,
  alphaHKConstant,
  startRadius,
  stopSites,
  fillStep,
  steps: steps.length,
  allConverged: steps.every((step) => step.converged),
  finalAttached: attachedCount,
  droppedExcessSites: droppedExcess,
  meanGrowthVersusLawAtVolume: growthAtVolume / weight,
  meanTransportVersusLawAtVolume: transportAtVolume / weight,
  meanGrowthVersusLawAtAttached: growthAtAttached / weight,
  meanBoundaryAreaOverSphere: roughness / weight,
  finalBoundaryAreaOverSphere: steps[steps.length - 1].boundaryAreaOverSphere,
  meanFill: steps.reduce((sum, step) => sum + step.meanFill, 0) / steps.length,
};
console.log(JSON.stringify(summary));
writeFileSync(outJson, `${JSON.stringify({ summary, steps }, null, 1)}\n`);

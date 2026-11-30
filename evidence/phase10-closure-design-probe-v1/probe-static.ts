// DESIGN PROBE, NOT THE ORACLE AND NOT EVIDENCE ABOUT IT (proposed decision 0064). A standalone
// copy of the oracle's vapor relaxation (stacked triangular lattice, hexagonal-prism domain, far
// shell held at sigmaInfinity) with a pluggable surface closure. It forecasts what candidate
// closures would do on a few registered known-answer rows and on three concave bodies, before
// any decision or solver change. It never constructs the project's solver. Its control arm
// repeats the oracle's registered rows, which is the only link between the two.
// Non-transferable: its numbers describe this copy at these settings only.
//
// Usage: node probe-static.ts <repoRoot> <rowsDir> <outDir> <bodyId>
//   bodyId is a registered known-answer row id, or one of the concave bodies defined below.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [root, rowsDir, outDir, bodyId] = process.argv.slice(2);
const shapes = await import(`file:///${root}/verification/known-answer/shapes.ts`);
const cases = await import(`file:///${root}/verification/known-answer/cases.ts`);
const core = await import(`file:///${root}/core/src/index.ts`);

const SIGMA_INF = 0.01;
const TEMP_C = -15;
const DX_M = 0.35e-6;
const RELAX_TOL = 1e-9;
const DIV_TOL = 1e-7;
const SQRT3 = Math.sqrt(3);
const SITE_VOLUME = SQRT3 / 2;
const BOND_Z = 3 / 14;
const TRANSPORT_FACTOR = BOND_Z / SITE_VOLUME; // sqrt(3)/7
const ONE_ATM = 101325;

const CLOSURES = [
  "aggregate-v6",
  "aggregate-facet",
  "balance-unit",
  "balance-facet",
  "balance-contact",
  "balance-facet-face",
] as const;
type ClosureName = (typeof CLOSURES)[number];
// aggregate-v6        control: sigma_b = mean of opposing cells / (1 + alphaHK dx/X_0), credit once per cell
// aggregate-facet     the control's opposing-cell value with G_b = H_b = sqrt(3)/2 on [20] cells only
// balance-unit        the cell keeps its own smoothed value less a kinetic sink over one basal-face area
// balance-facet       as balance-unit, with the flat prism-facet area 2/sqrt(3) on [20] cells (PROPOSED)
// balance-contact     area n_Z + n_T/sqrt(3): both flat facets exact, summed per contact elsewhere
// balance-facet-face  balance-facet with the kinetic condition on the cell face: the half-row
//                     diffusion path to the face added in series

interface Body {
  id: string;
  extent: number;
  alphaHKConstant: number;
  pressurePa: number;
  sites: (dims: unknown, center: [number, number, number]) => number[];
  /** Sites removed from the convex parent: the cells of the opening. */
  opening: (dims: unknown, center: [number, number, number]) => Set<number>;
  registered: boolean;
}

function concaveBody(id: string): Body | null {
  const match = /^x-(pit|groove|groove2)-(a1|a0p1|a0p01|pa)$/.exec(id);
  if (!match) return null;
  const [, kind, kinetics] = match;
  const alphaHKConstant = kinetics === "a0p1" ? 0.1 : kinetics === "a0p01" ? 0.01 : 1;
  const pressurePa = kinetics === "pa" ? 100 * ONE_ATM : ONE_ATM;
  // The parent is the registered marked block: hex radius 7, 15 layers, domain half extent 24.
  const parent = { kind: "hexPrism", hexRadiusCells: 7, layers: 15 };
  const removed = (dims: any, center: [number, number, number]): Set<number> => {
    const plane = dims.nx * dims.ny;
    const out = new Set<number>();
    for (const site of shapes.shapeSites(dims, center, parent)) {
      const k = Math.floor(site / plane);
      const r = site - k * plane;
      const j = Math.floor(r / dims.nx);
      const i = r - j * dims.nx;
      const dist = core.hexDistance(i - center[0], j - center[1]);
      const dk = k - center[2];
      // pit: a blind hexagonal hole of hex radius 2, five layers deep, in the top basal face.
      if (kind === "pit" && dist <= 2 && dk >= 3) out.add(site);
      // groove: a ring one layer thick and four cells deep around the waist.
      if (kind === "groove" && dist >= 4 && dk === 0) out.add(site);
      // groove2: the same ring two layers thick.
      if (kind === "groove2" && dist >= 4 && (dk === 0 || dk === 1)) out.add(site);
    }
    return out;
  };
  return {
    id,
    extent: 24,
    alphaHKConstant,
    pressurePa,
    sites: (dims, center) => {
      const gone = removed(dims, center);
      return shapes.shapeSites(dims, center, parent).filter((site: number) => !gone.has(site));
    },
    opening: removed,
    registered: false,
  };
}

function registeredBody(id: string): Body {
  const row = cases.KNOWN_ANSWER_CASES.find((entry: { id: string }) => entry.id === id);
  if (!row) throw new Error(`unknown body ${id}`);
  return {
    id,
    extent: row.domainHalfExtent,
    alphaHKConstant: row.alphaHKConstant,
    pressurePa: row.pressurePa,
    sites: (dims, center) => shapes.shapeSites(dims, center, row.shape),
    opening: () => new Set<number>(),
    registered: true,
  };
}

function runProbe(body: Body, closure: ClosureName) {
  const extent = body.extent;
  const n = 2 * extent + 1;
  const dims = { nx: n, ny: n, nz: n };
  const plane = n * n;
  const total = plane * n;
  const center: [number, number, number] = [extent, extent, extent];
  const x0M = core.kineticLength(TEMP_C, body.pressurePa);
  const ratio = DX_M / x0M;
  const alphaHKConstant = body.alphaHKConstant;

  const blocked = new Uint8Array(total);
  const attached = new Uint8Array(total);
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
  const sites = body.sites(dims, center);
  for (const site of sites) {
    attached[site] = 1;
    blocked[site] = 1;
    src[site] = 0;
  }
  const opening = body.opening(dims, center);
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
  const boundary: number[] = [];
  const nT: number[] = [];
  const nZ: number[] = [];
  // For the control: the opposing cells that count, per boundary cell.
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
    if (t + z > 0) {
      boundary.push(x);
      nT.push(t);
      nZ.push(z);
      opposing.push(usable);
    }
  }
  const isPrismFacet = (b: number): boolean => nT[b] === 2 && nZ[b] === 0;
  const area = (b: number): number => {
    switch (closure) {
      case "aggregate-v6":
      case "balance-unit":
        return 1;
      case "aggregate-facet":
      case "balance-facet":
      case "balance-facet-face":
        return isPrismFacet(b) ? 2 / SQRT3 : 1;
      case "balance-contact":
        return nZ[b] + nT[b] / SQRT3;
    }
  };
  const usesOpposingCells = closure === "aggregate-v6" || closure === "aggregate-facet";
  // Row spacing over cell spacing in the opposing-cell boundary value: 1 in the control.
  const robinGeometry = (b: number): number =>
    closure === "aggregate-facet" && isPrismFacet(b) ? SQRT3 / 2 : 1;
  // Effective coefficient at the cell centre. balance-facet-face puts the kinetic condition on
  // the face, half a row away, so the diffusion path to it adds in series.
  const coefficient = (b: number): number => {
    if (closure !== "balance-facet-face") return alphaHKConstant;
    const half = isPrismFacet(b) ? SQRT3 / 4 : 0.5;
    return alphaHKConstant / (1 + half * alphaHKConstant * ratio);
  };
  const areas = boundary.map((_, b) => area(b));
  const coefficients = boundary.map((_, b) => coefficient(b));
  const boundarySigma = new Float64Array(boundary.length);
  const localExchange = new Float64Array(boundary.length);

  let sweeps = 0;
  let converged = false;
  let exchange = 0;
  while (sweeps < 600_000) {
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
    // Surface closure from one unchanged smoothed candidate, then the far shell.
    exchange = 0;
    for (let b = 0; b < boundary.length; b++) {
      const x = boundary[b];
      let value: number;
      if (usesOpposingCells) {
        const usable = opposing[b];
        let sum = 0;
        for (const o of usable) sum += dst[o];
        const mean = usable.length === 0 ? 0 : sum / usable.length;
        value = mean <= 0 ? mean : mean / (1 + alphaHKConstant * robinGeometry(b) * ratio);
      } else {
        value = dst[x] / (1 + BOND_Z * areas[b] * coefficients[b] * ratio);
      }
      boundarySigma[b] = value;
      localExchange[b] = dst[x] - value;
      exchange += localExchange[b];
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
    const residual = maxChange / SIGMA_INF;
    const divergence = Math.abs(injection - exchange) / Math.max(Math.abs(exchange), 1e-300);
    if (residual < RELAX_TOL && divergence < DIV_TOL) {
      converged = true;
      break;
    }
  }

  const fourPiSigma = 4 * Math.PI * SIGMA_INF;
  const toTransport = (value: number): number => value / (TRANSPORT_FACTOR * fourPiSigma);
  const toGrowth = (value: number): number => (SITE_VOLUME * ratio * value) / fourPiSigma;
  // The opposing-cell closures credit no growth where they find no usable opposing cell (the
  // coefficient is zero there).
  const demand = (b: number): number =>
    usesOpposingCells && opposing[b].length === 0 ? 0 : areas[b] * coefficients[b] * boundarySigma[b];
  const groups: Record<string, { cells: number; transport: number; growth: number; negativeExchangeCells: number }> = {};
  const add = (name: string, b: number): void => {
    const group = (groups[name] ??= { cells: 0, transport: 0, growth: 0, negativeExchangeCells: 0 });
    group.cells++;
    group.transport += toTransport(localExchange[b]);
    group.growth += toGrowth(demand(b));
    if (localExchange[b] < 0) group.negativeExchangeCells++;
  };
  let demandSum = 0;
  let areaSum = 0;
  for (let b = 0; b < boundary.length; b++) {
    demandSum += demand(b);
    areaSum += areas[b];
    add("all", b);
    add(nT[b] === 0 && nZ[b] === 1 ? "class [01] basal" : isPrismFacet(b) ? "class [20] prism" : "other classes", b);
    add(opening.has(boundary[b]) ? "inside the opening" : "outer surface", b);
    if (opposing[b].length === 0) add("no usable opposing cell", b);
  }
  return {
    closure,
    sweeps,
    converged,
    cellOverKineticLength: ratio,
    attachedSites: sites.length,
    boundaryCells: boundary.length,
    areaSumBasalUnits: areaSum,
    transportCapacitanceCells: toTransport(exchange),
    growthCapacitanceCells: toGrowth(demandSum),
    groups,
  };
}

const body = concaveBody(bodyId) ?? registeredBody(bodyId);
mkdirSync(outDir, { recursive: true });
let referenceCells: number | null = null;
let oracle: { transport: number; growth: number } | null = null;
if (body.registered) {
  const reference = JSON.parse(readFileSync(join(rowsDir, `${bodyId}.reference.json`), "utf8"));
  const lattice = JSON.parse(readFileSync(join(rowsDir, `${bodyId}.lattice.json`), "utf8"));
  referenceCells = reference.reference.capacitanceCells;
  oracle = { transport: lattice.totals.transportCapacitanceCells, growth: lattice.totals.growthCapacitanceCells };
}
const results: Record<string, unknown>[] = [];
for (const closure of CLOSURES) {
  const result = runProbe(body, closure);
  const entry: Record<string, unknown> = {
    label: "design probe, not the oracle",
    id: bodyId,
    registeredRow: body.registered,
    alphaHKConstant: body.alphaHKConstant,
    pressurePa: body.pressurePa,
    domainHalfExtent: body.extent,
    ...result,
    growthOverTransport: result.growthCapacitanceCells / result.transportCapacitanceCells,
  };
  let transportError: number | undefined;
  let growthError: number | undefined;
  if (referenceCells !== null) {
    transportError = result.transportCapacitanceCells / referenceCells - 1;
    growthError = result.growthCapacitanceCells / referenceCells - 1;
    entry.referenceCells = referenceCells;
    entry.transportError = transportError;
    entry.growthError = growthError;
  }
  if (closure === "aggregate-v6" && oracle !== null) {
    entry.controlVersusOracle = {
      transport: result.transportCapacitanceCells / oracle.transport - 1,
      growth: result.growthCapacitanceCells / oracle.growth - 1,
    };
  }
  results.push(entry);
  const pct = (value: number | undefined): string =>
    value === undefined ? "    n/a " : `${(100 * value).toFixed(2).padStart(7)}%`;
  console.log(
    `${bodyId.padEnd(20)} ${closure.padEnd(19)} sweeps ${String(result.sweeps).padStart(6)} conv ${result.converged ? "y" : "N"} ` +
      `C_t ${result.transportCapacitanceCells.toFixed(4).padStart(9)} C_g ${result.growthCapacitanceCells.toFixed(4).padStart(9)} ` +
      `t ${pct(transportError)} g ${pct(growthError)} g/t ${(result.growthCapacitanceCells / result.transportCapacitanceCells).toFixed(4)}`,
  );
  writeFileSync(join(outDir, `${bodyId}.probe.json`), `${JSON.stringify(results, null, 1)}\n`);
}

// SCRATCH diagnostic for slope (not evidence). Usage: node gsource.mts <h um> [R_w um]
// Regrows slope (R13 closure, R10 window) to 8 s and, at the 4 s and 8 s states, splits each facing
// cell's tilt into what the occupancy alone gives (fills set to zero, same window walk) and what the
// fills add, and says where the facet-law cells (g < 0.1) sit: on the end face's top terrace (the
// rim top or flat end face), elsewhere on basal-facing cells, or on prism-facing cells.
import { growRule, windowPoints, lsqTilt, gOfTilt, windowCells, axi, UM, A_BASAL_M, A_PRISM_M } from "./janlib.mts";

const hUm = Number(process.argv[2]);
const rwUm = Number(process.argv[3] ?? "0.4");
const h = hUm * UM;
const K = windowCells(h, rwUm * UM);
const r: any = growRule({ rule: "slope", cellSizeM: h, rwM: rwUm * UM });
const grid = r.grid;
const nr = grid.nr;
console.log(`slope h ${hUm} um, R_w ${rwUm} um (K ${K}): status ${r.status}, solves ${r.solves}`);
for (const [label, s] of [
  ["4 s", r.readouts[0]],
  ["8 s", r.final],
] as Array<[string, any]>) {
  // The classes and g at the state's solve: the solve used the occupancy at its start and the fills
  // at its start; the published fills are later (advanced to 4 s or 8 s). Recompute both tilts on the
  // solve's occupancy from the published fills and from zero fills, for the split only.
  const filled: Uint8Array = s.filled;
  const fill: Float64Array = s.fill;
  const zero = new Float64Array(fill.length);
  const cls = axi.terraceCellClasses(grid, filled);
  const registered = axi.classifyTerraces(grid, filled);
  const rim = axi.rimTopRun(axi.topTerraceRuns(registered));
  let facing = 0;
  let facetFill = 0;
  let facetNoFill = 0;
  let onlyFills = 0; // g >= 0.1 with fills, < 0.1 without
  let fillsLower = 0; // g < 0.1 with fills, >= 0.1 without
  const where: Record<string, number> = { rimTop: 0, otherBasal: 0, prism: 0 };
  const tFill: number[] = [];
  const tNoFill: number[] = [];
  for (let p = 0; p < filled.length; p++) {
    const c = cls[p] as number;
    if (c !== axi.TERRACE_BASAL_UP && c !== axi.TERRACE_BASAL_DOWN && c !== axi.TERRACE_PRISM_OUT && c !== axi.TERRACE_PRISM_IN) continue;
    facing++;
    const basal = c === axi.TERRACE_BASAL_UP || c === axi.TERRACE_BASAL_DOWN;
    const a = basal ? A_BASAL_M : A_PRISM_M;
    const t1 = lsqTilt(windowPoints(grid, filled, fill, p, c, K));
    const t0 = lsqTilt(windowPoints(grid, filled, zero, p, c, K));
    tFill.push(t1);
    tNoFill.push(t0);
    const g1 = gOfTilt(t1, a);
    const g0 = gOfTilt(t0, a);
    if (g1 < 0.1) {
      facetFill++;
      const i = p % nr;
      const j = (p - i) / nr;
      if (rim !== null && basal && j === rim.line && i >= rim.first && i <= rim.last) where.rimTop++;
      else if (basal) where.otherBasal++;
      else where.prism++;
    }
    if (g0 < 0.1) facetNoFill++;
    if (g1 >= 0.1 && g0 < 0.1) onlyFills++;
    if (g1 < 0.1 && g0 >= 0.1) fillsLower++;
  }
  const med = (xs: number[]) => {
    const v = [...xs].sort((x, y) => x - y);
    return v.length === 0 ? NaN : v[Math.floor(v.length / 2)]!;
  };
  console.log(
    `${label}: facing cells ${facing}; g < 0.1 with the published fills ${facetFill} (rim top ${where.rimTop}, other basal ${where.otherBasal}, prism ${where.prism}), ` +
      `with fills set to zero ${facetNoFill}; g >= 0.1 only because of fills ${onlyFills}; g < 0.1 only because of fills ${fillsLower}; ` +
      `median t with fills ${med(tFill).toFixed(4)}, without ${med(tNoFill).toFixed(4)}; rim top ${rim === null ? "none" : `row ${rim.line}, cells ${rim.first}..${rim.last}`}`,
  );
}

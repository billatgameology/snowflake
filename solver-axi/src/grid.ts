// The radius-and-height grid (WP4 V1-V3 protocol, item 2, "Grid"). Half plane 0 <= r <= R_out,
// 0 <= z <= Z_out, with the axis at r = 0 and the mirror plane at z = 0. Along each direction,
// uniform core cells of size h come first; then the fewest cells at ratio 1.1 that reach the
// outer extent, with the ratio lowered so that the last edge lands exactly on it. Centres are
// interval midpoints. SI units. Pure module: no Node APIs.

/** Growth ratio of the stretched cells before it is lowered to land on the outer extent. */
export const AXI_STRETCH_RATIO = 1.1;

export interface AxisSpec {
  /** Uniform core cell size h, metres. */
  readonly cellSizeM: number;
  /** Number of uniform core cells counted from the axis or the mirror plane. */
  readonly coreCells: number;
  /** Outer extent, metres; at least the end of the core. Equal to it means no stretched cells. */
  readonly extentM: number;
}

export interface AxisEdges {
  /** coreCells + stretchedCells + 1 edges; edges[0] = 0 and the last edge is the extent. */
  readonly edges: Float64Array;
  readonly coreCells: number;
  readonly stretchedCells: number;
  /** The lowered ratio q of the stretched cells (cell k has size h q^k); null without them. */
  readonly ratio: number | null;
}

function requirePositiveInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new Error(`solver-axi grid: ${name} must be a positive integer, got ${String(value)}`);
  }
}

function requirePositiveFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`solver-axi grid: ${name} must be finite and positive, got ${String(value)}`);
  }
}

/** Sum of ratio^k for k = 1..count, accumulated in the order the edges are built. */
function geometricSum(ratio: number, count: number): number {
  let power = 1;
  let sum = 0;
  for (let k = 1; k <= count; k++) {
    power *= ratio;
    sum += power;
  }
  return sum;
}

/**
 * The ratio q <= 1.1 with sum_{k=1..count} q^k = target, by bisection to the last bit. The upper
 * end of the final bracket is returned, so the cells built from it reach the target.
 */
function loweredRatio(count: number, target: number): number {
  let low = 0;
  let high = AXI_STRETCH_RATIO;
  for (let iteration = 0; iteration < 2000; iteration++) {
    const middle = 0.5 * (low + high);
    if (middle === low || middle === high) break;
    if (geometricSum(middle, count) < target) low = middle;
    else high = middle;
  }
  return high;
}

/** Edges along one direction by the item 2 rule. */
export function axisEdges(spec: AxisSpec): AxisEdges {
  const { cellSizeM: h, coreCells, extentM } = spec;
  requirePositiveFinite(h, "core cell size");
  requirePositiveInteger(coreCells, "core cell count");
  requirePositiveFinite(extentM, "outer extent");
  const coreEnd = coreCells * h;
  if (extentM < coreEnd) {
    throw new Error(`solver-axi grid: outer extent ${String(extentM)} m is inside the core end ${String(coreEnd)} m`);
  }
  const edges: number[] = [];
  for (let i = 0; i <= coreCells; i++) edges.push(i * h);
  if (extentM === coreEnd) {
    return { edges: Float64Array.from(edges), coreCells, stretchedCells: 0, ratio: null };
  }
  // The span to cover, in core cells.
  const target = (extentM - coreEnd) / h;
  // The fewest cells at ratio 1.1 that reach the extent: cell k has size h 1.1^k.
  let count = 0;
  let size = 1;
  let reached = 0;
  while (reached < target) {
    size *= AXI_STRETCH_RATIO;
    reached += size;
    count++;
  }
  const ratio = loweredRatio(count, target);
  let position = coreCells;
  let power = 1;
  for (let k = 1; k < count; k++) {
    power *= ratio;
    position += power;
    edges.push(position * h);
  }
  // The last edge lands on the extent exactly.
  edges.push(extentM);
  for (let index = 1; index < edges.length; index++) {
    if (!((edges[index] as number) > (edges[index - 1] as number))) {
      throw new Error("solver-axi grid: edges are not strictly increasing");
    }
  }
  return { edges: Float64Array.from(edges), coreCells, stretchedCells: count, ratio };
}

export interface AxiGridSpec {
  /** Uniform core cell size h, metres, the same in r and z. */
  readonly cellSizeM: number;
  readonly coreCellsR: number;
  readonly coreCellsZ: number;
  /** R_out, metres. */
  readonly extentRM: number;
  /** Z_out, metres. */
  readonly extentZM: number;
}

export interface AxiGrid {
  readonly spec: AxiGridSpec;
  readonly cellSizeM: number;
  readonly nr: number;
  readonly nz: number;
  readonly coreCellsR: number;
  readonly coreCellsZ: number;
  readonly stretchedCellsR: number;
  readonly stretchedCellsZ: number;
  readonly ratioR: number | null;
  readonly ratioZ: number | null;
  /** Radial edges, nr + 1 entries. */
  readonly re: Float64Array;
  /** Axial edges, nz + 1 entries. */
  readonly ze: Float64Array;
  /** Radial centres, interval midpoints. */
  readonly rc: Float64Array;
  /** Axial centres, interval midpoints. */
  readonly zc: Float64Array;
}

export function makeAxiGrid(spec: AxiGridSpec): AxiGrid {
  const radial = axisEdges({ cellSizeM: spec.cellSizeM, coreCells: spec.coreCellsR, extentM: spec.extentRM });
  const axial = axisEdges({ cellSizeM: spec.cellSizeM, coreCells: spec.coreCellsZ, extentM: spec.extentZM });
  const nr = radial.edges.length - 1;
  const nz = axial.edges.length - 1;
  const rc = new Float64Array(nr);
  const zc = new Float64Array(nz);
  for (let i = 0; i < nr; i++) rc[i] = 0.5 * ((radial.edges[i] as number) + (radial.edges[i + 1] as number));
  for (let j = 0; j < nz; j++) zc[j] = 0.5 * ((axial.edges[j] as number) + (axial.edges[j + 1] as number));
  return {
    spec,
    cellSizeM: spec.cellSizeM,
    nr,
    nz,
    coreCellsR: spec.coreCellsR,
    coreCellsZ: spec.coreCellsZ,
    stretchedCellsR: radial.stretchedCells,
    stretchedCellsZ: axial.stretchedCells,
    ratioR: radial.ratio,
    ratioZ: axial.ratio,
    re: radial.edges,
    ze: axial.edges,
    rc,
    zc,
  };
}

/** Index of cell (i, j): i counts outward from the axis, j upward from the mirror plane. */
export function cellIndex(grid: Pick<AxiGrid, "nr">, i: number, j: number): number {
  return i + grid.nr * j;
}

// Numerics verification only (decision 0063 item 3): the 3D oracle's geometric-mass reader (WP4 V5
// protocol, registered 2026-12-01, item 2). It sits alone in its module so that control (c) can
// replace it (item 7): a module replacement that leaves out the partial fill must fail O1 on the
// N16 driver test, which passes O1 unmutated.
//
// The reading is the probe's (probe/oracle.mts lines 178-207): the partial fill summed over
// boundaryCells() in list order from index 0, read-only, and the geometric mass, the attached count
// plus that sum, in sites. Every unattached cell with f > 0 is in that list (a boundary cell leaves it
// only by attaching), so the sum equals sum(f) minus the attached count over all cells in exact
// arithmetic but not in float64: the order is the probe's, so that item 6 compares bit for bit.
// It reads the solver's public arrays only and changes nothing. Pure module: no Node APIs.

import type { LKSolver } from "@vcc/solver-cpu";

export interface V5GeometricMass {
  readonly attachedCount: number;
  /** The partial fill summed over boundaryCells() in list order from index 0, sites. */
  readonly partialFill: number;
  /** The geometric mass, the attached count plus the partial fill, sites. */
  readonly geometricMass: number;
}

/** Item 2's geometric mass of the oracle's current state, read-only. */
export function readGeometricMass(solver: Pick<LKSolver, "attachedCount" | "f" | "boundaryCells">): V5GeometricMass {
  const fill = solver.f;
  let partialFill = 0;
  for (const x of solver.boundaryCells()) partialFill += fill[x] as number;
  const attachedCount = solver.attachedCount;
  return { attachedCount, partialFill, geometricMass: attachedCount + partialFill };
}

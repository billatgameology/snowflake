// solver-axi: the axisymmetric float64 reference solver of decision 0063 item 3, built to the WP4
// V1-V3 protocol of docs/plans/phase10-two-month-program-nov30.md. It imports only @vcc/core and
// its own files, uses no Node API, and never replaces the CPU oracle.

export { axialFaceArea, radialFaceArea, ringVolume } from "./rings.ts";
export {
  AXI_STRETCH_RATIO,
  axisEdges,
  cellIndex,
  makeAxiGrid,
  type AxiGrid,
  type AxiGridSpec,
  type AxisEdges,
  type AxisSpec,
} from "./grid.ts";
export {
  AREA_FACTOR_WINDOW_RADIUS_SQUARED,
  AXIAL_FACES,
  FACE_EAST,
  FACE_NORTH,
  FACE_SOUTH,
  FACE_WEST,
  RADIAL_FACES,
  areaFactorAt,
  areaFactors,
  crystalFaceMask,
  fillByCentre,
  fillFromCells,
  filledCellList,
  isKinkMask,
  type WindowMirrors,
} from "./body.ts";
export {
  AXI_ARM_KINDS,
  axiPhysics,
  crystalFaceConductance,
  validateArm,
  validateConditions,
  type AxiArm,
  type AxiConditions,
  type AxiPhysics,
} from "./kinetics.ts";
export {
  OUTER_FACE_KINDS,
  applyOperator,
  assembleOperator,
  fluxTotals,
  residual,
  type AxiFluxTotals,
  type AxiOperator,
  type AxiOuter,
  type OuterFaceKind,
} from "./operator.ts";
export {
  AXI_BALANCE_LIMIT,
  AXI_PCG_ITERATION_LIMIT_FAILURE,
  AXI_PCG_MAX_ITERATIONS,
  AXI_SCALED_RESIDUAL_LIMIT,
  applyPreconditioner,
  incompleteCholesky,
  solvePcg,
  type PcgResult,
} from "./pcg.ts";
export {
  STEADY_STARTS,
  buildSteadyOperator,
  solveSteady,
  startingField,
  type SteadyProblem,
  type SteadyResult,
  type SteadySolve,
  type SteadyStart,
} from "./steady.ts";
export {
  AXI_COMPLETION_FILL,
  growCrystal,
  type GrowthEvent,
  type GrowthLedger,
  type GrowthProblem,
  type GrowthResult,
  type GrowthSolveRecord,
  type GrowthStatus,
} from "./growth.ts";

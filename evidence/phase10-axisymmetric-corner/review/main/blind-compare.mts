// Compare the blind step's shapes.json with solver-axi and the harness's copy. Review script.
import { readFileSync, writeFileSync } from "node:fs";
import { makeAxiGrid, axiPhysics, steppedProblem, areaFactors, cornerBasalClassification, allTopClassification, terraceAreaFactors } from "../../../../solver-axi/src/index.ts";
import { harnessCornerBasalClassification, harnessAllTopClassification, harnessSteppedOperator, harnessPhysics, HARNESS_TERRACE_CODES } from "../../../../verification/axisymmetric/checks.ts";

const blind = JSON.parse(readFileSync(new URL("../blind/shapes.json", import.meta.url), "utf8"));
const OUTER = { side: "monopole", top: "monopole" } as const;
const CLS = ["none", "basal-up", "basal-down", "prism-out", "prism-in", "kink", "concave"];
const LAW = ["one", "basal", "prism"];
const lines: string[] = [];
const out = (s: string) => { lines.push(s); console.log(s); };
let total = 0, disagreements = 0;
const h = 1e-7;
const grid = makeAxiGrid({ cellSizeM: h, coreCellsR: 24, coreCellsZ: 16, extentRM: 1.2e-3, extentZM: 1.2e-3 });
const phys = axiPhysics({ tempC: -5, pressurePa: 101325, sigmaInfinity: 0.01 });
const hphys = harnessPhysics(-5, 101325);
out(`grid nr=${grid.nr} nz=${grid.nz} core ${grid.coreCellsR}x${grid.coreCellsZ} h=${h}`);
for (const shape of blind.shapes) {
  const filled = new Uint8Array(grid.nr * grid.nz);
  for (const [i, j] of shape.filled) filled[i + grid.nr * j] = 1;
  const zeros = new Float64Array(grid.nr * grid.nz);
  const cb = steppedProblem(grid, filled, zeros, phys, OUTER as never, 0.01, { kind: "corner-basal", set: "M1" } as never, -5);
  const at = steppedProblem(grid, filled, zeros, phys, OUTER as never, 0.01, { kind: "all-top", set: "M1" } as never, -5);
  const hcb = harnessCornerBasalClassification(grid.nr, grid.nz, filled);
  const hat = harnessAllTopClassification(grid.nr, grid.nz, filled);
  const closure = { tempC: -5, u: zeros };
  const hopCb = harnessSteppedOperator(grid as never, filled, hphys, OUTER as never, 0.01, closure, { kind: "corner-basal" });
  const hopAt = harnessSteppedOperator(grid as never, filled, hphys, OUTER as never, 0.01, closure, { kind: "all-top" });
  const code = new Set<number>(Array.from(cb.geometry.boundaryCells));
  const blindSet = new Set<number>(shape.boundary.map((b: any) => b.i + grid.nr * b.j));
  const extra = [...code].filter((p) => !blindSet.has(p)), missing = [...blindSet].filter((p) => !code.has(p));
  out(`\n== ${shape.name}: blind boundary ${blindSet.size}, code boundary ${code.size}, code-only ${JSON.stringify(extra)}, blind-only ${JSON.stringify(missing)}`);
  if (extra.length || missing.length) disagreements++;
  const fmt = (x: number) => x.toPrecision(10);
  for (const b of shape.boundary) {
    const p = b.i + grid.nr * b.j;
    const cls = CLS[cb.cellClass[p]];
    const checks: Array<[string, boolean]> = [];
    const clsAll = [CLS[at.cellClass[p]], CLS[hcb.cellClass[p]], CLS[hat.cellClass[p]]];
    checks.push(["class solver", cls === b.class], ["class all-top solver", clsAll[0] === b.class], ["class harness cb", clsAll[1] === b.class], ["class harness at", clsAll[2] === b.class]);
    const lawCb = LAW[cb.law[p]], lawAt = LAW[at.law[p]], hLawCb = LAW[hcb.law[p]], hLawAt = LAW[hat.law[p]];
    checks.push(["law cb solver", lawCb === b.cornerBasal.law], ["law at solver", lawAt === b.allTop.law], ["law cb harness", hLawCb === b.cornerBasal.law], ["law at harness", hLawAt === b.allTop.law]);
    const Fs = (A: number, k: "cornerBasal" | "allTop") => (b[k].F === "1" ? A === 1 : Math.abs(A - b.windowF) < 5e-7);
    const Fcb = cb.geometry.base.areaFactor[p], Fat = at.geometry.base.areaFactor[p];
    const Hcb = hopCb.areaFactor[p], Hat = hopAt.areaFactor[p];
    checks.push(["F cb solver", Fs(Fcb, "cornerBasal")], ["F at solver", Fs(Fat, "allTop")], ["F cb harness", Fs(Hcb, "cornerBasal")], ["F at harness", Fs(Hat, "allTop")]);
    // window F value (unmodified) vs blind windowF, for every boundary cell
    const W = cb.windowAreaFactor[p];
    checks.push(["windowF solver vs blind (1e-6)", Math.abs(W - b.windowF) < 5e-7], ["windowF harness vs blind", Math.abs(hopCb.windowAreaFactor[p] - b.windowF) < 5e-7]);
    // facing => F exactly 1
    if (b.cornerBasal.F === "1") checks.push(["F exactly 1 (cb solver, harness, at solver, harness)", Fcb === 1 && Hcb === 1 && Fat === 1 && Hat === 1]);
    total += checks.length;
    const bad = checks.filter(([, ok]) => !ok);
    disagreements += bad.length;
    out(`(${b.i},${b.j}) ${b.class.padEnd(9)} blind cb=${b.cornerBasal.law}/${b.cornerBasal.F} at=${b.allTop.law}/${b.allTop.F} windowF=${b.windowF} | solver cb=${lawCb}/F=${fmt(Fcb)} at=${lawAt}/F=${fmt(Fat)} win=${fmt(W)} | harness cb=${hLawCb}/F=${fmt(Hcb)} at=${hLawAt}/F=${fmt(Hat)}${bad.length ? "  DISAGREE: " + bad.map((x) => x[0]).join("; ") : ""}`);
  }
}
out(`\nchecks ${total}, disagreements ${disagreements}`);
writeFileSync(new URL("./blind-compare.log", import.meta.url), lines.join("\n") + "\n");

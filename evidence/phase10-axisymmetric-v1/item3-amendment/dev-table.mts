// Scratch preview (development only, NOT the table): assemble the registered table over the dev rows
// with PLACEHOLDER walk records, to see the case verdicts, forecasts, item 6's 32-cell reading and
// the first-order coefficients end to end. Placeholders: checked walks at their check value (so
// they "agree"), unchecked staircases at the solver's own absorber capacitance; all with a 0.1%
// standard error and the registered settings. Not evidence: the real walks have not run.
//   node dev-table.mts <worktree root> <rows dir>
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = process.argv[2] as string;
const dir = process.argv[3] as string;
const table = await import(pathToFileURL(join(root, "verification/axisymmetric/table.ts")).href);
const cases = await import(pathToFileURL(join(root, "verification/axisymmetric/cases.ts")).href);
const core = await import(pathToFileURL(join(root, "core/src/index.ts")).href);
const shapes = await import(pathToFileURL(join(root, "verification/axisymmetric/shapes.ts")).href);

const rows = new Map();
for (const name of readdirSync(dir).sort()) {
  if (!name.endsWith(".row.json")) continue;
  const row = JSON.parse(readFileSync(join(dir, name), "utf8"));
  const bytes = readFileSync(join(dir, `${row.id}.field.f64`));
  const arrays = new Map();
  let offset = 0;
  for (const entry of row.field.layout) {
    const data = new Float64Array(entry.length);
    for (let k = 0; k < entry.length; k++) {
      data[k] = bytes.readDoubleLE(offset);
      offset += 8;
    }
    arrays.set(entry.name, data);
  }
  rows.set(row.id, { row, field: { sha256: createHash("sha256").update(bytes).digest("hex"), bytes: bytes.length, arrays } });
}
const flux = 4 * Math.PI * core.diffusivity(101325) * core.cSat(-15) * 0.01;
const walks = new Map();
for (const w of cases.AXI_ROSTER.walks) {
  let value = w.check?.valueCells;
  if (value === undefined) {
    const owner = cases.AXI_CASES.find((c: any) => c.walk === w.id && c.arm.kind === "perfect-absorber");
    const input = rows.get(owner.id);
    value = (2 * input.row.solves[0].uptakeHalf) / flux / w.cellSizeM;
  }
  const estimate = { value, standardError: 1e-3 * value, walkers: 2 * cases.AXI_WALK_SETTINGS.walkers };
  walks.set(w.id, {
    schema: "phase10-axisymmetric-walk-v1",
    label: cases.AXI_LABEL,
    id: w.id,
    body: w.body,
    settings: table.registeredWalkSettings(),
    capacitanceCells: estimate,
    staircase: {
      filledCellCount: 0,
      cylinders: shapes.staircaseCylinders(shapes.nominalCells(w.body, shapes.bodyBoundingCells(w.body).r, shapes.bodyBoundingCells(w.body).z)),
      circumscribedRadiusCells: 0,
      enclosureRadiusCells: 0,
      launchRadiiCells: [0, 0],
    },
    inEnclosureCells: estimate,
    hitProbabilities: { inner: estimate, outer: estimate },
    run: { command: "placeholder", node: "", host: { platform: "", arch: "", cpuModel: "" }, startedAt: "", finishedAt: "", wallSeconds: 0 },
  });
}
const result = table.assembleAxiTable(rows, walks);
for (const vcase of ["V1", "V2", "V3"]) {
  const verdict = result.cases[vcase];
  console.log(
    `${vcase}: metOnTable ${verdict.metOnTable}; marked ${verdict.markedRows.map((r: any) => `${r.id} ${r.met ? "met" : "UNMET"} (${r.error === null ? "-" : (100 * r.error).toFixed(4) + "%"})`).join(", ")}; ` +
      `failing checks [${verdict.rowsFailingChecks.join(", ")}]; not scored [${verdict.rowsNotScored.join(", ")}]; controls ${JSON.stringify(verdict.controls)}; reference checks ${JSON.stringify(verdict.referenceChecks)}`,
  );
}
console.log(`probe agreement all within: ${result.agreement.allWithin}; outside: ${result.agreement.rows.filter((r: any) => !r.within).map((r: any) => r.id).join(", ")}`);
console.log(`F8: ${result.f8.outcome} (${result.f8.detail})`);
for (const mark of result.forecasts) console.log(`${mark.id}: ${mark.outcome} (${mark.detail})`);
console.log(`growthAt32: ${JSON.stringify(result.growthAt32)}`);
console.log(`firstOrderCoefficients: ${JSON.stringify(result.firstOrderCoefficients)}`);
console.log(`splitSeries: ${JSON.stringify(result.splitSeries)}`);

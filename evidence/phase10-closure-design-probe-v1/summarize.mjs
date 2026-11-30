// Collect the design probe's outputs into summary.json and print the tables the results page
// and proposed decision 0064 quote. Every number printed here is read from the files beside
// this script or from the registered known-answer table; nothing is typed in.
// Usage: node evidence/phase10-closure-design-probe-v1/summarize.mjs <repoRoot>
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const [root] = process.argv.slice(2);
if (!root) throw new Error("usage: node summarize.mjs <repoRoot>");
const here = dirname(fileURLToPath(import.meta.url));
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const table = read(join(root, "evidence/phase10-known-answer-v1/table.json"));
const registered = new Map(table.rows.map((row) => [row.id, row]));
const planar = read(join(here, "planar.json"));
const moving = read(join(here, "moving-facet.json"));
const areaCount = read(join(here, "area-count.json"));
const staticFiles = readdirSync(join(here, "static")).filter((name) => name.endsWith(".probe.json")).sort();
const growthFiles = readdirSync(join(here, "growth")).filter((name) => name.endsWith(".json")).sort();

const pct = (value, digits = 2) => `${value >= 0 ? "+" : ""}${(100 * value).toFixed(digits)}%`;
const fixed = (value, digits) => value.toFixed(digits);

// --- static bodies ---------------------------------------------------------------------------
const rows = [];
const concave = [];
let controlTransportWorst = 0;
let controlGrowthWorst = 0;
let unconverged = 0;
for (const file of staticFiles) {
  const entries = read(join(here, "static", file));
  const byClosure = Object.fromEntries(entries.map((entry) => [entry.closure, entry]));
  for (const entry of entries) if (!entry.converged) unconverged++;
  const id = entries[0].id;
  if (entries[0].registeredRow) {
    const oracle = registered.get(id);
    if (!oracle) throw new Error(`row ${id} is not in the registered table`);
    const control = byClosure["aggregate-v6"];
    controlTransportWorst = Math.max(controlTransportWorst, Math.abs(control.controlVersusOracle.transport));
    controlGrowthWorst = Math.max(controlGrowthWorst, Math.abs(control.controlVersusOracle.growth));
    const classes = {};
    for (const [name, group] of Object.entries(control.groups)) {
      if (name.startsWith("class") || name === "other classes") classes[name] = { cells: group.cells, growthOverTransport: group.growth / group.transport };
    }
    rows.push({
      id,
      marked: oracle.marked,
      alphaHKConstant: entries[0].alphaHKConstant,
      perfectAbsorber: oracle.referenceKind === "walk-in-cavity",
      oracleTransportError: oracle.transportError,
      oracleGrowthError: oracle.growthError,
      oracleGrowthOverTransport: oracle.growthOverTransport,
      // Present transport error minus the proposed rule's single total, in fractions.
      transportErrorMinusBalanceFacet: oracle.transportError - byClosure["balance-facet"].transportError,
      controlClassGrowthOverTransport: classes,
      probe: Object.fromEntries(
        entries.map((entry) => [
          entry.closure,
          { transportError: entry.transportError, growthError: entry.growthError, growthOverTransport: entry.growthOverTransport, sweeps: entry.sweeps },
        ]),
      ),
    });
  } else {
    concave.push({
      id,
      alphaHKConstant: entries[0].alphaHKConstant,
      pressurePa: entries[0].pressurePa,
      probe: Object.fromEntries(
        entries.map((entry) => [
          entry.closure,
          {
            transportCapacitanceCells: entry.transportCapacitanceCells,
            growthCapacitanceCells: entry.growthCapacitanceCells,
            growthOverTransport: entry.growthOverTransport,
            opening: entry.groups["inside the opening"] ?? null,
            outer: entry.groups["outer surface"] ?? null,
            prismClass: entry.groups["class [20] prism"] ?? null,
            noUsableOpposingCell: entry.groups["no usable opposing cell"] ?? null,
            negativeExchangeCells: entry.groups.all.negativeExchangeCells,
          },
        ]),
      ),
    });
  }
}
const seen = new Set(rows.map((row) => row.id));
const notLookedAt = table.rows.filter((row) => !seen.has(row.id)).map((row) => ({
  id: row.id,
  marked: row.marked,
  alphaHKConstant: row.alphaHKConstant,
  referenceKind: row.referenceKind,
  oracleTransportError: row.transportError,
  oracleGrowthError: row.growthError,
}));

// --- growing balls ---------------------------------------------------------------------------
// The field never sees the fill fraction, so a run's rate against the sphere law at the same
// volume factors, step by step, into its rate against the law at the attached volume (which is
// constant through a fill cycle) times the law at attached volume over the law at full volume
// (which every rule shares to within its own fill history). Both factors are reported.
const growth = growthFiles.map((file) => {
  const { summary, steps } = read(join(here, "growth", file));
  let weight = 0;
  let staticFactor = 0;
  let volumeFactor = 0;
  for (let s = 0; s + 1 < steps.length; s++) {
    const dt = steps[s + 1].elapsed - steps[s].elapsed;
    weight += dt;
    staticFactor += dt * (steps[s].growthCapacitance / steps[s].lawAtAttached);
    volumeFactor += dt * (steps[s].lawAtAttached / steps[s].lawAtVolume);
  }
  return {
    ...summary,
    sitesGrown: summary.finalAttached - steps[0].attached,
    meanGrowthOverLawAtAttached: staticFactor / weight,
    meanLawAtAttachedOverLawAtVolume: volumeFactor / weight,
    firstStepGrowthVersusLawAtAttached: steps[0].growthCapacitance / steps[0].lawAtAttached - 1,
    // A time-weighted mean rate ratio is the reference time over the lattice time to the same size.
    timeToSizeOverReference: 1 / (1 + summary.meanGrowthVersusLawAtVolume),
  };
});

const summary = {
  label: "design probe, not the oracle",
  claimBoundary:
    "A standalone copy of the oracle's stencil with candidate surface closures, run before any decision or " +
    "solver change. Its control arm repeats registered oracle rows; nothing here is a result of the oracle " +
    "under a new closure, and nothing here is evidence about attachment kinetics, morphology or measurement.",
  controlVersusOracle: {
    registeredRowsCompared: rows.length,
    worstRelativeTransportDifference: controlTransportWorst,
    worstRelativeGrowthDifference: controlGrowthWorst,
  },
  unconvergedSolves: unconverged,
  registeredRowsLookedAt: rows,
  registeredRowsNotLookedAt: notLookedAt,
  concaveBodies: concave,
  growingBalls: growth,
  flatFacets: planar,
  movingFlatFacets: moving,
  areaCount,
};
writeFileSync(join(here, "summary.json"), `${JSON.stringify(summary, null, 1)}\n`);

// --- printed tables --------------------------------------------------------------------------
console.log(`control arm against the oracle's registered rows (${rows.length} rows): transport within ${controlTransportWorst.toExponential(1)}, growth within ${controlGrowthWorst.toExponential(1)}; unconverged solves: ${unconverged}`);
console.log("\nFLAT FACETS AT REST (credit over transport | facet speed over the continuum planar solution)");
for (const row of planar.rows) {
  console.log(`  ${row.facet.padEnd(6)} alphaHK ${String(row.alphaHKConstant).padEnd(5)} ${row.closure.padEnd(38)} G ${fixed(row.impliedRobinGeometry, 6)}  ${fixed(row.creditOverTransport, 6)} | ${fixed(row.speedOverContinuum, 6)}`);
}
console.log(`\nMOVING FLAT FACETS (lattice time over reference to advance ${moving.rowsGrown} rows; first row, last row)`);
for (const row of moving.rows) {
  console.log(`  ${row.facet.padEnd(6)} alphaHK ${String(row.alphaHKConstant).padEnd(5)} ${row.closure.padEnd(19)} ${fixed(row.latticeTimeOverReference, 6)}   ${fixed(row.firstRowRatio, 6)}  ${fixed(row.lastRowRatio, 6)}`);
}
console.log("\nAREA COUNT ON LATTICE BALLS (credited area over the sphere of the same volume: unit, facet, contact; [20] cells: adjacent, 120, 180)");
for (const row of areaCount.rows) {
  console.log(`  ball ${String(row.radiusCells).padStart(2)}: ${fixed(row.areaOverSphereUnit, 4)} ${fixed(row.areaOverSphereFacet, 4)} ${fixed(row.areaOverSphereContact, 4)}   ${row.prismAdjacentPairs}, ${row.prismPairs120}, ${row.prismPairs180}`);
}
console.log("\nREGISTERED ROWS LOOKED AT (oracle today: transport, growth | aggregate-facet: transport, growth | probe single total: unit, facet, contact, facet-face | present transport minus facet, points)");
for (const row of rows) {
  const p = row.probe;
  console.log(
    `  ${row.id.padEnd(18)}${row.marked ? "*" : " "} ${pct(row.oracleTransportError).padStart(8)} ${pct(row.oracleGrowthError).padStart(8)} | ` +
      `${pct(p["aggregate-facet"].transportError).padStart(8)} ${pct(p["aggregate-facet"].growthError).padStart(8)} | ` +
      `${pct(p["balance-unit"].transportError).padStart(8)} ${pct(p["balance-facet"].transportError, 3).padStart(9)} ${pct(p["balance-contact"].transportError).padStart(8)} ${pct(p["balance-facet-face"].transportError).padStart(8)} | ${fixed(100 * row.transportErrorMinusBalanceFacet, 3)}`,
  );
}
console.log("\nCONCAVE BODIES (capacitance in cells: transport, growth; inside the opening: transport, growth)");
for (const body of concave) {
  for (const name of ["aggregate-v6", "aggregate-facet", "balance-unit", "balance-facet", "balance-facet-face"]) {
    const p = body.probe[name];
    const dead = p.noUsableOpposingCell;
    console.log(
      `  ${body.id.padEnd(15)} ${name.padEnd(19)} ${fixed(p.transportCapacitanceCells, 4).padStart(8)} ${fixed(p.growthCapacitanceCells, 4).padStart(8)}  g/t ${fixed(p.growthOverTransport, 4)}  opening ${fixed(p.opening.transport, 4).padStart(7)} ${fixed(p.opening.growth, 4).padStart(7)}` +
        (name.startsWith("aggregate") && dead ? `  no-opposing cells ${dead.cells}: ${fixed(dead.transport, 4)} removed, ${fixed(dead.growth, 4)} credited` : "") +
        `  negative-exchange cells ${p.negativeExchangeCells}`,
    );
  }
}
console.log("\nGROWING BALLS (time-weighted means: credited rate against the sphere law at the same volume = [rate against the law at the attached volume] x [law at attached over law at full volume]; time to size over reference; boundary area over a compact ball: mean, end; sites grown, dropped)");
for (const run of growth) {
  console.log(
    `  alphaHK ${String(run.alphaHKConstant).padEnd(4)} ${run.closure.padEnd(19)} ${pct(run.meanGrowthVersusLawAtVolume, 1).padStart(7)} = ${fixed(run.meanGrowthOverLawAtAttached, 4)} x ${fixed(run.meanLawAtAttachedOverLawAtVolume, 4)}   time ${fixed(run.timeToSizeOverReference, 3)}   area ${fixed(run.meanBoundaryAreaOverSphere, 2)}, ${fixed(run.finalBoundaryAreaOverSphere, 2)}   ${run.sitesGrown}, ${fixed(run.droppedExcessSites, 0)}   (removed ${pct(run.meanTransportVersusLawAtVolume, 1)}; first step ${pct(run.firstStepGrowthVersusLawAtAttached)}; ${run.steps} steps, all converged: ${run.allConverged})`,
  );
}
console.log(`\nregistered rows not looked at: ${notLookedAt.length} (${notLookedAt.filter((row) => row.marked).map((row) => row.id).join(", ")} are marked)`);

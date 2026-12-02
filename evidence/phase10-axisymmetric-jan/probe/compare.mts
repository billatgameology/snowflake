// SCRATCH comparison for the January design probe (not evidence). Usage: node compare.mts
// Reads runs/<id>.json (this probe) and V4's committed evidence/phase10-axisymmetric-v4/table.json
// rows, and prints, per arm, the measures at 4 s and 8 s, the pairs (fine - coarse)/fine and the
// observed orders over 0.4, 0.2 and 0.1 um, the readings, and the costs; writes compare.json.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { meas } from "./janlib.mts";

const WT = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const TABLE = `${WT}/evidence/phase10-axisymmetric-v4/table.json`;
const table = JSON.parse(readFileSync(TABLE, "utf8"));
const runs = new URL("./runs/", import.meta.url);
const MEASURES = ["L", "R0", "D", "H0", "V", "Lm4", "R0m2", "H0m4"] as const;
const LABEL: Record<string, string> = { L: "L", R0: "R0", D: "D", H0: "H0", V: "V", Lm4: "L-4um", R0m2: "R0-2um", H0m4: "H0-4um" };
const um = 1e-6;

type Row = { id: string; source: string; h: number; states: Record<string, Record<string, number>>; extra: any };

function fromRun(id: string): Row | null {
  const path = new URL(`${id}.json`, runs);
  if (!existsSync(path)) return null;
  const r = JSON.parse(readFileSync(path, "utf8"));
  const states: Record<string, Record<string, number>> = {};
  for (const s of r.states) states[String(s.timeS)] = s.shape;
  return { id, source: `runs/${id}.json`, h: r.hUm, states, extra: r };
}

function fromTable(id: string): Row {
  const row = table.rows.find((x: any) => x.id === id);
  const states: Record<string, Record<string, number>> = {};
  for (const s of row.states) {
    const sh = s.shape;
    states[String(s.timeS)] = {
      L: sh.halfLengthM,
      R0: sh.equatorRadiusM,
      D: sh.hollowDepthM,
      H0: sh.axisHeightM,
      V: sh.volumeM3,
      Lm4: sh.halfLengthM - 4e-6,
      R0m2: sh.equatorRadiusM - 2e-6,
      H0m4: sh.axisHeightM - 4e-6,
      oneCellRimCells: sh.oneCellRimCells,
      oneCellPlateCells: sh.oneCellPlateCells,
    };
  }
  return { id, source: `table.json rows[${id}]`, h: row.cellSizeM / um, states, extra: row };
}

const fmt = (x: number, d = 5) => (x / um).toFixed(d);
const pct = (x: number | null) => (x === null || !Number.isFinite(x) ? "  n/a  " : `${(100 * x).toFixed(2)}%`);
const out: any = { table: TABLE, arms: {} };
const lines: string[] = [];
const say = (s: string) => lines.push(s);

function armBlock(name: string, rows: Array<Row | null>, kind: "probe" | "v4") {
  const present = rows.filter((r): r is Row => r !== null);
  const block: any = { rows: present.map((r) => r.id), measures: {}, pairs: {}, orders: {} };
  say(`\n=== ${name} (${kind === "probe" ? "this probe, runs/" : "V4 committed, table.json"}) ===`);
  for (const t of ["4", "8"]) {
    say(`  t ${t} s     ${present.map((r) => `${r.id.padEnd(14)}`).join(" ")}`);
    for (const m of MEASURES) {
      const vals = present.map((r) => r.states[t]?.[m]);
      say(`    ${LABEL[m]!.padEnd(7)} ${vals.map((v) => (v === undefined ? "-".padEnd(14) : (m === "V" ? (v / um ** 3).toFixed(4) : fmt(v)).padEnd(14))).join(" ")}`);
      block.measures[`${t}:${m}`] = vals;
    }
    const pairsHere: string[] = [];
    for (const m of MEASURES) {
      const p: Array<number | null> = [];
      for (let k = 1; k < present.length; k++) {
        const fine = present[k]!.states[t]?.[m];
        const coarse = present[k - 1]!.states[t]?.[m];
        p.push(fine === undefined || coarse === undefined ? null : meas.v4Pair(fine, coarse));
      }
      block.pairs[`${t}:${m}`] = p;
      let order: any = null;
      if (present.length >= 3) {
        const [a, b, c] = present.slice(0, 3).map((r) => r.states[t]?.[m]);
        if (a !== undefined && b !== undefined && c !== undefined) order = meas.v4ObservedOrder(a, b, c);
      }
      block.orders[`${t}:${m}`] = order;
      const ordText = order === null ? "" : order.order === null ? ` order n/a (${order.notComputed}; increments ${order.increments.map((x: number) => (x / um).toFixed(4)).join(", ")} um)` : ` order ${order.order.toFixed(3)}`;
      pairsHere.push(`    pairs ${LABEL[m]!.padEnd(7)} ${p.map(pct).join("  ")}${ordText}`);
    }
    say(`  pairs (fine - coarse)/fine, ${present.map((r) => r.id).join(" -> ")}, t ${t} s:`);
    for (const l of pairsHere) say(l);
  }
  out.arms[name] = block;
}

const probeArms: Array<[string, string[]]> = [
  ["all-top", ["at-0p4", "at-0p2", "at-0p1"]],
  ["slope R_w 0.4", ["sl-0p4", "sl-0p2", "sl-0p1"]],
  ["slope R_w 0.2 (sensitivity)", ["sl-rw0p2-0p2", "sl-rw0p2-0p1"]],
  ["slope R_w 0.8 (sensitivity)", ["sl-rw0p8-0p2", "sl-rw0p8-0p1"]],
  ["top-terrace through the probe engine (regression)", ["tt-0p4", "tt-0p2", "tt-0p1"]],
];
for (const [name, ids] of probeArms) armBlock(name, ids.map(fromRun), "probe");
for (const fam of ["v4t", "v4u", "v4k"]) armBlock(`${fam} (0.4, 0.2, 0.1 um)`, ["0p4", "0p2", "0p1"].map((t) => fromTable(`${fam}-${t}`)), "v4");
for (const fam of ["v4t", "v4u", "v4k"]) {
  const a = fromTable(`${fam}-0p1`);
  const b = fromTable(`${fam}-0p05`);
  const p = MEASURES.map((m) => `${LABEL[m]} ${pct(meas.v4Pair(b.states["8"]![m]!, a.states["8"]![m]!))}`);
  say(`  ${fam} 0.1 -> 0.05 um at 8 s (context only): ${p.join(", ")}`);
}

// Regression: the probe engine's top-terrace rows equal the committed v4t rows.
say(`\n=== regression: probe engine top-terrace = committed v4t (L, R0, D, H0, V at 4 s and 8 s) ===`);
for (const t of ["0p4", "0p2", "0p1"]) {
  const mine = fromRun(`tt-${t}`);
  if (mine === null) continue;
  const ref = fromTable(`v4t-${t}`);
  let differ = 0;
  for (const s of ["4", "8"]) for (const m of ["L", "R0", "D", "H0", "V"]) if (!Object.is(mine.states[s]![m], ref.states[s]![m])) differ++;
  say(`  tt-${t} vs v4t-${t}: ${differ === 0 ? "bit for bit (10 of 10 values)" : `${differ} of 10 values differ`}; solves ${mine.extra.solves} vs ${ref.extra.solves.count}`);
}

// Readings and costs per probe row.
say(`\n=== readings and costs, per probe row ===`);
const costRows: any[] = [];
for (const [, ids] of probeArms) {
  for (const id of ids) {
    const r = fromRun(id);
    if (r === null) continue;
    const e = r.extra;
    const st = (t: number) => e.states.find((s: any) => s.timeS === t);
    const s4 = st(4);
    const s8 = st(8);
    const gh = (s: any) => (s.solveRecord?.gHist ? `basal [${s.solveRecord.gHist.basal.join(",")}] prism [${s.solveRecord.gHist.prism.join(",")}]` : "");
    say(`- ${id} (${e.rule}, h ${e.hUm} um${e.rule === "slope" ? `, R_w ${e.rwUm} um, K ${e.windowCells}` : ""}): status ${e.status}${e.failure ? " " + e.failure : ""}`);
    say(`    D > 0: 4 s ${s4.shape.D > 0} (${fmt(s4.shape.D, 4)} um), 8 s ${s8.shape.D > 0} (${fmt(s8.shape.D, 4)} um)`);
    say(`    stepped cells (V4's registered classifier, non-top runs): 4 s ${s4.solveRecord.steppedCells} in ${s4.solveRecord.steppedRuns} runs, 8 s ${s8.solveRecord.steppedCells} in ${s8.solveRecord.steppedRuns} runs; 4-8 s mean ${e.windows.late.means.steppedCells.toFixed(2)}, max over all solves ${e.maxSteppedCellsAllSolves}`);
    say(`    boundary cells 4 s ${s4.solveRecord.boundary} (facing ${s4.solveRecord.facing}, kink/concave ${s4.solveRecord.kinkConcave}), 8 s ${s8.solveRecord.boundary} (facing ${s8.solveRecord.facing}, kink/concave ${s8.solveRecord.kinkConcave})`);
    if (e.rule === "slope") {
      say(`    facet-law cells (g < 0.1): 4 s ${s4.solveRecord.facetLawCells} of ${s4.solveRecord.facing}, 8 s ${s8.solveRecord.facetLawCells} of ${s8.solveRecord.facing}; 4-8 s mean ${e.windows.late.means.facetLawCells.toFixed(3)} of ${e.windows.late.means.facing.toFixed(2)} (min ${e.windows.late.facetLawCellsMin}, max ${e.windows.late.facetLawCellsMax}); whole run mean ${e.windows.all.means.facetLawCells.toFixed(3)}`);
      say(`    g bins [0,.01) [.01,.1) [.1,.5) [.5,.9) [.9,.99) [.99,1]: 4 s ${gh(s4)}; 8 s ${gh(s8)}`);
      say(`    g bins, 4-8 s time-weighted mean cells: basal [${e.windows.late.gHistMean.basal.map((x: number) => x.toFixed(2)).join(", ")}] prism [${e.windows.late.gHistMean.prism.map((x: number) => x.toFixed(2)).join(", ")}]`);
      say(`    rim top's mean g: 4 s ${s4.solveRecord.rimG === null ? "none" : s4.solveRecord.rimG.toFixed(4)}, 8 s ${s8.solveRecord.rimG === null ? "none" : s8.solveRecord.rimG.toFixed(4)}`);
    } else {
      say(`    facet-law cells (the rule's own law): 4 s ${s4.solveRecord.facetLawCells}, 8 s ${s8.solveRecord.facetLawCells}`);
    }
    const rw = e.rimTop.window4to8;
    say(`    rim top (V4 definition, registered classification), 4-8 s: width ${rw.widthMean === null ? "none" : rw.widthMean.toFixed(4)} cells = ${e.rimTop.widthMeanUm4to8 === null ? "none" : e.rimTop.widthMeanUm4to8.toFixed(4)} um; outer cell s mean ${rw.surfaceMean === null ? "-" : (100 * rw.surfaceMean).toFixed(4)}% (min ${rw.surfaceMin === null ? "-" : (100 * rw.surfaceMin).toFixed(4)}, max ${rw.surfaceMax === null ? "-" : (100 * rw.surfaceMax).toFixed(4)}); time without a rim top ${rw.withoutRimTopS.toFixed(4)} s`);
    say(`    one-cell rims/plates: 4 s ${s4.shape.oneCellRimCells}/${s4.shape.oneCellPlateCells}, 8 s ${s8.shape.oneCellRimCells}/${s8.shape.oneCellPlateCells}`);
    say(`    law switches: V4-registered ${JSON.stringify(e.switches.v4)}; own class law ${JSON.stringify(e.switches.own)}${e.switches.g ? `; g across 0.1 ${JSON.stringify(e.switches.g)}` : ""}`);
    say(`    solver: solves ${e.solves}, completions ${e.completions}, Newton max ${e.solver.maxNewton} (total ${e.solver.newtonTotal}), inner ${e.solver.innerTotal}, restarts ${e.solver.restartsTotal}; worst outer measure ${e.solver.maxOuter.toExponential(3)} (limit 1e-11), worst balance ${e.solver.maxBalance.toExponential(3)} (limit 1e-9); ledger ${e.ledger.imbalanceOverStart.toExponential(2)}; held at one ${s4.heldAtOne}/${s8.heldAtOne}`);
    say(`    core margin at 8 s: r ${fmt(s8.margin.marginRM, 2)} um, z ${fmt(s8.margin.marginZM, 2)} um`);
    say(`    cost: wall ${e.wallS.toFixed(2)} s, solve time ${(e.solveMsTotal / 1000).toFixed(2)} s, ${e.meanSolveMs.toFixed(1)} ms per solve; peak RSS ${e.peakResidentKiB} KiB`);
    costRows.push({ id, rule: e.rule, h: e.hUm, rw: e.rwUm, wallS: e.wallS, solves: e.solves, msPerSolve: e.meanSolveMs, rss: e.peakResidentKiB });
  }
}
out.costs = costRows;

// V4 committed readings for the same grids.
say(`\n=== V4 committed readings at the same grids (table.json) ===`);
for (const fam of ["v4t", "v4u", "v4k"]) {
  for (const t of ["0p4", "0p2", "0p1", "0p05"]) {
    const row = table.rows.find((x: any) => x.id === `${fam}-${t}`);
    const rim = table.readings.rimTop.find((x: any) => x.id === row.id)?.window;
    const sw = table.readings.lawSwitches.find((x: any) => x.id === row.id)?.switches;
    const oc = table.readings.oneCell.find((x: any) => x.id === row.id)?.states;
    say(`- ${row.id}: D 4 s ${fmt(row.states[0].shape.hollowDepthM, 4)}, 8 s ${fmt(row.states[1].shape.hollowDepthM, 4)} um; rim width ${rim?.widthMean?.toFixed(4)} cells = ${(rim?.widthMean * row.cellSizeM / um).toFixed(4)} um; switches ${JSON.stringify(sw)}; one-cell ${JSON.stringify(oc?.map((s: any) => [s.rims, s.plates]))}; solves ${row.solves.count}, Newton max ${row.solves.newtonStepsLargest}, worst outer ${row.solves.largestOuterMeasure.toExponential(3)}, balance ${row.solves.largestBalance.toExponential(3)}; wall ${row.wallSeconds.toFixed(2)} s, ${((1000 * row.wallSeconds) / row.solves.count).toFixed(1)} ms per solve (wall/solves), peak RSS ${row.peakResidentKiB} KiB`);
  }
}

// Cost projection to 0.05 um.
say(`\n=== cost projection to 0.05 um (not run; held out) ===`);
const v4 = (id: string) => table.rows.find((x: any) => x.id === id);
const v4ratio = (fam: string) => {
  const w = ["0p4", "0p2", "0p1", "0p05"].map((t) => v4(`${fam}-${t}`).wallSeconds as number);
  const s = ["0p4", "0p2", "0p1", "0p05"].map((t) => v4(`${fam}-${t}`).solves.count as number);
  return { wall: w, solves: s, ratios: [w[1]! / w[0]!, w[2]! / w[1]!, w[3]! / w[2]!], solveRatios: [s[1]! / s[0]!, s[2]! / s[1]!, s[3]! / s[2]!] };
};
const v4t = v4ratio("v4t");
const v4u = v4ratio("v4u");
say(`  V4 measured wall-time ratios per halving: v4t ${v4t.ratios.map((x) => x.toFixed(2)).join(", ")}; v4u ${v4u.ratios.map((x) => x.toFixed(2)).join(", ")}; solve-count ratios v4t ${v4t.solveRatios.map((x) => x.toFixed(2)).join(", ")}, v4u ${v4u.solveRatios.map((x) => x.toFixed(2)).join(", ")}`);
const proj: any[] = [];
for (const [arm, ids] of [
  ["all-top", ["at-0p4", "at-0p2", "at-0p1"]],
  ["slope R_w 0.4", ["sl-0p4", "sl-0p2", "sl-0p1"]],
  ["slope R_w 0.2", [null, "sl-rw0p2-0p2", "sl-rw0p2-0p1"]],
  ["slope R_w 0.8", [null, "sl-rw0p8-0p2", "sl-rw0p8-0p1"]],
  ["top-terrace (probe engine, this load)", ["tt-0p4", "tt-0p2", "tt-0p1"]],
] as Array<[string, Array<string | null>]>) {
  const rr = ids.map((id) => (id === null ? null : fromRun(id)));
  if (rr[2] === null || rr[1] === null) continue;
  const w = rr.map((r) => (r === null ? null : (r.extra.wallS as number)));
  const s = rr.map((r) => (r === null ? null : (r.extra.solves as number)));
  const ms = rr.map((r) => (r === null ? null : (r.extra.meanSolveMs as number)));
  const r2 = w[2]! / w[1]!;
  const r1 = w[0] === null ? null : w[1]! / w[0]!;
  const lastRatioProj = w[2]! * r2;
  const growRatio = r1 === null ? null : r2 * (r2 / r1);
  const growProj = growRatio === null ? null : w[2]! * growRatio;
  const v4tProj = w[2]! * v4t.ratios[2]!;
  // Solve-count x ms-per-solve route: solves grow as the last solve ratio, ms per solve as V4's 0.1 -> 0.05 ms ratio for v4t.
  const v4tMs = ["0p1", "0p05"].map((t) => (1000 * v4(`v4t-${t}`).wallSeconds) / v4(`v4t-${t}`).solves.count);
  const msRatio = v4tMs[1]! / v4tMs[0]!;
  const solveRatio = s[2]! / s[1]!;
  const routeProj = (s[2]! * solveRatio * ms[2]! * msRatio) / 1000;
  proj.push({ arm, wall: w, solves: s, msPerSolve: ms, ratios: [r1, r2], lastRatioProj, growRatio, growProj, v4tProj, routeProj, msRatio, solveRatio });
  say(
    `  ${arm}: wall ${w.map((x) => (x === null ? "-" : x.toFixed(2))).join(", ")} s; solves ${s.map((x) => (x === null ? "-" : x)).join(", ")}; ms/solve ${ms.map((x) => (x === null ? "-" : x.toFixed(1))).join(", ")}; ` +
      `ratios ${r1 === null ? "-" : r1.toFixed(2)}, ${r2.toFixed(2)}. 0.05 um projections: last ratio ${(lastRatioProj / 60).toFixed(1)} min; ratio growing as measured ${growProj === null ? "-" : (growProj / 60).toFixed(1) + " min"}; V4 v4t's measured last ratio ${v4t.ratios[2]!.toFixed(2)} -> ${(v4tProj / 60).toFixed(1)} min; solves x ${solveRatio.toFixed(2)} times ms/solve x ${msRatio.toFixed(2)} (v4t's) -> ${(routeProj / 60).toFixed(1)} min`,
  );
}
out.projection = { v4t, v4u, arms: proj };
writeFileSync(new URL("./compare.json", import.meta.url), JSON.stringify(out, null, 1));
console.log(lines.join("\n"));

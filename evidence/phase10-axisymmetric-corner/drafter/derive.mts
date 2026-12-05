// SCRATCH drafter arithmetic (not evidence, not registered) for the WP4 follow-up protocol draft on corner
// cells. Usage, from the task worktree: node <this file> > derive.log 2> derive.err
// Reads the corner probe's row records and analysis.json, January's committed table.json, row records and
// logs, and January's bulk events files in out/ only after checking each file's sha256 against the digest its
// committed row record names. Writes nothing but standard output. Every pair, increment and nearness uses the
// harness's own functions (verification/axisymmetric/measures.ts); corner cells are counted with solver-axi's
// own terraceCellClasses on the occupancy rebuilt from each events file, as the probe's analyze.mts does.
// Numerics and development evidence only; no physical or validation claim.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const WT_PATH = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const WT = `file:///${WT_PATH}`;
const P = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/corner/probe";
const JAN = `${WT_PATH}/evidence/phase10-axisymmetric-jan`;
const axi: any = await import(`${WT}/solver-axi/src/index.ts`);
const meas: any = await import(`${WT}/verification/axisymmetric/measures.ts`);

const UM = 1e-6;
const pct = (x: number): string => `${(100 * x).toFixed(2)}%`;
const um = (x: number, d = 4): string => `${(x / UM).toFixed(d)} um`;
const say = (s = ""): void => {
  process.stdout.write(`${s}\n`);
};
const sha = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");
const readJson = (path: string): any => JSON.parse(readFileSync(path, "utf8"));

const table = readJson(`${JAN}/table.json`);
const analysis = readJson(`${P}/analysis.json`);
const TAGS = ["0p4", "0p2", "0p1"] as const;
const cb: Record<string, any> = {};
for (const tag of TAGS) cb[tag] = readJson(`${P}/corner-basal/jat-${tag}.row.json`);
const valueAt = (row: any, timeS: number, measure: string): number => meas.janMeasureValue(row.states.find((s: any) => s.timeS === timeS).shape, measure);
const tablePair = (ladder: string, timeS: number, measure: string, coarse: string, fine: string): any => {
  const p = table.pairs.find((x: any) => x.ladder === ladder && x.timeS === timeS && x.measure === measure && x.coarse === coarse && x.fine === fine);
  if (p === undefined) throw new Error(`table.json has no pair ${ladder} ${timeS} ${measure} ${coarse}->${fine}`);
  return p;
};

say("DRAFTER ARITHMETIC, WP4 follow-up protocol draft on corner cells (scratch; numerics and development evidence only;");
say("no physical or validation claim). P = the corner probe's folder; J = evidence/phase10-axisymmetric-jan/.");

// ---------------------------------------------------------------------------------------------
say();
say("[1] corner-basal (probe/corner-basal/jat-<h>.row.json), recomputed with measures.ts, against probe/analysis.json's ladders");
let ladderAgree = 0;
let ladderChecked = 0;
for (const timeS of [4, 8]) {
  for (const m of ["L", "R0", "D", "H0", "V", "L-4um", "R0-2um", "H0-4um"]) {
    const v = TAGS.map((tag) => valueAt(cb[tag], timeS, m));
    const fromAnalysis = analysis.ladders.cb[String(timeS)][m]?.values as number[] | undefined;
    if (fromAnalysis !== undefined) {
      ladderChecked++;
      if (v.every((x, k) => Object.is(x, fromAnalysis[k]))) ladderAgree++;
    }
    if (timeS === 8 && ["L", "R0", "D", "L-4um", "H0-4um"].includes(m)) {
      say(`  8 s ${m.padEnd(7)} ${v.map((x) => um(x, 5)).join(", ")}; increments ${um(v[1]! - v[0]!)}, ${um(v[2]! - v[1]!)}; pairs ${pct(meas.v4Pair(v[1], v[0]))}, ${pct(meas.v4Pair(v[2], v[1]))}`);
    }
  }
}
say(`  ladders equal to analysis.json bit for bit: ${ladderAgree} of ${ladderChecked}`);
for (const tag of TAGS) {
  const r = cb[tag];
  say(`  ${tag}: solves ${r.growth.events}, completions ${r.growth.completions}, Newton ${r.growth.newtonSteps.total} (largest ${r.growth.newtonSteps.largestPerSolve}), inner ${r.growth.innerIterations}, restarts ${r.growth.restarts}, ` +
    `largest outer ${r.growth.largest.outerMeasure.toExponential(3)}, balance ${r.growth.largest.balance.toExponential(3)}; field ${r.field.sha256} (${r.field.bytes} bytes)`);
}

// ---------------------------------------------------------------------------------------------
say();
say("[2] Isolation baselines: January's 0.1 -> 0.05 um pairs at 8 s (J/table.json, pairs), jat (first) and v4u (second), janNearness midpoints");
const ISO = ["D", "L-4um", "H0-4um"] as const;
const iso: Record<string, { jat: number; v4u: number; mid: number }> = {};
for (const m of ISO) {
  const jat = tablePair("all-top", 8, m, "jat-0p1", "jat-0p05").pair as number;
  const v4u = tablePair("uniform-facet (v4u)", 8, m, "v4u-0p1", "v4u-0p05").pair as number;
  const mid = meas.janNearness(jat, jat, v4u).midpoint as number;
  iso[m] = { jat, v4u, mid };
  say(`  ${m.padEnd(7)} jat ${jat} (${pct(jat)}), v4u ${v4u} (${pct(v4u)}), midpoint ${mid} (${pct(mid)})`);
}
say(`  (January's own isolation, J/table.json "isolation", had v4t first: these jat pairs equal its candidate pairs: ${table.isolation.calls.every((c: any) => Object.is(c.candidate, iso[c.measure]!.jat))}; ` +
  `these v4u pairs equal its second: ${table.isolation.calls.every((c: any) => Object.is(c.second, iso[c.measure]!.v4u))})`);

// ---------------------------------------------------------------------------------------------
say();
say("[3] corner-basal's 0.2 -> 0.1 um pairs at 8 s against all-top's and uniform-facet's 0.2 -> 0.1 um pairs (cross-check of A:174-176)");
for (const m of ISO) {
  const v = TAGS.map((tag) => valueAt(cb[tag], 8, m));
  const own = meas.v4Pair(v[2], v[1]);
  const jat = tablePair("all-top", 8, m, "jat-0p2", "jat-0p1").pair;
  const v4u = tablePair("uniform-facet (v4u)", 8, m, "v4u-0p2", "v4u-0p1").pair;
  const n = meas.janNearness(own, jat, v4u);
  say(`  ${m.padEnd(7)} ${pct(own)}; all-top ${pct(jat)} (${n.toFirstPoints.toFixed(2)} points), uniform-facet ${pct(v4u)} (${n.toSecondPoints.toFixed(2)} points): ${n.call === "first" ? "nearer all-top" : n.call === "second" ? "nearer uniform-facet" : "neither"}`);
}

// ---------------------------------------------------------------------------------------------
say();
say("[4] V4's test on fcb-0p05 at 8 s: the next increment x (0.1 -> 0.05 um) passes when |x| < 0.05 (v(0.1) + x)");
const last: Record<string, number> = {};
const prev: Record<string, number> = {};
const at0p1: Record<string, number> = {};
for (const m of ["L", "R0", "D", "L-4um", "H0-4um"]) {
  const v = TAGS.map((tag) => valueAt(cb[tag], 8, m));
  prev[m] = v[1]! - v[0]!;
  last[m] = v[2]! - v[1]!;
  at0p1[m] = v[2]!;
}
for (const m of ["L", "R0", "D"]) {
  const v = at0p1[m]!;
  const hi = (0.05 * v) / 0.95;
  const lo = (-0.05 * v) / 1.05;
  say(`  ${m.padEnd(3)} v(0.1) ${um(v, 5)}; passes for x in (${um(lo)}, ${um(hi)}); last increment ${um(last[m]!)}; a pass needs |x| under ${(hi / Math.abs(last[m]!)).toFixed(3)} (positive side) of the last`);
}

// ---------------------------------------------------------------------------------------------
say();
say("[5] Isolation crossing: the next increment x that puts each 0.1 -> 0.05 um pair at its midpoint, x = m v / (1 - m)");
for (const m of ISO) {
  const v = at0p1[m]!;
  const mid = iso[m]!.mid;
  const x = (mid * v) / (1 - mid);
  say(`  ${m.padEnd(7)} v(0.1) ${um(v, 5)}, midpoint ${pct(mid)}: x ${um(x)}, ${(x / last[m]!).toFixed(3)} times the last increment ${um(last[m]!)}; nearer all-top when x/last is above that`);
}

// ---------------------------------------------------------------------------------------------
say();
say("[6] Ratio of the last increment to the one before, at 8 s: January's arms at their finest pair (table.json), corner-basal at 0.2 -> 0.1 (probe)");
for (const [ladder, fam] of [["all-top", "jat"], ["slope", "jsl"], ["top-terrace (v4t)", "v4t"], ["uniform-facet (v4u)", "v4u"]] as const) {
  const parts: string[] = [];
  for (const m of ["D", "L", "H0-4um"]) {
    const a = tablePair(ladder, 8, m, `${fam}-0p2`, `${fam}-0p1`).increment;
    const b = tablePair(ladder, 8, m, `${fam}-0p1`, `${fam}-0p05`).increment;
    parts.push(`${m} ${(b / a).toFixed(3)}`);
  }
  say(`  ${fam}: ${parts.join(", ")}`);
}
for (const timeS of [8, 4]) {
  const parts: string[] = [];
  for (const m of ["D", "L", "H0-4um"]) {
    const v = TAGS.map((tag) => valueAt(cb[tag], timeS, m));
    parts.push(`${m} ${((v[2]! - v[1]!) / (v[1]! - v[0]!)).toFixed(3)}`);
  }
  say(`  corner-basal at ${timeS} s (0.2->0.1 over 0.4->0.2): ${parts.join(", ")}`);
}

// ---------------------------------------------------------------------------------------------
say();
say("[7] Forecast ranges for fcb-0p05's pairs at 8 s: the next increment each bound admits, as a multiple of the last; repeat and trend");
const RANGES: Record<string, [number, number]> = { D: [0.1, 0.3], "L-4um": [0.08, 0.24], "H0-4um": [-0.12, -0.03] };
for (const m of ISO) {
  const v = at0p1[m]!;
  const [a, b] = RANGES[m]!;
  const xa = (a * v) / (1 - a);
  const xb = (b * v) / (1 - b);
  const repeat = meas.v4Pair(v + last[m]!, v);
  const trendInc = last[m]! * (last[m]! / prev[m]!);
  const trend = meas.v4Pair(v + trendInc, v);
  say(`  ${m.padEnd(7)} range ${pct(a)} to ${pct(b)} admits x ${um(xa)} to ${um(xb)}, ${(xa / last[m]!).toFixed(3)} to ${(xb / last[m]!).toFixed(3)} times the last; repeat ${pct(repeat)}, trend ${pct(trend)}`);
}
for (const m of ["L", "R0"]) {
  const v = at0p1[m]!;
  const repeat = meas.v4Pair(v + last[m]!, v);
  const trend = meas.v4Pair(v + last[m]! * (last[m]! / prev[m]!), v);
  say(`  ${m.padEnd(7)} repeat ${pct(repeat)} (${um(v + last[m]!)}), trend ${pct(trend)} (${um(v + last[m]! * (last[m]! / prev[m]!))})`);
}

// ---------------------------------------------------------------------------------------------
say();
say("[8] Check 13 on fcb-0p05: 2 um inside the 10.4 um core in z is lost once the rim's partly filled cell ends above 8.40 um");
const coreZ = cb["0p1"].case.coreZM as number;
const margin = cb["0p1"].states.find((s: any) => s.name === "final").coreMargin;
say(`  core z ${um(coreZ, 2)}; fcb at 0.1 um, 8 s: L ${um(at0p1["L"]!, 5)}, margin r ${um(margin.marginRM, 2)}, z ${um(margin.marginZM, 2)} (row record)`);
const limitL = coreZ - 2 * UM;
say(`  L at the limit ${um(limitL, 2)}: L pair ${pct(meas.v4Pair(limitL, at0p1["L"]))}, L - 4 um pair ${pct(meas.v4Pair(limitL - 4 * UM, at0p1["L-4um"]))}, ${((limitL - at0p1["L"]!) / last["L"]!).toFixed(2)} times the last L increment`);
for (const [name, Lval] of [["repeat", at0p1["L"]! + last["L"]!], ["trend", at0p1["L"]! + last["L"]! * (last["L"]! / prev["L"]!)]] as const) {
  const h = 0.05 * UM;
  const top = Math.ceil(Lval / h - 1e-9) * h;
  say(`  ${name}: L ${um(Lval)}, z margin about ${um(coreZ - top, 2)}`);
}

// ---------------------------------------------------------------------------------------------
say();
say("[9] Corner cells per solve (kink, concave), time-weighted 4 to 8 s, at 4 s and 8 s, largest, solves 4-8 s with any");
for (const [key, label] of [["cb", "corner-basal (probe)"], ["at", "all-top (probe identity rows)"]] as const) {
  for (const tag of TAGS) {
    const c = analysis.rows[key][tag].cornerCells;
    say(`  ${label} ${tag}: kink ${c.kink.meanOver4to8.toFixed(3)}, concave ${c.concave.meanOver4to8.toFixed(3)}; at 4 s ${c.kink.at4s}+${c.concave.at4s}, at 8 s ${c.kink.at8s}+${c.concave.at8s}; largest ${c.corner.largest}; ` +
      `solves ${c.solves}, 4-8 s ${c.solvesInWindowWithCorner} of ${c.solvesInWindow} with any; share of boundary cells ${pct(c.cornerShareOfBoundary4to8)}; concave summed over all solves ${c.concave.sum}`);
  }
}
const replayed: Record<string, number> = {};
const replayedSolves: Record<string, { solves: number; concave: number }> = {};
function replay(label: string, rowPath: string, eventsPath: string): void {
  const row = readJson(rowPath);
  const bytes = readFileSync(eventsPath);
  const digest = sha(bytes);
  if (digest !== row.events.sha256) throw new Error(`${eventsPath}: sha256 ${digest} is not the row record's ${row.events.sha256}`);
  const events = JSON.parse(bytes.toString("utf8"));
  const nr = row.grid.nr as number;
  const nz = row.grid.nz as number;
  const occupancy = new Uint8Array(nr * nz);
  for (const [i, j] of row.startFilledCells) occupancy[i + nr * j] = 1;
  const times: number[] = [];
  const kink: number[] = [];
  const concave: number[] = [];
  const boundary: number[] = [];
  for (const event of events.events) {
    const cls = axi.terraceCellClasses({ nr, nz }, occupancy);
    let k = 0;
    let c = 0;
    let b = 0;
    for (let p = 0; p < cls.length; p++) {
      const x = cls[p];
      if (x === axi.TERRACE_NONE) continue;
      b++;
      if (x === axi.TERRACE_KINK) k++;
      else if (x === axi.TERRACE_CONCAVE) c++;
    }
    times.push(event.timeS);
    kink.push(k);
    concave.push(c);
    boundary.push(b);
    for (const [i, j] of event.completed) occupancy[i + nr * j] = 1;
  }
  const ro = row.states.find((s: any) => s.name === "readout").eventIndex as number;
  const fi = row.states.find((s: any) => s.name === "final").eventIndex as number;
  let inWindow = 0;
  let withAny = 0;
  for (let k = 0; k < times.length; k++) {
    const next = k + 1 < times.length ? times[k + 1]! : 8;
    if (!(Math.min(next, 8) > Math.max(times[k]!, 4))) continue;
    inWindow++;
    if (kink[k]! + concave[k]! > 0) withAny++;
  }
  const corner = kink.map((k, i) => k + concave[i]!);
  const share = meas.janWindowMean(times, corner, 8, 4, 8).mean / meas.janWindowMean(times, boundary, 8, 4, 8).mean;
  replayed[row.id] = meas.janWindowMean(times, kink, 8, 4, 8).mean;
  replayedSolves[row.id] = { solves: times.length, concave: concave.reduce((s, v) => s + v, 0) };
  say(`  ${label}: events sha256 ${digest.slice(0, 12)}... equals the committed row record's; solves ${times.length}; kink ${meas.janWindowMean(times, kink, 8, 4, 8).mean.toFixed(3)}, ` +
    `concave ${meas.janWindowMean(times, concave, 8, 4, 8).mean.toFixed(3)}; at 4 s ${kink[ro]}+${concave[ro]}, at 8 s ${kink[fi]}+${concave[fi]}; largest ${Math.max(...corner)}; ` +
    `4-8 s ${withAny} of ${inWindow} with any; share of boundary cells ${pct(share)}; concave summed over all solves ${concave.reduce((s, v) => s + v, 0)}`);
}
replay("replay jat-0p1 (probe load-ref, = committed; check against A:68)", `${P}/load-ref/jat/jat-0p1.row.json`, `${P}/load-ref/jat/jat-0p1.events.json`);
replay("replay jat-0p05 (out/phase10-axisymmetric-jan/rows/a)", `${JAN}/rows/jat-0p05.row.json`, `${WT_PATH}/out/phase10-axisymmetric-jan/rows/a/jat-0p05.events.json`);
replay("replay v4u-0p05 (out/phase10-axisymmetric-jan/controls/d)", `${JAN}/rows/v4u-0p05.row.json`, `${WT_PATH}/out/phase10-axisymmetric-jan/controls/d/v4u-0p05.events.json`);
const k1 = analysis.rows.cb["0p1"].cornerCells.kink.meanOver4to8 as number;
say(`  forecast band 15 to 40 kink cells admits ${(15 / k1).toFixed(3)} to ${(40 / k1).toFixed(3)} times corner-basal's 0.1 um mean ${k1.toFixed(3)}; ` +
  `corner-basal's ratios ${(analysis.rows.cb["0p2"].cornerCells.kink.meanOver4to8 / analysis.rows.cb["0p4"].cornerCells.kink.meanOver4to8).toFixed(3)}, ${(k1 / analysis.rows.cb["0p2"].cornerCells.kink.meanOver4to8).toFixed(3)}; ` +
  `all-top's 0.1 -> 0.05 um ratio ${(replayed["jat-0p05"]! / replayed["jat-0p1"]!).toFixed(3)}`);
for (const key of ["cb", "at"] as const) {
  const parts: string[] = [];
  for (const tag of TAGS) {
    const pub = analysis.rows[key][tag].published;
    parts.push(`${tag} ${pub.readout.cornerFEqualsOne} of ${pub.readout.cells} and ${pub.final.cornerFEqualsOne} of ${pub.final.cells}`);
  }
  say(`  ${key === "cb" ? "corner-basal" : "all-top"}: kink or concave cells with F = 1 at the 4 s and 8 s states (analysis.json, published): ${parts.join("; ")}`);
}

// ---------------------------------------------------------------------------------------------
say();
say("[10] Negative control on fcb-0p2: corner cells restored to one grow all-top's crystal; its corner cells at the published states (analysis.json, all-top 0p2)");
for (const tag of ["0p4", "0p2"] as const) {
  const pub = analysis.rows.at[tag].published;
  say(`  all-top ${tag}: 4 s ${pub.readout.cells} corner cells (${pub.readout.kink} kink, ${pub.readout.concave} concave), 8 s ${pub.final.cells} (${pub.final.kink}, ${pub.final.concave})`);
}

// ---------------------------------------------------------------------------------------------
say();
say("[11] Costs (this host, not transferable)");
const cbWall = TAGS.map((tag) => cb[tag].run.wallSeconds as number);
const cbSolves = TAGS.map((tag) => cb[tag].growth.events as number);
say(`  probe fcb rows: wall ${cbWall.map((w) => w.toFixed(2)).join(", ")} s; solves ${cbSolves.join(", ")}; ms per solve at 0.1 um ${((1000 * cbWall[2]!) / cbSolves[2]!).toFixed(4)}; peak ${TAGS.map((tag) => cb[tag].run.peakResidentKiB).join(", ")} KiB`);
const routes = analysis.projection.arms.cb.routesSeconds as Record<string, number>;
const routeValues = Object.values(routes);
const projLo = Math.min(...routeValues);
const projHi = Math.max(...routeValues);
say(`  fcb-0p05 projection routes (analysis.json): ${routeValues.map((s) => (s / 60).toFixed(1)).join(", ")} min; range ${(projLo / 60).toFixed(2)} to ${(projHi / 60).toFixed(2)} min`);
let janSum = 0;
const jan0p05: string[] = [];
let longest = 0;
let longestId = "";
let peak = 0;
let peakId = "";
const byFamily: Record<string, number> = {};
for (const name of readdirSync(`${JAN}/rows`).sort()) {
  const row = readJson(join(`${JAN}/rows`, name));
  const w = row.run.wallSeconds as number;
  janSum += w;
  const family = String(row.id).slice(0, 3);
  byFamily[family] = (byFamily[family] ?? 0) + w;
  if ((row.run.peakResidentKiB as number) > peak) {
    peak = row.run.peakResidentKiB;
    peakId = row.id;
  }
  if (w > longest) {
    longest = w;
    longestId = row.id;
  }
  if (row.id.endsWith("0p05")) jan0p05.push(`${row.id} ${w.toFixed(1)} s (${(w / 60).toFixed(2)} min)`);
}
say(`  January's twenty committed rows (J/rows): ${janSum.toFixed(1)} s, ${(janSum / 3600).toFixed(3)} core-hours; longest ${longestId} ${longest.toFixed(1)} s (${(longest / 60).toFixed(2)} min)`);
say(`  January's 0.05 um rows: ${jan0p05.join("; ")}`);
say(`  by family (four rows each): ${Object.entries(byFamily).map(([f, s]) => `${f} ${s.toFixed(1)} s`).join(", ")}; largest peak ${peak} KiB (${peakId}); seven such processes ${((7 * peak) / 1048576).toFixed(2)} GiB`);
const regression = ["line2-v1v3.meta", "line3-v1b.meta"].map((f) => Number(/wall_s: (\S+)/.exec(readFileSync(`${JAN}/logs/${f}`, "utf8"))![1]));
say(`  January's check 11 regressions (J/logs/line2-v1v3.meta, line3-v1b.meta): ${regression.map((s) => s.toFixed(1)).join(" s and ")} s`);
const cbCoarse = cbWall.reduce((s, w) => s + w, 0);
const rowsLo = janSum + cbCoarse + projLo;
const rowsHi = janSum + cbCoarse + projHi;
const reg = regression[0]! + regression[1]!;
say(`  twenty-four rows at January's and the probe's loads: ${rowsLo.toFixed(0)} to ${rowsHi.toFixed(0)} s, ${(rowsLo / 3600).toFixed(3)} to ${(rowsHi / 3600).toFixed(3)} core-hours; ` +
  `with check 11's regressions ${((rowsLo + reg) / 3600).toFixed(3)} to ${((rowsHi + reg) / 3600).toFixed(3)}`);
say(`  four fcb rows: ${((cbCoarse + projLo) / 3600).toFixed(3)} to ${((cbCoarse + projHi) / 3600).toFixed(3)} core-hours`);
const ceiling = 4 * 3600;
say(`  4 core-hours over the projection's upper end: ${(ceiling / rowsHi).toFixed(3)}; every row slower by that factor still keeps the twenty-four under 4`);
const base = 34;
say(`  load-check base ${base} min (January's); stop above 60 min, a ratio above ${(60 / base).toFixed(4)}; base over the probe's largest projection ${(base / (projHi / 60)).toFixed(3)}, over January's longest 0.05 um row ${(base / (longest / 60)).toFixed(3)}`);
say(`  WP4's registered rows so far 6.80 core-hours (J/README.md, Commands and costs); with the follow-up about ${(6.8 + (rowsLo + reg) / 3600).toFixed(2)} to ${(6.8 + (rowsHi + reg) / 3600).toFixed(2)}`);

// ---------------------------------------------------------------------------------------------
say();
say("[12] The probe folder's files");
let bulkFiles = 0;
let bulkBytes = 0;
let otherFiles = 0;
let otherBytes = 0;
let rowFiles = 0;
const walk = (dir: string): void => {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) walk(path);
    else if (name.endsWith(".field.f64") || name.endsWith(".events.json")) {
      bulkFiles++;
      bulkBytes += st.size;
    } else {
      otherFiles++;
      otherBytes += st.size;
      if (name.endsWith(".row.json")) rowFiles++;
    }
  }
};
walk(P);
say(`  field and events files: ${bulkFiles}, ${bulkBytes} bytes; every other file: ${otherFiles} (${rowFiles} row records), ${otherBytes} bytes`);

// ---------------------------------------------------------------------------------------------
say();
say("[13] Solves read for concave cells: the hook's replays (probe/analysis.json, hookCheck) and this log's replays");
const hook = (label: string): any => analysis.hookCheck.find((h: any) => h.label === label);
const parts = [
  ["corner-basal, s2-cb", hook("s2-cb").replay.solves, hook("s2-cb").replay.concave],
  ["all-top, s2-id", hook("s2-id").replay.solves, hook("s2-id").replay.concave],
  ["jat-0p05", replayedSolves["jat-0p05"]!.solves, replayedSolves["jat-0p05"]!.concave],
  ["v4u-0p05", replayedSolves["v4u-0p05"]!.solves, replayedSolves["v4u-0p05"]!.concave],
] as const;
say(`  ${parts.map(([l, s, c]) => `${l} ${s} solves (${c} concave cells)`).join("; ")}; total ${parts.reduce((t, [, s]) => t + s, 0)} solves, ${parts.reduce((t, [, , c]) => t + c, 0)} concave cells`);
say(`  January's jat and jsl rows (D:80): ${(byFamily["jat"]! + byFamily["jsl"]!).toFixed(1)} s, ${((byFamily["jat"]! + byFamily["jsl"]!) / 3600).toFixed(3)} core-hours`);
say("END");

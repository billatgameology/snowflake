// SCRATCH analysis (not evidence, not registered) of the corner probe's rows. Usage: node analyze.mts
// Reads the harness's row records, events and field files in this folder (corner-basal, corner-prism,
// their replicates, load-ref/) and January's committed row records and table.json; writes analysis.json
// beside this file and prints the report (redirect it to logs/analysis.log). Every pair, increment and
// order uses the harness's own functions (measures.ts); corner cells are counted with solver-axi's own
// terraceCellClasses on the occupancy rebuilt from each events file. Numerics and development evidence
// only; no physical or validation claim.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const WT_PATH = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const WT = `file:///${WT_PATH}`;
const P = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/corner/probe";
const COMMITTED = `${WT_PATH}/evidence/phase10-axisymmetric-jan/rows`;
const TABLE = `${WT_PATH}/evidence/phase10-axisymmetric-jan/table.json`;
const axi: any = await import(`${WT}/solver-axi/src/index.ts`);
const meas: any = await import(`${WT}/verification/axisymmetric/measures.ts`);

const TAGS = ["0p4", "0p2", "0p1"] as const;
const H: Record<string, number> = { "0p4": 0.4, "0p2": 0.2, "0p1": 0.1 };
const MEASURES = ["L", "R0", "D", "V", "H0", "L-4um", "R0-2um", "H0-4um"] as const;
const UM = 1e-6;
const lines: string[] = [];
const say = (s = ""): void => {
  lines.push(s);
};
const out: any = { note: "SCRATCH corner probe analysis; numerics and development evidence only; no physical or validation claim" };

const sha = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");
function decode(bytes: Buffer, layout: ReadonlyArray<{ name: string; length: number }>): Map<string, Float64Array> {
  const arrays = new Map<string, Float64Array>();
  const expected = layout.reduce((sum, e) => sum + e.length, 0) * 8;
  if (expected !== bytes.length) throw new Error(`field file has ${bytes.length} bytes, layout wants ${expected}`);
  let offset = 0;
  for (const e of layout) {
    const data = new Float64Array(e.length);
    for (let k = 0; k < e.length; k++) {
      data[k] = bytes.readDoubleLE(offset);
      offset += 8;
    }
    arrays.set(e.name, data);
  }
  return arrays;
}

interface Loaded {
  readonly dir: string;
  readonly id: string;
  readonly row: any;
  readonly events: any | null;
  readonly field: Map<string, Float64Array> | null;
  readonly fieldSha: string | null;
  readonly eventsSha: string | null;
}
function load(dir: string, id: string, files: boolean): Loaded {
  const row = JSON.parse(readFileSync(join(dir, `${id}.row.json`), "utf8"));
  if (!files) return { dir, id, row, events: null, field: null, fieldSha: null, eventsSha: null };
  const eventsBytes = readFileSync(join(dir, row.events.file));
  const fieldBytes = readFileSync(join(dir, row.field.file));
  return { dir, id, row, events: JSON.parse(eventsBytes.toString("utf8")), field: decode(fieldBytes, row.field.layout), fieldSha: sha(fieldBytes), eventsSha: sha(eventsBytes) };
}

const state = (row: any, name: string): any => row.states.find((s: any) => s.name === name);
const value = (row: any, timeS: number, measure: string): number => meas.janMeasureValue(row.states.find((s: any) => s.timeS === timeS).shape, measure);

// ---------------------------------------------------------------------------------------------
// The rows.
const RULES: Array<{ key: string; label: string; dir: string; family: string; files: boolean; cornerLaw: number | null }> = [
  { key: "cb", label: "corner-basal", dir: `${P}/corner-basal`, family: "jat", files: true, cornerLaw: axi.TERRACE_LAW_BASAL },
  { key: "cp", label: "corner-prism", dir: `${P}/corner-prism`, family: "jat", files: true, cornerLaw: axi.TERRACE_LAW_PRISM },
  // all-top through the replacement with the switch off: bit for bit January's (identity.mts), with files here.
  { key: "at", label: "all-top (identity runs here = committed jat)", dir: "", family: "jat", files: true, cornerLaw: axi.TERRACE_LAW_ONE },
  { key: "uf", label: "uniform-facet (committed v4u)", dir: COMMITTED, family: "v4u", files: false, cornerLaw: null },
  { key: "tt", label: "top-terrace (committed v4t)", dir: COMMITTED, family: "v4t", files: false, cornerLaw: null },
];
// all-top's rows from stage 2's identity-switch process (load-ref/jat), run beside the corner rows under the
// same eight-process load; each is bit for bit the committed January row (logs/identity-check-loadref.log).
const allTopDir = (_tag: string): string => `${P}/load-ref/jat`;
const rows: Record<string, Record<string, Loaded>> = {};
for (const rule of RULES) {
  rows[rule.key] = {};
  for (const tag of TAGS) rows[rule.key]![tag] = load(rule.key === "at" ? allTopDir(tag) : rule.dir, `${rule.family}-${tag}`, rule.files);
}

// ---------------------------------------------------------------------------------------------
// Process concurrency from the stage-2 .meta files (start/end of each labeled process).
const metas: Array<{ label: string; start: number; end: number }> = [];
for (const name of readdirSync(`${P}/logs`)) {
  if (!name.startsWith("s2-") || !name.endsWith(".meta")) continue;
  const text = readFileSync(`${P}/logs/${name}`, "utf8");
  const start = Date.parse(/start: (\S+)/.exec(text)?.[1] ?? "");
  const end = Date.parse(/end: (\S+)/.exec(text)?.[1] ?? "");
  metas.push({ label: name.replace(/\.meta$/, ""), start, end });
}
function concurrency(fromIso: string, toIso: string): { mean: number; min: number; max: number } {
  const a = Date.parse(fromIso);
  const b = Date.parse(toIso);
  const cuts = new Set<number>([a, b]);
  for (const m of metas) {
    if (m.start > a && m.start < b) cuts.add(m.start);
    if (m.end > a && m.end < b) cuts.add(m.end);
  }
  const sorted = [...cuts].sort((x, y) => x - y);
  let integral = 0;
  let min = Infinity;
  let max = 0;
  for (let k = 0; k + 1 < sorted.length; k++) {
    const mid = 0.5 * (sorted[k]! + sorted[k + 1]!);
    const alive = metas.filter((m) => m.start <= mid && mid < m.end).length;
    integral += alive * (sorted[k + 1]! - sorted[k]!);
    min = Math.min(min, alive);
    max = Math.max(max, alive);
  }
  return { mean: integral / (b - a), min, max };
}

// ---------------------------------------------------------------------------------------------
// Corner cells per solve, from each events file: the occupancy rebuilt from the start cells and the
// recorded completions, classified by solver-axi's terraceCellClasses at each solve.
function cornerReplay(loaded: Loaded): any {
  const { row, events } = loaded;
  const nr = row.grid.nr as number;
  const nz = row.grid.nz as number;
  const occupancy = new Uint8Array(nr * nz);
  for (const [i, j] of row.startFilledCells) occupancy[i + nr * j] = 1;
  const times: number[] = [];
  const kink: number[] = [];
  const concave: number[] = [];
  const corner: number[] = [];
  const boundary: number[] = [];
  const facing: number[] = [];
  for (const event of events.events) {
    const cls = axi.terraceCellClasses({ nr, nz }, occupancy);
    let k = 0;
    let c = 0;
    let b = 0;
    let f = 0;
    for (let p = 0; p < cls.length; p++) {
      const x = cls[p];
      if (x === axi.TERRACE_NONE) continue;
      b++;
      if (x === axi.TERRACE_KINK) k++;
      else if (x === axi.TERRACE_CONCAVE) c++;
      else f++;
    }
    times.push(event.timeS);
    kink.push(k);
    concave.push(c);
    corner.push(k + c);
    boundary.push(b);
    facing.push(f);
    for (const [i, j] of event.completed) occupancy[i + nr * j] = 1;
  }
  const readoutIndex = state(row, "readout").eventIndex as number;
  const finalIndex = state(row, "final").eventIndex as number;
  const reading = (values: number[]): any => ({
    meanOver4to8: meas.janWindowMean(times, values, 8, 4, 8).mean,
    at4s: values[readoutIndex],
    at8s: values[finalIndex],
    largest: Math.max(...values),
    sum: values.reduce((s, v) => s + v, 0),
  });
  let solvesInWindow = 0;
  let solvesInWindowWithCorner = 0;
  for (let k = 0; k < times.length; k++) {
    const next = k + 1 < times.length ? times[k + 1]! : 8;
    if (!(Math.min(next, 8) > Math.max(times[k]!, 4))) continue;
    solvesInWindow++;
    if (corner[k]! > 0) solvesInWindowWithCorner++;
  }
  const cornerShare = meas.janWindowMean(times, corner, 8, 4, 8).mean / meas.janWindowMean(times, boundary, 8, 4, 8).mean;
  return {
    solves: times.length,
    kink: reading(kink),
    concave: reading(concave),
    corner: reading(corner),
    boundary: reading(boundary),
    facing: reading(facing),
    cornerShareOfBoundary4to8: cornerShare,
    solvesInWindow,
    solvesInWindowWithCorner,
  };
}

// The published states' laws, F and coefficients against the rule, from the field file.
function publishedStates(loaded: Loaded, cornerLaw: number): any {
  const { row, field } = loaded;
  if (field === null) return null;
  const grid = axi.makeAxiGrid({ cellSizeM: row.grid.cellSizeM, coreCellsR: row.grid.coreCellsR, coreCellsZ: row.grid.coreCellsZ, extentRM: row.grid.extentRM, extentZM: row.grid.extentZM });
  for (let k = 0; k < grid.re.length; k++) if (!Object.is(grid.re[k], row.grid.re[k])) throw new Error(`${loaded.id}: grid re differs at ${k}`);
  const physics = axi.axiPhysics(row.conditions);
  const sigmaInf = row.conditions.sigmaInfinity as number;
  const basal = axi.facetLaw({ kind: "uniform-facet", facet: "basal", set: "M1" }, row.conditions.tempC);
  const prism = axi.facetLaw({ kind: "uniform-facet", facet: "prism", set: "M1" }, row.conditions.tempC);
  const result: any = {};
  for (const name of ["readout", "final"]) {
    const filledF = field.get(`${name}.filled`)!;
    const filled = Uint8Array.from(filledF, (x) => (x === 1 ? 1 : 0));
    const cls = field.get(`${name}.class`)!;
    const law = field.get(`${name}.law`)!;
    const F = field.get(`${name}.areaFactor`)!;
    const u = field.get(`${name}.u`)!;
    const mine = axi.terraceCellClasses({ nr: grid.nr, nz: grid.nz }, filled);
    const windowF = axi.assembleCrystalGeometry(grid, filled, physics, row.outer, sigmaInf).base.areaFactor;
    const c: any = { cells: 0, kink: 0, concave: 0, classMismatch: 0, cornerLawMismatch: 0, facingLawMismatch: 0, facingFNotOne: 0, cornerFNotWindow: 0, cornerFEqualsOne: 0 };
    const cornerCoef: number[] = [];
    const cornerSurface: number[] = [];
    for (let p = 0; p < cls.length; p++) {
      if (cls[p] !== mine[p]) c.classMismatch++;
      const x = mine[p];
      if (x === axi.TERRACE_NONE) continue;
      const facingLaw = x === axi.TERRACE_BASAL_UP || x === axi.TERRACE_BASAL_DOWN ? axi.TERRACE_LAW_BASAL : x === axi.TERRACE_PRISM_OUT || x === axi.TERRACE_PRISM_IN ? axi.TERRACE_LAW_PRISM : null;
      if (facingLaw !== null) {
        if (law[p] !== facingLaw) c.facingLawMismatch++;
        if (F[p] !== 1) c.facingFNotOne++;
        continue;
      }
      c.cells++;
      if (x === axi.TERRACE_KINK) c.kink++;
      else c.concave++;
      if (law[p] !== cornerLaw) c.cornerLawMismatch++;
      if (!Object.is(F[p], windowF[p])) c.cornerFNotWindow++;
      if (F[p] === 1) c.cornerFEqualsOne++;
      const sigmaP = (u[p] as number) + sigmaInf;
      const lawObj = law[p] === axi.TERRACE_LAW_BASAL ? basal : law[p] === axi.TERRACE_LAW_PRISM ? prism : null;
      const closure = axi.cellClosure(lawObj, sigmaP, F[p], 0.5 * grid.cellSizeM, physics.kineticLengthM);
      cornerCoef.push(closure.coefficient);
      cornerSurface.push(closure.surface);
    }
    const stats = (xs: number[]): any => (xs.length === 0 ? null : { min: Math.min(...xs), mean: xs.reduce((s, v) => s + v, 0) / xs.length, max: Math.max(...xs) });
    result[name] = { ...c, cornerAlphaHK: stats(cornerCoef), cornerSurfaceValue: stats(cornerSurface) };
  }
  return result;
}

// ---------------------------------------------------------------------------------------------
// Per-row summaries.
const summaries: any = {};
for (const rule of RULES) {
  summaries[rule.key] = {};
  for (const tag of TAGS) {
    const loaded = rows[rule.key]![tag]!;
    const r = loaded.row;
    const g = r.growth;
    const s: any = {
      id: r.id,
      source: loaded.dir,
      status: g.status,
      failure: g.failure,
      shape: Object.fromEntries(
        ["readout", "final"].map((name) => {
          const st = state(r, name);
          return [
            name,
            {
              timeS: st.timeS,
              eventIndex: st.eventIndex,
              L: st.shape.halfLengthM,
              R0: st.shape.equatorRadiusM,
              D: st.shape.hollowDepthM,
              H0: st.shape.axisHeightM,
              V: st.shape.volumeM3,
              Rmax: st.shape.maxRadiusM,
              oneCellRimCells: st.shape.oneCellRimCells,
              oneCellPlateCells: st.shape.oneCellPlateCells,
              rimTop: st.rimTop,
              coreMargin: st.coreMargin,
              heldAtOne: st.heldAtOne,
              imbalanceOverStart: st.ledger.imbalanceOverStart,
            },
          ];
        }),
      ),
      solves: g.events,
      completions: g.completions,
      newtonSteps: g.newtonSteps,
      innerIterations: g.innerIterations,
      restarts: g.restarts,
      largest: g.largest,
      ledgerImbalanceOverStart: g.ledger.imbalanceOverStart,
      rimTopWindow: r.readings?.rimTop ?? null,
      startCheck:
        r.startCheck === null || r.startCheck === undefined || r.startCheck.fromConstantArm === null || r.startCheck.fromConstantArm === undefined
          ? null
          : {
              fromZeroConverged: r.startCheck.fromZero.converged,
              fromConstantArmConverged: r.startCheck.fromConstantArm.converged,
              uptakeRelativeDifference: Math.abs(r.startCheck.fromZero.uptakeHalf - r.startCheck.fromConstantArm.uptakeHalf) / Math.abs(r.startCheck.fromZero.uptakeHalf),
            },
      run: { wallSeconds: r.run.wallSeconds, growthSeconds: r.run.growthSeconds, peakResidentKiB: r.run.peakResidentKiB, startedAt: r.run.startedAt, finishedAt: r.run.finishedAt, commit: r.run.commit, clean: r.run.clean, command: r.run.command },
      msPerSolve: (1000 * r.run.wallSeconds) / g.events,
      fieldSha256: r.field.sha256,
      eventsSha256: r.events.sha256,
      filesOnDiskMatch: loaded.fieldSha === null ? null : loaded.fieldSha === r.field.sha256 && loaded.eventsSha === r.events.sha256,
    };
    if (loaded.events !== null) s.cornerCells = cornerReplay(loaded);
    if (loaded.field !== null && rule.cornerLaw !== null) s.published = publishedStates(loaded, rule.cornerLaw);
    if (loaded.dir.startsWith(P) && (rule.key === "cb" || rule.key === "cp")) s.concurrency = concurrency(r.run.startedAt, r.run.finishedAt);
    summaries[rule.key][tag] = s;
  }
}
out.rows = summaries;

// ---------------------------------------------------------------------------------------------
// Pairs, increments and orders (the harness's v4Pair, v4Increment, v4ObservedOrder).
const ladders: any = {};
for (const rule of RULES) {
  ladders[rule.key] = {};
  for (const timeS of [4, 8]) {
    ladders[rule.key][timeS] = {};
    for (const m of MEASURES) {
      const v = TAGS.map((tag) => value(rows[rule.key]![tag]!.row, timeS, m));
      const order = meas.v4ObservedOrder(v[0], v[1], v[2]);
      ladders[rule.key][timeS][m] = {
        values: v,
        pairs: [meas.v4Pair(v[1], v[0]), meas.v4Pair(v[2], v[1])],
        increments: [meas.v4Increment(v[1], v[0]), meas.v4Increment(v[2], v[1])],
        order: order.order,
        orderNotComputed: order.notComputed,
      };
    }
  }
}
out.ladders = ladders;

// Cross-check all-top's, uniform-facet's and top-terrace's pairs with January's table.json, bit for bit.
const table = JSON.parse(readFileSync(TABLE, "utf8"));
const tableLadder: Record<string, string> = { at: "all-top", uf: "uniform-facet (v4u)", tt: "top-terrace (v4t)" };
const tableCheck: string[] = [];
let tableDisagree = 0;
for (const key of ["at", "uf", "tt"]) {
  for (const timeS of [4, 8]) {
    for (const m of ["L", "R0", "D", "L-4um", "R0-2um", "H0-4um"]) {
      for (const [k, [coarse, fine]] of [["0p4", "0p2"], ["0p2", "0p1"]].entries()) {
        const fam = RULES.find((x) => x.key === key)!.family;
        const entry = table.pairs.find((e: any) => e.ladder === tableLadder[key] && e.timeS === timeS && e.measure === m && e.coarse === `${fam}-${coarse}` && e.fine === `${fam}-${fine}`);
        const mine = ladders[key][timeS][m].pairs[k];
        if (entry === undefined) tableCheck.push(`${key} ${timeS}s ${m} ${coarse}->${fine}: not in table.json`);
        else if (!Object.is(entry.pair, mine)) {
          tableDisagree++;
          tableCheck.push(`${key} ${timeS}s ${m} ${coarse}->${fine}: table ${entry.pair} vs ${mine}`);
        }
      }
    }
  }
}
out.tableCrossCheck = { disagreements: tableDisagree, notes: tableCheck };

// Nearness of each corner rule's 0.2 -> 0.1 um pairs to all-top's and uniform-facet's (janNearness).
const nearness: any = {};
for (const key of ["cb", "cp"]) {
  nearness[key] = {};
  for (const timeS of [8, 4]) {
    nearness[key][timeS] = {};
    for (const m of ["D", "L-4um", "H0-4um"]) {
      const pair = ladders[key][timeS][m].pairs[1];
      const n = meas.janNearness(pair, ladders.at[timeS][m].pairs[1], ladders.uf[timeS][m].pairs[1]);
      nearness[key][timeS][m] = { ...n, nearer: n.call === "first" ? "all-top" : n.call === "second" ? "uniform-facet" : "neither" };
    }
  }
}
out.nearness = nearness;

// Scenarios for the 0.1 -> 0.05 um pairs at 8 s (not run; not forecasts): the next increment equal to the
// last ("repeat"), or the last times its ratio to the one before ("trend"), as January's drafter derived
// them; on all-top beside January's measured 0.05 um row, as a check of the method.
const scenarios: any = {};
for (const key of ["cb", "cp", "at"]) {
  scenarios[key] = {};
  for (const m of ["D", "L-4um", "H0-4um", "L", "R0"]) {
    const x = ladders[key][8][m];
    const [i1, i2] = x.increments as [number, number];
    const v01 = x.values[2] as number;
    const repeat = v01 + i2;
    const trend = v01 + i2 * (i2 / i1);
    scenarios[key][m] = { repeat: { value: repeat, pair: meas.v4Pair(repeat, v01) }, trend: { value: trend, pair: meas.v4Pair(trend, v01) } };
  }
}
const at05 = load(COMMITTED, "jat-0p05", false).row;
const at01 = rows.at!["0p1"]!.row;
scenarios.atMeasured = Object.fromEntries(["D", "L-4um", "H0-4um", "L", "R0"].map((m) => [m, meas.v4Pair(value(at05, 8, m), value(at01, 8, m))]));
out.scenarios0p05 = scenarios;

// ---------------------------------------------------------------------------------------------
// Determinism (replicates) and the load references against January's committed rows.
const determinism: any[] = [];
for (const [key, a, b] of [
  ["cb", `${P}/corner-basal`, `${P}/corner-basal-rep`],
  ["cp", `${P}/corner-prism`, `${P}/corner-prism-rep`],
] as const) {
  for (const tag of TAGS) {
    const x = load(a, `jat-${tag}`, false).row;
    const y = load(b, `jat-${tag}`, false).row;
    determinism.push({ rule: key, tag, fieldEqual: x.field.sha256 === y.field.sha256, eventsEqual: x.events.sha256 === y.events.sha256, wall: [x.run.wallSeconds, y.run.wallSeconds] });
  }
}
out.determinism = determinism;

const loadRef: any[] = [];
for (const [fam, dir] of [
  ["jat", `${P}/load-ref/jat`],
  ["jsl", `${P}/load-ref/jsl`],
  ["v4t", `${P}/load-ref/v4t`],
  ["v4u", `${P}/load-ref/v4u`],
] as const) {
  for (const tag of TAGS) {
    const here = load(dir, `${fam}-${tag}`, false).row;
    const jan = load(COMMITTED, `${fam}-${tag}`, false).row;
    const msHere = (1000 * here.run.wallSeconds) / here.growth.events;
    const msJan = (1000 * jan.run.wallSeconds) / jan.growth.events;
    loadRef.push({
      id: `${fam}-${tag}`,
      fieldEqualCommitted: here.field.sha256 === jan.field.sha256,
      eventsEqualCommitted: here.events.sha256 === jan.events.sha256,
      solves: [here.growth.events, jan.growth.events],
      wallSeconds: [here.run.wallSeconds, jan.run.wallSeconds],
      msPerSolve: [msHere, msJan],
      ratioToJanuary: msHere / msJan,
      concurrencyHere: concurrency(here.run.startedAt, here.run.finishedAt),
      peakResidentKiB: [here.run.peakResidentKiB, jan.run.peakResidentKiB],
    });
  }
}
out.loadReferences = loadRef;

// January's measured 0.1 -> 0.05 um ratios (committed row records; six processes at the start).
const jan05: any = {};
for (const fam of ["jat", "jsl", "v4t", "v4u"]) {
  const a = load(COMMITTED, `${fam}-0p1`, false).row;
  const b = load(COMMITTED, `${fam}-0p05`, false).row;
  const msA = (1000 * a.run.wallSeconds) / a.growth.events;
  const msB = (1000 * b.run.wallSeconds) / b.growth.events;
  jan05[fam] = { wall: [a.run.wallSeconds, b.run.wallSeconds], solves: [a.growth.events, b.growth.events], msPerSolve: [msA, msB], wallRatio: b.run.wallSeconds / a.run.wallSeconds, solveRatio: b.growth.events / a.growth.events, msRatio: msB / msA };
}
out.january0p1to0p05 = jan05;

// ---------------------------------------------------------------------------------------------
// Projection of each rule's 0.05 um row (not run) under seven or eight concurrent processes.
const loadFactor0p1 = loadRef.filter((x) => x.id.endsWith("0p1")).map((x) => x.ratioToJanuary);
const projection: any = {};
for (const key of ["cb", "cp", "at"]) {
  const w = TAGS.map((tag) => summaries[key][tag].run.wallSeconds as number);
  const s = TAGS.map((tag) => summaries[key][tag].solves as number);
  const ms = TAGS.map((tag, k) => (1000 * w[k]!) / s[k]!);
  const solveGrowth = s[2]! / s[1]!;
  const msGrowthOwn = ms[2]! / ms[1]!;
  const routes: Record<string, number> = {
    "A: solves x own last solve ratio, ms/solve x January all-top 0.1->0.05 ratio": (s[2]! * solveGrowth * ms[2]! * jan05.jat.msRatio) / 1000,
    "B: solves x own last solve ratio, ms/solve x own 0.2->0.1 ratio": (s[2]! * solveGrowth * ms[2]! * msGrowthOwn) / 1000,
    "C: solves x January all-top 0.1->0.05 solve ratio, ms/solve x January all-top ratio": (s[2]! * jan05.jat.solveRatio * ms[2]! * jan05.jat.msRatio) / 1000,
    "D: solves x own last solve ratio, ms/solve x January uniform-facet ratio (largest of four)": (s[2]! * solveGrowth * ms[2]! * Math.max(jan05.jat.msRatio, jan05.jsl.msRatio, jan05.v4t.msRatio, jan05.v4u.msRatio)) / 1000,
    "E: wall x own last wall ratio": w[2]! * (w[2]! / w[1]!),
  };
  const values = Object.values(routes);
  projection[key] = {
    wall: w,
    solves: s,
    msPerSolve: ms,
    solveGrowth0p2to0p1: solveGrowth,
    msGrowth0p2to0p1: msGrowthOwn,
    projectedSolves0p05: s[2]! * solveGrowth,
    routesSeconds: routes,
    rangeMinutes: [Math.min(...values) / 60, Math.max(...values) / 60],
  };
}
out.projection = { loadFactors0p1: loadFactor0p1, arms: projection, januaryAllTop0p05Minutes: jan05.jat.wall[1] / 60 };

// The replacement's own counts (printed by the hook at exit) against the replay's sums over the three rows.
const hookCheck: any[] = [];
for (const [label, key] of [
  ["s2-cb", "cb"],
  ["s2-cp", "cp"],
  ["s2-id", "at"],
] as const) {
  const text = readFileSync(`${P}/logs/${label}.log`, "utf8");
  const json = /replacement (\{.*?\}); exit/.exec(text)?.[1];
  const stats = json === undefined ? null : JSON.parse(json);
  const solves = TAGS.reduce((sum, tag) => sum + (summaries[key][tag].solves as number), 0);
  const kink = TAGS.reduce((sum, tag) => sum + (summaries[key][tag].cornerCells.kink.sum as number), 0);
  const concave = TAGS.reduce((sum, tag) => sum + (summaries[key][tag].cornerCells.concave.sum as number), 0);
  hookCheck.push({ label, stats, replay: { solves, kink, concave }, callsMinusSolves: stats === null ? null : stats.calls - solves, agree: stats !== null && stats.kinkCells === kink && stats.concaveCells === concave });
}
out.hookCheck = hookCheck;

// ---------------------------------------------------------------------------------------------
// The report.
const f = (x: number | null | undefined, d = 5): string => (x === null || x === undefined ? "-" : x.toFixed(d));
const pct = (x: number | null | undefined, d = 2): string => (x === null || x === undefined ? "-" : `${(100 * x).toFixed(d)}%`);
const um = (x: number): string => (x / UM).toFixed(5);
say("CORNER PROBE ANALYSIS (scratch; numerics and development evidence only; no physical or validation claim)");
say(`table.json cross-check of all-top, uniform-facet and top-terrace pairs (0.4->0.2, 0.2->0.1 um, 4 s and 8 s, six measures): ${tableDisagree} disagreements${tableCheck.length > 0 ? `; ${tableCheck.join("; ")}` : ""}`);
say();
for (const rule of RULES) {
  say(`=== ${rule.label}`);
  for (const tag of TAGS) {
    const s = summaries[rule.key][tag];
    const a = s.shape.readout;
    const b = s.shape.final;
    say(
      `${s.id} (${H[tag]} um) ${s.status}${s.failure === null ? "" : ` (${s.failure})`}: 4 s L ${um(a.L)} R0 ${um(a.R0)} D ${um(a.D)} H0 ${um(a.H0)} um V ${f(a.V / 1e-18, 4)} um3 | ` +
        `8 s L ${um(b.L)} R0 ${um(b.R0)} D ${um(b.D)} H0 ${um(b.H0)} um V ${f(b.V / 1e-18, 4)} um3`,
    );
    say(
      `    solves ${s.solves}, completions ${s.completions}, Newton ${s.newtonSteps === null ? "-" : `${s.newtonSteps.total} (largest ${s.newtonSteps.largestPerSolve} per solve)`}, inner ${s.innerIterations}, restarts ${s.restarts}; ` +
        `largest outer ${s.largest.outerMeasure.toExponential(3)}, balance ${s.largest.balance.toExponential(3)}; ledger ${s.ledgerImbalanceOverStart.toExponential(2)}` +
        (s.startCheck === null ? "" : `; check-5 starts' uptake ${s.startCheck.uptakeRelativeDifference.toExponential(2)}`),
    );
    const rw = s.rimTopWindow;
    const widthM = rw === null ? null : (rw.widthMeanM ?? rw.widthMean * rows[rule.key]![tag]!.row.grid.cellSizeM);
    say(
      `    rim top 4-8 s ${rw === null ? "-" : `${f(rw.widthMean, 3)} cells = ${f(widthM / UM, 3)} um, outer cell's s ${pct(rw.surfaceMean, 4)}`}; at 4/8 s width ${a.rimTop?.width ?? "-"}/${b.rimTop?.width ?? "-"} cells; ` +
        `one-cell rim/plate cells 4 s ${a.oneCellRimCells}/${a.oneCellPlateCells}, 8 s ${b.oneCellRimCells}/${b.oneCellPlateCells}; core margin 8 s r ${f(b.coreMargin.marginRM / UM, 2)} z ${f(b.coreMargin.marginZM / UM, 2)} um`,
    );
    if (s.cornerCells !== undefined) {
      const c = s.cornerCells;
      say(
        `    corner cells per solve (kink + concave): 4-8 s mean ${f(c.corner.meanOver4to8, 3)} (kink ${f(c.kink.meanOver4to8, 3)}, concave ${f(c.concave.meanOver4to8, 3)}), at 4 s ${c.corner.at4s} (${c.kink.at4s}+${c.concave.at4s}), at 8 s ${c.corner.at8s} (${c.kink.at8s}+${c.concave.at8s}), ` +
          `largest ${c.corner.largest}; ${pct(c.cornerShareOfBoundary4to8, 1)} of boundary cells (4-8 s); solves 4-8 s with any: ${c.solvesInWindowWithCorner} of ${c.solvesInWindow}; summed over all ${c.solves} solves ${c.corner.sum}`,
      );
    }
    if (s.published !== undefined && s.published !== null) {
      for (const name of ["readout", "final"]) {
        const q = s.published[name];
        say(
          `    ${name} state: ${q.cells} corner cells (${q.kink} kink, ${q.concave} concave); law mismatches corner ${q.cornerLawMismatch}, facing ${q.facingLawMismatch}; facing F != 1: ${q.facingFNotOne}; corner F != window F: ${q.cornerFNotWindow}; class mismatches ${q.classMismatch}; ` +
            `corner alphaHK ${q.cornerAlphaHK === null ? "-" : `${f(q.cornerAlphaHK.min, 4)} to ${f(q.cornerAlphaHK.max, 4)} (mean ${f(q.cornerAlphaHK.mean, 4)})`}, corner s ${q.cornerSurfaceValue === null ? "-" : `${pct(q.cornerSurfaceValue.min, 4)} to ${pct(q.cornerSurfaceValue.max, 4)}`}`,
        );
      }
    }
    const cc = s.concurrency;
    say(
      `    wall ${f(s.run.wallSeconds, 2)} s (growth ${f(s.run.growthSeconds, 2)} s), ${f(s.msPerSolve, 1)} ms/solve, peak ${s.run.peakResidentKiB} KiB${cc === undefined ? "" : `; my processes running meanwhile ${f(cc.mean, 2)} (min ${cc.min}, max ${cc.max})`}; ` +
        `run commit ${String(s.run.commit).slice(0, 12)} clean ${s.run.clean}; files on disk match the record: ${s.filesOnDiskMatch}`,
    );
  }
  say();
}

say("=== pairs (fine - coarse)/fine, increments (um) and observed orders");
for (const rule of RULES) {
  for (const timeS of [8, 4]) {
    for (const m of ["L", "R0", "D", "L-4um", "R0-2um", "H0-4um", "V"]) {
      const x = ladders[rule.key][timeS][m];
      const scale = m === "V" ? 1e-18 : UM;
      say(
        `${rule.label.padEnd(44)} ${timeS} s ${m.padEnd(7)} values ${x.values.map((v: number) => f(v / scale, 5)).join(", ")}; pairs ${pct(x.pairs[0])} / ${pct(x.pairs[1])}; ` +
          `increments ${x.increments.map((v: number) => f(v / scale, 4)).join(", ")}; order ${x.order === null ? x.orderNotComputed : f(x.order, 3)}`,
      );
    }
  }
}
say();
say("=== 0.2 -> 0.1 um pairs against all-top's and uniform-facet's (janNearness: absolute percentage points)");
for (const key of ["cb", "cp"]) {
  for (const timeS of [8, 4]) {
    for (const m of ["D", "L-4um", "H0-4um"]) {
      const n = nearness[key][timeS][m];
      say(
        `${key === "cb" ? "corner-basal" : "corner-prism"} ${timeS} s ${m.padEnd(7)} pair ${pct(n.pair)}; all-top ${pct(n.first)} (${f(n.toFirstPoints, 2)} points), uniform-facet ${pct(n.second)} (${f(n.toSecondPoints, 2)} points): nearer ${n.nearer}`,
      );
    }
  }
}
say();
say("=== scenarios for the 0.1 -> 0.05 um pairs at 8 s (not run, not forecasts): repeat = last increment again; trend = last x its ratio to the one before");
for (const key of ["cb", "cp", "at"]) {
  for (const m of ["D", "L-4um", "H0-4um", "L", "R0"]) {
    const sc = scenarios[key][m];
    const measured = key === "at" ? `; January's measured jat-0p05 pair ${pct(scenarios.atMeasured[m])}` : "";
    say(`${key === "cb" ? "corner-basal" : key === "cp" ? "corner-prism" : "all-top"} ${m.padEnd(7)} repeat ${pct(sc.repeat.pair)} (${f(sc.repeat.value / UM, 4)} um), trend ${pct(sc.trend.pair)} (${f(sc.trend.value / UM, 4)} um)${measured}`);
  }
}
say();
say("=== determinism: replicate processes, field and events sha256");
for (const d of determinism) say(`${d.rule} jat-${d.tag}: field ${d.fieldEqual ? "equal" : "DIFFER"}, events ${d.eventsEqual ? "equal" : "DIFFER"}; wall ${d.wall.map((x: number) => f(x, 2)).join(" and ")} s`);
say();
say("=== load references (committed rules rerun here under the same eight-process load) against January's committed rows");
for (const x of loadRef) {
  say(
    `${x.id}: field ${x.fieldEqualCommitted ? "equal" : "DIFFER"}, events ${x.eventsEqualCommitted ? "equal" : "DIFFER"} to committed; solves ${x.solves.join("/")}; wall ${x.wallSeconds.map((v: number) => f(v, 2)).join(" vs ")} s; ` +
      `${x.msPerSolve.map((v: number) => f(v, 2)).join(" vs ")} ms/solve, ratio ${f(x.ratioToJanuary, 4)}; my processes meanwhile ${f(x.concurrencyHere.mean, 2)} (min ${x.concurrencyHere.min}, max ${x.concurrencyHere.max}); peak ${x.peakResidentKiB.join(" vs ")} KiB`,
  );
}
say();
say("=== January's measured 0.1 -> 0.05 um ratios (committed rows; six processes at the start, four at the end)");
for (const [fam, x] of Object.entries(jan05) as Array<[string, any]>) {
  say(`${fam}: wall ${f(x.wall[0], 2)} -> ${f(x.wall[1], 2)} s (x${f(x.wallRatio, 3)}); solves ${x.solves[0]} -> ${x.solves[1]} (x${f(x.solveRatio, 3)}); ms/solve ${f(x.msPerSolve[0], 2)} -> ${f(x.msPerSolve[1], 2)} (x${f(x.msRatio, 3)})`);
}
say();
say("=== projection of each rule's 0.05 um row (not run), at the load measured here (eight processes)");
for (const [key, x] of Object.entries(projection) as Array<[string, any]>) {
  say(
    `${key === "cb" ? "corner-basal" : key === "cp" ? "corner-prism" : "all-top (identity, for calibration)"}: wall ${x.wall.map((v: number) => f(v, 2)).join(", ")} s; solves ${x.solves.join(", ")}; ms/solve ${x.msPerSolve.map((v: number) => f(v, 1)).join(", ")}; ` +
      `solve growth 0.2->0.1 x${f(x.solveGrowth0p2to0p1, 3)}, ms/solve growth x${f(x.msGrowth0p2to0p1, 3)}; projected 0.05 um solves ${f(x.projectedSolves0p05, 0)}`,
  );
  for (const [route, seconds] of Object.entries(x.routesSeconds) as Array<[string, number]>) say(`    ${route}: ${f(seconds / 60, 1)} min`);
  say(`    range ${f(x.rangeMinutes[0], 1)} to ${f(x.rangeMinutes[1], 1)} min`);
}
say(`(January's jat-0p05 took ${f(jan05.jat.wall[1] / 60, 2)} min with six, then five, then four processes; load factors at 0.1 um here against January: ${loadFactor0p1.map((x: number) => f(x, 4)).join(", ")})`);
say();
say("=== the replacement's own counts (hook, at exit) against the events-file replay, per process over its three rows");
for (const h of hookCheck) {
  say(
    `${h.label}: hook ${h.stats === null ? "no stats" : `calls ${h.stats.calls}, kink ${h.stats.kinkCells}, concave ${h.stats.concaveCells}, law changes ${h.stats.lawChanges}, corner cells not at one before the change ${h.stats.cornerCellsNotAtOne}`}; ` +
      `replay solves ${h.replay.solves} (calls minus solves ${h.callsMinusSolves}: the three check-5 start bodies), kink ${h.replay.kink}, concave ${h.replay.concave}: ${h.agree ? "agree" : "DISAGREE"}`,
  );
}

writeFileSync(`${P}/analysis.json`, JSON.stringify(out, null, 1));
console.log(lines.join("\n"));

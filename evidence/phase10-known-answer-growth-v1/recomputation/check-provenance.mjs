// K5 non-author provenance, determinism and stop check (recompute-b). Reads the repository only;
// writes its own result file next to this script. No Math.random. Exact float64 values are printed
// with String()/JSON.stringify.
import { readFileSync, statSync, readdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432";
const OUT = `${REPO}/out/phase10-known-answer-growth`;
const LOGS = `${OUT}/runs/logs`;
const HERE = dirname(fileURLToPath(import.meta.url));
const LAUNCH_COMMIT = "935a385c830505cb57b06ca68a954969eeefa575";
const COST_COMMIT = "dcc646ec38dd05dc1d3bab4a820aa2ae116a677a";
const STOP_MASS = 28165;
const ARMS = ["k5-v7", "k5-v6"];
const POLICY = { "k5-v7": "balance-hv-facet-v7", "k5-v6": "aggregate-hv-g1h1-v6" };
const COST_ROWS = { "k5-v7": 40, "k5-v6": 43 };

const MUTATION = process.argv[2] ?? null;
const results = [];
function check(id, name, passed, evidence) {
  results.push({ id, name, passed: Boolean(passed), evidence });
  console.log(`${passed ? "PASS" : "FAIL"} [${id}] ${name}: ${evidence}`);
}
const readText = (path) => readFileSync(path, "utf8").replace(/^\uFEFF/, "");
const load = (path) => JSON.parse(readText(path));
const sha256 = (path) => createHash("sha256").update(readFileSync(path)).digest("hex");
const git = (args) => execFileSync("git", args, { cwd: REPO, encoding: "utf8" }).trim();
const S = (value) => (typeof value === "number" ? String(value) : JSON.stringify(value));

/** Exact deep equality with === on every leaf; returns the first differing path or null. */
function firstDifference(left, right, path = "") {
  if (left === right) return null;
  if (typeof left !== "object" || typeof right !== "object" || left === null || right === null) {
    return `${path || "(root)"}: ${S(left)} !== ${S(right)}`;
  }
  if (Array.isArray(left) !== Array.isArray(right)) return `${path}: array vs object`;
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
  for (const key of keys) {
    if (!(key in left) || !(key in right)) return `${path}.${key}: present in only one side`;
    const found = firstDifference(left[key], right[key], `${path}.${key}`);
    if (found !== null) return found;
  }
  return null;
}

/** UTC ISO text with up to 7 fractional digits -> integer 100 ns ticks since the epoch (exact). */
function ticksOf(text) {
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,7}))?Z$/.exec(text);
  if (match === null) throw new Error(`unparsed time ${text}`);
  const whole = BigInt(Date.parse(`${match[1]}Z`)) * 10_000n;
  const fraction = BigInt((match[2] ?? "").padEnd(7, "0"));
  return whole + fraction;
}
const secondsBetween = (a, b) => Number(ticksOf(b) - ticksOf(a)) / 1e7;

const records = {};
const costs = {};
for (const arm of ARMS) {
  records[arm] = load(`${OUT}/runs/${arm}.json`);
  costs[arm] = load(`${OUT}/cost/${arm}.cost.json`);
}
function nextUp(x) {
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, x);
  view.setBigUint64(0, view.getBigUint64(0) + 1n);
  return view.getFloat64(0);
}
if (MUTATION === "cost-row-ulp") costs["k5-v7"].rows[20][5] = nextUp(costs["k5-v7"].rows[20][5]);
if (MUTATION === "cost-start") costs["k5-v6"].start = { ...costs["k5-v6"].start, boundaryCells: 513 };
if (MUTATION === "v6-row-reach") records["k5-v6"].rows[600][5] = 28165;
if (MUTATION === "v7-contact") records["k5-v7"].contactAtStop = true;
if (MUTATION === "v6-axial") records["k5-v6"].readouts.at(-1).largestAxialOffset = 25;
if (MUTATION === "hooks") records["k5-v6"].hooks = ["testAlphaOverride", "testExtraSeedSites"];
if (MUTATION === "wall") records["k5-v7"].run.wallSeconds = 5043;
if (MUTATION === "commit") records["k5-v6"].run.commit = "dcc646ec38dd05dc1d3bab4a820aa2ae116a677a";
const col = (record, name) => {
  const index = record.columns.indexOf(name);
  if (index < 0) throw new Error(`no column ${name}`);
  return index;
};

// ------------------------------------------------------------------------------------------
// 1. Determinism across commits.
{
  const changed = git(["diff", "--name-only", "dcc646e", "935a385", "--", "core", "solver-cpu/src"]);
  const trees = git(["rev-parse", "dcc646e:core", "935a385:core", "dcc646e:solver-cpu/src", "935a385:solver-cpu/src"]).split(/\s+/);
  check(
    "1a",
    "core/ and solver-cpu/src/ unchanged dcc646e..935a385",
    changed === "" && trees[0] === trees[1] && trees[2] === trees[3],
    `git diff --name-only dcc646e 935a385 -- core solver-cpu/src -> ${changed === "" ? "(empty)" : changed}; tree core ${trees[0]} / ${trees[1]}, solver-cpu/src ${trees[2]} / ${trees[3]}`,
  );
  const allChanged = git(["diff", "--name-only", "dcc646e", "935a385"]).split(/\r?\n/);
  check(
    "1b",
    "files changed dcc646e..935a385 (context)",
    true,
    `${allChanged.length} files: ${allChanged.join(", ")}`,
  );
  for (const arm of ARMS) {
    const run = records[arm];
    const cost = costs[arm];
    const sameColumns = firstDifference(run.columns, cost.columns) === null;
    const wall = col(run, "wallMilliseconds");
    let compared = 0;
    let wallEqual = 0;
    let mismatch = null;
    if (cost.rows.length !== COST_ROWS[arm]) mismatch = `cost rows ${cost.rows.length}, expected ${COST_ROWS[arm]}`;
    for (let r = 0; r < cost.rows.length && mismatch === null; r++) {
      const a = cost.rows[r];
      const b = run.rows[r];
      if (a.length !== b.length || a.length !== cost.columns.length) {
        mismatch = `row ${r}: lengths ${a.length} and ${b.length}`;
        break;
      }
      for (let c = 0; c < a.length; c++) {
        if (c === wall) {
          if (a[c] === b[c]) wallEqual++;
          continue;
        }
        compared++;
        if (a[c] !== b[c]) {
          mismatch = `row index ${r} (tick ${S(b[0])}) column ${cost.columns[c]}: cost ${S(a[c])} run ${S(b[c])}`;
          break;
        }
      }
    }
    check(
      `1c-${arm}`,
      `${arm}: costing rows (dcc646e) === first ${cost.rows.length} run rows (935a385), all columns but wallMilliseconds`,
      sameColumns && mismatch === null,
      `columns identical ${sameColumns}; ${compared} values compared with ===; first mismatch: ${mismatch ?? "none"}; ` +
        `wallMilliseconds equal in ${wallEqual} of ${cost.rows.length} rows (expected to differ); ` +
        `last compared row ${JSON.stringify(run.rows[cost.rows.length - 1])}`,
    );
    const startDiff = firstDifference(cost.start, run.start);
    const startReadoutDiff = firstDifference(cost.readouts[0], run.readouts[0]);
    check(
      `1d-${arm}`,
      `${arm}: start block and start readout identical in costing and run`,
      startDiff === null && startReadoutDiff === null,
      `start ${JSON.stringify(run.start)}; start difference ${startDiff ?? "none"}; start-readout difference ${startReadoutDiff ?? "none"}`,
    );
    // The costing's own count and stop against the run's first rows (same rule, same rows).
    const kind = col(run, "kind");
    const topologyInPrefix = run.rows.slice(0, cost.rows.length).filter((row) => row[kind] === "topology").length;
    const costStopRow = cost.rows.length - 1;
    const costStopReadout = cost.readouts.find((readout) => readout.at === "stop");
    const lastCostRow = cost.rows[costStopRow];
    const readoutMatchesRow =
      costStopReadout.afterRow === costStopRow &&
      costStopReadout.mass === lastCostRow[col(cost, "mass")] &&
      costStopReadout.attachedSites === lastCostRow[col(cost, "attachedSites")] &&
      costStopReadout.boundaryCells === lastCostRow[col(cost, "boundaryCells")];
    check(
      `1e-${arm}`,
      `${arm}: costing provenance and counts against the run's prefix`,
      cost.run.commit === COST_COMMIT &&
        cost.run.cleanTree === true &&
        cost.run.node === run.run.node &&
        cost.run.v8 === run.run.v8 &&
        cost.zeroTimeTopologyUpdates === topologyInPrefix &&
        cost.groupsComplete === 30 &&
        cost.stop.reason === "groups" &&
        readoutMatchesRow,
      `costing commit ${cost.run.commit}, cleanTree ${cost.run.cleanTree}, node ${cost.run.node}/${cost.run.v8} vs run ${run.run.node}/${run.run.v8}; ` +
        `costing zeroTimeTopologyUpdates ${cost.zeroTimeTopologyUpdates} vs topology rows in the run's first ${cost.rows.length}: ${topologyInPrefix}; ` +
        `costing groups ${cost.groupsComplete}, stop ${cost.stop.reason} (${cost.stop.detail}); costing stop readout matches its last row ${readoutMatchesRow}; costing hooks ${JSON.stringify(cost.hooks)}`,
    );
  }
}

// ------------------------------------------------------------------------------------------
// 2. Run blocks and receipts.
const receipts = {};
for (const arm of ARMS) {
  const run = records[arm];
  const block = run.run;
  const prefix = `${LOGS}/${arm}-attempt1`;
  const invocation = load(`${prefix}-invocation.json`);
  const exit = load(`${prefix}-exit.json`);
  if (MUTATION === "exit-code" && arm === "k5-v6") exit.exitCode = 0;
  receipts[arm] = { invocation, exit };
  const blockOk =
    block.commit === LAUNCH_COMMIT && block.cleanTree === true && block.attempt === 1 && block.node === "v24.13.1";
  const recomputedWall = (Date.parse(block.endedAt) - Date.parse(block.startedAt)) / 1000;
  check(
    `2a-${arm}`,
    `${arm}: run block`,
    blockOk && recomputedWall === block.wallSeconds,
    `commit ${block.commit}, cleanTree ${block.cleanTree}, attempt ${block.attempt}, node ${block.node}, v8 ${block.v8}; ` +
      `startedAt ${block.startedAt}, endedAt ${block.endedAt}, wallSeconds ${S(block.wallSeconds)}, (endedAt - startedAt)/1000 = ${S(recomputedWall)}; command ${block.command}`,
  );
  const command = invocation.command;
  const expectedTail = ["k5", arm, "--out", `${REPO.replace(/\//g, "\\")}\\out\\phase10-known-answer-growth\\runs`, "--attempt", "1"];
  const commandOk =
    Array.isArray(command) &&
    /node-v24\.13\.1-win-x64\\node\.exe$/.test(command[0]) &&
    command[1].toLowerCase() === `${REPO.replace(/\//g, "\\")}\\verification\\known-answer\\main.ts`.toLowerCase() &&
    firstDifference(command.slice(2), expectedTail) === null;
  const recordCommandOk =
    block.command === `node verification/known-answer/main.ts k5 ${arm} --out ${expectedTail[3]} --attempt 1`;
  const invocationOk =
    invocation.source === LAUNCH_COMMIT &&
    invocation.cleanTree === true &&
    invocation.keepAwake === true &&
    invocation.extent === "40" &&
    Number.isInteger(invocation.nodePid) &&
    invocation.arm === arm &&
    invocation.attempt === 1;
  check(
    `2b-${arm}`,
    `${arm}: invocation receipt`,
    invocationOk && commandOk && recordCommandOk,
    `source ${invocation.source}, cleanTree ${invocation.cleanTree}, keepAwake ${invocation.keepAwake}, extent ${JSON.stringify(invocation.extent)}, ` +
      `nodePid ${invocation.nodePid}, wrapperPid ${invocation.wrapperPid}, arm ${invocation.arm}, attempt ${invocation.attempt}; ` +
      `command ${JSON.stringify(command)} (matches registered form ${commandOk}); record command agrees ${recordCommandOk}`,
  );
  const expectedExit = run.stop.reason === "target" ? 0 : 3;
  check(
    `2c-${arm}`,
    `${arm}: exit receipt agrees with main.ts's exit rule`,
    exit.exitCode === expectedExit && exit.startedUtc === invocation.startedUtc && exit.arm === arm && exit.attempt === 1 && !("error" in exit),
    `exitCode ${exit.exitCode}; stop ${run.stop.reason} -> main.ts rule (3 unless target) gives ${expectedExit}; exit startedUtc equals invocation's ${exit.startedUtc === invocation.startedUtc}`,
  );
  const stderrBytes = statSync(`${prefix}.stderr.log`).size;
  check(`2d-${arm}`, `${arm}: stderr log empty`, stderrBytes === 0, `${prefix}.stderr.log is ${stderrBytes} bytes`);
  const receiptSeconds = secondsBetween(invocation.startedUtc, exit.finishedUtc);
  const startGap = Number(ticksOf(block.startedAt) - ticksOf(invocation.startedUtc)) / 1e7;
  const endGap = Number(ticksOf(exit.finishedUtc) - ticksOf(block.endedAt)) / 1e7;
  const recordFile = statSync(`${OUT}/runs/${arm}.json`);
  check(
    `2e-${arm}`,
    `${arm}: record wall seconds inside the receipts' interval`,
    startGap > 0 && endGap > 0 && block.wallSeconds < receiptSeconds && receiptSeconds - block.wallSeconds < 5,
    `receipts ${invocation.startedUtc} -> ${exit.finishedUtc} = ${S(receiptSeconds)} s; record ${S(block.wallSeconds)} s; ` +
      `record starts ${S(startGap)} s after the wrapper's start and ends ${S(endGap)} s before its finish; ` +
      `difference ${S(receiptSeconds - block.wallSeconds)} s; record file mtime ${recordFile.mtime.toISOString()}`,
  );
  const attempts = readdirSync(LOGS).filter((name) => name.startsWith(`${arm}-attempt`));
  check(
    `2f-${arm}`,
    `${arm}: only attempt 1 receipts, no wrapper-error file`,
    attempts.every((name) => name.startsWith(`${arm}-attempt1`)) && !attempts.some((name) => name.includes("wrapper-error")),
    `files: ${attempts.join(", ")}`,
  );
}

// ------------------------------------------------------------------------------------------
// 3. The stops.
const THRESHOLD = 0.65 * 81;
console.log(`guard threshold 0.65 * 81 = ${String(THRESHOLD)}; an integer span trips iff it is >= ${Math.floor(THRESHOLD) + 1}`);
function inPlaneBounds(distance) {
  // distance^2 is an integer di^2 + di*dj + dj^2 on the lattice.
  const squared = Math.round(distance * distance);
  const exact = Math.sqrt(squared) === distance;
  // Hex distance h of a lattice point satisfies h*sqrt(3)/2 <= |r| <= h; the least |r|^2 at hex
  // distance h is 3h^2/4 (h even) or (3h^2+1)/4 (h odd). The set's largest hex distance H is the
  // largest |di| (and |dj|) under D6 symmetry, so the i- and j-spans are 2H+1.
  let largestH = 0;
  for (let h = 0; h <= 200; h++) {
    const least = h % 2 === 0 ? (3 * h * h) / 4 : (3 * h * h + 1) / 4;
    if (least <= squared) largestH = h;
  }
  const leastH = Math.ceil(distance - 1e-12);
  return { squared, exact, leastH, largestH, spanLeast: 2 * leastH + 1, spanLargest: 2 * largestH + 1 };
}
const stopFacts = {};
for (const arm of ARMS) {
  const run = records[arm];
  const mass = col(run, "mass");
  const tick = col(run, "tick");
  const kind = col(run, "kind");
  const rows = run.rows;
  const last = rows[rows.length - 1];
  const firstReach = rows.findIndex((row) => row[mass] >= STOP_MASS);
  let largestMass = -Infinity;
  let largestMassRow = -1;
  for (let r = 0; r < rows.length; r++) {
    if (rows[r][mass] > largestMass) {
      largestMass = rows[r][mass];
      largestMassRow = r;
    }
  }
  const ticksConsecutive = rows.every((row, r) => row[tick] === r + 1);
  const stalls = rows.filter((row) => row[kind] === "stalled").length;
  const stopReadout = run.readouts.find((readout) => readout.at === "stop");
  const readoutIsLast =
    stopReadout.afterRow === rows.length - 1 &&
    stopReadout.mass === last[mass] &&
    stopReadout.attachedSites === last[col(run, "attachedSites")] &&
    stopReadout.boundaryCells === last[col(run, "boundaryCells")];
  const kSpan = 2 * stopReadout.largestAxialOffset + 1;
  const plane = inPlaneBounds(stopReadout.largestInPlaneDistance);
  stopFacts[arm] = { firstReach, largestMass, largestMassRow, kSpan, plane, stopReadout };
  const common =
    `rows ${rows.length}, ticks 1..${rows.length} consecutive ${ticksConsecutive}, stalled rows ${stalls}; ` +
    `first row reaching ${STOP_MASS}: ${firstReach === -1 ? "none" : `index ${firstReach} (tick ${last[tick]})`}; ` +
    `largest row mass ${S(largestMass)} at index ${largestMassRow}; last row mass ${S(last[mass])}; ` +
    `stop ${JSON.stringify(run.stop)}; contactAtStop ${run.contactAtStop}; stop readout is the last row ${readoutIsLast}; ` +
    `stop readout largestAxialOffset ${stopReadout.largestAxialOffset}, largestInPlaneDistance ${S(stopReadout.largestInPlaneDistance)} ` +
    `(squared ${plane.squared}, exact ${plane.exact}), d6hInvariant ${stopReadout.d6hInvariant}; ` +
    `k-span 2*${stopReadout.largestAxialOffset}+1 = ${kSpan} ${kSpan > THRESHOLD ? ">" : "<="} ${String(THRESHOLD)}; ` +
    `i- and j-spans 2H+1 with H in [${plane.leastH}, ${plane.largestH}] -> [${plane.spanLeast}, ${plane.spanLargest}]`;
  if (arm === "k5-v7") {
    const ok =
      firstReach === rows.length - 1 &&
      run.stop.reason === "target" &&
      run.stop.detail === `mass ${String(last[mass])} reached ${STOP_MASS} at tick ${last[tick]}` &&
      run.contactAtStop === false &&
      readoutIsLast &&
      ticksConsecutive &&
      stalls === 0 &&
      stopReadout.d6hInvariant === true &&
      kSpan <= THRESHOLD &&
      plane.spanLargest <= THRESHOLD;
    check("3-k5-v7", "k5-v7: target stop, first reach at its last row, guard not tripped", ok, common);
  } else {
    const ok =
      firstReach === -1 &&
      run.stop.reason === "domain-contact" &&
      run.stop.detail === `domain contact after tick ${last[tick]}` &&
      run.contactAtStop === true &&
      readoutIsLast &&
      ticksConsecutive &&
      stalls === 0 &&
      stopReadout.d6hInvariant === true &&
      kSpan > THRESHOLD;
    check("3-k5-v6", "k5-v6: domain-contact stop, no row reaches the stop mass, guard tripped by the k-span", ok, common);
  }
}

// ------------------------------------------------------------------------------------------
// 4. Logs.
const UPDATE = /^(k5-v[67]): update (\d+) tick (\d+) (\S+) t (\S+) step (\S+) m (\S+) attached (\d+) boundary (\d+) holes (\d+) sweeps (\d+) wall (\d+) ms$/;
for (const arm of ARMS) {
  const run = records[arm];
  const lines = readText(`${LOGS}/${arm}-attempt1.stdout.log`).split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  if (MUTATION === "log-line" && arm === "k5-v7") lines[700] = lines[700].replace(/ m (\S+) /, (all, value) => ` m ${String(nextUp(Number(value)))} `);
  const header = lines[0];
  const summary = lines.at(-1);
  const updates = [];
  const other = [];
  for (let n = 1; n < lines.length - 1; n++) {
    const match = UPDATE.exec(lines[n]);
    if (match === null) other.push(`line ${n + 1}: ${lines[n]}`);
    else updates.push(match);
  }
  const expectedHeader =
    `${arm}: ${POLICY[arm]}, half extent 40, ${run.domain.activeCells} active cells, start ${run.start.attachedSites} sites, ` +
    `cavity ${run.domain.cavity.cavityRadiusCells} cells, commit ${run.run.commit}, attempt 1, run`;
  const expectedSummary =
    `${arm}: ${run.rows.length} updates, ${run.groupsComplete} groups, stopped by ${run.stop.reason}` +
    `${run.stop.error === null ? "" : ` (${run.stop.error})`}, contact at stop ${String(run.contactAtStop)}; ` +
    `${run.run.wallSeconds.toFixed(0)} s wall`;
  let rowMismatch = null;
  const c = (name) => col(run, name);
  for (let r = 0; r < updates.length && rowMismatch === null; r++) {
    const m = updates[r];
    const row = run.rows[r];
    const pairs = [
      ["arm", m[1], arm],
      ["index", m[2], String(r)],
      ["tick", m[3], String(row[c("tick")])],
      ["kind", m[4], row[c("kind")]],
      ["t", m[5], String(row[c("simTimeSeconds")])],
      ["step", m[6], String(row[c("fillStepSeconds")])],
      ["m", m[7], String(row[c("mass")])],
      ["attached", m[8], String(row[c("attachedSites")])],
      ["boundary", m[9], String(row[c("boundaryCells")])],
      ["holes", m[10], String(row[c("holeFills")])],
      ["sweeps", m[11], String(row[c("sweeps")])],
      ["wall", m[12], row[c("wallMilliseconds")].toFixed(0)],
    ];
    for (const [name, logged, recorded] of pairs) {
      if (logged !== recorded) {
        rowMismatch = `update line ${r}: ${name} logged ${logged}, recorded ${recorded}`;
        break;
      }
    }
  }
  check(
    `4-${arm}`,
    `${arm}: stdout log agrees with the record`,
    header === expectedHeader && summary === expectedSummary && updates.length === run.rows.length && other.length === 0 && rowMismatch === null,
    `${lines.length} lines; header matches ${header === expectedHeader}; update lines ${updates.length} vs rows ${run.rows.length}; ` +
      `unrecognised lines ${other.length === 0 ? "none" : other.slice(0, 3).join(" | ")}; every update line's 12 fields equal the row (String/toFixed(0)): ${rowMismatch ?? "yes"}; ` +
      `last line "${summary}" ${summary === expectedSummary ? "equals" : "differs from"} the record's "${expectedSummary}"`,
  );
}

// ------------------------------------------------------------------------------------------
// 5. The table's inputs.
{
  const table = load(`${OUT}/table.json`);
  if (MUTATION === "table-sha") table.inputs.records[1].sha256 = table.inputs.records[1].sha256.replace(/^./, (c) => (c === "0" ? "1" : "0"));
  const listed = table.inputs.records;
  const evidence = [];
  let ok = listed.length === 2;
  for (const arm of ARMS) {
    const path = `${OUT}/runs/${arm}.json`;
    const actual = { bytes: statSync(path).size, sha256: sha256(path) };
    const entry = listed.find((item) => item.arm === arm);
    const match = entry !== undefined && entry.file === `${arm}.json` && entry.bytes === actual.bytes && entry.sha256 === actual.sha256;
    ok &&= match;
    evidence.push(`${arm}: file ${actual.bytes} bytes sha256 ${actual.sha256}; table ${entry?.bytes} ${entry?.sha256} -> ${match ? "equal" : "DIFFERENT"}`);
  }
  const refPath = "evidence/phase10-known-answer-v1/rows/k1-ball12-a0p1.reference.json";
  const refSha = sha256(`${REPO}/${refPath}`);
  const manifest = load(`${REPO}/evidence/MANIFEST.json`);
  const manifestEntry = (manifest.files ?? manifest)["phase10-known-answer-v1/rows/k1-ball12-a0p1.reference.json"];
  const headBlob = git(["rev-parse", `HEAD:${refPath}`]);
  const worktreeBlob = git(["hash-object", refPath]);
  const refOk =
    table.inputs.referenceRow.path === refPath &&
    table.inputs.referenceRow.sha256 === refSha &&
    ARMS.every((arm) => records[arm].domain.cavity.sha256 === refSha && records[arm].domain.cavity.path === refPath) &&
    headBlob === worktreeBlob;
  ok &&= refOk;
  evidence.push(
    `referenceRow ${table.inputs.referenceRow.path} table sha256 ${table.inputs.referenceRow.sha256}; file sha256 ${refSha}; ` +
      `records' cavity sha256 ${ARMS.map((arm) => records[arm].domain.cavity.sha256).join(" / ")}; ` +
      `MANIFEST entry ${JSON.stringify(manifestEntry ?? null)}; git HEAD blob ${headBlob}, worktree blob ${worktreeBlob}`,
  );
  const table7 = table.arms["k5-v7"];
  const table6 = table.arms["k5-v6"];
  evidence.push(
    `table echoes: k5-v7 stop ${table7.stop}, contactAtStop ${table7.contactAtStop}, updates ${table7.updates}, commit ${table7.commit}; ` +
      `k5-v6 stop ${table6.stop}, contactAtStop ${table6.contactAtStop}, updates ${table6.updates}, commit ${table6.commit}; table command ${table.command}; ` +
      `table carries a commit of its own: ${"commit" in table || "run" in table}`,
  );
  check("5", "table.json inputs equal the files' sizes and SHA-256", ok, evidence.join(" || "));
}

// ------------------------------------------------------------------------------------------
// 6. Protocol items 1 to 5 in the records.
const RADIUS_SITES = (radius) => {
  const site = Math.sqrt(3) / 2;
  return (4 * Math.PI * radius * radius * radius) / (3 * site);
};
for (const arm of ARMS) {
  const run = records[arm];
  const problems = [];
  const want = (path, actual, expected) => {
    if (actual !== expected) problems.push(`${path} ${S(actual)} (expected ${S(expected)})`);
  };
  want("schema", run.schema, "phase10-known-answer-growth-v1");
  want("label", run.label, "numerics verification");
  want("following", run.following, "following an unmatched (iii)");
  want("arm", run.arm, arm);
  want("purpose", run.purpose, "run");
  if (firstDifference(run.hooks, ["testMode", "testAlphaOverride", "testExtraSeedSites"]) !== null) problems.push(`hooks ${JSON.stringify(run.hooks)}`);
  const conditions = {
    surfacePolicy: POLICY[arm],
    tempC: -15,
    sigmaInfinity: 0.01,
    dxUm: 0.35,
    pressurePa: 101325,
    relaxTol: 1e-9,
    divTol: 1e-7,
    rngSeed: 1,
    noiseEpsilon: 0,
    alphaHKConstant: 0.1,
    relaxMaxSweeps: 200000,
  };
  const conditionDiff = firstDifference(run.conditions, conditions);
  if (conditionDiff !== null) problems.push(`conditions ${conditionDiff}`);
  want("domain.kind", run.domain.kind, "hexPrism");
  want("domain.farField", run.domain.farField, "dirichlet");
  want("domain.extent", run.domain.extent, 40);
  want("domain.cells", run.domain.cells, 81);
  want("domain.activeCells", run.domain.activeCells, 398601);
  want("activeCells formula (3*40^2+3*40+1)*81", (3 * 40 * 40 + 3 * 40 + 1) * 81, 398601);
  want("domain.cavity.referenceRow", run.domain.cavity.referenceRow, "k1-ball12-a0p1");
  want("domain.cavity.cavityRadiusCells", run.domain.cavity.cavityRadiusCells, 39.93520486544772);
  if (firstDifference(run.startShape, { kind: "ball", radiusCells: 6, sites: 1027 }) !== null) problems.push(`startShape ${JSON.stringify(run.startShape)}`);
  want("stopMass", run.stopMass, STOP_MASS);
  want("steppingMode", run.steppingMode, "event");
  want("relaxationMode", run.relaxationMode, "accelerated");
  want("boundaryZeroCrossing", run.boundaryZeroCrossing, "throw");
  want("cflFill", run.cflFill, "not-applicable");
  for (const count of ["zeroTimeTopologyUpdates", "farFieldUpdates", "zeroCrossingCompletions"]) {
    if (!Number.isInteger(run[count])) problems.push(`${count} missing or not an integer (${S(run[count])})`);
  }
  want("start.tick", run.start.tick, 0);
  want("start.simTimeSeconds", run.start.simTimeSeconds, 0);
  want("start.attachedSites", run.start.attachedSites, 1027);
  want("start.mass", run.start.mass, 1027);
  // Row kinds against the three counts; time and D6h flags.
  const kind = col(run, "kind");
  const kinds = {};
  for (const row of run.rows) kinds[row[kind]] = (kinds[row[kind]] ?? 0) + 1;
  want("topology rows vs zeroTimeTopologyUpdates", kinds.topology ?? 0, run.zeroTimeTopologyUpdates);
  want("far-field rows vs farFieldUpdates", kinds["far-field"] ?? 0, run.farFieldUpdates);
  want("fill-cfl rows", kinds["fill-cfl"] ?? 0, 0);
  const allBatchD6h = run.rows.every((row) => row[col(run, "batchD6h")] === true);
  const allReadoutsD6h = run.readouts.every((readout) => readout.d6hInvariant === true);
  // Groups (R-i1) recounted from the rows: an update attaches cells iff attachedSites rises (the
  // solver never detaches; lastAttached is exactly the update's attachments).
  const attached = col(run, "attachedSites");
  const time = col(run, "simTimeSeconds");
  let groupTimes = 0;
  let lastGroupTime = null;
  let before = run.start.attachedSites;
  let decreases = 0;
  for (const row of run.rows) {
    if (row[attached] < before) decreases++;
    if (row[attached] > before && lastGroupTime !== row[time]) {
      groupTimes++;
      lastGroupTime = row[time];
    }
    before = row[attached];
  }
  const lastTime = run.rows.at(-1)[time];
  const groups = groupTimes - (lastGroupTime === lastTime ? 1 : 0);
  want("groupsComplete recounted from rows", groups, run.groupsComplete);
  want("attachedSites decreases", decreases, 0);
  // Readouts R9/R12/R15: after the first row whose mass reaches the sphere mass of that radius.
  const mass = col(run, "mass");
  const readoutNotes = [];
  for (const radius of [9, 12, 15]) {
    const readout = run.readouts.find((item) => item.at === `R${radius}`);
    const threshold = RADIUS_SITES(radius);
    const first = run.rows.findIndex((row) => row[mass] >= threshold);
    const row = run.rows[first];
    const ok =
      readout !== undefined &&
      readout.afterRow === first &&
      readout.mass === row[mass] &&
      readout.attachedSites === row[attached] &&
      readout.boundaryCells === row[col(run, "boundaryCells")];
    if (!ok) problems.push(`readout R${radius}: afterRow ${readout?.afterRow}, first row reaching ${S(threshold)} is ${first}`);
    readoutNotes.push(`R${radius} afterRow ${readout?.afterRow} = first row with m >= ${S(threshold)} (${first})`);
  }
  check(
    `6-${arm}`,
    `${arm}: record against protocol items 1 to 5`,
    problems.length === 0,
    `${problems.length === 0 ? "no deviation" : problems.join("; ")}; conditions ${JSON.stringify(run.conditions)}; hooks ${JSON.stringify(run.hooks)}; ` +
      `modes ${run.steppingMode}/${run.relaxationMode}/${run.boundaryZeroCrossing}, cflFill ${run.cflFill}; counts ${run.zeroTimeTopologyUpdates}/${run.farFieldUpdates}/${run.zeroCrossingCompletions}; ` +
      `row kinds ${JSON.stringify(kinds)}; groups recounted ${groups} vs record ${run.groupsComplete}; every batchD6h ${allBatchD6h}; every readout d6hInvariant ${allReadoutsD6h}; ${readoutNotes.join("; ")}`,
  );
}

const output = { generatedBy: "check-provenance.mjs", node: process.version, results, stopFacts };
writeFileSync(join(HERE, MUTATION === null ? "check-provenance.result.json" : `negative-control.${MUTATION}.json`), `${JSON.stringify(output, null, 1)}\n`);
const failed = results.filter((item) => !item.passed);
console.log(`\n${results.length} checks, ${failed.length} failed${failed.length ? `: ${failed.map((item) => item.id).join(", ")}` : ""}`);

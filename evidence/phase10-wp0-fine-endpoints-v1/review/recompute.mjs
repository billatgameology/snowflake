import fs from "node:fs";
const R = "C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432/";
const OUT = "C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/wp0/recompute/own-results.json";
const J = (p) => JSON.parse(fs.readFileSync(R + p, "utf8"));
const readout = J("out/phase10-wp0-closeout/readout/campaign-readout.json");
const an = J("out/phase10-wp0-closeout/analysis/c-operands.json");
const recov = J("evidence/warm-switch-analysis-2026-11-11/recovered-state/summary.json");

const ids = {
  W3: "gd21-bld-w1-t4p5-c025-early5-w3", W4: "gd21-bld-w2-t4p5-w4-early5",
  "h1-w6": "cf11-hil-c-h1-w6-s5", "h1-w8": "cf11-hil-c-h1-w8-s5",
  "h3-w6": "cf11-hil-c-h3-w6-s5", "h3-w8": "cf11-hil-c-h3-w8-s5",
};
const thick = { W3: 1, W4: 1, "h1-w6": 1, "h1-w8": 1, "h3-w6": 3, "h3-w8": 3 };
const T_common_group = an.groups[0].commonTerminalTimeSeconds;
const T_common_own = Math.min(...an.rows.map((r) => r.analysis.result.simTimeSeconds));
const out = { T_common: T_common_group, T_common_ownMinOfResults: T_common_own, operands: {}, readoutAnalyzerCommonTimes: {} };

for (const [name, id] of Object.entries(ids)) {
  const row = an.rows.find((r) => r.rowId === id);
  const a = row.analysis;
  out.readoutAnalyzerCommonTimes[name] = a.commonTimeSeconds;
  const frameBy = (c) => a.frames.find((f) => f.cycle === c);
  const bh = a.basalWidthHistory;
  const switchCycle = bh.boundaryFrameCycle;
  const sf = frameBy(switchCycle);
  const offs = Math.floor(thick[name] / 2) + 1;
  const siteCount = sf.geometry.probe.siteCount;
  const occCount = sf.geometry.layers.filter((l) => l.offset === offs || l.offset === -offs).map((l) => l.probeOccupiedCount);
  const F_occ_analyzer = occCount.reduce((x, y) => x + y, 0) / (2 * siteCount);
  const o = { switchCycle, switchSimTimeSeconds: sf.simTimeSeconds, probeSites: siteCount, offsetsUsed: [-offs, offs], probeOccupiedCounts: occCount, F_occ_analyzer };
  // fill
  if (name.startsWith("h")) {
    const ro = readout.rows.find((r) => r.rowId === id);
    const w = ro.retainedObservations.labels.find((l) => l.label === "width-last-active");
    const st = ro.retainedObservations.states.find((s) => s.source.directory === w.states[1].directory);
    o.readoutStateTick = st.tick; o.readoutStateTime = st.simTimeSeconds;
    o.status = ro.status; o.stopReason = ro.stopReason;
    o.F_occ_readout = st.centralAttachedCount / st.centralCells.length;
    o.F_occ_readout_fromCells = st.centralCells.filter((c) => c.attached).length / st.centralCells.length;
    o.centralCellCount = st.centralCells.length;
    const vals = st.centralCells.map((c) => (c.attached ? 1 : c.fill));
    o.F_fill_switch = vals.reduce((x, y) => x + y, 0) / vals.length;
    const un = st.centralCells.filter((c) => !c.attached).map((c) => c.fill);
    o.unattachedFill = un.length ? { min: Math.min(...un), max: Math.max(...un), mean: un.reduce((x, y) => x + y, 0) / un.length, n: un.length } : null;
    o.switchTickAgree = st.tick === switchCycle;
    o.F_occ_agree = o.F_occ_readout === F_occ_analyzer;
    o.terminalLabelTick = ro.retainedObservations.labels.find((l) => l.label === "terminal").states[0].tick;
    o.readoutTerminalCycle = ro.reconstruction.terminal.cycle;
  } else {
    const rr = recov.rows.find((r) => r.id === id);
    const st = rr.states[0];
    o.recoveredTick = st.tick; o.recoveredTime = st.simTimeSeconds;
    o.patchCells = st.patch.length;
    const vals = st.patch.map((c) => (c.attached ? 1 : c.fill));
    o.F_fill_switch = vals.reduce((x, y) => x + y, 0) / vals.length;
    o.patchAttached = st.patch.filter((c) => c.attached).length;
    o.F_occ_recovered = o.patchAttached / st.patch.length;
    o.F_occ_agree = o.F_occ_recovered === F_occ_analyzer;
    o.switchTickAgree = st.tick === switchCycle;
  }
  o.F_occ_switch = F_occ_analyzer;
  o.F_occ_attachedOverSites = F_occ_analyzer;
  // D_size
  const ss = a.sizeSelections.find((s) => Math.abs(s.targetCenterSpanUm - 9.8) < 1e-9);
  const fs_ = frameBy(ss.selectedCycle);
  o.commonSizeCycle = ss.selectedCycle; o.exactTarget = ss.exactTarget; o.actualCenterSpanUm = ss.actualCenterSpanUm;
  o.D_size = fs_.enclosureWitnesses.maxStraightOpenDepthBelowAxialEnvelopeUm;
  // D_age
  const pt = a.physicalTimeSelections.find((s) => s.fraction === 1);
  o.ageRequestedTime = pt.requestedTimeSeconds;
  o.ageRequestMatchesTcommon = pt.requestedTimeSeconds === T_common_group;
  o.ageAtOrBeforeCycle = pt.atOrBefore.cycle; o.ageAtOrBeforeTime = pt.atOrBefore.simTimeSeconds;
  o.ageNextEvent = pt.nextEvent ? pt.nextEvent.cycle : null;
  const fa = frameBy(pt.atOrBefore.cycle);
  o.D_age = fa.enclosureWitnesses.maxStraightOpenDepthBelowAxialEnvelopeUm;
  if (pt.nextEvent) { const fn = frameBy(pt.nextEvent.cycle); o.D_age_nextEvent = fn ? fn.enclosureWitnesses.maxStraightOpenDepthBelowAxialEnvelopeUm : "no-frame"; }
  // quarters
  o.quarters = a.physicalTimeSelections.map((s) => ({ f: s.fraction, cycle: s.atOrBefore.cycle, D: frameBy(s.atOrBefore.cycle)?.enclosureWitnesses.maxStraightOpenDepthBelowAxialEnvelopeUm }));
  // survival
  const orig = bh.originalOpeningIntervals;
  o.originalIntervals = orig.length;
  o.survivingAtStop = orig.filter((x) => x.endExclusive === null).length;
  o.survivalReading = o.survivingAtStop >= 1 ? "survives" : "lost";
  o.terminalCycle = a.result.cycles; o.terminalSimTimeSeconds = a.result.simTimeSeconds;
  out.operands[name] = o;
}

const sign = (v) => (v > 0 ? "same" : v === 0 ? "none" : "opposite");
const reading = (fs3) => (fs3.every((x) => x === "same") ? "same direction" : fs3.some((x) => x === "opposite") ? "opposite" : "partial");
const O = out.operands;
function faces(nar, wid) {
  const dF = O[wid].F_fill_switch - O[nar].F_fill_switch;
  const dS = O[nar].D_size - O[wid].D_size;
  const dA = O[nar].D_age - O[wid].D_age;
  const rd = [sign(dF), sign(dS), sign(dA)];
  return { deltaF: dF, deltaS: dS, deltaA: dA, readings: rd, thicknessReading: reading(rd) };
}
out.coarse = faces("W3", "W4");
out.coarseDirectionAtTcommonOK = O.W3.D_age > O.W4.D_age;
out.thickness = { h1: faces("h1-w6", "h1-w8"), h3: faces("h3-w6", "h3-w8") };
// negative controls
out.negControls = { swapped: faces("W4", "W3").readings, self: faces("h1-w6", "h1-w6").readings };
const split = (t) => O[`${t}-w6`].survivalReading === "survives" && O[`${t}-w8`].survivalReading !== "survives";
out.binarySplit = { h1: split("h1"), h3: split("h3"), coarse: O.W3.survivalReading === "survives" && O.W4.survivalReading !== "survives" };
out.binarySplitReproducedBoth = out.binarySplit.h1 && out.binarySplit.h3;
out.binarySplitReproducedNeither = !out.binarySplit.h1 && !out.binarySplit.h3;
const rs = [out.thickness.h1.thicknessReading, out.thickness.h3.thicknessReading];
out.verdict = rs.every((x) => x === "same direction") ? "met" : rs.some((x) => x === "opposite" || x === "partial") ? "missed" : "incomplete";
out.marks = { F78_true: out.verdict === "met", F79_true: out.binarySplitReproducedNeither };
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));

import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { namedBatchRows } from "../src/hil-bld-batch-roster.ts";
import { FRONT_FORECAST_ROWS, HIL_FRONT_FORECAST_NOV26, FRONT_OBSERVATIONS, type FrontForecastEntry } from "../src/hil-front-forecast-nov26-roster.ts";
import { scoreFrontPair } from "../src/hil-front-forecast-score.ts";
import { runFrontForecastWorker } from "../src/hil-front-forecast-worker.ts";
import { runPostPhase10DiscoveryRow, POST_PHASE10_SMOKE_ROWS } from "../src/post-phase10-discovery.ts";

const roots: string[] = [];
const temp = () => { const dir = mkdtempSync(resolve(tmpdir(), "vcc-front-forecast-")); roots.push(dir); return dir; };
afterEach(() => { for (const dir of roots.splice(0)) rmSync(dir, { recursive: true, force: true }); });
const sha = (value: Uint8Array) => createHash("sha256").update(value).digest("hex");
const read = (file: string) => JSON.parse(readFileSync(file, "utf8"));
const scientificEvents = (dir: string) => readFileSync(resolve(dir, "events.jsonl"), "utf8").trimEnd().split("\n")
  .map(line => { const { rssBytes, ...science } = JSON.parse(line); return science; });
function latest(dir: string) {
  const pointer = read(resolve(dir, "resume/latest.json"));
  const gen = resolve(dir, "resume", pointer.current.directory);
  return { pointer, manifest: read(resolve(gen, "manifest.json")), solver: sha(readFileSync(resolve(gen, "solver.bin"))) };
}
function witness(): FrontForecastEntry {
  return { ...FRONT_FORECAST_ROWS[0], forecastPauseAfterCycles: 3, row: {
    ...POST_PHASE10_SMOKE_ROWS[0], id: "front-stage-witness", maxSteps: 8, targetExtent: 9,
    experimentalBasalWidthCells: 3, experimentalBasalWidthHistory: { mode: "early-only", cutoffSeconds: .001 },
    spatialSampleExtents: [3, 5, 7],
  } };
}

describe("registered HIL attachment forecast", () => {
  it("dispatches the thirteen unique operands on HIL, with nine pauses and the named axis captures", () => {
    expect(namedBatchRows(HIL_FRONT_FORECAST_NOV26, "HIL")).toHaveLength(13);
    expect(() => namedBatchRows(HIL_FRONT_FORECAST_NOV26, "BLD")).toThrow();
    expect(new Set(FRONT_FORECAST_ROWS.map(e => e.row.id)).size).toBe(13);
    const a = FRONT_FORECAST_ROWS.filter(e => e.block === "A");
    expect(a).toHaveLength(9);
    for (const e of a) {
      expect(e.forecastPauseAfterCycles).toBe(({ [0.025]:218, [0.0125]:434, [0.00625]:868 })[e.row.cflFill]);
      expect(e.row).toMatchObject({ dimsN:64, dxUm:.35, targetExtent:29, seedRadius:2, sigmaInfinity:.003375 });
    }
    const b = FRONT_FORECAST_ROWS.filter(e => e.block === "B");
    expect(b.map(e => [e.row.pressurePa,e.row.cflFill])).toEqual([[101325,.00625],[50662.5,.00625],[75993.75,.0125],[75993.75,.00625]]);
    expect(b.every(e => e.forecastPauseAfterCycles === null)).toBe(true);
    expect(FRONT_OBSERVATIONS.centralAttachments).toEqual({maxHexRadiusCells:1,
      absoluteZOffsets:Array.from({length:28},(_,i)=>i+1),retainBoundary:true});
  });

  it("keeps all ties after integer rounding, including sites having different real-valued times", () => {
    const a = new Uint8Array([0,0,0,0,1]);
    const before = { tick:1,simTimeSeconds:1,a,f:new Float64Array([.5,.125,.75,.99,1]) };
    const after = { tick:2,simTimeSeconds:2,a,f:new Float64Array([.625,.375,.8125,.99,1]) };
    const scored = scoreFrontPair(before,after);
    expect(scored.candidates).toHaveLength(3);
    expect(scored.prediction).toEqual({ additionalUpdates:3,indices:[0,1,2],group:"other-or-mixed",
      highestFillIndices:[2],highestGainIndices:[1] });
    expect(scoreFrontPair(before,{...after,a:new Uint8Array([0,0,0,1,1])}).unavailable).toBe("occupancy-changed-across-pair");
    expect(scoreFrontPair(before,{...after,f:before.f}).unavailable).toBe("no-positive-gain");
    expect(scoreFrontPair(after,{...before,tick:3,simTimeSeconds:3}).unavailable).toBe("nonfinite-input-or-decreasing-fill");
  });

  it("resumes a real row across both sides of forecast publication, validating before any further update", () => {
    const entry = witness(), baseline = temp(), dir = temp();
    const full = runPostPhase10DiscoveryRow(entry.row, baseline, { checkpoint:"create",retainedObservations:FRONT_OBSERVATIONS });
    expect(full.stopReason).toBe("step-cap"); expect(full.integrityErrors).toEqual([]);
    const receiptPath = resolve(dir, "forecast/receipt.json"), ptrPath = resolve(dir, "resume/latest.json");
    expect(() => runFrontForecastWorker(entry,dir,"create",{ beforePublish:() => { throw Error("interrupt-before"); } })).toThrow("interrupt-before");
    expect(latest(dir).manifest.tick).toBe(3);
    expect(existsSync(receiptPath)).toBe(false);
    expect(() => runFrontForecastWorker(entry,dir,"resume",{ afterPublish:() => { throw Error("interrupt-after"); } })).toThrow("interrupt-after");
    const receipt = read(receiptPath), receiptBytes = readFileSync(receiptPath), stage = latest(dir);
    expect(scientificEvents(dir)).toHaveLength(3); expect(stage.manifest.tick).toBe(3);
    expect(receipt.report).toMatchObject({ rowId:entry.row.id,stage:3,scope:"secondary-other-stage",
      history:{switchCycle:1,geometry:"different-path"},score:{unavailable:null} });
    expect(receipt.report.states.map((s: {tick:number})=>s.tick)).toEqual([2,3]);
    expect(receipt.report.score.candidates.length).toBeGreaterThan(0);
    expect(receipt.report.score.prediction.indices.length).toBeGreaterThan(0);
    expect(readFileSync(resolve(dir,"forecast/events-through-stage.jsonl"))).toEqual(readFileSync(resolve(dir,"events.jsonl")));
    writeFileSync(ptrPath,JSON.stringify({...stage.pointer,current:stage.pointer.previous,previous:null}));
    expect(() => runFrontForecastWorker(entry,dir,"resume")).toThrow("rollback");
    writeFileSync(ptrPath,JSON.stringify(stage.pointer));
    const done = runFrontForecastWorker(entry,dir,"resume");
    expect(done.stopReason).toBe(full.stopReason); expect(done.integrityErrors).toEqual([]);
    expect(scientificEvents(dir)).toEqual(scientificEvents(baseline));
    expect(latest(dir).solver).toBe(latest(baseline).solver);
    expect(runFrontForecastWorker(entry,dir,"resume").cycles).toBe(8);
    expect(readFileSync(receiptPath)).toEqual(receiptBytes);
    expect(existsSync(resolve(dir,"resume",stage.pointer.current.directory))).toBe(false);
    for (const s of receipt.report.states) expect(sha(readFileSync(resolve(dir,s.directory,"solver.bin")))).toBe(s.solver.sha256);
    renameSync(resolve(dir,"forecast"),resolve(dir,"original-forecast"));
    expect(() => runFrontForecastWorker(entry,dir,"resume")).toThrow("cannot issue retrospectively");
    renameSync(resolve(dir,"original-forecast"),resolve(dir,"forecast"));
    receipt.report.score.prediction.indices = [];
    writeFileSync(receiptPath,JSON.stringify(receipt));
    expect(() => runFrontForecastWorker(entry,dir,"resume")).toThrow("published forecast differs");
    expect(latest(dir).manifest.tick).toBe(8);
  });

  it("records a terminal case that never reached the forecast stage", () => {
    const dir=temp(),entry=witness();
    const result=runFrontForecastWorker({...entry,forecastPauseAfterCycles:12},dir,"create");
    expect(result.stopReason).toBe("step-cap");
    expect(read(resolve(dir,"forecast-stage-unavailable.json"))).toEqual({
      rowId:entry.row.id,stage:12,completedCycles:8,stopReason:"step-cap" });
    expect(existsSync(resolve(dir,"forecast"))).toBe(false);
  });
});

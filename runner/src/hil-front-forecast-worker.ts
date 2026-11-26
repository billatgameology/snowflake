import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync, renameSync, statSync, writeFileSync } from "node:fs";
import { hostname } from "node:os";
import { resolve } from "node:path";
import { decodeDiscoveryResumeCheckpoint, domainCenter, takeDecodedDiscoveryResumeCheckpoint } from "@vcc/core";
import { DiscoveryRetainedObservationStore, type DiscoveryRetainedObservations,
  type DiscoveryRetainedStateReference } from "./discovery-retained-observations.ts";
import { batchGitHead } from "./hil-bld-batch-execution.ts";
import { FRONT_OBSERVATIONS, type FrontForecastEntry } from "./hil-front-forecast-nov26-roster.ts";
import { frontDigest, scoreFrontPair, stageHistory } from "./hil-front-forecast-score.ts";
import { type DiscoveryRow, type DiscoveryTerminalResult, withCheckpointedDiscoveryRow } from "./post-phase10-discovery.ts";

interface Digest { bytes: number; sha256: string }
interface GenerationRef { directory: string; manifestSha256: string }
interface Manifest {
  tick: number; solver: Digest; eventPrefix: Digest;
  binding: { row: DiscoveryRow; gitHead: string; node: string; v8: string; hostname: string };
  runner: { terminalStopReason: string | null };
}
const json = (value: unknown) => JSON.stringify(value, null, 2) + "\n";
function manifestAt(path: string, expectedDigest: string, row: DiscoveryRow, head: string): Manifest {
  const bytes = readFileSync(path);
  assert.equal(frontDigest(bytes), expectedDigest, "forecast generation manifest hash");
  const m = JSON.parse(bytes.toString()) as Manifest;
  assert.deepEqual(m.binding.row, row, "forecast generation row");
  assert.equal(m.binding.gitHead, head, "forecast generation source");
  assert.equal(m.binding.hostname, hostname(), "forecast generation host");
  assert.equal(m.binding.node, process.version); assert.equal(m.binding.v8, process.versions.v8);
  return m;
}
function latest(dir: string, row: DiscoveryRow, head: string) {
  const path = resolve(dir, "resume/latest.json");
  if (!existsSync(path)) return null;
  const { current, previous } = JSON.parse(readFileSync(path, "utf8")) as {
    current: GenerationRef; previous: GenerationRef | null;
  };
  const manifest = manifestAt(resolve(dir, "resume", current.directory, "manifest.json"), current.manifestSha256, row, head);
  return { current, previous, manifest };
}
function readPrefix(path: string, expected: Digest) {
  assert(Number.isSafeInteger(expected.bytes) && expected.bytes >= 0 && statSync(path).size >= expected.bytes);
  const bytes = Buffer.alloc(expected.bytes), fd = openSync(path, "r");
  try {
    let offset = 0;
    while (offset < bytes.length) {
      const n = readSync(fd, bytes, offset, bytes.length - offset, offset);
      assert(n > 0, "truncated forecast event prefix"); offset += n;
    }
  } finally { closeSync(fd); }
  assert.equal(frontDigest(bytes), expected.sha256, "forecast event prefix hash");
  return bytes;
}
interface ForecastHooks {
  /** Test interruption at either side of the atomic forecast-directory rename. */
  beforePublish?: () => void;
  afterPublish?: () => void;
  heartbeat?: (message: string) => void;
}

function issueOrVerify(directory: string, row: DiscoveryRow, stage: number, head: string,
  observations: DiscoveryRetainedObservations, hooks: ForecastHooks) {
  const pointer = latest(directory, row, head);
  assert(pointer && pointer.manifest.tick >= stage, "forecast stage not reached");
  const dest = resolve(directory, "forecast"), issued = existsSync(dest);
  if (!issued && pointer.manifest.tick > stage) throw new Error("past forecast stage without a published receipt; cannot issue retrospectively");
  const eventPath = resolve(directory, "events.jsonl");
  if (!issued) assert.equal(statSync(eventPath).size, pointer.manifest.eventPrefix.bytes, "uncommitted events beyond forecast stage");
  const dims = { nx: row.dimsN, ny: row.dimsN, nz: row.dimsN };
  const store = new DiscoveryRetainedObservationStore(directory, row, observations, domainCenter(dims));
  const states = [stage - 1, stage].map(tick => {
    if (issued) assert(existsSync(resolve(directory, "captures/generations", `tick-${tick}`)), "published forecast input lost");
    return store.retainGeneration(tick);
  });
  if (pointer.manifest.tick === stage) {
    assert.equal(states[0].manifestSha256, pointer.previous?.manifestSha256, "forecast previous generation disagrees with active stage");
    assert.equal(states[1].manifestSha256, pointer.current.manifestSha256, "forecast current generation disagrees with active stage");
  }
  const get = (ref: DiscoveryRetainedStateReference) => {
    const dir = resolve(directory, ref.directory);
    const m = manifestAt(resolve(dir, "manifest.json"), ref.manifestSha256, row, head);
    assert.equal(m.tick, ref.tick); assert.deepEqual(m.solver, ref.solver);
    const bytes = readFileSync(resolve(dir, "solver.bin"));
    assert.equal(bytes.length, ref.solver.bytes); assert.equal(frontDigest(bytes), ref.solver.sha256);
    const state = takeDecodedDiscoveryResumeCheckpoint(decodeDiscoveryResumeCheckpoint(bytes));
    assert.equal(state.tick, ref.tick); assert.equal(state.simTimeSeconds, ref.simTimeSeconds);
    return { m, state };
  };
  const [before, after] = states.map(get);
  const bytes = readPrefix(eventPath, after.m.eventPrefix);
  assert.equal(frontDigest(bytes.subarray(0, before.m.eventPrefix.bytes)), before.m.eventPrefix.sha256);
  const history = stageHistory(row, before.state, after.state, bytes);
  const score = scoreFrontPair(before.state, after.state);
  const scope = score.unavailable !== null ? "unavailable" : history.geometry === "reference-geometry-and-order"
    ? "primary-historical-order" : "secondary-other-stage";
  const lateFateForecast = scope !== "primary-historical-order" ? null :
    score.prediction?.group === "lateral24" ? "all-originals-close" :
    score.prediction?.group === "axial12" ? "an-original-survives" : null;
  const report = { schema: "hil-front-forecast-v1", rowId: row.id, producer: head, stage,
    states, eventPrefix: { path: "events-through-stage.jsonl", ...after.m.eventPrefix }, history, scope, score, lateFateForecast };
  if (issued) {
    const receipt = JSON.parse(readFileSync(resolve(dest, "receipt.json"), "utf8")) as { issuedAtUtc: string; report: unknown };
    assert(Number.isFinite(Date.parse(receipt.issuedAtUtc)), "invalid forecast issue time");
    assert.deepEqual(receipt.report, report, "published forecast differs from its stage inputs");
    assert.deepEqual(readFileSync(resolve(dest, report.eventPrefix.path)), bytes, "retained forecast prefix mismatch");
    return;
  }
  const pending = resolve(directory, `pending-forecast-${randomUUID()}`);
  mkdirSync(pending);
  writeFileSync(resolve(pending, report.eventPrefix.path), bytes, { flag: "wx", flush: true });
  writeFileSync(resolve(pending, "receipt.json"), json({ issuedAtUtc: new Date().toISOString(), report }), { flag: "wx", flush: true });
  hooks.beforePublish?.();
  renameSync(pending, dest);
  hooks.afterPublish?.();
}

/** Publication takes place under one exclusive row lease, between scientific invocations. */
export function runFrontForecastWorker(entry: FrontForecastEntry, directory: string, mode: "create" | "resume",
  hooks: ForecastHooks = {}, observations = FRONT_OBSERVATIONS): DiscoveryTerminalResult {
  const { row, forecastPauseAfterCycles: stage } = entry;
  const options = { retainedObservations: observations, heartbeat: hooks.heartbeat };
  return withCheckpointedDiscoveryRow(row, directory, run => {
    if (stage === null) return run({ ...options, checkpoint: mode });
    const head = batchGitHead(), current = latest(directory, row, head);
    if (mode === "create" && current !== null) throw new Error("forecast row already has a checkpoint");
    const issued = existsSync(resolve(directory, "forecast"));
    if (issued && (current === null || current.manifest.tick < stage)) throw new Error("checkpoint rollback precedes published forecast");
    if (current === null || current.manifest.tick < stage || (current.manifest.tick === stage && current.manifest.runner.terminalStopReason !== null)) {
      const stopped = run({ ...options, checkpoint: mode, pauseAfterCycles: stage });
      if (stopped.stopReason !== "checkpoint-pause") {
        // Error exits may be retried from their committed prefix; the result itself binds their disposition.
        if (stopped.stopReason !== "solver-error" && stopped.stopReason !== "unconverged") {
          const path = resolve(directory, "forecast-stage-unavailable.json");
          const unavailable = { rowId: row.id, stage, completedCycles: stopped.cycles, stopReason: stopped.stopReason };
          if (existsSync(path)) assert.deepEqual(JSON.parse(readFileSync(path, "utf8")), unavailable);
          else {
            const pending = resolve(directory, `pending-unavailable-${randomUUID()}.json`);
            writeFileSync(pending, json(unavailable), { flag: "wx", flush: true });
            renameSync(pending, path);
          }
        }
        return stopped;
      }
    }
    issueOrVerify(directory, row, stage, head, observations, hooks);
    return run({ ...options, checkpoint: "resume" });
  });
}

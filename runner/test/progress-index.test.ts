import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const REPO = fileURLToPath(new URL("../..", import.meta.url));
const PROGRESS = resolve(REPO, "docs", "PROGRESS.md");
const HANDOFF = resolve(REPO, "docs", "HANDOFF.md");
const ARCHIVE = resolve(REPO, "docs", "progress-history-through-2026-08-02.md");
const HOUSEKEEPING_HISTORY = resolve(REPO, "docs", "progress-history-through-2026-10-07.md");
const HOUSEKEEPING_MARKER = "<!-- BEGIN EXACT PRE-HOUSEKEEPING PROGRESS BODY -->\n";
const HOUSEKEEPING_BODY_BYTES = 156_106;
const HOUSEKEEPING_BODY_SHA256 = "9ae658394425a8e04caeb8509b01319f8400d10dde79a76c72fa05088b134340";
const PHASE_HISTORY = resolve(REPO, "docs", "progress-history-phases-6-8-9.md");
const STATE_PLANS = [
  resolve(REPO, "docs", "plans", "phase-6-science-first-completion.md"),
  resolve(REPO, "docs", "plans", "phase-8-what-is-real.md"),
  resolve(REPO, "docs", "plans", "phase-8-measurement-corpus.md"),
  resolve(REPO, "docs", "plans", "phase-9-execution.md"),
  resolve(REPO, "docs", "plans", "phase-10-evidence-verification-execution.md"),
];
const ARCHIVE_MARKER = "<!-- BEGIN EXACT PRE-COMPACTION PROGRESS BODY -->\n";
const ARCHIVED_BODY_BYTES = 191_859;
const ARCHIVED_BODY_SHA256 = "2550319a3ac5d528c111875242419de91d2ed9b34f245f7a0364ede8b323f955";
const FORBIDDEN_SEQUENCING = [
  "Phase 7 waits for Phase 6",
  "Begins only after Phase 6 closes",
  "none may start before Phase 6 WP8",
  "Phase 8 waits for Phase 6",
  "No Phase 8 action remains",
  "### Phase 8 lane — complete",
  "Then freeze the source set and run the two zero-addition rounds",
  "Phase 9 remains unchartered",
  "Phase 9 is unauthorized",
  "maker adoption decision next",
  "### Phase 9 resume point — integrate the bounded all-no-pass tranche",
  "maker selected Options A + B (2026-08-20)",
  "No execution plan is currently active.",
  "### Phase 10 — planning complete; maker package selection pending",
  "Nothing is selected.",
  "left S0 governance as the next prerequisite",
  "### Phase 10 — execute A-I from the clean implementation freeze",
  "all three future A-I inputs remain absent",
  "the exact A-I observation is next",
  "No valid A-I or C0 packet has run",
  "run the exact A-I observation/decision/review sequence",
];
const PHASE8_STATUS_LINE =
  "- **Phase 8 is COMPLETE (Phase 8A 2026-08-10; Phase 8B 2026-08-12).**";
const PHASE9_STATUS_LINE =
  "- **Phase 9 is COMPLETE (development-only, 2026-08-13).**";
const PHASE10_STATUS_LINE =
  "- **Phase 10 is COMPLETE (complete-negative, 2026-08-25).** The maker accepted the candidate plan's";
const PHASE8_GATE_PREFIX = "| 8 | **Complete (8A + 8B)** |";
const PHASE7_GATE_PREFIX = "| 7 | Not started; independently eligible |";
const PHASE9_GATE_PREFIX = "| 9 | **Complete (development-only)** |";
const PHASE10_GATE_PREFIX = "| 10 | **Complete (negative package; B refusal; C0V incomplete/NO-PASS)** |";
const CONTRADICTORY_STATE_PATTERNS = [
  /Phase 8B (?:is |remains )?(?:active|incomplete|pending)\b/iu,
  /Phase 8B.*\b(?:may|can|will|must) (?:rewrite|mutate|replace|overwrite)\b.*\b(?:8A|v1|phase8-target-book)\b/iu,
  /Phase 7 (?:is(?: now)?|becomes) (?:active|started|complete|completed|done|closed)\b/iu,
  /Phase 9 is (?:active|incomplete|pending|ongoing)\b/iu,
  /Phase 9 (?:may|can|will|does) grant\b.*\bvalidation\b/iu,
  /Phase 9 (?:has|contains|uses) [1-9][0-9]* held[- ]out rows?\b/iu,
  /Phase 9 (?:may|can|will) (?:use|run on)\b.*\bWindows Phase 6\b/iu,
  /Phase 9 (?:may|can|will) score\b.*\bbefore S0B\b/iu,
  /Phase 6 (?:is|remains) (?:active|incomplete|pending)\b/iu,
  /Phase 10 (?:is|remains|stays) (?:active|open|ongoing)\b/iu,
  /ladder is executing\b/iu,
  /pending ladder verdict\b/iu,
];
const ARCHIVED_BODY_LF_BYTES = 190_074;
const ARCHIVED_BODY_LF_SHA256 = "9f7ee2ad0a7773740b8aff111b16aad236fb9555f7ae0cd861714681103b4a9d";

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function countExactLine(text: string, heading: string): number {
  return text.split(/\r?\n/u).filter((line) => line === heading).length;
}

function housekeepingBody(): Buffer {
  const archive = readFileSync(HOUSEKEEPING_HISTORY);
  const marker = Buffer.from(HOUSEKEEPING_MARKER);
  const offset = archive.indexOf(marker);
  if (offset < 0 || archive.indexOf(marker, offset + marker.length) !== -1) {
    throw new Error("housekeeping archive marker is missing or duplicated");
  }
  return archive.subarray(offset + marker.length);
}

function currentIndexErrors(text: string): string[] {
  const errors: string[] = [];
  const lines = text.split(/\r?\n/u);
  const updatedLines = lines.filter((line) => line.startsWith("- **Last updated:**"));
  const updatedDate = updatedLines[0]?.match(/^- \*\*Last updated:\*\* (\d{4}-\d{2}-\d{2})(?:\s|$)/u)?.[1];
  const parsedDate = updatedDate === undefined ? NaN : Date.parse(`${updatedDate}T00:00:00Z`);
  if (updatedLines.length !== 1 || !Number.isFinite(parsedDate)
    || new Date(parsedDate).toISOString().slice(0, 10) !== updatedDate) {
    errors.push("expected exactly one valid ISO Last updated date");
  }
  for (const phrase of [
    "Phase 6 is COMPLETE (2026-08-20)",
    "Phase 8 is COMPLETE (Phase 8A 2026-08-10; Phase 8B 2026-08-12)",
    "Phase 9 is COMPLETE (development-only, 2026-08-13)",
    "Phase 10 is COMPLETE (three development leads accepted at G6, 2026-12-08)",
    "Phase 7 remains unstarted and independently eligible",
    "No C1–C5 row, habit row, validation claim or downstream authorization was earned.",
    "Do not resume retired S6 execution or reuse refused attempts.",
    "(plans/repository-housekeeping-2026-10-07.md)",
    "(plans/post-phase10-adaptive-discovery.md)",
    "(progress-history-through-2026-10-07.md)",
    "## Next step",
    "representative",
    "pause/resume before launch",
  ]) {
    if (!text.includes(phrase)) errors.push(`missing current-state phrase: ${phrase}`);
  }
  for (const heading of ["## Phase gates", "## Active plan", "## Next step"]) {
    if (countExactLine(text, heading) !== 1) errors.push(`expected exactly one ${heading}`);
  }
  for (const [phase, prefix] of [[7, PHASE7_GATE_PREFIX], [8, PHASE8_GATE_PREFIX],
    [9, PHASE9_GATE_PREFIX],
    [10, "| 10 | **Complete 2026-12-08 (G6: leads 2 to 4 accepted); August verification package complete-negative** |"]] as const) {
    const rows = lines.filter((line) => line.startsWith(`| ${phase} |`));
    if (rows.length !== 1 || !rows[0]?.startsWith(prefix)) errors.push(`ambiguous Phase ${phase} gate row`);
  }
  for (const line of text.split(/\r?\n/u)) {
    if (CONTRADICTORY_STATE_PATTERNS.some((pattern) => pattern.test(line))) {
      errors.push(`contradictory current-state claim: ${line.trim()}`);
    }
  }
  if (text.includes(HOUSEKEEPING_MARKER.trim()) || text.includes(ARCHIVE_MARKER.trim())) {
    errors.push("byte archive was embedded in current index");
  }
  return errors;
}

function historicalIndexErrors(text: string): string[] {
  const errors: string[] = [];
  const required = [
    "Phase 6 is COMPLETE (2026-08-20)",
    "gate6` exit 0 at `44488ab",
    "NO-PASS (criterion)",
    "Phase 8 is COMPLETE (Phase 8A 2026-08-10; Phase 8B 2026-08-12)",
    "47a75f3fcc499d74d36cd08eeaed7f4e839bf991deb179fa19ce809d57e171ec",
    "Phase 8B writes separate artifacts",
    "Decision [0048]",
    "51 model-development records (18 P0 / 28 P1 / 5 P2)",
    "252,134 native history rows",
    "431 adjudicated plot points",
    "corrected residual sample is 0/9 misses",
    "exact full suite passed",
    "97/97",
    "detached clean-checkout verifier and 51 focused tests passed",
    "final non-author audit",
    "Phase 8B record — closed; external search remains stopped",
    "Preserve `evidence/phase8-target-book/`",
    "byte-for-byte, along with rejected plot-adjudication history",
    "Phase 7 is completely",
    "standalone, unstarted",
    "Phase 9 is COMPLETE (development-only, 2026-08-13)",
    "The all-no-pass branch closed:",
    "Exact `TMPDIR=/private/tmp npm test` passed",
    "[Phase 9 execution plan](plans/phase-9-execution.md) is complete",
    "Decision [0050]",
    "charter v1.27",
    "(plans/phase-9-execution.md)",
    "detailed S0B and scored-result bytes first entered Git together",
    "Git ordering cannot independently prove that sequence",
    "All 51 Phase 8B records remain development evidence",
    "Phase 9 cannot grant a quantitative-validation label",
    "Phase 6's Windows evidence",
    "host, processes, artifacts, and then-unpublished verdict remained isolated",
    "CAK 3/90, M1 54/90",
    "M1_NO_DIP_ABLATION",
    "cannot establish physical SDAK causality or necessity",
    "(plans/phase-6-science-first-completion.md)",
    "(plans/phase-8-what-is-real.md)",
    "(plans/phase-8-measurement-corpus.md)",
    "(progress-history-phases-6-8-9.md)",
    "selected no Phase 10 package (2026-08-20)",
    "Phase 10 is COMPLETE (complete-negative, 2026-08-25)",
    "A-S + A-I + B + C0 + C0V with packet-specific A-P",
    "No C1–C5 row, habit row",
    "(plans/phase-10-evidence-verification-execution.md)",
    "governance checkpoint is complete",
    "S1 contract freeze, and S2 A-S classification",
    "7/7 closure checks re-derive `complete-negative`",
    "its 14 payloads are terminal refusals",
    "All 14 payload dispositions are terminal but",
    "conservatively refused",
    "46/46",
    "C0 criterion NO-PASS",
    "gate10` exit 0 at `e2cca93",
    "165/165 files, 2,533 tests with 49 skipped",
    "449 files / 6,538,258 bytes",
    "Maker direction on 2026-08-24 stops recovery-v10",
    "Moving-produce v1 then fail-stopped before preflight/worker",
    "Phase 10 C0V S6 implementation freeze is complete (2026-08-24; no execution credit)",
    "observer, and executor tests pass 71/71",
    "Decision [0053]",
    "reference-discrepancy-refusal",
    "phase10-c0v-s6-obligation-matrix-v1.json",
    "supplemental A-P PASS",
    "S5a is complete at science freeze",
    "package-lock.json` bytes were LF in Git and CRLF in this clean Windows checkout",
    "refused before creating an attempt or",
    "143/143 files with 2,333 passed",
    "2,334 passed and 49 skipped in 963.10 seconds",
    "2,334 passed and 49 skipped in 954.36 seconds",
    "value-inert claim-projection repair",
    "derive and check did not run",
    "reference-discrepancy-refusal",
    "must never enter `evidence/MANIFEST.json`",
    "386 files / 5,844,609 bytes",
    "all 23 still-absent S6 evidence paths",
    "containing this record is the S5b evidence freeze",
    "20/20 lifecycle/progress tests",
    "c0v-radial-reference.json",
    "c0v-moving-reference.json",
    "c0v-static-reference-refusal.json",
    "node runner/src/phase10-executor.ts check --packet c0-derive --protocol research/phase10-execution-v1/packets/c0-derive/protocol.json --attempt c0-derive-20260821-v2",
    "node runner/src/phase10-executor.ts run --packet c0-derive --protocol research/phase10-execution-v1/packets/c0-derive/protocol.json --attempt c0-derive-20260821-v2",
    "retained intact and unpublished after its infrastructure refusal",
    "Do not rerun or reuse either derive attempt",
    "Keep all 12 C0 files pinned in the 383-file / 5,300,224-byte evidence manifest",
    "zero-blocker non-author review",
  ];
  for (const phrase of required) {
    if (!text.includes(phrase)) errors.push(`missing current-state phrase: ${phrase}`);
  }
  for (const phrase of FORBIDDEN_SEQUENCING) {
    if (text.includes(phrase)) errors.push(`stale sequencing phrase: ${phrase}`);
  }
  for (const heading of ["## Phase gates", "## Active plan", "## Next step"]) {
    if (countExactLine(text, heading) !== 1) errors.push(`expected exactly one ${heading}`);
  }
  if (countExactLine(text, PHASE8_STATUS_LINE) !== 1) {
    errors.push("expected exactly one structured Phase 8A/8B status line");
  }
  if (countExactLine(text, PHASE9_STATUS_LINE) !== 1) {
    errors.push("expected exactly one structured Phase 9 status line");
  }
  if (countExactLine(text, PHASE10_STATUS_LINE) !== 1) {
    errors.push("expected exactly one structured Phase 10 status line");
  }
  const lines = text.split(/\r?\n/u);
  const updatedLines = lines.filter((line) => line.startsWith("- **Last updated:**"));
  const updatedDate = updatedLines[0]?.match(/^- \*\*Last updated:\*\* (\d{4}-\d{2}-\d{2})(?:\s|$)/u)?.[1];
  const parsedDate = updatedDate === undefined ? NaN : Date.parse(`${updatedDate}T00:00:00Z`);
  if (updatedLines.length !== 1 || !Number.isFinite(parsedDate)
    || new Date(parsedDate).toISOString().slice(0, 10) !== updatedDate) {
    errors.push("expected exactly one valid ISO Last updated date");
  }
  const phase8GateLines = lines.filter((line) => line.startsWith("| 8 |"));
  if (phase8GateLines.length !== 1 || !phase8GateLines[0]?.startsWith(PHASE8_GATE_PREFIX)) {
    errors.push("expected exactly one completed Phase 8 gate row");
  }
  const phase7GateLines = lines.filter((line) => line.startsWith("| 7 |"));
  if (phase7GateLines.length !== 1 || !phase7GateLines[0]?.startsWith(PHASE7_GATE_PREFIX)) {
    errors.push("expected exactly one not-started Phase 7 gate row");
  }
  const phase9GateLines = lines.filter((line) => line.startsWith("| 9 |"));
  if (phase9GateLines.length !== 1 || !phase9GateLines[0]?.startsWith(PHASE9_GATE_PREFIX)) {
    errors.push("expected exactly one completed Phase 9 gate row");
  }
  const phase10GateLines = lines.filter((line) => line.startsWith("| 10 |"));
  if (phase10GateLines.length !== 1 || !phase10GateLines[0]?.startsWith(PHASE10_GATE_PREFIX)) {
    errors.push("expected exactly one completed Phase 10 gate row");
  }
  for (const line of lines) {
    if (CONTRADICTORY_STATE_PATTERNS.some((pattern) => pattern.test(line))) {
      errors.push(`contradictory current-state claim: ${line.trim()}`);
    }
  }
  if (text.includes("### Archival material below")) errors.push("archival chronology remained live");
  if (text.includes("### Superseded Phase 6 closure")) errors.push("retracted closure remained live");
  if (text.includes(ARCHIVE_MARKER.trim())) errors.push("byte archive was embedded in current index");
  return errors;
}

function localMarkdownTargets(markdown: string, sourcePath: string): string[] {
  const targets: string[] = [];
  const link = /\[[^\]]*\]\(([^)\s]+)(?:\s+["'][^)]*["'])?\)/gu;
  for (const match of markdown.matchAll(link)) {
    const raw = match[1]?.replace(/^<|>$/gu, "");
    if (raw === undefined || raw.startsWith("#") || /^[a-z][a-z0-9+.-]*:/iu.test(raw)) continue;
    const withoutFragment = raw.split("#", 1)[0]?.split("?", 1)[0];
    if (withoutFragment === undefined || withoutFragment.length === 0) continue;
    targets.push(resolve(dirname(sourcePath), decodeURIComponent(withoutFragment)));
  }
  return targets;
}

describe("compact progress index and byte-exact historical record", () => {
  it("preserves and labels the exact pre-housekeeping body without making it current authority", () => {
    const body = housekeepingBody();
    expect(body.byteLength).toBe(HOUSEKEEPING_BODY_BYTES);
    expect(sha256(body)).toBe(HOUSEKEEPING_BODY_SHA256);
    expect(historicalIndexErrors(body.toString("utf8"))).toEqual([]);
    const banner = readFileSync(HOUSEKEEPING_HISTORY, "utf8").split(HOUSEKEEPING_MARKER)[0]!;
    expect(banner).toContain("Historical snapshot — not current authority");
    expect(banner).toContain("[PROGRESS.md](PROGRESS.md)");
    const relativeArchive = "docs/progress-history-through-2026-10-07.md";
    expect(execFileSync("git", ["check-attr", "text", "whitespace", "--", relativeArchive], {
      cwd: REPO, encoding: "utf8",
    })).toBe(`${relativeArchive}: text: unset\n${relativeArchive}: whitespace: -trailing-space\n`);
    const mutated = Buffer.from(body);
    mutated[mutated.length - 1] ^= 1;
    expect(sha256(mutated)).not.toBe(HOUSEKEEPING_BODY_SHA256);
  });

  it("rejects loss of current closed-phase, hold, history and actual next-step boundaries", () => {
    const text = readFileSync(PROGRESS, "utf8");
    expect(currentIndexErrors(text)).toEqual([]);
    for (const phrase of [
      "Phase 6 is COMPLETE (2026-08-20)",
      "Phase 10 is COMPLETE (three development leads accepted at G6, 2026-12-08)",
      "Phase 7 remains unstarted and independently eligible",
      "Do not resume retired S6 execution or reuse refused attempts.",
      "(progress-history-through-2026-10-07.md)",
      "(plans/repository-housekeeping-2026-10-07.md)",
      "pause/resume before launch",
    ]) {
      expect(currentIndexErrors(text.replaceAll(phrase, "removed boundary")))
        .toContain(`missing current-state phrase: ${phrase}`);
    }
    expect(currentIndexErrors(`${text}\nPhase 9 may grant quantitative validation.\n`))
      .toContain("contradictory current-state claim: Phase 9 may grant quantitative validation.");
    expect(currentIndexErrors(`${text}\nPhase 10 remains open under ADR 0062.\n`))
      .toContain("contradictory current-state claim: Phase 10 remains open under ADR 0062.");
    const updatedLine = /^- \*\*Last updated:\*\*[^\r\n]*/mu;
    expect(currentIndexErrors(text.replace(updatedLine, "- **Last updated:** 2026-11-01"))).toEqual([]);
    expect(currentIndexErrors(text.replace(updatedLine, "- **Last updated:** 2026-02-30")))
      .toContain("expected exactly one valid ISO Last updated date");
    expect(currentIndexErrors(`${text}\n${PHASE10_GATE_PREFIX} contradictory |\n`))
      .toContain("ambiguous Phase 10 gate row");
  });

  it("preserves the complete pre-compaction body byte-for-byte", () => {
    const archive = readFileSync(ARCHIVE);
    const marker = Buffer.from(ARCHIVE_MARKER, "utf8");
    const markerOffset = archive.indexOf(marker);
    expect(markerOffset, "archive marker must occur once").toBeGreaterThanOrEqual(0);
    expect(archive.indexOf(marker, markerOffset + marker.length), "archive marker must be unique").toBe(-1);

    const body = archive.subarray(markerOffset + marker.length);
    expect(body.byteLength).toBe(ARCHIVED_BODY_BYTES);
    expect(sha256(body)).toBe(ARCHIVED_BODY_SHA256);

    const normalized = Buffer.from(body.toString("utf8").replace(/\r\n/gu, "\n"), "utf8");
    expect(normalized.byteLength).toBe(ARCHIVED_BODY_LF_BYTES);
    expect(sha256(normalized)).toBe(ARCHIVED_BODY_LF_SHA256);
  });

  it("disables Git line-ending conversion for the byte-exact mixed-ending archive", () => {
    const relativeArchive = "docs/progress-history-through-2026-08-02.md";
    const attributes = execFileSync("git", ["check-attr", "text", "whitespace", "--", relativeArchive], {
      cwd: REPO,
      encoding: "utf8",
    });
    expect(attributes).toBe(
      `${relativeArchive}: text: unset\n${relativeArchive}: whitespace: -trailing-space\n`,
    );

    const rawObject = execFileSync("git", ["hash-object", "--no-filters", relativeArchive], {
      cwd: REPO,
      encoding: "utf8",
    });
    const cleanObject = execFileSync(
      "git",
      ["hash-object", `--path=${relativeArchive}`, relativeArchive],
      { cwd: REPO, encoding: "utf8" },
    );
    expect(cleanObject).toBe(rawObject);
  });

  it("keeps the live authority complete and unambiguous", () => {
    // The maker-authorized housekeeping plan restores a compact current authority.
    const text = readFileSync(PROGRESS, "utf8");
    expect(currentIndexErrors(text)).toEqual([]);
    expect(text.split(/\r?\n/u).length).toBeLessThanOrEqual(250);

    // The handoff mechanism is retired (maker direction 2026-08-20). docs/HANDOFF.md remains
    // only as a tombstone so the byte-frozen archive's HANDOFF.md links keep resolving; it
    // must never carry a live dated snapshot heading again.
    const handoff = readFileSync(HANDOFF, "utf8");
    expect(handoff).toContain("retired");
    expect(handoff).not.toMatch(/^# Handoff .* \(\d{4}-\d{2}-\d{2}\)$/mu);
    for (const statePlan of STATE_PLANS) expect(existsSync(statePlan)).toBe(true);
    expect(existsSync(ARCHIVE)).toBe(true);
  });

  it("keeps every local Markdown target in the current index and archive resolvable", () => {
    const repoPrefix = `${resolve(REPO)}${sep}`;
    for (const sourcePath of [PROGRESS, ARCHIVE, HOUSEKEEPING_HISTORY]) {
      const targets = localMarkdownTargets(readFileSync(sourcePath, "utf8"), sourcePath);
      expect(targets.length, `${sourcePath} should contain checked local links`).toBeGreaterThan(0);
      for (const target of targets) {
        expect(target.startsWith(repoPrefix), `local Markdown target escapes repository: ${target}`).toBe(true);
        expect(existsSync(target), `missing local Markdown target from ${sourcePath}: ${target}`).toBe(true);
      }
    }
  });

  it("labels the archive as historical rather than a second current authority", () => {
    const banner = readFileSync(ARCHIVE, "utf8").slice(0, 950);
    expect(banner).toContain("Historical snapshot — not current authority");
    expect(banner).toContain("[PROGRESS.md](PROGRESS.md)");
    expect(banner).toContain(`${ARCHIVED_BODY_BYTES.toLocaleString("en-US")} raw bytes`);
    expect(banner).toContain(ARCHIVED_BODY_SHA256);
  });

  it("labels the phase 6/8/9 history file as historical rather than a second current authority", () => {
    const banner = readFileSync(PHASE_HISTORY, "utf8").slice(0, 700);
    expect(banner).toContain("Historical snapshot — not current authority");
    expect(banner).toContain("[PROGRESS.md](PROGRESS.md)");
    expect(banner).toContain("preserved as last written");
  });

  it("allows session dates to advance while rejecting missing, duplicate or invalid dates", () => {
    const current = housekeepingBody().toString("utf8");
    const updatedLine = /^- \*\*Last updated:\*\*[^\r\n]*/mu;
    const advanced = current.replace(updatedLine, "- **Last updated:** 2026-09-05");
    expect(advanced).not.toBe(current);
    expect(historicalIndexErrors(advanced)).toEqual([]);
    for (const replacement of ["", "- **Last updated:** tomorrow", "- **Last updated:** 2026-02-30"]) {
      expect(historicalIndexErrors(current.replace(updatedLine, replacement)))
        .toContain("expected exactly one valid ISO Last updated date");
    }
    expect(historicalIndexErrors(`${current}\n- **Last updated:** 2026-09-05\n`))
      .toContain("expected exactly one valid ISO Last updated date");
  });

  it("preserves historical state-loss mutation coverage against its dated snapshot", () => {
    const current = housekeepingBody().toString("utf8");
    expect(historicalIndexErrors(current.replace("Phase 6 is COMPLETE (2026-08-20)", "Phase 6 is ACTIVE AND INCOMPLETE")))
      .toContain("missing current-state phrase: Phase 6 is COMPLETE (2026-08-20)");
    const phase8StatusMutation = current.replace(
      "Phase 8 is COMPLETE (Phase 8A 2026-08-10; Phase 8B 2026-08-12)",
      "Phase 8 is inactive",
    );
    expect(phase8StatusMutation).not.toBe(current);
    expect(historicalIndexErrors(phase8StatusMutation))
      .toContain(
        "missing current-state phrase: "
          + "Phase 8 is COMPLETE (Phase 8A 2026-08-10; Phase 8B 2026-08-12)",
      );
    const phase8IdentityMutation = current.replace(
      "47a75f3fcc499d74d36cd08eeaed7f4e839bf991deb179fa19ce809d57e171ec",
      "07a75f3fcc499d74d36cd08eeaed7f4e839bf991deb179fa19ce809d57e171ec",
    );
    expect(phase8IdentityMutation).not.toBe(current);
    expect(historicalIndexErrors(phase8IdentityMutation))
      .toContain(
        "missing current-state phrase: "
          + "47a75f3fcc499d74d36cd08eeaed7f4e839bf991deb179fa19ce809d57e171ec",
      );
    const phase8BoundaryMutation = current
      .replace("Phase 8B writes separate artifacts", "Phase 8B rewrites v1 artifacts")
      .replace(
        "Preserve `evidence/phase8-target-book/`",
        "Revise `evidence/phase8-target-book/` in place",
      );
    expect(phase8BoundaryMutation).not.toBe(current);
    expect(historicalIndexErrors(phase8BoundaryMutation))
      .toContain("missing current-state phrase: Phase 8B writes separate artifacts");
    expect(historicalIndexErrors(phase8BoundaryMutation))
      .toContain(
        "missing current-state phrase: Preserve `evidence/phase8-target-book/`",
      );

    const phase7StatusMutation = current
      .replace("Phase 7 is completely", "Phase 7 waits for Phase 6 and is not completely")
      .replace("standalone, unstarted", "dependent, unstarted");
    expect(phase7StatusMutation).not.toBe(current);
    expect(historicalIndexErrors(phase7StatusMutation))
      .toContain("missing current-state phrase: Phase 7 is completely");
    const phase9StatusMutation = current.replace(
      PHASE9_STATUS_LINE,
      "- **Phase 9 is ACTIVE AND INCOMPLETE.**",
    );
    expect(phase9StatusMutation).not.toBe(current);
    expect(historicalIndexErrors(phase9StatusMutation))
      .toContain("missing current-state phrase: Phase 9 is COMPLETE (development-only, 2026-08-13)");
    const phase9CompletionMutation = current
      .replace("The all-no-pass branch closed:", "The Phase 9 branch remains open:")
      .replaceAll("Exact `TMPDIR=/private/tmp npm test` passed", "The final suite remains pending");
    expect(phase9CompletionMutation).not.toBe(current);
    expect(historicalIndexErrors(phase9CompletionMutation))
      .toContain("missing current-state phrase: The all-no-pass branch closed:");
    expect(historicalIndexErrors(phase9CompletionMutation))
      .toContain("missing current-state phrase: Exact `TMPDIR=/private/tmp npm test` passed");
    expect(historicalIndexErrors(`${current}\nPhase 8B is ACTIVE AND INCOMPLETE.\n`))
      .toContain("contradictory current-state claim: Phase 8B is ACTIVE AND INCOMPLETE.");
    expect(historicalIndexErrors(`${current}\nPhase 8B may rewrite target-book v1 artifacts in place.\n`))
      .toContain(
        "contradictory current-state claim: Phase 8B may rewrite target-book v1 artifacts in place.",
      );
    expect(historicalIndexErrors(`${current}\nPhase 7 is ACTIVE.\n`))
      .toContain("contradictory current-state claim: Phase 7 is ACTIVE.");
    expect(historicalIndexErrors(`${current}\nPhase 9 is ACTIVE AND INCOMPLETE.\n`))
      .toContain("contradictory current-state claim: Phase 9 is ACTIVE AND INCOMPLETE.");
    expect(historicalIndexErrors(`${current}\nPhase 9 may grant quantitative validation.\n`))
      .toContain("contradictory current-state claim: Phase 9 may grant quantitative validation.");
    expect(historicalIndexErrors(`${current}\nPhase 9 has 1 held-out row.\n`))
      .toContain("contradictory current-state claim: Phase 9 has 1 held-out row.");
    expect(historicalIndexErrors(`${current}\nPhase 9 may run on the live Windows Phase 6 evidence host.\n`))
      .toContain(
        "contradictory current-state claim: "
          + "Phase 9 may run on the live Windows Phase 6 evidence host.",
      );
    expect(historicalIndexErrors(`${current}\nPhase 9 may score models before S0B.\n`))
      .toContain("contradictory current-state claim: Phase 9 may score models before S0B.");
    expect(historicalIndexErrors(`${current}\n${PHASE8_STATUS_LINE}\n`))
      .toContain("expected exactly one structured Phase 8A/8B status line");
    expect(historicalIndexErrors(`${current}\n${PHASE8_GATE_PREFIX} contradictory |\n`))
      .toContain("expected exactly one completed Phase 8 gate row");
    expect(historicalIndexErrors(`${current}\n${PHASE9_STATUS_LINE}\n`))
      .toContain("expected exactly one structured Phase 9 status line");
    expect(historicalIndexErrors(`${current}\n${PHASE9_GATE_PREFIX} contradictory |\n`))
      .toContain("expected exactly one completed Phase 9 gate row");
    expect(historicalIndexErrors(`${current}\n${PHASE10_STATUS_LINE}\n`))
      .toContain("expected exactly one structured Phase 10 status line");
    expect(historicalIndexErrors(`${current}\n${PHASE10_GATE_PREFIX} contradictory |\n`))
      .toContain("expected exactly one completed Phase 10 gate row");
    for (const phrase of FORBIDDEN_SEQUENCING) {
      expect(historicalIndexErrors(`${current}\n${phrase}\n`))
        .toContain(`stale sequencing phrase: ${phrase}`);
    }

    const phase8LinkMutation = current.replaceAll(
      "(plans/phase-8-measurement-corpus.md)",
      "(plans/missing-phase-8-plan.md)",
    );
    expect(phase8LinkMutation).not.toBe(current);
    expect(historicalIndexErrors(phase8LinkMutation))
      .toContain("missing current-state phrase: (plans/phase-8-measurement-corpus.md)");
    const phase9LinkMutation = current.replaceAll(
      "(plans/phase-9-execution.md)",
      "(plans/missing-phase-9-plan.md)",
    );
    expect(phase9LinkMutation).not.toBe(current);
    expect(historicalIndexErrors(phase9LinkMutation))
      .toContain("missing current-state phrase: (plans/phase-9-execution.md)");
    const phase10DecisionMutation = current.replace(
      "selected no Phase 10 package (2026-08-20)",
      "maker selected Options A + B (2026-08-20)",
    );
    expect(phase10DecisionMutation).not.toBe(current);
    expect(historicalIndexErrors(phase10DecisionMutation))
      .toContain("missing current-state phrase: selected no Phase 10 package (2026-08-20)");
    const phase10SelectionMutation = current.replace(
      "Phase 10 is COMPLETE (complete-negative, 2026-08-25)",
      "Phase 10 remains unselected",
    );
    expect(phase10SelectionMutation).not.toBe(current);
    expect(historicalIndexErrors(phase10SelectionMutation))
      .toContain("missing current-state phrase: Phase 10 is COMPLETE (complete-negative, 2026-08-25)");
    expect(historicalIndexErrors(`${current}\n## Next step\n`))
      .toContain("expected exactly one ## Next step");
    expect(historicalIndexErrors(`${current}\n${ARCHIVE_MARKER}`))
      .toContain("byte archive was embedded in current index");
  });

  it("rejects a one-byte archived-body mutation independently of the archive producer", () => {
    const archive = readFileSync(ARCHIVE);
    const bodyOffset = archive.indexOf(Buffer.from(ARCHIVE_MARKER, "utf8")) + ARCHIVE_MARKER.length;
    const mutated = Buffer.from(archive.subarray(bodyOffset));
    mutated[mutated.length - 1] ^= 1;
    expect(sha256(mutated)).not.toBe(ARCHIVED_BODY_SHA256);
  });
});

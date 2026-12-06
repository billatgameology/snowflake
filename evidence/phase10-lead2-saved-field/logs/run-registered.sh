#!/usr/bin/env bash
# WP7 lead 2 protocol (saved-field read), item 7: command lines 2 to 9, in the registered order,
# one process at a time, at one commit on a clean tree. Lines 2 to 7 touch the NAS; 8 and 9 do not.
# Each line writes its own .meta, .log, .err, .exit and .peak.jsonl files in $L. Every Node process
# of a line preloads peak-memory.mjs (NODE_OPTIONS=--import), which appends that process's peak
# resident memory and wall time to the line's .peak.jsonl at exit; .meta records the largest.
# The first failing line stops the run.
set -u
S="C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/lead2"
L="$S/run-logs"
PRE="file:///$S/peak-memory.mjs"
W="/c/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432"
COARSE="out/restores/hil-exploration-results-2026-10-21"
FINE="out/restores/hil-growth-dynamics-2026-10-21-v1"
O="out/phase10-lead2-saved-field"
mkdir -p "$L"
cd "$W" || exit 90

stamp() { date -u +%Y-%m-%dT%H:%M:%S.%3NZ; }
say() { echo "$(stamp) $*" >> "$L/orchestrator.log"; }

# One labeled process: its command line, start, end, wall time, exit code and peak memory.
run() {
  local label="$1"
  shift
  {
    echo "label: $label"
    echo "command: $*"
    echo "start: $(stamp)"
  } > "$L/$label.meta"
  local s e code
  s=$(date +%s%N)
  NODE_OPTIONS="--import=$PRE" LEAD2_PEAK_FILE="$L/$label.peak.jsonl" "$@" > "$L/$label.log" 2> "$L/$label.err"
  code=$?
  e=$(date +%s%N)
  {
    echo "end: $(stamp)"
    echo "wall_s: $(( (e - s) / 1000000 ))e-3"
    echo "exit: $code"
    node -e '
      const fs = require("fs");
      const file = process.argv[1];
      const records = fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim().split(/\n/).filter(Boolean).map((line) => JSON.parse(line)) : [];
      const peak = records.reduce((top, record) => (record.maxRssKiB > top.maxRssKiB ? record : top), { maxRssKiB: 0, argv: "none" });
      console.log(`peak_rss_mib: ${(peak.maxRssKiB / 1024).toFixed(1)} (largest of ${records.length} Node processes: ${peak.argv})`);
    ' "$L/$label.peak.jsonl"
  } >> "$L/$label.meta"
  echo "$code" > "$L/$label.exit"
  say "end $label exit $code"
  return "$code"
}

say "start; HEAD $(git rev-parse HEAD); status lines $(git status --porcelain | wc -l)"
git status --porcelain > "$L/tree-at-start.txt"
git rev-parse HEAD > "$L/head-at-start.txt"
if [ -s "$L/tree-at-start.txt" ]; then say "REFUSED: tree not clean"; exit 91; fi
for target in "$COARSE" "$FINE" "$O"; do
  if [ -e "$target" ]; then say "REFUSED: $target exists"; exit 92; fi
done

node -e '
  const os = require("os");
  const cpus = os.cpus();
  console.log(`recorded ${new Date().toISOString()} on the host of the lead 2 saved-field read (before line 2)`);
  console.log(`host ${os.hostname()}`);
  console.log(`platform ${process.platform} ${os.release()}`);
  console.log(`cpuModel ${cpus[0].model}`);
  console.log(`logicalCpus ${cpus.length}`);
  console.log(`totalMemoryBytes ${os.totalmem()}`);
  console.log(`totalMemoryGiB ${(os.totalmem() / 2 ** 30).toFixed(2)}`);
  console.log(`node ${process.version}`);
  console.log(`VCC_NAS_ROOT ${process.env.VCC_NAS_ROOT}`);
' > "$L/host.txt" 2>&1

run line2-verify-coarse npm.cmd run assets:verify -- --collection hil-exploration-results@2026-10-21 --full || { say "STOPPED at line 2"; exit 93; }
run line3-restore-coarse npm.cmd run assets:restore -- --collection hil-exploration-results@2026-10-21 --to "$COARSE" || { say "STOPPED at line 3"; exit 93; }
run line4-verify-restored-coarse npm.cmd run assets:verify-restored -- --collection hil-exploration-results@2026-10-21 --from "$COARSE" || { say "STOPPED at line 4"; exit 93; }
run line5-verify-fine npm.cmd run assets:verify -- --collection hil-growth-dynamics@2026-10-21-v1 --full || { say "STOPPED at line 5"; exit 93; }
run line6-restore-fine npm.cmd run assets:restore -- --collection hil-growth-dynamics@2026-10-21-v1 --to "$FINE" || { say "STOPPED at line 6"; exit 93; }
run line7-verify-restored-fine npm.cmd run assets:verify-restored -- --collection hil-growth-dynamics@2026-10-21-v1 --from "$FINE" || { say "STOPPED at line 7"; exit 93; }
run line8-inputs node verification/lead2-saved-field/main.ts inputs --coarse "$COARSE" --fine "$FINE" --tar "C:/Program Files/Git/usr/bin/tar.exe" --out "$O/inputs" || { say "STOPPED at line 8"; exit 93; }
run line9-read node verification/lead2-saved-field/main.ts read --in "$O/inputs" --out "$O/table.json" || { say "STOPPED at line 9"; exit 93; }

git status --porcelain > "$L/tree-at-end.txt"
git rev-parse HEAD > "$L/head-at-end.txt"
say "done; HEAD $(git rev-parse HEAD); status lines $(git status --porcelain | wc -l)"

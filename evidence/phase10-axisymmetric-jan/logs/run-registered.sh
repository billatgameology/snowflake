#!/usr/bin/env bash
# WP4 January protocol, item 10: the registered commands, in the registered order and concurrency,
# at one commit on a clean tree. Each process writes its own .meta, .log, .err and .exit files in
# $L. The load check (item 9) is computed and logged here when jat-0p1 ends; a stop is done by hand.
set -u
L="C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/jan-rows/logs"
W="/c/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432"
O="out/phase10-axisymmetric-jan"
mkdir -p "$L"
cd "$W" || exit 90

stamp() { date -u +%Y-%m-%dT%H:%M:%S.%3NZ; }
say() { echo "$(stamp) $*" >> "$L/orchestrator.log"; }

# One labeled process: its command line, start, end, wall time and exit code.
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
  "$@" > "$L/$label.log" 2> "$L/$label.err"
  code=$?
  e=$(date +%s%N)
  {
    echo "end: $(stamp)"
    echo "wall_s: $(( (e - s) / 1000000 ))e-3"
    echo "exit: $code"
  } >> "$L/$label.meta"
  echo "$code" > "$L/$label.exit"
  say "end $label exit $code"
  return "$code"
}

say "start; HEAD $(git rev-parse HEAD); status lines $(git status --porcelain | wc -l)"
git status --porcelain > "$L/tree-at-start.txt"
git rev-parse HEAD > "$L/head-at-start.txt"
if [ -s "$L/tree-at-start.txt" ]; then say "REFUSED: tree not clean"; exit 91; fi
if [ -e "$O" ]; then say "REFUSED: $O exists"; exit 92; fi

# Line 1; the rows do not start if it fails.
run line1-vitest npx.cmd vitest run solver-axi/test || { say "STOPPED: line 1 failed"; exit 93; }

# Lines 2 and 3, two processes.
run line2-v1v3 node verification/axisymmetric/main.ts rows --out "$O/v1v3-regression" &
run line3-v1b node verification/axisymmetric/main.ts rows --set v1b --out "$O/v1b-regression" &
wait
say "lines 2 and 3 ended"

# Lines 4 to 8, and lines 9 and 10 as one process: six at once.
run line4-a node verification/axisymmetric/main.ts rows --set jan --only jat-0p05 --out "$O/rows/a" &
run line5-b node verification/axisymmetric/main.ts rows --set jan --only jsl-0p05 --out "$O/rows/b" &
run line6-c node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p05 --out "$O/controls/c" &
run line7-d node verification/axisymmetric/main.ts rows --set v4 --only v4u-0p05 --out "$O/controls/d" &
run line8-e node verification/axisymmetric/main.ts rows --set v4 --only v4k-0p05 --out "$O/controls/e" &
(
  run line9-f node verification/axisymmetric/main.ts rows --set jan --only jat-0p1,jsl-0p1,jat-0p4,jat-0p2,jsl-0p4,jsl-0p2 --out "$O/rows/f"
  run line10-f node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p4,v4t-0p2,v4t-0p1,v4u-0p4,v4u-0p2,v4u-0p1,v4k-0p4,v4k-0p2,v4k-0p1 --out "$O/controls/f"
) &

# Item 9's load check: when jat-0p1's record appears, its wall time per solve against the probe's
# 168.5 ms (134.47 s over 798 solves); every 0.05 um row projected at 34 min times that ratio.
(
  rec="$O/rows/f/jat-0p1.row.json"
  while [ ! -s "$rec" ]; do sleep 5; done
  sleep 2
  node -e '
    const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    const perSolveMs = (r.run.wallSeconds / r.readings.solves) * 1000;
    const probeMs = (134.47 / 798) * 1000;
    const ratio = perSolveMs / probeMs;
    const projectedMin = 34 * ratio;
    console.log(`LOAD CHECK jat-0p1: ${r.run.wallSeconds} s over ${r.readings.solves} solves = ${perSolveMs.toFixed(3)} ms per solve; probe ${probeMs.toFixed(3)} ms; ratio ${ratio.toFixed(4)}; projected 0.05 um row ${projectedMin.toFixed(2)} min; stop needed: ${ratio > 1.765 ? "YES" : "no"}`);
  ' "$rec" >> "$L/load-check.log" 2>&1
  say "$(tail -1 "$L/load-check.log")"
) &

wait
git status --porcelain > "$L/tree-at-end.txt"
git rev-parse HEAD > "$L/head-at-end.txt"
say "all ended; HEAD $(git rev-parse HEAD); status lines $(git status --porcelain | wc -l)"

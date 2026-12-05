#!/usr/bin/env bash
# WP4 follow-up protocol on corner cells, item 10: the registered commands, in the registered order
# and concurrency, at one commit on a clean tree. Each process writes its own .meta, .log, .err and
# .exit files in $L. The load check (item 9) is computed and logged here when fcb-0p1 ends; a stop is
# done by hand. Line 13 (the table) follows when every row process has ended, and line 14 (exact
# npm.cmd test) after it, with no tracked edit during either.
set -u
L="C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/corner-rows/logs"
W="/c/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432"
O="out/phase10-axisymmetric-corner"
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

node -e '
  const os = require("os");
  const cpus = os.cpus();
  console.log(`recorded ${new Date().toISOString()} on the host of the corner-cell follow-up run (before the run)`);
  console.log(`platform ${process.platform} ${os.release()}`);
  console.log(`cpuModel ${cpus[0].model}`);
  console.log(`logicalCpus ${cpus.length}`);
  console.log(`totalMemoryBytes ${os.totalmem()}`);
  console.log(`totalMemoryGiB ${(os.totalmem() / 2 ** 30).toFixed(2)}`);
  console.log(`node ${process.version}`);
' > "$L/host.txt" 2>&1

# Line 1; the rows do not start if it fails.
run line1-vitest npx.cmd vitest run solver-axi/test || { say "STOPPED: line 1 failed"; exit 93; }

# Lines 2 and 3, two processes.
run line2-v1v3 node verification/axisymmetric/main.ts rows --out "$O/v1v3-regression" &
run line3-v1b node verification/axisymmetric/main.ts rows --set v1b --out "$O/v1b-regression" &
wait
say "lines 2 and 3 ended"

# Lines 4 to 9, and lines 10 to 12 as one process: seven at once.
run line4-a node verification/axisymmetric/main.ts rows --set corner --only fcb-0p05 --out "$O/rows/a" &
run line5-b node verification/axisymmetric/main.ts rows --set jan --only jat-0p05 --out "$O/jan/b" &
run line6-c node verification/axisymmetric/main.ts rows --set jan --only jsl-0p05 --out "$O/jan/c" &
run line7-d node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p05 --out "$O/controls/d" &
run line8-e node verification/axisymmetric/main.ts rows --set v4 --only v4u-0p05 --out "$O/controls/e" &
run line9-f node verification/axisymmetric/main.ts rows --set v4 --only v4k-0p05 --out "$O/controls/f" &
(
  run line10-g node verification/axisymmetric/main.ts rows --set corner --only fcb-0p1,fcb-0p4,fcb-0p2 --out "$O/rows/g"
  run line11-g node verification/axisymmetric/main.ts rows --set jan --only jat-0p4,jat-0p2,jat-0p1,jsl-0p4,jsl-0p2,jsl-0p1 --out "$O/jan/g"
  run line12-g node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p4,v4t-0p2,v4t-0p1,v4u-0p4,v4u-0p2,v4u-0p1,v4k-0p4,v4k-0p2,v4k-0p1 --out "$O/controls/g"
) &

# Item 9's load check: when fcb-0p1's record appears, its wall time per solve against the probe's
# 169.0 ms (134.02 s over 793 solves); every 0.05 um row projected at 34 min times that ratio, and
# the six 0.05 um processes stopped above 1.765 (60 min).
(
  rec="$O/rows/g/fcb-0p1.row.json"
  while [ ! -s "$rec" ]; do sleep 5; done
  sleep 2
  node -e '
    const r = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    const solves = r.growth.events;
    const perSolveMs = (r.run.wallSeconds / solves) * 1000;
    const probeMs = (134.02 / 793) * 1000;
    const ratio = perSolveMs / probeMs;
    const projectedMin = 34 * ratio;
    console.log(`LOAD CHECK fcb-0p1: ${r.run.wallSeconds} s over ${solves} solves = ${perSolveMs.toFixed(3)} ms per solve; probe ${probeMs.toFixed(3)} ms; ratio ${ratio.toFixed(4)}; projected 0.05 um row ${projectedMin.toFixed(2)} min; stop needed: ${ratio > 1.765 ? "YES" : "no"}`);
  ' "$rec" >> "$L/load-check.log" 2>&1
  say "$(tail -1 "$L/load-check.log")"
) &

wait
say "every row process ended"

# Line 13: the table, when all have ended.
run line13-table node verification/axisymmetric/main.ts table --set corner --in "$O/rows" --regression "$O/v1v3-regression" --regression-v1b "$O/v1b-regression" --regression-v4 "$O/controls" --regression-jan "$O/jan" --out "$O/table.json"

# Line 14: exact npm.cmd test, after the table, with no tracked edit during it.
git status --porcelain > "$L/tree-before-npm-test.txt"
git rev-parse HEAD > "$L/head-before-npm-test.txt"
run line14-npm-test npm.cmd test

git status --porcelain > "$L/tree-at-end.txt"
git rev-parse HEAD > "$L/head-at-end.txt"
say "all ended; HEAD $(git rev-parse HEAD); status lines $(git status --porcelain | wc -l)"

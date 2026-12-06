#!/usr/bin/env bash
# WP7 lead 2 protocol (saved-field read), item 7, command line 10: exact `npm.cmd test` at the named
# evidence commit on a clean tree, with no tracked file edited while it runs. Like lines 2 to 9, the
# line writes line10-npm-test.meta, .log, .err, .exit and .peak.jsonl, and every Node process of the
# line preloads peak-memory.mjs (NODE_OPTIONS=--import), which appends that process's peak resident
# memory and wall time to .peak.jsonl at exit. The meta also records HEAD and the tree's status
# before and after. Refuses an existing log folder or a dirty tree.
set -u
S="C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/lead2"
L="$S/line10-logs"
PRE="file:///$S/peak-memory.mjs"
W="/c/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432"
label="line10-npm-test"
if [ -e "$L" ]; then echo "refusing: $L exists"; exit 91; fi
mkdir -p "$L"
cd "$W" || exit 90
stamp() { date -u +%Y-%m-%dT%H:%M:%S.%3NZ; }
head_before="$(git rev-parse HEAD)"
git status --porcelain > "$L/tree-before.txt"
if [ -s "$L/tree-before.txt" ]; then echo "refusing: the tree is not clean"; exit 92; fi
{
  echo "label: $label"
  echo "command: npm.cmd test"
  echo "head_before: $head_before"
  echo "tree_clean_before: true"
  echo "start: $(stamp)"
} > "$L/$label.meta"
s=$(date +%s%N)
NODE_OPTIONS="--import=$PRE" LEAD2_PEAK_FILE="$L/$label.peak.jsonl" npm.cmd test > "$L/$label.log" 2> "$L/$label.err"
code=$?
e=$(date +%s%N)
head_after="$(git rev-parse HEAD)"
git status --porcelain > "$L/tree-after.txt"
if [ -s "$L/tree-after.txt" ]; then clean_after=false; else clean_after=true; fi
{
  echo "end: $(stamp)"
  echo "wall_s: $(( (e - s) / 1000000 ))e-3"
  echo "exit: $code"
  echo "head_after: $head_after"
  echo "tree_clean_after: $clean_after"
  node "$S/peak-summary.mjs" "$L/$label.peak.jsonl"
} >> "$L/$label.meta"
echo "$code" > "$L/$label.exit"
cat "$L/$label.meta"
exit "$code"

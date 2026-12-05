#!/usr/bin/env bash
# SCRATCH helpers (not evidence): one labeled process with its own .meta (label, command, CORNER_LAW,
# start, end, wall time, exit), .log, .err and .exit files in $L, as January's run-registered.sh.
P="/c/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/corner/probe"
PW="C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/corner/probe"
HOOK="file:///$PW/register-corner.mts"
W="/c/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432"
L="$P/logs"
mkdir -p "$L"

stamp() { date -u +%Y-%m-%dT%H:%M:%S.%3NZ; }
say() { echo "$(stamp) $*" >> "$L/orchestrator.log"; }

# run <label> <CORNER_LAW or -> <command...>; "-" runs without the hook's variable.
run() {
  local label="$1" law="$2"
  shift 2
  {
    echo "label: $label"
    echo "CORNER_LAW: $law"
    echo "command: $*"
    echo "cwd: $(pwd)"
    echo "start: $(stamp)"
  } > "$L/$label.meta"
  local s e code
  s=$(date +%s%N)
  if [ "$law" = "-" ]; then
    "$@" > "$L/$label.log" 2> "$L/$label.err"
  else
    CORNER_LAW="$law" "$@" > "$L/$label.log" 2> "$L/$label.err"
  fi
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

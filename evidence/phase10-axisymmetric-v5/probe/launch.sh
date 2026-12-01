#!/bin/bash
# Scratch launcher for the V5 probe: launch.sh <script.mts> <label> <args...>
# Records node version, exact command and start/end times in runs/<label>/cmd.txt; stdout, stderr
# and the exit code go to their own files in the same folder.
P="C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe"
script=$1; shift
label=$1; shift
dir="$P/runs/$label"
mkdir -p "$dir"
cd "$P" || exit 9
{
  echo "node $(node --version)"
  echo "cwd $P"
  echo "command: node $script $* --out $dir"
  echo "start $(date -Iseconds)"
} > "$dir/cmd.txt"
node "$script" "$@" --out "$dir" > "$dir/stdout.txt" 2> "$dir/stderr.txt"
code=$?
echo "end $(date -Iseconds) exit $code" >> "$dir/cmd.txt"
echo "$code" > "$dir/exit.txt"
exit $code

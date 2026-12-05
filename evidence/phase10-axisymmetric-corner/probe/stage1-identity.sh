#!/usr/bin/env bash
# SCRATCH stage 1 (not evidence): the identity switch. all-top at 0.4 and 0.2 um through the harness's
# rows command with the module replacement loaded and CORNER_LAW=off, one process, nothing else running.
set -u
source "/c/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/corner/probe/lib.sh"
cd "$W" || exit 90
say "stage 1 start; HEAD $(git rev-parse HEAD); status lines $(git status --porcelain | wc -l)"
git status --porcelain > "$L/stage1-tree-at-start.txt"
run s1-identity off node --import "$HOOK" verification/axisymmetric/main.ts rows --set jan --only jat-0p4,jat-0p2 --out "$PW/identity"
git status --porcelain > "$L/stage1-tree-at-end.txt"
say "stage 1 end; HEAD $(git rev-parse HEAD); status lines $(git status --porcelain | wc -l)"

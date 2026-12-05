#!/usr/bin/env bash
# SCRATCH stage 2 (not evidence): eight processes at once, each the harness's rows command on three grids
# in the order 0.4, 0.2, 0.1 um (so each row's process peak is close to its own). No 0.05 um row.
#   cb    corner-basal (CORNER_LAW=basal through the module replacement): files carry jat ids
#   cp    corner-prism (CORNER_LAW=prism), design information only
#   cb2   cp2   replicates of cb and cp in their own directories (bitwise determinism; load)
#   id    all-top through the replacement with the switch off (identity at 0.1 um too; load reference)
#   jsl v4t v4u   committed rules without the replacement (load references against January's costs)
set -u
source "/c/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/corner/probe/lib.sh"
cd "$W" || exit 90
say "stage 2 start; HEAD $(git rev-parse HEAD); status lines $(git status --porcelain | wc -l)"
git status --porcelain > "$L/stage2-tree-at-start.txt"
J="jat-0p4,jat-0p2,jat-0p1"
run s2-cb basal node --import "$HOOK" verification/axisymmetric/main.ts rows --set jan --only "$J" --out "$PW/corner-basal" &
run s2-cp prism node --import "$HOOK" verification/axisymmetric/main.ts rows --set jan --only "$J" --out "$PW/corner-prism" &
run s2-cb2 basal node --import "$HOOK" verification/axisymmetric/main.ts rows --set jan --only "$J" --out "$PW/corner-basal-rep" &
run s2-cp2 prism node --import "$HOOK" verification/axisymmetric/main.ts rows --set jan --only "$J" --out "$PW/corner-prism-rep" &
run s2-id off node --import "$HOOK" verification/axisymmetric/main.ts rows --set jan --only "$J" --out "$PW/load-ref/jat" &
run s2-jsl - node verification/axisymmetric/main.ts rows --set jan --only jsl-0p4,jsl-0p2,jsl-0p1 --out "$PW/load-ref/jsl" &
run s2-v4t - node verification/axisymmetric/main.ts rows --set v4 --only v4t-0p4,v4t-0p2,v4t-0p1 --out "$PW/load-ref/v4t" &
run s2-v4u - node verification/axisymmetric/main.ts rows --set v4 --only v4u-0p4,v4u-0p2,v4u-0p1 --out "$PW/load-ref/v4u" &
wait
git status --porcelain > "$L/stage2-tree-at-end.txt"
say "stage 2 end; HEAD $(git rev-parse HEAD); status lines $(git status --porcelain | wc -l)"

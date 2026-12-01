#!/bin/bash
# Scratch: the -8 C v6 control matrices, then the top-up start at h 0.0875 for the four main intervals.
P="C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe"
cd "$P" || exit 9
bash "$P/batch-cmp.sh" p5-v6-m8-s10-n48 500 2000 p5-500-2000
bash "$P/batch-cmp.sh" p5-v6-m8-s10-n48 1000 4000 p5-1000-4000
log="cmp/topup-0p0875.log"
{
  echo "node $(node --version); start $(date -Iseconds)"
  for spec in "p1-v7-m6-s906-n48 500 2000 p1-500-2000" "p2-v6-m6-s906-n48 500 2000 p2-500-2000" "e2-v7-m8-s10-n48 1000 4000 e2-1000-4000" "p5-v6-m8-s10-n48 1000 4000 p5-1000-4000"; do
    set -- $spec
    echo "node compare.mts --run runs/$1 --mass1 $2 --mass2 $3 --hs 0.0875 --rules eqarea --fills topup --out cmp/$4-E"
    node compare.mts --run "runs/$1" --mass1 "$2" --mass2 "$3" --hs 0.0875 --rules eqarea --fills topup --out "cmp/$4-E"
  done
  echo "end $(date -Iseconds)"
} > "$log" 2>&1

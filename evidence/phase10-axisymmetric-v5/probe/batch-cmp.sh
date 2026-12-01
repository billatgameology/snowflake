#!/bin/bash
# Scratch: run the V5 comparison matrix for one oracle run and interval, one process at a time.
# Usage: batch-cmp.sh <run label> <mass1> <mass2> <tag>
P="C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe"
cd "$P" || exit 9
run=$1; m1=$2; m2=$3; tag=$4
log="cmp/$tag.batch.log"
{
  echo "node $(node --version); start $(date -Iseconds)"
  echo "node compare.mts --run runs/$run --mass1 $m1 --mass2 $m2 --hs 0.35,0.175,0.0875 --rules eqarea --fills centre,attached --out cmp/$tag-A"
  node compare.mts --run "runs/$run" --mass1 "$m1" --mass2 "$m2" --hs 0.35,0.175,0.0875 --rules eqarea --fills centre,attached --out "cmp/$tag-A"
  echo "node compare.mts --run runs/$run --mass1 $m1 --mass2 $m2 --hs 0.35,0.175 --rules apothem --fills centre --out cmp/$tag-B"
  node compare.mts --run "runs/$run" --mass1 "$m1" --mass2 "$m2" --hs 0.35,0.175 --rules apothem --fills centre --out "cmp/$tag-B"
  echo "node compare.mts --run runs/$run --mass1 $m1 --mass2 $m2 --hs 0.35,0.175 --rules eqarea --fills topup --out cmp/$tag-C"
  node compare.mts --run "runs/$run" --mass1 "$m1" --mass2 "$m2" --hs 0.35,0.175 --rules eqarea --fills topup --out "cmp/$tag-C"
  echo "end $(date -Iseconds)"
} > "$log" 2>&1

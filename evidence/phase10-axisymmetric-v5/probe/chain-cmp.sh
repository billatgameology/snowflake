#!/bin/bash
# Scratch: several comparison cases in sequence in one slot. Usage: chain-cmp.sh "<run> <m1> <m2> <tag>" ...
P="C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/v5-probe"
for spec in "$@"; do
  # shellcheck disable=SC2086
  bash "$P/batch-cmp.sh" $spec
done

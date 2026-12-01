#!/usr/bin/env bash
# SCRATCH batch 2 for the V4 numerics challenge: larger rate jitter (1e-6 to 1e-3), where the event
# order can change, to measure how far the 8 s measures move when near-ties flip.
cd "$(dirname "$0")"
status=runs/batch2.status
launch() {
  local id="$1"; shift
  echo "start $id $(date +%H:%M:%S)" >> "$status"
  ( node run-ch.mts "$@" --out "runs/$id" > "runs/$id.log" 2> "runs/$id.err"; echo "end $id exit $? $(date +%H:%M:%S)" >> "$status" ) &
}
for j in 1e-6 1e-4 1e-3; do
  for s in 1 2 3; do launch tt-0p1-j$j-s$s --arm top-terrace --h 0.1 --jitter $j --seed $s --rim; done
done
for j in 1e-4 1e-3; do
  for s in 1 2; do launch uf-0p1-j$j-s$s --arm uniform-facet --h 0.1 --jitter $j --seed $s; done
done
for s in 1 2; do launch ck-0p1-j1e-3-s$s --arm constant --h 0.1 --jitter 1e-3 --seed $s; done
wait
for j in 1e-6 1e-4 1e-3; do
  for s in 1 2 3 4; do launch tt-0p2-j$j-s$s --arm top-terrace --h 0.2 --jitter $j --seed $s --rim; done
  for s in 1 2 3 4; do launch tt-0p4-j$j-s$s --arm top-terrace --h 0.4 --jitter $j --seed $s --rim; done
done
for j in 1e-4 1e-3; do
  for s in 1 2 3; do launch uf-0p2-j$j-s$s --arm uniform-facet --h 0.2 --jitter $j --seed $s; done
done
wait
echo "batch done $(date +%H:%M:%S)" >> "$status"

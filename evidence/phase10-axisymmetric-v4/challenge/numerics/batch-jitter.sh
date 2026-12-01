#!/usr/bin/env bash
# SCRATCH batch for the V4 numerics challenge: rate-jitter sensitivity of the 8 s measures.
# Each run writes runs/<id>.json, runs/<id>.log, runs/<id>.err; batch.status gets start/end lines.
cd "$(dirname "$0")"
status=runs/batch.status
launch() {
  local id="$1"; shift
  echo "start $id $(date +%H:%M:%S)" >> "$status"
  ( node run-ch.mts "$@" --out "runs/$id" > "runs/$id.log" 2> "runs/$id.err"; echo "end $id exit $? $(date +%H:%M:%S)" >> "$status" ) &
}
# Lane 1: the expensive 0.1 um runs first.
launch tt-0p1-j0 --arm top-terrace --h 0.1 --rim
for s in 1 2 3 4; do launch tt-0p1-j1e-10-s$s --arm top-terrace --h 0.1 --jitter 1e-10 --seed $s --rim; done
for s in 1 2; do launch tt-0p1-j1e-12-s$s --arm top-terrace --h 0.1 --jitter 1e-12 --seed $s --rim; done
for s in 1 2 3; do launch uf-0p1-j1e-10-s$s --arm uniform-facet --h 0.1 --jitter 1e-10 --seed $s; done
for s in 1 2; do launch ck-0p1-j1e-10-s$s --arm constant --h 0.1 --jitter 1e-10 --seed $s; done
wait
# Lane 2: the cheap coarser runs.
for s in 1 2 3 4 5 6; do launch tt-0p4-j1e-10-s$s --arm top-terrace --h 0.4 --jitter 1e-10 --seed $s --rim; done
for s in 1 2 3; do launch tt-0p4-j1e-12-s$s --arm top-terrace --h 0.4 --jitter 1e-12 --seed $s --rim; done
wait
for s in 1 2 3 4 5 6; do launch tt-0p2-j1e-10-s$s --arm top-terrace --h 0.2 --jitter 1e-10 --seed $s --rim; done
for s in 1 2 3; do launch tt-0p2-j1e-12-s$s --arm top-terrace --h 0.2 --jitter 1e-12 --seed $s --rim; done
for s in 1 2 3 4; do launch uf-0p2-j1e-10-s$s --arm uniform-facet --h 0.2 --jitter 1e-10 --seed $s; done
for s in 1 2 3; do launch ck-0p2-j1e-10-s$s --arm constant --h 0.2 --jitter 1e-10 --seed $s; done
wait
echo "batch done $(date +%H:%M:%S)" >> "$status"

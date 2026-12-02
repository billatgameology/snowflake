#!/usr/bin/env bash
# SCRATCH batch for the January design probe (not evidence): six lanes at once, each one node process
# at a time; logs and exit codes per run in runs/. No 0.05 um row is run (held out).
cd "$(dirname "$0")"
mkdir -p runs
status=runs/batch.status
echo "batch start $(date -u +%FT%TZ) lanes 6" >> "$status"
lane() {
  local name=$1
  shift
  while [ $# -gt 0 ]; do
    local id=$1 rule=$2 h=$3 rw=$4
    shift 4
    local t0=$(date +%s.%N)
    node run.mts --rule "$rule" --h "$h" --rw "$rw" --out "runs/$id" > "runs/$id.log" 2> "runs/$id.err"
    local code=$?
    local t1=$(date +%s.%N)
    echo "lane $name $id exit $code after $(awk "BEGIN{printf \"%.1f\", $t1 - $t0}") s, ended $(date -u +%FT%TZ)" >> "$status"
  done
  echo "lane $name done $(date -u +%FT%TZ)" >> "$status"
}
lane A at-0p1 all-top 0.1 0.4 &
lane B sl-0p1 slope 0.1 0.4 &
lane C sl-rw0p2-0p1 slope 0.1 0.2 &
lane D sl-rw0p8-0p1 slope 0.1 0.8 &
lane E tt-0p1 top-terrace 0.1 0.4 &
lane F at-0p4 all-top 0.4 0.4 at-0p2 all-top 0.2 0.4 sl-0p4 slope 0.4 0.4 sl-0p2 slope 0.2 0.4 sl-rw0p2-0p2 slope 0.2 0.2 sl-rw0p8-0p2 slope 0.2 0.8 tt-0p4 top-terrace 0.4 0.4 tt-0p2 top-terrace 0.2 0.4 &
wait
echo "batch end $(date -u +%FT%TZ)" >> "$status"

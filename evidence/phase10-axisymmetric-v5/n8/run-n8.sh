#!/usr/bin/env bash
# N8 (V5 review): rerun V5's table from retained evidence, the catalogue CLI's fresh restore of
# phase10-axisymmetric-runs@2026-12-01, after verifying that restore against the collection's bound
# owner manifest. Writes only to this scratch folder.
set -u
W="C:/Users/biao3/Documents/GitHub/snowflake/.claude/worktrees/phase10-two-month-kickoff-2a4432"
N="C:/Users/biao3/AppData/Local/Temp/claude/b9bb4fea776bc6e1/ec92fa2b-049f-4a62-925c-c3d0369768ff/scratchpad/n8"
R="out/restores/phase10-axisymmetric-runs-2026-12-01-cli/v5"
stamp() { date -u +%Y-%m-%dT%H:%M:%S.%3NZ; }
cd "$W" || exit 1
if [ -e "$N/table.json" ] || [ -e "$N/verify.exit" ]; then echo "N8 outputs already exist" >&2; exit 1; fi
git --no-optional-locks rev-parse HEAD > "$N/head-before.txt"
git --no-optional-locks status --porcelain > "$N/status-before.txt"
stamp > "$N/verify.start"
npm.cmd run assets:verify-restored -- --collection phase10-axisymmetric-runs@2026-12-01 --from out/restores/phase10-axisymmetric-runs-2026-12-01-cli > "$N/verify.log" 2> "$N/verify.err"
echo $? > "$N/verify.exit"
stamp > "$N/verify.end"
stamp > "$N/table.start"
node verification/axisymmetric/main.ts table --set v5 --oracle "$R/oracle" --in "$R/rows" --regression "$R/v1v3-regression" --regression-v1b "$R/v1b-regression" --regression-v4 "$R/v4-regression" --out "$N/table.json" > "$N/table.log" 2> "$N/table.err"
echo $? > "$N/table.exit"
stamp > "$N/table.end"
git --no-optional-locks rev-parse HEAD > "$N/head-after.txt"
git --no-optional-locks status --porcelain > "$N/status-after.txt"
echo "verify $(cat "$N/verify.exit") table $(cat "$N/table.exit")"

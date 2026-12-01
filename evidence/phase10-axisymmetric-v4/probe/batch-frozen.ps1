# SCRATCH batch: several completions per solve with the frozen-field local update, one process at a time.
$d = "C:\Users\biao3\AppData\Local\Temp\claude\b9bb4fea776bc6e1\ec92fa2b-049f-4a62-925c-c3d0369768ff\scratchpad\v4-probe"
$runs = @(
  @("0.4", "2", "1"),
  @("0.4", "4", "1"),
  @("0.2", "2", "4"),
  @("0.2", "4", "4"),
  @("0.2", "8", "4"),
  @("0.1", "2", "8"),
  @("0.1", "4", "8"),
  @("0.1", "8", "8"),
  @("0.1", "16", "8")
)
foreach ($r in $runs) {
  $h = $r[0]; $k = $r[1]; $s = $r[2]
  $name = "h$h-s1-t8-K$k-ff"
  $start = Get-Date
  & node "$d\run-v4.mts" --h $h --sigma 0.01 --tend 8 --K $k --mode frozen-field --sample $s --out "$d\runs\$name" 1> "$d\runs\$name.log" 2> "$d\runs\$name.err"
  $code = $LASTEXITCODE
  $secs = ((Get-Date) - $start).TotalSeconds
  "$name exit $code after $([math]::Round($secs, 1)) s" | Out-File -Append -Encoding utf8 "$d\runs\batch-frozen.status"
}
"done" | Out-File -Append -Encoding utf8 "$d\runs\batch-frozen.status"

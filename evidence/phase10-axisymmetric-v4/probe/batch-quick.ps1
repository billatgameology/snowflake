# SCRATCH batch of short V4 probe runs, one after another (one process at a time).
$d = "C:\Users\biao3\AppData\Local\Temp\claude\b9bb4fea776bc6e1\ec92fa2b-049f-4a62-925c-c3d0369768ff\scratchpad\v4-probe"
$runs = @(
  @("0.2", "8", "1", "4"),
  @("0.4", "4", "1", "1"),
  @("0.2", "4", "1", "4"),
  @("0.1", "4", "1", "8"),
  @("0.4", "8", "2", "1"),
  @("0.4", "8", "4", "1"),
  @("0.2", "8", "2", "4"),
  @("0.2", "8", "4", "4"),
  @("0.2", "8", "8", "4"),
  @("0.1", "8", "2", "8"),
  @("0.1", "8", "4", "8"),
  @("0.1", "8", "8", "8"),
  @("0.1", "8", "16", "8")
)
foreach ($r in $runs) {
  $h = $r[0]; $t = $r[1]; $k = $r[2]; $s = $r[3]
  $name = "h$h-s1-t$t-K$k"
  $start = Get-Date
  & node "$d\run-v4.mts" --h $h --sigma 0.01 --tend $t --K $k --sample $s --out "$d\runs\$name" 1> "$d\runs\$name.log" 2> "$d\runs\$name.err"
  $code = $LASTEXITCODE
  $secs = ((Get-Date) - $start).TotalSeconds
  "$name exit $code after $([math]::Round($secs, 1)) s" | Out-File -Append -Encoding utf8 "$d\runs\batch-quick.status"
}
"done" | Out-File -Append -Encoding utf8 "$d\runs\batch-quick.status"

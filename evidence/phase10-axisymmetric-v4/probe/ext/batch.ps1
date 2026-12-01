# SCRATCH batch for the V4 probe extension: one lane of runs, one node process at a time.
# Usage: powershell -File batch.ps1 -Lane A|B|C   (three lanes at most run at once)
param([string]$Lane)
$d = "C:\Users\biao3\AppData\Local\Temp\claude\b9bb4fea776bc6e1\ec92fa2b-049f-4a62-925c-c3d0369768ff\scratchpad\v4-probe\ext"
$lanes = @{
  "A" = @(
    ,@("run", "uniform-facet", "0.1", "v4u-0p1")
  );
  "B" = @(
    @("run", "constant", "0.1", "v4k-0p1"),
    @("run", "constant", "0.2", "v4k-0p2"),
    @("cross", "constant", "0.4", "cross-v4k-0p4"),
    @("cross", "constant", "0.2", "cross-v4k-0p2")
  );
  "C" = @(
    @("run", "uniform-facet", "0.2", "v4u-0p2"),
    @("regress", "", "0.2", "regress-tt-0p2"),
    @("cross", "uniform-facet", "0.4", "cross-v4u-0p4"),
    @("cross", "uniform-facet", "0.2", "cross-v4u-0p2")
  )
}
foreach ($r in $lanes[$Lane]) {
  $kind = $r[0]; $arm = $r[1]; $h = $r[2]; $name = $r[3]
  $start = Get-Date
  if ($kind -eq "run") {
    & node "$d\run-ext.mts" --arm $arm --h $h --tend 8 --tread 4 --out "$d\runs\$name" 1> "$d\runs\$name.log" 2> "$d\runs\$name.err"
  } elseif ($kind -eq "cross") {
    & node "$d\crosscheck.mts" --arm $arm --h $h --tend 8 1> "$d\runs\$name.log" 2> "$d\runs\$name.err"
  } else {
    & node "$d\regress-tt.mts" $h 1> "$d\runs\$name.log" 2> "$d\runs\$name.err"
  }
  $code = $LASTEXITCODE
  $secs = ((Get-Date) - $start).TotalSeconds
  "lane $Lane $name exit $code after $([math]::Round($secs, 1)) s" | Out-File -Append -Encoding utf8 "$d\runs\batch.status"
}
"lane $Lane done" | Out-File -Append -Encoding utf8 "$d\runs\batch.status"

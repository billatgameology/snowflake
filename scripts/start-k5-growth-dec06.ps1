# K5 protocol item 7 (docs/plans/phase10-two-month-program-nov30.md, registered 2026-12-06): one
# arm of K5, the growing ball, as its own hidden Node process, with its own stdout and stderr logs
# and its own invocation and exit receipts (precedent: start-hil-front-forecast-nov26.ps1). A K5 run
# cannot resume: a run killed before its record restarts from its start with the next -Attempt,
# and after two restarts of one arm the maker decides. Numerics verification only.
param(
  [Parameter(Mandatory=$true)][ValidateSet('k5-v7','k5-v6')][string]$Arm,
  [ValidateRange(1,3)][int]$Attempt=1,
  [ValidateSet('40','36')][string]$Extent='40'
)
$ErrorActionPreference='Stop'
$taskRoot=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $taskRoot
$env:PSModulePath=Join-Path $env:SystemRoot 'System32/WindowsPowerShell/v1.0/Modules'
$taskNode=(Get-Command node.exe).Source
$taskRequired='v'+(Get-Content -LiteralPath (Join-Path $taskRoot '.nvmrc') -Raw).Trim()
if ((& $taskNode --version) -ne $taskRequired) { throw "Use the registered Node runtime $taskRequired" }
$taskEntry=Join-Path $taskRoot 'verification/known-answer/main.ts'
$taskOut=Join-Path $taskRoot 'out/phase10-known-answer-growth/runs'
$taskLogs=Join-Path $taskOut 'logs'
$null=New-Item -ItemType Directory -Path $taskLogs -Force
$taskPrefix=Join-Path $taskLogs ("$Arm-attempt$Attempt")
if (Test-Path -LiteralPath "$taskPrefix-invocation.json") { throw "attempt $Attempt of $Arm already has receipts at $taskPrefix" }
$taskStarted=[DateTime]::UtcNow.ToString('o')
$taskArguments=@($taskEntry,'k5',$Arm,'--out',$taskOut,'--attempt',[string]$Attempt)
if ($Extent -eq '36') { $taskArguments+=@('--extent','36') }
$taskSource=(git rev-parse HEAD)
$taskClean=[string]::IsNullOrWhiteSpace((git status --porcelain | Out-String))
# Item 7's keep-awake: this thread asks the system not to idle-sleep (ES_CONTINUOUS plus
# ES_SYSTEM_REQUIRED, 2147483649) until it exits. No setting changes; a restart still ends the run.
Add-Type -Namespace K5Launch -Name Power -MemberDefinition '[System.Runtime.InteropServices.DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint esFlags);'
$taskAwake=([K5Launch.Power]::SetThreadExecutionState([uint32]2147483649) -ne 0)
$taskRecord=@{arm=$Arm;attempt=$Attempt;extent=$Extent;command=@($taskNode)+$taskArguments;source=$taskSource;cleanTree=$taskClean;keepAwake=$taskAwake;startedUtc=$taskStarted;wrapperPid=$PID;PSModulePath=$env:PSModulePath;stdout="$taskPrefix.stdout.log";stderr="$taskPrefix.stderr.log"}
$taskRecord | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath "$taskPrefix-invocation.json"
try {
  $taskQuotedArguments=$taskArguments | ForEach-Object { '"'+$_+'"' }
  $taskChild=Start-Process -FilePath $taskNode -ArgumentList $taskQuotedArguments -WorkingDirectory $taskRoot -WindowStyle Hidden -RedirectStandardOutput "$taskPrefix.stdout.log" -RedirectStandardError "$taskPrefix.stderr.log" -PassThru
  $null=$taskChild.Handle
  $taskRecord.nodePid=$taskChild.Id
  $taskRecord | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath "$taskPrefix-invocation.json"
  $taskChild.WaitForExit()
  $taskCode=$taskChild.ExitCode
  @{arm=$Arm;attempt=$Attempt;exitCode=$taskCode;startedUtc=$taskStarted;finishedUtc=[DateTime]::UtcNow.ToString('o');stdout="$taskPrefix.stdout.log";stderr="$taskPrefix.stderr.log"} | ConvertTo-Json | Set-Content -LiteralPath "$taskPrefix-exit.json"
  exit $taskCode
} catch {
  @{arm=$Arm;attempt=$Attempt;startedUtc=$taskStarted;failedUtc=[DateTime]::UtcNow.ToString('o');error=$_.Exception.Message} | ConvertTo-Json | Set-Content -LiteralPath "$taskPrefix-wrapper-error.json"
  throw
}

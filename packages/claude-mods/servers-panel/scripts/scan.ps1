# Lists the web servers listening outside Windows services, one row per process,
# with the Claude session that started it. Only the ports that match a pattern of
# -Ports (comma-joined, * is any digits: 80* or 3000) are probed
param([int]$ProtectPid, [string]$CachePath, [string]$Ports)

$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8

. (Join-Path $PSScriptRoot 'proc.ps1')
. (Join-Path $PSScriptRoot 'web.ps1')

# The listener query and the process query take hundreds of ms each and neither needs the other
$listen = [powershell]::Create().AddScript({ Get-NetTCPConnection -State Listen })
$pending = $listen.BeginInvoke()

$procs = @{}
Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, CreationDate, SessionId, Name |
  ForEach-Object { $procs[[int]$_.ProcessId] = $_ }

# A Claude process writes sessions\<pid>.json; its procStart has a digit CIM drops, so the
# last one is left out, and a file left by an earlier process under the same PID never matches
$sessions = @{}
function Get-Session($proc) {
  $procId = [int]$proc.ProcessId
  if (-not $sessions.ContainsKey($procId)) {
    $file = Join-Path $HOME ".claude\sessions\$procId.json"
    $session = if (Test-Path $file) { Get-Content $file -Raw | ConvertFrom-Json }
    $isSame = $session -and ((Get-Stamp $proc) -replace '.$') -eq ($session.procStart -replace '.$')
    $sessions[$procId] = if ($isSame) { $session }
  }
  $sessions[$procId]
}

# A parent younger than its child is a reused PID: the chain ends there
function Get-Ancestors($procId) {
  $child = $procs[$procId]
  while ($child) {
    $parent = $procs[[int]$child.ParentProcessId]
    if (-not $parent -or $parent.ProcessId -eq $child.ProcessId -or $parent.CreationDate -gt $child.CreationDate) { break }
    $parent
    $child = $parent
  }
}

$protected = @{ [int]$ProtectPid = $true }
Get-Ancestors $ProtectPid | ForEach-Object { $protected[[int]$_.ProcessId] = $true }

function Test-Port($port) {
  foreach ($pattern in $Ports -split ',') { if ("$port" -like $pattern) { return $true } }
  $false
}

# Session 0 holds the services and the system: never probed, never listed
$connections = $listen.EndInvoke($pending)
$listen.Dispose()
$targets = $connections |
  Where-Object { $procs[[int]$_.OwningProcess] -and $procs[[int]$_.OwningProcess].SessionId -ne 0 } |
  Where-Object { Test-Port $_.LocalPort } |
  Group-Object OwningProcess, LocalPort |
  ForEach-Object {
    $connection = $_.Group[0]
    $procId = [int]$connection.OwningProcess
    [pscustomobject]@{
      key     = "${procId}:$(Get-Stamp $procs[$procId]):$($connection.LocalPort)"
      procId  = $procId
      port    = [int]$connection.LocalPort
      address = Get-ProbeAddress $connection.LocalAddress
    }
  }

$answers = Get-WebAnswers @($targets) $CachePath

$rows = $targets | Where-Object { $answers[$_.key].isWeb } | Group-Object procId | ForEach-Object {
  $procId = [int]$_.Name
  $proc = $procs[$procId]
  $ancestors = @(Get-Ancestors $procId)
  $owner = $ancestors | Where-Object { Get-Session $_ } | Select-Object -First 1
  if (-not $owner) { $owner = $ancestors | Where-Object { $_.Name -eq 'claude.exe' } | Select-Object -First 1 }
  $session = if ($owner) { Get-Session $owner }

  [pscustomobject]@{
    pid         = $procId
    startedAt   = Get-Stamp $proc
    name        = $proc.Name
    ports       = @($_.Group | ForEach-Object { $_.port } | Sort-Object)
    isClaude    = [bool]$owner
    session     = if ($session) { @{ name = $session.name; cwd = $session.cwd } } else { $null }
    isProtected = [bool]($protected[$procId] -or $proc.Name -eq 'claude.exe')
  }
}

ConvertTo-Json -InputObject @($rows) -Depth 4 -Compress

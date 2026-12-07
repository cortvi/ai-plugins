# Kills a process and its children, only if the PID still names the process the scan saw
param([int]$Id, [string]$StartedAt)

$ErrorActionPreference = 'SilentlyContinue'
[Console]::OutputEncoding = [Text.Encoding]::UTF8

. (Join-Path $PSScriptRoot 'proc.ps1')

# The stamp comes from the same CIM property the scan read, so it matches exactly
$proc = Get-CimInstance Win32_Process -Filter "ProcessId=$Id" -Property CreationDate

if (-not $proc) {
  $result = @{ isKilled = $false; reason = 'already gone' }
} elseif ((Get-Stamp $proc) -ne $StartedAt) {
  $result = @{ isKilled = $false; reason = 'the PID belongs to another process now' }
} else {
  $output = taskkill /PID $Id /T /F 2>&1 | Out-String
  $result = @{ isKilled = $LASTEXITCODE -eq 0; reason = $output.Trim() }
}

ConvertTo-Json -InputObject $result -Compress

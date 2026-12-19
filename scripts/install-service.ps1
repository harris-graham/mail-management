<#
.SYNOPSIS
  Installs Mail Management as a Windows service (starts at boot, restarts on failure).

.DESCRIPTION
  Uses NSSM (https://nssm.cc), a small service wrapper for ordinary programs.
  Run from an ELEVATED PowerShell, from anywhere, AFTER:
    1. pnpm install
    2. copying .env.example to .env and filling it in
    3. pnpm build
    4. pnpm --filter @mail/api db:migrate

.EXAMPLE
  .\scripts\install-service.ps1 -NssmPath C:\tools\nssm\win64\nssm.exe -OpenFirewall
#>
[CmdletBinding()]
param(
  [string]$ServiceName = 'MailManagement',
  [string]$NssmPath = 'nssm.exe',
  [int]$Port = 5000,
  [switch]$OpenFirewall
)

$ErrorActionPreference = 'Stop'

$root = Split-Path -Parent $PSScriptRoot
$apiDir = Join-Path $root 'apps\api'
$entry = Join-Path $apiDir 'dist\server.js'
$envFile = Join-Path $root '.env'
$logDir = Join-Path $root 'logs'

if (-not (Test-Path $entry)) { throw "Not built yet: $entry is missing. Run 'pnpm build' first." }
if (-not (Test-Path $envFile)) { throw "Missing $envFile. Copy .env.example to .env and fill it in." }
if (-not (Get-Command $NssmPath -ErrorAction SilentlyContinue)) { throw "NSSM not found at '$NssmPath'. Download it from https://nssm.cc and pass -NssmPath." }

$node = (Get-Command node -ErrorAction Stop).Source
New-Item -ItemType Directory -Force $logDir | Out-Null

if (& $NssmPath status $ServiceName 2>$null) {
  Write-Host "Service '$ServiceName' already exists; removing it to reinstall."
  & $NssmPath stop $ServiceName confirm 2>$null | Out-Null
  & $NssmPath remove $ServiceName confirm | Out-Null
}

& $NssmPath install $ServiceName $node "--env-file=$envFile" $entry | Out-Null
& $NssmPath set $ServiceName AppDirectory $apiDir | Out-Null
& $NssmPath set $ServiceName DisplayName 'Mail Management' | Out-Null
& $NssmPath set $ServiceName Start SERVICE_AUTO_START | Out-Null
& $NssmPath set $ServiceName AppExit Default Restart | Out-Null
& $NssmPath set $ServiceName AppRestartDelay 5000 | Out-Null
& $NssmPath set $ServiceName AppStdout (Join-Path $logDir 'service.log') | Out-Null
& $NssmPath set $ServiceName AppStderr (Join-Path $logDir 'service.log') | Out-Null
& $NssmPath set $ServiceName AppRotateFiles 1 | Out-Null
& $NssmPath set $ServiceName AppRotateOnline 1 | Out-Null
& $NssmPath set $ServiceName AppRotateBytes 10485760 | Out-Null

if ($OpenFirewall) {
  $ruleName = "$ServiceName (TCP $Port)"
  if (-not (Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -DisplayName $ruleName -Direction Inbound -Protocol TCP -LocalPort $Port -Action Allow -Profile Domain,Private | Out-Null
    Write-Host "Opened inbound TCP $Port on Domain/Private networks."
  }
}

Start-Service $ServiceName
Write-Host "Service '$ServiceName' installed and started. Logs: $logDir\service.log"
Write-Host "Check it: http://localhost:$Port/api/health"

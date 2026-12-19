<#
.SYNOPSIS
  Dumps the Mail Management database to a dated file and deletes old dumps.

.DESCRIPTION
  Reads DATABASE_URL from the repository's .env, runs pg_dump (custom format, restorable with
  pg_restore), and keeps the last -KeepDays days of dumps. The password is passed through the
  PGPASSWORD variable rather than on the command line, so it does not show in the process list.

  Schedule it daily, for example (elevated PowerShell):
    $action  = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument '-NoProfile -File "D:\mail-management\scripts\backup-db.ps1"'
    $trigger = New-ScheduledTaskTrigger -Daily -At 2am
    Register-ScheduledTask -TaskName 'MailManagementBackup' -Action $action -Trigger $trigger -User 'SYSTEM'

  Restore:  pg_restore --clean --if-exists --dbname=<url> <file.dump>
#>
[CmdletBinding()]
param(
  [string]$BackupDir = 'C:\mail-backups',
  [int]$KeepDays = 30,
  [string]$PgDump = 'pg_dump.exe'
)

$ErrorActionPreference = 'Stop'

$envFile = Join-Path (Split-Path -Parent $PSScriptRoot) '.env'
if (-not (Test-Path $envFile)) { throw "Missing $envFile" }

$line = Get-Content $envFile | Where-Object { $_ -match '^\s*DATABASE_URL\s*=' } | Select-Object -First 1
if (-not $line) { throw 'DATABASE_URL not found in .env' }
$url = [uri](($line -split '=', 2)[1].Trim())

$userInfo = $url.UserInfo -split ':', 2
$user = [uri]::UnescapeDataString($userInfo[0])
$password = if ($userInfo.Count -gt 1) { [uri]::UnescapeDataString($userInfo[1]) } else { '' }
$database = $url.AbsolutePath.TrimStart('/')
$port = if ($url.Port -gt 0) { $url.Port } else { 5432 }

New-Item -ItemType Directory -Force $BackupDir | Out-Null
$file = Join-Path $BackupDir ("mail_management_{0:yyyyMMdd_HHmmss}.dump" -f (Get-Date))

$env:PGPASSWORD = $password
try {
  & $PgDump --host=$($url.Host) --port=$port --username=$user --format=custom --file=$file $database
  if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE" }
}
finally {
  Remove-Item Env:\PGPASSWORD -ErrorAction SilentlyContinue
}

Get-ChildItem $BackupDir -Filter 'mail_management_*.dump' |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$KeepDays) } |
  Remove-Item -Force

Write-Host "Backup written: $file"

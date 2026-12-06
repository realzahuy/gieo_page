param([Parameter(Mandatory = $true)][string]$Name)
$ErrorActionPreference = 'Stop'
if ($Name -notmatch '^[a-z0-9_]+$') { throw 'Migration name must contain only lowercase letters, numbers and underscores.' }
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root 'packages\database\scripts\prisma.mjs'
$sql = & node $cli migrate diff --from-config-datasource --to-schema prisma --script --exit-code
if ($LASTEXITCODE -eq 0) { throw 'No schema changes detected.' }
if ($LASTEXITCODE -ne 2) { throw 'Prisma migrate diff failed.' }
$migration = Join-Path $root ("packages\database\prisma\migrations\{0}_{1}" -f (Get-Date -Format 'yyyyMMddHHmmss'), $Name)
New-Item -ItemType Directory -Path $migration | Out-Null
[System.IO.File]::WriteAllText((Join-Path $migration 'migration.sql'), ($sql -join [Environment]::NewLine), [System.Text.UTF8Encoding]::new($false))
Push-Location $root
try { pnpm db:migrate } finally { Pop-Location }

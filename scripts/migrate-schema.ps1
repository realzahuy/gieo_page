param([Parameter(Mandatory = $true)][string]$Name)
$ErrorActionPreference = 'Stop'
if ($Name -notmatch '^[a-z0-9_]+$') { throw 'Migration name must contain only lowercase letters, numbers and underscores.' }
$root = Split-Path -Parent $PSScriptRoot
$line = Get-Content -LiteralPath (Join-Path $root '.env') | Where-Object { $_ -like 'DATABASE_URL=*' }
$env:DATABASE_URL = $line.Substring('DATABASE_URL='.Length)
$schema = Join-Path $root 'packages\database\prisma'
$sql = & node (Join-Path $root 'packages\database\node_modules\prisma\build\index.js') migrate diff --from-url $env:DATABASE_URL --to-schema-datamodel $schema --script
if ($LASTEXITCODE -ne 0) { throw 'Prisma migrate diff failed.' }
if (-not ($sql -join '').Trim()) { throw 'No schema changes detected.' }
$migration = Join-Path $root ("packages\database\prisma\migrations\{0}_{1}" -f (Get-Date -Format 'yyyyMMddHHmmss'), $Name)
New-Item -ItemType Directory -Path $migration | Out-Null
[System.IO.File]::WriteAllText((Join-Path $migration 'migration.sql'), ($sql -join [Environment]::NewLine), [System.Text.UTF8Encoding]::new($false))
Push-Location $root
try { pnpm db:migrate } finally { Pop-Location }

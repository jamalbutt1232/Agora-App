# Full local reset: drop voterApp and apply sql/*.sql in order.
# Usage: .\sql\scripts\reset_local_database.ps1 -User root
param(
    [string]$User = "root",
    [string]$Database = "voterApp"
)

$ErrorActionPreference = "Stop"
$SqlDir = Split-Path $PSScriptRoot -Parent

$files = @(
    "schema.sql",
    "seed_survey_topics.sql",
    "seed_cities.sql",
    "seed_demo_data.sql",
    "seed_demo_surveys.sql",
    "views.sql",
    "procedures.sql",
    "triggers.sql",
    "events.sql",
    "seed_local_admin.sql",
    "stripe_integration.sql"
)

Write-Host "Dropping and recreating database $Database ..."
mysql -u $User -p -e "DROP DATABASE IF EXISTS $Database; CREATE DATABASE $Database CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

foreach ($f in $files) {
    $path = Join-Path $SqlDir $f
    if (-not (Test-Path $path)) { throw "Missing $path" }
    Write-Host "Applying $f ..."
    $sourcePath = ($path -replace '\\', '/')
    cmd /c "mysql -u $User -p $Database < ""$sourcePath"""
    if ($LASTEXITCODE -ne 0) { throw "Failed on $f" }
}

Write-Host "Done. Verify: mysql -u $User -p $Database -e `"SHOW TABLES;`""

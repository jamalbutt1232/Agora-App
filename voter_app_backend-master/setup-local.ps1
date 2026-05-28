# Creates .venv and installs dependencies for local dev (Python 3.12+ including 3.14).
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
if (-not (Test-Path .venv)) {
  python -m venv .venv
}
& .\.venv\Scripts\python.exe -m pip install --upgrade pip
& .\.venv\Scripts\pip.exe install -r requirements-local.txt
Write-Host "Done. Start server with: .\.venv\Scripts\python.exe main.py"

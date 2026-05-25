$ErrorActionPreference = "Stop"

$debugKeystore = Join-Path $env:USERPROFILE ".android\debug.keystore"

if (-not (Test-Path $debugKeystore)) {
    Write-Host "Debug keystore not found at: $debugKeystore"
    Write-Host "Run npm run android once to generate the debug keystore."
    exit 1
}

$keytool = "keytool"

if ($env:JAVA_HOME) {
    $javaKeytool = Join-Path $env:JAVA_HOME "bin\keytool.exe"
    if (Test-Path $javaKeytool) {
        $keytool = $javaKeytool
    }
}

Write-Host "Using debug keystore:"
Write-Host $debugKeystore
Write-Host ""

& $keytool -list -v `
    -keystore $debugKeystore `
    -alias androiddebugkey `
    -storepass android `
    -keypass android | Select-String -Pattern "SHA1|SHA-1|SHA256|SHA-256"
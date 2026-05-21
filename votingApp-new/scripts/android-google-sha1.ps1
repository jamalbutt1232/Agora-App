# Print SHA-1 / SHA-256 for Google Cloud Console → Credentials → Android OAuth client.
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
$ks = Join-Path $Root "android\app\debug.keystore"
$jbr = "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe"

if (-not (Test-Path $ks)) {
    Write-Error "Missing $ks — run npm run android once to generate the android folder."
}
if (-not (Test-Path $jbr)) {
    Write-Error "keytool not found at $jbr"
}

Write-Host "Package name (app.json): com.anonymous.votingApprn"
Write-Host ""
& $jbr -list -v -keystore $ks -storepass android -alias androiddebugkey |
    Select-String -Pattern "SHA1:|SHA256:"

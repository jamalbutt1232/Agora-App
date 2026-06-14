# Clean Android native / CMake caches (Windows). Safe to run before npm run android.
param(
    [string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot)
)

$ErrorActionPreference = "Continue"
Set-Location $ProjectRoot

function Remove-DirIfExists([string]$Path) {
    if (Test-Path $Path) {
        Write-Host "Removing $Path"
        Remove-Item -Recurse -Force $Path -ErrorAction SilentlyContinue
    }
}

$paths = @(
    "android\.cxx",
    "android\app\.cxx",
    "android\build",
    "android\app\build",
    "node_modules\react-native-worklets\android\.cxx",
    "node_modules\react-native-worklets\android\build",
    "node_modules\react-native-reanimated\android\.cxx",
    "node_modules\react-native-reanimated\android\build",
    "node_modules\react-native-screens\android\.cxx",
    "node_modules\react-native-gesture-handler\android\.cxx"
)

foreach ($p in $paths) {
    Remove-DirIfExists (Join-Path $ProjectRoot $p)
}

if (Test-Path (Join-Path $ProjectRoot "android\gradlew.bat")) {
    Write-Host "Running gradlew clean..."
    Push-Location (Join-Path $ProjectRoot "android")
    & .\gradlew.bat clean
    Pop-Location
}

Write-Host "Native clean complete."

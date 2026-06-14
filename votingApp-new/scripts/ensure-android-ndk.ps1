# Pin Android NDK before native builds (Expo SDK 54 expects NDK 26.1.10909125).
param(
    [string]$ProjectRoot = (Split-Path -Parent $PSScriptRoot),
    [string]$PreferredNdkVersion = "26.1.10909125",
    [string]$FallbackNdkVersion = "27.1.12297006"
)

$ErrorActionPreference = "Stop"
$Sdk = $env:ANDROID_HOME
if (-not $Sdk) {
    $Sdk = "$env:LOCALAPPDATA\Android\Sdk"
}

function Resolve-NdkPath {
    param([string]$Version)
    $path = Join-Path $Sdk "ndk\$Version"
    if (Test-Path $path) { return $path }
    return $null
}

$NdkPath = Resolve-NdkPath -Version $PreferredNdkVersion
$NdkVersion = $PreferredNdkVersion

if (-not $NdkPath) {
    $NdkPath = Resolve-NdkPath -Version $FallbackNdkVersion
    if ($NdkPath) {
        $NdkVersion = $FallbackNdkVersion
        Write-Warning @"
NDK $PreferredNdkVersion not found. Using NDK $FallbackNdkVersion at:
  $NdkPath

Install NDK $PreferredNdkVersion (recommended for Expo SDK 54):
  Android Studio -> SDK Manager -> SDK Tools -> NDK (Side by side) -> Show Package Details

The Windows libc++ patch (patch-ndk-link.ps1) will run before build to avoid worklets linker errors on NDK 27.
"@
    }
}

if (-not $NdkPath) {
    Write-Error @"
No compatible Android NDK found under $Sdk\ndk

Install one of:
  - $PreferredNdkVersion (recommended, matches app.json expo-build-properties)
  - $FallbackNdkVersion (fallback; requires patch-ndk-link.ps1)
"@
}

$AndroidDir = Join-Path $ProjectRoot "android"
if (-not (Test-Path $AndroidDir)) {
    Write-Host "ensure-android-ndk: android/ not found yet (expo prebuild will create it)"
    return
}

$LocalPropsPath = Join-Path $AndroidDir "local.properties"
$lines = @()
if (Test-Path $LocalPropsPath) {
    $lines = Get-Content $LocalPropsPath | Where-Object {
        $_ -notmatch '^\s*ndk\.dir\s*=' -and $_ -notmatch '^\s*sdk\.dir\s*='
    }
}

$SdkDirEscaped = ($Sdk -replace '\\', '\\')
$NdkDirEscaped = ($NdkPath -replace '\\', '\\')

$newContent = @(
    "sdk.dir=$SdkDirEscaped"
    "ndk.dir=$NdkDirEscaped"
) + $lines

Set-Content -Path $LocalPropsPath -Value ($newContent -join "`n")
Write-Host "ensure-android-ndk: using NDK $NdkVersion"
Write-Host "ensure-android-ndk: ndk.dir=$NdkPath"

if ($Sdk -match '\s' -or $NdkPath -match '\s') {
    Write-Warning @"
Android SDK or NDK path contains spaces (common cause of CMake failures on Windows):
  SDK: $Sdk
  NDK: $NdkPath

Recommended: install NDK 26.1.10909125 to a short path without spaces, e.g. C:\ndk\26.1.10909125
Then set android/local.properties: ndk.dir=C\:\\ndk\\26.1.10909125
Or map the SDK: subst S: `"$Sdk`" and use S:\ndk\...
"@
}

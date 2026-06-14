# Build and install votingApp-new on a USB-connected Android device.
# Run from repo root:  npm run android

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

$Jbr = "C:\Program Files\Android\Android Studio\jbr"
if (-not (Test-Path "$Jbr\bin\java.exe")) {
    Write-Error @"
Java JDK not found at: $Jbr
Install Android Studio, or set JAVA_HOME to a JDK 17+ folder.
"@
}

$Sdk = "$env:LOCALAPPDATA\Android\Sdk"
$Adb = "$Sdk\platform-tools\adb.exe"
if (-not (Test-Path $Adb)) {
    Write-Error "Android SDK not found at $Sdk. Install Android Studio SDK Platform-Tools."
}

# Short Gradle cache path avoids Windows MAX_PATH (260) failures in CMake/ninja builds.
$GradleHome = "E:\gradle-cache"
if (-not (Test-Path $GradleHome)) {
    New-Item -ItemType Directory -Force -Path $GradleHome | Out-Null
}

$env:JAVA_HOME = $Jbr
$env:ANDROID_HOME = $Sdk
$env:GRADLE_USER_HOME = $GradleHome
$env:NODE_ENV = "development"
$env:Path = "$Jbr\bin;$Sdk\platform-tools;$Sdk\emulator;" + $env:Path

$rootLen = $Root.Length
if ($rootLen -gt 80) {
    Write-Warning @"
Project path is long ($rootLen chars): $Root
If the build fails with 'Filename longer than 260 characters', either:
  1) Move the project to a short path (e.g. E:\agora\votingApp-new), or
  2) Map a drive letter:  subst R: `"$Root`"  then build from R:\
"@
}

Write-Host "JAVA_HOME=$env:JAVA_HOME"
Write-Host "GRADLE_USER_HOME=$env:GRADLE_USER_HOME"
Write-Host "Checking device..."
& $Adb devices

# Single ABI: faster builds and fewer Windows CMake path-length failures.
$env:ORG_GRADLE_PROJECT_reactNativeArchitectures = "arm64-v8a"

Write-Host "Syncing native project from app.json (NDK pin, intent filters, plugins)..."
npx expo prebuild --platform android --no-install

Write-Host "Ensuring NDK 26.1.10909125 via android/local.properties..."
powershell -ExecutionPolicy Bypass -File "$Root\scripts\ensure-android-ndk.ps1" -ProjectRoot $Root

Write-Host "Applying Windows libc++ link patches (safety net for NDK 27 / prefabs)..."
powershell -ExecutionPolicy Bypass -File "$Root\scripts\patch-ndk-link.ps1"

Write-Host "Building and installing (expo run:android)..."
npm run android:native

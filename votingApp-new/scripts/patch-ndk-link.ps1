# Windows: ensure native modules link libc++_shared (required for NDK 27 + New Architecture).
# Expo SDK 54 pins NDK 26 via expo-build-properties; this script is a safety net when NDK 27
# is picked up locally or prefabs omit the C++ runtime on Windows CMake builds.
# See: https://github.com/software-mansion/react-native-reanimated/issues/9444

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

function Add-CxxSharedForLibrary {
    param(
        [string]$Content,
        [string]$LibraryName
    )

    if ($Content -match "c\+\+_shared") {
        return $Content
    }
    if ($Content -notmatch "add_library\($LibraryName\s") {
        return $Content
    }

    $line = "target_link_libraries($LibraryName c++_shared)"
    if ($Content -match [regex]::Escape($line)) {
        return $Content
    }

    return ($Content.TrimEnd() + "`r`n`r`n# Added by scripts/patch-ndk-link.ps1 (Windows libc++ runtime)`r`n$line`r`n")
}

function Patch-CmakeFile {
    param([string]$RelativePath)

    $path = Join-Path $Root $RelativePath
    if (-not (Test-Path $path)) {
        Write-Host "patch-ndk-link: skip missing $RelativePath"
        return
    }

    $content = Get-Content $path -Raw
    if ($content -notmatch "target_link_libraries") {
        Write-Host "patch-ndk-link: skip (no target_link_libraries) $RelativePath"
        return
    }
    if ($content -match "c\+\+_shared") {
        Write-Host "patch-ndk-link: already patched $RelativePath"
        return
    }

    $updated = $content
    if ($RelativePath -match "react-native-worklets") {
        $updated = Add-CxxSharedForLibrary -Content $updated -LibraryName "worklets"
    }
    elseif ($RelativePath -match "react-native-reanimated") {
        $updated = Add-CxxSharedForLibrary -Content $updated -LibraryName "reanimated"
    }
    else {
        # Generic: append c++_shared to the first add_library SHARED target name we find.
        if ($updated -match "add_library\((?<name>[A-Za-z0-9_]+)\s+SHARED") {
            $name = $Matches["name"]
            $updated = Add-CxxSharedForLibrary -Content $updated -LibraryName $name
        }
    }

    if ($updated -eq $content) {
        Write-Warning "patch-ndk-link: no changes applied to $RelativePath"
        return
    }

    Set-Content -Path $path -Value $updated -NoNewline
    Write-Host "patch-ndk-link: updated $RelativePath"
}

$targets = @(
    "node_modules\react-native-worklets\android\CMakeLists.txt",
    "node_modules\react-native-reanimated\android\CMakeLists.txt",
    "node_modules\react-native-screens\android\CMakeLists.txt",
    "node_modules\react-native-gesture-handler\android\src\main\jni\CMakeLists.txt"
)

foreach ($t in $targets) {
    Patch-CmakeFile -RelativePath $t
}

Get-ChildItem -Path (Join-Path $Root "node_modules") -Recurse -Filter "CMakeLists.txt" -ErrorAction SilentlyContinue |
    ForEach-Object {
        $rel = $_.FullName.Substring($Root.Length + 1)
        $normalized = $rel -replace '/', '\'
        if ($targets -contains $normalized) { return }
        if ($normalized -match '^node_modules\\react-native\\') { return }
        $raw = Get-Content $_.FullName -Raw -ErrorAction SilentlyContinue
        if ($null -eq $raw) { return }
        if ($raw -match "ReactAndroid" -and $raw -match "target_link_libraries" -and $raw -notmatch "c\+\+_shared") {
            Patch-CmakeFile -RelativePath $rel
        }
    }

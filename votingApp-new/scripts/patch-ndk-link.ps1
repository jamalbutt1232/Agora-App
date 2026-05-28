# Link libc++_shared for NDK 27 native builds (worklets, reanimated, screens, etc.).
# See: https://github.com/software-mansion/react-native-reanimated/issues/9444

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot

function Patch-CmakeFile($relativePath) {
    $path = Join-Path $Root $relativePath
    if (-not (Test-Path $path)) { return }
    $content = Get-Content $path -Raw
    if ($content -notmatch "target_link_libraries") { return }
    if ($content -match "c\+\+_shared") { return }

    $updated = $content -replace "(\s+fbjni::fbjni\s*\r?\n)(\s*\))", "`$1  c++_shared`n`$2"
    if ($updated -eq $content) {
        $updated = $content -replace "(\s+ReactAndroid::jsi\s*\r?\n)(\s*\))", "`$1  c++_shared`n`$2"
    }
    if ($updated -eq $content) {
        $updated = $content -replace "(\s+reactnative\s*\r?\n)(\s*\))", "`$1          c++_shared`n`$2"
    }
    if ($updated -eq $content) {
        $updated = $content -replace "(\s+android\s*\r?\n)(\s*\))", "`$1  c++_shared`n`$2"
    }
    if ($updated -eq $content) {
        Write-Warning "patch-ndk-link: no fbjni/android anchor in $relativePath"
        return
    }
    Set-Content -Path $path -Value $updated -NoNewline
    Write-Host "patch-ndk-link: updated $relativePath"
}

$targets = @(
    "node_modules\react-native-worklets\android\CMakeLists.txt",
    "node_modules\react-native-reanimated\android\CMakeLists.txt",
    "node_modules\react-native-screens\android\CMakeLists.txt",
    "node_modules\expo-modules-core\android\CMakeLists.txt",
    "node_modules\react-native-gesture-handler\android\src\main\jni\CMakeLists.txt"
)

foreach ($t in $targets) {
    Patch-CmakeFile $t
}

# Scan other native modules (picker, svg, etc.) that use ReactAndroid in CMake.
Get-ChildItem -Path (Join-Path $Root "node_modules") -Recurse -Filter "CMakeLists.txt" -ErrorAction SilentlyContinue |
    ForEach-Object {
        $rel = $_.FullName.Substring($Root.Length + 1)
        if ($targets -contains ($rel -replace '/', '\')) { return }
        $raw = Get-Content $_.FullName -Raw -ErrorAction SilentlyContinue
        if ($null -eq $raw) { return }
        if ($raw -match "ReactAndroid" -and $raw -match "target_link_libraries" -and $raw -notmatch "c\+\+_shared") {
            Patch-CmakeFile $rel
        }
    }

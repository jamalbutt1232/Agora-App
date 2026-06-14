const { execSync } = require("child_process");
const path = require("path");

/**
 * Windows-only: patch node_modules CMake to link libc++_shared for worklets/reanimated.
 * Primary NDK fix is expo-build-properties ndkVersion 26.1.10909125 + ensure-android-ndk.ps1.
 * This postinstall patch is a safety net when NDK 27 is used locally.
 */
if (process.platform === "win32") {
  console.log("Running Windows NDK libc++ patch (postinstall)...");
  execSync(
    "powershell -ExecutionPolicy Bypass -File ./scripts/patch-ndk-link.ps1",
    { stdio: "inherit", cwd: path.join(__dirname, "..") },
  );
} else {
  console.log("Skipping Windows-only NDK patch script on non-Windows environment.");
}
const { execSync } = require("child_process");

if (process.platform === "win32") {
  console.log("Running Windows NDK patch script...");

  execSync(
    "powershell -ExecutionPolicy Bypass -File ./scripts/patch-ndk-link.ps1",
    { stdio: "inherit" }
  );
} else {
  console.log("Skipping Windows-only NDK patch script on non-Windows environment.");
}
const os = require("os");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

let config = getDefaultConfig(__dirname);

config = withNativeWind(config, { input: "./global.css" });

// Fewer parallel workers lowers peak RAM during bundling (helps avoid OOM on Windows
// with Skia + Victory + Reanimated + NativeWind).
const cpus = os.cpus()?.length ?? 4;
config.maxWorkers = Math.max(1, Math.min(2, cpus - 1));

// Metro's `exports`-field resolution can warn / fail for some packages (e.g.
// `@react-navigation/native` on Windows) when the resolved path is not found.
// Legacy resolution matches how many RN libraries were authored pre-exports.
config.resolver = {
  ...config.resolver,
  unstable_enablePackageExports: false,
};

module.exports = config;

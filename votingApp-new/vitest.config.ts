import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "vitest-mock-static-assets",
      resolveId(source) {
        if (/\.(png|jpe?g|gif|webp)$/i.test(source)) {
          return "\0vitest-static-asset";
        }
      },
      load(id) {
        if (id === "\0vitest-static-asset") {
          return "export default 'test-asset';";
        }
      },
    },
  ],
  define: {
    __DEV__: JSON.stringify(true),
  },
  esbuild: {
    jsx: "automatic",
  },
  test: {
    environment: "node",
    setupFiles: ["src/__tests__/setup.ts"],
    include: ["src/__tests__/**/*.test.{ts,tsx}"],
    globals: false,
    server: {
      deps: {
        inline: [
          "@react-native-google-signin/google-signin",
          "@testing-library/react-native",
          "react-test-renderer",
        ],
      },
    },
    coverage: {
      provider: "v8",
      include: ["src/services/**", "src/hooks/useAuth.ts", "src/screens/auth/**"],
      reporter: ["text", "text-summary"],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "react-native": "react-native-web",
    },
  },
});

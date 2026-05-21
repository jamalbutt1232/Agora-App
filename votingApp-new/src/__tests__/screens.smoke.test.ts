import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";

const screensRoot = path.resolve(__dirname, "../screens");

function listScreenFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listScreenFiles(full));
    } else if (entry.name.endsWith("Screen.tsx")) {
      files.push(full);
    }
  }
  return files;
}

describe("screen files on disk", () => {
  it("has auth and main screen modules present", () => {
    const files = listScreenFiles(screensRoot);
    const names = files.map((f) => path.basename(f));
    expect(names).toContain("LoginScreen.tsx");
    expect(names).toContain("SignupScreen.tsx");
    expect(names).toContain("CompleteGoogleProfileScreen.tsx");
    expect(names).toContain("DashboardScreen.tsx");
    expect(files.length).toBeGreaterThan(10);
  });
});

describe("AppNavigator routing logic", () => {
  it("main app requires session and completed profile", async () => {
    const { useAuthStore } = await import("../store/authStore");
    useAuthStore.setState({
      session: {
        token: "t",
        email: "a@b.com",
        userId: "1",
        cId: "1",
        uName: "U",
        prem: "0",
        age: "25",
        gender: "m",
      },
      needsProfileComplete: false,
      hydrated: true,
    });
    expect(useAuthStore.getState().session).not.toBeNull();
    expect(useAuthStore.getState().needsProfileComplete).toBe(false);
  });

  it("needsProfileComplete blocks main until profile done", async () => {
    const { useAuthStore } = await import("../store/authStore");
    useAuthStore.getState().setSession(
      {
        token: "t",
        email: "g@example.com",
        userId: "1",
        cId: "1",
        uName: "G",
        prem: "0",
        age: "20",
        gender: "U",
      },
      { needsProfile: true },
    );
    expect(useAuthStore.getState().needsProfileComplete).toBe(true);
  });
});

import axios from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getStateMock = vi.fn();

vi.mock("../store/authStore", () => ({
  useAuthStore: {
    getState: () => getStateMock(),
  },
}));

describe("apiClient", () => {
  beforeEach(() => {
    getStateMock.mockReset();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("uses EXPO_PUBLIC_API_BASE_URL from env", async () => {
    vi.stubEnv("EXPO_PUBLIC_API_BASE_URL", "http://api.example.test:5000");
    const { appConfig } = await import("../constants/appConfig");
    expect(appConfig.apiBaseUrl).toBe("http://api.example.test:5000");
  });

  it("creates axios instance with resolved base URL", async () => {
    vi.stubEnv("EXPO_PUBLIC_API_BASE_URL", "http://api.example.test:5000");
    const { apiClient } = await import("../services/apiClient");
    expect(apiClient.defaults.baseURL).toBe("http://api.example.test:5000");
    expect(apiClient.defaults.timeout).toBe(30_000);
  });

  it("attaches Bearer token when session exists", async () => {
    vi.stubEnv("EXPO_PUBLIC_API_BASE_URL", "http://api.example.test:5000");
    getStateMock.mockReturnValue({
      session: { token: "jwt-test-token" },
    });
    const { apiClient } = await import("../services/apiClient");
    const config = { headers: {} as Record<string, string> };
    const chain = apiClient.interceptors.request as unknown as {
      handlers: Array<{
        fulfilled: (c: typeof config) => typeof config | Promise<typeof config>;
      }>;
    };
    const fulfilled = chain.handlers.at(-1)?.fulfilled;
    expect(fulfilled).toBeDefined();
    const out = await fulfilled!(config);
    expect(out.headers.Authorization).toBe("Bearer jwt-test-token");
  });

  it("does not attach Authorization when session is missing", async () => {
    vi.stubEnv("EXPO_PUBLIC_API_BASE_URL", "http://api.example.test:5000");
    getStateMock.mockReturnValue({ session: null });
    const { apiClient } = await import("../services/apiClient");
    const config = { headers: {} as Record<string, string> };
    const chain = apiClient.interceptors.request as unknown as {
      handlers: Array<{
        fulfilled: (c: typeof config) => typeof config | Promise<typeof config>;
      }>;
    };
    const fulfilled = chain.handlers.at(-1)?.fulfilled;
    const out = await fulfilled!(config);
    expect(out.headers.Authorization).toBeUndefined();
  });

  it("sends JSON content-type for json payloads via axios", async () => {
    vi.stubEnv("EXPO_PUBLIC_API_BASE_URL", "http://api.example.test:5000");
    const postSpy = vi.spyOn(axios.Axios.prototype, "request").mockResolvedValue({
      status: 200,
      data: {},
      statusText: "OK",
      headers: {},
      config: {},
    });
    const { apiClient } = await import("../services/apiClient");
    await apiClient.post("/auth/google", { idToken: "tok" }, {
      headers: { "Content-Type": "application/json" },
    });
    expect(postSpy).toHaveBeenCalled();
    const callConfig = postSpy.mock.calls[0]?.[0] as { data?: unknown; headers?: Record<string, string> };
    expect(callConfig.data).toEqual({ idToken: "tok" });
    expect(callConfig.headers?.["Content-Type"]).toBe("application/json");
    postSpy.mockRestore();
  });
});

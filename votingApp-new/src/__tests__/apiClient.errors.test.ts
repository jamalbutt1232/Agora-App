import axios from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getStateMock = vi.fn();

vi.mock("../store/authStore", () => ({
  useAuthStore: {
    getState: () => getStateMock(),
  },
}));

describe("apiClient error handling", () => {
  beforeEach(() => {
    getStateMock.mockReturnValue({ session: null });
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("maps network failures to backend unreachable message", async () => {
    vi.stubEnv("EXPO_PUBLIC_API_BASE_URL", "http://api.example.test:5000");
    const { apiClient } = await import("../services/apiClient");
    const { BACKEND_UNREACHABLE_MESSAGE } = await import("../services/apiErrors");
    const chain = apiClient.interceptors.response as unknown as {
      handlers: Array<{ rejected: (e: unknown) => Promise<unknown> }>;
    };
    const rejected = chain.handlers.at(-1)?.rejected;
    expect(rejected).toBeDefined();

    const err = new axios.AxiosError("Network Error", "ERR_NETWORK");
    await expect(rejected!(err)).rejects.toMatchObject({
      message: BACKEND_UNREACHABLE_MESSAGE,
      status: 0,
    });
  });

  it("maps HTTP 500 without leaking raw exception text", async () => {
    vi.stubEnv("EXPO_PUBLIC_API_BASE_URL", "http://api.example.test:5000");
    const { apiClient } = await import("../services/apiClient");
    const chain = apiClient.interceptors.response as unknown as {
      handlers: Array<{ rejected: (e: unknown) => Promise<unknown> }>;
    };
    const rejected = chain.handlers.at(-1)?.rejected;

    const err = new axios.AxiosError(
      "Request failed",
      "ERR_BAD_RESPONSE",
      undefined,
      {},
      {
        status: 500,
        statusText: "Internal Server Error",
        headers: {},
        config: { headers: {} },
        data: { error: "Traceback (most recent call last)" },
      },
    );

    await expect(rejected!(err)).rejects.toMatchObject({
      message: "Something went wrong. Please try again later.",
      status: 500,
    });
  });
});

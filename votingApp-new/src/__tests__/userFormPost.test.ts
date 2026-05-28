import { beforeEach, describe, expect, it, vi } from "vitest";

const { postMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
}));

vi.mock("../services/apiClient", () => ({
  apiClient: {
    post: postMock,
  },
}));

import { postUserForm } from "../services/userFormPost";

describe("postUserForm", () => {
  beforeEach(() => {
    postMock.mockReset();
  });

  it("sends form-urlencoded body", async () => {
    postMock.mockResolvedValue({
      status: 200,
      data: { ok: true },
    });
    await postUserForm("/user/getDBstats", { userID: "1" });
    expect(postMock).toHaveBeenCalledOnce();
    const [path, body, config] = postMock.mock.calls[0];
    expect(path).toBe("/user/getDBstats");
    expect(String(body)).toContain("userID=1");
    expect(config.headers["Content-Type"]).toBe(
      "application/x-www-form-urlencoded",
    );
  });

  it("throws on HTTP error with error field", async () => {
    postMock.mockResolvedValue({
      status: 401,
      data: { error: "email not found" },
    });
    await expect(
      postUserForm("/auth/login", { email: "a@b.com", pass: "x" }),
    ).rejects.toThrow("email not found");
  });

  it("throws on 200 with error in body", async () => {
    postMock.mockResolvedValue({
      status: 200,
      data: { error: "user not verified" },
    });
    await expect(postUserForm("/auth/login", {})).rejects.toThrow(
      "user not verified",
    );
  });
});

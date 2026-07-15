import { beforeEach, describe, expect, it, vi } from "vitest";

const { postMock } = vi.hoisted(() => ({
  postMock: vi.fn(),
}));

vi.mock("../services/apiClient", () => ({
  apiClient: {
    post: postMock,
  },
}));

import {
  citizenLogin,
  citizenSignup,
  citizenVerifyEmail,
  citizenGoogleAuth,
  citizenRequestPasswordReset,
  citizenResetPassword,
  citizenCompleteGoogleProfile,
} from "../services/authService";

describe("authService", () => {
  beforeEach(() => {
    postMock.mockReset();
  });

  it("citizenLogin maps session fields", async () => {
    postMock.mockResolvedValue({
      status: 200,
      data: {
        token: "tok",
        uName: "Mario",
        gender: "m",
        cityID: 3,
        age: 25,
        premiumUser: 0,
        userID: 42,
      },
    });
    const session = await citizenLogin("mario@example.com", "secret");
    expect(session.token).toBe("tok");
    expect(session.userId).toBe("42");
    expect(session.cId).toBe("3");
    expect(session.email).toBe("mario@example.com");
  });

  it("citizenLogin throws safe message on auth failure", async () => {
    postMock.mockResolvedValue({
      status: 401,
      data: { error: "invalid credentials" },
    });
    await expect(citizenLogin("a@b.com", "bad")).rejects.toThrow(
      "Unable to sign in with the provided credentials.",
    );
  });

  it("citizenVerifyEmail requires rows affected", async () => {
    postMock.mockResolvedValue({
      status: 200,
      data: { "rows affected": 0 },
    });
    await expect(
      citizenVerifyEmail("a@b.com", "123456"),
    ).rejects.toThrow("invalid_verification_code");
  });

  it("citizenGoogleAuth sends only idToken JSON body", async () => {
    postMock.mockResolvedValue({
      status: 200,
      data: {
        token: "t",
        email: "g@example.com",
        uName: "G",
        gender: "U",
        cityID: 1,
        age: 20,
        premiumUser: 0,
        userID: 1,
        needsProfile: true,
      },
    });
    await citizenGoogleAuth("fake-id-token");
    const [, body, config] = postMock.mock.calls[0]!;
    expect(body).toEqual({ idToken: "fake-id-token" });
    expect(config.headers["Content-Type"]).toBe("application/json");
  });

  it("citizenGoogleAuth parses needsProfile", async () => {
    postMock.mockResolvedValue({
      status: 200,
      data: {
        token: "t",
        email: "g@example.com",
        uName: "G",
        gender: "U",
        cityID: 1,
        age: 20,
        premiumUser: 0,
        userID: 1,
        needsProfile: true,
      },
    });
    const result = await citizenGoogleAuth("fake-id-token");
    expect(result.needsProfile).toBe(true);
    expect(result.session.email).toBe("g@example.com");
  });

  it("citizenSignup sends correct form payload", async () => {
    postMock.mockResolvedValue({ status: 200, data: { "rows affected": 1 } });
    await citizenSignup({
      uName: "Mario Rossi",
      dob: "2000-01-15",
      age: "25",
      cID: "10",
      provinceID: "1",
      gender: "m",
      email: "Mario@Gmail.com",
      password: "Secret123!",
      privacyAccepted: true,
      dataProcessingConsent: true,
      termsAccepted: true,
      notificationsConsent: false,
    });
    const [, body] = postMock.mock.calls[0]!;
    const params = new URLSearchParams(String(body));
    expect(params.get("uName")).toBe("Mario Rossi");
    expect(params.get("email")).toBe("mario@gmail.com");
    expect(params.get("pass")).toBe("Secret123!");
    expect(params.get("cID")).toBe("10");
    expect(params.get("provinceID")).toBe("1");
    expect(params.get("age")).toBe("25");
    expect(params.get("dob")).toBe("2000-01-15");
    expect(params.get("gender")).toBe("m");
    expect(params.get("privacyAccepted")).toBe("1");
    expect(params.get("dataProcessingConsent")).toBe("1");
  });

  it("citizenSignup throws CitizenSignupEmailSendError when email delivery fails", async () => {
    const { CitizenSignupEmailSendError } = await import("../services/authService");
    postMock.mockResolvedValue({
      status: 503,
      data: {
        error: "Could not send verification email. Please try again later.",
        code: "email_send_failed",
        canResend: true,
      },
    });
    await expect(
      citizenSignup({
        uName: "Mario Rossi",
        dob: "2000-01-15",
        age: "25",
        cID: "10",
        provinceID: "1",
        email: "mario@example.com",
        password: "Secret123!",
        privacyAccepted: true,
        dataProcessingConsent: true,
        termsAccepted: true,
      }),
    ).rejects.toBeInstanceOf(CitizenSignupEmailSendError);
  });

  it("citizenResendVerification posts email", async () => {
    const { citizenResendVerification } = await import("../services/authService");
    postMock.mockResolvedValue({ status: 200, data: { ok: true } });
    await citizenResendVerification("mario@example.com");
    const [path, body] = postMock.mock.calls[0]!;
    expect(path).toContain("resendVerification");
    expect(String(body)).toContain("email=mario%40example.com");
  });

  it("citizenRequestPasswordReset sends email", async () => {
    postMock.mockResolvedValue({
      status: 200,
      data: { message: "A reset code has been sent to your email." },
    });
    await citizenRequestPasswordReset("user@example.com");
    const [path, body] = postMock.mock.calls[0]!;
    expect(path).toContain("requestReset");
    expect(String(body)).toContain("email=user%40example.com");
  });

  it("citizenRequestPasswordReset maps unknown email to safe message", async () => {
    postMock.mockResolvedValue({
      status: 404,
      data: { error: "No account exists with this email." },
    });
    await expect(citizenRequestPasswordReset("missing@example.com")).rejects.toThrow(
      "No account exists with this email.",
    );
  });

  it("citizenResetPassword sends email vCode password", async () => {
    postMock.mockResolvedValue({ status: 200, data: {} });
    await citizenResetPassword({
      email: "user@example.com",
      vCode: "123456",
      password: "NewPass123!",
    });
    const [, body] = postMock.mock.calls[0]!;
    const params = new URLSearchParams(String(body));
    expect(params.get("email")).toBe("user@example.com");
    expect(params.get("vCode")).toBe("123456");
    expect(params.get("password")).toBe("NewPass123!");
  });

  it("citizenResetPassword throws on error in 200 body", async () => {
    postMock.mockResolvedValue({
      status: 200,
      data: { error: "invalid code" },
    });
    await expect(
      citizenResetPassword({
        email: "user@example.com",
        vCode: "000000",
        password: "NewPass123!",
      }),
    ).rejects.toThrow("invalid code");
  });

  it("citizenCompleteGoogleProfile sends profile JSON", async () => {
    postMock.mockResolvedValue({
      status: 200,
      data: {
        token: "t2",
        email: "g@example.com",
        uName: "G",
        gender: "m",
        cityID: 2,
        age: 30,
        premiumUser: 0,
        userID: 2,
        needsProfile: false,
      },
    });
    await citizenCompleteGoogleProfile({
      age: "30",
      gender: "m",
      provinceID: "1",
      cityID: "2",
      privacyAccepted: true,
      dataProcessingConsent: true,
      termsAccepted: true,
      notificationsConsent: false,
    });
    const [, body, config] = postMock.mock.calls[0]!;
    expect(body).toEqual({
      age: "30",
      gender: "m",
      provinceID: "1",
      cityID: "2",
      privacyAccepted: "1",
      dataProcessingConsent: "1",
      termsAccepted: "1",
      notificationsConsent: "0",
    });
    expect(config.headers["Content-Type"]).toBe("application/json");
  });

  it("citizenLogin throws safe message on malformed response", async () => {
    postMock.mockResolvedValue({ status: 200, data: { not: "session" } });
    await expect(citizenLogin("a@b.com", "pass")).rejects.toThrow(
      "incompleta",
    );
  });
});

import { describe, expect, it } from "vitest";
import { apiRoutes } from "../constants/apiRoutes";

describe("apiRoutes", () => {
  it("auth paths match Flask backend", () => {
    expect(apiRoutes.auth.login).toBe("/auth/login");
    expect(apiRoutes.auth.signup).toBe("/auth/signup");
    expect(apiRoutes.auth.verify).toBe("/auth/verify");
    expect(apiRoutes.auth.resendVerification).toBe("/auth/resendVerification");
    expect(apiRoutes.auth.google).toBe("/auth/google");
    expect(apiRoutes.auth.provinces).toBe("/auth/provinces");
  });

  it("user paths are under /user", () => {
    expect(apiRoutes.user.getDbStats).toMatch(/^\/user\//);
    expect(apiRoutes.user.getPublicFigures).toBe("/user/getPublicFigures");
  });

  it("politician paths match Milestone 4 backend", () => {
    expect(apiRoutes.politician.signup).toBe("/politician/signup");
    expect(apiRoutes.politician.status).toBe("/politician/status");
  });
});

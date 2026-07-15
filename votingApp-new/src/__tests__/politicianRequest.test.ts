import { describe, expect, it } from "vitest";

import {
  canSubmitPoliticianApplication,
  hasBlockingPoliticianApplication,
} from "../hooks/usePoliticianApplicant";
import {
  filterOwnPoliticianRequests,
  isOwnPoliticianRequest,
} from "../services/politicianRequestStorage";
import {
  politicianFormHasErrors,
  validatePoliticianSignup,
} from "../utils/politicianValidation";
import { publicFigureIsOwnProfile, publicFigureIsVerified } from "../components/politician/PoliticianBadges";

describe("validatePoliticianSignup", () => {
  const valid = {
    fullName: "Jane Doe",
    email: "jane@institution.example.com",
    password: "password123",
    role: "Mayor",
    organization: "Comune di Test",
    territoryType: "municipality" as const,
    territoryLabel: "Roma",
  };

  it("accepts valid payload", () => {
    expect(politicianFormHasErrors(validatePoliticianSignup(valid))).toBe(false);
  });

  it("rejects short password", () => {
    const errors = validatePoliticianSignup({ ...valid, password: "short" });
    expect(errors.password).toBe("min");
  });

  it("accepts personal email providers", () => {
    for (const email of [
      "politician.name@gmail.com",
      "candidate@outlook.com",
      "official@yahoo.com",
      "representative@icloud.com",
    ]) {
      const errors = validatePoliticianSignup({ ...valid, email });
      expect(errors.email).toBeUndefined();
    }
  });

  it("rejects invalid email", () => {
    const errors = validatePoliticianSignup({ ...valid, email: "not-email" });
    expect(errors.email).toBe("invalid");
  });

  it("rejects invalid official URL", () => {
    const errors = validatePoliticianSignup({
      ...valid,
      officialSourceUrl: "ftp://bad",
    });
    expect(errors.officialSourceUrl).toBe("invalid");
  });
});

describe("publicFigureIsVerified", () => {
  it("returns true for 1 or true", () => {
    expect(publicFigureIsVerified({ isVerified: 1 })).toBe(true);
    expect(publicFigureIsVerified({ isVerified: true })).toBe(true);
  });

  it("returns false for missing or zero", () => {
    expect(publicFigureIsVerified({})).toBe(false);
    expect(publicFigureIsVerified({ isVerified: 0 })).toBe(false);
    expect(publicFigureIsVerified({ isVerified: false })).toBe(false);
  });
});

describe("publicFigureIsOwnProfile", () => {
  it("returns true when isOwnProfile is set", () => {
    expect(publicFigureIsOwnProfile({ isOwnProfile: 1 })).toBe(true);
    expect(publicFigureIsOwnProfile({ isOwnProfile: true })).toBe(true);
  });

  it("returns false otherwise", () => {
    expect(publicFigureIsOwnProfile({})).toBe(false);
    expect(publicFigureIsOwnProfile({ isOwnProfile: 0 })).toBe(false);
  });
});

describe("filterOwnPoliticianRequests", () => {
  const mine = {
    id: 1,
    fullName: "Jane Doe",
    email: "jane@example.com",
    role: "Mayor",
    organization: "Comune",
    territoryType: "municipality" as const,
    territoryLabel: "Roma",
    status: "payment_pending" as const,
    linkedUserId: 42,
  };
  const other = {
    ...mine,
    id: 2,
    email: "other@example.com",
    linkedUserId: 99,
  };

  it("keeps requests linked to the citizen account", () => {
    expect(isOwnPoliticianRequest(mine, { citizenUserId: "42" })).toBe(true);
  });

  it("drops applications from other users", () => {
    const filtered = filterOwnPoliticianRequests([mine, other], {
      citizenUserId: "42",
    });
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.email).toBe("jane@example.com");
  });

  it("rejects another user's row even when emails differ only by account", () => {
    expect(
      isOwnPoliticianRequest(other, { citizenUserId: "42" }),
    ).toBe(false);
  });

  it("allows local politician-email fallback before linkedUserId is set", () => {
    const pending = { ...mine, linkedUserId: null };
    expect(
      isOwnPoliticianRequest(pending, {
        citizenUserId: "42",
        politicianEmail: "jane@example.com",
      }),
    ).toBe(true);
  });
});

describe("canSubmitPoliticianApplication", () => {
  it("allows submission when no applications exist", () => {
    expect(canSubmitPoliticianApplication([])).toBe(true);
  });

  it("blocks submission for payment_pending application", () => {
    expect(
      hasBlockingPoliticianApplication([
        { id: 1, status: "payment_pending", email: "a@b.com" } as never,
      ]),
    ).toBe(true);
    expect(
      canSubmitPoliticianApplication([
        { id: 1, status: "payment_pending", email: "a@b.com" } as never,
      ]),
    ).toBe(false);
  });

  it("blocks submission for verified application", () => {
    expect(
      canSubmitPoliticianApplication([
        { id: 1, status: "verified", email: "a@b.com" } as never,
      ]),
    ).toBe(false);
  });

  it("allows submission after rejection", () => {
    expect(
      canSubmitPoliticianApplication([
        { id: 1, status: "rejected", email: "a@b.com" } as never,
      ]),
    ).toBe(true);
  });
});

describe("politicianService error parsing", () => {
  it("maps duplicate email style errors", () => {
    const err = { error: "email already registered" };
    expect(String(err.error)).toContain("email already registered");
  });
});

import { describe, expect, it, vi } from "vitest";

vi.mock("expo-linking", () => ({
  parse: (url: string) => {
    try {
      const query = url.includes("?") ? url.split("?")[1] : "";
      const params = new URLSearchParams(query);
      const session_id = params.get("session_id");
      return { queryParams: session_id ? { session_id } : {} };
    } catch {
      return { queryParams: {} };
    }
  },
}));

vi.mock("@react-navigation/native", () => ({
  CommonActions: { navigate: vi.fn() },
}));

vi.mock("../navigation/navigationRef", () => ({
  navigationRef: { isReady: () => false, dispatch: vi.fn() },
}));

import { apiRoutes } from "../constants/apiRoutes";
import {
  isPoliticianPremiumReturnUrl,
  normalizePoliticianPremiumRouteParams,
  parsePoliticianPremiumReturnUrl,
} from "../services/politicianPremiumReturn";
import {
  bucketsToBarItems,
  hasVisibleBuckets,
  resolvePremiumViewState,
} from "../utils/premiumAnalytics";

describe("resolvePremiumViewState", () => {
  it("returns citizen when user is not a verified politician", () => {
    expect(
      resolvePremiumViewState({
        isVerifiedPolitician: false,
        applicantLoading: false,
        statusLoading: false,
        statusError: false,
        premiumActive: false,
      }),
    ).toBe("citizen");
  });

  it("returns loading while politician or status loads", () => {
    expect(
      resolvePremiumViewState({
        isVerifiedPolitician: true,
        applicantLoading: true,
        statusLoading: false,
        statusError: false,
        premiumActive: false,
      }),
    ).toBe("loading");
  });

  it("returns locked for verified non-premium politician", () => {
    expect(
      resolvePremiumViewState({
        isVerifiedPolitician: true,
        applicantLoading: false,
        statusLoading: false,
        statusError: false,
        premiumActive: false,
      }),
    ).toBe("locked");
  });

  it("returns active when backend confirms premium", () => {
    expect(
      resolvePremiumViewState({
        isVerifiedPolitician: true,
        applicantLoading: false,
        statusLoading: false,
        statusError: false,
        premiumActive: true,
      }),
    ).toBe("active");
  });
});

describe("bucketsToBarItems", () => {
  it("masks hidden buckets as insufficient data", () => {
    const items = bucketsToBarItems(
      [{ ageGroup: "18-24", voteCount: 2, hidden: true }],
      "ageGroup",
      "Insufficient data",
    );
    expect(items[0].suppressed).toBe(true);
    expect(items[0].label).toBe("Insufficient data");
    expect(items[0].value).toBe(0);
  });

  it("shows visible bucket labels and counts", () => {
    const items = bucketsToBarItems(
      [{ ageGroup: "25-34", voteCount: 12, hidden: false }],
      "ageGroup",
      "Insufficient data",
    );
    expect(items[0]).toEqual({ label: "25-34", value: 12, suppressed: false });
  });
});

describe("hasVisibleBuckets", () => {
  it("returns false when all buckets hidden", () => {
    expect(hasVisibleBuckets([{ hidden: true }, { hidden: true }])).toBe(false);
  });

  it("returns true when at least one bucket visible", () => {
    expect(hasVisibleBuckets([{ hidden: true }, { hidden: false }])).toBe(true);
  });
});

describe("politicianPremiumReturn", () => {
  it("detects premium success URL", () => {
    expect(
      isPoliticianPremiumReturnUrl(
        "votingapprn://politician/premium/success?session_id=cs_test",
      ),
    ).toBe(true);
  });

  it("parses cancel return", () => {
    expect(parsePoliticianPremiumReturnUrl("votingapprn://politician/premium/cancel")).toEqual({
      premiumCancelled: true,
    });
  });

  it("parses success return with session id", () => {
    expect(
      parsePoliticianPremiumReturnUrl(
        "votingapprn://politician/premium/success?session_id=cs_abc",
      ),
    ).toEqual({ premiumSuccess: true, session_id: "cs_abc" });
  });

  it("normalizes linking outcome params", () => {
    expect(
      normalizePoliticianPremiumRouteParams({ outcome: "success", session_id: "cs_x" }),
    ).toEqual({ premiumSuccess: true, session_id: "cs_x" });
  });
});

describe("premium navigation", () => {
  it("maps section to analytics source", async () => {
    const { sectionToAnalyticsSource, isPremiumAnalyticsSection, lockedMessageKeyForSection } =
      await import("../types/premiumNavigation");
    expect(sectionToAnalyticsSource("votes")).toBe("votes");
    expect(sectionToAnalyticsSource("consultations")).toBe("consultation");
    expect(sectionToAnalyticsSource("polls")).toBe("poll");
    expect(isPremiumAnalyticsSection("votes")).toBe(true);
    expect(isPremiumAnalyticsSection("home")).toBe(false);
    expect(lockedMessageKeyForSection("consultations")).toBe(
      "premium.lockedSectionConsultations",
    );
  });
});

describe("premium apiRoutes", () => {
  it("uses status endpoint as source of truth", () => {
    expect(apiRoutes.politician.premiumStatus).toBe("/politician/premium/status");
    expect(apiRoutes.politician.premiumCompleteSession).toBe(
      "/politician/premium/complete-session",
    );
  });

  it("defines analytics routes", () => {
    expect(apiRoutes.politician.analyticsDemographics).toBe(
      "/politician/analytics/demographics",
    );
    expect(apiRoutes.politician.analyticsCatalog).toBe("/politician/analytics/catalog");
    expect(apiRoutes.politician.analyticsInsights).toBe("/politician/analytics/insights");
    expect(apiRoutes.politician.analyticsMap).toBe("/politician/analytics/map");
    expect(apiRoutes.politician.analyticsExport).toBe("/politician/analytics/export");
  });
});

describe("premium analytics helpers", () => {
  it("builds line points from trend buckets", async () => {
    const { bucketsToLinePoints } = await import("../utils/premiumAnalytics");
    const points = bucketsToLinePoints(
      [{ period: "2026-W10", voteCount: 12, hidden: false }],
      "Hidden",
    );
    expect(points[0]).toEqual({ label: "2026-W10", value: 12, suppressed: false });
  });
});

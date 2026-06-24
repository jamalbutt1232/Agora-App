import { describe, expect, it, vi } from "vitest";

vi.mock("expo-constants", () => ({
  default: { appOwnership: "expo" },
}));

vi.mock("expo-linking", () => ({
  createURL: (path: string) => `exp://127.0.0.1:8081/--/${path}`,
}));

vi.mock("expo-web-browser", () => ({
  openAuthSessionAsync: vi.fn(),
}));

vi.mock("../services/politicianPaymentReturn", () => ({
  devLogPoliticianPaymentReturn: vi.fn(),
  navigateToPoliticianRequestWithPaymentReturn: vi.fn(),
  routePoliticianPaymentReturnUrl: vi.fn(() => false),
  setPendingPaymentApplicationId: vi.fn(),
}));

import {
  buildPoliticianPaymentRedirectUrls,
  buildPoliticianPaymentReturnPrefix,
  isExpoGo,
} from "../utils/politicianPaymentCheckout";
import { isPoliticianApplicationPaymentComplete } from "../utils/politicianApplication";

describe("isExpoGo", () => {
  it("returns true when appOwnership is expo", () => {
    expect(isExpoGo()).toBe(true);
  });
});

describe("buildPoliticianPaymentRedirectUrls", () => {
  it("uses exp:// URLs in Expo Go", () => {
    const urls = buildPoliticianPaymentRedirectUrls();
    expect(urls.successUrl).toContain("exp://");
    expect(urls.successUrl).toContain("politician/payment/success");
    expect(urls.successUrl).toContain("{CHECKOUT_SESSION_ID}");
    expect(urls.cancelUrl).toContain("politician/payment/cancel");
  });
});

describe("buildPoliticianPaymentReturnPrefix", () => {
  it("targets politician payment path in Expo Go", () => {
    expect(buildPoliticianPaymentReturnPrefix()).toContain("politician/payment");
  });
});

describe("isPoliticianApplicationPaymentComplete", () => {
  it("returns false for payment_pending without paid flag", () => {
    expect(isPoliticianApplicationPaymentComplete("payment_pending", null)).toBe(false);
    expect(
      isPoliticianApplicationPaymentComplete("payment_pending", {
        paymentStatus: "unpaid",
      } as never),
    ).toBe(false);
  });

  it("returns true when payment status is paid", () => {
    expect(
      isPoliticianApplicationPaymentComplete("payment_pending", {
        paymentStatus: "paid",
      } as never),
    ).toBe(true);
  });

  it("returns true for pending_verification status", () => {
    expect(isPoliticianApplicationPaymentComplete("pending_verification")).toBe(true);
  });
});

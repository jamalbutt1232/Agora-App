import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../constants/appConfig", () => ({
  appConfig: { apiBaseUrl: "http://153.92.210.215" },
}));

import {
  initialsFromDisplayName,
  publicFigureObjectKeyFromPictureUrl,
  publicFigurePictureUri,
} from "../utils/imageUri";

describe("publicFigurePictureUri", () => {
  beforeEach(() => {
    delete process.env.EXPO_PUBLIC_R2_PUBLIC_URL;
    delete process.env.EXPO_PUBLIC_S3_PUBLIC_BASE_URL;
  });

  it("returns null for empty or placeholder values", () => {
    expect(publicFigurePictureUri(null)).toBeNull();
    expect(publicFigurePictureUri("")).toBeNull();
    expect(publicFigurePictureUri(" ")).toBeNull();
    expect(publicFigurePictureUri("null")).toBeNull();
  });

  it("rewrites bare PF object keys through the API media proxy", () => {
    expect(publicFigurePictureUri("PF-42.png")).toBe(
      "http://153.92.210.215/media/object/PF-42.png",
    );
  });

  it("rewrites R2/S3 PF URLs to the API media proxy", () => {
    const r2 =
      "https://abc.r2.cloudflarestorage.com/bucket/PF-7.png?X-Amz-Signature=xyz";
    expect(publicFigurePictureUri(r2)).toBe(
      "http://153.92.210.215/media/object/PF-7.png",
    );
  });

  it("keeps already-proxied API URLs", () => {
    const url = "http://153.92.210.215/media/object/PF-3.jpg";
    expect(publicFigurePictureUri(url)).toBe(url);
  });

  it("passes through external HTTPS avatar URLs", () => {
    const url =
      "https://api.dicebear.com/7.x/notionists/png?seed=demo-alessandro-rossi";
    expect(publicFigurePictureUri(url)).toBe(url);
  });

  it("extracts PF object keys from stored URLs", () => {
    expect(
      publicFigureObjectKeyFromPictureUrl(
        "https://cdn.example.com/PF-99.webp",
      ),
    ).toBe("PF-99.webp");
    expect(publicFigureObjectKeyFromPictureUrl("PF-12.jpeg")).toBe("PF-12.jpeg");
  });

  it("rewrites politicians/ object keys through the API media proxy", () => {
    expect(
      publicFigurePictureUri(
        "http://153.92.210.215/media/object/politicians/abc-123.jpg",
      ),
    ).toBe("http://153.92.210.215/media/object/politicians/abc-123.jpg");
    expect(
      publicFigurePictureUri(
        "https://bucket.example.com/politicians/abc-123.jpg",
      ),
    ).toBe("http://153.92.210.215/media/object/politicians/abc-123.jpg");
  });
});

describe("initialsFromDisplayName", () => {
  it("uses first and last initials for multi-word names", () => {
    expect(initialsFromDisplayName("Mario Rossi")).toBe("MR");
  });

  it("uses a single initial for one-word names", () => {
    expect(initialsFromDisplayName("Azeem")).toBe("A");
  });

  it("returns ? for blank names", () => {
    expect(initialsFromDisplayName("   ")).toBe("?");
  });
});

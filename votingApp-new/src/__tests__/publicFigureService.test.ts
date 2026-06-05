import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../constants/appConfig", () => ({
  appConfig: { apiBaseUrl: "http://153.92.210.215" },
}));

vi.mock("../store/authStore", () => ({
  useAuthStore: {
    getState: () => ({ session: { userId: "1" } }),
  },
}));

const postUserForm = vi.fn();

vi.mock("../services/userFormPost", () => ({
  postUserForm: (...args: unknown[]) => postUserForm(...args),
}));

import { fetchPublicFigures } from "../services/publicFigureService";

describe("fetchPublicFigures picture mapping", () => {
  beforeEach(() => {
    postUserForm.mockReset();
  });

  it("normalizes picture from API rows and rewrites PF keys to media proxy URLs", async () => {
    postUserForm.mockResolvedValue([
      {
        figureID: 1,
        PFname: "Mario Rossi",
        picture: "PF-1.png",
        designation: "Mayor",
      },
      {
        figureID: 2,
        PFname: "Azeem",
        picture: "",
        designation: "Senator",
      },
      {
        figureID: 3,
        PFname: "Lucia Bianchi",
        Picture: "https://cdn.example.com/PF-3.png",
        designation: "MP",
      },
    ]);

    const rows = await fetchPublicFigures();

    expect(rows[0]?.picture).toBe(
      "http://153.92.210.215/media/object/PF-1.png",
    );
    expect(rows[1]?.picture).toBeNull();
    expect(rows[2]?.picture).toBe(
      "http://153.92.210.215/media/object/PF-3.png",
    );
  });
});

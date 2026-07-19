import { describe, expect, it } from "vitest";

import { localizeBallotText } from "../utils/ballotContentLocalize";
import { resolveFigureGender } from "../utils/figureGender";
import { surveyDisplayTitle } from "../utils/surveyDisplay";
import { avatarToneForGender } from "../components/common/AvatarImage";

describe("localizeBallotText", () => {
  it("translates English survey questions to Italian", () => {
    expect(
      localizeBallotText(
        "How would you rate street lighting in your area?",
        "it",
      ),
    ).toBe("Come valuti l'illuminazione stradale nella tua zona?");
  });

  it("translates Italian back to English when language is en", () => {
    expect(
      localizeBallotText(
        "Come valuti l'illuminazione stradale nella tua zona?",
        "en",
      ),
    ).toBe("How would you rate street lighting in your area?");
  });

  it("translates sewerage survey and seed consultations", () => {
    expect(
      localizeBallotText(
        "How would you rate the sewerage system in your area?",
        "it",
      ),
    ).toContain("fognario");
    expect(
      localizeBallotText(
        "Do you support stronger municipal waste collection and street sanitation services?",
        "it",
      ),
    ).toMatch(/raccolta rifiuti|pulizia/i);
    expect(localizeBallotText("Survey", "it")).toBe("Sondaggio");
  });
});

describe("surveyDisplayTitle", () => {
  it("uses localized question text for the active language", () => {
    const title = surveyDisplayTitle(
      (k) => k,
      {
        surveyText: "Topic: surveys.topics.lighting",
        questionText: "How would you rate street lighting in your area?",
        topicNameKey: "surveys.topics.lighting",
      },
      "it",
    );
    expect(title).toContain("illuminazione");
  });
});

describe("resolveFigureGender", () => {
  it("uses feminine role titles", () => {
    expect(
      resolveFigureGender({ name: "Rossi", designation: "Sindaca" }),
    ).toBe("f");
  });

  it("uses masculine role titles", () => {
    expect(
      resolveFigureGender({ name: "Rossi", designation: "Sindaco" }),
    ).toBe("m");
  });

  it("infers from Italian first names", () => {
    expect(resolveFigureGender({ name: "Giulia Bianchi" })).toBe("f");
    expect(resolveFigureGender({ name: "Marco Bianchi" })).toBe("m");
    expect(resolveFigureGender({ name: "Andrea Bianchi" })).toBe("m");
  });
});

describe("avatarToneForGender", () => {
  it("uses distinct backgrounds for male and female", () => {
    const male = avatarToneForGender("m");
    const female = avatarToneForGender("f");
    expect(male.backgroundColor).not.toBe(female.backgroundColor);
  });
});

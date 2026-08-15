import { describe, expect, it } from "vitest";

import en from "../i18n/translations/en";
import itCopy from "../i18n/translations/it";

describe("politician vote 7-day expiry notice copy", () => {
  it("defines English and Italian expiry notice strings", () => {
    expect(en.figureDetail.voteExpiresNotice).toBe(
      "Your vote expires after 7 days and can then be renewed.",
    );
    expect(itCopy.figureDetail.voteExpiresNotice).toBe(
      "Il tuo voto scade dopo 7 giorni e potrà essere rinnovato.",
    );
  });

  it("aligns expiringVotes intro with 7-day rule (not 23/30)", () => {
    expect(en.expiringVotes.intro).toContain("7 days");
    expect(en.expiringVotes.intro).not.toContain("23");
    expect(itCopy.expiringVotes.intro).toContain("7 giorni");
    expect(itCopy.expiringVotes.intro).not.toContain("23");
  });
});

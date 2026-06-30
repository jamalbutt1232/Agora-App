import { describe, expect, it } from "vitest";

import { normalizeSelectValue, sameSelectValue } from "../utils/selectFieldUtils";

/** Mirrors EditProfileScreen city init guard — city change must not revert after init. */
describe("edit profile city selection", () => {
  it("allows city change within same province after initialization", () => {
    const sessionCityId = "10";
    const cityOptions = [
      { cityID: "10", name: "Rome" },
      { cityID: "11", name: "Fiumicino" },
    ];
    let cityId = sessionCityId;
    let cityInitialized = false;
    const provinceUserChanged = false;

    function maybeSyncSessionCity() {
      if (cityInitialized || provinceUserChanged) return;
      if (!sessionCityId || cityOptions.length === 0) return;
      if (cityOptions.some((c) => sameSelectValue(c.cityID, sessionCityId))) {
        cityId = sessionCityId;
        cityInitialized = true;
      }
    }

    maybeSyncSessionCity();
    expect(cityId).toBe("10");
    expect(cityInitialized).toBe(true);

    cityId = normalizeSelectValue("11");
    maybeSyncSessionCity();
    expect(cityId).toBe("11");
  });
});

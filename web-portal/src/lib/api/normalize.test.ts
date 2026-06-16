import { describe, expect, it } from "vitest";

import { asArray, asNumberArray, safeFilter, toArray } from "./normalize";

describe("asArray", () => {
  it("returns arrays unchanged", () => {
    expect(asArray([1, 2])).toEqual([1, 2]);
  });

  it("unwraps common object keys", () => {
    expect(asArray({ items: [{ id: 1 }] })).toEqual([{ id: 1 }]);
    expect(asArray({ data: [2] })).toEqual([2]);
  });

  it("returns empty array for null, undefined, or objects", () => {
    expect(asArray(null)).toEqual([]);
    expect(asArray(undefined)).toEqual([]);
    expect(asArray({})).toEqual([]);
    expect(asArray("bad")).toEqual([]);
  });
});

describe("toArray", () => {
  it("returns arrays unchanged", () => {
    expect(toArray([1, 2])).toEqual([1, 2]);
  });

  it("returns empty for non-arrays", () => {
    expect(toArray(null)).toEqual([]);
    expect(toArray(undefined)).toEqual([]);
    expect(toArray({})).toEqual([]);
  });
});

describe("safeFilter", () => {
  it("never throws on non-array input", () => {
    expect(safeFilter(undefined, () => true)).toEqual([]);
    expect(safeFilter(null, () => true)).toEqual([]);
    expect(safeFilter({}, () => true)).toEqual([]);
  });

  it("filters arrays normally", () => {
    expect(safeFilter([1, 2, 3], (n) => n > 1)).toEqual([2, 3]);
  });
});

describe("asNumberArray", () => {
  it("filters non-numeric values", () => {
    expect(asNumberArray([1, "2", null, 3])).toEqual([1, 2, 3]);
  });

  it("returns empty for non-arrays", () => {
    expect(asNumberArray(undefined)).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";

import { getCollectionLimitMessage, getItemLimitMessage, isProItemType } from "./plan-limits";

describe("getItemLimitMessage", () => {
  it.each([
    [49, false],
    [50, true],
    [51, true],
  ])("with %i items on Free, limited: %s", (count, limited) => {
    expect(getItemLimitMessage(false, count) !== null).toBe(limited);
  });

  it("names the limit", () => {
    expect(getItemLimitMessage(false, 50)).toContain("limit of 50 items");
  });

  it("never limits Pro", () => {
    expect(getItemLimitMessage(true, 5000)).toBeNull();
  });
});

describe("getCollectionLimitMessage", () => {
  it.each([
    [9, false],
    [10, true],
    [11, true],
  ])("with %i collections on Free, limited: %s", (count, limited) => {
    expect(getCollectionLimitMessage(false, count) !== null).toBe(limited);
  });

  it("never limits Pro", () => {
    expect(getCollectionLimitMessage(true, 500)).toBeNull();
  });
});

describe("isProItemType", () => {
  it("is only file, not image", () => {
    expect(["file", "image", "snippet"].filter(isProItemType)).toEqual(["file"]);
  });
});

import { describe, expect, it } from "vitest";

import { getPageHref, getPageNumbers, getPageRange, parsePageParam } from "./pagination";

describe("parsePageParam", () => {
  it("reads a positive whole number", () => {
    expect(parsePageParam("3")).toBe(3);
  });

  it.each([undefined, "", "0", "-1", "1.5", "abc", "2abc", "9".repeat(30), ["2", "3"]])(
    "falls back to page 1 for %j",
    (value) => {
      expect(parsePageParam(value)).toBe(1);
    }
  );
});

describe("getPageRange", () => {
  it("returns the rows of the requested page", () => {
    expect(getPageRange(50, 2, 21)).toEqual({ page: 2, pageCount: 3, skip: 21, take: 21 });
  });

  it("doesn't add an empty page when the last one is full", () => {
    expect(getPageRange(42, 1, 21).pageCount).toBe(2);
  });

  it("uses the last page when the requested one is past the end", () => {
    expect(getPageRange(22, 99, 21)).toMatchObject({ page: 2, skip: 21 });
  });

  it("has one page when the list is empty", () => {
    expect(getPageRange(0, 5, 21)).toEqual({ page: 1, pageCount: 1, skip: 0, take: 21 });
  });
});

describe("getPageNumbers", () => {
  it.each([
    [1, 1, [1]],
    [2, 3, [1, 2, 3]],
    [1, 12, [1, 2, "ellipsis", 12]],
    [6, 12, [1, "ellipsis", 5, 6, 7, "ellipsis", 12]],
    [12, 12, [1, "ellipsis", 11, 12]],
  ])("page %i of %i", (page, pageCount, expected) => {
    expect(getPageNumbers(page, pageCount)).toEqual(expected);
  });

  it("shows the page instead of an ellipsis when the gap is one page", () => {
    expect(getPageNumbers(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});

describe("getPageHref", () => {
  it("leaves the page out of the first page's URL", () => {
    expect(getPageHref("/collections", 1)).toBe("/collections");
    expect(getPageHref("/items/snippets", 2)).toBe("/items/snippets?page=2");
  });
});

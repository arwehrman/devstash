import { describe, expect, it } from "vitest";
import {
  formatCount,
  formatLongDate,
  formatShortDate,
  formatTypeName,
  getCollectionHref,
  getItemTypeHref,
  getTypeNameFromSlug,
} from "./dashboard";

describe("date formatting", () => {
  // Late UTC evening, so a local-time conversion would show the next day in some zones.
  const date = new Date("2026-03-05T23:30:00Z");

  it("formats short dates in UTC", () => {
    expect(formatShortDate(date)).toBe("Mar 5");
  });

  it("formats long dates in UTC", () => {
    expect(formatLongDate(date)).toBe("March 5, 2026");
  });
});

describe("formatCount", () => {
  it("uses the singular only for 1", () => {
    expect(formatCount(0, "item")).toBe("0 items");
    expect(formatCount(1, "item")).toBe("1 item");
    expect(formatCount(2, "collection")).toBe("2 collections");
  });
});

describe("item type names and slugs", () => {
  it("formats a type name as a plural label", () => {
    expect(formatTypeName("snippet")).toBe("Snippets");
  });

  it("builds the plural items href", () => {
    expect(getItemTypeHref("snippet")).toBe("/items/snippets");
  });

  it("builds a collection's href", () => {
    expect(getCollectionHref("col-1")).toBe("/collections/col-1");
  });

  it("maps a plural slug back to the type name", () => {
    expect(getTypeNameFromSlug("snippets")).toBe("snippet");
  });

  it("returns null for a singular slug", () => {
    expect(getTypeNameFromSlug("snippet")).toBeNull();
  });
});

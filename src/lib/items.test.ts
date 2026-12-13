import { describe, expect, it } from "vitest";

import {
  getItemCopyText,
  isSafeHttpUrl,
  parseItemDetail,
  type ItemDetailJson,
} from "@/lib/items";

const ITEM_JSON: ItemDetailJson = {
  id: "item-1",
  title: "useAuth Hook",
  description: null,
  isFavorite: false,
  isPinned: false,
  createdAt: "2024-01-15T10:00:00.000Z",
  updatedAt: "2024-01-16T12:30:00.000Z",
  type: { id: "type-1", name: "snippet", icon: "Code", color: "#3b82f6" },
  tags: ["react"],
  contentType: "TEXT",
  content: "const x = 1;",
  url: null,
  fileUrl: null,
  fileName: null,
  fileSize: null,
  language: "typescript",
  collections: [{ id: "col-1", name: "React Patterns" }],
};

describe("parseItemDetail", () => {
  it("turns the date strings back into Dates", () => {
    const item = parseItemDetail(ITEM_JSON);

    expect(item.createdAt).toEqual(new Date("2024-01-15T10:00:00.000Z"));
    expect(item.updatedAt).toEqual(new Date("2024-01-16T12:30:00.000Z"));
  });

  it("keeps the other fields", () => {
    expect(parseItemDetail(ITEM_JSON)).toEqual({
      ...ITEM_JSON,
      createdAt: new Date(ITEM_JSON.createdAt),
      updatedAt: new Date(ITEM_JSON.updatedAt),
    });
  });
});

describe("isSafeHttpUrl", () => {
  it("allows http and https URLs", () => {
    expect(isSafeHttpUrl("https://nextjs.org/docs")).toBe(true);
    expect(isSafeHttpUrl("http://localhost:3000")).toBe(true);
  });

  it("rejects script and data URLs", () => {
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("JavaScript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
  });

  it("rejects strings that aren't absolute URLs", () => {
    expect(isSafeHttpUrl("nextjs.org")).toBe(false);
    expect(isSafeHttpUrl("")).toBe(false);
  });
});

describe("getItemCopyText", () => {
  it("copies the content of text items", () => {
    expect(getItemCopyText({ contentType: "TEXT", content: "ls -la", url: null })).toBe("ls -la");
  });

  it("copies the URL of link items", () => {
    expect(
      getItemCopyText({ contentType: "URL", content: null, url: "https://nextjs.org" })
    ).toBe("https://nextjs.org");
  });

  it("returns null for files", () => {
    expect(getItemCopyText({ contentType: "FILE", content: null, url: null })).toBeNull();
  });

  it("returns null for empty content", () => {
    expect(getItemCopyText({ contentType: "TEXT", content: "", url: null })).toBeNull();
  });
});

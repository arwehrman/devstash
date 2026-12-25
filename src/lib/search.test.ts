import { describe, expect, it } from "vitest";

import { getSearchScore, searchAll } from "./search";
import type { SearchItem } from "@/types/search";

function makeItem(id: string, title: string, contentPreview = "", typeName = "snippet"): SearchItem {
  return {
    id,
    title,
    contentPreview,
    isFavorite: false,
    isPinned: false,
    type: { id: `type-${typeName}`, name: typeName, icon: null, color: null },
  };
}

const ids = (entries: { id: string }[]) => entries.map(({ id }) => id);

describe("getSearchScore", () => {
  it("matches titles fuzzily and ignores case", () => {
    expect(getSearchScore("usdb", "useDebounce")).toBeGreaterThan(0);
    expect(getSearchScore("USEDEB", "useDebounce")).toBeGreaterThan(0);
    expect(getSearchScore("xyz", "useDebounce")).toBe(0);
  });

  it("matches text by words, not by scattered letters", () => {
    expect(getSearchScore("compose", "Start", "docker compose up")).toBeGreaterThan(0);
    expect(getSearchScore("dcu", "Start", "docker compose up")).toBe(0);
  });

  it("needs every word, across the title and text", () => {
    expect(getSearchScore("up start", "Start", "docker compose up")).toBeGreaterThan(0);
    expect(getSearchScore("up missing", "Start", "docker compose up")).toBe(0);
  });
});

describe("searchAll", () => {
  const collections = [
    { id: "col-1", name: "Docker Setup", itemCount: 2 },
    { id: "col-2", name: "React Patterns", itemCount: 1 },
  ];

  it("ranks title matches above content matches", () => {
    const items = [makeItem("a", "Start services", "docker compose up"), makeItem("b", "Docker cleanup")];
    const results = searchAll("docker", items, collections);
    expect(ids(results.items)).toEqual(["b", "a"]);
    expect(ids(results.collections)).toEqual(["col-1"]);
  });

  it("ranks content matches above fuzzy title matches and drops scattered letters", () => {
    const items = [
      makeItem("fuzzy", "Refactoring assistant"),
      makeItem("scattered", "Generate documentation"),
      makeItem("content", "useDebounce", 'import { useState } from "react"'),
    ];
    expect(ids(searchAll("react", items, []).items)).toEqual(["content", "fuzzy"]);
  });

  it("finds items by type name", () => {
    const items = [makeItem("a", "Tidy up", "", "command"), makeItem("b", "Tidy up")];
    expect(ids(searchAll("command", items, []).items)).toEqual(["a"]);
  });

  it("lists the first entries in order for a blank query", () => {
    const items = Array.from({ length: 30 }, (_, i) => makeItem(`${i}`, `Item ${i}`));
    const results = searchAll("  ", items, collections);
    expect(ids(results.items)).toEqual(ids(items.slice(0, 20)));
    expect(ids(results.collections)).toEqual(["col-1", "col-2"]);
  });

  it("caps the matches", () => {
    const items = Array.from({ length: 30 }, (_, i) => makeItem(`${i}`, `Item ${i}`));
    expect(searchAll("item", items, []).items).toHaveLength(20);
  });

  it("returns nothing when nothing matches", () => {
    expect(searchAll("zzz", [makeItem("a", "Docs")], collections)).toEqual({
      items: [],
      collections: [],
    });
  });
});

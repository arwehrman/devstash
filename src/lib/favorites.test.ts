import { describe, expect, it } from "vitest";

import { sortFavoriteCollections, sortFavoriteItems } from "./favorites";

const item = (id: string, title: string, day: number, typeName: string) => ({
  id,
  title,
  createdAt: new Date(Date.UTC(2026, 11, day)),
  type: { id: `type-${typeName}`, name: typeName, icon: null, color: null },
});

const ids = (entries: { id: string }[]) => entries.map((entry) => entry.id);

describe("sortFavoriteItems", () => {
  const items = [
    item("a", "Zod schema", 1, "snippet"),
    item("b", "api notes", 3, "note"),
    item("c", "Build", 2, "command"),
    item("d", "Auth hook", 2, "snippet"),
  ];

  it("sorts by name, ignoring case", () => {
    expect(ids(sortFavoriteItems(items, "name"))).toEqual(["b", "d", "c", "a"]);
  });

  it("sorts by date, newest first, then by name", () => {
    expect(ids(sortFavoriteItems(items, "date"))).toEqual(["b", "d", "c", "a"]);
    expect(ids(sortFavoriteItems([items[0]!, items[2]!, items[1]!], "date"))).toEqual(["b", "c", "a"]);
  });

  it("sorts by type, then by name", () => {
    expect(ids(sortFavoriteItems(items, "type"))).toEqual(["c", "b", "d", "a"]);
  });

  it("orders equal items the same way whatever order they arrive in", () => {
    const twins = [item("2", "Same", 1, "note"), item("1", "same", 1, "note")];
    for (const sort of ["name", "date", "type"] as const) {
      expect(ids(sortFavoriteItems(twins, sort))).toEqual(["1", "2"]);
      expect(ids(sortFavoriteItems(twins.toReversed(), sort))).toEqual(["1", "2"]);
    }
  });

  it("doesn't change the original list", () => {
    sortFavoriteItems(items, "name");
    expect(ids(items)).toEqual(["a", "b", "c", "d"]);
  });
});

describe("sortFavoriteCollections", () => {
  const collections = [
    { id: "a", name: "Part 10", createdAt: new Date("2026-12-01") },
    { id: "b", name: "React", createdAt: new Date("2026-12-03") },
    { id: "c", name: "Part 2", createdAt: new Date("2026-12-02") },
  ];

  it("sorts by name, with numbers in numeric order", () => {
    expect(ids(sortFavoriteCollections(collections, "name"))).toEqual(["c", "a", "b"]);
  });

  it("sorts by date, newest first", () => {
    expect(ids(sortFavoriteCollections(collections, "date"))).toEqual(["b", "c", "a"]);
  });
});

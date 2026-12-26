import { describe, expect, it } from "vitest";

import { CREATE_ITEM_SCHEMA, IS_PINNED_SCHEMA, ITEM_ID_SCHEMA, UPDATE_ITEM_SCHEMA, UPLOAD_ITEM_SCHEMA } from "./items";

const valid = { title: "useDebounce", tags: [], collectionIds: [] };

describe("UPDATE_ITEM_SCHEMA", () => {
  it("trims the title and requires it", () => {
    expect(UPDATE_ITEM_SCHEMA.parse({ ...valid, title: "  Hook  " }).title).toBe("Hook");

    const result = UPDATE_ITEM_SCHEMA.safeParse({ ...valid, title: "   " });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Title is required");
  });

  it("turns missing, null and blank optional fields into null", () => {
    const data = UPDATE_ITEM_SCHEMA.parse({
      ...valid,
      description: "  ",
      content: null,
      url: "",
    });
    expect(data).toMatchObject({ description: null, content: null, language: null, url: null });
  });

  it("trims description and language but keeps content indentation", () => {
    const data = UPDATE_ITEM_SCHEMA.parse({
      ...valid,
      description: "  Debounce a value ",
      language: " typescript ",
      content: "  const x = 1;\n",
    });
    expect(data.description).toBe("Debounce a value");
    expect(data.language).toBe("typescript");
    expect(data.content).toBe("  const x = 1;\n");
  });

  it("accepts http(s) URLs and rejects others", () => {
    expect(UPDATE_ITEM_SCHEMA.parse({ ...valid, url: " https://nextjs.org " }).url).toBe(
      "https://nextjs.org"
    );

    for (const url of ["not a url", "javascript:alert(1)", "ftp://example.com"]) {
      const result = UPDATE_ITEM_SCHEMA.safeParse({ ...valid, url });
      expect(result.success, url).toBe(false);
      expect(result.error?.issues[0]?.message).toBe("Enter a valid http(s) URL");
    }
  });

  it("trims tags, removes duplicates and rejects empty ones", () => {
    expect(UPDATE_ITEM_SCHEMA.parse({ ...valid, tags: [" react ", "react", "hooks"] }).tags).toEqual([
      "react",
      "hooks",
    ]);
    expect(UPDATE_ITEM_SCHEMA.safeParse({ ...valid, tags: ["  "] }).success).toBe(false);
  });

  it("requires tags to be an array", () => {
    expect(UPDATE_ITEM_SCHEMA.safeParse({ title: "x", collectionIds: [] }).success).toBe(false);
    expect(UPDATE_ITEM_SCHEMA.safeParse({ title: "x", tags: "react", collectionIds: [] }).success).toBe(false);
  });

  it("trims collection ids and removes duplicates", () => {
    const data = UPDATE_ITEM_SCHEMA.parse({ ...valid, collectionIds: ["col-1", " col-1 ", "col-2"] });
    expect(data.collectionIds).toEqual(["col-1", "col-2"]);
  });

  // Defaulting to an empty list would silently remove the item from its collections.
  it.each([["missing", undefined], ["a string", "col-1"], ["blank ids", [" "]], ["non-string ids", [1]]])(
    "rejects collection ids that are %s",
    (_label, collectionIds) => {
      expect(UPDATE_ITEM_SCHEMA.safeParse({ ...valid, collectionIds }).success).toBe(false);
    }
  );

  it("limits an item to 100 collections", () => {
    const ids = Array.from({ length: 101 }, (_, i) => `col-${i}`);
    expect(UPDATE_ITEM_SCHEMA.safeParse({ ...valid, collectionIds: ids.slice(1) }).success).toBe(true);
    const result = UPDATE_ITEM_SCHEMA.safeParse({ ...valid, collectionIds: ids });
    expect(result.error?.issues[0]?.message).toBe("Use 100 collections or fewer");
  });
});

describe("ITEM_ID_SCHEMA", () => {
  it("trims the id", () => {
    expect(ITEM_ID_SCHEMA.parse("  item-1 ")).toBe("item-1");
  });

  it("accepts up to 100 characters", () => {
    expect(ITEM_ID_SCHEMA.safeParse("a".repeat(100)).success).toBe(true);
    expect(ITEM_ID_SCHEMA.safeParse("a".repeat(101)).success).toBe(false);
  });
});

describe("CREATE_ITEM_SCHEMA", () => {
  it("accepts a creatable type with the shared item rules", () => {
    const data = CREATE_ITEM_SCHEMA.parse({ ...valid, typeName: "snippet", title: " Hook ", description: " " });
    expect(data).toMatchObject({ typeName: "snippet", title: "Hook", description: null });
  });

  it.each([["unknown"], [undefined]])("rejects the %s type", (typeName) => {
    const result = CREATE_ITEM_SCHEMA.safeParse({ ...valid, typeName });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Choose an item type");
  });

  it.each([["file"], ["image"]])("rejects %s items, which need an upload", (typeName) => {
    const result = CREATE_ITEM_SCHEMA.safeParse({ ...valid, typeName });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Upload a file to create this item");
  });

  it("requires a URL for links", () => {
    for (const url of [undefined, "", "   "]) {
      const result = CREATE_ITEM_SCHEMA.safeParse({ ...valid, typeName: "link", url });
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]).toMatchObject({ message: "URL is required", path: ["url"] });
    }
    expect(
      CREATE_ITEM_SCHEMA.parse({ ...valid, typeName: "link", url: "https://nextjs.org" }).url
    ).toBe("https://nextjs.org");
  });

  it("rejects non-http(s) URLs for links", () => {
    const result = CREATE_ITEM_SCHEMA.safeParse({ ...valid, typeName: "link", url: "javascript:alert(1)" });
    expect(result.error?.issues[0]?.message).toBe("Enter a valid http(s) URL");
  });

  it("doesn't require a URL for other types", () => {
    expect(CREATE_ITEM_SCHEMA.safeParse({ ...valid, typeName: "note" }).success).toBe(true);
  });
});

describe("UPLOAD_ITEM_SCHEMA", () => {
  it("accepts file and image types with the shared title, description and tag rules", () => {
    const data = UPLOAD_ITEM_SCHEMA.parse({
      typeName: "image",
      title: " Diagram ",
      description: "",
      tags: ["arch", " arch "],
      collectionIds: ["col-1", "col-1"],
    });
    expect(data).toEqual({
      typeName: "image",
      title: "Diagram",
      description: null,
      tags: ["arch"],
      collectionIds: ["col-1"],
    });
  });

  it("drops content, language and URL", () => {
    const data = UPLOAD_ITEM_SCHEMA.parse({ ...valid, typeName: "file", content: "x", url: "https://a.b" });
    expect(data).not.toHaveProperty("content");
    expect(data).not.toHaveProperty("url");
  });

  it.each([["snippet"], ["link"], [undefined]])("rejects the %s type", (typeName) => {
    const result = UPLOAD_ITEM_SCHEMA.safeParse({ ...valid, typeName });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Choose a file or image type");
  });

  it("requires a title", () => {
    expect(UPLOAD_ITEM_SCHEMA.safeParse({ ...valid, typeName: "file", title: " " }).success).toBe(false);
  });
});

describe("IS_PINNED_SCHEMA", () => {
  it("only accepts booleans", () => {
    expect(IS_PINNED_SCHEMA.parse(true)).toBe(true);
    expect(IS_PINNED_SCHEMA.parse(false)).toBe(false);
    for (const value of ["true", 1, null, undefined]) {
      expect(IS_PINNED_SCHEMA.safeParse(value).success).toBe(false);
    }
  });
});

import { describe, expect, it } from "vitest";

import { UPDATE_ITEM_SCHEMA } from "./items";

const valid = { title: "useDebounce", tags: [] };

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
    expect(UPDATE_ITEM_SCHEMA.safeParse({ title: "x" }).success).toBe(false);
    expect(UPDATE_ITEM_SCHEMA.safeParse({ title: "x", tags: "react" }).success).toBe(false);
  });
});

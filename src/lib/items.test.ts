import { describe, expect, it } from "vitest";

import {
  CREATABLE_ITEM_TYPE_NAMES,
  EMPTY_ITEM_FORM_VALUES,
  getCodeFallbackLanguage,
  getEditableItemFields,
  getImageThumbnailUrl,
  getItemContentType,
  getItemCopyText,
  getItemDownloadUrl,
  getItemFormPayload,
  hasRequiredItemFields,
  isCodeItemType,
  isSafeHttpUrl,
  parseItemDetail,
  parseTagInput,
  toItemFormValues,
  toItemSummary,
  withItemCollections,
  type ItemDetailJson,
  type ItemFormValues,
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
  downloadUrl: null,
  thumbnailUrl: null,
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

describe("toItemSummary", () => {
  it("keeps only the drawer's summary fields", () => {
    const item = {
      ...parseItemDetail(ITEM_JSON),
      copyText: "const x = 1;",
      downloadUrl: "/api/items/item-1/download",
    };

    expect(toItemSummary(item)).toEqual({
      id: "item-1",
      title: "useAuth Hook",
      description: null,
      isFavorite: false,
      isPinned: false,
      createdAt: new Date("2024-01-15T10:00:00.000Z"),
      type: { id: "type-1", name: "snippet", icon: "Code", color: "#3b82f6" },
      tags: ["react"],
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

describe("getEditableItemFields", () => {
  it("shows content and language for snippets and commands", () => {
    expect(getEditableItemFields("snippet")).toEqual({ content: true, language: true, url: false });
    expect(getEditableItemFields("command")).toEqual({ content: true, language: true, url: false });
  });

  it("shows only content for prompts and notes", () => {
    expect(getEditableItemFields("prompt")).toEqual({ content: true, language: false, url: false });
    expect(getEditableItemFields("note")).toEqual({ content: true, language: false, url: false });
  });

  it("shows only the URL for links", () => {
    expect(getEditableItemFields("link")).toEqual({ content: false, language: false, url: true });
  });

  it("shows no type-specific fields for files, images and unknown types", () => {
    const none = { content: false, language: false, url: false };
    expect(getEditableItemFields("file")).toEqual(none);
    expect(getEditableItemFields("image")).toEqual(none);
    expect(getEditableItemFields("custom")).toEqual(none);
  });
});

describe("parseTagInput", () => {
  it("splits on commas and trims each tag", () => {
    expect(parseTagInput(" react,hooks , typescript ")).toEqual(["react", "hooks", "typescript"]);
  });

  it("drops blanks and exact duplicates", () => {
    expect(parseTagInput("react, , react,,React")).toEqual(["react", "React"]);
  });

  it("returns an empty list for an empty input", () => {
    expect(parseTagInput("   ")).toEqual([]);
  });
});

describe("getItemContentType", () => {
  it("stores links as URL items", () => {
    expect(getItemContentType("link")).toBe("URL");
  });

  it("stores files and images as file items", () => {
    expect(getItemContentType("file")).toBe("FILE");
    expect(getItemContentType("image")).toBe("FILE");
  });

  it("stores the other creatable types as text", () => {
    const textTypes = CREATABLE_ITEM_TYPE_NAMES.filter(
      (name) => !["link", "file", "image"].includes(name)
    );
    expect(textTypes).toEqual(["snippet", "prompt", "command", "note"]);
    for (const name of textTypes) {
      expect(getItemContentType(name), name).toBe("TEXT");
    }
  });
});

describe("isCodeItemType", () => {
  it("is true only for snippets and commands", () => {
    expect(isCodeItemType("snippet")).toBe(true);
    expect(isCodeItemType("command")).toBe(true);
    expect(isCodeItemType("note")).toBe(false);
    expect(isCodeItemType("prompt")).toBe(false);
    expect(isCodeItemType("link")).toBe(false);
  });
});

describe("getCodeFallbackLanguage", () => {
  it("uses shell for commands and plain text otherwise", () => {
    expect(getCodeFallbackLanguage("command")).toBe("shell");
    expect(getCodeFallbackLanguage("snippet")).toBe("plaintext");
  });
});

describe("getItemDownloadUrl", () => {
  it("builds the download route and encodes the id", () => {
    expect(getItemDownloadUrl("item-1")).toBe("/api/items/item-1/download");
    expect(getItemDownloadUrl("a/b")).toBe("/api/items/a%2Fb/download");
  });
});

describe("getImageThumbnailUrl", () => {
  it("returns the inline URL for images that can be shown inline", () => {
    for (const ext of ["png", "jpg", "jpeg", "gif", "webp"]) {
      expect(
        getImageThumbnailUrl({ id: "item-1", typeName: "image", fileKey: `users/u/x.${ext}` })
      ).toBe("/api/items/item-1/download?inline=1");
    }
  });

  it("returns null for SVG, missing files and non-image types", () => {
    expect(
      getImageThumbnailUrl({ id: "item-1", typeName: "image", fileKey: "users/u/x.svg" })
    ).toBeNull();
    expect(getImageThumbnailUrl({ id: "item-1", typeName: "image", fileKey: null })).toBeNull();
    expect(
      getImageThumbnailUrl({ id: "item-1", typeName: "file", fileKey: "users/u/x.png" })
    ).toBeNull();
  });
});

const FORM_VALUES: ItemFormValues = {
  title: "useAuth Hook",
  description: "Auth hook",
  content: "const x = 1;",
  language: "typescript",
  url: "https://example.com",
  tags: "react, hooks, react",
  collectionIds: ["col-1", "col-2"],
};

describe("toItemFormValues", () => {
  it("fills the form from the item, joining tags with commas", () => {
    const item = { ...parseItemDetail(ITEM_JSON), tags: ["react", "hooks"] };

    expect(toItemFormValues(item)).toEqual({
      title: "useAuth Hook",
      description: "",
      content: "const x = 1;",
      language: "typescript",
      url: "",
      tags: "react, hooks",
      collectionIds: ["col-1"],
    });
  });
});

describe("withItemCollections", () => {
  const options = [
    { id: "col-1", name: "DevOps" },
    { id: "col-2", name: "React" },
  ];

  it("adds the item's collections that aren't in the list, by name", () => {
    const added = { id: "col-3", name: "Notes" };
    expect(withItemCollections(options, [options[0]!, added])).toEqual([options[0], added, options[1]]);
  });

  it("returns the list unchanged when it has them all", () => {
    expect(withItemCollections(options, [options[1]!])).toBe(options);
  });

  it("lists the item's collections when the user's list is empty", () => {
    expect(withItemCollections([], options)).toEqual(options);
  });
});

describe("getItemFormPayload", () => {
  it("sends content and language for snippets, but not the URL", () => {
    expect(getItemFormPayload("snippet", FORM_VALUES)).toEqual({
      title: "useAuth Hook",
      description: "Auth hook",
      tags: ["react", "hooks"],
      collectionIds: ["col-1", "col-2"],
      content: "const x = 1;",
      language: "typescript",
    });
  });

  it("sends content without language for notes", () => {
    const payload = getItemFormPayload("note", FORM_VALUES);

    expect(payload.content).toBe("const x = 1;");
    expect(payload).not.toHaveProperty("language");
    expect(payload).not.toHaveProperty("url");
  });

  it("sends only the URL for links", () => {
    const payload = getItemFormPayload("link", FORM_VALUES);

    expect(payload.url).toBe("https://example.com");
    expect(payload).not.toHaveProperty("content");
    expect(payload).not.toHaveProperty("language");
  });

  it("sends only the shared fields for files and images", () => {
    expect(getItemFormPayload("image", FORM_VALUES)).toEqual({
      title: "useAuth Hook",
      description: "Auth hook",
      tags: ["react", "hooks"],
      collectionIds: ["col-1", "col-2"],
    });
  });
});

describe("hasRequiredItemFields", () => {
  it("needs a title", () => {
    expect(hasRequiredItemFields("snippet", EMPTY_ITEM_FORM_VALUES)).toBe(false);
    expect(hasRequiredItemFields("snippet", { ...EMPTY_ITEM_FORM_VALUES, title: "   " })).toBe(false);
    expect(hasRequiredItemFields("snippet", { ...EMPTY_ITEM_FORM_VALUES, title: "Hook" })).toBe(true);
  });

  it("needs a URL for links only", () => {
    const titled = { ...EMPTY_ITEM_FORM_VALUES, title: "Docs" };

    expect(hasRequiredItemFields("link", titled)).toBe(false);
    expect(hasRequiredItemFields("link", { ...titled, url: " " })).toBe(false);
    expect(hasRequiredItemFields("link", { ...titled, url: "https://example.com" })).toBe(true);
    expect(hasRequiredItemFields("note", titled)).toBe(true);
  });
});

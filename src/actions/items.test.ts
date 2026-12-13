import { beforeEach, describe, expect, it, vi } from "vitest";

// The action is tested with auth and the item query mocked, so no database or session is needed.
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db/items", () => ({ createItem: vi.fn(), updateItem: vi.fn(), deleteItem: vi.fn() }));

const { auth } = await import("@/auth");
const {
  createItem: createItemQuery,
  updateItem: updateItemQuery,
  deleteItem: deleteItemQuery,
} = await import("@/lib/db/items");
const { createItem, updateItem, deleteItem } = await import("./items");

const ITEM = { id: "item-1", title: "Updated" } as never;
const input = { title: "  Updated ", description: "", tags: ["react", " react "] };

describe("updateItem", () => {
  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    vi.mocked(updateItemQuery).mockResolvedValue(ITEM);
  });

  it("requires a signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    const result = await updateItem("item-1", input);
    expect(result).toEqual({
      success: false,
      data: null,
      error: "Your session has ended. Please sign in again.",
    });
    expect(updateItemQuery).not.toHaveBeenCalled();
  });

  it("rejects a missing item id", async () => {
    const result = await updateItem("", input);
    expect(result.success).toBe(false);
    expect(updateItemQuery).not.toHaveBeenCalled();
  });

  it("returns the first validation error", async () => {
    const result = await updateItem("item-1", { title: " ", tags: [] });
    expect(result).toEqual({ success: false, data: null, error: "Title is required" });
    expect(updateItemQuery).not.toHaveBeenCalled();
  });

  it("saves the parsed data for the signed-in user and returns the item", async () => {
    const result = await updateItem("item-1", input);
    expect(updateItemQuery).toHaveBeenCalledWith("user-1", "item-1", {
      title: "Updated",
      description: null,
      content: null,
      language: null,
      url: null,
      tags: ["react"],
    });
    expect(result).toEqual({ success: true, data: ITEM, error: null });
  });

  it("returns not found when the item isn't the user's", async () => {
    vi.mocked(updateItemQuery).mockResolvedValue(null);
    const result = await updateItem("item-1", input);
    expect(result).toEqual({ success: false, data: null, error: "This item no longer exists." });
  });

  it("returns a generic error when the update throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(updateItemQuery).mockRejectedValue(new Error("db down"));
    const result = await updateItem("item-1", input);
    expect(result).toEqual({
      success: false,
      data: null,
      error: "Something went wrong. Please try again.",
    });
  });
});

describe("deleteItem", () => {
  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    vi.mocked(deleteItemQuery).mockResolvedValue(true);
  });

  it("requires a signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    const result = await deleteItem("item-1");
    expect(result).toEqual({
      success: false,
      data: null,
      error: "Your session has ended. Please sign in again.",
    });
    expect(deleteItemQuery).not.toHaveBeenCalled();
  });

  it.each([["empty", ""], ["blank", "   "], ["non-string", 42], ["missing", undefined]])(
    "rejects a %s item id",
    async (_label, itemId) => {
      const result = await deleteItem(itemId);
      expect(result).toEqual({ success: false, data: null, error: "This item no longer exists." });
      expect(deleteItemQuery).not.toHaveBeenCalled();
    }
  );

  it("deletes the signed-in user's item and returns its id", async () => {
    const result = await deleteItem(" item-1 ");
    expect(deleteItemQuery).toHaveBeenCalledWith("user-1", "item-1");
    expect(result).toEqual({ success: true, data: { id: "item-1" }, error: null });
  });

  it("returns not found when the item isn't the user's", async () => {
    vi.mocked(deleteItemQuery).mockResolvedValue(false);
    const result = await deleteItem("item-1");
    expect(result).toEqual({ success: false, data: null, error: "This item no longer exists." });
  });

  it("returns a generic error when the delete throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(deleteItemQuery).mockRejectedValue(new Error("db down"));
    const result = await deleteItem("item-1");
    expect(result).toEqual({
      success: false,
      data: null,
      error: "Something went wrong. Please try again.",
    });
  });
});

describe("createItem", () => {
  const createInput = {
    typeName: "snippet",
    title: " useDebounce ",
    content: "  const x = 1;",
    language: "typescript",
    tags: ["react", "react"],
  };

  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    vi.mocked(createItemQuery).mockResolvedValue({ id: "item-1" });
  });

  it("requires a signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    const result = await createItem(createInput);
    expect(result).toEqual({
      success: false,
      data: null,
      error: "Your session has ended. Please sign in again.",
    });
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it("returns the first validation error", async () => {
    const result = await createItem({ ...createInput, title: " " });
    expect(result).toEqual({ success: false, data: null, error: "Title is required" });
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it("requires a URL for links", async () => {
    const result = await createItem({ typeName: "link", title: "Docs", tags: [] });
    expect(result).toEqual({ success: false, data: null, error: "URL is required" });
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it("rejects types that can't be created yet", async () => {
    const result = await createItem({ ...createInput, typeName: "file" });
    expect(result).toEqual({ success: false, data: null, error: "Choose an item type" });
  });

  it("creates the item for the signed-in user and returns its id", async () => {
    const result = await createItem(createInput);
    expect(createItemQuery).toHaveBeenCalledWith("user-1", {
      typeName: "snippet",
      title: "useDebounce",
      description: null,
      content: "  const x = 1;",
      language: "typescript",
      url: null,
      tags: ["react"],
    });
    expect(result).toEqual({ success: true, data: { id: "item-1" }, error: null });
  });

  it("returns a generic error when the create throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(createItemQuery).mockRejectedValue(new Error("db down"));
    const result = await createItem(createInput);
    expect(result).toEqual({
      success: false,
      data: null,
      error: "Something went wrong. Please try again.",
    });
  });
});

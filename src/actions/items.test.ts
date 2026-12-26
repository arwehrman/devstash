import { beforeEach, describe, expect, it, vi } from "vitest";

// The action is tested with auth and the item query mocked, so no database or session is needed.
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db/items", () => ({
  createItem: vi.fn(),
  updateItem: vi.fn(),
  deleteItem: vi.fn(),
  setItemFavorite: vi.fn(),
  setItemPinned: vi.fn(),
}));
vi.mock("@/lib/r2", () => ({ deleteR2ObjectsQuietly: vi.fn() }));

const { PlanLimitError } = await import("@/lib/plan-limits");
const { auth } = await import("@/auth");
const {
  createItem: createItemQuery,
  updateItem: updateItemQuery,
  deleteItem: deleteItemQuery,
  setItemFavorite: setItemFavoriteQuery,
  setItemPinned: setItemPinnedQuery,
} = await import("@/lib/db/items");
const { deleteR2ObjectsQuietly } = await import("@/lib/r2");
const { ItemFieldError } = await import("@/lib/items");
const { createItem, updateItem, deleteItem, setItemFavorite, toggleItemPin } = await import("./items");

const ITEM = { id: "item-1", title: "Updated" } as never;
const input = { title: "  Updated ", description: "", tags: ["react", " react "], collectionIds: ["col-1"] };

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

  it("rejects an invalid item id", async () => {
    for (const id of ["", "   ", "a".repeat(101), 42]) {
      const result = await updateItem(id, input);
      expect(result).toEqual({ success: false, data: null, error: "This item no longer exists." });
    }
    expect(updateItemQuery).not.toHaveBeenCalled();
  });

  it("returns the first validation error", async () => {
    const result = await updateItem("item-1", { title: " ", tags: [], collectionIds: [] });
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
      collectionIds: ["col-1"],
    });
    expect(result).toEqual({ success: true, data: ITEM, error: null });
  });

  it("doesn't touch R2 for items without a file", async () => {
    await deleteItem("item-1");
    expect(deleteR2ObjectsQuietly).not.toHaveBeenCalled();
  });

  it("deletes the item's file from R2", async () => {
    vi.mocked(deleteItemQuery).mockResolvedValue({ fileKey: "users/user-1/a.png" });
    const result = await deleteItem("item-1");
    expect(deleteR2ObjectsQuietly).toHaveBeenCalledWith(["users/user-1/a.png"]);
    expect(result.success).toBe(true);
  });

  it("returns not found when the item isn't the user's", async () => {
    vi.mocked(updateItemQuery).mockResolvedValue(null);
    const result = await updateItem("item-1", input);
    expect(result).toEqual({ success: false, data: null, error: "This item no longer exists." });
  });

  it("returns the message of a field error from the query", async () => {
    vi.mocked(updateItemQuery).mockRejectedValue(new ItemFieldError("URL is required"));
    const result = await updateItem("item-1", input);
    expect(result).toEqual({ success: false, data: null, error: "URL is required" });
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
    vi.mocked(deleteItemQuery).mockResolvedValue({ fileKey: null });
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

  it("doesn't touch R2 for items without a file", async () => {
    await deleteItem("item-1");
    expect(deleteR2ObjectsQuietly).not.toHaveBeenCalled();
  });

  it("deletes the item's file from R2", async () => {
    vi.mocked(deleteItemQuery).mockResolvedValue({ fileKey: "users/user-1/a.png" });
    const result = await deleteItem("item-1");
    expect(deleteR2ObjectsQuietly).toHaveBeenCalledWith(["users/user-1/a.png"]);
    expect(result.success).toBe(true);
  });

  it("returns not found when the item isn't the user's", async () => {
    vi.mocked(deleteItemQuery).mockResolvedValue(null);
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
    collectionIds: ["col-1", "col-1"],
  };

  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    vi.mocked(createItemQuery).mockResolvedValue({ id: "item-1" });
  });

  it("returns the plan limit's message", async () => {
    vi.mocked(createItemQuery).mockRejectedValue(new PlanLimitError("Limit reached"));
    const result = await createItem({ ...input, typeName: "note" });
    expect(result).toEqual({ success: false, data: null, error: "Limit reached" });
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
    const result = await createItem({ typeName: "link", title: "Docs", tags: [], collectionIds: [] });
    expect(result).toEqual({ success: false, data: null, error: "URL is required" });
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it("rejects file items, which are created through the upload route", async () => {
    const result = await createItem({ ...createInput, typeName: "file" });
    expect(result).toEqual({ success: false, data: null, error: "Upload a file to create this item" });
    expect(createItemQuery).not.toHaveBeenCalled();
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
      collectionIds: ["col-1"],
    });
    expect(result).toEqual({ success: true, data: { id: "item-1" }, error: null });
  });

  it("returns the message of a field error from the query", async () => {
    vi.mocked(createItemQuery).mockRejectedValue(new ItemFieldError("Collection is gone"));
    const result = await createItem(createInput);
    expect(result).toEqual({ success: false, data: null, error: "Collection is gone" });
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

describe("setItemFavorite", () => {
  const failed = (error: string) => ({ success: false, data: null, error });

  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    vi.mocked(setItemFavoriteQuery).mockResolvedValue(true);
  });

  it("requires a signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await setItemFavorite("item-1", true)).toEqual(
      failed("Your session has ended. Please sign in again.")
    );
    expect(setItemFavoriteQuery).not.toHaveBeenCalled();
  });

  it("rejects an invalid id or state", async () => {
    expect(await setItemFavorite("", true)).toEqual(failed("This item no longer exists."));
    expect(await setItemFavorite("item-1", "true")).toEqual(
      failed("Choose a valid favorite state")
    );
    expect(setItemFavoriteQuery).not.toHaveBeenCalled();
  });

  it.each([true, false])("saves %s for the signed-in user", async (isFavorite) => {
    expect(await setItemFavorite("item-1", isFavorite)).toEqual({
      success: true,
      data: { id: "item-1", isFavorite },
      error: null,
    });
    expect(setItemFavoriteQuery).toHaveBeenCalledWith("user-1", "item-1", isFavorite);
  });

  it("reports a missing item", async () => {
    vi.mocked(setItemFavoriteQuery).mockResolvedValue(false);
    expect(await setItemFavorite("item-1", true)).toEqual(
      failed("This item no longer exists.")
    );
  });

  it("returns a generic error when the query throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(setItemFavoriteQuery).mockRejectedValue(new Error("db down"));
    expect(await setItemFavorite("item-1", true)).toEqual(
      failed("Something went wrong. Please try again.")
    );
  });
});

describe("toggleItemPin", () => {
  const failed = (error: string) => ({ success: false, data: null, error });

  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    vi.mocked(setItemPinnedQuery).mockResolvedValue(true);
  });

  it("requires a signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await toggleItemPin("item-1", true)).toEqual(
      failed("Your session has ended. Please sign in again.")
    );
    expect(setItemPinnedQuery).not.toHaveBeenCalled();
  });

  it("rejects an invalid id or state", async () => {
    expect(await toggleItemPin("", true)).toEqual(failed("This item no longer exists."));
    expect(await toggleItemPin("item-1", "true")).toEqual(
      failed("Choose a valid pin state")
    );
    expect(setItemPinnedQuery).not.toHaveBeenCalled();
  });

  it.each([true, false])("saves %s for the signed-in user", async (isPinned) => {
    expect(await toggleItemPin("item-1", isPinned)).toEqual({
      success: true,
      data: { id: "item-1", isPinned },
      error: null,
    });
    expect(setItemPinnedQuery).toHaveBeenCalledWith("user-1", "item-1", isPinned);
  });

  it("reports a missing item", async () => {
    vi.mocked(setItemPinnedQuery).mockResolvedValue(false);
    expect(await toggleItemPin("item-1", true)).toEqual(
      failed("This item no longer exists.")
    );
  });

  it("returns a generic error when the query throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(setItemPinnedQuery).mockRejectedValue(new Error("db down"));
    expect(await toggleItemPin("item-1", true)).toEqual(
      failed("Something went wrong. Please try again.")
    );
  });
});

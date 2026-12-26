import { beforeEach, describe, expect, it, vi } from "vitest";

// The action is tested with auth and the query mocked, so no database or session is needed.
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db/collections", () => ({
  createCollection: vi.fn(),
  deleteCollection: vi.fn(),
  setCollectionFavorite: vi.fn(),
  updateCollection: vi.fn(),
}));

const { PlanLimitError } = await import("@/lib/plan-limits");
const { auth } = await import("@/auth");
const {
  createCollection: createCollectionQuery,
  deleteCollection: deleteCollectionQuery,
  setCollectionFavorite: setCollectionFavoriteQuery,
  updateCollection: updateCollectionQuery,
} = await import("@/lib/db/collections");
const { createCollection, deleteCollection, setCollectionFavorite, updateCollection } = await import("./collections");

const input = { name: " React Patterns ", description: "" };

describe("createCollection", () => {
  it("returns the plan limit's message", async () => {
    vi.mocked(createCollectionQuery).mockRejectedValue(new PlanLimitError("Limit reached"));
    expect(await createCollection(input)).toEqual({
      success: false,
      data: null,
      error: "Limit reached",
    });
  });

  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    vi.mocked(createCollectionQuery).mockResolvedValue({ id: "col-1" });
  });

  it("requires a signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await createCollection(input)).toEqual({
      success: false,
      data: null,
      error: "Your session has ended. Please sign in again.",
    });
    expect(createCollectionQuery).not.toHaveBeenCalled();
  });

  it("returns the first validation error", async () => {
    expect(await createCollection({ name: " " })).toEqual({
      success: false,
      data: null,
      error: "Name is required",
    });
    expect(createCollectionQuery).not.toHaveBeenCalled();
  });

  it("saves the parsed data for the signed-in user, ignoring a userId in the input", async () => {
    const result = await createCollection({ ...input, userId: "user-2" });
    expect(createCollectionQuery).toHaveBeenCalledWith("user-1", {
      name: "React Patterns",
      description: null,
    });
    expect(result).toEqual({ success: true, data: { id: "col-1" }, error: null });
  });

  it("returns a generic error when the query throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(createCollectionQuery).mockRejectedValue(new Error("db down"));
    expect(await createCollection(input)).toEqual({
      success: false,
      data: null,
      error: "Something went wrong. Please try again.",
    });
  });
});

const failure = (error: string) => ({ success: false, data: null, error });

describe("updateCollection", () => {
  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    vi.mocked(updateCollectionQuery).mockResolvedValue(true);
  });

  it("requires a signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await updateCollection("col-1", input)).toEqual(
      failure("Your session has ended. Please sign in again.")
    );
    expect(updateCollectionQuery).not.toHaveBeenCalled();
  });

  it("rejects an invalid id and invalid fields", async () => {
    expect(await updateCollection({ id: "col-1" }, input)).toEqual(
      failure("This collection no longer exists.")
    );
    expect(await updateCollection("col-1", { name: " " })).toEqual(failure("Name is required"));
    expect(updateCollectionQuery).not.toHaveBeenCalled();
  });

  it("saves only the parsed fields for the signed-in user", async () => {
    const result = await updateCollection("col-1", { ...input, userId: "user-2", isFavorite: true });
    expect(updateCollectionQuery).toHaveBeenCalledWith("user-1", "col-1", {
      name: "React Patterns",
      description: null,
    });
    expect(result).toEqual({ success: true, data: { id: "col-1" }, error: null });
  });

  it("reports a missing collection", async () => {
    vi.mocked(updateCollectionQuery).mockResolvedValue(false);
    expect(await updateCollection("col-1", input)).toEqual(
      failure("This collection no longer exists.")
    );
  });

  it("returns a generic error when the query throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(updateCollectionQuery).mockRejectedValue(new Error("db down"));
    expect(await updateCollection("col-1", input)).toEqual(
      failure("Something went wrong. Please try again.")
    );
  });
});

describe("deleteCollection", () => {
  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    vi.mocked(deleteCollectionQuery).mockResolvedValue(true);
  });

  it("requires a signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await deleteCollection("col-1")).toEqual(
      failure("Your session has ended. Please sign in again.")
    );
    expect(deleteCollectionQuery).not.toHaveBeenCalled();
  });

  it("rejects an invalid id", async () => {
    expect(await deleteCollection("")).toEqual(failure("This collection no longer exists."));
    expect(deleteCollectionQuery).not.toHaveBeenCalled();
  });

  it("deletes the signed-in user's collection", async () => {
    expect(await deleteCollection("col-1")).toEqual({
      success: true,
      data: { id: "col-1" },
      error: null,
    });
    expect(deleteCollectionQuery).toHaveBeenCalledWith("user-1", "col-1");
  });

  it("reports a missing collection", async () => {
    vi.mocked(deleteCollectionQuery).mockResolvedValue(false);
    expect(await deleteCollection("col-1")).toEqual(failure("This collection no longer exists."));
  });

  it("returns a generic error when the query throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(deleteCollectionQuery).mockRejectedValue(new Error("db down"));
    expect(await deleteCollection("col-1")).toEqual(
      failure("Something went wrong. Please try again.")
    );
  });
});

describe("setCollectionFavorite", () => {
  const failed = (error: string) => ({ success: false, data: null, error });

  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    vi.mocked(setCollectionFavoriteQuery).mockResolvedValue(true);
  });

  it("requires a signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await setCollectionFavorite("collection-1", true)).toEqual(
      failed("Your session has ended. Please sign in again.")
    );
    expect(setCollectionFavoriteQuery).not.toHaveBeenCalled();
  });

  it("rejects an invalid id or state", async () => {
    expect(await setCollectionFavorite("", true)).toEqual(failed("This collection no longer exists."));
    expect(await setCollectionFavorite("collection-1", "true")).toEqual(
      failed("Choose a valid favorite state")
    );
    expect(setCollectionFavoriteQuery).not.toHaveBeenCalled();
  });

  it.each([true, false])("saves %s for the signed-in user", async (isFavorite) => {
    expect(await setCollectionFavorite("collection-1", isFavorite)).toEqual({
      success: true,
      data: { id: "collection-1", isFavorite },
      error: null,
    });
    expect(setCollectionFavoriteQuery).toHaveBeenCalledWith("user-1", "collection-1", isFavorite);
  });

  it("reports a missing collection", async () => {
    vi.mocked(setCollectionFavoriteQuery).mockResolvedValue(false);
    expect(await setCollectionFavorite("collection-1", true)).toEqual(
      failed("This collection no longer exists.")
    );
  });

  it("returns a generic error when the query throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(setCollectionFavoriteQuery).mockRejectedValue(new Error("db down"));
    expect(await setCollectionFavorite("collection-1", true)).toEqual(
      failed("Something went wrong. Please try again.")
    );
  });
});

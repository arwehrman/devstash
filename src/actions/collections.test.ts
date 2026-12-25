import { beforeEach, describe, expect, it, vi } from "vitest";

// The action is tested with auth and the query mocked, so no database or session is needed.
vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db/collections", () => ({ createCollection: vi.fn() }));

const { auth } = await import("@/auth");
const { createCollection: createCollectionQuery } = await import("@/lib/db/collections");
const { createCollection } = await import("./collections");

const input = { name: " React Patterns ", description: "" };

describe("createCollection", () => {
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

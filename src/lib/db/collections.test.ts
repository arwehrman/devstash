import { describe, expect, it, vi } from "vitest";

// Prisma is mocked, so these tests check the query shape without touching the database.
vi.mock("@/lib/prisma", () => ({
  prisma: { collection: { create: vi.fn(), count: vi.fn(), findMany: vi.fn() } },
}));

const { prisma } = await import("@/lib/prisma");
const { ItemFieldError } = await import("@/lib/items");
const { createCollection, getCollectionOptions, requireUserCollections } = await import("./collections");

describe("createCollection", () => {
  it("creates the collection for the user and returns its id", async () => {
    vi.mocked(prisma.collection.create).mockResolvedValue({ id: "col-1" } as never);
    const result = await createCollection("user-1", { name: "React", description: null });
    expect(prisma.collection.create).toHaveBeenCalledWith({
      data: { userId: "user-1", name: "React", description: null },
      select: { id: true },
    });
    expect(result).toEqual({ id: "col-1" });
  });
});

describe("getCollectionOptions", () => {
  it("returns all of the user's collections by name", async () => {
    vi.mocked(prisma.collection.findMany).mockResolvedValue([{ id: "col-1", name: "React" }] as never);
    expect(await getCollectionOptions("user-1")).toEqual([{ id: "col-1", name: "React" }]);
    expect(prisma.collection.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    });
  });
});

describe("requireUserCollections", () => {
  it("skips the query when nothing is selected", async () => {
    await requireUserCollections("user-1", []);
    expect(prisma.collection.count).not.toHaveBeenCalled();
  });

  it("passes when every collection belongs to the user", async () => {
    vi.mocked(prisma.collection.count).mockResolvedValue(2);
    await expect(requireUserCollections("user-1", ["col-1", "col-2"])).resolves.toBeUndefined();
    expect(prisma.collection.count).toHaveBeenCalledWith({
      where: { userId: "user-1", id: { in: ["col-1", "col-2"] } },
    });
  });

  it("throws when a collection is missing or someone else's", async () => {
    vi.mocked(prisma.collection.count).mockResolvedValue(1);
    await expect(requireUserCollections("user-1", ["col-1", "col-2"])).rejects.toThrow(ItemFieldError);
  });
});

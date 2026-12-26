import { beforeEach, describe, expect, it, vi } from "vitest";

// Prisma is mocked, so these tests check the query shape without touching the database.
vi.mock("@/lib/prisma", () => ({
  prisma: {
    collection: {
      create: vi.fn(),
      count: vi.fn(),
      deleteMany: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      updateMany: vi.fn(),
    },
    itemType: { findMany: vi.fn() },
    $queryRaw: vi.fn(),
    $executeRaw: vi.fn(),
    $transaction: vi.fn(),
  },
}));

const { prisma } = await import("@/lib/prisma");
const { ItemFieldError } = await import("@/lib/items");
const { PlanLimitError } = await import("@/lib/plan-limits");
const {
  createCollection,
  deleteCollection,
  getCollection,
  getCollectionOptions,
  getCollectionsPage,
  getFavoriteCollections,
  requireUserCollections,
  setCollectionFavorite,
  updateCollection,
} = await import("./collections");

describe("createCollection", () => {
  beforeEach(() => {
    vi.mocked(prisma.collection.count).mockResolvedValue(9);
    vi.mocked(prisma.$transaction).mockImplementation(((run: (tx: typeof prisma) => unknown) =>
      run(prisma)) as never);
    vi.mocked(prisma.$queryRaw).mockResolvedValue([{ isPro: false }]);
  });

  it("doesn't create a collection over the Free plan's limit", async () => {
    vi.mocked(prisma.collection.count).mockResolvedValue(10);
    await expect(createCollection("user-1", { name: "React", description: null })).rejects.toThrow(
      PlanLimitError
    );
    expect(prisma.collection.create).not.toHaveBeenCalled();
  });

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

describe("getCollectionsPage", () => {
  it("returns one page of the user's collections by name, with the total, item counts and types", async () => {
    const summary = { description: null, isFavorite: false };
    const snippet = { id: "type-1", name: "snippet", icon: null, color: null };
    const note = { id: "type-2", name: "note", icon: null, color: null };
    vi.mocked(prisma.collection.count).mockResolvedValue(23);
    vi.mocked(prisma.collection.findMany).mockResolvedValue([
      { id: "col-1", name: "Empty", ...summary },
      { id: "col-2", name: "React", ...summary },
    ] as never);
    vi.mocked(prisma.$queryRaw).mockResolvedValue([
      { collectionId: "col-2", typeId: "type-1", count: 1 },
      { collectionId: "col-2", typeId: "type-2", count: 3 },
    ]);
    vi.mocked(prisma.itemType.findMany).mockResolvedValue([snippet, note] as never);

    const result = await getCollectionsPage("user-1", 2);
    const [empty, react] = result.entries;

    const args = vi.mocked(prisma.collection.findMany).mock.calls[0]![0]!;
    expect(args).toMatchObject({
      where: { userId: "user-1" },
      orderBy: [{ name: "asc" }, { id: "asc" }],
      skip: 21,
      take: 21,
    });
    expect(result).toMatchObject({ total: 23, page: 2, pageCount: 2 });
    expect(empty).toMatchObject({ id: "col-1", itemCount: 0, types: [] });
    expect(react).toMatchObject({
      id: "col-2",
      itemCount: 4,
      types: [{ name: "note", count: 3 }, { name: "snippet", count: 1 }],
    });
  });
});

describe("getFavoriteCollections", () => {
  it("returns all of the user's favorites, with their created date", async () => {
    const createdAt = new Date("2026-12-20");
    vi.mocked(prisma.collection.findMany).mockResolvedValue([
      { id: "col-1", name: "React", description: null, isFavorite: true, createdAt },
    ] as never);
    vi.mocked(prisma.$queryRaw).mockResolvedValue([]);
    vi.mocked(prisma.itemType.findMany).mockResolvedValue([]);

    expect(await getFavoriteCollections("user-1")).toEqual([
      { id: "col-1", name: "React", description: null, isFavorite: true, createdAt, itemCount: 0, types: [] },
    ]);

    const args = vi.mocked(prisma.collection.findMany).mock.calls[0]![0]!;
    expect(args.where).toEqual({ userId: "user-1", isFavorite: true });
    expect(args.take).toBeUndefined();
  });
});

describe("getCollection", () => {
  it("scopes the query to the user's collection", async () => {
    const collection = { id: "col-1", name: "React", description: null, isFavorite: true };
    vi.mocked(prisma.collection.findFirst).mockResolvedValue(collection as never);
    expect(await getCollection("user-1", "col-1")).toEqual(collection);
    expect(prisma.collection.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "col-1", userId: "user-1" } })
    );
  });

  it("returns null when the collection is missing or someone else's", async () => {
    vi.mocked(prisma.collection.findFirst).mockResolvedValue(null);
    expect(await getCollection("user-1", "col-1")).toBeNull();
  });
});

describe("getCollectionOptions", () => {
  it("returns all of the user's collections by name, with item counts", async () => {
    vi.mocked(prisma.collection.findMany).mockResolvedValue([
      { id: "col-1", name: "React", _count: { items: 3 } },
    ] as never);
    expect(await getCollectionOptions("user-1")).toEqual([
      { id: "col-1", name: "React", itemCount: 3 },
    ]);
    expect(prisma.collection.findMany).toHaveBeenCalledWith({
      where: { userId: "user-1" },
      orderBy: { name: "asc" },
      select: { id: true, name: true, _count: { select: { items: true } } },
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

describe("updateCollection", () => {
  const data = { name: "React", description: "Hooks" };

  it("updates the name and description of the user's own collection", async () => {
    vi.mocked(prisma.collection.updateMany).mockResolvedValue({ count: 1 });
    expect(await updateCollection("user-1", "col-1", data)).toBe(true);
    expect(prisma.collection.updateMany).toHaveBeenCalledWith({
      where: { id: "col-1", userId: "user-1" },
      data,
    });
  });

  it("returns false when the collection is missing or someone else's", async () => {
    vi.mocked(prisma.collection.updateMany).mockResolvedValue({ count: 0 });
    expect(await updateCollection("user-1", "col-1", data)).toBe(false);
  });
});

describe("deleteCollection", () => {
  it("deletes the user's own collection", async () => {
    vi.mocked(prisma.collection.deleteMany).mockResolvedValue({ count: 1 });
    expect(await deleteCollection("user-1", "col-1")).toBe(true);
    expect(prisma.collection.deleteMany).toHaveBeenCalledWith({
      where: { id: "col-1", userId: "user-1" },
    });
  });

  it("returns false when the collection is missing or someone else's", async () => {
    vi.mocked(prisma.collection.deleteMany).mockResolvedValue({ count: 0 });
    expect(await deleteCollection("user-1", "col-1")).toBe(false);
  });
});

describe("setCollectionFavorite", () => {
  it("changes only the favorite state of the user's own collection, not updatedAt", async () => {
    vi.mocked(prisma.$executeRaw).mockResolvedValue(1);
    expect(await setCollectionFavorite("user-1", "collection-1", true)).toBe(true);

    const [strings, ...values] = vi.mocked(prisma.$executeRaw).mock.calls[0]! as unknown as [
      TemplateStringsArray,
      ...unknown[],
    ];
    const sql = strings.join("?");
    expect(sql).toContain('UPDATE "Collection" SET "isFavorite" = ?');
    expect(sql).toContain('WHERE "id" = ? AND "userId" = ?');
    expect(sql).not.toContain("updatedAt");
    expect(values).toEqual([true, "collection-1", "user-1"]);
  });

  it("returns false when the collection is missing or someone else's", async () => {
    vi.mocked(prisma.$executeRaw).mockResolvedValue(0);
    expect(await setCollectionFavorite("user-1", "collection-1", false)).toBe(false);
  });
});

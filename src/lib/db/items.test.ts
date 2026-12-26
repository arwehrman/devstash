import { beforeEach, describe, expect, it, vi } from "vitest";

// Prisma is mocked, so these tests check the query shape without touching the database.
vi.mock("@/lib/prisma", () => ({
  prisma: {
    item: {
      count: vi.fn(),
      deleteMany: vi.fn(),
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    itemType: { findFirst: vi.fn() },
    collection: { count: vi.fn() },
    $executeRaw: vi.fn(),
    $queryRaw: vi.fn(),
    $transaction: vi.fn(),
  },
}));

const { prisma } = await import("@/lib/prisma");
const {
  createItem,
  deleteItem,
  getFavoriteItems,
  getItemDetail,
  getItemsByCollection,
  getItemsByType,
  setItemFavorite,
  setItemPinned,
  updateItem,
} = await import("./items");
const { ItemFieldError } = await import("@/lib/items");
const { PlanLimitError } = await import("@/lib/plan-limits");

describe("updateItem", () => {
  const data = { title: "Docs", description: null, content: null, language: null, url: null, tags: [], collectionIds: [] as string[] };

  it("rejects a link without a URL and doesn't update it", async () => {
    vi.mocked(prisma.item.findFirst).mockResolvedValue({ type: { name: "link" } } as never);
    await expect(updateItem("user-1", "item-1", data)).rejects.toThrow(
      new ItemFieldError("URL is required")
    );
    expect(prisma.item.update).not.toHaveBeenCalled();
  });

  it("allows a missing URL on types without one", async () => {
    vi.mocked(prisma.item.findFirst)
      .mockResolvedValueOnce({ type: { name: "note" } } as never)
      .mockResolvedValueOnce(null);
    await updateItem("user-1", "item-1", data);
    expect(prisma.item.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.not.objectContaining({ url: null }) })
    );
  });

  it("removes deselected collections and adds new ones without recreating kept links", async () => {
    vi.mocked(prisma.item.findFirst)
      .mockResolvedValueOnce({ type: { name: "note" } } as never)
      .mockResolvedValueOnce(null);
    vi.mocked(prisma.collection.count).mockResolvedValue(2);
    await updateItem("user-1", "item-1", { ...data, collectionIds: ["col-1", "col-2"] });
    const call = vi.mocked(prisma.item.update).mock.calls[0]![0];
    expect(call.data.collections).toEqual({
      deleteMany: { collectionId: { notIn: ["col-1", "col-2"] } },
      createMany: {
        data: [{ collectionId: "col-1" }, { collectionId: "col-2" }],
        skipDuplicates: true,
      },
    });
  });

  it("rejects a collection that isn't the user's and doesn't update", async () => {
    vi.mocked(prisma.item.findFirst).mockResolvedValue({ type: { name: "note" } } as never);
    vi.mocked(prisma.collection.count).mockResolvedValue(1);
    await expect(
      updateItem("user-1", "item-1", { ...data, collectionIds: ["col-1", "someone-elses"] })
    ).rejects.toThrow(ItemFieldError);
    expect(prisma.item.update).not.toHaveBeenCalled();
  });
});

describe("deleteItem", () => {
  beforeEach(() => {
    vi.mocked(prisma.item.findFirst).mockResolvedValue({ fileUrl: null } as never);
    vi.mocked(prisma.item.deleteMany).mockResolvedValue({ count: 1 });
  });

  it("only deletes the item when it belongs to the user", async () => {
    await deleteItem("user-1", "item-1");
    expect(prisma.item.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "item-1", userId: "user-1" } })
    );
    expect(prisma.item.deleteMany).toHaveBeenCalledWith({
      where: { id: "item-1", userId: "user-1" },
    });
  });

  it("returns a null file key for items without a file", async () => {
    expect(await deleteItem("user-1", "item-1")).toEqual({ fileKey: null });
  });

  it("returns the file key so the caller can delete the file", async () => {
    vi.mocked(prisma.item.findFirst).mockResolvedValue({ fileUrl: "users/user-1/a.png" } as never);
    expect(await deleteItem("user-1", "item-1")).toEqual({ fileKey: "users/user-1/a.png" });
  });

  it("returns null without deleting when the item is missing or someone else's", async () => {
    vi.mocked(prisma.item.findFirst).mockResolvedValue(null);
    expect(await deleteItem("user-1", "item-1")).toBeNull();
    expect(prisma.item.deleteMany).not.toHaveBeenCalled();
  });

  it("returns null when another request deleted it first", async () => {
    vi.mocked(prisma.item.deleteMany).mockResolvedValue({ count: 0 });
    expect(await deleteItem("user-1", "item-1")).toBeNull();
  });
});

describe("createItem", () => {
  const data = {
    typeName: "snippet" as const,
    title: "useDebounce",
    description: null,
    content: "const x = 1;",
    language: "typescript",
    url: "https://example.com",
    tags: ["react"],
    collectionIds: ["col-1", "col-2"],
  };

  beforeEach(() => {
    vi.mocked(prisma.itemType.findFirst).mockResolvedValue({ id: "type-1" } as never);
    vi.mocked(prisma.item.create).mockResolvedValue({ id: "item-1" } as never);
    vi.mocked(prisma.collection.count).mockResolvedValue(2);
    vi.mocked(prisma.item.count).mockResolvedValue(0);
    vi.mocked(prisma.$transaction).mockImplementation(((run: (tx: typeof prisma) => unknown) =>
      run(prisma)) as never);
    vi.mocked(prisma.$queryRaw).mockResolvedValue([{ isPro: false }]);
  });

  it("doesn't create an item over the Free plan's limit", async () => {
    vi.mocked(prisma.item.count).mockResolvedValue(50);
    await expect(createItem("user-1", data)).rejects.toThrow(PlanLimitError);
    expect(prisma.item.create).not.toHaveBeenCalled();
  });

  it("looks up the system type by name", async () => {
    await createItem("user-1", data);
    expect(prisma.itemType.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isSystem: true, name: "snippet" } })
    );
  });

  it("creates a text item for the user, dropping fields that don't apply to the type", async () => {
    const result = await createItem("user-1", data);
    const call = vi.mocked(prisma.item.create).mock.calls[0]![0];
    expect(call.data).toMatchObject({
      title: "useDebounce",
      contentType: "TEXT",
      content: "const x = 1;",
      language: "typescript",
      url: null,
      userId: "user-1",
      typeId: "type-1",
    });
    expect(result).toEqual({ id: "item-1" });
  });

  it("creates a URL item for links without content or language", async () => {
    await createItem("user-1", { ...data, typeName: "link" });
    const call = vi.mocked(prisma.item.create).mock.calls[0]![0];
    expect(call.data).toMatchObject({
      contentType: "URL",
      content: null,
      language: null,
      url: "https://example.com",
    });
  });

  it("links or creates each of the user's tags", async () => {
    await createItem("user-1", data);
    const call = vi.mocked(prisma.item.create).mock.calls[0]![0];
    expect(call.data.tags).toEqual({
      create: [
        {
          tag: {
            connectOrCreate: {
              where: { userId_name: { userId: "user-1", name: "react" } },
              create: { userId: "user-1", name: "react" },
            },
          },
        },
      ],
    });
  });

  it("adds the item to each selected collection", async () => {
    await createItem("user-1", data);
    const call = vi.mocked(prisma.item.create).mock.calls[0]![0];
    expect(call.data.collections).toEqual({
      create: [{ collectionId: "col-1" }, { collectionId: "col-2" }],
    });
  });

  it("rejects a collection that isn't the user's and doesn't create the item", async () => {
    vi.mocked(prisma.collection.count).mockResolvedValue(1);
    await expect(createItem("user-1", data)).rejects.toThrow(ItemFieldError);
    expect(prisma.item.create).not.toHaveBeenCalled();
  });

  it("throws when the system type is missing", async () => {
    vi.mocked(prisma.itemType.findFirst).mockResolvedValue(null);
    await expect(createItem("user-1", data)).rejects.toThrow('System item type "snippet" is missing');
    expect(prisma.item.create).not.toHaveBeenCalled();
  });
});

describe("getFavoriteItems", () => {
  it("returns all of the user's favorites as card items", async () => {
    const item = {
      id: "item-1",
      title: "useDebounce",
      description: null,
      isFavorite: true,
      isPinned: false,
      createdAt: new Date("2026-12-20"),
      type: { id: "type-1", name: "snippet", icon: null, color: null },
    };
    vi.mocked(prisma.item.findMany).mockResolvedValue([
      { ...item, contentType: "TEXT", content: "code", url: null, tags: [{ tag: { name: "react" } }] },
    ] as never);

    expect(await getFavoriteItems("user-1")).toEqual([{ ...item, tags: ["react"], copyText: "code" }]);

    const args = vi.mocked(prisma.item.findMany).mock.calls[0]![0]!;
    expect(args.where).toEqual({ userId: "user-1", isFavorite: true });
    expect(args.take).toBeUndefined();
  });
});

describe("getItemsByType", () => {
  beforeEach(() => {
    vi.mocked(prisma.item.count).mockResolvedValue(2);
  });

  const row = (id: string, typeName: string, fileUrl: string | null) => ({
    id,
    title: id,
    description: null,
    isFavorite: false,
    isPinned: false,
    createdAt: new Date("2026-12-20"),
    type: { id: `type-${typeName}`, name: typeName, icon: null, color: null },
    tags: [{ tag: { name: "design" } }],
    contentType: fileUrl ? "FILE" : "TEXT",
    content: fileUrl ? null : `${id} content`,
    url: null,
    fileUrl,
    fileName: fileUrl ? `${id}.file` : null,
    fileSize: fileUrl ? 2048 : null,
  });

  it("scopes the query to the user and type, newest first", async () => {
    vi.mocked(prisma.item.findMany).mockResolvedValue([] as never);

    await getItemsByType("user-1", "type-image", 1);

    expect(prisma.item.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", typeId: "type-image" },
        orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      })
    );
  });

  it("only loads the requested page and returns the total", async () => {
    vi.mocked(prisma.item.count).mockResolvedValue(50);
    vi.mocked(prisma.item.findMany).mockResolvedValue([row("a", "note", null)] as never);

    const result = await getItemsByType("user-1", "type-note", 2);

    expect(prisma.item.count).toHaveBeenCalledWith({
      where: { userId: "user-1", typeId: "type-note" },
    });
    expect(prisma.item.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 21, take: 21 })
    );
    expect(result).toMatchObject({ total: 50, page: 2, pageCount: 3 });
    expect(result.entries).toHaveLength(1);
  });

  it("loads the last page when the requested one is past the end", async () => {
    vi.mocked(prisma.item.count).mockResolvedValue(22);
    vi.mocked(prisma.item.findMany).mockResolvedValue([] as never);

    expect(await getItemsByType("user-1", "type-note", 9)).toMatchObject({ page: 2, pageCount: 2 });
    expect(prisma.item.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 21 }));
  });

  it("adds a thumbnail URL for inline images only and drops the file key", async () => {
    vi.mocked(prisma.item.findMany).mockResolvedValue([
      row("a", "image", "users/user-1/a.png"),
      row("b", "image", "users/user-1/b.svg"),
    ] as never);

    const { entries: [png, svg] } = await getItemsByType("user-1", "type-image", 1);

    expect(png.thumbnailUrl).toBe("/api/items/a/download?inline=1");
    expect(png.tags).toEqual(["design"]);
    expect(png).not.toHaveProperty("fileUrl");
    expect(svg.thumbnailUrl).toBeNull();
  });

  it("adds the file name, size and download URL for items with a file", async () => {
    vi.mocked(prisma.item.findMany).mockResolvedValue([
      row("a", "file", "users/user-1/a.pdf"),
      row("b", "file", null),
    ] as never);

    const { entries: [withFile, withoutFile] } = await getItemsByType("user-1", "type-file", 1);

    expect(withFile).toMatchObject({
      fileName: "a.file",
      fileSize: 2048,
      downloadUrl: "/api/items/a/download",
      thumbnailUrl: null,
    });
    expect(withFile).not.toHaveProperty("fileUrl");
    expect(withoutFile).toMatchObject({ fileName: null, fileSize: null, downloadUrl: null });
  });

  it("adds the copy text and drops the raw content fields", async () => {
    vi.mocked(prisma.item.findMany).mockResolvedValue([
      row("a", "snippet", null),
      row("b", "file", "users/user-1/b.pdf"),
    ] as never);

    const { entries: [text, file] } = await getItemsByType("user-1", "type-snippet", 1);

    expect(text.copyText).toBe("a content");
    expect(text).not.toHaveProperty("content");
    expect(text).not.toHaveProperty("contentType");
    expect(file.copyText).toBeNull();
  });
});

describe("getItemsByCollection", () => {
  it("scopes the query to the user's items in the collection, newest first", async () => {
    vi.mocked(prisma.item.count).mockResolvedValue(30);
    vi.mocked(prisma.item.findMany).mockResolvedValue([] as never);

    expect(await getItemsByCollection("user-1", "col-1", 2)).toEqual({
      entries: [],
      total: 30,
      page: 2,
      pageCount: 2,
    });

    expect(prisma.item.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", collections: { some: { collectionId: "col-1" } } },
        orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }, { id: "desc" }],
        skip: 21,
        take: 21,
      })
    );
  });
});

describe("getItemDetail", () => {
  const row = (typeName: string, fileUrl: string | null) => ({
    id: "item-1",
    title: "Diagram",
    description: null,
    isFavorite: false,
    isPinned: false,
    createdAt: new Date("2026-12-20"),
    updatedAt: new Date("2026-12-20"),
    type: { id: `type-${typeName}`, name: typeName, icon: null, color: null },
    tags: [{ tag: { name: "design" } }],
    collections: [{ collection: { id: "col-1", name: "Docs" } }],
    contentType: fileUrl ? "FILE" : "TEXT",
    content: fileUrl ? null : "notes",
    url: null,
    fileUrl,
    fileName: fileUrl ? "diagram.png" : null,
    fileSize: fileUrl ? 2048 : null,
    language: null,
  });

  it("scopes the query to the user's item", async () => {
    vi.mocked(prisma.item.findFirst).mockResolvedValue(null);
    expect(await getItemDetail("user-1", "item-1")).toBeNull();
    expect(prisma.item.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "item-1", userId: "user-1" } })
    );
  });

  it("returns download and preview URLs instead of the R2 key", async () => {
    vi.mocked(prisma.item.findFirst).mockResolvedValue(
      row("image", "users/user-1/abc.png") as never
    );

    const item = await getItemDetail("user-1", "item-1");

    expect(item).not.toHaveProperty("fileUrl");
    expect(JSON.stringify(item)).not.toContain("users/user-1");
    expect(item).toMatchObject({
      downloadUrl: "/api/items/item-1/download",
      thumbnailUrl: "/api/items/item-1/download?inline=1",
      fileName: "diagram.png",
      tags: ["design"],
      collections: [{ id: "col-1", name: "Docs" }],
    });
  });

  it("has no file URLs for items without a file", async () => {
    vi.mocked(prisma.item.findFirst).mockResolvedValue(row("note", null) as never);
    expect(await getItemDetail("user-1", "item-1")).toMatchObject({
      downloadUrl: null,
      thumbnailUrl: null,
    });
  });
});

describe("setItemFavorite", () => {
  it("changes only the favorite state of the user's own item, not updatedAt", async () => {
    vi.mocked(prisma.$executeRaw).mockResolvedValue(1);
    expect(await setItemFavorite("user-1", "item-1", true)).toBe(true);

    const [strings, ...values] = vi.mocked(prisma.$executeRaw).mock.calls[0]! as unknown as [
      TemplateStringsArray,
      ...unknown[],
    ];
    const sql = strings.join("?");
    expect(sql).toContain('UPDATE "Item" SET "isFavorite" = ?');
    expect(sql).toContain('WHERE "id" = ? AND "userId" = ?');
    expect(sql).not.toContain("updatedAt");
    expect(values).toEqual([true, "item-1", "user-1"]);
  });

  it("returns false when the item is missing or someone else's", async () => {
    vi.mocked(prisma.$executeRaw).mockResolvedValue(0);
    expect(await setItemFavorite("user-1", "item-1", false)).toBe(false);
  });
});

describe("setItemPinned", () => {
  it("changes only the pinned state of the user's own item, not updatedAt", async () => {
    vi.mocked(prisma.$executeRaw).mockResolvedValue(1);
    expect(await setItemPinned("user-1", "item-1", true)).toBe(true);

    const [strings, ...values] = vi.mocked(prisma.$executeRaw).mock.calls[0]! as unknown as [
      TemplateStringsArray,
      ...unknown[],
    ];
    const sql = strings.join("?");
    expect(sql).toContain('UPDATE "Item" SET "isPinned" = ?');
    expect(sql).toContain('WHERE "id" = ? AND "userId" = ?');
    expect(sql).not.toContain("updatedAt");
    expect(values).toEqual([true, "item-1", "user-1"]);
  });

  it("returns false when the item is missing or someone else's", async () => {
    vi.mocked(prisma.$executeRaw).mockResolvedValue(0);
    expect(await setItemPinned("user-1", "item-1", false)).toBe(false);
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";

// Prisma is mocked, so these tests check the query shape without touching the database.
vi.mock("@/lib/prisma", () => ({
  prisma: {
    item: {
      deleteMany: vi.fn(),
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    itemType: { findFirst: vi.fn() },
  },
}));

const { prisma } = await import("@/lib/prisma");
const {
  createFileItem,
  createItem,
  deleteItem,
  getItemDetail,
  getItemFile,
  getItemsByType,
  getUserFileKeys,
  updateItem,
} = await import("./items");
const { ItemFieldError } = await import("@/lib/items");

describe("updateItem", () => {
  const data = { title: "Docs", description: null, content: null, language: null, url: null, tags: [] };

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

describe("createFileItem", () => {
  const data = { typeName: "image" as const, title: "Diagram", description: null, tags: ["arch"] };
  const file = { key: "users/user-1/abc.png", name: "diagram.png", size: 1234 };

  beforeEach(() => {
    vi.mocked(prisma.itemType.findFirst).mockResolvedValue({ id: "type-image" } as never);
    vi.mocked(prisma.item.create).mockResolvedValue({ id: "item-1" } as never);
  });

  it("creates a file item with the stored file's key, name and size", async () => {
    const result = await createFileItem("user-1", data, file);
    const call = vi.mocked(prisma.item.create).mock.calls[0]![0];
    expect(call.data).toMatchObject({
      title: "Diagram",
      contentType: "FILE",
      fileUrl: "users/user-1/abc.png",
      fileName: "diagram.png",
      fileSize: 1234,
      userId: "user-1",
      typeId: "type-image",
    });
    expect(result).toEqual({ id: "item-1" });
  });

  it("throws when the system type is missing", async () => {
    vi.mocked(prisma.itemType.findFirst).mockResolvedValue(null);
    await expect(createFileItem("user-1", data, file)).rejects.toThrow('System item type "image" is missing');
    expect(prisma.item.create).not.toHaveBeenCalled();
  });
});

describe("getItemFile", () => {
  it("only finds the user's file items", async () => {
    vi.mocked(prisma.item.findFirst).mockResolvedValue(null);
    await getItemFile("user-1", "item-1");
    expect(prisma.item.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "item-1", userId: "user-1", contentType: "FILE" } })
    );
  });

  it("returns the key and name", async () => {
    vi.mocked(prisma.item.findFirst).mockResolvedValue({
      fileUrl: "users/user-1/a.pdf",
      fileName: "spec.pdf",
    } as never);
    expect(await getItemFile("user-1", "item-1")).toEqual({ key: "users/user-1/a.pdf", name: "spec.pdf" });
  });

  it("returns null when the item has no stored file", async () => {
    vi.mocked(prisma.item.findFirst).mockResolvedValue({ fileUrl: null, fileName: null } as never);
    expect(await getItemFile("user-1", "item-1")).toBeNull();
  });
});

describe("getUserFileKeys", () => {
  it("returns the keys of the user's items with files", async () => {
    vi.mocked(prisma.item.findMany).mockResolvedValue([
      { fileUrl: "users/user-1/a.png" },
      { fileUrl: "users/user-1/b.pdf" },
    ] as never);
    expect(await getUserFileKeys("user-1")).toEqual(["users/user-1/a.png", "users/user-1/b.pdf"]);
    expect(prisma.item.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user-1", fileUrl: { not: null } } })
    );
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
  };

  beforeEach(() => {
    vi.mocked(prisma.itemType.findFirst).mockResolvedValue({ id: "type-1" } as never);
    vi.mocked(prisma.item.create).mockResolvedValue({ id: "item-1" } as never);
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

  it("throws when the system type is missing", async () => {
    vi.mocked(prisma.itemType.findFirst).mockResolvedValue(null);
    await expect(createItem("user-1", data)).rejects.toThrow('System item type "snippet" is missing');
    expect(prisma.item.create).not.toHaveBeenCalled();
  });
});

describe("getItemsByType", () => {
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

    await getItemsByType("user-1", "type-image");

    expect(prisma.item.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user-1", typeId: "type-image" },
        orderBy: { createdAt: "desc" },
      })
    );
  });

  it("adds a thumbnail URL for inline images only and drops the file key", async () => {
    vi.mocked(prisma.item.findMany).mockResolvedValue([
      row("a", "image", "users/user-1/a.png"),
      row("b", "image", "users/user-1/b.svg"),
    ] as never);

    const [png, svg] = await getItemsByType("user-1", "type-image");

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

    const [withFile, withoutFile] = await getItemsByType("user-1", "type-file");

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

    const [text, file] = await getItemsByType("user-1", "type-snippet");

    expect(text.copyText).toBe("a content");
    expect(text).not.toHaveProperty("content");
    expect(text).not.toHaveProperty("contentType");
    expect(file.copyText).toBeNull();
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

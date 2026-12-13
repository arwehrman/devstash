import { beforeEach, describe, expect, it, vi } from "vitest";

// Prisma is mocked, so these tests check the query shape without touching the database.
vi.mock("@/lib/prisma", () => ({
  prisma: {
    item: { deleteMany: vi.fn(), create: vi.fn() },
    itemType: { findFirst: vi.fn() },
  },
}));

const { prisma } = await import("@/lib/prisma");
const { createItem, deleteItem } = await import("./items");

describe("deleteItem", () => {
  beforeEach(() => {
    vi.mocked(prisma.item.deleteMany).mockResolvedValue({ count: 1 });
  });

  it("only deletes the item when it belongs to the user", async () => {
    await deleteItem("user-1", "item-1");
    expect(prisma.item.deleteMany).toHaveBeenCalledWith({
      where: { id: "item-1", userId: "user-1" },
    });
  });

  it("returns true when the item was deleted", async () => {
    expect(await deleteItem("user-1", "item-1")).toBe(true);
  });

  it("returns false when nothing matched (missing or someone else's item)", async () => {
    vi.mocked(prisma.item.deleteMany).mockResolvedValue({ count: 0 });
    expect(await deleteItem("user-1", "item-1")).toBe(false);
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

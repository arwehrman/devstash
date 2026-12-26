import { beforeEach, describe, expect, it, vi } from "vitest";

// Prisma is mocked, so these tests check the query shape without touching the database.
vi.mock("@/lib/prisma", () => ({
  prisma: {
    item: { count: vi.fn(), create: vi.fn(), findFirst: vi.fn(), findMany: vi.fn() },
    itemType: { findFirst: vi.fn() },
    collection: { count: vi.fn() },
    $queryRaw: vi.fn(),
    $transaction: vi.fn(),
  },
}));

const { prisma } = await import("@/lib/prisma");
const { ItemFieldError } = await import("@/lib/items");
const { PlanLimitError } = await import("@/lib/plan-limits");
const { createFileItem, getItemFile, getUserFileKeys } = await import("./item-files");

describe("createFileItem", () => {
  const data = {
    typeName: "image" as const,
    title: "Diagram",
    description: null,
    tags: ["arch"],
    collectionIds: ["col-1"],
  };
  const file = { key: "users/user-1/abc.png", name: "diagram.png", size: 1234 };

  beforeEach(() => {
    vi.mocked(prisma.itemType.findFirst).mockResolvedValue({ id: "type-image" } as never);
    vi.mocked(prisma.item.create).mockResolvedValue({ id: "item-1" } as never);
    vi.mocked(prisma.collection.count).mockResolvedValue(1);
    vi.mocked(prisma.item.count).mockResolvedValue(0);
    vi.mocked(prisma.$transaction).mockImplementation(((run: (tx: typeof prisma) => unknown) =>
      run(prisma)) as never);
    vi.mocked(prisma.$queryRaw).mockResolvedValue([{ isPro: false }]);
  });

  it("doesn't create a file item on Free", async () => {
    await expect(createFileItem("user-1", { ...data, typeName: "file" }, file)).rejects.toThrow(PlanLimitError);
    expect(prisma.item.create).not.toHaveBeenCalled();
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
      collections: { create: [{ collectionId: "col-1" }] },
    });
    expect(result).toEqual({ id: "item-1" });
  });

  it("rejects a collection that isn't the user's", async () => {
    vi.mocked(prisma.collection.count).mockResolvedValue(0);
    await expect(createFileItem("user-1", data, file)).rejects.toThrow(ItemFieldError);
    expect(prisma.item.create).not.toHaveBeenCalled();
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

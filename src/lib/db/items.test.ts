import { beforeEach, describe, expect, it, vi } from "vitest";

// Prisma is mocked, so these tests check the query shape without touching the database.
vi.mock("@/lib/prisma", () => ({ prisma: { item: { deleteMany: vi.fn() } } }));

const { prisma } = await import("@/lib/prisma");
const { deleteItem } = await import("./items");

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

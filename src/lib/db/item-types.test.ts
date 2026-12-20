import { describe, expect, it, vi } from "vitest";

// Prisma is mocked, so these tests check the query shape without touching the database.
vi.mock("@/lib/prisma", () => ({
  prisma: { itemType: { findFirst: vi.fn(), findMany: vi.fn() } },
}));

const { prisma } = await import("@/lib/prisma");
const { getSystemItemTypes, requireSystemItemType } = await import("./item-types");

const SNIPPET = { id: "type-1", name: "snippet", icon: "Code", color: "#3b82f6" };

describe("requireSystemItemType", () => {
  it("returns the system type with that name", async () => {
    vi.mocked(prisma.itemType.findFirst).mockResolvedValue(SNIPPET as never);
    expect(await requireSystemItemType("snippet")).toEqual(SNIPPET);
    expect(prisma.itemType.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isSystem: true, name: "snippet" } })
    );
  });

  it("throws when the system type is missing", async () => {
    vi.mocked(prisma.itemType.findFirst).mockResolvedValue(null);
    await expect(requireSystemItemType("snippet")).rejects.toThrow(
      'System item type "snippet" is missing'
    );
  });
});

describe("getSystemItemTypes", () => {
  it("returns the user's counts in the sidebar's order", async () => {
    vi.mocked(prisma.itemType.findMany).mockResolvedValue([
      { id: "t-link", name: "link", icon: "Link", color: null, _count: { items: 2 } },
      { id: "t-snippet", name: "snippet", icon: "Code", color: null, _count: { items: 5 } },
      { id: "t-note", name: "note", icon: "StickyNote", color: null, _count: { items: 0 } },
    ] as never);

    const types = await getSystemItemTypes("user-1");

    expect(types.map(({ name, count }) => [name, count])).toEqual([
      ["snippet", 5],
      ["note", 0],
      ["link", 2],
    ]);
  });
});

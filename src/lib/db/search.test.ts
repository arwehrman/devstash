import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: { $queryRaw: vi.fn() } }));

const { prisma } = await import("@/lib/prisma");
const { getSearchItems } = await import("./search");

describe("getSearchItems", () => {
  it("loads the user's items with their type and a one-line content preview", async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValue([
      {
        id: "item-1",
        title: "useDebounce",
        isFavorite: true,
        isPinned: false,
        typeId: "type-1",
        typeName: "snippet",
        typeIcon: "Code",
        typeColor: "#3b82f6",
        preview: "function debounce() {\n  return  1;\n}\n",
      },
    ]);

    expect(await getSearchItems("user-1")).toEqual([
      {
        id: "item-1",
        title: "useDebounce",
        isFavorite: true,
        isPinned: false,
        type: { id: "type-1", name: "snippet", icon: "Code", color: "#3b82f6" },
        contentPreview: "function debounce() { return 1; }",
      },
    ]);
  });

  it("scopes the query to the user", async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValue([]);
    await getSearchItems("user-1");
    const [strings, ...values] = vi.mocked(prisma.$queryRaw).mock.calls[0]! as unknown as [
      TemplateStringsArray,
      ...unknown[],
    ];
    const userIdIndex = strings.findIndex((part) => part.trimEnd().endsWith('i."userId" ='));
    expect(values[userIdIndex]).toBe("user-1");
  });
});

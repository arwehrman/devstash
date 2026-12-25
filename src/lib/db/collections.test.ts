import { describe, expect, it, vi } from "vitest";

// Prisma is mocked, so these tests check the query shape without touching the database.
vi.mock("@/lib/prisma", () => ({ prisma: { collection: { create: vi.fn() } } }));

const { prisma } = await import("@/lib/prisma");
const { createCollection } = await import("./collections");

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

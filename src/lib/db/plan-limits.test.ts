import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    item: { count: vi.fn() },
    collection: { count: vi.fn() },
    $transaction: vi.fn(),
  },
}));

const { prisma } = await import("@/lib/prisma");
const { PlanLimitError } = await import("@/lib/plan-limits");
const { createCollectionWithinPlan, createItemWithinPlan, getUsageCounts, requireItemAllowed } =
  await import("./plan-limits");

const tx = { $queryRaw: vi.fn(), item: { count: vi.fn() }, collection: { count: vi.fn() } };
const create = vi.fn();

function mockPlan(isPro: boolean, count: number) {
  tx.$queryRaw.mockResolvedValue([{ isPro }]);
  tx.item.count.mockResolvedValue(count);
  tx.collection.count.mockResolvedValue(count);
}

beforeEach(() => {
  vi.mocked(prisma.$transaction).mockImplementation(((run: (client: typeof tx) => unknown) =>
    run(tx)) as never);
  create.mockResolvedValue({ id: "new-1" });
});

describe("createItemWithinPlan", () => {
  it("locks the user before counting, then creates in the same transaction", async () => {
    mockPlan(false, 49);
    expect(await createItemWithinPlan("user-1", "image", create)).toEqual({ id: "new-1" });
    expect(tx.$queryRaw.mock.calls[0]![0].join("?")).toContain("FOR NO KEY UPDATE");
    expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      tx.item.count.mock.invocationCallOrder[0]!
    );
    expect(tx.item.count).toHaveBeenCalledWith({ where: { userId: "user-1" } });
    expect(create).toHaveBeenCalledWith(tx);
  });

  it.each([
    ["snippet", 50],
    ["image", 50],
    ["file", 0],
  ])("rejects a Free user's %s with %i items", async (typeName, count) => {
    mockPlan(false, count);
    await expect(createItemWithinPlan("user-1", typeName, create)).rejects.toThrow(PlanLimitError);
    expect(create).not.toHaveBeenCalled();
  });

  it("lets Pro users add files past the limit", async () => {
    mockPlan(true, 500);
    await createItemWithinPlan("user-1", "file", create);
    expect(create).toHaveBeenCalled();
  });

  it("throws when the account no longer exists", async () => {
    tx.$queryRaw.mockResolvedValue([]);
    await expect(createItemWithinPlan("user-1", "note", create)).rejects.toThrow(
      "User no longer exists"
    );
  });
});

describe("createCollectionWithinPlan", () => {
  it.each([
    [false, 9, true],
    [false, 10, false],
    [false, 11, false],
    [true, 11, true],
  ])("isPro %s with %i collections: allowed %s", async (isPro, count, allowed) => {
    mockPlan(isPro, count);
    const result = createCollectionWithinPlan("user-1", create);
    if (allowed) await expect(result).resolves.toEqual({ id: "new-1" });
    else await expect(result).rejects.toThrow(PlanLimitError);
    expect(create).toHaveBeenCalledTimes(allowed ? 1 : 0);
  });
});

describe("requireItemAllowed", () => {
  it.each([
    [false, "file", 0, false],
    [false, "image", 49, true],
    [false, "image", 50, false],
    [true, "file", 500, true],
  ])("isPro %s, %s with %i items: allowed %s", async (isPro, typeName, count, allowed) => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({ isPro } as never);
    vi.mocked(prisma.item.count).mockResolvedValue(count);
    const result = requireItemAllowed("user-1", typeName);
    if (allowed) await expect(result).resolves.toBeUndefined();
    else await expect(result).rejects.toThrow(PlanLimitError);
  });
});

describe("getUsageCounts", () => {
  it("counts the user's items and collections", async () => {
    vi.mocked(prisma.item.count).mockResolvedValue(18);
    vi.mocked(prisma.collection.count).mockResolvedValue(2);
    expect(await getUsageCounts("user-1")).toEqual({ itemCount: 18, collectionCount: 2 });
    expect(prisma.item.count).toHaveBeenCalledWith({ where: { userId: "user-1" } });
  });
});

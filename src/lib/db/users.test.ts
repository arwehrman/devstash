import { beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_EDITOR_PREFERENCES } from "@/lib/editor-preferences";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: vi.fn() }, $queryRaw: vi.fn() },
}));

const { auth } = await import("@/auth");
const { prisma } = await import("@/lib/prisma");
const { getCurrentUser, updateEditorPreferences } = await import("@/lib/db/users");

describe("getCurrentUser", () => {
  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
  });

  it("returns default editor preferences when none are stored, and never the password hash or Stripe ids", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      id: "user-1",
      password: "hash",
      isPro: true,
      stripeCustomerId: "cus_1",
      stripeSubscriptionId: null,
      editorPreferences: null,
    } as never);
    expect(await getCurrentUser()).toEqual({
      id: "user-1",
      hasPassword: true,
      isPro: true,
      hasStripeCustomer: true,
      hasSubscription: false,
      editorPreferences: DEFAULT_EDITOR_PREFERENCES,
    });
  });
});

describe("updateEditorPreferences", () => {
  it("sends only the changes for the given user and returns the merged preferences", async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValue([
      { editorPreferences: { fontSize: 16, theme: "monokai" } },
    ]);
    expect(await updateEditorPreferences("user-1", { fontSize: 16 })).toEqual({
      ...DEFAULT_EDITOR_PREFERENCES,
      fontSize: 16,
      theme: "monokai",
    });
    const [, ...values] = vi.mocked(prisma.$queryRaw).mock.calls[0];
    expect(values).toEqual(['{"fontSize":16}', "user-1"]);
  });

  it("returns null when the account no longer exists", async () => {
    vi.mocked(prisma.$queryRaw).mockResolvedValue([]);
    expect(await updateEditorPreferences("user-1", { fontSize: 16 })).toBeNull();
  });
});

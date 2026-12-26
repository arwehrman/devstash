import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: { user: { findUnique: vi.fn(), update: vi.fn() }, $transaction: vi.fn() },
}));
vi.mock("@/lib/stripe", () => ({ getBillingConfig: vi.fn() }));

const { prisma } = await import("@/lib/prisma");
const { getBillingConfig } = await import("@/lib/stripe");
const { cancelBilling, createCheckoutUrl, createPortalUrl, handleStripeEvent, syncSubscription } =
  await import("@/lib/billing");

const stripe = {
  customers: { create: vi.fn() },
  subscriptions: { list: vi.fn(), cancel: vi.fn() },
  checkout: { sessions: { list: vi.fn(), expire: vi.fn(), create: vi.fn() } },
  billingPortal: { sessions: { create: vi.fn() } },
};
const tx = { $queryRaw: vi.fn(), user: { update: vi.fn() } };

function mockUser(user: object | null) {
  vi.mocked(prisma.user.findUnique).mockResolvedValue(user as never);
}

function mockSubscriptions(...statuses: string[]) {
  stripe.subscriptions.list.mockResolvedValue({
    data: statuses.map((status) => ({ id: `sub_${status}`, status })),
  });
}

beforeEach(() => {
  vi.stubEnv("APP_URL", "https://app.test");
  vi.mocked(getBillingConfig).mockReturnValue({
    stripe,
    webhookSecret: "whsec_1",
    prices: { monthly: "price_m", yearly: "price_y" },
  } as never);
  vi.mocked(prisma.$transaction).mockImplementation(((run: (client: typeof tx) => unknown) =>
    run(tx)) as never);
  tx.$queryRaw.mockResolvedValue([{ id: "user-1" }]);
  mockUser({ email: "a@b.co", isPro: false, stripeCustomerId: "cus_1" });
  mockSubscriptions();
  stripe.customers.create.mockResolvedValue({ id: "cus_new" });
  stripe.checkout.sessions.list.mockResolvedValue({ data: [] });
  stripe.checkout.sessions.create.mockResolvedValue({ url: "https://checkout.test" });
  stripe.billingPortal.sessions.create.mockResolvedValue({ url: "https://portal.test" });
});

describe("createCheckoutUrl", () => {
  it.each([
    ["monthly", "price_m"],
    ["yearly", "price_y"],
  ] as const)("opens a %s checkout for the user's customer", async (interval, price) => {
    expect(await createCheckoutUrl("user-1", interval)).toBe("https://checkout.test");
    expect(stripe.customers.create).not.toHaveBeenCalled();
    expect(stripe.checkout.sessions.create).toHaveBeenCalledWith({
      mode: "subscription",
      customer: "cus_1",
      client_reference_id: "user-1",
      line_items: [{ price, quantity: 1 }],
      success_url: "https://app.test/settings?checkout=success",
      cancel_url: "https://app.test/settings?checkout=canceled",
    });
  });

  it("creates and stores one customer on the first checkout", async () => {
    mockUser({ email: "a@b.co", isPro: false, stripeCustomerId: null });
    await createCheckoutUrl("user-1", "monthly");
    expect(stripe.customers.create).toHaveBeenCalledWith(
      { email: "a@b.co", metadata: { userId: "user-1" } },
      { idempotencyKey: "create-customer-user-1" }
    );
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { stripeCustomerId: "cus_new" },
    });
  });

  it("expires checkouts left open in other tabs", async () => {
    stripe.checkout.sessions.list.mockResolvedValue({ data: [{ id: "cs_old" }] });
    await createCheckoutUrl("user-1", "monthly");
    expect(stripe.checkout.sessions.expire).toHaveBeenCalledWith("cs_old");
  });

  it("rejects a Pro user", async () => {
    mockUser({ email: "a@b.co", isPro: true, stripeCustomerId: "cus_1" });
    await expect(createCheckoutUrl("user-1", "monthly")).rejects.toThrow(
      "You already have a subscription."
    );
    expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
  });

  it.each(["active", "unpaid"])(
    "rejects and syncs when Stripe already has an %s subscription",
    async (status) => {
      mockSubscriptions(status);
      await expect(createCheckoutUrl("user-1", "monthly")).rejects.toThrow(
        "You already have a subscription."
      );
      expect(tx.user.update).toHaveBeenCalled();
      expect(stripe.checkout.sessions.create).not.toHaveBeenCalled();
    }
  );

  it("returns null when the account no longer exists", async () => {
    mockUser(null);
    expect(await createCheckoutUrl("user-1", "monthly")).toBeNull();
  });

  it("says billing isn't available with placeholder keys", async () => {
    vi.mocked(getBillingConfig).mockReturnValue(null);
    await expect(createCheckoutUrl("user-1", "monthly")).rejects.toThrow(
      "Billing isn't available yet"
    );
  });
});

describe("createPortalUrl", () => {
  it("opens the portal for the user's customer", async () => {
    expect(await createPortalUrl("user-1")).toBe("https://portal.test");
    expect(stripe.billingPortal.sessions.create).toHaveBeenCalledWith({
      customer: "cus_1",
      return_url: "https://app.test/settings",
    });
  });

  it("rejects a user without a customer", async () => {
    mockUser({ stripeCustomerId: null });
    await expect(createPortalUrl("user-1")).rejects.toThrow(
      "You don't have a subscription to manage."
    );
  });
});

describe("syncSubscription", () => {
  it.each([
    [["active"], true, "sub_active"],
    [["trialing"], true, "sub_trialing"],
    [["past_due"], true, "sub_past_due"],
    [["unpaid"], false, "sub_unpaid"],
    [["paused"], false, "sub_paused"],
    [["incomplete"], false, null],
    [["incomplete_expired"], false, null],
    [[], false, null],
    [["unpaid", "active"], true, "sub_active"],
  ])("stores the plan for subscriptions %j", async (statuses, isPro, stripeSubscriptionId) => {
    mockSubscriptions(...statuses);
    await syncSubscription("cus_1");
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { isPro, stripeSubscriptionId },
    });
  });

  it("does nothing when no user has the customer", async () => {
    tx.$queryRaw.mockResolvedValue([]);
    await syncSubscription("cus_gone");
    expect(stripe.subscriptions.list).not.toHaveBeenCalled();
    expect(tx.user.update).not.toHaveBeenCalled();
  });
});

describe("handleStripeEvent", () => {
  it("uses Stripe's current state, not the event's", async () => {
    // A late "updated" event says active, but the subscription has since been canceled.
    mockSubscriptions();
    await handleStripeEvent({
      type: "customer.subscription.updated",
      data: { object: { customer: "cus_1", status: "active" } },
    } as never);
    expect(tx.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { isPro: false, stripeSubscriptionId: null },
    });
  });

  it("syncs a completed checkout, with an expanded customer too", async () => {
    mockSubscriptions("active");
    await handleStripeEvent({
      type: "checkout.session.completed",
      data: { object: { customer: { id: "cus_1" } } },
    } as never);
    expect(stripe.subscriptions.list).toHaveBeenCalledWith({ customer: "cus_1", limit: 100 });
  });

  it("ignores other events and sessions without a customer", async () => {
    await handleStripeEvent({
      type: "invoice.paid",
      data: { object: { customer: "cus_1" } },
    } as never);
    await handleStripeEvent({
      type: "checkout.session.completed",
      data: { object: { customer: null } },
    } as never);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});

describe("cancelBilling", () => {
  it("expires open checkouts, then cancels every subscription that can still charge", async () => {
    stripe.checkout.sessions.list.mockResolvedValue({ data: [{ id: "cs_1" }] });
    mockSubscriptions("active", "unpaid", "incomplete", "incomplete_expired");
    await cancelBilling("cus_1");
    expect(stripe.checkout.sessions.expire).toHaveBeenCalledWith("cs_1");
    expect(stripe.subscriptions.cancel.mock.calls).toEqual([
      ["sub_active"],
      ["sub_unpaid"],
      ["sub_incomplete"],
    ]);
  });

  it("throws when a cancel fails", async () => {
    mockSubscriptions("active");
    stripe.subscriptions.cancel.mockRejectedValue(new Error("stripe down"));
    await expect(cancelBilling("cus_1")).rejects.toThrow("stripe down");
  });
});

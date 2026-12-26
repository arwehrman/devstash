import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
// BillingError stays real, since the actions check for it.
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/billing", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/billing")>()),
  createCheckoutUrl: vi.fn(),
  createPortalUrl: vi.fn(),
}));

const { auth } = await import("@/auth");
const { BillingError, createCheckoutUrl, createPortalUrl } = await import("@/lib/billing");
const { openBillingPortal, startCheckout } = await import("./billing");

const SIGNED_OUT = {
  success: false,
  data: null,
  error: "Your session has ended. Please sign in again.",
};

beforeEach(() => {
  vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
});

describe("startCheckout", () => {
  it("returns the checkout URL for the signed-in user", async () => {
    vi.mocked(createCheckoutUrl).mockResolvedValue("https://checkout.test");
    expect(await startCheckout("yearly")).toEqual({
      success: true,
      data: "https://checkout.test",
      error: null,
    });
    expect(createCheckoutUrl).toHaveBeenCalledWith("user-1", "yearly");
  });

  it("rejects an unknown plan", async () => {
    expect((await startCheckout("price_other")).error).toBe("Choose a plan");
    expect(createCheckoutUrl).not.toHaveBeenCalled();
  });
});

describe.each([
  ["startCheckout", () => startCheckout("monthly"), createCheckoutUrl],
  ["openBillingPortal", () => openBillingPortal(), createPortalUrl],
])("%s", (_name, run, query) => {
  it("requires a signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await run()).toEqual(SIGNED_OUT);
    expect(query).not.toHaveBeenCalled();
  });

  it("asks to sign in again when the account no longer exists", async () => {
    vi.mocked(query).mockResolvedValue(null);
    expect(await run()).toEqual(SIGNED_OUT);
  });

  it("shows a billing error's own message", async () => {
    vi.mocked(query).mockRejectedValue(new BillingError("Not available"));
    expect((await run()).error).toBe("Not available");
  });

  it("hides other errors", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(query).mockRejectedValue(new Error("Invalid API Key"));
    expect((await run()).error).toBe("Something went wrong. Please try again.");
  });
});

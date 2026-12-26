import { beforeEach, describe, expect, it, vi } from "vitest";

// Server actions are tested with auth, Prisma and bcrypt mocked, so no database or session is needed.
vi.mock("@/auth", () => ({ auth: vi.fn(), signOut: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
    verificationToken: { deleteMany: vi.fn() },
    item: { deleteMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock("@/lib/password", () => ({ hashPassword: vi.fn(), verifyPassword: vi.fn() }));
vi.mock("@/lib/db/item-files", () => ({ getUserFileKeys: vi.fn() }));
vi.mock("@/lib/billing", () => ({ cancelBilling: vi.fn() }));
vi.mock("@/lib/r2", () => ({ deleteR2ObjectsQuietly: vi.fn() }));
// Only the Redis check is mocked; the message helper is the real one.
vi.mock("@/lib/rate-limit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/rate-limit")>()),
  checkRateLimit: vi.fn(),
}));

const { auth, signOut } = await import("@/auth");
const { prisma } = await import("@/lib/prisma");
const { hashPassword, verifyPassword } = await import("@/lib/password");
const { getUserFileKeys } = await import("@/lib/db/item-files");
const { cancelBilling } = await import("@/lib/billing");
const { deleteR2ObjectsQuietly } = await import("@/lib/r2");
const { checkRateLimit } = await import("@/lib/rate-limit");
const { changePassword, deleteAccount } = await import("./profile");

const EMPTY_STATE = { success: false, data: null, error: null };

function passwordForm(values: Record<string, string>) {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) formData.set(key, value);
  return formData;
}

const validForm = () =>
  passwordForm({
    currentPassword: "old password",
    password: "new password",
    confirmPassword: "new password",
  });

describe("changePassword", () => {
  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      email: "ada@example.com",
      password: "stored-hash",
    } as never);
    vi.mocked(verifyPassword).mockResolvedValue(true);
    vi.mocked(hashPassword).mockResolvedValue("new-hash");
    vi.mocked(prisma.$transaction).mockResolvedValue([] as never);
    vi.mocked(checkRateLimit).mockResolvedValue({ success: true, remaining: 4, reset: 0 });
  });

  it("checks the rate limit for the user before the current password", async () => {
    await changePassword(EMPTY_STATE, validForm());
    expect(checkRateLimit).toHaveBeenCalledWith("changePassword", "user-1");
  });

  it("stops without checking the password when over the rate limit", async () => {
    vi.mocked(checkRateLimit).mockResolvedValue({
      success: false,
      remaining: 0,
      reset: Date.now() + 10 * 60 * 1000,
    });
    const result = await changePassword(EMPTY_STATE, validForm());
    expect(result).toEqual({
      success: false,
      data: null,
      error: "Too many attempts. Please try again in 10 minutes.",
    });
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(verifyPassword).not.toHaveBeenCalled();
  });

  it("requires a signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    const result = await changePassword(EMPTY_STATE, validForm());
    expect(result.error).toBe("Your session has ended. Please sign in again.");
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("returns the first validation error", async () => {
    const form = passwordForm({
      currentPassword: "old password",
      password: "new password",
      confirmPassword: "different",
    });
    const result = await changePassword(EMPTY_STATE, form);
    expect(result).toEqual({ success: false, data: null, error: "Passwords do not match" });
  });

  it("rejects accounts without a password", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      email: "ada@example.com",
      password: null,
    } as never);
    const result = await changePassword(EMPTY_STATE, validForm());
    expect(result.error).toBe("This account doesn't use a password.");
  });

  it("rejects an incorrect current password", async () => {
    vi.mocked(verifyPassword).mockResolvedValue(false);
    const result = await changePassword(EMPTY_STATE, validForm());
    expect(result.error).toBe("Current password is incorrect");
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("updates the password and clears pending reset links", async () => {
    const result = await changePassword(EMPTY_STATE, validForm());
    expect(result).toEqual({ success: true, data: null, error: null });
    expect(prisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { password: "new-hash" },
    });
    expect(prisma.verificationToken.deleteMany).toHaveBeenCalledWith({
      where: { identifier: "password-reset:ada@example.com" },
    });
  });

  it("returns a generic error when the database fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(prisma.$transaction).mockRejectedValue(new Error("db down"));
    const result = await changePassword(EMPTY_STATE, validForm());
    expect(result.error).toBe("Something went wrong. Please try again.");
  });
});

describe("deleteAccount", () => {
  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      email: "a@b.co",
      stripeCustomerId: null,
    } as never);
    vi.mocked(getUserFileKeys).mockResolvedValue(["users/user-1/a.png"]);
    vi.mocked(prisma.$transaction).mockResolvedValue([] as never);
  });

  it("requires a signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    const result = await deleteAccount();
    expect(result.error).toBe("Your session has ended. Please sign in again.");
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("deletes the user's uploaded files after deleting the account, then signs out", async () => {
    await deleteAccount();
    expect(getUserFileKeys).toHaveBeenCalledWith("user-1");
    expect(deleteR2ObjectsQuietly).toHaveBeenCalledWith(["users/user-1/a.png"]);
    expect(vi.mocked(prisma.$transaction).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(deleteR2ObjectsQuietly).mock.invocationCallOrder[0]!
    );
    expect(signOut).toHaveBeenCalledWith({ redirectTo: "/sign-in?deleted=1" });
  });

  it("doesn't contact Stripe for a user who never started a checkout", async () => {
    await deleteAccount();
    expect(cancelBilling).not.toHaveBeenCalled();
  });

  it("cancels the subscription before deleting the account", async () => {
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      email: "a@b.co",
      stripeCustomerId: "cus_1",
    } as never);
    await deleteAccount();
    expect(cancelBilling).toHaveBeenCalledWith("cus_1");
    expect(vi.mocked(cancelBilling).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(prisma.$transaction).mock.invocationCallOrder[0]!
    );
  });

  it("keeps the account when the subscription can't be canceled", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(prisma.user.findUnique).mockResolvedValue({
      email: "a@b.co",
      stripeCustomerId: "cus_1",
    } as never);
    vi.mocked(cancelBilling).mockRejectedValue(new Error("stripe down"));
    const result = await deleteAccount();
    expect(result.error).toBe(
      "Couldn't cancel your subscription, so your account wasn't deleted. Please try again."
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });

  it("keeps the files when the account delete fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(prisma.$transaction).mockRejectedValue(new Error("db down"));
    const result = await deleteAccount();
    expect(result.error).toBe("Something went wrong. Please try again.");
    expect(deleteR2ObjectsQuietly).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });
});

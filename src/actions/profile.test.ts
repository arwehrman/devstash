import { beforeEach, describe, expect, it, vi } from "vitest";

// Server actions are tested with auth, Prisma and bcrypt mocked, so no database or session is needed.
vi.mock("@/auth", () => ({ auth: vi.fn(), signOut: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: vi.fn(), update: vi.fn() },
    verificationToken: { deleteMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock("@/lib/password", () => ({ hashPassword: vi.fn(), verifyPassword: vi.fn() }));

const { auth } = await import("@/auth");
const { prisma } = await import("@/lib/prisma");
const { hashPassword, verifyPassword } = await import("@/lib/password");
const { changePassword } = await import("./profile");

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

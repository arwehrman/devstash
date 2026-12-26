import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/users", () => ({ getCurrentUser: vi.fn() }));
vi.mock("next/navigation", () => ({
  // The real redirect() also stops the caller by throwing.
  redirect: vi.fn((path: string) => {
    throw new Error(`redirect:${path}`);
  }),
}));

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/db/users";
import { requireUser } from "@/lib/require-user";

describe("requireUser", () => {
  it("returns the signed-in user", async () => {
    const user = { id: "user-1" };
    vi.mocked(getCurrentUser).mockResolvedValue(user as never);
    expect(await requireUser()).toBe(user);
    expect(redirect).not.toHaveBeenCalled();
  });

  it("redirects to sign-in without a user", async () => {
    vi.mocked(getCurrentUser).mockResolvedValue(null);
    await expect(requireUser()).rejects.toThrow("redirect:/sign-in");
  });
});

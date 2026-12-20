import { describe, expect, it, vi } from "vitest";

vi.mock("@/auth", () => ({ auth: vi.fn() }));

import { auth } from "@/auth";
import { getSessionUserId } from "@/lib/session";

describe("getSessionUserId", () => {
  it("returns the user id from the session", async () => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    expect(await getSessionUserId()).toBe("user-1");
  });

  it("returns null when signed out", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await getSessionUserId()).toBeNull();
  });

  it("returns null when the session has no user id", async () => {
    vi.mocked(auth).mockResolvedValue({ user: {}, expires: "" } as never);
    expect(await getSessionUserId()).toBeNull();
  });
});

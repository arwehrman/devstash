import { beforeEach, describe, expect, it, vi } from "vitest";

import type { EditorPreferences } from "@/lib/editor-preferences";

vi.mock("@/auth", () => ({ auth: vi.fn() }));
vi.mock("@/lib/db/users", () => ({ updateEditorPreferences: vi.fn() }));

const { auth } = await import("@/auth");
const { updateEditorPreferences: updateQuery } = await import("@/lib/db/users");
const { updateEditorPreferences } = await import("./editor-preferences");

const input = { fontSize: 16 };
const saved: EditorPreferences = {
  fontSize: 16,
  tabSize: 4,
  wordWrap: false,
  minimap: true,
  theme: "monokai",
};
const failure = (error: string) => ({ success: false, data: null, error });

describe("updateEditorPreferences", () => {
  beforeEach(() => {
    vi.mocked(auth).mockResolvedValue({ user: { id: "user-1" }, expires: "" } as never);
    vi.mocked(updateQuery).mockResolvedValue(saved);
  });

  it("requires a signed-in user", async () => {
    vi.mocked(auth).mockResolvedValue(null as never);
    expect(await updateEditorPreferences(input)).toEqual(
      failure("Your session has ended. Please sign in again.")
    );
    expect(updateQuery).not.toHaveBeenCalled();
  });

  it("returns the first validation error", async () => {
    expect(await updateEditorPreferences({ ...input, theme: "light" })).toEqual(
      failure("Choose a theme from the list")
    );
    expect(updateQuery).not.toHaveBeenCalled();
  });

  it("saves only the changed setting for the signed-in user and returns all of them", async () => {
    expect(await updateEditorPreferences({ ...input, userId: "user-2", isPro: true })).toEqual({
      success: true,
      data: saved,
      error: null,
    });
    expect(updateQuery).toHaveBeenCalledWith("user-1", input);
  });

  it("asks to sign in again when the account no longer exists", async () => {
    vi.mocked(updateQuery).mockResolvedValue(null);
    expect(await updateEditorPreferences(input)).toEqual(
      failure("Your session has ended. Please sign in again.")
    );
  });

  it("returns a generic error when the query throws", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(updateQuery).mockRejectedValue(new Error("db down"));
    expect(await updateEditorPreferences(input)).toEqual(
      failure("Something went wrong. Please try again.")
    );
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { postJson } from "./post-json";

const UNREACHABLE = {
  success: false,
  data: null,
  error: "Could not reach the server. Please try again.",
};

describe("postJson", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("posts the body as JSON and returns the result", async () => {
    const result = { success: true, data: null, error: null };
    fetchMock.mockResolvedValue(Response.json(result));

    expect(await postJson("/api/test", { email: "a@b.co" })).toEqual(result);
    expect(fetchMock).toHaveBeenCalledWith("/api/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: '{"email":"a@b.co"}',
    });
  });

  it("returns the server's message for an error status", async () => {
    const result = { success: false, data: null, error: "Email taken" };
    fetchMock.mockResolvedValue(Response.json(result, { status: 409 }));
    expect(await postJson("/api/test", {})).toEqual(result);
  });

  it("returns a failed result when the server can't be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await postJson("/api/test", {})).toEqual(UNREACHABLE);
  });

  it("returns a failed result when the response isn't JSON", async () => {
    fetchMock.mockResolvedValue(new Response("<html>", { status: 502 }));
    expect(await postJson("/api/test", {})).toEqual(UNREACHABLE);
  });
});

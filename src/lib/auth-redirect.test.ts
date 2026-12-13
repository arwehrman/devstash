import { describe, expect, it } from "vitest";
import { DEFAULT_REDIRECT, getAuthErrorMessage, getSafeCallbackUrl } from "./auth-redirect";

describe("getSafeCallbackUrl", () => {
  it("keeps same-site paths", () => {
    expect(getSafeCallbackUrl("/items/snippets?page=2")).toBe("/items/snippets?page=2");
  });

  it.each([
    ["a non-string", undefined],
    ["an absolute URL", "https://evil.example/dashboard"],
    ["a protocol-relative URL", "//evil.example"],
    ["a backslash URL", "/\\evil.example"],
    ["a relative path", "dashboard"],
  ])("falls back to the default for %s", (_label, value) => {
    expect(getSafeCallbackUrl(value)).toBe(DEFAULT_REDIRECT);
  });
});

describe("getAuthErrorMessage", () => {
  it("returns null when there is no error", () => {
    expect(getAuthErrorMessage(undefined)).toBeNull();
    expect(getAuthErrorMessage("")).toBeNull();
  });

  it("maps known Auth.js error codes", () => {
    expect(getAuthErrorMessage("AccessDenied")).toBe("Access was denied. Please try again.");
  });

  it("uses a generic message for unknown codes", () => {
    expect(getAuthErrorMessage("Configuration")).toBe("Sign in failed. Please try again.");
  });
});

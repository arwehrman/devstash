import { describe, expect, it } from "vitest";

import { CODE_EDITOR_MAX_HEIGHT, clampEditorHeight, getMonacoLanguage } from "@/lib/code-editor";

describe("getMonacoLanguage", () => {
  it("maps common aliases to Monaco language ids", () => {
    expect(getMonacoLanguage("ts")).toBe("typescript");
    expect(getMonacoLanguage("bash")).toBe("shell");
    expect(getMonacoLanguage("yml")).toBe("yaml");
  });

  it("ignores case and surrounding spaces", () => {
    expect(getMonacoLanguage("  TSX ")).toBe("typescript");
  });

  it("passes through names it doesn't map", () => {
    expect(getMonacoLanguage("python")).toBe("python");
    expect(getMonacoLanguage("Elixir")).toBe("elixir");
  });

  it("uses the fallback when the language is blank", () => {
    expect(getMonacoLanguage(null)).toBe("plaintext");
    expect(getMonacoLanguage("   ", "shell")).toBe("shell");
  });
});

describe("clampEditorHeight", () => {
  it("keeps heights between the minimum and the max", () => {
    expect(clampEditorHeight(10, 42)).toBe(42);
    expect(clampEditorHeight(200, 42)).toBe(200);
    expect(clampEditorHeight(5000, 42)).toBe(CODE_EDITOR_MAX_HEIGHT);
  });

  it("rounds fractional heights up", () => {
    expect(clampEditorHeight(100.2, 42)).toBe(101);
  });
});

import { describe, expect, it } from "vitest";

import { getEditorLineHeight } from "@/lib/editor-preferences";

describe("getEditorLineHeight", () => {
  it("scales with the font size in whole pixels", () => {
    expect(getEditorLineHeight(12)).toBe(18);
    expect(getEditorLineHeight(13)).toBe(20);
    expect(getEditorLineHeight(18)).toBe(27);
  });
});

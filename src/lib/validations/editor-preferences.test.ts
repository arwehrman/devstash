import { describe, expect, it } from "vitest";

import { DEFAULT_EDITOR_PREFERENCES } from "@/lib/editor-preferences";
import {
  EDITOR_PREFERENCES_SCHEMA,
  UPDATE_EDITOR_PREFERENCES_SCHEMA,
  parseEditorPreferences,
} from "@/lib/validations/editor-preferences";

const custom = { fontSize: 16, tabSize: 4, wordWrap: false, minimap: true, theme: "monokai" };

describe("EDITOR_PREFERENCES_SCHEMA", () => {
  it("accepts listed values and drops unknown keys", () => {
    expect(EDITOR_PREFERENCES_SCHEMA.parse({ ...custom, extra: 1 })).toEqual(custom);
  });

  it.each([
    ["fontSize", 15],
    ["fontSize", "16"],
    ["tabSize", 3],
    ["wordWrap", "on"],
    ["minimap", null],
    ["theme", "light"],
  ])("rejects %s: %j", (field, value) => {
    expect(EDITOR_PREFERENCES_SCHEMA.safeParse({ ...custom, [field]: value }).success).toBe(false);
  });

  it("requires every field", () => {
    expect(EDITOR_PREFERENCES_SCHEMA.safeParse({ fontSize: 16 }).success).toBe(false);
  });
});

describe("UPDATE_EDITOR_PREFERENCES_SCHEMA", () => {
  it("keeps only the given settings, without filling in defaults", () => {
    expect(UPDATE_EDITOR_PREFERENCES_SCHEMA.parse({ minimap: true, extra: 1 })).toEqual({
      minimap: true,
    });
  });

  it("rejects invalid values and empty changes", () => {
    expect(UPDATE_EDITOR_PREFERENCES_SCHEMA.safeParse({ tabSize: 3 }).success).toBe(false);
    expect(UPDATE_EDITOR_PREFERENCES_SCHEMA.safeParse({}).success).toBe(false);
    expect(UPDATE_EDITOR_PREFERENCES_SCHEMA.safeParse({ extra: 1 }).success).toBe(false);
  });
});

describe("parseEditorPreferences", () => {
  it("returns stored preferences", () => {
    expect(parseEditorPreferences(custom)).toEqual(custom);
  });

  it.each([null, undefined, "monokai", [1]])("returns the defaults for %j", (value) => {
    expect(parseEditorPreferences(value)).toEqual(DEFAULT_EDITOR_PREFERENCES);
  });

  it("replaces only missing or invalid fields with their defaults", () => {
    expect(parseEditorPreferences({ fontSize: 18, theme: "removed-theme" })).toEqual({
      ...DEFAULT_EDITOR_PREFERENCES,
      fontSize: 18,
    });
  });
});

import { z } from "zod";

import {
  DEFAULT_EDITOR_PREFERENCES,
  EDITOR_FONT_SIZES,
  EDITOR_TAB_SIZES,
  EDITOR_THEMES,
  type EditorPreferences,
} from "@/lib/editor-preferences";

export const EDITOR_PREFERENCES_SCHEMA = z.object({
  fontSize: z.literal(EDITOR_FONT_SIZES, "Choose a font size from the list"),
  tabSize: z.literal(EDITOR_TAB_SIZES, "Choose a tab size from the list"),
  wordWrap: z.boolean("Word wrap must be on or off"),
  minimap: z.boolean("Minimap must be on or off"),
  theme: z.enum(EDITOR_THEMES, "Choose a theme from the list"),
});

// A save sends only what changed, so an outdated tab can't restore its old values for the rest.
export const UPDATE_EDITOR_PREFERENCES_SCHEMA = EDITOR_PREFERENCES_SCHEMA.partial().refine(
  (changes) => Object.keys(changes).length > 0,
  "Nothing to save"
);

const { shape } = EDITOR_PREFERENCES_SCHEMA;

// Falls back per field, so one missing or outdated setting doesn't reset the others.
const STORED_EDITOR_PREFERENCES_SCHEMA = z
  .object({
    fontSize: shape.fontSize.catch(DEFAULT_EDITOR_PREFERENCES.fontSize),
    tabSize: shape.tabSize.catch(DEFAULT_EDITOR_PREFERENCES.tabSize),
    wordWrap: shape.wordWrap.catch(DEFAULT_EDITOR_PREFERENCES.wordWrap),
    minimap: shape.minimap.catch(DEFAULT_EDITOR_PREFERENCES.minimap),
    theme: shape.theme.catch(DEFAULT_EDITOR_PREFERENCES.theme),
  })
  .catch(DEFAULT_EDITOR_PREFERENCES);

// Reads the User.editorPreferences JSON column, which is null until the first change.
export function parseEditorPreferences(value: unknown): EditorPreferences {
  return STORED_EDITOR_PREFERENCES_SCHEMA.parse(value);
}

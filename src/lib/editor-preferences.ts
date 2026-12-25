export const EDITOR_FONT_SIZES = [12, 13, 14, 16, 18] as const;
export const EDITOR_TAB_SIZES = [2, 4, 8] as const;
export const EDITOR_THEMES = ["vs-dark", "monokai", "github-dark"] as const;

export type EditorTheme = (typeof EDITOR_THEMES)[number];

export interface EditorPreferences {
  fontSize: (typeof EDITOR_FONT_SIZES)[number];
  tabSize: (typeof EDITOR_TAB_SIZES)[number];
  wordWrap: boolean;
  minimap: boolean;
  theme: EditorTheme;
}

export const DEFAULT_EDITOR_PREFERENCES: EditorPreferences = {
  fontSize: 12,
  tabSize: 2,
  wordWrap: true,
  minimap: false,
  theme: "vs-dark",
};

// Line height in pixels, in proportion to the font size.
export function getEditorLineHeight(fontSize: number) {
  return Math.round(fontSize * 1.5);
}

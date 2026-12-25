import type { BeforeMount } from "@monaco-editor/react";

import type { EditorTheme } from "@/lib/editor-preferences";

type ThemeData = Parameters<Parameters<BeforeMount>[0]["editor"]["defineTheme"]>[1];

const SCROLLBAR_COLORS = {
  "scrollbar.shadow": "#00000000",
  "scrollbarSlider.background": "#ffffff1a",
  "scrollbarSlider.hoverBackground": "#ffffff2e",
  "scrollbarSlider.activeBackground": "#ffffff40",
};

const THEMES: Record<EditorTheme, ThemeData> = {
  // Matches the app's dark palette. #171717 is the dark --card color (oklch 0.205), which the editor's wrapper uses as bg-card.
  "vs-dark": {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      ...SCROLLBAR_COLORS,
      "editor.background": "#171717",
      "editor.lineHighlightBackground": "#ffffff08",
      "editor.lineHighlightBorder": "#00000000",
      "editorLineNumber.foreground": "#525252",
      "editorLineNumber.activeForeground": "#a3a3a3",
      "editorGutter.background": "#171717",
    },
  },
  monokai: {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "", foreground: "f8f8f2" },
      { token: "comment", foreground: "88846f" },
      { token: "string", foreground: "e6db74" },
      { token: "number", foreground: "ae81ff" },
      { token: "constant", foreground: "ae81ff" },
      { token: "regexp", foreground: "e6db74" },
      { token: "keyword", foreground: "f92672" },
      { token: "operator", foreground: "f92672" },
      { token: "tag", foreground: "f92672" },
      { token: "type", foreground: "66d9ef", fontStyle: "italic" },
      { token: "attribute.name", foreground: "a6e22e" },
      { token: "attribute.value", foreground: "e6db74" },
      { token: "variable", foreground: "f8f8f2" },
      { token: "delimiter", foreground: "f8f8f2" },
      { token: "string.key.json", foreground: "66d9ef" },
      { token: "string.value.json", foreground: "e6db74" },
    ],
    colors: {
      ...SCROLLBAR_COLORS,
      "editor.background": "#272822",
      "editor.foreground": "#f8f8f2",
      "editor.selectionBackground": "#878b9180",
      "editor.lineHighlightBackground": "#3e3d32",
      "editor.lineHighlightBorder": "#00000000",
      "editorCursor.foreground": "#f8f8f0",
      "editorLineNumber.foreground": "#90908a",
      "editorLineNumber.activeForeground": "#c2c2bf",
      "editorGutter.background": "#272822",
    },
  },
  "github-dark": {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "", foreground: "e6edf3" },
      { token: "comment", foreground: "8b949e" },
      { token: "string", foreground: "a5d6ff" },
      { token: "number", foreground: "79c0ff" },
      { token: "constant", foreground: "79c0ff" },
      { token: "regexp", foreground: "7ee787" },
      { token: "keyword", foreground: "ff7b72" },
      { token: "operator", foreground: "ff7b72" },
      { token: "tag", foreground: "7ee787" },
      { token: "type", foreground: "ffa657" },
      { token: "attribute.name", foreground: "79c0ff" },
      { token: "attribute.value", foreground: "a5d6ff" },
      { token: "variable", foreground: "ffa657" },
      { token: "delimiter", foreground: "e6edf3" },
      { token: "string.key.json", foreground: "7ee787" },
      { token: "string.value.json", foreground: "a5d6ff" },
    ],
    colors: {
      ...SCROLLBAR_COLORS,
      "editor.background": "#0d1117",
      "editor.foreground": "#e6edf3",
      "editor.selectionBackground": "#264f78",
      "editor.lineHighlightBackground": "#6e76811a",
      "editor.lineHighlightBorder": "#00000000",
      "editorCursor.foreground": "#2f81f7",
      "editorLineNumber.foreground": "#6e7681",
      "editorLineNumber.activeForeground": "#e6edf3",
      "editorGutter.background": "#0d1117",
    },
  },
};

// Prefixed so "vs-dark" doesn't replace Monaco's built-in theme, which all three build on.
export function getMonacoThemeName(theme: EditorTheme) {
  return `devstash-${theme}`;
}

export const defineEditorThemes: BeforeMount = (monaco) => {
  for (const theme of Object.keys(THEMES) as EditorTheme[]) {
    monaco.editor.defineTheme(getMonacoThemeName(theme), THEMES[theme]);
  }
};

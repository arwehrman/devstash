// Common names and file extensions people type, mapped to Monaco language ids.
const LANGUAGE_ALIASES: Record<string, string> = {
  bash: "shell",
  sh: "shell",
  zsh: "shell",
  shell: "shell",
  console: "shell",
  terminal: "shell",
  ps: "powershell",
  ps1: "powershell",
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  node: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  rb: "ruby",
  rs: "rust",
  golang: "go",
  kt: "kotlin",
  cs: "csharp",
  "c#": "csharp",
  "c++": "cpp",
  yml: "yaml",
  md: "markdown",
  htm: "html",
  postgres: "sql",
  postgresql: "sql",
  psql: "sql",
  mysql: "mysql",
  docker: "dockerfile",
  text: "plaintext",
  txt: "plaintext",
};

// The Monaco language id for an item's free-text language. Unknown names are passed through,
// since Monaco shows plain text for ids it doesn't know. Blank falls back to the given default.
export function getMonacoLanguage(language: string | null | undefined, fallback = "plaintext") {
  const name = language?.trim().toLowerCase();
  if (!name) return fallback;
  return LANGUAGE_ALIASES[name] ?? name;
}

// The editor grows with its content, between these heights in pixels.
export const CODE_EDITOR_MAX_HEIGHT = 400;

export function clampEditorHeight(contentHeight: number, minHeight: number) {
  return Math.min(Math.max(Math.ceil(contentHeight), minHeight), CODE_EDITOR_MAX_HEIGHT);
}

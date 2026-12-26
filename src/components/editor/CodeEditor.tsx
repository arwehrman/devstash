"use client";

import { useState } from "react";
import Editor, { type BeforeMount, type OnMount } from "@monaco-editor/react";

import { CopyButton } from "@/components/editor/CopyButton";
import { useEditorPreferences } from "@/components/editor/EditorPreferencesContext";
import { defineEditorThemes, getMonacoThemeName } from "@/components/editor/monaco-themes";
import { clampEditorHeight, getMonacoLanguage } from "@/lib/code-editor";
import { getEditorLineHeight } from "@/lib/editor-preferences";
import { cn } from "@/lib/utils";

const PADDING = 12;
// Edit mode starts taller than one line so there's room to type.
const EDIT_MIN_HEIGHT = 160;

// Snippets are checked on their own, without their project or its packages, so valid imports,
// JSX and code fragments would be marked as errors. Highlighting isn't affected.
const DIAGNOSTICS_OFF = {
  noSemanticValidation: true,
  noSyntaxValidation: true,
  noSuggestionDiagnostics: true,
};

const configureMonaco: BeforeMount = (monaco) => {
  defineEditorThemes(monaco);
  monaco.typescript.typescriptDefaults.setDiagnosticsOptions(DIAGNOSTICS_OFF);
  monaco.typescript.javascriptDefaults.setDiagnosticsOptions(DIAGNOSTICS_OFF);
};

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  language?: string | null;
  // Monaco language used when no language is set, e.g. "shell" for commands.
  fallbackLanguage?: string;
  readOnly?: boolean;
  ariaLabel?: string;
  className?: string;
}

// Monaco code editor with a macOS-style window header, the language and a copy button.
// Grows with its content up to CODE_EDITOR_MAX_HEIGHT, then scrolls.
export function CodeEditor({
  value,
  onChange,
  language,
  fallbackLanguage = "plaintext",
  readOnly = false,
  ariaLabel = "Code editor",
  className,
}: CodeEditorProps) {
  const { preferences } = useEditorPreferences();
  const lineHeight = getEditorLineHeight(preferences.fontSize);
  // Read-only editors can shrink to a single line.
  const minHeight = readOnly ? lineHeight + PADDING * 2 : EDIT_MIN_HEIGHT;
  // Estimate from the line count so the editor doesn't jump when Monaco finishes loading.
  const [contentHeight, setContentHeight] = useState(
    () => value.split("\n").length * lineHeight + PADDING * 2
  );
  const monacoLanguage = getMonacoLanguage(language, fallbackLanguage);
  const languageLabel = language?.trim() || (monacoLanguage === "plaintext" ? "text" : monacoLanguage);

  const handleMount: OnMount = (editor) => {
    const updateHeight = () => setContentHeight(editor.getContentHeight());
    editor.onDidContentSizeChange(updateHeight);
    updateHeight();
  };

  return (
    <div className={cn("overflow-hidden rounded-lg border bg-card", className)}>
      <div className="flex items-center gap-3 border-b bg-muted/40 py-1.5 pr-1.5 pl-3 pointer-coarse:py-2 pointer-coarse:pr-2">
        <div className="flex gap-1.5" aria-hidden="true">
          <span className="size-3 rounded-full bg-[#ff5f57]" />
          <span className="size-3 rounded-full bg-[#febc2e]" />
          <span className="size-3 rounded-full bg-[#28c840]" />
        </div>
        <span className="ml-auto font-mono text-xs text-muted-foreground">{languageLabel}</span>
        <CopyButton text={value} />
      </div>
      <Editor
        height={clampEditorHeight(contentHeight, minHeight)}
        value={value}
        language={monacoLanguage}
        theme={getMonacoThemeName(preferences.theme)}
        beforeMount={configureMonaco}
        onMount={handleMount}
        onChange={(next) => onChange?.(next ?? "")}
        loading={<div className="size-full animate-pulse bg-muted/30" />}
        options={{
          readOnly,
          domReadOnly: readOnly,
          ariaLabel,
          fontSize: preferences.fontSize,
          lineHeight,
          tabSize: preferences.tabSize,
          // Otherwise Monaco guesses the tab size from the content and ignores the preference.
          detectIndentation: false,
          wordWrap: preferences.wordWrap ? "on" : "off",
          fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
          padding: { top: PADDING, bottom: PADDING },
          minimap: { enabled: preferences.minimap },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          lineNumbersMinChars: 3,
          folding: false,
          glyphMargin: false,
          overviewRulerLanes: 0,
          hideCursorInOverviewRuler: true,
          renderLineHighlight: readOnly ? "none" : "line",
          contextmenu: false,
          // No suggestion popups: Escape would close the surrounding dialog or drawer.
          quickSuggestions: false,
          suggestOnTriggerCharacters: false,
          wordBasedSuggestions: "off",
          parameterHints: { enabled: false },
          scrollbar: {
            verticalScrollbarSize: 8,
            horizontalScrollbarSize: 8,
            useShadows: false,
            // Let the page or drawer scroll once the editor reaches its top or bottom.
            alwaysConsumeMouseWheel: false,
          },
        }}
      />
    </div>
  );
}

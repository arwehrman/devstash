"use client";

import { useEffect, useRef, useState } from "react";
import Editor, { type BeforeMount, type OnMount } from "@monaco-editor/react";
import { Check, Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { clampEditorHeight, getMonacoLanguage } from "@/lib/code-editor";
import { cn } from "@/lib/utils";

const THEME_NAME = "devstash-dark";
const LINE_HEIGHT = 18;
const PADDING = 12;
// Read-only editors fit a single line; edit mode starts taller so there's room to type.
const READ_ONLY_MIN_HEIGHT = LINE_HEIGHT + PADDING * 2;
const EDIT_MIN_HEIGHT = 160;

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

// Matches the app's dark palette. #171717 is the dark --card color (oklch 0.205), which the wrapper uses as bg-card.
const defineTheme: BeforeMount = (monaco) => {
  monaco.editor.defineTheme(THEME_NAME, {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#171717",
      "editor.lineHighlightBackground": "#ffffff08",
      "editor.lineHighlightBorder": "#00000000",
      "editorLineNumber.foreground": "#525252",
      "editorLineNumber.activeForeground": "#a3a3a3",
      "editorGutter.background": "#171717",
      "scrollbar.shadow": "#00000000",
      "scrollbarSlider.background": "#ffffff1a",
      "scrollbarSlider.hoverBackground": "#ffffff2e",
      "scrollbarSlider.activeBackground": "#ffffff40",
    },
  });
};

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
  const minHeight = readOnly ? READ_ONLY_MIN_HEIGHT : EDIT_MIN_HEIGHT;
  // Estimate from the line count so the editor doesn't jump when Monaco finishes loading.
  const [height, setHeight] = useState(() =>
    clampEditorHeight(value.split("\n").length * LINE_HEIGHT + PADDING * 2, minHeight)
  );
  const monacoLanguage = getMonacoLanguage(language, fallbackLanguage);
  const languageLabel = language?.trim() || (monacoLanguage === "plaintext" ? "text" : monacoLanguage);

  const handleMount: OnMount = (editor) => {
    const updateHeight = () => setHeight(clampEditorHeight(editor.getContentHeight(), minHeight));
    editor.onDidContentSizeChange(updateHeight);
    updateHeight();
  };

  return (
    <div className={cn("overflow-hidden rounded-lg border bg-card", className)}>
      <div className="flex items-center gap-3 border-b bg-muted/40 py-1.5 pr-1.5 pl-3">
        <div className="flex gap-1.5" aria-hidden="true">
          <span className="size-3 rounded-full bg-[#ff5f57]" />
          <span className="size-3 rounded-full bg-[#febc2e]" />
          <span className="size-3 rounded-full bg-[#28c840]" />
        </div>
        <span className="ml-auto font-mono text-xs text-muted-foreground">{languageLabel}</span>
        <CopyButton text={value} />
      </div>
      <Editor
        height={height}
        value={value}
        language={monacoLanguage}
        theme={THEME_NAME}
        beforeMount={defineTheme}
        onMount={handleMount}
        onChange={(next) => onChange?.(next ?? "")}
        loading={<div className="size-full animate-pulse bg-muted/30" />}
        options={{
          readOnly,
          domReadOnly: readOnly,
          ariaLabel,
          fontSize: 12,
          lineHeight: LINE_HEIGHT,
          fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
          padding: { top: PADDING, bottom: PADDING },
          minimap: { enabled: false },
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

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      onClick={handleCopy}
      disabled={!text}
      aria-label={copied ? "Copied" : "Copy code"}
      title={copied ? "Copied" : "Copy code"}
    >
      {copied ? <Check /> : <Copy />}
    </Button>
  );
}

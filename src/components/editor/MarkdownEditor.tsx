"use client";

import { useId, useState, type KeyboardEvent } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { CopyButton } from "@/components/editor/CopyButton";
import { cn } from "@/lib/utils";

type MarkdownTab = "write" | "preview";

const TABS: { value: MarkdownTab; label: string }[] = [
  { value: "write", label: "Write" },
  { value: "preview", label: "Preview" },
];

const REMARK_PLUGINS = [remarkGfm];

// Links leave the app, so open them in a new tab without passing the opener or referrer.
const MARKDOWN_COMPONENTS: Components = {
  a: ({ href, title, children }) => (
    <a href={href} title={title} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
};

interface MarkdownEditorProps {
  value: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
  // Put on the textarea so a form label can point at it.
  id?: string;
  ariaLabel?: string;
  className?: string;
}

// Markdown editor with Write/Preview tabs and a copy button, styled to match CodeEditor.
// Read-only shows only the preview. Grows with its content up to 400px, then scrolls.
export function MarkdownEditor({
  value,
  onChange,
  readOnly = false,
  id,
  ariaLabel = "Markdown editor",
  className,
}: MarkdownEditorProps) {
  const [tab, setTab] = useState<MarkdownTab>("write");
  const baseId = useId();
  const activeTab = readOnly ? "preview" : tab;
  const panelId = `${baseId}-panel`;

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = tab === "write" ? "preview" : "write";
    setTab(next);
    document.getElementById(`${baseId}-tab-${next}`)?.focus();
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-lg border bg-card",
        !readOnly && "focus-within:border-ring focus-within:ring-2 focus-within:ring-ring",
        className
      )}
    >
      <div className="flex items-center gap-1 border-b bg-muted/40 py-1.5 pr-1.5 pl-1.5 pointer-coarse:py-2 pointer-coarse:pr-2">
        {readOnly ? (
          <span className="px-2 text-xs font-medium text-foreground">Preview</span>
        ) : (
          <div role="tablist" aria-label={`${ariaLabel} mode`} className="flex gap-1">
            {TABS.map(({ value: tabValue, label }) => {
              const selected = tab === tabValue;
              return (
                <button
                  key={tabValue}
                  id={`${baseId}-tab-${tabValue}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={panelId}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setTab(tabValue)}
                  onKeyDown={handleTabKeyDown}
                  className={cn(
                    "relative rounded-md px-2 py-0.5 text-xs pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-2.5 font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected
                      ? "bg-background text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
        <span className="ml-auto font-mono text-xs text-muted-foreground">markdown</span>
        <CopyButton text={value} label="Copy markdown" />
      </div>

      <div
        id={panelId}
        role={readOnly ? "region" : "tabpanel"}
        aria-label={readOnly ? ariaLabel : undefined}
        aria-labelledby={readOnly ? undefined : `${baseId}-tab-${activeTab}`}
      >
        {activeTab === "write" ? (
          <textarea
            id={id}
            value={value}
            onChange={(event) => onChange?.(event.target.value)}
            aria-label={id ? undefined : ariaLabel}
            spellCheck={false}
            className="block field-sizing-content min-h-40 max-h-[400px] w-full resize-none bg-transparent px-4 py-3 font-mono text-xs leading-relaxed outline-none placeholder:text-muted-foreground"
            placeholder="Write in Markdown…"
          />
        ) : (
          <MarkdownPreview value={value} minHeight={!readOnly} />
        )}
      </div>
    </div>
  );
}

function MarkdownPreview({ value, minHeight }: { value: string; minHeight: boolean }) {
  return (
    <div
      className={cn(
        "markdown-preview max-h-[400px] overflow-y-auto px-4 py-3 text-sm",
        // Keep the editor's height when switching tabs.
        minHeight && "min-h-40"
      )}
    >
      {value.trim() ? (
        <Markdown remarkPlugins={REMARK_PLUGINS} components={MARKDOWN_COMPONENTS}>
          {value}
        </Markdown>
      ) : (
        <p className="text-muted-foreground">Nothing to preview</p>
      )}
    </div>
  );
}

"use client";

import dynamic from "next/dynamic";

// The editors pull in the Monaco wrapper, react-markdown and remark-gfm. They're only
// shown in the item drawer and the New Item dialog, so they load on first use instead
// of with every page that has the dashboard shell.
function EditorPlaceholder() {
  return <div className="h-20 animate-pulse rounded-lg border bg-card" aria-hidden="true" />;
}

// Monaco needs the browser, so it's never server-rendered.
export const CodeEditor = dynamic(
  () => import("@/components/editor/CodeEditor").then((mod) => mod.CodeEditor),
  { ssr: false, loading: EditorPlaceholder }
);

export const MarkdownEditor = dynamic(
  () => import("@/components/editor/MarkdownEditor").then((mod) => mod.MarkdownEditor),
  { loading: EditorPlaceholder }
);

"use client";

import { useEffect, useRef, useState } from "react";

const COPIED_DURATION_MS = 2000;

// Copies text to the clipboard. `copied` is true for 2 seconds afterwards.
export function useCopyToClipboard() {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      // Restart the timer so a second click keeps "Copied" for the full 2 seconds.
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), COPIED_DURATION_MS);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  }

  return { copied, copy };
}

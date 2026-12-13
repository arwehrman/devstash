"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Check, Copy, Pencil, Pin, Star, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { getItemCopyText } from "@/lib/items";
import { cn } from "@/lib/utils";
import type { DashboardItem, ItemDetail } from "@/types/items";

interface ItemActionBarProps {
  item: DashboardItem;
  detail: ItemDetail | null;
  onEdit: () => void;
}

function clearCopiedTimer(ref: RefObject<ReturnType<typeof setTimeout> | null>) {
  if (ref.current) clearTimeout(ref.current);
  ref.current = null;
}

// Favorite, Pin and Delete show the item's state but aren't wired up yet.
export function ItemActionBar({ item, detail, onEdit }: ItemActionBarProps) {
  const [copied, setCopied] = useState(false);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyText = detail ? getItemCopyText(detail) : null;

  useEffect(() => () => clearCopiedTimer(copiedTimerRef), []);

  async function handleCopy() {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      setCopied(true);
      // Restart the timer so a second click keeps "Copied" for the full 2 seconds.
      clearCopiedTimer(copiedTimerRef);
      copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost"
        size="sm"
        disabled
        aria-pressed={item.isFavorite}
        className={cn(item.isFavorite && "text-yellow-400 disabled:opacity-100")}
      >
        <Star className={cn(item.isFavorite && "fill-yellow-400")} />
        Favorite
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled
        aria-pressed={item.isPinned}
        className={cn(item.isPinned && "disabled:opacity-100")}
      >
        <Pin className={cn(item.isPinned && "fill-current")} />
        {item.isPinned ? "Pinned" : "Pin"}
      </Button>
      <Button variant="ghost" size="sm" disabled={!copyText} onClick={handleCopy}>
        {copied ? <Check /> : <Copy />}
        {copied ? "Copied" : "Copy"}
      </Button>

      <div className="ml-auto flex items-center gap-1">
        {/* Editing needs the full item, so it waits for the detail fetch. */}
        <Button variant="ghost" size="sm" disabled={!detail} onClick={onEdit}>
          <Pencil />
          Edit
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          disabled
          className="text-destructive hover:text-destructive"
        >
          <Trash2 />
          <span className="sr-only">Delete</span>
        </Button>
      </div>
    </div>
  );
}

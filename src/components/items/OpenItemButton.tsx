"use client";

import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import { cn } from "@/lib/utils";
import type { ItemSummary } from "@/types/items";

interface OpenItemButtonProps {
  // Only the summary: everything passed here is serialized into the page for each card.
  item: ItemSummary;
  className?: string;
}

// Covers the whole card (its parent must be `relative`) so the card stays valid HTML.
export function OpenItemButton({ item, className }: OpenItemButtonProps) {
  const { openItem } = useItemDrawer();

  return (
    <button
      type="button"
      onClick={() => openItem(item)}
      className={cn(
        "absolute inset-0 cursor-pointer rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
    >
      <span className="sr-only">Open {item.title}</span>
    </button>
  );
}

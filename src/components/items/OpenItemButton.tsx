"use client";

import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import type { DashboardItem } from "@/types/items";

interface OpenItemButtonProps {
  item: DashboardItem;
}

// Covers the whole card (its parent must be `relative`) so the card stays valid HTML.
export function OpenItemButton({ item }: OpenItemButtonProps) {
  const { openItem } = useItemDrawer();

  return (
    <button
      type="button"
      onClick={() => openItem(item)}
      className="absolute inset-0 cursor-pointer rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="sr-only">Open {item.title}</span>
    </button>
  );
}

"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Check, Copy, Pencil, Pin, Star } from "lucide-react";
import { toast } from "sonner";

import { setItemFavorite, toggleItemPin } from "@/actions/items";
import { DeleteItemDialog } from "@/components/items/DeleteItemDialog";
import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import { Button } from "@/components/ui/button";
import { useFavoriteToggle } from "@/hooks/use-favorite-toggle";
import { useOptimisticToggle } from "@/hooks/use-optimistic-toggle";
import { getItemCopyText } from "@/lib/items";
import { cn } from "@/lib/utils";
import type { ItemDetail, ItemPreview } from "@/types/items";

interface ItemActionBarProps {
  item: ItemPreview;
  detail: ItemDetail | null;
  onEdit: () => void;
  onDeleted: (itemId: string) => void;
}

function clearCopiedTimer(ref: RefObject<ReturnType<typeof setTimeout> | null>) {
  if (ref.current) clearTimeout(ref.current);
  ref.current = null;
}

export function ItemActionBar({ item, detail, onEdit, onDeleted }: ItemActionBarProps) {
  const [copied, setCopied] = useState(false);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { syncFavorite, syncPinned } = useItemDrawer();
  const { isFavorite, toggleFavorite } = useFavoriteToggle({
    isFavorite: item.isFavorite,
    save: (next) => setItemFavorite(item.id, next),
    onSaved: (next) => syncFavorite(item.id, next),
  });
  const { value: isPinned, toggle: togglePin } = useOptimisticToggle({
    value: item.isPinned,
    save: (next) => toggleItemPin(item.id, next),
    failureMessage: "Couldn't update the pin.",
    onSaved: (next) => {
      syncPinned(item.id, next);
      toast.success(next ? "Item pinned" : "Item unpinned");
    },
  });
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
    // Tighter on phones, where it also uses the space under the Close button, so all five fit.
    <div className="flex flex-wrap items-center gap-1 max-sm:-mr-9 max-sm:gap-0.5">
      {/* Favorite and Pin wait for the detail fetch, which could otherwise bring back the old state. */}
      <Button
        variant="ghost"
        size="sm"
        disabled={!detail}
        onClick={toggleFavorite}
        aria-pressed={isFavorite}
        className={cn("max-sm:px-1.5", isFavorite && "text-yellow-400 hover:text-yellow-400 disabled:opacity-100")}
      >
        <Star className={cn(isFavorite && "fill-yellow-400")} />
        Favorite
      </Button>
      <Button
        variant="ghost"
        size="sm"
        disabled={!detail}
        onClick={togglePin}
        aria-pressed={isPinned}
        className={cn("max-sm:px-1.5", isPinned && "disabled:opacity-100")}
      >
        <Pin className={cn(isPinned && "fill-current")} />
        {isPinned ? "Pinned" : "Pin"}
      </Button>
      <Button variant="ghost" size="sm" className="max-sm:px-1.5" disabled={!copyText} onClick={handleCopy}>
        {copied ? <Check /> : <Copy />}
        {copied ? "Copied" : "Copy"}
      </Button>

      <div className="ml-auto flex items-center gap-1 max-sm:gap-0.5">
        {/* Editing needs the full item, so it waits for the detail fetch. */}
        <Button variant="ghost" size="sm" className="max-sm:px-1.5" disabled={!detail} onClick={onEdit}>
          <Pencil />
          Edit
        </Button>
        <DeleteItemDialog itemId={item.id} itemTitle={item.title} onDeleted={onDeleted} />
      </div>
    </div>
  );
}

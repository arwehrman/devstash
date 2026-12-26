"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import { SearchCommand } from "@/components/search/SearchCommand";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";
import { getCollectionHref } from "@/lib/dashboard";
import type { CollectionOption } from "@/types/collections";
import type { SearchItem } from "@/types/search";

interface GlobalSearchProps {
  items: SearchItem[];
  collections: CollectionOption[];
}

function isSearchShortcut(event: KeyboardEvent) {
  return (
    (event.metaKey || event.ctrlKey) &&
    !event.shiftKey &&
    !event.altKey &&
    event.key.toLowerCase() === "k"
  );
}

// The top bar's search box (a button that looks like an input) and the palette it opens.
export function GlobalSearch({ items, collections }: GlobalSearchProps) {
  const router = useRouter();
  const { openItem } = useItemDrawer();
  const [open, setOpen] = useState(false);
  const openedItemRef = useRef(false);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (!isSearchShortcut(event)) return;
      // Another dialog or the item drawer may hold unsaved edits, so it has to be closed first.
      if (!open && document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      event.preventDefault();
      // Holding the keys down repeats the event, which would open and close the palette in turn.
      if (!event.repeat) handleOpenChange(!open);
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  function handleOpenChange(next: boolean) {
    if (next) openedItemRef.current = false;
    setOpen(next);
  }

  function handleSelectItem(item: SearchItem) {
    openedItemRef.current = true;
    setOpen(false);
    openItem(item);
  }

  function handleSelectCollection(collection: CollectionOption) {
    setOpen(false);
    router.push(getCollectionHref(collection.id));
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger className="flex h-9 pointer-coarse:h-10 w-full max-w-md min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-input bg-transparent px-3 text-sm text-muted-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring dark:bg-input/30">
        <Search className="size-4 shrink-0" />
        <span className="truncate">Search...</span>
        <Kbd className="ml-auto">⌘K</Kbd>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        // The drawer takes the focus when an item was picked.
        finalFocus={() => !openedItemRef.current}
        className="top-[15%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">
          Search your items and collections
        </DialogDescription>
        <SearchCommand
          items={items}
          collections={collections}
          onSelectItem={handleSelectItem}
          onSelectCollection={handleSelectCollection}
        />
      </DialogContent>
    </Dialog>
  );
}

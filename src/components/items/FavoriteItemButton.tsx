"use client";

import { Star } from "lucide-react";

import { setItemFavorite } from "@/actions/items";
import { useItemDrawer } from "@/components/items/ItemDrawerProvider";
import { Button } from "@/components/ui/button";
import { useFavoriteToggle } from "@/hooks/use-favorite-toggle";
import { cn } from "@/lib/utils";

interface FavoriteItemButtonProps {
  itemId: string;
  itemTitle: string;
  isFavorite: boolean;
  className?: string;
}

// Star toggle on item cards and rows. It sits above the card's open button, so a click doesn't
// open the drawer.
export function FavoriteItemButton({
  itemId,
  itemTitle,
  isFavorite: savedFavorite,
  className,
}: FavoriteItemButtonProps) {
  const { syncFavorite } = useItemDrawer();
  const { isFavorite, toggleFavorite } = useFavoriteToggle({
    isFavorite: savedFavorite,
    save: (next) => setItemFavorite(itemId, next),
    // The drawer may have been opened while the save was still running.
    onSaved: (next) => syncFavorite(itemId, next),
  });

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      onClick={toggleFavorite}
      aria-pressed={isFavorite}
      aria-label={`Favorite ${itemTitle}`}
      title={isFavorite ? "Remove from favorites" : "Add to favorites"}
      className={cn(
        "relative z-10 size-7 shrink-0",
        isFavorite
          ? "text-yellow-400 hover:text-yellow-400"
          : "text-muted-foreground hover:text-foreground",
        className
      )}
    >
      <Star className={cn(isFavorite && "fill-yellow-400")} />
    </Button>
  );
}

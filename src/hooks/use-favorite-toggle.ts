"use client";

import { startTransition, useOptimistic } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { settleAction } from "@/lib/action-result";
import type { ActionResult } from "@/types/actions";

interface FavoriteToggleOptions {
  // The saved state.
  isFavorite: boolean;
  save: (isFavorite: boolean) => Promise<ActionResult<unknown>>;
  // For callers whose saved state isn't updated by a page refresh.
  onSaved?: (isFavorite: boolean) => void;
}

// Shows the new state right away and saves it. The optimistic state lasts until the refreshed
// page arrives; if the save fails, it falls back to the saved state.
export function useFavoriteToggle({ isFavorite, save, onSaved }: FavoriteToggleOptions) {
  const router = useRouter();
  const [optimisticFavorite, setOptimisticFavorite] = useOptimistic(isFavorite);

  function toggleFavorite() {
    const next = !optimisticFavorite;
    startTransition(async () => {
      setOptimisticFavorite(next);
      const result = await settleAction(save(next), "Couldn't update the favorite.");
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      onSaved?.(next);
      // Updates the cards, stats, sidebar and search data.
      router.refresh();
    });
  }

  return { isFavorite: optimisticFavorite, toggleFavorite };
}

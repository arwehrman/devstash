"use client";

import { useOptimisticToggle } from "@/hooks/use-optimistic-toggle";
import type { ActionResult } from "@/types/actions";

interface FavoriteToggleOptions {
  // The saved state.
  isFavorite: boolean;
  save: (isFavorite: boolean) => Promise<ActionResult<unknown>>;
  // For callers whose saved state isn't updated by a page refresh.
  onSaved?: (isFavorite: boolean) => void;
}

export function useFavoriteToggle({ isFavorite, save, onSaved }: FavoriteToggleOptions) {
  const { value, toggle } = useOptimisticToggle({
    value: isFavorite,
    save,
    failureMessage: "Couldn't update the favorite.",
    onSaved,
  });

  return { isFavorite: value, toggleFavorite: toggle };
}

"use client";

import { startTransition, useOptimistic } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { settleAction } from "@/lib/action-result";
import type { ActionResult } from "@/types/actions";

interface OptimisticToggleOptions {
  // The saved state.
  value: boolean;
  save: (value: boolean) => Promise<ActionResult<unknown>>;
  // Shown when the request itself fails, e.g. offline or signed out.
  failureMessage: string;
  // For callers whose saved state isn't updated by a page refresh.
  onSaved?: (value: boolean) => void;
}

// Shows the new state right away and saves it. The optimistic state lasts until the refreshed
// page arrives; if the save fails, it falls back to the saved state.
export function useOptimisticToggle({
  value,
  save,
  failureMessage,
  onSaved,
}: OptimisticToggleOptions) {
  const router = useRouter();
  const [optimisticValue, setOptimisticValue] = useOptimistic(value);

  function toggle() {
    const next = !optimisticValue;
    startTransition(async () => {
      setOptimisticValue(next);
      const result = await settleAction(save(next), failureMessage);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      onSaved?.(next);
      // Updates the cards, stats, sidebar and search data.
      router.refresh();
    });
  }

  return { value: optimisticValue, toggle };
}

"use client";

import { useState } from "react";
import { toast } from "sonner";

import { settleAction } from "@/lib/action-result";
import type { ActionResult } from "@/types/actions";

// Error state for a form or dialog that calls a server action. A failure is kept in `error`
// for an inline message and also shown as a toast.
export function useActionError() {
  const [error, setError] = useState<string | null>(null);

  // Returns the result, or null when the call failed. `failureMessage` says what failed,
  // e.g. "Couldn't save the item."
  async function run<T>(
    call: Promise<ActionResult<T>>,
    failureMessage: string
  ): Promise<ActionResult<T> | null> {
    const result = await settleAction(call, failureMessage);
    if (result.success) return result;

    const message = result.error ?? failureMessage;
    setError(message);
    toast.error(message);
    return null;
  }

  // Call this before startTransition: inside it, the old error stays until the action ends.
  function clearError() {
    setError(null);
  }

  return { error, clearError, run };
}

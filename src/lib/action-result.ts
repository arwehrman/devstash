import { unstable_rethrow } from "next/navigation";

import type { ActionResult } from "@/types/actions";

// Messages shared by server actions, API routes and forms.
export const GENERIC_ERROR = "Something went wrong. Please try again.";
export const SIGNED_OUT_ERROR = "Your session has ended. Please sign in again.";

// A failed action result with no data.
export function actionError<T = null>(error: string): ActionResult<T> {
  return { success: false, data: null, error };
}

// Browser-side wrapper for a server action call. The call itself throws when the server can't
// be reached, or when the proxy redirects a signed-out request to sign-in. Uncaught, that
// replaces the whole page with an error, so turn it into a failed result.
// `message` says what failed, e.g. "Couldn't save the item."
export async function settleAction<T>(
  call: Promise<ActionResult<T>>,
  message: string
): Promise<ActionResult<T>> {
  try {
    return await call;
  } catch (error) {
    // An action that ends in redirect() also throws here; Next.js has to handle that one.
    unstable_rethrow(error);
    return actionError(`${message} Try again, or sign in again if your session has ended.`);
  }
}

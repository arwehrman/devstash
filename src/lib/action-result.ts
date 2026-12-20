import type { ActionResult } from "@/types/actions";

// A failed action result with no data.
export function actionError<T = null>(error: string): ActionResult<T> {
  return { success: false, data: null, error };
}

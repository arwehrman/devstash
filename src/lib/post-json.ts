import { actionError } from "@/lib/action-result";
import type { ActionResult } from "@/types/actions";

const UNREACHABLE_ERROR = "Could not reach the server. Please try again.";

// Browser-side POST to one of our API routes. Error statuses also carry { success, data, error },
// so their body is returned as is. Never throws: no connection, or a response that isn't JSON,
// becomes a failed result.
export async function postJson(url: string, body: unknown): Promise<ActionResult> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return (await response.json()) as ActionResult;
  } catch {
    return actionError(UNREACHABLE_ERROR);
  }
}

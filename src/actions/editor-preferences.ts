"use server";

import { actionError } from "@/lib/action-result";
import { updateEditorPreferences as updateEditorPreferencesQuery } from "@/lib/db/users";
import type { EditorPreferences } from "@/lib/editor-preferences";
import { getSessionUserId } from "@/lib/session";
import { UPDATE_EDITOR_PREFERENCES_SCHEMA } from "@/lib/validations/editor-preferences";
import { getFirstIssueMessage } from "@/lib/validations/errors";
import type { ActionResult } from "@/types/actions";

const GENERIC_ERROR = "Something went wrong. Please try again.";
const SIGNED_OUT_ERROR = "Your session has ended. Please sign in again.";

// Takes only the settings that changed and returns all of them as saved.
export async function updateEditorPreferences(
  data: unknown
): Promise<ActionResult<EditorPreferences>> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  const parsed = UPDATE_EDITOR_PREFERENCES_SCHEMA.safeParse(data);
  if (!parsed.success) return actionError(getFirstIssueMessage(parsed.error));

  try {
    const preferences = await updateEditorPreferencesQuery(userId, parsed.data);
    // The session can outlive the account, e.g. when it's deleted on another device.
    if (!preferences) return actionError(SIGNED_OUT_ERROR);
    return { success: true, data: preferences, error: null };
  } catch (error) {
    console.error("Update editor preferences failed:", error);
    return actionError(GENERIC_ERROR);
  }
}

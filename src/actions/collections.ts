"use server";

import { actionError } from "@/lib/action-result";
import { createCollection as createCollectionQuery } from "@/lib/db/collections";
import { getSessionUserId } from "@/lib/session";
import { CREATE_COLLECTION_SCHEMA } from "@/lib/validations/collections";
import { getFirstIssueMessage } from "@/lib/validations/errors";
import type { ActionResult } from "@/types/actions";

const GENERIC_ERROR = "Something went wrong. Please try again.";
const SIGNED_OUT_ERROR = "Your session has ended. Please sign in again.";

export type CreateCollectionResult = ActionResult<{ id: string }>;

export async function createCollection(data: unknown): Promise<CreateCollectionResult> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  const parsed = CREATE_COLLECTION_SCHEMA.safeParse(data);
  if (!parsed.success) return actionError(getFirstIssueMessage(parsed.error));

  try {
    const collection = await createCollectionQuery(userId, parsed.data);
    return { success: true, data: collection, error: null };
  } catch (error) {
    console.error("Create collection failed:", error);
    return actionError(GENERIC_ERROR);
  }
}

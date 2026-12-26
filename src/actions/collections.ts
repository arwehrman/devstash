"use server";

import { actionError } from "@/lib/action-result";
import {
  createCollection as createCollectionQuery,
  deleteCollection as deleteCollectionQuery,
  setCollectionFavorite as setCollectionFavoriteQuery,
  updateCollection as updateCollectionQuery,
} from "@/lib/db/collections";
import { PlanLimitError } from "@/lib/plan-limits";
import { getSessionUserId } from "@/lib/session";
import {
  COLLECTION_ID_SCHEMA,
  CREATE_COLLECTION_SCHEMA,
  UPDATE_COLLECTION_SCHEMA,
} from "@/lib/validations/collections";
import { getFirstIssueMessage } from "@/lib/validations/errors";
import { IS_FAVORITE_SCHEMA } from "@/lib/validations/favorites";
import type { ActionResult } from "@/types/actions";

const GENERIC_ERROR = "Something went wrong. Please try again.";
const SIGNED_OUT_ERROR = "Your session has ended. Please sign in again.";
const NOT_FOUND_ERROR = "This collection no longer exists.";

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
    if (error instanceof PlanLimitError) return actionError(error.message);
    console.error("Create collection failed:", error);
    return actionError(GENERIC_ERROR);
  }
}

export type UpdateCollectionResult = ActionResult<{ id: string }>;

export async function updateCollection(
  collectionId: unknown,
  data: unknown
): Promise<UpdateCollectionResult> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  const parsedId = COLLECTION_ID_SCHEMA.safeParse(collectionId);
  if (!parsedId.success) return actionError(NOT_FOUND_ERROR);

  const parsed = UPDATE_COLLECTION_SCHEMA.safeParse(data);
  if (!parsed.success) return actionError(getFirstIssueMessage(parsed.error));

  try {
    // Scoped to the user, so someone else's collection counts as not found.
    const updated = await updateCollectionQuery(userId, parsedId.data, parsed.data);
    if (!updated) return actionError(NOT_FOUND_ERROR);
    return { success: true, data: { id: parsedId.data }, error: null };
  } catch (error) {
    console.error("Update collection failed:", error);
    return actionError(GENERIC_ERROR);
  }
}

export type DeleteCollectionResult = ActionResult<{ id: string }>;

export async function deleteCollection(collectionId: unknown): Promise<DeleteCollectionResult> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  const parsed = COLLECTION_ID_SCHEMA.safeParse(collectionId);
  if (!parsed.success) return actionError(NOT_FOUND_ERROR);

  try {
    const deleted = await deleteCollectionQuery(userId, parsed.data);
    if (!deleted) return actionError(NOT_FOUND_ERROR);
    return { success: true, data: { id: parsed.data }, error: null };
  } catch (error) {
    console.error("Delete collection failed:", error);
    return actionError(GENERIC_ERROR);
  }
}

export type SetCollectionFavoriteResult = ActionResult<{ id: string; isFavorite: boolean }>;

export async function setCollectionFavorite(
  collectionId: unknown,
  isFavorite: unknown
): Promise<SetCollectionFavoriteResult> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  const parsedId = COLLECTION_ID_SCHEMA.safeParse(collectionId);
  if (!parsedId.success) return actionError(NOT_FOUND_ERROR);

  const parsed = IS_FAVORITE_SCHEMA.safeParse(isFavorite);
  if (!parsed.success) return actionError(getFirstIssueMessage(parsed.error));

  try {
    // Scoped to the user, so someone else's collection counts as not found.
    const saved = await setCollectionFavoriteQuery(userId, parsedId.data, parsed.data);
    if (!saved) return actionError(NOT_FOUND_ERROR);
    return { success: true, data: { id: parsedId.data, isFavorite: parsed.data }, error: null };
  } catch (error) {
    console.error("Set collection favorite failed:", error);
    return actionError(GENERIC_ERROR);
  }
}

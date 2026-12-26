"use server";

import { actionError } from "@/lib/action-result";
import {
  createItem as createItemQuery,
  deleteItem as deleteItemQuery,
  setItemFavorite as setItemFavoriteQuery,
  setItemPinned as setItemPinnedQuery,
  updateItem as updateItemQuery,
} from "@/lib/db/items";
import { ItemFieldError } from "@/lib/items";
import { PlanLimitError } from "@/lib/plan-limits";
import { deleteR2ObjectsQuietly } from "@/lib/r2";
import { getSessionUserId } from "@/lib/session";
import { getFirstIssueMessage } from "@/lib/validations/errors";
import { IS_FAVORITE_SCHEMA } from "@/lib/validations/favorites";
import {
  CREATE_ITEM_SCHEMA,
  IS_PINNED_SCHEMA,
  ITEM_ID_SCHEMA,
  UPDATE_ITEM_SCHEMA,
} from "@/lib/validations/items";
import type { ActionResult } from "@/types/actions";
import type { ItemDetail } from "@/types/items";

const GENERIC_ERROR = "Something went wrong. Please try again.";
const SIGNED_OUT_ERROR = "Your session has ended. Please sign in again.";
const NOT_FOUND_ERROR = "This item no longer exists.";

export type CreateItemResult = ActionResult<{ id: string }>;

export async function createItem(data: unknown): Promise<CreateItemResult> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  const parsed = CREATE_ITEM_SCHEMA.safeParse(data);
  if (!parsed.success) return actionError(getFirstIssueMessage(parsed.error));

  try {
    const item = await createItemQuery(userId, parsed.data);
    return { success: true, data: item, error: null };
  } catch (error) {
    if (error instanceof ItemFieldError || error instanceof PlanLimitError) {
      return actionError(error.message);
    }
    console.error("Create item failed:", error);
    return actionError(GENERIC_ERROR);
  }
}

export type UpdateItemResult = ActionResult<ItemDetail>;

export async function updateItem(itemId: unknown, data: unknown): Promise<UpdateItemResult> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  if (typeof itemId !== "string" || !itemId) return actionError(NOT_FOUND_ERROR);

  const parsed = UPDATE_ITEM_SCHEMA.safeParse(data);
  if (!parsed.success) return actionError(getFirstIssueMessage(parsed.error));

  try {
    // Scoped to the user, so someone else's item comes back as null.
    const item = await updateItemQuery(userId, itemId, parsed.data);
    if (!item) return actionError(NOT_FOUND_ERROR);
    return { success: true, data: item, error: null };
  } catch (error) {
    if (error instanceof ItemFieldError) return actionError(error.message);
    console.error("Update item failed:", error);
    return actionError(GENERIC_ERROR);
  }
}

export type DeleteItemResult = ActionResult<{ id: string }>;

export async function deleteItem(itemId: unknown): Promise<DeleteItemResult> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  const parsed = ITEM_ID_SCHEMA.safeParse(itemId);
  if (!parsed.success) return actionError(NOT_FOUND_ERROR);

  try {
    // Scoped to the user, so someone else's item counts as not found.
    const deleted = await deleteItemQuery(userId, parsed.data);
    if (!deleted) return actionError(NOT_FOUND_ERROR);
    // The item is gone either way; a failed file delete is only logged.
    if (deleted.fileKey) await deleteR2ObjectsQuietly([deleted.fileKey]);
    return { success: true, data: { id: parsed.data }, error: null };
  } catch (error) {
    console.error("Delete item failed:", error);
    return actionError(GENERIC_ERROR);
  }
}

export type SetItemFavoriteResult = ActionResult<{ id: string; isFavorite: boolean }>;

export async function setItemFavorite(
  itemId: unknown,
  isFavorite: unknown
): Promise<SetItemFavoriteResult> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  const parsedId = ITEM_ID_SCHEMA.safeParse(itemId);
  if (!parsedId.success) return actionError(NOT_FOUND_ERROR);

  const parsed = IS_FAVORITE_SCHEMA.safeParse(isFavorite);
  if (!parsed.success) return actionError(getFirstIssueMessage(parsed.error));

  try {
    // Scoped to the user, so someone else's item counts as not found.
    const saved = await setItemFavoriteQuery(userId, parsedId.data, parsed.data);
    if (!saved) return actionError(NOT_FOUND_ERROR);
    return { success: true, data: { id: parsedId.data, isFavorite: parsed.data }, error: null };
  } catch (error) {
    console.error("Set item favorite failed:", error);
    return actionError(GENERIC_ERROR);
  }
}

export type ToggleItemPinResult = ActionResult<{ id: string; isPinned: boolean }>;

// Saves the wanted state rather than flipping the stored one.
export async function toggleItemPin(
  itemId: unknown,
  isPinned: unknown
): Promise<ToggleItemPinResult> {
  const userId = await getSessionUserId();
  if (!userId) return actionError(SIGNED_OUT_ERROR);

  const parsedId = ITEM_ID_SCHEMA.safeParse(itemId);
  if (!parsedId.success) return actionError(NOT_FOUND_ERROR);

  const parsed = IS_PINNED_SCHEMA.safeParse(isPinned);
  if (!parsed.success) return actionError(getFirstIssueMessage(parsed.error));

  try {
    // Scoped to the user, so someone else's item counts as not found.
    const saved = await setItemPinnedQuery(userId, parsedId.data, parsed.data);
    if (!saved) return actionError(NOT_FOUND_ERROR);
    return { success: true, data: { id: parsedId.data, isPinned: parsed.data }, error: null };
  } catch (error) {
    console.error("Toggle item pin failed:", error);
    return actionError(GENERIC_ERROR);
  }
}

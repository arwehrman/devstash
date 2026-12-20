"use server";

import { auth } from "@/auth";
import {
  createItem as createItemQuery,
  deleteItem as deleteItemQuery,
  updateItem as updateItemQuery,
} from "@/lib/db/items";
import { ItemFieldError } from "@/lib/items";
import { deleteR2ObjectsQuietly } from "@/lib/r2";
import { CREATE_ITEM_SCHEMA, ITEM_ID_SCHEMA, UPDATE_ITEM_SCHEMA } from "@/lib/validations/items";
import type { ActionResult } from "@/types/actions";
import type { ItemDetail } from "@/types/items";

const GENERIC_ERROR = "Something went wrong. Please try again.";
const SIGNED_OUT_ERROR = "Your session has ended. Please sign in again.";
const NOT_FOUND_ERROR = "This item no longer exists.";

export type CreateItemResult = ActionResult<{ id: string }>;

export async function createItem(data: unknown): Promise<CreateItemResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { success: false, data: null, error: SIGNED_OUT_ERROR };

  const parsed = CREATE_ITEM_SCHEMA.safeParse(data);
  if (!parsed.success) {
    return { success: false, data: null, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    const item = await createItemQuery(userId, parsed.data);
    return { success: true, data: item, error: null };
  } catch (error) {
    console.error("Create item failed:", error);
    return { success: false, data: null, error: GENERIC_ERROR };
  }
}

export type UpdateItemResult = ActionResult<ItemDetail>;

export async function updateItem(itemId: unknown, data: unknown): Promise<UpdateItemResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { success: false, data: null, error: SIGNED_OUT_ERROR };

  if (typeof itemId !== "string" || !itemId) {
    return { success: false, data: null, error: NOT_FOUND_ERROR };
  }

  const parsed = UPDATE_ITEM_SCHEMA.safeParse(data);
  if (!parsed.success) {
    return { success: false, data: null, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    // Scoped to the user, so someone else's item comes back as null.
    const item = await updateItemQuery(userId, itemId, parsed.data);
    if (!item) return { success: false, data: null, error: NOT_FOUND_ERROR };
    return { success: true, data: item, error: null };
  } catch (error) {
    if (error instanceof ItemFieldError) return { success: false, data: null, error: error.message };
    console.error("Update item failed:", error);
    return { success: false, data: null, error: GENERIC_ERROR };
  }
}

export type DeleteItemResult = ActionResult<{ id: string }>;

export async function deleteItem(itemId: unknown): Promise<DeleteItemResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { success: false, data: null, error: SIGNED_OUT_ERROR };

  const parsed = ITEM_ID_SCHEMA.safeParse(itemId);
  if (!parsed.success) return { success: false, data: null, error: NOT_FOUND_ERROR };

  try {
    // Scoped to the user, so someone else's item counts as not found.
    const deleted = await deleteItemQuery(userId, parsed.data);
    if (!deleted) return { success: false, data: null, error: NOT_FOUND_ERROR };
    // The item is gone either way; a failed file delete is only logged.
    if (deleted.fileKey) await deleteR2ObjectsQuietly([deleted.fileKey]);
    return { success: true, data: { id: parsed.data }, error: null };
  } catch (error) {
    console.error("Delete item failed:", error);
    return { success: false, data: null, error: GENERIC_ERROR };
  }
}

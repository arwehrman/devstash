import { randomUUID } from "node:crypto";

import { createFileItem } from "@/lib/db/item-files";
import { requireItemAllowed } from "@/lib/db/plan-limits";
import { ItemFieldError } from "@/lib/items";
import { PlanLimitError } from "@/lib/plan-limits";
import { deleteR2ObjectsQuietly, putR2Object } from "@/lib/r2";
import { buildFileKey, checkUpload, isFileItemType, sanitizeFileName } from "@/lib/uploads";
import { getFirstIssueMessage } from "@/lib/validations/errors";
import { UPLOAD_ITEM_SCHEMA } from "@/lib/validations/items";

export type UploadItemResult =
  | { success: true; data: { id: string }; error: null; status: 201 }
  | { success: false; data: null; error: string; status: 400 | 403 | 500 };

function fail(error: string, status: 400 | 403 | 500 = 400): UploadItemResult {
  return { success: false, data: null, error, status };
}

// Creates a file or image item from the New Item dialog's form data: checks the fields
// and the file, that the user's plan allows it, stores the file in R2, then creates the item. If the item can't be
// saved, the stored file is deleted again.
export async function uploadFileItem(userId: string, formData: FormData): Promise<UploadItemResult> {
  const typeName = formData.get("typeName");
  const file = formData.get("file");
  if (typeof typeName !== "string" || !isFileItemType(typeName)) {
    return fail("Choose a file or image type");
  }
  if (!(file instanceof File)) return fail("Choose a file to upload");

  const parsed = UPLOAD_ITEM_SCHEMA.safeParse({
    typeName,
    title: formData.get("title"),
    description: formData.get("description"),
    tags: formData.getAll("tags"),
    collectionIds: formData.getAll("collectionIds"),
  });
  if (!parsed.success) return fail(getFirstIssueMessage(parsed.error));

  const fileName = sanitizeFileName(file.name);
  const check = checkUpload(typeName, { name: fileName, size: file.size, type: file.type });
  if (!check.ok) return fail(check.error);

  try {
    await requireItemAllowed(userId, typeName);
  } catch (error) {
    if (error instanceof PlanLimitError) return fail(error.message, 403);
    console.error("Upload plan check failed:", error);
    return fail("Something went wrong. Please try again.", 500);
  }

  const key = buildFileKey(userId, check.extension, randomUUID());
  try {
    // Stored with the type that matches the extension, not the one the browser reported.
    await putR2Object(key, new Uint8Array(await file.arrayBuffer()), check.contentType);
  } catch (error) {
    console.error("File upload to R2 failed:", error);
    return fail("Couldn't upload the file. Please try again.", 500);
  }

  try {
    const item = await createFileItem(userId, parsed.data, { key, name: fileName, size: file.size });
    return { success: true, data: item, error: null, status: 201 };
  } catch (error) {
    await deleteR2ObjectsQuietly([key]);
    if (error instanceof ItemFieldError) return fail(error.message);
    if (error instanceof PlanLimitError) return fail(error.message, 403);
    console.error("Create file item failed:", error);
    return fail("Something went wrong. Please try again.", 500);
  }
}

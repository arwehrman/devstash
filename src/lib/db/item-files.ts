import { requireUserCollections } from "@/lib/db/collections";
import { requireSystemItemType } from "@/lib/db/item-types";
import { createItemWithinPlan } from "@/lib/db/plan-limits";
import { toTagLinks } from "@/lib/db/tags";
import { prisma } from "@/lib/prisma";
import type { UploadItemData } from "@/lib/validations/items";

export interface StoredFile {
  key: string;
  name: string;
  size: number;
}

// Creates a file or image item for a file already stored in R2 (fileUrl holds its key).
export async function createFileItem(
  userId: string,
  data: UploadItemData,
  file: StoredFile
): Promise<{ id: string }> {
  const type = await requireSystemItemType(data.typeName);
  await requireUserCollections(userId, data.collectionIds);

  return createItemWithinPlan(userId, data.typeName, (tx) =>
    tx.item.create({
      data: {
        title: data.title,
        description: data.description,
        contentType: "FILE",
        fileUrl: file.key,
        fileName: file.name,
        fileSize: file.size,
        userId,
        typeId: type.id,
        tags: { create: toTagLinks(userId, data.tags) },
        collections: { create: data.collectionIds.map((collectionId) => ({ collectionId })) },
      },
      select: { id: true },
    })
  );
}

// The R2 key of the user's file or image item. Null when the item doesn't exist,
// belongs to someone else or has no file.
export async function getItemFile(
  userId: string,
  itemId: string
): Promise<{ key: string; name: string } | null> {
  const item = await prisma.item.findFirst({
    where: { id: itemId, userId, contentType: "FILE" },
    select: { fileUrl: true, fileName: true },
  });
  if (!item?.fileUrl) return null;
  return { key: item.fileUrl, name: item.fileName ?? "file" };
}

// R2 keys of all the user's files, for cleaning up storage when the account is deleted.
export async function getUserFileKeys(userId: string): Promise<string[]> {
  const items = await prisma.item.findMany({
    where: { userId, fileUrl: { not: null } },
    select: { fileUrl: true },
  });
  return items.flatMap(({ fileUrl }) => fileUrl ?? []);
}

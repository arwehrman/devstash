import type { Prisma } from "@/generated/prisma/client";
import {
  getEditableItemFields,
  getImageThumbnailUrl,
  getItemContentType,
  getItemCopyText,
  getItemDownloadUrl,
  ItemFieldError,
} from "@/lib/items";
import { prisma } from "@/lib/prisma";
import type { CreateItemData, UpdateItemData, UploadItemData } from "@/lib/validations/items";
import type {
  DashboardItem,
  DashboardItemType,
  ItemDetail,
  ItemListEntry,
  ItemStats,
  ItemTypeWithCount,
} from "@/types/items";

// System types have no sort column, so the sidebar uses this fixed order.
const SYSTEM_TYPE_ORDER = [
  "snippet",
  "prompt",
  "command",
  "note",
  "file",
  "image",
  "link",
];

const DASHBOARD_ITEM_SELECT = {
  id: true,
  title: true,
  description: true,
  isFavorite: true,
  isPinned: true,
  createdAt: true,
  contentType: true,
  content: true,
  url: true,
  type: { select: { id: true, name: true, icon: true, color: true } },
  tags: { select: { tag: { select: { name: true } } } },
} satisfies Prisma.ItemSelect;

type DashboardItemRow = Prisma.ItemGetPayload<{
  select: typeof DASHBOARD_ITEM_SELECT;
}>;

function toDashboardItem({
  tags,
  contentType,
  content,
  url,
  ...item
}: DashboardItemRow): DashboardItem {
  return {
    ...item,
    tags: tags.map(({ tag }) => tag.name),
    copyText: getItemCopyText({ contentType, content, url }),
  };
}

export async function getPinnedItems(userId: string): Promise<DashboardItem[]> {
  const items = await prisma.item.findMany({
    where: { userId, isPinned: true },
    orderBy: { createdAt: "desc" },
    select: DASHBOARD_ITEM_SELECT,
  });

  return items.map(toDashboardItem);
}

export async function getRecentItems(
  userId: string,
  limit: number
): Promise<DashboardItem[]> {
  const items = await prisma.item.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: DASHBOARD_ITEM_SELECT,
  });

  return items.map(toDashboardItem);
}

// The browser only gets URLs built from the item id; the R2 key (fileUrl) stays on the server.
function toFileUrls(id: string, typeName: string, fileKey: string | null) {
  return {
    thumbnailUrl: getImageThumbnailUrl({ id, typeName, fileKey }),
    downloadUrl: fileKey ? getItemDownloadUrl(id) : null,
  };
}

export async function getItemsByType(
  userId: string,
  typeId: string
): Promise<ItemListEntry[]> {
  const items = await prisma.item.findMany({
    where: { userId, typeId },
    orderBy: { createdAt: "desc" },
    select: { ...DASHBOARD_ITEM_SELECT, fileUrl: true, fileName: true, fileSize: true },
  });

  return items.map(({ fileUrl, fileName, fileSize, ...item }) => ({
    ...toDashboardItem(item),
    ...toFileUrls(item.id, item.type.name, fileUrl),
    fileName,
    fileSize,
  }));
}

// Full item for the detail drawer. Null when the item doesn't exist or belongs to someone else.
export async function getItemDetail(
  userId: string,
  itemId: string
): Promise<ItemDetail | null> {
  const item = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: {
      ...DASHBOARD_ITEM_SELECT,
      contentType: true,
      content: true,
      url: true,
      fileUrl: true,
      fileName: true,
      fileSize: true,
      language: true,
      updatedAt: true,
      collections: {
        orderBy: { collection: { name: "asc" } },
        select: { collection: { select: { id: true, name: true } } },
      },
    },
  });
  if (!item) return null;

  const { tags, collections, fileUrl, ...rest } = item;
  return {
    ...rest,
    ...toFileUrls(item.id, item.type.name, fileUrl),
    tags: tags.map(({ tag }) => tag.name),
    collections: collections.map(({ collection }) => collection),
  };
}

// Links an item to each named tag, creating the user's tag when it doesn't exist yet.
function toTagLinks(userId: string, tags: string[]) {
  return tags.map((name) => ({
    tag: {
      connectOrCreate: {
        where: { userId_name: { userId, name } },
        create: { userId, name },
      },
    },
  }));
}

// Creates an item of a system type for the user. Type-specific fields that don't apply
// to the type are saved as null.
export async function createItem(userId: string, data: CreateItemData): Promise<{ id: string }> {
  const type = await getSystemItemTypeByName(data.typeName);
  if (!type) throw new Error(`System item type "${data.typeName}" is missing`);

  const editable = getEditableItemFields(data.typeName);

  return prisma.item.create({
    data: {
      title: data.title,
      description: data.description,
      contentType: getItemContentType(data.typeName),
      content: editable.content ? data.content : null,
      language: editable.language ? data.language : null,
      url: editable.url ? data.url : null,
      userId,
      typeId: type.id,
      tags: { create: toTagLinks(userId, data.tags) },
    },
    select: { id: true },
  });
}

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
  const type = await getSystemItemTypeByName(data.typeName);
  if (!type) throw new Error(`System item type "${data.typeName}" is missing`);

  return prisma.item.create({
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
    },
    select: { id: true },
  });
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

// Updates the user's item and returns the refreshed detail. Null when the item doesn't
// exist or belongs to someone else. Type-specific fields that don't apply to the
// item's type are left unchanged.
export async function updateItem(
  userId: string,
  itemId: string,
  data: UpdateItemData
): Promise<ItemDetail | null> {
  const existing = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: { type: { select: { name: true } } },
  });
  if (!existing) return null;

  const editable = getEditableItemFields(existing.type.name);
  // The update schema doesn't know the item's type, so the link URL rule is checked here.
  if (editable.url && !data.url) throw new ItemFieldError("URL is required");

  await prisma.item.update({
    where: { id: itemId },
    data: {
      title: data.title,
      description: data.description,
      ...(editable.content && { content: data.content }),
      ...(editable.language && { language: data.language }),
      ...(editable.url && { url: data.url }),
      tags: {
        // Replace the item's tags: drop the old links, then link (or create) each new tag.
        deleteMany: {},
        create: toTagLinks(userId, data.tags),
      },
    },
  });

  return getItemDetail(userId, itemId);
}

// Deletes the user's item and returns its R2 file key (null for items without a file),
// so the caller can delete the file. Null when the item doesn't exist or belongs to
// someone else. Its collection and tag links cascade; the tags themselves stay.
export async function deleteItem(
  userId: string,
  itemId: string
): Promise<{ fileKey: string | null } | null> {
  const item = await prisma.item.findFirst({
    where: { id: itemId, userId },
    select: { fileUrl: true },
  });
  if (!item) return null;

  // Still scoped to the user, and a delete that lost a race with another one counts as not found.
  const { count } = await prisma.item.deleteMany({ where: { id: itemId, userId } });
  if (count === 0) return null;
  return { fileKey: item.fileUrl };
}

export async function getSystemItemTypeByName(
  name: string
): Promise<DashboardItemType | null> {
  return prisma.itemType.findFirst({
    where: { isSystem: true, name },
    select: { id: true, name: true, icon: true, color: true },
  });
}

export async function getItemStats(userId: string): Promise<ItemStats> {
  const [total, favorites] = await Promise.all([
    prisma.item.count({ where: { userId } }),
    prisma.item.count({ where: { userId, isFavorite: true } }),
  ]);

  return { total, favorites };
}

export async function getSystemItemTypes(
  userId: string
): Promise<ItemTypeWithCount[]> {
  const types = await prisma.itemType.findMany({
    where: { isSystem: true },
    select: {
      id: true,
      name: true,
      icon: true,
      color: true,
      _count: { select: { items: { where: { userId } } } },
    },
  });

  return types
    .map(({ _count, ...type }) => ({ ...type, count: _count.items }))
    .sort(
      (a, b) =>
        SYSTEM_TYPE_ORDER.indexOf(a.name) - SYSTEM_TYPE_ORDER.indexOf(b.name)
    );
}

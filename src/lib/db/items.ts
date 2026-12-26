import type { Prisma } from "@/generated/prisma/client";
import { requireUserCollections } from "@/lib/db/collections";
import { requireSystemItemType } from "@/lib/db/item-types";
import { createItemWithinPlan } from "@/lib/db/plan-limits";
import { toTagLinks, toTagNames } from "@/lib/db/tags";
import {
  getEditableItemFields,
  getImageThumbnailUrl,
  getItemContentType,
  getItemCopyText,
  getItemDownloadUrl,
  ItemFieldError,
} from "@/lib/items";
import { getPageRange, ITEMS_PER_PAGE } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import type { CreateItemData, UpdateItemData } from "@/lib/validations/items";
import type { DashboardItem, ItemDetail, ItemListEntry, ItemStats } from "@/types/items";
import type { PaginatedResult } from "@/types/pagination";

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
    tags: toTagNames(tags),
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

// All of the user's favorite items, newest first. Not paginated, because the favorites page
// sorts them in the browser.
export async function getFavoriteItems(userId: string): Promise<DashboardItem[]> {
  const items = await prisma.item.findMany({
    where: { userId, isFavorite: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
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

// One page of matching items: pinned first, then newest first. The id breaks ties between
// equal dates, so an item can't repeat or go missing between pages.
async function findItemListPage(
  where: Prisma.ItemWhereInput,
  requestedPage: number
): Promise<PaginatedResult<ItemListEntry>> {
  const total = await prisma.item.count({ where });
  const { page, pageCount, skip, take } = getPageRange(total, requestedPage, ITEMS_PER_PAGE);
  const items = await prisma.item.findMany({
    where,
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    skip,
    take,
    select: { ...DASHBOARD_ITEM_SELECT, fileUrl: true, fileName: true, fileSize: true },
  });

  const entries = items.map(({ fileUrl, fileName, fileSize, ...item }) => ({
    ...toDashboardItem(item),
    ...toFileUrls(item.id, item.type.name, fileUrl),
    fileName,
    fileSize,
  }));
  return { entries, total, page, pageCount };
}

export async function getItemsByType(
  userId: string,
  typeId: string,
  page: number
): Promise<PaginatedResult<ItemListEntry>> {
  return findItemListPage({ userId, typeId }, page);
}

export async function getItemsByCollection(
  userId: string,
  collectionId: string,
  page: number
): Promise<PaginatedResult<ItemListEntry>> {
  return findItemListPage({ userId, collections: { some: { collectionId } } }, page);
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
    tags: toTagNames(tags),
    collections: collections.map(({ collection }) => collection),
  };
}

// Creates an item of a system type for the user. Type-specific fields that don't apply
// to the type are saved as null.
export async function createItem(userId: string, data: CreateItemData): Promise<{ id: string }> {
  const type = await requireSystemItemType(data.typeName);
  await requireUserCollections(userId, data.collectionIds);

  const editable = getEditableItemFields(data.typeName);

  return createItemWithinPlan(userId, data.typeName, (tx) =>
    tx.item.create({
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
        collections: { create: data.collectionIds.map((collectionId) => ({ collectionId })) },
      },
      select: { id: true },
    })
  );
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
  await requireUserCollections(userId, data.collectionIds);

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
      collections: {
        // Only drop deselected links and add new ones, so the rest keep their addedAt date.
        deleteMany: { collectionId: { notIn: data.collectionIds } },
        createMany: {
          data: data.collectionIds.map((collectionId) => ({ collectionId })),
          skipDuplicates: true,
        },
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

export async function getItemStats(userId: string): Promise<ItemStats> {
  const [total, favorites] = await Promise.all([
    prisma.item.count({ where: { userId } }),
    prisma.item.count({ where: { userId, isFavorite: true } }),
  ]);

  return { total, favorites };
}

// Raw SQL because a Prisma update would also change updatedAt, and favoriting isn't an edit.
// False when the item doesn't exist or belongs to someone else.
export async function setItemFavorite(
  userId: string,
  itemId: string,
  isFavorite: boolean
): Promise<boolean> {
  const count = await prisma.$executeRaw`
    UPDATE "Item" SET "isFavorite" = ${isFavorite}
    WHERE "id" = ${itemId} AND "userId" = ${userId}
  `;
  return count > 0;
}

// Raw SQL for the same reason as setItemFavorite: pinning isn't an edit.
// False when the item doesn't exist or belongs to someone else.
export async function setItemPinned(
  userId: string,
  itemId: string,
  isPinned: boolean
): Promise<boolean> {
  const count = await prisma.$executeRaw`
    UPDATE "Item" SET "isPinned" = ${isPinned}
    WHERE "id" = ${itemId} AND "userId" = ${userId}
  `;
  return count > 0;
}

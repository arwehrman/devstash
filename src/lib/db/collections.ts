import { cache } from "react";

import { Prisma } from "@/generated/prisma/client";
import { createCollectionWithinPlan } from "@/lib/db/plan-limits";
import { ItemFieldError } from "@/lib/items";
import { COLLECTIONS_PER_PAGE, getPageRange } from "@/lib/pagination";
import { prisma } from "@/lib/prisma";
import type { CreateCollectionData, UpdateCollectionData } from "@/lib/validations/collections";
import type {
  CollectionItemType,
  CollectionOption,
  CollectionStats,
  CollectionSummary,
  DashboardCollection,
  SidebarCollections,
} from "@/types/collections";
import type { PaginatedResult } from "@/types/pagination";

const SIDEBAR_FAVORITES_LIMIT = 20;

interface TypeCountRow {
  collectionId: string;
  typeId: string;
  count: number;
}

// One aggregate query for all collections: item counts per (collection, type).
async function getTypeCounts(collectionIds: string[]): Promise<TypeCountRow[]> {
  return prisma.$queryRaw<TypeCountRow[]>`
    SELECT ic."collectionId", i."typeId", COUNT(*)::int AS "count"
    FROM "ItemCollection" ic
    JOIN "Item" i ON i."id" = ic."itemId"
    WHERE ic."collectionId" IN (${Prisma.join(collectionIds)})
    GROUP BY ic."collectionId", i."typeId"
  `;
}

async function findCollections(
  args: Pick<Prisma.CollectionFindManyArgs, "where" | "orderBy" | "skip" | "take">
): Promise<DashboardCollection[]> {
  const collections = await prisma.collection.findMany({
    ...args,
    select: { id: true, name: true, description: true, isFavorite: true, createdAt: true },
  });
  if (collections.length === 0) return [];

  const typeCounts = await getTypeCounts(collections.map((c) => c.id));
  const itemTypes = await prisma.itemType.findMany({
    where: { id: { in: [...new Set(typeCounts.map((row) => row.typeId))] } },
    select: { id: true, name: true, icon: true, color: true },
  });
  const typesById = new Map(itemTypes.map((type) => [type.id, type]));

  const typesByCollection = new Map<string, CollectionItemType[]>();
  for (const { collectionId, typeId, count } of typeCounts) {
    const type = typesById.get(typeId);
    if (!type) continue;
    const list = typesByCollection.get(collectionId) ?? [];
    list.push({ ...type, count });
    typesByCollection.set(collectionId, list);
  }

  return collections.map((collection) => {
    const types = (typesByCollection.get(collection.id) ?? []).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name)
    );
    return {
      ...collection,
      itemCount: types.reduce((sum, type) => sum + type.count, 0),
      types,
    };
  });
}

export async function getRecentCollections(
  userId: string,
  limit: number
): Promise<DashboardCollection[]> {
  return findCollections({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    take: limit,
  });
}

// One page of the user's collections by name, for the /collections page. The id breaks ties
// between equal names, so a collection can't repeat or go missing between pages.
export async function getCollectionsPage(
  userId: string,
  requestedPage: number
): Promise<PaginatedResult<DashboardCollection>> {
  const total = await prisma.collection.count({ where: { userId } });
  const { page, pageCount, skip, take } = getPageRange(total, requestedPage, COLLECTIONS_PER_PAGE);
  const entries = await findCollections({
    where: { userId },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    skip,
    take,
  });
  return { entries, total, page, pageCount };
}

// All of the user's favorite collections, newest first. Not paginated, because the favorites
// page sorts them in the browser.
export async function getFavoriteCollections(userId: string): Promise<DashboardCollection[]> {
  return findCollections({
    where: { userId, isFavorite: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}

// Null when the collection doesn't exist or belongs to someone else. Cached per request,
// since the collection page and its metadata both load it.
export const getCollection = cache(
  async (userId: string, collectionId: string): Promise<CollectionSummary | null> =>
    prisma.collection.findFirst({
      where: { id: collectionId, userId },
      select: { id: true, name: true, description: true, isFavorite: true },
    })
);

export async function getSidebarCollections(
  userId: string,
  recentLimit: number
): Promise<SidebarCollections> {
  const [favorites, recent] = await Promise.all([
    findCollections({
      where: { userId, isFavorite: true },
      orderBy: { name: "asc" },
      take: SIDEBAR_FAVORITES_LIMIT,
    }),
    findCollections({
      where: { userId, isFavorite: false },
      orderBy: { updatedAt: "desc" },
      take: recentLimit,
    }),
  ]);

  return { favorites, recent };
}

// All of the user's collections by name, for the item forms' collection picker and search.
export async function getCollectionOptions(userId: string): Promise<CollectionOption[]> {
  const collections = await prisma.collection.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    select: { id: true, name: true, _count: { select: { items: true } } },
  });

  return collections.map(({ _count, ...collection }) => ({
    ...collection,
    itemCount: _count.items,
  }));
}

// Throws unless every collection exists and belongs to the user, so an item can't be
// added to someone else's collection. Expects ids without duplicates.
export async function requireUserCollections(userId: string, collectionIds: string[]): Promise<void> {
  if (collectionIds.length === 0) return;
  const count = await prisma.collection.count({ where: { userId, id: { in: collectionIds } } });
  if (count !== collectionIds.length) {
    throw new ItemFieldError("One of the selected collections no longer exists. Refresh and try again.");
  }
}

export async function getCollectionStats(
  userId: string
): Promise<CollectionStats> {
  const [total, favorites] = await Promise.all([
    prisma.collection.count({ where: { userId } }),
    prisma.collection.count({ where: { userId, isFavorite: true } }),
  ]);

  return { total, favorites };
}

export async function createCollection(
  userId: string,
  data: CreateCollectionData
): Promise<{ id: string }> {
  return createCollectionWithinPlan(userId, (tx) =>
    tx.collection.create({
      data: { userId, name: data.name, description: data.description },
      select: { id: true },
    })
  );
}

// False when the collection doesn't exist or belongs to someone else.
export async function updateCollection(
  userId: string,
  collectionId: string,
  data: UpdateCollectionData
): Promise<boolean> {
  const { count } = await prisma.collection.updateMany({
    where: { id: collectionId, userId },
    data: { name: data.name, description: data.description },
  });
  return count > 0;
}

// Only the collection and its item links go (by cascade); the items stay.
// False when the collection doesn't exist or belongs to someone else.
export async function deleteCollection(userId: string, collectionId: string): Promise<boolean> {
  const { count } = await prisma.collection.deleteMany({ where: { id: collectionId, userId } });
  return count > 0;
}

// Raw SQL because a Prisma update would also change updatedAt, which moves the collection to
// the top of Recent.
// False when the collection doesn't exist or belongs to someone else.
export async function setCollectionFavorite(
  userId: string,
  collectionId: string,
  isFavorite: boolean
): Promise<boolean> {
  const count = await prisma.$executeRaw`
    UPDATE "Collection" SET "isFavorite" = ${isFavorite}
    WHERE "id" = ${collectionId} AND "userId" = ${userId}
  `;
  return count > 0;
}

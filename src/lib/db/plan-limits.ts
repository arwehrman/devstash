import { cache } from "react";

import type { Prisma } from "@/generated/prisma/client";
import {
  FILE_UPLOAD_LIMIT_MESSAGE,
  getCollectionLimitMessage,
  getItemLimitMessage,
  isProItemType,
  PlanLimitError,
} from "@/lib/plan-limits";
import { prisma } from "@/lib/prisma";

type CountClient = Pick<Prisma.TransactionClient, "item" | "collection">;

// Cached per request, since the layout and the settings page both use it.
export const getUsageCounts = cache(
  async (userId: string): Promise<{ itemCount: number; collectionCount: number }> => {
    const [itemCount, collectionCount] = await Promise.all([
      prisma.item.count({ where: { userId } }),
      prisma.collection.count({ where: { userId } }),
    ]);
    return { itemCount, collectionCount };
  }
);

async function checkItem(db: CountClient, userId: string, isPro: boolean, typeName: string) {
  if (isPro) return;
  if (isProItemType(typeName)) throw new PlanLimitError(FILE_UPLOAD_LIMIT_MESSAGE);
  const message = getItemLimitMessage(isPro, await db.item.count({ where: { userId } }));
  if (message) throw new PlanLimitError(message);
}

async function checkCollection(db: CountClient, userId: string, isPro: boolean) {
  if (isPro) return;
  const message = getCollectionLimitMessage(isPro, await db.collection.count({ where: { userId } }));
  if (message) throw new PlanLimitError(message);
}

// Checks and creates in one transaction. The row lock makes creates by the same user take
// turns, so two at once can't both see the last free place.
async function createWithinPlan<T>(
  userId: string,
  check: (tx: Prisma.TransactionClient, isPro: boolean) => Promise<void>,
  create: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    const [user] = await tx.$queryRaw<{ isPro: boolean }[]>`
      SELECT "isPro" FROM "User" WHERE "id" = ${userId} FOR NO KEY UPDATE
    `;
    if (!user) throw new Error("User no longer exists");
    await check(tx, user.isPro);
    return create(tx);
  });
}

// Throws a PlanLimitError when the user's plan doesn't allow another item of this type.
export function createItemWithinPlan<T>(
  userId: string,
  typeName: string,
  create: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return createWithinPlan(userId, (tx, isPro) => checkItem(tx, userId, isPro, typeName), create);
}

// Throws a PlanLimitError when the user's plan doesn't allow another collection.
export function createCollectionWithinPlan<T>(
  userId: string,
  create: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  return createWithinPlan(userId, (tx, isPro) => checkCollection(tx, userId, isPro), create);
}

// An early check for uploads, so a file that isn't allowed never reaches storage. Creating
// the item checks again, under the lock.
export async function requireItemAllowed(userId: string, typeName: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isPro: true } });
  if (!user) throw new Error("User no longer exists");
  await checkItem(prisma, userId, user.isPro, typeName);
}

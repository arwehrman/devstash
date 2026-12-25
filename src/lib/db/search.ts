import { prisma } from "@/lib/prisma";
import type { SearchItem } from "@/types/search";

// Enough to recognize an item; the list loads with every signed-in page, so it stays small.
const CONTENT_PREVIEW_LENGTH = 200;

interface SearchItemRow {
  id: string;
  title: string;
  isFavorite: boolean;
  isPinned: boolean;
  typeId: string;
  typeName: string;
  typeIcon: string | null;
  typeColor: string | null;
  preview: string;
}

// All of the user's items, newest first, for the search palette. Raw SQL because Prisma can't
// select part of a column, and content can be 100,000 characters. Links preview their URL
// and files their file name.
export async function getSearchItems(userId: string): Promise<SearchItem[]> {
  const rows = await prisma.$queryRaw<SearchItemRow[]>`
    SELECT i."id", i."title", i."isFavorite", i."isPinned",
      t."id" AS "typeId", t."name" AS "typeName", t."icon" AS "typeIcon", t."color" AS "typeColor",
      LEFT(COALESCE(i."content", i."url", i."fileName", ''), ${CONTENT_PREVIEW_LENGTH}::int) AS "preview"
    FROM "Item" i
    JOIN "ItemType" t ON t."id" = i."typeId"
    WHERE i."userId" = ${userId}
    ORDER BY i."createdAt" DESC, i."id"
  `;

  return rows.map(({ typeId, typeName, typeIcon, typeColor, preview, ...item }) => ({
    ...item,
    type: { id: typeId, name: typeName, icon: typeIcon, color: typeColor },
    // One line, so words split across lines still match and the row can show it.
    contentPreview: preview.replace(/\s+/g, " ").trim(),
  }));
}

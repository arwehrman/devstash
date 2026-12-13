import type { ItemDetail } from "@/types/items";

// JSON turns dates into strings; ItemDetail from the API route comes back in this shape.
export type ItemDetailJson = Omit<ItemDetail, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};

export function parseItemDetail(json: ItemDetailJson): ItemDetail {
  return {
    ...json,
    createdAt: new Date(json.createdAt),
    updatedAt: new Date(json.updatedAt),
  };
}

// Only http(s) URLs are safe to put in an href; anything else (e.g. `javascript:`) shows as text.
export function isSafeHttpUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

// What the drawer's Copy button copies: the text content, the URL, or nothing for files.
export function getItemCopyText(
  item: Pick<ItemDetail, "contentType" | "content" | "url">
): string | null {
  if (item.contentType === "TEXT") return item.content || null;
  if (item.contentType === "URL") return item.url || null;
  return null;
}

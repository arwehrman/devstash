// The Free plan's rules, shared by the server checks and the UI. Pro has no limits.
export const FREE_ITEM_LIMIT = 50;
export const FREE_COLLECTION_LIMIT = 10;

export interface PlanUsage {
  isPro: boolean;
  itemCount: number;
  collectionCount: number;
}

// Thrown when the user's plan doesn't allow a create. The message is safe to show to the user.
export class PlanLimitError extends Error {}

export const FILE_UPLOAD_LIMIT_MESSAGE =
  "File uploads are part of Pro. You can upgrade in Settings.";

// Images are uploads too, but Free includes them.
export function isProItemType(typeName: string): boolean {
  return typeName === "file";
}

// Null while the user can add another item.
export function getItemLimitMessage(isPro: boolean, itemCount: number): string | null {
  if (isPro || itemCount < FREE_ITEM_LIMIT) return null;
  return `You've reached the Free plan's limit of ${FREE_ITEM_LIMIT} items. Upgrade to Pro in Settings, or delete some to make room.`;
}

// Null while the user can add another collection.
export function getCollectionLimitMessage(isPro: boolean, collectionCount: number): string | null {
  if (isPro || collectionCount < FREE_COLLECTION_LIMIT) return null;
  return `You've reached the Free plan's limit of ${FREE_COLLECTION_LIMIT} collections. Upgrade to Pro in Settings, or delete some to make room.`;
}

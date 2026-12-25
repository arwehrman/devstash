export interface DashboardItemType {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
}

export interface ItemTypeWithCount extends DashboardItemType {
  count: number;
}

// The card fields the item drawer shows while the full item loads.
export interface ItemSummary {
  id: string;
  title: string;
  description: string | null;
  isFavorite: boolean;
  isPinned: boolean;
  createdAt: Date;
  type: DashboardItemType;
  tags: string[];
}

// What the drawer needs to open: the header's title, type and favorite/pinned state.
export type ItemPreview = Pick<ItemSummary, "id" | "title" | "type" | "isFavorite" | "isPinned">;

export interface DashboardItem extends ItemSummary {
  // What the card's quick copy button copies: text content or the link URL. Null for files.
  copyText: string | null;
}

// An item in the /items/[type] and /collections/[id] lists. Image items get an inline thumbnail
// URL when one can be shown, and items with an uploaded file get its name, size and download URL.
export interface ItemListEntry extends DashboardItem {
  thumbnailUrl: string | null;
  fileName: string | null;
  fileSize: number | null;
  downloadUrl: string | null;
}

export interface ItemCollectionSummary {
  id: string;
  name: string;
}

export interface ItemDetail extends ItemSummary {
  contentType: "TEXT" | "FILE" | "URL";
  content: string | null;
  url: string | null;
  // Built from the item id; the R2 key isn't sent to the browser.
  downloadUrl: string | null;
  // Inline preview URL for images that can be shown (not SVG).
  thumbnailUrl: string | null;
  fileName: string | null;
  fileSize: number | null;
  language: string | null;
  updatedAt: Date;
  collections: ItemCollectionSummary[];
}

export type ItemDrawerStatus = "loading" | "ready" | "error";

export interface ItemStats {
  total: number;
  favorites: number;
}

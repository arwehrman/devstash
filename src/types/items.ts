export interface DashboardItemType {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
}

export interface ItemTypeWithCount extends DashboardItemType {
  count: number;
}

export interface DashboardItem {
  id: string;
  title: string;
  description: string | null;
  isFavorite: boolean;
  isPinned: boolean;
  createdAt: Date;
  type: DashboardItemType;
  tags: string[];
  // What the card's quick copy button copies: text content or the link URL. Null for files.
  copyText: string | null;
}

// An item in the /items/[type] list. Image items get an inline thumbnail URL when one can be shown,
// and items with an uploaded file get its name, size and download URL.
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

export interface ItemDetail extends DashboardItem {
  contentType: "TEXT" | "FILE" | "URL";
  content: string | null;
  url: string | null;
  fileUrl: string | null;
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

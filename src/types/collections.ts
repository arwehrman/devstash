import type { ItemCollectionSummary } from "@/types/items";

// A collection in the item forms' picker and the search palette.
export interface CollectionOption extends ItemCollectionSummary {
  itemCount: number;
}

export interface CollectionItemType {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  count: number;
}

export interface CollectionSummary {
  id: string;
  name: string;
  description: string | null;
  isFavorite: boolean;
}

export interface DashboardCollection extends CollectionSummary {
  createdAt: Date;
  itemCount: number;
  // Sorted by count, most-used type first
  types: CollectionItemType[];
}

export interface CollectionStats {
  total: number;
  favorites: number;
}

export interface SidebarCollections {
  favorites: DashboardCollection[];
  recent: DashboardCollection[];
}

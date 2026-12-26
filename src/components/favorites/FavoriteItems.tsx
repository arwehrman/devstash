"use client";

import { useState } from "react";

import { ItemCard } from "@/components/dashboard/ItemCard";
import { FavoritesSection } from "@/components/favorites/FavoritesSection";
import { sortFavoriteItems, type ItemSort } from "@/lib/favorites";
import type { DashboardItem } from "@/types/items";

const SORT_OPTIONS: { value: ItemSort; label: string }[] = [
  { value: "date", label: "Date" },
  { value: "name", label: "Name" },
  { value: "type", label: "Item type" },
];

interface FavoriteItemsProps {
  items: DashboardItem[];
}

// Every type uses the same card in one grid (no separate gallery or file list), so the sort
// applies across the whole list.
export function FavoriteItems({ items }: FavoriteItemsProps) {
  const [sort, setSort] = useState<ItemSort>("date");

  return (
    <FavoritesSection
      title="Items"
      count={items.length}
      sort={sort}
      sortOptions={SORT_OPTIONS}
      onSortChange={setSort}
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {sortFavoriteItems(items, sort).map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </div>
    </FavoritesSection>
  );
}

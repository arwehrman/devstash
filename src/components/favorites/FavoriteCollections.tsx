"use client";

import { useState } from "react";

import { CollectionCard } from "@/components/dashboard/CollectionCard";
import { FavoritesSection } from "@/components/favorites/FavoritesSection";
import { sortFavoriteCollections, type CollectionSort } from "@/lib/favorites";
import type { DashboardCollection } from "@/types/collections";

const SORT_OPTIONS: { value: CollectionSort; label: string }[] = [
  { value: "date", label: "Date" },
  { value: "name", label: "Name" },
];

interface FavoriteCollectionsProps {
  collections: DashboardCollection[];
}

export function FavoriteCollections({ collections }: FavoriteCollectionsProps) {
  const [sort, setSort] = useState<CollectionSort>("date");

  return (
    <FavoritesSection
      title="Collections"
      count={collections.length}
      sort={sort}
      sortOptions={SORT_OPTIONS}
      onSortChange={setSort}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {sortFavoriteCollections(collections, sort).map((collection) => (
          <CollectionCard key={collection.id} collection={collection} />
        ))}
      </div>
    </FavoritesSection>
  );
}

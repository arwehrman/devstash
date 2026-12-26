import type { Metadata } from "next";

import { EmptyState } from "@/components/dashboard/EmptyState";
import { FavoriteCollections } from "@/components/favorites/FavoriteCollections";
import { FavoriteItems } from "@/components/favorites/FavoriteItems";
import { getFavoriteCollections } from "@/lib/db/collections";
import { getFavoriteItems } from "@/lib/db/items";
import { requireUser } from "@/lib/require-user";

export const metadata: Metadata = { title: "Favorites · Devstash" };

export default async function FavoritesPage() {
  // The layout doesn't run again on every navigation, so the page checks the user too.
  const user = await requireUser();

  const [items, collections] = await Promise.all([
    getFavoriteItems(user.id),
    getFavoriteCollections(user.id),
  ]);

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8">
      <header>
        <h1 className="text-3xl font-semibold">Favorites</h1>
        <p className="mt-1 text-muted-foreground">Your starred items and collections</p>
      </header>

      {items.length === 0 && collections.length === 0 && (
        <EmptyState
          title="No favorites yet"
          description="Star an item or favorite a collection to find it here."
        />
      )}
      {items.length > 0 && <FavoriteItems items={items} />}
      {collections.length > 0 && <FavoriteCollections collections={collections} />}
    </div>
  );
}

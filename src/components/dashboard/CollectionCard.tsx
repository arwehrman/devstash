import Link from "next/link";
import { Star } from "lucide-react";

import { CollectionMenu } from "@/components/collections/CollectionMenu";
import { ItemTypeIcon } from "@/components/items/ItemTypeIcon";
import { getCollectionHref } from "@/lib/dashboard";
import type { CollectionSummary, DashboardCollection } from "@/types/collections";

interface CollectionCardProps {
  collection: DashboardCollection;
}

export function CollectionCard({ collection }: CollectionCardProps) {
  const { id, name, description, isFavorite, types } = collection;
  // Only the summary: everything passed to the menu is serialized into the page for each card.
  const summary: CollectionSummary = { id, name, description, isFavorite };
  const accent = types[0]?.color ?? undefined;

  return (
    <div
      className="relative flex flex-col gap-3 rounded-xl border border-l-2 bg-card p-5 transition-colors hover:bg-accent/40"
      style={{ borderLeftColor: accent }}
    >
      {/* Covers the card, since the menu's button can't sit inside a link. */}
      <Link
        href={getCollectionHref(id)}
        className="absolute inset-0 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="sr-only">Open {name}</span>
      </Link>

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 font-medium">
            <span className="truncate">{name}</span>
            {isFavorite && (
              <Star className="size-3.5 shrink-0 fill-yellow-400 text-yellow-400" />
            )}
          </h3>
          <p className="text-sm text-muted-foreground">
            {collection.itemCount} {collection.itemCount === 1 ? "item" : "items"}
          </p>
        </div>
        <CollectionMenu collection={summary} className="relative z-10 -mt-1.5 -mr-2 shrink-0" />
      </div>

      <p className="line-clamp-2 text-sm text-muted-foreground">
        {description}
      </p>

      <div className="flex items-center gap-2">
        {types.map((type) => (
          <ItemTypeIcon
            key={type.id}
            icon={type.icon}
            color={type.color}
            className="size-4"
            label={type.name}
          />
        ))}
      </div>
    </div>
  );
}

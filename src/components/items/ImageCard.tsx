import { createElement } from "react";
import { Pin, Star } from "lucide-react";

import { OpenItemButton } from "@/components/items/OpenItemButton";
import { formatShortDate } from "@/lib/dashboard";
import { getItemTypeIcon } from "@/lib/item-type-icons";
import { toItemSummary } from "@/lib/items";
import type { ItemListEntry } from "@/types/items";

interface ImageCardProps {
  item: ItemListEntry;
}

// Gallery card for image items: a 16:9 thumbnail that zooms slightly on hover, then the title.
export function ImageCard({ item }: ImageCardProps) {
  const color = item.type.color ?? undefined;

  return (
    <article className="group relative overflow-hidden rounded-xl border bg-card transition-colors hover:bg-muted/40">
      <div className="aspect-video overflow-hidden bg-muted">
        {item.thumbnailUrl ? (
          // Served by an authenticated route, which the image optimizer can't fetch.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.thumbnailUrl}
            alt=""
            loading="lazy"
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105 group-focus-within:scale-105 motion-reduce:transition-none"
          />
        ) : (
          // SVGs and missing files get the type icon instead of a preview.
          <div className="flex size-full items-center justify-center">
            {createElement(getItemTypeIcon(item.type.icon), {
              className: "size-8",
              style: { color },
              "aria-hidden": true,
            })}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 p-3">
        <h3 className="min-w-0 flex-1 truncate text-sm font-medium">{item.title}</h3>
        {item.isPinned && (
          <Pin className="size-3.5 shrink-0 text-muted-foreground" aria-label="Pinned" />
        )}
        {item.isFavorite && (
          <Star
            className="size-3.5 shrink-0 fill-yellow-400 text-yellow-400"
            aria-label="Favorite"
          />
        )}
        <time
          dateTime={item.createdAt.toISOString()}
          className="shrink-0 text-xs text-muted-foreground"
        >
          {formatShortDate(item.createdAt)}
        </time>
      </div>

      {/* Last so it stays above the transformed thumbnail and catches the click. The card clips
          its overflow, so the focus ring is drawn inside the button's edges. */}
      <OpenItemButton item={toItemSummary(item)} className="focus-visible:ring-inset" />
    </article>
  );
}

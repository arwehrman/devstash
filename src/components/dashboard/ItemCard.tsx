import { Pin } from "lucide-react";

import { CopyButton } from "@/components/editor/CopyButton";
import { FavoriteItemButton } from "@/components/items/FavoriteItemButton";
import { ItemTypeIcon } from "@/components/items/ItemTypeIcon";
import { OpenItemButton } from "@/components/items/OpenItemButton";
import { formatShortDate } from "@/lib/dashboard";
import { toItemSummary } from "@/lib/items";
import type { DashboardItem } from "@/types/items";

interface ItemCardProps {
  item: DashboardItem;
}

export function ItemCard({ item }: ItemCardProps) {
  const color = item.type.color ?? undefined;

  return (
    <article
      className="relative flex items-start gap-4 rounded-xl border border-l-2 bg-card p-4 transition-colors hover:bg-muted/40"
      style={{ borderLeftColor: color }}
    >
      <OpenItemButton item={toItemSummary(item)} />
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
        <ItemTypeIcon icon={item.type.icon} color={color} className="size-4" label={item.type.name} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="truncate font-medium">{item.title}</h3>
          {item.isPinned && (
            <Pin className="size-3.5 shrink-0 text-muted-foreground" aria-label="Pinned" />
          )}
        </div>
        {item.description && (
          <p className="truncate text-sm text-muted-foreground">
            {item.description}
          </p>
        )}
        {item.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {item.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-end gap-1">
        <time dateTime={item.createdAt.toISOString()} className="text-xs text-muted-foreground">
          {formatShortDate(item.createdAt)}
        </time>
        {/* Above the card's open button, so clicks don't open the drawer. The tap areas grow outwards, so they don't overlap. */}
        <div className="flex items-center gap-0.5">
          <FavoriteItemButton
            itemId={item.id}
            itemTitle={item.title}
            isFavorite={item.isFavorite}
            className="pointer-coarse:after:-right-px pointer-coarse:after:-left-3"
          />
          {item.copyText && (
            <CopyButton
              text={item.copyText}
              label={`Copy ${item.title}`}
              className="relative z-10 size-7 pointer-coarse:after:-right-3 pointer-coarse:after:-left-px text-muted-foreground hover:text-foreground"
            />
          )}
        </div>
      </div>
    </article>
  );
}

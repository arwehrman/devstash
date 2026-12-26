import { createElement } from "react";
import { Download, Pin } from "lucide-react";

import { FavoriteItemButton } from "@/components/items/FavoriteItemButton";
import { OpenItemButton } from "@/components/items/OpenItemButton";
import { buttonVariants } from "@/components/ui/button";
import { formatShortDate } from "@/lib/dashboard";
import { getFileIcon } from "@/lib/file-icons";
import { toItemSummary } from "@/lib/items";
import { formatFileSize } from "@/lib/uploads";
import { cn } from "@/lib/utils";
import type { ItemListEntry } from "@/types/items";

interface FileRowProps {
  item: ItemListEntry;
}

// A row in a file list: icon by extension, title and file name, size, date, favorite and
// Download. Clicking the row opens the drawer; the star and Download sit above the row's button, so
// their clicks never reach it.
export function FileRow({ item }: FileRowProps) {
  const fileName = item.fileName ?? "file";

  return (
    <li className="relative flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted/50">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
        {createElement(getFileIcon(item.fileName), {
          className: "size-4.5",
          style: { color: item.type.color ?? undefined },
          "aria-hidden": true,
        })}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-sm font-medium">{item.title}</h3>
            {item.isPinned && (
              <Pin className="size-3.5 shrink-0 text-muted-foreground" aria-label="Pinned" />
            )}
          </div>
          {item.fileName && (
            <p className="truncate text-xs text-muted-foreground">{item.fileName}</p>
          )}
        </div>

        {/* One line under the name on mobile; separate columns from `sm`. */}
        <div className="flex gap-1.5 text-xs text-muted-foreground sm:contents">
          <span className="sm:w-20 sm:shrink-0 sm:text-right">
            {item.fileSize !== null ? formatFileSize(item.fileSize) : "—"}
          </span>
          <span aria-hidden className="sm:hidden">
            ·
          </span>
          <time
            dateTime={item.createdAt.toISOString()}
            className="sm:w-24 sm:shrink-0 sm:text-right"
          >
            {formatShortDate(item.createdAt)}
          </time>
        </div>
      </div>

      <FavoriteItemButton
        itemId={item.id}
        itemTitle={item.title}
        isFavorite={item.isFavorite}
        className="size-9"
      />

      {item.downloadUrl && (
        <a
          href={item.downloadUrl}
          download={fileName}
          className={cn(buttonVariants({ variant: "ghost", size: "icon-lg" }), "relative z-10 shrink-0")}
          aria-label={`Download ${fileName}`}
        >
          <Download />
        </a>
      )}

      <OpenItemButton item={toItemSummary(item)} className="rounded-lg" />
    </li>
  );
}

import { Download, FileIcon } from "lucide-react";

import { Section } from "@/components/items/ItemSections";
import { buttonVariants } from "@/components/ui/button";
import { formatFileSize } from "@/lib/uploads";
import type { ItemDetail } from "@/types/items";

interface ItemFileSectionProps {
  item: ItemDetail;
  downloadUrl: string;
}

// The drawer's file section: image preview (PNG, JPEG, GIF, WebP; SVG is only
// downloaded), file name, size and Download.
export function ItemFileSection({ item, downloadUrl }: ItemFileSectionProps) {
  const fileName = item.fileName ?? "file";

  return (
    <Section title={item.type.name === "image" ? "Image" : "File"}>
      {item.thumbnailUrl && (
        <div className="flex justify-center overflow-hidden rounded-lg border bg-muted/30">
          {/* Served by an authenticated route, which the image optimizer can't fetch. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.thumbnailUrl}
            alt={item.title}
            className="max-h-96 w-auto object-contain"
          />
        </div>
      )}
      <div className="flex items-center gap-3 rounded-lg border p-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted">
          <FileIcon className="size-5 text-muted-foreground" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{fileName}</p>
          {item.fileSize !== null && (
            <p className="text-xs text-muted-foreground">{formatFileSize(item.fileSize)}</p>
          )}
        </div>
        <a
          href={downloadUrl}
          download={fileName}
          className={buttonVariants({ variant: "outline", size: "sm" })}
          aria-label={`Download ${fileName}`}
        >
          <Download />
          Download
        </a>
      </div>
    </Section>
  );
}

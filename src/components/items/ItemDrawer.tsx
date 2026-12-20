"use client";

import { createElement, useRef } from "react";
import { Download, FileIcon, Tag } from "lucide-react";

import { CodeEditor } from "@/components/editor/CodeEditor";
import { MarkdownEditor } from "@/components/editor/MarkdownEditor";
import { ItemActionBar } from "@/components/items/ItemActionBar";
import { ItemEditForm } from "@/components/items/ItemEditForm";
import {
  ItemCollectionsSection,
  ItemDatesSection,
  Section,
} from "@/components/items/ItemSections";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatTypeName } from "@/lib/dashboard";
import { getItemTypeIcon } from "@/lib/item-type-icons";
import { getCodeFallbackLanguage, isCodeItemType, isSafeHttpUrl } from "@/lib/items";
import { canServeInline, formatFileSize, getContentTypeForKey } from "@/lib/uploads";
import { cn } from "@/lib/utils";
import type { DashboardItem, ItemDetail, ItemDrawerStatus } from "@/types/items";

interface ItemDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  summary: DashboardItem | null;
  detail: ItemDetail | null;
  status: ItemDrawerStatus;
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  onItemSaved: (item: ItemDetail) => void;
  onItemDeleted: (itemId: string) => void;
}

export function ItemDrawer({
  open,
  onOpenChange,
  summary,
  detail,
  status,
  editing,
  onEditingChange,
  onItemSaved,
  onItemDeleted,
}: ItemDrawerProps) {
  // The card's data shows right away; the full detail fills in when the fetch finishes.
  const item = detail ?? summary;
  const contentRef = useRef<HTMLDivElement>(null);

  // Focus Close on open instead of the first enabled action, which can be Delete.
  const focusCloseButton = () =>
    contentRef.current?.querySelector<HTMLElement>('[data-slot="sheet-close"]') ?? true;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        ref={contentRef}
        initialFocus={focusCloseButton}
        side="right"
        className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
      >
        {item && (
          <>
            <SheetHeader className={cn("gap-4 p-6 pr-12", editing ? "pb-4" : "border-b")}>
              <div className="flex items-start gap-4">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-muted">
                  {createElement(getItemTypeIcon(item.type.icon), {
                    className: "size-5",
                    style: { color: item.type.color ?? undefined },
                    "aria-hidden": true,
                  })}
                </div>
                <div className="min-w-0 flex-1">
                  <SheetTitle className="text-lg font-semibold break-words">
                    {item.title}
                  </SheetTitle>
                  <SheetDescription className="sr-only">Item details</SheetDescription>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Badge variant="secondary">{formatTypeName(item.type.name)}</Badge>
                    {detail?.language && <Badge variant="outline">{detail.language}</Badge>}
                  </div>
                </div>
              </div>
              {!editing && (
                <ItemActionBar
                  key={item.id}
                  item={item}
                  detail={detail}
                  onEdit={() => onEditingChange(true)}
                  onDeleted={onItemDeleted}
                />
              )}
            </SheetHeader>

            {editing && detail ? (
              <ItemEditForm
                key={detail.id}
                item={detail}
                onCancel={() => onEditingChange(false)}
                onSaved={onItemSaved}
              />
            ) : (
              <div className="flex-1 overflow-y-auto p-6">
                {status === "loading" && <ItemDrawerSkeleton />}
                {status === "error" && (
                  <p className="text-sm text-destructive">
                    Couldn&apos;t load this item. Close the drawer and try again.
                  </p>
                )}
                {status === "ready" && detail && <ItemDrawerBody item={detail} />}
              </div>
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ItemDrawerBody({ item }: { item: ItemDetail }) {
  return (
    <div className="flex flex-col gap-6">
      {item.description && (
        <Section title="Description">
          <p className="text-sm">{item.description}</p>
        </Section>
      )}

      <ItemContent item={item} />

      <Section title="Tags" icon={Tag}>
        {item.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {item.tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No tags</p>
        )}
      </Section>

      <ItemCollectionsSection item={item} />
      <ItemDatesSection item={item} />
    </div>
  );
}

function ItemContent({ item }: { item: ItemDetail }) {
  if (item.contentType === "URL" && item.url) {
    return (
      <Section title="URL">
        {isSafeHttpUrl(item.url) ? (
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm break-all text-primary underline-offset-4 hover:underline"
          >
            {item.url}
          </a>
        ) : (
          <p className="text-sm break-all">{item.url}</p>
        )}
      </Section>
    );
  }

  if (item.contentType === "FILE" && item.fileUrl) {
    return <ItemFile item={item} fileKey={item.fileUrl} />;
  }

  if (item.contentType === "TEXT" && item.content) {
    if (isCodeItemType(item.type.name)) {
      return (
        <Section title="Content">
          <CodeEditor
            value={item.content}
            language={item.language}
            fallbackLanguage={getCodeFallbackLanguage(item.type.name)}
            readOnly
            ariaLabel={`${item.title} content`}
          />
        </Section>
      );
    }

    return (
      <Section title="Content">
        <MarkdownEditor value={item.content} readOnly ariaLabel={`${item.title} content`} />
      </Section>
    );
  }

  return null;
}

// Image preview (PNG, JPEG, GIF, WebP; SVG is only downloaded), file name, size and Download.
function ItemFile({ item, fileKey }: { item: ItemDetail; fileKey: string }) {
  const fileUrl = `/api/items/${encodeURIComponent(item.id)}/download`;
  const showPreview = item.type.name === "image" && canServeInline(getContentTypeForKey(fileKey));
  const fileName = item.fileName ?? "file";

  return (
    <Section title={item.type.name === "image" ? "Image" : "File"}>
      {showPreview && (
        <div className="flex justify-center overflow-hidden rounded-lg border bg-muted/30">
          {/* Served by an authenticated route, which the image optimizer can't fetch. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${fileUrl}?inline=1`}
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
          href={fileUrl}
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

function ItemDrawerSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6" aria-busy="true" aria-label="Loading item">
      <div className="flex flex-col gap-2">
        <div className="h-4 w-24 rounded bg-muted" />
        <div className="h-4 w-3/4 rounded bg-muted" />
      </div>
      <div className="flex flex-col gap-2">
        <div className="h-4 w-20 rounded bg-muted" />
        <div className="h-40 rounded-lg bg-muted" />
      </div>
      <div className="flex gap-2">
        <div className="h-5 w-14 rounded bg-muted" />
        <div className="h-5 w-14 rounded bg-muted" />
        <div className="h-5 w-14 rounded bg-muted" />
      </div>
    </div>
  );
}

"use client";

import { createElement } from "react";
import { Calendar, Folder, Tag } from "lucide-react";

import { ItemActionBar } from "@/components/items/ItemActionBar";
import { Badge } from "@/components/ui/badge";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatLongDate, formatTypeName } from "@/lib/dashboard";
import { getItemTypeIcon } from "@/lib/item-type-icons";
import { isSafeHttpUrl } from "@/lib/items";
import type { DashboardItem, ItemDetail, ItemDrawerStatus } from "@/types/items";

interface ItemDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  summary: DashboardItem | null;
  detail: ItemDetail | null;
  status: ItemDrawerStatus;
}

export function ItemDrawer({ open, onOpenChange, summary, detail, status }: ItemDrawerProps) {
  // The card's data shows right away; the full detail fills in when the fetch finishes.
  const item = detail ?? summary;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
      >
        {item && (
          <>
            <SheetHeader className="gap-4 border-b p-6 pr-12">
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
              <ItemActionBar key={item.id} item={item} detail={detail} />
            </SheetHeader>

            <div className="flex-1 overflow-y-auto p-6">
              {status === "loading" && <ItemDrawerSkeleton />}
              {status === "error" && (
                <p className="text-sm text-destructive">
                  Couldn&apos;t load this item. Close the drawer and try again.
                </p>
              )}
              {status === "ready" && detail && <ItemDrawerBody item={detail} />}
            </div>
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

      <Section title="Collections" icon={Folder}>
        {item.collections.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {item.collections.map((collection) => (
              <Badge key={collection.id} variant="outline">
                {collection.name}
              </Badge>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Not in any collection</p>
        )}
      </Section>

      <Section title="Details" icon={Calendar}>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt className="text-muted-foreground">Created</dt>
          <dd className="text-right">{formatLongDate(item.createdAt)}</dd>
          <dt className="text-muted-foreground">Updated</dt>
          <dd className="text-right">{formatLongDate(item.updatedAt)}</dd>
        </dl>
      </Section>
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

  if (item.contentType === "FILE" && item.fileName) {
    return (
      <Section title="File">
        <p className="text-sm">
          {item.fileName}
          {item.fileSize !== null && (
            <span className="text-muted-foreground"> · {formatFileSize(item.fileSize)}</span>
          )}
        </p>
      </Section>
    );
  }

  if (item.contentType === "TEXT" && item.content) {
    return (
      <Section title="Content">
        <pre className="max-h-96 overflow-auto rounded-lg border bg-muted/50 p-4 font-mono text-xs leading-relaxed">
          <code>{item.content}</code>
        </pre>
      </Section>
    );
  }

  return null;
}

interface SectionProps {
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}

function Section({ title, icon: Icon, children }: SectionProps) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        {Icon && <Icon className="size-4" />}
        {title}
      </h3>
      {children}
    </section>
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

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

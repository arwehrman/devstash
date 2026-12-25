"use client";

import { useRef } from "react";
import { Tag } from "lucide-react";

import { CodeEditor, MarkdownEditor } from "@/components/editor/LazyEditors";
import { ItemDrawerHeader } from "@/components/items/ItemDrawerHeader";
import { ItemDrawerSkeleton } from "@/components/items/ItemDrawerSkeleton";
import { ItemEditForm } from "@/components/items/ItemEditForm";
import { ItemFileSection } from "@/components/items/ItemFileSection";
import {
  ItemCollectionsSection,
  ItemDatesSection,
  Section,
} from "@/components/items/ItemSections";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { getCodeFallbackLanguage, isCodeItemType, isSafeHttpUrl } from "@/lib/items";
import type { ItemCollectionSummary, ItemDetail, ItemDrawerStatus, ItemPreview } from "@/types/items";

interface ItemDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  summary: ItemPreview | null;
  detail: ItemDetail | null;
  status: ItemDrawerStatus;
  // The user's collections, for the edit form's picker.
  collections: ItemCollectionSummary[];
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
  collections,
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
            <ItemDrawerHeader
              item={item}
              detail={detail}
              editing={editing}
              onEdit={() => onEditingChange(true)}
              onDeleted={onItemDeleted}
            />

            {editing && detail ? (
              <ItemEditForm
                key={detail.id}
                item={detail}
                collections={collections}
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

  if (item.contentType === "FILE" && item.downloadUrl) {
    return <ItemFileSection item={item} downloadUrl={item.downloadUrl} />;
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

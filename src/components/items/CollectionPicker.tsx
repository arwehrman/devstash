import { ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ItemCollectionSummary } from "@/types/items";

interface CollectionPickerProps {
  id: string;
  collections: ItemCollectionSummary[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

// Multi-select for an item's collections. The menu stays open while boxes are ticked.
export function CollectionPicker({ id, collections, selectedIds, onChange }: CollectionPickerProps) {
  if (collections.length === 0) {
    return <p className="text-sm text-muted-foreground">You don&apos;t have any collections yet</p>;
  }

  const selectedNames = collections.filter((c) => selectedIds.includes(c.id)).map((c) => c.name);
  const summary = selectedNames.join(", ") || "None selected";

  function toggle(collectionId: string, checked: boolean) {
    const others = selectedIds.filter((selectedId) => selectedId !== collectionId);
    onChange(checked ? [...others, collectionId] : others);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            // w-0 min-w-full: full width, without a long selection widening the form.
            className="w-0 min-w-full justify-between font-normal"
            // The <label> alone would hide the selection from screen readers.
            aria-label={`Collections: ${summary}`}
          />
        }
      >
        <span className={selectedNames.length > 0 ? "truncate" : "truncate text-muted-foreground"}>
          {summary}
        </span>
        <ChevronDown className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="max-h-[min(16rem,var(--available-height))]">
        {collections.map((collection) => (
          <DropdownMenuCheckboxItem
            key={collection.id}
            checked={selectedIds.includes(collection.id)}
            onCheckedChange={(checked) => toggle(collection.id, checked)}
          >
            <span className="truncate">{collection.name}</span>
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

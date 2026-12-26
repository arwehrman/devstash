"use client";

import { useMemo, useState } from "react";
import { Folder } from "lucide-react";

import { ItemTypeIcon } from "@/components/items/ItemTypeIcon";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { formatCount } from "@/lib/dashboard";
import { searchAll } from "@/lib/search";
import type { CollectionOption } from "@/types/collections";
import type { SearchItem } from "@/types/search";

interface SearchCommandProps {
  items: SearchItem[];
  collections: CollectionOption[];
  onSelectItem: (item: SearchItem) => void;
  onSelectCollection: (collection: CollectionOption) => void;
}

// The palette's input and results. Mounted only while the palette is open, so the query
// starts empty each time. Matching is done by searchAll instead of cmdk's own filter.
export function SearchCommand({
  items,
  collections,
  onSelectItem,
  onSelectCollection,
}: SearchCommandProps) {
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchAll(query, items, collections), [query, items, collections]);

  return (
    <Command shouldFilter={false} label="Search items and collections">
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder="Search items and collections..."
      />
      <CommandList className="max-h-[min(24rem,60vh)]">
        <CommandEmpty>{query.trim() ? "No results found." : "Nothing saved yet."}</CommandEmpty>
        {results.items.length > 0 && (
          <CommandGroup heading="Items">
            {results.items.map((item) => (
              <CommandItem
                key={item.id}
                value={`item:${item.id}`}
                onSelect={() => onSelectItem(item)}
              >
                <ItemTypeIcon
                  icon={item.type.icon}
                  color={item.type.color}
                  label={item.type.name}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate">{item.title}</p>
                  {item.contentPreview && (
                    <p className="truncate text-xs text-muted-foreground">{item.contentPreview}</p>
                  )}
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {results.collections.length > 0 && (
          <CommandGroup heading="Collections">
            {results.collections.map((collection) => (
              <CommandItem
                key={collection.id}
                value={`collection:${collection.id}`}
                onSelect={() => onSelectCollection(collection)}
              >
                <Folder className="text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{collection.name}</span>
                <CommandShortcut className="tracking-normal">
                  {formatCount(collection.itemCount, "item")}
                </CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </Command>
  );
}

"use client";

import { useId } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface FavoritesSectionProps<T extends string> {
  title: string;
  count: number;
  sort: T;
  sortOptions: { value: T; label: string }[];
  onSortChange: (sort: T) => void;
  children: React.ReactNode;
}

// A heading with the number of favorites and a sort control, above the list.
export function FavoritesSection<T extends string>({
  title,
  count,
  sort,
  sortOptions,
  onSortChange,
  children,
}: FavoritesSectionProps<T>) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <h2 id={headingId} className="text-xl font-semibold">
          {title} <span className="text-base font-normal text-muted-foreground">{count}</span>
        </h2>
        <Select
          items={sortOptions}
          value={sort}
          onValueChange={(next) => {
            if (next !== null) onSortChange(next);
          }}
        >
          <SelectTrigger aria-label={`Sort ${title.toLowerCase()} by`} className="shrink-0">
            <span className="text-muted-foreground">Sort by</span>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {children}
    </section>
  );
}

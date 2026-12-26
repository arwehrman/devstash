import type { DashboardCollection } from "@/types/collections";
import type { DashboardItem } from "@/types/items";

export type CollectionSort = "date" | "name";
export type ItemSort = CollectionSort | "type";

interface SortableEntry {
  id: string;
  name: string;
  createdAt: Date;
}

// A fixed locale, so the server and the browser sort the same way. Ignores case, and sorts
// "Part 2" before "Part 10".
const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

// The id is the last tiebreaker, so equal entries always keep the same order.
function compareByName(a: SortableEntry, b: SortableEntry): number {
  return collator.compare(a.name, b.name) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

function compareByDate(a: SortableEntry, b: SortableEntry): number {
  return b.createdAt.getTime() - a.createdAt.getTime() || compareByName(a, b);
}

// Name and type sort A to Z, and date newest first. Items with the same type sort by name.
export function sortFavoriteItems<T extends Pick<DashboardItem, "id" | "title" | "createdAt" | "type">>(
  items: T[],
  sort: ItemSort
): T[] {
  const toEntry = ({ id, title, createdAt }: T) => ({ id, name: title, createdAt });

  return items.toSorted((a, b) => {
    if (sort === "date") return compareByDate(toEntry(a), toEntry(b));
    const byType = sort === "type" ? collator.compare(a.type.name, b.type.name) : 0;
    return byType || compareByName(toEntry(a), toEntry(b));
  });
}

// Name sorts A to Z, and date newest first.
export function sortFavoriteCollections<
  T extends Pick<DashboardCollection, "id" | "name" | "createdAt">,
>(collections: T[], sort: CollectionSort): T[] {
  return collections.toSorted(sort === "date" ? compareByDate : compareByName);
}

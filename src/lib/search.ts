import { defaultFilter } from "cmdk";

import type { CollectionOption } from "@/types/collections";
import type { SearchItem } from "@/types/search";

const MAX_ITEM_RESULTS = 20;
const MAX_COLLECTION_RESULTS = 10;

// Fuzzy scores go from 0 to 1 and drop about sixfold for every gap between matched letters.
// Lower than this, the letters are only scattered through the title.
const MIN_FUZZY_SCORE = 0.004;

// Best first: the title contains every word, then the title and text together do, then a fuzzy
// title match ("usdb" finds "useDebounce"). The text isn't matched fuzzily, because almost any
// letters appear in order somewhere in it.
export function getSearchScore(query: string, title: string, text = ""): number {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const includesWords = (value: string) => words.every((word) => value.includes(word));
  const fuzzyScore = defaultFilter(title, query);

  const lowerTitle = title.toLowerCase();
  if (includesWords(lowerTitle)) return 2 + fuzzyScore;
  if (includesWords(`${lowerTitle} ${text.toLowerCase()}`)) return 1 + fuzzyScore;
  return fuzzyScore >= MIN_FUZZY_SCORE ? fuzzyScore : 0;
}

// The best matches first; ties keep the list's order.
function rank<T>(entries: T[], limit: number, getScore: (entry: T) => number): T[] {
  return entries
    .map((entry) => ({ entry, score: getScore(entry) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ entry }) => entry);
}

export interface SearchResults {
  items: SearchItem[];
  collections: CollectionOption[];
}

// Runs in the browser on data loaded with the page. A blank query lists the first entries
// of each kind.
export function searchAll(
  query: string,
  items: SearchItem[],
  collections: CollectionOption[]
): SearchResults {
  const trimmed = query.trim();
  if (!trimmed) {
    return {
      items: items.slice(0, MAX_ITEM_RESULTS),
      collections: collections.slice(0, MAX_COLLECTION_RESULTS),
    };
  }

  return {
    items: rank(items, MAX_ITEM_RESULTS, (item) =>
      getSearchScore(trimmed, item.title, `${item.type.name} ${item.contentPreview}`)
    ),
    collections: rank(collections, MAX_COLLECTION_RESULTS, ({ name }) =>
      getSearchScore(trimmed, name)
    ),
  };
}

import type { ItemPreview } from "@/types/items";

// An item in the search palette: what the result row and the drawer's header show, plus
// the start of its content to search in.
export interface SearchItem extends ItemPreview {
  contentPreview: string;
}

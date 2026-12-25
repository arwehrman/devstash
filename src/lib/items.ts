import { canServeInline, getContentTypeForKey, isFileItemType } from "@/lib/uploads";
import type { ItemCollectionSummary, ItemDetail, ItemSummary } from "@/types/items";

// Data that passed the schema but can't be saved, e.g. a link with no URL or a collection
// that isn't the user's.
// The message is safe to show to the user.
export class ItemFieldError extends Error {}

// JSON turns dates into strings; ItemDetail from the API route comes back in this shape.
export type ItemDetailJson = Omit<ItemDetail, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};

export function parseItemDetail(json: ItemDetailJson): ItemDetail {
  return {
    ...json,
    createdAt: new Date(json.createdAt),
    updatedAt: new Date(json.updatedAt),
  };
}

// Picks the drawer's summary fields from a card's item. Built field by field so the card's
// copy text and file fields aren't sent to the browser a second time with the open button.
export function toItemSummary(item: ItemSummary): ItemSummary {
  const { id, title, description, isFavorite, isPinned, createdAt, type, tags } = item;
  return { id, title, description, isFavorite, isPinned, createdAt, type, tags };
}

// Only http(s) URLs are safe to put in an href; anything else (e.g. `javascript:`) shows as text.
export function isSafeHttpUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

export interface EditableItemFields {
  content: boolean;
  language: boolean;
  url: boolean;
}

const CONTENT_TYPE_NAMES = new Set(["snippet", "prompt", "command", "note"]);
const LANGUAGE_TYPE_NAMES = new Set(["snippet", "command"]);
const URL_TYPE_NAMES = new Set(["link"]);

// Which type-specific fields the edit form shows and updateItem saves for a type.
// Title, description, tags and collections are editable for every type.
export function getEditableItemFields(typeName: string): EditableItemFields {
  return {
    content: CONTENT_TYPE_NAMES.has(typeName),
    language: LANGUAGE_TYPE_NAMES.has(typeName),
    url: URL_TYPE_NAMES.has(typeName),
  };
}

// Types whose content is code, shown and edited in the code editor instead of a textarea.
export function isCodeItemType(typeName: string): boolean {
  return LANGUAGE_TYPE_NAMES.has(typeName);
}

// The code editor's language when an item has none: shell for commands, plain text otherwise.
export function getCodeFallbackLanguage(typeName: string): string {
  return typeName === "command" ? "shell" : "plaintext";
}

// Types that can be created from the New Item dialog, in the sidebar's order.
// File and image items are created through the upload route, the rest through createItem.
export const CREATABLE_ITEM_TYPE_NAMES = [
  "snippet",
  "prompt",
  "command",
  "note",
  "file",
  "image",
  "link",
] as const;

export type CreatableItemTypeName = (typeof CREATABLE_ITEM_TYPE_NAMES)[number];

// The stored content type for a creatable item type: links hold a URL, files and images
// an uploaded file, the rest text.
export function getItemContentType(typeName: CreatableItemTypeName): "TEXT" | "FILE" | "URL" {
  if (URL_TYPE_NAMES.has(typeName)) return "URL";
  if (isFileItemType(typeName)) return "FILE";
  return "TEXT";
}

// Turns the comma-separated tags input into a list, dropping blanks and exact duplicates.
export function parseTagInput(value: string): string[] {
  const tags = value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  return [...new Set(tags)];
}

// The create and edit forms' input values. Tags stay as the comma-separated input.
export interface ItemFormValues {
  title: string;
  description: string;
  content: string;
  language: string;
  url: string;
  tags: string;
  collectionIds: string[];
}

// A form's change handler: the value's type follows the field.
export type ItemFormChangeHandler = <Field extends keyof ItemFormValues>(
  field: Field,
  value: ItemFormValues[Field]
) => void;

export const EMPTY_ITEM_FORM_VALUES: ItemFormValues = {
  title: "",
  description: "",
  content: "",
  language: "",
  url: "",
  tags: "",
  collectionIds: [],
};

// Starting values for editing an existing item.
export function toItemFormValues(item: ItemDetail): ItemFormValues {
  return {
    title: item.title,
    description: item.description ?? "",
    content: item.content ?? "",
    language: item.language ?? "",
    url: item.url ?? "",
    tags: item.tags.join(", "),
    collectionIds: item.collections.map(({ id }) => id),
  };
}

// The edit form's collection choices. The user's list loads with the page, so it can miss a
// collection created since then (e.g. in another tab) that the item is already in.
export function withItemCollections(
  options: ItemCollectionSummary[],
  itemCollections: ItemCollectionSummary[]
): ItemCollectionSummary[] {
  const optionIds = new Set(options.map(({ id }) => id));
  const missing = itemCollections.filter(({ id }) => !optionIds.has(id));
  if (missing.length === 0) return options;
  return [...options, ...missing].sort((a, b) => a.name.localeCompare(b.name));
}

export interface ItemFormPayload {
  title: string;
  description: string;
  tags: string[];
  collectionIds: string[];
  content?: string;
  language?: string;
  url?: string;
}

// What the forms send to createItem and updateItem: only the fields shown for the type.
export function getItemFormPayload(typeName: string, values: ItemFormValues): ItemFormPayload {
  const fields = getEditableItemFields(typeName);
  return {
    title: values.title,
    description: values.description,
    tags: parseTagInput(values.tags),
    collectionIds: values.collectionIds,
    ...(fields.content && { content: values.content }),
    ...(fields.language && { language: values.language }),
    ...(fields.url && { url: values.url }),
  };
}

// The forms' Save/Create button needs a title, and a URL for links.
export function hasRequiredItemFields(typeName: string, values: ItemFormValues): boolean {
  const fields = getEditableItemFields(typeName);
  return Boolean(values.title.trim()) && (!fields.url || Boolean(values.url.trim()));
}

// Route that streams an item's uploaded file to its owner.
export function getItemDownloadUrl(itemId: string): string {
  return `/api/items/${encodeURIComponent(itemId)}/download`;
}

// Inline URL for an image item's thumbnail, or null when there's no file or the format is
// only downloaded (SVG can contain scripts, so it's never shown inline).
export function getImageThumbnailUrl(item: {
  id: string;
  typeName: string;
  fileKey: string | null;
}): string | null {
  if (item.typeName !== "image" || !item.fileKey) return null;
  if (!canServeInline(getContentTypeForKey(item.fileKey))) return null;
  return `${getItemDownloadUrl(item.id)}?inline=1`;
}

// What the drawer's Copy button copies: the text content, the URL, or nothing for files.
export function getItemCopyText(
  item: Pick<ItemDetail, "contentType" | "content" | "url">
): string | null {
  if (item.contentType === "TEXT") return item.content || null;
  if (item.contentType === "URL") return item.url || null;
  return null;
}

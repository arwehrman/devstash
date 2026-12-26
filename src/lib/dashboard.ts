export function formatShortDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatLongDate(date: Date) {
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

// (1, "item") → "1 item"; (2, "item") → "2 items"
export function formatCount(count: number, noun: string) {
  return `${count} ${count === 1 ? noun : `${noun}s`}`;
}

// "snippet" → "Snippets"
export function formatTypeName(name: string) {
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}s`;
}

// "snippet" → "/items/snippets"
export function getItemTypeHref(name: string) {
  return `/items/${name}s`;
}

// A collection's page.
export function getCollectionHref(id: string) {
  return `/collections/${encodeURIComponent(id)}`;
}

// "snippets" → "snippet"; null when the slug isn't plural
export function getTypeNameFromSlug(slug: string) {
  return slug.endsWith("s") ? slug.slice(0, -1) : null;
}

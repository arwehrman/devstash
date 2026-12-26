// The system item types for the homepage, which doesn't load them from the database.
// `accent` sets --item-accent for the element and everything inside it.
export const HOME_ITEM_TYPES = {
  snippet: { icon: "Code", accent: "[--item-accent:var(--color-item-snippet)]" },
  prompt: { icon: "Sparkles", accent: "[--item-accent:var(--color-item-prompt)]" },
  command: { icon: "Terminal", accent: "[--item-accent:var(--color-item-command)]" },
  note: { icon: "StickyNote", accent: "[--item-accent:var(--color-item-note)]" },
  file: { icon: "File", accent: "[--item-accent:var(--color-item-file)]" },
  image: { icon: "Image", accent: "[--item-accent:var(--color-item-image)]" },
  link: { icon: "Link", accent: "[--item-accent:var(--color-item-link)]" },
} as const;

export type HomeItemTypeName = keyof typeof HOME_ITEM_TYPES;

export const HOME_ITEM_TYPE_NAMES = Object.keys(HOME_ITEM_TYPES) as HomeItemTypeName[];

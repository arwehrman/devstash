import { Search } from "lucide-react";
import { cn } from "cn";

import {
  HOME_ITEM_TYPE_NAMES,
  HOME_ITEM_TYPES,
  type HomeItemTypeName,
} from "@/components/homepage/item-types";
import { ItemTypeIcon } from "@/components/items/ItemTypeIcon";
import { Kbd } from "@/components/ui/kbd";
import { formatTypeName } from "@/lib/dashboard";

const PREVIEW_ITEMS: { type: HomeItemTypeName; title: string; detail: string }[] = [
  { type: "snippet", title: "useDebounce hook", detail: "TypeScript" },
  { type: "prompt", title: "PR security review", detail: "Prompt" },
  { type: "command", title: "Rebuild containers", detail: "docker" },
  { type: "note", title: "Prisma 7 gotchas", detail: "Markdown" },
  { type: "image", title: "Auth flow diagram", detail: "PNG" },
  { type: "link", title: "Tailwind v4 docs", detail: "tailwindcss.com" },
];

export function DashboardPreview() {
  return (
    <div
      role="img"
      aria-label="Simplified DevStash dashboard with item types in a sidebar and a grid of saved items"
      className="grid min-h-100 flex-1 grid-cols-[3.5rem_1fr] overflow-hidden rounded-2xl border border-foreground/16 bg-card text-sm lg:grid-cols-[10rem_1fr]"
    >
      <div className="flex flex-col gap-1 border-r px-2.5 py-4">
        {HOME_ITEM_TYPE_NAMES.map((name, index) => (
          <span
            key={name}
            className={cn(
              "flex items-center justify-center gap-2.5 rounded-lg px-2.5 py-2 font-medium lg:justify-start",
              HOME_ITEM_TYPES[name].accent,
              index === 0 && "bg-muted",
            )}
          >
            <ItemTypeIcon
              icon={HOME_ITEM_TYPES[name].icon}
              className="size-4 shrink-0 text-(--item-accent)"
            />
            <span className="hidden lg:inline">{formatTypeName(name)}</span>
          </span>
        ))}
      </div>
      <div className="flex min-w-0 flex-col gap-3.5 p-4">
        <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-muted-foreground">
          <Search className="size-4 shrink-0" />
          Search items...
          <Kbd className="ml-auto">⌘K</Kbd>
        </div>
        <div className="grid flex-1 grid-cols-2 gap-3 lg:grid-cols-3">
          {PREVIEW_ITEMS.map(({ type, title, detail }) => (
            <div
              key={title}
              className={cn(
                "flex min-w-0 flex-col rounded-[0.625rem] border border-t-3 border-t-(--item-accent) bg-background p-3.5 leading-snug",
                HOME_ITEM_TYPES[type].accent,
              )}
            >
              <ItemTypeIcon
                icon={HOME_ITEM_TYPES[type].icon}
                className="size-4 text-(--item-accent)"
              />
              <span className="mt-auto pt-3.5 font-medium">{title}</span>
              <span className="mt-0.5 text-[0.8125rem] wrap-anywhere text-muted-foreground">
                {detail}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

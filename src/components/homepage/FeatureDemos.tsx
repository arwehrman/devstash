import { FileText, FolderOpen, Search } from "lucide-react";
import { cn } from "cn";

import { HOME_ITEM_TYPES, type HomeItemTypeName } from "@/components/homepage/item-types";
import { ItemTypeIcon } from "@/components/items/ItemTypeIcon";
import { Kbd } from "@/components/ui/kbd";

// Small decorative examples for the feature cards, in the card's --item-accent color.

const DEMO_FILES = [
  { name: "CLAUDE.md", size: "4.2 KB" },
  { name: "api-spec.pdf", size: "1.8 MB" },
];

const DEMO_COLLECTION_TYPES: HomeItemTypeName[] = ["snippet", "note", "link", "prompt"];

function DemoCode({ children }: { children: React.ReactNode }) {
  return <code className="font-mono text-[0.8125rem] leading-[1.9] whitespace-pre">{children}</code>;
}

function DemoAccent({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[color-mix(in_oklab,var(--item-accent)_75%,white)]">{children}</span>
  );
}

export function SnippetDemo() {
  return (
    <DemoCode>
      <DemoAccent>const</DemoAccent>
      {" debounced =\n  useDebounce(query, "}
      <DemoAccent>300</DemoAccent>)
    </DemoCode>
  );
}

export function PromptDemo() {
  return (
    <p className="rounded-xl rounded-bl-[3px] bg-[color-mix(in_oklab,var(--item-accent)_34%,var(--background))] px-3.5 py-3 leading-normal">
      Review this PR for security issues. List each one with its file, line and a suggested fix.
    </p>
  );
}

export function SearchDemo() {
  return (
    <>
      <div className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <span className="flex items-center gap-px">
          debou
          <span className="h-[1.1em] w-[1.5px] bg-(--item-accent)" />
        </span>
        <Kbd className="ml-auto">⌘K</Kbd>
      </div>
      <div className="rounded-lg bg-muted px-3 py-2">
        <span className="text-(--item-accent)">debou</span>nce with cleanup
      </div>
    </>
  );
}

export function CommandDemo() {
  return (
    <DemoCode>
      <DemoAccent>$</DemoAccent>
      {" docker compose up -d --build\n"}
      <DemoAccent>$</DemoAccent>
      {" git log --oneline -10"}
    </DemoCode>
  );
}

export function FilesDemo() {
  return DEMO_FILES.map(({ name, size }) => (
    <div key={name} className="flex items-center gap-2.5 rounded-lg bg-background px-3 py-2.5">
      <FileText className="size-4 shrink-0" />
      {name}
      <span className="ml-auto text-[0.8125rem] text-muted-foreground">{size}</span>
    </div>
  ));
}

export function CollectionDemo() {
  return (
    <>
      <div className="flex items-center gap-2 font-medium">
        <FolderOpen className="size-4 shrink-0" />
        React Patterns
      </div>
      <div className="flex gap-2">
        {DEMO_COLLECTION_TYPES.map((name) => (
          <span
            key={name}
            className={cn(
              "flex size-10 items-center justify-center rounded-[0.5625rem] bg-background",
              HOME_ITEM_TYPES[name].accent,
            )}
          >
            <ItemTypeIcon
              icon={HOME_ITEM_TYPES[name].icon}
              className="size-4 text-(--item-accent)"
            />
          </span>
        ))}
      </div>
    </>
  );
}

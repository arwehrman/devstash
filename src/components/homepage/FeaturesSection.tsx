import {
  Code,
  File,
  FolderOpen,
  Search,
  Sparkles,
  Terminal,
  type LucideIcon,
} from "lucide-react";
import { cn } from "cn";

import { FadeIn } from "@/components/homepage/FadeIn";
import {
  CollectionDemo,
  CommandDemo,
  FilesDemo,
  PromptDemo,
  SearchDemo,
  SnippetDemo,
} from "@/components/homepage/FeatureDemos";
import { HOME_ITEM_TYPES, type HomeItemTypeName } from "@/components/homepage/item-types";
import { Container, HighlightBadge, SectionHeading } from "@/components/homepage/Section";

interface Feature {
  title: string;
  description: string;
  icon: LucideIcon;
  // The item type whose color the card uses.
  color: HomeItemTypeName;
  Demo: React.ComponentType;
  isPro?: boolean;
}

const FEATURES: Feature[] = [
  {
    title: "Code Snippets",
    description: "Save the code you keep rewriting, with syntax highlighting and one-click copy.",
    icon: Code,
    color: "snippet",
    Demo: SnippetDemo,
  },
  {
    title: "AI Prompts",
    description: "Keep the prompts that work instead of digging through old chats for them.",
    icon: Sparkles,
    color: "prompt",
    Demo: PromptDemo,
  },
  {
    title: "Instant Search",
    description: "Press ⌘K or Ctrl+K anywhere, type a few letters and open what you need.",
    icon: Search,
    color: "note",
    Demo: SearchDemo,
  },
  {
    title: "Commands",
    description:
      "Store the commands you only need twice a year, right when you've figured them out.",
    icon: Terminal,
    color: "command",
    Demo: CommandDemo,
  },
  {
    title: "Files & Docs",
    description: "Upload context files, configs and PDFs next to the code they belong with.",
    icon: File,
    color: "file",
    Demo: FilesDemo,
    isPro: true,
  },
  {
    title: "Collections",
    description:
      "Group any mix of items by project or topic. One item can be in several collections.",
    icon: FolderOpen,
    color: "link",
    Demo: CollectionDemo,
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="py-[clamp(5rem,11vw,9rem)]">
      <Container>
        <FadeIn>
          <SectionHeading>Everything you keep looking for, in one place</SectionHeading>
        </FadeIn>
        <div className="mt-[clamp(2rem,4vw,3.5rem)] grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <FadeIn key={feature.title} className="min-w-0">
              <FeatureCard {...feature} />
            </FadeIn>
          ))}
        </div>
      </Container>
    </section>
  );
}

function FeatureCard({ title, description, icon: Icon, color, Demo, isPro }: Feature) {
  return (
    <article
      className={cn("h-full rounded-2xl border bg-card p-2 pb-6", HOME_ITEM_TYPES[color].accent)}
    >
      <div
        aria-hidden
        className="flex h-34 flex-col justify-center gap-2 overflow-hidden rounded-[0.625rem] bg-[color-mix(in_oklab,var(--item-accent)_14%,var(--background))] p-4 text-sm"
      >
        <Demo />
      </div>
      <h3 className="mx-3.5 mt-5 mb-1.5 flex items-center gap-2.5 text-lg font-semibold">
        <Icon className="size-5 text-(--item-accent)" aria-hidden />
        {title}
        {isPro && <HighlightBadge>Pro</HighlightBadge>}
      </h3>
      <p className="mx-3.5 leading-relaxed text-muted-foreground">{description}</p>
    </article>
  );
}

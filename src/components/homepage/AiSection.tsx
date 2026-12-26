import { Sparkles } from "lucide-react";

import { AiCodeExample } from "@/components/homepage/AiCodeExample";
import { FadeIn } from "@/components/homepage/FadeIn";
import {
  CheckList,
  CheckListItem,
  Container,
  HighlightBadge,
  SectionHeading,
} from "@/components/homepage/Section";

const AI_FEATURES = [
  { name: "Auto-tagging", description: "suggests tags based on the content" },
  { name: "Summaries", description: "describe long items in a sentence or two" },
  { name: "Explain Code", description: "puts a snippet into plain English" },
  { name: "Prompt Optimization", description: "makes prompts clearer and more effective" },
];

const GENERATED_TAGS = ["react", "hooks", "typescript", "debounce", "performance"];

const EDITOR_DOTS = ["bg-[#ff5f57]", "bg-[#febc2e]", "bg-[#28c840]"];

export function AiSection() {
  return (
    <section id="ai" className="border-y bg-card py-[clamp(4.5rem,9vw,7.5rem)]">
      <Container className="grid items-center gap-x-[clamp(2.5rem,6vw,5.5rem)] gap-y-12 lg:grid-cols-[1fr_1.15fr]">
        <FadeIn className="min-w-0">
          <HighlightBadge>Pro Feature</HighlightBadge>
          <SectionHeading className="mt-4.5 mb-4">Let AI do the filing</SectionHeading>
          <p className="max-w-[48ch] text-[1.0625rem] leading-relaxed text-muted-foreground">
            DevStash reads what you save and suggests the details you&apos;d skip. You review
            every suggestion before it&apos;s saved.
          </p>
          <CheckList className="mt-7 text-muted-foreground">
            {AI_FEATURES.map(({ name, description }) => (
              <CheckListItem key={name}>
                <strong className="font-semibold text-foreground">{name}</strong> {description}
              </CheckListItem>
            ))}
          </CheckList>
        </FadeIn>
        <FadeIn className="min-w-0">
          <EditorMockup />
        </FadeIn>
      </Container>
    </section>
  );
}

function EditorMockup() {
  return (
    <div className="overflow-hidden rounded-[0.875rem] border border-foreground/14 bg-background">
      <div className="flex items-center gap-3.5 border-b px-4 py-3 text-[0.8125rem] text-muted-foreground">
        <span aria-hidden className="flex gap-1.75">
          {EDITOR_DOTS.map((color) => (
            <span key={color} className={`size-2.75 rounded-full ${color}`} />
          ))}
        </span>
        useDebounce.ts
      </div>
      <AiCodeExample />
      <div className="border-t px-5 pt-4 pb-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <Sparkles className="size-4 text-violet-400" aria-hidden />
          AI Generated Tags
        </h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {GENERATED_TAGS.map((tag) => (
            <li key={tag} className="rounded-[0.4375rem] bg-muted px-2.75 py-1 text-[0.8125rem]">
              {tag}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

import { ArrowRight } from "lucide-react";

import { ChaosIcons } from "@/components/homepage/ChaosIcons";
import { DashboardPreview } from "@/components/homepage/DashboardPreview";
import { HomeButtonLink } from "@/components/homepage/HomeLink";
import { FEATURES_LINK, REGISTER_PATH } from "@/components/homepage/links";
import { Container } from "@/components/homepage/Section";

export function HeroSection() {
  return (
    <section id="top" className="pt-[calc(4rem+clamp(3rem,7vw,5.5rem))]">
      <Container>
        <div className="grid items-end gap-x-16 gap-y-8 lg:grid-cols-[1.45fr_1fr]">
          <h1 className="text-[clamp(2.5rem,6vw,4.75rem)] leading-[1.05] font-semibold tracking-[-0.035em] text-balance">
            Stop Losing Your{" "}
            <span className="bg-linear-to-r from-blue-400 to-emerald-400 bg-clip-text pb-[0.12em] text-transparent">
              Developer Knowledge
            </span>
          </h1>
          <div className="grid max-w-[60ch] gap-6">
            <p className="text-[1.0625rem] leading-relaxed text-pretty text-muted-foreground">
              Your snippets are in Notion, your prompts are buried in chats and that one Docker
              command is somewhere in your bash history. Keep all of it in one place you can
              search.
            </p>
            <div className="flex flex-wrap gap-3">
              <HomeButtonLink href={REGISTER_PATH} size="large" className="grow sm:grow-0">
                Get Started Free
              </HomeButtonLink>
              <HomeButtonLink
                href={FEATURES_LINK.href}
                variant="outline"
                size="large"
                className="grow sm:grow-0"
              >
                See Features
              </HomeButtonLink>
            </div>
          </div>
        </div>
        <HeroVisual />
      </Container>
    </section>
  );
}

function HeroVisual() {
  return (
    <div className="mt-[clamp(2.5rem,5vw,4rem)] grid md:grid-cols-[1fr_4rem_1.5fr] lg:grid-cols-[1fr_5.5rem_1.65fr]">
      <figure className="flex min-w-0 flex-col gap-3">
        <figcaption className="text-[0.9375rem] text-muted-foreground">
          Your knowledge today...
        </figcaption>
        <ChaosIcons />
      </figure>
      <div aria-hidden className="grid place-items-center pt-5 pb-2 md:pt-9 md:pb-0">
        <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground motion-safe:animate-arrow-pulse">
          <ArrowRight className="size-5.5 rotate-90 md:rotate-0" />
        </span>
      </div>
      <figure className="flex min-w-0 flex-col gap-3">
        <figcaption className="text-[0.9375rem]">...with DevStash</figcaption>
        <DashboardPreview />
      </figure>
    </div>
  );
}

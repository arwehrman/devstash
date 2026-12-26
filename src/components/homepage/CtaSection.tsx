import { FadeIn } from "@/components/homepage/FadeIn";
import { HomeButtonLink } from "@/components/homepage/HomeLink";
import { REGISTER_PATH } from "@/components/homepage/links";
import { Container, SectionHeading } from "@/components/homepage/Section";

export function CtaSection() {
  return (
    <section className="bg-blue-600 [--ring:white] py-[clamp(4.5rem,9vw,7rem)]">
      <Container>
        <FadeIn className="flex flex-wrap items-center justify-between gap-8">
          <SectionHeading className="max-w-[12em] text-[clamp(2.1rem,5vw,3.75rem)] leading-[1.05]">
            Ready to Organize Your Knowledge?
          </SectionHeading>
          <HomeButtonLink href={REGISTER_PATH} size="large" className="grow ring-offset-blue-600 focus-visible:ring-offset-2 sm:grow-0">
            Get Started Free
          </HomeButtonLink>
        </FadeIn>
      </Container>
    </section>
  );
}

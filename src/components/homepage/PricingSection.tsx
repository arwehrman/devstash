import { PricingPlans } from "@/components/homepage/PricingPlans";
import { Container, SectionHeading } from "@/components/homepage/Section";

export function PricingSection() {
  return (
    <section id="pricing" className="py-[clamp(5rem,11vw,9rem)]">
      <Container>
        <PricingPlans
          heading={
            <SectionHeading className="max-w-[15em]">
              Start free, upgrade when you outgrow it
            </SectionHeading>
          }
        />
      </Container>
    </section>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AiSection } from "@/components/homepage/AiSection";
import { CtaSection } from "@/components/homepage/CtaSection";
import { FeaturesSection } from "@/components/homepage/FeaturesSection";
import { HeroSection } from "@/components/homepage/HeroSection";
import { HomeFooter } from "@/components/homepage/HomeFooter";
import { HomeNav } from "@/components/homepage/HomeNav";
import { PricingSection } from "@/components/homepage/PricingSection";
import { DEFAULT_REDIRECT } from "@/lib/auth-redirect";
import { getCurrentUser } from "@/lib/db/users";

export const metadata: Metadata = {
  title: "DevStash: Store Smarter. Build Faster.",
  description:
    "One searchable home for your code snippets, AI prompts, commands, notes, files, images and links.",
};

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) redirect(DEFAULT_REDIRECT);

  return (
    <div data-homepage className="flex flex-1 flex-col">
      <a
        href="#main"
        className="fixed top-3 left-3 z-30 -translate-y-20 rounded-lg bg-primary px-3.5 py-2 text-primary-foreground focus:translate-y-0"
      >
        Skip to content
      </a>
      <HomeNav />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <HeroSection />
        <FeaturesSection />
        <AiSection />
        <PricingSection />
        <CtaSection />
      </main>
      <HomeFooter />
    </div>
  );
}
